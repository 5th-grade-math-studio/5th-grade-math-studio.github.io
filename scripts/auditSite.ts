import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  discoverDomainPlugins,
  runDomainPlugins,
  type DomainPluginRunEntry,
} from '../src/audit/pluginLoader.ts';
import type { AuditCheckContext, AuditLayer } from '../src/audit/types.ts';
import {
  UNIVERSAL_CORE_SUITES,
  collectPluginRequiredSuites,
  discoverRequiredSuites,
  runUniversalCopyAudit,
  runUniversalQuestionCraftAudit,
  verifyDistArtifacts,
} from '../src/audit/universalAudits.ts';
import {
  APP_REGISTRY,
  getActiveDomains,
  getModulesByCapability,
  getModulesByDomain,
  type AppDomain,
} from '../src/data/appRegistry.ts';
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
  layer: AuditLayer;
  domain?: AppDomain;
  status: 'PASS' | 'FAIL' | 'SKIP';
  durationMs: number;
  summary: string;
  details?: string[];
}

interface SiteAuditReport {
  generatedAt: string;
  profile: 'default' | 'full' | 'live';
  ciMode: boolean;
  overallStatus: 'PASS' | 'FAIL';
  totalDurationMs: number;
  activeDomains: readonly AppDomain[];
  moduleCount: number;
  pillars: PillarResult[];
  domainPlugins: DomainPluginRunEntry[];
  runtime?: RuntimeBrowserReport;
}

const args = new Set(process.argv.slice(2));
const isCiMode = args.has('--ci') || process.env.CI === 'true';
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

