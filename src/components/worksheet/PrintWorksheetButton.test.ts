/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../../context/ClassroomContext.tsx';
import { GRADE_LIST, type GradeId } from '../../data/curriculum.ts';
import { buildBoxDivisionWorksheet } from '../../units/box-division/worksheet.ts';
import { buildCoordinatePlaneWorksheet } from '../../units/coordinate-plane/worksheet.ts';
import { buildDecimalsAddSubWorksheet } from '../../units/decimals-add-sub/worksheet.ts';
import { buildDecimalsDivideWorksheet } from '../../units/decimals-divide/worksheet.ts';
import { buildDecimalsMultiplyWorksheet } from '../../units/decimals-multiply/worksheet.ts';
import { buildDecimalsPlaceValueWorksheet } from '../../units/decimals-place-value/worksheet.ts';
import { buildFractionsDivisionWorksheet } from '../../units/fractions-division/worksheet.ts';
import { buildFractionsOpsWorksheet } from '../../units/fractions-ops/worksheet.ts';
import { buildFractionsUnlikeWorksheet } from '../../units/fractions-unlike/worksheet.ts';
import { buildGkCounting10Worksheet } from '../../units/gk-counting-10/worksheet.ts';
import { buildGkCompareNumbersWorksheet } from '../../units/gk-compare-numbers/worksheet.ts';
import { buildGkFlatShapesWorksheet } from '../../units/gk-flat-shapes/worksheet.ts';
import { buildGkAddSubStoriesWorksheet } from '../../units/gk-add-sub-stories/worksheet.ts';
import { buildGkMake10Worksheet } from '../../units/gk-make-10/worksheet.ts';
import { buildGkTeenNumbersWorksheet } from '../../units/gk-teen-numbers/worksheet.ts';
import { buildGkSolidShapesMeasureWorksheet } from '../../units/gk-solid-shapes-measure/worksheet.ts';
import { buildG1AddSubDataWorksheet } from '../../units/g1-add-sub-data/worksheet.ts';
import { buildG1StoryProblemsWorksheet } from '../../units/g1-story-problems/worksheet.ts';
import { buildG1Within20Worksheet } from '../../units/g1-within-20/worksheet.ts';
import { buildG1NumbersTo99Worksheet } from '../../units/g1-numbers-to-99/worksheet.ts';
import { buildG1AddingWithin100Worksheet } from '../../units/g1-adding-within-100/worksheet.ts';
import { buildG1LengthMeasurementWorksheet } from '../../units/g1-length-measurement/worksheet.ts';
import { buildG1GeometryTimeWorksheet } from '../../units/g1-geometry-time/worksheet.ts';
import { buildG2AddSubDataWorksheet } from '../../units/g2-add-sub-data/worksheet.ts';
import { buildG2AddSub100Worksheet } from '../../units/g2-add-sub-100/worksheet.ts';
import { buildG2MeasuringLengthWorksheet } from '../../units/g2-measuring-length/worksheet.ts';
import { buildG2NumberLineOpsWorksheet } from '../../units/g2-number-line-ops/worksheet.ts';
import { buildG2NumbersTo1000Worksheet } from '../../units/g2-numbers-to-1000/worksheet.ts';
import { buildG2GeometryTimeMoneyWorksheet } from '../../units/g2-geometry-time-money/worksheet.ts';
import { buildG2AddSub1000ArraysWorksheet } from '../../units/g2-add-sub-1000-arrays/worksheet.ts';
import { buildG3AddSub1000Worksheet } from '../../units/g3-add-sub-1000/worksheet.ts';
import { buildG3AreaMultiplicationWorksheet } from '../../units/g3-area-multiplication/worksheet.ts';
import { buildG3EqualGroupsWorksheet } from '../../units/g3-equal-groups/worksheet.ts';
import { buildG3FractionsNumberLineWorksheet } from '../../units/g3-fractions-number-line/worksheet.ts';
import { buildG3MeasurementTimeWorksheet } from '../../units/g3-measurement-time/worksheet.ts';
import { buildG3MultiplicationDivisionWorksheet } from '../../units/g3-multiplication-division/worksheet.ts';
import { buildG3ScaledGraphsWorksheet } from '../../units/g3-scaled-graphs/worksheet.ts';
import { buildG3ShapesPerimeterWorksheet } from '../../units/g3-shapes-perimeter/worksheet.ts';
import { buildG4AnglesShapesWorksheet } from '../../units/g4-angles-shapes/worksheet.ts';
import { buildG4ComparisonMeasurementWorksheet } from '../../units/g4-comparison-measurement/worksheet.ts';
import { buildG4FactorsMultiplesWorksheet } from '../../units/g4-factors-multiples/worksheet.ts';
import { buildG4FractionEquivalenceWorksheet } from '../../units/g4-fraction-equivalence/worksheet.ts';
import { buildG4FractionOperationsWorksheet } from '../../units/g4-fraction-operations/worksheet.ts';
import { buildG4MultiDigitOpsWorksheet } from '../../units/g4-multi-digit-ops/worksheet.ts';
import { buildG4PlaceValueDecimalsWorksheet } from '../../units/g4-place-value-decimals/worksheet.ts';
import { buildPowersOfTenWorksheet } from '../../units/powers-of-ten/worksheet.ts';
import { buildVolumeWorksheet } from '../../units/volume/worksheet.ts';
import { buildWholeMultiplyWorksheet } from '../../units/whole-multiply/worksheet.ts';
import { ModeSwitcher } from '../ModeSwitcher.tsx';
import {
  PDF_FALLBACK_NOTICE,
  PrintWorksheetButton,
  WorksheetActionButtons,
  buildWorksheetPdfRequest,
  executeWorksheetPdfDownload,
  executeWorksheetPrint,
  extractStandards,
  formatWorksheetPromptForPdf,
  resolveWorksheetGrade,
  selectWorkStyle,
} from './PrintWorksheetButton.tsx';
import type { WorksheetProblem, WorksheetSpec } from './types.ts';

