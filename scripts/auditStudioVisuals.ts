import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDIO_ROUTE_LIST } from '../src/data/studioRoutes.ts';
import { buildHeadlessBrowserArgs, findBrowserExecutable } from './browserDiscovery.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const OUT_DIR = path.join(REPO_ROOT, 'reports', 'studio-visual-sheet');
const SUMMARY_PATH = path.join(OUT_DIR, 'summary.md');

interface ViewportSpec {
  name: 'desktop' | 'mobile';
  width: number;
  height: number;
  mobile: boolean;
}

const DESKTOP_VIEWPORT: ViewportSpec = { name: 'desktop', width: 1280, height: 800, mobile: false };
const MOBILE_VIEWPORT: ViewportSpec = { name: 'mobile', width: 390, height: 844, mobile: true };

interface VisualTarget {
  id: string;
  label: string;
  route: string;
  viewport: ViewportSpec;
  coldMount: boolean;
}

interface DomAuditMetrics {
  scrollWidth: number;
  innerWidth: number;
  svgCount: number;
  diagramSvgCount: number;
  emptySvgs: string[];
  clippedTexts: string[];
  textOverlaps: string[];
  textOverStroke: string[];
  errorBoundaryText: string | null;
}

interface VisualAuditRecord {
  id: string;
  label: string;
  route: string;
  viewportLabel: string;
  svgCount: number;
  diagramSvgCount: number;
  ok: boolean;
  failures: string[];
  screenshotPng: Buffer;
}

const EXTREME_EDGE_CASES: ReadonlyArray<{ id: string; label: string; route: string }> = [
  {
    id: 'edge-g3-ruler-3-4',
    label: 'G3 Narrow 3/4 in Ruler',
    route: '/g3/unit-6/measurement-time?mode=demo&tab=ruler-plot&q=3',
  },
  {
    id: 'edge-g3-scale-400g',
    label: 'G3 Dial Scale 400g',
    route: '/g3/unit-6/measurement-time?mode=explore&tab=volume-mass&mu=g&mv=400',
  },
  {
    id: 'edge-g3-scale-1000g',
    label: 'G3 Dial Scale 1000g',
    route: '/g3/unit-6/measurement-time?mode=explore&tab=volume-mass&mu=g&mv=1000',
  },
  {
    id: 'edge-g5-box-div-4digit',
    label: 'G5 4-Digit Box Division',
    route: '/division?mode=demo&a=4082&b=6',
  },
  {
    id: 'edge-g4-divide-1d',
    label: 'G4 Box Division 1D',
    route: '/g4/unit-6/multi-digit-ops?mode=demo&tab=divide-1d',
  },
  {
    id: 'edge-g3-frac-11-12-w1',
    label: 'G3 Crowded 11/12 (0..1)',
    route: '/g3/unit-5/fractions-number-line?mode=demo&n=11&d=12&w=1',
  },
  {
    id: 'edge-g3-frac-11-12-w3',
    label: 'G3 Crowded 11/12 (0..3)',
    route: '/g3/unit-5/fractions-number-line?mode=demo&n=11&d=12&w=3',
  },
  {
    id: 'edge-g4-protractor-175',
    label: 'G4 Obtuse Protractor 175°',
    route: '/g4/unit-7/angles-shapes?mode=demo&deg=175',
  },
  {
    id: 'edge-gk-counting-10',
    label: 'GK Ten-Frame Explore',
    route: '/gk/unit-1/counting-10?mode=explore',
  },
  {
    id: 'edge-gk-make-10',
    label: 'GK Make-10 & Number Bond',
    route: '/gk/unit-5/make-10?mode=explore',
  },
  {
    id: 'edge-g1-within-20',
    label: 'G1 Within-20 Rekenrek',
    route: '/g1/unit-3/within-20?mode=explore',
  },
];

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

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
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

