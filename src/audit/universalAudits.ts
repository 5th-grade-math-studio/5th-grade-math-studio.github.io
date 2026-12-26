import {
  renderTopQuestionsToPolishMarkdown,
  runQuestionCraftEvaluation,
} from './questionCraft.ts';
import { collectQuestionCraftItems } from './questionCraftCollector.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  NodeCryptoLike,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
} from './types.ts';

interface ExtendedNodeFsLike extends NodeFsLike {
  mkdirSync: (dirPath: string, opts?: { recursive?: boolean }) => void;
  writeFileSync: (filePath: string, data: string, encoding: 'utf8') => void;
}

export const UNIVERSAL_CORE_SUITES = [
  'src/security.test.ts',
  'src/visualParity.test.ts',
  'server/src/app.test.ts',
] as const;

export const REQUIRED_SUITE_PATTERN = /(?:audit|acceptance|regression|behavioral).*\.test\.ts$/i;

function getNodeBuiltin<T>(id: string): T {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  const mod = proc?.getBuiltinModule?.(id) as T | undefined;
  if (!mod) {
    throw new Error(`Node builtin "${id}" is required in src/audit/universalAudits.ts.`);
  }
  return mod;
}

function sha384Base64(bytes: Uint8Array): string {
  const cryptoMod = getNodeBuiltin<NodeCryptoLike>('node:crypto');
  return `sha384-${cryptoMod.createHash('sha384').update(bytes).digest('base64')}`;
}

export function discoverRequiredSuites(
  repoRoot: string,
  rootRelDir: string,
  baseline: readonly string[]
): string[] {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const discovered = new Set<string>(baseline);
  const absRoot = pathMod.join(repoRoot, ...rootRelDir.split('/'));

  const walk = (dir: string): void => {
    if (!fsMod.existsSync(dir)) return;
    for (const entry of fsMod.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'out') {
          continue;
        }
        walk(pathMod.join(dir, entry.name));
      } else if (entry.isFile() && REQUIRED_SUITE_PATTERN.test(entry.name)) {
        const rel = pathMod.relative(repoRoot, pathMod.join(dir, entry.name)).replaceAll('\\', '/');
        discovered.add(rel);
      }
    }
  };

  walk(absRoot);
  return [...discovered].sort();
}

export function collectPluginRequiredSuites(
  plugins: readonly DomainAuditPlugin[],
  ctx: AuditCheckContext
): string[] {
  const suites = new Set<string>();
  for (const plugin of plugins) {
    const applicable = plugin.isApplicable ? plugin.isApplicable(ctx) : true;
    if (!applicable) continue;
    for (const suite of plugin.requiredSuites ?? []) {
      suites.add(suite);
    }
  }
  return [...suites].sort();
}

function stripCommentsForScan(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length));
}

const GRADE_IDENT_SRC = '(?:grade|gradeId|selectedGrade|targetGrade|parsedGrade|gradeNum|item\\.grade)';

const FALSY_ZERO_PATTERNS: ReadonlyArray<{ id: string; regex: RegExp }> = [
  { id: 'falsy-if-grade', regex: new RegExp(`\\bif\\s*\\(\\s*${GRADE_IDENT_SRC}\\s*\\)`) },
  { id: 'falsy-not-grade', regex: new RegExp(`(?<![\\w$.])!\\s*${GRADE_IDENT_SRC}\\b`) },
  {
    id: 'falsy-ternary-grade',
    regex: new RegExp(`(?<![\\w$.])${GRADE_IDENT_SRC}\\s*\\?(?!\\s*\\.|\\s*:|\\?)`),
  },
  {
    id: 'falsy-or-grade',
    regex: new RegExp(
      `(?<!(?:===|!==|==|!=|<=|>=|[<>])\\s*)(?<![\\w$.])${GRADE_IDENT_SRC}\\s*\\|\\|`
    ),
  },
  {
    id: 'g0-template-prefix',
    regex: new RegExp('`[^`]*\\bg\\$\\{\\s*' + GRADE_IDENT_SRC + '\\s*\\}-'),
  },
];

