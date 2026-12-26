import { getAppModule } from '../data/appRegistry.ts';
import { CURRICULUM_BY_GRADE } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import {
  DIVISION_PRESETS,
  generateRandomDivisionProblem,
  getDivisionDiagnosticFeedback,
  getFractionRemainderFeedback,
  solveBoxDivision,
  validateDivisionProblem,
} from './boxDivision.ts';
import {
  PATTERN_PRESETS,
  SHAPE_PRESETS,
  buildPatternNextSteps,
  buildPlotSteps,
  buildShapeVertexSteps,
  getCoordinateFeedback,
  getPatternFeedback,
  getPatternNextPoint,
  getStepCoordinateFeedback,
} from './coordinatePlane.ts';
import {
  ADD_SUB_PRESETS as DEC_ADD_SUB_PRESETS,
  generateAddSubProblem,
  getAddSubDiagnosticFeedback,
  solveDecimalAddSub,
  validateAddSub,
} from './decimalsAddSub.ts';
import {
  DECIMAL_DIV_PRESETS,
  generateDecimalDivisionProblem,
  getDecimalDivisionFeedback,
  solveDecimalDivision,
  validateDecimalDivision,
} from './decimalsDivide.ts';
import {
  MULTIPLY_PRESETS as DEC_MULTIPLY_PRESETS,
  generateMultiplyProblem,
  getMultiplyDiagnosticFeedback as getDecMultiplyDiagnosticFeedback,
  solveAreaModelMultiply,
  solveOverlapMultiply,
  validateMultiplyProblem,
} from './decimalsMultiply.ts';
import {
  DECIMAL_DEMO_PRESETS,
  buildDecimalCompareDemoSlide,
  buildDecimalRoundDemoSlide,
  buildDecimalShiftDemoSlide,
  compareDecimals,
  decimalsEqual,
  generateCompareQuestion,
  generateIdentifyDigitQuestion,
  generateRoundQuestion,
  generateShiftQuestion,
  getDecimalCompareFeedback,
  getRoundingFeedback,
  roundDecimal,
  shiftDecimalPowerOf10,
} from './decimalsPlaceValue.ts';
import { withSeededMathRandom } from './diagramAudit/auditor.ts';
import {
  addFractions,
  divideFractions,
  formatFraction,
  formatMixed,
  fractionsEqual,
  multiplyFractions,
  simplifyFraction,
} from './fractions.ts';
import {
  FAIR_SHARE_PRESETS,
  WHOLE_FRAC_PRESETS,
  buildFairShareSteps,
  buildWholeFracSteps,
  generateFairShareProblem,
  generateWholeFracProblem,
  getFairShareFeedback,
  getFairShareStepFeedback,
  getWholeFracStepFeedback,
  getWholeTimesFractionFeedback,
  solveFairShare,
  solveWholeTimesFraction,
} from './fractionsDivision.ts';
import {
  AREA_FRAC_PRESETS,
  SCALING_PRESETS,
  UNIT_DIV_PRESETS,
  buildAreaOpsSteps,
  buildScalingSteps,
  buildUnitDivSteps,
  checkAreaStepAnswer,
  checkUnitDivStepAnswer,
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
  getAreaFractionFeedback,
  getAreaStepFeedback,
  getScalingFeedback,
  getScalingStepFeedback,
  getUnitDivFeedback,
  getUnitDivStepFeedback,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
} from './fractionsOps.ts';
import {
  UNLIKE_PRESETS,
  generateRandomUnlikeProblem,
  getUnlikeDiagnosticFeedback,
  solveUnlikeFractions,
  validateUnlikeProblem,
} from './fractionsUnlike.ts';
import {
  ADDING_100_PRESETS,
  generateG1Unit5SprintProblem,
  getAddingWithin100Feedback,
  solveAddingWithin100,
  validateAddingWithin100,
} from './g1AddingWithin100.ts';
import {
  G1_DATA_DATASETS,
  WITHIN_10_PRESETS,
  buildG1DataQuestion,
  generateG1Unit1SprintProblem,
  getG1DataFeedback,
  getWithin10Feedback,
  solveWithin10,
  type G1DataQuestionKind,
} from './g1AddSubData.ts';
import {
  G1_CLOCK_PRESETS,
  G1_COMPOSITE_SHAPES,
  G1_SHAPES_2D,
  G1_SHAPES_3D,
  G1_SHARES_PRESETS,
  buildG1SharesSteps,
  buildG1TimeSteps,
  generateG1Unit7SprintProblem,
  getG1SharesFeedback,
  getG1TimeFeedback,
} from './g1GeometryTime.ts';
import {
  ORDER_THREE_PRESETS,
  UNIT_CUBES_PRESETS,
  buildOrderThreeDemoSteps,
  buildUnitCubesDemoSteps,
  generateG1Unit6SprintProblem,
  getCubeMeasureFeedback,
  getLengthOrderFeedback,
  sortLengths,
} from './g1LengthMeasurement.ts';
import {
  COMPARE_99_PRESETS,
  NUMBERS_TO_99_PRESETS,
  compareTwoDigit,
  decomposeTwoDigit,
  generateG1Unit4SprintProblem,
  getChart120Neighbor,
  getCompare99Feedback,
  getTensOnesFeedback,
  type Chart120Move,
} from './g1NumbersTo99.ts';
import {
  BALANCE_EQ_PRESETS,
  STORY_BOND_PRESETS,
  evaluateBalanceEquation,
  generateG1Unit2SprintProblem,
  getBalanceEqFeedback,
  getStoryBondFeedback,
  solveMissingBalanceNumber,
  solveStoryBond,
} from './g1StoryProblems.ts';
import {
  G1_WITHIN20_PRESETS,
  generateG1Unit3SprintProblem,
  getG1Within20Feedback,
  solveG1Within20,
} from './g1Within20.ts';
import {
  ADD_SUB_100_PRESETS,
  STORY_100_PRESETS,
  buildStory100DemoSteps,
  generateG2Unit2SprintProblem,
  getAddSub100Feedback,
  getStory100Feedback,
  solveAddSub100,
} from './g2AddSub100.ts';
import {
  ADD_SUB_1000_PRESETS,
  ARRAY_25_PRESETS,
  analyzeOddEven,
  buildArray25DemoSteps,
  buildOddEvenDemoSteps,
  generateG2Unit7SprintProblem,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getOddEvenFeedback,
  solveArray25,
  solveG2AddSub1000,
} from './g2AddSub1000Arrays.ts';
import {
  GRAPH_DATASETS,
  WITHIN_20_PRESETS,
  buildGraphDemoSteps,
  buildGraphQuestion,
  buildWithin20DemoSteps,
  generateG2Unit1SprintProblem,
  getUnscaledGraphFeedback,
  getWithin20Feedback,
  solveWithin20,
  type GraphQuestionKind,
} from './g2AddSubData.ts';
import {
  EQUAL_SHARES_PRESETS,
  MONEY_PRESETS,
  TIME_5MIN_PRESETS,
  buildMoneyDemoSteps,
  buildShapesSharesDemoSteps,
  buildTime5MinDemoSteps,
  computeMoneyTotalCents,
  formatTime5Min,
  generateG2Unit6SprintProblem,
  getEqualSharesFeedback,
  getMoneyFeedback,
  getTime5MinFeedback,
} from './g2GeometryTimeMoney.ts';
import {
  LENGTH_LINE_PLOT_DATASETS,
  MEASURE_PRESETS,
  analyzeLengthLinePlot,
  buildCompareLengthDemoSteps,
  buildLinePlotDemoSteps,
  buildRulerDemoSteps,
  generateG2Unit3SprintProblem,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
} from './g2MeasuringLength.ts';
import {
  NUMBER_LINE_PRESETS,
  generateG2Unit4SprintProblem,
  getNumberLineFeedback,
  solveNumberLineOp,
} from './g2NumberLineOps.ts';
import {
  COMPARE_1000_PRESETS,
  PLACE_VALUE_1000_PRESETS,
  SKIP_COUNT_PRESETS,
  buildCompare1000DemoSteps,
  buildPlaceValue1000DemoSteps,
  buildSkipCountDemoSteps,
  buildSkipCountSequence,
  compareNumbersTo1000,
  decomposeNumberTo1000,
  generateG2Unit5SprintProblem,
  getCompare1000Feedback,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
} from './g2NumbersTo1000.ts';
import {
  ADD_PRESETS as G3_ADD_PRESETS,
  ROUNDING_PRESETS as G3_ROUND_PRESETS,
  SUB_PRESETS as G3_SUB_PRESETS,
  buildRoundingDemoSteps,
  generateG3Unit3SprintProblem,
  getAddSprintFeedback,
  getAddStepFeedback,
  getRoundingFeedback as getG3RoundingFeedback,
  getSubSprintFeedback,
  getSubStepFeedback,
  roundWithin1000,
  solveAddWithin1000,
  solveSubtractWithin1000,
} from './g3AddSub1000.ts';
import {
  COMPOSITE_PRESETS as G3_COMPOSITE_PRESETS,
  DISTRIBUTIVE_PRESETS,
  TILING_PRESETS,
  buildCompositeDemoSteps,
  buildDistributiveDemoSteps,
  buildTilingDemoSteps,
  generateG3Unit2SprintProblem,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
} from './g3AreaMultiplication.ts';
import {
  EQUAL_GROUPS_PRESETS,
  buildEqualGroupsDemoSteps,
  buildEqualGroupsProblem,
  generateEqualGroupsSprintProblem,
  getEqualGroupsFeedback,
} from './g3EqualGroups.ts';
import {
  COMPARE_PRESETS as G3_FRAC_COMPARE_PRESETS,
  EQUIV_PRESETS as G3_EQUIV_PRESETS,
  NUMBER_LINE_PRESETS as G3_FRAC_NL_PRESETS,
  buildCompareDemoSteps as buildG3CompareDemoSteps,
  buildEquivalenceDemoSteps as buildG3EquivDemoSteps,
  buildNumberLineDemoSteps as buildG3NLSteps,
  buildNumberLineModel,
  checkEquivalenceAttempt,
  checkG3CompareAttempt,
  checkNumberLineFractionAttempt,
  compareG3Fractions,
  generateG3Unit5SprintProblem,
} from './g3FractionsNumberLine.ts';
import {
  LINE_PLOT_DATASETS as G3_LINE_PLOT_DATASETS,
  TIME_PRESETS as G3_TIME_PRESETS,
  VOLUME_MASS_PRESETS,
  analyzeLinePlot,
  buildMeasureSteps,
  buildRulerPlotDemoSteps,
  checkElapsedMinutesAnswer,
  checkMeasureAnswer,
  checkQuarterInchAnswer,
  checkTimeAnswer,
  formatQuarterInches,
  formatTime,
  generateG3Unit6SprintProblem,
  quarterInchesToMixed,
  solveElapsedTime,
} from './g3MeasurementTime.ts';
import {
  FACT_FAMILY_PRESETS,
  SHARE_GROUP_PRESETS,
  UNKNOWN_FACTOR_PRESETS,
  buildDivisionInterpretation,
  buildFactFamily,
  buildFactFamilyDemoSteps,
  buildShareGroupDemoSteps,
  buildUnknownFactorDemoSteps,
  buildUnknownFactorProblem,
  generateG3Unit4SprintProblem,
  getMultiplicationDivisionFeedback,
} from './g3MultiplicationDivision.ts';
import {
  CURATED_GRAPH_DEMOS,
  SCALED_GRAPH_DATASETS,
  buildGraphDemoSteps as buildG3GraphDemoSteps,
  buildGraphQuestion as buildG3GraphQuestion,
  generateScaledGraphSprintItem,
  getCategoryValue,
  getDatasetTotal,
  getScaledGraphFeedback,
  type GraphQuestionKind as G3ScaledGraphQuestionKind,
} from './g3ScaledGraphs.ts';
import {
  G3_QUADRILATERALS,
  PERIMETER_PRESETS,
  RECT_COMPARE_PRESETS,
  buildAreaPerimDemoSteps,
  buildClassifyDemoSteps,
  buildPerimeterDemoSteps,
  compareRectPair,
  computePerimeter,
  computeRectMetrics,
  findMissingSide,
  generateG3Unit7SprintProblem,
  getMissingSideFeedback,
  getPerimeterFeedback,
  getQuadClassifyFeedback,
  getSameAreaPerimFeedback,
  isQuadInCategory,
} from './g3ShapesPerimeter.ts';
import {
  ANGLE_SUM_PRESETS,
  G4_SHAPES,
  PROTRACTOR_PRESETS,
  buildAngleSumDemoSteps,
  buildProtractorDemoSteps,
  buildShapesDemoSteps,
  circleTurnFraction,
  classifyAngle,
  generateG4Unit7SprintProblem,
  getAngleMeasureFeedback,
  getAngleSumFeedback,
  getShapeSymmetryFeedback,
  solveAngleSum,
} from './g4AnglesShapes.ts';
import {
  COMPARISON_PRESETS,
  UNIT_CONVERSIONS,
  buildComparisonDemoSteps,
  buildConversionDemoSteps,
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  convertUnitsExact,
  generateG4Unit5SprintProblem,
} from './g4ComparisonMeasurement.ts';
import {
  FACTOR_PRESETS,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
  buildFactorsDemoSteps,
  buildMultiplesDemoSteps,
  classifyPrimeComposite,
  generateG4Unit1SprintProblem,
  getCommonMultiples,
  getFactorCheckFeedback,
  getFactorPairs,
  getFactors,
  getLcm,
  getMultipleCheckFeedback,
  getPrimeClassificationFeedback,
} from './g4FactorsMultiples.ts';
import {
  BENCHMARK_PRESETS,
  COMPARE_PRESETS as G4_COMPARE_PRESETS,
  EQUIV_PRESETS as G4_EQUIV_PRESETS,
  buildBenchmarkDemoSteps,
  buildCompareDemoSteps as buildG4CompareDemoSteps,
  buildEquivalenceDemoSteps as buildG4EquivDemoSteps,
  buildEquivalentFraction,
  checkEquivalentGuess,
  compareTwoFractions,
  generateG4Unit2SprintProblem,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
} from './g4FractionEquivalence.ts';
import {
  ADD_SUB_PRESETS as G4_FRAC_ADD_SUB_PRESETS,
  MIXED_PRESETS as G4_MIXED_PRESETS,
  WHOLE_TIMES_PRESETS as G4_WHOLE_TIMES_PRESETS,
  checkFractionOpsAttempt,
  generateG4Unit3SprintProblem,
  solveAddSub as solveG4FracAddSub,
  solveMixed as solveG4FracMixed,
  solveWholeTimes as solveG4FracWholeTimes,
} from './g4FractionOperations.ts';
import {
  DIV_1D_PRESETS,
  MULT_1D_PRESETS,
  MULT_2D_PRESETS,
  buildG4MultiplyAlgoSteps,
  buildMultiplyDemoSteps,
  generateG4Unit6SprintProblem,
  getDivisionSprintFeedback,
  getDivisionStepFeedback,
  getG4MultiplyStepFeedback,
  getMultiplyDiagnosticFeedback as getG4MultiplyDiagnosticFeedback,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
} from './g4MultiDigitOps.ts';
import {
  DECIMAL_PAIR_PRESETS,
  ROUND_PRESETS as G4_ROUND_PRESETS,
  WHOLE_PRESETS,
  addTenthsAndHundredths,
  buildDecimalsDemoSteps,
  buildPlaceValueDemoSteps,
  buildRoundWholeDemoSteps,
  compareHundredthsDecimals,
  compareWholeNumbers,
  decomposeWhole,
  generateG4Unit4SprintProblem,
  getHundredthsCompareFeedback,
  getTenthsHundredthsAddFeedback,
  getWholePlaceValueFeedback,
  getWholeRoundingFeedback,
  roundWholeNumber,
  shiftWholeByTen,
} from './g4PlaceValueDecimals.ts';
import {
  GK_ADD_SUB_PRESETS,
  generateGkUnit4SprintProblem,
  getGkAddSubFeedback,
  solveGkAddSub,
} from './gkAddSubStories.ts';
import {
  GK_COMPARE_PRESETS,
  generateGkUnit2SprintProblem,
  getCompareChoiceFeedback,
  getCompareNumericFeedback,
  solveCompareNumbers,
} from './gkCompareNumbers.ts';
import {
  GK_COUNTING_PRESETS,
  generateGkUnit1SprintProblem,
  getCountForwardFeedback,
  getCounting10Feedback,
  solveCountForward,
  solveCounting10,
} from './gkCounting10.ts';
import {
  GK_FLAT_SHAPES,
  GK_POSITION_SCENES,
  GK_SHAPE_PUZZLES,
  buildGkPositionSteps,
  buildGkPuzzleSteps,
  buildGkShapeSteps,
  generateGkUnit3SprintProblem,
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getPositionFeedback,
  getPuzzleCountFeedback,
} from './gkFlatShapes.ts';
import {
  GK_MAKE10_PRESETS,
  generateGkUnit5SprintProblem,
  getGkMake10Feedback,
  solveGkMake10,
} from './gkMake10.ts';
import {
  GK_MEASURE_COMPARE_PRESETS,
  GK_SOLID_SHAPES,
  GK_SORT_SETS,
  buildGkCompareSteps,
  buildGkSolidShapeSteps,
  generateGkUnit7SprintProblem,
  getGkChoiceFeedback,
  getGkSolidFaceCountFeedback,
  getGkSortCountFeedback,
} from './gkSolidShapesMeasure.ts';
import {
  GK_TEEN_PRESETS,
  generateGkUnit6SprintProblem,
  getGkTeenFeedback,
  solveGkTeenNumber,
} from './gkTeenNumbers.ts';
import {
  UNIT_CONVERSION_FACTORS_ORACLE,
  US_COIN_CENTS_ORACLE,
  classifyAngleOracle,
  gcdOracle,
  getFactorPairsOracle,
  getFactorsOracle,
  isPrimeOracle,
  lcmOracle,
  ratAdd,
  ratCmp,
  ratDiv,
  ratEq,
  ratFromDecimalStr,
  ratFromInt,
  ratFromMixedOrFrac,
  ratMul,
  ratNormalize,
  ratRoundAtPlace,
  ratSub,
  ratToCanonicalString,
  verifyStepsSummaryEquations,
} from './mathOracle.ts';
import {
  METRIC_PRESETS,
  POWER_SHIFT_PRESETS,
  buildMetricSteps,
  buildPowerShiftSteps,
  exactNumericStringsEqual,
  generateRandomMetricProblem,
  generateRandomPowerShift,
  getMetricFeedback,
  getMetricStepFeedback,
  getPowerShiftFeedback,
  getPowerStepFeedback,
  shiftByPowerOfTen,
  solveCustomMetricConversion,
} from './powersOfTen.ts';
import {
  COMPOSITE_PRESETS,
  PRISM_PRESETS,
  buildCompositeSteps,
  buildPrismSteps,
  generateRandomComposite,
  generateRandomPrism,
  getCompositeDiagnosticFeedback,
  getVolumeDiagnosticFeedback,
  solveCompositePrism,
  solveSinglePrism,
} from './volume.ts';
import {
  WHOLE_MULT_PRESETS,
  buildWholeMultiplyAlgoSteps,
  generateRandomWholeMultiply,
  getWholeMultiplyFeedback,
  getWholeMultiplyStepFeedback,
  solveWholeMultiply,
  validateWholeMultiply,
} from './wholeMultiply.ts';

