import { decimalsEqual } from './decimalsPlaceValue.ts';

export interface MultiplyValidation {
  valid: boolean;
  error?: string;
}

export interface OverlapMultiplySolution {
  aTenths: number; // 1..9
  bTenths: number; // 1..9
  aStr: string;
  bStr: string;
  overlapSquares: number;
  productStr: string;
  narration: string;
}

export interface AreaPart {
  label: string;
  valueInt: number; // scaled by 10^scale
  scale: number; // 0, 1, or 2 decimal places
}

export interface AreaCell {
  rowIdx: number;
  colIdx: number;
  rowLabel: string;
  colLabel: string;
  productStr: string;
  productScaled: number; // scaled by totalScale
  totalScale: number;
  explanation: string;
}

export interface AreaModelMultiplySolution {
  aStr: string;
  bStr: string;
  aInt: number;
  bInt: number;
  aPlaces: number;
  bPlaces: number;
  totalPlaces: number;
  rowParts: AreaPart[];
  colParts: AreaPart[];
  cells: AreaCell[]; // row-major
  productStr: string;
  productCompact: string;
  wholeShortcutProduct: number;
  isOverlapEligible: boolean;
  aTenths?: number;
  bTenths?: number;
}

export const MULTIPLY_PRESETS: Array<{
  label: string;
  tag: string;
  a: string;
  b: string;
  model: 'overlap' | 'area';
}> = [
  { label: '0.4 × 0.6', tag: 'Overlap Grid', a: '0.4', b: '0.6', model: 'overlap' },
  { label: '0.3 × 0.2', tag: 'Zero Place', a: '0.3', b: '0.2', model: 'overlap' },
  { label: '2.4 × 1.3', tag: '2×2 Area', a: '2.4', b: '1.3', model: 'area' },
  { label: '3.25 × 4', tag: 'Dec × Whole', a: '3.25', b: '4', model: 'area' },
];

function parseFactorExact(raw: string): { valid: boolean; intVal: number; places: number; normalized: string; error?: string } {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return { valid: false, intVal: 0, places: 0, normalized: '', error: 'Enter a positive number or decimal.' };
  }
  const [rawInt = '0', rawFrac = ''] = cleaned.split('.');
  const fracTrimmed = rawFrac.replace(/0+$/, '');
  if (fracTrimmed.length > 2) {
    return { valid: false, intVal: 0, places: 0, normalized: '', error: 'Enter up to 2 decimal places (hundredths).' };
  }
  const intTrimmed = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const digitsOnly = (intTrimmed + fracTrimmed).replace(/^0+(?=\d)/, '') || '0';
  const intVal = Number.parseInt(intTrimmed + fracTrimmed, 10);
  if (intVal <= 0) {
    return { valid: false, intVal: 0, places: 0, normalized: '', error: 'Enter a number greater than 0.' };
  }
  if (digitsOnly.length > 3 || Number(intTrimmed) > 99) {
    return { valid: false, intVal: 0, places: 0, normalized: '', error: 'Keep each factor to at most 3 digits (max 99.9) for a clear model.' };
  }
  const normalized = fracTrimmed.length > 0 ? `${intTrimmed}.${fracTrimmed}` : intTrimmed;
  return { valid: true, intVal, places: fracTrimmed.length, normalized };
}

function formatScaled(val: number, places: number): string {
  const safe = Math.max(0, Math.round(val));
  if (places === 0) return String(safe);
  const str = String(safe).padStart(places + 1, '0');
  const intPart = str.slice(0, str.length - places);
  const fracPart = str.slice(str.length - places);
  return `${intPart}.${fracPart}`;
}

function compactScaled(val: number, places: number): string {
  const full = formatScaled(val, places);
  if (!full.includes('.')) return full;
  const trimmed = full.replace(/\.?0+$/, '');
  return trimmed || '0';
}

