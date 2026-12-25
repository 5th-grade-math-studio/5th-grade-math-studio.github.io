import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WarmUpVisualBoard } from '../components/warmUp/WarmUpVisualBoard.tsx';
import { ProblemVisual, WorksheetPrintLayout } from '../components/worksheet/WorksheetPrintLayout.tsx';
import {
  buildWorksheetPdfRequest,
  formatWorksheetPromptForPdf,
  resolveWorksheetGrade,
} from '../components/worksheet/PrintWorksheetButton.tsx';
import { buildWorksheetPdfRequest as buildPureWorksheetPdfRequest } from '../components/worksheet/worksheetPdfRequest.ts';
import type { WorksheetVisual } from '../components/worksheet/types.ts';
import { CURRICULUM_BY_GRADE, type GradeId } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import {
  WORKSHEET_BUILDERS,
  buildPdfAuditRequests,
  discoverWorksheetBuildersFromModules,
  evaluateQuestionDiagram,
  loadParsedStudioRoutes,
  parseStudioRoutesSource,
  runAppDiagramAudit,
  withSeededMathRandom,
  type MismatchFinding,
} from './diagramAudit/index.ts';
import { auditRenderedVisuals, checkRenderedProblemVisual } from './diagramAudit/renderedAudit.tsx';
import { EXIT_TICKET_TOPICS, generateExitTicket } from './exitTicket.ts';
import { deriveTopicPdfWorkspace, deriveTopicPrintVisual } from './printWorkspace.ts';

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('diagramAudit black-box acceptance & regression suite', () => {
  it('runs runAppDiagramAudit() deterministically across repeated invocations with zero findings', () => {
    const reportA = runAppDiagramAudit();
    const reportB = runAppDiagramAudit();

    expect(reportA.schemaVersion).toBe('1.0.0');
    expect(reportA.totalChecked).toBeGreaterThan(10_000);
    expect(reportB).toEqual(reportA);
    expect(reportA.findings.map((f) => f.id)).toEqual(reportB.findings.map((f) => f.id));
    expect(reportA.totalFindings).toBe(0);
    expect(reportA.uniqueFindings).toBe(0);
    expect(reportA.surfaceSummaries.map((s) => s.surface)).toEqual([
      'unit-worksheet',
      'exit-ticket',
      'review-packet',
      'word-problem-studio',
    ]);
    for (const summary of reportA.surfaceSummaries) {
      expect(summary.findingCount, `Unexpected findings on ${summary.surface}`).toBe(0);
      expect(summary.uniquePromptFindings, `Unexpected unique findings on ${summary.surface}`).toBe(0);
    }
  });

  it('fixes Screenshot Case 1 (rotated triangle -> k2-shape-diagram) while detector still flags synthetic blank Number Bond', () => {
    const prompt = 'How many straight sides does a triangle (turned 45°) have?';
    const printVisual = deriveTopicPrintVisual('gk-unit-3', prompt, 'K.G.B.4');
    const pdfWorkspace = deriveTopicPdfWorkspace('gk-unit-3', prompt, 'K.G.B.4');

    expect(printVisual).toEqual({
      kind: 'k2-shape-diagram',
      variant: 'flat-shape',
      shapeId: 'triangle',
      rotationDeg: 45,
    });
    expect(
      evaluateQuestionDiagram({
        surface: 'exit-ticket',
        generator: 'gk-unit-3',
        grade: 0,
        unitOrTopic: 'Kindergarten · Unit 3 · Flat Shapes',
        standard: 'K.G.B.4',
        prompt,
        expectedDisplay: '3',
        printVisual,
        pdfWorkspace,
        suspectedFiles: ['src/math/printWorkspace/gradeK.ts'],
      })
    ).toEqual([]);

    const syntheticFindings = evaluateQuestionDiagram({
      surface: 'exit-ticket',
      generator: 'gk-unit-3',
      grade: 0,
      unitOrTopic: 'Kindergarten · Unit 3 · Flat Shapes',
      standard: 'K.G.B.4',
      prompt,
      expectedDisplay: '3',
      printVisual: { kind: 'number-bond', whole: null, partA: null, partB: null, unknown: 'whole' },
      pdfWorkspace: { kind: 'number-bond', whole: null, partA: null, partB: null, unknown: 'whole' },
      suspectedFiles: ['src/math/printWorkspace/gradeK.ts'],
    });

    const categories = syntheticFindings.map((f) => f.category);
    expect(categories).toContain('blank-fallback');
    expect(categories).toContain('wrong-model');
  });

  it('fixes Screenshot Case 2 (fewer comparison -> k2-compare) while detector still flags synthetic empty Open Number Line', () => {
    const prompt = 'Which number is FEWER (less) between 1 apple and 3 pears?';
    const printVisual = deriveTopicPrintVisual('gk-unit-2', prompt, 'K.CC.C.7');
    const pdfWorkspace = deriveTopicPdfWorkspace('gk-unit-2', prompt, 'K.CC.C.7');

    expect(printVisual).toEqual({
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: 1,
      valueB: 3,
      hideComparison: true,
    });
    expect(
      evaluateQuestionDiagram({
        surface: 'exit-ticket',
        generator: 'gk-unit-2',
        grade: 0,
        unitOrTopic: 'Kindergarten · Unit 2 · Greater or Fewer Number',
        standard: 'K.CC.C.7',
        prompt,
        expectedDisplay: '1',
        printVisual,
        pdfWorkspace,
        suspectedFiles: ['src/math/printWorkspace/gradeK.ts'],
      })
    ).toEqual([]);

    const syntheticFindings = evaluateQuestionDiagram({
      surface: 'exit-ticket',
      generator: 'gk-unit-2',
      grade: 0,
      unitOrTopic: 'Kindergarten · Unit 2 · Greater or Fewer Number',
      standard: 'K.CC.C.7',
      prompt,
      expectedDisplay: '1',
      printVisual: { kind: 'open-number-line', min: 0, max: 10, start: 0, jumps: [], hideEnd: true },
      pdfWorkspace: { kind: 'open-number-line', min: 0, max: 10, start: 0, jumps: [], hideEnd: true },
      suspectedFiles: ['src/math/printWorkspace/gradeK.ts'],
    });

    const categories = syntheticFindings.map((f) => f.category);
    expect(categories).toContain('blank-fallback');
    expect(categories).toContain('wrong-model');
  });

  it('produces zero false positives on Screenshot Baseline: 10-counter Shake & Spill Number Bond', () => {
    const prompt = 'Maya shakes and spills 10 counters: 1 land amber and the rest land rose. Complete 10 = 1 + ?';
    const printVisual = deriveTopicPrintVisual('gk-unit-5', prompt, 'K.OA.A.3');
    const pdfWorkspace = deriveTopicPdfWorkspace('gk-unit-5', prompt, 'K.OA.A.3');

    expect(printVisual).toEqual({
      kind: 'number-bond',
      whole: 10,
      partA: 1,
      partB: null,
      unknown: 'partB',
    });

    const findings = evaluateQuestionDiagram({
      surface: 'exit-ticket',
      generator: 'gk-unit-5',
      grade: 0,
      unitOrTopic: 'Kindergarten · Unit 5 · Make 10',
      standard: 'K.OA.A.3',
      prompt,
      expectedDisplay: '9',
      printVisual,
      pdfWorkspace,
      suspectedFiles: ['src/math/printWorkspace/gradeK.ts'],
    });
    expect(findings).toEqual([]);

    const fullReport = runAppDiagramAudit();
    const falsePositives = fullReport.findings.filter((f) => f.prompt === prompt);
    expect(falsePositives).toEqual([]);
  });

  const validBaselines: Array<{
    name: string;
    grade: GradeId;
    generator: string;
    standard: string;
    prompt: string;
    expectedDisplay: string;
    printVisual: WorksheetVisual | undefined;
    pdfWorkspace: ReturnType<typeof deriveTopicPdfWorkspace>;
    allowUndefinedVisual?: boolean;
  }> = [
    {
      name: 'K ten-frame counting',
      grade: 0,
      generator: 'gk-unit-1',
      standard: 'K.CC.B.4',
      prompt: 'Count the stars: ●●●●●●●',
      expectedDisplay: '7',
      printVisual: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true },
      pdfWorkspace: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true },
    },
    {
      name: 'G1 base-ten-chart',
      grade: 1,
      generator: 'g1-unit-4',
      standard: '1.NBT.B.2',
      prompt: 'What number has 4 tens and 7 ones?',
      expectedDisplay: '47',
      printVisual: { kind: 'base-ten-chart', tens: 4, ones: 7, showValueBoxes: true, hideTotal: true },
      pdfWorkspace: { kind: 'base-ten-chart', tens: 4, ones: 7, showValueBoxes: true, hideTotal: true },
    },
    {
      name: 'G2 open-number-line skip count',
      grade: 2,
      generator: 'g2-unit-5',
      standard: '2.NBT.A.2',
      prompt: 'Skip-count by 10s (forward): 230, 240, 250, ___',
      expectedDisplay: '260',
      printVisual: { kind: 'open-number-line', min: 200, max: 300, start: 230, jumps: [10, 10, 10], hideEnd: true },
      pdfWorkspace: { kind: 'open-number-line', min: 200, max: 300, start: 230, jumps: [10, 10, 10], hideEnd: true },
    },
    {
      name: 'G2 clock-face',
      grade: 2,
      generator: 'g2-unit-6',
      standard: '2.MD.C.7',
      prompt: 'The hour hand is past 4 and the minute hand points to 7. What time is it?',
      expectedDisplay: '4:35',
      printVisual: { kind: 'clock-face', hour: 4, minute: 35, precision: '5-min', hideDigital: true },
      pdfWorkspace: { kind: 'clock-face', hour: 4, minute: 35, precision: '5-min', hideDigital: true },
    },
    {
      name: 'G2 coin-tray',
      grade: 2,
      generator: 'g2-unit-6',
      standard: '2.MD.C.8',
      prompt: 'Count the coins: 1 quarter, 2 dimes, and 3 pennies.',
      expectedDisplay: '48¢',
      printVisual: { kind: 'coin-tray', coins: ['quarter', 'dime', 'dime', 'penny', 'penny', 'penny'], hideTotal: true },
      pdfWorkspace: { kind: 'coin-tray', coins: ['quarter', 'dime', 'dime', 'penny', 'penny', 'penny'], hideTotal: true },
    },
    {
      name: 'G1 ruler-measure',
      grade: 1,
      generator: 'g1-unit-6',
      standard: '1.MD.A.2',
      prompt: 'Measure the pencil in inches. It spans 6 inches.',
      expectedDisplay: '6 in',
      printVisual: { kind: 'ruler-measure', unit: 'in', maxUnits: 12, objectUnits: 6, objectLabel: 'Pencil', hideMeasurement: true },
      pdfWorkspace: { kind: 'ruler-measure', unit: 'in', maxUnits: 12, objectUnits: 6, objectLabel: 'Pencil', hideMeasurement: true },
    },
    {
      name: 'G5 box-division',
      grade: 5,
      generator: 'unit-4',
      standard: '5.NBT.B.6',
      prompt: 'Divide 768 ÷ 24.',
      expectedDisplay: '32',
      printVisual: { kind: 'box-division', dividend: 768, divisor: 24, digits: 3, digitParts: [7, 6, 8] },
      pdfWorkspace: { kind: 'box-division', dividend: 768, divisor: 24, digits: 3 },
    },
    {
      name: 'G5 whole-multiply / area-model',
      grade: 5,
      generator: 'unit-4',
      standard: '5.NBT.B.5',
      prompt: 'Multiply 34 × 26.',
      expectedDisplay: '884',
      printVisual: { kind: 'whole-multiply', a: 34, b: 26, colLabels: ['30', '4'], rowLabels: ['20', '6'] },
      pdfWorkspace: { kind: 'area-model', factorA: 34, factorB: 26 },
    },
    {
      name: 'G5 coordinate-plane plot (non-spoiling)',
      grade: 5,
      generator: 'unit-7',
      standard: '5.G.A.1',
      prompt: 'Plot point A at (4, 7) on the coordinate grid.',
      expectedDisplay: '(4, 7)',
      printVisual: { kind: 'coordinate-plane', variant: 'plot', points: [] },
      pdfWorkspace: { kind: 'coordinate-plane', maxAxis: 10, points: [] },
    },
    {
      name: 'G3 equal-groups array',
      grade: 3,
      generator: 'g3-unit-1',
      standard: '3.OA.A.1',
      prompt: 'There are 4 rows with 6 tiles in each row. How many tiles in all?',
      expectedDisplay: '24',
      printVisual: { kind: 'g3-equal-groups', variant: 'array', groups: 4, size: 6, itemLabel: 'tiles' },
      pdfWorkspace: { kind: 'unit-grid', rows: 4, cols: 6 },
    },
    {
      name: 'G3 area-multiplication tile-count',
      grade: 3,
      generator: 'g3-unit-2',
      standard: '3.MD.C.7',
      prompt: 'A rectangle has 5 rows and 7 columns of unit squares. Find the area.',
      expectedDisplay: '35',
      printVisual: { kind: 'g3-area-multiplication', variant: 'tile-count', rows: 5, cols: 7 },
      pdfWorkspace: { kind: 'unit-grid', rows: 5, cols: 7 },
    },
    {
      name: 'G4 angles-shapes protractor',
      grade: 4,
      generator: 'g4-unit-7',
      standard: '4.MD.C.6',
      prompt: 'Measure the angle shown on the protractor.',
      expectedDisplay: '65°',
      printVisual: { kind: 'g4-angles-shapes', variant: 'protractor', angleA: 65 },
      pdfWorkspace: { kind: 'protractor', angleDeg: 65, showRay: true },
    },
    {
      name: 'G5 volume prism',
      grade: 5,
      generator: 'unit-1',
      standard: '5.MD.C.5',
      prompt: 'A box is 4 units long, 3 units wide, and 2 units tall. Find the volume.',
      expectedDisplay: '24',
      printVisual: { kind: 'volume', variant: 'prism', dimLabel: '4 × 3 × 2', cubes: [] },
      pdfWorkspace: { kind: 'volume-prism', variant: 'single', length: 4, width: 3, height: 2 },
    },
    {
      name: 'Whitelisted Geometry MCQ with undefined visual',
      grade: 3,
      generator: 'g3-unit-7',
      standard: '3.G.A.1',
      prompt: 'Which quadrilateral always has 4 right angles and 4 equal sides?',
      expectedDisplay: 'Square',
      printVisual: undefined,
      pdfWorkspace: undefined,
    },
  ];

  it.each(validBaselines)('passes representative valid baseline with zero false positives: $name', (tc) => {
    const findings = evaluateQuestionDiagram({
      surface: 'exit-ticket',
      generator: tc.generator,
      grade: tc.grade,
      unitOrTopic: tc.name,
      standard: tc.standard,
      prompt: tc.prompt,
      expectedDisplay: tc.expectedDisplay,
      printVisual: tc.printVisual,
      pdfWorkspace: tc.pdfWorkspace,
      allowUndefinedVisual: tc.allowUndefinedVisual,
      suspectedFiles: ['src/math/printWorkspace/index.ts'],
    });
    expect(findings).toEqual([]);
  });

  it('renders ProblemVisual & WorksheetPrintLayout across all auto-discovered unit worksheets with zero inline styles, zero Page-1 leaks, and PrintWorksheetButton PDF parity', () => {
    const parsedRoutes = loadParsedStudioRoutes();
    expect(parsedRoutes).toHaveLength(STUDIO_ROUTE_LIST.length);
    expect(WORKSHEET_BUILDERS.map((b) => b.id).sort()).toEqual(
      parsedRoutes.map((r) => r.unitDir).sort()
    );
    expect(WORKSHEET_BUILDERS).toHaveLength(STUDIO_ROUTE_LIST.length);

    for (const builder of WORKSHEET_BUILDERS) {
      const spec = withSeededMathRandom(101, () => builder.build());
      const fullMarkup = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec }));

      // Zero inline style="..." attributes anywhere in rendered worksheet HTML/SVG
      expect(fullMarkup, `${builder.id} emitted inline style`).not.toMatch(/\bstyle\s*=/i);

      const [studentSection] = fullMarkup.split('aria-label="Teacher Answer Key"');
      expect(studentSection).toBeTruthy();

      for (const prob of spec.problems) {
        const visualHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: prob.visual }));
        expect(visualHtml, `${builder.id}#${prob.id} ProblemVisual inline style`).not.toMatch(/\bstyle\s*=/i);

        // Verify explicit non-spoiling badges/readouts on ProblemVisual output
        if (prob.visual.kind === 'ten-frame') {
          expect(visualHtml).toContain('Total: ?');
        }
        if (prob.visual.kind === 'base-ten-chart') {
          expect(visualHtml).toContain('Total: ?');
        }
        if (prob.visual.kind === 'coin-tray') {
          expect(visualHtml).toContain('Total: ?¢');
        }
        if (prob.visual.kind === 'clock-face') {
          expect(visualHtml).toContain('?:??');
        }
        if (prob.visual.kind === 'open-number-line') {
          expect(visualHtml).toContain('Landing:');
          const landingMatch = visualHtml.match(/Landing:\s*(-?\d+)/);
          if (landingMatch) {
            // Only non-spoiling when the landing number is already given in the prompt (e.g., comparing a and b)
            expect(prob.prompt).toContain(landingMatch[1]);
            expect(landingMatch[1]).not.toBe(prob.answer);
          }
        }
        if (prob.visual.kind === 'ruler-measure') {
          expect(visualHtml).not.toMatch(/Length:\s*\d+\s*(?:in|cm)/);
        }
        if (prob.visual.kind === 'whole-multiply') {
          const cleanAnswer = prob.answer.replace(/,/g, '');
          const tableText = stripHtml(visualHtml);
          if (!prob.prompt.replace(/,/g, '').includes(cleanAnswer)) {
            expect(tableText, `${builder.id}#${prob.id} leaked ${prob.answer}`).not.toContain(cleanAnswer);
          }
        }
      }

      // Parity with PrintWorksheetButton.buildWorksheetPdfRequest
      const pdfReq = buildWorksheetPdfRequest(spec);
      expect(pdfReq.grade).toBe(builder.grade);
      expect(pdfReq.problems.length).toBe(Math.min(8, spec.problems.length));

      for (let i = 0; i < pdfReq.problems.length; i++) {
        const origProb = spec.problems[i];
        const reqProb = pdfReq.problems[i];
        expect(reqProb.id).toBe(origProb.id);
        expect(reqProb.expectedDisplay).toBe(origProb.answer.slice(0, 80));
        if (reqProb.workspace) {
          expect(reqProb.prompt).toBe(origProb.prompt.trim().slice(0, 600));
        } else {
          expect(reqProb.prompt).toBe(formatWorksheetPromptForPdf(origProb));
        }
      }
    }
  });

  it('renders ProblemVisual across all registry-derived exit ticket topics with zero inline styles and zero Page-1 answer leaks', () => {
    const expectedTopicIds = Object.values(CURRICULUM_BY_GRADE).flatMap((curr) => {
      const prefix = curr.grade === 5 ? '' : curr.grade === 0 ? 'gk-' : `g${curr.grade}-`;
      return [`${prefix}mixed`, ...curr.units.map((u) => `${prefix}${u.id}`)];
    });
    expect(EXIT_TICKET_TOPICS.map((t) => t.id).sort()).toEqual([...expectedTopicIds].sort());

    for (const topicMeta of EXIT_TICKET_TOPICS) {
      const questions = generateExitTicket(topicMeta.id, 6, 202605);
      for (const q of questions) {
        const printVisual = deriveTopicPrintVisual(topicMeta.id, q.prompt, q.standard);
        if (!printVisual) continue;

        const visualHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: printVisual }));
        expect(visualHtml, `${topicMeta.id}/${q.id} emitted inline style`).not.toMatch(/\bstyle\s*=/i);

        const promptLower = q.prompt.toLowerCase();
        const ansLower = q.expectedDisplay.toLowerCase();
        const promptContainsAnswer = ansLower.length > 0 && promptLower.includes(ansLower);

        if (!promptContainsAnswer) {
          if (printVisual.kind === 'ten-frame') {
            expect(visualHtml, `${topicMeta.id}/${q.id} ten-frame leak`).toContain('Total: ?');
          } else if (printVisual.kind === 'base-ten-chart') {
            expect(visualHtml, `${topicMeta.id}/${q.id} base-ten leak`).toContain('Total: ?');
          } else if (printVisual.kind === 'coin-tray') {
            expect(visualHtml, `${topicMeta.id}/${q.id} coin-tray leak`).toContain('Total: ?¢');
          } else if (printVisual.kind === 'clock-face') {
            expect(visualHtml, `${topicMeta.id}/${q.id} clock-face leak`).toContain('?:??');
          } else if (printVisual.kind === 'open-number-line') {
            expect(visualHtml, `${topicMeta.id}/${q.id} open-number-line leak`).not.toMatch(/Landing:\s*-?\d+/);
          } else if (printVisual.kind === 'ruler-measure') {
            expect(visualHtml, `${topicMeta.id}/${q.id} ruler-measure leak`).not.toMatch(/Length:\s*\d+/);
          } else if (
            printVisual.kind === 'g3-fractions-number-line' &&
            printVisual.variant === 'number-line'
          ) {
            expect(visualHtml, `${topicMeta.id}/${q.id} fraction line leak`).toContain('>?<');
          } else if (
            printVisual.kind === 'g4-angles-shapes' &&
            printVisual.variant === 'angle-sum' &&
            printVisual.totalAngle === undefined
          ) {
            expect(visualHtml, `${topicMeta.id}/${q.id} angle-sum total leak`).toContain('Total: ?°');
          }
        }
      }
    }
  });

  it('flags missing-operand on Grade 2 unit-worksheet g2-add-sub-1000-arrays single-operand base-ten-chart', () => {
    const addPrompt = 'Model 190 with base-ten blocks and add 351: 190 + 351 = ?';
    const addVisual: WorksheetVisual = {
      kind: 'base-ten-chart',
      hundreds: 1,
      tens: 9,
      ones: 0,
      showValueBoxes: true,
      hideTotal: true,
    };
    const addFindings = evaluateQuestionDiagram({
      surface: 'unit-worksheet',
      generator: 'unit-worksheet:g2-add-sub-1000-arrays',
      grade: 2,
      unitOrTopic: 'Grade 2 · Unit 7',
      standard: '2.NBT.B.7',
      prompt: addPrompt,
      expectedDisplay: '541',
      printVisual: addVisual,
      pdfWorkspace: { kind: 'base-ten-chart', hundreds: 1, tens: 9, ones: 0, hideTotal: true },
      suspectedFiles: ['src/units/g2-add-sub-1000-arrays/worksheet.ts'],
    });
    expect(addFindings.some((f) => f.category === 'missing-operand')).toBe(true);

    const subPrompt = 'Start with 670 in the base-ten chart and subtract 447: 670 − 447 = ?';
    const subVisual: WorksheetVisual = {
      kind: 'base-ten-chart',
      hundreds: 6,
      tens: 7,
      ones: 0,
      showValueBoxes: true,
      hideTotal: true,
    };
    const subFindings = evaluateQuestionDiagram({
      surface: 'unit-worksheet',
      generator: 'unit-worksheet:g2-add-sub-1000-arrays',
      grade: 2,
      unitOrTopic: 'Grade 2 · Unit 7',
      standard: '2.NBT.B.7',
      prompt: subPrompt,
      expectedDisplay: '223',
      printVisual: subVisual,
      pdfWorkspace: { kind: 'base-ten-chart', hundreds: 6, tens: 7, ones: 0, hideTotal: true },
      suspectedFiles: ['src/units/g2-add-sub-1000-arrays/worksheet.ts'],
    });
    expect(subFindings.some((f) => f.category === 'missing-operand')).toBe(true);
  });

  it('flags wrong-model on Kindergarten unit-worksheet gk-compare-numbers addition-jump open-number-line', () => {
    const prompt = 'Compare the numbers 4 and 1. Write >, <, or =.';
    const printVisual: WorksheetVisual = {
      kind: 'open-number-line',
      min: 0,
      max: 10,
      start: 1,
      jumps: [3],
      hideEnd: false,
    };
    const findings = evaluateQuestionDiagram({
      surface: 'unit-worksheet',
      generator: 'unit-worksheet:gk-compare-numbers',
      grade: 0,
      unitOrTopic: 'Kindergarten · Unit 2',
      standard: 'K.CC.C.7',
      prompt,
      expectedDisplay: '>',
      printVisual,
      pdfWorkspace: { kind: 'open-number-line', min: 0, max: 10, start: 1, jumps: [3], hideEnd: false },
      suspectedFiles: ['src/units/gk-compare-numbers/worksheet.ts'],
    });
    expect(findings.some((f) => f.category === 'wrong-model')).toBe(true);
  });

  it('emits place-value-table for G3-G5 rounding while detector still flags synthetic blank unlabeled rounding number-line PDFs', () => {
    const cases: Array<{ topic: 'g3-unit-3' | 'g4-unit-4' | 'unit-5'; grade: GradeId; standard: string; prompt: string; ans: string }> = [
      { topic: 'g3-unit-3', grade: 3, standard: '3.NBT.A.1', prompt: 'Round 602 to the nearest 100.', ans: '600' },
      { topic: 'g4-unit-4', grade: 4, standard: '4.NBT.A.3', prompt: 'Round 8,247 to the nearest 10.', ans: '8,250' },
      { topic: 'unit-5', grade: 5, standard: '5.NBT.A.4', prompt: 'Round 12.481 to the nearest tenth.', ans: '12.5' },
    ];

    for (const c of cases) {
      const printVisual = deriveTopicPrintVisual(c.topic, c.prompt, c.standard);
      const pdfWorkspace = deriveTopicPdfWorkspace(c.topic, c.prompt, c.standard);
      expect(pdfWorkspace?.kind).toBe('place-value-table');
      expect(
        evaluateQuestionDiagram({
          surface: 'exit-ticket',
          generator: c.topic,
          grade: c.grade,
          unitOrTopic: c.topic,
          standard: c.standard,
          prompt: c.prompt,
          expectedDisplay: c.ans,
          printVisual,
          pdfWorkspace,
          suspectedFiles: ['src/math/printWorkspace/index.ts'],
        })
      ).toEqual([]);

      const syntheticFindings = evaluateQuestionDiagram({
        surface: 'exit-ticket',
        generator: c.topic,
        grade: c.grade,
        unitOrTopic: c.topic,
        standard: c.standard,
        prompt: c.prompt,
        expectedDisplay: c.ans,
        printVisual,
        pdfWorkspace: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepDenom: 1,
          tickLabels: Array.from({ length: 11 }, () => ''),
        },
        suspectedFiles: ['src/math/printWorkspace/index.ts'],
      });
      expect(
        syntheticFindings.some((f) => f.category === 'pdf-parity-mismatch' || f.category === 'blank-fallback'),
        `Expected blank PDF number-line finding for ${c.topic}: ${c.prompt}`
      ).toBe(true);
    }
  });

  it('includes all auto-discovered unit worksheets (including fractions-ops with ○ glyph) in buildPdfAuditRequests()', () => {
    const requests = buildPdfAuditRequests();
    const unitGenerators = new Set(
      requests.filter((r) => r.surface === 'unit-worksheet').map((r) => r.generator)
    );
    expect(unitGenerators.has('unit-worksheet:fractions-ops')).toBe(true);
    expect(unitGenerators.size).toBe(WORKSHEET_BUILDERS.length);
    expect(buildWorksheetPdfRequest).toBe(buildPureWorksheetPdfRequest);
  });

  it('auto-discovers worksheet builders cleanly and rejects malformed exports or unresolved studioRoutes entries', () => {
    const parsed = parseStudioRoutesSource(`
      const AStudio = retryableLazy(() => import('../units/gk-alpha/AlphaStudio.tsx').then((m) => ({ default: m.AlphaStudio })));
      export const STUDIO_ROUTE_LIST: readonly StudioRouteEntry[] = [
        { path: '/gk/unit-1/alpha', grade: 0, component: AStudio },
        { path: '/g5/unit-1/beta', grade: 5, component: retryableLazy(() => import('../units/beta/BetaStudio.tsx').then(m => ({ default: m.BetaStudio }))) },
      ];
    `);
    expect(parsed).toEqual([
      { path: '/gk/unit-1/alpha', grade: 0, unitDir: 'gk-alpha', studioFile: 'AlphaStudio.tsx', exportName: 'AlphaStudio', routeIndex: 0 },
      { path: '/g5/unit-1/beta', grade: 5, unitDir: 'beta', studioFile: 'BetaStudio.tsx', exportName: 'BetaStudio', routeIndex: 1 },
    ]);

    expect(() =>
      parseStudioRoutesSource(`
        export const STUDIO_ROUTE_LIST = [{ path: '/broken/route', grade: 3, component: MissingVar }];
      `)
    ).toThrow(/\/broken\/route/);

    const sampleSpec = {
      title: 'Sample',
      subtitle: 'Kindergarten · K.CC.A.1',
      directions: 'Solve.',
      problems: [],
    };
    const discovered = discoverWorksheetBuildersFromModules(
      {
        '../../units/beta/worksheet.ts': { buildBetaWorksheet: () => sampleSpec },
        './gk-alpha/worksheet.ts': { buildGkAlphaWorksheet: () => sampleSpec },
        'src/units/g2-orphan/worksheet.ts': { buildG2OrphanWorksheet: () => sampleSpec },
      },
      parsed
    );
    expect(discovered.map((d) => ({ id: d.id, grade: d.grade, file: d.file }))).toEqual([
      { id: 'gk-alpha', grade: 0, file: 'src/units/gk-alpha/worksheet.ts' },
      { id: 'g2-orphan', grade: 2, file: 'src/units/g2-orphan/worksheet.ts' },
      { id: 'beta', grade: 5, file: 'src/units/beta/worksheet.ts' },
    ]);

    expect(() =>
      discoverWorksheetBuildersFromModules({
        '../../units/empty-unit/worksheet.ts': { helperFn: () => 1 },
      })
    ).toThrow(/src\/units\/empty-unit\/worksheet\.ts/);

    expect(() =>
      discoverWorksheetBuildersFromModules({
        '../../units/dup-unit/worksheet.ts': {
          buildOneWorksheet: () => sampleSpec,
          buildTwoWorksheet: () => sampleSpec,
        },
      })
    ).toThrow(/src\/units\/dup-unit\/worksheet\.ts/);
  });

  it('audits rendered ProblemVisual (unit worksheets across seeds, exit tickets, review packets) and WarmUpVisualBoard (revealed=false/true) with zero findings', () => {
    const res = auditRenderedVisuals();
    expect(res.checkedItems).toBeGreaterThan(2000);
    expect(res.findings).toEqual([]);

    const wodbHtmlHidden = renderToStaticMarkup(
      createElement(WarmUpVisualBoard, {
        revealed: false,
        wodbItems: [
          { label: 'A', display: '1/2', whyUnique: 'SECRET_A' },
          { label: 'B', display: '2/4', whyUnique: 'SECRET_B' },
          { label: 'C', display: '3/6', whyUnique: 'SECRET_C' },
          { label: 'D', display: '2/3', whyUnique: 'SECRET_D' },
        ],
      })
    );
    expect(wodbHtmlHidden).not.toContain('SECRET_A');
    expect(wodbHtmlHidden).not.toContain('Why A is unique:');

    const wodbHtmlShown = renderToStaticMarkup(
      createElement(WarmUpVisualBoard, {
        revealed: true,
        wodbItems: [
          { label: 'A', display: '1/2', whyUnique: 'SECRET_A' },
          { label: 'B', display: '2/4', whyUnique: 'SECRET_B' },
          { label: 'C', display: '3/6', whyUnique: 'SECRET_C' },
          { label: 'D', display: '2/3', whyUnique: 'SECRET_D' },
        ],
      })
    );
    expect(wodbHtmlShown).toContain('Why A is unique:');
    expect(wodbHtmlShown).toContain('SECRET_A');
  });

  it('enforces worksheetPdfRequest grade 0 Kindergarten fallbacks and truncation bounds', () => {
    expect(
      resolveWorksheetGrade({
        title: 'Counting Studio',
        subtitle: 'Counting Objects Practice',
        directions: 'Count carefully.',
        problems: [
          {
            id: 1,
            prompt: 'How many dots?',
            answer: '6',
            stepsSummary: 'Count each dot.',
            visual: { kind: 'ten-frame', frameSize: 10, filledA: 6, hideCount: true },
          },
        ],
      })
    ).toBe(0);

    expect(
      resolveWorksheetGrade({
        title: 'Kindergarten Geometry',
        subtitle: 'Unit 3 · K.G.A.2',
        directions: 'Identify the shape.',
        problems: [
          {
            id: 1,
            prompt: 'Name the shape.',
            answer: 'triangle',
            stepsSummary: 'Count 3 sides.',
            visual: { kind: 'k2-shape-diagram', variant: 'flat-shape', shapeId: 'triangle' },
          },
        ],
      })
    ).toBe(0);

    expect(
      resolveWorksheetGrade({
        title: 'Make 10',
        subtitle: 'Number Bonds Practice',
        directions: 'Find the missing part.',
        problems: [
          {
            id: 1,
            prompt: '10 = 4 + ?',
            answer: '6',
            stepsSummary: 'Count on from 4 to 10.',
            visual: { kind: 'number-bond', whole: 10, partA: 4, partB: null, unknown: 'partB' },
          },
        ],
      })
    ).toBe(0);

    const longProblems = Array.from({ length: 10 }, (_, idx) => ({
      id: idx + 1,
      prompt: `P${idx + 1} ` + 'x'.repeat(700),
      answer: 'A' + '9'.repeat(120),
      stepsSummary: 'S' + 'y'.repeat(500),
      visual: { kind: 'ten-frame' as const, frameSize: 10 as const, filledA: 5, hideCount: true },
    }));

    const pdfReq = buildPureWorksheetPdfRequest({
      title: 'T'.repeat(200),
      subtitle: 'Kindergarten · ' + 'S'.repeat(200),
      directions: 'D'.repeat(500),
      problems: longProblems,
    });

    expect(pdfReq.grade).toBe(0);
    expect(pdfReq.title.length).toBeLessThanOrEqual(120);
    expect(pdfReq.subtitle.length).toBeLessThanOrEqual(160);
    expect(pdfReq.directions.length).toBeLessThanOrEqual(400);
    expect(pdfReq.problems.length).toBe(8);
    expect(pdfReq.problems[0].prompt.length).toBeLessThanOrEqual(600);
    expect(pdfReq.problems[0].expectedDisplay.length).toBeLessThanOrEqual(80);
    expect((pdfReq.problems[0].hint ?? '').length).toBeLessThanOrEqual(400);
  });

  it('rejects negative rendered ProblemVisual states (hideCount=false, hideDigital=false) and verifies zero inline style=', () => {
    const leakFindings: MismatchFinding[] = [];
    checkRenderedProblemVisual(
      {
        surface: 'rendered-jsx',
        generator: 'neg:ten-frame',
        grade: 0,
        unitOrTopic: 'Unit 1',
        standard: 'K.CC.B.5',
        prompt: 'Count the dots in the ten frame.',
        expectedDisplay: '7',
        visual: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: false },
        suspectedFiles: ['src/components/worksheet/renderK2Visual.tsx'],
      },
      leakFindings
    );
    expect(leakFindings.some((f) => f.category === 'answer-leak')).toBe(true);

    const clockFindings: MismatchFinding[] = [];
    checkRenderedProblemVisual(
      {
        surface: 'rendered-jsx',
        generator: 'neg:clock-face',
        grade: 1,
        unitOrTopic: 'Unit 7',
        standard: '1.MD.B.3',
        prompt: 'What time does the clock show?',
        expectedDisplay: '4:30',
        visual: { kind: 'clock-face', hour: 4, minute: 30, precision: 'half-hour', hideDigital: false },
        suspectedFiles: ['src/components/worksheet/renderK2Visual.tsx'],
      },
      clockFindings
    );
    expect(clockFindings.some((f) => f.category === 'answer-leak')).toBe(true);

    const sampleHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true },
      })
    );
    expect(sampleHtml).not.toMatch(/\bstyle\s*=/i);
    expect(stripHtml(sampleHtml)).toContain('Total: ?');
  });
});
