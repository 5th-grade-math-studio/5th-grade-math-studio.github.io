export type G4Unit4Tab = 'place-value' | 'round-whole' | 'decimals';

export type WholePlaceKey = 'hth' | 'tth' | 'th' | 'h' | 't' | 'o';

export interface WholePlaceMeta {
  key: WholePlaceKey;
  label: string;
  shortLabel: string;
  power: number; // 5..0
  unitValue: number; // 100000..1
  roleClass: 'indigo' | 'amber' | 'emerald' | 'slate';
}

export const G4_WHOLE_PLACES: WholePlaceMeta[] = [
  { key: 'hth', label: 'Hundred Thousands', shortLabel: 'HTh', power: 5, unitValue: 100_000, roleClass: 'indigo' },
  { key: 'tth', label: 'Ten Thousands', shortLabel: 'TTh', power: 4, unitValue: 10_000, roleClass: 'indigo' },
  { key: 'th', label: 'Thousands', shortLabel: 'Th', power: 3, unitValue: 1_000, roleClass: 'amber' },
  { key: 'h', label: 'Hundreds', shortLabel: 'H', power: 2, unitValue: 100, roleClass: 'slate' },
  { key: 't', label: 'Tens', shortLabel: 'T', power: 1, unitValue: 10, roleClass: 'slate' },
  { key: 'o', label: 'Ones', shortLabel: 'O', power: 0, unitValue: 1, roleClass: 'emerald' },
];

export type RoundPlace = 10 | 100 | 1000 | 10000 | 100000;

export const ROUND_PLACES: RoundPlace[] = [10, 100, 1000, 10000, 100000];

export interface ParsedWhole {
  valid: boolean;
  value: number;
  formatted: string;
  error?: string;
}

export interface WholeDecomposition {
  value: number;
  formatted: string;
  digits: Record<WholePlaceKey, number | null>;
  allDigits: Record<WholePlaceKey, number>;
  digitValues: Record<WholePlaceKey, number>;
  expandedForm: string;
  wordForm: string;
}

export interface WholeShiftResult {
  valid: boolean;
  original: number;
  originalFormatted: string;
  op: 'mul10' | 'div10';
  result: number;
  resultFormatted: string;
  message: string;
}

export interface WholeCompareResult {
  a: number;
  b: number;
  aFormatted: string;
  bFormatted: string;
  relation: '<' | '=' | '>';
  decidingPlace: WholePlaceKey | null;
  decidingPlaceLabel: string | null;
  explanation: string;
}

export interface WholeRoundingResult {
  value: number;
  formatted: string;
  roundTo: RoundPlace;
  roundToLabel: string;
  deciderPlaceLabel: string;
  lower: number;
  mid: number;
  upper: number;
  lowerFormatted: string;
  midFormatted: string;
  upperFormatted: string;
  deciderDigit: number;
  direction: 'down' | 'up';
  isExactMidpoint: boolean;
  positionRatio: number; // 0..1
  rounded: number;
  roundedFormatted: string;
  explanation: string;
}

export interface ParsedHundredths {
  valid: boolean;
  canonical: string;
  rawNormalized: string;
  intPart: string;
  fracPart: string;
  scaledHundredths: number; // 0..999
  error?: string;
}

export interface TenthsHundredthsSum {
  tenthsNum: number;
  equivalentHundredths: number;
  hundredthsNum: number;
  totalHundredths: number;
  wholeUnits: number;
  gridHundredths: number; // 0..100 (100 when exact 1.00 and wholeUnits === 0 or remainder)
  decimalStr: string;
  fractionStr: string;
  equationLabel: string;
  explanation: string;
}

export interface HundredthsComparisonResult {
  aRaw: string;
  bRaw: string;
  aCanonical: string;
  bCanonical: string;
  aScaled: number;
  bScaled: number;
  relation: '<' | '=' | '>';
  isLengthTrap: boolean;
  decidingPlaceLabel: string | null;
  explanation: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'zero-placeholder-trap'
    | 'dropped-zeros-trap'
    | 'wrong-round-direction'
    | 'decimal-length-trap'
    | 'numerator-denom-trap'
    | 'wrong';
  message: string;
}

export interface Unit4DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightPlace?: WholePlaceKey | null;
  shiftDir?: 'mul10' | 'div10' | null;
  showExpanded?: boolean;
  revealBounds?: boolean;
  revealMidpoint?: boolean;
  revealMarker?: boolean;
  revealRounded?: boolean;
  showTenthsConverted?: boolean;
  showHundredthsAdded?: boolean;
  showDecimalResult?: boolean;
}

export type G4Unit4SprintProblem =
  | {
      kind: 'whole-build';
      id: string;
      tab: 'place-value';
      prompt: string;
      targetValue: number;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'whole-compare';
      id: string;
      tab: 'place-value';
      a: number;
      b: number;
      prompt: string;
      answer: '<' | '=' | '>';
      explanation: string;
    }
  | {
      kind: 'whole-times-ten';
      id: string;
      tab: 'place-value';
      base: number;
      op: 'mul10' | 'div10';
      prompt: string;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'round-whole';
      id: string;
      tab: 'round-whole';
      value: number;
      roundTo: RoundPlace;
      prompt: string;
      answer: string;
      roundingResult: WholeRoundingResult;
      explanation: string;
    }
  | {
      kind: 'tenths-hundredths-add';
      id: string;
      tab: 'decimals';
      tenthsNum: number;
      hundredthsNum: number;
      prompt: string;
      answer: string;
      sumResult: TenthsHundredthsSum;
      explanation: string;
    }
  | {
      kind: 'decimal-compare';
      id: string;
      tab: 'decimals';
      a: string;
      b: string;
      prompt: string;
      answer: '<' | '=' | '>';
      cmpResult: HundredthsComparisonResult;
      explanation: string;
    };

