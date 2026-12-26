import { articlePhrase } from '../utils/grammar.ts';
import type { UsCoinKind } from '../components/manipulatives/CoinsAndClockSvg.tsx';
import type { Shape2DKind, Shape3DKind } from '../components/manipulatives/PictureBarRulerSvg.tsx';

export type G2Unit6Tab = 'time' | 'money' | 'shapes-shares';
export type BillKind = 1 | 5 | 10 | 20;
export type Meridiem = 'a.m.' | 'p.m.';

export interface DiagnosticFeedback {
  ok: boolean;
  kind: string;
  message: string;
}

export interface Time5MinPreset {
  id: string;
  label: string;
  hour: number;
  minute: number;
  meridiem: Meridiem;
  context: string;
}

export interface MoneyPreset {
  id: string;
  label: string;
  coins: readonly UsCoinKind[];
  bills: readonly BillKind[];
  itemLabel: string;
}

export interface G2ShapeSpec {
  id: 'triangle' | 'quadrilateral' | 'pentagon' | 'hexagon' | 'cube';
  name: string;
  sides: number;
  angles: number;
  is3D: boolean;
  faces?: number;
  description: string;
}

export interface EqualSharesPreset {
  id: string;
  label: string;
  shape: Shape2DKind;
  parts: 2 | 3 | 4;
  shadedParts: number;
  shareName: 'halves' | 'thirds' | 'fourths';
}

export interface Time5MinDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealHour: boolean;
  revealMinutes: boolean;
  revealDigital: boolean;
}

export interface MoneyDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealBills: boolean;
  revealCoins: boolean;
  revealTotal: boolean;
}

export interface ShapesSharesDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightFaces: boolean;
  revealFraction: boolean;
}

export type G2Unit6SprintProblem =
  | {
      kind: 'time';
      id: string;
      key: string;
      tab: 'time';
      hour: number;
      minute: number;
      meridiem: Meridiem;
      context: string;
      prompt: string;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'money';
      id: string;
      key: string;
      tab: 'money';
      coins: readonly UsCoinKind[];
      bills: readonly BillKind[];
      totalCents: number;
      prompt: string;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'shapes-shares';
      subKind: 'shape-sides' | 'equal-shares';
      id: string;
      key: string;
      tab: 'shapes-shares';
      shape2D?: Shape2DKind;
      shape3D?: Shape3DKind;
      shapeSpec?: G2ShapeSpec;
      parts?: 2 | 3 | 4;
      shadedParts?: number;
      shareName?: 'halves' | 'thirds' | 'fourths';
      prompt: string;
      answer: string;
      explanation: string;
    };

export const COIN_VALUE_CENTS: Record<UsCoinKind, number> = {
  penny: 1,
  nickel: 5,
  dime: 10,
  quarter: 25,
};

export const TIME_5MIN_PRESETS: readonly Time5MinPreset[] = [
  { id: 't-815', label: '8:15 a.m.', hour: 8, minute: 15, meridiem: 'a.m.', context: 'Morning Math' },
  { id: 't-1035', label: '10:35 a.m.', hour: 10, minute: 35, meridiem: 'a.m.', context: 'Library Visit' },
  { id: 't-1245', label: '12:45 p.m.', hour: 12, minute: 45, meridiem: 'p.m.', context: 'Afternoon Recess' },
  { id: 't-350', label: '3:50 p.m.', hour: 3, minute: 50, meridiem: 'p.m.', context: 'Soccer Practice' },
  { id: 't-705', label: '7:05 p.m.', hour: 7, minute: 5, meridiem: 'p.m.', context: 'Family Reading' },
];

