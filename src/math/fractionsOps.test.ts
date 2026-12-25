import { describe, expect, it } from 'vitest';
import {
  buildAreaOpsSteps,
  buildScalingSteps,
  buildUnitDivSteps,
  checkAreaStepAnswer,
  checkUnitDivStepAnswer,
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
  getAreaFractionFeedback,
  getAreaStepFeedback,
  getScalingFeedback,
  getScalingStepFeedback,
  getUnitDivFeedback,
  getUnitDivStepFeedback,
  normalizeScalingStart,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
  validateAreaFractions,
  validateScalingInput,
  validateUnitDivInput,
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
    expect(areaFb).toContain(', then simplify.');
    expect(areaFb).not.toContain('simplify if needed');
    expect(areaFb).not.toContain('= 6');
    expect(areaFb).not.toContain('= 12');

    const alreadySimpleArea = solveAreaFractionMultiply({ num: 1, den: 2 }, { num: 3, den: 5 });
    const simpleAreaFb = getAreaFractionFeedback(alreadySimpleArea, { num: 1, den: 5 });
    expect(simpleAreaFb).toBe('Multiply the numerators (1 × 3) and the denominators (2 × 5) straight across.');
    expect(simpleAreaFb).not.toContain('simplify');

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

  it('validates custom inputs and normalizes scaling values without float drift', () => {
    expect(normalizeScalingStart('08')).toBe('8');
    expect(normalizeScalingStart('4.50')).toBe('4.5');
    expect(normalizeScalingStart('00.250')).toBe('0.25');
    expect(normalizeScalingStart('0.000')).toBeNull();
    expect(normalizeScalingStart('-3')).toBeNull();

    const areaOk = validateAreaFractions('2', '3', '3', '4');
    expect(areaOk).toEqual({ valid: true, a: { num: 2, den: 3 }, b: { num: 3, den: 4 } });
    expect(validateAreaFractions('0', '3', '3', '4').valid).toBe(false);
    expect(validateAreaFractions('2', '7', '3', '4').valid).toBe(false);
    expect(validateAreaFractions('2.5', '3', '3', '4').valid).toBe(false);

    const scaleOk = validateScalingInput('04.50', '3', '4');
    expect(scaleOk).toEqual({ valid: true, startValue: '4.5', factor: { num: 3, den: 4 } });
    expect(validateScalingInput('0', '3', '4').valid).toBe(false);
    expect(validateScalingInput('8', '3', '9').valid).toBe(false);

    const divOk = validateUnitDivInput('whole-by-unit', '3', '4');
    expect(divOk).toEqual({ valid: true, kind: 'whole-by-unit', whole: 3, unitDen: 4 });
    expect(validateUnitDivInput('other', '3', '4').valid).toBe(false);
    expect(validateUnitDivInput('unit-by-whole', '7', '4').valid).toBe(false);
  });

  it('builds and validates multi-step Area, Scaling, and Unit-Div Guided scaffolds without spoiling', () => {
    const reducible = solveAreaFractionMultiply({ num: 2, den: 3 }, { num: 3, den: 4 });
    const areaSteps = buildAreaOpsSteps(reducible);
    expect(areaSteps.map((s) => s.phase)).toEqual(['overlapNum', 'wholeDen', 'simplify']);
    expect(checkAreaStepAnswer(reducible, areaSteps[0], '6')).toBe(true);
    expect(checkAreaStepAnswer(reducible, areaSteps[1], '12')).toBe(true);
    expect(checkAreaStepAnswer(reducible, areaSteps[2], '6/12')).toBe(false);
    expect(checkAreaStepAnswer(reducible, areaSteps[2], '1/2')).toBe(true);

    const addMistakeFb = getAreaStepFeedback(reducible, areaSteps[0], '5');
    expect(addMistakeFb).toContain('do NOT add');
    expect(addMistakeFb).not.toContain('6');

    const equivFb = getAreaStepFeedback(reducible, areaSteps[2], '6/12');
    expect(equivFb).toContain('Equivalent value');
    expect(equivFb).not.toContain('1/2');

    const alreadySimple = solveAreaFractionMultiply({ num: 1, den: 2 }, { num: 3, den: 5 });
    expect(buildAreaOpsSteps(alreadySimple).map((s) => s.phase)).toEqual(['overlapNum', 'wholeDen']);

    const improperSimple = solveAreaFractionMultiply({ num: 3, den: 2 }, { num: 3, den: 4 });
    const impSteps = buildAreaOpsSteps(improperSimple);
    expect(impSteps.map((s) => s.phase)).toEqual(['overlapNum', 'wholeDen', 'simplify']);
    expect(checkAreaStepAnswer(improperSimple, impSteps[2], '9/8')).toBe(false);
    expect(checkAreaStepAnswer(improperSimple, impSteps[2], '1 1/8')).toBe(true);

    const singleOverlap = solveAreaFractionMultiply({ num: 1, den: 2 }, { num: 1, den: 3 });
    expect(singleOverlap.narration).toContain('1 overlap square out of');
    expect(singleOverlap.narration).not.toContain('1 overlap squares');
    const singleSteps = buildAreaOpsSteps(singleOverlap);
    expect(singleSteps[0].narration).toContain('1 overlapping square.');
    expect(singleSteps[0].narration).not.toContain('1 overlapping squares');

    const scSol = solveScaling('8', { num: 3, den: 4 });
    const scSteps = buildScalingSteps(scSol);
    expect(scSteps.map((s) => s.phase)).toEqual(['compareOne', 'predict']);
    expect(getScalingStepFeedback(scSol, scSteps[0], 'greater')).toContain('Compare the numerator');
    expect(getScalingStepFeedback(scSol, scSteps[1], 'greater')).toContain('SMALLER');

    const wbu = solveUnitFractionDivision('whole-by-unit', 3, 4);
    const wbuSteps = buildUnitDivSteps(wbu);
    expect(wbuSteps.map((s) => s.phase)).toEqual(['sliceCount', 'answer']);
    expect(checkUnitDivStepAnswer(wbu, wbuSteps[0], '4')).toBe(true);
    expect(checkUnitDivStepAnswer(wbu, wbuSteps[1], '12')).toBe(true);
    expect(getUnitDivStepFeedback(wbu, wbuSteps[0], '3')).not.toContain('= 4');

    const ubw = solveUnitFractionDivision('unit-by-whole', 3, 4);
    const ubwSteps = buildUnitDivSteps(ubw);
    expect(checkUnitDivStepAnswer(ubw, ubwSteps[0], '3')).toBe(true);
    expect(checkUnitDivStepAnswer(ubw, ubwSteps[1], '1/12')).toBe(true);
    expect(getUnitDivStepFeedback(ubw, ubwSteps[1], '12')).toContain('TINY fraction');
  });
});
