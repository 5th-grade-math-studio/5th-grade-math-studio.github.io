export interface DecimalDivValidation {
  valid: boolean;
  error?: string;
}

export interface DecimalDivBox {
  index: number;
  placeLabel: string;
  shortLabel: string;
  originalDigit: number;
  isAnnexedZero: boolean;
  carriedIn: number;
  workingValue: number;
  quotientDigit: number;
  product: number;
  remainder: number;
  carriesOutToNext: boolean;
}

export type DecimalDivPhase = 'shift' | 'divide' | 'multiply' | 'subtract' | 'bringUp';

export interface DecimalDivStep {
  index: number;
  phase: DecimalDivPhase;
  phaseNumber: 0 | 1 | 2 | 3 | 4;
  boxIndex: number; // -1 for shift step
  placeLabel: string;
  workingValue: number;
  divisor: number;
  quotientDigit: number;
  product: number;
  remainder: number;
  expectedValue: number; // shiftFactor for shift step
  targetPlaceLabel?: string;
  nextWorkingValue?: number;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export interface DecimalDivisionSolution {
  originalDividendStr: string;
  originalDivisorStr: string;
  needsShift: boolean;
  shiftFactor: 1 | 10 | 100;
  shiftedDividendStr: string;
  shiftedDivisor: number;
  boxes: DecimalDivBox[];
  decimalAfterBoxIndex: number | null; // index of Ones box if fractional boxes follow
  steps: DecimalDivStep[];
  quotientStr: string;
  quotientCompact: string;
  multiplicationCheck: string;
  equalShareEligible: boolean;
  dividendHundredths: number;
  shareSizeHundredths: number;
}

export const DECIMAL_DIV_PRESETS: Array<{
  label: string;
  tag: string;
  dividend: string;
  divisor: string;
  kind: 'whole' | 'decimal';
}> = [
  { label: '7.68 ÷ 4', tag: '÷ Whole', dividend: '7.68', divisor: '4', kind: 'whole' },
  { label: '0.84 ÷ 4', tag: 'Equal Share', dividend: '0.84', divisor: '4', kind: 'whole' },
  { label: '5.4 ÷ 4', tag: 'Annex Zero', dividend: '5.4', divisor: '4', kind: 'whole' },
  { label: '6.48 ÷ 1.2', tag: '×10 Shift', dividend: '6.48', divisor: '1.2', kind: 'decimal' },
  { label: '3.75 ÷ 0.25', tag: '×100 Shift', dividend: '3.75', divisor: '0.25', kind: 'decimal' },
];

function parsePositiveDecimal(raw: string): { valid: boolean; intStr: string; fracStr: string; normalized: string; error?: string } {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return { valid: false, intStr: '', fracStr: '', normalized: '', error: 'Enter a positive number or decimal.' };
  }
  const [rawInt = '0', rawFrac = ''] = cleaned.split('.');
  const fracStr = rawFrac.replace(/0+$/, '');
  if (fracStr.length > 2) {
    return { valid: false, intStr: '', fracStr: '', normalized: '', error: 'Enter up to 2 decimal places (hundredths).' };
  }
  const intStr = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const scaled = Number.parseInt(intStr + fracStr.padEnd(2, '0'), 10);
  if (scaled <= 0) {
    return { valid: false, intStr: '', fracStr: '', normalized: '', error: 'Enter a value greater than 0.' };
  }
  const normalized = fracStr.length > 0 ? `${intStr}.${fracStr}` : intStr;
  return { valid: true, intStr, fracStr, normalized };
}

function shiftStringLeft(intStr: string, fracStr: string, places: number): { intStr: string; fracStr: string; str: string } {
  const combined = intStr + fracStr;
  const newDecPos = intStr.length + places;
  let newInt = '0';
  let newFrac = '';
  if (newDecPos >= combined.length) {
    newInt = combined + '0'.repeat(newDecPos - combined.length);
  } else {
    newInt = combined.slice(0, newDecPos);
    newFrac = combined.slice(newDecPos);
  }
  newInt = newInt.replace(/^0+(?=\d)/, '') || '0';
  newFrac = newFrac.replace(/0+$/, '');
  return {
    intStr: newInt,
    fracStr: newFrac,
    str: newFrac.length > 0 ? `${newInt}.${newFrac}` : newInt,
  };
}