export interface ArithmeticChainFailure {
  studioId: string;
  caseId: string;
  stepIndex?: number;
  category:
    | 'empty-steps'
    | 'equation-mismatch'
    | 'intermediate-number-missing'
    | 'oracle-mismatch'
    | 'step-chain-inconsistency'
    | 'guided-feedback-error'
    | 'sprint-generator-error';
  message: string;
}

export interface ArithmeticChainAuditReport {
  studiosCovered: number;
  studioIds: string[];
  casesChecked: number;
  stepsChecked: number;
  failures: ArithmeticChainFailure[];
}

const SEEDS = [101, 202, 303, 404, 505] as const;

export function normalizeAuditNumericText(text: string): string {
  return text
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/');
}

export function extractArithmeticEquationsAndVerify(
  text: string
): { ok: boolean; checkedCount: number; failures: string[] } {
  const res = verifyStepsSummaryEquations(text);
  const failures = [...res.failures];
  let checkedCount = res.checkedCount;

  // Also validate numeric/fraction/decimal inequalities (<, >, <=, >=, ≤, ≥) in narration
  const norm = normalizeAuditNumericText(text);
  const ineqRe =
    /(?<![\d./+\-*=])(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)\s*(<=|>=|≤|≥|<|>)\s*(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)(?![\d./+\-*=])/g;
  let m: RegExpExecArray | null;
  while ((m = ineqRe.exec(norm)) !== null) {
    // Skip prose phrases like "5 or more < ..." or time/colon numbers like "12:40 > ..."
    const beforeChar = m.index > 0 ? norm[m.index - 1] : '';
    const afterChar = norm[m.index + m[0].length] ?? '';
    if (beforeChar === ':' || afterChar === ':') continue;

    const lhs = ratFromMixedOrFrac(m[1]);
    const rhs = ratFromMixedOrFrac(m[3]);
    if (!lhs || !rhs) continue;

    checkedCount += 1;
    const cmp = ratCmp(lhs, rhs);
    const op = m[2];
    const ok =
      op === '<'
        ? cmp < 0
        : op === '>'
          ? cmp > 0
          : op === '<=' || op === '≤'
            ? cmp <= 0
            : cmp >= 0;
    if (!ok) {
      failures.push(`False inequality "${m[0]}"`);
    }
  }

  return { ok: failures.length === 0, checkedCount, failures };
}

export function hasStandaloneToken(text: string, rawToken: string): boolean {
  const normText = normalizeAuditNumericText(text);
  const normTok = normalizeAuditNumericText(rawToken.trim());
  if (!normTok) return false;
  const escaped = normTok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<!\\d|\\d\\.)${escaped}(?!\\d|\\.\\d)`, 'i');
  return re.test(normText);
}

export function assertIntermediateNumbersInNarration(
  narration: string,
  expectedTokens: string[],
  ctx: { studioId: string; caseId: string; stepIndex: number },
  failures: ArithmeticChainFailure[]
): void {
  for (const tok of expectedTokens) {
    if (!hasStandaloneToken(narration, tok)) {
      failures.push({
        studioId: ctx.studioId,
        caseId: ctx.caseId,
        stepIndex: ctx.stepIndex,
        category: 'intermediate-number-missing',
        message: `Expected token "${tok}" in narration "${narration}"`,
      });
    }
  }
}

interface AuditCtx {
  studioId: string;
  bumpCase: () => void;
  bumpSteps: (n: number) => void;
  fail: (f: Omit<ArithmeticChainFailure, 'studioId'>) => void;
}

function checkStepsEquations(
  steps: ReadonlyArray<{ narration: string }>,
  caseId: string,
  ctx: AuditCtx
): void {
  if (steps.length === 0) {
    ctx.fail({ caseId, category: 'empty-steps', message: 'Expected at least 1 step, got 0.' });
    return;
  }
  ctx.bumpSteps(steps.length);
  steps.forEach((s, i) => {
    if (!s.narration || !s.narration.trim()) {
      ctx.fail({ caseId, stepIndex: i, category: 'empty-steps', message: 'Step narration is empty.' });
      return;
    }
    const eqRes = extractArithmeticEquationsAndVerify(s.narration);
    if (!eqRes.ok) {
      ctx.fail({
        caseId,
        stepIndex: i,
        category: 'equation-mismatch',
        message: `${eqRes.failures.join('; ')} in "${s.narration}"`,
      });
    }
  });
}

function failOracle(ctx: AuditCtx, caseId: string, message: string, stepIndex?: number): void {
  ctx.fail({ caseId, stepIndex, category: 'oracle-mismatch', message });
}

function failChain(ctx: AuditCtx, caseId: string, message: string, stepIndex?: number): void {
  ctx.fail({ caseId, stepIndex, category: 'step-chain-inconsistency', message });
}

function failGuided(ctx: AuditCtx, caseId: string, message: string, stepIndex?: number): void {
  ctx.fail({ caseId, stepIndex, category: 'guided-feedback-error', message });
}

// ============================================================================
// Kindergarten Auditors (7 Studios)
// ============================================================================

function auditGkCounting10(ctx: AuditCtx): void {
  for (const preset of GK_COUNTING_PRESETS) {
    ctx.bumpCase();
    const sol = solveCounting10(preset.count, preset.arrangement, preset.item, preset.frameVariant);
    checkStepsEquations(sol.steps, `preset-${preset.id}`, ctx);
    if (sol.count !== preset.count) {
      failOracle(ctx, `preset-${preset.id}`, `Expected ${preset.count}, got ${sol.count}`);
    }
    const lastNarr = sol.steps[sol.steps.length - 1].narration;
    if (!hasStandaloneToken(lastNarr, String(preset.count))) {
      failChain(ctx, `preset-${preset.id}`, `Final narration "${lastNarr}" missing count ${preset.count}`);
    }
    const bad = preset.count === 10 ? 9 : preset.count + 1;
    if (!getCounting10Feedback(String(preset.count), preset.count).ok || getCounting10Feedback(String(bad), preset.count).ok) {
      failGuided(ctx, `preset-${preset.id}`, 'Counting10 feedback failed parity check.');
    }
  }
  for (const [start, stepCount] of [
    [1, 3],
    [1, 4],
    [5, 5],
    [7, 3],
  ] as const) {
    ctx.bumpCase();
    const sol = solveCountForward(start, stepCount);
    checkStepsEquations(sol.steps, `forward-${start}+${stepCount}`, ctx);
    if (sol.target !== start + stepCount) {
      failOracle(ctx, `forward-${start}+${stepCount}`, `Expected ${start + stepCount}, got ${sol.target}`);
    }
    const badVal = sol.target === 10 ? 9 : sol.target + 1;
    if (!getCountForwardFeedback(String(sol.target), sol).ok || getCountForwardFeedback(String(badVal), sol).ok) {
      failGuided(ctx, `forward-${start}+${stepCount}`, 'CountForward feedback parity mismatch.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['count-10', 'subitize-5-10'] as const) {
        ctx.bumpCase();
        const p = generateGkUnit1SprintProblem(tab);
        if (p.kind === 'count-forward') {
          if (p.forwardSolution.target !== p.forwardSolution.start + p.forwardSolution.stepCount || !getCountForwardFeedback(p.answer, p.forwardSolution).ok) {
            ctx.fail({ caseId: `sprint-${seed}-${p.key}`, category: 'sprint-generator-error', message: 'Count-forward sprint mismatch.' });
          }
        } else if (!getCounting10Feedback(p.answer, p.solution.count).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${p.key}`, category: 'sprint-generator-error', message: 'Counting sprint answer rejected.' });
        }
      }
    });
  }
}

function auditGkCompareNumbers(ctx: AuditCtx): void {
  for (const p of GK_COMPARE_PRESETS) {
    ctx.bumpCase();
    const sol = solveCompareNumbers(p.a, p.b, p.itemA, p.itemB);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const expSym = p.a > p.b ? '>' : p.a < p.b ? '<' : '=';
    if (sol.symbol !== expSym || sol.extraCount !== Math.abs(p.a - p.b)) {
      failOracle(ctx, `preset-${p.id}`, `Compare ${p.a} vs ${p.b}: symbol=${sol.symbol}, extra=${sol.extraCount}`);
    }
    const lastNarr = sol.steps[sol.steps.length - 1].narration;
    if (sol.extraCount > 0 && !hasStandaloneToken(lastNarr, String(sol.extraCount))) {
      failChain(ctx, `preset-${p.id}`, `Final narration missing extraCount ${sol.extraCount}: "${lastNarr}"`);
    }
    if (!getCompareChoiceFeedback(sol.relation, sol, Boolean(p.spacedWiderB)).ok) {
      failGuided(ctx, `preset-${p.id}`, 'Compare choice feedback rejected correct choice.');
    }
    const expectedNum = Math.max(p.a, p.b);
    const wrongNum = expectedNum === 10 ? 9 : expectedNum + 1;
    if (
      !getCompareNumericFeedback(String(expectedNum), expectedNum, sol, 'greater').ok ||
      getCompareNumericFeedback(String(wrongNum), expectedNum, sol, 'greater').ok
    ) {
      failGuided(ctx, `preset-${p.id}`, 'Compare numeric feedback parity failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['compare-groups', 'compare-numerals'] as const) {
        ctx.bumpCase();
        const s = generateGkUnit2SprintProblem(tab);
        if (s.kind === 'compare-groups-choice') {
          if (!getCompareChoiceFeedback(s.answer, s.solution, s.spacedWiderB).ok) {
            ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Compare choice sprint failed.' });
          }
        } else if (s.kind === 'compare-numerals-symbol') {
          if (s.answer !== s.solution.symbol) {
            ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Compare numeral sprint symbol mismatch.' });
          }
        } else {
          const expectedPick =
            s.targetKind === 'greater'
              ? String(Math.max(s.solution.a, s.solution.b))
              : String(Math.min(s.solution.a, s.solution.b));
          if (s.answer !== expectedPick) {
            ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: `Compare numeral pick expected ${expectedPick}, got ${s.answer}.` });
          }
        }
      }
    });
  }
}

function auditGkFlatShapes(ctx: AuditCtx): void {
  for (const shape of GK_FLAT_SHAPES) {
    for (const rot of [0, 35]) {
      ctx.bumpCase();
      const steps = buildGkShapeSteps(shape, rot);
      checkStepsEquations(steps, `shape-${shape.id}-r${rot}`, ctx);
      const countStep = steps.find((s) => hasStandaloneToken(s.narration, String(shape.straightSides)));
      if (!countStep) {
        failChain(ctx, `shape-${shape.id}-r${rot}`, `Shape steps missing straightSides ${shape.straightSides}`);
      }
    }
    if (
      !getFlatShapeChoiceFeedback(shape.id, shape).ok ||
      !getFlatShapeCountFeedback(String(shape.straightSides), shape, 'sides').ok
    ) {
      failGuided(ctx, `shape-fb-${shape.id}`, 'Flat shape feedback rejected valid shape/side count.');
    }
  }
  for (const scene of GK_POSITION_SCENES) {
    ctx.bumpCase();
    const steps = buildGkPositionSteps(scene);
    checkStepsEquations(steps, `pos-${scene.id}`, ctx);
    if (!getPositionFeedback(scene.positionWord, scene).ok) {
      failGuided(ctx, `pos-${scene.id}`, 'Position feedback rejected correct positionWord.');
    }
  }
  for (const puzzle of GK_SHAPE_PUZZLES) {
    ctx.bumpCase();
    const steps = buildGkPuzzleSteps(puzzle);
    checkStepsEquations(steps, `puzzle-${puzzle.id}`, ctx);
    if (!hasStandaloneToken(steps[0].narration, String(puzzle.pieceCount))) {
      failChain(ctx, `puzzle-${puzzle.id}`, `Puzzle narration missing pieceCount ${puzzle.pieceCount}`);
    }
    if (!getPuzzleCountFeedback(String(puzzle.pieceCount), puzzle).ok) {
      failGuided(ctx, `puzzle-${puzzle.id}`, 'Puzzle count feedback rejected valid count.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['flat-shapes', 'position-puzzles'] as const) {
        ctx.bumpCase();
        const s = generateGkUnit3SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty GK Unit 3 sprint answer.' });
        }
      }
    });
  }
}

function auditGkAddSubStories(ctx: AuditCtx): void {
  for (const p of GK_ADD_SUB_PRESETS) {
    ctx.bumpCase();
    const sol = solveGkAddSub(p.op, p.a, p.b, p.itemId);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const exp = p.op === 'add' ? p.a + p.b : p.a - p.b;
    if (sol.answer !== exp) {
      failOracle(ctx, `preset-${p.id}`, `Expected ${exp}, got ${sol.answer}`);
    }
    const lastNarr = sol.steps[sol.steps.length - 1].narration;
    if (!hasStandaloneToken(lastNarr, String(exp))) {
      failChain(ctx, `preset-${p.id}`, `Final narration missing ${exp}: "${lastNarr}"`);
    }
    const wrong = exp === 0 ? 1 : exp - 1;
    if (!getGkAddSubFeedback(String(exp), sol).ok || getGkAddSubFeedback(String(wrong), sol).ok) {
      failGuided(ctx, `preset-${p.id}`, 'GkAddSub feedback failed parity.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['add-stories', 'sub-stories'] as const) {
        ctx.bumpCase();
        const s = generateGkUnit4SprintProblem(tab);
        const exp = s.solution.op === 'add' ? s.solution.a + s.solution.b : s.solution.a - s.solution.b;
        if (Number(s.answer) !== exp || !getGkAddSubFeedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'GK Unit 4 sprint mismatch.' });
        }
      }
    });
  }
}

function auditGkMake10(ctx: AuditCtx): void {
  for (const p of GK_MAKE10_PRESETS) {
    ctx.bumpCase();
    const sol = solveGkMake10(p.op, p.whole, p.partA);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const expAnswer = p.op === 'fluency-add' ? p.whole : p.whole - p.partA;
    if (sol.partB !== p.whole - p.partA || sol.answer !== expAnswer) {
      failOracle(ctx, `preset-${p.id}`, `Expected answer ${expAnswer}, got ${sol.answer}`);
    }
    const lastNarr = sol.steps[sol.steps.length - 1].narration;
    if (!hasStandaloneToken(lastNarr, String(expAnswer))) {
      failChain(ctx, `preset-${p.id}`, `Final narration missing ${expAnswer}: "${lastNarr}"`);
    }
    const wrong = expAnswer === 0 ? 1 : expAnswer - 1;
    if (!getGkMake10Feedback(String(expAnswer), sol).ok || getGkMake10Feedback(String(wrong), sol).ok) {
      failGuided(ctx, `preset-${p.id}`, 'Make10 feedback parity mismatch.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['make-10', 'fluency-5'] as const) {
        ctx.bumpCase();
        const s = generateGkUnit5SprintProblem(tab);
        if (s.solution.whole !== s.solution.partA + s.solution.partB || !getGkMake10Feedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'GK Unit 5 sprint mismatch.' });
        }
      }
    });
  }
}

function auditGkTeenNumbers(ctx: AuditCtx): void {
  for (const p of GK_TEEN_PRESETS) {
    ctx.bumpCase();
    const sol = solveGkTeenNumber(p.kind, p.ones, p.start, p.step);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const expectedAns = p.kind === 'count-forward' ? (p.start ?? 10) + (p.step ?? p.ones) : p.kind === 'missing-ones' ? p.ones : 10 + p.ones;
    if (sol.answer !== expectedAns) {
      failOracle(ctx, `preset-${p.id}`, `Expected ${expectedAns}, got ${sol.answer}`);
    }
    if (!getGkTeenFeedback(String(expectedAns), sol).ok) {
      failGuided(ctx, `preset-${p.id}`, 'Teen feedback rejected correct answer.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['compose-teens', 'count-to-20'] as const) {
        ctx.bumpCase();
        const s = generateGkUnit6SprintProblem(tab);
        if (!getGkTeenFeedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'GK Unit 6 sprint rejected answer.' });
        }
      }
    });
  }
}

function auditGkSolidShapesMeasure(ctx: AuditCtx): void {
  for (const shape of GK_SOLID_SHAPES) {
    ctx.bumpCase();
    const steps = buildGkSolidShapeSteps(shape.id);
    checkStepsEquations(steps, `solid-${shape.id}`, ctx);
    if (!getGkChoiceFeedback(shape.id, shape.id, 'solid shape').ok || !getGkSolidFaceCountFeedback(String(shape.flatFaces), shape).ok) {
      failGuided(ctx, `solid-${shape.id}`, 'Solid shape feedback failed.');
    }
  }
  for (const preset of GK_MEASURE_COMPARE_PRESETS) {
    ctx.bumpCase();
    const steps = buildGkCompareSteps(preset);
    checkStepsEquations(steps, `measure-${preset.id}`, ctx);
    const winnerVal = preset.questionWord === 'shorter' ? Math.min(preset.valA, preset.valB) : Math.max(preset.valA, preset.valB);
    const winnerLabel =
      preset.questionWord === 'shorter'
        ? preset.valA <= preset.valB
          ? preset.labelA
          : preset.labelB
        : preset.valA >= preset.valB
          ? preset.labelA
          : preset.labelB;
    const lastNarr = steps[steps.length - 1].narration;
    const hasExpectedMeasure =
      preset.measureKind === 'weight'
        ? lastNarr.toLowerCase().includes(winnerLabel.toLowerCase())
        : hasStandaloneToken(lastNarr, String(winnerVal));
    if (!hasExpectedMeasure) {
      failChain(ctx, `measure-${preset.id}`, `Measure compare narration missing ${winnerLabel}/${winnerVal}: "${lastNarr}"`);
    }
  }
  for (const set of GK_SORT_SETS) {
    ctx.bumpCase();
    const c0 = set.categories[0];
    const others = set.categories.slice(1).map((c) => c.count);
    if (!getGkSortCountFeedback(String(c0.count), c0.count, c0.label, others).ok) {
      failGuided(ctx, `sort-${set.id}`, 'Sort count feedback rejected valid count.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['solid-shapes', 'compare-sort'] as const) {
        ctx.bumpCase();
        const s = generateGkUnit7SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty GK Unit 7 sprint answer.' });
        }
      }
    });
  }
}

// ============================================================================
// Grade 1 Auditors (7 Studios)
// ============================================================================

