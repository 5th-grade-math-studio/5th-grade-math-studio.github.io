import { describe, expect, it } from 'vitest';
import { auditPdfRequests, extractPdfPagesText } from '../scripts/auditPdfWorkspaces.js';
import { PdfWorksheetRequestSchema, type PdfWorksheetRequest } from './schemas.js';
import { generateWorksheetPdf } from './services/pdfGenerator.js';
import { sanitizeWorkspaceText } from './services/pdfWorkspaces.js';

function makeBaseRequest(overrides: Partial<PdfWorksheetRequest> = {}): PdfWorksheetRequest {
  return {
    title: 'PDF Audit Test Sheet',
    subtitle: 'Grade 4 · Test',
    directions: 'Solve each problem carefully.',
    grade: 4,
    includeAnswerKey: true,
    problems: [
      {
        id: 1,
        unitLabel: 'Unit 1',
        standard: '4.NBT.B.6',
        prompt: 'Divide 768 ÷ 24.',
        expectedDisplay: '32',
        workStyle: 'box',
        workspace: {
          kind: 'box-division',
          dividend: 768,
          divisor: 24,
          digits: 3,
        },
      },
    ],
    ...overrides,
  };
}

describe('server auditPdfWorkspaces black-box tests', () => {
  it('flags schema-invalid PdfWorksheetRequest payloads via PdfWorksheetRequestSchema', async () => {
    const invalidRequest = makeBaseRequest({
      grade: 9 as unknown as PdfWorksheetRequest['grade'],
    });
    expect(PdfWorksheetRequestSchema.safeParse(invalidRequest).success).toBe(false);

    const res = await auditPdfRequests([
      {
        surface: 'unit-worksheet',
        generator: 'invalid-grade-check',
        request: invalidRequest,
      },
    ]);

    expect(res.checkedRequests).toBe(1);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].category).toBe('pdf-parity-mismatch');
    expect(res.findings[0].severity).toBe('critical');
    expect(res.findings[0].reason).toContain('PdfWorksheetRequestSchema validation failed');
  });

  it('decompresses PDF streams via extractPdfPagesText and detects Page-1 answer leaks', async () => {
    const leakyTenFrame = makeBaseRequest({
      grade: 0,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: 'K.CC.B.4',
          prompt: 'How many counters are in the ten-frame?',
          expectedDisplay: '8',
          workStyle: 'box',
          workspace: {
            kind: 'ten-frame',
            frameSize: 10,
            filledA: 5,
            filledB: 3,
            hideCount: false,
          },
        },
      ],
    });

    const leakyClock = makeBaseRequest({
      grade: 2,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 6',
          standard: '2.MD.C.7',
          prompt: 'What time does the analog clock show?',
          expectedDisplay: '4:35',
          workStyle: 'box',
          workspace: {
            kind: 'clock-face',
            hour: 4,
            minute: 35,
            precision: '5-min',
            hideDigital: false,
          },
        },
      ],
    });

    // Verify extractPdfPagesText itself decodes both student page and Teacher Answer Key
    const buf = await generateWorksheetPdf(leakyTenFrame);
    const pages = extractPdfPagesText(buf);
    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(pages[0]).toContain('Total: 8');
    expect(pages[1]).toContain('Teacher Answer Key');

    const clockBuf = await generateWorksheetPdf(leakyClock);
    const clockPages = extractPdfPagesText(clockBuf);
    expect(clockPages[0]).toContain('4:35');

    const res = await auditPdfRequests([
      { surface: 'exit-ticket', generator: 'leaky-ten-frame', request: leakyTenFrame },
    ]);

    expect(res.checkedRequests).toBe(1);
    expect(res.findings.some((f) => f.category === 'answer-leak' && f.actualDiagram === 'Total: 8')).toBe(true);
  });

  it('checks sanitizePdfText / sanitizeWorkspaceText fidelity without false-flagging mapped math symbols', async () => {
    const unsupportedGlyphReq = makeBaseRequest({
      grade: 0,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 3',
          standard: 'K.G.B.4',
          prompt: 'How many corners does a 🔺 triangle have?',
          expectedDisplay: '3',
          workStyle: 'box',
          workspace: {
            kind: 'shape-diagram',
            shapeType: 'symmetry',
            shapeLabel: 'Triangle',
          },
        },
      ],
    });

    const mappedMathReq = makeBaseRequest({
      grade: 5,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '5.MD.C.5',
          prompt: 'Multiply 4 × 3 − 2 ÷ 1 and label units³.',
          expectedDisplay: '10',
          workStyle: 'box',
          workspace: {
            kind: 'volume-prism',
            variant: 'single',
            length: 4,
            width: 3,
            height: 2,
          },
        },
      ],
    });

    expect(sanitizeWorkspaceText('Equilateral — Triangle × 2')).toBe('Equilateral - Triangle  x  2');

    const res = await auditPdfRequests([
      { surface: 'exit-ticket', generator: 'unsupported-glyph', request: unsupportedGlyphReq },
      { surface: 'unit-worksheet', generator: 'mapped-math-glyphs', request: mappedMathReq },
    ]);

    expect(res.findings.some((f) => f.generator.includes('unsupported-glyph') && f.category === 'pdf-parity-mismatch')).toBe(true);
    expect(res.findings.filter((f) => f.generator.includes('mapped-math-glyphs'))).toEqual([]);
  });

  it('passes non-spoiling drawWorkspaceArea checks and whitelisted Geometry MCQs while flagging unintended missing workspaces', async () => {
    const validBatch = makeBaseRequest({
      grade: 4,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 4',
          standard: '5.NBT.B.7',
          prompt: 'Divide 4.4 ÷ 8.',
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
        {
          id: 2,
          unitLabel: 'Unit 6',
          standard: '3.MD.A.2',
          prompt: 'Read the beaker in liters.',
          expectedDisplay: '4 L',
          workStyle: 'box',
          workspace: {
            kind: 'beaker',
            capacityMl: 10,
            fillMl: 4,
            unit: 'L',
            hideLabel: true,
          },
        },
        {
          id: 3,
          unitLabel: 'Unit 7',
          standard: '4.MD.C.7',
          prompt: 'Find the total angle measure.',
          expectedDisplay: '115°',
          workStyle: 'box',
          workspace: {
            kind: 'angle-diagram',
            totalDeg: 115,
            knownDeg: 45,
            angleBDeg: 70,
            unknown: 'total',
          },
        },
        {
          id: 4,
          unitLabel: 'Unit 6',
          standard: '2.MD.C.8',
          prompt: 'Count the coins.',
          expectedDisplay: '35¢',
          workStyle: 'box',
          workspace: {
            kind: 'coin-tray',
            coins: ['quarter', 'dime'],
            hideTotal: true,
          },
        },
        {
          id: 5,
          unitLabel: 'Unit 7',
          standard: '3.G.A.1',
          prompt: 'Which quadrilateral always has 4 right angles?',
          expectedDisplay: 'Rectangle',
          workStyle: 'box',
        },
      ],
    });

    const missingWorkspaceReq = makeBaseRequest({
      grade: 3,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '3.OA.A.1',
          prompt: 'Solve 6 × 7.',
          expectedDisplay: '42',
          workStyle: 'box',
        },
      ],
    });

    const res = await auditPdfRequests([
      { surface: 'unit-worksheet', generator: 'valid-batch', request: validBatch },
      { surface: 'exit-ticket', generator: 'missing-ws', request: missingWorkspaceReq },
    ]);

    expect(res.findings.filter((f) => f.generator.includes('valid-batch'))).toEqual([]);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].generator).toBe('exit-ticket:missing-ws');
    expect(res.findings[0].category).toBe('missing-diagram');
  });

  it('flags number-line PDF workspaces whose tickLabels are all empty strings', async () => {
    const blankRoundingLineReq = makeBaseRequest({
      grade: 3,
      problems: [
        {
          id: 1,
          unitLabel: 'Grade 3 · Unit 3',
          standard: '3.NBT.A.1',
          prompt: 'Round 602 to the nearest 100.',
          expectedDisplay: '600',
          workStyle: 'box',
          workspace: {
            kind: 'number-line',
            min: 0,
            max: 10,
            stepDenom: 1,
            tickLabels: ['', '', '', '', '', '', '', '', '', '', ''],
          },
        },
      ],
    });

    const res = await auditPdfRequests([
      { surface: 'exit-ticket', generator: 'g3-unit-3', request: blankRoundingLineReq },
    ]);

    expect(
      res.findings.some((f) => f.category === 'blank-fallback' || f.category === 'pdf-parity-mismatch')
    ).toBe(true);
  });
});