function formatScaled(val: number, places: number): string {
  if (places === 0) return String(val);
  const str = String(Math.abs(val)).padStart(places + 1, '0');
  const intPart = str.slice(0, str.length - places);
  const fracPart = str.slice(str.length - places);
  return `${intPart}.${fracPart}`;
}

export function validateDecimalDivision(dividendRaw: string, divisorRaw: string): DecimalDivValidation {
  const pd = parsePositiveDecimal(dividendRaw);
  if (!pd.valid) return { valid: false, error: `Dividend: ${pd.error}` };
  const pv = parsePositiveDecimal(divisorRaw);
  if (!pv.valid) return { valid: false, error: `Divisor: ${pv.error}` };

  const shiftPlaces = pv.fracStr.length;
  const shiftedDivisorObj = shiftStringLeft(pv.intStr, pv.fracStr, shiftPlaces);
  const shiftedDivisor = Number.parseInt(shiftedDivisorObj.intStr, 10);
  if (shiftedDivisor < 2 || shiftedDivisor > 99) {
    return { valid: false, error: 'After shifting to a whole number, keep the divisor between 2 and 99.' };
  }

  const shiftedDividendObj = shiftStringLeft(pd.intStr, pd.fracStr, shiftPlaces);
  if (shiftedDividendObj.intStr.length > 3) {
    return { valid: false, error: 'Shifted dividend is too large (keep whole part under 1,000).' };
  }
  if (shiftedDividendObj.fracStr.length > 2) {
    return { valid: false, error: 'After shifting, keep the dividend within hundredths (2 decimal places).' };
  }

  // Check if division terminates exactly within hundredths
  const dividendHundredths = Number.parseInt(
    shiftedDividendObj.intStr + shiftedDividendObj.fracStr.padEnd(2, '0'),
    10
  );
  if (dividendHundredths % shiftedDivisor !== 0) {
    return {
      valid: false,
      error: `Choose numbers that divide evenly within hundredths (try a preset like 7.68 ÷ 4, 5.4 ÷ 4, or 6.48 ÷ 1.2).`,
    };
  }

  return { valid: true };
}

const WHOLE_NAMES = ['Ones', 'Tens', 'Hundreds'];
const WHOLE_SHORTS = ['O', 'T', 'H'];
const FRAC_NAMES = ['Tenths', 'Hundredths'];
const FRAC_SHORTS = ['t', 'h'];

