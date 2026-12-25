export type G3Unit3Tab = 'rounding' | 'addition' | 'subtraction';
export type RoundTarget = 10 | 100;
export type PlaceKey = 'th' | 'h' | 't' | 'o';

export interface PlaceMeta {
  key: PlaceKey;
  shortLabel: string;
  label: string;
  unitValue: number;
}

export const PLACE_META: Record<PlaceKey, PlaceMeta> = {
  th: { key: 'th', shortLabel: 'Th', label: 'Thousands', unitValue: 1000 },
  h: { key: 'h', shortLabel: 'H', label: 'Hundreds', unitValue: 100 },
  t: { key: 't', shortLabel: 'T', label: 'Tens', unitValue: 10 },
  o: { key: 'o', shortLabel: 'O', label: 'Ones', unitValue: 1 },
};

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface RoundingResult {
  value: number;
  nearest: RoundTarget;
  nearestLabel: string;
  deciderPlaceLabel: string;
  deciderDigit: number;
  lower: number;
  midpoint: number;
  upper: number;
  direction: 'down' | 'up';
  isExactMidpoint: boolean;
  positionRatio: number;
  rounded: number;
  explanation: string;
}

export interface RoundingDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealBounds: boolean;
  revealMidpoint: boolean;
  revealMarker: boolean;
  revealDecider: boolean;
  revealRounded: boolean;
}

export interface AddSubColumn {
  place: PlaceKey;
  shortLabel: string;
  label: string;
  digitA: number | null;
  digitB: number | null;
  carryIn: number;
  finalTopDigit: number | null;
  intermediateCrossedOut?: number | null;
  resultDigit: number | null;
  aBlank: boolean;
  bBlank: boolean;
  resultBlank: boolean;
}

export interface AddStep {
  stepNumber: number;
  op: 'add';
  place: PlaceKey;
  placeLabel: string;
  digitA: number;
  digitB: number;
  carryIn: number;
  rawSum: number;
  resultDigit: number;
  carryOut: number;
  carryIntoPlace: PlaceKey | null;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  expectedInput: number;
}

export interface AddSolution {
  op: 'add';
  a: number;
  b: number;
  sum: number;
  hasThousands: boolean;
  columns: AddSubColumn[];
  steps: AddStep[];
  equationLabel: string;
}

export interface SubStep {
  stepNumber: number;
  op: 'sub';
  stepType: 'borrow' | 'subtract';
  place: PlaceKey;
  placeLabel: string;
  donorPlace: PlaceKey | null;
  donorPlaceLabel: string | null;
  crossZeroPlace: PlaceKey | null;
  digitA: number;
  digitB: number;
  effectiveTop: number;
  resultDigit: number | null;
  expectedInput: number;
  topSnapshotBefore: Partial<Record<PlaceKey, number>>;
  topSnapshotAfter: Partial<Record<PlaceKey, number>>;
  crossedIntermediate?: Partial<Record<PlaceKey, number>>;
  changedPlaces: PlaceKey[];
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
}

export interface SubSolution {
  op: 'sub';
  a: number;
  b: number;
  difference: number;
  hasThousands: boolean;
  columns: AddSubColumn[];
  steps: SubStep[];
  hasBorrowAcrossZero: boolean;
  equationLabel: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'midpoint-down'
    | 'wrong-direction'
    | 'wrong-place'
    | 'forgot-carry'
    | 'concat-sum'
    | 'upside-down-sub'
    | 'across-zero-10-trap'
    | 'forgot-reduce-donor'
    | 'wrong-operation'
    | 'wrong';
  message: string;
}

export type G3Unit3SprintProblem =
  | {
      kind: 'round';
      id: string;
      key: string;
      tab: 'rounding';
      value: number;
      nearest: RoundTarget;
      prompt: string;
      answer: string;
      roundingResult: RoundingResult;
      explanation: string;
    }
  | {
      kind: 'add';
      id: string;
      key: string;
      tab: 'addition';
      a: number;
      b: number;
      prompt: string;
      answer: string;
      solution: AddSolution;
      explanation: string;
    }
  | {
      kind: 'sub';
      id: string;
      key: string;
      tab: 'subtraction';
      a: number;
      b: number;
      prompt: string;
      answer: string;
      solution: SubSolution;
      explanation: string;
    };

