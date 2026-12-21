import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  compareDecimals,
  parseDecimal,
  roundDecimal,
  shiftDecimalPowerOf10,
  type RoundingTarget,
} from '../../math/decimalsPlaceValue.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDecimalStr(maxWhole: number, fracDigits: 1 | 2 | 3): string {
  const whole = randInt(0, maxWhole);
  const rawFrac = randInt(1, 10 ** fracDigits - 1);
  const fracPadded = String(rawFrac).padStart(fracDigits, '0').replace(/0+$/, '');
  return fracPadded ? `${whole}.${fracPadded}` : String(whole);
}

function buildShiftProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  const shifts: Array<-2 | -1 | 1 | 2> = [-2, -1, 1, 2];
  for (let attempt = 0; attempt < 80; attempt++) {
    const shift = pick(shifts);
    // Keep input & output strictly inside H..th (max 999.999, min 0.001)
    const whole = shift > 0 ? randInt(0, 9) : randInt(1, 99);
    const fracLen: 1 | 2 = shift < 0 ? 1 : pick([1, 2]);
    const fracNum = randInt(1, 10 ** fracLen - 1);
    const fracStr = String(fracNum).padStart(fracLen, '0').replace(/0+$/, '');
    const candidate = fracStr ? `${whole}.${fracStr}` : `${whole}.${randInt(1, 9)}`;
    const parsed = parseDecimal(candidate);
    if (!parsed.valid || parsed.scaledThousandths === 0) continue;

    const res = shiftDecimalPowerOf10(parsed.canonical, shift);
    if (!res.valid) continue;
    const key = `shift|${parsed.canonical}|${shift}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    return {
      id,
      prompt: `Find ${parsed.canonical} ${res.factorLabel} using the place-value chart.`,
      answer: res.result,
      stepsSummary: `${res.directionLabel}: ${parsed.canonical} ${res.factorLabel} = ${res.result}.`,
      visual: {
        kind: 'decimals-place-value',
        variant: 'shift',
        a: parsed.canonical,
        shiftLabel: `${res.factorLabel} (${res.directionLabel})`,
      },
    };
  }

  const fallback = shiftDecimalPowerOf10('3.45', 1);
  return {
    id,
    prompt: `Find 3.45 ${fallback.factorLabel} using the place-value chart.`,
    answer: fallback.result,
    stepsSummary: `${fallback.directionLabel}: 3.45 ${fallback.factorLabel} = ${fallback.result}.`,
    visual: {
      kind: 'decimals-place-value',
      variant: 'shift',
      a: '3.45',
      shiftLabel: `${fallback.factorLabel} (${fallback.directionLabel})`,
    },
  };
}

function buildCompareProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 80; attempt++) {
    // PrintDecimalsPlaceValue compare table has O . t h th (single-digit whole 0..9)
    const whole = randInt(0, 9);
    const d1 = randInt(1, 9);
    const d2 = randInt(0, 9);
    const d3 = randInt(1, 9);
    const kind = attempt % 3;
    let a = '';
    let b = '';

    if (kind === 0) {
      // Length trap: e.g. 3.4 vs 3.38 or 2.5 vs 2.495
      const altT = d1 === 9 ? 8 : Math.random() < 0.5 ? d1 - 1 : d1 + 1;
      a = `${whole}.${d1}`;
      b = `${whole}.${altT}${d2}${Math.random() < 0.5 ? d3 : ''}`;
    } else if (kind === 1) {
      // Trailing-zero equivalence: e.g. 4.6 vs 4.60
      a = `${whole}.${d1}${d2 || ''}`;
      b = `${a}${a.includes('.') && a.split('.')[1].length === 1 ? '00'.slice(0, randInt(1, 2)) : '0'}`;
      if (b.split('.')[1].length > 3) b = `${whole}.${d1}0`;
    } else {
      // Same tenths, different hundredths/thousandths
      a = `${whole}.${d1}${d2}`;
      b = `${whole}.${d1}${d2 === 9 ? 8 : d2 + 1}${d3}`;
    }

    if (Math.random() < 0.5) [a, b] = [b, a];
    const pa = parseDecimal(a);
    const pb = parseDecimal(b);
    if (!pa.valid || !pb.valid) continue;
    const key = `cmp|${pa.rawNormalized}|${pb.rawNormalized}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const cmp = compareDecimals(a, b);
    return {
      id,
      prompt: `Compare ${cmp.aRaw} and ${cmp.bRaw} (<, =, or >).`,
      answer: `${cmp.aRaw} ${cmp.relation} ${cmp.bRaw}`,
      stepsSummary: cmp.explanation,
      visual: {
        kind: 'decimals-place-value',
        variant: 'compare',
        a: cmp.aRaw,
        b: cmp.bRaw,
      },
    };
  }

  const cmp = compareDecimals('3.4', '3.38');
  return {
    id,
    prompt: 'Compare 3.4 and 3.38 (<, =, or >).',
    answer: `3.4 ${cmp.relation} 3.38`,
    stepsSummary: cmp.explanation,
    visual: {
      kind: 'decimals-place-value',
      variant: 'compare',
      a: '3.4',
      b: '3.38',
    },
  };
}

function buildRoundProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  const targets: RoundingTarget[] = ['ones', 'tenths', 'hundredths'];
  for (let attempt = 0; attempt < 80; attempt++) {
    const target = pick(targets);
    const val =
      target === 'ones'
        ? randomDecimalStr(24, pick([1, 2]))
        : target === 'tenths'
          ? randomDecimalStr(15, pick([2, 3]))
          : randomDecimalStr(9, 3);
    const p = parseDecimal(val);
    if (!p.valid) continue;
    // Ensure enough digits so rounding is meaningful
    if (target === 'tenths' && p.fracPart.length < 2) continue;
    if (target === 'hundredths' && p.fracPart.length < 3) continue;

    const key = `rnd|${p.rawNormalized}|${target}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const res = roundDecimal(p.rawNormalized, target);
    return {
      id,
      prompt: `Round ${res.input} to the nearest ${res.targetLabel}.`,
      answer: res.roundedStr,
      stepsSummary: res.explanation,
      visual: {
        kind: 'decimals-place-value',
        variant: 'round',
        a: res.input,
        roundTarget: res.targetLabel,
        lower: res.lowerBound,
        mid: res.midpoint,
        upper: res.upperBound,
      },
    };
  }

  const res = roundDecimal('4.672', 'tenths');
  return {
    id,
    prompt: 'Round 4.672 to the nearest Tenths.',
    answer: res.roundedStr,
    stepsSummary: res.explanation,
    visual: {
      kind: 'decimals-place-value',
      variant: 'round',
      a: res.input,
      roundTarget: res.targetLabel,
      lower: res.lowerBound,
      mid: res.midpoint,
      upper: res.upperBound,
    },
  };
}

export function buildDecimalsPlaceValueWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  // 8 freshly randomized problems across shift (3), compare (3), and round (2)
  const builders: Array<(id: number) => WorksheetProblem> = [
    (id) => buildShiftProblem(id, usedKeys),
    (id) => buildCompareProblem(id, usedKeys),
    (id) => buildRoundProblem(id, usedKeys),
    (id) => buildShiftProblem(id, usedKeys),
    (id) => buildCompareProblem(id, usedKeys),
    (id) => buildRoundProblem(id, usedKeys),
    (id) => buildShiftProblem(id, usedKeys),
    (id) => buildCompareProblem(id, usedKeys),
  ];

  const problems = builders.map((fn, idx) => fn(idx + 1));

  return {
    title: 'Decimal Place Value, Compare & Round',
    subtitle: 'Unit 5 · 5.NBT.A.1, 5.NBT.A.3 & 5.NBT.A.4',
    directions:
      'Shift digits across the place-value chart for ×/÷ powers of 10, compare decimals left to right, and use the midpoint on the number line to round.',
    columns: 2,
    problems,
  };
}
