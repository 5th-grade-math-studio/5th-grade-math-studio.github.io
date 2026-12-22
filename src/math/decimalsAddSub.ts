import { parseDecimal } from './decimalsPlaceValue.ts';

export type AddSubOp = 'add' | 'sub';

export type AddSubPlaceKey = 'hundreds' | 'tens' | 'ones' | 'tenths' | 'hundredths' | 'thousandths';

export interface AddSubColumn {
  place: AddSubPlaceKey;
  label: string;
  shortLabel: string;
  aDigit: number;
  bDigit: number;
  aAnnexed: boolean;
  bAnnexed: boolean;
  aLeadingBlank: boolean;
  bLeadingBlank: boolean;
  resultLeadingBlank: boolean;
  carryIn: number; // for addition
  carryOut: number; // for addition
  originalTop: number; // for subtraction
  effectiveTop: number; // top digit after any borrowing/regrouping
  borrowedFrom: boolean; // whether this column gave 1 to the column on its right
  borrowedIn: boolean; // whether this column received +10 from the left
  resultDigit: number;
}

export interface AddSubStep {
  index: number;
  place: AddSubPlaceKey;
  label: string;
  op: AddSubOp;
  aDigit: number;
  bDigit: number;
  carryIn: number;
  carryOut: number;
  originalTop: number;
  preBorrowTop?: number;
  effectiveTop: number;
  borrowedFromPlace: AddSubPlaceKey | null;
  borrowedChainLabels: string[];
  borrowChainPlaces?: AddSubPlaceKey[];
  topSnapshotAfterStep: Partial<Record<AddSubPlaceKey, number>>;
  sumOrDiff: number;
  expectedDigit: number;
  narration: string;
  promptTitle: string;
  promptTip: string;
}

export interface DecimalAddSubSolution {
  op: AddSubOp;
  aRaw: string;
  bRaw: string;
  aAligned: string;
  bAligned: string;
  resultStr: string;
  resultCompact: string;
  fracPlaces: number;
  isRagged: boolean;
  columns: AddSubColumn[]; // left-to-right active columns
  steps: AddSubStep[]; // right-to-left solving steps
  hundredthsGridEligible: boolean;
  aHundredths: number;
  bHundredths: number;
  resultHundredths: number;
  equationLabel: string;
}

export interface AddSubValidation {
  valid: boolean;
  error?: string;
}

const PLACE_META: Array<{ key: AddSubPlaceKey; label: string; shortLabel: string }> = [
  { key: 'hundreds', label: 'Hundreds', shortLabel: 'H' },
  { key: 'tens', label: 'Tens', shortLabel: 'T' },
  { key: 'ones', label: 'Ones', shortLabel: 'O' },
  { key: 'tenths', label: 'Tenths', shortLabel: 't' },
  { key: 'hundredths', label: 'Hundredths', shortLabel: 'h' },
  { key: 'thousandths', label: 'Thousandths', shortLabel: 'th' },
];

export const ADD_SUB_PRESETS: Array<{ label: string; tag: string; a: string; b: string; op: AddSubOp }> = [
  { label: '0.45 + 0.38', tag: '10×10 Grid', a: '0.45', b: '0.38', op: 'add' },
  { label: '3.4 + 1.28', tag: 'Ragged Add', a: '3.4', b: '1.28', op: 'add' },
  { label: '0.68 + 0.54', tag: 'Regroup > 1', a: '0.68', b: '0.54', op: 'add' },
  { label: '0.72 − 0.36', tag: '10×10 Grid', a: '0.72', b: '0.36', op: 'sub' },
  { label: '4.5 − 1.28', tag: 'Annex Zero', a: '4.5', b: '1.28', op: 'sub' },
  { label: '5.00 − 1.37', tag: 'Borrow Zeros', a: '5.00', b: '1.37', op: 'sub' },
];

function formatExactThousandths(scaled: number, fracPlaces: number): string {
  const safe = Math.max(0, Math.round(scaled));
  const whole = Math.floor(safe / 1000);
  if (fracPlaces === 0) return String(whole);
  const frac = String(safe % 1000).padStart(3, '0').slice(0, fracPlaces);
  return `${whole}.${frac}`;
}

function compactThousandths(scaled: number): string {
  const safe = Math.max(0, Math.round(scaled));
  const whole = Math.floor(safe / 1000);
  const frac = String(safe % 1000).padStart(3, '0').replace(/0+$/, '');
  return frac.length > 0 ? `${whole}.${frac}` : String(whole);
}

