import { describe, expect, it } from 'vitest';
import type { WorksheetVisual } from '../components/worksheet/types.ts';
import { worksheetVisualToPdfWorkspace } from './printWorkspace.ts';

describe('printWorkspace decimals-divide regression', () => {
  it('REGRESSION BUG: preserves shifted/annexed box digits instead of raw visual.dividend when mapping decimals-divide', () => {
    // 4.4 ÷ 8 annexes a trailing 0 in the 3rd box: boxes = ['4', '4', '0'] with decimal after box 0
    const annexedZeroVisual: WorksheetVisual = {
      kind: 'decimals-divide',
      dividend: '4.4',
      divisor: '8',
      boxes: [
        { label: 'O', digit: '4', decimalAfter: true },
        { label: 't', digit: '4', decimalAfter: false },
        { label: 'h', digit: '0', decimalAfter: false },
      ],
    };
    const annexedWs = worksheetVisualToPdfWorkspace(annexedZeroVisual);
    expect(annexedWs?.kind).toBe('decimals-divide');
    if (annexedWs?.kind === 'decimals-divide') {
      expect(annexedWs.digits).toBe(3);
      expect(annexedWs.decimalAfterBoxIndex).toBe(0);
      expect(annexedWs.dividendStr.replace(/[^0-9]/g, '')).toBe('440');
    }

    // 0.35 ÷ 0.25 shifts ×100 to 35 ÷ 25 and annexes 0 -> boxes = ['3', '5', '0'] with decimal after box 1
    const shiftedVisual: WorksheetVisual = {
      kind: 'decimals-divide',
      dividend: '0.35',
      divisor: '25',
      boxes: [
        { label: 'T', digit: '3', decimalAfter: false },
        { label: 'O', digit: '5', decimalAfter: true },
        { label: 't', digit: '0', decimalAfter: false },
      ],
      shiftHint: 'Multiply both by 100: 35 ÷ 25',
    };
    const shiftedWs = worksheetVisualToPdfWorkspace(shiftedVisual);
    expect(shiftedWs?.kind).toBe('decimals-divide');
    if (shiftedWs?.kind === 'decimals-divide') {
      expect(shiftedWs.digits).toBe(3);
      expect(shiftedWs.decimalAfterBoxIndex).toBe(1);
      expect(shiftedWs.dividendStr.replace(/[^0-9]/g, '')).toBe('350');
    }
  });
});
