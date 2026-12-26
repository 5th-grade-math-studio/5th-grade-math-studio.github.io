import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import type { WorksheetVisual } from '../src/components/worksheet/types.ts';
import type { WarmUpVisual } from '../src/math/warmUp.ts';
import type { SupportedLanguage } from '../src/math/spanishRemixLabels.ts';
import { buildHeadlessBrowserArgs, findBrowserExecutable } from './browserDiscovery.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(REPO_ROOT, 'reports', 'visual-contact-sheet');
const OUT_HTML = path.join(OUT_DIR, 'index.html');
const TYPES_PATH = path.join(REPO_ROOT, 'src', 'components', 'worksheet', 'types.ts');

interface ContactSheetEntry {
  id: string;
  section: 'roles' | 'manipulatives' | 'worksheet-builders' | 'edge-cases' | 'spanish-parity' | 'warm-up';
  title: string;
  subtitle: string;
  kindTag: string;
  html: string;
}

function scopeSvgDefsIds(html: string, suffix: string): string {
  const ids = new Set<string>();
  const idRe = /<(?:pattern|clipPath|mask|linearGradient|radialGradient)\b[^>]*\bid="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = idRe.exec(html)) !== null) {
    ids.add(m[1]);
  }
  if (ids.size === 0) return html;
  let out = html;
  for (const id of ids) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const scoped = `${id}-${suffix}`;
    out = out
      .replace(new RegExp(`id="${escaped}"`, 'g'), `id="${scoped}"`)
      .replace(new RegExp(`url\\(#${escaped}\\)`, 'g'), `url(#${scoped})`);
  }
  return out;
}

function findDuplicatePatternIds(html: string): string[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  const re = /<pattern\b[^>]*\bid="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    if (seen.has(m[1])) dups.add(m[1]);
    seen.add(m[1]);
  }
  return Array.from(dups);
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function discoverExpectedVisualKindsFromTypes(): string[] {
  const src = fs.readFileSync(TYPES_PATH, 'utf8');
  const kinds = new Set<string>();
  const re = /kind:\s*'([^']+)'/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    kinds.add(m[1]);
  }
  return Array.from(kinds).sort();
}

