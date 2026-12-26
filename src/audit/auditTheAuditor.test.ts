import { describe, expect, it } from 'vitest';
import type { AppDomain, AppModuleEntry } from '../data/appRegistry.ts';
import { evaluateQuestionDiagram } from '../math/diagramAudit/rules.ts';
import type { AuditQuestionInput } from '../math/diagramAudit/types.ts';
import {
  verifyStepsSummaryEquations,
  verifyTextPromptWithOracle,
  verifyWorksheetVisualWithOracle,
} from '../math/mathOracle.ts';
import {
  inspectTextForNarrationIssues,
  scanUnsafeArticleInterpolations,
} from '../math/narrationAudit.ts';
import { evaluateQuestionCraftItem, type QuestionCraftInputItem } from './questionCraft.ts';
import type {
  AuditCheckContext,
  NodeCryptoLike,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
} from './types.ts';
import {
  BUNDLE_BUDGET_MAX_SINGLE_CHUNK_KB,
  runUniversalQuestionCraftAudit,
  scanSourceFilesForUniversalHygiene,
  verifyDistArtifacts,
} from './universalAudits.ts';

interface ExtendedNodeFsLike extends NodeFsLike {
  mkdirSync: (dirPath: string, opts?: { recursive?: boolean }) => void;
  mkdtempSync: (prefix: string) => string;
  rmSync: (targetPath: string, opts?: { recursive?: boolean; force?: boolean }) => void;
  writeFileSync: (filePath: string, data: string | Uint8Array, encoding?: 'utf8') => void;
}

interface NodeOsLike {
  tmpdir: () => string;
}

function getNodeBuiltin<T>(id: string): T {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  const mod = proc?.getBuiltinModule?.(id) as T | undefined;
  if (!mod) {
    throw new Error(`Node builtin "${id}" is required in src/audit/auditTheAuditor.test.ts.`);
  }
  return mod;
}

function sha384Integrity(content: string | Uint8Array): string {
  const cryptoMod = getNodeBuiltin<NodeCryptoLike>('node:crypto');
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
  return `sha384-${cryptoMod.createHash('sha384').update(bytes).digest('base64')}`;
}

function buildMockContext(
  repoRoot: string,
  modules: readonly AppModuleEntry[]
): AuditCheckContext {
  const domainSet = new Set<AppDomain>(modules.map((m) => m.domain));
  return {
    repoRoot,
    isCiMode: true,
    activeDomains: [...domainSet],
    modules,
    getModulesByCapability: (cap, domain) =>
      modules.filter(
        (m) => m.capabilities[cap] === true && (domain === undefined || m.domain === domain)
      ),
    getModulesByDomain: (domain) => modules.filter((m) => m.domain === domain),
  };
}

function makeCraftItem(overrides: Partial<QuestionCraftInputItem> = {}): QuestionCraftInputItem {
  return {
    id: overrides.id ?? 'meta-q-1',
    domain: overrides.domain ?? 'math',
    surface: overrides.surface ?? 'exit-ticket',
    grade: 'grade' in overrides ? overrides.grade : 5,
    unitId: overrides.unitId ?? 'unit-4',
    setId: overrides.setId ?? 'meta-set-1',
    prompt: overrides.prompt ?? 'Divide: 768 ÷ 24 = ___',
    hint: overrides.hint ?? 'Estimate how many times 24 goes into 76 tens first.',
    hintRole: overrides.hintRole ?? 'student-hint',
    expectedDisplay: overrides.expectedDisplay ?? '32',
    singleBlank: overrides.singleBlank ?? true,
    isOpenRoutine: overrides.isOpenRoutine ?? false,
    ...overrides,
  };
}

