import type { GradeId } from '../data/curriculum.ts';

export type StoryTheme =
  | 'space'
  | 'sports'
  | 'cooking'
  | 'animals'
  | 'nature'
  | 'makerspace'
  | 'school';

export type ReadingLevel = 'standard' | 'ell' | 'challenge';

export type StoryLanguage = 'en' | 'es';

export interface VocabItem {
  term: string;
  definition: string;
}

export interface StoryRemixRequest {
  grade: GradeId;
  category: string;
  standard?: string;
  operationSummary: string;
  requiredNumbers: string[];
  baseScenario: string;
  baseClueReason: string;
  theme: StoryTheme;
  readingLevel: ReadingLevel;
  language?: StoryLanguage;
  variationSeed?: number;
}

export interface RemixedStoryResult {
  scenario: string;
  cluePhrases: string[];
  clueReason: string;
  vocab: VocabItem[];
  usedFallback: boolean;
}

export interface WorksheetStoryItem {
  id: string;
  unitLabel: string;
  standard: string;
  basePrompt: string;
  requiredNumbers: string[];
  expectedDisplay: string;
  hint: string;
}

export interface WorksheetStoriesRequest {
  grade: GradeId;
  topicLabel: string;
  theme: StoryTheme;
  readingLevel: ReadingLevel;
  language?: StoryLanguage;
  variationSeed?: number;
  items: WorksheetStoryItem[];
}

export interface WorksheetStoryResultItem {
  id: string;
  scenario: string;
  cluePhrases: string[];
  clueReason: string;
  usedFallback: boolean;
}

export interface WorksheetStoriesResult {
  items: WorksheetStoryResultItem[];
  vocab: VocabItem[];
  usedFallbackCount: number;
}

