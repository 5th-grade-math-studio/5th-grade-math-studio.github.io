import type { ComponentType } from 'react';
import { retryableLazy } from '../utils/retryableLazy.ts';
import type { GradeId } from './curriculum.ts';

export interface StudioRouteProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

export interface StudioRouteEntry {
  path: string;
  grade: GradeId;
  component: ComponentType<StudioRouteProps>;
}

// Kindergarten · All 7 Units
const GKCounting10Studio = retryableLazy(() =>
  import('../units/gk-counting-10/Counting10Studio.tsx').then((m) => ({
    default: m.Counting10Studio,
  }))
);
const GKCompareNumbersStudio = retryableLazy(() =>
  import('../units/gk-compare-numbers/CompareNumbersStudio.tsx').then((m) => ({
    default: m.CompareNumbersStudio,
  }))
);
const GKFlatShapesStudio = retryableLazy(() =>
  import('../units/gk-flat-shapes/FlatShapesStudio.tsx').then((m) => ({
    default: m.FlatShapesStudio,
  }))
);
const GKAddSubStoriesStudio = retryableLazy(() =>
  import('../units/gk-add-sub-stories/AddSubStoriesStudio.tsx').then((m) => ({
    default: m.AddSubStoriesStudio,
  }))
);
const GKMake10Studio = retryableLazy(() =>
  import('../units/gk-make-10/Make10Studio.tsx').then((m) => ({
    default: m.Make10Studio,
  }))
);
const GKTeenNumbersStudio = retryableLazy(() =>
  import('../units/gk-teen-numbers/TeenNumbersStudio.tsx').then((m) => ({
    default: m.TeenNumbersStudio,
  }))
);
const GKSolidShapesMeasureStudio = retryableLazy(() =>
  import('../units/gk-solid-shapes-measure/SolidShapesMeasureStudio.tsx').then((m) => ({
    default: m.SolidShapesMeasureStudio,
  }))
);

// Grade 1 · All 7 Units
const G1AddSubDataStudio = retryableLazy(() =>
  import('../units/g1-add-sub-data/AddSubDataStudio.tsx').then((m) => ({
    default: m.AddSubDataStudio,
  }))
);
const G1StoryProblemsStudio = retryableLazy(() =>
  import('../units/g1-story-problems/StoryProblemsStudio.tsx').then((m) => ({
    default: m.StoryProblemsStudio,
  }))
);
const G1Within20Studio = retryableLazy(() =>
  import('../units/g1-within-20/Within20Studio.tsx').then((m) => ({
    default: m.Within20Studio,
  }))
);
const G1NumbersTo99Studio = retryableLazy(() =>
  import('../units/g1-numbers-to-99/NumbersTo99Studio.tsx').then((m) => ({
    default: m.NumbersTo99Studio,
  }))
);
const G1AddingWithin100Studio = retryableLazy(() =>
  import('../units/g1-adding-within-100/AddingWithin100Studio.tsx').then((m) => ({
    default: m.AddingWithin100Studio,
  }))
);
const G1LengthMeasurementStudio = retryableLazy(() =>
  import('../units/g1-length-measurement/LengthMeasurementStudio.tsx').then((m) => ({
    default: m.LengthMeasurementStudio,
  }))
);
const G1GeometryTimeStudio = retryableLazy(() =>
  import('../units/g1-geometry-time/GeometryTimeStudio.tsx').then((m) => ({
    default: m.GeometryTimeStudio,
  }))
);