export function solveDecimalDivision(dividendRaw: string, divisorRaw: string): DecimalDivisionSolution {
  const check = validateDecimalDivision(dividendRaw, divisorRaw);
  if (!check.valid) throw new Error(check.error ?? 'Invalid decimal division problem');

  const pd = parsePositiveDecimal(dividendRaw);
  const pv = parsePositiveDecimal(divisorRaw);
  const shiftPlaces = pv.fracStr.length;
  const shiftFactor = (shiftPlaces === 0 ? 1 : shiftPlaces === 1 ? 10 : 100) as 1 | 10 | 100;
  const needsShift = shiftFactor > 1;

  const shiftedDivisorObj = shiftStringLeft(pv.intStr, pv.fracStr, shiftPlaces);
  const shiftedDivisor = Number.parseInt(shiftedDivisorObj.intStr, 10);
  const shiftedDividendObj = shiftStringLeft(pd.intStr, pd.fracStr, shiftPlaces);

  // Determine exact minimal decimal places needed (0, 1, or 2) to terminate cleanly
  const dividendWholeScaled = Number.parseInt(shiftedDividendObj.intStr, 10);
  const dividendTenthsScaled = Number.parseInt(
    shiftedDividendObj.intStr + shiftedDividendObj.fracStr.padEnd(1, '0').slice(0, 1),
    10
  );
  const dividendHundredthsScaled = Number.parseInt(
    shiftedDividendObj.intStr + shiftedDividendObj.fracStr.padEnd(2, '0'),
    10
  );

  let neededFracPlaces = shiftedDividendObj.fracStr.length;
  if (neededFracPlaces === 0 && dividendWholeScaled % shiftedDivisor !== 0) {
    neededFracPlaces = dividendTenthsScaled % shiftedDivisor === 0 ? 1 : 2;
  } else if (neededFracPlaces === 1 && dividendTenthsScaled % shiftedDivisor !== 0) {
    neededFracPlaces = 2;
  }

  const displayFrac = shiftedDividendObj.fracStr.padEnd(neededFracPlaces, '0');
  const displayInt = shiftedDividendObj.intStr;
  const decimalAfterBoxIndex = neededFracPlaces > 0 ? displayInt.length - 1 : null;

  const boxSpecs: Array<{ placeLabel: string; shortLabel: string; digit: number; isAnnexedZero: boolean }> = [];
  for (let i = 0; i < displayInt.length; i++) {
    const pwr = displayInt.length - 1 - i;
    boxSpecs.push({
      placeLabel: WHOLE_NAMES[pwr] ?? 'Whole',
      shortLabel: WHOLE_SHORTS[pwr] ?? 'W',
      digit: Number(displayInt[i]),
      isAnnexedZero: false,
    });
  }
  for (let i = 0; i < displayFrac.length; i++) {
    boxSpecs.push({
      placeLabel: FRAC_NAMES[i],
      shortLabel: FRAC_SHORTS[i],
      digit: Number(displayFrac[i]),
      isAnnexedZero: i >= shiftedDividendObj.fracStr.length,
    });
  }

  const boxes: DecimalDivBox[] = [];
  const steps: DecimalDivStep[] = [];

  if (needsShift) {
    steps.push({
      index: 0,
      phase: 'shift',
      phaseNumber: 0,
      boxIndex: -1,
      placeLabel: 'Shift',
      workingValue: 0,
      divisor: shiftedDivisor,
      quotientDigit: 0,
      product: 0,
      remainder: 0,
      expectedValue: shiftFactor,
      promptTitle: `Multiply BOTH numbers by 10 or 100 to make the divisor a whole number!`,
      promptTip: `Count the digits to the right of the decimal point in the divisor (${pv.normalized}), then choose the matching power of 10 to shift both numbers.`,
      narration: `Multiply both ${pd.normalized} and ${pv.normalized} by ${shiftFactor} to get an equivalent problem: ${shiftedDividendObj.str} ÷ ${shiftedDivisor}.`,
    });
  }

  let carry = 0;
  for (let i = 0; i < boxSpecs.length; i++) {
    const spec = boxSpecs[i];
    const workingValue = carry * 10 + spec.digit;
    const quotientDigit = Math.floor(workingValue / shiftedDivisor);
    const product = quotientDigit * shiftedDivisor;
    const remainder = workingValue - product;
    const hasNext = i < boxSpecs.length - 1;
    const nextSpec = hasNext ? boxSpecs[i + 1] : undefined;
    const nextWorking = hasNext && nextSpec ? remainder * 10 + nextSpec.digit : undefined;

    boxes.push({
      index: i,
      placeLabel: spec.placeLabel,
      shortLabel: spec.shortLabel,
      originalDigit: spec.digit,
      isAnnexedZero: spec.isAnnexedZero,
      carriedIn: carry,
      workingValue,
      quotientDigit,
      product,
      remainder,
      carriesOutToNext: hasNext,
    });

    steps.push({
      index: steps.length,
      phase: 'divide',
      phaseNumber: 1,
      boxIndex: i,
      placeLabel: spec.placeLabel,
      workingValue,
      divisor: shiftedDivisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: quotientDigit,
      promptTitle: `Divide (${spec.placeLabel}): How many groups of ${shiftedDivisor} fit into ${workingValue}?`,
      promptTip:
        quotientDigit === 0
          ? `Tip: Since ${shiftedDivisor} > ${workingValue}, no whole groups fit here — hold the ${spec.placeLabel.toLowerCase()} place!`
          : `Click a row in Easy Multiples or type how many groups of ${shiftedDivisor} fit into ${workingValue}.`,
      narration:
        quotientDigit === 0
          ? `In ${spec.placeLabel} (${workingValue}): ${shiftedDivisor} does not fit, so write 0 on top.`
          : `In ${spec.placeLabel} (${workingValue}): ${shiftedDivisor} × ${quotientDigit} = ${product} fits inside ${workingValue}.`,
    });

    steps.push({
      index: steps.length,
      phase: 'multiply',
      phaseNumber: 2,
      boxIndex: i,
      placeLabel: spec.placeLabel,
      workingValue,
      divisor: shiftedDivisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: product,
      promptTitle: `Multiply (${spec.placeLabel}): What is ${quotientDigit} × ${shiftedDivisor}?`,
      promptTip:
        quotientDigit === 0
          ? `No whole groups fit here — multiplying by ${shiftedDivisor} leaves nothing to subtract.`
          : `Click a row in Easy Multiples to fill the product.`,
      narration: `Multiply ${quotientDigit} × ${shiftedDivisor} = ${product}.`,
    });

    steps.push({
      index: steps.length,
      phase: 'subtract',
      phaseNumber: 3,
      boxIndex: i,
      placeLabel: spec.placeLabel,
      workingValue,
      divisor: shiftedDivisor,
      quotientDigit,
      product,
      remainder,
      expectedValue: remainder,
      promptTitle: `Subtract (${spec.placeLabel}): What is ${workingValue} − ${product}?`,
      promptTip: hasNext ? `Any leftover carries into ${nextSpec!.placeLabel}.` : `Final box — remainder should be 0!`,
      narration: `Subtract ${workingValue} − ${product} = ${remainder}.`,
    });

    if (hasNext && nextSpec && nextWorking !== undefined) {
      steps.push({
        index: steps.length,
        phase: 'bringUp',
        phaseNumber: 4,
        boxIndex: i,
        placeLabel: spec.placeLabel,
        workingValue,
        divisor: shiftedDivisor,
        quotientDigit,
        product,
        remainder,
        expectedValue: remainder,
        targetPlaceLabel: nextSpec.placeLabel,
        nextWorkingValue: nextWorking,
        promptTitle:
          remainder === 0
            ? `No leftover (0) to carry into ${nextSpec.placeLabel} — move to ${nextSpec.digit}.`
            : `Bring Up: Carry ${remainder} into ${nextSpec.placeLabel} to make ${nextWorking}.`,
        promptTip: nextSpec.isAnnexedZero
          ? `We annexed a 0 in ${nextSpec.placeLabel} so we can keep dividing cleanly!`
          : remainder === 0
            ? `Click below to move straight to ${nextSpec.placeLabel}.`
            : `Click Bring Up ${remainder} below to carry over.`,
        narration:
          remainder === 0
            ? `No leftover (0) to carry into ${nextSpec.placeLabel} — move to ${nextSpec.digit}.`
            : `Bring up ${remainder} into the ${nextSpec.placeLabel} box beside ${nextSpec.digit} to make ${nextWorking}.`,
      });
    }

    carry = remainder;
  }

  const quotientScaled = Math.round(dividendHundredthsScaled / shiftedDivisor);
  const quotientFull = formatScaled(quotientScaled, 2);
  const quotientCompact = quotientFull.replace(/\.?0+$/, '') || '0';

  // Equal share grid eligibility: simple Decimal ÷ Whole <= 2.00 divided by 2..5
  const origDivHundredths = Number.parseInt(pd.intStr + pd.fracStr.padEnd(2, '0'), 10);
  const equalShareEligible =
    !needsShift &&
    origDivHundredths > 0 &&
    origDivHundredths <= 200 &&
    shiftedDivisor >= 2 &&
    shiftedDivisor <= 5 &&
    origDivHundredths % shiftedDivisor === 0;

  return {
    originalDividendStr: pd.normalized,
    originalDivisorStr: pv.normalized,
    needsShift,
    shiftFactor,
    shiftedDividendStr: shiftedDividendObj.str,
    shiftedDivisor,
    boxes,
    decimalAfterBoxIndex,
    steps,
    quotientStr:
      neededFracPlaces === 0
        ? quotientCompact
        : neededFracPlaces === 1
          ? formatScaled(Math.round(quotientScaled / 10), 1)
          : quotientFull,
    quotientCompact,
    multiplicationCheck: `${quotientCompact} × ${pv.normalized} = ${pd.normalized}`,
    equalShareEligible,
    dividendHundredths: origDivHundredths,
    shareSizeHundredths: equalShareEligible ? origDivHundredths / shiftedDivisor : 0,
  };
}

