import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateQuestionCraftItem } from '../src/audit/questionCraft.ts';
import { WORD_PROBLEM_MATRIX } from '../src/audit/questionCraftProviders/math.provider.ts';
import { GRADE_LIST, formatGradeLabel } from '../src/data/curriculum.ts';
import { WORKSHEET_BUILDERS, withSeededMathRandom } from '../src/math/diagramAudit/auditor.ts';
import { evaluateQuestionDiagram } from '../src/math/diagramAudit/rules.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  type ExitTicketTopic,
} from '../src/math/exitTicket.ts';
import {
  verifyStepsSummaryEquations,
  verifyTextPromptWithOracle,
  verifyWorksheetVisualWithOracle,
} from '../src/math/mathOracle.ts';
import { inspectTextForNarrationIssues } from '../src/math/narrationAudit.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
  worksheetVisualToPdfWorkspace,
} from '../src/math/printWorkspace.ts';
import { generateReviewPacket, type ReviewUnitId } from '../src/math/reviewPacket.ts';
import { WARM_UP_ROUTINES, type WarmUpUnitNumber } from '../src/math/warmUp.ts';
import { generateWarmUpBatch } from '../src/math/warmUpGenerator.ts';
import { buildWordProblem, type WordProblemSpec } from '../src/math/wordProblems.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const REPORT_PATH = path.join(REPO_ROOT, 'reports', 'organic-sanity-report.md');

const MIXED_TOPICS = new Set<ExitTicketTopic>([
  'gk-mixed',
  'g1-mixed',
  'g2-mixed',
  'g3-mixed',
  'g4-mixed',
  'mixed',
]);

const ORGANIC_MIN_AVG_SCORE = 99.5;
const ORGANIC_MAX_WARN_RATE = 0.00;
const UNIT_WORKSHEET_ORACLE_FLOOR = 0.98;

const DISCRETE_NOUNS_RE =
  /\b(\d+(?:,\d{3})*(?:\.\d+)?|\d+\/\d+)\s+(?!1-unit\b)(people|teammates?|siblings?|students?|friends?|musicians?|sprinters?|bowls?|crates?|box(?:es)?|bags?|trays?|bins?|pots?|baskets?|cupcakes?|stickers?|books?|markers?|apples?|muffins?|ducks?|frogs?|birds?|turtles?|beads?|unit cubes?|cubes?|tiles?|banners?|seats?|cards?|marbles?|crayons?|seedlings?|rolls?|tulip bulbs?|bulbs?|visitors?|art tables?|giant sub sandwich(?:es)?|batch(?:es)?)\b/gi;

const SINGULAR_PLURAL_TRAP_RE =
  /\b1\s+(books|meters|art tables|rows|seedlings|teammates|cups|yards|miles|grams|trays|liters|kilometers|seconds|inches|feet|pounds|minutes|steps|markers|bins|bulbs|pots|rolls|muffins|boxes|jumps|musicians|tiles|banners|visitors|stickers|seats|counters|votes|apples|birds|frogs|turtles|ducks|beads|cubes|crayons|cards|marbles|cents|spaces|parts|sides|corners|items|stars|bears)\b/i;

function makeSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface OrganicFinding {
  kind: 'hard-craft' | 'narration' | 'oracle' | 'diagram' | 'plausibility' | 'ratchet' | 'coverage-floor';
  surface: 'unit-worksheet' | 'exit-ticket' | 'warm-up' | 'review-packet' | 'word-problem';
  seed: number;
  source: string;
  detail: string;
}

interface OracleSurfaceStat {
  matched: number;
  total: number;
}

interface UnmatchedGeneratorStat {
  id: string;
  unmatched: number;
  total: number;
  samplePrompt?: string;
  sampleAnswer?: string;
}

function parseSeedArg(): { isoDate: string; baseSeed: number; custom: boolean } {
  const isoDate = new Date().toISOString().slice(0, 10);
  const rawArg = process.argv.find((arg) => arg.startsWith('--seed='));
  if (rawArg) {
    const parsed = Number.parseInt(rawArg.slice('--seed='.length), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return { isoDate, baseSeed: parsed, custom: true };
    }
    throw new Error(`Invalid --seed value: ${rawArg}`);
  }
  const dateSeed = Number.parseInt(isoDate.replace(/-/g, ''), 10);
  return { isoDate, baseSeed: Number.isFinite(dateSeed) && dateSeed > 0 ? dateSeed : 20261226, custom: false };
}

