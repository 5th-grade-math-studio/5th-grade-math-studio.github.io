export type G4Unit6Tab = 'multiply-1d' | 'multiply-2d' | 'divide-1d';

export interface G4PlacePart {
  label: string;
  value: number;
  placeName: string;
}

export interface G4AreaCell {
  index: number;
  rowIdx: number;
  colIdx: number;
  rowVal: number;
  colVal: number;
  colPlaceName: string;
  product: number;
  equation: string;
}

export interface G4MultiplySolution {
  kind: 'multiply-1d' | 'multiply-2d';
  a: number;
  b: number;
  colParts: G4PlacePart[];
  rowParts: G4PlacePart[];
  cells: G4AreaCell[];
  rowSums: number[];
  product: number;
  sumEquation: string;
}

export interface G4MultiplyDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealedCellIndices: number[];
  activeCellIndex: number | null;
  showTotal: boolean;
}

export type G4MultAlgoPhase = 'ones' | 'tens' | 'sum';

export type G4MultAlgoStepKind =
  | 'multiply-digit'
  | 'zero-placeholder'
  | 'add-column';

export interface G4MultAlgoStep {
  index: number;
  phase: G4MultAlgoPhase;
  kind: G4MultAlgoStepKind;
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

export interface G4MultAlgoPlan {
  a: number;
  b: number;
  kind: 'multiply-1d' | 'multiply-2d';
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
  onesDigit: number;
  tensDigit: number;
  hasTensPhase: boolean;
  steps: G4MultAlgoStep[];
}

export type G4DivPlaceKey = 'thousands' | 'hundreds' | 'tens' | 'ones';

export interface G4DivBoxColumn {
  index: number;
  place: G4DivPlaceKey;
  placeLabel: string;
  shortLabel: string;
  placeValue: number;
  originalDigit: number;
  carriedIn: number;
  workingValue: number;
  quotientDigit: number;
  product: number;
  remainder: number;
  carriesOutToNext: boolean;
}

export type G4DivStepPhase = 'divide' | 'multiply' | 'subtract' | 'bringUp';

export interface G4DivStep {
  id: string;
  stepIndex: number;
  boxIndex: number;
  place: G4DivPlaceKey;
  placeLabel: string;
  phase: G4DivStepPhase;
  workingValue: number;
  divisor: number;
  quotientDigit: number;
  product: number;
  remainder: number;
  expectedValue: number;
  targetPlaceLabel?: string;
  nextWorkingValue?: number;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export interface G4DivideSolution {
  dividend: number;
  divisor: number;
  digits: 2 | 3 | 4;
  boxes: G4DivBoxColumn[];
  steps: G4DivStep[];
  quotient: number;
  remainder: number;
  isExact: boolean;
  answerLabel: string;
  expandedSumLabel: string;
  checkFormula: string;
}

export interface G4MultiDigitValidation {
  valid: boolean;
  a?: number;
  b?: number;
  error?: string;
}

export type G4Unit6SprintProblem =
  | {
      kind: 'multiply-1d';
      a: number;
      b: number;
      prompt: string;
      solution: G4MultiplySolution;
    }
  | {
      kind: 'multiply-2d';
      a: number;
      b: number;
      prompt: string;
      solution: G4MultiplySolution;
    }
  | {
      kind: 'divide-1d';
      dividend: number;
      divisor: number;
      prompt: string;
      solution: G4DivideSolution;
    };

export const MULT_1D_PRESETS: Array<{ label: string; tag: string; a: number; b: number }> = [
  { label: '342 × 4', tag: '3×1 Digit', a: 342, b: 4 },
  { label: '1,248 × 3', tag: '4×1 Digit', a: 1248, b: 3 },
  { label: '2,056 × 6', tag: 'Zero Place', a: 2056, b: 6 },
  { label: '4,315 × 7', tag: '4×1 Regroup', a: 4315, b: 7 },
];

export const MULT_2D_PRESETS: Array<{ label: string; tag: string; a: number; b: number }> = [
  { label: '24 × 36', tag: '2×2 Area', a: 24, b: 36 },
  { label: '47 × 28', tag: 'Regroup', a: 47, b: 28 },
  { label: '63 × 45', tag: '2×2 Area', a: 63, b: 45 },
  { label: '85 × 32', tag: 'Friendly', a: 85, b: 32 },
];

export const DIV_1D_PRESETS: Array<{ label: string; tag: string; dividend: number; divisor: number }> = [
  { label: '372 ÷ 3', tag: 'Exact', dividend: 372, divisor: 3 },
  { label: '847 ÷ 4', tag: 'Remainder', dividend: 847, divisor: 4 },
  { label: '1,624 ÷ 8', tag: 'Zero in Q', dividend: 1624, divisor: 8 },
  { label: '2,549 ÷ 6', tag: '4-Digit R', dividend: 2549, divisor: 6 },
];

const PLACE_NAME_BY_PWR: Record<number, string> = {
  0: 'ones',
  1: 'tens',
  2: 'hundreds',
  3: 'thousands',
};

const DIV_PLACE_META: Array<{ place: G4DivPlaceKey; label: string; short: string; value: number }> = [
  { place: 'thousands', label: 'Thousands', short: 'Th', value: 1000 },
  { place: 'hundreds', label: 'Hundreds', short: 'H', value: 100 },
  { place: 'tens', label: 'Tens', short: 'T', value: 10 },
  { place: 'ones', label: 'Ones', short: 'O', value: 1 },
];

export function formatInt(n: number): string {
  return n.toLocaleString('en-US');
}

export function decomposeMultiDigit(n: number): G4PlacePart[] {
  const str = String(n);
  const parts: G4PlacePart[] = [];
  for (let i = 0; i < str.length; i++) {
    const d = Number(str[i]);
    if (d === 0) continue;
    const pwr = str.length - 1 - i;
    const value = d * 10 ** pwr;
    parts.push({
      label: formatInt(value),
      value,
      placeName: PLACE_NAME_BY_PWR[pwr] ?? 'place',
    });
  }
  return parts.length > 0 ? parts : [{ label: String(n), value: n, placeName: 'ones' }];
}

export function validateMultiply1d(rawA: string | number, rawB: string | number): G4MultiDigitValidation {
  const sa = String(rawA).replace(/,/g, '').trim();
  const sb = String(rawB).replace(/,/g, '').trim();
  if (!/^\d+$/.test(sa) || !/^\d+$/.test(sb)) {
    return { valid: false, error: 'Enter whole numbers only.' };
  }
  const a = Number.parseInt(sa, 10);
  const b = Number.parseInt(sb, 10);
  if (a < 10 || a > 9999) {
    return { valid: false, error: 'First factor must be a 2- to 4-digit number (10 to 9,999).' };
  }
  if (b < 2 || b > 9) {
    return { valid: false, error: 'Second factor must be a 1-digit multiplier (2 to 9).' };
  }
  return { valid: true, a, b };
}

export function validateMultiply2d(rawA: string | number, rawB: string | number): G4MultiDigitValidation {
  const sa = String(rawA).replace(/,/g, '').trim();
  const sb = String(rawB).replace(/,/g, '').trim();
  if (!/^\d+$/.test(sa) || !/^\d+$/.test(sb)) {
    return { valid: false, error: 'Enter whole numbers only.' };
  }
  const a = Number.parseInt(sa, 10);
  const b = Number.parseInt(sb, 10);
  if (a < 11 || a > 99 || b < 11 || b > 99) {
    return { valid: false, error: 'Both factors must be 2-digit numbers (11 to 99).' };
  }
  return { valid: true, a, b };
}

export function validateDivide1d(rawDividend: string | number, rawDivisor: string | number): G4MultiDigitValidation {
  const sa = String(rawDividend).replace(/,/g, '').trim();
  const sb = String(rawDivisor).replace(/,/g, '').trim();
  if (!/^\d+$/.test(sa) || !/^\d+$/.test(sb)) {
    return { valid: false, error: 'Enter whole numbers only.' };
  }
  const dividend = Number.parseInt(sa, 10);
  const divisor = Number.parseInt(sb, 10);
  if (dividend < 12 || dividend > 9999) {
    return { valid: false, error: 'Dividend must be a 2- to 4-digit number (12 to 9,999).' };
  }
  if (divisor < 2 || divisor > 9) {
    return { valid: false, error: 'Divisor must be a 1-digit number (2 to 9).' };
  }
  return { valid: true, a: dividend, b: divisor };
}

export function solveMultiply1d(a: number, b: number): G4MultiplySolution {
  const check = validateMultiply1d(a, b);
  if (!check.valid || check.a === undefined || check.b === undefined) {
    throw new Error(check.error ?? 'Invalid 1-digit multiplication');
  }
  const colParts = decomposeMultiDigit(check.a);
  const rowParts: G4PlacePart[] = [{ label: String(check.b), value: check.b, placeName: 'ones' }];

  const cells: G4AreaCell[] = colParts.map((cp, cIdx) => {
    const prod = cp.value * check.b!;
    return {
      index: cIdx,
      rowIdx: 0,
      colIdx: cIdx,
      rowVal: check.b!,
      colVal: cp.value,
      colPlaceName: cp.placeName,
      product: prod,
      equation: `${formatInt(cp.value)} × ${check.b} = ${formatInt(prod)}`,
    };
  });

  const product = check.a * check.b;
  const sumEquation =
    cells.length > 1
      ? `${cells.map((c) => formatInt(c.product)).join(' + ')} = ${formatInt(product)}`
      : `${formatInt(product)}`;

  return {
    kind: 'multiply-1d',
    a: check.a,
    b: check.b,
    colParts,
    rowParts,
    cells,
    rowSums: [product],
    product,
    sumEquation,
  };
}

export function solveMultiply2d(a: number, b: number): G4MultiplySolution {
  const check = validateMultiply2d(a, b);
  if (!check.valid || check.a === undefined || check.b === undefined) {
    throw new Error(check.error ?? 'Invalid 2-digit multiplication');
  }
  const colParts = decomposeMultiDigit(check.a);
  const rowParts = decomposeMultiDigit(check.b);

  const cells: G4AreaCell[] = [];
  const rowSums: number[] = [];

  rowParts.forEach((rp, rIdx) => {
    let rowSum = 0;
    colParts.forEach((cp, cIdx) => {
      const prod = rp.value * cp.value;
      rowSum += prod;
      cells.push({
        index: cells.length,
        rowIdx: rIdx,
        colIdx: cIdx,
        rowVal: rp.value,
        colVal: cp.value,
        colPlaceName: cp.placeName,
        product: prod,
        equation: `${rp.value} × ${cp.value} = ${formatInt(prod)}`,
      });
    });
    rowSums.push(rowSum);
  });

  const product = check.a * check.b;
  const sumEquation = `${cells.map((c) => formatInt(c.product)).join(' + ')} = ${formatInt(product)}`;

  return {
    kind: 'multiply-2d',
    a: check.a,
    b: check.b,
    colParts,
    rowParts,
    cells,
    rowSums,
    product,
    sumEquation,
  };
}

export function buildMultiplyDemoSteps(sol: G4MultiplySolution): G4MultiplyDemoStep[] {
  const steps: G4MultiplyDemoStep[] = [
    {
      stepNumber: 1,
      title: 'Break Apart by Place Value',
      narration:
        sol.kind === 'multiply-1d'
          ? `Break ${formatInt(sol.a)} into expanded place parts (${sol.colParts.map((p) => p.label).join(' + ')}) across the top, with ${sol.b} on the side.`
          : `Break ${sol.a} (${sol.colParts.map((p) => p.label).join(' + ')}) across the top and ${sol.b} (${sol.rowParts.map((p) => p.label).join(' + ')}) down the side.`,
      revealedCellIndices: [],
      activeCellIndex: null,
      showTotal: false,
    },
  ];

  const revealed: number[] = [];
  sol.cells.forEach((cell) => {
    revealed.push(cell.index);
    steps.push({
      stepNumber: steps.length + 1,
      title: `Partial Product: ${formatInt(cell.rowVal)} × ${formatInt(cell.colVal)}`,
      narration: `Multiply ${formatInt(cell.rowVal)} × ${formatInt(cell.colVal)} = ${formatInt(cell.product)} and place it in that area box.`,
      revealedCellIndices: [...revealed],
      activeCellIndex: cell.index,
      showTotal: false,
    });
  });

  steps.push({
    stepNumber: steps.length + 1,
    title: 'Add All Partial Products',
    narration: `Add every box together: ${sol.sumEquation}!`,
    revealedCellIndices: sol.cells.map((c) => c.index),
    activeCellIndex: null,
    showTotal: true,
  });

  return steps;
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

function buildAlgoPlaceLabels(totalCols: number): string[] {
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

function algoPlaceWordForCol(col: number, totalCols: number): string {
  const offsetFromRight = totalCols - 1 - col;
  if (offsetFromRight >= 0 && offsetFromRight < FULL_PLACE_WORDS.length) {
    return FULL_PLACE_WORDS[offsetFromRight];
  }
  return `10^${offsetFromRight}s`;
}

function rightAlignAlgoDigits(digitsStr: string, totalCols: number): Array<number | null> {
  const aligned: Array<number | null> = new Array(totalCols).fill(null);
  const startCol = totalCols - digitsStr.length;
  for (let i = 0; i < digitsStr.length; i++) {
    aligned[startCol + i] = Number(digitsStr[i]);
  }
  return aligned;
}

export function buildG4MultiplyAlgoSteps(sol: G4MultiplySolution): G4MultAlgoPlan {
  if (!Number.isInteger(sol.a) || !Number.isInteger(sol.b) || sol.a < 10 || sol.b < 2 || sol.b > 99) {
    throw new Error('buildG4MultiplyAlgoSteps requires integer factors with 10 <= a <= 9999 and 2 <= b <= 99.');
  }

  const aStr = String(sol.a);
  const bStr = String(sol.b);
  const prodStr = String(sol.a * sol.b);
  const totalCols = Math.max(aStr.length, bStr.length, prodStr.length);
  const placeLabels = buildAlgoPlaceLabels(totalCols);

  const aAligned = rightAlignAlgoDigits(aStr, totalCols);
  const bAligned = rightAlignAlgoDigits(bStr, totalCols);
  const onesRowAligned: Array<number | null> = new Array(totalCols).fill(null);
  const tensRowAligned: Array<number | null> = new Array(totalCols).fill(null);
  const sumAligned: Array<number | null> = new Array(totalCols).fill(null);
  const onesCarriesAligned: number[] = new Array(totalCols).fill(0);
  const tensCarriesAligned: number[] = new Array(totalCols).fill(0);
  const additionCarries: number[] = new Array(totalCols).fill(0);

  const steps: G4MultAlgoStep[] = [];
  const aStartCol = totalCols - aStr.length;
  const onesDigit = sol.b % 10;
  const tensDigit = Math.floor(sol.b / 10);
  const hasTensPhase = tensDigit > 0;

  const findAreaCellIdx = (rowVal: number, colVal: number): number | null => {
    const found = sol.cells.find((c) => c.rowVal === rowVal && c.colVal === colVal);
    return found ? found.index : null;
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
    const areaCellIdx = aDigit > 0 && onesDigit > 0 ? findAreaCellIdx(onesDigit, aPlaceVal) : null;

    const placeLabel = algoPlaceWordForCol(writeCol, totalCols);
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
      carryIn > 0 ? `${onesDigit} × ${aDigit} + ${carryIn} = ${raw}` : `${onesDigit} × ${aDigit} = ${raw}`;

    let narration: string;
    if (carryOut > 0 && carryTargetCol !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and carry +${carryOut} above the ${algoPlaceWordForCol(carryTargetCol, totalCols)} digit.`;
    } else if (spillCol !== null && spillDigit !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and ${spillDigit} in the ${algoPlaceWordForCol(spillCol, totalCols)} column.`;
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
      a: sol.a,
      b: sol.b,
      kind: sol.kind,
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
      onesDigit,
      tensDigit,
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
    const areaCellIdx = aDigit > 0 && tensDigit > 0 ? findAreaCellIdx(tensDigit * 10, aPlaceVal) : null;

    const placeLabel = algoPlaceWordForCol(writeCol, totalCols);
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
      carryIn > 0 ? `${tensDigit} × ${aDigit} + ${carryIn} = ${raw}` : `${tensDigit} × ${aDigit} = ${raw}`;

    let narration: string;
    if (carryOut > 0 && carryTargetCol !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and carry +${carryOut} above the ${algoPlaceWordForCol(carryTargetCol, totalCols)} digit.`;
    } else if (spillCol !== null && spillDigit !== null) {
      narration = `${expr}. Write ${writeDigit} in the ${placeLabel} column and ${spillDigit} in the ${algoPlaceWordForCol(spillCol, totalCols)} column.`;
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

    const placeLabel = algoPlaceWordForCol(col, totalCols);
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
      narration = `Add the ${placeLabel} column: ${expr}. Write ${writeDigit} and carry +${carryOut} to the ${algoPlaceWordForCol(carryTargetCol, totalCols)} column.`;
    } else if (spillCol !== null && spillDigit !== null) {
      narration = `Add the ${placeLabel} column: ${expr}. Write ${writeDigit} in ${placeLabel} and ${spillDigit} in ${algoPlaceWordForCol(spillCol, totalCols)}.`;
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
    a: sol.a,
    b: sol.b,
    kind: sol.kind,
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
    onesDigit,
    tensDigit,
    hasTensPhase,
    steps,
  };
}

export function getG4MultiplyStepFeedback(step: G4MultAlgoStep, userVal: number): string {
  if (!Number.isFinite(userVal) || userVal < 0) return 'Enter a whole number.';
  if (step.kind === 'zero-placeholder' && userVal !== 0) {
    return 'Watch the zero placeholder! Multiplying by tens always starts with a 0 in the ones spot.';
  }
  if (step.kind === 'multiply-digit') {
    if (step.carryIn > 0 && userVal === step.baseWithoutCarry) {
      return `Don't forget the +${step.carryIn} carry! Multiply ${step.multiplierDigit} × ${step.aDigit} first, then add ${step.carryIn}.`;
    }
    if (step.aDigit === 0) {
      if (step.carryIn > 0 && step.multiplierDigit !== null && userVal === step.multiplierDigit + step.carryIn) {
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
      ? 'Too small — add the digits in this column (and any carry).'
      : 'Too big — check the digits in this column carefully.';
  }
  return 'Check your work and try again.';
}

export function solveDivide1d(dividend: number, divisor: number): G4DivideSolution {
  const check = validateDivide1d(dividend, divisor);
  if (!check.valid || check.a === undefined || check.b === undefined) {
    throw new Error(check.error ?? 'Invalid 1-digit division');
  }
  const cleanDividend = check.a;
  const cleanDivisor = check.b;
  const digitChars = String(cleanDividend).split('');
  const digits = digitChars.length as 2 | 3 | 4;
  const metaSlice = DIV_PLACE_META.slice(4 - digits);

  const boxes: G4DivBoxColumn[] = [];
  const steps: G4DivStep[] = [];
  let carry = 0;

  for (let i = 0; i < digits; i++) {
    const meta = metaSlice[i];
    const originalDigit = Number(digitChars[i]);
    const carriedIn = carry;
    const workingValue = carriedIn * 10 + originalDigit;
    const quotientDigit = Math.floor(workingValue / cleanDivisor);
    const product = quotientDigit * cleanDivisor;
    const remainder = workingValue - product;
    const hasNext = i < digits - 1;
    const nextMeta = hasNext ? metaSlice[i + 1] : undefined;
    const nextOrig = hasNext ? Number(digitChars[i + 1]) : undefined;
    const nextWorking = hasNext && nextOrig !== undefined ? remainder * 10 + nextOrig : undefined;

    boxes.push({
      index: i,
      place: meta.place,
      placeLabel: meta.label,
      shortLabel: meta.short,
      placeValue: meta.value,
      originalDigit,
      carriedIn,
      workingValue,
      quotientDigit,
      product,
      remainder,
      carriesOutToNext: hasNext,
    });

    // Divide
    steps.push({
      id: `${meta.place}-divide`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'divide',
      workingValue,
      divisor: cleanDivisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: quotientDigit,
      promptTitle: `Divide (${meta.label}): How many groups of ${cleanDivisor} fit in ${workingValue}?`,
      promptTip:
        quotientDigit === 0
          ? `${workingValue} is smaller than ${cleanDivisor}, so no whole groups fit — hold the ${meta.label.toLowerCase()} place!`
          : `Find the largest digit (1–9) so ${cleanDivisor} × digit ≤ ${workingValue}.`,
      narration:
        quotientDigit === 0
          ? `${workingValue} is smaller than ${cleanDivisor}, so 0 groups fit here! Write 0 in the ${meta.label} box.`
          : `In the ${meta.label} box, ${cleanDivisor} × ${quotientDigit} = ${product} fits inside ${workingValue}. Write ${quotientDigit} on top.`,
    });

    // Multiply
    steps.push({
      id: `${meta.place}-multiply`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'multiply',
      workingValue,
      divisor: cleanDivisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: product,
      promptTitle: `Multiply (${meta.label}): What is ${quotientDigit} × ${cleanDivisor}?`,
      promptTip:
        quotientDigit === 0
          ? `Multiply your quotient digit by ${cleanDivisor} — no groups means nothing is taken away!`
          : `Multiply your quotient digit (${quotientDigit}) by ${cleanDivisor}.`,
      narration: `Multiply ${quotientDigit} × ${cleanDivisor} = ${product}. Write −${product} in the subtracted row.`,
    });

    // Subtract
    steps.push({
      id: `${meta.place}-subtract`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'subtract',
      workingValue,
      divisor: cleanDivisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: remainder,
      promptTitle: `Subtract (${meta.label}): What is ${workingValue} − ${product}?`,
      promptTip: `Make sure what is left over is smaller than ${cleanDivisor}!`,
      narration: `Subtract ${workingValue} − ${product} = ${remainder}. Check: ${remainder} < ${cleanDivisor}.`,
    });

    // Bring up
    if (hasNext && nextMeta && nextWorking !== undefined) {
      steps.push({
        id: `${meta.place}-bringUp`,
        stepIndex: steps.length,
        boxIndex: i,
        place: meta.place,
        placeLabel: meta.label,
        phase: 'bringUp',
        workingValue,
        divisor: cleanDivisor,
        quotientDigit,
        product,
        remainder,
        expectedValue: remainder,
        targetPlaceLabel: nextMeta.label,
        nextWorkingValue: nextWorking,
        promptTitle:
          remainder === 0
            ? `Carry Up (0 left): Move to ${nextMeta.label} with ${nextWorking}.`
            : `Carry Up: Bring ${remainder} to ${nextMeta.label} to make ${nextWorking}.`,
        promptTip: `Click Carry Up to continue to the ${nextMeta.label} box.`,
        narration:
          remainder === 0
            ? `0 is left over, so the ${nextMeta.label} box starts at ${nextWorking}.`
            : `Carry ${remainder} up beside ${nextOrig} in the ${nextMeta.label} box to make ${nextWorking}.`,
      });
    }

    carry = remainder;
  }

  const quotient = Math.floor(cleanDividend / cleanDivisor);
  const remainder = cleanDividend % cleanDivisor;
  const isExact = remainder === 0;
  const answerLabel = isExact ? formatInt(quotient) : `${formatInt(quotient)} R ${remainder}`;

  const nonZeroTerms = boxes
    .map((b) => b.quotientDigit * b.placeValue)
    .filter((t) => t > 0);
  const terms = nonZeroTerms.length > 0 ? nonZeroTerms : [0];
  const expandedSumLabel = isExact
    ? terms.length > 1
      ? `${terms.map(formatInt).join(' + ')} = ${formatInt(quotient)}`
      : `${formatInt(quotient)}`
    : terms.length > 1
      ? `${terms.map(formatInt).join(' + ')} (R ${remainder}) = ${answerLabel}`
      : `${formatInt(quotient)} R ${remainder}`;

  const checkFormula = isExact
    ? `${formatInt(quotient)} × ${cleanDivisor} = ${formatInt(cleanDividend)}`
    : `${formatInt(quotient)} × ${cleanDivisor} + ${remainder} = ${formatInt(cleanDividend)}`;

  return {
    dividend: cleanDividend,
    divisor: cleanDivisor,
    digits,
    boxes,
    steps,
    quotient,
    remainder,
    isExact,
    answerLabel,
    expandedSumLabel,
    checkFormula,
  };
}

function countTrailingZeros(n: number): number {
  if (n === 0) return 0;
  let count = 0;
  let cur = Math.abs(n);
  while (cur % 10 === 0) {
    count += 1;
    cur = Math.floor(cur / 10);
  }
  return count;
}

/**
 * Misconception-aware diagnostic feedback for partial products and final products.
 */
export function getMultiplyDiagnosticFeedback(
  expected: number,
  userVal: number,
  context?: { rowVal?: number; colVal?: number; colPlaceName?: string; isSumStep?: boolean }
): string {
  if (!Number.isFinite(userVal) || userVal < 0) {
    return 'Enter a whole number.';
  }

  // Dropped place-value zero(s) check: e.g., 300 × 4 = 1200, entered 12 or 120
  if (userVal > 0 && expected > userVal) {
    let scaled = userVal;
    let droppedZeros = 0;
    while (scaled < expected && droppedZeros < 5) {
      scaled *= 10;
      droppedZeros += 1;
    }
    if (scaled === expected && droppedZeros > 0) {
      if (context?.rowVal !== undefined && context?.colVal !== undefined) {
        const colTrailing = countTrailingZeros(context.colVal);
        const rowTrailing = countTrailingZeros(context.rowVal);
        const totalZeros = colTrailing + rowTrailing;
        const baseA = Math.round(context.colVal / 10 ** colTrailing);
        const baseB = Math.round(context.rowVal / 10 ** rowTrailing);
        if (colTrailing >= 2 && context.colPlaceName) {
          return `${baseA} ${context.colPlaceName} × ${context.rowVal} = ${baseA * baseB} ${context.colPlaceName} = ${formatInt(expected)}! Don't drop the ${colTrailing} place-value zeros.`;
        }
        return `Watch the place-value zeros! ${formatInt(context.colVal)} × ${formatInt(context.rowVal)} needs ${totalZeros} trailing ${totalZeros === 1 ? 'zero' : 'zeros'} → ${formatInt(expected)}, not ${formatInt(userVal)}.`;
      }
      return `Watch the place-value zeros! You dropped ${droppedZeros} ${droppedZeros === 1 ? 'zero' : 'zeros'} — the answer is ${formatInt(expected)}, not ${formatInt(userVal)}.`;
    }
  }

  // Extra zero check
  if (userVal > expected && expected > 0) {
    let scaled = expected;
    let extraZeros = 0;
    while (scaled < userVal && extraZeros < 5) {
      scaled *= 10;
      extraZeros += 1;
    }
    if (scaled === userVal && extraZeros > 0) {
      return `Too many zeros! Check your place-value zeros carefully — ${formatInt(expected)}, not ${formatInt(userVal)}.`;
    }
  }

  if (context?.isSumStep) {
    return userVal < expected
      ? 'Too small — line up every partial product by place value and check your regrouped carries when adding.'
      : 'Too big — line up every partial product by place value and double-check your addition.';
  }

  if (context?.rowVal !== undefined && context?.colVal !== undefined) {
    return userVal < expected
      ? `Too small! Multiply ${formatInt(context.colVal)} × ${formatInt(context.rowVal)} carefully.`
      : `Too big! Multiply ${formatInt(context.colVal)} × ${formatInt(context.rowVal)} carefully.`;
  }

  return userVal < expected
    ? 'Too small — check your partial products and place-value zeros.'
    : 'Too big — check your partial products and place-value zeros.';
}

/**
 * Misconception-aware diagnostic feedback for step-by-step box division.
 */
export function getDivisionStepFeedback(step: G4DivStep, userValue: number): string {
  if (!Number.isFinite(userValue) || userValue < 0) {
    return 'Enter a whole number.';
  }

  if (step.phase === 'divide') {
    if (step.workingValue < step.divisor && userValue !== 0) {
      return `${step.workingValue} is smaller than ${step.divisor}, so no whole groups fit here — hold the ${step.placeLabel.toLowerCase()} place and carry ${step.workingValue} to the next place.`;
    }
    if (userValue > 9) {
      return 'Each place-value box holds a single digit (0 through 9).';
    }
    if (userValue < step.quotientDigit) {
      return `Too small! ${step.divisor} × ${userValue} = ${userValue * step.divisor}, leaving ${step.workingValue - userValue * step.divisor} — you can fit at least one more group of ${step.divisor}!`;
    }
    if (userValue > step.quotientDigit) {
      return `Too big! ${step.divisor} × ${userValue} = ${userValue * step.divisor}, which goes past ${step.workingValue}.`;
    }
  }

  if (step.phase === 'multiply') {
    if (step.quotientDigit === 0) {
      return `When no whole groups fit in the ${step.placeLabel.toLowerCase()} box, multiplying by ${step.divisor} leaves nothing to subtract.`;
    }
    if (userValue === step.workingValue) {
      return `Careful — ${step.workingValue} is the working dividend. Multiply ${step.quotientDigit} × ${step.divisor}.`;
    }
    return `Multiply ${step.quotientDigit} × ${step.divisor} carefully.`;
  }

  if (step.phase === 'subtract') {
    if (userValue >= step.divisor) {
      return `You still have ${userValue} left, which can make at least one more group of ${step.divisor}! Check ${step.workingValue} − ${step.product}.`;
    }
    if (userValue === step.workingValue + step.product) {
      return `Oops, looks like you added! Subtract ${step.workingValue} − ${step.product}.`;
    }
    return `Check ${step.workingValue} − ${step.product} carefully.`;
  }

  if (step.phase === 'bringUp') {
    return `In the ${step.placeLabel} box, carry the leftover ${step.remainder} from ${step.workingValue} ÷ ${step.divisor} into the ${step.targetPlaceLabel ?? 'next'} box.`;
  }

  return `Check the ${step.placeLabel} box for the ${step.phase} step using ${step.workingValue} and divisor ${step.divisor}.`;
}

/**
 * Misconception-aware diagnostic feedback for Sprint Q R r division answers.
 */
export function getDivisionSprintFeedback(
  sol: G4DivideSolution,
  userQuotient: number,
  userRemainder: number
): { ok: boolean; message: string } {
  if (!Number.isInteger(userQuotient) || userQuotient < 0 || !Number.isInteger(userRemainder) || userRemainder < 0) {
    return { ok: false, message: 'Enter whole numbers for Quotient and Remainder (0 if exact).' };
  }

  if (userQuotient === sol.quotient && userRemainder === sol.remainder) {
    return {
      ok: true,
      message: `Exact! ${formatInt(sol.dividend)} ÷ ${sol.divisor} = ${sol.answerLabel}. Check: ${sol.checkFormula}.`,
    };
  }

  if (userRemainder >= sol.divisor) {
    return {
      ok: false,
      message: `You still have ${userRemainder} left, which can make at least one more group of ${sol.divisor}! A remainder must always be less than ${sol.divisor}.`,
    };
  }

  // Zero-in-quotient omission check (e.g. 1624 / 8 = 203, student enters 23)
  const qStr = String(sol.quotient);
  const uStr = String(userQuotient);
  if (qStr.includes('0') && qStr.replace(/0/g, '') === uStr) {
    return {
      ok: false,
      message: `Watch out for a 0 in the quotient! When a working value is smaller than ${sol.divisor}, write 0 in that place-value box before carrying to the next place.`,
    };
  }

  if (userQuotient === sol.remainder && userRemainder === sol.quotient && sol.quotient !== sol.remainder) {
    return {
      ok: false,
      message: `Careful — you swapped Quotient and Remainder! Quotient goes in Q, and the leftover (< ${sol.divisor}) goes in R.`,
    };
  }

  if (userQuotient === sol.quotient && userRemainder !== sol.remainder) {
    return {
      ok: false,
      message: `Your quotient (${formatInt(sol.quotient)}) is right! Check the remainder: ${formatInt(sol.quotient)} × ${sol.divisor} = ${formatInt(sol.quotient * sol.divisor)}, so how much is left from ${formatInt(sol.dividend)}?`,
    };
  }

  return {
    ok: false,
    message:
      userQuotient < sol.quotient
        ? `Your quotient ${formatInt(userQuotient)} is too small (${formatInt(userQuotient)} × ${sol.divisor} = ${formatInt(userQuotient * sol.divisor)}). Try breaking ${formatInt(sol.dividend)} into place-value boxes.`
        : `Your quotient ${formatInt(userQuotient)} is too big (${formatInt(userQuotient)} × ${sol.divisor} = ${formatInt(userQuotient * sol.divisor)} > ${formatInt(sol.dividend)}).`,
  };
}

function pickRandomInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateMultiply1dProblem(
  digits: '3x1' | '4x1' | 'mixed' = 'mixed',
  rng: () => number = Math.random
): { a: number; b: number } {
  const use4 = digits === '4x1' || (digits === 'mixed' && rng() < 0.5);
  const b = pickRandomInt(2, 9, rng);
  if (use4) {
    const a = pickRandomInt(1024, 4989, rng);
    return { a, b };
  }
  const a = pickRandomInt(112, 987, rng);
  return { a, b };
}

export function generateMultiply2dProblem(rng: () => number = Math.random): { a: number; b: number } {
  for (let i = 0; i < 30; i++) {
    const a = pickRandomInt(12, 94, rng);
    const b = pickRandomInt(12, 89, rng);
    if (a % 10 !== 0 && b % 10 !== 0) {
      return { a, b };
    }
  }
  return { a: 34, b: 26 };
}

export function generateDivide1dProblem(
  options: { digits?: '3' | '4' | 'mixed'; remainderMode?: 'exact' | 'remainders' | 'mixed' } = {},
  rng: () => number = Math.random
): { dividend: number; divisor: number } {
  const digits = options.digits ?? 'mixed';
  const remMode = options.remainderMode ?? 'mixed';
  const use4 = digits === '4' || (digits === 'mixed' && rng() < 0.5);
  const minDiv = use4 ? 1020 : 120;
  const maxDiv = use4 ? 9599 : 998;
  const wantExact = remMode === 'exact' || (remMode === 'mixed' && rng() < 0.45);

  for (let attempt = 0; attempt < 80; attempt++) {
    const divisor = pickRandomInt(2, 9, rng);
    if (wantExact) {
      const minQ = Math.ceil(minDiv / divisor);
      const maxQ = Math.floor(maxDiv / divisor);
      if (minQ > maxQ) continue;
      const q = pickRandomInt(minQ, maxQ, rng);
      const dividend = q * divisor;
      if (dividend >= minDiv && dividend <= maxDiv) {
        return { dividend, divisor };
      }
    } else {
      const dividend = pickRandomInt(minDiv, maxDiv, rng);
      if (dividend % divisor !== 0) {
        return { dividend, divisor };
      }
    }
  }

  return use4
    ? wantExact
      ? { dividend: 1624, divisor: 8 }
      : { dividend: 2549, divisor: 6 }
    : wantExact
      ? { dividend: 372, divisor: 3 }
      : { dividend: 847, divisor: 4 };
}

export function getG4Unit6SprintKey(p: G4Unit6SprintProblem): string {
  if (p.kind === 'divide-1d') return `div-${p.dividend}-${p.divisor}`;
  if (p.kind === 'multiply-1d') return `m1-${p.a}-${p.b}`;
  return `m2-${p.a}-${p.b}`;
}

function generateG4Unit6SprintCandidate(
  tab: G4Unit6Tab | undefined,
  rng: () => number
): G4Unit6SprintProblem {
  const chosenTab: G4Unit6Tab =
    tab ?? (['multiply-1d', 'multiply-2d', 'divide-1d'][pickRandomInt(0, 2, rng)] as G4Unit6Tab);

  if (chosenTab === 'multiply-1d') {
    const { a, b } = generateMultiply1dProblem('mixed', rng);
    return {
      kind: 'multiply-1d',
      a,
      b,
      prompt: `Multiply: ${formatInt(a)} × ${b}`,
      solution: solveMultiply1d(a, b),
    };
  }

  if (chosenTab === 'multiply-2d') {
    const { a, b } = generateMultiply2dProblem(rng);
    return {
      kind: 'multiply-2d',
      a,
      b,
      prompt: `Multiply: ${a} × ${b}`,
      solution: solveMultiply2d(a, b),
    };
  }

  const { dividend, divisor } = generateDivide1dProblem({ digits: 'mixed', remainderMode: 'mixed' }, rng);
  return {
    kind: 'divide-1d',
    dividend,
    divisor,
    prompt: `Divide: ${formatInt(dividend)} ÷ ${divisor}`,
    solution: solveDivide1d(dividend, divisor),
  };
}

export function generateG4Unit6SprintProblem(
  tab?: G4Unit6Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4Unit6SprintProblem {
  let candidate = generateG4Unit6SprintCandidate(tab, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    if (getG4Unit6SprintKey(candidate) !== prevKey) {
      return candidate;
    }
    candidate = generateG4Unit6SprintCandidate(tab, rng);
  }
  return candidate;
}