export function getDecimalDivisionFeedback(step: DecimalDivStep, userValue: number): string {
  if (!Number.isFinite(userValue)) return 'Enter a number to check.';
  if (step.phase === 'shift') {
    return 'Look at how many digits are right of the decimal point in the divisor — multiply both numbers by 10 for 1 decimal place, or 100 for 2 decimal places.';
  }
  if (step.phase === 'divide') {
    if (step.quotientDigit === 0 && userValue > 0) {
      return `${step.divisor} is larger than ${step.workingValue}. No whole groups fit — hold the ${step.placeLabel.toLowerCase()} place!`;
    }
    if (userValue < step.quotientDigit) {
      return `Too small! ${step.divisor} × ${userValue} = ${userValue * step.divisor}, so more groups fit into ${step.workingValue}.`;
    }
    if (userValue > step.quotientDigit) {
      return `Too big! ${step.divisor} × ${userValue} = ${userValue * step.divisor}, which goes over ${step.workingValue}.`;
    }
  }
  if (step.phase === 'multiply') {
    if (step.quotientDigit === 0) {
      return `When no whole groups fit in the ${step.placeLabel.toLowerCase()} place, multiplying by ${step.divisor} leaves nothing to subtract.`;
    }
    return `Not quite — multiply ${step.quotientDigit} × ${step.divisor}. You can click a row in Easy Multiples!`;
  }
  if (step.phase === 'subtract') {
    return `Check ${step.workingValue} − ${step.product} carefully.`;
  }
  return `Check the ${step.placeLabel} place: work with ${step.workingValue} and divisor ${step.divisor} to complete this ${step.phase} step.`;
}

