import { describe, expect, it } from 'vitest';
import {
  GK_MAKE10_PRESETS,
  formatGkCounterWord,
  generateGkUnit5SprintProblem,
  getGkMake10Feedback,
  getGkUnit5SprintKey,
  solveGkMake10,
  validateGkMake10,
} from './gkMake10.ts';

describe('gkMake10 math engine', () => {
  it('validates bounds across make-10, decompose, and fluency-5 operations', () => {
    expect(validateGkMake10('make-10', 10, 6).valid).toBe(true);
    expect(validateGkMake10('make-10', 9, 6).valid).toBe(false);
    expect(validateGkMake10('make-10', 10, 11).valid).toBe(false);

    expect(validateGkMake10('decompose', 8, 5).valid).toBe(true);
    expect(validateGkMake10('decompose', 0, 0).valid).toBe(false);
    expect(validateGkMake10('decompose', 8, 9).valid).toBe(false);

    expect(validateGkMake10('fluency-add', 5, 3).valid).toBe(true);
    expect(validateGkMake10('fluency-add', 6, 3).valid).toBe(false);
    expect(validateGkMake10('fluency-sub', 5, 2).valid).toBe(true);
    expect(validateGkMake10('fluency-sub', 4, 5).valid).toBe(false);
  });

  it('solves all presets cleanly with exact pluralization and step counts', () => {
    expect(formatGkCounterWord(1)).toBe('1 counter');
    expect(formatGkCounterWord(4)).toBe('4 counters');

    for (const preset of GK_MAKE10_PRESETS) {
      const sol = solveGkMake10(preset.op, preset.whole, preset.partA);
      expect(sol.partA + sol.partB).toBe(sol.whole);
      expect(sol.steps).toHaveLength(3);
      expect(sol.steps[sol.steps.length - 1].revealAnswer).toBe(true);
    }
  });

  it('computes exact answers for Make 10, Shake & Spill, and Fluency within 5', () => {
    const m = solveGkMake10('make-10', 10, 7);
    expect(m.answer).toBe(3);
    expect(m.frameSize).toBe(10);
    expect(m.equationText).toBe('7 + 3 = 10');

    const d = solveGkMake10('decompose', 9, 4);
    expect(d.answer).toBe(5);
    expect(d.equationText).toBe('9 = 4 + 5');

    const fa = solveGkMake10('fluency-add', 5, 2);
    expect(fa.answer).toBe(5);
    expect(fa.partA).toBe(2);
    expect(fa.partB).toBe(3);
    expect(fa.frameSize).toBe(5);

    const fs = solveGkMake10('fluency-sub', 5, 2);
    expect(fs.answer).toBe(3);
    expect(fs.equationText).toBe('5 − 2 = 3');
  });

  it('provides misconception-aware diagnostic feedback', () => {
    const makeSol = solveGkMake10('make-10', 10, 6);
    expect(getGkMake10Feedback('', makeSol).kind).toBe('invalid');
    expect(getGkMake10Feedback('4', makeSol).ok).toBe(true);
    expect(getGkMake10Feedback('10', makeSol).kind).toBe('part-whole-confusion');
    expect(getGkMake10Feedback('16', makeSol).kind).toBe('wrong-operation');
    expect(getGkMake10Feedback('3', makeSol).kind).toBe('off-by-one');

    const addSol = solveGkMake10('fluency-add', 5, 3);
    expect(getGkMake10Feedback('5', addSol).ok).toBe(true);
    expect(getGkMake10Feedback('1', addSol).kind).toBe('wrong-operation');
    expect(getGkMake10Feedback('4', addSol).kind).toBe('off-by-one');

    const subSol = solveGkMake10('fluency-sub', 5, 2);
    expect(getGkMake10Feedback('3', subSol).ok).toBe(true);
    expect(getGkMake10Feedback('7', subSol).kind).toBe('wrong-operation');
    expect(getGkMake10Feedback('2', subSol).kind).toBe('off-by-one');
  });

  it('generates varied Sprint problems respecting tab filters and prevKey deduplication', () => {
    let prev = '';
    for (let i = 0; i < 20; i++) {
      const pMake = generateGkUnit5SprintProblem('make-10', Math.random, prev);
      expect(pMake.tab).toBe('make-10');
      expect(getGkUnit5SprintKey(pMake)).not.toBe(prev);
      expect(Number.parseInt(pMake.answer, 10)).toBe(pMake.solution.answer);
      prev = pMake.key;

      const pFlu = generateGkUnit5SprintProblem('fluency-5', Math.random, prev);
      expect(pFlu.tab).toBe('fluency-5');
      expect(pFlu.solution.whole).toBeLessThanOrEqual(5);
      prev = pFlu.key;
    }
  });
});
