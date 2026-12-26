import { describe, expect, it } from 'vitest';
import {
  generateDecimalDivisionProblem,
  getDecimalDivisionFeedback,
  solveDecimalDivision,
  validateDecimalDivision,
} from './decimalsDivide.ts';

describe('decimalsDivide engine', () => {
  it('validates terminating decimal divisions and rejects non-terminating cases', () => {
    expect(validateDecimalDivision('7.68', '4').valid).toBe(true);
    expect(validateDecimalDivision('5.4', '4').valid).toBe(true);
    expect(validateDecimalDivision('6.48', '1.2').valid).toBe(true);
    expect(validateDecimalDivision('3.75', '0.25').valid).toBe(true);
    expect(validateDecimalDivision('1', '3').valid).toBe(false);
    expect(validateDecimalDivision('0', '4').valid).toBe(false);
  });

  it('solves Decimal ÷ Whole 7.68 ÷ 4 and 0.84 ÷ 4 (equal share eligible)', () => {
    const s1 = solveDecimalDivision('7.68', '4');
    expect(s1.needsShift).toBe(false);
    expect(s1.quotientCompact).toBe('1.92');
    expect(s1.decimalAfterBoxIndex).toBe(0);
    expect(s1.multiplicationCheck).toBe('1.92 × 4 = 7.68');

    const s2 = solveDecimalDivision('0.84', '4');
    expect(s2.quotientCompact).toBe('0.21');
    expect(s2.equalShareEligible).toBe(true);
    expect(s2.shareSizeHundredths).toBe(21);
  });

  it('annexes a zero box cleanly for 5.4 ÷ 4 = 1.35', () => {
    const sol = solveDecimalDivision('5.4', '4');
    expect(sol.quotientCompact).toBe('1.35');
    expect(sol.boxes[2]).toMatchObject({ placeLabel: 'Hundredths', originalDigit: 0, isAnnexedZero: true });
    expect(sol.multiplicationCheck).toBe('1.35 × 4 = 5.4');
  });

  it('shifts decimal divisors ×10 and ×100 cleanly', () => {
    const s10 = solveDecimalDivision('6.48', '1.2');
    expect(s10.needsShift).toBe(true);
    expect(s10.shiftFactor).toBe(10);
    expect(s10.shiftedDividendStr).toBe('64.8');
    expect(s10.shiftedDivisor).toBe(12);
    expect(s10.quotientCompact).toBe('5.4');
    expect(s10.steps[0].phase).toBe('shift');
    expect(s10.multiplicationCheck).toBe('5.4 × 1.2 = 6.48');

    const s100 = solveDecimalDivision('3.75', '0.25');
    expect(s100.shiftFactor).toBe(100);
    expect(s100.shiftedDividendStr).toBe('375');
    expect(s100.shiftedDivisor).toBe(25);
    expect(s100.quotientCompact).toBe('15');
  });

  it('formats quotientStr as 2.5 (not 2.50) when neededFracPlaces is 1 (10 ÷ 4)', () => {
    const sol = solveDecimalDivision('10', '4');
    expect(sol.quotientStr).toBe('2.5');
    expect(sol.quotientCompact).toBe('2.5');
    expect(sol.boxes).toHaveLength(3);
  });

  it('gives phase/place guidance instead of generic Try again! fallback', () => {
    const sol = solveDecimalDivision('7.68', '4');
    const bringUpStep = sol.steps.find((s) => s.phase === 'bringUp')!;
    const fb = getDecimalDivisionFeedback(bringUpStep, 0);
    expect(fb).not.toBe('Try again!');
    expect(fb).toContain(bringUpStep.placeLabel);
    expect(fb).toContain(String(bringUpStep.workingValue));
    expect(fb).toContain(String(bringUpStep.divisor));
  });

  it('does not leak 0 in promptTip or diagnostic feedback when quotientDigit === 0 (8.16 ÷ 4 = 2.04)', () => {
    const sol = solveDecimalDivision('8.16', '4');
    expect(sol.quotientCompact).toBe('2.04');
    const divZero = sol.steps.find((s) => s.placeLabel === 'Tenths' && s.phase === 'divide')!;
    const mulZero = sol.steps.find((s) => s.placeLabel === 'Tenths' && s.phase === 'multiply')!;
    expect(divZero.quotientDigit).toBe(0);
    expect(mulZero.expectedValue).toBe(0);
    expect(divZero.promptTip).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(mulZero.promptTip).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(getDecimalDivisionFeedback(divZero, 2)).not.toMatch(/(?<!\d)0(?!\d)/);
    expect(getDecimalDivisionFeedback(mulZero, 4)).not.toMatch(/(?<!\d)0(?!\d)/);
  });

  it('generates valid mixed decimal division problems', () => {
    for (let i = 0; i < 15; i++) {
      const p = generateDecimalDivisionProblem({ kind: 'mixed' });
      expect(validateDecimalDivision(p.dividend, p.divisor).valid).toBe(true);
      const sol = solveDecimalDivision(p.dividend, p.divisor);
      expect(sol.boxes[sol.boxes.length - 1].remainder).toBe(0);
    }
  });
});
