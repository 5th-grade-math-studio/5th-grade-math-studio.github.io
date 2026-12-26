import { describe, expect, it } from 'vitest';
import {
  buildG4MultiplyAlgoSteps,
  buildMultiplyDemoSteps,
  decomposeMultiDigit,
  generateDivide1dProblem,
  generateG4Unit6SprintProblem,
  generateMultiply1dProblem,
  generateMultiply2dProblem,
  getDivisionSprintFeedback,
  getDivisionStepFeedback,
  getG4MultiplyStepFeedback,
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
    expect(stepFeedback).toContain('2 is smaller than 8, so no whole groups fit here');
    expect(stepFeedback).not.toMatch(/(?<!\d)0(?!\d)/);

    const zeroMultiplyStep = sol.steps.find((s) => s.place === 'tens' && s.phase === 'multiply');
    expect(zeroMultiplyStep).toBeDefined();
    expect(zeroMultiplyStep!.promptTip).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(getDivisionStepFeedback(zeroMultiplyStep!, 8)).not.toMatch(/(?<!\d)0(?!\d)/);

    // Regression: solveDivide1d(816, 4) = 204 also keeps tens quotientDigit=0 tips and feedback non-spoiling
    const solZero = solveDivide1d(816, 4);
    expect(solZero.quotient).toBe(204);
    const zDiv = solZero.steps.find((s) => s.place === 'tens' && s.phase === 'divide')!;
    const zMul = solZero.steps.find((s) => s.place === 'tens' && s.phase === 'multiply')!;
    expect(zDiv.expectedValue).toBe(0);
    expect(zMul.expectedValue).toBe(0);
    expect(zDiv.promptTip).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(zMul.promptTip).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(getDivisionStepFeedback(zDiv, 2)).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(getDivisionStepFeedback(zMul, 4)).not.toMatch(/(?<!\d)0(?!\d)/);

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

describe('g4MultiDigitOps standard algorithm steps (buildG4MultiplyAlgoSteps)', () => {
  it('builds 4d × 1d steps with zero carries cleanly', () => {
    const sol = solveMultiply1d(1234, 2);
    const plan = buildG4MultiplyAlgoSteps(sol);

    expect(plan.kind).toBe('multiply-1d');
    expect(plan.hasTensPhase).toBe(false);
    expect(plan.totalCols).toBe(4);
    expect(plan.placeLabels).toEqual(['Th', 'H', 'T', 'O']);
    expect(plan.onesCarriesAligned).toEqual([0, 0, 0, 0]);
    expect(plan.onesRowAligned).toEqual([2, 4, 6, 8]);
    expect(plan.sumAligned).toEqual([2, 4, 6, 8]);
    expect(plan.steps).toHaveLength(4);
    expect(plan.steps.every((s) => s.phase === 'ones' && s.carryOut === 0)).toBe(true);
    expect(plan.steps.map((s) => s.areaCellIdx)).toEqual([3, 2, 1, 0]);
  });

  it('builds 4d × 1d steps with multi-carries, zero digit, and left-spill', () => {
    // 2,056 × 6 = 12,336 (5 total cols: TTh, Th, H, T, O)
    const sol = solveMultiply1d(2056, 6);
    const plan = buildG4MultiplyAlgoSteps(sol);

    expect(plan.totalCols).toBe(5);
    expect(plan.placeLabels).toEqual(['TTh', 'Th', 'H', 'T', 'O']);
    expect(plan.aAligned).toEqual([null, 2, 0, 5, 6]);
    expect(plan.bAligned).toEqual([null, null, null, null, 6]);
    expect(plan.onesCarriesAligned).toEqual([0, 0, 3, 3, 0]);
    expect(plan.onesRowAligned).toEqual([1, 2, 3, 3, 6]);
    expect(plan.steps).toHaveLength(4);

    // Step 0: 6 × 6 = 36 -> writeCol 4, carryOut 3 -> carryTargetCol 3, areaCellIdx 2 (6×6)
    expect(plan.steps[0].expectedInput).toBe(36);
    expect(plan.steps[0].writeCol).toBe(4);
    expect(plan.steps[0].writeDigit).toBe(6);
    expect(plan.steps[0].carryOut).toBe(3);
    expect(plan.steps[0].carryTargetCol).toBe(3);
    expect(plan.steps[0].areaCellIdx).toBe(2);

    // Step 1: 6 × 5 + 3 = 33 -> writeCol 3, carryOut 3 -> carryTargetCol 2, areaCellIdx 1 (6×50)
    expect(plan.steps[1].carryIn).toBe(3);
    expect(plan.steps[1].expectedInput).toBe(33);
    expect(plan.steps[1].carryTargetCol).toBe(2);
    expect(plan.steps[1].areaCellIdx).toBe(1);

    // Step 2: 6 × 0 + 3 = 3 -> writeCol 2, zero-place skips area cell (areaCellIdx = null)
    expect(plan.steps[2].aDigit).toBe(0);
    expect(plan.steps[2].carryIn).toBe(3);
    expect(plan.steps[2].expectedInput).toBe(3);
    expect(plan.steps[2].areaCellIdx).toBeNull();

    // Step 3: 6 × 2 = 12 -> writeCol 1, spillCol 0, spillDigit 1, areaCellIdx 0 (6×2000)
    expect(plan.steps[3].expectedInput).toBe(12);
    expect(plan.steps[3].writeCol).toBe(1);
    expect(plan.steps[3].writeDigit).toBe(2);
    expect(plan.steps[3].spillCol).toBe(0);
    expect(plan.steps[3].spillDigit).toBe(1);
    expect(plan.steps[3].areaCellIdx).toBe(0);

    // Diagnostic check when forgetting carry on zero digit
    expect(getG4MultiplyStepFeedback(plan.steps[2], 9)).toContain('6 × 0 is 0');
    expect(getG4MultiplyStepFeedback(plan.steps[1], 30)).toContain('+3 carry');
  });

  it('builds 2d × 2d steps with ones carries, zero placeholder, tens carries, addition carries, and areaCellIdx sync', () => {
    // 47 × 28 = 1,316
    // Ones row: 8 × 47 = 376 (+5 carry above 4)
    // Tens row: 20 × 47 = 940 (+1 carry above 4)
    // Sum: 376 + 940 = 1,316 (+1 addition carry to thousands)
    const sol = solveMultiply2d(47, 28);
    const plan = buildG4MultiplyAlgoSteps(sol);

    expect(plan.kind).toBe('multiply-2d');
    expect(plan.hasTensPhase).toBe(true);
    expect(plan.totalCols).toBe(4);
    expect(plan.placeLabels).toEqual(['Th', 'H', 'T', 'O']);
    expect(plan.onesCarriesAligned).toEqual([0, 0, 5, 0]);
    expect(plan.tensCarriesAligned).toEqual([0, 0, 1, 0]);
    expect(plan.onesRowAligned).toEqual([null, 3, 7, 6]);
    expect(plan.tensRowAligned).toEqual([null, 9, 4, 0]);
    expect(plan.additionCarries).toEqual([0, 1, 0, 0]);
    expect(plan.sumAligned).toEqual([1, 3, 1, 6]);

    // Phases: 2 ones steps, 1 zero-placeholder + 2 tens steps, 3 sum steps = 8 steps
    expect(plan.steps).toHaveLength(8);
    expect(plan.steps.map((s) => s.phase)).toEqual([
      'ones',
      'ones',
      'tens',
      'tens',
      'tens',
      'sum',
      'sum',
      'sum',
    ]);

    // Area cell mapping:
    // sol.cells: [0: 20×40=800, 1: 20×7=140, 2: 8×40=320, 3: 8×7=56]
    expect(plan.steps[0].areaCellIdx).toBe(3); // 8×7
    expect(plan.steps[1].areaCellIdx).toBe(2); // 8×40
    expect(plan.steps[2].kind).toBe('zero-placeholder');
    expect(plan.steps[2].areaCellIdx).toBeNull();
    expect(plan.steps[3].areaCellIdx).toBe(1); // 20×7
    expect(plan.steps[4].areaCellIdx).toBe(0); // 20×40
    expect(plan.steps[5].kind).toBe('add-column');
    expect(plan.steps[6].expectedInput).toBe(11);
    expect(plan.steps[6].carryOut).toBe(1);
    expect(plan.steps[6].carryTargetCol).toBe(1);
    expect(plan.steps[7].carryIn).toBe(1);
    expect(plan.steps[7].expectedInput).toBe(13);
    expect(plan.steps[7].spillCol).toBe(0);
    expect(plan.steps[7].spillDigit).toBe(1);

    expect(getG4MultiplyStepFeedback(plan.steps[2], 5)).toContain('zero placeholder');
    expect(getG4MultiplyStepFeedback(plan.steps[7], 12)).toContain('+1 carry');
  });

  it('handles 2d × 20 cleanly without breaking aligned rows', () => {
    const sol = solveMultiply2d(24, 20);
    const plan = buildG4MultiplyAlgoSteps(sol);
    expect(plan.onesRowAligned).toEqual([null, 0, 0]);
    expect(plan.tensRowAligned).toEqual([4, 8, 0]);
    expect(plan.sumAligned).toEqual([4, 8, 0]);
  });
});
