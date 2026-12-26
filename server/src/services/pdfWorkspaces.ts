import type { PdfWorkspaceSpec } from '../schemas.js';
import { getPdfLabels, type PdfLanguage, type PdfUiLabels } from './pdfLabels.js';

const WS_COLORS = {
  ink: '#1E293B',
  muted: '#475569',
  soft: '#64748B',
  border: '#CBD5E1',
  darkBorder: '#334155',
  gridLine: '#CBD5E1',
  gridLight: '#E2E8F0',
  white: '#FFFFFF',
  sand: '#F5F1EA',
  slateBg: '#EEF2F6',
  amberBg: '#FEF3C7',
  amberStroke: '#D97706',
  amberText: '#92400E',
  indigoBg: '#E0E7FF',
  indigoStroke: '#4F46E5',
  indigoText: '#3730A3',
  emeraldBg: '#D1FAE5',
  emeraldStroke: '#10B981',
  emeraldText: '#065F46',
  roseText: '#9F1239',
  roseBg: '#FFE4E6',
  roseStroke: '#E11D48',
};

export function sanitizeWorkspaceText(text: string): string {
  return text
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
    .replaceAll('○', '(__)')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

export function getWorkspaceHeight(workspace: PdfWorkspaceSpec): number {
  switch (workspace.kind) {
    case 'coordinate-plane':
      return 134;
    case 'volume-prism':
      return 116;
    case 'ten-frame':
      return workspace.frameSize === 20 ? 110 : 88;
    case 'protractor':
    case 'clock':
    case 'clock-face':
    case 'beaker':
    case 'scale':
    case 'hundredths-grid':
    case 'unit-grid':
    case 'shape-diagram':
    case 'area-model':
    case 'scaled-graph':
    case 'conversion-table':
      return 110;
    case 'base-ten-chart':
    case 'k2-shape-diagram':
      return 106;
    case 'angle-diagram':
    case 'decimals-add-sub':
    case 'line-plot':
    case 'number-bond':
    case 'k2-compare':
      return 104;
    case 'box-division':
    case 'decimals-divide':
    case 'fraction-bars':
      return 98;
    case 'open-number-line':
    case 'coin-tray':
      return 94;
    case 'tape-diagram':
    case 'number-line':
    case 'ruler':
    case 'ruler-measure':
    case 'place-value-table':
    case 'multiples-strip':
      return 90;
  }
}

function drawAnswerLine(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  compact = false,
  labels: PdfUiLabels = getPdfLabels('en')
): void {
  doc.save();
  doc
    .font('Helvetica-Bold')
    .fontSize(compact ? 7.5 : 8)
    .fillColor(WS_COLORS.muted)
    .text(compact ? labels.answerLineCompact : labels.answerLineWide, x, y, {
      width,
      align: 'right',
      lineBreak: false,
    });
  doc.restore();
}

function drawHatchLinesInClip(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeColor: string,
  spacing = 4.5,
  reverse = false
): void {
  doc.lineWidth(0.55).strokeColor(strokeColor);
  const span = h + w;
  for (let d = -h; d <= span; d += spacing) {
    if (reverse) {
      doc.moveTo(x + d, y + h).lineTo(x + d + h, y).stroke();
    } else {
      doc.moveTo(x + d, y).lineTo(x + d + h, y + h).stroke();
    }
  }
}

function fillHatchedRect(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  fillColor: string,
  strokeColor: string,
  hatchColor: string,
  reverse = false
): void {
  doc.rect(x, y, w, h).fill(fillColor);
  if (w > 2 && h > 2) {
    doc.save();
    doc.rect(x, y, w, h).clip();
    drawHatchLinesInClip(doc, x, y, w, h, hatchColor, 4.5, reverse);
    doc.restore();
  }
  doc.rect(x, y, w, h).lineWidth(0.9).strokeColor(strokeColor).stroke();
}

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

function localizePlaceCol(col: string, lang: PdfLanguage): string {
  if (lang !== 'es') return col;
  return PLACE_COL_ES_MAP[col] ?? col;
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

function drawBoxDivision(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'box-division' }>,
  labels: PdfUiLabels
): void {
  const digitsCount = Math.max(1, Math.min(8, spec.digits));
  const rawStr = String(Math.max(0, Math.round(spec.dividend))).padStart(digitsCount, '0').slice(-digitsCount);
  const placeNames = labels.boxDivPlaceLabels;

  const divW = Math.min(36, Math.max(24, Math.floor(w * 0.13)));
  const gap = w < 280 ? 3.5 : 5;
  const areaX = x + divW + 8;
  const areaW = Math.min(w - divW - 14, digitsCount * 72);
  const boxW = (areaW - (digitsCount - 1) * gap) / digitsCount;

  const topLabelH = 10;
  const capH = Math.min(14, Math.max(9, Math.floor((h - topLabelH - 2) * 0.24)));
  const mainY = y + topLabelH + capH;
  const mainH = Math.max(20, h - topLabelH - capH - 2);

  // Divisor badge
  const divY = mainY;
  doc.roundedRect(x + 2, divY, divW, Math.min(20, mainH), 4).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
  doc
    .font('Helvetica-Bold')
    .fontSize(divW < 30 ? 8 : 9)
    .fillColor(WS_COLORS.amberText)
    .text(sanitizeWorkspaceText(String(spec.divisor)), x + 2, divY + (Math.min(20, mainH) - 8) / 2, {
      width: divW,
      align: 'center',
      lineBreak: false,
    });

  for (let i = 0; i < digitsCount; i++) {
    const bx = areaX + i * (boxW + gap);
    const fromRight = digitsCount - 1 - i;
    const pLabel = placeNames[placeNames.length - 1 - fromRight] ?? '';

    if (pLabel) {
      doc
        .font('Helvetica-Bold')
        .fontSize(boxW < 24 ? 6.2 : 7)
        .fillColor(WS_COLORS.soft)
        .text(pLabel, bx, y + 1, { width: boxW, align: 'center', lineBreak: false });
    }

    // Top quotient cap
    doc.rect(bx, y + topLabelH, boxW, capH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.border);
    // Main division box
    doc.rect(bx, mainY, boxW, mainH).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);

    // Digit at top-right of main box
    doc
      .font('Helvetica-Bold')
      .fontSize(boxW < 24 ? 8.5 : 9.5)
      .fillColor(WS_COLORS.ink)
      .text(rawStr[i] ?? '0', bx + 3, mainY + 2.5, {
        width: Math.max(8, boxW - 6),
        align: 'right',
        lineBreak: false,
      });

    // Dashed subtraction line
    const subY = mainY + mainH * 0.56;
    doc.save();
    doc.dash(2, { space: 2 }).moveTo(bx + 3, subY).lineTo(bx + boxW - 3, subY).lineWidth(0.6).strokeColor(WS_COLORS.soft).stroke();
    doc.undash();
    doc.restore();

    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(WS_COLORS.soft)
      .text('-', bx + 3, subY - 8.5, { width: 8, lineBreak: false });

    if (i < digitsCount - 1 && boxW >= 18) {
      doc
        .font('Helvetica')
        .fontSize(boxW < 24 ? 6 : 7)
        .fillColor(WS_COLORS.soft)
        .text('->', bx + boxW - 12, mainY + mainH - 9, { width: 10, align: 'right', lineBreak: false });
    }
  }
}

function drawDecimalsDivide(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'decimals-divide' }>
): void {
  let topOffset = 0;
  if (spec.shiftHint) {
    const hintText = sanitizeWorkspaceText(spec.shiftHint);
    let hintSize = w < 280 ? 6.8 : 7.5;
    doc.font('Helvetica').fontSize(hintSize);
    while (hintSize > 5.4 && doc.widthOfString(hintText) > w - 8) {
      hintSize -= 0.4;
      doc.fontSize(hintSize);
    }
    const hintH = doc.heightOfString(hintText, { width: w - 8 });
    doc
      .fillColor(WS_COLORS.muted)
      .text(hintText, x + 4, y, { width: w - 8 });
    topOffset = Math.max(10, Math.ceil(hintH) + 2);
  }

  const cleanRaw = spec.dividendStr.trim().replace(/,/g, '');
  const [rawInt = '0', rawFrac = ''] = cleanRaw.split('.');
  const intDigits = rawInt.replace(/[^0-9]/g, '') || '0';
  const fracDigits = rawFrac.replace(/[^0-9]/g, '');
  const digitsCount = Math.max(1, Math.min(8, spec.digits));
  const decIdx =
    spec.decimalAfterBoxIndex !== undefined
      ? spec.decimalAfterBoxIndex
      : cleanRaw.includes('.')
        ? Math.max(0, intDigits.length - 1)
        : undefined;

  let boxDigits: string[];
  if (decIdx !== undefined) {
    const beforeCount = Math.max(1, Math.min(digitsCount, decIdx + 1));
    const afterCount = Math.max(0, digitsCount - beforeCount);
    if (intDigits === '0' && beforeCount > 1) {
      const sig = (intDigits + fracDigits).replace(/^0+/, '') || '0';
      boxDigits = sig.padEnd(digitsCount, '0').slice(0, digitsCount).split('');
    } else {
      const beforeStr = intDigits.padStart(beforeCount, '0').slice(-beforeCount);
      const afterStr = fracDigits.padEnd(afterCount, '0').slice(0, afterCount);
      boxDigits = (beforeStr + afterStr).split('');
    }
  } else {
    const allDigits = (intDigits + fracDigits) || '0';
    boxDigits = allDigits.padEnd(digitsCount, '0').slice(0, digitsCount).split('');
  }

  const divW = Math.min(36, Math.max(24, Math.floor(w * 0.13)));
  const gap = w < 280 ? 3.5 : 5;
  const areaX = x + divW + 8;
  const areaW = Math.min(w - divW - 14, digitsCount * 70);
  const boxW = (areaW - (digitsCount - 1) * gap) / digitsCount;

  const capY = y + topOffset + 2;
  const capH = Math.min(14, Math.max(9, Math.floor((h - topOffset - 4) * 0.24)));
  const mainY = capY + capH;
  const mainH = Math.max(18, h - topOffset - capH - 4);

  const divY = mainY;
  doc.roundedRect(x + 2, divY, divW, Math.min(20, mainH), 4).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
  doc
    .font('Helvetica-Bold')
    .fontSize(divW < 30 ? 8 : 9)
    .fillColor(WS_COLORS.amberText)
    .text(sanitizeWorkspaceText(String(spec.divisor)), x + 2, divY + (Math.min(20, mainH) - 8) / 2, {
      width: divW,
      align: 'center',
      lineBreak: false,
    });

  for (let i = 0; i < digitsCount; i++) {
    const bx = areaX + i * (boxW + gap);
    doc.rect(bx, capY, boxW, capH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.border);
    doc.rect(bx, mainY, boxW, mainH).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
    doc
      .font('Helvetica-Bold')
      .fontSize(boxW < 24 ? 8 : 9)
      .fillColor(WS_COLORS.ink)
      .text(boxDigits[i] ?? '0', bx + 3, mainY + 2.5, {
        width: Math.max(8, boxW - 6),
        align: 'right',
        lineBreak: false,
      });

    const subY = mainY + mainH * 0.56;
    doc.save();
    doc.dash(2, { space: 2 }).moveTo(bx + 3, subY).lineTo(bx + boxW - 3, subY).lineWidth(0.6).strokeColor(WS_COLORS.soft).stroke();
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(WS_COLORS.soft)
      .text('-', bx + 3, subY - 8.5, { width: 8, lineBreak: false });

    if (decIdx !== undefined && i === decIdx && i < digitsCount - 1) {
      const dotX = bx + boxW + gap / 2;
      doc.circle(dotX, capY + capH * 0.65, 2.0).fill(WS_COLORS.ink);
      doc.circle(dotX, mainY + Math.min(9, mainH * 0.35), 2.0).fill(WS_COLORS.ink);
    }
  }
}

function drawDecimalsAddSub(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'decimals-add-sub' }>,
  lang: PdfLanguage
): void {
  const cols = spec.columns.slice(0, 12);
  const nCols = cols.length;
  const cellW = Math.min(24, (w - 32) / nCols);
  const rowH = Math.min(16, (h - 8) / 5);
  const tableW = nCols * cellW;
  const ox = x + Math.max(20, (w - tableW) / 2);

  const mapToCols = (raw: string): Record<number, string> => {
    const out: Record<number, string> = {};
    const dotCol = cols.indexOf('.');
    const clean = raw.trim().replace(/,/g, '');
    const [intPart = '', fracPart = ''] = clean.split('.');
    if (dotCol >= 0) {
      out[dotCol] = '.';
      for (let i = 0; i < intPart.length && dotCol - 1 - i >= 0; i++) {
        out[dotCol - 1 - i] = intPart[intPart.length - 1 - i];
      }
      for (let i = 0; i < fracPart.length && dotCol + 1 + i < nCols; i++) {
        out[dotCol + 1 + i] = fracPart[i];
      }
    } else {
      for (let i = 0; i < clean.length && nCols - 1 - i >= 0; i++) {
        out[nCols - 1 - i] = clean[clean.length - 1 - i];
      }
    }
    return out;
  };

  const mapA = mapToCols(spec.aStr);
  const mapB = mapToCols(spec.bStr);

  const colFont = rowH < 13 ? 7 : 7.5;
  const valFont = rowH < 13 ? 7.8 : 9;
  const hdrPad = Math.max(1.5, (rowH - colFont) / 2);
  const valPad = Math.max(1.5, (rowH - valFont) / 2);

  // Header row
  for (let c = 0; c < nCols; c++) {
    const cx = ox + c * cellW;
    doc.rect(cx, y, cellW, rowH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.border);
    doc
      .font('Helvetica-Bold')
      .fontSize(colFont)
      .fillColor(WS_COLORS.muted)
      .text(sanitizeWorkspaceText(localizePlaceCol(cols[c], lang)), cx, y + hdrPad, {
        width: cellW,
        align: 'center',
        lineBreak: false,
      });
  }

  // Carry row
  const carryY = y + rowH;
  for (let c = 0; c < nCols; c++) {
    const cx = ox + c * cellW;
    if (cols[c] !== '.') {
      doc.save();
      doc.dash(2, { space: 2 }).rect(cx, carryY, cellW, Math.max(4, rowH - 2)).lineWidth(0.5).strokeColor(WS_COLORS.border).stroke();
      doc.undash();
      doc.restore();
    }
  }

  // Row A & Row B
  const rowAY = carryY + rowH - 1;
  const rowBY = rowAY + rowH;
  for (let c = 0; c < nCols; c++) {
    const cx = ox + c * cellW;
    doc.rect(cx, rowAY, cellW, rowH).fillAndStroke(WS_COLORS.white, WS_COLORS.border);
    if (mapA[c]) {
      doc
        .font('Helvetica-Bold')
        .fontSize(valFont)
        .fillColor(WS_COLORS.ink)
        .text(mapA[c], cx, rowAY + valPad, { width: cellW, align: 'center', lineBreak: false });
    }
    doc.rect(cx, rowBY, cellW, rowH).fillAndStroke(WS_COLORS.white, WS_COLORS.border);
    if (mapB[c]) {
      doc
        .font('Helvetica-Bold')
        .fontSize(valFont)
        .fillColor(WS_COLORS.ink)
        .text(mapB[c], cx, rowBY + valPad, { width: cellW, align: 'center', lineBreak: false });
    }
  }

  // Operator symbol & thick rule
  doc
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .fillColor(WS_COLORS.ink)
    .text(spec.op === 'add' ? '+' : '-', ox - 16, rowBY + 3, {
      width: 12,
      align: 'right',
      lineBreak: false,
    });
  const ansY = rowBY + rowH;
  doc.moveTo(ox - 12, ansY).lineTo(ox + tableW, ansY).lineWidth(1.5).strokeColor(WS_COLORS.ink).stroke();

  // Answer row
  for (let c = 0; c < nCols; c++) {
    const cx = ox + c * cellW;
    doc.rect(cx, ansY + 1, cellW, rowH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
    if (cols[c] === '.') {
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(WS_COLORS.ink)
        .text('.', cx, ansY + 5, { width: cellW, align: 'center', lineBreak: false });
    }
  }
}

function drawAreaModel(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'area-model' }>
): void {
  const colParts = decomposeNumber(spec.factorA).slice(0, 4);
  const rowParts = decomposeNumber(spec.factorB).slice(0, 3);
  const labelW = 34;
  const headerH = 14;
  const gridW = Math.min(w - labelW - 8, colParts.length * 64);
  const gridH = Math.min(h - headerH - 8, rowParts.length * 28);
  const cellW = gridW / colParts.length;
  const cellH = gridH / rowParts.length;
  const gx = x + labelW;
  const gy = y + headerH;

  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(WS_COLORS.muted)
    .text('x', x + 8, y + 2, { width: 20, align: 'center', lineBreak: false });

  for (let c = 0; c < colParts.length; c++) {
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.ink)
      .text(String(colParts[c]), gx + c * cellW, y + 2, {
        width: cellW,
        align: 'center',
        lineBreak: false,
      });
  }

  for (let r = 0; r < rowParts.length; r++) {
    const ry = gy + r * cellH;
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.ink)
      .text(String(rowParts[r]), x + 2, ry + cellH / 2 - 4, {
        width: labelW - 6,
        align: 'right',
        lineBreak: false,
      });
    for (let c = 0; c < colParts.length; c++) {
      doc.rect(gx + c * cellW, ry, cellW, cellH).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
    }
  }
}

