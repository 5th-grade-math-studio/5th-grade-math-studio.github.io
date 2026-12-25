import { describe, expect, it } from 'vitest';
import {
  GK_MEASURE_COMPARE_PRESETS,
  GK_SOLID_SHAPES,
  buildGkCompareSteps,
  buildGkSolidShapeSteps,
  formatGkFlatFaceWord,
  formatGkUnitWord,
  generateGkUnit7SprintProblem,
  getGkChoiceFeedback,
  getGkSolidFaceCountFeedback,
  getGkSolidShapeSpec,
  getGkSortCountFeedback,
  getGkUnit7SprintKey,
  validateGkMeasureValues,
} from './gkSolidShapesMeasure.ts';

describe('gkSolidShapesMeasure math engine', () => {
  it('validates measurement bounds and pluralization helpers', () => {
    expect(validateGkMeasureValues(4, 7).valid).toBe(true);
    expect(validateGkMeasureValues(0, 7).valid).toBe(false);
    expect(validateGkMeasureValues(4, 11).valid).toBe(false);

    expect(formatGkFlatFaceWord(0)).toBe('0 flat faces');
    expect(formatGkFlatFaceWord(1)).toBe('1 flat face');
    expect(formatGkFlatFaceWord(6)).toBe('6 flat faces');
    expect(formatGkUnitWord(1, 'cubes')).toBe('1 cube');
    expect(formatGkUnitWord(5, 'cubes')).toBe('5 cubes');
  });

  it('provides accurate 3D shape attributes and step explanations', () => {
    const cube = getGkSolidShapeSpec('cube');
    expect(cube.flatFaces).toBe(6);
    expect(cube.rolls).toBe(false);
    expect(cube.stacks).toBe(true);

    const sphere = getGkSolidShapeSpec('sphere');
    expect(sphere.flatFaces).toBe(0);
    expect(sphere.rolls).toBe(true);

    for (const shape of GK_SOLID_SHAPES) {
      const steps = buildGkSolidShapeSteps(shape.id);
      expect(steps).toHaveLength(3);
      expect(steps[2].revealAnswer).toBe(true);
    }

    for (const preset of GK_MEASURE_COMPARE_PRESETS) {
      const steps = buildGkCompareSteps(preset, true);
      expect(steps).toHaveLength(3);
      expect(steps[2].revealAnswer).toBe(true);
    }
  });

  it('provides misconception-aware diagnostics for faces, sorting, and choices', () => {
    const sphere = getGkSolidShapeSpec('sphere');
    expect(getGkSolidFaceCountFeedback('', sphere).kind).toBe('invalid');
    expect(getGkSolidFaceCountFeedback('0', sphere).ok).toBe(true);
    expect(getGkSolidFaceCountFeedback('2', sphere).kind).toBe('flat-vs-solid-confusion');

    const cyl = getGkSolidShapeSpec('cylinder');
    expect(getGkSolidFaceCountFeedback('2', cyl).ok).toBe(true);
    expect(getGkSolidFaceCountFeedback('3', cyl).kind).toBe('flat-vs-solid-confusion');

    expect(getGkSortCountFeedback('5', 5, 'Red', [2, 4]).ok).toBe(true);
    expect(getGkSortCountFeedback('2', 5, 'Red', [2, 4]).kind).toBe('wrong-category-count');
    expect(getGkSortCountFeedback('4', 5, 'Red', [2, 3]).kind).toBe('off-by-one');

    expect(getGkChoiceFeedback('Cube', 'Cube', 'Try again').ok).toBe(true);
    expect(getGkChoiceFeedback('Square', 'Cube', 'Square is flat!', 'flat-vs-solid-confusion').kind).toBe(
      'flat-vs-solid-confusion'
    );
  });

  it('generates varied Sprint problems across tabs without repeats', () => {
    let prev = '';
    for (let i = 0; i < 20; i++) {
      const p1 = generateGkUnit7SprintProblem('solid-shapes', Math.random, prev);
      expect(p1.tab).toBe('solid-shapes');
      expect(getGkUnit7SprintKey(p1)).not.toBe(prev);
      prev = p1.key;

      const p2 = generateGkUnit7SprintProblem('compare-sort', Math.random, prev);
      expect(p2.tab).toBe('compare-sort');
      prev = p2.key;
    }
  });
});
