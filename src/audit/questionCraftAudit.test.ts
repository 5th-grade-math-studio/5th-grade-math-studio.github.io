import { describe, expect, it } from 'vitest';
import {
  APP_REGISTRY,
  type AppDomain,
  type AppModuleEntry,
} from '../data/appRegistry.ts';
import {
  evaluateQuestionCraftItem,
  evaluateQuestionCraftSet,
  renderTopQuestionsToPolishMarkdown,
  runQuestionCraftEvaluation,
  type QuestionCraftInputItem,
} from './questionCraft.ts';
import { collectQuestionCraftItems } from './questionCraftCollector.ts';
import type {
  AuditCheckContext,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
  NodeUrlLike,
} from './types.ts';
import { runUniversalQuestionCraftAudit } from './universalAudits.ts';

interface ExtendedNodeFsLike extends NodeFsLike {
  mkdirSync: (dirPath: string, opts?: { recursive?: boolean }) => void;
  mkdtempSync: (prefix: string) => string;
  rmSync: (targetPath: string, opts?: { recursive?: boolean; force?: boolean }) => void;
  writeFileSync: (filePath: string, data: string, encoding: 'utf8') => void;
}

interface NodeOsLike {
  tmpdir: () => string;
}

interface FeelScriptExports {
  TEACHER_RUBRIC_AXES: ReadonlyArray<{ axisNumber: number; title: string }>;
  parseFeelGradeFilter: (rawValue: string) => number | undefined;
  parseFeelCliArgs: (argv: readonly string[]) => {
    grade?: number;
    unit?: string;
    surface?: string;
    top: number;
    maxScore?: number;
    outPath: string;
    refresh: boolean;
    json: boolean;
    help: boolean;
  };
  filterQuestionCraftItems: (
    items: ReturnType<typeof runQuestionCraftEvaluation>['items'],
    options: { grade?: number; unit?: string; surface?: string; maxScore?: number; top: number }
  ) => {
    matched: ReturnType<typeof runQuestionCraftEvaluation>['items'];
    selected: ReturnType<typeof runQuestionCraftEvaluation>['items'];
  };
  buildFeelReviewPacket: (
    report: ReturnType<typeof runQuestionCraftEvaluation>,
    options: ReturnType<FeelScriptExports['parseFeelCliArgs']>,
    sourceMode?: 'cached-json' | 'in-memory'
  ) => {
    offline: true;
    apiKeysUsed: false;
    sourceMode: 'cached-json' | 'in-memory';
    rubric: ReadonlyArray<{ title: string }>;
    items: Array<{ id: string; grade?: number; gradeLabel: string }>;
  };
  renderFeelReviewPacketMarkdown: (
    packet: ReturnType<FeelScriptExports['buildFeelReviewPacket']>
  ) => string;
  loadOrComputeQuestionCraftReport: (
    repoRoot: string,
    refresh: boolean
  ) => Promise<{
    report: ReturnType<typeof runQuestionCraftEvaluation>;
    sourceMode: 'cached-json' | 'in-memory';
  }>;
  runFeelCli: (
    argv: readonly string[],
    repoRoot?: string
  ) => Promise<{
    exitCode: number;
    packet?: ReturnType<FeelScriptExports['buildFeelReviewPacket']>;
    mdPath?: string;
    jsonPath?: string;
  }>;
}

function getNodeBuiltin<T>(id: string): T {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  const mod = proc?.getBuiltinModule?.(id) as T | undefined;
  if (!mod) {
    throw new Error(`Node builtin "${id}" is required in questionCraftAudit.test.ts.`);
  }
  return mod;
}

function getRepoRoot(): string {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!proc?.cwd) {
    throw new Error('process.cwd() is required in questionCraftAudit.test.ts.');
  }
  return proc.cwd();
}

function buildContext(
  repoRoot: string,
  modules: readonly AppModuleEntry[],
  isCiMode = false
): AuditCheckContext {
  const domainSet = new Set<AppDomain>();
  for (const mod of modules) {
    domainSet.add(mod.domain);
  }
  return {
    repoRoot,
    isCiMode,
    activeDomains: [...domainSet],
    modules,
    getModulesByCapability: (cap, domain) =>
      modules.filter(
        (m) => m.capabilities[cap] === true && (domain === undefined || m.domain === domain)
      ),
    getModulesByDomain: (domain) => modules.filter((m) => m.domain === domain),
  };
}

function makeItem(overrides: Partial<QuestionCraftInputItem> = {}): QuestionCraftInputItem {
  return {
    id: overrides.id ?? 'sample-1',
    domain: overrides.domain ?? 'math',
    surface: overrides.surface ?? 'exit-ticket',
    grade: 'grade' in overrides ? overrides.grade : 3,
    unitId: overrides.unitId ?? 'unit-1',
    setId: overrides.setId ?? 'set-1',
    prompt: overrides.prompt ?? 'Maya has 4 packs of 6 stickers. How many stickers does she have?',
    singleBlank: overrides.singleBlank ?? true,
    isOpenRoutine: overrides.isOpenRoutine ?? false,
    ...overrides,
  };
}

