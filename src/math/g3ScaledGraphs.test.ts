import { describe, expect, it } from 'vitest';
import {
  buildGraphDemoSteps,
  buildGraphQuestion,
  cloneDataset,
  generateScaledGraphSprintItem,
  getCategoryValue,
  getScaledGraphFeedback,
  SCALED_GRAPH_DATASETS,
  validateCustomGraphDemo,
  type GraphScale,
} from './g3ScaledGraphs.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('g3ScaledGraphs engine', () => {
  it('computes exact category values for scales 2, 5, and 10', () => {
    const scales: GraphScale[] = [2, 5, 10];
    for (const scale of scales) {
      expect(getCategoryValue({ id: 'a', label: 'A', iconCount: 1, role: 'slate' }, scale)).toBe(scale);
      expect(getCategoryValue({ id: 'b', label: 'B', iconCount: 6, role: 'amber' }, scale)).toBe(6 * scale);
      expect(getCategoryValue({ id: 'c', label: 'C', iconCount: 8, role: 'emerald' }, scale)).toBe(8 * scale);
    }
  });

  it('builds read, compare (always non-negative), and total questions', () => {
    const fruit = cloneDataset(SCALED_GRAPH_DATASETS[0], 5); // Apples 6, Bananas 4, Grapes 7, Oranges 3

    const readQ = buildGraphQuestion(fruit, 'read', 2);
    expect(readQ.answer).toBe(35);
    expect(readQ.iconCountAnswer).toBe(7);
    expect(readQ.targetIds).toEqual(['grapes']);

    // Smaller first, larger second -> still subtracts smaller from larger
    const cmpQ = buildGraphQuestion(fruit, 'compare', 3, 2); // Oranges 3 vs Grapes 7
    expect(cmpQ.answer).toBe(20);
    expect(cmpQ.answer).toBeGreaterThanOrEqual(0);
    expect(cmpQ.iconCountAnswer).toBe(4);
    expect(cmpQ.wrongOpAdd).toBe(50);
    expect(cmpQ.prompt).toContain('Grapes');
    expect(cmpQ.prompt).toContain('Oranges');

    const twoTotalQ = buildGraphQuestion(fruit, 'total', 0, 1); // Apples 6 + Bananas 4 = 10 symbols -> 50
    expect(twoTotalQ.answer).toBe(50);
    expect(twoTotalQ.iconCountAnswer).toBe(10);
    expect(twoTotalQ.wrongOpSub).toBe(10);

    const allTotalQ = buildGraphQuestion(fruit, 'total', 0); // 6+4+7+3 = 20 symbols -> 100
    expect(allTotalQ.answer).toBe(100);
    expect(allTotalQ.iconCountAnswer).toBe(20);
    expect(allTotalQ.targetIds).toHaveLength(4);
  });

  it('returns diagnostic feedback for correct, unscaled-count, wrong-op-add, wrong-op-sub, invalid, and wrong', () => {
    const pets = cloneDataset(SCALED_GRAPH_DATASETS[1], 2); // Dogs 7, Cats 5, Fish 4, Birds 2
    const readQ = buildGraphQuestion(pets, 'read', 0); // 14 (iconCount 7)
    expect(getScaledGraphFeedback('14', readQ, 2)).toMatchObject({ ok: true, kind: 'correct' });
    expect(getScaledGraphFeedback('7', readQ, 2)).toMatchObject({ ok: false, kind: 'unscaled-count' });
    expect(getScaledGraphFeedback('', readQ, 2)).toMatchObject({ ok: false, kind: 'invalid' });
    expect(getScaledGraphFeedback('abc', readQ, 2)).toMatchObject({ ok: false, kind: 'invalid' });
    const wrongRead = getScaledGraphFeedback('20', readQ, 2);
    expect(wrongRead).toMatchObject({ ok: false, kind: 'wrong' });
    expect(wrongRead.message).not.toMatch(/try again/i);
    expect(wrongRead.message).toContain('×2');

    const cmpQ = buildGraphQuestion(pets, 'compare', 0, 3); // Dogs 14 - Birds 4 = 10 (add = 18, icons = 5)
    expect(getScaledGraphFeedback('10', cmpQ, 2)).toMatchObject({ ok: true, kind: 'correct' });
    expect(getScaledGraphFeedback('5', cmpQ, 2)).toMatchObject({ ok: false, kind: 'unscaled-count' });
    expect(getScaledGraphFeedback('18', cmpQ, 2)).toMatchObject({ ok: false, kind: 'wrong-op-add' });
    const wrongCmp = getScaledGraphFeedback('99', cmpQ, 2);
    expect(wrongCmp.message).not.toMatch(/try again/i);
    expect(wrongCmp.message).toContain('×2');
    expect(wrongCmp.message).toMatch(/subtract/i);

    const totalQ = buildGraphQuestion(pets, 'total', 0, 1); // Dogs 14 + Cats 10 = 24 (sub = 4, icons = 12)
    expect(getScaledGraphFeedback('24', totalQ, 2)).toMatchObject({ ok: true, kind: 'correct' });
    expect(getScaledGraphFeedback('12', totalQ, 2)).toMatchObject({ ok: false, kind: 'unscaled-count' });
    expect(getScaledGraphFeedback('4', totalQ, 2)).toMatchObject({ ok: false, kind: 'wrong-op-sub' });
    const wrongTotal = getScaledGraphFeedback('99', totalQ, 2);
    expect(wrongTotal.message).not.toMatch(/try again/i);
    expect(wrongTotal.message).toContain('×2');
    expect(wrongTotal.message).toMatch(/add/i);
  });

  it('builds 4 crisp demo steps with the final step revealing the answer', () => {
    const trips = cloneDataset(SCALED_GRAPH_DATASETS[3], 10);
    const q = buildGraphQuestion(trips, 'compare', 3, 2); // Park 70 vs Farm 30 = 40
    const steps = buildGraphDemoSteps(trips, q);

    expect(steps).toHaveLength(4);
    expect(steps[0].focusKey).toBe(true);
    expect(steps[0].showAnswer).toBe(false);
    expect(steps[1].focusIds).toEqual(q.targetIds);
    expect(steps[2].showMultiply).toBe(true);
    expect(steps[2].showAnswer).toBe(false);
    expect(steps[3].showAnswer).toBe(true);
    expect(steps[3].formulaText).toContain('40');
  });

  it('generates valid, consistent sprint items across many iterations', () => {
    const rng = makeSeededRng(42);
    for (let i = 0; i < 40; i++) {
      const item = generateScaledGraphSprintItem(rng);
      expect([2, 5, 10]).toContain(item.dataset.scale);
      expect(['picture', 'bar']).toContain(item.graphType);
      expect(['read', 'compare', 'total']).toContain(item.question.kind);
      expect(item.question.answer).toBeGreaterThanOrEqual(0);
      expect(item.question.answer).toBe(item.question.iconCountAnswer * item.dataset.scale);

      for (const cat of item.dataset.categories) {
        expect(cat.iconCount).toBeGreaterThanOrEqual(1);
        expect(cat.iconCount).toBeLessThanOrEqual(8);
        expect(Number.isInteger(cat.iconCount)).toBe(true);
      }

      const check = getScaledGraphFeedback(
        String(item.question.answer),
        item.question,
        item.dataset.scale
      );
      expect(check.ok).toBe(true);
    }

    let prevKey: string | undefined;
    for (let i = 0; i < 12; i++) {
      const item = generateScaledGraphSprintItem(() => 0.5, prevKey);
      expect(item.key).not.toBe(prevKey);
      prevKey = item.key;
    }
  });

  it('uses natural pets compare phrasing and pluralizes symbol/step by graphType', () => {
    const pets = cloneDataset(SCALED_GRAPH_DATASETS[1], 2); // Dogs 7, Birds 2
    const cmpPets = buildGraphQuestion(pets, 'compare', 0, 3);
    expect(cmpPets.prompt).toBe('How many more pets are Dogs than Birds?');
    expect(cmpPets.prompt).not.toContain('pets chose');

    // Singular 1 symbol vs 1 step
    const oneItemDataset = {
      ...pets,
      categories: [
        { id: 'dogs', label: 'Dogs', iconCount: 1, role: 'amber' as const },
        { id: 'cats', label: 'Cats', iconCount: 2, role: 'emerald' as const },
      ],
    };
    const readOne = buildGraphQuestion(oneItemDataset, 'read', 0);
    const picSteps = buildGraphDemoSteps(oneItemDataset, readOne, 'picture');
    expect(picSteps[1].formulaText).toBe('Dogs = 1 symbol');
    expect(picSteps[1].narration).toContain('1 symbol');

    const barSteps = buildGraphDemoSteps(oneItemDataset, readOne, 'bar');
    expect(barSteps[0].formulaText).toContain('1 grid step');
    expect(barSteps[1].formulaText).toBe('Dogs = 1 step');
    expect(barSteps[1].narration).toContain('1 step');
    expect(barSteps[2].narration).toContain('Each step represents');

    const cmpBarSteps = buildGraphDemoSteps(pets, cmpPets, 'bar');
    expect(cmpBarSteps[1].formulaText).toBe('7 − 2 = 5 more steps');
  });

  it('validateCustomGraphDemo accepts valid inputs and rejects decimals, non-digits, out-of-range counts, invalid options, and identical compare categories', () => {
    const readValid = validateCustomGraphDemo({
      rawCounts: [' 1 ', '4', '8', '5'],
      scale: 5,
      graphType: 'picture',
      kind: 'read',
      catAIdx: 2,
      catBIdx: 1,
      categoryLabels: ['Apples', 'Bananas', 'Grapes', 'Oranges'],
    });
    expect(readValid).toEqual({
      valid: true,
      counts: [1, 4, 8, 5],
      scale: 5,
      graphType: 'picture',
      kind: 'read',
      catAIdx: 2,
      catBIdx: undefined,
    });

    const compareValid = validateCustomGraphDemo({
      rawCounts: ['2', '6', '3', '7'],
      scale: 10,
      graphType: 'bar',
      kind: 'compare',
      catAIdx: 0,
      catBIdx: 3,
    });
    expect(compareValid).toEqual({
      valid: true,
      counts: [2, 6, 3, 7],
      scale: 10,
      graphType: 'bar',
      kind: 'compare',
      catAIdx: 0,
      catBIdx: 3,
    });

    const totalValid = validateCustomGraphDemo({
      rawCounts: ['3', '3', '4', '5'],
      scale: 2,
      graphType: 'picture',
      kind: 'total',
      catAIdx: 0,
    });
    expect(totalValid).toEqual({
      valid: true,
      counts: [3, 3, 4, 5],
      scale: 2,
      graphType: 'picture',
      kind: 'total',
      catAIdx: 0,
      catBIdx: undefined,
    });

    const invalidCountCases: Array<{ rawCounts: string[]; label?: string; expectedMatch: RegExp }> = [
      { rawCounts: ['1', '2', '3'], expectedMatch: /4 categories/i },
      { rawCounts: ['2.5', '4', '3', '5'], label: 'Apples', expectedMatch: /Apples.*whole number from 1 to 8/i },
      { rawCounts: ['4', '3abc', '2', '5'], label: 'Bananas', expectedMatch: /Bananas.*whole number from 1 to 8/i },
      { rawCounts: ['4', '2', '-3', '5'], label: 'Grapes', expectedMatch: /Grapes.*whole number from 1 to 8/i },
      { rawCounts: ['4', '2', '5', '+1'], expectedMatch: /Category 4.*whole number from 1 to 8/i },
      { rawCounts: ['', '2', '5', '3'], label: 'Apples', expectedMatch: /Apples.*whole number from 1 to 8/i },
      { rawCounts: ['0', '2', '5', '3'], label: 'Apples', expectedMatch: /Apples.*between 1 and 8/i },
      { rawCounts: ['4', '9', '5', '3'], label: 'Bananas', expectedMatch: /Bananas.*between 1 and 8/i },
    ];

    for (const c of invalidCountCases) {
      const res = validateCustomGraphDemo({
        rawCounts: c.rawCounts,
        scale: 5,
        graphType: 'picture',
        kind: 'read',
        catAIdx: 0,
        categoryLabels: c.label ? ['Apples', 'Bananas', 'Grapes', 'Oranges'] : undefined,
      });
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.error).toMatch(c.expectedMatch);
      }
    }

    const badScale = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 3,
      graphType: 'picture',
      kind: 'read',
      catAIdx: 0,
    });
    expect(badScale).toMatchObject({ valid: false });
    if (!badScale.valid) expect(badScale.error).toMatch(/2, 5, or 10/i);

    const badType = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 5,
      graphType: 'line',
      kind: 'read',
      catAIdx: 0,
    });
    expect(badType).toMatchObject({ valid: false });
    if (!badType.valid) expect(badType.error).toMatch(/picture graph or a bar graph/i);

    const badKind = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 5,
      graphType: 'bar',
      kind: 'median',
      catAIdx: 0,
    });
    expect(badKind).toMatchObject({ valid: false });
    if (!badKind.valid) expect(badKind.error).toMatch(/Read, Compare, or Total/i);

    const badCatA = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 5,
      graphType: 'bar',
      kind: 'read',
      catAIdx: 4,
    });
    expect(badCatA).toMatchObject({ valid: false });
    if (!badCatA.valid) expect(badCatA.error).toMatch(/target category/i);

    const compareMissingB = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 5,
      graphType: 'bar',
      kind: 'compare',
      catAIdx: 1,
    });
    expect(compareMissingB).toMatchObject({ valid: false });
    if (!compareMissingB.valid) expect(compareMissingB.error).toMatch(/two categories to compare/i);

    const compareSame = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 5,
      graphType: 'bar',
      kind: 'compare',
      catAIdx: 2,
      catBIdx: 2,
    });
    expect(compareSame).toMatchObject({ valid: false });
    if (!compareSame.valid) expect(compareSame.error).toMatch(/two different categories/i);

    const totalBadB = validateCustomGraphDemo({
      rawCounts: ['2', '4', '6', '3'],
      scale: 5,
      graphType: 'bar',
      kind: 'total',
      catAIdx: 0,
      catBIdx: -1,
    });
    expect(totalBadB).toMatchObject({ valid: false });
    if (!totalBadB.valid) expect(totalBadB.error).toMatch(/second category/i);
  });
});