function auditG1AddSubData(ctx: AuditCtx): void {
  for (const p of WITHIN_10_PRESETS) {
    ctx.bumpCase();
    const sol = solveWithin10(p.op, p.a, p.b);
    checkStepsEquations(sol.steps, `within10-${p.id}`, ctx);
    const exp = p.op === 'add' ? p.a + p.b : p.a - p.b;
    if (sol.answer !== exp) {
      failOracle(ctx, `within10-${p.id}`, `Expected ${exp}, got ${sol.answer}`);
    }
    const wrong = exp === 0 ? 1 : exp - 1;
    if (!getWithin10Feedback(String(exp), sol).ok || getWithin10Feedback(String(wrong), sol).ok) {
      failGuided(ctx, `within10-${p.id}`, 'Within10 feedback parity failed.');
    }
  }
  const kinds: G1DataQuestionKind[] = ['total-two', 'total-all', 'most', 'fewest', 'how-many-more'];
  for (const ds of G1_DATA_DATASETS) {
    for (const kind of kinds) {
      ctx.bumpCase();
      const q = buildG1DataQuestion(ds, kind, 0, 1);
      checkStepsEquations(q.steps, `data-${ds.id}-${kind}`, ctx);
      if (!getG1DataFeedback(String(q.answer), q).ok) {
        failGuided(ctx, `data-${ds.id}-${kind}`, `Data feedback rejected answer "${q.answer}".`);
      }
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['within-10', 'data-charts'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit1SprintProblem(tab);
        if (s.kind === 'within-10') {
          if (!getWithin10Feedback(s.answer, s.solution).ok) {
            ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G1 Unit 1 within-10 sprint mismatch.' });
          }
        } else if (!getG1DataFeedback(s.answer, s.question).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G1 Unit 1 data sprint mismatch.' });
        }
      }
    });
  }
}

function auditG1StoryProblems(ctx: AuditCtx): void {
  for (const p of STORY_BOND_PRESETS) {
    ctx.bumpCase();
    const sol = solveStoryBond(p.kind, p.whole, p.partA, p.partB, p.partC);
    checkStepsEquations(sol.steps, `story-${p.id}`, ctx);
    if (sol.whole !== sol.partA + sol.partB + (sol.partC ?? 0)) {
      failOracle(ctx, `story-${p.id}`, `Bond mismatch: whole=${sol.whole}, partA=${sol.partA}, partB=${sol.partB}, partC=${sol.partC ?? 0}`);
    }
    const wrong = sol.answer === 0 ? 1 : sol.answer - 1;
    if (!getStoryBondFeedback(String(sol.answer), sol).ok || getStoryBondFeedback(String(wrong), sol).ok) {
      failGuided(ctx, `story-${p.id}`, 'StoryBond feedback failed.');
    }
  }
  for (const p of BALANCE_EQ_PRESETS) {
    ctx.bumpCase();
    if (p.eqKind === 'true-false') {
      const ev = evaluateBalanceEquation(p.leftA, p.leftOp, p.leftB, p.rightA, p.rightOp, p.rightB);
      checkStepsEquations(ev.steps, `balance-tf-${p.id}`, ctx);
      const l = p.leftOp === '+' ? p.leftA + p.leftB : p.leftA - p.leftB;
      const r = p.rightOp === '+' ? p.rightA + p.rightB : p.rightA - p.rightB;
      if (ev.isTrue !== (l === r) || !getBalanceEqFeedback(String(l === r), ev).ok) {
        failOracle(ctx, `balance-tf-${p.id}`, `Balance TF mismatch.`);
      }
    } else {
      const sol = solveMissingBalanceNumber(
        p.leftA,
        p.leftOp,
        p.leftB,
        p.rightA,
        p.rightOp,
        p.rightB,
        p.missingSide ?? 'right',
        p.missingSlot ?? 'B'
      );
      checkStepsEquations(sol.steps, `balance-miss-${p.id}`, ctx);
      const leftVal = sol.leftOp === '+' ? sol.leftA + sol.leftB : sol.leftA - sol.leftB;
      const rightVal = sol.rightOp === '+' ? sol.rightA + sol.rightB : sol.rightA - sol.rightB;
      if (leftVal !== rightVal) {
        failOracle(ctx, `balance-miss-${p.id}`, `Balance mismatch: left=${leftVal}, right=${rightVal}`);
      }
      if (!getBalanceEqFeedback(String(sol.answer), sol).ok || getBalanceEqFeedback(String(sol.answer + 1), sol).ok) {
        failGuided(ctx, `balance-miss-${p.id}`, 'Balance missing feedback parity failed.');
      }
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['number-bonds', 'equal-balance'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit2SprintProblem(tab);
        if (s.kind === 'number-bonds') {
          if (!getStoryBondFeedback(s.answer, s.solution).ok) {
            ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'StoryBond sprint failed.' });
          }
        } else {
          const target = s.evaluation ?? s.missing;
          if (!target || !getBalanceEqFeedback(s.answer, target).ok) {
            ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Balance sprint failed.' });
          }
        }
      }
    });
  }
}

function auditG1Within20(ctx: AuditCtx): void {
  for (const p of G1_WITHIN20_PRESETS) {
    ctx.bumpCase();
    const sol = solveG1Within20(p.op, p.a, p.b);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const exp = p.op === 'add' ? p.a + p.b : p.op === 'sub' ? p.a - p.b : p.b - p.a;
    if (sol.answer !== exp) {
      failOracle(ctx, `preset-${p.id}`, `Expected ${exp}, got ${sol.answer}`);
    }
    if (!getG1Within20Feedback(String(exp), sol).ok || getG1Within20Feedback(String(exp + 1), sol).ok) {
      failGuided(ctx, `preset-${p.id}`, 'G1Within20 feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['make-ten', 'take-from-20'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit3SprintProblem(tab);
        if (!getG1Within20Feedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G1 Unit 3 sprint rejected answer.' });
        }
      }
    });
  }
}

function auditG1NumbersTo99(ctx: AuditCtx): void {
  for (const p of NUMBERS_TO_99_PRESETS.filter((x) => x.value <= 99)) {
    ctx.bumpCase();
    const d = decomposeTwoDigit(p.value);
    checkStepsEquations(d.steps, `pv-${p.value}`, ctx);
    if (d.tens * 10 + d.ones !== p.value) {
      failOracle(ctx, `pv-${p.value}`, `Tens=${d.tens}, Ones=${d.ones} does not compose ${p.value}`);
    }
    if (!getTensOnesFeedback(String(p.value), p.value, 'value').ok) {
      failGuided(ctx, `pv-${p.value}`, 'Tens/Ones feedback rejected valid value.');
    }
  }
  const moves: Array<[number, Chart120Move, number]> = [
    [59, '+1', 60],
    [60, '+1', 61],
    [60, '-1', 59],
    [61, '-1', 60],
    [59, '+10', 69],
    [110, '+10', 120],
    [11, '-10', 1],
  ];
  for (const [start, move, exp] of moves) {
    ctx.bumpCase();
    const r = getChart120Neighbor(start, move);
    checkStepsEquations(r.steps, `chart120-${start}${move}`, ctx);
    if (!r.valid || r.to !== exp) {
      failOracle(ctx, `chart120-${start}${move}`, `Expected ${exp}, got ${r.to}`);
    }
    if (!hasStandaloneToken(r.steps[r.steps.length - 1].narration, String(exp))) {
      failChain(ctx, `chart120-${start}${move}`, `Chart120 final narration missing ${exp}`);
    }
  }
  for (const cp of COMPARE_99_PRESETS) {
    ctx.bumpCase();
    const cmp = compareTwoDigit(cp.a, cp.b);
    checkStepsEquations(cmp.steps, `cmp-${cp.a}-${cp.b}`, ctx);
    const exp = cp.a > cp.b ? '>' : cp.a < cp.b ? '<' : '=';
    if (cmp.symbol !== exp || !getCompare99Feedback(exp, cp.a, cp.b).ok) {
      failOracle(ctx, `cmp-${cp.a}-${cp.b}`, `Compare ${cp.a} vs ${cp.b} got ${cmp.symbol}`);
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['tens-ones', 'chart-120'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit4SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G1 Unit 4 sprint answer.' });
        }
      }
    });
  }
}

function auditG1AddingWithin100(ctx: AuditCtx): void {
  for (const p of ADDING_100_PRESETS) {
    ctx.bumpCase();
    const sol = solveAddingWithin100(p.mode, p.a, p.b);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const exp = p.mode === 'sub-multiple-10' ? p.a - p.b : p.a + p.b;
    if (sol.answer !== exp) {
      failOracle(ctx, `preset-${p.id}`, `Expected ${exp}, got ${sol.answer}`);
    }
    if (!hasStandaloneToken(sol.steps[sol.steps.length - 1].narration, String(exp))) {
      failChain(ctx, `preset-${p.id}`, `Final narration missing ${exp}`);
    }
    if (!getAddingWithin100Feedback(String(exp), sol).ok || getAddingWithin100Feedback(String(exp + 1), sol).ok) {
      failGuided(ctx, `preset-${p.id}`, 'AddingWithin100 feedback parity failed.');
    }
  }
  for (const [mode, a, b] of [
    ['add-within-100', 29, 1],
    ['add-within-100', 48, 52],
    ['add-multiple-10', 37, 60],
    ['sub-multiple-10', 90, 40],
  ] as const) {
    ctx.bumpCase();
    const v = validateAddingWithin100(mode, a, b);
    if (!v.valid) {
      failOracle(ctx, `boundary-${mode}-${a}-${b}`, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveAddingWithin100(mode, a, b);
    checkStepsEquations(sol.steps, `boundary-${mode}-${a}-${b}`, ctx);
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['add-tens', 'make-new-ten'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit5SprintProblem(tab);
        if (!getAddingWithin100Feedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G1 Unit 5 sprint rejected answer.' });
        }
      }
    });
  }
}

function auditG1LengthMeasurement(ctx: AuditCtx): void {
  for (const p of ORDER_THREE_PRESETS) {
    ctx.bumpCase();
    const res = sortLengths(p.items, p.direction);
    const steps = buildOrderThreeDemoSteps(p.items, p.direction, res.ordered, res.indirectComparison);
    checkStepsEquations(steps, `order-${p.id}`, ctx);
    if (
      p.direction === 'shortest-to-longest' &&
      (res.ordered[0].lengthCubes > res.ordered[1].lengthCubes || res.ordered[1].lengthCubes > res.ordered[2].lengthCubes)
    ) {
      failOracle(ctx, `order-${p.id}`, 'Sort order invalid.');
    }
    if (!getLengthOrderFeedback([...res.expectedIds], [...res.expectedIds]).ok) {
      failGuided(ctx, `order-${p.id}`, 'Length order feedback rejected sorted list.');
    }
  }
  for (const p of UNIT_CUBES_PRESETS) {
    ctx.bumpCase();
    const steps = buildUnitCubesDemoSteps(p.objectLabel, p.lengthCubes, 'aligned');
    checkStepsEquations(steps, `cubes-${p.id}`, ctx);
    if (!hasStandaloneToken(steps[steps.length - 1].narration, String(p.lengthCubes))) {
      failChain(ctx, `cubes-${p.id}`, `Cubes demo narration missing count ${p.lengthCubes}`);
    }
    if (!getCubeMeasureFeedback(String(p.lengthCubes), p.lengthCubes, 'aligned').ok) {
      failGuided(ctx, `cubes-${p.id}`, 'Cube measure feedback rejected valid count.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['order-three', 'unit-cubes'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit6SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G1 Unit 6 sprint answer.' });
        }
      }
    });
  }
}

function auditG1GeometryTime(ctx: AuditCtx): void {
  for (const s2d of G1_SHAPES_2D) {
    ctx.bumpCase();
    if (s2d.straightSides < 0 || s2d.corners < 0) failOracle(ctx, `2d-${s2d.id}`, 'Negative sides/corners');
  }
  for (const s3d of G1_SHAPES_3D) {
    ctx.bumpCase();
    if (s3d.flatFaces < 0) failOracle(ctx, `3d-${s3d.id}`, 'Negative faces');
  }
  for (const comp of G1_COMPOSITE_SHAPES) {
    ctx.bumpCase();
    if (comp.pieceCount <= 0) failOracle(ctx, `comp-${comp.id}`, 'Invalid pieceCount');
  }
  for (const p of G1_SHARES_PRESETS) {
    ctx.bumpCase();
    const steps = buildG1SharesSteps(p.shape, p.parts, p.shadedParts);
    checkStepsEquations(steps, `shares-${p.id}`, ctx);
    const label = p.parts === 2 ? 'halves' : 'fourths';
    if (!getG1SharesFeedback(label, p.parts, p.shadedParts).ok) {
      failGuided(ctx, `shares-${p.id}`, 'G1Shares feedback rejected valid share name.');
    }
  }
  for (const p of G1_CLOCK_PRESETS) {
    ctx.bumpCase();
    const steps = buildG1TimeSteps(p.hour, p.minute);
    checkStepsEquations(steps, `clock-${p.id}`, ctx);
    const timeStr = `${p.hour}:${p.minute === 0 ? '00' : '30'}`;
    if (!getG1TimeFeedback(timeStr, p.hour, p.minute).ok || getG1TimeFeedback('12:15', p.hour, p.minute).ok) {
      failGuided(ctx, `clock-${p.id}`, 'G1Time feedback parity failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['shapes-shares', 'telling-time'] as const) {
        ctx.bumpCase();
        const s = generateG1Unit7SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G1 Unit 7 sprint answer.' });
        }
      }
    });
  }
}

// ============================================================================
// Grade 2 Auditors (7 Studios)
// ============================================================================

function auditG2AddSubData(ctx: AuditCtx): void {
  for (const p of WITHIN_20_PRESETS) {
    ctx.bumpCase();
    const sol = solveWithin20(p.op, p.a, p.b);
    const steps = buildWithin20DemoSteps(sol);
    checkStepsEquations(steps, `w20-${p.id}`, ctx);
    const exp = p.op === 'add' ? p.a + p.b : p.op === 'sub' ? p.a - p.b : p.b - p.a;
    if (sol.answer !== exp) {
      failOracle(ctx, `w20-${p.id}`, `Expected ${exp}, got ${sol.answer}`);
    }
    if (!getWithin20Feedback(String(exp), sol).ok || getWithin20Feedback(String(exp + 1), sol).ok) {
      failGuided(ctx, `w20-${p.id}`, 'Within20 feedback failed.');
    }
  }
  const kinds: GraphQuestionKind[] = ['most', 'fewest', 'how-many-more', 'how-many-fewer', 'total-two'];
  for (const ds of GRAPH_DATASETS) {
    for (const kind of kinds) {
      ctx.bumpCase();
      const q = buildGraphQuestion(ds, kind, 0, 1);
      const demoSteps = buildGraphDemoSteps(ds, q);
      checkStepsEquations(demoSteps, `graph-${ds.id}-${kind}`, ctx);
      if (!hasStandaloneToken(demoSteps[demoSteps.length - 1].narration, String(q.answer))) {
        failChain(ctx, `graph-${ds.id}-${kind}`, `Graph demo final step missing ${q.answer}`);
      }
      if (!getUnscaledGraphFeedback(String(q.answer), q).ok) {
        failGuided(ctx, `graph-${ds.id}-${kind}`, 'Graph feedback rejected answer.');
      }
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['within-20', 'graphs'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit1SprintProblem(tab);
        if (s.kind === 'within-20' && !getWithin20Feedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G2 Unit 1 sprint failed.' });
        }
      }
    });
  }
}

function auditG2AddSub100(ctx: AuditCtx): void {
  for (const p of ADD_SUB_100_PRESETS) {
    ctx.bumpCase();
    const sol = solveAddSub100(p.op, p.a, p.b);
    checkStepsEquations(sol.steps, `b10-${p.id}`, ctx);
    const exp = p.op === 'add' ? p.a + p.b : p.a - p.b;
    if (sol.answer !== exp) {
      failOracle(ctx, `b10-${p.id}`, `Expected ${exp}, got ${sol.answer}`);
    }
    if (!hasStandaloneToken(sol.steps[sol.steps.length - 1].narration, String(exp))) {
      failChain(ctx, `b10-${p.id}`, `Final narration missing ${exp}`);
    }
    if (!getAddSub100Feedback(String(exp), sol).ok || getAddSub100Feedback(String(exp + 1), sol).ok) {
      failGuided(ctx, `b10-${p.id}`, 'AddSub100 feedback parity failed.');
    }
  }
  for (const story of STORY_100_PRESETS) {
    ctx.bumpCase();
    const demoSteps = buildStory100DemoSteps(story);
    checkStepsEquations(demoSteps, `story-${story.id}`, ctx);
    if (!hasStandaloneToken(demoSteps[demoSteps.length - 1].narration, String(story.answer))) {
      failChain(ctx, `story-${story.id}`, `Story demo missing answer ${story.answer}`);
    }
    if (!getStory100Feedback(String(story.answer), story).ok) {
      failGuided(ctx, `story-${story.id}`, 'Story100 feedback rejected correct answer.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['base-ten', 'stories'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit2SprintProblem(tab);
        if (s.kind === 'base-ten' && !getAddSub100Feedback(s.answer, s.solution).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G2 Unit 2 base-ten sprint failed.' });
        }
        if (s.kind === 'stories' && !getStory100Feedback(s.answer, s.story).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G2 Unit 2 story sprint failed.' });
        }
      }
    });
  }
}

function auditG2MeasuringLength(ctx: AuditCtx): void {
  for (const p of MEASURE_PRESETS) {
    ctx.bumpCase();
    const rulerSteps = buildRulerDemoSteps(p.unit, p.length, p.startTick, p.label);
    checkStepsEquations(rulerSteps, `ruler-${p.id}`, ctx);
    if (!getRulerMeasureFeedback(String(p.length), p.length, p.unit, p.startTick).ok) {
      failGuided(ctx, `ruler-${p.id}`, 'Ruler feedback rejected correct length.');
    }
    if (p.startTick > 0) {
      const endMarkFb = getRulerMeasureFeedback(String(p.length + p.startTick), p.length, p.unit, p.startTick);
      if (endMarkFb.ok) {
        failGuided(ctx, `ruler-${p.id}`, 'Ruler feedback falsely accepted unshifted end-mark answer.');
      }
    }
    ctx.bumpCase();
    const cmpSteps = buildCompareLengthDemoSteps(p.unit, p.length, p.compareLength, p.label, p.compareLabel);
    checkStepsEquations(cmpSteps, `cmp-${p.id}`, ctx);
    const diff = Math.abs(p.length - p.compareLength);
    if (!getLengthCompareFeedback(String(diff), p.length, p.compareLength, p.unit).ok) {
      failGuided(ctx, `cmp-${p.id}`, 'LengthCompare feedback failed.');
    }
  }
  for (const ds of LENGTH_LINE_PLOT_DATASETS) {
    ctx.bumpCase();
    const analysis = analyzeLengthLinePlot(ds.values);
    const steps = buildLinePlotDemoSteps(ds);
    checkStepsEquations(steps, `plot-${ds.id}`, ctx);
    if (!getLinePlotFeedback(String(analysis.range), analysis.range, 'range').ok) {
      failGuided(ctx, `plot-${ds.id}`, 'LinePlot range feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['ruler', 'compare', 'line-plot'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit3SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G2 Unit 3 sprint answer.' });
        }
      }
    });
  }
}

