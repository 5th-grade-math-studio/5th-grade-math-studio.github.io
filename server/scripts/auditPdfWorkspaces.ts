import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PdfWorksheetRequestSchema, type PdfWorksheetRequest } from '../src/schemas.js';
import { generateWorksheetPdf } from '../src/services/pdfGenerator.js';
import { sanitizeWorkspaceText } from '../src/services/pdfWorkspaces.js';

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
  findings: PdfAuditFinding[];
}

function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function extractPdfPagesText(buffer: Buffer): string[] {
  const raw = buffer.toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const pages: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const compressed = Buffer.from(match[1], 'latin1');
    let decodedStream: string;
    try {
      decodedStream = inflateSync(compressed).toString('latin1');
    } catch {
      decodedStream = match[1];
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
    if (pageParts.length > 0) {
      pages.push(pageParts.join('\n'));
    }
  }
  return pages;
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

export async function auditPdfRequests(requests: PdfAuditInputItem[]): Promise<PdfAuditOutput> {
  const findings: PdfAuditFinding[] = [];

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
    const pages = extractPdfPagesText(buffer);
    const answerKeyStartIdx = pages.findIndex((p) =>
      p.split('\n').some((line) => line.startsWith('Teacher Answer Key - '))
    );
    const studentPages = answerKeyStartIdx >= 0 ? pages.slice(0, answerKeyStartIdx) : pages;
    const studentText = studentPages.join('\n');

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

      // 3. Page-1 non-spoiler / answer-leak checks
      if (ws.kind === 'ten-frame') {
        const tot = ws.filledA + (ws.filledB ?? 0);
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
      }

      if (ws.kind === 'coin-tray' && ws.hideTotal !== false) {
        if (!studentText.includes('Total: ?')) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'answer-leak',
              'critical',
              'Total: ?¢ badge on student PDF page',
              'Missing Total: ?¢ placeholder',
              'PDF coin-tray omitted Total: ?¢ placeholder.',
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      }

      if (ws.kind === 'clock-face' && ws.hideDigital !== false) {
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
              '?:?? digital readout placeholder',
              leakedTime,
              `PDF clock-face leaked digital time ${leakedTime} on the student page.`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      }

      if (ws.kind === 'angle-diagram' && ws.unknown === 'total') {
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
      }

      if (ws.kind === 'k2-compare') {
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
      }

      if (ws.kind === 'k2-shape-diagram') {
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
      }

      // 4. drawWorkspaceArea rendered text/value consistency
      if (ws.kind === 'box-division') {
        if (!studentText.includes(String(ws.divisor))) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'pdf-parity-mismatch',
              'critical',
              `Box division divisor ${ws.divisor}`,
              'Missing divisor in PDF text',
              `PDF box-division did not render divisor ${ws.divisor}.`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      } else if (ws.kind === 'decimals-divide') {
        if (!studentText.includes(String(ws.divisor))) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'pdf-parity-mismatch',
              'critical',
              `Decimals divide divisor ${ws.divisor}`,
              'Missing divisor in PDF text',
              `PDF decimals-divide did not render divisor ${ws.divisor}.`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      } else if (ws.kind === 'beaker') {
        const expectedMax = `Max: ${ws.capacityMl} ${ws.unit ?? 'mL'}`;
        if (!studentText.includes(expectedMax)) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'pdf-parity-mismatch',
              'major',
              expectedMax,
              'Missing capacity/unit label in PDF beaker',
              `PDF beaker did not render "${expectedMax}".`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      } else if (ws.kind === 'shape-diagram' && ws.shapeLabel) {
        const sanitized = sanitizeWorkspaceText(ws.shapeLabel);
        if (sanitized && !studentText.includes(sanitized)) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'pdf-parity-mismatch',
              'major',
              `Shape label "${sanitized}"`,
              'Missing shape label in PDF',
              `PDF shape-diagram did not render label "${sanitized}".`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      } else if (ws.kind === 'hundredths-grid') {
        if (ws.labelA) {
          const sanA = sanitizeWorkspaceText(ws.labelA);
          if (sanA && !studentText.includes(sanA)) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'pdf-parity-mismatch',
                'major',
                `Hundredths grid labelA "${sanA}"`,
                'Missing labelA in PDF hundredths-grid',
                `PDF hundredths-grid did not render labelA "${sanA}".`,
                ['server/src/services/pdfWorkspaces.ts']
              )
            );
          }
        }
        if (ws.labelB) {
          const sanB = sanitizeWorkspaceText(ws.labelB);
          if (sanB && !studentText.includes(sanB)) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'pdf-parity-mismatch',
                'major',
                `Hundredths grid labelB "${sanB}"`,
                'Missing labelB in PDF hundredths-grid',
                `PDF hundredths-grid did not render labelB "${sanB}".`,
                ['server/src/services/pdfWorkspaces.ts']
              )
            );
          }
        }
      } else if (ws.kind === 'ruler-measure') {
        const maxUnits = Math.max(1, Math.min(30, Math.round(ws.maxUnits)));
        const startUnit = Math.max(0, Math.round(ws.startUnit ?? 0));
        const objUnits = Math.max(0, Math.round(ws.objectUnits ?? 0));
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
          } else if (!studentText.includes(expectedBar)) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'pdf-parity-mismatch',
                'major',
                `Ruler bar label "${expectedBar}"`,
                'Missing ruler bar label in PDF',
                `PDF ruler-measure did not render "${expectedBar}".`,
                ['server/src/services/pdfWorkspaces.ts']
              )
            );
          }
        }
      } else if (ws.kind === 'k2-compare') {
        if (ws.variant === 'ten-frames' || ws.variant === 'weight-capacity') {
          const lblA = sanitizeWorkspaceText(
            ws.labelA ?? (ws.variant === 'ten-frames' ? 'Group A' : 'Item A')
          );
          const lblB = sanitizeWorkspaceText(
            ws.labelB ?? (ws.variant === 'ten-frames' ? 'Group B' : 'Item B')
          );
          if (!studentText.includes(lblA) || !studentText.includes(lblB)) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'pdf-parity-mismatch',
                'major',
                `k2-compare labels "${lblA}" and "${lblB}"`,
                'Missing k2-compare labels in PDF',
                `PDF k2-compare(${ws.variant}) did not render both "${lblA}" and "${lblB}".`,
                ['server/src/services/pdfWorkspaces.ts']
              )
            );
          }
        } else if (ws.variant === 'balance-eq') {
          const lhs = sanitizeWorkspaceText(
            ws.labelA ?? (ws.valueA !== undefined ? String(ws.valueA) : '?')
          );
          const rhs = sanitizeWorkspaceText(
            ws.labelB ?? (ws.valueB !== undefined ? String(ws.valueB) : '?')
          );
          if (!studentText.includes(lhs) || !studentText.includes(rhs)) {
            findings.push(
              makePdfFinding(
                item,
                prob,
                'pdf-parity-mismatch',
                'major',
                `Balance equation pans "${lhs}" and "${rhs}"`,
                'Missing balance-eq expressions in PDF',
                `PDF k2-compare(balance-eq) did not render "${lhs}" and "${rhs}".`,
                ['server/src/services/pdfWorkspaces.ts']
              )
            );
          }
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
            if (san && !studentText.includes(san)) {
              findings.push(
                makePdfFinding(
                  item,
                  prob,
                  'pdf-parity-mismatch',
                  'major',
                  `Length-order item "${san}"`,
                  'Missing length-order label in PDF',
                  `PDF k2-compare(length-order) did not render item "${san}".`,
                  ['server/src/services/pdfWorkspaces.ts']
                )
              );
              break;
            }
          }
        }
      } else if (ws.kind === 'k2-shape-diagram' && ws.variant === 'position') {
        const subj = sanitizeWorkspaceText(ws.subjectLabel ?? 'Object A');
        const anch = sanitizeWorkspaceText(ws.anchorLabel ?? 'Object B');
        if (!studentText.includes(subj) || !studentText.includes(anch)) {
          findings.push(
            makePdfFinding(
              item,
              prob,
              'pdf-parity-mismatch',
              'major',
              `Position labels "${subj}" and "${anch}"`,
              'Missing position labels in PDF',
              `PDF k2-shape-diagram(position) did not render "${subj}" and "${anch}".`,
              ['server/src/services/pdfWorkspaces.ts']
            )
          );
        }
      } else if (ws.kind === 'number-line') {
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
        }
      }
    }
  }

  return {
    checkedRequests: requests.length,
    findings,
  };
}

async function readStdinUtf8(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const raw = await readStdinUtf8();
  const parsed = JSON.parse(raw) as { requests: PdfAuditInputItem[] };
  const result = await auditPdfRequests(parsed.requests ?? []);
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
