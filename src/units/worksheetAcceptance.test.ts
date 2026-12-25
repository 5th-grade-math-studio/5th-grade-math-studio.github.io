/// <reference types="vite/client" />
import { describe, expect, it, vi } from 'vitest';
import type { WorksheetSpec, WorksheetVisual } from '../components/worksheet/types.ts';
import { GRADE_LIST } from '../data/curriculum.ts';
import { STUDIO_ROUTES, getStudioRoute } from '../data/studioRoutes.ts';
import appSource from '../App.tsx?raw';
import { GRAPH_DATASETS } from '../math/g2AddSubData.ts';
import { shiftByPowerOfTen } from '../math/powersOfTen.ts';
import { buildBoxDivisionWorksheet } from './box-division/worksheet.ts';
import { buildCoordinatePlaneWorksheet } from './coordinate-plane/worksheet.ts';
import { buildDecimalsAddSubWorksheet } from './decimals-add-sub/worksheet.ts';
import { buildDecimalsDivideWorksheet } from './decimals-divide/worksheet.ts';
import { buildDecimalsMultiplyWorksheet } from './decimals-multiply/worksheet.ts';
import { buildDecimalsPlaceValueWorksheet } from './decimals-place-value/worksheet.ts';
import { buildFractionsDivisionWorksheet } from './fractions-division/worksheet.ts';
import { buildFractionsOpsWorksheet } from './fractions-ops/worksheet.ts';
import { buildFractionsUnlikeWorksheet } from './fractions-unlike/worksheet.ts';
import { buildGkCounting10Worksheet } from './gk-counting-10/worksheet.ts';
import { buildGkCompareNumbersWorksheet } from './gk-compare-numbers/worksheet.ts';
import { buildGkFlatShapesWorksheet } from './gk-flat-shapes/worksheet.ts';
import { buildGkAddSubStoriesWorksheet } from './gk-add-sub-stories/worksheet.ts';
import { buildGkMake10Worksheet } from './gk-make-10/worksheet.ts';
import { buildGkTeenNumbersWorksheet } from './gk-teen-numbers/worksheet.ts';
import { buildGkSolidShapesMeasureWorksheet } from './gk-solid-shapes-measure/worksheet.ts';
import { buildG1AddSubDataWorksheet } from './g1-add-sub-data/worksheet.ts';
import { buildG1StoryProblemsWorksheet } from './g1-story-problems/worksheet.ts';
import { buildG1Within20Worksheet } from './g1-within-20/worksheet.ts';
import { buildG1NumbersTo99Worksheet } from './g1-numbers-to-99/worksheet.ts';
import { buildG1AddingWithin100Worksheet } from './g1-adding-within-100/worksheet.ts';
import { buildG1LengthMeasurementWorksheet } from './g1-length-measurement/worksheet.ts';
import { buildG1GeometryTimeWorksheet } from './g1-geometry-time/worksheet.ts';
import { buildG2AddSubDataWorksheet } from './g2-add-sub-data/worksheet.ts';
import { buildG2AddSub100Worksheet } from './g2-add-sub-100/worksheet.ts';
import { buildG2MeasuringLengthWorksheet } from './g2-measuring-length/worksheet.ts';
import { buildG2NumberLineOpsWorksheet } from './g2-number-line-ops/worksheet.ts';
import { buildG2NumbersTo1000Worksheet } from './g2-numbers-to-1000/worksheet.ts';
import { buildG2GeometryTimeMoneyWorksheet } from './g2-geometry-time-money/worksheet.ts';
import { buildG2AddSub1000ArraysWorksheet } from './g2-add-sub-1000-arrays/worksheet.ts';
import { buildG3AddSub1000Worksheet } from './g3-add-sub-1000/worksheet.ts';
import { buildG3AreaMultiplicationWorksheet } from './g3-area-multiplication/worksheet.ts';
import { buildG3EqualGroupsWorksheet } from './g3-equal-groups/worksheet.ts';
import { buildG3FractionsNumberLineWorksheet } from './g3-fractions-number-line/worksheet.ts';
import { buildG3MeasurementTimeWorksheet } from './g3-measurement-time/worksheet.ts';
import { buildG3MultiplicationDivisionWorksheet } from './g3-multiplication-division/worksheet.ts';
import { buildG3ScaledGraphsWorksheet } from './g3-scaled-graphs/worksheet.ts';
import { buildG3ShapesPerimeterWorksheet } from './g3-shapes-perimeter/worksheet.ts';
import { buildG4AnglesShapesWorksheet } from './g4-angles-shapes/worksheet.ts';
import { buildG4ComparisonMeasurementWorksheet } from './g4-comparison-measurement/worksheet.ts';
import { buildG4FactorsMultiplesWorksheet } from './g4-factors-multiples/worksheet.ts';
import { buildG4FractionEquivalenceWorksheet } from './g4-fraction-equivalence/worksheet.ts';
import { buildG4FractionOperationsWorksheet } from './g4-fraction-operations/worksheet.ts';
import { buildG4MultiDigitOpsWorksheet } from './g4-multi-digit-ops/worksheet.ts';
import { buildG4PlaceValueDecimalsWorksheet } from './g4-place-value-decimals/worksheet.ts';
import { buildPowersOfTenWorksheet } from './powers-of-ten/worksheet.ts';
import { buildVolumeWorksheet } from './volume/worksheet.ts';
import { buildWholeMultiplyWorksheet } from './whole-multiply/worksheet.ts';