function createSyntheticDistFixture(
  fsMod: ExtendedNodeFsLike,
  pathMod: NodePathLike,
  tmpRoot: string,
  opts?: {
    omitCsp?: boolean;
    tamperSri?: boolean;
    externalCdnUrl?: boolean;
    oversizedChunk?: boolean;
  }
): string {
  const distDir = pathMod.join(tmpRoot, 'dist');
  const assetsDir = pathMod.join(distDir, 'assets');
  const wellKnownDir = pathMod.join(distDir, '.well-known');
  fsMod.mkdirSync(assetsDir, { recursive: true });
  fsMod.mkdirSync(wellKnownDir, { recursive: true });

  const jsBody = 'console.log("ok");\n';
  const cssBody = 'body { margin: 0; }\n';
  const jsFile = pathMod.join(assetsDir, 'index-meta.js');
  const cssFile = pathMod.join(assetsDir, 'index-meta.css');
  fsMod.writeFileSync(jsFile, jsBody, 'utf8');
  fsMod.writeFileSync(cssFile, cssBody, 'utf8');

  if (opts?.oversizedChunk) {
    const bigBytes = new Uint8Array((BUNDLE_BUDGET_MAX_SINGLE_CHUNK_KB + 10) * 1024);
    bigBytes.fill(65); // 'A'
    fsMod.writeFileSync(pathMod.join(assetsDir, 'chunk-oversized.js'), bigBytes);
  }

  const jsSri = opts?.tamperSri
    ? 'sha384-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
    : sha384Integrity(jsBody);
  const cssSri = sha384Integrity(cssBody);

  const cspMeta = opts?.omitCsp
    ? ''
    : `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; upgrade-insecure-requests" />`;

  const extraExternalTag = opts?.externalCdnUrl
    ? '<script src="https://cdn.example.com/tracker.js"></script>'
    : '';

  const indexHtml = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8" />',
    `  ${cspMeta}`,
    `  <link rel="stylesheet" href="./assets/index-meta.css" integrity="${cssSri}" />`,
    `  <script type="module" src="./assets/index-meta.js" integrity="${jsSri}"></script>`,
    `  ${extraExternalTag}`,
    '</head>',
    '<body><div id="root"></div></body>',
    '</html>',
    '',
  ].join('\n');

  const headersContent = [
    '/*',
    "  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests",
    '  X-Frame-Options: DENY',
    '  Cache-Control: no-cache',
    '',
  ].join('\n');

  fsMod.writeFileSync(pathMod.join(distDir, 'index.html'), indexHtml, 'utf8');
  fsMod.writeFileSync(pathMod.join(distDir, '_headers'), headersContent, 'utf8');
  fsMod.writeFileSync(pathMod.join(wellKnownDir, 'security.txt'), 'Contact: mailto:security@example.org\n', 'utf8');
  fsMod.writeFileSync(pathMod.join(distDir, '404.html'), '<!doctype html><title>404</title>\n', 'utf8');

  return distDir;
}