export function validateAddSub(aRaw: string, bRaw: string, op: AddSubOp): AddSubValidation {
  const pa = parseDecimal(aRaw);
  const pb = parseDecimal(bRaw);
  if (!pa.valid) return { valid: false, error: `First number: ${pa.error}` };
  if (!pb.valid) return { valid: false, error: `Second number: ${pb.error}` };
  if (pa.scaledThousandths > 99999 || pb.scaledThousandths > 99999) {
    return { valid: false, error: 'Use numbers under 100 (e.g. 0 to 99.999) for clean column alignment.' };
  }
  if (op === 'add' && pa.scaledThousandths + pb.scaledThousandths > 999999) {
    return { valid: false, error: 'Sum is too large for the chart.' };
  }
  if (op === 'sub' && pa.scaledThousandths < pb.scaledThousandths) {
    return { valid: false, error: 'For subtraction, make sure the first number is greater than or equal to the second.' };
  }
  return { valid: true };
}

export function solveDecimalAddSub(aRaw: string, bRaw: string, op: AddSubOp): DecimalAddSubSolution {
  const check = validateAddSub(aRaw, bRaw, op);
  if (!check.valid) throw new Error(check.error ?? 'Invalid add/subtract problem');

  const pa = parseDecimal(aRaw);
  const pb = parseDecimal(bRaw);
  const resScaled = op === 'add' ? pa.scaledThousandths + pb.scaledThousandths : pa.scaledThousandths - pb.scaledThousandths;

  const fracPlaces = Math.max(pa.fracPart.length, pb.fracPart.length);
  const isRagged = pa.fracPart.length !== pb.fracPart.length;

  const resWholeLen = String(Math.floor(resScaled / 1000)).length;
  const intPlaces = Math.max(pa.intPart.length, pb.intPart.length, resWholeLen, 1);

  const aIntPad = pa.intPart.padStart(3, '0');
  const bIntPad = pb.intPart.padStart(3, '0');
  const aFracPad = pa.fracPart.padEnd(3, '0');
  const bFracPad = pb.fracPart.padEnd(3, '0');

  const aFullDigits = [
    Number(aIntPad[0]), Number(aIntPad[1]), Number(aIntPad[2]),
    Number(aFracPad[0]), Number(aFracPad[1]), Number(aFracPad[2]),
  ];
  const bFullDigits = [
    Number(bIntPad[0]), Number(bIntPad[1]), Number(bIntPad[2]),
    Number(bFracPad[0]), Number(bFracPad[1]), Number(bFracPad[2]),
  ];

  const startIdx = 3 - intPlaces; // inclusive
  const endIdx = 2 + fracPlaces; // inclusive

  const columns: AddSubColumn[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    const meta = PLACE_META[i];
    const fIdx = i - 3;
    const aAnnexed = i >= 3 && fIdx >= pa.fracPart.length;
    const bAnnexed = i >= 3 && fIdx >= pb.fracPart.length;
    const aLeadingBlank = i < 3 && i < 3 - pa.intPart.length;
    const bLeadingBlank = i < 3 && i < 3 - pb.intPart.length;
    const resultLeadingBlank = i < 3 && i < 3 - resWholeLen;
    columns.push({
      place: meta.key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      aDigit: aFullDigits[i],
      bDigit: bFullDigits[i],
      aAnnexed,
      bAnnexed,
      aLeadingBlank,
      bLeadingBlank,
      resultLeadingBlank,
      carryIn: 0,
      carryOut: 0,
      originalTop: aFullDigits[i],
      effectiveTop: aFullDigits[i],
      borrowedFrom: false,
      borrowedIn: false,
      resultDigit: 0,
    });
  }

  const steps: AddSubStep[] = [];

  if (op === 'add') {
    let carry = 0;
    for (let c = columns.length - 1; c >= 0; c--) {
      const col = columns[c];
      col.carryIn = carry;
      const sum = col.aDigit + col.bDigit + carry;
      const resultDigit = sum % 10;
      const nextCarry = Math.floor(sum / 10);
      col.resultDigit = resultDigit;
      col.carryOut = nextCarry;

      const carryPart = carry > 0 ? ` + ${carry} (carried)` : '';
      const regroupNote = nextCarry > 0 && c > 0 ? ` Write ${resultDigit} and carry ${nextCarry} to ${columns[c - 1].label}.` : '';

      steps.push({
        index: steps.length,
        place: col.place,
        label: col.label,
        op: 'add',
        aDigit: col.aDigit,
        bDigit: col.bDigit,
        carryIn: carry,
        carryOut: nextCarry,
        originalTop: col.aDigit,
        effectiveTop: col.aDigit,
        borrowedFromPlace: null,
        borrowedChainLabels: [],
        topSnapshotAfterStep: {},
        sumOrDiff: sum,
        expectedDigit: resultDigit,
        promptTitle: `Add (${col.label}): ${col.aDigit} + ${col.bDigit}${carryPart}`,
        promptTip:
          nextCarry > 0 && c > 0
            ? `Tip: ${sum} is 10 or more — enter only the ones digit (${resultDigit}) and carry ${nextCarry} left!`
            : `Write the digit for the ${col.label} column.`,
        narration: `In the ${col.label} column: ${col.aDigit} + ${col.bDigit}${carryPart} = ${sum}.${regroupNote}`,
      });

      carry = nextCarry;
    }
  } else {
    // Subtraction with exact regrouping chain (handles borrowing across zeros!)
    const workTop = columns.map((col) => col.originalTop);
    for (let c = columns.length - 1; c >= 0; c--) {
      const col = columns[c];
      const preBorrowTop = workTop[c];
      let borrowedFromPlace: AddSubPlaceKey | null = null;
      const borrowedChainLabels: string[] = [];
      const borrowChainPlaces: AddSubPlaceKey[] = [];

      if (preBorrowTop < col.bDigit) {
        // Find nearest column to the left with > 0
        let donor = c - 1;
        while (donor >= 0 && workTop[donor] === 0) {
          donor--;
        }
        if (donor >= 0) {
          borrowedFromPlace = columns[donor].place;
          workTop[donor] -= 1;
          columns[donor].borrowedFrom = true;
          columns[donor].effectiveTop = workTop[donor];
          borrowedChainLabels.push(`${columns[donor].label} → ${workTop[donor]}`);
          borrowChainPlaces.push(columns[donor].place);

          for (let mid = donor + 1; mid < c; mid++) {
            workTop[mid] += 9; // +10 then -1 lent to right
            columns[mid].borrowedFrom = true;
            columns[mid].borrowedIn = true;
            columns[mid].effectiveTop = workTop[mid];
            borrowedChainLabels.push(`${columns[mid].label} → 9`);
            borrowChainPlaces.push(columns[mid].place);
          }

          workTop[c] += 10;
          columns[c].borrowedIn = true;
          borrowChainPlaces.push(col.place);
        }
      }

      col.effectiveTop = workTop[c];
      const diff = workTop[c] - col.bDigit;
      col.resultDigit = diff;

      // Skip redundant leading 0 - 0 subtraction steps (e.g. Tens on 10.0 - 3.46)
      if (col.resultLeadingBlank && workTop[c] === 0 && col.bDigit === 0 && borrowChainPlaces.length === 0) {
        continue;
      }

      const topSnapshotAfterStep: Partial<Record<AddSubPlaceKey, number>> = {};
      for (let k = 0; k < columns.length; k++) {
        if (workTop[k] !== columns[k].originalTop) {
          topSnapshotAfterStep[columns[k].place] = workTop[k];
        }
      }

      const borrowNote =
        borrowedChainLabels.length > 0
          ? `Regroup first (${borrowedChainLabels.join(', ')}) so ${col.label} becomes ${col.effectiveTop}. `
          : '';

      steps.push({
        index: steps.length,
        place: col.place,
        label: col.label,
        op: 'sub',
        aDigit: col.aDigit,
        bDigit: col.bDigit,
        carryIn: 0,
        carryOut: 0,
        originalTop: col.originalTop,
        preBorrowTop,
        effectiveTop: col.effectiveTop,
        borrowedFromPlace,
        borrowedChainLabels,
        borrowChainPlaces: borrowChainPlaces.length > 0 ? borrowChainPlaces : undefined,
        topSnapshotAfterStep,
        sumOrDiff: diff,
        expectedDigit: diff,
        promptTitle:
          borrowedChainLabels.length > 0
            ? `Subtract (${col.label}): Regrouped to ${col.effectiveTop} − ${col.bDigit}`
            : `Subtract (${col.label}): ${col.effectiveTop} − ${col.bDigit}`,
        promptTip:
          borrowedChainLabels.length > 0
            ? `Because ${preBorrowTop} < ${col.bDigit}, we regrouped across the left (${borrowedChainLabels.join(', ')}). Now subtract ${col.effectiveTop} − ${col.bDigit}!`
            : `Subtract top minus bottom in the ${col.label} column.`,
        narration: `${borrowNote}In the ${col.label} column: ${col.effectiveTop} − ${col.bDigit} = ${diff}.`,
      });
    }
  }

  const aAligned = formatExactThousandths(pa.scaledThousandths, fracPlaces);
  const bAligned = formatExactThousandths(pb.scaledThousandths, fracPlaces);
  const resultStr = formatExactThousandths(resScaled, fracPlaces);
  const resultCompact = compactThousandths(resScaled);

  const hundredthsGridEligible =
    pa.fracPart.length <= 2 &&
    pb.fracPart.length <= 2 &&
    pa.scaledThousandths <= 2000 &&
    pb.scaledThousandths <= 2000 &&
    resScaled <= 2000;

  return {
    op,
    aRaw: pa.rawNormalized,
    bRaw: pb.rawNormalized,
    aAligned,
    bAligned,
    resultStr,
    resultCompact,
    fracPlaces,
    isRagged,
    columns,
    steps,
    hundredthsGridEligible,
    aHundredths: Math.round(pa.scaledThousandths / 10),
    bHundredths: Math.round(pb.scaledThousandths / 10),
    resultHundredths: Math.round(resScaled / 10),
    equationLabel: `${pa.rawNormalized} ${op === 'add' ? '+' : '−'} ${pb.rawNormalized} = ${resultStr}`,
  };
}

