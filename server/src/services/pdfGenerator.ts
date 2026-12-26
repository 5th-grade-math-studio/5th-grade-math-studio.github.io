import PDFDocument from 'pdfkit';
import type { PdfWorksheetRequest, PdfWorkspaceSpec } from '../schemas.js';
import { formatPdfGradeLabel, getPdfLabels, type PdfLanguage, type PdfUiLabels } from './pdfLabels.js';
import { drawWorkspaceArea, getWorkspaceHeight } from './pdfWorkspaces.js';

const drawWorkspaceAreaWithOpts: (
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  height: number,
  workspace: PdfWorkspaceSpec,
  opts?: { language?: PdfLanguage }
) => void = drawWorkspaceArea;

const PAGE_WIDTH = 612; // US Letter width in pt
const PAGE_HEIGHT = 792; // US Letter height in pt
const MARGIN = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const FOOTER_Y = PAGE_HEIGHT - 30;

const COLORS = {
  teal: '#0F766E',
  tealLight: '#CCFBF1',
  ink: '#1E293B',
  muted: '#475569',
  soft: '#64748B',
  border: '#CBD5E1',
  warmBorder: '#DFD7CB',
  sand: '#F5F1EA',
  emeraldBg: '#D1FAE5',
  emeraldBorder: '#10B981',
  emeraldText: '#065F46',
  indigoBg: '#E0E7FF',
  indigoText: '#3730A3',
  gridLine: '#E2E8F0',
  white: '#FFFFFF',
};