async function waitForHttpOk(url: string, timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (Date.now() < timeoutMs + start) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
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

  close(): void {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

interface StaticServerHandle {
  url: string;
  setSheetRoute: (pathname: string, contentType: string, body: Buffer | string) => void;
  clearSheetRoutes: () => void;
  close: () => Promise<void>;
}

function startStaticDistServer(distDir: string): Promise<StaticServerHandle> {
  return new Promise((resolve, reject) => {
    const resolvedRoot = path.resolve(distDir);
    const sheetRoutes = new Map<string, { contentType: string; body: Buffer | string }>();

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

      const sheetEntry = sheetRoutes.get(pathname);
      if (sheetEntry) {
        res.statusCode = 200;
        res.setHeader('Content-Type', sheetEntry.contentType);
        res.setHeader('Cache-Control', 'no-store');
        res.end(sheetEntry.body);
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
        res.end(fs.readFileSync(targetPath));
        return;
      }

      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found');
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
        setSheetRoute: (pathname, contentType, body) => {
          sheetRoutes.set(pathname, { contentType, body });
        },
        clearSheetRoutes: () => {
          sheetRoutes.clear();
        },
        close: () =>
          new Promise<void>((resClose) => {
            server.closeAllConnections?.();
            server.close(() => resClose());
          }),
      });
    });
  });
}

function buildVisualTargets(): VisualTarget[] {
  const targets: VisualTarget[] = [];

  for (const entry of STUDIO_ROUTE_LIST) {
    const slug = entry.path.replace(/^\/+/, '').replace(/[^a-zA-Z0-9]+/g, '-');
    targets.push({
      id: `studio-${slug}`,
      label: entry.path,
      route: `${entry.path}?mode=demo`,
      viewport: DESKTOP_VIEWPORT,
      coldMount: false,
    });
  }

  for (const edge of EXTREME_EDGE_CASES) {
    targets.push({
      id: `${edge.id}-desktop`,
      label: `${edge.label} (Desktop)`,
      route: edge.route,
      viewport: DESKTOP_VIEWPORT,
      coldMount: true,
    });
    targets.push({
      id: `${edge.id}-mobile`,
      label: `${edge.label} (Mobile)`,
      route: edge.route,
      viewport: MOBILE_VIEWPORT,
      coldMount: true,
    });
  }

  return targets;
}