export function validateWholeInRange(
  raw: string | number,
  min: number,
  max: number,
  label = 'Number'
): { valid: boolean; value: number; error?: string } {
  const str = typeof raw === 'number' ? String(raw) : raw.trim().replace(/,/g, '');
  if (!str) {
    return { valid: false, value: 0, error: `Enter a whole number for ${label}.` };
  }
  if (!/^\d+$/.test(str)) {
    return { valid: false, value: 0, error: `${label} must use digits 0–9 only.` };
  }
  const n = Number.parseInt(str, 10);
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    return {
      valid: false,
      value: 0,
      error: `${label} must be a whole number from ${min} to ${max.toLocaleString('en-US')}.`,
    };
  }
  return { valid: true, value: n };
}

export function roundWithin1000(n: number, nearest: RoundTarget): RoundingResult {
  if (!Number.isInteger(n) || n < 1 || n > 999) {
    throw new Error('Number to round must be an integer from 1 to 999.');
  }
  const lower = Math.floor(n / nearest) * nearest;
  const upper = lower + nearest;
  const half = nearest === 10 ? 5 : 50;
  const midpoint = lower + half;
  const rem = n - lower;
  const deciderDigit = nearest === 10 ? n % 10 : Math.floor((n % 100) / 10);
  const direction: 'down' | 'up' = rem >= half ? 'up' : 'down';
  const isExactMidpoint = rem === half;
  const rounded = direction === 'up' ? upper : lower;
  const positionRatio = rem / nearest;

  const nearestLabel = nearest === 10 ? 'Tens' : 'Hundreds';
  const deciderPlaceLabel = nearest === 10 ? 'Ones' : 'Tens';

  let explanation = '';
  if (isExactMidpoint) {
    explanation = `${n} lands right on the midpoint ${midpoint} (decider digit is ${deciderDigit}), so round UP to ${rounded}.`;
  } else if (direction === 'up') {
    explanation = `Look at the ${deciderPlaceLabel} digit (${deciderDigit}). Since ${deciderDigit} ≥ 5, ${n} is past ${midpoint} — round UP to ${rounded}.`;
  } else {
    explanation = `Look at the ${deciderPlaceLabel} digit (${deciderDigit}). Since ${deciderDigit} < 5, ${n} stays closer to ${lower} — round DOWN to ${rounded}.`;
  }

  return {
    value: n,
    nearest,
    nearestLabel,
    deciderPlaceLabel,
    deciderDigit,
    lower,
    midpoint,
    upper,
    direction,
    isExactMidpoint,
    positionRatio,
    rounded,
    explanation,
  };
}

export function buildRoundingDemoSteps(n: number, nearest: RoundTarget): RoundingDemoStep[] {
  const res = roundWithin1000(n, nearest);
  return [
    {
      stepNumber: 1,
      title: `Find Benchmark ${res.nearestLabel}`,
      narration: `Rounding ${res.value} to the nearest ${res.nearest}: ${res.value} sits between ${res.lower} and ${res.upper}.`,
      revealBounds: true,
      revealMidpoint: false,
      revealMarker: false,
      revealDecider: false,
      revealRounded: false,
    },
    {
      stepNumber: 2,
      title: `Mark the Midpoint (${res.midpoint})`,
      narration: `Halfway between ${res.lower} and ${res.upper} is ${res.midpoint}.`,
      revealBounds: true,
      revealMidpoint: true,
      revealMarker: false,
      revealDecider: false,
      revealRounded: false,
    },
    {
      stepNumber: 3,
      title: `Plot ${res.value} & Check ${res.deciderPlaceLabel}`,
      narration: `Look one place to the right: the ${res.deciderPlaceLabel} digit is ${res.deciderDigit}.`,
      revealBounds: true,
      revealMidpoint: true,
      revealMarker: true,
      revealDecider: true,
      revealRounded: false,
    },
    {
      stepNumber: 4,
      title: `Round ${res.direction === 'up' ? 'UP' : 'DOWN'} to ${res.rounded}`,
      narration: res.explanation,
      revealBounds: true,
      revealMidpoint: true,
      revealMarker: true,
      revealDecider: true,
      revealRounded: true,
    },
  ];
}

