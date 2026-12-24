import { describe, expect, it } from 'vitest';
import { buildG3AreaMultiplicationWorksheet } from '../units/g3-area-multiplication/worksheet.ts';
import {
  COMPOSITE_PRESETS,
  DISTRIBUTIVE_PRESETS,
  TILING_PRESETS,
  buildCompositeDemoSteps,
  buildDistributiveDemoSteps,
  buildTilingDemoSteps,
  generateG3Unit2SprintProblem,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
  validateCompositeLShape,
  validateDistributiveSplit,
  validateTilingDims,
} from './g3AreaMultiplication.ts';

describe('g3AreaMultiplication math engine', () => {
  it('validates tiling, distributive, and composite L-shape bounds with friendly messages', () => {
    expect(validateTilingDims('4', '7')).toEqual({ valid: true, value: { rows: 4, cols: 7 } });
    expect(validateTilingDims('1', '5').valid).toBe(false);
    expect(validateTilingDims('10', '5').valid).toBe(false);
    expect(validateTilingDims('abc', '5').valid).toBe(false);

    expect(validateDistributiveSplit('6', '8', '5')).toEqual({
      valid: true,
      value: { rows: 6, cols: 8, splitCol: 5 },
    });
    expect(validateDistributiveSplit('6', '8', '0').valid).toBe(false);
    expect(validateDistributiveSplit('6', '8', '8').valid).toBe(false);
    expect(validateDistributiveSplit('6', '2', '1').valid).toBe(false);

    expect(validateCompositeLShape('6', '7', '2', '3')).toEqual({
      valid: true,
      value: { outerRows: 6, outerCols: 7, cutRows: 2, cutCols: 3 },
    });
    expect(validateCompositeLShape('3', '7', '1', '2').valid).toBe(false);
    expect(validateCompositeLShape('6', '7', '5', '2').valid).toBe(false);
    expect(validateCompositeLShape('6', '7', '2', '6').valid).toBe(false);
  });

  it('computes exact tiling area, repeated addition, and perimeter', () => {
    const sol = solveTilingArea(4, 7);
    expect(sol.area).toBe(28);
    expect(sol.perimeter).toBe(22);
    expect(sol.sumTrap).toBe(11);
    expect(sol.repeatedAddition).toBe('7 + 7 + 7 + 7');
    expect(sol.equation).toBe('4 × 7 = 28');
    expect(sol.commutativeEquation).toBe('7 × 4 = 28');
  });

  it('preserves distributive split invariant leftArea + rightArea === rows * cols for all valid splits', () => {
    for (let rows = 2; rows <= 9; rows += 1) {
      for (let cols = 3; cols <= 9; cols += 1) {
        for (let split = 1; split < cols; split += 1) {
          const sol = solveDistributiveArea(rows, cols, split);
          expect(sol.leftCols + sol.rightCols).toBe(cols);
          expect(sol.leftArea + sol.rightArea).toBe(rows * cols);
          expect(sol.totalArea).toBe(rows * cols);
        }
      }
    }
  });

  it('verifies horizontal cut, vertical cut, and bounding-minus-cutout all match for every valid L-shape', () => {
    for (let oR = 4; oR <= 9; oR += 1) {
      for (let oC = 4; oC <= 9; oC += 1) {
        for (let cR = 1; cR <= oR - 2; cR += 1) {
          for (let cC = 1; cC <= oC - 2; cC += 1) {
            const sol = solveCompositeLShape(oR, oC, cR, cC);
            const expected = oR * oC - cR * cC;
            expect(sol.totalArea).toBe(expected);
            expect(sol.horizontal.sumArea).toBe(expected);
            expect(sol.vertical.sumArea).toBe(expected);
            expect(sol.horizontal.rectA.area + sol.horizontal.rectB.area).toBe(expected);
            expect(sol.vertical.rectA.area + sol.vertical.rectB.area).toBe(expected);
          }
        }
      }
    }
  });

  it('builds structured 4-step demos for presets', () => {
    for (const p of TILING_PRESETS) {
      const steps = buildTilingDemoSteps(solveTilingArea(p.rows, p.cols));
      expect(steps).toHaveLength(4);
      expect(steps[3].showAnswer).toBe(true);
    }
    const singleRowSteps = buildTilingDemoSteps({
      rows: 1,
      cols: 1,
      area: 1,
      perimeter: 4,
      sumTrap: 2,
      repeatedAddition: '1',
      equation: '1 × 1 = 1',
      commutativeEquation: '1 × 1 = 1',
    });
    expect(singleRowSteps[0].equationDisplay).toBe('1 row × 1 col');
    expect(singleRowSteps[1].equationDisplay).toBe('1 row = 1 sq unit');
    expect(singleRowSteps[3].equationDisplay).toBe('1 × 1 = 1 sq unit');
    for (const p of DISTRIBUTIVE_PRESETS) {
      const steps = buildDistributiveDemoSteps(solveDistributiveArea(p.rows, p.cols, p.splitCol));
      expect(steps).toHaveLength(4);
      expect(steps[3].showAnswer).toBe(true);
    }
    for (const p of COMPOSITE_PRESETS) {
      const steps = buildCompositeDemoSteps(
        solveCompositeLShape(p.outerRows, p.outerCols, p.cutRows, p.cutCols)
      );
      expect(steps).toHaveLength(4);
      expect(steps[1].cutMode).toBe('horizontal');
      expect(steps[2].cutMode).toBe('vertical');
    }
  });

  it('catches perimeter, addition, single-part, and L-shape cutout misconceptions', () => {
    // Tiling 4x7 = 28, perimeter = 22, sum = 11
    expect(getTilingFeedback('28', 4, 7).ok).toBe(true);
    expect(getTilingFeedback('22', 4, 7).kind).toBe('perimeter-trap');
    expect(getTilingFeedback('11', 4, 7).kind).toBe('addition-trap');
    expect(getTilingFeedback('24', 4, 7).kind).toBe('wrong');
    expect(getTilingFeedback('', 4, 7).kind).toBe('invalid');

    // Distributive 6x(5+3) = 48, left=30, right=18, perimeter=28, sum=14
    expect(getDistributiveFeedback('48', 6, 8, 5).ok).toBe(true);
    const singlePart = getDistributiveFeedback('30', 6, 8, 5);
    expect(singlePart.kind).toBe('single-part-trap');
    expect(singlePart.message).not.toContain('18');
    expect(getDistributiveFeedback('18', 6, 8, 5).kind).toBe('single-part-trap');
    const distPerim = getDistributiveFeedback('28', 6, 8, 5);
    expect(distPerim.kind).toBe('perimeter-trap');
    expect(distPerim.message).not.toContain('30');
    expect(distPerim.message).not.toContain('18');
    expect(getDistributiveFeedback('14', 6, 8, 5).kind).toBe('addition-trap');
    const distWrong = getDistributiveFeedback('40', 6, 8, 5);
    expect(distWrong.kind).toBe('wrong');
    expect(distWrong.message).toContain('(6 × 5) + (6 × 3)');
    expect(distWrong.message).not.toContain('= 30');
    expect(distWrong.message).not.toContain('= 18');

    // Composite 6x7 cut 2x3 => 42 - 6 = 36
    const lSol = solveCompositeLShape(6, 7, 2, 3);
    expect(getCompositeFeedback('36', lSol).ok).toBe(true);
    expect(getCompositeFeedback('42', lSol).kind).toBe('cutout-add-trap');
    expect(getCompositeFeedback('48', lSol).kind).toBe('cutout-add-trap');
    expect(getCompositeFeedback(String(lSol.horizontal.rectA.area), lSol).kind).toBe('single-part-trap');
    expect(getCompositeFeedback('26', lSol).kind).toBe('perimeter-trap');
  });

  it('generates valid sprint problems across all three topic filters', () => {
    const t = generateG3Unit2SprintProblem('tiling', () => 0.4);
    expect(t.kind).toBe('tiling');
    if (t.kind === 'tiling') {
      expect(t.answer).toBe(t.rows * t.cols);
    }

    const d = generateG3Unit2SprintProblem('distributive', () => 0.5);
    expect(d.kind).toBe('distributive');
    if (d.kind === 'distributive') {
      expect(d.splitCol).toBeGreaterThanOrEqual(1);
      expect(d.splitCol).toBeLessThan(d.cols);
      expect(d.answer).toBe(d.rows * d.cols);
    }

    const c = generateG3Unit2SprintProblem('composite', () => 0.3);
    expect(c.kind).toBe('composite');
    if (c.kind === 'composite') {
      expect(c.answer).toBe(c.outerRows * c.outerCols - c.cutRows * c.cutCols);
    }

    for (const filter of ['all', 'tiling', 'distributive', 'composite'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i += 1) {
        const p = generateG3Unit2SprintProblem(filter, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });

  it('builds a varied 6-problem worksheet covering tile-count, distributive-split, and l-shape', () => {
    const sheet1 = buildG3AreaMultiplicationWorksheet();
    const sheet2 = buildG3AreaMultiplicationWorksheet();

    expect(sheet1.problems).toHaveLength(6);
    expect(sheet1.columns).toBe(2);
    const prompts = sheet1.problems.map((p) => p.prompt);
    expect(new Set(prompts).size).toBe(6);

    const variants = sheet1.problems.map((p) =>
      p.visual.kind === 'g3-area-multiplication' ? p.visual.variant : null
    );
    expect(variants).toEqual([
      'tile-count',
      'tile-count',
      'distributive-split',
      'distributive-split',
      'l-shape',
      'l-shape',
    ]);

    for (const p of sheet1.problems) {
      expect(p.answer.trim().length).toBeGreaterThan(0);
      expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
    }

    const sig1 = sheet1.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    const sig2 = sheet2.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    const sig3 = buildG3AreaMultiplicationWorksheet()
      .problems.map((p) => `${p.prompt}::${p.answer}`)
      .join('||');
    expect(sig2 !== sig1 || sig3 !== sig1).toBe(true);
  });
});
