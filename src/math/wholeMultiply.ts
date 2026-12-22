export interface WholePart {
  label: string;
  value: number;
}

export interface WholeAreaCell {
  rowIdx: number;
  colIdx: number;
  rowVal: number;
  colVal: number;
  product: number;
  explanation: string;
}

export interface WholeMultiplySolution {
  a: number;
  b: number;
  rowParts: WholePart[]; // from b (multiplier rows) or a
  colParts: WholePart[]; // from a (multiplicand cols)
  cells: WholeAreaCell[];
  onesRowProduct: number; // a * (b % 10)
  tensDigit: number; // Math.floor(b / 10)
  tensRowBase: number; // a * tensDigit
  tensRowProduct: number; // a * (tensDigit * 10)
  product: number;
  onesCarries: number[]; // carry digits above a when multiplying by ones digit
  tensCarries: number[]; // carry digits above a when multiplying by tens digit
}

export const WHOLE_MULT_PRESETS: Array<{ label: string; tag: string; a: number; b: number }> = [
  { label: '34 × 26', tag: '2×2 Digit', a: 34, b: 26 },
  { label: '342 × 26', tag: '3×2 Digit', a: 342, b: 26 },
  { label: '408 × 35', tag: 'Zero Hold', a: 408, b: 35 },
  { label: '125 × 48', tag: 'Friendly', a: 125, b: 48 },
];

export function validateWholeMultiply(rawA: string | number, rawB: string | number): {
  valid: boolean;
  a?: number;
  b?: number;
  error?: string;
} {
  const sa = String(rawA).replace(/,/g, '').trim();
  const sb = String(rawB).replace(/,/g, '').trim();
  if (!/^\d+$/.test(sa) || !/^\d+$/.test(sb)) {
    return { valid: false, error: 'Enter whole numbers only.' };
  }
  const a = Number.parseInt(sa, 10);
  const b = Number.parseInt(sb, 10);
  if (a < 10 || a > 999) {
    return { valid: false, error: 'First factor should be a 2-digit or 3-digit whole number (10 to 999).' };
  }
  if (b < 11 || b > 99) {
    return { valid: false, error: 'Second factor should be a 2-digit whole number (11 to 99).' };
  }
  return { valid: true, a, b };
}

function decomposeWhole(n: number): WholePart[] {
  const str = String(n);
  const parts: WholePart[] = [];
  for (let i = 0; i < str.length; i++) {
    const d = Number(str[i]);
    if (d === 0) continue;
    const pwr = str.length - 1 - i;
    const val = d * 10 ** pwr;
    parts.push({ label: String(val), value: val });
  }
  return parts.length > 0 ? parts : [{ label: String(n), value: n }];
}

function computeRowCarries(a: number, singleDigit: number): number[] {
  const digits = String(a).split('').map(Number);
  const carries = new Array(digits.length).fill(0);
  let carry = 0;
  for (let i = digits.length - 1; i >= 0; i--) {
    const prod = digits[i] * singleDigit + carry;
    carry = Math.floor(prod / 10);
    if (i > 0) carries[i - 1] = carry;
  }
  return carries;
}

export function solveWholeMultiply(a: number, b: number): WholeMultiplySolution {
  const check = validateWholeMultiply(a, b);
  if (!check.valid || check.a === undefined || check.b === undefined) {
    throw new Error(check.error ?? 'Invalid whole-number multiplication');
  }

  const colParts = decomposeWhole(check.a);
  const rowParts = decomposeWhole(check.b);

  const cells: WholeAreaCell[] = [];
  rowParts.forEach((rp, rIdx) => {
    colParts.forEach((cp, cIdx) => {
      const prod = rp.value * cp.value;
      cells.push({
        rowIdx: rIdx,
        colIdx: cIdx,
        rowVal: rp.value,
        colVal: cp.value,
        product: prod,
        explanation: `${rp.value} × ${cp.value} = ${prod.toLocaleString('en-US')}`,
      });
    });
  });

  const onesDigit = check.b % 10;
  const tensDigit = Math.floor(check.b / 10);
  const onesRowProduct = check.a * onesDigit;
  const tensRowBase = check.a * tensDigit;
  const tensRowProduct = check.a * (tensDigit * 10);

  return {
    a: check.a,
    b: check.b,
    rowParts,
    colParts,
    cells,
    onesRowProduct,
    tensDigit,
    tensRowBase,
    tensRowProduct,
    product: check.a * check.b,
    onesCarries: computeRowCarries(check.a, onesDigit),
    tensCarries: computeRowCarries(check.a, tensDigit),
  };
}

export function getWholeMultiplyFeedback(
  expected: number,
  userVal: number,
  isTensRow = false,
  isSumStep = false
): string {
  if (!Number.isFinite(userVal)) return 'Enter a whole number.';
  if (isTensRow && userVal * 10 === expected) {
    return `Watch the zero placeholder! Because you're multiplying by TENS, place a 0 in the ones spot first (${expected.toLocaleString('en-US')}, not ${userVal.toLocaleString('en-US')}).`;
  }
  if (userVal * 10 === expected || userVal === expected * 10) {
    return `Close! Check the number of trailing zeros carefully.`;
  }
  if (isSumStep) {
    return userVal < expected
      ? `Too small — double-check your addition and any regrouped carries.`
      : `Too big — double-check your addition and any regrouped carries.`;
  }
  return userVal < expected
    ? `Too small — double-check your multiplication and any regrouped carries.`
    : `Too big — double-check your multiplication and any regrouped carries.`;
}

export function generateRandomWholeMultiply(digits: '2x2' | '3x2'): { a: number; b: number } {
  const minA = digits === '2x2' ? 12 : 112;
  const maxA = digits === '2x2' ? 89 : 599;
  const a = Math.floor(Math.random() * (maxA - minA + 1)) + minA;
  const b = Math.floor(Math.random() * 78) + 12; // 12..89
  return { a, b };
}
