import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import cloudApiSource from './cloudApi.ts?raw';
import {
  CloudApiError,
  READING_LEVEL_OPTIONS,
  STORY_LANGUAGE_OPTIONS,
  STORY_THEME_OPTIONS,
  downloadWorksheetPdf,
  formatStoryRemixErrorNotice,
  generateWorksheetStories,
  isCloudServiceEnabled,
  remixStory,
  resolveApiBaseUrl,
  savePdfBlob,
  type PdfWorksheetRequest,
  type PdfWorkspaceSpec,
  type StoryLanguage,
  type StoryRemixRequest,
  type WorksheetStoriesRequest,
} from './cloudApi.ts';

const SAMPLE_REMIX_REQ: StoryRemixRequest = {
  grade: 5,
  category: 'Equal Groups',
  standard: '5.NBT.B.6',
  operationSummary: '768 ÷ 24',
  requiredNumbers: ['768', '24'],
  baseScenario: 'A school library is packing 768 books into crates. Each crate holds 24 books.',
  baseClueReason: 'Splitting 768 items into equal groups of 24 means divide.',
  theme: 'space',
  readingLevel: 'ell',
  variationSeed: 3,
};

const SAMPLE_WORKSHEET_REQ: WorksheetStoriesRequest = {
  grade: 4,
  topicLabel: 'Unit 6 · Multi-Digit × and ÷',
  theme: 'makerspace',
  readingLevel: 'standard',
  variationSeed: 2,
  items: [
    {
      id: 'q-1',
      unitLabel: 'Grade 4 · Unit 6',
      standard: '4.NBT.B.5',
      basePrompt: 'Multiply 24 × 15.',
      requiredNumbers: ['24', '15'],
      expectedDisplay: '360',
      hint: 'Break 15 into 10 + 5.',
    },
  ],
};

const SAMPLE_PDF_REQ: PdfWorksheetRequest = {
  title: 'Grade 5 Word Problems — Space',
  subtitle: 'Unit 4 · Multi-Digit Whole Numbers',
  directions: 'Show your work in each box.',
  grade: 5,
  themeLabel: 'Space',
  readingLevelLabel: 'Standard',
  includeAnswerKey: true,
  problems: [
    {
      id: 1,
      unitLabel: 'Unit 4 · Box Division',
      standard: '5.NBT.B.6',
      prompt: 'A rover packs 768 rock samples into 24 boxes evenly.',
      expectedDisplay: '32',
      hint: 'Divide 768 by 24.',
    },
  ],
};

const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;

