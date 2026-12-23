import { describe, expect, it } from 'vitest';
import {
  formatPair,
  generateRandomPoint,
  getCoordinateFeedback,
  getPatternFeedback,
  getPatternNextPoint,
  isValidPoint,
  PATTERN_PRESETS,
  SHAPE_PRESETS,
} from './coordinatePlane.ts';

describe('coordinatePlane engine', () => {
  it('validates first-quadrant coordinates 0..10', () => {
    expect(isValidPoint(0, 0)).toBe(true);
    expect(isValidPoint(10, 10)).toBe(true);
    expect(isValidPoint(-1, 5)).toBe(false);
    expect(isValidPoint(11, 2)).toBe(false);
    expect(formatPair({ x: 3, y: 7 })).toBe('(3, 7)');
  });

  it('catches swapped (x, y) vs (y, x) mistakes and gives directional hints without delta counts', () => {
    expect(getCoordinateFeedback({ x: 3, y: 7 }, { x: 7, y: 3 })).toContain('swapped');
    const fb = getCoordinateFeedback({ x: 3, y: 7 }, { x: 2, y: 5 });
    expect(fb).toContain('move right');
    expect(fb).toContain('move up');
    expect(fb).not.toMatch(/move \d+/);
  });

  it('defines valid vertices for all shape and pattern presets', () => {
    for (const s of SHAPE_PRESETS) {
      for (const v of s.vertices) {
        expect(isValidPoint(v.x, v.y)).toBe(true);
      }
    }
    for (const p of PATTERN_PRESETS) {
      for (const pt of p.points) {
        expect(isValidPoint(pt.x, pt.y)).toBe(true);
      }
    }
    const r = generateRandomPoint();
    expect(isValidPoint(r.x, r.y)).toBe(true);
  });

  it('splits patterns for guided prediction and catches swapped answers', () => {
    const pat = PATTERN_PRESETS[0]; // y = 2x, ends at (5, 10)
    const split = getPatternNextPoint(pat);
    expect(split.given).toHaveLength(pat.points.length - 1);
    expect(split.target).toEqual({ x: 5, y: 10 });
    expect(getPatternFeedback(pat, split.target, { x: 10, y: 5 })).toContain('swapped');
  });
});