function renderMarkdownReport(report: SiteAuditReport): string {
  const lines: string[] = [
    '# Elementary Math — Two-Layer Full-Site Audit',
    '',
    `- **Generated:** ${report.generatedAt}`,
    `- **Profile:** \`${report.profile}\``,
    `- **CI Mode:** \`${report.ciMode ? 'enabled' : 'disabled'}\``,
    `- **Active Domains:** ${report.activeDomains.map((d) => `\`${d}\``).join(', ')}`,
    `- **Registered Modules:** ${report.moduleCount}`,
    `- **Question Craft Report:** [\`reports/top-questions-to-polish.md\`](./top-questions-to-polish.md)`,
    `- **Overall Status:** **${report.overallStatus}**`,
    `- **Total Duration:** ${(report.totalDurationMs / 1000).toFixed(1)}s`,
    '',
    '## Pillar Summary (Layer A Universal + Layer B Domain Plugins)',
    '',
    '| # | Layer | Domain | Pillar | Status | Time | Summary |',
    '| :-: | :-- | :-- | :-- | :-: | :-: | :-- |',
    ...report.pillars.map(
      (p) =>
        `| ${p.id} | \`${p.layer}\` | ${p.domain ? `\`${p.domain}\`` : '—'} | ${p.name} | **${p.status}** | ${(p.durationMs / 1000).toFixed(1)}s | ${p.summary} |`
    ),
    '',
    '## Domain Plugins (Layer B)',
    '',
    '| Plugin | Domain | Status | Checks | Time |',
    '| :-- | :-- | :-: | :-: | :-: |',
    ...report.domainPlugins.map(
      (dp) =>
        `| ${dp.displayName} (\`${dp.id}\`) | \`${dp.domain}\` | **${dp.status}** | ${dp.checks.length} | ${(dp.durationMs / 1000).toFixed(1)}s |`
    ),
    '',
  ];

  const nonPass = report.pillars.filter((p) => p.status === 'FAIL');
  if (nonPass.length > 0) {
    lines.push('## Failed Pillars & Details', '');
    for (const p of nonPass) {
      lines.push(`### Pillar ${p.id} (${p.layer}${p.domain ? `/${p.domain}` : ''}): ${p.name}`, '');
      for (const d of p.details ?? []) {
        lines.push(`- ${d}`);
      }
      lines.push('');
    }
  }

  if (report.runtime) {
    lines.push('## Live Browser Audit (Layer A Runtime Sweep)', '');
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
  let nextPillarId = 1;
  const tscBin = path.join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  const serverTscBin = path.join(REPO_ROOT, 'server', 'node_modules', 'typescript', 'bin', 'tsc');
  const vitestBin = path.join(REPO_ROOT, 'node_modules', 'vitest', 'vitest.mjs');
  const serverVitestBin = path.join(REPO_ROOT, 'server', 'node_modules', 'vitest', 'vitest.mjs');
  const viteBin = path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js');

  const activeDomains = getActiveDomains();
  const auditCtx: AuditCheckContext = {
    repoRoot: REPO_ROOT,
    isCiMode,
    activeDomains,
    modules: APP_REGISTRY,
    getModulesByCapability,
    getModulesByDomain,
  };
  const domainPlugins = await discoverDomainPlugins();
  const pluginRequiredSuites = collectPluginRequiredSuites(domainPlugins, auditCtx);

  // Layer A, Pillar 1: Typechecks (client + server) + server standalone import guard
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
    id: nextPillarId++,
    name: 'Typecheck & Static Guardrails (Client + Server)',
    layer: 'universal',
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

  // Layer A, Pillar 2: Complete Test Suites (Client + Server + Store-Kit)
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
    id: nextPillarId++,
    name: 'Test Matrix (Client + Server + Store-Kit)',
    layer: 'universal',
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

  // Layer A, Pillar 3: Universal, Auto-Discovered & Plugin Required Suites
  const baseAndPluginSuites = [...new Set([...UNIVERSAL_CORE_SUITES, ...pluginRequiredSuites])];
  const requiredClientSuites = discoverRequiredSuites(
    REPO_ROOT,
    'src',
    baseAndPluginSuites.filter((s) => s.startsWith('src/'))
  );
  const requiredServerSuites = discoverRequiredSuites(
    REPO_ROOT,
    'server/src',
    baseAndPluginSuites.filter((s) => s.startsWith('server/src/'))
  );
  const requiredStoreKitSuites = discoverRequiredSuites(
    REPO_ROOT,
    'store-kit',
    baseAndPluginSuites.filter((s) => s.startsWith('store-kit/'))
  );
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
    id: nextPillarId++,
    name: `Universal, Auto-Discovered & Plugin Required Suites (${APP_REGISTRY.length} modules)`,
    layer: 'universal',
    status: p3Ok ? 'PASS' : 'FAIL',
    durationMs: 0,
    summary: p3Ok
      ? `All ${totalRequiredSuites}/${totalRequiredSuites} required suites verified (${requiredClientSuites.length} client · ${requiredServerSuites.length} server · ${requiredStoreKitSuites.length} store-kit)`
      : `Only ${p3VerifiedCount}/${totalRequiredSuites} required suites verified passing`,
    details: p3Details,
  });

  // Layer A, Pillar 4: Universal Copy Hygiene & Falsy-Zero Guardrails
  const universalCopy = runUniversalCopyAudit(auditCtx);
  pillars.push({
    id: nextPillarId++,
    name: universalCopy.name,
    layer: 'universal',
    status: universalCopy.status,
    durationMs: universalCopy.durationMs,
    summary: universalCopy.summary,
    details: universalCopy.details,
  });

  // Layer A, Pillar 5: Universal Question Craft & Readability Audit
  const universalQuestionCraft = await runUniversalQuestionCraftAudit(auditCtx);
  pillars.push({
    id: nextPillarId++,
    name: universalQuestionCraft.name,
    layer: 'universal',
    status: universalQuestionCraft.status,
    durationMs: universalQuestionCraft.durationMs,
    summary: universalQuestionCraft.summary,
    details: universalQuestionCraft.details,
  });

  // Layer A, Pillar 5: Production HTTPS Build & dist/ Artifact Verification (+ Cloud API origin build check)
  const p5Start = Date.now();
  let buildOk = true;
  let buildErrs: string[] = [];
  if (!skipBuild) {
    const buildRes = runNodeTool('vite build', [viteBin, 'build'], {
      env: { VITE_ENFORCE_HTTPS: 'true', VITE_API_BASE_URL: '' },
    });
    buildOk = buildRes.ok;
    if (!buildRes.ok) buildErrs = summarizeLines(`${buildRes.stdout}\n${buildRes.stderr}`);
  }
  const distCheck = buildOk ? verifyDistArtifacts(REPO_ROOT) : { ok: false, checks: [], errors: buildErrs };

  let cloudBuildCheck: { ok: boolean; checks: string[]; errors: string[] } = {
    ok: true,
    checks: [],
    errors: [],
  };
  if (!skipBuild) {
    const tmpCloudDir = fs.mkdtempSync(path.join(os.tmpdir(), 'emath-cloud-dist-'));
    try {
      const expectedApiOrigin = 'https://api.elementarymath.org';
      const cloudRes = runNodeTool(
        'vite cloud build',
        [viteBin, 'build', '--outDir', tmpCloudDir, '--emptyOutDir'],
        {
          env: {
            VITE_ENFORCE_HTTPS: 'true',
            VITE_API_BASE_URL: expectedApiOrigin,
          },
        }
      );
      if (!cloudRes.ok) {
        cloudBuildCheck = {
          ok: false,
          checks: [],
          errors: [
            `FAIL: Cloud build failed: ${summarizeLines(`${cloudRes.stdout}\n${cloudRes.stderr}`).join(' | ')}`,
          ],
        };
      } else {
        cloudBuildCheck = verifyDistArtifacts(REPO_ROOT, {
          distDir: tmpCloudDir,
          labelPrefix: 'cloud-dist',
          expectedApiOrigin,
          enforceHttps: true,
        });
      }
    } finally {
      fs.rmSync(tmpCloudDir, { recursive: true, force: true });
    }
  }

  const p5Ok = buildOk && distCheck.ok && cloudBuildCheck.ok;
  const allP5Checks = [...distCheck.checks, ...cloudBuildCheck.checks];
  const allP5Errors = [...distCheck.errors, ...cloudBuildCheck.errors];
  pillars.push({
    id: nextPillarId++,
    name: 'Production HTTPS Build & CSP/SRI Artifact Check',
    layer: 'universal',
    status: p5Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - p5Start,
    summary: p5Ok
      ? `${allP5Checks.length} dist/ & cloud CSP/SRI/header checks passed${skipBuild ? ' (--skip-build)' : ''}`
      : `${allP5Errors.length} dist/ or cloud check failure(s)`,
    details: p5Ok ? allP5Checks : allP5Errors,
  });

  // Layer B: Auto-Discovered Domain Plugins
  const pluginExecution = await runDomainPlugins(domainPlugins, auditCtx);
  for (const outcome of pluginExecution.outcomes) {
    pillars.push({
      id: nextPillarId++,
      name: `[${outcome.domain ?? 'domain'}] ${outcome.name}`,
      layer: 'domain',
      domain: outcome.domain,
      status: outcome.status,
      durationMs: outcome.durationMs,
      summary: outcome.summary,
      details: outcome.details,
    });
  }

  // Layer A Optional: Headless Edge CDP Live Browser Sweep (--full)
  let runtimeReport: RuntimeBrowserReport | undefined;
  if (wantFull) {
    try {
      runtimeReport = await runRuntimeBrowserAudit();
      pillars.push({
        id: nextPillarId++,
        name: 'Headless Edge CDP Live Browser & Interactive Sweep',
        layer: 'universal',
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
        id: nextPillarId++,
        name: 'Headless Edge CDP Live Browser & Interactive Sweep',
        layer: 'universal',
        status: 'FAIL',
        durationMs: 0,
        summary: `Browser sweep failed to run: ${msg}`,
        details: [msg],
      });
    }
  } else {
    pillars.push({
      id: nextPillarId++,
      name: 'Headless Edge CDP Live Browser & Interactive Sweep',
      layer: 'universal',
      status: 'SKIP',
      durationMs: 0,
      summary: 'Skipped (pass --full to run live browser sweep)',
    });
  }

  // Layer A Optional: Live Deployment & CI Health (--live)
  if (wantLive) {
    const pLiveStart = Date.now();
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
        id: nextPillarId++,
        name: 'Live CI & Deployment Health',
        layer: 'universal',
        status: pagesOk && cloudRunOk ? 'PASS' : 'FAIL',
        durationMs: Date.now() - pLiveStart,
        summary: `Pages: ${latestPages ? `${latestPages.status}/${latestPages.conclusion ?? 'pending'}` : 'missing'} · Cloud Run: ${latestCloudRun ? `${latestCloudRun.status}/${latestCloudRun.conclusion ?? 'pending'}` : 'none'}`,
        details: runs.map((r) => `${r.workflowName}: ${r.status}/${r.conclusion ?? 'pending'}`),
      });
    } else {
      pillars.push({
        id: nextPillarId++,
        name: 'Live CI & Deployment Health',
        layer: 'universal',
        status: 'SKIP',
        durationMs: Date.now() - pLiveStart,
        summary: 'gh unavailable or blocked in sandbox — run outside sandbox for live CI check',
      });
    }
  } else {
    pillars.push({
      id: nextPillarId++,
      name: 'Live CI & Deployment Health',
      layer: 'universal',
      status: 'SKIP',
      durationMs: 0,
      summary: 'Skipped (pass --live to check GitHub Actions deploys)',
    });
  }

  const overallStatus: 'PASS' | 'FAIL' =
    pillars.some((p) => p.status === 'FAIL') || !pluginExecution.overallOk ? 'FAIL' : 'PASS';
  const report: SiteAuditReport = {
    generatedAt: new Date().toISOString(),
    profile: wantLive ? 'live' : wantFull ? 'full' : 'default',
    ciMode: isCiMode,
    overallStatus,
    totalDurationMs: Date.now() - totalStart,
    activeDomains,
    moduleCount: APP_REGISTRY.length,
    pillars,
    domainPlugins: pluginExecution.plugins,
    runtime: runtimeReport,
  };

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.writeFileSync(REPORT_JSON_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(REPORT_MD_PATH, renderMarkdownReport(report), 'utf8');

  if (jsonOnly) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `\nTwo-Layer Full-Site Audit (${report.profile}${report.ciMode ? ', ci' : ''}): ${report.overallStatus} in ${(report.totalDurationMs / 1000).toFixed(1)}s`
    );
    for (const p of report.pillars) {
      console.log(
        `  [${p.status}] P${p.id} (${p.layer}${p.domain ? `/${p.domain}` : ''}) ${p.name} — ${p.summary}`
      );
      if (p.status === 'FAIL' && p.details && p.details.length > 0) {
        for (const d of p.details.slice(0, 40)) {
          console.log(`    - ${d}`);
        }
        if (p.details.length > 40) {
          console.log(`    - ... (${p.details.length - 40} more lines in report)`);
        }
      }
    }
    console.log(`Report saved: ${path.relative(REPO_ROOT, REPORT_MD_PATH).replaceAll('\\', '/')}`);
    console.log('Question Craft report: reports/top-questions-to-polish.md');
  }

  process.exit(overallStatus === 'PASS' ? 0 : 1);
}

main().catch((err) => {
  console.error('Site audit failed unexpectedly:', err);
  process.exit(1);
});