export const MONEY_PRESETS: readonly MoneyPreset[] = [
  {
    id: 'm-67',
    label: '67¢',
    coins: ['quarter', 'quarter', 'dime', 'nickel', 'penny', 'penny'],
    bills: [],
    itemLabel: 'eraser',
  },
  {
    id: 'm-135',
    label: '$1.35',
    coins: ['quarter', 'dime'],
    bills: [1],
    itemLabel: 'notebook',
  },
  {
    id: 'm-92',
    label: '92¢',
    coins: ['quarter', 'quarter', 'quarter', 'dime', 'nickel', 'penny', 'penny'],
    bills: [],
    itemLabel: 'marker pack',
  },
  {
    id: 'm-340',
    label: '$3.40',
    coins: ['quarter', 'dime', 'nickel'],
    bills: [1, 1, 1],
    itemLabel: 'sketchbook',
  },
];

export const G2_SHAPES: readonly G2ShapeSpec[] = [
  {
    id: 'triangle',
    name: 'Triangle',
    sides: 3,
    angles: 3,
    is3D: false,
    description: 'Closed flat shape with 3 straight sides and 3 angles.',
  },
  {
    id: 'quadrilateral',
    name: 'Quadrilateral',
    sides: 4,
    angles: 4,
    is3D: false,
    description: 'Closed flat shape with 4 straight sides and 4 angles (like squares and rectangles).',
  },
  {
    id: 'pentagon',
    name: 'Pentagon',
    sides: 5,
    angles: 5,
    is3D: false,
    description: 'Closed flat shape with 5 straight sides and 5 angles.',
  },
  {
    id: 'hexagon',
    name: 'Hexagon',
    sides: 6,
    angles: 6,
    is3D: false,
    description: 'Closed flat shape with 6 straight sides and 6 angles.',
  },
  {
    id: 'cube',
    name: 'Cube',
    sides: 12,
    angles: 24,
    is3D: true,
    faces: 6,
    description: 'Solid 3D shape with 6 equal square faces.',
  },
];

export const EQUAL_SHARES_PRESETS: readonly EqualSharesPreset[] = [
  { id: 'es-halves', label: 'Halves (2 shares)', shape: 'circle', parts: 2, shadedParts: 1, shareName: 'halves' },
  { id: 'es-thirds', label: 'Thirds (3 shares)', shape: 'rectangle', parts: 3, shadedParts: 2, shareName: 'thirds' },
  { id: 'es-fourths', label: 'Fourths (4 shares)', shape: 'square', parts: 4, shadedParts: 3, shareName: 'fourths' },
];

export function formatCoinLabel(coin: UsCoinKind, count: number): string {
  if (coin === 'penny') return count === 1 ? '1 penny' : `${count} pennies`;
  if (coin === 'nickel') return count === 1 ? '1 nickel' : `${count} nickels`;
  if (coin === 'dime') return count === 1 ? '1 dime' : `${count} dimes`;
  return count === 1 ? '1 quarter' : `${count} quarters`;
}

export function formatTime5Min(hour: number, minute: number): string {
  const safeH = ((((Math.round(hour) - 1) % 12) + 12) % 12) + 1;
  const safeM = Math.max(0, Math.min(59, Math.round(minute)));
  return `${safeH}:${String(safeM).padStart(2, '0')}`;
}