function auditG2NumberLineOps(ctx: AuditCtx): void {
  for (const p of NUMBER_LINE_PRESETS) {
    ctx.bumpCase();
    const sol = solveNumberLineOp(p.op, p.start, p.change, p.strategy);
    checkStepsEquations(sol.steps, `preset-${p.id}`, ctx);
    const exp = p.op === 'add' ? p.start + p.change : p.start - p.change;
    if (sol.target !== exp) {
      failOracle(ctx, `preset-${p.id}`, `Expected ${exp}, got ${sol.target}`);
    }
    let cursor = sol.start;
    sol.jumps.forEach((j, idx) => {
      cursor += j;
      if (sol.landings[idx] !== cursor) {
        failChain(ctx, `preset-${p.id}`, `Landing ${idx + 1} expected ${cursor}, got ${sol.landings[idx]}`, idx);
      }
      const stepNarr = sol.steps[idx + 1]?.narration ?? '';
      if (!hasStandaloneToken(stepNarr, String(cursor))) {
        failChain(ctx, `preset-${p.id}`, `Jump step ${idx + 2} narration missing landing ${cursor}: "${stepNarr}"`, idx + 1);
      }
    });
    if (cursor !== exp) {
      failChain(ctx, `preset-${p.id}`, `Final jump landing ${cursor} != ${exp}`);
    }
    if (!getNumberLineFeedback(String(exp), sol).ok || getNumberLineFeedback(String(exp + 1), sol).ok) {
      failGuided(ctx, `preset-${p.id}`, 'NumberLine feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['add-jumps', 'sub-jumps', 'missing-jump'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit4SprintProblem(tab);
        const mode = tab === 'missing-jump' ? 'missing-jump' : 'target';
        if (!getNumberLineFeedback(s.answer, s.solution, mode).ok) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G2 Unit 4 sprint rejected answer.' });
        }
      }
    });
  }
}

function auditG2NumbersTo1000(ctx: AuditCtx): void {
  for (const p of PLACE_VALUE_1000_PRESETS) {
    ctx.bumpCase();
    const d = decomposeNumberTo1000(p.value);
    const steps = buildPlaceValue1000DemoSteps(p.value);
    checkStepsEquations(steps, `pv-${p.value}`, ctx);
    if (d.thousands * 1000 + d.hundreds * 100 + d.tens * 10 + d.ones !== p.value) {
      failOracle(ctx, `pv-${p.value}`, `Expanded components do not sum to ${p.value}`);
    }
    if (!getPlaceValue1000Feedback(String(p.value), p.value, 'value').ok) {
      failGuided(ctx, `pv-${p.value}`, 'PlaceValue1000 feedback rejected value.');
    }
  }
  for (const sp of SKIP_COUNT_PRESETS) {
    ctx.bumpCase();
    const seq = buildSkipCountSequence(sp.start, sp.step, sp.count, sp.direction);
    const steps = buildSkipCountDemoSteps(seq);
    checkStepsEquations(steps, `skip-${sp.id}`, ctx);
    const signed = sp.direction === 'up' ? sp.step : -sp.step;
    for (let i = 1; i < seq.values.length; i += 1) {
      if (seq.values[i] - seq.values[i - 1] !== signed) {
        failChain(ctx, `skip-${sp.id}`, `Skip count step ${i} diff != ${signed}`);
      }
    }
    if (!getSkipCountFeedback(String(seq.values[2]), seq.values, 2, sp.step).ok) {
      failGuided(ctx, `skip-${sp.id}`, 'SkipCount feedback rejected term.');
    }
  }
  for (const cp of COMPARE_1000_PRESETS) {
    ctx.bumpCase();
    const cmp = compareNumbersTo1000(cp.a, cp.b);
    const steps = buildCompare1000DemoSteps(cp.a, cp.b);
    checkStepsEquations(steps, `cmp-${cp.a}-${cp.b}`, ctx);
    const exp = cp.a > cp.b ? '>' : cp.a < cp.b ? '<' : '=';
    if (cmp.symbol !== exp || !getCompare1000Feedback(exp, cp.a, cp.b).ok) {
      failOracle(ctx, `cmp-${cp.a}-${cp.b}`, `Expected ${exp}, got ${cmp.symbol}`);
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['place-value', 'skip-count', 'compare'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit5SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G2 Unit 5 sprint answer.' });
        }
      }
    });
  }
}

function auditG2GeometryTimeMoney(ctx: AuditCtx): void {
  for (const t of TIME_5MIN_PRESETS) {
    ctx.bumpCase();
    const steps = buildTime5MinDemoSteps(t.hour, t.minute, t.meridiem);
    checkStepsEquations(steps, `time-${t.id}`, ctx);
    const fmt = formatTime5Min(t.hour, t.minute);
    if (!getTime5MinFeedback(fmt, t.hour, t.minute).ok) {
      failGuided(ctx, `time-${t.id}`, `Time feedback rejected ${fmt}.`);
    }
  }
  for (const m of MONEY_PRESETS) {
    ctx.bumpCase();
    const total = computeMoneyTotalCents(m.coins, m.bills);
    const expectedCents =
      m.coins.reduce((s, c) => s + US_COIN_CENTS_ORACLE[c], 0) +
      m.bills.reduce((s, b) => s + b * 100, 0);
    if (total !== expectedCents) {
      failOracle(ctx, `money-${m.id}`, `Expected ${expectedCents}c, got ${total}c`);
    }
    const steps = buildMoneyDemoSteps(m.coins, m.bills);
    checkStepsEquations(steps, `money-${m.id}`, ctx);
    if (!getMoneyFeedback(`${total}¢`, m.coins, m.bills).ok) {
      failGuided(ctx, `money-${m.id}`, 'Money feedback rejected valid cents.');
    }
  }
  for (const sh of EQUAL_SHARES_PRESETS) {
    ctx.bumpCase();
    const steps = buildShapesSharesDemoSteps(sh.shape, sh.parts, sh.shadedParts);
    checkStepsEquations(steps, `share-${sh.id}`, ctx);
    if (!getEqualSharesFeedback(sh.shareName, sh.shareName, sh.parts).ok) {
      failGuided(ctx, `share-${sh.id}`, 'EqualShares feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['time', 'money', 'shapes-shares'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit6SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G2 Unit 6 sprint answer.' });
        }
      }
    });
  }
}

function auditG2AddSub1000Arrays(ctx: AuditCtx): void {
  const cases: Array<{ op: 'add' | 'sub'; a: number; b: number; id: string }> = [
    ...ADD_SUB_1000_PRESETS.map((p) => ({ op: p.op, a: p.a, b: p.b, id: p.id })),
    { op: 'sub', a: 500, b: 264, id: 'boundary-500-264' },
    { op: 'sub', a: 1000, b: 347, id: 'boundary-1000-347' },
    { op: 'add', a: 499, b: 501, id: 'boundary-499+501' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const sol = solveG2AddSub1000(c.op, c.a, c.b);
    checkStepsEquations(sol.steps, c.id, ctx);
    const exp = c.op === 'add' ? c.a + c.b : c.a - c.b;
    if (sol.result !== exp) {
      failOracle(ctx, c.id, `Expected ${exp}, got ${sol.result}`);
    }
    if (!hasStandaloneToken(sol.steps[sol.steps.length - 1].narration, String(exp))) {
      failChain(ctx, c.id, `Final narration missing ${exp}`);
    }
    if (!getG2AddSub1000Feedback(String(exp), sol).ok || getG2AddSub1000Feedback(String(exp + 1), sol).ok) {
      failGuided(ctx, c.id, 'G2AddSub1000 feedback parity failed.');
    }
  }
  for (const n of [7, 12, 19, 20]) {
    ctx.bumpCase();
    const oe = analyzeOddEven(n);
    const steps = buildOddEvenDemoSteps(n);
    checkStepsEquations(steps, `oe-${n}`, ctx);
    if (oe.isEven !== (n % 2 === 0) || !getOddEvenFeedback(oe.isEven ? 'Even' : 'Odd', n).ok) {
      failOracle(ctx, `oe-${n}`, 'Odd/even classification mismatch.');
    }
  }
  for (const ap of ARRAY_25_PRESETS) {
    ctx.bumpCase();
    const sol = solveArray25(ap.rows, ap.cols);
    const steps = buildArray25DemoSteps(ap.rows, ap.cols);
    checkStepsEquations(steps, `arr-${ap.id}`, ctx);
    if (sol.total !== ap.rows * ap.cols || !getArray25Feedback(String(sol.total), ap.rows, ap.cols).ok) {
      failOracle(ctx, `arr-${ap.id}`, `Array ${ap.rows}x${ap.cols} expected ${ap.rows * ap.cols}, got ${sol.total}`);
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['add-sub-1000', 'odd-even', 'arrays'] as const) {
        ctx.bumpCase();
        const s = generateG2Unit7SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G2 Unit 7 sprint answer.' });
        }
      }
    });
  }
}

// ============================================================================
// Grade 3 Auditors (8 Studios)
// ============================================================================

function auditG3EqualGroups(ctx: AuditCtx): void {
  for (const p of EQUAL_GROUPS_PRESETS) {
    ctx.bumpCase();
    const prob = buildEqualGroupsProblem(p.groups, p.size, p.theme);
    const steps = buildEqualGroupsDemoSteps(prob);
    checkStepsEquations(steps, `preset-${p.label}`, ctx);
    if (prob.product !== p.groups * p.size) {
      failOracle(ctx, `preset-${p.label}`, `Expected ${p.groups * p.size}, got ${prob.product}`);
    }
    if (!hasStandaloneToken(steps[steps.length - 1].narration, String(prob.product))) {
      failChain(ctx, `preset-${p.label}`, `Equal groups narration missing product ${prob.product}`);
    }
    if (
      !getEqualGroupsFeedback(String(prob.product), p.groups, p.size).ok ||
      getEqualGroupsFeedback(String(prob.product + 1), p.groups, p.size).ok
    ) {
      failGuided(ctx, `preset-${p.label}`, 'EqualGroups feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const s = generateEqualGroupsSprintProblem();
      if (s.product !== s.groups * s.size || !getEqualGroupsFeedback(String(s.product), s.groups, s.size).ok) {
        ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'EqualGroups sprint mismatch.' });
      }
    });
  }
}

function auditG3ScaledGraphs(ctx: AuditCtx): void {
  for (const demo of CURATED_GRAPH_DEMOS) {
    ctx.bumpCase();
    const ds = SCALED_GRAPH_DATASETS.find((d) => d.id === demo.datasetId) ?? SCALED_GRAPH_DATASETS[0];
    const scaledDs = { ...ds, scale: demo.scale };
    const q = buildG3GraphQuestion(scaledDs, demo.kind, demo.catAIdx, demo.catBIdx, demo.graphType);
    const steps = buildG3GraphDemoSteps(scaledDs, q, demo.graphType);
    checkStepsEquations(steps, `demo-${demo.id}`, ctx);
    if (!hasStandaloneToken(steps[steps.length - 1].narration, String(q.answer))) {
      failChain(ctx, `demo-${demo.id}`, `Scaled graph final narration missing ${q.answer}`);
    }
    if (!getScaledGraphFeedback(String(q.answer), q, scaledDs.scale, demo.graphType).ok) {
      failGuided(ctx, `demo-${demo.id}`, 'ScaledGraph feedback rejected valid answer.');
    }
  }
  const kinds: G3ScaledGraphQuestionKind[] = ['read', 'compare', 'total'];
  for (const ds of SCALED_GRAPH_DATASETS) {
    for (const kind of kinds) {
      ctx.bumpCase();
      const q = buildG3GraphQuestion(ds, kind, 0, 1, 'picture');
      const expectedTotal = ds.categories.reduce((acc, c) => acc + getCategoryValue(c, ds.scale), 0);
      if (getDatasetTotal(ds) !== expectedTotal) {
        failOracle(ctx, `ds-${ds.id}`, `Dataset total mismatch: ${getDatasetTotal(ds)} vs ${expectedTotal}`);
      }
      const steps = buildG3GraphDemoSteps(ds, q, 'picture');
      checkStepsEquations(steps, `ds-${ds.id}-${kind}`, ctx);
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const s = generateScaledGraphSprintItem();
      if (!getScaledGraphFeedback(String(s.question.answer), s.question, s.dataset.scale, s.graphType).ok) {
        ctx.fail({ caseId: `sprint-${seed}`, category: 'sprint-generator-error', message: 'Scaled graph sprint failed.' });
      }
    });
  }
}

function auditG3AreaMultiplication(ctx: AuditCtx): void {
  for (const p of TILING_PRESETS) {
    ctx.bumpCase();
    const sol = solveTilingArea(p.rows, p.cols);
    const steps = buildTilingDemoSteps(sol);
    checkStepsEquations(steps, `tile-${p.label}`, ctx);
    if (sol.area !== p.rows * p.cols || !getTilingFeedback(String(sol.area), p.rows, p.cols).ok) {
      failOracle(ctx, `tile-${p.label}`, `Expected ${p.rows * p.cols}, got ${sol.area}`);
    }
  }
  for (const p of DISTRIBUTIVE_PRESETS) {
    ctx.bumpCase();
    const sol = solveDistributiveArea(p.rows, p.cols, p.splitCol);
    const steps = buildDistributiveDemoSteps(sol);
    checkStepsEquations(steps, `dist-${p.label}`, ctx);
    const leftArea = p.rows * sol.leftCols;
    const rightArea = p.rows * sol.rightCols;
    if (sol.leftArea !== leftArea || sol.rightArea !== rightArea || sol.totalArea !== leftArea + rightArea) {
      failOracle(ctx, `dist-${p.label}`, 'Distributive split mismatch.');
    }
    if (!hasStandaloneToken(steps[steps.length - 1].narration, String(sol.totalArea))) {
      failChain(ctx, `dist-${p.label}`, `Distributive narration missing ${sol.totalArea}`);
    }
    if (!getDistributiveFeedback(String(sol.totalArea), p.rows, p.cols, p.splitCol).ok) {
      failGuided(ctx, `dist-${p.label}`, 'Distributive feedback rejected valid total.');
    }
  }
  for (const p of G3_COMPOSITE_PRESETS) {
    ctx.bumpCase();
    const sol = solveCompositeLShape(p.outerRows, p.outerCols, p.cutRows, p.cutCols);
    const steps = buildCompositeDemoSteps(sol);
    checkStepsEquations(steps, `comp-${p.label}`, ctx);
    const expTotal = sol.boundingArea - sol.cutoutArea;
    if (sol.totalArea !== expTotal || !getCompositeFeedback(String(sol.totalArea), sol).ok) {
      failOracle(ctx, `comp-${p.label}`, 'Composite L-shape area mismatch.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['tiling', 'distributive', 'composite'] as const) {
        ctx.bumpCase();
        const s = generateG3Unit2SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G3 Unit 2 sprint answer.' });
        }
      }
    });
  }
}

function auditG3AddSub1000(ctx: AuditCtx): void {
  for (const r of G3_ROUND_PRESETS) {
    ctx.bumpCase();
    const res = roundWithin1000(r.value, r.nearest);
    const steps = buildRoundingDemoSteps(r.value, r.nearest);
    checkStepsEquations(steps, `round-${r.value}-${r.nearest}`, ctx);
    const oracleVal = Number(ratToCanonicalString(ratRoundAtPlace(ratFromInt(r.value), r.nearest)));
    if (res.rounded !== oracleVal) {
      failOracle(ctx, `round-${r.value}-${r.nearest}`, `Expected ${oracleVal}, got ${res.rounded}`);
    }
    if (!getG3RoundingFeedback(res, String(res.rounded)).ok) {
      failGuided(ctx, `round-${r.value}-${r.nearest}`, 'G3 rounding feedback rejected oracle value.');
    }
  }
  const addCases = [
    ...G3_ADD_PRESETS.map((p) => ({ a: p.a, b: p.b, id: p.tag })),
    { a: 901, b: 99, id: '901+99' },
    { a: 899, b: 101, id: '899+101' },
  ];
  for (const c of addCases) {
    ctx.bumpCase();
    const sol = solveAddWithin1000(c.a, c.b);
    checkStepsEquations(sol.steps, `add-${c.id}`, ctx);
    if (sol.sum !== c.a + c.b) {
      failOracle(ctx, `add-${c.id}`, `Expected ${c.a + c.b}, got ${sol.sum}`);
    }
    for (let i = 0; i < sol.steps.length; i += 1) {
      const st = sol.steps[i];
      if (!hasStandaloneToken(st.narration, String(st.expectedInput))) {
        failChain(ctx, `add-${c.id}`, `AddStep narration missing expectedInput ${st.expectedInput}: "${st.narration}"`, i);
      }
      if (st.carryOut > 0 && !hasStandaloneToken(st.narration, String(st.carryOut))) {
        failChain(ctx, `add-${c.id}`, `AddStep narration missing carryOut ${st.carryOut}: "${st.narration}"`, i);
      }
      if (!getAddStepFeedback(st, String(st.expectedInput)).ok) {
        failGuided(ctx, `add-${c.id}`, 'AddStep feedback rejected expectedInput.', i);
      }
    }
    if (!getAddSprintFeedback(sol, String(sol.sum)).ok) {
      failGuided(ctx, `add-${c.id}`, 'AddSprint feedback failed.');
    }
  }
  const subCases = [
    ...G3_SUB_PRESETS.map((p) => ({ a: p.a, b: p.b, id: p.tag })),
    { a: 500, b: 264, id: '500-264' },
    { a: 900, b: 10, id: '900-10' },
    { a: 505, b: 208, id: '505-208' },
    { a: 1000, b: 347, id: '1000-347' },
  ];
  for (const c of subCases) {
    ctx.bumpCase();
    const sol = solveSubtractWithin1000(c.a, c.b);
    checkStepsEquations(sol.steps, `sub-${c.id}`, ctx);
    if (sol.difference !== c.a - c.b) {
      failOracle(ctx, `sub-${c.id}`, `Expected ${c.a - c.b}, got ${sol.difference}`);
    }
    for (let i = 0; i < sol.steps.length; i += 1) {
      const st = sol.steps[i];
      if (!hasStandaloneToken(st.narration, String(st.expectedInput))) {
        failChain(ctx, `sub-${c.id}`, `SubStep narration missing expectedInput ${st.expectedInput}: "${st.narration}"`, i);
      }
      if (st.stepType === 'borrow' && st.donorPlace) {
        const donorAfter = st.topSnapshotAfter[st.donorPlace];
        if (donorAfter !== undefined && !hasStandaloneToken(st.narration, String(donorAfter))) {
          failChain(ctx, `sub-${c.id}`, `Borrow narration missing donorAfter ${donorAfter}: "${st.narration}"`, i);
        }
      }
      if (!getSubStepFeedback(st, String(st.expectedInput)).ok) {
        failGuided(ctx, `sub-${c.id}`, 'SubStep feedback rejected expectedInput.', i);
      }
    }
    if (!getSubSprintFeedback(sol, String(sol.difference)).ok) {
      failGuided(ctx, `sub-${c.id}`, 'SubSprint feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['rounding', 'addition', 'subtraction'] as const) {
        ctx.bumpCase();
        const s = generateG3Unit3SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G3 Unit 3 sprint answer.' });
        }
      }
    });
  }
}

