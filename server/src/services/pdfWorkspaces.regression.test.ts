import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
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
});