function drawCoordinatePlane(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'coordinate-plane' }>
): void {
  const maxAxis = Math.max(4, Math.min(20, spec.maxAxis ?? 10));
  const padL = 20;
  const padB = h < 70 ? 12 : 16;
  const padT = h < 70 ? 11 : 16;
  const padR = 16;
  const size = Math.max(24, Math.min(w - padL - padR, h - padT - padB));
  const ox = x + Math.max(padL, (w - size - padL - padR) / 2 + padL);
  const oy = y + padT;
  const step = size / maxAxis;

  const toX = (vx: number) => ox + vx * step;
  const toY = (vy: number) => oy + (maxAxis - vy) * step;

  const minLabelPx = 13;
  const baseStep = maxAxis <= 10 ? 2 : Math.ceil(maxAxis / 5);
  const tickFont = size < 55 ? 5.5 : 6.5;
  const labelStep = Math.max(baseStep, Math.ceil(minLabelPx / Math.max(0.5, step)));
  const placedBoxes: Array<{ x: number; y: number; right: number; bottom: number }> = [];
  let lastXLabelRight = -Infinity;
  let lastYLabelTop = Infinity;

  for (let i = 0; i <= maxAxis; i++) {
    const gx = toX(i);
    const gy = toY(i);
    doc
      .moveTo(gx, oy)
      .lineTo(gx, oy + size)
      .lineWidth(i === 0 ? 1.2 : 0.45)
      .strokeColor(i === 0 ? WS_COLORS.ink : WS_COLORS.gridLine)
      .stroke();
    doc
      .moveTo(ox, gy)
      .lineTo(ox + size, gy)
      .lineWidth(i === 0 ? 1.2 : 0.45)
      .strokeColor(i === 0 ? WS_COLORS.ink : WS_COLORS.gridLine)
      .stroke();

    if (i % labelStep === 0 || i === maxAxis) {
      const lbl = String(i);
      doc.font('Helvetica-Bold').fontSize(tickFont);
      const lw = doc.widthOfString(lbl);
      const xLeft = gx - lw / 2;
      const maxXLeft = toX(maxAxis) - doc.widthOfString(String(maxAxis)) / 2;
      const fitsBeforeMax = i === maxAxis || xLeft + lw + 3 <= maxXLeft;
      if (xLeft >= lastXLabelRight + 3 && fitsBeforeMax) {
        doc
          .fillColor(WS_COLORS.muted)
          .text(lbl, gx - 7, oy + size + 2.5, { width: 14, align: 'center', lineBreak: false });
        placedBoxes.push({ x: xLeft - 1, y: oy + size + 1.5, right: xLeft + lw + 1, bottom: oy + size + 10 });
        lastXLabelRight = xLeft + lw;
      }
      if (i > 0) {
        const yTop = gy - tickFont * 0.5;
        const maxYBot = toY(maxAxis) + tickFont * 0.6;
        const fitsBelowMax = i === maxAxis || yTop - 2 >= maxYBot;
        if (gy + tickFont * 0.5 <= lastYLabelTop - 2 && fitsBelowMax) {
          doc
            .fillColor(WS_COLORS.muted)
            .text(lbl, ox - 16, gy - 3, { width: 13, align: 'right', lineBreak: false });
          placedBoxes.push({ x: ox - 16, y: gy - 4, right: ox - 2, bottom: gy + 5 });
          lastYLabelTop = yTop;
        }
      }
    }
  }

  // Axis arrows & x / y labels
  const topY = oy - 6;
  doc.moveTo(ox, oy + 2).lineTo(ox, topY).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
  doc.polygon([ox, topY - 3], [ox - 2.5, topY + 2], [ox + 2.5, topY + 2]).fill(WS_COLORS.ink);
  doc
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .fillColor(WS_COLORS.ink)
    .text('y', ox + 6, topY - 4, { width: 10, lineBreak: false });
  placedBoxes.push({ x: ox + 5, y: topY - 5, right: ox + 15, bottom: topY + 6 });

  const rightX = ox + size + 6;
  doc.moveTo(ox + size - 2, oy + size).lineTo(rightX, oy + size).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
  doc.polygon([rightX + 3, oy + size], [rightX - 2, oy + size - 2.5], [rightX - 2, oy + size + 2.5]).fill(WS_COLORS.ink);
  doc
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .fillColor(WS_COLORS.ink)
    .text('x', rightX + 4, oy + size - 4, { width: 8, lineBreak: false });
  placedBoxes.push({ x: rightX + 3, y: oy + size - 5, right: rightX + 12, bottom: oy + size + 5 });

  // Points & optional polygon
  const pts = (spec.points ?? []).filter(
    (p) => p.x >= 0 && p.x <= maxAxis && p.y >= 0 && p.y <= maxAxis
  );
  if (spec.connectPolygon && pts.length >= 2) {
    doc.save();
    doc.dash(3, { space: 2 }).lineWidth(1.1).strokeColor(WS_COLORS.darkBorder);
    doc.moveTo(toX(pts[0].x), toY(pts[0].y));
    for (let i = 1; i < pts.length; i++) {
      doc.lineTo(toX(pts[i].x), toY(pts[i].y));
    }
    doc.stroke();
    doc.undash();
    doc.restore();
  }

  const overlapsPlaced = (box: { x: number; y: number; right: number; bottom: number }) =>
    placedBoxes.some(
      (p) => Math.min(box.right, p.right) - Math.max(box.x, p.x) > 0.5 && Math.min(box.bottom, p.bottom) - Math.max(box.y, p.y) > 0.5
    );

  for (const pt of pts) {
    const px = toX(pt.x);
    const py = toY(pt.y);
    doc.circle(px, py, 2.8).fillAndStroke(WS_COLORS.indigoStroke, WS_COLORS.ink);
    if (pt.label) {
      const lbl = sanitizeWorkspaceText(pt.label);
      doc.font('Helvetica-Bold').fontSize(7.5);
      const lw = Math.max(6, doc.widthOfString(lbl));
      const lh = 8.5;
      const candidates: Array<[number, number]> = [
        [px + 4, py - 9],
        [px + 4, py + 3],
        [px - lw - 4, py - 9],
        [px - lw - 4, py + 3],
        [px + 4, py - 20],
        [px + 4, py + 14],
        [px - lw - 4, py - 20],
        [px - lw - 4, py + 14],
        [px - lw / 2, py - 12],
        [px - lw / 2, py + 5],
        [px + 10, py - 4],
        [px - lw - 10, py - 4],
        [px + 4, py - 30],
        [px - lw - 14, py - 20],
        [px + lw + 6, py - 9],
        [px + 4, py - 40],
        [px - lw - 16, py + 14],
        [px + 12, py - 24],
        [px + 12, py + 16],
        [px - lw / 2, py - 26],
      ];
      const overlapArea = (box: { x: number; y: number; right: number; bottom: number }) =>
        placedBoxes.reduce((sum, p) => {
          const ow = Math.max(0, Math.min(box.right, p.right) - Math.max(box.x, p.x));
          const oh = Math.max(0, Math.min(box.bottom, p.bottom) - Math.max(box.y, p.y));
          return sum + ow * oh;
        }, 0);

      let chosenX = Math.max(x + 1, Math.min(x + w - lw - 1, px + 4));
      let chosenY = Math.max(y + 1, Math.min(y + h - lh - 1, py - 9));
      let bestArea = Infinity;
      for (const [cxCand, cyCand] of candidates) {
        const clampedX = Math.max(x + 1, Math.min(x + w - lw - 1, cxCand));
        const clampedY = Math.max(y + 1, Math.min(y + h - lh - 1, cyCand));
        const box = { x: clampedX - 1, y: clampedY - 1, right: clampedX + lw + 1, bottom: clampedY + lh + 1 };
        if (!overlapsPlaced(box)) {
          chosenX = clampedX;
          chosenY = clampedY;
          bestArea = 0;
          break;
        }
        const area = overlapArea(box);
        if (area < bestArea) {
          bestArea = area;
          chosenX = clampedX;
          chosenY = clampedY;
        }
      }
      placedBoxes.push({ x: chosenX - 1, y: chosenY - 1, right: chosenX + lw + 1, bottom: chosenY + lh + 1 });
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(WS_COLORS.ink)
        .text(lbl, chosenX, chosenY, { width: lw + 4, lineBreak: false });
    }
  }
}

function drawNumberLine(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'number-line' }>
): void {
  const minVal = spec.min;
  const maxVal = spec.max > spec.min ? spec.max : spec.min + 1;
  const span = maxVal - minVal;
  const padX = 24;
  const lineX1 = x + padX;
  const lineX2 = x + w - padX;
  const lineW = lineX2 - lineX1;
  const lineY = y + h * 0.52;

  doc.moveTo(lineX1 - 6, lineY).lineTo(lineX2 + 6, lineY).lineWidth(1.3).strokeColor(WS_COLORS.darkBorder).stroke();

  const rawTotalSubticks = Math.round(span * Math.max(1, spec.stepDenom));
  const useUnitTicks = rawTotalSubticks > 0 && rawTotalSubticks <= 32;
  const tickCount = useUnitTicks ? rawTotalSubticks : 10;
  const tickStepPx = tickCount > 0 ? lineW / tickCount : lineW;

  let nlFontSize = 7.5;
  if (spec.tickLabels && spec.tickLabels.length > 1) {
    const nonEmpty = spec.tickLabels.map((l) => sanitizeWorkspaceText(l)).filter(Boolean);
    doc.font('Helvetica-Bold').fontSize(nlFontSize);
    const maxLblW = nonEmpty.reduce((m, s) => Math.max(m, doc.widthOfString(s)), 0);
    while (nlFontSize > 4.5 && maxLblW * (nlFontSize / 7.5) > tickStepPx - 1.5) {
      nlFontSize -= 0.4;
    }
  }
  const tickBoxW = Math.max(20, Math.min(36, tickStepPx - 1));

  for (let i = 0; i <= tickCount; i++) {
    const frac = i / tickCount;
    const tx = lineX1 + frac * lineW;
    const isEnd = i === 0 || i === tickCount;
    const isWhole = useUnitTicks ? i % spec.stepDenom === 0 : i === 5;
    const halfH = isEnd ? 8 : isWhole ? 6 : 4;
    doc
      .moveTo(tx, lineY - halfH)
      .lineTo(tx, lineY + halfH)
      .lineWidth(isEnd ? 1.4 : isWhole ? 1.1 : 0.7)
      .strokeColor(isEnd || isWhole ? WS_COLORS.ink : WS_COLORS.muted)
      .stroke();

    if (spec.tickLabels && spec.tickLabels[i] !== undefined) {
      doc
        .font('Helvetica-Bold')
        .fontSize(nlFontSize)
        .fillColor(WS_COLORS.ink)
        .text(sanitizeWorkspaceText(spec.tickLabels[i]), tx - tickBoxW / 2, lineY + 11, {
          width: tickBoxW,
          align: 'center',
          lineBreak: false,
        });
    } else if (isEnd || (useUnitTicks && isWhole) || (!useUnitTicks && i === 5)) {
      const val = minVal + frac * span;
      const label = Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(isWhole && !useUnitTicks ? WS_COLORS.indigoText : WS_COLORS.ink)
        .text(label, tx - 18, lineY + 11, { width: 36, align: 'center', lineBreak: false });
    }
  }

  if (spec.highlightTicks) {
    for (const val of spec.highlightTicks) {
      if (val < minVal || val > maxVal) continue;
      const px = lineX1 + ((val - minVal) / span) * lineW;
      doc.circle(px, lineY, 3.6).fillAndStroke(WS_COLORS.amberStroke, WS_COLORS.ink);
    }
  }
}

function drawFractionBars(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'fraction-bars' }>,
  labels: PdfUiLabels
): void {
  const bars = spec.bars.slice(0, 6);
  const totalRows = bars.length + (spec.showBlankStrip ? 1 : 0);
  const rowGap = h < 58 ? 2 : 4;
  const barH = Math.min(16, Math.max(5.5, (h - (totalRows - 1) * rowGap) / totalRows));
  const lblFont = Math.min(8, Math.max(5.2, barH * 0.92));
  const labelW = 46;
  const barX = x + labelW + 4;
  const barW = Math.min(340, w - labelW - 14);
  const fills = [WS_COLORS.indigoBg, WS_COLORS.amberBg, WS_COLORS.emeraldBg, WS_COLORS.slateBg];
  const hatchColors = ['#A5B4FC', '#F59E0B', '#34D399', '#94A3B8'];

  bars.forEach((bar, bIdx) => {
    const by = y + bIdx * (barH + rowGap);
    const total = Math.max(1, Math.min(24, bar.total));
    const shaded = Math.max(0, Math.min(total, bar.shaded));
    const segW = barW / total;
    if (bar.label) {
      doc
        .font('Helvetica-Bold')
        .fontSize(lblFont)
        .fillColor(WS_COLORS.ink)
        .text(sanitizeWorkspaceText(bar.label), x, by + Math.max(0, (barH - lblFont) / 2), {
          width: labelW,
          align: 'right',
          lineBreak: false,
        });
    }
    for (let s = 0; s < total; s++) {
      const sx = barX + s * segW;
      if (s < shaded) {
        if (bIdx % 2 === 0) {
          fillHatchedRect(doc, sx, by, segW, barH, fills[bIdx % fills.length], WS_COLORS.darkBorder, hatchColors[bIdx % hatchColors.length], false);
        } else {
          doc.rect(sx, by, segW, barH).fillAndStroke(fills[bIdx % fills.length], WS_COLORS.darkBorder);
          if (segW > 4 && barH > 4) {
            doc.circle(sx + segW / 2, by + barH / 2, 1.1).fill(hatchColors[bIdx % hatchColors.length]);
          }
        }
      } else {
        doc.rect(sx, by, segW, barH).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
      }
    }
  });

  if (spec.showBlankStrip) {
    const by = y + bars.length * (barH + rowGap);
    const modelFont = Math.min(7, Math.max(5.2, barH * 0.88));
    doc
      .font('Helvetica-Bold')
      .fontSize(modelFont)
      .fillColor(WS_COLORS.muted)
      .text(labels.model, x, by + Math.max(0, (barH - modelFont) / 2), { width: labelW, align: 'right', lineBreak: false });
    doc.save();
    doc.dash(3, { space: 2 }).rect(barX, by, barW, barH).lineWidth(0.9).strokeColor(WS_COLORS.muted).stroke();
    doc.undash();
    doc.restore();
  }
}

function drawTapeDiagram(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'tape-diagram' }>,
  labels: PdfUiLabels
): void {
  const parts = Math.max(1, Math.min(16, spec.parts));
  const labelW = w < 280 ? 34 : 38;
  const trackX = x + labelW + 6;
  const maxTrackW = Math.min(w - labelW - 12, parts * 44);
  const segW = maxTrackW / parts;
  const boxH = Math.min(18, Math.max(12, (h - 20) / 2));
  const baseBoxW = Math.min(60, Math.max(22, segW));

  // Base 1-unit bar
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(WS_COLORS.muted)
    .text(labels.base, x, y + 5, { width: labelW, align: 'right', lineBreak: false });
  doc.roundedRect(trackX, y + 2, baseBoxW, boxH, 2).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
  doc
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .fillColor(WS_COLORS.ink)
    .text(sanitizeWorkspaceText(spec.partLabel ?? '?'), trackX, y + 5, {
      width: baseBoxW,
      align: 'center',
      lineBreak: false,
    });

  if (spec.totalLabel) {
    const totalX = trackX + baseBoxW + 8;
    const totalAvailW = Math.max(40, x + w - totalX - 2);
    const totalStr = sanitizeWorkspaceText(`Total: ${spec.totalLabel}`);
    let totFont = 8;
    doc.font('Helvetica-Bold').fontSize(totFont);
    while (totFont > 6 && doc.widthOfString(totalStr) > totalAvailW) {
      totFont -= 0.5;
      doc.fontSize(totFont);
    }
    doc
      .fillColor(WS_COLORS.emeraldText)
      .text(totalStr, totalX, y + 5, {
        width: totalAvailW,
        lineBreak: false,
      });
  }

  // Multi-part tape
  const row2Y = y + boxH + 8;
  const multLabel = spec.multiplier ? `${spec.multiplier}x` : `${parts} ${labels.parts}`;
  doc
    .font('Helvetica-Bold')
    .fontSize(w < 280 ? 7.2 : 8)
    .fillColor(WS_COLORS.indigoText)
    .text(sanitizeWorkspaceText(multLabel), x, row2Y + 4, { width: labelW, align: 'right', lineBreak: false });

  const partText = sanitizeWorkspaceText(spec.partLabel ?? '?');
  let segFont = 7.5;
  doc.font('Helvetica-Bold').fontSize(segFont);
  const partTextW = doc.widthOfString(partText);
  while (segFont > 5.0 && partTextW * (segFont / 7.5) > segW - 2) {
    segFont -= 0.5;
  }

  for (let i = 0; i < parts; i++) {
    const sx = trackX + i * segW;
    fillHatchedRect(doc, sx, row2Y, segW, boxH, WS_COLORS.indigoBg, WS_COLORS.indigoStroke, '#A5B4FC', false);
    if (segW >= 12) {
      doc.rect(sx + 2, row2Y + 2, segW - 4, boxH - 4).fill(WS_COLORS.indigoBg);
      doc
        .font('Helvetica-Bold')
        .fontSize(segFont)
        .fillColor(WS_COLORS.indigoText)
        .text(partText, sx, row2Y + Math.max(2, (boxH - segFont) / 2), {
          width: segW,
          align: 'center',
          lineBreak: false,
        });
    }
  }
}

function drawHundredthsGrid(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'hundredths-grid' }>
): void {
  const hasTwo = spec.shadedB !== undefined;
  const hasLabels = Boolean(spec.labelA || spec.labelB);
  const labelTop = hasLabels ? 14 : 0;
  const size = Math.min(h - labelTop - 6, hasTwo ? (w - 28) / 2 : w - 16, 92);
  const cell = size / 10;
  const gridY = y + labelTop + 2;

  const drawOne = (
    ox: number,
    shadedCount: number | undefined,
    fillColor: string,
    hatchColor: string,
    reverse: boolean,
    label?: string
  ) => {
    if (label) {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(WS_COLORS.ink)
        .text(sanitizeWorkspaceText(label), ox - 8, y + 1, {
          width: size + 16,
          align: 'center',
          lineBreak: false,
        });
    }
    doc.rect(ox, gridY, size, size).fill(WS_COLORS.white);
    const clamped = Math.max(0, Math.min(100, shadedCount ?? 0));
    if (clamped > 0) {
      doc.save();
      for (let idx = 0; idx < clamped; idx++) {
        const col = Math.floor(idx / 10);
        const row = idx % 10;
        const cx = ox + col * cell;
        const cy = gridY + row * cell;
        doc.rect(cx, cy, cell, cell).fill(fillColor);
      }
      // Clip hatch to shaded cells
      for (let idx = 0; idx < clamped; idx++) {
        const col = Math.floor(idx / 10);
        const row = idx % 10;
        const cx = ox + col * cell;
        const cy = gridY + row * cell;
        doc.lineWidth(0.45).strokeColor(hatchColor);
        if (reverse) {
          doc.moveTo(cx, cy + cell).lineTo(cx + cell, cy).stroke();
        } else {
          doc.moveTo(cx, cy).lineTo(cx + cell, cy + cell).stroke();
        }
      }
      doc.restore();
    }
    for (let i = 1; i < 10; i++) {
      doc
        .moveTo(ox + i * cell, gridY)
        .lineTo(ox + i * cell, gridY + size)
        .lineWidth(0.45)
        .strokeColor(WS_COLORS.soft)
        .stroke();
      doc
        .moveTo(ox, gridY + i * cell)
        .lineTo(ox + size, gridY + i * cell)
        .lineWidth(0.45)
        .strokeColor(WS_COLORS.soft)
        .stroke();
    }
    doc.rect(ox, gridY, size, size).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
  };

  if (hasTwo) {
    const totalW = size * 2 + 20;
    const startX = x + (w - totalW) / 2;
    drawOne(startX, spec.shadedA, WS_COLORS.indigoBg, '#6366F1', false, spec.labelA);
    drawOne(startX + size + 20, spec.shadedB, WS_COLORS.amberBg, '#D97706', true, spec.labelB);
  } else {
    drawOne(x + (w - size) / 2, spec.shadedA, WS_COLORS.indigoBg, '#6366F1', false, spec.labelA);
  }
}

