import { describe, expect, it } from 'vitest';
import { buildG4FractionOperationsWorksheet } from '../units/g4-fraction-operations/worksheet.ts';
import {
  buildUnitDecomposition,
  checkFractionOpsAttempt,
  formatMixedLike,
  generateG4Unit3SprintProblem,
  getG4Unit3SprintKey,
  LIKE_DENOMS,
  normalizeMixed,
  parseMixedFields,
  solveAddSub,
  solveMixed,
  solveWholeTimes,
  validateAddSubProblem,
  validateMixedProblem,
  validateWholeTimes,
} from './g4FractionOperations.ts';

describe('g4FractionOperations math engine', () => {
  it('uses the expected Grade 4 like-denominator pool', () => {
    expect(LIKE_DENOMS).toEqual([2, 3, 4, 5, 6, 8, 10, 12]);
  });

  it('normalizes mixed fractions and unit decompositions with exact integer arithmetic', () => {
    expect(normalizeMixed(3, 5, 5)).toEqual({ whole: 4, num: 0, den: 5 });
    expect(normalizeMixed(1, 7, 4)).toEqual({ whole: 2, num: 3, den: 4 });
    expect(formatMixedLike({ whole: 4, num: 0, den: 8 })).toBe('4');
    expect(formatMixedLike({ whole: 0, num: 3, den: 5 })).toBe('3/5');
    expect(formatMixedLike({ whole: 2, num: 3, den: 4 })).toBe('2 3/4');
    expect(buildUnitDecomposition(3, 5)).toEqual(['1/5', '1/5', '1/5']);
    expect(buildUnitDecomposition(0, 5)).toEqual([]);
  });

  it('solves like-denominator addition and subtraction including unit decomposition', () => {
    const addSol = solveAddSub('add', 3, 3, 4);
    expect(addSol.resultNum).toBe(6);
    expect(addSol.improperResult).toEqual({ num: 6, den: 4 });
    expect(addSol.mixedLike).toEqual({ whole: 1, num: 2, den: 4 });
    expect(addSol.formattedLike).toBe('1 2/4');
    expect(addSol.formattedSimplified).toBe('1 1/2');
    expect(addSol.unitDecompA).toEqual(['1/4', '1/4', '1/4']);
    expect(addSol.steps.length).toBe(3);

    const subSol = solveAddSub('sub', 7, 3, 8);
    expect(subSol.resultNum).toBe(4);
    expect(subSol.formattedLike).toBe('4/8');
    expect(subSol.formattedSimplified).toBe('1/2');

    expect(validateAddSubProblem('sub', 2, 5, 6).valid).toBe(false);
    expect(validateAddSubProblem('add', 1, 1, 7).valid).toBe(false);

    // Regression: singular "1 piece" vs plural "pieces" in step narration
    const oneAddSol = solveAddSub('add', 2, 1, 5);
    expect(oneAddSol.steps[1].narration).toContain('1 more piece of 1/5');
    expect(oneAddSol.steps[1].narration).not.toContain('1 more pieces');
    expect(oneAddSol.steps[1].narration).not.toContain('1 pieces');

    const oneSubSol = solveAddSub('sub', 3, 2, 5);
    expect(oneSubSol.steps[1].narration).toContain('= 1 piece of 1/5');
    expect(oneSubSol.steps[1].narration).not.toContain('1 pieces');

    const takeOneSubSol = solveAddSub('sub', 3, 1, 5);
    expect(takeOneSubSol.steps[1].narration).toContain('Take away 1 piece of 1/5');
    expect(takeOneSubSol.steps[1].narration).not.toContain('1 pieces');
  });

  it('solves mixed-number addition with regrouping and normalizes n1 + n2 === d into whole', () => {
    const carrySol = solveMixed(
      'add',
      { whole: 1, num: 3, den: 5 },
      { whole: 1, num: 4, den: 5 }
    );
    expect(carrySol.needsRegroup).toBe(true);
    expect(carrySol.regroupCarry).toBe(1);
    expect(carrySol.regroupRem).toBe(2);
    expect(carrySol.resultLike).toEqual({ whole: 3, num: 2, den: 5 });
    expect(carrySol.formattedLike).toBe('3 2/5');

    const exactWholeSol = solveMixed(
      'add',
      { whole: 1, num: 3, den: 8 },
      { whole: 2, num: 5, den: 8 }
    );
    expect(exactWholeSol.needsRegroup).toBe(true);
    expect(exactWholeSol.regroupCarry).toBe(1);
    expect(exactWholeSol.regroupRem).toBe(0);
    expect(exactWholeSol.resultLike).toEqual({ whole: 4, num: 0, den: 8 });
    expect(exactWholeSol.formattedLike).toBe('4');
    expect(exactWholeSol.formattedSimplified).toBe('4');
  });

  it('solves mixed-number subtraction with borrowing including n1 = 0 (e.g., 3 - 1 3/4)', () => {
    const borrowSol = solveMixed(
      'sub',
      { whole: 3, num: 1, den: 4 },
      { whole: 1, num: 3, den: 4 }
    );
    expect(borrowSol.needsBorrow).toBe(true);
    expect(borrowSol.aAfterBorrow).toEqual({ whole: 2, num: 5, den: 4 });
    expect(borrowSol.resultLike).toEqual({ whole: 1, num: 2, den: 4 });
    expect(borrowSol.formattedLike).toBe('1 2/4');
    expect(borrowSol.formattedSimplified).toBe('1 1/2');

    const wholeMinusMixed = solveMixed(
      'sub',
      { whole: 3, num: 0, den: 4 },
      { whole: 1, num: 3, den: 4 }
    );
    expect(wholeMinusMixed.needsBorrow).toBe(true);
    expect(wholeMinusMixed.aAfterBorrow).toEqual({ whole: 2, num: 4, den: 4 });
    expect(wholeMinusMixed.resultLike).toEqual({ whole: 1, num: 1, den: 4 });
    expect(wholeMinusMixed.formattedSimplified).toBe('1 1/4');

    const noBorrowSol = solveMixed(
      'sub',
      { whole: 4, num: 3, den: 5 },
      { whole: 1, num: 1, den: 5 }
    );
    expect(noBorrowSol.needsBorrow).toBe(false);
    expect(noBorrowSol.formattedLike).toBe('3 2/5');

    expect(
      validateMixedProblem(
        'sub',
        { whole: 1, num: 1, den: 4 },
        { whole: 2, num: 0, den: 4 }
      ).valid
    ).toBe(false);

    // Regression: singular "1 piece" & "1 whole" vs plural in mixed subtraction borrowing
    expect(borrowSol.steps[0].narration).toContain('from 1 piece');
    expect(borrowSol.steps[0].narration).not.toContain('1 pieces');
    expect(borrowSol.steps[1].narration).toContain('2 wholes and 5/4');

    const borrowToOneWhole = solveMixed(
      'sub',
      { whole: 2, num: 1, den: 4 },
      { whole: 1, num: 3, den: 4 }
    );
    expect(borrowToOneWhole.steps[0].narration).toContain('from 1 piece');
    expect(borrowToOneWhole.steps[0].narration).not.toContain('1 pieces');
    expect(borrowToOneWhole.steps[1].narration).toContain('1 whole and 5/4');
    expect(borrowToOneWhole.steps[1].narration).not.toContain('1 wholes');
  });

  it('solves whole × fraction (k ∈ 2..6) with repeated addition and mixed conversion', () => {
    const sol = solveWholeTimes(3, 2, 5);
    expect(sol.totalNum).toBe(6);
    expect(sol.repeatedTerms).toEqual(['2/5', '2/5', '2/5']);
    expect(sol.mixedLike).toEqual({ whole: 1, num: 1, den: 5 });
    expect(sol.formattedSimplified).toBe('1 1/5');

    const exactSol = solveWholeTimes(4, 3, 4);
    expect(exactSol.totalNum).toBe(12);
    expect(exactSol.formattedSimplified).toBe('3');

    expect(validateWholeTimes(1, 2, 5).valid).toBe(false);
    expect(validateWholeTimes(7, 2, 5).valid).toBe(false);

    const unitMulSol = solveWholeTimes(3, 1, 4);
    expect(unitMulSol.steps[1].narration).toContain('1 piece of size 1/4');
    expect(unitMulSol.steps[1].narration).not.toContain('1 pieces');
  });

  it('parses mixed fields cleanly', () => {
    expect(parseMixedFields('4', '', '').fraction).toEqual({ num: 4, den: 1 });
    expect(parseMixedFields('', '3', '5').fraction).toEqual({ num: 3, den: 5 });
    expect(parseMixedFields('1', '2', '4').fraction).toEqual({ num: 6, den: 4 });
    expect(parseMixedFields('1', '2', '0').valid).toBe(false);
    expect(parseMixedFields('', '', '').valid).toBe(false);
  });

  it('detects misconception traps and accepts equivalent fraction forms', () => {
    // Equivalent forms accepted
    const eqImproper = checkFractionOpsAttempt(
      { tab: 'add-sub', op: 'add', w1: 0, n1: 3, d: 4, w2: 0, n2: 3, expected: { num: 6, den: 4 } },
      { rawText: '6/4' }
    );
    expect(eqImproper.ok).toBe(true);

    const eqMixed = checkFractionOpsAttempt(
      { tab: 'add-sub', op: 'add', w1: 0, n1: 3, d: 4, w2: 0, n2: 3, expected: { num: 6, den: 4 } },
      { wholeStr: '1', numStr: '1', denStr: '2' }
    );
    expect(eqMixed.ok).toBe(true);

    // Trap 1: Added denominators
    const denomTrap = checkFractionOpsAttempt(
      { tab: 'add-sub', op: 'add', w1: 0, n1: 2, d: 5, w2: 0, n2: 1, expected: { num: 3, den: 5 } },
      { numStr: '3', denStr: '10' }
    );
    expect(denomTrap.ok).toBe(false);
    expect(denomTrap.kind).toBe('denom-added');
    expect(denomTrap.message).toContain('Keep the denominator 5 the same');

    // Trap 2: Upside-down mixed subtraction / forgot to borrow
    const borrowTrap = checkFractionOpsAttempt(
      { tab: 'mixed', op: 'sub', w1: 3, n1: 1, d: 4, w2: 1, n2: 3, expected: { num: 6, den: 4 } },
      { wholeStr: '2', numStr: '2', denStr: '4' }
    );
    expect(borrowTrap.ok).toBe(false);
    expect(borrowTrap.kind).toBe('mixed-borrow-forgot');
    expect(borrowTrap.message).toContain('Borrow 1 whole (4/4) from 3');

    // Trap 2b: Whole minus mixed forgot to borrow (3 - 1 3/4 -> 2 3/4)
    const zeroBorrowTrap = checkFractionOpsAttempt(
      { tab: 'mixed', op: 'sub', w1: 3, n1: 0, d: 4, w2: 1, n2: 3, expected: { num: 5, den: 4 } },
      { wholeStr: '2', numStr: '3', denStr: '4' }
    );
    expect(zeroBorrowTrap.ok).toBe(false);
    expect(zeroBorrowTrap.kind).toBe('mixed-borrow-forgot');

    // Trap 2c: Borrowed 10 instead of d/d from whole number (3 1/4 - 1 3/4 -> 1 8/4)
    const borrow10Trap = checkFractionOpsAttempt(
      { tab: 'mixed', op: 'sub', w1: 3, n1: 1, d: 4, w2: 1, n2: 3, expected: { num: 6, den: 4 } },
      { wholeStr: '1', numStr: '8', denStr: '4' }
    );
    expect(borrow10Trap.ok).toBe(false);
    expect(borrow10Trap.kind).toBe('mixed-borrow-10-trap');
    expect(borrow10Trap.message).toContain('4/4');
    expect(borrow10Trap.message).toContain('not 10');

    // Trap 2d: When d === 10, borrowing 10 IS borrowing 10/10, not a borrow-10 trap
    const tenthsSub = checkFractionOpsAttempt(
      { tab: 'mixed', op: 'sub', w1: 3, n1: 1, d: 10, w2: 1, n2: 3, expected: { num: 18, den: 10 } },
      { wholeStr: '1', numStr: '7', denStr: '10' }
    );
    expect(tenthsSub.ok).toBe(false);
    expect(tenthsSub.kind).not.toBe('mixed-borrow-10-trap');

    // Trap 3: Multiplied denominator in k × a/d
    const mulDenomTrap = checkFractionOpsAttempt(
      { tab: 'whole-times', op: 'mul', w1: 3, n1: 2, d: 5, w2: 0, n2: 0, k: 3, expected: { num: 6, den: 5 } },
      { numStr: '6', denStr: '15' }
    );
    expect(mulDenomTrap.ok).toBe(false);
    expect(mulDenomTrap.kind).toBe('whole-times-denom');
    expect(mulDenomTrap.message).toContain('Multiply only the numerator');
  });

  it('generates valid sprint problems across all 3 tabs', () => {
    for (let i = 0; i < 30; i++) {
      const p1 = generateG4Unit3SprintProblem('add-sub');
      expect(p1.tab).toBe('add-sub');
      expect(p1.expected.den).toBeGreaterThan(0);

      const p2 = generateG4Unit3SprintProblem('mixed');
      expect(p2.tab).toBe('mixed');
      expect(p2.expected.num).toBeGreaterThanOrEqual(0);

      const p3 = generateG4Unit3SprintProblem('whole-times');
      expect(p3.tab).toBe('whole-times');
      if (p3.tab === 'whole-times') {
        expect(p3.k).toBeGreaterThanOrEqual(2);
        expect(p3.k).toBeLessThanOrEqual(6);
      }
    }

    // Consecutive diversity regression with prevKey / prevId exclusion
    let seed = 77;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (const tab of ['add-sub', 'mixed', 'whole-times'] as const) {
      let prev = generateG4Unit3SprintProblem(tab, rng);
      for (let i = 0; i < 20; i++) {
        const next = generateG4Unit3SprintProblem(tab, rng, getG4Unit3SprintKey(prev));
        expect(getG4Unit3SprintKey(next)).not.toBe(getG4Unit3SprintKey(prev));
        const nextById = generateG4Unit3SprintProblem(tab, rng, next.id);
        expect(getG4Unit3SprintKey(nextById)).not.toBe(getG4Unit3SprintKey(next));
        prev = nextById;
      }
    }
  });

  it('builds a 6-problem deduplicated worksheet with varied consecutive runs', () => {
    const s1 = buildG4FractionOperationsWorksheet();
    const s2 = buildG4FractionOperationsWorksheet();

    for (const s of [s1, s2]) {
      expect(s.problems).toHaveLength(6);
      const prompts = s.problems.map((p) => p.prompt);
      expect(new Set(prompts).size).toBe(6);
      for (const p of s.problems) {
        expect(p.visual.kind).toBe('g4-fraction-operations');
        expect(p.answer.trim().length).toBeGreaterThan(0);
        expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
      }
    }

    const sig = (w: typeof s1) => w.problems.map((p) => `${p.prompt}::${p.answer}`).join('|');
    const varied = sig(s1) !== sig(s2) || sig(s1) !== sig(buildG4FractionOperationsWorksheet());
    expect(varied).toBe(true);
  });
});
