import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { PdfWorksheetRequestSchema, type PdfWorksheetRequest, type PdfWorkspaceSpec } from '../src/schemas.js';
import { generateWorksheetPdf } from '../src/services/pdfGenerator.js';
import { getPdfLabels } from '../src/services/pdfLabels.js';
import { sanitizeWorkspaceText } from '../src/services/pdfWorkspaces.js';

const PLACE_COL_ES_MAP: Record<string, string> = {
  HTh: 'CM',
  TTh: 'DM',
  Th: 'UM',
  H: 'C',
  T: 'D',
  O: 'U',
  t: 'd',
  h: 'c',
  th: 'm',
};

function localizeAuditPlaceCol(col: string, lang: 'en' | 'es'): string {
  if (lang !== 'es') return col;
  return PLACE_COL_ES_MAP[col] ?? col;
}

export const ALL_PDF_WORKSPACE_KINDS: readonly PdfWorkspaceSpec['kind'][] = [
  'box-division',
  'decimals-divide',
  'decimals-add-sub',
  'area-model',
  'coordinate-plane',
  'number-line',
  'fraction-bars',
  'tape-diagram',
  'hundredths-grid',
  'place-value-table',
  'unit-grid',
  'shape-diagram',
  'protractor',
  'angle-diagram',
  'clock',
  'ruler',
  'line-plot',
  'beaker',
  'scale',
  'volume-prism',
  'conversion-table',
  'multiples-strip',
  'scaled-graph',
  'ten-frame',
  'number-bond',
  'base-ten-chart',
  'open-number-line',
  'coin-tray',
  'clock-face',
  'ruler-measure',
  'k2-compare',
  'k2-shape-diagram',
] as const;

export interface PdfAuditInputItem {
  surface: string;
  generator: string;
  request: PdfWorksheetRequest;
}

export interface PdfAuditFinding {
  id: string;
  surface: string;
  generator: string;
  grade: number;
  unitOrTopic: string;
  standard: string;
  prompt: string;
  expectedDiagram: string;
  actualDiagram: string;
  actualVisualKind: string;
  category: string;
  severity: 'critical' | 'major';
  reason: string;
  suspectedFiles: string[];
}

export interface PdfAuditOutput {
  checkedRequests: number;
  coveredKinds: string[];
  findings: PdfAuditFinding[];
}

export interface PdfRect {
  x: number;
  y: number;
  right: number;
  bottom: number;
}

export interface PdfTextRun {
  text: string;
  x: number;
  y: number;
  right: number;
  bottom: number;
  baselineY: number;
  fontSize: number;
  fontName: string;
  clipRect: PdfRect | null;
}

export interface PdfTextCollision {
  page: number;
  a: PdfTextRun;
  b: PdfTextRun;
  overlapW: number;
  overlapH: number;
}

export interface PdfBoundsViolation {
  page: number;
  kind: 'margin-overflow' | 'footer-collision' | 'clip-overflow' | 'top-overflow';
  run: PdfTextRun;
  detail: string;
}

export interface PdfPageInfo {
  text: string;
  outOfBoundsCount: number;
  sampleOutOfBounds?: string;
  textRuns: PdfTextRun[];
}

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 40;
const FOOTER_Y = PAGE_HEIGHT - 30; // 762

type Matrix = [number, number, number, number, number, number];

let widthMeasureDoc: PDFKit.PDFDocument | null = null;
const charWidthCache = new Map<string, number>();

function getMeasureDoc(): PDFKit.PDFDocument {
  if (!widthMeasureDoc) {
    widthMeasureDoc = new PDFDocument({ autoFirstPage: false });
  }
  return widthMeasureDoc;
}

function getCharWidth1000(fontName: string, ch: string): number {
  const resolvedFont = fontName === 'Helvetica-Bold' ? 'Helvetica-Bold' : 'Helvetica';
  const key = `${resolvedFont}:${ch.charCodeAt(0)}`;
  const cached = charWidthCache.get(key);
  if (cached !== undefined) return cached;
  const doc = getMeasureDoc();
  doc.font(resolvedFont).fontSize(1000);
  const w = doc.widthOfString(ch);
  charWidthCache.set(key, w);
  return w;
}

function measureStrWidth(fontName: string, fontSize: number, text: string): number {
  let sum = 0;
  for (let i = 0; i < text.length; i++) {
    sum += getCharWidth1000(fontName, text[i]);
  }
  return (sum * fontSize) / 1000;
}

function mulMatrix(m1: Matrix, m2: Matrix): Matrix {
  // Row-vector multiplication [x y 1] * M1 * M2
  return [
    m1[0] * m2[0] + m1[1] * m2[2],
    m1[0] * m2[1] + m1[1] * m2[3],
    m1[2] * m2[0] + m1[3] * m2[2],
    m1[2] * m2[1] + m1[3] * m2[3],
    m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
    m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
  ];
}

function applyMatrix(m: Matrix, x: number, y: number): [number, number] {
  return [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]];
}

function parsePdfFontMap(raw: string): Map<string, string> {
  const objBaseFont = new Map<string, string>();
  const fontObjRe = /(\d+\s+\d+)\s+obj\s*<<[\s\S]*?\/BaseFont\s*\/([A-Za-z0-9-]+)[\s\S]*?>>/g;
  let m: RegExpExecArray | null;
  while ((m = fontObjRe.exec(raw)) !== null) {
    objBaseFont.set(m[1].replace(/\s+/g, ' '), m[2]);
  }
  const fontMap = new Map<string, string>();
  const refRe = /\/(F\d+)\s+(\d+\s+\d+)\s+R/g;
  while ((m = refRe.exec(raw)) !== null) {
    const base = objBaseFont.get(m[2].replace(/\s+/g, ' '));
    if (base) fontMap.set(m[1], base);
  }
  if (!fontMap.has('F1')) fontMap.set('F1', 'Helvetica');
  if (!fontMap.has('F2')) fontMap.set('F2', 'Helvetica-Bold');
  return fontMap;
}

type StreamToken =
  | { type: 'num'; value: number }
  | { type: 'name'; value: string }
  | { type: 'str'; value: string }
  | { type: 'arr'; items: StreamToken[] }
  | { type: 'op'; value: string };

function decodeLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = raw[++i];
    if (next === undefined) break;
    if (next === 'n') out += '\n';
    else if (next === 'r') out += '\r';
    else if (next === 't') out += '\t';
    else if (next === 'b') out += '\b';
    else if (next === 'f') out += '\f';
    else if (/[0-7]/.test(next)) {
      let oct = next;
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) oct += raw[++i];
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) oct += raw[++i];
      out += String.fromCharCode(parseInt(oct, 8));
    } else {
      out += next;
    }
  }
  return out;
}

function tokenizePdfStream(stream: string): StreamToken[] {
  const tokens: StreamToken[] = [];
  const len = stream.length;
  let i = 0;

  const readToken = (): StreamToken | null => {
    while (i < len && /\s/.test(stream[i])) i++;
    if (i >= len) return null;
    const ch = stream[i];
    if (ch === '%') {
      while (i < len && stream[i] !== '\n' && stream[i] !== '\r') i++;
      return readToken();
    }
    if (ch === '[') {
      i++;
      const items: StreamToken[] = [];
      while (i < len) {
        while (i < len && /\s/.test(stream[i])) i++;
        if (i >= len || stream[i] === ']') {
          i++;
          break;
        }
        const inner = readToken();
        if (inner) items.push(inner);
      }
      return { type: 'arr', items };
    }
    if (ch === '<' && stream[i + 1] !== '<') {
      i++;
      const start = i;
      while (i < len && stream[i] !== '>') i++;
      const hex = stream.slice(start, i).replace(/\s+/g, '');
      i++;
      return { type: 'str', value: Buffer.from(hex, 'hex').toString('latin1') };
    }
    if (ch === '(') {
      i++;
      let depth = 1;
      const start = i;
      while (i < len && depth > 0) {
        if (stream[i] === '\\') {
          i += 2;
          continue;
        }
        if (stream[i] === '(') depth++;
        else if (stream[i] === ')') depth--;
        i++;
      }
      return { type: 'str', value: decodeLiteralString(stream.slice(start, i - 1)) };
    }
    if (ch === '/') {
      i++;
      const start = i;
      while (i < len && !/[\s[\]()<>{}/%]/.test(stream[i])) i++;
      return { type: 'name', value: stream.slice(start, i) };
    }
    const start = i;
    while (i < len && !/[\s[\]()<>{}/%]/.test(stream[i])) i++;
    const word = stream.slice(start, i);
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(word)) {
      return { type: 'num', value: Number(word) };
    }
    return { type: 'op', value: word };
  };

  while (i < len) {
    const tok = readToken();
    if (!tok) break;
    tokens.push(tok);
  }
  return tokens;
}