function drawPlaceValueTable(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'place-value-table' }>,
  lang: PdfLanguage
): void {
  const cols = spec.columns.slice(0, 12);
  const nCols = cols.length;
  const seedRows = spec.seedRows ?? [];
  const totalRows = Math.max(3, 1 + seedRows.length + 1);
  const rowH = Math.min(18, h / totalRows);
  const colW = Math.min(54, w / nCols);
  const ox = x + (w - colW * nCols) / 2;

  const hdrFont = colW < 28 ? 7 : 8;
  const valFont = colW < 28 ? 7.8 : 8.5;
  const hdrPad = Math.max(1.5, (rowH - hdrFont) / 2);
  const valPad = Math.max(1.5, (rowH - valFont) / 2);

  for (let c = 0; c < nCols; c++) {
    doc.rect(ox + c * colW, y, colW, rowH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
    doc
      .font('Helvetica-Bold')
      .fontSize(hdrFont)
      .fillColor(WS_COLORS.ink)
      .text(sanitizeWorkspaceText(localizePlaceCol(cols[c], lang)), ox + c * colW, y + hdrPad, {
        width: colW,
        align: 'center',
        lineBreak: false,
      });
  }

  const dataRowCount = totalRows - 1;
  for (let r = 0; r < dataRowCount; r++) {
    const ry = y + (r + 1) * rowH;
    const seed = seedRows[r] ?? [];
    for (let c = 0; c < nCols; c++) {
      doc.rect(ox + c * colW, ry, colW, rowH).fillAndStroke(WS_COLORS.white, WS_COLORS.border);
      const val = seed[c] ?? (cols[c] === '.' ? '.' : '');
      if (val) {
        doc
          .font('Helvetica-Bold')
          .fontSize(valFont)
          .fillColor(WS_COLORS.ink)
          .text(sanitizeWorkspaceText(val), ox + c * colW, ry + valPad, {
            width: colW,
            align: 'center',
            lineBreak: false,
          });
      }
    }
  }
}

function drawUnitGrid(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'unit-grid' }>
): void {
  const cols = Math.max(1, Math.min(20, spec.cols));
  const rows = Math.max(1, Math.min(20, spec.rows));
  const cutW = Math.max(0, Math.min(cols - 1, Math.round(spec.cutoutW ?? 0)));
  const cutH = Math.max(0, Math.min(rows - 1, Math.round(spec.cutoutH ?? 0)));

  const padL = 18;
  const padT = 14;
  const padR = 14;
  const padB = 12;
  const cell = Math.min((w - padL - padR) / cols, (h - padT - padB) / rows, 14);
  const gridW = cols * cell;
  const gridH = rows * cell;
  const ox = x + padL + (w - padL - padR - gridW) / 2;
  const oy = y + padT;

  const hasRectHighlight = spec.rectW !== undefined && spec.rectH !== undefined && cutW === 0 && cutH === 0;
  const hlW = Math.min(cols, Math.round(spec.rectW ?? cols));
  const hlH = Math.min(rows, Math.round(spec.rectH ?? rows));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (cutW > 0 && cutH > 0 && r < cutH && c >= cols - cutW) continue;
      const inRect = hasRectHighlight && r < hlH && c < hlW;
      const cx = ox + c * cell;
      const cy = oy + r * cell;
      if (inRect) {
        fillHatchedRect(doc, cx, cy, cell, cell, WS_COLORS.amberBg, WS_COLORS.border, '#D97706', false);
      } else {
        doc.rect(cx, cy, cell, cell).fillAndStroke(WS_COLORS.white, WS_COLORS.border);
      }
    }
  }

  // Outer perimeter stroke
  if (cutW > 0 && cutH > 0) {
    const topCols = cols - cutW;
    const cx = ox + topCols * cell;
    const cy = oy + cutH * cell;
    doc
      .polygon(
        [ox, oy],
        [cx, oy],
        [cx, cy],
        [ox + gridW, cy],
        [ox + gridW, oy + gridH],
        [ox, oy + gridH]
      )
      .lineWidth(1.3)
      .strokeColor(WS_COLORS.ink)
      .stroke();
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(WS_COLORS.ink);
    doc.text(String(topCols), ox, oy - 10, { width: topCols * cell, align: 'center', lineBreak: false });
    doc.text(String(rows), ox - 16, oy + gridH / 2 - 4, { width: 13, align: 'right', lineBreak: false });
    doc.text(String(cols), ox, oy + gridH + 2, { width: gridW, align: 'center', lineBreak: false });
    doc.text(String(rows - cutH), ox + gridW + 3, cy + ((rows - cutH) * cell) / 2 - 4, {
      width: 14,
      lineBreak: false,
    });
  } else {
    const drawW = hasRectHighlight ? hlW * cell : gridW;
    const drawH = hasRectHighlight ? hlH * cell : gridH;
    doc.rect(ox, oy, drawW, drawH).lineWidth(1.3).strokeColor(WS_COLORS.ink).stroke();
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(WS_COLORS.ink);
    doc.text(String(hasRectHighlight ? hlW : cols), ox, oy - 10, {
      width: drawW,
      align: 'center',
      lineBreak: false,
    });
    doc.text(String(hasRectHighlight ? hlH : rows), ox - 16, oy + drawH / 2 - 4, {
      width: 13,
      align: 'right',
      lineBreak: false,
    });
  }
}

function inferSideCountFromLabel(shapeLabel?: string): number | undefined {
  const lbl = (shapeLabel ?? '').toLowerCase();
  if (!lbl) return undefined;
  // Check triangle terms BEFORE rectangle/rectángulo so "Triángulo rectángulo" resolves to 3 sides
  if (
    lbl.includes('triangle') ||
    lbl.includes('triángul') ||
    lbl.includes('triangul') ||
    lbl.includes('equilateral') ||
    lbl.includes('equiláter') ||
    lbl.includes('equilater') ||
    lbl.includes('isosceles') ||
    lbl.includes('isósceles') ||
    lbl.includes('scalene') ||
    lbl.includes('escalen')
  ) {
    return 3;
  }
  if (lbl.includes('pentagon') || lbl.includes('pentágon')) return 5;
  if (lbl.includes('hexagon') || lbl.includes('hexágon')) return 6;
  if (lbl.includes('octagon') || lbl.includes('octágon') || lbl.includes('octógon')) return 8;
  if (
    lbl.includes('square') ||
    lbl.includes('cuadrad') ||
    lbl.includes('rectangle') ||
    lbl.includes('rectángul') ||
    lbl.includes('rectangul') ||
    lbl.includes('rhombus') ||
    lbl.includes('rombo') ||
    lbl.includes('trapezoid') ||
    lbl.includes('trapecio') ||
    lbl.includes('parallelogram') ||
    lbl.includes('paralelogram') ||
    lbl.includes('quad') ||
    lbl.includes('cuadriláter') ||
    lbl.includes('cuadrilater')
  ) {
    return 4;
  }
  return undefined;
}

function getPolygonVertices(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sideCount: number,
  shapeLabel?: string
): Array<[number, number]> {
  const lbl = (shapeLabel ?? '').toLowerCase();
  const isTriangle =
    lbl.includes('triangle') ||
    lbl.includes('triángul') ||
    lbl.includes('triangul') ||
    sideCount === 3;
  const isRightTriangle =
    isTriangle &&
    (lbl.includes('right') || lbl.includes('rectángul') || lbl.includes('rectangul'));
  const isTrapezoid = lbl.includes('trapezoid') || lbl.includes('trapecio');
  const isIsosceles = lbl.includes('isosceles') || lbl.includes('isósceles');
  const isScalene = lbl.includes('scalene') || lbl.includes('escalen');
  const isEquilateral =
    lbl.includes('equilateral') || lbl.includes('equiláter') || lbl.includes('equilater');

  if (isRightTriangle) {
    return [
      [cx - rx * 0.75, cy - ry * 0.8],
      [cx - rx * 0.75, cy + ry * 0.8],
      [cx + rx * 0.85, cy + ry * 0.8],
    ];
  }
  if (isIsosceles && !isTrapezoid) {
    return [
      [cx, cy - ry * 0.85],
      [cx - rx * 0.55, cy + ry * 0.8],
      [cx + rx * 0.55, cy + ry * 0.8],
    ];
  }
  if (isScalene) {
    return [
      [cx - rx * 0.55, cy - ry * 0.75],
      [cx - rx * 0.8, cy + ry * 0.8],
      [cx + rx * 0.85, cy + ry * 0.8],
    ];
  }
  if (isEquilateral || lbl.includes('triangle') || lbl.includes('triángul') || lbl.includes('triangul')) {
    return [
      [cx, cy - ry * 0.85],
      [cx - rx * 0.75, cy + ry * 0.8],
      [cx + rx * 0.75, cy + ry * 0.8],
    ];
  }
  if (lbl.includes('right')) {
    return [
      [cx - rx * 0.75, cy - ry * 0.8],
      [cx - rx * 0.75, cy + ry * 0.8],
      [cx + rx * 0.85, cy + ry * 0.8],
    ];
  }
  if (lbl.includes('pentagon') || lbl.includes('pentágon')) {
    const verts: Array<[number, number]> = [];
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      verts.push([cx + rx * 0.78 * Math.cos(angle), cy + ry * 0.85 * Math.sin(angle)]);
    }
    return verts;
  }
  if (lbl.includes('hexagon') || lbl.includes('hexágon')) {
    const verts: Array<[number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
      verts.push([cx + rx * 0.78 * Math.cos(angle), cy + ry * 0.85 * Math.sin(angle)]);
    }
    return verts;
  }
  if (lbl.includes('octagon') || lbl.includes('octágon') || lbl.includes('octógon')) {
    const verts: Array<[number, number]> = [];
    for (let i = 0; i < 8; i++) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 8;
      verts.push([cx + rx * 0.78 * Math.cos(angle), cy + ry * 0.85 * Math.sin(angle)]);
    }
    return verts;
  }
  if (lbl.includes('square') || lbl.includes('cuadrad')) {
    const s = Math.min(rx, ry) * 0.8;
    return [
      [cx - s, cy - s],
      [cx + s, cy - s],
      [cx + s, cy + s],
      [cx - s, cy + s],
    ];
  }
  if (lbl.includes('rhombus') || lbl.includes('rombo')) {
    return [
      [cx, cy - ry * 0.85],
      [cx + rx * 0.85, cy],
      [cx, cy + ry * 0.85],
      [cx - rx * 0.85, cy],
    ];
  }
  if (isTrapezoid) {
    return [
      [cx - rx * 0.45, cy - ry * 0.7],
      [cx + rx * 0.45, cy - ry * 0.7],
      [cx + rx * 0.88, cy + ry * 0.7],
      [cx - rx * 0.88, cy + ry * 0.7],
    ];
  }
  if (lbl.includes('parallelogram') || lbl.includes('paralelogram')) {
    return [
      [cx - rx * 0.5, cy - ry * 0.7],
      [cx + rx * 0.85, cy - ry * 0.7],
      [cx + rx * 0.5, cy + ry * 0.7],
      [cx - rx * 0.85, cy + ry * 0.7],
    ];
  }
  if (
    lbl.includes('rectangle') ||
    lbl.includes('rectángul') ||
    lbl.includes('rectangul') ||
    sideCount === 4
  ) {
    return [
      [cx - rx * 0.85, cy - ry * 0.65],
      [cx + rx * 0.85, cy - ry * 0.65],
      [cx + rx * 0.85, cy + ry * 0.65],
      [cx - rx * 0.85, cy + ry * 0.65],
    ];
  }
  const n = Math.max(3, Math.min(8, sideCount));
  const verts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    verts.push([cx + rx * 0.82 * Math.cos(angle), cy + ry * 0.82 * Math.sin(angle)]);
  }
  return verts;
}

function drawShapeDiagram(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'shape-diagram' }>
): void {
  const labelTop = spec.shapeLabel ? 14 : 4;
  if (spec.shapeLabel) {
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(WS_COLORS.ink)
      .text(sanitizeWorkspaceText(spec.shapeLabel), x, y + 1, {
        width: w,
        align: 'center',
        lineBreak: false,
      });
  }

  if (spec.gridCols && spec.gridRows) {
    const cols = Math.max(2, Math.min(20, spec.gridCols));
    const rows = Math.max(2, Math.min(20, spec.gridRows));
    const cell = Math.min((w - 20) / cols, (h - labelTop - 10) / rows, 13);
    const gx = x + (w - cols * cell) / 2;
    const gy = y + labelTop;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        doc.rect(gx + c * cell, gy + r * cell, cell, cell).lineWidth(0.5).strokeColor(WS_COLORS.border).stroke();
      }
    }
    return;
  }

  const labelSides = inferSideCountFromLabel(spec.shapeLabel);
  const hasExplicitSides = Boolean(spec.sides && spec.sides.length >= 3);
  const sides = hasExplicitSides ? spec.sides! : [5, 3, 5, 3];
  const sideCount = hasExplicitSides ? sides.length : (labelSides ?? 4);

  const cx = x + w / 2;
  const cy = y + labelTop + (h - labelTop - 10) / 2;
  const ry = Math.min(34, (h - labelTop - 22) / 2);
  const rx = sideCount >= 5 ? Math.min(90, (w - 54) / 2, ry * 1.9) : Math.min(90, (w - 50) / 2);
  const pts = getPolygonVertices(cx, cy, rx, ry, sideCount, spec.shapeLabel);

  doc.polygon(...pts).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);

  if (spec.shapeType === 'perimeter' || spec.shapeType === 'missing-side') {
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const mx = (p1[0] + p2[0]) / 2;
      const my = (p1[1] + p2[1]) / 2;
      const vx = mx - cx;
      const vy = my - cy;
      const dist = Math.hypot(vx, vy) || 1;
      const lx = Math.max(x + 14, Math.min(x + w - 14, mx + (vx / dist) * 11));
      const ly = Math.max(y + labelTop, Math.min(y + h - 10, my + (vy / dist) * 11 - 4));
      const isMissing = spec.shapeType === 'missing-side' && spec.missingIndex === i;
      const label = isMissing ? '?' : String(sides[i] ?? '');
      doc
        .font('Helvetica-Bold')
        .fontSize(sideCount >= 7 ? 7 : 8)
        .fillColor(isMissing ? WS_COLORS.roseText : WS_COLORS.ink)
        .text(label, lx - 14, ly, { width: 28, align: 'center', lineBreak: false });
    }
  }
}

function drawProtractor(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'protractor' }>
): void {
  const deg = spec.angleDeg !== undefined ? Math.max(0, Math.min(360, Math.round(spec.angleDeg))) : undefined;
  const cx = x + w / 2;

  if (deg !== undefined && deg > 180) {
    // 360-degree full-circle turn diagram
    const r = Math.min(36, (h - 20) / 2);
    const cy = y + h / 2;
    doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
    for (let q = 0; q < 4; q++) {
      const a = (q * Math.PI) / 2;
      doc
        .moveTo(cx, cy)
        .lineTo(cx + r * Math.cos(a), cy - r * Math.sin(a))
        .lineWidth(0.7)
        .strokeColor(WS_COLORS.border)
        .stroke();
    }
    doc.moveTo(cx, cy).lineTo(cx + r, cy).lineWidth(1.5).strokeColor(WS_COLORS.ink).stroke();
    const rad = (deg * Math.PI) / 180;
    doc
      .moveTo(cx, cy)
      .lineTo(cx + r * Math.cos(rad), cy - r * Math.sin(rad))
      .lineWidth(1.5)
      .strokeColor(WS_COLORS.indigoStroke)
      .stroke();
    doc.circle(cx, cy, 2.2).fill(WS_COLORS.ink);
    return;
  }

  const cy = y + h - 7;
  const r = Math.min(60, (w - 58) / 2, h - 24);
  const degFont = r < 42 ? 5.0 : r < 54 ? 5.5 : 6.5;
  const lblStep = r < 40 ? 20 : 10;

  // Semicircle background
  doc.save();
  doc
    .path(`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`)
    .fillAndStroke(WS_COLORS.slateBg, WS_COLORS.muted);
  doc.restore();

  // 5° / 10° / 30° ticks + 10° scale labels
  for (let tDeg = 0; tDeg <= 180; tDeg += 5) {
    const rad = (tDeg * Math.PI) / 180;
    const isMajor = tDeg % 30 === 0;
    const isTen = tDeg % 10 === 0;
    const innerR = isMajor ? r - 9 : isTen ? r - 6 : r - 3.5;
    doc
      .moveTo(cx + innerR * Math.cos(rad), cy - innerR * Math.sin(rad))
      .lineTo(cx + r * Math.cos(rad), cy - r * Math.sin(rad))
      .lineWidth(isMajor ? 1 : isTen ? 0.65 : 0.4)
      .strokeColor(WS_COLORS.darkBorder)
      .stroke();

    if (tDeg % lblStep === 0) {
      const lr = r + (r < 46 ? 8.5 : 10);
      doc
        .font('Helvetica-Bold')
        .fontSize(degFont)
        .fillColor(WS_COLORS.muted)
        .text(String(tDeg), cx + lr * Math.cos(rad) - 9, cy - lr * Math.sin(rad) - 3, {
          width: 18,
          align: 'center',
          lineBreak: false,
        });
    }
  }

  // Base 0° ray
  doc.moveTo(cx, cy).lineTo(cx + r + 3, cy).lineWidth(1.5).strokeColor(WS_COLORS.ink).stroke();

  if (spec.showRay !== false && deg !== undefined) {
    const rad = (deg * Math.PI) / 180;
    doc
      .moveTo(cx, cy)
      .lineTo(cx + (r + 3) * Math.cos(rad), cy - (r + 3) * Math.sin(rad))
      .lineWidth(1.6)
      .strokeColor(WS_COLORS.indigoStroke)
      .stroke();
  }
  doc.circle(cx, cy, 2.3).fill(WS_COLORS.ink);
}

