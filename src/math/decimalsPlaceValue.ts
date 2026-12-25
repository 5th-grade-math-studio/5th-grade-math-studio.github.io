export type DecimalPlaceKey =
  | 'hundreds'
  | 'tens'
  | 'ones'
  | 'tenths'
  | 'hundredths'
  | 'thousandths';

export interface DecimalPlaceMeta {
  key: DecimalPlaceKey;
  label: string;
  shortLabel: string;
  power: number; // 2, 1, 0, -1, -2, -3
  fractionLabel: string;
  unitLabel: string;
  roleClass: 'slate' | 'amber' | 'emerald' | 'rose';
}

export const DECIMAL_PLACES: DecimalPlaceMeta[] = [
  { key: 'hundreds', label: 'Hundreds', shortLabel: 'H', power: 2, fractionLabel: '100', unitLabel: '100', roleClass: 'slate' },
  { key: 'tens', label: 'Tens', shortLabel: 'T', power: 1, fractionLabel: '10', unitLabel: '10', roleClass: 'slate' },
  { key: 'ones', label: 'Ones', shortLabel: 'O', power: 0, fractionLabel: '1', unitLabel: '1', roleClass: 'slate' },
  { key: 'tenths', label: 'Tenths', shortLabel: 't', power: -1, fractionLabel: '1/10', unitLabel: '0.1', roleClass: 'amber' },
  { key: 'hundredths', label: 'Hundredths', shortLabel: 'h', power: -2, fractionLabel: '1/100', unitLabel: '0.01', roleClass: 'emerald' },
  { key: 'thousandths', label: 'Thousandths', shortLabel: 'th', power: -3, fractionLabel: '1/1000', unitLabel: '0.001', roleClass: 'rose' },
];

export interface ParsedDecimal {
  valid: boolean;
  canonical: string; // trimmed trailing fractional zeros, e.g., "4.3"
  rawNormalized: string; // keeps entered trailing zeros (up to 3 places), e.g., "4.30"
  intPart: string; // e.g., "4"
  fracPart: string; // e.g., "376"
  scaledThousandths: number; // exact integer value × 1000
  error?: string;
}

export interface DecimalDecomposition {
  canonical: string;
  digits: Record<DecimalPlaceKey, number | null>; // null for unused leading/trailing cells
  allDigits: Record<DecimalPlaceKey, number>;
  wordForm: string;
  expandedDecimal: string;
  expandedFraction: string;
  intValue: number;
  fracDigits: string;
}

export interface ShiftResult {
  valid: boolean;
  original: string;
  shift: -3 | -2 | -1 | 0 | 1 | 2 | 3;
  factorLabel: string;
  directionLabel: string;
  result: string;
  error?: string;
}

export interface ComparisonResult {
  aRaw: string;
  bRaw: string;
  aCanonical: string;
  bCanonical: string;
  relation: '<' | '>' | '=';
  alignedA: Record<DecimalPlaceKey, { digit: string; isAnnexed: boolean }>;
  alignedB: Record<DecimalPlaceKey, { digit: string; isAnnexed: boolean }>;
  decidingPlace: DecimalPlaceKey | null;
  decidingPlaceLabel: string | null;
  isLengthTrap: boolean;
  explanation: string;
}

export type RoundingTarget = 'ones' | 'tenths' | 'hundredths';

export interface RoundingResult {
  input: string;
  targetPlace: RoundingTarget;
  targetLabel: string;
  deciderPlace: DecimalPlaceKey;
  deciderLabel: string;
  lowerBound: string;
  midpoint: string;
  upperBound: string;
  targetDigit: number;
  deciderDigit: number;
  direction: 'down' | 'up';
  isExactMidpoint: boolean;
  positionRatio: number; // 0..1 across [lowerBound, upperBound]
  roundedStr: string;
  roundedCompact: string;
  explanation: string;
}

/** Exact parse for non-negative decimals up to 999.999 */
export function parseDecimal(raw: string): ParsedDecimal {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) {
    return { valid: false, canonical: '', rawNormalized: '', intPart: '', fracPart: '', scaledThousandths: 0, error: 'Enter a decimal number.' };
  }
  if (!/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return { valid: false, canonical: '', rawNormalized: '', intPart: '', fracPart: '', scaledThousandths: 0, error: 'Use digits and at most one decimal point.' };
  }
  const [rawInt = '0', rawFrac = ''] = cleaned.split('.');
  if (rawFrac.length > 3) {
    return { valid: false, canonical: '', rawNormalized: '', intPart: '', fracPart: '', scaledThousandths: 0, error: 'Enter up to 3 decimal places (thousandths).' };
  }
  const intTrimmed = rawInt.replace(/^0+(?=\d)/, '') || '0';
  if (intTrimmed.length > 3) {
    return { valid: false, canonical: '', rawNormalized: '', intPart: '', fracPart: '', scaledThousandths: 0, error: 'Enter a whole part from 0 to 999.' };
  }
  const fracTrimmed = rawFrac.replace(/0+$/, '');
  const rawNormalized = rawFrac.length > 0 ? `${intTrimmed}.${rawFrac}` : intTrimmed;
  const canonical = fracTrimmed.length > 0 ? `${intTrimmed}.${fracTrimmed}` : intTrimmed;
  const scaledThousandths =
    Number.parseInt(intTrimmed, 10) * 1000 + Number.parseInt(rawFrac.padEnd(3, '0') || '0', 10);

  return {
    valid: true,
    canonical,
    rawNormalized,
    intPart: intTrimmed,
    fracPart: rawFrac,
    scaledThousandths,
  };
}

