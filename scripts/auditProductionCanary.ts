import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildHeadlessBrowserArgs, findBrowserExecutable } from './browserDiscovery.ts';

const DEFAULT_SITE_URL = 'https://elementarymath.org';
const DEFAULT_API_URL = 'https://api.elementarymath.org';

export interface CanaryCheckResult {
  name: string;
  ok: boolean;
  durationMs: number;
  detail: string;
  errors: string[];
}

export interface CanaryReport {
  ok: boolean;
  siteUrl: string;
  apiUrl: string;
  checkedAt: string;
  durationMs: number;
  checks: CanaryCheckResult[];
}

interface AssetRef {
  kind: 'script' | 'stylesheet' | 'modulepreload';
  attrUrl: string;
  resolvedUrl: string;
  integrity: string;
}

interface CdpPending {
  resolve: (value: Record<string, unknown>) => void;
  reject: (err: Error) => void;
}

class CanaryCdpClient {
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

  static connect(wsUrl: string): Promise<CanaryCdpClient> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('CDP WebSocket connection timed out.'));
      }, 10000);
      ws.addEventListener('open', () => {
        clearTimeout(timeout);
        resolve(new CanaryCdpClient(ws));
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
      }, 30000);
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
    const ex = res.exceptionDetails as
      | { text?: string; exception?: { description?: string } }
      | undefined;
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
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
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

function parseCliArgs(argv: readonly string[]): { siteUrl: string; apiUrl: string; json: boolean } {
  let siteUrl = process.env.CANARY_SITE_URL?.trim() || DEFAULT_SITE_URL;
  let apiUrl = process.env.CANARY_API_URL?.trim() || DEFAULT_API_URL;
  let json = false;

  for (const arg of argv) {
    if (arg.startsWith('--site-url=')) {
      siteUrl = arg.slice('--site-url='.length).trim();
    } else if (arg.startsWith('--api-url=')) {
      apiUrl = arg.slice('--api-url='.length).trim();
    } else if (arg === '--json') {
      json = true;
    }
  }

  const parsedSite = new URL(siteUrl);
  const normalizedSiteUrl = parsedSite.href.endsWith('/') ? parsedSite.href : `${parsedSite.href}/`;

  const parsedApi = new URL(apiUrl);
  const normalizedApiUrl = `${parsedApi.origin}${parsedApi.pathname.replace(/\/+$/, '')}`;

  return { siteUrl: normalizedSiteUrl, apiUrl: normalizedApiUrl, json };
}

function parseHtmlAttributes(tagHtml: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const body = tagHtml.replace(/^<[a-zA-Z0-9:-]+\s*/, '').replace(/\/?>$/, '');
  const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(body)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = value;
  }
  return attrs;
}

function extractCspAndAssets(html: string, normalizedSiteUrl: string): {
  cspContent: string | null;
  assets: AssetRef[];
  parseErrors: string[];
} {
  const parseErrors: string[] = [];
  let cspContent: string | null = null;

  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const meta of metaTags) {
    const attrs = parseHtmlAttributes(meta);
    if ((attrs['http-equiv'] ?? '').toLowerCase() === 'content-security-policy') {
      cspContent = attrs.content ?? '';
      break;
    }
  }

  const assetsByUrl = new Map<string, AssetRef>();

  const scriptTags = html.match(/<script\b[^>]*>/gi) ?? [];
  for (const tag of scriptTags) {
    const attrs = parseHtmlAttributes(tag);
    const src = attrs.src?.trim();
    if (!src) continue;
    const resolvedUrl = new URL(src, normalizedSiteUrl).href;
    const integrity = (attrs.integrity ?? '').trim();
    if (!/^sha384-[A-Za-z0-9+/=]+$/.test(integrity)) {
      parseErrors.push(`Script ${src} missing valid sha384 SRI integrity (got "${integrity}")`);
    }
    const existing = assetsByUrl.get(resolvedUrl);
    if (existing && existing.integrity !== integrity) {
      parseErrors.push(`Conflicting integrity attributes for ${resolvedUrl}`);
    } else if (!existing) {
      assetsByUrl.set(resolvedUrl, { kind: 'script', attrUrl: src, resolvedUrl, integrity });
    }
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const attrs = parseHtmlAttributes(tag);
    const relTokens = (attrs.rel ?? '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const isStylesheet = relTokens.includes('stylesheet');
    const isModulePreload = relTokens.includes('modulepreload');
    const hasIntegrity = Boolean(attrs.integrity);
    if (!isStylesheet && !isModulePreload && !hasIntegrity) continue;

    const href = attrs.href?.trim();
    if (!href) {
      parseErrors.push(`Link tag (${relTokens.join(' ') || 'integrity'}) missing href`);
      continue;
    }
    const kind: AssetRef['kind'] = isStylesheet ? 'stylesheet' : 'modulepreload';
    const resolvedUrl = new URL(href, normalizedSiteUrl).href;
    const integrity = (attrs.integrity ?? '').trim();
    if (!/^sha384-[A-Za-z0-9+/=]+$/.test(integrity)) {
      parseErrors.push(`Link (${kind}) ${href} missing valid sha384 SRI integrity (got "${integrity}")`);
    }
    const existing = assetsByUrl.get(resolvedUrl);
    if (existing && existing.integrity !== integrity) {
      parseErrors.push(`Conflicting integrity attributes for ${resolvedUrl}`);
    } else if (!existing) {
      assetsByUrl.set(resolvedUrl, { kind, attrUrl: href, resolvedUrl, integrity });
    }
  }

  return {
    cspContent,
    assets: Array.from(assetsByUrl.values()),
    parseErrors,
  };
}