export function getAddSubDiagnosticFeedback(step: AddSubStep, userDigit: number): string {
  if (!Number.isFinite(userDigit)) return 'Enter a single digit (0–9).';

  if (step.op === 'add') {
    if (userDigit === step.sumOrDiff && step.sumOrDiff >= 10) {
      return `Remember to regroup! Write only the ${step.expectedDigit} in ${step.label} and carry ${step.carryOut} to the next column left.`;
    }
    if (step.carryIn > 0 && userDigit === (step.aDigit + step.bDigit) % 10) {
      return `Don't forget the carried +${step.carryIn}! Add ${step.aDigit} + ${step.bDigit} + ${step.carryIn}.`;
    }
    return `Check the ${step.label} column carefully: ${step.aDigit} + ${step.bDigit}${step.carryIn > 0 ? ` + ${step.carryIn}` : ''}.`;
  }

  // Subtraction
  const startTop = step.preBorrowTop ?? step.originalTop;
  if (step.borrowedChainLabels.length > 0 && userDigit === Math.abs(startTop - step.bDigit)) {
    return `Careful — don't subtract the smaller digit from the bigger digit upside down! Regroup to ${step.effectiveTop} − ${step.bDigit}.`;
  }
  if (startTop !== step.effectiveTop && userDigit === startTop - step.bDigit) {
    return `Double-check the top digit after regrouping — this column became ${step.effectiveTop}. Subtract ${step.effectiveTop} − ${step.bDigit}.`;
  }
  if (step.originalTop !== step.effectiveTop && userDigit === step.originalTop - step.bDigit) {
    return `Double-check the top digit after regrouping — this column became ${step.effectiveTop}. Subtract ${step.effectiveTop} − ${step.bDigit}.`;
  }
  return `Check the ${step.label} column: ${step.effectiveTop} − ${step.bDigit}.`;
}