const DOM_AUDIT_EXPRESSION = `
(() => {
  const isVisible = (el) => {
    if (el.closest('[hidden], .print-only, .sr-only')) return false;
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const s = window.getComputedStyle(cur);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false;
      cur = cur.parentElement;
    }
    return true;
  };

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

  const ws = document.getElementById('app-shell-workspace');
  const svgs = ws ? Array.from(ws.querySelectorAll('svg')) : [];
  let svgCount = 0;
  let diagramSvgCount = 0;
  const emptySvgs = [];
  const clippedTexts = [];
  const textOverlaps = [];
  const textOverStroke = [];

  for (let sIdx = 0; sIdx < svgs.length; sIdx++) {
    const svg = svgs[sIdx];
    if (!isVisible(svg)) continue;
    const svgRect = svg.getBoundingClientRect();
    svgCount += 1;
    if (svgRect.width <= 0 || svgRect.height <= 0) {
      const label = svg.getAttribute('aria-label') || ('svg#' + sIdx);
      emptySvgs.push(label + ' (' + Math.round(svgRect.width) + 'x' + Math.round(svgRect.height) + ')');
      continue;
    }

    if (svgRect.width < 48 || svgRect.height < 32) continue;
    const isButtonIcon = Boolean(svg.closest('button')) && svgRect.width < 80;
    if (isButtonIcon) continue;
    diagramSvgCount += 1;

    const textEls = Array.from(svg.querySelectorAll('text'));
    const visibleTextBoxes = [];
    const hitBoxesForStroke = [];

    for (const t of textEls) {
      const ts = window.getComputedStyle(t);
      if (ts.display === 'none' || ts.visibility === 'hidden' || ts.opacity === '0') continue;
      const txt = (t.textContent || '').trim();
      if (!txt) continue;
      const tr = t.getBoundingClientRect();
      if (tr.width <= 0 || tr.height <= 0) continue;

      if (
        tr.left < svgRect.left - 2 ||
        tr.right > svgRect.right + 2 ||
        tr.top < svgRect.top - 2 ||
        tr.bottom > svgRect.bottom + 2
      ) {
        clippedTexts.push('"' + txt.slice(0, 24) + '" outside svg');
      }

      visibleTextBoxes.push({ txt, r: tr });

      if (tr.width > 5 && tr.height > 5) {
        hitBoxesForStroke.push({
          node: t,
          txt,
          left: tr.left + 2.5,
          right: tr.right - 2.5,
          top: tr.top + 2.5,
          bottom: tr.bottom - 2.5,
        });
      }
    }

    for (let i = 0; i < visibleTextBoxes.length; i++) {
      for (let j = i + 1; j < visibleTextBoxes.length; j++) {
        const a = visibleTextBoxes[i];
        const b = visibleTextBoxes[j];
        const ow = Math.max(0, Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left));
        const oh = Math.max(0, Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top));
        const overlapArea = ow * oh;
        const smallerArea = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
        if (smallerArea > 0 && overlapArea / smallerArea > 0.15) {
          const pct = Math.round((overlapArea / smallerArea) * 100);
          textOverlaps.push('"' + a.txt.slice(0, 18) + '" & "' + b.txt.slice(0, 18) + '" (' + pct + '%)');
        }
      }
    }

    if (hitBoxesForStroke.length > 0) {
      const allSvgNodes = Array.from(svg.querySelectorAll('*'));
      const opaqueCoverShapes = Array.from(
        svg.querySelectorAll('rect, circle, ellipse, polygon')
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

      const graphicShapes = svg.querySelectorAll('line, path, polyline');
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
          const nums = (g.getAttribute('points') || '')
            .trim()
            .split(/[\\s,]+/)
            .map(Number)
            .filter(Number.isFinite);
          for (let k = 2; k + 1 < nums.length; k += 2) {
            const p1 = toScreenPt(gCtm, nums[k - 2], nums[k - 1]);
            const p2 = toScreenPt(gCtm, nums[k], nums[k + 1]);
            if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 6) segments.push([p1, p2]);
          }
        } else if (tag === 'path' && typeof g.getTotalLength === 'function') {
          let totalLen = 0;
          try {
            totalLen = g.getTotalLength();
          } catch {
            totalLen = 0;
          }
          const isFilledBg =
            gs.fill !== 'none' &&
            gs.fill !== 'transparent' &&
            parseFloat(gs.strokeWidth) <= 1.5 &&
            totalLen > svgRect.width * 1.5;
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
          for (const tb of hitBoxesForStroke) {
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
                textOverStroke.push('"' + tb.txt.slice(0, 18) + '" over ' + tag);
              }
              break;
            }
          }
        }
      }
    }
  }

  return {
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    svgCount,
    diagramSvgCount,
    emptySvgs: emptySvgs.slice(0, 6),
    clippedTexts: clippedTexts.slice(0, 6),
    textOverlaps: textOverlaps.slice(0, 6),
    textOverStroke: textOverStroke.slice(0, 6),
    errorBoundaryText,
  };
})()
`;