function drawAngleDiagram(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'angle-diagram' }>
): void {
  const isTotalUnknown = spec.unknown === 'total' && spec.angleBDeg !== undefined;
  const known = isTotalUnknown
    ? Math.max(5, Math.min(175, Math.round(spec.knownDeg)))
    : Math.max(5, Math.min(Math.max(20, Math.min(180, Math.round(spec.totalDeg))) - 5, Math.round(spec.knownDeg)));
  const angleB = isTotalUnknown
    ? Math.max(5, Math.min(180 - known, Math.round(spec.angleBDeg!)))
    : undefined;
  const total = isTotalUnknown
    ? Math.max(known + (angleB ?? 0), Math.min(180, Math.round(spec.totalDeg)))
    : Math.max(20, Math.min(180, Math.round(spec.totalDeg)));

  const cx = x + w / 2 - 12;
  const cy = y + h - 14;
  const r = Math.min(68, (w - 50) / 2, h - 24);

  const radKnown = (known * Math.PI) / 180;
  const radTot = (total * Math.PI) / 180;
  const midKnown = ((known / 2) * Math.PI) / 180;
  const midSecond = (((known + total) / 2) * Math.PI) / 180;

  if (total === 90) {
    doc
      .moveTo(cx, cy - 10)
      .lineTo(cx + 10, cy - 10)
      .lineTo(cx + 10, cy)
      .lineWidth(1)
      .strokeColor(WS_COLORS.ink)
      .stroke();
  }

  doc.moveTo(cx, cy).lineTo(cx + r, cy).lineWidth(1.5).strokeColor(WS_COLORS.ink).stroke();
  doc
    .moveTo(cx, cy)
    .lineTo(cx + r * Math.cos(radKnown), cy - r * Math.sin(radKnown))
    .lineWidth(1.3)
    .strokeColor(WS_COLORS.amberStroke)
    .stroke();
  doc
    .moveTo(cx, cy)
    .lineTo(cx + r * Math.cos(radTot), cy - r * Math.sin(radTot))
    .lineWidth(1.5)
    .strokeColor(WS_COLORS.indigoStroke)
    .stroke();
  doc.circle(cx, cy, 2.2).fill(WS_COLORS.ink);

  const isNarrow = total / 2 < 22 || known < 22 || total - known < 22;
  const rFirst = isNarrow ? Math.min(r * 0.44, 28) : 34;
  const rSecond = isNarrow ? Math.min(r * 0.84, 58) : 36;
  const lbl1X = Math.max(x + 2, Math.min(x + w - 30, cx + rFirst * Math.cos(midKnown) - 14));
  const lbl1Y = Math.max(y + 2, Math.min(y + h - 12, cy - rFirst * Math.sin(midKnown) - 4));
  let lbl2X = Math.max(x + 2, Math.min(x + w - 30, cx + rSecond * Math.cos(midSecond) - 14));
  let lbl2Y = Math.max(y + 2, Math.min(y + h - 12, cy - rSecond * Math.sin(midSecond) - 4));
  if (Math.abs(lbl1X - lbl2X) < 18 && Math.abs(lbl1Y - lbl2Y) < 10) {
    lbl2Y = Math.max(y + 2, lbl1Y - 12);
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(WS_COLORS.amberText)
    .text(`${known}\u00B0`, lbl1X, lbl1Y, {
      width: 28,
      align: 'center',
      lineBreak: false,
    });
  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(WS_COLORS.indigoText)
    .text(
      isTotalUnknown ? `${angleB}\u00B0` : '?\u00B0',
      lbl2X,
      lbl2Y,
      {
        width: 28,
        align: 'center',
        lineBreak: false,
      }
    );
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(WS_COLORS.emeraldText)
    .text(
      isTotalUnknown ? 'Total: ?\u00B0' : `Total: ${total}\u00B0`,
      x + w - 86,
      y + 6,
      { width: 80, align: 'right', lineBreak: false }
    );
}

function drawClock(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'clock' }>
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(44, Math.max(9, (h - 4) / 2), (w - 20) / 2);

  doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.white, WS_COLORS.ink);
  for (let i = 0; i < 60; i++) {
    const ang = ((i * 6 - 90) * Math.PI) / 180;
    const isMajor = i % 5 === 0;
    const rIn = isMajor ? Math.max(2, r - (r < 20 ? 3.5 : 6)) : Math.max(2, r - (r < 20 ? 2 : 3));
    doc
      .moveTo(cx + rIn * Math.cos(ang), cy + rIn * Math.sin(ang))
      .lineTo(cx + (r - 1) * Math.cos(ang), cy + (r - 1) * Math.sin(ang))
      .lineWidth(isMajor ? 1.1 : 0.5)
      .strokeColor(isMajor ? WS_COLORS.ink : WS_COLORS.soft)
      .stroke();
  }
  const cardinalOnly = r < 26;
  const numFont = r < 14 ? 4.6 : r < 20 ? 5.4 : r < 34 ? 6.0 : 7.5;
  const lr = r < 14 ? r * 0.66 : r < 34 ? r * 0.72 : r - 11;
  for (let n = 1; n <= 12; n++) {
    if (cardinalOnly && n % 3 !== 0) continue;
    const ang = ((n * 30 - 90) * Math.PI) / 180;
    doc
      .font('Helvetica-Bold')
      .fontSize(numFont)
      .fillColor(WS_COLORS.ink)
      .text(String(n), cx + lr * Math.cos(ang) - 7, cy + lr * Math.sin(ang) - numFont * 0.45, {
        width: 14,
        align: 'center',
        lineBreak: false,
      });
  }

  const hNorm = ((spec.hour % 12) + 12) % 12 || 12;
  const mNorm = Math.max(0, Math.min(59, spec.minute));
  const minRad = ((mNorm * 6 - 90) * Math.PI) / 180;
  const hourRad = ((((hNorm % 12) + mNorm / 60) * 30 - 90) * Math.PI) / 180;

  doc
    .moveTo(cx, cy)
    .lineTo(cx + r * 0.40 * Math.cos(hourRad), cy + r * 0.40 * Math.sin(hourRad))
    .lineWidth(2.3)
    .strokeColor(WS_COLORS.ink)
    .stroke();
  doc
    .moveTo(cx, cy)
    .lineTo(cx + r * 0.56 * Math.cos(minRad), cy + r * 0.56 * Math.sin(minRad))
    .lineWidth(1.5)
    .strokeColor(WS_COLORS.amberStroke)
    .stroke();
  doc.circle(cx, cy, 2.3).fill(WS_COLORS.ink);
}

function drawRuler(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'ruler' }>
): void {
  const maxInches = Math.max(1, Math.min(12, spec.maxInches ?? 5));
  const totalQ = maxInches * 4;
  const padX = 20;
  const rulerW = w - padX * 2;
  const insetX = 10;
  const tickStartX = x + padX + insetX;
  const tickSpanW = Math.max(40, rulerW - insetX * 2);
  const qStep = tickSpanW / totalQ;
  const rulerY = y + (spec.quarterInches !== undefined ? 22 : 12);
  const rulerH = Math.min(30, h - 28);

  if (spec.quarterInches !== undefined && spec.quarterInches > 0) {
    const barQ = Math.min(totalQ, Math.max(0, spec.quarterInches));
    doc
      .roundedRect(tickStartX, rulerY - 16, barQ * qStep, 12, 2)
      .fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
  }

  doc.rect(x + padX, rulerY, rulerW, rulerH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
  const wholeTickH = Math.min(11, Math.max(5, rulerH * 0.38));
  const halfTickH = Math.max(4, wholeTickH * 0.72);
  const quarterTickH = Math.max(3, wholeTickH * 0.45);
  const numY = rulerY + Math.min(rulerH - 9, wholeTickH + 2.5);
  const numFont = rulerH < 24 ? 7 : 8;
  for (let q = 0; q <= totalQ; q++) {
    const tx = tickStartX + q * qStep;
    const isWhole = q % 4 === 0;
    const isHalf = q % 4 === 2;
    const tickH = isWhole ? wholeTickH : isHalf ? halfTickH : quarterTickH;
    doc
      .moveTo(tx, rulerY)
      .lineTo(tx, rulerY + tickH)
      .lineWidth(isWhole ? 1.2 : isHalf ? 0.9 : 0.6)
      .strokeColor(WS_COLORS.ink)
      .stroke();
    if (isWhole) {
      doc
        .font('Helvetica-Bold')
        .fontSize(numFont)
        .fillColor(WS_COLORS.ink)
        .text(String(q / 4), tx - 10, numY, { width: 20, align: 'center', lineBreak: false });
    }
  }
}

function drawLinePlot(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'line-plot' }>
): void {
  const labels = spec.labels.slice(0, 24);
  const n = labels.length;
  const padX = 24;
  const lineX1 = x + padX;
  const lineX2 = x + w - padX;
  const baseY = y + h - 18;
  const step = n > 1 ? (lineX2 - lineX1) / (n - 1) : 0;

  doc.moveTo(lineX1 - 8, baseY).lineTo(lineX2 + 8, baseY).lineWidth(1.3).strokeColor(WS_COLORS.ink).stroke();

  let lpFontSize = 7;
  if (n > 1) {
    doc.font('Helvetica-Bold').fontSize(lpFontSize);
    const maxLblW = labels.reduce((m, s) => Math.max(m, doc.widthOfString(sanitizeWorkspaceText(s))), 0);
    while (lpFontSize > 5.0 && maxLblW * (lpFontSize / 7) > step - 2) {
      lpFontSize -= 0.5;
    }
  }
  const lpBoxW = n > 1 ? Math.max(20, Math.min(36, step - 1)) : 36;

  for (let i = 0; i < n; i++) {
    const tx = n === 1 ? (lineX1 + lineX2) / 2 : lineX1 + i * step;
    doc.moveTo(tx, baseY - 3).lineTo(tx, baseY + 4).lineWidth(1).strokeColor(WS_COLORS.darkBorder).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(lpFontSize)
      .fillColor(WS_COLORS.ink)
      .text(sanitizeWorkspaceText(labels[i]), tx - lpBoxW / 2, baseY + 6, {
        width: lpBoxW,
        align: 'center',
        lineBreak: false,
      });

    const count = Math.max(0, Math.min(8, spec.counts?.[i] ?? 0));
    const availStackH = Math.max(18, baseY - y - 10);
    const stackSpace = Math.min(10, availStackH / Math.max(1, count));
    const xFontSize = Math.max(5.0, Math.min(8, stackSpace * 0.88));
    const firstXBottomOffset = Math.max(9, Math.min(12, stackSpace + 2));
    for (let k = 0; k < count; k++) {
      doc
        .font('Helvetica-Bold')
        .fontSize(xFontSize)
        .fillColor(WS_COLORS.amberText)
        .text('X', tx - 6, baseY - firstXBottomOffset - k * stackSpace, { width: 12, align: 'center', lineBreak: false });
    }
  }
}

function drawBeaker(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'beaker' }>,
  labels: PdfUiLabels
): void {
  const cap = Math.max(1, spec.capacityMl);
  const unit = spec.unit ?? 'mL';
  const hasTwo = spec.secondFillMl !== undefined;

  const drawSingleBeaker = (bx: number, by: number, bw: number, bh: number, fillVal: number, tag?: string) => {
    const fill = Math.max(0, Math.min(cap, fillVal));
    const fillH = (fill / cap) * bh;
    if (tag) {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(WS_COLORS.ink)
        .text(tag, bx, by - 11, { width: bw, align: 'center', lineBreak: false });
    }
    if (fillH > 0) {
      doc.rect(bx + 1, by + bh - fillH, bw - 2, fillH).fill(WS_COLORS.indigoBg);
      doc.save();
      doc.rect(bx + 1, by + bh - fillH, bw - 2, fillH).clip();
      drawHatchLinesInClip(doc, bx + 1, by + bh - fillH, bw - 2, fillH, '#6366F1', 5, false);
      doc.restore();
      doc
        .moveTo(bx + 1, by + bh - fillH)
        .lineTo(bx + bw - 1, by + bh - fillH)
        .lineWidth(1.3)
        .strokeColor(WS_COLORS.indigoStroke)
        .stroke();
    }
    doc.roundedRect(bx, by, bw, bh, 3).lineWidth(1.3).strokeColor(WS_COLORS.ink).stroke();

    const ticks = 10;
    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const ty = by + bh - frac * bh;
      const isMajor = i % 2 === 0;
      doc
        .moveTo(bx, ty)
        .lineTo(bx + (isMajor ? 10 : 6), ty)
        .lineWidth(isMajor ? 1 : 0.6)
        .strokeColor(WS_COLORS.darkBorder)
        .stroke();
      if (isMajor && i > 0) {
        const val = Math.round(cap * frac);
        doc
          .font('Helvetica-Bold')
          .fontSize(6.5)
          .fillColor(WS_COLORS.muted)
          .text(String(val), bx - 32, ty - 3, { width: 28, align: 'right', lineBreak: false });
      }
    }
  };

  if (hasTwo) {
    const narrow = w < 270;
    const bw = narrow ? 32 : 42;
    const bh = Math.min(66, h - 18);
    const by = y + 12;
    const oxA = narrow ? x + 34 : x + 44;
    const oxB = narrow ? oxA + bw + 40 : x + 150;
    drawSingleBeaker(oxA, by, bw, bh, spec.fillMl, labels.beakerA);
    drawSingleBeaker(oxB, by, bw, bh, spec.secondFillMl!, labels.beakerB);
    const maxX = oxB + bw + 6;
    const maxW = Math.max(44, x + w - maxX - 2);
    doc
      .font('Helvetica-Bold')
      .fontSize(narrow ? 6.8 : 7.5)
      .fillColor(WS_COLORS.ink)
      .text(`${labels.max} ${cap} ${unit}`, maxX, by + bh / 2 - 4, { width: maxW, lineBreak: false });
  } else {
    const bw = 48;
    const bh = Math.min(76, h - 18);
    const bx = x + (w - bw) / 2 + 12;
    const by = y + 6;
    drawSingleBeaker(bx, by, bw, bh, spec.fillMl);
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(WS_COLORS.ink)
      .text(`${labels.max} ${cap} ${unit}`, bx + bw + 8, by + bh / 2 - 4, { width: 76, lineBreak: false });
  }
}

function drawScale(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'scale' }>
): void {
  const maxVal = Math.max(1, spec.maxKg);
  const unit = spec.unit ?? 'kg';
  const hasTwo = spec.secondMassKg !== undefined;

  const drawSingleDial = (cx: number, cy: number, r: number, massVal: number, tag?: string) => {
    const mass = Math.max(0, Math.min(maxVal, massVal));
    if (tag) {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(WS_COLORS.ink)
        .text(tag, cx - 12, cy - r - 11, { width: 24, align: 'center', lineBreak: false });
    }
    doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.white, WS_COLORS.ink);

    const ticks = 10;
    const compactDial = r < 32;
    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const deg = -225 + frac * 270;
      const rad = (deg * Math.PI) / 180;
      const isMajor = i % 2 === 0;
      const rIn = isMajor ? Math.max(2, r - (r < 18 ? 4 : 7)) : Math.max(2, r - (r < 18 ? 2.5 : 4));
      doc
        .moveTo(cx + rIn * Math.cos(rad), cy + rIn * Math.sin(rad))
        .lineTo(cx + r * Math.cos(rad), cy + r * Math.sin(rad))
        .lineWidth(isMajor ? 1.1 : 0.6)
        .strokeColor(WS_COLORS.darkBorder)
        .stroke();
      if (!compactDial && isMajor) {
        const val = Number((maxVal * frac).toFixed(1));
        doc
          .font('Helvetica-Bold')
          .fontSize(6)
          .fillColor(WS_COLORS.muted)
          .text(String(val), cx + (r - 12.5) * Math.cos(rad) - 9, cy + (r - 12.5) * Math.sin(rad) - 3, {
            width: 18,
            align: 'center',
            lineBreak: false,
          });
      }
    }

    if (compactDial) {
      const endFont = r < 18 ? 5.0 : 5.6;
      doc.font('Helvetica-Bold').fontSize(endFont).fillColor(WS_COLORS.muted);
      doc.text('0', cx - r - 15, cy + r * 0.35 - 2, { width: 13, align: 'right', lineBreak: false });
      doc.text(String(maxVal), cx + r + 3, cy + r * 0.35 - 2, { width: 22, align: 'left', lineBreak: false });
      if (r >= 20) {
        const midVal = Number((maxVal * 0.5).toFixed(1));
        doc.text(String(midVal), cx - 10, cy - r + 4, { width: 20, align: 'center', lineBreak: false });
      }
    }

    const pointerDeg = -225 + (mass / maxVal) * 270;
    const pointerRad = (pointerDeg * Math.PI) / 180;
    const needleLen = compactDial ? Math.max(4, r * 0.48) : Math.max(4, r - 22);
    doc
      .moveTo(cx, cy)
      .lineTo(cx + needleLen * Math.cos(pointerRad), cy + needleLen * Math.sin(pointerRad))
      .lineWidth(1.8)
      .strokeColor(WS_COLORS.amberStroke)
      .stroke();
    doc
      .circle(
        cx + Math.max(3, r - (r < 18 ? 2.5 : 4.5)) * Math.cos(pointerRad),
        cy + Math.max(3, r - (r < 18 ? 2.5 : 4.5)) * Math.sin(pointerRad),
        r < 18 ? 1.4 : 2.0
      )
      .fill(WS_COLORS.amberStroke);
    doc.circle(cx, cy, r < 16 ? 1.8 : 2.4).fill(WS_COLORS.ink);
    const unitFont = r < 18 ? 5.8 : r < 28 ? 6.5 : 7.5;
    const unitY = compactDial ? cy + Math.max(2, r * 0.42) : cy + r - 12;
    doc
      .font('Helvetica-Bold')
      .fontSize(unitFont)
      .fillColor(WS_COLORS.ink)
      .text(unit, cx - 12, unitY, { width: 24, align: 'center', lineBreak: false });
  };

  if (hasTwo) {
    const r = Math.min(34, Math.max(10, (h - 14) / 2));
    const cy = y + h / 2 + 5;
    drawSingleDial(x + w * 0.28, cy, r, spec.massKg, 'A');
    drawSingleDial(x + w * 0.72, cy, r, spec.secondMassKg!, 'B');
  } else {
    const r = Math.min(40, Math.max(11, (h - 6) / 2));
    drawSingleDial(x + w / 2, y + h / 2 + 1, r, spec.massKg);
  }
}