describe('cloudApi', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.stubEnv('VITE_API_BASE_URL', '');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('exposes expected theme and reading level options without AI branding', () => {
    expect(STORY_THEME_OPTIONS.map((t) => t.id)).toEqual([
      'space',
      'sports',
      'cooking',
      'animals',
      'nature',
      'makerspace',
      'school',
    ]);
    expect(READING_LEVEL_OPTIONS).toEqual([
      { id: 'standard', label: 'Standard' },
      { id: 'ell', label: 'ELL Friendly' },
      { id: 'challenge', label: 'Challenge' },
    ]);
    expect(STORY_LANGUAGE_OPTIONS).toEqual([
      { id: 'en', label: 'English' },
      { id: 'es', label: 'Spanish (Español)' },
    ]);
    for (const opt of [...STORY_THEME_OPTIONS, ...READING_LEVEL_OPTIONS, ...STORY_LANGUAGE_OPTIONS]) {
      expect(opt.label).not.toMatch(FORBIDDEN_AI_WORDS);
    }
  });

  describe('resolveApiBaseUrl & isCloudServiceEnabled', () => {
    it('accepts valid https origins and strips paths, queries, hashes, and trailing slashes', () => {
      expect(resolveApiBaseUrl('https://api.elementarymath.org')).toBe('https://api.elementarymath.org');
      expect(resolveApiBaseUrl('  https://api.elementarymath.org/v1/stories?x=1#top  ')).toBe(
        'https://api.elementarymath.org'
      );
      expect(resolveApiBaseUrl('https://api.elementarymath.org:8443/')).toBe(
        'https://api.elementarymath.org:8443'
      );
      expect(isCloudServiceEnabled('https://api.elementarymath.org')).toBe(true);
    });

    it('accepts localhost and 127.0.0.1 over http for local development', () => {
      expect(resolveApiBaseUrl('http://localhost:8080/')).toBe('http://localhost:8080');
      expect(resolveApiBaseUrl('http://127.0.0.1:8080/api')).toBe('http://127.0.0.1:8080');
      expect(isCloudServiceEnabled('http://localhost:8080')).toBe(true);
    });

    it('rejects non-https remote hosts, wildcards, credentials, empty hostnames, and invalid strings', () => {
      const invalidCases = [
        undefined,
        '',
        '   ',
        'not-a-url',
        'http://example.com',
        'http://api.elementarymath.org',
        'http://localhost.evil.com:8080',
        'ftp://api.elementarymath.org',
        'https://*.elementarymath.org',
        'https://%2a.elementarymath.org',
        'https://%2A.elementarymath.org',
        'https://user:pass@api.elementarymath.org',
        'https://user@api.elementarymath.org',
        'https://:pass@api.elementarymath.org',
        'https://',
        'https://:8080',
        'file:///missing-host',
        'mailto:user@example.com',
        "https://api.elementarymath.org'unsafe-inline'",
        'https://api.elementarymath.org%27unsafe-inline%27',
        'https://api.elementarymath.org;script-src',
        'https://api.elementarymath.org"foo',
      ];
      for (const candidate of invalidCases) {
        expect(resolveApiBaseUrl(candidate), `Expected rejection for ${String(candidate)}`).toBeNull();
        expect(isCloudServiceEnabled(candidate)).toBe(false);
      }
    });

    it('reads VITE_API_BASE_URL from import.meta.env when raw arg is omitted', () => {
      expect(resolveApiBaseUrl()).toBeNull();
      expect(isCloudServiceEnabled()).toBe(false);

      vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org/base/');
      expect(resolveApiBaseUrl()).toBe('https://api.elementarymath.org');
      expect(isCloudServiceEnabled()).toBe(true);
    });

    it('reads import.meta.env.VITE_API_BASE_URL directly so Vite inlines it at build time', () => {
      expect(cloudApiSource).toContain('return import.meta.env.VITE_API_BASE_URL;');
      expect(cloudApiSource).not.toMatch(/\bconst\s+\w+\s*=\s*import\.meta\b/);
    });
  });

  it('throws NOT_CONFIGURED when service base URL is not configured', async () => {
    await expect(remixStory(SAMPLE_REMIX_REQ)).rejects.toMatchObject({
      name: 'CloudApiError',
      status: 0,
      code: 'NOT_CONFIGURED',
    });
  });

  it('calls remixStory with credentials omit and JSON headers', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org/extra');
    const mockPayload = {
      scenario: 'A space station packs 768 star charts into 24 crates.',
      cluePhrases: ['768 star charts', '24 crates'],
      clueReason: 'Divide 768 by 24.',
      vocab: [{ term: 'Crate', definition: 'A box for storing supplies.' }],
      usedFallback: false,
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await remixStory(SAMPLE_REMIX_REQ);
    expect(result).toEqual(mockPayload);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.elementarymath.org/api/v1/stories/remix');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init.body))).toEqual(SAMPLE_REMIX_REQ);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('calls generateWorksheetStories with credentials omit', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://127.0.0.1:8080');
    const mockPayload = {
      items: [
        {
          id: 'q-1',
          scenario: 'A robotics team builds 24 kits with 15 bolts each.',
          cluePhrases: ['24 kits', '15 bolts'],
          clueReason: 'Multiply 24 by 15.',
          usedFallback: false,
        },
      ],
      vocab: [],
      usedFallbackCount: 0,
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await generateWorksheetStories(SAMPLE_WORKSHEET_REQ);
    expect(result).toEqual(mockPayload);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://127.0.0.1:8080/api/v1/stories/worksheet');
    expect(init.credentials).toBe('omit');
  });

  it('includes optional language in remix, worksheet, and PDF payloads while remaining backward-compatible when omitted', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    const esLang: StoryLanguage = 'es';
    const pdfBlob = new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            scenario: 'Un equipo espacial empaca 768 mapas estelares en 24 cajas.',
            cluePhrases: ['768 mapas estelares', '24 cajas'],
            clueReason: 'Divide 768 entre 24.',
            vocab: [{ term: 'Cociente', definition: 'El resultado de dividir.' }],
            usedFallback: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'q-1',
                scenario: 'Un club arma 24 paquetes con 15 piezas cada uno.',
                cluePhrases: ['24 paquetes', '15 piezas'],
                clueReason: 'Multiplica 24 por 15.',
                usedFallback: false,
              },
            ],
            vocab: [],
            usedFallbackCount: 0,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(pdfBlob, {
          status: 200,
          headers: { 'Content-Type': 'application/pdf' },
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    await remixStory({ ...SAMPLE_REMIX_REQ, language: esLang });
    await generateWorksheetStories({ ...SAMPLE_WORKSHEET_REQ, language: esLang });
    await downloadWorksheetPdf({ ...SAMPLE_PDF_REQ, language: esLang });

    expect(JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body))).toEqual({
      ...SAMPLE_REMIX_REQ,
      language: 'es',
    });
    expect(JSON.parse(String((fetchMock.mock.calls[1] as [string, RequestInit])[1].body))).toEqual({
      ...SAMPLE_WORKSHEET_REQ,
      language: 'es',
    });
    expect(JSON.parse(String((fetchMock.mock.calls[2] as [string, RequestInit])[1].body))).toEqual({
      ...SAMPLE_PDF_REQ,
      language: 'es',
    });

    // Backward-compatible omission check: language key is absent when not passed
    expect('language' in SAMPLE_REMIX_REQ).toBe(false);
    expect('language' in SAMPLE_WORKSHEET_REQ).toBe(false);
    expect('language' in SAMPLE_PDF_REQ).toBe(false);
  });

  it('maps HTTP 429, 503, 500, and network failures to CloudApiError without AI wording', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Rate limit' }), { status: 429 }))
    );
    await expect(remixStory(SAMPLE_REMIX_REQ)).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Gemini key missing' }), { status: 503 }))
    );
    try {
      await remixStory(SAMPLE_REMIX_REQ);
      expect.unreachable('should throw');
    } catch (err) {
      expect(err).toBeInstanceOf(CloudApiError);
      const apiErr = err as CloudApiError;
      expect(apiErr.status).toBe(503);
      expect(apiErr.code).toBe('HTTP_ERROR');
      expect(apiErr.message).not.toMatch(FORBIDDEN_AI_WORDS);
    }

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Internal error', { status: 500 }))
    );
    await expect(generateWorksheetStories(SAMPLE_WORKSHEET_REQ)).rejects.toMatchObject({
      status: 500,
      code: 'HTTP_ERROR',
    });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(remixStory(SAMPLE_REMIX_REQ)).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK',
    });
  });

  it('formats distinct, AI-free Story Remix error notices for rate limits, timeouts, and fallback errors', () => {
    const rateMsg = formatStoryRemixErrorNotice(new CloudApiError(429, 'RATE_LIMITED', 'Rate limit'));
    const timeoutMsg = formatStoryRemixErrorNotice(new CloudApiError(0, 'TIMEOUT', 'Timeout'));
    const netSingular = formatStoryRemixErrorNotice(new CloudApiError(0, 'NETWORK', 'Network'), false);
    const netPlural = formatStoryRemixErrorNotice(new CloudApiError(503, 'HTTP_ERROR', 'Unavailable'), true);
    const unknownMsg = formatStoryRemixErrorNotice(new Error('boom'), false);

    expect(rateMsg).toContain('Too many Story Remix requests');
    expect(timeoutMsg).toContain('took too long');
    expect(netSingular).toBe('Story Remix is unavailable right now — showing built-in story.');
    expect(netPlural).toBe('Story Remix is unavailable right now — showing built-in stories.');
    expect(unknownMsg).toBe('Story Remix is unavailable right now — showing built-in story.');

    for (const msg of [rateMsg, timeoutMsg, netSingular, netPlural, unknownMsg]) {
      expect(msg).not.toMatch(FORBIDDEN_AI_WORDS);
    }
  });

  it('distinguishes timeout from caller abort and cleans up abort listener and timer', async () => {
    vi.useFakeTimers();
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');

    const hangingFetch = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', hangingFetch);

    // 1. Timeout path
    const callerController = new AbortController();
    const addSpy = vi.spyOn(callerController.signal, 'addEventListener');
    const removeSpy = vi.spyOn(callerController.signal, 'removeEventListener');

    const timeoutPromise = remixStory(SAMPLE_REMIX_REQ, {
      signal: callerController.signal,
      timeoutMs: 250,
    });
    const timeoutExpectation = expect(timeoutPromise).rejects.toMatchObject({
      status: 0,
      code: 'TIMEOUT',
    });

    await vi.advanceTimersByTimeAsync(250);
    await timeoutExpectation;
    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy.mock.calls[0][1]).toBe(addSpy.mock.calls[0][1]);

    // 2. Caller abort path
    const abortController = new AbortController();
    const abortAddSpy = vi.spyOn(abortController.signal, 'addEventListener');
    const abortRemoveSpy = vi.spyOn(abortController.signal, 'removeEventListener');

    const abortPromise = remixStory(SAMPLE_REMIX_REQ, {
      signal: abortController.signal,
      timeoutMs: 5000,
    });
    const abortExpectation = expect(abortPromise).rejects.toMatchObject({
      status: 0,
      code: 'ABORTED',
    });

    abortController.abort();
    await abortExpectation;
    expect(abortAddSpy).toHaveBeenCalledTimes(1);
    expect(abortRemoveSpy).toHaveBeenCalledTimes(1);
    expect(abortRemoveSpy.mock.calls[0][1]).toBe(abortAddSpy.mock.calls[0][1]);

    // 3. Pre-aborted signal path
    const preAborted = new AbortController();
    preAborted.abort();
    const callsBefore = hangingFetch.mock.calls.length;
    await expect(remixStory(SAMPLE_REMIX_REQ, { signal: preAborted.signal })).rejects.toMatchObject({
      status: 0,
      code: 'ABORTED',
    });
    expect(hangingFetch).toHaveBeenCalledTimes(callsBefore);
  });

  it('downloads PDF blob and extracts safe filename from Content-Disposition or title fallback', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    const pdfBlob = new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(pdfBlob, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="grade-5-space-sheet.pdf"',
          },
        })
      )
      .mockResolvedValueOnce(
        new Response(pdfBlob, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
          },
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const first = await downloadWorksheetPdf(SAMPLE_PDF_REQ);
    expect(first.filename).toBe('grade-5-space-sheet.pdf');
    expect(first.blob).toBeInstanceOf(Blob);
    expect(await first.blob.text()).toBe('%PDF-1.4 mock');
    expect((fetchMock.mock.calls[0] as [string, RequestInit])[1].credentials).toBe('omit');

    const second = await downloadWorksheetPdf(SAMPLE_PDF_REQ);
    expect(second.filename).toBe('grade-5-word-problems-space.pdf');
  });

  it('serializes all 23 PdfWorkspaceSpec kinds cleanly on downloadWorksheetPdf', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    const workspaces: PdfWorkspaceSpec[] = [
      { kind: 'box-division', dividend: 768, divisor: 24, digits: 3 },
      { kind: 'decimals-divide', dividendStr: '6.48', divisor: 12, digits: 3, decimalAfterBoxIndex: 0, shiftHint: 'Multiply by 10' },
      { kind: 'decimals-add-sub', op: 'add', aStr: '4.25', bStr: '1.8', columns: ['O', '.', 't', 'h'] },
      { kind: 'area-model', factorA: 34, factorB: 26 },
      { kind: 'coordinate-plane', maxAxis: 10, connectPolygon: true, points: [{ x: 2, y: 3, label: 'A' }, { x: 6, y: 3, label: 'B' }] },
      { kind: 'number-line', min: 0, max: 2, stepDenom: 4, highlightTicks: [1] },
      { kind: 'fraction-bars', bars: [{ total: 4, shaded: 3, label: '3/4' }], showBlankStrip: true },
      { kind: 'tape-diagram', parts: 4, partLabel: '6', totalLabel: '24', multiplier: 4 },
      { kind: 'hundredths-grid', shadedA: 40, shadedB: 38 },
      { kind: 'place-value-table', columns: ['Th', 'H', 'T', 'O'], seedRows: [['4', '5', '0', '2']] },
      { kind: 'unit-grid', cols: 9, rows: 6, cutoutW: 3, cutoutH: 1 },
      { kind: 'shape-diagram', shapeType: 'missing-side', sides: [5, 4, 5, 4], missingIndex: 1, knownPerimeter: 18, shapeLabel: 'Rectangle' },
      { kind: 'protractor', angleDeg: 65, showRay: true },
      { kind: 'angle-diagram', totalDeg: 90, knownDeg: 35 },
      { kind: 'clock', hour: 3, minute: 25 },
      { kind: 'ruler', maxInches: 5, quarterInches: 9 },
      { kind: 'line-plot', labels: ['1', '1 1/4', '1 1/2'], counts: [2, 1, 3] },
      { kind: 'beaker', capacityMl: 1000, fillMl: 650, hideLabel: true },
      { kind: 'scale', maxKg: 10, massKg: 4.5, hideLabel: true },
      { kind: 'volume-prism', variant: 'composite', length: 4, width: 3, height: 2, l2: 2, w2: 3, h2: 4 },
      { kind: 'conversion-table', fromUnit: 'm', toUnit: 'cm', factor: 100, rows: [{ from: '1', to: '100' }, { from: '3', to: '' }] },
      { kind: 'multiples-strip', numbers: [4, 6], length: 6 },
      { kind: 'scaled-graph', graphType: 'picture', scale: 5, categories: [{ label: 'Soccer', count: 4 }] },
    ];
    expect(workspaces).toHaveLength(23);
    expect(new Set(workspaces.map((w) => w.kind)).size).toBe(23);

    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' }), {
          status: 200,
          headers: { 'Content-Type': 'application/pdf' },
        })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    for (let i = 0; i < workspaces.length; i += 8) {
      const slice = workspaces.slice(i, i + 8);
      await downloadWorksheetPdf({
        ...SAMPLE_PDF_REQ,
        directions: 'd'.repeat(400),
        problems: slice.map((ws, idx) => ({
          ...SAMPLE_PDF_REQ.problems[0],
          id: idx + 1,
          workspace: ws,
        })),
      });
    }

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const firstBody = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body)) as PdfWorksheetRequest;
    expect(firstBody.directions).toHaveLength(400);
    expect(firstBody.problems[4].workspace).toEqual(workspaces[4]);
    expect('workspace' in SAMPLE_PDF_REQ.problems[0]).toBe(false);
  });

  it('supports extended angle-diagram, dual beaker/L, and dual scale/g fields on PdfWorkspaceSpec', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    const extended: PdfWorkspaceSpec[] = [
      { kind: 'angle-diagram', totalDeg: 115, knownDeg: 45, angleBDeg: 70, unknown: 'total' },
      { kind: 'beaker', capacityMl: 10, fillMl: 4, secondFillMl: 7, unit: 'L', hideLabel: true },
      { kind: 'scale', maxKg: 1000, massKg: 350, secondMassKg: 600, unit: 'g', hideLabel: true },
    ];
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' }), {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await downloadWorksheetPdf({
      ...SAMPLE_PDF_REQ,
      problems: extended.map((ws, idx) => ({
        ...SAMPLE_PDF_REQ.problems[0],
        id: idx + 1,
        workspace: ws,
      })),
    });

    const sent = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body)) as PdfWorksheetRequest;
    expect(sent.problems.map((p) => p.workspace)).toEqual(extended);
  });

  it('savePdfBlob triggers browser download safely and revokes object URL', () => {
    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    // Safe no-op in Node environment without document
    expect(() => savePdfBlob(blob, 'worksheet.pdf')).not.toThrow();

    const clickMock = vi.fn();
    const removeMock = vi.fn();
    const appendChildMock = vi.fn();
    const fakeAnchor = {
      href: '',
      download: '',
      rel: '',
      click: clickMock,
      remove: removeMock,
    };

    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(fakeAnchor),
      body: { appendChild: appendChildMock },
    });
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-123');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    savePdfBlob(blob, 'My Cool Sheet!.pdf');

    expect(createUrlSpy).toHaveBeenCalledWith(blob);
    expect(fakeAnchor.href).toBe('blob:mock-123');
    expect(fakeAnchor.download).toBe('my-cool-sheet.pdf');
    expect(appendChildMock).toHaveBeenCalledWith(fakeAnchor);
    expect(clickMock).toHaveBeenCalledTimes(1);
    expect(removeMock).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-123');
  });
});
