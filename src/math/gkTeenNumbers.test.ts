import { describe, expect, it } from 'vitest';
import {
  GK_TEEN_PRESETS,
  formatGkOneWord,
  generateGkUnit6SprintProblem,
  getGkTeenFeedback,
  getGkUnit6SprintKey,
  solveGkTeenNumber,
  validateGkCountForward,
  validateGkTeenCompose,
} from './gkTeenNumbers.ts';

describe('gkTeenNumbers math engine', () => {
  it('validates teen composition and count-forward bounds', () => {
    expect(validateGkTeenCompose(1).valid).toBe(true);
    expect(validateGkTeenCompose(9).valid).toBe(true);
    expect(validateGkTeenCompose(0).valid).toBe(false);
    expect(validateGkTeenCompose(10).valid).toBe(false);

    expect(validateGkCountForward(11, 4).valid).toBe(true);
    expect(validateGkCountForward(18, 2).valid).toBe(true);
    expect(validateGkCountForward(18, 3).valid).toBe(false);
    expect(validateGkCountForward(0, 2).valid).toBe(false);
  });

  it('solves all presets and builds accurate sequences and pluralization', () => {
    expect(formatGkOneWord(1)).toBe('1 one');
    expect(formatGkOneWord(6)).toBe('6 ones');

    for (const preset of GK_TEEN_PRESETS) {
      const sol = solveGkTeenNumber(preset.kind, preset.ones, preset.start, preset.step);
      expect(sol.steps).toHaveLength(3);
      expect(sol.steps[2].revealAnswer).toBe(true);
      if (preset.kind === 'compose') {
        expect(sol.answer).toBe(10 + preset.ones);
      } else if (preset.kind === 'missing-ones') {
        expect(sol.answer).toBe(preset.ones);
      } else {
        expect(sol.answer).toBe((preset.start ?? 10) + (preset.step ?? 1));
        expect(sol.countSequence[0]).toBe(preset.start);
        expect(sol.countSequence[sol.countSequence.length - 1]).toBe(sol.answer);
      }
    }
  });

  it('diagnoses teen digit-reversal, forgot-the-ten, and counted-start-twice traps', () => {
    const comp = solveGkTeenNumber('compose', 4);
    expect(getGkTeenFeedback('', comp).kind).toBe('invalid');
    expect(getGkTeenFeedback('14', comp).ok).toBe(true);
    expect(getGkTeenFeedback('41', comp).kind).toBe('digit-reversal');
    expect(getGkTeenFeedback('4', comp).kind).toBe('forgot-the-ten');
    expect(getGkTeenFeedback('15', comp).kind).toBe('off-by-one');

    const miss = solveGkTeenNumber('missing-ones', 6);
    expect(getGkTeenFeedback('6', miss).ok).toBe(true);
    expect(getGkTeenFeedback('16', miss).kind).toBe('whole-instead-of-ones');
    expect(getGkTeenFeedback('5', miss).kind).toBe('off-by-one');

    const cf = solveGkTeenNumber('count-forward', 5, 11, 4);
    expect(getGkTeenFeedback('15', cf).ok).toBe(true);
    expect(getGkTeenFeedback('14', cf).kind).toBe('counted-start-twice');
    expect(getGkTeenFeedback('51', cf).kind).toBe('digit-reversal');
    expect(getGkTeenFeedback('16', cf).kind).toBe('off-by-one');

    const cfNine = solveGkTeenNumber('count-forward', 1, 8, 1);
    expect(cfNine.answer).toBe(9);
    expect(getGkTeenFeedback('9', cfNine).ok).toBe(true);

    const cfTen = solveGkTeenNumber('count-forward', 1, 9, 1);
    expect(cfTen.answer).toBe(10);
    expect(getGkTeenFeedback('10', cfTen).ok).toBe(true);
  });

  it('generates varied Sprint problems across tabs without repeats', () => {
    let prev = '';
    for (let i = 0; i < 20; i++) {
      const p1 = generateGkUnit6SprintProblem('compose-teens', Math.random, prev);
      expect(p1.tab).toBe('compose-teens');
      expect(getGkUnit6SprintKey(p1)).not.toBe(prev);
      prev = p1.key;

      const p2 = generateGkUnit6SprintProblem('count-to-20', Math.random, prev);
      expect(p2.tab).toBe('count-to-20');
      expect(p2.solution.answer).toBeLessThanOrEqual(20);
      prev = p2.key;
    }
  });
});