async function checkLiveHtmlCspAndSri(normalizedSiteUrl: string): Promise<CanaryCheckResult> {
  const start = Date.now();
  const errors: string[] = [];

  try {
    const htmlRes = await fetch(normalizedSiteUrl, {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(20000),
    });
    if (htmlRes.status !== 200) {
      errors.push(`GET ${normalizedSiteUrl} returned HTTP ${htmlRes.status} (expected 200)`);
      return {
        name: 'Live HTML CSP & Hashed Asset SRI Integrity',
        ok: false,
        durationMs: Date.now() - start,
        detail: errors[0],
        errors,
      };
    }

    const html = await htmlRes.text();
    const { cspContent, assets, parseErrors } = extractCspAndAssets(html, normalizedSiteUrl);
    errors.push(...parseErrors);

    if (!cspContent) {
      errors.push('Missing <meta http-equiv="Content-Security-Policy"> in live HTML.');
    } else {
      if (!cspContent.includes("default-src 'none'")) {
        errors.push(`CSP missing default-src 'none': ${cspContent}`);
      }
      if (!cspContent.includes("script-src 'self'")) {
        errors.push(`CSP missing script-src 'self': ${cspContent}`);
      }
      if (!cspContent.includes("style-src 'self'")) {
        errors.push(`CSP missing style-src 'self': ${cspContent}`);
      }
      if (/unsafe-inline/i.test(cspContent)) {
        errors.push(`CSP contains forbidden unsafe-inline: ${cspContent}`);
      }
    }

    const scriptCount = assets.filter((a) => a.kind === 'script').length;
    const styleOrPreloadCount = assets.filter(
      (a) => a.kind === 'stylesheet' || a.kind === 'modulepreload'
    ).length;
    if (scriptCount < 1) {
      errors.push('Expected at least 1 <script src="..."> asset with sha384 SRI in live HTML.');
    }
    if (styleOrPreloadCount < 1) {
      errors.push(
        'Expected at least 1 <link rel="stylesheet|modulepreload" href="..."> asset with sha384 SRI in live HTML.'
      );
    }

    let verifiedCount = 0;
    for (const asset of assets) {
      const assetRes = await fetch(asset.resolvedUrl, {
        signal: AbortSignal.timeout(20000),
      });
      if (assetRes.status !== 200) {
        errors.push(`Asset ${asset.resolvedUrl} returned HTTP ${assetRes.status} (expected 200)`);
        continue;
      }
      const bytes = Buffer.from(await assetRes.arrayBuffer());
      const actualSri = `sha384-${createHash('sha384').update(bytes).digest('base64')}`;
      if (asset.integrity && actualSri !== asset.integrity) {
        errors.push(
          `SRI mismatch for ${asset.attrUrl}: HTML=${asset.integrity}, actual=${actualSri}`
        );
        continue;
      }
      if (asset.integrity) {
        verifiedCount += 1;
      }
    }

    return {
      name: 'Live HTML CSP & Hashed Asset SRI Integrity',
      ok: errors.length === 0,
      durationMs: Date.now() - start,
      detail: `${verifiedCount}/${assets.length} hashed assets returned HTTP 200 with exact SHA-384 SRI match; strict CSP verified`,
      errors,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(msg);
    return {
      name: 'Live HTML CSP & Hashed Asset SRI Integrity',
      ok: false,
      durationMs: Date.now() - start,
      detail: msg,
      errors,
    };
  }
}

async function checkLiveApiHealthAndPdf(normalizedApiUrl: string): Promise<CanaryCheckResult> {
  const start = Date.now();
  const errors: string[] = [];

  try {
    const healthUrl = `${normalizedApiUrl}/api/v1/health`;
    const healthRes = await fetch(healthUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    if (healthRes.status !== 200) {
      errors.push(`GET ${healthUrl} returned HTTP ${healthRes.status} (expected 200)`);
    } else {
      const healthJson = (await healthRes.json()) as {
        ok?: unknown;
        pdfReady?: unknown;
      };
      if (healthJson.ok !== true || healthJson.pdfReady !== true) {
        errors.push(`Unexpected API health payload: ${JSON.stringify(healthJson)}`);
      }
    }

    const pdfUrl = `${normalizedApiUrl}/api/v1/pdf/worksheet`;
    const representativeRequest = {
      title: 'Grade 5 Area & Division Canary Check',
      subtitle: 'Elementary Math Studio — Live Canary Worksheet',
      answerKeySubtitle: 'Teacher Answer Key — Live Canary',
      directions: 'Show your thinking in each workspace and write your final answer on the line.',
      grade: 5,
      language: 'en',
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 2',
          standard: '5.NBT.B.6',
          prompt: 'Divide 432 by 18 using the box division model.',
          expectedDisplay: '24',
          clueReason: '432 = 360 + 72; 360 ÷ 18 = 20 and 72 ÷ 18 = 4.',
          workStyle: 'box',
          workspace: {
            kind: 'box-division',
            dividend: 432,
            divisor: 18,
            digits: 3,
          },
        },
        {
          id: 2,
          unitLabel: 'Unit 3',
          standard: '5.NF.B.4',
          prompt: 'Multiply 24 by 15 using an area model.',
          expectedDisplay: '360',
          clueReason: '(20 + 4) × (10 + 5) = 200 + 100 + 40 + 20 = 360.',
          workStyle: 'grid',
          workspace: {
            kind: 'area-model',
            factorA: 24,
            factorB: 15,
          },
        },
        {
          id: 3,
          unitLabel: 'Unit 1',
          standard: '5.MD.C.5',
          prompt: 'Find the volume of a 4 by 3 by 2 unit rectangular prism.',
          expectedDisplay: '24 cubic units',
          clueReason: 'Volume = 4 × 3 × 2 = 24 cubic units.',
          workStyle: 'box',
          workspace: {
            kind: 'volume-prism',
            variant: 'single',
            length: 4,
            width: 3,
            height: 2,
          },
        },
        {
          id: 4,
          unitLabel: 'Unit 7',
          standard: '5.G.A.1',
          prompt: 'Plot point A at (3, 4) on the coordinate plane.',
          expectedDisplay: '(3, 4)',
          clueReason: 'Move 3 units right and 4 units up from the origin.',
          workStyle: 'grid',
          workspace: {
            kind: 'coordinate-plane',
            maxAxis: 8,
            points: [{ x: 3, y: 4, label: 'A' }],
          },
        },
      ],
    };

    const pdfRes = await fetch(pdfUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/pdf',
      },
      body: JSON.stringify(representativeRequest),
      signal: AbortSignal.timeout(25000),
    });

    let pdfPageCount = 0;
    let pdfByteLength = 0;
    if (pdfRes.status !== 200) {
      const bodyPreview = (await pdfRes.text()).slice(0, 300);
      errors.push(`POST ${pdfUrl} returned HTTP ${pdfRes.status}: ${bodyPreview}`);
    } else {
      const contentType = (pdfRes.headers.get('content-type') ?? '').toLowerCase();
      if (!contentType.includes('application/pdf')) {
        errors.push(`POST ${pdfUrl} returned unexpected Content-Type "${contentType}"`);
      }
      const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
      pdfByteLength = pdfBytes.length;
      const magic = pdfBytes.subarray(0, 5).toString('latin1');
      if (magic !== '%PDF-') {
        errors.push(`POST ${pdfUrl} response lacked %PDF- magic header (got "${magic}")`);
      }
      const rawPdf = pdfBytes.toString('latin1');
      pdfPageCount = (rawPdf.match(/\/Type\s*\/Page\b/g) ?? []).length;
      if (pdfPageCount !== 2) {
        errors.push(`POST ${pdfUrl} returned ${pdfPageCount} PDF page(s) (expected exactly 2)`);
      }
    }

    return {
      name: 'Live API Health & 2-Page PDF Generation',
      ok: errors.length === 0,
      durationMs: Date.now() - start,
      detail: `Health ok=true, pdfReady=true; POST /api/v1/pdf/worksheet returned ${pdfPageCount}-page %PDF- (${pdfByteLength} bytes)`,
      errors,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(msg);
    return {
      name: 'Live API Health & 2-Page PDF Generation',
      ok: false,
      durationMs: Date.now() - start,
      detail: msg,
      errors,
    };
  }
}

