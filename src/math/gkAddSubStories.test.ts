import { describe, expect, it } from 'vitest';
import {
  GK_ADD_SUB_PRESETS,
  formatStoryCountWord,
  generateGkUnit4SprintProblem,
  getGkAddSubFeedback,
  getGkUnit4SprintKey,
  solveGkAddSub,
  validateGkAddSub,
} from './gkAddSubStories.ts';

describe('gkAddSubStories math engine', () => {
  it('validates addition and subtraction within 10', () => {
    expect(validateGkAddSub('add', 6, 4).valid).toBe(true);
    expect(validateGkAddSub('add', 7, 5).valid).toBe(false);
    expect(validateGkAddSub('sub', 8, 3).valid).toBe(true);
    expect(validateGkAddSub('sub', 3, 8).valid).toBe(false);
    expect(validateGkAddSub('add', -1, 4).valid).toBe(false);
  });

  it('formats singular/plural story words and builds 3-step solutions', () => {
    expect(formatStoryCountWord(1, 'duck')).toBe('1 duck');
    expect(formatStoryCountWord(4, 'duck')).toBe('4 ducks');

    const addSol = solveGkAddSub('add', 3, 2, 'duck');
    expect(addSol.answer).toBe(5);
    expect(addSol.equationText).toBe('3 + 2 = 5');
    expect(addSol.storyPrompt).toContain('3 ducks');
    expect(addSol.steps).toHaveLength(3);

    const subSol = solveGkAddSub('sub', 7, 3, 'bird');
    expect(subSol.answer).toBe(4);
    expect(subSol.equationText).toBe('7 − 3 = 4');
    expect(subSol.storyPrompt).toContain('7 birds');
    expect(subSol.steps[2].revealAnswer).toBe(true);
  });

  it('detects wrong operation, echoed part, and off-by-one diagnostics', () => {
    const addSol = solveGkAddSub('add', 6, 3, 'apple');
    expect(getGkAddSubFeedback('9', addSol).ok).toBe(true);
    expect(getGkAddSubFeedback('3', addSol).kind).toBe('wrong-operation');
    expect(getGkAddSubFeedback('6', addSol).kind).toBe('echoed-part');
    expect(getGkAddSubFeedback('8', addSol).kind).toBe('off-by-one');

    const subSol = solveGkAddSub('sub', 7, 2, 'bird');
    expect(getGkAddSubFeedback('5', subSol).ok).toBe(true);
    expect(getGkAddSubFeedback('9', subSol).kind).toBe('wrong-operation');
    expect(getGkAddSubFeedback('7', subSol).kind).toBe('echoed-part');
    expect(getGkAddSubFeedback('4', subSol).kind).toBe('off-by-one');
    expect(getGkAddSubFeedback('?', subSol).kind).toBe('invalid');
  });

  it('validates presets and generates non-repeating sprint problems', () => {
    for (const p of GK_ADD_SUB_PRESETS) {
      expect(validateGkAddSub(p.op, p.a, p.b).valid).toBe(true);
    }

    let prev = '';
    for (let i = 0; i < 40; i++) {
      const prob = generateGkUnit4SprintProblem('all', Math.random, prev);
      const key = getGkUnit4SprintKey(prob);
      expect(key).not.toBe(prev);
      expect(Number(prob.answer)).toBeGreaterThanOrEqual(0);
      expect(Number(prob.answer)).toBeLessThanOrEqual(10);
      prev = key;
    }
  });
});