const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;

const studioSources = import.meta.glob<string>('../../units/**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const WORKSHEET_BUILDERS: Record<string, { grade: GradeId; build: () => WorksheetSpec }> = {
  '/gk/unit-1/counting-10': { grade: 0, build: buildGkCounting10Worksheet },
  '/gk/unit-2/compare-numbers': { grade: 0, build: buildGkCompareNumbersWorksheet },
  '/gk/unit-3/flat-shapes': { grade: 0, build: buildGkFlatShapesWorksheet },
  '/gk/unit-4/add-sub-stories': { grade: 0, build: buildGkAddSubStoriesWorksheet },
  '/gk/unit-5/make-10': { grade: 0, build: buildGkMake10Worksheet },
  '/gk/unit-6/teen-numbers': { grade: 0, build: buildGkTeenNumbersWorksheet },
  '/gk/unit-7/solid-shapes-measure': { grade: 0, build: buildGkSolidShapesMeasureWorksheet },
  '/g1/unit-1/add-sub-data': { grade: 1, build: buildG1AddSubDataWorksheet },
  '/g1/unit-2/story-problems': { grade: 1, build: buildG1StoryProblemsWorksheet },
  '/g1/unit-3/within-20': { grade: 1, build: buildG1Within20Worksheet },
  '/g1/unit-4/numbers-to-99': { grade: 1, build: buildG1NumbersTo99Worksheet },
  '/g1/unit-5/adding-within-100': { grade: 1, build: buildG1AddingWithin100Worksheet },
  '/g1/unit-6/length-measurement': { grade: 1, build: buildG1LengthMeasurementWorksheet },
  '/g1/unit-7/geometry-time': { grade: 1, build: buildG1GeometryTimeWorksheet },
  '/g2/unit-1/add-sub-data': { grade: 2, build: buildG2AddSubDataWorksheet },
  '/g2/unit-2/add-sub-100': { grade: 2, build: buildG2AddSub100Worksheet },
  '/g2/unit-3/measuring-length': { grade: 2, build: buildG2MeasuringLengthWorksheet },
  '/g2/unit-4/number-line-ops': { grade: 2, build: buildG2NumberLineOpsWorksheet },
  '/g2/unit-5/numbers-to-1000': { grade: 2, build: buildG2NumbersTo1000Worksheet },
  '/g2/unit-6/geometry-time-money': { grade: 2, build: buildG2GeometryTimeMoneyWorksheet },
  '/g2/unit-7/add-sub-1000-arrays': { grade: 2, build: buildG2AddSub1000ArraysWorksheet },
  '/division': { grade: 5, build: buildBoxDivisionWorksheet },
  '/unit-4/multiply': { grade: 5, build: buildWholeMultiplyWorksheet },
  '/unit-1/volume': { grade: 5, build: buildVolumeWorksheet },
  '/unit-2/fractions-division': { grade: 5, build: buildFractionsDivisionWorksheet },
  '/unit-3/fraction-ops': { grade: 5, build: buildFractionsOpsWorksheet },
  '/unit-6/unlike-fractions': { grade: 5, build: buildFractionsUnlikeWorksheet },
  '/decimals/place-value': { grade: 5, build: buildDecimalsPlaceValueWorksheet },
  '/decimals/add-subtract': { grade: 5, build: buildDecimalsAddSubWorksheet },
  '/unit-6/powers-of-10': { grade: 5, build: buildPowersOfTenWorksheet },
  '/decimals/multiply': { grade: 5, build: buildDecimalsMultiplyWorksheet },
  '/decimals/divide': { grade: 5, build: buildDecimalsDivideWorksheet },
  '/unit-7/coordinate-plane': { grade: 5, build: buildCoordinatePlaneWorksheet },
  '/g3/unit-1/equal-groups': { grade: 3, build: buildG3EqualGroupsWorksheet },
  '/g3/unit-1/scaled-graphs': { grade: 3, build: buildG3ScaledGraphsWorksheet },
  '/g3/unit-2/area-multiplication': { grade: 3, build: buildG3AreaMultiplicationWorksheet },
  '/g3/unit-3/add-sub-1000': { grade: 3, build: buildG3AddSub1000Worksheet },
  '/g3/unit-4/multiplication-division': { grade: 3, build: buildG3MultiplicationDivisionWorksheet },
  '/g3/unit-5/fractions-number-line': { grade: 3, build: buildG3FractionsNumberLineWorksheet },
  '/g3/unit-6/measurement-time': { grade: 3, build: buildG3MeasurementTimeWorksheet },
  '/g3/unit-7/shapes-perimeter': { grade: 3, build: buildG3ShapesPerimeterWorksheet },
  '/g4/unit-1/factors-multiples': { grade: 4, build: buildG4FactorsMultiplesWorksheet },
  '/g4/unit-2/fraction-equivalence': { grade: 4, build: buildG4FractionEquivalenceWorksheet },
  '/g4/unit-3/fraction-operations': { grade: 4, build: buildG4FractionOperationsWorksheet },
  '/g4/unit-4/place-value-decimals': { grade: 4, build: buildG4PlaceValueDecimalsWorksheet },
  '/g4/unit-5/comparison-measurement': { grade: 4, build: buildG4ComparisonMeasurementWorksheet },
  '/g4/unit-6/multi-digit-ops': { grade: 4, build: buildG4MultiDigitOpsWorksheet },
  '/g4/unit-7/angles-shapes': { grade: 4, build: buildG4AnglesShapesWorksheet },
};