export function formatFromThousandths(scaled: number, fixedPlaces?: number): string {
  const safe = Math.max(0, Math.round(scaled));
  const intPart = Math.floor(safe / 1000);
  const fracPart = String(safe % 1000).padStart(3, '0');
  if (fixedPlaces !== undefined) {
    if (fixedPlaces === 0) return String(intPart);
    return `${intPart}.${fracPart.slice(0, fixedPlaces)}`;
  }
  const trimmed = fracPart.replace(/0+$/, '');
  return trimmed.length > 0 ? `${intPart}.${trimmed}` : String(intPart);
}

const ONES_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS_WORDS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function wholeNumberToWords(n: number): string {
  if (n < 20) return ONES_WORDS[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? TENS_WORDS[t] : `${TENS_WORDS[t]}-${ONES_WORDS[o]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return rem === 0 ? `${ONES_WORDS[h]} hundred` : `${ONES_WORDS[h]} hundred ${wholeNumberToWords(rem)}`;
}

export function decomposeDecimal(raw: string): DecimalDecomposition {
  const parsed = parseDecimal(raw);
  if (!parsed.valid) {
    throw new Error(parsed.error ?? 'Invalid decimal');
  }
  const intStr = parsed.intPart;
  const fracStr = parsed.fracPart;
  const intPadded = intStr.padStart(3, ' ');
  const fracPadded = fracStr.padEnd(3, ' ');

  const allDigits: Record<DecimalPlaceKey, number> = {
    hundreds: intPadded[0] === ' ' ? 0 : Number(intPadded[0]),
    tens: intPadded[1] === ' ' ? 0 : Number(intPadded[1]),
    ones: Number(intPadded[2]),
    tenths: fracPadded[0] === ' ' ? 0 : Number(fracPadded[0]),
    hundredths: fracPadded[1] === ' ' ? 0 : Number(fracPadded[1]),
    thousandths: fracPadded[2] === ' ' ? 0 : Number(fracPadded[2]),
  };

  const digits: Record<DecimalPlaceKey, number | null> = {
    hundreds: intPadded[0] === ' ' ? null : Number(intPadded[0]),
    tens: intPadded[1] === ' ' ? null : Number(intPadded[1]),
    ones: Number(intPadded[2]),
    tenths: fracPadded[0] === ' ' ? null : Number(fracPadded[0]),
    hundredths: fracPadded[1] === ' ' ? null : Number(fracPadded[1]),
    thousandths: fracPadded[2] === ' ' ? null : Number(fracPadded[2]),
  };

  const intValue = Number.parseInt(intStr, 10);
  const fracTrimmed = fracStr.replace(/0+$/, '');

  // Word form
  let wordForm = wholeNumberToWords(intValue);
  if (fracTrimmed.length > 0) {
    const denomWord =
      fracTrimmed.length === 1
        ? Number(fracTrimmed) === 1 ? 'tenth' : 'tenths'
        : fracTrimmed.length === 2
          ? Number(fracTrimmed) === 1 ? 'hundredth' : 'hundredths'
          : Number(fracTrimmed) === 1 ? 'thousandth' : 'thousandths';
    const fracWord = `${wholeNumberToWords(Number.parseInt(fracTrimmed, 10))} ${denomWord}`;
    wordForm = intValue === 0 ? fracWord : `${wordForm} and ${fracWord}`;
  }

  // Expanded forms
  const decTerms: string[] = [];
  const fracTerms: string[] = [];
  if (allDigits.hundreds > 0) {
    decTerms.push(String(allDigits.hundreds * 100));
    fracTerms.push(`${allDigits.hundreds} × 100`);
  }
  if (allDigits.tens > 0) {
    decTerms.push(String(allDigits.tens * 10));
    fracTerms.push(`${allDigits.tens} × 10`);
  }
  if (allDigits.ones > 0) {
    decTerms.push(String(allDigits.ones));
    fracTerms.push(`${allDigits.ones} × 1`);
  }
  if (allDigits.tenths > 0) {
    decTerms.push(`0.${allDigits.tenths}`);
    fracTerms.push(`${allDigits.tenths}/10`);
  }
  if (allDigits.hundredths > 0) {
    decTerms.push(`0.0${allDigits.hundredths}`);
    fracTerms.push(`${allDigits.hundredths}/100`);
  }
  if (allDigits.thousandths > 0) {
    decTerms.push(`0.00${allDigits.thousandths}`);
    fracTerms.push(`${allDigits.thousandths}/1000`);
  }

  return {
    canonical: parsed.canonical,
    digits,
    allDigits,
    wordForm,
    expandedDecimal: decTerms.length > 0 ? decTerms.join(' + ') : '0',
    expandedFraction: fracTerms.length > 0 ? fracTerms.join(' + ') : '0',
    intValue,
    fracDigits: fracStr,
  };
}

/** Exact string-based digit shift by powers of 10 (no float drift) */
export function shiftDecimalPowerOf10(raw: string, shift: -3 | -2 | -1 | 0 | 1 | 2 | 3): ShiftResult {
  const parsed = parseDecimal(raw);
  const factorMap: Record<number, string> = {
    '-3': '÷ 1,000',
    '-2': '÷ 100',
    '-1': '÷ 10',
    '0': '× 1',
    '1': '× 10',
    '2': '× 100',
    '3': '× 1,000',
  };
  const dirMap: Record<number, string> = {
    '-3': 'Digits shift 3 places RIGHT',
    '-2': 'Digits shift 2 places RIGHT',
    '-1': 'Digits shift 1 place RIGHT',
    '0': 'No shift',
    '1': 'Digits shift 1 place LEFT',
    '2': 'Digits shift 2 places LEFT',
    '3': 'Digits shift 3 places LEFT',
  };

  if (!parsed.valid) {
    return {
      valid: false,
      original: raw,
      shift,
      factorLabel: factorMap[shift],
      directionLabel: dirMap[shift],
      result: '',
      error: parsed.error,
    };
  }

  if (shift === 0) {
    return {
      valid: true,
      original: parsed.canonical,
      shift,
      factorLabel: factorMap[shift],
      directionLabel: dirMap[shift],
      result: parsed.canonical,
    };
  }

  const combined = `${parsed.intPart}${parsed.fracPart}`;
  const decimalPos = parsed.intPart.length + shift;

  let intPart = '0';
  let fracPart = '';

  if (decimalPos <= 0) {
    intPart = '0';
    fracPart = '0'.repeat(Math.abs(decimalPos)) + combined;
  } else if (decimalPos >= combined.length) {
    intPart = combined + '0'.repeat(decimalPos - combined.length);
    fracPart = '';
  } else {
    intPart = combined.slice(0, decimalPos);
    fracPart = combined.slice(decimalPos);
  }

  intPart = intPart.replace(/^0+(?=\d)/, '') || '0';
  fracPart = fracPart.replace(/0+$/, '');

  if (intPart.length > 3) {
    return {
      valid: false,
      original: parsed.canonical,
      shift,
      factorLabel: factorMap[shift],
      directionLabel: dirMap[shift],
      result: '',
      error: 'Too large for the Hundreds–Thousandths chart (max 999.999).',
    };
  }
  if (fracPart.length > 3) {
    return {
      valid: false,
      original: parsed.canonical,
      shift,
      factorLabel: factorMap[shift],
      directionLabel: dirMap[shift],
      result: '',
      error: 'Smaller than thousandths (max 3 decimal places on this chart).',
    };
  }

  const result = fracPart.length > 0 ? `${intPart}.${fracPart}` : intPart;
  return {
    valid: true,
    original: parsed.canonical,
    shift,
    factorLabel: factorMap[shift],
    directionLabel: dirMap[shift],
    result,
  };
}

export function compareDecimals(aRaw: string, bRaw: string): ComparisonResult {
  const pa = parseDecimal(aRaw);
  const pb = parseDecimal(bRaw);
  if (!pa.valid) throw new Error(pa.error ?? 'Invalid first decimal');
  if (!pb.valid) throw new Error(pb.error ?? 'Invalid second decimal');

  const maxFracLen = Math.max(pa.fracPart.length, pb.fracPart.length);

  const aIntPad = pa.intPart.padStart(3, ' ');
  const bIntPad = pb.intPart.padStart(3, ' ');

  const alignedA = {} as Record<DecimalPlaceKey, { digit: string; isAnnexed: boolean }>;
  const alignedB = {} as Record<DecimalPlaceKey, { digit: string; isAnnexed: boolean }>;

  DECIMAL_PLACES.forEach((meta, idx) => {
    if (idx < 3) {
      const ca = aIntPad[idx];
      const cb = bIntPad[idx];
      alignedA[meta.key] = { digit: ca !== ' ' ? ca : '', isAnnexed: false };
      alignedB[meta.key] = { digit: cb !== ' ' ? cb : '', isAnnexed: false };
    } else {
      const fIdx = idx - 3;
      const ca = pa.fracPart[fIdx];
      const cb = pb.fracPart[fIdx];
      const used = fIdx < maxFracLen;
      alignedA[meta.key] = { digit: ca ?? (used ? '0' : ''), isAnnexed: ca === undefined && used };
      alignedB[meta.key] = { digit: cb ?? (used ? '0' : ''), isAnnexed: cb === undefined && used };
    }
  });

  let decidingPlace: DecimalPlaceKey | null = null;
  let decidingPlaceLabel: string | null = null;
  let relation: '<' | '>' | '=' = '=';

  for (const meta of DECIMAL_PLACES) {
    const da = Number(alignedA[meta.key].digit || '0');
    const db = Number(alignedB[meta.key].digit || '0');
    if (da !== db) {
      decidingPlace = meta.key;
      decidingPlaceLabel = meta.label;
      relation = da < db ? '<' : '>';
      break;
    }
  }

  // Length trap: student thinks more decimal digits always means bigger value
  const aFracLen = pa.fracPart.length;
  const bFracLen = pb.fracPart.length;
  const isLengthTrap =
    (relation === '>' && aFracLen < bFracLen) ||
    (relation === '<' && aFracLen > bFracLen) ||
    (relation === '=' && aFracLen !== bFracLen);

  let explanation = '';
  if (relation === '=') {
    explanation =
      pa.rawNormalized !== pb.rawNormalized
        ? `Both decimals are equal! Trailing zeros after the decimal point (${pa.rawNormalized} = ${pb.rawNormalized}) do not change the value.`
        : `Every place value matches from left to right, so ${pa.rawNormalized} = ${pb.rawNormalized}.`;
  } else if (decidingPlace && decidingPlaceLabel) {
    const da = Number(alignedA[decidingPlace].digit || '0');
    const db = Number(alignedB[decidingPlace].digit || '0');
    explanation = `Line up the decimal points and check left to right. The first place that differs is ${decidingPlaceLabel}: ${da} ${relation} ${db}, so ${pa.rawNormalized} ${relation} ${pb.rawNormalized}.`;
    if (isLengthTrap) {
      explanation += ` (Don't be tricked by extra digits — compare place by place!)`;
    }
  }

  return {
    aRaw: pa.rawNormalized,
    bRaw: pb.rawNormalized,
    aCanonical: pa.canonical,
    bCanonical: pb.canonical,
    relation,
    alignedA,
    alignedB,
    decidingPlace,
    decidingPlaceLabel,
    isLengthTrap,
    explanation,
  };
}

