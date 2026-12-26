import { MATH_GLOSSARY_ENTRIES } from '../data/mathGlossary.ts';
import { CURRICULUM_BY_GRADE, GRADE_LIST } from '../data/curriculum.ts';
import { formatMathForSpeech } from '../utils/speech.ts';
import {
  DIVISION_PRESETS,
  getDivisionDiagnosticFeedback,
  getFractionRemainderFeedback,
  solveBoxDivision,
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
  ADD_SUB_PRESETS,
  getAddSubDiagnosticFeedback,
  solveDecimalAddSub,
} from './decimalsAddSub.ts';
import {
  DECIMAL_DIV_PRESETS,
  getDecimalDivisionFeedback,
  solveDecimalDivision,
} from './decimalsDivide.ts';
import {
  MULTIPLY_PRESETS,
  getMultiplyDiagnosticFeedback,
  solveAreaModelMultiply,
  solveOverlapMultiply,
} from './decimalsMultiply.ts';
import {
  compareDecimals,
  getDecimalCompareFeedback,
  getRoundingFeedback,
  roundDecimal,
  shiftDecimalPowerOf10,
} from './decimalsPlaceValue.ts';
import { WORKSHEET_BUILDERS, withSeededMathRandom } from './diagramAudit/auditor.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket } from './exitTicket.ts';
import {
  FAIR_SHARE_PRESETS,
  WHOLE_FRAC_PRESETS,
  buildFairShareSteps,
  buildWholeFracSteps,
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
  getUnlikeDiagnosticFeedback,
  solveUnlikeFractions,
} from './fractionsUnlike.ts';
import {
  ADDING_100_PRESETS,
  getAddingWithin100Feedback,
  solveAddingWithin100,
} from './g1AddingWithin100.ts';
import {
  G1_DATA_DATASETS,
  WITHIN_10_PRESETS,
  buildG1DataQuestion,
  getG1DataFeedback,
  getWithin10Feedback,
  solveWithin10,
} from './g1AddSubData.ts';
import {
  G1_CLOCK_PRESETS,
  G1_SHARES_PRESETS,
  buildG1SharesSteps,
  buildG1TimeSteps,
  getG1SharesFeedback,
  getG1TimeFeedback,
} from './g1GeometryTime.ts';
import {
  ORDER_THREE_PRESETS,
  UNIT_CUBES_PRESETS,
  buildOrderThreeDemoSteps,
  buildUnitCubesDemoSteps,
  getCubeMeasureFeedback,
  getLengthOrderFeedback,
} from './g1LengthMeasurement.ts';
import {
  COMPARE_99_PRESETS,
  NUMBERS_TO_99_PRESETS,
  compareTwoDigit,
  getChart120Neighbor,
  getCompare99Feedback,
  getTensOnesFeedback,
  type Chart120Move,
} from './g1NumbersTo99.ts';
import {
  BALANCE_EQ_PRESETS,
  STORY_BOND_PRESETS,
  getBalanceEqFeedback,
  getStoryBondFeedback,
  solveMissingBalanceNumber,
  solveStoryBond,
} from './g1StoryProblems.ts';
import {
  G1_WITHIN20_PRESETS,
  getG1Within20Feedback,
  solveG1Within20,
} from './g1Within20.ts';
import {
  ADD_SUB_100_PRESETS,
  STORY_100_PRESETS,
  getAddSub100Feedback,
  getStory100Feedback,
  solveAddSub100,
} from './g2AddSub100.ts';
import {
  ADD_SUB_1000_PRESETS,
  ARRAY_25_PRESETS,
  buildArray25DemoSteps,
  buildOddEvenDemoSteps,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getOddEvenFeedback,
  solveG2AddSub1000,
} from './g2AddSub1000Arrays.ts';
import {
  GRAPH_DATASETS as G2_GRAPH_DATASETS,
  WITHIN_20_PRESETS,
  buildGraphQuestion as buildG2GraphQuestion,
  buildWithin20DemoSteps,
  getUnscaledGraphFeedback,
  getWithin20Feedback,
  solveWithin20,
} from './g2AddSubData.ts';
import {
  EQUAL_SHARES_PRESETS as G2_EQUAL_SHARES_PRESETS,
  MONEY_PRESETS,
  TIME_5MIN_PRESETS,
  buildMoneyDemoSteps,
  buildShapesSharesDemoSteps,
  buildTime5MinDemoSteps,
  getEqualSharesFeedback,
  getMoneyFeedback,
  getTime5MinFeedback,
} from './g2GeometryTimeMoney.ts';
import {
  LENGTH_LINE_PLOT_DATASETS,
  MEASURE_PRESETS,
  buildCompareLengthDemoSteps,
  buildLinePlotDemoSteps,
  buildRulerDemoSteps,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
} from './g2MeasuringLength.ts';
import {
  NUMBER_LINE_PRESETS as G2_NUMBER_LINE_PRESETS,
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
  getCompare1000Feedback,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
} from './g2NumbersTo1000.ts';
import {
  ADD_PRESETS as G3_ADD_PRESETS,
  ROUNDING_PRESETS as G3_ROUNDING_PRESETS,
  SUB_PRESETS as G3_SUB_PRESETS,
  buildRoundingDemoSteps as buildG3RoundingDemoSteps,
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
  DISTRIBUTIVE_PRESETS as G3_DISTRIBUTIVE_PRESETS,
  TILING_PRESETS as G3_TILING_PRESETS,
  buildCompositeDemoSteps,
  buildDistributiveDemoSteps,
  buildTilingDemoSteps,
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
  getEqualGroupsFeedback,
} from './g3EqualGroups.ts';
import {
  COMPARE_PRESETS as G3_FRAC_COMPARE_PRESETS,
  EQUIV_PRESETS as G3_FRAC_EQUIV_PRESETS,
  NUMBER_LINE_PRESETS as G3_FRAC_NL_PRESETS,
  buildCompareDemoSteps as buildG3FracCompareSteps,
  buildEquivalenceDemoSteps as buildG3FracEquivSteps,
  buildNumberLineDemoSteps as buildG3FracNLSteps,
  checkEquivalenceAttempt,
  checkG3CompareAttempt,
  checkNumberLineFractionAttempt,
} from './g3FractionsNumberLine.ts';
import {
  LINE_PLOT_DATASETS as G3_LINE_PLOT_DATASETS,
  TIME_PRESETS as G3_TIME_PRESETS,
  VOLUME_MASS_PRESETS,
  buildMeasureSteps,
  checkElapsedMinutesAnswer,
  checkMeasureAnswer,
  checkQuarterInchAnswer,
  checkTimeAnswer,
  solveElapsedTime,
} from './g3MeasurementTime.ts';
import {
  FACT_FAMILY_PRESETS,
  SHARE_GROUP_PRESETS,
  UNKNOWN_FACTOR_PRESETS,
  buildDivisionInterpretation,
  buildFactFamilyDemoSteps,
  buildShareGroupDemoSteps,
  buildUnknownFactorDemoSteps,
  getMultiplicationDivisionFeedback,
} from './g3MultiplicationDivision.ts';
import {
  CURATED_GRAPH_DEMOS,
  SCALED_GRAPH_DATASETS,
  buildGraphDemoSteps,
  buildGraphQuestion as buildG3GraphQuestion,
  getScaledGraphFeedback,
} from './g3ScaledGraphs.ts';
import {
  G3_QUADRILATERALS,
  PERIMETER_PRESETS,
  RECT_COMPARE_PRESETS,
  buildAreaPerimDemoSteps,
  buildClassifyDemoSteps,
  buildPerimeterDemoSteps,
  getMissingSideFeedback,
  getPerimeterFeedback,
  getQuadClassifyFeedback,
  getSameAreaPerimFeedback,
} from './g3ShapesPerimeter.ts';
import {
  ANGLE_SUM_PRESETS,
  G4_SHAPES,
  PROTRACTOR_PRESETS,
  buildAngleSumDemoSteps,
  buildProtractorDemoSteps,
  buildShapesDemoSteps,
  getAngleMeasureFeedback,
  getAngleSumFeedback,
  getShapeSymmetryFeedback,
  solveAngleSum,
} from './g4AnglesShapes.ts';
import {
  COMPARISON_PRESETS,
  UNIT_CONVERSIONS,
  buildComparisonDemoSteps,
  buildComparisonStoryPrompt,
  buildConversionDemoSteps,
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
} from './g4ComparisonMeasurement.ts';
import {
  FACTOR_PRESETS,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
  buildFactorsDemoSteps,
  buildMultiplesDemoSteps,
  getFactorCheckFeedback,
  getMultipleCheckFeedback,
  getPrimeClassificationFeedback,
} from './g4FactorsMultiples.ts';
import {
  BENCHMARK_PRESETS as G4_BENCHMARK_PRESETS,
  COMPARE_PRESETS as G4_FRAC_COMPARE_PRESETS,
  EQUIV_PRESETS as G4_FRAC_EQUIV_PRESETS,
  buildBenchmarkDemoSteps,
  buildCompareDemoSteps as buildG4FracCompareSteps,
  buildEquivalenceDemoSteps as buildG4FracEquivSteps,
  checkEquivalentGuess,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
} from './g4FractionEquivalence.ts';
import {
  ADD_SUB_PRESETS as G4_ADD_SUB_PRESETS,
  MIXED_PRESETS as G4_MIXED_PRESETS,
  WHOLE_TIMES_PRESETS as G4_WHOLE_TIMES_PRESETS,
  checkFractionOpsAttempt,
  solveAddSub,
  solveMixed,
  solveWholeTimes,
} from './g4FractionOperations.ts';
import {
  DIV_1D_PRESETS,
  MULT_1D_PRESETS,
  MULT_2D_PRESETS,
  buildG4MultiplyAlgoSteps,
  buildMultiplyDemoSteps,
  getDivisionSprintFeedback,
  getDivisionStepFeedback,
  getG4MultiplyStepFeedback,
  getMultiplyDiagnosticFeedback as getG4MultiplyFeedback,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
} from './g4MultiDigitOps.ts';
import {
  DECIMAL_PAIR_PRESETS,
  ROUND_PRESETS as G4_ROUND_PRESETS,
  WHOLE_PRESETS as G4_WHOLE_PRESETS,
  buildDecimalsDemoSteps,
  buildPlaceValueDemoSteps,
  buildRoundWholeDemoSteps,
  compareHundredthsDecimals,
  getHundredthsCompareFeedback,
  getTenthsHundredthsAddFeedback,
  getWholePlaceValueFeedback,
  getWholeRoundingFeedback,
  roundWholeNumber,
} from './g4PlaceValueDecimals.ts';
import {
  GK_ADD_SUB_PRESETS,
  getGkAddSubFeedback,
  solveGkAddSub,
} from './gkAddSubStories.ts';
import {
  GK_COMPARE_PRESETS,
  getCompareChoiceFeedback,
  getCompareNumericFeedback,
  solveCompareNumbers,
} from './gkCompareNumbers.ts';
import {
  GK_COUNTING_PRESETS,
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
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getPositionFeedback,
  getPuzzleCountFeedback,
} from './gkFlatShapes.ts';
import {
  GK_MAKE10_PRESETS,
  getGkMake10Feedback,
  solveGkMake10,
} from './gkMake10.ts';
import {
  GK_MEASURE_COMPARE_PRESETS,
  GK_SOLID_SHAPES,
  GK_SORT_SETS,
  buildGkCompareSteps,
  buildGkSolidShapeSteps,
  getGkChoiceFeedback,
  getGkSolidFaceCountFeedback,
  getGkSortCountFeedback,
} from './gkSolidShapesMeasure.ts';
import {
  GK_TEEN_PRESETS,
  getGkTeenFeedback,
  solveGkTeenNumber,
} from './gkTeenNumbers.ts';
import {
  METRIC_PRESETS,
  POWER_SHIFT_PRESETS,
  buildMetricSteps,
  buildPowerShiftSteps,
  getMetricFeedback,
  getMetricStepFeedback,
  getPowerShiftFeedback,
  getPowerStepFeedback,
  shiftByPowerOfTen,
} from './powersOfTen.ts';
import { generateReviewPacket, type ReviewUnitId } from './reviewPacket.ts';
import {
  COMPOSITE_PRESETS,
  PRISM_PRESETS,
  buildCompositeSteps,
  buildPrismSteps,
  getCompositeDiagnosticFeedback,
  getVolumeDiagnosticFeedback,
  solveCompositePrism,
  solveSinglePrism,
} from './volume.ts';
import {
  WARM_UP_ROUTINES,
  generateWarmUpBatch,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpUnitNumber,
} from './warmUp.ts';
import {
  WHOLE_MULT_PRESETS,
  buildWholeMultiplyAlgoSteps,
  getWholeMultiplyFeedback,
  getWholeMultiplyStepFeedback,
  solveWholeMultiply,
} from './wholeMultiply.ts';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';

