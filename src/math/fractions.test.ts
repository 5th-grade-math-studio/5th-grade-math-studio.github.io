import { describe, expect, it } from 'vitest';
import {
  addFractions,
  compareFractions,
  divideFractions,
  formatFraction,
  formatMixed,
  fractionsEqual,
  gcd,
  lcm,
  multiplyFractions,
  parseFractionInput,
  simplifyFraction,
  toMixedNumber,
} from './fractions.ts';

describe('fractions exact engine', () => {
  it('computes gcd and lcm', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(7, 5)).toBe(1);
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(3, 5)).toBe(15);
  });

  it('simplifies, converts to mixed numbers, and formats', () => {
    expect(simplifyFraction({ num: 6, den: 8 })).toEqual({ num: 3, den: 4 });
    expect(simplifyFraction({ num: 0, den: 5 })).toEqual({ num: 0, den: 1 });
    expect(toMixedNumber({ num: 7, den: 3 })).toEqual({ whole: 2, num: 1, den: 3 });
    expect(formatMixed({ num: 7, den: 3 })).toBe('2 1/3');
    expect(formatMixed({ num: 6, den: 3 })).toBe('2');
    expect(formatMixed({ num: 2, den: 4 })).toBe('1/2');
    expect(formatFraction({ num: 6, den: 3 })).toBe('2');
  });

  it('checks equality, operations, and comparisons exactly', () => {
    expect(fractionsEqual({ num: 2, den: 4 }, { num: 3, den: 6 })).toBe(true);
    expect(fractionsEqual({ num: 2, den: 3 }, { num: 3, den: 4 })).toBe(false);
    expect(multiplyFractions({ num: 2, den: 3 }, { num: 3, den: 4 })).toEqual({ num: 1, den: 2 });
    expect(divideFractions({ num: 3, den: 1 }, { num: 1, den: 4 })).toEqual({ num: 12, den: 1 });
    expect(divideFractions({ num: 1, den: 4 }, { num: 3, den: 1 })).toEqual({ num: 1, den: 12 });
    expect(addFractions({ num: 1, den: 4 }, { num: 1, den: 6 })).toEqual({ num: 5, den: 12 });
    expect(compareFractions({ num: 2, den: 3 }, { num: 3, den: 5 })).toBe('>');
    expect(compareFractions({ num: 2, den: 4 }, { num: 1, den: 2 })).toBe('=');
  });

  it('parses whole, fraction, and mixed number inputs', () => {
    expect(parseFractionInput('3/4')).toEqual({ num: 3, den: 4 });
    expect(parseFractionInput('1 2/3')).toEqual({ num: 5, den: 3 });
    expect(parseFractionInput('7')).toEqual({ num: 7, den: 1 });
    expect(parseFractionInput('3/0')).toBeNull();
    expect(parseFractionInput('abc')).toBeNull();
  });

  it('handles negative mixed numbers and -0 edge cases without dropping sign or emitting -0', () => {
    const negZeroMixed = parseFractionInput('-0 1/2');
    expect(negZeroMixed).toEqual({ num: -1, den: 2 });

    const negZeroZero = parseFractionInput('-0 0/2');
    expect(negZeroZero).toEqual({ num: 0, den: 2 });
    expect(Object.is(negZeroZero?.num, 0)).toBe(true);

    const negZeroFrac = parseFractionInput('-0/2');
    expect(negZeroFrac).toEqual({ num: 0, den: 2 });
    expect(Object.is(negZeroFrac?.num, 0)).toBe(true);

    const negZeroInt = parseFractionInput('-0');
    expect(negZeroInt).toEqual({ num: 0, den: 1 });
    expect(Object.is(negZeroInt?.num, 0)).toBe(true);

    expect(parseFractionInput('-2 1/3')).toEqual({ num: -7, den: 3 });

    const mixedNegProper = toMixedNumber({ num: -1, den: 2 });
    expect(mixedNegProper).toEqual({ whole: 0, num: -1, den: 2 });
    expect(Object.is(mixedNegProper.whole, 0)).toBe(true);

    expect(toMixedNumber({ num: -7, den: 3 })).toEqual({ whole: -2, num: 1, den: 3 });
    expect(toMixedNumber({ num: 0, den: 3 })).toEqual({ whole: 0, num: 0, den: 1 });

    expect(formatMixed({ num: -1, den: 2 })).toBe('-1/2');
    expect(formatMixed({ num: -7, den: 3 })).toBe('-2 1/3');
    expect(formatMixed({ num: -6, den: 3 })).toBe('-2');
    expect(formatMixed({ num: 0, den: 3 })).toBe('0');
  });
});