async function stitchTiledContactSheets(
  cdp: CdpClient,
  server: StaticServerHandle,
  records: VisualAuditRecord[]
): Promise<string[]> {
  const perTile = 12; // 3 cols x 4 rows
  const tilePaths: string[] = [];

  for (const existing of fs.readdirSync(OUT_DIR)) {
    if (/^tile-\d+\.png$/i.test(existing)) {
      fs.rmSync(path.join(OUT_DIR, existing), { force: true });
    }
  }

  const totalTiles = Math.ceil(records.length / perTile);
  for (let tileIdx = 0; tileIdx < totalTiles; tileIdx++) {
    const batch = records.slice(tileIdx * perTile, (tileIdx + 1) * perTile);
    server.clearSheetRoutes();

    const cardsHtml = batch
      .map((rec, idx) => {
        const imgPath = `/__sheet__/shot-${tileIdx}-${idx}.png`;
        server.setSheetRoute(imgPath, 'image/png', rec.screenshotPng);
        const statusClass = rec.ok ? 'badge-pass' : 'badge-fail';
        const statusText = rec.ok ? 'PASS' : 'FAIL';
        const metaText = `${rec.viewportLabel} · SVGs: ${rec.diagramSvgCount}/${rec.svgCount}`;
        const failLine = rec.failures.length > 0 ? `<div class="fail-msg">${escapeHtml(rec.failures[0].slice(0, 90))}</div>` : '';
        return `
        <div class="tile-card ${rec.ok ? '' : 'tile-card-fail'}">
          <div class="tile-head">
            <div class="tile-titles">
              <div class="tile-label">${escapeHtml(rec.label)}</div>
              <div class="tile-meta">${escapeHtml(metaText)}</div>
            </div>
            <span class="badge ${statusClass}">${statusText}</span>
          </div>
          ${failLine}
          <div class="tile-img-wrap">
            <img src="${imgPath}" alt="${escapeHtml(rec.label)}" />
          </div>
        </div>`;
      })
      .join('\n');

    const tileHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Studio Visual Contact Sheet — Tile ${tileIdx + 1}/${totalTiles}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 16px; background: #f1f5f9; color: #0f172a; font-family: system-ui, -apple-system, sans-serif; }
    .sheet-bar { display: flex; justify-content: space-between; align-items: center; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px 16px; margin-bottom: 14px; }
    .sheet-bar h1 { margin: 0; font-size: 16px; font-weight: 800; }
    .sheet-bar span { font-size: 12px; font-weight: 700; color: #475569; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .tile-card { background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
    .tile-card-fail { border-color: #e11d48; background: #fff1f2; }
    .tile-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .tile-titles { min-width: 0; }
    .tile-label { font-size: 12px; font-weight: 800; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 390px; }
    .tile-meta { font-size: 11px; color: #475569; font-weight: 600; }
    .fail-msg { font-size: 10px; font-weight: 700; color: #9f1239; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .badge { font-size: 10px; font-weight: 800; border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
    .badge-pass { background: #d1fae5; color: #065f46; }
    .badge-fail { background: #ffe4e6; color: #9f1239; }
    .tile-img-wrap { border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; background: #faf7f2; height: 265px; display: flex; align-items: flex-start; justify-content: center; }
    .tile-img-wrap img { width: 100%; height: 100%; object-fit: contain; object-position: top center; }
  </style>
</head>
<body>
  <div class="sheet-bar">
    <h1>Live Studio Visual Contact Sheet — Tile ${tileIdx + 1} of ${totalTiles}</h1>
    <span>Entries ${tileIdx * perTile + 1}–${tileIdx * perTile + batch.length} of ${records.length}</span>
  </div>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`;

    const tileHtmlPath = `/__sheet__/tile-${tileIdx + 1}.html`;
    server.setSheetRoute(tileHtmlPath, 'text/html; charset=utf-8', tileHtml);

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1560,
      height: 1420,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await sleep(30);
    await cdp.send('Page.navigate', { url: `${server.url}${tileHtmlPath}` });
    for (let w = 0; w < 60; w++) {
      const ready = await cdp.eval<boolean>(
        `document.readyState === 'complete' && document.querySelectorAll('.tile-card').length === ${batch.length}`
      );
      if (ready) break;
      await sleep(30);
    }
    await cdp.eval(`
      new Promise((resolve) => {
        const imgs = Array.from(document.querySelectorAll('img'));
        Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })))
          .then(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      })
    `);

    const docH = await cdp.eval<number>('Math.min(Math.max(document.documentElement.scrollHeight, 600), 2200)');
    const shot = (await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1560, height: docH, scale: 1 },
    })) as { data?: string };

    const outName = `tile-${tileIdx + 1}.png`;
    const outPath = path.join(OUT_DIR, outName);
    fs.writeFileSync(outPath, Buffer.from(String(shot.data ?? ''), 'base64'));
    tilePaths.push(path.relative(REPO_ROOT, outPath).replaceAll('\\', '/'));
  }

  server.clearSheetRoutes();
  return tilePaths;
}

async function main() {
  if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error(
      `Missing production build at ${DIST_DIR}. Build it first with: VITE_ENFORCE_HTTPS=true npm.cmd run build`
    );
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browserPath = findBrowserExecutable();
  const targets = buildVisualTargets();
  const server = await startStaticDistServer(DIST_DIR);
  const cdpPort = await getFreePort();
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'em-studio-visuals-'));

  let edgeProc: ChildProcess | null = null;
  let cdp: CdpClient | null = null;
  const records: VisualAuditRecord[] = [];

  try {
    edgeProc = spawn(
      browserPath,
      [...buildHeadlessBrowserArgs(cdpPort, tmpProfile), 'about:blank'],
      { stdio: 'ignore' }
    );

    const targetsUrl = `http://127.0.0.1:${cdpPort}/json/list`;
    await waitForHttpOk(targetsUrl, 15000);
    const pageTargets = (await (await fetch(targetsUrl)).json()) as Array<{
      type: string;
      webSocketDebuggerUrl?: string;
    }>;
    const pageTarget = pageTargets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find CDP page WebSocket target in headless browser.');
    }

    cdp = await CdpClient.connect(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    let consoleErrors: string[] = [];
    let pageErrors: string[] = [];
    let failedResponses: string[] = [];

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
      const details = params.exceptionDetails as
        | { text?: string; exception?: { description?: string } }
        | undefined;
      pageErrors.push(details?.exception?.description ?? details?.text ?? 'Uncaught exception');
    });

    cdp.on('Network.responseReceived', (params) => {
      const resp = params.response as { url?: string; status?: number } | undefined;
      if (resp?.url && (resp.status ?? 0) >= 400) {
        failedResponses.push(`${resp.status} ${resp.url}`);
      }
    });

    const waitForRouteReady = async () => {
      for (let i = 0; i < 90; i++) {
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
      await cdp!.eval(`
        new Promise((resolve) => {
          let done = false;
          const finish = () => { if (!done) { done = true; resolve(true); } };
          setTimeout(finish, 90);
          requestAnimationFrame(() => requestAnimationFrame(finish));
        })
      `);
    };

    let currentViewportKey = '';
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      consoleErrors = [];
      pageErrors = [];
      failedResponses = [];

      const vpKey = `${target.viewport.width}x${target.viewport.height}`;
      if (vpKey !== currentViewportKey) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: target.viewport.width,
          height: target.viewport.height,
          deviceScaleFactor: 1,
          mobile: target.viewport.mobile,
        });
        currentViewportKey = vpKey;
      }

      const fullUrl = `${server.url}/#${target.route}`;
      if (target.coldMount || i === 0) {
        await cdp.send('Page.navigate', { url: 'about:blank' });
        await sleep(30);
        await cdp.send('Page.navigate', { url: fullUrl });
      } else {
        await cdp.eval(`window.location.hash = ${JSON.stringify(`#${target.route}`)};`);
      }
      await waitForRouteReady();

      const metrics = await cdp.eval<DomAuditMetrics>(DOM_AUDIT_EXPRESSION);
      const failures: string[] = [];

      if (consoleErrors.length > 0) failures.push(`console.error: ${consoleErrors[0]}`);
      if (pageErrors.length > 0) failures.push(`pageerror: ${pageErrors[0]}`);
      if (failedResponses.length > 0) failures.push(`HTTP >=400: ${failedResponses[0]}`);
      if (metrics.errorBoundaryText) failures.push(`ErrorBoundary: ${metrics.errorBoundaryText}`);
      if (metrics.scrollWidth > metrics.innerWidth + 1) {
        failures.push(`Horizontal overflow: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`);
      }
      for (const empty of metrics.emptySvgs) {
        failures.push(`Empty SVG in #app-shell-workspace: ${empty}`);
      }
      for (const clip of metrics.clippedTexts) {
        failures.push(`SVG <text> clipped: ${clip}`);
      }
      for (const overlap of metrics.textOverlaps) {
        failures.push(`SVG <text> overlap >15%: ${overlap}`);
      }
      for (const strokeHit of metrics.textOverStroke) {
        failures.push(`Unbacked SVG <text>-over-stroke: ${strokeHit}`);
      }

      const shotRes = (await cdp.send('Page.captureScreenshot', {
        format: 'png',
      })) as { data?: string };
      const screenshotPng = Buffer.from(String(shotRes.data ?? ''), 'base64');

      records.push({
        id: target.id,
        label: target.label,
        route: target.route,
        viewportLabel: `${target.viewport.name} (${vpKey})`,
        svgCount: metrics.svgCount,
        diagramSvgCount: metrics.diagramSvgCount,
        ok: failures.length === 0,
        failures,
        screenshotPng,
      });
    }

    const tilePaths = await stitchTiledContactSheets(cdp, server, records);

    const passedCount = records.filter((r) => r.ok).length;
    const failedRecords = records.filter((r) => !r.ok);
    const totalDiagramSvgs = records.reduce((sum, r) => sum + r.diagramSvgCount, 0);

    const mdLines: string[] = [
      '# Live Studio Visual Audit Summary',
      '',
      `- **Studios from \`STUDIO_ROUTE_LIST\`:** ${STUDIO_ROUTE_LIST.length}`,
      `- **Extreme edge-case variants (Desktop + Mobile):** ${EXTREME_EDGE_CASES.length * 2}`,
      `- **Total inspected views:** ${records.length} (${passedCount} PASS, ${failedRecords.length} FAIL)`,
      `- **Diagram SVGs audited:** ${totalDiagramSvgs}`,
      `- **Contact sheet tiles:** ${tilePaths.map((p) => `\`${p}\``).join(', ')}`,
      '',
    ];

    if (failedRecords.length > 0) {
      mdLines.push('## Failures', '');
      for (const f of failedRecords) {
        mdLines.push(`- **${f.label}** (\`${f.route}\`, ${f.viewportLabel}): ${f.failures.join(' | ')}`);
      }
      mdLines.push('');
    }

    mdLines.push(
      '## Inspected Routes & States',
      '',
      '| # | Label | Route | Viewport | Diagram SVGs | Status | Notes |',
      '|---|---|---|---|---|---|---|'
    );

    records.forEach((rec, idx) => {
      const notes = rec.failures.length > 0 ? rec.failures.join('; ').replaceAll('|', '\\|') : 'OK';
      mdLines.push(
        `| ${idx + 1} | ${rec.label.replaceAll('|', '\\|')} | \`${rec.route}\` | ${rec.viewportLabel} | ${rec.diagramSvgCount} | ${rec.ok ? 'PASS' : 'FAIL'} | ${notes} |`
      );
    });

    fs.writeFileSync(SUMMARY_PATH, `${mdLines.join('\n')}\n`, 'utf8');

    console.log(
      JSON.stringify(
        {
          ok: failedRecords.length === 0,
          studiosCount: STUDIO_ROUTE_LIST.length,
          totalInspected: records.length,
          passedCount,
          failedCount: failedRecords.length,
          totalDiagramSvgs,
          tiles: tilePaths,
          summary: path.relative(REPO_ROOT, SUMMARY_PATH).replaceAll('\\', '/'),
          failures: failedRecords.map((f) => ({
            id: f.id,
            route: f.route,
            viewport: f.viewportLabel,
            failures: f.failures,
          })),
        },
        null,
        2
      )
    );

    if (failedRecords.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    cdp?.close();
    killTree(edgeProc);
    await server.close();
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    } catch {
      // ignore Windows profile lock cleanup races
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