export function roundDecimal(raw: string, targetPlace: RoundingTarget): RoundingResult {
  const parsed = parseDecimal(raw);
  if (!parsed.valid) throw new Error(parsed.error ?? 'Invalid decimal');

  const scaled = parsed.scaledThousandths;
  const stepSize = targetPlace === 'ones' ? 1000 : targetPlace === 'tenths' ? 100 : 10;
  const fixedPlaces = targetPlace === 'ones' ? 0 : targetPlace === 'tenths' ? 1 : 2;
  const deciderPlace: DecimalPlaceKey =
    targetPlace === 'ones' ? 'tenths' : targetPlace === 'tenths' ? 'hundredths' : 'thousandths';
  const targetLabel =
    targetPlace === 'ones' ? 'Ones' : targetPlace === 'tenths' ? 'Tenths' : 'Hundredths';
  const deciderLabel =
    deciderPlace === 'tenths' ? 'Tenths' : deciderPlace === 'hundredths' ? 'Hundredths' : 'Thousandths';

  const lowerScaled = Math.floor(scaled / stepSize) * stepSize;
  const upperScaled = lowerScaled + stepSize;
  const midScaled = lowerScaled + stepSize / 2;
  const rem = scaled - lowerScaled; // 0 .. stepSize-1
  const deciderUnit = stepSize / 10;
  const deciderDigit = Math.floor(rem / deciderUnit);
  const decomp = decomposeDecimal(parsed.rawNormalized);
  const targetDigit = decomp.allDigits[targetPlace];

  // Exact midpoint rounds UP (5 or higher rounds up)
  const direction: 'down' | 'up' = rem >= stepSize / 2 ? 'up' : 'down';
  const isExactMidpoint = rem === stepSize / 2;
  const roundedScaled = direction === 'up' ? upperScaled : lowerScaled;

  const lowerBound = formatFromThousandths(lowerScaled, fixedPlaces);
  const upperBound = formatFromThousandths(upperScaled, fixedPlaces);
  const midpoint = formatFromThousandths(midScaled, fixedPlaces + 1);
  const roundedStr = formatFromThousandths(roundedScaled, fixedPlaces);
  const roundedCompact = formatFromThousandths(roundedScaled);
  const positionRatio = rem / stepSize;

  let explanation = '';
  if (direction === 'up') {
    explanation = isExactMidpoint
      ? `${parsed.rawNormalized} lands right on the midpoint ${midpoint} (decider digit is 5), so we round UP to ${roundedStr}.`
      : `Look at the ${deciderLabel} digit (${deciderDigit}). Since ${deciderDigit} ≥ 5, ${parsed.rawNormalized} is closer to ${upperBound} — round UP to ${roundedStr}.`;
  } else {
    explanation = `Look at the ${deciderLabel} digit (${deciderDigit}). Since ${deciderDigit} < 5, ${parsed.rawNormalized} is closer to ${lowerBound} — round DOWN to ${roundedStr}.`;
  }

  return {
    input: parsed.rawNormalized,
    targetPlace,
    targetLabel,
    deciderPlace,
    deciderLabel,
    lowerBound,
    midpoint,
    upperBound,
    targetDigit,
    deciderDigit,
    direction,
    isExactMidpoint,
    positionRatio,
    roundedStr,
    roundedCompact,
    explanation,
  };
}

