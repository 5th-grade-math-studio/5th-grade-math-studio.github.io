export type WarmUpGrade = 3 | 4 | 5;
export type WarmUpUnitNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type WarmUpRoutine = 'mental-math' | 'find-error' | 'notice-wonder' | 'wodb';
export type WarmUpDurationMinutes = 1 | 2 | 3;

export interface WarmUpRoutineMeta {
  id: WarmUpRoutine;
  label: string;
  shortLabel: string;
  description: string;
}

export interface WodbItem {
  label: 'A' | 'B' | 'C' | 'D';
  display: string;
  sublabel?: string;
  whyUnique: string; // Shown ONLY after Reveal Answer
}

export type WarmUpVisual =
  | { kind: 'equation-card'; expression: string; note?: string }
  | { kind: 'student-work'; studentName: string; claim: string; steps: string[] }
  | { kind: 'array'; rows: number; cols: number; splitCol?: number; caption?: string }
  | {
      kind: 'number-line';
      min: number;
      max: number;
      stepLabel?: string;
      markers: Array<{ pos: number; label: string; highlight?: boolean }>;
    }
  | {
      kind: 'fraction-bars';
      bars: Array<{
        label: string;
        num: number;
        den: number;
        tone: 'amber' | 'indigo' | 'teal' | 'rose';
        splitAt?: number;
        hideCountBeforeReveal?: boolean;
      }>;
    }
  | {
      kind: 'decimal-grid';
      shadedHundredths: number;
      secondaryHundredths?: number;
      mode?: 'combine' | 'compare';
      caption?: string;
    }
  | { kind: 'data-table'; headers: string[]; rows: string[][] }
  | { kind: 'prism-dims'; l: number; w: number; h: number; unit: string }
  | { kind: 'coordinate-mini'; points: Array<{ x: number; y: number; label: string }> }
  | { kind: 'angle-sketch'; degA: number; degB?: number; labelA?: string; labelB?: string };

export interface WarmUpPrompt {
  id: string;
  grade: WarmUpGrade;
  unitNumber: WarmUpUnitNumber;
  routine: WarmUpRoutine;
  variationIndex: number;
  standard: string;
  unitTitle: string;
  headline: string;
  stimulus: string;
  visual?: WarmUpVisual;
  wodbItems?: readonly [WodbItem, WodbItem, WodbItem, WodbItem];
  talkQuestions: readonly string[];
  revealAnswer: string;
  revealStrategies: readonly string[];
}

export interface WarmUpTimerState {
  durationMinutes: WarmUpDurationMinutes;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
}

export const WARM_UP_ROUTINES: readonly WarmUpRoutineMeta[] = [
  {
    id: 'mental-math',
    label: 'Mental Math',
    shortLabel: 'Mental Math',
    description: 'Solve without paper and compare friendly strategies.',
  },
  {
    id: 'find-error',
    label: 'Find the Error',
    shortLabel: 'Find Error',
    description: 'Spot the math misconception in a sample solution and fix it.',
  },
  {
    id: 'notice-wonder',
    label: 'Notice & Wonder',
    shortLabel: 'Notice & Wonder',
    description: 'Share mathematical observations and questions before solving.',
  },
  {
    id: 'wodb',
    label: "Which One Doesn't Belong",
    shortLabel: 'WODB',
    description: 'Defend why any one of the four choices is mathematically unique.',
  },
];

export const WARM_UP_DURATIONS: readonly WarmUpDurationMinutes[] = [1, 2, 3];

export function parseWarmUpGrade(raw?: string): WarmUpGrade {
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  return 5;
}

export function parseWarmUpUnit(raw?: string): WarmUpUnitNumber {
  if (raw === '1' || raw === '2' || raw === '3' || raw === '4' || raw === '5' || raw === '6' || raw === '7') {
    return Number(raw) as WarmUpUnitNumber;
  }
  return 1;
}

export function parseWarmUpRoutine(raw?: string): WarmUpRoutine {
  if (raw === 'mental-math' || raw === 'find-error' || raw === 'notice-wonder' || raw === 'wodb') {
    return raw;
  }
  return 'mental-math';
}

export function parseWarmUpVariation(raw?: string, maxCount?: number): number {
  if (!raw || !/^\d+$/.test(raw.trim())) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  if (typeof maxCount === 'number' && maxCount > 0) {
    return parsed % maxCount;
  }
  return parsed;
}

export function parseWarmUpDuration(raw?: string): WarmUpDurationMinutes {
  if (raw === '1') return 1;
  if (raw === '3') return 3;
  return 2;
}

export function getExitTicketTopicForWarmUp(grade: WarmUpGrade, unitNumber: WarmUpUnitNumber): string {
  return grade === 5 ? `unit-${unitNumber}` : `g${grade}-unit-${unitNumber}`;
}

export function createWarmUpTimerState(durationMinutes: WarmUpDurationMinutes): WarmUpTimerState {
  const totalSeconds = durationMinutes * 60;
  return {
    durationMinutes,
    totalSeconds,
    remainingSeconds: totalSeconds,
    running: false,
  };
}

export function startOrPauseWarmUpTimer(state: WarmUpTimerState): WarmUpTimerState {
  if (state.running) {
    return { ...state, running: false };
  }
  if (state.remainingSeconds <= 0) {
    return {
      ...state,
      remainingSeconds: state.totalSeconds,
      running: true,
    };
  }
  return { ...state, running: true };
}

export function tickWarmUpTimer(state: WarmUpTimerState): WarmUpTimerState {
  if (!state.running || state.remainingSeconds <= 0) {
    return state.remainingSeconds <= 0 && state.running ? { ...state, remainingSeconds: 0, running: false } : state;
  }
  const nextRemaining = Math.max(0, state.remainingSeconds - 1);
  return {
    ...state,
    remainingSeconds: nextRemaining,
    running: nextRemaining > 0,
  };
}

export function resetWarmUpTimer(
  state: WarmUpTimerState,
  durationMinutes?: WarmUpDurationMinutes
): WarmUpTimerState {
  const nextDuration = durationMinutes ?? state.durationMinutes;
  const totalSeconds = nextDuration * 60;
  return {
    durationMinutes: nextDuration,
    totalSeconds,
    remainingSeconds: totalSeconds,
    running: false,
  };
}

