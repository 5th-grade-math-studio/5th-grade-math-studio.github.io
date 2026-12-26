import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateQuestionCraftItem } from '../src/audit/questionCraft.ts';
import { CURRICULUM_BY_GRADE, GRADE_LIST, formatGradeLabel } from '../src/data/curriculum.ts';
import { WORKSHEET_BUILDERS, withSeededMathRandom } from '../src/math/diagramAudit/auditor.ts';
import { evaluateQuestionDiagram } from '../src/math/diagramAudit/rules.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  type ExitTicketTopic,
} from '../src/math/exitTicket.ts';
import { verifyStepsSummaryEquations, verifyTextPromptWithOracle } from '../src/math/mathOracle.ts';
import { inspectTextForNarrationIssues } from '../src/math/narrationAudit.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
  worksheetVisualToPdfWorkspace,
} from '../src/math/printWorkspace.ts';
import { WARM_UP_ROUTINES, type WarmUpUnitNumber } from '../src/math/warmUp.ts';
import { generateWarmUpBatch } from '../src/math/warmUpGenerator.ts';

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

interface OrganicFinding {
  kind: 'hard-craft' | 'narration' | 'oracle' | 'diagram';
  surface: 'unit-worksheet' | 'exit-ticket' | 'warm-up';
  seed: number;
  source: string;
  detail: string;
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

  const pushFinding = (f: OrganicFinding) => {
    findings.push(f);
    if (f.kind === 'hard-craft') hardCraftCount += 1;
    else if (f.kind === 'narration') narrationCount += 1;
    else if (f.kind === 'oracle') oracleCount += 1;
    else if (f.kind === 'diagram') diagramCount += 1;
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
        if (oracle.matched) {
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
    for (const grade of GRADE_LIST) {
      const units = CURRICULUM_BY_GRADE[grade]?.units ?? [];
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

  const totalItems = worksheetItems + exitTicketItems + warmUpItems;
  const avgScore = craftCount > 0 ? Number((craftScoreSum / craftCount).toFixed(1)) : 100;
  const passed = hardCraftCount === 0 && narrationCount === 0 && oracleCount === 0 && diagramCount === 0;
  const status = passed ? 'PASS' : 'FAIL';

  const reportLines: string[] = [
    `# Organic Fresh-Seed Sanity Report — ${isoDate}`,
    '',
    `- **Status:** ${status}`,
    `- **Seed mode:** ${custom ? `custom (--seed=${baseSeed})` : 'daily rotating'}`,
    `- **Seeds tested:** \`${seeds.join('`, `')}\` (warm-ups: \`${warmUpSeeds.join('`, `')}\`)`,
    `- **Auto-discovered scope:** ${GRADE_LIST.length} grades · ${WORKSHEET_BUILDERS.length} worksheets · ${singleTopics.length} exit-ticket topics · ${WARM_UP_ROUTINES.length} warm-up routines`,
    '',
    '## Surface Summary',
    '',
    '| Metric | Value |',
    '| --- | ---: |',
    `| Fresh items audited | ${totalItems} |`,
    `| Unit worksheet problems | ${worksheetItems} |`,
    `| Exit ticket questions | ${exitTicketItems} |`,
    `| Warm-up prompts | ${warmUpItems} |`,
    `| Narration text fields scanned | ${narrationTextsChecked} |`,
    `| Diagram checks run | ${diagramChecked} |`,
    `| Math-oracle prompt matches verified | ${oracleChecked} |`,
    `| Question Craft avg score | ${avgScore} / 100 |`,
    `| Question Craft min score | ${craftMin} / 100 |`,
    `| Question Craft WARN count | ${craftWarnCount} |`,
    `| Hard craft defects | ${hardCraftCount} |`,
    `| Narration / grammar findings | ${narrationCount} |`,
    `| Math-oracle mismatches | ${oracleCount} |`,
    `| Diagram mismatches | ${diagramCount} |`,
    '',
  ];

  if (findings.length > 0) {
    reportLines.push(`## Findings (${findings.length} total, showing first 25)`, '');
    for (const f of findings.slice(0, 25)) {
      reportLines.push(`- **[${f.kind}]** \`${f.surface}\` seed=\`${f.seed}\` \`${f.source}\`: ${f.detail}`);
    }
    reportLines.push('');
  } else {
    reportLines.push('## Findings', '', 'Zero hard craft, narration/grammar, math-oracle, or diagram issues across all fresh random seeds.', '');
  }

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, reportLines.join('\n'), 'utf8');

  console.log(
    `Organic Fresh-Seed Sanity Audit (seeds ${seeds.join(',')}): ${status} — ${totalItems} fresh items · avg ${avgScore}/100 · min ${craftMin}/100 · ${hardCraftCount} hard · ${narrationCount} narration · ${oracleCount} oracle · ${diagramCount} diagram`
  );
  if (!passed) {
    for (const f of findings.slice(0, 15)) {
      console.error(`  [${f.kind}] ${f.surface} seed=${f.seed} ${f.source}: ${f.detail}`);
    }
    process.exitCode = 1;
  }
}

main();