export function getRoundingFeedback(result: RoundingResult, guessRaw: string): DiagnosticFeedback {
  const parsed = validateWholeInRange(guessRaw, 0, 1000, 'rounded answer');
  if (!parsed.valid) {
    return { ok: false, kind: 'invalid', message: parsed.error ?? 'Enter a whole number.' };
  }
  const guess = parsed.value;
  if (guess === result.rounded) {
    return { ok: true, kind: 'correct', message: result.explanation };
  }

  // Wrong place rounding trap (e.g. rounded to 10 when asked for 100, or vice versa)
  const otherPlace: RoundTarget = result.nearest === 10 ? 100 : 10;
  const otherRes = roundWithin1000(result.value, otherPlace);
  if (guess === otherRes.rounded && otherRes.rounded !== result.rounded) {
    return {
      ok: false,
      kind: 'wrong-place',
      message: `Careful! ${guess} is ${result.value} rounded to the nearest ${otherPlace}. This problem asks for the nearest ${result.nearest} (${result.lower} or ${result.upper})!`,
    };
  }

  if (result.isExactMidpoint && guess === result.lower) {
    return {
      ok: false,
      kind: 'midpoint-down',
      message: `Watch the midpoint rule! ${result.value} is right in the middle (${result.midpoint}) with decider digit ${result.deciderDigit}. When the decider is 5 or more, round UP to ${result.upper}!`,
    };
  }

  const opposite = result.direction === 'up' ? result.lower : result.upper;
  if (guess === opposite) {
    return {
      ok: false,
      kind: 'wrong-direction',
      message:
        result.direction === 'up'
          ? `Close! You rounded down to ${result.lower}, but the ${result.deciderPlaceLabel} digit is ${result.deciderDigit} (5 or more), so round UP to ${result.upper}.`
          : `Close! You rounded up to ${result.upper}, but the ${result.deciderPlaceLabel} digit is ${result.deciderDigit} (less than 5), so round DOWN to ${result.lower}.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `${result.value} sits between ${result.lower} and ${result.upper} (midpoint ${result.midpoint}). Check which benchmark is closer!`,
  };
}

export function validateAddWithin1000(a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || a < 10 || a > 999) {
    return { valid: false, error: 'First addend must be a whole number from 10 to 999.' };
  }
  if (!Number.isInteger(b) || b < 10 || b > 999) {
    return { valid: false, error: 'Second addend must be a whole number from 10 to 999.' };
  }
  if (a + b > 1000) {
    return {
      valid: false,
      error: `${a} + ${b} = ${a + b}, which is over 1,000! Grade 3 addition stays within 1,000.`,
    };
  }
  return { valid: true };
}

export function solveAddWithin1000(a: number, b: number): AddSolution {
  const check = validateAddWithin1000(a, b);
  if (!check.valid) {
    throw new Error(check.error);
  }
  const sum = a + b;
  const hasThousands = sum === 1000;

  const dA = {
    th: Math.floor(a / 1000),
    h: Math.floor((a % 1000) / 100),
    t: Math.floor((a % 100) / 10),
    o: a % 10,
  };
  const dB = {
    th: Math.floor(b / 1000),
    h: Math.floor((b % 1000) / 100),
    t: Math.floor((b % 100) / 10),
    o: b % 10,
  };

  const placesOrder: PlaceKey[] = ['o', 't', 'h'];
  const carryInMap: Record<PlaceKey, number> = { th: 0, h: 0, t: 0, o: 0 };
  const resultMap: Record<PlaceKey, number> = { th: 0, h: 0, t: 0, o: 0 };
  const steps: AddStep[] = [];

  let carry = 0;
  for (let i = 0; i < placesOrder.length; i++) {
    const place = placesOrder[i];
    const nextPlace: PlaceKey | null = i === 0 ? 't' : i === 1 ? 'h' : hasThousands ? 'th' : null;
    const da = dA[place];
    const db = dB[place];
    // Skip leading-zero hundreds step if both numbers are < 100 and no carry into hundreds
    if (place === 'h' && a < 100 && b < 100 && carry === 0) {
      resultMap.h = 0;
      continue;
    }

    carryInMap[place] = carry;
    const rawSum = da + db + carry;
    const resultDigit = rawSum % 10;
    const carryOut = Math.floor(rawSum / 10);
    resultMap[place] = resultDigit;

    const meta = PLACE_META[place];
    const nextMeta = nextPlace ? PLACE_META[nextPlace] : null;
    const carryPhrase = carry > 0 ? ` + ${carry} carried` : '';
    const regroupPhrase =
      carryOut > 0 && nextMeta
        ? ` Write ${resultDigit} in ${meta.label} and carry +${carryOut} to ${nextMeta.label}!`
        : ` Write ${resultDigit} in ${meta.label}.`;

    steps.push({
      stepNumber: steps.length + 1,
      op: 'add',
      place,
      placeLabel: meta.label,
      digitA: da,
      digitB: db,
      carryIn: carry,
      rawSum,
      resultDigit,
      carryOut,
      carryIntoPlace: carryOut > 0 ? nextPlace : null,
      title: `Add ${meta.label}`,
      narration: `${meta.label}: ${da} + ${db}${carryPhrase} = ${rawSum}.${regroupPhrase}`,
      promptTitle: `Add the ${meta.label} column: ${da} + ${db}${carryPhrase}. What digit goes in the ${meta.label} answer box?`,
      promptTip:
        carryOut > 0 && nextMeta
          ? `Remember: ${rawSum} is 10 or more! Keep the ${resultDigit} in ${meta.label} and carry +1 to ${nextMeta.label}.`
          : `Add ${da} + ${db}${carryPhrase} and enter the single digit.`,
      expectedInput: resultDigit,
    });

    carry = carryOut;
  }

  if (hasThousands) {
    carryInMap.th = carry;
    resultMap.th = carry;
    steps.push({
      stepNumber: steps.length + 1,
      op: 'add',
      place: 'th',
      placeLabel: 'Thousands',
      digitA: 0,
      digitB: 0,
      carryIn: carry,
      rawSum: carry,
      resultDigit: carry,
      carryOut: 0,
      carryIntoPlace: null,
      title: 'Bring Down Carried Thousand',
      narration: `Thousands: bring down the carried +1 ten-hundreds into the Thousands place to make 1,000!`,
      promptTitle: `What digit goes in the Thousands box from the carried +1?`,
      promptTip: `10 hundreds regroup into 1 thousand (1,000).`,
      expectedInput: 1,
    });
  }

  const displayOrder: PlaceKey[] = hasThousands ? ['th', 'h', 't', 'o'] : ['h', 't', 'o'];
  const columns: AddSubColumn[] = displayOrder.map((place) => {
    const meta = PLACE_META[place];
    const minVal = meta.unitValue;
    const aBlank = a < minVal;
    const bBlank = b < minVal;
    const resultBlank = sum < minVal;
    return {
      place,
      shortLabel: meta.shortLabel,
      label: meta.label,
      digitA: aBlank ? null : dA[place],
      digitB: bBlank ? null : dB[place],
      carryIn: carryInMap[place],
      finalTopDigit: aBlank ? null : dA[place],
      resultDigit: resultBlank ? null : resultMap[place],
      aBlank,
      bBlank,
      resultBlank,
    };
  });

  return {
    op: 'add',
    a,
    b,
    sum,
    hasThousands,
    columns,
    steps,
    equationLabel: `${a.toLocaleString('en-US')} + ${b.toLocaleString('en-US')} = ${sum.toLocaleString('en-US')}`,
  };
}

export function validateSubtractWithin1000(a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || a < 11 || a > 1000) {
    return { valid: false, error: 'Top number (minuend) must be a whole number from 11 to 1,000.' };
  }
  if (!Number.isInteger(b) || b < 10 || b > 999) {
    return { valid: false, error: 'Bottom number (subtrahend) must be a whole number from 10 to 999.' };
  }
  if (b >= a) {
    return {
      valid: false,
      error: `Top number (${a}) must be greater than bottom number (${b}) so we don't go below zero.`,
    };
  }
  return { valid: true };
}