export function formatWarmUpTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? `0${secs}` : secs}`;
}

export function computeTimerBarWidth(
  remainingSeconds: number,
  totalSeconds: number,
  maxWidth = 360
): number {
  if (totalSeconds <= 0 || maxWidth <= 0) return 0;
  const clamped = Math.max(0, Math.min(totalSeconds, remainingSeconds));
  return Math.round((clamped / totalSeconds) * maxWidth);
}

type PromptSeed = Omit<WarmUpPrompt, 'id' | 'grade' | 'unitNumber' | 'routine' | 'variationIndex' | 'standard' | 'unitTitle'>;

function buildPrompts(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  standard: string,
  unitTitle: string,
  routines: Record<WarmUpRoutine, [PromptSeed, PromptSeed, ...PromptSeed[]]>
): WarmUpPrompt[] {
  const out: WarmUpPrompt[] = [];
  for (const routine of ['mental-math', 'find-error', 'notice-wonder', 'wodb'] as const) {
    const seeds = routines[routine];
    seeds.forEach((seed, variationIndex) => {
      out.push({
        id: `g${grade}-u${unitNumber}-${routine}-${variationIndex}`,
        grade,
        unitNumber,
        routine,
        variationIndex,
        standard,
        unitTitle,
        ...seed,
      });
    });
  }
  return out;
}

const ALL_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  // =========================================================================
  // GRADE 3 · UNITS 1–7
  // =========================================================================
  ...buildPrompts(3, 1, '3.OA.A.1–3, 3.MD.B.3', 'Introducing Multiplication', {
    'mental-math': [
      {
        headline: 'Equal Groups String',
        stimulus: 'Find the total number of markers in 4 packs with 6 markers in each pack.',
        visual: { kind: 'equation-card', expression: '4 × 6 = ?', note: 'Think: 2 groups of 6, then double!' },
        talkQuestions: [
          'How can you use 2 × 6 to figure out 4 × 6?',
          'Could you think of 4 × 5 first and add one more group?',
        ],
        revealAnswer: '24 markers',
        revealStrategies: [
          'Double a known fact: 2 × 6 = 12, and 12 + 12 = 24.',
          'Break apart 6 into 5 + 1: (4 × 5) + (4 × 1) = 20 + 4 = 24.',
          'Skip count by 6s four times: 6, 12, 18, 24.',
        ],
      },
      {
        headline: 'Array Flip Mental Check',
        stimulus: 'A classroom rug has 3 rows of 8 squares. How many squares cover the rug?',
        visual: { kind: 'array', rows: 3, cols: 8, caption: '3 rows of 8 squares' },
        talkQuestions: [
          'If you rotate the rug to make 8 rows of 3, does the total change?',
          'How does splitting 8 columns into 5 + 3 help you solve mentally?',
        ],
        revealAnswer: '24 squares',
        revealStrategies: [
          'Split 8 into 5 + 3: (3 × 5) + (3 × 3) = 15 + 9 = 24.',
          'Skip count by 8s three times: 8, 16, 24.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Count the Scale Key!',
        stimulus: 'Leo read this scaled bar/picture table and wrote: "Cats got 4 votes." Find and fix Leo’s mistake.',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: 'Cats got 4 votes because there are 4 paw icons.',
          steps: ['Key: Each paw icon = 5 students', 'Cats row: 4 paw icons', 'Dogs row: 6 paw icons'],
        },
        talkQuestions: [
          'What part of the graph key did Leo skip?',
          'How many students do 4 paw icons actually represent?',
        ],
        revealAnswer: 'Cats got 20 votes, not 4 votes.',
        revealStrategies: [
          'Each icon stands for 5 students, so multiply 4 × 5 = 20.',
          'Dogs got 6 × 5 = 30 votes, which is 10 more votes than Cats.',
        ],
      },
      {
        headline: 'Adding vs. Multiplying Groups',
        stimulus: 'Maya tried to find the total apples in 5 bags of 3 apples. Spot what went wrong.',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: '5 bags of 3 apples makes 8 apples.',
          steps: ['5 bags', '3 apples per bag', '5 + 3 = 8'],
        },
        talkQuestions: [
          'Does 5 + 3 match 5 equal groups of 3?',
          'What drawing or equation shows all 5 bags?',
        ],
        revealAnswer: '15 apples (5 × 3), because Maya added 5 + 3 instead of multiplying.',
        revealStrategies: [
          'Five bags each holding 3 apples means 3 + 3 + 3 + 3 + 3 = 15.',
          'Use multiplication: 5 × 3 = 15 apples.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'School Book Drive Table',
        stimulus: 'Study the scaled picture-graph table below. What do you notice, and what do you wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Class', 'Book Symbols (1 symbol = 10 books)', 'Total Books?'],
          rows: [
            ['Room 3A', '📘 📘 📘', '?'],
            ['Room 3B', '📘 📘 📘 📘 📘', '?'],
            ['Room 3C', '📘 📘 📘 📘', '?'],
          ],
        },
        talkQuestions: [
          'Which room collected the most books, and how can you tell before multiplying?',
          'How many more books did Room 3B collect than Room 3A?',
        ],
        revealAnswer: 'Room 3A: 30, Room 3B: 50, Room 3C: 40 (120 books total; 3B has 20 more than 3A).',
        revealStrategies: [
          'Multiply each symbol count by 10: 3 × 10 = 30, 5 × 10 = 50, 4 × 10 = 40.',
          'Compare symbols first: 5 − 3 = 2 more symbols, and 2 × 10 = 20 more books.',
        ],
      },
      {
        headline: 'Split Array Pattern',
        stimulus: 'Look closely at how this tile array is split into two colors. What do you notice and wonder?',
        visual: { kind: 'array', rows: 4, cols: 7, splitCol: 5, caption: '4 rows split into 5 columns + 2 columns' },
        talkQuestions: [
          'What smaller multiplication expression describes each shaded part?',
          'How do the two parts combine to make the whole array?',
        ],
        revealAnswer: '4 × 7 = (4 × 5) + (4 × 2) = 20 + 8 = 28 tiles.',
        revealStrategies: [
          'Left amber part: 4 × 5 = 20. Right teal part: 4 × 2 = 8.',
          'Adding the two partial products gives 20 + 8 = 28 total tiles.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Ways to Show Groups',
        stimulus: 'Look at the four multiplication cards below. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '3 × 4', sublabel: '3 groups of 4', whyUnique: 'Only one whose product is 12 instead of 24.' },
          { label: 'B', display: '4 × 6', sublabel: '4 rows of 6', whyUnique: 'Only one with 6 in each group (others have 3, 4, or 8).' },
          { label: 'C', display: '8 + 8 + 8', sublabel: 'Repeated addition', whyUnique: 'Only one written as repeated addition instead of ×.' },
          { label: 'D', display: '6 × 4', sublabel: '6 groups of 4', whyUnique: 'Only expression whose first factor is 6 (equal to 24, flipped from B).' },
        ],
        talkQuestions: [
          'Which cards share the exact same product?',
          'Can you find a reason why C is unique based on notation, and A is unique based on value?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be unique with a clear math reason!',
        revealStrategies: [
          'A (3 × 4 = 12): Only one not equal to 24.',
          'B (4 × 6): Only multiplication card where 6 is the group size.',
          'C (8 + 8 + 8): Only expression written as repeated addition.',
          'D (6 × 4): Only multiplication card with 6 as the number of groups.',
        ],
      },
      {
        headline: 'Skip-Count & Scale Cards',
        stimulus: 'Compare these four number patterns. Defend why one doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '5, 10, 15, 20', sublabel: 'Count by 5s', whyUnique: 'Only sequence starting at an odd number (5).' },
          { label: 'B', display: '2, 4, 6, 8', sublabel: 'Count by 2s', whyUnique: 'Only sequence whose 4th term is less than 10.' },
          { label: 'C', display: '10, 20, 30, 40', sublabel: 'Count by 10s', whyUnique: 'Only sequence where every number ends in 0.' },
          { label: 'D', display: '4, 8, 12, 16', sublabel: 'Count by 4s', whyUnique: 'Only pattern not used as a standard Grade 3 graph scale key (×2, ×5, ×10).' },
        ],
        talkQuestions: [
          'Which sequences contain only even numbers?',
          'Which sequence matches the ×5 graph key? Which matches ×10?',
        ],
        revealAnswer: 'Every sequence has a valid mathematical reason to stand out!',
        revealStrategies: [
          'A: Only list with odd numbers (5 and 15).',
          'B: Only list staying under 10.',
          'C: Only list of multiples of 10.',
          'D: Only list counting by 4s rather than 2s, 5s, or 10s.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 2, '3.MD.C.5–7', 'Area and Multiplication', {
    'mental-math': [
      {
        headline: 'Rectangle Area Split',
        stimulus: 'Find the area of a 6 ft by 7 ft garden bed without paper.',
        visual: { kind: 'array', rows: 6, cols: 7, splitCol: 5, caption: '6 ft × 7 ft garden split at 5 ft' },
        talkQuestions: [
          'How does splitting 7 into 5 + 2 make 6 × 7 fast?',
          'What other split could you use for 6 × 7?',
        ],
        revealAnswer: '42 square feet',
        revealStrategies: [
          'Split 7 into 5 + 2: (6 × 5) + (6 × 2) = 30 + 12 = 42 sq ft.',
          'Double 3 × 7: 3 × 7 = 21, and 21 + 21 = 42 sq ft.',
        ],
      },
      {
        headline: 'Missing Side From Area',
        stimulus: 'A rectangular poster has an area of 36 square inches and a width of 4 inches. What is its length?',
        visual: { kind: 'equation-card', expression: '4 × ? = 36', note: 'Area = width × length' },
        talkQuestions: [
          'What known 4s fact lands on 36?',
          'If 4 × 10 = 40, how does that help you find 4 × ? = 36?',
        ],
        revealAnswer: '9 inches',
        revealStrategies: [
          'Start from 4 × 10 = 40 and subtract one group of 4: 40 − 4 = 36, so length is 9.',
          'Think 36 ÷ 4 = 9 inches.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Area vs. Perimeter Mix-Up',
        stimulus: 'Noah found the area of a 5 cm by 8 cm sticker card. Find what Noah computed instead.',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: 'The area of the 5 cm × 8 cm card is 26 sq cm.',
          steps: ['Width = 5 cm, Length = 8 cm', '5 + 8 + 5 + 8 = 26'],
        },
        talkQuestions: [
          'What measurement did Noah actually calculate with 5 + 8 + 5 + 8?',
          'How do we count unit squares covering the inside of the card?',
        ],
        revealAnswer: 'The area is 40 square cm (5 × 8); 26 cm is the perimeter.',
        revealStrategies: [
          'Noah added all 4 outer sides (perimeter) instead of multiplying rows × columns.',
          '5 rows of 8 unit squares = 5 × 8 = 40 square cm.',
        ],
      },
      {
        headline: 'Overlapping L-Shape Mistake',
        stimulus: 'Priya split an L-shape into two rectangles and added 24 + 18 = 42. Wait — check her side lengths!',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: 'Total area is 42 sq units.',
          steps: ['Full tall bar: 6 × 4 = 24', 'Full bottom bar (including overlap!): 3 × 6 = 18', '24 + 18 = 42'],
        },
        talkQuestions: [
          'Why can’t you count the corner 3 × 4 region twice?',
          'What are the true dimensions of the non-overlapping extension?',
        ],
        revealAnswer: '30 square units (the 3 × 4 overlap of 12 was counted twice: 42 − 12 = 30).',
        revealStrategies: [
          'Subtract the overlapping 3 × 4 = 12 corner: 42 − 12 = 30 sq units.',
          'Or split cleanly without overlap: (6 × 4) + (3 × 2) = 24 + 6 = 30 sq units.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Two Ways to Tile 5 × 9',
        stimulus: 'Look at this 5 × 9 rectangle split into 5 × 5 and 5 × 4. What do you notice and wonder?',
        visual: { kind: 'array', rows: 5, cols: 9, splitCol: 5, caption: '5 rows × (5 + 4) columns' },
        talkQuestions: [
          'Why is splitting at 5 columns helpful when multiplying by 9?',
          'Could you also think of 5 × 9 as (5 × 10) minus one column?',
        ],
        revealAnswer: 'Both ways equal 45 square units: 25 + 20 = 45, and 50 − 5 = 45.',
        revealStrategies: [
          'Add the two sections: (5 × 5) + (5 × 4) = 25 + 20 = 45.',
          'Subtract from 10 columns: (5 × 10) − (5 × 1) = 50 − 5 = 45.',
        ],
      },
      {
        headline: 'Rectangles With Area 24',
        stimulus: 'Study this table of whole-number rectangles that all have an area of 24 square units.',
        visual: {
          kind: 'data-table',
          headers: ['Width', 'Length', 'Area'],
          rows: [
            ['1', '24', '24 sq units'],
            ['2', '12', '24 sq units'],
            ['3', '8', '24 sq units'],
            ['4', '?', '24 sq units'],
          ],
        },
        talkQuestions: [
          'As the width doubles from 1 to 2 to 4, what happens to the length?',
          'What number replaces the ? in the last row?',
        ],
        revealAnswer: 'Width 4 pairs with Length 6 (4 × 6 = 24); doubling width halves length.',
        revealStrategies: [
          '4 × 6 = 24, so the missing length is 6.',
          'Halving-and-doubling: 2 × 12 = (2 × 2) × (12 ÷ 2) = 4 × 6.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Rectangular Rugs',
        stimulus: 'Compare the four rectangles. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 × 6', sublabel: 'Area = 18 sq ft', whyUnique: 'Only rectangle with an area of 18 sq ft (others are 16 sq ft).' },
          { label: 'B', display: '4 × 4', sublabel: 'Square rug', whyUnique: 'Only square (equal side lengths).' },
          { label: 'C', display: '2 × 8', sublabel: 'Area = 16 sq ft', whyUnique: 'Only rectangle with a perimeter of 20 ft.' },
          { label: 'D', display: '1 × 16', sublabel: 'Unit-wide strip', whyUnique: 'Only rectangle with a side length of 1 ft.' },
        ],
        talkQuestions: [
          'Which three rectangles share the same area?',
          'Which rectangle is a square?',
        ],
        revealAnswer: 'Each rectangle A, B, C, or D has a valid reason not to belong!',
        revealStrategies: [
          'A: Only one with area 18 sq ft instead of 16 sq ft.',
          'B: Only square (4 × 4).',
          'C: Only one with perimeter 20 ft (A has 18, B has 16, D has 34).',
          'D: Only 1-unit-wide strip.',
        ],
      },
      {
        headline: 'Four Area Expressions',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '(4 × 5) + (4 × 2)', sublabel: 'Distributive split', whyUnique: 'Only expression for 4 × 7 (equals 28).' },
          { label: 'B', display: '4 × 8', sublabel: 'Single product', whyUnique: 'Only unsplit single multiplication expression.' },
          { label: 'C', display: '(4 × 4) + (4 × 4)', sublabel: 'Equal halves', whyUnique: 'Only column-split into two identical 4 × 4 squares.' },
          { label: 'D', display: '(2 × 8) + (2 × 8)', sublabel: 'Row split', whyUnique: 'Only expression splitting the 4 rows instead of the 8 columns.' },
        ],
        talkQuestions: [
          'Which three expressions equal 32?',
          'Notice how C and D split different sides of the 4 × 8 rectangle!',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only expression equal to 28 instead of 32.',
          'B: Only expression not written as a sum of two smaller rectangles.',
          'C: Only column-split into two identical 4 × 4 squares.',
          'D: Only expression that splits the rows (2 + 2) instead of columns.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 3, '3.NBT.A.1–2', 'Wrapping Up Addition & Subtraction Within 1,000', {
    'mental-math': [
      {
        headline: 'Friendly Number Compensation',
        stimulus: 'Solve 398 + 245 mentally.',
        visual: { kind: 'equation-card', expression: '398 + 245 = ?', note: 'Notice 398 is very close to 400!' },
        talkQuestions: [
          'If you add 2 to 398 to make 400, what must you do to keep the sum accurate?',
          'Can you solve this by adding hundreds, tens, and ones instead?',
        ],
        revealAnswer: '643',
        revealStrategies: [
          'Make a hundred: 400 + 245 = 645, then subtract the extra 2 → 643.',
          'Shift 2 from 245 to 398: 400 + 243 = 643.',
        ],
      },
      {
        headline: 'Count Up Across a Hundred',
        stimulus: 'Find 500 − 364 mentally.',
        visual: {
          kind: 'number-line',
          min: 300,
          max: 500,
          stepLabel: 'Jump from 364 to 500',
          markers: [
            { pos: 364, label: '364', highlight: true },
            { pos: 400, label: '400' },
            { pos: 500, label: '500', highlight: true },
          ],
        },
        talkQuestions: [
          'How far is 364 from 400?',
          'Once you reach 400, how much more to reach 500?',
        ],
        revealAnswer: '136',
        revealStrategies: [
          'Count up in two jumps: 364 + 36 = 400, then 400 + 100 = 500 → 100 + 36 = 136.',
          'Subtract 1 from both numbers (constant difference): 499 − 363 = 136.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Upside-Down Subtraction Trap',
        stimulus: 'Elena solved 423 − 158 and got 335. Spot the place-value error.',
        visual: {
          kind: 'student-work',
          studentName: 'Elena',
          claim: '423 − 158 = 335',
          steps: ['Hundreds: 4 − 1 = 3', 'Tens: 5 − 2 = 3', 'Ones: 8 − 3 = 5'],
        },
        talkQuestions: [
          'In the ones place, can you flip 3 − 8 into 8 − 3?',
          'What happens to 4 hundreds 2 tens 3 ones when we regroup?',
        ],
        revealAnswer: 'The true difference is 265; Elena subtracted bottom-minus-top without regrouping.',
        revealStrategies: [
          'Regroup 1 ten: 13 − 8 = 5 ones. Regroup 1 hundred: 11 tens − 5 tens = 6 tens. Hundreds: 3 − 1 = 2.',
          'Check by adding back: 265 + 158 = 423.',
        ],
      },
      {
        headline: 'Rounding Midpoint Check',
        stimulus: 'Sam rounded 450 to the nearest hundred and wrote 400. What should Sam remember?',
        visual: {
          kind: 'number-line',
          min: 400,
          max: 500,
          markers: [
            { pos: 400, label: '400' },
            { pos: 450, label: '450 (Halfway)', highlight: true },
            { pos: 500, label: '500' },
          ],
        },
        talkQuestions: [
          'Where does 450 sit between 400 and 500?',
          'What is the classroom rounding rule when a number is right at the halfway midpoint?',
        ],
        revealAnswer: '450 rounds up to 500 (not 400) because 5 tens is the halfway midpoint.',
        revealStrategies: [
          'At the midpoint 450, rounding to the nearest hundred rounds up to 500.',
          'Look at the tens digit (5): 5 or more rounds up to the next hundred.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Rounding Window Around 347',
        stimulus: 'Look at 347 placed between 300 and 400 on this number line. What do you notice and wonder?',
        visual: {
          kind: 'number-line',
          min: 300,
          max: 400,
          markers: [
            { pos: 300, label: '300' },
            { pos: 340, label: '340' },
            { pos: 347, label: '347', highlight: true },
            { pos: 350, label: '350' },
            { pos: 400, label: '400' },
          ],
        },
        talkQuestions: [
          'Is 347 closer to 300 or 400?',
          'Wait — what if you round 347 to the nearest TEN instead of nearest HUNDRED?',
        ],
        revealAnswer: 'Nearest hundred: 300. Nearest ten: 350.',
        revealStrategies: [
          '347 is 47 away from 300 and 53 away from 400 → nearest hundred is 300.',
          'Between 340 and 350, 347 is only 3 away from 350 → nearest ten is 350.',
        ],
      },
      {
        headline: 'Constant Difference Pattern',
        stimulus: 'Examine the three subtraction equations in this table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Shift Applied', 'Same Distance?'],
          rows: [
            ['602 − 298', 'Original', '?'],
            ['604 − 300', '+2 to both numbers', '?'],
            ['600 − 296', '−2 from both numbers', '?'],
          ],
        },
        talkQuestions: [
          'Why does adding 2 to both numbers keep the distance on a number line identical?',
          'Which row is easiest to solve in your head?',
        ],
        revealAnswer: 'All three equal 304; shifting both numbers equally keeps the difference unchanged.',
        revealStrategies: [
          '604 − 300 = 304 immediately in your head.',
          '602 − 298 and 600 − 296 also equal 304.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers Near 400',
        stimulus: 'Which number doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '352', sublabel: '3 hundreds, 5 tens, 2 ones', whyUnique: 'Only number in the 350s (between 350 and 360).' },
          { label: 'B', display: '449', sublabel: '4 hundreds, 4 tens, 9 ones', whyUnique: 'Only number greater than 400.' },
          { label: 'C', display: '395', sublabel: '3 hundreds, 9 tens, 5 ones', whyUnique: 'Only number with a 5 in the ones place (multiple of 5).' },
          { label: 'D', display: '348', sublabel: '3 hundreds, 4 tens, 8 ones', whyUnique: 'Only number that rounds to 300 instead of 400 to the nearest hundred!' },
        ],
        talkQuestions: [
          'Which three numbers round to 400 when rounding to the nearest hundred?',
          'Which number is odd? Which are even?',
        ],
        revealAnswer: 'Every number A, B, C, or D stands out for a clear place-value reason!',
        revealStrategies: [
          'A (352): Only number in the 350s.',
          'B (449): Only number greater than 400.',
          'C (395): Only odd number and only multiple of 5.',
          'D (348): Only number that rounds to 300 (nearest hundred) instead of 400.',
        ],
      },
      {
        headline: 'Four Addition Pairs',
        stimulus: 'Which addition expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '250 + 150', sublabel: 'Multiples of 50', whyUnique: 'Only expression whose sum is 400 instead of 500.' },
          { label: 'B', display: '299 + 201', sublabel: 'Near-hundreds', whyUnique: 'Only expression with odd addends.' },
          { label: 'C', display: '320 + 180', sublabel: 'Multiples of 10', whyUnique: 'Only expression with a 300s addend.' },
          { label: 'D', display: '250 + 250', sublabel: 'Doubles', whyUnique: 'Only doubles fact (identical addends).' },
        ],
        talkQuestions: [
          'Which expressions add up to 500?',
          'Which expression needs regrouping in the ones place?',
        ],
        revealAnswer: 'A, B, C, or D can each be defended!',
        revealStrategies: [
          'A: Only sum equal to 400 (B, C, D all equal 500).',
          'B: Only pair of odd numbers (and only pair with ones regrouping: 9 + 1).',
          'C: Only expression containing an addend in the 300s.',
          'D: Only doubles expression (250 + 250).',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 4, '3.OA.A–C', 'Relating Multiplication to Division', {
    'mental-math': [
      {
        headline: 'Think Multiplication to Divide',
        stimulus: 'Solve 56 ÷ 8 mentally using a related multiplication fact.',
        visual: { kind: 'equation-card', expression: '8 × ? = 56', note: 'Fact family connection' },
        talkQuestions: [
          'If 8 × 5 = 40, how many more 8s do you need to reach 56?',
          'What are all four equations in this fact family?',
        ],
        revealAnswer: '7',
        revealStrategies: [
          'Start at 8 × 5 = 40; 56 − 40 = 16, which is 2 more 8s → 5 + 2 = 7.',
          'Recall 8 × 7 = 56, so 56 ÷ 8 = 7.',
        ],
      },
      {
        headline: 'Break Apart Dividend',
        stimulus: 'There are 72 chairs arranged in 6 equal rows. How many chairs are in each row?',
        visual: { kind: 'equation-card', expression: '72 ÷ 6 = ?', note: 'Try splitting 72 into 60 + 12!' },
        talkQuestions: [
          'How does knowing 6 × 10 = 60 help with 72 ÷ 6?',
          'What is left after putting 10 chairs in each of the 6 rows?',
        ],
        revealAnswer: '12 chairs per row',
        revealStrategies: [
          'Split 72 = 60 + 12. 60 ÷ 6 = 10, and 12 ÷ 6 = 2 → 10 + 2 = 12.',
          'Check: 6 × 12 = 72.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Divisor vs. Quotient Swap',
        stimulus: 'Owen wrote a story problem for 24 ÷ 4 = 6, then tried to write the rest of the fact family. Check line 3!',
        visual: {
          kind: 'student-work',
          studentName: 'Owen',
          claim: '24 ÷ 4 = 6 means 6 ÷ 4 = 24.',
          steps: ['4 × 6 = 24', '6 × 4 = 24', '6 ÷ 4 = 24'],
        },
        talkQuestions: [
          'In division, which number must stay the total (dividend) being shared?',
          'What is the true second division equation for 4, 6, and 24?',
        ],
        revealAnswer: 'The second division equation is 24 ÷ 6 = 4 (not 6 ÷ 4 = 24).',
        revealStrategies: [
          'In a division fact family, the largest total (24) goes first: 24 ÷ 4 = 6 and 24 ÷ 6 = 4.',
          '6 cannot be divided by 4 to get 24.',
        ],
      },
      {
        headline: 'Zero in Division Trap',
        stimulus: 'Tessa wrote: "0 ÷ 7 = 7 because you still have 7." Is she right?',
        visual: {
          kind: 'student-work',
          studentName: 'Tessa',
          claim: '0 ÷ 7 = 7',
          steps: ['0 cookies shared among 7 friends', 'Each friend gets 7?'],
        },
        talkQuestions: [
          'If there are 0 cookies on the plate for 7 friends, how many cookies does each friend get?',
          'Check with multiplication: does 7 × 7 equal 0?',
        ],
        revealAnswer: '0 ÷ 7 = 0 (not 7), because 7 × 0 = 0.',
        revealStrategies: [
          'Zero divided by any nonzero number is always 0.',
          'Check the inverse: 7 × 0 = 0.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Sharing vs. Grouping Comparison',
        stimulus: 'Compare the two situations for 18 stickers in the table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Situation', 'What We Know', 'What Is Unknown'],
          rows: [
            ['Equal Sharing', '18 stickers shared among 3 kids', 'Stickers per kid'],
            ['Equal Grouping', '18 stickers put 3 per bag', 'Number of bags'],
          ],
        },
        talkQuestions: [
          'How are the two situations different in real life?',
          'Why do BOTH situations use the same division equation 18 ÷ 3 = 6?',
        ],
        revealAnswer: 'Both equal 6 (6 stickers per kid vs. 6 bags), modeling two meanings of 18 ÷ 3.',
        revealStrategies: [
          'Sharing finds the size of each group (6 stickers).',
          'Grouping finds the number of groups (6 bags).',
        ],
      },
      {
        headline: 'Division Pattern Table',
        stimulus: 'Look at how the quotient changes as the dividend grows by 9.',
        visual: {
          kind: 'data-table',
          headers: ['Dividend', 'Divisor', 'Quotient'],
          rows: [
            ['18', '9', '2'],
            ['27', '9', '3'],
            ['36', '9', '4'],
            ['63', '9', '?'],
          ],
        },
        talkQuestions: [
          'What happens to the tens and ones digits of multiples of 9?',
          'How does knowing 9 × 7 help predict the last row?',
        ],
        revealAnswer: '63 ÷ 9 = 7',
        revealStrategies: [
          'Each step up by 9 increases the quotient by 1.',
          'Related fact: 9 × 7 = 63, so 63 ÷ 9 = 7.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Fact-Family Cards',
        stimulus: 'Which equation card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '32 ÷ 4 = 8', sublabel: 'Division', whyUnique: 'Only division card whose quotient is 8.' },
          { label: 'B', display: '36 ÷ 6 = 6', sublabel: 'Square fact', whyUnique: 'Only equation with the same divisor and quotient (6).' },
          { label: 'C', display: '4 × 8 = 32', sublabel: 'Multiplication', whyUnique: 'Only multiplication equation.' },
          { label: 'D', display: '32 ÷ 8 = 4', sublabel: 'Division', whyUnique: 'Only card whose answer is 4.' },
        ],
        talkQuestions: [
          'Which three equations belong to the exact same fact family?',
          'Why does B only have ONE division equation in its fact family?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only division card with answer 8.',
          'B: Only card outside the (4, 8, 32) fact family.',
          'C: Only multiplication equation.',
          'D: Only card with answer 4.',
        ],
      },
      {
        headline: 'Four Unknown-Factor Puzzles',
        stimulus: 'Which puzzle doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '5 × ? = 35', sublabel: 'Unknown factor', whyUnique: 'Only puzzle whose missing number is 7 instead of 6.' },
          { label: 'B', display: '48 ÷ ? = 8', sublabel: 'Missing divisor', whyUnique: 'Only puzzle written with ÷ and an unknown divisor.' },
          { label: 'C', display: '? × 7 = 42', sublabel: 'Missing first factor', whyUnique: 'Only puzzle with the ? in the first position.' },
          { label: 'D', display: '9 × ? = 54', sublabel: 'Missing second factor', whyUnique: 'Only puzzle with a product in the 50s.' },
        ],
        talkQuestions: [
          'In which three puzzles is the missing number 6?',
          'Which puzzle uses division notation?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only missing number equal to 7 (B, C, D all have ? = 6).',
          'B: Only division equation.',
          'C: Only unknown in the first slot.',
          'D: Only equation with product > 50.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 5, '3.NF.A.1–3', 'Fractions as Numbers', {
    'mental-math': [
      {
        headline: 'Fractions Equal to 1 Whole',
        stimulus: 'How many sixths make 2 wholes?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1 whole (6/6)', num: 6, den: 6, tone: 'amber' },
            { label: '1 whole (6/6)', num: 6, den: 6, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'How many 1/6 pieces make 1 whole?',
          'If 1 whole is 6/6, what fraction with denominator 6 equals 2 wholes?',
        ],
        revealAnswer: '12 sixths (12/6)',
        revealStrategies: [
          'One whole is 6 sixths, so two wholes is 6 + 6 = 12 sixths (12/6).',
          'On a number line partitioned into sixths, 2 sits at 12/6.',
        ],
      },
      {
        headline: 'Compare Fractions With Same Numerator',
        stimulus: 'Which is greater: 3/4 or 3/8? Explain mentally without drawing.',
        visual: { kind: 'equation-card', expression: '3/4  ?  3/8', note: 'Same number of pieces (3)!' },
        talkQuestions: [
          'Which pieces are larger: fourths or eighths?',
          'If you take 3 fourths vs. 3 eighths of the same size bar, who gets more?',
        ],
        revealAnswer: '3/4 is greater than 3/8 (3/4 > 3/8).',
        revealStrategies: [
          'Fourths are bigger pieces than eighths (fewer cuts in the whole), so 3 fourths > 3 eighths.',
          '3/4 is equal to 6/8, which is double 3/8.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Counting Tick Marks vs. Spaces',
        stimulus: 'Devon labeled the marked point on this 0–1 number line as 1/4. What mistake did Devon make?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: '3 equal spaces between 0 and 1',
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.333, label: '?', highlight: true },
            { pos: 0.667, label: '' },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          'How many tick marks are drawn, and how many equal SPACES are between 0 and 1?',
          'Do we name the denominator by counting tick marks or equal intervals?',
        ],
        revealAnswer: 'The point is 1/3, not 1/4 (Devon counted 4 tick marks instead of 3 equal spaces).',
        revealStrategies: [
          'Count the equal intervals from 0 to 1: there are 3 equal thirds.',
          'The first jump from 0 lands at 1/3.',
        ],
      },
      {
        headline: 'Bigger Denominator Trap',
        stimulus: 'Chloe wrote: "1/6 > 1/3 because 6 is bigger than 3." Help Chloe test her thinking.',
        visual: {
          kind: 'student-work',
          studentName: 'Chloe',
          claim: '1/6 > 1/3',
          steps: ['6 > 3', 'So 1/6 must be larger than 1/3.'],
        },
        talkQuestions: [
          'If you share 1 granola bar equally among 6 people vs. 3 people, which share is bigger?',
          'What happens to piece size when the denominator gets larger?',
        ],
        revealAnswer: '1/3 > 1/6 (cutting a whole into 6 equal pieces makes smaller pieces than cutting into 3).',
        revealStrategies: [
          'Sharing 1 whole among 3 people gives larger pieces than sharing among 6 people.',
          'Two 1/6 pieces equal 1/3, so 1/3 is twice as large as 1/6.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Matching Shaded Bars',
        stimulus: 'Compare the shaded lengths of these three fraction bars. What do you notice and wonder?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1/2', num: 1, den: 2, tone: 'amber' },
            { label: '2/4', num: 2, den: 4, tone: 'teal' },
            { label: '3/6', num: 3, den: 6, tone: 'indigo' },
          ],
        },
        talkQuestions: [
          'How do the shaded amounts compare across all three bars?',
          'What pattern do you notice between each numerator and its denominator?',
        ],
        revealAnswer: 'All three fractions are equivalent (1/2 = 2/4 = 3/6); each numerator is half its denominator.',
        revealStrategies: [
          '1/2, 2/4, and 3/6 cover the exact same length of the whole bar.',
          '4/8 and 5/10 would match this exact same length.',
        ],
      },
      {
        headline: 'Fractions Beyond 1 Whole',
        stimulus: 'Observe this number line from 0 to 2 partitioned into fourths.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 2,
          stepLabel: 'Fourths from 0 to 2',
          markers: [
            { pos: 0, label: '0/4' },
            { pos: 0.25, label: '1/4' },
            { pos: 0.5, label: '2/4' },
            { pos: 0.75, label: '3/4' },
            { pos: 1, label: '4/4 (1)' },
            { pos: 1.5, label: '?', highlight: true },
            { pos: 2, label: '8/4 (2)' },
          ],
        },
        talkQuestions: [
          'What happens to the numerator when we cross 1 whole?',
          'What fraction belongs at the highlighted mark halfway between 1 and 2?',
        ],
        revealAnswer: '6/4 (also equivalent to 3/2 or 1 2/4).',
        revealStrategies: [
          'Count two more fourths past 4/4: 5/4, then 6/4.',
          'Halfway between 1 and 2 is 1 1/2 = 6/4.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Fractions on Cards',
        stimulus: 'Which fraction doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '2/4', sublabel: '2 out of 4', whyUnique: 'Only fraction equivalent to 1/2.' },
          { label: 'B', display: '3/3', sublabel: '3 out of 3', whyUnique: 'Only fraction equal to 1 whole.' },
          { label: 'C', display: '1/4', sublabel: '1 out of 4', whyUnique: 'Only unit fraction (numerator = 1).' },
          { label: 'D', display: '5/4', sublabel: '5 out of 4', whyUnique: 'Only fraction greater than 1 whole.' },
        ],
        talkQuestions: [
          'Which fractions have denominator 4?',
          'Sort them into < 1, = 1, and > 1!',
        ],
        revealAnswer: 'Every fraction A, B, C, or D has a clear reason!',
        revealStrategies: [
          'A (2/4): Only fraction equal to 1/2.',
          'B (3/3): Only fraction equal to 1 whole (and only denominator 3).',
          'C (1/4): Only unit fraction.',
          'D (5/4): Only fraction greater than 1.',
        ],
      },
      {
        headline: 'Four Equivalent? Check Carefully!',
        stimulus: 'Which fraction card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1/3', sublabel: 'Thirds', whyUnique: 'Only unit fraction.' },
          { label: 'B', display: '2/6', sublabel: 'Sixths', whyUnique: 'Only fraction with denominator 6.' },
          { label: 'C', display: '3/9', sublabel: 'Ninths', whyUnique: 'Only fraction with an odd denominator greater than 3.' },
          { label: 'D', display: '2/3', sublabel: 'Thirds', whyUnique: 'Only fraction NOT equivalent to 1/3 (it equals 2/3 > 1/2).' },
        ],
        talkQuestions: [
          'Which three fractions show the same location on a number line?',
          'Which fraction is greater than 1/2?',
        ],
        revealAnswer: 'A, B, C, or D can each be defended!',
        revealStrategies: [
          'A: Only unit fraction (numerator 1).',
          'B: Only fraction with an even denominator (6).',
          'C: Only fraction with denominator 9.',
          'D: Only fraction NOT equivalent to 1/3.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 6, '3.MD.A–B', 'Measuring Length, Time, Liquid Volume & Weight', {
    'mental-math': [
      {
        headline: 'Elapsed Time Number Line',
        stimulus: 'Art class starts at 1:45 PM and lasts 35 minutes. What time does it end?',
        visual: { kind: 'equation-card', expression: '1:45 + 35 min = ?', note: 'Bridge to 2:00 first!' },
        talkQuestions: [
          'How many minutes get us from 1:45 to 2:00?',
          'After using 15 minutes to reach 2:00, how many minutes remain?',
        ],
        revealAnswer: '2:20 PM',
        revealStrategies: [
          'Jump 15 min from 1:45 to 2:00, then the remaining 20 min to 2:20 PM.',
          '45 + 35 = 80 minutes = 1 hour 20 minutes past 1:00 → 2:20 PM.',
        ],
      },
      {
        headline: 'Quarter-Inch Equivalents',
        stimulus: 'A pencil measures 5 and 2/4 inches. What simpler mixed number matches 5 2/4 inches?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '2/4 in.', num: 2, den: 4, tone: 'amber' },
            { label: '?/2 in.', num: 1, den: 2, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'Where does 2/4 land between 5 and 6 on a ruler?',
          'How many quarter-inch jumps equal half an inch?',
        ],
        revealAnswer: '5 1/2 inches',
        revealStrategies: [
          '2/4 of an inch is halfway between whole inches, so 5 2/4 = 5 1/2 inches.',
          'Two quarter-inch spaces make one half-inch space.',
        ],
      },
    ],
    'find-error': [
      {
        headline: '100-Minute Hour Trap',
        stimulus: 'Jaden added 25 minutes to 3:45 and wrote 3:70. What went wrong?',
        visual: {
          kind: 'student-work',
          studentName: 'Jaden',
          claim: '3:45 + 25 minutes = 3:70',
          steps: ['Minutes: 45 + 25 = 70', 'Keep hour 3 → 3:70'],
        },
        talkQuestions: [
          'How many minutes make 1 hour?',
          'Once minutes reach 60, what happens to the hour?',
        ],
        revealAnswer: '4:10 (60 minutes = 1 hour, leaving 10 minutes past 4:00).',
        revealStrategies: [
          'Split 25 min = 15 min + 10 min: 3:45 + 15 min = 4:00, plus 10 min = 4:10.',
          '70 minutes = 1 hour and 10 minutes, so 3:00 + 1 hr 10 min = 4:10.',
        ],
      },
      {
        headline: 'Counting Ruler Marks From 1 Instead of 0',
        stimulus: 'A crayon starts at the 1-inch mark and ends at 4 3/4 inches. Mia said it is 4 3/4 inches long.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 5,
          stepLabel: 'Crayon spans from 1 in. to 4 3/4 in.',
          markers: [
            { pos: 0, label: '0 in.' },
            { pos: 1, label: 'Start: 1 in.', highlight: true },
            { pos: 4.75, label: 'End: 4 3/4 in.', highlight: true },
          ],
        },
        talkQuestions: [
          'Why can’t we just read the endpoint when an object doesn’t start at 0?',
          'How many inches lie between 1 and 4 3/4?',
        ],
        revealAnswer: '3 3/4 inches (subtract the 1-inch starting point: 4 3/4 − 1 = 3 3/4).',
        revealStrategies: [
          'Count hops from 1: 1→2 (1), 2→3 (2), 3→4 (3), plus 3/4 = 3 3/4 inches.',
          'Subtract start from end: 4 3/4 − 1 = 3 3/4 inches.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Leaf Length Line Plot Data',
        stimulus: 'Examine this table of leaf lengths measured to the nearest quarter inch.',
        visual: {
          kind: 'data-table',
          headers: ['Length (inches)', 'Number of Leaves'],
          rows: [
            ['2 1/4', '2 leaves'],
            ['2 2/4', '4 leaves'],
            ['2 3/4', '1 leaf'],
            ['3', '3 leaves'],
          ],
        },
        talkQuestions: [
          'How many leaves were measured altogether?',
          'What is the difference between the longest and shortest leaf?',
        ],
        revealAnswer: '10 leaves total; difference from shortest (2 1/4) to longest (3) is 3/4 inch.',
        revealStrategies: [
          'Total leaves: 2 + 4 + 1 + 3 = 10 leaves.',
          'From 2 1/4 to 3 is three quarter-inch jumps = 3/4 inch.',
        ],
      },
      {
        headline: 'Beakers & Gram Weights',
        stimulus: 'Two water pitchers hold 350 mL and 480 mL. A third pitcher holds 1 liter. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '350 mL + 480 mL  vs.  1,000 mL', note: '1 liter = 1,000 mL' },
        talkQuestions: [
          'Do the first two pitchers together hold more or less than 1 liter?',
          'How much liquid would fill the rest of a 1-liter bottle?',
        ],
        revealAnswer: '350 + 480 = 830 mL, which is 170 mL less than 1 liter (1,000 mL).',
        revealStrategies: [
          '350 + 480 = 830 mL.',
          '1,000 − 830 = 170 mL still needed to make 1 liter.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Time Cards',
        stimulus: 'Which time expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '30 minutes', sublabel: 'Half hour', whyUnique: 'Only time shorter than 1 hour.' },
          { label: 'B', display: '1 hour', sublabel: '60 minutes', whyUnique: 'Only card equal to 60 minutes instead of 90 (or 30).' },
          { label: 'C', display: '90 minutes', sublabel: 'Minute format', whyUnique: 'Only duration greater than 60 written purely in minutes.' },
          { label: 'D', display: '1 hr 30 min', sublabel: 'Mixed units', whyUnique: 'Only card using both hours and minutes.' },
        ],
        talkQuestions: [
          'Which two cards represent the exact same amount of time?',
          'How many minutes are in D?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only time less than 1 hour.',
          'B: Only card equal to exactly 1 hour (60 min).',
          'C: Only time > 1 hour written strictly in minutes (equals D).',
          'D: Only card mixing hours and minutes.',
        ],
      },
      {
        headline: 'Four Measurement Units',
        stimulus: 'Which unit doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Inch (in.)', sublabel: 'Length', whyUnique: 'Only customary unit (others are metric).' },
          { label: 'B', display: 'Gram (g)', sublabel: 'Mass', whyUnique: 'Only unit measuring mass/weight.' },
          { label: 'C', display: 'Liter (L)', sublabel: 'Liquid volume', whyUnique: 'Only unit measuring liquid volume/capacity.' },
          { label: 'D', display: 'Kilogram (kg)', sublabel: '1,000 grams', whyUnique: 'Only unit with the kilo- (1,000×) prefix.' },
        ],
        talkQuestions: [
          'Which two units measure mass?',
          'Which unit belongs on a standard classroom ruler?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out for a clear reason!',
        revealStrategies: [
          'A (Inch): Only length unit and only customary unit.',
          'B (Gram): Only base unit without a prefix that measures mass.',
          'C (Liter): Only unit measuring liquid volume.',
          'D (Kilogram): Only unit with the kilo- prefix.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 7, '3.G.A.1, 3.MD.D.8', 'Two-Dimensional Shapes and Perimeter', {
    'mental-math': [
      {
        headline: 'Rectangle Perimeter Doubles',
        stimulus: 'Find the perimeter of a 9-cm by 6-cm index card mentally.',
        visual: { kind: 'equation-card', expression: 'P = 9 + 6 + 9 + 6', note: 'Try (9 + 6) × 2!' },
        talkQuestions: [
          'What is the semi-perimeter (one length + one width)?',
          'Why can you double 9 + 6 to get the full perimeter?',
        ],
        revealAnswer: '30 cm',
        revealStrategies: [
          '9 + 6 = 15, and double 15 is 30 cm.',
          '2 × 9 = 18 and 2 × 6 = 12; 18 + 12 = 30 cm.',
        ],
      },
      {
        headline: 'Missing Side of a Triangle',
        stimulus: 'A triangle has a perimeter of 23 inches. Two sides measure 8 inches and 9 inches. What is the third side?',
        visual: { kind: 'equation-card', expression: '8 + 9 + ? = 23', note: 'Perimeter = sum of all 3 sides' },
        talkQuestions: [
          'What is the sum of the two known sides?',
          'How much more reaches 23?',
        ],
        revealAnswer: '6 inches',
        revealStrategies: [
          '8 + 9 = 17, and 23 − 17 = 6 inches.',
          'Check: 8 + 9 + 6 = 23 inches.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Half-Perimeter Mistake',
        stimulus: 'Liam found the perimeter of a 7 ft × 4 ft rug by doing 7 + 4 = 11 ft. What did he forget?',
        visual: {
          kind: 'student-work',
          studentName: 'Liam',
          claim: 'Perimeter = 11 feet',
          steps: ['Length = 7 ft', 'Width = 4 ft', '7 + 4 = 11 ft'],
        },
        talkQuestions: [
          'How many sides does a rectangle have?',
          'Which sides did Liam leave out?',
        ],
        revealAnswer: 'The perimeter is 22 feet (7 + 4 + 7 + 4); Liam only added two of the four sides.',
        revealStrategies: [
          'A rectangle has two 7-ft sides and two 4-ft sides: 7 + 4 + 7 + 4 = 22 ft.',
          'Or double (7 + 4): 2 × 11 = 22 ft.',
        ],
      },
      {
        headline: 'Square vs. Rhombus Classification',
        stimulus: 'Ava said: "A square cannot be a rhombus because a rhombus is tilted." How would you respond?',
        visual: {
          kind: 'student-work',
          studentName: 'Ava',
          claim: 'A square is never a rhombus.',
          steps: ['Rhombus = 4 equal sides', 'Square = 4 equal sides + 4 right angles'],
        },
        talkQuestions: [
          'What is the rule for a polygon to be a rhombus?',
          'Does a square have 4 equal sides?',
        ],
        revealAnswer: 'A square IS a special rhombus because it has 4 equal sides (plus 4 right angles).',
        revealStrategies: [
          'Being tilted is not a math requirement — having 4 equal sides makes every square a rhombus.',
          'Squares are both rectangles (4 right angles) and rhombuses (4 equal sides).',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Same Area, Different Perimeters',
        stimulus: 'Look at these three rectangles that all have an area of 12 square units.',
        visual: {
          kind: 'data-table',
          headers: ['Rectangle', 'Area', 'Perimeter'],
          rows: [
            ['1 × 12', '12 sq units', '?'],
            ['2 × 6', '12 sq units', '?'],
            ['3 × 4', '12 sq units', '?'],
          ],
        },
        talkQuestions: [
          'Which shape is the "skinniest", and which is closest to a square?',
          'Which rectangle will need the longest fence around the outside?',
        ],
        revealAnswer: 'Perimeters: 1×12 → 26, 2×6 → 16, 3×4 → 14. Skinny rectangles have larger perimeters.',
        revealStrategies: [
          '1×12: 2(1 + 12) = 26; 2×6: 2(2 + 6) = 16; 3×4: 2(3 + 4) = 14.',
          'Even with identical area (12), the 1×12 rectangle has almost double the perimeter of 3×4.',
        ],
      },
      {
        headline: 'Regular Pentagon Perimeter',
        stimulus: 'A pentagon has 5 equal sides, and each side is 6 cm long. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '6 + 6 + 6 + 6 + 6', note: '5 equal sides' },
        talkQuestions: [
          'How can multiplication find the perimeter quickly?',
          'If the perimeter were 45 cm instead, how long would each side be?',
        ],
        revealAnswer: 'Perimeter = 5 × 6 = 30 cm (and for 45 cm, each side would be 45 ÷ 5 = 9 cm).',
        revealStrategies: [
          'Equal sides turn perimeter into multiplication: 5 × 6 = 30 cm.',
          'Reverse with division: 45 ÷ 5 = 9 cm per side.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Quadrilaterals',
        stimulus: 'Which quadrilateral doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Square', sublabel: '4 equal sides, 4 right angles', whyUnique: 'Only shape with BOTH 4 equal sides and 4 right angles.' },
          { label: 'B', display: 'Non-square Rectangle', sublabel: '4 right angles, unequal adjacent sides', whyUnique: 'Only shape with 4 right angles that is not a square.' },
          { label: 'C', display: 'Non-square Rhombus', sublabel: '4 equal sides, no right angles', whyUnique: 'Only shape with 4 equal sides and no right angles.' },
          { label: 'D', display: 'Trapezoid (1 pair parallel)', sublabel: '1 pair of parallel sides', whyUnique: 'Only shape that is NOT a parallelogram (only 1 pair of parallel sides).' },
        ],
        talkQuestions: [
          'Which three shapes always have 2 pairs of parallel sides?',
          'Which two shapes always have 4 right angles?',
        ],
        revealAnswer: 'Each quadrilateral A, B, C, or D has a precise geometric reason!',
        revealStrategies: [
          'A: Only regular quadrilateral (4 equal sides + 4 right angles).',
          'B: Only rectangle whose sides are not all equal.',
          'C: Only rhombus without right angles.',
          'D: Only non-parallelogram (just 1 pair of parallel sides).',
        ],
      },
      {
        headline: 'Four Shapes With Perimeter 20',
        stimulus: 'Which shape card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '5 × 5 Square', sublabel: 'Side = 5', whyUnique: 'Only square (4 equal sides of length 5; greatest area = 25).' },
          { label: 'B', display: '4 × 6 Rectangle', sublabel: 'Sides 4, 6, 4, 6', whyUnique: 'Only rectangle with area 24 (others have 25, 16, or triangle).' },
          { label: 'C', display: '2 × 8 Rectangle', sublabel: 'Sides 2, 8, 2, 8', whyUnique: 'Only rectangle with area < 20 (area = 16).' },
          { label: 'D', display: 'Triangle: 6, 7, 7', sublabel: '3 sides', whyUnique: 'Only 3-sided polygon (others are 4-sided quadrilaterals).' },
        ],
        talkQuestions: [
          'Check the perimeter of every single card first!',
          'Which card has only 3 sides?',
        ],
        revealAnswer: 'All four cards have perimeter 20, yet each one stands out!',
        revealStrategies: [
          'A: Only square (greatest area = 25).',
          'B: Only non-square rectangle with area > 20 (area = 24).',
          'C: Only rectangle with area 16.',
          'D: Only triangle (3 sides instead of 4).',
        ],
      },
    ],
  }),

  // =========================================================================
  // GRADE 4 · UNITS 1–7
  // =========================================================================
  ...buildPrompts(4, 1, '4.OA.B.4', 'Factors and Multiples', {
    'mental-math': [
      {
        headline: 'Factor Pairs of 36',
        stimulus: 'Name all the factor pairs of 36 mentally, starting from 1 × 36.',
        visual: { kind: 'equation-card', expression: '36 = ? × ?', note: 'Test 1, 2, 3, 4, 5, 6 in order!' },
        talkQuestions: [
          'How do you know when you can stop testing larger numbers?',
          'Is 36 a prime or composite number?',
        ],
        revealAnswer: '5 factor pairs: 1×36, 2×18, 3×12, 4×9, 6×6 (9 factors total).',
        revealStrategies: [
          'Test 1 through 6: 1×36, 2×18, 3×12, 4×9, skip 5, 6×6 (stop at 6 because 6 × 6 = 36).',
          'Because 36 has more than 2 factors, it is composite (and a square number).',
        ],
      },
      {
        headline: 'Common Multiples of 4 and 6',
        stimulus: 'Find the first two nonzero multiples that 4 and 6 share.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 24,
          stepLabel: 'Skip count by 4s and 6s',
          markers: [
            { pos: 0, label: '0' },
            { pos: 6, label: '6' },
            { pos: 8, label: '8' },
            { pos: 12, label: '12' },
            { pos: 18, label: '18' },
            { pos: 24, label: '24' },
          ],
        },
        talkQuestions: [
          'Why can’t 18 be a multiple of 4?',
          'Once you find the first common multiple, how do you find the next one?',
        ],
        revealAnswer: '12 and 24',
        revealStrategies: [
          'Multiples of 6: 6 (no), 12 (yes, 4×3=12), 18 (no), 24 (yes, 4×6=24).',
          'Every multiple of 12 is automatically a multiple of both 4 and 6.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Odd Means Prime? Check 9 and 15!',
        stimulus: 'Marcus claimed: "21 is prime because it is an odd number." Prove why Marcus is wrong.',
        visual: {
          kind: 'student-work',
          studentName: 'Marcus',
          claim: '21 is prime.',
          steps: ['21 is not divisible by 2', 'So 21 has no other factors?'],
        },
        talkQuestions: [
          'What does it take for a number to be prime?',
          'Besides 1 × 21, what other rectangle has an area of 21?',
        ],
        revealAnswer: '21 is composite because 3 × 7 = 21 (its factors are 1, 3, 7, and 21).',
        revealStrategies: [
          'Odd numbers can still have odd factors like 3 or 7: 3 × 7 = 21.',
          'Also, 2 is an even number that IS prime (factors 1 and 2 only).',
        ],
      },
      {
        headline: 'Factor vs. Multiple Confusion',
        stimulus: 'Sienna wrote: "24 is a factor of 6 because 24 ÷ 6 = 4." Spot the vocabulary mix-up.',
        visual: {
          kind: 'student-work',
          studentName: 'Sienna',
          claim: '24 is a factor of 6.',
          steps: ['6 × 4 = 24', '24 ÷ 6 = 4'],
        },
        talkQuestions: [
          'Are factors of 6 smaller/equal to 6, or larger than 6?',
          'Complete both true sentences: "6 is a ___ of 24" and "24 is a ___ of 6."',
        ],
        revealAnswer: '24 is a MULTIPLE of 6, and 6 is a FACTOR of 24.',
        revealStrategies: [
          'Factors of 6 are 1, 2, 3, 6 (≤ 6). Multiples of 6 are 6, 12, 18, 24, ... (≥ 6).',
          'Since 6 × 4 = 24, 6 is a factor of 24 and 24 is a multiple of 6.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Rectangle Counts for 11 vs. 12',
        stimulus: 'Compare the whole-number rectangles you can build with 11 tiles vs. 12 tiles.',
        visual: {
          kind: 'data-table',
          headers: ['Tiles', 'Possible Rectangles', 'Prime or Composite?'],
          rows: [
            ['11', '1 × 11 only', '?'],
            ['12', '1 × 12, 2 × 6, 3 × 4', '?'],
          ],
        },
        talkQuestions: [
          'Why can 11 tiles only form a single skinny 1 × 11 rectangle?',
          'What other numbers between 10 and 20 make only 1 rectangle?',
        ],
        revealAnswer: '11 is prime (1 rectangle, 2 factors); 12 is composite (3 rectangles, 6 factors).',
        revealStrategies: [
          'Prime numbers (like 11, 13, 17, 19) form only 1 × n rectangles.',
          'Composite numbers (like 12) form two or more distinct rectangles.',
        ],
      },
      {
        headline: 'Mystery Number Clues',
        stimulus: 'A secret number between 1 and 30 is a multiple of 5, a factor of 40, and even. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: 'Multiple of 5  ·  Factor of 40  ·  Even  ·  ≤ 30', note: 'Narrow down the candidates!' },
        talkQuestions: [
          'Which multiples of 5 under 30 are even?',
          'Which of those divide 40 evenly?',
        ],
        revealAnswer: '10 and 20 both satisfy all four clues!',
        revealStrategies: [
          'Even multiples of 5 under 30: 10, 20, 30.',
          'Factors of 40 from that list: 10 (40÷10=4) and 20 (40÷20=2).',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers: 2, 9, 15, 17',
        stimulus: 'Which number doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '2', sublabel: 'Factors: 1, 2', whyUnique: 'Only even number (and the only even prime).' },
          { label: 'B', display: '9', sublabel: 'Factors: 1, 3, 9', whyUnique: 'Only square number (3 × 3) and only single-digit composite.' },
          { label: 'C', display: '15', sublabel: 'Factors: 1, 3, 5, 15', whyUnique: 'Only multiple of 5.' },
          { label: 'D', display: '17', sublabel: 'Factors: 1, 17', whyUnique: 'Only two-digit prime number (and not a multiple of 2, 3, or 5).' },
        ],
        talkQuestions: [
          'Which two numbers are prime, and which two are composite?',
          'Which number has an odd number of factors (3 factors)?',
        ],
        revealAnswer: 'Each number 2, 9, 15, or 17 has a strong reason!',
        revealStrategies: [
          '2: Only even number.',
          '9: Only square number (3 factors: 1, 3, 9).',
          '15: Only multiple of 5.',
          '17: Only two-digit prime number.',
        ],
      },
      {
        headline: 'Four Factor Lists',
        stimulus: 'Which factor list doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1, 2, 4, 8', sublabel: 'Factors of 8', whyUnique: 'Only list for a single-digit number (8).' },
          { label: 'B', display: '1, 13', sublabel: 'Factors of 13', whyUnique: 'Only list for a prime number (only 2 factors).' },
          { label: 'C', display: '1, 2, 3, 6, 9, 18', sublabel: 'Factors of 18', whyUnique: 'Only list containing multiples of 3.' },
          { label: 'D', display: '1, 2, 4, 8, 16', sublabel: 'Factors of 16', whyUnique: 'Only list with an odd count of factors (5 factors, square number 16).' },
        ],
        talkQuestions: [
          'What number does each list belong to?',
          'Which lists contain only powers of 2?',
        ],
        revealAnswer: 'Every factor list A, B, C, or D can be justified!',
        revealStrategies: [
          'A (8): Only number under 10.',
          'B (13): Only prime number.',
          'C (18): Only list with odd prime factor 3.',
          'D (16): Only square number (odd number of total factors: 5).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 2, '4.NF.A.1–2', 'Fraction Equivalence and Comparison', {
    'mental-math': [
      {
        headline: 'Benchmark to 1/2',
        stimulus: 'Compare 5/12 and 4/7 mentally using 1/2 as a benchmark.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: 'Compare to 1/2 benchmark',
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.5, label: '1/2', highlight: true },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          'How many twelfths equal 1/2?',
          'How many sevenths equal 1/2?',
        ],
        revealAnswer: '4/7 > 5/12 (because 5/12 < 1/2 and 4/7 > 1/2).',
        revealStrategies: [
          'Half of 12 is 6, so 5/12 is less than 6/12 (1/2).',
          'Half of 7 is 3.5, so 4/7 is greater than 1/2 → 4/7 > 5/12.',
        ],
      },
      {
        headline: 'Generate Equivalent Fractions',
        stimulus: 'Find the missing numerator: 3/5 = ?/20.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '3/5', num: 3, den: 5, tone: 'indigo' },
            { label: '?/20', num: 12, den: 20, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'Each fifth is partitioned into how many equal parts to make twentieths?',
          'Why must you multiply both numerator and denominator by the same number?',
        ],
        revealAnswer: '12 (so 3/5 = 12/20)',
        revealStrategies: [
          '5 × 4 = 20, so multiply 3 × 4 = 12 → 12/20.',
          'Multiplying by 4/4 equals multiplying by 1 whole, keeping the value unchanged.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Same Number to Top & Bottom',
        stimulus: 'Ben tried to make an equivalent fraction for 2/3 and wrote 5/6. What mistake did Ben make?',
        visual: {
          kind: 'student-work',
          studentName: 'Ben',
          claim: '2/3 = 5/6',
          steps: ['2 + 3 = 5', '3 + 3 = 6', 'So 2/3 = 5/6'],
        },
        talkQuestions: [
          'Are 2/3 and 5/6 the same distance from 1 whole?',
          'Should you ADD or MULTIPLY numerator and denominator to keep fractions equivalent?',
        ],
        revealAnswer: '2/3 = 4/6 (not 5/6); equivalent fractions scale by multiplying, not adding.',
        revealStrategies: [
          '2/3 = (2×2)/(3×2) = 4/6. Adding 3 to top and bottom changes the value (4/6 ≠ 5/6).',
          'Check distance from 1: 2/3 is 1/3 away from 1, whereas 5/6 is only 1/6 away from 1.',
        ],
      },
      {
        headline: 'Distance From 1 Whole Trap',
        stimulus: 'Zoe said: "3/4 > 5/6 because fourths are bigger than sixths." Check her reasoning!',
        visual: {
          kind: 'student-work',
          studentName: 'Zoe',
          claim: '3/4 > 5/6',
          steps: ['1/4 > 1/6', 'Both are 1 piece away from 1 whole'],
        },
        talkQuestions: [
          'Wait — if 1/4 is a BIGGER missing piece from 1 whole than 1/6, which fraction is CLOSER to 1?',
          'Compare using 12ths to double-check!',
        ],
        revealAnswer: '5/6 > 3/4 (5/6 is only 1/6 short of 1, while 3/4 is a larger 1/4 short of 1).',
        revealStrategies: [
          'Missing piece from 1 whole: 1/6 < 1/4, so 5/6 is closer to 1 whole than 3/4.',
          'Common denominator 12: 3/4 = 9/12 and 5/6 = 10/12 → 10/12 > 9/12.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Equivalence Chain From 2/3',
        stimulus: 'Look at the pattern in these equivalent fractions. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Fraction', 'Scale Factor from 2/3', 'Decimal / Benchmark'],
          rows: [
            ['2/3', '× 1', '> 1/2'],
            ['4/6', '× 2', '> 1/2'],
            ['6/9', '× 3', '> 1/2'],
            ['?/15', '× 5', '> 1/2'],
          ],
        },
        talkQuestions: [
          'How do all the numerators change as you move down the table?',
          'What numerator matches denominator 15?',
        ],
        revealAnswer: '10/15 (2 × 5 = 10 and 3 × 5 = 15); every fraction stays greater than 1/2.',
        revealStrategies: [
          'Scale 2/3 by 5/5: (2×5)/(3×5) = 10/15.',
          'Notice numerators increase by 2 each step while denominators increase by 3.',
        ],
      },
      {
        headline: 'Bars Around 1/2',
        stimulus: 'Look at these three fraction bars side by side. What do you notice and wonder?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '4/10', num: 4, den: 10, tone: 'rose' },
            { label: '1/2', num: 1, den: 2, tone: 'indigo' },
            { label: '5/8', num: 5, den: 8, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'How far is 4/10 below 1/2? How far is 5/8 above 1/2?',
          'Can you name a fraction that sits between 4/10 and 1/2?',
        ],
        revealAnswer: '4/10 < 1/2 < 5/8 (4/10 is 1/10 below 1/2; 5/8 is 1/8 above 1/2).',
        revealStrategies: [
          '1/2 = 5/10, so 4/10 is 1/10 less than 1/2.',
          '1/2 = 4/8, so 5/8 is 1/8 greater than 1/2.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Fractions to Compare',
        stimulus: 'Which fraction doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3/6', sublabel: 'Sixths', whyUnique: 'Only fraction equal to 1/2.' },
          { label: 'B', display: '2/5', sublabel: 'Fifths', whyUnique: 'Only fraction less than 1/2.' },
          { label: 'C', display: '5/8', sublabel: 'Eighths', whyUnique: 'Only fraction greater than 1/2 (and less than 1).' },
          { label: 'D', display: '6/6', sublabel: 'Sixths', whyUnique: 'Only fraction equal to 1 whole.' },
        ],
        talkQuestions: [
          'Sort the four cards against the benchmarks 0, 1/2, and 1!',
          'Which two share the same denominator?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (3/6): Only one equal to 1/2.',
          'B (2/5): Only one < 1/2.',
          'C (5/8): Only one strictly between 1/2 and 1.',
          'D (6/6): Only one equal to 1 whole.',
        ],
      },
      {
        headline: 'Four Fraction Expressions',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3/4', sublabel: 'Fourths', whyUnique: 'Only fraction in simplest form (cannot divide top & bottom by a common factor > 1).' },
          { label: 'B', display: '6/8', sublabel: 'Eighths', whyUnique: 'Only fraction with denominator 8.' },
          { label: 'C', display: '9/12', sublabel: 'Twelfths', whyUnique: 'Only fraction with an odd numerator > 3.' },
          { label: 'D', display: '6/10', sublabel: 'Tenths', whyUnique: 'Only fraction NOT equivalent to 3/4 (equals 3/5).' },
        ],
        talkQuestions: [
          'Which three cards are equivalent?',
          'Which card has already been reduced to lowest terms?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid math distinction!',
        revealStrategies: [
          'A (3/4): Only fraction in simplest form.',
          'B (6/8): Only fraction with denominator 8.',
          'C (9/12): Only fraction with a two-digit denominator ending in 2 (and odd numerator 9).',
          'D (6/10): Only fraction not equal to 3/4 (it equals 3/5).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 3, '4.NF.B.3–4', 'Extending Operations to Fractions', {
    'mental-math': [
      {
        headline: 'Make 1 Whole With Like Fractions',
        stimulus: 'Add mentally: 5/8 + 7/8 + 3/8.',
        visual: { kind: 'equation-card', expression: '5/8 + 7/8 + 3/8 = ?', note: 'Look for two fractions that make 8/8!' },
        talkQuestions: [
          'Which two fractions combine cleanly to make 1 whole (8/8)?',
          'How do you write the total as a mixed number?',
        ],
        revealAnswer: '15/8 or 1 7/8',
        revealStrategies: [
          'Group 5/8 + 3/8 = 8/8 = 1 whole, then add 7/8 → 1 7/8.',
          'Add numerators: 5 + 7 + 3 = 15 eighths = 15/8 = 1 7/8.',
        ],
      },
      {
        headline: 'Whole × Unit-Multiple Fraction',
        stimulus: 'A recipe uses 3/4 cup of oats per batch. How much oats do 5 batches need?',
        visual: { kind: 'equation-card', expression: '5 × 3/4 = ?', note: 'Think: 5 groups of 3 fourths' },
        talkQuestions: [
          'How many fourths are in 5 × 3/4?',
          'How many whole cups can you pack out of those fourths?',
        ],
        revealAnswer: '15/4 cups or 3 3/4 cups',
        revealStrategies: [
          '5 × 3 fourths = 15 fourths = 15/4.',
          '12/4 = 3 wholes with 3/4 left over → 3 3/4 cups.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Denominators Trap',
        stimulus: 'Kai added 2/5 + 2/5 and wrote 4/10. Explain why 4/10 cannot be right.',
        visual: {
          kind: 'student-work',
          studentName: 'Kai',
          claim: '2/5 + 2/5 = 4/10',
          steps: ['Tops: 2 + 2 = 4', 'Bottoms: 5 + 5 = 10'],
        },
        talkQuestions: [
          'Wait — 4/10 is LESS than 1/2, and 2/5 + 2/5 is almost 1 whole! What happened?',
          'When adding fifths + fifths, what size pieces do you still have?',
        ],
        revealAnswer: '2/5 + 2/5 = 4/5 (keep the denominator 5; never add denominators).',
        revealStrategies: [
          '2 fifths + 2 fifths = 4 fifths (4/5), just like 2 apples + 2 apples = 4 apples.',
          '4/10 simplifies to 2/5 — adding 2/5 + 2/5 cannot stay 2/5!',
        ],
      },
      {
        headline: 'Mixed Number Regrouping Error',
        stimulus: 'Nora solved 3 1/4 − 1 3/4 and got 2 2/4. Check Nora’s fraction subtraction!',
        visual: {
          kind: 'student-work',
          studentName: 'Nora',
          claim: '3 1/4 − 1 3/4 = 2 2/4',
          steps: ['Wholes: 3 − 1 = 2', 'Fractions: 3/4 − 1/4 = 2/4'],
        },
        talkQuestions: [
          'Why did Nora subtract 3/4 − 1/4 instead of 1/4 − 3/4?',
          'If you trade 1 whole from 3 into 4/4, what does 3 1/4 become?',
        ],
        revealAnswer: '1 2/4 (or 1 1/2); Nora flipped the fractions instead of regrouping 1 whole.',
        revealStrategies: [
          'Regroup 3 1/4 = 2 5/4. Then 2 5/4 − 1 3/4 = 1 2/4 (1 1/2).',
          'Count up from 1 3/4: +1/4 reaches 2, +1 1/4 reaches 3 1/4 → 1 2/4.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Repeated Fraction Sums',
        stimulus: 'Look at this table of 2/3-mile laps. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Laps', 'Repeated Sum', 'Product (Laps × 2/3)', 'Mixed Number'],
          rows: [
            ['1', '2/3', '1 × 2/3', '2/3 mi'],
            ['2', '2/3 + 2/3', '2 × 2/3', '1 1/3 mi'],
            ['3', '2/3 + 2/3 + 2/3', '3 × 2/3', '2 mi'],
            ['6', 'six 2/3s', '6 × 2/3', '?'],
          ],
        },
        talkQuestions: [
          'Every 3 laps make how many whole miles?',
          'What goes in the ? cell for 6 laps?',
        ],
        revealAnswer: '4 miles (12/3 = 4).',
        revealStrategies: [
          '6 × 2/3 = 12/3 = 4 miles.',
          'Since 3 laps = 2 miles, 6 laps (double 3) = 4 miles.',
        ],
      },
      {
        headline: 'Decomposing 7/6',
        stimulus: 'Look at these three fraction bars that each total 7/6.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '6/6 + 1/6', num: 7, den: 6, tone: 'amber', splitAt: 6 },
            { label: '5/6 + 2/6', num: 7, den: 6, tone: 'teal', splitAt: 5 },
            { label: '4/6 + 3/6', num: 7, den: 6, tone: 'indigo', splitAt: 4 },
          ],
        },
        talkQuestions: [
          'Why is 6/6 + 1/6 helpful for writing 7/6 as a mixed number?',
          'How do all three bars equal 7/6 even though they are split differently?',
        ],
        revealAnswer: '7/6 = 1 1/6 (6/6 + 1/6 = 5/6 + 2/6 = 4/6 + 3/6 = 7/6).',
        revealStrategies: [
          'Pull out 1 whole (6/6): 6/6 + 1/6 = 1 1/6.',
          'All splits of 7/6 keep the denominator 6 and numerators summing to 7.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Sums & Products',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 × 2/5', sublabel: 'Whole × fraction', whyUnique: 'Only multiplication expression.' },
          { label: 'B', display: '2/5 + 2/5 + 2/5', sublabel: 'Unit-like sum', whyUnique: 'Only 3-term addition expression.' },
          { label: 'C', display: '1 1/5', sublabel: 'Mixed number', whyUnique: 'Only mixed number.' },
          { label: 'D', display: '4/5 + 1/5', sublabel: 'Sum to 1 whole', whyUnique: 'Only card equal to 1 whole (5/5) instead of 6/5.' },
        ],
        talkQuestions: [
          'Which three cards equal 6/5 (1 1/5)?',
          'Which card uses multiplication?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only multiplication expression.',
          'B: Only repeated addition of three equal fractions.',
          'C: Only single mixed number.',
          'D: Only value equal to 1 whole instead of 1 1/5.',
        ],
      },
      {
        headline: 'Four Fractions Around 1 Whole',
        stimulus: 'Which value doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1 3/4', sublabel: 'Mixed number', whyUnique: 'Only mixed number written with a whole part.' },
          { label: 'B', display: '7/4', sublabel: 'Fourths > 1', whyUnique: 'Only improper fraction with denominator 4.' },
          { label: 'C', display: '14/8', sublabel: 'Eighths > 1', whyUnique: 'Only fraction with denominator 8.' },
          { label: 'D', display: '5/4', sublabel: 'Fourths > 1', whyUnique: 'Only card NOT equal to 1 3/4 (equals 1 1/4).' },
        ],
        talkQuestions: [
          'Which three cards are all equivalent to 1 3/4?',
          'Which card is smaller than the other three?',
        ],
        revealAnswer: 'A, B, C, or D each has a clear reason!',
        revealStrategies: [
          'A: Only mixed number.',
          'B: Only fraction > 1 written in fourths that equals 1 3/4.',
          'C: Only fraction with denominator 8.',
          'D: Only value not equal to 1 3/4 (it equals 1 1/4).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 4, '4.NBT.A, 4.NF.C', 'From Hundredths to Hundred Thousands', {
    'mental-math': [
      {
        headline: 'Ten Times Greater Place Value',
        stimulus: 'Compare the value of the digit 6 in 64,200 and in 46,200.',
        visual: { kind: 'equation-card', expression: '64,200  vs.  46,200', note: 'Look at the 6 in each number!' },
        talkQuestions: [
          'What is the value of the 6 in 64,200? And in 46,200?',
          'How many times greater is 60,000 than 6,000?',
        ],
        revealAnswer: '60,000 is 10 times as great as 6,000.',
        revealStrategies: [
          'In 64,200, 6 is in the ten-thousands place (60,000). In 46,200, 6 is in the thousands place (6,000).',
          'Moving one column left multiplies a digit’s value by 10.',
        ],
      },
      {
        headline: 'Tenths + Hundredths Sum',
        stimulus: 'Add mentally: 4/10 + 37/100.',
        visual: { kind: 'decimal-grid', shadedHundredths: 40, secondaryHundredths: 37, caption: '4 tenths (40 hundredths) + 37 hundredths' },
        talkQuestions: [
          'How many hundredths equal 4/10?',
          'What is the sum both as a fraction and as a decimal?',
        ],
        revealAnswer: '77/100 (or 0.77)',
        revealStrategies: [
          'Convert 4/10 = 40/100, then 40/100 + 37/100 = 77/100.',
          'On the 10×10 grid, 4 full columns (40) + 37 squares = 77 hundredths = 0.77.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Decimal Length Trap (0.4 vs. 0.38)',
        stimulus: 'Mason compared 0.4 and 0.38 and wrote: "0.38 > 0.4 because 38 > 4." Spot the error.',
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: 40,
          secondaryHundredths: 38,
          mode: 'compare',
          caption: 'Left grid: 0.4 (4 full columns) · Right grid: 0.38',
        },
        talkQuestions: [
          'Why can’t you compare 4 tenths and 38 hundredths as whole numbers 4 and 38?',
          'How many hundredths equal 0.4?',
        ],
        revealAnswer: '0.4 > 0.38 because 0.4 = 0.40 (40 hundredths > 38 hundredths).',
        revealStrategies: [
          'Write both to hundredths: 0.4 = 0.40 (40 hundredths), and 40 > 38.',
          'Look at the tenths digit first: 4 tenths > 3 tenths.',
        ],
      },
      {
        headline: 'Zero Placeholder Missing in Expanded Form',
        stimulus: 'Lila wrote "fifty thousand, four hundred eight" as 5,408. What place did Lila skip?',
        visual: {
          kind: 'student-work',
          studentName: 'Lila',
          claim: '50,000 + 400 + 8 = 5,408',
          steps: ['5 ten-thousands?', '4 hundreds, 0 tens, 8 ones'],
        },
        talkQuestions: [
          'Which place sits between ten-thousands and hundreds?',
          'How does a 0 in the thousands place fix the number?',
        ],
        revealAnswer: '50,408 (Lila left out the 0 in the thousands place).',
        revealStrategies: [
          '50,000 + 0 + 400 + 0 + 8 = 50,408.',
          'Without the thousands zero, the 5 drops from ten-thousands to thousands.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Multi-Place Rounding Table',
        stimulus: 'Observe how 248,619 rounds to three different places.',
        visual: {
          kind: 'data-table',
          headers: ['Round 248,619 to Nearest...', 'Rounded Value'],
          rows: [
            ['Hundred Thousand', '200,000'],
            ['Ten Thousand', '250,000'],
            ['Thousand', '?'],
          ],
        },
        talkQuestions: [
          'Why did rounding to hundred thousands go down to 200,000 while ten thousands went up to 250,000?',
          'What number completes the Nearest Thousand row?',
        ],
        revealAnswer: '249,000 (because 619 ≥ 500, so 248,619 rounds up to 249,000).',
        revealStrategies: [
          'Look at the hundreds digit (6): since 6 ≥ 5, round 248 thousands up to 249,000.',
          '248,619 is 619 above 248,000 and only 381 below 249,000.',
        ],
      },
      {
        headline: 'Shaded 10×10 Grid',
        stimulus: 'Look at this 10×10 hundredths grid. What fractions and decimals do you notice and wonder?',
        visual: { kind: 'decimal-grid', shadedHundredths: 65, caption: '6 full columns + 5 extra squares shaded' },
        talkQuestions: [
          'How many full tenths (columns) are shaded, and how many extra hundredths?',
          'How much of the grid is still UNSHADED?',
        ],
        revealAnswer: '0.65 (65/100 or 6/10 + 5/100) shaded; 0.35 (35/100) unshaded.',
        revealStrategies: [
          '6 tenths + 5 hundredths = 65 hundredths = 0.65.',
          'Unshaded: 1.00 − 0.65 = 0.35 (35/100).',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Forms of Numbers',
        stimulus: 'Which representation doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '0.7', sublabel: 'Decimal', whyUnique: 'Only card written in tenths/decimal form.' },
          { label: 'B', display: '70/100', sublabel: 'Hundredths fraction', whyUnique: 'Only card written as a fraction with denominator 100.' },
          { label: 'C', display: '7/10', sublabel: 'Tenths fraction', whyUnique: 'Only fraction with denominator 10.' },
          { label: 'D', display: '0.07', sublabel: 'Seven hundredths', whyUnique: 'Only value NOT equal to seven tenths (it equals 7/100).' },
        ],
        talkQuestions: [
          'Which three cards all show the exact same amount on a 10×10 grid?',
          'How much larger is A than D?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (0.7): Only decimal equal to 7 tenths.',
          'B (70/100): Only fraction with denominator 100.',
          'C (7/10): Only fraction in tenths.',
          'D (0.07): Only value equal to 7/100 instead of 7/10 (10× smaller).',
        ],
      },
      {
        headline: 'Four Large Whole Numbers',
        stimulus: 'Which number doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '40,500', sublabel: '5 digits', whyUnique: 'Only number with 5 digits (< 100,000).' },
          { label: 'B', display: '405,000', sublabel: '6 digits', whyUnique: 'Only number with a 5 in the thousands place.' },
          { label: 'C', display: '450,000', sublabel: '6 digits', whyUnique: 'Only number that rounds to 500,000 (nearest hundred thousand).' },
          { label: 'D', display: '400,500', sublabel: '6 digits', whyUnique: 'Only 6-digit number with 5 in the hundreds place.' },
        ],
        talkQuestions: [
          'What is the place value of the digit 5 in each number?',
          'Which number is 10 times as great as A?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out!',
        revealStrategies: [
          'A (40,500): Only 5-digit number.',
          'B (405,000): Only 6-digit number equal to 10 × 40,500.',
          'C (450,000): Only number ≥ 450,000 (rounds up to 500,000).',
          'D (400,500): Only 6-digit number with 5 in the hundreds place.',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 5, '4.OA.A, 4.MD.A', 'Multiplicative Comparison and Measurement', {
    'mental-math': [
      {
        headline: '"Times as Many" Mental Model',
        stimulus: 'A bike trail is 6 miles long. A hiking trail is 4 times as long. How long is the hiking trail?',
        visual: { kind: 'equation-card', expression: '4 × 6 miles = ?', note: '4 equal bars of 6 miles' },
        talkQuestions: [
          'Why does "4 times as long" use multiplication instead of + 4?',
          'How much longer is the hiking trail than the bike trail?',
        ],
        revealAnswer: '24 miles (which is 18 miles longer than the bike trail).',
        revealStrategies: [
          '4 equal copies of 6 miles: 4 × 6 = 24 miles.',
          'Difference in length: 24 − 6 = 18 miles.',
        ],
      },
      {
        headline: 'Kilometers to Meters Mental Shift',
        stimulus: 'A race is 5 kilometers long. How many meters is 5 kilometers?',
        visual: { kind: 'equation-card', expression: '5 km = ? m', note: '1 km = 1,000 m' },
        talkQuestions: [
          'Do you expect a LARGER or SMALLER number when converting km to m?',
          'What about 5 and a half kilometers (5.5 km)?',
        ],
        revealAnswer: '5,000 meters (and 5.5 km = 5,500 meters).',
        revealStrategies: [
          'Each kilometer holds 1,000 meters: 5 × 1,000 = 5,000 m.',
          'Half a kilometer is 500 m, so 5.5 km = 5,500 m.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Additive vs. Multiplicative Comparison',
        stimulus: 'Leo read: "36 stickers is 4 times as many as Maya’s stickers." Leo said Maya has 32 stickers. Fix Leo’s error!',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: 'Maya has 32 stickers.',
          steps: ['36 is 4 times Maya', '36 − 4 = 32'],
        },
        talkQuestions: [
          'If Maya had 32 stickers, what would 4 times as many be?',
          'What operation reverses "4 times as many"?',
        ],
        revealAnswer: 'Maya has 9 stickers (36 ÷ 4 = 9; 4 × 9 = 36).',
        revealStrategies: [
          '"4 times as many" means 4 × ? = 36, not ? + 4 = 36.',
          'Divide 36 into 4 equal parts: 36 ÷ 4 = 9 stickers.',
        ],
      },
      {
        headline: 'Wrong Direction Measurement Conversion',
        stimulus: 'Tara converted 4 feet into inches and wrote 40 inches. Spot her ruler error.',
        visual: {
          kind: 'student-work',
          studentName: 'Tara',
          claim: '4 feet = 40 inches',
          steps: ['1 foot = 10 inches?', '4 × 10 = 40'],
        },
        talkQuestions: [
          'How many inches are actually in 1 foot?',
          'How does knowing 4 × 10 = 40 help you find 4 × 12?',
        ],
        revealAnswer: '48 inches (1 foot = 12 inches, not 10 inches; 4 × 12 = 48).',
        revealStrategies: [
          'Multiply 4 × 12 = (4 × 10) + (4 × 2) = 40 + 8 = 48 inches.',
          'Metric units use 10s/100s/1,000s, while customary feet-to-inches uses 12.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Pounds & Ounces Conversion Table',
        stimulus: 'Study this conversion table (1 pound = 16 ounces). What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Pounds (lb)', 'Ounces (oz)'],
          rows: [
            ['1 lb', '16 oz'],
            ['2 lb', '32 oz'],
            ['3 lb', '48 oz'],
            ['5 lb', '?'],
          ],
        },
        talkQuestions: [
          'How does the ounces column grow each time pounds increase by 1?',
          'How can you use the 2 lb and 3 lb rows to find 5 lb?',
        ],
        revealAnswer: '5 lb = 80 oz (5 × 16 = 80, or 32 + 48 = 80).',
        revealStrategies: [
          'Add 2 lb + 3 lb: 32 + 48 = 80 oz.',
          'Half of 10 lb (160 oz) is 5 lb = 80 oz.',
        ],
      },
      {
        headline: 'Tape Diagram Comparison',
        stimulus: 'Blue ribbon is 8 cm. Red ribbon is 5 times as long as blue ribbon. What do you notice and wonder?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: 'Blue (8 cm)', num: 1, den: 5, tone: 'indigo' },
            { label: 'Red (5 × 8 cm)', num: 5, den: 5, tone: 'rose' },
          ],
        },
        talkQuestions: [
          'How many blue pieces fit end-to-end along the red ribbon?',
          'What is the combined length of BOTH ribbons?',
        ],
        revealAnswer: 'Red ribbon is 40 cm (5 × 8); both ribbons together equal 48 cm (6 × 8).',
        revealStrategies: [
          'Red = 5 × 8 = 40 cm.',
          'Combined = 1 copy + 5 copies = 6 copies of 8 cm = 48 cm.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Lengths',
        stimulus: 'Which length doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 feet', sublabel: 'Customary feet', whyUnique: 'Only measurement written in feet.' },
          { label: 'B', display: '36 inches', sublabel: 'Customary inches', whyUnique: 'Only customary measurement written in inches.' },
          { label: 'C', display: '1 yard', sublabel: 'Customary yard', whyUnique: 'Only measurement with a value of 1.' },
          { label: 'D', display: '100 cm', sublabel: 'Metric centimeters', whyUnique: 'Only metric measurement — and NOT equal to 3 feet / 1 yard!' },
        ],
        talkQuestions: [
          'Which three lengths are exactly equal to each other?',
          'Which length belongs to the metric system?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (3 ft), B (36 in.), and C (1 yd) all represent the exact same length in different units.',
          'D (100 cm = 1 meter) is the only metric unit and is slightly longer than 1 yard.',
        ],
      },
      {
        headline: 'Four Comparison Statements',
        stimulus: 'Which comparison card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '24 = 4 × 6', sublabel: 'Multiplicative equation', whyUnique: 'Only multiplicative equation for 24.' },
          { label: 'B', display: '24 is 4 times 6', sublabel: 'Word comparison', whyUnique: 'Only card written in words.' },
          { label: 'C', display: '4 + 6 = 10', sublabel: 'Additive sum', whyUnique: 'Only addition statement (not comparing 24 and 6).' },
          { label: 'D', display: '24 ÷ 6 = 4', sublabel: 'Division comparison', whyUnique: 'Only division equation.' },
        ],
        talkQuestions: [
          'Which three cards describe the multiplicative relationship between 24, 6, and 4?',
          'Why doesn’t C match the others?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only multiplication equation.',
          'B: Only verbal statement.',
          'C: Only addition statement (does not connect 24, 4, and 6).',
          'D: Only division equation.',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 6, '4.NBT.B.5–6', 'Multiplying and Dividing Multi-Digit Numbers', {
    'mental-math': [
      {
        headline: '4-Digit × 1-Digit Partial Products',
        stimulus: 'Multiply 2,040 × 3 mentally.',
        visual: { kind: 'equation-card', expression: '2,040 × 3 = ?', note: 'Break into 2,000 + 40!' },
        talkQuestions: [
          'What is 2,000 × 3?',
          'What is 40 × 3, and how do they combine?',
        ],
        revealAnswer: '6,120',
        revealStrategies: [
          '(2,000 × 3) + (40 × 3) = 6,000 + 120 = 6,120.',
          'Double-check: 204 × 3 = 612, then × 10 = 6,120.',
        ],
      },
      {
        headline: '1-Digit Division With Friendly Chunks',
        stimulus: 'Divide 428 ÷ 4 mentally.',
        visual: { kind: 'equation-card', expression: '428 ÷ 4 = ?', note: 'Split 428 into 400 + 28' },
        talkQuestions: [
          'What is 400 ÷ 4?',
          'What is 28 ÷ 4, and what goes in the tens place?',
        ],
        revealAnswer: '107',
        revealStrategies: [
          '(400 ÷ 4) + (28 ÷ 4) = 100 + 7 = 107.',
          'Watch the zero in the tens place: 2 tens cannot give a full 4, so tens digit is 0.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Missing Two Partial Products in 2×2',
        stimulus: 'Eli multiplied 34 × 25 by doing (30 × 20) + (4 × 5) = 620. What two boxes did Eli forget?',
        visual: {
          kind: 'student-work',
          studentName: 'Eli',
          claim: '34 × 25 = 620',
          steps: ['30 × 20 = 600', '4 × 5 = 20', '600 + 20 = 620'],
        },
        talkQuestions: [
          'An area model for (30 + 4) × (20 + 5) has how many boxes?',
          'Which two cross-products did Eli leave out?',
        ],
        revealAnswer: '34 × 25 = 850 (Eli missed 30 × 5 = 150 and 4 × 20 = 80, which add 230).',
        revealStrategies: [
          'All 4 boxes: 600 + 150 + 80 + 20 = 850.',
          'Mental check: 25 × 4 = 100, and 34 = 32 + 2 → 800 + 50 = 850.',
        ],
      },
      {
        headline: 'Skipped Zero in Quotient',
        stimulus: 'Amara divided 618 ÷ 6 and wrote 13. Check with multiplication!',
        visual: {
          kind: 'student-work',
          studentName: 'Amara',
          claim: '618 ÷ 6 = 13',
          steps: ['6 ÷ 6 = 1', '18 ÷ 6 = 3', 'Put 1 and 3 together → 13'],
        },
        talkQuestions: [
          'Estimate first: is 618 ÷ 6 close to 10 or close to 100?',
          'Why does 1 hundred need a 0 placeholder in the tens place?',
        ],
        revealAnswer: '618 ÷ 6 = 103 (not 13), because 6 × 100 = 600 and 6 × 3 = 18.',
        revealStrategies: [
          'Estimate: 600 ÷ 6 = 100, so 13 is way too small (6 × 13 = 78).',
          '618 = 600 + 18 → 100 + 3 = 103.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Halving & Doubling Multiplication',
        stimulus: 'Look at how each product stays balanced in this table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Transformation', 'Product'],
          rows: [
            ['18 × 5', 'Original', '90'],
            ['9 × 10', 'Half of 18, Double 5', '90'],
            ['24 × 5', 'Original', '?'],
            ['12 × 10', 'Half of 24, Double 5', '?'],
          ],
        },
        talkQuestions: [
          'Why does halving one factor and doubling the other keep the area the same?',
          'What number completes the bottom two rows?',
        ],
        revealAnswer: '24 × 5 = 12 × 10 = 120.',
        revealStrategies: [
          'Halve 24 to 12 and double 5 to 10 → 12 × 10 = 120.',
          'Check: (20 × 5) + (4 × 5) = 100 + 20 = 120.',
        ],
      },
      {
        headline: 'Remainder Check in Box Division',
        stimulus: 'Look at 157 ÷ 5 = 31 R 2 and 159 ÷ 5 = 31 R 4. What happens at 160 ÷ 5?',
        visual: { kind: 'equation-card', expression: '157 ÷ 5 = 31 R 2   →   160 ÷ 5 = ?', note: 'Can a remainder ever be 5?' },
        talkQuestions: [
          'Why can’t the remainder when dividing by 5 ever reach 5?',
          'When you add 1 more to 159 to make 160, what happens to the quotient?',
        ],
        revealAnswer: '160 ÷ 5 = 32 (with remainder 0), because 5 ones trade for 1 more group of 5.',
        revealStrategies: [
          'Remainder 5 makes 1 extra full group of 5: 31 + 1 = 32.',
          'Check: 32 × 5 = 160.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Division Problems',
        stimulus: 'Which division expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '240 ÷ 6', sublabel: 'Multiple of 10', whyUnique: 'Only expression whose quotient is 40 (no remainder).' },
          { label: 'B', display: '245 ÷ 6', sublabel: 'Has remainder', whyUnique: 'Only expression with remainder 5.' },
          { label: 'C', display: '300 ÷ 6', sublabel: 'Multiple of 100', whyUnique: 'Only expression whose quotient is 50 (divisible by 100 dividend).' },
          { label: 'D', display: '240 ÷ 4', sublabel: 'Divisor 4', whyUnique: 'Only expression with divisor 4 (others divide by 6) — quotient is 60.' },
        ],
        talkQuestions: [
          'Which expressions divide cleanly with zero remainder?',
          'Which three expressions share divisor 6?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only quotient equal to 40.',
          'B: Only expression with a nonzero remainder (40 R 5).',
          'C: Only 300s dividend (quotient 50).',
          'D: Only divisor 4 (quotient 60).',
        ],
      },
      {
        headline: 'Four 2-Digit Products',
        stimulus: 'Which multiplication card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '20 × 30', sublabel: '600', whyUnique: 'Only product of two multiples of 10.' },
          { label: 'B', display: '15 × 40', sublabel: '600', whyUnique: 'Only expression with factor 15.' },
          { label: 'C', display: '12 × 50', sublabel: '600', whyUnique: 'Only expression with a 50 factor.' },
          { label: 'D', display: '25 × 25', sublabel: '625', whyUnique: 'Only square product and only product ≠ 600 (equals 625).' },
        ],
        talkQuestions: [
          'Which three products equal 600?',
          'Which card has an odd product?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only pair where both factors end in 0.',
          'B: Only card with odd × even factors equaling 600.',
          'C: Only card with factor 50.',
          'D: Only odd product (625 ≠ 600) and only square (25 × 25).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 7, '4.MD.C, 4.G.A', 'Angles and Properties of Shapes', {
    'mental-math': [
      {
        headline: 'Straight Angle Partner',
        stimulus: 'Two adjacent angles form a straight line (180°). One angle measures 65°. What is the other angle?',
        visual: { kind: 'angle-sketch', degA: 65, degB: 180, labelA: '65°', labelB: '?° (Straight = 180°)' },
        talkQuestions: [
          'What is the total measure of a straight angle?',
          'How can you count up from 65° to 180°?',
        ],
        revealAnswer: '115°',
        revealStrategies: [
          '180 − 65 = 115° (count up: 65 + 35 = 100, + 80 = 180 → 35 + 80 = 115°).',
          'Check: 65° + 115° = 180°.',
        ],
      },
      {
        headline: 'Right-Angle Split',
        stimulus: 'A 90° right angle is split into two angles. One is 38°. Find the other angle mentally.',
        visual: { kind: 'angle-sketch', degA: 38, degB: 90, labelA: '38°', labelB: '90° total' },
        talkQuestions: [
          'What friendly ten is just above 38°?',
          'Will the missing angle be acute or obtuse?',
        ],
        revealAnswer: '52° (acute)',
        revealStrategies: [
          '38 + 2 = 40, and 40 + 50 = 90 → 52°.',
          'Both parts of a split right angle are acute (< 90°).',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Wrong Protractor Scale Mistake',
        stimulus: 'Toby read an acute angle on a protractor and wrote 130°. Look at the sketch — what happened?',
        visual: {
          kind: 'angle-sketch',
          degA: 50,
          labelA: 'Ray at 50° / 130° mark',
        },
        talkQuestions: [
          'Is this angle narrower or wider than a 90° right-angle corner?',
          'Why do protractors show two numbers (like 50 and 130) at the same tick mark?',
        ],
        revealAnswer: 'The angle is 50° (acute), not 130°; Toby read the wrong scale.',
        revealStrategies: [
          'Since the opening is smaller than a 90° corner, it must be acute: 50°.',
          'Always start counting from 0° on the base ray (0 → 50), not from 180°.',
        ],
      },
      {
        headline: 'Rectangle Diagonal Symmetry Trap',
        stimulus: 'Hannah folded a non-square rectangle diagonally from corner to corner and expected both halves to match.',
        visual: {
          kind: 'student-work',
          studentName: 'Hannah',
          claim: 'A rectangle has 4 lines of symmetry (2 middle + 2 diagonals).',
          steps: ['A square has 4 lines of symmetry', 'So every rectangle has 4 too?'],
        },
        talkQuestions: [
          'When you fold a 4 × 8 index card along its diagonal, do the corners line up?',
          'How many lines of symmetry does a non-square rectangle actually have?',
        ],
        revealAnswer: 'A non-square rectangle has only 2 lines of symmetry (vertical & horizontal midlines, NOT diagonals).',
        revealStrategies: [
          'Only a square (equal sides) folds cleanly along its diagonals.',
          'A non-square rectangle folds onto itself along 2 midline creases.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Clock Hands & Turn Fractions',
        stimulus: 'Look at the turn angles in this table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Fraction of a Full Circle', 'Degrees', 'Angle Type'],
          rows: [
            ['1/4 turn', '90°', 'Right angle'],
            ['1/2 turn', '180°', 'Straight angle'],
            ['3/4 turn', '?', 'Reflex (> 180°)'],
            ['1 full turn', '360°', 'Full circle'],
          ],
        },
        talkQuestions: [
          'How many 90° right turns make a full 360° circle?',
          'What degree measure completes the 3/4 turn row?',
        ],
        revealAnswer: '270° (3 × 90° = 270°).',
        revealStrategies: [
          '3/4 of 360° is 3 × 90° = 270°.',
          '180° + 90° = 270°.',
        ],
      },
      {
        headline: 'Two Rays From One Vertex',
        stimulus: 'Study the two rays drawn from 0°. One stops at 45° and the other stops at 110°.',
        visual: { kind: 'angle-sketch', degA: 45, degB: 110, labelA: '45°', labelB: '110°' },
        talkQuestions: [
          'What kind of angle is 45°? What kind of angle is 110°?',
          'What is the angle formed BETWEEN the 45° ray and the 110° ray?',
        ],
        revealAnswer: '45° is acute, 110° is obtuse, and the angle between them is 65° (110° − 45°).',
        revealStrategies: [
          'Subtract ray positions: 110 − 45 = 65°.',
          'Notice 45° + 65° = 110°.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Angle Measures',
        stimulus: 'Which angle doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '35°', sublabel: 'Acute', whyUnique: 'Only angle less than 45°.' },
          { label: 'B', display: '90°', sublabel: 'Right', whyUnique: 'Only right angle (exactly 90°).' },
          { label: 'C', display: '125°', sublabel: 'Obtuse', whyUnique: 'Only obtuse angle (> 90° and < 180°).' },
          { label: 'D', display: '70°', sublabel: 'Acute', whyUnique: 'Only even angle measure (and 2 × 35°).' },
        ],
        talkQuestions: [
          'Which angles are acute? Which is right? Which is obtuse?',
          'Can any two of these angles combine to form a 90° right angle or 180° straight angle?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (35°): Only angle under 45°.',
          'B (90°): Only right angle.',
          'C (125°): Only obtuse angle.',
          'D (70°): Only acute angle that is even (and double 35°).',
        ],
      },
      {
        headline: 'Four Polygons & Symmetry',
        stimulus: 'Which shape card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Equilateral Triangle', sublabel: '3 equal sides', whyUnique: 'Only 3-sided polygon (triangle) and only shape with 3 lines of symmetry.' },
          { label: 'B', display: 'Square', sublabel: '4 equal sides', whyUnique: 'Only shape with 4 lines of symmetry and 4 right angles.' },
          { label: 'C', display: 'Scalene Triangle', sublabel: '0 equal sides', whyUnique: 'Only shape with 0 lines of symmetry.' },
          { label: 'D', display: 'Isosceles Trapezoid', sublabel: '1 pair parallel', whyUnique: 'Only quadrilateral with 1 line of symmetry.' },
        ],
        talkQuestions: [
          'Sort the shapes by number of sides (3 vs. 4)!',
          'Which shape has zero lines of symmetry?',
        ],
        revealAnswer: 'Every shape A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only regular triangle (3 equal sides, 3 symmetry lines).',
          'B: Only shape with right angles and 4 symmetry lines.',
          'C: Only asymmetric shape (0 lines of symmetry).',
          'D: Only non-square quadrilateral (1 line of symmetry).',
        ],
      },
    ],
  }),

  // =========================================================================
  // GRADE 5 · UNITS 1–7
  // =========================================================================
  ...buildPrompts(5, 1, '5.MD.C.3–5', 'Volume', {
    'mental-math': [
      {
        headline: 'Layer-by-Layer Prism Volume',
        stimulus: 'A rectangular box has a base of 6 cm by 4 cm and a height of 5 cm. Find its volume mentally.',
        visual: { kind: 'prism-dims', l: 6, w: 4, h: 5, unit: 'cm' },
        talkQuestions: [
          'How many unit cubes fill 1 bottom layer (B = l × w)?',
          'Which order of multiplying 6 × 4 × 5 is easiest in your head?',
        ],
        revealAnswer: '120 cubic cm',
        revealStrategies: [
          'Base layer = 6 × 4 = 24 cubes; 5 layers × 24 = 120 cubic cm.',
          'Associative trick: (4 × 5) × 6 = 20 × 6 = 120 cubic cm!',
        ],
      },
      {
        headline: 'Find Missing Height From Volume',
        stimulus: 'A planter box has a base area of 28 square inches and a total volume of 140 cubic inches. What is its height?',
        visual: { kind: 'equation-card', expression: '28 × h = 140', note: 'Volume = Base Area × height' },
        talkQuestions: [
          'If h = 10 gives 280 cubic inches, how does that help you find 140?',
          'What is half of 280?',
        ],
        revealAnswer: '5 inches',
        revealStrategies: [
          '28 × 10 = 280; half of 280 is 140, so h = half of 10 = 5 inches.',
          'Check: 28 × 5 = (20 × 5) + (8 × 5) = 100 + 40 = 140.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Dimensions Instead of Multiplying',
        stimulus: 'Carlos found the volume of a 4 in. × 3 in. × 5 in. box and wrote 12 cubic inches. What went wrong?',
        visual: {
          kind: 'student-work',
          studentName: 'Carlos',
          claim: 'Volume = 12 cubic inches',
          steps: ['Length = 4 in.', 'Width = 3 in.', 'Height = 5 in.', '4 + 3 + 5 = 12'],
        },
        talkQuestions: [
          'How many unit cubes are in JUST the bottom 4 × 3 layer?',
          'Why do we multiply l × w × h instead of adding?',
        ],
        revealAnswer: '60 cubic inches (Carlos added 4 + 3 + 5 instead of multiplying 4 × 3 × 5).',
        revealStrategies: [
          'Bottom layer has 4 × 3 = 12 cubes; 5 layers of 12 = 60 cubic inches.',
          'Notice 12 cubes only fills 1 layer, not all 5 layers.',
        ],
      },
      {
        headline: 'Wrong Unit Label for Volume',
        stimulus: 'A cube prism measures 3 m × 2 m × 5 m. Elena wrote: "Volume = 30 square meters." Spot the precision error.',
        visual: {
          kind: 'prism-dims',
          l: 3,
          w: 2,
          h: 5,
          unit: 'm',
        },
        talkQuestions: [
          'Is the number 30 correct for 3 × 2 × 5?',
          'Do we measure 3D space with flat square units or 3D cubic units?',
        ],
        revealAnswer: '30 CUBIC meters (m³), not square meters (m²).',
        revealStrategies: [
          '3 × 2 × 5 = 30 is correct numerically, but volume counts 3D cubes → cubic meters.',
          'Square units measure flat 2D area; cubic units measure 3D volume.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Doubling Dimensions of a Prism',
        stimulus: 'Compare what happens to volume when you double ONE side vs. ALL THREE sides of a 2 × 3 × 4 prism.',
        visual: {
          kind: 'data-table',
          headers: ['Prism Dimensions', 'Change Applied', 'Volume'],
          rows: [
            ['2 × 3 × 4', 'Original', '24 cubic units'],
            ['4 × 3 × 4', 'Doubled length only', '48 cubic units'],
            ['4 × 6 × 8', 'Doubled all 3 sides', '?'],
          ],
        },
        talkQuestions: [
          'When only the length doubled, the volume doubled from 24 to 48. Does doubling all 3 sides just double volume?',
          'Predict the volume of 4 × 6 × 8 before multiplying!',
        ],
        revealAnswer: '192 cubic units (8 times as large: 2 × 2 × 2 = 8 × 24 = 192).',
        revealStrategies: [
          '4 × 6 = 24, and 24 × 8 = 192 cubic units.',
          'Doubling all 3 dimensions multiplies volume by 2 × 2 × 2 = 8.',
        ],
      },
      {
        headline: 'Composite Prism Split',
        stimulus: 'A step-shaped figure is built from a 5 × 2 × 3 prism plus a 2 × 2 × 4 prism sitting beside it.',
        visual: { kind: 'equation-card', expression: '(5 × 2 × 3) + (2 × 2 × 4)', note: 'Composite figure = Prism A + Prism B' },
        talkQuestions: [
          'What is the volume of Prism A alone? What about Prism B?',
          'Why can you add their volumes if they do not overlap?',
        ],
        revealAnswer: '46 cubic units (30 + 16 = 46).',
        revealStrategies: [
          'Prism A: 5 × 2 × 3 = 30. Prism B: 2 × 2 × 4 = 16.',
          'Total volume: 30 + 16 = 46 cubic units.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Rectangular Prisms',
        stimulus: 'Which prism doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 × 4 × 2', sublabel: '24 cubic units', whyUnique: 'Only prism with height 2 (and base area 12).' },
          { label: 'B', display: '6 × 2 × 2', sublabel: '24 cubic units', whyUnique: 'Only prism with two identical dimensions (2 × 2).' },
          { label: 'C', display: '8 × 3 × 1', sublabel: '24 cubic units', whyUnique: 'Only 1-layer prism (height = 1).' },
          { label: 'D', display: '3 × 3 × 3', sublabel: '27 cubic units', whyUnique: 'Only cube and only volume ≠ 24 (27 cubic units).' },
        ],
        talkQuestions: [
          'Which three prisms have the exact same volume?',
          'Which prism is a perfect cube?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only prism with three distinct dimensions all > 1 (2, 3, 4).',
          'B: Only non-cube prism with two equal dimensions (2 and 2).',
          'C: Only single-layer prism (height 1).',
          'D: Only cube and only volume = 27 instead of 24.',
        ],
      },
      {
        headline: 'Four Volume Formulas & Labels',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'l × w × h', sublabel: '3 dimensions', whyUnique: 'Only expression multiplying 3 separate dimensions.' },
          { label: 'B', display: 'B × h', sublabel: 'Base area × height', whyUnique: 'Only formula using Base area (B).' },
          { label: 'C', display: '12 layers of 15', sublabel: 'Layer description', whyUnique: 'Only card written with concrete numbers (180).' },
          { label: 'D', display: '2 × (l + w)', sublabel: 'Perimeter formula', whyUnique: 'Only formula for 2D perimeter, NOT 3D volume!' },
        ],
        talkQuestions: [
          'Which three cards describe how to find 3D volume?',
          'What does D actually measure?',
        ],
        revealAnswer: 'Any of A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only formula explicitly showing length, width, and height.',
          'B: Only formula grouping l × w into Base area B.',
          'C: Only specific numerical example (volume = 180).',
          'D: Only 2D perimeter formula instead of 3D volume.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 2, '5.NF.B.3–4', 'Fractions as Quotients & Multiplication', {
    'mental-math': [
      {
        headline: 'Fair-Share Sandwiches',
        stimulus: 'Five friends share 3 submarine sandwiches equally. What fraction of a sandwich does each friend get?',
        visual: { kind: 'equation-card', expression: '3 ÷ 5 = ?', note: 'Think: dividend ÷ divisor = a/b' },
        talkQuestions: [
          'Does each friend get more or less than 1 whole sandwich?',
          'If each sandwich is cut into 5 equal pieces, how many pieces come from 3 sandwiches?',
        ],
        revealAnswer: '3/5 of a sandwich',
        revealStrategies: [
          'Cut each of the 3 sandwiches into 5 fifths; each friend gets 1/5 from each → 3/5.',
          'Division as a fraction: 3 ÷ 5 = 3/5.',
        ],
      },
      {
        headline: 'Whole Number Times a Fraction',
        stimulus: 'Find 8 × 3/4 mentally.',
        visual: { kind: 'equation-card', expression: '8 × 3/4 = ?', note: 'Try 8 ÷ 4 first, or 24 ÷ 4!' },
        talkQuestions: [
          'Can you think of 8 × 3/4 as 3/4 of 8?',
          'How do you find 1/4 of 8, then 3/4 of 8?',
        ],
        revealAnswer: '6',
        revealStrategies: [
          '1/4 of 8 is 2, so 3/4 of 8 is 3 × 2 = 6.',
          'Multiply numerator: (8 × 3) / 4 = 24/4 = 6.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Dividend & Divisor Reversed',
        stimulus: 'Four hikers shared 7 granola bars equally. Liam wrote each hiker gets 4/7 of a bar. Spot the swap!',
        visual: {
          kind: 'student-work',
          studentName: 'Liam',
          claim: 'Each hiker gets 4/7 of a bar.',
          steps: ['4 hikers', '7 granola bars', '4 ÷ 7 = 4/7'],
        },
        talkQuestions: [
          'Wait — if there are 7 bars for only 4 hikers, should each hiker get MORE or LESS than 1 bar?',
          'Which number is being shared (the dividend)?',
        ],
        revealAnswer: '7/4 = 1 3/4 bars per hiker (7 ÷ 4, not 4 ÷ 7).',
        revealStrategies: [
          '7 bars divided among 4 hikers = 7 ÷ 4 = 7/4 = 1 3/4 bars.',
          'Reasonableness check: 7 > 4 means each hiker gets > 1 bar, whereas 4/7 < 1.',
        ],
      },
      {
        headline: 'Multiplying Both Top & Bottom by Whole Number',
        stimulus: 'Maya multiplied 3 × 2/5 and wrote 6/15. Explain what went wrong.',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: '3 × 2/5 = 6/15',
          steps: ['3 × 2 = 6', '3 × 5 = 15'],
        },
        talkQuestions: [
          'Wait — 6/15 simplifies right back to 2/5! Multiplying by 3/3 kept it the same instead of tripling!',
          'How many fifths do 3 copies of 2/5 make?',
        ],
        revealAnswer: '6/5 = 1 1/5 (multiply only the numerator by 3: 3/1 × 2/5 = 6/5).',
        revealStrategies: [
          '3 groups of 2 fifths = 6 fifths = 6/5 = 1 1/5.',
          'Multiplying top and bottom by 3 multiplies by 1 (3/3), not by 3.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Fair-Share Table',
        stimulus: 'Examine how sharing items among people turns into fractions and mixed numbers.',
        visual: {
          kind: 'data-table',
          headers: ['Items Shared', 'Friends', 'Division', 'Mixed / Fraction'],
          rows: [
            ['2 pizzas', '3', '2 ÷ 3', '2/3'],
            ['5 pizzas', '3', '5 ÷ 3', '1 2/3'],
            ['8 pizzas', '3', '8 ÷ 3', '?'],
          ],
        },
        talkQuestions: [
          'What happens to each share as we add 3 more pizzas for the same 3 friends?',
          'What belongs in the bottom-right cell?',
        ],
        revealAnswer: '2 2/3 pizzas (8/3 = 2 2/3; adding 3 pizzas adds 1 whole pizza per friend).',
        revealStrategies: [
          '8 ÷ 3 = 8/3 = 2 2/3.',
          'Pattern: +3 pizzas for 3 friends adds +1 whole pizza each time (2/3 → 1 2/3 → 2 2/3).',
        ],
      },
      {
        headline: 'Fraction of 12 Bars',
        stimulus: 'Look at 1/4 of 12, 2/4 of 12, and 3/4 of 12.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1/4 × 12 = 3', num: 1, den: 4, tone: 'amber' },
            { label: '2/4 × 12 = 6', num: 2, den: 4, tone: 'teal' },
            { label: '3/4 × 12 = ?', num: 3, den: 4, tone: 'indigo' },
          ],
        },
        talkQuestions: [
          'How much does each additional fourth of 12 add?',
          'What is 3/4 × 12, and what would 5/4 × 12 be?',
        ],
        revealAnswer: '3/4 × 12 = 9 (and 5/4 × 12 = 15).',
        revealStrategies: [
          'Each 1/4 of 12 is 3, so 3/4 of 12 = 3 × 3 = 9.',
          '5/4 × 12 = 5 × 3 = 15.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Quotients & Fractions',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '9 ÷ 4', sublabel: 'Division expression', whyUnique: 'Only card written with ÷.' },
          { label: 'B', display: '9/4', sublabel: 'Improper fraction', whyUnique: 'Only improper fraction (numerator > denominator).' },
          { label: 'C', display: '2 1/4', sublabel: 'Mixed number', whyUnique: 'Only mixed number.' },
          { label: 'D', display: '4 ÷ 9', sublabel: 'Less than 1', whyUnique: 'Only value less than 1 whole (4/9 ≠ 9/4).' },
        ],
        talkQuestions: [
          'Which three cards all represent the exact same value?',
          'Which card is smaller than 1 whole?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only division expression > 1.',
          'B: Only improper fraction.',
          'C: Only mixed number.',
          'D: Only value < 1 whole (4/9 instead of 2 1/4).',
        ],
      },
      {
        headline: 'Four Whole × Fraction Products',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '6 × 1/2', sublabel: 'Unit fraction', whyUnique: 'Only expression multiplying by a unit fraction (equals 3).' },
          { label: 'B', display: '4 × 3/4', sublabel: 'Product = 3', whyUnique: 'Only expression where the whole number equals the denominator.' },
          { label: 'C', display: '5 × 3/5', sublabel: 'Product = 3', whyUnique: 'Only expression with denominator 5.' },
          { label: 'D', display: '6 × 2/3', sublabel: 'Product = 4', whyUnique: 'Only expression whose product is 4 instead of 3.' },
        ],
        talkQuestions: [
          'Find the product of every single card first!',
          'Which three cards all equal 3?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only unit fraction (1/2).',
          'B: Only card with denominator 4.',
          'C: Only card with odd whole factor 5.',
          'D: Only card equal to 4 instead of 3.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 3, '5.NF.B.4–7', 'Multiplying & Dividing Fractions', {
    'mental-math': [
      {
        headline: 'Area of Fractional Rectangle',
        stimulus: 'Find the area of a stamp measuring 3/4 inch by 2/5 inch.',
        visual: { kind: 'equation-card', expression: '3/4 × 2/5 = ?', note: 'Multiply numerators, multiply denominators' },
        talkQuestions: [
          'How many total small parts partition the 1×1 square (4 × 5)?',
          'How many overlapping parts are shaded (3 × 2)? Can you simplify?',
        ],
        revealAnswer: '6/20 square inches (simplifies to 3/10 sq in.)',
        revealStrategies: [
          '(3 × 2) / (4 × 5) = 6/20 = 3/10 sq in.',
          'Notice the 2 and 4 share factor 2 before multiplying → 3/10.',
        ],
      },
      {
        headline: 'Divide Whole by Unit Fraction',
        stimulus: 'How many 1/3-cup scoops are in 4 full cups of flour?',
        visual: { kind: 'equation-card', expression: '4 ÷ 1/3 = ?', note: 'Think: 3 scoops fill 1 cup!' },
        talkQuestions: [
          'How many 1/3-cup scoops make 1 cup?',
          'So how many scoops make 4 cups?',
        ],
        revealAnswer: '12 scoops',
        revealStrategies: [
          '1 cup holds 3 thirds, so 4 cups hold 4 × 3 = 12 scoops.',
          'Check: 12 × 1/3 = 12/3 = 4 cups.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Dividing Whole by Unit Fraction Gives Less?',
        stimulus: 'Noah computed 6 ÷ 1/2 and wrote 3. Explain why 6 ÷ 1/2 cannot be 3!',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: '6 ÷ 1/2 = 3',
          steps: ['Half of 6 is 3', 'So 6 ÷ 1/2 = 3'],
        },
        talkQuestions: [
          'Did Noah calculate 6 × 1/2 or 6 ÷ 1/2?',
          'How many HALF-pizzas are in 6 whole pizzas?',
        ],
        revealAnswer: '6 ÷ 1/2 = 12 (not 3); Noah solved 6 × 1/2 instead of asking how many halves fit in 6.',
        revealStrategies: [
          'Each whole pizza has 2 halves, so 6 pizzas have 6 × 2 = 12 halves.',
          'Check: 12 × 1/2 = 6 (whereas 3 × 1/2 = 1 1/2 ≠ 6).',
        ],
      },
      {
        headline: 'Unit Fraction ÷ Whole Trap',
        stimulus: 'Three friends share 1/4 of a pan of brownies equally. Zoe said each friend gets 3/4 of the pan!',
        visual: {
          kind: 'student-work',
          studentName: 'Zoe',
          claim: '1/4 ÷ 3 = 3/4',
          steps: ['Multiply 3 × 1/4 = 3/4'],
        },
        talkQuestions: [
          'Can sharing 1/4 of a pan give EACH person 3/4 of the whole pan?',
          'When you cut each fourth into 3 equal slices, how many slices fit in 1 whole pan?',
        ],
        revealAnswer: '1/12 of the pan (1/4 ÷ 3 = 1/12, much smaller than 1/4).',
        revealStrategies: [
          'Cutting 4 fourths into 3 pieces each makes 12 twelfths in 1 whole pan → 1/12 each.',
          'Check: 3 × 1/12 = 3/12 = 1/4.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Multiplication Scaling Predictions',
        stimulus: 'Look at the three products multiplying 16 without computing the exact answers yet.',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Scale Factor Compared to 1', 'Result vs. 16'],
          rows: [
            ['16 × 3/4', '< 1', '?'],
            ['16 × 5/5', '= 1', '?'],
            ['16 × 5/4', '> 1', '?'],
          ],
        },
        talkQuestions: [
          'Which product will be less than 16, equal to 16, and greater than 16?',
          'Now compute all three exact values to verify!',
        ],
        revealAnswer: '16 × 3/4 = 12 (< 16), 16 × 5/5 = 16 (= 16), 16 × 5/4 = 20 (> 16).',
        revealStrategies: [
          'Multiplying by < 1 shrinks (12); by = 1 preserves (16); by > 1 grows (20).',
          '1/4 of 16 is 4, so 3 fourths = 12 and 5 fourths = 20.',
        ],
      },
      {
        headline: 'Comparing 5 ÷ 1/4 and 1/4 ÷ 5',
        stimulus: 'Compare the two division expressions: 5 ÷ 1/4 and 1/4 ÷ 5.',
        visual: { kind: 'equation-card', expression: '5 ÷ 1/4   vs.   1/4 ÷ 5', note: 'Same numbers, opposite stories!' },
        talkQuestions: [
          'Which expression means "How many quarter-hours are in 5 hours?"',
          'Which expression means "Share 1/4 of a cake among 5 people?"',
        ],
        revealAnswer: '5 ÷ 1/4 = 20, while 1/4 ÷ 5 = 1/20.',
        revealStrategies: [
          '5 ÷ 1/4 asks how many 1/4s fit in 5 → 5 × 4 = 20.',
          '1/4 ÷ 5 splits 1/4 into 5 equal parts → 1/20.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Scaling Expressions',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '12 × 2/3', sublabel: 'Less than 12', whyUnique: 'Only expression whose product is LESS than 12 (equals 8).' },
          { label: 'B', display: '12 × 4/4', sublabel: 'Equal to 12', whyUnique: 'Only expression equal to 12.' },
          { label: 'C', display: '12 × 3/2', sublabel: 'Greater than 12', whyUnique: 'Only multiplication expression greater than 12 (equals 18).' },
          { label: 'D', display: '12 ÷ 1/2', sublabel: 'Division', whyUnique: 'Only division expression (equals 24).' },
        ],
        talkQuestions: [
          'Order the four results from least to greatest without fully multiplying first!',
          'Which three cards use multiplication?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (8): Only result < 12.',
          'B (12): Only result = 12.',
          'C (18): Only multiplication result > 12.',
          'D (24): Only division expression.',
        ],
      },
      {
        headline: 'Four Fraction Operations',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1/2 × 1/3', sublabel: 'Fraction × fraction', whyUnique: 'Only multiplication of two fractions (equals 1/6).' },
          { label: 'B', display: '1/2 ÷ 3', sublabel: 'Unit fraction ÷ whole', whyUnique: 'Only card with a whole number divisor (equals 1/6).' },
          { label: 'C', display: '1/3 ÷ 2', sublabel: 'Unit fraction ÷ whole', whyUnique: 'Only card starting with 1/3 (equals 1/6).' },
          { label: 'D', display: '3 ÷ 1/2', sublabel: 'Whole ÷ unit fraction', whyUnique: 'Only value equal to 6 instead of 1/6!' },
        ],
        talkQuestions: [
          'Which three expressions equal 1/6?',
          'Why is D so much larger than A, B, and C?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only multiplication card.',
          'B: Only division starting with 1/2.',
          'C: Only division starting with 1/3.',
          'D: Only card equal to 6 wholes instead of 1/6.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 4, '5.NBT.B.5–6', 'Multi-Digit Whole Numbers', {
    'mental-math': [
      {
        headline: 'Area Model Mental Multiplication',
        stimulus: 'Compute 25 × 36 mentally.',
        visual: { kind: 'equation-card', expression: '25 × 36 = ?', note: 'Remember 25 × 4 = 100!' },
        talkQuestions: [
          'How many 4s are inside 36?',
          'How can you break 36 into 4 × 9 to solve 25 × 36 fast?',
        ],
        revealAnswer: '900',
        revealStrategies: [
          'Factor 36 = 4 × 9: (25 × 4) × 9 = 100 × 9 = 900.',
          'Or split 36 = 30 + 6: (25 × 30) + (25 × 6) = 750 + 150 = 900.',
        ],
      },
      {
        headline: 'Partial-Quotients Division',
        stimulus: 'Find 768 ÷ 24 mentally using friendly multiples of 24.',
        visual: { kind: 'equation-card', expression: '768 ÷ 24 = ?', note: 'Hint: 24 × 30 = 720!' },
        talkQuestions: [
          'How much of 768 remains after subtracting 24 × 30 = 720?',
          'How many 24s make that remainder?',
        ],
        revealAnswer: '32',
        revealStrategies: [
          '30 groups of 24 = 720. Remaining 768 − 720 = 48, which is 2 × 24 → 30 + 2 = 32.',
          'Check: 32 × 24 = (30×24) + (2×24) = 720 + 48 = 768.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Missing Zero Placeholder in Standard Algorithm',
        stimulus: 'Ryan multiplied 342 × 26 using the standard algorithm and got 2,736. Find the missing zero!',
        visual: {
          kind: 'student-work',
          studentName: 'Ryan',
          claim: '342 × 26 = 2,736',
          steps: ['Ones row (6 × 342): 2,052', 'Tens row (2 × 342): 684 (forgot 0!)', '2,052 + 684 = 2,736'],
        },
        talkQuestions: [
          'Wait — 300 × 20 alone is 6,000! How did Ryan end up with only 2,736?',
          'What does the digit 2 in 26 actually represent?',
        ],
        revealAnswer: '8,892 (the tens row is 20 × 342 = 6,840, not 684; 2,052 + 6,840 = 8,892).',
        revealStrategies: [
          'Because the 2 in 26 means 20, the second row needs a 0 placeholder: 6,840.',
          '2,052 + 6,840 = 8,892.',
        ],
      },
      {
        headline: 'Oversized Remainder in Box Division',
        stimulus: 'Mia divided 590 ÷ 25 and wrote "22 R 40". Why can’t 22 R 40 be a finished quotient?',
        visual: {
          kind: 'student-work',
          studentName: 'Mia',
          claim: '590 ÷ 25 = 22 R 40',
          steps: ['22 × 25 = 550', '590 − 550 = 40'],
        },
        talkQuestions: [
          'Can a remainder of 40 fit another group of 25?',
          'How do we finish Mia’s division?',
        ],
        revealAnswer: '23 R 15 (40 holds 1 more group of 25 with 15 left over).',
        revealStrategies: [
          'Remainder 40 ≥ divisor 25, so take 1 more 25: 22 + 1 = 23, remainder 40 − 25 = 15.',
          'Check: 23 × 25 + 15 = 575 + 15 = 590.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Easy Multiples Table for ÷ 35',
        stimulus: 'Look at this partial-quotient helper table for dividing by 35.',
        visual: {
          kind: 'data-table',
          headers: ['Multiplier', '1×', '2×', '5×', '10×', '20×'],
          rows: [['Multiple of 35', '35', '70', '175', '350', '700']],
        },
        talkQuestions: [
          'How can you build 5× directly from 10×?',
          'Using ONLY this table, how would you solve 910 ÷ 35?',
        ],
        revealAnswer: '910 ÷ 35 = 26 (20× = 700, leaving 210; 5× = 175, leaving 35; 1× = 35 → 20 + 5 + 1 = 26).',
        revealStrategies: [
          'Subtract easy chunks: 910 − 700 (20) = 210; 210 − 175 (5) = 35; 35 − 35 (1) = 0.',
          'Add partial quotients: 20 + 5 + 1 = 26.',
        ],
      },
      {
        headline: '4-Box Area Model Comparison',
        stimulus: 'Study the four partial products of 46 × 38: 1,200 + 320 + 180 + 48.',
        visual: { kind: 'equation-card', expression: '(40 + 6) × (30 + 8)  →  1,200 + 320 + 180 + 48', note: 'Pair friendly sums!' },
        talkQuestions: [
          'Which two partial products belong to the 30-row vs. the 8-row?',
          'Which two numbers combine easily first to find the total?',
        ],
        revealAnswer: '1,748 (320 + 180 = 500; 1,200 + 500 + 48 = 1,748).',
        revealStrategies: [
          'Group 320 + 180 = 500, then 1,200 + 500 + 48 = 1,748.',
          'Standard algorithm rows: (8 × 46) = 368 and (30 × 46) = 1,380; 368 + 1,380 = 1,748.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Products Near 1,200',
        stimulus: 'Which multiplication card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '30 × 40', sublabel: '1,200', whyUnique: 'Only product of two multiples of 10.' },
          { label: 'B', display: '24 × 50', sublabel: '1,200', whyUnique: 'Only product containing 50.' },
          { label: 'C', display: '15 × 80', sublabel: '1,200', whyUnique: 'Only product with an odd factor (15).' },
          { label: 'D', display: '32 × 40', sublabel: '1,280', whyUnique: 'Only product ≠ 1,200 (equals 1,280).' },
        ],
        talkQuestions: [
          'Check which three products equal 1,200!',
          'How can halving and doubling connect A, B, and C?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only card where both factors end in 0.',
          'B: Only card with factor 50.',
          'C: Only card with an odd factor (15).',
          'D: Only product not equal to 1,200 (1,280).',
        ],
      },
      {
        headline: 'Four Division Quotients',
        stimulus: 'Which division card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '480 ÷ 12', sublabel: '40', whyUnique: 'Only card with a 3-digit dividend.' },
          { label: 'B', display: '960 ÷ 24', sublabel: '40', whyUnique: 'Only card with quotient 40 using divisor 24.' },
          { label: 'C', display: '1,200 ÷ 30', sublabel: '40', whyUnique: 'Only card dividing by a multiple of 10.' },
          { label: 'D', display: '960 ÷ 16', sublabel: '60', whyUnique: 'Only quotient equal to 60 instead of 40!' },
        ],
        talkQuestions: [
          'Which three cards all share the same quotient?',
          'Notice how B doubled both 480 and 12 from A!',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only 3-digit dividend < 500.',
          'B: Only card dividing 960 by 24.',
          'C: Only divisor ending in 0.',
          'D: Only quotient equal to 60 instead of 40.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 5, '5.NBT.A, 5.NBT.B.7', 'Place Value Patterns & Decimals', {
    'mental-math': [
      {
        headline: 'Make Whole Numbers With Decimals',
        stimulus: 'Add mentally: 2.75 + 1.48 + 0.25.',
        visual: { kind: 'equation-card', expression: '2.75 + 1.48 + 0.25 = ?', note: 'Spot the compatible hundredths!' },
        talkQuestions: [
          'Which two decimals add up cleanly to a whole number?',
          'Once you combine those two, what is the final step?',
        ],
        revealAnswer: '4.48',
        revealStrategies: [
          'Group 2.75 + 0.25 = 3.00, then 3.00 + 1.48 = 4.48.',
          'Think in money: $2.75 + $0.25 = $3.00, plus $1.48 = $4.48.',
        ],
      },
      {
        headline: 'Subtract Decimals by Counting Up',
        stimulus: 'Find 5.00 − 2.63 mentally.',
        visual: {
          kind: 'number-line',
          min: 2,
          max: 5,
          stepLabel: 'Count up from 2.63 to 5.00',
          markers: [
            { pos: 2.63, label: '2.63', highlight: true },
            { pos: 3, label: '3.00' },
            { pos: 5, label: '5.00', highlight: true },
          ],
        },
        talkQuestions: [
          'How much gets from 2.63 to 3.00?',
          'How much more gets from 3.00 to 5.00?',
        ],
        revealAnswer: '2.37',
        revealStrategies: [
          '2.63 + 0.37 = 3.00, and 3.00 + 2.00 = 5.00 → 2.37.',
          'Constant difference (−0.01): 4.99 − 2.62 = 2.37.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Unaligned Decimal Points Trap',
        stimulus: 'Kira added 4.5 + 1.28 by lining up the right edges and got 1.73! Fix Kira’s place alignment.',
        visual: {
          kind: 'student-work',
          studentName: 'Kira',
          claim: '4.5 + 1.28 = 1.73',
          steps: ['Treated 4.5 as 0.45 to align last digits', '0.45 + 1.28 = 1.73'],
        },
        talkQuestions: [
          'Estimate first: 4.5 + 1.28 must be MORE than 4 + 1 = 5! Why did Kira get 1.73?',
          'How does annexing a zero (4.5 = 4.50) keep tenths under tenths?',
        ],
        revealAnswer: '5.78 (align decimal points: 4.50 + 1.28 = 5.78).',
        revealStrategies: [
          'Line up place values using 4.50 + 1.28: 4 + 1 = 5 ones, 50 + 28 = 78 hundredths → 5.78.',
          'Never right-align decimals of different lengths.',
        ],
      },
      {
        headline: 'Length-Trap Rounding & Compare Error',
        stimulus: 'Owen rounded 4.672 to the nearest tenth and wrote 4.6. Check the hundredths digit!',
        visual: {
          kind: 'number-line',
          min: 4.6,
          max: 4.7,
          markers: [
            { pos: 4.6, label: '4.6' },
            { pos: 4.65, label: '4.65' },
            { pos: 4.672, label: '4.672', highlight: true },
            { pos: 4.7, label: '4.7' },
          ],
        },
        talkQuestions: [
          'Which tenth is 4.672 closer to on the number line?',
          'Why doesn’t the trailing 2 change the rounding decision?',
        ],
        revealAnswer: '4.7 (the hundredths digit is 7 ≥ 5, so 4.672 is closer to 4.7 than 4.6).',
        revealStrategies: [
          'Between 4.600 and 4.700, 4.672 is 0.072 past 4.6 and only 0.028 below 4.7 → 4.7.',
          'Check the digit to the right of tenths (7 hundredths ≥ 5 → round up).',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: '×10 and 1/10 Place-Value Shifts',
        stimulus: 'Study the value of the digit 8 across these decimals. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Number', 'Place of 8', 'Relationship to 0.8'],
          rows: [
            ['8.0', 'Ones', '10 × 0.8'],
            ['0.8', 'Tenths', '1 × 0.8'],
            ['0.08', 'Hundredths', '1/10 of 0.8'],
            ['0.008', 'Thousandths', '?'],
          ],
        },
        talkQuestions: [
          'Each time the 8 moves one column right, what happens to its value?',
          'How many thousandths make 0.8?',
        ],
        revealAnswer: '1/100 of 0.8 (and 1/10 of 0.08); 800 thousandths make 0.8.',
        revealStrategies: [
          'Two shifts right divides by 10 × 10 = 100 → 0.008 is 1/100 of 0.8.',
          '0.8 = 0.800 = 800 thousandths, and 100 × 0.008 = 0.8.',
        ],
      },
      {
        headline: 'Hundredths Grid Complement',
        stimulus: 'A 10×10 grid has 42 hundredths shaded amber and 35 hundredths shaded teal.',
        visual: { kind: 'decimal-grid', shadedHundredths: 42, secondaryHundredths: 35, caption: '0.42 + 0.35 on a 10×10 grid' },
        talkQuestions: [
          'How much of the whole 1.00 grid is shaded altogether?',
          'How much remains unshaded?',
        ],
        revealAnswer: '0.77 shaded (0.42 + 0.35); 0.23 unshaded (1.00 − 0.77).',
        revealStrategies: [
          '42 + 35 = 77 hundredths = 0.77.',
          '100 − 77 = 23 hundredths unshaded = 0.23.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Decimal Cards',
        stimulus: 'Which decimal doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '0.6', sublabel: '6 tenths', whyUnique: 'Only decimal written to the tenths place.' },
          { label: 'B', display: '0.60', sublabel: '60 hundredths', whyUnique: 'Only decimal written to the hundredths place.' },
          { label: 'C', display: '0.600', sublabel: '600 thousandths', whyUnique: 'Only decimal written to the thousandths place.' },
          { label: 'D', display: '0.06', sublabel: '6 hundredths', whyUnique: 'Only value NOT equal to 6/10 (it equals 6/100, 10× smaller).' },
        ],
        talkQuestions: [
          'Which three decimals sit at the exact same spot on a number line?',
          'Why is D 1/10 of A?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only 1 decimal place (tenths).',
          'B: Only 2 decimal places equal to 6 tenths.',
          'C: Only 3 decimal places (thousandths).',
          'D: Only value equal to 0.06 instead of 0.6.',
        ],
      },
      {
        headline: 'Four Numbers Rounding to 3.4?',
        stimulus: 'Which number doesn’t belong when rounding to the nearest tenth?',
        wodbItems: [
          { label: 'A', display: '3.38', sublabel: 'Hundredths', whyUnique: 'Only number less than 3.4 (rounds up to 3.4).' },
          { label: 'B', display: '3.44', sublabel: 'Hundredths', whyUnique: 'Only number whose digits are all < 5.' },
          { label: 'C', display: '3.419', sublabel: 'Thousandths', whyUnique: 'Only number extending to thousandths.' },
          { label: 'D', display: '3.45', sublabel: 'Midpoint!', whyUnique: 'Only number that rounds to 3.5 instead of 3.4!' },
        ],
        talkQuestions: [
          'Round each number to the nearest tenth!',
          'Why does 3.45 cross over to 3.5?',
        ],
        revealAnswer: 'Every number A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A (3.38): Only number < 3.4.',
          'B (3.44): Only number with no digit ≥ 5.',
          'C (3.419): Only thousandths decimal.',
          'D (3.45): Only number that rounds to 3.5 instead of 3.4.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 6, '5.NF.A.1–2, 5.NBT.A.2, 5.NBT.B.7', 'More Decimal & Fraction Operations', {
    'mental-math': [
      {
        headline: 'Powers of 10 Shift',
        stimulus: 'Compute 0.48 × 10³ mentally.',
        visual: { kind: 'equation-card', expression: '0.48 × 10³ = ?', note: '10³ = 10 × 10 × 10 = 1,000' },
        talkQuestions: [
          'How many places left do the digits shift when multiplying by 10³?',
          'What fills the empty ones place?',
        ],
        revealAnswer: '480',
        revealStrategies: [
          'Shift digits 3 places left (0.48 → 4.8 → 48 → 480).',
          'Check: 0.48 × 1,000 = 480.',
        ],
      },
      {
        headline: 'Unlike Fractions Benchmark Sum',
        stimulus: 'Add 1/2 + 1/3 mentally using sixths.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1/2 = ?/6', num: 3, den: 6, tone: 'amber', hideCountBeforeReveal: true },
            { label: '1/3 = ?/6', num: 2, den: 6, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'Why is 6 a helpful common denominator for halves and thirds?',
          'How many sixths do 3/6 + 2/6 make?',
        ],
        revealAnswer: '5/6',
        revealStrategies: [
          '1/2 = 3/6 and 1/3 = 2/6; 3/6 + 2/6 = 5/6.',
          'Notice 5/6 is 1/6 less than 1 whole.',
        ],
      },
    ],
    'find-error': [
      {
        headline: '10³ Means 10 × 3? Trap!',
        stimulus: 'Cole computed 4.2 × 10³ and wrote 126. Spot Cole’s exponent mistake.',
        visual: {
          kind: 'student-work',
          studentName: 'Cole',
          claim: '4.2 × 10³ = 126',
          steps: ['10³ = 10 × 3 = 30', '4.2 × 30 = 126'],
        },
        talkQuestions: [
          'What does the exponent 3 in 10³ tell us to do?',
          'How big is 10 × 10 × 10?',
        ],
        revealAnswer: '4,200 (10³ = 1,000, not 30; 4.2 × 1,000 = 4,200).',
        revealStrategies: [
          '10³ = 10 × 10 × 10 = 1,000 (3 factors of 10).',
          '4.2 × 1,000 shifts digits 3 places left → 4,200.',
        ],
      },
      {
        headline: 'Decimal Multiplication Place-Value Error',
        stimulus: 'Lena multiplied 0.4 × 0.6 and wrote 2.4. Check with an estimate!',
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: 24,
          caption: '4 tenths of 6 tenths on a 10×10 grid',
        },
        talkQuestions: [
          'Can a piece of 0.6 (less than 1) be BIGGER than 2?',
          'What is 1 tenth × 1 tenth?',
        ],
        revealAnswer: '0.24 (tenths × tenths = hundredths, so 4×6 = 24 hundredths = 0.24).',
        revealStrategies: [
          'Both factors are < 1, so the product must be < 0.4 and < 0.6.',
          '4/10 × 6/10 = 24/100 = 0.24.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Same Value in Decimal Division',
        stimulus: 'Look at how multiplying both dividend and divisor by 10 makes 2.4 ÷ 0.6 easy.',
        visual: {
          kind: 'data-table',
          headers: ['Division', 'Scale Both ×10', 'Quotient'],
          rows: [
            ['2.4 ÷ 0.6', '24 ÷ 6', '4'],
            ['3.5 ÷ 0.07', '×100 → 350 ÷ 7', '?'],
          ],
        },
        talkQuestions: [
          'Why does multiplying both numbers by 10 or 100 keep the quotient identical?',
          'What is 3.5 ÷ 0.07?',
        ],
        revealAnswer: '50 (because 350 ÷ 7 = 50).',
        revealStrategies: [
          'Multiply both by 100 to clear hundredths: 350 ÷ 7 = 50.',
          'Check: 50 × 0.07 = 3.50.',
        ],
      },
      {
        headline: 'Adding & Subtracting Unlike Mixed Numbers',
        stimulus: 'Compare 1/3 + 1/4 and 1/3 − 1/4.',
        visual: { kind: 'equation-card', expression: '1/3 + 1/4   and   1/3 − 1/4', note: 'Common denominator: 12' },
        talkQuestions: [
          'What are 1/3 and 1/4 when rewritten in twelfths?',
          'What is the difference between their sum and their difference?',
        ],
        revealAnswer: 'Sum = 7/12 (4/12 + 3/12); Difference = 1/12 (4/12 − 3/12).',
        revealStrategies: [
          '1/3 = 4/12 and 1/4 = 3/12.',
          '4/12 + 3/12 = 7/12, and 4/12 − 3/12 = 1/12.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Decimal Equations',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3.6 × 10²', sublabel: 'Multiply by 100', whyUnique: 'Only expression multiplying by 10² (equals 360).' },
          { label: 'B', display: '3,600 ÷ 10', sublabel: 'Divide by 10', whyUnique: 'Only division expression (equals 360).' },
          { label: 'C', display: '0.36 × 10³', sublabel: 'Multiply by 1,000', whyUnique: 'Only expression with exponent 3 (equals 360).' },
          { label: 'D', display: '3.6 × 10¹', sublabel: 'Multiply by 10', whyUnique: 'Only expression NOT equal to 360 (equals 36).' },
        ],
        talkQuestions: [
          'Which three cards all equal 360?',
          'How do powers of 10 change the digits 3 and 6?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only card using 10².',
          'B: Only division card.',
          'C: Only card starting below 1 (0.36).',
          'D: Only card equal to 36 instead of 360.',
        ],
      },
      {
        headline: 'Four Fraction & Decimal Pairs',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3/4 + 1/2', sublabel: '1 1/4', whyUnique: 'Only card with unlike denominators using fourths & halves.' },
          { label: 'B', display: '0.75 + 0.5', sublabel: '1.25', whyUnique: 'Only card written with decimals.' },
          { label: 'C', display: '5/4', sublabel: 'Improper fraction', whyUnique: 'Only single improper fraction.' },
          { label: 'D', display: '3/4 − 1/2', sublabel: '1/4', whyUnique: 'Only subtraction card and only value ≠ 1.25 (equals 1/4).' },
        ],
        talkQuestions: [
          'Which three cards equal 1 1/4 (1.25)?',
          'What is the difference in D?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only fraction addition.',
          'B: Only decimal expression.',
          'C: Only single number.',
          'D: Only subtraction and only value equal to 1/4 instead of 1 1/4.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 7, '5.G.A.1–2, 5.OA.B.3', 'Shapes on the Coordinate Plane', {
    'mental-math': [
      {
        headline: 'Distance Between Coordinate Points',
        stimulus: 'Find the horizontal distance between Point A (2, 5) and Point B (9, 5).',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 2, y: 5, label: 'A(2,5)' },
            { x: 9, y: 5, label: 'B(9,5)' },
          ],
        },
        talkQuestions: [
          'Why do both points share the same y-coordinate (5)?',
          'Which coordinates do you subtract to find the horizontal distance?',
        ],
        revealAnswer: '7 units',
        revealStrategies: [
          'Both have y = 5, so subtract x-coordinates: 9 − 2 = 7 units right.',
          'Count hops along the horizontal line y = 5 from x = 2 to x = 9.',
        ],
      },
      {
        headline: 'Two-Rule Number Pattern',
        stimulus: 'Rule X starts at 0 and adds 3. Rule Y starts at 0 and adds 6. What is Y when X = 12?',
        visual: { kind: 'equation-card', expression: 'X: 0, 3, 6, 9, 12   |   Y: 0, 6, 12, 18, ?', note: 'Compare each (X, Y) pair!' },
        talkQuestions: [
          'How does each Y value compare to its matching X value?',
          'Can you solve for X = 12 both by extending the list and by using the relationship?',
        ],
        revealAnswer: '24 (Y is always 2 × X)',
        revealStrategies: [
          'Extend Rule Y by +6: 18 + 6 = 24.',
          'Corresponding terms rule: Y = 2 × X, so 2 × 12 = 24.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Swapped (x, y) Coordinates Trap',
        stimulus: 'Sam plotted Point P (2, 6) by moving 2 units UP and 6 units RIGHT. Spot the axis error!',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 6, y: 2, label: 'Sam(6,2)' },
            { x: 2, y: 6, label: 'True P?' },
          ],
        },
        talkQuestions: [
          'Which direction does the FIRST coordinate (x) always move from (0, 0)?',
          'Which point did Sam actually plot instead of (2, 6)?',
        ],
        revealAnswer: 'Move 2 right (x-axis) then 6 up (y-axis) — Sam plotted (6, 2) instead of (2, 6).',
        revealStrategies: [
          'In an ordered pair (x, y), x goes across first, then y goes up.',
          'Think: walk across the hallway (x = 2), then ride the elevator up (y = 6).',
        ],
      },
      {
        headline: 'Missing Rectangle Vertex Mistake',
        stimulus: 'Three corners of a rectangle are (1, 2), (7, 2), and (7, 6). Maya guessed the 4th corner is (2, 6). Fix it!',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 1, y: 2, label: '(1,2)' },
            { x: 7, y: 2, label: '(7,2)' },
            { x: 7, y: 6, label: '(7,6)' },
          ],
        },
        talkQuestions: [
          'What x-coordinate lines up vertically above (1, 2)?',
          'What y-coordinate lines up horizontally across from (7, 6)?',
        ],
        revealAnswer: '(1, 6), not (2, 6).',
        revealStrategies: [
          'Needs x = 1 (to align with (1, 2)) and y = 6 (to align with (7, 6)) → (1, 6).',
          'Maya swapped the x and y coordinates of (1, 2) into x = 2.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Corresponding Pattern Pairs',
        stimulus: 'Study this table of Rule A (add 2) and Rule B (add 8), both starting at 0.',
        visual: {
          kind: 'data-table',
          headers: ['Step', 'Rule A (x)', 'Rule B (y)', 'Ordered Pair'],
          rows: [
            ['Start', '0', '0', '(0, 0)'],
            ['Step 1', '2', '8', '(2, 8)'],
            ['Step 2', '4', '16', '(4, 16)'],
            ['Step 3', '6', '?', '(6, ?)'],
          ],
        },
        talkQuestions: [
          'How many times as large as x is y in every row?',
          'If you plot these points on a coordinate plane, what shape will they form?',
        ],
        revealAnswer: 'Step 3 is (6, 24); y is always 4 × x, and the points form a straight line.',
        revealStrategies: [
          'Rule B adds 8: 16 + 8 = 24 (and 4 × 6 = 24).',
          'Constant ratio (y = 4x) places every point along a straight ray from (0, 0).',
        ],
      },
      {
        headline: 'Triangle on the Coordinate Grid',
        stimulus: 'Look at the three plotted points A(2, 2), B(8, 2), and C(5, 7). What do you notice and wonder?',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 2, y: 2, label: 'A(2,2)' },
            { x: 8, y: 2, label: 'B(8,2)' },
            { x: 5, y: 7, label: 'C(5,7)' },
          ],
        },
        talkQuestions: [
          'How long is the flat bottom side AB?',
          'Where does x = 5 sit between x = 2 and x = 8?',
        ],
        revealAnswer: 'Base AB is 6 units long, and C(5, 7) sits right above the midpoint x = 5 (isosceles triangle).',
        revealStrategies: [
          '8 − 2 = 6 units from A to B; midpoint x = (2 + 8) ÷ 2 = 5.',
          'Because C is centered above AB, sides AC and BC have equal length.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Ordered Pairs',
        stimulus: 'Which point doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '(0, 5)', sublabel: 'On the y-axis', whyUnique: 'Only point sitting on the y-axis (x = 0).' },
          { label: 'B', display: '(5, 0)', sublabel: 'On the x-axis', whyUnique: 'Only point sitting on the x-axis (y = 0).' },
          { label: 'C', display: '(4, 4)', sublabel: 'Equal coordinates', whyUnique: 'Only point where x equals y.' },
          { label: 'D', display: '(3, 6)', sublabel: 'y = 2x', whyUnique: 'Only point where x and y are distinct nonzero numbers (and y = 2x).' },
        ],
        talkQuestions: [
          'Which points sit directly on an axis?',
          'Which points have two nonzero coordinates?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (0, 5): Only point on the vertical y-axis.',
          'B (5, 0): Only point on the horizontal x-axis.',
          'C (4, 4): Only point with identical x and y.',
          'D (3, 6): Only point with two different nonzero coordinates.',
        ],
      },
      {
        headline: 'Four Coordinate Patterns',
        stimulus: 'Which point pattern doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '(1, 3), (2, 6), (3, 9)', sublabel: 'y = 3x', whyUnique: 'Only pattern where y is triple x.' },
          { label: 'B', display: '(2, 4), (4, 8), (6, 12)', sublabel: 'y = 2x', whyUnique: 'Only pattern where all x and y values are even.' },
          { label: 'C', display: '(1, 4), (2, 5), (3, 6)', sublabel: 'y = x + 3', whyUnique: 'Only additive pattern (y = x + 3 instead of multiplicative).' },
          { label: 'D', display: '(0, 0), (1, 1), (2, 2)', sublabel: 'y = x', whyUnique: 'Only pattern starting at the origin (0, 0).' },
        ],
        talkQuestions: [
          'Test the rule connecting x to y in each card!',
          'Which card adds 3 to x instead of multiplying x?',
        ],
        revealAnswer: 'Every pattern A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only multiplicative pattern ×3.',
          'B: Only pattern with exclusively even coordinates.',
          'C: Only additive rule (x + 3) rather than a ratio passing through (0, 0).',
          'D: Only pattern starting at (0, 0) with x = y.',
        ],
      },
    ],
  }),
];

export function getWarmUpPrompts(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine
): readonly WarmUpPrompt[] {
  return ALL_WARM_UP_PROMPTS.filter(
    (p) => p.grade === grade && p.unitNumber === unitNumber && p.routine === routine
  );
}

export function getWarmUpPrompt(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  variationIndex = 0
): WarmUpPrompt {
  const list = getWarmUpPrompts(grade, unitNumber, routine);
  const safeIdx =
    list.length > 0 ? ((Math.floor(variationIndex) % list.length) + list.length) % list.length : 0;
  return list[safeIdx];
}

export {
  WARM_UP_BATCH_SIZE,
  generateWarmUpBatch,
  getWarmUpBatchPrompt,
  getWarmUpBatchPrompts,
  parseWarmUpBatchSeed,
  pickNextWarmUpSeed,
  randomWarmUpSeed,
  type GenerateWarmUpBatchOptions,
} from './warmUpGenerator.ts';
