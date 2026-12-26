import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { firefox, webkit, type Browser, type BrowserContext, type Page } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');

type BrowserName = 'firefox' | 'webkit';

interface ViewportSpec {
  label: string;
  width: number;
  height: number;
  routes: readonly string[];
}

interface CrossBrowserIssue {
  browser: BrowserName;
  route: string;
  viewport: string;
  kind: string;
  message: string;
}

interface CrossBrowserProbeResult {
  browser: BrowserName;
  name: string;
  ok: boolean;
  detail: string;
}

interface BrowserRunResult {
  browser: BrowserName;
  ok: boolean;
  durationMs: number;
  checksRun: number;
  probes: CrossBrowserProbeResult[];
  issues: CrossBrowserIssue[];
}

interface CrossBrowserReport {
  ok: boolean;
  checkedAt: string;
  durationMs: number;
  browsers: BrowserRunResult[];
}

const CHROMEBOOK_ROUTES: readonly string[] = [
  '/',
  '/grade-k',
  '/gk/unit-1/counting-10?mode=explore',
  '/grade-1',
  '/g1/unit-2/story-problems?mode=demo',
  '/grade-2',
  '/g2/unit-6/geometry-time-money?mode=guided',
  '/grade-3',
  '/g3/unit-5/fractions-number-line?mode=guided',
  '/grade-4',
  '/g4/unit-7/angles-shapes?mode=demo',
  '/grade-5',
  '/division?mode=guided',
  '/warm-up?grade=5&unit=1',
  '/exit-ticket?topic=unit-2',
  '/review-packet?grade=4',
  '/word-problems',
];

const RESPONSIVE_ROUTES: readonly string[] = [
  '/',
  '/gk/unit-1/counting-10?mode=explore',
  '/g3/unit-5/fractions-number-line?mode=guided',
  '/division?mode=guided',
  '/warm-up?grade=5&unit=1',
  '/exit-ticket?topic=unit-2',
];

const VIEWPORTS: readonly ViewportSpec[] = [
  { label: '1366x768', width: 1366, height: 768, routes: CHROMEBOOK_ROUTES },
  { label: '768x1024', width: 768, height: 1024, routes: RESPONSIVE_ROUTES },
  { label: '390x844', width: 390, height: 844, routes: RESPONSIVE_ROUTES },
];

function parseCliArgs(argv: readonly string[]): {
  browsers: BrowserName[];
  reportPath: string | null;
  json: boolean;
} {
  let browsers: BrowserName[] = ['firefox', 'webkit'];
  let reportPath: string | null = null;
  let json = false;

  for (const arg of argv) {
    if (arg.startsWith('--browsers=')) {
      const parsed = arg
        .slice('--browsers='.length)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is BrowserName => s === 'firefox' || s === 'webkit');
      if (parsed.length === 0) {
        throw new Error(`Invalid --browsers value: ${arg} (expected firefox,webkit)`);
      }
      browsers = [...new Set(parsed)];
    } else if (arg.startsWith('--report=')) {
      const val = arg.slice('--report='.length).trim();
      reportPath = val.length > 0 ? val : null;
    } else if (arg === '--json') {
      json = true;
    }
  }

  return { browsers, reportPath, json };
}

function getMimeType(filePath: string): string {
  switch (path.extname(filePath).toLowerCase()) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs':
      return 'application/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.svg':
      return 'image/svg+xml';
    case '.png':
      return 'image/png';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.txt':
      return 'text/plain; charset=utf-8';
    case '.ico':
      return 'image/x-icon';
    default:
      return 'application/octet-stream';
  }
}

function stripUpgradeInsecureRequests(html: string): string {
  return html.replace(
    /(<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*content=)(?:"([^"]*)"|'([^']*)')([^>]*>)/gi,
    (
      _m,
      prefix: string,
      dqContent: string | undefined,
      sqContent: string | undefined,
      suffix: string
    ) => {
      const quote = dqContent !== undefined ? '"' : "'";
      const content = dqContent ?? sqContent ?? '';
      const cleaned = content
        .split(';')
        .map((part) => part.trim())
        .filter((part) => part.length > 0 && !/^upgrade-insecure-requests$/i.test(part))
        .join('; ');
      return `${prefix}${quote}${cleaned}${quote}${suffix}`;
    }
  );
}