export function solveSubtractWithin1000(a: number, b: number): SubSolution {
  const check = validateSubtractWithin1000(a, b);
  if (!check.valid) {
    throw new Error(check.error);
  }
  const difference = a - b;
  const hasThousands = a === 1000;

  const origA: Record<PlaceKey, number> = {
    th: Math.floor(a / 1000),
    h: Math.floor((a % 1000) / 100),
    t: Math.floor((a % 100) / 10),
    o: a % 10,
  };
  const dB: Record<PlaceKey, number> = {
    th: Math.floor(b / 1000),
    h: Math.floor((b % 1000) / 100),
    t: Math.floor((b % 100) / 10),
    o: b % 10,
  };

  const work: Record<PlaceKey, number> = { ...origA };
  const intermediateCrossed: Partial<Record<PlaceKey, number>> = {};
  const resultMap: Record<PlaceKey, number> = { th: 0, h: 0, t: 0, o: 0 };
  const steps: SubStep[] = [];
  let hasBorrowAcrossZero = false;

  const snapshot = (): Partial<Record<PlaceKey, number>> => {
    const out: Partial<Record<PlaceKey, number>> = {};
    const keys: PlaceKey[] = hasThousands ? ['th', 'h', 't', 'o'] : ['h', 't', 'o'];
    for (const k of keys) {
      if (work[k] !== origA[k]) {
        out[k] = work[k];
      }
    }
    return out;
  };

  const intermediateSnapshot = (): Partial<Record<PlaceKey, number>> | undefined => {
    const entries = Object.entries(intermediateCrossed) as Array<[PlaceKey, number]>;
    if (entries.length === 0) return undefined;
    return { ...intermediateCrossed };
  };

  const activePlaces: PlaceKey[] = hasThousands ? ['o', 't', 'h'] : a >= 100 ? ['o', 't', 'h'] : ['o', 't'];
  const allLeftOrder: PlaceKey[] = ['o', 't', 'h', 'th'];

  for (const place of activePlaces) {
    const meta = PLACE_META[place];
    const bottomDigit = dB[place];

    if (work[place] < bottomDigit) {
      const preBorrowNeed = work[place];
      // Find nearest non-zero donor to the left
      const startIdx = allLeftOrder.indexOf(place);
      let donorIdx = startIdx + 1;
      while (donorIdx < allLeftOrder.length && work[allLeftOrder[donorIdx]] === 0) {
        donorIdx++;
      }

      if (donorIdx > startIdx + 1) {
        hasBorrowAcrossZero = true;
      }

      // Cascade borrow step-by-step from donorIdx down to startIdx
      for (let idx = donorIdx; idx > startIdx; idx--) {
        const donorPlace = allLeftOrder[idx];
        const receiverPlace = allLeftOrder[idx - 1];
        const donorMeta = PLACE_META[donorPlace];
        const receiverMeta = PLACE_META[receiverPlace];
        const before = snapshot();
        const oldDonor = work[donorPlace];
        const oldReceiver = work[receiverPlace];

        if (origA[donorPlace] === 0 && oldDonor === 10) {
          intermediateCrossed[donorPlace] = 10;
        }

        work[donorPlace] = oldDonor - 1;
        work[receiverPlace] = oldReceiver + 10;
        const after = snapshot();
        const crossed = intermediateSnapshot();
        const isFinalReceive = receiverPlace === place;
        const crossZeroNote =
          oldReceiver === 0 && !isFinalReceive
            ? ` Notice ${receiverMeta.label} becomes 10 now, and next we borrow 1 from it so it becomes 9!`
            : '';

        steps.push({
          stepNumber: steps.length + 1,
          op: 'sub',
          stepType: 'borrow',
          place: receiverPlace,
          placeLabel: receiverMeta.label,
          donorPlace,
          donorPlaceLabel: donorMeta.label,
          crossZeroPlace: oldReceiver === 0 && !isFinalReceive ? receiverPlace : null,
          digitA: origA[receiverPlace],
          digitB: dB[receiverPlace],
          effectiveTop: work[receiverPlace],
          resultDigit: null,
          expectedInput: work[receiverPlace],
          topSnapshotBefore: before,
          topSnapshotAfter: after,
          ...(crossed ? { crossedIntermediate: crossed } : {}),
          changedPlaces: [donorPlace, receiverPlace],
          title:
            oldReceiver === 0 && idx === donorIdx
              ? `Borrow Across Zero (${donorMeta.shortLabel} → ${receiverMeta.shortLabel})`
              : `Regroup ${donorMeta.shortLabel} → ${receiverMeta.shortLabel}`,
          narration: `${meta.label} needs more (${preBorrowNeed} < ${bottomDigit}). Regroup 1 from ${donorMeta.label} (${oldDonor} → ${work[donorPlace]}) to add 10 to ${receiverMeta.label} (${oldReceiver} → ${work[receiverPlace]}).${crossZeroNote}`,
          promptTitle: `Regroup 1 ${donorMeta.label.slice(0, -1)} into ${receiverMeta.label}: ${oldReceiver} + 10 = ?`,
          promptTip: `${donorMeta.label} drops from ${oldDonor} to ${work[donorPlace]}, and ${receiverMeta.label} gains 10!`,
        });
      }
    }

    const topNow = work[place];
    const diffDigit = topNow - bottomDigit;
    resultMap[place] = diffDigit;
    const snap = snapshot();
    const crossed = intermediateSnapshot();

    steps.push({
      stepNumber: steps.length + 1,
      op: 'sub',
      stepType: 'subtract',
      place,
      placeLabel: meta.label,
      donorPlace: null,
      donorPlaceLabel: null,
      crossZeroPlace: null,
      digitA: origA[place],
      digitB: bottomDigit,
      effectiveTop: topNow,
      resultDigit: diffDigit,
      expectedInput: diffDigit,
      topSnapshotBefore: snap,
      topSnapshotAfter: snap,
      ...(crossed ? { crossedIntermediate: crossed } : {}),
      changedPlaces: [],
      title: `Subtract ${meta.label}`,
      narration: `${meta.label}: ${topNow} − ${bottomDigit} = ${diffDigit}. Write ${diffDigit} in the ${meta.label} answer box.`,
      promptTitle: `Subtract the ${meta.label} column: ${topNow} − ${bottomDigit} = ?`,
      promptTip: `Use the top digit (${topNow}) minus the bottom digit (${bottomDigit}).`,
    });
  }

  const displayOrder: PlaceKey[] = hasThousands ? ['th', 'h', 't', 'o'] : ['h', 't', 'o'];
  const columns: AddSubColumn[] = displayOrder.map((place) => {
    const meta = PLACE_META[place];
    const minVal = meta.unitValue;
    const aBlank = a < minVal;
    const bBlank = b < minVal;
    const resultBlank = difference < minVal && !(difference === 0 && place === 'o');
    return {
      place,
      shortLabel: meta.shortLabel,
      label: meta.label,
      digitA: aBlank ? null : origA[place],
      digitB: bBlank ? null : dB[place],
      carryIn: 0,
      finalTopDigit: aBlank ? null : work[place],
      intermediateCrossedOut: aBlank ? null : (intermediateCrossed[place] ?? null),
      resultDigit: resultBlank ? null : resultMap[place],
      aBlank,
      bBlank,
      resultBlank,
    };
  });

  return {
    op: 'sub',
    a,
    b,
    difference,
    hasThousands,
    columns,
    steps,
    hasBorrowAcrossZero,
    equationLabel: `${a.toLocaleString('en-US')} − ${b.toLocaleString('en-US')} = ${difference.toLocaleString('en-US')}`,
  };
}