export async function checkLiveStoryRemixCanary(normalizedApiUrl: string): Promise<CanaryCheckResult> {
  const start = Date.now();
  const errors: string[] = [];
  const checkName = 'Live Story Remix Canary (POST /api/v1/stories/remix)';

  try {
    const healthUrl = `${normalizedApiUrl}/api/v1/health`;
    const healthRes = await fetch(healthUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    let storyServiceReady = false;
    if (healthRes.status !== 200) {
      errors.push(`GET ${healthUrl} returned HTTP ${healthRes.status} (expected 200)`);
    } else {
      const healthJson = (await healthRes.json()) as {
        ok?: unknown;
        storyServiceReady?: unknown;
      };
      if (healthJson.ok !== true) {
        errors.push(`Unexpected API health ok value: ${JSON.stringify(healthJson)}`);
      }
      storyServiceReady = healthJson.storyServiceReady === true;
    }

    const remixUrl = `${normalizedApiUrl}/api/v1/stories/remix`;
    const remixRequest = {
      grade: 5,
      category: 'Box Division',
      standard: '5.NBT.B.6',
      operationSummary: '768 divided by 24 equals unknown quotient',
      requiredNumbers: ['768', '24'],
      baseScenario:
        'A school packs 768 pencils equally into 24 boxes. How many pencils are in each box?',
      baseClueReason:
        'Sharing 768 total items equally into 24 groups means dividing 768 by 24.',
      theme: 'space',
      readingLevel: 'standard',
      language: 'en',
      variationSeed: 1,
    };

    const remixRes = await fetch(remixUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(remixRequest),
      signal: AbortSignal.timeout(25000),
    });

    let usedFallbackVal: unknown;
    let clueCount = 0;
    if (remixRes.status !== 200) {
      const preview = (await remixRes.text()).slice(0, 300);
      errors.push(
        `POST ${remixUrl} returned HTTP ${remixRes.status} (storyServiceReady=${String(storyServiceReady)}): ${preview}`
      );
    } else {
      const data = (await remixRes.json()) as {
        scenario?: unknown;
        cluePhrases?: unknown;
        clueReason?: unknown;
        vocab?: unknown;
        usedFallback?: unknown;
      };
      usedFallbackVal = data.usedFallback;

      if (typeof data.scenario !== 'string' || data.scenario.trim().length < 10) {
        errors.push(`Invalid scenario in remix response: ${JSON.stringify(data.scenario)}`);
      }
      if (
        !Array.isArray(data.cluePhrases) ||
        data.cluePhrases.length < 1 ||
        !data.cluePhrases.every((c) => typeof c === 'string' && c.trim().length > 0)
      ) {
        errors.push(`Expected non-empty cluePhrases array, got: ${JSON.stringify(data.cluePhrases)}`);
      } else {
        clueCount = data.cluePhrases.length;
      }
      if (typeof data.clueReason !== 'string' || data.clueReason.trim().length < 5) {
        errors.push(`Invalid clueReason in remix response: ${JSON.stringify(data.clueReason)}`);
      }
      if (
        !Array.isArray(data.vocab) ||
        !data.vocab.every(
          (v) =>
            Boolean(v) &&
            typeof v === 'object' &&
            typeof (v as { term?: unknown }).term === 'string' &&
            typeof (v as { definition?: unknown }).definition === 'string'
        )
      ) {
        errors.push(`Invalid vocab array in remix response: ${JSON.stringify(data.vocab)}`);
      }
      if (typeof data.usedFallback !== 'boolean') {
        errors.push(`Expected boolean usedFallback, got: ${JSON.stringify(data.usedFallback)}`);
      } else if (storyServiceReady && data.usedFallback !== false) {
        errors.push('storyServiceReady=true but POST /api/v1/stories/remix returned usedFallback=true');
      }

      const scenarioStr = typeof data.scenario === 'string' ? data.scenario : '';
      const clueReasonStr = typeof data.clueReason === 'string' ? data.clueReason : '';
      const cluesStr = Array.isArray(data.cluePhrases)
        ? data.cluePhrases.filter((c): c is string => typeof c === 'string').join(' ')
        : '';

      if (!/(?<!\d)768(?!\d)/.test(scenarioStr)) {
        errors.push(`Remixed scenario did not preserve required number 768: "${scenarioStr.slice(0, 160)}"`);
      }
      if (!/(?<!\d)24(?!\d)/.test(scenarioStr)) {
        errors.push(`Remixed scenario did not preserve required number 24: "${scenarioStr.slice(0, 160)}"`);
      }
      const combined = `${scenarioStr} ${clueReasonStr} ${cluesStr}`;
      if (/(?<!\d)32(?!\d)/.test(combined)) {
        errors.push(`Remixed payload leaked quotient 32: "${combined.slice(0, 200)}"`);
      }
      if (/\b(?:NaN|undefined|Infinity|Gemini|LLM|Powered by AI)\b|\[object Object\]/i.test(combined)) {
        errors.push(`Remixed payload contained forbidden/broken token: "${combined.slice(0, 200)}"`);
      }
    }

    return {
      name: checkName,
      ok: errors.length === 0,
      durationMs: Date.now() - start,
      detail: `storyServiceReady=${String(storyServiceReady)}, usedFallback=${String(usedFallbackVal)}, clues=${clueCount}, preserved 768 & 24, quotient 32 un-leaked`,
      errors,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(msg);
    return {
      name: checkName,
      ok: false,
      durationMs: Date.now() - start,
      detail: msg,
      errors,
    };
  }
}

async function checkZeroThirdPartyBrowserRequests(
  normalizedSiteUrl: string
): Promise<CanaryCheckResult> {
  const start = Date.now();
  const errors: string[] = [];
  const expectedOrigin = new URL(normalizedSiteUrl).origin;
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'em-canary-browser-'));

  let browserProc: ChildProcess | null = null;
  let cdp: CanaryCdpClient | null = null;

  try {
    const browserPath = findBrowserExecutable();
    const cdpPort = await getFreePort();
    browserProc = spawn(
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

    cdp = await CanaryCdpClient.connect(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        window.__emCspViolations = [];
        document.addEventListener('securitypolicyviolation', (e) => {
          window.__emCspViolations.push(
            (e.violatedDirective || e.effectiveDirective || 'csp') + ': ' + (e.blockedURI || 'inline')
          );
        });
      `,
    });

    const thirdPartyRequests: string[] = [];
    const sameOriginRequests: string[] = [];
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const httpFailures: string[] = [];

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

    cdp.on('Network.requestWillBeSent', (params) => {
      const req = params.request as { url?: string } | undefined;
      const url = req?.url ?? '';
      if (!url) return;
      if (url.startsWith('data:') || url.startsWith('blob:') || url === 'about:blank') {
        return;
      }
      try {
        const reqOrigin = new URL(url).origin;
        if (reqOrigin === expectedOrigin) {
          sameOriginRequests.push(url);
        } else {
          thirdPartyRequests.push(url);
        }
      } catch {
        thirdPartyRequests.push(url);
      }
    });

    cdp.on('Network.responseReceived', (params) => {
      const response = params.response as { url?: string; status?: number } | undefined;
      if (!response?.url) return;
      if ((response.status ?? 0) >= 400) {
        httpFailures.push(`${response.status} ${response.url}`);
      }
    });

    const targetUrl = `${normalizedSiteUrl}#/`;
    await cdp.send('Page.navigate', { url: targetUrl });

    let appReady = false;
    for (let i = 0; i < 100; i++) {
      const ready = await cdp.eval<boolean>(`
        (() => {
          const ws = document.getElementById('app-shell-workspace');
          if (!ws) return false;
          const text = ws.textContent || '';
          const loading = text.includes('Loading Elementary Math...');
          const hasContent = Boolean(ws.querySelector(':scope > main, :scope > section'));
          return hasContent && !loading;
        })()
      `);
      if (ready) {
        appReady = true;
        break;
      }
      await sleep(100);
    }

    if (!appReady) {
      errors.push(`Timed out waiting for #app-shell-workspace ready at ${targetUrl}`);
    }

    // Allow any deferred scripts/preloads/network idle activity to settle
    await sleep(600);

    const cspViolations = await cdp.eval<string[]>(
      `Array.isArray(window.__emCspViolations) ? window.__emCspViolations.splice(0) : []`
    );

    if (thirdPartyRequests.length > 0) {
      errors.push(
        `Detected ${thirdPartyRequests.length} third-party request(s): ${thirdPartyRequests.slice(0, 5).join(', ')}`
      );
    }
    if (consoleErrors.length > 0) {
      errors.push(`Console error(s): ${consoleErrors.slice(0, 5).join(' | ')}`);
    }
    if (pageErrors.length > 0) {
      errors.push(`Uncaught page exception(s): ${pageErrors.slice(0, 5).join(' | ')}`);
    }
    if (httpFailures.length > 0) {
      errors.push(`HTTP >= 400 response(s): ${httpFailures.slice(0, 5).join(', ')}`);
    }
    if (cspViolations.length > 0) {
      errors.push(`CSP violation(s): ${cspViolations.slice(0, 5).join(' | ')}`);
    }

    return {
      name: 'Live Page Load Zero Third-Party Requests (Headless CDP)',
      ok: errors.length === 0,
      durationMs: Date.now() - start,
      detail: `${sameOriginRequests.length} first-party request(s) to ${expectedOrigin}, 0 third-party requests, 0 console/page/HTTP/CSP errors`,
      errors,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(msg);
    return {
      name: 'Live Page Load Zero Third-Party Requests (Headless CDP)',
      ok: false,
      durationMs: Date.now() - start,
      detail: msg,
      errors,
    };
  } finally {
    cdp?.close();
    killTree(browserProc);
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

export async function runProductionCanary(options?: {
  siteUrl?: string;
  apiUrl?: string;
}): Promise<CanaryReport> {
  const totalStart = Date.now();
  const rawSite = options?.siteUrl ?? DEFAULT_SITE_URL;
  const rawApi = options?.apiUrl ?? DEFAULT_API_URL;
  const parsedSite = new URL(rawSite.trim());
  const siteUrl = parsedSite.href.endsWith('/') ? parsedSite.href : `${parsedSite.href}/`;
  const parsedApi = new URL(rawApi.trim());
  const apiUrl = `${parsedApi.origin}${parsedApi.pathname.replace(/\/+$/, '')}`;

  const checks: CanaryCheckResult[] = [];
  checks.push(await checkLiveHtmlCspAndSri(siteUrl));
  checks.push(await checkLiveApiHealthAndPdf(apiUrl));
  checks.push(await checkLiveStoryRemixCanary(apiUrl));
  checks.push(await checkZeroThirdPartyBrowserRequests(siteUrl));

  const ok = checks.every((c) => c.ok);
  return {
    ok,
    siteUrl,
    apiUrl,
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - totalStart,
    checks,
  };
}

async function main(): Promise<void> {
  const { siteUrl, apiUrl, json } = parseCliArgs(process.argv.slice(2));
  const report = await runProductionCanary({ siteUrl, apiUrl });

  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `\nElementary Math — Live Production Canary (${report.ok ? 'PASS' : 'FAIL'} in ${(report.durationMs / 1000).toFixed(1)}s)`
    );
    console.log(`  Site: ${report.siteUrl}`);
    console.log(`  API:  ${report.apiUrl}`);
    for (const check of report.checks) {
      const icon = check.ok ? 'PASS' : 'FAIL';
      console.log(
        `  [${icon}] ${check.name} (${(check.durationMs / 1000).toFixed(1)}s) — ${check.detail}`
      );
      for (const err of check.errors) {
        console.error(`    - ${err}`);
      }
    }
  }

  process.exit(report.ok ? 0 : 1);
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === pathToFileURL(currentFile).href) {
  main().catch((err) => {
    console.error('Production canary failed unexpectedly:', err);
    process.exit(1);
  });
}
