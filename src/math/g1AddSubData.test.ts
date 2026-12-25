import { describe, expect, it } from 'vitest';
import {
  G1_DATA_DATASETS,
  WITHIN_10_PRESETS,
  buildG1DataQuestion,
  formatG1ItemWord,
  generateG1Unit1SprintProblem,
  getG1DataFeedback,
  getG1Unit1SprintKey,
  getWithin10Feedback,
  solveWithin10,
  validateWithin10,
} from './g1AddSubData.ts';

function makeSeededRng(seed = 101): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1AddSubData math engine', () => {
  it('validates within-10 bounds and rejects invalid inputs', () => {
    expect(validateWithin10('add', 0, 10)).toEqual({ valid: true });
    expect(validateWithin10('add', 6, 4)).toEqual({ valid: true });
    expect(validateWithin10('sub', 10, 10)).toEqual({ valid: true });
    expect(validateWithin10('add', 6, 5).valid).toBe(false);
    expect(validateWithin10('sub', 4, 7).valid).toBe(false);
    expect(validateWithin10('add', -1, 4).valid).toBe(false);
    expect(validateWithin10('add', 11, 0).valid).toBe(false);
    expect(validateWithin10('add', 2.5, 3).valid).toBe(false);
    expect(() => solveWithin10('add', 7, 5)).toThrow();
  });

  it('solves all presets with plain-language steps and non-spoiling tips', () => {
    expect(WITHIN_10_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of WITHIN_10_PRESETS) {
      const sol = solveWithin10(preset.op, preset.a, preset.b);
      expect(sol.answer).toBeGreaterThanOrEqual(0);
      expect(sol.answer).toBeLessThanOrEqual(10);
      expect(sol.steps).toHaveLength(3);
      expect(sol.steps[0].revealAnswer).toBe(false);
      expect(sol.steps[2].revealAnswer).toBe(true);
      for (const step of sol.steps) {
        expect(step.narration).not.toMatch(/NaN|undefined/);
        expect(step.promptTitle).not.toMatch(/NaN|undefined/);
        expect(step.promptTip).not.toMatch(/NaN|undefined/);
        expect(step.promptTip).not.toMatch(new RegExp(`=\\s*${sol.answer}\\b`));
      }
    }

    const partners10 = solveWithin10('add', 6, 4);
    expect(partners10.answer).toBe(10);
    expect(partners10.strategyLabel).toBe('Partners of 10');

    const doubles = solveWithin10('add', 4, 4);
    expect(doubles.answer).toBe(8);
    expect(doubles.strategyLabel).toBe('Doubles');

    const fiveAndMore = solveWithin10('add', 5, 3);
    expect(fiveAndMore.answer).toBe(8);
    expect(fiveAndMore.strategyLabel).toBe('5 and Some More');

    const subFrom10 = solveWithin10('sub', 10, 3);
    expect(subFrom10.answer).toBe(7);
    expect(subFrom10.tenFrameA).toBe(7);
    expect(subFrom10.tenFrameB).toBe(3);
    expect(subFrom10.strategyLabel).toBe('Take From 10');
  });

  it('diagnoses within-10 misconceptions without leaking answers', () => {
    const addSol = solveWithin10('add', 7, 2); // 9
    expect(getWithin10Feedback('9', addSol).ok).toBe(true);
    expect(getWithin10Feedback('', addSol).kind).toBe('invalid');
    expect(getWithin10Feedback('abc', addSol).kind).toBe('invalid');

    const wrongOpAdd = getWithin10Feedback('5', addSol);
    expect(wrongOpAdd.kind).toBe('wrong-operation');
    expect(wrongOpAdd.message).not.toContain('9');

    const offByOneAdd = getWithin10Feedback('8', addSol);
    expect(offByOneAdd.kind).toBe('off-by-one');
    expect(offByOneAdd.message).not.toContain('9');

    expect(getWithin10Feedback('2', addSol).kind).toBe('wrong');

    const subSol = solveWithin10('sub', 8, 2); // 6
    expect(getWithin10Feedback('6', subSol).ok).toBe(true);
    const wrongOpSub = getWithin10Feedback('10', subSol);
    expect(wrongOpSub.kind).toBe('wrong-operation');
    expect(wrongOpSub.message).not.toContain('6');
    expect(getWithin10Feedback('5', subSol).kind).toBe('off-by-one');
    expect(getWithin10Feedback('1', subSol).kind).toBe('wrong');
  });

  it('builds 3-category data questions and catches all diagnostic traps', () => {
    expect(G1_DATA_DATASETS.length).toBeGreaterThanOrEqual(3);
    const ds = G1_DATA_DATASETS[0]; // Pizza 7, Tacos 4, Pasta 2

    const totalTwo = buildG1DataQuestion(ds, 'total-two', 0, 1);
    expect(totalTwo.answer).toBe(11);
    expect(totalTwo.steps).toHaveLength(2);
    expect(getG1DataFeedback('11', totalTwo).ok).toBe(true);
    expect(getG1DataFeedback('3', totalTwo).kind).toBe('wrong-operation');

    const totalAll = buildG1DataQuestion(ds, 'total-all');
    expect(totalAll.answer).toBe(13);
    expect(getG1DataFeedback('11', totalAll).kind).toBe('wrong-category');

    const moreQ = buildG1DataQuestion(ds, 'how-many-more', 0, 1);
    expect(moreQ.answer).toBe(3);
    expect(getG1DataFeedback('11', moreQ).kind).toBe('wrong-operation');
    expect(getG1DataFeedback('7', moreQ).kind).toBe('wrong-category');
    expect(getG1DataFeedback('2', moreQ).kind).toBe('off-by-one');

    const fewerQ = buildG1DataQuestion(ds, 'how-many-fewer', 1, 2);
    expect(fewerQ.answer).toBe(2);
    expect(getG1DataFeedback('6', fewerQ).kind).toBe('wrong-operation');

    const mostQ = buildG1DataQuestion(ds, 'most');
    expect(mostQ.answer).toBe(7);
    expect(getG1DataFeedback('4', mostQ).kind).toBe('wrong-category');

    const fewestQ = buildG1DataQuestion(ds, 'fewest');
    expect(fewestQ.answer).toBe(2);
    expect(getG1DataFeedback('7', fewestQ).kind).toBe('wrong-category');
    expect(getG1DataFeedback('bad', fewestQ).kind).toBe('invalid');
    expect(getG1DataFeedback('9', fewestQ).kind).toBe('wrong');
  });

  it('formats singular and plural words accurately', () => {
    expect(formatG1ItemWord(1, 'counter')).toBe('1 counter');
    expect(formatG1ItemWord(0, 'counter')).toBe('0 counters');
    expect(formatG1ItemWord(5, 'counter')).toBe('5 counters');
    expect(formatG1ItemWord(1, 'child', 'children')).toBe('1 child');
    expect(formatG1ItemWord(3, 'child', 'children')).toBe('3 children');
  });

  it('generates Sprint problems within bounds and without consecutive duplicates', () => {
    const rng = makeSeededRng(2026);
    let prevKey: string | undefined;
    for (let i = 0; i < 45; i++) {
      const p = generateG1Unit1SprintProblem('all', rng, prevKey);
      const key = getG1Unit1SprintKey(p);
      if (prevKey) {
        expect(key).not.toBe(prevKey);
      }
      prevKey = key;
      expect(p.prompt).not.toMatch(/NaN|undefined/);
      if (p.kind === 'within-10') {
        expect(p.solution.answer).toBeGreaterThanOrEqual(0);
        expect(p.solution.answer).toBeLessThanOrEqual(10);
        expect(getWithin10Feedback(p.answer, p.solution).ok).toBe(true);
      } else {
        expect(getG1DataFeedback(p.answer, p.question).ok).toBe(true);
      }
    }

    expect(generateG1Unit1SprintProblem('within-10', makeSeededRng(9)).tab).toBe('within-10');
    expect(generateG1Unit1SprintProblem('data-charts', makeSeededRng(9)).tab).toBe('data-charts');
  });
});
