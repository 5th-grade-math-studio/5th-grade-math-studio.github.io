import { describe, expect, it } from 'vitest';
import {
  generateAddSubProblem,
  getAddSubDiagnosticFeedback,
  solveDecimalAddSub,
  validateAddSub,
} from './decimalsAddSub.ts';

describe('decimalsAddSub engine', () => {
  it('validates add/sub constraints including a >= b for subtraction', () => {
    expect(validateAddSub('3.4', '1.28', 'add').valid).toBe(true);
    expect(validateAddSub('4.5', '1.28', 'sub').valid).toBe(true);
    expect(validateAddSub('1.2', '3.4', 'sub').valid).toBe(false);
    expect(validateAddSub('100', '1', 'add').valid).toBe(false);
  });

  it('adds ragged decimals without floating-point drift', () => {
    const sol = solveDecimalAddSub('0.1', '0.2', 'add');
    expect(sol.resultStr).toBe('0.3');
    expect(sol.equationLabel).toBe('0.1 + 0.2 = 0.3');

    const ragged = solveDecimalAddSub('3.4', '1.28', 'add');
    expect(ragged.isRagged).toBe(true);
    expect(ragged.aAligned).toBe('3.40');
    expect(ragged.resultStr).toBe('4.68');
    expect(ragged.columns.find((c) => c.place === 'hundredths')?.aAnnexed).toBe(true);
  });

  it('handles addition carrying past 1.00 and hundredths grid eligibility', () => {
    const sol = solveDecimalAddSub('0.68', '0.54', 'add');
    expect(sol.resultStr).toBe('1.22');
    expect(sol.hundredthsGridEligible).toBe(true);
    expect(sol.aHundredths).toBe(68);
    expect(sol.bHundredths).toBe(54);
    expect(sol.resultHundredths).toBe(122);
    expect(sol.steps[0].carryOut).toBe(1);
    expect(sol.steps[1].carryIn).toBe(1);
  });

  it('subtracts across zeros accurately (5.00 - 1.37)', () => {
    const sol = solveDecimalAddSub('5.00', '1.37', 'sub');
    expect(sol.resultStr).toBe('3.63');
    const ones = sol.columns.find((c) => c.place === 'ones')!;
    const tenths = sol.columns.find((c) => c.place === 'tenths')!;
    const hundredths = sol.columns.find((c) => c.place === 'hundredths')!;
    expect(ones.effectiveTop).toBe(4);
    expect(tenths.effectiveTop).toBe(9);
    expect(hundredths.effectiveTop).toBe(10);
    expect(sol.steps[0].borrowedChainLabels).toEqual(['Ones → 4', 'Tenths → 9']);
  });

  it('gives targeted diagnostic hints for carry and upside-down subtraction mistakes', () => {
    const addSol = solveDecimalAddSub('0.45', '0.38', 'add');
    expect(getAddSubDiagnosticFeedback(addSol.steps[0], 13)).toContain('regroup');
    expect(getAddSubDiagnosticFeedback(addSol.steps[1], 7)).toContain('carried');

    const subSol = solveDecimalAddSub('4.5', '1.28', 'sub');
    expect(getAddSubDiagnosticFeedback(subSol.steps[0], 8)).toContain('upside down');
  });

  it('preserves per-step regrouping snapshots on chained borrows and uses pre-borrow top in tips', () => {
    const chained = solveDecimalAddSub('3.2', '1.45', 'sub');
    expect(chained.resultStr).toBe('1.75');
    // Step 0 (hundredths): Tenths gave 1 -> 1 (NOT 11 yet!)
    expect(chained.steps[0].topSnapshotAfterStep?.tenths).toBe(1);
    // Step 1 (tenths): Ones gave 1 -> 2, Tenths becomes 11
    expect(chained.steps[1].topSnapshotAfterStep?.ones).toBe(2);
    expect(chained.steps[1].topSnapshotAfterStep?.tenths).toBe(11);

    const tipCheck = solveDecimalAddSub('5.42', '2.48', 'sub');
    expect(tipCheck.steps[1].preBorrowTop).toBe(3);
    expect(tipCheck.steps[1].promptTip).toContain('3 < 4');
    expect(tipCheck.steps[1].promptTip).not.toContain('4 < 4');

    const skipZero = solveDecimalAddSub('10.0', '3.46', 'sub');
    expect(skipZero.resultStr).toBe('6.54');
    expect(skipZero.steps.some((s) => s.place === 'tens')).toBe(false);
  });

  it('generates valid random problems', () => {
    for (let i = 0; i < 15; i++) {
      const p = generateAddSubProblem({ op: 'mixed' });
      expect(validateAddSub(p.a, p.b, p.op).valid).toBe(true);
    }
  });
});