/** Exact parse for non-negative decimals up to 1000.000 (for equality/rounding checks beyond the H..th chart) */
function parseDecimalUpTo1000(raw: string): { valid: boolean; scaledThousandths: number } {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return { valid: false, scaledThousandths: 0 };
  }
  const [rawInt = '0', rawFrac = ''] = cleaned.split('.');
  if (rawFrac.length > 3) {
    return { valid: false, scaledThousandths: 0 };
  }
  const intTrimmed = rawInt.replace(/^0+(?=\d)/, '') || '0';
  if (intTrimmed.length > 4) {
    return { valid: false, scaledThousandths: 0 };
  }
  const scaledThousandths =
    Number.parseInt(intTrimmed, 10) * 1000 + Number.parseInt(rawFrac.padEnd(3, '0') || '0', 10);
  if (scaledThousandths > 1000000) {
    return { valid: false, scaledThousandths: 0 };
  }
  return { valid: true, scaledThousandths };
}

/** Check if two decimal strings represent the same exact numeric value */
export function decimalsEqual(a: string, b: string): boolean {
  const pa = parseDecimalUpTo1000(a);
  const pb = parseDecimalUpTo1000(b);
  if (!pa.valid || !pb.valid) return false;
  return pa.scaledThousandths === pb.scaledThousandths;
}