/** Format a non-negative integer (up to 1,000,000+) with US commas using exact string grouping */
export function formatWholeComma(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '0';
  const digits = String(Math.trunc(n));
  const out: string[] = [];
  let count = 0;
  for (let i = digits.length - 1; i >= 0; i--) {
    if (count > 0 && count % 3 === 0) {
      out.push(',');
    }
    out.push(digits[i]);
    count++;
  }
  return out.reverse().join('');
}

export function parseWholeNumber(raw: string, maxVal = 999_999): ParsedWhole {
  const cleaned = raw.trim().replace(/[,\s]/g, '');
  if (!cleaned) {
    return { valid: false, value: 0, formatted: '', error: 'Enter a whole number.' };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, value: 0, formatted: '', error: 'Use digits 0–9 only.' };
  }
  const value = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(value) || value < 0 || value > maxVal) {
    return {
      valid: false,
      value: 0,
      formatted: '',
      error: `Enter a whole number from 0 to ${formatWholeComma(maxVal)}.`,
    };
  }
  return {
    valid: true,
    value,
    formatted: formatWholeComma(value),
  };
}

const ONES_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS_WORDS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES_WORDS[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? TENS_WORDS[t] : `${TENS_WORDS[t]}-${ONES_WORDS[o]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return rem === 0 ? `${ONES_WORDS[h]} hundred` : `${ONES_WORDS[h]} hundred ${threeDigitsToWords(rem)}`;
}

export function wholeNumberToWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return 'zero';
  if (n === 0) return 'zero';
  if (n === 1_000_000) return 'one million';
  const thousands = Math.floor(n / 1000);
  const remainder = n % 1000;
  const parts: string[] = [];
  if (thousands > 0) {
    parts.push(`${threeDigitsToWords(thousands)} thousand`);
  }
  if (remainder > 0) {
    parts.push(threeDigitsToWords(remainder));
  }
  return parts.join(', ');
}

export function decomposeWhole(n: number): WholeDecomposition {
  const safe = Number.isInteger(n) && n >= 0 && n <= 999_999 ? n : 0;
  const rawStr = String(safe);
  const padded = rawStr.padStart(6, ' ');
  const keys: WholePlaceKey[] = ['hth', 'tth', 'th', 'h', 't', 'o'];

  const digits = {} as Record<WholePlaceKey, number | null>;
  const allDigits = {} as Record<WholePlaceKey, number>;
  const digitValues = {} as Record<WholePlaceKey, number>;

  keys.forEach((k, idx) => {
    const ch = padded[idx];
    const meta = G4_WHOLE_PLACES[idx];
    if (ch === ' ') {
      digits[k] = null;
      allDigits[k] = 0;
      digitValues[k] = 0;
    } else {
      const d = Number(ch);
      digits[k] = d;
      allDigits[k] = d;
      digitValues[k] = d * meta.unitValue;
    }
  });

  const expandedTerms: string[] = [];
  for (const meta of G4_WHOLE_PLACES) {
    const val = digitValues[meta.key];
    if (val > 0) {
      expandedTerms.push(formatWholeComma(val));
    }
  }

  return {
    value: safe,
    formatted: formatWholeComma(safe),
    digits,
    allDigits,
    digitValues,
    expandedForm: expandedTerms.length > 0 ? expandedTerms.join(' + ') : '0',
    wordForm: wholeNumberToWords(safe),
  };
}

export function shiftWholeByTen(n: number, op: 'mul10' | 'div10'): WholeShiftResult {
  const safe = Number.isInteger(n) && n >= 0 && n <= 999_999 ? n : 0;
  const origFormatted = formatWholeComma(safe);

  if (op === 'mul10') {
    if (safe >= 100_000) {
      return {
        valid: false,
        original: safe,
        originalFormatted: origFormatted,
        op,
        result: safe,
        resultFormatted: origFormatted,
        message: 'Hundred Thousands (HTh) is already filled! Multiplying by 10 would move digits past 999,999 into the Millions place.',
      };
    }
    const result = safe * 10;
    return {
      valid: true,
      original: safe,
      originalFormatted: origFormatted,
      op,
      result,
      resultFormatted: formatWholeComma(result),
      message: `${origFormatted} × 10 = ${formatWholeComma(result)}. Every digit shifted ONE place LEFT — each place is 10 times as much!`,
    };
  }

  if (safe === 0) {
    return {
      valid: true,
      original: 0,
      originalFormatted: '0',
      op,
      result: 0,
      resultFormatted: '0',
      message: '0 ÷ 10 = 0.',
    };
  }

  if (safe % 10 !== 0) {
    return {
      valid: false,
      original: safe,
      originalFormatted: origFormatted,
      op,
      result: safe,
      resultFormatted: origFormatted,
      message: `Ones digit ${safe % 10} cannot stay a whole number when divided by 10! Pick a number ending in 0 (like ${formatWholeComma(Math.floor(safe / 10) * 10)}) to shift cleanly right.`,
    };
  }

  const result = Math.floor(safe / 10);
  return {
    valid: true,
    original: safe,
    originalFormatted: origFormatted,
    op,
    result,
    resultFormatted: formatWholeComma(result),
    message: `${origFormatted} ÷ 10 = ${formatWholeComma(result)}. Every digit shifted ONE place RIGHT (1/10 as much).`,
  };
}

export function compareWholeNumbers(a: number, b: number): WholeCompareResult {
  const safeA = Math.max(0, Math.min(999_999, Math.trunc(a)));
  const safeB = Math.max(0, Math.min(999_999, Math.trunc(b)));
  const decompA = decomposeWhole(safeA);
  const decompB = decomposeWhole(safeB);

  let decidingPlace: WholePlaceKey | null = null;
  let decidingPlaceLabel: string | null = null;
  let relation: '<' | '=' | '>' = '=';

  for (const meta of G4_WHOLE_PLACES) {
    const da = decompA.allDigits[meta.key];
    const db = decompB.allDigits[meta.key];
    if (da !== db) {
      decidingPlace = meta.key;
      decidingPlaceLabel = meta.label;
      relation = da < db ? '<' : '>';
      break;
    }
  }

  const aFormatted = formatWholeComma(safeA);
  const bFormatted = formatWholeComma(safeB);
  let explanation = `${aFormatted} = ${bFormatted} because every place from Hundred Thousands to Ones matches.`;
  if (decidingPlace && decidingPlaceLabel) {
    const da = decompA.allDigits[decidingPlace];
    const db = decompB.allDigits[decidingPlace];
    explanation = `Compare from the greatest place left to right. In the ${decidingPlaceLabel} place, ${da} ${relation} ${db}, so ${aFormatted} ${relation} ${bFormatted}.`;
  }

  return {
    a: safeA,
    b: safeB,
    aFormatted,
    bFormatted,
    relation,
    decidingPlace,
    decidingPlaceLabel,
    explanation,
  };
}

export function getWholePlaceValueFeedback(
  expectedValue: number,
  guessRaw: string
): DiagnosticFeedback {
  const parsed = parseWholeNumber(guessRaw, 1_000_000);
  if (!parsed.valid) {
    return {
      ok: false,
      kind: 'invalid',
      message: parsed.error ?? 'Enter a valid whole number.',
    };
  }

  if (parsed.value === expectedValue) {
    return {
      ok: true,
      kind: 'correct',
      message: `Exact match! ${formatWholeComma(expectedValue)} puts every digit in its exact place-value column.`,
    };
  }

  const expNonZero = String(expectedValue).replace(/0/g, '');
  const guessNonZero = String(parsed.value).replace(/0/g, '');
  if (expNonZero === guessNonZero && String(expectedValue).includes('0')) {
    return {
      ok: false,
      kind: 'zero-placeholder-trap',
      message: `Watch out for the zero placeholder! ${formatWholeComma(parsed.value)} dropped or moved a 0. Every empty place in ${formatWholeComma(expectedValue)} needs a 0 to hold its spot!`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite — you entered ${parsed.formatted}. Line up each value under HTh, TTh, Th, H, T, O and include 0s for empty places.`,
  };
}

