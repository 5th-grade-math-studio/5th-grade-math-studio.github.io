import { describe, expect, it } from 'vitest';
import {
  ADDING_100_PRESETS,
  formatG1TenOneWord,
  generateG1Unit5SprintProblem,
  getAddingWithin100Feedback,
  getG1Unit5SprintKey,
  solveAddingWithin100,
  validateAddingWithin100,
} from './g1AddingWithin100.ts';

function makeSeededRng(seed = 105): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1AddingWithin100 math engine', () => {
  it('validates all four within-100 modes and boundary limits', () => {
    expect(validateAddingWithin100('add-multiple-10', 34, 20)).toEqual({ valid: true });
    expect(validateAddingWithin100('add-multiple-10', 34, 25).valid).toBe(false);
    expect(validateAddingWithin100('add-multiple-10', 34, 0).valid).toBe(false);
    expect(validateAddingWithin100('add-multiple-10', 85, 20).valid).toBe(false);
    expect(validateAddingWithin100('add-multiple-10', 80, 20)).toEqual({ valid: true });

    expect(validateAddingWithin100('sub-multiple-10', 80, 30)).toEqual({ valid: true });
    expect(validateAddingWithin100('sub-multiple-10', 50, 50)).toEqual({ valid: true });
    expect(validateAddingWithin100('sub-multiple-10', 30, 80).valid).toBe(false);
    expect(validateAddingWithin100('sub-multiple-10', 56, 10).valid).toBe(false);
    expect(validateAddingWithin100('sub-multiple-10', 100, 20).valid).toBe(false);

    expect(validateAddingWithin100('ten-more-less', 56, 10)).toEqual({ valid: true });
    expect(validateAddingWithin100('ten-more-less', 56, -10)).toEqual({ valid: true });
    expect(validateAddingWithin100('ten-more-less', 90, 10)).toEqual({ valid: true });
    expect(validateAddingWithin100('ten-more-less', 95, 10).valid).toBe(false);
    expect(validateAddingWithin100('ten-more-less', 5, -10).valid).toBe(false);
    expect(validateAddingWithin100('ten-more-less', 56, 20).valid).toBe(false);

    expect(validateAddingWithin100('add-within-100', 47, 36)).toEqual({ valid: true });
    expect(validateAddingWithin100('add-within-100', 46, 54)).toEqual({ valid: true });
    expect(validateAddingWithin100('add-within-100', 60, 45).valid).toBe(false);
    expect(validateAddingWithin100('add-within-100', 28.5, 5).valid).toBe(false);
  });

  it('solves all presets with 3 clear steps and exact bundling metadata', () => {
    for (const preset of ADDING_100_PRESETS) {
      const sol = solveAddingWithin100(preset.mode, preset.a, preset.b);
      expect(sol.steps).toHaveLength(3);
      expect(sol.steps[2].revealAnswer).toBe(true);
      expect(sol.steps[2].expectedInput).toBe(sol.answer);
      for (const step of sol.steps) {
        expect(step.narration).not.toContain('undefined');
        expect(step.narration).not.toContain('NaN');
      }
    }

    const makeTen = solveAddingWithin100('add-within-100', 28, 5);
    expect(makeTen.answer).toBe(33);
    expect(makeTen.makesNewTen).toBe(true);
    expect(makeTen.combinedOnesBeforeRegroup).toBe(13);
    expect(makeTen.finalTens).toBe(3);
    expect(makeTen.finalOnes).toBe(3);

    const make100 = solveAddingWithin100('add-within-100', 46, 54);
    expect(make100.answer).toBe(100);
    expect(make100.finalHundreds).toBe(1);
    expect(make100.finalTens).toBe(0);
    expect(make100.finalOnes).toBe(0);

    const tenLess = solveAddingWithin100('ten-more-less', 56, -10);
    expect(tenLess.answer).toBe(46);
    expect(tenLess.isSubtraction).toBe(true);
    expect(tenLess.equationText).toBe('56 − 10 = 46');

    const subTens = solveAddingWithin100('sub-multiple-10', 80, 30);
    expect(subTens.answer).toBe(50);
    expect(subTens.finalTens).toBe(5);
    expect(subTens.finalOnes).toBe(0);
  });

  it('diagnoses forgot-carry, added-ones-to-tens, wrong-operation, off-by-one, and invalid inputs without leaking answers', () => {
    const newTenSol = solveAddingWithin100('add-within-100', 28, 5); // 33
    expect(getAddingWithin100Feedback('33', newTenSol).ok).toBe(true);
    expect(getAddingWithin100Feedback('', newTenSol).kind).toBe('invalid');
    expect(getAddingWithin100Feedback('abc', newTenSol).kind).toBe('invalid');

    const forgotCarry = getAddingWithin100Feedback('23', newTenSol);
    expect(forgotCarry.kind).toBe('forgot-carry');
    expect(forgotCarry.message).not.toContain('33');

    const onesToTens = getAddingWithin100Feedback('78', newTenSol);
    expect(onesToTens.kind).toBe('added-ones-to-tens');
    expect(onesToTens.message).not.toContain('33');

    const wrongOpAdd = getAddingWithin100Feedback('23', solveAddingWithin100('add-within-100', 42, 15)); // |42-15|=27
    expect(wrongOpAdd.kind).toBe('wrong');
    const wrongOpAddExact = getAddingWithin100Feedback('27', solveAddingWithin100('add-within-100', 42, 15));
    expect(wrongOpAddExact.kind).toBe('wrong-operation');

    const offByOne = getAddingWithin100Feedback('34', newTenSol);
    expect(offByOne.kind).toBe('off-by-one');

    const addMultSol = solveAddingWithin100('add-multiple-10', 34, 20); // 54
    expect(getAddingWithin100Feedback('36', addMultSol).kind).toBe('added-ones-to-tens');

    const subMultSol = solveAddingWithin100('sub-multiple-10', 80, 30); // 50
    expect(getAddingWithin100Feedback('50', subMultSol).ok).toBe(true);
    expect(getAddingWithin100Feedback('110', subMultSol).kind).toBe('wrong-operation');
    expect(getAddingWithin100Feedback('77', subMultSol).kind).toBe('added-ones-to-tens');
    expect(getAddingWithin100Feedback('49', subMultSol).kind).toBe('off-by-one');
  });

  it('formats singular and plural tens/ones accurately', () => {
    expect(formatG1TenOneWord(1, 'ten')).toBe('1 ten');
    expect(formatG1TenOneWord(4, 'ten')).toBe('4 tens');
    expect(formatG1TenOneWord(1, 'one')).toBe('1 one');
    expect(formatG1TenOneWord(0, 'one')).toBe('0 ones');
  });

  it('generates deterministic Sprint problems across tabs without consecutive duplicates', () => {
    const rng = makeSeededRng(202605);
    let prevKey: string | undefined;
    const seenKinds = new Set<string>();

    for (let i = 0; i < 60; i++) {
      const p = generateG1Unit5SprintProblem('all', rng, prevKey);
      const key = getG1Unit5SprintKey(p);
      if (prevKey) expect(key).not.toBe(prevKey);
      prevKey = key;
      seenKinds.add(p.kind);
      expect(p.solution.answer).toBeGreaterThanOrEqual(0);
      expect(p.solution.answer).toBeLessThanOrEqual(100);
      expect(getAddingWithin100Feedback(p.answer, p.solution).ok).toBe(true);
    }

    expect(seenKinds.size).toBeGreaterThanOrEqual(3);

    for (const tab of ['add-tens', 'make-new-ten'] as const) {
      const p = generateG1Unit5SprintProblem(tab, rng);
      expect(p.tab).toBe(tab);
    }
  });
});
