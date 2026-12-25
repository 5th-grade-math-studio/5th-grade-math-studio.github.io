import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PdfWorksheetRequestSchema, type PdfWorksheetRequest, type PdfWorkspaceSpec } from '../src/schemas.js';
import { generateWorksheetPdf } from '../src/services/pdfGenerator.js';
import { sanitizeWorkspaceText } from '../src/services/pdfWorkspaces.js';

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

export interface PdfPageInfo {
  text: string;
  outOfBoundsCount: number;
  sampleOutOfBounds?: string;
}

function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function extractPdfPagesInfo(buffer: Buffer): PdfPageInfo[] {
  const raw = buffer.toString('latin1');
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
    const pageParts: string[] = [];
    const tjMatches = decodedStream.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
    for (const tj of tjMatches) {
      let line = '';
      for (const hexMatch of tj[1].matchAll(/<([0-9a-fA-F]+)>/g)) {
        line += Buffer.from(hexMatch[1], 'hex').toString('latin1');
      }
      if (line) pageParts.push(line);
    }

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

    if (pageParts.length > 0) {
      pages.push({
        text: pageParts.join('\n'),
        outOfBoundsCount,
        ...(sampleOutOfBounds ? { sampleOutOfBounds } : {}),
      });
    }
  }
  return pages;
}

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
    const buffer = await generateWorksheetPdf(spec);
    const pagesInfo = extractPdfPagesInfo(buffer);
    const pages = pagesInfo.map((p) => p.text);
    const answerKeyStartIdx = pages.findIndex((p) =>
      p.split('\n').some((line) => line.startsWith('Teacher Answer Key - '))
    );
    const studentPages = answerKeyStartIdx >= 0 ? pages.slice(0, answerKeyStartIdx) : pages;
    const studentText = studentPages.join('\n');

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

    if (spec.vocab && spec.vocab.length > 0 && !studentText.includes('MATH WORDS TO KNOW')) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'major',
          'MATH WORDS TO KNOW vocab box on student page',
          'Missing MATH WORDS TO KNOW',
          'PDF omitted MATH WORDS TO KNOW box when vocab was supplied.',
          ['server/src/services/pdfGenerator.ts']
        )
      );
    }

    if (spec.language === 'es' && !studentText.includes('Language: Spanish')) {
      findings.push(
        makePdfFinding(
          item,
          spec.problems[0],
          'pdf-parity-mismatch',
          'major',
          'Spanish language badge on student page',
          'Missing Spanish badge',
          'PDF omitted Language: Spanish badge when language="es".',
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
            const san = sanitizeWorkspaceText(col);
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
          assertStudentContains('Base', 'tape Base label', 'major');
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
            const san = sanitizeWorkspaceText(col);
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
          const expectedMax = `Max: ${ws.capacityMl} ${ws.unit ?? 'mL'}`;
          assertStudentContains(expectedMax, expectedMax, 'major');
          if (ws.secondFillMl !== undefined) {
            assertStudentContains('A', 'Beaker A', 'major');
            assertStudentContains('B', 'Beaker B', 'major');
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
            assertStudentContains(`Dimensions: ${l} x ${wi} x ${hi}`, 'prism dims', 'major');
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
            assertStudentContains(`Multiples of ${num}:`, `Multiples of ${num}:`, 'major');
          }
          break;
        }
        case 'scaled-graph': {
          const keyText =
            ws.graphType === 'picture' ? `Key: 1 circle = ${ws.scale}` : `Scale: 1 step = ${ws.scale}`;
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
          assertStudentContains('Tens', 'Tens column', 'major');
          assertStudentContains('Ones', 'Ones column', 'major');
          if ((ws.hundreds ?? 0) > 0) {
            assertStudentContains('Hundreds', 'Hundreds column', 'major');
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
              ws.labelA ?? (ws.variant === 'ten-frames' ? 'Group A' : 'Item A')
            );
            const lblB = sanitizeWorkspaceText(
              ws.labelB ?? (ws.variant === 'ten-frames' ? 'Group B' : 'Item B')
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
  if (process.argv.includes('--self-test') || process.stdin.isTTY) {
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
