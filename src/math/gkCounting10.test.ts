import { describe, expect, it } from 'vitest';
import {
  GK_COUNTING_PRESETS,
  formatCountingItemWord,
  formatNumberWithWord,
  generateGkUnit1SprintProblem,
  getCountForwardFeedback,
  getCounting10Feedback,
  getGkUnit1SprintKey,
  solveCountForward,
  solveCounting10,
  validateCountForward,
  validateCounting10,
} from './gkCounting10.ts';

describe('gkCounting10 math engine', () => {
  it('validates counts within 1..10 and count-forward bounds', () => {
    expect(validateCounting10(1).valid).toBe(true);
    expect(validateCounting10(10).valid).toBe(true);
    expect(validateCounting10(0).valid).toBe(false);
    expect(validateCounting10(11).valid).toBe(false);
    expect(validateCounting10(3.5).valid).toBe(false);

    expect(validateCountForward(4, 3).valid).toBe(true);
    expect(validateCountForward(9, 1).valid).toBe(true);
    expect(validateCountForward(9, 2).valid).toBe(false);
    expect(validateCountForward(0, 2).valid).toBe(false);
    expect(validateCountForward(10, 1).valid).toBe(false);
  });

  it('formats singular/plural item words and number words accurately', () => {
    expect(formatCountingItemWord(1, 'star')).toBe('1 star');
    expect(formatCountingItemWord(5, 'star')).toBe('5 stars');
    expect(formatCountingItemWord(1, 'duck')).toBe('1 duck');
    expect(formatNumberWithWord(7)).toBe('7 (seven)');
  });

  it('solves counting 1..10 with 5-anchor decomposition and 3 narration steps', () => {
    const sol5 = solveCounting10(5, 'line', 'star', '5-frame');
    expect(sol5.fiveAnchorPart).toBe(5);
    expect(sol5.extraOverFive).toBe(0);
    expect(sol5.steps).toHaveLength(3);
    expect(sol5.steps[1].narration).toContain('up to 5');
    expect(sol5.steps[1].highlightedCount).toBe(5);
    expect(sol5.steps[2].revealAnswer).toBe(true);
    expect(sol5.steps[0].revealAnswer).toBe(false);

    const sol3 = solveCounting10(3, 'line', 'star', '5-frame');
    expect(sol3.steps[1].narration).toContain('up to 3');
    expect(sol3.steps[1].highlightedCount).toBe(3);

    const sol8 = solveCounting10(8, 'array', 'apple', '10-frame');
    expect(sol8.fiveAnchorPart).toBe(5);
    expect(sol8.extraOverFive).toBe(3);
    expect(sol8.equationText).toBe('5 + 3 = 8');
    expect(sol8.steps[2].narration).toContain('8 apples');
  });

  it('solves count-forward problems with exact singular/plural steps', () => {
    const sol1 = solveCountForward(6, 1);
    expect(sol1.target).toBe(7);
    expect(sol1.sequence).toEqual([6, 7]);
    expect(sol1.steps[1].narration).toContain('1 step');

    const sol3 = solveCountForward(4, 3);
    expect(sol3.target).toBe(7);
    expect(sol3.sequence).toEqual([4, 5, 6, 7]);
    expect(sol3.steps[1].narration).toContain('3 steps');
  });

  it('provides misconception-aware diagnostic feedback', () => {
    expect(getCounting10Feedback('7', 7).ok).toBe(true);
    expect(getCounting10Feedback('6', 7).kind).toBe('off-by-one');
    expect(getCounting10Feedback('8', 7).kind).toBe('off-by-one');
    expect(getCounting10Feedback('3', 8).kind).toBe('five-anchor');
    expect(getCounting10Feedback('abc', 5).kind).toBe('invalid');

    const fwd = solveCountForward(5, 2);
    expect(getCountForwardFeedback('7', fwd).ok).toBe(true);
    expect(getCountForwardFeedback('5', fwd).message).toContain('starting number');
    expect(getCountForwardFeedback('6', fwd).kind).toBe('off-by-one');
  });

  it('has valid presets and generates non-repeating sprint problems', () => {
    for (const p of GK_COUNTING_PRESETS) {
      expect(validateCounting10(p.count).valid).toBe(true);
    }

    let prev = '';
    for (let i = 0; i < 40; i++) {
      const prob = generateGkUnit1SprintProblem('all', Math.random, prev);
      const key = getGkUnit1SprintKey(prob);
      expect(key).not.toBe(prev);
      expect(Number(prob.answer)).toBeGreaterThanOrEqual(1);
      expect(Number(prob.answer)).toBeLessThanOrEqual(10);
      prev = key;
    }
  });
});