export function getRoundPlaceLabel(place: RoundPlace): string {
  switch (place) {
    case 10:
      return 'Tens';
    case 100:
      return 'Hundreds';
    case 1000:
      return 'Thousands';
    case 10000:
      return 'Ten Thousands';
    case 100000:
      return 'Hundred Thousands';
  }
}

export function getDeciderPlaceLabel(place: RoundPlace): string {
  switch (place) {
    case 10:
      return 'Ones';
    case 100:
      return 'Tens';
    case 1000:
      return 'Hundreds';
    case 10000:
      return 'Thousands';
    case 100000:
      return 'Ten Thousands';
  }
}

export function roundWholeNumber(n: number, roundTo: RoundPlace): WholeRoundingResult {
  const safe = Math.max(0, Math.min(999_999, Math.trunc(n)));
  const lower = Math.floor(safe / roundTo) * roundTo;
  const upper = lower + roundTo;
  const mid = lower + Math.floor(roundTo / 2);
  const rem = safe - lower;
  const deciderUnit = Math.floor(roundTo / 10);
  const deciderDigit = Math.floor(rem / deciderUnit);
  const direction: 'down' | 'up' = rem >= Math.floor(roundTo / 2) ? 'up' : 'down';
  const isExactMidpoint = rem === Math.floor(roundTo / 2);
  const rounded = direction === 'up' ? upper : lower;
  const positionRatio = rem / roundTo;

  const formatted = formatWholeComma(safe);
  const lowerFormatted = formatWholeComma(lower);
  const midFormatted = formatWholeComma(mid);
  const upperFormatted = formatWholeComma(upper);
  const roundedFormatted = formatWholeComma(rounded);
  const roundToLabel = getRoundPlaceLabel(roundTo);
  const deciderPlaceLabel = getDeciderPlaceLabel(roundTo);

  let explanation = '';
  if (direction === 'up') {
    explanation = isExactMidpoint
      ? `${formatted} lands right on the midpoint ${midFormatted} (${deciderPlaceLabel} digit is 5), so round UP to ${roundedFormatted}.`
      : `Look at the ${deciderPlaceLabel} digit (${deciderDigit}). Since ${deciderDigit} ≥ 5, ${formatted} is past the midpoint ${midFormatted} — round UP to ${roundedFormatted}!`;
  } else {
    explanation = `Look at the ${deciderPlaceLabel} digit (${deciderDigit}). Since ${deciderDigit} < 5, ${formatted} stays closer to ${lowerFormatted} — round DOWN to ${roundedFormatted}!`;
  }

  return {
    value: safe,
    formatted,
    roundTo,
    roundToLabel,
    deciderPlaceLabel,
    lower,
    mid,
    upper,
    lowerFormatted,
    midFormatted,
    upperFormatted,
    deciderDigit,
    direction,
    isExactMidpoint,
    positionRatio,
    rounded,
    roundedFormatted,
    explanation,
  };
}

