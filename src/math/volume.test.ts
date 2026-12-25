import { describe, expect, it } from 'vitest';
import {
  buildCompositeSteps,
  buildPrismSteps,
  COMPOSITE_PRESETS,
  findCompositePresetById,
  generateRandomPrism,
  getCompositeDiagnosticFeedback,
  getLayerStackTable,
  getVolumeDiagnosticFeedback,
  parseCompositePresetId,
  parsePrismDimsParams,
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

    const comp = solveCompositePrism(COMPOSITE_PRESETS[0]); // volA = 12, volB = 6, total = 18
    const fbA = getCompositeDiagnosticFeedback(comp, 12);
    expect(fbA).toContain('Prism B');
    expect(fbA).not.toContain('(12)');
    expect(fbA).not.toContain('(6)');

    const fbB = getCompositeDiagnosticFeedback(comp, 6);
    expect(fbB).toContain('Prism A');
    expect(fbB).not.toContain('(12)');
    expect(fbB).not.toContain('(6)');

    const fbFallback = getCompositeDiagnosticFeedback(comp, 99);
    expect(fbFallback).toContain('Prism A + Prism B');
    expect(fbFallback).not.toContain('= 12');
    expect(fbFallback).not.toContain('= 6');
  });

  it('generates valid random prisms', () => {
    for (let i = 0; i < 15; i++) {
      const d = generateRandomPrism();
      expect(validatePrismDims(d.l, d.w, d.h).valid).toBe(true);
    }
  });

  it('builds cumulative layer stack tables via getLayerStackTable', () => {
    expect(getLayerStackTable({ l: 3, w: 2, h: 4 })).toEqual([
      { layers: 1, cubes: 6 },
      { layers: 2, cubes: 12 },
      { layers: 3, cubes: 18 },
      { layers: 4, cubes: 24 },
    ]);
    expect(getLayerStackTable({ l: 5, w: 1, h: 1 })).toEqual([{ layers: 1, cubes: 5 }]);
    expect(() => getLayerStackTable({ l: 0, w: 2, h: 3 })).toThrow();
  });

  it('parses composite preset IDs and prism URL dimension params strictly', () => {
    expect(parseCompositePresetId('step-tower').id).toBe('step-tower');
    expect(parseCompositePresetId('unknown').id).toBe(COMPOSITE_PRESETS[0].id);
    expect(parseCompositePresetId(undefined).id).toBe(COMPOSITE_PRESETS[0].id);
    expect(findCompositePresetById('corner-step')?.id).toBe('corner-step');
    expect(findCompositePresetById('unknown')).toBeNull();
    expect(findCompositePresetById(undefined)).toBeNull();

    expect(parsePrismDimsParams('4', '3', '2')).toEqual({ l: 4, w: 3, h: 2 });
    expect(parsePrismDimsParams('03', '02', '04')).toEqual({ l: 3, w: 2, h: 4 });
    expect(parsePrismDimsParams('0', '2', '4')).toBeNull();
    expect(parsePrismDimsParams('9', '2', '4')).toBeNull();
    expect(parsePrismDimsParams('3.5', '2', '4')).toBeNull();
    expect(parsePrismDimsParams('3a', '2', '4')).toBeNull();
    expect(parsePrismDimsParams('3', undefined, '4')).toBeNull();
  });

  it('builds multi-step prism and composite step plans with exact singular/plural narration', () => {
    const prismSol = solveSinglePrism({ l: 3, w: 2, h: 4 });
    const prismSteps = buildPrismSteps(prismSol);
    expect(prismSteps).toHaveLength(2);
    expect(prismSteps[0]).toMatchObject({ phase: 'base', expectedValue: 6 });
    expect(prismSteps[1]).toMatchObject({ phase: 'volume', expectedValue: 24 });
    expect(prismSteps[1].promptTitle).toContain('4 layers');
    expect(prismSteps[0].promptTitle).not.toContain('6');

    const singleLayer = buildPrismSteps(solveSinglePrism({ l: 4, w: 2, h: 1 }));
    expect(singleLayer[1].promptTitle).toContain('1 layer ');
    expect(singleLayer[1].promptTitle).not.toContain('1 layers');

    const compSol = solveCompositePrism(COMPOSITE_PRESETS[0]);
    const compSteps = buildCompositeSteps(compSol);
    expect(compSteps).toHaveLength(3);
    expect(compSteps.map((s) => s.phase)).toEqual(['volA', 'volB', 'total']);
    expect(compSteps.map((s) => s.expectedValue)).toEqual([compSol.volA, compSol.volB, compSol.totalVolume]);
    expect(compSteps[0].promptTitle).not.toContain(String(compSol.volA));
    expect(compSteps[1].promptTitle).not.toContain(String(compSol.volB));
  });
});
