import { describe, expect, it } from 'vitest';
import {
  generateRandomDivisionProblem,
  solveBoxDivision,
} from './boxDivision.ts';
import {
  generateRandomPoint,
  isValidPoint,
} from './coordinatePlane.ts';
import {
  generateAddSubProblem,
  solveDecimalAddSub,
} from './decimalsAddSub.ts';
import {
  generateDecimalDivisionProblem,
  solveDecimalDivision,
} from './decimalsDivide.ts';
import {
  generateMultiplyProblem,
  solveAreaModelMultiply,
  solveOverlapMultiply,
} from './decimalsMultiply.ts';
import {
  compareDecimals,
  decimalsEqual,
  generateCompareQuestion,
  generateIdentifyDigitQuestion,
  generateRoundQuestion,
  generateShiftQuestion,
  parseDecimal,
  roundDecimal,
  shiftDecimalPowerOf10,
} from './decimalsPlaceValue.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
} from './exitTicket.ts';
import {
  fractionsEqual,
  parseFractionInput,
} from './fractions.ts';
import {
  generateFairShareProblem,
  generateWholeFracProblem,
  solveFairShare,
  solveWholeTimesFraction,
} from './fractionsDivision.ts';
import {
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
} from './fractionsOps.ts';
import {
  generateRandomUnlikeProblem,
  solveUnlikeFractions,
} from './fractionsUnlike.ts';
import {
  generateG1Unit1SprintProblem,
  getG1DataFeedback,
  getG1Unit1SprintKey,
  getWithin10Feedback,
} from './g1AddSubData.ts';
import {
  generateGkUnit1SprintProblem,
  getCountForwardFeedback,
  getCounting10Feedback,
  getGkUnit1SprintKey,
} from './gkCounting10.ts';
import {
  generateGkUnit2SprintProblem,
  getCompareChoiceFeedback,
  getCompareNumericFeedback,
  getGkUnit2SprintKey,
} from './gkCompareNumbers.ts';
import {
  generateGkUnit3SprintProblem,
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getGkUnit3SprintKey,
  getPositionFeedback,
  getPuzzleCountFeedback,
} from './gkFlatShapes.ts';
import {
  generateGkUnit4SprintProblem,
  getGkAddSubFeedback,
  getGkUnit4SprintKey,
} from './gkAddSubStories.ts';
import {
  generateGkUnit5SprintProblem,
  getGkMake10Feedback,
  getGkUnit5SprintKey,
} from './gkMake10.ts';
import {
  generateGkUnit6SprintProblem,
  getGkTeenFeedback,
  getGkUnit6SprintKey,
} from './gkTeenNumbers.ts';
import {
  GK_SOLID_SHAPES,
  generateGkUnit7SprintProblem,
  getGkSolidFaceCountFeedback,
  getGkSortCountFeedback,
  getGkUnit7SprintKey,
} from './gkSolidShapesMeasure.ts';
import {
  generateG1Unit2SprintProblem,
  getBalanceEqFeedback,
  getG1Unit2SprintKey,
  getStoryBondFeedback,
} from './g1StoryProblems.ts';
import {
  generateG1Unit3SprintProblem,
  getG1Unit3SprintKey,
  getG1Within20Feedback,
} from './g1Within20.ts';
import {
  generateG1Unit4SprintProblem,
  getCompare99Feedback,
  getG1Unit4SprintKey,
  getTensOnesFeedback,
} from './g1NumbersTo99.ts';
import {
  generateG1Unit5SprintProblem,
  getAddingWithin100Feedback,
  getG1Unit5SprintKey,
} from './g1AddingWithin100.ts';
import {
  generateG1Unit6SprintProblem,
  getCubeMeasureFeedback,
  getG1Unit6SprintKey,
  getLengthOrderFeedback,
  validateThreeLengths,
} from './g1LengthMeasurement.ts';
import {
  generateG1Unit7SprintProblem,
  getG1SharesFeedback,
  getG1TimeFeedback,
  getG1Unit7SprintKey,
} from './g1GeometryTime.ts';
import {
  generateG2Unit1SprintProblem,
  getG2Unit1SprintKey,
  getUnscaledGraphFeedback,
  getWithin20Feedback,
} from './g2AddSubData.ts';
import {
  generateG2Unit2SprintProblem,
  getAddSub100Feedback,
  getG2Unit2SprintKey,
  getStory100Feedback,
} from './g2AddSub100.ts';
import {
  generateG2Unit3SprintProblem,
  getG2Unit3SprintKey,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
} from './g2MeasuringLength.ts';
import {
  generateG2Unit4SprintProblem,
  getG2Unit4SprintKey,
  getNumberLineFeedback,
} from './g2NumberLineOps.ts';
import {
  generateG2Unit5SprintProblem,
  getCompare1000Feedback,
  getG2Unit5SprintKey,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
} from './g2NumbersTo1000.ts';
import {
  generateG2Unit6SprintProblem,
  getEqualSharesFeedback,
  getG2Unit6SprintKey,
  getMoneyFeedback,
  getTime5MinFeedback,
} from './g2GeometryTimeMoney.ts';
import {
  generateG2Unit7SprintProblem,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getG2Unit7SprintKey,
  getOddEvenFeedback,
} from './g2AddSub1000Arrays.ts';
import {
  generateG3Unit3SprintProblem,
  getAddSprintFeedback,
  getRoundingFeedback,
  getSubSprintFeedback,
} from './g3AddSub1000.ts';
import {
  generateG3Unit2SprintProblem,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
  solveCompositeLShape,
} from './g3AreaMultiplication.ts';
import {
  generateEqualGroupsSprintProblem,
  getEqualGroupsFeedback,
} from './g3EqualGroups.ts';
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
  quarterInchesToMixed,
} from './g3MeasurementTime.ts';
import {
  generateG3Unit4SprintProblem,
  getMultiplicationDivisionFeedback,
} from './g3MultiplicationDivision.ts';
import {
  generateScaledGraphSprintItem,
  getScaledGraphFeedback,
} from './g3ScaledGraphs.ts';
import {
  generateG3Unit7SprintProblem,
  getMissingSideFeedback,
  getPerimeterFeedback,
  getSameAreaPerimFeedback,
  validateSides,
} from './g3ShapesPerimeter.ts';
import {
  generateG4Unit7SprintProblem,
  getAngleMeasureFeedback,
  getAngleSumFeedback,
  getG4Unit7SprintKey,
  getShapeSymmetryFeedback,
} from './g4AnglesShapes.ts';
import {
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  generateG4Unit5SprintProblem,
  getG4Unit5SprintKey,
} from './g4ComparisonMeasurement.ts';
import {
  generateG4Unit1SprintProblem,
  getFactors,
  getG4Unit1SprintKey,
} from './g4FactorsMultiples.ts';
import {
  checkEquivalentGuess,
  compareToHalf,
  generateG4Unit2SprintProblem,
  getFractionCompareFeedback,
  getG4Unit2SprintKey,
} from './g4FractionEquivalence.ts';
import {
  checkFractionOpsAttempt,
  generateG4Unit3SprintProblem,
  getG4Unit3SprintKey,
} from './g4FractionOperations.ts';
import {
  generateG4Unit6SprintProblem,
  getDivisionSprintFeedback,
  getG4Unit6SprintKey,
} from './g4MultiDigitOps.ts';
import {
  generateG4Unit4SprintProblem,
  getG4Unit4SprintKey,
  parseHundredthsDecimal,
  parseWholeNumber,
} from './g4PlaceValueDecimals.ts';
import {
  exactNumericStringsEqual,
  generateRandomMetricProblem,
  generateRandomPowerShift,
  shiftByPowerOfTen,
} from './powersOfTen.ts';
import {
  generateRandomComposite,
  generateRandomPrism,
  solveCompositePrism,
  solveSinglePrism,
} from './volume.ts';
import {
  buildWholeMultiplyAlgoSteps,
  generateRandomWholeMultiply,
  solveWholeMultiply,
} from './wholeMultiply.ts';
import {
  buildWordProblem,
  type WordProblemSpec,
} from './wordProblems.ts';

function makeSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STRESS_TEST_TIMEOUT_MS = 30_000;