const FORBIDDEN_COPY_PATTERNS: ReadonlyArray<{ id: string; regex: RegExp }> = [
  { id: 'forbidden-ai-branding', regex: /\b(?:Powered by AI|Gemini|LLM|Amplify)\b/ },
  { id: 'forbidden-store-link', regex: /gumroad\.com|teacherspayteachers\.com/i },
  { id: 'broken-object-interpolation', regex: /\[object Object\]/ },
];

const INLINE_STYLE_PATTERN = /\bstyle\s*=\s*(?:\{\{|["'])/;
const PERSISTENT_STORAGE_PATTERN =
  /\b(?:window\.)?(?:localStorage|sessionStorage|indexedDB)\s*(?:\.|\[)|\bdocument\.cookie\b|\bcaches\b|navigator\.serviceWorker|\bBroadcastChannel\b|\bSharedWorker\b/;

function isAuditDetectorFile(relPath: string): boolean {
  const norm = relPath.replaceAll('\\', '/');
  return (
    norm.startsWith('src/audit/') ||
    norm === 'src/math/narrationAudit.ts' ||
    norm === 'src/math/warmUpGenerator/helpers.ts' ||
    norm.startsWith('src/math/diagramAudit/') ||
    norm === 'src/units/studioBehavioralHarness.ts'
  );
}

export interface UniversalCopyFinding {
  file: string;
  line: number;
  rule: string;
  excerpt: string;
}

export function scanSourceFilesForUniversalHygiene(
  sources: Record<string, string>
): UniversalCopyFinding[] {
  const findings: UniversalCopyFinding[] = [];

  for (const [rawFile, rawContent] of Object.entries(sources)) {
    const file = rawFile.replaceAll('\\', '/');
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
    if (/\.test\.tsx?$/.test(file)) continue;

    const cleaned = stripCommentsForScan(rawContent);
    const lines = cleaned.split(/\r?\n/);
    const skipCopyDetectorSelf = isAuditDetectorFile(file);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const windowPrev = lines.slice(Math.max(0, i - 3), i + 1).join('\n');

      for (const p of FALSY_ZERO_PATTERNS) {
        if (!p.regex.test(line)) continue;
        if (p.id === 'g0-template-prefix') {
          if (/^\s*id\s*:\s*`g\$\{\s*grade\s*\}-u/.test(line)) continue;
          if (/grade\s*===\s*0|grade\s*>=\s*1/.test(windowPrev)) continue;
        }
        findings.push({
          file,
          line: i + 1,
          rule: p.id,
          excerpt: line.trim().slice(0, 140),
        });
      }

      if (!skipCopyDetectorSelf) {
        for (const p of FORBIDDEN_COPY_PATTERNS) {
          if (p.regex.test(line)) {
            findings.push({
              file,
              line: i + 1,
              rule: p.id,
              excerpt: line.trim().slice(0, 140),
            });
          }
        }
        if (INLINE_STYLE_PATTERN.test(line)) {
          findings.push({
            file,
            line: i + 1,
            rule: 'forbidden-inline-style',
            excerpt: line.trim().slice(0, 140),
          });
        }
        if (PERSISTENT_STORAGE_PATTERN.test(line)) {
          findings.push({
            file,
            line: i + 1,
            rule: 'forbidden-persistent-storage',
            excerpt: line.trim().slice(0, 140),
          });
        }
      }
    }
  }

  return findings;
}

export function runUniversalCopyAudit(ctx: AuditCheckContext): AuditCheckOutcome {
  const start = Date.now();
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');

  const sources: Record<string, string> = {};
  const moduleErrors: string[] = [];

  const collectDir = (absDir: string): void => {
    if (!fsMod.existsSync(absDir)) return;
    for (const entry of fsMod.readdirSync(absDir, { withFileTypes: true })) {
      const fullPath = pathMod.join(absDir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'out') {
          continue;
        }
        collectDir(fullPath);
      } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
        if (/\.test\.tsx?$/.test(entry.name)) continue;
        const rel = pathMod.relative(ctx.repoRoot, fullPath).replaceAll('\\', '/');
        sources[rel] = fsMod.readFileSync(fullPath, 'utf8');
      }
    }
  };

  collectDir(pathMod.join(ctx.repoRoot, 'src'));

  for (const mod of ctx.modules) {
    if (mod.componentPath) {
      const absComp = pathMod.join(ctx.repoRoot, ...mod.componentPath.split('/'));
      if (!fsMod.existsSync(absComp)) {
        moduleErrors.push(`Registered module "${mod.id}" missing componentPath: ${mod.componentPath}`);
      } else {
        const rel = mod.componentPath.replaceAll('\\', '/');
        if (!(rel in sources)) {
          sources[rel] = fsMod.readFileSync(absComp, 'utf8');
        }
      }
    }
    if (mod.unitDir) {
      const absUnit = pathMod.join(ctx.repoRoot, ...mod.unitDir.split('/'));
      if (!fsMod.existsSync(absUnit)) {
        moduleErrors.push(`Registered module "${mod.id}" missing unitDir: ${mod.unitDir}`);
      } else {
        collectDir(absUnit);
      }
    }
  }

  const findings = scanSourceFilesForUniversalHygiene(sources);
  const fileCount = Object.keys(sources).length;
  const totalFindings = findings.length + moduleErrors.length;
  const details = [
    ...moduleErrors,
    ...findings.slice(0, 20).map((f) => `[${f.rule}] ${f.file}:${f.line} — ${f.excerpt}`),
  ];

  return {
    id: 'universal-copy-hygiene',
    name: 'Universal Copy Hygiene & Falsy-Zero Guardrails',
    layer: 'universal',
    status: totalFindings === 0 && fileCount > 0 ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    checkedCount: fileCount,
    findingCount: totalFindings,
    summary:
      totalFindings === 0
        ? `${fileCount} source files scanned across ${ctx.modules.length} registered modules · 0 findings`
        : `${totalFindings} universal hygiene finding(s) across ${fileCount} source files`,
    details: details.length > 0 ? details : undefined,
  };
}

export const QUESTION_CRAFT_MIN_AVG_SCORE = 98.0;
export const QUESTION_CRAFT_MAX_POLISH_WARNS = 250;

export async function runUniversalQuestionCraftAudit(
  ctx: AuditCheckContext,
  options?: {
    writeReports?: boolean;
    reportDir?: string;
    minAverageScore?: number;
    maxPolishWarns?: number;
  }
): Promise<AuditCheckOutcome> {
  const start = Date.now();
  const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');

  const items = await collectQuestionCraftItems(ctx);
  const report = runQuestionCraftEvaluation(items);

  const writeReports = options?.writeReports !== false;
  const reportDir = options?.reportDir ?? pathMod.join(ctx.repoRoot, 'reports');
  if (writeReports) {
    fsMod.mkdirSync(reportDir, { recursive: true });
    fsMod.writeFileSync(
      pathMod.join(reportDir, 'top-questions-to-polish.md'),
      renderTopQuestionsToPolishMarkdown(report),
      'utf8'
    );
    fsMod.writeFileSync(
      pathMod.join(reportDir, 'question-craft-report.json'),
      `${JSON.stringify(report, null, 2)}\n`,
      'utf8'
    );
  }

  const minAvg = options?.minAverageScore ?? QUESTION_CRAFT_MIN_AVG_SCORE;
  const maxWarns = options?.maxPolishWarns ?? QUESTION_CRAFT_MAX_POLISH_WARNS;
  const applyRatchets =
    report.checkedCount >= 100 ||
    options?.minAverageScore !== undefined ||
    options?.maxPolishWarns !== undefined;
  const ratchetErrors: string[] = [];
  if (applyRatchets && report.averageScore < minAvg) {
    ratchetErrors.push(
      `Question Craft avg score regressed: ${report.averageScore}/100 < ratchet floor ${minAvg}/100`
    );
  }
  if (applyRatchets && report.topToPolish.length > maxWarns) {
    ratchetErrors.push(
      `Question Craft polish WARN count regressed: ${report.topToPolish.length} > ratchet cap ${maxWarns}`
    );
  }

  const ok =
    report.hardDefectCount === 0 && report.checkedCount > 0 && ratchetErrors.length === 0;
  const hardItems = report.items.filter((r) => r.hardDefects.length > 0);
  const details: string[] = [...ratchetErrors];
  if (report.checkedCount === 0) {
    details.push('No question craft items were collected from active modules or providers.');
  } else if (hardItems.length > 0) {
    for (const res of hardItems.slice(0, 25)) {
      const gradeLabel =
        res.item.grade === undefined
          ? 'Unassigned'
          : res.item.grade === 0
            ? 'Kindergarten'
            : `Grade ${res.item.grade}`;
      const rules = res.hardDefects.map((d) => `[${d.rule}] ${d.message}`).join('; ');
      details.push(`${res.item.id} (${gradeLabel} · ${res.item.surface}): ${rules}`);
    }
  } else if (report.topToPolish.length > 0) {
    for (const res of report.topToPolish.slice(0, 10)) {
      const gradeLabel =
        res.item.grade === undefined
          ? 'Unassigned'
          : res.item.grade === 0
            ? 'Kindergarten'
            : `Grade ${res.item.grade}`;
      const rules = res.warnings.map((w) => w.rule).join(', ') || 'low-score';
      details.push(
        `WARN: ${res.item.id} (${gradeLabel} · ${res.item.surface} · ${res.score}/100): ${rules}`
      );
    }
  }

  return {
    id: 'universal-question-craft',
    name: 'Universal Question Craft & Readability Audit',
    layer: 'universal',
    status: ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    checkedCount: report.checkedCount,
    findingCount: report.hardDefectCount + ratchetErrors.length,
    summary:
      report.checkedCount === 0
        ? '0 items collected (FAIL)'
        : `${report.checkedCount} items across ${report.setCount} sets · avg ${report.averageScore}/100 · ${report.hardDefectCount} hard defect(s) · ${report.topToPolish.length} polish WARN(s)${ratchetErrors.length > 0 ? ' · RATCHET BREACH' : ''}`,
    details: details.length > 0 ? details : undefined,
  };
}

export interface VerifyDistOptions {
  distDir?: string;
  labelPrefix?: string;
  expectedApiOrigin?: string;
  enforceHttps?: boolean;
}

export const BUNDLE_BUDGET_MAX_ENTRY_JS_KB = 275;
export const BUNDLE_BUDGET_MAX_SINGLE_CHUNK_KB = 300;
export const BUNDLE_BUDGET_MAX_CSS_KB = 180;
export const BUNDLE_BUDGET_MAX_INITIAL_PAYLOAD_KB = 650;

export function verifyDistArtifacts(
  repoRoot: string,
  options?: VerifyDistOptions
): { ok: boolean; checks: string[]; errors: string[] } {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const proc = (globalThis as { process?: NodeProcessLike }).process;

  const checks: string[] = [];
  const errors: string[] = [];
  const distDir = options?.distDir ?? pathMod.join(repoRoot, 'dist');
  const labelPrefix = options?.labelPrefix ?? 'dist';
  const enforceHttps = options?.enforceHttps ?? true;
  const expectedApiOrigin =
    (options?.expectedApiOrigin ?? (proc?.env.VITE_API_BASE_URL ?? '').trim()) || undefined;
  const expectedConnectSrc = expectedApiOrigin
    ? `connect-src 'self' ${expectedApiOrigin}`
    : "connect-src 'none'";

  const indexHtmlPath = pathMod.join(distDir, 'index.html');
  const headersPath = pathMod.join(distDir, '_headers');
  const securityTxtPath = pathMod.join(distDir, '.well-known', 'security.txt');
  const notFoundPath = pathMod.join(distDir, '404.html');

  const requireCheck = (cond: boolean, label: string): void => {
    if (cond) checks.push(`PASS: ${label}`);
    else errors.push(`FAIL: ${label}`);
  };

  requireCheck(fsMod.existsSync(indexHtmlPath), `${labelPrefix}/index.html exists`);
  requireCheck(fsMod.existsSync(headersPath), `${labelPrefix}/_headers exists`);
  requireCheck(fsMod.existsSync(securityTxtPath), `${labelPrefix}/.well-known/security.txt exists`);
  requireCheck(fsMod.existsSync(notFoundPath), `${labelPrefix}/404.html exists`);

  if (fsMod.existsSync(indexHtmlPath)) {
    const html = fsMod.readFileSync(indexHtmlPath, 'utf8');
    requireCheck(
      html.includes('Content-Security-Policy'),
      `${labelPrefix}/index.html has Content-Security-Policy`
    );
    requireCheck(
      html.includes("script-src 'self'"),
      `${labelPrefix}/index.html enforces script-src 'self'`
    );
    requireCheck(
      html.includes("style-src 'self'"),
      `${labelPrefix}/index.html enforces style-src 'self'`
    );
    requireCheck(!html.includes('unsafe-inline'), `${labelPrefix}/index.html has zero unsafe-inline`);
    if (enforceHttps) {
      requireCheck(
        html.includes('upgrade-insecure-requests'),
        `${labelPrefix}/index.html includes upgrade-insecure-requests`
      );
    }
    requireCheck(
      /(?:src|href)="\.\/assets\//.test(html),
      `${labelPrefix}/index.html uses relative ./assets/ paths`
    );
    requireCheck(
      html.includes(expectedConnectSrc),
      `${labelPrefix}/index.html enforces ${expectedConnectSrc}`
    );

    const assetTags: Array<{ kind: 'script' | 'link'; relPath: string; fullTag: string }> = [];
    for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
      const fullTag = m[0];
      const srcMatch = fullTag.match(/\bsrc=["']([^"']+)["']/i);
      if (!srcMatch) {
        errors.push(`FAIL: ${labelPrefix}/index.html contains inline or src-less <script> tag`);
        continue;
      }
      const src = srcMatch[1];
      if (!src.startsWith('./assets/')) {
        errors.push(`FAIL: ${labelPrefix}/index.html has non-bundled <script src>: ${src}`);
        continue;
      }
      assetTags.push({ kind: 'script', relPath: src, fullTag });
    }
    for (const m of html.matchAll(/<link\b([^>]*)>/gi)) {
      const fullTag = m[0];
      const hrefMatch = fullTag.match(/\bhref=["']([^"']+)["']/i);
      if (!hrefMatch) continue;
      const href = hrefMatch[1];
      const relMatch = fullTag.match(/\brel=["']([^"']+)["']/i);
      const rel = (relMatch?.[1] ?? '').toLowerCase();
      if (rel === 'stylesheet' || rel === 'modulepreload') {
        if (!href.startsWith('./assets/')) {
          errors.push(
            `FAIL: ${labelPrefix}/index.html has non-bundled <link rel="${rel}"> href: ${href}`
          );
          continue;
        }
        assetTags.push({ kind: 'link', relPath: href, fullTag });
      } else if (href.startsWith('./assets/')) {
        assetTags.push({ kind: 'link', relPath: href, fullTag });
      }
    }

    requireCheck(
      assetTags.some((t) => t.kind === 'script') && assetTags.some((t) => t.kind === 'link'),
      `${labelPrefix}/index.html declares both script and link ./assets/ tags`
    );

    let initialPayloadBytes = 0;
    for (const tag of assetTags) {
      const cleanRel = tag.relPath.replace(/^\.?\//, '');
      const assetPath = pathMod.join(distDir, ...cleanRel.split('/'));
      if (!fsMod.existsSync(assetPath)) {
        errors.push(
          `FAIL: ${labelPrefix}/${cleanRel} referenced in index.html does not exist on disk`
        );
        continue;
      }
      const assetBytes = fsMod.readFileSync(assetPath);
      initialPayloadBytes += assetBytes.length;
      const assetKb = assetBytes.length / 1024;
      const integrityMatch = tag.fullTag.match(/\bintegrity=["'](sha384-[^"']+)["']/i);
      if (!integrityMatch) {
        errors.push(`FAIL: ${labelPrefix}/${cleanRel} missing sha384 integrity attribute`);
        continue;
      }
      const actualDigest = sha384Base64(assetBytes);
      if (integrityMatch[1] !== actualDigest) {
        errors.push(
          `FAIL: ${labelPrefix}/${cleanRel} SRI mismatch (index=${integrityMatch[1]}, actual=${actualDigest})`
        );
      } else {
        checks.push(`PASS: ${labelPrefix}/${cleanRel} SHA-384 SRI verified`);
      }

      if (tag.kind === 'script') {
        requireCheck(
          assetKb <= BUNDLE_BUDGET_MAX_ENTRY_JS_KB,
          `${labelPrefix}/${cleanRel} entry JS budget (${assetKb.toFixed(1)} KB <= ${BUNDLE_BUDGET_MAX_ENTRY_JS_KB} KB)`
        );
      } else if (/\.css$/i.test(cleanRel)) {
        requireCheck(
          assetKb <= BUNDLE_BUDGET_MAX_CSS_KB,
          `${labelPrefix}/${cleanRel} CSS budget (${assetKb.toFixed(1)} KB <= ${BUNDLE_BUDGET_MAX_CSS_KB} KB)`
        );
      }
    }

    const initialPayloadKb = initialPayloadBytes / 1024;
    requireCheck(
      initialPayloadKb <= BUNDLE_BUDGET_MAX_INITIAL_PAYLOAD_KB,
      `${labelPrefix}/index.html initial payload budget (${initialPayloadKb.toFixed(1)} KB <= ${BUNDLE_BUDGET_MAX_INITIAL_PAYLOAD_KB} KB)`
    );

    const assetsDir = pathMod.join(distDir, 'assets');
    if (fsMod.existsSync(assetsDir)) {
      let maxChunkName = '';
      let maxChunkBytes = 0;
      for (const entry of fsMod.readdirSync(assetsDir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
        const size = fsMod.statSync(pathMod.join(assetsDir, entry.name)).size;
        if (size > maxChunkBytes) {
          maxChunkBytes = size;
          maxChunkName = entry.name;
        }
      }
      if (maxChunkName) {
        const maxChunkKb = maxChunkBytes / 1024;
        requireCheck(
          maxChunkKb <= BUNDLE_BUDGET_MAX_SINGLE_CHUNK_KB,
          `${labelPrefix}/assets/${maxChunkName} max single JS chunk budget (${maxChunkKb.toFixed(1)} KB <= ${BUNDLE_BUDGET_MAX_SINGLE_CHUNK_KB} KB)`
        );
      }
    }
  }

  if (fsMod.existsSync(headersPath)) {
    const headers = fsMod.readFileSync(headersPath, 'utf8');
    requireCheck(
      headers.includes("frame-ancestors 'none'"),
      `${labelPrefix}/_headers enforces frame-ancestors 'none'`
    );
    requireCheck(
      /X-Frame-Options:\s*DENY/i.test(headers),
      `${labelPrefix}/_headers enforces X-Frame-Options: DENY`
    );
    requireCheck(
      headers.includes('upgrade-insecure-requests'),
      `${labelPrefix}/_headers includes upgrade-insecure-requests`
    );
    requireCheck(/Cache-Control:/i.test(headers), `${labelPrefix}/_headers defines Cache-Control`);
    requireCheck(
      headers.includes("script-src 'self'"),
      `${labelPrefix}/_headers enforces script-src 'self'`
    );
    requireCheck(
      headers.includes("style-src 'self'"),
      `${labelPrefix}/_headers enforces style-src 'self'`
    );
    requireCheck(!headers.includes('unsafe-inline'), `${labelPrefix}/_headers has zero unsafe-inline`);
    requireCheck(
      headers.includes(expectedConnectSrc),
      `${labelPrefix}/_headers enforces ${expectedConnectSrc}`
    );
  }

  return { ok: errors.length === 0, checks, errors };
}