describe('Tier 1 Question Craft Auditor (src/audit/questionCraft.ts)', () => {
  describe('Hard craft defects (FAIL)', () => {
    it('flags broken singular/plural agreement ("1 land amber", "1 layers", "place(s)") while preserving valid idioms', () => {
      for (const badPrompt of [
        'Use 1 land amber strip to show the distance.',
        'Build a prism with 1 layers of unit cubes.',
        'Identify the value in the place(s) column.',
      ]) {
        const res = evaluateQuestionCraftItem(makeItem({ prompt: badPrompt }));
        expect(res.hardDefects.map((d) => d.rule), badPrompt).toContain(
          'broken-singular-plural-agreement'
        );
        expect(res.subscores.phrasing).toBe(0);
      }

      for (const validPrompt of [
        'Trade 1 tens rod for 10 ones.',
        'Look at the 1 ones place on the chart.',
        'Measure 1/4 cup of water and 1.5 inches of string.',
      ]) {
        const res = evaluateQuestionCraftItem(makeItem({ prompt: validPrompt }));
        expect(
          res.hardDefects.map((d) => d.rule),
          validPrompt
        ).not.toContain('broken-singular-plural-agreement');
      }
    });

    it('flags multi-question single-blank prompts while exempting equations (?) and WODB/Notice & Wonder routines', () => {
      const failRes = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'What is the total length? How many pieces are left?',
          singleBlank: true,
          isOpenRoutine: false,
        })
      );
      expect(failRes.hardDefects.map((d) => d.rule)).toContain('multi-question-single-blank');
      expect(failRes.subscores.phrasing).toBe(0);

      // Equation placeholder (?) must NOT count as a second prose question
      const eqRes = evaluateQuestionCraftItem(
        makeItem({
          grade: 1,
          prompt: 'Find the missing addend in (7 + 3 = ?). What number completes it?',
          singleBlank: true,
        })
      );
      expect(eqRes.hardDefects.map((d) => d.rule)).not.toContain('multi-question-single-blank');

      // WODB & Notice & Wonder open routines must NOT false-fail even with multiple questions
      const wodbFlagRes = evaluateQuestionCraftItem(
        makeItem({
          surface: 'warm-up',
          prompt: 'Which shape has 3 sides? Which one has curved edges?',
          singleBlank: true,
          isOpenRoutine: true,
        })
      );
      expect(wodbFlagRes.hardDefects).toEqual([]);

      const wodbPrefixRes = evaluateQuestionCraftItem(
        makeItem({
          surface: 'warm-up',
          prompt:
            "5-MINUTE WARM-UP (Which One Doesn't Belong? / ¿Cuál no pertenece?): Look at 12, 15, 18, and 20. Which one does not belong? Why?",
          singleBlank: true,
        })
      );
      expect(wodbPrefixRes.hardDefects).toEqual([]);

      const noticePrefixRes = evaluateQuestionCraftItem(
        makeItem({
          surface: 'warm-up',
          prompt: 'NOTICE & WONDER: What do you notice? What do you wonder?',
          singleBlank: true,
        })
      );
      expect(noticePrefixRes.hardDefects).toEqual([]);
    });

    it('flags duplicate normalized prompts in worksheet/exit-ticket sets while excluding demo-narration', () => {
      const dupReport = runQuestionCraftEvaluation([
        makeItem({
          id: 'et-1',
          surface: 'exit-ticket',
          setId: 'et-set-a',
          prompt: 'Round 4.67 to the nearest tenth.',
        }),
        makeItem({
          id: 'et-2',
          surface: 'exit-ticket',
          setId: 'et-set-a',
          prompt: 'Round   4.67 to the nearest tenth.',
        }),
      ]);
      expect(dupReport.hardDefectCount).toBe(2);
      expect(dupReport.items[0]?.hardDefects.map((d) => d.rule)).toContain('duplicate-set-prompts');
      expect(dupReport.items[0]?.subscores.variety).toBe(0);

      const demoReport = runQuestionCraftEvaluation([
        makeItem({
          id: 'demo-1',
          surface: 'demo-narration',
          setId: 'demo-set-a',
          singleBlank: false,
          prompt: 'Count each equal group to check the total.',
        }),
        makeItem({
          id: 'demo-2',
          surface: 'demo-narration',
          setId: 'demo-set-a',
          singleBlank: false,
          prompt: 'Count each equal group to check the total.',
        }),
      ]);
      expect(demoReport.hardDefectCount).toBe(0);
    });

    it('flags verbatim-echo hints (exact match, >=85% overlap contained, or broken placeholder)', () => {
      const exactHint = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Divide 48 into 6 equal groups.',
          hint: 'Divide 48 into 6 equal groups.',
          hintRole: 'student-hint',
        })
      );
      expect(exactHint.hardDefects.map((d) => d.rule)).toContain('verbatim-echo-hint');
      expect(exactHint.subscores.hint).toBe(0);

      const containedHint = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Find the product of 24 and 15 using partial products.',
          hint: 'Find the product of 24 and 15 using partial',
          hintRole: 'student-hint',
        })
      );
      expect(containedHint.hardDefects.map((d) => d.rule)).toContain('verbatim-echo-hint');

      const brokenHint = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Solve 12 × 4.',
          hint: 'Try breaking undefined into tens and ones.',
          hintRole: 'student-hint',
        })
      );
      expect(brokenHint.hardDefects.map((d) => d.rule)).toContain('verbatim-echo-hint');
    });

    it('flags broken interpolation/empty prompts and extreme grade-band overload', () => {
      for (const broken of ['', 'Hi', 'Find NaN + 5.', 'Total is undefined.', 'Use [TODO] units.']) {
        const res = evaluateQuestionCraftItem(makeItem({ prompt: broken }));
        expect(res.hardDefects.map((d) => d.rule), broken).toContain(
          'broken-interpolation-or-empty'
        );
      }

      // Kindergarten hardMaxWords is 65; 70 words triggers extreme-grade-overload
      const longK = Array.from({ length: 70 }, () => 'count').join(' ') + '.';
      const kOverload = evaluateQuestionCraftItem(makeItem({ grade: 0, prompt: longK }));
      expect(kOverload.hardDefects.map((d) => d.rule)).toContain('extreme-grade-overload');
      expect(kOverload.subscores.reading).toBe(0);
    });
  });

  describe('Non-blocking polish WARNs & grade-band calibration', () => {
    it('warns on repetitive-set-stems (>=60% / >=3 consecutive) and back-to-back-name-or-scenario with zero hard defects', () => {
      const stemItems = [1, 2, 3, 4].map((n) =>
        makeItem({
          id: `stem-${n}`,
          surface: 'worksheet',
          setId: 'ws-repetitive',
          prompt: `Find the product of ${n + 2} and ${n + 5}.`,
        })
      );
      const stemReport = runQuestionCraftEvaluation(stemItems);
      expect(stemReport.hardDefectCount).toBe(0);
      expect(stemReport.warningItemCount).toBe(4);
      expect(
        stemReport.items.every((r) => r.warnings.some((w) => w.rule === 'repetitive-set-stems'))
      ).toBe(true);

      const consecutiveItems = [
        makeItem({
          id: 'c-1',
          surface: 'exit-ticket',
          setId: 'et-consec',
          prompt: 'Solve the addition problem 12 + 5.',
        }),
        makeItem({
          id: 'c-2',
          surface: 'exit-ticket',
          setId: 'et-consec',
          prompt: 'Solve the addition problem 13 + 6.',
        }),
        makeItem({
          id: 'c-3',
          surface: 'exit-ticket',
          setId: 'et-consec',
          prompt: 'Solve the addition problem 14 + 7.',
        }),
        makeItem({
          id: 'c-4',
          surface: 'exit-ticket',
          setId: 'et-consec',
          prompt: 'Maya shares 8 apples equally.',
        }),
        makeItem({
          id: 'c-5',
          surface: 'exit-ticket',
          setId: 'et-consec',
          prompt: 'Maya packs 9 pears in boxes.',
        }),
      ];
      const penalties = evaluateQuestionCraftSet(consecutiveItems);
      expect(penalties.get('c-1')?.warnings.map((w) => w.rule)).toContain('repetitive-set-stems');
      expect(penalties.get('c-5')?.warnings.map((w) => w.rule)).toContain(
        'back-to-back-name-or-scenario'
      );
    });

    it('fails hard on grammar-article-or-verb-slip and agreement defects; warns on stacked-parentheticals, ambiguous-directional-wording, robotic-template-phrasing, and hint polish rules', () => {
      const verbSlip = evaluateQuestionCraftItem(
        makeItem({ grade: 0, prompt: 'Which one is holds more?' })
      );
      expect(verbSlip.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const articleSlip = evaluateQuestionCraftItem(
        makeItem({ prompt: 'Draw a Equilateral Triangle on the dot paper.' })
      );
      expect(articleSlip.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const consonantAnSlip = evaluateQuestionCraftItem(
        makeItem({ prompt: 'Draw an square on the grid.' })
      );
      expect(consonantAnSlip.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const pluralIsSlip = evaluateQuestionCraftItem(
        makeItem({ grade: 0, prompt: '4 red counters is fewer than 9 blue counters.' })
      );
      expect(pluralIsSlip.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const onePluralVerbSlip = evaluateQuestionCraftItem(
        makeItem({ grade: 0, prompt: '1 block go in the box.' })
      );
      expect(onePluralVerbSlip.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const pluralSingularSlip = evaluateQuestionCraftItem(
        makeItem({ grade: 1, prompt: 'Maya has 3 apple on the plate.' })
      );
      expect(pluralSingularSlip.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const validArticle = evaluateQuestionCraftItem(
        makeItem({ prompt: 'Bus A arrives first. Use a unit cube to measure for an hour.' })
      );
      expect(validArticle.hardDefects.map((d) => d.rule)).not.toContain(
        'grammar-article-or-verb-slip'
      );

      const stackedParens = evaluateQuestionCraftItem(
        makeItem({
          prompt:
            'Add the fractions (remember to match the bottom numbers first) and write the sum (use simplest form when possible).',
        })
      );
      expect(stackedParens.warnings.map((w) => w.rule)).toContain('stacked-parentheticals');

      const numericParens = evaluateQuestionCraftItem(
        makeItem({
          grade: 5,
          prompt: 'Plot the points (0, 0), (2, 3), and (4, 6) on the coordinate grid.',
        })
      );
      expect(numericParens.warnings.map((w) => w.rule)).not.toContain('stacked-parentheticals');

      const vagueDir = evaluateQuestionCraftItem(
        makeItem({ prompt: 'Look at the tile on the left.' })
      );
      expect(vagueDir.warnings.map((w) => w.rule)).toContain('ambiguous-directional-wording');

      const exemptDirs = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'How many cookies are left over? Identify any right angle or right triangle.',
        })
      );
      expect(exemptDirs.warnings.map((w) => w.rule)).not.toContain(
        'ambiguous-directional-wording'
      );

      const stiffK2 = evaluateQuestionCraftItem(
        makeItem({ grade: 1, prompt: 'Compute the sum of 6 and 7.' })
      );
      expect(stiffK2.warnings.map((w) => w.rule)).toContain('robotic-template-phrasing');

      const shortHint = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Divide 450 by 100.',
          hint: 'Use ÷ 10².',
          hintRole: 'student-hint',
        })
      );
      expect(shortHint.warnings.map((w) => w.rule)).toContain('cryptic-short-hint');

      const longHint = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Find 3/4 + 1/8.',
          hint:
            'Start by rewriting three fourths with eighths as the denominator so both fractions match, then add only the numerators carefully while keeping eighths as your denominator before checking your final answer.',
          hintRole: 'student-hint',
        })
      );
      expect(longHint.warnings.map((w) => w.rule)).toContain('overlong-hint');

      const coldHint = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Compare 0.45 and 0.5.',
          hint: 'Forty-five hundredths and five tenths.',
          hintRole: 'student-hint',
        })
      );
      expect(coldHint.warnings.map((w) => w.rule)).toContain('cold-or-echo-heavy-hint');
    });

    it('detects prose parentheticals with 1-letter words ("a") and sentence-initial "A" + vowel slips while keeping Bus A exempt', () => {
      const twoProseWithArticle = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Choose a shape (like a square) (and not a circle) to model it.',
        })
      );
      expect(twoProseWithArticle.warnings.map((w) => w.rule)).toContain('stacked-parentheticals');

      const sentenceInitialArticle = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'A equilateral triangle has three equal sides.',
        })
      );
      expect(sentenceInitialArticle.hardDefects.map((d) => d.rule)).toContain(
        'grammar-article-or-verb-slip'
      );

      const labelExempt = evaluateQuestionCraftItem(
        makeItem({
          prompt: 'Bus A arrives at 2:00. Option A is correct.',
        })
      );
      expect(labelExempt.hardDefects.map((d) => d.rule)).not.toContain(
        'grammar-article-or-verb-slip'
      );

      const numVowelBad = evaluateQuestionCraftItem(
        makeItem({ prompt: 'Find the area of a 8 × 6 rectangle.' })
      );
      expect(numVowelBad.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const numConsonantAnBad = evaluateQuestionCraftItem(
        makeItem({ prompt: 'This is an 180° angle.' })
      );
      expect(numConsonantAnBad.hardDefects.map((d) => d.rule)).toContain('grammar-article-or-verb-slip');

      const numGood = evaluateQuestionCraftItem(
        makeItem({ prompt: 'Find the area of an 8 × 6 rectangle. This is a 180° angle.' })
      );
      expect(numGood.hardDefects.map((d) => d.rule)).not.toContain('grammar-article-or-verb-slip');
    });

    it('applies tighter reading bounds for Kindergarten (grade === 0) than Grade 5 (falsy-zero safe)', () => {
      const prompt34Words =
        'Elena collected shiny shells along the sunny beach on Saturday morning and sorted them into small blue trays by color so her class could count every group together before lunch time.';
      const kRes = evaluateQuestionCraftItem(makeItem({ grade: 0, prompt: prompt34Words }));
      const g5Res = evaluateQuestionCraftItem(makeItem({ grade: 5, prompt: prompt34Words }));

      expect(kRes.warnings.map((w) => w.rule)).toContain('word-count-above-grade-target');
      expect(g5Res.warnings.map((w) => w.rule)).not.toContain('word-count-above-grade-target');
      expect(kRes.score).toBeLessThan(g5Res.score);

      const md = renderTopQuestionsToPolishMarkdown(runQuestionCraftEvaluation([kRes.item]));
      expect(md).toContain('Kindergarten');
      expect(md).not.toMatch(/\bGrade 0\b/);
    });
  });

  describe('Auto-discovery, Layer A isolation & live 42-unit evaluation', () => {
    it('auto-discovers a newly scaffolded non-math engine and worksheet in os.tmpdir()', async () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const osMod = getNodeBuiltin<NodeOsLike>('node:os');
      const tmpRoot = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-qcraft-scaffold-'));

      try {
        const writeFile = (rel: string, content: string) => {
          const abs = pathMod.join(tmpRoot, ...rel.split('/'));
          fsMod.mkdirSync(pathMod.dirname(abs), { recursive: true });
          fsMod.writeFileSync(abs, content, 'utf8');
        };

        writeFile(
          'src/data/appRegistry.ts',
          [
            'export const SUBJECT_REGISTRY = {',
            "  science: { id: 'science', enabled: true, engineDir: 'src/science' },",
            '};',
            '',
          ].join('\n')
        );
        writeFile(
          'src/science/weatherLab.ts',
          [
            "export const WEATHER_PRESETS = [{ id: 'rain-1', a: 4, b: 3 }];",
            'export function solveWeatherLab(a: number, b: number) {',
            '  return {',
            '    steps: [',
            '      { narration: `Compare ${a} inches of rain to ${b} inches of rain on the gauge.` },',
            '    ],',
            '  };',
            '}',
            '',
          ].join('\n')
        );
        writeFile(
          'src/units/science-weather/worksheet.ts',
          [
            'export function buildScienceWeatherWorksheet() {',
            '  return {',
            "    title: 'Weather Gauge Lab',",
            "    subtitle: 'Grade 3 · Science',",
            "    directions: 'Read each gauge carefully.',",
            '    problems: [',
            "      { id: 1, prompt: 'How many more inches fell on Tuesday than Monday?', answer: '1', stepsSummary: 'Subtract Monday from Tuesday.' },",
            '    ],',
            '  };',
            '}',
            '',
          ].join('\n')
        );

        const modEntry: AppModuleEntry = {
          id: 'science-weather-lab',
          path: '/science/weather-lab',
          title: 'Weather Lab',
          domain: 'science',
          kind: 'studio',
          grade: 3,
          unitId: 'unit-1',
          unitDir: 'src/units/science-weather',
          capabilities: {
            has4Modes: true,
            hasWorksheet: true,
            hasPrintLayout: true,
            hasReadAloud: true,
            hasBilingualGlossary: false,
          },
        };
        const ctx = buildContext(tmpRoot, [modEntry], true);
        const collected = await collectQuestionCraftItems(ctx);

        expect(
          collected.some(
            (c) =>
              c.domain === 'science' &&
              c.surface === 'demo-narration' &&
              c.prompt.includes('4 inches of rain')
          )
        ).toBe(true);
        expect(
          collected.some(
            (c) =>
              c.domain === 'science' &&
              c.surface === 'worksheet' &&
              c.prompt.includes('Tuesday than Monday')
          )
        ).toBe(true);

        const report = runQuestionCraftEvaluation(collected);
        expect(report.hardDefectCount).toBe(0);
      } finally {
        fsMod.rmSync(tmpRoot, { recursive: true, force: true });
      }
    });

    it('keeps Layer A questionCraft.ts & questionCraftCollector.ts free of domain-specific math/curriculum/store-kit/script imports', () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const repoRoot = getRepoRoot();
      const urlProtocolRegex = new RegExp('https?' + '://', 'i');

      for (const rel of ['src/audit/questionCraft.ts', 'src/audit/questionCraftCollector.ts']) {
        const src = fsMod.readFileSync(pathMod.join(repoRoot, ...rel.split('/')), 'utf8');
        expect(src, rel).not.toMatch(/from\s+['"][^'"]*src\/math/);
        expect(src, rel).not.toMatch(/from\s+['"][^'"]*\.\.\/math\//);
        expect(src, rel).not.toMatch(/from\s+['"][^'"]*curriculum/);
        expect(src, rel).not.toMatch(/from\s+['"][^'"]*store-kit/);
        expect(src, rel).not.toMatch(/from\s+['"][^'"]*scripts\//);
        expect(src, rel).not.toMatch(urlProtocolRegex);
      }
    });

    it(
      'passes live 42-unit runUniversalQuestionCraftAudit across all 5 surfaces with 0 hard defects without mutating reports/',
      async () => {
        const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
        const pathMod = getNodeBuiltin<NodePathLike>('node:path');
        const osMod = getNodeBuiltin<NodeOsLike>('node:os');
        const repoRoot = getRepoRoot();
        const liveCtx = buildContext(repoRoot, APP_REGISTRY, true);

        const reportFile = pathMod.join(repoRoot, 'reports', 'top-questions-to-polish.md');
        const beforeMtime = fsMod.existsSync(reportFile)
          ? fsMod.statSync(reportFile).mtimeMs
          : undefined;

        const outcome = await runUniversalQuestionCraftAudit(liveCtx, { writeReports: false });
        expect(outcome.id).toBe('universal-question-craft');
        expect(outcome.layer).toBe('universal');
        expect(outcome.status).toBe('PASS');
        expect(outcome.findingCount).toBe(0);
        expect(outcome.checkedCount).toBeGreaterThan(4000);

        const afterMtime = fsMod.existsSync(reportFile)
          ? fsMod.statSync(reportFile).mtimeMs
          : undefined;
        expect(afterMtime).toBe(beforeMtime);

        const items = await collectQuestionCraftItems(liveCtx);
        const surfaces = new Set(items.map((it) => it.surface));
        for (const expectedSurface of [
          'exit-ticket',
          'warm-up',
          'worksheet',
          'word-problem',
          'demo-narration',
        ]) {
          expect(surfaces.has(expectedSurface as QuestionCraftInputItem['surface'])).toBe(true);
        }

        // Also verify report writing into an isolated temp directory
        const tmpReportDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-qcraft-rep-'));
        try {
          const writeOutcome = await runUniversalQuestionCraftAudit(liveCtx, {
            writeReports: true,
            reportDir: tmpReportDir,
          });
          expect(writeOutcome.status).toBe('PASS');
          expect(fsMod.existsSync(pathMod.join(tmpReportDir, 'top-questions-to-polish.md'))).toBe(
            true
          );
          expect(fsMod.existsSync(pathMod.join(tmpReportDir, 'question-craft-report.json'))).toBe(
            true
          );
        } finally {
          fsMod.rmSync(tmpReportDir, { recursive: true, force: true });
        }
      },
      30_000
    );

    it(
      'fails runUniversalQuestionCraftAudit when score or polish-WARN ratchets are breached',
      async () => {
        const liveCtx = buildContext(getRepoRoot(), APP_REGISTRY, true);

        const scoreBreach = await runUniversalQuestionCraftAudit(liveCtx, {
          writeReports: false,
          minAverageScore: 100.1,
        });
        expect(scoreBreach.status).toBe('FAIL');
        expect(scoreBreach.summary).toContain('RATCHET BREACH');
        expect(scoreBreach.details?.some((d) => d.includes('ratchet floor 100.1/100'))).toBe(true);

        const warnBreach = await runUniversalQuestionCraftAudit(liveCtx, {
          writeReports: false,
          maxPolishWarns: -1,
        });
        expect(warnBreach.status).toBe('FAIL');
        expect(warnBreach.summary).toContain('RATCHET BREACH');
        expect(warnBreach.details?.some((d) => d.includes('ratchet cap -1'))).toBe(true);
      },
      30_000
    );

    it(
      'regression check: live 42-unit Question Craft evaluation has 0 hard defects and 0 items with score <= 80',
      async () => {
        const repoRoot = getRepoRoot();
        const liveCtx = buildContext(repoRoot, APP_REGISTRY, true);
        const items = await collectQuestionCraftItems(liveCtx);
        const report = runQuestionCraftEvaluation(items);

        expect(report.checkedCount).toBeGreaterThan(4000);
        expect(report.hardDefectCount).toBe(0);

        const lowCraftItems = report.items
          .filter((r) => r.score <= 80)
          .map((r) => ({
            id: r.item.id,
            score: r.score,
            hardDefects: r.hardDefects.map((d) => d.rule),
            warnings: r.warnings.map((w) => w.rule),
            prompt: r.item.prompt,
          }));
        expect(lowCraftItems).toEqual([]);
      },
      30_000
    );
  });

  describe('Tier 2 Offline Teacher Critic CLI (scripts/auditFeel.ts)', () => {
    it('parses CLI flags falsy-zero safely, filters items, and renders all 5 rubric axes + Before/After slots offline without AI branding', async () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const osMod = getNodeBuiltin<NodeOsLike>('node:os');
      const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');

      const feelUrl = urlMod.pathToFileURL(
        pathMod.join(getRepoRoot(), 'scripts', 'auditFeel.ts')
      ).href;
      const feel = (await import(/* @vite-ignore */ feelUrl)) as FeelScriptExports;

      expect(feel.parseFeelGradeFilter('k')).toBe(0);
      expect(feel.parseFeelGradeFilter('0')).toBe(0);
      expect(feel.parseFeelGradeFilter('5')).toBe(5);
      expect(feel.parseFeelGradeFilter('all')).toBeUndefined();

      const parsed = feel.parseFeelCliArgs([
        '--grade',
        'k',
        '--unit',
        'gk-u1',
        '--surface',
        'warm-up',
        '--top',
        '5',
        '--max-score',
        '90',
        '--refresh',
      ]);
      expect(parsed.grade).toBe(0);
      expect(parsed.unit).toBe('gk-u1');
      expect(parsed.surface).toBe('warm-up');
      expect(parsed.top).toBe(5);
      expect(parsed.maxScore).toBe(90);
      expect(parsed.refresh).toBe(true);

      const sampleReport = runQuestionCraftEvaluation([
        makeItem({
          id: 'gk-u1-w1',
          grade: 0,
          unitId: 'gk-u1',
          surface: 'warm-up',
          setId: 'wu-k-1',
          prompt: 'Which one is holds more?',
          hint: 'Look at the taller cup.',
          hintRole: 'student-hint',
        }),
        makeItem({
          id: 'g5-u1-w1',
          grade: 5,
          unitId: 'g5-u1',
          surface: 'exit-ticket',
          setId: 'et-5-1',
          prompt: 'Find the volume of a prism with length 4, width 3, and height 2.',
        }),
      ]);

      const filtered = feel.filterQuestionCraftItems(sampleReport.items, parsed);
      expect(filtered.matched.map((m) => m.item.id)).toEqual(['gk-u1-w1']);
      expect(filtered.selected.length).toBe(1);

      const packet = feel.buildFeelReviewPacket(sampleReport, parsed, 'in-memory');
      expect(packet.offline).toBe(true);
      expect(packet.apiKeysUsed).toBe(false);
      expect(packet.items[0]?.grade).toBe(0);
      expect(packet.items[0]?.gradeLabel).toBe('Kindergarten');

      const md = feel.renderFeelReviewPacketMarkdown(packet);
      for (const axisTitle of [
        'First-Read Clarity',
        'Warmth & Natural Voice',
        'Hint Empathy',
        'Prompt-to-Visual Harmony',
        'Concrete Before → After Rewrite',
      ]) {
        expect(md).toContain(axisTitle);
      }
      expect(md).toContain('**Before:**');
      expect(md).toContain('Proposed Prompt:');
      expect(md).toContain('Proposed Hint:');
      expect(md).toContain('Rewrite Rationale:');
      expect(md).not.toMatch(/\b(?:AI|Gemini|LLM|Powered by AI)\b/);

      // Cold-start fallback in an isolated temp repo without cached JSON, plus CLI packet output
      const tmpOutDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-feel-cli-'));
      try {
        const coldReport = await feel.loadOrComputeQuestionCraftReport(tmpOutDir, false);
        expect(coldReport.sourceMode).toBe('in-memory');
        expect(coldReport.report.checkedCount).toBeGreaterThan(4000);

        const mdOut = pathMod.join(tmpOutDir, 'packet.md');
        const cliRes = await feel.runFeelCli(
          ['--grade', 'k', '--top', '3', '--out', mdOut],
          getRepoRoot()
        );
        expect(cliRes.exitCode).toBe(0);
        expect(cliRes.packet?.offline).toBe(true);
        expect(cliRes.packet?.apiKeysUsed).toBe(false);
        expect(fsMod.existsSync(mdOut)).toBe(true);
        expect(fsMod.existsSync(pathMod.join(tmpOutDir, 'packet.json'))).toBe(true);
      } finally {
        fsMod.rmSync(tmpOutDir, { recursive: true, force: true });
      }
    });
  });

  describe('Parser precision fixes (zero false positives)', () => {
    it('excludes symbol tokens, strips (Vocab: ...) footnotes, masks numeric commas, normalizes CCSS terms, and handles non-spatial left/right', () => {
      const dots = evaluateQuestionCraftItem(
        makeItem({
          grade: 0,
          prompt: 'Sorted "Buttons" (Red: ● ● ● ● ● ● | Blue: ● ● ● ● ● ● ●). How many Red?',
        })
      );
      expect(dots.metrics.wordCount).toBeLessThan(15);

      const vocab = evaluateQuestionCraftItem(
        makeItem({
          grade: 2,
          prompt:
            'Pair 8 counters by 2s. Is 8 even? (Vocab: Agrupar (reagrupar 10 unidades) — Cambiar 10 cubos por 1 barra.)',
        })
      );
      expect(vocab.metrics.fleschKincaid).toBeLessThanOrEqual(6.5);

      const coords = evaluateQuestionCraftItem(
        makeItem({
          grade: 5,
          prompt: 'Find the next ordered pair in the pattern "+2 right, +3 up": (0, 0), (2, 3), (4, 6), ___',
        })
      );
      expect(coords.warnings.map((w) => w.rule)).not.toContain('dense-clause-structure');

      const ccssQuad = evaluateQuestionCraftItem(
        makeItem({
          grade: 3,
          prompt: 'Which quadrilateral has ONLY 1 pair of parallel sides?',
        })
      );
      expect(ccssQuad.warnings.map((w) => w.rule)).not.toContain('reading-level-above-grade');

      const subLeft = evaluateQuestionCraftItem(
        makeItem({
          grade: 0,
          prompt: 'There are 7 blocks. 4 blocks go away. How many blocks are left?',
        })
      );
      expect(subLeft.warnings.map((w) => w.rule)).not.toContain('ambiguous-directional-wording');

      const isRight = evaluateQuestionCraftItem(
        makeItem({
          grade: 3,
          prompt: 'Tessa wrote: 0 ÷ 5 = 5. Is Tessa right?',
        })
      );
      expect(isRight.warnings.map((w) => w.rule)).not.toContain('ambiguous-directional-wording');

      const stillFlagsVague = evaluateQuestionCraftItem(
        makeItem({
          grade: 3,
          prompt: 'Now move it to make a match.',
        })
      );
      expect(stillFlagsVague.warnings.map((w) => w.rule)).toContain('ambiguous-directional-wording');
    });

    it('masks short inline lists (R2) without triggering dense-clause-structure while still flagging genuinely dense multi-clause prose', () => {
      const validInlineLists: Array<{ grade: 0 | 1 | 2 | 3 | 4 | 5; prompt: string }> = [
        {
          grade: 2,
          prompt: 'Count the coins by 25s, 10s, 5s, and 1s to get 35¢ in coins.',
        },
        {
          grade: 2,
          prompt:
            'Group the coins from greatest value to least: quarters (25¢), dimes (10¢), nickels (5¢), and pennies (1¢).',
        },
        {
          grade: 3,
          prompt: 'Choose A, B, C, or D.',
        },
        {
          grade: 2,
          prompt: 'Compare 2, 4, 6, and 8.',
        },
        {
          grade: 1,
          prompt: 'Sort apples, bananas, and pears.',
        },
        {
          grade: 2,
          prompt: '605 and 605 have the exact same hundreds, tens, and ones, so 605 = 605.',
        },
        {
          grade: 5,
          prompt:
            'Find the next ordered pair in the pattern (x: Start 2, +1; y: Start 4, +2): (2, 4), (3, 6), (4, 8), ___',
        },
        {
          grade: 2,
          prompt: 'Count votes: Apples: 7, Bananas: 4, Berries: 9, and Pears: 3.',
        },
      ];

      for (const sample of validInlineLists) {
        const res = evaluateQuestionCraftItem(
          makeItem({ grade: sample.grade, prompt: sample.prompt })
        );
        expect(res.warnings.map((w) => w.rule), sample.prompt).not.toContain(
          'dense-clause-structure'
        );
      }

      const adversarialDenseProse: Array<{
        grade: 0 | 1 | 2 | 3 | 4 | 5;
        prompt: string;
        minClauses: number;
      }> = [
        {
          grade: 3,
          prompt: 'First, read the prompt, check the units, write the steps, and solve.',
          minClauses: 5,
        },
        {
          grade: 2,
          prompt:
            'Maya eats 4 apples, Owen buys 5 pears, Elena bakes 6 pies, and Liam sells 7 tarts.',
          minClauses: 4,
        },
        {
          grade: 3,
          prompt:
            'When Maya arrives, she opens her book, sharpens her pencil, checks her work, and raises her hand because she is ready.',
          minClauses: 7,
        },
        {
          grade: 2,
          prompt: 'Maya runs, Owen jumps, Liam hops, and Ava claps.',
          minClauses: 4,
        },
        {
          grade: 2,
          prompt: 'Tap 4, skip 8, circle 12, and shade 16.',
          minClauses: 4,
        },
        {
          grade: 3,
          prompt: 'First, trace sides, mark corners, tap vertices, and label shapes.',
          minClauses: 5,
        },
      ];

      for (const sample of adversarialDenseProse) {
        const res = evaluateQuestionCraftItem(
          makeItem({ grade: sample.grade, prompt: sample.prompt })
        );
        expect(res.metrics.clausesPerSentence, sample.prompt).toBeGreaterThanOrEqual(
          sample.minClauses
        );
        expect(res.warnings.map((w) => w.rule), sample.prompt).toContain(
          'dense-clause-structure'
        );
      }
    });
  });
});