function buildEdgeCaseVisuals(): Array<{ title: string; subtitle: string; visual: WorksheetVisual }> {
  return [
    {
      title: 'Ten-Frame (Group A + Group B)',
      subtitle: 'K-2 · Paired amber dot vs rose + cross',
      visual: { kind: 'ten-frame', frameSize: 20, filledA: 8, filledB: 5, hideCount: true },
    },
    {
      title: 'Number Bond (Missing Part 2)',
      subtitle: 'K-2 · Double-ring whole, dotted Part 1, hatched Part 2',
      visual: { kind: 'number-bond', whole: 10, partA: 4, partB: null, unknown: 'partB' },
    },
    {
      title: 'Base-Ten Chart (H/T/O)',
      subtitle: 'K-2 · Crisp 100-flats, 10-rods, 1-units',
      visual: { kind: 'base-ten-chart', hundreds: 2, tens: 4, ones: 7, showValueBoxes: true, hideTotal: true },
    },
    {
      title: 'Open Number Line (Backward Jumps)',
      subtitle: 'K-2 · Dashed backward arcs vs solid forward arcs',
      visual: { kind: 'open-number-line', min: 0, max: 100, start: 74, jumps: [-20, -6, 3], hideEnd: true },
    },
    {
      title: 'Coin Tray (All 4 US Coins)',
      subtitle: 'K-2 · Distinct inner ring patterns (1c, 5c, 10c, 25c)',
      visual: { kind: 'coin-tray', coins: ['quarter', 'dime', 'nickel', 'penny'], hideTotal: true },
    },
    {
      title: 'Analog Clock (12:55)',
      subtitle: 'K-2 · Hour vs minute hand clearance',
      visual: { kind: 'clock-face', hour: 12, minute: 55, precision: '5-min', hideDigital: true },
    },
    {
      title: 'Ruler Measure (cm)',
      subtitle: 'K-2 · Hatched object bar + crisp ticks',
      visual: { kind: 'ruler-measure', unit: 'cm', maxUnits: 15, objectUnits: 7, objectLabel: 'Crayon', hideMeasurement: true },
    },
    {
      title: 'K2 Compare: Ten-Frames',
      subtitle: 'K-2 · Amber dot vs Indigo + cross + dashed frame',
      visual: { kind: 'k2-compare', variant: 'ten-frames', labelA: 'Group A', valueA: 7, labelB: 'Group B', valueB: 4, hideComparison: true },
    },
    {
      title: 'K2 Compare: Number Line (Equal Spot)',
      subtitle: 'K-2 · Shared point label clarity',
      visual: { kind: 'k2-compare', variant: 'number-line', labelA: 'A', valueA: 6, labelB: 'B', valueB: 6, hideComparison: true },
    },
    {
      title: 'K2 Compare: Balance Equation',
      subtitle: 'K-2 · Solid left pan vs dashed right pan',
      visual: { kind: 'k2-compare', variant: 'balance-eq', labelA: '4 + 5', labelB: '3 + ?', hideComparison: true },
    },
    {
      title: 'K2 Compare: Length Order',
      subtitle: 'K-2 · Segmented comparison bars',
      visual: { kind: 'k2-compare', variant: 'length-order', items: [{ label: 'Pencil', units: 7 }, { label: 'Crayon', units: 4 }, { label: 'Marker', units: 6 }] },
    },
    {
      title: 'K2 Compare: Weight/Capacity',
      subtitle: 'K-2 · Solid card A vs dashed card B',
      visual: { kind: 'k2-compare', variant: 'weight-capacity', labelA: 'Pitcher', valueA: 8, labelB: 'Cup', valueB: 2, unitLabel: 'cups' },
    },
    {
      title: 'K2 Compare: Place Value',
      subtitle: 'K-2 · Tens & Ones comparison table',
      visual: { kind: 'k2-compare', variant: 'place-value', valueA: 48, valueB: 53 },
    },
    {
      title: 'K2 Shape Diagram: Flat + Equal Shares',
      subtitle: 'K-2 · Pure white unshaded thirds',
      visual: { kind: 'k2-shape-diagram', variant: 'equal-shares', shareShape: 'circle', shares: 3 },
    },
    {
      title: 'G3 Equal Groups: Array',
      subtitle: 'G3 · Rows x Cols visual grid',
      visual: { kind: 'g3-equal-groups', variant: 'array', groups: 4, size: 6, itemLabel: 'tiles' },
    },
    {
      title: 'G3 Scaled Graphs (Picture & Bar)',
      subtitle: 'G3 · Hatched bar & dotted icons',
      visual: {
        kind: 'g3-scaled-graphs',
        graphType: 'bar',
        scale: 5,
        title: 'Class Pets',
        symbolLabel: 'students',
        categories: [{ label: 'Dogs', iconCount: 4 }, { label: 'Cats', iconCount: 3 }, { label: 'Fish', iconCount: 2 }],
      },
    },
    {
      title: 'G3 Area: Distributive Split',
      subtitle: 'G3 · Dotted left vs hatched right + dashed cut',
      visual: { kind: 'g3-area-multiplication', variant: 'distributive-split', rows: 4, cols: 7, splitLeftCols: 5 },
    },
    {
      title: 'G3 Area: L-Shape',
      subtitle: 'G3 · Pure white cutout clarity',
      visual: { kind: 'g3-area-multiplication', variant: 'l-shape', rows: 6, cols: 7, cutRows: 2, cutCols: 3 },
    },
    {
      title: 'G3 Add/Sub 1000 (Rounding)',
      subtitle: 'G3 · Benchmark rounding line',
      visual: { kind: 'g3-add-sub-1000', variant: 'round-100', a: 387, lower: '300', mid: '350', upper: '400' },
    },
    {
      title: 'G3 Mult/Div: Fact Triangle',
      subtitle: 'G3 · Double-ring top, dot left, hatched right',
      visual: { kind: 'g3-multiplication-division', variant: 'fact-triangle', factorA: 6, factorB: 7, product: 42, unknown: 'product' },
    },
    {
      title: 'G3 Fractions: Equiv Strips',
      subtitle: 'G3 · Hatched vs dotted strips, pure white unshaded',
      visual: { kind: 'g3-fractions-number-line', variant: 'equiv-strips', numA: 2, denA: 3, numB: 4, denB: 6 },
    },
    {
      title: 'G3 Measurement: Beaker & Scale',
      subtitle: 'G3 · Hatched liquid fill & bold meniscus',
      visual: { kind: 'g3-measurement-time', variant: 'beaker', measureValue: 350, secondValue: 650, measureMax: 1000, unit: 'mL' },
    },
    {
      title: 'G3 Shapes: Same Area/Perimeter',
      subtitle: 'G3 · Dotted Rect A vs hatched dashed Rect B',
      visual: { kind: 'g3-shapes-perimeter', variant: 'same-area-perim', rows: 2, cols: 6, rowsB: 3, colsB: 4 },
    },
    {
      title: 'G4 Factors & Multiples',
      subtitle: 'G4 · Factor sketch grid & prime check',
      visual: { kind: 'g4-factors-multiples', variant: 'prime', number: 29 },
    },
    {
      title: 'G4 Fraction Equivalence',
      subtitle: 'G4 · Hatched vs dotted comparison strips',
      visual: { kind: 'g4-fraction-equivalence', variant: 'compare', aNum: 3, aDen: 4, bNum: 5, bDen: 8 },
    },
    {
      title: 'G4 Fraction Operations',
      subtitle: 'G4 · Dotted row 1 vs hatched row 2',
      visual: { kind: 'g4-fraction-operations', variant: 'mixed', op: 'sub', w1: 2, n1: 3, d1: 4, w2: 1, n2: 1, d2: 4 },
    },
    {
      title: 'G4 Place Value Hundredths Grids',
      subtitle: 'G4 · Opposite-angle hatches for Decimal A vs B',
      visual: { kind: 'g4-place-value-decimals', variant: 'hundredths-grid', value: '1.34', secondValue: '1.43' },
    },
    {
      title: 'G4 Comparison Tape Diagram',
      subtitle: 'G4 · Solid Base vs hatched multiplier segments',
      visual: { kind: 'g4-comparison-measurement', variant: 'tape-diagram', baseVal: 8, times: 4, totalVal: 32 },
    },
    {
      title: 'G4 Multi-Digit Box Division',
      subtitle: 'G4 · 4-digit box division frame',
      visual: { kind: 'g4-multi-digit-ops', variant: 'box-div-1d', a: 4082, b: 6, digitParts: [4, 0, 8, 2] },
    },
    {
      title: 'G4 Protractor (Right Angle 90°)',
      subtitle: 'G4 · Crisp tick labels & right-angle corner',
      visual: { kind: 'g4-angles-shapes', variant: 'protractor', angleA: 90 },
    },
    {
      title: 'G4 Angle Sum (Adjacent Sectors)',
      subtitle: 'G4 · Dotted angle A vs hatched angle B',
      visual: { kind: 'g4-angles-shapes', variant: 'angle-sum', angleA: 35, angleB: 55, totalAngle: 90 },
    },
    {
      title: 'G5 Box Division',
      subtitle: 'G5 · Multi-digit quotient boxes',
      visual: { kind: 'box-division', dividend: 904, divisor: 12, digits: 3, digitParts: [9, 0, 4] },
    },
    {
      title: 'G5 Whole Multiply',
      subtitle: 'G5 · Area model + T+/O+ aligned algorithm',
      visual: { kind: 'whole-multiply', a: 342, b: 26, colLabels: ['300', '40', '2'], rowLabels: ['20', '6'] },
    },
    {
      title: 'G5 Powers of Ten',
      subtitle: 'G5 · Decimal place-value chart',
      visual: { kind: 'powers-of-ten', value: '0.005', op: 'mul', exponent: 2, metricNote: '× 10²' },
    },
    {
      title: 'G5 Decimals Place Value',
      subtitle: 'G5 · Rounding benchmark line',
      visual: { kind: 'decimals-place-value', variant: 'round', a: '4.672', lower: '4.6', mid: '4.65', upper: '4.7' },
    },
    {
      title: 'G5 Decimals Add/Sub',
      subtitle: 'G5 · Aligned decimal grid',
      visual: { kind: 'decimals-add-sub', aAligned: '12.40', bAligned: ' 3.75', op: 'sub', cols: 5 },
    },
    {
      title: 'G5 Decimals Multiply',
      subtitle: 'G5 · 10×10 overlap grid',
      visual: { kind: 'decimals-multiply', variant: 'overlap', a: '0.4', b: '0.6' },
    },
    {
      title: 'G5 Decimals Divide',
      subtitle: 'G5 · Decimal-point box division',
      visual: { kind: 'decimals-divide', dividend: '4.32', divisor: '6', boxes: [{ label: 'O', digit: '4', decimalAfter: true }, { label: 't', digit: '3' }, { label: 'h', digit: '2' }], shiftHint: 'Whole divisor: 6' },
    },
    {
      title: 'G5 Fractions Division',
      subtitle: 'G5 · Fair-share fraction bars',
      visual: { kind: 'fractions-division', variant: 'fair-share', a: 3, b: 4 },
    },
    {
      title: 'G5 Fractions Ops',
      subtitle: 'G5 · Area grid for fraction multiplication',
      visual: { kind: 'fractions-ops', variant: 'area', numA: 2, denA: 3, numB: 3, denB: 4, label: '2/3 × 3/4' },
    },
    {
      title: 'G5 Fractions Unlike',
      subtitle: 'G5 · Dotted Bar A vs Hatched Bar B + blank LCD strip',
      visual: { kind: 'fractions-unlike', op: 'add', w1: 1, n1: 1, d1: 2, w2: 0, n2: 1, d2: 3 },
    },
    {
      title: 'G5 Volume (Composite Prism)',
      subtitle: 'G5 · Solid Prism A vs Hatched Prism B',
      visual: {
        kind: 'volume',
        variant: 'composite',
        dimLabel: 'Prism A (2×2×3) + Prism B (2×2×1)',
        cubes: [
          ...Array.from({ length: 12 }, (_, idx) => ({
            x: idx % 2,
            y: Math.floor(idx / 2) % 2,
            z: Math.floor(idx / 4),
            group: 'A' as const,
          })),
          { x: 2, y: 0, z: 0, group: 'B' as const },
          { x: 3, y: 0, z: 0, group: 'B' as const },
          { x: 2, y: 1, z: 0, group: 'B' as const },
          { x: 3, y: 1, z: 0, group: 'B' as const },
        ],
      },
    },
    {
      title: 'G5 Coordinate Plane (Polygon)',
      subtitle: 'G5 · Non-colliding vertex labels on connected polygon',
      visual: {
        kind: 'coordinate-plane',
        variant: 'missing-vertex',
        connectPolygon: true,
        points: [
          { x: 2, y: 2, label: 'A' },
          { x: 2, y: 7, label: 'B' },
          { x: 7, y: 7, label: 'C' },
          { x: 7, y: 2, label: 'D' },
        ],
      },
    },
  ];
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        reject(new Error('Failed to allocate port'));
        return;
      }
      const { port } = addr;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on('error', reject);
  });
}

