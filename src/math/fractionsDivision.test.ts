import { describe, expect, it } from 'vitest';
import {
  buildFairShareSteps,
  buildWholeFracSteps,
  getFairShareFeedback,
  getFairShareStepFeedback,
  getWholeFracStepFeedback,
  getWholeTimesFractionFeedback,
  solveFairShare,
  solveWholeTimesFraction,
  validateFairShare,
  validateWholeFrac,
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

  it('validates custom fair-share and whole-frac inputs within classroom bounds', () => {
    expect(validateFairShare('3', '4')).toEqual({ valid: true, a: 3, b: 4 });
    expect(validateFairShare('0', '4').valid).toBe(false);
    expect(validateFairShare('9', '4').valid).toBe(false);
    expect(validateFairShare('3', '1').valid).toBe(false);
    expect(validateFairShare('3.5', '4').valid).toBe(false);

    expect(validateWholeFrac('3', '2', '5')).toEqual({ valid: true, w: 3, n: 2, d: 5 });
    expect(validateWholeFrac('0', '2', '5').valid).toBe(false);
    expect(validateWholeFrac('7', '2', '5').valid).toBe(false);
    expect(validateWholeFrac('3', '5', '5').valid).toBe(false);
    expect(validateWholeFrac('3', '2', '9').valid).toBe(false);
  });

  it('builds multi-step Guided scaffolds with simplify/mixed step only when needed', () => {
    const fsProper = buildFairShareSteps(solveFairShare(3, 4));
    expect(fsProper.map((s) => s.phase)).toEqual(['bars', 'slice']);
    expect(fsProper[0].expectedValue).toBe(3);
    expect(fsProper[1].expectedValue).toBe(4);

    const fsMixed = buildFairShareSteps(solveFairShare(5, 3));
    expect(fsMixed.map((s) => s.phase)).toEqual(['bars', 'slice', 'simplify']);
    expect(fsMixed[2].expectedLabel).toBe('1 2/3');

    const fsSimplify = buildFairShareSteps(solveFairShare(2, 6));
    expect(fsSimplify.map((s) => s.phase)).toEqual(['bars', 'slice', 'simplify']);
    expect(fsSimplify[2].expectedLabel).toBe('1/3');

    const fsWhole = buildFairShareSteps(solveFairShare(6, 3));
    expect(fsWhole.map((s) => s.phase)).toEqual(['bars', 'slice', 'simplify']);
    expect(fsWhole[2].expectedValue).toBe(2);

    const wfUnit = buildWholeFracSteps(solveWholeTimesFraction(2, 1, 5));
    expect(wfUnit.map((s) => s.phase)).toEqual(['pieces', 'denominator']);

    const wfMixed = buildWholeFracSteps(solveWholeTimesFraction(3, 2, 5));
    expect(wfMixed.map((s) => s.phase)).toEqual(['pieces', 'denominator', 'simplify']);
    expect(wfMixed[0].expectedValue).toBe(6);
    expect(wfMixed[1].expectedValue).toBe(5);
    expect(wfMixed[2].expectedLabel).toBe('1 1/5');

    const wfSimplify = buildWholeFracSteps(solveWholeTimesFraction(2, 3, 8));
    expect(wfSimplify.map((s) => s.phase)).toEqual(['pieces', 'denominator', 'simplify']);
    expect(wfSimplify[2].expectedLabel).toBe('3/4');
  });

  it('catches flipped fraction, multiplying denominator, and step-level mistakes without spoiling answers', () => {
    const fs = solveFairShare(3, 4);
    const flippedFb = getFairShareFeedback(fs, { num: 4, den: 3 });
    expect(flippedFb).toContain('flipped');
    expect(flippedFb).not.toContain('3/4');

    const otherFb = getFairShareFeedback(fs, { num: 1, den: 4 });
    expect(otherFb).toContain('dividend');
    expect(otherFb).not.toContain('3/4');

    const fsMixed = solveFairShare(5, 3);
    const fsSteps = buildFairShareSteps(fsMixed);
    expect(getFairShareStepFeedback(fsMixed, fsSteps[0], null, 3, null)).toContain('people (divisor)');
    const sliceFb = getFairShareStepFeedback(fsMixed, fsSteps[1], null, null, 5);
    expect(sliceFb).toContain('sandwiches (top)');
    expect(sliceFb).not.toContain('5/3');
    const simpFb = getFairShareStepFeedback(fsMixed, fsSteps[2], 1, 1, 3);
    expect(simpFb).not.toContain('1 2/3');

    const wf = solveWholeTimesFraction(3, 2, 5);
    expect(getWholeTimesFractionFeedback(wf, { num: 6, den: 15 })).toContain('NUMERATOR');

    const wfSteps = buildWholeFracSteps(wf);
    const piecesFb = getWholeFracStepFeedback(wf, wfSteps[0], null, 5, null);
    expect(piecesFb).toContain('Multiply instead of adding');
    expect(piecesFb).not.toContain('6/5');

    const denFb = getWholeFracStepFeedback(wf, wfSteps[1], null, null, 15);
    expect(denFb).toContain("Don't multiply the denominator");
    expect(denFb).not.toContain('= 5');

    const wfSimpFb = getWholeFracStepFeedback(wf, wfSteps[2], 1, 2, 5);
    expect(wfSimpFb).not.toContain('1 1/5');
  });

  it('uses singular phrasing for w = 1 and 1 total shaded piece', () => {
    const wf1 = solveWholeTimesFraction(1, 1, 2);
    expect(wf1.unitCopyLabel).toBe('1 copy of 1/2 = 1/2');

    const wf1Steps = buildWholeFracSteps(wf1);
    expect(wf1Steps[0].promptTip).toContain('1 copy');
    expect(wf1Steps[0].promptTip).not.toContain('1 copies');
    expect(wf1Steps[0].narration).toBe('1 × 1 = 1 total shaded piece goes on TOP (numerator).');
    expect(wf1Steps[0].narration).not.toContain('1 total shaded pieces');

    const wf1x3 = solveWholeTimesFraction(1, 3, 4);
    expect(wf1x3.unitCopyLabel).toBe('1 copy of 3/4 = 3/4');
    const wf1x3Steps = buildWholeFracSteps(wf1x3);
    expect(wf1x3Steps[0].narration).toBe('1 × 3 = 3 total shaded pieces go on TOP (numerator).');
  });
});