export function getAddStepFeedback(step: AddStep, guessRaw: string): DiagnosticFeedback {
  const parsed = validateWholeInRange(guessRaw, 0, 99, 'column digit');
  if (!parsed.valid) {
    return { ok: false, kind: 'invalid', message: parsed.error ?? 'Enter a digit 0–9.' };
  }
  const guess = parsed.value;
  if (guess === step.expectedInput) {
    return { ok: true, kind: 'correct', message: step.narration };
  }
  if (step.carryIn > 0 && guess === (step.digitA + step.digitB) % 10) {
    return {
      ok: false,
      kind: 'forgot-carry',
      message: `Don't forget the carried +${step.carryIn}! Add ${step.digitA} + ${step.digitB} + ${step.carryIn} = ${step.rawSum}, so write ${step.resultDigit}.`,
    };
  }
  if (guess === step.rawSum && step.rawSum >= 10) {
    return {
      ok: false,
      kind: 'concat-sum',
      message: `Only 1 digit fits in the ${step.placeLabel} box! Since ${step.rawSum} ≥ 10, write ${step.resultDigit} here and carry +1 to the next column.`,
    };
  }
  if (guess === Math.abs(step.digitA - step.digitB) && step.digitA + step.digitB !== Math.abs(step.digitA - step.digitB)) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `Careful — this is addition (+), not subtraction! Add ${step.digitA} + ${step.digitB}${step.carryIn > 0 ? ` + ${step.carryIn}` : ''}.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite — add the ${step.placeLabel} column (${step.digitA} + ${step.digitB}${step.carryIn > 0 ? ` + ${step.carryIn} carried` : ''}) and enter the ones digit of that sum.`,
  };
}

