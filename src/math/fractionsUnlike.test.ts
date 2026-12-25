import { describe, expect, it } from 'vitest';
import { fractionsEqual, lcm } from './fractions.ts';
import {
  formatMixedOperand,
  generateRandomUnlikeProblem,
  getUnlikeDiagnosticFeedback,
  isUnsimplifiedOrImproper,
  solveUnlikeFractions,
  UNLIKE_PRESETS,
  UNLIKE_WORD_PROBLEMS,
  validateUnlikeProblem,
} from './fractionsUnlike.ts';

describe('fractionsUnlike exact engine', () => {
  it('validates bounds, distinct denominators, and subtraction ordering', () => {
    expect(
      validateUnlikeProblem('add', { whole: 0, num: 1, den: 2 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(true);

    // Same denominator rejected
    const sameDen = validateUnlikeProblem('add', { whole: 0, num: 1, den: 4 }, { whole: 0, num: 3, den: 4 });
    expect(sameDen.valid).toBe(false);
    expect(sameDen.error).toContain('different denominators');

    // Out-of-range checks
    expect(
      validateUnlikeProblem('add', { whole: -1, num: 1, den: 2 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(false);
    expect(
      validateUnlikeProblem('add', { whole: 10, num: 1, den: 2 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(false);
    expect(
      validateUnlikeProblem('add', { whole: 0, num: 1, den: 1 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(false);
    expect(
      validateUnlikeProblem('add', { whole: 0, num: 1, den: 13 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(false);
    expect(
      validateUnlikeProblem('add', { whole: 0, num: 3, den: 3 }, { whole: 0, num: 1, den: 4 }).valid
    ).toBe(false);
    expect(
      validateUnlikeProblem('add', { whole: 0, num: 0, den: 2 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(false);
    expect(
      validateUnlikeProblem('add', { whole: 0.5, num: 1, den: 2 }, { whole: 0, num: 1, den: 3 }).valid
    ).toBe(false);

    // Subtraction with a < b rejected
    const subSmaller = validateUnlikeProblem(
      'sub',
      { whole: 1, num: 1, den: 4 },
      { whole: 1, num: 2, den: 3 }
    );
    expect(subSmaller.valid).toBe(false);
    expect(subSmaller.error).toContain('greater than or equal');

    // Subtraction with equivalent values (1/2 - 2/4 = 0) allowed
    expect(
      validateUnlikeProblem('sub', { whole: 0, num: 1, den: 2 }, { whole: 0, num: 2, den: 4 }).valid
    ).toBe(true);
  });

  it('solves proper addition and subtraction with exact LCD and simplification', () => {
    const s1 = solveUnlikeFractions('add', { whole: 0, num: 1, den: 2 }, { whole: 0, num: 1, den: 3 });
    expect(s1.lcd).toBe(6);
    expect(s1.aScale).toBe(3);
    expect(s1.bScale).toBe(2);
    expect(s1.aEquivNum).toBe(3);
    expect(s1.bEquivNum).toBe(2);
    expect(s1.needsCarry).toBe(false);
    expect(s1.needsBorrow).toBe(false);
    expect(s1.simplified).toEqual({ num: 5, den: 6 });
    expect(s1.formattedAnswer).toBe('5/6');
    expect(s1.steps.map((st) => st.phase)).toEqual(['lcd', 'convertA', 'convertB', 'combine']);

    const s2 = solveUnlikeFractions('add', { whole: 0, num: 2, den: 3 }, { whole: 0, num: 3, den: 4 });
    expect(s2.lcd).toBe(12);
    expect(s2.needsCarry).toBe(true);
    expect(s2.combinedImproper).toEqual({ num: 17, den: 12 });
    expect(s2.formattedAnswer).toBe('1 5/12');

    const s3 = solveUnlikeFractions('sub', { whole: 0, num: 5, den: 6 }, { whole: 0, num: 1, den: 2 });
    expect(s3.lcd).toBe(6);
    expect(s3.simplified).toEqual({ num: 1, den: 3 });
    expect(s3.formattedAnswer).toBe('1/3');

    // Exact combineTip & label across all (needsCarry, wasReduced) combinations without hedging
    const addCarryAndReduce = solveUnlikeFractions(
      'add',
      { whole: 0, num: 3, den: 4 },
      { whole: 0, num: 7, den: 12 }
    );
    const addCarryNoReduce = s2; // 2/3 + 3/4 = 17/12 = 1 5/12
    const addNoCarryReduce = solveUnlikeFractions(
      'add',
      { whole: 0, num: 1, den: 6 },
      { whole: 0, num: 1, den: 2 }
    );
    const addNoCarryNoReduce = s1; // 1/2 + 1/3 = 5/6
    const subReduce = s3; // 5/6 - 1/2 = 2/6 = 1/3
    const subNoReduce = solveUnlikeFractions(
      'sub',
      { whole: 0, num: 3, den: 4 },
      { whole: 0, num: 1, den: 3 }
    );

    const c1 = addCarryAndReduce.steps[addCarryAndReduce.steps.length - 1];
    expect(c1.label).toBe('Add & Simplify');
    expect(c1.promptTip).toContain('Then regroup into wholes and simplify.');

    const c2 = addCarryNoReduce.steps[addCarryNoReduce.steps.length - 1];
    expect(c2.label).toBe('Add & Simplify');
    expect(c2.promptTip).toContain('Then regroup into wholes.');
    expect(c2.promptTip).not.toContain('simplify');

    const c3 = addNoCarryReduce.steps[addNoCarryReduce.steps.length - 1];
    expect(c3.label).toBe('Add & Simplify');
    expect(c3.promptTip).toContain('Then simplify the fraction.');
    expect(c3.promptTip).not.toContain('regroup');

    const c4 = addNoCarryNoReduce.steps[addNoCarryNoReduce.steps.length - 1];
    expect(c4.label).toBe('Add Fractions');
    expect(c4.promptTip).toContain('The result is already in simplest form.');

    const c5 = subReduce.steps[subReduce.steps.length - 1];
    expect(c5.label).toBe('Subtract & Simplify');
    expect(c5.promptTip).toContain('Then simplify the fraction.');

    const c6 = subNoReduce.steps[subNoReduce.steps.length - 1];
    expect(c6.label).toBe('Subtract Fractions');
    expect(c6.promptTip).toContain('The result is already in simplest form.');

    for (const combineStep of [c1, c2, c3, c4, c5, c6]) {
      expect(combineStep.promptTip).not.toContain('Regroup or simplify if needed');
      expect(combineStep.promptTip).not.toContain('Simplify if needed');
    }
  });

  it('handles mixed-number carry and borrow regrouping', () => {
    const addCarry = solveUnlikeFractions(
      'add',
      { whole: 1, num: 2, den: 3 },
      { whole: 1, num: 3, den: 4 }
    );
    expect(addCarry.lcd).toBe(12);
    expect(addCarry.aEquivNum).toBe(8);
    expect(addCarry.bEquivNum).toBe(9);
    expect(addCarry.rawWholeResult).toBe(2);
    expect(addCarry.rawFracNumResult).toBe(17);
    expect(addCarry.needsCarry).toBe(true);
    expect(addCarry.mixedResult).toEqual({ whole: 3, num: 5, den: 12 });
    expect(addCarry.formattedAnswer).toBe('3 5/12');

    const subBorrow = solveUnlikeFractions(
      'sub',
      { whole: 3, num: 1, den: 4 },
      { whole: 1, num: 2, den: 3 }
    );
    expect(subBorrow.lcd).toBe(12);
    expect(subBorrow.aEquivNum).toBe(3);
    expect(subBorrow.bEquivNum).toBe(8);
    expect(subBorrow.needsBorrow).toBe(true);
    expect(subBorrow.aAfterBorrowWhole).toBe(2);
    expect(subBorrow.aAfterBorrowNum).toBe(15);
    expect(subBorrow.rawWholeResult).toBe(1);
    expect(subBorrow.rawFracNumResult).toBe(7);
    expect(subBorrow.formattedAnswer).toBe('1 7/12');
    expect(subBorrow.steps.map((st) => st.phase)).toEqual([
      'lcd',
      'convertA',
      'convertB',
      'borrow',
      'combine',
    ]);

    const subNoBorrow = solveUnlikeFractions(
      'sub',
      { whole: 3, num: 3, den: 4 },
      { whole: 1, num: 1, den: 3 }
    );
    expect(subNoBorrow.needsBorrow).toBe(false);
    expect(subNoBorrow.formattedAnswer).toBe('2 5/12');
    expect(subNoBorrow.steps.map((st) => st.phase)).toEqual([
      'lcd',
      'convertA',
      'convertB',
      'combine',
    ]);
  });

  it('catches straight-across addition & subtraction traps (proper and mixed)', () => {
    const properAdd = solveUnlikeFractions(
      'add',
      { whole: 0, num: 1, den: 2 },
      { whole: 0, num: 1, den: 3 }
    );
    expect(getUnlikeDiagnosticFeedback(properAdd, 'combine', { num: 2, den: 5 })).toContain(
      'do NOT add denominators straight across'
    );
    expect(getUnlikeDiagnosticFeedback(properAdd, 'combine', { rawText: '2/5' })).toContain(
      'sixths'
    );
    expect(getUnlikeDiagnosticFeedback(properAdd, 'lcd', 5)).toContain('do NOT add denominators');

    const mixedAdd = solveUnlikeFractions(
      'add',
      { whole: 1, num: 1, den: 2 },
      { whole: 2, num: 1, den: 3 }
    );
    expect(
      getUnlikeDiagnosticFeedback(mixedAdd, 'combine', { whole: 3, num: 2, den: 5 })
    ).toContain('do NOT add denominators straight across');
    expect(getUnlikeDiagnosticFeedback(mixedAdd, 'combine', { rawText: '3 2/5' })).toContain(
      'different sizes'
    );

    const subTrap = solveUnlikeFractions(
      'sub',
      { whole: 0, num: 5, den: 6 },
      { whole: 0, num: 1, den: 4 }
    );
    expect(getUnlikeDiagnosticFeedback(subTrap, 'combine', { num: 4, den: 2 })).toContain(
      'do NOT subtract denominators straight across'
    );
  });

  it('catches forgot-to-scale-numerator, borrow traps, and unsimplified hints', () => {
    const s1 = solveUnlikeFractions('add', { whole: 0, num: 1, den: 2 }, { whole: 0, num: 1, den: 3 });
    expect(getUnlikeDiagnosticFeedback(s1, 'convertA', 1)).toContain(
      'multiply the numerator too'
    );
    expect(getUnlikeDiagnosticFeedback(s1, 'convertB', 1)).toContain(
      'multiply the numerator too'
    );
    const scaleFb = getUnlikeDiagnosticFeedback(s1, 'combine', { num: 2, den: 6 });
    expect(scaleFb).toContain('forgot to scale the numerators');
    expect(scaleFb).not.toContain('3/6');
    expect(scaleFb).not.toContain('2/6');
    expect(getUnlikeDiagnosticFeedback(s1, 'lcd', 12)).toContain('smaller common multiple');
    expect(getUnlikeDiagnosticFeedback(s1, 'lcd', 12)).not.toContain('(6)');

    const borrowSol = solveUnlikeFractions(
      'sub',
      { whole: 3, num: 1, den: 4 },
      { whole: 1, num: 2, den: 3 }
    );
    expect(getUnlikeDiagnosticFeedback(borrowSol, 'borrow', 3)).toContain('Trade 1 whole');
    expect(getUnlikeDiagnosticFeedback(borrowSol, 'borrow', 13)).toContain('not 10!');
    // Flipped subtraction without borrowing: (3 - 1) and (8 - 3)/12 = 2 5/12
    const flippedFb = getUnlikeDiagnosticFeedback(borrowSol, 'combine', { whole: 2, num: 5, den: 12 });
    expect(flippedFb).toContain("don't flip them");
    expect(flippedFb).not.toContain('2 15/12');
    // Borrowed into numerator but forgot to decrement whole: (3 - 1) and (15 - 8)/12 = 2 7/12
    expect(
      getUnlikeDiagnosticFeedback(borrowSol, 'combine', { whole: 2, num: 7, den: 12 })
    ).toContain('lower 3 to 2');

    // Unsimplified / improper checks
    expect(isUnsimplifiedOrImproper(s1, { num: 10, den: 12 })).toBe(true);
    expect(
      getUnlikeDiagnosticFeedback(
        s1,
        'combine',
        { num: 10, den: 12 },
        { requireSimplified: true }
      )
    ).toContain('simplify or regroup');
    expect(getUnlikeDiagnosticFeedback(s1, 'combine', { num: 5, den: 6 })).toBe('Exact match!');

    const carrySol = solveUnlikeFractions(
      'add',
      { whole: 0, num: 2, den: 3 },
      { whole: 0, num: 3, den: 4 }
    );
    expect(isUnsimplifiedOrImproper(carrySol, { num: 17, den: 12 }, 0)).toBe(true);
    expect(
      getUnlikeDiagnosticFeedback(
        carrySol,
        'combine',
        { whole: 1, num: 5, den: 12 },
        { requireSimplified: true }
      )
    ).toBe('Exact match!');
  });

  it('validates all presets and word problems', () => {
    expect(UNLIKE_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of UNLIKE_PRESETS) {
      expect(validateUnlikeProblem(preset.op, preset.a, preset.b).valid).toBe(true);
      const sol = solveUnlikeFractions(preset.op, preset.a, preset.b);
      expect(fractionsEqual(sol.simplified, sol.combinedImproper)).toBe(true);
      expect(formatMixedOperand(preset.a).length).toBeGreaterThan(0);
    }

    expect(UNLIKE_WORD_PROBLEMS.length).toBeGreaterThanOrEqual(4);
    for (const wp of UNLIKE_WORD_PROBLEMS) {
      expect(validateUnlikeProblem(wp.op, wp.a, wp.b).valid).toBe(true);
    }
  });

  it('generates valid randomized problems across proper, mixed, and all filters', () => {
    for (const filter of ['proper', 'mixed', 'all'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 20; i += 1) {
        const gen = generateRandomUnlikeProblem(filter, prevKey);
        expect(gen.key).not.toBe(prevKey);
        prevKey = gen.key;

        const v = validateUnlikeProblem(gen.op, gen.a, gen.b);
        expect(v.valid).toBe(true);
        expect(gen.a.den).not.toBe(gen.b.den);
        expect(lcm(gen.a.den, gen.b.den)).toBeLessThanOrEqual(36);

        if (filter === 'proper') {
          expect(gen.a.whole).toBe(0);
          expect(gen.b.whole).toBe(0);
        } else if (filter === 'mixed') {
          expect(gen.a.whole + gen.b.whole).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });
});
