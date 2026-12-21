import { describe, expect, it } from 'vitest';
import {
  COMPOSITE_PRESETS,
  generateRandomPrism,
  getCompositeDiagnosticFeedback,
  getVolumeDiagnosticFeedback,
  solveCompositePrism,
  solveSinglePrism,
  validatePrismDims,
} from './volume.ts';

describe('volume engine', () => {
  it('validates prism dimensions within 1..8', () => {
    expect(validatePrismDims(3, 2, 4).valid).toBe(true);
    expect(validatePrismDims(0, 2, 4).valid).toBe(false);
    expect(validatePrismDims(9, 2, 4).valid).toBe(false);
    expect(validatePrismDims(2.5, 2, 4).valid).toBe(false);
  });

  it('computes base area, volume, and cube count for single prisms', () => {
    const sol = solveSinglePrism({ l: 3, w: 2, h: 4 });
    expect(sol.baseArea).toBe(6);
    expect(sol.volume).toBe(24);
    expect(sol.cubes).toHaveLength(24);
    expect(sol.formulaLabel).toBe('3 × 2 × 4 = 24 cubic units');
  });

  it('computes non-overlapping composite prism volumes exactly', () => {
    for (const preset of COMPOSITE_PRESETS) {
      const sol = solveCompositePrism(preset);
      expect(sol.totalVolume).toBe(sol.volA + sol.volB);
      expect(sol.cubes).toHaveLength(sol.totalVolume);
    }
    const lShape = solveCompositePrism(COMPOSITE_PRESETS[0]);
    expect(lShape.volA).toBe(12);
    expect(lShape.volB).toBe(6);
    expect(lShape.totalVolume).toBe(18);
  });

  it('gives targeted diagnostic feedback', () => {
    const dims = { l: 3, w: 2, h: 4 };
    expect(getVolumeDiagnosticFeedback(dims, 9)).toContain('added');
    expect(getVolumeDiagnosticFeedback(dims, 6)).toContain('ONE bottom layer');

    const comp = solveCompositePrism(COMPOSITE_PRESETS[0]);
    expect(getCompositeDiagnosticFeedback(comp, 12)).toContain('Prism B');
    expect(getCompositeDiagnosticFeedback(comp, 6)).toContain('Prism A');
  });

  it('generates valid random prisms', () => {
    for (let i = 0; i < 15; i++) {
      const d = generateRandomPrism();
      expect(validatePrismDims(d.l, d.w, d.h).valid).toBe(true);
    }
  });
});