export function getSubStepFeedback(step: SubStep, guessRaw: string): DiagnosticFeedback {
  const parsed = validateWholeInRange(guessRaw, 0, 19, 'step number');
  if (!parsed.valid) {
    return { ok: false, kind: 'invalid', message: parsed.error ?? 'Enter a whole number.' };
  }
  const guess = parsed.value;
  if (guess === step.expectedInput) {
    return { ok: true, kind: 'correct', message: step.narration };
  }

  if (step.stepType === 'borrow') {
    if (guess === 10 && step.effectiveTop > 10) {
      return {
        ok: false,
        kind: 'wrong',
        message: `Remember the ${step.digitA} already in ${step.placeLabel}! ${step.digitA} + 10 = ${step.effectiveTop}.`,
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: `Regrouping adds 10 to ${step.placeLabel}. Look at the new top number in ${step.placeLabel}: what is the previous digit + 10?`,
    };
  }

  // Subtract step diagnostics
  if (step.digitA < step.digitB && guess === step.digitB - step.digitA) {
    return {
      ok: false,
      kind: 'upside-down-sub',
      message: `Watch out for upside-down subtraction! You can't flip ${step.digitA} − ${step.digitB} into ${step.digitB} − ${step.digitA}. Subtract the regrouped top digit (${step.effectiveTop}) minus ${step.digitB}.`,
    };
  }

  // Across-zero 10-instead-of-9 trap: e.g. 500 - 264 -> tens has effectiveTop=9, student uses 10 -> 10 - 6 = 4
  if (step.digitA === 0 && step.effectiveTop === 9 && guess === 10 - step.digitB) {
    return {
      ok: false,
      kind: 'across-zero-10-trap',
      message: `Across-zero check! That 0 became 10 first, THEN lent 1 to the column on the right — leaving 9 (not 10)! Compute 9 − ${step.digitB} = ${step.expectedInput}.`,
    };
  }

  // Forgot to reduce donor column by 1
  if (step.effectiveTop === step.digitA - 1 && guess === step.digitA - step.digitB) {
    return {
      ok: false,
      kind: 'forgot-reduce-donor',
      message: `Remember we borrowed 1 from ${step.placeLabel}! ${step.digitA} dropped to ${step.effectiveTop}, so subtract ${step.effectiveTop} − ${step.digitB}.`,
    };
  }

  if (guess === step.effectiveTop + step.digitB) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `Careful — this is subtraction (−), not addition! Subtract ${step.effectiveTop} − ${step.digitB}.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Subtract the top digit (${step.effectiveTop}) minus the bottom digit (${step.digitB}).`,
  };
}