function drawIsoBox(
  doc: PDFKit.PDFDocument,
  cx: number,
  cy: number,
  l: number,
  w: number,
  h: number,
  unitPx: number,
  fills: { top: string; left: string; right: string },
  hatchColor?: string
): void {
  const dx = unitPx;
  const dy = unitPx * 0.52;
  const dz = unitPx * 0.88;

  // Center around bottom-back origin
  const p = (ix: number, iy: number, iz: number): [number, number] => [
    cx + (ix - iy) * dx,
    cy + (ix + iy) * dy - iz * dz,
  ];

  const topPts = [p(0, 0, h), p(l, 0, h), p(l, w, h), p(0, w, h)];
  const leftPts = [p(0, w, 0), p(l, w, 0), p(l, w, h), p(0, w, h)];
  const rightPts = [p(l, 0, 0), p(l, w, 0), p(l, w, h), p(l, 0, h)];

  doc.polygon(...topPts).fillAndStroke(fills.top, WS_COLORS.darkBorder);
  doc.polygon(...leftPts).fillAndStroke(fills.left, WS_COLORS.darkBorder);
  doc.polygon(...rightPts).fillAndStroke(fills.right, WS_COLORS.darkBorder);

  if (hatchColor) {
    const hatchFace = (pts: Array<[number, number]>) => {
      const minFx = Math.min(...pts.map((pt) => pt[0]));
      const maxFx = Math.max(...pts.map((pt) => pt[0]));
      const minFy = Math.min(...pts.map((pt) => pt[1]));
      const maxFy = Math.max(...pts.map((pt) => pt[1]));
      doc.save();
      doc.polygon(...pts).clip();
      drawHatchLinesInClip(doc, minFx, minFy, maxFx - minFx, maxFy - minFy, hatchColor, 4, false);
      doc.restore();
      doc.polygon(...pts).lineWidth(0.9).strokeColor(WS_COLORS.darkBorder).stroke();
    };
    hatchFace(topPts);
    hatchFace(leftPts);
    hatchFace(rightPts);
  }

  // Unit grid lines on visible faces (capped to keep large dimensions readable)
  const capL = Math.min(10, Math.round(l));
  const capW = Math.min(10, Math.round(w));
  const capH = Math.min(10, Math.round(h));

  doc.lineWidth(0.45).strokeColor(WS_COLORS.soft);
  for (let i = 1; i < capL; i++) {
    const t = (i / capL) * l;
    doc.moveTo(...p(t, 0, h)).lineTo(...p(t, w, h)).stroke();
    doc.moveTo(...p(t, w, 0)).lineTo(...p(t, w, h)).stroke();
  }
  for (let j = 1; j < capW; j++) {
    const t = (j / capW) * w;
    doc.moveTo(...p(0, t, h)).lineTo(...p(l, t, h)).stroke();
    doc.moveTo(...p(l, t, 0)).lineTo(...p(l, t, h)).stroke();
  }
  for (let k = 1; k < capH; k++) {
    const t = (k / capH) * h;
    doc.moveTo(...p(0, w, t)).lineTo(...p(l, w, t)).stroke();
    doc.moveTo(...p(l, 0, t)).lineTo(...p(l, w, t)).stroke();
  }
}

function getIsoBounds(
  boxes: Array<{ ox: number; oy: number; oz: number; l: number; w: number; h: number }>
): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    for (const ix of [b.ox, b.ox + b.l]) {
      for (const iy of [b.oy, b.oy + b.w]) {
        for (const iz of [b.oz, b.oz + b.h]) {
          const px = ix - iy;
          const py = (ix + iy) * 0.52 - iz * 0.88;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

function drawVolumePrism(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'volume-prism' }>,
  labels: PdfUiLabels
): void {
  const l = Math.max(1, spec.length ?? 4);
  const wi = Math.max(1, spec.width ?? 3);
  const hi = Math.max(1, spec.height ?? 3);

  const isComposite = spec.variant === 'composite' && spec.l2 && spec.w2 && spec.h2;
  const l2 = spec.l2 ?? 2;
  const w2 = spec.w2 ?? wi;
  const h2 = spec.h2 ?? 2;

  const boxes = isComposite
    ? [
        { ox: 0, oy: 0, oz: 0, l, w: wi, h: hi },
        { ox: l, oy: 0, oz: 0, l: l2, w: w2, h: h2 },
      ]
    : [{ ox: 0, oy: 0, oz: 0, l, w: wi, h: hi }];

  const bounds = getIsoBounds(boxes);
  const spanX = Math.max(1, bounds.maxX - bounds.minX);
  const spanY = Math.max(1, bounds.maxY - bounds.minY);
  const availW = w - 24;
  const availH = h - 22;
  const unitPx = Math.max(2.5, Math.min(13, availW / spanX, availH / spanY));

  const drawW = spanX * unitPx;
  const drawH = spanY * unitPx;
  const originX = x + (w - drawW) / 2 - bounds.minX * unitPx;
  const originY = y + (availH - drawH) / 2 - bounds.minY * unitPx + 2;

  if (isComposite) {
    drawIsoBox(doc, originX, originY, l, wi, hi, unitPx, {
      top: WS_COLORS.slateBg,
      left: WS_COLORS.gridLight,
      right: WS_COLORS.border,
    });
    drawIsoBox(
      doc,
      originX + l * unitPx,
      originY + l * unitPx * 0.52,
      l2,
      w2,
      h2,
      unitPx,
      {
        top: WS_COLORS.amberBg,
        left: '#FDE68A',
        right: '#FCD34D',
      },
      '#B45309'
    );
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(WS_COLORS.ink)
      .text(`A: ${l}x${wi}x${hi}   B: ${l2}x${w2}x${h2}`, x + 4, y + h - 12, {
        width: w - 8,
        align: 'center',
        lineBreak: false,
      });
  } else {
    drawIsoBox(doc, originX, originY, l, wi, hi, unitPx, {
      top: WS_COLORS.white,
      left: WS_COLORS.gridLight,
      right: WS_COLORS.border,
    });
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(WS_COLORS.ink)
      .text(`${labels.dimensions} ${l} x ${wi} x ${hi}`, x + 4, y + h - 12, {
        width: w - 8,
        align: 'center',
        lineBreak: false,
      });
  }
}

function drawConversionTable(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'conversion-table' }>
): void {
  const rows = spec.rows.slice(0, 6);
  const totalRows = 1 + rows.length;
  const rowH = Math.min(16, (h - 4) / totalRows);
  const tableW = Math.min(w - 16, 220);
  const colW = tableW / 2;
  const ox = x + (w - tableW) / 2;

  doc.rect(ox, y, colW, rowH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
  doc.rect(ox + colW, y, colW, rowH).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
  doc.font('Helvetica-Bold').fontSize(8).fillColor(WS_COLORS.ink);
  doc.text(sanitizeWorkspaceText(spec.fromUnit), ox + 4, y + 4, { width: colW - 8, align: 'center', lineBreak: false });
  doc.text(sanitizeWorkspaceText(spec.toUnit), ox + colW + 4, y + 4, { width: colW - 8, align: 'center', lineBreak: false });

  rows.forEach((row, idx) => {
    const ry = y + (idx + 1) * rowH;
    doc.rect(ox, ry, colW, rowH).fillAndStroke(WS_COLORS.white, WS_COLORS.border);
    doc.rect(ox + colW, ry, colW, rowH).fillAndStroke(WS_COLORS.white, WS_COLORS.border);
    doc.font('Helvetica-Bold').fontSize(8).fillColor(WS_COLORS.ink);
    doc.text(sanitizeWorkspaceText(row.from || '____'), ox + 4, ry + 4, {
      width: colW - 8,
      align: 'center',
      lineBreak: false,
    });
    doc.text(sanitizeWorkspaceText(row.to || '____'), ox + colW + 4, ry + 4, {
      width: colW - 8,
      align: 'center',
      lineBreak: false,
    });
  });
}

function drawMultiplesStrip(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'multiples-strip' }>,
  labels: PdfUiLabels
): void {
  const nums = spec.numbers.slice(0, 4);
  const len = Math.max(2, Math.min(12, spec.length ?? 6));
  const rowGap = 3.5;
  const rowH = Math.min(20, (h - (nums.length - 1) * rowGap) / nums.length);
  const narrow = w < 280;
  const labelW = narrow ? 66 : 84;
  const trackX = x + labelW + 4;
  const boxGap = narrow ? 2.2 : 4;
  const boxW = Math.min(44, (w - labelW - 10 - (len - 1) * boxGap) / len);

  nums.forEach((num, rIdx) => {
    const ry = y + rIdx * (rowH + rowGap);
    doc
      .font('Helvetica-Bold')
      .fontSize(narrow ? 6.6 : 8)
      .fillColor(WS_COLORS.ink)
      .text(`${labels.multiplesOf} ${num}:`, x, ry + rowH / 2 - 3.5, {
        width: labelW,
        align: 'right',
        lineBreak: false,
      });
    for (let i = 0; i < len; i++) {
      const bx = trackX + i * (boxW + boxGap);
      doc.roundedRect(bx, ry, boxW, rowH, 2.5).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
      if (i === 0) {
        const numStr = String(num);
        let numFont = 8.5;
        doc.font('Helvetica-Bold').fontSize(numFont);
        while (numFont > 4.8 && doc.widthOfString(numStr) > boxW - 2) {
          numFont -= 0.4;
          doc.fontSize(numFont);
        }
        doc
          .fillColor(WS_COLORS.indigoText)
          .text(numStr, bx, ry + Math.max(1.5, (rowH - numFont) / 2), { width: boxW, align: 'center', lineBreak: false });
      }
    }
  });
}

function drawScaledGraph(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'scaled-graph' }>,
  labels: PdfUiLabels
): void {
  const cats = spec.categories.slice(0, 8);
  const maxCount = Math.max(4, ...cats.map((c) => Math.ceil(c.count)));
  doc.font('Helvetica-Bold').fontSize(7.5);
  const maxCatLabelW = cats.reduce(
    (m, c) => Math.max(m, doc.widthOfString(sanitizeWorkspaceText(c.label))),
    0
  );
  const labelW = Math.max(68, Math.min(Math.floor(w * 0.44), Math.ceil(maxCatLabelW) + 6));
  const chartX = x + labelW + 6;
  const chartW = w - labelW - 18;
  const headerH = 14;
  const axisH = spec.graphType === 'bar' ? 14 : 4;
  const rowH = Math.min(18, (h - headerH - axisH) / Math.max(1, cats.length));
  const stepW = chartW / maxCount;

  // Scale key badge
  const keyText =
    spec.graphType === 'picture'
      ? `${labels.key} 1 ${labels.circle} = ${spec.scale}`
      : `${labels.scale} 1 ${labels.step} = ${spec.scale}`;
  doc
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .fillColor(WS_COLORS.amberText)
    .text(sanitizeWorkspaceText(keyText), x, y + 1, { width: w - 4, align: 'right', lineBreak: false });

  const startY = y + headerH;
  cats.forEach((cat, idx) => {
    const ry = startY + idx * rowH;
    const catLbl = sanitizeWorkspaceText(cat.label);
    let catFontSize = Math.min(7.5, Math.max(5.5, rowH - 1.5));
    doc.font('Helvetica-Bold').fontSize(catFontSize);
    while (catFontSize > 5.2 && doc.widthOfString(catLbl) > labelW - 2) {
      catFontSize -= 0.4;
      doc.fontSize(catFontSize);
    }
    doc
      .fillColor(WS_COLORS.ink)
      .text(catLbl, x, ry + rowH / 2 - catFontSize * 0.45, {
        width: labelW,
        align: 'right',
        lineBreak: false,
      });

    if (spec.graphType === 'picture') {
      const full = Math.floor(cat.count);
      const radius = Math.min(5, rowH * 0.34);
      for (let i = 0; i < full; i++) {
        const px = chartX + i * stepW + stepW / 2;
        const py = ry + rowH / 2;
        doc.circle(px, py, radius).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberText);
        doc.circle(px, py, Math.max(1.2, radius * 0.3)).fill(WS_COLORS.amberText);
      }
      if (cat.count - full >= 0.4) {
        const cx = chartX + full * stepW + stepW / 2;
        const cy = ry + rowH / 2;
        doc
          .path(`M ${cx} ${cy - radius} A ${radius} ${radius} 0 0 0 ${cx} ${cy + radius} Z`)
          .fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberText);
      }
    } else {
      for (let g = 0; g <= maxCount; g++) {
        const gx = chartX + g * stepW;
        doc.moveTo(gx, ry).lineTo(gx, ry + rowH).lineWidth(0.45).strokeColor(WS_COLORS.border).stroke();
      }
      const barW = Math.max(0, cat.count * stepW);
      if (barW > 0) {
        const bh = Math.max(6, rowH - 4);
        fillHatchedRect(doc, chartX, ry + 2, barW, bh, WS_COLORS.indigoBg, WS_COLORS.indigoStroke, '#6366F1', false);
      }
    }
  });

  if (spec.graphType === 'bar') {
    const axisY = startY + cats.length * rowH + 2;
    const axisStep = stepW < 18 ? Math.ceil(18 / Math.max(1, stepW)) : 1;
    for (let g = 0; g <= maxCount; g++) {
      if (g % axisStep !== 0 && g !== maxCount) continue;
      const gx = chartX + g * stepW;
      doc
        .font('Helvetica-Bold')
        .fontSize(6.5)
        .fillColor(WS_COLORS.muted)
        .text(String(g * spec.scale), gx - 10, axisY, { width: 20, align: 'center', lineBreak: false });
    }
  }
}

function drawTenFrame(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'ten-frame' }>,
  labels: PdfUiLabels
): void {
  const maxSlots = spec.frameSize;
  const safeA = Math.max(0, Math.min(maxSlots, Math.round(spec.filledA)));
  const safeB = Math.max(0, Math.min(maxSlots - safeA, Math.round(spec.filledB ?? 0)));
  const hideCount = spec.hideCount ?? true;
  const total = safeA + safeB;

  const frameCount = spec.frameSize === 20 ? 2 : 1;
  const rowsPerFrame = spec.frameSize === 5 ? 1 : 2;
  const cols = 5;
  const frameGap = 6;
  const availH = h - (frameCount - 1) * frameGap;
  const totalRows = frameCount * rowsPerFrame;
  const cellSize = Math.min(24, Math.floor(availH / totalRows), Math.floor((w - 140) / cols));
  const frameW = cols * cellSize;
  const frameH = rowsPerFrame * cellSize;

  for (let f = 0; f < frameCount; f++) {
    const fy = y + f * (frameH + frameGap);
    doc.rect(x + 4, fy, frameW, frameH).lineWidth(1.4).strokeColor(WS_COLORS.ink).stroke();
    for (let r = 0; r < rowsPerFrame; r++) {
      for (let c = 0; c < cols; c++) {
        const slotIdx = f * 10 + r * cols + c;
        const cx = x + 4 + c * cellSize;
        const cy = fy + r * cellSize;
        doc.rect(cx, cy, cellSize, cellSize).lineWidth(0.7).strokeColor(WS_COLORS.border).stroke();
        const midX = cx + cellSize / 2;
        const midY = cy + cellSize / 2;
        const rad = Math.max(4, cellSize * 0.34);

        if (slotIdx < safeA) {
          doc.circle(midX, midY, rad).fillAndStroke(WS_COLORS.amberStroke, WS_COLORS.amberText);
          doc.circle(midX, midY, Math.max(1.5, rad * 0.3)).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberText);
        } else if (slotIdx < safeA + safeB) {
          doc.circle(midX, midY, rad).fillAndStroke(WS_COLORS.roseStroke, WS_COLORS.roseText);
          doc
            .moveTo(midX - rad * 0.45, midY)
            .lineTo(midX + rad * 0.45, midY)
            .moveTo(midX, midY - rad * 0.45)
            .lineTo(midX, midY + rad * 0.45)
            .lineWidth(1.1)
            .strokeColor(WS_COLORS.white)
            .stroke();
        } else {
          doc.save();
          doc
            .dash(2, { space: 2 })
            .circle(midX, midY, rad * 0.8)
            .lineWidth(0.7)
            .strokeColor(WS_COLORS.border)
            .stroke();
          doc.undash();
          doc.restore();
        }
      }
    }
  }

  const badgeX = x + frameW + 20;
  const badgeW = 76;
  if (hideCount) {
    doc.save();
    doc
      .dash(3, { space: 2 })
      .roundedRect(badgeX, y + 6, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(labels.totalQuestion, badgeX, y + 11.5, { width: badgeW, align: 'center', lineBreak: false });
  } else {
    doc
      .roundedRect(badgeX, y + 6, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(`Total: ${total}`, badgeX, y + 11.5, {
        width: badgeW,
        align: 'center',
        lineBreak: false,
      });
  }
}

function drawNumberBond(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'number-bond' }>
): void {
  const isMissing = (slot: 'whole' | 'partA' | 'partB', val: number | null | undefined) =>
    spec.unknown === slot || val === null || val === undefined;

  const wholeMissing = isMissing('whole', spec.whole);
  const partAMissing = isMissing('partA', spec.partA);
  const partBMissing = isMissing('partB', spec.partB);

  const wholeText = wholeMissing ? '?' : String(spec.whole);
  const partAText = partAMissing ? '?' : String(spec.partA);
  const partBText = partBMissing ? '?' : String(spec.partB);

  const cx = x + w / 2;
  const rWhole = Math.min(18, h * 0.2);
  const rPart = Math.min(16, h * 0.18);
  const wholeY = y + rWhole + 4;
  const partsY = y + h - rPart - 4;
  const dx = Math.min(54, w * 0.28);

  doc
    .moveTo(cx, wholeY)
    .lineTo(cx - dx, partsY)
    .moveTo(cx, wholeY)
    .lineTo(cx + dx, partsY)
    .lineWidth(1.5)
    .strokeColor(WS_COLORS.muted)
    .stroke();

  const drawNode = (
    nx: number,
    ny: number,
    r: number,
    label: string,
    missing: boolean,
    fill: string,
    stroke: string,
    textColor: string,
    cue: 'double' | 'dot' | 'hatch'
  ) => {
    doc.save();
    if (missing) {
      doc.dash(3, { space: 2 });
    } else if (cue === 'hatch') {
      doc.dash(5, { space: 2 });
    }
    doc.circle(nx, ny, r).fillAndStroke(fill, stroke);
    doc.undash();
    doc.restore();
    if (cue === 'hatch') {
      doc.save();
      doc.circle(nx, ny, r - 0.5).clip();
      drawHatchLinesInClip(doc, nx - r, ny - r, r * 2, r * 2, '#A5B4FC', 4.5, false);
      doc.restore();
      doc.circle(nx, ny, r * 0.55).fill(fill);
    } else if (cue === 'double') {
      doc.circle(nx, ny, r - 3).lineWidth(0.7).strokeColor(stroke).stroke();
    }
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor(textColor)
      .text(sanitizeWorkspaceText(label), nx - r, ny - 4.5, {
        width: r * 2,
        align: 'center',
        lineBreak: false,
      });
  };

  drawNode(cx, wholeY, rWhole, wholeText, wholeMissing, WS_COLORS.slateBg, WS_COLORS.darkBorder, WS_COLORS.ink, 'double');
  drawNode(cx - dx, partsY, rPart, partAText, partAMissing, WS_COLORS.amberBg, WS_COLORS.amberStroke, WS_COLORS.amberText, 'dot');
  drawNode(cx + dx, partsY, rPart, partBText, partBMissing, WS_COLORS.indigoBg, WS_COLORS.indigoStroke, WS_COLORS.indigoText, 'hatch');
}