describe('generator fuzz and stress invariants (500+ runs per generator)', () => {
  it('stress-tests all 48 Exit Ticket topics across 500 seeds with zero duplicate prompts and 100% checkAnswer accuracy', () => {
    for (const meta of EXIT_TICKET_TOPICS) {
      for (let i = 0; i < 500; i++) {
        const seed = 10000 + i * 37;
        const qs = generateExitTicket(meta.id, 5, seed);
        expect(qs).toHaveLength(5);

        const prompts = new Set<string>();
        for (const q of qs) {
          expect(q.prompt.trim().length).toBeGreaterThan(8);
          expect(q.hint.trim().length).toBeGreaterThan(5);
          expect(q.expectedDisplay.trim().length).toBeGreaterThan(0);
          expect(q.prompt).not.toMatch(/\bNaN\b|\bundefined\b/);
          expect(q.expectedDisplay).not.toMatch(/\bNaN\b|\bundefined\b/);
          expect(prompts.has(q.prompt), `${meta.id} seed=${seed} duplicated "${q.prompt}"`).toBe(false);
          prompts.add(q.prompt);

          if (q.inputKind === 'choice') {
            expect(q.choices && q.choices.length >= 2).toBe(true);
            expect(new Set(q.choices).size).toBe(q.choices!.length);
            expect(q.choices).toContain(q.expectedDisplay);
          }

          if (q.inputKind === 'fraction') {
            const parsed = parseFractionInput(q.expectedDisplay);
            expect(parsed, `${meta.id} invalid fraction expectedDisplay=${q.expectedDisplay}`).not.toBeNull();
            expect(parsed!.den).toBeGreaterThan(0);
          }

          expect(
            q.checkAnswer(q.expectedDisplay).ok,
            `${meta.id} seed=${seed} (${q.id}) expectedDisplay="${q.expectedDisplay}" failed`
          ).toBe(true);
          expect(q.checkAnswer('definitely-wrong-xyz').ok).toBe(false);
        }
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests buildWordProblem across all 48 studio kinds and sub-cases for 600+ iterations', () => {
    const rng = makeSeededRng(424242);
    const standardRegex = /^(?:K|[12345])\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?(?:\s*\/\s*(?:K|[12345])\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?)?$/;
    const specs: Array<() => WordProblemSpec> = [
      // Kindergarten studios
      () => ({ kind: 'gk-counting-10', sub: rng() < 0.5 ? 'count' : 'count-forward', count: 6, start: 3, itemWord: 'apples' }),
      () => ({ kind: 'gk-compare-numbers', sub: rng() < 0.5 ? 'compare-groups' : 'compare-numerals', a: 7, b: 4, itemA: 'bears', itemB: 'frogs' }),
      () => ({ kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Triangle', sides: 3 }),
      () => ({ kind: 'gk-flat-shapes', sub: 'position', shapeName: 'Triangle', sides: 3, positionWord: 'above' }),
      () => ({ kind: 'gk-add-sub-stories', op: rng() < 0.5 ? 'add' : 'sub', a: 6, b: 3 }),
      () => ({ kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: 6 }),
      () => ({ kind: 'gk-make-10', sub: 'decompose', whole: 8, partA: 5 }),
      () => ({ kind: 'gk-teen-numbers', sub: 'compose', ones: 4 }),
      () => ({ kind: 'gk-teen-numbers', sub: 'count-to-20', ones: 7, count: 17 }),
      () => ({ kind: 'gk-solid-shapes-measure', sub: 'solid-shape', labelA: 'Cube' }),
      () => ({ kind: 'gk-solid-shapes-measure', sub: 'compare-measure', labelA: 'pencil', countA: 6, attribute: 'longer' }),
      () => ({ kind: 'gk-solid-shapes-measure', sub: 'sort-count', labelA: 'Cubes', countA: 5 }),
      // Grade 1 studios
      () => ({ kind: 'g1-add-sub-data', sub: 'within-10', op: rng() < 0.5 ? 'add' : 'sub', a: 6, b: 3 }),
      () => ({ kind: 'g1-add-sub-data', sub: 'data', title: 'Favorite Lunch', catA: 'Pizza', countA: 7, catB: 'Tacos', countB: 4 }),
      () => ({ kind: 'g1-story-problems', sub: 'bond', bondKind: 'unknown-addend', a: 8, b: 13 }),
      () => ({ kind: 'g1-story-problems', sub: 'balance', leftText: '5 + 3', rightText: '4 + 4' }),
      () => ({ kind: 'g1-within-20', op: rng() < 0.5 ? 'add' : 'sub', a: 14, b: 6 }),
      () => ({ kind: 'g1-numbers-to-99', sub: 'tens-ones', a: 46 }),
      () => ({ kind: 'g1-numbers-to-99', sub: 'compare', a: 27, b: 72 }),
      () => ({ kind: 'g1-adding-within-100', sub: 'make-new-ten', a: 28, b: 5 }),
      () => ({ kind: 'g1-adding-within-100', sub: 'ten-more-less', a: 56, b: -10 }),
      () => ({ kind: 'g1-length-measurement', sub: 'order-three', lenA: 4, lenB: 6, lenC: 9 }),
      () => ({ kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 7, itemLabel: 'crayon' }),
      () => ({ kind: 'g1-geometry-time', sub: 'shares', label: 'Circle', valueA: 4, valueB: 1 }),
      () => ({ kind: 'g1-geometry-time', sub: 'time', label: 'Math Time', valueA: 7, valueB: 30 }),
      // Grade 2 studios
      () => ({ kind: 'g2-add-sub-data', sub: 'within-20', op: rng() < 0.5 ? 'add' : 'sub', a: 12, b: 5 }),
      () => ({ kind: 'g2-add-sub-data', sub: 'graph', title: 'Class Pets', catA: 'Dogs', countA: 8, catB: 'Cats', countB: 5 }),
      () => ({ kind: 'g2-add-sub-100', op: rng() < 0.5 ? 'add' : 'sub', a: 54, b: 27 }),
      () => ({ kind: 'g2-measuring-length', sub: rng() < 0.5 ? 'measure' : 'compare', unit: rng() < 0.5 ? 'in' : 'cm', lenA: 9, lenB: 4, itemLabel: 'crayon' }),
      () => ({ kind: 'g2-number-line-ops', op: rng() < 0.5 ? 'add' : 'sub', start: 48, change: 25 }),
      () => ({ kind: 'g2-numbers-to-1000', sub: 'place-value', a: 342 }),
      () => ({ kind: 'g2-numbers-to-1000', sub: 'skip-count', a: 275, step: 10 }),
      () => ({ kind: 'g2-numbers-to-1000', sub: 'compare', a: 312, b: 289 }),
      () => ({ kind: 'g2-geometry-time-money', sub: 'time', label: 'Art Class', valueA: 8, valueB: 25 }),
      () => ({ kind: 'g2-geometry-time-money', sub: 'money', label: 'coins', valueA: 67 }),
      () => ({ kind: 'g2-geometry-time-money', sub: 'shares', label: 'thirds', valueA: 3, valueB: 2 }),
      () => ({ kind: 'g2-add-sub-1000-arrays', sub: 'add-sub-1000', op: rng() < 0.5 ? 'add' : 'sub', a: 465, b: 182 }),
      () => ({ kind: 'g2-add-sub-1000-arrays', sub: 'odd-even', a: 14 }),
      () => ({ kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 3, b: 4 }),
      // Existing 10 Grade 5 studios
      () => ({ kind: 'box-division', dividend: 120 + Math.floor(rng() * 8800), divisor: 12 + Math.floor(rng() * 36) }),
      () => ({ kind: 'whole-multiply', a: 12 + Math.floor(rng() * 480), b: 12 + Math.floor(rng() * 75) }),
      () => ({ kind: 'fractions-division', sub: 'fair-share', a: 1 + Math.floor(rng() * 7), b: 2 + Math.floor(rng() * 7) }),
      () => {
        const d = 2 + Math.floor(rng() * 8);
        return { kind: 'fractions-division', sub: 'whole-frac', w: 1 + Math.floor(rng() * 7), n: 1 + Math.floor(rng() * (d - 1)), d };
      },
      () => ({ kind: 'fractions-ops', sub: 'area', aLabel: `${1 + Math.floor(rng() * 3)}/4`, bLabel: `${1 + Math.floor(rng() * 4)}/5` }),
      () => ({ kind: 'fractions-ops', sub: 'scaling', startValue: String(1 + Math.floor(rng() * 12)), factorLabel: `${1 + Math.floor(rng() * 5)}/4` }),
      () => ({ kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 1 + Math.floor(rng() * 6), unitDen: 2 + Math.floor(rng() * 5) }),
      () => ({ kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 2 + Math.floor(rng() * 5), unitDen: 2 + Math.floor(rng() * 5) }),
      () => ({ kind: 'powers-of-ten', sub: 'exponents', input: '4.75', op: rng() < 0.5 ? 'mul' : 'div', exp: 1 + Math.floor(rng() * 3), powerSymbol: '10²' }),
      () => ({ kind: 'powers-of-ten', sub: 'metric', value: '3.5', fromUnit: 'km', toUnit: 'm', op: 'mul', exp: 3 }),
      () => ({ kind: 'coordinate-plane', sub: 'plot', x: 1 + Math.floor(rng() * 9), y: 1 + Math.floor(rng() * 9) }),
      () => ({ kind: 'coordinate-plane', sub: 'shapes', shapeName: 'Rectangle', missingLabel: 'D' }),
      () => ({ kind: 'coordinate-plane', sub: 'patterns', ruleLabel: 'y = 2x', ruleX: 'Start 0, +1', ruleY: 'Start 0, +2' }),
      () => ({ kind: 'volume', l: 2 + Math.floor(rng() * 5), w: 2 + Math.floor(rng() * 4), h: 1 + Math.floor(rng() * 4) }),
      () => ({ kind: 'volume', l: 2 + Math.floor(rng() * 4), w: 2 + Math.floor(rng() * 3), h: 2 + Math.floor(rng() * 3), isComposite: true, secondLabel: '2 × 3 × 5' }),
      () => ({ kind: 'decimals-add-sub', op: rng() < 0.5 ? 'add' : 'sub', a: '4.75', b: '1.28' }),
      () => ({ kind: 'decimals-multiply', a: '2.4', b: '1.3' }),
      () => ({ kind: 'decimals-divide', dividend: '6.48', divisor: rng() < 0.5 ? '4' : '1.2' }),
      // 17 new studio kinds & sub-cases
      () => {
        const shift = rng() < 0.34 ? 2 : rng() < 0.5 ? -1 : 0;
        const factorLabel = shift === 2 ? '× 100' : shift === -1 ? '÷ 10' : '× 1';
        return { kind: 'decimals-place-value', sub: 'shift', input: `${(1 + Math.floor(rng() * 90)) / 10}`, factorLabel, shift };
      },
      () => ({ kind: 'decimals-place-value', sub: 'digit', number: `${1 + Math.floor(rng() * 8)}.${100 + Math.floor(rng() * 899)}`, placeLabel: rng() < 0.5 ? 'Tenths' : 'Hundredths' }),
      () => ({ kind: 'decimals-place-value', sub: 'compare', a: `${1 + Math.floor(rng() * 8)}.${1 + Math.floor(rng() * 9)}`, b: `${1 + Math.floor(rng() * 8)}.${10 + Math.floor(rng() * 89)}` }),
      () => ({ kind: 'decimals-place-value', sub: 'round', value: `${1 + Math.floor(rng() * 8)}.${100 + Math.floor(rng() * 899)}`, targetLabel: rng() < 0.5 ? 'Tenth' : 'Hundredth' }),
      () => ({ kind: 'fractions-unlike', op: 'add', aLabel: `${1 + Math.floor(rng() * 2)}/3`, bLabel: `${1 + Math.floor(rng() * 3)}/4` }),
      () => ({ kind: 'fractions-unlike', op: 'sub', aLabel: `2 ${1 + Math.floor(rng() * 3)}/4`, bLabel: '2/3' }),
      () => ({ kind: 'g3-equal-groups', groups: 1 + Math.floor(rng() * 9), size: 1 + Math.floor(rng() * 9), containerLabel: 'bags', itemLabel: 'apples' }),
      () => ({ kind: 'g3-scaled-graphs', title: 'Favorite Fruit', scale: rng() < 0.34 ? 2 : rng() < 0.5 ? 5 : 10, categoryLabel: 'Apples', iconCount: 1 + Math.floor(rng() * 8), unitWord: 'students' }),
      () => ({ kind: 'g3-area-multiplication', sub: 'tiling', rows: 2 + Math.floor(rng() * 7), cols: 2 + Math.floor(rng() * 7) }),
      () => {
        const cols = 4 + Math.floor(rng() * 6);
        return { kind: 'g3-area-multiplication', sub: 'distributive', rows: 2 + Math.floor(rng() * 7), cols, splitCol: 1 + Math.floor(rng() * (cols - 2)) };
      },
      () => ({ kind: 'g3-area-multiplication', sub: 'composite', outerRows: 5 + Math.floor(rng() * 4), outerCols: 5 + Math.floor(rng() * 4), cutRows: 1 + Math.floor(rng() * 3), cutCols: 1 + Math.floor(rng() * 3) }),
      () => ({ kind: 'g3-add-sub-1000', sub: 'round', value: 12 + Math.floor(rng() * 950), nearest: rng() < 0.5 ? 10 : 100 }),
      () => ({ kind: 'g3-add-sub-1000', sub: 'add', a: 100 + Math.floor(rng() * 400), b: 100 + Math.floor(rng() * 400) }),
      () => ({ kind: 'g3-add-sub-1000', sub: 'sub', a: 500 + Math.floor(rng() * 499), b: 100 + Math.floor(rng() * 399) }),
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'fact-family', total: a * b, knownA: a, knownB: b };
      },
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'fact-family', knownA: a, knownB: b, unknownRole: 'product' };
      },
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'share', total: a * b, knownA: a };
      },
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'group', total: a * b, knownB: b };
      },
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'unknown-factor', total: a * b, knownB: b, unknownRole: 'factorA' };
      },
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'unknown-factor', total: a * b, knownA: a, unknownRole: 'factorB' };
      },
      () => ({ kind: 'g3-fractions-number-line', sub: 'number-line', num: 1 + Math.floor(rng() * 5), den: 2 + Math.floor(rng() * 5) }),
      () => ({ kind: 'g3-fractions-number-line', sub: 'equivalence', numA: 1 + Math.floor(rng() * 2), denA: 3, denB: 6 }),
      () => ({ kind: 'g3-fractions-number-line', sub: 'compare', aLabel: `${1 + Math.floor(rng() * 3)}/4`, bLabel: `${1 + Math.floor(rng() * 5)}/8` }),
      () => ({ kind: 'g3-measurement-time', sub: 'time', startLabel: `${1 + Math.floor(rng() * 11)}:${10 + Math.floor(rng() * 45)}`, elapsedMinutes: rng() < 0.3 ? 0 : 10 + Math.floor(rng() * 45) }),
      () => ({ kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: `${1 + Math.floor(rng() * 4)} ${1 + Math.floor(rng() * 3)}/4` }),
      () => ({ kind: 'g3-measurement-time', sub: 'volume-mass', value: 150 + Math.floor(rng() * 700), unit: rng() < 0.5 ? 'mL' : 'g', secondValue: rng() < 0.5 ? 100 + Math.floor(rng() * 300) : undefined }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'classify', shapeName: rng() < 0.5 ? 'Rhombus' : 'Trapezoid' }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'perimeter', shapeName: 'Rectangle', sidesLabel: '8, 5, 8, 5' }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'missing-side', shapeName: 'Triangle', knownPerimeter: 21, knownSidesLabel: '6, 8' }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'area-perim', rectALabel: '2 × 6', rectBLabel: '3 × 4' }),
      () => ({ kind: 'g4-factors-multiples', sub: 'factors', target: 12 + Math.floor(rng() * 36) }),
      () => ({ kind: 'g4-factors-multiples', sub: 'prime', value: 11 + Math.floor(rng() * 25) }),
      () => ({ kind: 'g4-factors-multiples', sub: 'multiples', a: 3 + Math.floor(rng() * 6), b: rng() < 0.5 ? 4 + Math.floor(rng() * 6) : undefined }),
      () => ({ kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 1 + Math.floor(rng() * 3), den: 4, targetDen: 12 }),
      () => ({ kind: 'g4-fraction-equivalence', sub: 'benchmarks', num: 1 + Math.floor(rng() * 7), den: 8 }),
      () => ({ kind: 'g4-fraction-equivalence', sub: 'compare', aLabel: '2/3', bLabel: '3/5' }),
      () => ({ kind: 'g4-fraction-operations', sub: 'add-sub', op: rng() < 0.5 ? 'add' : 'sub', aLabel: '4/5', bLabel: '2/5' }),
      () => ({ kind: 'g4-fraction-operations', sub: 'mixed', op: rng() < 0.5 ? 'add' : 'sub', aLabel: '3 1/5', bLabel: '1 3/5' }),
      () => ({ kind: 'g4-fraction-operations', sub: 'whole-times', k: 2 + Math.floor(rng() * 5), fracLabel: `${1 + Math.floor(rng() * 4)}/6` }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'place-value', value: 10000 + Math.floor(rng() * 890000) }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'round-whole', value: 12000 + Math.floor(rng() * 800000), roundTo: rng() < 0.5 ? 1000 : 10000 }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '3', hundredthsOrB: '27', decKind: 'add' }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '0.4', hundredthsOrB: '0.38', decKind: 'compare' }),
      () => ({ kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 3 + Math.floor(rng() * 8), times: 2 + Math.floor(rng() * 7), unknown: 'total' }),
      () => {
        const base = 3 + Math.floor(rng() * 7);
        const times = 2 + Math.floor(rng() * 6);
        return { kind: 'g4-comparison-measurement', sub: 'times-as-many', base, total: base * times, unknown: 'times' };
      },
      () => {
        const base = 3 + Math.floor(rng() * 7);
        const times = 2 + Math.floor(rng() * 6);
        return { kind: 'g4-comparison-measurement', sub: 'times-as-many', times, total: base * times, unknown: 'base' };
      },
      () => ({ kind: 'g4-comparison-measurement', sub: 'conversion', major: 2 + Math.floor(rng() * 8), fromUnit: 'm', toUnit: 'cm', minor: rng() < 0.5 ? 25 : undefined }),
      () => ({ kind: 'g4-multi-digit-ops', sub: 'multiply', a: 120 + Math.floor(rng() * 800), b: 3 + Math.floor(rng() * 25) }),
      () => ({ kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 120 + Math.floor(rng() * 8000), divisor: 2 + Math.floor(rng() * 7) }),
      () => ({ kind: 'g4-angles-shapes', sub: 'protractor', deg: 15 + Math.floor(rng() * 150) }),
      () => {
        const partA = 20 + Math.floor(rng() * 50);
        const partB = 20 + Math.floor(rng() * 50);
        const unknowns = ['total', 'partA', 'partB', undefined] as const;
        return { kind: 'g4-angles-shapes', sub: 'angle-sums', partA, partB, total: partA + partB, unknown: unknowns[Math.floor(rng() * unknowns.length)] };
      },
      () => ({ kind: 'g4-angles-shapes', sub: 'shapes-symmetry', shapeName: rng() < 0.5 ? 'Rectangle' : 'Square' }),
    ];

    const totalRuns = Math.max(600, specs.length * 10);
    for (let i = 0; i < totalRuns; i++) {
      const spec = specs[i % specs.length]();
      const wp = buildWordProblem(spec);
      const expectedGrade = spec.kind.startsWith('gk-')
        ? 0
        : spec.kind.startsWith('g1-')
          ? 1
          : spec.kind.startsWith('g2-')
            ? 2
            : spec.kind.startsWith('g3-')
              ? 3
              : spec.kind.startsWith('g4-')
                ? 4
                : 5;
      expect(wp.grade).toBe(expectedGrade);
      expect(wp.standard).toMatch(standardRegex);
      expect(wp.operationSummary && wp.operationSummary.length > 0 && wp.operationSummary.length <= 160).toBe(true);
      expect(wp.scenario.trim().length).toBeGreaterThan(20);
      expect(wp.clueReason.trim().length).toBeGreaterThan(15);
      expect(wp.category.trim().length).toBeGreaterThan(0);
      expect(wp.cluePhrases.length).toBeGreaterThan(0);
      expect(wp.scenario).not.toMatch(/\bNaN\b|\bundefined\b/);
      expect(wp.scenario).not.toMatch(/\d+\.\d{5,}/);
      for (const phrase of wp.cluePhrases) {
        expect(wp.scenario).toContain(phrase);
      }
      for (const token of wp.requiredNumbers ?? []) {
        expect(wp.scenario).toContain(token);
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests Kindergarten Sprint generators (600 runs each) for validity, bounds, and feedback accuracy', () => {
    const rng = makeSeededRng(90909);

    let prevU1Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit1SprintProblem('all', rng, prevU1Key);
      const key = getGkUnit1SprintKey(p);
      expect(key).not.toBe(prevU1Key);
      prevU1Key = key;
      const ans = Number(p.answer);
      expect(ans).toBeGreaterThanOrEqual(1);
      expect(ans).toBeLessThanOrEqual(10);
      if (p.kind === 'count-forward') {
        expect(getCountForwardFeedback(p.answer, p.forwardSolution).ok).toBe(true);
      } else {
        expect(getCounting10Feedback(p.answer, p.solution.count).ok).toBe(true);
      }
    }

    let prevU2Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit2SprintProblem('all', rng, prevU2Key);
      const key = getGkUnit2SprintKey(p);
      expect(key).not.toBe(prevU2Key);
      prevU2Key = key;
      if (p.kind === 'compare-greater-number') {
        expect(getCompareNumericFeedback(p.answer, Number(p.answer), p.solution, p.targetKind).ok).toBe(true);
      } else {
        expect(getCompareChoiceFeedback(p.answer, p.solution, p.kind === 'compare-groups-choice' ? p.spacedWiderB : false).ok).toBe(true);
      }
    }

    let prevU3Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit3SprintProblem('all', rng, prevU3Key);
      const key = getGkUnit3SprintKey(p);
      expect(key).not.toBe(prevU3Key);
      prevU3Key = key;
      if (p.kind === 'identify-shape') {
        expect(getFlatShapeChoiceFeedback(p.answer, p.shape, p.rotationDeg).ok).toBe(true);
      } else if (p.kind === 'count-sides') {
        expect(getFlatShapeCountFeedback(p.answer, p.shape, p.attribute).ok).toBe(true);
      } else if (p.kind === 'position') {
        expect(getPositionFeedback(p.answer, p.scene).ok).toBe(true);
      } else {
        expect(getPuzzleCountFeedback(p.answer, p.puzzle).ok).toBe(true);
      }
    }

    let prevU4Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit4SprintProblem('all', rng, prevU4Key);
      const key = getGkUnit4SprintKey(p);
      expect(key).not.toBe(prevU4Key);
      prevU4Key = key;
      expect(p.solution.answer).toBeGreaterThanOrEqual(0);
      expect(p.solution.answer).toBeLessThanOrEqual(10);
      expect(getGkAddSubFeedback(p.answer, p.solution).ok).toBe(true);
    }

    let prevU5Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit5SprintProblem('all', rng, prevU5Key);
      const key = getGkUnit5SprintKey(p);
      expect(key).not.toBe(prevU5Key);
      prevU5Key = key;
      expect(p.solution.answer).toBeGreaterThanOrEqual(0);
      expect(p.solution.answer).toBeLessThanOrEqual(10);
      expect(getGkMake10Feedback(p.answer, p.solution).ok).toBe(true);
    }

    let prevU6Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit6SprintProblem('all', rng, prevU6Key);
      const key = getGkUnit6SprintKey(p);
      expect(key).not.toBe(prevU6Key);
      prevU6Key = key;
      expect(p.solution.answer).toBeGreaterThanOrEqual(1);
      expect(p.solution.answer).toBeLessThanOrEqual(20);
      expect(getGkTeenFeedback(p.answer, p.solution).ok).toBe(true);
    }

    let prevU7Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateGkUnit7SprintProblem('all', rng, prevU7Key);
      const key = getGkUnit7SprintKey(p);
      expect(key).not.toBe(prevU7Key);
      prevU7Key = key;
      if (p.kind === 'solid-faces') {
        const shape = GK_SOLID_SHAPES.find((s) => s.id === p.shapeId)!;
        expect(getGkSolidFaceCountFeedback(p.answer, shape).ok).toBe(true);
      } else if (p.kind === 'measure-value') {
        expect(Number(p.answer)).toBeGreaterThan(0);
      } else {
        const cat = p.sortSet!.categories[p.targetCategoryIdx!];
        const others = p.sortSet!.categories.filter((_, idx) => idx !== p.targetCategoryIdx).map((c) => c.count);
        expect(getGkSortCountFeedback(p.answer, cat.count, cat.label, others).ok).toBe(true);
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests Grade 1 Sprint generators (600 runs each) for validity, bounds, and feedback accuracy', () => {
    const rng = makeSeededRng(101010);

    let prevU1Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit1SprintProblem('all', rng, prevU1Key);
      const key = getG1Unit1SprintKey(p);
      expect(key).not.toBe(prevU1Key);
      prevU1Key = key;
      if (p.kind === 'within-10') {
        expect(p.solution.answer).toBeGreaterThanOrEqual(0);
        expect(p.solution.answer).toBeLessThanOrEqual(10);
        expect(getWithin10Feedback(p.answer, p.solution).ok).toBe(true);
      } else {
        expect(getG1DataFeedback(p.answer, p.question).ok).toBe(true);
      }
    }

    let prevU2Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit2SprintProblem('all', rng, prevU2Key);
      const key = getG1Unit2SprintKey(p);
      expect(key).not.toBe(prevU2Key);
      prevU2Key = key;
      if (p.kind === 'number-bonds') {
        expect(getStoryBondFeedback(p.answer, p.solution).ok).toBe(true);
      } else if (p.evaluation) {
        expect(getBalanceEqFeedback(p.answer, p.evaluation).ok).toBe(true);
      } else if (p.missing) {
        expect(getBalanceEqFeedback(p.answer, p.missing).ok).toBe(true);
      }
    }

    let prevU3Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit3SprintProblem('all', rng, prevU3Key);
      const key = getG1Unit3SprintKey(p);
      expect(key).not.toBe(prevU3Key);
      prevU3Key = key;
      expect(p.solution.answer).toBeGreaterThanOrEqual(0);
      expect(p.solution.answer).toBeLessThanOrEqual(20);
      expect(getG1Within20Feedback(p.answer, p.solution).ok).toBe(true);
    }

    let prevU4Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit4SprintProblem('all', rng, prevU4Key);
      const key = getG1Unit4SprintKey(p);
      expect(key).not.toBe(prevU4Key);
      prevU4Key = key;
      if (p.kind === 'tens-ones') {
        const expected =
          p.subKind === 'value'
            ? p.value
            : p.subKind === 'tens'
              ? p.decomposition.tens
              : p.decomposition.ones;
        expect(getTensOnesFeedback(p.answer, expected, p.subKind).ok).toBe(true);
      } else if (p.kind === 'compare') {
        expect(getCompare99Feedback(p.answer, p.a, p.b).ok).toBe(true);
      } else {
        expect(p.neighbor.valid).toBe(true);
        expect(p.neighbor.to).toBeGreaterThanOrEqual(1);
        expect(p.neighbor.to).toBeLessThanOrEqual(120);
      }
    }

    let prevU5Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit5SprintProblem('all', rng, prevU5Key);
      const key = getG1Unit5SprintKey(p);
      expect(key).not.toBe(prevU5Key);
      prevU5Key = key;
      expect(p.solution.answer).toBeGreaterThanOrEqual(0);
      expect(p.solution.answer).toBeLessThanOrEqual(100);
      expect(getAddingWithin100Feedback(p.answer, p.solution).ok).toBe(true);
    }

    let prevU6Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit6SprintProblem('all', rng, prevU6Key);
      const key = getG1Unit6SprintKey(p);
      expect(key).not.toBe(prevU6Key);
      prevU6Key = key;
      if (p.kind === 'order-three') {
        expect(validateThreeLengths(p.items).valid).toBe(true);
        expect(getLengthOrderFeedback([...p.expectedIds], [...p.expectedIds]).ok).toBe(true);
      } else {
        expect(p.lengthCubes).toBeGreaterThanOrEqual(3);
        expect(p.lengthCubes).toBeLessThanOrEqual(14);
        expect(getCubeMeasureFeedback(p.answer, p.lengthCubes, 'aligned').ok).toBe(true);
      }
    }

    let prevU7Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG1Unit7SprintProblem('all', rng, prevU7Key);
      const key = getG1Unit7SprintKey(p);
      expect(key).not.toBe(prevU7Key);
      prevU7Key = key;
      if (p.kind === 'telling-time') {
        expect(getG1TimeFeedback(p.answer, p.hour, p.minute).ok).toBe(true);
      } else if (p.kind === 'equal-shares') {
        expect(getG1SharesFeedback(p.answer, p.parts, p.shadedParts).ok).toBe(true);
      } else {
        expect(Number.parseInt(p.answer, 10)).toBeGreaterThanOrEqual(0);
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests Grade 2 Sprint generators (600 runs each) for validity, bounds, and feedback accuracy', () => {
    const rng = makeSeededRng(202020);

    let prevU1Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit1SprintProblem('all', rng, prevU1Key);
      const key = getG2Unit1SprintKey(p);
      expect(key).not.toBe(prevU1Key);
      prevU1Key = key;
      if (p.kind === 'within-20') {
        expect(getWithin20Feedback(String(p.solution.answer), p.solution).ok).toBe(true);
      } else {
        expect(getUnscaledGraphFeedback(String(p.question.answer), p.question).ok).toBe(true);
      }
    }

    let prevU2Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit2SprintProblem('all', rng, prevU2Key);
      const key = getG2Unit2SprintKey(p);
      expect(key).not.toBe(prevU2Key);
      prevU2Key = key;
      if (p.kind === 'base-ten') {
        expect(getAddSub100Feedback(String(p.solution.answer), p.solution).ok).toBe(true);
      } else {
        expect(getStory100Feedback(String(p.story.answer), p.story).ok).toBe(true);
      }
    }

    let prevU3Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit3SprintProblem('all', rng, prevU3Key);
      const key = getG2Unit3SprintKey(p);
      expect(key).not.toBe(prevU3Key);
      prevU3Key = key;
      if (p.kind === 'ruler') {
        expect(getRulerMeasureFeedback(String(p.answer), p.length, p.unit, p.startTick).ok).toBe(true);
      } else if (p.kind === 'compare') {
        expect(getLengthCompareFeedback(String(p.answer), p.lenA, p.lenB, p.unit).ok).toBe(true);
      } else {
        expect(getLinePlotFeedback(String(p.expected), p.expected, p.questionKind).ok).toBe(true);
      }
    }

    let prevU4Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit4SprintProblem('all', rng, prevU4Key);
      const key = getG2Unit4SprintKey(p);
      expect(key).not.toBe(prevU4Key);
      prevU4Key = key;
      if (p.kind === 'missing-jump') {
        expect(Number.parseInt(p.answer, 10)).toBe(p.solution.delta);
      } else {
        expect(getNumberLineFeedback(p.answer, p.solution).ok).toBe(true);
      }
    }

    let prevU5Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit5SprintProblem('all', rng, prevU5Key);
      const key = getG2Unit5SprintKey(p);
      expect(key).not.toBe(prevU5Key);
      prevU5Key = key;
      if (p.kind === 'place-value') {
        expect(getPlaceValue1000Feedback(String(p.expected), p.expected, p.subKind).ok).toBe(true);
      } else if (p.kind === 'skip-count') {
        expect(getSkipCountFeedback(String(p.expected), p.values, p.missingIdx, p.step).ok).toBe(true);
      } else {
        expect(getCompare1000Feedback(p.answer, p.a, p.b).ok).toBe(true);
      }
    }

    let prevU6Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit6SprintProblem('all', rng, prevU6Key);
      const key = getG2Unit6SprintKey(p);
      expect(key).not.toBe(prevU6Key);
      prevU6Key = key;
      if (p.kind === 'time') {
        expect(getTime5MinFeedback(p.answer, p.hour, p.minute).ok).toBe(true);
      } else if (p.kind === 'money') {
        expect(getMoneyFeedback(p.answer, p.coins, p.bills).ok).toBe(true);
      } else if (p.subKind === 'equal-shares' && p.parts) {
        expect(getEqualSharesFeedback(p.answer, p.answer, p.parts).ok).toBe(true);
      } else {
        expect(Number.isInteger(Number(p.answer)) && Number(p.answer) >= 3).toBe(true);
      }
    }

    let prevU7Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG2Unit7SprintProblem('all', rng, prevU7Key);
      const key = getG2Unit7SprintKey(p);
      expect(key).not.toBe(prevU7Key);
      prevU7Key = key;
      if (p.kind === 'add-sub-1000') {
        expect(getG2AddSub1000Feedback(String(p.solution.result), p.solution).ok).toBe(true);
      } else if (p.kind === 'odd-even') {
        expect(getOddEvenFeedback(p.answer, p.n).ok).toBe(true);
      } else {
        expect(getArray25Feedback(String(p.solution.total), p.rows, p.cols).ok).toBe(true);
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests Grade 3 Sprint generators (600 runs each) for validity, bounds, and feedback accuracy', () => {
    const rng = makeSeededRng(303030);

    // G3 Unit 1A: Equal Groups
    let prevU1AKey: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateEqualGroupsSprintProblem(rng, prevU1AKey);
      expect(p.key).not.toBe(prevU1AKey);
      prevU1AKey = p.key;
      expect(Number.isInteger(p.groups) && p.groups >= 2 && p.groups <= 10).toBe(true);
      expect(Number.isInteger(p.size) && p.size >= 2 && p.size <= 10).toBe(true);
      expect(p.product).toBe(p.groups * p.size);
      expect(getEqualGroupsFeedback(String(p.product), p.groups, p.size).ok).toBe(true);
    }

    // G3 Unit 1B: Scaled Graphs
    let prevU1BKey: string | undefined;
    for (let i = 0; i < 600; i++) {
      const item = generateScaledGraphSprintItem(rng, prevU1BKey);
      expect(item.key).not.toBe(prevU1BKey);
      prevU1BKey = item.key;
      expect([2, 5, 10]).toContain(item.dataset.scale);
      for (const cat of item.dataset.categories) {
        expect(Number.isInteger(cat.iconCount) && cat.iconCount >= 1 && cat.iconCount <= 8).toBe(true);
      }
      expect(Number.isFinite(item.question.answer) && item.question.answer >= 0).toBe(true);
      expect(getScaledGraphFeedback(String(item.question.answer), item.question, item.dataset.scale).ok).toBe(true);
    }

    // G3 Unit 2: Area & Multiplication
    let prevU2Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG3Unit2SprintProblem('all', rng, prevU2Key);
      expect(p.key).not.toBe(prevU2Key);
      prevU2Key = p.key;
      expect(Number.isInteger(p.answer) && p.answer > 0).toBe(true);
      if (p.kind === 'tiling') {
        expect(p.rows).toBeGreaterThanOrEqual(2);
        expect(p.rows).toBeLessThanOrEqual(9);
        expect(p.cols).toBeGreaterThanOrEqual(2);
        expect(p.cols).toBeLessThanOrEqual(9);
        expect(getTilingFeedback(String(p.answer), p.rows, p.cols).ok).toBe(true);
      } else if (p.kind === 'distributive') {
        expect(p.splitCol).toBeGreaterThanOrEqual(1);
        expect(p.splitCol).toBeLessThan(p.cols);
        expect(getDistributiveFeedback(String(p.answer), p.rows, p.cols, p.splitCol).ok).toBe(true);
      } else {
        const sol = solveCompositeLShape(p.outerRows, p.outerCols, p.cutRows, p.cutCols);
        expect(sol.totalArea).toBe(p.answer);
        expect(getCompositeFeedback(String(p.answer), sol).ok).toBe(true);
      }
    }

    // G3 Unit 3: Add & Subtract Within 1,000 (0..1000 bounds & consecutive duplicate prevention)
    let prevU3Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG3Unit3SprintProblem(undefined, rng, prevU3Key);
      expect(p.key).not.toBe(prevU3Key);
      prevU3Key = p.key;

      if (p.kind === 'round') {
        expect(p.value).toBeGreaterThanOrEqual(1);
        expect(p.value).toBeLessThanOrEqual(999);
        expect(p.roundingResult.rounded).toBeGreaterThanOrEqual(0);
        expect(p.roundingResult.rounded).toBeLessThanOrEqual(1000);
        expect(getRoundingFeedback(p.roundingResult, p.answer).ok).toBe(true);
      } else if (p.kind === 'add') {
        expect(p.a + p.b).toBeLessThanOrEqual(1000);
        expect(p.solution.sum).toBe(p.a + p.b);
        expect(getAddSprintFeedback(p.solution, p.answer).ok).toBe(true);
      } else {
        expect(p.a).toBeLessThanOrEqual(1000);
        expect(p.a).toBeGreaterThan(p.b);
        expect(p.solution.difference).toBeGreaterThan(0);
        expect(getSubSprintFeedback(p.solution, p.answer).ok).toBe(true);
      }
    }

    // G3 Unit 4: Relating Multiplication to Division
    let prevU4Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG3Unit4SprintProblem('all', rng, prevU4Key);
      expect(p.key).not.toBe(prevU4Key);
      prevU4Key = p.key;
      expect(p.divisor).toBeGreaterThan(0);
      expect(p.product).toBe(p.factorA * p.factorB);
      expect(p.expected).toBeGreaterThan(0);
      const mode =
        p.variant === 'fact-triangle'
          ? 'fact-family'
          : p.variant === 'equal-share'
            ? 'share'
            : p.variant === 'equal-group'
              ? 'group'
              : 'unknown-factor';
      expect(
        getMultiplicationDivisionFeedback({
          userInput: String(p.expected),
          expected: p.expected,
          product: p.product,
          knownValue: p.knownValue,
          mode,
          isFindingProduct: p.unknown === 'product',
        }).ok
      ).toBe(true);
    }

    // G3 Unit 5: Fractions as Numbers (valid fractions & consecutive duplicate prevention)
    let prevU5Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG3Unit5SprintProblem(undefined, rng, prevU5Key);
      expect(p.key).not.toBe(prevU5Key);
      prevU5Key = p.key;

      if (p.kind === 'number-line') {
        expect(p.den).toBeGreaterThan(0);
        expect(p.num).toBeGreaterThanOrEqual(0);
        expect(p.num).toBeLessThanOrEqual(p.maxWhole * p.den);
        expect(checkNumberLineFractionAttempt(p.num, p.den, String(p.num), String(p.den)).ok).toBe(true);
      } else if (p.kind === 'equivalence') {
        expect(p.baseDen).toBeGreaterThan(0);
        expect(p.targetDen).toBeGreaterThan(0);
        expect(
          checkEquivalenceAttempt(p.baseNum, p.baseDen, String(p.answerNum), String(p.targetDen), {
            targetDen: p.targetDen,
          }).ok
        ).toBe(true);
      } else {
        expect(p.a.den).toBeGreaterThan(0);
        expect(p.b.den).toBeGreaterThan(0);
        expect(checkG3CompareAttempt(p.a, p.b, p.answer).ok).toBe(true);
      }
    }

    // G3 Unit 6: Measurement, Time & Line Plots
    let prevU6Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG3Unit6SprintProblem(undefined, rng, prevU6Key);
      expect(p.key).not.toBe(prevU6Key);
      prevU6Key = p.key;
      if (p.kind === 'clock-read' || p.kind === 'add-time') {
        expect(p.expectedTime.hour).toBeGreaterThanOrEqual(1);
        expect(p.expectedTime.hour).toBeLessThanOrEqual(12);
        expect(p.expectedTime.minute).toBeGreaterThanOrEqual(0);
        expect(p.expectedTime.minute).toBeLessThanOrEqual(59);
        expect(
          checkTimeAnswer(p.expectedTime, String(p.expectedTime.hour), String(p.expectedTime.minute)).ok
        ).toBe(true);
      } else if (p.kind === 'elapsed-minutes') {
        expect(p.expectedMinutes).toBeGreaterThan(0);
        expect(
          checkElapsedMinutesAnswer(
            { hour: p.startHour, minute: p.startMinute },
            { hour: p.endHour, minute: p.endMinute },
            p.expectedMinutes,
            String(p.expectedMinutes)
          ).ok
        ).toBe(true);
      } else if (p.kind === 'read-ruler') {
        expect(p.quarters).toBeGreaterThan(0);
        const mixed = quarterInchesToMixed(p.quarters);
        expect(
          checkQuarterInchAnswer(p.quarters, String(mixed.whole), String(mixed.num), String(mixed.den)).ok
        ).toBe(true);
      } else if (p.kind === 'line-plot-query') {
        if (p.answerInputType === 'quarters') {
          expect(p.expectedQuarters).toBeDefined();
          expect(p.expectedQuarters!).toBeGreaterThanOrEqual(0);
          const mixed = quarterInchesToMixed(p.expectedQuarters!);
          expect(
            checkQuarterInchAnswer(p.expectedQuarters!, String(mixed.whole), String(mixed.num), String(mixed.den)).ok
          ).toBe(true);
        } else {
          expect(p.expectedCount).toBeGreaterThan(0);
        }
      } else if (p.kind === 'measure-read' || p.kind === 'measure-story') {
        expect(p.expected).toBeGreaterThan(0);
        expect(checkMeasureAnswer(p.expected, p.unit, String(p.expected), { op: p.op, valueA: p.valueA, valueB: p.valueB }).ok).toBe(true);
      }
    }

    // G3 Unit 7: Shapes and Perimeter (valid closed polygons & consecutive duplicate prevention)
    let prevU7Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG3Unit7SprintProblem(undefined, rng, prevU7Key);
      expect(p.key).not.toBe(prevU7Key);
      prevU7Key = p.key;

      if (p.kind === 'perimeter') {
        expect(validateSides(p.sides).valid).toBe(true);
        expect(p.answer).toBeGreaterThan(0);
        expect(getPerimeterFeedback(p.sides, p.answer, p.polygonKind).ok).toBe(true);
      } else if (p.kind === 'missing-side') {
        expect(validateSides(p.sides).valid).toBe(true);
        expect(p.answer).toBeGreaterThan(0);
        const knownSides = p.sides.filter((_, idx) => idx !== p.missingIndex);
        expect(getMissingSideFeedback(p.knownPerimeter, knownSides, p.answer).ok).toBe(true);
      } else if (p.kind === 'same-area-perim') {
        expect(p.answer).toBeGreaterThan(0);
        expect(
          getSameAreaPerimFeedback({
            targetMetric: p.targetMetric,
            rows: p.rowsB,
            cols: p.colsB,
            guess: p.answer,
          }).ok
        ).toBe(true);
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests Grade 4 Sprint generators (600 runs each) for validity, bounds, and feedback accuracy', () => {
    const rng = makeSeededRng(404040);

    // G4 Unit 1: Factors, Primes & Multiples
    let prevG4U1Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit1SprintProblem(undefined, rng, prevG4U1Key);
      const key = getG4Unit1SprintKey(p);
      expect(key).not.toBe(prevG4U1Key);
      prevG4U1Key = key;
      if (p.kind === 'factor-pair') {
        expect(p.knownFactor * p.answer).toBe(p.target);
        expect(getFactors(p.target)).toContain(p.answer);
      } else if (p.kind === 'prime-check') {
        expect(new Set(p.choices).size).toBe(p.choices.length);
        expect(p.choices).toContain(p.answer);
      } else {
        expect(Number.isInteger(p.answer) && p.answer > 0).toBe(true);
      }
    }

    // G4 Unit 2: Fraction Equivalence and Comparison
    let prevG4U2Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit2SprintProblem(undefined, rng, prevG4U2Key);
      const key = getG4Unit2SprintKey(p);
      expect(key).not.toBe(prevG4U2Key);
      prevG4U2Key = key;
      if (p.kind === 'equivalent-missing') {
        expect(p.baseDen).toBeGreaterThan(0);
        expect(p.targetDen).toBeGreaterThan(0);
        expect(checkEquivalentGuess(p.baseNum, p.baseDen, p.answer, p.targetDen).ok).toBe(true);
      } else if (p.kind === 'benchmark-sort') {
        expect(p.den).toBeGreaterThan(0);
        expect(compareToHalf(p.num, p.den)).toBe(p.answer);
      } else {
        expect(p.a.den).toBeGreaterThan(0);
        expect(p.b.den).toBeGreaterThan(0);
        expect(getFractionCompareFeedback(p.a, p.b, p.answer).ok).toBe(true);
      }
    }

    // G4 Unit 3: Extending Operations to Fractions
    let prevG4U3Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit3SprintProblem(undefined, rng, prevG4U3Key);
      const key = getG4Unit3SprintKey(p);
      expect(key).not.toBe(prevG4U3Key);
      prevG4U3Key = key;
      expect(p.den).toBeGreaterThan(0);
      expect(p.expected.den).toBeGreaterThan(0);
      expect(p.expected.num).toBeGreaterThanOrEqual(0);
      const parsed = parseFractionInput(p.formattedAnswer);
      expect(parsed).not.toBeNull();
      expect(fractionsEqual(parsed!, p.expected)).toBe(true);
      if (p.tab === 'add-sub') {
        expect(
          checkFractionOpsAttempt(
            { tab: 'add-sub', op: p.op, w1: 0, n1: p.aNum, d: p.den, w2: 0, n2: p.bNum, expected: p.expected },
            { rawText: p.formattedAnswer }
          ).ok
        ).toBe(true);
      } else if (p.tab === 'mixed') {
        expect(
          checkFractionOpsAttempt(
            {
              tab: 'mixed',
              op: p.op,
              w1: p.a.whole,
              n1: p.a.num,
              d: p.den,
              w2: p.b.whole,
              n2: p.b.num,
              expected: p.expected,
            },
            { rawText: p.formattedAnswer }
          ).ok
        ).toBe(true);
      } else {
        expect(
          checkFractionOpsAttempt(
            { tab: 'whole-times', op: 'mul', w1: 0, n1: p.num, d: p.den, w2: 0, n2: 0, k: p.k, expected: p.expected },
            { rawText: p.formattedAnswer }
          ).ok
        ).toBe(true);
      }
    }

    // G4 Unit 4: Hundredths to Hundred Thousands (HTh..O & hundredths bounds + prevKey)
    let prevU4Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit4SprintProblem(undefined, rng, prevU4Key);
      const key = getG4Unit4SprintKey(p);
      expect(key).not.toBe(prevU4Key);
      prevU4Key = key;

      if (p.kind === 'whole-build' || p.kind === 'whole-times-ten') {
        const parsed = parseWholeNumber(p.answer, 999_999);
        expect(parsed.valid).toBe(true);
        expect(parsed.value).toBeGreaterThanOrEqual(0);
        expect(parsed.value).toBeLessThanOrEqual(999_999);
      } else if (p.kind === 'round-whole') {
        expect(p.value).toBeGreaterThanOrEqual(0);
        expect(p.value).toBeLessThanOrEqual(999_999);
        const parsed = parseWholeNumber(p.answer, 1_000_000);
        expect(parsed.valid).toBe(true);
        expect(parsed.value).toBeGreaterThanOrEqual(0);
        expect(parsed.value).toBeLessThanOrEqual(1_000_000);
      } else if (p.kind === 'tenths-hundredths-add') {
        const parsed = parseHundredthsDecimal(p.answer);
        expect(parsed.valid).toBe(true);
        expect(parsed.scaledHundredths).toBeGreaterThan(0);
        expect(parsed.scaledHundredths).toBeLessThanOrEqual(999);
      } else if (p.kind === 'decimal-compare') {
        expect(['<', '=', '>']).toContain(p.answer);
        expect(parseHundredthsDecimal(p.a).valid).toBe(true);
        expect(parseHundredthsDecimal(p.b).valid).toBe(true);
      }
    }

    // G4 Unit 5: Comparison & Measurement
    let prevG4U5Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit5SprintProblem(undefined, rng, prevG4U5Key);
      const key = getG4Unit5SprintKey(p);
      expect(key).not.toBe(prevG4U5Key);
      prevG4U5Key = key;
      expect(Number.isInteger(p.answer) && p.answer > 0).toBe(true);
      if (p.kind === 'comparison') {
        expect(checkMultiplicativeComparisonGuess(p.base, p.times, p.unknown, p.answer).ok).toBe(true);
      } else {
        expect(p.spec.factor).toBeGreaterThan(0);
        expect(checkConversionGuess(p.convId, p.major, p.minor, p.answer).ok).toBe(true);
      }
    }

    // G4 Unit 6: Multi-Digit × and ÷
    let prevG4U6Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit6SprintProblem(undefined, rng, prevG4U6Key);
      const key = getG4Unit6SprintKey(p);
      expect(key).not.toBe(prevG4U6Key);
      prevG4U6Key = key;
      if (p.kind === 'multiply-1d' || p.kind === 'multiply-2d') {
        expect(p.solution.product).toBe(p.a * p.b);
        expect(Number.isInteger(p.solution.product) && p.solution.product > 0).toBe(true);
      } else {
        expect(p.divisor).toBeGreaterThan(0);
        expect(p.solution.remainder).toBeGreaterThanOrEqual(0);
        expect(p.solution.remainder).toBeLessThan(p.divisor);
        expect(p.solution.quotient * p.divisor + p.solution.remainder).toBe(p.dividend);
        expect(getDivisionSprintFeedback(p.solution, p.solution.quotient, p.solution.remainder).ok).toBe(true);
      }
    }

    // G4 Unit 7: Angles & Shapes (0..180° bounds, distinct choices, prevKey)
    let prevU7Key: string | undefined;
    for (let i = 0; i < 600; i++) {
      const p = generateG4Unit7SprintProblem(undefined, rng, prevU7Key);
      const key = getG4Unit7SprintKey(p);
      expect(key).not.toBe(prevU7Key);
      prevU7Key = key;

      if (p.kind === 'protractor-measure') {
        expect(p.deg).toBeGreaterThanOrEqual(0);
        expect(p.deg).toBeLessThanOrEqual(180);
        expect(getAngleMeasureFeedback(p.deg, p.answer).ok).toBe(true);
      } else if (p.kind === 'protractor-classify') {
        expect(p.deg).toBeGreaterThanOrEqual(0);
        expect(p.deg).toBeLessThanOrEqual(180);
        expect(new Set(p.choices).size).toBe(p.choices.length);
        expect(p.choices).toContain(p.answer);
      } else if (p.kind === 'angle-sum') {
        expect(p.total).toBeGreaterThan(0);
        expect(p.total).toBeLessThanOrEqual(180);
        expect(p.partA).toBeGreaterThan(0);
        expect(p.partB).toBeGreaterThan(0);
        const known = p.unknown === 'total' ? p.partA : p.unknown === 'partA' ? p.partB : p.partA;
        expect(
          getAngleSumFeedback({
            total: p.total,
            known,
            expected: p.answer,
            guess: p.answer,
            unknown: p.unknown,
          }).ok
        ).toBe(true);
      } else {
        expect(getShapeSymmetryFeedback(p.shapeId, p.answer).ok).toBe(true);
      }
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests all Grade 5 math generators (500+ runs each) for exactness, grid bounds, and duplicate prevention', () => {
    // Volume
    let prevCompId: string | undefined;
    for (let i = 0; i < 500; i++) {
      const prism = generateRandomPrism();
      const s = solveSinglePrism(prism);
      expect(s.volume).toBe(prism.l * prism.w * prism.h);
      expect(s.volume).toBeGreaterThan(0);

      const comp = generateRandomComposite(prevCompId);
      expect(comp.id).not.toBe(prevCompId);
      prevCompId = comp.id;
      const cs = solveCompositePrism(comp);
      expect(cs.totalVolume).toBe(cs.volA + cs.volB);
      expect(cs.totalVolume).toBeGreaterThan(0);
    }

    // Fractions Division
    let prevShare: string | undefined;
    let prevWholeFrac: string | undefined;
    for (let i = 0; i < 500; i++) {
      const fs = generateFairShareProblem(prevShare);
      expect(fs.key).not.toBe(prevShare);
      prevShare = fs.key;
      expect(fs.b).toBeGreaterThan(0);
      const fsSol = solveFairShare(fs.a, fs.b);
      expect(fsSol.rawFraction.den).toBeGreaterThan(0);

      const wf = generateWholeFracProblem(prevWholeFrac);
      expect(wf.key).not.toBe(prevWholeFrac);
      prevWholeFrac = wf.key;
      expect(wf.d).toBeGreaterThan(0);
      const wfSol = solveWholeTimesFraction(wf.w, wf.n, wf.d);
      expect(wfSol.simplified.den).toBeGreaterThan(0);
    }

    // Fractions Ops
    for (let i = 0; i < 500; i++) {
      const area = generateRandomAreaFraction();
      expect(area.a.den).toBeGreaterThan(0);
      expect(area.b.den).toBeGreaterThan(0);
      const areaSol = solveAreaFractionMultiply(area.a, area.b);
      expect(areaSol.simplified.den).toBeGreaterThan(0);

      const sc = generateRandomScaling();
      expect(sc.factor.den).toBeGreaterThan(0);
      const scSol = solveScaling(sc.startValue, sc.factor);
      expect(['less', 'equal', 'greater']).toContain(scSol.relation);

      const ud = generateRandomUnitDiv();
      expect(ud.whole).toBeGreaterThan(0);
      expect(ud.unitDen).toBeGreaterThan(0);
      const udSol = solveUnitFractionDivision(ud.kind, ud.whole, ud.unitDen);
      expect(udSol.answer.den).toBeGreaterThan(0);
    }

    // Whole Multiply & Box Division
    for (let i = 0; i < 500; i++) {
      const wm = generateRandomWholeMultiply(i % 2 === 0 ? '2x2' : '3x2');
      const wmSol = solveWholeMultiply(wm.a, wm.b);
      expect(wmSol.product).toBe(wm.a * wm.b);

      const div = generateRandomDivisionProblem({
        digits: i % 3 === 0 ? '3' : i % 3 === 1 ? '4' : 'mixed',
        remainderMode: i % 2 === 0 ? 'exact' : 'remainders',
      });
      expect(div.divisor).toBeGreaterThan(0);
      const divSol = solveBoxDivision(div.dividend, div.divisor);
      expect(divSol.remainder).toBeGreaterThanOrEqual(0);
      expect(divSol.remainder).toBeLessThan(div.divisor);
      expect(divSol.quotient * div.divisor + divSol.remainder).toBe(div.dividend);
    }

    // Decimals Place Value (H..th chart bounds + prev prevention)
    let prevShift: string | undefined;
    let prevCmp: string | undefined;
    let prevRound: string | undefined;
    let prevDigit: string | undefined;
    for (let i = 0; i < 500; i++) {
      const sq = generateShiftQuestion(prevShift);
      expect(sq.key).not.toBe(prevShift);
      prevShift = sq.key;
      const shifted = shiftDecimalPowerOf10(sq.number, sq.shift);
      expect(shifted.valid).toBe(true);
      expect(exactNumericStringsEqual(shifted.result, sq.answer)).toBe(true);
      expect(parseDecimal(shifted.result).valid).toBe(true); // Fits H..th chart (0..999.999)

      const cq = generateCompareQuestion(prevCmp);
      expect(cq.key).not.toBe(prevCmp);
      prevCmp = cq.key;
      expect(compareDecimals(cq.a, cq.b).relation).toBe(cq.result.relation);

      const rq = generateRoundQuestion(prevRound);
      expect(rq.key).not.toBe(prevRound);
      prevRound = rq.key;
      const roundCheck = roundDecimal(rq.value, rq.target);
      expect(decimalsEqual(roundCheck.roundedStr, rq.result.roundedStr)).toBe(true);

      const dq = generateIdentifyDigitQuestion(prevDigit);
      expect(dq.key).not.toBe(prevDigit);
      prevDigit = dq.key;
      expect(Number(dq.answer)).toBeGreaterThanOrEqual(0);
      expect(Number(dq.answer)).toBeLessThanOrEqual(9);
    }

    // Decimals Add/Sub (non-negative sub + prevKey)
    let prevAddSub: string | undefined;
    for (let i = 0; i < 500; i++) {
      const p = generateAddSubProblem({ op: 'mixed', prevKey: prevAddSub });
      expect(p.key).not.toBe(prevAddSub);
      prevAddSub = p.key;
      const sol = solveDecimalAddSub(p.a, p.b, p.op);
      expect(Number.parseFloat(sol.resultStr)).toBeGreaterThanOrEqual(0);
    }

    // Fractions Unlike (non-zero distinct dens, non-negative sub + prevKey)
    let prevUnlike: string | undefined;
    for (let i = 0; i < 500; i++) {
      const p = generateRandomUnlikeProblem('all', prevUnlike);
      expect(p.key).not.toBe(prevUnlike);
      prevUnlike = p.key;
      expect(p.a.den).toBeGreaterThan(0);
      expect(p.b.den).toBeGreaterThan(0);
      expect(p.a.den).not.toBe(p.b.den);
      const sol = solveUnlikeFractions(p.op, p.a, p.b);
      expect(sol.simplified.den).toBeGreaterThan(0);
      expect(sol.simplified.num).toBeGreaterThanOrEqual(0);
    }

    // Powers of 10 & Metric (TTh..th bounds + excludeKey)
    let prevPowKey: string | undefined;
    let prevMetricId: string | undefined;
    for (let i = 0; i < 500; i++) {
      const ps = generateRandomPowerShift(prevPowKey);
      const psKey = `${ps.input}-${ps.op}-${ps.exp}`;
      expect(psKey).not.toBe(prevPowKey);
      prevPowKey = psKey;
      const res = shiftByPowerOfTen(ps.input, ps.op, ps.exp);
      expect(res.valid).toBe(true);
      for (const s of [res.input, res.result]) {
        const [intPart = '0', fracPart = ''] = s.split('.');
        expect(intPart.length).toBeLessThanOrEqual(5); // TTh..O
        expect(fracPart.length).toBeLessThanOrEqual(3); // t..th
      }

      const mp = generateRandomMetricProblem(prevMetricId);
      expect(mp.id).not.toBe(prevMetricId);
      prevMetricId = mp.id;
      const mRes = shiftByPowerOfTen(mp.value, mp.op, mp.exponent);
      expect(mRes.valid).toBe(true);
      expect(exactNumericStringsEqual(mRes.result, mp.result)).toBe(true);
    }

    // Decimals Multiply (prevKey)
    let prevDecMul: string | undefined;
    for (let i = 0; i < 500; i++) {
      const p = generateMultiplyProblem({ model: 'mixed', prevKey: prevDecMul });
      expect(p.key).not.toBe(prevDecMul);
      prevDecMul = p.key;
      if (p.model === 'overlap') {
        const aT = Number(p.a.split('.')[1]);
        const bT = Number(p.b.split('.')[1]);
        const sol = solveOverlapMultiply(aT, bT);
        expect(Number.parseFloat(sol.productStr)).toBeGreaterThan(0);
      } else {
        const sol = solveAreaModelMultiply(p.a, p.b);
        expect(Number.parseFloat(sol.productStr)).toBeGreaterThan(0);
      }
    }

    // Decimals Divide (non-zero divisor + prevKey)
    let prevDecDiv: string | undefined;
    for (let i = 0; i < 500; i++) {
      const p = generateDecimalDivisionProblem({ kind: 'mixed', prevKey: prevDecDiv });
      expect(p.key).not.toBe(prevDecDiv);
      prevDecDiv = p.key;
      const sol = solveDecimalDivision(p.dividend, p.divisor);
      expect(sol.shiftedDivisor).toBeGreaterThan(0);
      expect(Number.parseFloat(sol.quotientCompact)).toBeGreaterThan(0);
    }

    // Coordinate Plane (0..10 grid bounds + exclude point)
    let prevPt: { x: number; y: number } | undefined;
    for (let i = 0; i < 500; i++) {
      const pt = generateRandomPoint(prevPt);
      expect(isValidPoint(pt.x, pt.y)).toBe(true);
      if (prevPt) {
        expect(pt.x === prevPt.x && pt.y === prevPt.y).toBe(false);
      }
      prevPt = pt;
    }
  }, STRESS_TEST_TIMEOUT_MS);

  it('stress-tests buildWholeMultiplyAlgoSteps reconstruction across 500 random problems', () => {
    const toNumber = (aligned: Array<number | null>): number => {
      const digits = aligned.filter((d): d is number => d !== null);
      return digits.length > 0 ? Number(digits.join('')) : 0;
    };

    for (let i = 0; i < 500; i++) {
      const { a, b } = generateRandomWholeMultiply(i % 2 === 0 ? '2x2' : '3x2');
      const sol = solveWholeMultiply(a, b);
      const plan = buildWholeMultiplyAlgoSteps(sol);

      expect(plan.totalCols).toBe(sol.totalCols);
      expect(plan.hasTensPhase).toBe(sol.tensDigit > 0);

      const onesRowAligned: Array<number | null> = new Array(plan.totalCols).fill(null);
      const tensRowAligned: Array<number | null> = new Array(plan.totalCols).fill(null);
      const sumAligned: Array<number | null> = new Array(plan.totalCols).fill(null);
      const onesCarriesAligned: number[] = new Array(plan.totalCols).fill(0);
      const tensCarriesAligned: number[] = new Array(plan.totalCols).fill(0);
      const additionCarries: number[] = new Array(plan.totalCols).fill(0);

      for (let idx = 0; idx < plan.steps.length; idx++) {
        const step = plan.steps[idx];
        expect(step.index).toBe(idx);

        if (step.phase === 'ones') {
          onesRowAligned[step.writeCol] = step.writeDigit;
          if (step.spillCol !== null) onesRowAligned[step.spillCol] = step.spillDigit;
          if (step.carryOut > 0) onesCarriesAligned[step.carryTargetCol!] = step.carryOut;
        } else if (step.phase === 'tens') {
          tensRowAligned[step.writeCol] = step.writeDigit;
          if (step.spillCol !== null) tensRowAligned[step.spillCol] = step.spillDigit;
          if (step.carryOut > 0) tensCarriesAligned[step.carryTargetCol!] = step.carryOut;
        } else {
          sumAligned[step.writeCol] = step.writeDigit;
          if (step.spillCol !== null) sumAligned[step.spillCol] = step.spillDigit;
          if (step.carryOut > 0) additionCarries[step.carryTargetCol!] = step.carryOut;
        }

        if (step.areaCellIdx !== null) {
          expect(sol.cells[step.areaCellIdx]).toBeDefined();
        }
      }

      expect(onesRowAligned).toEqual(sol.onesRowAligned);
      expect(tensRowAligned).toEqual(sol.tensRowAligned);
      expect(sumAligned).toEqual(sol.sumAligned);
      expect(onesCarriesAligned).toEqual(sol.onesCarriesAligned);
      expect(tensCarriesAligned).toEqual(sol.tensCarriesAligned);
      expect(additionCarries).toEqual(sol.additionCarries);
      expect(toNumber(onesRowAligned)).toBe(sol.onesRowProduct);
      expect(toNumber(tensRowAligned)).toBe(sol.tensRowProduct);
      expect(toNumber(sumAligned)).toBe(sol.product);
    }
  }, STRESS_TEST_TIMEOUT_MS);
});
