import { describe, expect, it } from 'vitest';
import type { WorksheetSpec, WorksheetVisual } from '../components/worksheet/types.ts';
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
  expectedKind: WorksheetVisual['kind'];
  build: () => WorksheetSpec;
}

const WORKSHEET_BUILDERS: BuilderEntry[] = [
  { name: 'box-division', expectedKind: 'box-division', build: buildBoxDivisionWorksheet },
  { name: 'whole-multiply', expectedKind: 'whole-multiply', build: buildWholeMultiplyWorksheet },
  { name: 'volume', expectedKind: 'volume', build: buildVolumeWorksheet },
  { name: 'fractions-division', expectedKind: 'fractions-division', build: buildFractionsDivisionWorksheet },
  { name: 'fractions-ops', expectedKind: 'fractions-ops', build: buildFractionsOpsWorksheet },
  { name: 'fractions-unlike', expectedKind: 'fractions-unlike', build: buildFractionsUnlikeWorksheet },
  { name: 'decimals-place-value', expectedKind: 'decimals-place-value', build: buildDecimalsPlaceValueWorksheet },
  { name: 'decimals-add-sub', expectedKind: 'decimals-add-sub', build: buildDecimalsAddSubWorksheet },
  { name: 'powers-of-ten', expectedKind: 'powers-of-ten', build: buildPowersOfTenWorksheet },
  { name: 'decimals-multiply', expectedKind: 'decimals-multiply', build: buildDecimalsMultiplyWorksheet },
  { name: 'decimals-divide', expectedKind: 'decimals-divide', build: buildDecimalsDivideWorksheet },
  { name: 'coordinate-plane', expectedKind: 'coordinate-plane', build: buildCoordinatePlaneWorksheet },
  { name: 'g3-equal-groups', expectedKind: 'g3-equal-groups', build: buildG3EqualGroupsWorksheet },
  { name: 'g3-scaled-graphs', expectedKind: 'g3-scaled-graphs', build: buildG3ScaledGraphsWorksheet },
  { name: 'g3-area-multiplication', expectedKind: 'g3-area-multiplication', build: buildG3AreaMultiplicationWorksheet },
  { name: 'g3-add-sub-1000', expectedKind: 'g3-add-sub-1000', build: buildG3AddSub1000Worksheet },
  { name: 'g3-multiplication-division', expectedKind: 'g3-multiplication-division', build: buildG3MultiplicationDivisionWorksheet },
  { name: 'g3-fractions-number-line', expectedKind: 'g3-fractions-number-line', build: buildG3FractionsNumberLineWorksheet },
  { name: 'g3-measurement-time', expectedKind: 'g3-measurement-time', build: buildG3MeasurementTimeWorksheet },
  { name: 'g3-shapes-perimeter', expectedKind: 'g3-shapes-perimeter', build: buildG3ShapesPerimeterWorksheet },
  { name: 'g4-factors-multiples', expectedKind: 'g4-factors-multiples', build: buildG4FactorsMultiplesWorksheet },
  { name: 'g4-fraction-equivalence', expectedKind: 'g4-fraction-equivalence', build: buildG4FractionEquivalenceWorksheet },
  { name: 'g4-fraction-operations', expectedKind: 'g4-fraction-operations', build: buildG4FractionOperationsWorksheet },
  { name: 'g4-place-value-decimals', expectedKind: 'g4-place-value-decimals', build: buildG4PlaceValueDecimalsWorksheet },
  { name: 'g4-comparison-measurement', expectedKind: 'g4-comparison-measurement', build: buildG4ComparisonMeasurementWorksheet },
  { name: 'g4-multi-digit-ops', expectedKind: 'g4-multi-digit-ops', build: buildG4MultiDigitOpsWorksheet },
  { name: 'g4-angles-shapes', expectedKind: 'g4-angles-shapes', build: buildG4AnglesShapesWorksheet },
];

function sheetSignature(spec: WorksheetSpec): string {
  return spec.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
}

describe('worksheet builders black-box acceptance', () => {
  it.each(WORKSHEET_BUILDERS)(
    '$name produces 6–8 deduplicated, well-formed problems with fresh variation',
    ({ expectedKind, build }) => {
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
          expect(p.visual.kind).toBe(expectedKind);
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
});