export type PdfWorkspaceSpec =
  | { kind: 'box-division'; dividend: number; divisor: number; digits: number }
  | {
      kind: 'decimals-divide';
      dividendStr: string;
      divisor: number;
      digits: number;
      decimalAfterBoxIndex?: number;
      shiftHint?: string;
    }
  | { kind: 'decimals-add-sub'; op: 'add' | 'sub'; aStr: string; bStr: string; columns: string[] }
  | { kind: 'area-model'; factorA: number; factorB: number }
  | {
      kind: 'coordinate-plane';
      maxAxis?: number;
      connectPolygon?: boolean;
      points?: Array<{ x: number; y: number; label?: string }>;
    }
  | {
      kind: 'number-line';
      min: number;
      max: number;
      stepDenom: number;
      tickLabels?: string[];
      highlightTicks?: number[];
    }
  | {
      kind: 'fraction-bars';
      bars: Array<{ total: number; shaded: number; label?: string }>;
      showBlankStrip?: boolean;
    }
  | {
      kind: 'tape-diagram';
      parts: number;
      partLabel?: string;
      totalLabel?: string;
      multiplier?: number;
    }
  | { kind: 'hundredths-grid'; shadedA?: number; shadedB?: number; labelA?: string; labelB?: string }
  | { kind: 'place-value-table'; columns: string[]; seedRows?: string[][] }
  | {
      kind: 'unit-grid';
      cols: number;
      rows: number;
      rectW?: number;
      rectH?: number;
      cutoutW?: number;
      cutoutH?: number;
    }
  | {
      kind: 'shape-diagram';
      shapeType: 'polygon' | 'symmetry' | 'perimeter' | 'missing-side';
      sides?: number[];
      missingIndex?: number;
      knownPerimeter?: number;
      shapeLabel?: string;
      gridCols?: number;
      gridRows?: number;
    }
  | { kind: 'protractor'; angleDeg?: number; showRay?: boolean }
  | {
      kind: 'angle-diagram';
      totalDeg: number;
      knownDeg: number;
      angleBDeg?: number;
      unknown?: 'part' | 'total';
    }
  | { kind: 'clock'; hour: number; minute: number }
  | { kind: 'ruler'; maxInches?: number; quarterInches?: number }
  | { kind: 'line-plot'; labels: string[]; counts?: number[] }
  | {
      kind: 'beaker';
      capacityMl: number;
      fillMl: number;
      secondFillMl?: number;
      unit?: 'mL' | 'L';
      hideLabel?: boolean;
    }
  | {
      kind: 'scale';
      maxKg: number;
      massKg: number;
      secondMassKg?: number;
      unit?: 'g' | 'kg';
      hideLabel?: boolean;
    }
  | {
      kind: 'volume-prism';
      variant?: 'single' | 'composite';
      length?: number;
      width?: number;
      height?: number;
      l2?: number;
      w2?: number;
      h2?: number;
    }
  | {
      kind: 'conversion-table';
      fromUnit: string;
      toUnit: string;
      factor: number;
      rows: Array<{ from: string; to: string }>;
    }
  | { kind: 'multiples-strip'; numbers: number[]; length?: number }
  | {
      kind: 'scaled-graph';
      graphType: 'picture' | 'bar';
      scale: number;
      categories: Array<{ label: string; count: number }>;
    }
  | {
      kind: 'ten-frame';
      frameSize: 5 | 10 | 20;
      filledA: number;
      filledB?: number;
      hideCount?: boolean;
    }
  | {
      kind: 'number-bond';
      whole?: number | null;
      partA?: number | null;
      partB?: number | null;
      unknown?: 'whole' | 'partA' | 'partB';
    }
  | {
      kind: 'base-ten-chart';
      hundreds?: number;
      tens?: number;
      ones?: number;
      showValueBoxes?: boolean;
      hideTotal?: boolean;
    }
  | {
      kind: 'open-number-line';
      min: number;
      max: number;
      start?: number;
      jumps?: number[];
      hideEnd?: boolean;
    }
  | {
      kind: 'coin-tray';
      coins: Array<'penny' | 'nickel' | 'dime' | 'quarter'>;
      hideTotal?: boolean;
    }
  | {
      kind: 'clock-face';
      hour: number;
      minute: number;
      precision?: 'hour' | 'half-hour' | '5-min';
      hideDigital?: boolean;
    }
  | {
      kind: 'ruler-measure';
      unit: 'cm' | 'in';
      maxUnits: number;
      startUnit?: number;
      objectUnits?: number;
      objectLabel?: string;
      hideMeasurement?: boolean;
    }
  | {
      kind: 'k2-compare';
      variant:
        | 'ten-frames'
        | 'number-line'
        | 'balance-eq'
        | 'length-order'
        | 'weight-capacity';
      labelA?: string;
      valueA?: number;
      labelB?: string;
      valueB?: number;
      items?: Array<{ label: string; units: number }>;
      unitLabel?: string;
      hideComparison?: boolean;
    }
  | {
      kind: 'k2-shape-diagram';
      variant: 'flat-shape' | 'solid-shape' | 'position' | 'shape-puzzle' | 'equal-shares';
      shapeId?:
        | 'circle'
        | 'triangle'
        | 'square'
        | 'rectangle'
        | 'hexagon'
        | 'cube'
        | 'sphere'
        | 'cone'
        | 'cylinder';
      rotationDeg?: number;
      shares?: 2 | 3 | 4;
      shareShape?: 'circle' | 'rectangle' | 'square';
      subjectLabel?: string;
      anchorLabel?: string;
      targetName?: string;
      pieceName?: string;
    };

export interface PdfProblem {
  id: number | string;
  unitLabel: string;
  standard: string;
  prompt: string;
  choices?: string[];
  expectedDisplay: string;
  hint?: string;
  clueReason?: string;
  workStyle?: 'box' | 'grid' | 'lines';
  workspace?: PdfWorkspaceSpec;
}

export interface PdfWorksheetRequest {
  title: string;
  subtitle: string;
  answerKeySubtitle?: string;
  directions: string;
  grade: GradeId;
  themeLabel?: string;
  readingLevelLabel?: string;
  language?: StoryLanguage;
  includeAnswerKey?: boolean;
  vocab?: VocabItem[];
  problems: PdfProblem[];
}

export type CloudApiErrorCode =
  | 'NOT_CONFIGURED'
  | 'ABORTED'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'HTTP_ERROR'
  | 'NETWORK';