export function getWholeRoundingFeedback(
  result: WholeRoundingResult,
  guessRaw: string
): DiagnosticFeedback {
  const parsed = parseWholeNumber(guessRaw, 1_000_000);
  if (!parsed.valid) {
    return {
      ok: false,
      kind: 'invalid',
      message: parsed.error ?? 'Enter a valid whole number.',
    };
  }

  if (parsed.value === result.rounded) {
    return {
      ok: true,
      kind: 'correct',
      message: result.explanation,
    };
  }

  // Dropped trailing zeros trap: e.g. 46,720 -> nearest 1,000 -> 47 instead of 47,000
  const expectedPrefix = Math.floor(result.rounded / result.roundTo);
  const lowerPrefix = Math.floor(result.lower / result.roundTo);
  if (parsed.value > 0 && (parsed.value === expectedPrefix || parsed.value === lowerPrefix)) {
    return {
      ok: false,
      kind: 'dropped-zeros-trap',
      message: `Don't drop the trailing zeros! ${parsed.formatted} is way too small — ${result.formatted} rounded to the nearest ${formatWholeComma(result.roundTo)} must keep its place-value zeros (${result.roundedFormatted}).`,
    };
  }

  const opposite = result.direction === 'up' ? result.lower : result.upper;
  if (parsed.value === opposite) {
    return {
      ok: false,
      kind: 'wrong-round-direction',
      message:
        result.direction === 'up'
          ? `Close! You rounded down to ${result.lowerFormatted}, but the ${result.deciderPlaceLabel} digit is ${result.deciderDigit} (5 or more), so round UP to ${result.upperFormatted}.`
          : `Close! You rounded up to ${result.upperFormatted}, but the ${result.deciderPlaceLabel} digit is ${result.deciderDigit} (less than 5), so round DOWN to ${result.lowerFormatted}.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Check the benchmark line: ${result.formatted} sits between ${result.lowerFormatted} and ${result.upperFormatted} (midpoint ${result.midFormatted}).`,
  };
}

/** Exact string parser for tenths/hundredths decimals 0.00..9.99 */
export function parseHundredthsDecimal(raw: string): ParsedHundredths {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) {
    return {
      valid: false,
      canonical: '',
      rawNormalized: '',
      intPart: '',
      fracPart: '',
      scaledHundredths: 0,
      error: 'Enter a decimal like 0.4 or 1.38.',
    };
  }
  if (!/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return {
      valid: false,
      canonical: '',
      rawNormalized: '',
      intPart: '',
      fracPart: '',
      scaledHundredths: 0,
      error: 'Use digits and at most one decimal point.',
    };
  }

  const [rawInt = '0', rawFrac = ''] = cleaned.split('.');
  if (rawFrac.length > 2) {
    return {
      valid: false,
      canonical: '',
      rawNormalized: '',
      intPart: '',
      fracPart: '',
      scaledHundredths: 0,
      error: 'Grade 4 decimals go up to 2 decimal places (hundredths).',
    };
  }

  const intTrimmed = rawInt.replace(/^0+(?=\d)/, '') || '0';
  if (intTrimmed.length > 1) {
    return {
      valid: false,
      canonical: '',
      rawNormalized: '',
      intPart: '',
      fracPart: '',
      scaledHundredths: 0,
      error: 'Enter a whole part from 0 to 9.',
    };
  }

  const fracTrimmed = rawFrac.replace(/0+$/, '');
  const rawNormalized = rawFrac.length > 0 ? `${intTrimmed}.${rawFrac}` : intTrimmed;
  const canonical = fracTrimmed.length > 0 ? `${intTrimmed}.${fracTrimmed}` : intTrimmed;
  const scaledHundredths =
    Number.parseInt(intTrimmed, 10) * 100 + Number.parseInt(rawFrac.padEnd(2, '0') || '0', 10);

  return {
    valid: true,
    canonical,
    rawNormalized,
    intPart: intTrimmed,
    fracPart: rawFrac,
    scaledHundredths,
  };
}

export function formatHundredths(scaled: number, fixedTwo = false): string {
  const safe = Math.max(0, Math.min(999, Math.trunc(scaled)));
  const intPart = Math.floor(safe / 100);
  const fracPart = String(safe % 100).padStart(2, '0');
  if (fixedTwo) return `${intPart}.${fracPart}`;
  const trimmed = fracPart.replace(/0+$/, '');
  return trimmed.length > 0 ? `${intPart}.${trimmed}` : String(intPart);
}

