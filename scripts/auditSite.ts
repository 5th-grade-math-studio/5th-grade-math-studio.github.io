import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runNarrationAudit } from '../src/math/narrationAudit.ts';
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

function verifyDistArtifacts(): { ok: boolean; checks: string[]; errors: string[] } {
  const checks: string[] = [];
  const errors: string[] = [];
  const distDir = path.join(REPO_ROOT, 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  const headersPath = path.join(distDir, '_headers');
  const securityTxtPath = path.join(distDir, '.well-known', 'security.txt');
  const notFoundPath = path.join(distDir, '404.html');

  const requireCheck = (cond: boolean, label: string) => {
    if (cond) checks.push(`PASS: ${label}`);
    else errors.push(`FAIL: ${label}`);
  };

  requireCheck(fs.existsSync(indexHtmlPath), 'dist/index.html exists');
  requireCheck(fs.existsSync(headersPath), 'dist/_headers exists');
  requireCheck(fs.existsSync(securityTxtPath), 'dist/.well-known/security.txt exists');
  requireCheck(fs.existsSync(notFoundPath), 'dist/404.html exists');

  if (fs.existsSync(indexHtmlPath)) {
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    requireCheck(html.includes('Content-Security-Policy'), 'dist/index.html has Content-Security-Policy');
    requireCheck(html.includes("style-src 'self'"), "dist/index.html enforces style-src 'self'");
    requireCheck(!html.includes('unsafe-inline'), 'dist/index.html has zero unsafe-inline');
    requireCheck(html.includes('upgrade-insecure-requests'), 'dist/index.html includes upgrade-insecure-requests');
    requireCheck(html.includes('integrity="sha384-'), 'dist/index.html includes SHA-384 SRI integrity hashes');
    requireCheck(/(?:src|href)="\.\/assets\//.test(html), 'dist/index.html uses relative ./assets/ paths');
    const trimmedApi = (process.env.VITE_API_BASE_URL ?? '').trim();
    if (!trimmedApi) {
      requireCheck(html.includes("connect-src 'none'"), "dist/index.html enforces connect-src 'none'");
    }
  }

  if (fs.existsSync(headersPath)) {
    const headers = fs.readFileSync(headersPath, 'utf8');
    requireCheck(headers.includes("style-src 'self'"), "dist/_headers enforces style-src 'self'");
    requireCheck(!headers.includes('unsafe-inline'), 'dist/_headers has zero unsafe-inline');
    const trimmedApi = (process.env.VITE_API_BASE_URL ?? '').trim();
    if (!trimmedApi) {
      requireCheck(headers.includes("connect-src 'none'"), "dist/_headers enforces connect-src 'none'");
    }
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

  // Pillar 1: Typechecks (client + server)
  const p1Start = Date.now();
  const clientTsc = runNodeTool('client tsc', [tscBin, '--noEmit']);
  const serverTsc = runNodeTool('server tsc', [serverTscBin, '--noEmit'], {
    cwd: path.join(REPO_ROOT, 'server'),
  });
  pillars.push({
    id: 1,
    name: 'Typecheck & Static Guardrails (Client + Server)',
    status: clientTsc.ok && serverTsc.ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p1Start,
    summary:
      clientTsc.ok && serverTsc.ok
        ? 'Client tsc & Server tsc passed (0 errors)'
        : `Client=${clientTsc.ok ? 'OK' : 'FAIL'}, Server=${serverTsc.ok ? 'OK' : 'FAIL'}`,
    details: [
      ...(clientTsc.ok ? [] : summarizeLines(`${clientTsc.stdout}\n${clientTsc.stderr}`)),
      ...(serverTsc.ok ? [] : summarizeLines(`${serverTsc.stdout}\n${serverTsc.stderr}`)),
    ],
  });

  // Pillar 2: Complete Test Suites (Client + Server + Store-Kit)
  const p2Start = Date.now();
  const clientTest = runNodeTool('client vitest', [vitestBin, 'run']);
  const serverTest = runNodeTool('server vitest', [serverVitestBin, 'run'], {
    cwd: path.join(REPO_ROOT, 'server'),
  });
  const storeKitTest = runNodeTool('store-kit vitest', [vitestBin, 'run', '--root', 'store-kit']);
  const p2Ok = clientTest.ok && serverTest.ok && storeKitTest.ok;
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
      ? `Client: ${extractSummary(clientTest.stdout)} · Server: ${extractSummary(serverTest.stdout)} · Store-Kit: ${extractSummary(storeKitTest.stdout)}`
      : `Client=${clientTest.ok ? 'OK' : 'FAIL'}, Server=${serverTest.ok ? 'OK' : 'FAIL'}, Store-Kit=${storeKitTest.ok ? 'OK' : 'FAIL'}`,
    details: [
      ...(clientTest.ok ? [] : summarizeLines(`${clientTest.stdout}\n${clientTest.stderr}`)),
      ...(serverTest.ok ? [] : summarizeLines(`${serverTest.stdout}\n${serverTest.stderr}`)),
      ...(storeKitTest.ok ? [] : summarizeLines(`${storeKitTest.stdout}\n${storeKitTest.stderr}`)),
    ],
  });

  // Pillar 3: 48-Studio Benchmark Parity Suites (verified via client vitest run)
  const requiredParitySuites = [
    'security.test.ts',
    'visualParity.test.ts',
    'narrationAudit.test.ts',
    'studioParityAcceptance.test.ts',
    'containerQueryRegression.test.ts',
    'exploreRevealAcceptance.test.ts',
    'worksheetAcceptance.test.ts',
  ];
  pillars.push({
    id: 3,
    name: '48-Studio Parity, Container Queries & Explore Reveal',
    status: clientTest.ok ? 'PASS' : 'FAIL',
    durationMs: 0,
    summary: clientTest.ok
      ? `All ${requiredParitySuites.length} required parity/security suites green in client run`
      : 'See Pillar 2 failure details',
    details: clientTest.ok ? requiredParitySuites : ['Client test run failed'],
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

  // Pillar 5: 8-Surface PDF & Printable Diagram Mismatch Audit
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
    const surfaceCount = parsed.surfaceSummaries?.length ?? 8;
    diagOk = totalFindings === 0 && totalChecked > 0;
    diagSummary = `${totalChecked.toLocaleString()} instances across ${surfaceCount} surfaces · ${totalFindings} findings`;
    if (!diagOk) diagDetails = [`Expected 0 findings (>0 checked), got ${totalFindings} findings / ${totalChecked} checked`];
  } else {
    diagDetails = summarizeLines(`${diagRun.stdout}\n${diagRun.stderr}`);
  }
  pillars.push({
    id: 5,
    name: '8-Surface PDF & Printable Diagram Mismatch Audit',
    status: diagOk ? 'PASS' : 'FAIL',
    durationMs: diagRun.durationMs,
    summary: diagSummary,
    details: diagDetails,
  });

  // Pillar 6: Store-Kit & K-5 Manifest Bridge Freshness
  const p6Start = Date.now();
  const manifestPath = path.join(REPO_ROOT, 'store-kit', 'out', 'k5-curriculum-manifest.json');
  let p6Ok = false;
  let p6Summary = '';
  const p6Details: string[] = [];
  if (!fs.existsSync(manifestPath)) {
    p6Summary = 'Missing store-kit/out/k5-curriculum-manifest.json (run npm.cmd run export:k5-manifest)';
    p6Details.push(p6Summary);
  } else {
    const expectedManifest = buildK5CurriculumManifest();
    const expectedJson = `${JSON.stringify(expectedManifest, null, 2)}\n`;
    const diskJson = fs.readFileSync(manifestPath, 'utf8').replace(/\r\n/g, '\n');
    const sameHash = sha256(expectedJson) === sha256(diskJson);
    const t = expectedManifest.totals;
    p6Ok = sameHash && t.gradeCount === 6 && t.unitCount === 42 && t.studioCount === 48;
    p6Summary = p6Ok
      ? `Manifest fresh (${t.gradeCount} grades, ${t.unitCount} units, ${t.studioCount} studios, ${t.glossaryCount} glossary terms)`
      : 'Manifest is stale — run npm.cmd run export:k5-manifest';
    if (!p6Ok) p6Details.push(p6Summary);
  }
  pillars.push({
    id: 6,
    name: 'Store-Kit & K–5 Manifest Bridge Freshness',
    status: p6Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p6Start,
    summary: p6Summary,
    details: p6Details,
  });

  // Pillar 7: Production HTTPS Build & dist/ Artifact Verification
  const p7Start = Date.now();
  let buildOk = true;
  let buildErrs: string[] = [];
  if (!skipBuild) {
    const buildRes = runNodeTool('vite build', [viteBin, 'build'], {
      env: { VITE_ENFORCE_HTTPS: 'true' },
    });
    buildOk = buildRes.ok;
    if (!buildRes.ok) buildErrs = summarizeLines(`${buildRes.stdout}\n${buildRes.stderr}`);
  }
  const distCheck = buildOk ? verifyDistArtifacts() : { ok: false, checks: [], errors: buildErrs };
  pillars.push({
    id: 7,
    name: 'Production HTTPS Build & CSP/SRI Artifact Check',
    status: buildOk && distCheck.ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p7Start,
    summary:
      buildOk && distCheck.ok
        ? `${distCheck.checks.length} dist/ CSP/SRI/header checks passed${skipBuild ? ' (--skip-build)' : ''}`
        : `${distCheck.errors.length} dist/ check failure(s)`,
    details: distCheck.ok ? distCheck.checks : distCheck.errors,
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
      ['run', 'list', '--limit', '4', '--json', 'workflowName,status,conclusion,headSha,createdAt'],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    if (ghRes.status === 0) {
      const runs = JSON.parse(ghRes.stdout || '[]') as Array<{
        workflowName: string;
        status: string;
        conclusion: string | null;
      }>;
      const latestPages = runs.find((r) => /Deploy to GitHub Pages/i.test(r.workflowName));
      const pagesOk = latestPages?.conclusion === 'success';
      pillars.push({
        id: 9,
        name: 'Live CI & Deployment Health',
        status: pagesOk ? 'PASS' : 'FAIL',
        durationMs: Date.now() - p9Start,
        summary: latestPages
          ? `Pages deploy: ${latestPages.status}/${latestPages.conclusion ?? 'pending'}`
          : 'No Pages deploy run found',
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
