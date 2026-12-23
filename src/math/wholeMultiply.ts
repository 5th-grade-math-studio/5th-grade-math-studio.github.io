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
}

export type WholeMultiplyAlgoPhase = 'ones' | 'tens' | 'sum';

export type WholeMultiplyAlgoStepKind =
  | 'multiply-digit'
  | 'zero-placeholder'
  | 'add-column';

export interface WholeMultiplyAlgoStep {
  index: number;
  phase: WholeMultiplyAlgoPhase;
  kind: WholeMultiplyAlgoStepKind;
  multiplierDigit: number | null;
  aDigit: number | null;
  aCol: number | null;
  bCol: number | null;
  r1Digit: number | null;
  r2Digit: number | null;
  carryIn: number;
  baseWithoutCarry: number;
  expectedInput: number;
  writeCol: number;
  writeDigit: number;
  spillCol: number | null;
  spillDigit: number | null;
  carryOut: number;
  carryTargetCol: number | null;
  areaCellIdx: number | null;
  placeLabel: string;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export interface WholeMultiplyAlgoPlan {
  a: number;
  b: number;
  totalCols: number;
  hasTensPhase: boolean;
  steps: WholeMultiplyAlgoStep[];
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

const SHORT_PLACE_LABELS = ['M', 'HTh', 'TTh', 'Th', 'H', 'T', 'O'];
const FULL_PLACE_WORDS = [
  'ones',
  'tens',
  'hundreds',
  'thousands',
  'ten-thousands',
  'hundred-thousands',
  'millions',
];

function buildPlaceLabels(totalCols: number): string[] {
  if (totalCols <= SHORT_PLACE_LABELS.length) {
    return SHORT_PLACE_LABELS.slice(SHORT_PLACE_LABELS.length - totalCols);
  }
  const extraCount = totalCols - SHORT_PLACE_LABELS.length;
  const extra: string[] = [];
  for (let i = extraCount; i >= 1; i--) {
    extra.push(`10^${SHORT_PLACE_LABELS.length - 1 + i}`);
  }
  return [...extra, ...SHORT_PLACE_LABELS];
}

function placeWordForCol(col: number, totalCols: number): string {
  const offsetFromRight = totalCols - 1 - col;
  if (offsetFromRight >= 0 && offsetFromRight < FULL_PLACE_WORDS.length) {
    return FULL_PLACE_WORDS[offsetFromRight];
  }
  return `10^${offsetFromRight}s`;
}

function rightAlignDigits(digitsStr: string, totalCols: number): Array<number | null> {
  const aligned: Array<number | null> = new Array(totalCols).fill(null);
  const startCol = totalCols - digitsStr.length;
  for (let i = 0; i < digitsStr.length; i++) {
    aligned[startCol + i] = Number(digitsStr[i]);
  }
  return aligned;
}

interface ComputedAlgoLayout {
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
  hasTensPhase: boolean;
  steps: WholeMultiplyAlgoStep[];
}

function computeAlgoLayout(
  a: number,
  b: number,
  cells: WholeAreaCell[]
): ComputedAlgoLayout {
  const aStr = String(a);
  const bStr = String(b);
  const prodStr = String(a * b);
  const totalCols = Math.max(aStr.length, bStr.length, prodStr.length);
  const placeLabels = buildPlaceLabels(totalCols);

  const aAligned = rightAlignDigits(aStr, totalCols);
  const bAligned = rightAlignDigits(bStr, totalCols);

  const onesRowAligned: Array<number | null> = new Array(totalCols).fill(null);
  const tensRowAligned: Array<number | null> = new Array(totalCols).fill(null);
  const sumAligned: Array<number | null> = new Array(totalCols).fill(null);
  const onesCarriesAligned: number[] = new Array(totalCols).fill(0);
  const tensCarriesAligned: number[] = new Array(totalCols).fill(0);
  const additionCarries: number[] = new Array(totalCols).fill(0);

  const steps: WholeMultiplyAlgoStep[] = [];
  const aStartCol = totalCols - aStr.length;
  const onesDigit = b % 10;
  const tensDigit = Math.floor(b / 10);
  const hasTensPhase = tensDigit > 0;

  const findAreaCellIdx = (rowVal: number, colVal: number): number | null => {
    const idx = cells.findIndex((c) => c.rowVal === rowVal && c.colVal === colVal);
    return idx >= 0 ? idx : null;
  };

  // Phase 1: Multiply a by onesDigit right-to-left
  let carryIn = 0;
  const onesBCol = totalCols - 1;
  for (let i = aStr.length - 1; i >= 0; i--) {
    const aDigit = Number(aStr[i]);
    const aCol = aStartCol + i;
    const writeCol = aCol;
    const baseWithoutCarry = aDigit * onesDigit;
    const raw = baseWithoutCarry + carryIn;
    const writeDigit = raw % 10;

    let carryOut = 0;
    let carryTargetCol: number | null = null;
    let spillCol: number | null = null;
    let spillDigit: number | null = null;

    if (i > 0) {
      carryOut = Math.floor(raw / 10);
      if (carryOut > 0) {
        carryTargetCol = aCol - 1;
        onesCarriesAligned[carryTargetCol] = carryOut;
      }
    } else if (raw >= 10) {
      spillCol = aCol - 1;
      spillDigit = Math.floor(raw / 10);
    }

    onesRowAligned[writeCol] = writeDigit;
    if (spillCol !== null && spillDigit !== null) {
      onesRowAligned[spillCol] = spillDigit;
    }

    const aPlaceVal = aDigit * 10 ** (aStr.length - 1 - i);
    const areaCellIdx =
      aDigit > 0 && onesDigit > 0 ? findAreaCellIdx(onesDigit, aPlaceVal) : null;

    const placeLabel = placeWordForCol(writeCol, totalCols);
    const promptTitle =
      carryIn > 0
        ? `Multiply and add the carry: ${onesDigit} × ${aDigit} + ${carryIn} = ?`
        : `Multiply ${placeLabel}: ${onesDigit} × ${aDigit} = ?`;

    const promptTip =
      carryIn > 0
        ? `Multiply ${onesDigit} × ${aDigit} first, then add the +${carryIn} carry.`
        : aDigit === 0 || onesDigit === 0
          ? 'Any number times 0 equals 0.'
          : `Multiply ${onesDigit} × ${aDigit} and enter the full product (regrouping carries automatically).`;

    const expr =
      carryIn > 0
        ? `${onesDigit} × ${aDigit} + ${carryIn} = ${raw}`
        : `${onesDigit} × ${aDigit} = ${raw}`;

    let narration: string;
    if (carryOut > 0 && carryTargetCol !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and carry +${carryOut} above the ${placeWordForCol(carryTargetCol, totalCols)} digit.`;
    } else if (spillCol !== null && spillDigit !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and ${spillDigit} in the ${placeWordForCol(spillCol, totalCols)} column.`;
    } else {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column.`;
    }

    steps.push({
      index: steps.length,
      phase: 'ones',
      kind: 'multiply-digit',
      multiplierDigit: onesDigit,
      aDigit,
      aCol,
      bCol: onesBCol,
      r1Digit: null,
      r2Digit: null,
      carryIn,
      baseWithoutCarry,
      expectedInput: raw,
      writeCol,
      writeDigit,
      spillCol,
      spillDigit,
      carryOut,
      carryTargetCol,
      areaCellIdx,
      placeLabel,
      promptTitle,
      promptTip,
      narration,
    });

    carryIn = carryOut;
  }

  if (!hasTensPhase) {
    for (let c = 0; c < totalCols; c++) {
      sumAligned[c] = onesRowAligned[c];
    }
    return {
      totalCols,
      placeLabels,
      aAligned,
      bAligned,
      onesRowAligned,
      tensRowAligned,
      sumAligned,
      onesCarriesAligned,
      tensCarriesAligned,
      additionCarries,
      hasTensPhase,
      steps,
    };
  }

  // Phase 2: Zero placeholder + multiply a by tensDigit right-to-left
  const tensBCol = totalCols - 2;
  const zeroWriteCol = totalCols - 1;
  tensRowAligned[zeroWriteCol] = 0;
  steps.push({
    index: steps.length,
    phase: 'tens',
    kind: 'zero-placeholder',
    multiplierDigit: null,
    aDigit: null,
    aCol: null,
    bCol: tensBCol,
    r1Digit: null,
    r2Digit: null,
    carryIn: 0,
    baseWithoutCarry: 0,
    expectedInput: 0,
    writeCol: zeroWriteCol,
    writeDigit: 0,
    spillCol: null,
    spillDigit: null,
    carryOut: 0,
    carryTargetCol: null,
    areaCellIdx: null,
    placeLabel: 'ones',
    promptTitle: 'Zero placeholder: Enter 0 in the ones spot',
    promptTip: `Because you are multiplying by tens (${tensDigit}0), start Row 2 with 0 in the ones column.`,
    narration: `Place a 0 placeholder in the ones column because we are multiplying by tens (${tensDigit}0).`,
  });

  carryIn = 0;
  for (let i = aStr.length - 1; i >= 0; i--) {
    const aDigit = Number(aStr[i]);
    const aCol = aStartCol + i;
    const writeCol = aCol - 1;
    const baseWithoutCarry = aDigit * tensDigit;
    const raw = baseWithoutCarry + carryIn;
    const writeDigit = raw % 10;

    let carryOut = 0;
    let carryTargetCol: number | null = null;
    let spillCol: number | null = null;
    let spillDigit: number | null = null;

    if (i > 0) {
      carryOut = Math.floor(raw / 10);
      if (carryOut > 0) {
        carryTargetCol = aCol - 1;
        tensCarriesAligned[carryTargetCol] = carryOut;
      }
    } else if (raw >= 10) {
      spillCol = writeCol - 1;
      spillDigit = Math.floor(raw / 10);
    }

    tensRowAligned[writeCol] = writeDigit;
    if (spillCol !== null && spillDigit !== null) {
      tensRowAligned[spillCol] = spillDigit;
    }

    const aPlaceVal = aDigit * 10 ** (aStr.length - 1 - i);
    const areaCellIdx =
      aDigit > 0 && tensDigit > 0 ? findAreaCellIdx(tensDigit * 10, aPlaceVal) : null;

    const placeLabel = placeWordForCol(writeCol, totalCols);
    const promptTitle =
      carryIn > 0
        ? `Multiply and add the carry: ${tensDigit} × ${aDigit} + ${carryIn} = ?`
        : `Multiply ${placeLabel}: ${tensDigit} × ${aDigit} = ?`;

    const promptTip =
      carryIn > 0
        ? `Multiply ${tensDigit} × ${aDigit} first, then add the +${carryIn} carry.`
        : aDigit === 0
          ? 'Any number times 0 equals 0.'
          : `Multiply ${tensDigit} × ${aDigit} and enter the full product (regrouping carries automatically).`;

    const expr =
      carryIn > 0
        ? `${tensDigit} × ${aDigit} + ${carryIn} = ${raw}`
        : `${tensDigit} × ${aDigit} = ${raw}`;

    let narration: string;
    if (carryOut > 0 && carryTargetCol !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and carry +${carryOut} above the ${placeWordForCol(carryTargetCol, totalCols)} digit.`;
    } else if (spillCol !== null && spillDigit !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and ${spillDigit} in the ${placeWordForCol(spillCol, totalCols)} column.`;
    } else {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column.`;
    }

    steps.push({
      index: steps.length,
      phase: 'tens',
      kind: 'multiply-digit',
      multiplierDigit: tensDigit,
      aDigit,
      aCol,
      bCol: tensBCol,
      r1Digit: null,
      r2Digit: null,
      carryIn,
      baseWithoutCarry,
      expectedInput: raw,
      writeCol,
      writeDigit,
      spillCol,
      spillDigit,
      carryOut,
      carryTargetCol,
      areaCellIdx,
      placeLabel,
      promptTitle,
      promptTip,
      narration,
    });

    carryIn = carryOut;
  }

  // Phase 3: Add Row 1 + Row 2 right-to-left
  let leftmostOperandCol = totalCols - 1;
  for (let c = 0; c < totalCols; c++) {
    if (onesRowAligned[c] !== null || tensRowAligned[c] !== null) {
      leftmostOperandCol = c;
      break;
    }
  }

  carryIn = 0;
  for (let col = totalCols - 1; col >= leftmostOperandCol; col--) {
    const r1Raw = onesRowAligned[col];
    const r2Raw = tensRowAligned[col];
    const r1 = r1Raw ?? 0;
    const r2 = r2Raw ?? 0;
    const baseWithoutCarry = r1 + r2;
    const raw = baseWithoutCarry + carryIn;
    const writeDigit = raw % 10;

    let carryOut = 0;
    let carryTargetCol: number | null = null;
    let spillCol: number | null = null;
    let spillDigit: number | null = null;

    if (col > leftmostOperandCol) {
      carryOut = Math.floor(raw / 10);
      if (carryOut > 0) {
        carryTargetCol = col - 1;
        additionCarries[carryTargetCol] = carryOut;
      }
    } else if (raw >= 10) {
      spillCol = col - 1;
      spillDigit = Math.floor(raw / 10);
    }

    sumAligned[col] = writeDigit;
    if (spillCol !== null && spillDigit !== null) {
      sumAligned[spillCol] = spillDigit;
    }

    const placeLabel = placeWordForCol(col, totalCols);
    const promptTitle =
      carryIn > 0
        ? r1Raw === null
          ? `Add ${placeLabel} with carry: ${r2} + ${carryIn} = ?`
          : `Add ${placeLabel} with carry: ${r1} + ${r2} + ${carryIn} = ?`
        : `Add ${placeLabel}: ${r1} + ${r2} = ?`;

    const promptTip =
      carryIn > 0
        ? `Add the digits in the ${placeLabel} column, and don't forget the +${carryIn} carry.`
        : `Add the digits in the ${placeLabel} column.`;

    const exprParts =
      r1Raw === null
        ? carryIn > 0
          ? `${r2} + ${carryIn}`
          : `${r2}`
        : carryIn > 0
          ? `${r1} + ${r2} + ${carryIn}`
          : `${r1} + ${r2}`;
    const expr = `${exprParts} = ${raw}`;

    let narration: string;
    if (carryOut > 0 && carryTargetCol !== null) {
      narration = `Add the ${placeLabel} column: ${expr}. Write ${writeDigit} and carry +${carryOut} to the ${placeWordForCol(carryTargetCol, totalCols)} column.`;
    } else if (spillCol !== null && spillDigit !== null) {
      narration = `Add the ${placeLabel} column: ${expr}. Write ${writeDigit} in ${placeLabel} and ${spillDigit} in ${placeWordForCol(spillCol, totalCols)}.`;
    } else {
      narration = `Add the ${placeLabel} column: ${expr}. Write ${writeDigit} in the ${placeLabel} column.`;
    }

    steps.push({
      index: steps.length,
      phase: 'sum',
      kind: 'add-column',
      multiplierDigit: null,
      aDigit: null,
      aCol: null,
      bCol: null,
      r1Digit: r1,
      r2Digit: r2,
      carryIn,
      baseWithoutCarry,
      expectedInput: raw,
      writeCol: col,
      writeDigit,
      spillCol,
      spillDigit,
      carryOut,
      carryTargetCol,
      areaCellIdx: null,
      placeLabel,
      promptTitle,
      promptTip,
      narration,
    });

    carryIn = carryOut;
  }

  return {
    totalCols,
    placeLabels,
    aAligned,
    bAligned,
    onesRowAligned,
    tensRowAligned,
    sumAligned,
    onesCarriesAligned,
    tensCarriesAligned,
    additionCarries,
    hasTensPhase,
    steps,
  };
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
  const layout = computeAlgoLayout(check.a, check.b, cells);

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
    totalCols: layout.totalCols,
    placeLabels: layout.placeLabels,
    aAligned: layout.aAligned,
    bAligned: layout.bAligned,
    onesRowAligned: layout.onesRowAligned,
    tensRowAligned: layout.tensRowAligned,
    sumAligned: layout.sumAligned,
    onesCarriesAligned: layout.onesCarriesAligned,
    tensCarriesAligned: layout.tensCarriesAligned,
    additionCarries: layout.additionCarries,
  };
}

export function buildWholeMultiplyAlgoSteps(
  solution: WholeMultiplySolution
): WholeMultiplyAlgoPlan {
  if (
    !Number.isInteger(solution.a) ||
    !Number.isInteger(solution.b) ||
    solution.a < 1 ||
    solution.b < 1 ||
    solution.b >= 100
  ) {
    throw new Error(
      'buildWholeMultiplyAlgoSteps requires integer factors with a >= 1 and 1 <= b <= 99.'
    );
  }

  const layout = computeAlgoLayout(solution.a, solution.b, solution.cells ?? []);
  return {
    a: solution.a,
    b: solution.b,
    totalCols: layout.totalCols,
    hasTensPhase: layout.hasTensPhase,
    steps: layout.steps,
  };
}

export function getWholeMultiplyStepFeedback(
  step: WholeMultiplyAlgoStep,
  userVal: number
): string {
  if (!Number.isFinite(userVal)) return 'Enter a whole number.';
  if (step.kind === 'zero-placeholder' && userVal !== 0) {
    return 'Watch the zero placeholder! Multiplying by tens always starts with a 0 in the ones spot.';
  }
  if (step.kind === 'multiply-digit') {
    if (step.carryIn > 0 && userVal === step.baseWithoutCarry) {
      return `Don't forget the +${step.carryIn} carry! Multiply ${step.multiplierDigit} × ${step.aDigit} first, then add ${step.carryIn}.`;
    }
    if (step.aDigit === 0) {
      if (
        step.carryIn > 0 &&
        step.multiplierDigit !== null &&
        userVal === step.multiplierDigit + step.carryIn
      ) {
        return `Remember: ${step.multiplierDigit} × 0 is 0 (not ${step.multiplierDigit}), then add the +${step.carryIn} carry.`;
      }
      if (step.carryIn > 0 && userVal === step.carryIn * 10) {
        return `Multiply ${step.multiplierDigit} × 0 = 0 first, then add ${step.carryIn}.`;
      }
      return `Any number times 0 equals 0${step.carryIn > 0 ? `, then add the +${step.carryIn} carry` : ''}.`;
    }
    if (
      step.aDigit !== null &&
      step.multiplierDigit !== null &&
      step.aDigit > 1 &&
      step.multiplierDigit > 1 &&
      userVal === step.aDigit + step.multiplierDigit + step.carryIn
    ) {
      return `Careful — multiply ${step.multiplierDigit} × ${step.aDigit}, don't add them.`;
    }
    return userVal < step.expectedInput
      ? 'Too small — double-check that multiplication fact and any carry.'
      : 'Too big — double-check that multiplication fact and any carry.';
  }
  if (step.kind === 'add-column') {
    if (step.carryIn > 0 && userVal === step.baseWithoutCarry) {
      return `Don't forget the +${step.carryIn} carry at the top of the ${step.placeLabel} column!`;
    }
    return userVal < step.expectedInput
      ? 'Too small — add the digits in this column (and any +1 carry).'
      : 'Too big — check the digits in this column carefully.';
  }
  return 'Check your work and try again.';
}

export function getWholeMultiplyFeedback(
  expected: number,
  userVal: number,
  isTensRow = false,
  isSumStep = false
): string {
  if (!Number.isFinite(userVal)) return 'Enter a whole number.';
  if (isTensRow && userVal * 10 === expected) {
    return `Watch the zero placeholder! Because you're multiplying by TENS, place a 0 in the ones spot first (not ${userVal.toLocaleString('en-US')}).`;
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
