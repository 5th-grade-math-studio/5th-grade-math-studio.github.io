import { describe, expect, it } from 'vitest';
import {
  generateRandomDivisionProblem,
  getDivisionDiagnosticFeedback,
  getLargestFittingFactor,
  getMultiplesTable,
  solveBoxDivision,
  validateDivisionProblem,
} from './boxDivision.ts';

describe('boxDivision engine', () => {
  it('validates dividend and divisor bounds', () => {
    expect(validateDivisionProblem('768', '24')).toEqual({ valid: true, dividend: 768, divisor: 24 });
    expect(validateDivisionProblem('3,264', '32')).toEqual({ valid: true, dividend: 3264, divisor: 32 });
    expect(validateDivisionProblem('99', '24').valid).toBe(false);
    expect(validateDivisionProblem('10000', '24').valid).toBe(false);
    expect(validateDivisionProblem('768', '9').valid).toBe(false);
    expect(validateDivisionProblem('768', '100').valid).toBe(false);
    expect(validateDivisionProblem('76.8', '24').valid).toBe(false);
  });

  it('solves exact 3-digit division 768 ÷ 24 with leading zero place-holder', () => {
    const sol = solveBoxDivision(768, 24);
    expect(sol.digits).toBe(3);
    expect(sol.quotient).toBe(32);
    expect(sol.remainder).toBe(0);
    expect(sol.isExact).toBe(true);
    expect(sol.boxes[0]).toMatchObject({
      place: 'hundreds',
      workingValue: 7,
      quotientDigit: 0,
      product: 0,
      remainder: 7,
    });
    expect(sol.boxes[1]).toMatchObject({
      place: 'tens',
      carriedIn: 7,
      workingValue: 76,
      quotientDigit: 3,
      product: 72,
      remainder: 4,
    });
    expect(sol.boxes[2]).toMatchObject({
      place: 'ones',
      carriedIn: 4,
      workingValue: 48,
      quotientDigit: 2,
      product: 48,
      remainder: 0,
    });
    expect(sol.steps).toHaveLength(11); // 4 + 4 + 3
    expect(sol.expandedSumLabel).toBe('30 + 2 = 32');
    expect(sol.multiplicationCheck).toBe('32 × 24 = 768');
  });

  it('solves 3-digit division with remainder 857 ÷ 32', () => {
    const sol = solveBoxDivision(857, 32);
    expect(sol.quotient).toBe(26);
    expect(sol.remainder).toBe(25);
    expect(sol.isExact).toBe(false);
    expect(sol.expandedSumLabel).toBe('20 + 6 = 26 R 25');
    expect(sol.multiplicationCheck).toBe('(26 × 32) + 25 = 857');
  });

  it('solves 4-digit exact and remainder presets accurately', () => {
    const exact4 = solveBoxDivision(3264, 32);
    expect(exact4.digits).toBe(4);
    expect(exact4.quotient).toBe(102);
    expect(exact4.remainder).toBe(0);
    expect(exact4.steps).toHaveLength(15); // 4 + 4 + 4 + 3

    const rem4 = solveBoxDivision(4735, 18);
    expect(rem4.quotient).toBe(263);
    expect(rem4.remainder).toBe(1);
    expect(rem4.isExact).toBe(false);
  });

  it('builds multiples table and finds largest fitting factor', () => {
    const table = getMultiplesTable(24);
    expect(table).toHaveLength(9);
    expect(table[0]).toEqual({ factor: 1, product: 24 });
    expect(table[8]).toEqual({ factor: 9, product: 216 });
    expect(getLargestFittingFactor(7, 24)).toBe(0);
    expect(getLargestFittingFactor(76, 24)).toBe(3);
    expect(getLargestFittingFactor(240, 24)).toBe(9);
  });

  it('produces targeted diagnostic hints', () => {
    const sol = solveBoxDivision(768, 24);
    const hundredsDivide = sol.steps[0];
    expect(getDivisionDiagnosticFeedback(hundredsDivide, 1)).toContain('Enter 0');

    const tensDivide = sol.steps[4];
    expect(getDivisionDiagnosticFeedback(tensDivide, 2)).toContain('Too small');
    expect(getDivisionDiagnosticFeedback(tensDivide, 4)).toContain('Too big');

    const tensSubtract = sol.steps[6];
    expect(getDivisionDiagnosticFeedback(tensSubtract, 148)).toContain('added');
  });

  it('generates valid random problems honoring digits and remainder constraints', () => {
    for (let i = 0; i < 20; i++) {
      const p3Exact = generateRandomDivisionProblem({ digits: '3', remainderMode: 'exact' });
      expect(p3Exact.dividend).toBeGreaterThanOrEqual(100);
      expect(p3Exact.dividend).toBeLessThanOrEqual(999);
      expect(p3Exact.dividend % p3Exact.divisor).toBe(0);

      const p4Rem = generateRandomDivisionProblem({ digits: '4', remainderMode: 'remainders' });
      expect(p4Rem.dividend).toBeGreaterThanOrEqual(1000);
      expect(p4Rem.dividend).toBeLessThanOrEqual(9999);
      expect(p4Rem.dividend % p4Rem.divisor).not.toBe(0);
    }
  });
});
