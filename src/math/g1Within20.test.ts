import { describe, expect, it } from 'vitest';
import {
  G1_WITHIN20_PRESETS,
  formatG1Within20Word,
  generateG1Unit3SprintProblem,
  getG1Unit3SprintKey,
  getG1Within20Feedback,
  solveG1Within20,
  splitG1RekenrekRows,
  validateG1Within20,
} from './g1Within20.ts';

function makeSeededRng(seed = 303): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1Within20 math engine', () => {
  it('validates bounds and operation constraints accurately', () => {
    expect(validateG1Within20('add', 8, 5)).toEqual({ valid: true });
    expect(validateG1Within20('add', 12, 8)).toEqual({ valid: true });
    expect(validateG1Within20('add', 12, 9).valid).toBe(false);
    expect(validateG1Within20('sub', 10, 12).valid).toBe(false);
    expect(validateG1Within20('missing-addend', 14, 8).valid).toBe(false);
    expect(validateG1Within20('add', -1, 5).valid).toBe(false);
    expect(validateG1Within20('add', 3.5, 5).valid).toBe(false);
    expect(() => solveG1Within20('add', 15, 7)).toThrow();
  });

  it('solves all presets with Make-a-10, commutative note, and Rekenrek rows', () => {
    expect(G1_WITHIN20_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of G1_WITHIN20_PRESETS) {
      const sol = solveG1Within20(preset.op, preset.a, preset.b);
      expect(sol.answer).toBeGreaterThanOrEqual(0);
      expect(sol.answer).toBeLessThanOrEqual(20);
      expect(sol.steps).toHaveLength(4);
      expect(sol.steps[0].revealAnswer).toBe(false);
      expect(sol.steps[3].revealAnswer).toBe(true);
      expect(sol.makeTenPlan.guidedHint).not.toMatch(new RegExp(`\\b${sol.answer}\\b`));
      for (const step of sol.steps) {
        expect(step.narration).not.toMatch(/NaN|undefined/);
        expect(step.promptTip).not.toMatch(/NaN|undefined/);
      }
    }

    const makeTen = solveG1Within20('add', 8, 5);
    expect(makeTen.answer).toBe(13);
    expect(makeTen.strategyLabel).toBe('Make a 10');
    expect(makeTen.makeTenPlan.toTen).toBe(2);
    expect(makeTen.makeTenPlan.rest).toBe(3);

    const comm = solveG1Within20('add', 4, 9);
    expect(comm.answer).toBe(13);
    expect(comm.strategyLabel).toBe('Flip & Make a 10');
    expect(comm.commutativePairNote).toContain('4 + 9 = 9 + 4');

    const dbl = solveG1Within20('add', 7, 7);
    expect(dbl.answer).toBe(14);
    expect(dbl.strategyLabel).toBe('Doubles');

    const sub = solveG1Within20('sub', 15, 7);
    expect(sub.answer).toBe(8);
    expect(sub.strategyLabel).toBe('Get Back to 10');
    expect(sub.makeTenPlan.toTen).toBe(5);
    expect(sub.makeTenPlan.rest).toBe(2);

    const miss = solveG1Within20('missing-addend', 8, 14);
    expect(miss.answer).toBe(6);
    expect(miss.strategyLabel).toBe('Bridge Through 10');

    expect(splitG1RekenrekRows(16)).toEqual([10, 6]);
    expect(splitG1RekenrekRows(0)).toEqual([0, 0]);
  });

  it('catches double-count-bridge-trap, wrong-operation, and off-by-one without spoiling', () => {
    const addSol = solveG1Within20('add', 8, 5); // 13
    expect(getG1Within20Feedback('13', addSol).ok).toBe(true);
    expect(getG1Within20Feedback('', addSol).kind).toBe('invalid');
    expect(getG1Within20Feedback('xyz', addSol).kind).toBe('invalid');

    const bridgeTrapAdd = getG1Within20Feedback('15', addSol); // 10 + 5
    expect(bridgeTrapAdd.kind).toBe('double-count-bridge-trap');
    expect(bridgeTrapAdd.message).not.toContain('13');
    expect(getG1Within20Feedback('3', addSol).kind).toBe('wrong-operation');
    expect(getG1Within20Feedback('12', addSol).kind).toBe('off-by-one');
    expect(getG1Within20Feedback('7', addSol).kind).toBe('wrong');

    const subSol = solveG1Within20('sub', 15, 7); // 8
    expect(getG1Within20Feedback('8', subSol).ok).toBe(true);
    expect(getG1Within20Feedback('22', subSol).kind).toBe('wrong-operation');
    const flipTrapSub = getG1Within20Feedback('12', subSol); // 10 + (7 - 5)
    expect(flipTrapSub.kind).toBe('double-count-bridge-trap');
    expect(flipTrapSub.message).not.toMatch(/\b8\b/);
    expect(getG1Within20Feedback('9', subSol).kind).toBe('off-by-one');
    expect(getG1Within20Feedback('4', subSol).kind).toBe('wrong');

    const missSol = solveG1Within20('missing-addend', 8, 14); // 6
    expect(getG1Within20Feedback('6', missSol).ok).toBe(true);
    expect(getG1Within20Feedback('22', missSol).kind).toBe('wrong-operation');
    const bridgeTrapMiss = getG1Within20Feedback('4', missSol); // 14 - 10
    expect(bridgeTrapMiss.kind).toBe('double-count-bridge-trap');
    expect(bridgeTrapMiss.message).not.toMatch(/\b6\b/);
    expect(getG1Within20Feedback('5', missSol).kind).toBe('off-by-one');
  });

  it('formats singular and plural bead words accurately', () => {
    expect(formatG1Within20Word(1)).toBe('1 bead');
    expect(formatG1Within20Word(2)).toBe('2 beads');
    expect(formatG1Within20Word(1, 'step', 'steps')).toBe('1 step');
    expect(formatG1Within20Word(3, 'step', 'steps')).toBe('3 steps');
  });

  it('generates Sprint problems without consecutive duplicates across tabs', () => {
    const rng = makeSeededRng(404);
    let prevKey: string | undefined;
    for (let i = 0; i < 45; i++) {
      const p = generateG1Unit3SprintProblem('all', rng, prevKey);
      const key = getG1Unit3SprintKey(p);
      if (prevKey) {
        expect(key).not.toBe(prevKey);
      }
      prevKey = key;
      expect(p.solution.answer).toBeGreaterThanOrEqual(0);
      expect(p.solution.answer).toBeLessThanOrEqual(20);
      expect(getG1Within20Feedback(p.answer, p.solution).ok).toBe(true);
    }

    expect(generateG1Unit3SprintProblem('make-ten', makeSeededRng(8)).tab).toBe('make-ten');
    expect(generateG1Unit3SprintProblem('take-from-20', makeSeededRng(8)).tab).toBe('take-from-20');
  });
});
