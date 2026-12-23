import { describe, expect, it } from 'vitest';
import {
  buildMultiplyDemoSteps,
  decomposeMultiDigit,
  generateDivide1dProblem,
  generateG4Unit6SprintProblem,
  generateMultiply1dProblem,
  generateMultiply2dProblem,
  getDivisionSprintFeedback,
  getDivisionStepFeedback,
  getG4Unit6SprintKey,
  getMultiplyDiagnosticFeedback,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
  validateDivide1d,
  validateMultiply1d,
  validateMultiply2d,
} from './g4MultiDigitOps.ts';

describe('g4MultiDigitOps validation', () => {
  it('validates 1-digit multiplication (10..9999 × 2..9)', () => {
    expect(validateMultiply1d('1,248', '3')).toEqual({ valid: true, a: 1248, b: 3 });
    expect(validateMultiply1d('9', '4').valid).toBe(false);
    expect(validateMultiply1d('10000', '4').valid).toBe(false);
    expect(validateMultiply1d('342', '1').valid).toBe(false);
    expect(validateMultiply1d('342', '10').valid).toBe(false);
    expect(validateMultiply1d('abc', '4').valid).toBe(false);
  });

  it('validates 2-digit multiplication (11..99 × 11..99)', () => {
    expect(validateMultiply2d('24', '36')).toEqual({ valid: true, a: 24, b: 36 });
    expect(validateMultiply2d('10', '36').valid).toBe(false);
    expect(validateMultiply2d('24', '100').valid).toBe(false);
    expect(validateMultiply2d('24.5', '36').valid).toBe(false);
  });

  it('validates 1-digit division (12..9999 ÷ 2..9)', () => {
    expect(validateDivide1d('1,624', '8')).toEqual({ valid: true, a: 1624, b: 8 });
    expect(validateDivide1d('11', '3').valid).toBe(false);
    expect(validateDivide1d('10000', '3').valid).toBe(false);
    expect(validateDivide1d('372', '1').valid).toBe(false);
    expect(validateDivide1d('372', '10').valid).toBe(false);
  });
});

describe('g4MultiDigitOps multiplication solvers & demo steps', () => {
  it('decomposes multi-digit numbers skipping zero places', () => {
    expect(decomposeMultiDigit(2056).map((p) => p.value)).toEqual([2000, 50, 6]);
    expect(decomposeMultiDigit(300).map((p) => p.value)).toEqual([300]);
  });

  it('solves up to 4-digit × 1-digit accurately', () => {
    const sol = solveMultiply1d(2056, 6);
    expect(sol.colParts.map((p) => p.value)).toEqual([2000, 50, 6]);
    expect(sol.cells.map((c) => c.product)).toEqual([12000, 300, 36]);
    expect(sol.product).toBe(12336);

    const demo = buildMultiplyDemoSteps(sol);
    expect(demo).toHaveLength(5);
    expect(demo[0].revealedCellIndices).toEqual([]);
    expect(demo[demo.length - 1].showTotal).toBe(true);
    expect(demo[demo.length - 1].revealedCellIndices).toEqual([0, 1, 2]);
  });

  it('solves 2-digit × 2-digit area models accurately', () => {
    const sol = solveMultiply2d(47, 28);
    expect(sol.colParts.map((p) => p.value)).toEqual([40, 7]);
    expect(sol.rowParts.map((p) => p.value)).toEqual([20, 8]);
    expect(sol.cells.map((c) => c.product)).toEqual([800, 140, 320, 56]);
    expect(sol.rowSums).toEqual([940, 376]);
    expect(sol.product).toBe(1316);

    const demo = buildMultiplyDemoSteps(sol);
    expect(demo).toHaveLength(6);
  });

  it('diagnoses dropped place-value zeros in partial products', () => {
    const msg1 = getMultiplyDiagnosticFeedback(1200, 12, {
      colVal: 300,
      rowVal: 4,
      colPlaceName: 'hundreds',
    });
    expect(msg1).toContain('3 hundreds × 4 = 12 hundreds = 1,200');
    expect(msg1.toLowerCase()).toContain('zeros');

    const msg2 = getMultiplyDiagnosticFeedback(1200, 120, {
      colVal: 300,
      rowVal: 4,
      colPlaceName: 'hundreds',
    });
    expect(msg2).toContain('1,200');

    const msg3 = getMultiplyDiagnosticFeedback(800, 80, {
      colVal: 40,
      rowVal: 20,
      colPlaceName: 'tens',
    });
    expect(msg3).toContain('800');
    expect(msg3).toContain('2 trailing zeros');
  });
});

