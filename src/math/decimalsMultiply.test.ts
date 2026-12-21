import { describe, expect, it } from 'vitest';
import {
  generateMultiplyProblem,
  getMultiplyDiagnosticFeedback,
  solveAreaModelMultiply,
  solveOverlapMultiply,
  validateMultiplyProblem,
} from './decimalsMultiply.ts';

describe('decimalsMultiply engine', () => {
  it('validates factor bounds cleanly', () => {
    expect(validateMultiplyProblem('0.4', '0.6').valid).toBe(true);
    expect(validateMultiplyProblem('2.4', '1.3').valid).toBe(true);
    expect(validateMultiplyProblem('3.25', '4').valid).toBe(true);
    expect(validateMultiplyProblem('0', '4').valid).toBe(false);
    expect(validateMultiplyProblem('1.234', '2').valid).toBe(false);
  });

  it('computes 10x10 overlap grid including zero placeholder 0.3 × 0.2 = 0.06', () => {
    const o1 = solveOverlapMultiply(4, 6);
    expect(o1.overlapSquares).toBe(24);
    expect(o1.productStr).toBe('0.24');

    const o2 = solveOverlapMultiply(3, 2);
    expect(o2.overlapSquares).toBe(6);
    expect(o2.productStr).toBe('0.06');
    expect(o2.narration).toContain('zero placeholder');
  });

  it('builds exact area model partial products for 2.4 × 1.3 and 3.25 × 4', () => {
    const m1 = solveAreaModelMultiply('2.4', '1.3');
    expect(m1.productStr).toBe('3.12');
    expect(m1.wholeShortcutProduct).toBe(312);
    expect(m1.totalPlaces).toBe(2);
    expect(m1.cells.map((c) => c.productStr)).toEqual(['2', '0.6', '0.4', '0.12']);

    const m2 = solveAreaModelMultiply('3.25', '4');
    expect(m2.productStr).toBe('13.00');
    expect(m2.productCompact).toBe('13');
    expect(m2.cells.map((c) => c.productStr)).toEqual(['12', '0.8', '0.2']);
  });

  it('detects decimal-point misplacement in diagnostic feedback', () => {
    expect(getMultiplyDiagnosticFeedback('0.24', '2.4', 2)).toContain('decimal point');
    expect(getMultiplyDiagnosticFeedback('0.06', '0.6', 2)).toContain('decimal point');
    expect(getMultiplyDiagnosticFeedback('3.12', '31.2', 2)).toContain('2 decimal places');
  });

  it('generates valid overlap and area problems', () => {
    for (let i = 0; i < 15; i++) {
      const p = generateMultiplyProblem({ model: 'mixed' });
      expect(validateMultiplyProblem(p.a, p.b).valid).toBe(true);
    }
  });
});
