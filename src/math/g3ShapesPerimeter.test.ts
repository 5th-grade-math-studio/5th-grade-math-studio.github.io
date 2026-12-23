import { describe, expect, it } from 'vitest';
import { buildG3ShapesPerimeterWorksheet } from '../units/g3-shapes-perimeter/worksheet.ts';
import {
  buildAreaPerimDemoSteps,
  buildClassifyDemoSteps,
  buildPerimeterDemoSteps,
  compareRectPair,
  computePerimeter,
  computeRectMetrics,
  findMissingSide,
  G3_QUADRILATERALS,
  generateG3Unit7SprintProblem,
  getMissingSideFeedback,
  getPerimeterFeedback,
  getQuadById,
  getQuadClassifyFeedback,
  getQuadsInCategory,
  getSameAreaPerimFeedback,
  isQuadInCategory,
  PERIMETER_PRESETS,
  RECT_COMPARE_PRESETS,
  validateRectDims,
  validateSides,
} from './g3ShapesPerimeter.ts';

function makeDeterministicRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

describe('g3ShapesPerimeter — Quadrilateral classification (3.G.A.1)', () => {
  it('defines all 6 Grade 3 quadrilaterals with exact attribute flags', () => {
    expect(G3_QUADRILATERALS.map((q) => q.id)).toEqual([
      'square',
      'rectangle',
      'rhombus',
      'parallelogram',
      'trapezoid',
      'general-quad',
    ]);

    const sq = getQuadById('square');
    expect(sq.rightAngles).toBe(4);
    expect(sq.equalSidesCount).toBe(4);
    expect(sq.parallelPairs).toBe(2);

    const rect = getQuadById('rectangle');
    expect(rect.rightAngles).toBe(4);
    expect(rect.equalSidesCount).toBe(2);
    expect(rect.parallelPairs).toBe(2);

    const rhom = getQuadById('rhombus');
    expect(rhom.rightAngles).toBe(0);
    expect(rhom.equalSidesCount).toBe(4);
    expect(rhom.parallelPairs).toBe(2);

    const para = getQuadById('parallelogram');
    expect(para.rightAngles).toBe(0);
    expect(para.equalSidesCount).toBe(2);
    expect(para.parallelPairs).toBe(2);

    const trap = getQuadById('trapezoid');
    expect(trap.rightAngles).toBe(0);
    expect(trap.equalSidesCount).toBe(0);
    expect(trap.parallelPairs).toBe(1);

    const gen = getQuadById('general-quad');
    expect(gen.rightAngles).toBe(0);
    expect(gen.equalSidesCount).toBe(0);
    expect(gen.parallelPairs).toBe(0);
  });

  it('enforces inclusive quadrilateral memberships', () => {
    expect(isQuadInCategory('square', 'quadrilateral')).toBe(true);
    expect(isQuadInCategory('square', 'parallelogram')).toBe(true);
    expect(isQuadInCategory('square', 'rectangle')).toBe(true);
    expect(isQuadInCategory('square', 'rhombus')).toBe(true);
    expect(isQuadInCategory('square', 'square')).toBe(true);
    expect(isQuadInCategory('square', 'trapezoid')).toBe(false);

    expect(isQuadInCategory('rectangle', 'parallelogram')).toBe(true);
    expect(isQuadInCategory('rectangle', 'quadrilateral')).toBe(true);
    expect(isQuadInCategory('rectangle', 'square')).toBe(false);

    expect(isQuadInCategory('rhombus', 'parallelogram')).toBe(true);
    expect(isQuadInCategory('rhombus', 'quadrilateral')).toBe(true);
    expect(isQuadInCategory('rhombus', 'rectangle')).toBe(false);

    expect(getQuadsInCategory('parallelogram').map((q) => q.id)).toEqual([
      'square',
      'rectangle',
      'rhombus',
      'parallelogram',
    ]);
    expect(getQuadsInCategory('rectangle').map((q) => q.id)).toEqual(['square', 'rectangle']);
    expect(getQuadsInCategory('rhombus').map((q) => q.id)).toEqual(['square', 'rhombus']);
    expect(getQuadsInCategory('quadrilateral')).toHaveLength(6);
  });

  it('diagnoses non-inclusive square/rectangle/rhombus traps without naming missing/extra category checkboxes', () => {
    const sqTrap = getQuadClassifyFeedback('square', ['quadrilateral', 'square']);
    expect(sqTrap.ok).toBe(false);
    expect(sqTrap.kind).toBe('non-inclusive-trap');
    expect(sqTrap.message).toMatch(/right angles/i);
    expect(sqTrap.message).toMatch(/parallel/i);
    expect(sqTrap.message).not.toMatch(/rectangle|rhombus|parallelogram/i);

    const rectTrap = getQuadClassifyFeedback('rectangle', ['quadrilateral', 'rectangle']);
    expect(rectTrap.ok).toBe(false);
    expect(rectTrap.kind).toBe('non-inclusive-trap');
    expect(rectTrap.message).toMatch(/right angles/i);
    expect(rectTrap.message).toMatch(/parallel/i);
    expect(rectTrap.message).not.toMatch(/parallelogram/i);

    const missingTrap = getQuadClassifyFeedback('trapezoid', ['quadrilateral']);
    expect(missingTrap.ok).toBe(false);
    expect(missingTrap.kind).toBe('missing-choice');
    expect(missingTrap.message).toMatch(/parallel/i);
    expect(missingTrap.message).not.toMatch(/trapezoid/i);

    const rhomOk = getQuadClassifyFeedback('rhombus', ['quadrilateral', 'parallelogram', 'rhombus']);
    expect(rhomOk.ok).toBe(true);
    expect(rhomOk.kind).toBe('correct');

    const extra = getQuadClassifyFeedback('trapezoid', ['quadrilateral', 'trapezoid', 'parallelogram']);
    expect(extra.ok).toBe(false);
    expect(extra.kind).toBe('extra-choice');
    expect(extra.message).toMatch(/parallel/i);
    expect(extra.message).not.toMatch(/parallelogram/i);
  });
});

