import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  addTenthsAndHundredths,
  compareHundredthsDecimals,
  compareWholeNumbers,
  decomposeWhole,
  formatWholeComma,
  roundWholeNumber,
  type RoundPlace,
} from '../../math/g4PlaceValueDecimals.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildPlaceValueBuildProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 60; attempt++) {
    const useZeroTrap = attempt % 2 === 0;
    const hth = Math.random() < 0.5 ? randInt(1, 9) : 0;
    const tth = randInt(1, 9);
    const th = useZeroTrap ? 0 : randInt(1, 9);
    const h = randInt(1, 9);
    const t = useZeroTrap ? 0 : randInt(1, 9);
    const o = randInt(1, 9);
    const value = hth * 100_000 + tth * 10_000 + th * 1_000 + h * 100 + t * 10 + o;

    const key = `pv-build-${value}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const decomp = decomposeWhole(value);
    return {
      id,
      prompt: `Write in standard form: ${decomp.expandedForm}`,
      answer: decomp.formatted,
      stepsSummary: `Place each value in HTh–O with 0s in empty spots: ${decomp.formatted} (${decomp.wordForm}).`,
      visual: {
        kind: 'g4-place-value-decimals',
        variant: 'place-value',
        value: '',
      },
    };
  }

  const fallback = decomposeWhole(40_506);
  return {
    id,
    prompt: `Write in standard form: ${fallback.expandedForm}`,
    answer: fallback.formatted,
    stepsSummary: `${fallback.expandedForm} = ${fallback.formatted}.`,
    visual: {
      kind: 'g4-place-value-decimals',
      variant: 'place-value',
      value: '',
    },
  };
}

function buildPlaceValueCompareProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 60; attempt++) {
    const isSixDigit = Math.random() < 0.5;
    const hth = isSixDigit ? randInt(1, 8) : 0;
    const tth = randInt(1, 9);
    const th = randInt(0, 9);
    const h = randInt(1, 8);
    const t = randInt(1, 8);
    const o = randInt(1, 9);
    const a = hth * 100_000 + tth * 10_000 + th * 1_000 + h * 100 + t * 10 + o;
    // Swap two adjacent digits or vary hundreds/tens so students compare place-by-place
    const delta = pick([90, -90, 900, -900, 100, -100, 10_000]);
    const b = Math.max(10_000, Math.min(999_999, a + delta));
    if (a === b) continue;

    const key = `pv-cmp-${Math.min(a, b)}-${Math.max(a, b)}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const cmp = compareWholeNumbers(a, b);
    return {
      id,
      prompt: `Compare ${cmp.aFormatted} and ${cmp.bFormatted} (<, =, or >).`,
      answer: `${cmp.aFormatted} ${cmp.relation} ${cmp.bFormatted}`,
      stepsSummary: cmp.explanation,
      visual: {
        kind: 'g4-place-value-decimals',
        variant: 'place-value',
        value: cmp.aFormatted,
        secondValue: cmp.bFormatted,
      },
    };
  }

  const cmp = compareWholeNumbers(308_410, 308_140);
  return {
    id,
    prompt: `Compare ${cmp.aFormatted} and ${cmp.bFormatted} (<, =, or >).`,
    answer: `${cmp.aFormatted} ${cmp.relation} ${cmp.bFormatted}`,
    stepsSummary: cmp.explanation,
    visual: {
      kind: 'g4-place-value-decimals',
      variant: 'place-value',
      value: cmp.aFormatted,
      secondValue: cmp.bFormatted,
    },
  };
}

function buildRoundWholeProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  const places: RoundPlace[] = [100, 1000, 10000, 100000];
  for (let attempt = 0; attempt < 60; attempt++) {
    const roundTo = pick(places);
    const value =
      roundTo === 100_000
        ? randInt(120_000, 985_000)
        : roundTo === 10_000
          ? randInt(15_000, 495_000)
          : randInt(12_000, 98_500);
    // Avoid already-exact multiples of roundTo
    if (value % roundTo === 0) continue;

    const key = `rw-${value}-${roundTo}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const res = roundWholeNumber(value, roundTo);
    return {
      id,
      prompt: `Round ${res.formatted} to the nearest ${formatWholeComma(roundTo)}.`,
      answer: res.roundedFormatted,
      stepsSummary: res.explanation,
      visual: {
        kind: 'g4-place-value-decimals',
        variant: 'round-whole',
        value: res.formatted,
        roundTo: res.roundTo,
        lower: res.lowerFormatted,
        mid: res.midFormatted,
        upper: res.upperFormatted,
      },
    };
  }

  const res = roundWholeNumber(46_720, 1000);
  return {
    id,
    prompt: `Round ${res.formatted} to the nearest 1,000.`,
    answer: res.roundedFormatted,
    stepsSummary: res.explanation,
    visual: {
      kind: 'g4-place-value-decimals',
      variant: 'round-whole',
      value: res.formatted,
      roundTo: res.roundTo,
      lower: res.lowerFormatted,
      mid: res.midFormatted,
      upper: res.upperFormatted,
    },
  };
}

function buildTenthsHundredthsProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 60; attempt++) {
    const t = randInt(1, 8);
    const maxH = Math.min(89, 99 - t * 10);
    if (maxH < 11) continue;
    const h = randInt(11, maxH);
    const key = `th-${t}-${h}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const sum = addTenthsAndHundredths(t, h);
    return {
      id,
      prompt: `Shade ${t}/10 + ${h}/100 on the 10×10 grid and write as a fraction and decimal.`,
      answer: `${sum.fractionStr} = ${sum.decimalStr}`,
      stepsSummary: sum.explanation,
      visual: {
        kind: 'g4-place-value-decimals',
        variant: 'hundredths-grid',
        value: sum.decimalStr,
      },
    };
  }

  const sum = addTenthsAndHundredths(3, 27);
  return {
    id,
    prompt: `Shade 3/10 + 27/100 on the 10×10 grid and write as a fraction and decimal.`,
    answer: `${sum.fractionStr} = ${sum.decimalStr}`,
    stepsSummary: sum.explanation,
    visual: {
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: sum.decimalStr,
    },
  };
}

function buildDecimalCompareProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 60; attempt++) {
    const whole = Math.random() < 0.35 ? randInt(1, 2) : 0;
    const t1 = randInt(2, 8);
    const t2 = Math.random() < 0.5 ? t1 - 1 : t1 + 1;
    const h = randInt(1, 9);
    let a = `${whole}.${t1}`;
    let b = `${whole}.${t2}${h}`;
    if (Math.random() < 0.5) [a, b] = [b, a];

    const key = `dc-${a}-${b}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const cmp = compareHundredthsDecimals(a, b);
    return {
      id,
      prompt: `Compare ${cmp.aRaw} and ${cmp.bRaw} (<, =, or >).`,
      answer: `${cmp.aRaw} ${cmp.relation} ${cmp.bRaw}`,
      stepsSummary: cmp.explanation,
      visual: {
        kind: 'g4-place-value-decimals',
        variant: 'hundredths-grid',
        value: cmp.aRaw,
        secondValue: cmp.bRaw,
      },
    };
  }

  const cmp = compareHundredthsDecimals('0.4', '0.38');
  return {
    id,
    prompt: `Compare 0.4 and 0.38 (<, =, or >).`,
    answer: `0.4 ${cmp.relation} 0.38`,
    stepsSummary: cmp.explanation,
    visual: {
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: '0.4',
      secondValue: '0.38',
    },
  };
}

export function buildG4PlaceValueDecimalsWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  const problems: WorksheetProblem[] = [
    buildPlaceValueBuildProblem(1, usedKeys),
    buildPlaceValueCompareProblem(2, usedKeys),
    buildRoundWholeProblem(3, usedKeys),
    buildRoundWholeProblem(4, usedKeys),
    buildTenthsHundredthsProblem(5, usedKeys),
    buildDecimalCompareProblem(6, usedKeys),
  ];

  return {
    title: 'From Hundredths to Hundred Thousands',
    subtitle: 'Unit 4 · Elementary Math · Grade 4 (4.NBT.A.1–3 & 4.NF.C.5–7)',
    directions:
      'Use the 6-column chart to write and compare whole numbers, use the benchmark line to round, and shade the 10×10 grid for tenths and hundredths.',
    columns: 2,
    problems,
  };
}