function auditG3MultiplicationDivision(ctx: AuditCtx): void {
  for (const p of FACT_FAMILY_PRESETS) {
    ctx.bumpCase();
    const ff = buildFactFamily(p.factorA, p.factorB);
    const steps = buildFactFamilyDemoSteps(p.factorA, p.factorB);
    checkStepsEquations(steps, `ff-${p.label}`, ctx);
    if (ff.product !== p.factorA * p.factorB) {
      failOracle(ctx, `ff-${p.label}`, `Expected product ${p.factorA * p.factorB}, got ${ff.product}`);
    }
    if (
      !getMultiplicationDivisionFeedback({
        userInput: String(ff.product),
        expected: ff.product,
        product: ff.product,
        knownValue: p.factorA,
        mode: 'fact-family',
        isFindingProduct: true,
      }).ok
    ) {
      failGuided(ctx, `ff-${p.label}`, 'FactFamily feedback rejected valid product.');
    }
  }
  for (const p of SHARE_GROUP_PRESETS) {
    ctx.bumpCase();
    const div = buildDivisionInterpretation(p.product, p.divisor, p.kind, p.theme);
    const steps = buildShareGroupDemoSteps(p.product, p.divisor, p.kind, p.theme);
    checkStepsEquations(steps, `share-${p.label}`, ctx);
    if (div.quotient * div.divisor !== p.product) {
      failOracle(ctx, `share-${p.label}`, `Division ${p.product}/${p.divisor} mismatch`);
    }
  }
  for (const p of UNKNOWN_FACTOR_PRESETS) {
    ctx.bumpCase();
    const uf = buildUnknownFactorProblem(p.factorA, p.factorB, p.missing);
    const steps = buildUnknownFactorDemoSteps(p.factorA, p.factorB, p.missing);
    checkStepsEquations(steps, `uf-${p.label}`, ctx);
    if (uf.factorA * uf.factorB !== uf.product) {
      failOracle(ctx, `uf-${p.label}`, 'Unknown factor product mismatch.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['fact-family', 'share-group', 'unknown-factor'] as const) {
        ctx.bumpCase();
        const s = generateG3Unit4SprintProblem(tab);
        const mode = tab === 'share-group' ? (s.variant === 'equal-group' ? 'group' : 'share') : tab;
        if (
          !getMultiplicationDivisionFeedback({
            userInput: String(s.expected),
            expected: s.expected,
            product: s.product,
            knownValue: s.divisor,
            mode,
          }).ok
        ) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'G3 Unit 4 sprint failed.' });
        }
      }
    });
  }
}

function auditG3FractionsNumberLine(ctx: AuditCtx): void {
  for (const p of G3_FRAC_NL_PRESETS) {
    ctx.bumpCase();
    const model = buildNumberLineModel(p.num, p.den, p.maxWhole);
    const steps = buildG3NLSteps(p.num, p.den, p.maxWhole);
    checkStepsEquations(steps, `nl-${p.num}-${p.den}`, ctx);
    if (!ratEq(ratNormalize(BigInt(model.num), BigInt(model.den)), ratNormalize(BigInt(p.num), BigInt(p.den)))) {
      failOracle(ctx, `nl-${p.num}-${p.den}`, 'Model fraction mismatch.');
    }
    if (!checkNumberLineFractionAttempt(p.num, p.den, String(p.num), String(p.den)).ok) {
      failGuided(ctx, `nl-${p.num}-${p.den}`, 'NumberLine fraction attempt rejected valid fraction.');
    }
  }
  for (const p of G3_EQUIV_PRESETS) {
    ctx.bumpCase();
    const steps = buildG3EquivDemoSteps(p.numA, p.denA, p.numB, p.denB);
    checkStepsEquations(steps, `eq-${p.numA}/${p.denA}-to-${p.numB}/${p.denB}`, ctx);
    if (!checkEquivalenceAttempt(p.numA, p.denA, String(p.numB), String(p.denB)).ok) {
      failGuided(ctx, `eq-${p.numA}/${p.denA}`, 'Equivalence check rejected valid fraction.');
    }
  }
  for (const p of G3_FRAC_COMPARE_PRESETS) {
    ctx.bumpCase();
    const cmp = compareG3Fractions(p.a, p.b);
    const steps = buildG3CompareDemoSteps(p.a, p.b);
    checkStepsEquations(steps, `cmp-${p.a.num}/${p.a.den}-${p.b.num}/${p.b.den}`, ctx);
    const rCmp = ratCmp(
      ratNormalize(BigInt(p.a.num), BigInt(p.a.den)),
      ratNormalize(BigInt(p.b.num), BigInt(p.b.den))
    );
    const exp = rCmp < 0 ? '<' : rCmp > 0 ? '>' : '=';
    if (cmp.symbol !== exp || !checkG3CompareAttempt(p.a, p.b, exp).ok) {
      failOracle(ctx, `cmp-${p.a.num}/${p.a.den}`, `Expected ${exp}, got ${cmp.symbol}`);
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['number-line', 'equivalence', 'compare'] as const) {
        ctx.bumpCase();
        const s = generateG3Unit5SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G3 Unit 5 sprint prompt.' });
        }
      }
    });
  }
}

function auditG3MeasurementTime(ctx: AuditCtx): void {
  const timeCases = [
    ...G3_TIME_PRESETS.map((p) => ({ h: p.startHour, m: p.startMinute, e: p.elapsedMinutes, id: p.id })),
    { h: 11, m: 50, e: 25, id: 'wrap-12' },
    { h: 12, m: 40, e: 45, id: 'wrap-1240+45' },
    { h: 2, m: 14, e: 1, id: 'boundary-1min' },
  ];
  for (const tc of timeCases) {
    ctx.bumpCase();
    const sol = solveElapsedTime(tc.h, tc.m, tc.e);
    checkStepsEquations(sol.steps, `time-${tc.id}`, ctx);
    const startTotal = ((tc.h % 12) * 60 + tc.m) % 720;
    const endTotal = (startTotal + tc.e) % 720;
    const expH = Math.floor(endTotal / 60) === 0 ? 12 : Math.floor(endTotal / 60);
    const expM = endTotal % 60;
    if (sol.end.hour !== expH || sol.end.minute !== expM) {
      failOracle(ctx, `time-${tc.id}`, `Expected ${formatTime(expH, expM)}, got ${formatTime(sol.end.hour, sol.end.minute)}`);
    }
    const lastNarr = sol.steps[sol.steps.length - 1].narration;
    if (!lastNarr.includes(formatTime(expH, expM))) {
      failChain(ctx, `time-${tc.id}`, `Time final narration missing ${formatTime(expH, expM)}: "${lastNarr}"`);
    }
    const startClock = { hour: tc.h, minute: tc.m };
    const endClock = { hour: expH, minute: expM };
    if (
      !checkTimeAnswer(endClock, String(expH), String(expM).padStart(2, '0')).ok ||
      !checkElapsedMinutesAnswer(startClock, endClock, tc.e, String(tc.e)).ok
    ) {
      failGuided(ctx, `time-${tc.id}`, 'Time / elapsed minutes feedback failed.');
    }
  }
  for (const ds of G3_LINE_PLOT_DATASETS) {
    ctx.bumpCase();
    const analysis = analyzeLinePlot(ds.quarters);
    const demoSteps = buildRulerPlotDemoSteps(analysis.mostCommon, ds.title, analysis);
    checkStepsEquations(demoSteps, `plot-${ds.id}`, ctx);
    const rangeMixed = quarterInchesToMixed(analysis.rangeQuarters);
    if (!checkQuarterInchAnswer(analysis.rangeQuarters, String(rangeMixed.whole), String(rangeMixed.num), String(rangeMixed.den)).ok) {
      failGuided(ctx, `plot-${ds.id}`, 'Quarter inch answer rejected range.');
    }
    if (!hasStandaloneToken(demoSteps[2].narration, formatQuarterInches(analysis.rangeQuarters))) {
      failChain(ctx, `plot-${ds.id}`, `RulerPlot step 3 narration missing range ${formatQuarterInches(analysis.rangeQuarters)}`);
    }
  }
  for (const vm of VOLUME_MASS_PRESETS) {
    ctx.bumpCase();
    const steps = buildMeasureSteps(vm);
    checkStepsEquations(steps, `vm-${vm.id}`, ctx);
    const b = vm.valueB ?? 0;
    const exp =
      vm.op === 'read'
        ? vm.valueA
        : vm.op === 'add'
          ? vm.valueA + b
          : vm.op === 'sub'
            ? vm.valueA - b
            : vm.op === 'mul'
              ? vm.valueA * b
              : vm.valueA / b;
    if (exp !== vm.expected) {
      failOracle(ctx, `vm-${vm.id}`, `Preset expected ${vm.expected} != computed ${exp}`);
    }
    if (!hasStandaloneToken(steps[steps.length - 1].narration, String(exp))) {
      failChain(ctx, `vm-${vm.id}`, `Volume/Mass final narration missing ${exp}`);
    }
    if (!checkMeasureAnswer(exp, vm.unit, String(exp)).ok) {
      failGuided(ctx, `vm-${vm.id}`, 'Measure answer feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['time', 'ruler-plot', 'volume-mass'] as const) {
        ctx.bumpCase();
        const s = generateG3Unit6SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Missing G3 Unit 6 sprint prompt.' });
        }
      }
    });
  }
}

function auditG3ShapesPerimeter(ctx: AuditCtx): void {
  for (const q of G3_QUADRILATERALS) {
    ctx.bumpCase();
    const steps = buildClassifyDemoSteps(q.id);
    checkStepsEquations(steps, `quad-${q.id}`, ctx);
    if (!getQuadClassifyFeedback(q.id, q.memberships).ok) {
      failGuided(ctx, `quad-${q.id}`, 'QuadClassify rejected valid memberships.');
    }
    if (q.id === 'square' && !isQuadInCategory(q.id, 'rectangle')) {
      failOracle(ctx, `quad-${q.id}`, 'Square must be a rectangle.');
    }
  }
  for (const p of PERIMETER_PRESETS) {
    ctx.bumpCase();
    const per = computePerimeter(p.sides);
    const steps = buildPerimeterDemoSteps(p.kind, p.sides, p.missingIndex);
    checkStepsEquations(steps, `perim-${p.id}`, ctx);
    const oracleSum = p.sides.reduce((a, b) => a + b, 0);
    if (per.perimeter !== oracleSum || !getPerimeterFeedback(p.sides, oracleSum, p.kind).ok) {
      failOracle(ctx, `perim-${p.id}`, `Expected perimeter ${oracleSum}, got ${per.perimeter}`);
    }
    const missing = findMissingSide(per.perimeter, p.sides.slice(0, -1));
    if (missing.missingSide !== p.sides[p.sides.length - 1] || !getMissingSideFeedback(per.perimeter, p.sides.slice(0, -1), missing.missingSide).ok) {
      failOracle(ctx, `perim-miss-${p.id}`, 'Missing side mismatch.');
    }
  }
  for (const r of RECT_COMPARE_PRESETS) {
    ctx.bumpCase();
    const cmp = compareRectPair(r.rowsA, r.colsA, r.rowsB, r.colsB);
    const steps = buildAreaPerimDemoSteps(r.rowsA, r.colsA, r.rowsB, r.colsB);
    checkStepsEquations(steps, `rectcmp-${r.id}`, ctx);
    const mA = computeRectMetrics(r.rowsA, r.colsA);
    const mB = computeRectMetrics(r.rowsB, r.colsB);
    if (mA.area !== r.rowsA * r.colsA || mA.perimeter !== 2 * (r.rowsA + r.colsA)) {
      failOracle(ctx, `rectcmp-${r.id}`, 'Rect metrics mismatch.');
    }
    if (cmp.sameArea && mA.area !== mB.area) {
      failOracle(ctx, `rectcmp-${r.id}`, 'sameArea flag mismatch.');
    }
    if (!getSameAreaPerimFeedback({ targetMetric: 'perimeter', rows: r.rowsA, cols: r.colsA, guess: mA.perimeter }).ok) {
      failGuided(ctx, `rectcmp-${r.id}`, 'SameAreaPerim feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['classify', 'perimeter', 'area-perim'] as const) {
        ctx.bumpCase();
        const s = generateG3Unit7SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.key}`, category: 'sprint-generator-error', message: 'Empty G3 Unit 7 sprint prompt.' });
        }
      }
    });
  }
}

// ============================================================================
// Grade 4 Auditors (7 Studios)
// ============================================================================

function auditG4FactorsMultiples(ctx: AuditCtx): void {
  for (const n of [...FACTOR_PRESETS, ...PRIME_PRESETS]) {
    ctx.bumpCase();
    const pairs = getFactorPairs(n);
    const oraclePairs = getFactorPairsOracle(n);
    if (pairs.length !== oraclePairs.length || JSON.stringify(getFactors(n)) !== JSON.stringify(getFactorsOracle(n))) {
      failOracle(ctx, `factors-${n}`, 'Factor pairs mismatch vs BigRational oracle.');
    }
    const primeClass = classifyPrimeComposite(n);
    const expPrime = n <= 1 ? 'neither' : isPrimeOracle(n) ? 'prime' : 'composite';
    if (primeClass !== expPrime) {
      failOracle(ctx, `prime-${n}`, `Expected ${expPrime}, got ${primeClass}`);
    }
    const steps = buildFactorsDemoSteps(n);
    checkStepsEquations(steps, `factors-${n}`, ctx);
    if (!getFactorCheckFeedback(n, 1).ok || (n >= 2 && !getPrimeClassificationFeedback(n, primeClass === 'prime' ? 'prime' : 'composite').ok)) {
      failGuided(ctx, `factors-${n}`, 'Factor/prime feedback rejected valid value.');
    }
  }
  for (const [a, b] of MULTIPLE_PAIR_PRESETS) {
    ctx.bumpCase();
    const lcmVal = getLcm(a, b);
    const oracleLcm = lcmOracle(a, b);
    if (lcmVal !== oracleLcm) {
      failOracle(ctx, `mult-${a}-${b}`, `Expected LCM ${oracleLcm}, got ${lcmVal}`);
    }
    const common = getCommonMultiples(a, b, 100);
    if (lcmVal <= 100 && common[0] !== lcmVal) {
      failOracle(ctx, `mult-${a}-${b}`, `First common multiple ${common[0]} != LCM ${lcmVal}`);
    }
    const steps = buildMultiplesDemoSteps(a, b);
    checkStepsEquations(steps, `mult-${a}-${b}`, ctx);
    if (!getMultipleCheckFeedback(a, a * 3).ok) {
      failGuided(ctx, `mult-${a}-${b}`, 'Multiple check rejected valid multiple.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['factors', 'prime', 'multiples'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit1SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.id}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 1 sprint prompt.' });
        }
      }
    });
  }
}

function auditG4FractionEquivalence(ctx: AuditCtx): void {
  for (const p of G4_EQUIV_PRESETS) {
    ctx.bumpCase();
    const eq = buildEquivalentFraction(p.n, p.d, p.k);
    const steps = buildG4EquivDemoSteps(p.n, p.d, p.k);
    checkStepsEquations(steps, `eq-${p.n}/${p.d}x${p.k}`, ctx);
    if (!ratEq(ratNormalize(BigInt(eq.scaled.num), BigInt(eq.scaled.den)), ratNormalize(BigInt(p.n), BigInt(p.d)))) {
      failOracle(ctx, `eq-${p.n}/${p.d}`, 'Equivalent fraction not equal.');
    }
    if (!checkEquivalentGuess(p.n, p.d, eq.scaled.num, eq.scaled.den).ok) {
      failGuided(ctx, `eq-${p.n}/${p.d}`, 'Equivalent guess rejected valid fraction.');
    }
  }
  for (const p of BENCHMARK_PRESETS) {
    ctx.bumpCase();
    const steps = buildBenchmarkDemoSteps(p.n, p.d);
    checkStepsEquations(steps, `bench-${p.n}/${p.d}`, ctx);
    const cmp = ratCmp(ratNormalize(BigInt(p.n), BigInt(p.d)), { num: 1n, den: 2n });
    const sym = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
    if (!getBenchmarkCompareFeedback(p.n, p.d, sym).ok) {
      failGuided(ctx, `bench-${p.n}/${p.d}`, 'BenchmarkCompare rejected oracle symbol.');
    }
  }
  for (const p of G4_COMPARE_PRESETS) {
    ctx.bumpCase();
    const a = { num: p.n1, den: p.d1 };
    const b = { num: p.n2, den: p.d2 };
    const cmp = compareTwoFractions(a, b);
    const steps = buildG4CompareDemoSteps(a, b);
    checkStepsEquations(steps, `cmp-${p.n1}/${p.d1}-${p.n2}/${p.d2}`, ctx);
    const rCmp = ratCmp(ratNormalize(BigInt(p.n1), BigInt(p.d1)), ratNormalize(BigInt(p.n2), BigInt(p.d2)));
    const exp = rCmp < 0 ? '<' : rCmp > 0 ? '>' : '=';
    if (cmp.symbol !== exp || !getFractionCompareFeedback(a, b, exp).ok) {
      failOracle(ctx, `cmp-${p.n1}/${p.d1}`, `Expected ${exp}, got ${cmp.symbol}`);
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['equivalent', 'benchmarks', 'compare'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit2SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.id}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 2 sprint prompt.' });
        }
      }
    });
  }
}

function auditG4FractionOperations(ctx: AuditCtx): void {
  for (const p of G4_FRAC_ADD_SUB_PRESETS) {
    ctx.bumpCase();
    const sol = solveG4FracAddSub(p.op, p.aNum, p.bNum, p.den);
    checkStepsEquations(sol.steps, `addsub-${p.op}-${p.aNum}-${p.bNum}/${p.den}`, ctx);
    const expNum = p.op === 'add' ? p.aNum + p.bNum : p.aNum - p.bNum;
    const expRat = ratNormalize(BigInt(expNum), BigInt(p.den));
    const gotRat = ratNormalize(BigInt(sol.improperResult.num), BigInt(sol.improperResult.den));
    if (!ratEq(expRat, gotRat)) {
      failOracle(ctx, `addsub-${p.op}`, 'G4 add/sub rational mismatch.');
    }
    if (
      !checkFractionOpsAttempt(
        { tab: 'add-sub', op: p.op, w1: 0, n1: p.aNum, d: p.den, w2: 0, n2: p.bNum, expected: sol.improperResult },
        { numStr: String(sol.improperResult.num), denStr: String(sol.improperResult.den) }
      ).ok
    ) {
      failGuided(ctx, `addsub-${p.op}`, 'FractionOps rejected improper equivalent answer.');
    }
  }
  const mixedCases = [
    ...G4_MIXED_PRESETS,
    { id: '3-1_3/4', label: '3 - 1 3/4', tag: 'Borrow', op: 'sub' as const, a: { whole: 3, num: 0, den: 4 }, b: { whole: 1, num: 3, den: 4 } },
  ];
  for (const p of mixedCases) {
    ctx.bumpCase();
    const sol = solveG4FracMixed(p.op, p.a, p.b);
    checkStepsEquations(sol.steps, `mixed-${p.label}`, ctx);
    const aRat = ratNormalize(BigInt(p.a.whole * p.a.den + p.a.num), BigInt(p.a.den));
    const bRat = ratNormalize(BigInt(p.b.whole * p.b.den + p.b.num), BigInt(p.b.den));
    const expRat = p.op === 'add' ? ratAdd(aRat, bRat) : ratSub(aRat, bRat);
    const gotRat = ratNormalize(BigInt(sol.improperResult.num), BigInt(sol.improperResult.den));
    if (!ratEq(expRat, gotRat)) {
      failOracle(ctx, `mixed-${p.label}`, `Expected ${ratToCanonicalString(expRat)}, got ${ratToCanonicalString(gotRat)}`);
    }
    if (
      !checkFractionOpsAttempt(
        { tab: 'mixed', op: p.op, w1: p.a.whole, n1: p.a.num, d: p.a.den, w2: p.b.whole, n2: p.b.num, expected: sol.improperResult },
        { wholeStr: String(sol.resultLike.whole), numStr: String(sol.resultLike.num), denStr: String(sol.resultLike.den) }
      ).ok
    ) {
      failGuided(ctx, `mixed-${p.label}`, 'FractionOps rejected mixed result.');
    }
  }
  for (const p of G4_WHOLE_TIMES_PRESETS) {
    ctx.bumpCase();
    const sol = solveG4FracWholeTimes(p.k, p.num, p.den);
    checkStepsEquations(sol.steps, `wt-${p.k}x${p.num}/${p.den}`, ctx);
    const expRat = ratNormalize(BigInt(p.k * p.num), BigInt(p.den));
    const gotRat = ratNormalize(BigInt(sol.improperResult.num), BigInt(sol.improperResult.den));
    if (!ratEq(expRat, gotRat)) {
      failOracle(ctx, `wt-${p.k}x${p.num}/${p.den}`, 'Whole times fraction mismatch.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['add-sub', 'mixed', 'whole-times'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit3SprintProblem(tab);
        if (!s.formattedAnswer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.id}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 3 sprint answer.' });
        }
      }
    });
  }
}

function auditG4PlaceValueDecimals(ctx: AuditCtx): void {
  for (const n of WHOLE_PRESETS) {
    ctx.bumpCase();
    const d = decomposeWhole(n);
    const steps = buildPlaceValueDemoSteps(n);
    checkStepsEquations(steps, `pv-${n}`, ctx);
    const shiftMul = shiftWholeByTen(n, 'mul10');
    if (shiftMul.valid && shiftMul.result !== n * 10) {
      failOracle(ctx, `shift-${n}`, `mul10 expected ${n * 10}, got ${shiftMul.result}`);
    }
    if (!getWholePlaceValueFeedback(d.digitValues.hth, String(d.digitValues.hth)).ok) {
      failGuided(ctx, `pv-${n}`, 'WholePlaceValue feedback failed.');
    }
    if (n >= 1000) {
      const cmp = compareWholeNumbers(n, n - 10);
      if (cmp.relation !== '>') failOracle(ctx, `cmp-${n}`, 'Whole compare failed.');
    }
  }
  for (const rp of G4_ROUND_PRESETS) {
    ctx.bumpCase();
    const res = roundWholeNumber(rp.value, rp.roundTo);
    const steps = buildRoundWholeDemoSteps(rp.value, rp.roundTo);
    checkStepsEquations(steps, `round-${rp.value}-${rp.roundTo}`, ctx);
    const exp = Number(ratToCanonicalString(ratRoundAtPlace(ratFromInt(rp.value), rp.roundTo)));
    if (res.rounded !== exp) {
      failOracle(ctx, `round-${rp.value}`, `Expected ${exp}, got ${res.rounded}`);
    }
    if (!getWholeRoundingFeedback(res, String(res.rounded)).ok) {
      failGuided(ctx, `round-${rp.value}`, 'Whole rounding feedback failed.');
    }
  }
  for (const [a, b] of DECIMAL_PAIR_PRESETS) {
    ctx.bumpCase();
    const cmp = compareHundredthsDecimals(a, b);
    const ra = ratFromDecimalStr(a)!;
    const rb = ratFromDecimalStr(b)!;
    const exp = ratCmp(ra, rb) < 0 ? '<' : ratCmp(ra, rb) > 0 ? '>' : '=';
    if (cmp.relation !== exp || !getHundredthsCompareFeedback(cmp, exp).ok) {
      failOracle(ctx, `deccmp-${a}-${b}`, `Expected ${exp}, got ${cmp.relation}`);
    }
  }
  for (const [tNum, hNum] of [
    [3, 45],
    [7, 8],
    [9, 15],
  ] as const) {
    ctx.bumpCase();
    const sum = addTenthsAndHundredths(tNum, hNum);
    const steps = buildDecimalsDemoSteps(tNum, hNum);
    checkStepsEquations(steps, `th-${tNum}-${hNum}`, ctx);
    const expScaled = tNum * 10 + hNum;
    if (sum.totalHundredths !== expScaled) {
      failOracle(ctx, `th-${tNum}-${hNum}`, `Expected ${expScaled}/100, got ${sum.totalHundredths}/100`);
    }
    if (!getTenthsHundredthsAddFeedback(tNum, hNum, String(sum.totalHundredths), '100').ok) {
      failGuided(ctx, `th-${tNum}-${hNum}`, 'TenthsHundredths add feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['place-value', 'round-whole', 'decimals'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit4SprintProblem(tab);
        if (!s.answer) {
          ctx.fail({ caseId: `sprint-${seed}-${s.id}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 4 sprint answer.' });
        }
      }
    });
  }
}