export function getDecimalCompareFeedback(result: ComparisonResult, userChoice: '<' | '>' | '='): string {
  if (result.relation === '=' && userChoice !== '=') {
    return `Look closely! If you annex trailing zeros, ${result.aRaw} and ${result.bRaw} line up identically in every place value.`;
  }
  if (result.isLengthTrap && userChoice !== result.relation) {
    return `Watch out for the length trap! More digits after the decimal point doesn't always mean bigger. Compare the ${result.decidingPlaceLabel} place first.`;
  }
  if (result.decidingPlace && result.decidingPlaceLabel) {
    return `Check the ${result.decidingPlaceLabel} column: ${result.alignedA[result.decidingPlace].digit} vs ${result.alignedB[result.decidingPlace].digit}. Which digit is greater?`;
  }
  return `Try lining up the decimal points and checking each place from left to right.`;
}

export function getRoundingFeedback(result: RoundingResult, userValue: string): string {
  const parsed = parseDecimalUpTo1000(userValue);
  if (!parsed.valid) {
    return 'Enter a decimal number (digits and at most one decimal point).';
  }
  const opposite = result.direction === 'up' ? result.lowerBound : result.upperBound;
  if (decimalsEqual(userValue, opposite)) {
    return result.direction === 'up'
      ? `Close! You rounded down, but the ${result.deciderLabel} digit is ${result.deciderDigit} (5 or more), so round UP to the next ${result.targetLabel.toLowerCase()} benchmark.`
      : `Close! You rounded up, but the ${result.deciderLabel} digit is ${result.deciderDigit} (4 or less), so round DOWN to the lower ${result.targetLabel.toLowerCase()} benchmark.`;
  }
  if (result.direction === 'up' && result.targetDigit === 9) {
    return `Carry-over watch! Rounding the 9 up makes 10 in that place, so regroup 1 into the next place left.`;
  }
  return `Check which benchmark ${result.input} is closest to: ${result.lowerBound} or ${result.upperBound} (midpoint is ${result.midpoint}).`;
}

