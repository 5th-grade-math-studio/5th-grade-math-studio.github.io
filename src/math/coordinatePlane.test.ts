import { describe, expect, it } from 'vitest';
import {
  buildPatternNextSteps,
  buildPlotSteps,
  buildShapeVertexSteps,
  decodePointsParam,
  encodePointsParam,
  findPatternPresetIndex,
  findShapePresetIndex,
  formatPair,
  generateRandomPoint,
  getCoordinateFeedback,
  getPatternFeedback,
  getPatternNextPoint,
  getStepCoordinateFeedback,
  isValidPoint,
  MAX_POINTS_PARAM_LENGTH,
  parseCoordPoint,
  PATTERN_PRESETS,
  SHAPE_PRESETS,
  type CoordPoint,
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

  it('builds 3-step x -> y -> plot scaffolds for plot, shapes, and patterns', () => {
    const plotSteps = buildPlotSteps({ x: 3, y: 8 });
    expect(plotSteps.map((s) => s.phase)).toEqual(['x', 'y', 'plot']);
    expect(plotSteps[0].expectedValue).toBe(3);
    expect(plotSteps[1].expectedValue).toBe(8);

    const shapeSteps = buildShapeVertexSteps(SHAPE_PRESETS[0]); // missing D(2, 6)
    expect(shapeSteps.map((s) => s.phase)).toEqual(['x', 'y', 'plot']);
    expect(shapeSteps[0].expectedValue).toBe(2);
    expect(shapeSteps[1].expectedValue).toBe(6);

    const patSteps = buildPatternNextSteps(PATTERN_PRESETS[2]); // ends at (6, 9)
    expect(patSteps.map((s) => s.phase)).toEqual(['x', 'y', 'plot']);
    expect(patSteps[0].expectedValue).toBe(6);
    expect(patSteps[1].expectedValue).toBe(9);

    expect(getStepCoordinateFeedback(plotSteps[0], 8)).toContain('y-coordinate');
    expect(getStepCoordinateFeedback(plotSteps[0], 1)).toContain('too small');
    expect(getStepCoordinateFeedback(plotSteps[1], 10)).toContain('too big');
  });

  it('parses custom (x, y) coordinates strictly and rejects out-of-range or decimal values', () => {
    expect(parseCoordPoint('0', '10')).toEqual({ valid: true, point: { x: 0, y: 10 } });
    expect(parseCoordPoint(' 4 ', '7 ')).toEqual({ valid: true, point: { x: 4, y: 7 } });
    expect(parseCoordPoint('3.5', '2').valid).toBe(false);
    expect(parseCoordPoint('11', '2').valid).toBe(false);
    expect(parseCoordPoint('-1', '2').valid).toBe(false);
    expect(parseCoordPoint('', '2').valid).toBe(false);
  });

  it('encodes and decodes compact pts params and caps encoded string at <= 64 chars', () => {
    const sample: CoordPoint[] = [
      { x: 2, y: 3, label: 'A' },
      { x: 6, y: 7, label: 'B' },
    ];
    const encoded = encodePointsParam(sample);
    expect(encoded).toBe('2.3,6.7');
    expect(decodePointsParam(encoded)).toEqual(sample);

    // Build a list of 20 distinct points that would exceed 64 characters if uncapped
    const many: CoordPoint[] = Array.from({ length: 20 }, (_, i) => ({
      x: Math.floor(i / 2) + 1,
      y: (i % 2) * 4 + 2,
    }));
    const capped = encodePointsParam(many);
    expect(capped.length).toBeLessThanOrEqual(MAX_POINTS_PARAM_LENGTH);
    expect(capped.length).toBeGreaterThan(0);
    // Must not truncate mid-token
    const decoded = decodePointsParam(capped);
    expect(decoded.length).toBeGreaterThan(8);
    expect(encodePointsParam(decoded)).toBe(capped);

    expect(decodePointsParam('bad,12.3,2.5,2.5,x.1')).toEqual([{ x: 2, y: 5, label: 'A' }]);
  });

  it('resolves shape and pattern preset indices safely with fallback to 0', () => {
    expect(findShapePresetIndex('para')).toBe(3);
    expect(findShapePresetIndex('unknown')).toBe(0);
    expect(findPatternPresetIndex('plus3')).toBe(1);
    expect(findPatternPresetIndex('missing')).toBe(0);
  });
});