export function hundredthsEqual(a: string, b: string): boolean {
  const pa = parseHundredthsDecimal(a);
  const pb = parseHundredthsDecimal(b);
  if (!pa.valid || !pb.valid) return false;
  return pa.scaledHundredths === pb.scaledHundredths;
}

export function addTenthsAndHundredths(tenthsNum: number, hundredthsNum: number): TenthsHundredthsSum {
  const safeT = Math.max(0, Math.min(10, Math.trunc(tenthsNum)));
  const safeH = Math.max(0, Math.min(99, Math.trunc(hundredthsNum)));
  const equivalentHundredths = safeT * 10;
  const totalHundredths = equivalentHundredths + safeH;
  const wholeUnits = totalHundredths > 100 ? Math.floor(totalHundredths / 100) : 0;
  const gridHundredths = totalHundredths <= 100 ? totalHundredths : totalHundredths % 100;
  const decimalStr = formatHundredths(totalHundredths, true);
  const fractionStr = `${totalHundredths}/100`;
  const equationLabel = `${safeT}/10 + ${safeH}/100 = ${equivalentHundredths}/100 + ${safeH}/100 = ${totalHundredths}/100 (${decimalStr})`;

  return {
    tenthsNum: safeT,
    equivalentHundredths,
    hundredthsNum: safeH,
    totalHundredths,
    wholeUnits,
    gridHundredths,
    decimalStr,
    fractionStr,
    equationLabel,
    explanation: `Change ${safeT}/10 into ${equivalentHundredths}/100 (${safeT} full columns on the 10×10 grid), then add ${safeH} hundredths to get ${totalHundredths}/100 = ${decimalStr}.`,
  };
}

export function getTenthsHundredthsAddFeedback(
  tenthsNum: number,
  hundredthsNum: number,
  guessNumRaw: string,
  guessDenRaw?: string
): DiagnosticFeedback {
  const expectedTotal = tenthsNum * 10 + hundredthsNum;
  const numTrimmed = guessNumRaw.trim();
  const denTrimmed = guessDenRaw !== undefined ? guessDenRaw.trim() : '';
  if (!/^\d+$/.test(numTrimmed) || (denTrimmed !== '' && !/^\d+$/.test(denTrimmed))) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter whole numbers for the numerator and denominator.',
    };
  }
  const gNum = Number.parseInt(numTrimmed, 10);
  const gDen = denTrimmed !== '' ? Number.parseInt(denTrimmed, 10) : 100;

  if (!Number.isSafeInteger(gNum) || gNum < 0 || !Number.isSafeInteger(gDen) || gDen <= 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter whole numbers for the numerator and denominator.',
    };
  }

  if (gNum === expectedTotal && gDen === 100) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${tenthsNum}/10 = ${tenthsNum * 10}/100, and ${tenthsNum * 10}/100 + ${hundredthsNum}/100 = ${expectedTotal}/100 (${formatHundredths(expectedTotal, true)}).`,
    };
  }

  // Numerator/denominator trap: adding numerators directly (e.g. 3/10 + 27/100 -> 30/100 or 30/110)
  if (gNum === tenthsNum + hundredthsNum && (gDen === 100 || gDen === 110 || gDen === 10)) {
    return {
      ok: false,
      kind: 'numerator-denom-trap',
      message: `Watch out! You added ${tenthsNum} + ${hundredthsNum} = ${gNum} before making the denominators match. First change ${tenthsNum}/10 into ${tenthsNum * 10}/100, then add ${hundredthsNum}/100.`,
    };
  }

  if (gDen === 110) {
    return {
      ok: false,
      kind: 'numerator-denom-trap',
      message: `Never add denominators (10 + 100 ≠ 110)! First change ${tenthsNum}/10 into ${tenthsNum * 10}/100, then add ${hundredthsNum}/100.`,
    };
  }

  if (gDen !== 100) {
    return {
      ok: false,
      kind: 'wrong',
      message: `Use denominator 100 so both fractions count hundredth squares! Convert ${tenthsNum}/10 into ${tenthsNum * 10}/100 first.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Count the squares: ${tenthsNum}/10 fills ${tenthsNum * 10} hundredth squares, plus ${hundredthsNum} more squares. Find the total hundredths out of 100.`,
  };
}

export function compareHundredthsDecimals(aRaw: string, bRaw: string): HundredthsComparisonResult {
  const pa = parseHundredthsDecimal(aRaw);
  const pb = parseHundredthsDecimal(bRaw);
  if (!pa.valid) throw new Error(pa.error ?? 'Invalid first decimal');
  if (!pb.valid) throw new Error(pb.error ?? 'Invalid second decimal');

  const aScaled = pa.scaledHundredths;
  const bScaled = pb.scaledHundredths;
  const relation: '<' | '=' | '>' = aScaled < bScaled ? '<' : aScaled > bScaled ? '>' : '=';

  const aFracLen = pa.fracPart.length;
  const bFracLen = pb.fracPart.length;
  const isLengthTrap =
    (relation === '>' && aFracLen < bFracLen) ||
    (relation === '<' && aFracLen > bFracLen) ||
    (relation === '=' && aFracLen !== bFracLen);

  const aOnes = Math.floor(aScaled / 100);
  const bOnes = Math.floor(bScaled / 100);
  const aTenths = Math.floor((aScaled % 100) / 10);
  const bTenths = Math.floor((bScaled % 100) / 10);
  const aHund = aScaled % 10;
  const bHund = bScaled % 10;

  let decidingPlaceLabel: string | null = null;
  if (aOnes !== bOnes) decidingPlaceLabel = 'Ones';
  else if (aTenths !== bTenths) decidingPlaceLabel = 'Tenths';
  else if (aHund !== bHund) decidingPlaceLabel = 'Hundredths';

  let explanation = `${pa.rawNormalized} = ${pb.rawNormalized} because both cover ${aScaled} hundredths.`;
  if (relation !== '=' && decidingPlaceLabel) {
    explanation = `${pa.rawNormalized} (${formatHundredths(aScaled, true)}) ${relation} ${pb.rawNormalized} (${formatHundredths(bScaled, true)}). Comparing left to right, the ${decidingPlaceLabel} place decides it!`;
  }

  return {
    aRaw: pa.rawNormalized,
    bRaw: pb.rawNormalized,
    aCanonical: pa.canonical,
    bCanonical: pb.canonical,
    aScaled,
    bScaled,
    relation,
    isLengthTrap,
    decidingPlaceLabel,
    explanation,
  };
}

export function getHundredthsCompareFeedback(
  cmp: HundredthsComparisonResult,
  guess: '<' | '=' | '>'
): DiagnosticFeedback {
  if (guess === cmp.relation) {
    return {
      ok: true,
      kind: 'correct',
      message: cmp.explanation,
    };
  }

  if (cmp.isLengthTrap) {
    const shorter = cmp.aRaw.length <= cmp.bRaw.length ? cmp.aRaw : cmp.bRaw;
    const shorterScaled = cmp.aRaw.length <= cmp.bRaw.length ? cmp.aScaled : cmp.bScaled;
    const longer = cmp.aRaw.length <= cmp.bRaw.length ? cmp.bRaw : cmp.aRaw;
    const longerScaled = cmp.aRaw.length <= cmp.bRaw.length ? cmp.bScaled : cmp.aScaled;
    const gridTail =
      shorterScaled <= 100 && longerScaled <= 100
        ? `, which fills ${shorterScaled} squares on the 10×10 grid — ${
            shorterScaled === longerScaled ? 'the exact same as' : shorterScaled > longerScaled ? 'more than' : 'less than'
          } ${longerScaled} squares (${longer})`
        : '';
    return {
      ok: false,
      kind: 'decimal-length-trap',
      message: `Careful! ${shorter} is ${shorterScaled} hundredths (${shorterScaled}/100)${gridTail}!`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Compare ${cmp.aRaw} and ${cmp.bRaw} place by place starting at Ones, then Tenths, then Hundredths.`,
  };
}