function sanitizePdfText(text: string): string {
  // Helvetica in PDFKit supports Latin-1 / WinAnsi cleanly; normalize NFD combining accents to NFC first, then map common math Unicode glyphs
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

function drawFooter(doc: PDFKit.PDFDocument, pageNumber: number, labels: PdfUiLabels): void {
  doc.save();
  doc
    .moveTo(MARGIN, FOOTER_Y - 6)
    .lineTo(PAGE_WIDTH - MARGIN, FOOTER_Y - 6)
    .lineWidth(0.5)
    .strokeColor(COLORS.warmBorder)
    .stroke();
  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor(COLORS.soft)
    .text(
      sanitizePdfText(
        `Elementary Math (elementarymath.org)  |  ${labels.footerPrivacy}  |  ${labels.footerPage} ${pageNumber}`
      ),
      MARGIN,
      FOOTER_Y,
      { width: CONTENT_WIDTH, align: 'center', lineBreak: false }
    );
  doc.restore();
}

function drawWorkArea(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  height: number,
  workStyle: 'box' | 'grid' | 'lines',
  labels: PdfUiLabels
): void {
  doc.save();
  doc.roundedRect(x, y, width, height, 4).fillAndStroke(COLORS.white, COLORS.border);

  if (workStyle === 'grid') {
    const step = 14;
    doc.lineWidth(0.4).strokeColor(COLORS.gridLine);
    for (let gx = x + step; gx < x + width - 2; gx += step) {
      doc.moveTo(gx, y + 1).lineTo(gx, y + height - 1).stroke();
    }
    for (let gy = y + step; gy < y + height - 2; gy += step) {
      doc.moveTo(x + 1, gy).lineTo(x + width - 1, gy).stroke();
    }
  } else if (workStyle === 'lines') {
    doc.lineWidth(0.5).strokeColor(COLORS.border);
    const lineCount = Math.max(2, Math.floor((height - 20) / 16));
    for (let i = 1; i <= lineCount; i++) {
      const ly = y + i * 16;
      if (ly < y + height - 16) {
        doc.moveTo(x + 10, ly).lineTo(x + width - 10, ly).stroke();
      }
    }
  }

  const isCompact = width < 320;
  const ansW = isCompact ? Math.min(130, width - 12) : Math.min(162, width - 12);
  doc
    .font('Helvetica-Bold')
    .fontSize(isCompact ? 7.5 : 8)
    .fillColor(COLORS.muted)
    .text(isCompact ? labels.answerLineCompact : labels.answerLineWide, x + width - ansW - 6, y + height - (isCompact ? 14 : 15), {
      width: ansW,
      align: 'right',
      lineBreak: false,
    });
  doc.restore();
}

function fitTextToMaxHeight(
  doc: PDFKit.PDFDocument,
  text: string,
  font: string,
  fontSize: number,
  width: number,
  maxHeight: number
): string {
  doc.font(font).fontSize(fontSize);
  if (doc.heightOfString(text, { width }) <= maxHeight) return text;
  let lo = 0;
  let hi = text.length;
  let best = '';
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const candidate = mid >= text.length ? text : `${text.slice(0, mid).trimEnd()}...`;
    if (doc.heightOfString(candidate, { width }) <= maxHeight) {
      best = candidate;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best || '...';
}

interface StudentLayoutTier {
  hdrFont: number;
  stdFont: number;
  promptFont: number;
  choicesFont: number;
  padX: number;
  padTop: number;
  padBot: number;
  rowGap: number;
  wsScale: number;
  fallbackWorkH: number;
}

const STUDENT_TIERS: readonly StudentLayoutTier[] = [
  { hdrFont: 7.5, stdFont: 7.2, promptFont: 9.0, choicesFont: 8.0, padX: 9, padTop: 6, padBot: 6, rowGap: 9, wsScale: 1.0, fallbackWorkH: 74 },
  { hdrFont: 7.0, stdFont: 6.7, promptFont: 8.2, choicesFont: 7.3, padX: 8, padTop: 5, padBot: 5, rowGap: 6, wsScale: 0.85, fallbackWorkH: 58 },
  { hdrFont: 6.6, stdFont: 6.3, promptFont: 7.5, choicesFont: 6.7, padX: 7, padTop: 4, padBot: 4, rowGap: 5, wsScale: 0.72, fallbackWorkH: 50 },
  { hdrFont: 6.2, stdFont: 5.9, promptFont: 6.8, choicesFont: 6.1, padX: 6, padTop: 3.5, padBot: 3.5, rowGap: 4, wsScale: 0.58, fallbackWorkH: 44 },
];

interface KeyLayoutTier {
  hdrFont: number;
  badgeFont: number;
  promptFont: number;
  noteFont: number;
  padX: number;
  padTop: number;
  padBot: number;
  rowGap: number;
}

const KEY_TIERS: readonly KeyLayoutTier[] = [
  { hdrFont: 8.2, badgeFont: 8.0, promptFont: 8.2, noteFont: 7.8, padX: 9, padTop: 6, padBot: 6, rowGap: 8 },
  { hdrFont: 7.5, badgeFont: 7.4, promptFont: 7.6, noteFont: 7.2, padX: 8, padTop: 5, padBot: 5, rowGap: 6 },
  { hdrFont: 7.0, badgeFont: 6.9, promptFont: 7.1, noteFont: 6.7, padX: 7, padTop: 4, padBot: 4, rowGap: 5 },
  { hdrFont: 6.4, badgeFont: 6.3, promptFont: 6.5, noteFont: 6.2, padX: 6, padTop: 3.5, padBot: 3.5, rowGap: 4 },
];

export function generateWorksheetPdf(spec: PdfWorksheetRequest): Promise<Buffer> {
  const lang: PdfLanguage = spec.language === 'es' ? 'es' : 'en';
  const labels = getPdfLabels(lang);
  const gradeLabel = formatPdfGradeLabel(spec.grade, lang);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: MARGIN, left: MARGIN, right: MARGIN, bottom: 16 },
      bufferPages: true,
      info: {
        Title: sanitizePdfText(spec.title),
        Author: 'Elementary Math (elementarymath.org)',
        Subject: sanitizePdfText(`${gradeLabel} ${labels.subjectSuffix}`),
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const hasVocab = Boolean(spec.vocab && spec.vocab.length > 0);
    const isCompactPage1 = spec.problems.length >= 5 || hasVocab;
    const isTwoCol = spec.problems.length >= 2;
    const colGap = 10;
    const colWidth = isTwoCol ? (CONTENT_WIDTH - colGap) / 2 : CONTENT_WIDTH;
    const availableMaxY = FOOTER_Y - 14;

    let y = MARGIN;

    // Top teal accent strip
    doc.rect(MARGIN, y, CONTENT_WIDTH, isCompactPage1 ? 4 : 5).fill(COLORS.teal);
    y += isCompactPage1 ? 8 : 12;

    // Student header row
    const titleWidth = CONTENT_WIDTH - 175;
    const titleFontSize = isCompactPage1 ? (spec.title.length > 52 ? 11.5 : 13) : 15;
    const subtitleFontSize = isCompactPage1 ? 7.8 : 8.5;
    doc
      .font('Helvetica-Bold')
      .fontSize(titleFontSize)
      .fillColor(COLORS.ink)
      .text(sanitizePdfText(spec.title), MARGIN, y, { width: titleWidth });
    const titleBottom = doc.y;

    doc
      .font('Helvetica-Bold')
      .fontSize(isCompactPage1 ? 8.5 : 9)
      .fillColor(COLORS.ink)
      .text(labels.nameField, PAGE_WIDTH - MARGIN - 175, y + 1, {
        width: 175,
        align: 'right',
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(isCompactPage1 ? 8.5 : 9)
      .fillColor(COLORS.ink)
      .text(labels.dateField, PAGE_WIDTH - MARGIN - 175, y + (isCompactPage1 ? 14 : 18), {
        width: 175,
        align: 'right',
      });

    doc
      .font('Helvetica')
      .fontSize(subtitleFontSize)
      .fillColor(COLORS.muted)
      .text(sanitizePdfText(spec.subtitle), MARGIN, titleBottom + 1.5, { width: titleWidth });
    y = Math.max(doc.y, y + (isCompactPage1 ? 26 : 34)) + (isCompactPage1 ? 5 : 8);

    // Metadata badge strip
    const badges: string[] = [gradeLabel];
    if (spec.themeLabel) badges.push(`${labels.themePrefix} ${spec.themeLabel}`);
    if (spec.readingLevelLabel) badges.push(`${labels.levelPrefix} ${spec.readingLevelLabel}`);
    if (spec.language === 'es' && labels.languageBadge) badges.push(labels.languageBadge);

    const badgeFontSize = isCompactPage1 ? 7.0 : 7.5;
    const badgeH = isCompactPage1 ? 13 : 15;
    const badgePadX = isCompactPage1 ? 5 : 6;
    let bx = MARGIN;
    for (const rawBadge of badges) {
      const badge = sanitizePdfText(rawBadge);
      doc.font('Helvetica-Bold').fontSize(badgeFontSize);
      const bw = Math.min(CONTENT_WIDTH, doc.widthOfString(badge) + badgePadX * 2);
      if (bx > MARGIN && bx + bw > MARGIN + CONTENT_WIDTH) {
        bx = MARGIN;
        y += badgeH + 3;
      }
      doc.roundedRect(bx, y, bw, badgeH, 6.5).fillAndStroke(COLORS.indigoBg, COLORS.indigoBg);
      doc.fillColor(COLORS.indigoText).text(badge, bx + badgePadX, y + (isCompactPage1 ? 3 : 4), {
        width: bw - badgePadX * 2,
        lineBreak: false,
      });
      bx += bw + 5;
    }
    y += badgeH + (isCompactPage1 ? 4 : 7);

    // Directions banner
    const directionsText = sanitizePdfText(spec.directions);
    const dirFontSize = isCompactPage1 ? (directionsText.length > 220 ? 7.2 : 7.8) : 8.5;
    doc.font('Helvetica').fontSize(dirFontSize);
    const dirPadY = isCompactPage1 ? 4 : 6;
    const dirHeight = doc.heightOfString(directionsText, { width: CONTENT_WIDTH - 16 }) + dirPadY * 2;
    doc.roundedRect(MARGIN, y, CONTENT_WIDTH, dirHeight, 5).fillAndStroke(COLORS.sand, COLORS.warmBorder);
    doc.fillColor(COLORS.ink).text(directionsText, MARGIN + 8, y + dirPadY, { width: CONTENT_WIDTH - 16 });
    y += dirHeight + (isCompactPage1 ? 5 : 9);

    // Optional Math Vocabulary Box (compact 2-column grid when >= 2 items)
    if (spec.vocab && spec.vocab.length > 0) {
      const vocabItems = spec.vocab.map(
        (v) => `${sanitizePdfText(v.term)}: ${sanitizePdfText(v.definition)}`
      );
      const vocabFontSize = spec.vocab.length >= 5 || spec.problems.length >= 7 ? 6.7 : 7.2;
      doc.font('Helvetica').fontSize(vocabFontSize);

      if (vocabItems.length >= 2) {
        const vColGap = 10;
        const vColW = (CONTENT_WIDTH - 20 - vColGap) / 2;
        const vRows: Array<[string, string | undefined]> = [];
        for (let i = 0; i < vocabItems.length; i += 2) {
          vRows.push([vocabItems[i], vocabItems[i + 1]]);
        }
        const vRowHeights = vRows.map(([left, right]) => {
          const lh = doc.heightOfString(left, { width: vColW });
          const rh = right ? doc.heightOfString(right, { width: vColW }) : 0;
          return Math.max(lh, rh) + 2;
        });
        const totalVocabH = vRowHeights.reduce((s, h) => s + h, 0);
        const boxHeight = totalVocabH + 17;
        doc.roundedRect(MARGIN, y, CONTENT_WIDTH, boxHeight, 5).fillAndStroke('#F0FDFA', '#5EEAD4');
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(COLORS.teal)
          .text(labels.mathWordsBanner, MARGIN + 10, y + 4);

        let vy = y + 14;
        doc.font('Helvetica').fontSize(vocabFontSize).fillColor(COLORS.ink);
        vRows.forEach(([left, right], rIdx) => {
          doc.text(left, MARGIN + 10, vy, { width: vColW });
          if (right) {
            doc.text(right, MARGIN + 10 + vColW + vColGap, vy, { width: vColW });
          }
          vy += vRowHeights[rIdx];
        });
        y += boxHeight + 5;
      } else {
        const line = vocabItems[0];
        const lineH = doc.heightOfString(line, { width: CONTENT_WIDTH - 20 });
        const boxHeight = lineH + 18;
        doc.roundedRect(MARGIN, y, CONTENT_WIDTH, boxHeight, 5).fillAndStroke('#F0FDFA', '#5EEAD4');
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(COLORS.teal)
          .text(labels.mathWordsBanner, MARGIN + 10, y + 4);
        doc
          .font('Helvetica')
          .fontSize(vocabFontSize)
          .fillColor(COLORS.ink)
          .text(line, MARGIN + 10, y + 14, { width: CONTENT_WIDTH - 20 });
        y += boxHeight + 5;
      }
    }

    // Measure & lay out Page 1 problem cards in 2-column grid (1-col for single problem)
    const remainingBudget = Math.max(80, availableMaxY - y);
    const problemPairs: Array<Array<{ problem: PdfWorksheetRequest['problems'][number]; index: number }>> = [];
    if (!isTwoCol) {
      problemPairs.push([{ problem: spec.problems[0], index: 0 }]);
    } else {
      for (let i = 0; i < spec.problems.length; i += 2) {
        const rowItems = [{ problem: spec.problems[i], index: i }];
        if (i + 1 < spec.problems.length) {
          rowItems.push({ problem: spec.problems[i + 1], index: i + 1 });
        }
        problemPairs.push(rowItems);
      }
    }

    interface MeasuredStudentCard {
      problem: PdfWorksheetRequest['problems'][number];
      index: number;
      unitText: string;
      stdText: string;
      stdW: number;
      unitW: number;
      headerH: number;
      promptText: string;
      promptHeight: number;
      choicesText: string | null;
      choicesHeight: number;
      workHeight: number;
      cardHeight: number;
    }

    const measureStudentCards = (tier: StudentLayoutTier) => {
      const innerW = colWidth - tier.padX * 2;
      const rows = problemPairs.map((pair) => {
        const cards: MeasuredStudentCard[] = pair.map(({ problem, index }) => {
          const unitText = sanitizePdfText(`#${index + 1}  |  ${problem.unitLabel}`);
          const stdText = sanitizePdfText(problem.standard);
          doc.font('Helvetica-Bold').fontSize(tier.stdFont);
          const stdW = Math.min(Math.floor(innerW * 0.36), Math.ceil(doc.widthOfString(stdText)) + 4);
          const unitW = Math.max(60, innerW - stdW - 6);
          const stdH = doc.heightOfString(stdText, { width: stdW });
          doc.font('Helvetica-Bold').fontSize(tier.hdrFont);
          const unitH = doc.heightOfString(unitText, { width: unitW });
          const headerH = Math.max(12, Math.ceil(Math.max(unitH, stdH)) + 3);

          const promptText = sanitizePdfText(problem.prompt);
          doc.font('Helvetica').fontSize(tier.promptFont);
          const promptHeight = doc.heightOfString(promptText, { width: innerW });

          const choicesText =
            problem.choices && problem.choices.length > 0
              ? problem.choices.map((c) => `[ ] ${sanitizePdfText(c)}`).join(isTwoCol ? '   ' : '     ')
              : null;
          doc.font('Helvetica-Bold').fontSize(tier.choicesFont);
          const choicesHeight = choicesText
            ? doc.heightOfString(choicesText, { width: innerW }) + 4
            : 0;

          const baseWorkH = problem.workspace
            ? getWorkspaceHeight(problem.workspace)
            : tier.fallbackWorkH;
          const workHeight = problem.workspace
            ? Math.max(54, Math.round(baseWorkH * tier.wsScale))
            : Math.max(40, Math.round(tier.fallbackWorkH * (tier.wsScale < 1 ? 0.92 : 1)));

          const cardHeight = tier.padTop + headerH + promptHeight + 3 + choicesHeight + 2 + workHeight + tier.padBot;
          return {
            problem,
            index,
            unitText,
            stdText,
            stdW,
            unitW,
            headerH,
            promptText,
            promptHeight,
            choicesText,
            choicesHeight,
            workHeight,
            cardHeight,
          };
        });
        const rowHeight = Math.max(...cards.map((c) => c.cardHeight));
        return { cards, rowHeight };
      });
      const totalGaps = Math.max(0, rows.length - 1) * tier.rowGap;
      const totalH = rows.reduce((s, r) => s + r.rowHeight, 0) + totalGaps;
      return { rows, totalH };
    };

    const startTierIdx = spec.problems.length <= 4 && !hasVocab ? 0 : spec.problems.length <= 6 ? 1 : 2;
    let chosenTier = STUDENT_TIERS[STUDENT_TIERS.length - 1];
    let measured = measureStudentCards(chosenTier);
    for (let t = startTierIdx; t < STUDENT_TIERS.length; t++) {
      const candTier = STUDENT_TIERS[t];
      const candMeasured = measureStudentCards(candTier);
      if (candMeasured.totalH <= remainingBudget) {
        chosenTier = candTier;
        measured = candMeasured;
        break;
      }
      if (t === STUDENT_TIERS.length - 1) {
        chosenTier = candTier;
        measured = candMeasured;
      }
    }

    // If worst-case payload still exceeds remainingBudget, scale workHeight (then trim extreme prompts if needed) so Page 1 NEVER overflows
    if (measured.totalH > remainingBudget) {
      const totalGaps = Math.max(0, measured.rows.length - 1) * chosenTier.rowGap;
      const availForRows = remainingBudget - totalGaps;
      const minWorkH = 44;
      const rowReducibles = measured.rows.map((row) => {
        const textOnlyH = Math.max(
          ...row.cards.map(
            (c) => chosenTier.padTop + c.headerH + c.promptHeight + 3 + c.choicesHeight + 2 + chosenTier.padBot
          )
        );
        return Math.max(0, row.rowHeight - (textOnlyH + minWorkH));
      });
      const totalReducible = rowReducibles.reduce((s, r) => s + r, 0);
      const currentTotal = measured.rows.reduce((s, r) => s + r.rowHeight, 0);
      const excess = currentTotal - availForRows;
      if (excess > 0 && totalReducible > 0) {
        const ratio = Math.min(1, excess / totalReducible);
        measured.rows.forEach((row, rIdx) => {
          const trim = Math.min(rowReducibles[rIdx], Math.ceil(rowReducibles[rIdx] * ratio));
          if (trim > 0) {
            row.rowHeight -= trim;
            for (const card of row.cards) {
              const cardTextH =
                chosenTier.padTop + card.headerH + card.promptHeight + 3 + card.choicesHeight + 2 + chosenTier.padBot;
              card.workHeight = Math.max(minWorkH, row.rowHeight - cardTextH);
              card.cardHeight = row.rowHeight;
            }
          }
        });
      }

      // Final safeguard for synthetic extreme 8 x 600-char prompts + 6 x 200-char vocab
      const currentTotalAfterWork = measured.rows.reduce((s, r) => s + r.rowHeight, 0);
      if (currentTotalAfterWork > availForRows) {
        const maxRowH = Math.floor(availForRows / measured.rows.length);
        for (const row of measured.rows) {
          if (row.rowHeight <= maxRowH) continue;
          row.rowHeight = maxRowH;
          for (const card of row.cards) {
            const fixedH = chosenTier.padTop + card.headerH + 3 + card.choicesHeight + 2 + minWorkH + chosenTier.padBot;
            const maxPromptH = Math.max(18, maxRowH - fixedH);
            card.promptText = fitTextToMaxHeight(
              doc,
              card.promptText,
              'Helvetica',
              chosenTier.promptFont,
              colWidth - chosenTier.padX * 2,
              maxPromptH
            );
            doc.font('Helvetica').fontSize(chosenTier.promptFont);
            card.promptHeight = doc.heightOfString(card.promptText, { width: colWidth - chosenTier.padX * 2 });
            card.workHeight = Math.max(
              minWorkH,
              maxRowH - (chosenTier.padTop + card.headerH + card.promptHeight + 3 + card.choicesHeight + 2 + chosenTier.padBot)
            );
            card.cardHeight = maxRowH;
          }
        }
      }
    }

    // Draw Page 1 student cards
    const innerW = colWidth - chosenTier.padX * 2;
    for (const row of measured.rows) {
      row.cards.forEach((card, cIdx) => {
        const cardX = MARGIN + cIdx * (colWidth + colGap);
        const cardH = row.rowHeight;

        doc.roundedRect(cardX, y, colWidth, cardH, 6).lineWidth(0.9).strokeColor(COLORS.border).stroke();

        // Card header strip
        doc
          .font('Helvetica-Bold')
          .fontSize(chosenTier.hdrFont)
          .fillColor(COLORS.muted)
          .text(card.unitText, cardX + chosenTier.padX, y + chosenTier.padTop, {
            width: card.unitW,
          });
        doc
          .font('Helvetica-Bold')
          .fontSize(chosenTier.stdFont)
          .fillColor(COLORS.soft)
          .text(card.stdText, cardX + colWidth - chosenTier.padX - card.stdW, y + chosenTier.padTop, {
            width: card.stdW,
            align: 'right',
          });

        let cy = y + chosenTier.padTop + card.headerH;
        doc
          .font('Helvetica')
          .fontSize(chosenTier.promptFont)
          .fillColor(COLORS.ink)
          .text(card.promptText, cardX + chosenTier.padX, cy, { width: innerW });
        cy = y + chosenTier.padTop + card.headerH + card.promptHeight + 3;

        if (card.choicesText) {
          doc
            .font('Helvetica-Bold')
            .fontSize(chosenTier.choicesFont)
            .fillColor(COLORS.ink)
            .text(card.choicesText, cardX + chosenTier.padX, cy, { width: innerW });
          cy += card.choicesHeight;
        }

        const wsY = cy + 2;
        const wsH = Math.max(40, y + cardH - chosenTier.padBot - wsY);
        if (card.problem.workspace) {
          drawWorkspaceAreaWithOpts(
            doc,
            cardX + chosenTier.padX,
            wsY,
            innerW,
            wsH,
            card.problem.workspace,
            { language: lang }
          );
        } else {
          drawWorkArea(doc, cardX + chosenTier.padX, wsY, innerW, wsH, card.problem.workStyle, labels);
        }
      });
      y += row.rowHeight + chosenTier.rowGap;
    }

    drawFooter(doc, 1, labels);

    // Optional Teacher Answer Key on Page 2 (strict 2-page guarantee)
    if (spec.includeAnswerKey !== false) {
      doc.addPage();
      y = MARGIN;

      const isCompactKey = spec.problems.length >= 5;
      doc.rect(MARGIN, y, CONTENT_WIDTH, isCompactKey ? 4 : 5).fill(COLORS.emeraldBorder);
      y += isCompactKey ? 8 : 12;

      doc
        .font('Helvetica-Bold')
        .fontSize(isCompactKey ? 13 : 15)
        .fillColor(COLORS.ink)
        .text(sanitizePdfText(`${labels.answerKeyPrefix}${spec.title}`), MARGIN, y, {
          width: CONTENT_WIDTH,
        });
      y = doc.y + 2;
      const customKeySubtitle = spec.answerKeySubtitle?.trim();
      const keySubtitleText = customKeySubtitle
        ? sanitizePdfText(customKeySubtitle)
        : sanitizePdfText(`Elementary Math  |  ${gradeLabel}  |  ${labels.defaultKeyNotes}`);
      doc
        .font('Helvetica')
        .fontSize(isCompactKey ? 8 : 8.5)
        .fillColor(COLORS.muted)
        .text(keySubtitleText, MARGIN, y, { width: CONTENT_WIDTH });
      y = doc.y + (isCompactKey ? 7 : 11);

      const keyBudget = Math.max(80, availableMaxY - y);

      interface MeasuredKeyCard {
        index: number;
        headerText: string;
        headerWidth: number;
        answerText: string;
        badgeFontSize: number;
        badgeW: number;
        badgeH: number;
        badgeInnerW: number;
        stackedBadge: boolean;
        headerRowH: number;
        promptText: string;
        promptHeight: number;
        noteText: string;
        noteHeight: number;
        cardHeight: number;
      }

      const measureKeyCards = (tier: KeyLayoutTier) => {
        const keyInnerW = colWidth - tier.padX * 2;
        const rows = problemPairs.map((pair) => {
          const cards: MeasuredKeyCard[] = pair.map(({ problem, index }) => {
            const promptText = sanitizePdfText(problem.prompt);
            const noteText = sanitizePdfText(problem.clueReason || problem.hint || '');
            const answerText = sanitizePdfText(problem.expectedDisplay);
            const headerText = sanitizePdfText(`#${index + 1}  |  ${problem.unitLabel} (${problem.standard})`);

            let badgeFontSize = tier.badgeFont;
            doc.font('Helvetica-Bold').fontSize(badgeFontSize);
            const maxSideBadgeW = Math.floor(keyInnerW * 0.48);
            if (doc.widthOfString(answerText) + 12 > maxSideBadgeW) {
              badgeFontSize = Math.max(6.2, tier.badgeFont - 0.8);
              doc.font('Helvetica-Bold').fontSize(badgeFontSize);
            }
            const rawBadgeW = doc.widthOfString(answerText) + 12;
            const stackedBadge = rawBadgeW > maxSideBadgeW && keyInnerW < 340;
            const badgeW = stackedBadge
              ? Math.min(keyInnerW, Math.max(48, rawBadgeW))
              : Math.min(220, Math.max(46, rawBadgeW));
            const badgeInnerW = badgeW - 10;
            const badgeTextH = doc.heightOfString(answerText, { width: badgeInnerW });
            const badgeH = Math.max(15, Math.ceil(badgeTextH) + 5);

            const headerWidth = stackedBadge
              ? keyInnerW
              : Math.max(96, keyInnerW - badgeW - 6);
            doc.font('Helvetica-Bold').fontSize(tier.hdrFont);
            const headerHeight = doc.heightOfString(headerText, { width: headerWidth });
            const headerRowH = stackedBadge
              ? Math.ceil(headerHeight) + badgeH + 10
              : Math.max(19, Math.ceil(headerHeight) + 8, badgeH + 7);

            doc.font('Helvetica').fontSize(tier.promptFont);
            const promptHeight = doc.heightOfString(promptText, { width: keyInnerW });
            doc.font('Helvetica').fontSize(tier.noteFont);
            const noteHeight = noteText
              ? doc.heightOfString(`${labels.strategyPrefix} ${noteText}`, { width: keyInnerW }) + 3
              : 0;
            const cardHeight = tier.padTop + headerRowH + promptHeight + noteHeight + tier.padBot;
            return {
              index,
              headerText,
              headerWidth,
              answerText,
              badgeFontSize,
              badgeW,
              badgeH,
              badgeInnerW,
              stackedBadge,
              headerRowH,
              promptText,
              promptHeight,
              noteText,
              noteHeight,
              cardHeight,
            };
          });
          const rowHeight = Math.max(...cards.map((c) => c.cardHeight));
          return { cards, rowHeight };
        });
        const totalGaps = Math.max(0, rows.length - 1) * tier.rowGap;
        const totalH = rows.reduce((s, r) => s + r.rowHeight, 0) + totalGaps;
        return { rows, totalH };
      };

      const startKeyTierIdx = spec.problems.length <= 4 ? 0 : spec.problems.length <= 6 ? 1 : 2;
      let chosenKeyTier = KEY_TIERS[KEY_TIERS.length - 1];
      let measuredKey = measureKeyCards(chosenKeyTier);
      for (let t = startKeyTierIdx; t < KEY_TIERS.length; t++) {
        const candTier = KEY_TIERS[t];
        const candMeasured = measureKeyCards(candTier);
        if (candMeasured.totalH <= keyBudget) {
          chosenKeyTier = candTier;
          measuredKey = candMeasured;
          break;
        }
        if (t === KEY_TIERS.length - 1) {
          chosenKeyTier = candTier;
          measuredKey = candMeasured;
        }
      }

      // Safeguard for extreme 8 x 1000-char payloads so Page 2 never overflows onto Page 3
      if (measuredKey.totalH > keyBudget) {
        const keyInnerW = colWidth - chosenKeyTier.padX * 2;
        const availForRows = keyBudget - Math.max(0, measuredKey.rows.length - 1) * chosenKeyTier.rowGap;
        const maxRowH = Math.floor(availForRows / measuredKey.rows.length);
        for (const row of measuredKey.rows) {
          if (row.rowHeight <= maxRowH) continue;
          row.rowHeight = maxRowH;
          for (const card of row.cards) {
            const availBodyH = Math.max(24, maxRowH - chosenKeyTier.padTop - card.headerRowH - chosenKeyTier.padBot);
            const maxPromptH = card.noteText ? Math.floor(availBodyH * 0.55) : availBodyH;
            card.promptText = fitTextToMaxHeight(
              doc,
              card.promptText,
              'Helvetica',
              chosenKeyTier.promptFont,
              keyInnerW,
              maxPromptH
            );
            doc.font('Helvetica').fontSize(chosenKeyTier.promptFont);
            card.promptHeight = doc.heightOfString(card.promptText, { width: keyInnerW });
            if (card.noteText) {
              const maxNoteH = Math.max(10, availBodyH - card.promptHeight - 3);
              const fitted = fitTextToMaxHeight(
                doc,
                `${labels.strategyPrefix} ${card.noteText}`,
                'Helvetica',
                chosenKeyTier.noteFont,
                keyInnerW,
                maxNoteH
              );
              const prefixTrimRe = new RegExp(`^${labels.strategyPrefix.trim()}\\s*`);
              card.noteText = fitted.replace(prefixTrimRe, '');
              doc.font('Helvetica').fontSize(chosenKeyTier.noteFont);
              card.noteHeight = doc.heightOfString(`${labels.strategyPrefix} ${card.noteText}`, { width: keyInnerW }) + 3;
            }
            card.cardHeight = maxRowH;
          }
        }
      }

      const keyInnerW = colWidth - chosenKeyTier.padX * 2;
      for (const row of measuredKey.rows) {
        row.cards.forEach((card, cIdx) => {
          const cardX = MARGIN + cIdx * (colWidth + colGap);
          const cardH = row.rowHeight;

          doc
            .roundedRect(cardX, y, colWidth, cardH, 5)
            .lineWidth(0.75)
            .strokeColor(COLORS.border)
            .stroke();

          doc
            .font('Helvetica-Bold')
            .fontSize(chosenKeyTier.hdrFont)
            .fillColor(COLORS.ink)
            .text(card.headerText, cardX + chosenKeyTier.padX, y + chosenKeyTier.padTop + 1, {
              width: card.headerWidth,
            });

          const badgeX = card.stackedBadge
            ? cardX + chosenKeyTier.padX
            : cardX + colWidth - chosenKeyTier.padX - card.badgeW;
          const badgeY = card.stackedBadge
            ? y + chosenKeyTier.padTop + (card.headerRowH - card.badgeH - 4)
            : y + chosenKeyTier.padTop;

          doc.font('Helvetica-Bold').fontSize(card.badgeFontSize);
          doc
            .roundedRect(badgeX, badgeY, card.badgeW, card.badgeH, 4)
            .fillAndStroke(COLORS.emeraldBg, COLORS.emeraldBorder);
          doc.fillColor(COLORS.emeraldText).text(card.answerText, badgeX + 5, badgeY + 3, {
            width: card.badgeInnerW,
            align: 'center',
          });

          let cy = y + chosenKeyTier.padTop + card.headerRowH;
          doc
            .font('Helvetica')
            .fontSize(chosenKeyTier.promptFont)
            .fillColor(COLORS.muted)
            .text(card.promptText, cardX + chosenKeyTier.padX, cy, { width: keyInnerW });
          cy = y + chosenKeyTier.padTop + card.headerRowH + card.promptHeight + 2;

          if (card.noteText) {
            doc
              .font('Helvetica-Bold')
              .fontSize(chosenKeyTier.noteFont)
              .fillColor(COLORS.ink)
              .text(labels.strategyPrefix, cardX + chosenKeyTier.padX, cy, { width: keyInnerW, continued: true })
              .font('Helvetica')
              .fillColor(COLORS.muted)
              .text(card.noteText, { width: keyInnerW });
          }
        });
        y += row.rowHeight + chosenKeyTier.rowGap;
      }

      drawFooter(doc, 2, labels);
    }

    doc.end();
  });
}