function drawBaseTenChart(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'base-ten-chart' }>,
  labels: PdfUiLabels
): void {
  const safeH = Math.max(0, Math.min(9, Math.round(spec.hundreds ?? 0)));
  const safeT = Math.max(0, Math.min(20, Math.round(spec.tens ?? 0)));
  const safeO = Math.max(0, Math.min(20, Math.round(spec.ones ?? 0)));
  const hideTotal = spec.hideTotal ?? true;
  const total = safeH * 100 + safeT * 10 + safeO;

  const hasHundreds = safeH > 0;
  const colCount = hasHundreds ? 3 : 2;
  const chartW = Math.min(w - 92, colCount * 116);
  const gap = 8;
  const colW = (chartW - (colCount - 1) * gap) / colCount;
  const boxH = spec.showValueBoxes ? h - 18 : h - 4;

  let colIdx = 0;
  if (hasHundreds) {
    const cx = x + colIdx * (colW + gap);
    doc.roundedRect(cx, y, colW, boxH, 3).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
    doc
      .font('Helvetica-Bold')
      .fontSize(colW < 52 ? 6.8 : 7.5)
      .fillColor(WS_COLORS.ink)
      .text(labels.hundreds, cx, y + 3, { width: colW, align: 'center', lineBreak: false });
    const hStep = Math.min(24, (colW - 10) / 3);
    const hW = Math.max(8, Math.min(18, hStep - 3));
    for (let i = 0; i < safeH; i++) {
      const bc = i % 3;
      const br = Math.floor(i / 3);
      doc
        .rect(cx + 5 + bc * hStep, y + 14 + br * 13, hW, 10)
        .fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
    }
    if (spec.showValueBoxes) {
      doc.save();
      doc.dash(2, { space: 2 }).rect(cx + colW / 2 - 14, y + boxH + 3, 28, 13).strokeColor(WS_COLORS.darkBorder).stroke();
      doc.undash();
      doc.restore();
    }
    colIdx++;
  }

  // Tens column
  {
    const cx = x + colIdx * (colW + gap);
    doc.roundedRect(cx, y, colW, boxH, 3).fillAndStroke(WS_COLORS.white, WS_COLORS.amberStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(colW < 52 ? 6.8 : 7.5)
      .fillColor(WS_COLORS.amberText)
      .text(labels.tens, cx, y + 3, { width: colW, align: 'center', lineBreak: false });
    const tStep = Math.min(9, (colW - 8) / 10);
    const tW = Math.max(2.2, Math.min(6, tStep - 1.2));
    for (let i = 0; i < safeT; i++) {
      const bc = i % 10;
      const br = Math.floor(i / 10);
      doc
        .rect(cx + 4 + bc * tStep, y + 14 + br * 20, tW, 16)
        .fillAndStroke(WS_COLORS.amberStroke, WS_COLORS.amberText);
    }
    if (spec.showValueBoxes) {
      doc.save();
      doc.dash(2, { space: 2 }).rect(cx + colW / 2 - 14, y + boxH + 3, 28, 13).strokeColor(WS_COLORS.amberStroke).stroke();
      doc.undash();
      doc.restore();
    }
    colIdx++;
  }

  // Ones column
  {
    const cx = x + colIdx * (colW + gap);
    doc.roundedRect(cx, y, colW, boxH, 3).fillAndStroke(WS_COLORS.white, WS_COLORS.emeraldStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(colW < 52 ? 6.8 : 7.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(labels.ones, cx, y + 3, { width: colW, align: 'center', lineBreak: false });
    const oStep = Math.min(15, (colW - 10) / 5);
    const oW = Math.max(4, Math.min(9, oStep - 2));
    for (let i = 0; i < safeO; i++) {
      const bc = i % 5;
      const br = Math.floor(i / 5);
      doc
        .rect(cx + 5 + bc * oStep, y + 14 + br * 11, oW, 8)
        .fillAndStroke(WS_COLORS.emeraldStroke, WS_COLORS.emeraldText);
    }
    if (spec.showValueBoxes) {
      doc.save();
      doc.dash(2, { space: 2 }).rect(cx + colW / 2 - 14, y + boxH + 3, 28, 13).strokeColor(WS_COLORS.emeraldStroke).stroke();
      doc.undash();
      doc.restore();
    }
  }

  const badgeX = x + chartW + 10;
  const badgeW = 72;
  if (hideTotal) {
    doc.save();
    doc
      .dash(3, { space: 2 })
      .roundedRect(badgeX, y + 6, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(labels.totalQuestion, badgeX, y + 11.5, { width: badgeW, align: 'center', lineBreak: false });
  } else {
    doc
      .roundedRect(badgeX, y + 6, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(`Total: ${total}`, badgeX, y + 11.5, {
        width: badgeW,
        align: 'center',
        lineBreak: false,
      });
  }
}

function drawOpenNumberLine(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'open-number-line' }>
): void {
  const minVal = spec.min;
  const maxVal = spec.max > minVal ? spec.max : minVal + 10;
  const span = maxVal - minVal;
  const start = spec.start ?? minVal;
  const jumps = (spec.jumps ?? []).slice(0, 12);
  const hideEnd = spec.hideEnd ?? true;

  const padX = 24;
  const lineX1 = x + padX;
  const lineX2 = x + w - padX;
  const lineW = lineX2 - lineX1;
  const axisY = y + h * 0.64;

  const rawToX = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    return lineX1 + ((clamped - minVal) / span) * lineW;
  };

  const placedBoxes: Array<{ x: number; y: number; right: number; bottom: number }> = [];
  const overlapsPlaced = (box: { x: number; y: number; right: number; bottom: number }) =>
    placedBoxes.some(
      (p) =>
        Math.min(box.right, p.right) - Math.max(box.x, p.x) > 0.5 &&
        Math.min(box.bottom, p.bottom) - Math.max(box.y, p.y) > 0.5
    );

  const placeNonOverlappingLabel = (
    text: string,
    fontSize: number,
    color: string,
    candidates: Array<[number, number]>,
    boxW = 36
  ) => {
    doc.font('Helvetica-Bold').fontSize(fontSize);
    const tw = Math.max(6, doc.widthOfString(text));
    const th = fontSize * 1.05;
    let chosenBoxX = Math.max(x + 1, Math.min(x + w - boxW - 1, candidates[0][0]));
    let chosenY = Math.max(y, Math.min(y + h - th - 1, candidates[0][1]));

    for (const [candX, candY] of candidates) {
      const cx = Math.max(x + 1, Math.min(x + w - boxW - 1, candX));
      const cy = Math.max(y, Math.min(y + h - th - 1, candY));
      const textLeft = cx + Math.max(0, (boxW - tw) / 2);
      const rect = { x: textLeft - 1, y: cy - 1, right: textLeft + tw + 1, bottom: cy + th + 1 };
      if (!overlapsPlaced(rect)) {
        chosenBoxX = cx;
        chosenY = cy;
        break;
      }
    }

    const finalLeft = chosenBoxX + Math.max(0, (boxW - tw) / 2);
    placedBoxes.push({
      x: finalLeft - 1,
      y: chosenY - 1,
      right: finalLeft + tw + 1,
      bottom: chosenY + th + 1,
    });
    doc
      .font('Helvetica-Bold')
      .fontSize(fontSize)
      .fillColor(color)
      .text(text, chosenBoxX, chosenY, { width: boxW, align: 'center', lineBreak: false });
  };

  doc.moveTo(lineX1 - 6, axisY).lineTo(lineX2 + 6, axisY).lineWidth(1.3).strokeColor(WS_COLORS.darkBorder).stroke();
  doc.moveTo(lineX1, axisY - 5).lineTo(lineX1, axisY + 5).lineWidth(1.3).strokeColor(WS_COLORS.ink).stroke();
  doc.moveTo(lineX2, axisY - 5).lineTo(lineX2, axisY + 5).lineWidth(1.3).strokeColor(WS_COLORS.ink).stroke();
  placeNonOverlappingLabel(String(minVal), 7.5, WS_COLORS.muted, [[lineX1 - 16, axisY + 7]], 32);
  placeNonOverlappingLabel(String(maxVal), 7.5, WS_COLORS.muted, [[lineX2 - 16, axisY + 7]], 32);

  // Compute node X coordinates, expanding tight/compressed jumps so every arc and label remains readable
  const nodeXs: number[] = [rawToX(start)];
  const nodeVals: number[] = [start];
  let tmpCur = start;
  for (const d of jumps) {
    tmpCur += d;
    nodeVals.push(tmpCur);
    nodeXs.push(rawToX(tmpCur));
  }

  const allPos = jumps.length > 0 && jumps.every((d) => d >= 0);
  const allNeg = jumps.length > 0 && jumps.every((d) => d <= 0);
  if (allPos || allNeg) {
    const minStepPx = Math.min(34, (lineW * 0.72) / jumps.length);
    const hasTightStep = jumps.some((_, i) => Math.abs(nodeXs[i + 1] - nodeXs[i]) < minStepPx);
    if (hasTightStep) {
      const endVal = nodeVals[nodeVals.length - 1];
      const rawSpan = Math.abs(rawToX(endVal) - rawToX(start));
      const desiredSpan = Math.max(
        rawSpan,
        Math.min(lineW * 0.76, Math.max(jumps.length * minStepPx, jumps.length * 36))
      );
      const safeLeft = lineX1 + (start === minVal ? 0 : 28);
      const safeRight = lineX2 - (endVal === maxVal ? 0 : 28);
      const availSpan = Math.max(jumps.length * 20, safeRight - safeLeft);
      const finalSpan = Math.min(desiredSpan, availSpan);

      let cursorX: number;
      if (allPos) {
        const idealStart = start === minVal ? lineX1 : rawToX(start);
        cursorX = Math.max(safeLeft, Math.min(safeRight - finalSpan, idealStart));
      } else {
        const idealStart = start === maxVal ? lineX2 : rawToX(start);
        cursorX = Math.min(safeRight, Math.max(safeLeft + finalSpan, idealStart));
      }

      const totalAbs = jumps.reduce((sum, d) => sum + Math.abs(d), 0);
      const stepMin = Math.min(minStepPx, (finalSpan * 0.85) / jumps.length);
      const extraBudget = Math.max(0, finalSpan - stepMin * jumps.length);

      nodeXs[0] = cursorX;
      for (let i = 0; i < jumps.length; i++) {
        const delta = jumps[i];
        const stepW = stepMin + (totalAbs > 0 ? (Math.abs(delta) / totalAbs) * extraBudget : 0);
        cursorX += delta >= 0 ? stepW : -stepW;
        nodeXs[i + 1] = cursorX;
      }
    }
  }

  // Place start and end ('?') labels below axis first so jump labels avoid them too
  const sx = nodeXs[0];
  if (start !== minVal && start !== maxVal) {
    placeNonOverlappingLabel(
      String(start),
      7.5,
      WS_COLORS.amberText,
      [
        [sx - 16, axisY + 8],
        [sx - 16, axisY + 18],
        [sx + 5, axisY + 8],
        [sx - 35, axisY + 8],
      ],
      32
    );
  }

  if (jumps.length > 0) {
    const endX = nodeXs[nodeXs.length - 1];
    const endVal = nodeVals[nodeVals.length - 1];
    const endInk = jumps[jumps.length - 1] >= 0 ? WS_COLORS.emeraldText : WS_COLORS.roseText;
    placeNonOverlappingLabel(
      hideEnd ? '?' : String(endVal),
      8,
      endInk,
      [
        [endX - 16, axisY + 8],
        [endX - 16, axisY + 18],
        [endX + 5, axisY + 8],
        [endX - 35, axisY + 8],
        [endX - 16, axisY - 14],
      ],
      32
    );
  }

  const tierCtrlYs = [y + 10, y + 21, y + 31];
  const tierLabelYs = [y + 1, y + 12, y + 22];

  jumps.forEach((delta, idx) => {
    const x1 = nodeXs[idx];
    const x2 = nodeXs[idx + 1];
    const midX = (x1 + x2) / 2;
    const isLast = idx === jumps.length - 1;
    const isBackward = delta < 0;
    const stroke = isBackward ? WS_COLORS.roseStroke : WS_COLORS.emeraldStroke;
    const ink = isBackward ? WS_COLORS.roseText : WS_COLORS.emeraldText;
    const label = delta >= 0 ? `+${delta}` : String(delta);

    const stepPx = Math.abs(x2 - x1);
    const preferredTier = stepPx < 46 ? idx % 3 : Math.abs(delta) >= 10 ? 0 : 1;
    const ctrlY = Math.max(y + 2, tierCtrlYs[preferredTier]);

    doc.save();
    if (isBackward) {
      doc.dash(3, { space: 2 });
    }
    doc.moveTo(x1, axisY - 2).quadraticCurveTo(midX, ctrlY, x2, axisY - 2).lineWidth(1.3).strokeColor(stroke).stroke();
    doc.undash();
    doc.restore();

    const lblBoxW = Math.max(24, doc.font('Helvetica-Bold').fontSize(7.5).widthOfString(label) + 8);
    const labelCandidates: Array<[number, number]> = [
      [midX - lblBoxW / 2, tierLabelYs[preferredTier]],
      [midX - lblBoxW / 2, tierLabelYs[(preferredTier + 1) % 3]],
      [midX - lblBoxW / 2, tierLabelYs[(preferredTier + 2) % 3]],
      [midX + 4, tierLabelYs[preferredTier]],
      [midX - lblBoxW - 4, tierLabelYs[preferredTier]],
      [midX + 10, tierLabelYs[(preferredTier + 1) % 3]],
      [midX - lblBoxW - 10, tierLabelYs[(preferredTier + 1) % 3]],
    ];
    placeNonOverlappingLabel(label, 7.5, ink, labelCandidates, lblBoxW);

    doc.save();
    if (isLast && hideEnd) {
      doc.dash(2, { space: 1.5 });
    }
    doc.circle(x2, axisY, 3.5).fillAndStroke(isLast && hideEnd ? WS_COLORS.emeraldBg : isBackward ? WS_COLORS.white : stroke, stroke);
    doc.undash();
    doc.restore();
  });

  doc.circle(sx, axisY, 3.8).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
}

const PDF_COIN_META: Record<
  'penny' | 'nickel' | 'dime' | 'quarter',
  { value: number; short: string; r: number; fill: string; stroke: string; text: string }
> = {
  penny: { value: 1, short: '1¢', r: 10, fill: '#F5D0B5', stroke: '#9A3412', text: '#7C2D12' },
  nickel: { value: 5, short: '5¢', r: 12, fill: '#E2E8F0', stroke: '#475569', text: '#1E293B' },
  dime: { value: 10, short: '10¢', r: 9, fill: '#F1F5F9', stroke: '#334155', text: '#0F172A' },
  quarter: { value: 25, short: '25¢', r: 14, fill: '#CBD5E1', stroke: '#1E293B', text: '#0F172A' },
};

function drawCoinTray(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'coin-tray' }>,
  labels: PdfUiLabels
): void {
  const coins = spec.coins.slice(0, 20);
  const hideTotal = spec.hideTotal ?? true;
  const totalCents = coins.reduce((sum, c) => sum + PDF_COIN_META[c].value, 0);

  const trayW = w - 92;
  const trayH = h - 4;
  doc.roundedRect(x + 2, y + 2, trayW, trayH, 4).fillAndStroke(WS_COLORS.sand, WS_COLORS.border);

  const defaultPerRow = Math.max(1, Math.min(10, Math.floor((trayW - 14) / 34)));
  const maxRowsFit = Math.max(1, Math.floor((trayH - 8) / 30));
  const needShrink = coins.length > defaultPerRow * maxRowsFit;
  const coinStep = needShrink ? Math.max(20, Math.floor((trayW - 12) / Math.min(8, Math.ceil(coins.length / 2)))) : 34;
  const rScale = needShrink ? Math.max(0.65, coinStep / 34) : 1;
  const perRow = Math.max(1, Math.min(10, Math.floor((trayW - 10) / coinStep)));
  const rowStep = needShrink ? Math.max(20, Math.floor((trayH - 8) / Math.max(1, Math.ceil(coins.length / perRow)))) : 30;
  coins.forEach((coin, idx) => {
    const meta = PDF_COIN_META[coin];
    const rScaled = meta.r * rScale;
    const col = idx % perRow;
    const row = Math.floor(idx / perRow);
    const cx = x + 16 + col * coinStep;
    const cy = y + 16 + row * rowStep;
    if (cy + rScaled > y + trayH + 1) return;
    doc.circle(cx, cy, rScaled).fillAndStroke(meta.fill, meta.stroke);
    if (rScaled > 6) {
      doc.save();
      if (coin === 'penny') doc.dash(2, { space: 1.5 });
      else if (coin === 'dime') doc.dash(1, { space: 1.5 });
      if (coin !== 'nickel') {
        doc.circle(cx, cy, rScaled - 2.2 * rScale).lineWidth(0.65).strokeColor(meta.stroke).stroke();
      }
      doc.undash();
      doc.restore();
    }
    doc
      .font('Helvetica-Bold')
      .fontSize((coin === 'dime' ? 6.5 : 7.5) * rScale)
      .fillColor(meta.text)
      .text(meta.short, cx - rScaled, cy - 3.5 * rScale, { width: rScaled * 2, align: 'center', lineBreak: false });
  });

  const badgeX = x + trayW + 10;
  const badgeW = 76;
  if (hideTotal) {
    doc.save();
    doc
      .dash(3, { space: 2 })
      .roundedRect(badgeX, y + 6, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(labels.totalCentsQuestion, badgeX, y + 11.5, { width: badgeW, align: 'center', lineBreak: false });
  } else {
    doc
      .roundedRect(badgeX, y + 6, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(WS_COLORS.emeraldText)
      .text(`Total: ${totalCents}¢`, badgeX, y + 11.5, {
        width: badgeW,
        align: 'center',
        lineBreak: false,
      });
  }
}

function drawClockFace(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'clock-face' }>
): void {
  const cx = x + w / 2 - 22;
  const cy = y + h / 2;
  const r = Math.min(42, Math.max(9, (h - 4) / 2), (w - 80) / 2);
  const precision = spec.precision ?? '5-min';
  const hideDigital = spec.hideDigital ?? true;

  doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.white, WS_COLORS.ink);
  for (let i = 0; i < 60; i++) {
    if (precision === 'hour' && i !== 0) continue;
    if (precision === 'half-hour' && i !== 0 && i !== 30) continue;
    const ang = ((i * 6 - 90) * Math.PI) / 180;
    const isMajor = i % 5 === 0;
    const rIn = isMajor ? Math.max(2, r - (r < 20 ? 3.5 : 6)) : Math.max(2, r - (r < 20 ? 2 : 3));
    doc
      .moveTo(cx + rIn * Math.cos(ang), cy + rIn * Math.sin(ang))
      .lineTo(cx + (r - 1) * Math.cos(ang), cy + (r - 1) * Math.sin(ang))
      .lineWidth(isMajor ? 1.1 : 0.5)
      .strokeColor(isMajor ? WS_COLORS.ink : WS_COLORS.soft)
      .stroke();
  }
  const cardinalOnly = r < 26;
  const numFont = r < 14 ? 4.6 : r < 20 ? 5.4 : r < 34 ? 6.0 : 7.5;
  const lr = r < 14 ? r * 0.66 : r < 34 ? r * 0.72 : r - 11;
  for (let n = 1; n <= 12; n++) {
    if (cardinalOnly && n % 3 !== 0) continue;
    const ang = ((n * 30 - 90) * Math.PI) / 180;
    doc
      .font('Helvetica-Bold')
      .fontSize(numFont)
      .fillColor(WS_COLORS.ink)
      .text(String(n), cx + lr * Math.cos(ang) - 7, cy + lr * Math.sin(ang) - numFont * 0.45, {
        width: 14,
        align: 'center',
        lineBreak: false,
      });
  }

  const hNorm = ((spec.hour % 12) + 12) % 12 || 12;
  const mNorm = Math.max(0, Math.min(59, spec.minute));
  const minRad = ((mNorm * 6 - 90) * Math.PI) / 180;
  const hourRad = ((((hNorm % 12) + mNorm / 60) * 30 - 90) * Math.PI) / 180;

  doc
    .moveTo(cx, cy)
    .lineTo(cx + r * 0.40 * Math.cos(hourRad), cy + r * 0.40 * Math.sin(hourRad))
    .lineWidth(2.4)
    .strokeColor(WS_COLORS.amberStroke)
    .stroke();
  doc
    .moveTo(cx, cy)
    .lineTo(cx + r * 0.56 * Math.cos(minRad), cy + r * 0.56 * Math.sin(minRad))
    .lineWidth(1.6)
    .strokeColor(WS_COLORS.indigoStroke)
    .stroke();
  doc.circle(cx, cy, 2.3).fill(WS_COLORS.ink);

  const badgeX = cx + r + 12;
  const badgeW = 54;
  if (hideDigital) {
    doc.save();
    doc
      .dash(3, { space: 2 })
      .roundedRect(badgeX, cy - 10, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.indigoStroke);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(WS_COLORS.indigoText)
      .text('?:??', badgeX, cy - 4.5, { width: badgeW, align: 'center', lineBreak: false });
  } else {
    doc
      .roundedRect(badgeX, cy - 10, badgeW, 20, 4)
      .fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.indigoStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(WS_COLORS.indigoText)
      .text(`${hNorm}:${String(mNorm).padStart(2, '0')}`, badgeX, cy - 4.5, {
        width: badgeW,
        align: 'center',
        lineBreak: false,
      });
  }
}

function drawRulerMeasure(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'ruler-measure' }>,
  lang: PdfLanguage
): void {
  const maxUnits = Math.max(1, Math.min(30, Math.round(spec.maxUnits)));
  const startUnit = Math.max(0, Math.min(maxUnits - 1, Math.round(spec.startUnit ?? 0)));
  const objUnits = Math.max(0, Math.min(maxUnits - startUnit, Math.round(spec.objectUnits ?? 0)));
  const label = sanitizeWorkspaceText(spec.objectLabel ?? (lang === 'es' ? 'Cinta' : 'Ribbon'));
  const hideMeasurement = spec.hideMeasurement ?? true;

  const padX = 20;
  const rulerW = w - padX * 2;
  const insetX = 10;
  const tickStartX = x + padX + insetX;
  const tickSpanW = Math.max(40, rulerW - insetX * 2);
  const stepW = tickSpanW / maxUnits;
  const rulerY = y + (objUnits > 0 ? 20 : 10);
  const rulerH = Math.min(30, h - 26);

  if (objUnits > 0) {
    const objX = tickStartX + startUnit * stepW;
    const objW = objUnits * stepW;
    fillHatchedRect(doc, objX, rulerY - 15, objW, 12, WS_COLORS.emeraldBg, WS_COLORS.emeraldStroke, '#10B981', true);
    const barText = hideMeasurement ? `${label}: ?` : `${label} (${objUnits} ${spec.unit})`;
    doc.font('Helvetica-Bold').fontSize(7);
    const barTextW = Math.ceil(doc.widthOfString(barText)) + 8;
    const textBoxW = Math.min(w - 4, Math.max(48, objW - 4, barTextW));
    const textX = Math.max(x + 2, Math.min(x + w - textBoxW - 2, objX + (objW - textBoxW) / 2));
    doc.rect(textX + 2, rulerY - 14, Math.max(10, textBoxW - 4), 10).fill(WS_COLORS.emeraldBg);
    doc
      .font('Helvetica-Bold')
      .fontSize(7)
      .fillColor(WS_COLORS.emeraldText)
      .text(barText, textX, rulerY - 12, {
        width: textBoxW,
        align: 'center',
        lineBreak: false,
      });
  }

  doc.rect(x + padX, rulerY, rulerW, rulerH).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberText);
  const tickH = Math.min(11, Math.max(5, rulerH * 0.38));
  const numY = rulerY + Math.min(rulerH - 9, tickH + 2.5);
  const numFont = rulerH < 24 ? 6.8 : 7.5;
  for (let u = 0; u <= maxUnits; u++) {
    const tx = tickStartX + u * stepW;
    doc.moveTo(tx, rulerY).lineTo(tx, rulerY + tickH).lineWidth(1.1).strokeColor(WS_COLORS.amberText).stroke();
    if (maxUnits <= 15 || u % 2 === 0 || u === maxUnits) {
      doc
        .font('Helvetica-Bold')
        .fontSize(numFont)
        .fillColor(WS_COLORS.amberText)
        .text(String(u), tx - 10, numY, { width: 20, align: 'center', lineBreak: false });
    }
  }
}

