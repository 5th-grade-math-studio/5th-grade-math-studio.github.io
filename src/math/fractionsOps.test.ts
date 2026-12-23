import { describe, expect, it } from 'vitest';
import {
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
  getAreaFractionFeedback,
  getScalingFeedback,
  getUnitDivFeedback,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
} from './fractionsOps.ts';

describe('fractionsOps engine', () => {
  it('solves proper and mixed fractional area multiplication', () => {
    const p1 = solveAreaFractionMultiply({ num: 2, den: 3 }, { num: 3, den: 4 });
    expect(p1.overlapSquares).toBe(6);
    expect(p1.squaresPerWhole).toBe(12);
    expect(p1.simplified).toEqual({ num: 1, den: 2 });

    const m1 = solveAreaFractionMultiply({ num: 3, den: 2 }, { num: 2, den: 3 });
    expect(m1.aWhole).toBe(2);
    expect(m1.mixedLabel).toBe('1');

    const unsimp = solveAreaFractionMultiply({ num: 2, den: 4 }, { num: 3, den: 5 });
    expect(unsimp.aLabel).toBe('2/4');
    expect(unsimp.narration).not.toContain('= 3/10 = 3/10');

    const bigImproper = solveAreaFractionMultiply({ num: 5, den: 2 }, { num: 3, den: 4 });
    expect(bigImproper.aWhole).toBe(3);
  });

  it('classifies scaling correctly without float math', () => {
    expect(solveScaling('8', { num: 3, den: 4 }).relation).toBe('less');
    expect(solveScaling('6', { num: 4, den: 4 }).relation).toBe('equal');
    expect(solveScaling('5', { num: 3, den: 2 }).relation).toBe('greater');
  });

  it('solves whole ÷ unit fraction and unit fraction ÷ whole accurately', () => {
    const s1 = solveUnitFractionDivision('whole-by-unit', 3, 4);
    expect(s1.answer).toEqual({ num: 12, den: 1 });
    expect(s1.equationLabel).toBe('3 ÷ 1/4 = 12');

    const s2 = solveUnitFractionDivision('unit-by-whole', 3, 4);
    expect(s2.answer).toEqual({ num: 1, den: 12 });
    expect(s2.equationLabel).toBe('1/4 ÷ 3 = 1/12');
  });

  it('catches adding-across and reversed unit-fraction division errors without spoiling answers', () => {
    const area = solveAreaFractionMultiply({ num: 2, den: 3 }, { num: 3, den: 4 });
    expect(getAreaFractionFeedback(area, { num: 5, den: 7 })).toContain('do NOT add');
    const areaFb = getAreaFractionFeedback(area, { num: 1, den: 5 });
    expect(areaFb).not.toContain('= 6');
    expect(areaFb).not.toContain('= 12');

    const u1 = solveUnitFractionDivision('whole-by-unit', 3, 4);
    const u1Opp = getUnitDivFeedback(u1, { num: 1, den: 12 });
    expect(u1Opp).toContain('BIG whole number');
    expect(u1Opp).not.toContain('12');
    const u1Fallback = getUnitDivFeedback(u1, { num: 7, den: 1 });
    expect(u1Fallback).not.toContain('12');

    const u2 = solveUnitFractionDivision('unit-by-whole', 3, 4);
    const u2Opp = getUnitDivFeedback(u2, { num: 12, den: 1 });
    expect(u2Opp).toContain('TINY fraction');
    expect(u2Opp).not.toContain('1/12');
    const u2Fallback = getUnitDivFeedback(u2, { num: 1, den: 7 });
    expect(u2Fallback).not.toContain('1/12');
  });

  it('provides scaling diagnostics and valid random generators', () => {
    const s = solveScaling('8', { num: 3, den: 4 });
    expect(getScalingFeedback(s, 'greater')).toContain('SMALLER');
    const a = generateRandomAreaFraction();
    expect(a.a.num).toBeGreaterThan(0);
    expect(a.a.num).toBeLessThan(a.a.den);
    const sc = generateRandomScaling();
    expect(sc.factor.den).toBeGreaterThan(0);
    const ud = generateRandomUnitDiv();
    expect(ud.whole).toBeGreaterThanOrEqual(2);
    expect(ud.unitDen).toBeGreaterThanOrEqual(2);
  });
});