function intersectClip(a: PdfRect | null, b: PdfRect): PdfRect {
  if (!a) return b;
  return {
    x: Math.max(a.x, b.x),
    y: Math.max(a.y, b.y),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

function parseStreamRunsAndLines(
  decodedStream: string,
  fontMap: Map<string, string>
): { lines: string[]; textRuns: PdfTextRun[] } {
  const tokens = tokenizePdfStream(decodedStream);
  const operands: StreamToken[] = [];
  const stack: Array<{ ctm: Matrix; clipRect: PdfRect | null }> = [];
  let ctm: Matrix = [1, 0, 0, 1, 0, 0];
  let clipRect: PdfRect | null = null;
  let pathPoints: Array<[number, number]> = [];
  let pendingClip = false;

  let inText = false;
  let textMatrix: Matrix = [1, 0, 0, 1, 0, 0];
  let lineMatrix: Matrix = [1, 0, 0, 1, 0, 0];
  let fontName = 'Helvetica';
  let fontSize = 10;

  const lines: string[] = [];
  const textRuns: PdfTextRun[] = [];

  const emitTextItems = (items: StreamToken[]) => {
    const startCombined = mulMatrix(textMatrix, ctm);
    const startX = startCombined[4];
    const startPdfY = startCombined[5];
    const baselineY = PAGE_HEIGHT - startPdfY;

    let rawText = '';
    let advancePt = 0;
    let leadWhitespacePt = 0;
    let trailWhitespacePt = 0;
    let seenNonSpace = false;

    for (const item of items) {
      if (item.type === 'str') {
        const s = item.value;
        rawText += s;
        for (let idx = 0; idx < s.length; idx++) {
          const ch = s[idx];
          const w = (getCharWidth1000(fontName, ch) * fontSize) / 1000;
          advancePt += w;
          if (ch === ' ') {
            if (!seenNonSpace) leadWhitespacePt += w;
            else trailWhitespacePt += w;
          } else {
            seenNonSpace = true;
            trailWhitespacePt = 0;
          }
        }
      } else if (item.type === 'num') {
        const kernPt = (-item.value * fontSize) / 1000;
        advancePt += kernPt;
        if (seenNonSpace) {
          // Kerning inside word resets trailing whitespace accumulation only if not space
        }
      }
    }

    // Advance text matrix horizontally in text space
    textMatrix = mulMatrix([1, 0, 0, 1, advancePt, 0], textMatrix);

    if (rawText) lines.push(rawText);
    if (!seenNonSpace) return;

    const x = startX + leadWhitespacePt;
    const right = startX + Math.max(leadWhitespacePt, advancePt - trailWhitespacePt);
    const y = baselineY - 0.718 * fontSize;
    const bottom = baselineY + 0.207 * fontSize;

    textRuns.push({
      text: rawText.trim(),
      x,
      y,
      right,
      bottom,
      baselineY,
      fontSize,
      fontName,
      clipRect,
    });
  };

  for (const tok of tokens) {
    if (tok.type !== 'op') {
      operands.push(tok);
      continue;
    }

    const op = tok.value;
    switch (op) {
      case 'q':
        stack.push({ ctm: [...ctm] as Matrix, clipRect: clipRect ? { ...clipRect } : null });
        break;
      case 'Q': {
        const prev = stack.pop();
        if (prev) {
          ctm = prev.ctm;
          clipRect = prev.clipRect;
        }
        break;
      }
      case 'cm':
        if (operands.length >= 6) {
          const vals = operands.slice(-6).map((t) => (t.type === 'num' ? t.value : 0)) as Matrix;
          ctm = mulMatrix(vals, ctm);
        }
        break;
      case 'm':
      case 'l':
        if (operands.length >= 2) {
          const px = operands[operands.length - 2].type === 'num' ? (operands[operands.length - 2] as { value: number }).value : 0;
          const py = operands[operands.length - 1].type === 'num' ? (operands[operands.length - 1] as { value: number }).value : 0;
          const [tx, ty] = applyMatrix(ctm, px, py);
          pathPoints.push([tx, PAGE_HEIGHT - ty]);
        }
        break;
      case 're':
        if (operands.length >= 4) {
          const rx = (operands[operands.length - 4] as { value: number }).value ?? 0;
          const ry = (operands[operands.length - 3] as { value: number }).value ?? 0;
          const rw = (operands[operands.length - 2] as { value: number }).value ?? 0;
          const rh = (operands[operands.length - 1] as { value: number }).value ?? 0;
          const [x1, y1] = applyMatrix(ctm, rx, ry);
          const [x2, y2] = applyMatrix(ctm, rx + rw, ry + rh);
          pathPoints.push([x1, PAGE_HEIGHT - y1], [x2, PAGE_HEIGHT - y2]);
        }
        break;
      case 'W':
      case 'W*':
        pendingClip = true;
        break;
      case 'n':
      case 'S':
      case 's':
      case 'f':
      case 'F':
      case 'f*':
      case 'B':
      case 'B*':
      case 'b':
      case 'b*':
        if (pendingClip && pathPoints.length >= 2) {
          const xs = pathPoints.map((p) => p[0]);
          const ys = pathPoints.map((p) => p[1]);
          const rect: PdfRect = {
            x: Math.min(...xs),
            y: Math.min(...ys),
            right: Math.max(...xs),
            bottom: Math.max(...ys),
          };
          clipRect = intersectClip(clipRect, rect);
        }
        pendingClip = false;
        pathPoints = [];
        break;
      case 'BT':
        inText = true;
        textMatrix = [1, 0, 0, 1, 0, 0];
        lineMatrix = [1, 0, 0, 1, 0, 0];
        break;
      case 'ET':
        inText = false;
        break;
      case 'Tf':
        if (operands.length >= 2) {
          const fTok = operands[operands.length - 2];
          const sTok = operands[operands.length - 1];
          if (fTok.type === 'name') {
            fontName = fontMap.get(fTok.value) ?? 'Helvetica';
          }
          if (sTok.type === 'num') {
            fontSize = sTok.value;
          }
        }
        break;
      case 'Tm':
        if (operands.length >= 6) {
          const vals = operands.slice(-6).map((t) => (t.type === 'num' ? t.value : 0)) as Matrix;
          textMatrix = [...vals] as Matrix;
          lineMatrix = [...vals] as Matrix;
        }
        break;
      case 'Td':
      case 'TD':
        if (operands.length >= 2) {
          const tx = operands[operands.length - 2].type === 'num' ? (operands[operands.length - 2] as { value: number }).value : 0;
          const ty = operands[operands.length - 1].type === 'num' ? (operands[operands.length - 1] as { value: number }).value : 0;
          lineMatrix = mulMatrix([1, 0, 0, 1, tx, ty], lineMatrix);
          textMatrix = [...lineMatrix] as Matrix;
        }
        break;
      case 'TJ':
        if (inText && operands.length >= 1) {
          const arr = operands[operands.length - 1];
          if (arr.type === 'arr') emitTextItems(arr.items);
        }
        break;
      case 'Tj':
        if (inText && operands.length >= 1) {
          const strTok = operands[operands.length - 1];
          if (strTok.type === 'str') emitTextItems([strTok]);
        }
        break;
    }

    operands.length = 0;
  }

  // Merge adjacent runs on the exact same baseline that were emitted sequentially without gap (e.g., continued: true)
  return { lines, textRuns };
}

export function auditPdfPageGeometry(pagesInfo: PdfPageInfo[]): {
  collisions: PdfTextCollision[];
  boundsViolations: PdfBoundsViolation[];
} {
  const collisions: PdfTextCollision[] = [];
  const boundsViolations: PdfBoundsViolation[] = [];

  for (let pIdx = 0; pIdx < pagesInfo.length; pIdx++) {
    const pageNum = pIdx + 1;
    const runs = pagesInfo[pIdx].textRuns;

    for (const run of runs) {
      const isFooter =
        run.text.startsWith('Elementary Math (elementarymath.org)') &&
        Math.abs(run.baselineY - (FOOTER_Y + 0.718 * 7.5)) < 12;

      if (run.x < MARGIN - 1.5 || run.right > PAGE_WIDTH - MARGIN + 1.5) {
        boundsViolations.push({
          page: pageNum,
          kind: 'margin-overflow',
          run,
          detail: `Text "${run.text}" [${run.x.toFixed(1)}..${run.right.toFixed(1)}] exceeds horizontal margins [${MARGIN}..${PAGE_WIDTH - MARGIN}].`,
        });
      }
      if (run.y < MARGIN - 1.5) {
        boundsViolations.push({
          page: pageNum,
          kind: 'top-overflow',
          run,
          detail: `Text "${run.text}" top=${run.y.toFixed(1)} exceeds top margin ${MARGIN}.`,
        });
      }
      if (!isFooter && run.bottom > FOOTER_Y - 7) {
        boundsViolations.push({
          page: pageNum,
          kind: 'footer-collision',
          run,
          detail: `Text "${run.text}" bottom=${run.bottom.toFixed(1)} collides with footer zone (FOOTER_Y=${FOOTER_Y}).`,
        });
      }
      if (run.clipRect) {
        if (
          run.x < run.clipRect.x - 1.5 ||
          run.right > run.clipRect.right + 1.5 ||
          run.y < run.clipRect.y - 1.5 ||
          run.bottom > run.clipRect.bottom + 1.5
        ) {
          boundsViolations.push({
            page: pageNum,
            kind: 'clip-overflow',
            run,
            detail: `Text "${run.text}" [${run.x.toFixed(1)}..${run.right.toFixed(1)}, ${run.y.toFixed(1)}..${run.bottom.toFixed(1)}] escapes workspace clip [${run.clipRect.x.toFixed(1)}..${run.clipRect.right.toFixed(1)}, ${run.clipRect.y.toFixed(1)}..${run.clipRect.bottom.toFixed(1)}].`,
          });
        }
      }
    }

    for (let i = 0; i < runs.length; i++) {
      const a = runs[i];
      for (let j = i + 1; j < runs.length; j++) {
        const b = runs[j];
        const overlapW = Math.min(a.right, b.right) - Math.max(a.x, b.x);
        const overlapH = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
        if (overlapW > 1.5 && overlapH > 1.5) {
          collisions.push({ page: pageNum, a, b, overlapW, overlapH });
        }
      }
    }
  }

  return { collisions, boundsViolations };
}

function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function extractPdfStreams(buffer: Buffer): string[] {
  const raw = buffer.toString('latin1');
  const streamMarkerRegex = />>\r?\nstream\r?\n/g;
  const streams: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = streamMarkerRegex.exec(raw)) !== null) {
    const dictStart = raw.lastIndexOf('<<', match.index);
    const dictBody = dictStart >= 0 ? raw.slice(dictStart, match.index + 2) : '';
    const dataStart = match.index + match[0].length;
    const lenMatch = dictBody.match(/\/Length\s+(\d+)\b/);
    let streamLatin1: string;
    if (lenMatch) {
      const byteLen = Number(lenMatch[1]);
      streamLatin1 = raw.slice(dataStart, dataStart + byteLen);
    } else {
      const endIdx = raw.indexOf('\nendstream', dataStart);
      if (endIdx < 0) continue;
      streamLatin1 = raw.slice(dataStart, raw[endIdx - 1] === '\r' ? endIdx - 1 : endIdx);
    }
    const compressed = Buffer.from(streamLatin1, 'latin1');
    if (/\/Filter\s*\/FlateDecode\b/.test(dictBody)) {
      streams.push(inflateSync(compressed).toString('latin1'));
    } else {
      try {
        streams.push(inflateSync(compressed).toString('latin1'));
      } catch {
        streams.push(streamLatin1);
      }
    }
  }
  return streams;
}