async function waitForHttpReady(url: string, timeoutMs = 15000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function captureContactSheetScreenshots(htmlPath: string): Promise<string[]> {
  const browserBin = findBrowserExecutable();
  const cdpPort = await getFreePort();
  const httpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'em-contact-sheet-'));

  const htmlBytes = fs.readFileSync(htmlPath);
  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url?.startsWith('/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlBytes);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise<void>((resolve) => server.listen(httpPort, '127.0.0.1', resolve));

  let child: ChildProcess | null = null;
  let ws: WebSocket | null = null;
  const captured: string[] = [];

  try {
    child = spawn(browserBin, buildHeadlessBrowserArgs(cdpPort, userDataDir), {
      stdio: 'ignore',
    });

    await waitForHttpReady(`http://127.0.0.1:${cdpPort}/json/version`);
    const targetsRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
    const targets = (await targetsRes.json()) as Array<{ webSocketDebuggerUrl?: string; type?: string }>;
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) ?? targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('No CDP page target found.');
    }

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise<void>((resolve, reject) => {
      ws!.addEventListener('open', () => resolve(), { once: true });
      ws!.addEventListener('error', (err) => reject(err), { once: true });
    });

    let nextId = 1;
    const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data)) as { id?: number; result?: unknown; error?: { message: string } };
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id)!;
        pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message));
        else entry.resolve(msg.result);
      }
    });

    const cdp = <T = unknown>(method: string, params?: Record<string, unknown>): Promise<T> =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
        ws!.send(JSON.stringify({ id, method, params }));
      });

    await cdp('Page.enable');
    await cdp('Emulation.setDeviceMetricsOverride', {
      width: 1400,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp('Page.navigate', { url: `http://127.0.0.1:${httpPort}/index.html` });
    await new Promise((r) => setTimeout(r, 900));

    // Remove any stale tile PNGs from prior runs
    for (const name of fs.readdirSync(OUT_DIR)) {
      if (/^tile-\d+\.png$/i.test(name)) {
        fs.rmSync(path.join(OUT_DIR, name), { force: true });
      }
    }

    const { result: fullHeightResult } = await cdp<{ result?: { value?: number } }>('Runtime.evaluate', {
      expression: 'Math.max(document.documentElement.scrollHeight, 1000)',
      returnByValue: true,
    });
    const fullHeight = Number(fullHeightResult?.value) || 4800;
    const clipHeight = Math.min(fullHeight, 6000);

    // Capture overview in Color-vs-BW comparison (capped <=6000px for PNG viewer limits)
    const colorShot = (await cdp<{ data: string }>('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1400, height: clipHeight, scale: 1 },
    })) as { data: string };
    const colorPath = path.join(OUT_DIR, 'contact-sheet-color.png');
    fs.writeFileSync(colorPath, Buffer.from(colorShot.data, 'base64'));
    captured.push(colorPath);

    // Capture card-boundary-aligned vertical bands covering 100% of all cards (Color + B&W side-by-side)
    const { result: bandsResult } = await cdp<{ result?: { value?: Array<{ y: number; height: number }> } }>(
      'Runtime.evaluate',
      {
        expression: `(() => {
          const maxBand = 2800;
          const docH = Math.max(document.documentElement.scrollHeight, 1000);
          const blocks = Array.from(document.querySelectorAll('.cs-header, .cs-section > h2, .cs-card'))
            .map((el) => {
              const r = el.getBoundingClientRect();
              return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
            })
            .filter((b) => b.bottom > b.top);
          if (blocks.length === 0) return [{ y: 0, height: Math.min(docH, maxBand) }];
          const bands = [];
          let bandStart = Math.max(0, Math.floor(blocks[0].top - 16));
          let bandEnd = Math.min(docH, Math.ceil(blocks[0].bottom + 16));
          for (let i = 1; i < blocks.length; i++) {
            const b = blocks[i];
            const nextEnd = Math.min(docH, Math.ceil(b.bottom + 16));
            if (nextEnd - bandStart > maxBand && bandEnd > bandStart) {
              bands.push({ y: bandStart, height: bandEnd - bandStart });
              bandStart = Math.max(0, Math.floor(b.top - 16));
              bandEnd = Math.min(docH, Math.ceil(b.bottom + 16));
            } else {
              bandEnd = Math.max(bandEnd, nextEnd);
            }
          }
          if (bandEnd > bandStart) {
            bands.push({ y: bandStart, height: Math.min(docH - bandStart, bandEnd - bandStart) });
          }
          return bands;
        })()`,
        returnByValue: true,
      }
    );
    const bands = bandsResult?.value ?? [{ y: 0, height: clipHeight }];
    let tileIdx = 1;
    for (const band of bands) {
      const tileShot = (await cdp<{ data: string }>('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: band.y, width: 1400, height: band.height, scale: 1 },
      })) as { data: string };
      const tileName = `tile-${String(tileIdx).padStart(2, '0')}.png`;
      const tilePath = path.join(OUT_DIR, tileName);
      fs.writeFileSync(tilePath, Buffer.from(tileShot.data, 'base64'));
      captured.push(tilePath);
      tileIdx += 1;
    }

    // Full-page B&W simulation overview snapshot
    await cdp('Runtime.evaluate', {
      expression: "document.body.classList.add('full-bw-mode');",
    });
    await new Promise((r) => setTimeout(r, 250));
    const bwShot = (await cdp<{ data: string }>('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1400, height: clipHeight, scale: 1 },
    })) as { data: string };
    const bwPath = path.join(OUT_DIR, 'contact-sheet-bw.png');
    fs.writeFileSync(bwPath, Buffer.from(bwShot.data, 'base64'));
    captured.push(bwPath);
  } finally {
    ws?.close();
    child?.kill('SIGKILL');
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    } catch {
      // Windows Edge child process may briefly hold profile locks after SIGKILL
    }
  }

  return captured;
}

