import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { auditPdfPageGeometry, extractPdfPagesInfo } from '../../scripts/auditPdfWorkspaces.js';
import { PdfWorksheetRequestSchema, PdfWorkspaceSchema, type PdfWorkspaceSpec } from '../schemas.js';
import { generateWorksheetPdf } from './pdfGenerator.js';
import { ENGLISH_PDF_LABELS, SPANISH_PDF_LABELS } from './pdfLabels.js';

function extractPdfPagesText(buffer: Buffer): string[] {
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

function extractPdfContentText(buffer: Buffer): string {
  return extractPdfPagesText(buffer).join('\n');
}

describe('generateWorksheetPdf', () => {
  it('generates a valid multi-page PDF with student sheet and teacher answer key', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Grade 5 Space Fraction Practice',
      subtitle: 'Unit 3 · Fraction Operations',
      directions: 'Show your work cleanly in each box. Write your final answer on the line.',
      grade: 5,
      themeLabel: 'Space',
      readingLevelLabel: 'ELL Friendly',
      includeAnswerKey: true,
      vocab: [
        { term: 'Fraction', definition: 'A number that names equal parts of a whole.' },
        { term: 'Area', definition: 'The amount of space inside a flat shape.' },
      ],
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 3',
          standard: '5.NF.B.4',
          prompt: 'A solar panel is 2/3 yard wide and 3/4 yard long. What is its area?',
          expectedDisplay: '1/2',
          hint: 'Multiply numerator × numerator and denominator × denominator.',
          clueReason: 'Width × length gives the area of a rectangle.',
          workStyle: 'grid',
        },
        {
          id: 2,
          unitLabel: 'Unit 4',
          standard: '5.NBT.B.6',
          prompt: 'A mission packs 768 snacks into 24 equal crates. How many snacks go in each crate?',
          choices: ['28', '30', '32', '34'],
          expectedDisplay: '32',
          hint: 'Divide 768 by 24 using partial quotients.',
          workStyle: 'box',
        },
        {
          id: 3,
          unitLabel: 'Unit 5',
          standard: '5.NBT.A.4',
          prompt: 'Round 4.672 to the nearest tenth.',
          expectedDisplay: '4.7',
          hint: 'Look at the hundredths digit (7).',
          workStyle: 'lines',
        },
      ],
    });

    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g) ?? [];
    expect(pageMatches.length).toBe(2);
    expect(raw).toMatch(/\/Count\s+2\b/);
  });

  it('supports omitting the teacher answer key', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Quick 1-Page Sheet',
      subtitle: 'Grade 3 Practice',
      directions: 'Solve each problem.',
      grade: 3,
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '3.OA.A.1',
          prompt: 'There are 4 bags with 6 apples in each bag. How many apples in all?',
          expectedDisplay: '24',
          workStyle: 'box',
        },
      ],
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g) ?? [];
    expect(pageMatches.length).toBe(1);
    expect(raw).toMatch(/\/Count\s+1\b/);
  });

  it('paginates 6-problem worksheets onto exactly 2 pages (Student Front + Teacher Key Back)', async () => {
    const problems = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      unitLabel: `Unit ${i + 1}`,
      standard: '4.NBT.B.5',
      prompt: `Problem ${i + 1}: A school garden plants 24 rows with 16 seeds in each row. How many seeds are planted?`,
      expectedDisplay: '384',
      hint: 'Multiply 24 by 10 and 24 by 6, then add.',
      workStyle: 'box' as const,
    }));

    const buffer = await generateWorksheetPdf({
      title: 'Grade 4 Multiplication Practice',
      subtitle: '6-Problem 2-Page Worksheet',
      directions: 'Show your work in each box.',
      grade: 4,
      includeAnswerKey: true,
      problems,
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g) ?? [];
    expect(pageMatches.length).toBe(2);
    expect(raw).toMatch(/\/Count\s+2\b/);
  });

  it('includes Language: Spanish (Español) badge, localizes structural headers and badges when language is Spanish, and renders Spanish Latin-1 text', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Práctica de Fracciones en el Espacio',
      subtitle: 'Unit 3 · Fraction Operations',
      directions: 'Show your work cleanly in each box.',
      grade: 5,
      themeLabel: 'Space',
      readingLevelLabel: 'ELL Friendly',
      language: 'es',
      includeAnswerKey: true,
      vocab: [
        {
          term: 'Fracción equivalente con denominador común',
          definition: 'Dos fracciones que representan exactamente la misma cantidad del entero, usando palabras claras.',
        },
      ],
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 3',
          standard: '5.NF.B.4',
          prompt: '¿Cuántos litros de agua preparan los niños si mezclan 2/3 y 3/4? ¡Explícalo con claridad!',
          expectedDisplay: '1/2',
          hint: 'Multiplica numerador por numerador.',
          clueReason: 'La palabra clave es «niños» y fracción.',
          workStyle: 'box',
        },
      ],
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const content = extractPdfContentText(buffer);
    // Structural headers, Teacher Key, Math Words, and Strategy localize cleanly to Spanish
    expect(content).toContain(SPANISH_PDF_LABELS.namePrefix);
    expect(content).toContain(SPANISH_PDF_LABELS.datePrefix);
    expect(content).toContain(SPANISH_PDF_LABELS.answerKeyPrefix);
    expect(content).toContain(SPANISH_PDF_LABELS.mathWordsBanner);
    expect(content).toContain(SPANISH_PDF_LABELS.strategyPrefix.trim());
    expect(content).toContain(SPANISH_PDF_LABELS.footerPrivacy);
    // Language badge & Spanish Latin-1 text render cleanly
    expect(content).toContain(SPANISH_PDF_LABELS.languageBadge!);
    expect(content).toContain('¿Cuántos litros de agua preparan los niños');
    expect(content).toContain('Fracción equivalente con denominador común');
  });

  it('omits the Language badge when language is en or omitted', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'English Default Sheet',
      subtitle: 'Grade 5 Practice',
      directions: 'Solve each problem.',
      grade: 5,
      language: 'en',
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '5.NBT.B.6',
          prompt: 'Divide 768 by 24.',
          expectedDisplay: '32',
          workStyle: 'box',
        },
      ],
    });

    const content = extractPdfContentText(buffer);
    expect(content).toContain(ENGLISH_PDF_LABELS.namePrefix);
    expect(content).toContain(ENGLISH_PDF_LABELS.datePrefix);
    expect(content).not.toContain('Language: Spanish');
    expect(content).not.toContain(SPANISH_PDF_LABELS.languageBadge!);
  });

  it('normalizes NFD-decomposed Spanish text to NFC so combining accents survive PDF rendering', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Fraccio\u0301n y Nin\u0303os',
      subtitle: 'Unit 3',
      directions: 'Lee con atencio\u0301n y explica tu me\u0301todo.',
      grade: 4,
      language: 'es',
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 3',
          standard: '4.NF.A.1',
          prompt: '¿Cua\u0301ntos nin\u0303os comparten la fraccio\u0301n 1/2? ¡Expli\u0301calo!',
          expectedDisplay: '1/2',
          workStyle: 'box',
        },
      ],
    });

    const content = extractPdfContentText(buffer);
    expect(content).toContain('Fracción y Niños');
    expect(content).toContain('Lee con atención y explica tu método.');
    expect(content).toContain('¿Cuántos niños comparten la fracción 1/2? ¡Explícalo!');
  });

  it('renders crisp non-spoiling vector PDFs for all 23 workspace kinds without breaking fallback', async () => {
    const allWorkspaces: PdfWorkspaceSpec[] = [
      { kind: 'box-division', dividend: 768, divisor: 24, digits: 3 },
      { kind: 'decimals-divide', dividendStr: '6.48', divisor: 12, digits: 3, decimalAfterBoxIndex: 0, shiftHint: 'Multiply by 10' },
      { kind: 'decimals-add-sub', op: 'sub', aStr: '8.45', bStr: '2.7', columns: ['O', '.', 't', 'h'] },
      { kind: 'area-model', factorA: 34, factorB: 26 },
      { kind: 'coordinate-plane', maxAxis: 10, connectPolygon: true, points: [{ x: 2, y: 3, label: 'A' }, { x: 6, y: 3, label: 'B' }] },
      { kind: 'number-line', min: 0, max: 2, stepDenom: 4, highlightTicks: [1] },
      { kind: 'fraction-bars', bars: [{ total: 4, shaded: 3, label: '3/4' }, { total: 6, shaded: 1, label: '1/6' }], showBlankStrip: true },
      { kind: 'tape-diagram', parts: 4, partLabel: '6', totalLabel: '24', multiplier: 4 },
      { kind: 'hundredths-grid', shadedA: 40, shadedB: 38 },
      { kind: 'place-value-table', columns: ['Th', 'H', 'T', 'O'], seedRows: [['4', '5', '0', '2']] },
      { kind: 'unit-grid', cols: 9, rows: 6, cutoutW: 3, cutoutH: 1 },
      { kind: 'shape-diagram', shapeType: 'missing-side', sides: [5, 4, 5, 4], missingIndex: 1, knownPerimeter: 18, shapeLabel: 'Rectangle' },
      { kind: 'protractor', angleDeg: 65, showRay: true },
      { kind: 'angle-diagram', totalDeg: 90, knownDeg: 35 },
      { kind: 'clock', hour: 3, minute: 25 },
      { kind: 'ruler', maxInches: 5, quarterInches: 9 },
      { kind: 'line-plot', labels: ['1', '1 1/4', '1 1/2'], counts: [2, 1, 3] },
      { kind: 'beaker', capacityMl: 1000, fillMl: 650, hideLabel: true },
      { kind: 'scale', maxKg: 10, massKg: 4.5, hideLabel: true },
      { kind: 'volume-prism', variant: 'composite', length: 4, width: 3, height: 2, l2: 2, w2: 3, h2: 4 },
      { kind: 'conversion-table', fromUnit: 'm', toUnit: 'cm', factor: 100, rows: [{ from: '1', to: '100' }, { from: '3', to: '' }] },
      { kind: 'multiples-strip', numbers: [4, 6], length: 6 },
      { kind: 'scaled-graph', graphType: 'bar', scale: 5, categories: [{ label: 'Soccer', count: 4 }, { label: 'Art', count: 3 }] },
    ];

    expect(allWorkspaces).toHaveLength(23);
    for (const ws of allWorkspaces) {
      expect(() => PdfWorkspaceSchema.parse(ws)).not.toThrow();
    }

    for (let i = 0; i < allWorkspaces.length; i += 6) {
      const batch = allWorkspaces.slice(i, i + 6);
      const buffer = await generateWorksheetPdf({
        title: `Workspace Batch ${i / 6 + 1}`,
        subtitle: 'Vector Workspace Render Test',
        directions: 'Use each workspace to show your thinking. '.repeat(5).trim(),
        grade: 5,
        includeAnswerKey: false,
        problems: batch.map((ws, idx) => ({
          id: idx + 1,
          unitLabel: `Workspace ${ws.kind}`,
          standard: '5.NBT.B.6',
          prompt: `Solve using the ${ws.kind} workspace.`,
          expectedDisplay: 'OK',
          workStyle: 'box',
          workspace: ws,
        })),
      });

      expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
      expect(buffer.length).toBeGreaterThan(2000);
      const text = extractPdfContentText(buffer);
      expect(text).toContain('Answer:');
      if (batch.some((b) => b.kind === 'coordinate-plane')) {
        expect(text).toContain('x');
        expect(text).toContain('y');
        expect(text).toContain('10');
      }
      if (batch.some((b) => b.kind === 'angle-diagram')) {
        expect(text).toContain('Total: 90°');
        expect(text).toContain('?°');
      }
      if (batch.some((b) => b.kind === 'beaker')) {
        expect(text).toContain('Max: 1000 mL');
        expect(text).not.toContain('650');
      }
    }
  });

  it('handles missing-total angle-diagram, dual L/g beaker & scale, triangle/hexagon symmetry, and shifted decimals-divide without spoilers', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Gate 1 and Gate 2 Regression Suite',
      subtitle: 'Angles, Measurement, Symmetry, and Decimal Division',
      directions: 'Solve each problem carefully.',
      grade: 4,
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 7',
          standard: '4.MD.C.7',
          prompt: 'Find the total angle measure.',
          expectedDisplay: '115°',
          workspace: {
            kind: 'angle-diagram',
            totalDeg: 115,
            knownDeg: 45,
            angleBDeg: 70,
            unknown: 'total',
          },
        },
        {
          id: 2,
          unitLabel: 'Unit 6',
          standard: '3.MD.A.2',
          prompt: 'Compare the two beakers in liters.',
          expectedDisplay: '3 L',
          workspace: {
            kind: 'beaker',
            capacityMl: 10,
            fillMl: 4,
            secondFillMl: 7,
            unit: 'L',
            hideLabel: true,
          },
        },
        {
          id: 3,
          unitLabel: 'Unit 6',
          standard: '3.MD.A.2',
          prompt: 'Find the combined mass in grams.',
          expectedDisplay: '950 g',
          workspace: {
            kind: 'scale',
            maxKg: 1000,
            massKg: 350,
            secondMassKg: 600,
            unit: 'g',
            hideLabel: true,
          },
        },
        {
          id: 4,
          unitLabel: 'Unit 7',
          standard: '4.G.A.3',
          prompt: 'How many lines of symmetry does an Equilateral Triangle have?',
          expectedDisplay: '3',
          workspace: {
            kind: 'shape-diagram',
            shapeType: 'symmetry',
            shapeLabel: 'Equilateral Triangle',
          },
        },
        {
          id: 5,
          unitLabel: 'Unit 7',
          standard: '4.G.A.3',
          prompt: 'How many lines of symmetry does a Regular Hexagon have?',
          expectedDisplay: '6',
          workspace: {
            kind: 'shape-diagram',
            shapeType: 'symmetry',
            shapeLabel: 'Regular Hexagon',
          },
        },
        {
          id: 6,
          unitLabel: 'Unit 6',
          standard: '5.NBT.B.7',
          prompt: 'Divide 0.35 by 0.05.',
          expectedDisplay: '7',
          workspace: {
            kind: 'decimals-divide',
            dividendStr: '0.35',
            divisor: 5,
            digits: 3,
            decimalAfterBoxIndex: 1,
          },
        },
      ],
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const text = extractPdfContentText(buffer);
    // Fix #1: unknown === 'total' renders both parts and Total: ?° without leaking 115°
    expect(text).toContain('45°');
    expect(text).toContain('70°');
    expect(text).toContain('Total: ?°');
    expect(text).not.toContain('115°');

    // Fix #2: dual beaker with L and dual scale with g
    expect(text).toContain('Max: 10 L');
    expect(text).toContain('A');
    expect(text).toContain('B');
    expect(text).toContain('g');

    // Fix #3: triangle & hexagon labels present
    expect(text).toContain('Equilateral Triangle');
    expect(text).toContain('Regular Hexagon');

    // Fix #4: shifted 0.35 with decimalAfterBoxIndex: 1 renders ['3', '5', '0']
    const lines = text.split('\n');
    const divIdx = lines.indexOf('5');
    expect(divIdx).toBeGreaterThanOrEqual(0);
    expect([lines[divIdx + 1], lines[divIdx + 3], lines[divIdx + 5]]).toEqual(['3', '5', '0']);
  });

  it('renders answerKeySubtitle on Page 2 only while keeping Page 1 subtitle clean', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Word Problem Practice',
      subtitle: 'Grade 5 · Box Division · 5.NBT.B.6',
      answerKeySubtitle:
        'Elementary Math · Grade 5 · Box Division · Set #42 · Verified Answers & Strategy Notes',
      directions: 'Show your work cleanly in each box.',
      grade: 5,
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Box Division',
          standard: '5.NBT.B.6',
          prompt: 'A school packs 768 books into 24 boxes. How many books per box?',
          expectedDisplay: '32',
          hint: 'Divide 768 by 24.',
          workStyle: 'box',
        },
      ],
    });

    const pages = extractPdfPagesText(buffer);
    expect(pages).toHaveLength(2);
    // Page 1 has clean subtitle and omits answerKeySubtitle / Set #42
    expect(pages[0]).toContain('Grade 5  |  Box Division  |  5.NBT.B.6');
    expect(pages[0]).not.toContain('Set #42');
    expect(pages[0]).not.toContain('Verified Answers & Strategy Notes');

    // Page 2 renders sanitized answerKeySubtitle with Set #42
    expect(pages[1]).toContain('Teacher Answer Key - Word Problem Practice');
    expect(pages[1]).toContain('Set #42');
    expect(pages[1]).toContain('Verified Answers & Strategy Notes');
    expect(pages[1]).not.toContain('Grade 5  |  Box Division  |  5.NBT.B.6  |  5.NBT.B.6');
  });

  it('falls back to the default Page 2 subtitle when answerKeySubtitle is omitted or blank', async () => {
    const omittedBuffer = await generateWorksheetPdf({
      title: 'Fallback Subtitle Test',
      subtitle: 'Grade 4 · Area Model · 4.NBT.B.5',
      directions: 'Solve each problem.',
      grade: 4,
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Area Model',
          standard: '4.NBT.B.5',
          prompt: 'Multiply 24 by 16.',
          expectedDisplay: '384',
          workStyle: 'box',
        },
      ],
    });

    const omittedPages = extractPdfPagesText(omittedBuffer);
    expect(omittedPages).toHaveLength(2);
    expect(omittedPages[0]).not.toContain('Verified Answers & Strategy Notes');
    expect(omittedPages[1]).toContain(
      'Elementary Math  |  Grade 4  |  Verified Answers & Strategy Notes'
    );

    const blankBuffer = await generateWorksheetPdf({
      title: 'Blank Subtitle Test',
      subtitle: 'Grade 3 · Equal Groups · 3.OA.A.1',
      answerKeySubtitle: '   ',
      directions: 'Solve each problem.',
      grade: 3,
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Equal Groups',
          standard: '3.OA.A.1',
          prompt: 'Multiply 4 by 6.',
          expectedDisplay: '24',
          workStyle: 'box',
        },
      ],
    });

    const blankPages = extractPdfPagesText(blankBuffer);
    expect(blankPages).toHaveLength(2);
    expect(blankPages[1]).toContain(
      'Elementary Math  |  Grade 3  |  Verified Answers & Strategy Notes'
    );
  });

  it('validates answerKeySubtitle in PdfWorksheetRequestSchema and wraps 160-char Page 2 subtitles cleanly', async () => {
    const maxLenSubtitle = `Elementary Math · Grade 5 · Set #999 · ${'Strategy '.repeat(14)}`.slice(0, 160);
    expect(maxLenSubtitle.length).toBe(160);

    const basePayload = {
      title: 'Long Key Subtitle Sheet',
      subtitle: 'Grade 5 · Fractions',
      directions: 'Solve each problem.',
      grade: 5 as const,
      problems: [
        {
          id: 1,
          unitLabel: 'Fractions',
          standard: '5.NF.A.1',
          prompt: 'Add 1/2 + 1/4.',
          expectedDisplay: '3/4',
          workStyle: 'box' as const,
        },
      ],
    };

    const parsed = PdfWorksheetRequestSchema.parse({
      ...basePayload,
      answerKeySubtitle: `  ${maxLenSubtitle}  `,
    });
    expect(parsed.answerKeySubtitle).toBe(maxLenSubtitle);

    expect(() =>
      PdfWorksheetRequestSchema.parse({ ...basePayload, answerKeySubtitle: '   ' })
    ).toThrow();
    expect(() =>
      PdfWorksheetRequestSchema.parse({ ...basePayload, answerKeySubtitle: 'a'.repeat(161) })
    ).toThrow();

    const buffer = await generateWorksheetPdf({
      ...basePayload,
      includeAnswerKey: true,
      answerKeySubtitle: maxLenSubtitle,
    });
    const pages = extractPdfPagesText(buffer);
    expect(pages).toHaveLength(2);
    expect(pages[1]).toContain('Set #999');
  });

  it('renders all 7 K-2 PDF workspaces cleanly without leaking hidden answers', async () => {
    const k2Workspaces: PdfWorkspaceSpec[] = [
      { kind: 'ten-frame', frameSize: 10, filledA: 6, filledB: 3, hideCount: true },
      { kind: 'number-bond', whole: 10, partA: 4, partB: 6, unknown: 'partB' },
      { kind: 'base-ten-chart', hundreds: 1, tens: 3, ones: 7, showValueBoxes: true, hideTotal: true },
      { kind: 'open-number-line', min: 0, max: 100, start: 24, jumps: [10, 10, 3], hideEnd: true },
      { kind: 'coin-tray', coins: ['quarter', 'dime', 'nickel', 'penny'], hideTotal: true },
      { kind: 'clock-face', hour: 4, minute: 35, precision: '5-min', hideDigital: true },
      { kind: 'ruler-measure', unit: 'cm', maxUnits: 12, objectUnits: 7, objectLabel: 'Crayon', hideMeasurement: true },
    ];

    for (const ws of k2Workspaces) {
      expect(() => PdfWorkspaceSchema.parse(ws)).not.toThrow();
    }

    const buffer = await generateWorksheetPdf({
      title: 'K-2 Vector Workspace Batch',
      subtitle: 'Kindergarten to Grade 2 Models',
      directions: 'Use each model to solve the problem.',
      grade: 1,
      includeAnswerKey: false,
      problems: k2Workspaces.map((ws, idx) => ({
        id: idx + 1,
        unitLabel: `K2 ${ws.kind}`,
        standard: '1.OA.C.6',
        prompt: `Solve using the ${ws.kind} model.`,
        expectedDisplay: 'OK',
        workStyle: 'box',
        workspace: ws,
      })),
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    expect(buffer.length).toBeGreaterThan(2000);
    const text = extractPdfContentText(buffer);
    expect(text).toContain('Total: ?');
    expect(text).not.toContain('Total: 9');
    expect(text).not.toContain('137');
    expect(text).not.toContain('47');
    expect(text).toContain('Total: ?¢');
    expect(text).not.toContain('41¢');
    expect(text).toContain('?:??');
    expect(text).not.toContain('4:35');
    expect(text).toContain('Crayon: ?');
    expect(text).not.toContain('7 cm');
  });

  it('formats grade 0 as Kindergarten and grades 1-2 cleanly in Subject, badge, and Page-2 fallback subtitle', async () => {
    const kBuffer = await generateWorksheetPdf({
      title: 'Kindergarten Counting Practice',
      subtitle: 'Kindergarten · Unit 1 · K.CC.B.4',
      directions: 'Count the objects.',
      grade: 0,
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: 'K.CC.B.4',
          prompt: 'How many counters are shown?',
          expectedDisplay: '8',
          workspace: { kind: 'ten-frame', frameSize: 10, filledA: 5, filledB: 3, hideCount: true },
        },
      ],
    });

    expect(kBuffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const kRaw = kBuffer.toString('latin1');
    expect(kRaw).toContain('Kindergarten Math Practice Worksheet');
    expect(kRaw).not.toContain('Grade 0');

    const kPages = extractPdfPagesText(kBuffer);
    expect(kPages).toHaveLength(2);
    expect(kPages[0]).toContain('Kindergarten');
    expect(kPages[0]).not.toContain('Grade 0');
    expect(kPages[1]).toContain(
      'Elementary Math  |  Kindergarten  |  Verified Answers & Strategy Notes'
    );
    expect(kPages[1]).not.toContain('Grade 0');

    for (const g of [1, 2] as const) {
      const gBuffer = await generateWorksheetPdf({
        title: `Grade ${g} Practice`,
        subtitle: `Grade ${g} · Unit 1`,
        directions: 'Solve each problem.',
        grade: g,
        includeAnswerKey: true,
        problems: [
          {
            id: 1,
            unitLabel: 'Unit 1',
            standard: `${g}.OA.A.1`,
            prompt: 'Find the missing number.',
            expectedDisplay: '5',
            workspace: { kind: 'number-bond', whole: 9, partA: 4, partB: 5, unknown: 'partB' },
          },
        ],
      });
      const gPages = extractPdfPagesText(gBuffer);
      expect(gPages[0]).toContain(`Grade ${g}`);
      expect(gPages[1]).toContain(`Elementary Math  |  Grade ${g}  |  Verified Answers & Strategy Notes`);
    }
  });

  it('Phase D regressions: preserves ● -> * and ○ -> (__), renders grid shapeLabel, dual hundredths-grid labels, k2-compare, k2-shape-diagram, and broken ruler startUnit without leaks', async () => {
    // 1. RC-S1 (● -> * and ○ -> (__)), RC-S2 (grid shapeLabel 'Area = 27'), RC-4A (dual hundredths-grid labels)
    const upperBuffer = await generateWorksheetPdf({
      title: 'Phase D Server PDF Regressions',
      subtitle: 'Grade 4 and 5 Vector Workspaces',
      directions: 'Solve each problem carefully.',
      grade: 4,
      includeAnswerKey: true,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: 'K.CC.B.4',
          prompt: 'Count the stars (● ● ● ● ●). How many stars are there?',
          expectedDisplay: '5',
          workspace: { kind: 'ten-frame', frameSize: 10, filledA: 5, hideCount: true },
        },
        {
          id: 2,
          unitLabel: 'Unit 3',
          standard: '5.NF.B.5',
          prompt: 'Without calculating, 6 × 3/4 is ______ 6 (○ <, =, or >).',
          expectedDisplay: '<',
          workspace: {
            kind: 'fraction-bars',
            bars: [{ total: 4, shaded: 3, label: '3/4' }],
            showBlankStrip: true,
          },
        },
        {
          id: 3,
          unitLabel: 'Unit 1',
          standard: '4.OA.B.4',
          prompt: 'Find all factor pairs for an area of 27.',
          expectedDisplay: '1×27, 3×9',
          workspace: {
            kind: 'shape-diagram',
            shapeType: 'polygon',
            gridCols: 12,
            gridRows: 6,
            shapeLabel: 'Area = 27',
          },
        },
        {
          id: 4,
          unitLabel: 'Unit 4',
          standard: '4.NF.C.7',
          prompt: 'Compare 1.4 and 1.35 using the hundredths grids.',
          expectedDisplay: '>',
          workspace: {
            kind: 'hundredths-grid',
            shadedA: 40,
            shadedB: 35,
            labelA: '1.4',
            labelB: '1.35',
          },
        },
      ],
    });

    expect(upperBuffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const upperPages = extractPdfPagesText(upperBuffer);
    expect(upperPages).toHaveLength(2);
    expect(upperPages[0]).toContain('* * * * *');
    expect(upperPages[0]).toContain('(__)');
    expect(upperPages[0]).toContain('Area = 27');
    const studentText = upperPages.slice(0, -1).join('\n');
    expect(studentText).toContain('1.4');
    expect(studentText).toContain('1.35');
    expect(upperPages[1]).toContain('Teacher Answer Key');

    // 2. K-2 new workspaces: k2-compare (all variants + equal-value number-line), k2-shape-diagram (all variants), and ruler-measure with startUnit
    const k2Specs: PdfWorkspaceSpec[] = [
      {
        kind: 'k2-compare',
        variant: 'ten-frames',
        labelA: 'Group A',
        valueA: 4,
        labelB: 'Group B',
        valueB: 7,
        hideComparison: true,
      },
      {
        kind: 'k2-compare',
        variant: 'number-line',
        valueA: 1,
        valueB: 3,
        hideComparison: true,
      },
      {
        kind: 'k2-compare',
        variant: 'number-line',
        valueA: 6,
        valueB: 6,
        hideComparison: true,
      },
      {
        kind: 'k2-compare',
        variant: 'balance-eq',
        labelA: '5 + 3',
        labelB: '4 + 4',
        hideComparison: true,
      },
      {
        kind: 'k2-compare',
        variant: 'length-order',
        items: [
          { label: 'Crayon', units: 6 },
          { label: 'Pencil', units: 9 },
          { label: 'Marker', units: 4 },
        ],
        unitLabel: 'cubes',
        hideComparison: true,
      },
      {
        kind: 'k2-compare',
        variant: 'weight-capacity',
        labelA: 'Apple',
        valueA: 4,
        labelB: 'Shoe',
        valueB: 9,
        unitLabel: 'blocks',
        hideComparison: true,
      },
      {
        kind: 'k2-shape-diagram',
        variant: 'flat-shape',
        shapeId: 'triangle',
        rotationDeg: 45,
      },
      {
        kind: 'k2-shape-diagram',
        variant: 'solid-shape',
        shapeId: 'cube',
      },
      {
        kind: 'k2-shape-diagram',
        variant: 'position',
        subjectLabel: 'Bird',
        anchorLabel: 'Tree',
      },
      {
        kind: 'k2-shape-diagram',
        variant: 'shape-puzzle',
        targetName: 'Hexagon',
        pieceName: 'triangles',
      },
      {
        kind: 'k2-shape-diagram',
        variant: 'equal-shares',
        shareShape: 'rectangle',
        shares: 3,
      },
      {
        kind: 'ruler-measure',
        unit: 'in',
        maxUnits: 12,
        startUnit: 3,
        objectUnits: 5,
        objectLabel: 'Ribbon',
        hideMeasurement: true,
      },
    ];

    for (const ws of k2Specs) {
      expect(() => PdfWorkspaceSchema.parse(ws)).not.toThrow();
    }

    for (let i = 0; i < k2Specs.length; i += 6) {
      const batch = k2Specs.slice(i, i + 6);
      const buffer = await generateWorksheetPdf({
        title: `Phase D K-2 Batch ${i / 6 + 1}`,
        subtitle: 'Kindergarten to Grade 2 Vector Regressions',
        directions: 'Solve each problem carefully.',
        grade: 1,
        includeAnswerKey: false,
        problems: batch.map((ws, idx) => ({
          id: idx + 1,
          unitLabel: `Unit ${idx + 1}`,
          standard: '1.OA.D.7',
          prompt: `Solve item ${idx + 1} using the diagram.`,
          expectedDisplay: 'OK',
          workStyle: 'box',
          workspace: ws,
        })),
      });

      expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
      const text = extractPdfContentText(buffer);
      if (batch.some((b) => b.kind === 'k2-compare' && b.variant === 'number-line' && b.valueA === 6)) {
        expect(text).toContain('A & B (6)');
      }
      if (batch.some((b) => b.kind === 'k2-compare' && b.variant === 'balance-eq')) {
        expect(text).toContain('5 + 3');
        expect(text).toContain('4 + 4');
        expect(text).not.toMatch(/\b(?:True|False)\b/i);
      }
      if (batch.some((b) => b.kind === 'k2-shape-diagram' && b.variant === 'equal-shares')) {
        expect(text).not.toMatch(/\b(?:Thirds|Halves|Fourths)\b/i);
      }
      if (batch.some((b) => b.kind === 'ruler-measure')) {
        expect(text).toContain('Ribbon: ?');
        expect(text).not.toContain('5 in');
      }
    }
  });

  it('wraps long metadata badges, sizes long Answer Key badges/headers without collisions, and paginates 8-problem Spanish sheets cleanly', async () => {
    const problems = Array.from({ length: 8 }, (_, idx) => ({
      id: idx + 1,
      unitLabel: `Unidad ${idx + 1} · Plano Cartesiano y Patrones Numéricos`,
      standard: '5.G.A.2',
      prompt: `Problema ${idx + 1}: ¿Cuántas unidades totales recorre el equipo si avanza según la regla del plano cartesiano?`,
      choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D'],
      expectedDisplay: '(2, 3), (6, 3), (6, 7), (2, 7), (10, 12), (14, 12)',
      clueReason:
        'Sigue la regla paso a paso: suma 4 en el eje x y suma 5 en el eje y para cada par ordenado consecutivo sin cambiar el orden.',
      workStyle: 'box' as const,
      workspace: {
        kind: 'coordinate-plane' as const,
        maxAxis: 10,
        points: [
          { x: 2, y: 3, label: 'A' },
          { x: 6, y: 3, label: 'B' },
        ],
      },
    }));

    const buf = await generateWorksheetPdf({
      title: 'Práctica Integral en Español (8 Problemas)',
      subtitle: 'Grado 5 · Repaso Completo',
      directions: 'Resuelve cada problema mostrando todos los pasos.',
      grade: 5,
      themeLabel: 'Makerspace Engineering Club Theme',
      readingLevelLabel: 'Challenge Extension Level',
      language: 'es',
      includeAnswerKey: true,
      vocab: [
        {
          term: 'Plano cartesiano',
          definition: 'Cuadrícula con eje horizontal x y eje vertical y para ubicar pares ordenados.',
        },
      ],
      problems,
    });

    const pagesInfo = extractPdfPagesInfo(buf);
    expect(pagesInfo).toHaveLength(2);
    const geom = auditPdfPageGeometry(pagesInfo);
    expect(geom.collisions).toEqual([]);
    expect(geom.boundsViolations).toEqual([]);
    expect(pagesInfo[0].text).toContain(SPANISH_PDF_LABELS.languageBadge!);
    expect(pagesInfo[0].text).toContain(SPANISH_PDF_LABELS.mathWordsBanner);
    expect(pagesInfo[1].text).toContain(SPANISH_PDF_LABELS.answerKeyPrefix);
  });
});