export function extractPdfPagesInfo(buffer: Buffer): PdfPageInfo[] {
  const raw = buffer.toString('latin1');
  const fontMap = parsePdfFontMap(raw);
  const streamMarkerRegex = />>\r?\nstream\r?\n/g;
  const pages: PdfPageInfo[] = [];
  let match: RegExpExecArray | null;
  while ((match = streamMarkerRegex.exec(raw)) !== null) {
    const dictStart = raw.lastIndexOf('<<', match.index);
    const dictBody = dictStart >= 0 ? raw.slice(dictStart, match.index + 2) : '';
    const dataStart = match.index + match[0].length;
    const lenMatch = dictBody.match(/\/Length\s+(\d+)\b/);
    let streamLatin1: string;
    if (lenMatch) {
      const byteLen = Number(lenMatch[1]);
      streamLatin1 = raw.slice(dataStart, dataStart + byteLen);
    } else {
      const endIdx = raw.indexOf('\nendstream', dataStart);
      if (endIdx < 0) continue;
      streamLatin1 = raw.slice(dataStart, raw[endIdx - 1] === '\r' ? endIdx - 1 : endIdx);
    }
    const compressed = Buffer.from(streamLatin1, 'latin1');
    let decodedStream: string;
    if (/\/Filter\s*\/FlateDecode\b/.test(dictBody)) {
      decodedStream = inflateSync(compressed).toString('latin1');
    } else {
      try {
        decodedStream = inflateSync(compressed).toString('latin1');
      } catch {
        decodedStream = streamLatin1;
      }
    }

    const { lines, textRuns } = parseStreamRunsAndLines(decodedStream, fontMap);

    let outOfBoundsCount = 0;
    let sampleOutOfBounds: string | undefined;
    // PDFKit draws in top-down US Letter [0..612] x [0..792] after `1 0 0 -1 0 792 cm`
    const checkCoord = (x: number, y: number, op: string) => {
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < -12 || x > 624 || y < -12 || y > 804) {
        outOfBoundsCount += 1;
        if (!sampleOutOfBounds) {
          sampleOutOfBounds = `${op}(${x.toFixed(1)}, ${y.toFixed(1)})`;
        }
      }
    };

    for (const opM of decodedStream.matchAll(/(?:^|\s)(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(?:m|l)\b/g)) {
      checkCoord(Number(opM[1]), Number(opM[2]), 'path');
    }
    for (const reM of decodedStream.matchAll(
      /(?:^|\s)(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+re\b/g
    )) {
      const rx = Number(reM[1]);
      const ry = Number(reM[2]);
      const rw = Number(reM[3]);
      const rh = Number(reM[4]);
      checkCoord(rx, ry, 're');
      checkCoord(rx + rw, ry + rh, 're-end');
    }

    if (lines.length > 0) {
      pages.push({
        text: lines.join('\n'),
        outOfBoundsCount,
        ...(sampleOutOfBounds ? { sampleOutOfBounds } : {}),
        textRuns,
      });
    }
  }
  return pages;
}

// Keep unused-export warning away if measureStrWidth is useful
export { measureStrWidth };

export function extractPdfPagesText(buffer: Buffer): string[] {
  return extractPdfPagesInfo(buffer).map((p) => p.text);
}

function isWhitelistedGeometryMcq(prompt: string): boolean {
  return (
    /\bWhich quadrilateral\b/i.test(prompt) ||
    /\bWhich shape is a closed flat figure\b/i.test(prompt) ||
    /\bWhich shape is a solid 3D figure\b/i.test(prompt) ||
    /\bWhich 3D solid shape\b/i.test(prompt) ||
    /\bWhich shape can you compose\b/i.test(prompt) ||
    /\bWhich flat shape is\b/i.test(prompt)
  );
}

function countStrippedNonLatinGlyphs(raw: string): string[] {
  const mapped = raw
    .normalize('NFC')
    .replaceAll('÷', ' / ')
    .replaceAll('×', ' x ')
    .replaceAll('−', '-')
    .replaceAll('—', '-')
    .replaceAll('–', '-')
    .replaceAll('’', "'")
    .replaceAll('‘', "'")
    .replaceAll('“', '"')
    .replaceAll('”', '"')
    .replaceAll('→', '->')
    .replaceAll('≤', '<=')
    .replaceAll('≥', '>=')
    .replaceAll('≠', '!=')
    .replaceAll('□', '[ ]')
    .replaceAll('·', ' | ')
    .replaceAll('…', '...')
    .replaceAll('⁰', '^0')
    .replaceAll('¹', '^1')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replaceAll('⁴', '^4')
    .replaceAll('⁵', '^5')
    .replaceAll('●', '*')
    .replaceAll('○', '(__)');

  const stripped: string[] = [];
  for (const ch of mapped) {
    const code = ch.charCodeAt(0);
    if (!((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff))) {
      if (!stripped.includes(ch)) stripped.push(ch);
    }
  }
  return stripped;
}

function makePdfFinding(
  item: PdfAuditInputItem,
  problem: {
    standard: string;
    unitLabel: string;
    prompt: string;
    workspace?: { kind: string };
  },
  category: string,
  severity: 'critical' | 'major',
  expectedDiagram: string,
  actualDiagram: string,
  reason: string,
  suspectedFiles: string[]
): PdfAuditFinding {
  const kind = problem.workspace?.kind ?? 'none';
  return {
    id: fnv1aHash([item.surface, item.generator, category, problem.prompt, reason].join('|')),
    surface: 'server-pdf',
    generator: `${item.surface}:${item.generator}`,
    grade: item.request.grade,
    unitOrTopic: problem.unitLabel,
    standard: problem.standard,
    prompt: problem.prompt,
    expectedDiagram,
    actualDiagram,
    actualVisualKind: kind,
    category,
    severity,
    reason,
    suspectedFiles,
  };
}

function decomposeNumber(n: number): number[] {
  if (!Number.isFinite(n) || n <= 0) return [0];
  const s = String(n);
  if (s.includes('.')) {
    const [intStr, fracStr = ''] = s.split('.');
    const parts: number[] = [];
    for (let i = 0; i < intStr.length; i++) {
      const d = Number(intStr[i]);
      if (d > 0) parts.push(d * Math.pow(10, intStr.length - 1 - i));
    }
    for (let i = 0; i < fracStr.length; i++) {
      const d = Number(fracStr[i]);
      if (d > 0) parts.push(Number((d * Math.pow(10, -(i + 1))).toFixed(4)));
    }
    return parts.length > 0 ? parts : [n];
  }
  const intVal = Math.round(n);
  const str = String(intVal);
  const parts: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const d = Number(str[i]);
    if (d > 0) parts.push(d * Math.pow(10, str.length - 1 - i));
  }
  return parts.length > 0 ? parts : [intVal];
}