export interface RequestOpts {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface PdfDownloadResult {
  blob: Blob;
  filename: string;
}

export const STORY_THEME_OPTIONS: ReadonlyArray<{ id: StoryTheme; label: string }> = [
  { id: 'space', label: 'Space' },
  { id: 'sports', label: 'Sports' },
  { id: 'cooking', label: 'Cooking' },
  { id: 'animals', label: 'Animals' },
  { id: 'nature', label: 'Nature' },
  { id: 'makerspace', label: 'Makerspace' },
  { id: 'school', label: 'School' },
] as const;

export const READING_LEVEL_OPTIONS: ReadonlyArray<{ id: ReadingLevel; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'ell', label: 'ELL Friendly' },
  { id: 'challenge', label: 'Challenge' },
] as const;

export const STORY_LANGUAGE_OPTIONS: ReadonlyArray<{ id: StoryLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Spanish (Español)' },
] as const;

export class CloudApiError extends Error {
  readonly status: number;
  readonly code: CloudApiErrorCode;

  constructor(status: number, code: CloudApiErrorCode, message: string) {
    super(message);
    this.name = 'CloudApiError';
    this.status = status;
    this.code = code;
  }
}

export function formatStoryRemixErrorNotice(err: unknown, plural = false): string {
  if (err instanceof CloudApiError) {
    if (err.code === 'RATE_LIMITED') {
      return 'Too many Story Remix requests right now — please wait a moment and try again.';
    }
    if (err.code === 'TIMEOUT') {
      return 'Story Remix took too long to respond — please try again.';
    }
  }
  return plural
    ? 'Story Remix is unavailable right now — showing built-in stories.'
    : 'Story Remix is unavailable right now — showing built-in story.';
}

function readEnvApiBaseUrl(): string | undefined {
  return import.meta.env.VITE_API_BASE_URL;
}

const STRICT_HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;
const BRACKETED_IPV6_REGEX = /^\[[0-9a-f:]+\]$/i;

/**
 * Validates and normalizes the optional API origin.
 * Allows HTTPS origins or local loopback HTTP origins (localhost / 127.0.0.1).
 */
