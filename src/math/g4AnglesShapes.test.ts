import { describe, expect, it } from 'vitest';
import {
  buildAngleSumDemoSteps,
  buildProtractorDemoSteps,
  buildShapesDemoSteps,
  circleTurnFraction,
  circleTurnLabel,
  classifyAngle,
  G4_SHAPES,
  generateG4Unit7SprintProblem,
  getAngleMeasureFeedback,
  getAngleSumFeedback,
  getG4Unit7SprintKey,
  getShapeById,
  getShapeSymmetryFeedback,
  solveAngleSum,
} from './g4AnglesShapes.ts';
import { buildG4AnglesShapesWorksheet } from '../units/g4-angles-shapes/worksheet.ts';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('g4AnglesShapes exact math engine', () => {
  it('classifies angles cleanly across exact degree boundaries', () => {
    expect(classifyAngle(0)).toBe('zero');
    expect(classifyAngle(1)).toBe('acute');
    expect(classifyAngle(45)).toBe('acute');
    expect(classifyAngle(89)).toBe('acute');
    expect(classifyAngle(90)).toBe('right');
    expect(classifyAngle(91)).toBe('obtuse');
    expect(classifyAngle(135)).toBe('obtuse');
    expect(classifyAngle(179)).toBe('obtuse');
    expect(classifyAngle(180)).toBe('straight');
    expect(classifyAngle(270)).toBe('reflex');
    expect(classifyAngle(360)).toBe('full');
  });

  it('computes simplified 1/360 circle turn fractions using gcd', () => {
    expect(circleTurnFraction(90)).toEqual({ num: 1, den: 4, rawNum: 90, rawDen: 360 });
    expect(circleTurnFraction(180)).toEqual({ num: 1, den: 2, rawNum: 180, rawDen: 360 });
    expect(circleTurnFraction(45)).toEqual({ num: 1, den: 8, rawNum: 45, rawDen: 360 });
    expect(circleTurnFraction(120)).toEqual({ num: 1, den: 3, rawNum: 120, rawDen: 360 });
    expect(circleTurnFraction(0)).toEqual({ num: 0, den: 1, rawNum: 0, rawDen: 360 });

    expect(circleTurnLabel(90)).toBe('90° = 90/360 = 1/4 turn');
    expect(circleTurnLabel(180)).toBe('180° = 180/360 = 1/2 turn');
    expect(circleTurnLabel(45)).toBe('45° = 45/360 = 1/8 turn');
    expect(circleTurnLabel(360)).toBe('360° = 360/360 = 1 full turn');
  });

  it('diagnoses exact match and opposite protractor scale trap (180 - actualDeg)', () => {
    const exact = getAngleMeasureFeedback(60, 60);
    expect(exact.ok).toBe(true);
    expect(exact.kind).toBe('correct');

    const acuteTrap = getAngleMeasureFeedback(40, 140);
    expect(acuteTrap.ok).toBe(false);
    expect(acuteTrap.kind).toBe('opposite-scale-trap');
    expect(acuteTrap.message).toContain('opposite protractor scale');
    expect(acuteTrap.message).toContain('acute');
    expect(acuteTrap.message).toContain('smaller than a 90° right corner');
    expect(acuteTrap.message).not.toMatch(/\b40°/);

    const obtuseTrap = getAngleMeasureFeedback(135, 45);
    expect(obtuseTrap.ok).toBe(false);
    expect(obtuseTrap.kind).toBe('opposite-scale-trap');
    expect(obtuseTrap.message).toContain('obtuse');
    expect(obtuseTrap.message).toContain('wider than a 90° right corner');
    expect(obtuseTrap.message).not.toMatch(/\b135°/);

    // At 90°, 180 - 90 === 90 so it must be treated as exact, never trap
    const rightExact = getAngleMeasureFeedback(90, 90);
    expect(rightExact.ok).toBe(true);
    expect(rightExact.kind).toBe('correct');

    const outOfRange = getAngleMeasureFeedback(60, -5);
    expect(outOfRange.ok).toBe(false);
    expect(outOfRange.kind).toBe('invalid');
  });

  it('solves additive angle sums across right-90, straight-180, and custom contexts', () => {
    const right = solveAngleSum({ partA: 35, partB: 10, context: 'right-90', unknown: 'partB' });
    expect(right.total).toBe(90);
    expect(right.partA).toBe(35);
    expect(right.partB).toBe(55);
    expect(right.missingValue).toBe(55);

    const straight = solveAngleSum({ partA: 65, partB: 10, context: 'straight-180', unknown: 'partA' });
    expect(straight.total).toBe(180);
    expect(straight.partA).toBe(65);
    expect(straight.partB).toBe(115);
    expect(straight.missingValue).toBe(65);

    const custom = solveAngleSum({ partA: 40, partB: 75, context: 'custom', unknown: 'total' });
    expect(custom.total).toBe(115);
    expect(custom.missingValue).toBe(115);

    // Regression: unknown === 'total' for 90° and 180° contexts preserves unknown='total'
    const rightTotalUnknown = solveAngleSum({ partA: 35, partB: 55, context: 'right-90', unknown: 'total' });
    expect(rightTotalUnknown.unknown).toBe('total');
    expect(rightTotalUnknown.total).toBe(90);
    expect(rightTotalUnknown.missingValue).toBe(90);
    expect(rightTotalUnknown.equationLabel).toBe('35° + 55° = ?°');

    const straightTotalUnknown = solveAngleSum({ partA: 65, partB: 115, context: 'straight-180', unknown: 'total' });
    expect(straightTotalUnknown.unknown).toBe('total');
    expect(straightTotalUnknown.total).toBe(180);
    expect(straightTotalUnknown.missingValue).toBe(180);
    expect(straightTotalUnknown.equationLabel).toBe('65° + 115° = ?°');
  });

  it('catches adding instead of subtracting in angle-sum feedback', () => {
    const addedTrap = getAngleSumFeedback({
      total: 90,
      known: 35,
      expected: 55,
      guess: 125,
      unknown: 'partB',
    });
    expect(addedTrap.ok).toBe(false);
    expect(addedTrap.kind).toBe('added-instead-of-subtracted');
    expect(addedTrap.message).toContain('added the two angles instead of subtracting');
    expect(addedTrap.message).toContain('90° − 35°');
    expect(addedTrap.message).not.toContain('55°');

    const totalWrong = getAngleSumFeedback({
      total: 115,
      known: 40,
      expected: 115,
      guess: 35,
      unknown: 'total',
    });
    expect(totalWrong.ok).toBe(false);
    expect(totalWrong.message).toContain('40° + 75°');
    expect(totalWrong.message).not.toContain('115°');

    const ok = getAngleSumFeedback({
      total: 180,
      known: 65,
      expected: 115,
      guess: 115,
      unknown: 'partB',
    });
    expect(ok.ok).toBe(true);
  });

  it('enforces exact symmetry counts and fold lines across all 10 curated shapes', () => {
    expect(G4_SHAPES).toHaveLength(10);

    const expectedCounts: Record<string, number> = {
      'equilateral-triangle': 3,
      'isosceles-triangle': 1,
      'scalene-triangle': 0,
      'right-triangle': 0,
      square: 4,
      rectangle: 2,
      rhombus: 2,
      parallelogram: 0,
      trapezoid: 1,
      'regular-hexagon': 6,
    };

    for (const shape of G4_SHAPES) {
      expect(shape.symmetryCount).toBe(expectedCounts[shape.id]);
      const trueLines = shape.foldLines.filter((f) => f.isSymmetry);
      expect(trueLines.length).toBe(shape.symmetryCount);
    }

    // Non-square rhombus: 2 diagonal symmetries, midlines are false
    const rhombus = getShapeById('rhombus');
    expect(rhombus.foldLines.filter((f) => f.isSymmetry).map((f) => f.id)).toEqual(['rh-d1', 'rh-d2']);
    expect(rhombus.foldLines.filter((f) => !f.isSymmetry).map((f) => f.id)).toEqual(['rh-m1', 'rh-m2']);

    // Rectangle: 2 midline symmetries, diagonals are false
    const rect = getShapeById('rectangle');
    expect(rect.foldLines.filter((f) => f.isSymmetry).map((f) => f.id)).toEqual(['rec-v', 'rec-h']);
    expect(rect.foldLines.filter((f) => !f.isSymmetry).map((f) => f.id)).toEqual(['rec-d1', 'rec-d2']);

    // Trapezoid is explicitly Isosceles Trapezoid with 1 vertical line
    const trap = getShapeById('trapezoid');
    expect(trap.name).toBe('Isosceles Trapezoid');
    expect(trap.symmetryCount).toBe(1);
    expect(trap.foldLines.find((f) => f.isSymmetry)?.x1).toBe(trap.foldLines.find((f) => f.isSymmetry)?.x2);

    // Parallelogram has 0 symmetry lines
    const para = getShapeById('parallelogram');
    expect(para.symmetryCount).toBe(0);
    expect(para.foldLines.every((f) => !f.isSymmetry)).toBe(true);
  });

  it('diagnoses rectangle diagonal and parallelogram symmetry misconceptions', () => {
    const rectTrap = getShapeSymmetryFeedback('rectangle', 4);
    expect(rectTrap.ok).toBe(false);
    expect(rectTrap.kind).toBe('rectangle-diagonal-trap');
    expect(rectTrap.message).toContain('diagonal trap');
    expect(rectTrap.message).not.toContain('2 lines');

    const paraTrap = getShapeSymmetryFeedback('parallelogram', 2);
    expect(paraTrap.ok).toBe(false);
    expect(paraTrap.kind).toBe('parallelogram-trap');
    expect(paraTrap.message).not.toContain('0 lines of symmetry');

    const wrongHex = getShapeSymmetryFeedback('regular-hexagon', 3);
    expect(wrongHex.ok).toBe(false);
    expect(wrongHex.kind).toBe('wrong');
    expect(wrongHex.message).not.toContain('6');

    const rhombusOk = getShapeSymmetryFeedback('rhombus', 2);
    expect(rhombusOk.ok).toBe(true);
  });

  it('builds structured demo steps and varied sprint problems for all 3 tabs', () => {
    expect(buildProtractorDemoSteps(120)).toHaveLength(4);
    expect(buildAngleSumDemoSteps({ partA: 35, partB: 55, context: 'right-90' })).toHaveLength(4);
    expect(buildShapesDemoSteps('rectangle')).toHaveLength(4);

    const rng = mulberry32(42);
    const protractorItems = Array.from({ length: 12 }, () => generateG4Unit7SprintProblem('protractor', rng));
    expect(protractorItems.every((p) => p.tab === 'protractor')).toBe(true);
    expect(new Set(protractorItems.map((p) => p.prompt)).size).toBeGreaterThan(2);

    const sumItems = Array.from({ length: 12 }, () => generateG4Unit7SprintProblem('angle-sums', rng));
    expect(sumItems.every((p) => p.tab === 'angle-sums' && p.answer > 0)).toBe(true);

    const shapeItems = Array.from({ length: 12 }, () => generateG4Unit7SprintProblem('shapes-symmetry', rng));
    expect(shapeItems.every((p) => p.tab === 'shapes-symmetry')).toBe(true);
    expect(new Set(shapeItems.map((p) => p.kind === 'shape-symmetry' && p.shapeId)).size).toBeGreaterThan(2);

    // Consecutive diversity regression with prevKey / prevId exclusion
    for (const tab of ['protractor', 'angle-sums', 'shapes-symmetry'] as const) {
      let prev = generateG4Unit7SprintProblem(tab, rng);
      for (let i = 0; i < 20; i++) {
        const next = generateG4Unit7SprintProblem(tab, rng, getG4Unit7SprintKey(prev));
        expect(getG4Unit7SprintKey(next)).not.toBe(getG4Unit7SprintKey(prev));
        const nextById = generateG4Unit7SprintProblem(tab, rng, next.id);
        expect(getG4Unit7SprintKey(nextById)).not.toBe(getG4Unit7SprintKey(next));
        prev = nextById;
      }
    }
  });

  it('builds 6 deduplicated, varied g4-angles-shapes worksheet problems with valid visuals', () => {
    const sheet1 = buildG4AnglesShapesWorksheet();
    const sheet2 = buildG4AnglesShapesWorksheet();

    for (const sheet of [sheet1, sheet2]) {
      expect(sheet.columns).toBe(2);
      expect(sheet.problems).toHaveLength(6);
      const prompts = sheet.problems.map((p) => p.prompt);
      expect(new Set(prompts).size).toBe(6);

      for (const prob of sheet.problems) {
        expect(prob.visual.kind).toBe('g4-angles-shapes');
        if (prob.visual.kind === 'g4-angles-shapes' && prob.visual.variant === 'angle-sum') {
          expect(prob.visual.angleA).toBeGreaterThan(0);
          const hasB = prob.visual.angleB !== undefined;
          const hasTotal = prob.visual.totalAngle !== undefined;
          expect(hasB !== hasTotal).toBe(true);
        }
      }
    }

    const sig = (s: typeof sheet1) => s.problems.map((p) => `${p.prompt}::${p.answer}`).join('|');
    let varied = sig(sheet1) !== sig(sheet2);
    if (!varied) {
      varied = sig(sheet1) !== sig(buildG4AnglesShapesWorksheet());
    }
    expect(varied).toBe(true);
  });
});