interface BuilderEntry {
  name: string;
  expectedKind: WorksheetVisual['kind'] | readonly WorksheetVisual['kind'][];
  build: () => WorksheetSpec;
}

const WORKSHEET_BUILDERS: Record<string, BuilderEntry> = {
  '/gk/unit-1/counting-10': {
    name: 'gk-counting-10',
    expectedKind: ['ten-frame', 'open-number-line'],
    build: buildGkCounting10Worksheet,
  },
  '/gk/unit-2/compare-numbers': {
    name: 'gk-compare-numbers',
    expectedKind: ['ten-frame', 'open-number-line', 'k2-compare'],
    build: buildGkCompareNumbersWorksheet,
  },
  '/gk/unit-3/flat-shapes': {
    name: 'gk-flat-shapes',
    expectedKind: ['number-bond', 'ten-frame'],
    build: buildGkFlatShapesWorksheet,
  },
  '/gk/unit-4/add-sub-stories': {
    name: 'gk-add-sub-stories',
    expectedKind: ['ten-frame', 'number-bond'],
    build: buildGkAddSubStoriesWorksheet,
  },
  '/gk/unit-5/make-10': {
    name: 'gk-make-10',
    expectedKind: ['ten-frame', 'number-bond'],
    build: buildGkMake10Worksheet,
  },
  '/gk/unit-6/teen-numbers': {
    name: 'gk-teen-numbers',
    expectedKind: ['ten-frame', 'base-ten-chart', 'number-bond', 'open-number-line'],
    build: buildGkTeenNumbersWorksheet,
  },
  '/gk/unit-7/solid-shapes-measure': {
    name: 'gk-solid-shapes-measure',
    expectedKind: ['ruler-measure', 'number-bond', 'ten-frame'],
    build: buildGkSolidShapesMeasureWorksheet,
  },
  '/g1/unit-1/add-sub-data': {
    name: 'g1-add-sub-data',
    expectedKind: ['ten-frame', 'number-bond'],
    build: buildG1AddSubDataWorksheet,
  },
  '/g1/unit-2/story-problems': {
    name: 'g1-story-problems',
    expectedKind: ['ten-frame', 'number-bond'],
    build: buildG1StoryProblemsWorksheet,
  },
  '/g1/unit-3/within-20': {
    name: 'g1-within-20',
    expectedKind: ['ten-frame', 'number-bond'],
    build: buildG1Within20Worksheet,
  },
  '/g1/unit-4/numbers-to-99': {
    name: 'g1-numbers-to-99',
    expectedKind: ['base-ten-chart', 'open-number-line'],
    build: buildG1NumbersTo99Worksheet,
  },
  '/g1/unit-5/adding-within-100': {
    name: 'g1-adding-within-100',
    expectedKind: ['base-ten-chart', 'open-number-line'],
    build: buildG1AddingWithin100Worksheet,
  },
  '/g1/unit-6/length-measurement': {
    name: 'g1-length-measurement',
    expectedKind: ['ruler-measure', 'open-number-line'],
    build: buildG1LengthMeasurementWorksheet,
  },
  '/g1/unit-7/geometry-time': {
    name: 'g1-geometry-time',
    expectedKind: ['clock-face', 'number-bond'],
    build: buildG1GeometryTimeWorksheet,
  },
  '/g2/unit-1/add-sub-data': {
    name: 'g2-add-sub-data',
    expectedKind: ['ten-frame', 'number-bond'],
    build: buildG2AddSubDataWorksheet,
  },
  '/g2/unit-2/add-sub-100': {
    name: 'g2-add-sub-100',
    expectedKind: ['base-ten-chart', 'number-bond'],
    build: buildG2AddSub100Worksheet,
  },
  '/g2/unit-3/measuring-length': {
    name: 'g2-measuring-length',
    expectedKind: ['ruler-measure', 'open-number-line'],
    build: buildG2MeasuringLengthWorksheet,
  },
  '/g2/unit-4/number-line-ops': {
    name: 'g2-number-line-ops',
    expectedKind: 'open-number-line',
    build: buildG2NumberLineOpsWorksheet,
  },
  '/g2/unit-5/numbers-to-1000': {
    name: 'g2-numbers-to-1000',
    expectedKind: ['base-ten-chart', 'open-number-line'],
    build: buildG2NumbersTo1000Worksheet,
  },
  '/g2/unit-6/geometry-time-money': {
    name: 'g2-geometry-time-money',
    expectedKind: ['clock-face', 'coin-tray'],
    build: buildG2GeometryTimeMoneyWorksheet,
  },
  '/g2/unit-7/add-sub-1000-arrays': {
    name: 'g2-add-sub-1000-arrays',
    expectedKind: ['base-ten-chart', 'ten-frame', 'open-number-line', 'g3-add-sub-1000'],
    build: buildG2AddSub1000ArraysWorksheet,
  },
  '/division': { name: 'box-division', expectedKind: 'box-division', build: buildBoxDivisionWorksheet },
  '/unit-4/multiply': { name: 'whole-multiply', expectedKind: 'whole-multiply', build: buildWholeMultiplyWorksheet },
  '/unit-1/volume': { name: 'volume', expectedKind: 'volume', build: buildVolumeWorksheet },
  '/unit-2/fractions-division': { name: 'fractions-division', expectedKind: 'fractions-division', build: buildFractionsDivisionWorksheet },
  '/unit-3/fraction-ops': { name: 'fractions-ops', expectedKind: 'fractions-ops', build: buildFractionsOpsWorksheet },
  '/unit-6/unlike-fractions': { name: 'fractions-unlike', expectedKind: 'fractions-unlike', build: buildFractionsUnlikeWorksheet },
  '/decimals/place-value': { name: 'decimals-place-value', expectedKind: 'decimals-place-value', build: buildDecimalsPlaceValueWorksheet },
  '/decimals/add-subtract': { name: 'decimals-add-sub', expectedKind: 'decimals-add-sub', build: buildDecimalsAddSubWorksheet },
  '/unit-6/powers-of-10': { name: 'powers-of-ten', expectedKind: 'powers-of-ten', build: buildPowersOfTenWorksheet },
  '/decimals/multiply': { name: 'decimals-multiply', expectedKind: 'decimals-multiply', build: buildDecimalsMultiplyWorksheet },
  '/decimals/divide': { name: 'decimals-divide', expectedKind: 'decimals-divide', build: buildDecimalsDivideWorksheet },
  '/unit-7/coordinate-plane': { name: 'coordinate-plane', expectedKind: 'coordinate-plane', build: buildCoordinatePlaneWorksheet },
  '/g3/unit-1/equal-groups': { name: 'g3-equal-groups', expectedKind: 'g3-equal-groups', build: buildG3EqualGroupsWorksheet },
  '/g3/unit-1/scaled-graphs': { name: 'g3-scaled-graphs', expectedKind: 'g3-scaled-graphs', build: buildG3ScaledGraphsWorksheet },
  '/g3/unit-2/area-multiplication': { name: 'g3-area-multiplication', expectedKind: 'g3-area-multiplication', build: buildG3AreaMultiplicationWorksheet },
  '/g3/unit-3/add-sub-1000': { name: 'g3-add-sub-1000', expectedKind: 'g3-add-sub-1000', build: buildG3AddSub1000Worksheet },
  '/g3/unit-4/multiplication-division': { name: 'g3-multiplication-division', expectedKind: 'g3-multiplication-division', build: buildG3MultiplicationDivisionWorksheet },
  '/g3/unit-5/fractions-number-line': { name: 'g3-fractions-number-line', expectedKind: 'g3-fractions-number-line', build: buildG3FractionsNumberLineWorksheet },
  '/g3/unit-6/measurement-time': { name: 'g3-measurement-time', expectedKind: 'g3-measurement-time', build: buildG3MeasurementTimeWorksheet },
  '/g3/unit-7/shapes-perimeter': { name: 'g3-shapes-perimeter', expectedKind: 'g3-shapes-perimeter', build: buildG3ShapesPerimeterWorksheet },
  '/g4/unit-1/factors-multiples': { name: 'g4-factors-multiples', expectedKind: 'g4-factors-multiples', build: buildG4FactorsMultiplesWorksheet },
  '/g4/unit-2/fraction-equivalence': { name: 'g4-fraction-equivalence', expectedKind: 'g4-fraction-equivalence', build: buildG4FractionEquivalenceWorksheet },
  '/g4/unit-3/fraction-operations': { name: 'g4-fraction-operations', expectedKind: 'g4-fraction-operations', build: buildG4FractionOperationsWorksheet },
  '/g4/unit-4/place-value-decimals': { name: 'g4-place-value-decimals', expectedKind: 'g4-place-value-decimals', build: buildG4PlaceValueDecimalsWorksheet },
  '/g4/unit-5/comparison-measurement': { name: 'g4-comparison-measurement', expectedKind: 'g4-comparison-measurement', build: buildG4ComparisonMeasurementWorksheet },
  '/g4/unit-6/multi-digit-ops': { name: 'g4-multi-digit-ops', expectedKind: 'g4-multi-digit-ops', build: buildG4MultiDigitOpsWorksheet },
  '/g4/unit-7/angles-shapes': { name: 'g4-angles-shapes', expectedKind: 'g4-angles-shapes', build: buildG4AnglesShapesWorksheet },
};