const CURATED_ADD: Array<[string, string]> = [
  ['0.45', '0.38'],
  ['3.4', '1.28'],
  ['0.68', '0.54'],
  ['2.75', '1.6'],
  ['4.09', '2.86'],
  ['6.5', '3.75'],
  ['0.84', '0.47'],
  ['12.4', '3.56'],
  ['5.28', '1.9'],
  ['0.325', '0.48'],
];

const CURATED_SUB: Array<[string, string]> = [
  ['0.72', '0.36'],
  ['4.5', '1.28'],
  ['5.00', '1.37'],
  ['3.2', '1.45'],
  ['8.04', '2.69'],
  ['6.3', '2.85'],
  ['1.15', '0.68'],
  ['10.0', '3.46'],
  ['7.52', '2.8'],
  ['0.9', '0.34'],
];

export function generateAddSubProblem(options: { op: 'add' | 'sub' | 'mixed'; prevKey?: string }): {
  key: string;
  a: string;
  b: string;
  op: AddSubOp;
} {
  const chosenOp: AddSubOp =
    options.op === 'mixed' ? (Math.random() < 0.5 ? 'add' : 'sub') : options.op;
  const list = chosenOp === 'add' ? CURATED_ADD : CURATED_SUB;
  const candidates = list.filter(([a, b]) => `${chosenOp}|${a}|${b}` !== options.prevKey);
  const pool = candidates.length > 0 ? candidates : list;
  const [a, b] = pool[Math.floor(Math.random() * pool.length)];
  return { key: `${chosenOp}|${a}|${b}`, a, b, op: chosenOp };
}
