import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { getPowerOfTenInfo, shiftByPowerOfTen } from '../../math/powersOfTen.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Ensures both original value and shifted result fit strictly inside TTh..th (max 5 whole digits, max 3 frac digits) */
function fitsPowerTable(numStr: string): boolean {
  const [intPart = '0', fracPart = ''] = numStr.split('.');
  return intPart.length <= 5 && fracPart.length <= 3;
}

const METRIC_FAMILIES: Array<{
  op: 'mul' | 'div';
  exponent: 2 | 3;
  fromUnit: string;
  toUnit: string;
  note: string;
}> = [
  { op: 'mul', exponent: 2, fromUnit: 'm', toUnit: 'cm', note: '1 m = 100 cm (× 10²)' },
  { op: 'div', exponent: 2, fromUnit: 'cm', toUnit: 'm', note: '100 cm = 1 m (÷ 10²)' },
  { op: 'mul', exponent: 3, fromUnit: 'km', toUnit: 'm', note: '1 km = 1,000 m (× 10³)' },
  { op: 'div', exponent: 3, fromUnit: 'g', toUnit: 'kg', note: '1,000 g = 1 kg (÷ 10³)' },
  { op: 'mul', exponent: 3, fromUnit: 'L', toUnit: 'mL', note: '1 L = 1,000 mL (× 10³)' },
];

export function buildPowersOfTenWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  const problems: WorksheetProblem[] = [];

  // 8 freshly randomized problems (6 pure ×/÷ 10^1..10^3 + 2 metric conversions), all bounded to TTh..th
  for (let i = 0; i < 8; i++) {
    const isMetric = i === 3 || i === 7;
    let built: WorksheetProblem | null = null;

    for (let attempt = 0; attempt < 100; attempt++) {
      let op: 'mul' | 'div';
      let exp: 1 | 2 | 3;
      let metricFam: (typeof METRIC_FAMILIES)[number] | undefined;

      if (isMetric) {
        metricFam = pick(METRIC_FAMILIES);
        op = metricFam.op;
        exp = metricFam.exponent;
      } else {
        op = i % 2 === 0 ? 'mul' : 'div';
        exp = pick([1, 2, 3]);
      }

      let value = '';
      if (op === 'mul') {
        // Bound whole part so multiplying by 10^exp stays <= 99,999 (5 digits)
        const maxWhole = exp === 3 ? 99 : exp === 2 ? 99 : 999;
        const w = randInt(0, maxWhole);
        const fLen = pick([1, 2]);
        const f = randInt(1, 10 ** fLen - 1);
        const fTrim = String(f).padStart(fLen, '0').replace(/0+$/, '');
        value = fTrim ? `${w}.${fTrim}` : `${w}.${randInt(1, 9)}`;
        if (w === 0 && exp === 1) value = `0.0${randInt(1, 9)}`;
      } else {
        // Bound frac part so dividing by 10^exp stays within 3 decimal places (thousandths)
        if (exp === 3) {
          value = String(randInt(1, 99) * 10 + randInt(1, 9));
          if (Math.random() < 0.5) value = String(randInt(100, 9999));
        } else if (exp === 2) {
          value = Math.random() < 0.5 ? `${randInt(1, 99)}.${randInt(1, 9)}` : String(randInt(10, 999));
        } else {
          value = `${randInt(1, 99)}.${randInt(1, 9)}${Math.random() < 0.4 ? randInt(1, 9) : ''}`;
        }
      }

      const sol = shiftByPowerOfTen(value, op, exp);
      if (!sol.valid) continue;
      if (!fitsPowerTable(sol.input) || !fitsPowerTable(sol.result)) continue;

      const key = `${op}|${sol.input}|${exp}|${metricFam?.fromUnit ?? ''}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);

      const info = getPowerOfTenInfo(exp);
      const opSym = op === 'mul' ? '×' : '÷';

      built = {
        id: i + 1,
        prompt: metricFam
          ? `Convert ${sol.input} ${metricFam.fromUnit} to ${metricFam.toUnit} (${sol.input} ${opSym} ${info.symbol}).`
          : `Evaluate ${sol.input} ${opSym} ${info.symbol} (${info.valueStr}).`,
        answer: metricFam ? `${sol.result} ${metricFam.toUnit}` : sol.result,
        stepsSummary: `${sol.narration}${metricFam ? ` (${metricFam.note})` : ''}`,
        visual: {
          kind: 'powers-of-ten',
          value: sol.input,
          op,
          exponent: exp,
          metricNote: metricFam ? metricFam.note : `${opSym} ${info.symbol} = ${opSym} ${info.valueStr}`,
        },
      };
      break;
    }

    if (built) {
      problems.push(built);
    } else {
      const sol = shiftByPowerOfTen('4.75', 'mul', 2);
      problems.push({
        id: i + 1,
        prompt: 'Evaluate 4.75 × 10² (100).',
        answer: sol.result,
        stepsSummary: sol.narration,
        visual: {
          kind: 'powers-of-ten',
          value: '4.75',
          op: 'mul',
          exponent: 2,
          metricNote: '× 10² = × 100',
        },
      });
    }
  }

  return {
    title: 'Powers of 10 & Metric Shifts',
    subtitle: 'Unit 5 · 5.NBT.A.2 & 5.MD.A.1',
    directions:
      'Shift every digit LEFT when multiplying by 10ⁿ or RIGHT when dividing by 10ⁿ. Keep the decimal point fixed and write zeros in any empty place.',
    columns: 2,
    problems,
  };
}