export function resolveApiBaseUrl(raw?: string): string | null {
  const candidate = raw === undefined ? readEnvApiBaseUrl() : raw;
  if (typeof candidate !== 'string') return null;

  const trimmed = candidate.trim();
  if (!trimmed) return null;
  if (trimmed.includes('*') || /%2a/i.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (
    !parsed.hostname ||
    parsed.hostname.length > 253 ||
    (!STRICT_HOSTNAME_REGEX.test(parsed.hostname) && !BRACKETED_IPV6_REGEX.test(parsed.hostname))
  ) {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }

  const isHttps = parsed.protocol === 'https:';
  const isLocalHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

  if (!isHttps && !isLocalHttp) {
    return null;
  }
  if (!parsed.origin || parsed.origin === 'null') {
    return null;
  }

  return parsed.origin;
}

export function isCloudServiceEnabled(raw?: string): boolean {
  return resolveApiBaseUrl(raw) !== null;
}

function toSafePdfFilename(raw: string): string {
  const base = raw
    .trim()
    .replace(/\.pdf$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'elementary-math-worksheet'}.pdf`;
}

function parseContentDispositionFilename(headerValue: string | null, fallbackTitle: string): string {
  if (!headerValue) return toSafePdfFilename(fallbackTitle);

  const utf8Match = headerValue.match(/filename\*\s*=\s*(?:UTF-8''|utf-8'')?([^;\s]+)/i);
  if (utf8Match?.[1]) {
    try {
      const decoded = decodeURIComponent(utf8Match[1].replace(/^["']|["']$/g, ''));
      const basename = decoded.split(/[\\/]/).pop() ?? '';
      if (basename.trim()) return toSafePdfFilename(basename);
    } catch {
      // Ignore malformed percent-encoding and fall through to standard filename match
    }
  }

  const quotedMatch = headerValue.match(/filename\s*=\s*"([^"]+)"/i);
  const plainMatch = headerValue.match(/filename\s*=\s*([^;\s]+)/i);
  const rawName = quotedMatch?.[1] ?? plainMatch?.[1];
  if (rawName) {
    const basename = rawName.split(/[\\/]/).pop() ?? '';
    if (basename.trim()) return toSafePdfFilename(basename);
  }

  return toSafePdfFilename(fallbackTitle);
}

async function postApi<T>(
  path: string,
  payload: unknown,
  defaultTimeoutMs: number,
  parseResponse: (response: Response) => Promise<T>,
  opts?: RequestOpts
): Promise<T> {
  const baseUrl = resolveApiBaseUrl();
  if (!baseUrl) {
    throw new CloudApiError(
      0,
      'NOT_CONFIGURED',
      'Optional story and PDF service is not configured.'
    );
  }

  if (opts?.signal?.aborted) {
    throw new CloudApiError(0, 'ABORTED', 'Request canceled.');
  }

  const timeoutMs =
    typeof opts?.timeoutMs === 'number' && Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0
      ? opts.timeoutMs
      : defaultTimeoutMs;

  const controller = new AbortController();
  let callerAborted = false;
  let timedOut = false;

  const onCallerAbort = () => {
    callerAborted = true;
    controller.abort();
  };

  if (opts?.signal) {
    opts.signal.addEventListener('abort', onCallerAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      credentials: 'omit',
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new CloudApiError(
          429,
          'RATE_LIMITED',
          'Too many requests right now. Please wait a moment and try again.'
        );
      }
      if (response.status === 503) {
        throw new CloudApiError(
          503,
          'HTTP_ERROR',
          'This classroom service is temporarily unavailable.'
        );
      }
      throw new CloudApiError(
        response.status,
        'HTTP_ERROR',
        `Service returned an error (${response.status}).`
      );
    }

    return await parseResponse(response);
  } catch (err) {
    if (callerAborted) {
      throw new CloudApiError(0, 'ABORTED', 'Request canceled.');
    }
    if (timedOut) {
      throw new CloudApiError(
        0,
        'TIMEOUT',
        'The service took too long to respond. Please try again.'
      );
    }
    if (err instanceof CloudApiError) {
      throw err;
    }
    if (
      err &&
      typeof err === 'object' &&
      'name' in err &&
      (err as { name?: unknown }).name === 'AbortError'
    ) {
      throw new CloudApiError(0, 'ABORTED', 'Request canceled.');
    }
    throw new CloudApiError(
      0,
      'NETWORK',
      'Unable to reach the classroom service right now.'
    );
  } finally {
    clearTimeout(timeoutId);
    if (opts?.signal) {
      opts.signal.removeEventListener('abort', onCallerAbort);
    }
  }
}

export function remixStory(
  payload: StoryRemixRequest,
  opts?: RequestOpts
): Promise<RemixedStoryResult> {
  return postApi<RemixedStoryResult>(
    '/api/v1/stories/remix',
    payload,
    15000,
    (response) => response.json() as Promise<RemixedStoryResult>,
    opts
  );
}

export function generateWorksheetStories(
  payload: WorksheetStoriesRequest,
  opts?: RequestOpts
): Promise<WorksheetStoriesResult> {
  return postApi<WorksheetStoriesResult>(
    '/api/v1/stories/worksheet',
    payload,
    18000,
    (response) => response.json() as Promise<WorksheetStoriesResult>,
    opts
  );
}

export function downloadWorksheetPdf(
  payload: PdfWorksheetRequest,
  opts?: RequestOpts
): Promise<PdfDownloadResult> {
  return postApi<PdfDownloadResult>(
    '/api/v1/pdf/worksheet',
    payload,
    15000,
    async (response) => {
      const blob = await response.blob();
      const filename = parseContentDispositionFilename(
        response.headers.get('Content-Disposition'),
        payload.title
      );
      return { blob, filename };
    },
    opts
  );
}

export function savePdfBlob(blob: Blob, filename: string): void {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return;
  }

  const safeName = toSafePdfFilename(filename);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = safeName;
  link.rel = 'noopener';

  try {
    document.body?.appendChild(link);
    link.click();
  } finally {
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }
}