export async function auditPdfRequests(requests: PdfAuditInputItem[]): Promise<PdfAuditOutput> {
  const findings: PdfAuditFinding[] = [];
  const coveredKindsSet = new Set<string>();

  for (const item of requests) {
    const parsedResult = PdfWorksheetRequestSchema.safeParse(item.request);
    if (!parsedResult.success) {
      const firstProb = item.request.problems?.[0] ?? {
        standard: 'CCSS',
        unitLabel: item.generator,
        prompt: item.request.title ?? item.generator,
      };
      findings.push(
        makePdfFinding(
          item,
          firstProb,
          'pdf-parity-mismatch',
          'critical',
          'Schema-valid PdfWorksheetRequest',
          'Invalid schema payload',
          `PdfWorksheetRequestSchema validation failed: ${parsedResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
          ['server/src/schemas.ts', 'src/math/printWorkspace/index.ts']
        )
      );
      continue;
    }

    const spec = parsedResult.data;
    const lang = spec.language === 'es' ? 'es' : 'en';
    const pdfLabels = getPdfLabels(lang);
    const buffer = await generateWorksheetPdf(spec);
    const rawPdf = buffer.toString('latin1');
    const rawPageCount = (rawPdf.match(/\/Type\s*\/Page\b/g) ?? []).length;
    const pagesInfo = extractPdfPagesInfo(buffer);
    const pages = pagesInfo.map((p) => p.text);
    const answerKeyStartIdx = pages.findIndex((p) =>
      p.split('\n').some((line) => line.startsWith(pdfLabels.answerKeyPrefix))
    );
    const studentPages = answerKeyStartIdx >= 0 ? pages.slice(0, answerKeyStartIdx) : pages;
    const studentText = studentPages.join('\n');

    const expectedPages = spec.includeAnswerKey !== false ? 2 : 1;
    if (rawPageCount !== expectedPages || pagesInfo.length !== expectedPages) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'critical',
          `Exact ${expectedPages}-page PDF (Student Front${expectedPages === 2 ? ' + Teacher Answer Key Back' : ''}, zero orphan page 3)`,
          `rawPages=${rawPageCount}, contentPages=${pagesInfo.length}`,
          `PDF generated ${rawPageCount} raw page(s) and ${pagesInfo.length} content page(s), expected exactly ${expectedPages}.`,
          ['server/src/services/pdfGenerator.ts', 'server/src/services/pdfWorkspaces.ts']
        )
      );
    }

    // Page bounds check across all generated pages
    for (let pIdx = 0; pIdx < pagesInfo.length; pIdx++) {
      if (pagesInfo[pIdx].outOfBoundsCount > 0) {
        const firstProb = spec.problems[0];
        findings.push(
          makePdfFinding(
            item,
            firstProb,
            'pdf-parity-mismatch',
            'major',
            'All PDF coordinates inside US Letter bounds [0..612] x [0..792]',
            pagesInfo[pIdx].sampleOutOfBounds ?? 'out-of-bounds',
            `PDF page ${pIdx + 1} drew ${pagesInfo[pIdx].outOfBoundsCount} element(s) outside page bounds (${pagesInfo[pIdx].sampleOutOfBounds}).`,
            ['server/src/services/pdfGenerator.ts', 'server/src/services/pdfWorkspaces.ts']
          )
        );
      }
    }

    // Text bounding-box collision, margin, footer, and clip-overflow checks
    const geom = auditPdfPageGeometry(pagesInfo);
    for (const col of geom.collisions) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'major',
          'Zero pairwise text bounding-box collisions in PDF',
          `"${col.a.text}" vs "${col.b.text}" (${col.overlapW.toFixed(1)}×${col.overlapH.toFixed(1)}pt)`,
          `PDF page ${col.page} text collision (${col.overlapW.toFixed(1)}×${col.overlapH.toFixed(1)}pt): "${col.a.text}" overlaps "${col.b.text}".`,
          ['server/src/services/pdfGenerator.ts', 'server/src/services/pdfWorkspaces.ts']
        )
      );
    }
    for (const v of geom.boundsViolations) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'major',
          'All PDF text inside margins, card/workspace clip bounds, and above footer',
          `${v.kind}: ${v.run.text}`,
          `PDF page ${v.page} ${v.detail}`,
          ['server/src/services/pdfGenerator.ts', 'server/src/services/pdfWorkspaces.ts']
        )
      );
    }

    if (spec.includeAnswerKey && answerKeyStartIdx < 1) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'critical',
          'Student sheet followed by Teacher Answer Key page',
          `answerKeyStartIdx=${answerKeyStartIdx}`,
          'PDF omitted Teacher Answer Key page even though includeAnswerKey=true.',
          ['server/src/services/pdfGenerator.ts']
        )
      );
    }

    if (spec.vocab && spec.vocab.length > 0 && !studentText.includes(pdfLabels.mathWordsBanner)) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'major',
          `${pdfLabels.mathWordsBanner} vocab box on student page`,
          `Missing ${pdfLabels.mathWordsBanner}`,
          `PDF omitted ${pdfLabels.mathWordsBanner} box when vocab was supplied.`,
          ['server/src/services/pdfGenerator.ts']
        )
      );
    }

    if (spec.language === 'es' && pdfLabels.languageBadge && !studentText.includes(pdfLabels.languageBadge)) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'major',
          'Spanish language badge on student page',
          'Missing Spanish badge',
          `PDF omitted ${pdfLabels.languageBadge} badge when language="es".`,
          ['server/src/services/pdfGenerator.ts']
        )
      );
    }

    for (const prob of spec.problems) {
      const ws = prob.workspace;
      // 1. Check stripped non-Latin-1 glyphs in prompt / workspace labels
      const strippedPromptGlyphs = countStrippedNonLatinGlyphs(prob.prompt);
      if (strippedPromptGlyphs.length > 0) {
        findings.push(
          makePdfFinding(
            item,
            prob,
            'pdf-parity-mismatch',
            'major',
            'Full glyph preservation in PDF text stream',
            `Stripped glyphs: ${strippedPromptGlyphs.join(' ')}`,
            `sanitizePdfText strips unsupported Unicode glyphs (${strippedPromptGlyphs.join(', ')}) from the PDF prompt.`,
            ['server/src/services/pdfGenerator.ts', 'server/src/services/pdfWorkspaces.ts']
          )
        );
      }

      // 2. Unintended blank drawWorkArea fallback
      if (!ws) {
        if (!isWhitelistedGeometryMcq(prob.prompt)) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'missing-diagram',
              'major',
              'Vector PDF workspace diagram',
              'Blank drawWorkArea fallback',
              'Problem arrived without a PdfWorkspaceSpec and rendered a blank drawWorkArea box.',
              ['server/src/services/pdfGenerator.ts', 'src/math/printWorkspace/index.ts']
            )
          );
        }
        continue;
      }

      coveredKindsSet.add(ws.kind);

      const assertStudentContains = (needle: string, desc: string, severity: 'critical' | 'major' = 'major') => {
        if (!studentText.includes(needle)) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'pdf-parity-mismatch',
              severity,
              desc,
              `Missing "${needle}" in PDF text`,
              `PDF ${ws.kind} did not render ${desc} ("${needle}").`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      };

      // 3. Exhaustive 32-kind rendered text & anti-spoiler checks
      switch (ws.kind) {
        case 'box-division': {
          assertStudentContains(sanitizeWorkspaceText(String(ws.divisor)), `divisor ${ws.divisor}`, 'critical');
          break;
        }
        case 'decimals-divide': {
          assertStudentContains(sanitizeWorkspaceText(String(ws.divisor)), `divisor ${ws.divisor}`, 'critical');
          if (ws.shiftHint) {
            assertStudentContains(sanitizeWorkspaceText(ws.shiftHint), 'shiftHint', 'major');
          }
          break;
        }
        case 'decimals-add-sub': {
          assertStudentContains(ws.op === 'add' ? '+' : '-', 'operator sign', 'major');
          for (const col of ws.columns.slice(0, 12)) {
            const san = sanitizeWorkspaceText(localizeAuditPlaceCol(col, lang));
            if (san && san !== '.') {
              assertStudentContains(san, `column "${san}"`, 'major');
            }
          }
          break;
        }
        case 'area-model': {
          assertStudentContains('x', 'area-model × sign', 'major');
          const firstCol = String(decomposeNumber(ws.factorA)[0] ?? '');
          const firstRow = String(decomposeNumber(ws.factorB)[0] ?? '');
          if (firstCol) assertStudentContains(firstCol, `factorA part ${firstCol}`, 'major');
          if (firstRow) assertStudentContains(firstRow, `factorB part ${firstRow}`, 'major');
          break;
        }
        case 'coordinate-plane': {
          const maxAxis = Math.max(4, Math.min(20, ws.maxAxis ?? 10));
          assertStudentContains('x', 'x-axis label', 'major');
          assertStudentContains('y', 'y-axis label', 'major');
          assertStudentContains(String(maxAxis), `maxAxis ${maxAxis}`, 'major');
          for (const pt of ws.points ?? []) {
            if (pt.label && pt.x >= 0 && pt.x <= maxAxis && pt.y >= 0 && pt.y <= maxAxis) {
              assertStudentContains(sanitizeWorkspaceText(pt.label), `point label "${pt.label}"`, 'major');
            }
          }
          break;
        }
        case 'number-line': {
          if (
            Array.isArray(ws.tickLabels) &&
            ws.tickLabels.length > 0 &&
            ws.tickLabels.every((lbl) => lbl.trim() === '')
          ) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'blank-fallback',
                'major',
                'Labeled number-line with benchmark/endpoint labels',
                `number-line(${ws.min}..${ws.max}, tickLabels=[all empty])`,
                `PDF number-line (${ws.min}..${ws.max}) has ${ws.tickLabels.length} empty tickLabels and draws an unlabeled blank line.`,
                [
                  'server/src/services/pdfWorkspaces.ts',
                  'src/math/printWorkspace/grade3.ts',
                  'src/math/printWorkspace/grade4.ts',
                  'src/math/printWorkspace/grade5.ts',
                ]
              )
            );
          } else {
            const minLabel = ws.tickLabels?.[0]
              ? sanitizeWorkspaceText(ws.tickLabels[0])
              : String(Number.isInteger(ws.min) ? ws.min : Number(ws.min.toFixed(2)));
            if (minLabel) assertStudentContains(minLabel, `number-line start "${minLabel}"`, 'major');
          }
          break;
        }
        case 'fraction-bars': {
          for (const bar of ws.bars.slice(0, 6)) {
            if (bar.label) {
              assertStudentContains(sanitizeWorkspaceText(bar.label), `bar label "${bar.label}"`, 'major');
            }
          }
          break;
        }
        case 'tape-diagram': {
          assertStudentContains(pdfLabels.base, `tape ${pdfLabels.base} label`, 'major');
          assertStudentContains(sanitizeWorkspaceText(ws.partLabel ?? '?'), 'tape partLabel', 'major');
          if (ws.totalLabel) {
            assertStudentContains(sanitizeWorkspaceText(`Total: ${ws.totalLabel}`), 'tape totalLabel', 'major');
          }
          break;
        }
        case 'hundredths-grid': {
          if (ws.labelA) {
            const sanA = sanitizeWorkspaceText(ws.labelA);
            if (sanA) assertStudentContains(sanA, `hundredths-grid labelA "${sanA}"`, 'major');
          }
          if (ws.labelB) {
            const sanB = sanitizeWorkspaceText(ws.labelB);
            if (sanB) assertStudentContains(sanB, `hundredths-grid labelB "${sanB}"`, 'major');
          }
          break;
        }
        case 'place-value-table': {
          for (const col of ws.columns.slice(0, 12)) {
            const san = sanitizeWorkspaceText(localizeAuditPlaceCol(col, lang));
            if (san && san !== '.') {
              assertStudentContains(san, `place-value header "${san}"`, 'major');
            }
          }
          for (const row of ws.seedRows ?? []) {
            for (const cell of row) {
              const san = sanitizeWorkspaceText(cell);
              if (san && san !== '.') {
                assertStudentContains(san, `place-value seed "${san}"`, 'major');
              }
            }
          }
          break;
        }
        case 'unit-grid': {
          const cols = Math.max(1, Math.min(20, ws.cols));
          const rows = Math.max(1, Math.min(20, ws.rows));
          const cutW = Math.max(0, Math.min(cols - 1, Math.round(ws.cutoutW ?? 0)));
          const cutH = Math.max(0, Math.min(rows - 1, Math.round(ws.cutoutH ?? 0)));
          if (cutW > 0 && cutH > 0) {
            assertStudentContains(String(cols), `L-shape cols ${cols}`, 'major');
            assertStudentContains(String(rows), `L-shape rows ${rows}`, 'major');
          } else {
            const expW = ws.rectW !== undefined ? Math.min(cols, Math.round(ws.rectW)) : cols;
            const expH = ws.rectH !== undefined ? Math.min(rows, Math.round(ws.rectH)) : rows;
            assertStudentContains(String(expW), `unit-grid width ${expW}`, 'major');
            assertStudentContains(String(expH), `unit-grid height ${expH}`, 'major');
          }
          break;
        }
        case 'shape-diagram': {
          if (ws.shapeLabel) {
            const sanitized = sanitizeWorkspaceText(ws.shapeLabel);
            if (sanitized) assertStudentContains(sanitized, `shape label "${sanitized}"`, 'major');
          }
          if (ws.shapeType === 'missing-side') {
            assertStudentContains('?', 'missing-side ? label', 'major');
          }
          break;
        }
        case 'protractor': {
          if (ws.angleDeg === undefined || ws.angleDeg <= 180) {
            assertStudentContains('0', 'protractor 0 mark', 'major');
            assertStudentContains('180', 'protractor 180 mark', 'major');
          }
          break;
        }
        case 'angle-diagram': {
          if (ws.unknown === 'total') {
            const leakedTotal = `Total: ${Math.round(ws.totalDeg)}`;
            if (studentText.includes(leakedTotal)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'Total: ?° on missing-total angle diagram',
                  leakedTotal,
                  `PDF angle-diagram leaked ${leakedTotal} on the student page.`,
                  ['server/src/services/pdfWorkspaces.ts']
                )
              );
            }
            assertStudentContains('Total: ?\u00B0', 'Total: ?°', 'critical');
          } else {
            assertStudentContains('?\u00B0', '?° missing part angle', 'major');
          }
          break;
        }
        case 'clock': {
          assertStudentContains('12', 'clock 12', 'major');
          assertStudentContains('6', 'clock 6', 'major');
          const hh = ((ws.hour % 12) + 12) % 12 || 12;
          const mm = String(ws.minute).padStart(2, '0');
          const leakedTime = `${hh}:${mm}`;
          if (!prob.prompt.includes(leakedTime) && studentText.includes(leakedTime)) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'answer-leak',
                'critical',
                'Analog clock without digital readout leak',
                leakedTime,
                `PDF clock leaked digital time ${leakedTime} on the student page.`,
                ['server/src/services/pdfWorkspaces.ts']
              )
            );
          }
          break;
        }
        case 'ruler': {
          const maxIn = Math.max(1, Math.min(12, ws.maxInches ?? 5));
          assertStudentContains('0', 'ruler 0 tick', 'major');
          assertStudentContains(String(maxIn), `ruler max ${maxIn}`, 'major');
          break;
        }
        case 'line-plot': {
          for (const lbl of ws.labels.slice(0, 24)) {
            const san = sanitizeWorkspaceText(lbl);
            if (san) assertStudentContains(san, `line-plot label "${san}"`, 'major');
          }
          if ((ws.counts ?? []).some((c) => c > 0)) {
            assertStudentContains('X', 'line-plot X marks', 'major');
          }
          break;
        }
        case 'beaker': {
          const expectedMax = `${pdfLabels.max} ${ws.capacityMl} ${ws.unit ?? 'mL'}`;
          assertStudentContains(expectedMax, expectedMax, 'major');
          if (ws.secondFillMl !== undefined) {
            assertStudentContains(pdfLabels.beakerA, 'Beaker A', 'major');
            assertStudentContains(pdfLabels.beakerB, 'Beaker B', 'major');
          }
          break;
        }
        case 'scale': {
          assertStudentContains(ws.unit ?? 'kg', `scale unit ${ws.unit ?? 'kg'}`, 'major');
          assertStudentContains('0', 'scale 0 mark', 'major');
          if (ws.secondMassKg !== undefined) {
            assertStudentContains('A', 'Scale A', 'major');
            assertStudentContains('B', 'Scale B', 'major');
          }
          break;
        }
        case 'volume-prism': {
          const l = Math.max(1, ws.length ?? 4);
          const wi = Math.max(1, ws.width ?? 3);
          const hi = Math.max(1, ws.height ?? 3);
          if (ws.variant === 'composite' && ws.l2 && ws.w2 && ws.h2) {
            assertStudentContains(`A: ${l}x${wi}x${hi}   B: ${ws.l2}x${ws.w2}x${ws.h2}`, 'composite dims', 'major');
          } else {
            assertStudentContains(`${pdfLabels.dimensions} ${l} x ${wi} x ${hi}`, 'prism dims', 'major');
          }
          break;
        }
        case 'conversion-table': {
          assertStudentContains(sanitizeWorkspaceText(ws.fromUnit), `fromUnit ${ws.fromUnit}`, 'major');
          assertStudentContains(sanitizeWorkspaceText(ws.toUnit), `toUnit ${ws.toUnit}`, 'major');
          break;
        }
        case 'multiples-strip': {
          for (const num of ws.numbers.slice(0, 4)) {
            assertStudentContains(`${pdfLabels.multiplesOf} ${num}:`, `${pdfLabels.multiplesOf} ${num}:`, 'major');
          }
          break;
        }
        case 'scaled-graph': {
          const keyText =
            ws.graphType === 'picture'
              ? `${pdfLabels.key} 1 ${pdfLabels.circle} = ${ws.scale}`
              : `${pdfLabels.scale} 1 ${pdfLabels.step} = ${ws.scale}`;
          assertStudentContains(keyText, keyText, 'major');
          for (const cat of ws.categories.slice(0, 8)) {
            assertStudentContains(sanitizeWorkspaceText(cat.label), `category "${cat.label}"`, 'major');
          }
          break;
        }
        case 'ten-frame': {
          const tot = ws.filledA + (ws.filledB ?? 0);
          if (ws.hideCount !== false) {
            assertStudentContains('Total: ?', 'Total: ? badge', 'critical');
          }
          if (ws.hideCount === false || studentText.includes(`Total: ${tot}\n`)) {
            if (studentText.includes(`Total: ${tot}`) && !prob.prompt.includes(`Total: ${tot}`)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'Total: ? badge on student PDF page',
                  `Total: ${tot}`,
                  `PDF ten-frame exposes Total: ${tot} on the student page.`,
                  ['server/src/services/pdfWorkspaces.ts']
                )
              );
            }
          }
          break;
        }
        case 'number-bond': {
          if (ws.unknown || ws.whole == null || ws.partA == null || ws.partB == null) {
            assertStudentContains('?', 'number-bond ? unknown', 'major');
          }
          break;
        }
        case 'base-ten-chart': {
          assertStudentContains(pdfLabels.tens, `${pdfLabels.tens} column`, 'major');
          assertStudentContains(pdfLabels.ones, `${pdfLabels.ones} column`, 'major');
          if ((ws.hundreds ?? 0) > 0) {
            assertStudentContains(pdfLabels.hundreds, `${pdfLabels.hundreds} column`, 'major');
          }
          if (ws.hideTotal === false) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'answer-leak',
                'critical',
                'Total: ? badge on student PDF page',
                'hideTotal=false',
                'PDF base-ten-chart has hideTotal=false on the student page.',
                ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
              )
            );
          } else {
            assertStudentContains('Total: ?', 'Total: ? badge', 'critical');
          }
          break;
        }
        case 'open-number-line': {
          const minVal = ws.min;
          const maxVal = ws.max > minVal ? ws.max : minVal + 10;
          assertStudentContains(String(minVal), `open-number-line min ${minVal}`, 'major');
          assertStudentContains(String(maxVal), `open-number-line max ${maxVal}`, 'major');
          if ((ws.jumps ?? []).length > 0) {
            if (ws.hideEnd === false) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'open-number-line ? landing on student PDF page',
                  'hideEnd=false',
                  'PDF open-number-line has hideEnd=false with jumps on the student page.',
                  ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                )
              );
            } else {
              assertStudentContains('?', 'open-number-line ? landing', 'critical');
            }
          }
          break;
        }
        case 'coin-tray': {
          if (ws.hideTotal === false) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'answer-leak',
                'critical',
                'Total: ?¢ badge on student PDF page',
                'hideTotal=false',
                'PDF coin-tray has hideTotal=false on the student page.',
                ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
              )
            );
          } else {
            assertStudentContains('Total: ?\xA2', 'Total: ?¢ badge', 'critical');
          }
          break;
        }
        case 'clock-face': {
          assertStudentContains('12', 'clock-face 12', 'major');
          const hh = ((ws.hour % 12) + 12) % 12 || 12;
          const mm = String(ws.minute).padStart(2, '0');
          const leakedTime = `${hh}:${mm}`;
          if (ws.hideDigital === false) {
            if (!prob.prompt.includes(leakedTime)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  '?:?? digital readout placeholder',
                  `hideDigital=false (${leakedTime})`,
                  `PDF clock-face has hideDigital=false and exposes ${leakedTime} on the student page.`,
                  ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                )
              );
            }
          } else {
            assertStudentContains('?:??', '?:?? digital readout placeholder', 'critical');
            if (!prob.prompt.includes(leakedTime) && studentText.includes(leakedTime)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  '?:?? digital readout placeholder',
                  leakedTime,
                  `PDF clock-face leaked digital time ${leakedTime} on the student page.`,
                  ['server/src/services/pdfWorkspaces.ts']
                )
              );
            }
          }
          break;
        }
        case 'ruler-measure': {
          const maxUnits = Math.max(1, Math.min(30, Math.round(ws.maxUnits)));
          const startUnit = Math.max(0, Math.round(ws.startUnit ?? 0));
          const objUnits = Math.max(0, Math.round(ws.objectUnits ?? 0));
          assertStudentContains('0', 'ruler-measure 0 tick', 'major');
          assertStudentContains(String(maxUnits), `ruler-measure maxUnits ${maxUnits}`, 'major');
          if (startUnit + objUnits > maxUnits) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'pdf-parity-mismatch',
                'major',
                `ruler-measure with startUnit(${startUnit}) + objectUnits(${objUnits}) <= maxUnits(${maxUnits})`,
                `startUnit=${startUnit}, objectUnits=${objUnits}, maxUnits=${maxUnits}`,
                `PDF ruler-measure object bar (${startUnit}..${startUnit + objUnits}) exceeds maxUnits (${maxUnits}).`,
                ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
              )
            );
          }
          if (objUnits > 0) {
            const objLabel = sanitizeWorkspaceText(ws.objectLabel ?? 'Ribbon');
            const expectedBar =
              ws.hideMeasurement === false ? `${objLabel} (${objUnits} ${ws.unit})` : `${objLabel}: ?`;
            if (ws.hideMeasurement === false && !prob.prompt.includes(`${objUnits} ${ws.unit}`)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  `${objLabel}: ?`,
                  expectedBar,
                  `PDF ruler-measure leaked ${expectedBar} on the student page.`,
                  ['server/src/services/pdfWorkspaces.ts']
                )
              );
            } else {
              assertStudentContains(expectedBar, `ruler bar label "${expectedBar}"`, 'major');
            }
          }
          break;
        }
        case 'k2-compare': {
          if (ws.hideComparison === false) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'answer-leak',
                'critical',
                'k2-compare with hideComparison=true',
                'hideComparison=false',
                'PDF k2-compare has hideComparison=false on student sheet.',
                ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
              )
            );
          }
          if (ws.hideComparison !== false) {
            const fieldsToCheck = [
              ws.labelA,
              ws.labelB,
              ws.unitLabel,
              ...(ws.items ?? []).map((it) => it.label),
            ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
            const leakRe =
              /[><=]|\b(?:more|fewer|same|true|false|winner|is\s+longer|is\s+shorter|is\s+heavier|is\s+lighter|holds\s+more|holds\s+less)\b/i;
            for (const field of fieldsToCheck) {
              if (leakRe.test(field)) {
                findings.push(
                  makePdfFinding(
                    item,
                    prob,
                    'answer-leak',
                    'critical',
                    'k2-compare labels without comparison answers or winner callouts',
                    field,
                    `PDF k2-compare label "${field}" leaks a comparison answer.`,
                    ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                  )
                );
                break;
              }
            }
          }

          if (ws.variant === 'ten-frames' || ws.variant === 'weight-capacity') {
            const lblA = sanitizeWorkspaceText(
              ws.labelA ?? (ws.variant === 'ten-frames' ? pdfLabels.groupA : 'Item A')
            );
            const lblB = sanitizeWorkspaceText(
              ws.labelB ?? (ws.variant === 'ten-frames' ? pdfLabels.groupB : 'Item B')
            );
            assertStudentContains(lblA, `k2-compare labelA "${lblA}"`, 'major');
            assertStudentContains(lblB, `k2-compare labelB "${lblB}"`, 'major');
            assertStudentContains('?', 'k2-compare ? badge', 'major');
          } else if (ws.variant === 'balance-eq') {
            const lhs = sanitizeWorkspaceText(
              ws.labelA ?? (ws.valueA !== undefined ? String(ws.valueA) : '?')
            );
            const rhs = sanitizeWorkspaceText(
              ws.labelB ?? (ws.valueB !== undefined ? String(ws.valueB) : '?')
            );
            assertStudentContains(lhs, `balance-eq LHS "${lhs}"`, 'major');
            assertStudentContains(rhs, `balance-eq RHS "${rhs}"`, 'major');
            assertStudentContains('?', 'balance-eq ? badge', 'major');
          } else if (ws.variant === 'length-order') {
            const items =
              ws.items && ws.items.length > 0
                ? ws.items
                : [
                    { label: ws.labelA ?? 'Item A', units: ws.valueA ?? 1 },
                    { label: ws.labelB ?? 'Item B', units: ws.valueB ?? 1 },
                  ];
            for (const it of items) {
              const san = sanitizeWorkspaceText(it.label);
              if (san) assertStudentContains(san, `length-order item "${san}"`, 'major');
            }
          }
          break;
        }
        case 'k2-shape-diagram': {
          const textFields = [
            ws.subjectLabel,
            ws.anchorLabel,
            ws.targetName,
            ws.pieceName,
          ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
          for (const lbl of textFields) {
            if (/\b(?:halves|thirds|fourths|half|third|fourth)\b/i.test(lbl)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'k2-shape-diagram without share-name spoilers',
                  lbl,
                  `PDF k2-shape-diagram label "${lbl}" leaks equal-share name.`,
                  ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                )
              );
              break;
            }
            if (
              (ws.variant === 'flat-shape' || ws.variant === 'solid-shape') &&
              (/\b\d+\b|\b(?:sides?|corners?|faces?|edges?|vertices)\b/i.test(lbl) ||
                (ws.shapeId && lbl.toLowerCase().includes(ws.shapeId.toLowerCase())))
            ) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'k2-shape-diagram without shapeId or side/face count spoilers',
                  lbl,
                  `PDF k2-shape-diagram(${ws.variant}) label "${lbl}" leaks shape name or count.`,
                  ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                )
              );
              break;
            }
            if (
              ws.variant === 'position' &&
              /\b(?:above|below|beside|next to|in front of|behind|under|over|on top of)\b/i.test(lbl)
            ) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'k2-shape-diagram(position) without position-word spoilers',
                  lbl,
                  `PDF k2-shape-diagram(position) label "${lbl}" leaks position word.`,
                  ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                )
              );
              break;
            }
            if (ws.variant === 'shape-puzzle' && /\b\d+\b/.test(lbl)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'answer-leak',
                  'critical',
                  'k2-shape-diagram(shape-puzzle) without piece-count spoilers',
                  lbl,
                  `PDF k2-shape-diagram(shape-puzzle) label "${lbl}" leaks numeric piece count.`,
                  ['server/src/services/pdfWorkspaces.ts', 'src/math/printWorkspace/k2.ts']
                )
              );
              break;
            }
          }

          if (ws.variant === 'position') {
            const subj = sanitizeWorkspaceText(ws.subjectLabel ?? 'Object A');
            const anch = sanitizeWorkspaceText(ws.anchorLabel ?? 'Object B');
            assertStudentContains(subj, `position subject "${subj}"`, 'major');
            assertStudentContains(anch, `position anchor "${anch}"`, 'major');
            assertStudentContains('?', 'position ? badge', 'major');
          } else if (ws.variant === 'shape-puzzle') {
            assertStudentContains('?', 'shape-puzzle ? badge', 'major');
          }
          break;
        }
      }
    }
  }

  return {
    checkedRequests: requests.length,
    coveredKinds: ALL_PDF_WORKSPACE_KINDS.filter((k) => coveredKindsSet.has(k)),
    findings,
  };
}

export function buildAll32KindsSelfTestRequests(): PdfAuditInputItem[] {
  const samples: Array<{ kind: PdfWorkspaceSpec['kind']; prompt: string; answer: string; workspace: PdfWorkspaceSpec }> = [
    { kind: 'box-division', prompt: 'Divide 768 ÷ 24.', answer: '32', workspace: { kind: 'box-division', dividend: 768, divisor: 24, digits: 3 } },
    { kind: 'decimals-divide', prompt: 'Divide 6.48 ÷ 1.2.', answer: '5.4', workspace: { kind: 'decimals-divide', dividendStr: '6.48', divisor: 12, digits: 3, decimalAfterBoxIndex: 1, shiftHint: 'Multiply both by 10 -> 64.8 ÷ 12' } },
    { kind: 'decimals-add-sub', prompt: 'Add 4.75 + 2.68.', answer: '7.43', workspace: { kind: 'decimals-add-sub', op: 'add', aStr: '4.75', bStr: '2.68', columns: ['O', '.', 't', 'h'] } },
    { kind: 'area-model', prompt: 'Multiply 34 × 26.', answer: '884', workspace: { kind: 'area-model', factorA: 34, factorB: 26 } },
    { kind: 'coordinate-plane', prompt: 'Read point P.', answer: '(4, 7)', workspace: { kind: 'coordinate-plane', maxAxis: 10, points: [{ x: 4, y: 7, label: 'P' }] } },
    { kind: 'number-line', prompt: 'Locate 3/4 on the number line.', answer: '3/4', workspace: { kind: 'number-line', min: 0, max: 1, stepDenom: 4, tickLabels: ['0', '', '', '', '1'] } },
    { kind: 'fraction-bars', prompt: 'Compare 1/2 and 1/3.', answer: '>', workspace: { kind: 'fraction-bars', bars: [{ total: 2, shaded: 1, label: '1/2' }, { total: 3, shaded: 1, label: '1/3' }] } },
    { kind: 'tape-diagram', prompt: 'Find 4 times 6.', answer: '24', workspace: { kind: 'tape-diagram', parts: 4, partLabel: '6', totalLabel: '?', multiplier: 4 } },
    { kind: 'hundredths-grid', prompt: 'Compare 0.4 and 0.38.', answer: '>', workspace: { kind: 'hundredths-grid', shadedA: 40, shadedB: 38, labelA: '0.4', labelB: '0.38' } },
    { kind: 'place-value-table', prompt: 'Round 45,326 to nearest 1,000.', answer: '45,000', workspace: { kind: 'place-value-table', columns: ['TTh', 'Th', 'H', 'T', 'O'], seedRows: [['4', '5', '3', '2', '6']] } },
    { kind: 'unit-grid', prompt: 'Find area of 5 × 7.', answer: '35', workspace: { kind: 'unit-grid', cols: 7, rows: 5, rectW: 7, rectH: 5 } },
    { kind: 'shape-diagram', prompt: 'Find the missing side.', answer: '8', workspace: { kind: 'shape-diagram', shapeType: 'missing-side', sides: [5, 7, 8, 6], missingIndex: 2, knownPerimeter: 26, shapeLabel: 'Quadrilateral' } },
    { kind: 'protractor', prompt: 'Measure the angle.', answer: '65°', workspace: { kind: 'protractor', angleDeg: 65, showRay: true } },
    { kind: 'angle-diagram', prompt: 'Find the missing angle.', answer: '35°', workspace: { kind: 'angle-diagram', totalDeg: 90, knownDeg: 55, unknown: 'part' } },
    { kind: 'clock', prompt: 'Read the clock.', answer: '3:42', workspace: { kind: 'clock', hour: 3, minute: 42 } },
    { kind: 'ruler', prompt: 'Measure to nearest quarter inch.', answer: '2 1/2 in', workspace: { kind: 'ruler', maxInches: 5, quarterInches: 10 } },
    { kind: 'line-plot', prompt: 'Read the line plot.', answer: '4', workspace: { kind: 'line-plot', labels: ['1', '1 1/2', '2'], counts: [2, 3, 1] } },
    { kind: 'beaker', prompt: 'Read the beaker.', answer: '450 mL', workspace: { kind: 'beaker', capacityMl: 1000, fillMl: 450, unit: 'mL' } },
    { kind: 'scale', prompt: 'Read the scale.', answer: '6 kg', workspace: { kind: 'scale', maxKg: 10, massKg: 6, unit: 'kg' } },
    { kind: 'volume-prism', prompt: 'Find volume.', answer: '24', workspace: { kind: 'volume-prism', variant: 'single', length: 4, width: 3, height: 2 } },
    { kind: 'conversion-table', prompt: 'Convert 3 ft to in.', answer: '36 in', workspace: { kind: 'conversion-table', fromUnit: 'ft', toUnit: 'in', factor: 12, rows: [{ from: '1', to: '12' }, { from: '3', to: '' }] } },
    { kind: 'multiples-strip', prompt: 'List multiples of 6.', answer: '6, 12, 18', workspace: { kind: 'multiples-strip', numbers: [6], length: 6 } },
    { kind: 'scaled-graph', prompt: 'Read the picture graph.', answer: '15', workspace: { kind: 'scaled-graph', graphType: 'picture', scale: 5, categories: [{ label: 'Lions', count: 3 }, { label: 'Bears', count: 2 }] } },
    { kind: 'ten-frame', prompt: 'Count the dots.', answer: '7', workspace: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true } },
    { kind: 'number-bond', prompt: '10 = 4 + ?', answer: '6', workspace: { kind: 'number-bond', whole: 10, partA: 4, partB: null, unknown: 'partB' } },
    { kind: 'base-ten-chart', prompt: 'Find the number.', answer: '243', workspace: { kind: 'base-ten-chart', hundreds: 2, tens: 4, ones: 3, hideTotal: true } },
    { kind: 'open-number-line', prompt: '24 + 13 = ?', answer: '37', workspace: { kind: 'open-number-line', min: 0, max: 50, start: 24, jumps: [10, 3], hideEnd: true } },
    { kind: 'coin-tray', prompt: 'Count the coins.', answer: '35¢', workspace: { kind: 'coin-tray', coins: ['quarter', 'dime'], hideTotal: true } },
    { kind: 'clock-face', prompt: 'What time is it?', answer: '4:30', workspace: { kind: 'clock-face', hour: 4, minute: 30, precision: 'half-hour', hideDigital: true } },
    { kind: 'ruler-measure', prompt: 'Measure the ribbon.', answer: '6 in', workspace: { kind: 'ruler-measure', unit: 'in', maxUnits: 12, objectUnits: 6, objectLabel: 'Ribbon', hideMeasurement: true } },
    { kind: 'k2-compare', prompt: 'Compare 6 and 9.', answer: '<', workspace: { kind: 'k2-compare', variant: 'number-line', valueA: 6, valueB: 9, labelA: '6', labelB: '9', hideComparison: true } },
    { kind: 'k2-shape-diagram', prompt: 'Where is the star?', answer: 'above', workspace: { kind: 'k2-shape-diagram', variant: 'position', subjectLabel: 'Star', anchorLabel: 'Box' } },
  ];

  return samples.map((s, idx) => ({
    surface: 'server-pdf',
    generator: `self-test:${s.kind}`,
    request: {
      title: `Self Test - ${s.kind}`,
      subtitle: 'Grade 3 · CCSS',
      directions: 'Show your work.',
      grade: 3,
      language: 'en',
      includeAnswerKey: true,
      problems: [
        {
          id: idx + 1,
          unitLabel: 'Unit 1',
          standard: '3.OA.A.1',
          prompt: s.prompt,
          expectedDisplay: s.answer,
          workStyle: 'box',
          workspace: s.workspace,
        },
      ],
    },
  }));
}

export function buildStressPdfAuditRequests(): PdfAuditInputItem[] {
  const stressItems: Array<{
    name: string;
    grade: 0 | 1 | 2 | 3 | 4 | 5;
    language?: 'en' | 'es';
    unitLabel: string;
    standard: string;
    prompt: string;
    answer: string;
    clueReason?: string;
    workspace: PdfWorkspaceSpec;
  }> = [
    {
      name: 'stress:box-division-6digit',
      grade: 5,
      unitLabel: 'Unit 4 · Multi-Digit Whole-Number Division',
      standard: '5.NBT.B.6',
      prompt: 'Divide 123,456 by 24 using the partial-quotients box division model.',
      answer: '5,144',
      workspace: { kind: 'box-division', dividend: 123456, divisor: 24, digits: 6 },
    },
    {
      name: 'stress:decimals-divide-long-hint',
      grade: 5,
      unitLabel: 'Unit 6 · Decimal Division',
      standard: '5.NBT.B.7',
      prompt: 'Divide 4.5678 by 0.12 by shifting both decimal points.',
      answer: '38.065',
      workspace: {
        kind: 'decimals-divide',
        dividendStr: '4.5678',
        divisor: 12,
        digits: 6,
        decimalAfterBoxIndex: 2,
        shiftHint: 'Multiply dividend and divisor by 100 so the divisor becomes a whole number: 456.78 ÷ 12',
      },
    },
    {
      name: 'stress:decimals-add-sub-8col',
      grade: 5,
      unitLabel: 'Unit 5 · Decimal Subtraction',
      standard: '5.NBT.B.7',
      prompt: 'Subtract 4,672.375 − 1,805.490 using place-value columns.',
      answer: '2,866.885',
      workspace: {
        kind: 'decimals-add-sub',
        op: 'sub',
        aStr: '4672.375',
        bStr: '1805.490',
        columns: ['Th', 'H', 'T', 'O', '.', 't', 'h', 'th'],
      },
    },
    {
      name: 'stress:area-model-3x3',
      grade: 5,
      unitLabel: 'Unit 4 · Multi-Digit Multiplication',
      standard: '5.NBT.B.5',
      prompt: 'Multiply 248 × 135 using an area model.',
      answer: '33,480',
      workspace: { kind: 'area-model', factorA: 248, factorB: 135 },
    },
    {
      name: 'stress:coordinate-plane-crowded',
      grade: 5,
      unitLabel: 'Unit 7 · Coordinate Plane',
      standard: '5.G.A.1',
      prompt: 'Plot and read vertices A, B, C, D, and P on the 20×20 coordinate grid.',
      answer: '(4, 5), (4, 6), (9, 9), (10, 9)',
      workspace: {
        kind: 'coordinate-plane',
        maxAxis: 20,
        connectPolygon: true,
        points: [
          { x: 4, y: 5, label: 'A' },
          { x: 4, y: 6, label: 'B' },
          { x: 9, y: 9, label: 'C' },
          { x: 10, y: 9, label: 'D' },
          { x: 20, y: 20, label: 'P' },
        ],
      },
    },
    {
      name: 'stress:number-line-dense-ticks',
      grade: 4,
      unitLabel: 'Unit 2 · Fraction Number Line',
      standard: '4.NF.A.1',
      prompt: 'Locate 7/12 and 11/12 on the number line partitioned into twelfths.',
      answer: '7/12, 11/12',
      workspace: {
        kind: 'number-line',
        min: 0,
        max: 1,
        stepDenom: 12,
        tickLabels: ['0', '1/12', '2/12', '3/12', '4/12', '5/12', '6/12', '7/12', '8/12', '9/12', '10/12', '11/12', '1'],
        highlightTicks: [7 / 12, 11 / 12],
      },
    },
    {
      name: 'stress:fraction-bars-24',
      grade: 4,
      unitLabel: 'Unit 2 · Equivalent Fractions',
      standard: '4.NF.A.1',
      prompt: 'Compare all 6 fraction strips.',
      answer: '12/24 = 1/2',
      workspace: {
        kind: 'fraction-bars',
        bars: [
          { total: 2, shaded: 1, label: '1/2' },
          { total: 4, shaded: 2, label: '2/4' },
          { total: 6, shaded: 3, label: '3/6' },
          { total: 12, shaded: 6, label: '6/12' },
          { total: 24, shaded: 12, label: '12/24' },
        ],
        showBlankStrip: true,
      },
    },
    {
      name: 'stress:tape-diagram-12',
      grade: 4,
      unitLabel: 'Unit 5 · Multiplicative Comparison',
      standard: '4.OA.A.2',
      prompt: 'Find 12 times 125.',
      answer: '1,500',
      workspace: { kind: 'tape-diagram', parts: 12, partLabel: '125', totalLabel: '1,500', multiplier: 12 },
    },
    {
      name: 'stress:hundredths-grid-3dec',
      grade: 5,
      unitLabel: 'Unit 5 · Compare Decimals',
      standard: '5.NBT.A.3',
      prompt: 'Compare 0.375 and 0.40.',
      answer: '<',
      workspace: { kind: 'hundredths-grid', shadedA: 38, shadedB: 40, labelA: '0.375', labelB: '0.40' },
    },
    {
      name: 'stress:place-value-table-9col',
      grade: 4,
      unitLabel: 'Unit 4 · Place Value',
      standard: '4.NBT.A.2',
      prompt: 'Write 456,789.32 in the place-value chart.',
      answer: '456,789.32',
      workspace: {
        kind: 'place-value-table',
        columns: ['HTh', 'TTh', 'Th', 'H', 'T', 'O', '.', 't', 'h'],
        seedRows: [['4', '5', '6', '7', '8', '9', '.', '3', '2']],
      },
    },
    {
      name: 'stress:unit-grid-20x14',
      grade: 3,
      unitLabel: 'Unit 2 · Composite Area',
      standard: '3.MD.C.7',
      prompt: 'Find the area of the L-shaped composite figure.',
      answer: '250 sq units',
      workspace: { kind: 'unit-grid', cols: 20, rows: 14, cutoutW: 6, cutoutH: 5 },
    },
    {
      name: 'stress:shape-diagram-octagon',
      grade: 3,
      unitLabel: 'Unit 7 · Perimeter',
      standard: '3.MD.D.8',
      prompt: 'Find the missing side length of the octagon with perimeter 950.',
      answer: '110',
      workspace: {
        kind: 'shape-diagram',
        shapeType: 'missing-side',
        sides: [125, 140, 125, 140, 95, 95, 110, 120],
        missingIndex: 6,
        knownPerimeter: 950,
        shapeLabel: 'Octagon',
      },
    },
    {
      name: 'stress:protractor-135',
      grade: 4,
      unitLabel: 'Unit 7 · Angle Measurement',
      standard: '4.MD.C.6',
      prompt: 'Measure the obtuse angle on the protractor.',
      answer: '135°',
      workspace: { kind: 'protractor', angleDeg: 135, showRay: true },
    },
    {
      name: 'stress:angle-diagram-narrow',
      grade: 4,
      unitLabel: 'Unit 7 · Additive Angles',
      standard: '4.MD.C.7',
      prompt: 'Find the missing angle part.',
      answer: '15°',
      workspace: { kind: 'angle-diagram', totalDeg: 25, knownDeg: 10, unknown: 'part' },
    },
    {
      name: 'stress:line-plot-12',
      grade: 3,
      unitLabel: 'Unit 6 · Line Plot',
      standard: '3.MD.B.4',
      prompt: 'How many measurements are 2 1/2 inches or longer?',
      answer: '14',
      workspace: {
        kind: 'line-plot',
        labels: ['1', '1 1/4', '1 1/2', '1 3/4', '2', '2 1/4', '2 1/2', '2 3/4', '3', '3 1/4', '3 1/2', '3 3/4'],
        counts: [1, 2, 4, 3, 8, 2, 5, 3, 4, 1, 1, 0],
      },
    },
    {
      name: 'stress:beaker-dual-10000',
      grade: 3,
      unitLabel: 'Unit 6 · Liquid Volume',
      standard: '3.MD.A.2',
      prompt: 'Find the difference between Beaker A and Beaker B.',
      answer: '4,000 mL',
      workspace: { kind: 'beaker', capacityMl: 10000, fillMl: 4500, secondFillMl: 8500, unit: 'mL', hideLabel: true },
    },
    {
      name: 'stress:scale-dual-1000',
      grade: 3,
      unitLabel: 'Unit 6 · Mass in Grams',
      standard: '3.MD.A.2',
      prompt: 'Find the combined mass of Scale A and Scale B in grams.',
      answer: '950 g',
      workspace: { kind: 'scale', maxKg: 1000, massKg: 350, secondMassKg: 600, unit: 'g', hideLabel: true },
    },
    {
      name: 'stress:volume-prism-composite',
      grade: 5,
      unitLabel: 'Unit 1 · Composite Volume',
      standard: '5.MD.C.5',
      prompt: 'Find the total volume of Prism A and Prism B.',
      answer: '1,392 cubic units',
      workspace: { kind: 'volume-prism', variant: 'composite', length: 12, width: 8, height: 10, l2: 9, w2: 8, h2: 6 },
    },
    {
      name: 'stress:conversion-table-6rows',
      grade: 4,
      unitLabel: 'Unit 5 · Metric Conversion',
      standard: '4.MD.A.1',
      prompt: 'Complete the kilometers to meters conversion table.',
      answer: '12,000 m',
      workspace: {
        kind: 'conversion-table',
        fromUnit: 'kilometers',
        toUnit: 'meters',
        factor: 1000,
        rows: [
          { from: '1', to: '1,000' },
          { from: '3', to: '3,000' },
          { from: '5', to: '5,000' },
          { from: '8', to: '8,000' },
          { from: '10', to: '10,000' },
          { from: '12', to: '' },
        ],
      },
    },
    {
      name: 'stress:multiples-strip-4rows',
      grade: 4,
      unitLabel: 'Unit 1 · Multiples',
      standard: '4.OA.B.4',
      prompt: 'List the first 10 multiples of 12, 25, 100, and 1000.',
      answer: '100, 200',
      workspace: { kind: 'multiples-strip', numbers: [12, 25, 100, 1000], length: 10 },
    },
    {
      name: 'stress:scaled-graph-8cats',
      grade: 3,
      unitLabel: 'Unit 1 · Scaled Bar Graph',
      standard: '3.MD.B.3',
      prompt: 'How many more votes did Science Museum receive than Botanical Garden?',
      answer: '20',
      workspace: {
        kind: 'scaled-graph',
        graphType: 'bar',
        scale: 10,
        categories: [
          { label: 'Science Museum', count: 8 },
          { label: 'Botanical Garden', count: 6 },
          { label: 'City Aquarium', count: 5 },
          { label: 'Art Studio', count: 4 },
          { label: 'Planetarium', count: 7 },
          { label: 'Wildlife Park', count: 9 },
          { label: 'History Hall', count: 3 },
          { label: 'Music Room', count: 5 },
        ],
      },
    },
    {
      name: 'stress:ruler-measure-30cm',
      grade: 2,
      unitLabel: 'Unit 3 · Measuring in Centimeters',
      standard: '2.MD.A.1',
      prompt: 'Measure the paperclip from 5 cm to 6 cm.',
      answer: '1 cm',
      workspace: {
        kind: 'ruler-measure',
        unit: 'cm',
        maxUnits: 30,
        startUnit: 5,
        objectUnits: 1,
        objectLabel: 'Paperclip',
        hideMeasurement: true,
      },
    },
    {
      name: 'stress:k2-compare-close-nl',
      grade: 1,
      unitLabel: 'Unit 4 · Compare Two-Digit Numbers',
      standard: '1.NBT.B.3',
      prompt: 'Compare 18 and 19 on the number line.',
      answer: '<',
      workspace: {
        kind: 'k2-compare',
        variant: 'number-line',
        valueA: 18,
        valueB: 19,
        labelA: 'Runner A (18)',
        labelB: 'Runner B (19)',
        hideComparison: true,
      },
    },
    {
      name: 'stress:k2-compare-5items',
      grade: 1,
      unitLabel: 'Unit 6 · Order Lengths',
      standard: '1.MD.A.1',
      prompt: 'Order the 5 classroom objects from shortest to longest.',
      answer: 'Eraser, Crayon, Marker, Pencil, Ruler',
      workspace: {
        kind: 'k2-compare',
        variant: 'length-order',
        items: [
          { label: 'Colored Pencil', units: 12 },
          { label: 'Red Crayon', units: 7 },
          { label: 'Green Marker', units: 10 },
          { label: 'Pink Eraser', units: 4 },
          { label: 'Wooden Ruler', units: 15 },
        ],
        unitLabel: 'cubes',
        hideComparison: true,
      },
    },
    {
      name: 'stress:coordinate-plane-origin-adjacent',
      grade: 5,
      unitLabel: 'Unit 7 · Origin & Adjacent Coordinates',
      standard: '5.G.A.1',
      prompt: 'Plot A(0,0) and B(1,0) on the coordinate plane.',
      answer: '(0, 0), (1, 0)',
      workspace: {
        kind: 'coordinate-plane',
        maxAxis: 10,
        points: [
          { x: 0, y: 0, label: 'A(0,0)' },
          { x: 1, y: 0, label: 'B(1,0)' },
        ],
      },
    },
    {
      name: 'stress:open-number-line-tight-positive',
      grade: 2,
      unitLabel: 'Unit 7 · Open Number Line Multi-Jump',
      standard: '2.NBT.B.7',
      prompt: 'Add 345 + 235 using place-value jumps on the open number line.',
      answer: '580',
      workspace: {
        kind: 'open-number-line',
        min: 100,
        max: 1000,
        start: 345,
        jumps: [200, 30, 4, 1],
        hideEnd: true,
      },
    },
    {
      name: 'stress:open-number-line-g1-120',
      grade: 1,
      unitLabel: 'Unit 4 · 120-Chart Jump by 1',
      standard: '1.NBT.A.1',
      prompt: 'Find 1 more than 63.',
      answer: '64',
      workspace: {
        kind: 'open-number-line',
        min: 0,
        max: 120,
        start: 63,
        jumps: [1],
        hideEnd: true,
      },
    },
    {
      name: 'stress:open-number-line-g2-skip-fives',
      grade: 2,
      unitLabel: 'Unit 5 · Skip Count by 5s on 0..1000',
      standard: '2.NBT.A.2',
      prompt: 'Skip count forward by 5s three times starting at 160.',
      answer: '175',
      workspace: {
        kind: 'open-number-line',
        min: 0,
        max: 1000,
        start: 160,
        jumps: [5, 5, 5],
        hideEnd: true,
      },
    },
    {
      name: 'stress:open-number-line-g2-sub-tens',
      grade: 2,
      unitLabel: 'Unit 5 · Subtract Tens on 0..1000',
      standard: '2.NBT.B.8',
      prompt: 'Count back by 10s twice from 906.',
      answer: '886',
      workspace: {
        kind: 'open-number-line',
        min: 0,
        max: 1000,
        start: 906,
        jumps: [-10, -10],
        hideEnd: true,
      },
    },
    ...(
      [
        'Rombo',
        'Trapecio',
        'Cuadrado',
        'Triángulo rectángulo',
        'Triángulo isósceles',
        'Hexágono regular',
      ] as const
    ).map((shapeLabel) => ({
      name: `stress:es-shape-diagram-${shapeLabel.toLowerCase().replace(/\s+/g, '-')}`,
      grade: 4 as const,
      language: 'es' as const,
      unitLabel: 'Unidad 7 · Clasificación de figuras',
      standard: '4.G.A.2',
      prompt: `Analiza la figura (${shapeLabel}) y describe sus lados y ángulos.`,
      answer: shapeLabel,
      workspace: {
        kind: 'shape-diagram' as const,
        shapeType: 'polygon' as const,
        shapeLabel,
      },
    })),
    ...(
      [
        { targetName: 'Hexágono', pieceName: 'triángulos' },
        { targetName: 'Triángulo', pieceName: 'triángulos' },
        { targetName: 'Cuadrado', pieceName: 'triángulos rectángulos' },
        { targetName: 'Círculo', pieceName: 'semicírculos' },
      ] as const
    ).map((cfg) => ({
      name: `stress:es-k2-shape-diagram-${cfg.targetName.toLowerCase()}`,
      grade: 1 as const,
      language: 'es' as const,
      unitLabel: 'Unidad 7 · Composición de figuras',
      standard: '1.G.A.2',
      prompt: `Arma un ${cfg.targetName.toLowerCase()} usando ${cfg.pieceName}.`,
      answer: '2',
      workspace: {
        kind: 'k2-shape-diagram' as const,
        variant: 'shape-puzzle' as const,
        targetName: cfg.targetName,
        pieceName: cfg.pieceName,
      },
    })),
  ];

  const out: PdfAuditInputItem[] = stressItems.map((s, idx) => ({
    surface: 'server-pdf',
    generator: s.name,
    request: {
      title: `Stress Test - ${s.name}`,
      subtitle: `Grade ${s.grade === 0 ? 'K' : s.grade} · ${s.standard}`,
      directions: 'Show your work cleanly in each workspace.',
      grade: s.grade,
      language: s.language ?? 'en',
      includeAnswerKey: true,
      problems: [
        {
          id: idx + 1,
          unitLabel: s.unitLabel,
          standard: s.standard,
          prompt: s.prompt,
          expectedDisplay: s.answer,
          clueReason:
            s.clueReason ??
            'Use place-value structure and show every intermediate step cleanly inside the workspace.',
          workStyle: 'box',
          workspace: s.workspace,
        },
      ],
    },
  }));

  // 6-problem and 8-problem Spanish stress worksheets with long vocab, long badge strip, and long answer-key badges
  for (const count of [6, 8]) {
    const probs = stressItems.slice(0, count).map((s, idx) => ({
      id: idx + 1,
      unitLabel: s.unitLabel,
      standard: s.standard,
      prompt: `Problema ${idx + 1}: ${s.prompt} Explica cada paso usando valor posicional y unidades claras en español.`,
      choices: idx % 2 === 0 ? ['Opción A (125)', 'Opción B (250)', 'Opción C (375)', 'Opción D (500)'] : undefined,
      expectedDisplay: s.answer,
      clueReason:
        'Descompón los números según su valor posicional, verifica cada paso intermedio y comprueba que la unidad final coincida con la pregunta.',
      workStyle: 'box' as const,
      workspace: s.workspace,
    }));

    out.push({
      surface: 'server-pdf',
      generator: `stress:es-${count}-problems`,
      request: {
        title: `Práctica Completa de Matemáticas (${count} Problemas en Español)`,
        subtitle: 'Grado 5 · Repaso Integral con Vocabulario Extendido',
        directions:
          'Lee cada problema con mucha atención. Muestra todo tu procedimiento en el espacio de trabajo y escribe tu respuesta final con las unidades correctas. Revisa cada cálculo antes de entregar tu hoja.',
        grade: 5,
        themeLabel: 'Makerspace Engineering',
        readingLevelLabel: 'ELL Friendly Support',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          {
            term: 'Fracción equivalente con denominador común',
            definition:
              'Fracciones diferentes que representan exactamente la misma parte de un entero porque multiplicamos numerador y denominador por el mismo número.',
          },
          {
            term: 'Cociente parcial en división',
            definition:
              'Estrategia para dividir números grandes repartiendo por valor posicional en grupos fáciles y sumando todos los resultados parciales.',
          },
          {
            term: 'Plano cartesiano (Primer cuadrante)',
            definition:
              'Cuadrícula formada por un eje horizontal (x) y un eje vertical (y) que se cruzan en el origen (0, 0) para ubicar pares ordenados.',
          },
          {
            term: 'Valor posicional decimal',
            definition:
              'El valor de cada dígito según su posición respecto al punto decimal: unidades, décimas, centésimas y milésimas.',
          },
        ],
        problems: probs,
      },
    });
  }

  return out;
}

async function readStdinUtf8(firstChunkTimeoutMs = 250): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let gotData = false;
    let settled = false;

    const finish = (text: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      process.stdin.off('data', onData);
      process.stdin.off('end', onEnd);
      process.stdin.off('error', onError);
      resolve(text);
    };

    const onData = (chunk: Buffer | string) => {
      gotData = true;
      clearTimeout(timer);
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
    };

    const onEnd = () => {
      finish(Buffer.concat(chunks).toString('utf8'));
    };

    const onError = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    };

    const timer = setTimeout(() => {
      if (!gotData) {
        process.stdin.pause();
        finish('');
      }
    }, firstChunkTimeoutMs);

    process.stdin.on('data', onData);
    process.stdin.on('end', onEnd);
    process.stdin.on('error', onError);
    process.stdin.resume();
  });
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  let requests: PdfAuditInputItem[];
  if (process.argv.includes('--stress')) {
    requests = [...buildAll32KindsSelfTestRequests(), ...buildStressPdfAuditRequests()];
  } else if (process.argv.includes('--self-test') || process.stdin.isTTY) {
    requests = buildAll32KindsSelfTestRequests();
  } else {
    const raw = await readStdinUtf8();
    if (!raw.trim()) {
      requests = buildAll32KindsSelfTestRequests();
    } else {
      const parsed = JSON.parse(raw) as { requests?: PdfAuditInputItem[] };
      requests = parsed.requests ?? [];
    }
  }
  const result = await auditPdfRequests(requests);
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