const WHOLE_DIV_POOL: Array<[string, string]> = [
  ['7.68', '4'],
  ['0.84', '4'],
  ['5.4', '4'],
  ['9.45', '3'],
  ['1.35', '5'],
  ['8.64', '6'],
  ['0.96', '3'],
  ['15.6', '4'],
  ['6.75', '5'],
];

const DECIMAL_DIV_POOL: Array<[string, string]> = [
  ['6.48', '1.2'],
  ['4.8', '0.6'],
  ['3.75', '0.25'],
  ['9.6', '1.6'],
  ['7.35', '0.5'],
  ['5.04', '1.2'],
  ['2.8', '0.4'],
  ['1.68', '0.4'],
];

export function generateDecimalDivisionProblem(options: {
  kind: 'whole' | 'decimal' | 'mixed';
  prevKey?: string;
}): { key: string; dividend: string; divisor: string; kind: 'whole' | 'decimal' } {
  const chosenKind: 'whole' | 'decimal' =
    options.kind === 'mixed' ? (Math.random() < 0.5 ? 'whole' : 'decimal') : options.kind;
  const list = chosenKind === 'whole' ? WHOLE_DIV_POOL : DECIMAL_DIV_POOL;
  const pool = list.filter(([a, b]) => `${a}|${b}` !== options.prevKey);
  const finalPool = pool.length > 0 ? pool : list;
  const [dividend, divisor] = finalPool[Math.floor(Math.random() * finalPool.length)];
  return { key: `${dividend}|${divisor}`, dividend, divisor, kind: chosenKind };
}
