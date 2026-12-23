import { describe, expect, it } from 'vitest';
import {
  compareDecimals,
  decimalsEqual,
  decomposeDecimal,
  getRoundingFeedback,
  parseDecimal,
  roundDecimal,
  shiftDecimalPowerOf10,
} from './decimalsPlaceValue.ts';

describe('decimalsPlaceValue engine', () => {
  it('parses valid decimals and rejects out-of-range inputs', () => {
    expect(parseDecimal('4.376')).toMatchObject({ valid: true, canonical: '4.376', scaledThousandths: 4376 });
    expect(parseDecimal('3.40')).toMatchObject({ valid: true, canonical: '3.4', rawNormalized: '3.40', scaledThousandths: 3400 });
    expect(parseDecimal('005.2')).toMatchObject({ valid: true, canonical: '5.2' });
    expect(parseDecimal('1000').valid).toBe(false);
    expect(parseDecimal('1.2345').valid).toBe(false);
    expect(parseDecimal('1.2.3').valid).toBe(false);
    expect(parseDecimal('.').valid).toBe(false);
  });

  it('decomposes decimal into place values, word form, and expanded forms', () => {
    const d = decomposeDecimal('4.376');
    expect(d.digits).toEqual({
      hundreds: null,
      tens: null,
      ones: 4,
      tenths: 3,
      hundredths: 7,
      thousandths: 6,
    });
    expect(d.wordForm).toBe('four and three hundred seventy-six thousandths');
    expect(d.expandedDecimal).toBe('4 + 0.3 + 0.07 + 0.006');
    expect(d.expandedFraction).toBe('4 × 1 + 3/10 + 7/100 + 6/1000');

    const z = decomposeDecimal('0.05');
    expect(z.wordForm).toBe('five hundredths');
  });

  it('shifts decimals by powers of 10 with zero float drift', () => {
    expect(shiftDecimalPowerOf10('0.47', 1)).toMatchObject({ valid: true, result: '4.7' });
    expect(shiftDecimalPowerOf10('0.3', 1)).toMatchObject({ valid: true, result: '3' });
    expect(shiftDecimalPowerOf10('0.1', 1)).toMatchObject({ valid: true, result: '1' });
    expect(shiftDecimalPowerOf10('45.6', -1)).toMatchObject({ valid: true, result: '4.56' });
    expect(shiftDecimalPowerOf10('340', -2)).toMatchObject({ valid: true, result: '3.4' });
    expect(shiftDecimalPowerOf10('0.05', 2)).toMatchObject({ valid: true, result: '5' });
    expect(shiftDecimalPowerOf10('500', 1).valid).toBe(false);
    expect(shiftDecimalPowerOf10('0.004', -1).valid).toBe(false);
  });

  it('compares decimals accurately and flags length traps', () => {
    const trap = compareDecimals('3.4', '3.38');
    expect(trap.relation).toBe('>');
    expect(trap.decidingPlace).toBe('tenths');
    expect(trap.isLengthTrap).toBe(true);
    expect(trap.alignedA.hundredths).toEqual({ digit: '0', isAnnexed: true });

    const eq = compareDecimals('0.6', '0.60');
    expect(eq.relation).toBe('=');
    expect(eq.decidingPlace).toBeNull();
    expect(eq.isLengthTrap).toBe(true);

    const th = compareDecimals('0.405', '0.45');
    expect(th.relation).toBe('<');
    expect(th.decidingPlace).toBe('hundredths');
  });

  it('rounds decimals including exact midpoints and carry-overs', () => {
    const r1 = roundDecimal('4.672', 'tenths');
    expect(r1).toMatchObject({
      lowerBound: '4.6',
      midpoint: '4.65',
      upperBound: '4.7',
      direction: 'up',
      roundedStr: '4.7',
    });

    const carry = roundDecimal('2.96', 'tenths');
    expect(carry).toMatchObject({
      lowerBound: '2.9',
      midpoint: '2.95',
      upperBound: '3.0',
      direction: 'up',
      roundedStr: '3.0',
    });

    const carry2 = roundDecimal('4.996', 'hundredths');
    expect(carry2).toMatchObject({
      lowerBound: '4.99',
      upperBound: '5.00',
      direction: 'up',
      roundedStr: '5.00',
    });

    const mid = roundDecimal('4.35', 'tenths');
    expect(mid).toMatchObject({
      isExactMidpoint: true,
      direction: 'up',
      roundedStr: '4.4',
    });

    expect(decimalsEqual('3.0', '3')).toBe(true);
    expect(decimalsEqual('4.60', '4.6')).toBe(true);
    expect(getRoundingFeedback(carry2, '4.100')).toContain('Carry-over');
  });

  it('does not mark leading whole-number padding as annexed trailing zeros', () => {
    const cmp = compareDecimals('12.4', '3.56');
    expect(cmp.alignedB.tens).toEqual({ digit: '', isAnnexed: false });
    expect(cmp.alignedA.hundredths).toEqual({ digit: '0', isAnnexed: true });
  });

  it('handles rounding to 1000.0 while keeping parseDecimal bounded to 999.999', () => {
    const r = roundDecimal('999.96', 'tenths');
    expect(r.roundedStr).toBe('1000.0');
    expect(r.upperBound).toBe('1000.0');
    expect(parseDecimal('1000').valid).toBe(false);
    expect(parseDecimal('1000.0').valid).toBe(false);

    expect(decimalsEqual('1000.0', '1000')).toBe(true);
    expect(decimalsEqual('1000.000', '1000.0')).toBe(true);
    expect(decimalsEqual('1000.001', '1000.001')).toBe(false);

    const rDown = roundDecimal('999.94', 'tenths');
    const fb = getRoundingFeedback(rDown, '1000.0');
    expect(fb).toContain('rounded up');
    expect(fb).not.toContain('999.9');
  });

  it('does not spoil exact rounded answer on opposite-bound feedback', () => {
    const rUp = roundDecimal('4.672', 'tenths');
    const fbUp = getRoundingFeedback(rUp, '4.6');
    expect(fbUp).toContain('round UP');
    expect(fbUp).not.toContain('4.7');

    const rDown = roundDecimal('4.621', 'tenths');
    const fbDown = getRoundingFeedback(rDown, '4.7');
    expect(fbDown).toContain('round DOWN');
    expect(fbDown).not.toContain('4.6');
  });
});
