import { describe, expect, it } from 'vitest';
import {
  generateRandomDivisionProblem,
  getDivisionDiagnosticFeedback,
  getFractionRemainderFeedback,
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
    expect(sol.steps).toHaveLength(14); // 5 + 5 + 4
    expect(sol.steps.map((s) => s.phase)).toEqual([
      'divide',
      'multiply',
      'subtract',
      'check',
      'bringUp',
      'divide',
      'multiply',
      'subtract',
      'check',
      'bringUp',
      'divide',
      'multiply',
      'subtract',
      'check',
    ]);
    expect(sol.steps.map((s) => s.phaseNumber)).toEqual([
      1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4,
    ]);
    expect(sol.steps[3]).toMatchObject({
      id: 'hundreds-check',
      phase: 'check',
      phaseNumber: 4,
      remainder: 7,
      divisor: 24,
    });
    expect(sol.steps[3].remainder).toBeLessThan(sol.steps[3].divisor);
    expect(sol.steps[3].promptTitle).toContain('7');
    expect(sol.steps[3].promptTitle).toContain('24');
    expect(sol.steps[3].narration).toContain('7 < 24');
    expect(sol.steps[13]).toMatchObject({
      id: 'ones-check',
      phase: 'check',
      phaseNumber: 4,
      remainder: 0,
      divisor: 24,
    });
    expect(sol.steps[13].remainder).toBeLessThan(sol.steps[13].divisor);
    expect(sol.steps[13].narration).toContain('0 < 24');
    expect(sol.expandedSumLabel).toBe('30 + 2 = 32');
    expect(sol.multiplicationCheck).toBe('32 × 24 = 768');
  });

  it('solves 3-digit division with remainder 857 ÷ 32 as mixed number', () => {
    const sol = solveBoxDivision(857, 32);
    expect(sol.quotient).toBe(26);
    expect(sol.remainder).toBe(25);
    expect(sol.isExact).toBe(false);
    expect(sol.fractionLabel).toBe('25/32');
    expect(sol.simplifiedFraction).toBeNull();
    expect(sol.answerShortLabel).toBe('26 25/32');
    expect(sol.answerLabel).toBe('26 25/32');
    expect(sol.expandedSumLabel).toBe('20 + 6 + 25/32 = 26 25/32');
    expect(sol.multiplicationCheck).toBe('(26 × 32) + 25 = 857');
    expect(sol.steps[sol.steps.length - 1]).toMatchObject({
      id: 'ones-fractionRemainder',
      phase: 'fractionRemainder',
      phaseNumber: 6,
      remainder: 25,
      divisor: 32,
    });
  });

  it('shows simplified mixed number in parentheses when remainder/divisor reduces (856 ÷ 32)', () => {
    const sol = solveBoxDivision(856, 32);
    expect(sol.quotient).toBe(26);
    expect(sol.remainder).toBe(24);
    expect(sol.simplifiedFraction).toEqual({ num: 3, den: 4 });
    expect(sol.answerShortLabel).toBe('26 24/32');
    expect(sol.answerLabel).toBe('26 24/32 (26 3/4)');
    expect(sol.expandedSumLabel).toBe('20 + 6 + 24/32 = 26 24/32 (26 3/4)');
    const flippedFb = getFractionRemainderFeedback(sol, 32, 24);
    expect(flippedFb).toContain('flipped');
    expect(flippedFb).not.toContain('(24)');
    expect(flippedFb).not.toContain('(32)');

    const goodBotFb = getFractionRemainderFeedback(sol, 20, 32);
    expect(goodBotFb).toContain('Good bottom');
    expect(goodBotFb).not.toContain('(24)');
    expect(goodBotFb).not.toContain('(32)');

    const goodTopFb = getFractionRemainderFeedback(sol, 24, 16);
    expect(goodTopFb).toContain('Good top');
    expect(goodTopFb).not.toContain('(24)');
    expect(goodTopFb).not.toContain('(32)');

    const otherFb = getFractionRemainderFeedback(sol, 5, 7);
    expect(otherFb).toContain('remainder on top');
    expect(otherFb).toContain('divisor on the bottom');
    expect(otherFb).not.toContain('(24)');
    expect(otherFb).not.toContain('(32)');
  });

  it('solves 4-digit exact and remainder presets accurately', () => {
    const exact4 = solveBoxDivision(3264, 32);
    expect(exact4.digits).toBe(4);
    expect(exact4.quotient).toBe(102);
    expect(exact4.remainder).toBe(0);
    expect(exact4.answerLabel).toBe('102');
    expect(exact4.steps).toHaveLength(19); // 5 + 5 + 5 + 4

    const rem4 = solveBoxDivision(4735, 18);
    expect(rem4.quotient).toBe(263);
    expect(rem4.remainder).toBe(1);
    expect(rem4.isExact).toBe(false);
    expect(rem4.answerLabel).toBe('263 1/18');
    expect(rem4.steps).toHaveLength(20); // 5 + 5 + 5 + 4 + 1 fraction step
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
    const hundredsFb = getDivisionDiagnosticFeedback(hundredsDivide, 1);
    expect(hundredsFb).toContain('hold the hundreds place');
    expect(hundredsFb).not.toMatch(/(?<!\d)0(?!\d)/);

    const tensDivide = sol.steps.find((s) => s.id === 'tens-divide')!;
    expect(tensDivide.stepIndex).toBe(5);
    expect(getDivisionDiagnosticFeedback(tensDivide, 2)).toContain('Too small');
    expect(getDivisionDiagnosticFeedback(tensDivide, 4)).toContain('Too big');

    const tensSubtract = sol.steps.find((s) => s.id === 'tens-subtract')!;
    expect(tensSubtract.stepIndex).toBe(7);
    expect(getDivisionDiagnosticFeedback(tensSubtract, 148)).toContain('added');

    const tensCheck = sol.steps.find((s) => s.id === 'tens-check')!;
    const fallbackFb = getDivisionDiagnosticFeedback(tensCheck, 0);
    expect(fallbackFb).not.toBe('Check your step and try again.');
    expect(fallbackFb).toContain(tensCheck.placeLabel);
    expect(fallbackFb).toContain(String(tensCheck.workingValue));
    expect(fallbackFb).toContain(String(tensCheck.divisor));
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