// Curated generators for Guided & Sprint
const PLACE_VALUE_QUESTIONS: Array<{ number: string; shift: -1 | 1 | 2 | -2 }> = [
  { number: '0.47', shift: 1 },
  { number: '3.25', shift: 1 },
  { number: '0.8', shift: 2 },
  { number: '45.6', shift: -1 },
  { number: '12.4', shift: -1 },
  { number: '340', shift: -2 },
  { number: '6.09', shift: 1 },
  { number: '0.05', shift: 2 },
  { number: '7.3', shift: -1 },
  { number: '2.18', shift: 1 },
  { number: '90.5', shift: -1 },
  { number: '1.6', shift: 2 },
  { number: '5.4', shift: -2 },
  { number: '0.32', shift: 1 },
];

const COMPARE_PAIRS: Array<[string, string]> = [
  ['3.4', '3.38'],
  ['0.6', '0.60'],
  ['4.09', '4.1'],
  ['12.50', '12.5'],
  ['0.405', '0.45'],
  ['7.28', '7.82'],
  ['2.309', '2.31'],
  ['5.7', '5.699'],
  ['0.08', '0.8'],
  ['9.45', '9.405'],
  ['1.2', '1.19'],
  ['6.070', '6.07'],
  ['0.51', '0.509'],
  ['8.14', '8.4'],
];

const ROUND_ITEMS: Array<{ value: string; target: RoundingTarget }> = [
  { value: '4.672', target: 'tenths' },
  { value: '2.96', target: 'tenths' },
  { value: '6.35', target: 'tenths' },
  { value: '8.42', target: 'ones' },
  { value: '12.74', target: 'ones' },
  { value: '3.486', target: 'hundredths' },
  { value: '5.996', target: 'hundredths' },
  { value: '7.51', target: 'ones' },
  { value: '0.845', target: 'hundredths' },
  { value: '9.239', target: 'tenths' },
  { value: '14.5', target: 'ones' },
  { value: '1.604', target: 'hundredths' },
];

function pickRandom<T>(items: T[], excludeIndex?: number): { item: T; index: number } {
  if (items.length <= 1) return { item: items[0], index: 0 };
  let idx = Math.floor(Math.random() * items.length);
  if (excludeIndex !== undefined && idx === excludeIndex) {
    idx = (idx + 1) % items.length;
  }
  return { item: items[idx], index: idx };
}

export function generateShiftQuestion(prev?: string) {
  const pool = PLACE_VALUE_QUESTIONS.filter((q) => `${q.number}|${q.shift}` !== prev);
  const { item } = pickRandom(pool.length > 0 ? pool : PLACE_VALUE_QUESTIONS);
  const shifted = shiftDecimalPowerOf10(item.number, item.shift);
  return {
    key: `${item.number}|${item.shift}`,
    number: item.number,
    shift: item.shift,
    factorLabel: shifted.factorLabel,
    answer: shifted.result,
  };
}

export function generateCompareQuestion(prev?: string) {
  const pool = COMPARE_PAIRS.filter(([a, b]) => `${a}|${b}` !== prev);
  const { item } = pickRandom(pool.length > 0 ? pool : COMPARE_PAIRS);
  const flip = Math.random() < 0.5;
  const a = flip ? item[1] : item[0];
  const b = flip ? item[0] : item[1];
  return {
    key: `${item[0]}|${item[1]}`,
    a,
    b,
    result: compareDecimals(a, b),
  };
}

export function generateRoundQuestion(prev?: string) {
  const pool = ROUND_ITEMS.filter((r) => `${r.value}|${r.target}` !== prev);
  const { item } = pickRandom(pool.length > 0 ? pool : ROUND_ITEMS);
  return {
    key: `${item.value}|${item.target}`,
    value: item.value,
    target: item.target,
    result: roundDecimal(item.value, item.target),
  };
}

export function generateIdentifyDigitQuestion(prev?: string) {
  const candidates = ['34.682', '127.059', '8.473', '50.916', '6.208', '491.35', '0.749', '23.804'];
  const pool = candidates.filter((c) => c !== prev);
  const { item } = pickRandom(pool.length > 0 ? pool : candidates);
  const targetPlaces: DecimalPlaceKey[] = ['tenths', 'hundredths', 'thousandths', 'ones', 'tens'];
  const decomp = decomposeDecimal(item);
  const available = targetPlaces.filter((p) => decomp.digits[p] !== null);
  const { item: place } = pickRandom(available);
  const meta = DECIMAL_PLACES.find((m) => m.key === place)!;
  return {
    key: item,
    number: item,
    place,
    placeLabel: meta.label,
    answer: String(decomp.allDigits[place]),
  };
}

export type DecimalSubTopic = 'place-value' | 'compare' | 'round';

