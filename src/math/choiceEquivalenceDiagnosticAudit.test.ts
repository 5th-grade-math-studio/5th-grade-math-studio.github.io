import { describe, expect, it } from 'vitest';
import { CURRICULUM_BY_GRADE, GRADE_LIST, getGradeRoutePrefix } from '../data/curriculum.ts';
import {
  bigintAbs,
  evaluateArithmeticExpr,
  parseComparisonToken,
  ratCmp,
  ratEq,
  ratFromDecimalStr,
  ratFromInt,
  ratFromMixedOrFrac,
  ratMul,
  ratToCanonicalString,
  ratToDecimalString,
  ratToMixedString,
  type BigRational,
} from './mathOracle.ts';

// Exit Ticket, Review Packet, Warm-Up
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from './exitTicket.ts';
import { generateReviewPacket, type ReviewUnitId } from './reviewPacket.ts';
import {
  WARM_UP_ROUTINES,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpUnitNumber,
} from './warmUp.ts';
import { generateWarmUpBatch } from './warmUpGenerator.ts';

// Fractions helper
import { fractionsEqual, parseFractionInput } from './fractions.ts';

// Kindergarten Sprints & Feedback
import { generateGkUnit1SprintProblem, getCountForwardFeedback, getCounting10Feedback } from './gkCounting10.ts';
import { generateGkUnit2SprintProblem, getCompareChoiceFeedback, getCompareNumericFeedback } from './gkCompareNumbers.ts';
import {
  generateGkUnit3SprintProblem,
  GK_FLAT_SHAPES,
  GK_POSITION_SCENES,
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getPositionFeedback,
  getPuzzleCountFeedback,
} from './gkFlatShapes.ts';
import { generateGkUnit4SprintProblem, getGkAddSubFeedback } from './gkAddSubStories.ts';
import { generateGkUnit5SprintProblem, getGkMake10Feedback } from './gkMake10.ts';
import { generateGkUnit6SprintProblem, getGkTeenFeedback } from './gkTeenNumbers.ts';
import {
  generateGkUnit7SprintProblem,
  getGkChoiceFeedback,
  getGkSolidFaceCountFeedback,
  getGkSortCountFeedback,
  GK_SOLID_SHAPES,
} from './gkSolidShapesMeasure.ts';

// Grade 1 Sprints & Feedback
import { generateG1Unit1SprintProblem, getG1DataFeedback, getWithin10Feedback } from './g1AddSubData.ts';
import { generateG1Unit2SprintProblem, getBalanceEqFeedback, getStoryBondFeedback } from './g1StoryProblems.ts';
import { generateG1Unit3SprintProblem, getG1Within20Feedback } from './g1Within20.ts';
import { generateG1Unit4SprintProblem, getCompare99Feedback, getTensOnesFeedback } from './g1NumbersTo99.ts';
import { generateG1Unit5SprintProblem, getAddingWithin100Feedback } from './g1AddingWithin100.ts';
import { generateG1Unit6SprintProblem, getCubeMeasureFeedback, getLengthOrderFeedback } from './g1LengthMeasurement.ts';
import { generateG1Unit7SprintProblem, getG1SharesFeedback, getG1TimeFeedback } from './g1GeometryTime.ts';

// Grade 2 Sprints & Feedback
import { generateG2Unit1SprintProblem, getUnscaledGraphFeedback, getWithin20Feedback } from './g2AddSubData.ts';
import { generateG2Unit2SprintProblem, getAddSub100Feedback, getStory100Feedback } from './g2AddSub100.ts';
import {
  generateG2Unit3SprintProblem,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
} from './g2MeasuringLength.ts';
import { generateG2Unit4SprintProblem, getNumberLineFeedback } from './g2NumberLineOps.ts';
import {
  generateG2Unit5SprintProblem,
  getCompare1000Feedback,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
} from './g2NumbersTo1000.ts';
import {
  generateG2Unit6SprintProblem,
  getEqualSharesFeedback,
  getMoneyFeedback,
  getTime5MinFeedback,
} from './g2GeometryTimeMoney.ts';
import {
  generateG2Unit7SprintProblem,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getOddEvenFeedback,
} from './g2AddSub1000Arrays.ts';

// Grade 3 Sprints & Feedback
import { generateEqualGroupsSprintProblem, getEqualGroupsFeedback } from './g3EqualGroups.ts';
import { generateScaledGraphSprintItem, getScaledGraphFeedback } from './g3ScaledGraphs.ts';
import {
  generateG3Unit2SprintProblem,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
  solveCompositeLShape,
} from './g3AreaMultiplication.ts';
import {
  generateG3Unit3SprintProblem,
  getAddSprintFeedback,
  getAddStepFeedback,
  getRoundingFeedback as getG3RoundingFeedback,
  getSubSprintFeedback,
  getSubStepFeedback,
  solveAddWithin1000,
  solveSubtractWithin1000,
} from './g3AddSub1000.ts';
import { generateG3Unit4SprintProblem, getMultiplicationDivisionFeedback } from './g3MultiplicationDivision.ts';
import {
  checkEquivalenceAttempt,
  checkG3CompareAttempt,
  checkNumberLineFractionAttempt,
  generateG3Unit5SprintProblem,
} from './g3FractionsNumberLine.ts';
import {
  checkElapsedMinutesAnswer,
  checkMeasureAnswer,
  checkQuarterInchAnswer,
  checkTimeAnswer,
  generateG3Unit6SprintProblem,
  parseQuarterInchInput,
} from './g3MeasurementTime.ts';
import {
  G3_QUADRILATERALS,
  generateG3Unit7SprintProblem,
  getMissingSideFeedback,
  getPerimeterFeedback,
  getQuadClassifyFeedback,
  getSameAreaPerimFeedback,
  QUAD_CATEGORIES,
} from './g3ShapesPerimeter.ts';

// Grade 4 Sprints & Feedback
import {
  generateG4Unit1SprintProblem,
  getFactorCheckFeedback,
  getMultipleCheckFeedback,
  getPrimeClassificationFeedback,
} from './g4FactorsMultiples.ts';
import {
  checkEquivalentGuess,
  generateG4Unit2SprintProblem,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
} from './g4FractionEquivalence.ts';
import { checkFractionOpsAttempt, generateG4Unit3SprintProblem } from './g4FractionOperations.ts';
import {
  compareWholeNumbers,
  generateG4Unit4SprintProblem,
  getHundredthsCompareFeedback,
  getTenthsHundredthsAddFeedback,
  getWholePlaceValueFeedback,
  getWholeRoundingFeedback,
  hundredthsEqual,
} from './g4PlaceValueDecimals.ts';
import {
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  generateG4Unit5SprintProblem,
} from './g4ComparisonMeasurement.ts';
import {
  buildG4MultiplyAlgoSteps,
  generateG4Unit6SprintProblem,
  getDivisionSprintFeedback,
  getDivisionStepFeedback as getG4DivisionStepFeedback,
  getG4MultiplyStepFeedback,
  getMultiplyDiagnosticFeedback as getG4MultiplyDiagnosticFeedback,
} from './g4MultiDigitOps.ts';
import {
  classifyAngle,
  generateG4Unit7SprintProblem,
  getAngleMeasureFeedback,
  getAngleSumFeedback,
  getShapeSymmetryFeedback,
} from './g4AnglesShapes.ts';

// Grade 5 Sprints & Guided Step Diagnostics
import {
  generateRandomComposite,
  generateRandomPrism,
  getCompositeDiagnosticFeedback,
  getVolumeDiagnosticFeedback,
  solveCompositePrism,
  solveSinglePrism,
} from './volume.ts';
import {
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
  buildAreaOpsSteps,
  buildScalingSteps,
  buildUnitDivSteps,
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
  buildWholeMultiplyAlgoSteps,
  generateRandomWholeMultiply,
  getWholeMultiplyFeedback,
  getWholeMultiplyStepFeedback,
  solveWholeMultiply,
} from './wholeMultiply.ts';
import {
  generateRandomDivisionProblem,
  getDivisionDiagnosticFeedback,
  getFractionRemainderFeedback,
  solveBoxDivision,
} from './boxDivision.ts';
import {
  decimalsEqual,
  generateCompareQuestion,
  generateIdentifyDigitQuestion,
  generateRoundQuestion,
  getDecimalCompareFeedback,
  getRoundingFeedback,
} from './decimalsPlaceValue.ts';
import { generateAddSubProblem, getAddSubDiagnosticFeedback, solveDecimalAddSub } from './decimalsAddSub.ts';
import { generateRandomUnlikeProblem, getUnlikeDiagnosticFeedback, solveUnlikeFractions } from './fractionsUnlike.ts';
import {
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
} from './powersOfTen.ts';
import {
  generateMultiplyProblem,
  getMultiplyDiagnosticFeedback as getDecMultiplyDiagnosticFeedback,
  solveAreaModelMultiply,
} from './decimalsMultiply.ts';
import { generateDecimalDivisionProblem, getDecimalDivisionFeedback, solveDecimalDivision } from './decimalsDivide.ts';
import {
  buildPatternNextSteps,
  buildPlotSteps,
  buildShapeVertexSteps,
  generateRandomPoint,
  getCoordinateFeedback,
  getPatternFeedback,
  getStepCoordinateFeedback,
  parseCoordPoint,
  PATTERN_PRESETS,
  SHAPE_PRESETS,
} from './coordinatePlane.ts';

// ---------------------------------------------------------------------------
// Deterministic RNG & Seeded Math.random Helper
// ---------------------------------------------------------------------------

function makeSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function withSeededMathRandom<T>(seed: number, fn: () => T): T {
  const originalRandom = Math.random;
  Math.random = makeSeededRng(seed);
  try {
    return fn();
  } finally {
    Math.random = originalRandom;
  }
}

const HUNDRED_SEEDS = Array.from({ length: 100 }, (_, i) => 100001 + i * 7919);

// ---------------------------------------------------------------------------
// Canonical Choice Key & Diagnostic Directionality Helpers
// ---------------------------------------------------------------------------

function canonicalChoiceKey(raw: string): string {
  const trimmed = raw.trim();
  const cmp = parseComparisonToken(trimmed);
  if (cmp) return `cmp:${cmp}`;

  // Pure fraction / mixed / decimal / integer check (do not treat comma-separated ordering lists as a single number)
  if (!trimmed.includes(',') || /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(trimmed)) {
    const rat = ratFromMixedOrFrac(trimmed);
    if (rat) {
      return `rat:${ratToCanonicalString(rat)}`;
    }
  }

  return `str:${trimmed.toLowerCase().replace(/\s+/g, ' ')}`;
}

function assertChoiceSetValid(
  choices: readonly string[],
  expected: string,
  context: string
): void {
  expect(choices.length, `${context}: choices.length >= 2`).toBeGreaterThanOrEqual(2);
  const keys = choices.map(canonicalChoiceKey);
  const uniqueKeys = new Set(keys);
  expect(
    uniqueKeys.size,
    `${context}: duplicate or equivalent choices found in [${choices.join(' | ')}] -> [${keys.join(' | ')}]`
  ).toBe(choices.length);

  const expectedKey = canonicalChoiceKey(expected);
  const matchingCount = keys.filter((k) => k === expectedKey).length;
  expect(
    matchingCount,
    `${context}: expected "${expected}" (${expectedKey}) matched ${matchingCount} choices in [${choices.join(' | ')}]`
  ).toBe(1);
}