export function validateMultiplyProblem(aRaw: string, bRaw: string): MultiplyValidation {
  const pa = parseFactorExact(aRaw);
  if (!pa.valid) return { valid: false, error: `First factor: ${pa.error}` };
  const pb = parseFactorExact(bRaw);
  if (!pb.valid) return { valid: false, error: `Second factor: ${pb.error}` };
  return { valid: true };
}

export function solveOverlapMultiply(aTenths: number, bTenths: number): OverlapMultiplySolution {
  const a = Math.min(9, Math.max(1, Math.round(aTenths)));
  const b = Math.min(9, Math.max(1, Math.round(bTenths)));
  const overlapSquares = a * b;
  const productStr = formatScaled(overlapSquares, 2);
  return {
    aTenths: a,
    bTenths: b,
    aStr: `0.${a}`,
    bStr: `0.${b}`,
    overlapSquares,
    productStr,
    narration: `${a} ${a === 1 ? 'tenth' : 'tenths'} × ${b} ${b === 1 ? 'tenth' : 'tenths'} = ${overlapSquares} ${overlapSquares === 1 ? 'hundredth' : 'hundredths'} = ${productStr}.${
      overlapSquares < 10 ? ' Notice the zero placeholder in the tenths place!' : ''
    }`,
  };
}

function decomposeFactorToParts(intVal: number, places: number): AreaPart[] {
  const full = formatScaled(intVal, places);
  const [intStr, fracStr = ''] = full.split('.');
  const parts: AreaPart[] = [];

  for (let i = 0; i < intStr.length; i++) {
    const d = Number(intStr[i]);
    if (d === 0) continue;
    const pwr = intStr.length - 1 - i;
    const val = d * 10 ** pwr;
    parts.push({ label: String(val), valueInt: val * 10 ** places, scale: places });
  }
  for (let i = 0; i < fracStr.length; i++) {
    const d = Number(fracStr[i]);
    if (d === 0) continue;
    const p = i + 1;
    const label = p === 1 ? `0.${d}` : `0.0${d}`;
    const scaledToPlaces = d * 10 ** (places - p);
    parts.push({ label, valueInt: scaledToPlaces, scale: places });
  }

  return parts.length > 0 ? parts : [{ label: full, valueInt: intVal, scale: places }];
}

export function solveAreaModelMultiply(aRaw: string, bRaw: string): AreaModelMultiplySolution {
  const check = validateMultiplyProblem(aRaw, bRaw);
  if (!check.valid) throw new Error(check.error ?? 'Invalid multiplication problem');

  const pa = parseFactorExact(aRaw);
  const pb = parseFactorExact(bRaw);
  const totalPlaces = pa.places + pb.places;
  const prodInt = pa.intVal * pb.intVal;

  const rowParts = decomposeFactorToParts(pa.intVal, pa.places);
  const colParts = decomposeFactorToParts(pb.intVal, pb.places);

  const cells: AreaCell[] = [];
  rowParts.forEach((rp, rIdx) => {
    colParts.forEach((cp, cIdx) => {
      const cellScaled = rp.valueInt * cp.valueInt;
      const cellFull = formatScaled(cellScaled, totalPlaces);
      const cellCompact = compactScaled(cellScaled, totalPlaces);
      cells.push({
        rowIdx: rIdx,
        colIdx: cIdx,
        rowLabel: rp.label,
        colLabel: cp.label,
        productStr: cellCompact,
        productScaled: cellScaled,
        totalScale: totalPlaces,
        explanation: `${rp.label} × ${cp.label} = ${cellCompact}${cellCompact !== cellFull ? ` (${cellFull})` : ''}`,
      });
    });
  });

  const isOverlapEligible =
    pa.places === 1 && pb.places === 1 && pa.intVal >= 1 && pa.intVal <= 9 && pb.intVal >= 1 && pb.intVal <= 9;

  return {
    aStr: pa.normalized,
    bStr: pb.normalized,
    aInt: pa.intVal,
    bInt: pb.intVal,
    aPlaces: pa.places,
    bPlaces: pb.places,
    totalPlaces,
    rowParts,
    colParts,
    cells,
    productStr: formatScaled(prodInt, totalPlaces),
    productCompact: compactScaled(prodInt, totalPlaces),
    wholeShortcutProduct: prodInt,
    isOverlapEligible,
    aTenths: isOverlapEligible ? pa.intVal : undefined,
    bTenths: isOverlapEligible ? pb.intVal : undefined,
  };
}