export interface DecimalDemoStep {
  narration: string;
  shiftVal?: string;
  shiftDir?: 'left' | 'right' | null;
  highlightPlace?: DecimalPlaceKey | null;
  compareA?: string;
  compareB?: string;
  annexZeros?: boolean;
  activeCol?: DecimalPlaceKey | null;
  revealRelation?: boolean;
  roundVal?: string;
  roundTarget?: RoundingTarget;
  revealBounds?: boolean;
  revealMidpoint?: boolean;
  revealMarker?: boolean;
  revealAnswer?: boolean;
}

export interface DecimalDemoSlide {
  id: string;
  label: string;
  tag: string;
  topic: DecimalSubTopic;
  steps: DecimalDemoStep[];
}

export const DECIMAL_DEMO_PRESETS: DecimalDemoSlide[] = [
  {
    id: 'shift-047',
    label: '0.47 × 10',
    tag: 'Digit Shift',
    topic: 'place-value',
    steps: [
      {
        narration: 'Start with 0.47 on the chart: 4 tenths (0.4) and 7 hundredths (0.07).',
        shiftVal: '0.47',
        shiftDir: null,
        highlightPlace: null,
      },
      {
        narration: 'Notice the decimal point is anchored! When we multiply by 10, every digit grows 10 times bigger.',
        shiftVal: '0.47',
        shiftDir: null,
        highlightPlace: 'tenths',
      },
      {
        narration: 'Shift every digit ONE place LEFT: 4 tenths becomes 4 ones, and 7 hundredths becomes 7 tenths. Result: 4.7!',
        shiftVal: '4.7',
        shiftDir: 'left',
        highlightPlace: 'ones',
      },
    ],
  },
  {
    id: 'compare-trap',
    label: '3.4 vs 3.38',
    tag: 'Length Trap',
    topic: 'compare',
    steps: [
      {
        narration: 'Watch out for the length trap! Many students guess 3.38 is bigger because it has more digits.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: false,
        activeCol: null,
        revealRelation: false,
      },
      {
        narration: 'Step 1: Line up the decimal points and annex a trailing zero so 3.4 reads as 3.40.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: true,
        activeCol: null,
        revealRelation: false,
      },
      {
        narration: 'Step 2: Compare left to right! Ones are tied (3 = 3), so move to the Tenths column.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: true,
        activeCol: 'ones',
        revealRelation: false,
      },
      {
        narration: 'Step 3: In Tenths, 4 > 3! That decides it right away — 3.4 > 3.38.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: true,
        activeCol: 'tenths',
        revealRelation: true,
      },
    ],
  },
  {
    id: 'round-4672',
    label: 'Round 4.672',
    tag: 'To Tenths',
    topic: 'round',
    steps: [
      {
        narration: 'We want to round 4.672 to the nearest Tenth. First find the two tenth benchmarks it sits between.',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: false,
        revealMarker: false,
        revealAnswer: false,
      },
      {
        narration: 'Add the midpoint halfway between 4.6 and 4.7: that is 4.65.',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: false,
        revealAnswer: false,
      },
      {
        narration: 'Plot 4.672 on the line. Notice the Hundredths decider digit is 7, which is past the midpoint!',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: false,
      },
      {
        narration: 'Since 7 ≥ 5, 4.672 is closer to 4.7 — round UP to 4.7!',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: true,
      },
    ],
  },
  {
    id: 'round-carry',
    label: 'Round 2.96',
    tag: 'Carry-Over 9',
    topic: 'round',
    steps: [
      {
        narration: 'Rounding a 9 can feel tricky! Between which two tenths does 2.96 lie?',
        roundVal: '2.96',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: false,
        revealMarker: false,
        revealAnswer: false,
      },
      {
        narration: 'One tenth above 2.9 is 3.0 (ten tenths regroup into 1 whole!). The midpoint is 2.95.',
        roundVal: '2.96',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: false,
      },
      {
        narration: 'The decider digit is 6 (≥ 5), so 2.96 rounds UP to 3.0!',
        roundVal: '2.96',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: true,
      },
    ],
  },
];

