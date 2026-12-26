import {
  DIVISION_PRESETS,
  solveBoxDivision,
} from '../../math/boxDivision.ts';
import {
  PATTERN_PRESETS,
  SHAPE_PRESETS,
  buildPatternNextSteps,
  buildPlotSteps,
  buildShapeVertexSteps,
} from '../../math/coordinatePlane.ts';
import {
  ADD_SUB_PRESETS,
  solveDecimalAddSub,
} from '../../math/decimalsAddSub.ts';
import {
  DECIMAL_DIV_PRESETS,
  solveDecimalDivision,
} from '../../math/decimalsDivide.ts';
import {
  MULTIPLY_PRESETS,
  solveAreaModelMultiply,
  solveOverlapMultiply,
} from '../../math/decimalsMultiply.ts';
import {
  compareDecimals,
  roundDecimal,
  shiftDecimalPowerOf10,
} from '../../math/decimalsPlaceValue.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
} from '../../math/exitTicket.ts';
import {
  FAIR_SHARE_PRESETS,
  WHOLE_FRAC_PRESETS,
  buildFairShareSteps,
  buildWholeFracSteps,
  solveFairShare,
  solveWholeTimesFraction,
} from '../../math/fractionsDivision.ts';
import {
  AREA_FRAC_PRESETS,
  SCALING_PRESETS,
  UNIT_DIV_PRESETS,
  buildAreaOpsSteps,
  buildScalingSteps,
  buildUnitDivSteps,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
} from '../../math/fractionsOps.ts';
import {
  UNLIKE_PRESETS,
  solveUnlikeFractions,
} from '../../math/fractionsUnlike.ts';
import {
  ADDING_100_PRESETS,
  solveAddingWithin100,
} from '../../math/g1AddingWithin100.ts';
import {
  G1_DATA_DATASETS,
  WITHIN_10_PRESETS,
  buildG1DataQuestion,
  solveWithin10,
} from '../../math/g1AddSubData.ts';
import {
  G1_CLOCK_PRESETS,
  G1_SHARES_PRESETS,
  buildG1SharesSteps,
  buildG1TimeSteps,
} from '../../math/g1GeometryTime.ts';
import {
  ORDER_THREE_PRESETS,
  UNIT_CUBES_PRESETS,
  buildOrderThreeDemoSteps,
  buildUnitCubesDemoSteps,
} from '../../math/g1LengthMeasurement.ts';
import {
  COMPARE_99_PRESETS,
  compareTwoDigit,
  getChart120Neighbor,
  type Chart120Move,
} from '../../math/g1NumbersTo99.ts';
import {
  BALANCE_EQ_PRESETS,
  STORY_BOND_PRESETS,
  solveMissingBalanceNumber,
  solveStoryBond,
} from '../../math/g1StoryProblems.ts';
import {
  G1_WITHIN20_PRESETS,
  solveG1Within20,
} from '../../math/g1Within20.ts';
import {
  ADD_SUB_100_PRESETS,
  STORY_100_PRESETS,
  solveAddSub100,
} from '../../math/g2AddSub100.ts';
import {
  ADD_SUB_1000_PRESETS,
  ARRAY_25_PRESETS,
  buildArray25DemoSteps,
  buildOddEvenDemoSteps,
  solveG2AddSub1000,
} from '../../math/g2AddSub1000Arrays.ts';
import {
  GRAPH_DATASETS as G2_GRAPH_DATASETS,
  WITHIN_20_PRESETS,
  buildGraphQuestion as buildG2GraphQuestion,
  buildWithin20DemoSteps,
  solveWithin20,
} from '../../math/g2AddSubData.ts';
import {
  EQUAL_SHARES_PRESETS as G2_EQUAL_SHARES_PRESETS,
  MONEY_PRESETS,
  TIME_5MIN_PRESETS,
  buildMoneyDemoSteps,
  buildShapesSharesDemoSteps,
  buildTime5MinDemoSteps,
} from '../../math/g2GeometryTimeMoney.ts';
import {
  LENGTH_LINE_PLOT_DATASETS,
  MEASURE_PRESETS,
  buildCompareLengthDemoSteps,
  buildLinePlotDemoSteps,
  buildRulerDemoSteps,
} from '../../math/g2MeasuringLength.ts';
import {
  NUMBER_LINE_PRESETS as G2_NUMBER_LINE_PRESETS,
  solveNumberLineOp,
} from '../../math/g2NumberLineOps.ts';
import {
  COMPARE_1000_PRESETS,
  PLACE_VALUE_1000_PRESETS,
  SKIP_COUNT_PRESETS,
  buildCompare1000DemoSteps,
  buildPlaceValue1000DemoSteps,
  buildSkipCountDemoSteps,
  buildSkipCountSequence,
} from '../../math/g2NumbersTo1000.ts';
import {
  ADD_PRESETS as G3_ADD_PRESETS,
  ROUNDING_PRESETS as G3_ROUNDING_PRESETS,
  SUB_PRESETS as G3_SUB_PRESETS,
  buildRoundingDemoSteps as buildG3RoundingDemoSteps,
  solveAddWithin1000,
  solveSubtractWithin1000,
} from '../../math/g3AddSub1000.ts';
import {
  COMPOSITE_PRESETS as G3_COMPOSITE_PRESETS,
  DISTRIBUTIVE_PRESETS as G3_DISTRIBUTIVE_PRESETS,
  TILING_PRESETS as G3_TILING_PRESETS,
  buildCompositeDemoSteps,
  buildDistributiveDemoSteps,
  buildTilingDemoSteps,
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
} from '../../math/g3AreaMultiplication.ts';
import {
  EQUAL_GROUPS_PRESETS,
  buildEqualGroupsDemoSteps,
  buildEqualGroupsProblem,
} from '../../math/g3EqualGroups.ts';
import {
  COMPARE_PRESETS as G3_FRAC_COMPARE_PRESETS,
  EQUIV_PRESETS as G3_FRAC_EQUIV_PRESETS,
  NUMBER_LINE_PRESETS as G3_FRAC_NL_PRESETS,
  buildCompareDemoSteps as buildG3FracCompareSteps,
  buildEquivalenceDemoSteps as buildG3FracEquivSteps,
  buildNumberLineDemoSteps as buildG3FracNLSteps,
} from '../../math/g3FractionsNumberLine.ts';
import {
  TIME_PRESETS as G3_TIME_PRESETS,
  VOLUME_MASS_PRESETS,
  buildMeasureSteps,
  solveElapsedTime,
} from '../../math/g3MeasurementTime.ts';
import {
  FACT_FAMILY_PRESETS,
  SHARE_GROUP_PRESETS,
  UNKNOWN_FACTOR_PRESETS,
  buildFactFamilyDemoSteps,
  buildShareGroupDemoSteps,
  buildUnknownFactorDemoSteps,
} from '../../math/g3MultiplicationDivision.ts';
import {
  CURATED_GRAPH_DEMOS,
  SCALED_GRAPH_DATASETS,
  buildGraphDemoSteps,
  buildGraphQuestion as buildG3GraphQuestion,
} from '../../math/g3ScaledGraphs.ts';
import {
  G3_QUADRILATERALS,
  PERIMETER_PRESETS,
  RECT_COMPARE_PRESETS,
  buildAreaPerimDemoSteps,
  buildClassifyDemoSteps,
  buildPerimeterDemoSteps,
} from '../../math/g3ShapesPerimeter.ts';
import {
  ANGLE_SUM_PRESETS,
  G4_SHAPES,
  PROTRACTOR_PRESETS,
  buildAngleSumDemoSteps,
  buildProtractorDemoSteps,
  buildShapesDemoSteps,
} from '../../math/g4AnglesShapes.ts';
import {
  COMPARISON_PRESETS,
  UNIT_CONVERSIONS,
  buildComparisonDemoSteps,
  buildComparisonStoryPrompt,
  buildConversionDemoSteps,
} from '../../math/g4ComparisonMeasurement.ts';
import {
  FACTOR_PRESETS,
  MULTIPLE_PAIR_PRESETS,
  buildFactorsDemoSteps,
  buildMultiplesDemoSteps,
} from '../../math/g4FactorsMultiples.ts';
import {
  BENCHMARK_PRESETS as G4_BENCHMARK_PRESETS,
  COMPARE_PRESETS as G4_FRAC_COMPARE_PRESETS,
  EQUIV_PRESETS as G4_FRAC_EQUIV_PRESETS,
  buildBenchmarkDemoSteps,
  buildCompareDemoSteps as buildG4FracCompareSteps,
  buildEquivalenceDemoSteps as buildG4FracEquivSteps,
} from '../../math/g4FractionEquivalence.ts';
import {
  ADD_SUB_PRESETS as G4_ADD_SUB_PRESETS,
  MIXED_PRESETS as G4_MIXED_PRESETS,
  WHOLE_TIMES_PRESETS as G4_WHOLE_TIMES_PRESETS,
  solveAddSub,
  solveMixed,
  solveWholeTimes,
} from '../../math/g4FractionOperations.ts';
import {
  DIV_1D_PRESETS,
  MULT_1D_PRESETS,
  MULT_2D_PRESETS,
  buildG4MultiplyAlgoSteps,
  buildMultiplyDemoSteps,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
} from '../../math/g4MultiDigitOps.ts';
import {
  ROUND_PRESETS as G4_ROUND_PRESETS,
  WHOLE_PRESETS as G4_WHOLE_PRESETS,
  buildDecimalsDemoSteps,
  buildPlaceValueDemoSteps,
  buildRoundWholeDemoSteps,
} from '../../math/g4PlaceValueDecimals.ts';
import {
  GK_ADD_SUB_PRESETS,
  solveGkAddSub,
} from '../../math/gkAddSubStories.ts';
import {
  GK_COMPARE_PRESETS,
  solveCompareNumbers,
} from '../../math/gkCompareNumbers.ts';
import {
  GK_COUNTING_PRESETS,
  solveCountForward,
  solveCounting10,
} from '../../math/gkCounting10.ts';
import {
  GK_FLAT_SHAPES,
  GK_POSITION_SCENES,
  GK_SHAPE_PUZZLES,
  buildGkPositionSteps,
  buildGkPuzzleSteps,
  buildGkShapeSteps,
} from '../../math/gkFlatShapes.ts';
import {
  GK_MAKE10_PRESETS,
  solveGkMake10,
} from '../../math/gkMake10.ts';
import {
  GK_MEASURE_COMPARE_PRESETS,
  GK_SOLID_SHAPES,
  buildGkCompareSteps,
  buildGkSolidShapeSteps,
} from '../../math/gkSolidShapesMeasure.ts';
import {
  GK_TEEN_PRESETS,
  solveGkTeenNumber,
} from '../../math/gkTeenNumbers.ts';
import {
  METRIC_PRESETS,
  POWER_SHIFT_PRESETS,
  buildMetricSteps,
  buildPowerShiftSteps,
  shiftByPowerOfTen,
} from '../../math/powersOfTen.ts';
import {
  COMPOSITE_PRESETS,
  PRISM_PRESETS,
  buildCompositeSteps,
  buildPrismSteps,
  solveCompositePrism,
  solveSinglePrism,
} from '../../math/volume.ts';
import {
  WARM_UP_ROUTINES,
  generateWarmUpBatch,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpUnitNumber,
} from '../../math/warmUp.ts';
import {
  WHOLE_MULT_PRESETS,
  buildWholeMultiplyAlgoSteps,
  solveWholeMultiply,
} from '../../math/wholeMultiply.ts';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import type { QuestionCraftInputItem } from '../questionCraft.ts';
import type { QuestionCraftProvider } from '../questionCraftCollector.ts';
import type { AuditCheckContext } from '../types.ts';