export function getAddSprintFeedback(sol: AddSolution, guessRaw: string): DiagnosticFeedback {
  const parsed = validateWholeInRange(guessRaw, 0, 2000, 'sum');
  if (!parsed.valid) {
    return { ok: false, kind: 'invalid', message: parsed.error ?? 'Enter a whole number.' };
  }
  const guess = parsed.value;
  if (guess === sol.sum) {
    return { ok: true, kind: 'correct', message: `Spot on! ${sol.equationLabel}.` };
  }
  if (guess === Math.abs(sol.a - sol.b)) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `Careful — you subtracted instead of adding! Find ${sol.a} + ${sol.b}.`,
    };
  }
  const oCarry = Math.floor(((sol.a % 10) + (sol.b % 10)) / 10);
  const tCarry = Math.floor((Math.floor((sol.a % 100) / 10) + Math.floor((sol.b % 100) / 10) + oCarry) / 10);
  if (oCarry > 0 && guess === sol.sum - 10) {
    return {
      ok: false,
      kind: 'forgot-carry',
      message: `Close! Check the Ones column — it regrouped +1 ten into the Tens place!`,
    };
  }
  if (tCarry > 0 && guess === sol.sum - 100) {
    return {
      ok: false,
      kind: 'forgot-carry',
      message: `Close! Check the Tens column — it regrouped +1 hundred into the Hundreds place!`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Check each column from Ones → Tens → Hundreds and watch for +1 carries!`,
  };
}

export function getSubSprintFeedback(sol: SubSolution, guessRaw: string): DiagnosticFeedback {
  const parsed = validateWholeInRange(guessRaw, 0, 2000, 'difference');
  if (!parsed.valid) {
    return { ok: false, kind: 'invalid', message: parsed.error ?? 'Enter a whole number.' };
  }
  const guess = parsed.value;
  if (guess === sol.difference) {
    return { ok: true, kind: 'correct', message: `Exact! ${sol.equationLabel}.` };
  }
  if (guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `Careful — you added instead of subtracting! Find ${sol.a} − ${sol.b}.`,
    };
  }

  // Check upside-down subtraction column-by-column
  const uH = Math.abs(Math.floor(sol.a / 100) - Math.floor(sol.b / 100));
  const uT = Math.abs(Math.floor((sol.a % 100) / 10) - Math.floor((sol.b % 100) / 10));
  const uO = Math.abs((sol.a % 10) - (sol.b % 10));
  const upsideDown = uH * 100 + uT * 10 + uO;
  if (sol.a < 1000 && guess === upsideDown && upsideDown !== sol.difference) {
    return {
      ok: false,
      kind: 'upside-down-sub',
      message: `Watch out for upside-down subtraction! When a top digit is smaller than the bottom digit, regroup 1 from the next column left instead of flipping them.`,
    };
  }

  // Across-zero 10 instead of 9 trap
  if (sol.hasBorrowAcrossZero && guess === sol.difference + 10) {
    return {
      ok: false,
      kind: 'across-zero-10-trap',
      message: `Across-zero check! When you borrow across a 0 in Tens, that 0 becomes 10 and then lends 1 to Ones — leaving 9 tens (not 10)!`,
    };
  }

  if (guess === sol.difference + 100 || guess === sol.difference + 10) {
    return {
      ok: false,
      kind: 'forgot-reduce-donor',
      message: `Remember to lower the column you borrowed from by 1!`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Line up H | T | O from right to left and regroup whenever the top digit is smaller.`,
  };
}

// ---------- Curated Presets & Sprint Problem Generator ----------

export const ROUNDING_PRESETS: Array<{ value: number; nearest: RoundTarget; tag: string }> = [
  { value: 467, nearest: 10, tag: 'Near 10' },
  { value: 467, nearest: 100, tag: 'Near 100' },
  { value: 350, nearest: 100, tag: 'Midpoint' },
  { value: 745, nearest: 10, tag: 'Midpoint 5' },
  { value: 982, nearest: 100, tag: 'Near 1,000' },
];

