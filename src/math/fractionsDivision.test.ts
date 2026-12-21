import { describe, expect, it } from 'vitest';
import {
  getFairShareFeedback,
  getWholeTimesFractionFeedback,
  solveFairShare,
  solveWholeTimesFraction,
} from './fractionsDivision.ts';

describe('fractionsDivision engine', () => {
  it('solves fair-share division a ÷ b = a/b including mixed and simplified', () => {
    const s1 = solveFairShare(3, 4);
    expect(s1.rawFraction).toEqual({ num: 3, den: 4 });
    expect(s1.mixedLabel).toBe('3/4');

    const s2 = solveFairShare(5, 3);
    expect(s2.isGreaterThanOne).toBe(true);
    expect(s2.mixedLabel).toBe('1 2/3');

    const s3 = solveFairShare(2, 6);
    expect(s3.simplified).toEqual({ num: 1, den: 3 });

    const s4 = solveFairShare(6, 3);
    expect(s4.isWhole).toBe(true);
    expect(s4.mixedLabel).toBe('2');
  });

  it('solves whole × fraction keeping denominator constant', () => {
    const m1 = solveWholeTimesFraction(3, 2, 5);
    expect(m1.rawProduct).toEqual({ num: 6, den: 5 });
    expect(m1.mixedLabel).toBe('1 1/5');

    const m2 = solveWholeTimesFraction(2, 3, 8);
    expect(m2.simplified).toEqual({ num: 3, den: 4 });
    expect(m2.mixedLabel).toBe('3/4');
  });

  it('catches flipped fraction and multiplying denominator mistakes', () => {
    const fs = solveFairShare(3, 4);
    expect(getFairShareFeedback(fs, { num: 4, den: 3 })).toContain('flipped');

    const wf = solveWholeTimesFraction(3, 2, 5);
    expect(getWholeTimesFractionFeedback(wf, { num: 6, den: 15 })).toContain('NUMERATOR');
  });
});
