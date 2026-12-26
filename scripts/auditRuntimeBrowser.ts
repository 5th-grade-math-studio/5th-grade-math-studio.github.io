import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_REGISTRY,
  SUBJECT_REGISTRY,
  getModulesByCapability,
} from '../src/data/appRegistry.ts';
import { GRADE_LIST, formatGradeParam } from '../src/data/curriculum.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketInputKind } from '../src/math/exitTicket.ts';
import { buildHeadlessBrowserArgs, findBrowserExecutable } from './browserDiscovery.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const SERVER_DIR = path.join(REPO_ROOT, 'server');
const SCREENSHOTS_DIR = path.join(REPO_ROOT, 'reports', 'audit-screenshots');
const AXE_MIN_PATH = path.join(REPO_ROOT, 'node_modules', 'axe-core', 'axe.min.js');

export interface RuntimeIssue {
  severity: 'P0' | 'P1' | 'P2';
  kind:
    | 'console-error'
    | 'page-error'
    | 'external-request'
    | 'csp-violation'
    | 'error-boundary'
    | 'overflow'
    | 'header-clip'
    | 'tap-target'
    | 'svg-text-clip'
    | 'probe-fail'
    | 'a11y-violation'
    | 'focus-order'
    | 'print-page-count'
    | 'perf-budget'
    | 'memory-leak';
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

const STUDIO_SECONDARY_TABS: Record<string, readonly string[]> = {
  '/gk/unit-1/counting-10': ['subitize-5-10'],
  '/gk/unit-2/compare-numbers': ['compare-numerals'],
  '/gk/unit-3/flat-shapes': ['position-puzzles'],
  '/gk/unit-4/add-sub-stories': ['sub-stories'],
  '/gk/unit-5/make-10': ['fluency-5'],
  '/gk/unit-6/teen-numbers': ['count-to-20'],
  '/gk/unit-7/solid-shapes-measure': ['compare-sort'],
  '/g1/unit-1/add-sub-data': ['data-charts'],
  '/g1/unit-2/story-problems': ['equal-balance'],
  '/g1/unit-3/within-20': ['take-from-20'],
  '/g1/unit-4/numbers-to-99': ['chart-120'],
  '/g1/unit-5/adding-within-100': ['make-new-ten'],
  '/g1/unit-6/length-measurement': ['unit-cubes'],
  '/g1/unit-7/geometry-time': ['telling-time'],
  '/g2/unit-1/add-sub-data': ['graphs'],
  '/g2/unit-2/add-sub-100': ['stories'],
  '/g2/unit-3/measuring-length': ['compare', 'line-plot'],
  '/g2/unit-4/number-line-ops': ['sub-jumps', 'missing-jump'],
  '/g2/unit-5/numbers-to-1000': ['skip-count', 'compare'],
  '/g2/unit-6/geometry-time-money': ['money', 'shapes-shares'],
  '/g2/unit-7/add-sub-1000-arrays': ['odd-even', 'arrays'],
  '/g3/unit-2/area-multiplication': ['distributive', 'composite'],
  '/g3/unit-3/add-sub-1000': ['addition', 'subtraction'],
  '/g3/unit-4/multiplication-division': ['share-group', 'unknown-factor'],
  '/g3/unit-5/fractions-number-line': ['equivalence', 'compare'],
  '/g3/unit-6/measurement-time': ['ruler-plot', 'volume-mass'],
  '/g3/unit-7/shapes-perimeter': ['perimeter', 'area-perim'],
  '/g4/unit-1/factors-multiples': ['prime', 'multiples'],
  '/g4/unit-2/fraction-equivalence': ['benchmarks', 'compare'],
  '/g4/unit-3/fraction-operations': ['mixed', 'whole-times'],
  '/g4/unit-4/place-value-decimals': ['round-whole', 'decimals'],
  '/g4/unit-5/comparison-measurement': ['metric', 'customary'],
  '/g4/unit-6/multi-digit-ops': ['multiply-2d', 'divide-1d'],
  '/g4/unit-7/angles-shapes': ['angle-sums', 'shapes-symmetry'],
  '/unit-1/volume': ['composite'],
  '/unit-2/fractions-division': ['whole-frac'],
  '/unit-3/fraction-ops': ['scaling', 'unit-div'],
  '/decimals/place-value': ['compare', 'round'],
  '/decimals/multiply': ['area'],
  '/unit-6/powers-of-10': ['metric'],
  '/unit-7/coordinate-plane': ['shapes', 'patterns'],
};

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
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function newestMtimeMs(targetPath: string): number {
  if (!fs.existsSync(targetPath)) return 0;
  const stat = fs.statSync(targetPath);
  if (!stat.isDirectory()) return stat.mtimeMs;
  let max = stat.mtimeMs;
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const child = newestMtimeMs(path.join(targetPath, entry.name));
    if (child > max) max = child;
  }
  return max;
}

function runProcess(
  command: string,
  args: string[],
  opts: { cwd: string; env?: Record<string, string | undefined> }
): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const proc = spawn(command, args, {
      cwd: opts.cwd,
      env: { ...process.env, ...opts.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    proc.stdout?.on('data', (d) => {
      stdout += String(d);
    });
    proc.stderr?.on('data', (d) => {
      stderr += String(d);
    });
    proc.on('close', (code) => {
      resolve({ ok: code === 0, stdout, stderr });
    });
    proc.on('error', (err) => {
      resolve({ ok: false, stdout, stderr: `${stderr}\n${err.message}` });
    });
  });
}