export function parseTime5MinInput(raw: string): { hour: number; minute: number } | null {
  const cleaned = raw.trim().toLowerCase().replace(/\s*(?:a\.?m\.?|p\.?m\.?)\s*$/i, '').trim();
  const match = /^(\d{1,2})\s*[:.]\s*(\d{2})$/.exec(cleaned);
  if (!match) return null;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export function computeMoneyTotalCents(
  coins: readonly UsCoinKind[],
  bills: readonly BillKind[] = []
): number {
  const coinCents = coins.reduce((sum, c) => sum + COIN_VALUE_CENTS[c], 0);
  const billCents = bills.reduce((sum, b) => sum + b * 100, 0);
  return coinCents + billCents;
}

export function formatCentsAsDollarsOrCents(totalCents: number): string {
  const safe = Math.max(0, Math.round(totalCents));
  if (safe < 100) return `${safe}¢`;
  const dollars = Math.floor(safe / 100);
  const cents = safe % 100;
  return `$${dollars}.${String(cents).padStart(2, '0')}`;
}

export function parseMoneyCentsInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!trimmed) return null;

  const hasDollar = trimmed.startsWith('$');
  const hasCent = trimmed.endsWith('¢') || /cents?$/i.test(trimmed);
  const stripped = trimmed
    .replace(/^\$/, '')
    .replace(/¢$/, '')
    .replace(/\s*cents?$/i, '')
    .trim();

  if (!stripped || /^-/.test(stripped)) return null;

  if (stripped.includes('.')) {
    const match = /^(\d+)\.(\d{1,2})$/.exec(stripped);
    if (!match) return null;
    const dollars = Number.parseInt(match[1], 10);
    const cents = Number.parseInt(match[2].padEnd(2, '0'), 10);
    return dollars * 100 + cents;
  }

  if (!/^\d+$/.test(stripped)) return null;
  const num = Number.parseInt(stripped, 10);
  if (!Number.isSafeInteger(num)) return null;
  if (hasDollar && !hasCent) {
    return num * 100;
  }
  return num;
}

export function buildTime5MinDemoSteps(hour: number, minute: number, meridiem: Meridiem): Time5MinDemoStep[] {
  const timeStr = formatTime5Min(hour, minute);
  const minuteMark = Math.floor(minute / 5);
  const skipCountList = Array.from({ length: minuteMark }, (_, i) => (i + 1) * 5).join(', ');
  const hourHint =
    minute >= 35
      ? `The short hour hand is between ${hour} and ${(hour % 12) + 1}, so the hour is still ${hour}.`
      : `The short hour hand points right at or just past ${hour}.`;

  return [
    {
      stepNumber: 1,
      title: `Read the Short Hour Hand (${hour})`,
      narration: hourHint,
      revealHour: true,
      revealMinutes: false,
      revealDigital: false,
    },
    {
      stepNumber: 2,
      title: `Skip-Count by 5s for Minutes`,
      narration:
        minute === 0
          ? 'The long minute hand points straight up at 12, which means :00 (o’clock).'
          : `Start at 12 and count by 5s to ${minuteMark === 0 ? 12 : minuteMark}: ${skipCountList} — that is ${minute} minutes.`,
      revealHour: true,
      revealMinutes: true,
      revealDigital: false,
    },
    {
      stepNumber: 3,
      title: `Write ${timeStr} ${meridiem}`,
      narration: `Put hour and minutes together: ${timeStr} ${meridiem} (${
        meridiem === 'a.m.' ? 'morning before noon' : 'afternoon or evening'
      }).`,
      revealHour: true,
      revealMinutes: true,
      revealDigital: true,
    },
  ];
}

export function buildMoneyDemoSteps(
  coins: readonly UsCoinKind[],
  bills: readonly BillKind[] = []
): MoneyDemoStep[] {
  const billCents = bills.reduce((s, b) => s + b * 100, 0);
  const coinCents = computeMoneyTotalCents(coins, []);
  const total = billCents + coinCents;
  const formatted = formatCentsAsDollarsOrCents(total);

  return [
    {
      stepNumber: 1,
      title: 'Sort from Greatest to Least Value',
      narration:
        bills.length > 0
          ? `Start with ${bills.length === 1 ? '1 dollar bill' : `${bills.length} dollar bills`} (${formatCentsAsDollarsOrCents(
              billCents
            )}), then group quarters (25¢), dimes (10¢), nickels (5¢), and pennies (1¢).`
          : 'Group the coins from greatest value to least: quarters (25¢), dimes (10¢), nickels (5¢), and pennies (1¢).',
      revealBills: true,
      revealCoins: false,
      revealTotal: false,
    },
    {
      stepNumber: 2,
      title: 'Skip-Count the Coins',
      narration: `Count the coins by 25s, 10s, 5s, and 1s to get ${coinCents}¢ in coins.`,
      revealBills: true,
      revealCoins: true,
      revealTotal: false,
    },
    {
      stepNumber: 3,
      title: `Find the Total (${formatted})`,
      narration:
        bills.length > 0
          ? `Combine ${formatCentsAsDollarsOrCents(billCents)} in bills and ${coinCents}¢ in coins for ${formatted} (${total} cents).`
          : `The coins add up to ${formatted}.`,
      revealBills: true,
      revealCoins: true,
      revealTotal: true,
    },
  ];
}

