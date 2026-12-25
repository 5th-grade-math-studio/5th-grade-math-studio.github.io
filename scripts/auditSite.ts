import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRADE_LIST, getCurriculumTotals } from '../src/data/curriculum.ts';
import { runNarrationAudit } from '../src/math/narrationAudit.ts';
import {
  buildPinterestSundayQueue,
  buildSchoolGiftEmail,
  buildStoreListingFiles,
  buildUploadChecklist,
} from '../store-kit/buildProducts.ts';
import { buildK5CurriculumManifest } from '../store-kit/exportK5Manifest.ts';
import { runRuntimeBrowserAudit, type RuntimeBrowserReport } from './auditRuntimeBrowser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(REPO_ROOT, 'reports');
const REPORT_JSON_PATH = path.join(REPORTS_DIR, 'site-audit-report.json');
const REPORT_MD_PATH = path.join(REPORTS_DIR, 'site-audit-report.md');

interface PillarResult {
  id: number;
  name: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  durationMs: number;
  summary: string;
  details?: string[];
}

interface SiteAuditReport {
  generatedAt: string;
  profile: 'default' | 'full' | 'live';
  overallStatus: 'PASS' | 'FAIL';
  totalDurationMs: number;
  pillars: PillarResult[];
  runtime?: RuntimeBrowserReport;
}

const args = new Set(process.argv.slice(2));
const wantFull = args.has('--full') || args.has('--live');
const wantLive = args.has('--live');
const skipBuild = args.has('--skip-build');
const jsonOnly = args.has('--json');

function runNodeTool(
  label: string,
  nodeArgs: string[],
  options?: { cwd?: string; env?: NodeJS.ProcessEnv }
): { ok: boolean; durationMs: number; stdout: string; stderr: string } {
  const start = Date.now();
  const res = spawnSync(process.execPath, nodeArgs, {
    cwd: options?.cwd ?? REPO_ROOT,
    env: { ...process.env, ...options?.env },
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return {
    ok: res.status === 0,
    durationMs: Date.now() - start,
    stdout: res.stdout ?? '',
    stderr: `${res.stderr ?? ''}${res.error ? `\n${label}: ${res.error.message}` : ''}`.trim(),
  };
}

const REQUIRED_SUITE_PATTERN = /(?:audit|acceptance|regression|behavioral).*\.test\.ts$/i;

function discoverRequiredSuites(rootRelDir: string, baseline: readonly string[]): string[] {
  const discovered = new Set<string>(baseline);
  const absRoot = path.join(REPO_ROOT, rootRelDir);
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist') continue;
        walk(path.join(dir, entry.name));
      } else if (entry.isFile() && REQUIRED_SUITE_PATTERN.test(entry.name)) {
        discovered.add(path.relative(REPO_ROOT, path.join(dir, entry.name)).replaceAll('\\', '/'));
      }
    }
  };
  walk(absRoot);
  return [...discovered].sort();
}

function summarizeLines(text: string, maxLines = 10): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(-maxLines);
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function sha384Base64(bytes: Buffer): string {
  return `sha384-${crypto.createHash('sha384').update(bytes).digest('base64')}`;
}