export type NarrationIssueKind =
  | 'hedged-alternation'
  | 'placeholder-plural'
  | 'singular-plural-mismatch'
  | 'broken-interpolation'
  | 'forbidden-copy';

export interface NarrationFinding {
  kind: NarrationIssueKind;
  rule: string;
  source: string;
  excerpt: string;
}

export interface NarrationAuditReport {
  checked: number;
  findings: NarrationFinding[];
  summaryByRule: Record<string, number>;
}

export interface FalsyZeroFinding {
  file: string;
  line: number;
  pattern: string;
  excerpt: string;
}

interface TextRule {
  id: string;
  kind: NarrationIssueKind;
  regex: RegExp;
  allow?: (match: string, fullText: string) => boolean;
}

const TEXT_RULES: readonly TextRule[] = [
  {
    id: 'hedged-chart120-wrap',
    kind: 'hedged-alternation',
    regex: /to the right,\s*or down to the start|to the left,\s*or up to the end/i,
  },
  {
    id: 'hedged-clock-minutes',
    kind: 'hedged-alternation',
    regex: /\b00 or 30\b/i,
  },
  {
    id: 'hedged-graph-unit',
    kind: 'hedged-alternation',
    regex: /\b(?:symbols or bars|picture symbols or bars|tally marks or picture symbols)\b/i,
  },
  {
    id: 'hedged-simplify',
    kind: 'hedged-alternation',
    regex: /\bsimplify if needed\b/i,
  },
  {
    id: 'placeholder-plural',
    kind: 'placeholder-plural',
    regex:
      /\b(?:place|unit|group|row|col|column|jump|step|digit|counter|apple|pear|layer|ten|one|hundred|side|corner|face|mark|symbol|cube|block|bag|hour|minute|inch|cup|item|part|card|coin|tile|square)\(s\)|\bbox\(es\)/i,
  },
  {
    id: 'singular-plural-noun',
    kind: 'singular-plural-mismatch',
    regex:
      /\b(?<![.+\u2212\d/:-])1\s+(?:layers|places|groups|rows|cols|columns|sides|corners|faces|jumps|steps|marks|symbols|counters|apples|pears|cubes|blocks|land|hours|minutes|seconds|days|weeks|months|years|inches|feet|yards|miles|meters|centimeters|millimeters|kilometers|grams|kilograms|liters|milliliters|cups|pints|quarts|gallons|ounces|pounds|coins|quarters|dimes|nickels|pennies|books|boxes|bags|plates|cookies|stickers|markers|ducks|frogs|stars|dots|tiles|squares|angles|degrees|items|problems|questions|parts|pieces|shares|tenths|hundredths|thousandths)\b/i,
    allow: (match) => {
      // Allow hyphenated/ordinal idioms or compound phrasing if any ever arise
      return /\b1\s+land\s+mark\b/i.test(match);
    },
  },
  {
    id: 'singular-plural-units-tens-ones',
    kind: 'singular-plural-mismatch',
    regex:
      /\b(?<![.+\u2212\d/:-])1\s+(?:units|tens|ones|hundreds)\b(?!\s+(?:digit|place|column|rod|rods|flat|flats|cube|cubes|block|blocks|chart|box|value|bar|frame|grid))/i,
  },
  {
    id: 'plural-subject-is',
    kind: 'singular-plural-mismatch',
    regex:
      /\b(?:[2-9]|[1-9]\d+)\s+(?:(?:red|blue|amber|rose|green|yellow|purple|orange|small|large|big|little|equal|flat|unit|extra)\s+)?(?:counters|blocks|apples|pears|ducks|frogs|birds|cubes|tiles|cards|books|stickers|marbles|beads|coins|dots|groups|rows|layers|parts|pieces|sides|corners|angles|items)\s+is\b/i,
    allow: (_match, fullText) =>
      /\bhalf of \d+ parts is\b/i.test(fullText) ||
      /\bpieces is each\b/i.test(fullText) ||
      /\bis (?:the true|accurate|longer|shorter|heavier|lighter|more \(|less \(|\d+ times)\b/i.test(fullText),
  },
  {
    id: 'singular-one-plural-verb',
    kind: 'singular-plural-mismatch',
    regex:
      /\b(?<![.+\u2212\d/:-])1\s+(?:counter|block|apple|pear|duck|frog|bird|cube|tile|card|book|sticker|marble|bead|coin|dot|group|row|layer|part|piece|side|corner|angle|item)\s+(?:are|were|have|go|jump|land)\b/i,
  },
  {
    id: 'plural-count-singular-noun',
    kind: 'singular-plural-mismatch',
    regex:
      /(?<!×\s|by\s|\/\s|\/|=\s|\d\.)\b(?:[2-9]|[1-9]\d+)\s+(?:apple|pear|duck|frog|bird|counter|block|sticker|marble|crayon|pencil|book|cookie|cupcake|muffin|penny|nickel|dime|quarter|inch|foot|yard|mile|meter|centimeter|millimeter|kilometer|gram|kilogram|liter|milliliter|hour|minute|layer|corner|angle)\b(?![\s-]*(?:long|wide|tall|high|deep|thick|heavy|bar|frame|grid|stick|strip|rod|flat|cube|unit|tile|pack|bag|box|tray|chart|line|scale|ruler|clock|coin|side|by|×|per|inch|foot|meter|cm|mm|km|lb|oz|cup|quart|pint|gallon|turn|mark|hop|jump|step|circle|circles|slice|slices|piece|pieces|card|cards|book|books|ribbon|board|rope|string|square|squares|part|parts|equal|space|spaces|fossil|model|cut))/i,
  },
  {
    id: 'article-a-before-vowel',
    kind: 'singular-plural-mismatch',
    regex:
      /(?:^|(?<=\s)|(?<=[.!?]\s))[aA]\s+(?:(?!unit\w*|use\w*|usual\w*|one\w*|once|uni(?:corn|form|que|versal|verse|ty|ted|lateral|t\b)\w*|euro\w*|utensil\w*|ukulele\w*)[aeiou][a-z]{1,}\b|(?:8\d*|11(?![0-9])|18(?![0-9]))(?:°|[.,]\d+)?(?=\b|°|\s))/,
    allow: (match, fullText) => {
      if (!match.startsWith('A ')) return false;
      // Exempt WODB option letter "A is ...", "A ends ...", "A and C ...", "A adds ..."
      if (/^A\s+(?:is|are|and|or|ends|has|adds|equals|shows|gets|starts|uses|measures|contains|cuts|makes|moves)\b/.test(match)) {
        return true;
      }
      const idx = fullText.indexOf(match);
      if (idx <= 0) return false;
      const before = fullText.slice(0, idx).trimEnd();
      return before.length > 0 && !/[.!?]$/.test(before);
    },
  },
  {
    id: 'article-an-before-consonant',
    kind: 'singular-plural-mismatch',
    regex:
      /\ban\s+(?:(?!hour\w*|honest\w*|honor\w*|heir\w*)[bcdfghjklmnpqrstvwxyz][a-z]{1,}\b|(?!8|11(?![0-9])|18(?![0-9]))\d+\b)/i,
  },
  {
    id: 'verb-be-third-person-slip',
    kind: 'singular-plural-mismatch',
    regex: /\b(?:is|are)\s+(?:holds|weighs|measures|makes|equals|contains|shows|needs|wants|uses|gets|has)\b/i,
  },
  {
    id: 'consecutive-duplicate-word',
    kind: 'hedged-alternation',
    regex: /\b(the|a|an|and|or|in|on|to|of|for|with|is|are)\s+\1\b/i,
  },
  {
    id: 'broken-interpolation',
    kind: 'broken-interpolation',
    regex: /\bundefined\b|\bNaN\b|\[object Object\]/,
  },
  {
    id: 'forbidden-ai-or-trademark',
    kind: 'forbidden-copy',
    regex: /\b(?:Powered by AI|Gemini|LLM|Amplify)\b/,
  },
  {
    id: 'forbidden-store-link',
    kind: 'forbidden-copy',
    regex: /gumroad\.com|teacherspayteachers\.com/i,
  },
];

export function inspectTextForNarrationIssues(text: string, source: string): NarrationFinding[] {
  const findings: NarrationFinding[] = [];
  if (!text) return findings;

  for (const rule of TEXT_RULES) {
    // Skip English-only article rules on Spanish glossary fields (Spanish preposition "a" = "to")
    if (
      (rule.id === 'article-a-before-vowel' || rule.id === 'article-an-before-consonant') &&
      /:(?:termEs|defEs)$/.test(source)
    ) {
      continue;
    }
    const match = text.match(rule.regex);
    if (!match) continue;
    if (rule.allow && rule.allow(match[0], text)) continue;
    findings.push({
      kind: rule.kind,
      rule: rule.id,
      source,
      excerpt: text.length > 160 ? `${text.slice(0, 157)}...` : text,
    });
  }
  return findings;
}

const CHART120_SAMPLE_CASES: ReadonlyArray<{ from: number; move: Chart120Move }> = [
  { from: 59, move: '+1' },
  { from: 60, move: '+1' },
  { from: 60, move: '-1' },
  { from: 61, move: '-1' },
  { from: 99, move: '+1' },
  { from: 100, move: '+1' },
  { from: 101, move: '-1' },
  { from: 59, move: '+10' },
  { from: 59, move: '-10' },
];

const AUDIT_SEEDS = [
  202601, 202602, 202603, 202604, 202605, 202606, 202607, 202608, 202609, 202610,
  202611, 202612, 202613, 202614, 202615, 202616, 202617, 202618, 202619, 202620,
  202621, 202622, 202623, 202624, 202625,
] as const;

const WARM_UP_SEEDS = AUDIT_SEEDS.slice(0, 6);

const REVIEW_PACKET_UNIT_SETS: readonly (readonly ReviewUnitId[])[] = [
  ['unit-1', 'unit-2', 'unit-3'],
  ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
] as const;

function scanWarmUpPrompt(p: WarmUpPrompt, prefix: string, scan: (text: string | undefined, source: string) => void) {
  const src = `${prefix}:${p.id}`;
  scan(p.headline, `${src}:headline`);
  scan(p.stimulus, `${src}:stimulus`);
  scan(p.revealAnswer, `${src}:revealAnswer`);
  p.talkQuestions.forEach((tq, i) => scan(tq, `${src}:talk${i}`));
  p.revealStrategies.forEach((st, i) => scan(st, `${src}:strategy${i}`));

  if (p.wodbItems) {
    for (const item of p.wodbItems) {
      scan(item.display, `${src}:wodb:${item.label}:display`);
      scan(item.sublabel, `${src}:wodb:${item.label}:sublabel`);
      scan(item.whyUnique, `${src}:wodb:${item.label}:whyUnique`);
    }
  }

  if (p.visual) {
    const v = p.visual;
    switch (v.kind) {
      case 'equation-card':
        scan(v.expression, `${src}:visual:expression`);
        scan(v.note, `${src}:visual:note`);
        break;
      case 'student-work':
        scan(v.studentName, `${src}:visual:studentName`);
        scan(v.claim, `${src}:visual:claim`);
        v.steps.forEach((s, i) => scan(s, `${src}:visual:step${i}`));
        break;
      case 'array':
        scan(v.caption, `${src}:visual:caption`);
        break;
      case 'number-line':
        scan(v.stepLabel, `${src}:visual:stepLabel`);
        v.markers.forEach((m, i) => scan(m.label, `${src}:visual:marker${i}`));
        break;
      case 'fraction-bars':
        v.bars.forEach((b, i) => scan(b.label, `${src}:visual:bar${i}`));
        break;
      case 'decimal-grid':
        scan(v.caption, `${src}:visual:caption`);
        break;
      case 'data-table':
        v.headers.forEach((h, i) => scan(h, `${src}:visual:header${i}`));
        v.rows.forEach((row, r) => row.forEach((cell, c) => scan(cell, `${src}:visual:r${r}c${c}`)));
        break;
      case 'coordinate-mini':
        v.points.forEach((pt, i) => scan(pt.label, `${src}:visual:pt${i}`));
        break;
      case 'angle-sketch':
        scan(v.labelA, `${src}:visual:labelA`);
        scan(v.labelB, `${src}:visual:labelB`);
        break;
      case 'prism-dims':
        scan(v.unit, `${src}:visual:unit`);
        break;
    }
  }
}

function getWrongSampleInputsForExitTicket(inputKind: string, expected: string, choices?: readonly string[]): string[] {
  if (choices && choices.length > 0) {
    const wrong = choices.filter((c) => c !== expected);
    return wrong.length > 0 ? wrong.slice(0, 2) : ['invalid-choice'];
  }
  switch (inputKind) {
    case 'pair':
      return ['(0, 0)', '(9, 9)'];
    case 'time':
      return ['12:00', '1:05'];
    case 'fraction':
      return ['1/2', '3/4'];
    case 'decimal':
      return ['0.5', '99.9'];
    default:
      return expected === '0' ? ['1', '999'] : ['0', '999'];
  }
}

function auditStudioMathEngines(scan: (text: string | undefined, source: string) => void): void {
  // Grade 5: Box Division
  for (const p of DIVISION_PRESETS) {
    const sol = solveBoxDivision(p.dividend, p.divisor);
    sol.steps.forEach((st, idx) => {
      scan(st.promptTitle, `boxDivision:${p.label}:s${idx}:title`);
      scan(st.promptTip, `boxDivision:${p.label}:s${idx}:tip`);
      scan(st.narration, `boxDivision:${p.label}:s${idx}:narration`);
      scan(getDivisionDiagnosticFeedback(st, 0), `boxDivision:${p.label}:s${idx}:fb0`);
      scan(getDivisionDiagnosticFeedback(st, 999), `boxDivision:${p.label}:s${idx}:fb999`);
      scan(getDivisionDiagnosticFeedback(st, st.expectedValue, true), `boxDivision:${p.label}:s${idx}:sprintOk`);
    });
    scan(getFractionRemainderFeedback(sol, 1, p.divisor + 1), `boxDivision:${p.label}:remWrong`);
  }

  // Grade 5: Whole Multiply
  for (const p of WHOLE_MULT_PRESETS) {
    const sol = solveWholeMultiply(p.a, p.b);
    const plan = buildWholeMultiplyAlgoSteps(sol);
    plan.steps.forEach((st, idx) => {
      scan(st.promptTitle, `wholeMultiply:${p.label}:s${idx}:title`);
      scan(st.promptTip, `wholeMultiply:${p.label}:s${idx}:tip`);
      scan(st.narration, `wholeMultiply:${p.label}:s${idx}:narration`);
      scan(getWholeMultiplyStepFeedback(st, st.expectedInput), `wholeMultiply:${p.label}:s${idx}:ok`);
      scan(getWholeMultiplyStepFeedback(st, 0), `wholeMultiply:${p.label}:s${idx}:wrong0`);
    });
    scan(getWholeMultiplyFeedback(sol.product, sol.product + 1), `wholeMultiply:${p.label}:fbWrong`);
  }

  // Grade 5: Volume (including 1-layer case)
  for (const p of [...PRISM_PRESETS, { label: '1 layer', tag: '1-layer', dims: { l: 4, w: 3, h: 1 } }]) {
    const sol = solveSinglePrism(p.dims);
    scan(sol.formulaLabel, `volume:${p.label}:formula`);
    buildPrismSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `volume:${p.label}:s${idx}:title`);
      scan(st.promptTip, `volume:${p.label}:s${idx}:tip`);
      scan(st.narration, `volume:${p.label}:s${idx}:narration`);
    });
    scan(getVolumeDiagnosticFeedback(p.dims, p.dims.l + p.dims.w + p.dims.h), `volume:${p.label}:fbSum`);
    scan(getVolumeDiagnosticFeedback(p.dims, p.dims.l * p.dims.w), `volume:${p.label}:fbBase`);
  }
  for (const c of COMPOSITE_PRESETS) {
    const sol = solveCompositePrism(c);
    scan(sol.splitSummary, `volume-comp:${c.id}:split`);
    buildCompositeSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `volume-comp:${c.id}:s${idx}:title`);
      scan(st.promptTip, `volume-comp:${c.id}:s${idx}:tip`);
      scan(st.narration, `volume-comp:${c.id}:s${idx}:narration`);
    });
    scan(getCompositeDiagnosticFeedback(sol, sol.volA), `volume-comp:${c.id}:fbVolA`);
  }

  // Grade 5: Fractions Division
  for (const p of [...FAIR_SHARE_PRESETS, { label: '1 ÷ 4', tag: 'One', a: 1, b: 4 }]) {
    const sol = solveFairShare(p.a, p.b);
    scan(sol.unitShareLabel, `fracDiv:fair:${p.label}:unit`);
    scan(sol.narration, `fracDiv:fair:${p.label}:narration`);
    buildFairShareSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `fracDiv:fair:${p.label}:s${idx}:title`);
      scan(st.promptTip, `fracDiv:fair:${p.label}:s${idx}:tip`);
      scan(st.narration, `fracDiv:fair:${p.label}:s${idx}:narration`);
      scan(getFairShareStepFeedback(sol, st, 0, 99, 100), `fracDiv:fair:${p.label}:s${idx}:wrong`);
    });
    scan(getFairShareFeedback(sol, { num: p.b, den: p.a }), `fracDiv:fair:${p.label}:flipped`);
  }
  for (const p of WHOLE_FRAC_PRESETS) {
    const sol = solveWholeTimesFraction(p.w, p.n, p.d);
    scan(sol.unitCopyLabel, `fracDiv:wf:${p.label}:unit`);
    scan(sol.narration, `fracDiv:wf:${p.label}:narration`);
    buildWholeFracSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `fracDiv:wf:${p.label}:s${idx}:title`);
      scan(st.promptTip, `fracDiv:wf:${p.label}:s${idx}:tip`);
      scan(st.narration, `fracDiv:wf:${p.label}:s${idx}:narration`);
      scan(getWholeFracStepFeedback(sol, st, 0, 99, 100), `fracDiv:wf:${p.label}:s${idx}:wrong`);
    });
    scan(getWholeTimesFractionFeedback(sol, { num: 1, den: p.d }), `fracDiv:wf:${p.label}:wrong`);
  }

  // Grade 5: Fractions Ops
  for (const p of AREA_FRAC_PRESETS) {
    const sol = solveAreaFractionMultiply(p.a, p.b);
    scan(sol.narration, `fracOps:area:${p.label}:narration`);
    buildAreaOpsSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `fracOps:area:${p.label}:s${idx}:title`);
      scan(st.promptTip, `fracOps:area:${p.label}:s${idx}:tip`);
      scan(st.narration, `fracOps:area:${p.label}:s${idx}:narration`);
      scan(getAreaStepFeedback(sol, st, '99'), `fracOps:area:${p.label}:s${idx}:wrong`);
    });
    scan(getAreaFractionFeedback(sol, { num: 1, den: 9 }), `fracOps:area:${p.label}:wrong`);
  }
  for (const p of SCALING_PRESETS) {
    const sol = solveScaling(p.startValue, p.factor);
    scan(sol.explanation, `fracOps:scale:${p.label}:explanation`);
    buildScalingSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `fracOps:scale:${p.label}:s${idx}:title`);
      scan(st.promptTip, `fracOps:scale:${p.label}:s${idx}:tip`);
      scan(st.narration, `fracOps:scale:${p.label}:s${idx}:narration`);
      scan(getScalingStepFeedback(sol, st, 'equal'), `fracOps:scale:${p.label}:s${idx}:fb`);
    });
    scan(getScalingFeedback(sol, sol.relation === 'equal' ? 'less' : 'equal'), `fracOps:scale:${p.label}:wrong`);
  }
  for (const p of UNIT_DIV_PRESETS) {
    const sol = solveUnitFractionDivision(p.kind, p.whole, p.unitDen);
    scan(sol.narration, `fracOps:udiv:${p.label}:narration`);
    buildUnitDivSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `fracOps:udiv:${p.label}:s${idx}:title`);
      scan(st.promptTip, `fracOps:udiv:${p.label}:s${idx}:tip`);
      scan(st.narration, `fracOps:udiv:${p.label}:s${idx}:narration`);
      scan(getUnitDivStepFeedback(sol, st, '99'), `fracOps:udiv:${p.label}:s${idx}:wrong`);
    });
    scan(getUnitDivFeedback(sol, { num: 1, den: 99 }), `fracOps:udiv:${p.label}:wrong`);
  }

  // Grade 5: Unlike Fractions
  for (const p of UNLIKE_PRESETS) {
    const sol = solveUnlikeFractions(p.op, p.a, p.b);
    scan(sol.narration, `unlike:${p.id}:narration`);
    sol.steps.forEach((st, idx) => {
      scan(st.promptTitle, `unlike:${p.id}:s${idx}:title`);
      scan(st.promptTip, `unlike:${p.id}:s${idx}:tip`);
      scan(st.narration, `unlike:${p.id}:s${idx}:narration`);
    });
    scan(
      getUnlikeDiagnosticFeedback(sol, 'combine', { whole: 0, num: 1, den: 99 }),
      `unlike:${p.id}:wrong`
    );
  }

  // Grade 5: Decimals Place Value, Add/Sub, Multiply, Divide, Powers of Ten, Coordinate Plane
  for (const shift of [-2, -1, 0, 1, 2] as const) {
    const sRes = shiftDecimalPowerOf10('4.67', shift);
    scan(sRes.directionLabel, `decPV:shift:${shift}`);
  }
  const cmpRes = compareDecimals('0.4', '0.38');
  scan(cmpRes.explanation, 'decPV:compare');
  scan(getDecimalCompareFeedback(cmpRes, '<'), 'decPV:compareFb');
  const rndRes = roundDecimal('4.672', 'tenths');
  scan(rndRes.explanation, 'decPV:round');
  scan(getRoundingFeedback(rndRes, '4.6'), 'decPV:roundFb');

  for (const p of ADD_SUB_PRESETS) {
    const sol = solveDecimalAddSub(p.a, p.b, p.op);
    sol.steps.forEach((st, idx) => {
      scan(st.narration, `decAddSub:${p.label}:s${idx}:narration`);
      scan(getAddSubDiagnosticFeedback(st, 9), `decAddSub:${p.label}:s${idx}:fb`);
    });
  }
  for (const p of MULTIPLY_PRESETS) {
    if (p.model === 'overlap') {
      const ov = solveOverlapMultiply(Math.round(Number(p.a) * 10), Math.round(Number(p.b) * 10));
      scan(ov.narration, `decMul:ov:${p.label}`);
    }
    const sol = solveAreaModelMultiply(p.a, p.b);
    sol.cells.forEach((c, idx) => scan(c.explanation, `decMul:${p.label}:c${idx}`));
    scan(getMultiplyDiagnosticFeedback(sol.productCompact, '99.9'), `decMul:${p.label}:fb`);
  }
  for (const p of DECIMAL_DIV_PRESETS) {
    const sol = solveDecimalDivision(p.dividend, p.divisor);
    sol.steps.forEach((st, idx) => {
      scan(st.promptTitle, `decDiv:${p.label}:s${idx}:title`);
      scan(st.promptTip, `decDiv:${p.label}:s${idx}:tip`);
      scan(st.narration, `decDiv:${p.label}:s${idx}:narration`);
      scan(getDecimalDivisionFeedback(st, 99), `decDiv:${p.label}:s${idx}:fb`);
    });
  }
  for (const p of POWER_SHIFT_PRESETS) {
    const sol = shiftByPowerOfTen(p.input, p.op, p.exp);
    scan(sol.narration, `pow10:${p.label}:narration`);
    buildPowerShiftSteps(sol).forEach((st, idx) => {
      scan(st.promptTitle, `pow10:${p.label}:s${idx}:title`);
      scan(st.promptTip, `pow10:${p.label}:s${idx}:tip`);
      scan(st.narration, `pow10:${p.label}:s${idx}:narration`);
      scan(getPowerStepFeedback(st, sol, '999'), `pow10:${p.label}:s${idx}:fb`);
    });
    scan(getPowerShiftFeedback(sol, '999'), `pow10:${p.label}:fb`);
  }
  for (const m of METRIC_PRESETS) {
    buildMetricSteps(m).forEach((st, idx) => {
      scan(st.promptTitle, `metric:${m.id}:s${idx}:title`);
      scan(st.promptTip, `metric:${m.id}:s${idx}:tip`);
      scan(st.narration, `metric:${m.id}:s${idx}:narration`);
      scan(getMetricStepFeedback(st, m, '999'), `metric:${m.id}:s${idx}:fb`);
    });
    scan(getMetricFeedback(m, '999'), `metric:${m.id}:fb`);
  }
  for (const pt of [{ x: 3, y: 5, label: 'A' }]) {
    buildPlotSteps(pt).forEach((st, idx) => {
      scan(st.promptTitle, `coord:plot:s${idx}:title`);
      scan(st.promptTip, `coord:plot:s${idx}:tip`);
      scan(st.narration, `coord:plot:s${idx}:narration`);
      scan(getStepCoordinateFeedback(st, 0), `coord:plot:s${idx}:fb`);
    });
    scan(getCoordinateFeedback(pt, { x: pt.y, y: pt.x }), 'coord:swapFb');
  }
  for (const sp of SHAPE_PRESETS) {
    buildShapeVertexSteps(sp).forEach((st, idx) => {
      scan(st.promptTitle, `coord:shape:${sp.id}:s${idx}:title`);
      scan(st.promptTip, `coord:shape:${sp.id}:s${idx}:tip`);
      scan(st.narration, `coord:shape:${sp.id}:s${idx}:narration`);
    });
  }
  for (const pat of PATTERN_PRESETS) {
    const { target } = getPatternNextPoint(pat);
    buildPatternNextSteps(pat).forEach((st, idx) => {
      scan(st.promptTitle, `coord:pat:${pat.id}:s${idx}:title`);
      scan(st.promptTip, `coord:pat:${pat.id}:s${idx}:tip`);
      scan(st.narration, `coord:pat:${pat.id}:s${idx}:narration`);
    });
    scan(getPatternFeedback(pat, target, { x: 0, y: 0 }), `coord:pat:${pat.id}:fb`);
  }

  // Word Problems representative coverage across K-5
  const wpSamples: WordProblemSpec[] = [
    { kind: 'box-division', dividend: 768, divisor: 24 },
    { kind: 'box-division', dividend: 145, divisor: 4 },
    { kind: 'whole-multiply', a: 34, b: 26 },
    { kind: 'fractions-division', sub: 'fair-share', a: 1, b: 4 },
    { kind: 'fractions-division', sub: 'whole-frac', w: 1, n: 2, d: 5 },
    { kind: 'fractions-ops', sub: 'area', aLabel: '1/2', bLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'scaling', startValue: '1', factorLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 1, unitDen: 4 },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 1, unitDen: 4 },
    { kind: 'powers-of-ten', sub: 'exponents', input: '4.5', op: 'mul', exp: 1, powerSymbol: '10¹' },
    { kind: 'powers-of-ten', sub: 'exponents', input: '1', op: 'div', exp: 0, powerSymbol: '10⁰' },
    { kind: 'decimals-place-value', sub: 'shift', input: '1', factorLabel: '× 10', shift: 1 },
    { kind: 'decimals-add-sub', op: 'add', a: '1.2', b: '0.8' },
    { kind: 'decimals-multiply', a: '1', b: '0.5' },
    { kind: 'decimals-divide', dividend: '1', divisor: '4' },
    { kind: 'fractions-unlike', op: 'add', aLabel: '1', bLabel: '1/2' },
    { kind: 'g3-equal-groups', groups: 1, size: 1, containerLabel: 'bags', itemLabel: 'apples' },
    { kind: 'g3-scaled-graphs', title: 'Books', scale: 5, categoryLabel: 'Grade 3', iconCount: 1, unitWord: 'books' },
    { kind: 'g3-area-multiplication', sub: 'tiling', rows: 1, cols: 1 },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 4, times: 3, unknown: 'total' },
    { kind: 'g1-add-sub-data', sub: 'within-10', op: 'add', a: 1, b: 2 },
    { kind: 'g2-number-line-ops', op: 'add', start: 25, change: 10 },
    { kind: 'gk-counting-10', sub: 'count', count: 1, itemWord: 'star' },
    { kind: 'gk-add-sub-stories', op: 'add', a: 1, b: 2, itemWord: 'apples' },
  ];
  wpSamples.forEach((wp, idx) => {
    const ctx = buildWordProblem(wp);
    scan(ctx.scenario, `wordProblems:${idx}:${wp.kind}:scenario`);
    scan(ctx.clueReason, `wordProblems:${idx}:${wp.kind}:clueReason`);
    ctx.cluePhrases.forEach((cp, j) => scan(cp, `wordProblems:${idx}:${wp.kind}:clue${j}`));
  });

  // Grade K engines
  for (const p of GK_COUNTING_PRESETS) {
    const sol = solveCounting10(p.count, p.arrangement, p.item, p.frameVariant);
    sol.steps.forEach((st, idx) => {
      scan(st.narration, `gkCounting:${p.id}:s${idx}:narration`);
      scan(st.promptTip, `gkCounting:${p.id}:s${idx}:tip`);
    });
    scan(getCounting10Feedback('0', p.count).message, `gkCounting:${p.id}:fb0`);
  }
  const cfSol = solveCountForward(1, 3);
  cfSol.steps.forEach((st, idx) => scan(st.narration, `gkCounting:cf:s${idx}`));
  scan(getCountForwardFeedback('99', cfSol).message, 'gkCounting:cf:fb');

  for (const p of GK_COMPARE_PRESETS) {
    const sol = solveCompareNumbers(p.a, p.b, p.itemA, p.itemB);
    sol.steps.forEach((st, idx) => scan(st.narration, `gkCompare:${p.id}:s${idx}`));
    scan(getCompareChoiceFeedback('same', sol).message, `gkCompare:${p.id}:fbChoice`);
    scan(getCompareNumericFeedback('0', Math.max(p.a, p.b), sol, 'greater').message, `gkCompare:${p.id}:fbNum`);
  }
  for (const sh of GK_FLAT_SHAPES) {
    buildGkShapeSteps(sh, 45).forEach((st, idx) => scan(st.narration, `gkFlat:${sh.id}:s${idx}`));
    scan(getFlatShapeChoiceFeedback('circle', sh).message, `gkFlat:${sh.id}:fbChoice`);
    scan(getFlatShapeCountFeedback('0', sh, 'sides').message, `gkFlat:${sh.id}:fbCount`);
  }
  for (const sc of GK_POSITION_SCENES) {
    buildGkPositionSteps(sc).forEach((st, idx) => scan(st.narration, `gkPos:${sc.id}:s${idx}`));
    scan(getPositionFeedback('above', sc).message, `gkPos:${sc.id}:fb`);
  }
  for (const pz of GK_SHAPE_PUZZLES) {
    buildGkPuzzleSteps(pz).forEach((st, idx) => scan(st.narration, `gkPuzzle:${pz.id}:s${idx}`));
    scan(getPuzzleCountFeedback('0', pz).message, `gkPuzzle:${pz.id}:fb`);
  }
  for (const p of GK_ADD_SUB_PRESETS) {
    const sol = solveGkAddSub(p.op, p.a, p.b, p.itemId);
    sol.steps.forEach((st, idx) => scan(st.narration, `gkAddSub:${p.id}:s${idx}`));
    scan(getGkAddSubFeedback('99', sol).message, `gkAddSub:${p.id}:fb`);
  }
  for (const p of GK_MAKE10_PRESETS) {
    const sol = solveGkMake10(p.op, p.whole, p.partA);
    sol.steps.forEach((st, idx) => scan(st.narration, `gkMake10:${p.id}:s${idx}`));
    scan(getGkMake10Feedback('99', sol).message, `gkMake10:${p.id}:fb`);
  }
  for (const p of GK_TEEN_PRESETS) {
    const sol = solveGkTeenNumber(p.kind, p.ones, p.start ?? 10, p.step ?? 1);
    sol.steps.forEach((st, idx) => scan(st.narration, `gkTeen:${p.id}:s${idx}`));
    scan(getGkTeenFeedback('99', sol).message, `gkTeen:${p.id}:fb`);
  }
  for (const sh of GK_SOLID_SHAPES) {
    buildGkSolidShapeSteps(sh.id).forEach((st, idx) => scan(st.narration, `gkSolid:${sh.id}:s${idx}`));
    scan(getGkSolidFaceCountFeedback('99', sh).message, `gkSolid:${sh.id}:fb`);
  }
  for (const mp of GK_MEASURE_COMPARE_PRESETS) {
    buildGkCompareSteps(mp).forEach((st, idx) => scan(st.narration, `gkMeas:${mp.id}:s${idx}`));
    scan(getGkChoiceFeedback(mp.labelA, mp.labelB, mp.summary).message, `gkMeas:${mp.id}:fb`);
  }
  for (const ss of GK_SORT_SETS) {
    scan(
      getGkSortCountFeedback(
        '99',
        ss.categories[0].count,
        ss.categories[0].label,
        ss.categories.slice(1).map((c) => c.count)
      ).message,
      `gkSort:${ss.id}:fb`
    );
  }

  // Grade 1 engines
  for (const p of WITHIN_10_PRESETS) {
    const sol = solveWithin10(p.op, p.a, p.b);
    sol.steps.forEach((st, idx) => scan(st.narration, `g1Within10:${p.id}:s${idx}`));
    scan(getWithin10Feedback('99', sol).message, `g1Within10:${p.id}:fb`);
  }
  for (const ds of G1_DATA_DATASETS) {
    const q = buildG1DataQuestion(ds, 'most');
    scan(q.prompt, `g1Data:${ds.id}:prompt`);
    scan(getG1DataFeedback('99', q).message, `g1Data:${ds.id}:fb`);
  }
  for (const p of STORY_BOND_PRESETS) {
    const sol = solveStoryBond(p.kind, p.whole, p.partA, p.partB, p.partC);
    sol.steps.forEach((st, idx) => scan(st.narration, `g1Story:${p.id}:s${idx}`));
    scan(getStoryBondFeedback('99', sol).message, `g1Story:${p.id}:fb`);
  }
  for (const b of BALANCE_EQ_PRESETS) {
    if (!b.missingSide || !b.missingSlot) continue;
    const balTarget = solveMissingBalanceNumber(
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
    scan(balTarget.narration, `g1Bal:${b.id}:narration`);
    scan(getBalanceEqFeedback('99', balTarget).message, `g1Bal:${b.id}`);
  }
  for (const p of G1_WITHIN20_PRESETS) {
    const sol = solveG1Within20(p.op, p.a, p.b);
    sol.steps.forEach((st, idx) => scan(st.narration, `g1Within20:${p.id}:s${idx}`));
    scan(getG1Within20Feedback('99', sol).message, `g1Within20:${p.id}:fb`);
  }
  for (const c of CHART120_SAMPLE_CASES) {
    const res = getChart120Neighbor(c.from, c.move);
    scan(res.explanation, `g1-chart120:${c.from}${c.move}:explanation`);
    res.steps.forEach((step) => {
      scan(step.narration, `g1-chart120:${c.from}${c.move}:s${step.stepNumber}:narration`);
      scan(step.promptTip, `g1-chart120:${c.from}${c.move}:s${step.stepNumber}:tip`);
    });
  }
  for (const p of NUMBERS_TO_99_PRESETS) {
    scan(getTensOnesFeedback('99', p.value, 'tens').message, `g1Num99:${p.value}:fb`);
  }
  for (const p of COMPARE_99_PRESETS) {
    const cmp = compareTwoDigit(p.a, p.b);
    scan(cmp.explanation, `g1Cmp99:${p.a}-${p.b}:explanation`);
    scan(getCompare99Feedback(cmp.symbol === '=' ? '<' : '=', p.a, p.b).message, `g1Cmp99:${p.a}-${p.b}:fb`);
  }
  for (const p of ADDING_100_PRESETS) {
    const sol = solveAddingWithin100(p.mode, p.a, p.b);
    sol.steps.forEach((st, idx) => scan(st.narration, `g1Add100:${p.id}:s${idx}`));
    scan(getAddingWithin100Feedback('999', sol).message, `g1Add100:${p.id}:fb`);
  }
  for (const p of ORDER_THREE_PRESETS) {
    buildOrderThreeDemoSteps(p.items, 'shortest-to-longest').forEach((st, idx) =>
      scan(st.narration, `g1LenOrd:${p.id}:s${idx}`)
    );
    scan(getLengthOrderFeedback(['A', 'B', 'C'], ['C', 'B', 'A']).message, `g1LenOrd:${p.id}:fb`);
  }
  for (const p of UNIT_CUBES_PRESETS) {
    buildUnitCubesDemoSteps(p.objectLabel, p.lengthCubes).forEach((st, idx) => scan(st.narration, `g1Cubes:${p.id}:s${idx}`));
    scan(getCubeMeasureFeedback('99', p.lengthCubes, 'aligned').message, `g1Cubes:${p.id}:fb`);
  }
  for (const p of G1_CLOCK_PRESETS) {
    buildG1TimeSteps(p.hour, p.minute).forEach((st, idx) => scan(st.narration, `g1Time:${p.id}:s${idx}`));
    scan(getG1TimeFeedback('1:00', p.hour, p.minute).message, `g1Time:${p.id}:fb`);
  }
  for (const p of G1_SHARES_PRESETS) {
    buildG1SharesSteps(p.shape, p.parts, p.shadedParts).forEach((st, idx) => scan(st.narration, `g1Shares:${p.id}:s${idx}`));
    scan(getG1SharesFeedback('0', p.parts, p.shadedParts).message, `g1Shares:${p.id}:fb`);
  }

  // Grade 2 engines
  for (const p of WITHIN_20_PRESETS) {
    const sol = solveWithin20(p.op, p.a, p.b);
    buildWithin20DemoSteps(sol).forEach((st, idx) => scan(st.narration, `g2Within20:${p.label}:s${idx}`));
    scan(getWithin20Feedback('99', sol).message, `g2Within20:${p.label}:fb`);
  }
  for (const ds of G2_GRAPH_DATASETS) {
    const q = buildG2GraphQuestion(ds, 'most');
    scan(q.prompt, `g2Data:${ds.id}:prompt`);
    scan(getUnscaledGraphFeedback('999', q).message, `g2Data:${ds.id}:fb`);
  }
  for (const p of ADD_SUB_100_PRESETS) {
    const sol = solveAddSub100(p.op, p.a, p.b);
    sol.steps.forEach((st, idx) => scan(st.narration, `g2Add100:${p.label}:s${idx}`));
    scan(getAddSub100Feedback('999', sol).message, `g2Add100:${p.label}:fb`);
  }
  for (const p of STORY_100_PRESETS) {
    scan(p.prompt, `g2Story100:${p.id}:prompt`);
    scan(getStory100Feedback('999', p).message, `g2Story100:${p.id}:fb`);
  }
  for (const p of MEASURE_PRESETS) {
    buildRulerDemoSteps(p.unit, p.length, p.startTick, p.label).forEach((st, idx) =>
      scan(st.narration, `g2Meas:${p.id}:s${idx}`)
    );
    scan(getRulerMeasureFeedback('99', p.length, p.unit, p.startTick).message, `g2Meas:${p.id}:fb`);
  }
  buildCompareLengthDemoSteps(
    MEASURE_PRESETS[0].unit,
    MEASURE_PRESETS[0].length,
    MEASURE_PRESETS[1].length,
    MEASURE_PRESETS[0].label,
    MEASURE_PRESETS[1].label
  ).forEach((st, idx) => scan(st.narration, `g2MeasCmp:s${idx}`));
  scan(
    getLengthCompareFeedback('99', MEASURE_PRESETS[0].length, MEASURE_PRESETS[1].length, MEASURE_PRESETS[0].unit).message,
    'g2MeasCmp:fb'
  );
  for (const ds of LENGTH_LINE_PLOT_DATASETS) {
    buildLinePlotDemoSteps(ds).forEach((st, idx) => scan(st.narration, `g2LP:${ds.id}:s${idx}`));
    scan(getLinePlotFeedback('99', 1, 'most-common').message, `g2LP:${ds.id}:fb`);
  }
  for (const p of G2_NUMBER_LINE_PRESETS) {
    const sol = solveNumberLineOp(p.op, p.start, p.change);
    sol.steps.forEach((st, idx) => scan(st.narration, `g2NL:${p.label}:s${idx}`));
    scan(getNumberLineFeedback('999', sol).message, `g2NL:${p.label}:fb`);
  }
  for (const p of PLACE_VALUE_1000_PRESETS) {
    buildPlaceValue1000DemoSteps(p.value).forEach((st, idx) => scan(st.narration, `g2PV1000:${p.value}:s${idx}`));
    scan(getPlaceValue1000Feedback('999', p.value, 'digit-value').message, `g2PV1000:${p.value}:fb`);
  }
  for (const p of SKIP_COUNT_PRESETS) {
    const seq = buildSkipCountSequence(p.start, p.step, 5, p.direction);
    buildSkipCountDemoSteps(seq).forEach((st, idx) => scan(st.narration, `g2Skip:${p.label}:s${idx}`));
    scan(getSkipCountFeedback('999', seq.values, 3, p.step).message, `g2Skip:${p.label}:fb`);
  }
  for (const p of COMPARE_1000_PRESETS) {
    buildCompare1000DemoSteps(p.a, p.b).forEach((st, idx) => scan(st.narration, `g2Cmp1000:${p.a}-${p.b}:s${idx}`));
    scan(getCompare1000Feedback('=', p.a, p.b).message, `g2Cmp1000:${p.a}-${p.b}:fb`);
  }
  for (const p of TIME_5MIN_PRESETS) {
    buildTime5MinDemoSteps(p.hour, p.minute, p.meridiem).forEach((st, idx) =>
      scan(st.narration, `g2Time:${p.label}:s${idx}`)
    );
    scan(getTime5MinFeedback('1:00', p.hour, p.minute).message, `g2Time:${p.label}:fb`);
  }
  for (const p of MONEY_PRESETS) {
    buildMoneyDemoSteps(p.coins).forEach((st, idx) => scan(st.narration, `g2Money:${p.id}:s${idx}`));
    scan(getMoneyFeedback('999', p.coins).message, `g2Money:${p.id}:fb`);
  }
  for (const p of G2_EQUAL_SHARES_PRESETS) {
    buildShapesSharesDemoSteps(p.shape, p.parts, p.shadedParts).forEach((st, idx) =>
      scan(st.narration, `g2Shares:${p.id}:s${idx}`)
    );
    scan(getEqualSharesFeedback('invalid', p.shareName, p.parts).message, `g2Shares:${p.id}:fb`);
  }
  for (const p of ADD_SUB_1000_PRESETS) {
    const sol = solveG2AddSub1000(p.op, p.a, p.b);
    sol.steps.forEach((st, idx) => scan(st.narration, `g2AS1000:${p.label}:s${idx}`));
    scan(getG2AddSub1000Feedback('999', sol).message, `g2AS1000:${p.label}:fb`);
  }
  buildOddEvenDemoSteps(7).forEach((st, idx) => scan(st.narration, `g2OddEven:7:s${idx}`));
  scan(getOddEvenFeedback('Even', 7).message, 'g2OddEven:7:fb');
  for (const p of ARRAY_25_PRESETS) {
    buildArray25DemoSteps(p.rows, p.cols).forEach((st, idx) => scan(st.narration, `g2Arr:${p.id}:s${idx}`));
    scan(getArray25Feedback('99', p.rows, p.cols).message, `g2Arr:${p.id}:fb`);
  }

  // Grade 3 engines
  for (const p of EQUAL_GROUPS_PRESETS) {
    const prob = buildEqualGroupsProblem(p.groups, p.size, p.theme);
    scan(prob.storyPrompt, `g3EG:${p.label}:story`);
    buildEqualGroupsDemoSteps(prob).forEach((st, idx) => scan(st.narration, `g3EG:${p.label}:s${idx}`));
    scan(getEqualGroupsFeedback(String(prob.groups + prob.size), prob.groups, prob.size).message, `g3EG:${p.label}:fb`);
  }
  for (const ds of SCALED_GRAPH_DATASETS) {
    const q = buildG3GraphQuestion(ds, 'read', 0);
    scan(q.prompt, `g3Graph:${ds.id}:prompt`);
    scan(getScaledGraphFeedback('999', q, ds.scale, 'picture').message, `g3Graph:${ds.id}:fb`);
    buildGraphDemoSteps(ds, q, 'picture').forEach((st, idx) => scan(st.narration, `g3Graph:${ds.id}:s${idx}`));
  }
  for (const d of CURATED_GRAPH_DEMOS) {
    const ds = SCALED_GRAPH_DATASETS.find((x) => x.id === d.datasetId) ?? SCALED_GRAPH_DATASETS[0];
    const q = buildG3GraphQuestion(ds, d.kind, d.catAIdx, d.catBIdx, d.graphType);
    buildGraphDemoSteps(ds, q, d.graphType).forEach((st, idx) => scan(st.narration, `g3GraphDemo:${d.label}:s${idx}`));
  }
  for (const p of G3_TILING_PRESETS) {
    const sol = solveTilingArea(p.rows, p.cols);
    buildTilingDemoSteps(sol).forEach((st, idx) => scan(st.narration, `g3Tile:${p.label}:s${idx}`));
    scan(getTilingFeedback('999', p.rows, p.cols).message, `g3Tile:${p.label}:fb`);
  }
  for (const p of G3_DISTRIBUTIVE_PRESETS) {
    const sol = solveDistributiveArea(p.rows, p.cols, p.splitCol);
    buildDistributiveDemoSteps(sol).forEach((st, idx) => scan(st.narration, `g3Dist:${p.label}:s${idx}`));
    scan(getDistributiveFeedback('999', p.rows, p.cols, p.splitCol).message, `g3Dist:${p.label}:fb`);
  }
  for (const p of G3_COMPOSITE_PRESETS) {
    const sol = solveCompositeLShape(p.outerRows, p.outerCols, p.cutRows, p.cutCols);
    buildCompositeDemoSteps(sol).forEach((st, idx) => scan(st.narration, `g3Comp:${p.label}:s${idx}`));
    scan(getCompositeFeedback('999', sol).message, `g3Comp:${p.label}:fb`);
  }
  for (const p of G3_ROUNDING_PRESETS) {
    const res = roundWithin1000(p.value, p.nearest);
    buildG3RoundingDemoSteps(p.value, p.nearest).forEach((st, idx) =>
      scan(st.narration, `g3Rnd:${p.value}:s${idx}`)
    );
    scan(getG3RoundingFeedback(res, '0').message, `g3Rnd:${p.value}:fb`);
  }
  for (const p of G3_ADD_PRESETS) {
    const sol = solveAddWithin1000(p.a, p.b);
    sol.steps.forEach((st, idx) => {
      scan(st.narration, `g3Add:${p.a}+${p.b}:s${idx}`);
      scan(getAddStepFeedback(st, '99').message, `g3Add:${p.a}+${p.b}:s${idx}:fb`);
    });
    scan(getAddSprintFeedback(sol, '0').message, `g3Add:${p.a}+${p.b}:sprint`);
  }
  for (const p of G3_SUB_PRESETS) {
    const sol = solveSubtractWithin1000(p.a, p.b);
    sol.steps.forEach((st, idx) => {
      scan(st.narration, `g3Sub:${p.a}-${p.b}:s${idx}`);
      scan(getSubStepFeedback(st, '99').message, `g3Sub:${p.a}-${p.b}:s${idx}:fb`);
    });
    scan(getSubSprintFeedback(sol, '0').message, `g3Sub:${p.a}-${p.b}:sprint`);
  }
  for (const p of FACT_FAMILY_PRESETS) {
    buildFactFamilyDemoSteps(p.factorA, p.factorB).forEach((st, idx) =>
      scan(st.narration, `g3FF:${p.factorA}x${p.factorB}:s${idx}`)
    );
  }
  for (const p of SHARE_GROUP_PRESETS) {
    const div = buildDivisionInterpretation(p.product, p.divisor, p.kind, p.theme);
    scan(div.multiplicationLink, `g3SG:${p.product}d${p.divisor}:mulLink`);
    scan(div.completedLink, `g3SG:${p.product}d${p.divisor}:compLink`);
    buildShareGroupDemoSteps(p.product, p.divisor, p.kind, p.theme).forEach((st, idx) =>
      scan(st.narration, `g3SG:${p.product}d${p.divisor}:s${idx}`)
    );
  }
  for (const p of UNKNOWN_FACTOR_PRESETS) {
    buildUnknownFactorDemoSteps(p.factorA, p.factorB, p.missing).forEach((st, idx) =>
      scan(st.narration, `g3UF:${p.factorA}x${p.factorB}:s${idx}`)
    );
    scan(
      getMultiplicationDivisionFeedback({
        userInput: '999',
        expected: p.factorB,
        product: p.factorA * p.factorB,
        knownValue: p.factorA,
        mode: 'unknown-factor',
        isFindingProduct: p.missing === 'product',
      }).message,
      `g3UF:${p.factorA}x${p.factorB}:fb`
    );
  }
  for (const p of G3_FRAC_NL_PRESETS) {
    buildG3FracNLSteps(p.num, p.den).forEach((st, idx) => scan(st.narration, `g3FracNL:${p.num}/${p.den}:s${idx}`));
    scan(checkNumberLineFractionAttempt(p.num, p.den, '1', '1').message, `g3FracNL:${p.num}/${p.den}:fb`);
  }
  for (const p of G3_FRAC_EQUIV_PRESETS) {
    buildG3FracEquivSteps(p.numA, p.denA, p.numB, p.denB).forEach((st, idx) =>
      scan(st.narration, `g3FracEq:${p.numA}/${p.denA}:s${idx}`)
    );
    scan(checkEquivalenceAttempt(p.numA, p.denA, '99', String(p.denB)).message, `g3FracEq:${p.numA}/${p.denA}:fb`);
  }
  for (const p of G3_FRAC_COMPARE_PRESETS) {
    buildG3FracCompareSteps(p.a, p.b).forEach((st, idx) => scan(st.narration, `g3FracCmp:${p.label}:s${idx}`));
    scan(checkG3CompareAttempt(p.a, p.b, '=').message, `g3FracCmp:${p.label}:fb`);
  }
  for (const p of G3_TIME_PRESETS) {
    const sol = solveElapsedTime(p.startHour, p.startMinute, p.elapsedMinutes);
    scan(checkTimeAnswer(sol.end, '12', '00').message, `g3Time:${p.label}:fbT`);
    scan(checkElapsedMinutesAnswer(sol.start, sol.end, p.elapsedMinutes, '999').message, `g3Time:${p.label}:fbE`);
  }
  scan(checkQuarterInchAnswer(10, '1', '1', '4', { isRuler: true }).message, 'g3Ruler:fb');
  for (const ds of G3_LINE_PLOT_DATASETS) {
    scan(ds.title, `g3LP:${ds.id}`);
  }
  for (const p of VOLUME_MASS_PRESETS) {
    buildMeasureSteps(p).forEach((st, idx) => scan(st.narration, `g3VM:${p.label}:s${idx}`));
    scan(checkMeasureAnswer(p.valueA, p.unit, '999', { op: p.op, valueA: p.valueA, valueB: p.valueB }).message, `g3VM:${p.label}:fb`);
  }
  for (const q of G3_QUADRILATERALS) {
    buildClassifyDemoSteps(q.id).forEach((st, idx) => scan(st.narration, `g3Quad:${q.id}:s${idx}`));
    scan(getQuadClassifyFeedback('rhombus', []).message, `g3Quad:${q.id}:fb`);
  }
  for (const p of PERIMETER_PRESETS) {
    buildPerimeterDemoSteps(p.kind, p.sides, p.missingIndex).forEach((st, idx) =>
      scan(st.narration, `g3Perim:${p.label}:s${idx}`)
    );
    scan(getPerimeterFeedback(p.sides, 999, p.kind).message, `g3Perim:${p.label}:fb`);
    scan(getMissingSideFeedback(p.sides.reduce((a, b) => a + b, 0), p.sides.slice(1), 999).message, `g3Perim:${p.label}:fbM`);
  }
  for (const p of RECT_COMPARE_PRESETS) {
    buildAreaPerimDemoSteps(p.rowsA, p.colsA, p.rowsB, p.colsB).forEach((st, idx) =>
      scan(st.narration, `g3AreaPerim:${p.label}:s${idx}`)
    );
    scan(
      getSameAreaPerimFeedback({ targetMetric: 'area', rows: p.rowsA, cols: p.colsA, guess: 999 }).message,
      `g3AreaPerim:${p.label}:fb`
    );
  }

  // Grade 4 engines
  for (const n of FACTOR_PRESETS) {
    buildFactorsDemoSteps(n).forEach((st, idx) => scan(st.narration, `g4Fac:${n}:s${idx}`));
    scan(getFactorCheckFeedback(n, n + 1).message, `g4Fac:${n}:fb`);
  }
  for (const n of PRIME_PRESETS) {
    scan(getPrimeClassificationFeedback(n, 'prime').message, `g4Prime:${n}:fb`);
  }
  for (const [a, b] of MULTIPLE_PAIR_PRESETS) {
    buildMultiplesDemoSteps(a, b).forEach((st, idx) => scan(st.narration, `g4Mult:${a}-${b}:s${idx}`));
    scan(getMultipleCheckFeedback(a, a + 1).message, `g4Mult:${a}-${b}:fb`);
  }
  for (const p of G4_FRAC_EQUIV_PRESETS) {
    buildG4FracEquivSteps(p.n, p.d, p.k).forEach((st, idx) => scan(st.narration, `g4Eq:${p.n}/${p.d}:s${idx}`));
    scan(checkEquivalentGuess(p.n, p.d, 99, p.d * p.k).message, `g4Eq:${p.n}/${p.d}:fb`);
  }
  for (const p of G4_BENCHMARK_PRESETS) {
    buildBenchmarkDemoSteps(p.n, p.d).forEach((st, idx) => scan(st.narration, `g4Bench:${p.n}/${p.d}:s${idx}`));
    scan(getBenchmarkCompareFeedback(p.n, p.d, '=').message, `g4Bench:${p.n}/${p.d}:fb`);
  }
  for (const p of G4_FRAC_COMPARE_PRESETS) {
    buildG4FracCompareSteps({ num: p.n1, den: p.d1 }, { num: p.n2, den: p.d2 }).forEach((st, idx) =>
      scan(st.narration, `g4FCmp:${p.n1}/${p.d1}:s${idx}`)
    );
    scan(
      getFractionCompareFeedback({ num: p.n1, den: p.d1 }, { num: p.n2, den: p.d2 }, '=').message,
      `g4FCmp:${p.n1}/${p.d1}:fb`
    );
  }
  for (const p of G4_ADD_SUB_PRESETS) {
    const sol = solveAddSub(p.op, p.aNum, p.bNum, p.den);
    scan(sol.equationLabel, `g4FOps:as:${p.label}:eq`);
    scan(
      checkFractionOpsAttempt(
        {
          tab: 'add-sub',
          op: p.op,
          w1: 0,
          n1: p.aNum,
          d: p.den,
          w2: 0,
          n2: p.bNum,
          expected: { num: sol.resultNum, den: sol.den },
        },
        { rawText: '99/99' }
      ).message,
      `g4FOps:as:${p.label}:fb`
    );
  }
  for (const p of G4_MIXED_PRESETS) {
    const sol = solveMixed(p.op, p.a, p.b);
    scan(sol.aLabel, `g4FOps:mix:${p.label}:aLabel`);
    scan(sol.bLabel, `g4FOps:mix:${p.label}:bLabel`);
  }
  for (const p of G4_WHOLE_TIMES_PRESETS) {
    const sol = solveWholeTimes(p.k, p.num, p.den);
    scan(sol.equationLabel, `g4FOps:wt:${p.label}:eq`);
  }
  for (const n of G4_WHOLE_PRESETS) {
    buildPlaceValueDemoSteps(n).forEach((st, idx) => scan(st.narration, `g4PV:${n}:s${idx}`));
    scan(getWholePlaceValueFeedback(n, '9').message, `g4PV:${n}:fb`);
  }
  for (const p of G4_ROUND_PRESETS) {
    const res = roundWholeNumber(p.value, p.roundTo);
    buildRoundWholeDemoSteps(p.value, p.roundTo).forEach((st, idx) => scan(st.narration, `g4Rnd:${p.value}:s${idx}`));
    scan(getWholeRoundingFeedback(res, '0').message, `g4Rnd:${p.value}:fb`);
  }
  for (const [a, b] of DECIMAL_PAIR_PRESETS) {
    const cmp = compareHundredthsDecimals(a, b);
    scan(getHundredthsCompareFeedback(cmp, '=').message, `g4DecCmp:${a}-${b}:fb`);
  }
  buildDecimalsDemoSteps(3, 45).forEach((st, idx) => scan(st.narration, `g4DecAdd:s${idx}`));
  scan(getTenthsHundredthsAddFeedback(3, 45, '99', '100').message, 'g4DecAdd:fb');
  for (const p of COMPARISON_PRESETS) {
    buildComparisonDemoSteps(p.base, p.times).forEach((st, idx) => scan(st.narration, `g4CmpM:${p.base}x${p.times}:s${idx}`));
    scan(buildComparisonStoryPrompt(p.base, p.times, 'total', 0), `g4CmpM:${p.base}x${p.times}:story`);
    scan(checkMultiplicativeComparisonGuess(p.base, p.times, 'total', 999).message, `g4CmpM:${p.base}x${p.times}:fb`);
  }
  for (const u of UNIT_CONVERSIONS) {
    buildConversionDemoSteps(u.id, u.defaultAmount, u.defaultMinor).forEach((st, idx) =>
      scan(st.narration, `g4Conv:${u.id}:s${idx}`)
    );
    scan(checkConversionGuess(u.id, u.defaultAmount, u.defaultMinor, 999).message, `g4Conv:${u.id}:fb`);
  }
  for (const p of [...MULT_1D_PRESETS, ...MULT_2D_PRESETS]) {
    const sol = p.b < 10 ? solveMultiply1d(p.a, p.b) : solveMultiply2d(p.a, p.b);
    buildMultiplyDemoSteps(sol).forEach((st, idx) => scan(st.narration, `g4Mul:${p.label}:s${idx}`));
    buildG4MultiplyAlgoSteps(sol).steps.forEach((st, idx) => {
      scan(st.narration, `g4MulAlgo:${p.label}:s${idx}`);
      scan(getG4MultiplyStepFeedback(st, 999), `g4MulAlgo:${p.label}:s${idx}:fb`);
    });
    scan(getG4MultiplyFeedback(sol.product, sol.product + 1), `g4Mul:${p.label}:fb`);
  }
  for (const p of DIV_1D_PRESETS) {
    const sol = solveDivide1d(p.dividend, p.divisor);
    sol.steps.forEach((st, idx) => {
      scan(st.narration, `g4Div:${p.label}:s${idx}`);
      scan(getDivisionStepFeedback(st, 999), `g4Div:${p.label}:s${idx}:fb`);
    });
    scan(getDivisionSprintFeedback(sol, 0, 0).message, `g4Div:${p.label}:sprint`);
  }
  for (const deg of PROTRACTOR_PRESETS) {
    buildProtractorDemoSteps(deg).forEach((st, idx) => scan(st.narration, `g4Ang:${deg}:s${idx}`));
    scan(getAngleMeasureFeedback(deg, 999).message, `g4Ang:${deg}:fb`);
  }
  for (const p of ANGLE_SUM_PRESETS) {
    const sol = solveAngleSum({ partA: p.partA, partB: p.partB, unknown: 'total', context: p.context });
    buildAngleSumDemoSteps({ partA: p.partA, partB: p.partB, unknown: 'total', context: p.context }).forEach((st, idx) =>
      scan(st.narration, `g4AngSum:${p.label}:s${idx}`)
    );
    scan(
      getAngleSumFeedback({
        total: sol.total,
        known: sol.partA,
        expected: sol.total,
        guess: 999,
        unknown: 'total',
      }).message,
      `g4AngSum:${p.label}:fb`
    );
  }
  for (const sh of G4_SHAPES) {
    buildShapesDemoSteps(sh.id).forEach((st, idx) => scan(st.narration, `g4Shp:${sh.id}:s${idx}`));
    scan(getShapeSymmetryFeedback(sh.id, 99).message, `g4Shp:${sh.id}:fb`);
  }
}

