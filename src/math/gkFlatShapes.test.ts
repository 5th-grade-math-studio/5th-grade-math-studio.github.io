import { describe, expect, it } from 'vitest';
import {
  GK_FLAT_SHAPES,
  GK_POSITION_SCENES,
  GK_SHAPE_PUZZLES,
  buildGkPositionSteps,
  buildGkPuzzleSteps,
  buildGkShapeSteps,
  formatCornerWord,
  formatSideWord,
  generateGkUnit3SprintProblem,
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getGkUnit3SprintKey,
  getPositionFeedback,
  getPuzzleCountFeedback,
} from './gkFlatShapes.ts';

describe('gkFlatShapes math engine', () => {
  it('defines all 5 core Kindergarten flat shapes with exact attributes', () => {
    expect(GK_FLAT_SHAPES.map((s) => s.id)).toEqual([
      'circle',
      'triangle',
      'square',
      'rectangle',
      'hexagon',
    ]);
    expect(formatSideWord(1)).toBe('1 straight side');
    expect(formatSideWord(6)).toBe('6 straight sides');
    expect(formatCornerWord(1)).toBe('1 corner');
    expect(formatCornerWord(4)).toBe('4 corners');
  });

  it('builds 3-step narration for shapes, positions, and puzzles', () => {
    const triSteps = buildGkShapeSteps(GK_FLAT_SHAPES[1], 45);
    expect(triSteps).toHaveLength(3);
    expect(triSteps[0].narration).toContain('45°');
    expect(triSteps[2].revealAnswer).toBe(true);

    const posSteps = buildGkPositionSteps(GK_POSITION_SCENES[0]);
    expect(posSteps).toHaveLength(3);
    expect(posSteps[2].narration).toContain('above');

    const puzSteps = buildGkPuzzleSteps(GK_SHAPE_PUZZLES[0]);
    expect(puzSteps).toHaveLength(3);
    expect(puzSteps[2].revealAnswer).toBe(true);
  });

  it('gives diagnostic feedback for orientation, curved edges, off-by-one, and positions', () => {
    const square = GK_FLAT_SHAPES[2];
    expect(getFlatShapeChoiceFeedback('square', square, 45).ok).toBe(true);
    expect(getFlatShapeChoiceFeedback('triangle', square, 45).kind).toBe('orientation-trap');

    const circle = GK_FLAT_SHAPES[0];
    expect(getFlatShapeChoiceFeedback('triangle', circle, 0).kind).toBe('curved-vs-straight');
    expect(getFlatShapeCountFeedback('1', circle, 'sides').kind).toBe('curved-vs-straight');
    expect(getFlatShapeCountFeedback('0', circle, 'sides').ok).toBe(true);

    const hexagon = GK_FLAT_SHAPES[4];
    expect(getFlatShapeCountFeedback('5', hexagon, 'corners').kind).toBe('off-by-one');
    expect(getFlatShapeCountFeedback('6', hexagon, 'corners').ok).toBe(true);

    const scene = GK_POSITION_SCENES[0];
    expect(getPositionFeedback('above', scene).ok).toBe(true);
    expect(getPositionFeedback('below', scene).ok).toBe(false);

    const puz = GK_SHAPE_PUZZLES[2];
    expect(getPuzzleCountFeedback('6', puz).ok).toBe(true);
    expect(getPuzzleCountFeedback('4', puz).ok).toBe(false);
  });

  it('generates non-repeating sprint problems across both tabs', () => {
    let prev = '';
    for (let i = 0; i < 40; i++) {
      const prob = generateGkUnit3SprintProblem('all', Math.random, prev);
      const key = getGkUnit3SprintKey(prob);
      expect(key).not.toBe(prev);
      prev = key;
    }
  });
});