const LIVE_CURRICULUM_STUDIOS = GRADE_LIST.flatMap((g) =>
  g.units.flatMap((u) =>
    u.studios.map((s) => ({
      grade: g.grade,
      unitNumber: u.unitNumber,
      title: s.title,
      path: s.path,
      entry: WORKSHEET_BUILDERS[s.path],
    }))
  )
);

function sheetSignature(spec: WorksheetSpec): string {
  return spec.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
}

describe('worksheet builders black-box acceptance', () => {
  it('maps every live studio in GRADE_LIST to a STUDIO_ROUTES / App.tsx route and a WORKSHEET_BUILDERS entry', () => {
    expect(LIVE_CURRICULUM_STUDIOS.length).toBeGreaterThan(0);
    expect(appSource).toContain('getStudioRoute(path)');
    expect(appSource).toContain('GRADE_LIST.find');

    for (const studio of LIVE_CURRICULUM_STUDIOS) {
      const routeEntry = getStudioRoute(studio.path);
      expect(
        routeEntry,
        `Studio "${studio.title}" (${studio.path}) from curriculum.ts is missing a route in src/data/studioRoutes.ts`
      ).toBeDefined();
      expect(routeEntry?.grade).toBe(studio.grade);
      expect(
        studio.entry,
        `Studio "${studio.title}" (${studio.path}) from curriculum.ts is missing an entry in WORKSHEET_BUILDERS`
      ).toBeDefined();
    }

    const curriculumPaths = LIVE_CURRICULUM_STUDIOS.map((s) => s.path).sort();
    const routedPaths = Array.from(STUDIO_ROUTES.keys()).sort();
    const builderPaths = Object.keys(WORKSHEET_BUILDERS).sort();
    expect(routedPaths).toEqual(curriculumPaths);
    expect(builderPaths).toEqual(curriculumPaths);
  });

  it.each(LIVE_CURRICULUM_STUDIOS)(
    '$path produces 6–8 deduplicated, well-formed problems with fresh variation',
    ({ path, entry }) => {
      expect(entry, `Missing WORKSHEET_BUILDERS entry for ${path}`).toBeDefined();
      const { expectedKind, build } = entry;
      const sheet1 = build();
      const sheet2 = build();

      for (const sheet of [sheet1, sheet2]) {
        expect(sheet.title.trim().length).toBeGreaterThan(0);
        expect(sheet.subtitle.trim().length).toBeGreaterThan(0);
        expect(sheet.directions.trim().length).toBeGreaterThan(0);

        expect(sheet.problems.length).toBeGreaterThanOrEqual(6);
        expect(sheet.problems.length).toBeLessThanOrEqual(8);

        const prompts = sheet.problems.map((p) => p.prompt.trim());
        expect(new Set(prompts).size).toBe(prompts.length);

        for (const p of sheet.problems) {
          expect(p.prompt.trim().length).toBeGreaterThan(0);
          expect(p.answer.trim().length).toBeGreaterThan(0);
          expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
          if (Array.isArray(expectedKind)) {
            expect(expectedKind).toContain(p.visual.kind);
          } else {
            expect(p.visual.kind).toBe(expectedKind);
          }
        }
      }

      // Consecutive calls should vary rather than repeating identical problem sets
      const sig1 = sheetSignature(sheet1);
      let varied = sheetSignature(sheet2) !== sig1;
      if (!varied) {
        varied = sheetSignature(build()) !== sig1;
      }
      expect(varied).toBe(true);
    }
  );

  it('powers-of-ten worksheet keeps original and shifted values bounded within TTh..th columns', () => {
    for (let run = 0; run < 10; run += 1) {
      const sheet = buildPowersOfTenWorksheet();
      for (const p of sheet.problems) {
        expect(p.visual.kind).toBe('powers-of-ten');
        if (p.visual.kind !== 'powers-of-ten') continue;

        const sol = shiftByPowerOfTen(p.visual.value, p.visual.op, p.visual.exponent);
        expect(sol.valid).toBe(true);

        for (const numStr of [sol.input, sol.result]) {
          const [intPart = '0', fracPart = ''] = numStr.split('.');
          expect(intPart.length).toBeLessThanOrEqual(5); // TTh, Th, H, T, O
          expect(fracPart.length).toBeLessThanOrEqual(3); // t, h, th
        }
      }
    }
  });

  it('buildG3ScaledGraphsWorksheet aligns stepsSummary unit terminology with bar vs picture graphType', () => {
    let sawBarRead = false;
    let sawBarTotal = false;
    let sawPicture = false;

    for (let run = 0; run < 20; run += 1) {
      const sheet = buildG3ScaledGraphsWorksheet();
      for (const p of sheet.problems) {
        expect(p.visual.kind).toBe('g3-scaled-graphs');
        if (p.visual.kind !== 'g3-scaled-graphs') continue;

        if (p.visual.graphType === 'bar') {
          expect(p.stepsSummary).toMatch(/grid\s?steps?|gridline/i);
          expect(p.stepsSummary).not.toMatch(/\bsymbols?\b/i);
          if (/are shown for|did .+ read\?/i.test(p.prompt)) {
            sawBarRead = true;
            expect(p.stepsSummary).toMatch(/\bgrid\s?steps?\b/i);
          }
          if (/in all across the graph/i.test(p.prompt)) {
            sawBarTotal = true;
            expect(p.stepsSummary).toMatch(/\bgrid\s?steps?\b/i);
          }
        } else {
          sawPicture = true;
          expect(p.stepsSummary).toMatch(/\bsymbols?\b/i);
          expect(p.stepsSummary).not.toMatch(/grid\s?steps?|gridline/i);
        }
      }
    }

    expect(sawBarRead).toBe(true);
    expect(sawBarTotal).toBe(true);
    expect(sawPicture).toBe(true);
  });

  it('buildG1NumbersTo99Worksheet uses number-line jump wording for open-number-line problems without 120-chart wrap/square wording', () => {
    for (let run = 0; run < 15; run += 1) {
      const sheet = buildG1NumbersTo99Worksheet();
      const lineProblems = sheet.problems.filter((p) => p.visual.kind === 'open-number-line');
      expect(lineProblems.length).toBeGreaterThan(0);

      for (const p of lineProblems) {
        expect(p.stepsSummary).toMatch(/jump .+ on the number line to land on \d+/i);
        expect(p.stepsSummary).not.toMatch(/square to the|wrap down|wrap up/i);
      }
    }
  });

  it('buildG2AddSubDataWorksheet matches bar vs picture prompt copy to dataset graphType', () => {
    const seenGraphTypes = new Set<'picture' | 'bar'>();
    const seenDatasetIds = new Set<string>();

    const checkSheet = (sheet: WorksheetSpec) => {
      const dataProblems = sheet.problems.filter((p) =>
        GRAPH_DATASETS.some((ds) => p.prompt.startsWith(`${ds.title} (`))
      );
      expect(dataProblems.length).toBe(1);

      const dataProblem = dataProblems[0];
      const ds = GRAPH_DATASETS.find((d) => dataProblem.prompt.startsWith(`${d.title} (`));
      expect(ds).toBeDefined();
      if (!ds) return;

      seenGraphTypes.add(ds.graphType);
      seenDatasetIds.add(ds.id);

      if (ds.graphType === 'bar') {
        expect(dataProblem.prompt).toContain('1 bar square = 1');
        expect(dataProblem.prompt).not.toContain('1 symbol = 1');
      } else {
        expect(dataProblem.prompt).toContain('1 symbol = 1');
        expect(dataProblem.prompt).not.toContain('1 bar square = 1');
      }
    };

    for (let seed = 1; seed <= 24; seed += 1) {
      let state = (seed * 1103515245 + 12345) >>> 0;
      const randomSpy = vi.spyOn(Math, 'random').mockImplementation(() => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
      });
      try {
        checkSheet(buildG2AddSubDataWorksheet());
      } finally {
        randomSpy.mockRestore();
      }
    }

    for (let run = 0; run < 10; run += 1) {
      checkSheet(buildG2AddSubDataWorksheet());
    }

    expect(seenGraphTypes).toEqual(new Set(['picture', 'bar']));
    expect(seenDatasetIds.size).toBe(GRAPH_DATASETS.length);
  });
});
