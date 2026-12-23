import { describe, expect, it } from 'vitest';
import {
  exactNumericStringsEqual,
  generateRandomMetricProblem,
  generateRandomPowerShift,
  getMetricFeedback,
  getPowerOfTenFeedback,
  getPowerOfTenInfo,
  getPowerShiftFeedback,
  METRIC_PRESETS,
  shiftByPowerOfTen,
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
    expect(getMetricFeedback(mCm, '34')).toContain('1 place(s)');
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
});