describe('g4MultiDigitOps box division solver & diagnostics', () => {
  it('solves exact 3-digit ÷ 1-digit and builds check formula', () => {
    const sol = solveDivide1d(372, 3);
    expect(sol.digits).toBe(3);
    expect(sol.quotient).toBe(124);
    expect(sol.remainder).toBe(0);
    expect(sol.isExact).toBe(true);
    expect(sol.answerLabel).toBe('124');
    expect(sol.checkFormula).toBe('124 × 3 = 372');
  });

  it('solves 4-digit ÷ 1-digit with remainder using Q R r notation', () => {
    const sol = solveDivide1d(2549, 6);
    expect(sol.digits).toBe(4);
    expect(sol.quotient).toBe(424);
    expect(sol.remainder).toBe(5);
    expect(sol.isExact).toBe(false);
    expect(sol.answerLabel).toBe('424 R 5');
    expect(sol.checkFormula).toBe('424 × 6 + 5 = 2,549');
    expect(sol.quotient * sol.divisor + sol.remainder).toBe(2549);
  });

  it('handles zero-in-the-quotient cleanly and detects omission misconception', () => {
    const sol = solveDivide1d(1624, 8);
    expect(sol.quotient).toBe(203);
    expect(sol.remainder).toBe(0);
    // Box 2 (Tens): carriedIn=0, originalDigit=2, workingValue=2 < 8 => quotientDigit=0
    const tensDivideStep = sol.steps.find((s) => s.place === 'tens' && s.phase === 'divide');
    expect(tensDivideStep).toBeDefined();
    expect(tensDivideStep!.workingValue).toBe(2);
    expect(tensDivideStep!.expectedValue).toBe(0);

    const stepFeedback = getDivisionStepFeedback(tensDivideStep!, 3);
    expect(stepFeedback).toContain('2 is smaller than 8, so 0 groups fit here');

    const sprintFeedback = getDivisionSprintFeedback(sol, 23, 0);
    expect(sprintFeedback.ok).toBe(false);
    expect(sprintFeedback.message).toContain('0 in the quotient');
  });

  it('detects remainder >= divisor misconception in both step and sprint checks', () => {
    const sol = solveDivide1d(847, 4);
    const onesSubStep = sol.steps.find((s) => s.place === 'ones' && s.phase === 'subtract');
    expect(onesSubStep).toBeDefined();
    const stepMsg = getDivisionStepFeedback(onesSubStep!, 5);
    expect(stepMsg).toContain('still have 5 left');
    expect(stepMsg).toContain('one more group of 4');

    const sprintMsg = getDivisionSprintFeedback(sol, 210, 7);
    expect(sprintMsg.ok).toBe(false);
    expect(sprintMsg.message).toContain('still have 7 left');

    // Regression: bringUp / fallback division step feedback references placeLabel, workingValue, and divisor
    const bringUpStep = sol.steps.find((s) => s.phase === 'bringUp');
    expect(bringUpStep).toBeDefined();
    const bringUpMsg = getDivisionStepFeedback(bringUpStep!, 99);
    expect(bringUpMsg).not.toBe('Double-check your step and try again.');
    expect(bringUpMsg).toContain(bringUpStep!.placeLabel);
    expect(bringUpMsg).toContain(String(bringUpStep!.workingValue));
    expect(bringUpMsg).toContain(String(bringUpStep!.divisor));
  });

  it('accepts exact Q and R in sprint check', () => {
    const sol = solveDivide1d(847, 4);
    const res = getDivisionSprintFeedback(sol, 211, 3);
    expect(res.ok).toBe(true);
    expect(res.message).toContain('211 R 3');
  });
});

describe('g4MultiDigitOps random problem generators', () => {
  it('generates valid problems within Grade 4 bounds across all tabs', () => {
    for (let i = 0; i < 20; i++) {
      const m1 = generateMultiply1dProblem();
      expect(validateMultiply1d(m1.a, m1.b).valid).toBe(true);
      expect(solveMultiply1d(m1.a, m1.b).product).toBe(m1.a * m1.b);

      const m2 = generateMultiply2dProblem();
      expect(validateMultiply2d(m2.a, m2.b).valid).toBe(true);
      expect(solveMultiply2d(m2.a, m2.b).product).toBe(m2.a * m2.b);

      const d1 = generateDivide1dProblem();
      expect(validateDivide1d(d1.dividend, d1.divisor).valid).toBe(true);
      const dSol = solveDivide1d(d1.dividend, d1.divisor);
      expect(dSol.quotient * dSol.divisor + dSol.remainder).toBe(d1.dividend);
      expect(dSol.remainder).toBeLessThan(d1.divisor);
    }

    const sprint1 = generateG4Unit6SprintProblem('multiply-1d');
    const sprint2 = generateG4Unit6SprintProblem('multiply-2d');
    const sprint3 = generateG4Unit6SprintProblem('divide-1d');
    expect(sprint1.kind).toBe('multiply-1d');
    expect(sprint2.kind).toBe('multiply-2d');
    expect(sprint3.kind).toBe('divide-1d');

    // Consecutive diversity regression with prevKey exclusion
    let seed = 101;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (const tab of ['multiply-1d', 'multiply-2d', 'divide-1d'] as const) {
      let prev = generateG4Unit6SprintProblem(tab, rng);
      for (let i = 0; i < 20; i++) {
        const next = generateG4Unit6SprintProblem(tab, rng, getG4Unit6SprintKey(prev));
        expect(getG4Unit6SprintKey(next)).not.toBe(getG4Unit6SprintKey(prev));
        prev = next;
      }
    }
  });
});