const ALL_STUDIOS = GRADE_LIST.flatMap((g) =>
  g.units.flatMap((u) =>
    u.studios.map((s) => ({
      grade: g.grade,
      path: s.path,
      title: s.title,
      builder: WORKSHEET_BUILDERS[s.path],
    }))
  )
);

describe('PrintWorksheetButton PDF payload mapping across all 48 studios', () => {
  it.each(ALL_STUDIOS)(
    '$path maps to a bounded, valid PdfWorksheetRequest with exact grade and punctuation-free standard',
    ({ grade, path, builder }) => {
      expect(builder, `Missing builder for ${path}`).toBeDefined();
      expect(builder.grade).toBe(grade);

      const spec = builder.build();
      const req = buildWorksheetPdfRequest(spec);

      expect(req.grade).toBe(grade);
      expect(req.includeAnswerKey).toBe(true);
      expect(req.title.trim().length).toBeGreaterThan(0);
      expect(req.title.length).toBeLessThanOrEqual(120);
      expect(req.subtitle.trim().length).toBeGreaterThan(0);
      expect(req.subtitle.length).toBeLessThanOrEqual(160);
      expect(req.directions.trim().length).toBeGreaterThan(0);
      expect(req.directions.length).toBeLessThanOrEqual(400);
      expect(req.problems.length).toBeGreaterThanOrEqual(6);
      expect(req.problems.length).toBeLessThanOrEqual(8);

      for (const prob of req.problems) {
        expect(prob.unitLabel.trim().length).toBeGreaterThan(0);
        expect(prob.unitLabel.length).toBeLessThanOrEqual(60);
        expect(prob.unitLabel).not.toMatch(/[,.;:)\s]$/);

        expect(prob.standard.trim().length).toBeGreaterThan(0);
        expect(prob.standard.length).toBeLessThanOrEqual(40);
        expect(prob.standard).not.toMatch(/[,.;:)\s-]$/);

        expect(prob.prompt.trim().length).toBeGreaterThan(0);
        expect(prob.prompt.length).toBeLessThanOrEqual(600);
        expect(prob.expectedDisplay.trim().length).toBeGreaterThan(0);
        expect(prob.expectedDisplay.length).toBeLessThanOrEqual(80);
        expect(prob.hint).toBeDefined();
        expect(prob.hint!.trim().length).toBeGreaterThan(0);
        expect(prob.hint!.length).toBeLessThanOrEqual(400);
        expect(['box', 'grid', 'lines']).toContain(prob.workStyle);
        expect(prob.workspace).toBeDefined();
      }
    }
  );

  it('attaches workspace on visual problems without redundant reading clues and falls back to formatWorksheetPromptForPdf when workspace is undefined', () => {
    const req = buildWorksheetPdfRequest({
      title: 'Test Visual Sheet',
      subtitle: 'Unit 7 · 5.G.A.1',
      directions: 'Solve each problem.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Write the ordered pair for point P.',
          answer: '(4, 7)',
          stepsSummary: 'Move 4 right, 7 up.',
          visual: {
            kind: 'coordinate-plane',
            variant: 'read',
            points: [{ x: 4, y: 7, label: 'P' }],
          },
        },
        {
          id: 2,
          prompt: 'Plot point Q at (6, 2).',
          answer: '(6, 2)',
          stepsSummary: 'Move 6 right, 2 up.',
          visual: {
            kind: 'coordinate-plane',
            variant: 'plot',
            points: [{ x: 6, y: 2, label: 'Q' }],
          },
        },
        {
          id: 3,
          prompt: 'What time is shown on the analog clock?',
          answer: '3:42',
          stepsSummary: 'Read hour and minute hands.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'clock',
            hour: 3,
            minute: 42,
          },
        },
        {
          id: 4,
          prompt: 'Measure the angle shown on the protractor.',
          answer: '125°',
          stepsSummary: 'Read 125 degrees.',
          visual: {
            kind: 'g4-angles-shapes',
            variant: 'protractor',
            angleA: 125,
          },
        },
      ],
    });

    expect(req.problems[0].workspace).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 10,
      connectPolygon: false,
      points: [{ x: 4, y: 7, label: 'P' }],
    });
    expect(req.problems[0].prompt).toBe('Write the ordered pair for point P.');
    expect(req.problems[0].prompt).not.toContain('along the x-axis');

    expect(req.problems[1].workspace).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 10,
      connectPolygon: false,
      points: [],
    });

    expect(req.problems[2].workspace).toEqual({
      kind: 'clock',
      hour: 3,
      minute: 42,
    });
    expect(req.problems[2].prompt).toBe('What time is shown on the analog clock?');
    expect(req.problems[2].prompt).not.toContain('Clock hands:');

    expect(req.problems[3].workspace).toEqual({
      kind: 'protractor',
      angleDeg: 125,
      showRay: true,
    });
    expect(req.problems[3].prompt).toBe('Measure the angle shown on the protractor.');
    expect(req.problems[3].prompt).not.toContain('Protractor:');

    // Fallback when workspace is undefined -> formatWorksheetPromptForPdf is used
    const fallbackProblem: WorksheetProblem = {
      id: 1,
      prompt: 'Solve the word problem.',
      answer: '24',
      stepsSummary: 'Show your steps.',
      visual: { kind: 'synthetic-unmapped' } as unknown as WorksheetProblem['visual'],
    };
    const fallbackReq = buildWorksheetPdfRequest({
      title: 'Fallback Check',
      subtitle: 'Unit 1',
      directions: 'Solve.',
      columns: 2,
      problems: [fallbackProblem],
    });
    expect(fallbackReq.problems[0].workspace).toBeUndefined();
    expect(fallbackReq.problems[0].prompt).toBe(formatWorksheetPromptForPdf(fallbackProblem));
  });

  it('enriches diagram-dependent prompts with non-spoiling textual givens and selects appropriate workStyle', () => {
    const diagramCases: Array<{
      label: string;
      problem: WorksheetProblem;
      mustInclude: string[];
      mustNotInclude: string[];
      expectedWorkStyle: 'box' | 'grid' | 'lines';
    }> = [
      {
        label: 'g3-scaled-graphs picture',
        problem: {
          id: 1,
          prompt: 'How many total stickers do Lions and Tigers have?',
          answer: '35',
          stepsSummary: 'Multiply icon counts by 5 and add.',
          visual: {
            kind: 'g3-scaled-graphs',
            graphType: 'picture',
            scale: 5,
            title: 'Class Stickers',
            symbolLabel: 'stickers',
            categories: [
              { label: 'Lions', iconCount: 3 },
              { label: 'Tigers', iconCount: 4 },
            ],
          },
        },
        mustInclude: ['1 symbol = 5 stickers', 'Lions: 3 symbols', 'Tigers: 4 symbols'],
        mustNotInclude: ['35'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-shapes-perimeter missing-side',
        problem: {
          id: 2,
          prompt: 'Find the missing side when the perimeter is 26 cm.',
          answer: '8 cm',
          stepsSummary: 'Subtract known sides from 26.',
          visual: {
            kind: 'g3-shapes-perimeter',
            variant: 'missing-side',
            sides: [5, 7, 8, 6],
            missingIndex: 2,
            knownPerimeter: 26,
          },
        },
        mustInclude: ['Known sides: 5, 7, 6.'],
        mustNotInclude: ['8 cm'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-fractions-number-line',
        problem: {
          id: 3,
          prompt: 'What fraction is marked on the number line?',
          answer: '3/4',
          stepsSummary: 'Count 3 spaces of 1/4.',
          visual: {
            kind: 'g3-fractions-number-line',
            variant: 'number-line',
            numA: 3,
            denA: 4,
            maxWhole: 1,
            hidePointLabel: true,
          },
        },
        mustInclude: ['each whole from 0 to 1 has 4 equal spaces', 'point is 3 steps right of 0'],
        mustNotInclude: ['3/4'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time clock',
        problem: {
          id: 4,
          prompt: 'What time is shown on the analog clock?',
          answer: '3:42',
          stepsSummary: 'Hour hand past 3, 2 ticks past 8.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'clock',
            hour: 3,
            minute: 42,
          },
        },
        mustInclude: ['hour hand is past 3', 'minute hand is 2 ticks past 8'],
        mustNotInclude: ['3:42', ':42'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time ruler',
        problem: {
          id: 5,
          prompt: 'Measure the ribbon to the nearest quarter inch.',
          answer: '2 3/4 in',
          stepsSummary: '2 whole inches plus 3 quarter-inch marks.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'ruler',
            quarterInches: 11,
          },
        },
        mustInclude: ['passes 2 whole inches', 'reaches 3 quarter-inch marks past 2'],
        mustNotInclude: ['2 3/4'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time line-plot',
        problem: {
          id: 6,
          prompt: 'How many ribbons are longer than 1 inch?',
          answer: '3',
          stepsSummary: 'Count Xs above 1.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'line-plot',
            linePlotQuarters: [4, 5, 5, 6],
          },
        },
        mustInclude: ['Line plot X-marks (in):', '1 (1 X)', '1 1/4 (2 Xs)', '1 1/2 (1 X)'],
        mustNotInclude: ['3'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time beaker',
        problem: {
          id: 7,
          prompt: 'Read the liquid volume in the beaker.',
          answer: '450 mL',
          stepsSummary: '2 major marks of 200 mL plus 1 small tick of 50 mL.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'beaker',
            measureValue: 450,
            measureMax: 1000,
            unit: 'mL',
          },
        },
        mustInclude: ['Beaker (0–1,000 mL', '2 major marks and 1 small tick above 0'],
        mustNotInclude: ['450'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time scale',
        problem: {
          id: 8,
          prompt: 'Read the mass on the scale.',
          answer: '650 g',
          stepsSummary: '3 major intervals plus 1 small tick.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'scale',
            measureValue: 650,
            measureMax: 1000,
            unit: 'g',
          },
        },
        mustInclude: ['Scale (0–1,000 g dial', '3 major intervals and 1 small tick clockwise from 0'],
        mustNotInclude: ['650'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g4-angles-shapes protractor',
        problem: {
          id: 9,
          prompt: 'Measure the angle shown on the protractor.',
          answer: '125°',
          stepsSummary: 'Read 5° past 120°.',
          visual: {
            kind: 'g4-angles-shapes',
            variant: 'protractor',
            angleA: 125,
          },
        },
        mustInclude: ['Protractor: base ray at 0°, second ray at 5° past 120°.'],
        mustNotInclude: ['125°'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'coordinate-plane read',
        problem: {
          id: 10,
          prompt: 'Write the ordered pair for point P.',
          answer: '(4, 7)',
          stepsSummary: 'Move 4 right, 7 up.',
          visual: {
            kind: 'coordinate-plane',
            variant: 'read',
            points: [{ x: 4, y: 7, label: 'P' }],
          },
        },
        mustInclude: ['move 4 units right along the x-axis, then 7 units up along the y-axis'],
        mustNotInclude: ['(4, 7)'],
        expectedWorkStyle: 'grid',
      },
    ];

    for (const tc of diagramCases) {
      const enriched = formatWorksheetPromptForPdf(tc.problem);
      expect(enriched.length, tc.label).toBeLessThanOrEqual(600);
      for (const snippet of tc.mustInclude) {
        expect(enriched, `${tc.label} missing "${snippet}"`).toContain(snippet);
      }
      for (const forbidden of tc.mustNotInclude) {
        expect(enriched, `${tc.label} leaked "${forbidden}"`).not.toContain(forbidden);
      }
      expect(selectWorkStyle(tc.problem.visual), tc.label).toBe(tc.expectedWorkStyle);
    }

    // Also verify grid workStyle for area/multiply visuals
    expect(
      selectWorkStyle({
        kind: 'g3-equal-groups',
        variant: 'array',
        groups: 3,
        size: 4,
        itemLabel: 'stars',
      })
    ).toBe('grid');
    expect(
      selectWorkStyle({
        kind: 'g4-multi-digit-ops',
        variant: 'area-2d',
        a: 24,
        b: 15,
      })
    ).toBe('grid');
  });

  it('resolves K-2 grades and extracts K/1/2 CCSS standards cleanly', () => {
    expect(extractStandards('Kindergarten · Unit 2 · K.CC.B.4 / K.OA.A.1')).toBe('K.CC.B.4, K.OA.A.1');
    expect(extractStandards('Grade 1 · Unit 3 · 1.OA.C.6, 1.NBT.B.2')).toBe('1.OA.C.6, 1.NBT.B.2');
    expect(extractStandards('Grade 2 · Unit 6 · 2.MD.C.7 / 2.MD.C.8')).toBe('2.MD.C.7, 2.MD.C.8');

    const kSpec: WorksheetSpec = {
      title: 'Kindergarten Ten Frame Sheet',
      subtitle: 'Kindergarten · Unit 2 · K.OA.A.1',
      directions: 'Count the dots.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'How many counters?',
          answer: '7',
          stepsSummary: '5 + 2 = 7',
          visual: { kind: 'ten-frame', frameSize: 10, filledA: 5, filledB: 2, hideCount: true },
        },
      ],
    };
    expect(resolveWorksheetGrade(kSpec)).toBe(0);
    const kReq = buildWorksheetPdfRequest(kSpec);
    expect(kReq.grade).toBe(0);
    expect(kReq.problems[0].standard).toBe('K.OA.A.1');
    expect(kReq.problems[0].workspace?.kind).toBe('ten-frame');

    const g1Spec: WorksheetSpec = {
      title: 'Grade 1 Number Line',
      subtitle: 'Grade 1 · Unit 4 · 1.NBT.C.4',
      directions: 'Add using jumps.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Start at 14 and jump +10, +2.',
          answer: '26',
          stepsSummary: '14 + 10 + 2 = 26',
          visual: { kind: 'open-number-line', min: 0, max: 50, start: 14, jumps: [10, 2], hideEnd: true },
        },
      ],
    };
    expect(resolveWorksheetGrade(g1Spec)).toBe(1);
    expect(buildWorksheetPdfRequest(g1Spec).grade).toBe(1);

    const g2Spec: WorksheetSpec = {
      title: 'Grade 2 Coins & Measurement',
      subtitle: 'Grade 2 · Unit 6 · 2.MD.C.8',
      directions: 'Find the total value.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Count the coins.',
          answer: '35¢',
          stepsSummary: '25 + 10 = 35',
          visual: { kind: 'coin-tray', coins: ['quarter', 'dime'], hideTotal: true },
        },
      ],
    };
    expect(resolveWorksheetGrade(g2Spec)).toBe(2);
    expect(buildWorksheetPdfRequest(g2Spec).grade).toBe(2);
  });
});