export function buildDecimalShiftDemoSlide(
  rawVal: string,
  shiftExponent: -3 | -2 | -1 | 0 | 1 | 2 | 3
): { ok: true; slide: DecimalDemoSlide; factorLabel: string; original: string } | { ok: false; error: string } {
  const parsed = parseDecimal(rawVal);
  if (!parsed.valid) {
    return { ok: false, error: parsed.error ?? 'Enter a valid decimal.' };
  }
  const shifted = shiftDecimalPowerOf10(parsed.canonical, shiftExponent);
  if (!shifted.valid) {
    return { ok: false, error: shifted.error ?? 'Result is out of chart range.' };
  }
  const dirWord = shiftExponent > 0 ? 'LEFT' : 'RIGHT';
  const places = Math.abs(shiftExponent);
  return {
    ok: true,
    factorLabel: shifted.factorLabel,
    original: shifted.original,
    slide: {
      id: `custom-shift-${shifted.original}-${shiftExponent}`,
      label: `${shifted.original} ${shifted.factorLabel}`,
      tag: 'Custom',
      topic: 'place-value',
      steps: [
        {
          narration: `Start with ${shifted.original} on the place-value chart.`,
          shiftVal: shifted.original,
          shiftDir: null,
          highlightPlace: null,
        },
        {
          narration: `The decimal point is anchored! ${shifted.factorLabel} shifts every digit ${places} place${places === 1 ? '' : 's'} ${dirWord}.`,
          shiftVal: shifted.original,
          shiftDir: null,
          highlightPlace: shiftExponent > 0 ? 'ones' : 'tenths',
        },
        {
          narration: `Result: ${shifted.original} ${shifted.factorLabel} = ${shifted.result}. (${shifted.directionLabel})`,
          shiftVal: shifted.result,
          shiftDir: shiftExponent > 0 ? 'left' : 'right',
          highlightPlace: null,
        },
      ],
    },
  };
}

export function buildDecimalCompareDemoSlide(
  rawA: string,
  rawB: string
): { ok: true; slide: DecimalDemoSlide } | { ok: false; error: string } {
  const pa = parseDecimal(rawA);
  if (!pa.valid) {
    return { ok: false, error: pa.error ?? 'Enter a valid first decimal.' };
  }
  const pb = parseDecimal(rawB);
  if (!pb.valid) {
    return { ok: false, error: pb.error ?? 'Enter a valid second decimal.' };
  }
  const res = compareDecimals(pa.rawNormalized, pb.rawNormalized);
  return {
    ok: true,
    slide: {
      id: `custom-compare-${res.aRaw}-${res.bRaw}`,
      label: `${res.aRaw} vs ${res.bRaw}`,
      tag: 'Custom',
      topic: 'compare',
      steps: [
        {
          narration: `Compare ${res.aRaw} and ${res.bRaw}. First place both decimals on the aligned grid.`,
          compareA: res.aRaw,
          compareB: res.bRaw,
          annexZeros: false,
          activeCol: null,
          revealRelation: false,
        },
        {
          narration: `Step 1: Line up the decimal points and annex trailing zeros so both numbers reach the same place value.`,
          compareA: res.aRaw,
          compareB: res.bRaw,
          annexZeros: true,
          activeCol: null,
          revealRelation: false,
        },
        {
          narration:
            res.decidingPlace && res.decidingPlaceLabel
              ? `Step 2: Compare left to right — look at the ${res.decidingPlaceLabel} column first!`
              : `Step 2: Check every place from left to right — every column matches!`,
          compareA: res.aRaw,
          compareB: res.bRaw,
          annexZeros: true,
          activeCol: res.decidingPlace,
          revealRelation: false,
        },
        {
          narration: res.explanation,
          compareA: res.aRaw,
          compareB: res.bRaw,
          annexZeros: true,
          activeCol: res.decidingPlace,
          revealRelation: true,
        },
      ],
    },
  };
}

export function buildDecimalRoundDemoSlide(
  rawVal: string,
  target: RoundingTarget
): { ok: true; slide: DecimalDemoSlide } | { ok: false; error: string } {
  const p = parseDecimal(rawVal);
  if (!p.valid) {
    return { ok: false, error: p.error ?? 'Enter a valid decimal to round.' };
  }
  const res = roundDecimal(p.rawNormalized, target);
  return {
    ok: true,
    slide: {
      id: `custom-round-${res.input}-${target}`,
      label: `Round ${res.input}`,
      tag: 'Custom',
      topic: 'round',
      steps: [
        {
          narration: `Round ${res.input} to the nearest ${res.targetLabel}. It sits between ${res.lowerBound} and ${res.upperBound}.`,
          roundVal: res.input,
          roundTarget: target,
          revealBounds: true,
          revealMidpoint: false,
          revealMarker: false,
          revealAnswer: false,
        },
        {
          narration: `Add the midpoint halfway between ${res.lowerBound} and ${res.upperBound}: ${res.midpoint}.`,
          roundVal: res.input,
          roundTarget: target,
          revealBounds: true,
          revealMidpoint: true,
          revealMarker: false,
          revealAnswer: false,
        },
        {
          narration: `Plot ${res.input} on the line. The ${res.deciderLabel} decider digit is ${res.deciderDigit}.`,
          roundVal: res.input,
          roundTarget: target,
          revealBounds: true,
          revealMidpoint: true,
          revealMarker: true,
          revealAnswer: false,
        },
        {
          narration: res.explanation,
          roundVal: res.input,
          roundTarget: target,
          revealBounds: true,
          revealMidpoint: true,
          revealMarker: true,
          revealAnswer: true,
        },
      ],
    },
  };
}