function collectDiagnosticViolations(
  feedback: string,
  guessValue: BigRational | null,
  expectedValue: BigRational | null,
  context: string,
  options?: {
    operands?: BigRational[];
    isSwapped?: boolean;
    coordCtx?: { gx: number; gy: number; tx: number; ty: number };
    roundingCtx?: { input: BigRational; lower: BigRational; upper: BigRational; expected: BigRational };
  }
): string[] {
  const violations: string[] = [];
  const lower = feedback.toLowerCase();

  // 1. Directional truthfulness on scalar comparisons
  if (guessValue !== null && expectedValue !== null) {
    const cmp = ratCmp(guessValue, expectedValue);
    if (/\b(?:too big|too high|too large|goes over|too many zeros)\b/i.test(lower)) {
      if (cmp <= 0) {
        violations.push(
          `${context}: feedback claims too big/high/large/goes over/too many zeros, but guess (${ratToCanonicalString(guessValue)}) <= expected (${ratToCanonicalString(expectedValue)}). Feedback: "${feedback}"`
        );
      }
    }
    if (/\b(?:too small|too low)\b/i.test(lower) || /dropped\s+\d+\s+zero/i.test(lower)) {
      if (cmp >= 0) {
        violations.push(
          `${context}: feedback claims too small/low/dropped zero, but guess (${ratToCanonicalString(guessValue)}) >= expected (${ratToCanonicalString(expectedValue)}). Feedback: "${feedback}"`
        );
      }
    }
  }

  // 2. Coordinate directionality
  if (options?.coordCtx) {
    const { gx, gy, tx, ty } = options.coordCtx;
    if ((/\bx\s+(?:=\s*\d+\s+)?is too small\b/i.test(lower) || /\bfarther right\b/i.test(lower)) && !(gx < tx)) {
      violations.push(`${context}: feedback says x too small / move farther right, but gx=${gx}, tx=${tx}. "${feedback}"`);
    }
    if ((/\bx\s+(?:=\s*\d+\s+)?is too big\b/i.test(lower) || /\bmove left\b/i.test(lower)) && !(gx > tx)) {
      violations.push(`${context}: feedback says x too big / move left, but gx=${gx}, tx=${tx}. "${feedback}"`);
    }
    if ((/\by\s+(?:=\s*\d+\s+)?is too small\b/i.test(lower) || /\bhigher up\b/i.test(lower)) && !(gy < ty)) {
      violations.push(`${context}: feedback says y too small / move higher up, but gy=${gy}, ty=${ty}. "${feedback}"`);
    }
    if ((/\by\s+(?:=\s*\d+\s+)?is too big\b/i.test(lower) || /\blower down\b/i.test(lower)) && !(gy > ty)) {
      violations.push(`${context}: feedback says y too big / move lower down, but gy=${gy}, ty=${ty}. "${feedback}"`);
    }
  }

  // 3. Rounding directionality
  if (options?.roundingCtx) {
    const { input, lower: lo, upper: hi, expected: exp } = options.roundingCtx;
    if (/\bso round UP\b/i.test(feedback)) {
      if (!ratEq(exp, hi) || ratCmp(exp, input) < 0) {
        violations.push(
          `${context}: feedback says "round UP", but expected=${ratToCanonicalString(exp)}, upper=${ratToCanonicalString(hi)}, input=${ratToCanonicalString(input)}. "${feedback}"`
        );
      }
    }
    if (/\bso round DOWN\b/i.test(feedback)) {
      if (!ratEq(exp, lo) || ratCmp(exp, input) > 0) {
        violations.push(
          `${context}: feedback says "round DOWN", but expected=${ratToCanonicalString(exp)}, lower=${ratToCanonicalString(lo)}, input=${ratToCanonicalString(input)}. "${feedback}"`
        );
      }
    }
  }

  // 4. Operation-trap truthfulness (when two scalar operands are supplied)
  if (guessValue !== null && options?.operands && options.operands.length === 2) {
    const [a, b] = options.operands;
    const sum = { num: a.num * b.den + b.num * a.den, den: a.den * b.den };
    const diff = { num: bigintAbs(a.num * b.den - b.num * a.den), den: a.den * b.den };
    const prod = { num: a.num * b.num, den: a.den * b.den };

    if (/\b(?:you added|added instead)\b/i.test(lower)) {
      if (!ratEq(guessValue, sum)) {
        violations.push(
          `${context}: feedback claims "you added", but guess (${ratToCanonicalString(guessValue)}) != a+b (${ratToCanonicalString(sum)}). "${feedback}"`
        );
      }
    }
    if (/\b(?:you subtracted|subtracted instead)\b/i.test(lower)) {
      if (!ratEq(guessValue, diff)) {
        violations.push(
          `${context}: feedback claims "you subtracted", but guess (${ratToCanonicalString(guessValue)}) != |a-b| (${ratToCanonicalString(diff)}). "${feedback}"`
        );
      }
    }
    if (/\b(?:you multiplied|multiplied instead)\b/i.test(lower)) {
      if (!ratEq(guessValue, prod)) {
        violations.push(
          `${context}: feedback claims "you multiplied", but guess (${ratToCanonicalString(guessValue)}) != a*b (${ratToCanonicalString(prod)}). "${feedback}"`
        );
      }
    }
  }

  // 5. Swap truthfulness
  if (options?.isSwapped !== undefined && /\b(?:swapped|flipped)\b/i.test(lower)) {
    if (!options.isSwapped) {
      violations.push(`${context}: feedback claims swapped/flipped, but input was not swapped. "${feedback}"`);
    }
  }

  return violations;
}

function assertNoDiagnosticsViolations(violations: string[]): void {
  expect(violations, violations.slice(0, 20).join('\n')).toEqual([]);
}

function assertExactSortedSetEquality(
  actual: readonly string[],
  expected: readonly string[],
  context: string
): void {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  const missing = expected.filter((item) => !actualSet.has(item)).sort();
  const extra = actual.filter((item) => !expectedSet.has(item)).sort();
  expect(
    [...actual].sort(),
    `${context} mismatch — missing: [${missing.join(', ')}], extra: [${extra.join(', ')}]`
  ).toEqual([...expected].sort());
}

function deriveExpectedExitTicketTopicIds(): string[] {
  return Object.values(CURRICULUM_BY_GRADE).flatMap((curr) => {
    const routePrefix = getGradeRoutePrefix(curr.grade);
    const topicPrefix = routePrefix ? `${routePrefix.slice(1)}-` : '';
    return [`${topicPrefix}mixed`, ...curr.units.map((u) => `${topicPrefix}${u.id}`)];
  });
}

// ---------------------------------------------------------------------------
// R3 Pillar 1: Multiple-Choice Uniqueness (100-seed sweep)
// ---------------------------------------------------------------------------

