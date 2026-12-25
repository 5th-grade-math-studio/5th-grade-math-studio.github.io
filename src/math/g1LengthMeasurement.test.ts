import { describe, expect, it } from 'vitest';
import {
  ORDER_THREE_PRESETS,
  UNIT_CUBES_PRESETS,
  buildOrderThreeDemoSteps,
  buildUnitCubesDemoSteps,
  formatCubesWord,
  generateG1Unit6SprintProblem,
  getCubeMeasureFeedback,
  getG1Unit6SprintKey,
  getLengthOrderFeedback,
  sortLengths,
  validateCubeMeasurement,
  validateThreeLengths,
} from './g1LengthMeasurement.ts';

function makeSeededRng(seed = 106): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1LengthMeasurement math engine', () => {
  it('formats singular and plural cube counts accurately', () => {
    expect(formatCubesWord(1)).toBe('1 cube');
    expect(formatCubesWord(0)).toBe('0 cubes');
    expect(formatCubesWord(7)).toBe('7 cubes');
  });

  it('validates 3-object length sets and cube measurement alignment', () => {
    for (const preset of ORDER_THREE_PRESETS) {
      expect(validateThreeLengths(preset.items)).toEqual({ valid: true });
    }

    expect(
      validateThreeLengths([
        { id: 'a', label: 'A', lengthCubes: 4 },
        { id: 'b', label: 'B', lengthCubes: 4 },
        { id: 'c', label: 'C', lengthCubes: 8 },
      ]).valid
    ).toBe(false);

    expect(
      validateThreeLengths([
        { id: 'a', label: 'A', lengthCubes: 0 },
        { id: 'b', label: 'B', lengthCubes: 4 },
        { id: 'c', label: 'C', lengthCubes: 8 },
      ]).valid
    ).toBe(false);

    expect(
      validateThreeLengths([
        { id: 'a', label: 'A', lengthCubes: 2 },
        { id: 'b', label: 'B', lengthCubes: 5 },
      ]).valid
    ).toBe(false);

    expect(validateCubeMeasurement(5, 5, 'aligned')).toEqual({ valid: true });
    expect(validateCubeMeasurement(5, 4, 'aligned').valid).toBe(false);
    expect(validateCubeMeasurement(5, 5, 'gap').valid).toBe(false);
    expect(validateCubeMeasurement(5, 5, 'overlap').valid).toBe(false);
    expect(validateCubeMeasurement(0, 0, 'aligned').valid).toBe(false);
  });

  it('sorts lengths in both directions and builds indirect comparison and demo steps', () => {
    const preset = ORDER_THREE_PRESETS[0]; // pencil 9, crayon 4, marker 6
    const asc = sortLengths(preset.items, 'shortest-to-longest');
    expect(asc.expectedIds).toEqual(['crayon', 'marker', 'pencil']);
    expect(asc.shortest.id).toBe('crayon');
    expect(asc.middle.id).toBe('marker');
    expect(asc.longest.id).toBe('pencil');
    expect(asc.indirectComparison).toContain('shorter than');
    expect(asc.steps).toHaveLength(3);
    expect(asc.steps[2].revealOrder).toBe(true);

    const desc = sortLengths(preset.items, 'longest-to-shortest');
    expect(desc.expectedIds).toEqual(['pencil', 'marker', 'crayon']);
    expect(desc.indirectComparison).toContain('longer than');

    const orderSteps = buildOrderThreeDemoSteps(preset.items, 'shortest-to-longest');
    expect(orderSteps).toHaveLength(3);
    expect(orderSteps[0].revealOrder).toBe(false);
    expect(orderSteps[2].revealOrder).toBe(true);

    for (const uPreset of UNIT_CUBES_PRESETS) {
      const steps = buildUnitCubesDemoSteps(uPreset.objectLabel, uPreset.lengthCubes, 'aligned');
      expect(steps).toHaveLength(3);
      expect(steps[2].revealMeasurement).toBe(true);
      expect(steps[2].narration).toContain(formatCubesWord(uPreset.lengthCubes));
    }

    expect(buildUnitCubesDemoSteps('Crayon', 5, 'gap')[1].narration).toContain('Gaps');
    expect(buildUnitCubesDemoSteps('Crayon', 5, 'overlap')[1].narration).toContain('Overlapping');
  });

  it('diagnoses reversed-order, gap-or-overlap-trap, off-by-one, and invalid inputs without leaking answers', () => {
    const expected = ['crayon', 'marker', 'pencil'];
    expect(getLengthOrderFeedback(['crayon', 'marker', 'pencil'], expected).ok).toBe(true);

    const reversed = getLengthOrderFeedback(['pencil', 'marker', 'crayon'], expected);
    expect(reversed.ok).toBe(false);
    expect(reversed.kind).toBe('reversed-order');

    const scrambled = getLengthOrderFeedback(['marker', 'crayon', 'pencil'], expected);
    expect(scrambled.ok).toBe(false);
    expect(scrambled.kind).toBe('wrong');

    const incomplete = getLengthOrderFeedback(['crayon', 'crayon', 'pencil'], expected);
    expect(incomplete.kind).toBe('invalid');

    expect(getCubeMeasureFeedback('5', 5, 'aligned').ok).toBe(true);
    expect(getCubeMeasureFeedback('', 5, 'aligned').kind).toBe('invalid');
    expect(getCubeMeasureFeedback('4', 5, 'aligned').kind).toBe('off-by-one');
    expect(getCubeMeasureFeedback('9', 5, 'aligned').kind).toBe('wrong');

    const gapTrap = getCubeMeasureFeedback('4', 5, 'gap');
    expect(gapTrap.kind).toBe('gap-or-overlap-trap');
    expect(gapTrap.message).not.toContain('5');

    const overlapTrap = getCubeMeasureFeedback('7', 5, 'overlap');
    expect(overlapTrap.kind).toBe('gap-or-overlap-trap');
    expect(overlapTrap.message).not.toContain('5');
  });

  it('generates deterministic Sprint problems across both tabs without consecutive duplicates', () => {
    const rng = makeSeededRng(202606);
    let prevKey: string | undefined;
    const seenTabs = new Set<string>();

    for (let i = 0; i < 50; i++) {
      const p = generateG1Unit6SprintProblem('all', rng, prevKey);
      const key = getG1Unit6SprintKey(p);
      if (prevKey) expect(key).not.toBe(prevKey);
      prevKey = key;
      seenTabs.add(p.tab);
      if (p.kind === 'order-three') {
        expect(validateThreeLengths(p.items).valid).toBe(true);
        expect(getLengthOrderFeedback([...p.expectedIds], [...p.expectedIds]).ok).toBe(true);
      } else {
        expect(p.lengthCubes).toBeGreaterThanOrEqual(3);
        expect(p.lengthCubes).toBeLessThanOrEqual(14);
        expect(getCubeMeasureFeedback(p.answer, p.lengthCubes, 'aligned').ok).toBe(true);
      }
    }

    expect(seenTabs.size).toBe(2);
    expect(generateG1Unit6SprintProblem('order-three', rng).tab).toBe('order-three');
    expect(generateG1Unit6SprintProblem('unit-cubes', rng).tab).toBe('unit-cubes');
  });
});