// Grade 2 · All 7 Units
const G2AddSubDataStudio = retryableLazy(() =>
  import('../units/g2-add-sub-data/AddSubDataStudio.tsx').then((m) => ({
    default: m.AddSubDataStudio,
  }))
);
const G2AddSub100Studio = retryableLazy(() =>
  import('../units/g2-add-sub-100/AddSub100Studio.tsx').then((m) => ({
    default: m.AddSub100Studio,
  }))
);
const G2MeasuringLengthStudio = retryableLazy(() =>
  import('../units/g2-measuring-length/MeasuringLengthStudio.tsx').then((m) => ({
    default: m.MeasuringLengthStudio,
  }))
);
const G2NumberLineOpsStudio = retryableLazy(() =>
  import('../units/g2-number-line-ops/NumberLineOpsStudio.tsx').then((m) => ({
    default: m.NumberLineOpsStudio,
  }))
);
const G2NumbersTo1000Studio = retryableLazy(() =>
  import('../units/g2-numbers-to-1000/NumbersTo1000Studio.tsx').then((m) => ({
    default: m.NumbersTo1000Studio,
  }))
);
const G2GeometryTimeMoneyStudio = retryableLazy(() =>
  import('../units/g2-geometry-time-money/GeometryTimeMoneyStudio.tsx').then((m) => ({
    default: m.GeometryTimeMoneyStudio,
  }))
);
const G2AddSub1000ArraysStudio = retryableLazy(() =>
  import('../units/g2-add-sub-1000-arrays/AddSub1000ArraysStudio.tsx').then((m) => ({
    default: m.AddSub1000ArraysStudio,
  }))
);

// Grade 3 · All 7 Units
const G3EqualGroupsStudio = retryableLazy(() =>
  import('../units/g3-equal-groups/EqualGroupsStudio.tsx').then((m) => ({
    default: m.EqualGroupsStudio,
  }))
);
const G3ScaledGraphsStudio = retryableLazy(() =>
  import('../units/g3-scaled-graphs/ScaledGraphsStudio.tsx').then((m) => ({
    default: m.ScaledGraphsStudio,
  }))
);
const G3AreaMultiplicationStudio = retryableLazy(() =>
  import('../units/g3-area-multiplication/AreaMultiplicationStudio.tsx').then((m) => ({
    default: m.AreaMultiplicationStudio,
  }))
);
const G3AddSub1000Studio = retryableLazy(() =>
  import('../units/g3-add-sub-1000/AddSub1000Studio.tsx').then((m) => ({
    default: m.AddSub1000Studio,
  }))
);
const G3MultiplicationDivisionStudio = retryableLazy(() =>
  import('../units/g3-multiplication-division/MultiplicationDivisionStudio.tsx').then((m) => ({
    default: m.MultiplicationDivisionStudio,
  }))
);
const G3FractionsNumberLineStudio = retryableLazy(() =>
  import('../units/g3-fractions-number-line/FractionsNumberLineStudio.tsx').then((m) => ({
    default: m.FractionsNumberLineStudio,
  }))
);
const G3MeasurementTimeStudio = retryableLazy(() =>
  import('../units/g3-measurement-time/MeasurementTimeStudio.tsx').then((m) => ({
    default: m.MeasurementTimeStudio,
  }))
);
const G3ShapesPerimeterStudio = retryableLazy(() =>
  import('../units/g3-shapes-perimeter/ShapesPerimeterStudio.tsx').then((m) => ({
    default: m.ShapesPerimeterStudio,
  }))
);

// Grade 4 · All 7 Units
const G4FactorsMultiplesStudio = retryableLazy(() =>
  import('../units/g4-factors-multiples/FactorsMultiplesStudio.tsx').then((m) => ({
    default: m.FactorsMultiplesStudio,
  }))
);
const G4FractionEquivalenceStudio = retryableLazy(() =>
  import('../units/g4-fraction-equivalence/FractionEquivalenceStudio.tsx').then((m) => ({
    default: m.FractionEquivalenceStudio,
  }))
);
const G4FractionOperationsStudio = retryableLazy(() =>
  import('../units/g4-fraction-operations/FractionOperationsStudio.tsx').then((m) => ({
    default: m.FractionOperationsStudio,
  }))
);
const G4PlaceValueDecimalsStudio = retryableLazy(() =>
  import('../units/g4-place-value-decimals/PlaceValueDecimalsStudio.tsx').then((m) => ({
    default: m.PlaceValueDecimalsStudio,
  }))
);
const G4ComparisonMeasurementStudio = retryableLazy(() =>
  import('../units/g4-comparison-measurement/ComparisonMeasurementStudio.tsx').then((m) => ({
    default: m.ComparisonMeasurementStudio,
  }))
);
const G4MultiDigitOpsStudio = retryableLazy(() =>
  import('../units/g4-multi-digit-ops/MultiDigitOpsStudio.tsx').then((m) => ({
    default: m.MultiDigitOpsStudio,
  }))
);
const G4AnglesShapesStudio = retryableLazy(() =>
  import('../units/g4-angles-shapes/AnglesShapesStudio.tsx').then((m) => ({
    default: m.AnglesShapesStudio,
  }))
);