describe('Meta-Audit Self-Test (auditTheAuditor)', () => {
  it('verifyTextPromptWithOracle catches wrong arithmetic and passes valid arithmetic', () => {
    const bad = verifyTextPromptWithOracle('Divide: 768 ÷ 24 = ___', '33');
    expect(bad.matched).toBe(true);
    expect(bad.ok).toBe(false);

    const good = verifyTextPromptWithOracle('Divide: 768 ÷ 24 = ___', '32');
    expect(good.matched).toBe(true);
    expect(good.ok).toBe(true);
  });

  it('verifyStepsSummaryEquations catches false whole/fraction equations and passes valid chains', () => {
    const badWhole = verifyStepsSummaryEquations('768 ÷ 24 = 33');
    expect(badWhole.ok).toBe(false);
    expect(badWhole.checkedCount).toBeGreaterThanOrEqual(1);
    expect(badWhole.failures.length).toBeGreaterThan(0);

    const badFrac = verifyStepsSummaryEquations('Step 1: 3/4 + 1/4 = 2/4');
    expect(badFrac.ok).toBe(false);
    expect(badFrac.checkedCount).toBeGreaterThanOrEqual(1);
    expect(badFrac.failures.length).toBeGreaterThan(0);

    const goodWhole = verifyStepsSummaryEquations('768 ÷ 24 = 32');
    expect(goodWhole.ok).toBe(true);
    expect(goodWhole.checkedCount).toBeGreaterThanOrEqual(1);
    expect(goodWhole.failures).toEqual([]);

    const goodFrac = verifyStepsSummaryEquations('Step 1: 3/4 + 1/4 = 4/4 = 1');
    expect(goodFrac.ok).toBe(true);
    expect(goodFrac.checkedCount).toBeGreaterThanOrEqual(1);
    expect(goodFrac.failures).toEqual([]);
  });

  it('inspectTextForNarrationIssues catches article and singular/plural defects and passes valid phrasing', () => {
    for (const badText of ['Draw a 8-unit bar.', 'Mark an 180° straight angle.', 'Count 1 apples on the mat.']) {
      const findings = inspectTextForNarrationIssues(badText, 'meta-test');
      expect(findings.length, badText).toBeGreaterThan(0);
    }

    for (const goodText of ['Draw an 8-unit bar.', 'Mark a 180° straight angle.', 'Count 1 apple on the mat.']) {
      const findings = inspectTextForNarrationIssues(goodText, 'meta-test');
      expect(findings, goodText).toEqual([]);
    }
  });

  it('scanUnsafeArticleInterpolations catches raw template articles and passes safe article helpers', () => {
    const badFindings = scanUnsafeArticleInterpolations({
      'src/units/sample/BadArticle.tsx': 'export const msg = (word: string) => `Draw a ${word} shape.`;\n',
    });
    expect(badFindings.length).toBeGreaterThan(0);

    const goodFindings = scanUnsafeArticleInterpolations({
      'src/units/sample/GoodArticle.tsx': 'export const msg = (word: string) => `Draw ${withArticle(word)} shape.`;\n',
    });
    expect(goodFindings).toEqual([]);
  });

  it('scanSourceFilesForUniversalHygiene catches inline styles, storage, AI branding, and falsy-zero grade checks', () => {
    const badFindings = scanSourceFilesForUniversalHygiene({
      'src/units/sample/BadHygiene.tsx': [
        'export function BadHygiene({ grade }: { grade: number }) {',
        '  localStorage.setItem("k", "v");',
        '  if (grade) {',
        '    const slug = `g${grade}-unit-1`;',
        '    return <div style={{ color: "red" }} data-slug={slug}>Powered by AI</div>;',
        '  }',
        '  return null;',
        '}',
      ].join('\n'),
    });

    const rules = new Set(badFindings.map((f) => f.rule));
    expect(rules.has('forbidden-inline-style')).toBe(true);
    expect(rules.has('forbidden-persistent-storage')).toBe(true);
    expect(rules.has('forbidden-ai-branding')).toBe(true);
    expect(rules.has('falsy-if-grade')).toBe(true);
    expect(rules.has('g0-template-prefix')).toBe(true);

    const goodFindings = scanSourceFilesForUniversalHygiene({
      'src/units/sample/GoodHygiene.tsx': [
        'import { getGradeRoutePrefix } from "../../data/curriculum.ts";',
        'export function GoodHygiene({ grade }: { grade?: number }) {',
        '  if (grade !== undefined) {',
        '    const slug = `${getGradeRoutePrefix(grade)}unit-1`;',
        '    return <div className="text-slate-800" data-slug={slug}>Classroom Studio</div>;',
        '  }',
        '  return null;',
        '}',
      ].join('\n'),
    });
    expect(goodFindings).toEqual([]);
  });

  it('evaluateQuestionDiagram catches answer-leaking ten-frame and passes hideCount: true control', () => {
    const baseInput: AuditQuestionInput = {
      surface: 'unit-worksheet',
      generator: 'unit-worksheet:gk-counting-10',
      grade: 0,
      unitOrTopic: 'Counting to 10',
      standard: 'K.CC.B.4',
      prompt: 'Count the stars shown in the ten frame.',
      expectedDisplay: '7',
      printVisual: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: false },
      pdfWorkspace: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: false },
      suspectedFiles: ['src/units/gk-counting-10/worksheet.ts'],
    };

    const leakyFindings = evaluateQuestionDiagram(baseInput);
    expect(leakyFindings.some((f) => f.category === 'answer-leak')).toBe(true);

    const safeFindings = evaluateQuestionDiagram({
      ...baseInput,
      printVisual: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true },
      pdfWorkspace: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true },
    });
    expect(safeFindings.some((f) => f.category === 'answer-leak')).toBe(false);
  });

  it('evaluateQuestionCraftItem catches verbatim-echo-hint and answer-leaking-hint, and runUniversalQuestionCraftAudit fails on ratchet breach', async () => {
    const echoRes = evaluateQuestionCraftItem(
      makeCraftItem({
        prompt: 'Divide: 768 ÷ 24 = ___',
        hint: 'Divide 768 ÷ 24',
        hintRole: 'student-hint',
      })
    );
    expect(echoRes.hardDefects.map((d) => d.rule)).toContain('verbatim-echo-hint');

    const leakExplicitRes = evaluateQuestionCraftItem(
      makeCraftItem({
        prompt: 'Divide: 768 ÷ 24 = ___',
        hint: 'Check your work carefully — the answer is 32.',
        hintRole: 'student-hint',
        expectedDisplay: '32',
      })
    );
    expect(leakExplicitRes.hardDefects.map((d) => d.rule)).toContain('answer-leaking-hint');

    const leakStandaloneRes = evaluateQuestionCraftItem(
      makeCraftItem({
        prompt: 'Divide: 768 ÷ 24 = ___',
        hint: 'Try multiplying 24 by 32 to check your groups.',
        hintRole: 'student-hint',
        expectedDisplay: '32',
      })
    );
    expect(leakStandaloneRes.hardDefects.map((d) => d.rule)).toContain('answer-leaking-hint');

    const cleanRes = evaluateQuestionCraftItem(
      makeCraftItem({
        prompt: 'Divide: 768 ÷ 24 = ___',
        hint: 'Estimate how many groups of 24 fit inside 76 tens first.',
        hintRole: 'student-hint',
        expectedDisplay: '32',
      })
    );
    expect(cleanRes.hardDefects).toEqual([]);

    const clockControlRes = evaluateQuestionCraftItem(
      makeCraftItem({
        grade: 1,
        unitId: 'unit-7',
        prompt: 'Look at the clock. The short hour hand points at 12 and the minute hand points at 12. What time is it?',
        hint: 'Read the short hand for the hour, then check if the long minute hand points to 12 (:00) or 6 (:30).',
        hintRole: 'student-hint',
        expectedDisplay: '12:00',
      })
    );
    expect(clockControlRes.hardDefects).toEqual([]);

    const clockLeakRes = evaluateQuestionCraftItem(
      makeCraftItem({
        grade: 1,
        unitId: 'unit-7',
        prompt: 'Look at the clock. What time is it?',
        hint: 'Look closely — the clock shows 6:30 right now.',
        hintRole: 'student-hint',
        expectedDisplay: '6:30',
      })
    );
    expect(clockLeakRes.hardDefects.map((d) => d.rule)).toContain('answer-leaking-hint');

    const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');
    const tmpRoot = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-auditor-qcraft-'));

    try {
      const unitDir = pathMod.join(tmpRoot, 'src', 'units', 'science-sample');
      fsMod.mkdirSync(unitDir, { recursive: true });
      fsMod.writeFileSync(
        pathMod.join(unitDir, 'worksheet.ts'),
        [
          'export function buildSampleWorksheet() {',
          '  return {',
          "    title: 'Sample Science Worksheet',",
          "    subtitle: 'Grade 1 · Science',",
          "    directions: 'Answer the question.',",
          '    problems: [',
          '      {',
          '        id: 1,',
          "        prompt: 'Maya observed four small green seedlings in the sunny classroom window box during Monday morning science lab and recorded each new sprout carefully before measuring every stem height.',",
          "        answer: '4',",
          "        stepsSummary: 'Count the four seedlings carefully.',",
          '      },',
          '    ],',
          '  };',
          '}',
          '',
        ].join('\n'),
        'utf8'
      );

      const mockModule: AppModuleEntry = {
        id: 'science-sample',
        path: '/science/sample',
        title: 'Sample Science',
        domain: 'science',
        kind: 'studio',
        grade: 1,
        unitId: 'unit-1',
        unitDir: 'src/units/science-sample',
        capabilities: {
          has4Modes: true,
          hasWorksheet: true,
          hasPrintLayout: true,
          hasReadAloud: true,
          hasBilingualGlossary: false,
        },
      };
      const outcome = await runUniversalQuestionCraftAudit(
        buildMockContext(tmpRoot, [mockModule]),
        {
          writeReports: false,
          minAverageScore: 100,
          maxPolishWarns: 0,
        }
      );
      expect(outcome.status).toBe('FAIL');
    } finally {
      fsMod.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('verifyDistArtifacts catches missing CSP, tampered SHA-384 SRI, external CDN URL, and >300 KB JS chunk, and passes valid dist/', () => {
    const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');

    const withTmpDist = (
      opts: Parameters<typeof createSyntheticDistFixture>[3],
      check: (res: ReturnType<typeof verifyDistArtifacts>) => void
    ) => {
      const tmpRoot = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-auditor-dist-'));
      try {
        const distDir = createSyntheticDistFixture(fsMod, pathMod, tmpRoot, opts);
        const res = verifyDistArtifacts(tmpRoot, {
          distDir,
          expectedApiOrigin: '',
          enforceHttps: true,
        });
        check(res);
      } finally {
        fsMod.rmSync(tmpRoot, { recursive: true, force: true });
      }
    };

    withTmpDist(undefined, (res) => {
      expect(res.ok).toBe(true);
      expect(res.errors).toEqual([]);
    });

    withTmpDist({ omitCsp: true }, (res) => {
      expect(res.ok).toBe(false);
      expect(res.errors.some((e) => e.includes('Content-Security-Policy'))).toBe(true);
    });

    withTmpDist({ tamperSri: true }, (res) => {
      expect(res.ok).toBe(false);
      expect(res.errors.some((e) => e.includes('SRI mismatch'))).toBe(true);
    });

    withTmpDist({ externalCdnUrl: true }, (res) => {
      expect(res.ok).toBe(false);
      expect(res.errors.some((e) => e.includes('non-bundled <script src>'))).toBe(true);
    });

    withTmpDist({ oversizedChunk: true }, (res) => {
      expect(res.ok).toBe(false);
      expect(res.errors.some((e) => e.includes('max single JS chunk budget'))).toBe(true);
    });
  });

  it('verifyWorksheetVisualWithOracle catches planted visual-vs-answer mismatches', () => {
    expect(
      verifyWorksheetVisualWithOracle('Math Workshop: Read the clock hands.', '8:00', {
        kind: 'clock-face',
        hour: 7,
        minute: 0,
        hideDigital: true,
      })
    ).toMatchObject({ matched: true, ok: false });

    expect(
      verifyWorksheetVisualWithOracle(
        'Use the picture graph (Favorite Fruit, scale = 2). How many students are shown for Grapes?',
        '6 students',
        {
          kind: 'g3-scaled-graphs',
          graphType: 'picture',
          scale: 2,
          title: 'Favorite Fruit',
          symbolLabel: 'students',
          categories: [{ label: 'Grapes', iconCount: 2 }],
        }
      )
    ).toMatchObject({ matched: true, ok: false });

    expect(
      verifyWorksheetVisualWithOracle(
        'This triangle has a perimeter of 23 units. Find the missing side length (?).',
        '7 units',
        {
          kind: 'g3-shapes-perimeter',
          variant: 'missing-side',
          shapeId: 'triangle',
          sides: [8, 5, 10],
          missingIndex: 1,
          knownPerimeter: 23,
        }
      )
    ).toMatchObject({ matched: true, ok: false });
  });
});