function extractStandardsFromSubtitle(subtitle: string): string {
  const m = subtitle.match(/\b(?:K|[1-5])\.[A-Z]{1,3}\.[A-Z](?:\.\d+[a-z]?)?\b/g);
  return m ? m.join(', ') : '';
}

function main(): void {
  const { isoDate, baseSeed, custom } = parseSeedArg();
  const seeds = [baseSeed, baseSeed + 101, baseSeed + 211, baseSeed + 307, baseSeed + 409];
  const warmUpSeeds = seeds.slice(0, 2);

  const findings: OrganicFinding[] = [];
  let worksheetItems = 0;
  let exitTicketItems = 0;
  let warmUpItems = 0;
  let reviewPacketItems = 0;
  let wordProblemItems = 0;
  let craftScoreSum = 0;
  let craftCount = 0;
  let craftMin = 100;
  let craftWarnCount = 0;
  let oracleChecked = 0;
  let diagramChecked = 0;
  let narrationTextsChecked = 0;

  let hardCraftCount = 0;
  let narrationCount = 0;
  let oracleCount = 0;
  let diagramCount = 0;
  let plausibilityCount = 0;
  let ratchetCount = 0;
  let coverageFloorCount = 0;

  const oracleStats: Record<'unit-worksheet' | 'exit-ticket' | 'review-packet', OracleSurfaceStat> = {
    'unit-worksheet': { matched: 0, total: 0 },
    'exit-ticket': { matched: 0, total: 0 },
    'review-packet': { matched: 0, total: 0 },
  };
  const unmatchedByGenerator = new Map<string, UnmatchedGeneratorStat>();

  const pushFinding = (f: OrganicFinding) => {
    findings.push(f);
    if (f.kind === 'hard-craft') hardCraftCount += 1;
    else if (f.kind === 'narration') narrationCount += 1;
    else if (f.kind === 'oracle') oracleCount += 1;
    else if (f.kind === 'diagram') diagramCount += 1;
    else if (f.kind === 'plausibility') plausibilityCount += 1;
    else if (f.kind === 'ratchet') ratchetCount += 1;
    else if (f.kind === 'coverage-floor') coverageFloorCount += 1;
  };

  const checkNarration = (
    text: string | undefined,
    surface: OrganicFinding['surface'],
    seed: number,
    source: string
  ) => {
    if (!text) return;
    narrationTextsChecked += 1;
    for (const nf of inspectTextForNarrationIssues(text, source)) {
      pushFinding({
        kind: 'narration',
        surface,
        seed,
        source,
        detail: `[${nf.rule}] ${nf.excerpt}`,
      });
    }
  };

  const recordCraft = (
    res: ReturnType<typeof evaluateQuestionCraftItem>,
    surface: OrganicFinding['surface'],
    seed: number,
    source: string
  ) => {
    craftCount += 1;
    craftScoreSum += res.score;
    if (res.score < craftMin) craftMin = res.score;
    craftWarnCount += res.warnings.length;
    for (const d of res.hardDefects) {
      pushFinding({
        kind: 'hard-craft',
        surface,
        seed,
        source,
        detail: `[${d.rule}] ${d.message}`,
      });
    }
  };

  // 1. All auto-discovered unit worksheets × 5 fresh seeds
  for (const seed of seeds) {
    for (const entry of WORKSHEET_BUILDERS) {
      const spec = withSeededMathRandom(seed, () => entry.build());
      const standard = extractStandardsFromSubtitle(spec.subtitle);
      spec.problems.forEach((p, idx) => {
        worksheetItems += 1;
        const src = `${entry.id}#${idx + 1}`;
        checkNarration(p.prompt, 'unit-worksheet', seed, `${src}:prompt`);
        checkNarration(p.hint, 'unit-worksheet', seed, `${src}:hint`);
        checkNarration(p.stepsSummary, 'unit-worksheet', seed, `${src}:steps`);

        const craft = evaluateQuestionCraftItem({
          id: `${entry.id}-${seed}-${idx}`,
          domain: 'math',
          surface: 'worksheet',
          grade: entry.grade,
          setId: `${entry.id}-${seed}`,
          prompt: p.prompt,
          hint: p.hint ?? p.stepsSummary,
          hintRole: p.hint ? 'student-hint' : 'steps-summary',
          expectedDisplay: p.answer,
          singleBlank: true,
          sourcePath: entry.file,
        });
        recordCraft(craft, 'unit-worksheet', seed, src);

        diagramChecked += 1;
        const pdfWs = p.visual ? worksheetVisualToPdfWorkspace(p.visual) : undefined;
        const diagIssues = evaluateQuestionDiagram({
          surface: 'unit-worksheet',
          grade: entry.grade,
          generator: `unit-worksheet:${entry.id}`,
          unitOrTopic: spec.title,
          standard,
          seed,
          prompt: p.prompt,
          expectedDisplay: p.answer,
          printVisual: p.visual,
          pdfWorkspace: pdfWs,
          suspectedFiles: [entry.file],
        });
        for (const df of diagIssues) {
          pushFinding({
            kind: 'diagram',
            surface: 'unit-worksheet',
            seed,
            source: src,
            detail: `[${df.category}] ${df.message}`,
          });
        }

        if (p.stepsSummary) {
          const eqCheck = verifyStepsSummaryEquations(p.stepsSummary);
          oracleChecked += 1;
          if (!eqCheck.ok) {
            pushFinding({
              kind: 'oracle',
              surface: 'unit-worksheet',
              seed,
              source: src,
              detail: `stepsSummary equation error: ${eqCheck.failures.join('; ')}`,
            });
          }
        }

        const wsOracle = verifyWorksheetVisualWithOracle(p.prompt, p.answer, p.visual);
        oracleStats['unit-worksheet'].total += 1;
        let genStat = unmatchedByGenerator.get(entry.id);
        if (!genStat) {
          genStat = { id: entry.id, unmatched: 0, total: 0 };
          unmatchedByGenerator.set(entry.id, genStat);
        }
        genStat.total += 1;
        if (wsOracle.matched) {
          oracleStats['unit-worksheet'].matched += 1;
          oracleChecked += 1;
          if (!wsOracle.ok) {
            pushFinding({
              kind: 'oracle',
              surface: 'unit-worksheet',
              seed,
              source: src,
              detail: `${wsOracle.reason ?? 'Oracle mismatch'} (prompt="${p.prompt}", answer="${p.answer}")`,
            });
          }
        } else {
          genStat.unmatched += 1;
          if (genStat.samplePrompt === undefined) {
            genStat.samplePrompt = p.prompt;
            genStat.sampleAnswer = p.answer;
          }
        }
      });
    }
  }

  // 2. All single-unit exit-ticket topics × 5 fresh seeds (4 questions per seed)
  const singleTopics = EXIT_TICKET_TOPICS.filter((t) => !MIXED_TOPICS.has(t.id));
  for (const seed of seeds) {
    for (const meta of singleTopics) {
      const qs = generateExitTicket(meta.id, 4, seed);
      qs.forEach((q, idx) => {
        exitTicketItems += 1;
        const src = `${meta.id}#${idx + 1}`;
        checkNarration(q.prompt, 'exit-ticket', seed, `${src}:prompt`);
        checkNarration(q.hint, 'exit-ticket', seed, `${src}:hint`);

        const craft = evaluateQuestionCraftItem({
          id: `${meta.id}-${seed}-${idx}`,
          domain: 'math',
          surface: 'exit-ticket',
          grade: meta.grade,
          setId: `${meta.id}-${seed}`,
          prompt: q.prompt,
          hint: q.hint,
          hintRole: 'student-hint',
          choices: q.choices,
          expectedDisplay: q.expectedDisplay,
          inputKind: q.inputKind,
          singleBlank: true,
        });
        recordCraft(craft, 'exit-ticket', seed, src);

        diagramChecked += 1;
        const printVisual = deriveTopicPrintVisual(meta.id, q.prompt, q.standard);
        const pdfWs = deriveTopicPdfWorkspace(meta.id, q.prompt, q.standard);
        const diagIssues = evaluateQuestionDiagram({
          surface: 'exit-ticket',
          grade: meta.grade,
          generator: meta.id,
          unitOrTopic: q.unitLabel,
          standard: q.standard,
          seed,
          prompt: q.prompt,
          expectedDisplay: q.expectedDisplay,
          choices: q.choices,
          printVisual,
          pdfWorkspace: pdfWs,
          suspectedFiles: ['src/pages/ExitTicketPage.tsx'],
        });
        for (const df of diagIssues) {
          pushFinding({
            kind: 'diagram',
            surface: 'exit-ticket',
            seed,
            source: src,
            detail: `[${df.category}] ${df.message}`,
          });
        }

        const oracle = verifyTextPromptWithOracle(q.prompt, q.expectedDisplay);
        oracleStats['exit-ticket'].total += 1;
        if (oracle.matched) {
          oracleStats['exit-ticket'].matched += 1;
          oracleChecked += 1;
          if (!oracle.ok) {
            pushFinding({
              kind: 'oracle',
              surface: 'exit-ticket',
              seed,
              source: src,
              detail: `${oracle.reason ?? 'Oracle mismatch'} (prompt="${q.prompt}", expected="${q.expectedDisplay}")`,
            });
          }
        }
      });
    }
  }

  // 3. All curriculum grades × units × routines warm-up batches × 2 fresh seeds
  for (const seed of warmUpSeeds) {
    for (const gradeEntry of GRADE_LIST) {
      const grade = gradeEntry.grade;
      const units = gradeEntry.units ?? [];
      for (let uIdx = 0; uIdx < units.length; uIdx++) {
        const unitNumber = (uIdx + 1) as WarmUpUnitNumber;
        for (const routineMeta of WARM_UP_ROUTINES) {
          const prompts = generateWarmUpBatch(grade, unitNumber, routineMeta.id, seed);
          prompts.forEach((wp, idx) => {
            warmUpItems += 1;
            const src = `${formatGradeLabel(grade)}-u${unitNumber}-${routineMeta.id}#${idx + 1}`;
            checkNarration(wp.headline, 'warm-up', seed, `${src}:headline`);
            checkNarration(wp.stimulus, 'warm-up', seed, `${src}:stimulus`);
            checkNarration(wp.revealAnswer, 'warm-up', seed, `${src}:revealAnswer`);
            wp.revealStrategies.forEach((s, si) =>
              checkNarration(s, 'warm-up', seed, `${src}:strategy${si + 1}`)
            );
            wp.talkQuestions.forEach((t, ti) =>
              checkNarration(t, 'warm-up', seed, `${src}:talk${ti + 1}`)
            );

            const isOpen = routineMeta.id === 'wodb' || routineMeta.id === 'notice-wonder';
            const craft = evaluateQuestionCraftItem({
              id: `${wp.id}-${seed}-${idx}`,
              domain: 'math',
              surface: 'warm-up',
              grade,
              unitId: `unit-${unitNumber}`,
              setId: `${grade}-u${unitNumber}-${routineMeta.id}-${seed}`,
              prompt: wp.stimulus,
              hint: wp.revealStrategies[0],
              hintRole: 'steps-summary',
              expectedDisplay: wp.revealAnswer,
              singleBlank: !isOpen,
              isOpenRoutine: isOpen,
              allowRichCardBuffer: routineMeta.id === 'find-error',
            });
            recordCraft(craft, 'warm-up', seed, src);
          });
        }
      }
    }
  }

  // 4. Review Packets across all grades × 2 fresh seeds × 2 unit groups (count=6)
  const reviewUnitGroups: ReadonlyArray<readonly ReviewUnitId[]> = [
    ['unit-1', 'unit-2', 'unit-3', 'unit-4'],
    ['unit-5', 'unit-6', 'unit-7'],
  ];
  for (const seed of warmUpSeeds) {
    for (const gradeEntry of GRADE_LIST) {
      const grade = gradeEntry.grade;
      for (const units of reviewUnitGroups) {
        const packet = generateReviewPacket({ grade, units, count: 6, seed });
        const pktSrc = `${formatGradeLabel(grade)}-rp-${units.join(',')}`;
        checkNarration(packet.title, 'review-packet', seed, `${pktSrc}:title`);
        checkNarration(packet.subtitle, 'review-packet', seed, `${pktSrc}:subtitle`);
        checkNarration(packet.directions, 'review-packet', seed, `${pktSrc}:directions`);

        packet.problems.forEach((p, idx) => {
          reviewPacketItems += 1;
          const src = `${pktSrc}#${idx + 1}`;
          checkNarration(p.prompt, 'review-packet', seed, `${src}:prompt`);
          checkNarration(p.hint, 'review-packet', seed, `${src}:hint`);

          const craft = evaluateQuestionCraftItem({
            id: `${p.id}-${seed}-${idx}`,
            domain: 'math',
            surface: 'exit-ticket',
            grade,
            unitId: p.unitId,
            setId: `${pktSrc}-${seed}`,
            prompt: p.prompt,
            hint: p.hint,
            hintRole: 'student-hint',
            choices: p.choices,
            expectedDisplay: p.expectedDisplay,
            singleBlank: true,
          });
          recordCraft(craft, 'review-packet', seed, src);

          const exitTopic = (
            grade === 0 ? `gk-${p.unitId}` : grade === 5 ? p.unitId : `g${grade}-${p.unitId}`
          ) as ExitTicketTopic;
          diagramChecked += 1;
          const printVisual = deriveTopicPrintVisual(exitTopic, p.prompt, p.standard);
          const pdfWs = deriveTopicPdfWorkspace(exitTopic, p.prompt, p.standard);
          const diagIssues = evaluateQuestionDiagram({
            surface: 'review-packet',
            grade,
            generator: exitTopic,
            unitOrTopic: p.unitLabel,
            standard: p.standard,
            seed,
            prompt: p.prompt,
            expectedDisplay: p.expectedDisplay,
            choices: p.choices,
            printVisual,
            pdfWorkspace: pdfWs,
            suspectedFiles: ['src/math/reviewPacket.ts'],
          });
          for (const df of diagIssues) {
            pushFinding({
              kind: 'diagram',
              surface: 'review-packet',
              seed,
              source: src,
              detail: `[${df.category}] ${df.message}`,
            });
          }

          const oracle = verifyTextPromptWithOracle(p.prompt, p.expectedDisplay);
          oracleStats['review-packet'].total += 1;
          if (oracle.matched) {
            oracleStats['review-packet'].matched += 1;
            oracleChecked += 1;
            if (!oracle.ok) {
              pushFinding({
                kind: 'oracle',
                surface: 'review-packet',
                seed,
                source: src,
                detail: `${oracle.reason ?? 'Oracle mismatch'} (prompt="${p.prompt}", expected="${p.expectedDisplay}")`,
              });
            }
          }
        });
      }
    }
  }

  // 5. Word Problems: full WORD_PROBLEM_MATRIX + dynamic seeded variants across 5 fresh seeds
  const auditWordProblemSpec = (spec: WordProblemSpec, seed: number, src: string) => {
    wordProblemItems += 1;
    const wp = buildWordProblem(spec);
    checkNarration(wp.scenario, 'word-problem', seed, `${src}:scenario`);
    checkNarration(wp.clueReason, 'word-problem', seed, `${src}:clueReason`);
    wp.cluePhrases.forEach((cp, cIdx) => {
      checkNarration(cp, 'word-problem', seed, `${src}:clue${cIdx + 1}`);
      if (!wp.scenario.includes(cp)) {
        pushFinding({
          kind: 'plausibility',
          surface: 'word-problem',
          seed,
          source: src,
          detail: `Clue phrase "${cp}" missing verbatim from scenario "${wp.scenario}"`,
        });
      }
    });

    if (SINGULAR_PLURAL_TRAP_RE.test(wp.scenario)) {
      const m = SINGULAR_PLURAL_TRAP_RE.exec(wp.scenario);
      pushFinding({
        kind: 'plausibility',
        surface: 'word-problem',
        seed,
        source: src,
        detail: `Singular/plural mismatch "${m?.[0]}" in "${wp.scenario}"`,
      });
    }

    const masked = wp.scenario.replace(/\b\d+(?:\.\d+)?-(?:unit|bead|frame|meter)\b/gi, '[COMPOUND]');
    DISCRETE_NOUNS_RE.lastIndex = 0;
    let dm: RegExpExecArray | null;
    while ((dm = DISCRETE_NOUNS_RE.exec(masked)) !== null) {
      const qty = dm[1];
      const noun = dm[2];
      if (!/^\d+(?:,\d{3})*$/.test(qty) || Number.parseInt(qty.replace(/,/g, ''), 10) < 1) {
        pushFinding({
          kind: 'plausibility',
          surface: 'word-problem',
          seed,
          source: src,
          detail: `Non-whole/non-positive discrete count "${qty} ${noun}" in "${wp.scenario}"`,
        });
      }
    }

    const craft = evaluateQuestionCraftItem({
      id: `${src}-${seed}`,
      domain: 'math',
      surface: 'word-problem',
      grade: wp.grade,
      unitLabel: wp.category,
      setId: `word-problems-${seed}`,
      prompt: wp.scenario,
      hint: wp.clueReason,
      hintRole: 'student-hint',
      singleBlank: true,
      sourcePath: 'src/math/wordProblems.ts',
    });
    recordCraft(craft, 'word-problem', seed, src);
  };

  WORD_PROBLEM_MATRIX.forEach((spec, idx) => {
    auditWordProblemSpec(spec, baseSeed, `matrix:${spec.kind}#${idx + 1}`);
  });

  const denoms = [2, 3, 4, 5, 6, 8, 10, 12];
  const metricPairs: Array<[string, string, 'mul' | 'div', number]> = [
    ['km', 'm', 'mul', 3],
    ['m', 'cm', 'mul', 2],
    ['cm', 'm', 'div', 2],
    ['kg', 'g', 'mul', 3],
    ['g', 'kg', 'div', 3],
    ['L', 'mL', 'mul', 3],
  ];
  for (const seed of seeds) {
    const rng = makeSeededRng(seed);
    const a = 1 + Math.floor(rng() * 9);
    const b = 2 + Math.floor(rng() * 8);
    const d = denoms[Math.floor(rng() * denoms.length)];
    const mp = metricPairs[Math.floor(rng() * metricPairs.length)];

    const dynamicSpecs: WordProblemSpec[] = [
      { kind: 'box-division', dividend: a * 12, divisor: 12 },
      { kind: 'box-division', dividend: a * 12 + 5, divisor: 12 },
      { kind: 'fractions-division', sub: 'fair-share', a, b },
      {
        kind: 'fractions-ops',
        sub: 'unit-div',
        divKind: seed % 2 === 0 ? 'whole-by-unit' : 'unit-by-whole',
        whole: a,
        unitDen: d,
      },
      {
        kind: 'powers-of-ten',
        sub: 'metric',
        value: String(a + 0.5),
        fromUnit: mp[0],
        toUnit: mp[1],
        op: mp[2],
        exp: mp[3],
      },
      { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 1, den: 2, targetDen: d },
      {
        kind: 'g3-equal-groups',
        groups: a,
        size: b === 2 ? 1 : b,
        containerLabel: 'bags',
        itemLabel: 'apples',
      },
      {
        kind: 'g4-angles-shapes',
        sub: 'angle-sums',
        partA: 25,
        partB: 65,
        total: 90,
        unknown: seed % 2 === 0 ? 'partA' : 'partB',
      },
      { kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: a },
    ];
    dynamicSpecs.forEach((spec, idx) => {
      auditWordProblemSpec(spec, seed, `dynamic:${spec.kind}#${idx + 1}`);
    });
  }

  const totalItems = worksheetItems + exitTicketItems + warmUpItems + reviewPacketItems + wordProblemItems;
  const avgScore = craftCount > 0 ? Number((craftScoreSum / craftCount).toFixed(1)) : 100;
  const warnRate = craftCount > 0 ? craftWarnCount / craftCount : 0;
  const warnRatePct = (warnRate * 100).toFixed(2);

  if (avgScore < ORGANIC_MIN_AVG_SCORE) {
    pushFinding({
      kind: 'ratchet',
      surface: 'unit-worksheet',
      seed: baseSeed,
      source: 'organic-ratchet:avg-score',
      detail: `Average Question Craft score ${avgScore}/100 fell below floor ${ORGANIC_MIN_AVG_SCORE}/100`,
    });
  }
  if (warnRate > ORGANIC_MAX_WARN_RATE) {
    pushFinding({
      kind: 'ratchet',
      surface: 'unit-worksheet',
      seed: baseSeed,
      source: 'organic-ratchet:warn-rate',
      detail: `Question Craft WARN rate ${warnRatePct}% (${craftWarnCount}/${craftCount}) exceeded cap ${(ORGANIC_MAX_WARN_RATE * 100).toFixed(1)}%`,
    });
  }

  const itemFloors: Array<{
    surface: OrganicFinding['surface'];
    key: string;
    actual: number;
    min: number;
  }> = [
    { surface: 'unit-worksheet', key: 'unit-worksheet', actual: worksheetItems, min: WORKSHEET_BUILDERS.length * 5 },
    { surface: 'exit-ticket', key: 'exit-ticket', actual: exitTicketItems, min: singleTopics.length * 20 },
    { surface: 'warm-up', key: 'warm-up', actual: warmUpItems, min: GRADE_LIST.length * 28 },
    { surface: 'review-packet', key: 'review-packet', actual: reviewPacketItems, min: GRADE_LIST.length * 12 },
    { surface: 'word-problem', key: 'word-problem', actual: wordProblemItems, min: WORD_PROBLEM_MATRIX.length },
  ];
  for (const floor of itemFloors) {
    if (floor.actual < floor.min) {
      pushFinding({
        kind: 'coverage-floor',
        surface: floor.surface,
        seed: baseSeed,
        source: `coverage-floor:${floor.key}`,
        detail: `Item count ${floor.actual} fell below minimum floor ${floor.min}`,
      });
    }
  }

  const wsOracleTotal = oracleStats['unit-worksheet'].total;
  const wsOracleMatched = oracleStats['unit-worksheet'].matched;
  const wsOracleCoverage = wsOracleTotal > 0 ? wsOracleMatched / wsOracleTotal : 0;
  if (wsOracleCoverage < UNIT_WORKSHEET_ORACLE_FLOOR) {
    pushFinding({
      kind: 'coverage-floor',
      surface: 'unit-worksheet',
      seed: baseSeed,
      source: 'coverage-floor:unit-worksheet-oracle',
      detail: `Unit worksheet oracle coverage ${(wsOracleCoverage * 100).toFixed(1)}% (${wsOracleMatched}/${wsOracleTotal}) fell below floor ${(UNIT_WORKSHEET_ORACLE_FLOOR * 100).toFixed(0)}%`,
    });
  }

  const formatOraclePct = (s: OracleSurfaceStat) =>
    s.total > 0 ? `${((s.matched * 100) / s.total).toFixed(1)}%` : '0.0%';

  const rankedUnmatched = [...unmatchedByGenerator.values()]
    .filter((g) => g.unmatched > 0)
    .sort((a, b) => b.unmatched - a.unmatched || a.id.localeCompare(b.id));

  const passed =
    hardCraftCount === 0 &&
    narrationCount === 0 &&
    oracleCount === 0 &&
    diagramCount === 0 &&
    plausibilityCount === 0 &&
    ratchetCount === 0 &&
    coverageFloorCount === 0;
  const status = passed ? 'PASS' : 'FAIL';

  const reportLines: string[] = [
    `# Organic Fresh-Seed Sanity Report — ${isoDate}`,
    '',
    `- **Status:** ${status}`,
    `- **Seed mode:** ${custom ? `custom (--seed=${baseSeed})` : 'daily rotating'}`,
    `- **Seeds tested:** \`${seeds.join('`, `')}\` (warm-ups & review packets: \`${warmUpSeeds.join('`, `')}\`)`,
    `- **Auto-discovered scope:** ${GRADE_LIST.length} grades · ${WORKSHEET_BUILDERS.length} worksheets · ${singleTopics.length} exit-ticket topics · ${WARM_UP_ROUTINES.length} warm-up routines · ${WORD_PROBLEM_MATRIX.length} word-problem matrix specs`,
    '',
    '## Surface Summary',
    '',
    '| Metric | Value |',
    '| --- | ---: |',
    `| Fresh items audited | ${totalItems} |`,
    `| Unit worksheet problems | ${worksheetItems} |`,
    `| Exit ticket questions | ${exitTicketItems} |`,
    `| Warm-up prompts | ${warmUpItems} |`,
    `| Review packet problems | ${reviewPacketItems} |`,
    `| Word problems | ${wordProblemItems} |`,
    `| Narration text fields scanned | ${narrationTextsChecked} |`,
    `| Diagram checks run | ${diagramChecked} |`,
    `| Math-oracle prompt matches verified | ${oracleChecked} |`,
    `| Question Craft avg score | ${avgScore} / 100 |`,
    `| Question Craft min score | ${craftMin} / 100 |`,
    `| Question Craft WARN count | ${craftWarnCount} |`,
    `| Question Craft WARN rate | ${warnRatePct}% (cap ${(ORGANIC_MAX_WARN_RATE * 100).toFixed(1)}%) |`,
    `| Ratchet status | ${ratchetCount === 0 ? 'PASS' : 'FAIL'} (avg >= ${ORGANIC_MIN_AVG_SCORE}, WARN rate <= ${(ORGANIC_MAX_WARN_RATE * 100).toFixed(1)}%) |`,
    `| Hard craft defects | ${hardCraftCount} |`,
    `| Narration / grammar findings | ${narrationCount} |`,
    `| Math-oracle mismatches | ${oracleCount} |`,
    `| Diagram mismatches | ${diagramCount} |`,
    `| Plausibility findings | ${plausibilityCount} |`,
    `| Ratchet breaches | ${ratchetCount} |`,
    `| Coverage floor breaches | ${coverageFloorCount} |`,
    '',
    '## Oracle Match Coverage',
    '',
    '| Surface | Matched | Total | Coverage % |',
    '| --- | ---: | ---: | ---: |',
    `| unit-worksheet | ${oracleStats['unit-worksheet'].matched} | ${oracleStats['unit-worksheet'].total} | ${formatOraclePct(oracleStats['unit-worksheet'])} |`,
    `| exit-ticket | ${oracleStats['exit-ticket'].matched} | ${oracleStats['exit-ticket'].total} | ${formatOraclePct(oracleStats['exit-ticket'])} |`,
    `| review-packet | ${oracleStats['review-packet'].matched} | ${oracleStats['review-packet'].total} | ${formatOraclePct(oracleStats['review-packet'])} |`,
    '',
    '## Ranked Top Unmatched Unit Worksheet Generators',
    '',
  ];

  if (rankedUnmatched.length > 0) {
    reportLines.push(
      '| Generator | Unmatched / Total | Sample Prompt | Sample Answer |',
      '| --- | ---: | --- | --- |'
    );
    for (const g of rankedUnmatched.slice(0, 15)) {
      const sp = (g.samplePrompt ?? '').replace(/\|/g, '\\|');
      const sa = (g.sampleAnswer ?? '').replace(/\|/g, '\\|');
      reportLines.push(`| \`${g.id}\` | ${g.unmatched} / ${g.total} | ${sp} | ${sa} |`);
    }
    reportLines.push('');
  } else {
    reportLines.push('All unit worksheet prompts matched the independent text oracle.', '');
  }

  if (findings.length > 0) {
    reportLines.push(`## Findings (${findings.length} total, showing first 25)`, '');
    for (const f of findings.slice(0, 25)) {
      reportLines.push(`- **[${f.kind}]** \`${f.surface}\` seed=\`${f.seed}\` \`${f.source}\`: ${f.detail}`);
    }
    reportLines.push('');
  } else {
    reportLines.push('## Findings', '', 'Zero hard craft, narration/grammar, math-oracle, diagram, plausibility, ratchet, or coverage-floor issues across all fresh random seeds.', '');
  }

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, reportLines.join('\n'), 'utf8');

  console.log(
    `Organic Fresh-Seed Sanity Audit (seeds ${seeds.join(',')}): ${status} — ${totalItems} fresh items · ws-oracle ${formatOraclePct(oracleStats['unit-worksheet'])} (${wsOracleMatched}/${wsOracleTotal}) · avg ${avgScore}/100 · min ${craftMin}/100 · warn ${warnRatePct}% · ${hardCraftCount} hard · ${narrationCount} narration · ${oracleCount} oracle · ${diagramCount} diagram · ${plausibilityCount} plausibility · ${ratchetCount} ratchet · ${coverageFloorCount} coverage-floor`
  );
  if (!passed) {
    for (const f of findings.slice(0, 15)) {
      console.error(`  [${f.kind}] ${f.surface} seed=${f.seed} ${f.source}: ${f.detail}`);
    }
    process.exitCode = 1;
  }
}

main();