// Grade 5 · All 7 Units (legacy URLs preserved permanently)
const VolumeStudio = retryableLazy(() =>
  import('../units/volume/VolumeStudio.tsx').then((m) => ({ default: m.VolumeStudio }))
);
const FractionsDivisionStudio = retryableLazy(() =>
  import('../units/fractions-division/FractionsDivisionStudio.tsx').then((m) => ({
    default: m.FractionsDivisionStudio,
  }))
);
const FractionsOpsStudio = retryableLazy(() =>
  import('../units/fractions-ops/FractionsOpsStudio.tsx').then((m) => ({
    default: m.FractionsOpsStudio,
  }))
);
const WholeMultiplyStudio = retryableLazy(() =>
  import('../units/whole-multiply/WholeMultiplyStudio.tsx').then((m) => ({
    default: m.WholeMultiplyStudio,
  }))
);
const BoxDivisionStudio = retryableLazy(() =>
  import('../units/box-division/BoxDivisionStudio.tsx').then((m) => ({
    default: m.BoxDivisionStudio,
  }))
);
const DecimalsPlaceValueStudio = retryableLazy(() =>
  import('../units/decimals-place-value/DecimalsPlaceValueStudio.tsx').then((m) => ({
    default: m.DecimalsPlaceValueStudio,
  }))
);
const DecimalsAddSubStudio = retryableLazy(() =>
  import('../units/decimals-add-sub/DecimalsAddSubStudio.tsx').then((m) => ({
    default: m.DecimalsAddSubStudio,
  }))
);
const FractionsUnlikeStudio = retryableLazy(() =>
  import('../units/fractions-unlike/FractionsUnlikeStudio.tsx').then((m) => ({
    default: m.FractionsUnlikeStudio,
  }))
);
const PowersOfTenStudio = retryableLazy(() =>
  import('../units/powers-of-ten/PowersOfTenStudio.tsx').then((m) => ({
    default: m.PowersOfTenStudio,
  }))
);
const DecimalsMultiplyStudio = retryableLazy(() =>
  import('../units/decimals-multiply/DecimalsMultiplyStudio.tsx').then((m) => ({
    default: m.DecimalsMultiplyStudio,
  }))
);
const DecimalsDivideStudio = retryableLazy(() =>
  import('../units/decimals-divide/DecimalsDivideStudio.tsx').then((m) => ({
    default: m.DecimalsDivideStudio,
  }))
);
const CoordinatePlaneStudio = retryableLazy(() =>
  import('../units/coordinate-plane/CoordinatePlaneStudio.tsx').then((m) => ({
    default: m.CoordinatePlaneStudio,
  }))
);