// ---------- Demo Step Builders ----------

export function buildPlaceValueDemoSteps(n: number): Unit4DemoStep[] {
  const safe = Math.max(0, Math.min(999_999, Math.trunc(n)));
  const decomp = decomposeWhole(safe);
  const canMul10 = safe < 100_000 && safe > 0;
  const canDiv10 = safe > 0 && safe % 10 === 0;
  const activeMeta = G4_WHOLE_PLACES.find((m) => decomp.allDigits[m.key] > 0) ?? G4_WHOLE_PLACES[5];

  const steps: Unit4DemoStep[] = [
    {
      stepNumber: 1,
      title: `Place ${decomp.formatted} on the 6-Column Chart`,
      narration: `Each column from Ones (O) to Hundred Thousands (HTh) is 10 times bigger than the column to its right.`,
      highlightPlace: null,
      showExpanded: false,
    },
    {
      stepNumber: 2,
      title: `Read the Greatest Place (${activeMeta.label})`,
      narration: `The ${decomp.allDigits[activeMeta.key]} in the ${activeMeta.label} place has a value of ${formatWholeComma(
        decomp.digitValues[activeMeta.key]
      )}.`,
      highlightPlace: activeMeta.key,
      showExpanded: false,
    },
    {
      stepNumber: 3,
      title: 'Expanded & Word Form',
      narration: `Expanded form adds each digit's value: ${decomp.expandedForm}. Word form: "${decomp.wordForm}".`,
      highlightPlace: null,
      showExpanded: true,
    },
  ];

  if (safe === 0) {
    steps.push({
      stepNumber: 4,
      title: 'Zero Holds Every Place',
      narration: '0 has 0 in every place-value column, so 0 × 10 = 0 and 0 ÷ 10 = 0.',
      highlightPlace: 'o',
      showExpanded: true,
    });
  } else if (canMul10) {
    const shifted = shiftWholeByTen(safe, 'mul10');
    steps.push({
      stepNumber: 4,
      title: '× 10 Digit Shift (One Place Left)',
      narration: shifted.message,
      shiftDir: 'mul10',
      showExpanded: true,
    });
  } else if (canDiv10) {
    const shifted = shiftWholeByTen(safe, 'div10');
    steps.push({
      stepNumber: 4,
      title: '÷ 10 Digit Shift (One Place Right)',
      narration: shifted.message,
      shiftDir: 'div10',
      showExpanded: true,
    });
  } else {
    steps.push({
      stepNumber: 4,
      title: 'Zero Placeholders & Boundary Check',
      narration: `Because Hundred Thousands is filled (${decomp.allDigits.hth}), multiplying by 10 would move digits into the Millions!`,
      highlightPlace: 'hth',
      showExpanded: true,
    });
  }

  return steps;
}