function auditG4ComparisonMeasurement(ctx: AuditCtx): void {
  for (const p of COMPARISON_PRESETS) {
    ctx.bumpCase();
    const steps = buildComparisonDemoSteps(p.base, p.times);
    checkStepsEquations(steps, `cmp-${p.base}x${p.times}`, ctx);
    if (!hasStandaloneToken(steps[steps.length - 1].narration, String(p.base * p.times))) {
      failChain(ctx, `cmp-${p.base}x${p.times}`, `Comparison narration missing ${p.base * p.times}`);
    }
    if (!checkMultiplicativeComparisonGuess(p.base, p.times, 'total', p.base * p.times).ok) {
      failGuided(ctx, `cmp-${p.base}x${p.times}`, 'Multiplicative comparison feedback failed.');
    }
  }
  for (const conv of UNIT_CONVERSIONS) {
    ctx.bumpCase();
    const res = convertUnitsExact(conv.id, 3, 0);
    const oracleFactor = UNIT_CONVERSION_FACTORS_ORACLE[conv.id];
    if (oracleFactor !== undefined && res.total !== 3 * oracleFactor) {
      failOracle(ctx, `conv-${conv.id}`, `Expected ${3 * oracleFactor}, got ${res.total}`);
    }
    const steps = buildConversionDemoSteps(conv.id, 3, 0);
    checkStepsEquations(steps, `conv-${conv.id}`, ctx);
    if (!checkConversionGuess(conv.id, 3, 0, res.total).ok) {
      failGuided(ctx, `conv-${conv.id}`, 'Conversion guess feedback failed.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['times-as-many', 'metric', 'customary'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit5SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.id}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 5 sprint prompt.' });
        }
      }
    });
  }
}

function auditG4MultiDigitOps(ctx: AuditCtx): void {
  const m1Cases = [
    ...MULT_1D_PRESETS.map((p) => ({ a: p.a, b: p.b, id: `1d-${p.a}x${p.b}` })),
    { a: 4008, b: 7, id: '1d-4008x7' },
  ];
  for (const c of m1Cases) {
    ctx.bumpCase();
    const sol = solveMultiply1d(c.a, c.b);
    const demoSteps = buildMultiplyDemoSteps(sol);
    checkStepsEquations(demoSteps, c.id, ctx);
    const algo = buildG4MultiplyAlgoSteps(sol);
    checkStepsEquations(algo.steps, `${c.id}-algo`, ctx);
    if (sol.product !== c.a * c.b) {
      failOracle(ctx, c.id, `Expected ${c.a * c.b}, got ${sol.product}`);
    }
    const sumCells = sol.cells.reduce((acc, cell) => acc + cell.product, 0);
    if (sumCells !== sol.product) {
      failChain(ctx, c.id, `Area cells sum ${sumCells} != ${sol.product}`);
    }
    algo.steps.forEach((st, idx) => {
      if (!st.narration.includes(String(st.expectedInput))) {
        failChain(ctx, `${c.id}-algo`, `Multiply algo step missing digit ${st.expectedInput}`, idx);
      }
      if (st.carryOut > 0 && !hasStandaloneToken(st.narration, String(st.carryOut))) {
        failChain(ctx, `${c.id}-algo`, `Multiply algo step missing carryOut ${st.carryOut}: "${st.narration}"`, idx);
      }
      if (st.spillDigit !== null && !hasStandaloneToken(st.narration, String(st.spillDigit))) {
        failChain(ctx, `${c.id}-algo`, `Multiply algo step missing spillDigit ${st.spillDigit}: "${st.narration}"`, idx);
      }
      const fb = getG4MultiplyStepFeedback(st, st.expectedInput);
      if (!fb) failGuided(ctx, `${c.id}-algo`, 'Empty feedback on valid digit', idx);
    });
    if (!getG4MultiplyDiagnosticFeedback(sol.product, sol.product)) {
      failGuided(ctx, c.id, 'Missing multiply feedback.');
    }
  }
  const m2Cases = [
    ...MULT_2D_PRESETS.map((p) => ({ a: p.a, b: p.b, id: `2d-${p.a}x${p.b}` })),
    { a: 40, b: 50, id: '2d-40x50' },
  ];
  for (const c of m2Cases) {
    ctx.bumpCase();
    const sol = solveMultiply2d(c.a, c.b);
    const demoSteps = buildMultiplyDemoSteps(sol);
    checkStepsEquations(demoSteps, c.id, ctx);
    const algo = buildG4MultiplyAlgoSteps(sol);
    checkStepsEquations(algo.steps, `${c.id}-algo`, ctx);
    if (sol.product !== c.a * c.b) {
      failOracle(ctx, c.id, `Expected ${c.a * c.b}, got ${sol.product}`);
    }
    if (sol.cells.reduce((acc, p) => acc + p.product, 0) !== sol.product) {
      failChain(ctx, c.id, '2D partial products do not sum to product.');
    }
  }
  const d1Cases = [
    ...DIV_1D_PRESETS.map((p) => ({ div: p.dividend, d: p.divisor, id: `div-${p.dividend}/${p.divisor}` })),
    { div: 1624, d: 8, id: 'div-1624/8-zero-q' },
    { div: 2045, d: 5, id: 'div-2045/5' },
  ];
  for (const c of d1Cases) {
    ctx.bumpCase();
    const sol = solveDivide1d(c.div, c.d);
    checkStepsEquations(sol.steps, c.id, ctx);
    const expQ = Math.floor(c.div / c.d);
    const expR = c.div % c.d;
    if (sol.quotient !== expQ || sol.remainder !== expR) {
      failOracle(ctx, c.id, `Expected ${expQ} R ${expR}, got ${sol.quotient} R ${sol.remainder}`);
    }
    sol.steps.forEach((st, idx) => {
      if (!st.narration.includes(String(st.expectedValue))) {
        failChain(ctx, c.id, `Div step missing expected ${st.expectedValue}: "${st.narration}"`, idx);
      }
      if (!getDivisionStepFeedback(st, st.expectedValue)) {
        failGuided(ctx, c.id, 'Empty div step feedback', idx);
      }
    });
    if (!getDivisionSprintFeedback(sol, expQ, expR).ok) {
      failGuided(ctx, c.id, 'Div sprint feedback rejected valid answer.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['multiply-1d', 'multiply-2d', 'divide-1d'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit6SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.kind}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 6 sprint prompt.' });
        }
      }
    });
  }
}

function auditG4AnglesShapes(ctx: AuditCtx): void {
  for (const deg of PROTRACTOR_PRESETS) {
    ctx.bumpCase();
    const cls = classifyAngle(deg);
    const expCls = classifyAngleOracle(deg);
    if (cls.toLowerCase() !== expCls.toLowerCase()) {
      failOracle(ctx, `angle-${deg}`, `Expected ${expCls}, got ${cls}`);
    }
    const turn = circleTurnFraction(deg);
    if (!ratEq(ratNormalize(BigInt(turn.num), BigInt(turn.den)), ratNormalize(BigInt(deg), 360n))) {
      failOracle(ctx, `turn-${deg}`, 'Circle turn fraction mismatch.');
    }
    const steps = buildProtractorDemoSteps(deg);
    checkStepsEquations(steps, `angle-${deg}`, ctx);
    if (!getAngleMeasureFeedback(deg, deg).ok) {
      failGuided(ctx, `angle-${deg}`, 'AngleMeasure feedback rejected exact angle.');
    }
  }
  for (const p of ANGLE_SUM_PRESETS) {
    for (const unknown of ['total', 'partA', 'partB'] as const) {
      ctx.bumpCase();
      const sol = solveAngleSum({ partA: p.partA, partB: p.partB, unknown, context: p.context });
      const steps = buildAngleSumDemoSteps({ partA: p.partA, partB: p.partB, unknown, context: p.context });
      checkStepsEquations(steps, `sum-${p.partA}+${p.partB}-${unknown}`, ctx);
      const known = unknown === 'partA' ? sol.partB : sol.partA;
      if (!getAngleSumFeedback({ total: sol.total, known, expected: sol.missingValue, guess: sol.missingValue, unknown }).ok) {
        failGuided(ctx, `sum-${p.partA}+${p.partB}`, 'AngleSum feedback rejected missingValue.');
      }
    }
  }
  for (const sh of G4_SHAPES) {
    ctx.bumpCase();
    const steps = buildShapesDemoSteps(sh.id);
    checkStepsEquations(steps, `shape-${sh.id}`, ctx);
    const symCount = sh.foldLines.filter((f) => f.isSymmetry).length;
    if (!getShapeSymmetryFeedback(sh.id, symCount).ok) {
      failGuided(ctx, `shape-${sh.id}`, 'ShapeSymmetry feedback rejected valid line count.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const tab of ['protractor', 'angle-sums', 'shapes-symmetry'] as const) {
        ctx.bumpCase();
        const s = generateG4Unit7SprintProblem(tab);
        if (!s.prompt) {
          ctx.fail({ caseId: `sprint-${seed}-${s.id}`, category: 'sprint-generator-error', message: 'Empty G4 Unit 7 sprint prompt.' });
        }
      }
    });
  }
}

// ============================================================================
// Grade 5 Auditors (12 Studios)
// ============================================================================

function auditG5Volume(ctx: AuditCtx): void {
  const prisms = [
    ...PRISM_PRESETS.map((p) => ({ dims: p.dims, id: p.label })),
    { dims: { l: 4, w: 3, h: 1 }, id: 'boundary-1-layer' },
    { dims: { l: 5, w: 4, h: 3 }, id: 'boundary-60' },
  ];
  for (const p of prisms) {
    ctx.bumpCase();
    const sol = solveSinglePrism(p.dims);
    const steps = buildPrismSteps(sol);
    checkStepsEquations(steps, `prism-${p.id}`, ctx);
    const expBase = p.dims.l * p.dims.w;
    const expVol = expBase * p.dims.h;
    if (sol.baseArea !== expBase || sol.volume !== expVol) {
      failOracle(ctx, `prism-${p.id}`, `Expected Base=${expBase}, Vol=${expVol}; got Base=${sol.baseArea}, Vol=${sol.volume}`);
    }
    if (p.dims.h === 1 && /\b1 layers\b/i.test(steps.map((s) => s.narration).join(' '))) {
      failChain(ctx, `prism-${p.id}`, 'Pluralization bug: "1 layers"');
    }
    if (!getVolumeDiagnosticFeedback(p.dims, expVol)) {
      failGuided(ctx, `prism-${p.id}`, 'Empty volume feedback.');
    }
  }
  for (const cp of COMPOSITE_PRESETS) {
    ctx.bumpCase();
    const sol = solveCompositePrism(cp);
    const steps = buildCompositeSteps(sol);
    checkStepsEquations(steps, `comp-${cp.id}`, ctx);
    if (sol.totalVolume !== sol.volA + sol.volB) {
      failOracle(ctx, `comp-${cp.id}`, `Composite volume ${sol.totalVolume} != ${sol.volA} + ${sol.volB}`);
    }
    if (!getCompositeDiagnosticFeedback(sol, sol.totalVolume)) {
      failGuided(ctx, `comp-${cp.id}`, 'Empty composite feedback.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const d = generateRandomPrism();
      const sol = solveSinglePrism(d);
      if (sol.volume !== d.l * d.w * d.h) {
        ctx.fail({ caseId: `sprint-${seed}-prism`, category: 'sprint-generator-error', message: 'Prism generator mismatch.' });
      }
      ctx.bumpCase();
      const cp = generateRandomComposite();
      const csol = solveCompositePrism(cp);
      if (csol.totalVolume !== csol.volA + csol.volB) {
        ctx.fail({ caseId: `sprint-${seed}-comp`, category: 'sprint-generator-error', message: 'Composite generator mismatch.' });
      }
    });
  }
}