function drawK2Compare(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'k2-compare' }>,
  labels: PdfUiLabels
): void {
  if (spec.variant === 'ten-frames') {
    const labelA = sanitizeWorkspaceText(spec.labelA ?? labels.groupA);
    const labelB = sanitizeWorkspaceText(spec.labelB ?? labels.groupB);
    const valA = Math.max(0, Math.min(20, Math.round(spec.valueA ?? 0)));
    const valB = Math.max(0, Math.min(20, Math.round(spec.valueB ?? 0)));
    const needTwenty = valA > 10 || valB > 10;
    const frameCount = needTwenty ? 2 : 1;
    const rowsPerFrame = 2;
    const cols = 5;
    const gapBetweenGroups = 34;
    const sideW = (w - gapBetweenGroups - 16) / 2;
    const headerH = 13;
    const frameGap = 4;
    const availH = h - headerH - (frameCount - 1) * frameGap - 2;
    const cellSize = Math.min(18, Math.floor(availH / (frameCount * rowsPerFrame)), Math.floor(sideW / cols));
    const frameW = cols * cellSize;
    const frameH = rowsPerFrame * cellSize;

    const drawSide = (
      sx: number,
      label: string,
      val: number,
      fillColor: string,
      strokeColor: string,
      textColor: string,
      isGroupB: boolean
    ) => {
      const fx = sx + (sideW - frameW) / 2;
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(textColor)
        .text(label, sx, y + 1, { width: sideW, align: 'center', lineBreak: false });

      for (let f = 0; f < frameCount; f++) {
        const fy = y + headerH + f * (frameH + frameGap);
        doc.save();
        if (isGroupB) doc.dash(4, { space: 2 });
        doc.rect(fx, fy, frameW, frameH).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
        doc.undash();
        doc.restore();
        for (let r = 0; r < rowsPerFrame; r++) {
          for (let c = 0; c < cols; c++) {
            const slotIdx = f * 10 + r * cols + c;
            const cx = fx + c * cellSize;
            const cy = fy + r * cellSize;
            doc.rect(cx, cy, cellSize, cellSize).lineWidth(0.6).strokeColor(WS_COLORS.border).stroke();
            const midX = cx + cellSize / 2;
            const midY = cy + cellSize / 2;
            const rad = Math.max(3, cellSize * 0.34);
            if (slotIdx < val) {
              doc.circle(midX, midY, rad).fillAndStroke(fillColor, strokeColor);
              if (isGroupB) {
                doc
                  .moveTo(midX - rad * 0.45, midY)
                  .lineTo(midX + rad * 0.45, midY)
                  .moveTo(midX, midY - rad * 0.45)
                  .lineTo(midX, midY + rad * 0.45)
                  .lineWidth(0.9)
                  .strokeColor(WS_COLORS.white)
                  .stroke();
              } else {
                doc.circle(midX, midY, Math.max(1.2, rad * 0.28)).fill(WS_COLORS.amberBg);
              }
            } else {
              doc.save();
              doc.dash(1.5, { space: 1.5 }).circle(midX, midY, rad * 0.78).lineWidth(0.6).strokeColor(WS_COLORS.border).stroke();
              doc.undash();
              doc.restore();
            }
          }
        }
      }
    };

    const leftX = x + 8;
    const rightX = leftX + sideW + gapBetweenGroups;
    drawSide(leftX, labelA, valA, WS_COLORS.amberStroke, WS_COLORS.amberText, WS_COLORS.amberText, false);
    drawSide(rightX, labelB, valB, WS_COLORS.indigoStroke, WS_COLORS.indigoText, WS_COLORS.indigoText, true);

    const midX = x + w / 2;
    const midY = y + headerH + (frameCount * frameH) / 2;
    doc.save();
    doc.dash(2.5, { space: 2 }).circle(midX, midY, 10).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(WS_COLORS.ink)
      .text('?', midX - 8, midY - 4.5, { width: 16, align: 'center', lineBreak: false });
    return;
  }

  if (spec.variant === 'number-line') {
    const valA = Math.max(0, spec.valueA ?? 0);
    const valB = Math.max(0, spec.valueB ?? 0);
    const maxVal = Math.max(10, Math.ceil(Math.max(valA, valB) / 5) * 5);
    const padX = 24;
    const lineX1 = x + padX;
    const lineX2 = x + w - padX;
    const lineW = lineX2 - lineX1;
    const axisY = y + h * 0.62;
    const toX = (val: number) => lineX1 + (Math.max(0, Math.min(maxVal, val)) / maxVal) * lineW;

    doc.moveTo(lineX1 - 6, axisY).lineTo(lineX2 + 6, axisY).lineWidth(1.3).strokeColor(WS_COLORS.darkBorder).stroke();
    const labelStep = maxVal <= 12 ? 1 : maxVal <= 30 ? 5 : Math.ceil(maxVal / 10);
    const tickCount = maxVal <= 20 ? maxVal : 10;
    for (let i = 0; i <= tickCount; i++) {
      const val = (i / tickCount) * maxVal;
      const tx = lineX1 + (i / tickCount) * lineW;
      const isMajor = Math.abs(val % labelStep) < 1e-6 || i === 0 || i === tickCount;
      doc
        .moveTo(tx, axisY - (isMajor ? 6 : 3.5))
        .lineTo(tx, axisY + (isMajor ? 6 : 3.5))
        .lineWidth(isMajor ? 1.1 : 0.7)
        .strokeColor(WS_COLORS.darkBorder)
        .stroke();
      if (isMajor) {
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(WS_COLORS.muted)
          .text(String(Math.round(val)), tx - 14, axisY + 9, { width: 28, align: 'center', lineBreak: false });
      }
    }

    const labelA = sanitizeWorkspaceText(spec.labelA ?? String(valA));
    const labelB = sanitizeWorkspaceText(spec.labelB ?? String(valB));
    const pxA = toX(valA);
    const pxB = toX(valB);

    doc.font('Helvetica-Bold').fontSize(7.5);
    if (valA === valB) {
      doc.circle(pxA, axisY - 3.5, 3.6).fillAndStroke(WS_COLORS.amberStroke, WS_COLORS.ink);
      doc.circle(pxA, axisY + 3.5, 3.6).fillAndStroke(WS_COLORS.indigoStroke, WS_COLORS.ink);
      const combined = spec.labelA && spec.labelB ? `${labelA} & ${labelB}` : `A & B (${valA})`;
      const pillW = Math.max(52, Math.min(140, doc.widthOfString(combined) + 12));
      const pillX = Math.max(x + 2, Math.min(x + w - pillW - 2, pxA - pillW / 2));
      doc.roundedRect(pillX, axisY - 26, pillW, 14, 3).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(WS_COLORS.ink)
        .text(combined, pillX + 2, axisY - 22, { width: pillW - 4, align: 'center', lineBreak: false });
    } else {
      const pillWA = Math.max(32, Math.min(110, doc.widthOfString(labelA) + 10));
      const pillWB = Math.max(32, Math.min(110, doc.widthOfString(labelB) + 10));
      const close = Math.abs(pxA - pxB) < (pillWA + pillWB) / 2 + 6;
      const ayLabel = close ? axisY - 33 : axisY - 22;
      const byLabel = axisY - 20;
      const pillXA = Math.max(x + 2, Math.min(x + w - pillWA - 2, pxA - pillWA / 2));
      const pillXB = Math.max(x + 2, Math.min(x + w - pillWB - 2, pxB - pillWB / 2));

      doc.circle(pxA, axisY, 4).fillAndStroke(WS_COLORS.amberStroke, WS_COLORS.ink);
      doc.roundedRect(pillXA, ayLabel, pillWA, 13, 3).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(WS_COLORS.amberText)
        .text(labelA, pillXA + 2, ayLabel + 3, { width: pillWA - 4, align: 'center', lineBreak: false });

      doc.circle(pxB, axisY, 4).fillAndStroke(WS_COLORS.white, WS_COLORS.indigoStroke);
      doc.save();
      doc.dash(3, { space: 1.5 });
      doc.roundedRect(pillXB, byLabel, pillWB, 13, 3).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.indigoStroke);
      doc.undash();
      doc.restore();
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(WS_COLORS.indigoText)
        .text(labelB, pillXB + 2, byLabel + 3, { width: pillWB - 4, align: 'center', lineBreak: false });
    }
    return;
  }

  if (spec.variant === 'balance-eq') {
    const lhs = sanitizeWorkspaceText(spec.labelA ?? (spec.valueA !== undefined ? String(spec.valueA) : '?'));
    const rhs = sanitizeWorkspaceText(spec.labelB ?? (spec.valueB !== undefined ? String(spec.valueB) : '?'));
    const cx = x + w / 2;
    const beamY = y + h * 0.56;
    const panW = Math.min(130, w * 0.34);
    const panH = 22;
    const panGap = 44;

    // Fulcrum triangle
    doc
      .polygon([cx, beamY + 2], [cx - 12, beamY + 20], [cx + 12, beamY + 20])
      .fillAndStroke(WS_COLORS.slateBg, WS_COLORS.darkBorder);
    // Level beam
    doc
      .moveTo(cx - panGap / 2 - panW / 2, beamY)
      .lineTo(cx + panGap / 2 + panW / 2, beamY)
      .lineWidth(2)
      .strokeColor(WS_COLORS.darkBorder)
      .stroke();

    // Left pan
    const lx = cx - panGap / 2 - panW;
    doc.roundedRect(lx, beamY - panH - 4, panW, panH, 4).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor(WS_COLORS.amberText)
      .text(lhs, lx + 4, beamY - panH + 3, { width: panW - 8, align: 'center', lineBreak: false });

    // Right pan (dashed for B&W distinction)
    const rx = cx + panGap / 2;
    doc.save();
    doc.dash(3.5, { space: 2 });
    doc.roundedRect(rx, beamY - panH - 4, panW, panH, 4).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.indigoStroke);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor(WS_COLORS.indigoText)
      .text(rhs, rx + 4, beamY - panH + 3, { width: panW - 8, align: 'center', lineBreak: false });

    // Non-spoiling '?' pivot badge
    doc.save();
    doc.dash(2.5, { space: 2 }).circle(cx, beamY - panH / 2 - 4, 11).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor(WS_COLORS.ink)
      .text('?', cx - 8, beamY - panH / 2 - 8.5, { width: 16, align: 'center', lineBreak: false });
    return;
  }

  if (spec.variant === 'length-order') {
    const items = (
      spec.items && spec.items.length > 0
        ? spec.items
        : [
            { label: spec.labelA ?? 'Item A', units: spec.valueA ?? 1 },
            { label: spec.labelB ?? 'Item B', units: spec.valueB ?? 1 },
          ]
    ).slice(0, 5);
    const maxUnits = Math.max(1, ...items.map((it) => it.units));
    const labelW = 92;
    const barAreaX = x + labelW + 8;
    const barAreaW = Math.max(80, w - labelW - 24);
    const rowGap = 5;
    const rowH = Math.min(18, Math.max(11, (h - (items.length - 1) * rowGap - 4) / items.length));
    const fills = [WS_COLORS.amberBg, WS_COLORS.indigoBg, WS_COLORS.emeraldBg, WS_COLORS.slateBg];
    const strokes = [WS_COLORS.amberStroke, WS_COLORS.indigoStroke, WS_COLORS.emeraldStroke, WS_COLORS.darkBorder];

    items.forEach((it, idx) => {
      const ry = y + 2 + idx * (rowH + rowGap);
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(WS_COLORS.ink)
        .text(sanitizeWorkspaceText(it.label), x + 2, ry + rowH / 2 - 4, {
          width: labelW,
          align: 'right',
          lineBreak: false,
        });
      const bw = Math.max(8, (Math.max(0, it.units) / maxUnits) * barAreaW);
      const fill = fills[idx % fills.length];
      const stroke = strokes[idx % strokes.length];
      const segs = Number.isInteger(it.units) && it.units > 0 && it.units <= 15 ? it.units : 1;
      const segW = bw / segs;
      for (let s = 0; s < segs; s++) {
        doc.rect(barAreaX + s * segW, ry + 1, segW, rowH - 2).fillAndStroke(fill, stroke);
      }
    });
    return;
  }

  // 'weight-capacity'
  const labelA = sanitizeWorkspaceText(spec.labelA ?? 'Item A');
  const labelB = sanitizeWorkspaceText(spec.labelB ?? 'Item B');
  const unitLabel = spec.unitLabel ? ` ${sanitizeWorkspaceText(spec.unitLabel)}` : '';
  const valAText = spec.valueA !== undefined ? `${spec.valueA}${unitLabel}` : '';
  const valBText = spec.valueB !== undefined ? `${spec.valueB}${unitLabel}` : '';

  const cardGap = 32;
  const cardW = Math.min(180, (w - cardGap - 24) / 2);
  const cardH = Math.min(58, h - 10);
  const totalW = cardW * 2 + cardGap;
  const startX = x + (w - totalW) / 2;
  const cardY = y + (h - cardH) / 2;

  const drawCard = (cx: number, title: string, sub: string, fill: string, stroke: string, textCol: string, dashed = false) => {
    doc.save();
    if (dashed) doc.dash(4, { space: 2 });
    doc.roundedRect(cx, cardY, cardW, cardH, 5).fillAndStroke(fill, stroke);
    doc.undash();
    doc.restore();
    let titleSize = 8.5;
    doc.font('Helvetica-Bold').fontSize(titleSize);
    while (titleSize > 5.8 && doc.widthOfString(title) > cardW - 12) {
      titleSize -= 0.5;
      doc.fontSize(titleSize);
    }
    doc
      .fillColor(textCol)
      .text(title, cx + 6, cardY + 12, { width: cardW - 12, align: 'center', lineBreak: false });
    if (sub) {
      let subSize = 8;
      doc.font('Helvetica-Bold').fontSize(subSize);
      while (subSize > 5.8 && doc.widthOfString(sub) > cardW - 12) {
        subSize -= 0.5;
        doc.fontSize(subSize);
      }
      doc
        .fillColor(WS_COLORS.ink)
        .text(sub, cx + 6, cardY + 32, { width: cardW - 12, align: 'center', lineBreak: false });
    }
  };

  drawCard(startX, labelA, valAText, WS_COLORS.amberBg, WS_COLORS.amberStroke, WS_COLORS.amberText, false);
  drawCard(startX + cardW + cardGap, labelB, valBText, WS_COLORS.indigoBg, WS_COLORS.indigoStroke, WS_COLORS.indigoText, true);

  const midX = startX + cardW + cardGap / 2;
  const midY = cardY + cardH / 2;
  doc.save();
  doc.dash(2.5, { space: 2 }).circle(midX, midY, 10).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
  doc.undash();
  doc.restore();
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor(WS_COLORS.ink)
    .text('?', midX - 8, midY - 4.5, { width: 16, align: 'center', lineBreak: false });
}