export function getMultiplyDiagnosticFeedback(
  expectedStr: string,
  userStr: string,
  totalPlaces?: number,
  context?: 'overlap' | 'partial' | 'sum'
): string {
  const cleaned = userStr.trim();
  if (!cleaned) return 'Enter a number to check your answer.';
  if (decimalsEqual(expectedStr, cleaned)) return 'Exact match!';

  // Check decimal-point misplacement (digits match ignoring '.')
  const expDigits = expectedStr.replace('.', '').replace(/^0+/, '') || '0';
  const usrDigits = cleaned.replace('.', '').replace(/^0+/, '') || '0';
  if (expDigits === usrDigits || expDigits.replace(/0+$/, '') === usrDigits.replace(/0+$/, '')) {
    if (context === 'sum') {
      return 'Your digits are right, just check the decimal point! Line up the decimal points when adding the partial products.';
    }
    return `Your digits are right, just check the decimal point!${
      totalPlaces !== undefined
        ? ` Together the factors have ${totalPlaces} decimal place${totalPlaces === 1 ? '' : 's'}, so count ${totalPlaces} place${totalPlaces === 1 ? '' : 's'} from the right.`
        : ' Count the total decimal places in both factors.'
    }`;
  }

  if (context === 'sum') {
    return 'Not quite — double-check your addition and line up the decimal points when adding partial products.';
  }
  if (context === 'partial') {
    return 'Not quite — double-check the multiplication digits and count the decimal places in both factors.';
  }
  return `Not quite — double-check the multiplication digits and place value (${expectedStr.includes('.') ? 'tenths × tenths = hundredths' : 'whole-number value'}).`;
}

const OVERLAP_QUESTIONS: Array<[number, number]> = [
  [4, 6], [3, 2], [5, 7], [8, 3], [2, 9], [6, 6], [7, 4], [5, 2], [3, 8], [9, 4],
];

const AREA_QUESTIONS: Array<[string, string]> = [
  ['2.4', '1.3'],
  ['3.25', '4'],
  ['1.5', '2.6'],
  ['0.6', '3.5'],
  ['4.2', '2.3'],
  ['2.15', '3'],
  ['1.8', '1.4'],
  ['3.6', '2.5'],
  ['5.4', '0.3'],
  ['1.25', '6'],
];

export function generateMultiplyProblem(options: {
  model: 'overlap' | 'area' | 'mixed';
  prevKey?: string;
}): { key: string; model: 'overlap' | 'area'; a: string; b: string } {
  const chosenModel: 'overlap' | 'area' =
    options.model === 'mixed' ? (Math.random() < 0.5 ? 'overlap' : 'area') : options.model;

  if (chosenModel === 'overlap') {
    const pool = OVERLAP_QUESTIONS.filter(([a, b]) => `o|0.${a}|0.${b}` !== options.prevKey);
    const list = pool.length > 0 ? pool : OVERLAP_QUESTIONS;
    const [a, b] = list[Math.floor(Math.random() * list.length)];
    return { key: `o|0.${a}|0.${b}`, model: 'overlap', a: `0.${a}`, b: `0.${b}` };
  }

  const pool = AREA_QUESTIONS.filter(([a, b]) => `a|${a}|${b}` !== options.prevKey);
  const list = pool.length > 0 ? pool : AREA_QUESTIONS;
  const [a, b] = list[Math.floor(Math.random() * list.length)];
  return { key: `a|${a}|${b}`, model: 'area', a, b };
}