function auditG5WholeMultiply(ctx: AuditCtx): void {
  const cases = [
    ...WHOLE_MULT_PRESETS.map((p) => ({ a: p.a, b: p.b, id: `${p.a}x${p.b}` })),
    { a: 408, b: 35, id: '408x35-zero-tens' },
    { a: 999, b: 99, id: '999x99-max' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const v = validateWholeMultiply(c.a, c.b);
    if (!v.valid) {
      failOracle(ctx, c.id, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveWholeMultiply(c.a, c.b);
    const algo = buildWholeMultiplyAlgoSteps(sol);
    checkStepsEquations(algo.steps, c.id, ctx);
    const expProd = c.a * c.b;
    const expOnes = c.a * (c.b % 10);
    const expTens = c.a * Math.floor(c.b / 10) * 10;
    if (sol.product !== expProd || sol.onesRowProduct !== expOnes || sol.tensRowProduct !== expTens) {
      failOracle(ctx, c.id, `Expected prod=${expProd}, ones=${expOnes}, tens=${expTens}`);
    }
    const areaSum = sol.cells.reduce((acc, cell) => acc + cell.product, 0);
    if (areaSum !== expProd || expOnes + expTens !== expProd) {
      failChain(ctx, c.id, `Area cells (${areaSum}) or partial rows (${expOnes}+${expTens}) != ${expProd}`);
    }
    algo.steps.forEach((st, idx) => {
      if (!st.narration.includes(String(st.expectedInput))) {
        failChain(ctx, c.id, `Algo step missing digit ${st.expectedInput}: "${st.narration}"`, idx);
      }
      if (st.carryOut > 0 && !hasStandaloneToken(st.narration, String(st.carryOut))) {
        failChain(ctx, c.id, `Algo step missing carryOut ${st.carryOut}: "${st.narration}"`, idx);
      }
      if (st.spillDigit !== null && !hasStandaloneToken(st.narration, String(st.spillDigit))) {
        failChain(ctx, c.id, `Algo step missing spillDigit ${st.spillDigit}: "${st.narration}"`, idx);
      }
      if (!getWholeMultiplyStepFeedback(st, st.expectedInput)) {
        failGuided(ctx, c.id, 'Empty step feedback', idx);
      }
    });
    if (!getWholeMultiplyFeedback(expProd, expProd)) {
      failGuided(ctx, c.id, 'Empty sprint feedback.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const mode of ['2x2', '3x2'] as const) {
        ctx.bumpCase();
        const p = generateRandomWholeMultiply(mode);
        const sol = solveWholeMultiply(p.a, p.b);
        if (sol.product !== p.a * p.b) {
          ctx.fail({ caseId: `sprint-${seed}-${mode}`, category: 'sprint-generator-error', message: 'WholeMultiply generator mismatch.' });
        }
      }
    });
  }
}

function auditG5BoxDivision(ctx: AuditCtx): void {
  const cases = [
    ...DIVISION_PRESETS.map((p) => ({ div: p.dividend, d: p.divisor, id: `${p.dividend}/${p.divisor}` })),
    { div: 2070, d: 23, id: '2070/23-zero-in-quotient' },
    { div: 857, d: 32, id: '857/32-irreducible' },
    { div: 3264, d: 32, id: '3264/32-zero-quotient-exact' },
    { div: 100, d: 12, id: '100/12-reducible-rem' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const v = validateDivisionProblem(c.div, c.d);
    if (!v.valid) {
      failOracle(ctx, c.id, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveBoxDivision(c.div, c.d);
    checkStepsEquations(sol.steps, c.id, ctx);
    const expQ = Math.floor(c.div / c.d);
    const expR = c.div % c.d;
    if (sol.quotient !== expQ || sol.remainder !== expR) {
      failOracle(ctx, c.id, `Expected ${expQ} R ${expR}, got ${sol.quotient} R ${sol.remainder}`);
    }
    if (expR > 0) {
      const g = Number(gcdOracle(expR, c.d));
      if (sol.fractionNumerator !== expR || sol.fractionDenominator !== c.d) {
        failOracle(ctx, c.id, `Fractional remainder numerator/denominator mismatch.`);
      }
      if (g > 1) {
        if (!sol.simplifiedFraction || sol.simplifiedFraction.num !== expR / g || sol.simplifiedFraction.den !== c.d / g) {
          failOracle(ctx, c.id, `Fractional remainder simplification mismatch.`);
        }
      } else if (sol.simplifiedFraction !== null) {
        failOracle(ctx, c.id, `Expected null simplifiedFraction for irreducible remainder.`);
      }
    }
    sol.steps.forEach((st, idx) => {
      if (!hasStandaloneToken(st.narration, String(st.expectedValue))) {
        failChain(ctx, c.id, `Box division step missing expected ${st.expectedValue}: "${st.narration}"`, idx);
      }
      if (st.phase === 'bringUp' && st.nextWorkingValue !== undefined && !hasStandaloneToken(st.narration, String(st.nextWorkingValue))) {
        failChain(ctx, c.id, `Box division bringUp missing nextWorkingValue ${st.nextWorkingValue}: "${st.narration}"`, idx);
      }
      if (!getDivisionDiagnosticFeedback(st, st.expectedValue)) {
        failGuided(ctx, c.id, 'Empty division feedback', idx);
      }
    });
    if (expR > 0 && sol.simplifiedFraction) {
      const fFb = getFractionRemainderFeedback(sol, sol.simplifiedFraction.num, sol.simplifiedFraction.den);
      if (!fFb) failGuided(ctx, c.id, 'Empty fraction remainder feedback.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const rem of ['remainders', 'exact'] as const) {
        ctx.bumpCase();
        const p = generateRandomDivisionProblem({ digits: 'mixed', remainderMode: rem });
        const sol = solveBoxDivision(p.dividend, p.divisor);
        if (rem === 'exact' && sol.remainder !== 0) {
          ctx.fail({ caseId: `sprint-${seed}-exact`, category: 'sprint-generator-error', message: 'Exact-only generated a remainder.' });
        }
        if (sol.quotient * p.divisor + sol.remainder !== p.dividend) {
          ctx.fail({ caseId: `sprint-${seed}-${rem}`, category: 'sprint-generator-error', message: 'Quotient check invariant failed.' });
        }
      }
    });
  }
}

function auditG5DecimalsPlaceValue(ctx: AuditCtx): void {
  for (const slide of DECIMAL_DEMO_PRESETS) {
    ctx.bumpCase();
    checkStepsEquations(slide.steps, `demo-${slide.id}`, ctx);
    if (slide.topic === 'round') {
      const last = slide.steps[slide.steps.length - 1];
      const res = roundDecimal(last.roundVal!, last.roundTarget!);
      if (!hasStandaloneToken(last.narration, res.roundedStr)) {
        failChain(ctx, `demo-${slide.id}`, `Preset round narration missing "${res.roundedStr}": "${last.narration}"`);
      }
    }
  }
  for (const [val, exp] of [
    ['0.47', 1],
    ['0.06', 3],
    ['540', -3],
    ['4.8', -2],
  ] as const) {
    ctx.bumpCase();
    const built = buildDecimalShiftDemoSlide(val, exp);
    if (!built.ok) {
      failOracle(ctx, `custom-shift-${val}-${exp}`, built.error);
      continue;
    }
    checkStepsEquations(built.slide.steps, `custom-shift-${val}-${exp}`, ctx);
    const shifted = shiftDecimalPowerOf10(val, exp);
    const oracleRat =
      exp >= 0
        ? ratMul(ratFromDecimalStr(val)!, ratFromInt(10 ** exp))
        : ratDiv(ratFromDecimalStr(val)!, ratFromInt(10 ** -exp));
    if (!ratEq(ratFromDecimalStr(shifted.result)!, oracleRat)) {
      failOracle(ctx, `shift-${val}-${exp}`, `Expected ${ratToCanonicalString(oracleRat)}, got ${shifted.result}`);
    }
    if (!hasStandaloneToken(built.slide.steps[built.slide.steps.length - 1].narration, shifted.result)) {
      failChain(ctx, `custom-shift-${val}-${exp}`, `Custom shift narration missing ${shifted.result}`);
    }
  }
  for (const [a, b] of [
    ['3.4', '3.38'],
    ['0.4', '0.400'],
    ['2.505', '2.55'],
  ] as const) {
    ctx.bumpCase();
    const built = buildDecimalCompareDemoSlide(a, b);
    if (!built.ok) {
      failOracle(ctx, `custom-cmp-${a}-${b}`, built.error);
      continue;
    }
    checkStepsEquations(built.slide.steps, `custom-cmp-${a}-${b}`, ctx);
    const cmp = compareDecimals(a, b);
    const oracleCmp = ratCmp(ratFromDecimalStr(a)!, ratFromDecimalStr(b)!);
    const expSym = oracleCmp < 0 ? '<' : oracleCmp > 0 ? '>' : '=';
    if (cmp.relation !== expSym || !getDecimalCompareFeedback(cmp, expSym)) {
      failOracle(ctx, `cmp-${a}-${b}`, `Expected ${expSym}, got ${cmp.relation}`);
    }
  }
  for (const [val, target] of [
    ['4.672', 'tenths'],
    ['2.96', 'tenths'],
    ['5.996', 'hundredths'],
    ['9.5', 'ones'],
  ] as const) {
    ctx.bumpCase();
    const built = buildDecimalRoundDemoSlide(val, target);
    if (!built.ok) {
      failOracle(ctx, `custom-round-${val}-${target}`, built.error);
      continue;
    }
    checkStepsEquations(built.slide.steps, `custom-round-${val}-${target}`, ctx);
    const res = roundDecimal(val, target);
    const place = target === 'ones' ? 1 : target === 'tenths' ? 0.1 : 0.01;
    const oracleRound = ratRoundAtPlace(ratFromDecimalStr(val)!, place);
    if (!ratEq(ratFromDecimalStr(res.roundedCompact)!, oracleRound)) {
      failOracle(ctx, `round-${val}-${target}`, `Expected ${ratToCanonicalString(oracleRound)}, got ${res.roundedCompact}`);
    }
    if (!decimalsEqual(res.roundedStr, res.roundedCompact) || !getRoundingFeedback(res, res.roundedStr)) {
      failGuided(ctx, `round-${val}-${target}`, 'Rounding feedback failed.');
    }
    const rSteps = built.slide.steps;
    if (
      !hasStandaloneToken(rSteps[0].narration, res.lowerBound) ||
      !hasStandaloneToken(rSteps[0].narration, res.upperBound) ||
      !hasStandaloneToken(rSteps[1].narration, res.midpoint) ||
      !hasStandaloneToken(rSteps[2].narration, String(res.deciderDigit)) ||
      !hasStandaloneToken(rSteps[3].narration, res.roundedStr)
    ) {
      failChain(ctx, `round-${val}-${target}`, 'Rounding demo narration missing bound/midpoint/decider/rounded token.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const qs = generateShiftQuestion();
      const qc = generateCompareQuestion();
      const qr = generateRoundQuestion();
      const qi = generateIdentifyDigitQuestion();
      if (!qs.answer || !qc.result.relation || !qr.result.roundedStr || !qi.answer) {
        ctx.fail({ caseId: `sprint-${seed}`, category: 'sprint-generator-error', message: 'Decimal PV sprint question malformed.' });
      }
    });
  }
}

function auditG5DecimalsAddSub(ctx: AuditCtx): void {
  const cases = [
    ...DEC_ADD_SUB_PRESETS.map((p) => ({ op: p.op, a: p.a, b: p.b, id: `${p.op}-${p.a}-${p.b}` })),
    { op: 'sub' as const, a: '5', b: '1.37', id: 'boundary-5-1.37' },
    { op: 'sub' as const, a: '10.0', b: '3.46', id: 'boundary-10.0-3.46' },
    { op: 'add' as const, a: '9.99', b: '0.01', id: 'boundary-9.99+0.01' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const v = validateAddSub(c.a, c.b, c.op);
    if (!v.valid) {
      failOracle(ctx, c.id, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveDecimalAddSub(c.a, c.b, c.op);
    checkStepsEquations(sol.steps, c.id, ctx);
    const ra = ratFromDecimalStr(c.a)!;
    const rb = ratFromDecimalStr(c.b)!;
    const expRat = c.op === 'add' ? ratAdd(ra, rb) : ratSub(ra, rb);
    if (!ratEq(ratFromDecimalStr(sol.resultCompact)!, expRat)) {
      failOracle(ctx, c.id, `Expected ${ratToCanonicalString(expRat)}, got ${sol.resultCompact}`);
    }
    sol.steps.forEach((st, idx) => {
      if (!hasStandaloneToken(st.narration, String(st.expectedDigit))) {
        failChain(ctx, c.id, `Decimal add/sub step missing digit ${st.expectedDigit}: "${st.narration}"`, idx);
      }
      if (st.carryOut > 0 && !hasStandaloneToken(st.narration, String(st.carryOut))) {
        failChain(ctx, c.id, `Decimal add step missing carryOut ${st.carryOut}: "${st.narration}"`, idx);
      }
      if (st.borrowedFromPlace) {
        const donorAfter = st.topSnapshotAfterStep[st.borrowedFromPlace];
        if (donorAfter !== undefined && !hasStandaloneToken(st.narration, String(donorAfter))) {
          failChain(ctx, c.id, `Decimal sub step missing donorAfter ${donorAfter}: "${st.narration}"`, idx);
        }
      }
      if (!getAddSubDiagnosticFeedback(st, st.expectedDigit)) {
        failGuided(ctx, c.id, 'Empty diagnostic feedback', idx);
      }
    });
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const op of ['add', 'sub', 'mixed'] as const) {
        ctx.bumpCase();
        const p = generateAddSubProblem({ op });
        const sol = solveDecimalAddSub(p.a, p.b, p.op);
        if (!sol.resultCompact) {
          ctx.fail({ caseId: `sprint-${seed}-${op}`, category: 'sprint-generator-error', message: 'DecimalAddSub generator malformed.' });
        }
      }
    });
  }
}

function auditG5DecimalsMultiply(ctx: AuditCtx): void {
  const cases = [
    ...DEC_MULTIPLY_PRESETS.map((p) => ({ a: p.a, b: p.b, id: `${p.a}x${p.b}` })),
    { a: '0.4', b: '0.3', id: '0.4x0.3' },
    { a: '2.5', b: '0.04', id: '2.5x0.04' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const v = validateMultiplyProblem(c.a, c.b);
    if (!v.valid) {
      failOracle(ctx, c.id, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveAreaModelMultiply(c.a, c.b);
    const cellSteps = sol.cells.map((cell) => ({ narration: cell.explanation }));
    checkStepsEquations(cellSteps, c.id, ctx);
    const expRat = ratMul(ratFromDecimalStr(c.a)!, ratFromDecimalStr(c.b)!);
    if (!ratEq(ratFromDecimalStr(sol.productCompact)!, expRat)) {
      failOracle(ctx, c.id, `Expected ${ratToCanonicalString(expRat)}, got ${sol.productCompact}`);
    }
    const cellsSum = sol.cells.reduce((acc, cell) => ratAdd(acc, ratFromDecimalStr(cell.productStr)!), ratFromInt(0));
    if (!ratEq(cellsSum, expRat)) {
      failChain(ctx, c.id, `Area cells sum ${ratToCanonicalString(cellsSum)} != ${ratToCanonicalString(expRat)}`);
    }
    if (!getDecMultiplyDiagnosticFeedback(sol.productCompact, sol.productCompact, sol.totalPlaces, 'sum')) {
      failGuided(ctx, c.id, 'Empty multiply diagnostic feedback.');
    }
  }
  ctx.bumpCase();
  const ov = solveOverlapMultiply(7, 4);
  checkStepsEquations([{ narration: ov.narration }], 'overlap-0.7x0.4', ctx);
  if (ov.overlapSquares !== 28 || ov.productStr !== '0.28') {
    failOracle(ctx, 'overlap-0.7x0.4', `Expected 0.28, got ${ov.productStr}`);
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const model of ['overlap', 'area'] as const) {
        ctx.bumpCase();
        const p = generateMultiplyProblem({ model });
        const exp = ratMul(ratFromDecimalStr(p.a)!, ratFromDecimalStr(p.b)!);
        const sol = solveAreaModelMultiply(p.a, p.b);
        if (!ratEq(ratFromDecimalStr(sol.productCompact)!, exp)) {
          ctx.fail({ caseId: `sprint-${seed}-${model}`, category: 'sprint-generator-error', message: 'DecimalMultiply generator mismatch.' });
        }
      }
    });
  }
}

function auditG5DecimalsDivide(ctx: AuditCtx): void {
  const cases = [
    ...DECIMAL_DIV_PRESETS.map((p) => ({ div: p.dividend, d: p.divisor, id: `${p.dividend}/${p.divisor}` })),
    { div: '5.4', d: '4', id: '5.4/4-annex-zero' },
    { div: '3.75', d: '0.25', id: '3.75/0.25-shift' },
    { div: '0.72', d: '0.8', id: '0.72/0.8-shift' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const v = validateDecimalDivision(c.div, c.d);
    if (!v.valid) {
      failOracle(ctx, c.id, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveDecimalDivision(c.div, c.d);
    checkStepsEquations(sol.steps, c.id, ctx);
    const expRat = ratDiv(ratFromDecimalStr(c.div)!, ratFromDecimalStr(c.d)!);
    if (!ratEq(ratFromDecimalStr(sol.quotientCompact)!, expRat)) {
      failOracle(ctx, c.id, `Expected ${ratToCanonicalString(expRat)}, got ${sol.quotientCompact}`);
    }
    sol.steps.forEach((st, idx) => {
      if (!hasStandaloneToken(st.narration, String(st.expectedValue))) {
        failChain(ctx, c.id, `Decimal division step missing expected ${st.expectedValue}: "${st.narration}"`, idx);
      }
      if (st.phase === 'bringUp' && st.nextWorkingValue !== undefined && !hasStandaloneToken(st.narration, String(st.nextWorkingValue))) {
        failChain(ctx, c.id, `Decimal division bringUp missing nextWorkingValue ${st.nextWorkingValue}: "${st.narration}"`, idx);
      }
      if (!getDecimalDivisionFeedback(st, st.expectedValue)) {
        failGuided(ctx, c.id, 'Empty decimal division feedback', idx);
      }
    });
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const kind of ['whole', 'decimal', 'mixed'] as const) {
        ctx.bumpCase();
        const p = generateDecimalDivisionProblem({ kind });
        const sol = solveDecimalDivision(p.dividend, p.divisor);
        const exp = ratDiv(ratFromDecimalStr(p.dividend)!, ratFromDecimalStr(p.divisor)!);
        if (!ratEq(ratFromDecimalStr(sol.quotientCompact)!, exp)) {
          ctx.fail({ caseId: `sprint-${seed}-${kind}`, category: 'sprint-generator-error', message: 'DecimalDivision generator mismatch.' });
        }
      }
    });
  }
}

function auditG5PowersOfTen(ctx: AuditCtx): void {
  const shiftCases = [
    ...POWER_SHIFT_PRESETS.map((p) => ({ input: p.input, op: p.op, exp: p.exp, id: p.label })),
    { input: '0.06', op: 'mul' as const, exp: 3, id: '0.06x10^3' },
    { input: '540', op: 'div' as const, exp: 3, id: '540/10^3' },
  ];
  for (const c of shiftCases) {
    ctx.bumpCase();
    const sol = shiftByPowerOfTen(c.input, c.op, c.exp);
    const steps = buildPowerShiftSteps(sol);
    checkStepsEquations(steps, c.id, ctx);
    const baseRat = ratFromDecimalStr(c.input)!;
    const p10 = ratFromInt(10 ** c.exp);
    const expRat = c.op === 'mul' ? ratMul(baseRat, p10) : ratDiv(baseRat, p10);
    if (!ratEq(ratFromDecimalStr(sol.result)!, expRat)) {
      failOracle(ctx, c.id, `Expected ${ratToCanonicalString(expRat)}, got ${sol.result}`);
    }
    if (!exactNumericStringsEqual(sol.result, sol.result) || !getPowerShiftFeedback(sol, sol.result)) {
      failGuided(ctx, c.id, 'PowerShift feedback failed.');
    }
    steps.forEach((st, idx) => {
      if (!getPowerStepFeedback(st, sol, st.expectedValue)) {
        failGuided(ctx, c.id, 'Empty power step feedback.', idx);
      }
    });
  }
  for (const mp of METRIC_PRESETS) {
    ctx.bumpCase();
    const steps = buildMetricSteps(mp);
    checkStepsEquations(steps, `metric-${mp.id}`, ctx);
    const custom = solveCustomMetricConversion(mp.value, mp.fromUnit, mp.toUnit);
    if (!custom.valid || custom.preset?.result !== mp.result) {
      failOracle(ctx, `metric-${mp.id}`, `Metric custom solver mismatch for ${mp.value} ${mp.fromUnit}->${mp.toUnit}`);
    }
    if (!getMetricFeedback(mp, mp.result)) {
      failGuided(ctx, `metric-${mp.id}`, 'Empty metric feedback.');
    }
    steps.forEach((st, idx) => {
      if (!getMetricStepFeedback(st, mp, st.expectedValue)) {
        failGuided(ctx, `metric-${mp.id}`, 'Empty metric step feedback.', idx);
      }
    });
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const ps = generateRandomPowerShift();
      const shifted = shiftByPowerOfTen(ps.input, ps.op, ps.exp);
      if (!shifted.valid) {
        ctx.fail({ caseId: `sprint-${seed}-shift`, category: 'sprint-generator-error', message: 'PowerShift generator invalid.' });
      }
      ctx.bumpCase();
      const mp = generateRandomMetricProblem();
      if (!mp.result) {
        ctx.fail({ caseId: `sprint-${seed}-metric`, category: 'sprint-generator-error', message: 'Metric generator missing result.' });
      }
    });
  }
}

function auditG5FractionsUnlike(ctx: AuditCtx): void {
  const cases = [
    ...UNLIKE_PRESETS.map((p) => ({ op: p.op, a: p.a, b: p.b, id: p.label })),
    { op: 'sub' as const, a: { whole: 3, num: 1, den: 4 }, b: { whole: 1, num: 2, den: 3 }, id: 'boundary-3_1/4-1_2/3' },
    { op: 'add' as const, a: { whole: 1, num: 2, den: 3 }, b: { whole: 1, num: 3, den: 4 }, id: 'boundary-1_2/3+1_3/4' },
    { op: 'add' as const, a: { whole: 0, num: 1, den: 3 }, b: { whole: 0, num: 2, den: 6 }, id: 'boundary-1/3+2/6-whole' },
  ];
  for (const c of cases) {
    ctx.bumpCase();
    const v = validateUnlikeProblem(c.op, c.a, c.b);
    if (!v.valid) {
      failOracle(ctx, c.id, v.error ?? 'Unexpected validation fail');
      continue;
    }
    const sol = solveUnlikeFractions(c.op, c.a, c.b);
    checkStepsEquations(sol.steps, c.id, ctx);
    const aRat = ratNormalize(BigInt(c.a.whole * c.a.den + c.a.num), BigInt(c.a.den));
    const bRat = ratNormalize(BigInt(c.b.whole * c.b.den + c.b.num), BigInt(c.b.den));
    const expRat = c.op === 'add' ? ratAdd(aRat, bRat) : ratSub(aRat, bRat);
    const gotRat = ratNormalize(BigInt(sol.simplified.num), BigInt(sol.simplified.den));
    if (!ratEq(expRat, gotRat)) {
      failOracle(ctx, c.id, `Expected ${ratToCanonicalString(expRat)}, got ${ratToCanonicalString(gotRat)}`);
    }
    const expLcd = lcmOracle(c.a.den, c.b.den);
    if (sol.lcd !== expLcd) {
      failOracle(ctx, c.id, `Expected LCD ${expLcd}, got ${sol.lcd}`);
    }
    sol.steps.forEach((st, idx) => {
      if (st.phase === 'lcd' && !hasStandaloneToken(st.narration, String(sol.lcd))) {
        failChain(ctx, c.id, `LCD step missing ${sol.lcd}: "${st.narration}"`, idx);
      } else if (st.phase === 'convertA' && !hasStandaloneToken(st.narration, `${sol.aEquivNum}/${sol.lcd}`)) {
        failChain(ctx, c.id, `ConvertA step missing ${sol.aEquivNum}/${sol.lcd}: "${st.narration}"`, idx);
      } else if (st.phase === 'convertB' && !hasStandaloneToken(st.narration, `${sol.bEquivNum}/${sol.lcd}`)) {
        failChain(ctx, c.id, `ConvertB step missing ${sol.bEquivNum}/${sol.lcd}: "${st.narration}"`, idx);
      } else if (st.phase === 'borrow' && !hasStandaloneToken(st.narration, `${sol.aAfterBorrowNum}/${sol.lcd}`)) {
        failChain(ctx, c.id, `Borrow step missing ${sol.aAfterBorrowNum}/${sol.lcd}: "${st.narration}"`, idx);
      } else if (st.phase === 'combine') {
        const hasCombined =
          hasStandaloneToken(st.narration, sol.formattedAnswer) ||
          hasStandaloneToken(st.narration, `${sol.rawFracNumResult}/${sol.lcd}`);
        if (!hasCombined) {
          failChain(ctx, c.id, `Combine step missing ${sol.formattedAnswer} or ${sol.rawFracNumResult}/${sol.lcd}: "${st.narration}"`, idx);
        }
      }
    });
    if (!hasStandaloneToken(sol.narration, sol.formattedAnswer)) {
      failChain(ctx, c.id, `Full narration missing ${sol.formattedAnswer}: "${sol.narration}"`);
    }
    if (!getUnlikeDiagnosticFeedback(sol, 'combine', sol.simplified)) {
      failGuided(ctx, c.id, 'Empty unlike fractions feedback.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      for (const filter of ['all', 'proper', 'mixed'] as const) {
        ctx.bumpCase();
        const p = generateRandomUnlikeProblem(filter);
        const sol = solveUnlikeFractions(p.op, p.a, p.b);
        if (!sol.steps.length) {
          ctx.fail({ caseId: `sprint-${seed}-${filter}`, category: 'sprint-generator-error', message: 'Unlike generator produced 0 steps.' });
        }
      }
    });
  }
}

function auditG5FractionsDivision(ctx: AuditCtx): void {
  for (const p of FAIR_SHARE_PRESETS) {
    ctx.bumpCase();
    const sol = solveFairShare(p.a, p.b);
    const steps = buildFairShareSteps(sol);
    checkStepsEquations(steps, `fs-${p.a}/${p.b}`, ctx);
    const expRat = ratNormalize(BigInt(p.a), BigInt(p.b));
    const gotRat = ratNormalize(BigInt(sol.simplified.num), BigInt(sol.simplified.den));
    if (!ratEq(expRat, gotRat)) {
      failOracle(ctx, `fs-${p.a}/${p.b}`, 'FairShare fraction mismatch.');
    }
    steps.forEach((st, idx) => {
      if (!getFairShareStepFeedback(sol, st, 0, st.expectedFrac.num, st.expectedFrac.den)) {
        failGuided(ctx, `fs-${p.a}/${p.b}`, 'Empty fair share step feedback', idx);
      }
    });
    if (!getFairShareFeedback(sol, sol.simplified)) {
      failGuided(ctx, `fs-${p.a}/${p.b}`, 'Empty fair share feedback.');
    }
  }
  for (const p of WHOLE_FRAC_PRESETS) {
    ctx.bumpCase();
    const sol = solveWholeTimesFraction(p.w, p.n, p.d);
    const steps = buildWholeFracSteps(sol);
    checkStepsEquations(steps, `wf-${p.w}x${p.n}/${p.d}`, ctx);
    const expRat = ratNormalize(BigInt(p.w * p.n), BigInt(p.d));
    const gotRat = ratNormalize(BigInt(sol.simplified.num), BigInt(sol.simplified.den));
    if (!ratEq(expRat, gotRat)) {
      failOracle(ctx, `wf-${p.w}x${p.n}/${p.d}`, 'WholeTimesFraction mismatch.');
    }
    steps.forEach((st, idx) => {
      if (!getWholeFracStepFeedback(sol, st, 0, st.expectedFrac.num, st.expectedFrac.den)) {
        failGuided(ctx, `wf-${p.w}x${p.n}/${p.d}`, 'Empty whole-frac step feedback', idx);
      }
    });
    if (!getWholeTimesFractionFeedback(sol, sol.simplified)) {
      failGuided(ctx, `wf-${p.w}x${p.n}/${p.d}`, 'Empty whole-times-frac feedback.');
    }
  }
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const fs = generateFairShareProblem();
      const wf = generateWholeFracProblem();
      if (fs.b === 0 || wf.d === 0) {
        ctx.fail({ caseId: `sprint-${seed}`, category: 'sprint-generator-error', message: 'Zero denominator generated.' });
      }
    });
  }
}