async function main() {
  const wantScreenshots = process.argv.includes('--screenshots');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const vite = await createServer({
    root: REPO_ROOT,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const [
      manipsMod,
      printLayoutMod,
      warmUpMod,
      auditorMod,
      svgAuditMod,
      cssTransform,
    ] = await Promise.all([
      vite.ssrLoadModule('/src/components/manipulatives/index.ts'),
      vite.ssrLoadModule('/src/components/worksheet/WorksheetPrintLayout.tsx'),
      vite.ssrLoadModule('/src/components/warmUp/WarmUpVisualBoard.tsx'),
      vite.ssrLoadModule('/src/math/diagramAudit/auditor.ts'),
      vite.ssrLoadModule('/src/math/diagramAudit/svgLayoutAudit.ts'),
      vite.transformRequest('/src/index.css?inline'),
    ]);

    const {
      TenFrameSvg,
      RekenrekSvg,
      NumberBondSvg,
      BaseTenBlocksSvg,
      OpenNumberLineSvg,
      CoinsAndClockSvg,
      PictureBarRulerSvg,
    } = manipsMod as {
      TenFrameSvg: ComponentType<Record<string, unknown>>;
      RekenrekSvg: ComponentType<Record<string, unknown>>;
      NumberBondSvg: ComponentType<Record<string, unknown>>;
      BaseTenBlocksSvg: ComponentType<Record<string, unknown>>;
      OpenNumberLineSvg: ComponentType<Record<string, unknown>>;
      CoinsAndClockSvg: ComponentType<Record<string, unknown>>;
      PictureBarRulerSvg: ComponentType<Record<string, unknown>>;
    };

    const { ProblemVisual } = printLayoutMod as {
      ProblemVisual: ComponentType<{ visual: WorksheetVisual; language?: SupportedLanguage }>;
    };

    const { WarmUpVisualBoard } = warmUpMod as {
      WarmUpVisualBoard: ComponentType<{ visual?: WarmUpVisual; revealed: boolean }>;
    };

    const { WORKSHEET_BUILDERS, withSeededMathRandom } = auditorMod as {
      WORKSHEET_BUILDERS: Array<{ id: string; grade: number; build: () => { title: string; problems: Array<{ id: number; prompt: string; visual: WorksheetVisual }> } }>;
      withSeededMathRandom: <T>(seed: number, fn: () => T) => T;
    };

    const { auditSvgMarkup } = svgAuditMod as {
      auditSvgMarkup: (html: string, ctx: { surface: string; source: string }) => {
        svgCount: number;
        textCount: number;
        violations: Array<{ kind: string; message: string }>;
      };
    };

    let compiledCss = '';
    if (cssTransform?.code) {
      const match = cssTransform.code.match(/export default ("(?:[^"\\]|\\.)*")/);
      if (match) {
        compiledCss = JSON.parse(match[1]) as string;
      }
    }
    if (!compiledCss) {
      compiledCss = fs.readFileSync(path.join(REPO_ROOT, 'src', 'index.css'), 'utf8');
    }

    const entries: ContactSheetEntry[] = [];
    const coveredKinds = new Set<string>();

    // 1. 5 Math Role Swatches
    const rolesHtml = renderToStaticMarkup(
      createElement(
        'div',
        { className: 'grid grid-cols-5 gap-2 text-xs font-extrabold' },
        createElement('div', { className: 'role-slate rounded-lg border-2 p-2 text-center' }, 'Whole / Total'),
        createElement('div', { className: 'role-amber rounded-lg border-2 p-2 text-center' }, 'Part / Divisor'),
        createElement('div', { className: 'role-emerald rounded-lg border-2 p-2 text-center' }, 'Answer / Match'),
        createElement('div', { className: 'role-rose rounded-lg border-2 p-2 text-center' }, 'Take Away / Product'),
        createElement('div', { className: 'role-indigo rounded-lg border-2 p-2 text-center' }, 'Regroup / Pattern')
      )
    );
    entries.push({
      id: 'roles-palette',
      section: 'roles',
      title: 'Five Color-Coded Math Roles',
      subtitle: 'Distinct border styles & CSS pattern textures in B&W',
      kindTag: 'roles',
      html: rolesHtml,
    });

    // 2. All 7 K-2 Interactive SVG Manipulatives
    const manipulativeSpecs: Array<{
      id: string;
      title: string;
      subtitle: string;
      el: ReturnType<typeof createElement>;
    }> = [
      {
        id: 'manip-ten-frame',
        title: 'TenFrameSvg (20-Frame)',
        subtitle: 'Group A (dot) vs Group B (+ cross + dashed border)',
        el: createElement(TenFrameSvg, { variant: '20-frame', countA: 9, countB: 6 }),
      },
      {
        id: 'manip-rekenrek',
        title: 'RekenrekSvg (20-Bead)',
        subtitle: 'Red 5-group (center pip) vs light 5-group (inner ring)',
        el: createElement(RekenrekSvg, { variant: '20-bead', rows: [7, 4] }),
      },
      {
        id: 'manip-number-bond',
        title: 'NumberBondSvg',
        subtitle: 'Double-ring whole, dotted Part 1, hatched dash-dot Part 2',
        el: createElement(NumberBondSvg, { whole: 10, partA: 6, partB: null, unknownSlot: 'partB' }),
      },
      {
        id: 'manip-base-ten',
        title: 'BaseTenBlocksSvg',
        subtitle: '100-flats, segmented 10-rods, bundled 1-units',
        el: createElement(BaseTenBlocksSvg, { hundreds: 2, tens: 3, ones: 12, showRegroupCue: true }),
      },
      {
        id: 'manip-open-number-line',
        title: 'OpenNumberLineSvg (Mixed Jumps)',
        subtitle: 'Solid forward (+) arcs vs dashed backward (−) arcs + arrowheads',
        el: createElement(OpenNumberLineSvg, {
          range: '0-100',
          start: 35,
          jumps: [
            { delta: 20, tone: 'emerald' },
            { delta: -8, tone: 'rose' },
          ],
        }),
      },
      {
        id: 'manip-coins',
        title: 'CoinsAndClockSvg (Coins)',
        subtitle: '1c dashed, 5c solid, 10c dotted, 25c double ring',
        el: createElement(CoinsAndClockSvg, { kind: 'coins', coins: ['quarter', 'dime', 'nickel', 'penny'] }),
      },
      {
        id: 'manip-clock',
        title: 'CoinsAndClockSvg (Clock)',
        subtitle: 'Thick short hour hand vs thin arrow minute hand + numeral clearance',
        el: createElement(CoinsAndClockSvg, { kind: 'clock', hour: 10, minute: 35 }),
      },
      {
        id: 'manip-graph',
        title: 'PictureBarRulerSvg (Bar Graph)',
        subtitle: 'Hatched teal bars',
        el: createElement(PictureBarRulerSvg, {
          kind: 'graph',
          graphType: 'bar',
          title: 'Favorite Fruit',
          categories: [{ label: 'Apples', count: 5 }, { label: 'Pears', count: 3 }],
        }),
      },
      {
        id: 'manip-ruler',
        title: 'PictureBarRulerSvg (Ruler)',
        subtitle: 'Hatched object bar & crisp ticks',
        el: createElement(PictureBarRulerSvg, { kind: 'ruler', unit: 'cm', maxUnits: 12, objectUnits: 7, objectLabel: 'Ribbon' }),
      },
      {
        id: 'manip-shape-partition',
        title: 'PictureBarRulerSvg (Shape Partition)',
        subtitle: 'Pure #ffffff unshaded vs diagonal-hatched shaded',
        el: createElement(PictureBarRulerSvg, { kind: 'shape-partition', shape: 'circle', parts: 4, shadedParts: 3 }),
      },
    ];

    for (const m of manipulativeSpecs) {
      entries.push({
        id: m.id,
        section: 'manipulatives',
        title: m.title,
        subtitle: m.subtitle,
        kindTag: m.id,
        html: renderToStaticMarkup(m.el),
      });
    }

    // 3. Auto-discovered Worksheet Builders (one representative per unique (kind, variant) across all 48 studios)
    const seenSig = new Set<string>();
    for (const builder of WORKSHEET_BUILDERS) {
      const spec = withSeededMathRandom(101, () => builder.build());
      for (const prob of spec.problems) {
        coveredKinds.add(prob.visual.kind);
        const variant = 'variant' in prob.visual ? String(prob.visual.variant) : 'default';
        const sig = `${prob.visual.kind}:${variant}`;
        if (seenSig.has(sig)) continue;
        seenSig.add(sig);
        entries.push({
          id: `wb-${builder.id}-${prob.id}`,
          section: 'worksheet-builders',
          title: `${builder.id} (${prob.visual.kind}${variant !== 'default' ? ` · ${variant}` : ''})`,
          subtitle: prob.prompt.slice(0, 88),
          kindTag: prob.visual.kind,
          html: renderToStaticMarkup(createElement(ProblemVisual, { visual: prob.visual, language: 'en' })),
        });
      }
    }

    // 4. Exhaustive Union & Edge-Case Fixtures
    const edgeCases = buildEdgeCaseVisuals();
    for (let i = 0; i < edgeCases.length; i++) {
      const ec = edgeCases[i];
      coveredKinds.add(ec.visual.kind);
      entries.push({
        id: `edge-${i}-${ec.visual.kind}`,
        section: 'edge-cases',
        title: ec.title,
        subtitle: ec.subtitle,
        kindTag: ec.visual.kind,
        html: renderToStaticMarkup(createElement(ProblemVisual, { visual: ec.visual, language: 'en' })),
      });
    }

    // 5. Spanish ('es') Parity Samples across K-5
    const spanishSamples: Array<{ title: string; visual: WorksheetVisual }> = [
      { title: 'K-2 Ten-Frame (ES)', visual: { kind: 'ten-frame', frameSize: 10, filledA: 6, filledB: 3, hideCount: true } },
      { title: 'K-2 Base-Ten Chart (ES)', visual: { kind: 'base-ten-chart', hundreds: 1, tens: 4, ones: 5, hideTotal: true } },
      { title: 'K-2 Shape Puzzle Círculo (ES)', visual: { kind: 'k2-shape-diagram', variant: 'shape-puzzle', targetName: 'Círculo', pieceName: 'medios círculos' } },
      { title: 'G3 Equal Groups Item Label (ES)', visual: { kind: 'g3-equal-groups', variant: 'groups', groups: 4, size: 6, itemLabel: 'canicas' } },
      { title: 'G3 Scaled Graph (ES)', visual: { kind: 'g3-scaled-graphs', graphType: 'picture', scale: 5, title: 'Favorite Fruit', symbolLabel: 'students', categories: [{ label: 'Apples', iconCount: 3 }, { label: 'Bananas', iconCount: 4 }] } },
      { title: 'G4 Tape Diagram (ES)', visual: { kind: 'g4-comparison-measurement', variant: 'tape-diagram', baseVal: 6, times: 4, unknownTimes: true, totalVal: 24 } },
      { title: 'G5 Powers of Ten (ES)', visual: { kind: 'powers-of-ten', value: '4.67', op: 'mul', exponent: 2 } },
      { title: 'G5 Box Division (ES)', visual: { kind: 'box-division', dividend: 768, divisor: 24, digits: 3, digitParts: [7, 6, 8] } },
    ];
    for (let i = 0; i < spanishSamples.length; i++) {
      const sp = spanishSamples[i];
      entries.push({
        id: `es-${i}-${sp.visual.kind}`,
        section: 'spanish-parity',
        title: sp.title,
        subtitle: 'Spanish (es) diagram label localization',
        kindTag: sp.visual.kind,
        html: renderToStaticMarkup(createElement(ProblemVisual, { visual: sp.visual, language: 'es' })),
      });
    }

    // 6. WarmUpVisualBoard Visuals (all 8 visual kinds)
    const warmUpSamples: Array<{ title: string; subtitle: string; visual: WarmUpVisual }> = [
      {
        title: 'WarmUp: Split Array',
        subtitle: 'Dotted amber left split vs diagonal-hatched dashed teal right split',
        visual: { kind: 'array', rows: 4, cols: 7, splitCol: 4, caption: '4 × 7 = (4 × 4) + (4 × 3)' },
      },
      {
        title: 'WarmUp: Number Line',
        subtitle: 'Marked benchmark number line with highlighted target',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: 'Halves and fourths between 0 and 1',
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.25, label: '1/4' },
            { pos: 0.5, label: '1/2', highlight: true },
            { pos: 0.75, label: '3/4' },
            { pos: 1, label: '1' },
          ],
        },
      },
      {
        title: 'WarmUp: Fraction Bars',
        subtitle: 'Dot pattern primary vs hatched secondary split',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '3/4 + 2/4', num: 5, den: 4, tone: 'amber', splitAt: 3 },
            { label: '1/2', num: 1, den: 2, tone: 'indigo' },
          ],
        },
      },
      {
        title: 'WarmUp: Decimal Grid (Combine & Compare)',
        subtitle: 'Dotted amber hundredths vs diagonal-hatched teal hundredths',
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: 35,
          secondaryHundredths: 28,
          mode: 'compare',
          caption: 'Compare 0.35 and 0.28',
        },
      },
      {
        title: 'WarmUp: Data Table',
        subtitle: 'Structured warm-up pattern table',
        visual: {
          kind: 'data-table',
          headers: ['Input (x)', 'Rule (×3 + 1)', 'Output (y)'],
          rows: [
            ['1', '1 × 3 + 1', '4'],
            ['2', '2 × 3 + 1', '7'],
            ['3', '3 × 3 + 1', '?'],
          ],
        },
      },
      {
        title: 'WarmUp: Coordinate Mini Grid',
        subtitle: 'Quadrant I points with collision-free labels',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 2, y: 4, label: 'A (2, 4)' },
            { x: 6, y: 7, label: 'B (6, 7)' },
          ],
        },
      },
      {
        title: 'WarmUp: Angle Sketch',
        subtitle: 'Solid Ray A vs dashed Ray B',
        visual: { kind: 'angle-sketch', degA: 50, degB: 125, labelA: '50°', labelB: '125°' },
      },
      {
        title: 'WarmUp: Prism Dimensions',
        subtitle: 'White top, tinted front, hatched side face',
        visual: { kind: 'prism-dims', l: 5, w: 3, h: 4, unit: 'cm' },
      },
    ];
    for (let i = 0; i < warmUpSamples.length; i++) {
      const wu = warmUpSamples[i];
      entries.push({
        id: `wu-${i}-${wu.visual.kind}`,
        section: 'warm-up',
        title: wu.title,
        subtitle: wu.subtitle,
        kindTag: wu.visual.kind,
        html: renderToStaticMarkup(createElement(WarmUpVisualBoard, { visual: wu.visual, revealed: true })),
      });
    }

    // Verify 100% union coverage & zero SVG layout violations
    const expectedKinds = discoverExpectedVisualKindsFromTypes();
    const missingKinds = expectedKinds.filter((k) => !coveredKinds.has(k));
    if (missingKinds.length > 0) {
      throw new Error(`Visual Contact Sheet missing WorksheetVisual union kinds: ${missingKinds.join(', ')}`);
    }

    let totalSvgs = 0;
    const svgViolations: Array<{ entry: string; kind: string; message: string }> = [];
    for (const entry of entries) {
      const res = auditSvgMarkup(entry.html, { surface: entry.section, source: entry.id });
      totalSvgs += res.svgCount;
      for (const v of res.violations) {
        svgViolations.push({ entry: entry.id, kind: v.kind, message: v.message });
      }
    }

    const sectionTitles: Record<ContactSheetEntry['section'], string> = {
      roles: '1. Five Color-Coded Math Roles',
      manipulatives: '2. Interactive K-2 SVG Manipulatives (7 Components)',
      'worksheet-builders': '3. Auto-Discovered Unit Worksheet Visuals (48 Studios)',
      'edge-cases': '4. Complete Visual Union & B&W Edge Cases (36/36 Kinds)',
      'spanish-parity': '5. Spanish (es) Diagram Label Parity Samples',
      'warm-up': '6. WarmUpVisualBoard Visuals (8 Kinds)',
    };

    const groupedHtml = (Object.keys(sectionTitles) as ContactSheetEntry['section'][])
      .map((sec) => {
        const items = entries.filter((e) => e.section === sec);
        const rows = items
          .map((item) => {
            const colorHtml = scopeSvgDefsIds(item.html, `${item.id}-color`);
            const bwHtml = scopeSvgDefsIds(item.html, `${item.id}-bw`);
            return `
          <div class="cs-card" id="${escapeHtml(item.id)}">
            <div class="cs-card-head">
              <div>
                <div class="cs-title">${escapeHtml(item.title)}</div>
                <div class="cs-sub">${escapeHtml(item.subtitle)}</div>
              </div>
              <span class="cs-tag">${escapeHtml(item.kindTag)}</span>
            </div>
            <div class="cs-compare">
              <div class="cs-pane">
                <div class="cs-pane-lbl">Color</div>
                <div class="cs-stage">${colorHtml}</div>
              </div>
              <div class="cs-pane">
                <div class="cs-pane-lbl">Simulated B&amp;W Photocopy</div>
                <div class="cs-stage cs-bw">${bwHtml}</div>
              </div>
            </div>
          </div>`;
          })
          .join('\n');
        return `<section class="cs-section"><h2>${escapeHtml(sectionTitles[sec])}</h2>${rows}</section>`;
      })
      .join('\n');

    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Elementary Math — Visual Clarity &amp; B&amp;W Copier Contact Sheet</title>
  <style>
    ${compiledCss}
    body { background: #f8fafc; color: #0f172a; margin: 0; padding: 24px; font-family: system-ui, -apple-system, sans-serif; }
    .cs-header { background: #ffffff; border: 2px solid #cbd5e1; border-radius: 16px; padding: 20px; margin-bottom: 24px; }
    .cs-header h1 { margin: 0 0 8px 0; font-size: 22px; font-weight: 900; }
    .cs-stats { display: flex; flex-wrap: wrap; gap: 12px; font-size: 13px; font-weight: 700; color: #334155; }
    .cs-pill { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 999px; padding: 4px 12px; }
    .cs-section { margin-bottom: 32px; }
    .cs-section h2 { font-size: 18px; font-weight: 900; margin: 0 0 14px 0; border-bottom: 2px solid #0f766e; padding-bottom: 6px; }
    .cs-card { background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 14px; margin-bottom: 14px; break-inside: avoid; }
    .cs-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 10px; }
    .cs-title { font-size: 14px; font-weight: 800; color: #0f172a; }
    .cs-sub { font-size: 12px; color: #475569; margin-top: 2px; }
    .cs-tag { font-size: 11px; font-weight: 800; background: #e2e8f0; color: #1e293b; border-radius: 6px; padding: 2px 8px; white-space: nowrap; }
    .cs-compare { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .cs-pane { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; background: #ffffff; }
    .cs-pane-lbl { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; margin-bottom: 8px; }
    .cs-bw { filter: grayscale(100%) contrast(125%); }
    body.full-bw-mode { filter: grayscale(100%) contrast(125%); }
    @media (max-width: 900px) { .cs-compare { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header class="cs-header">
    <h1>Elementary Math (K-5) — Visual Clarity &amp; B&amp;W Copier Contact Sheet</h1>
    <div class="cs-stats">
      <span class="cs-pill">Studios Discovered: ${WORKSHEET_BUILDERS.length}</span>
      <span class="cs-pill">Visual Union Coverage: ${coveredKinds.size}/${expectedKinds.length} (100%)</span>
      <span class="cs-pill">Cards Rendered: ${entries.length}</span>
      <span class="cs-pill">SVG Diagrams Audited: ${totalSvgs}</span>
      <span class="cs-pill">SVG Layout Violations: ${svgViolations.length}</span>
    </div>
  </header>
  ${groupedHtml}
</body>
</html>`;

    const duplicatePatternIds = findDuplicatePatternIds(fullHtml);
    if (duplicatePatternIds.length > 0) {
      throw new Error(`Duplicate <pattern> IDs in contact sheet HTML: ${duplicatePatternIds.join(', ')}`);
    }

    fs.writeFileSync(OUT_HTML, fullHtml, 'utf8');

    let screenshots: string[] = [];
    if (wantScreenshots) {
      screenshots = await captureContactSheetScreenshots(OUT_HTML);
    }

    console.log(
      JSON.stringify(
        {
          ok: svgViolations.length === 0 && missingKinds.length === 0 && duplicatePatternIds.length === 0,
          outputHtml: path.relative(REPO_ROOT, OUT_HTML),
          studiosDiscovered: WORKSHEET_BUILDERS.length,
          visualKindsCovered: coveredKinds.size,
          expectedVisualKinds: expectedKinds.length,
          warmUpKindsCovered: warmUpSamples.length,
          cardsRendered: entries.length,
          totalSvgsAudited: totalSvgs,
          duplicatePatternIds,
          svgLayoutViolations: svgViolations,
          screenshots: screenshots.map((s) => path.relative(REPO_ROOT, s)),
        },
        null,
        2
      )
    );

    if (svgViolations.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