export const STUDIO_ROUTE_LIST: readonly StudioRouteEntry[] = [
  // Kindergarten (7 studios)
  { path: '/gk/unit-1/counting-10', grade: 0, component: GKCounting10Studio },
  { path: '/gk/unit-2/compare-numbers', grade: 0, component: GKCompareNumbersStudio },
  { path: '/gk/unit-3/flat-shapes', grade: 0, component: GKFlatShapesStudio },
  { path: '/gk/unit-4/add-sub-stories', grade: 0, component: GKAddSubStoriesStudio },
  { path: '/gk/unit-5/make-10', grade: 0, component: GKMake10Studio },
  { path: '/gk/unit-6/teen-numbers', grade: 0, component: GKTeenNumbersStudio },
  { path: '/gk/unit-7/solid-shapes-measure', grade: 0, component: GKSolidShapesMeasureStudio },

  // Grade 1 (7 studios)
  { path: '/g1/unit-1/add-sub-data', grade: 1, component: G1AddSubDataStudio },
  { path: '/g1/unit-2/story-problems', grade: 1, component: G1StoryProblemsStudio },
  { path: '/g1/unit-3/within-20', grade: 1, component: G1Within20Studio },
  { path: '/g1/unit-4/numbers-to-99', grade: 1, component: G1NumbersTo99Studio },
  { path: '/g1/unit-5/adding-within-100', grade: 1, component: G1AddingWithin100Studio },
  { path: '/g1/unit-6/length-measurement', grade: 1, component: G1LengthMeasurementStudio },
  { path: '/g1/unit-7/geometry-time', grade: 1, component: G1GeometryTimeStudio },

  // Grade 2 (7 studios)
  { path: '/g2/unit-1/add-sub-data', grade: 2, component: G2AddSubDataStudio },
  { path: '/g2/unit-2/add-sub-100', grade: 2, component: G2AddSub100Studio },
  { path: '/g2/unit-3/measuring-length', grade: 2, component: G2MeasuringLengthStudio },
  { path: '/g2/unit-4/number-line-ops', grade: 2, component: G2NumberLineOpsStudio },
  { path: '/g2/unit-5/numbers-to-1000', grade: 2, component: G2NumbersTo1000Studio },
  { path: '/g2/unit-6/geometry-time-money', grade: 2, component: G2GeometryTimeMoneyStudio },
  { path: '/g2/unit-7/add-sub-1000-arrays', grade: 2, component: G2AddSub1000ArraysStudio },

  // Grade 3 (8 studios)
  { path: '/g3/unit-1/equal-groups', grade: 3, component: G3EqualGroupsStudio },
  { path: '/g3/unit-1/scaled-graphs', grade: 3, component: G3ScaledGraphsStudio },
  { path: '/g3/unit-2/area-multiplication', grade: 3, component: G3AreaMultiplicationStudio },
  { path: '/g3/unit-3/add-sub-1000', grade: 3, component: G3AddSub1000Studio },
  { path: '/g3/unit-4/multiplication-division', grade: 3, component: G3MultiplicationDivisionStudio },
  { path: '/g3/unit-5/fractions-number-line', grade: 3, component: G3FractionsNumberLineStudio },
  { path: '/g3/unit-6/measurement-time', grade: 3, component: G3MeasurementTimeStudio },
  { path: '/g3/unit-7/shapes-perimeter', grade: 3, component: G3ShapesPerimeterStudio },

  // Grade 4 (7 studios)
  { path: '/g4/unit-1/factors-multiples', grade: 4, component: G4FactorsMultiplesStudio },
  { path: '/g4/unit-2/fraction-equivalence', grade: 4, component: G4FractionEquivalenceStudio },
  { path: '/g4/unit-3/fraction-operations', grade: 4, component: G4FractionOperationsStudio },
  { path: '/g4/unit-4/place-value-decimals', grade: 4, component: G4PlaceValueDecimalsStudio },
  { path: '/g4/unit-5/comparison-measurement', grade: 4, component: G4ComparisonMeasurementStudio },
  { path: '/g4/unit-6/multi-digit-ops', grade: 4, component: G4MultiDigitOpsStudio },
  { path: '/g4/unit-7/angles-shapes', grade: 4, component: G4AnglesShapesStudio },

  // Grade 5 (12 studios; legacy URLs preserved permanently)
  { path: '/unit-1/volume', grade: 5, component: VolumeStudio },
  { path: '/unit-2/fractions-division', grade: 5, component: FractionsDivisionStudio },
  { path: '/unit-3/fraction-ops', grade: 5, component: FractionsOpsStudio },
  { path: '/unit-4/multiply', grade: 5, component: WholeMultiplyStudio },
  { path: '/division', grade: 5, component: BoxDivisionStudio },
  { path: '/decimals/place-value', grade: 5, component: DecimalsPlaceValueStudio },
  { path: '/decimals/add-subtract', grade: 5, component: DecimalsAddSubStudio },
  { path: '/unit-6/unlike-fractions', grade: 5, component: FractionsUnlikeStudio },
  { path: '/unit-6/powers-of-10', grade: 5, component: PowersOfTenStudio },
  { path: '/decimals/multiply', grade: 5, component: DecimalsMultiplyStudio },
  { path: '/decimals/divide', grade: 5, component: DecimalsDivideStudio },
  { path: '/unit-7/coordinate-plane', grade: 5, component: CoordinatePlaneStudio },
];

export const STUDIO_ROUTES: ReadonlyMap<string, StudioRouteEntry> = new Map(
  STUDIO_ROUTE_LIST.map((entry) => [entry.path, entry])
);

export function getStudioRoute(path: string): StudioRouteEntry | undefined {
  return STUDIO_ROUTES.get(path);
}