async function ensureFreshProductionDist(viteBin: string): Promise<void> {
  const distIndex = path.join(DIST_DIR, 'index.html');
  const distMtime = fs.existsSync(distIndex) ? fs.statSync(distIndex).mtimeMs : 0;
  const sourceMtime = Math.max(
    newestMtimeMs(path.join(REPO_ROOT, 'src')),
    newestMtimeMs(path.join(REPO_ROOT, 'public')),
    newestMtimeMs(path.join(REPO_ROOT, 'index.html')),
    newestMtimeMs(path.join(REPO_ROOT, 'vite.config.ts'))
  );
  if (distMtime > 0 && distMtime >= sourceMtime) {
    return;
  }
  const res = await runProcess(process.execPath, [viteBin, 'build'], {
    cwd: REPO_ROOT,
    env: { VITE_ENFORCE_HTTPS: 'true' },
  });
  if (!res.ok) {
    throw new Error(`Failed to build production dist/: ${res.stderr || res.stdout}`);
  }
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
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

interface StaticServerHandle {
  url: string;
  close: () => Promise<void>;
}

function startStaticDistServer(distDir: string): Promise<StaticServerHandle> {
  return new Promise((resolve, reject) => {
    const resolvedRoot = path.resolve(distDir);
    const server = http.createServer((req, res) => {
      const rawUrl = (req.url ?? '/').split('?')[0];
      let pathname = '/';
      try {
        pathname = decodeURIComponent(rawUrl);
      } catch {
        res.statusCode = 400;
        res.end('Bad Request');
        return;
      }
      if (pathname === '/') pathname = '/index.html';

      const targetPath = path.resolve(resolvedRoot, pathname.replace(/^\/+/, ''));
      if (!targetPath.startsWith(resolvedRoot)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
        if (path.basename(targetPath).toLowerCase() === 'index.html') {
          const rawHtml = fs.readFileSync(targetPath, 'utf8');
          const servedHtml = stripUpgradeInsecureRequests(rawHtml);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(servedHtml);
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', getMimeType(targetPath));
        if (pathname.startsWith('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
        res.end(fs.readFileSync(targetPath));
        return;
      }

      const fallback404 = path.join(resolvedRoot, '404.html');
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      if (fs.existsSync(fallback404)) {
        res.end(fs.readFileSync(fallback404, 'utf8'));
      } else {
        res.end('<!doctype html><html><body><h1>Page Not Found</h1></body></html>');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind static server port.'));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise<void>((resClose) => {
            server.closeAllConnections?.();
            server.close(() => resClose());
          }),
      });
    });
  });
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
    ws.addEventListener('close', () => {
      for (const [id, entry] of this.pending.entries()) {
        this.pending.delete(id);
        entry.reject(new Error('CDP WebSocket closed unexpectedly.'));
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
      }, 45000);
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
    const ex = res.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined;
    if (ex) {
      throw new Error(`Page eval error: ${ex.exception?.description ?? ex.text ?? 'unknown'}`);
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
  studioRoutes: string[];
  hubRoutes: string[];
  toolRoutes: string[];
  breakpointReps: string[];
} {
  const toolRoutes = APP_REGISTRY.filter((m) => m.kind === 'tool').map((m) => m.path);
  const hubRoutes = Array.from(
    new Set([
      ...GRADE_LIST.map((g) => g.hubPath),
      ...APP_REGISTRY.filter((m) => m.kind === 'subject-hub').map((m) => m.path),
      ...Object.values(SUBJECT_REGISTRY)
        .filter((s) => Boolean(s && s.enabled && s.basePath && s.basePath !== '/'))
        .map((s) => s!.basePath),
    ])
  );
  const studioRoutes = getModulesByCapability('has4Modes').map((m) => m.path);
  const registeredPaths = APP_REGISTRY.map((m) => m.path);
  const uniqueAll = Array.from(new Set(['/', ...hubRoutes, ...toolRoutes, ...registeredPaths]));
  const breakpointReps = Array.from(
    new Set(
      [
        '/',
        ...hubRoutes,
        ...toolRoutes,
        '/gk/unit-1/counting-10',
        '/gk/unit-6/teen-numbers',
        '/g1/unit-4/numbers-to-99',
        '/g2/unit-7/add-sub-1000-arrays',
        '/g3/unit-6/measurement-time',
        '/g4/unit-6/multi-digit-ops',
        '/unit-2/fractions-division',
        '/division',
        '/decimals/place-value',
      ].filter((r) => uniqueAll.includes(r))
    )
  );

  return {
    allRoutes: uniqueAll,
    studioRoutes,
    hubRoutes,
    toolRoutes,
    breakpointReps,
  };
}

function slugForRoute(route: string): string {
  if (route === '/') return 'launch';
  return route
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function killTree(proc: ChildProcess | null): void {
  if (!proc || proc.killed || proc.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && proc.pid) {
      spawnSync('taskkill', ['/T', '/F', '/PID', String(proc.pid)], { stdio: 'ignore' });
      return;
    }
    proc.kill('SIGTERM');
  } catch {
    // ignore
  }
}

export async function runRuntimeBrowserAudit(): Promise<RuntimeBrowserReport> {
  const startedAt = Date.now();
  const browserPath = findBrowserExecutable();
  const { allRoutes, studioRoutes, hubRoutes, toolRoutes, breakpointReps } = collectAllRoutes();
  const viteBin = path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const tsxCli = path.join(SERVER_DIR, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite CLI not found at ${viteBin}`);
  }
  if (!fs.existsSync(tsxCli)) {
    throw new Error(`tsx CLI not found at ${tsxCli}`);
  }
  if (!fs.existsSync(AXE_MIN_PATH)) {
    throw new Error(`axe-core bundle not found at ${AXE_MIN_PATH}. Run npm.cmd install -D axe-core.`);
  }
  const axeMinJs = fs.readFileSync(AXE_MIN_PATH, 'utf8');

  // Wipe stale screenshots from previous audit runs
  if (fs.existsSync(SCREENSHOTS_DIR)) {
    fs.rmSync(SCREENSHOTS_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

  await ensureFreshProductionDist(viteBin);
  const distServer = await startStaticDistServer(DIST_DIR);
  const baseUrl = distServer.url;

  const cdpPort = await getFreePort();
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'em-audit-edge-'));

  let tmpCloudDist: string | null = null;
  let cloudWebServer: StaticServerHandle | null = null;
  let apiProc: ChildProcess | null = null;
  let edgeProc: ChildProcess | null = null;
  let cdp: CdpClient | null = null;

  const issues: RuntimeIssue[] = [];
  const probes: ProbeResult[] = [];
  const screenshots: string[] = [];
  let checksRun = 0;

  let activeRoute = '/';
  let activeViewport = 'init';
  const allowedOrigins = new Set<string>([baseUrl]);
  let consoleErrors: string[] = [];
  let pageErrors: string[] = [];
  let externalRequests: string[] = [];
  let networkStatusFailures: string[] = [];
  let responseStatusMap = new Map<string, { status: number; mimeType: string }>();
  let suppressCloudFallbackErrors = false;

  try {
    edgeProc = spawn(
      browserPath,
      [...buildHeadlessBrowserArgs(cdpPort, tmpProfile), 'about:blank'],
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
      throw new Error('Could not find CDP page WebSocket target in headless browser.');
    }

    cdp = await CdpClient.connect(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    // Record CSP violations and install clipboard spy on every document load
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        window.__emCspViolations = [];
        document.addEventListener('securitypolicyviolation', (e) => {
          window.__emCspViolations.push(
            (e.violatedDirective || e.effectiveDirective || 'csp') + ': ' + (e.blockedURI || 'inline')
          );
        });
        window.__emLastCopiedUrl = null;
        try {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
              writeText: (text) => {
                window.__emLastCopiedUrl = String(text);
                return Promise.resolve();
              },
            },
          });
        } catch {}
        try {
          const origExecCommand =
            typeof document.execCommand === 'function' ? document.execCommand.bind(document) : null;
          document.execCommand = function (cmd, ...args) {
            if (String(cmd).toLowerCase() === 'copy') {
              const active = document.activeElement;
              if (active && 'value' in active && typeof active.value === 'string') {
                window.__emLastCopiedUrl = active.value;
              }
              return true;
            }
            return origExecCommand ? origExecCommand(cmd, ...args) : false;
          };
        } catch {}
      `,
    });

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
        if (
          suppressCloudFallbackErrors &&
          /Failed to load resource.*(?:503|ERR_FAILED)|503\s*\(Service Unavailable\)/i.test(text)
        ) {
          return;
        }
        consoleErrors.push(text || 'console.error');
      }
    });

    cdp.on('Runtime.exceptionThrown', (params) => {
      const details = params.exceptionDetails as
        | { text?: string; exception?: { description?: string } }
        | undefined;
      pageErrors.push(details?.exception?.description ?? details?.text ?? 'Uncaught exception');
    });

    cdp.on('Network.requestWillBeSent', (params) => {
      const req = params.request as { url?: string } | undefined;
      const url = req?.url ?? '';
      if (!url) return;
      if (url.startsWith('data:') || url.startsWith('blob:') || url === 'about:blank') {
        return;
      }
      for (const origin of allowedOrigins) {
        if (url.startsWith(origin)) return;
      }
      externalRequests.push(url);
    });

    cdp.on('Network.responseReceived', (params) => {
      const response = params.response as { url?: string; status?: number; mimeType?: string } | undefined;
      if (!response?.url) return;
      responseStatusMap.set(response.url, {
        status: response.status ?? 0,
        mimeType: response.mimeType ?? '',
      });
      if ((response.status ?? 0) >= 400 && !response.url.includes('/assets/does-not-exist')) {
        if (
          suppressCloudFallbackErrors &&
          (response.status ?? 0) === 503 &&
          /\/api\/v1\/(?:stories|pdf)\//.test(response.url)
        ) {
          return;
        }
        networkStatusFailures.push(`${response.status} ${response.url}`);
      }
    });

    const resetCollectors = (route: string, viewport: string) => {
      activeRoute = route;
      activeViewport = viewport;
      consoleErrors = [];
      pageErrors = [];
      externalRequests = [];
      networkStatusFailures = [];
    };

    const setViewport = async (width: number, height: number, mobile: boolean) => {
      await cdp!.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile,
      });
    };

    const waitForDomSettle = async () => {
      await cdp!.eval(`
        new Promise((resolve) => {
          let done = false;
          const finish = () => { if (!done) { done = true; resolve(true); } };
          setTimeout(finish, 80);
          requestAnimationFrame(() => requestAnimationFrame(finish));
        })
      `);
    };

    const waitForSelector = async (selector: string, timeoutMs = 4000): Promise<boolean> => {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const found = await cdp!.eval<boolean>(
          `Boolean(document.querySelector(${JSON.stringify(selector)}))`
        );
        if (found) {
          await waitForDomSettle();
          return true;
        }
        await sleep(35);
      }
      return false;
    };

    const waitForRouteReady = async () => {
      for (let i = 0; i < 80; i++) {
        const ready = await cdp!.eval<boolean>(`
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            if (!ws) return false;
            const text = ws.textContent || '';
            const loading = text.includes('Loading Elementary Math...');
            const hasContent = Boolean(ws.querySelector(':scope > main, :scope > section'));
            return hasContent && !loading;
          })()
        `);
        if (ready) break;
        await sleep(35);
      }
      await waitForDomSettle();
    };

    let hashNavCount = 0;
    const coldNavigateUrl = async (fullUrl: string) => {
      await cdp!.send('Page.navigate', { url: 'about:blank' });
      await sleep(30);
      await cdp!.send('Page.navigate', { url: fullUrl });
      await waitForRouteReady();
    };

    const navigateHash = async (route: string, baseOrigin = baseUrl) => {
      const targetHash = route === '/' ? '#/' : `#${route}`;
      hashNavCount += 1;
      if (hashNavCount % 80 === 0) {
        await coldNavigateUrl(`${baseOrigin}/${targetHash}`);
        return;
      }
      await cdp!.eval(`window.location.hash = ${JSON.stringify(targetHash)};`);
      const actualHash = await cdp!.eval<string>(`window.location.hash || ''`);
      const expectedPath = targetHash.split('?')[0];
      const actualPath = actualHash.split('?')[0];
      const expectedTab = new URLSearchParams(targetHash.split('?')[1] ?? '').get('tab');
      const actualTab = new URLSearchParams(actualHash.split('?')[1] ?? '').get('tab');
      if (actualPath !== expectedPath || (expectedTab && actualTab !== expectedTab)) {
        await coldNavigateUrl(`${baseOrigin}/${targetHash}`);
        return;
      }
      await waitForRouteReady();
    };

    const auditCurrentDom = async (saveFailurePng: boolean) => {
      checksRun += 1;
      const metrics = await cdp!.eval<{
        scrollWidth: number;
        innerWidth: number;
        clippedHeaders: string[];
        errorBoundaryText: string | null;
        cspViolations: string[];
        tapViolations: string[];
        svgIssues: string[];
      }>(`
        (() => {
          const isVisible = (el) => {
            const s = window.getComputedStyle(el);
            if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false;
            if (el.closest('[hidden], .print-only, .sr-only')) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };

          // R1-2: Header & tab truncation check
          const clipped = [];
          const headerNodes = document.querySelectorAll(
            'header h1, header p, header .truncate, header a span, header button span, [role="tablist"] button, header nav button'
          );
          for (const el of headerNodes) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) {
              clipped.push((el.innerText || el.textContent || '').trim().slice(0, 60));
            }
          }

          // P2-1: StudioErrorBoundary alert detection
          let errorBoundaryText = null;
          for (const alertEl of document.querySelectorAll('section[role="alert"]')) {
            const h1 = alertEl.querySelector('h1');
            const heading = (h1?.textContent || '').trim();
            if (
              heading.includes('Something went wrong loading this page') ||
              heading.includes('This lesson needs a quick refresh')
            ) {
              errorBoundaryText = heading;
              break;
            }
          }

          // P2-1: Mobile 390x844 tap-target checks
          const tapViolations = [];
          const routePath = (window.location.hash || '#/').replace(/^#/, '').split('?')[0];
          const isK2Route = /^\\/(?:gk|g1|g2)\\//.test(routePath);
          if (window.innerWidth <= 420) {
            const controls = document.querySelectorAll(
              '#app-shell button, #app-shell a[href], #app-shell input, #app-shell select, #app-shell [role="tab"]'
            );
            for (const el of controls) {
              if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') continue;
              if (!isVisible(el)) continue;
              let rect = el.getBoundingClientRect();
              const tag = el.tagName.toLowerCase();
              const typeAttr = (el.getAttribute('type') || '').toLowerCase();
              if (tag === 'input' && (typeAttr === 'checkbox' || typeAttr === 'radio')) {
                const label = el.closest('label');
                if (label) rect = label.getBoundingClientRect();
              }
              if (rect.width < 43.5 || rect.height < 43.5) {
                const name = (el.getAttribute('aria-label') || el.innerText || el.textContent || tag).trim().slice(0, 40);
                tapViolations.push(name + ' (' + Math.round(rect.width) + 'x' + Math.round(rect.height) + ')');
              }
            }
            if (isK2Route) {
              const manipButtons = document.querySelectorAll(
                '#app-shell-workspace [role="group"] button, #app-shell-workspace [data-manipulative] button'
              );
              for (const el of manipButtons) {
                if (el.hasAttribute('disabled') || !isVisible(el)) continue;
                const rect = el.getBoundingClientRect();
                if (rect.width < 47.5 || rect.height < 47.5) {
                  const name = (el.getAttribute('aria-label') || el.innerText || el.textContent || 'btn').trim().slice(0, 40);
                  tapViolations.push('K-2 manip ' + name + ' (' + Math.round(rect.width) + 'x' + Math.round(rect.height) + ')');
                }
              }
            }
          }

          // P2-1 + R2: Visible SVG <text> clipping, collision, rendered CSS-px font-size & stroke overlap check
          const svgIssues = [];
          const svgs = document.querySelectorAll('#app-shell-workspace svg');
          const isClassDisplay = document.documentElement.classList.contains('class-display');
          const minCssFontPx = isClassDisplay ? 9.5 : window.innerWidth <= 420 ? 7.5 : 8.5;

          const segHitsBox = (x1, y1, x2, y2, b) => {
            let t0 = 0;
            let t1 = 1;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const checks = [
              [-dx, x1 - b.left],
              [dx, b.right - x1],
              [-dy, y1 - b.top],
              [dy, b.bottom - y1],
            ];
            for (const [p, q] of checks) {
              if (Math.abs(p) < 1e-6) {
                if (q < 0) return false;
              } else {
                const r = q / p;
                if (p < 0) {
                  if (r > t1) return false;
                  if (r > t0) t0 = r;
                } else {
                  if (r < t0) return false;
                  if (r < t1) t1 = r;
                }
              }
            }
            return t0 <= t1;
          };

          const toScreenPt = (ctm, x, y) => {
            if (!ctm) return { x, y };
            return { x: ctm.a * x + ctm.c * y + ctm.e, y: ctm.b * x + ctm.d * y + ctm.f };
          };

          for (const svg of svgs) {
            if (!isVisible(svg) || svg.closest('.print-only')) continue;
            const svgRect = svg.getBoundingClientRect();
            if (svgRect.width < 48 || svgRect.height < 32) continue;
            const isButtonIcon = Boolean(svg.closest('button')) && svgRect.width < 80;
            if (isButtonIcon) continue;

            const textEls = Array.from(svg.querySelectorAll('text'));
            const nonTickBoxes = [];
            const allTextCollisionBoxes = [];
            for (const t of textEls) {
              const ts = window.getComputedStyle(t);
              if (ts.display === 'none' || ts.visibility === 'hidden') continue;
              const txt = (t.textContent || '').trim();
              if (!txt) continue;
              const tr = t.getBoundingClientRect();
              if (tr.width <= 0 || tr.height <= 0) continue;
              if (
                tr.left < svgRect.left - 4 ||
                tr.right > svgRect.right + 4 ||
                tr.top < svgRect.top - 4 ||
                tr.bottom > svgRect.bottom + 4
              ) {
                svgIssues.push('clipped text "' + txt.slice(0, 24) + '"');
              }

              const tCtm = typeof t.getScreenCTM === 'function' ? t.getScreenCTM() : null;
              const scale = tCtm ? Math.hypot(tCtm.a, tCtm.b) : 1;
              const fontPx = parseFloat(ts.fontSize) || 12;
              const renderedCssPx = fontPx * (scale > 0 ? scale : 1);
              if (renderedCssPx < minCssFontPx - 0.15) {
                svgIssues.push(
                  'small svg text "' + txt.slice(0, 18) + '" (' + renderedCssPx.toFixed(1) + 'px < ' + minCssFontPx + 'px)'
                );
              }

              if (tr.width > 5 && tr.height > 5) {
                allTextCollisionBoxes.push({
                  node: t,
                  txt,
                  left: tr.left + 2.5,
                  right: tr.right - 2.5,
                  top: tr.top + 2.5,
                  bottom: tr.bottom - 2.5,
                });
              }

              const isShortTick =
                /^-?\\d+(?:\\.\\d+)?°?$/.test(txt) ||
                /^\\d+\\/\\d+$/.test(txt) ||
                /^[?+\\-=×÷]$/.test(txt) ||
                txt.length <= 2;
              if (!isShortTick && !t.hasAttribute('data-tick')) {
                nonTickBoxes.push({ txt, r: tr });
              }
            }
            for (let i = 0; i < nonTickBoxes.length; i++) {
              for (let j = i + 1; j < nonTickBoxes.length; j++) {
                const a = nonTickBoxes[i];
                const b = nonTickBoxes[j];
                const overlapW = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                const overlapH = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                if (overlapW > 4 && overlapH > 4) {
                  svgIssues.push('colliding labels "' + a.txt.slice(0, 18) + '" & "' + b.txt.slice(0, 18) + '"');
                }
              }
            }

            if (allTextCollisionBoxes.length > 0) {
              const allSvgNodes = Array.from(svg.querySelectorAll('*'));
              const opaqueCoverShapes = Array.from(
                svg.querySelectorAll('rect, circle, ellipse, polygon, path')
              )
                .map((shape) => {
                  const ss = window.getComputedStyle(shape);
                  if (
                    ss.display === 'none' ||
                    ss.visibility === 'hidden' ||
                    ss.fill === 'none' ||
                    ss.fill === 'transparent' ||
                    parseFloat(ss.opacity) < 0.85
                  ) {
                    return null;
                  }
                  const sr = shape.getBoundingClientRect();
                  if (sr.width <= 4 || sr.height <= 4) return null;
                  return { idx: allSvgNodes.indexOf(shape), r: sr };
                })
                .filter(Boolean);

              const graphicShapes = svg.querySelectorAll('line, polyline, path');
              for (const g of graphicShapes) {
                if (
                  g.hasAttribute('data-axis') ||
                  g.hasAttribute('data-grid') ||
                  g.hasAttribute('data-border')
                ) {
                  continue;
                }
                const gs = window.getComputedStyle(g);
                if (
                  gs.display === 'none' ||
                  gs.visibility === 'hidden' ||
                  gs.stroke === 'none' ||
                  gs.stroke === 'transparent' ||
                  parseFloat(gs.strokeWidth) <= 0 ||
                  parseFloat(gs.opacity) < 0.25
                ) {
                  continue;
                }
                const gCtm = typeof g.getScreenCTM === 'function' ? g.getScreenCTM() : null;
                const tag = g.tagName.toLowerCase();
                const segments = [];
                if (tag === 'line') {
                  const p1 = toScreenPt(
                    gCtm,
                    parseFloat(g.getAttribute('x1') || '0'),
                    parseFloat(g.getAttribute('y1') || '0')
                  );
                  const p2 = toScreenPt(
                    gCtm,
                    parseFloat(g.getAttribute('x2') || '0'),
                    parseFloat(g.getAttribute('y2') || '0')
                  );
                  const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
                  const isHorizAxis = Math.abs(p1.y - p2.y) < 1.5 && Math.abs(p2.x - p1.x) >= svgRect.width * 0.65;
                  const isVertGrid = Math.abs(p1.x - p2.x) < 1.5 && Math.abs(p2.y - p1.y) >= svgRect.height * 0.65;
                  if (len > 14 && !isHorizAxis && !isVertGrid) {
                    segments.push([p1, p2]);
                  }
                } else if (tag === 'polyline') {
                  const nums = (g.getAttribute('points') || '').trim().split(/[\\s,]+/).map(Number).filter(Number.isFinite);
                  for (let k = 2; k + 1 < nums.length; k += 2) {
                    const p1 = toScreenPt(gCtm, nums[k - 2], nums[k - 1]);
                    const p2 = toScreenPt(gCtm, nums[k], nums[k + 1]);
                    if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 6) segments.push([p1, p2]);
                  }
                } else if (tag === 'path' && typeof g.getTotalLength === 'function') {
                  let totalLen = 0;
                  try { totalLen = g.getTotalLength(); } catch { totalLen = 0; }
                  const isFilledBg = gs.fill !== 'none' && gs.fill !== 'transparent' && parseFloat(gs.strokeWidth) <= 1.5 && totalLen > svgRect.width * 1.5;
                  if (totalLen > 12 && !isFilledBg) {
                    const steps = Math.min(40, Math.max(4, Math.ceil(totalLen / 8)));
                    let prev = null;
                    for (let s = 0; s <= steps; s++) {
                      const pt = g.getPointAtLength((totalLen * s) / steps);
                      const sp = toScreenPt(gCtm, pt.x, pt.y);
                      if (prev) segments.push([prev, sp]);
                      prev = sp;
                    }
                  }
                }
                const gIdx = allSvgNodes.indexOf(g);
                for (const [p1, p2] of segments) {
                  for (const tb of allTextCollisionBoxes) {
                    if (tb.right > tb.left && tb.bottom > tb.top && segHitsBox(p1.x, p1.y, p2.x, p2.y, tb)) {
                      const tIdx = allSvgNodes.indexOf(tb.node);
                      const occluded =
                        gIdx >= 0 &&
                        tIdx > gIdx &&
                        opaqueCoverShapes.some(
                          (cov) =>
                            cov.idx > gIdx &&
                            cov.idx < tIdx &&
                            cov.r.left <= tb.left + 1 &&
                            cov.r.right >= tb.right - 1 &&
                            cov.r.top <= tb.top + 1 &&
                            cov.r.bottom >= tb.bottom - 1
                        );
                      if (!occluded) {
                        svgIssues.push('text-over-stroke "' + tb.txt.slice(0, 18) + '"');
                      }
                      break;
                    }
                  }
                }
              }
            }
          }

          const cspViolations = Array.isArray(window.__emCspViolations) ? window.__emCspViolations.splice(0) : [];

          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            clippedHeaders: clipped,
            errorBoundaryText,
            cspViolations,
            tapViolations: tapViolations.slice(0, 5),
            svgIssues: svgIssues.slice(0, 4),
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

      if (consoleErrors.length > 0 || networkStatusFailures.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P0',
          kind: 'console-error',
          route: activeRoute,
          viewport: activeViewport,
          message: [...consoleErrors, ...networkStatusFailures].slice(0, 2).join(' | '),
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
      if (metrics.cspViolations.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P0',
          kind: 'csp-violation',
          route: activeRoute,
          viewport: activeViewport,
          message: metrics.cspViolations.slice(0, 3).join(' | '),
          screenshot: s,
        });
      }
      if (metrics.errorBoundaryText) {
        const s = await captureOnce();
        issues.push({
          severity: 'P0',
          kind: 'error-boundary',
          route: activeRoute,
          viewport: activeViewport,
          message: `StudioErrorBoundary rendered: ${metrics.errorBoundaryText}`,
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
          message: `Header/tab clipping detected: ${metrics.clippedHeaders.join('; ')}`,
          screenshot: s,
        });
      }
      if (metrics.tapViolations.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P2',
          kind: 'tap-target',
          route: activeRoute,
          viewport: activeViewport,
          message: `Mobile tap target < 44px (or < 48px K-2 manip): ${metrics.tapViolations.join('; ')}`,
          screenshot: s,
        });
      }
      if (metrics.svgIssues.length > 0) {
        const s = await captureOnce();
        issues.push({
          severity: 'P2',
          kind: 'svg-text-clip',
          route: activeRoute,
          viewport: activeViewport,
          message: `SVG text issue: ${metrics.svgIssues.join('; ')}`,
          screenshot: s,
        });
      }
    };

    const recordProbe = (probe: ProbeResult, route: string, viewport: string) => {
      probes.push(probe);
      if (!probe.ok) {
        issues.push({
          severity: 'P1',
          kind: 'probe-fail',
          route,
          viewport,
          message: `${probe.name}: ${probe.detail}`,
          screenshot: probe.screenshot,
        });
      }
    };

    // ==================== P0-1: Production dist/ Verification ====================
    await setViewport(1440, 900, false);
    resetCollectors('/', '1440x900');
    await cdp.send('Page.navigate', { url: `${baseUrl}/#/` });
    await waitForRouteReady();

    const prodDomCheck = await cdp.eval<{
      hasCspMeta: boolean;
      cspContent: string;
      sriCount: number;
      allAssetsHaveSri: boolean;
      containerType: string;
    }>(`
      (() => {
        const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
        const cspContent = meta ? (meta.getAttribute('content') || '') : '';
        const assets = Array.from(document.querySelectorAll('script[src], link[rel="stylesheet"][href]'));
        const allAssetsHaveSri = assets.length > 0 && assets.every((el) => /^sha384-/.test(el.getAttribute('integrity') || ''));
        const ws = document.getElementById('app-shell-workspace');
        const containerType = ws ? window.getComputedStyle(ws).containerType : '';
        return {
          hasCspMeta: Boolean(meta),
          cspContent,
          sriCount: assets.length,
          allAssetsHaveSri,
          containerType,
        };
      })()
    `);
    const prodDistOk =
      prodDomCheck.hasCspMeta &&
      prodDomCheck.cspContent.includes("default-src 'none'") &&
      prodDomCheck.cspContent.includes("connect-src 'none'") &&
      !prodDomCheck.cspContent.includes('upgrade-insecure-requests') &&
      prodDomCheck.allAssetsHaveSri &&
      prodDomCheck.containerType === 'inline-size';
    recordProbe(
      {
        name: 'Production dist/ SRI, CSP & @container layout',
        ok: prodDistOk,
        detail: `sriAssets=${prodDomCheck.sriCount}, allSri=${prodDomCheck.allAssetsHaveSri}, containerType=${prodDomCheck.containerType}, hasCsp=${prodDomCheck.hasCspMeta}, csp=${prodDomCheck.cspContent}`,
      },
      '/',
      '1440x900'
    );

    // ==================== Sweep 1: All 60 routes at 1440x900 ====================
    if (isDirectRun) console.log('[audit] Sweep 1: 1440x900...');
    for (let idx = 0; idx < allRoutes.length; idx++) {
      const route = allRoutes[idx];
      if (isDirectRun && idx % 20 === 0) console.log(`[audit] Sweep 1 route ${idx}/${allRoutes.length}: ${route}`);
      resetCollectors(route, '1440x900');
      await navigateHash(route);
      await auditCurrentDom(true);
      if (route === '/' || route === '/grade-k') {
        const shot = await cdp.capturePng(`spot_${slugForRoute(route)}_1440x900.png`);
        screenshots.push(shot);
      }
    }

    // ==================== Sweep 1b: All routes at 1366x768 Chromebook ====================
    if (isDirectRun) console.log('[audit] Sweep 1b: 1366x768 Chromebook...');
    await setViewport(1366, 768, false);
    for (let idx = 0; idx < allRoutes.length; idx++) {
      const route = allRoutes[idx];
      if (isDirectRun && idx % 20 === 0) console.log(`[audit] Sweep 1b route ${idx}/${allRoutes.length}: ${route}`);
      resetCollectors(route, '1366x768');
      await navigateHash(route);
      await auditCurrentDom(true);
    }

    // ==================== P1-9: All 60 routes at 1024x768 ====================
    if (isDirectRun) console.log('[audit] Sweep 2: 1024x768...');
    await setViewport(1024, 768, false);
    for (let idx = 0; idx < allRoutes.length; idx++) {
      const route = allRoutes[idx];
      if (isDirectRun && idx % 20 === 0) console.log(`[audit] Sweep 2 route ${idx}/${allRoutes.length}: ${route}`);
      resetCollectors(route, '1024x768');
      await navigateHash(route);
      await auditCurrentDom(true);
    }

    // ==================== P1-9: 768x1024 (md:) & 640x900 (@min-[640px]) ====================
    if (isDirectRun) console.log('[audit] Sweep 2b: 768x1024 & 640x900...');
    await setViewport(768, 1024, false);
    for (const route of breakpointReps) {
      resetCollectors(route, '768x1024');
      await navigateHash(route);
      await auditCurrentDom(true);
    }
    await setViewport(640, 900, false);
    for (const route of breakpointReps) {
      resetCollectors(route, '640x900');
      await navigateHash(route);
      await auditCurrentDom(true);
    }

    // ==================== Sweep 3: All 60 routes at Mobile 390x844 ====================
    if (isDirectRun) console.log('[audit] Sweep 3: 390x844...');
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

    // ==================== P0-3: All 48 Studios × 4 Modes (R1-3 clean ModeSwitcher probe) ====================
    if (isDirectRun) console.log('[audit] P0-3: 48 studios x 4 modes...');
    await setViewport(1280, 800, false);
    let allModesPassCount = 0;
    const modeFailures: string[] = [];

    for (const studioRoute of studioRoutes) {
      resetCollectors(studioRoute, '1280x800-modes');
      await navigateHash(studioRoute);

      const modeResults: string[] = [];
      const snapshots: string[] = [];
      let routeOk = true;

      for (const targetMode of ['explore', 'demo', 'guided', 'sprint'] as const) {
        const clickResult = await cdp.eval<{
          found: boolean;
          visibleLabel: string;
          selected: boolean;
        }>(`
          (() => {
            const pattern = ${
              targetMode === 'explore'
                ? '/Sandbox|Explore/i'
                : targetMode === 'demo'
                  ? '/Demo/i'
                  : targetMode === 'guided'
                    ? '/Guided/i'
                    : '/Sprint/i'
            };
            const tabs = Array.from(document.querySelectorAll('[role="tablist"][aria-label="Studio learning modes"] [role="tab"]'));
            const target = tabs.find((t) => pattern.test(t.innerText || t.textContent || ''));
            if (!target) return { found: false, visibleLabel: '', selected: false };
            const visibleSpans = Array.from(target.querySelectorAll('span')).filter(
              (sp) => window.getComputedStyle(sp).display !== 'none'
            );
            const visibleLabel = (
              visibleSpans.map((sp) => (sp.innerText || sp.textContent || '').trim()).filter(Boolean).join(' ') ||
              (target.innerText || '').trim()
            ).trim();
            target.click();
            return {
              found: true,
              visibleLabel,
              selected: true,
            };
          })()
        `);
        await waitForDomSettle();

        const afterState = await cdp.eval<{ selected: boolean; panelSnapshot: string }>(`
          (() => {
            const pattern = ${
              targetMode === 'explore'
                ? '/Sandbox|Explore/i'
                : targetMode === 'demo'
                  ? '/Demo/i'
                  : targetMode === 'guided'
                    ? '/Guided/i'
                    : '/Sprint/i'
            };
            const tabs = Array.from(document.querySelectorAll('[role="tablist"][aria-label="Studio learning modes"] [role="tab"]'));
            const target = tabs.find((t) => pattern.test(t.innerText || t.textContent || ''));
            const selected = target?.getAttribute('aria-selected') === 'true';
            const main = document.querySelector('#app-shell-workspace > main, #app-shell-workspace > section') || document.querySelector('#app-shell-workspace');
            let panelText = '';
            if (main) {
              const clone = main.cloneNode(true);
              for (const tl of clone.querySelectorAll('[role="tablist"][aria-label="Studio learning modes"]')) {
                tl.remove();
              }
              panelText = (clone.innerText || clone.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 600);
            }
            return { selected, panelSnapshot: panelText };
          })()
        `);

        if (!clickResult.found || !afterState.selected) {
          routeOk = false;
          modeFailures.push(`${studioRoute} missing/unselected ${targetMode}`);
        }
        modeResults.push(clickResult.visibleLabel || targetMode);
        snapshots.push(afterState.panelSnapshot);
        await auditCurrentDom(true);
      }

      const distinctPanels = new Set(snapshots.filter(Boolean)).size;
      if (distinctPanels < 4) {
        routeOk = false;
        modeFailures.push(`${studioRoute} panel content unchanged across modes (distinct=${distinctPanels})`);
      }
      if (consoleErrors.length > 0 || pageErrors.length > 0) {
        routeOk = false;
      }
      if (routeOk) {
        allModesPassCount += 1;
      }

      if (studioRoute === '/g1/unit-4/numbers-to-99') {
        await navigateHash('/g1/unit-4/numbers-to-99?mode=demo&tab=chart-120&c=59');
        const shot = await cdp.capturePng('spot_g1_unit4_chart120_1280x800.png');
        screenshots.push(shot);
        recordProbe(
          {
            name: '4-mode switching (/g1/unit-4/numbers-to-99)',
            ok: routeOk,
            detail: `Tabs: ${modeResults.join(', ')} | distinctPanels=${distinctPanels}`,
            screenshot: shot,
          },
          studioRoute,
          '1280x800'
        );
      } else if (studioRoute === '/division') {
        recordProbe(
          {
            name: '4-mode switching (/division)',
            ok: routeOk,
            detail: `Tabs: ${modeResults.join(', ')} | distinctPanels=${distinctPanels}`,
          },
          studioRoute,
          '1280x800'
        );
      }
    }

    recordProbe(
      {
        name: `All ${studioRoutes.length} studios × 4-mode sweep`,
        ok: allModesPassCount === studioRoutes.length && modeFailures.length === 0,
        detail: `${allModesPassCount}/${studioRoutes.length} passed${modeFailures.length ? `; failures: ${modeFailures.slice(0, 3).join('; ')}` : ''}`,
      },
      '/studios',
      '1280x800'
    );

    // ==================== P0-3: Secondary ?tab=... Views (1440x900 & 390x844) ====================
    if (isDirectRun) console.log('[audit] P0-3: secondary ?tab=... views...');
    let secondaryTabChecks = 0;
    let secondaryTabPasses = 0;
    const secondaryTabFailures: string[] = [];
    for (const [vpLabel, width, height, mobile] of [
      ['1440x900', 1440, 900, false],
      ['390x844', 390, 844, true],
    ] as const) {
      await setViewport(width, height, mobile);
      for (const [studioPath, tabs] of Object.entries(STUDIO_SECONDARY_TABS)) {
        for (const tabId of tabs) {
          const routeWithTab = `${studioPath}?mode=demo&tab=${encodeURIComponent(tabId)}`;
          resetCollectors(routeWithTab, vpLabel);
          await navigateHash(routeWithTab);
          await auditCurrentDom(true);
          const tabVerify = await cdp.eval<{
            hash: string;
            hashHasTab: boolean;
            activeControls: number;
            hasContent: boolean;
          }>(`
            (() => {
              const hash = window.location.hash || '';
              const params = new URLSearchParams(hash.split('?')[1] || '');
              const hashHasTab = params.get('tab') === ${JSON.stringify(tabId)};
              const ws = document.getElementById('app-shell-workspace');
              const activeTabs = Array.from(ws?.querySelectorAll('[role="tab"][aria-selected="true"]') || [])
                .filter((el) => !el.closest('[role="tablist"][aria-label="Studio learning modes"]'));
              const activePressed = Array.from(ws?.querySelectorAll('button[aria-pressed="true"]') || []);
              const activeControls = activeTabs.length + activePressed.length;
              const hasContent = Boolean(ws && (ws.textContent || '').trim().length > 50);
              return { hash, hashHasTab, activeControls, hasContent };
            })()
          `);
          secondaryTabChecks += 1;
          if (
            tabVerify.hashHasTab &&
            tabVerify.activeControls >= 1 &&
            tabVerify.hasContent &&
            consoleErrors.length === 0 &&
            pageErrors.length === 0
          ) {
            secondaryTabPasses += 1;
          } else {
            secondaryTabFailures.push(`${routeWithTab}@${vpLabel}:${JSON.stringify(tabVerify)}`);
          }
        }
      }
    }
    recordProbe(
      {
        name: 'Secondary ?tab=... sub-views sweep (1440x900 & 390x844)',
        ok: secondaryTabPasses === secondaryTabChecks && secondaryTabFailures.length === 0,
        detail: `${secondaryTabPasses}/${secondaryTabChecks} secondary tab views verified across ${Object.keys(STUDIO_SECONDARY_TABS).length} multi-tab studios${secondaryTabFailures.length ? `; failures: ${secondaryTabFailures.slice(0, 3).join('; ')}` : ''}`,
      },
      '/tabs',
      '1440x900+390x844'
    );

    // ==================== P0-3: Cold Deep-Links from about:blank ====================
    if (isDirectRun) console.log('[audit] P0-3: cold deep-links...');
    await setViewport(1280, 800, false);
    const coldDeepLinks = [
      {
        hash: '#/division?mode=guided&a=768&b=24',
        expectedMode: /Guided/i,
        expectedSnippet: '768',
      },
      {
        hash: '#/decimals/place-value?mode=demo&tab=round&n=4.672',
        expectedMode: /Demo/i,
        expectedSnippet: '4.672',
      },
      {
        hash: '#/gk/unit-1/counting-10?mode=guided&tab=subitize-5-10',
        expectedMode: /Guided/i,
        expectedSnippet: 'Quick Look',
      },
      {
        hash: '#/g3/unit-5/fractions-number-line?mode=demo&tab=equivalence',
        expectedMode: /Demo/i,
        expectedSnippet: 'Equivalence',
      },
      {
        hash: '#/g4/unit-6/multi-digit-ops?mode=sprint&tab=divide-1d',
        expectedMode: /Sprint/i,
        expectedSnippet: 'Divide',
      },
    ];
    let coldPass = 0;
    const coldFailures: string[] = [];
    for (const link of coldDeepLinks) {
      resetCollectors(link.hash, '1280x800-cold');
      await coldNavigateUrl(`${baseUrl}/${link.hash}`);
      await auditCurrentDom(true);
      const check = await cdp.eval<{ activeTab: string; hasSnippet: boolean }>(`
        (() => {
          const active = document.querySelector('[role="tablist"][aria-label="Studio learning modes"] [role="tab"][aria-selected="true"]');
          const activeTab = active ? (active.innerText || active.textContent || '').trim() : '';
          const mainText = (document.querySelector('#app-shell-workspace')?.innerText || '');
          return {
            activeTab,
            hasSnippet: mainText.includes(${JSON.stringify(link.expectedSnippet)}),
          };
        })()
      `);
      if (link.expectedMode.test(check.activeTab) && check.hasSnippet && consoleErrors.length === 0 && pageErrors.length === 0) {
        coldPass += 1;
      } else {
        coldFailures.push(`${link.hash} (tab="${check.activeTab}", snippet=${check.hasSnippet})`);
      }
    }
    recordProbe(
      {
        name: 'Cold deep-links (about:blank -> hash)',
        ok: coldPass === coldDeepLinks.length,
        detail: `${coldPass}/${coldDeepLinks.length} cold deep-links initialized cleanly${coldFailures.length ? `; ${coldFailures.join(', ')}` : ''}`,
      },
      'cold-deep-links',
      '1280x800'
    );

    // ==================== R3: Copy Link Cold Round-Trip Probes (1366x768) ====================
    if (isDirectRun) console.log('[audit] R3: Copy Link cold round-trip probes (1366x768)...');
    await setViewport(1366, 768, false);
    const copyLinkProbes = [
      {
        label: 'Division guided deep-link',
        startHash: '#/division?mode=guided&a=768&b=24',
        buttonSelector: `header button[aria-label="Copy stateless link to this lesson"]`,
        expectHashPart: '/division',
        expectParams: ['mode=guided', 'a=768', 'b=24'],
        expectTexts: ['768', '24'],
        expectStudentLock: false,
      },
      {
        label: 'Decimals Place Value demo+tab+n',
        startHash: '#/decimals/place-value?mode=demo&tab=round&n=4.672',
        buttonSelector: `header button[aria-label="Copy stateless link to this lesson"]`,
        expectHashPart: '/decimals/place-value',
        expectParams: ['mode=demo', 'tab=round', 'n=4.672'],
        expectTexts: ['4.672'],
        expectStudentLock: false,
      },
      {
        label: 'Kindergarten Counting guided',
        startHash: '#/gk/unit-1/counting-10?mode=guided',
        buttonSelector: `header button[aria-label="Copy stateless link to this lesson"]`,
        expectHashPart: '/gk/unit-1/counting-10',
        expectParams: ['mode=guided'],
        expectTexts: ['Count'],
        expectStudentLock: false,
      },
      {
        label: 'Exit Ticket Copy Student Link (&go=1)',
        startHash: '#/exit-ticket?grade=3&u=g3-unit-2&n=4&s=202605',
        buttonExpr: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Copy Student Link/i.test(b.innerText || ''))`,
        expectHashPart: '/exit-ticket',
        expectParams: ['go=1', 'n=4', 's=202605'],
        expectTexts: ['Exit Ticket'],
        expectStudentLock: true,
        forbiddenTexts: ['Exit Ticket Builder', 'Print Exit Ticket', 'Answer Key'],
      },
      {
        label: 'Review Packet Copy Link',
        startHash: '#/review-packet?grade=4&units=unit-1,unit-2&n=6&s=202605',
        buttonExpr: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Copy Link/i.test(b.innerText || ''))`,
        expectHashPart: '/review-packet',
        expectParams: ['grade=4', 'n=6', 's=202605'],
        expectTexts: ['Spiral Review Packet', 'Set #202605'],
        expectStudentLock: false,
      },
      {
        label: 'Word Problems Copy Student Link (&student=1)',
        startHash: '#/word-problems?grade=3&u=g3-unit-1&n=4&s=202605&theme=space&level=ell',
        buttonExpr: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Copy Student Link/i.test(b.innerText || ''))`,
        expectHashPart: '/word-problems',
        expectParams: ['student=1', 'n=4', 's=202605'],
        expectTexts: ['Student View'],
        expectStudentLock: true,
        forbiddenTexts: ['Word Problem & PDF Studio', 'Answer Key'],
      },
    ];

    let copyLinkPass = 0;
    const copyLinkFailures: string[] = [];
    for (const cp of copyLinkProbes) {
      resetCollectors(cp.startHash, '1366x768-copy-link');
      await coldNavigateUrl(`${baseUrl}/${cp.startHash}`);
      await cdp.eval(`window.__emLastCopiedUrl = null;`);
      const clicked = await cdp.eval<boolean>(`
        (() => {
          const btn = ${cp.buttonExpr ? cp.buttonExpr : `document.querySelector(${JSON.stringify(cp.buttonSelector)})`};
          if (!btn) return false;
          btn.click();
          return true;
        })()
      `);
      await waitForDomSettle();
      const copiedUrl = await cdp.eval<string | null>(`window.__emLastCopiedUrl`);
      if (!clicked || !copiedUrl || !copiedUrl.includes('#')) {
        copyLinkFailures.push(`${cp.label}: clicked=${clicked}, copiedUrl=${String(copiedUrl)}`);
        continue;
      }
      await coldNavigateUrl(copiedUrl);
      await auditCurrentDom(true);
      const verify = await cdp.eval<{
        hash: string;
        hasTexts: boolean;
        hasForbidden: boolean;
      }>(`
        (() => {
          const hash = window.location.hash || '';
          const wsText = document.getElementById('app-shell-workspace')?.innerText || '';
          const expectTexts = ${JSON.stringify(cp.expectTexts)};
          const forbidden = ${JSON.stringify(cp.forbiddenTexts ?? [])};
          return {
            hash,
            hasTexts: expectTexts.every((t) => wsText.includes(t)),
            hasForbidden: forbidden.some((t) => wsText.includes(t)),
          };
        })()
      `);
      const paramsOk = cp.expectParams.every((p) => verify.hash.includes(p));
      if (
        verify.hash.includes(cp.expectHashPart) &&
        paramsOk &&
        verify.hasTexts &&
        !verify.hasForbidden &&
        consoleErrors.length === 0 &&
        pageErrors.length === 0
      ) {
        copyLinkPass += 1;
      } else {
        copyLinkFailures.push(
          `${cp.label}: copied=${copiedUrl}, hash=${verify.hash}, hasTexts=${verify.hasTexts}, hasForbidden=${verify.hasForbidden}`
        );
      }
    }
    recordProbe(
      {
        name: `Copy Link cold round-trips (${copyLinkProbes.length} surfaces at 1366x768)`,
        ok: copyLinkPass === copyLinkProbes.length && copyLinkFailures.length === 0,
        detail: `${copyLinkPass}/${copyLinkProbes.length} Copy Link cold round-trips passed${copyLinkFailures.length ? `; ${copyLinkFailures.join(' | ')}` : ''}`,
      },
      '/copy-link',
      '1366x768'
    );

    // ==================== R1: Live Browser Interactive Problem-Solving Sweep Across All 48 Studios ====================
    if (isDirectRun) console.log(`[audit] R1: live browser interactive sweep across ${studioRoutes.length} studios...`);
    await setViewport(1366, 768, false);
    const CHAOTIC_BROWSER_INPUTS = ['', 'abc', '0/0', '-5', '999999', '1..2'];
    let interactivePassCount = 0;
    const interactiveFailures: string[] = [];

    for (const studioRoute of studioRoutes) {
      let studioOk = true;
      for (const targetMode of ['guided', 'sprint'] as const) {
        resetCollectors(`${studioRoute}?mode=${targetMode}`, '1366x768-interactive');
        await navigateHash(`${studioRoute}?mode=${targetMode}`);

        const probeMeta = await cdp.eval<{
          answerInputCount: number;
          hasSubmitBtn: boolean;
          hasChoiceBtn: boolean;
        }>(`
          (() => {
            const customRe = /^(?:Custom\\b|Number to round|First addend|Second addend|Top number|Bottom number|Multi-digit factor|1-digit multiplier|First 2-digit factor|Second 2-digit factor|Dividend|Divisor|Decimal dividend|Whole or decimal divisor|First decimal|Second decimal|First factor|Second factor|Factor A|Factor B|Scaling start|Scaling factor|Whole number \\(|Unit denominator|Sandwiches|People sharing|Decimal value|Compare first|Compare second|First 3-digit|Second 3-digit)/i;
            const submitRe = /^(?:Check(?:\\s+(?:Answer|Step\\s*\\d*|Order|Measure|Count|Factor|Equivalent|Difference|Number))?|Submit|Plot Point)\\b/i;
            const ws = document.getElementById('app-shell-workspace');
            if (!ws) return { answerInputCount: 0, hasSubmitBtn: false, hasChoiceBtn: false };
            const isVisible = (el) => {
              const cs = window.getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden') return false;
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            };
            const inputs = Array.from(ws.querySelectorAll('input')).filter((inp) => {
              const t = (inp.getAttribute('type') || 'text').toLowerCase();
              if (['range', 'checkbox', 'radio', 'hidden', 'button', 'submit'].includes(t)) return false;
              if (inp.disabled || inp.readOnly || !isVisible(inp)) return false;
              const aria = inp.getAttribute('aria-label') || '';
              if (customRe.test(aria)) return false;
              return true;
            });
            const buttons = Array.from(ws.querySelectorAll('button')).filter((b) => !b.disabled && isVisible(b));
            const hasSubmitBtn = buttons.some((b) => submitRe.test((b.innerText || b.textContent || '').trim()));
            const skipBtnRe = /^(?:Sandbox|Demo|Guided|Sprint|Show Step|Hint|Reset|Print|Download PDF|Read|Listen|Early Reader|Slow|Normal|Fast|Auto-Play|New Problem|Next|Skip|Story Mode|Previous|Step \\d)/i;
            const hasChoiceBtn = buttons.some((b) => {
              if (b.closest('[role="tablist"]')) return false;
              const txt = (b.innerText || b.textContent || '').trim();
              return txt.length > 0 && !skipBtnRe.test(txt);
            });
            return { answerInputCount: inputs.length, hasSubmitBtn, hasChoiceBtn };
          })()
        `);

        if (probeMeta.answerInputCount > 0) {
          for (const chaoticVal of [...CHAOTIC_BROWSER_INPUTS, '987654']) {
            const stepBad = await cdp.eval<string | null>(`
              (() => {
                const customRe = /^(?:Custom\\b|Number to round|First addend|Second addend|Top number|Bottom number|Multi-digit factor|1-digit multiplier|First 2-digit factor|Second 2-digit factor|Dividend|Divisor|Decimal dividend|Whole or decimal divisor|First decimal|Second decimal|First factor|Second factor|Factor A|Factor B|Scaling start|Scaling factor|Whole number \\(|Unit denominator|Sandwiches|People sharing|Decimal value|Compare first|Compare second|First 3-digit|Second 3-digit)/i;
                const submitRe = /^(?:Check(?:\\s+(?:Answer|Step\\s*\\d*|Order|Measure|Count|Factor|Equivalent|Difference|Number))?|Submit|Plot Point)\\b/i;
                const ws = document.getElementById('app-shell-workspace');
                if (!ws) return 'missing workspace';
                const isVisible = (el) => {
                  const cs = window.getComputedStyle(el);
                  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                  const r = el.getBoundingClientRect();
                  return r.width > 0 && r.height > 0;
                };
                const inputs = Array.from(ws.querySelectorAll('input')).filter((inp) => {
                  const t = (inp.getAttribute('type') || 'text').toLowerCase();
                  if (['range', 'checkbox', 'radio', 'hidden', 'button', 'submit'].includes(t)) return false;
                  if (inp.disabled || inp.readOnly || !isVisible(inp)) return false;
                  const aria = inp.getAttribute('aria-label') || '';
                  if (customRe.test(aria)) return false;
                  return true;
                });
                const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
                for (const inp of inputs) {
                  const valToSet = inp.maxLength > 0 ? ${JSON.stringify(chaoticVal)}.slice(0, inp.maxLength) : ${JSON.stringify(chaoticVal)};
                  setter?.call(inp, valToSet);
                  inp.dispatchEvent(new Event('input', { bubbles: true }));
                  inp.dispatchEvent(new Event('change', { bubbles: true }));
                }
                const submitBtn = Array.from(ws.querySelectorAll('button')).find(
                  (b) => !b.disabled && isVisible(b) && submitRe.test((b.innerText || b.textContent || '').trim())
                );
                if (submitBtn) {
                  submitBtn.click();
                } else {
                  const form = inputs[0]?.closest('form');
                  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
                }
                return null;
              })()
            `);
            await waitForDomSettle();
            if (stepBad) {
              studioOk = false;
              interactiveFailures.push(`${studioRoute}?mode=${targetMode}: ${stepBad}`);
              break;
            }
            const badText = await cdp.eval<string | null>(`
              (() => {
                const ws = document.getElementById('app-shell-workspace');
                const txt = ws ? (ws.innerText || '') : '';
                const m = txt.match(/\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b|\\[object Object\\]/);
                return m ? m[0] : null;
              })()
            `);
            if (badText) {
              studioOk = false;
              interactiveFailures.push(`${studioRoute}?mode=${targetMode} emitted "${badText}" on input "${chaoticVal}"`);
              break;
            }
          }
        } else if (probeMeta.hasChoiceBtn) {
          await cdp.eval(`
            (() => {
              const ws = document.getElementById('app-shell-workspace');
              if (!ws) return;
              const isVisible = (el) => {
                const cs = window.getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
              };
              const skipBtnRe = /^(?:Sandbox|Demo|Guided|Sprint|Show Step|Hint|Reset|Print|Download PDF|Read|Listen|Early Reader|Slow|Normal|Fast|Auto-Play|New Problem|Next|Skip|Story Mode|Previous|Step \\d)/i;
              const btn = Array.from(ws.querySelectorAll('button')).find((b) => {
                if (b.disabled || !isVisible(b) || b.closest('[role="tablist"]')) return false;
                const txt = (b.innerText || b.textContent || '').trim();
                return txt.length > 0 && !skipBtnRe.test(txt);
              });
              btn?.click();
            })()
          `);
          await waitForDomSettle();
          const badText = await cdp.eval<string | null>(`
            (() => {
              const ws = document.getElementById('app-shell-workspace');
              const txt = ws ? (ws.innerText || '') : '';
              const m = txt.match(/\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b|\\[object Object\\]/);
              return m ? m[0] : null;
            })()
          `);
          if (badText) {
            studioOk = false;
            interactiveFailures.push(`${studioRoute}?mode=${targetMode} choice emitted "${badText}"`);
          }
        }

        if (consoleErrors.length > 0 || pageErrors.length > 0) {
          studioOk = false;
          interactiveFailures.push(`${studioRoute}?mode=${targetMode}: ${[...consoleErrors, ...pageErrors].slice(0, 2).join('; ')}`);
        }
        await auditCurrentDom(true);
      }
      if (studioOk) interactivePassCount += 1;
    }

    // Representative messy-input & non-spoiling diagnostic checks in live browser
    let messyPass = 0;
    const messyFailures: string[] = [];

    // Probe 1: Whitespace padding + non-spoiling wrong answer (Division Guided 768 / 24)
    {
      const hash = '#/division?mode=guided&a=768&b=24';
      resetCollectors(hash, '1366x768-messy');
      await coldNavigateUrl(`${baseUrl}/${hash}`);
      const wrongSubmitted = await cdp.eval<boolean>(`
        (() => {
          const ws = document.getElementById('app-shell-workspace');
          const inp = Array.from(ws?.querySelectorAll('input') || []).find((el) => !/Dividend|Divisor/i.test(el.getAttribute('aria-label') || '') && el.getBoundingClientRect().width > 0);
          const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
          if (!inp || !btn) return false;
          Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, '5');
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          btn.click();
          return true;
        })()
      `);
      await waitForDomSettle();
      const afterWrong = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
      const leaked = /(?:answer\s+is|try)\s+3\b/i.test(afterWrong);
      const messySubmitted = await cdp.eval<boolean>(`
        (() => {
          const ws = document.getElementById('app-shell-workspace');
          const inp = Array.from(ws?.querySelectorAll('input') || []).find((el) => !/Dividend|Divisor/i.test(el.getAttribute('aria-label') || '') && el.getBoundingClientRect().width > 0);
          const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
          if (!inp || !btn) return false;
          Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, '  3  ');
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          btn.click();
          return true;
        })()
      `);
      await waitForDomSettle();
      const afterMessy = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
      if (wrongSubmitted && !leaked && messySubmitted && /24\s*×\s*3|Nice!|Spot on|Exact/i.test(afterMessy) && consoleErrors.length === 0 && pageErrors.length === 0) {
        messyPass += 1;
      } else {
        messyFailures.push(`Division whitespace: wrong=${wrongSubmitted}, leaked=${leaked}, messy=${messySubmitted}`);
      }
    }

    // Probe 2: Trailing decimal zeros (Decimal Add/Sub Sprint)
    {
      const hash = '#/decimals/add-subtract?mode=sprint';
      resetCollectors(hash, '1366x768-messy');
      await coldNavigateUrl(`${baseUrl}/${hash}`);
      const exprText = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
      const m = /Solve:\s*(\d+(?:\.\d+)?)\s*([+\-−])\s*(\d+(?:\.\d+)?)/i.exec(exprText);
      if (!m) {
        messyFailures.push('Decimal Sprint trailing zeros: could not parse prompt');
      } else {
        const toMilli = (s: string) => {
          const [w, f = ''] = s.split('.');
          return Number.parseInt(w, 10) * 1000 + Number.parseInt(f.padEnd(3, '0').slice(0, 3), 10);
        };
        const aM = toMilli(m[1]);
        const bM = toMilli(m[3]);
        const resM = m[2] === '+' ? aM + bM : aM - bM;
        const intPart = Math.floor(resM / 1000);
        const fracPart = String(resM % 1000).padStart(3, '0').replace(/0+$/, '');
        const canonical = fracPart ? `${intPart}.${fracPart}` : String(intPart);
        const trailingZeroVal = canonical.includes('.') ? `${canonical}0` : `${canonical}.00`;

        await cdp.eval(`
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inp = Array.from(ws?.querySelectorAll('input') || []).find((el) => el.getBoundingClientRect().width > 0);
            const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
            if (!inp || !btn) return;
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, '98.765');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            btn.click();
          })()
        `);
        await waitForDomSettle();
        const afterWrong = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
        const leaked = new RegExp(`(?:answer\\s+is|=)\\s*${canonical.replace('.', '\\.')}\\b`, 'i').test(afterWrong);

        await cdp.eval(`
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inp = Array.from(ws?.querySelectorAll('input') || []).find((el) => el.getBoundingClientRect().width > 0);
            const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
            if (!inp || !btn) return;
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, ${JSON.stringify(trailingZeroVal)});
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            btn.click();
          })()
        `);
        await waitForDomSettle();
        const afterMessy = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
        if (!leaked && /Exact!|Solved[\s\S]{0,40}1\b/i.test(afterMessy) && consoleErrors.length === 0 && pageErrors.length === 0) {
          messyPass += 1;
        } else {
          messyFailures.push(`Decimal Sprint trailing zeros (${trailingZeroVal} for ${canonical}): leaked=${leaked}`);
        }
      }
    }

    // Probe 3: Unsimplified equivalent fraction (Unlike Fractions Sprint)
    {
      const hash = '#/unit-6/unlike-fractions?mode=sprint';
      resetCollectors(hash, '1366x768-messy');
      await coldNavigateUrl(`${baseUrl}/${hash}`);
      const exprText = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
      const m = /(?:(\d+)\s+)?(\d+)\/(\d+)\s*([+\-−])\s*(?:(\d+)\s+)?(\d+)\/(\d+)\s*=\s*\?/.exec(exprText);
      if (!m) {
        messyFailures.push('Unlike Fractions unsimplified: could not parse prompt');
      } else {
        const w1 = m[1] ? Number.parseInt(m[1], 10) : 0;
        const n1 = Number.parseInt(m[2], 10);
        const d1 = Number.parseInt(m[3], 10);
        const op = m[4] === '+' ? '+' : '-';
        const w2 = m[5] ? Number.parseInt(m[5], 10) : 0;
        const n2 = Number.parseInt(m[6], 10);
        const d2 = Number.parseInt(m[7], 10);
        const impN1 = w1 * d1 + n1;
        const impN2 = w2 * d2 + n2;
        const rawNum = op === '+' ? impN1 * d2 + impN2 * d1 : impN1 * d2 - impN2 * d1;
        const rawDen = d1 * d2;
        const gcdFn = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcdFn(y, x % y));
        const g = gcdFn(rawNum, rawDen);
        const simpNum = rawNum / g;
        const simpDen = rawDen / g;
        const unsimpNum = simpNum * 2;
        const unsimpDen = simpDen * 2;

        await cdp.eval(`
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const numInp = ws?.querySelector('input[aria-label*="Numerator" i]');
            const denInp = ws?.querySelector('input[aria-label*="Denominator" i]');
            const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
            if (!numInp || !denInp || !btn) return;
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            setter?.call(numInp, '99');
            numInp.dispatchEvent(new Event('input', { bubbles: true }));
            setter?.call(denInp, '7');
            denInp.dispatchEvent(new Event('input', { bubbles: true }));
            btn.click();
          })()
        `);
        await waitForDomSettle();
        const afterWrong = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
        const leaked = new RegExp(`(?:answer\\s+is)\\s*${simpNum}/${simpDen}\\b`, 'i').test(afterWrong);

        const submitted = await cdp.eval<boolean>(`
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const wholeInp = ws?.querySelector('input[aria-label*="Whole" i]');
            const numInp = ws?.querySelector('input[aria-label*="Numerator" i]');
            const denInp = ws?.querySelector('input[aria-label*="Denominator" i]');
            const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
            if (!numInp || !denInp || !btn) return false;
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (wholeInp) {
              setter?.call(wholeInp, '');
              wholeInp.dispatchEvent(new Event('input', { bubbles: true }));
            }
            setter?.call(numInp, ${JSON.stringify(String(unsimpNum))});
            numInp.dispatchEvent(new Event('input', { bubbles: true }));
            setter?.call(denInp, ${JSON.stringify(String(unsimpDen))});
            denInp.dispatchEvent(new Event('input', { bubbles: true }));
            btn.click();
            return true;
          })()
        `);
        await waitForDomSettle();
        const afterMessy = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
        if (submitted && !leaked && /Solved[\s\S]{0,40}1\b|Equivalent|Exact/i.test(afterMessy) && consoleErrors.length === 0 && pageErrors.length === 0) {
          messyPass += 1;
        } else {
          messyFailures.push(`Unlike Fractions unsimplified (${unsimpNum}/${unsimpDen}): sub=${submitted}, leaked=${leaked}`);
        }
      }
    }

    recordProbe(
      {
        name: `All ${studioRoutes.length} studios live interactive Guided & Sprint sweep + messy inputs`,
        ok:
          interactivePassCount === studioRoutes.length &&
          interactiveFailures.length === 0 &&
          messyPass === 3,
        detail: `${interactivePassCount}/${studioRoutes.length} studios passed chaotic/choice probes; ${messyPass}/3 messy-input probes passed${[...interactiveFailures, ...messyFailures].length ? `; ${[...interactiveFailures, ...messyFailures].slice(0, 4).join(' | ')}` : ''}`,
      },
      '/interactive-sweep',
      '1366x768'
    );

    // ==================== P0-4: Student-Locked, Parameterized Routes, Unknown Hash & 404 ====================
    await setViewport(1280, 800, false);

    // 4a. Exit Ticket Student-Locked (&go=1) + in-tab hash mutation + answer submit
    resetCollectors('/exit-ticket?grade=k&u=gk-unit-1&n=3&s=202605&go=1', '1280x800');
    await coldNavigateUrl(`${baseUrl}/#/exit-ticket?grade=k&u=gk-unit-1&n=3&s=202605&go=1`);
    await auditCurrentDom(true);
    const exitLocked1 = await cdp.eval<{
      hasBuilder: boolean;
      hasPrintBtn: boolean;
      hasAnswerKeyBtn: boolean;
      hasScratchBtn: boolean;
      backAria: string;
    }>(`
      (() => {
        const text = document.body.innerText || '';
        const buttons = Array.from(document.querySelectorAll('button'));
        const hasBuilder = text.includes('Exit Ticket Builder');
        const hasPrintBtn = buttons.some((b) => /Print Exit Ticket/i.test(b.innerText || ''));
        const hasAnswerKeyBtn = buttons.some((b) => /Answer Key/i.test(b.innerText || ''));
        const hasScratchBtn = buttons.some((b) => /Scratch Pad/i.test(b.getAttribute('aria-label') || ''));
        const backBtn = document.querySelector('header button[aria-label^="Back"]');
        return {
          hasBuilder,
          hasPrintBtn,
          hasAnswerKeyBtn,
          hasScratchBtn,
          backAria: backBtn?.getAttribute('aria-label') || '',
        };
      })()
    `);
    // Mutate hash back to #/exit-ticket without &go=1 and verify it stays locked
    await cdp.eval(`window.location.hash = '#/exit-ticket';`);
    await waitForDomSettle();
    const stillLocked = await cdp.eval<boolean>(
      `!document.body.innerText.includes('Exit Ticket Builder')`
    );
    // Submit an answer (choice or numeric) to advance/show feedback
    const submittedExit = await cdp.eval<boolean>(`
      (() => {
        const choiceBtn = Array.from(document.querySelectorAll('main button')).find(
          (b) => !/Hint|Listen|Reset|Copy/i.test(b.innerText || '') && b.closest('[data-choices]')
        );
        if (choiceBtn) {
          choiceBtn.click();
          return true;
        }
        const input = document.querySelector('main input');
        const checkBtn = Array.from(document.querySelectorAll('main button')).find((b) => /^Check/i.test((b.innerText || '').trim()));
        if (input && checkBtn) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
          setter?.call(input, '5');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          checkBtn.click();
          return true;
        }
        const anyChoice = Array.from(document.querySelectorAll('main button')).find((b) => /^\\d+$/.test((b.innerText || '').trim()));
        if (anyChoice) {
          anyChoice.click();
          return true;
        }
        return false;
      })()
    `);
    await waitForDomSettle();
    const exitLockedOk =
      !exitLocked1.hasBuilder &&
      !exitLocked1.hasPrintBtn &&
      !exitLocked1.hasAnswerKeyBtn &&
      exitLocked1.hasScratchBtn &&
      exitLocked1.backAria.includes('Kindergarten') &&
      stillLocked &&
      submittedExit;
    recordProbe(
      {
        name: 'Exit Ticket student-locked (&go=1) & hash-lock',
        ok: exitLockedOk,
        detail: `builder=${exitLocked1.hasBuilder}, print=${exitLocked1.hasPrintBtn}, key=${exitLocked1.hasAnswerKeyBtn}, staysLocked=${stillLocked}, submitted=${submittedExit}`,
      },
      '/exit-ticket?go=1',
      '1280x800'
    );

    // 4b. Exit Ticket &go=1&pad=off hides Scratch Pad
    resetCollectors('/exit-ticket?go=1&pad=off', '1280x800');
    await coldNavigateUrl(`${baseUrl}/#/exit-ticket?grade=k&u=gk-unit-1&n=3&s=202605&go=1&pad=off`);
    const padHidden = await cdp.eval<boolean>(
      `!Array.from(document.querySelectorAll('header button')).some((b) => /Scratch Pad/i.test(b.getAttribute('aria-label') || ''))`
    );
    recordProbe(
      {
        name: 'Exit Ticket &pad=off hides Scratch Pad button',
        ok: padHidden,
        detail: `scratchPadButtonHidden=${padHidden}`,
      },
      '/exit-ticket?go=1&pad=off',
      '1280x800'
    );

    // 4c. Word Problem Studio &student=1&lang=es
    resetCollectors('/word-problems?student=1&lang=es', '1280x800');
    await coldNavigateUrl(
      `${baseUrl}/#/word-problems?grade=3&u=g3-unit-1&n=4&s=202605&theme=space&level=ell&lang=es&student=1`
    );
    await auditCurrentDom(true);
    const wpStudentCheck = await cdp.eval<{
      hasStudentBadge: boolean;
      hasPrintBtn: boolean;
      hasAnswerKeyBtn: boolean;
      cardCount: number;
    }>(`
      (() => {
        const text = document.body.innerText || '';
        const buttons = Array.from(document.querySelectorAll('button'));
        return {
          hasStudentBadge: text.includes('Student View'),
          hasPrintBtn: buttons.some((b) => /^Print$/i.test((b.innerText || '').trim())),
          hasAnswerKeyBtn: buttons.some((b) => /Answer Key/i.test(b.innerText || '')),
          cardCount: document.querySelectorAll('main article').length,
        };
      })()
    `);
    recordProbe(
      {
        name: 'Word Problem Studio student-locked (&student=1&lang=es)',
        ok:
          wpStudentCheck.hasStudentBadge &&
          !wpStudentCheck.hasPrintBtn &&
          !wpStudentCheck.hasAnswerKeyBtn &&
          wpStudentCheck.cardCount === 4,
        detail: JSON.stringify(wpStudentCheck),
      },
      '/word-problems?student=1',
      '1280x800'
    );

    // 4d. Parameterized /review-packet & /warm-up + back-links
    resetCollectors('/review-packet?grade=3', '1280x800');
    await coldNavigateUrl(`${baseUrl}/#/review-packet?grade=3&units=unit-1,unit-2&n=4&s=202605`);
    await auditCurrentDom(true);
    const rpCheck = await cdp.eval<{ backAria: string; problemCount: number }>(`
      (() => ({
        backAria: document.querySelector('header button[aria-label^="Back"]')?.getAttribute('aria-label') || '',
        problemCount: (document.body.innerText.match(/#\\d+/g) || []).length,
      }))()
    `);
    resetCollectors('/warm-up?grade=0&routine=wodb', '1280x800');
    await coldNavigateUrl(`${baseUrl}/#/warm-up?grade=0&unit=1&routine=wodb&v=1&t=3`);
    await auditCurrentDom(true);
    const wuParamCheck = await cdp.eval<{ backAria: string; hasWodb: boolean; timerText: string }>(`
      (() => ({
        backAria: document.querySelector('header button[aria-label^="Back"]')?.getAttribute('aria-label') || '',
        hasWodb: document.body.innerText.includes("Which One Doesn't Belong"),
        timerText: (document.body.innerText.match(/\\b3:00\\b/) || [''])[0],
      }))()
    `);
    recordProbe(
      {
        name: 'Parameterized /review-packet & /warm-up back-links',
        ok:
          rpCheck.backAria.includes('Grade 3') &&
          wuParamCheck.backAria.includes('Kindergarten') &&
          wuParamCheck.hasWodb &&
          wuParamCheck.timerText === '3:00',
        detail: `reviewBack="${rpCheck.backAria}", warmUpBack="${wuParamCheck.backAria}", timer="${wuParamCheck.timerText}"`,
      },
      '/review-packet+/warm-up',
      '1280x800'
    );

    // 4e. Unknown hash & 404 asset response
    resetCollectors('/nonexistent-route-xyz', '1280x800');
    await coldNavigateUrl(`${baseUrl}/#/nonexistent-route-xyz`);
    await auditCurrentDom(true);
    const launchFallbackOk = await cdp.eval<boolean>(
      `document.body.innerText.includes('Choose Your Grade Studio Hub')`
    );
    const res404 = await fetch(`${baseUrl}/assets/does-not-exist.js`);
    const body404 = await res404.text();
    const ok404 = res404.status === 404 && body404.includes('Page Not Found');
    recordProbe(
      {
        name: 'Unknown hash fallback & 404.html asset check',
        ok: launchFallbackOk && ok404,
        detail: `launchFallback=${launchFallbackOk}, status404=${res404.status}`,
      },
      '/nonexistent-route-xyz',
      '1280x800'
    );

    // ==================== P1-6 & R1-1: Shared Shell Interactive Probes ====================
    if (isDirectRun) console.log('[audit] P1-6: shared shell interactive probes...');
    await setViewport(1280, 800, false);
    resetCollectors('/division', '1280x800');
    await coldNavigateUrl(`${baseUrl}/#/division?mode=guided`);

    // Scratch Pad open + R1-1 poll until mounted, visible, width >= 180, height >= 180, zero overlap with main
    const scratchOpenTriggered = await cdp.eval<boolean>(`
      (() => {
        const btn = Array.from(document.querySelectorAll('header button')).find(
          (b) => /Scratch Pad/i.test(b.getAttribute('aria-label') || '')
        );
        if (!btn) return false;
        btn.click();
        return true;
      })()
    `);

    let scratchRectInfo: {
      ready: boolean;
      width: number;
      height: number;
      asideLeft: number;
      mainRight: number;
      sw: number;
      iw: number;
    } = { ready: false, width: 0, height: 0, asideLeft: 0, mainRight: 0, sw: 0, iw: 0 };

    const pollStart = Date.now();
    while (Date.now() - pollStart < 5000) {
      scratchRectInfo = await cdp.eval(`
        (() => {
          const aside = document.querySelector('aside[aria-label="Scratch pad"]');
          const main = document.querySelector('#app-shell-workspace > main, #app-shell-workspace > section');
          if (!aside || !main) {
            return { ready: false, width: 0, height: 0, asideLeft: 0, mainRight: 0, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
          }
          const style = window.getComputedStyle(aside);
          const ar = aside.getBoundingClientRect();
          const mr = main.getBoundingClientRect();
          const ready = style.display !== 'none' && ar.width >= 180 && ar.height >= 180;
          return {
            ready,
            width: Math.round(ar.width),
            height: Math.round(ar.height),
            asideLeft: Math.round(ar.left),
            mainRight: Math.round(mr.right),
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
          };
        })()
      `);
      if (scratchRectInfo.ready) break;
      await sleep(50);
    }
    await waitForDomSettle();

    const scratchShot = await cdp.capturePng('spot_division_scratchpad_1280x800.png');
    screenshots.push(scratchShot);
    const scratchSideOk =
      scratchOpenTriggered &&
      scratchRectInfo.ready &&
      scratchRectInfo.sw <= scratchRectInfo.iw + 1 &&
      scratchRectInfo.asideLeft >= scratchRectInfo.mainRight - 2;
    recordProbe(
      {
        name: 'Scratch Pad side-docking (1280x800)',
        ok: scratchSideOk,
        detail: `ready=${scratchRectInfo.ready}, size=${scratchRectInfo.width}x${scratchRectInfo.height}, asideLeft=${scratchRectInfo.asideLeft}, mainRight=${scratchRectInfo.mainRight}, sw=${scratchRectInfo.sw}/${scratchRectInfo.iw}`,
        screenshot: scratchShot,
      },
      '/division',
      '1280x800'
    );

    // Scratch Pad canvas draw + Undo/Redo/Clear + dock modes (left, bottom, float)
    const canvasDrawOk = await cdp.eval<boolean>(`
      (() => {
        const canvas = document.querySelector('aside[aria-label="Scratch pad"] canvas');
        if (!canvas) return false;
        const r = canvas.getBoundingClientRect();
        const x1 = r.left + 30, y1 = r.top + 30;
        const x2 = r.left + 90, y2 = r.top + 70;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: x1, clientY: y1 }));
        canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: x2, clientY: y2 }));
        canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: x2, clientY: y2 }));
        return true;
      })()
    `);
    await waitForDomSettle();
    const undoRedoClearOk = await cdp.eval<boolean>(`
      (() => {
        const undo = document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Undo last stroke"]');
        const redo = document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Redo stroke"]');
        const clear = document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Clear scratch pad"]');
        if (!undo || undo.disabled) return false;
        undo.click();
        return Boolean(redo && clear);
      })()
    `);
    await waitForDomSettle();
    const redoWorked = await cdp.eval<boolean>(`
      (() => {
        const redo = document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Redo stroke"]');
        const clear = document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Clear scratch pad"]');
        if (!redo || redo.disabled) return false;
        redo.click();
        clear?.click();
        return true;
      })()
    `);
    // Dock left, float, bottom + pair bottom-docked Scratch Pad with OnScreenKeypad
    await cdp.eval(`
      (() => {
        document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Dock scratch pad to left"]')?.click();
      })()
    `);
    await waitForDomSettle();
    const leftDockOk = await cdp.eval<boolean>(`
      (() => {
        const aside = document.querySelector('aside[aria-label="Scratch pad"]');
        const main = document.querySelector('#app-shell-workspace > main, #app-shell-workspace > section');
        if (!aside || !main) return false;
        return aside.getBoundingClientRect().right <= main.getBoundingClientRect().left + 2;
      })()
    `);
    await cdp.eval(`
      (() => {
        document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Float scratch pad window"]')?.click();
      })()
    `);
    await waitForDomSettle();
    const floatDockOk = await cdp.eval<boolean>(
      `Boolean(document.querySelector('aside[aria-label="Scratch pad"].scratch-dock-float'))`
    );
    await cdp.eval(`
      (() => {
        document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Dock scratch pad to bottom"]')?.click();
        const kBtn = Array.from(document.querySelectorAll('header button')).find((b) => /keypad/i.test(b.getAttribute('aria-label') || ''));
        if (kBtn && kBtn.getAttribute('aria-pressed') !== 'true') kBtn.click();
      })()
    `);
    await waitForSelector('aside[aria-label="On-screen number keypad"]');

    // Verify OnScreenKeypad + bottom-docked ScratchPad pairing & keypad input
    const keypadPairCheck = await cdp.eval<{
      keypadVisible: boolean;
      noOverlap: boolean;
      inViewport: boolean;
      inputWorked: boolean;
    }>(`
      (() => {
        const keypad = document.querySelector('aside[aria-label="On-screen number keypad"]');
        const scratch = document.querySelector('aside[aria-label="Scratch pad"]');
        if (!keypad || !scratch) return { keypadVisible: false, noOverlap: false, inViewport: false, inputWorked: false };
        const kr = keypad.getBoundingClientRect();
        const sr = scratch.getBoundingClientRect();
        const overlapX = Math.min(kr.right, sr.right) - Math.max(kr.left, sr.left);
        const overlapY = Math.min(kr.bottom, sr.bottom) - Math.max(kr.top, sr.top);
        const noOverlap = overlapX <= 2 || overlapY <= 2;
        const inViewport =
          kr.left >= -1 && kr.right <= window.innerWidth + 1 && kr.bottom <= window.innerHeight + 1 &&
          sr.left >= -1 && sr.right <= window.innerWidth + 1 && sr.bottom <= window.innerHeight + 1;

        const inp = document.querySelector('main input[type="text"], main input[type="number"], main input:not([type])');
        let inputWorked = false;
        if (inp) {
          inp.focus();
          const btn7 = Array.from(keypad.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').includes('Digit 7'));
          const btnBack = Array.from(keypad.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '') === 'Backspace');
          const btnClear = Array.from(keypad.querySelectorAll('button')).find((b) => /Clear/i.test(b.innerText || ''));
          btn7?.click();
          btn7?.click();
          btnBack?.click();
          btnClear?.click();
          inputWorked = Boolean(btn7 && btnBack && btnClear);
        } else {
          inputWorked = true;
        }
        return { keypadVisible: kr.width > 0 && kr.height > 0, noOverlap, inViewport, inputWorked };
      })()
    `);

    // Close keypad & scratch pad cleanly
    await cdp.eval(`
      (() => {
        document.querySelector('aside[aria-label="On-screen number keypad"] button[aria-label="Close touch keypad"]')?.click();
        document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Close scratch pad"]')?.click();
      })()
    `);
    await waitForDomSettle();

    recordProbe(
      {
        name: 'Scratch Pad draw/Undo/Redo/docks + OnScreenKeypad pairing (1280x800)',
        ok:
          canvasDrawOk &&
          undoRedoClearOk &&
          redoWorked &&
          leftDockOk &&
          floatDockOk &&
          keypadPairCheck.keypadVisible &&
          keypadPairCheck.noOverlap &&
          keypadPairCheck.inViewport &&
          keypadPairCheck.inputWorked,
        detail: `draw=${canvasDrawOk}, undoRedo=${undoRedoClearOk && redoWorked}, left=${leftDockOk}, float=${floatDockOk}, keypadPair=${JSON.stringify(keypadPairCheck)}`,
      },
      '/division',
      '1280x800'
    );

    // Scratch Pad Focus Mode check on /exit-ticket?go=1
    await coldNavigateUrl(`${baseUrl}/#/exit-ticket?grade=k&u=gk-unit-1&n=3&s=202605&go=1`);
    await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('header button')).find((b) => /Scratch Pad/i.test(b.getAttribute('aria-label') || ''));
        if (btn && btn.getAttribute('aria-pressed') !== 'true') btn.click();
      })()
    `);
    await waitForSelector('aside[aria-label="Scratch pad"]');
    const focusScratchCheck = await cdp.eval<{
      hasFocusGrid: boolean;
      hasFloatBtn: boolean;
      inkCount: number;
    }>(`
      (() => {
        const aside = document.querySelector('aside[aria-label="Scratch pad"]');
        if (!aside) return { hasFocusGrid: false, hasFloatBtn: true, inkCount: 0 };
        const hasFocusGrid = Boolean(aside.querySelector('.scratch-paper-grid-bg'));
        const hasFloatBtn = Boolean(aside.querySelector('button[aria-label="Float scratch pad window"]'));
        const inkCount = aside.querySelectorAll('[role="group"][aria-label="Ink colors"] button').length;
        return { hasFocusGrid, hasFloatBtn, inkCount };
      })()
    `);
    await cdp.eval(`document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Close scratch pad"]')?.click();`);
    recordProbe(
      {
        name: 'Scratch Pad Focus Mode on /exit-ticket?go=1',
        ok: focusScratchCheck.hasFocusGrid && !focusScratchCheck.hasFloatBtn && focusScratchCheck.inkCount === 2,
        detail: JSON.stringify(focusScratchCheck),
      },
      '/exit-ticket?go=1',
      '1280x800'
    );

    // Mobile 390x844: Tools tray + Keypad + Scratch Pad bottom sheet
    await setViewport(390, 844, true);
    resetCollectors('/division', '390x844');
    await navigateHash('/division?mode=guided');
    const mobileToolsCheck = await cdp.eval<{ trayOpened: boolean; gridCols: number }>(`
      (() => {
        const toggle = document.querySelector('header button[aria-label="Toggle classroom controls"]');
        if (!toggle) return { trayOpened: false, gridCols: 0 };
        toggle.click();
        return { trayOpened: true, gridCols: 0 };
      })()
    `);
    await waitForDomSettle();
    const mobileTrayGrid = await cdp.eval<{ trayVisible: boolean; cols: number }>(`
      (() => {
        const nav = Array.from(document.querySelectorAll('header nav[aria-label="Classroom controls"]')).find(
          (el) => window.getComputedStyle(el).display === 'grid'
        );
        if (!nav) return { trayVisible: false, cols: 0 };
        const cols = window.getComputedStyle(nav).gridTemplateColumns.split(' ').length;
        return { trayVisible: true, cols };
      })()
    `);
    // Open Scratch Pad from mobile tray & verify bottom sheet fits 390x844
    await cdp.eval(`
      (() => {
        const nav = Array.from(document.querySelectorAll('header nav[aria-label="Classroom controls"]')).find(
          (el) => window.getComputedStyle(el).display === 'grid'
        );
        const sp = Array.from(nav?.querySelectorAll('button') || []).find((b) => /Scratch Pad/i.test(b.innerText || ''));
        sp?.click();
      })()
    `);
    await waitForSelector('aside[aria-label="Scratch pad"]');
    const mobileScratchRect = await cdp.eval<{ ok: boolean; top: number; bottom: number }>(`
      (() => {
        const aside = document.querySelector('aside[aria-label="Scratch pad"]');
        if (!aside) return { ok: false, top: 0, bottom: 0 };
        const r = aside.getBoundingClientRect();
        return { ok: r.width >= 300 && r.height >= 180 && r.bottom <= window.innerHeight + 1, top: Math.round(r.top), bottom: Math.round(r.bottom) };
      })()
    `);
    await cdp.eval(`document.querySelector('aside[aria-label="Scratch pad"] button[aria-label="Close scratch pad"]')?.click();`);
    await waitForDomSettle();
    // Open OnScreenKeypad on 390x844
    await cdp.eval(`
      (() => {
        document.querySelector('header button[aria-label="Toggle classroom controls"]')?.click();
      })()
    `);
    await waitForDomSettle();
    await cdp.eval(`
      (() => {
        const nav = Array.from(document.querySelectorAll('header nav[aria-label="Classroom controls"]')).find(
          (el) => window.getComputedStyle(el).display === 'grid'
        );
        const kp = Array.from(nav?.querySelectorAll('button') || []).find((b) => /Keypad/i.test(b.innerText || ''));
        kp?.click();
      })()
    `);
    await waitForSelector('aside[aria-label="On-screen number keypad"]');
    const mobileKeypadOk = await cdp.eval<boolean>(`
      (() => {
        const kp = document.querySelector('aside[aria-label="On-screen number keypad"]');
        if (!kp) return false;
        const r = kp.getBoundingClientRect();
        return r.width >= 300 && r.height >= 150 && r.bottom <= window.innerHeight + 1;
      })()
    `);
    await cdp.eval(`document.querySelector('aside[aria-label="On-screen number keypad"] button[aria-label="Close touch keypad"]')?.click();`);
    recordProbe(
      {
        name: 'Mobile Tools tray, Scratch Pad bottom sheet & Keypad (390x844)',
        ok:
          mobileToolsCheck.trayOpened &&
          mobileTrayGrid.trayVisible &&
          mobileTrayGrid.cols === 2 &&
          mobileScratchRect.ok &&
          mobileKeypadOk,
        detail: `tray=${mobileTrayGrid.trayVisible}(${mobileTrayGrid.cols}cols), scratch=${mobileScratchRect.ok}, keypad=${mobileKeypadOk}`,
      },
      '/division',
      '390x844'
    );

    // K-2 Read Aloud, EarlyReaderToggle & SpeakButton
    await setViewport(1280, 800, false);
    resetCollectors('/gk/unit-1/counting-10', '1280x800');
    await navigateHash('/gk/unit-1/counting-10?mode=guided');
    const raBefore = await cdp.eval<string | null>(
      `Array.from(document.querySelectorAll('header button')).find((b) => /Read Aloud/i.test(b.getAttribute('aria-label') || ''))?.getAttribute('aria-pressed') ?? null`
    );
    await cdp.eval(
      `Array.from(document.querySelectorAll('header button')).find((b) => /Read Aloud/i.test(b.getAttribute('aria-label') || ''))?.click()`
    );
    await waitForDomSettle();
    const raAfter = await cdp.eval<string | null>(
      `Array.from(document.querySelectorAll('header button')).find((b) => /Read Aloud/i.test(b.getAttribute('aria-label') || ''))?.getAttribute('aria-pressed') ?? null`
    );
    await cdp.eval(
      `Array.from(document.querySelectorAll('header button')).find((b) => /Read Aloud/i.test(b.getAttribute('aria-label') || ''))?.click()`
    );
    const earlyBefore = await cdp.eval<string | null>(
      `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Early Reader/i.test(b.innerText || ''))?.getAttribute('aria-pressed') ?? null`
    );
    await cdp.eval(
      `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Early Reader/i.test(b.innerText || ''))?.click()`
    );
    await waitForDomSettle();
    const earlyAfter = await cdp.eval<string | null>(
      `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Early Reader/i.test(b.innerText || ''))?.getAttribute('aria-pressed') ?? null`
    );
    await cdp.eval(
      `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Early Reader/i.test(b.innerText || ''))?.click()`
    );
    await waitForDomSettle();
    const speakClicked = await cdp.eval<boolean>(`
      (() => {
        const speakBtn = Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Read to Me|Listen/i.test(b.innerText || ''));
        if (!speakBtn) return false;
        speakBtn.click();
        return true;
      })()
    `);
    await waitForDomSettle();
    const speechProbeOk = {
      earlyToggled: earlyBefore !== null && earlyAfter !== null && earlyBefore !== earlyAfter,
      readAloudToggled: raBefore !== null && raAfter !== null && raBefore !== raAfter,
      speakClicked,
    };
    recordProbe(
      {
        name: 'Read Aloud, EarlyReaderToggle & SpeakButton (K-2)',
        ok: speechProbeOk.earlyToggled && speechProbeOk.readAloudToggled && speechProbeOk.speakClicked && consoleErrors.length === 0 && pageErrors.length === 0,
        detail: JSON.stringify(speechProbeOk),
      },
      '/gk/unit-1/counting-10',
      '1280x800'
    );

    // CurriculumSearchBar on #/ and #/grade-3
    resetCollectors('/', '1280x800');
    await navigateHash('/');
    const searchLaunchOk = await cdp.eval<boolean>(`
      (() => {
        const inp = document.querySelector('input[aria-label="Search standards, skills, or studios"]');
        if (!inp) return false;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        setter?.call(inp, '5.NBT.B.6');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()
    `);
    await waitForDomSettle();
    const searchMatchedLaunch = await cdp.eval<boolean>(
      `document.body.innerText.includes('Box Division Studio')`
    );
    await navigateHash('/grade-3');
    await cdp.eval(`
      (() => {
        const inp = document.querySelector('input[aria-label="Search standards, skills, or studios"]');
        if (!inp) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        setter?.call(inp, '5.NBT.B.6');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      })()
    `);
    await waitForDomSettle();
    const crossGradeBannerOk = await cdp.eval<boolean>(
      `document.body.innerText.includes('found in other grades')`
    );
    recordProbe(
      {
        name: 'CurriculumSearchBar live match & cross-grade banner',
        ok: searchLaunchOk && searchMatchedLaunch && crossGradeBannerOk,
        detail: `launchMatch=${searchMatchedLaunch}, crossGradeBanner=${crossGradeBannerOk}`,
      },
      '/#/grade-3',
      '1280x800'
    );

    // WarmUpPage routine tabs, timer Start/Pause/Reset & Reveal Answer/Hide Answer
    resetCollectors('/warm-up', '1280x800');
    await navigateHash('/warm-up');
    const routinesCount = await cdp.eval<number>(`
      (() => {
        const routineTabs = Array.from(document.querySelectorAll('[role="tablist"][aria-label="Number Talk routine"] [role="tab"]'));
        for (const t of routineTabs) t.click();
        return routineTabs.length;
      })()
    `);
    await waitForDomSettle();
    const startClicked = await cdp.eval<boolean>(`
      (() => {
        const startBtn = Array.from(document.querySelectorAll('main aside button')).find((b) => /Start/i.test(b.innerText || ''));
        startBtn?.click();
        return Boolean(startBtn);
      })()
    `);
    await waitForDomSettle();
    const timerToggled = startClicked && await cdp.eval<boolean>(`
      (() => {
        const pauseBtn = Array.from(document.querySelectorAll('main aside button')).find((b) => /Pause/i.test(b.innerText || ''));
        pauseBtn?.click();
        const resetBtn = Array.from(document.querySelectorAll('main aside button')).find((b) => /Reset/i.test(b.innerText || ''));
        resetBtn?.click();
        return Boolean(pauseBtn);
      })()
    `);
    await waitForDomSettle();
    const revClicked = await cdp.eval<boolean>(`
      (() => {
        const revBtn = Array.from(document.querySelectorAll('main button')).find((b) => /Reveal Answer/i.test(b.innerText || ''));
        revBtn?.click();
        return Boolean(revBtn);
      })()
    `);
    await waitForDomSettle();
    const revealToggled = revClicked && await cdp.eval<boolean>(`
      (() => {
        const hideBtn = Array.from(document.querySelectorAll('main button')).find((b) => /Hide Answer/i.test(b.innerText || ''));
        hideBtn?.click();
        return Boolean(hideBtn);
      })()
    `);
    const warmUpProbe = { routinesCount, timerToggled, revealToggled };
    recordProbe(
      {
        name: 'WarmUpPage routines, timer & Reveal/Hide Answer',
        ok: warmUpProbe.routinesCount === 4 && warmUpProbe.timerToggled && warmUpProbe.revealToggled,
        detail: JSON.stringify(warmUpProbe),
      },
      '/warm-up',
      '1280x800'
    );

    // Class Display scaling at 1024x768
    await setViewport(1024, 768, false);
    resetCollectors('/division', '1024x768');
    await navigateHash('/division');
    const cdClicked = await cdp.eval<boolean>(`
      (() => {
        const btn = Array.from(document.querySelectorAll('header button')).find(
          (b) => /Class Display/i.test(b.getAttribute('aria-label') || '')
        );
        if (!btn) return false;
        btn.click();
        return true;
      })()
    `);
    await waitForDomSettle();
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
    await auditCurrentDom(true);
    await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('header button')).find(
          (b) => /Class Display/i.test(b.getAttribute('aria-label') || '')
        );
        if (btn && document.documentElement.classList.contains('class-display')) btn.click();
      })()
    `);
    await waitForDomSettle();
    recordProbe(
      {
        name: 'Class Display scaling (1024x768)',
        ok: cdClicked && cdMetrics.toggled && cdMetrics.rootPx >= 19 && cdMetrics.sw <= cdMetrics.iw + 1,
        detail: `toggled=${cdMetrics.toggled}, rootFontSize=${cdMetrics.rootPx}px, scrollWidth=${cdMetrics.sw}/${cdMetrics.iw}`,
      },
      '/division',
      '1024x768'
    );

    // ==================== P1-7: Portaled Modals Verification ====================
    // 1. SchoolApprovalModal at 1440x900 & 390x844
    let schoolModalOk = true;
    const schoolDetails: string[] = [];
    for (const [vpLabel, width, height, mobile] of [
      ['1440x900', 1440, 900, false],
      ['390x844', 390, 844, true],
    ] as const) {
      await setViewport(width, height, mobile);
      resetCollectors('/', vpLabel);
      await navigateHash('/');
      await cdp.eval(`
        (() => {
          const btn = Array.from(document.querySelectorAll('main button')).find((b) => /For Teachers & School IT/i.test(b.innerText || ''));
          btn?.click();
        })()
      `);
      const schoolMounted = await waitForSelector('[role="dialog"][aria-labelledby="approval-modal-title"]');
      let modalState = {
        open: false,
        modalLock: false,
        tabsTested: 0,
        gradeTabsTested: 0,
        overflow: true,
      };
      if (schoolMounted) {
        const tabsTested = await cdp.eval<number>(`
          (() => {
            const dialog = document.querySelector('[role="dialog"][aria-labelledby="approval-modal-title"]');
            if (!dialog) return 0;
            const tabs = Array.from(dialog.querySelectorAll('[role="tablist"][aria-label="Approval packet sections"] [role="tab"]'));
            const stdTab = tabs.find((t) => /Standards/i.test(t.innerText || ''));
            stdTab?.click();
            return tabs.length;
          })()
        `);
        await waitForDomSettle();
        modalState = await cdp.eval(`
          (() => {
            const dialog = document.querySelector('[role="dialog"][aria-labelledby="approval-modal-title"]');
            if (!dialog) return { open: false, modalLock: false, tabsTested: 0, gradeTabsTested: 0, overflow: true };
            const gradeTabs = Array.from(dialog.querySelectorAll('[role="tablist"][aria-label="Select grade standards"] [role="tab"]'));
            for (const g of gradeTabs) g.click();
            const tabs = Array.from(dialog.querySelectorAll('[role="tablist"][aria-label="Approval packet sections"] [role="tab"]'));
            for (const t of tabs) t.click();
            return {
              open: true,
              modalLock: document.documentElement.classList.contains('modal-open'),
              tabsTested: ${tabsTested},
              gradeTabsTested: gradeTabs.length,
              overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            };
          })()
        `);
      }
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await waitForDomSettle();
      const closedCleanly = await cdp.eval<boolean>(
        `!document.querySelector('[role="dialog"][aria-labelledby="approval-modal-title"]') && !document.documentElement.classList.contains('modal-open')`
      );
      if (!modalState.open || !modalState.modalLock || modalState.tabsTested !== 3 || modalState.gradeTabsTested !== 6 || modalState.overflow || !closedCleanly) {
        schoolModalOk = false;
      }
      schoolDetails.push(`${vpLabel}:${JSON.stringify({ ...modalState, closedCleanly })}`);
    }
    recordProbe(
      {
        name: 'SchoolApprovalModal (1440x900 & 390x844)',
        ok: schoolModalOk,
        detail: schoolDetails.join(' | '),
      },
      '/',
      '1440x900+390x844'
    );

    // 2. MathGlossaryModal at 1024x768 (with Class Display) & 390x844
    let glossaryModalOk = true;
    const glossaryDetails: string[] = [];
    for (const [vpLabel, width, height, mobile] of [
      ['1024x768', 1024, 768, false],
      ['390x844', 390, 844, true],
    ] as const) {
      await setViewport(width, height, mobile);
      resetCollectors('/', vpLabel);
      await navigateHash('/');
      if (!mobile) {
        await cdp.eval(`
          (() => {
            const cd = Array.from(document.querySelectorAll('header button')).find((b) => /Class Display/i.test(b.getAttribute('aria-label') || ''));
            if (cd && !document.documentElement.classList.contains('class-display')) cd.click();
          })()
        `);
        await waitForDomSettle();
        await cdp.eval(`
          (() => {
            const gl = Array.from(document.querySelectorAll('header button')).find((b) => /glossary/i.test(b.getAttribute('aria-label') || ''));
            gl?.click();
          })()
        `);
      } else {
        await cdp.eval(`document.querySelector('header button[aria-label="Toggle classroom controls"]')?.click();`);
        await waitForDomSettle();
        await cdp.eval(`
          (() => {
            const nav = Array.from(document.querySelectorAll('header nav[aria-label="Classroom controls"]')).find(
              (el) => window.getComputedStyle(el).display === 'grid'
            );
            const gl = Array.from(nav?.querySelectorAll('button') || []).find((b) => /Glossary/i.test(b.innerText || ''));
            gl?.click();
          })()
        `);
      }
      const glMounted = await waitForSelector('[role="dialog"][aria-labelledby="glossary-modal-title"]');
      let glState = {
        open: false,
        enMatch: false,
        esMatch: false,
        overflow: true,
        rootPx: 16,
      };
      if (glMounted) {
        await cdp.eval(`
          (() => {
            const inp = document.getElementById('glossary-search-input');
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            setter?.call(inp, 'quotient');
            inp?.dispatchEvent(new Event('input', { bubbles: true }));
          })()
        `);
        await waitForDomSettle();
        const enMatch = await cdp.eval<boolean>(`
          (() => {
            const dialog = document.querySelector('[role="dialog"][aria-labelledby="glossary-modal-title"]');
            return Boolean(dialog && /quotient/i.test(dialog.innerText));
          })()
        `);
        await cdp.eval(`
          (() => {
            const inp = document.getElementById('glossary-search-input');
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            setter?.call(inp, 'cociente');
            inp?.dispatchEvent(new Event('input', { bubbles: true }));
          })()
        `);
        await waitForDomSettle();
        const esMatch = await cdp.eval<boolean>(`
          (() => {
            const dialog = document.querySelector('[role="dialog"][aria-labelledby="glossary-modal-title"]');
            return Boolean(dialog && /cociente/i.test(dialog.innerText));
          })()
        `);
        glState = await cdp.eval(`
          (() => {
            const dialog = document.querySelector('[role="dialog"][aria-labelledby="glossary-modal-title"]');
            const inp = document.getElementById('glossary-search-input');
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            setter?.call(inp, '');
            inp?.dispatchEvent(new Event('input', { bubbles: true }));
            const gradeTab = dialog?.querySelector('[role="tablist"][aria-label="Filter glossary by grade"] [role="tab"]:nth-child(2)');
            gradeTab?.click();
            return {
              open: Boolean(dialog),
              enMatch: ${enMatch},
              esMatch: ${esMatch},
              overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
              rootPx: parseFloat(window.getComputedStyle(document.documentElement).fontSize),
            };
          })()
        `);
      }
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await waitForDomSettle();
      if (!mobile) {
        await cdp.eval(`
          (() => {
            const cd = Array.from(document.querySelectorAll('header button')).find((b) => /Class Display/i.test(b.getAttribute('aria-label') || ''));
            if (cd && document.documentElement.classList.contains('class-display')) cd.click();
          })()
        `);
      }
      if (!glState.open || !glState.enMatch || !glState.esMatch || glState.overflow || (!mobile && glState.rootPx < 19)) {
        glossaryModalOk = false;
      }
      glossaryDetails.push(`${vpLabel}:${JSON.stringify(glState)}`);
    }
    recordProbe(
      {
        name: 'MathGlossaryModal (1024x768 Class Display & 390x844)',
        ok: glossaryModalOk,
        detail: glossaryDetails.join(' | '),
      },
      '/',
      '1024x768+390x844'
    );

    // 3. QrShareModal at 1280x800 & 390x844
    let qrModalOk = true;
    const qrDetails: string[] = [];
    for (const [vpLabel, width, height, mobile] of [
      ['1280x800', 1280, 800, false],
      ['390x844', 390, 844, true],
    ] as const) {
      await setViewport(width, height, mobile);
      resetCollectors('/division', vpLabel);
      await navigateHash('/division');
      if (!mobile) {
        await cdp.eval(`document.querySelector('header button[aria-label="Show QR code for this lesson"]')?.click();`);
      } else {
        await cdp.eval(`document.querySelector('header button[aria-label="Toggle classroom controls"]')?.click();`);
        await waitForDomSettle();
        await cdp.eval(`
          (() => {
            const nav = Array.from(document.querySelectorAll('header nav[aria-label="Classroom controls"]')).find(
              (el) => window.getComputedStyle(el).display === 'grid'
            );
            const qr = Array.from(nav?.querySelectorAll('button') || []).find((b) => /QR Code/i.test(b.innerText || ''));
            qr?.click();
          })()
        `);
      }
      await waitForDomSettle();
      const qrState = await cdp.eval<{ open: boolean; svgW: number; svgH: number; copiedText: boolean; overflow: boolean }>(`
        (() => {
          const dialog = document.querySelector('[role="dialog"][aria-labelledby="qr-share-modal-title"]');
          const svg = dialog?.querySelector('svg[role="img"]');
          const copyBtn = Array.from(dialog?.querySelectorAll('button') || []).find((b) => /Copy Link/i.test(b.innerText || ''));
          copyBtn?.click();
          const sr = svg ? svg.getBoundingClientRect() : { width: 0, height: 0 };
          return {
            open: Boolean(dialog),
            svgW: Math.round(sr.width),
            svgH: Math.round(sr.height),
            copiedText: Boolean(copyBtn),
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          };
        })()
      `);
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await waitForDomSettle();
      const qrClosed = await cdp.eval<boolean>(
        `!document.querySelector('[role="dialog"][aria-labelledby="qr-share-modal-title"]')`
      );
      if (!qrState.open || qrState.svgW < 100 || qrState.svgH < 100 || !qrState.copiedText || qrState.overflow || !qrClosed) {
        qrModalOk = false;
      }
      qrDetails.push(`${vpLabel}:${JSON.stringify({ ...qrState, qrClosed })}`);
    }
    recordProbe(
      {
        name: 'QrShareModal (1280x800 & 390x844)',
        ok: qrModalOk,
        detail: qrDetails.join(' | '),
      },
      '/division',
      '1280x800+390x844'
    );

    // ==================== P1-8: @media print Verification ====================
    await setViewport(816, 1056, false);

    interface PrintTarget {
      label: string;
      route: string;
      preTrigger?: string;
      waitForSelectorBeforePrint?: string;
      openTrigger: string;
      expectTexts: string[];
      isCardlessSummary?: boolean;
      useColdNav?: boolean;
    }

    const worksheetPrintTargets: PrintTarget[] = getModulesByCapability('hasWorksheet').map((mod) => ({
      label: `Unit Studio (${mod.path})`,
      route: mod.path,
      openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print Worksheet/i.test(b.innerText || ''))?.click();`,
      expectTexts: ['Answer Key'],
    }));

    const nonWorksheetPrintTargets: PrintTarget[] = getModulesByCapability('hasPrintLayout')
      .filter((mod) => !mod.capabilities.hasWorksheet)
      .map((mod) => {
        if (mod.path === '/exit-ticket') {
          return {
            label: 'Exit Ticket (/exit-ticket)',
            route: mod.path,
            openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print Exit Ticket/i.test(b.innerText || ''))?.click();`,
            expectTexts: ['Teacher Answer Key'],
            useColdNav: true,
          };
        }
        if (mod.path === '/review-packet') {
          return {
            label: 'Review Packet (/review-packet)',
            route: mod.path,
            openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print Packet/i.test(b.innerText || ''))?.click();`,
            expectTexts: ['Teacher Answer Key'],
            useColdNav: true,
          };
        }
        if (mod.path === '/word-problems') {
          return {
            label: 'Word Problems (/word-problems)',
            route: mod.path,
            openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /^Print$/i.test((b.innerText || '').trim()))?.click();`,
            expectTexts: ['Teacher Answer Key'],
            useColdNav: true,
          };
        }
        return {
          label: `${mod.title} (${mod.path})`,
          route: mod.path,
          openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print(?:\\s+(?:Summary|Page|Sheet))?$/i.test((b.innerText || '').trim()) || /Print/i.test(b.innerText || ''))?.click();`,
          expectTexts: [],
          useColdNav: true,
        };
      });

    // ==================== P1-8: @media print Verification ====================
    if (isDirectRun) console.log(`[audit] P1-8: @media print probes (${worksheetPrintTargets.length} worksheet studios + ${nonWorksheetPrintTargets.length + 1} print surfaces)...`);

    const printTargets: PrintTarget[] = [
      ...worksheetPrintTargets,
      ...nonWorksheetPrintTargets,
      {
        label: 'Exit Ticket Max Preset (n=5, Grade 3)',
        route: '/exit-ticket?grade=3&u=g3-unit-2&n=5&s=202605',
        openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print Exit Ticket/i.test(b.innerText || ''))?.click();`,
        expectTexts: ['Teacher Answer Key'],
        useColdNav: true,
      },
      {
        label: 'Exit Ticket K-2 Tall Manipulatives (grade=0, gk-unit-1, n=5)',
        route: '/exit-ticket?grade=0&u=gk-unit-1&n=5&s=202605',
        openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print Exit Ticket/i.test(b.innerText || ''))?.click();`,
        expectTexts: ['Teacher Answer Key'],
        useColdNav: true,
      },
      {
        label: 'Review Packet Max Preset (n=8, Grade 5)',
        route: '/review-packet?grade=5&units=unit-1,unit-2,unit-3,unit-7&n=8&s=202605',
        openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /Print Packet/i.test(b.innerText || ''))?.click();`,
        expectTexts: ['Teacher Answer Key'],
        useColdNav: true,
      },
      {
        label: 'Word Problems Max Preset (n=6, Spanish)',
        route: '/word-problems?grade=3&u=g3-unit-6&n=6&s=202605&theme=space&level=ell&lang=es',
        openTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /^Print$/i.test((b.innerText || '').trim()))?.click();`,
        expectTexts: ['Teacher Answer Key'],
        useColdNav: true,
      },
      {
        label: 'SchoolApprovalModal (ItSummaryPrintSheet)',
        route: '/',
        preTrigger: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /For Teachers & School IT/i.test(b.innerText || ''))?.click();`,
        waitForSelectorBeforePrint: '[role="dialog"][aria-labelledby="approval-modal-title"]',
        openTrigger: `
          const dlg = document.querySelector('[role="dialog"][aria-labelledby="approval-modal-title"]');
          Array.from(dlg?.querySelectorAll('button') || []).find((b) => /Print 1-Page IT Summary/i.test(b.innerText || ''))?.click();
        `,
        expectTexts: ['School IT & Privacy Approval Summary', 'CCSS Curriculum Alignment'],
        isCardlessSummary: true,
        useColdNav: true,
      },
    ];

    let printPass = 0;
    const printFailures: string[] = [];
    for (const target of printTargets) {
      resetCollectors(target.route, 'print');
      if (target.useColdNav) {
        await coldNavigateUrl(`${baseUrl}/#${target.route}`);
      } else {
        await navigateHash(target.route);
      }

      if (target.preTrigger) {
        await cdp.eval(target.preTrigger);
        if (target.waitForSelectorBeforePrint) {
          await waitForSelector(target.waitForSelectorBeforePrint);
        }
      }

      // Stub window.print and hold short <= 1000ms unmount timers during print inspection
      await cdp.eval(`
        (() => {
          window.__origPrint = window.print;
          window.__origSetTimeout = window.setTimeout;
          window.__heldTimeouts = [];
          window.print = () => { window.__printCalled = true; };
          window.setTimeout = (fn, delay, ...args) => {
            if (typeof delay === 'number' && delay <= 1000 && typeof fn === 'function') {
              window.__heldTimeouts.push(() => fn(...args));
              return window.__heldTimeouts.length;
            }
            return window.__origSetTimeout.call(window, fn, delay, ...args);
          };
          ${target.openTrigger}
        })()
      `);

      // Wait for #print-worksheet-root
      for (let i = 0; i < 40; i++) {
        const mounted = await cdp.eval<boolean>(`Boolean(document.getElementById('print-worksheet-root'))`);
        if (mounted) break;
        await sleep(25);
      }

      await cdp.send('Emulation.setEmulatedMedia', { media: 'print' });
      await waitForDomSettle();

      const printMetrics = await cdp.eval<{
        hasRoot: boolean;
        rootVisible: boolean;
        shellHidden: boolean;
        textMatches: boolean;
        docOverflow: boolean;
        rightOverflowIssues: string[];
        clipIssues: string[];
        svgTextIssues: string[];
        verticalOverlapIssues: string[];
        heightIssues: string[];
      }>(`
        (() => {
          const root = document.getElementById('print-worksheet-root');
          const shell = document.getElementById('app-shell');
          if (!root || !shell) {
            return {
              hasRoot: false,
              rootVisible: false,
              shellHidden: false,
              textMatches: false,
              docOverflow: true,
              rightOverflowIssues: [],
              clipIssues: [],
              svgTextIssues: [],
              verticalOverlapIssues: [],
              heightIssues: [],
            };
          }
          const rootDisplay = window.getComputedStyle(root).display;
          const shellDisplay = window.getComputedStyle(shell).display;
          const txt = (root.innerText || '').toLowerCase();
          const expected = ${JSON.stringify(target.expectTexts)};
          const textMatches = expected.every((s) => txt.includes(s.toLowerCase()));
          const rootRect = root.getBoundingClientRect();
          const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;

          const rightOverflowIssues = [];
          const clipIssues = [];
          const svgTextIssues = [];
          const verticalOverlapIssues = [];
          const heightIssues = [];

          // 1. Visible SVG <text> containment & pairwise collision (no short-tick exemption)
          const svgs = Array.from(root.querySelectorAll('svg'));
          for (let sIdx = 0; sIdx < svgs.length; sIdx++) {
            const svg = svgs[sIdx];
            const ss = window.getComputedStyle(svg);
            if (ss.display === 'none' || ss.visibility === 'hidden') continue;
            const svgRect = svg.getBoundingClientRect();
            if (svgRect.width <= 0 || svgRect.height <= 0) continue;
            if (svgRect.right > rootRect.right + 2) {
              rightOverflowIssues.push('svg#' + sIdx + ' right=' + Math.round(svgRect.right) + '>' + Math.round(rootRect.right));
            }
            const textBoxes = [];
            for (const t of svg.querySelectorAll('text')) {
              const ts = window.getComputedStyle(t);
              if (ts.display === 'none' || ts.visibility === 'hidden') continue;
              const tVal = (t.textContent || '').trim();
              if (!tVal) continue;
              const tr = t.getBoundingClientRect();
              if (tr.width <= 0 || tr.height <= 0) continue;
              if (
                tr.left < svgRect.left - 2 ||
                tr.right > svgRect.right + 2 ||
                tr.top < svgRect.top - 2 ||
                tr.bottom > svgRect.bottom + 2
              ) {
                svgTextIssues.push('escape "' + tVal.slice(0, 20) + '" in svg#' + sIdx);
              }
              textBoxes.push({ tVal, r: tr });
            }
            for (let i = 0; i < textBoxes.length; i++) {
              for (let j = i + 1; j < textBoxes.length; j++) {
                const a = textBoxes[i];
                const b = textBoxes[j];
                const overlapW = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                const overlapH = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                if (overlapW > 2 && overlapH > 2) {
                  svgTextIssues.push('overlap "' + a.tVal.slice(0, 14) + '" & "' + b.tVal.slice(0, 14) + '" (' + Math.round(overlapW) + 'x' + Math.round(overlapH) + ')');
                }
              }
            }
          }

          // 2. HTML <td>, <th>, badges, tables, and .print-card horizontal clip & right-edge overflow
          const checkNodes = root.querySelectorAll('td, th, table, .print-card, .print-swatch, span[class*="rounded"], div[class*="rounded"]');
          for (const el of checkNodes) {
            const es = window.getComputedStyle(el);
            if (es.display === 'none' || es.visibility === 'hidden') continue;
            const er = el.getBoundingClientRect();
            if (er.width <= 0 || er.height <= 0) continue;
            const label = (el.tagName.toLowerCase() + ':' + (el.innerText || el.textContent || '').trim().slice(0, 24)).replace(/\\s+/g, ' ');
            if (er.right > rootRect.right + 2) {
              rightOverflowIssues.push(label + ' right=' + Math.round(er.right) + '>' + Math.round(rootRect.right));
            }
            const isTargetClip =
              el.tagName === 'TD' ||
              el.tagName === 'TH' ||
              el.classList.contains('print-card') ||
              el.classList.contains('print-swatch') ||
              el.tagName === 'SPAN';
            if (isTargetClip && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) {
              clipIssues.push(label + ' sw=' + el.scrollWidth + '>cw=' + el.clientWidth);
            }
          }

          // 3. Sibling table rows & .print-card vertical overlap + single-page height cap
          for (const table of root.querySelectorAll('table')) {
            for (const sec of table.querySelectorAll('thead, tbody')) {
              const rows = Array.from(sec.children).filter((c) => c.tagName === 'TR');
              for (let i = 1; i < rows.length; i++) {
                const prev = rows[i - 1].getBoundingClientRect();
                const next = rows[i].getBoundingClientRect();
                if (prev.height > 0 && next.height > 0 && prev.bottom > next.top + 2) {
                  verticalOverlapIssues.push('table row overlap ' + Math.round(prev.bottom) + '>' + Math.round(next.top));
                }
              }
            }
          }

          const cards = Array.from(root.querySelectorAll('.print-card'));
          const cardsByParent = new Map();
          for (const card of cards) {
            const cr = card.getBoundingClientRect();
            if (cr.height > 900) {
              heightIssues.push('print-card height=' + Math.round(cr.height) + '>900');
            }
            const parent = card.parentElement;
            if (!cardsByParent.has(parent)) cardsByParent.set(parent, []);
            cardsByParent.get(parent).push(cr);
          }
          for (const list of cardsByParent.values()) {
            for (let i = 0; i < list.length; i++) {
              for (let j = i + 1; j < list.length; j++) {
                const a = list[i];
                const b = list[j];
                const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                if (overlapX > 2 && a.bottom > b.top + 2 && b.bottom > a.top + 2) {
                  verticalOverlapIssues.push('print-card vertical overlap');
                }
              }
            }
          }

          if (${Boolean(target.isCardlessSummary)}) {
            if (rootRect.height > 960) {
              heightIssues.push('ItSummaryPrintSheet height=' + Math.round(rootRect.height) + '>960');
            }
          }

          return {
            hasRoot: true,
            rootVisible: rootDisplay !== 'none',
            shellHidden: shellDisplay === 'none',
            textMatches,
            docOverflow,
            rightOverflowIssues: rightOverflowIssues.slice(0, 4),
            clipIssues: clipIssues.slice(0, 4),
            svgTextIssues: svgTextIssues.slice(0, 4),
            verticalOverlapIssues: verticalOverlapIssues.slice(0, 4),
            heightIssues: heightIssues.slice(0, 4),
          };
        })()
      `);

      const pdfRes = await cdp.send('Page.printToPDF', {
        preferCSSPageSize: true,
        printBackground: true,
      });
      const pdfBuf = Buffer.from(String(pdfRes.data ?? ''), 'base64');
      const hasPdfHeader = pdfBuf.subarray(0, 5).toString('ascii') === '%PDF-';
      const printedPageCount = (pdfBuf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
      const expectedPages = target.isCardlessSummary ? 1 : 2;
      const pageCountOk = hasPdfHeader && printedPageCount === expectedPages;

      const targetOk =
        pageCountOk &&
        printMetrics.hasRoot &&
        printMetrics.rootVisible &&
        printMetrics.shellHidden &&
        printMetrics.textMatches &&
        !printMetrics.docOverflow &&
        printMetrics.rightOverflowIssues.length === 0 &&
        printMetrics.clipIssues.length === 0 &&
        printMetrics.svgTextIssues.length === 0 &&
        printMetrics.verticalOverlapIssues.length === 0 &&
        printMetrics.heightIssues.length === 0;

      if (!targetOk) {
        const failShot = await cdp.capturePng(`fail_print_${slugForRoute(target.route)}.png`);
        screenshots.push(failShot);
        if (!pageCountOk) {
          issues.push({
            severity: 'P1',
            kind: 'print-page-count',
            route: target.route,
            viewport: 'print',
            message: `${target.label}: Page.printToPDF produced ${printedPageCount} page(s), expected ${expectedPages} (pdfHeader=${hasPdfHeader})`,
            screenshot: failShot,
          });
        }
        printFailures.push(`${target.label} (pages=${printedPageCount}/${expectedPages}): ${JSON.stringify(printMetrics)}`);
      } else {
        printPass += 1;
      }

      await cdp.send('Emulation.setEmulatedMedia', { media: '' });
      await cdp.eval(`
        (() => {
          for (const cb of (window.__heldTimeouts || [])) {
            try { cb(); } catch {}
          }
          window.__heldTimeouts = [];
          window.dispatchEvent(new Event('afterprint'));
          if (window.__origPrint) window.print = window.__origPrint;
          if (window.__origSetTimeout) window.setTimeout = window.__origSetTimeout;
        })()
      `);
      await waitForDomSettle();

      if (target.waitForSelectorBeforePrint) {
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        await waitForDomSettle();
      }
    }
    recordProbe(
      {
        name: `@media print verification across all ${printTargets.length} printable surfaces`,
        ok: printPass === printTargets.length,
        detail: `${printPass}/${printTargets.length} print surfaces passed${printFailures.length ? `; ${printFailures.slice(0, 20).join(' | ')}` : ''}`,
      },
      '/print',
      'print'
    );

    // ==================== R4: Automated WCAG 2.1 AA / Section 508 & Keyboard Focus Audit ====================
    if (isDirectRun) console.log('[audit] R4: axe-core WCAG 2.1 AA / Section 508 & keyboard focus audit...');

    const runAxeAudit = async (route: string, viewport: string): Promise<Array<{ id: string; impact: string; nodes: string[] }>> => {
      await sleep(420);
      const hasAxe = await cdp!.eval<boolean>(`typeof window.axe !== 'undefined'`);
      if (!hasAxe) {
        const injectRes = await cdp!.send('Runtime.evaluate', {
          expression: `${axeMinJs}; typeof window.axe;`,
          returnByValue: true,
        });
        const ex = injectRes.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined;
        if (ex) {
          throw new Error(`Failed to evaluate axe-core via CDP: ${ex.exception?.description ?? ex.text ?? 'unknown'}`);
        }
      }
      const violations = await cdp!.eval<Array<{ id: string; impact: string; nodes: string[] }>>(`
        (async () => {
          const wcagRes = await window.axe.run(document, {
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'section508'],
            },
          });
          const headingRes = await window.axe.run(document, {
            runOnly: {
              type: 'rule',
              values: ['heading-order', 'page-has-heading-one'],
            },
          });
          const combined = [...wcagRes.violations, ...headingRes.violations];
          return combined.map((v) => ({
            id: v.id,
            impact: v.impact || 'unknown',
            nodes: v.nodes.slice(0, 3).map((n) => (Array.isArray(n.target) ? n.target.join(' ') : String(n.target))),
          }));
        })()
      `);
      for (const v of violations) {
        issues.push({
          severity: 'P1',
          kind: 'a11y-violation',
          route,
          viewport,
          message: `axe [${v.id}] (${v.impact}): ${v.nodes.join(', ')}`,
        });
      }
      return violations;
    };

    const dispatchTab = async (shift = false) => {
      const modifiers = shift ? 8 : 0;
      await cdp!.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Tab',
        code: 'Tab',
        windowsVirtualKeyCode: 9,
        nativeVirtualKeyCode: 9,
        modifiers,
      });
      await cdp!.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Tab',
        code: 'Tab',
        windowsVirtualKeyCode: 9,
        nativeVirtualKeyCode: 9,
        modifiers,
      });
      await waitForDomSettle();
    };

    let a11yChecks = 0;
    let a11yPasses = 0;
    const a11yFailures: string[] = [];

    const checkAxeTarget = async (label: string, route: string, viewport: string) => {
      a11yChecks += 1;
      const violations = await runAxeAudit(route, viewport);
      if (violations.length === 0) {
        a11yPasses += 1;
      } else {
        a11yFailures.push(
          `${label} (${viewport}): ${violations.map((v) => `${v.id}[${v.nodes[0] ?? ''}]`).join('; ')}`
        );
      }
    };

    // 1. Launch Page at 1440x900 and 1366x768
    await setViewport(1440, 900, false);
    resetCollectors('/', '1440x900-a11y');
    await coldNavigateUrl(`${baseUrl}/#/`);
    await checkAxeTarget('LaunchPage', '/', '1440x900');

    await setViewport(1366, 768, false);
    resetCollectors('/', '1366x768-a11y');
    await checkAxeTarget('LaunchPage', '/', '1366x768');

    // 2. All 6 Grade Hubs at 1366x768
    for (const hub of hubRoutes) {
      resetCollectors(hub, '1366x768-a11y');
      await navigateHash(hub);
      await checkAxeTarget(`GradeHub(${hub})`, hub, '1366x768');
    }

    // 3. All 48 Studios at 1366x768
    for (const studioRoute of studioRoutes) {
      resetCollectors(studioRoute, '1366x768-a11y');
      await navigateHash(studioRoute);
      await checkAxeTarget(`Studio(${studioRoute})`, studioRoute, '1366x768');
    }

    // 4. All 4 Tool Pages at 1366x768
    for (const toolRoute of toolRoutes) {
      resetCollectors(toolRoute, '1366x768-a11y');
      await navigateHash(toolRoute);
      await checkAxeTarget(`Tool(${toolRoute})`, toolRoute, '1366x768');
    }

    // 5. Class Display 125% zoom across Launch, Grade Hub, and representative K-5 studios at 1366x768 and 1024x768
    const classDisplayRoutes = [
      '/',
      '/grade-3',
      '/gk/unit-1/counting-10',
      '/g1/unit-4/numbers-to-99',
      '/g2/unit-7/add-sub-1000-arrays',
      '/g3/unit-5/fractions-number-line',
      '/g4/unit-6/multi-digit-ops',
      '/division',
    ].filter((r) => allRoutes.includes(r));

    for (const [vpLabel, width, height] of [
      ['1366x768-class-display', 1366, 768],
      ['1024x768-class-display', 1024, 768],
    ] as const) {
      await setViewport(width, height, false);
      for (const cdRoute of classDisplayRoutes) {
        resetCollectors(cdRoute, vpLabel);
        await navigateHash(cdRoute);
        await cdp.eval(`
          (() => {
            const btn = Array.from(document.querySelectorAll('header button')).find(
              (b) => /Class Display/i.test(b.getAttribute('aria-label') || '')
            );
            if (btn && !document.documentElement.classList.contains('class-display')) btn.click();
          })()
        `);
        await waitForDomSettle();
        await checkAxeTarget(`ClassDisplay(${cdRoute})`, cdRoute, vpLabel);
      }
      await cdp.eval(`
        (() => {
          const btn = Array.from(document.querySelectorAll('header button')).find(
            (b) => /Class Display/i.test(b.getAttribute('aria-label') || '')
          );
          if (btn && document.documentElement.classList.contains('class-display')) btn.click();
        })()
      `);
      await waitForDomSettle();
    }

    // 6. All 3 Portaled Modals while open (axe-core + CDP Tab/Shift+Tab focus trap & Escape restore)
    await setViewport(1366, 768, false);
    const modalSpecs = [
      {
        name: 'SchoolApprovalModal',
        route: '/',
        openerExpr: `Array.from(document.querySelectorAll('#app-shell-workspace button')).find((b) => /For Teachers & School IT/i.test(b.innerText || ''))`,
        dialogSelector: '[role="dialog"][aria-labelledby="approval-modal-title"]',
        classDisplay: false,
      },
      {
        name: 'MathGlossaryModal (Class Display)',
        route: '/',
        openerExpr: `Array.from(document.querySelectorAll('header button')).find((b) => /glossary/i.test(b.getAttribute('aria-label') || ''))`,
        dialogSelector: '[role="dialog"][aria-labelledby="glossary-modal-title"]',
        classDisplay: true,
      },
      {
        name: 'QrShareModal',
        route: '/division',
        openerExpr: `document.querySelector('header button[aria-label="Show QR code for this lesson"]')`,
        dialogSelector: '[role="dialog"][aria-labelledby="qr-share-modal-title"]',
        classDisplay: false,
      },
    ];

    let focusChecksPass = 0;
    let focusChecksTotal = 0;
    const focusFailures: string[] = [];

    // 6a. Page-level Tab / Shift+Tab keyboard focus-order check
    for (const pageRoute of ['/', '/grade-3', '/division']) {
      focusChecksTotal += 1;
      resetCollectors(pageRoute, '1366x768-focus');
      await coldNavigateUrl(`${baseUrl}/#${pageRoute}`);
      await cdp.eval(`
        (() => {
          const ae = document.activeElement;
          if (ae && typeof ae.blur === 'function') ae.blur();
          window.__emFocusTrail = [];
        })()
      `);
      for (let i = 0; i < 6; i++) {
        await dispatchTab(false);
        await cdp.eval(`
          (() => {
            const ae = document.activeElement;
            if (ae && ae !== document.body) {
              const label = (ae.getAttribute('aria-label') || ae.innerText || ae.tagName).trim().slice(0, 40);
              window.__emFocusTrail.push(ae.tagName + ':' + label);
            }
          })()
        `);
      }
      await dispatchTab(true);
      const trailInfo = await cdp.eval<{ count: number; uniqueCount: number; backActiveTag: string }>(`
        (() => {
          const trail = window.__emFocusTrail || [];
          const ae = document.activeElement;
          return {
            count: trail.length,
            uniqueCount: new Set(trail).size,
            backActiveTag: ae ? ae.tagName : 'NONE',
          };
        })()
      `);
      if (trailInfo.count >= 4 && trailInfo.uniqueCount >= 3 && trailInfo.backActiveTag !== 'BODY') {
        focusChecksPass += 1;
      } else {
        focusFailures.push(`Page focus(${pageRoute}): ${JSON.stringify(trailInfo)}`);
        issues.push({
          severity: 'P1',
          kind: 'focus-order',
          route: pageRoute,
          viewport: '1366x768',
          message: `Keyboard Tab order failed: ${JSON.stringify(trailInfo)}`,
        });
      }
    }

    // 6b. Modal axe-core + focus trap + Shift+Tab wrap + Escape restore
    for (const ms of modalSpecs) {
      focusChecksTotal += 1;
      const vpLabel = ms.classDisplay ? '1366x768-class-display-modal' : '1366x768-modal';
      resetCollectors(ms.route, vpLabel);
      await coldNavigateUrl(`${baseUrl}/#${ms.route}`);
      if (ms.classDisplay) {
        await cdp.eval(`
          (() => {
            const cd = Array.from(document.querySelectorAll('header button')).find((b) => /Class Display/i.test(b.getAttribute('aria-label') || ''));
            if (cd && !document.documentElement.classList.contains('class-display')) cd.click();
          })()
        `);
        await waitForDomSettle();
      }

      const opened = await cdp.eval<boolean>(`
        (() => {
          const opener = ${ms.openerExpr};
          if (!opener) return false;
          opener.dataset.emAuditOpener = '1';
          opener.focus();
          opener.click();
          return true;
        })()
      `);
      const mounted = opened && (await waitForSelector(ms.dialogSelector));
      if (!mounted) {
        focusFailures.push(`${ms.name}: failed to open`);
        continue;
      }

      await checkAxeTarget(ms.name, ms.route, vpLabel);

      const modalAriaAndFocus = await cdp.eval<{
        hasRoleDialog: boolean;
        hasAriaModal: boolean;
        hasLabelledByText: boolean;
        initialFocusInside: boolean;
        focusableCount: number;
      }>(`
        (() => {
          const dlg = document.querySelector(${JSON.stringify(ms.dialogSelector)});
          if (!dlg) return { hasRoleDialog: false, hasAriaModal: false, hasLabelledByText: false, initialFocusInside: false, focusableCount: 0 };
          const labelId = dlg.getAttribute('aria-labelledby') || '';
          const labelEl = labelId ? document.getElementById(labelId) : null;
          const focusables = Array.from(dlg.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((el) => {
            const cs = window.getComputedStyle(el);
            return cs.display !== 'none' && cs.visibility !== 'hidden' && (el.offsetParent !== null || el === document.activeElement);
          });
          return {
            hasRoleDialog: dlg.getAttribute('role') === 'dialog',
            hasAriaModal: dlg.getAttribute('aria-modal') === 'true',
            hasLabelledByText: Boolean(labelEl && (labelEl.textContent || '').trim().length > 0),
            initialFocusInside: dlg.contains(document.activeElement),
            focusableCount: focusables.length,
          };
        })()
      `);

      // Test Tab wrap inside modal & Shift+Tab back to last
      let stayedInsideOnTab = true;
      const maxTabs = Math.min(modalAriaAndFocus.focusableCount + 1, 25);
      for (let t = 0; t < maxTabs; t++) {
        await dispatchTab(false);
        const inside = await cdp.eval<boolean>(
          `Boolean(document.querySelector(${JSON.stringify(ms.dialogSelector)})?.contains(document.activeElement))`
        );
        if (!inside) {
          stayedInsideOnTab = false;
          break;
        }
      }
      await dispatchTab(true);
      const insideAfterShiftTab = await cdp.eval<boolean>(
        `Boolean(document.querySelector(${JSON.stringify(ms.dialogSelector)})?.contains(document.activeElement))`
      );

      // Escape closes modal and restores focus to opener
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await waitForDomSettle();

      const restoredOk = await cdp.eval<boolean>(`
        !document.querySelector(${JSON.stringify(ms.dialogSelector)}) &&
        document.activeElement instanceof HTMLElement &&
        document.activeElement.dataset.emAuditOpener === '1'
      `);

      if (ms.classDisplay) {
        await cdp.eval(`
          (() => {
            const cd = Array.from(document.querySelectorAll('header button')).find((b) => /Class Display/i.test(b.getAttribute('aria-label') || ''));
            if (cd && document.documentElement.classList.contains('class-display')) cd.click();
          })()
        `);
      }

      const modalFocusOk =
        modalAriaAndFocus.hasRoleDialog &&
        modalAriaAndFocus.hasAriaModal &&
        modalAriaAndFocus.hasLabelledByText &&
        modalAriaAndFocus.initialFocusInside &&
        stayedInsideOnTab &&
        insideAfterShiftTab &&
        restoredOk;

      if (modalFocusOk) {
        focusChecksPass += 1;
      } else {
        const detail = `${ms.name}: aria=${JSON.stringify(modalAriaAndFocus)}, tabTrap=${stayedInsideOnTab}, shiftTab=${insideAfterShiftTab}, restored=${restoredOk}`;
        focusFailures.push(detail);
        issues.push({
          severity: 'P1',
          kind: 'focus-order',
          route: ms.route,
          viewport: vpLabel,
          message: detail,
        });
      }
    }

    recordProbe(
      {
        name: `WCAG 2.1 AA / Section 508 axe-core sweep (${a11yChecks} views)`,
        ok: a11yPasses === a11yChecks && a11yFailures.length === 0,
        detail: `${a11yPasses}/${a11yChecks} views passed with 0 violations${a11yFailures.length ? `; ${a11yFailures.slice(0, 6).join(' | ')}` : ''}`,
      },
      '/a11y',
      '1366x768'
    );

    recordProbe(
      {
        name: `Keyboard focus-order & modal focus-trap/restore (${focusChecksTotal} checks)`,
        ok: focusChecksPass === focusChecksTotal && focusFailures.length === 0,
        detail: `${focusChecksPass}/${focusChecksTotal} focus checks passed${focusFailures.length ? `; ${focusFailures.join(' | ')}` : ''}`,
      },
      '/focus',
      '1366x768'
    );

    // ==================== R2: Extreme Custom Demo SVG Clarity Sweep (1024x768 Class Display, 1366x768, 390x844) ====================
    if (isDirectRun) console.log('[audit] R2: extreme custom Demo SVG clarity sweep...');
    const extremeSvgTargets: ReadonlyArray<{
      route: string;
      prepEval?: string;
    }> = [
      {
        route: '/g4/unit-7/angles-shapes?mode=demo',
        prepEval: `
          (() => {
            const slider = document.querySelector('input[aria-label="Custom angle degrees"]');
            if (slider) {
              Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(slider, '175');
              slider.dispatchEvent(new Event('input', { bubbles: true }));
              slider.dispatchEvent(new Event('change', { bubbles: true }));
            }
          })()
        `,
      },
      {
        route: '/g3/unit-5/fractions-number-line?mode=demo',
        prepEval: `
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inputs = Array.from(ws?.querySelectorAll('input[type="text"], input:not([type])') || []).filter((i) => !i.disabled);
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (inputs.length >= 2) {
              setter?.call(inputs[0], '11');
              inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
              setter?.call(inputs[1], '12');
              inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
              const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => /^Load$/i.test((b.innerText || '').trim()));
              btn?.click();
            }
          })()
        `,
      },
      {
        route: '/g2/unit-4/number-line-ops?mode=demo',
        prepEval: `
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inputs = Array.from(ws?.querySelectorAll('input[type="text"], input:not([type])') || []).filter((i) => !i.disabled);
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (inputs.length >= 2) {
              setter?.call(inputs[0], '75');
              inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
              setter?.call(inputs[1], '25');
              inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
              const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => /^Load$/i.test((b.innerText || '').trim()));
              btn?.click();
            }
          })()
        `,
      },
      {
        route: '/gk/unit-1/counting-10?mode=demo',
        prepEval: `
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inp = ws?.querySelector('input[type="text"], input:not([type])');
            if (inp) {
              Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, '10');
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => /^Load$/i.test((b.innerText || '').trim()));
              btn?.click();
            }
          })()
        `,
      },
      {
        route: '/g1/unit-7/geometry-time?mode=demo&tab=telling-time',
        prepEval: `
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inp = ws?.querySelector('input[aria-label="Custom clock time"]');
            if (inp) {
              Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, '12:30');
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => /^Load Clock$/i.test((b.innerText || '').trim()));
              btn?.click();
            }
          })()
        `,
      },
      {
        route: '/unit-7/coordinate-plane?mode=demo&x=9&y=2',
      },
    ];

    let extremeSvgChecks = 0;
    const extremeSvgIssuesBefore = issues.length;
    for (const [vpLabel, width, height, mobile, useClassDisplay] of [
      ['1024x768-class-display-svg', 1024, 768, false, true],
      ['1366x768-svg', 1366, 768, false, false],
      ['390x844-svg', 390, 844, true, false],
    ] as const) {
      await setViewport(width, height, mobile);
      for (const spec of extremeSvgTargets) {
        resetCollectors(spec.route, vpLabel);
        await coldNavigateUrl(`${baseUrl}/#${spec.route}`);
        if (useClassDisplay) {
          await cdp.eval(`
            (() => {
              const btn = Array.from(document.querySelectorAll('header button')).find(
                (b) => /Class Display/i.test(b.getAttribute('aria-label') || '')
              );
              if (btn && !document.documentElement.classList.contains('class-display')) btn.click();
            })()
          `);
          await waitForDomSettle();
        }
        if (spec.prepEval) {
          await cdp.eval(spec.prepEval);
          await waitForDomSettle();
        }
        // Step once to inspect dynamic mid-demo arrows/arcs/hands
        await cdp.eval(`
          (() => {
            const nextBtn = Array.from(document.querySelectorAll('#app-shell-workspace button')).find(
              (b) => !b.disabled && /^Next(?:\\s+Step)?$/i.test((b.innerText || '').trim())
            );
            nextBtn?.click();
          })()
        `);
        await waitForDomSettle();
        extremeSvgChecks += 1;
        await auditCurrentDom(true);
      }
      if (useClassDisplay) {
        await cdp.eval(`
          (() => {
            const btn = Array.from(document.querySelectorAll('header button')).find(
              (b) => /Class Display/i.test(b.getAttribute('aria-label') || '')
            );
            if (btn && document.documentElement.classList.contains('class-display')) btn.click();
          })()
        `);
        await waitForDomSettle();
      }
    }
    const newSvgClarityIssues = issues.slice(extremeSvgIssuesBefore);
    if (isDirectRun) {
      console.log(
        `[audit] R2 SVG clarity result: ${newSvgClarityIssues.length} issue(s)`,
        newSvgClarityIssues.map((i) => `${i.route}@${i.viewport}: ${i.message}`).slice(0, 6)
      );
    }
    recordProbe(
      {
        name: `R2 Extreme custom Demo SVG clarity sweep (${extremeSvgChecks} checks across 1024x768 Class Display, 1366x768, 390x844)`,
        ok: newSvgClarityIssues.length === 0,
        detail:
          newSvgClarityIssues.length === 0
            ? `${extremeSvgChecks}/${extremeSvgChecks} extreme custom Demo SVG checks passed with 0 font/overlap/clip issues`
            : `${newSvgClarityIssues.length} SVG clarity issue(s): ${newSvgClarityIssues.map((i) => `${i.route}@${i.viewport}: ${i.message}`).slice(0, 4).join(' | ')}`,
      },
      '/svg-clarity-sweep',
      'multi'
    );

    // ==================== R3 Classroom Resilience Probes 1, 2, 3 ====================
    if (isDirectRun) console.log('[audit] R3: classroom resilience probes (double-submit, 5 inputKind keypads, history)...');
    await setViewport(1280, 800, false);

    // Probe 1: Rapid double-click / double-submission on Check (ExitTicketPage, Studio Guided, Studio Sprint)
    let doubleSubmitOk = true;
    const doubleSubmitDetails: string[] = [];
    {
      // 1a. ExitTicketPage numeric double-click Check
      let exitSample: { grade: number; topic: string; seed: number; idx: number; expected: string } | null = null;
      for (const t of EXIT_TICKET_TOPICS) {
        const qs = generateExitTicket(t.id, 5, 202605);
        const foundIdx = qs.findIndex((q) => q.inputKind === 'number' && /^\d+$/.test(q.expectedDisplay));
        if (foundIdx >= 0) {
          exitSample = {
            grade: t.grade,
            topic: t.id,
            seed: 202605,
            idx: foundIdx,
            expected: qs[foundIdx].expectedDisplay,
          };
          break;
        }
      }
      if (!exitSample) {
        doubleSubmitOk = false;
        doubleSubmitDetails.push('ExitTicket: could not locate numeric sample');
      } else {
        const hash = `#/exit-ticket?grade=${formatGradeParam(exitSample.grade as 0 | 1 | 2 | 3 | 4 | 5)}&u=${encodeURIComponent(exitSample.topic)}&n=5&s=${exitSample.seed}&go=1`;
        resetCollectors(hash, '1280x800-r3-double-submit');
        await coldNavigateUrl(`${baseUrl}/${hash}`);
        if (exitSample.idx > 0) {
          await cdp.eval(`
            (() => {
              const pill = Array.from(document.querySelectorAll('main button')).find((b) => (b.getAttribute('aria-label') || '').includes('Problem ${exitSample!.idx + 1}'));
              pill?.click();
            })()
          `);
          await waitForDomSettle();
        }
        const exitRes = await cdp.eval<{ clicked: boolean; solvedText: string; feedbackCount: number }>(`
          (() => {
            const inp = document.querySelector('main input');
            const chk = Array.from(document.querySelectorAll('main button')).find((b) => /^Check$/i.test((b.innerText || '').trim()));
            if (!inp || !chk) return { clicked: false, solvedText: '', feedbackCount: 0 };
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, ${JSON.stringify(exitSample.expected)});
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            chk.click();
            chk.click();
            return { clicked: true, solvedText: '', feedbackCount: 0 };
          })()
        `);
        await waitForDomSettle();
        const afterExit = await cdp.eval<{ solvedCount: number; statusCount: number }>(`
          (() => {
            const txt = document.querySelector('main')?.innerText || '';
            const m = /(\\d+)\\s*\\/\\s*5\\s*Solved/i.exec(txt);
            const statusCount = document.querySelectorAll('main [role="status"]').length;
            return { solvedCount: m ? Number(m[1]) : -1, statusCount };
          })()
        `);
        if (!exitRes.clicked || afterExit.solvedCount !== 1 || afterExit.statusCount > 1 || consoleErrors.length > 0 || pageErrors.length > 0) {
          doubleSubmitOk = false;
          doubleSubmitDetails.push(`ExitTicket dblclick: solved=${afterExit.solvedCount}, status=${afterExit.statusCount}`);
        }
      }

      // 1b. Studio Guided (/division) rapid double-click Check
      resetCollectors('/division?mode=guided&a=768&b=24', '1280x800-r3-double-submit');
      await coldNavigateUrl(`${baseUrl}/#/division?mode=guided&a=768&b=24`);
      await cdp.eval(`
        (() => {
          const ws = document.getElementById('app-shell-workspace');
          const inp = Array.from(ws?.querySelectorAll('input') || []).find((el) => !/Dividend|Divisor/i.test(el.getAttribute('aria-label') || '') && el.getBoundingClientRect().width > 0);
          const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
          if (inp && btn) {
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, '3');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            btn.click();
            btn.click();
          }
        })()
      `);
      await waitForDomSettle();
      const guidedStepCheck = await cdp.eval<{ hasStep2: boolean; skippedToStep3: boolean }>(`
        (() => {
          const txt = document.getElementById('app-shell-workspace')?.innerText || '';
          return {
            hasStep2: /24\\s*×\\s*3\\s*=|Multiply\\s*:\\s*3\\s*×\\s*24|Exact!\\s*24\\s*×\\s*3/i.test(txt),
            skippedToStep3: /72\\s*−\\s*72|Subtract\\s*:\\s*76\\s*−\\s*72/i.test(txt) && !/24\\s*×\\s*3\\s*=\\s*\\?/i.test(txt),
          };
        })()
      `);
      if (!guidedStepCheck.hasStep2 || guidedStepCheck.skippedToStep3 || consoleErrors.length > 0 || pageErrors.length > 0) {
        doubleSubmitOk = false;
        doubleSubmitDetails.push(`Division guided dblclick: ${JSON.stringify(guidedStepCheck)}`);
      }

      // 1c. Studio Sprint (/decimals/add-subtract) rapid double-click Check
      resetCollectors('/decimals/add-subtract?mode=sprint', '1280x800-r3-double-submit');
      await coldNavigateUrl(`${baseUrl}/#/decimals/add-subtract?mode=sprint`);
      const sprintPrompt = await cdp.eval<string>(`document.getElementById('app-shell-workspace')?.innerText || ''`);
      const spMatch = /Solve:\s*(\d+(?:\.\d+)?)\s*([+\-−])\s*(\d+(?:\.\d+)?)/i.exec(sprintPrompt);
      if (spMatch) {
        const toMilli = (s: string) => {
          const [w, f = ''] = s.split('.');
          return Number.parseInt(w, 10) * 1000 + Number.parseInt(f.padEnd(3, '0').slice(0, 3), 10);
        };
        const resM = spMatch[2] === '+' ? toMilli(spMatch[1]) + toMilli(spMatch[3]) : toMilli(spMatch[1]) - toMilli(spMatch[3]);
        const intPart = Math.floor(resM / 1000);
        const fracPart = String(resM % 1000).padStart(3, '0').replace(/0+$/, '');
        const ans = fracPart ? `${intPart}.${fracPart}` : String(intPart);
        await cdp.eval(`
          (() => {
            const ws = document.getElementById('app-shell-workspace');
            const inp = Array.from(ws?.querySelectorAll('input') || []).find((el) => el.getBoundingClientRect().width > 0);
            const btn = Array.from(ws?.querySelectorAll('button') || []).find((b) => !b.disabled && /^Check/i.test((b.innerText || '').trim()));
            if (inp && btn) {
              Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(inp, ${JSON.stringify(ans)});
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              btn.click();
              btn.click();
            }
          })()
        `);
        await waitForDomSettle();
        const sprintAfter = await cdp.eval<{ solvedOne: boolean; solvedTwo: boolean }>(`
          (() => {
            const txt = document.getElementById('app-shell-workspace')?.innerText || '';
            return {
              solvedOne: /Solved\\s*1\\b/i.test(txt),
              solvedTwo: /Solved\\s*2\\b/i.test(txt),
            };
          })()
        `);
        if (!sprintAfter.solvedOne || sprintAfter.solvedTwo || consoleErrors.length > 0 || pageErrors.length > 0) {
          doubleSubmitOk = false;
          doubleSubmitDetails.push(`Decimal sprint dblclick: ${JSON.stringify(sprintAfter)}`);
        }
      }
    }
    recordProbe(
      {
        name: 'R3 Probe 1: Rapid double-click Check idempotence (ExitTicket, Guided, Sprint)',
        ok: doubleSubmitOk,
        detail: doubleSubmitOk
          ? 'Score/solved advanced by at most 1 across ExitTicket, Guided, and Sprint with 0 duplicate feedback or errors'
          : doubleSubmitDetails.join(' | '),
      },
      '/r3-double-submit',
      '1280x800'
    );
    if (isDirectRun) console.log(`[audit] R3 Probe 1 double-submit: ok=${doubleSubmitOk} ${doubleSubmitDetails.join(' | ')}`);

    // Probe 2: On-Screen Keypad + quick-insert (/, ,, :) + BACKSPACE + CLEAR + ENTER across all 5 non-choice inputKind types
    const requiredKinds: readonly ExitTicketInputKind[] = ['number', 'decimal', 'fraction', 'pair', 'time'];
    const keypadSamples = new Map<
      ExitTicketInputKind,
      { grade: number; topic: string; seed: number; idx: number; keypadSequence: string; quickChar: string | null }
    >();
    for (const kind of requiredKinds) {
      outer: for (const seed of [202605, 202601, 202602, 202603, 202604]) {
        for (const t of EXIT_TICKET_TOPICS) {
          const qs = generateExitTicket(t.id, 5, seed);
          for (let i = 0; i < qs.length; i++) {
            const q = qs[i];
            if (q.inputKind !== kind) continue;
            const cleaned = q.expectedDisplay.replace(/[()\s]/g, '');
            if (
              (kind === 'number' && /^\d+$/.test(cleaned)) ||
              (kind === 'decimal' && /^\d+\.\d+$/.test(cleaned)) ||
              (kind === 'fraction' && /^\d+\/\d+$/.test(cleaned)) ||
              (kind === 'pair' && /^\d+,\d+$/.test(cleaned)) ||
              (kind === 'time' && /^\d{1,2}:\d{2}$/.test(cleaned))
            ) {
              keypadSamples.set(kind, {
                grade: t.grade,
                topic: t.id,
                seed,
                idx: i,
                keypadSequence: cleaned,
                quickChar: kind === 'fraction' ? '/' : kind === 'pair' ? ',' : kind === 'time' ? ':' : null,
              });
              break outer;
            }
          }
        }
      }
    }

    let keypadAll5Ok = keypadSamples.size === 5;
    const keypadDetails: string[] = [];
    if (keypadSamples.size < 5) {
      keypadDetails.push(`Found only ${keypadSamples.size}/5 inputKind samples`);
    }
    const clickKeypadChar = async (ch: string) => {
      await cdp!.eval(`
        (() => {
          if (${JSON.stringify(ch === '/' || ch === ',' || ch === ':')}) {
            const btn = Array.from(document.querySelectorAll('main button')).find((b) => (b.innerText || '').trim() === ${JSON.stringify(ch)});
            btn?.click();
          } else {
            const kp = document.querySelector('aside[aria-label="On-screen number keypad"]');
            const label = ${JSON.stringify(ch === '.' ? 'Decimal point' : `Digit ${ch}`)};
            const btn = Array.from(kp?.querySelectorAll('button') || []).find((b) => (b.getAttribute('aria-label') || '') === label);
            btn?.click();
          }
        })()
      `);
      await waitForDomSettle();
    };
    for (const kind of requiredKinds) {
      const sample = keypadSamples.get(kind);
      if (!sample) continue;
      const hash = `#/exit-ticket?grade=${formatGradeParam(sample.grade as 0 | 1 | 2 | 3 | 4 | 5)}&u=${encodeURIComponent(sample.topic)}&n=5&s=${sample.seed}&go=1`;
      resetCollectors(hash, `1280x800-keypad-${kind}`);
      await coldNavigateUrl(`${baseUrl}/${hash}`);
      if (sample.idx > 0) {
        await cdp.eval(`
          (() => {
            const pill = Array.from(document.querySelectorAll('main button')).find((b) => (b.getAttribute('aria-label') || '').includes('Problem ${sample.idx + 1}'));
            pill?.click();
          })()
        `);
        await waitForDomSettle();
      }
      await cdp.eval(`
        (() => {
          const kBtn = Array.from(document.querySelectorAll('header button')).find((b) => /keypad/i.test(b.getAttribute('aria-label') || ''));
          if (kBtn && kBtn.getAttribute('aria-pressed') !== 'true') kBtn.click();
        })()
      `);
      await waitForSelector('aside[aria-label="On-screen number keypad"]');

      await clickKeypadChar('1');
      if (sample.quickChar) await clickKeypadChar(sample.quickChar);
      else if (kind === 'decimal') await clickKeypadChar('.');
      await clickKeypadChar('2');
      const afterQuick = await cdp.eval<string>(`document.querySelector('main input')?.value ?? ''`);

      await cdp.eval(`
        (() => {
          const kp = document.querySelector('aside[aria-label="On-screen number keypad"]');
          const backBtn = Array.from(kp?.querySelectorAll('button') || []).find((b) => (b.getAttribute('aria-label') || '') === 'Backspace');
          backBtn?.click();
        })()
      `);
      await waitForDomSettle();
      const afterBackspace = await cdp.eval<string>(`document.querySelector('main input')?.value ?? ''`);

      await cdp.eval(`
        (() => {
          const kp = document.querySelector('aside[aria-label="On-screen number keypad"]');
          const clearBtn = Array.from(kp?.querySelectorAll('button') || []).find((b) => /Clear/i.test(b.innerText || ''));
          clearBtn?.click();
        })()
      `);
      await waitForDomSettle();
      const afterClear = await cdp.eval<string>(`document.querySelector('main input')?.value ?? ''`);

      for (const ch of sample.keypadSequence.split('')) {
        await clickKeypadChar(ch);
      }
      const beforeEnter = await cdp.eval<string>(`document.querySelector('main input')?.value ?? ''`);

      await cdp.eval(`
        (() => {
          const kp = document.querySelector('aside[aria-label="On-screen number keypad"]');
          const enterBtn = Array.from(kp?.querySelectorAll('button') || []).find((b) => /Enter/i.test(b.innerText || ''));
          enterBtn?.click();
        })()
      `);
      await waitForDomSettle();
      const stepCheck = { afterQuick, afterBackspace, afterClear, beforeEnter };

      const solvedAfter = await cdp.eval<{ solvedCount: number; hasOkBanner: boolean }>(`
        (() => {
          const txt = document.querySelector('main')?.innerText || '';
          const m = /(\\d+)\\s*\\/\\s*5\\s*Solved/i.exec(txt);
          const status = document.querySelector('main [role="status"]');
          const hasOkBanner = Boolean(status && /emerald/i.test(status.className));
          return { solvedCount: m ? Number(m[1]) : 0, hasOkBanner };
        })()
      `);
      await cdp.eval(`document.querySelector('aside[aria-label="On-screen number keypad"] button[aria-label="Close touch keypad"]')?.click();`);

      const kindOk =
        stepCheck.afterQuick.length >= (sample.quickChar || kind === 'decimal' ? 3 : 2) &&
        stepCheck.afterBackspace.length === stepCheck.afterQuick.length - 1 &&
        stepCheck.afterClear === '' &&
        stepCheck.beforeEnter === sample.keypadSequence &&
        solvedAfter.solvedCount === 1 &&
        solvedAfter.hasOkBanner &&
        consoleErrors.length === 0 &&
        pageErrors.length === 0;

      if (!kindOk) {
        keypadAll5Ok = false;
        keypadDetails.push(
          `${kind}(${sample.topic}): ${JSON.stringify({ stepCheck, solvedAfter })}`
        );
      }
    }
    recordProbe(
      {
        name: 'R3 Probe 2: On-Screen Keypad + quick-insert + Backspace/Clear/Enter across all 5 inputKind types',
        ok: keypadAll5Ok,
        detail: keypadAll5Ok
          ? 'All 5 inputKind types (number, decimal, fraction, pair, time) verified via OnScreenKeypad + quick-insert + Enter'
          : keypadDetails.join(' | '),
      },
      '/r3-keypad-5-kinds',
      '1280x800'
    );
    if (isDirectRun) console.log(`[audit] R3 Probe 2 keypad 5 kinds: ok=${keypadAll5Ok} ${keypadDetails.join(' | ')}`);

    // Probe 3: Browser Back/Forward history navigation stability
    let historyOk = true;
    const historyDetails: string[] = [];
    {
      resetCollectors('/history-probe', '1280x800-r3-history');
      await cdp.send('Page.navigate', { url: `${baseUrl}/#/` });
      await waitForRouteReady();

      // Use real user-activated clicks / userGesture so Chromium creates genuine history entries
      await cdp.send('Runtime.evaluate', {
        expression: `
          (() => {
            const g3 = Array.from(document.querySelectorAll('#app-shell-workspace button, #app-shell-workspace a')).find(
              (el) => /Grade 3/i.test(el.innerText || el.textContent || '')
            );
            g3?.click();
          })()
        `,
        userGesture: true,
        returnByValue: true,
      });
      await waitForRouteReady();

      await cdp.send('Runtime.evaluate', {
        expression: `
          (() => {
            const card = Array.from(document.querySelectorAll('#app-shell-workspace .studio-card')).find(
              (el) => /Equal Groups/i.test(el.querySelector('h3')?.innerText || '')
            );
            const demoBtn = Array.from(card?.querySelectorAll('button') || []).find(
              (b) => /Demo/i.test(b.innerText || b.textContent || '')
            );
            demoBtn?.click();
          })()
        `,
        userGesture: true,
        returnByValue: true,
      });
      await waitForRouteReady();

      await cdp.send('Runtime.evaluate', {
        expression: `window.location.hash = '#/exit-ticket?grade=3';`,
        userGesture: true,
        returnByValue: true,
      });
      await waitForRouteReady();

      await cdp.send('Runtime.evaluate', {
        expression: `setTimeout(() => window.history.back(), 0); true;`,
        userGesture: true,
        returnByValue: true,
      });
      await sleep(140);
      await waitForRouteReady();
      const back1 = await cdp.eval<{ hash: string; heading: string }>(`
        ({ hash: window.location.hash, heading: (document.querySelector('#app-shell-workspace h1')?.innerText || '').trim() })
      `);

      await cdp.send('Runtime.evaluate', {
        expression: `setTimeout(() => window.history.back(), 0); true;`,
        userGesture: true,
        returnByValue: true,
      });
      await sleep(140);
      await waitForRouteReady();
      const back2 = await cdp.eval<{ hash: string; heading: string }>(`
        ({ hash: window.location.hash, heading: (document.querySelector('#app-shell-workspace h1')?.innerText || '').trim() })
      `);

      await cdp.send('Runtime.evaluate', {
        expression: `setTimeout(() => window.history.forward(), 0); true;`,
        userGesture: true,
        returnByValue: true,
      });
      await sleep(140);
      await waitForRouteReady();
      const fwd1 = await cdp.eval<{ hash: string; heading: string }>(`
        ({ hash: window.location.hash, heading: (document.querySelector('#app-shell-workspace h1')?.innerText || '').trim() })
      `);

      await cdp.send('Runtime.evaluate', {
        expression: `setTimeout(() => window.history.forward(), 0); true;`,
        userGesture: true,
        returnByValue: true,
      });
      await sleep(140);
      await waitForRouteReady();
      const fwd2 = await cdp.eval<{ hash: string; heading: string }>(`
        ({ hash: window.location.hash, heading: (document.querySelector('#app-shell-workspace h1')?.innerText || '').trim() })
      `);

      const errBoundary = await cdp.eval<boolean>(
        `Boolean(document.querySelector('section[role="alert"]'))`
      );
      if (
        !back1.hash.startsWith('#/g3/unit-1/equal-groups') ||
        !/Equal Groups/i.test(back1.heading) ||
        back2.hash !== '#/grade-3' ||
        !/Grade 3/i.test(back2.heading) ||
        !fwd1.hash.startsWith('#/g3/unit-1/equal-groups') ||
        !/Equal Groups/i.test(fwd1.heading) ||
        !fwd2.hash.startsWith('#/exit-ticket') ||
        !/Exit Ticket/i.test(fwd2.heading) ||
        errBoundary ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        historyOk = false;
        historyDetails.push(
          JSON.stringify({ back1, back2, fwd1, fwd2, errBoundary, consoleErrors, pageErrors })
        );
      }
    }
    recordProbe(
      {
        name: 'R3 Probe 3: Browser Back/Forward history navigation stability',
        ok: historyOk,
        detail: historyOk
          ? '2x history.back() and 2x history.forward() across #/ -> #/grade-3 -> #/g3/unit-1/equal-groups -> #/exit-ticket kept hash, headings, and zero errors'
          : historyDetails.join(' | '),
      },
      '/r3-history',
      '1280x800'
    );
    if (isDirectRun) console.log(`[audit] R3 Probe 3 history: ok=${historyOk} ${historyDetails.join(' | ')}`);

    // ==================== P0-2: VITE_API_BASE_URL Cloud Build + Live Server Probe ====================
    if (isDirectRun) console.log('[audit] P0-2: cloud build + live server probe...');
    const apiPort = await getFreePort();
    tmpCloudDist = fs.mkdtempSync(path.join(os.tmpdir(), 'em-audit-cloud-dist-'));
    const apiBaseUrl = `http://127.0.0.1:${apiPort}`;

    // Build temp non-HTTPS cloud bundle
    const cloudBuildRes = await runProcess(
      process.execPath,
      [viteBin, 'build', '--outDir', tmpCloudDist],
      {
        cwd: REPO_ROOT,
        env: {
          VITE_ENFORCE_HTTPS: 'false',
          VITE_API_BASE_URL: apiBaseUrl,
        },
      }
    );
    if (!cloudBuildRes.ok) {
      throw new Error(`Cloud Vite build failed: ${cloudBuildRes.stderr || cloudBuildRes.stdout}`);
    }

    cloudWebServer = await startStaticDistServer(tmpCloudDist);
    const cloudWebUrl = cloudWebServer.url;
    allowedOrigins.add(cloudWebUrl);

    apiProc = spawn(
      process.execPath,
      [tsxCli, 'src/index.ts'],
      {
        cwd: SERVER_DIR,
        stdio: 'ignore',
        env: {
          ...process.env,
          PORT: String(apiPort),
          ALLOWED_ORIGINS: cloudWebUrl,
          NODE_ENV: 'development',
        },
      }
    );
    await waitForHttpOk(`${apiBaseUrl}/healthz`, 15000);
    allowedOrigins.add(apiBaseUrl);

    // Verify CSP & Cloud UI across /division, /exit-ticket, /review-packet, /word-problems at 1280x800, 1024x768, 390x844
    await setViewport(1280, 800, false);
    resetCollectors('/', '1280x800-cloud');
    await coldNavigateUrl(`${cloudWebUrl}/#/`);
    const cloudCsp = await cdp.eval<string>(
      `document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || ''`
    );
    const cloudCspOk = cloudCsp.includes(`connect-src 'self' ${apiBaseUrl}`);

    const cloudRoutesToCheck = [
      { route: '/division', hasStoryRemix: true, hasDownloadPdf: true },
      { route: '/exit-ticket', hasStoryRemix: false, hasDownloadPdf: true },
      { route: '/review-packet', hasStoryRemix: false, hasDownloadPdf: true },
      { route: '/word-problems', hasStoryRemix: true, hasDownloadPdf: true },
    ];

    let cloudLayoutOk = true;
    const cloudLayoutIssues: string[] = [];
    for (const [vpLabel, width, height, mobile] of [
      ['1280x800', 1280, 800, false],
      ['1024x768', 1024, 768, false],
      ['390x844', 390, 844, true],
    ] as const) {
      await setViewport(width, height, mobile);
      for (const spec of cloudRoutesToCheck) {
        resetCollectors(spec.route, `${vpLabel}-cloud`);
        await coldNavigateUrl(`${cloudWebUrl}/#${spec.route}`);
        if (spec.route === '/division') {
          await cdp.eval(`
            (() => {
              const sm = Array.from(document.querySelectorAll('main button')).find((b) => /Story Mode/i.test(b.innerText || ''));
              sm?.click();
            })()
          `);
          await waitForDomSettle();
        }
        await auditCurrentDom(true);
        const btnCheck = await cdp.eval<{
          hasDownloadPdf: boolean;
          hasStoryBtn: boolean;
          overflow: boolean;
        }>(`
          (() => {
            const buttons = Array.from(document.querySelectorAll('main button'));
            const hasDownloadPdf = buttons.some((b) => /Download PDF/i.test(b.innerText || ''));
            const hasStoryBtn = buttons.some((b) => /Remix this story|Generate Fresh Stories|Remix Stories/i.test(b.innerText || ''));
            return {
              hasDownloadPdf,
              hasStoryBtn,
              overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            };
          })()
        `);
        if (
          !btnCheck.hasDownloadPdf ||
          (spec.hasStoryRemix && !btnCheck.hasStoryBtn) ||
          btnCheck.overflow
        ) {
          cloudLayoutOk = false;
          cloudLayoutIssues.push(`${spec.route}@${vpLabel}:${JSON.stringify(btnCheck)}`);
        }
        if (spec.route === '/word-problems' && vpLabel === '1280x800') {
          const wpShot = await cdp.capturePng('spot_word_problems_1280x800.png');
          screenshots.push(wpShot);
        }
      }
    }

    // Trigger real Download PDF POST /api/v1/pdf/worksheet on /division and verify HTTP 200 application/pdf
    await setViewport(1280, 800, false);
    resetCollectors('/division', '1280x800-cloud-pdf');
    await coldNavigateUrl(`${cloudWebUrl}/#/division`);
    responseStatusMap.delete(`${apiBaseUrl}/api/v1/pdf/worksheet`);
    await cdp.eval(`
      (() => {
        const dl = Array.from(document.querySelectorAll('main button')).find((b) => /Download PDF/i.test(b.innerText || ''));
        dl?.click();
      })()
    `);
    let pdfResponse: { status: number; mimeType: string } | undefined;
    const pdfWaitStart = Date.now();
    while (Date.now() - pdfWaitStart < 10000) {
      pdfResponse = responseStatusMap.get(`${apiBaseUrl}/api/v1/pdf/worksheet`);
      if (pdfResponse) break;
      await sleep(50);
    }
    const cloudPdfPostOk =
      Boolean(pdfResponse) &&
      pdfResponse?.status === 200 &&
      pdfResponse?.mimeType === 'application/pdf';

    recordProbe(
      {
        name: 'Cloud VITE_API_BASE_URL build, CSP, UI & live Download PDF POST',
        ok: cloudCspOk && cloudLayoutOk && cloudPdfPostOk,
        detail: `csp=${cloudCspOk}, ui=${cloudLayoutOk}${cloudLayoutIssues.length ? ` (${cloudLayoutIssues.join('; ')})` : ''}, pdfStatus=${pdfResponse?.status ?? 'none'} (${pdfResponse?.mimeType ?? 'none'})`,
      },
      '/cloud-probe',
      '1280x800'
    );

    // ==================== R3 Probe 4: Cloud API 503 / Offline Graceful Degradation ====================
    if (isDirectRun) console.log('[audit] R3 Probe 4: Cloud API 503 / offline graceful degradation...');
    let cloudFallbackOk = true;
    const cloudFallbackDetails: string[] = [];
    let interceptMode: '503' | 'offline' = '503';

    cdp.on('Fetch.requestPaused', (params) => {
      const requestId = String(params.requestId ?? '');
      const req = params.request as { method?: string } | undefined;
      const method = (req?.method ?? 'GET').toUpperCase();
      if (!requestId) return;
      if (method === 'OPTIONS') {
        void cdp!.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: 204,
          responseHeaders: [
            { name: 'Access-Control-Allow-Origin', value: cloudWebUrl },
            { name: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
            { name: 'Access-Control-Allow-Headers', value: 'Content-Type' },
          ],
        }).catch(() => {});
        return;
      }
      if (interceptMode === '503') {
        void cdp!.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: 503,
          responseHeaders: [
            { name: 'Content-Type', value: 'application/json' },
            { name: 'Access-Control-Allow-Origin', value: cloudWebUrl },
          ],
          body: Buffer.from(JSON.stringify({ error: 'Story/PDF service temporarily unavailable' })).toString('base64'),
        }).catch(() => {});
      } else {
        void cdp!.send('Fetch.failRequest', {
          requestId,
          errorReason: 'Failed',
        }).catch(() => {});
      }
    });

    try {
      suppressCloudFallbackErrors = true;
      await cdp.send('Fetch.enable', {
        patterns: [
          { urlPattern: `${apiBaseUrl}/api/v1/stories/*` },
          { urlPattern: `${apiBaseUrl}/api/v1/pdf/*` },
        ],
      });

      // 4a. 503 on WordProblemStudioPage (Story Remix + Download PDF)
      interceptMode = '503';
      await setViewport(1280, 800, false);
      resetCollectors('/word-problems?503', '1280x800-cloud-fallback');
      await coldNavigateUrl(`${cloudWebUrl}/#/word-problems?grade=3&u=g3-unit-1&n=3&s=202605`);

      await cdp.eval(`
        (() => {
          const btn = Array.from(document.querySelectorAll('main button')).find((b) => /Generate Fresh Stories|Remix Stories/i.test(b.innerText || ''));
          btn?.click();
        })()
      `);
      for (let i = 0; i < 40; i++) {
        const hasNotice = await cdp.eval<boolean>(
          `Array.from(document.querySelectorAll('main [role="status"]')).some((el) => /unavailable|built-in/i.test(el.innerText || ''))`
        );
        if (hasNotice) break;
        await sleep(50);
      }

      await cdp.eval(`
        (() => {
          const dl = Array.from(document.querySelectorAll('main button')).find((b) => /Download PDF/i.test(b.innerText || ''));
          dl?.click();
        })()
      `);
      for (let i = 0; i < 40; i++) {
        const hasPdfNotice = await cdp.eval<boolean>(
          `Array.from(document.querySelectorAll('main [role="status"]')).some((el) => /PDF download is unavailable/i.test(el.innerText || ''))`
        );
        if (hasPdfNotice) break;
        await sleep(50);
      }

      const wpFallback = await cdp.eval<{
        articleCount: number;
        hasFallbackNotice: boolean;
        hasPdfNotice: boolean;
        printEnabled: boolean;
        hasErrorBoundary: boolean;
      }>(`
        (() => {
          const notices = Array.from(document.querySelectorAll('main [role="status"]')).map((el) => el.innerText || '');
          const printBtn = Array.from(document.querySelectorAll('main button')).find((b) => /^Print$/i.test((b.innerText || '').trim()));
          return {
            articleCount: document.querySelectorAll('main article').length,
            hasFallbackNotice: notices.some((t) => /unavailable|built-in/i.test(t)),
            hasPdfNotice: notices.some((t) => /PDF download is unavailable/i.test(t)),
            printEnabled: Boolean(printBtn && !printBtn.disabled),
            hasErrorBoundary: Boolean(document.querySelector('section[role="alert"] h1')?.textContent?.includes('went wrong')),
          };
        })()
      `);

      if (
        wpFallback.articleCount !== 3 ||
        !wpFallback.hasFallbackNotice ||
        !wpFallback.hasPdfNotice ||
        !wpFallback.printEnabled ||
        wpFallback.hasErrorBoundary ||
        pageErrors.length > 0 ||
        consoleErrors.length > 0
      ) {
        cloudFallbackOk = false;
        cloudFallbackDetails.push(`WordProblems 503: ${JSON.stringify({ wpFallback, pageErrors, consoleErrors })}`);
      }

      // 4b. Offline / Network abort on /division?mode=guided (Story Mode Remix + Download PDF)
      interceptMode = 'offline';
      resetCollectors('/division?offline', '1280x800-cloud-fallback');
      await coldNavigateUrl(`${cloudWebUrl}/#/division?mode=guided`);
      await cdp.eval(`
        (() => {
          const sm = Array.from(document.querySelectorAll('main button')).find((b) => /Story Mode/i.test(b.innerText || ''));
          sm?.click();
        })()
      `);
      await waitForDomSettle();
      await cdp.eval(`
        (() => {
          const remix = Array.from(document.querySelectorAll('main button')).find((b) => /Remix this story/i.test(b.innerText || ''));
          remix?.click();
        })()
      `);
      for (let i = 0; i < 40; i++) {
        const hasNotice = await cdp.eval<boolean>(
          `Array.from(document.querySelectorAll('main [role="status"], main p')).some((el) => /unavailable|reach|built-in/i.test(el.innerText || ''))`
        );
        if (hasNotice) break;
        await sleep(50);
      }
      await cdp.eval(`
        (() => {
          const dl = Array.from(document.querySelectorAll('main button')).find((b) => /Download PDF/i.test(b.innerText || ''));
          dl?.click();
        })()
      `);
      for (let i = 0; i < 40; i++) {
        const hasPdfNotice = await cdp.eval<boolean>(
          `Array.from(document.querySelectorAll('main [role="status"], main p')).some((el) => /PDF.*unavailable|use Print/i.test(el.innerText || ''))`
        );
        if (hasPdfNotice) break;
        await sleep(50);
      }
      const divFallback = await cdp.eval<{
        hasStoryBody: boolean;
        hasNotice: boolean;
        printEnabled: boolean;
        hasErrorBoundary: boolean;
      }>(`
        (() => {
          const ws = document.getElementById('app-shell-workspace');
          const txt = ws?.innerText || '';
          const printBtn = Array.from(ws?.querySelectorAll('button') || []).find((b) => /Print Worksheet/i.test(b.innerText || ''));
          return {
            hasStoryBody: txt.length > 100 && !/\\bundefined\\b|\\bNaN\\b/.test(txt),
            hasNotice: /unavailable|reach|built-in|use Print/i.test(txt),
            printEnabled: Boolean(printBtn && !printBtn.disabled),
            hasErrorBoundary: Boolean(document.querySelector('section[role="alert"] h1')?.textContent?.includes('went wrong')),
          };
        })()
      `);
      if (
        !divFallback.hasStoryBody ||
        !divFallback.hasNotice ||
        !divFallback.printEnabled ||
        divFallback.hasErrorBoundary ||
        pageErrors.length > 0 ||
        consoleErrors.length > 0
      ) {
        cloudFallbackOk = false;
        cloudFallbackDetails.push(`Division offline: ${JSON.stringify({ divFallback, pageErrors, consoleErrors })}`);
      }
    } finally {
      suppressCloudFallbackErrors = false;
      try {
        await cdp.send('Fetch.disable');
      } catch {
        // ignore
      }
    }

    recordProbe(
      {
        name: 'R3 Probe 4: Cloud API 503 / offline graceful degradation to built-in stories & Print',
        ok: cloudFallbackOk,
        detail: cloudFallbackOk
          ? '503 and offline aborts degraded cleanly to friendly fallback notices, playable built-in stories, and working Print with 0 crashes'
          : cloudFallbackDetails.join(' | '),
      },
      '/cloud-fallback-probe',
      '1280x800'
    );

    // R3 Probe 5: Chromebook 4x-CPU performance budget & 20-route memory-leak audit
    let perfLeakOk = true;
    const perfLeakDetails: string[] = [];
    let max4xCpuMs = 0;
    let heapDeltaMB = 0;
    let nodeDelta = 0;
    let listenerDelta = 0;

    const readPerfMetrics = async (): Promise<{
      heapBytes: number;
      nodes: number;
      listeners: number;
    }> => {
      const res = (await cdp!.send('Performance.getMetrics')) as {
        metrics?: Array<{ name?: string; value?: number }>;
      };
      const map = new Map<string, number>();
      for (const m of res.metrics ?? []) {
        if (typeof m.name === 'string' && typeof m.value === 'number') {
          map.set(m.name, m.value);
        }
      }
      return {
        heapBytes: map.get('JSHeapUsedSize') ?? 0,
        nodes: map.get('Nodes') ?? 0,
        listeners: map.get('JSEventListeners') ?? 0,
      };
    };

    const forceGc = async (): Promise<void> => {
      try {
        await cdp!.send('HeapProfiler.collectGarbage');
      } catch {
        // HeapProfiler may be unavailable on some builds
      }
      await sleep(150);
    };

    try {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: 1366,
        height: 768,
        deviceScaleFactor: 1,
        mobile: false,
      });

      const cpuRoutes = [
        '/',
        '/division?mode=guided',
        '/warm-up?grade=5&unit=1',
        '/exit-ticket?topic=unit-2',
        '/gk/unit-1/counting-10',
      ];
      const routeTimings: string[] = [];

      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      try {
        for (const r of cpuRoutes) {
          const t0 = Date.now();
          await coldNavigateUrl(`${baseUrl}/#${r}`);
          const elapsed = Date.now() - t0;
          if (elapsed > max4xCpuMs) max4xCpuMs = elapsed;
          routeTimings.push(`${r}=${elapsed}ms`);
          if (elapsed > 4000) {
            perfLeakOk = false;
            perfLeakDetails.push(`4x-CPU route load ${r} took ${elapsed}ms (> 4000ms)`);
            issues.push({
              severity: 'P1',
              kind: 'perf-budget',
              route: r,
              viewport: '1366x768-4x-cpu',
              message: `Route load took ${elapsed}ms under 4x CPU throttling (budget: <= 4000ms).`,
            });
          }
        }
      } finally {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      }

      await cdp.send('Performance.enable');
      await coldNavigateUrl(`${baseUrl}/#/`);
      await waitForDomSettle();
      await forceGc();
      const baselineMetrics = await readPerfMetrics();

      const leakCycleRoutes = [
        '/gk/unit-1/counting-10',
        '/g1/unit-2/story-problems',
        '/g2/unit-6/geometry-time-money',
        '/g3/unit-5/fractions-number-line',
        '/g4/unit-7/angles-shapes',
        '/division?mode=guided',
        '/warm-up?grade=5&unit=1',
        '/exit-ticket?topic=unit-2',
        '/review-packet?grade=4',
        '/word-problems',
      ];
      for (let cycle = 0; cycle < 2; cycle++) {
        for (const r of leakCycleRoutes) {
          await cdp.eval(`window.location.hash = ${JSON.stringify(`#${r}`)}`);
          await waitForDomSettle();
        }
      }
      await cdp.eval(`window.location.hash = '#/'`);
      await waitForDomSettle();
      await forceGc();
      await sleep(50);
      const endMetrics = await readPerfMetrics();

      heapDeltaMB = (endMetrics.heapBytes - baselineMetrics.heapBytes) / (1024 * 1024);
      nodeDelta = endMetrics.nodes - baselineMetrics.nodes;
      listenerDelta = endMetrics.listeners - baselineMetrics.listeners;

      if (heapDeltaMB >= 25) {
        perfLeakOk = false;
        perfLeakDetails.push(`Heap grew ${heapDeltaMB.toFixed(1)} MB (>= 25 MB)`);
        issues.push({
          severity: 'P1',
          kind: 'memory-leak',
          route: '/memory-leak-probe',
          viewport: '1366x768',
          message: `JS heap grew by ${heapDeltaMB.toFixed(1)} MB across 20 route transitions (budget: < 25 MB).`,
        });
      }
      if (nodeDelta >= 1500) {
        perfLeakOk = false;
        perfLeakDetails.push(`DOM Nodes grew ${nodeDelta} (>= 1500)`);
        issues.push({
          severity: 'P1',
          kind: 'memory-leak',
          route: '/memory-leak-probe',
          viewport: '1366x768',
          message: `DOM Nodes grew by ${nodeDelta} across 20 route transitions (budget: < 1500).`,
        });
      }
      if (listenerDelta >= 300) {
        perfLeakOk = false;
        perfLeakDetails.push(`Event listeners grew ${listenerDelta} (>= 300)`);
        issues.push({
          severity: 'P1',
          kind: 'memory-leak',
          route: '/memory-leak-probe',
          viewport: '1366x768',
          message: `JS event listeners grew by ${listenerDelta} across 20 route transitions (budget: < 300).`,
        });
      }

      if (perfLeakOk) {
        perfLeakDetails.push(
          `max 4x-CPU load ${max4xCpuMs}ms (<= 4000ms) [${routeTimings.join(', ')}] · 20-route deltas: heap=${heapDeltaMB >= 0 ? '+' : ''}${heapDeltaMB.toFixed(2)}MB, nodes=${nodeDelta >= 0 ? '+' : ''}${nodeDelta}, listeners=${listenerDelta >= 0 ? '+' : ''}${listenerDelta}`
        );
      }
    } catch (err) {
      perfLeakOk = false;
      const msg = err instanceof Error ? err.message : String(err);
      perfLeakDetails.push(msg);
    }

    recordProbe(
      {
        name: 'R3 Probe 5: Chromebook 4x-CPU perf budget & 20-route memory-leak audit',
        ok: perfLeakOk,
        detail: perfLeakDetails.join(' | '),
      },
      '/perf-memory-probe',
      '1366x768'
    );

    // ==================== R3 Probe 6: Student-Locked Anti-Cheat DOM & URL Guard ====================
    if (isDirectRun) console.log('[audit] R3 Probe 6: student-locked anti-cheat DOM & URL guard...');
    await setViewport(1280, 800, false);
    let antiCheatOk = true;
    const antiCheatDetails: string[] = [];

    const checkStudentLockedRoute = async (
      hashRoute: string,
      expectedQuestions: ReturnType<typeof generateExitTicket>,
      forbiddenControlPatterns: readonly string[],
      originUrl: string
    ) => {
      resetCollectors(hashRoute, '1280x800-r3-anticheat');
      await coldNavigateUrl(`${originUrl}/${hashRoute}`);
      await auditCurrentDom(true);

      const nonChoiceAnswers = expectedQuestions
        .filter((q) => q.inputKind !== 'choice')
        .map((q) => ({
          id: q.id,
          prompt: q.prompt,
          expected: q.expectedDisplay.trim(),
        }))
        .filter(
          (item) =>
            item.expected.length > 1 &&
            !/^\d$/.test(item.expected) &&
            !item.prompt.includes(item.expected)
        );

      const domAudit = await cdp!.eval<{
        leakedControls: string[];
        hasBuilderForm: boolean;
        innerText: string;
        textContent: string;
        attrDump: string;
        innerHtml: string;
        scrollOverflow: boolean;
      }>(`
        (() => {
          const ws = document.getElementById('app-shell-workspace') || document.body;
          const visibleControls = Array.from(ws.querySelectorAll('button, a, summary, [role="tab"]'))
            .map((el) => (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim())
            .filter(Boolean);
          const patterns = ${JSON.stringify(forbiddenControlPatterns)};
          const leakedControls = visibleControls.filter((txt) =>
            patterns.some((p) => new RegExp(p, 'i').test(txt))
          );
          const hasBuilderForm = Boolean(
            ws.querySelector('[role="tablist"][aria-label*="grade" i], #print-worksheet-root')
          );
          const attrParts = [];
          for (const el of ws.querySelectorAll('*')) {
            for (const attr of el.attributes) {
              if (
                attr.name === 'aria-label' ||
                attr.name === 'title' ||
                attr.name === 'value' ||
                attr.name === 'placeholder' ||
                attr.name === 'alt' ||
                attr.name.startsWith('data-')
              ) {
                attrParts.push(attr.value);
              }
            }
          }
          const cleanedHtml = (ws.innerHTML || '').replace(
            /\\s(?:class|viewBox|d|points|stroke-dasharray|stroke-width|width|height|x|y|x1|y1|x2|y2|cx|cy|r)=("[^"]*"|'[^']*')/gi,
            ''
          );
          return {
            leakedControls,
            hasBuilderForm,
            innerText: ws.innerText || '',
            textContent: ws.textContent || '',
            attrDump: attrParts.join(' '),
            innerHtml: cleanedHtml,
            scrollOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          };
        })()
      `);

      if (domAudit.leakedControls.length > 0) {
        antiCheatOk = false;
        antiCheatDetails.push(
          `${hashRoute}: exposed teacher control(s): ${domAudit.leakedControls.slice(0, 4).join(', ')}`
        );
      }
      if (domAudit.hasBuilderForm) {
        antiCheatOk = false;
        antiCheatDetails.push(`${hashRoute}: exposed teacher builder tablist or print sheet`);
      }
      if (domAudit.scrollOverflow) {
        antiCheatOk = false;
        antiCheatDetails.push(`${hashRoute}: horizontal overflow`);
      }
      if (consoleErrors.length > 0 || pageErrors.length > 0) {
        antiCheatOk = false;
        antiCheatDetails.push(`${hashRoute}: console/page error`);
      }

      for (const ans of nonChoiceAnswers) {
        const escaped = ans.expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const tokenRe = new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`);
        if (tokenRe.test(domAudit.innerText) || tokenRe.test(domAudit.textContent)) {
          antiCheatOk = false;
          antiCheatDetails.push(`${hashRoute}: expectedDisplay "${ans.expected}" leaked in innerText/textContent`);
        }
        if (tokenRe.test(domAudit.attrDump)) {
          antiCheatOk = false;
          antiCheatDetails.push(`${hashRoute}: expectedDisplay "${ans.expected}" leaked in DOM attributes`);
        }
        if (tokenRe.test(domAudit.innerHtml)) {
          antiCheatOk = false;
          antiCheatDetails.push(`${hashRoute}: expectedDisplay "${ans.expected}" leaked in innerHTML`);
        }
      }
    };

    await checkStudentLockedRoute(
      '#/exit-ticket?topic=unit-2&s=202605&go=1',
      generateExitTicket('unit-2', 5, 202605),
      [
        'Teacher Builder',
        'Print Exit Ticket',
        'Download PDF',
        'Teacher Answer Key',
        'Show Answer Key',
        'Hide Answer Key',
        'Show Key',
        'Copy Student Link',
        'Show QR Code',
      ],
      baseUrl
    );
    await checkStudentLockedRoute(
      '#/word-problems?grade=5&s=202605&student=1',
      generateExitTicket('mixed', 4, 202605),
      [
        '^Print$',
        'Download PDF',
        'Teacher Answer Key',
        'Show Answer Key',
        'Hide Answer Key',
        'Show Key',
        'Copy Student Link',
        'Student Copy Only',
        'Include Teacher Answer Key',
      ],
      baseUrl
    );

    recordProbe(
      {
        name: 'R3 Probe 6: Student-locked anti-cheat DOM & URL guard (&go=1, &student=1)',
        ok: antiCheatOk,
        detail: antiCheatOk
          ? 'Zero teacher controls, builder forms, or non-choice multi-char expectedDisplay leaks on #/exit-ticket?topic=unit-2&s=202605&go=1 and #/word-problems?grade=5&s=202605&student=1'
          : antiCheatDetails.join(' | '),
      },
      '/r3-anticheat-probe',
      '1280x800'
    );
    if (isDirectRun) {
      console.log(`[audit] R3 Probe 6 anti-cheat: ok=${antiCheatOk} ${antiCheatDetails.join(' | ')}`);
    }

    // ==================== R3 Probe 7: Real Interactive SVG Manipulatives Across K–5 ====================
    if (isDirectRun) console.log('[audit] R3 Probe 7: real interactive SVG manipulatives across K-5...');
    await setViewport(1280, 800, false);
    let manipOk = true;
    const manipDetails: string[] = [];

    // 7a. Kindergarten Ten-Frame & NumberBond (#/gk/unit-5/make-10?mode=explore)
    {
      const route = '/gk/unit-5/make-10?mode=explore';
      resetCollectors(route, '1280x800-r3-svg-k');
      await coldNavigateUrl(`${baseUrl}/#${route}`);
      const before = await cdp.eval<{ slot8Pressed: string | null; bondAria: string; hasRevealBtn: boolean }>(`
        (() => {
          const tf = document.querySelector('div[role="group"][aria-label*="10-frame" i]');
          const slot8 = tf?.querySelector('button[aria-label^="Slot 8:"]');
          const bond = document.querySelector('div[role="group"][aria-label*="Number bond" i], div[role="img"][aria-label*="Number bond" i]');
          const revealBtn = bond?.querySelector('g[role="button"][aria-label^="Reveal "]');
          return {
            slot8Pressed: slot8?.getAttribute('aria-pressed') ?? null,
            bondAria: bond?.getAttribute('aria-label') ?? '',
            hasRevealBtn: Boolean(revealBtn),
          };
        })()
      `);
      await cdp.eval(`
        (() => {
          const tf = document.querySelector('div[role="group"][aria-label*="10-frame" i]');
          const slot8 = tf?.querySelector('button[aria-label^="Slot 8:"]');
          slot8?.click();
        })()
      `);
      await waitForDomSettle();
      await cdp.eval(`
        (() => {
          const bond = document.querySelector('div[role="group"][aria-label*="Number bond" i]');
          const revealBtn = bond?.querySelector('g[role="button"][aria-label^="Reveal "]');
          revealBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForDomSettle();
      const after = await cdp.eval<{ slot8Pressed: string | null; bondAria: string; wsText: string }>(`
        (() => {
          const tf = document.querySelector('div[role="group"][aria-label*="10-frame" i]');
          const slot8 = tf?.querySelector('button[aria-label^="Slot 8:"]');
          const bond = document.querySelector('div[role="group"][aria-label*="Number bond" i], div[role="img"][aria-label*="Number bond" i]');
          return {
            slot8Pressed: slot8?.getAttribute('aria-pressed') ?? null,
            bondAria: bond?.getAttribute('aria-label') ?? '',
            wsText: document.getElementById('app-shell-workspace')?.innerText || '',
          };
        })()
      `);
      await auditCurrentDom(true);
      if (
        before.slot8Pressed !== 'false' ||
        after.slot8Pressed !== 'true' ||
        !before.hasRevealBtn ||
        !after.bondAria.includes('part 1 8') ||
        !after.bondAria.includes('part 2 2') ||
        !/8\s*\+\s*2\s*=\s*10/.test(after.wsText) ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        manipOk = false;
        manipDetails.push(`K TenFrame/Bond: ${JSON.stringify({ before, after: { ...after, wsText: after.wsText.slice(0, 120) } })}`);
      }
    }

    // 7b. Grade 2 Clock & Coins (#/g2/unit-6/geometry-time-money?mode=explore&tab=time & tab=money)
    {
      const timeRoute = '/g2/unit-6/geometry-time-money?mode=explore&tab=time';
      resetCollectors(timeRoute, '1280x800-r3-svg-g2-time');
      await coldNavigateUrl(`${baseUrl}/#${timeRoute}`);
      const beforeTime = await cdp.eval<string>(
        `document.querySelector('div[role="group"][aria-label*="Analog clock" i]')?.getAttribute('aria-label') || ''`
      );
      await cdp.eval(`
        (() => {
          const clk = document.querySelector('div[role="group"][aria-label*="Analog clock" i]');
          const btn = clk?.querySelector('button[aria-label*="+5 min"]');
          btn?.click();
        })()
      `);
      await waitForDomSettle();
      const afterTime = await cdp.eval<string>(
        `document.querySelector('div[role="group"][aria-label*="Analog clock" i]')?.getAttribute('aria-label') || ''`
      );
      await auditCurrentDom(true);
      if (
        !beforeTime.includes('8:15') ||
        !afterTime.includes('8:20') ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        manipOk = false;
        manipDetails.push(`G2 Clock: before="${beforeTime}", after="${afterTime}"`);
      }

      const moneyRoute = '/g2/unit-6/geometry-time-money?mode=explore&tab=money';
      resetCollectors(moneyRoute, '1280x800-r3-svg-g2-money');
      await coldNavigateUrl(`${baseUrl}/#${moneyRoute}`);
      const beforeMoney = await cdp.eval<{ count: number; totalAria: string }>(`
        (() => {
          const tray = document.querySelector('div[role="group"][aria-label*="Coins tray" i]');
          return {
            count: tray?.querySelectorAll('button[aria-label*="tap to remove"]').length ?? 0,
            totalAria: tray?.getAttribute('aria-label') || '',
          };
        })()
      `);
      await cdp.eval(`
        (() => {
          const tray = document.querySelector('div[role="group"][aria-label*="Coins tray" i]');
          const addQ = tray?.querySelector('button[aria-label^="Add Quarter"]');
          addQ?.click();
        })()
      `);
      await waitForDomSettle();
      const afterMoney = await cdp.eval<{ count: number; totalAria: string }>(`
        (() => {
          const tray = document.querySelector('div[role="group"][aria-label*="Coins tray" i]');
          return {
            count: tray?.querySelectorAll('button[aria-label*="tap to remove"]').length ?? 0,
            totalAria: tray?.getAttribute('aria-label') || '',
          };
        })()
      `);
      await auditCurrentDom(true);
      if (
        afterMoney.count !== beforeMoney.count + 1 ||
        afterMoney.totalAria === beforeMoney.totalAria ||
        !afterMoney.totalAria.includes('92 cents') ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        manipOk = false;
        manipDetails.push(`G2 Coins: before=${JSON.stringify(beforeMoney)}, after=${JSON.stringify(afterMoney)}`);
      }
    }

    // 7c. Grade 3 Fraction Number Line (#/g3/unit-5/fractions-number-line?mode=explore)
    {
      const route = '/g3/unit-5/fractions-number-line?mode=explore';
      resetCollectors(route, '1280x800-r3-svg-g3');
      await coldNavigateUrl(`${baseUrl}/#${route}`);
      const beforeNl = await cdp.eval<string>(
        `document.querySelector('svg[role="group"][aria-label*="fraction number line" i] g[role="button"][aria-pressed="true"]')?.getAttribute('aria-label') || ''`
      );
      await cdp.eval(`
        (() => {
          const nl = document.querySelector('svg[role="group"][aria-label*="fraction number line" i]');
          const tick = nl?.querySelector('g[role="button"][aria-label="Select 1/4"]');
          tick?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForDomSettle();
      const afterNl = await cdp.eval<string>(
        `document.querySelector('svg[role="group"][aria-label*="fraction number line" i] g[role="button"][aria-pressed="true"]')?.getAttribute('aria-label') || ''`
      );
      await auditCurrentDom(true);
      if (
        beforeNl !== 'Select 3/4' ||
        afterNl !== 'Select 1/4' ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        manipOk = false;
        manipDetails.push(`G3 FractionNumberLine: before="${beforeNl}", after="${afterNl}"`);
      }
    }

    // 7d. Grade 4 Protractor & Symmetry (#/g4/unit-7/angles-shapes?mode=explore & tab=shapes-symmetry)
    {
      const protRoute = '/g4/unit-7/angles-shapes?mode=explore';
      resetCollectors(protRoute, '1280x800-r3-svg-g4-prot');
      await coldNavigateUrl(`${baseUrl}/#${protRoute}`);
      await cdp.eval(`
        (() => {
          const slider = document.querySelector('input[aria-label="Angle degree slider"], input[aria-label="Custom angle degrees"]');
          if (slider) {
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(slider, '120');
            slider.dispatchEvent(new Event('input', { bubbles: true }));
            slider.dispatchEvent(new Event('change', { bubbles: true }));
          }
        })()
      `);
      await waitForDomSettle();
      const afterProt = await cdp.eval<{ sliderVal: string; wsText: string }>(`
        (() => ({
          sliderVal: document.querySelector('input[aria-label="Angle degree slider"], input[aria-label="Custom angle degrees"]')?.value || '',
          wsText: document.getElementById('app-shell-workspace')?.innerText || '',
        }))()
      `);
      await auditCurrentDom(true);
      if (
        afterProt.sliderVal !== '120' ||
        !/120°/.test(afterProt.wsText) ||
        !/Obtuse/i.test(afterProt.wsText) ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        manipOk = false;
        manipDetails.push(`G4 Protractor: slider=${afterProt.sliderVal}`);
      }

      const symRoute = '/g4/unit-7/angles-shapes?mode=explore&tab=shapes-symmetry';
      resetCollectors(symRoute, '1280x800-r3-svg-g4-sym');
      await coldNavigateUrl(`${baseUrl}/#${symRoute}`);
      await cdp.eval(`
        (() => {
          const fold = document.querySelector('svg g[role="button"][aria-label^="Test fold line:"]');
          fold?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForDomSettle();
      const afterSym = await cdp.eval<string>(
        `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
      );
      await auditCurrentDom(true);
      if (afterSym.trim().length < 5 || consoleErrors.length > 0 || pageErrors.length > 0) {
        manipOk = false;
        manipDetails.push(`G4 Symmetry fold: status="${afterSym}"`);
      }
    }

    // 7e. Grade 5 Coordinate Plane (#/unit-7/coordinate-plane?mode=guided)
    {
      const route = '/unit-7/coordinate-plane?mode=guided';
      resetCollectors(route, '1280x800-r3-svg-g5');
      await coldNavigateUrl(`${baseUrl}/#${route}`);
      await cdp.eval(`
        (() => {
          const svg = document.querySelector('svg[role="group"][aria-label="First-quadrant coordinate plane 0 to 10"]');
          const hit = svg?.querySelector('circle[role="button"][aria-label="Plot point (3, 4)"]');
          hit?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForDomSettle();
      const afterCoord = await cdp.eval<string>(
        `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
      );
      await auditCurrentDom(true);
      if (afterCoord.trim().length < 5 || consoleErrors.length > 0 || pageErrors.length > 0) {
        manipOk = false;
        manipDetails.push(`G5 CoordinatePlane: status="${afterCoord}"`);
      }
    }

    recordProbe(
      {
        name: 'R3 Probe 7: Real interactive SVG manipulatives across K–5 (TenFrame, Bond, Clock, Coins, FractionLine, Protractor, Symmetry, CoordPlane)',
        ok: manipOk,
        detail: manipOk
          ? 'All 8 interactive SVG manipulatives across Grades K, 2, 3, 4, 5 updated state & ARIA/readouts with 0 console/page/SVG issues'
          : manipDetails.join(' | '),
      },
      '/r3-svg-manipulatives',
      '1280x800'
    );
    if (isDirectRun) {
      console.log(`[audit] R3 Probe 7 SVG manipulatives: ok=${manipOk} ${manipDetails.join(' | ')}`);
    }

    // ==================== R3 Probe 8: Pure Keyboard-Only Classroom Flow & aria-live Announcements ====================
    if (isDirectRun) console.log('[audit] R3 Probe 8: pure keyboard-only classroom flow & aria-live...');
    await setViewport(1280, 800, false);
    let keyboardOk = true;
    const keyboardDetails: string[] = [];

    const dispatchKey = async (
      key: string,
      code: string,
      vk: number,
      text?: string
    ) => {
      await cdp!.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key,
        code,
        windowsVirtualKeyCode: vk,
        ...(text !== undefined ? { text, unmodifiedText: text } : {}),
      });
      await cdp!.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key,
        code,
        windowsVirtualKeyCode: vk,
      });
    };

    const typeKeyboardString = async (val: string) => {
      for (const ch of val) {
        if (ch >= '0' && ch <= '9') {
          await dispatchKey(ch, `Digit${ch}`, ch.charCodeAt(0), ch);
        } else if (ch === '/') {
          await dispatchKey('/', 'Slash', 191, '/');
        } else if (ch === '.') {
          await dispatchKey('.', 'Period', 190, '.');
        } else if (ch === ',') {
          await dispatchKey(',', 'Comma', 188, ',');
        } else if (ch === ':') {
          await dispatchKey(':', 'Semicolon', 186, ':');
        } else {
          await dispatchKey(ch, '', 0, ch);
        }
        await sleep(15);
      }
    };

    const tabUntilActive = async (predicateExpr: string, maxTabs = 90): Promise<boolean> => {
      for (let i = 0; i < maxTabs; i++) {
        const matched = await cdp!.eval<boolean>(
          `(() => { const el = document.activeElement; return Boolean(el && (${predicateExpr})); })()`
        );
        if (matched) return true;
        await dispatchKey('Tab', 'Tab', 9);
        await sleep(15);
      }
      return false;
    };

    // 8a. Box Division Guided (#/division?mode=guided, default 768 ÷ 24: Hundreds 0 -> Tens 3)
    {
      const route = '/division?mode=guided';
      resetCollectors(route, '1280x800-r3-keyboard-div');
      await coldNavigateUrl(`${baseUrl}/#${route}`);

      // Step 0-4 (Hundreds box: 7 ÷ 24 = 0, 0 × 24 = 0, 7 − 0 = 7, Yes 7 < 24, Bring Up 7 -> 76)
      const focusedHQuotient = await tabUntilActive(
        `el.getAttribute('aria-label') === 'Quotient digit'`
      );
      if (!focusedHQuotient) {
        keyboardOk = false;
        keyboardDetails.push('Division: could not Tab to Hundreds Quotient digit input');
      } else {
        await typeKeyboardString('0');
        await dispatchKey('Enter', 'Enter', 13, '\r');
        await waitForDomSettle();
        const liveH1 = await cdp.eval<string>(
          `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
        );

        const focusedHProduct = await tabUntilActive(
          `el.getAttribute('aria-label') === 'Product'`
        );
        if (!focusedHProduct) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Hundreds Product input');
        } else {
          await typeKeyboardString('0');
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }

        const focusedHRem = await tabUntilActive(
          `el.getAttribute('aria-label') === 'Remainder'`
        );
        if (!focusedHRem) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Hundreds Remainder input');
        } else {
          await typeKeyboardString('7');
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }

        const focusedHCheck = await tabUntilActive(
          `el.tagName === 'BUTTON' && /^Yes,\\s*7\\s*<\\s*24/i.test((el.innerText || '').trim())`
        );
        if (!focusedHCheck) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Yes, 7 < 24 button');
        } else {
          await dispatchKey(' ', 'Space', 32, ' ');
          await waitForDomSettle();
        }

        const focusedHBringUp = await tabUntilActive(
          `el.tagName === 'BUTTON' && /Bring Up 7/i.test((el.innerText || '').trim())`
        );
        if (!focusedHBringUp) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Bring Up 7 button');
        } else {
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }

        // Step 5-9 (Tens box: 76 ÷ 24 = 3, 3 × 24 = 72, 76 − 72 = 4, Yes 4 < 24, Bring Up 4 -> 48)
        const focusedQuotient = await tabUntilActive(
          `el.getAttribute('aria-label') === 'Quotient digit'`
        );
        if (!focusedQuotient) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Tens Quotient digit input');
        } else {
          await typeKeyboardString('3');
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }
        const live1 = await cdp.eval<string>(
          `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
        );

        const focusedProduct = await tabUntilActive(
          `el.getAttribute('aria-label') === 'Product'`
        );
        if (!focusedProduct) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Tens Product input');
        } else {
          await typeKeyboardString('72');
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }
        const live2 = await cdp.eval<string>(
          `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
        );

        const focusedRem = await tabUntilActive(
          `el.getAttribute('aria-label') === 'Remainder'`
        );
        if (!focusedRem) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Tens Remainder input');
        } else {
          await typeKeyboardString('4');
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }
        const live3 = await cdp.eval<string>(
          `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
        );

        const focusedCheckBtn = await tabUntilActive(
          `el.tagName === 'BUTTON' && /^Yes,\\s*4\\s*<\\s*24/i.test((el.innerText || '').trim())`
        );
        if (!focusedCheckBtn) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Yes, 4 < 24 button');
        } else {
          await dispatchKey(' ', 'Space', 32, ' ');
          await waitForDomSettle();
        }
        const live4 = await cdp.eval<string>(
          `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
        );

        const focusedBringUp = await tabUntilActive(
          `el.tagName === 'BUTTON' && /Bring Up 4/i.test((el.innerText || '').trim())`
        );
        if (!focusedBringUp) {
          keyboardOk = false;
          keyboardDetails.push('Division: could not Tab to Bring Up 4 button');
        } else {
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }
        const live5 = await cdp.eval<string>(
          `document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]')?.innerText || ''`
        );

        if (
          !/24\s*×\s*0\s*=\s*0/.test(liveH1) ||
          !/24\s*×\s*3\s*=\s*72/.test(live1) ||
          !/3\s*×\s*24\s*=\s*72/.test(live2) ||
          !/76\s*−\s*72\s*=\s*4/.test(live3) ||
          !/4\s*<\s*24/.test(live4) ||
          !/Carried\s*4\s*up/i.test(live5) ||
          consoleErrors.length > 0 ||
          pageErrors.length > 0
        ) {
          keyboardOk = false;
          keyboardDetails.push(`Division aria-live: ${JSON.stringify({ liveH1, live1, live2, live3, live4, live5 })}`);
        }
      }
    }

    // 8b. Exit Ticket Student Flow (#/exit-ticket?topic=unit-2&s=202605&go=1)
    {
      const route = '/exit-ticket?topic=unit-2&s=202605&go=1';
      resetCollectors(route, '1280x800-r3-keyboard-exit');
      await coldNavigateUrl(`${baseUrl}/#${route}`);
      const q0 = generateExitTicket('unit-2', 5, 202605)[0];

      if (q0.inputKind === 'choice') {
        const focusedChoice = await tabUntilActive(
          `el.tagName === 'BUTTON' && (el.innerText || '').trim() === ${JSON.stringify(q0.expectedDisplay)}`
        );
        if (!focusedChoice) {
          keyboardOk = false;
          keyboardDetails.push(`ExitTicket: could not Tab to choice "${q0.expectedDisplay}"`);
        } else {
          await dispatchKey(' ', 'Space', 32, ' ');
          await waitForDomSettle();
        }
      } else {
        const focusedInput = await tabUntilActive(
          `el.getAttribute('aria-label') === 'Answer for problem 1'`
        );
        if (!focusedInput) {
          keyboardOk = false;
          keyboardDetails.push('ExitTicket: could not Tab to Answer for problem 1');
        } else {
          await typeKeyboardString(q0.expectedDisplay);
          await dispatchKey('Enter', 'Enter', 13, '\r');
          await waitForDomSettle();
        }
      }

      const exitLive = await cdp.eval<{ text: string; hasPolite: boolean; solvedText: string }>(`
        (() => {
          const st = document.querySelector('#app-shell-workspace [role="status"][aria-live="polite"]');
          const ws = document.getElementById('app-shell-workspace')?.innerText || '';
          const m = /(\\d+\\s*\\/\\s*5\\s*Solved)/i.exec(ws);
          return {
            text: st?.innerText || '',
            hasPolite: Boolean(st),
            solvedText: m ? m[1] : '',
          };
        })()
      `);

      const focusedNext = await tabUntilActive(
        `el.tagName === 'BUTTON' && /Next Problem/i.test((el.innerText || '').trim())`
      );
      if (!focusedNext) {
        keyboardOk = false;
        keyboardDetails.push('ExitTicket: could not Tab to Next Problem button');
      } else {
        await dispatchKey('Enter', 'Enter', 13, '\r');
        await waitForDomSettle();
      }
      const onProblem2 = await cdp.eval<boolean>(
        `/Problem\\s+2\\b/i.test(document.getElementById('app-shell-workspace')?.innerText || '')`
      );

      if (
        !exitLive.hasPolite ||
        exitLive.text.trim().length < 3 ||
        !/1\s*\/\s*5\s*Solved/i.test(exitLive.solvedText) ||
        !onProblem2 ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0
      ) {
        keyboardOk = false;
        keyboardDetails.push(
          `ExitTicket keyboard: ${JSON.stringify({ exitLive, onProblem2, consoleErrors, pageErrors })}`
        );
      }
    }

    recordProbe(
      {
        name: 'R3 Probe 8: Pure keyboard-only classroom flow & [role="status"][aria-live="polite"] announcements',
        ok: keyboardOk,
        detail: keyboardOk
          ? 'Completed Box Division numeric + check/bringUp steps and Exit Ticket submit + Next Problem using pure Tab/Enter/Space/digit key events with live aria-live="polite" updates'
          : keyboardDetails.join(' | '),
      },
      '/r3-keyboard-aria-live',
      '1280x800'
    );
    if (isDirectRun) {
      console.log(`[audit] R3 Probe 8 keyboard/aria-live: ok=${keyboardOk} ${keyboardDetails.join(' | ')}`);
    }
  } finally {
    if (cdp) cdp.close();
    killTree(edgeProc);
    killTree(apiProc);
    if (cloudWebServer) await cloudWebServer.close();
    await distServer.close();
    try {
      await sleep(250);
      fs.rmSync(tmpProfile, { recursive: true, force: true });
      if (tmpCloudDist) {
        fs.rmSync(tmpCloudDist, { recursive: true, force: true });
      }
    } catch {
      // ignore temp cleanup lock
    }
  }

  return {
    ok: issues.length === 0,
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
      for (const probe of report.probes) {
        console.log(`  [${probe.ok ? 'PASS' : 'FAIL'}] ${probe.name}: ${probe.detail}`);
      }
      if (report.issues.length > 0) {
        for (const issue of report.issues) {
          console.log(
            `  [${issue.severity}] ${issue.kind} ${issue.route} @ ${issue.viewport}: ${issue.message}`
          );
        }
      }
      process.exit(report.ok ? 0 : 1);
    })
    .catch((err) => {
      console.error('Runtime Browser Audit crashed:', err);
      process.exit(1);
    });
}
