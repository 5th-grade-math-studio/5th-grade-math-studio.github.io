import { describe, expect, it } from 'vitest';
import {
  buildWholeMultiplyAlgoSteps,
  generateRandomWholeMultiply,
  getWholeMultiplyFeedback,
  getWholeMultiplyStepFeedback,
  solveWholeMultiply,
  validateWholeMultiply,
  type WholeMultiplyAlgoPlan,
  type WholeMultiplySolution,
} from './wholeMultiply.ts';

function digitsToNumber(aligned: Array<number | null>): number {
  const digits = aligned.filter((d): d is number => d !== null);
  return digits.length > 0 ? Number(digits.join('')) : 0;
}

function reconstructFromAlgoPlan(plan: WholeMultiplyAlgoPlan) {
  const { totalCols, hasTensPhase, steps } = plan;
  const onesRowAligned: Array<number | null> = new Array(totalCols).fill(null);
  const tensRowAligned: Array<number | null> = new Array(totalCols).fill(null);
  const sumAligned: Array<number | null> = new Array(totalCols).fill(null);
  const onesCarriesAligned: number[] = new Array(totalCols).fill(0);
  const tensCarriesAligned: number[] = new Array(totalCols).fill(0);
  const additionCarries: number[] = new Array(totalCols).fill(0);

  for (let idx = 0; idx < steps.length; idx++) {
    const step = steps[idx];
    expect(step.index).toBe(idx);

    if (step.phase === 'ones') {
      onesRowAligned[step.writeCol] = step.writeDigit;
      if (step.spillCol !== null) {
        onesRowAligned[step.spillCol] = step.spillDigit;
      }
      if (step.carryOut > 0) {
        expect(step.carryTargetCol).not.toBeNull();
        onesCarriesAligned[step.carryTargetCol!] = step.carryOut;
      }
    } else if (step.phase === 'tens') {
      tensRowAligned[step.writeCol] = step.writeDigit;
      if (step.spillCol !== null) {
        tensRowAligned[step.spillCol] = step.spillDigit;
      }
      if (step.carryOut > 0) {
        expect(step.carryTargetCol).not.toBeNull();
        tensCarriesAligned[step.carryTargetCol!] = step.carryOut;
      }
    } else {
      sumAligned[step.writeCol] = step.writeDigit;
      if (step.spillCol !== null) {
        sumAligned[step.spillCol] = step.spillDigit;
      }
      if (step.carryOut > 0) {
        expect(step.carryTargetCol).not.toBeNull();
        additionCarries[step.carryTargetCol!] = step.carryOut;
      }
    }
  }

  if (!hasTensPhase) {
    for (let c = 0; c < totalCols; c++) {
      sumAligned[c] = onesRowAligned[c];
    }
  }

  return {
    onesRowAligned,
    tensRowAligned,
    sumAligned,
    onesCarriesAligned,
    tensCarriesAligned,
    additionCarries,
    onesRowProduct: digitsToNumber(onesRowAligned),
    tensRowProduct: digitsToNumber(tensRowAligned),
    product: digitsToNumber(sumAligned),
  };
}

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

  it('computes column-aligned digit arrays and carries across key multi-digit cases', () => {
    const cases: Array<{
      a: number;
      b: number;
      totalCols: number;
      placeLabels: string[];
      aAligned: Array<number | null>;
      bAligned: Array<number | null>;
      onesRowAligned: Array<number | null>;
      tensRowAligned: Array<number | null>;
      sumAligned: Array<number | null>;
      onesCarriesAligned: number[];
      tensCarriesAligned: number[];
      additionCarries: number[];
    }> = [
      {
        a: 408,
        b: 35,
        totalCols: 5,
        placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
        aAligned: [null, null, 4, 0, 8],
        bAligned: [null, null, null, 3, 5],
        onesRowAligned: [null, 2, 0, 4, 0],
        tensRowAligned: [1, 2, 2, 4, 0],
        sumAligned: [1, 4, 2, 8, 0],
        onesCarriesAligned: [0, 0, 0, 4, 0],
        tensCarriesAligned: [0, 0, 0, 2, 0],
        additionCarries: [0, 0, 0, 0, 0],
      },
      {
        a: 86,
        b: 47,
        totalCols: 4,
        placeLabels: ['Th', 'H', 'T', 'O'],
        aAligned: [null, null, 8, 6],
        bAligned: [null, null, 4, 7],
        onesRowAligned: [null, 6, 0, 2],
        tensRowAligned: [3, 4, 4, 0],
        sumAligned: [4, 0, 4, 2],
        onesCarriesAligned: [0, 0, 4, 0],
        tensCarriesAligned: [0, 0, 2, 0],
        additionCarries: [1, 0, 0, 0],
      },
      {
        // Spill into thousands with zero orphan addition carry above blank cols
        a: 92,
        b: 11,
        totalCols: 4,
        placeLabels: ['Th', 'H', 'T', 'O'],
        aAligned: [null, null, 9, 2],
        bAligned: [null, null, 1, 1],
        onesRowAligned: [null, null, 9, 2],
        tensRowAligned: [null, 9, 2, 0],
        sumAligned: [1, 0, 1, 2],
        onesCarriesAligned: [0, 0, 0, 0],
        tensCarriesAligned: [0, 0, 0, 0],
        additionCarries: [0, 1, 0, 0],
      },
      {
        // b % 10 === 0 keeps right-aligned zeros in Row 1
        a: 34,
        b: 20,
        totalCols: 3,
        placeLabels: ['H', 'T', 'O'],
        aAligned: [null, 3, 4],
        bAligned: [null, 2, 0],
        onesRowAligned: [null, 0, 0],
        tensRowAligned: [6, 8, 0],
        sumAligned: [6, 8, 0],
        onesCarriesAligned: [0, 0, 0],
        tensCarriesAligned: [0, 0, 0],
        additionCarries: [0, 0, 0],
      },
      {
        // No carries at all
        a: 10,
        b: 11,
        totalCols: 3,
        placeLabels: ['H', 'T', 'O'],
        aAligned: [null, 1, 0],
        bAligned: [null, 1, 1],
        onesRowAligned: [null, 1, 0],
        tensRowAligned: [1, 0, 0],
        sumAligned: [1, 1, 0],
        onesCarriesAligned: [0, 0, 0],
        tensCarriesAligned: [0, 0, 0],
        additionCarries: [0, 0, 0],
      },
      {
        // Largest 3x2 product (98,901)
        a: 999,
        b: 99,
        totalCols: 5,
        placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
        aAligned: [null, null, 9, 9, 9],
        bAligned: [null, null, null, 9, 9],
        onesRowAligned: [null, 8, 9, 9, 1],
        tensRowAligned: [8, 9, 9, 1, 0],
        sumAligned: [9, 8, 9, 0, 1],
        onesCarriesAligned: [0, 0, 8, 8, 0],
        tensCarriesAligned: [0, 0, 8, 8, 0],
        additionCarries: [1, 1, 1, 0, 0],
      },
    ];

    for (const c of cases) {
      const sol = solveWholeMultiply(c.a, c.b);
      expect(sol.totalCols).toBe(c.totalCols);
      expect(sol.placeLabels).toEqual(c.placeLabels);
      expect(sol.aAligned).toEqual(c.aAligned);
      expect(sol.bAligned).toEqual(c.bAligned);
      expect(sol.onesRowAligned).toEqual(c.onesRowAligned);
      expect(sol.tensRowAligned).toEqual(c.tensRowAligned);
      expect(sol.sumAligned).toEqual(c.sumAligned);
      expect(sol.onesCarriesAligned).toEqual(c.onesCarriesAligned);
      expect(sol.tensCarriesAligned).toEqual(c.tensCarriesAligned);
      expect(sol.additionCarries).toEqual(c.additionCarries);
    }
  });

  it('supports 6-column HTh layout and 1-digit b (hasTensPhase === false) in buildWholeMultiplyAlgoSteps', () => {
    const base = solveWholeMultiply(999, 99);
    const sixColPlan = buildWholeMultiplyAlgoSteps({ ...base, a: 9999, b: 99, cells: [] });
    expect(sixColPlan.totalCols).toBe(6);
    expect(sixColPlan.hasTensPhase).toBe(true);
    const sixColRec = reconstructFromAlgoPlan(sixColPlan);
    expect(sixColRec.onesRowProduct).toBe(9999 * 9);
    expect(sixColRec.tensRowProduct).toBe(9999 * 90);
    expect(sixColRec.product).toBe(9999 * 99);

    for (const [a, b, expectedCarries] of [
      [24, 6, [0, 2, 0]],
      [408, 5, [0, 0, 4, 0]],
    ] as const) {
      const solStub: WholeMultiplySolution = {
        ...solveWholeMultiply(a, 11),
        a,
        b,
        onesRowProduct: a * b,
        tensDigit: 0,
        tensRowBase: 0,
        tensRowProduct: 0,
        product: a * b,
        cells: [],
      };
      const plan = buildWholeMultiplyAlgoSteps(solStub);
      expect(plan.hasTensPhase).toBe(false);
      expect(plan.steps).toHaveLength(String(a).length);
      expect(plan.steps.every((s) => s.phase === 'ones' && s.kind === 'multiply-digit')).toBe(true);
      expect(plan.steps.some((s) => s.kind === 'zero-placeholder' || s.kind === 'add-column')).toBe(false);

      const rec = reconstructFromAlgoPlan(plan);
      expect(rec.onesRowProduct).toBe(a * b);
      expect(rec.product).toBe(a * b);
      expect(rec.onesCarriesAligned).toEqual(expectedCarries);
      expect(rec.sumAligned).toEqual(rec.onesRowAligned);
    }
  });

  it('rejects out-of-range or non-integer factors in buildWholeMultiplyAlgoSteps', () => {
    const base = solveWholeMultiply(34, 26);
    const invalidCases: Array<[number, number]> = [
      [0, 26],
      [-5, 26],
      [34, 0],
      [34, -2],
      [34, 100],
      [34.5, 26],
      [34, 26.2],
    ];
    for (const [a, b] of invalidCases) {
      expect(() => buildWholeMultiplyAlgoSteps({ ...base, a, b })).toThrow();
    }
  });

  it('reconstructs rows, carries, products, and areaCellIdx from buildWholeMultiplyAlgoSteps', () => {
    const pairs: Array<[number, number]> = [
      [408, 35],
      [86, 47],
      [92, 11],
      [34, 20],
      [10, 11],
      [342, 26],
      [999, 99],
    ];

    for (const [a, b] of pairs) {
      const sol = solveWholeMultiply(a, b);
      const plan = buildWholeMultiplyAlgoSteps(sol);
      const rec = reconstructFromAlgoPlan(plan);

      expect(rec.onesRowAligned).toEqual(sol.onesRowAligned);
      expect(rec.tensRowAligned).toEqual(sol.tensRowAligned);
      expect(rec.sumAligned).toEqual(sol.sumAligned);
      expect(rec.onesCarriesAligned).toEqual(sol.onesCarriesAligned);
      expect(rec.tensCarriesAligned).toEqual(sol.tensCarriesAligned);
      expect(rec.additionCarries).toEqual(sol.additionCarries);
      expect(rec.onesRowProduct).toBe(sol.onesRowProduct);
      expect(rec.tensRowProduct).toBe(sol.tensRowProduct);
      expect(rec.product).toBe(sol.product);

      const aStr = String(a);
      const aStartCol = sol.totalCols - aStr.length;
      for (const step of plan.steps) {
        if (step.kind === 'zero-placeholder' || step.kind === 'add-column' || step.aDigit === 0 || step.multiplierDigit === 0) {
          expect(step.areaCellIdx).toBeNull();
        } else {
          expect(step.areaCellIdx).not.toBeNull();
          const cell = sol.cells[step.areaCellIdx!];
          expect(cell).toBeDefined();
          const expectedRowVal = step.phase === 'ones' ? step.multiplierDigit! : step.multiplierDigit! * 10;
          const digitOffset = step.aCol! - aStartCol;
          const expectedColVal = step.aDigit! * 10 ** (aStr.length - 1 - digitOffset);
          expect(cell.rowVal).toBe(expectedRowVal);
          expect(cell.colVal).toBe(expectedColVal);
        }
      }
    }
  });

  it('provides accurate step-level diagnostics without spoiling expectedInput', () => {
    const plan408 = buildWholeMultiplyAlgoSteps(solveWholeMultiply(408, 35));
    const plan86 = buildWholeMultiplyAlgoSteps(solveWholeMultiply(86, 47));
    const plan92 = buildWholeMultiplyAlgoSteps(solveWholeMultiply(92, 11));

    // Non-finite input
    expect(getWholeMultiplyStepFeedback(plan86.steps[0], Number.NaN)).toBe('Enter a whole number.');

    // Missing 0 placeholder
    const zeroPlaceholderStep = plan86.steps.find((s) => s.kind === 'zero-placeholder')!;
    expect(getWholeMultiplyStepFeedback(zeroPlaceholderStep, 1)).toContain('zero placeholder');
    expect(getWholeMultiplyStepFeedback(zeroPlaceholderStep, 24)).toContain('zero placeholder');

    // Forgot carry in multiplication (86 × 47: 7 × 8 + 4 = 60, forgot +4 -> 56)
    const multCarryStep = plan86.steps[1];
    expect(multCarryStep.carryIn).toBe(4);
    expect(multCarryStep.baseWithoutCarry).toBe(56);
    const forgotMultCarryFb = getWholeMultiplyStepFeedback(multCarryStep, 56);
    expect(forgotMultCarryFb).toContain('+4 carry');
    expect(forgotMultCarryFb).not.toContain('60');

    // 408 × 35 zero-middle carry traps (ones: 5 × 0 + 4 = 4; tens: 3 × 0 + 2 = 2)
    const onesZeroMid = plan408.steps[1];
    expect(onesZeroMid.aDigit).toBe(0);
    expect(onesZeroMid.carryIn).toBe(4);
    expect(getWholeMultiplyStepFeedback(onesZeroMid, 0)).toContain('+4 carry');
    expect(getWholeMultiplyStepFeedback(onesZeroMid, 5 + 4)).toContain('5 × 0 is 0');
    expect(getWholeMultiplyStepFeedback(onesZeroMid, 40)).toContain('Multiply 5 × 0 = 0 first, then add 4');

    const tensZeroMid = plan408.steps[5];
    expect(tensZeroMid.aDigit).toBe(0);
    expect(tensZeroMid.carryIn).toBe(2);
    expect(getWholeMultiplyStepFeedback(tensZeroMid, 0)).toContain('+2 carry');
    expect(getWholeMultiplyStepFeedback(tensZeroMid, 3 + 2)).toContain('3 × 0 is 0');
    expect(getWholeMultiplyStepFeedback(tensZeroMid, 20)).toContain('Multiply 3 × 0 = 0 first, then add 2');

    // Added instead of multiplied (86 × 47: 7 × 6 = 42, entered 13; 7 × 8 + 4 = 60, entered 19)
    expect(getWholeMultiplyStepFeedback(plan86.steps[0], 7 + 6)).toContain('multiply 7 × 6');
    expect(getWholeMultiplyStepFeedback(plan86.steps[1], 7 + 8 + 4)).toContain('multiply 7 × 8');

    // Forgot addition carry in add-column
    const addCarryStep86 = plan86.steps[plan86.steps.length - 1]; // 0 + 3 + 1 = 4
    expect(addCarryStep86.kind).toBe('add-column');
    expect(addCarryStep86.carryIn).toBe(1);
    const addCarryFb86 = getWholeMultiplyStepFeedback(addCarryStep86, addCarryStep86.baseWithoutCarry);
    expect(addCarryFb86).toContain('+1 carry');
    expect(addCarryFb86).not.toContain('4');

    const addCarryStep92 = plan92.steps[plan92.steps.length - 1]; // 0 + 9 + 1 = 10
    expect(addCarryStep92.kind).toBe('add-column');
    expect(addCarryStep92.carryIn).toBe(1);
    const addCarryFb92 = getWholeMultiplyStepFeedback(addCarryStep92, addCarryStep92.baseWithoutCarry);
    expect(addCarryFb92).toContain('+1 carry');
    expect(addCarryFb92).not.toContain('10');

    // Anti-spoiler sweep across 408 × 35, 86 × 47, 92 × 11
    const sampleWrongInputs = [0, 1, 2, 3, 5, 7, 9, 10, 11, 13, 14, 15, 19, 20, 24, 30, 34, 40, 42, 56, 60, 99];
    for (const plan of [plan408, plan86, plan92]) {
      for (const step of plan.steps) {
        if (step.expectedInput < 2) continue;
        // Skip zero-middle steps where carryIn literally equals expectedInput (e.g. 5*0 + 4 = 4 mentions "+4 carry")
        if (step.aDigit === 0 && step.carryIn === step.expectedInput) continue;
        for (const wrong of sampleWrongInputs) {
          if (wrong === step.expectedInput) continue;
          const fb = getWholeMultiplyStepFeedback(step, wrong);
          expect(
            fb.includes(String(step.expectedInput)),
            `Feedback "${fb}" spoiled expectedInput=${step.expectedInput} for ${plan.a}×${plan.b} step ${step.index} (wrong=${wrong})`
          ).toBe(false);
        }
      }
    }
  });
});