describe('R3.1 Multiple-Choice Uniqueness (100-seed sweep)', () => {
  it('verifies all choice-based EXIT_TICKET_TOPICS across 100 seeds (choices >= 2, zero semantic duplicates, exactly 1 match)', () => {
    assertExactSortedSetEquality(
      EXIT_TICKET_TOPICS.map((t) => t.id),
      deriveExpectedExitTicketTopicIds(),
      'EXIT_TICKET_TOPICS vs CURRICULUM_BY_GRADE'
    );
    const choiceTopicsSeen = new Set<ExitTicketTopic>();

    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of HUNDRED_SEEDS) {
        const qs = generateExitTicket(meta.id, 6, seed);
        for (const q of qs) {
          if (q.inputKind !== 'choice') continue;
          choiceTopicsSeen.add(meta.id);
          const choices = q.choices ?? [];
          assertChoiceSetValid(
            choices,
            q.expectedDisplay,
            `ExitTicket ${meta.id} seed=${seed} id=${q.id} prompt="${q.prompt}"`
          );

          expect(
            q.checkAnswer(q.expectedDisplay).ok,
            `${meta.id} seed=${seed} expectedDisplay="${q.expectedDisplay}" rejected`
          ).toBe(true);

          const expectedKey = canonicalChoiceKey(q.expectedDisplay);
          for (const choice of choices) {
            if (canonicalChoiceKey(choice) !== expectedKey) {
              expect(
                q.checkAnswer(choice).ok,
                `${meta.id} seed=${seed} distractor "${choice}" accepted for expected "${q.expectedDisplay}"`
              ).toBe(false);
            }
          }
        }
      }
    }

    // Confirm all expected choice-based unit topics were encountered
    const expectedChoiceTopics: ExitTicketTopic[] = [
      'gk-unit-2',
      'gk-unit-3',
      'gk-unit-7',
      'g1-unit-2',
      'g1-unit-4',
      'g1-unit-6',
      'g1-unit-7',
      'g2-unit-5',
      'g2-unit-6',
      'g2-unit-7',
      'g3-unit-5',
      'g3-unit-7',
      'g4-unit-1',
      'g4-unit-2',
      'g4-unit-4',
      'g4-unit-7',
      'unit-3',
      'unit-5',
    ];
    for (const t of expectedChoiceTopics) {
      expect(choiceTopicsSeen.has(t), `Expected choice topic ${t} to emit choice items`).toBe(true);
    }
  });

  it('verifies ReviewPacket choice items across all 6 grades and 100 seeds', () => {
    const unitSets: ReviewUnitId[][] = [
      ['unit-1', 'unit-2', 'unit-3', 'unit-4'],
      ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
      ['unit-2', 'unit-3', 'unit-5', 'unit-7'],
    ];

    for (const curr of GRADE_LIST) {
      const grade = curr.grade;
      for (let i = 0; i < HUNDRED_SEEDS.length; i++) {
        const seed = HUNDRED_SEEDS[i];
        const units = unitSets[i % unitSets.length];
        const packet = generateReviewPacket({ grade, units, count: 8, seed });
        for (const p of packet.problems) {
          if (!p.choices) continue;
          assertChoiceSetValid(
            p.choices,
            p.expectedDisplay,
            `ReviewPacket grade=${grade} seed=${seed} id=${p.id} prompt="${p.prompt}"`
          );
        }
      }
    }
  });

  it('verifies all choice-based K-5 Sprint generators + g1LengthMeasurement order-three across 100 seeds', () => {
    // K Unit 2: gkCompareNumbers
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const pGrp = generateGkUnit2SprintProblem('compare-groups', rng);
      if (pGrp.kind === 'compare-groups-choice') {
        assertChoiceSetValid(['More', 'Fewer', 'Same'], pGrp.answer, `gkCompareNumbers groups seed=${seed}`);
        expect(getCompareChoiceFeedback(pGrp.answer, pGrp.solution, pGrp.spacedWiderB).ok).toBe(true);
        for (const c of ['More', 'Fewer', 'Same'].filter((x) => x.toLowerCase() !== pGrp.answer)) {
          expect(getCompareChoiceFeedback(c, pGrp.solution, pGrp.spacedWiderB).ok).toBe(false);
        }
      }
      const pNum = generateGkUnit2SprintProblem('compare-numerals', rng);
      if (pNum.kind === 'compare-numerals-symbol') {
        assertChoiceSetValid(['>', '<', '='], pNum.answer, `gkCompareNumbers symbol seed=${seed}`);
        expect(getCompareChoiceFeedback(pNum.answer, pNum.solution).ok).toBe(true);
        for (const c of ['>', '<', '='].filter((x) => x !== pNum.answer)) {
          expect(getCompareChoiceFeedback(c, pNum.solution).ok).toBe(false);
        }
      }
    }

    // K Unit 3: gkFlatShapes
    const flatChoices = GK_FLAT_SHAPES.map((s) => s.id);
    const posChoices = Array.from(new Set(GK_POSITION_SCENES.map((s) => s.positionWord)));
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const pShape = generateGkUnit3SprintProblem('flat-shapes', rng);
      if (pShape.kind === 'identify-shape') {
        assertChoiceSetValid(flatChoices, pShape.answer, `gkFlatShapes shape seed=${seed}`);
        expect(getFlatShapeChoiceFeedback(pShape.answer, pShape.shape, pShape.rotationDeg).ok).toBe(true);
        for (const c of flatChoices.filter((x) => x !== pShape.answer)) {
          expect(getFlatShapeChoiceFeedback(c, pShape.shape, pShape.rotationDeg).ok).toBe(false);
        }
      }
      const pPos = generateGkUnit3SprintProblem('position-puzzles', rng);
      if (pPos.kind === 'position') {
        assertChoiceSetValid(posChoices, pPos.answer, `gkFlatShapes position seed=${seed}`);
        expect(getPositionFeedback(pPos.answer, pPos.scene).ok).toBe(true);
        for (const c of posChoices.filter((x) => x !== pPos.answer)) {
          expect(getPositionFeedback(c, pPos.scene).ok).toBe(false);
        }
      }
    }

    // G1 Unit 2: g1StoryProblems (equal-balance true-false)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      for (let k = 0; k < 5; k++) {
        const p = generateG1Unit2SprintProblem('equal-balance', rng);
        if (p.kind === 'equal-balance' && p.eqKind === 'true-false' && p.evaluation) {
          assertChoiceSetValid(['True', 'False'], p.answer, `g1StoryProblems tf seed=${seed}`);
          expect(getBalanceEqFeedback(p.answer, p.evaluation).ok).toBe(true);
          const wrong = p.answer === 'true' ? 'false' : 'true';
          expect(getBalanceEqFeedback(wrong, p.evaluation).ok).toBe(false);
        }
      }
    }

    // G1 Unit 4: g1NumbersTo99 (compare)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      for (let k = 0; k < 5; k++) {
        const p = generateG1Unit4SprintProblem('tens-ones', rng);
        if (p.kind === 'compare') {
          assertChoiceSetValid(['<', '=', '>'], p.answer, `g1NumbersTo99 compare seed=${seed}`);
          expect(getCompare99Feedback(p.answer, p.a, p.b).ok).toBe(true);
          for (const c of ['<', '=', '>'].filter((x) => x !== p.answer)) {
            expect(getCompare99Feedback(c, p.a, p.b).ok).toBe(false);
          }
        }
      }
    }

    // G1 Unit 6: g1LengthMeasurement (order-three)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const p = generateG1Unit6SprintProblem('order-three', rng);
      expect(p.kind).toBe('order-three');
      if (p.kind === 'order-three') {
        const [a, b, c] = p.items.map((x) => x.id);
        expect(new Set([a, b, c]).size).toBe(3);
        expect(new Set(p.items.map((x) => x.lengthCubes)).size).toBe(3);
        const perms = [
          [a, b, c],
          [a, c, b],
          [b, a, c],
          [b, c, a],
          [c, a, b],
          [c, b, a],
        ];
        const expectedPerm = [...p.expectedIds];
        const permStrings = perms.map((pr) => pr.join(', '));
        assertChoiceSetValid(permStrings, expectedPerm.join(', '), `g1LengthMeasurement order-three seed=${seed}`);
        const okCount = perms.filter((pr) => getLengthOrderFeedback(pr, expectedPerm).ok).length;
        expect(okCount).toBe(1);
      }
    }

    // G1 Unit 7: g1GeometryTime (equal-shares)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      for (let k = 0; k < 5; k++) {
        const p = generateG1Unit7SprintProblem('shapes-shares', rng);
        if (p.kind === 'equal-shares') {
          assertChoiceSetValid(['Halves', 'Fourths'], p.answer, `g1GeometryTime shares seed=${seed}`);
          expect(getG1SharesFeedback(p.answer, p.parts, p.shadedParts).ok).toBe(true);
          const wrong = p.answer === 'halves' ? 'fourths' : 'halves';
          expect(getG1SharesFeedback(wrong, p.parts, p.shadedParts).ok).toBe(false);
        }
      }
    }

    // G2 Unit 5: g2NumbersTo1000 (compare)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const p = generateG2Unit5SprintProblem('compare', rng);
      if (p.kind === 'compare') {
        assertChoiceSetValid(['<', '=', '>'], p.answer, `g2NumbersTo1000 compare seed=${seed}`);
        expect(getCompare1000Feedback(p.answer, p.a, p.b).ok).toBe(true);
        for (const c of (['<', '=', '>'] as const).filter((x) => x !== p.answer)) {
          expect(getCompare1000Feedback(c, p.a, p.b).ok).toBe(false);
        }
      }
    }

    // G2 Unit 6: g2GeometryTimeMoney (equal-shares)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      for (let k = 0; k < 5; k++) {
        const p = generateG2Unit6SprintProblem('shapes-shares', rng);
        if (p.kind === 'shapes-shares' && p.subKind === 'equal-shares' && p.shareName && p.parts) {
          assertChoiceSetValid(['Halves', 'Thirds', 'Fourths'], p.answer, `g2GeometryTimeMoney shares seed=${seed}`);
          expect(getEqualSharesFeedback(p.answer, p.shareName, p.parts).ok).toBe(true);
          for (const c of ['halves', 'thirds', 'fourths'].filter((x) => x !== p.shareName)) {
            expect(getEqualSharesFeedback(c, p.shareName, p.parts).ok).toBe(false);
          }
        }
      }
    }

    // G2 Unit 7: g2AddSub1000Arrays (odd-even)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const p = generateG2Unit7SprintProblem('odd-even', rng);
      if (p.kind === 'odd-even') {
        assertChoiceSetValid(['Even', 'Odd'], p.answer, `g2AddSub1000Arrays odd-even seed=${seed}`);
        expect(getOddEvenFeedback(p.answer, p.n).ok).toBe(true);
        const wrong = p.answer === 'Even' ? 'Odd' : 'Even';
        expect(getOddEvenFeedback(wrong, p.n).ok).toBe(false);
      }
    }

    // G3 Unit 5: g3FractionsNumberLine (compare)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const p = generateG3Unit5SprintProblem('compare', rng);
      if (p.kind === 'compare') {
        assertChoiceSetValid(['<', '=', '>'], p.answer, `g3FractionsNumberLine compare seed=${seed}`);
        expect(checkG3CompareAttempt(p.a, p.b, p.answer).ok).toBe(true);
        for (const c of (['<', '=', '>'] as const).filter((x) => x !== p.answer)) {
          expect(checkG3CompareAttempt(p.a, p.b, c).ok).toBe(false);
        }
      }
    }

    // G3 Unit 7: g3ShapesPerimeter (quad-classify)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const p = generateG3Unit7SprintProblem('classify', rng);
      if (p.kind === 'quad-classify') {
        const expected = p.answer ? 'True' : 'False';
        assertChoiceSetValid(['True', 'False'], expected, `g3ShapesPerimeter quad-classify seed=${seed}`);
      }
    }

    // G4 Unit 1: g4FactorsMultiples (prime-check)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const p = generateG4Unit1SprintProblem('prime', rng);
      if (p.kind === 'prime-check') {
        assertChoiceSetValid(p.choices, p.answer, `g4FactorsMultiples prime-check seed=${seed}`);
        expect(getPrimeClassificationFeedback(p.target, p.answer).ok).toBe(true);
        const wrong = p.answer === 'prime' ? 'composite' : 'prime';
        expect(getPrimeClassificationFeedback(p.target, wrong).ok).toBe(false);
      }
    }

    // G4 Unit 2: g4FractionEquivalence (benchmark-sort & compare-pair)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const pBm = generateG4Unit2SprintProblem('benchmarks', rng);
      if (pBm.kind === 'benchmark-sort') {
        assertChoiceSetValid(['<', '=', '>'], pBm.answer, `g4FractionEquivalence benchmark seed=${seed}`);
        expect(getBenchmarkCompareFeedback(pBm.num, pBm.den, pBm.answer).ok).toBe(true);
        for (const c of (['<', '=', '>'] as const).filter((x) => x !== pBm.answer)) {
          expect(getBenchmarkCompareFeedback(pBm.num, pBm.den, c).ok).toBe(false);
        }
      }
      const pCmp = generateG4Unit2SprintProblem('compare', rng);
      if (pCmp.kind === 'compare-pair') {
        assertChoiceSetValid(['<', '=', '>'], pCmp.answer, `g4FractionEquivalence compare seed=${seed}`);
        expect(getFractionCompareFeedback(pCmp.a, pCmp.b, pCmp.answer).ok).toBe(true);
        for (const c of (['<', '=', '>'] as const).filter((x) => x !== pCmp.answer)) {
          expect(getFractionCompareFeedback(pCmp.a, pCmp.b, c).ok).toBe(false);
        }
      }
    }

    // G4 Unit 4: g4PlaceValueDecimals (whole-compare & decimal-compare)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      for (let k = 0; k < 5; k++) {
        const pW = generateG4Unit4SprintProblem('place-value', rng);
        if (pW.kind === 'whole-compare') {
          assertChoiceSetValid(['<', '=', '>'], pW.answer, `g4PlaceValueDecimals whole-compare seed=${seed}`);
          expect(compareWholeNumbers(pW.a, pW.b).relation).toBe(pW.answer);
        }
      }
      for (let k = 0; k < 4; k++) {
        const pD = generateG4Unit4SprintProblem('decimals', rng);
        if (pD.kind === 'decimal-compare') {
          assertChoiceSetValid(['<', '=', '>'], pD.answer, `g4PlaceValueDecimals decimal-compare seed=${seed}`);
          expect(getHundredthsCompareFeedback(pD.cmpResult, pD.answer).ok).toBe(true);
          for (const c of (['<', '=', '>'] as const).filter((x) => x !== pD.answer)) {
            expect(getHundredthsCompareFeedback(pD.cmpResult, c).ok).toBe(false);
          }
        }
      }
    }

    // G4 Unit 7: g4AnglesShapes (protractor-classify)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      for (let k = 0; k < 5; k++) {
        const p = generateG4Unit7SprintProblem('protractor', rng);
        if (p.kind === 'protractor-classify') {
          assertChoiceSetValid(p.choices, p.answer, `g4AnglesShapes protractor-classify seed=${seed}`);
          expect(classifyAngle(p.deg)).toBe(p.answer);
        }
      }
    }

    // G5 Unit 3: fractionsOps (scaling)
    for (const seed of HUNDRED_SEEDS) {
      withSeededMathRandom(seed, () => {
        const s = generateRandomScaling();
        const sol = solveScaling(s.startValue, s.factor);
        assertChoiceSetValid(['less', 'equal', 'greater'], sol.relation, `fractionsOps scaling seed=${seed}`);
        for (const c of ['less', 'equal', 'greater'] as const) {
          const fb = getScalingFeedback(sol, c);
          if (c === sol.relation) {
            expect(fb).toBe(sol.explanation);
          } else {
            expect(fb).not.toBe(sol.explanation);
          }
        }
      });
    }

    // G5 Unit 5: decimalsPlaceValue (compare)
    for (const seed of HUNDRED_SEEDS) {
      withSeededMathRandom(seed, () => {
        const q = generateCompareQuestion();
        assertChoiceSetValid(['<', '=', '>'], q.result.relation, `decimalsPlaceValue compare seed=${seed}`);
      });
    }
  });

  it('verifies all curated Warm-Ups + all (grade × unit) WODB generators across 100 seeds', () => {
    const checkWodbPrompt = (p: WarmUpPrompt, ctx: string) => {
      if (p.routine !== 'wodb') return;
      expect(p.wodbItems, `${ctx}: missing wodbItems`).toBeDefined();
      const items = p.wodbItems!;
      expect(items.length, `${ctx}: 4 items`).toBe(4);
      expect(items.map((x) => x.label)).toEqual(['A', 'B', 'C', 'D']);

      const displays = items.map((x) => x.display.trim());
      const reasons = items.map((x) => x.whyUnique.trim());
      expect(new Set(displays).size, `${ctx}: duplicate displays [${displays.join(' | ')}]`).toBe(4);
      expect(new Set(reasons).size, `${ctx}: duplicate whyUnique [${reasons.join(' | ')}]`).toBe(4);

      // Check numeric value uniqueness ONLY when whyUnique explicitly claims a unique evaluated numeric value
      const evals = items.map((item) => {
        const exprText = item.display
          .replace(/^[A-Z]:\s*/i, '')
          .replace(/\s*=\s*\?$/, '')
          .trim();
        return evaluateArithmeticExpr(exprText);
      });

      for (let i = 0; i < 4; i++) {
        const r = reasons[i];
        const val = evals[i];
        if (!val) continue;
        // Claims like "Only expression equal to 12." (without secondary qualifiers like "with a make-10 pair")
        const claimsUniqueValue =
          /\bonly\s+(?:one|expression|sum|difference|product|quotient|value|fraction|number|total|answer|pair)\s+(?:that\s+)?(?:equals?|equal\s+to|making|worth|with\s+value)\s+[\d.,/]+\s*[.)]?$/i.test(
            r.trim()
          );
        if (claimsUniqueValue) {
          const dupes = evals.filter((other, j) => j !== i && other !== null && ratEq(other, val));
          expect(
            dupes.length,
            `${ctx} item ${items[i].label} claims unique numeric value "${r}" (${ratToCanonicalString(val)}), but another item evaluates to the same value!`
          ).toBe(0);
        }
      }
    };

    // 1. All curated Warm-Ups across every grade × unit × routine in CURRICULUM_BY_GRADE
    const curriculumGrades = Object.values(CURRICULUM_BY_GRADE);
    const totalCurriculumUnits = curriculumGrades.reduce((sum, curr) => sum + curr.units.length, 0);
    let curatedCount = 0;

    for (const curr of curriculumGrades) {
      const g = curr.grade as WarmUpGrade;
      for (const unitDef of curr.units) {
        const unit = unitDef.unitNumber as WarmUpUnitNumber;
        for (const routine of WARM_UP_ROUTINES) {
          const list = getWarmUpPrompts(g, unit, routine.id);
          expect(
            list.length,
            `Expected >= 2 curated warm-up prompts for grade=${g} unit=${unit} routine=${routine.id}`
          ).toBeGreaterThanOrEqual(2);
          curatedCount += list.length;
          for (const p of list) {
            checkWodbPrompt(p, `Curated ${p.id}`);
          }
        }
      }
    }
    expect(curatedCount).toBeGreaterThanOrEqual(totalCurriculumUnits * WARM_UP_ROUTINES.length * 2);

    // 2. 100-seed sweep across all (grade × unit) WODB generators in CURRICULUM_BY_GRADE
    for (const curr of curriculumGrades) {
      const g = curr.grade as WarmUpGrade;
      for (const unitDef of curr.units) {
        const unit = unitDef.unitNumber as WarmUpUnitNumber;
        for (const seed of HUNDRED_SEEDS) {
          const batch = generateWarmUpBatch(g, unit, 'wodb', seed);
          expect(batch.length).toBeGreaterThanOrEqual(2);
          for (const p of batch) {
            checkWodbPrompt(p, `Generated g=${g} u=${unit} seed=${seed} id=${p.id}`);
          }
        }
      }
    }
  });
});

// ---------------------------------------------------------------------------
// R3 Pillar 2: Equivalent Student-Input Acceptance Matrix (100-seed sweep)
// ---------------------------------------------------------------------------

function promptRequiresCanonicalForm(prompt: string): boolean {
  return /\b(?:simplest\s+form|simplified\s+form|lowest\s+terms|with\s+denominator|missing\s+numerator|mixed\s+number\s+only|exact\s+decimal\s+places?)\b/i.test(
    prompt
  );
}

