import { describe, expect, it } from 'vitest';
import {
  buildMetricSteps,
  buildPowerShiftSteps,
  exactNumericStringsEqual,
  generateRandomMetricProblem,
  generateRandomPowerShift,
  getMetricFeedback,
  getMetricStepFeedback,
  getPowerOfTenFeedback,
  getPowerOfTenInfo,
  getPowerShiftFeedback,
  getPowerStepFeedback,
  getValidMetricTargets,
  METRIC_CHART_RULES,
  METRIC_PRESETS,
  shiftByPowerOfTen,
  solveCustomMetricConversion,
} from './powersOfTen.ts';

describe('powersOfTen engine', () => {
  it('computes exponent metadata accurately', () => {
    expect(getPowerOfTenInfo(3)).toEqual({
      exponent: 3,
      symbol: '10³',
      expanded: '10 × 10 × 10',
      valueStr: '1,000',
      valueNum: 1000,
    });
  });

  it('shifts decimals by powers of 10 with zero float drift', () => {
    expect(shiftByPowerOfTen('4.75', 'mul', 2).result).toBe('475');
    expect(shiftByPowerOfTen('32.4', 'div', 2).result).toBe('0.324');
    expect(shiftByPowerOfTen('0.06', 'mul', 3).result).toBe('60');
    expect(shiftByPowerOfTen('540', 'div', 3).result).toBe('0.54');
    expect(shiftByPowerOfTen('0.3', 'mul', 1).result).toBe('3');
  });

  it('validates all metric conversion presets exactly', () => {
    for (const p of METRIC_PRESETS) {
      const shifted = shiftByPowerOfTen(p.value, p.op, p.exponent);
      expect(exactNumericStringsEqual(shifted.result, p.result)).toBe(true);
    }
  });

  it('catches 10^3 = 30 and wrong-direction shift mistakes without spoiling answer', () => {
    expect(getPowerOfTenFeedback(1000, 3, 30)).toContain('NOT 10 × 3');
    const fb = getPowerOfTenFeedback(1000, 3, 99);
    expect(fb).toContain('3 zeros');
    expect(fb).not.toContain('1,000');
    const sol = shiftByPowerOfTen('4.75', 'mul', 2);
    expect(getPowerShiftFeedback(sol, '0.0475')).toContain('LEFT');
  });

  it('keeps generateRandomPowerShift within TTh..th bounds across many runs', () => {
    let prevKey: string | undefined;
    for (let i = 0; i < 200; i++) {
      const p = generateRandomPowerShift(prevKey);
      const key = `${p.input}-${p.op}-${p.exp}`;
      expect(key).not.toBe(prevKey);
      prevKey = key;

      const res = shiftByPowerOfTen(p.input, p.op, p.exp);
      expect(res.valid).toBe(true);

      const [inWhole = '0', inFrac = ''] = res.input.split('.');
      const [outWhole = '0', outFrac = ''] = res.result.split('.');
      expect(inWhole.length).toBeLessThanOrEqual(5);
      expect(inFrac.length).toBeLessThanOrEqual(3);
      expect(outWhole.length).toBeLessThanOrEqual(5);
      expect(outFrac.length).toBeLessThanOrEqual(3);
    }
  });

  it('diagnoses metric direction/shift errors and generates random problems', () => {
    const mCm = METRIC_PRESETS[0]; // 3.4 m -> 340 cm (mul 10^2)
    expect(getMetricFeedback(mCm, '0.034')).toContain('Wrong direction');
    expect(getMetricFeedback(mCm, '0.034')).toContain('shift digits LEFT');
    expect(getMetricFeedback(mCm, '34')).toContain('1 place');
    expect(getMetricFeedback(mCm, '34')).not.toContain('1 places');
    expect(getMetricFeedback(mCm, '34')).not.toContain('place(s)');
    expect(getMetricFeedback(mCm, '999')).toContain('shift every digit');
    expect(getMetricFeedback(mCm, '999')).not.toContain('shift the decimal');
    const p = generateRandomPowerShift();
    expect(shiftByPowerOfTen(p.input, p.op, p.exp).valid).toBe(true);
    const m = generateRandomMetricProblem(mCm.id);
    expect(m.id).not.toBe(mCm.id);
  });

  it('catches wrong-direction shifts regardless of leading zero formatting', () => {
    const sol = shiftByPowerOfTen('4.75', 'mul', 2);
    expect(getPowerShiftFeedback(sol, '.0475')).toContain('LEFT');
  });

  it('lists valid metric targets within 10^1..10^5 per unit family', () => {
    expect(getValidMetricTargets('km')).toEqual(['m', 'cm']);
    expect(getValidMetricTargets('m')).toEqual(['km', 'cm', 'mm']);
    expect(getValidMetricTargets('cm')).toEqual(['km', 'm', 'mm']);
    expect(getValidMetricTargets('mm')).toEqual(['m', 'cm']);
    expect(getValidMetricTargets('kg')).toEqual(['g']);
    expect(getValidMetricTargets('g')).toEqual(['kg']);
    expect(getValidMetricTargets('L')).toEqual(['mL']);
    expect(getValidMetricTargets('mL')).toEqual(['L']);
    expect(getValidMetricTargets('oz')).toEqual([]);
  });

  it('solves custom metric conversions with exact zero-float shift and validates bounds', () => {
    const kmToCm = solveCustomMetricConversion('1.2', 'km', 'cm');
    expect(kmToCm.valid).toBe(true);
    expect(kmToCm.preset?.op).toBe('mul');
    expect(kmToCm.preset?.exponent).toBe(5);
    expect(kmToCm.preset?.result).toBe('120000');

    const mmToM = solveCustomMetricConversion('45', 'mm', 'm');
    expect(mmToM.valid).toBe(true);
    expect(mmToM.preset?.op).toBe('div');
    expect(mmToM.preset?.exponent).toBe(3);
    expect(mmToM.preset?.result).toBe('0.045');

    const cmToMm = solveCustomMetricConversion('0.3', 'cm', 'mm');
    expect(cmToMm.valid).toBe(true);
    expect(cmToMm.preset?.result).toBe('3');

    const mlToL = solveCustomMetricConversion('250', 'ml', 'l');
    expect(mlToL.valid).toBe(true);
    expect(mlToL.preset?.fromUnit).toBe('mL');
    expect(mlToL.preset?.toUnit).toBe('L');
    expect(mlToL.preset?.result).toBe('0.25');

    // Rejects cross-family, identical units, >10^5, non-positive, and out-of-bounds
    expect(solveCustomMetricConversion('5', 'km', 'g').valid).toBe(false);
    expect(solveCustomMetricConversion('5', 'm', 'm').valid).toBe(false);
    expect(solveCustomMetricConversion('2', 'km', 'mm').valid).toBe(false);
    expect(solveCustomMetricConversion('0', 'm', 'cm').valid).toBe(false);
    expect(solveCustomMetricConversion('-3', 'm', 'cm').valid).toBe(false);
    expect(solveCustomMetricConversion('100', 'km', 'cm').valid).toBe(false); // 10,000,000 (> 6 digits)
    expect(solveCustomMetricConversion('1', 'mm', 'm').valid).toBe(true); // 0.001 (3 frac)
    expect(solveCustomMetricConversion('0.05', 'mm', 'm').valid).toBe(false); // 0.00005 (5 frac > 4)
  });

  it('provides 7 metric chart rules covering all valid shifts up to 10^5', () => {
    expect(METRIC_CHART_RULES).toHaveLength(7);
    expect(METRIC_CHART_RULES.map((r) => r.id)).toEqual([
      'km-m',
      'm-cm',
      'cm-mm',
      'm-mm',
      'km-cm',
      'kg-g',
      'L-mL',
    ]);
  });

  it('builds 3-step PowerShiftSteps and 2-step MetricSteps with non-spoiling feedback', () => {
    const sol = shiftByPowerOfTen('4.75', 'mul', 2);
    const pSteps = buildPowerShiftSteps(sol);
    expect(pSteps.map((s) => s.phase)).toEqual(['powerValue', 'direction', 'result']);
    expect(pSteps[0].expectedValue).toBe('100');
    expect(pSteps[1].expectedDirection).toBe('left');
    expect(pSteps[2].expectedValue).toBe('475');
    expect(getPowerStepFeedback(pSteps[0], sol, '20')).toContain('NOT 10 × 2');
    expect(getPowerStepFeedback(pSteps[0], sol, '15')).not.toContain('100');
    expect(getPowerStepFeedback(pSteps[2], sol, '0.0475')).toContain('LEFT');

    const custom = solveCustomMetricConversion('1.2', 'km', 'cm').preset!;
    const mSteps = buildMetricSteps(custom);
    expect(mSteps.map((s) => s.phase)).toEqual(['factor', 'result']);
    expect(mSteps[0].expectedFactorKey).toBe('mul-5');
    expect(mSteps[1].expectedValue).toBe('120000');
    expect(getMetricStepFeedback(mSteps[0], custom, 'div-5')).toContain('LARGER');
    expect(getMetricStepFeedback(mSteps[0], custom, 'mul-3')).toContain('Right operation');
    expect(getMetricStepFeedback(mSteps[1], custom, '12000')).toContain('4 places');
    expect(getMetricStepFeedback(mSteps[1], custom, '12000')).not.toContain('place(s)');

    const sol1 = shiftByPowerOfTen('1.8', 'mul', 1);
    expect(getPowerShiftFeedback(sol1, '99')).toContain('1 place');
    expect(getPowerShiftFeedback(sol1, '99')).not.toContain('1 places');
    expect(getPowerShiftFeedback(sol1, '99')).not.toContain('place(s)');

    const sol2 = shiftByPowerOfTen('4.75', 'mul', 2);
    expect(getPowerShiftFeedback(sol2, '99')).toContain('2 places');
    expect(getPowerShiftFeedback(sol2, '99')).not.toContain('place(s)');

    expect(buildPowerShiftSteps(sol1)[2].promptTitle).toContain('1 place ');
    expect(buildPowerShiftSteps(sol2)[2].promptTitle).toContain('2 places ');
    expect(buildMetricSteps(custom)[1].promptTip).toContain('5 places ');
  });
});