function readPngDimensions(pngPath: string): { width: number; height: number } {
  const buf = fs.readFileSync(pngPath);
  if (buf.length < 24) {
    throw new Error(`PNG file too small (${buf.length} bytes)`);
  }
  const expectedSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(expectedSig)) {
    throw new Error('Invalid PNG signature');
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

interface VerifyDistOptions {
  distDir?: string;
  labelPrefix?: string;
  expectedApiOrigin?: string;
  enforceHttps?: boolean;
}

function verifyDistArtifacts(options?: VerifyDistOptions): { ok: boolean; checks: string[]; errors: string[] } {
  const checks: string[] = [];
  const errors: string[] = [];
  const distDir = options?.distDir ?? path.join(REPO_ROOT, 'dist');
  const labelPrefix = options?.labelPrefix ?? 'dist';
  const enforceHttps = options?.enforceHttps ?? true;
  const expectedApiOrigin = (options?.expectedApiOrigin ?? (process.env.VITE_API_BASE_URL ?? '').trim()) || undefined;
  const expectedConnectSrc = expectedApiOrigin ? `connect-src 'self' ${expectedApiOrigin}` : "connect-src 'none'";

  const indexHtmlPath = path.join(distDir, 'index.html');
  const headersPath = path.join(distDir, '_headers');
  const securityTxtPath = path.join(distDir, '.well-known', 'security.txt');
  const notFoundPath = path.join(distDir, '404.html');

  const requireCheck = (cond: boolean, label: string) => {
    if (cond) checks.push(`PASS: ${label}`);
    else errors.push(`FAIL: ${label}`);
  };

  requireCheck(fs.existsSync(indexHtmlPath), `${labelPrefix}/index.html exists`);
  requireCheck(fs.existsSync(headersPath), `${labelPrefix}/_headers exists`);
  requireCheck(fs.existsSync(securityTxtPath), `${labelPrefix}/.well-known/security.txt exists`);
  requireCheck(fs.existsSync(notFoundPath), `${labelPrefix}/404.html exists`);

  if (fs.existsSync(indexHtmlPath)) {
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    requireCheck(html.includes('Content-Security-Policy'), `${labelPrefix}/index.html has Content-Security-Policy`);
    requireCheck(html.includes("script-src 'self'"), `${labelPrefix}/index.html enforces script-src 'self'`);
    requireCheck(html.includes("style-src 'self'"), `${labelPrefix}/index.html enforces style-src 'self'`);
    requireCheck(!html.includes('unsafe-inline'), `${labelPrefix}/index.html has zero unsafe-inline`);
    if (enforceHttps) {
      requireCheck(html.includes('upgrade-insecure-requests'), `${labelPrefix}/index.html includes upgrade-insecure-requests`);
    }
    requireCheck(/(?:src|href)="\.\/assets\//.test(html), `${labelPrefix}/index.html uses relative ./assets/ paths`);
    requireCheck(html.includes(expectedConnectSrc), `${labelPrefix}/index.html enforces ${expectedConnectSrc}`);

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
          errors.push(`FAIL: ${labelPrefix}/index.html has non-bundled <link rel="${rel}"> href: ${href}`);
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

    for (const tag of assetTags) {
      const cleanRel = tag.relPath.replace(/^\.?\//, '');
      const assetPath = path.join(distDir, cleanRel);
      if (!fs.existsSync(assetPath)) {
        errors.push(`FAIL: ${labelPrefix}/${cleanRel} referenced in index.html does not exist on disk`);
        continue;
      }
      const integrityMatch = tag.fullTag.match(/\bintegrity=["'](sha384-[^"']+)["']/i);
      if (!integrityMatch) {
        errors.push(`FAIL: ${labelPrefix}/${cleanRel} missing sha384 integrity attribute`);
        continue;
      }
      const actualDigest = sha384Base64(fs.readFileSync(assetPath));
      if (integrityMatch[1] !== actualDigest) {
        errors.push(
          `FAIL: ${labelPrefix}/${cleanRel} SRI mismatch (index=${integrityMatch[1]}, actual=${actualDigest})`
        );
      } else {
        checks.push(`PASS: ${labelPrefix}/${cleanRel} SHA-384 SRI verified`);
      }
    }
  }

  if (fs.existsSync(headersPath)) {
    const headers = fs.readFileSync(headersPath, 'utf8');
    requireCheck(headers.includes("frame-ancestors 'none'"), `${labelPrefix}/_headers enforces frame-ancestors 'none'`);
    requireCheck(/X-Frame-Options:\s*DENY/i.test(headers), `${labelPrefix}/_headers enforces X-Frame-Options: DENY`);
    requireCheck(headers.includes('upgrade-insecure-requests'), `${labelPrefix}/_headers includes upgrade-insecure-requests`);
    requireCheck(/Cache-Control:/i.test(headers), `${labelPrefix}/_headers defines Cache-Control`);
    requireCheck(headers.includes("script-src 'self'"), `${labelPrefix}/_headers enforces script-src 'self'`);
    requireCheck(headers.includes("style-src 'self'"), `${labelPrefix}/_headers enforces style-src 'self'`);
    requireCheck(!headers.includes('unsafe-inline'), `${labelPrefix}/_headers has zero unsafe-inline`);
    requireCheck(headers.includes(expectedConnectSrc), `${labelPrefix}/_headers enforces ${expectedConnectSrc}`);
  }

  return { ok: errors.length === 0, checks, errors };
}

function renderMarkdownReport(report: SiteAuditReport): string {
  const lines: string[] = [
    '# Elementary Math — Full-Site Functionality & Parity Audit',
    '',
    `- **Generated:** ${report.generatedAt}`,
    `- **Profile:** \`${report.profile}\``,
    `- **Overall Status:** **${report.overallStatus}**`,
    `- **Total Duration:** ${(report.totalDurationMs / 1000).toFixed(1)}s`,
    '',
    '## Pillar Summary',
    '',
    '| # | Pillar | Status | Time | Summary |',
    '| :-: | :-- | :-: | :-: | :-- |',
    ...report.pillars.map(
      (p) =>
        `| ${p.id} | ${p.name} | **${p.status}** | ${(p.durationMs / 1000).toFixed(1)}s | ${p.summary} |`
    ),
    '',
  ];

  const nonPass = report.pillars.filter((p) => p.status === 'FAIL');
  if (nonPass.length > 0) {
    lines.push('## Failed Pillars & Details', '');
    for (const p of nonPass) {
      lines.push(`### Pillar ${p.id}: ${p.name}`, '');
      for (const d of p.details ?? []) {
        lines.push(`- ${d}`);
      }
      lines.push('');
    }
  }

  if (report.runtime) {
    lines.push('## Live Browser Audit (Pillar 8)', '');
    lines.push(
      `- **Routes:** ${report.runtime.routesCount} · **DOM checks:** ${report.runtime.checksRun} · **Probes:** ${report.runtime.probes.length} · **Issues:** ${report.runtime.issues.length}`
    );
    lines.push('');
    lines.push('### Interactive Probes', '');
    for (const probe of report.runtime.probes) {
      lines.push(`- **${probe.ok ? 'PASS' : 'FAIL'}** — ${probe.name}: ${probe.detail}`);
    }
    if (report.runtime.issues.length > 0) {
      lines.push('', '### Runtime Issues', '');
      for (const issue of report.runtime.issues) {
        lines.push(
          `- **[${issue.severity}]** \`${issue.kind}\` on \`${issue.route}\` @ \`${issue.viewport}\`: ${issue.message}${
            issue.screenshot ? ` (\`${issue.screenshot}\`)` : ''
          }`
        );
      }
    }
    if (report.runtime.screenshots.length > 0) {
      lines.push('', '### Captured Screenshots', '');
      for (const s of report.runtime.screenshots) {
        lines.push(`- \`${s}\``);
      }
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

async function main() {
  const totalStart = Date.now();
  const pillars: PillarResult[] = [];
  const tscBin = path.join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  const serverTscBin = path.join(REPO_ROOT, 'server', 'node_modules', 'typescript', 'bin', 'tsc');
  const vitestBin = path.join(REPO_ROOT, 'node_modules', 'vitest', 'vitest.mjs');
  const serverVitestBin = path.join(REPO_ROOT, 'server', 'node_modules', 'vitest', 'vitest.mjs');
  const viteBin = path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js');

  // Pillar 1: Typechecks (client + server) + server standalone import guard
  const p1Start = Date.now();
  const clientTsc = runNodeTool('client tsc', [tscBin, '--noEmit']);
  const serverTsc = runNodeTool('server tsc', [serverTscBin, '--noEmit'], {
    cwd: path.join(REPO_ROOT, 'server'),
  });
  const serverCrossImportOffenders: string[] = [];
  const walkServerTs = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkServerTs(full);
      else if (entry.name.endsWith('.ts')) {
        const text = fs.readFileSync(full, 'utf8');
        if (/from\s+['"]\.\.\/\.\.\/src\//.test(text)) {
          serverCrossImportOffenders.push(path.relative(REPO_ROOT, full).replaceAll('\\', '/'));
        }
      }
    }
  };
  walkServerTs(path.join(REPO_ROOT, 'server', 'src'));
  walkServerTs(path.join(REPO_ROOT, 'server', 'scripts'));
  const serverStandaloneOk = serverCrossImportOffenders.length === 0;
  const p1Ok = clientTsc.ok && serverTsc.ok && serverStandaloneOk;
  pillars.push({
    id: 1,
    name: 'Typecheck & Static Guardrails (Client + Server)',
    status: p1Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p1Start,
    summary: p1Ok
      ? 'Client tsc, Server tsc & standalone server/ imports passed (0 errors)'
      : `Client=${clientTsc.ok ? 'OK' : 'FAIL'}, Server=${serverTsc.ok ? 'OK' : 'FAIL'}, ServerStandalone=${serverStandaloneOk ? 'OK' : 'FAIL'}`,
    details: [
      ...(clientTsc.ok ? [] : summarizeLines(`${clientTsc.stdout}\n${clientTsc.stderr}`)),
      ...(serverTsc.ok ? [] : summarizeLines(`${serverTsc.stdout}\n${serverTsc.stderr}`)),
      ...serverCrossImportOffenders.map((f) => `server/ must not import ../../src/: ${f}`),
    ],
  });

  // Pillar 2: Complete Test Suites (Client + Server + Store-Kit)
  const p2Start = Date.now();
  const tmpVitestDir = fs.mkdtempSync(path.join(os.tmpdir(), 'emath-vitest-json-'));
  const clientVitestJsonPath = path.join(tmpVitestDir, 'client-results.json');
  const serverVitestJsonPath = path.join(tmpVitestDir, 'server-results.json');
  const storeKitVitestJsonPath = path.join(tmpVitestDir, 'storekit-results.json');
  type VitestJsonReport = {
    success?: boolean;
    testResults?: Array<{
      name?: string;
      status?: string;
      assertionResults?: Array<{ status?: string }>;
    }>;
  };
  let clientVitestReport: VitestJsonReport | undefined;
  let serverVitestReport: VitestJsonReport | undefined;
  let storeKitVitestReport: VitestJsonReport | undefined;
  let clientTest: { ok: boolean; durationMs: number; stdout: string; stderr: string };
  let serverTest: { ok: boolean; durationMs: number; stdout: string; stderr: string };
  let storeKitTest: { ok: boolean; durationMs: number; stdout: string; stderr: string };
  try {
    clientTest = runNodeTool('client vitest', [
      vitestBin,
      'run',
      '--reporter=default',
      '--reporter=json',
      `--outputFile=${clientVitestJsonPath}`,
    ]);
    if (fs.existsSync(clientVitestJsonPath)) {
      clientVitestReport = JSON.parse(fs.readFileSync(clientVitestJsonPath, 'utf8')) as VitestJsonReport;
    }
    serverTest = runNodeTool(
      'server vitest',
      [serverVitestBin, 'run', '--reporter=default', '--reporter=json', `--outputFile=${serverVitestJsonPath}`],
      {
        cwd: path.join(REPO_ROOT, 'server'),
      }
    );
    if (fs.existsSync(serverVitestJsonPath)) {
      serverVitestReport = JSON.parse(fs.readFileSync(serverVitestJsonPath, 'utf8')) as VitestJsonReport;
    }
    storeKitTest = runNodeTool('store-kit vitest', [
      vitestBin,
      'run',
      '--root',
      'store-kit',
      '--reporter=default',
      '--reporter=json',
      `--outputFile=${storeKitVitestJsonPath}`,
    ]);
    if (fs.existsSync(storeKitVitestJsonPath)) {
      storeKitVitestReport = JSON.parse(fs.readFileSync(storeKitVitestJsonPath, 'utf8')) as VitestJsonReport;
    }
  } finally {
    fs.rmSync(tmpVitestDir, { recursive: true, force: true });
  }
  const roundTripTest = runNodeTool('server HTTP PDF round-trip', [
    path.join(REPO_ROOT, 'scripts', 'auditServerRoundTrip.ts'),
  ]);
  const p2Ok = clientTest.ok && serverTest.ok && roundTripTest.ok && storeKitTest.ok;
  const extractSummary = (out: string) => {
    const clean = out.replace(/\u001b\[[0-9;]*m/g, '');
    return (
      clean
        .split(/\r?\n/)
        .find((l) => /Tests\s+\d+\s+passed/.test(l))
        ?.replace(/^Tests\s+/, '')
        .trim() ?? 'ok'
    );
  };
  pillars.push({
    id: 2,
    name: 'Test Matrix (Client + Server + Store-Kit)',
    status: p2Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p2Start,
    summary: p2Ok
      ? `Client: ${extractSummary(clientTest.stdout)} · Server: ${extractSummary(serverTest.stdout)} · Store-Kit: ${extractSummary(storeKitTest.stdout)} · Round-trip: ok`
      : `Client=${clientTest.ok ? 'OK' : 'FAIL'}, Server=${serverTest.ok ? 'OK' : 'FAIL'}, RoundTrip=${roundTripTest.ok ? 'OK' : 'FAIL'}, Store-Kit=${storeKitTest.ok ? 'OK' : 'FAIL'}`,
    details: [
      ...(clientTest.ok ? [] : summarizeLines(`${clientTest.stdout}\n${clientTest.stderr}`)),
      ...(serverTest.ok ? [] : summarizeLines(`${serverTest.stdout}\n${serverTest.stderr}`)),
      ...(roundTripTest.ok ? [] : summarizeLines(`${roundTripTest.stdout}\n${roundTripTest.stderr}`)),
      ...(storeKitTest.ok ? [] : summarizeLines(`${storeKitTest.stdout}\n${storeKitTest.stderr}`)),
    ],
  });

  const liveTotals = getCurriculumTotals(GRADE_LIST);

  // Pillar 3: Dynamic Studio Parity, Math Accuracy, Bilingual & SVG/PDF Suites (verified per-file via Vitest JSON reports)
  const requiredClientSuites = discoverRequiredSuites('src', [
    'src/security.test.ts',
    'src/visualParity.test.ts',
    'src/math/mathOracle.test.ts',
  ]);
  const requiredServerSuites = discoverRequiredSuites('server/src', [
    'server/src/app.test.ts',
  ]);
  const requiredStoreKitSuites = discoverRequiredSuites('store-kit', []);
  const totalRequiredSuites =
    requiredClientSuites.length + requiredServerSuites.length + requiredStoreKitSuites.length;
  const p3Details: string[] = [];
  let p3VerifiedCount = 0;

  const verifySuiteGroup = (
    groupLabel: string,
    report: VitestJsonReport | undefined,
    suites: readonly string[]
  ) => {
    const fileResults = report?.testResults ?? [];
    if (!report || fileResults.length === 0) {
      p3Details.push(`FAIL: ${groupLabel} Vitest JSON testResults missing — cannot verify per-file suite execution`);
      return;
    }
    for (const relSuite of suites) {
      const match = fileResults.find((tr) => {
        const norm = (tr.name ?? '').replaceAll('\\', '/');
        return norm === relSuite || norm.endsWith(`/${relSuite}`);
      });
      if (!match) {
        p3Details.push(`FAIL: Required suite not executed: ${relSuite}`);
      } else {
        const assertions = match.assertionResults ?? [];
        const passedAssertions = assertions.filter((a) => a.status === 'passed').length;
        const failedAssertions = assertions.filter((a) => a.status !== 'passed').length;
        if (match.status !== 'passed' || passedAssertions === 0 || failedAssertions > 0) {
          p3Details.push(
            `FAIL: ${relSuite} (status=${match.status ?? 'unknown'}, passed=${passedAssertions}, failed=${failedAssertions})`
          );
        } else {
          p3VerifiedCount++;
          p3Details.push(`PASS: ${relSuite} (${passedAssertions} tests passed)`);
        }
      }
    }
  };

  verifySuiteGroup('Client', clientVitestReport, requiredClientSuites);
  verifySuiteGroup('Server', serverVitestReport, requiredServerSuites);
  verifySuiteGroup('Store-Kit', storeKitVitestReport, requiredStoreKitSuites);

  const p3Ok =
    clientTest.ok &&
    serverTest.ok &&
    storeKitTest.ok &&
    Boolean(clientVitestReport?.success) &&
    Boolean(serverVitestReport?.success) &&
    Boolean(storeKitVitestReport?.success) &&
    p3VerifiedCount === totalRequiredSuites;
  pillars.push({
    id: 3,
    name: `${liveTotals.studioCount}-Studio Parity, Math Accuracy, Bilingual & SVG/PDF Suites`,
    status: p3Ok ? 'PASS' : 'FAIL',
    durationMs: 0,
    summary: p3Ok
      ? `All ${totalRequiredSuites}/${totalRequiredSuites} required parity, math-accuracy, bilingual & SVG/PDF suites verified (${requiredClientSuites.length} client · ${requiredServerSuites.length} server · ${requiredStoreKitSuites.length} store-kit)`
      : `Only ${p3VerifiedCount}/${totalRequiredSuites} required parity, math-accuracy, bilingual & SVG/PDF suites verified passing`,
    details: p3Details,
  });

  // Pillar 4: Narration, Grammar & Copy Hygiene
  const p4Start = Date.now();
  const narration = runNarrationAudit();
  pillars.push({
    id: 4,
    name: 'Narration, Grammar & Copy Hygiene',
    status: narration.findings.length === 0 ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p4Start,
    summary: `${narration.checked} text items checked · ${narration.findings.length} findings`,
    details: narration.findings
      .slice(0, 20)
      .map((f) => `[${f.rule}] ${f.source}: ${f.excerpt}`),
  });

  // Pillar 5: 9-Surface PDF, Printable Diagram & Layout Audit
  const diagRun = runNodeTool('diagram audit', [path.join(REPO_ROOT, 'scripts', 'auditDiagramMismatches.ts')]);
  let diagSummary = 'Failed to run auditDiagramMismatches.ts';
  let diagOk = false;
  let diagDetails: string[] = [];
  const diagReportPath = path.join(REPORTS_DIR, 'diagram-mismatch-report.json');
  if (diagRun.ok && fs.existsSync(diagReportPath)) {
    const parsed = JSON.parse(fs.readFileSync(diagReportPath, 'utf8')) as {
      totalChecked?: number;
      totalFindings?: number;
      uniqueFindings?: number;
      surfaceSummaries?: Array<{ surface: string }>;
    };
    const totalChecked = parsed.totalChecked ?? 0;
    const totalFindings = parsed.totalFindings ?? -1;
    const surfaceCount = parsed.surfaceSummaries?.length ?? 9;
    diagOk = totalFindings === 0 && totalChecked > 0;
    diagSummary = `${totalChecked.toLocaleString()} instances across ${surfaceCount} surfaces · ${totalFindings} findings`;
    if (!diagOk) diagDetails = [`Expected 0 findings (>0 checked), got ${totalFindings} findings / ${totalChecked} checked`];
  } else {
    diagDetails = summarizeLines(`${diagRun.stdout}\n${diagRun.stderr}`);
  }
  pillars.push({
    id: 5,
    name: '9-Surface PDF, Printable Diagram & Layout Audit',
    status: diagOk ? 'PASS' : 'FAIL',
    durationMs: diagRun.durationMs,
    summary: diagSummary,
    details: diagDetails,
  });

  // Pillar 6: Store-Kit & K-5 Manifest Bridge Freshness (100% sandbox-safe, no Edge spawn)
  const p6Start = Date.now();
  const storeOutDir = path.join(REPO_ROOT, 'store-kit', 'out');
  const storeCoversDir = path.join(storeOutDir, 'covers');
  const storeListingsDir = path.join(storeOutDir, 'listings');
  const manifestPath = path.join(storeOutDir, 'k5-curriculum-manifest.json');
  const p6Checks: string[] = [];
  const p6Errors: string[] = [];

  const sourceFilesForMtime: string[] = [
    ...fs
      .readdirSync(path.join(REPO_ROOT, 'store-kit'))
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.join(REPO_ROOT, 'store-kit', f)),
    ...fs
      .readdirSync(path.join(REPO_ROOT, 'store-kit', 'templates'))
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.join(REPO_ROOT, 'store-kit', 'templates', f)),
    path.join(REPO_ROOT, 'src', 'data', 'curriculum.ts'),
    path.join(REPO_ROOT, 'src', 'data', 'mathGlossary.ts'),
    path.join(REPO_ROOT, 'src', 'math', 'reviewPacket.ts'),
  ];
  let maxSourceMtimeMs = 0;
  let newestSourceRel = '';
  for (const srcPath of sourceFilesForMtime) {
    if (!fs.existsSync(srcPath)) {
      p6Errors.push(`Missing source dependency for freshness check: ${path.relative(REPO_ROOT, srcPath)}`);
      continue;
    }
    const mtime = fs.statSync(srcPath).mtimeMs;
    if (mtime > maxSourceMtimeMs) {
      maxSourceMtimeMs = mtime;
      newestSourceRel = path.relative(REPO_ROOT, srcPath).replaceAll('\\', '/');
    }
  }

  // 1. Manifest freshness + counts
  if (!fs.existsSync(manifestPath)) {
    p6Errors.push('Missing store-kit/out/k5-curriculum-manifest.json (run npm.cmd run export:k5-manifest)');
  } else {
    const expectedManifest = buildK5CurriculumManifest();
    const expectedJson = `${JSON.stringify(expectedManifest, null, 2)}\n`;
    const diskJson = fs.readFileSync(manifestPath, 'utf8').replace(/\r\n/g, '\n');
    const t = expectedManifest.totals;
    const totalsMatch =
      t.gradeCount === liveTotals.gradeCount &&
      t.unitCount === liveTotals.unitCount &&
      t.studioCount === liveTotals.studioCount &&
      t.gradeRangeLabel === liveTotals.gradeRangeLabel &&
      t.gradeCount > 0 &&
      t.unitCount > 0 &&
      t.studioCount > 0;
    if (sha256(expectedJson) !== sha256(diskJson) || !totalsMatch) {
      p6Errors.push('k5-curriculum-manifest.json is stale or totals mismatch — run npm.cmd run export:k5-manifest');
    } else {
      p6Checks.push(`PASS: k5-curriculum-manifest.json fresh (${t.gradeCount}G/${t.unitCount}U/${t.studioCount}S/${t.glossaryCount}T, ${t.gradeRangeLabel})`);
    }
  }

  // 2. Deterministic text deliverables hash comparison
  const expectedListings = buildStoreListingFiles();
  const expectedTextDeliverables: Array<{ relPath: string; fullPath: string; expectedContent: string }> = [
    ...Object.entries(expectedListings).map(([filename, content]) => ({
      relPath: `listings/${filename}`,
      fullPath: path.join(storeListingsDir, filename),
      expectedContent: content,
    })),
    {
      relPath: 'UPLOAD_CHECKLIST.txt',
      fullPath: path.join(storeOutDir, 'UPLOAD_CHECKLIST.txt'),
      expectedContent: buildUploadChecklist(),
    },
    {
      relPath: 'NEW_YEARS_STAFF_EMAIL.txt',
      fullPath: path.join(storeOutDir, 'NEW_YEARS_STAFF_EMAIL.txt'),
      expectedContent: buildSchoolGiftEmail(),
    },
    {
      relPath: 'PINTEREST_SUNDAY_QUEUE.md',
      fullPath: path.join(storeOutDir, 'PINTEREST_SUNDAY_QUEUE.md'),
      expectedContent: buildPinterestSundayQueue(),
    },
  ];

  for (const item of expectedTextDeliverables) {
    if (!fs.existsSync(item.fullPath)) {
      p6Errors.push(`Missing store-kit deliverable: store-kit/out/${item.relPath}`);
      continue;
    }
    const diskText = fs.readFileSync(item.fullPath, 'utf8').replace(/\r\n/g, '\n');
    const expText = item.expectedContent.replace(/\r\n/g, '\n');
    if (sha256(diskText) !== sha256(expText)) {
      p6Errors.push(`Stale text deliverable (hash mismatch): store-kit/out/${item.relPath} (run npm.cmd run build:store-kit)`);
    } else {
      p6Checks.push(`PASS: store-kit/out/${item.relPath} hash verified`);
    }
  }

  // 3. Expected 4 PDFs (magic bytes + mtime >= max source mtime)
  const expectedPdfs = [
    '01_ElementaryMath_Free_Sampler_Grades_3-5.pdf',
    '02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf',
    '03_ElementaryMath_Bundle_Preview_Watermarked.pdf',
    '04_New_Years_Gift_School_Flyer_1pg.pdf',
  ];
  for (const pdfName of expectedPdfs) {
    const pdfPath = path.join(storeOutDir, pdfName);
    if (!fs.existsSync(pdfPath)) {
      p6Errors.push(`Missing store-kit PDF: store-kit/out/${pdfName}`);
      continue;
    }
    const stat = fs.statSync(pdfPath);
    const head = fs.readFileSync(pdfPath).subarray(0, 5).toString('ascii');
    if (head !== '%PDF-' || stat.size < 1024) {
      p6Errors.push(`Invalid or empty PDF: store-kit/out/${pdfName} (header=${head}, size=${stat.size})`);
      continue;
    }
    if (stat.mtimeMs < maxSourceMtimeMs) {
      p6Errors.push(
        `Stale PDF: store-kit/out/${pdfName} (${new Date(stat.mtimeMs).toISOString()} < ${newestSourceRel} ${new Date(maxSourceMtimeMs).toISOString()}) — run npm.cmd run build:store-kit`
      );
      continue;
    }
    p6Checks.push(`PASS: store-kit/out/${pdfName} fresh (${(stat.size / 1024).toFixed(1)} KB)`);
  }

  // 4. Exact 17 named PNGs in covers/ (signature + exact dimensions + mtime >= max source mtime)
  const expectedPngs: Array<{ name: string; width: number; height: number }> = [
    { name: 'cover_bundle_1000x1000.png', width: 1000, height: 1000 },
    { name: 'cover_free_sampler_1000x1000.png', width: 1000, height: 1000 },
    { name: 'thumb_01_anchor_charts_1000x1000.png', width: 1000, height: 1000 },
    { name: 'thumb_02_glossary_qr_1000x1000.png', width: 1000, height: 1000 },
    { name: 'tpt_banner_1200x320.png', width: 1200, height: 320 },
    { name: 'tpt_avatar_600x600.png', width: 600, height: 600 },
    { name: 'pin_01_box_division_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_02_five_roles_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_03_area_model_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_04_bilingual_glossary_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_05_unlike_fractions_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_06_decimals_volume_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_07_sku2_box_division_pack_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_08_sku3_g3_fractions_line_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_09_sku4_g4_multiply_fractions_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_10_sku5_g5_geometry_coords_1000x1500.png', width: 1000, height: 1500 },
    { name: 'cover_sku4_g4_multiply_fractions_1000x1000.png', width: 1000, height: 1000 },
  ];
  for (const img of expectedPngs) {
    const imgPath = path.join(storeCoversDir, img.name);
    if (!fs.existsSync(imgPath)) {
      p6Errors.push(`Missing store-kit PNG: store-kit/out/covers/${img.name}`);
      continue;
    }
    const stat = fs.statSync(imgPath);
    try {
      const dims = readPngDimensions(imgPath);
      if (dims.width !== img.width || dims.height !== img.height) {
        p6Errors.push(
          `Dimension mismatch on store-kit/out/covers/${img.name}: expected ${img.width}x${img.height}, got ${dims.width}x${dims.height}`
        );
        continue;
      }
    } catch (err) {
      p6Errors.push(
        `Invalid PNG store-kit/out/covers/${img.name}: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }
    if (stat.mtimeMs < maxSourceMtimeMs) {
      p6Errors.push(
        `Stale PNG: store-kit/out/covers/${img.name} (${new Date(stat.mtimeMs).toISOString()} < ${newestSourceRel} ${new Date(maxSourceMtimeMs).toISOString()}) — run npm.cmd run build:store-kit`
      );
      continue;
    }
    p6Checks.push(`PASS: covers/${img.name} (${img.width}x${img.height}) fresh`);
  }

  const p6Ok = p6Errors.length === 0;
  const p6Summary = p6Ok
    ? `4 PDFs, 17 named PNGs, 7 text deliverables & K–5 manifest verified fresh (${p6Checks.length} checks)`
    : `${p6Errors.length} store-kit freshness/artifact failure(s) (${p6Checks.length} passed)`;
  pillars.push({
    id: 6,
    name: 'Store-Kit & K–5 Manifest Bridge Freshness',
    status: p6Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p6Start,
    summary: p6Summary,
    details: p6Ok ? p6Checks : p6Errors,
  });

  // Pillar 7: Production HTTPS Build & dist/ Artifact Verification (+ Cloud API origin build check)
  const p7Start = Date.now();
  let buildOk = true;
  let buildErrs: string[] = [];
  if (!skipBuild) {
    const buildRes = runNodeTool('vite build', [viteBin, 'build'], {
      env: { VITE_ENFORCE_HTTPS: 'true', VITE_API_BASE_URL: '' },
    });
    buildOk = buildRes.ok;
    if (!buildRes.ok) buildErrs = summarizeLines(`${buildRes.stdout}\n${buildRes.stderr}`);
  }
  const distCheck = buildOk ? verifyDistArtifacts() : { ok: false, checks: [], errors: buildErrs };

  let cloudBuildCheck: { ok: boolean; checks: string[]; errors: string[] } = {
    ok: true,
    checks: [],
    errors: [],
  };
  if (!skipBuild) {
    const tmpCloudDir = fs.mkdtempSync(path.join(os.tmpdir(), 'emath-cloud-dist-'));
    try {
      const cloudRes = runNodeTool(
        'vite cloud build',
        [viteBin, 'build', '--outDir', tmpCloudDir, '--emptyOutDir'],
        {
          env: {
            VITE_ENFORCE_HTTPS: 'true',
            VITE_API_BASE_URL: 'https://api.elementarymath.org',
          },
        }
      );
      if (!cloudRes.ok) {
        cloudBuildCheck = {
          ok: false,
          checks: [],
          errors: [`FAIL: Cloud build failed: ${summarizeLines(`${cloudRes.stdout}\n${cloudRes.stderr}`).join(' | ')}`],
        };
      } else {
        cloudBuildCheck = verifyDistArtifacts({
          distDir: tmpCloudDir,
          labelPrefix: 'cloud-dist',
          expectedApiOrigin: 'https://api.elementarymath.org',
          enforceHttps: true,
        });
      }
    } finally {
      fs.rmSync(tmpCloudDir, { recursive: true, force: true });
    }
  }

  const p7Ok = buildOk && distCheck.ok && cloudBuildCheck.ok;
  const allP7Checks = [...distCheck.checks, ...cloudBuildCheck.checks];
  const allP7Errors = [...distCheck.errors, ...cloudBuildCheck.errors];
  pillars.push({
    id: 7,
    name: 'Production HTTPS Build & CSP/SRI Artifact Check',
    status: p7Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p7Start,
    summary: p7Ok
      ? `${allP7Checks.length} dist/ & cloud CSP/SRI/header checks passed${skipBuild ? ' (--skip-build)' : ''}`
      : `${allP7Errors.length} dist/ or cloud check failure(s)`,
    details: p7Ok ? allP7Checks : allP7Errors,
  });

  // Pillar 8: Headless Edge CDP Live Browser Sweep (--full)
  let runtimeReport: RuntimeBrowserReport | undefined;
  if (wantFull) {
    try {
      runtimeReport = await runRuntimeBrowserAudit();
      pillars.push({
        id: 8,
        name: 'Headless Edge CDP Live Browser & Interactive Sweep',
        status: runtimeReport.ok ? 'PASS' : 'FAIL',
        durationMs: runtimeReport.durationMs,
        summary: `${runtimeReport.routesCount} routes · ${runtimeReport.checksRun} DOM checks · ${runtimeReport.probes.length} probes · ${runtimeReport.issues.length} issues · ${runtimeReport.screenshots.length} PNGs`,
        details: runtimeReport.issues.map(
          (i) => `[${i.severity}] ${i.kind} ${i.route} @ ${i.viewport}: ${i.message}`
        ),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      pillars.push({
        id: 8,
        name: 'Headless Edge CDP Live Browser & Interactive Sweep',
        status: 'FAIL',
        durationMs: 0,
        summary: `Browser sweep failed to run: ${msg}`,
        details: [msg],
      });
    }
  } else {
    pillars.push({
      id: 8,
      name: 'Headless Edge CDP Live Browser & Interactive Sweep',
      status: 'SKIP',
      durationMs: 0,
      summary: 'Skipped (pass --full to run live browser sweep)',
    });
  }

  // Pillar 9: Live Deployment & CI Health (--live)
  if (wantLive) {
    const p9Start = Date.now();
    const ghRes = spawnSync(
      'gh',
      ['run', 'list', '--limit', '8', '--json', 'workflowName,status,conclusion,headSha,createdAt'],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    if (ghRes.status === 0) {
      const runs = JSON.parse(ghRes.stdout || '[]') as Array<{
        workflowName: string;
        status: string;
        conclusion: string | null;
      }>;
      const latestPages = runs.find((r) => /Deploy to GitHub Pages/i.test(r.workflowName));
      const latestCloudRun = runs.find((r) => /Deploy Cloud Run API/i.test(r.workflowName));
      const pagesOk = latestPages?.conclusion === 'success';
      const cloudRunOk = !latestCloudRun || latestCloudRun.conclusion === 'success';
      pillars.push({
        id: 9,
        name: 'Live CI & Deployment Health',
        status: pagesOk && cloudRunOk ? 'PASS' : 'FAIL',
        durationMs: Date.now() - p9Start,
        summary: `Pages: ${latestPages ? `${latestPages.status}/${latestPages.conclusion ?? 'pending'}` : 'missing'} · Cloud Run: ${latestCloudRun ? `${latestCloudRun.status}/${latestCloudRun.conclusion ?? 'pending'}` : 'none'}`,
        details: runs.map((r) => `${r.workflowName}: ${r.status}/${r.conclusion ?? 'pending'}`),
      });
    } else {
      pillars.push({
        id: 9,
        name: 'Live CI & Deployment Health',
        status: 'SKIP',
        durationMs: Date.now() - p9Start,
        summary: 'gh unavailable or blocked in sandbox — run outside sandbox for live CI check',
      });
    }
  } else {
    pillars.push({
      id: 9,
      name: 'Live CI & Deployment Health',
      status: 'SKIP',
      durationMs: 0,
      summary: 'Skipped (pass --live to check GitHub Actions deploys)',
    });
  }

  const overallStatus: 'PASS' | 'FAIL' = pillars.some((p) => p.status === 'FAIL') ? 'FAIL' : 'PASS';
  const report: SiteAuditReport = {
    generatedAt: new Date().toISOString(),
    profile: wantLive ? 'live' : wantFull ? 'full' : 'default',
    overallStatus,
    totalDurationMs: Date.now() - totalStart,
    pillars,
    runtime: runtimeReport,
  };

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.writeFileSync(REPORT_JSON_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(REPORT_MD_PATH, renderMarkdownReport(report), 'utf8');

  if (jsonOnly) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `\nFull-Site Audit (${report.profile}): ${report.overallStatus} in ${(report.totalDurationMs / 1000).toFixed(1)}s`
    );
    for (const p of report.pillars) {
      console.log(`  [${p.status}] P${p.id} ${p.name} — ${p.summary}`);
    }
    console.log(`Report saved: ${path.relative(REPO_ROOT, REPORT_MD_PATH).replaceAll('\\', '/')}`);
  }

  process.exit(overallStatus === 'PASS' ? 0 : 1);
}

main().catch((err) => {
  console.error('Site audit failed unexpectedly:', err);
  process.exit(1);
});