export function runNarrationAudit(): NarrationAuditReport {
  let checked = 0;
  const findings: NarrationFinding[] = [];

  const scan = (text: string | undefined, source: string) => {
    if (!text) return;
    checked += 1;
    findings.push(...inspectTextForNarrationIssues(text, source));
  };

  // 1. Exit Tickets across all 48 K-5 topics and 3 deterministic seeds (including choices + checkAnswer feedback)
  for (const topicMeta of EXIT_TICKET_TOPICS) {
    for (const seed of AUDIT_SEEDS) {
      const questions = generateExitTicket(topicMeta.id, 8, seed);
      for (const q of questions) {
        const src = `exit-ticket:${topicMeta.id}:${seed}:${q.id}`;
        scan(q.prompt, `${src}:prompt`);
        scan(q.hint, `${src}:hint`);
        q.choices?.forEach((c, i) => scan(c, `${src}:choice${i}`));

        const okRes = q.checkAnswer(q.expectedDisplay);
        scan(okRes.feedback, `${src}:checkOk`);

        const wrongInputs = getWrongSampleInputsForExitTicket(q.inputKind, q.expectedDisplay, q.choices);
        wrongInputs.forEach((w, idx) => {
          const wrongRes = q.checkAnswer(w);
          scan(wrongRes.feedback, `${src}:checkWrong${idx}`);
        });
      }
    }
  }

  // 2. Warm-Ups across Grades K-5 × Units 1-7 × all 4 routines (static + batch variations, WODB + visual)
  const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
  const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
  for (const g of grades) {
    for (const u of units) {
      for (const routine of WARM_UP_ROUTINES) {
        const prompts = getWarmUpPrompts(g, u, routine.id);
        for (const p of prompts) {
          scanWarmUpPrompt(p, 'warm-up-static', scan);
        }
        for (const seed of WARM_UP_SEEDS) {
          const batch = generateWarmUpBatch(g, u, routine.id, seed);
          for (const p of batch) {
            scanWarmUpPrompt(p, `warm-up-batch:${seed}`, scan);
          }
        }
      }
    }
  }

  // 3. All 48 unit worksheets across multiple seeds
  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of AUDIT_SEEDS) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      const src = `worksheet:${builder.id}:${seed}`;
      scan(spec.title, `${src}:title`);
      scan(spec.subtitle, `${src}:subtitle`);
      scan(spec.directions, `${src}:directions`);
      for (const prob of spec.problems) {
        scan(prob.prompt, `${src}:p${prob.id}:prompt`);
        scan(prob.stepsSummary, `${src}:p${prob.id}:steps`);
      }
    }
  }

  // 4. Spiral Review Packets across all 6 grades, unit combinations, and seeds
  for (const gradeEntry of GRADE_LIST) {
    for (const unitSet of REVIEW_PACKET_UNIT_SETS) {
      for (const seed of AUDIT_SEEDS) {
        const packet = generateReviewPacket({
          grade: gradeEntry.grade,
          units: unitSet,
          count: 8,
          seed,
        });
        const src = `review-packet:g${gradeEntry.grade}:${unitSet.join(',')}:${seed}`;
        scan(packet.title, `${src}:title`);
        scan(packet.subtitle, `${src}:subtitle`);
        scan(packet.directions, `${src}:directions`);
        for (const prob of packet.problems) {
          scan(prob.unitLabel, `${src}:${prob.id}:unitLabel`);
          scan(prob.prompt, `${src}:${prob.id}:prompt`);
          scan(prob.hint, `${src}:${prob.id}:hint`);
          prob.choices?.forEach((c, i) => scan(c, `${src}:${prob.id}:choice${i}`));
        }
      }
    }
  }

  // 5. Bilingual Math Glossary entries
  for (const entry of MATH_GLOSSARY_ENTRIES) {
    const src = `glossary:${entry.id}`;
    scan(entry.termEn, `${src}:termEn`);
    scan(entry.termEs, `${src}:termEs`);
    scan(entry.defEn, `${src}:defEn`);
    scan(entry.defEs, `${src}:defEs`);
    scan(entry.example, `${src}:example`);
  }

  // 5b. Curriculum unit titles, summaries, and studio descriptions
  for (const gradeEntry of GRADE_LIST) {
    const gradeMeta = CURRICULUM_BY_GRADE[gradeEntry.grade];
    const unitsForGrade = gradeMeta?.units ?? [];
    for (const unit of unitsForGrade) {
      const uSrc = `curriculum:g${gradeEntry.grade}:${unit.id}`;
      scan(unit.title, `${uSrc}:title`);
      scan(unit.summary, `${uSrc}:summary`);
      unit.studios.forEach((st, idx) => {
        scan(st.title, `${uSrc}:s${idx}:title`);
        scan(st.desc, `${uSrc}:s${idx}:desc`);
      });
    }
  }

  // 6. Studio math & diagnostic engines across src/math/*.ts
  auditStudioMathEngines(scan);

  const summaryByRule: Record<string, number> = {};
  for (const f of findings) {
    summaryByRule[f.rule] = (summaryByRule[f.rule] ?? 0) + 1;
  }

  return { checked, findings, summaryByRule };
}