function startStaticDistServer(): Promise<{ url: string; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === '/' || relPath === '') relPath = '/index.html';
      const safeRel = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
      let absPath = path.join(DIST_DIR, safeRel);
      if (!absPath.startsWith(DIST_DIR)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
        absPath = path.join(DIST_DIR, 'index.html');
      }
      const mime = getMimeType(absPath);
      res.setHeader('Content-Type', mime);
      if (path.basename(absPath) === 'index.html') {
        const html = fs.readFileSync(absPath, 'utf8');
        res.end(stripUpgradeInsecureRequests(html));
        return;
      }
      res.end(fs.readFileSync(absPath));
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        reject(new Error('Failed to bind local dist server.'));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise<void>((resClose) => server.close(() => resClose())),
      });
    });
  });
}

async function waitForAppReady(page: Page, timeoutMs = 15000): Promise<boolean> {
  try {
    await page.waitForFunction(
      () => {
        const ws = document.getElementById('app-shell-workspace');
        if (!ws) return false;
        const text = ws.textContent || '';
        const loading = text.includes('Loading Elementary Math...');
        const hasContent = Boolean(ws.querySelector(':scope > main, :scope > section'));
        return hasContent && !loading;
      },
      undefined,
      { timeout: timeoutMs }
    );
    await page.waitForTimeout(120);
    return true;
  } catch {
    return false;
  }
}

async function attachCollectors(
  page: Page,
  localOrigin: string
): Promise<{
  consoleErrors: string[];
  pageErrors: string[];
  httpErrors: string[];
  externalRequests: string[];
  reset: () => void;
}> {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const httpErrors: string[] = [];
  const externalRequests: string[] = [];

  await page.addInitScript(() => {
    const win = window as unknown as { __emCspViolations?: string[] };
    win.__emCspViolations = [];
    document.addEventListener('securitypolicyviolation', (e: SecurityPolicyViolationEvent) => {
      win.__emCspViolations?.push(
        `${e.violatedDirective || e.effectiveDirective || 'csp'}: ${e.blockedURI || 'inline'}`
      );
    });
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });
  page.on('request', (req) => {
    const url = req.url();
    if (!url || url.startsWith('data:') || url.startsWith('blob:') || url === 'about:blank') {
      return;
    }
    try {
      const origin = new URL(url).origin;
      if (origin !== localOrigin) {
        externalRequests.push(url);
      }
    } catch {
      externalRequests.push(url);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    consoleErrors,
    pageErrors,
    httpErrors,
    externalRequests,
    reset: () => {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      httpErrors.length = 0;
      externalRequests.length = 0;
    },
  };
}

async function drainCspViolations(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const win = window as unknown as { __emCspViolations?: string[] };
    return Array.isArray(win.__emCspViolations) ? win.__emCspViolations.splice(0) : [];
  });
}

async function launchEngine(browserName: BrowserName): Promise<Browser> {
  return browserName === 'firefox'
    ? firefox.launch({ headless: true })
    : webkit.launch({ headless: true });
}

