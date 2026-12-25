import PDFDocument from 'pdfkit';
import type { PdfWorksheetRequest } from '../schemas.js';
import { drawWorkspaceArea, getWorkspaceHeight } from './pdfWorkspaces.js';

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

function drawFooter(doc: PDFKit.PDFDocument, pageNumber: number): void {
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
      `Elementary Math (elementarymath.org)  |  Zero Student Data Saved  |  Page ${pageNumber}`,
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
  workStyle: 'box' | 'grid' | 'lines'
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
    const lineCount = Math.max(2, Math.floor((height - 24) / 18));
    for (let i = 1; i <= lineCount; i++) {
      const ly = y + i * 18;
      doc.moveTo(x + 10, ly).lineTo(x + width - 10, ly).stroke();
    }
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text('Answer: __________________________', x + width - 172, y + height - 15, {
      width: 162,
      align: 'right',
      lineBreak: false,
    });
  doc.restore();
}

function formatGradeLabel(grade: PdfWorksheetRequest['grade']): string {
  return grade === 0 ? 'Kindergarten' : `Grade ${grade}`;
}

export function generateWorksheetPdf(spec: PdfWorksheetRequest): Promise<Buffer> {
  const gradeLabel = formatGradeLabel(spec.grade);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: MARGIN, left: MARGIN, right: MARGIN, bottom: 16 },
      bufferPages: true,
      info: {
        Title: sanitizePdfText(spec.title),
        Author: 'Elementary Math (elementarymath.org)',
        Subject: `${gradeLabel} Math Practice Worksheet`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    let currentPage = 1;
    let y = MARGIN;

    // Top teal accent strip
    doc.rect(MARGIN, y, CONTENT_WIDTH, 5).fill(COLORS.teal);
    y += 12;

    // Student header row
    const titleWidth = CONTENT_WIDTH - 185;
    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor(COLORS.ink)
      .text(sanitizePdfText(spec.title), MARGIN, y, { width: titleWidth });
    const titleBottom = doc.y;

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(COLORS.ink)
      .text('Name: ________________________', PAGE_WIDTH - MARGIN - 175, y + 2, {
        width: 175,
        align: 'right',
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(COLORS.ink)
      .text('Date: ________________________', PAGE_WIDTH - MARGIN - 175, y + 18, {
        width: 175,
        align: 'right',
      });

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(COLORS.muted)
      .text(sanitizePdfText(spec.subtitle), MARGIN, titleBottom + 2, { width: titleWidth });
    y = Math.max(doc.y, y + 34) + 8;

    // Metadata badge strip
    const badges: string[] = [gradeLabel];
    if (spec.themeLabel) badges.push(`Theme: ${spec.themeLabel}`);
    if (spec.readingLevelLabel) badges.push(`Level: ${spec.readingLevelLabel}`);
    if (spec.language === 'es') badges.push('Language: Spanish (Español)');

    let bx = MARGIN;
    for (const rawBadge of badges) {
      const badge = sanitizePdfText(rawBadge);
      doc.font('Helvetica-Bold').fontSize(7.5);
      const bw = Math.min(CONTENT_WIDTH, doc.widthOfString(badge) + 12);
      if (bx > MARGIN && bx + bw > MARGIN + CONTENT_WIDTH) {
        bx = MARGIN;
        y += 19;
      }
      doc.roundedRect(bx, y, bw, 15, 7).fillAndStroke(COLORS.indigoBg, COLORS.indigoBg);
      doc.fillColor(COLORS.indigoText).text(badge, bx + 6, y + 4, {
        width: bw - 12,
        lineBreak: false,
      });
      bx += bw + 6;
    }
    y += 22;

    // Directions banner
    const directionsText = sanitizePdfText(spec.directions);
    doc.font('Helvetica').fontSize(8.5);
    const dirHeight = doc.heightOfString(directionsText, { width: CONTENT_WIDTH - 20 }) + 12;
    doc.roundedRect(MARGIN, y, CONTENT_WIDTH, dirHeight, 5).fillAndStroke(COLORS.sand, COLORS.warmBorder);
    doc.fillColor(COLORS.ink).text(directionsText, MARGIN + 10, y + 6, { width: CONTENT_WIDTH - 20 });
    y += dirHeight + 10;

    // Optional Math Vocabulary Box
    if (spec.vocab && spec.vocab.length > 0) {
      const vocabLines = spec.vocab.map(
        (v) => `${sanitizePdfText(v.term)}: ${sanitizePdfText(v.definition)}`
      );
      doc.font('Helvetica').fontSize(8);
      const lineHeights = vocabLines.reduce(
        (sum, line) => sum + doc.heightOfString(line, { width: CONTENT_WIDTH - 24 }) + 2,
        0
      );
      const boxHeight = lineHeights + 22;
      doc.roundedRect(MARGIN, y, CONTENT_WIDTH, boxHeight, 5).fillAndStroke('#F0FDFA', '#5EEAD4');
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(COLORS.teal)
        .text('MATH WORDS TO KNOW', MARGIN + 10, y + 6);
      let vy = y + 18;
      doc.font('Helvetica').fontSize(8).fillColor(COLORS.ink);
      for (const line of vocabLines) {
        doc.text(line, MARGIN + 12, vy, { width: CONTENT_WIDTH - 24 });
        vy = doc.y + 2;
      }
      y += boxHeight + 10;
    }

    // Problem cards
    const availableMaxY = FOOTER_Y - 14;
    spec.problems.forEach((problem, idx) => {
      const promptText = sanitizePdfText(problem.prompt);
      const choicesText =
        problem.choices && problem.choices.length > 0
          ? problem.choices.map((c) => `[ ] ${sanitizePdfText(c)}`).join('     ')
          : null;

      doc.font('Helvetica').fontSize(9.5);
      const promptHeight = doc.heightOfString(promptText, { width: CONTENT_WIDTH - 22 });
      doc.font('Helvetica-Bold').fontSize(8.5);
      const choicesHeight = choicesText
        ? doc.heightOfString(choicesText, { width: CONTENT_WIDTH - 22 }) + 6
        : 0;
      const workHeight = problem.workspace
        ? getWorkspaceHeight(problem.workspace)
        : spec.problems.length <= 4
          ? 76
          : 56;
      const cardHeight = 20 + promptHeight + choicesHeight + 8 + workHeight + 10;

      if (y + cardHeight > availableMaxY) {
        drawFooter(doc, currentPage);
        doc.addPage();
        currentPage++;
        y = MARGIN;
      }

      doc.roundedRect(MARGIN, y, CONTENT_WIDTH, cardHeight, 6).lineWidth(0.9).strokeColor(COLORS.border).stroke();

      // Card header strip
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text(
          sanitizePdfText(`#${idx + 1}  |  ${problem.unitLabel}`),
          MARGIN + 10,
          y + 7,
          { width: CONTENT_WIDTH - 124, lineBreak: false }
        );
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(COLORS.soft)
        .text(sanitizePdfText(problem.standard), MARGIN + CONTENT_WIDTH - 110, y + 7, {
          width: 100,
          align: 'right',
          lineBreak: false,
        });

      let cy = y + 20;
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor(COLORS.ink)
        .text(promptText, MARGIN + 10, cy, { width: CONTENT_WIDTH - 20 });
      cy = doc.y + 4;

      if (choicesText) {
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(COLORS.ink)
          .text(choicesText, MARGIN + 10, cy, { width: CONTENT_WIDTH - 20 });
        cy = doc.y + 6;
      }

      if (problem.workspace) {
        drawWorkspaceArea(doc, MARGIN + 10, cy + 2, CONTENT_WIDTH - 20, workHeight, problem.workspace);
      } else {
        drawWorkArea(doc, MARGIN + 10, cy + 2, CONTENT_WIDTH - 20, workHeight, problem.workStyle);
      }
      y += cardHeight + 9;
    });

    drawFooter(doc, currentPage);

    // Optional Teacher Answer Key on a new page
    if (spec.includeAnswerKey) {
      doc.addPage();
      currentPage++;
      y = MARGIN;

      doc.rect(MARGIN, y, CONTENT_WIDTH, 5).fill(COLORS.emeraldBorder);
      y += 12;

      doc
        .font('Helvetica-Bold')
        .fontSize(15)
        .fillColor(COLORS.ink)
        .text(sanitizePdfText(`Teacher Answer Key - ${spec.title}`), MARGIN, y, {
          width: CONTENT_WIDTH,
        });
      y = doc.y + 2;
      const customKeySubtitle = spec.answerKeySubtitle?.trim();
      const keySubtitleText = customKeySubtitle
        ? sanitizePdfText(customKeySubtitle)
        : `Elementary Math  |  ${gradeLabel}  |  Verified Answers & Strategy Notes`;
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text(keySubtitleText, MARGIN, y, { width: CONTENT_WIDTH });
      y = doc.y + 12;

      spec.problems.forEach((problem, idx) => {
        const promptText = sanitizePdfText(problem.prompt);
        const noteText = sanitizePdfText(problem.clueReason || problem.hint || '');
        const answerText = sanitizePdfText(problem.expectedDisplay);
        const headerText = sanitizePdfText(`#${idx + 1}  |  ${problem.unitLabel} (${problem.standard})`);

        // Size emerald answer badge cleanly without overflowing or overlapping the header
        let badgeFontSize = 8.5;
        doc.font('Helvetica-Bold').fontSize(badgeFontSize);
        if (doc.widthOfString(answerText) + 14 > 210) {
          badgeFontSize = 7.2;
          doc.font('Helvetica-Bold').fontSize(badgeFontSize);
        }
        const rawBadgeW = doc.widthOfString(answerText) + 14;
        const badgeW = Math.min(220, Math.max(54, rawBadgeW));
        const badgeInnerW = badgeW - 12;
        const badgeTextH = doc.heightOfString(answerText, { width: badgeInnerW });
        const badgeH = Math.max(16, Math.ceil(badgeTextH) + 6);
        const badgeX = MARGIN + CONTENT_WIDTH - badgeW - 10;
        const headerWidth = Math.max(140, badgeX - (MARGIN + 10) - 8);

        doc.font('Helvetica-Bold').fontSize(8.5);
        const headerHeight = doc.heightOfString(headerText, { width: headerWidth });
        const headerRowH = Math.max(25, Math.ceil(headerHeight) + 11, badgeH + 9);

        doc.font('Helvetica').fontSize(8.5);
        const pHeight = doc.heightOfString(promptText, { width: CONTENT_WIDTH - 20 });
        doc.font('Helvetica').fontSize(8);
        const nHeight = noteText
          ? doc.heightOfString(`Strategy:  ${noteText}`, { width: CONTENT_WIDTH - 20 }) + 5
          : 0;
        const cardHeight = headerRowH + pHeight + nHeight + 10;

        if (y + cardHeight > availableMaxY) {
          drawFooter(doc, currentPage);
          doc.addPage();
          currentPage++;
          y = MARGIN;
        }

        doc
          .roundedRect(MARGIN, y, CONTENT_WIDTH, cardHeight, 5)
          .lineWidth(0.75)
          .strokeColor(COLORS.border)
          .stroke();

        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(COLORS.ink)
          .text(headerText, MARGIN + 10, y + 8, { width: headerWidth });

        // Emerald answer badge
        doc.font('Helvetica-Bold').fontSize(badgeFontSize);
        doc
          .roundedRect(badgeX, y + 5, badgeW, badgeH, 4)
          .fillAndStroke(COLORS.emeraldBg, COLORS.emeraldBorder);
        doc.fillColor(COLORS.emeraldText).text(answerText, badgeX + 6, y + 8.5, {
          width: badgeInnerW,
          align: 'center',
        });

        let cy = y + headerRowH;
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(COLORS.muted)
          .text(promptText, MARGIN + 10, cy, { width: CONTENT_WIDTH - 20 });
        cy = doc.y + 3;

        if (noteText) {
          doc
            .font('Helvetica-Bold')
            .fontSize(8)
            .fillColor(COLORS.ink)
            .text('Strategy: ', MARGIN + 10, cy, { width: CONTENT_WIDTH - 20, continued: true })
            .font('Helvetica')
            .fillColor(COLORS.muted)
            .text(noteText, { width: CONTENT_WIDTH - 20 });
        }

        y += cardHeight + 8;
      });

      drawFooter(doc, currentPage);
    }

    doc.end();
  });
}