export function buildShapesSharesDemoSteps(
  shape: Shape2DKind,
  parts: 2 | 3 | 4,
  shadedParts: number
): ShapesSharesDemoStep[] {
  const shareWord = parts === 2 ? 'halves' : parts === 3 ? 'thirds' : 'fourths';
  const singularShare = parts === 2 ? 'half' : parts === 3 ? 'third' : 'fourth';

  return [
    {
      stepNumber: 1,
      title: 'Check Equal-Sized Shares',
      narration: `Partition the ${shape} into ${parts} equal parts. Every piece must cover the same area.`,
      highlightFaces: true,
      revealFraction: false,
    },
    {
      stepNumber: 2,
      title: `Name the Equal Shares (${shareWord})`,
      narration: `${parts} equal parts of a whole are called ${shareWord}. One share is 1 ${singularShare}.`,
      highlightFaces: true,
      revealFraction: false,
    },
    {
      stepNumber: 3,
      title: `Count Shaded Shares (${shadedParts}/${parts})`,
      narration: `${shadedParts} of the ${parts} equal ${shareWord} ${
        shadedParts === 1 ? 'is' : 'are'
      } shaded (${shadedParts}/${parts}).`,
      highlightFaces: true,
      revealFraction: true,
    },
  ];
}

export function getTime5MinFeedback(guessRaw: string, hour: number, minute: number): DiagnosticFeedback {
  const parsed = parseTime5MinInput(guessRaw);
  if (!parsed) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Type the time using a colon, like 8:15 or 10:35.',
    };
  }

  const safeHour = ((((Math.round(hour) - 1) % 12) + 12) % 12) + 1;
  const safeMin = Math.max(0, Math.min(59, Math.round(minute)));

  if (parsed.hour === safeHour && parsed.minute === safeMin) {
    return {
      ok: true,
      kind: 'correct',
      message: `Correct! The clock shows ${formatTime5Min(safeHour, safeMin)}.`,
    };
  }

  const minuteMark = Math.floor(safeMin / 5) || 12;
  if (parsed.hour === safeHour && parsed.minute === minuteMark && safeMin >= 5) {
    return {
      ok: false,
      kind: 'minute-numeral-trap',
      message: 'Each big clock number counts 5 minutes! Skip-count by 5s from 12 instead of reading the numeral itself.',
    };
  }

  const nextHour = (safeHour % 12) + 1;
  if (parsed.hour === nextHour && parsed.minute === safeMin && safeMin >= 30) {
    return {
      ok: false,
      kind: 'hour-hand-between',
      message: 'When the minute hand is past :30, the short hour hand moves closer to the next number — it has not reached it yet!',
    };
  }

  if (parsed.hour === (Math.floor(safeMin / 5) || 12) && parsed.minute === safeHour * 5) {
    return {
      ok: false,
      kind: 'swapped-hands',
      message: 'Check which hand is which: the SHORT hand tells the hour, and the LONG hand counts the minutes by 5s.',
    };
  }

  if (parsed.hour !== safeHour) {
    return {
      ok: false,
      kind: 'wrong-hour',
      message: 'Look closely at the short amber hour hand first — check which hour number it just passed.',
    };
  }

  return {
    ok: false,
    kind: 'wrong-minutes',
    message: 'Count around the clock by 5s starting from 12 to find the long indigo minute hand.',
  };
}

