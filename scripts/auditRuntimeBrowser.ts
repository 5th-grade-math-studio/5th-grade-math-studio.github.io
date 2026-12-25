import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRADE_LIST } from '../src/data/curriculum.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SCREENSHOTS_DIR = path.join(REPO_ROOT, 'reports', 'audit-screenshots');

export interface RuntimeIssue {
  severity: 'P0' | 'P1' | 'P2';
  kind: 'console-error' | 'page-error' | 'external-request' | 'overflow' | 'header-clip' | 'probe-fail';
  route: string;
  viewport: string;
  message: string;
  screenshot?: string;
}

export interface ProbeResult {
  name: string;
  ok: boolean;
  detail: string;
  screenshot?: string;
}

export interface RuntimeBrowserReport {
  ok: boolean;
  durationMs: number;
  routesCount: number;
  checksRun: number;
  issues: RuntimeIssue[];
  probes: ProbeResult[];
  screenshots: string[];
}

function findEdgeExecutable(): string {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Microsoft Edge executable not found on this machine.');
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        reject(new Error('Failed to allocate ephemeral port.'));
        return;
      }
      const { port } = addr;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on('error', reject);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHttpOk(url: string, timeoutMs = 20000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

interface CdpPending {
  resolve: (value: Record<string, unknown>) => void;
  reject: (err: Error) => void;
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, CdpPending>();
  private listeners = new Map<string, Array<(params: Record<string, unknown>) => void>>();

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener('message', (event) => {
      const raw = typeof event.data === 'string' ? event.data : String(event.data);
      const msg = JSON.parse(raw) as {
        id?: number;
        result?: Record<string, unknown>;
        error?: { message?: string };
        method?: string;
        params?: Record<string, unknown>;
      };
      if (typeof msg.id === 'number') {
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message ?? 'CDP error'));
        else entry.resolve(msg.result ?? {});
      } else if (msg.method) {
        const list = this.listeners.get(msg.method);
        if (list) {
          for (const cb of list) cb(msg.params ?? {});
        }
      }
    });
  }

  static connect(wsUrl: string): Promise<CdpClient> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('CDP WebSocket connection timed out.'));
      }, 10000);
      ws.addEventListener('open', () => {
        clearTimeout(timeout);
        resolve(new CdpClient(ws));
      });
      ws.addEventListener('error', () => {
        clearTimeout(timeout);
        reject(new Error('CDP WebSocket failed to connect.'));
      });
    });
  }

  on(method: string, cb: (params: Record<string, unknown>) => void): void {
    const list = this.listeners.get(method) ?? [];
    list.push(cb);
    this.listeners.set(method, list);
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, 20000);
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval<T>(expression: string): Promise<T> {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    const ex = res.exceptionDetails as { text?: string } | undefined;
    if (ex) {
      throw new Error(`Page eval error: ${ex.text ?? 'unknown'}`);
    }
    const result = res.result as { value?: T } | undefined;
    return result?.value as T;
  }

  async capturePng(filename: string): Promise<string> {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const data = String(res.data ?? '');
    const fullPath = path.join(SCREENSHOTS_DIR, filename);
    fs.writeFileSync(fullPath, Buffer.from(data, 'base64'));
    return path.relative(REPO_ROOT, fullPath).replaceAll('\\', '/');
  }

  close(): void {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function collectAllRoutes(): {
  allRoutes: string[];
  tabletRoutes: string[];
} {
  const toolRoutes = ['/exit-ticket', '/review-packet', '/word-problems', '/warm-up'];
  const hubRoutes = GRADE_LIST.map((g) => g.hubPath);
  const studioRoutes = GRADE_LIST.flatMap((g) => g.units.flatMap((u) => u.studios.map((s) => s.path)));
  const uniqueAll = Array.from(new Set(['/', ...hubRoutes, ...toolRoutes, ...studioRoutes]));
  const tabletReps = [
    '/',
    ...hubRoutes,
    ...toolRoutes,
    '/gk/unit-1/counting-10',
    '/g1/unit-4/numbers-to-99',
    '/g2/unit-6/geometry-time-money',
    '/g3/unit-1/equal-groups',
    '/g4/unit-1/factors-multiples',
    '/division',
  ].filter((r) => uniqueAll.includes(r));

  return {
    allRoutes: uniqueAll,
    tabletRoutes: Array.from(new Set(tabletReps)),
  };
}

function slugForRoute(route: string): string {
  if (route === '/') return 'launch';
  return route.replace(/^\/+/, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function killTree(proc: ChildProcess | null): void {
  if (!proc || proc.killed || proc.exitCode !== null) return;
  try {
    proc.kill('SIGTERM');
  } catch {
    // ignore
  }
}

export async function runRuntimeBrowserAudit(): Promise<RuntimeBrowserReport> {
  const startedAt = Date.now();
  const edgePath = findEdgeExecutable();
  const { allRoutes, tabletRoutes } = collectAllRoutes();
  const viteBin = path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite CLI not found at ${viteBin}`);
  }

  // Wipe stale screenshots from previous audit runs
  if (fs.existsSync(SCREENSHOTS_DIR)) {
    fs.rmSync(SCREENSHOTS_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

  const devPort = await getFreePort();
  const cdpPort = await getFreePort();
  const baseUrl = `http://127.0.0.1:${devPort}`;
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'em-audit-edge-'));

  let viteProc: ChildProcess | null = null;
  let edgeProc: ChildProcess | null = null;
  let cdp: CdpClient | null = null;

  const issues: RuntimeIssue[] = [];
  const probes: ProbeResult[] = [];
  const screenshots: string[] = [];
  let checksRun = 0;

  let activeRoute = '/';
  let activeViewport = 'init';
  let consoleErrors: string[] = [];
  let pageErrors: string[] = [];
  let externalRequests: string[] = [];

  try {
    // Non-HTTPS local Vite server so upgrade-insecure-requests never blocks localhost assets
    viteProc = spawn(
      process.execPath,
      [viteBin, '--host', '127.0.0.1', '--port', String(devPort), '--strictPort'],
      {
        cwd: REPO_ROOT,
        stdio: 'ignore',
        env: { ...process.env, VITE_ENFORCE_HTTPS: 'false' },
      }
    );
    await waitForHttpOk(`${baseUrl}/`, 25000);

    edgeProc = spawn(
      edgePath,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${tmpProfile}`,
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    const targetsUrl = `http://127.0.0.1:${cdpPort}/json/list`;
    await waitForHttpOk(targetsUrl, 15000);
    const targets = (await (await fetch(targetsUrl)).json()) as Array<{
      type: string;
      webSocketDebuggerUrl?: string;
    }>;
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find CDP page WebSocket target in headless Edge.');
    }

    cdp = await CdpClient.connect(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params.type === 'error') {
        const args = Array.isArray(params.args) ? params.args : [];
        const text = args
          .map((a) => {
            const obj = a as { value?: unknown; description?: string };
            return typeof obj.value === 'string' ? obj.value : obj.description ?? '';
          })
          .join(' ')
          .trim();
        consoleErrors.push(text || 'console.error');
      }
    });

    cdp.on('Runtime.exceptionThrown', (params) => {
      const details = params.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined;
      pageErrors.push(details?.exception?.description ?? details?.text ?? 'Uncaught exception');
    });

    cdp.on('Network.requestWillBeSent', (params) => {
      const req = params.request as { url?: string } | undefined;
      const url = req?.url ?? '';
      if (!url) return;
      if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:') || url === 'about:blank') {
        return;
      }
      externalRequests.push(url);
    });

    const resetCollectors = (route: string, viewport: string) => {
      activeRoute = route;
      activeViewport = viewport;
      consoleErrors = [];
      pageErrors = [];
      externalRequests = [];
    };

    const setViewport = async (width: number, height: number, mobile: boolean) => {
      await cdp!.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile,
      });
    };

    const waitForRouteReady = async () => {
      for (let i = 0; i < 40; i++) {
        const ready = await cdp!.eval<boolean>(`
          (() => {
            const text = document.body?.innerText || '';
            const loading = text.includes('Loading Elementary Math...');
            const hasMain = Boolean(document.querySelector('main, header'));
            return hasMain && !loading;
          })()
        `);
        if (ready) break;
        await sleep(150);
      }
      await sleep(120);
    };

    const navigateHash = async (route: string) => {
      const targetHash = route === '/' ? '#/' : `#${route}`;
      await cdp!.eval(`window.location.hash = ${JSON.stringify(targetHash)};`);
      await waitForRouteReady();
    };

    const auditCurrentDom = async (saveFailurePng: boolean) => {
      checksRun += 1;
      const metrics = await cdp!.eval<{
        scrollWidth: number;
        innerWidth: number;
        clippedHeaders: string[];
      }>(`
        (() => {
          const clipped = [];
          const nodes = document.querySelectorAll('header h1, header p');
          for (const el of nodes) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) {
              clipped.push((el.textContent || '').trim().slice(0, 60));
            }
          }
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            clippedHeaders: clipped,
          };
        })()
      `);

      let shotPath: string | undefined;
      const captureOnce = async () => {
        if (!saveFailurePng) return undefined;
        if (shotPath) return shotPath;
        shotPath = await cdp!.capturePng(
          `fail_${slugForRoute(activeRoute)}_${activeViewport}.png`
        );
        screenshots.push(shotPath);
        return shotPath;
      };

      if (consoleErrors.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P0',
          kind: 'console-error',
          route: activeRoute,
          viewport: activeViewport,
          message: consoleErrors.slice(0, 2).join(' | '),
          screenshot: s,
        });
      }
      if (pageErrors.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P0',
          kind: 'page-error',
          route: activeRoute,
          viewport: activeViewport,
          message: pageErrors.slice(0, 2).join(' | '),
          screenshot: s,
        });
      }
      if (externalRequests.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P0',
          kind: 'external-request',
          route: activeRoute,
          viewport: activeViewport,
          message: externalRequests.slice(0, 3).join(', '),
          screenshot: s,
        });
      }
      if (metrics.scrollWidth > metrics.innerWidth + 1) {
        const s = await captureOnce();
        issues.push({
          severity: 'P1',
          kind: 'overflow',
          route: activeRoute,
          viewport: activeViewport,
          message: `Horizontal overflow: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
          screenshot: s,
        });
      }
      if (metrics.clippedHeaders.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P2',
          kind: 'header-clip',
          route: activeRoute,
          viewport: activeViewport,
          message: `Header clipping detected: ${metrics.clippedHeaders.join('; ')}`,
          screenshot: s,
        });
      }
    };

    // Initial load at Desktop 1440x900
    await setViewport(1440, 900, false);
    await cdp.send('Page.navigate', { url: `${baseUrl}/#/` });
    await waitForRouteReady();

    // Sweep 1: All routes at 1440x900
    for (const route of allRoutes) {
      resetCollectors(route, '1440x900');
      await navigateHash(route);
      await auditCurrentDom(true);
      if (route === '/' || route === '/grade-k') {
        const shot = await cdp.capturePng(`spot_${slugForRoute(route)}_1440x900.png`);
        screenshots.push(shot);
      }
    }

    // Sweep 2: Representative hubs, tools, and studios at 1024x768
    await setViewport(1024, 768, false);
    for (const route of tabletRoutes) {
      resetCollectors(route, '1024x768');
      await navigateHash(route);
      await auditCurrentDom(true);
    }

    // Sweep 3: All routes at Mobile 390x844
    await setViewport(390, 844, true);
    for (const route of allRoutes) {
      resetCollectors(route, '390x844');
      await navigateHash(route);
      await auditCurrentDom(true);
      if (route === '/') {
        const shot = await cdp.capturePng('spot_launch_390x844.png');
        screenshots.push(shot);
      }
    }

    // Interactive Probes at 1280x800
    await setViewport(1280, 800, false);

    // Probe 1: 4-mode switching on Box Division & G1 Unit 4
    const probeStudios = ['/g1/unit-4/numbers-to-99', '/division'];
    for (const studioRoute of probeStudios) {
      resetCollectors(studioRoute, '1280x800');
      await navigateHash(studioRoute);
      const switched = await cdp.eval<string[]>(`
        (() => {
          const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
          const clicked = [];
          for (const t of tabs) {
            const label = (t.textContent || '').trim();
            if (/Explore|Sandbox|Demo|Guided|Sprint/i.test(label)) {
              t.click();
              clicked.push(label);
            }
          }
          return clicked;
        })()
      `);
      await sleep(200);
      await auditCurrentDom(true);
      const ok = switched.length >= 4 && consoleErrors.length === 0 && pageErrors.length === 0;
      let shot: string | undefined;
      if (studioRoute === '/g1/unit-4/numbers-to-99') {
        await cdp.eval(`window.location.hash = '#/g1/unit-4/numbers-to-99?mode=demo&tab=chart-120&c=59';`);
        await waitForRouteReady();
        shot = await cdp.capturePng('spot_g1_unit4_chart120_1280x800.png');
        screenshots.push(shot);
      }
      probes.push({
        name: `4-mode switching (${studioRoute})`,
        ok,
        detail: `Clicked ${switched.length} tabs: ${switched.join(', ')}`,
        screenshot: shot,
      });
      if (!ok) {
        issues.push({
          severity: 'P1',
          kind: 'probe-fail',
          route: studioRoute,
          viewport: '1280x800',
          message: `4-mode switch probe failed (${switched.length} tabs clicked).`,
          screenshot: shot,
        });
      }
    }

    // Probe 2: Scratch Pad side-docking & Focus Mode at 1280x800
    resetCollectors('/division', '1280x800');
    await navigateHash('/division');
    const scratchOpened = await cdp.eval<boolean>(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => /Scratch Pad/i.test(b.getAttribute('aria-label') || '') || /Scratch Pad/i.test(b.textContent || '')
        );
        if (!btn) return false;
        btn.click();
        return true;
      })()
    `);
    await sleep(250);
    const scratchOverflow = await cdp.eval<{ sw: number; iw: number }>(
      `({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`
    );
    const scratchShot = await cdp.capturePng('spot_division_scratchpad_1280x800.png');
    screenshots.push(scratchShot);
    const scratchOk = scratchOpened && scratchOverflow.sw <= scratchOverflow.iw + 1;
    probes.push({
      name: 'Scratch Pad side-docking (1280x800)',
      ok: scratchOk,
      detail: `opened=${scratchOpened}, scrollWidth=${scratchOverflow.sw}, innerWidth=${scratchOverflow.iw}`,
      screenshot: scratchShot,
    });
    if (!scratchOk) {
      issues.push({
        severity: 'P1',
        kind: 'probe-fail',
        route: '/division',
        viewport: '1280x800',
        message: `Scratch Pad probe failed (opened=${scratchOpened}, ${scratchOverflow.sw} > ${scratchOverflow.iw})`,
        screenshot: scratchShot,
      });
    }
    // Close Scratch Pad cleanly
    await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => /Scratch Pad/i.test(b.getAttribute('aria-label') || '') || /Scratch Pad/i.test(b.textContent || '')
        );
        if (btn && btn.getAttribute('aria-pressed') === 'true') btn.click();
      })()
    `);
    await sleep(150);

    // Probe 3: Class Display scaling at 1024x768
    await setViewport(1024, 768, false);
    resetCollectors('/division', '1024x768');
    await navigateHash('/division');
    const cdClicked = await cdp.eval<boolean>(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => /Class Display/i.test(b.getAttribute('aria-label') || '') || /Class Display/i.test(b.textContent || '')
        );
        if (!btn) return false;
        btn.click();
        return true;
      })()
    `);
    await sleep(150);
    const cdMetrics = await cdp.eval<{ toggled: boolean; rootPx: number; sw: number; iw: number }>(`
      (() => {
        const rootPx = parseFloat(window.getComputedStyle(document.documentElement).fontSize);
        return {
          toggled: document.documentElement.classList.contains('class-display'),
          rootPx,
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        };
      })()
    `);
    await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => /Class Display/i.test(b.getAttribute('aria-label') || '') || /Class Display/i.test(b.textContent || '')
        );
        if (btn && document.documentElement.classList.contains('class-display')) btn.click();
      })()
    `);
    await sleep(100);
    const cdOk = cdClicked && cdMetrics.toggled && cdMetrics.rootPx >= 19 && cdMetrics.sw <= cdMetrics.iw + 1;
    probes.push({
      name: 'Class Display scaling (1024x768)',
      ok: cdOk,
      detail: `toggled=${cdMetrics.toggled}, rootFontSize=${cdMetrics.rootPx}px, scrollWidth=${cdMetrics.sw}/${cdMetrics.iw}`,
    });
    if (!cdOk) {
      issues.push({
        severity: 'P1',
        kind: 'probe-fail',
        route: '/division',
        viewport: '1024x768',
        message: `Class Display probe failed: ${JSON.stringify(cdMetrics)}`,
      });
    }

    // Probe 4: Word Problem Studio render & screenshot
    await setViewport(1280, 800, false);
    resetCollectors('/word-problems', '1280x800');
    await navigateHash('/word-problems');
    await sleep(250);
    await auditCurrentDom(true);
    const wpShot = await cdp.capturePng('spot_word_problems_1280x800.png');
    screenshots.push(wpShot);
    probes.push({
      name: 'Word Problem Studio render (1280x800)',
      ok: consoleErrors.length === 0 && pageErrors.length === 0,
      detail: `consoleErrors=${consoleErrors.length}, pageErrors=${pageErrors.length}`,
      screenshot: wpShot,
    });
  } finally {
    if (cdp) cdp.close();
    killTree(edgeProc);
    killTree(viteProc);
    try {
      await sleep(300);
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup lock
    }
  }

  return {
    ok: issues.filter((i) => i.severity === 'P0' || i.severity === 'P1').length === 0,
    durationMs: Date.now() - startedAt,
    routesCount: allRoutes.length,
    checksRun,
    issues,
    probes,
    screenshots,
  };
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  runRuntimeBrowserAudit()
    .then((report) => {
      console.log(
        `Runtime Browser Audit: ${report.ok ? 'PASS' : 'FAIL'} (${report.routesCount} routes, ${report.checksRun} DOM checks, ${report.probes.length} probes, ${report.issues.length} issues, ${(report.durationMs / 1000).toFixed(1)}s)`
      );
      if (report.issues.length > 0) {
        for (const issue of report.issues) {
          console.log(`  [${issue.severity}] ${issue.kind} ${issue.route} @ ${issue.viewport}: ${issue.message}`);
        }
      }
      process.exit(report.ok ? 0 : 1);
    })
    .catch((err) => {
      console.error('Runtime Browser Audit crashed:', err);
      process.exit(1);
    });
}