export const ADD_PRESETS: Array<{ a: number; b: number; tag: string }> = [
  { a: 348, b: 276, tag: 'Double carry' },
  { a: 425, b: 193, tag: 'Carry to H' },
  { a: 608, b: 295, tag: 'With zero' },
  { a: 455, b: 545, tag: 'Make 1,000' },
  { a: 989, b: 11, tag: '10 → 1,000' },
];

export const SUB_PRESETS: Array<{ a: number; b: number; tag: string }> = [
  { a: 500, b: 264, tag: 'Across 0s' },
  { a: 703, b: 348, tag: 'Across 0' },
  { a: 1000, b: 437, tag: 'From 1,000' },
  { a: 642, b: 287, tag: '2 borrows' },
  { a: 814, b: 352, tag: 'Borrow to T' },
];

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx < 0 ? 0 : idx];
}

const SPRINT_ROUND_POOL: Array<{ value: number; nearest: RoundTarget }> = [
  { value: 467, nearest: 10 },
  { value: 467, nearest: 100 },
  { value: 350, nearest: 100 },
  { value: 745, nearest: 10 },
  { value: 284, nearest: 10 },
  { value: 639, nearest: 100 },
  { value: 964, nearest: 100 },
  { value: 125, nearest: 10 },
  { value: 850, nearest: 100 },
  { value: 518, nearest: 10 },
];

const SPRINT_ADD_POOL: Array<[number, number]> = [
  [348, 276],
  [425, 193],
  [608, 295],
  [455, 545],
  [279, 468],
  [534, 287],
  [186, 654],
  [749, 251],
  [395, 418],
];

const SPRINT_SUB_POOL: Array<[number, number]> = [
  [500, 264],
  [703, 348],
  [1000, 437],
  [642, 287],
  [800, 356],
  [904, 478],
  [1000, 625],
  [721, 389],
  [605, 249],
];

export function generateG3Unit3SprintProblem(
  filter?: G3Unit3Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G3Unit3SprintProblem {
  const chosenTab: G3Unit3Tab = filter ?? pick(['rounding', 'addition', 'subtraction'] as const, rng);
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);
  const matchesPrev = (candidateKey: string) =>
    prevKey !== undefined && (prevKey === candidateKey || prevKey.startsWith(`${candidateKey}-`));

  if (chosenTab === 'rounding') {
    const filtered = SPRINT_ROUND_POOL.filter(
      (item) => !matchesPrev(`rnd-${item.value}-${item.nearest}`)
    );
    const pool = filtered.length > 0 ? filtered : SPRINT_ROUND_POOL;
    const item = pick(pool, rng);
    const key = `rnd-${item.value}-${item.nearest}`;
    const res = roundWithin1000(item.value, item.nearest);
    return {
      kind: 'round',
      id: `${key}-${idSuffix}`,
      key,
      tab: 'rounding',
      value: item.value,
      nearest: item.nearest,
      prompt: `Round ${item.value} to the nearest ${item.nearest}.`,
      answer: String(res.rounded),
      roundingResult: res,
      explanation: res.explanation,
    };
  }

  if (chosenTab === 'addition') {
    const filtered = SPRINT_ADD_POOL.filter(([a, b]) => !matchesPrev(`add-${a}-${b}`));
    const pool = filtered.length > 0 ? filtered : SPRINT_ADD_POOL;
    const [a, b] = pick(pool, rng);
    const key = `add-${a}-${b}`;
    const sol = solveAddWithin1000(a, b);
    return {
      kind: 'add',
      id: `${key}-${idSuffix}`,
      key,
      tab: 'addition',
      a,
      b,
      prompt: `Find the sum: ${a} + ${b}`,
      answer: String(sol.sum),
      solution: sol,
      explanation: sol.equationLabel,
    };
  }

  const filtered = SPRINT_SUB_POOL.filter(([a, b]) => !matchesPrev(`sub-${a}-${b}`));
  const pool = filtered.length > 0 ? filtered : SPRINT_SUB_POOL;
  const [a, b] = pick(pool, rng);
  const key = `sub-${a}-${b}`;
  const sol = solveSubtractWithin1000(a, b);
  return {
    kind: 'sub',
    id: `${key}-${idSuffix}`,
    key,
    tab: 'subtraction',
    a,
    b,
    prompt: `Find the difference: ${a} − ${b}`,
    answer: String(sol.difference),
    solution: sol,
    explanation: sol.equationLabel,
  };
}
