import { describe, expect, it } from 'vitest';
import {
  NUMBER_LINE_PRESETS,
  formatJumpWord,
  generateG2Unit4SprintProblem,
  getG2Unit4SprintKey,
  getNumberLineFeedback,
  solveNumberLineOp,
  validateNumberLineProblem,
} from './g2NumberLineOps.ts';

function makeSeededRng(seed = 909): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g2NumberLineOps math engine', () => {
  it('validates 0–100 open number line bounds', () => {
    expect(validateNumberLineProblem('add', 28, 34)).toEqual({ valid: true });
    expect(validateNumberLineProblem('add', 75, 30).valid).toBe(false);
    expect(validateNumberLineProblem('sub', 20, 25).valid).toBe(false);
    expect(validateNumberLineProblem('sub', 63, 27)).toEqual({ valid: true });
  });

  it('solves both tens-then-ones and friendly-ten strategies accurately', () => {
    for (const preset of NUMBER_LINE_PRESETS) {
      const sol = solveNumberLineOp(preset.op, preset.start, preset.change, preset.strategy);
      const sumJumps = sol.jumps.reduce((acc, j) => acc + j, 0);
      expect(sol.start + sumJumps).toBe(sol.target);
      expect(sol.steps[sol.steps.length - 1].revealTarget).toBe(true);
    }

    const addFriendly = solveNumberLineOp('add', 28, 34, 'friendly-ten');
    expect(addFriendly.jumps).toEqual([2, 10, 10, 10, 2]);
    expect(addFriendly.target).toBe(62);
    expect(addFriendly.landings).toEqual([30, 40, 50, 60, 62]);

    const subFriendly = solveNumberLineOp('sub', 63, 27, 'friendly-ten');
    expect(subFriendly.jumps).toEqual([-3, -10, -10, -4]);
    expect(subFriendly.target).toBe(36);

    const addTensOnes = solveNumberLineOp('add', 35, 27, 'tens-then-ones');
    expect(addTensOnes.jumps).toEqual([10, 10, 7]);
    expect(addTensOnes.target).toBe(62);
  });

  it('diagnoses wrong direction, tens-as-ones, and off-by-1 errors without leaking answers', () => {
    const sol = solveNumberLineOp('add', 35, 27, 'tens-then-ones'); // 62
    expect(getNumberLineFeedback('62', sol).ok).toBe(true);

    const wrongDir = getNumberLineFeedback('8', sol); // 35 - 27 = 8
    expect(wrongDir.kind).toBe('wrong-direction');
    expect(wrongDir.message).not.toContain('62');

    const tensAsOnes = getNumberLineFeedback('44', sol); // 35 + 2 + 7 = 44
    expect(tensAsOnes.kind).toBe('tens-as-ones');
    expect(tensAsOnes.message).not.toContain('62');

    expect(getNumberLineFeedback('61', sol).kind).toBe('off-by-one');

    // Missing jump feedback
    expect(getNumberLineFeedback('27', sol, 'missing-jump').ok).toBe(true);
    expect(getNumberLineFeedback('9', sol, 'missing-jump').kind).toBe('tens-as-ones');
    expect(getNumberLineFeedback('97', sol, 'missing-jump').kind).toBe('wrong-direction');
  });

  it('formats jump singular/plural copy cleanly', () => {
    expect(formatJumpWord(1)).toBe('1 jump');
    expect(formatJumpWord(4)).toBe('4 jumps');
  });

  it('generates deterministic Sprint problems without consecutive duplicates', () => {
    const rng = makeSeededRng(2026);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit4SprintProblem('all', rng, prevKey);
      const key = getG2Unit4SprintKey(p);
      if (prevKey) expect(key).not.toBe(prevKey);
      prevKey = key;
      const mode = p.tab === 'missing-jump' ? 'missing-jump' : 'target';
      expect(getNumberLineFeedback(p.answer, p.solution, mode).ok).toBe(true);
    }
  });
});
