import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { auditPdfPageGeometry, extractPdfPagesInfo } from '../../scripts/auditPdfWorkspaces.js';
import { generateWorksheetPdf } from './pdfGenerator.js';

function extractPdfContentLines(buffer: Buffer): string[] {
  const raw = buffer.toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const parts: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const compressed = Buffer.from(match[1], 'latin1');
    let decodedStream: string;
    try {
      decodedStream = inflateSync(compressed).toString('latin1');
    } catch {
      decodedStream = match[1];
    }
    const tjMatches = decodedStream.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
    for (const tj of tjMatches) {
      let line = '';
      for (const hexMatch of tj[1].matchAll(/<([0-9a-fA-F]+)>/g)) {
        line += Buffer.from(hexMatch[1], 'hex').toString('latin1');
      }
      if (line) parts.push(line);
    }
  }
  return parts;
}

describe('pdfWorkspaces decimals-divide regression', () => {
  it('REGRESSION BUG: drawDecimalsDivide must right-pad trailing decimal zeros instead of left-padding 4.4 into 044', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Decimal Division Annexed Zero Regression',
      subtitle: '5.NBT.B.7',
      directions: 'Divide box by box.',
      grade: 5,
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 6',
          standard: '5.NBT.B.7',
          prompt: 'Divide 4.4 by 8.',
          expectedDisplay: '0.55',
          workStyle: 'box',
          workspace: {
            kind: 'decimals-divide',
            dividendStr: '4.4',
            divisor: 8,
            digits: 3,
            decimalAfterBoxIndex: 0,
          },
        },
      ],
    });

    const lines = extractPdfContentLines(buffer);
    // Box digits appear immediately after divisor '8' as digit / '-' pairs
    const divIdx = lines.indexOf('8');
    expect(divIdx).toBeGreaterThanOrEqual(0);
    const boxDigitTokens = [lines[divIdx + 1], lines[divIdx + 3], lines[divIdx + 5]];
    expect(boxDigitTokens).toEqual(['4', '4', '0']);
  });

  it('REGRESSION: coordinate-plane adjacent points, narrow angle-diagram wedges, long scaled-graph labels, and long shiftHint produce zero collisions or clip overflows', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Workspace Collision Regression Suite',
      subtitle: 'Grades 3-5 Geometry, Graphing, and Decimals',
      directions: 'Solve each problem cleanly.',
      grade: 5,
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 7',
          standard: '5.G.A.1',
          prompt: 'Read adjacent points A, B, C, D on the 20x20 coordinate plane.',
          expectedDisplay: '(4, 5), (4, 6)',
          workspace: {
            kind: 'coordinate-plane',
            maxAxis: 20,
            points: [
              { x: 4, y: 5, label: 'A' },
              { x: 4, y: 6, label: 'B' },
              { x: 9, y: 9, label: 'C' },
              { x: 10, y: 9, label: 'D' },
            ],
          },
        },
        {
          id: 2,
          unitLabel: 'Unit 7',
          standard: '4.MD.C.7',
          prompt: 'Find the missing angle inside the 20-degree angle.',
          expectedDisplay: '15°',
          workspace: {
            kind: 'angle-diagram',
            totalDeg: 20,
            knownDeg: 5,
            unknown: 'part',
          },
        },
        {
          id: 3,
          unitLabel: 'Unit 1',
          standard: '3.MD.B.3',
          prompt: 'Compare votes on the scaled bar graph.',
          expectedDisplay: '20',
          workspace: {
            kind: 'scaled-graph',
            graphType: 'bar',
            scale: 10,
            categories: [
              { label: 'Science Museum Exhibit', count: 8 },
              { label: 'Botanical Garden Trail', count: 6 },
              { label: 'City Aquarium Tank', count: 5 },
              { label: 'Planetarium Dome', count: 7 },
            ],
          },
        },
        {
          id: 4,
          unitLabel: 'Unit 6',
          standard: '5.NBT.B.7',
          prompt: 'Divide 4.5678 by 0.12.',
          expectedDisplay: '38.065',
          workspace: {
            kind: 'decimals-divide',
            dividendStr: '4.5678',
            divisor: 12,
            digits: 6,
            decimalAfterBoxIndex: 2,
            shiftHint: 'Multiply dividend and divisor by 100 so the divisor becomes a whole number: 456.78 ÷ 12',
          },
        },
      ],
    });

    const pagesInfo = extractPdfPagesInfo(buffer);
    const geom = auditPdfPageGeometry(pagesInfo);
    expect(geom.collisions).toEqual([]);
    expect(geom.boundsViolations).toEqual([]);
    expect(pagesInfo[0].text).toContain('Science Museum Exhibit');
  });
});