function stripCommentsForScan(source: string): string {
  // Replace comment contents while preserving line numbers
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length));
}

const GRADE_IDENT_SRC = '(?:grade|gradeId|selectedGrade|targetGrade|parsedGrade|gradeNum|item\\.grade)';

export function scanFalsyZeroGradePatterns(
  sources: Record<string, string>
): FalsyZeroFinding[] {
  const findings: FalsyZeroFinding[] = [];
  const patterns: ReadonlyArray<{ id: string; regex: RegExp }> = [
    { id: 'falsy-if-grade', regex: new RegExp(`\\bif\\s*\\(\\s*${GRADE_IDENT_SRC}\\s*\\)`) },
    { id: 'falsy-not-grade', regex: new RegExp(`(?<![\\w$.])!\\s*${GRADE_IDENT_SRC}\\b`) },
    {
      id: 'falsy-ternary-grade',
      regex: new RegExp(`(?<![\\w$.])${GRADE_IDENT_SRC}\\s*\\?(?!\\s*\\.|\\s*:|\\?)`) ,
    },
    {
      id: 'falsy-or-grade',
      regex: new RegExp(`(?<!(?:===|!==|==|!=|<=|>=|[<>])\\s*)(?<![\\w$.])${GRADE_IDENT_SRC}\\s*\\|\\|`),
    },
    { id: 'g0-template-prefix', regex: new RegExp('`[^`]*\\bg\\$\\{\\s*' + GRADE_IDENT_SRC + '\\s*\\}-') },
  ];

  for (const [file, rawContent] of Object.entries(sources)) {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
    if (/\.test\.tsx?$/.test(file)) continue;
    const cleaned = stripCommentsForScan(rawContent);
    const lines = cleaned.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const windowPrev = lines.slice(Math.max(0, i - 3), i + 1).join('\n');
      for (const p of patterns) {
        if (!p.regex.test(line)) continue;
        if (p.id === 'g0-template-prefix') {
          // Skip internal warm-up ID strings (e.g. `id: \`g${grade}-u...\``) and branches already guarding grade === 0 / grade >= 1
          if (/^\s*id\s*:\s*`g\$\{\s*grade\s*\}-u/.test(line)) continue;
          if (/grade\s*===\s*0|grade\s*>=\s*1/.test(windowPrev)) continue;
        }
        findings.push({
          file,
          line: i + 1,
          pattern: p.id,
          excerpt: line.trim().slice(0, 140),
        });
      }
    }
  }

  return findings;
}

const RAW_SPEECH_LEAK_REGEX = /_{2,}|[●○■□▲★•→⇒|×÷−∠°⁰¹²³⁴⁵⁶⁷⁸⁹≤≥≠]|(?<!\d)1:1(?!\d)|\b(?:NaN|undefined|Infinity)\b|\[object Object\]/;
const SPANISH_ENGLISH_TTS_LEAK_REGEX =
  /\b(?:divided by|is less than or equal to|is greater than or equal to|is not equal to|is less than|is greater than|ordered pair|remainder|degrees?|to the \d+(?:st|nd|rd|th) power|square units?|cubic units?|equals|plus|minus)\b|\b\d+\s+(?:over|times)\s+\d+\b|\b(?:space\s+)?blank\b/i;

export interface SpeechHygieneFinding {
  source: string;
  leak: string;
  spoken: string;
}

const SPANISH_TOKEN_EDGE_CASES: ReadonlyArray<{
  id: string;
  input: string;
  expectContains: readonly string[];
}> = [
  { id: 'fraction-simple', input: 'Fracción 3/4 de taza.', expectContains: ['3 sobre 4'] },
  { id: 'mixed-number', input: 'Mide 2 1/2 pulgadas.', expectContains: ['2 y 1 sobre 2', 'pulgadas'] },
  { id: 'thousandth-decimal', input: 'El valor es 0.005.', expectContains: ['0.005'] },
  { id: 'angle-degrees', input: 'Un ángulo de 179° es obtuso.', expectContains: ['179 grados'] },
  { id: 'angle-notation', input: 'Mide el ∠ABC.', expectContains: ['ángulo ABC'] },
  { id: 'ordered-pair', input: 'Ubica el punto (3, 4).', expectContains: ['par ordenado 3 coma 4'] },
  { id: 'power-of-10', input: 'Calcula 10³.', expectContains: ['10 elevado a la 3'] },
  { id: 'fill-blank', input: 'Completa el valor: ____.', expectContains: ['espacio en blanco'] },
  { id: 'ratio-1-1', input: 'Una correspondencia 1:1.', expectContains: ['1 a 1'] },
  { id: 'unicode-mul', input: 'Resuelve 12 × 8.', expectContains: ['por'] },
  { id: 'unicode-div', input: 'Resuelve 904 ÷ 12.', expectContains: ['dividido entre'] },
  { id: 'unicode-minus', input: 'Resuelve 400 − 167.', expectContains: ['menos'] },
  { id: 'unicode-le', input: 'Compara 3 ≤ 5.', expectContains: ['es menor o igual que'] },
  { id: 'unicode-ge', input: 'Compara 8 ≥ 4.', expectContains: ['es mayor o igual que'] },
];

const SPANISH_WORD_PROBLEM_AND_EXIT_TICKET_SAMPLES: ReadonlyArray<{
  id: string;
  text: string;
}> = [
  {
    id: 'gk-count-es',
    text: 'Hay 7 manzanas y 3 peras. ¿Cuántas frutas hay en total? 7 + 3 = ____.',
  },
  {
    id: 'g1-bond-es',
    text: 'Elena tiene 14 fichas. Regala 6 fichas. ¿Cuántas le quedan? 14 − 6 = ____.',
  },
  {
    id: 'g2-time-es',
    text: 'El reloj marca las 10:35. ¿Cuántos minutos faltan para las 11:00?',
  },
  {
    id: 'g3-groups-es',
    text: 'Un equipo guarda 9 cajas con 8 balones cada una. Calcula 9 × 8 = ____.',
  },
  {
    id: 'g3-frac-es',
    text: 'Ubica la fracción 3/4 en la recta numérica entre 0 y 1.',
  },
  {
    id: 'g4-angle-es',
    text: 'El ∠ABC mide 179° y el ∠DEF mide 45°. ¿Cuál es mayor? Compara 179° > 45°.',
  },
  {
    id: 'g4-ineq-es',
    text: 'Verifica si 2/3 ≤ 3/4 o si 5/6 ≥ 1/2.',
  },
  {
    id: 'g5-div-es',
    text: 'Un cohete viaja 904 km en 12 horas: 904 ÷ 12 = 75 R 4.',
  },
  {
    id: 'g5-pow10-es',
    text: 'Multiplica 0.005 × 10² = ____ y convierte 500 cm a m.',
  },
  {
    id: 'g5-coord-es',
    text: 'En el plano de coordenadas, grafica el punto (3, 4) usando escala 1:1.',
  },
  {
    id: 'g5-volume-es',
    text: 'Un prisma mide 4 × 3 × 2 = 24 cu. units y su base mide 12 sq. units.',
  },
  {
    id: 'g5-mixed-es',
    text: 'Suma 2 1/2 + 3/4 = ____ usando fracciones equivalentes.',
  },
];

export function runSpanishSpeechHygieneAudit(): {
  checked: number;
  findings: SpeechHygieneFinding[];
} {
  let checked = 0;
  const findings: SpeechHygieneFinding[] = [];

  const checkEs = (text: string | undefined, source: string, expectContains?: readonly string[]) => {
    if (!text) return;
    checked += 1;
    const spoken = formatMathForSpeech(text, 'es');
    const rawLeak = RAW_SPEECH_LEAK_REGEX.exec(spoken);
    if (rawLeak) {
      findings.push({ source, leak: `raw:${rawLeak[0]}`, spoken: spoken.slice(0, 140) });
    }
    const enLeak = SPANISH_ENGLISH_TTS_LEAK_REGEX.exec(spoken);
    if (enLeak) {
      findings.push({ source, leak: `en-tts:${enLeak[0]}`, spoken: spoken.slice(0, 140) });
    }
    if (expectContains) {
      for (const expectedToken of expectContains) {
        if (!spoken.includes(expectedToken)) {
          findings.push({
            source,
            leak: `missing-es-token:${expectedToken}`,
            spoken: spoken.slice(0, 140),
          });
        }
      }
    }
  };

  for (const entry of MATH_GLOSSARY_ENTRIES) {
    checkEs(entry.termEs, `glossary-es:${entry.id}:termEs`);
    checkEs(entry.defEs, `glossary-es:${entry.id}:defEs`);
  }

  for (const edge of SPANISH_TOKEN_EDGE_CASES) {
    checkEs(edge.input, `speech-es-edge:${edge.id}`, edge.expectContains);
  }

  for (const sample of SPANISH_WORD_PROBLEM_AND_EXIT_TICKET_SAMPLES) {
    checkEs(sample.text, `speech-es-sample:${sample.id}`);
  }

  return { checked, findings };
}

export function runSpeechHygieneAudit(): { checked: number; findings: SpeechHygieneFinding[] } {
  let checked = 0;
  const findings: SpeechHygieneFinding[] = [];
  const check = (text: string | undefined, source: string) => {
    if (!text) return;
    checked += 1;
    const spoken = formatMathForSpeech(text, 'en');
    const m = RAW_SPEECH_LEAK_REGEX.exec(spoken);
    if (m) {
      findings.push({ source, leak: m[0], spoken: spoken.slice(0, 140) });
    }
  };

  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const qs = generateExitTicket(topicMeta.id, 6, 202601);
    for (const q of qs) {
      check(q.prompt, `exit-ticket:${topicMeta.id}:${q.id}:prompt`);
      check(q.hint, `exit-ticket:${topicMeta.id}:${q.id}:hint`);
    }
  }
  for (const builder of WORKSHEET_BUILDERS) {
    const spec = withSeededMathRandom(101, () => builder.build());
    for (const p of spec.problems) {
      check(p.prompt, `worksheet:${builder.id}:p${p.id}`);
    }
  }
  for (const g of [0, 1, 2, 3, 4, 5] as const) {
    for (const u of [1, 2, 3, 4, 5, 6, 7] as const) {
      for (const r of WARM_UP_ROUTINES) {
        for (const p of getWarmUpPrompts(g, u, r.id)) {
          check(p.stimulus, `warm-up:g${g}:u${u}:${p.id}:stimulus`);
        }
      }
    }
  }

  const esResult = runSpanishSpeechHygieneAudit();
  checked += esResult.checked;
  findings.push(...esResult.findings);

  return { checked, findings };
}

export interface ArticleInterpolationFinding {
  file: string;
  line: number;
  excerpt: string;
}

export function scanUnsafeArticleInterpolations(
  sources: Record<string, string>
): ArticleInterpolationFinding[] {
  const findings: ArticleInterpolationFinding[] = [];
  for (const [file, rawContent] of Object.entries(sources)) {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
    if (/\.test\.tsx?$/.test(file)) continue;
    if (/diagramAudit|narrationAudit|mathOracle|questionCraft|Svg\.tsx$/i.test(file)) continue;
    const cleaned = stripCommentsForScan(rawContent);
    const lines = cleaned.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!/(?<![A-Za-z_])(?:a|an)\s+\$\{/i.test(line)) continue;
      if (/withIndefiniteArticle|articlePhrase|arcR|largeArc|\bd=|\.path\(`M\s/.test(line)) continue;
      if (/(?:promptEs|defEs|termEs|titleEs|noteEs|textEs)\s*:/.test(line)) continue;
      findings.push({
        file,
        line: i + 1,
        excerpt: line.trim().slice(0, 140),
      });
    }
  }
  return findings;
}