export function buildRoundWholeDemoSteps(n: number, roundTo: RoundPlace): Unit4DemoStep[] {
  const res = roundWholeNumber(n, roundTo);
  return [
    {
      stepNumber: 1,
      title: `Find Benchmark ${res.roundToLabel}`,
      narration: `We are rounding ${res.formatted} to the nearest ${formatWholeComma(res.roundTo)}. It sits between ${res.lowerFormatted} and ${res.upperFormatted}.`,
      revealBounds: true,
      revealMidpoint: false,
      revealMarker: false,
      revealRounded: false,
    },
    {
      stepNumber: 2,
      title: `Mark the Midpoint (${res.midFormatted})`,
      narration: `Halfway between ${res.lowerFormatted} and ${res.upperFormatted} is ${res.midFormatted}.`,
      revealBounds: true,
      revealMidpoint: true,
      revealMarker: false,
      revealRounded: false,
    },
    {
      stepNumber: 3,
      title: `Plot ${res.formatted} & Check ${res.deciderPlaceLabel}`,
      narration: `Look one place to the right: the ${res.deciderPlaceLabel} digit is ${res.deciderDigit}.`,
      revealBounds: true,
      revealMidpoint: true,
      revealMarker: true,
      revealRounded: false,
    },
    {
      stepNumber: 4,
      title: `Round ${res.direction === 'up' ? 'UP' : 'DOWN'} to ${res.roundedFormatted}`,
      narration: res.explanation,
      revealBounds: true,
      revealMidpoint: true,
      revealMarker: true,
      revealRounded: true,
    },
  ];
}

export function buildDecimalsDemoSteps(tenthsNum: number, hundredthsNum: number): Unit4DemoStep[] {
  const sum = addTenthsAndHundredths(tenthsNum, hundredthsNum);
  return [
    {
      stepNumber: 1,
      title: `Start with ${sum.tenthsNum}/10 (Tenths)`,
      narration: `Each tenth is 1 full column of 10 squares on the 10×10 grid. So ${sum.tenthsNum}/10 = ${sum.equivalentHundredths}/100.`,
      showTenthsConverted: true,
      showHundredthsAdded: false,
      showDecimalResult: false,
    },
    {
      stepNumber: 2,
      title: `Add ${sum.hundredthsNum}/100 (Hundredths)`,
      narration: `Now shade ${sum.hundredthsNum} more individual hundredth squares.`,
      showTenthsConverted: true,
      showHundredthsAdded: true,
      showDecimalResult: false,
    },
    {
      stepNumber: 3,
      title: `Total: ${sum.fractionStr} = ${sum.decimalStr}`,
      narration: sum.explanation,
      showTenthsConverted: true,
      showHundredthsAdded: true,
      showDecimalResult: true,
    },
  ];
}

// ---------- Curated Presets & Sprint Problem Generator ----------

export const WHOLE_PRESETS: number[] = [45_326, 40_506, 308_410, 82_900, 125_040, 964_250];

export const ROUND_PRESETS: Array<{ value: number; roundTo: RoundPlace }> = [
  { value: 46_720, roundTo: 1000 },
  { value: 384_500, roundTo: 10000 },
  { value: 964_200, roundTo: 100000 },
  { value: 72_489, roundTo: 100 },
  { value: 5_362, roundTo: 10 },
];

export const DECIMAL_PAIR_PRESETS: Array<[string, string]> = [
  ['0.4', '0.38'],
  ['0.6', '0.60'],
  ['0.09', '0.9'],
  ['1.4', '1.35'],
  ['2.08', '2.8'],
  ['0.72', '0.7'],
];

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx < 0 ? 0 : idx];
}

const SPRINT_BUILD_NUMS = [40_506, 70_209, 308_040, 502_018, 60_045, 904_302, 120_507, 85_060];
const SPRINT_COMPARE_WHOLE: Array<[number, number]> = [
  [45_320, 45_230],
  [308_410, 308_140],
  [99_999, 100_000],
  [640_050, 640_500],
  [72_809, 72_890],
  [510_004, 501_004],
];
const SPRINT_TIMES_TEN_BASES = [450, 3_200, 7_080, 14_500, 60_300, 82_000, 9_400];
const SPRINT_ROUND_ITEMS: Array<{ value: number; roundTo: RoundPlace }> = [
  { value: 46_720, roundTo: 1000 },
  { value: 384_500, roundTo: 10000 },
  { value: 964_200, roundTo: 100000 },
  { value: 72_489, roundTo: 100 },
  { value: 158_390, roundTo: 10000 },
  { value: 49_512, roundTo: 1000 },
  { value: 643_815, roundTo: 100000 },
  { value: 8_247, roundTo: 10 },
];
const SPRINT_TENTHS_HUNDREDTHS: Array<[number, number]> = [
  [3, 27],
  [4, 15],
  [6, 8],
  [2, 49],
  [5, 34],
  [7, 19],
  [1, 82],
  [8, 12],
];