async function runForBrowser(browserName: BrowserName, baseUrl: string): Promise<BrowserRunResult> {
  const start = Date.now();
  const localOrigin = new URL(baseUrl).origin;
  const issues: CrossBrowserIssue[] = [];
  const probes: CrossBrowserProbeResult[] = [];
  let checksRun = 0;

  let browser: Browser | null = null;
  let context: BrowserContext | null = null;

  try {
    browser = await launchEngine(browserName);
    context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await context.newPage();
    const collectors = await attachCollectors(page, localOrigin);

    const pushCollectorIssues = async (route: string, viewport: string) => {
      const cspViolations = await drainCspViolations(page);
      for (const e of collectors.consoleErrors) {
        issues.push({ browser: browserName, route, viewport, kind: 'console-error', message: e });
      }
      for (const e of collectors.pageErrors) {
        issues.push({ browser: browserName, route, viewport, kind: 'page-error', message: e });
      }
      for (const e of collectors.httpErrors) {
        issues.push({ browser: browserName, route, viewport, kind: 'http-error', message: e });
      }
      for (const e of collectors.externalRequests) {
        issues.push({ browser: browserName, route, viewport, kind: 'external-request', message: e });
      }
      for (const e of cspViolations) {
        issues.push({ browser: browserName, route, viewport, kind: 'csp-violation', message: e });
      }
    };

    // Route × Viewport sweep
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of vp.routes) {
        collectors.reset();
        await page.evaluate(() => {
          const win = window as unknown as { __emCspViolations?: string[] };
          if (Array.isArray(win.__emCspViolations)) win.__emCspViolations.length = 0;
        });

        await page.goto(`${baseUrl}/#${route}`, { waitUntil: 'domcontentloaded' });
        const ready = await waitForAppReady(page, 15000);
        checksRun += 1;

        if (!ready) {
          issues.push({
            browser: browserName,
            route,
            viewport: vp.label,
            kind: 'render-timeout',
            message: `Timed out waiting for #app-shell-workspace ready`,
          });
          await pushCollectorIssues(route, vp.label);
          continue;
        }

        const domCheck = await page.evaluate(() => {
          const ws = document.getElementById('app-shell-workspace');
          const textLen = (ws?.innerText ?? '').trim().length;
          const hasErrorBoundary = Boolean(
            document.querySelector('section[role="alert"] h1')?.textContent?.includes('went wrong')
          );
          const scrollWidth = document.documentElement.scrollWidth;
          const innerWidth = window.innerWidth;
          return { textLen, hasErrorBoundary, scrollWidth, innerWidth };
        });

        if (domCheck.hasErrorBoundary) {
          issues.push({
            browser: browserName,
            route,
            viewport: vp.label,
            kind: 'error-boundary',
            message: 'React ErrorBoundary rendered ("went wrong").',
          });
        }
        if (domCheck.textLen < 20) {
          issues.push({
            browser: browserName,
            route,
            viewport: vp.label,
            kind: 'empty-workspace',
            message: `Workspace text too short (${domCheck.textLen} chars).`,
          });
        }
        if (domCheck.scrollWidth > domCheck.innerWidth + 2) {
          issues.push({
            browser: browserName,
            route,
            viewport: vp.label,
            kind: 'horizontal-overflow',
            message: `scrollWidth=${domCheck.scrollWidth}px > innerWidth=${domCheck.innerWidth}px`,
          });
        }

        await pushCollectorIssues(route, vp.label);
      }
    }

    // 5 Interactive Cross-Browser Probes @ 1366x768
    await page.setViewportSize({ width: 1366, height: 768 });

    // Probe 1: Class Display toggle
    collectors.reset();
    await page.goto(`${baseUrl}/#/`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    let p1Ok = false;
    let p1Detail = '';
    try {
      const btn = page.getByRole('button', { name: /Class Display/i }).first();
      await btn.click();
      await page.waitForTimeout(100);
      const state = await page.evaluate(() => ({
        hasClass: document.documentElement.classList.contains('class-display'),
        overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
      }));
      await btn.click();
      await page.waitForTimeout(100);
      const turnedOff = await page.evaluate(
        () => !document.documentElement.classList.contains('class-display')
      );
      p1Ok = state.hasClass && !state.overflow && turnedOff && collectors.pageErrors.length === 0;
      p1Detail = `on=${state.hasClass}, overflow=${state.overflow}, off=${turnedOff}`;
    } catch (err) {
      p1Detail = err instanceof Error ? err.message : String(err);
    }
    probes.push({ browser: browserName, name: 'Class Display toggle', ok: p1Ok, detail: p1Detail });
    if (!p1Ok) {
      issues.push({ browser: browserName, route: '/', viewport: '1366x768', kind: 'probe-fail', message: `Class Display toggle: ${p1Detail}` });
    }

    // Probe 2: Bilingual Glossary modal (createPortal)
    collectors.reset();
    let p2Ok = false;
    let p2Detail = '';
    try {
      const glossaryBtn = page.getByRole('button', { name: /Glossary|Bilingual/i }).first();
      await glossaryBtn.click();
      await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
      await page.waitForTimeout(200);
      const modalCheck = await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        const txt = dialog?.textContent ?? '';
        return { open: Boolean(dialog), textLen: txt.trim().length, hasSpanish: /Español|Glosario|División|Fracción/i.test(txt) };
      });
      await page.locator('[role="dialog"]').focus().catch(() => undefined);
      await page.keyboard.press('Escape');
      let escapeClosed = true;
      try {
        await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 1500 });
      } catch {
        escapeClosed = false;
        const closeBtn = page.getByRole('button', { name: /Close Math Vocabulary Glossary/i }).first();
        if (await closeBtn.count()) {
          await closeBtn.click();
          await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 2000 }).catch(() => undefined);
        }
      }
      const closed = await page.evaluate(() => !document.querySelector('[role="dialog"]'));
      p2Ok = modalCheck.open && modalCheck.textLen > 50 && closed && collectors.pageErrors.length === 0;
      p2Detail = `open=${modalCheck.open}, chars=${modalCheck.textLen}, spanish=${modalCheck.hasSpanish}, escapeClosed=${escapeClosed}, closed=${closed}`;
    } catch (err) {
      p2Detail = err instanceof Error ? err.message : String(err);
    }
    probes.push({ browser: browserName, name: 'Bilingual Glossary modal (createPortal)', ok: p2Ok, detail: p2Detail });
    if (!p2Ok) {
      issues.push({ browser: browserName, route: '/', viewport: '1366x768', kind: 'probe-fail', message: `Glossary modal: ${p2Detail}` });
    }

    // Probe 3: Guided Studio & Mode Switcher (#/division?mode=guided)
    collectors.reset();
    await page.goto(`${baseUrl}/#/division?mode=guided`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    let p3Ok = false;
    let p3Detail = '';
    try {
      await page.getByRole('tab', { name: /Step-Through Demo/i }).first().click();
      await page.waitForTimeout(150);
      const beforeText = await page.locator('#app-shell-workspace').innerText();
      const nextBtn = page.getByRole('button', { name: /Next/i }).first();
      const hasNext = (await nextBtn.count()) > 0;
      if (hasNext) {
        await nextBtn.click();
        await page.waitForTimeout(150);
      }
      const afterText = await page.locator('#app-shell-workspace').innerText();
      await page.getByRole('tab', { name: /Guided Builder/i }).first().click();
      await page.waitForTimeout(150);
      const backLen = (await page.locator('#app-shell-workspace').innerText()).trim().length;
      p3Ok =
        beforeText.length > 80 &&
        hasNext &&
        afterText.length > 80 &&
        backLen > 80 &&
        collectors.pageErrors.length === 0 &&
        collectors.consoleErrors.length === 0;
      p3Detail = `hasNext=${hasNext}, stepChanged=${beforeText !== afterText}, backLen=${backLen}`;
    } catch (err) {
      p3Detail = err instanceof Error ? err.message : String(err);
    }
    probes.push({ browser: browserName, name: 'Guided Studio & Mode Switcher', ok: p3Ok, detail: p3Detail });
    if (!p3Ok) {
      issues.push({ browser: browserName, route: '/division?mode=guided', viewport: '1366x768', kind: 'probe-fail', message: `Mode switcher: ${p3Detail}` });
    }

    // Probe 4: Warm-Up Grade Switch (Kindergarten) & Reveal
    collectors.reset();
    await page.goto(`${baseUrl}/#/warm-up?grade=5&unit=1`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    let p4Ok = false;
    let p4Detail = '';
    try {
      const kBtn = page.getByRole('tab', { name: /^(Kindergarten|K)$/i }).first();
      await kBtn.click();
      await page.waitForTimeout(150);
      const revealBtn = page.getByRole('button', { name: /Reveal|Show Answer/i }).first();
      await revealBtn.click();
      await page.waitForTimeout(150);
      const text = await page.locator('#app-shell-workspace').innerText();
      const hasKindergarten = /Kindergarten/i.test(text);
      const hasAnswer = /Hide Answer|Answer|Strateg/i.test(text);
      p4Ok = hasKindergarten && hasAnswer && collectors.pageErrors.length === 0 && collectors.consoleErrors.length === 0;
      p4Detail = `kindergarten=${hasKindergarten}, revealed=${hasAnswer}`;
    } catch (err) {
      p4Detail = err instanceof Error ? err.message : String(err);
    }
    probes.push({ browser: browserName, name: 'Warm-Up Grade Switch (K) & Reveal', ok: p4Ok, detail: p4Detail });
    if (!p4Ok) {
      issues.push({ browser: browserName, route: '/warm-up?grade=5&unit=1', viewport: '1366x768', kind: 'probe-fail', message: `Warm-Up probe: ${p4Detail}` });
    }

    // Probe 5: @media print layout (#/exit-ticket?topic=unit-2)
    collectors.reset();
    await page.goto(`${baseUrl}/#/exit-ticket?topic=unit-2`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    let p5Ok = false;
    let p5Detail = '';
    try {
      await page.evaluate(() => {
        const win = window as unknown as {
          __origPrint?: () => void;
          __origSetTimeout?: typeof window.setTimeout;
          __heldTimeouts?: Array<() => void>;
          __printCalled?: boolean;
        };
        win.__origPrint = window.print;
        win.__origSetTimeout = window.setTimeout;
        win.__heldTimeouts = [];
        win.__printCalled = false;
        window.print = () => {
          win.__printCalled = true;
        };
        window.setTimeout = ((fn: TimerHandler, delay?: number, ...args: unknown[]) => {
          if (typeof delay === 'number' && delay <= 1000 && typeof fn === 'function') {
            win.__heldTimeouts?.push(() => (fn as (...a: unknown[]) => void)(...args));
            return win.__heldTimeouts?.length ?? 0;
          }
          return win.__origSetTimeout!.call(window, fn, delay, ...args);
        }) as typeof window.setTimeout;
      });
      const printBtn = page.getByRole('button', { name: /Print/i }).first();
      await printBtn.click();
      await page.waitForSelector('#print-worksheet-root', { state: 'attached', timeout: 5000 });
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(200);
      const printInfo = await page.evaluate(() => {
        const el = document.getElementById('print-worksheet-root');
        const shell = document.getElementById('app-shell');
        if (!el) return { found: false, display: 'none', shellDisplay: 'unknown', svgCount: 0 };
        const style = window.getComputedStyle(el);
        const shellStyle = shell ? window.getComputedStyle(shell) : null;
        const svgs = Array.from(el.querySelectorAll('svg')).filter((s) => s.children.length > 0);
        return {
          found: true,
          display: style.display,
          shellDisplay: shellStyle?.display ?? 'none',
          svgCount: svgs.length,
        };
      });
      await page.emulateMedia({ media: 'screen' });
      await page.evaluate(() => {
        const win = window as unknown as {
          __origPrint?: () => void;
          __origSetTimeout?: typeof window.setTimeout;
          __heldTimeouts?: Array<() => void>;
        };
        if (win.__origSetTimeout) window.setTimeout = win.__origSetTimeout;
        if (win.__origPrint) window.print = win.__origPrint;
        for (const fn of win.__heldTimeouts ?? []) {
          try {
            fn();
          } catch {
            // ignore
          }
        }
        win.__heldTimeouts = [];
      });
      p5Ok =
        printInfo.found &&
        printInfo.display !== 'none' &&
        printInfo.shellDisplay === 'none' &&
        printInfo.svgCount >= 1 &&
        collectors.pageErrors.length === 0 &&
        collectors.consoleErrors.length === 0;
      p5Detail = `found=${printInfo.found}, display=${printInfo.display}, shellDisplay=${printInfo.shellDisplay}, svgs=${printInfo.svgCount}`;
    } catch (err) {
      p5Detail = err instanceof Error ? err.message : String(err);
    }
    probes.push({ browser: browserName, name: '@media print layout & SVG check', ok: p5Ok, detail: p5Detail });
    if (!p5Ok) {
      issues.push({ browser: browserName, route: '/exit-ticket?topic=unit-2', viewport: '1366x768', kind: 'probe-fail', message: `@media print: ${p5Detail}` });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    issues.push({ browser: browserName, route: '*', viewport: '*', kind: 'engine-crash', message: msg });
  } finally {
    await context?.close().catch(() => undefined);
    await browser?.close().catch(() => undefined);
  }

  return {
    browser: browserName,
    ok: issues.length === 0,
    durationMs: Date.now() - start,
    checksRun,
    probes,
    issues,
  };
}

function formatMarkdown(report: CrossBrowserReport): string {
  const lines: string[] = [
    `## Elementary Math — Cross-Browser Audit (${report.ok ? 'PASS' : 'FAIL'})`,
    '',
    `- **Checked at:** \`${report.checkedAt}\``,
    `- **Duration:** ${(report.durationMs / 1000).toFixed(1)}s`,
    '',
    '| Browser | Status | Route×VP Checks | Probes Passed | Issues | Time |',
    '| --- | :-: | ---: | ---: | ---: | ---: |',
  ];
  for (const b of report.browsers) {
    const passedProbes = b.probes.filter((p) => p.ok).length;
    lines.push(
      `| \`${b.browser}\` | **${b.ok ? 'PASS' : 'FAIL'}** | ${b.checksRun} | ${passedProbes}/${b.probes.length} | ${b.issues.length} | ${(b.durationMs / 1000).toFixed(1)}s |`
    );
  }
  lines.push('', '### Interactive Probes', '');
  for (const b of report.browsers) {
    for (const p of b.probes) {
      lines.push(`- **[\`${b.browser}\`] ${p.ok ? 'PASS' : 'FAIL'}** — ${p.name}: ${p.detail}`);
    }
  }
  const allIssues = report.browsers.flatMap((b) => b.issues);
  if (allIssues.length > 0) {
    lines.push('', `### Issues (${allIssues.length})`, '');
    for (const issue of allIssues.slice(0, 40)) {
      lines.push(
        `- **[\`${issue.browser}\` ${issue.kind}]** \`${issue.route}\` @ \`${issue.viewport}\`: ${issue.message}`
      );
    }
  }
  return `${lines.join('\n')}\n`;
}

async function main(): Promise<void> {
  const { browsers, reportPath, json } = parseCliArgs(process.argv.slice(2));
  const distIndex = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error(`dist/index.html not found at ${distIndex}. Run "npm run build" first.`);
  }

  const startedAt = Date.now();
  const server = await startStaticDistServer();
  const results: BrowserRunResult[] = [];
  try {
    for (const b of browsers) {
      results.push(await runForBrowser(b, server.url));
    }
  } finally {
    await server.close();
  }

  const report: CrossBrowserReport = {
    ok: results.every((r) => r.ok),
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    browsers: results,
  };

  if (reportPath) {
    const resolved = path.resolve(reportPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, formatMarkdown(report), 'utf8');
  }

  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `\nElementary Math — Cross-Browser Audit (${report.ok ? 'PASS' : 'FAIL'} in ${(report.durationMs / 1000).toFixed(1)}s)`
    );
    for (const b of report.browsers) {
      const passedProbes = b.probes.filter((p) => p.ok).length;
      console.log(
        `  [${b.ok ? 'PASS' : 'FAIL'}] ${b.browser}: ${b.checksRun} route×vp checks · ${passedProbes}/${b.probes.length} probes · ${b.issues.length} issue(s) (${(b.durationMs / 1000).toFixed(1)}s)`
      );
      for (const p of b.probes) {
        console.log(`    - [${p.ok ? 'PASS' : 'FAIL'}] ${p.name}: ${p.detail}`);
      }
      for (const i of b.issues.slice(0, 15)) {
        console.error(`    ! [${i.kind}] ${i.route} @ ${i.viewport}: ${i.message}`);
      }
    }
  }

  process.exit(report.ok ? 0 : 1);
}

main().catch((err) => {
  console.error('Cross-browser audit crashed:', err);
  process.exit(1);
});
