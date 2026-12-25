import { describe, expect, it } from 'vitest';
import {
  EQUAL_GROUPS_PRESETS,
  buildEqualGroupsDemoSteps,
  buildEqualGroupsProblem,
  flipProblem,
  generateEqualGroupsSprintProblem,
  getEqualGroupsFeedback,
} from './g3EqualGroups.ts';

describe('g3EqualGroups math engine', () => {
  it('builds exact products, repeatedAddition, skipCounts, and labels', () => {
    const p = buildEqualGroupsProblem(3, 4, 'apples');
    expect(p.groups).toBe(3);
    expect(p.size).toBe(4);
    expect(p.product).toBe(12);
    expect(p.repeatedAddition).toBe('4 + 4 + 4');
    expect(p.skipCounts).toEqual([4, 8, 12]);
    expect(p.commutativeLabel).toBe('3 × 4 = 4 × 3 = 12');
    expect(p.itemLabel).toBe('apples');
    expect(p.containerLabel).toBe('bags');
    expect(p.storyPrompt).toContain('3 bags');
    expect(p.storyPrompt).toContain('4 apples');
  });

  it('clamps factors into integers 2..10', () => {
    const low = buildEqualGroupsProblem(0, -5, 'cookies');
    expect(low.groups).toBe(2);
    expect(low.size).toBe(2);
    expect(low.product).toBe(4);

    const high = buildEqualGroupsProblem(15, 11.8, 'books');
    expect(high.groups).toBe(10);
    expect(high.size).toBe(10);
    expect(high.product).toBe(100);
    expect(high.skipCounts).toHaveLength(10);

    const decimal = buildEqualGroupsProblem(4.4, 5.6, 'markers');
    expect(decimal.groups).toBe(4);
    expect(decimal.size).toBe(6);
    expect(decimal.product).toBe(24);
  });

  it('flips factors while preserving product and theme labels', () => {
    const original = buildEqualGroupsProblem(3, 7, 'stickers');
    const flipped = flipProblem(original);
    expect(flipped.groups).toBe(7);
    expect(flipped.size).toBe(3);
    expect(flipped.product).toBe(original.product);
    expect(flipped.itemLabel).toBe('stickers');
    expect(flipped.containerLabel).toBe('sheets');
    expect(flipped.skipCounts).toEqual([3, 6, 9, 12, 15, 18, 21]);
  });

  it('provides curated presets 3×4, 4×6, 5×7, 6×8, 7×6', () => {
    expect(EQUAL_GROUPS_PRESETS.map((p) => `${p.groups}×${p.size}`)).toEqual([
      '3×4',
      '4×6',
      '5×7',
      '6×8',
      '7×6',
    ]);
  });

  it('builds 4 structured demo steps with commutative flip on the final step', () => {
    const p = buildEqualGroupsProblem(4, 6, 'markers');
    const steps = buildEqualGroupsDemoSteps(p);
    expect(steps).toHaveLength(4);
    expect(steps.map((s) => s.stepNumber)).toEqual([1, 2, 3, 4]);
    expect(steps[0].narration).toContain('4');
    expect(steps[1].narration).toContain('6');
    expect(steps[2].narration).toContain('6, 12, 18, 24');
    expect(steps[2].showProduct).toBe(true);
    expect(steps[2].showArrayFlip).toBe(false);
    expect(steps[3].showArrayFlip).toBe(true);
    expect(steps[3].showProduct).toBe(true);
    expect(steps[3].equationDisplay).toBe('4 × 6 = 6 × 4 = 24');

    const groupsSteps = buildEqualGroupsDemoSteps(p, 'groups');
    expect(groupsSteps[0].title).toBe('Count the equal groups');
    expect(groupsSteps[0].narration).toContain('4 equal boxes');
    expect(groupsSteps[1].title).toBe('Count inside each group');
    expect(groupsSteps[1].narration).toContain('first box');
    expect(groupsSteps[2].narration).toContain('4 boxes');
    expect(groupsSteps[3].narration).toContain('4 boxes of 6');
    for (const st of groupsSteps) {
      expect(st.narration).not.toMatch(/\brows?\b/i);
      expect(st.narration).not.toContain('(or rows)');
      expect(st.title).not.toMatch(/\bor\b/i);
    }

    const arraySteps = buildEqualGroupsDemoSteps(p, 'array');
    expect(arraySteps[0].title).toBe('Count the rows');
    expect(arraySteps[0].narration).toContain('4 equal rows');
    expect(arraySteps[1].title).toBe('Count tiles in each row');
    expect(arraySteps[1].narration).toContain('first row');
    expect(arraySteps[2].narration).toContain('4 rows');
    expect(arraySteps[3].narration).toContain('4 rows of 6');
    for (const st of arraySteps) {
      expect(st.narration).not.toContain('boxes');
      expect(st.narration).not.toContain('box');
      expect(st.narration).not.toContain('(or rows)');
      expect(st.title).not.toMatch(/\bor\b/i);
    }

    const bothSteps = buildEqualGroupsDemoSteps(p, 'both');
    expect(bothSteps[0].title).toBe('Count the equal groups and rows');
    expect(bothSteps[0].narration).toContain('4 equal boxes and 4 rows');
    expect(bothSteps[1].title).toBe('Count inside each group and row');
    for (const st of bothSteps) {
      expect(st.narration).not.toContain('(or rows)');
      expect(st.narration).not.toContain('or horizontal rows');
    }
  });

  it('diagnoses exact, addition-trap, off-by-one-group, invalid, and wrong answers', () => {
    expect(getEqualGroupsFeedback('12', 3, 4)).toMatchObject({ ok: true, kind: 'correct' });
    expect(getEqualGroupsFeedback(' 24 ', 4, 6)).toMatchObject({ ok: true, kind: 'correct' });

    const addTrap = getEqualGroupsFeedback('7', 3, 4);
    expect(addTrap.ok).toBe(false);
    expect(addTrap.kind).toBe('addition-trap');
    expect(addTrap.message.toLowerCase()).toContain('added instead of multiplying');

    // 2×2=4 should be graded correct, not addition-trap
    expect(getEqualGroupsFeedback('4', 2, 2)).toMatchObject({ ok: true, kind: 'correct' });

    const oneShort = getEqualGroupsFeedback('8', 3, 4);
    expect(oneShort.ok).toBe(false);
    expect(oneShort.kind).toBe('off-by-one-group');
    expect(oneShort.message.toLowerCase()).toContain('early');

    const oneOver = getEqualGroupsFeedback('16', 3, 4);
    expect(oneOver.ok).toBe(false);
    expect(oneOver.kind).toBe('off-by-one-group');
    expect(oneOver.message.toLowerCase()).toContain('extra');

    expect(getEqualGroupsFeedback('', 3, 4)).toMatchObject({ ok: false, kind: 'invalid' });
    expect(getEqualGroupsFeedback('abc', 3, 4)).toMatchObject({ ok: false, kind: 'invalid' });
    expect(getEqualGroupsFeedback('12.5', 3, 4)).toMatchObject({ ok: false, kind: 'invalid' });

    const wrong = getEqualGroupsFeedback('15', 3, 4);
    expect(wrong.ok).toBe(false);
    expect(wrong.kind).toBe('wrong');
    expect(wrong.message).toContain('skip-counting');
  });

  it('generates sprint problems strictly inside 2..9 bounds', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 0x100000000;
      return seed / 0x100000000;
    };

    const kindsSeen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const p = generateEqualGroupsSprintProblem(rng);
      expect(p.groups).toBeGreaterThanOrEqual(2);
      expect(p.groups).toBeLessThanOrEqual(9);
      expect(p.size).toBeGreaterThanOrEqual(2);
      expect(p.size).toBeLessThanOrEqual(9);
      expect(p.product).toBe(p.groups * p.size);
      kindsSeen.add(p.questionKind);
    }
    expect(kindsSeen.has('groups')).toBe(true);
    expect(kindsSeen.has('array')).toBe(true);
    expect(kindsSeen.has('story')).toBe(true);

    let prevKey: string | undefined;
    for (let i = 0; i < 12; i++) {
      const p = generateEqualGroupsSprintProblem(() => 0.5, prevKey);
      expect(p.key).not.toBe(prevKey);
      prevKey = p.key;
    }
  });

  it('supports asymmetric flip alignment on demo step 4 and invalid input guards', () => {
    const p = buildEqualGroupsProblem(3, 6, 'apples');
    const flipped = flipProblem(p);
    const steps = buildEqualGroupsDemoSteps(p);

    expect(flipped.groups).toBe(6);
    expect(flipped.size).toBe(3);
    expect(steps[0].showProduct).toBe(false);
    expect(steps[1].showProduct).toBe(false);
    expect(steps[3].showArrayFlip).toBe(true);
    expect(steps[3].showProduct).toBe(true);

    expect(getEqualGroupsFeedback('  ', 3, 6).kind).toBe('invalid');
    expect(getEqualGroupsFeedback('-4', 3, 6).kind).toBe('invalid');
  });
});