export function getG4Unit4SprintKey(p: G4Unit4SprintProblem): string {
  switch (p.kind) {
    case 'whole-build':
      return `wb-${p.targetValue}`;
    case 'whole-compare': {
      const lo = Math.min(p.a, p.b);
      const hi = Math.max(p.a, p.b);
      return `wc-${lo}-${hi}`;
    }
    case 'whole-times-ten':
      return `wt-${p.base}-${p.op}`;
    case 'round-whole':
      return `rw-${p.value}-${p.roundTo}`;
    case 'tenths-hundredths-add':
      return `th-${p.tenthsNum}-${p.hundredthsNum}`;
    case 'decimal-compare': {
      const lo = Math.min(p.cmpResult.aScaled, p.cmpResult.bScaled);
      const hi = Math.max(p.cmpResult.aScaled, p.cmpResult.bScaled);
      return `dc-${lo}-${hi}`;
    }
  }
}

function generateG4Unit4SprintCandidate(
  tab: G4Unit4Tab | undefined,
  rng: () => number
): G4Unit4SprintProblem {
  const chosenTab: G4Unit4Tab = tab ?? pick(['place-value', 'round-whole', 'decimals'] as const, rng);
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);

  if (chosenTab === 'place-value') {
    const roll = rng();
    if (roll < 0.34) {
      const target = pick(SPRINT_BUILD_NUMS, rng);
      const decomp = decomposeWhole(target);
      return {
        kind: 'whole-build',
        id: `wb-${target}-${idSuffix}`,
        tab: 'place-value',
        targetValue: target,
        prompt: `Write the standard form: ${decomp.expandedForm}`,
        answer: String(target),
        explanation: `${decomp.expandedForm} = ${decomp.formatted} (${decomp.wordForm}).`,
      };
    }
    if (roll < 0.67) {
      const [x, y] = pick(SPRINT_COMPARE_WHOLE, rng);
      const flip = rng() < 0.5;
      const a = flip ? y : x;
      const b = flip ? x : y;
      const cmp = compareWholeNumbers(a, b);
      return {
        kind: 'whole-compare',
        id: `wc-${a}-${b}-${idSuffix}`,
        tab: 'place-value',
        a,
        b,
        prompt: `Compare ${cmp.aFormatted} and ${cmp.bFormatted}:`,
        answer: cmp.relation,
        explanation: cmp.explanation,
      };
    }
    const base = pick(SPRINT_TIMES_TEN_BASES, rng);
    const op: 'mul10' | 'div10' = base >= 100_000 ? 'div10' : rng() < 0.5 ? 'mul10' : 'div10';
    const shifted = shiftWholeByTen(base, op);
    return {
      kind: 'whole-times-ten',
      id: `wt-${base}-${op}-${idSuffix}`,
      tab: 'place-value',
      base,
      op,
      prompt: `What is ${formatWholeComma(base)} ${op === 'mul10' ? '× 10' : '÷ 10'}?`,
      answer: String(shifted.result),
      explanation: shifted.message,
    };
  }

  if (chosenTab === 'round-whole') {
    const item = pick(SPRINT_ROUND_ITEMS, rng);
    const res = roundWholeNumber(item.value, item.roundTo);
    return {
      kind: 'round-whole',
      id: `rw-${item.value}-${item.roundTo}-${idSuffix}`,
      tab: 'round-whole',
      value: item.value,
      roundTo: item.roundTo,
      prompt: `Round ${res.formatted} to the nearest ${formatWholeComma(item.roundTo)}.`,
      answer: String(res.rounded),
      roundingResult: res,
      explanation: res.explanation,
    };
  }

  // decimals tab
  if (rng() < 0.5) {
    const [t, h] = pick(SPRINT_TENTHS_HUNDREDTHS, rng);
    const sum = addTenthsAndHundredths(t, h);
    return {
      kind: 'tenths-hundredths-add',
      id: `th-${t}-${h}-${idSuffix}`,
      tab: 'decimals',
      tenthsNum: t,
      hundredthsNum: h,
      prompt: `Find ${t}/10 + ${h}/100 as a decimal (0.xx):`,
      answer: sum.decimalStr,
      sumResult: sum,
      explanation: sum.explanation,
    };
  }

  const [pa, pb] = pick(DECIMAL_PAIR_PRESETS, rng);
  const flip = rng() < 0.5;
  const a = flip ? pb : pa;
  const b = flip ? pa : pb;
  const cmp = compareHundredthsDecimals(a, b);
  return {
    kind: 'decimal-compare',
    id: `dc-${a}-${b}-${idSuffix}`,
    tab: 'decimals',
    a: cmp.aRaw,
    b: cmp.bRaw,
    prompt: `Compare ${cmp.aRaw} and ${cmp.bRaw}:`,
    answer: cmp.relation,
    cmpResult: cmp,
    explanation: cmp.explanation,
  };
}

export function generateG4Unit4SprintProblem(
  tab?: G4Unit4Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4Unit4SprintProblem {
  let candidate = generateG4Unit4SprintCandidate(tab, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    const key = getG4Unit4SprintKey(candidate);
    if (
      candidate.id !== prevKey &&
      key !== prevKey &&
      !prevKey.startsWith(`${key}-`)
    ) {
      return candidate;
    }
    candidate = generateG4Unit4SprintCandidate(tab, rng);
  }
  return candidate;
}