function drawK2ShapeDiagram(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: Extract<PdfWorkspaceSpec, { kind: 'k2-shape-diagram' }>
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (spec.variant === 'flat-shape') {
    const shapeId = spec.shapeId ?? 'triangle';
    const r = Math.min(34, (h - 14) / 2, (w - 40) / 2);
    const rad = ((spec.rotationDeg ?? 0) * Math.PI) / 180;
    const rot = (px: number, py: number): [number, number] => [
      cx + px * Math.cos(rad) - py * Math.sin(rad),
      cy + px * Math.sin(rad) + py * Math.cos(rad),
    ];

    if (shapeId === 'circle') {
      doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
    } else if (shapeId === 'triangle') {
      const pts: Array<[number, number]> = [
        rot(0, -r),
        rot(-r * 0.866, r * 0.55),
        rot(r * 0.866, r * 0.55),
      ];
      doc.polygon(...pts).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
    } else if (shapeId === 'square') {
      const s = r * 0.72;
      const pts: Array<[number, number]> = [rot(-s, -s), rot(s, -s), rot(s, s), rot(-s, s)];
      doc.polygon(...pts).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
    } else if (shapeId === 'rectangle') {
      const rw = r * 0.95;
      const rh = r * 0.56;
      const pts: Array<[number, number]> = [rot(-rw, -rh), rot(rw, -rh), rot(rw, rh), rot(-rw, rh)];
      doc.polygon(...pts).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
    } else {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3 + rad;
        pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      doc.polygon(...pts).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
    }
    return;
  }

  if (spec.variant === 'solid-shape') {
    const shapeId = spec.shapeId ?? 'cube';
    const r = Math.min(32, (h - 14) / 2);

    if (shapeId === 'sphere') {
      doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
      doc.save();
      doc.dash(2.5, { space: 2 }).ellipse(cx, cy, r, r * 0.3).lineWidth(0.9).strokeColor(WS_COLORS.darkBorder).stroke();
      doc.undash();
      doc.restore();
      return;
    }

    if (shapeId === 'cone') {
      const baseY = cy + r * 0.62;
      const rx = r * 0.72;
      const ry = r * 0.24;
      const apexY = cy - r * 0.92;
      doc
        .polygon([cx, apexY], [cx - rx, baseY], [cx + rx, baseY])
        .fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
      doc.ellipse(cx, baseY, rx, ry).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.ink);
      return;
    }

    if (shapeId === 'cylinder') {
      const rx = r * 0.68;
      const ry = r * 0.22;
      const topY = cy - r * 0.62;
      const botY = cy + r * 0.62;
      doc.rect(cx - rx, topY, rx * 2, botY - topY).fill(WS_COLORS.indigoBg);
      doc.ellipse(cx, botY, rx, ry).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
      doc.moveTo(cx - rx, topY).lineTo(cx - rx, botY).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
      doc.moveTo(cx + rx, topY).lineTo(cx + rx, botY).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
      doc.ellipse(cx, topY, rx, ry).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.ink);
      return;
    }

    // cube
    const s = r * 0.62;
    const dx = s * 0.55;
    const dy = s * 0.45;
    const x0 = cx - s * 0.25;
    const y0 = cy + s * 0.2;
    // Top face
    doc
      .polygon([x0 - s, y0 - s], [x0 - s + dx, y0 - s - dy], [x0 + s + dx, y0 - s - dy], [x0 + s, y0 - s])
      .fillAndStroke(WS_COLORS.slateBg, WS_COLORS.ink);
    // Right face
    doc
      .polygon([x0 + s, y0 - s], [x0 + s + dx, y0 - s - dy], [x0 + s + dx, y0 + s - dy], [x0 + s, y0 + s])
      .fillAndStroke(WS_COLORS.border, WS_COLORS.ink);
    // Front face
    doc.rect(x0 - s, y0 - s, s * 2, s * 2).fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.ink);
    return;
  }

  if (spec.variant === 'position') {
    const subject = sanitizeWorkspaceText(spec.subjectLabel ?? 'Object A');
    const anchor = sanitizeWorkspaceText(spec.anchorLabel ?? 'Object B');
    const boxW = Math.min(w - 12, 290);
    const boxH = Math.min(h - 10, 74);
    const bx = x + (w - boxW) / 2;
    const by = y + (h - boxH) / 2;
    doc.roundedRect(bx, by, boxW, boxH, 5).fillAndStroke(WS_COLORS.sand, WS_COLORS.border);

    const pillW = Math.min(110, (boxW - 44) / 2);
    const pillH = 22;
    const pillY = by + (boxH - pillH) / 2;
    doc.roundedRect(bx + 10, pillY, pillW, pillH, 4).fillAndStroke(WS_COLORS.amberBg, WS_COLORS.amberStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(WS_COLORS.amberText)
      .text(subject, bx + 12, pillY + 7, { width: pillW - 4, align: 'center', lineBreak: false });

    doc.save();
    doc.dash(2.5, { space: 2 }).circle(cx, cy, 10).fillAndStroke(WS_COLORS.white, WS_COLORS.darkBorder);
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor(WS_COLORS.ink)
      .text('?', cx - 8, cy - 4.5, { width: 16, align: 'center', lineBreak: false });

    doc
      .roundedRect(bx + boxW - pillW - 10, pillY, pillW, pillH, 4)
      .fillAndStroke(WS_COLORS.indigoBg, WS_COLORS.indigoStroke);
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(WS_COLORS.indigoText)
      .text(anchor, bx + boxW - pillW - 8, pillY + 7, { width: pillW - 4, align: 'center', lineBreak: false });
    return;
  }

  if (spec.variant === 'shape-puzzle') {
    const target = (spec.targetName ?? '').toLowerCase();
    const r = Math.min(34, (h - 16) / 2);
    doc.save();
    doc.dash(4, { space: 3 }).lineWidth(1.3);
    if (target.includes('circle') || target.includes('círcul') || target.includes('circul')) {
      doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.indigoStroke);
    } else if (target.includes('triangle') || target.includes('triángul') || target.includes('triangul')) {
      doc
        .polygon([cx, cy - r], [cx - r * 0.9, cy + r * 0.65], [cx + r * 0.9, cy + r * 0.65])
        .fillAndStroke(WS_COLORS.slateBg, WS_COLORS.indigoStroke);
    } else if (target.includes('hexagon') || target.includes('hexágon') || target.includes('hexagono')) {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      doc.polygon(...pts).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.indigoStroke);
    } else if (target.includes('square') || target.includes('cuadrad')) {
      const s = r * 0.8;
      doc.rect(cx - s, cy - s, s * 2, s * 2).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.indigoStroke);
    } else {
      const rw = Math.min(54, (w - 30) / 2);
      const rh = Math.min(28, (h - 20) / 2);
      doc.rect(cx - rw, cy - rh, rw * 2, rh * 2).fillAndStroke(WS_COLORS.slateBg, WS_COLORS.indigoStroke);
    }
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor(WS_COLORS.indigoText)
      .text('?', cx - 10, cy - 5, { width: 20, align: 'center', lineBreak: false });
    return;
  }

  // 'equal-shares'
  const shares = spec.shares ?? 2;
  const shareShape = spec.shareShape ?? 'circle';
  if (shareShape === 'circle') {
    const r = Math.min(34, (h - 16) / 2);
    doc.circle(cx, cy, r).fillAndStroke(WS_COLORS.white, WS_COLORS.ink);
    if (shares === 2) {
      doc.moveTo(cx, cy - r).lineTo(cx, cy + r).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
    } else if (shares === 3) {
      for (let i = 0; i < 3; i++) {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
        doc
          .moveTo(cx, cy)
          .lineTo(cx + r * Math.cos(ang), cy + r * Math.sin(ang))
          .lineWidth(1.2)
          .strokeColor(WS_COLORS.ink)
          .stroke();
      }
    } else {
      doc.moveTo(cx, cy - r).lineTo(cx, cy + r).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
      doc.moveTo(cx - r, cy).lineTo(cx + r, cy).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
    }
  } else {
    const bw = shareShape === 'square' ? Math.min(62, h - 18) : Math.min(108, w - 36);
    const bh = shareShape === 'square' ? bw : Math.min(54, h - 20);
    const bx = x + (w - bw) / 2;
    const by = y + (h - bh) / 2;
    doc.rect(bx, by, bw, bh).fillAndStroke(WS_COLORS.white, WS_COLORS.ink);
    if (shares === 2) {
      doc.moveTo(bx + bw / 2, by).lineTo(bx + bw / 2, by + bh).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
    } else if (shares === 3) {
      doc.moveTo(bx + bw / 3, by).lineTo(bx + bw / 3, by + bh).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
      doc.moveTo(bx + (2 * bw) / 3, by).lineTo(bx + (2 * bw) / 3, by + bh).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
    } else {
      doc.moveTo(bx + bw / 2, by).lineTo(bx + bw / 2, by + bh).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
      doc.moveTo(bx, by + bh / 2).lineTo(bx + bw, by + bh / 2).lineWidth(1.2).strokeColor(WS_COLORS.ink).stroke();
    }
  }
}

const SPLIT_LAYOUT_KINDS = new Set<PdfWorkspaceSpec['kind']>([
  'coordinate-plane',
  'area-model',
  'decimals-add-sub',
  'hundredths-grid',
  'unit-grid',
  'shape-diagram',
  'k2-shape-diagram',
  'protractor',
  'angle-diagram',
  'clock',
  'clock-face',
  'number-bond',
  'beaker',
  'scale',
  'volume-prism',
  'conversion-table',
  'scaled-graph',
]);

export function drawWorkspaceArea(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  height: number,
  workspace: PdfWorkspaceSpec,
  opts?: { language?: PdfLanguage }
): void {
  const lang: PdfLanguage = opts?.language === 'es' ? 'es' : 'en';
  const labels = getPdfLabels(lang);

  doc.save();
  doc.roundedRect(x, y, width, height, 4).fillAndStroke(WS_COLORS.white, WS_COLORS.border);

  // Clip strictly inside the rounded box so no drawing can ever escape
  doc.rect(x + 2, y + 2, width - 4, height - 4).clip();

  const isCompactWidth = width < 320;
  const isSplit = !isCompactWidth && SPLIT_LAYOUT_KINDS.has(workspace.kind);
  const drawX = isCompactWidth ? x + 6 : x + 8;
  const drawY = isCompactWidth ? y + 4 : y + 6;
  const drawW = isCompactWidth ? width - 12 : isSplit ? Math.floor(width * 0.62) : width - 16;
  const drawH = isCompactWidth ? height - 20 : isSplit ? height - 12 : height - 24;

  switch (workspace.kind) {
    case 'box-division':
      drawBoxDivision(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'decimals-divide':
      drawDecimalsDivide(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'decimals-add-sub':
      drawDecimalsAddSub(doc, drawX, drawY, drawW, drawH, workspace, lang);
      break;
    case 'area-model':
      drawAreaModel(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'coordinate-plane':
      drawCoordinatePlane(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'number-line':
      drawNumberLine(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'fraction-bars':
      drawFractionBars(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'tape-diagram':
      drawTapeDiagram(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'hundredths-grid':
      drawHundredthsGrid(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'place-value-table':
      drawPlaceValueTable(doc, drawX, drawY, drawW, drawH, workspace, lang);
      break;
    case 'unit-grid':
      drawUnitGrid(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'shape-diagram':
      drawShapeDiagram(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'protractor':
      drawProtractor(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'angle-diagram':
      drawAngleDiagram(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'clock':
      drawClock(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'ruler':
      drawRuler(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'line-plot':
      drawLinePlot(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'beaker':
      drawBeaker(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'scale':
      drawScale(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'volume-prism':
      drawVolumePrism(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'conversion-table':
      drawConversionTable(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'multiples-strip':
      drawMultiplesStrip(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'scaled-graph':
      drawScaledGraph(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'ten-frame':
      drawTenFrame(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'number-bond':
      drawNumberBond(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'base-ten-chart':
      drawBaseTenChart(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'open-number-line':
      drawOpenNumberLine(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'coin-tray':
      drawCoinTray(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'clock-face':
      drawClockFace(doc, drawX, drawY, drawW, drawH, workspace);
      break;
    case 'ruler-measure':
      drawRulerMeasure(doc, drawX, drawY, drawW, drawH, workspace, lang);
      break;
    case 'k2-compare':
      drawK2Compare(doc, drawX, drawY, drawW, drawH, workspace, labels);
      break;
    case 'k2-shape-diagram':
      drawK2ShapeDiagram(doc, drawX, drawY, drawW, drawH, workspace);
      break;
  }

  if (isSplit) {
    const divX = x + drawW + 14;
    doc.save();
    doc.dash(3, { space: 2 }).moveTo(divX, y + 6).lineTo(divX, y + height - 6).lineWidth(0.6).strokeColor(WS_COLORS.border).stroke();
    doc.undash();
    doc.restore();
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(WS_COLORS.soft)
      .text(labels.showYourThinking, divX + 8, y + 8, { width: width - drawW - 28, lineBreak: false });
    drawAnswerLine(doc, divX + 8, y + height - 16, width - drawW - 28, false, labels);
  } else if (isCompactWidth) {
    const ansW = Math.min(130, width - 12);
    drawAnswerLine(doc, x + width - ansW - 6, y + height - 14, ansW, true, labels);
  } else {
    drawAnswerLine(doc, x + width - 172, y + height - 15, 162, false, labels);
  }

  doc.restore();
}