describe('R3.2 Equivalent Student-Input Acceptance Matrix (100-seed sweep)', () => {
  it('verifies ExitTicket equivalence acceptance across all registry-derived topics × 100 seeds', () => {
    assertExactSortedSetEquality(
      EXIT_TICKET_TOPICS.map((t) => t.id),
      deriveExpectedExitTicketTopicIds(),
      'EXIT_TICKET_TOPICS vs CURRICULUM_BY_GRADE'
    );
    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of HUNDRED_SEEDS) {
        const qs = generateExitTicket(meta.id, 5, seed);
        for (const q of qs) {
          const ctx = `ExitTicket ${meta.id} seed=${seed} id=${q.id} expected="${q.expectedDisplay}" prompt="${q.prompt}"`;
          expect(q.checkAnswer(q.expectedDisplay).ok, `${ctx}: exact`).toBe(true);
          expect(q.checkAnswer(`  ${q.expectedDisplay}  `).ok, `${ctx}: whitespace`).toBe(true);

          // Invalid/malformed rejections
          expect(q.checkAnswer('').ok, `${ctx}: empty rejected`).toBe(false);
          expect(q.checkAnswer('   ').ok, `${ctx}: spaces rejected`).toBe(false);
          expect(q.checkAnswer('12abc').ok, `${ctx}: 12abc rejected`).toBe(false);
          expect(q.checkAnswer('1/0').ok, `${ctx}: 1/0 rejected`).toBe(false);

          const constrained = promptRequiresCanonicalForm(q.prompt);

          if (q.inputKind === 'number') {
            const cleaned = q.expectedDisplay.replace(/,/g, '').trim();
            if (/^\d+$/.test(cleaned)) {
              const n = Number.parseInt(cleaned, 10);
              expect(q.checkAnswer(cleaned).ok, `${ctx}: no-comma`).toBe(true);
              if (n >= 1000) {
                expect(q.checkAnswer(n.toLocaleString('en-US')).ok, `${ctx}: with-comma`).toBe(true);
              }
            }
          } else if (q.inputKind === 'fraction') {
            const rat = ratFromMixedOrFrac(q.expectedDisplay);
            expect(rat, `${ctx}: parseable expected fraction`).not.toBeNull();
            if (rat && !constrained) {
              // Scaled 2x numerator/denominator
              const scaled2 = `${rat.num * 2n}/${rat.den * 2n}`;
              expect(q.checkAnswer(scaled2).ok, `${ctx}: scaled 2x "${scaled2}"`).toBe(true);

              // Improper <-> Mixed <-> Whole
              const imp = ratToCanonicalString(rat);
              const mix = ratToMixedString(rat);
              expect(q.checkAnswer(imp).ok, `${ctx}: improper "${imp}"`).toBe(true);
              expect(q.checkAnswer(mix).ok, `${ctx}: mixed "${mix}"`).toBe(true);
              if (rat.den === 1n) {
                expect(q.checkAnswer(`${rat.num * 4n}/4`).ok, `${ctx}: whole-as-fourths "${rat.num * 4n}/4"`).toBe(true);
              }
            }
          } else if (q.inputKind === 'decimal') {
            const rat = ratFromDecimalStr(q.expectedDisplay);
            expect(rat, `${ctx}: parseable expected decimal`).not.toBeNull();
            if (rat && !constrained) {
              const compact = ratToDecimalString(rat);
              if (compact !== null) {
                const withTrailingZero = compact.includes('.') ? `${compact}0` : `${compact}.0`;
                const withLeadingZero = `0${compact}`;
                // Skip if decimal precision cap of Grade 4 hundredths (2 decimal places) would reject 3+ decimal places
                const isG4Hundredths = meta.id === 'g4-unit-4' || (meta.id === 'g4-mixed' && q.id.startsWith('g4u4'));
                const trailingPlaces = (withTrailingZero.split('.')[1] ?? '').length;
                if (!isG4Hundredths || trailingPlaces <= 2) {
                  expect(q.checkAnswer(withTrailingZero).ok, `${ctx}: trailing zero "${withTrailingZero}"`).toBe(true);
                }
                expect(q.checkAnswer(withLeadingZero).ok, `${ctx}: leading zero "${withLeadingZero}"`).toBe(true);
                if (compact.startsWith('0.')) {
                  expect(q.checkAnswer(compact.slice(1)).ok, `${ctx}: leading dot "${compact.slice(1)}"`).toBe(true);
                }
              }
            }
          } else if (q.inputKind === 'pair') {
            const inner = q.expectedDisplay.replace(/[()]/g, '').trim();
            const [xStr, yStr] = inner.split(',').map((s) => s.trim());
            expect(q.checkAnswer(`(${xStr}, ${yStr})`).ok, `${ctx}: paren pair`).toBe(true);
            expect(q.checkAnswer(`${xStr}, ${yStr}`).ok, `${ctx}: bare pair`).toBe(true);
            expect(q.checkAnswer(` ${xStr} , ${yStr} `).ok, `${ctx}: spaced pair`).toBe(true);
          } else if (q.inputKind === 'time') {
            expect(q.checkAnswer('10:0').ok, `${ctx}: 10:0 rejected`).toBe(false);
          }
        }
      }
    }
  });

  it('verifies g3-unit-6 quarter-inch line plots (parseQuarterInchInput) and Sprint equivalence/rejection checkers', () => {
    // g3-unit-6 quarter-inch line plots equivalence matrix
    expect(parseQuarterInchInput('1 1/2')).toBe(6);
    expect(parseQuarterInchInput('1 2/4')).toBe(6);
    expect(parseQuarterInchInput('6/4')).toBe(6);
    expect(parseQuarterInchInput('3/2')).toBe(6);
    expect(parseQuarterInchInput('1')).toBe(4);
    expect(parseQuarterInchInput('4/4')).toBe(4);
    expect(parseQuarterInchInput('1/2')).toBe(2);
    expect(parseQuarterInchInput('2/4')).toBe(2);
    expect(parseQuarterInchInput('0')).toBe(0);
    expect(parseQuarterInchInput('0/4')).toBe(0);
    expect(parseQuarterInchInput('')).toBeNull();
    expect(parseQuarterInchInput('12abc')).toBeNull();
    expect(parseQuarterInchInput('1/0')).toBeNull();
    expect(parseQuarterInchInput('1/3')).toBeNull();

    // fractions.ts parseFractionInput + fractionsEqual
    expect(fractionsEqual(parseFractionInput('2/4')!, parseFractionInput('1/2')!)).toBe(true);
    expect(fractionsEqual(parseFractionInput('1 1/2')!, parseFractionInput('3/2')!)).toBe(true);
    expect(fractionsEqual(parseFractionInput('4/4')!, parseFractionInput('1')!)).toBe(true);
    expect(fractionsEqual(parseFractionInput('0/4')!, parseFractionInput('0')!)).toBe(true);
    expect(parseFractionInput('')).toBeNull();
    expect(parseFractionInput('1/0')).toBeNull();
    expect(parseFractionInput('12abc')).toBeNull();

    // g3FractionsNumberLine Sprint checkers (100 seeds)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const nl = generateG3Unit5SprintProblem('number-line', rng);
      if (nl.kind === 'number-line') {
        expect(checkNumberLineFractionAttempt(nl.num, nl.den, String(nl.num), String(nl.den)).ok).toBe(true);
        expect(
          checkNumberLineFractionAttempt(nl.num, nl.den, String(nl.num * 2), String(nl.den * 2)).ok
        ).toBe(true);
        expect(checkNumberLineFractionAttempt(nl.num, nl.den, '', String(nl.den)).ok).toBe(false);
        expect(checkNumberLineFractionAttempt(nl.num, nl.den, String(nl.num), '0').ok).toBe(false);
        expect(checkNumberLineFractionAttempt(nl.num, nl.den, '12abc', String(nl.den)).ok).toBe(false);
      }

      const eq = generateG3Unit5SprintProblem('equivalence', rng);
      if (eq.kind === 'equivalence') {
        expect(
          checkEquivalenceAttempt(eq.baseNum, eq.baseDen, String(eq.answerNum), String(eq.targetDen), {
            targetDen: eq.targetDen,
          }).ok
        ).toBe(true);
        expect(checkEquivalenceAttempt(eq.baseNum, eq.baseDen, '', String(eq.targetDen)).ok).toBe(false);
        expect(checkEquivalenceAttempt(eq.baseNum, eq.baseDen, '1', '0').ok).toBe(false);
      }
    }

    // g4FractionOperations Sprint checker (100 seeds)
    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);
      const pAdd = generateG4Unit3SprintProblem('add-sub', rng);
      if (pAdd.tab === 'add-sub') {
        const ctx = {
          tab: 'add-sub' as const,
          op: pAdd.op,
          w1: 0,
          n1: pAdd.aNum,
          d: pAdd.den,
          w2: 0,
          n2: pAdd.bNum,
          expected: pAdd.expected,
        };
        expect(checkFractionOpsAttempt(ctx, { rawText: pAdd.formattedAnswer }).ok).toBe(true);
        expect(checkFractionOpsAttempt(ctx, { rawText: `${pAdd.expected.num * 2}/${pAdd.expected.den * 2}` }).ok).toBe(
          true
        );
        expect(checkFractionOpsAttempt(ctx, { rawText: '' }).ok).toBe(false);
        expect(checkFractionOpsAttempt(ctx, { rawText: '1/0' }).ok).toBe(false);
        expect(checkFractionOpsAttempt(ctx, { rawText: '12abc' }).ok).toBe(false);
      }
    }

    // decimalsPlaceValue & powersOfTen & g4PlaceValueDecimals equivalence
    expect(decimalsEqual('0.5', '0.50')).toBe(true);
    expect(decimalsEqual('0.5', '.5')).toBe(true);
    expect(decimalsEqual('0.5', '00.5')).toBe(true);
    expect(decimalsEqual('0.5', ' 0.5 ')).toBe(true);
    expect(decimalsEqual('0.5', '12abc')).toBe(false);
    expect(decimalsEqual('0.5', '')).toBe(false);

    expect(hundredthsEqual('0.5', '0.50')).toBe(true);
    expect(hundredthsEqual('0.5', '.5')).toBe(true);
    expect(hundredthsEqual('0.5', '00.5')).toBe(true);
    expect(hundredthsEqual('0.5', ' 0.5 ')).toBe(true);
    expect(hundredthsEqual('0.5', '12abc')).toBe(false);
    expect(hundredthsEqual('0.5', '')).toBe(false);

    expect(exactNumericStringsEqual('1,200', '1200')).toBe(true);
    expect(exactNumericStringsEqual('1200', ' 1200 ')).toBe(true);
    expect(exactNumericStringsEqual('0.5', '0.50')).toBe(true);
    expect(exactNumericStringsEqual('0.5', '.5')).toBe(true);
    expect(exactNumericStringsEqual('0.5', '00.5')).toBe(true);
    expect(exactNumericStringsEqual('0.5', '12abc')).toBe(false);
    expect(exactNumericStringsEqual('0.5', '')).toBe(false);

    // coordinatePlane & time invalid checks
    expect(parseCoordPoint(' 3 ', ' 6 ').valid).toBe(true);
    expect(parseCoordPoint('', '6').valid).toBe(false);
    expect(parseCoordPoint('12abc', '6').valid).toBe(false);

    expect(checkTimeAnswer({ hour: 10, minute: 5 }, '10', '05').ok).toBe(true);
    expect(checkTimeAnswer({ hour: 10, minute: 0 }, '10', '00').ok).toBe(true);
    expect(checkTimeAnswer({ hour: 10, minute: 5 }, '', '05').ok).toBe(false);
    expect(checkTimeAnswer({ hour: 10, minute: 5 }, '10', 'abc').ok).toBe(false);
    expect(checkTimeAnswer({ hour: 10, minute: 5 }, '13', '05').ok).toBe(false);
    expect(checkTimeAnswer({ hour: 10, minute: 5 }, '10', '60').ok).toBe(false);

    // g3MeasurementTime & g4PlaceValueDecimals whole-number comma/invalid checks
    for (const seed of HUNDRED_SEEDS.slice(0, 20)) {
      const rng = makeSeededRng(seed);
      const p4 = generateG4Unit4SprintProblem('place-value', rng);
      if (p4.kind === 'whole-build') {
        const commaStr = p4.targetValue.toLocaleString('en-US');
        expect(getWholePlaceValueFeedback(p4.targetValue, commaStr).ok).toBe(true);
        expect(getWholePlaceValueFeedback(p4.targetValue, String(p4.targetValue)).ok).toBe(true);
        expect(getWholePlaceValueFeedback(p4.targetValue, ` ${p4.targetValue} `).ok).toBe(true);
        expect(getWholePlaceValueFeedback(p4.targetValue, '').ok).toBe(false);
        expect(getWholePlaceValueFeedback(p4.targetValue, '12abc').ok).toBe(false);
      }
      const p6 = generateG3Unit6SprintProblem('time', rng);
      if (p6.tab === 'time' && p6.kind === 'add-time') {
        expect(checkTimeAnswer(p6.expectedTime, String(p6.expectedTime.hour), String(p6.expectedTime.minute)).ok).toBe(true);
        expect(checkTimeAnswer(p6.expectedTime, '10', 'abc').ok).toBe(false);
        expect(checkTimeAnswer(p6.expectedTime, '', '').ok).toBe(false);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// R3 Pillar 3: Wrong-Answer Diagnostic Truthfulness & Directionality (100-seed)
// ---------------------------------------------------------------------------

function extractBinaryOperandsFromPrompt(prompt: string): [BigRational, BigRational] | null {
  // Skip 3+ operand expressions such as "2 + 8 + 8 = ?"
  if (/[\d.,]+\s*[+\-−×÷]\s*[\d.,]+\s*[+\-−×÷]\s*[\d.,]+/.test(prompt)) {
    return null;
  }
  const m = /([\d.,]+(?:\s+\d+\/\d+|\/\d+)?)\s*([+\-−×÷])\s*([\d.,]+(?:\s+\d+\/\d+|\/\d+)?)/.exec(prompt);
  if (!m) return null;
  const a = ratFromMixedOrFrac(m[1]);
  const b = ratFromMixedOrFrac(m[3]);
  if (!a || !b) return null;
  return [a, b];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsStandaloneToken(haystack: string, needle: string): boolean {
  const re = new RegExp(`(?:^|[^\\d.,/])${escapeRegExp(needle)}(?=$|[^\\d.,/])`);
  return re.test(haystack);
}

function isNeutralChoiceList(msg: string, choices: readonly string[]): boolean {
  const lower = msg.toLowerCase();
  return choices.every((c) => lower.includes(c.toLowerCase()));
}

describe('R3.3 Wrong-Answer Diagnostic Truthfulness & Directionality (100-seed sweep)', () => {
  it('audits all registry-derived EXIT_TICKET_TOPICS across 100 seeds for directional truthfulness, operation traps, swaps, and non-spoiler', () => {
    assertExactSortedSetEquality(
      EXIT_TICKET_TOPICS.map((t) => t.id),
      deriveExpectedExitTicketTopicIds(),
      'EXIT_TICKET_TOPICS vs CURRICULUM_BY_GRADE'
    );
    const violations: string[] = [];

    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of HUNDRED_SEEDS) {
        const qs = generateExitTicket(meta.id, 5, seed);
        for (const q of qs) {
          const ctx = `ExitTicket ${meta.id} seed=${seed} id=${q.id} prompt="${q.prompt}"`;
          const expRat = q.inputKind === 'number' || q.inputKind === 'decimal' || q.inputKind === 'fraction'
            ? ratFromMixedOrFrac(q.expectedDisplay)
            : null;
          const binaryOps = extractBinaryOperandsFromPrompt(q.prompt);

          // Probe list
          const probes: Array<{ raw: string; isSwapped?: boolean }> = [];
          if (q.inputKind === 'choice' && q.choices) {
            for (const c of q.choices) {
              if (canonicalChoiceKey(c) !== canonicalChoiceKey(q.expectedDisplay)) {
                probes.push({ raw: c });
              }
            }
          } else if (q.inputKind === 'pair') {
            const inner = q.expectedDisplay.replace(/[()]/g, '').trim();
            const [xs, ys] = inner.split(',').map((s) => s.trim());
            const tx = Number.parseInt(xs, 10);
            const ty = Number.parseInt(ys, 10);
            if (Number.isInteger(tx) && Number.isInteger(ty)) {
              if (tx !== ty) probes.push({ raw: `${ty}, ${tx}`, isSwapped: true });
              if (tx > 0) probes.push({ raw: `${tx - 1}, ${ty}` });
              probes.push({ raw: `${tx + 1}, ${ty}` });
              if (ty > 0) probes.push({ raw: `${tx}, ${ty - 1}` });
              probes.push({ raw: `${tx}, ${ty + 1}` });
              probes.push({ raw: '0, 0' });
            }
          } else if (q.inputKind === 'time') {
            probes.push({ raw: '12:59' }, { raw: '1:01' });
          } else if (expRat !== null) {
            if (q.inputKind === 'fraction') {
              const rawFrac = /^(\d+)\s*\/\s*(\d+)$/.exec(q.expectedDisplay.trim());
              if (rawFrac) {
                const n = Number.parseInt(rawFrac[1], 10);
                const d = Number.parseInt(rawFrac[2], 10);
                if (n !== d && n > 0) probes.push({ raw: `${d}/${n}`, isSwapped: true });
              }
              probes.push({ raw: '0' }, { raw: '99/100' }, { raw: '1/99' }, { raw: '999999' });
              if (expRat.den === 1n) {
                if (expRat.num > 0n) probes.push({ raw: String(expRat.num - 1n) });
                probes.push({ raw: String(expRat.num + 1n) });
              }
            } else if (q.inputKind === 'decimal') {
              const nNum = Number.parseFloat(q.expectedDisplay.replace(/,/g, ''));
              if (Number.isFinite(nNum)) {
                if (nNum >= 1) probes.push({ raw: String(Math.floor(nNum) - 1) });
                probes.push({ raw: String(Math.ceil(nNum) + 1) });
                const times10 = ratMul(expRat, ratFromInt(10));
                const times10Str = ratToDecimalString(times10);
                if (times10Str) probes.push({ raw: times10Str });
              }
              probes.push({ raw: '0' }, { raw: '999.99' });
            } else {
              // number
              if (expRat.num > 0n) probes.push({ raw: String(expRat.num - 1n) });
              probes.push({ raw: String(expRat.num + 1n) }, { raw: '0' }, { raw: '999999' });
              if (expRat.num >= 10n) {
                probes.push({ raw: String(expRat.num * 10n) });
                probes.push({ raw: String(expRat.num / 10n) });
              }
            }

            if (binaryOps) {
              const [a, b] = binaryOps;
              const addV = ratToDecimalString({ num: a.num * b.den + b.num * a.den, den: a.den * b.den });
              const subV = ratToDecimalString({ num: bigintAbs(a.num * b.den - b.num * a.den), den: a.den * b.den });
              const mulV = ratToDecimalString({ num: a.num * b.num, den: a.den * b.den });
              if (addV) probes.push({ raw: addV });
              if (subV) probes.push({ raw: subV });
              if (mulV) probes.push({ raw: mulV });
            }
          }

          // Extract rounding context if prompt is a rounding prompt
          let roundingCtx:
            | { input: BigRational; lower: BigRational; upper: BigRational; expected: BigRational }
            | undefined;
          const rndM = /Round ([\d,]+(?:\.\d+)?) to the nearest (10|100|1,000|10,000|100,000|tenth|hundredth)/i.exec(
            q.prompt
          );
          if (rndM && expRat !== null) {
            const inp = ratFromDecimalStr(rndM[1]);
            const placeStr =
              rndM[2].toLowerCase() === 'tenth'
                ? '0.1'
                : rndM[2].toLowerCase() === 'hundredth'
                  ? '0.01'
                  : rndM[2].replace(/,/g, '');
            const placeRat = ratFromDecimalStr(placeStr);
            if (inp && placeRat) {
              const scaledNum = (inp.num * placeRat.den) / (inp.den * placeRat.num);
              const lower = ratMul({ num: scaledNum, den: 1n }, placeRat);
              const upper = ratMul({ num: scaledNum + 1n, den: 1n }, placeRat);
              roundingCtx = { input: inp, lower, upper, expected: expRat };
              const loStr = ratToDecimalString(lower);
              const hiStr = ratToDecimalString(upper);
              if (loStr && !ratEq(lower, expRat)) probes.push({ raw: loStr });
              if (hiStr && !ratEq(upper, expRat)) probes.push({ raw: hiStr });
            }
          }

          for (const probe of probes) {
            const res = q.checkAnswer(probe.raw);
            if (res.ok) continue;

            // Non-spoiler check matching exitTicket.test.ts contract
            const isSingleDigit = /^\d$/.test(q.expectedDisplay);
            if (q.inputKind === 'choice' && q.choices) {
              if (!isNeutralChoiceList(res.feedback, q.choices)) {
                if (
                  q.expectedDisplay.length > 1 &&
                  res.feedback.toLowerCase().includes(q.expectedDisplay.toLowerCase())
                ) {
                  violations.push(
                    `${ctx}: wrong-choice feedback for "${probe.raw}" leaked "${q.expectedDisplay}": "${res.feedback}"`
                  );
                }
              }
            } else if (!isSingleDigit && q.inputKind !== 'pair' && q.inputKind !== 'time') {
              // Check standalone token spoiler (excluding numbers already appearing verbatim as prompt parameters/ranges/scales)
              const cleanFeedback = res.feedback
                .replace(/\b0\s*[–-]\s*10\b/g, ' ')
                .replace(/×\s*10\b/g, ' ')
                .replace(/\bnearest\s+(?:10|100|1,000|10,000|100,000)\b/gi, ' ');
              const inPrompt = containsStandaloneToken(q.prompt, q.expectedDisplay);
              const leakedStandalone = containsStandaloneToken(cleanFeedback, q.expectedDisplay);
              const leakedExplicitEq = new RegExp(`=\\s*${escapeRegExp(q.expectedDisplay)}(?=$|[^\\d.,/])`).test(
                res.feedback
              );
              if ((leakedStandalone && !inPrompt) || leakedExplicitEq) {
                violations.push(
                  `${ctx}: wrong feedback for "${probe.raw}" leaked "${q.expectedDisplay}": "${res.feedback}"`
                );
              }
            }

            let coordCtx: { gx: number; gy: number; tx: number; ty: number } | undefined;
            if (q.inputKind === 'pair') {
              const eParts = q.expectedDisplay.replace(/[()]/g, '').split(',').map((s) => Number.parseInt(s.trim(), 10));
              const gParts = probe.raw.replace(/[()]/g, '').split(',').map((s) => Number.parseInt(s.trim(), 10));
              if (eParts.length === 2 && gParts.length === 2 && !gParts.some(Number.isNaN)) {
                coordCtx = { gx: gParts[0], gy: gParts[1], tx: eParts[0], ty: eParts[1] };
              }
            }

            const guessRat =
              q.inputKind === 'number' || q.inputKind === 'decimal' || q.inputKind === 'fraction'
                ? ratFromMixedOrFrac(probe.raw)
                : null;

            violations.push(
              ...collectDiagnosticViolations(res.feedback, guessRat, expRat, `${ctx} probe="${probe.raw}"`, {
                operands: binaryOps ?? undefined,
                isSwapped: probe.isSwapped,
                coordCtx,
                roundingCtx,
              })
            );
          }
        }
      }
    }

    assertNoDiagnosticsViolations(violations);
  });

  it('audits all K-5 Sprint diagnostic feedback functions across 100 seeds', () => {
    const violations: string[] = [];

    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);

      // K Unit 1: gkCounting10
      {
        const p1 = generateGkUnit1SprintProblem('count-10', rng);
        if (p1.kind === 'count-objects') {
          const exp = p1.solution.count;
          for (const g of [Math.max(1, exp - 1), exp + 1, 0]) {
            if (g === exp) continue;
            const fb = getCounting10Feedback(String(g), exp);
            if (!fb.ok) {
              violations.push(
                ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `gkU1 count seed=${seed} g=${g}`)
              );
            }
          }
        } else if (p1.kind === 'count-forward') {
          const exp = p1.forwardSolution.target;
          for (const g of [p1.forwardSolution.start, Math.max(1, exp - 1), exp + 1]) {
            if (g === exp) continue;
            const fb = getCountForwardFeedback(String(g), p1.forwardSolution);
            if (!fb.ok) {
              violations.push(
                ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `gkU1 fwd seed=${seed} g=${g}`)
              );
            }
          }
        }
      }

      // K Unit 2: gkCompareNumbers
      {
        const p2 = generateGkUnit2SprintProblem('compare-numerals', rng);
        if (p2.kind === 'compare-greater-number') {
          const exp = Number(p2.answer);
          const other = exp === p2.solution.greaterValue ? p2.solution.lesserValue : p2.solution.greaterValue;
          for (const g of [other, Math.max(0, exp - 1), exp + 1]) {
            if (g === exp) continue;
            const fb = getCompareNumericFeedback(String(g), exp, p2.solution, p2.targetKind);
            if (!fb.ok) {
              violations.push(
                ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `gkU2 num seed=${seed} g=${g}`)
              );
            }
          }
        }
      }

      // K Unit 3: gkFlatShapes
      {
        const p3 = generateGkUnit3SprintProblem('all', rng);
        if (p3.kind === 'count-sides') {
          const exp = Number(p3.answer);
          for (const g of [Math.max(0, exp - 1), exp + 1, 1]) {
            if (g === exp) continue;
            const fb = getFlatShapeCountFeedback(String(g), p3.shape, p3.attribute);
            if (!fb.ok) {
              violations.push(
                ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `gkU3 count seed=${seed} g=${g}`)
              );
            }
          }
        } else if (p3.kind === 'puzzle-count') {
          const exp = Number(p3.answer);
          const fb = getPuzzleCountFeedback(String(exp + 1), p3.puzzle);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp + 1), ratFromInt(exp), `gkU3 puz seed=${seed}`)
          );
        }
      }

      // K Unit 4, 5, 6, 7
      {
        const p4 = generateGkUnit4SprintProblem('all', rng);
        const exp4 = p4.solution.answer;
        for (const g of [
          p4.solution.op === 'add' ? Math.abs(p4.solution.a - p4.solution.b) : p4.solution.a + p4.solution.b,
          Math.max(0, exp4 - 1),
          exp4 + 1,
        ]) {
          if (g === exp4) continue;
          const fb = getGkAddSubFeedback(String(g), p4.solution);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp4), `gkU4 seed=${seed} g=${g}`, {
              operands: [ratFromInt(p4.solution.a), ratFromInt(p4.solution.b)],
            })
          );
        }

        const p5 = generateGkUnit5SprintProblem('all', rng);
        const exp5 = p5.solution.answer;
        for (const g of [p5.solution.whole, p5.solution.whole + p5.solution.partA, Math.max(0, exp5 - 1), exp5 + 1]) {
          if (g === exp5) continue;
          const fb = getGkMake10Feedback(String(g), p5.solution);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp5), `gkU5 seed=${seed} g=${g}`)
          );
        }

        const p6 = generateGkUnit6SprintProblem('all', rng);
        const exp6 = p6.solution.answer;
        for (const g of [p6.solution.ones, p6.solution.teenNumber, Math.max(0, exp6 - 1), exp6 + 1]) {
          if (g === exp6) continue;
          const fb = getGkTeenFeedback(String(g), p6.solution);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp6), `gkU6 seed=${seed} g=${g}`)
          );
        }

        const p7 = generateGkUnit7SprintProblem('all', rng);
        if (p7.kind === 'solid-faces' && p7.shapeId) {
          const shape = GK_SOLID_SHAPES.find((s) => s.id === p7.shapeId)!;
          const fb = getGkSolidFaceCountFeedback(String(shape.flatFaces + 1), shape);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(shape.flatFaces + 1),
              ratFromInt(shape.flatFaces),
              `gkU7 solid seed=${seed}`
            )
          );
        } else if (p7.kind === 'sort-count' && p7.sortSet && p7.targetCategoryIdx !== undefined) {
          const exp = Number(p7.answer);
          const others = p7.sortSet.categories.filter((_, idx) => idx !== p7.targetCategoryIdx).map((c) => c.count);
          const fb = getGkSortCountFeedback(
            String(exp + 1),
            exp,
            p7.sortSet.categories[p7.targetCategoryIdx].label,
            others
          );
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp + 1), ratFromInt(exp), `gkU7 sort seed=${seed}`)
          );
        }
        expect(getGkChoiceFeedback('Cube', 'Sphere', 'Check faces').ok).toBe(false);
      }

      // G1 Unit 1..7
      {
        const g1u1 = generateG1Unit1SprintProblem('all', rng);
        if (g1u1.kind === 'within-10') {
          const exp = g1u1.solution.answer;
          for (const g of [Math.max(0, exp - 1), exp + 1, g1u1.solution.a + g1u1.solution.b]) {
            if (g === exp) continue;
            const fb = getWithin10Feedback(String(g), g1u1.solution);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g1U1 w10 seed=${seed} g=${g}`, {
                operands: [ratFromInt(g1u1.solution.a), ratFromInt(g1u1.solution.b)],
              })
            );
          }
        } else {
          const exp = g1u1.question.answer;
          const fb = getG1DataFeedback(String(exp + 1), g1u1.question);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp + 1), ratFromInt(exp), `g1U1 data seed=${seed}`)
          );
        }

        const g1u2 = generateG1Unit2SprintProblem('all', rng);
        if (g1u2.kind === 'number-bonds') {
          const exp = g1u2.solution.answer;
          for (const g of [Math.max(0, exp - 1), exp + 1, g1u2.solution.whole + g1u2.solution.partA]) {
            if (g === exp) continue;
            const fb = getStoryBondFeedback(String(g), g1u2.solution);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g1U2 bond seed=${seed} g=${g}`)
            );
          }
        } else if (g1u2.eqKind === 'missing-number' && g1u2.missing) {
          const exp = g1u2.missing.answer;
          for (const g of [Math.max(0, exp - 1), exp + 1, g1u2.missing.knownSideVal]) {
            if (g === exp) continue;
            const fb = getBalanceEqFeedback(String(g), g1u2.missing);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g1U2 miss seed=${seed} g=${g}`)
            );
          }
        }

        const g1u3 = generateG1Unit3SprintProblem('all', rng);
        const exp3 = g1u3.solution.answer;
        for (const g of [Math.max(0, exp3 - 1), exp3 + 1, g1u3.solution.a + g1u3.solution.b]) {
          if (g === exp3) continue;
          const fb = getG1Within20Feedback(String(g), g1u3.solution);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp3), `g1U3 seed=${seed} g=${g}`, {
              operands: [ratFromInt(g1u3.solution.a), ratFromInt(g1u3.solution.b)],
            })
          );
        }

        const g1u4 = generateG1Unit4SprintProblem('tens-ones', rng);
        if (g1u4.kind === 'tens-ones') {
          const exp = Number(g1u4.answer);
          for (const g of [Math.max(0, exp - 1), exp + 1]) {
            const fb = getTensOnesFeedback(String(g), exp, g1u4.subKind);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g1U4 seed=${seed} g=${g}`)
            );
          }
        }

        const g1u5 = generateG1Unit5SprintProblem('all', rng);
        const exp5 = g1u5.solution.answer;
        for (const g of [Math.max(0, exp5 - 1), exp5 + 1]) {
          const fb = getAddingWithin100Feedback(String(g), g1u5.solution);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp5), `g1U5 seed=${seed} g=${g}`)
          );
        }

        const g1u6 = generateG1Unit6SprintProblem('unit-cubes', rng);
        if (g1u6.kind === 'unit-cubes') {
          const exp = Number(g1u6.answer);
          const fb = getCubeMeasureFeedback(String(exp + 1), exp, g1u6.alignment);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp + 1), ratFromInt(exp), `g1U6 seed=${seed}`)
          );
        }

        const g1u7 = generateG1Unit7SprintProblem('telling-time', rng);
        if (g1u7.kind === 'telling-time') {
          const fb = getG1TimeFeedback('12:59', g1u7.hour, g1u7.minute);
          expect(fb.ok).toBe(false);
        }
      }

      // G2 Unit 1..7
      {
        const g2u1 = generateG2Unit1SprintProblem('all', rng);
        if (g2u1.kind === 'within-20') {
          const exp = g2u1.solution.answer;
          for (const g of [Math.max(0, exp - 1), exp + 1, g2u1.solution.a + g2u1.solution.b]) {
            if (g === exp) continue;
            const fb = getWithin20Feedback(String(g), g2u1.solution);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g2U1 w20 seed=${seed} g=${g}`)
            );
          }
        } else {
          const exp = g2u1.question.answer;
          const fb = getUnscaledGraphFeedback(String(exp + 1), g2u1.question);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp + 1), ratFromInt(exp), `g2U1 graph seed=${seed}`)
          );
        }

        const g2u2 = generateG2Unit2SprintProblem('all', rng);
        if (g2u2.kind === 'base-ten') {
          const exp = g2u2.solution.answer;
          for (const g of [Math.max(0, exp - 1), exp + 1, g2u2.solution.a + g2u2.solution.b]) {
            if (g === exp) continue;
            const fb = getAddSub100Feedback(String(g), g2u2.solution);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g2U2 bt seed=${seed} g=${g}`)
            );
          }
        } else {
          const exp = g2u2.story.answer;
          const fb = getStory100Feedback(String(exp + 1), g2u2.story);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp + 1), ratFromInt(exp), `g2U2 story seed=${seed}`)
          );
        }

        const g2u3 = generateG2Unit3SprintProblem('all', rng);
        const exp3 = Number(g2u3.answer);
        if (g2u3.kind === 'ruler') {
          const fb = getRulerMeasureFeedback(String(exp3 + 1), g2u3.length, g2u3.unit, g2u3.startTick);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp3 + 1), ratFromInt(exp3), `g2U3 ruler seed=${seed}`)
          );
        } else if (g2u3.kind === 'compare') {
          const fb = getLengthCompareFeedback(String(g2u3.lenA + g2u3.lenB), g2u3.lenA, g2u3.lenB, g2u3.unit);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g2u3.lenA + g2u3.lenB),
              ratFromInt(exp3),
              `g2U3 cmp seed=${seed}`
            )
          );
        } else {
          const fb = getLinePlotFeedback(String(exp3 + 1), exp3, g2u3.questionKind);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(exp3 + 1), ratFromInt(exp3), `g2U3 lp seed=${seed}`)
          );
        }

        const g2u4 = generateG2Unit4SprintProblem('all', rng);
        const exp4 = Number(g2u4.answer);
        for (const g of [Math.max(0, exp4 - 1), exp4 + 1]) {
          const fb = getNumberLineFeedback(
            String(g),
            g2u4.solution,
            g2u4.tab === 'missing-jump' ? 'missing-jump' : 'target'
          );
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp4), `g2U4 seed=${seed} g=${g}`)
          );
        }

        const g2u5pv = generateG2Unit5SprintProblem('place-value', rng);
        if (g2u5pv.kind === 'place-value') {
          const fb = getPlaceValue1000Feedback(String(g2u5pv.expected + 1), g2u5pv.expected, g2u5pv.subKind);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g2u5pv.expected + 1),
              ratFromInt(g2u5pv.expected),
              `g2U5 pv seed=${seed}`
            )
          );
        }
        const g2u5sc = generateG2Unit5SprintProblem('skip-count', rng);
        if (g2u5sc.kind === 'skip-count') {
          const fb = getSkipCountFeedback(String(g2u5sc.expected + 1), g2u5sc.values, g2u5sc.missingIdx, g2u5sc.step);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g2u5sc.expected + 1),
              ratFromInt(g2u5sc.expected),
              `g2U5 sc seed=${seed}`
            )
          );
        }

        const g2u6m = generateG2Unit6SprintProblem('money', rng);
        if (g2u6m.kind === 'money') {
          const fb = getMoneyFeedback(String(g2u6m.totalCents + 5), g2u6m.coins, g2u6m.bills);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g2u6m.totalCents + 5),
              ratFromInt(g2u6m.totalCents),
              `g2U6 money seed=${seed}`
            )
          );
        }
        const g2u6t = generateG2Unit6SprintProblem('time', rng);
        if (g2u6t.kind === 'time') {
          expect(getTime5MinFeedback('12:55', g2u6t.hour, g2u6t.minute).ok).toBe(g2u6t.hour === 12 && g2u6t.minute === 55);
        }

        const g2u7add = generateG2Unit7SprintProblem('add-sub-1000', rng);
        if (g2u7add.kind === 'add-sub-1000') {
          const exp = g2u7add.solution.result;
          for (const g of [Math.max(0, exp - 1), exp + 1, g2u7add.a + g2u7add.b]) {
            if (g === exp) continue;
            const fb = getG2AddSub1000Feedback(String(g), g2u7add.solution);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(exp), `g2U7 addsub seed=${seed} g=${g}`, {
                operands: [ratFromInt(g2u7add.a), ratFromInt(g2u7add.b)],
              })
            );
          }
        }
        const g2u7arr = generateG2Unit7SprintProblem('arrays', rng);
        if (g2u7arr.kind === 'arrays') {
          const fb = getArray25Feedback(String(g2u7arr.rows + g2u7arr.cols), g2u7arr.rows, g2u7arr.cols);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g2u7arr.rows + g2u7arr.cols),
              ratFromInt(g2u7arr.solution.total),
              `g2U7 arr seed=${seed}`
            )
          );
        }
      }

      // G3 Unit 1..7
      {
        const g3eg = generateEqualGroupsSprintProblem(rng);
        for (const g of [g3eg.groups + g3eg.size, g3eg.product - 1, g3eg.product + 1]) {
          if (g === g3eg.product) continue;
          const fb = getEqualGroupsFeedback(String(g), g3eg.groups, g3eg.size);
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(g), ratFromInt(g3eg.product), `g3U1 eg seed=${seed} g=${g}`)
          );
        }

        const g3sg = generateScaledGraphSprintItem(rng);
        const fbSg = getScaledGraphFeedback(
          String(g3sg.question.iconCountAnswer),
          g3sg.question,
          g3sg.dataset.scale,
          g3sg.graphType
        );
        if (!fbSg.ok) {
          violations.push(
            ...collectDiagnosticViolations(
              fbSg.message,
              ratFromInt(g3sg.question.iconCountAnswer),
              ratFromInt(g3sg.question.answer),
              `g3U1 sg seed=${seed}`
            )
          );
        }

        const g3u2 = generateG3Unit2SprintProblem(undefined, rng);
        if (g3u2.kind === 'tiling') {
          const fb = getTilingFeedback(String(g3u2.rows + g3u2.cols), g3u2.rows, g3u2.cols);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u2.rows + g3u2.cols),
              ratFromInt(g3u2.answer),
              `g3U2 tile seed=${seed}`
            )
          );
        } else if (g3u2.kind === 'distributive') {
          const fb = getDistributiveFeedback(String(g3u2.rows + g3u2.cols), g3u2.rows, g3u2.cols, g3u2.splitCol);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u2.rows + g3u2.cols),
              ratFromInt(g3u2.answer),
              `g3U2 dist seed=${seed}`
            )
          );
        } else {
          const compSol = solveCompositeLShape(g3u2.outerRows, g3u2.outerCols, g3u2.cutRows, g3u2.cutCols);
          const fb = getCompositeFeedback(String(compSol.boundingArea), compSol);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(compSol.boundingArea),
              ratFromInt(g3u2.answer),
              `g3U2 comp seed=${seed}`
            )
          );
        }

        const g3u3rnd = generateG3Unit3SprintProblem('rounding', rng);
        if (g3u3rnd.kind === 'round') {
          const rr = g3u3rnd.roundingResult;
          const opp = rr.direction === 'up' ? rr.lower : rr.upper;
          const fb = getG3RoundingFeedback(rr, String(opp));
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(opp), ratFromInt(rr.rounded), `g3U3 rnd seed=${seed}`, {
              roundingCtx: {
                input: ratFromInt(rr.value),
                lower: ratFromInt(rr.lower),
                upper: ratFromInt(rr.upper),
                expected: ratFromInt(rr.rounded),
              },
            })
          );
        }

        const g3u3add = generateG3Unit3SprintProblem('addition', rng);
        if (g3u3add.kind === 'add') {
          for (const g of [Math.abs(g3u3add.a - g3u3add.b), g3u3add.solution.sum - 1, g3u3add.solution.sum + 1]) {
            if (g === g3u3add.solution.sum) continue;
            const fb = getAddSprintFeedback(g3u3add.solution, String(g));
            violations.push(
              ...collectDiagnosticViolations(
                fb.message,
                ratFromInt(g),
                ratFromInt(g3u3add.solution.sum),
                `g3U3 add seed=${seed} g=${g}`,
                { operands: [ratFromInt(g3u3add.a), ratFromInt(g3u3add.b)] }
              )
            );
          }
        }

        const g3u3sub = generateG3Unit3SprintProblem('subtraction', rng);
        if (g3u3sub.kind === 'sub') {
          for (const g of [g3u3sub.a + g3u3sub.b, g3u3sub.solution.difference - 1, g3u3sub.solution.difference + 1]) {
            if (g === g3u3sub.solution.difference) continue;
            const fb = getSubSprintFeedback(g3u3sub.solution, String(g));
            violations.push(
              ...collectDiagnosticViolations(
                fb.message,
                ratFromInt(g),
                ratFromInt(g3u3sub.solution.difference),
                `g3U3 sub seed=${seed} g=${g}`,
                { operands: [ratFromInt(g3u3sub.a), ratFromInt(g3u3sub.b)] }
              )
            );
          }
        }

        const g3u4 = generateG3Unit4SprintProblem('all', rng);
        const isProd = g3u4.variant === 'fact-triangle' && g3u4.unknown === 'product';
        const probes4 = isProd
          ? [g3u4.factorA + g3u4.factorB, g3u4.expected - 1, g3u4.expected + 1]
          : [g3u4.product * g3u4.knownValue, g3u4.product + g3u4.knownValue, Math.max(1, g3u4.product - g3u4.knownValue)];
        for (const g of probes4) {
          if (g === g3u4.expected) continue;
          const fb = getMultiplicationDivisionFeedback({
            userInput: String(g),
            expected: g3u4.expected,
            product: g3u4.product,
            knownValue: g3u4.knownValue,
            mode: g3u4.variant === 'equal-share' ? 'share' : g3u4.variant === 'equal-group' ? 'group' : 'unknown-factor',
            isFindingProduct: isProd,
          });
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g),
              ratFromInt(g3u4.expected),
              `g3U4 seed=${seed} g=${g}`,
              {
                operands: isProd
                  ? [ratFromInt(g3u4.factorA), ratFromInt(g3u4.factorB)]
                  : [ratFromInt(g3u4.product), ratFromInt(g3u4.knownValue)],
              }
            )
          );
        }

        const g3u5nl = generateG3Unit5SprintProblem('number-line', rng);
        if (g3u5nl.kind === 'number-line' && g3u5nl.num !== g3u5nl.den) {
          const fb = checkNumberLineFractionAttempt(g3u5nl.num, g3u5nl.den, String(g3u5nl.den), String(g3u5nl.num));
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              { num: BigInt(g3u5nl.den), den: BigInt(g3u5nl.num) },
              { num: BigInt(g3u5nl.num), den: BigInt(g3u5nl.den) },
              `g3U5 nl seed=${seed}`,
              { isSwapped: true }
            )
          );
        }

        const g3u6 = generateG3Unit6SprintProblem(undefined, rng);
        if (g3u6.tab === 'time' && g3u6.kind === 'elapsed-minutes') {
          const fb = checkElapsedMinutesAnswer(
            { hour: g3u6.startHour, minute: g3u6.startMinute },
            { hour: g3u6.endHour, minute: g3u6.endMinute },
            g3u6.expectedMinutes,
            String(g3u6.expectedMinutes + 15)
          );
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u6.expectedMinutes + 15),
              ratFromInt(g3u6.expectedMinutes),
              `g3U6 elapsed seed=${seed}`
            )
          );
        } else if (g3u6.tab === 'ruler-plot' && g3u6.kind === 'read-ruler') {
          const fb = checkQuarterInchAnswer(g3u6.quarters, '99', '1', '4', { isRuler: true });
          expect(fb.ok).toBe(false);
        } else if (g3u6.tab === 'volume-mass') {
          const fb = checkMeasureAnswer(g3u6.expected, g3u6.unit, String(g3u6.expected + 5), {
            op: g3u6.op,
            valueA: g3u6.valueA,
            valueB: g3u6.valueB,
          });
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u6.expected + 5),
              ratFromInt(g3u6.expected),
              `g3U6 meas seed=${seed}`
            )
          );
        }

        const g3u7per = generateG3Unit7SprintProblem('perimeter', rng);
        if (g3u7per.kind === 'perimeter') {
          const fb = getPerimeterFeedback(g3u7per.sides, g3u7per.answer + 1, g3u7per.polygonKind);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u7per.answer + 1),
              ratFromInt(g3u7per.answer),
              `g3U7 perim seed=${seed}`
            )
          );
        } else if (g3u7per.kind === 'missing-side') {
          const known = g3u7per.sides.filter((_, idx) => idx !== g3u7per.missingIndex);
          const fb = getMissingSideFeedback(g3u7per.knownPerimeter, known, g3u7per.answer + 1);
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u7per.answer + 1),
              ratFromInt(g3u7per.answer),
              `g3U7 miss seed=${seed}`
            )
          );
        }
        const g3u7ap = generateG3Unit7SprintProblem('area-perim', rng);
        if (g3u7ap.kind === 'same-area-perim') {
          const fb = getSameAreaPerimFeedback({
            targetMetric: g3u7ap.targetMetric,
            rows: g3u7ap.rowsB,
            cols: g3u7ap.colsB,
            guess: g3u7ap.answer + 1,
          });
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g3u7ap.answer + 1),
              ratFromInt(g3u7ap.answer),
              `g3U7 ap seed=${seed}`
            )
          );
        }
      }

      // G4 Unit 1..7
      {
        const g4u1f = generateG4Unit1SprintProblem('factors', rng);
        if (g4u1f.kind === 'factor-pair') {
          const fb = getFactorCheckFeedback(g4u1f.target, g4u1f.target * 2);
          expect(fb.ok).toBe(false);
        }
        const g4u1m = generateG4Unit1SprintProblem('multiples', rng);
        if (g4u1m.kind === 'multiple-check') {
          const fb = getMultipleCheckFeedback(g4u1m.base, g4u1m.base + 1);
          expect(fb.ok).toBe(false);
        }

        const g4u2eq = generateG4Unit2SprintProblem('equivalent', rng);
        if (g4u2eq.kind === 'equivalent-missing') {
          const fb = checkEquivalentGuess(g4u2eq.baseNum, g4u2eq.baseDen, g4u2eq.answer + 1, g4u2eq.targetDen);
          expect(fb.ok).toBe(false);
        }

        const g4u4rnd = generateG4Unit4SprintProblem('round-whole', rng);
        if (g4u4rnd.kind === 'round-whole') {
          const rr = g4u4rnd.roundingResult;
          const opp = rr.direction === 'up' ? rr.lower : rr.upper;
          const fb = getWholeRoundingFeedback(rr, String(opp));
          violations.push(
            ...collectDiagnosticViolations(fb.message, ratFromInt(opp), ratFromInt(rr.rounded), `g4U4 rnd seed=${seed}`, {
              roundingCtx: {
                input: ratFromInt(rr.value),
                lower: ratFromInt(rr.lower),
                upper: ratFromInt(rr.upper),
                expected: ratFromInt(rr.rounded),
              },
            })
          );
        }

        const g4u4th = generateG4Unit4SprintProblem('decimals', rng);
        if (g4u4th.kind === 'tenths-hundredths-add') {
          const fb = getTenthsHundredthsAddFeedback(
            g4u4th.tenthsNum,
            g4u4th.hundredthsNum,
            String(g4u4th.tenthsNum + g4u4th.hundredthsNum),
            '100'
          );
          expect(fb.ok).toBe(false);
        }

        const g4u5cmp = generateG4Unit5SprintProblem('times-as-many', rng);
        if (g4u5cmp.kind === 'comparison') {
          const wrong = g4u5cmp.unknown === 'total' ? g4u5cmp.base + g4u5cmp.times : g4u5cmp.answer + 1;
          if (wrong !== g4u5cmp.answer) {
            const fb = checkMultiplicativeComparisonGuess(g4u5cmp.base, g4u5cmp.times, g4u5cmp.unknown, wrong);
            expect(fb.ok).toBe(false);
          }
        }
        const g4u5conv = generateG4Unit5SprintProblem('customary', rng);
        if (g4u5conv.kind === 'conversion') {
          const fb = checkConversionGuess(g4u5conv.convId, g4u5conv.major, g4u5conv.minor, g4u5conv.major);
          expect(fb.ok).toBe(false);
        }

        const g4u6div = generateG4Unit6SprintProblem('divide-1d', rng);
        if (g4u6div.kind === 'divide-1d') {
          const sol = g4u6div.solution;
          for (const gq of [Math.max(0, sol.quotient - 1), sol.quotient + 1]) {
            if (gq === sol.quotient) continue;
            const fb = getDivisionSprintFeedback(sol, gq, sol.remainder);
            violations.push(
              ...collectDiagnosticViolations(fb.message, ratFromInt(gq), ratFromInt(sol.quotient), `g4U6 div seed=${seed} gq=${gq}`)
            );
          }
          if (sol.quotient !== sol.remainder && sol.remainder < sol.divisor) {
            const fbSwap = getDivisionSprintFeedback(sol, sol.remainder, sol.quotient);
            // Note: if sol.quotient >= sol.divisor, remainder >= divisor triggers first; otherwise swap triggers
            if (sol.quotient < sol.divisor) {
              violations.push(
                ...collectDiagnosticViolations(
                  fbSwap.message,
                  ratFromInt(sol.remainder),
                  ratFromInt(sol.quotient),
                  `g4U6 swap seed=${seed}`,
                  { isSwapped: true }
                )
              );
            }
          }
        }

        const g4u6mul = generateG4Unit6SprintProblem('multiply-1d', rng);
        if (g4u6mul.kind === 'multiply-1d') {
          const exp = g4u6mul.solution.product;
          for (const g of [exp - 1, exp + 1, exp * 10, Math.floor(exp / 10)]) {
            if (g === exp || g < 0) continue;
            const fb = getG4MultiplyDiagnosticFeedback(exp, g);
            violations.push(
              ...collectDiagnosticViolations(fb, ratFromInt(g), ratFromInt(exp), `g4U6 mul seed=${seed} g=${g}`)
            );
          }
        }

        const g4u7 = generateG4Unit7SprintProblem('protractor', rng);
        if (g4u7.kind === 'protractor-measure') {
          const fb = getAngleMeasureFeedback(g4u7.deg, g4u7.deg === 90 ? 45 : 180 - g4u7.deg);
          expect(fb.ok).toBe(false);
        }
        const g4u7sum = generateG4Unit7SprintProblem('angle-sums', rng);
        if (g4u7sum.kind === 'angle-sum') {
          const known = g4u7sum.unknown === 'partB' ? g4u7sum.partA : g4u7sum.partB;
          const fb = getAngleSumFeedback({
            total: g4u7sum.total,
            known,
            expected: g4u7sum.answer,
            guess: g4u7sum.answer + 5,
            unknown: g4u7sum.unknown,
          });
          expect(fb.ok).toBe(false);
        }
        const g4u7sym = generateG4Unit7SprintProblem('shapes-symmetry', rng);
        if (g4u7sym.kind === 'shape-symmetry') {
          const fb = getShapeSymmetryFeedback(g4u7sym.shapeId, g4u7sym.answer + 1);
          expect(fb.ok).toBe(false);
        }
      }

      // Grade 5 Sprints
      withSeededMathRandom(seed, () => {
        // volume.ts
        const prism = generateRandomPrism();
        const pSol = solveSinglePrism(prism);
        for (const g of [prism.l + prism.w + prism.h, pSol.volume - 1, pSol.volume + 1]) {
          if (g === pSol.volume) continue;
          const fb = getVolumeDiagnosticFeedback(prism, g);
          violations.push(
            ...collectDiagnosticViolations(fb, ratFromInt(g), ratFromInt(pSol.volume), `g5 vol seed=${seed} g=${g}`)
          );
        }
        const comp = generateRandomComposite();
        const cSol = solveCompositePrism(comp);
        expect(getCompositeDiagnosticFeedback(cSol, cSol.volA)).toContain('Prism A');

        // fractionsDivision.ts Sprint
        const fs = generateFairShareProblem();
        const fsSol = solveFairShare(fs.a, fs.b);
        if (fs.a !== fs.b) {
          const fbSwap = getFairShareFeedback(fsSol, { num: fs.b, den: fs.a });
          violations.push(
            ...collectDiagnosticViolations(
              fbSwap,
              { num: BigInt(fs.b), den: BigInt(fs.a) },
              { num: BigInt(fs.a), den: BigInt(fs.b) },
              `g5 fs swap seed=${seed}`,
              { isSwapped: true }
            )
          );
        }
        const wf = generateWholeFracProblem();
        const wfSol = solveWholeTimesFraction(wf.w, wf.n, wf.d);
        const wfWrong = getWholeTimesFractionFeedback(wfSol, { num: wf.w * wf.n, den: wf.w * wf.d });
        expect(wfWrong.length).toBeGreaterThan(0);

        // fractionsOps.ts Sprint
        const af = generateRandomAreaFraction();
        const afSol = solveAreaFractionMultiply(af.a, af.b);
        expect(getAreaFractionFeedback(afSol, { num: af.a.num + af.b.num, den: af.a.den + af.b.den })).toContain('multiply');
        const ud = generateRandomUnitDiv();
        const udSol = solveUnitFractionDivision(ud.kind, ud.whole, ud.unitDen);
        const udOpp =
          ud.kind === 'whole-by-unit'
            ? { num: 1, den: ud.whole * ud.unitDen }
            : { num: ud.whole * ud.unitDen, den: 1 };
        expect(getUnitDivFeedback(udSol, udOpp)).toContain('Watch the order');

        // wholeMultiply.ts Sprint
        const wm = generateRandomWholeMultiply('2x2');
        const wmSol = solveWholeMultiply(wm.a, wm.b);
        for (const g of [wmSol.product - 1, wmSol.product + 1]) {
          const fb = getWholeMultiplyFeedback(wmSol.product, g);
          violations.push(
            ...collectDiagnosticViolations(fb, ratFromInt(g), ratFromInt(wmSol.product), `g5 wm seed=${seed} g=${g}`)
          );
        }

        // boxDivision.ts Sprint
        const bd = generateRandomDivisionProblem({ digits: '3', remainderMode: 'remainders' });
        const bdSol = solveBoxDivision(bd.dividend, bd.divisor);
        const fbFracRem = getFractionRemainderFeedback(bdSol, bd.divisor, bd.divisor - 1);
        expect(fbFracRem.length).toBeGreaterThan(0);

        // decimalsPlaceValue.ts Sprint
        const rndQ = generateRoundQuestion();
        const oppStr = rndQ.result.direction === 'up' ? rndQ.result.lowerBound : rndQ.result.upperBound;
        const fbRnd = getRoundingFeedback(rndQ.result, oppStr);
        violations.push(
          ...collectDiagnosticViolations(
            fbRnd,
            ratFromDecimalStr(oppStr),
            ratFromDecimalStr(rndQ.result.roundedStr),
            `g5 rnd seed=${seed}`,
            {
              roundingCtx: {
                input: ratFromDecimalStr(rndQ.value)!,
                lower: ratFromDecimalStr(rndQ.result.lowerBound)!,
                upper: ratFromDecimalStr(rndQ.result.upperBound)!,
                expected: ratFromDecimalStr(rndQ.result.roundedStr)!,
              },
            }
          )
        );
        const cmpQ = generateCompareQuestion();
        const wrongCmp = cmpQ.result.relation === '<' ? '>' : '<';
        expect(getDecimalCompareFeedback(cmpQ.result, wrongCmp).length).toBeGreaterThan(0);
        const idQ = generateIdentifyDigitQuestion();
        expect(Number(idQ.answer)).toBeGreaterThanOrEqual(0);

        // powersOfTen.ts Sprint
        const ps = generateRandomPowerShift();
        const psSol = shiftByPowerOfTen(ps.input, ps.op, ps.exp);
        const psWrong = shiftByPowerOfTen(ps.input, ps.op === 'mul' ? 'div' : 'mul', ps.exp);
        expect(getPowerShiftFeedback(psSol, psWrong.result)).toContain('Wrong direction');
        const mp = generateRandomMetricProblem();
        const mpWrong = shiftByPowerOfTen(mp.value, mp.op === 'mul' ? 'div' : 'mul', mp.exponent);
        expect(getMetricFeedback(mp, mpWrong.result)).toContain('Wrong direction');

        // decimalsMultiply.ts Sprint
        const dm = generateMultiplyProblem({ model: 'mixed' });
        const dmSol = solveAreaModelMultiply(dm.a, dm.b);
        expect(getDecMultiplyDiagnosticFeedback(dmSol.productCompact, '999.99', dmSol.totalPlaces, 'partial').length).toBeGreaterThan(0);

        // decimalsAddSub.ts
        const das = generateAddSubProblem({ op: 'mixed' });
        const dasSol = solveDecimalAddSub(das.a, das.b, das.op);
        for (const step of dasSol.steps) {
          const g = (step.expectedDigit + 1) % 10;
          expect(getAddSubDiagnosticFeedback(step, g).length).toBeGreaterThan(0);
        }

        // fractionsUnlike.ts
        const ul = generateRandomUnlikeProblem('all');
        const ulSol = solveUnlikeFractions(ul.op, ul.a, ul.b);
        expect(getUnlikeDiagnosticFeedback(ulSol, 'lcd', ul.a.den + ul.b.den).length).toBeGreaterThan(0);
        expect(
          getUnlikeDiagnosticFeedback(ulSol, 'combine', {
            num: ul.a.num + ul.b.num,
            den: ul.a.den + ul.b.den,
          }).length
        ).toBeGreaterThan(0);

        // decimalsDivide.ts
        const dd = generateDecimalDivisionProblem({ kind: 'mixed' });
        const ddSol = solveDecimalDivision(dd.dividend, dd.divisor);
        for (const step of ddSol.steps) {
          if (step.phase === 'divide') {
            for (const g of [Math.max(0, step.quotientDigit - 1), step.quotientDigit + 1]) {
              if (g === step.quotientDigit) continue;
              const fb = getDecimalDivisionFeedback(step, g);
              violations.push(
                ...collectDiagnosticViolations(
                  fb,
                  ratFromInt(g),
                  ratFromInt(step.quotientDigit),
                  `g5 decdiv seed=${seed} g=${g}`
                )
              );
            }
          }
        }

        // coordinatePlane.ts Sprint
        const pt = generateRandomPoint();
        if (pt.x !== pt.y) {
          const fbSwap = getCoordinateFeedback(pt, { x: pt.y, y: pt.x });
          violations.push(
            ...collectDiagnosticViolations(fbSwap, null, null, `g5 coord swap seed=${seed}`, {
              isSwapped: true,
              coordCtx: { gx: pt.y, gy: pt.x, tx: pt.x, ty: pt.y },
            })
          );
        }
        for (const [gx, gy] of [
          [Math.max(0, pt.x - 1), pt.y],
          [pt.x + 1, pt.y],
          [pt.x, Math.max(0, pt.y - 1)],
          [pt.x, pt.y + 1],
        ]) {
          if (gx === pt.x && gy === pt.y) continue;
          const fb = getCoordinateFeedback(pt, { x: gx, y: gy });
          violations.push(
            ...collectDiagnosticViolations(fb, null, null, `g5 coord dir seed=${seed} (${gx},${gy}) vs (${pt.x},${pt.y})`, {
              coordCtx: { gx, gy, tx: pt.x, ty: pt.y },
            })
          );
        }
        const pat = PATTERN_PRESETS[seed % PATTERN_PRESETS.length];
        const patTarget = pat.points[pat.points.length - 1];
        if (patTarget.x !== patTarget.y) {
          const fbPatSwap = getPatternFeedback(pat, patTarget, { x: patTarget.y, y: patTarget.x });
          violations.push(
            ...collectDiagnosticViolations(fbPatSwap, null, null, `g5 pat swap seed=${seed}`, {
              isSwapped: true,
            })
          );
        }
      });
    }

    assertNoDiagnosticsViolations(violations);
  });

  it('audits ALL 13 Guided step-diagnostic functions across 100 seeds for directional & mathematical truthfulness', () => {
    const violations: string[] = [];

    for (const seed of HUNDRED_SEEDS) {
      const rng = makeSeededRng(seed);

      // 1. getWholeMultiplyStepFeedback
      withSeededMathRandom(seed, () => {
        const wm = generateRandomWholeMultiply('3x2');
        const wmSol = solveWholeMultiply(wm.a, wm.b);
        const plan = buildWholeMultiplyAlgoSteps(wmSol);
        for (const step of plan.steps) {
          for (const g of [Math.max(0, step.expectedInput - 1), step.expectedInput + 1]) {
            if (g === step.expectedInput) continue;
            const fb = getWholeMultiplyStepFeedback(step, g);
            violations.push(
              ...collectDiagnosticViolations(
                fb,
                ratFromInt(g),
                ratFromInt(step.expectedInput),
                `Guided wholeMult seed=${seed} idx=${step.index} g=${g}`
              )
            );
          }
        }
      });

      // 2. getG4MultiplyStepFeedback & 3. getDivisionStepFeedback (G4) + boxDivision getDivisionDiagnosticFeedback (G5)
      {
        const g4m = generateG4Unit6SprintProblem('multiply-2d', rng);
        if (g4m.kind === 'multiply-2d') {
          const plan = buildG4MultiplyAlgoSteps(g4m.solution);
          for (const step of plan.steps) {
            for (const g of [Math.max(0, step.expectedInput - 1), step.expectedInput + 1]) {
              if (g === step.expectedInput) continue;
              const fb = getG4MultiplyStepFeedback(step, g);
              violations.push(
                ...collectDiagnosticViolations(
                  fb,
                  ratFromInt(g),
                  ratFromInt(step.expectedInput),
                  `Guided g4Mult seed=${seed} idx=${step.index} g=${g}`
                )
              );
            }
          }
        }

        const g4d = generateG4Unit6SprintProblem('divide-1d', rng);
        if (g4d.kind === 'divide-1d') {
          for (const step of g4d.solution.steps) {
            if (step.phase === 'bringUp') continue;
            for (const g of [Math.max(0, step.expectedValue - 1), step.expectedValue + 1]) {
              if (g === step.expectedValue) continue;
              const fb = getG4DivisionStepFeedback(step, g);
              violations.push(
                ...collectDiagnosticViolations(
                  fb,
                  ratFromInt(g),
                  ratFromInt(step.expectedValue),
                  `Guided g4Div seed=${seed} ${step.id} g=${g}`
                )
              );
            }
          }
        }

        withSeededMathRandom(seed, () => {
          const g5d = generateRandomDivisionProblem({ digits: 'mixed', remainderMode: 'remainders' });
          const g5Sol = solveBoxDivision(g5d.dividend, g5d.divisor);
          for (const step of g5Sol.steps) {
            if (step.phase !== 'divide' && step.phase !== 'multiply' && step.phase !== 'subtract') continue;
            for (const g of [Math.max(0, step.expectedValue - 1), step.expectedValue + 1]) {
              if (g === step.expectedValue) continue;
              const fb = getDivisionDiagnosticFeedback(step, g);
              violations.push(
                ...collectDiagnosticViolations(
                  fb,
                  ratFromInt(g),
                  ratFromInt(step.expectedValue),
                  `Guided g5Div seed=${seed} ${step.id} g=${g}`
                )
              );
            }
          }
        });
      }

      // 4. getAddStepFeedback & 5. getSubStepFeedback (g3AddSub1000)
      {
        const a = 150 + Math.floor(rng() * 400);
        const b = 120 + Math.floor(rng() * (999 - a - 120));
        const addSol = solveAddWithin1000(a, b);
        for (const step of addSol.steps) {
          const g = (step.expectedInput + 1) % 10;
          const fb = getAddStepFeedback(step, String(g));
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g),
              ratFromInt(step.expectedInput),
              `Guided g3AddStep seed=${seed} step=${step.stepNumber} g=${g}`
            )
          );
        }

        const subA = 500 + Math.floor(rng() * 450);
        const subB = 120 + Math.floor(rng() * (subA - 150));
        const subSol = solveSubtractWithin1000(subA, subB);
        for (const step of subSol.steps) {
          const g = step.expectedInput > 0 ? step.expectedInput - 1 : step.expectedInput + 1;
          const fb = getSubStepFeedback(step, String(g));
          violations.push(
            ...collectDiagnosticViolations(
              fb.message,
              ratFromInt(g),
              ratFromInt(step.expectedInput),
              `Guided g3SubStep seed=${seed} step=${step.stepNumber} g=${g}`
            )
          );
        }
      }

      // 6. getAreaStepFeedback, 7. getScalingStepFeedback, 8. getUnitDivStepFeedback (fractionsOps)
      withSeededMathRandom(seed, () => {
        const af = generateRandomAreaFraction();
        const afSol = solveAreaFractionMultiply(af.a, af.b);
        for (const step of buildAreaOpsSteps(afSol)) {
          const fb = getAreaStepFeedback(afSol, step, step.phase === 'simplify' ? '99/100' : '999');
          expect(fb.length).toBeGreaterThan(0);
        }

        const sc = generateRandomScaling();
        const scSol = solveScaling(sc.startValue, sc.factor);
        for (const step of buildScalingSteps(scSol)) {
          const wrong = step.expectedRelation === 'less' ? 'greater' : 'less';
          const fb = getScalingStepFeedback(scSol, step, wrong);
          expect(fb).not.toBe(step.narration);
        }

        const ud = generateRandomUnitDiv();
        const udSol = solveUnitFractionDivision(ud.kind, ud.whole, ud.unitDen);
        for (const step of buildUnitDivSteps(udSol)) {
          const fb = getUnitDivStepFeedback(udSol, step, '999');
          expect(fb.length).toBeGreaterThan(0);
        }
      });

      // 9. getFairShareStepFeedback & 10. getWholeFracStepFeedback (fractionsDivision)
      withSeededMathRandom(seed, () => {
        const fs = generateFairShareProblem();
        const fsSol = solveFairShare(fs.a, fs.b);
        for (const step of buildFairShareSteps(fsSol)) {
          const fb = getFairShareStepFeedback(fsSol, step, 99, 99, 100);
          expect(fb.length).toBeGreaterThan(0);
        }

        const wf = generateWholeFracProblem();
        const wfSol = solveWholeTimesFraction(wf.w, wf.n, wf.d);
        for (const step of buildWholeFracSteps(wfSol)) {
          const fb = getWholeFracStepFeedback(wfSol, step, 99, 99, 100);
          expect(fb.length).toBeGreaterThan(0);
        }
      });

      // 11. getPowerStepFeedback & 12. getMetricStepFeedback (powersOfTen)
      withSeededMathRandom(seed, () => {
        const ps = generateRandomPowerShift();
        const psSol = shiftByPowerOfTen(ps.input, ps.op, ps.exp);
        for (const step of buildPowerShiftSteps(psSol)) {
          const wrong = step.phase === 'powerValue' ? String(10 * ps.exp) : step.phase === 'direction' ? (ps.op === 'mul' ? 'right' : 'left') : '999999';
          const fb = getPowerStepFeedback(step, psSol, wrong);
          expect(fb).not.toBe(step.narration);
        }

        const mp = generateRandomMetricProblem();
        for (const step of buildMetricSteps(mp)) {
          const wrong = step.phase === 'factor' ? `${mp.op === 'mul' ? 'div' : 'mul'}-${mp.exponent}` : '999999';
          const fb = getMetricStepFeedback(step, mp, wrong);
          expect(fb).not.toBe(step.narration);
        }
      });

      // 13. getQuadClassifyFeedback (g3ShapesPerimeter)
      {
        const quad = G3_QUADRILATERALS[seed % G3_QUADRILATERALS.length];
        expect(getQuadClassifyFeedback(quad.id, quad.memberships).ok).toBe(true);
        // Missing a membership (non-inclusive trap when >1 membership)
        if (quad.memberships.length > 1) {
          const fbMiss = getQuadClassifyFeedback(quad.id, [quad.memberships[quad.memberships.length - 1]]);
          expect(fbMiss.ok).toBe(false);
        }
        // Extra category
        const extraCat = QUAD_CATEGORIES.find((c) => !quad.memberships.includes(c.id));
        if (extraCat) {
          const fbExtra = getQuadClassifyFeedback(quad.id, [...quad.memberships, extraCat.id]);
          expect(fbExtra.ok).toBe(false);
        }
      }

      // Bonus Guided: coordinatePlane getStepCoordinateFeedback
      {
        const shape = SHAPE_PRESETS[seed % SHAPE_PRESETS.length];
        for (const step of buildShapeVertexSteps(shape)) {
          if (step.phase === 'x') {
            if (step.expectedValue > 0) {
              const fbLow = getStepCoordinateFeedback(step, step.expectedValue - 1);
              violations.push(
                ...collectDiagnosticViolations(fbLow, null, null, `Guided coord x-low seed=${seed}`, {
                  coordCtx: { gx: step.expectedValue - 1, gy: step.target.y, tx: step.target.x, ty: step.target.y },
                })
              );
            }
            const fbHigh = getStepCoordinateFeedback(step, step.expectedValue + 1);
            violations.push(
              ...collectDiagnosticViolations(fbHigh, null, null, `Guided coord x-high seed=${seed}`, {
                coordCtx: { gx: step.expectedValue + 1, gy: step.target.y, tx: step.target.x, ty: step.target.y },
              })
            );
          } else if (step.phase === 'y') {
            if (step.expectedValue > 0) {
              const fbLow = getStepCoordinateFeedback(step, step.expectedValue - 1, step.target.x);
              violations.push(
                ...collectDiagnosticViolations(fbLow, null, null, `Guided coord y-low seed=${seed}`, {
                  coordCtx: { gx: step.target.x, gy: step.expectedValue - 1, tx: step.target.x, ty: step.target.y },
                })
              );
            }
            const fbHigh = getStepCoordinateFeedback(step, step.expectedValue + 1, step.target.x);
            violations.push(
              ...collectDiagnosticViolations(fbHigh, null, null, `Guided coord y-high seed=${seed}`, {
                coordCtx: { gx: step.target.x, gy: step.expectedValue + 1, tx: step.target.x, ty: step.target.y },
              })
            );
          }
        }
        for (const step of buildPlotSteps({ x: 3, y: 7 })) {
          if (step.phase === 'x') {
            const fbSwap = getStepCoordinateFeedback(step, 7);
            expect(fbSwap.length).toBeGreaterThan(0);
          }
        }
        for (const step of buildPatternNextSteps(PATTERN_PRESETS[0])) {
          expect(step.promptTitle.length).toBeGreaterThan(0);
        }
      }
    }

    assertNoDiagnosticsViolations(violations);
  });
});