const EXIT_TICKET_SEEDS = [202601, 202602, 202603] as const;
const WARM_UP_BATCH_SEEDS = [202601, 202602] as const;

function gradeTag(g: number | undefined): string {
  if (g === undefined) return 'multi';
  if (g === 0) return 'gk';
  return `g${g}`;
}

function extractUnitIdFromExitTopic(topicId: string): string {
  if (topicId.endsWith('mixed')) return 'mixed';
  const match = /(unit-\d+)$/.exec(topicId);
  return match ? match[1] : topicId;
}

function joinWarmUpHeadlineAndStimulus(p: WarmUpPrompt): string {
  const h = p.headline.trim();
  const s = p.stimulus.trim();
  if (!h) return s;
  if (!s) return h;
  return /[.?!]$/.test(h) ? `${h} ${s}` : `${h}. ${s}`;
}

export const WORD_PROBLEM_MATRIX: readonly WordProblemSpec[] = [
  // Grade 5
  { kind: 'box-division', dividend: 768, divisor: 24 },
  { kind: 'box-division', dividend: 145, divisor: 4 },
  { kind: 'whole-multiply', a: 34, b: 26 },
  { kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 },
  { kind: 'fractions-division', sub: 'whole-frac', w: 4, n: 2, d: 5 },
  { kind: 'fractions-ops', sub: 'area', aLabel: '1/2', bLabel: '3/4' },
  { kind: 'fractions-ops', sub: 'scaling', startValue: '6', factorLabel: '3/4' },
  { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 4, unitDen: 3 },
  { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 3, unitDen: 4 },
  { kind: 'powers-of-ten', sub: 'exponents', input: '4.5', op: 'mul', exp: 2, powerSymbol: '10²' },
  { kind: 'powers-of-ten', sub: 'exponents', input: '350', op: 'div', exp: 2, powerSymbol: '10²' },
  { kind: 'powers-of-ten', sub: 'metric', value: '2.4', fromUnit: 'm', toUnit: 'cm', op: 'mul', exp: 2 },
  { kind: 'coordinate-plane', sub: 'plot', x: 4, y: 3 },
  { kind: 'coordinate-plane', sub: 'shapes', shapeName: 'Rectangle', missingLabel: 'D' },
  { kind: 'coordinate-plane', sub: 'patterns', ruleLabel: 'Double x', ruleX: '+1', ruleY: '+2' },
  { kind: 'volume', l: 4, w: 3, h: 2 },
  { kind: 'volume', l: 4, w: 3, h: 2, isComposite: true, secondLabel: '2 × 3 × 2' },
  { kind: 'decimals-add-sub', op: 'add', a: '3.45', b: '2.75' },
  { kind: 'decimals-add-sub', op: 'sub', a: '2.4', b: '0.85' },
  { kind: 'decimals-multiply', a: '1.4', b: '0.6' },
  { kind: 'decimals-divide', dividend: '4.8', divisor: '4' },
  { kind: 'decimals-divide', dividend: '3.6', divisor: '0.6' },
  { kind: 'decimals-place-value', sub: 'shift', input: '4.67', factorLabel: '× 10', shift: 1 },
  { kind: 'decimals-place-value', sub: 'digit', number: '4.672', placeLabel: 'hundredths' },
  { kind: 'decimals-place-value', sub: 'compare', a: '0.4', b: '0.38' },
  { kind: 'decimals-place-value', sub: 'round', value: '4.672', targetLabel: 'tenths' },
  { kind: 'fractions-unlike', op: 'add', aLabel: '2/3', bLabel: '1/4' },
  { kind: 'fractions-unlike', op: 'sub', aLabel: '3/4', bLabel: '1/3' },

  // Grade 4
  { kind: 'g4-factors-multiples', sub: 'factors', target: 24 },
  { kind: 'g4-factors-multiples', sub: 'prime', value: 17 },
  { kind: 'g4-factors-multiples', sub: 'multiples', a: 6, b: 8 },
  { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 2, den: 3, targetDen: 6 },
  { kind: 'g4-fraction-equivalence', sub: 'benchmarks', num: 3, den: 8 },
  { kind: 'g4-fraction-equivalence', sub: 'compare', aLabel: '3/4', bLabel: '5/8' },
  { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'add', aLabel: '2/5', bLabel: '1/5' },
  { kind: 'g4-fraction-operations', sub: 'mixed', op: 'sub', aLabel: '3 1/4', bLabel: '1 3/4' },
  { kind: 'g4-fraction-operations', sub: 'whole-times', k: 4, fracLabel: '2/3' },
  { kind: 'g4-place-value-decimals', sub: 'place-value', value: 45210 },
  { kind: 'g4-place-value-decimals', sub: 'round-whole', value: 4780, roundTo: 100 },
  { kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '0.45', hundredthsOrB: '0.5', decKind: 'compare' },
  { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 6, times: 4, unknown: 'total' },
  { kind: 'g4-comparison-measurement', sub: 'conversion', major: 3, fromUnit: 'ft', toUnit: 'in' },
  { kind: 'g4-multi-digit-ops', sub: 'multiply', a: 34, b: 25 },
  { kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 348, divisor: 4 },
  { kind: 'g4-angles-shapes', sub: 'protractor', deg: 65 },
  { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'total' },
  { kind: 'g4-angles-shapes', sub: 'shapes-symmetry', shapeName: 'Square' },

  // Grade 3
  { kind: 'g3-equal-groups', groups: 4, size: 6, containerLabel: 'bags', itemLabel: 'apples' },
  { kind: 'g3-scaled-graphs', title: 'Books Read', scale: 5, categoryLabel: 'Grade 3', iconCount: 4, unitWord: 'books' },
  { kind: 'g3-area-multiplication', sub: 'tiling', rows: 4, cols: 6 },
  { kind: 'g3-area-multiplication', sub: 'distributive', rows: 4, cols: 7, splitCol: 5 },
  { kind: 'g3-area-multiplication', sub: 'composite', outerRows: 5, outerCols: 6, cutRows: 2, cutCols: 2 },
  { kind: 'g3-add-sub-1000', sub: 'round', value: 368, nearest: 10 },
  { kind: 'g3-add-sub-1000', sub: 'add', a: 245, b: 178 },
  { kind: 'g3-add-sub-1000', sub: 'sub', a: 500, b: 164 },
  { kind: 'g3-multiplication-division', sub: 'share', total: 24, knownA: 4, knownB: 6, unknownRole: 'factorB' },
  { kind: 'g3-fractions-number-line', sub: 'number-line', num: 3, den: 4 },
  { kind: 'g3-fractions-number-line', sub: 'equivalence', numA: 1, denA: 2, denB: 4 },
  { kind: 'g3-fractions-number-line', sub: 'compare', aLabel: '2/3', bLabel: '2/6' },
  { kind: 'g3-measurement-time', sub: 'time', startLabel: '9:15', elapsedMinutes: 35 },
  { kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: '3 1/4 inches' },
  { kind: 'g3-measurement-time', sub: 'volume-mass', value: 250, unit: 'mL', secondValue: 175 },
  { kind: 'g3-shapes-perimeter', sub: 'classify', shapeName: 'Rhombus' },
  { kind: 'g3-shapes-perimeter', sub: 'perimeter', shapeName: 'Rectangle', sidesLabel: '6, 4, 6, 4' },
  { kind: 'g3-shapes-perimeter', sub: 'missing-side', shapeName: 'Triangle', knownPerimeter: 18, knownSidesLabel: '5 and 7' },
  { kind: 'g3-shapes-perimeter', sub: 'area-perim', rectALabel: '3 × 4', rectBLabel: '2 × 6' },

  // Grade 2
  { kind: 'g2-add-sub-data', sub: 'within-20', op: 'add', a: 8, b: 7 },
  { kind: 'g2-add-sub-data', sub: 'graph', title: 'Pets', catA: 'Dogs', countA: 9, catB: 'Cats', countB: 6 },
  { kind: 'g2-add-sub-100', op: 'sub', a: 63, b: 27 },
  { kind: 'g2-measuring-length', sub: 'measure', unit: 'cm', lenA: 14, itemLabel: 'pencil' },
  { kind: 'g2-measuring-length', sub: 'compare', unit: 'in', lenA: 11, lenB: 7, itemLabel: 'ribbon' },
  { kind: 'g2-number-line-ops', op: 'add', start: 35, change: 24 },
  { kind: 'g2-numbers-to-1000', sub: 'place-value', a: 348 },
  { kind: 'g2-numbers-to-1000', sub: 'skip-count', a: 120, step: 10 },
  { kind: 'g2-numbers-to-1000', sub: 'compare', a: 452, b: 425 },
  { kind: 'g2-geometry-time-money', sub: 'money', label: 'coins', valueA: 65 },
  { kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 3, b: 4 },

  // Grade 1
  { kind: 'g1-add-sub-data', sub: 'within-10', op: 'add', a: 4, b: 5 },
  { kind: 'g1-add-sub-data', sub: 'data', title: 'Fruit', catA: 'Apples', countA: 6, catB: 'Pears', countB: 4 },
  { kind: 'g1-story-problems', sub: 'bond', bondKind: 'unknown-addend', a: 9, b: 4 },
  { kind: 'g1-story-problems', sub: 'balance', leftText: '4 + 3', rightText: '5 + ?' },
  { kind: 'g1-within-20', op: 'add', a: 8, b: 5 },
  { kind: 'g1-numbers-to-99', sub: 'tens-ones', a: 47 },
  { kind: 'g1-adding-within-100', sub: 'make-new-ten', a: 28, b: 6 },
  { kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 7, itemLabel: 'crayon' },
  { kind: 'g1-geometry-time', sub: 'time', label: 'clock', valueA: 3, valueB: 30 },

  // Kindergarten
  { kind: 'gk-counting-10', sub: 'count', count: 7, itemWord: 'stars' },
  { kind: 'gk-counting-10', sub: 'count-forward', count: 4, start: 3, itemWord: 'blocks' },
  { kind: 'gk-compare-numbers', sub: 'compare-groups', a: 6, b: 4, itemA: 'stars', itemB: 'moons' },
  { kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Triangle', sides: 3 },
  { kind: 'gk-flat-shapes', sub: 'position', shapeName: 'Circle', sides: 0, positionWord: 'above' },
  { kind: 'gk-add-sub-stories', op: 'add', a: 3, b: 2, itemWord: 'apples' },
  { kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: 6 },
  { kind: 'gk-teen-numbers', sub: 'compose', ones: 4 },
  { kind: 'gk-solid-shapes-measure', sub: 'solid-shape', labelA: 'Cube', countA: 6 },
];

function collectDemoNarrations(): QuestionCraftInputItem[] {
  const items: QuestionCraftInputItem[] = [];

  const pushNarration = (
    engine: string,
    presetKey: string,
    stepIdx: number,
    gradeNum: number,
    unitId: string,
    narration: string | undefined,
    tip?: string
  ) => {
    if (!narration || !narration.trim()) return;
    const setId = `demo:${engine}:${presetKey}`;
    items.push({
      id: `${setId}:s${stepIdx}`,
      domain: 'math',
      surface: 'demo-narration',
      grade: gradeNum,
      unitId,
      setId,
      prompt: narration.trim(),
      ...(stepIdx === 0 && tip && tip.trim().length > 0 && tip.trim() !== narration.trim()
        ? { hint: tip.trim(), hintRole: 'steps-summary' as const }
        : {}),
      singleBlank: false,
      isOpenRoutine: false,
      sourcePath: `src/math/${engine}.ts`,
    });
  };

  // Grade 5 engines
  for (const p of PRISM_PRESETS) {
    const sol = solveSinglePrism(p.dims);
    buildPrismSteps(sol).forEach((st, idx) =>
      pushNarration('volume', p.label, idx, 5, 'unit-1', st.narration, st.promptTip)
    );
  }
  for (const c of COMPOSITE_PRESETS) {
    const sol = solveCompositePrism(c);
    buildCompositeSteps(sol).forEach((st, idx) =>
      pushNarration('volume', `comp-${c.id}`, idx, 5, 'unit-1', st.narration, st.promptTip)
    );
  }
  for (const p of FAIR_SHARE_PRESETS) {
    const sol = solveFairShare(p.a, p.b);
    buildFairShareSteps(sol).forEach((st, idx) =>
      pushNarration('fractionsDivision', `fair-${p.label}`, idx, 5, 'unit-2', st.narration, st.promptTip)
    );
  }
  for (const p of WHOLE_FRAC_PRESETS) {
    const sol = solveWholeTimesFraction(p.w, p.n, p.d);
    buildWholeFracSteps(sol).forEach((st, idx) =>
      pushNarration('fractionsDivision', `wf-${p.label}`, idx, 5, 'unit-2', st.narration, st.promptTip)
    );
  }
  for (const p of AREA_FRAC_PRESETS) {
    const sol = solveAreaFractionMultiply(p.a, p.b);
    buildAreaOpsSteps(sol).forEach((st, idx) =>
      pushNarration('fractionsOps', `area-${p.label}`, idx, 5, 'unit-3', st.narration, st.promptTip)
    );
  }
  for (const p of SCALING_PRESETS) {
    const sol = solveScaling(p.startValue, p.factor);
    buildScalingSteps(sol).forEach((st, idx) =>
      pushNarration('fractionsOps', `scale-${p.label}`, idx, 5, 'unit-3', st.narration, st.promptTip)
    );
  }
  for (const p of UNIT_DIV_PRESETS) {
    const sol = solveUnitFractionDivision(p.kind, p.whole, p.unitDen);
    buildUnitDivSteps(sol).forEach((st, idx) =>
      pushNarration('fractionsOps', `udiv-${p.label}`, idx, 5, 'unit-3', st.narration, st.promptTip)
    );
  }
  for (const p of WHOLE_MULT_PRESETS) {
    const sol = solveWholeMultiply(p.a, p.b);
    buildWholeMultiplyAlgoSteps(sol).steps.forEach((st, idx) =>
      pushNarration('wholeMultiply', p.label, idx, 5, 'unit-4', st.narration, st.promptTip)
    );
  }
  for (const p of DIVISION_PRESETS) {
    const sol = solveBoxDivision(p.dividend, p.divisor);
    sol.steps.forEach((st, idx) =>
      pushNarration('boxDivision', p.label, idx, 5, 'unit-4', st.narration, st.promptTip)
    );
  }
  for (const shift of [-2, -1, 1, 2] as const) {
    const res = shiftDecimalPowerOf10('4.67', shift);
    pushNarration('decimalsPlaceValue', `shift-${shift}`, 0, 5, 'unit-5', res.directionLabel);
  }
  pushNarration('decimalsPlaceValue', 'compare', 0, 5, 'unit-5', compareDecimals('0.4', '0.38').explanation);
  pushNarration('decimalsPlaceValue', 'round', 0, 5, 'unit-5', roundDecimal('4.672', 'tenths').explanation);
  for (const p of ADD_SUB_PRESETS) {
    solveDecimalAddSub(p.a, p.b, p.op).steps.forEach((st, idx) =>
      pushNarration('decimalsAddSub', p.label, idx, 5, 'unit-5', st.narration)
    );
  }
  for (const p of UNLIKE_PRESETS) {
    solveUnlikeFractions(p.op, p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('fractionsUnlike', p.id, idx, 5, 'unit-6', st.narration, st.promptTip)
    );
  }
  for (const p of POWER_SHIFT_PRESETS) {
    const sol = shiftByPowerOfTen(p.input, p.op, p.exp);
    buildPowerShiftSteps(sol).forEach((st, idx) =>
      pushNarration('powersOfTen', p.label, idx, 5, 'unit-6', st.narration, st.promptTip)
    );
  }
  for (const m of METRIC_PRESETS) {
    buildMetricSteps(m).forEach((st, idx) =>
      pushNarration('powersOfTen', `metric-${m.id}`, idx, 5, 'unit-6', st.narration, st.promptTip)
    );
  }
  for (const p of MULTIPLY_PRESETS) {
    if (p.model === 'overlap') {
      const ov = solveOverlapMultiply(Math.round(Number(p.a) * 10), Math.round(Number(p.b) * 10));
      pushNarration('decimalsMultiply', `ov-${p.label}`, 0, 5, 'unit-6', ov.narration);
    }
    const sol = solveAreaModelMultiply(p.a, p.b);
    sol.cells.forEach((c, idx) =>
      pushNarration('decimalsMultiply', `area-${p.label}`, idx, 5, 'unit-6', c.explanation)
    );
  }
  for (const p of DECIMAL_DIV_PRESETS) {
    solveDecimalDivision(p.dividend, p.divisor).steps.forEach((st, idx) =>
      pushNarration('decimalsDivide', p.label, idx, 5, 'unit-6', st.narration, st.promptTip)
    );
  }
  buildPlotSteps({ x: 3, y: 5, label: 'A' }).forEach((st, idx) =>
    pushNarration('coordinatePlane', 'plot-A', idx, 5, 'unit-7', st.narration, st.promptTip)
  );
  for (const sp of SHAPE_PRESETS) {
    buildShapeVertexSteps(sp).forEach((st, idx) =>
      pushNarration('coordinatePlane', `shape-${sp.id}`, idx, 5, 'unit-7', st.narration, st.promptTip)
    );
  }
  for (const pat of PATTERN_PRESETS) {
    buildPatternNextSteps(pat).forEach((st, idx) =>
      pushNarration('coordinatePlane', `pat-${pat.id}`, idx, 5, 'unit-7', st.narration, st.promptTip)
    );
  }

  // Grade K engines (grade: 0)
  for (const p of GK_COUNTING_PRESETS) {
    solveCounting10(p.count, p.arrangement, p.item, p.frameVariant).steps.forEach((st, idx) =>
      pushNarration('gkCounting10', p.id, idx, 0, 'unit-1', st.narration, st.promptTip)
    );
  }
  solveCountForward(1, 3).steps.forEach((st, idx) =>
    pushNarration('gkCounting10', 'count-forward', idx, 0, 'unit-1', st.narration, st.promptTip)
  );
  for (const p of GK_COMPARE_PRESETS) {
    solveCompareNumbers(p.a, p.b, p.itemA, p.itemB).steps.forEach((st, idx) =>
      pushNarration('gkCompareNumbers', p.id, idx, 0, 'unit-2', st.narration)
    );
  }
  for (const sh of GK_FLAT_SHAPES) {
    buildGkShapeSteps(sh, 45).forEach((st, idx) =>
      pushNarration('gkFlatShapes', sh.id, idx, 0, 'unit-3', st.narration)
    );
  }
  for (const sc of GK_POSITION_SCENES) {
    buildGkPositionSteps(sc).forEach((st, idx) =>
      pushNarration('gkFlatShapes', `pos-${sc.id}`, idx, 0, 'unit-3', st.narration)
    );
  }
  for (const pz of GK_SHAPE_PUZZLES) {
    buildGkPuzzleSteps(pz).forEach((st, idx) =>
      pushNarration('gkFlatShapes', `puzzle-${pz.id}`, idx, 0, 'unit-3', st.narration)
    );
  }
  for (const p of GK_ADD_SUB_PRESETS) {
    solveGkAddSub(p.op, p.a, p.b, p.itemId).steps.forEach((st, idx) =>
      pushNarration('gkAddSubStories', p.id, idx, 0, 'unit-4', st.narration)
    );
  }
  for (const p of GK_MAKE10_PRESETS) {
    solveGkMake10(p.op, p.whole, p.partA).steps.forEach((st, idx) =>
      pushNarration('gkMake10', p.id, idx, 0, 'unit-5', st.narration)
    );
  }
  for (const p of GK_TEEN_PRESETS) {
    solveGkTeenNumber(p.kind, p.ones, p.start ?? 10, p.step ?? 1).steps.forEach((st, idx) =>
      pushNarration('gkTeenNumbers', p.id, idx, 0, 'unit-6', st.narration)
    );
  }
  for (const sh of GK_SOLID_SHAPES) {
    buildGkSolidShapeSteps(sh.id).forEach((st, idx) =>
      pushNarration('gkSolidShapesMeasure', sh.id, idx, 0, 'unit-7', st.narration)
    );
  }
  for (const mp of GK_MEASURE_COMPARE_PRESETS) {
    buildGkCompareSteps(mp).forEach((st, idx) =>
      pushNarration('gkSolidShapesMeasure', `meas-${mp.id}`, idx, 0, 'unit-7', st.narration)
    );
  }

  // Grade 1 engines
  for (const p of WITHIN_10_PRESETS) {
    solveWithin10(p.op, p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g1AddSubData', p.id, idx, 1, 'unit-1', st.narration)
    );
  }
  for (const ds of G1_DATA_DATASETS) {
    const q = buildG1DataQuestion(ds, 'most');
    pushNarration('g1AddSubData', `data-${ds.id}`, 0, 1, 'unit-1', q.prompt);
  }
  for (const p of STORY_BOND_PRESETS) {
    solveStoryBond(p.kind, p.whole, p.partA, p.partB, p.partC).steps.forEach((st, idx) =>
      pushNarration('g1StoryProblems', p.id, idx, 1, 'unit-2', st.narration)
    );
  }
  for (const b of BALANCE_EQ_PRESETS) {
    if (!b.missingSide || !b.missingSlot) continue;
    const bal = solveMissingBalanceNumber(
      b.leftA,
      b.leftOp,
      b.leftB,
      b.rightA,
      b.rightOp,
      b.rightB,
      b.missingSide,
      b.missingSlot,
      { singleLeft: b.singleLeft, singleRight: b.singleRight }
    );
    pushNarration('g1StoryProblems', `bal-${b.id}`, 0, 1, 'unit-2', bal.narration);
  }
  for (const p of G1_WITHIN20_PRESETS) {
    solveG1Within20(p.op, p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g1Within20', p.id, idx, 1, 'unit-3', st.narration)
    );
  }
  for (const move of ['+1', '-1', '+10', '-10'] as readonly Chart120Move[]) {
    const res = getChart120Neighbor(59, move);
    res.steps.forEach((st, idx) =>
      pushNarration('g1NumbersTo99', `c120-${move}`, idx, 1, 'unit-4', st.narration, st.promptTip)
    );
  }
  for (const p of COMPARE_99_PRESETS) {
    pushNarration('g1NumbersTo99', `cmp-${p.a}-${p.b}`, 0, 1, 'unit-4', compareTwoDigit(p.a, p.b).explanation);
  }
  for (const p of ADDING_100_PRESETS) {
    solveAddingWithin100(p.mode, p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g1AddingWithin100', p.id, idx, 1, 'unit-5', st.narration)
    );
  }
  for (const p of ORDER_THREE_PRESETS) {
    buildOrderThreeDemoSteps(p.items, 'shortest-to-longest').forEach((st, idx) =>
      pushNarration('g1LengthMeasurement', `ord-${p.id}`, idx, 1, 'unit-6', st.narration)
    );
  }
  for (const p of UNIT_CUBES_PRESETS) {
    buildUnitCubesDemoSteps(p.objectLabel, p.lengthCubes).forEach((st, idx) =>
      pushNarration('g1LengthMeasurement', `cubes-${p.id}`, idx, 1, 'unit-6', st.narration)
    );
  }
  for (const p of G1_CLOCK_PRESETS) {
    buildG1TimeSteps(p.hour, p.minute).forEach((st, idx) =>
      pushNarration('g1GeometryTime', `clock-${p.id}`, idx, 1, 'unit-7', st.narration)
    );
  }
  for (const p of G1_SHARES_PRESETS) {
    buildG1SharesSteps(p.shape, p.parts, p.shadedParts).forEach((st, idx) =>
      pushNarration('g1GeometryTime', `shares-${p.id}`, idx, 1, 'unit-7', st.narration)
    );
  }

  // Grade 2 engines
  for (const p of WITHIN_20_PRESETS) {
    const sol = solveWithin20(p.op, p.a, p.b);
    buildWithin20DemoSteps(sol).forEach((st, idx) =>
      pushNarration('g2AddSubData', p.label, idx, 2, 'unit-1', st.narration)
    );
  }
  for (const ds of G2_GRAPH_DATASETS) {
    const q = buildG2GraphQuestion(ds, 'most');
    pushNarration('g2AddSubData', `graph-${ds.id}`, 0, 2, 'unit-1', q.prompt);
  }
  for (const p of ADD_SUB_100_PRESETS) {
    solveAddSub100(p.op, p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g2AddSub100', p.label, idx, 2, 'unit-2', st.narration)
    );
  }
  for (const p of STORY_100_PRESETS) {
    pushNarration('g2AddSub100', `story-${p.id}`, 0, 2, 'unit-2', p.prompt);
  }
  for (const p of MEASURE_PRESETS) {
    buildRulerDemoSteps(p.unit, p.length, p.startTick, p.label).forEach((st, idx) =>
      pushNarration('g2MeasuringLength', p.id, idx, 2, 'unit-3', st.narration)
    );
  }
  if (MEASURE_PRESETS.length >= 2) {
    buildCompareLengthDemoSteps(
      MEASURE_PRESETS[0].unit,
      MEASURE_PRESETS[0].length,
      MEASURE_PRESETS[1].length,
      MEASURE_PRESETS[0].label,
      MEASURE_PRESETS[1].label
    ).forEach((st, idx) =>
      pushNarration('g2MeasuringLength', 'compare-length', idx, 2, 'unit-3', st.narration)
    );
  }
  for (const ds of LENGTH_LINE_PLOT_DATASETS) {
    buildLinePlotDemoSteps(ds).forEach((st, idx) =>
      pushNarration('g2MeasuringLength', `lp-${ds.id}`, idx, 2, 'unit-3', st.narration)
    );
  }
  for (const p of G2_NUMBER_LINE_PRESETS) {
    solveNumberLineOp(p.op, p.start, p.change).steps.forEach((st, idx) =>
      pushNarration('g2NumberLineOps', p.label, idx, 2, 'unit-4', st.narration)
    );
  }
  for (const p of PLACE_VALUE_1000_PRESETS) {
    buildPlaceValue1000DemoSteps(p.value).forEach((st, idx) =>
      pushNarration('g2NumbersTo1000', `pv-${p.value}`, idx, 2, 'unit-5', st.narration)
    );
  }
  for (const p of SKIP_COUNT_PRESETS) {
    const seq = buildSkipCountSequence(p.start, p.step, 5, p.direction);
    buildSkipCountDemoSteps(seq).forEach((st, idx) =>
      pushNarration('g2NumbersTo1000', `skip-${p.label}`, idx, 2, 'unit-5', st.narration)
    );
  }
  for (const p of COMPARE_1000_PRESETS) {
    buildCompare1000DemoSteps(p.a, p.b).forEach((st, idx) =>
      pushNarration('g2NumbersTo1000', `cmp-${p.a}-${p.b}`, idx, 2, 'unit-5', st.narration)
    );
  }
  for (const p of TIME_5MIN_PRESETS) {
    buildTime5MinDemoSteps(p.hour, p.minute, p.meridiem).forEach((st, idx) =>
      pushNarration('g2GeometryTimeMoney', `time-${p.label}`, idx, 2, 'unit-6', st.narration)
    );
  }
  for (const p of MONEY_PRESETS) {
    buildMoneyDemoSteps(p.coins).forEach((st, idx) =>
      pushNarration('g2GeometryTimeMoney', `money-${p.id}`, idx, 2, 'unit-6', st.narration)
    );
  }
  for (const p of G2_EQUAL_SHARES_PRESETS) {
    buildShapesSharesDemoSteps(p.shape, p.parts, p.shadedParts).forEach((st, idx) =>
      pushNarration('g2GeometryTimeMoney', `shares-${p.id}`, idx, 2, 'unit-6', st.narration)
    );
  }
  for (const p of ADD_SUB_1000_PRESETS) {
    solveG2AddSub1000(p.op, p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g2AddSub1000Arrays', p.label, idx, 2, 'unit-7', st.narration)
    );
  }
  buildOddEvenDemoSteps(7).forEach((st, idx) =>
    pushNarration('g2AddSub1000Arrays', 'odd-even-7', idx, 2, 'unit-7', st.narration)
  );
  for (const p of ARRAY_25_PRESETS) {
    buildArray25DemoSteps(p.rows, p.cols).forEach((st, idx) =>
      pushNarration('g2AddSub1000Arrays', `arr-${p.id}`, idx, 2, 'unit-7', st.narration)
    );
  }

  // Grade 3 engines
  for (const p of EQUAL_GROUPS_PRESETS) {
    const prob = buildEqualGroupsProblem(p.groups, p.size, p.theme);
    buildEqualGroupsDemoSteps(prob).forEach((st, idx) =>
      pushNarration('g3EqualGroups', p.label, idx, 3, 'unit-1', st.narration)
    );
  }
  for (const ds of SCALED_GRAPH_DATASETS) {
    const q = buildG3GraphQuestion(ds, 'read', 0);
    buildGraphDemoSteps(ds, q, 'picture').forEach((st, idx) =>
      pushNarration('g3ScaledGraphs', ds.id, idx, 3, 'unit-1', st.narration)
    );
  }
  for (const d of CURATED_GRAPH_DEMOS) {
    const ds = SCALED_GRAPH_DATASETS.find((x) => x.id === d.datasetId) ?? SCALED_GRAPH_DATASETS[0];
    const q = buildG3GraphQuestion(ds, d.kind, d.catAIdx, d.catBIdx, d.graphType);
    buildGraphDemoSteps(ds, q, d.graphType).forEach((st, idx) =>
      pushNarration('g3ScaledGraphs', `demo-${d.label}`, idx, 3, 'unit-1', st.narration)
    );
  }
  for (const p of G3_TILING_PRESETS) {
    buildTilingDemoSteps(solveTilingArea(p.rows, p.cols)).forEach((st, idx) =>
      pushNarration('g3AreaMultiplication', `tile-${p.label}`, idx, 3, 'unit-2', st.narration)
    );
  }
  for (const p of G3_DISTRIBUTIVE_PRESETS) {
    buildDistributiveDemoSteps(solveDistributiveArea(p.rows, p.cols, p.splitCol)).forEach((st, idx) =>
      pushNarration('g3AreaMultiplication', `dist-${p.label}`, idx, 3, 'unit-2', st.narration)
    );
  }
  for (const p of G3_COMPOSITE_PRESETS) {
    buildCompositeDemoSteps(solveCompositeLShape(p.outerRows, p.outerCols, p.cutRows, p.cutCols)).forEach((st, idx) =>
      pushNarration('g3AreaMultiplication', `comp-${p.label}`, idx, 3, 'unit-2', st.narration)
    );
  }
  for (const p of G3_ROUNDING_PRESETS) {
    buildG3RoundingDemoSteps(p.value, p.nearest).forEach((st, idx) =>
      pushNarration('g3AddSub1000', `rnd-${p.value}-${p.nearest}`, idx, 3, 'unit-3', st.narration)
    );
  }
  for (const p of G3_ADD_PRESETS) {
    solveAddWithin1000(p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g3AddSub1000', `add-${p.a}+${p.b}`, idx, 3, 'unit-3', st.narration)
    );
  }
  for (const p of G3_SUB_PRESETS) {
    solveSubtractWithin1000(p.a, p.b).steps.forEach((st, idx) =>
      pushNarration('g3AddSub1000', `sub-${p.a}-${p.b}`, idx, 3, 'unit-3', st.narration)
    );
  }
  for (const p of FACT_FAMILY_PRESETS) {
    buildFactFamilyDemoSteps(p.factorA, p.factorB).forEach((st, idx) =>
      pushNarration('g3MultiplicationDivision', `ff-${p.factorA}x${p.factorB}`, idx, 3, 'unit-4', st.narration)
    );
  }
  for (const p of SHARE_GROUP_PRESETS) {
    buildShareGroupDemoSteps(p.product, p.divisor, p.kind, p.theme).forEach((st, idx) =>
      pushNarration('g3MultiplicationDivision', `sg-${p.product}d${p.divisor}-${p.kind}`, idx, 3, 'unit-4', st.narration)
    );
  }
  for (const p of UNKNOWN_FACTOR_PRESETS) {
    buildUnknownFactorDemoSteps(p.factorA, p.factorB, p.missing).forEach((st, idx) =>
      pushNarration('g3MultiplicationDivision', `uf-${p.factorA}x${p.factorB}`, idx, 3, 'unit-4', st.narration)
    );
  }
  for (const p of G3_FRAC_NL_PRESETS) {
    buildG3FracNLSteps(p.num, p.den).forEach((st, idx) =>
      pushNarration('g3FractionsNumberLine', `nl-${p.num}-${p.den}`, idx, 3, 'unit-5', st.narration)
    );
  }
  for (const p of G3_FRAC_EQUIV_PRESETS) {
    buildG3FracEquivSteps(p.numA, p.denA, p.numB, p.denB).forEach((st, idx) =>
      pushNarration('g3FractionsNumberLine', `eq-${p.numA}-${p.denA}-${p.numB}-${p.denB}`, idx, 3, 'unit-5', st.narration)
    );
  }
  for (const p of G3_FRAC_COMPARE_PRESETS) {
    buildG3FracCompareSteps(p.a, p.b).forEach((st, idx) =>
      pushNarration('g3FractionsNumberLine', `cmp-${p.label}`, idx, 3, 'unit-5', st.narration)
    );
  }
  for (const p of G3_TIME_PRESETS) {
    const sol = solveElapsedTime(p.startHour, p.startMinute, p.elapsedMinutes);
    sol.steps.forEach((st, idx) =>
      pushNarration('g3MeasurementTime', `time-${p.label}`, idx, 3, 'unit-6', st.narration)
    );
  }
  for (const p of VOLUME_MASS_PRESETS) {
    buildMeasureSteps(p).forEach((st, idx) =>
      pushNarration('g3MeasurementTime', `vm-${p.label}`, idx, 3, 'unit-6', st.narration)
    );
  }
  for (const q of G3_QUADRILATERALS) {
    buildClassifyDemoSteps(q.id).forEach((st, idx) =>
      pushNarration('g3ShapesPerimeter', `quad-${q.id}`, idx, 3, 'unit-7', st.narration)
    );
  }
  for (const p of PERIMETER_PRESETS) {
    buildPerimeterDemoSteps(p.kind, p.sides, p.missingIndex).forEach((st, idx) =>
      pushNarration('g3ShapesPerimeter', `perim-${p.label}`, idx, 3, 'unit-7', st.narration)
    );
  }
  for (const p of RECT_COMPARE_PRESETS) {
    buildAreaPerimDemoSteps(p.rowsA, p.colsA, p.rowsB, p.colsB).forEach((st, idx) =>
      pushNarration('g3ShapesPerimeter', `ap-${p.label}`, idx, 3, 'unit-7', st.narration)
    );
  }

  // Grade 4 engines
  for (const n of FACTOR_PRESETS) {
    buildFactorsDemoSteps(n).forEach((st, idx) =>
      pushNarration('g4FactorsMultiples', `fac-${n}`, idx, 4, 'unit-1', st.narration)
    );
  }
  for (const [a, b] of MULTIPLE_PAIR_PRESETS) {
    buildMultiplesDemoSteps(a, b).forEach((st, idx) =>
      pushNarration('g4FactorsMultiples', `mult-${a}-${b}`, idx, 4, 'unit-1', st.narration)
    );
  }
  for (const p of G4_FRAC_EQUIV_PRESETS) {
    buildG4FracEquivSteps(p.n, p.d, p.k).forEach((st, idx) =>
      pushNarration('g4FractionEquivalence', `eq-${p.n}-${p.d}`, idx, 4, 'unit-2', st.narration)
    );
  }
  for (const p of G4_BENCHMARK_PRESETS) {
    buildBenchmarkDemoSteps(p.n, p.d).forEach((st, idx) =>
      pushNarration('g4FractionEquivalence', `bench-${p.n}-${p.d}`, idx, 4, 'unit-2', st.narration)
    );
  }
  for (const p of G4_FRAC_COMPARE_PRESETS) {
    buildG4FracCompareSteps({ num: p.n1, den: p.d1 }, { num: p.n2, den: p.d2 }).forEach((st, idx) =>
      pushNarration('g4FractionEquivalence', `cmp-${p.n1}-${p.d1}`, idx, 4, 'unit-2', st.narration)
    );
  }
  for (const p of G4_ADD_SUB_PRESETS) {
    const sol = solveAddSub(p.op, p.aNum, p.bNum, p.den);
    sol.steps.forEach((st, idx) =>
      pushNarration('g4FractionOperations', `as-${p.label}`, idx, 4, 'unit-3', st.narration)
    );
  }
  for (const p of G4_MIXED_PRESETS) {
    const sol = solveMixed(p.op, p.a, p.b);
    sol.steps.forEach((st, idx) =>
      pushNarration('g4FractionOperations', `mix-${p.label}`, idx, 4, 'unit-3', st.narration)
    );
  }
  for (const p of G4_WHOLE_TIMES_PRESETS) {
    const sol = solveWholeTimes(p.k, p.num, p.den);
    sol.steps.forEach((st, idx) =>
      pushNarration('g4FractionOperations', `wt-${p.label}`, idx, 4, 'unit-3', st.narration)
    );
  }
  for (const n of G4_WHOLE_PRESETS) {
    buildPlaceValueDemoSteps(n).forEach((st, idx) =>
      pushNarration('g4PlaceValueDecimals', `pv-${n}`, idx, 4, 'unit-4', st.narration)
    );
  }
  for (const p of G4_ROUND_PRESETS) {
    buildRoundWholeDemoSteps(p.value, p.roundTo).forEach((st, idx) =>
      pushNarration('g4PlaceValueDecimals', `rnd-${p.value}`, idx, 4, 'unit-4', st.narration)
    );
  }
  buildDecimalsDemoSteps(3, 45).forEach((st, idx) =>
    pushNarration('g4PlaceValueDecimals', 'dec-3-45', idx, 4, 'unit-4', st.narration)
  );
  for (const p of COMPARISON_PRESETS) {
    buildComparisonDemoSteps(p.base, p.times).forEach((st, idx) =>
      pushNarration('g4ComparisonMeasurement', `cmp-${p.base}x${p.times}`, idx, 4, 'unit-5', st.narration)
    );
    pushNarration(
      'g4ComparisonMeasurement',
      `story-${p.base}x${p.times}`,
      0,
      4,
      'unit-5',
      buildComparisonStoryPrompt(p.base, p.times, 'total', 0)
    );
  }
  for (const u of UNIT_CONVERSIONS) {
    buildConversionDemoSteps(u.id, u.defaultAmount, u.defaultMinor).forEach((st, idx) =>
      pushNarration('g4ComparisonMeasurement', `conv-${u.id}`, idx, 4, 'unit-5', st.narration)
    );
  }
  for (const p of [...MULT_1D_PRESETS, ...MULT_2D_PRESETS]) {
    const sol = p.b < 10 ? solveMultiply1d(p.a, p.b) : solveMultiply2d(p.a, p.b);
    buildMultiplyDemoSteps(sol).forEach((st, idx) =>
      pushNarration('g4MultiDigitOps', `area-${p.label}`, idx, 4, 'unit-6', st.narration)
    );
    buildG4MultiplyAlgoSteps(sol).steps.forEach((st, idx) =>
      pushNarration('g4MultiDigitOps', `algo-${p.label}`, idx, 4, 'unit-6', st.narration)
    );
  }
  for (const p of DIV_1D_PRESETS) {
    solveDivide1d(p.dividend, p.divisor).steps.forEach((st, idx) =>
      pushNarration('g4MultiDigitOps', `div-${p.label}`, idx, 4, 'unit-6', st.narration)
    );
  }
  for (const deg of PROTRACTOR_PRESETS) {
    buildProtractorDemoSteps(deg).forEach((st, idx) =>
      pushNarration('g4AnglesShapes', `ang-${deg}`, idx, 4, 'unit-7', st.narration)
    );
  }
  for (const p of ANGLE_SUM_PRESETS) {
    buildAngleSumDemoSteps({
      partA: p.partA,
      partB: p.partB,
      unknown: 'total',
      context: p.context,
    }).forEach((st, idx) =>
      pushNarration('g4AnglesShapes', `sum-${p.label}`, idx, 4, 'unit-7', st.narration)
    );
  }
  for (const sh of G4_SHAPES) {
    buildShapesDemoSteps(sh.id).forEach((st, idx) =>
      pushNarration('g4AnglesShapes', `shape-${sh.id}`, idx, 4, 'unit-7', st.narration)
    );
  }

  return items;
}

export const questionCraftProvider: QuestionCraftProvider = {
  id: 'math-k5-provider',
  domain: 'math',
  collect(_ctx: AuditCheckContext): QuestionCraftInputItem[] {
    const items: QuestionCraftInputItem[] = [];

    // 1. Exit Tickets across all 48 topics x 3 seeds (8 questions/batch)
    for (const topicMeta of EXIT_TICKET_TOPICS) {
      const unitId = extractUnitIdFromExitTopic(topicMeta.id);
      for (const seed of EXIT_TICKET_SEEDS) {
        const setId = `exit-ticket:${topicMeta.id}:${seed}`;
        const questions = generateExitTicket(topicMeta.id, 8, seed);
        questions.forEach((q, qIdx) => {
          items.push({
            id: `${setId}:q${qIdx + 1}:${q.id}`,
            domain: 'math',
            surface: 'exit-ticket',
            grade: topicMeta.grade,
            unitId,
            unitLabel: q.unitLabel,
            setId,
            prompt: q.prompt,
            hint: q.hint,
            hintRole: 'student-hint',
            ...(q.choices ? { choices: q.choices } : {}),
            expectedDisplay: q.expectedDisplay,
            inputKind: q.inputKind,
            singleBlank: true,
            isOpenRoutine: false,
            sourcePath: 'src/math/exitTicket.ts',
          });
        });
      }
    }

    // 2. Warm-Ups (static + generated batches) across Grades 0..5 x Units 1..7 x 4 routines
    const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
    const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
    for (const gVal of grades) {
      const gTag = gradeTag(gVal);
      for (const uVal of units) {
        const unitId = `unit-${uVal}`;
        for (const routine of WARM_UP_ROUTINES) {
          const isOpen = routine.id === 'wodb' || routine.id === 'notice-wonder';

          const staticSetId = `warm-up-static:${gTag}:u${uVal}:${routine.id}`;
          const staticPrompts = getWarmUpPrompts(gVal, uVal, routine.id);
          for (const p of staticPrompts) {
            items.push({
              id: `${staticSetId}:${p.id}`,
              domain: 'math',
              surface: 'warm-up',
              grade: gVal,
              unitId,
              unitLabel: p.unitTitle,
              setId: staticSetId,
              prompt: joinWarmUpHeadlineAndStimulus(p),
              hint: p.revealAnswer,
              hintRole: 'reveal-answer',
              singleBlank: false,
              isOpenRoutine: isOpen,
              sourcePath: `src/math/warmUp/${gVal === 0 ? 'gradeK' : `grade${gVal}`}.ts`,
            });
          }

          for (const seed of WARM_UP_BATCH_SEEDS) {
            const batchSetId = `warm-up-batch:${gTag}:u${uVal}:${routine.id}:${seed}`;
            const batch = generateWarmUpBatch(gVal, uVal, routine.id, seed);
            for (const p of batch) {
              items.push({
                id: `${batchSetId}:${p.id}`,
                domain: 'math',
                surface: 'warm-up',
                grade: gVal,
                unitId,
                unitLabel: p.unitTitle,
                setId: batchSetId,
                prompt: joinWarmUpHeadlineAndStimulus(p),
                hint: p.revealAnswer,
                hintRole: 'reveal-answer',
                singleBlank: false,
                isOpenRoutine: isOpen,
                sourcePath: `src/math/warmUpGenerator/${gVal === 0 ? 'gradeK' : `grade${gVal}`}.ts`,
              });
            }
          }
        }
      }
    }

    // 3. Word Problems across every WordProblemSpec kind & sub
    WORD_PROBLEM_MATRIX.forEach((spec, idx) => {
      const wpCtx = buildWordProblem(spec);
      const gVal = wpCtx.grade;
      const gTag = gradeTag(gVal);
      items.push({
        id: `word-problem:${spec.kind}:${idx}`,
        domain: 'math',
        surface: 'word-problem',
        ...(gVal !== undefined ? { grade: gVal } : {}),
        unitLabel: wpCtx.category,
        setId: `word-problems:${gTag}`,
        prompt: wpCtx.scenario,
        hint: wpCtx.clueReason,
        hintRole: 'student-hint',
        singleBlank: true,
        isOpenRoutine: false,
        sourcePath: 'src/math/wordProblems.ts',
      });
    });

    // 4. Demo Narrations across all 48 K-5 studio engines
    items.push(...collectDemoNarrations());

    return items;
  },
};