export function getMoneyFeedback(
  guessRaw: string,
  coins: readonly UsCoinKind[],
  bills: readonly BillKind[] = []
): DiagnosticFeedback {
  const guessCents = parseMoneyCentsInput(guessRaw);
  if (guessCents === null) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter an amount in cents or dollars, like 67 or $1.35.',
    };
  }

  const totalCents = computeMoneyTotalCents(coins, bills);
  if (guessCents === totalCents) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great counting! Total value is ${formatCentsAsDollarsOrCents(totalCents)}.`,
    };
  }

  const totalItems = coins.length + bills.length;
  if (guessCents === totalItems && totalCents > totalItems) {
    return {
      ok: false,
      kind: 'counted-items-not-value',
      message: 'You counted how many coins or bills there are. Add their values (25¢, 10¢, 5¢, 1¢, and dollar bills)!',
    };
  }

  const coinsOnly = computeMoneyTotalCents(coins, []);
  if (bills.length > 0 && guessCents === coinsOnly) {
    return {
      ok: false,
      kind: 'forgot-bills',
      message: 'Remember to include the dollar bills ($1 = 100¢) along with the coins!',
    };
  }

  if (Math.abs(guessCents - totalCents) === 5 && (coins.includes('nickel') || coins.includes('dime'))) {
    return {
      ok: false,
      kind: 'nickel-dime-swap',
      message: 'Double-check nickels (5¢) and dimes (10¢) — a dime is worth 10¢ even though it is smaller in size!',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Sort from greatest value to least (dollars, quarters 25¢, dimes 10¢, nickels 5¢, pennies 1¢) and skip-count again.',
  };
}

export function getEqualSharesFeedback(
  guessRaw: string,
  expected: string,
  parts: 2 | 3 | 4
): DiagnosticFeedback {
  const normGuess = guessRaw.trim().toLowerCase();
  const normExp = expected.trim().toLowerCase();

  if (!normGuess) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Choose or type the name for the equal shares (halves, thirds, or fourths).',
    };
  }

  const synonyms: Record<2 | 3 | 4, readonly string[]> = {
    2: ['2', 'half', 'halves', '1/2', 'two halves'],
    3: ['3', 'third', 'thirds', '1/3', 'three thirds'],
    4: ['4', 'fourth', 'fourths', 'quarter', 'quarters', '1/4', 'four fourths'],
  };

  if (normGuess === normExp || synonyms[parts].includes(normGuess)) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! ${parts} equal parts of a whole are called ${
        parts === 2 ? 'halves' : parts === 3 ? 'thirds' : 'fourths'
      }.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong-share-name',
    message: 'Count how many equal-sized shares make the whole shape: 2 makes halves, 3 makes thirds, 4 makes fourths.',
  };
}

export function getG2Unit6SprintKey(p: G2Unit6SprintProblem): string {
  return p.key;
}

function randIntRng(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0];
}

const MONEY_COMBINATIONS: ReadonlyArray<{ coins: readonly UsCoinKind[]; bills: readonly BillKind[] }> = [
  { coins: ['quarter', 'dime', 'nickel'], bills: [] },
  { coins: ['quarter', 'quarter', 'dime', 'penny', 'penny'], bills: [] },
  { coins: ['quarter', 'quarter', 'quarter', 'nickel'], bills: [] },
  { coins: ['dime', 'dime', 'dime', 'nickel', 'penny', 'penny', 'penny'], bills: [] },
  { coins: ['quarter', 'dime', 'dime', 'nickel', 'penny'], bills: [] },
  { coins: ['quarter', 'quarter', 'nickel', 'nickel', 'penny'], bills: [1] },
  { coins: ['quarter', 'dime', 'nickel', 'penny', 'penny'], bills: [1] },
  { coins: ['quarter', 'quarter', 'dime'], bills: [1, 1] },
  { coins: ['dime', 'dime', 'nickel', 'penny'], bills: [1, 1] },
  { coins: ['quarter', 'dime', 'dime', 'penny', 'penny', 'penny'], bills: [1, 1, 1] },
];

export function generateG2Unit6SprintProblem(
  filter: 'all' | G2Unit6Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit6SprintProblem {
  const tabs: readonly G2Unit6Tab[] = ['time', 'money', 'shapes-shares'];

  for (let attempt = 0; attempt < 25; attempt++) {
    const chosenTab = filter === 'all' ? pickFrom(tabs, rng) : filter;

    if (chosenTab === 'time') {
      const hour = randIntRng(rng, 1, 12);
      const minute = randIntRng(rng, 0, 11) * 5;
      const meridiem: Meridiem = rng() < 0.5 ? 'a.m.' : 'p.m.';
      const timeStr = formatTime5Min(hour, minute);
      const key = `time-${timeStr}-${meridiem}`;
      if (key === prevKey && attempt < 24) continue;
      const context = meridiem === 'a.m.' ? 'Morning Class' : 'Afternoon Club';
      return {
        kind: 'time',
        id: key,
        key,
        tab: 'time',
        hour,
        minute,
        meridiem,
        context,
        prompt: `What time does the clock show (${context})? Write it like H:MM.`,
        answer: timeStr,
        explanation: `The short hour hand points to ${hour} and the long minute hand counts to ${minute} minutes: ${timeStr} ${meridiem}.`,
      };
    }

    if (chosenTab === 'money') {
      const combo = pickFrom(MONEY_COMBINATIONS, rng);
      const totalCents = computeMoneyTotalCents(combo.coins, combo.bills);
      const formatted = formatCentsAsDollarsOrCents(totalCents);
      const key = `money-${totalCents}-${combo.coins.length}-${combo.bills.length}`;
      if (key === prevKey && attempt < 24) continue;
      return {
        kind: 'money',
        id: key,
        key,
        tab: 'money',
        coins: combo.coins,
        bills: combo.bills,
        totalCents,
        prompt: 'Count all the bills and coins. What is the total money amount?',
        answer: formatted,
        explanation: `Combining the ${combo.bills.length > 0 ? 'bills and ' : ''}coins gives ${formatted} (${totalCents}¢).`,
      };
    }

    // shapes-shares
    const isShapeSides = rng() < 0.5;
    if (isShapeSides) {
      const shapeSpec = pickFrom(G2_SHAPES.filter((s) => !s.is3D), rng);
      const key = `shape-${shapeSpec.id}`;
      if (key === prevKey && attempt < 24) continue;
      return {
        kind: 'shapes-shares',
        subKind: 'shape-sides',
        id: key,
        key,
        tab: 'shapes-shares',
        shapeSpec,
        prompt: `How many straight sides does ${articlePhrase(shapeSpec.name.toLowerCase())} have?`,
        answer: String(shapeSpec.sides),
        explanation: `${articlePhrase(shapeSpec.name.toLowerCase(), true)} has ${shapeSpec.sides} straight sides and ${shapeSpec.angles} angles.`,
      };
    }

    const preset = pickFrom(EQUAL_SHARES_PRESETS, rng);
    const key = `shares-${preset.shape}-${preset.parts}`;
    if (key === prevKey && attempt < 24) continue;
    return {
      kind: 'shapes-shares',
      subKind: 'equal-shares',
      id: key,
      key,
      tab: 'shapes-shares',
      shape2D: preset.shape,
      parts: preset.parts,
      shadedParts: preset.shadedParts,
      shareName: preset.shareName,
      prompt: `This ${preset.shape} is cut into ${preset.parts} equal shares. What are the equal shares called?`,
      answer: preset.shareName,
      explanation: `${preset.parts} equal shares of a whole are called ${preset.shareName}.`,
    };
  }

  return {
    kind: 'time',
    id: 'time-8:15-a.m.',
    key: 'time-8:15-a.m.',
    tab: 'time',
    hour: 8,
    minute: 15,
    meridiem: 'a.m.',
    context: 'Morning Class',
    prompt: 'What time does the clock show (Morning Class)? Write it like H:MM.',
    answer: '8:15',
    explanation: 'The short hour hand points to 8 and the long minute hand is at 3 (15 minutes): 8:15 a.m.',
  };
}