function auditG5FractionsOps(ctx: AuditCtx): void {
  for (const p of AREA_FRAC_PRESETS) {
    ctx.bumpCase();
    const sol = solveAreaFractionMultiply(p.a, p.b);
    const steps = buildAreaOpsSteps(sol);
    checkStepsEquations(steps, `area-${p.a.num}/${p.a.den}x${p.b.num}/${p.b.den}`, ctx);
    const prod = multiplyFractions(p.a, p.b);
    if (!fractionsEqual(prod, sol.simplified)) {
      failOracle(ctx, `area-${p.label}`, 'Area fraction product mismatch.');
    }
    steps.forEach((st, idx) => {
      const ans = st.phase === 'simplify' ? formatFraction(sol.simplified) : String(st.expectedValue);
      if (!checkAreaStepAnswer(sol, st, ans) || !getAreaStepFeedback(sol, st, ans)) {
        failGuided(ctx, `area-${p.label}`, 'Area step check/feedback failed.', idx);
      }
    });
    if (!getAreaFractionFeedback(sol, sol.simplified)) {
      failGuided(ctx, `area-${p.label}`, 'Empty area fraction feedback.');
    }
  }
  for (const p of SCALING_PRESETS) {
    ctx.bumpCase();
    const sol = solveScaling(p.startValue, p.factor);
    const steps = buildScalingSteps(sol);
    checkStepsEquations(steps, `scale-${p.label}`, ctx);
    const expScale = ratCmp(ratNormalize(BigInt(p.factor.num), BigInt(p.factor.den)), { num: 1n, den: 1n });
    const expRel = expScale < 0 ? 'less' : expScale > 0 ? 'greater' : 'equal';
    if (sol.relation !== expRel || !getScalingFeedback(sol, expRel)) {
      failOracle(ctx, `scale-${p.label}`, `Expected ${expRel}, got ${sol.relation}`);
    }
    steps.forEach((st, idx) => {
      if (!getScalingStepFeedback(sol, st, st.expectedRelation)) {
        failGuided(ctx, `scale-${p.label}`, 'Empty scaling step feedback.', idx);
      }
    });
  }
  for (const p of UNIT_DIV_PRESETS) {
    ctx.bumpCase();
    const sol = solveUnitFractionDivision(p.kind, p.whole, p.unitDen);
    const steps = buildUnitDivSteps(sol);
    checkStepsEquations(steps, `udiv-${p.kind}-${p.whole}-${p.unitDen}`, ctx);
    const expRat =
      p.kind === 'whole-by-unit'
        ? divideFractions({ num: p.whole, den: 1 }, { num: 1, den: p.unitDen })
        : divideFractions({ num: 1, den: p.unitDen }, { num: p.whole, den: 1 });
    if (!fractionsEqual(expRat, sol.answer)) {
      failOracle(ctx, `udiv-${p.kind}`, 'Unit fraction division mismatch.');
    }
    steps.forEach((st, idx) => {
      const ans = st.expectedFraction ? formatFraction(st.expectedFraction) : String(st.expectedValue ?? '');
      if (!checkUnitDivStepAnswer(sol, st, ans) || !getUnitDivStepFeedback(sol, st, ans)) {
        failGuided(ctx, `udiv-${p.kind}`, 'Unit div step check/feedback failed.', idx);
      }
    });
    if (!getUnitDivFeedback(sol, sol.answer)) {
      failGuided(ctx, `udiv-${p.kind}`, 'Empty unit div feedback.');
    }
  }
  void formatMixed(addFractions({ num: 1, den: 2 }, { num: 1, den: 2 }));
  void simplifyFraction({ num: 2, den: 4 });
  for (const seed of SEEDS) {
    withSeededMathRandom(seed, () => {
      ctx.bumpCase();
      const ar = generateRandomAreaFraction();
      const sc = generateRandomScaling();
      const ud = generateRandomUnitDiv();
      if (ar.a.den === 0 || sc.factor.den === 0 || ud.unitDen === 0) {
        ctx.fail({ caseId: `sprint-${seed}`, category: 'sprint-generator-error', message: 'FractionsOps generator produced 0 denominator.' });
      }
    });
  }
}

function auditG5CoordinatePlane(ctx: AuditCtx): void {
  for (const sh of SHAPE_PRESETS) {
    ctx.bumpCase();
    const steps = buildShapeVertexSteps(sh);
    checkStepsEquations(steps, `shape-${sh.id}`, ctx);
    const pt = sh.vertices[0];
    const plotSteps = buildPlotSteps(pt);
    checkStepsEquations(plotSteps, `plot-${sh.id}`, ctx);
    plotSteps.forEach((st, idx) => {
      if (!getStepCoordinateFeedback(st, st.expectedValue)) {
        failGuided(ctx, `plot-${sh.id}`, 'Empty step coord feedback', idx);
      }
    });
    if (!getCoordinateFeedback(pt, pt)) {
      failGuided(ctx, `plot-${sh.id}`, 'Empty coord feedback');
    }
  }
  for (const pat of PATTERN_PRESETS) {
    ctx.bumpCase();
    const next = getPatternNextPoint(pat);
    const steps = buildPatternNextSteps(pat);
    checkStepsEquations(steps, `pat-${pat.id}`, ctx);
    if (pat.points.length < 2) {
      failOracle(ctx, `pat-${pat.id}`, 'Pattern needs >= 2 points.');
      continue;
    }
    const last = pat.points[pat.points.length - 1];
    const prev = pat.points[pat.points.length - 2];
    if (next.target.x !== last.x || next.target.y !== last.y || last.x - prev.x < 0) {
      failOracle(ctx, `pat-${pat.id}`, `Unexpected target (${next.target.x}, ${next.target.y})`);
    }
    if (!getPatternFeedback(pat, next.target, next.target)) {
      failGuided(ctx, `pat-${pat.id}`, 'Empty pattern feedback.');
    }
  }
}

const STUDIO_AUDITORS: Record<string, (ctx: AuditCtx) => void> = {
  // Grade K (7)
  '/gk/unit-1/counting-10': auditGkCounting10,
  '/gk/unit-2/compare-numbers': auditGkCompareNumbers,
  '/gk/unit-3/flat-shapes': auditGkFlatShapes,
  '/gk/unit-4/add-sub-stories': auditGkAddSubStories,
  '/gk/unit-5/make-10': auditGkMake10,
  '/gk/unit-6/teen-numbers': auditGkTeenNumbers,
  '/gk/unit-7/solid-shapes-measure': auditGkSolidShapesMeasure,
  // Grade 1 (7)
  '/g1/unit-1/add-sub-data': auditG1AddSubData,
  '/g1/unit-2/story-problems': auditG1StoryProblems,
  '/g1/unit-3/within-20': auditG1Within20,
  '/g1/unit-4/numbers-to-99': auditG1NumbersTo99,
  '/g1/unit-5/adding-within-100': auditG1AddingWithin100,
  '/g1/unit-6/length-measurement': auditG1LengthMeasurement,
  '/g1/unit-7/geometry-time': auditG1GeometryTime,
  // Grade 2 (7)
  '/g2/unit-1/add-sub-data': auditG2AddSubData,
  '/g2/unit-2/add-sub-100': auditG2AddSub100,
  '/g2/unit-3/measuring-length': auditG2MeasuringLength,
  '/g2/unit-4/number-line-ops': auditG2NumberLineOps,
  '/g2/unit-5/numbers-to-1000': auditG2NumbersTo1000,
  '/g2/unit-6/geometry-time-money': auditG2GeometryTimeMoney,
  '/g2/unit-7/add-sub-1000-arrays': auditG2AddSub1000Arrays,
  // Grade 3 (8)
  '/g3/unit-1/equal-groups': auditG3EqualGroups,
  '/g3/unit-1/scaled-graphs': auditG3ScaledGraphs,
  '/g3/unit-2/area-multiplication': auditG3AreaMultiplication,
  '/g3/unit-3/add-sub-1000': auditG3AddSub1000,
  '/g3/unit-4/multiplication-division': auditG3MultiplicationDivision,
  '/g3/unit-5/fractions-number-line': auditG3FractionsNumberLine,
  '/g3/unit-6/measurement-time': auditG3MeasurementTime,
  '/g3/unit-7/shapes-perimeter': auditG3ShapesPerimeter,
  // Grade 4 (7)
  '/g4/unit-1/factors-multiples': auditG4FactorsMultiples,
  '/g4/unit-2/fraction-equivalence': auditG4FractionEquivalence,
  '/g4/unit-3/fraction-operations': auditG4FractionOperations,
  '/g4/unit-4/place-value-decimals': auditG4PlaceValueDecimals,
  '/g4/unit-5/comparison-measurement': auditG4ComparisonMeasurement,
  '/g4/unit-6/multi-digit-ops': auditG4MultiDigitOps,
  '/g4/unit-7/angles-shapes': auditG4AnglesShapes,
  // Grade 5 (12)
  '/unit-1/volume': auditG5Volume,
  '/unit-4/multiply': auditG5WholeMultiply,
  '/division': auditG5BoxDivision,
  '/decimals/place-value': auditG5DecimalsPlaceValue,
  '/decimals/add-subtract': auditG5DecimalsAddSub,
  '/decimals/multiply': auditG5DecimalsMultiply,
  '/decimals/divide': auditG5DecimalsDivide,
  '/unit-6/powers-of-10': auditG5PowersOfTen,
  '/unit-6/unlike-fractions': auditG5FractionsUnlike,
  '/unit-2/fractions-division': auditG5FractionsDivision,
  '/unit-3/fraction-ops': auditG5FractionsOps,
  '/unit-7/coordinate-plane': auditG5CoordinatePlane,
};

export function runArithmeticChainAudit(): ArithmeticChainAuditReport {
  const failures: ArithmeticChainFailure[] = [];
  const studioIds: string[] = [];
  let casesChecked = 0;
  let stepsChecked = 0;

  const math4ModeRoutes = STUDIO_ROUTE_LIST.filter((route) => {
    const appMod = getAppModule(route.path);
    const domain = route.domain ?? appMod?.domain ?? 'math';
    const has4Modes = route.capabilities?.has4Modes ?? appMod?.capabilities.has4Modes ?? true;
    return domain === 'math' && has4Modes;
  });

  for (const route of math4ModeRoutes) {
    studioIds.push(route.path);
    const auditor = STUDIO_AUDITORS[route.path];
    if (!auditor) {
      failures.push({
        studioId: route.path,
        caseId: 'registry',
        category: 'step-chain-inconsistency',
        message: `Missing arithmetic-chain auditor for studio "${route.path}"`,
      });
      continue;
    }
    const ctx: AuditCtx = {
      studioId: route.path,
      bumpCase: () => {
        casesChecked += 1;
      },
      bumpSteps: (n: number) => {
        stepsChecked += n;
      },
      fail: (f) => {
        failures.push({ studioId: route.path, ...f });
      },
    };
    auditor(ctx);
  }

  const routePathSet = new Set(math4ModeRoutes.map((r) => r.path));
  for (const curr of Object.values(CURRICULUM_BY_GRADE)) {
    for (const unit of curr.units) {
      for (const studio of unit.studios) {
        const appMod = getAppModule(studio.path);
        const domain = studio.domain ?? curr.domain ?? appMod?.domain ?? 'math';
        const has4Modes = studio.capabilities?.has4Modes ?? appMod?.capabilities.has4Modes ?? true;
        if (domain !== 'math' || !has4Modes) continue;
        if (!routePathSet.has(studio.path)) {
          failures.push({
            studioId: studio.path,
            caseId: 'registry',
            category: 'step-chain-inconsistency',
            message: `Studio "${studio.path}" in CURRICULUM_BY_GRADE is missing from STUDIO_ROUTE_LIST`,
          });
        }
      }
    }
  }

  return {
    studiosCovered: studioIds.length,
    studioIds,
    casesChecked,
    stepsChecked,
    failures,
  };
}
