import { describe, expect, it } from 'vitest';
import {
  generateRandomWholeMultiply,
  getWholeMultiplyFeedback,
  solveWholeMultiply,
  validateWholeMultiply,
} from './wholeMultiply.ts';

describe('wholeMultiply engine', () => {
  it('validates 2-digit and 3-digit × 2-digit bounds', () => {
    expect(validateWholeMultiply(34, 26).valid).toBe(true);
    expect(validateWholeMultiply(342, 26).valid).toBe(true);
    expect(validateWholeMultiply(9, 26).valid).toBe(false);
    expect(validateWholeMultiply(34, 100).valid).toBe(false);
  });

  it('computes area model partial products and standard algorithm rows for 342 × 26', () => {
    const sol = solveWholeMultiply(342, 26);
    expect(sol.colParts.map((p) => p.value)).toEqual([300, 40, 2]);
    expect(sol.rowParts.map((p) => p.value)).toEqual([20, 6]);
    expect(sol.onesRowProduct).toBe(2052);
    expect(sol.tensRowProduct).toBe(6840);
    expect(sol.product).toBe(8892);
    const cellSum = sol.cells.reduce((acc, c) => acc + c.product, 0);
    expect(cellSum).toBe(8892);
  });

  it('handles zero placeholder inside multiplicand (408 × 35)', () => {
    const sol = solveWholeMultiply(408, 35);
    expect(sol.colParts.map((p) => p.value)).toEqual([400, 8]);
    expect(sol.product).toBe(14280);
  });

  it('detects missing tens zero placeholder in diagnostic feedback without spoiling expected product', () => {
    const fb = getWholeMultiplyFeedback(6840, 684, true);
    expect(fb).toContain('zero placeholder');
    expect(fb).not.toContain('6,840');
    expect(fb).not.toContain('6840');
  });

  it('generates valid random problems', () => {
    for (let i = 0; i < 10; i++) {
      const p2 = generateRandomWholeMultiply('2x2');
      expect(validateWholeMultiply(p2.a, p2.b).valid).toBe(true);
      const p3 = generateRandomWholeMultiply('3x2');
      expect(validateWholeMultiply(p3.a, p3.b).valid).toBe(true);
    }
  });
});
