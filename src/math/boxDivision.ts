import { gcd } from './fractions.ts';

export type PlaceKey = 'thousands' | 'hundreds' | 'tens' | 'ones';

export interface BoxColumnData {
  index: number;
  place: PlaceKey;
  placeLabel: string;
  shortLabel: string;
  placeValue: number; // 1000, 100, 10, 1
  originalDigit: number;
  carriedIn: number; // 0 if nothing carried in
  workingValue: number;
  quotientDigit: number;
  product: number;
  remainder: number;
  carriesOutToNext: boolean;
}

export type DivisionStepPhase = 'divide' | 'multiply' | 'subtract' | 'check' | 'bringUp' | 'fractionRemainder';

export interface DivisionStep {
  id: string;
  stepIndex: number; // 0-based
  boxIndex: number;
  place: PlaceKey;
  placeLabel: string;
  phase: DivisionStepPhase;
  phaseNumber: 1 | 2 | 3 | 4 | 5 | 6;
  workingValue: number;
  divisor: number;
  quotientDigit: number;
  product: number;
  remainder: number;
  expectedValue: number; // quotientDigit, product, remainder, or remainder (for bringUp)
  targetPlaceLabel?: string;
  nextWorkingValue?: number;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export interface BoxDivisionSolution {
  dividend: number;
  divisor: number;
  digits: 3 | 4;
  boxes: BoxColumnData[];
  steps: DivisionStep[];
  quotient: number;
  remainder: number;
  isExact: boolean;
  fractionNumerator: number;
  fractionDenominator: number;
  simplifiedFraction: { num: number; den: number } | null;
  fractionLabel: string; // "" when exact, else e.g. "25/32"
  answerShortLabel: string; // e.g. "26 25/32" or "32"
  answerLabel: string; // e.g. "26 24/32 (26 3/4)" or "26 25/32" or "32"
  expandedTerms: number[]; // e.g. [0, 30, 2] or [30, 2]
  expandedSumLabel: string; // e.g. "30 + 2 = 32" or "20 + 6 + 25/32 = 26 25/32"
  multiplicationCheck: string; // e.g. "32 × 24 = 768"
}

export interface MultipleRow {
  factor: number;
  product: number;
}

export interface ValidationResult {
  valid: boolean;
  dividend?: number;
  divisor?: number;
  error?: string;
}

export const DIVISION_PRESETS: Array<{ label: string; tag: string; dividend: number; divisor: number }> = [
  { label: '768 ÷ 24', tag: 'Exact', dividend: 768, divisor: 24 },
  { label: '857 ÷ 32', tag: 'Remainder', dividend: 857, divisor: 32 },
  { label: '3,264 ÷ 32', tag: '4-Digit', dividend: 3264, divisor: 32 },
  { label: '4,735 ÷ 18', tag: '4-Digit R', dividend: 4735, divisor: 18 },
];

const PLACE_META: Array<{ place: PlaceKey; label: string; short: string; value: number }> = [
  { place: 'thousands', label: 'Thousands', short: 'Th', value: 1000 },
  { place: 'hundreds', label: 'Hundreds', short: 'H', value: 100 },
  { place: 'tens', label: 'Tens', short: 'T', value: 10 },
  { place: 'ones', label: 'Ones', short: 'O', value: 1 },
];

export function validateDivisionProblem(rawDividend: string | number, rawDivisor: string | number): ValidationResult {
  const dividendStr = String(rawDividend).replace(/,/g, '').trim();
  const divisorStr = String(rawDivisor).replace(/,/g, '').trim();

  if (!/^\d+$/.test(dividendStr)) {
    return {
      valid: false,
      error: 'Enter a 3-digit or 4-digit whole-number dividend (100 to 9,999).',
    };
  }
  if (!/^\d+$/.test(divisorStr)) {
    return {
      valid: false,
      error: 'Enter a 2-digit whole-number divisor (10 to 99).',
    };
  }

  const dividend = Number.parseInt(dividendStr, 10);
  const divisor = Number.parseInt(divisorStr, 10);

  if (dividend < 100 || dividend > 9999) {
    return {
      valid: false,
      error: 'Enter a 3-digit or 4-digit whole-number dividend (100 to 9,999).',
    };
  }
  if (divisor < 10 || divisor > 99) {
    return {
      valid: false,
      error: 'Enter a 2-digit whole-number divisor (10 to 99).',
    };
  }

  return { valid: true, dividend, divisor };
}

export function getMultiplesTable(divisor: number): MultipleRow[] {
  const rows: MultipleRow[] = [];
  for (let factor = 1; factor <= 9; factor++) {
    rows.push({ factor, product: divisor * factor });
  }
  return rows;
}

export function getLargestFittingFactor(workingValue: number, divisor: number): number {
  if (divisor <= 0 || workingValue < divisor) return 0;
  return Math.min(9, Math.floor(workingValue / divisor));
}

export function formatInt(n: number): string {
  return n.toLocaleString('en-US');
}

export function solveBoxDivision(dividend: number, divisor: number): BoxDivisionSolution {
  const check = validateDivisionProblem(dividend, divisor);
  if (!check.valid || check.dividend === undefined || check.divisor === undefined) {
    throw new Error(check.error ?? 'Invalid division problem');
  }

  const digitChars = String(dividend).split('');
  const digits = digitChars.length as 3 | 4;
  const metaSlice = digits === 4 ? PLACE_META : PLACE_META.slice(1);

  const boxes: BoxColumnData[] = [];
  const steps: DivisionStep[] = [];
  let carry = 0;

  for (let i = 0; i < digits; i++) {
    const meta = metaSlice[i];
    const originalDigit = Number(digitChars[i]);
    const carriedIn = carry;
    const workingValue = carriedIn * 10 + originalDigit;
    const quotientDigit = Math.floor(workingValue / divisor);
    const product = quotientDigit * divisor;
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

    // Step 1: Divide
    const leadingZeroTip =
      quotientDigit === 0
        ? `Tip: Since ${divisor} is bigger than ${workingValue}, no whole groups fit here — hold the ${meta.label.toLowerCase()} place!`
        : `Tip: Find the biggest multiple of ${divisor} that fits into ${workingValue}, or click a row in the Easy Multiples helper.`;

    steps.push({
      id: `${meta.place}-divide`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'divide',
      phaseNumber: 1,
      workingValue,
      divisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: quotientDigit,
      promptTitle: `Divide (${meta.label}): How many groups of ${divisor} fit into ${workingValue}?`,
      promptTip: leadingZeroTip,
      narration:
        quotientDigit === 0
          ? `Look at the ${meta.label} box (${workingValue}). Since ${divisor} is greater than ${workingValue}, we place 0 on top to hold the ${meta.label.toLowerCase()} place.`
          : `How many groups of ${divisor} fit inside ${workingValue}? ${divisor} × ${quotientDigit} = ${product}, which is the largest multiple that fits without going over.`,
    });

    // Step 2: Multiply
    steps.push({
      id: `${meta.place}-multiply`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'multiply',
      phaseNumber: 2,
      workingValue,
      divisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: product,
      promptTitle: `Multiply (${meta.label}): What is ${quotientDigit} × ${divisor}?`,
      promptTip:
        quotientDigit === 0
          ? `Anything multiplied by 0 equals 0.`
          : `Tip: Multiply your quotient digit (${quotientDigit}) by the divisor (${divisor}), or click that row in Easy Multiples.`,
      narration: `Multiply ${quotientDigit} × ${divisor} = ${product}. Write ${product} in the rose subtraction row below ${workingValue}.`,
    });

    // Step 3: Subtract
    steps.push({
      id: `${meta.place}-subtract`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'subtract',
      phaseNumber: 3,
      workingValue,
      divisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: remainder,
      promptTitle: `Subtract (${meta.label}): What is ${workingValue} − ${product}?`,
      promptTip: hasNext
        ? `Next, check that your difference is smaller than the divisor (${divisor}) before bringing it up.`
        : `Next, check that your difference is smaller than the divisor (${divisor}).`,
      narration: `Subtract ${workingValue} − ${product} = ${remainder}. Next, check that ${remainder} is smaller than the divisor ${divisor}.`,
    });

    // Step 4: Check (verify difference < divisor)
    steps.push({
      id: `${meta.place}-check`,
      stepIndex: steps.length,
      boxIndex: i,
      place: meta.place,
      placeLabel: meta.label,
      phase: 'check',
      phaseNumber: 4,
      workingValue,
      divisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: remainder,
      promptTitle: `Check (${meta.label}): Is your difference (${remainder}) smaller than your divisor (${divisor})?`,
      promptTip: hasNext
        ? `Your difference must be smaller than ${divisor} before bringing up. Choose "Yes, ${remainder} < ${divisor}" or "No, ${remainder} ≥ ${divisor}".`
        : `Your final remainder must be smaller than ${divisor}. Choose "Yes, ${remainder} < ${divisor}" or "No, ${remainder} ≥ ${divisor}".`,
      narration: hasNext
        ? remainder === 0
          ? `Check: Is 0 < ${divisor}? Yes! Since 0 is left over, nothing needs to be carried into the ${nextMeta!.label} box.`
          : `Check: Is ${remainder} < ${divisor}? Yes! Since ${remainder} is smaller than the divisor ${divisor}, no more groups fit — we are ready to bring up ${remainder} to the ${nextMeta!.label} box.`
        : `Check: Is ${remainder} < ${divisor}? Yes! Since ${remainder} is smaller than the divisor ${divisor}, ${
            remainder === 0
              ? 'nothing is left over — it divides evenly!'
              : `${remainder} is a valid final remainder.`
          }`,
    });

    // Step 5: Bring Up (only when another box follows)
    if (hasNext && nextMeta && nextWorking !== undefined) {
      steps.push({
        id: `${meta.place}-bringUp`,
        stepIndex: steps.length,
        boxIndex: i,
        place: meta.place,
        placeLabel: meta.label,
        phase: 'bringUp',
        phaseNumber: 5,
        workingValue,
        divisor,
        quotientDigit,
        product,
        remainder,
        expectedValue: remainder,
        targetPlaceLabel: nextMeta.label,
        nextWorkingValue: nextWorking,
        promptTitle:
          remainder === 0
            ? `Bring Up (0 left over): Nothing to carry into the ${nextMeta.label} box — working number stays ${nextWorking}.`
            : `Bring Up: Carry ${remainder} into the ${nextMeta.label} box to make ${nextWorking}.`,
        promptTip:
          remainder === 0
            ? `Click Bring Up 0 below to move to the ${nextMeta.label} box with ${nextWorking}.`
            : `Click Bring Up ${remainder} below to move the leftover ${remainder} beside ${nextOrig}.`,
        narration:
          remainder === 0
            ? `Bring Up (0 left over): Since 0 is left over, nothing needs to be carried into the ${nextMeta.label} box — the working number stays ${nextWorking}.`
            : `Bring up ${remainder} to the front of ${nextOrig} in the ${nextMeta.label} box. Now our new working number is ${nextWorking}.`,
      });
    }

    carry = remainder;
  }

  const quotient = Math.floor(dividend / divisor);
  const remainder = dividend % divisor;
  const isExact = remainder === 0;
  const fracGcd = !isExact ? gcd(remainder, divisor) : 1;
  const simplifiedFraction =
    !isExact && fracGcd > 1 ? { num: remainder / fracGcd, den: divisor / fracGcd } : null;
  const fractionLabel = isExact ? '' : `${remainder}/${divisor}`;
  const answerShortLabel = isExact ? formatInt(quotient) : `${formatInt(quotient)} ${fractionLabel}`;
  const answerLabel =
    isExact
      ? formatInt(quotient)
      : simplifiedFraction
        ? `${answerShortLabel} (${formatInt(quotient)} ${simplifiedFraction.num}/${simplifiedFraction.den})`
        : answerShortLabel;

  if (!isExact) {
    const lastBox = boxes[boxes.length - 1];
    steps.push({
      id: 'ones-fractionRemainder',
      stepIndex: steps.length,
      boxIndex: digits - 1,
      place: 'ones',
      placeLabel: 'Ones',
      phase: 'fractionRemainder',
      phaseNumber: 6,
      workingValue: lastBox.workingValue,
      divisor,
      quotientDigit: lastBox.quotientDigit,
      product: lastBox.product,
      remainder,
      expectedValue: remainder,
      promptTitle: `Write Remainder as Fraction: Turn R ${remainder} into a fraction over the divisor (${divisor}).`,
      promptTip: `Put the leftover remainder (${remainder}) on top and the divisor (${divisor}) on the bottom to complete ${formatInt(quotient)} ?/?.`,
      narration: `Turn the leftover remainder ${remainder} into a fraction over the divisor ${divisor}: R ${remainder} → ${remainder}/${divisor}. Combine with ${formatInt(quotient)} to get ${answerLabel}!`,
    });
  }

  const nonZeroTerms = boxes
    .map((b) => b.quotientDigit * b.placeValue)
    .filter((term) => term > 0);
  const expandedTerms = nonZeroTerms.length > 0 ? nonZeroTerms : [0];
  const expandedSumLabel = isExact
    ? expandedTerms.length > 1
      ? `${expandedTerms.map(formatInt).join(' + ')} = ${formatInt(quotient)}`
      : `Quotient ${formatInt(quotient)}`
    : expandedTerms.length > 1
      ? `${expandedTerms.map(formatInt).join(' + ')} + ${fractionLabel} = ${answerLabel}`
      : `${formatInt(quotient)} + ${fractionLabel} = ${answerLabel}`;
  const multiplicationCheck = isExact
    ? `${formatInt(quotient)} × ${divisor} = ${formatInt(dividend)}`
    : `(${formatInt(quotient)} × ${divisor}) + ${remainder} = ${formatInt(dividend)}`;

  return {
    dividend,
    divisor,
    digits,
    boxes,
    steps,
    quotient,
    remainder,
    isExact,
    fractionNumerator: remainder,
    fractionDenominator: divisor,
    simplifiedFraction,
    fractionLabel,
    answerShortLabel,
    answerLabel,
    expandedTerms,
    expandedSumLabel,
    multiplicationCheck,
  };
}

export function getDivisionDiagnosticFeedback(
  step: DivisionStep,
  userValue: number,
  isSprint = false
): string {
  if (!Number.isFinite(userValue)) {
    return 'Type a whole number to check your answer.';
  }

  if (step.phase === 'divide') {
    if (step.quotientDigit === 0 && userValue > 0) {
      return `Too big! ${step.divisor} × ${userValue} = ${userValue * step.divisor}, which is larger than ${step.workingValue}. No whole groups fit — hold the ${step.placeLabel.toLowerCase()} place!`;
    }
    if (userValue > 9) {
      return isSprint
        ? 'Each box holds a single digit (0 through 9). Open Multiples Peek for reference.'
        : 'Each box holds a single digit (0 through 9). Check the Easy Multiples helper on the right.';
    }
    if (userValue < step.quotientDigit) {
      const userProd = userValue * step.divisor;
      return `Too small! ${step.divisor} × ${userValue} = ${userProd}, so you can fit more groups of ${step.divisor} into ${step.workingValue}.`;
    }
    if (userValue > step.quotientDigit) {
      const userProd = userValue * step.divisor;
      return `Too big! ${step.divisor} × ${userValue} = ${userProd}, which goes over ${step.workingValue}. Try a smaller digit.`;
    }
  }

  if (step.phase === 'multiply') {
    if (step.quotientDigit === 0) {
      return `Close! How many are in ${step.quotientDigit} groups of ${step.divisor}?`;
    }
    if (userValue === step.workingValue) {
      return `Careful — ${step.workingValue} is the dividend in this box. Multiply ${step.quotientDigit} × ${step.divisor}.`;
    }
    return isSprint
      ? `Not quite! Multiply ${step.quotientDigit} × ${step.divisor}. Open Multiples Peek for reference.`
      : `Not quite! Multiply ${step.quotientDigit} × ${step.divisor}. You can use or click the Easy Multiples helper on the right.`;
  }

  if (step.phase === 'subtract') {
    if (userValue === step.workingValue + step.product) {
      return `Oops, it looks like you added! Subtract ${step.workingValue} − ${step.product}.`;
    }
    if (userValue < 0) {
      return `Your remainder cannot be negative. Subtract ${step.workingValue} − ${step.product}.`;
    }
    if (Math.abs(userValue - step.remainder) === 10) {
      return `Very close — double-check your tens place when subtracting ${step.workingValue} − ${step.product}.`;
    }
    return `Not quite! Check ${step.workingValue} − ${step.product} carefully (you can count up from ${step.product} to ${step.workingValue}).`;
  }

  return `Check the ${step.placeLabel} box (${step.workingValue} ÷ ${step.divisor}) for this ${step.phase} step.`;
}

export function getFractionRemainderFeedback(
  sol: BoxDivisionSolution,
  userNum: number,
  userDen: number
): string {
  if (!Number.isInteger(userNum) || !Number.isInteger(userDen) || userNum <= 0 || userDen <= 0) {
    return 'Enter whole numbers for both the top (numerator) and bottom (denominator) of the fraction.';
  }
  if (userNum === sol.divisor && userDen === sol.remainder) {
    return `Almost — it's flipped! Put the leftover remainder on TOP and the divisor on the BOTTOM.`;
  }
  if (userNum === sol.quotient) {
    return `Careful — ${formatInt(sol.quotient)} is the whole-number quotient (already written on the left). Put the leftover remainder on top and the divisor on the bottom.`;
  }
  if (userNum !== sol.remainder && userDen === sol.divisor) {
    return `Good bottom number! Now put the leftover remainder from the Ones box on top.`;
  }
  if (userNum === sol.remainder && userDen !== sol.divisor) {
    return `Good top number! Now put the divisor on the bottom.`;
  }
  return `Write the leftover remainder on top and the divisor on the bottom as a fraction.`;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateRandomDivisionProblem(options: {
  digits: '3' | '4' | 'mixed';
  remainderMode: 'exact' | 'remainders';
}): { dividend: number; divisor: number } {
  const targetDigits = options.digits === 'mixed' ? (Math.random() < 0.5 ? 3 : 4) : Number(options.digits);
  const minDividend = targetDigits === 3 ? 120 : 1000;
  const maxDividend = targetDigits === 3 ? 999 : 9999;

  for (let attempt = 0; attempt < 150; attempt++) {
    const divisor = randomInt(12, 48);
    if (options.remainderMode === 'exact') {
      const minQ = Math.ceil(minDividend / divisor);
      const maxQ = Math.floor(maxDividend / divisor);
      if (minQ > maxQ) continue;
      const q = randomInt(minQ, maxQ);
      const dividend = q * divisor;
      if (dividend >= minDividend && dividend <= maxDividend) {
        return { dividend, divisor };
      }
    } else {
      const dividend = randomInt(minDividend, maxDividend);
      if (dividend % divisor !== 0) {
        return { dividend, divisor };
      }
    }
  }

  // Deterministic fallback
  if (targetDigits === 3) {
    return options.remainderMode === 'exact'
      ? { dividend: 768, divisor: 24 }
      : { dividend: 857, divisor: 32 };
  }
  return options.remainderMode === 'exact'
    ? { dividend: 3264, divisor: 32 }
    : { dividend: 4735, divisor: 18 };
}
