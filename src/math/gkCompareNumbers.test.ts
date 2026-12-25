import { describe, expect, it } from 'vitest';
import {
  GK_COMPARE_PRESETS,
  formatCompareMoreWord,
  generateGkUnit2SprintProblem,
  getCompareChoiceFeedback,
  getCompareNumericFeedback,
  getGkUnit2SprintKey,
  solveCompareNumbers,
  validateComparePair,
} from './gkCompareNumbers.ts';

describe('gkCompareNumbers math engine', () => {
  it('validates numbers 1..10', () => {
    expect(validateComparePair(1, 10).valid).toBe(true);
    expect(validateComparePair(0, 5).valid).toBe(false);
    expect(validateComparePair(5, 11).valid).toBe(false);
    expect(validateComparePair(3.2, 4).valid).toBe(false);
  });

  it('solves more, fewer, and same comparisons with 1-to-1 matching pairs', () => {
    const moreSol = solveCompareNumbers(6, 4, 'bears', 'frogs');
    expect(moreSol.relation).toBe('more');
    expect(moreSol.symbol).toBe('>');
    expect(moreSol.matchedPairs).toBe(4);
    expect(moreSol.extraCount).toBe(2);
    expect(moreSol.equationText).toBe('6 > 4');
    expect(moreSol.steps).toHaveLength(3);

    const fewerSol = solveCompareNumbers(3, 7, 'apples', 'pears');
    expect(fewerSol.relation).toBe('fewer');
    expect(fewerSol.symbol).toBe('<');
    expect(fewerSol.matchedPairs).toBe(3);
    expect(fewerSol.extraCount).toBe(4);

    const sameSol = solveCompareNumbers(5, 5, 'stars', 'moons');
    expect(sameSol.relation).toBe('same');
    expect(sameSol.symbol).toBe('=');
    expect(sameSol.extraCount).toBe(0);
    expect(formatCompareMoreWord(1)).toBe('1 more');
    expect(formatCompareMoreWord(3)).toBe('3 more');
  });

  it('detects reversed comparisons, length-trap, and off-by-one diagnostics', () => {
    const sol = solveCompareNumbers(5, 4, 'cubes', 'stars');
    expect(getCompareChoiceFeedback('more', sol).ok).toBe(true);
    expect(getCompareChoiceFeedback('>', sol).ok).toBe(true);
    expect(getCompareChoiceFeedback('fewer', sol, false).kind).toBe('reversed');
    expect(getCompareChoiceFeedback('fewer', sol, true).kind).toBe('length-trap');
    expect(getCompareChoiceFeedback('bad', sol).kind).toBe('invalid');

    const numSol = solveCompareNumbers(8, 5);
    expect(getCompareNumericFeedback('8', 8, numSol, 'greater').ok).toBe(true);
    expect(getCompareNumericFeedback('5', 8, numSol, 'greater').kind).toBe('reversed');
    expect(getCompareNumericFeedback('7', 8, numSol, 'greater').kind).toBe('off-by-one');
    expect(getCompareNumericFeedback('8', 5, numSol, 'lesser').kind).toBe('reversed');
  });

  it('validates presets and generates non-repeating sprint problems', () => {
    for (const p of GK_COMPARE_PRESETS) {
      expect(validateComparePair(p.a, p.b).valid).toBe(true);
    }

    let prev = '';
    for (let i = 0; i < 40; i++) {
      const prob = generateGkUnit2SprintProblem('all', Math.random, prev);
      const key = getGkUnit2SprintKey(prob);
      expect(key).not.toBe(prev);
      prev = key;
    }
  });
});
