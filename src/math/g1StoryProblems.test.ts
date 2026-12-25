import { describe, expect, it } from 'vitest';
import {
  BALANCE_EQ_PRESETS,
  STORY_BOND_PRESETS,
  evaluateBalanceEquation,
  formatG1StoryWord,
  generateG1Unit2SprintProblem,
  getBalanceEqFeedback,
  getG1Unit2SprintKey,
  getStoryBondFeedback,
  solveMissingBalanceNumber,
  solveStoryBond,
  validateStoryBond,
} from './g1StoryProblems.ts';

function makeSeededRng(seed = 202): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1StoryProblems math engine', () => {
  it('validates story bond bounds and consistency across all 4 bond kinds', () => {
    expect(validateStoryBond('put-together', 11, 6, 5)).toEqual({ valid: true });
    expect(validateStoryBond('put-together', null, 6, 5)).toEqual({ valid: true });
    expect(validateStoryBond('put-together', 10, 6, 5).valid).toBe(false);
    expect(validateStoryBond('put-together', null, 15, 7).valid).toBe(false);

    expect(validateStoryBond('take-apart', 14, 6, 8)).toEqual({ valid: true });
    expect(validateStoryBond('take-apart', 14, 6, null)).toEqual({ valid: true });
    expect(validateStoryBond('take-apart', 10, 12, null).valid).toBe(false);

    expect(validateStoryBond('unknown-addend', 13, 8, null)).toEqual({ valid: true });
    expect(validateStoryBond('unknown-addend', 13, 8, 4).valid).toBe(false);

    expect(validateStoryBond('three-addends', 14, 7, 3, 4)).toEqual({ valid: true });
    expect(validateStoryBond('three-addends', null, 7, 3, 4)).toEqual({ valid: true });
    expect(validateStoryBond('three-addends', null, 9, 9, 5).valid).toBe(false);
    expect(validateStoryBond('three-addends', null, 7, 3).valid).toBe(false);
    expect(validateStoryBond('put-together', null, 2.5, 4).valid).toBe(false);
  });

  it('solves all story bond presets including 3-addend make-10 grouping', () => {
    expect(STORY_BOND_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of STORY_BOND_PRESETS) {
      const sol = solveStoryBond(preset.kind, preset.whole, preset.partA, preset.partB, preset.partC);
      expect(sol.answer).toBeGreaterThanOrEqual(0);
      expect(sol.answer).toBeLessThanOrEqual(20);
      expect(sol.steps).toHaveLength(3);
      expect(sol.steps[0].revealAnswer).toBe(false);
      expect(sol.steps[2].revealAnswer).toBe(true);
      for (const step of sol.steps) {
        expect(step.narration).not.toMatch(/NaN|undefined/);
        expect(step.promptTip).not.toMatch(new RegExp(`=\\s*${sol.answer}\\b`));
      }
    }

    const threeAdd = solveStoryBond('three-addends', null, 7, 3, 4);
    expect(threeAdd.answer).toBe(14);
    expect(threeAdd.makeTenGrouping).not.toBeNull();
    expect(threeAdd.makeTenGrouping?.pairValues).toEqual([7, 3]);

    const threeAddPairAC = solveStoryBond('three-addends', null, 6, 5, 4);
    expect(threeAddPairAC.answer).toBe(15);
    expect(threeAddPairAC.makeTenGrouping?.pairValues).toEqual([6, 4]);

    const threeAddNo10 = solveStoryBond('three-addends', null, 2, 3, 4);
    expect(threeAddNo10.answer).toBe(9);
    expect(threeAddNo10.makeTenGrouping).toBeNull();
  });

  it('evaluates true/false and missing-number balance equations across presets', () => {
    expect(BALANCE_EQ_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of BALANCE_EQ_PRESETS) {
      if (preset.eqKind === 'true-false') {
        const ev = evaluateBalanceEquation(
          preset.leftA,
          preset.leftOp,
          preset.leftB,
          preset.rightA,
          preset.rightOp,
          preset.rightB,
          { singleLeft: preset.singleLeft, singleRight: preset.singleRight }
        );
        expect(ev.steps).toHaveLength(3);
        expect(ev.narration).not.toMatch(/NaN|undefined/);
      } else {
        const miss = solveMissingBalanceNumber(
          preset.leftA,
          preset.leftOp,
          preset.leftB,
          preset.rightA,
          preset.rightOp,
          preset.rightB,
          preset.missingSide!,
          preset.missingSlot!,
          { singleLeft: preset.singleLeft, singleRight: preset.singleRight }
        );
        expect(miss.answer).toBeGreaterThanOrEqual(0);
        expect(miss.answer).toBeLessThanOrEqual(20);
        expect(miss.steps).toHaveLength(3);
      }
    }

    const eqTrue = evaluateBalanceEquation(7, '+', 0, 3, '+', 4, { singleLeft: true });
    expect(eqTrue.isTrue).toBe(true);
    expect(eqTrue.equationText).toBe('7 = 3 + 4');

    const eqFalse = evaluateBalanceEquation(6, '+', 2, 6, '+', 3);
    expect(eqFalse.isTrue).toBe(false);
    expect(eqFalse.leftVal).toBe(8);
    expect(eqFalse.rightVal).toBe(9);

    const missLeft = solveMissingBalanceNumber(0, '+', 4, 7, '+', 5, 'left', 'A');
    expect(missLeft.answer).toBe(8);
    expect(missLeft.questionEquationText).toBe('? + 4 = 7 + 5');

    const missSub = solveMissingBalanceNumber(12, '-', 0, 5, '+', 3, 'left', 'B');
    expect(missSub.answer).toBe(4);
    expect(missSub.equationText).toBe('12 − 4 = 5 + 3');

    expect(() => solveMissingBalanceNumber(9, '+', 0, 2, '+', 1, 'left', 'B')).toThrow();
    expect(() => evaluateBalanceEquation(-1, '+', 2, 1, '+', 0)).toThrow();
  });

  it('catches wrong-operation, equal-means-answer-trap, and off-by-one without spoiling', () => {
    const uaSol = solveStoryBond('unknown-addend', 13, 8, null); // answer 5
    expect(getStoryBondFeedback('5', uaSol).ok).toBe(true);
    const wrongOp = getStoryBondFeedback('21', uaSol);
    expect(wrongOp.kind).toBe('wrong-operation');
    expect(wrongOp.message).not.toContain(' 5');
    expect(getStoryBondFeedback('4', uaSol).kind).toBe('off-by-one');
    expect(getStoryBondFeedback('abc', uaSol).kind).toBe('invalid');

    const ptSol = solveStoryBond('put-together', null, 8, 3); // answer 11
    expect(getStoryBondFeedback('5', ptSol).kind).toBe('wrong-operation');

    const threeSol = solveStoryBond('three-addends', null, 7, 3, 4); // answer 14
    expect(getStoryBondFeedback('10', threeSol).kind).toBe('wrong');

    const tfTrue = evaluateBalanceEquation(5, '+', 3, 4, '+', 4);
    expect(getBalanceEqFeedback('true', tfTrue).ok).toBe(true);
    expect(getBalanceEqFeedback('false', tfTrue).ok).toBe(false);
    expect(getBalanceEqFeedback('maybe', tfTrue).kind).toBe('invalid');

    const missBal = solveMissingBalanceNumber(5, '+', 3, 0, '+', 2, 'right', 'A'); // 5 + 3 = ? + 2 => 6
    expect(getBalanceEqFeedback('6', missBal).ok).toBe(true);
    const eqTrap = getBalanceEqFeedback('8', missBal);
    expect(eqTrap.kind).toBe('equal-means-answer-trap');
    expect(eqTrap.message).not.toMatch(/\b6\b/);
    expect(getBalanceEqFeedback('10', missBal).kind).toBe('wrong-operation');
    expect(getBalanceEqFeedback('5', missBal).kind).toBe('off-by-one');
    expect(getBalanceEqFeedback('', missBal).kind).toBe('invalid');
  });

  it('formats singular and plural story words cleanly', () => {
    expect(formatG1StoryWord(1, 'sticker')).toBe('1 sticker');
    expect(formatG1StoryWord(4, 'sticker')).toBe('4 stickers');
  });

  it('generates Sprint problems within bounds and without consecutive duplicates', () => {
    const rng = makeSeededRng(303);
    let prevKey: string | undefined;
    for (let i = 0; i < 45; i++) {
      const p = generateG1Unit2SprintProblem('all', rng, prevKey);
      const key = getG1Unit2SprintKey(p);
      if (prevKey) {
        expect(key).not.toBe(prevKey);
      }
      prevKey = key;
      expect(p.prompt).not.toMatch(/NaN|undefined/);
      if (p.kind === 'number-bonds') {
        expect(getStoryBondFeedback(p.answer, p.solution).ok).toBe(true);
      } else if (p.evaluation) {
        expect(getBalanceEqFeedback(p.answer, p.evaluation).ok).toBe(true);
      } else if (p.missing) {
        expect(getBalanceEqFeedback(p.answer, p.missing).ok).toBe(true);
      }
    }

    expect(generateG1Unit2SprintProblem('number-bonds', makeSeededRng(5)).tab).toBe('number-bonds');
    expect(generateG1Unit2SprintProblem('equal-balance', makeSeededRng(5)).tab).toBe('equal-balance');
  });
});