describe('PrintWorksheetButton, ModeSwitcher, and PDF download orchestration', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.stubEnv('VITE_API_BASE_URL', '');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('hides Download PDF and keeps Print Worksheet when VITE_API_BASE_URL is unconfigured', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const buttonHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(PrintWorksheetButton, {
          buildWorksheet: buildBoxDivisionWorksheet,
        })
      )
    );

    expect(buttonHtml).toContain('Print Worksheet');
    expect(buttonHtml).not.toContain('Download PDF');
    expect(buttonHtml).not.toMatch(/\sstyle\s*=/i);
    expect(buttonHtml).not.toMatch(FORBIDDEN_AI_WORDS);

    const modeHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ModeSwitcher, {
          mode: 'guided',
          onChange: vi.fn(),
          colorKey: [],
          onPrintWorksheet: vi.fn(),
          onDownloadPdf: vi.fn(),
        })
      )
    );
    expect(modeHtml).toContain('Print Worksheet');
    expect(modeHtml).not.toContain('Download PDF');

    const printMock = vi.fn();
    vi.stubGlobal('window', { print: printMock });
    const setSheetMock = vi.fn();
    executeWorksheetPrint(buildBoxDivisionWorksheet, setSheetMock);
    expect(setSheetMock).toHaveBeenCalledTimes(1);
    expect(printMock).toHaveBeenCalledTimes(1);

    const pdfOutcome = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(pdfOutcome).toEqual({
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders Download PDF + loading/notice states and executes POST /api/v1/pdf/worksheet when configured', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');

    // 1. Default configured UI
    const readyHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(PrintWorksheetButton, {
          buildWorksheet: buildBoxDivisionWorksheet,
        })
      )
    );
    expect(readyHtml).toContain('Download PDF');
    expect(readyHtml).toContain('Print Worksheet');
    expect(readyHtml).toContain('min-h-[44px]');
    expect(readyHtml).not.toMatch(/\sstyle\s*=/i);

    // 2. Loading state (Creating PDF... + disabled)
    const loadingHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(WorksheetActionButtons, {
          onPrint: vi.fn(),
          onDownloadPdf: vi.fn(),
          pdfLoading: true,
        })
      )
    );
    expect(loadingHtml).toContain('Creating PDF...');
    expect(loadingHtml).toMatch(/disabled=""|disabled(?:\s|>)/);

    // 3. ModeSwitcher places pdfNotice below the lg:flex-row mode/action bar
    const modeNoticeHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ModeSwitcher, {
          mode: 'guided',
          onChange: vi.fn(),
          colorKey: [],
          onPrintWorksheet: vi.fn(),
          onDownloadPdf: vi.fn(),
          pdfLoading: false,
          pdfNotice: PDF_FALLBACK_NOTICE,
        })
      )
    );
    expect(modeNoticeHtml).toContain('Download PDF');
    expect(modeNoticeHtml).toContain('Print Worksheet');
    expect(modeNoticeHtml).toContain('role="status"');
    expect(modeNoticeHtml).toContain(PDF_FALLBACK_NOTICE);
    expect(modeNoticeHtml.indexOf('Print Worksheet')).toBeLessThan(
      modeNoticeHtml.indexOf(PDF_FALLBACK_NOTICE)
    );
    expect(modeNoticeHtml).not.toMatch(FORBIDDEN_AI_WORDS);

    // 4. Successful executeWorksheetPdfDownload -> POST with credentials omit + savePdfBlob
    const clickMock = vi.fn();
    const removeMock = vi.fn();
    const appendChildMock = vi.fn();
    const fakeAnchor = {
      href: '',
      download: '',
      rel: '',
      click: clickMock,
      remove: removeMock,
    };
    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(fakeAnchor),
      body: { appendChild: appendChildMock },
    });
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:worksheet-1');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const pdfBlob = new Blob(['%PDF-1.4 worksheet'], { type: 'application/pdf' });
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(pdfBlob, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="box-division-sheet.pdf"',
        },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const okResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(okResult).toEqual({
      ok: true,
      aborted: false,
      notice: null,
      filename: 'box-division-sheet.pdf',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.elementarymath.org/api/v1/pdf/worksheet');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(fakeAnchor.download).toBe('box-division-sheet.pdf');
    expect(clickMock).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:worksheet-1');

    // 5. ABORTED signal returns silently with notice: null
    const abortCtrl = new AbortController();
    abortCtrl.abort();
    const abortedResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet, {
      signal: abortCtrl.signal,
    });
    expect(abortedResult).toEqual({
      ok: false,
      aborted: true,
      notice: null,
    });

    // 6. HTTP error and network error return PDF_FALLBACK_NOTICE
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Service Unavailable', { status: 503 }))
    );
    const httpErrResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(httpErrResult).toEqual({
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const netErrResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(netErrResult).toEqual({
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    });
  });

  it('wires triggerDownloadPdf, pdfLoading, and pdfNotice to ModeSwitcher across all 48 studios', () => {
    const entries = Object.entries(studioSources);
    expect(entries).toHaveLength(48);

    for (const [file, src] of entries) {
      expect(src, `${file} must destructure triggerDownloadPdf`).toContain('triggerDownloadPdf');
      expect(src, `${file} must destructure pdfLoading`).toContain('pdfLoading');
      expect(src, `${file} must destructure pdfNotice`).toContain('pdfNotice');
      expect(src, `${file} must pass triggerDownloadPdf to onDownloadPdf`).toMatch(
        /onDownloadPdf=\{(?:triggerDownloadPdf\b|[\s\S]{0,60}triggerDownloadPdf\s*\(\s*\))/
      );
      expect(src, `${file} must pass pdfLoading={pdfLoading}`).toContain('pdfLoading={pdfLoading}');
      expect(src, `${file} must pass pdfNotice={pdfNotice}`).toContain('pdfNotice={pdfNotice}');
    }
  });
});