describe('g3ShapesPerimeter — Perimeter & missing sides (3.MD.D.8)', () => {
  it('computes exact integer perimeter across triangles, quads, pentagons, hexagons', () => {
    for (const preset of PERIMETER_PRESETS) {
      const res = computePerimeter(preset.sides);
      expect(res.valid).toBe(true);
      const expected = preset.sides.reduce((a, b) => a + b, 0);
      expect(res.perimeter).toBe(expected);
    }
    expect(computePerimeter([6, 8, 7]).perimeter).toBe(21);
    expect(computePerimeter([4, 4, 4, 4, 4]).perimeter).toBe(20);
    expect(computePerimeter([5, 5, 5, 5, 5, 5]).perimeter).toBe(30);
  });

  it('validates impossible polygons and out-of-range side lengths cleanly', () => {
    expect(validateSides([2, 3]).valid).toBe(false);
    expect(validateSides([0, 4, 4]).valid).toBe(false);
    expect(validateSides([2, 3, 10]).valid).toBe(false); // 10 >= 2 + 3
    expect(validateSides([5, 5, 10]).valid).toBe(false); // 10 >= 5 + 5
    expect(validateSides([5, 5, 9]).valid).toBe(true);
  });

  it('finds missing sides accurately and rejects invalid totals', () => {
    const rectMiss = findMissingSide(28, [9, 5, 9]);
    expect(rectMiss.valid).toBe(true);
    expect(rectMiss.knownSum).toBe(23);
    expect(rectMiss.missingSide).toBe(5);

    const pentMiss = findMissingSide(25, [5, 4, 6, 5]);
    expect(pentMiss.valid).toBe(true);
    expect(pentMiss.missingSide).toBe(5);

    const badMiss = findMissingSide(10, [6, 5]);
    expect(badMiss.valid).toBe(false);
  });

  it('detects half-perimeter, area-instead-of-perimeter, and missing-side traps', () => {
    const halfPerim = getPerimeterFeedback([9, 5, 9, 5], 14, 'rectangle');
    expect(halfPerim.ok).toBe(false);
    expect(halfPerim.kind).toBe('half-perimeter-trap');
    expect(halfPerim.message).not.toContain('28');

    const areaTrap = getPerimeterFeedback([9, 5, 9, 5], 45, 'rectangle');
    expect(areaTrap.ok).toBe(false);
    expect(areaTrap.kind).toBe('area-instead-of-perimeter-trap');
    expect(areaTrap.message).toMatch(/AREA/);
    expect(areaTrap.message).not.toContain('28');

    const okPerim = getPerimeterFeedback([9, 5, 9, 5], 28, 'rectangle');
    expect(okPerim.ok).toBe(true);

    const forgotOtherSides = getMissingSideFeedback(28, [9, 5, 9], 19); // 28 - 9 = 19
    expect(forgotOtherSides.ok).toBe(false);
    expect(forgotOtherSides.kind).toBe('forgot-other-known-sides-trap');

    const stoppedAtKnownSum = getMissingSideFeedback(28, [9, 5, 9], 23);
    expect(stoppedAtKnownSum.ok).toBe(false);
    expect(stoppedAtKnownSum.kind).toBe('forgot-other-known-sides-trap');

    const addedInstead = getMissingSideFeedback(28, [9, 5, 9], 51);
    expect(addedInstead.ok).toBe(false);
    expect(addedInstead.kind).toBe('added-instead-of-subtracted-trap');

    const okMiss = getMissingSideFeedback(28, [9, 5, 9], 5);
    expect(okMiss.ok).toBe(true);
    for (const tab of ['classify', 'perimeter', 'area-perim'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i += 1) {
        const p = generateG3Unit7SprintProblem(tab, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });
});

describe('g3ShapesPerimeter — Same Perimeter vs Same Area (3.MD.D.8)', () => {
  it('validates dimensions 1..12 with area <= 36', () => {
    expect(validateRectDims(3, 12).valid).toBe(true);
    expect(validateRectDims(4, 10).valid).toBe(false);
    expect(validateRectDims(0, 5).valid).toBe(false);
    expect(validateRectDims(1, 13).valid).toBe(false);

    const m = computeRectMetrics(3, 4);
    expect(m.valid).toBe(true);
    expect(m.area).toBe(12);
    expect(m.perimeter).toBe(14);
  });

  it('verifies every curated preset obeys Same-Perimeter or Same-Area invariants', () => {
    for (const preset of RECT_COMPARE_PRESETS) {
      const cmp = compareRectPair(preset.rowsA, preset.colsA, preset.rowsB, preset.colsB);
      expect(cmp.valid).toBe(true);
      if (preset.kind === 'same-perimeter') {
        expect(cmp.samePerimeter).toBe(true);
        expect(cmp.rectA.perimeter).toBe(preset.sharedValue);
        expect(cmp.rectB.perimeter).toBe(preset.sharedValue);
        expect(cmp.rectA.area).not.toBe(cmp.rectB.area);
      } else {
        expect(cmp.sameArea).toBe(true);
        expect(cmp.rectA.area).toBe(preset.sharedValue);
        expect(cmp.rectB.area).toBe(preset.sharedValue);
        expect(cmp.rectA.perimeter).not.toBe(cmp.rectB.perimeter);
      }
    }
  });

  it('diagnoses area/perimeter confusion and half-perimeter traps on comparison tasks', () => {
    const half = getSameAreaPerimFeedback({ targetMetric: 'perimeter', rows: 2, cols: 6, guess: 8 });
    expect(half.ok).toBe(false);
    expect(half.kind).toBe('half-perimeter-trap');
    expect(half.message).not.toContain('16');

    const areaForPerim = getSameAreaPerimFeedback({ targetMetric: 'perimeter', rows: 2, cols: 6, guess: 12 });
    expect(areaForPerim.ok).toBe(false);
    expect(areaForPerim.kind).toBe('area-instead-of-perimeter-trap');
    expect(areaForPerim.message).toMatch(/AREA/);
    expect(areaForPerim.message).not.toContain('16');

    const perimForArea = getSameAreaPerimFeedback({ targetMetric: 'area', rows: 2, cols: 6, guess: 16 });
    expect(perimForArea.ok).toBe(false);
    expect(perimForArea.kind).toBe('area-instead-of-perimeter-trap');
    expect(perimForArea.message).toMatch(/PERIMETER/);
    expect(perimForArea.message).not.toContain('= 12');

    expect(getSameAreaPerimFeedback({ targetMetric: 'area', rows: 2, cols: 6, guess: 12 }).ok).toBe(true);
    expect(getSameAreaPerimFeedback({ targetMetric: 'perimeter', rows: 2, cols: 6, guess: 16 }).ok).toBe(true);
    for (const tab of ['classify', 'perimeter', 'area-perim'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i += 1) {
        const p = generateG3Unit7SprintProblem(tab, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });
});

describe('g3ShapesPerimeter — Demo steps and Sprint generator', () => {
  it('builds structured demo steps for all 3 tabs', () => {
    expect(buildClassifyDemoSteps('square')).toHaveLength(4);
    expect(buildPerimeterDemoSteps('rectangle', [9, 5, 9, 5])).toHaveLength(3);
    expect(buildPerimeterDemoSteps('rectangle', [9, 5, 9, 5], 3)).toHaveLength(3);
    expect(buildAreaPerimDemoSteps(1, 5, 3, 3)).toHaveLength(3);
  });

  it('generates valid Sprint problems across all 3 topics', () => {
    const rng = makeDeterministicRng(12345);
    for (let i = 0; i < 30; i += 1) {
      const pClassify = generateG3Unit7SprintProblem('classify', rng);
      expect(pClassify.kind).toBe('quad-classify');

      const pPerim = generateG3Unit7SprintProblem('perimeter', rng);
      expect(pPerim.kind === 'perimeter' || pPerim.kind === 'missing-side').toBe(true);
      if (pPerim.kind === 'perimeter' || pPerim.kind === 'missing-side') {
        expect(pPerim.answer).toBeGreaterThan(0);
      }

      const pCmp = generateG3Unit7SprintProblem('area-perim', rng);
      expect(pCmp.kind).toBe('same-area-perim');
      if (pCmp.kind === 'same-area-perim') {
        expect(pCmp.answer).toBeGreaterThan(0);
        expect(validateRectDims(pCmp.rowsA, pCmp.colsA).valid).toBe(true);
        expect(validateRectDims(pCmp.rowsB, pCmp.colsB).valid).toBe(true);
      }
    }
    for (const tab of ['classify', 'perimeter', 'area-perim'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i += 1) {
        const p = generateG3Unit7SprintProblem(tab, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });
});

describe('buildG3ShapesPerimeterWorksheet', () => {
  it('builds 6–8 deduplicated, varied problems covering all 4 visual variants', () => {
    const sheet1 = buildG3ShapesPerimeterWorksheet();
    const sheet2 = buildG3ShapesPerimeterWorksheet();
    const sheet3 = buildG3ShapesPerimeterWorksheet();

    for (const sheet of [sheet1, sheet2]) {
      expect(sheet.problems.length).toBeGreaterThanOrEqual(6);
      expect(sheet.problems.length).toBeLessThanOrEqual(8);
      const prompts = sheet.problems.map((p) => p.prompt);
      expect(new Set(prompts).size).toBe(prompts.length);

      const variants = new Set(
        sheet.problems.map((p) => (p.visual.kind === 'g3-shapes-perimeter' ? p.visual.variant : ''))
      );
      expect(variants).toEqual(new Set(['quad-classify', 'perimeter', 'missing-side', 'same-area-perim']));
      for (const p of sheet.problems) {
        expect(p.answer.trim().length).toBeGreaterThan(0);
        expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
      }
    }

    const sig = (s: typeof sheet1) => s.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    expect(sig(sheet2) !== sig(sheet1) || sig(sheet3) !== sig(sheet1)).toBe(true);
  });
});
