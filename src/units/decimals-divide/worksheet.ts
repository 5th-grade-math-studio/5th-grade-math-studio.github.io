import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { solveDecimalDivision, validateDecimalDivision } from '../../math/decimalsDivide.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatFromScaled(scaled: number, places: 0 | 1 | 2): string {
  if (places === 0) return String(scaled);
  const str = String(scaled).padStart(places + 1, '0');
  const i = str.slice(0, str.length - places);
  const f = str.slice(str.length - places).replace(/0+$/, '');
  return f ? `${i}.${f}` : i;
}

function buildDivProblem(id: number, isDecimalDivisor: boolean, usedKeys: Set<string>): WorksheetProblem {
  const wholeDivisors = [2, 3, 4, 5, 6, 8, 9] as const;
  const decimalDivisors: Array<{ str: string; intVal: number; places: 1 | 2 }> = [
    { str: '0.3', intVal: 3, places: 1 },
    { str: '0.4', intVal: 4, places: 1 },
    { str: '0.5', intVal: 5, places: 1 },
    { str: '0.6', intVal: 6, places: 1 },
    { str: '0.8', intVal: 8, places: 1 },
    { str: '1.2', intVal: 12, places: 1 },
    { str: '1.5', intVal: 15, places: 1 },
    { str: '0.25', intVal: 25, places: 2 },
  ];

  for (let attempt = 0; attempt < 120; attempt++) {
    let dividendStr = '';
    let divisorStr = '';

    if (!isDecimalDivisor) {
      const divisor = pick(wholeDivisors);
      // Quotient scaled by 100 (e.g. 0.24 to 3.95)
      const qScaled = randInt(22, 385);
      if (qScaled % 10 === 0 && attempt % 3 !== 0) continue;
      const divScaled = qScaled * divisor;
      dividendStr = formatFromScaled(divScaled, 2);
      divisorStr = String(divisor);
    } else {
      const dMeta = pick(decimalDivisors);
      // Quotient scaled by 10 (e.g. 1.2 to 9.8)
      const qTenths = dMeta.places === 2 ? randInt(12, 36) : randInt(12, 95);
      if (qTenths % 10 === 0) continue;
      // dividend = (qTenths / 10) * (dMeta.intVal / 10^dMeta.places)
      const totalPlaces = (1 + dMeta.places) as 2 | 3;
      const rawProd = qTenths * dMeta.intVal;
      if (totalPlaces === 3) {
        if (rawProd % 10 !== 0) continue; // keep within hundredths
        dividendStr = formatFromScaled(rawProd / 10, 2);
      } else {
        dividendStr = formatFromScaled(rawProd, 2);
      }
      divisorStr = dMeta.str;
    }

    if (!validateDecimalDivision(dividendStr, divisorStr).valid) continue;
    const sol = solveDecimalDivision(dividendStr, divisorStr);
    if (sol.boxes.length < 2 || sol.boxes.length > 5) continue;

    const key = `${sol.originalDividendStr}|${sol.originalDivisorStr}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const boxList = sol.boxes.map((b, idx) => ({
      label: b.shortLabel,
      digit: String(b.originalDigit),
      decimalAfter: sol.decimalAfterBoxIndex === idx,
    }));

    const shiftHint = sol.needsShift
      ? `Multiply both by ${sol.shiftFactor}: ${sol.shiftedDividendStr} ÷ ${sol.shiftedDivisor}`
      : undefined;

    return {
      id,
      prompt: `Divide ${sol.originalDividendStr} ÷ ${sol.originalDivisorStr}.`,
      answer: sol.quotientCompact,
      stepsSummary: `${
        sol.needsShift
          ? `Shift ×${sol.shiftFactor} → ${sol.shiftedDividendStr} ÷ ${sol.shiftedDivisor}. `
          : ''
      }Box digits: ${sol.boxes
        .map((b) => `${b.placeLabel} ${b.workingValue}÷${sol.shiftedDivisor}=${b.quotientDigit} r${b.remainder}`)
        .join(', ')}. Check: ${sol.multiplicationCheck}.`,
      visual: {
        kind: 'decimals-divide',
        dividend: sol.originalDividendStr,
        divisor: String(sol.shiftedDivisor),
        boxes: boxList,
        shiftHint,
      },
    };
  }

  const sol = solveDecimalDivision('7.68', '4');
  return {
    id,
    prompt: 'Divide 7.68 ÷ 4.',
    answer: sol.quotientCompact,
    stepsSummary: `Check: ${sol.multiplicationCheck}.`,
    visual: {
      kind: 'decimals-divide',
      dividend: sol.originalDividendStr,
      divisor: String(sol.shiftedDivisor),
      boxes: sol.boxes.map((b, idx) => ({
        label: b.shortLabel,
        digit: String(b.originalDigit),
        decimalAfter: sol.decimalAfterBoxIndex === idx,
      })),
    },
  };
}

export function buildDecimalsDivideWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  // 6 freshly randomized problems: 3 ÷ Whole + 3 ÷ Decimal
  const problems: WorksheetProblem[] = [
    buildDivProblem(1, false, usedKeys),
    buildDivProblem(2, false, usedKeys),
    buildDivProblem(3, false, usedKeys),
    buildDivProblem(4, true, usedKeys),
    buildDivProblem(5, true, usedKeys),
    buildDivProblem(6, true, usedKeys),
  ];

  return {
    title: 'Decimal Box Division',
    subtitle: 'Unit 6 · 5.NBT.B.7',
    directions:
      'When dividing by a decimal, shift both numbers by ×10 or ×100 first. Float the decimal point straight up above the boxes, divide box by box, and carry leftovers right.',
    columns: 2,
    problems,
  };
}
