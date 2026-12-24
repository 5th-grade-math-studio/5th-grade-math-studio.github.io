import { shiftByPowerOfTen, getPowerOfTenInfo } from './powersOfTen.ts';
import {
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpRoutine,
  type WarmUpUnitNumber,
  type WarmUpVisual,
} from './warmUp.ts';

export const WARM_UP_BATCH_SIZE = 2;

export interface GenerateWarmUpBatchOptions {
  count?: number;
  excludeStimuli?: readonly string[];
  excludeHeadlines?: readonly string[];
}

interface UnitMeta {
  standard: string;
  unitTitle: string;
}

const UNIT_META_BY_KEY: Record<`${WarmUpGrade}-${WarmUpUnitNumber}`, UnitMeta> = {
  '3-1': { standard: '3.OA.A.1–3, 3.MD.B.3', unitTitle: 'Introducing Multiplication' },
  '3-2': { standard: '3.MD.C.5–7', unitTitle: 'Area and Multiplication' },
  '3-3': { standard: '3.NBT.A.1–2', unitTitle: 'Wrapping Up Addition & Subtraction Within 1,000' },
  '3-4': { standard: '3.OA.A–C', unitTitle: 'Relating Multiplication to Division' },
  '3-5': { standard: '3.NF.A.1–3', unitTitle: 'Fractions as Numbers' },
  '3-6': { standard: '3.MD.A–B', unitTitle: 'Measuring Length, Time, Liquid Volume & Weight' },
  '3-7': { standard: '3.G.A.1, 3.MD.D.8', unitTitle: 'Two-Dimensional Shapes and Perimeter' },
  '4-1': { standard: '4.OA.B.4', unitTitle: 'Factors and Multiples' },
  '4-2': { standard: '4.NF.A.1–2', unitTitle: 'Fraction Equivalence and Comparison' },
  '4-3': { standard: '4.NF.B.3–4', unitTitle: 'Extending Operations to Fractions' },
  '4-4': { standard: '4.NBT.A, 4.NF.C', unitTitle: 'From Hundredths to Hundred Thousands' },
  '4-5': { standard: '4.OA.A, 4.MD.A', unitTitle: 'Multiplicative Comparison and Measurement' },
  '4-6': { standard: '4.NBT.B.5–6', unitTitle: 'Multiplying and Dividing Multi-Digit Numbers' },
  '4-7': { standard: '4.MD.C, 4.G.A', unitTitle: 'Angles and Properties of Shapes' },
  '5-1': { standard: '5.MD.C.3–5', unitTitle: 'Volume' },
  '5-2': { standard: '5.NF.B.3–4', unitTitle: 'Fractions as Quotients & Multiplication' },
  '5-3': { standard: '5.NF.B.4–7', unitTitle: 'Multiplying & Dividing Fractions' },
  '5-4': { standard: '5.NBT.B.5–6', unitTitle: 'Multi-Digit Whole Numbers' },
  '5-5': { standard: '5.NBT.A, 5.NBT.B.7', unitTitle: 'Place Value Patterns & Decimals' },
  '5-6': { standard: '5.NF.A.1–2, 5.NBT.A.2, 5.NBT.B.7', unitTitle: 'More Decimal & Fraction Operations' },
  '5-7': { standard: '5.G.A.1–2, 5.OA.B.3', unitTitle: 'Shapes on the Coordinate Plane' },
};

type PromptContent = Omit<
  WarmUpPrompt,
  'id' | 'grade' | 'unitNumber' | 'routine' | 'variationIndex' | 'standard' | 'unitTitle'
>;

type PromptTemplateFn = (rng: () => number) => PromptContent;

const STUDENTS = ['Maya', 'Leo', 'Priya', 'Noah', 'Elena', 'Sam', 'Tessa', 'Owen', 'Ava', 'Mateo'] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashRoutine(routine: WarmUpRoutine): number {
  let h = 2166136261;
  for (let i = 0; i < routine.length; i += 1) {
    h ^= routine.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function simplifyFrac(num: number, den: number): { num: number; den: number } {
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function formatCommaInt(n: number): string {
  return n.toLocaleString('en-US');
}

function formatHundredths(scaled: number): string {
  const whole = Math.floor(scaled / 100);
  const frac = scaled % 100;
  const fracStr = frac < 10 ? `0${frac}` : String(frac);
  return `${whole}.${fracStr}`;
}

function formatHundredthsCompact(scaled: number): string {
  const whole = Math.floor(scaled / 100);
  const frac = scaled % 100;
  if (frac === 0) return String(whole);
  if (frac % 10 === 0) return `${whole}.${frac / 10}`;
  const fracStr = frac < 10 ? `0${frac}` : String(frac);
  return `${whole}.${fracStr}`;
}

function formatThousandths(scaled: number): string {
  const whole = Math.floor(scaled / 1000);
  const frac = scaled % 1000;
  const fracStr = frac < 10 ? `00${frac}` : frac < 100 ? `0${frac}` : String(frac);
  return `${whole}.${fracStr}`;
}

function formatTenthsFromWholeAndTenth(whole: number, tenth: number): string {
  return `${whole}.${tenth}`;
}

function roundIntAt(value: number, place: number): number {
  const rem = value % place;
  const half = place / 2;
  return rem >= half ? value - rem + place : value - rem;
}

function formatClockTime(hour: number, minute: number): string {
  const h = ((hour - 1) % 12) + 1;
  return `${h}:${minute < 10 ? `0${minute}` : minute}`;
}

function denWord(d: number): string {
  switch (d) {
    case 2:
      return 'halves';
    case 3:
      return 'thirds';
    case 4:
      return 'fourths';
    case 5:
      return 'fifths';
    case 6:
      return 'sixths';
    case 7:
      return 'sevenths';
    case 8:
      return 'eighths';
    case 9:
      return 'ninths';
    case 10:
      return 'tenths';
    case 12:
      return 'twelfths';
    case 16:
      return 'sixteenths';
    case 20:
      return 'twentieths';
    default:
      return `${d}ths`;
  }
}

function denSingular(d: number): string {
  switch (d) {
    case 2:
      return 'half';
    case 3:
      return 'third';
    case 4:
      return 'fourth';
    case 5:
      return 'fifth';
    case 6:
      return 'sixth';
    case 7:
      return 'seventh';
    case 8:
      return 'eighth';
    case 9:
      return 'ninth';
    case 10:
      return 'tenth';
    case 12:
      return 'twelfth';
    case 16:
      return 'sixteenth';
    case 20:
      return 'twentieth';
    default:
      return `${d}th`;
  }
}

function formatUnitParts(count: number, den: number): string {
  return count === 1 ? `1 ${denSingular(den)}` : `${count} ${denWord(den)}`;
}

function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? `${count} ${singular}` : `${count} ${plural}`;
}

export function parseWarmUpBatchSeed(raw?: string): number {
  if (!raw) return 0;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return 0;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(999_999_999, parsed);
}

export function randomWarmUpSeed(): number {
  return Math.floor(Math.random() * 900_000) + 100_000;
}

// ============================================================================
// GRADE 3 TEMPLATES
// ============================================================================

const G3_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const g = randInt(rng, 3, 8);
      const s = randInt(rng, 3, 9);
      const contexts = [
        { container: 'packs', singular: 'pack', item: 'markers' },
        { container: 'boxes', singular: 'box', item: 'crayons' },
        { container: 'trays', singular: 'tray', item: 'muffins' },
        { container: 'bags', singular: 'bag', item: 'apples' },
        { container: 'baskets', singular: 'basket', item: 'books' },
      ] as const;
      const ctx = pick(rng, contexts);
      const prod = g * s;
      return {
        headline: `Equal Groups: ${g} ${ctx.container.charAt(0).toUpperCase()}${ctx.container.slice(1)} of ${s}`,
        stimulus: `Find the total number of ${ctx.item} in ${g} ${ctx.container} with ${s} ${ctx.item} in each ${ctx.singular}.`,
        visual: {
          kind: 'equation-card',
          expression: `${g} × ${s} = ?`,
          note: `Try splitting ${s} or doubling a smaller group!`,
        },
        talkQuestions: [
          `How can you break ${s} into friendlier parts to solve ${g} × ${s}?`,
          `If you knew ${g - 1} × ${s}, how would that help you find ${g} × ${s}?`,
        ],
        revealAnswer: `${prod} ${ctx.item}`,
        revealStrategies: [
          `Break apart ${s} into 2 parts or skip count by ${s}s ${g} times to reach ${prod}.`,
          `Multiply ${g} × ${s} = ${prod} ${ctx.item}.`,
        ],
      };
    },
    (rng) => {
      const rows = randInt(rng, 3, 7);
      let cols = randInt(rng, 4, 9);
      if (cols === rows) cols = rows < 9 ? rows + 1 : rows - 1;
      const places = [
        { place: 'classroom rug', unit: 'squares' },
        { place: 'tiled patio', unit: 'tiles' },
        { place: 'sticker sheet', unit: 'stickers' },
        { place: 'garden plot', unit: 'sprouts' },
      ] as const;
      const ctx = pick(rng, places);
      const prod = rows * cols;
      return {
        headline: `Array Flip: ${rows} Rows of ${cols}`,
        stimulus: `A ${ctx.place} has ${rows} rows of ${cols} ${ctx.unit}. How many ${ctx.unit} are there in all?`,
        visual: { kind: 'array', rows, cols, caption: `${rows} rows of ${cols} ${ctx.unit}` },
        talkQuestions: [
          `If you rotate the array to ${cols} rows of ${rows}, does the total change?`,
          `How could you split ${cols} columns into two smaller rectangles?`,
        ],
        revealAnswer: `${prod} ${ctx.unit}`,
        revealStrategies: [
          `Split ${cols} columns into friendlier pieces and add the partial products to get ${prod}.`,
          `${rows} × ${cols} = ${prod} ${ctx.unit}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const scale = pick(rng, [2, 5, 10] as const);
      const icons = randInt(rng, 3, 7);
      let otherIcons = randInt(rng, 3, 8);
      if (otherIcons === icons) otherIcons = icons === 8 ? 6 : icons + 1;
      const pairs = [
        { catA: 'Cats', catB: 'Dogs', icon: 'paw' },
        { catA: 'Soccer', catB: 'Track', icon: 'star' },
        { catA: 'Apples', catB: 'Pears', icon: 'leaf' },
        { catA: 'Blue', catB: 'Green', icon: 'dot' },
      ] as const;
      const p = pick(rng, pairs);
      return {
        headline: `Graph Scale Check: ×${scale} Key (${p.catA})`,
        stimulus: `${student} read this scaled picture table and wrote: "${p.catA} got ${icons} votes." Find and fix ${student}'s mistake.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${p.catA} got ${icons} votes because there are ${icons} ${p.icon} icons.`,
          steps: [
            `Key: Each ${p.icon} icon = ${scale} students`,
            `${p.catA} row: ${icons} ${p.icon} icons`,
            `${p.catB} row: ${otherIcons} ${p.icon} icons`,
          ],
        },
        talkQuestions: [
          'What part of the graph key did the student ignore?',
          `How many students do ${icons} ${p.icon} icons actually represent?`,
        ],
        revealAnswer: `${p.catA} got ${icons * scale} votes, not ${icons} votes.`,
        revealStrategies: [
          `Multiply icon count by the scale key: ${icons} × ${scale} = ${icons * scale} votes.`,
          `${p.catB} got ${otherIcons} × ${scale} = ${otherIcons * scale} votes.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const g = randInt(rng, 3, 8);
      const s = randInt(rng, 3, 8);
      const item = pick(rng, ['apples', 'pencils', 'stickers', 'marbles'] as const);
      return {
        headline: `Add vs. Multiply: ${g} Bags of ${s}`,
        stimulus: `${student} tried to find the total ${item} in ${g} bags with ${s} ${item} in each bag. Spot what went wrong.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${g} bags of ${s} ${item} makes ${g + s} ${item}.`,
          steps: [`${g} bags`, `${s} ${item} per bag`, `${g} + ${s} = ${g + s}`],
        },
        talkQuestions: [
          `Does ${g} + ${s} match ${g} equal groups of ${s}?`,
          `What multiplication equation represents all ${g} bags?`,
        ],
        revealAnswer: `${g * s} ${item} (${g} × ${s}), because ${student} added ${g} + ${s} instead of multiplying.`,
        revealStrategies: [
          `Equal groups multiply: ${g} × ${s} = ${g * s} ${item}.`,
          `Adding ${s} repeatedly ${g} times gives ${g * s}, not ${g + s}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const scale = pick(rng, [2, 5, 10] as const);
      const counts = [randInt(rng, 2, 5), randInt(rng, 3, 6), randInt(rng, 2, 6)];
      if (counts[1] === counts[0]) counts[1] = counts[0] + 1;
      const themes = [
        { title: 'Book Drive', rows: ['Room 3A', 'Room 3B', 'Room 3C'], unit: 'books' },
        { title: 'Canned Food Drive', rows: ['Team North', 'Team East', 'Team West'], unit: 'cans' },
        { title: 'Seedling Count', rows: ['Row 1', 'Row 2', 'Row 3'], unit: 'plants' },
      ] as const;
      const t = pick(rng, themes);
      const totals = counts.map((c) => c * scale);
      return {
        headline: `Scaled Table: ${t.title} (×${scale})`,
        stimulus: `Study the scaled ${t.title.toLowerCase()} table (each ★ = ${scale} ${t.unit}). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Group', `Star Symbols (1 ★ = ${scale} ${t.unit})`, `Total ${t.unit}?`],
          rows: counts.map((c, idx) => [t.rows[idx], '★ '.repeat(c).trim(), '?']),
        },
        talkQuestions: [
          'Which group has the most without multiplying yet?',
          `How many more ${t.unit} does ${t.rows[1]} have than ${t.rows[0]}?`,
        ],
        revealAnswer: `${t.rows[0]}: ${totals[0]}, ${t.rows[1]}: ${totals[1]}, ${t.rows[2]}: ${totals[2]} (Total: ${totals[0] + totals[1] + totals[2]} ${t.unit}).`,
        revealStrategies: [
          `Multiply each symbol count by ${scale}: ${counts[0]} × ${scale} = ${totals[0]}, ${counts[1]} × ${scale} = ${totals[1]}, ${counts[2]} × ${scale} = ${totals[2]}.`,
          `Compare symbol differences first, then multiply by ${scale}.`,
        ],
      };
    },
    (rng) => {
      const rows = randInt(rng, 3, 6);
      const cols = randInt(rng, 6, 9);
      const splitCol = pick(rng, [3, 4, 5].filter((c) => c < cols));
      const rightCols = cols - splitCol;
      return {
        headline: `Split Array: ${rows} Rows of (${splitCol} + ${rightCols})`,
        stimulus: `Look closely at how this ${rows} × ${cols} tile array is split into two colors. What do you notice and wonder?`,
        visual: {
          kind: 'array',
          rows,
          cols,
          splitCol,
          caption: `${rows} rows split into ${splitCol} columns + ${rightCols} columns`,
        },
        talkQuestions: [
          'What multiplication expression matches the amber part, and what matches the teal part?',
          'How do the two parts combine to make the whole array?',
        ],
        revealAnswer: `${rows} × ${cols} = (${rows} × ${splitCol}) + (${rows} × ${rightCols}) = ${rows * splitCol} + ${rows * rightCols} = ${rows * cols} tiles.`,
        revealStrategies: [
          `Amber section: ${rows} × ${splitCol} = ${rows * splitCol}. Teal section: ${rows} × ${rightCols} = ${rows * rightCols}.`,
          `Add both partial products: ${rows * splitCol} + ${rows * rightCols} = ${rows * cols}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const p = randInt(rng, 2, 5);
      const q = randInt(rng, p + 1, 8);
      const prod = p * q;
      const offProd = p * (q - 1);
      const repAdd = Array.from({ length: p }, () => String(q)).join(' + ');
      return {
        headline: `Four Group Expressions Around ${prod}`,
        stimulus: `Compare these four group cards (${p} × ${q - 1}, ${p} × ${q}, ${repAdd}, and ${q} × ${p}). Which one doesn’t belong, and why?`,
        wodbItems: [
          {
            label: 'A',
            display: `${p} × ${q - 1}`,
            sublabel: `${p} groups of ${q - 1}`,
            whyUnique: `Only expression whose product is ${offProd} instead of ${prod}.`,
          },
          {
            label: 'B',
            display: `${p} × ${q}`,
            sublabel: `${p} rows of ${q}`,
            whyUnique: `Only multiplication card with ${q} as the second factor.`,
          },
          {
            label: 'C',
            display: repAdd,
            sublabel: 'Repeated addition',
            whyUnique: 'Only expression written as repeated addition instead of ×.',
          },
          {
            label: 'D',
            display: `${q} × ${p}`,
            sublabel: `${q} groups of ${p}`,
            whyUnique: `Only multiplication card with ${q} as the first factor.`,
          },
        ],
        talkQuestions: [
          `Which three expressions equal ${prod}?`,
          'How do B and D show the commutative property of multiplication?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be unique with a clear math reason!',
        revealStrategies: [
          `A (${p} × ${q - 1} = ${offProd}): Only expression not equal to ${prod}.`,
          `B (${p} × ${q}): Only multiplication card with ${q} as the second factor.`,
          `C (${repAdd}): Only expression written with addition instead of ×.`,
          `D (${q} × ${p}): Only multiplication card starting with ${q}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 0, 2);
      const oddStart = 5 * (2 * a + 1);
      const seqA = [oddStart, oddStart + 5, oddStart + 10, oddStart + 15];
      const seqB = [2, 4, 6, 8];
      const m10 = randInt(rng, 1, 3) * 10;
      const seqC = [m10, m10 + 10, m10 + 20, m10 + 30];
      const d = pick(rng, [4, 6, 8] as const);
      const seqD = [d, 2 * d, 3 * d, 4 * d];
      return {
        headline: `Skip-Count Patterns (With ×${d} Scale)`,
        stimulus: `Compare these four skip-count sequences (${seqA[0]}s, 2s, ${seqC[0]}s, and ${d}s). Defend why one doesn’t belong.`,
        wodbItems: [
          {
            label: 'A',
            display: seqA.join(', '),
            sublabel: 'Count by 5s',
            whyUnique: 'Only sequence containing odd numbers.',
          },
          {
            label: 'B',
            display: seqB.join(', '),
            sublabel: 'Count by 2s',
            whyUnique: 'Only sequence where every term is less than 10.',
          },
          {
            label: 'C',
            display: seqC.join(', '),
            sublabel: 'Count by 10s',
            whyUnique: 'Only sequence where every number ends in 0.',
          },
          {
            label: 'D',
            display: seqD.join(', '),
            sublabel: `Count by ${d}s`,
            whyUnique: `Only pattern counting by ${d}s rather than 2s, 5s, or 10s.`,
          },
        ],
        talkQuestions: [
          'Which sequences contain only even numbers?',
          'Which three sequences match standard Grade 3 graph scale keys (×2, ×5, ×10)?',
        ],
        revealAnswer: 'Every sequence A, B, C, or D has a valid mathematical reason!',
        revealStrategies: [
          `A (${seqA.join(', ')}): Only sequence with odd numbers.`,
          'B (2, 4, 6, 8): Only sequence with all terms under 10.',
          `C (${seqC.join(', ')}): Only sequence of multiples of 10.`,
          `D (${seqD.join(', ')}): Only sequence counting by ${d}s instead of 2s, 5s, or 10s.`,
        ],
      };
    },
  ],
};

const G3_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const rows = randInt(rng, 3, 8);
      const cols = randInt(rng, 6, 9);
      const splitCol = cols === 6 ? 4 : 5;
      const area = rows * cols;
      const places = ['garden bed', 'classroom carpet', 'quilt patch', 'brick patio'] as const;
      const place = pick(rng, places);
      return {
        headline: `Rectangle Area Split: ${rows} × ${cols}`,
        stimulus: `Find the area of a ${rows} ft by ${cols} ft ${place} without paper.`,
        visual: {
          kind: 'array',
          rows,
          cols,
          splitCol,
          caption: `${rows} ft × ${cols} ft split at ${splitCol} ft`,
        },
        talkQuestions: [
          `How does splitting ${cols} into ${splitCol} + ${cols - splitCol} make ${rows} × ${cols} fast?`,
          `What other split could you use for ${rows} × ${cols}?`,
        ],
        revealAnswer: `${area} square feet`,
        revealStrategies: [
          `Split ${cols} = ${splitCol} + ${cols - splitCol}: (${rows} × ${splitCol}) + (${rows} × ${cols - splitCol}) = ${rows * splitCol} + ${rows * (cols - splitCol)} = ${area} sq ft.`,
          `Multiply ${rows} × ${cols} = ${area} square feet.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 8);
      const l = randInt(rng, 4, 9);
      const area = w * l;
      return {
        headline: `Missing Side From Area ${area} sq in`,
        stimulus: `A rectangular poster has an area of ${area} square inches and a width of ${w} inches. What is its length?`,
        visual: {
          kind: 'equation-card',
          expression: `${w} × ? = ${area}`,
          note: 'Area = width × length',
        },
        talkQuestions: [
          `What known ${w}s fact lands on ${area}?`,
          `Can you use ${w} × 5 or ${w} × 10 as a benchmark to find the missing length?`,
        ],
        revealAnswer: `${l} inches`,
        revealStrategies: [
          `Think ${area} ÷ ${w} = ${l}, or ${w} × ${l} = ${area}.`,
          `Check with area tiling: ${w} rows of ${l} squares covers ${area} square inches.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      let w = randInt(rng, 3, 7);
      let l = randInt(rng, 4, 9);
      while (w === l || w * l === 2 * (w + l)) {
        w = randInt(rng, 3, 7);
        l = randInt(rng, 4, 9);
      }
      const area = w * l;
      const perim = 2 * (w + l);
      return {
        headline: `Area vs. Perimeter: ${w} cm × ${l} cm`,
        stimulus: `${student} found the area of a ${w} cm by ${l} cm sticker card. Find what ${student} computed instead.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The area of the ${w} cm × ${l} cm card is ${perim} sq cm.`,
          steps: [`Width = ${w} cm, Length = ${l} cm`, `${w} + ${l} + ${w} + ${l} = ${perim}`],
        },
        talkQuestions: [
          `What measurement did ${student} actually calculate with ${w} + ${l} + ${w} + ${l}?`,
          'How do we count unit squares covering the inside of the card?',
        ],
        revealAnswer: `The area is ${area} square cm (${w} × ${l}); ${perim} cm is the perimeter.`,
        revealStrategies: [
          `${student} added all 4 outer sides (perimeter) instead of multiplying rows × columns.`,
          `${w} rows of ${l} unit squares = ${w} × ${l} = ${area} square cm.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const tallH = randInt(rng, 5, 8);
      const tallW = randInt(rng, 3, 4);
      const extW = randInt(rng, 2, 4);
      const botH = randInt(rng, 2, 3);
      const tallArea = tallH * tallW;
      const fullBot = botH * (tallW + extW);
      const wrongTotal = tallArea + fullBot;
      const overlap = botH * tallW;
      const trueArea = tallArea + botH * extW;
      return {
        headline: `Overlapping L-Shape: ${botH} × ${tallW} Corner`,
        stimulus: `${student} split an L-shape into two rectangles and added ${tallArea} + ${fullBot} = ${wrongTotal}. Check the side lengths!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Total area is ${wrongTotal} sq units.`,
          steps: [
            `Full tall bar: ${tallH} × ${tallW} = ${tallArea}`,
            `Full bottom bar (including overlap!): ${botH} × ${tallW + extW} = ${fullBot}`,
            `${tallArea} + ${fullBot} = ${wrongTotal}`,
          ],
        },
        talkQuestions: [
          `Why can't you count the corner ${botH} × ${tallW} region twice?`,
          'What are the true dimensions of the non-overlapping extension?',
        ],
        revealAnswer: `${trueArea} square units (the ${botH} × ${tallW} overlap of ${overlap} was counted twice: ${wrongTotal} − ${overlap} = ${trueArea}).`,
        revealStrategies: [
          `Subtract the overlapping ${botH} × ${tallW} = ${overlap} corner: ${wrongTotal} − ${overlap} = ${trueArea} sq units.`,
          `Or split cleanly without overlap: (${tallH} × ${tallW}) + (${botH} × ${extW}) = ${tallArea} + ${botH * extW} = ${trueArea} sq units.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const rows = randInt(rng, 4, 7);
      const cols = randInt(rng, 7, 9);
      const splitCol = 5;
      const rightCols = cols - splitCol;
      const area = rows * cols;
      return {
        headline: `Two Ways to Tile ${rows} × ${cols}`,
        stimulus: `Look at this ${rows} × ${cols} rectangle split into ${rows} × ${splitCol} and ${rows} × ${rightCols}. What do you notice and wonder?`,
        visual: {
          kind: 'array',
          rows,
          cols,
          splitCol,
          caption: `${rows} rows × (${splitCol} + ${rightCols}) columns`,
        },
        talkQuestions: [
          `Why is splitting at ${splitCol} columns helpful for multiplying ${rows} × ${cols}?`,
          `Could you also think of ${rows} × ${cols} as (${rows} × 10) minus ${10 - cols} columns?`,
        ],
        revealAnswer: `Both ways equal ${area} square units: ${rows * splitCol} + ${rows * rightCols} = ${area}, and ${rows * 10} − ${rows * (10 - cols)} = ${area}.`,
        revealStrategies: [
          `Add the two sections: (${rows} × ${splitCol}) + (${rows} × ${rightCols}) = ${rows * splitCol} + ${rows * rightCols} = ${area}.`,
          `Subtract from 10 columns: (${rows} × 10) − (${rows} × ${10 - cols}) = ${rows * 10} − ${rows * (10 - cols)} = ${area}.`,
        ],
      };
    },
    (rng) => {
      const sets = [
        { area: 12, pairs: [['1', '12'], ['2', '6'], ['3', '?']] },
        { area: 16, pairs: [['1', '16'], ['2', '8'], ['4', '?']] },
        { area: 18, pairs: [['1', '18'], ['2', '9'], ['3', '?']] },
        { area: 20, pairs: [['1', '20'], ['2', '10'], ['4', '?']] },
        { area: 24, pairs: [['1', '24'], ['2', '12'], ['3', '8'], ['4', '?']] },
        { area: 30, pairs: [['1', '30'], ['2', '15'], ['3', '10'], ['5', '?']] },
        { area: 36, pairs: [['1', '36'], ['2', '18'], ['3', '12'], ['4', '?']] },
        { area: 48, pairs: [['1', '48'], ['2', '24'], ['3', '16'], ['4', '12'], ['6', '?']] },
      ] as const;
      const s = pick(rng, sets);
      const lastW = Number.parseInt(s.pairs[s.pairs.length - 1][0], 10);
      const lastL = s.area / lastW;
      return {
        headline: `Whole-Number Rectangles With Area ${s.area}`,
        stimulus: `Study this table of whole-number rectangles that all have an area of ${s.area} square units.`,
        visual: {
          kind: 'data-table',
          headers: ['Width', 'Length', 'Area'],
          rows: s.pairs.map(([w, l]) => [w, l, `${s.area} sq units`]),
        },
        talkQuestions: [
          'As the width increases down the table, what happens to the length?',
          'What number replaces the ? in the last row?',
        ],
        revealAnswer: `Width ${lastW} pairs with Length ${lastL} (${lastW} × ${lastL} = ${s.area}); doubling width halves length.`,
        revealStrategies: [
          `${lastW} × ${lastL} = ${s.area}, so the missing length is ${lastL}.`,
          'Halving-and-doubling keeps the area constant.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const presets = [
        { target: 16, s: 4, aW: 3, aL: 6, cW: 2, cL: 8 },
        { target: 16, s: 4, aW: 4, aL: 5, cW: 2, cL: 8 },
        { target: 36, s: 6, aW: 5, aL: 7, cW: 4, cL: 9 },
        { target: 36, s: 6, aW: 4, aL: 8, cW: 3, cL: 12 },
        { target: 64, s: 8, aW: 7, aL: 9, cW: 4, cL: 16 },
        { target: 100, s: 10, aW: 9, aL: 11, cW: 4, cL: 25 },
      ] as const;
      const p = pick(rng, presets);
      const offArea = p.aW * p.aL;
      const perimC = 2 * (p.cW + p.cL);
      return {
        headline: `Four Rectangular Rugs (Target Area ${p.target})`,
        stimulus: `Compare the four rectangular rugs (${p.aW}×${p.aL}, ${p.s}×${p.s}, ${p.cW}×${p.cL}, and 1×${p.target}). Which one doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${p.aW} × ${p.aL}`,
            sublabel: `Area = ${offArea} sq ft`,
            whyUnique: `Only rectangle with an area of ${offArea} sq ft (others are ${p.target} sq ft).`,
          },
          {
            label: 'B',
            display: `${p.s} × ${p.s}`,
            sublabel: 'Square rug',
            whyUnique: 'Only square (equal side lengths).',
          },
          {
            label: 'C',
            display: `${p.cW} × ${p.cL}`,
            sublabel: `Area = ${p.target} sq ft`,
            whyUnique: `Only rectangle with a perimeter of ${perimC} ft.`,
          },
          {
            label: 'D',
            display: `1 × ${p.target}`,
            sublabel: 'Unit-wide strip',
            whyUnique: 'Only rectangle with a side length of 1 ft.',
          },
        ],
        talkQuestions: [
          `Which three rectangles share an area of ${p.target} sq ft?`,
          'Which rectangle is a square?',
        ],
        revealAnswer: 'Each rectangle A, B, C, or D has a valid reason not to belong!',
        revealStrategies: [
          `A: Only one with area ${offArea} sq ft instead of ${p.target} sq ft.`,
          `B: Only square (${p.s} × ${p.s}).`,
          `C: Only one with perimeter ${perimC} ft.`,
          'D: Only 1-unit-wide strip.',
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 2, 3);
      const r = 2 * k; // 4 or 6
      const h = pick(rng, [3, 4, 5].filter((v) => v !== k));
      const c = 2 * h;
      const total = r * c;
      return {
        headline: `Area Split Expressions Around ${r} × ${c}`,
        stimulus: `Compare these four area expressions for ${r} × ${c} and ${r} × ${c - 1}. Which expression doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `(${r} × ${h}) + (${r} × ${h - 1})`,
            sublabel: 'Distributive split',
            whyUnique: `Only expression for ${r} × ${c - 1} (equals ${r * (c - 1)}).`,
          },
          {
            label: 'B',
            display: `${r} × ${c}`,
            sublabel: 'Single product',
            whyUnique: 'Only unsplit single multiplication expression.',
          },
          {
            label: 'C',
            display: `(${r} × ${h}) + (${r} × ${h})`,
            sublabel: 'Equal column halves',
            whyUnique: `Only column-split into two identical ${r} × ${h} pieces.`,
          },
          {
            label: 'D',
            display: `(${k} × ${c}) + (${k} × ${c})`,
            sublabel: 'Row split',
            whyUnique: `Only expression splitting the ${r} rows (${k} + ${k}) instead of columns.`,
          },
        ],
        talkQuestions: [
          `Which three expressions equal ${total}?`,
          `Notice how C and D split different sides of the ${r} × ${c} rectangle!`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only expression equal to ${r * (c - 1)} instead of ${total}.`,
          'B: Only expression not written as a sum of two smaller rectangles.',
          `C: Only column-split into two identical ${r} × ${h} pieces.`,
          `D: Only expression that splits the rows (${k} + ${k}) instead of columns.`,
        ],
      };
    },
  ],
};

const G3_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const h = randInt(rng, 2, 6);
      const delta = randInt(rng, 1, 4);
      const a = h * 100 - delta;
      const b = randInt(rng, 123, 980 - a);
      const sum = a + b;
      return {
        headline: `Near-Hundred Compensation: ${a} + ${b}`,
        stimulus: `Solve ${a} + ${b} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `Notice ${a} is only ${delta} away from ${h * 100}!`,
        },
        talkQuestions: [
          `If you add ${delta} to ${a} to make ${h * 100}, what must you adjust to keep the sum accurate?`,
          'Could you instead add hundreds, tens, and ones from left to right?',
        ],
        revealAnswer: `${sum}`,
        revealStrategies: [
          `Make a hundred: ${h * 100} + ${b} = ${h * 100 + b}, then subtract ${delta} → ${sum}.`,
          `Shift ${delta} from ${b} to ${a}: ${h * 100} + ${b - delta} = ${sum}.`,
        ],
      };
    },
    (rng) => {
      const topH = randInt(rng, 4, 9);
      const top = topH * 100;
      const mid = (topH - 1) * 100;
      const min = (topH - 2) * 100;
      const sub = min + randInt(rng, 2, 7) * 10 + randInt(rng, 1, 9);
      const diff = top - sub;
      return {
        headline: `Count Up to ${top}: ${top} − ${sub}`,
        stimulus: `Find ${top} − ${sub} mentally.`,
        visual: {
          kind: 'number-line',
          min,
          max: top,
          stepLabel: `Jump from ${sub} to ${top}`,
          markers: [
            { pos: sub, label: String(sub), highlight: true },
            { pos: mid, label: String(mid) },
            { pos: top, label: String(top), highlight: true },
          ],
        },
        talkQuestions: [
          `How far is ${sub} from ${mid}?`,
          `Once you reach ${mid}, how much more to reach ${top}?`,
        ],
        revealAnswer: `Difference: ${diff}`,
        revealStrategies: [
          `Count up in two jumps: ${sub} + ${mid - sub} = ${mid}, then ${mid} + 100 = ${top} → ${diff}.`,
          `Subtract 1 from both numbers (constant difference): ${top - 1} − ${sub - 1} = ${diff}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aH = randInt(rng, 4, 8);
      const aT = randInt(rng, 1, 4);
      const aO = randInt(rng, 1, 4);
      const bH = randInt(rng, 1, aH - 2);
      const bT = randInt(rng, aT + 2, 9);
      const bO = randInt(rng, aO + 2, 9);
      const a = aH * 100 + aT * 10 + aO;
      const b = bH * 100 + bT * 10 + bO;
      const wrong = (aH - bH) * 100 + (bT - aT) * 10 + (bO - aO);
      const trueDiff = a - b;
      return {
        headline: `Subtraction Regrouping Check: ${a} − ${b}`,
        stimulus: `${student} solved ${a} − ${b} and got ${wrong}. Spot the place-value error.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} − ${b} = ${wrong}`,
          steps: [
            `Hundreds: ${aH} − ${bH} = ${aH - bH}`,
            `Tens: ${bT} − ${aT} = ${bT - aT}`,
            `Ones: ${bO} − ${aO} = ${bO - aO}`,
          ],
        },
        talkQuestions: [
          `In the ones place, can you flip ${aO} − ${bO} into ${bO} − ${aO}?`,
          `What happens when you regroup 1 ten and 1 hundred in ${a}?`,
        ],
        revealAnswer: `The true difference is ${trueDiff}; ${student} subtracted bottom-minus-top without regrouping.`,
        revealStrategies: [
          `Regroup tens and hundreds carefully: ${a} − ${b} = ${trueDiff}.`,
          `Check by adding back: ${trueDiff} + ${b} = ${a}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const h = randInt(rng, 2, 8);
      const min = h * 100;
      const max = (h + 1) * 100;
      const mid = min + 50;
      return {
        headline: `Midpoint Rounding Check: ${mid}`,
        stimulus: `${student} rounded ${mid} to the nearest hundred and wrote ${min}. What should ${student} remember?`,
        visual: {
          kind: 'number-line',
          min,
          max,
          markers: [
            { pos: min, label: String(min) },
            { pos: mid, label: `${mid} (Halfway)`, highlight: true },
            { pos: max, label: String(max) },
          ],
        },
        talkQuestions: [
          `Where does ${mid} sit between ${min} and ${max}?`,
          'What is the rounding rule when a number lands right at the halfway midpoint?',
        ],
        revealAnswer: `${mid} rounds up to ${max} (not ${min}) because 5 tens is the halfway midpoint.`,
        revealStrategies: [
          `At the midpoint ${mid}, rounding to the nearest hundred rounds up to ${max}.`,
          'Look at the tens digit (5): 5 or more rounds up to the next hundred.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const h = randInt(rng, 2, 8);
      const t = pick(rng, [2, 3, 4, 6, 7] as const);
      const o = pick(rng, [2, 3, 4, 6, 7, 8] as const);
      const n = h * 100 + t * 10 + o;
      const min = h * 100;
      const max = (h + 1) * 100;
      const nearestHundred = roundIntAt(n, 100);
      const nearestTen = roundIntAt(n, 10);
      return {
        headline: `Rounding Window Around ${n}`,
        stimulus: `Look at ${n} placed between ${min} and ${max} on this number line. What do you notice and wonder?`,
        visual: {
          kind: 'number-line',
          min,
          max,
          markers: [
            { pos: min, label: String(min) },
            { pos: n, label: String(n), highlight: true },
            { pos: max, label: String(max) },
          ],
        },
        talkQuestions: [
          `Is ${n} closer to ${min} or ${max}?`,
          `What happens if you round ${n} to the nearest TEN instead of nearest HUNDRED?`,
        ],
        revealAnswer: `Nearest hundred: ${nearestHundred}. Nearest ten: ${nearestTen}.`,
        revealStrategies: [
          `${n} is ${n - min} away from ${min} and ${max - n} away from ${max} → nearest hundred is ${nearestHundred}.`,
          `Nearest ten looks at the ones digit (${o}): ${n} rounds to ${nearestTen}.`,
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 2, 4);
      const d = randInt(rng, 2, 4);
      const b = k * 100 - d;
      const a = (k + randInt(rng, 2, 4)) * 100 + randInt(rng, 1, 9);
      const diff = a - b;
      return {
        headline: `Constant Difference: ${a} − ${b}`,
        stimulus: `Examine ${a} − ${b} and its shifted partners in this table. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Shift Applied', 'Same Distance?'],
          rows: [
            [`${a} − ${b}`, 'Original', '?'],
            [`${a + d} − ${b + d}`, `+${d} to both numbers`, '?'],
            [`${a - d} − ${b - d}`, `−${d} from both numbers`, '?'],
          ],
        },
        talkQuestions: [
          `Why does adding ${d} to both numbers keep the distance on a number line identical?`,
          'Which row is easiest to solve in your head?',
        ],
        revealAnswer: `All three equal ${diff}; shifting both numbers equally keeps the difference unchanged.`,
        revealStrategies: [
          `Row 2 gives ${a + d} − ${b + d} = ${diff} immediately in your head.`,
          `Rows 1 and 3 also equal ${diff}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const h = randInt(rng, 3, 7);
      const u = pick(rng, [2, 4, 6, 8] as const);
      const nA = (h - 1) * 100 + 50 + u;
      const nB = h * 100 + 40 + u;
      const nC = (h - 1) * 100 + 95;
      const nD = (h - 1) * 100 + 40 + u;
      return {
        headline: `Four Numbers Near ${h * 100}`,
        stimulus: `Compare the four numbers ${nA}, ${nB}, ${nC}, and ${nD} near ${h * 100}. Which number doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: String(nA),
            sublabel: `${h - 1} hundreds, 5 tens, ${u} ones`,
            whyUnique: `Only number in the ${(h - 1) * 100 + 50}s.`,
          },
          {
            label: 'B',
            display: String(nB),
            sublabel: `${h} hundreds, 4 tens, ${u} ones`,
            whyUnique: `Only number greater than ${h * 100}.`,
          },
          {
            label: 'C',
            display: String(nC),
            sublabel: `${h - 1} hundreds, 9 tens, 5 ones`,
            whyUnique: 'Only odd number (and only multiple of 5).',
          },
          {
            label: 'D',
            display: String(nD),
            sublabel: `${h - 1} hundreds, 4 tens, ${u} ones`,
            whyUnique: `Only number that rounds to ${(h - 1) * 100} instead of ${h * 100} to the nearest hundred.`,
          },
        ],
        talkQuestions: [
          `Which three numbers round to ${h * 100} to the nearest hundred?`,
          'Which number is odd? Which are even?',
        ],
        revealAnswer: `Every number A, B, C, or D stands out for a clear place-value reason!`,
        revealStrategies: [
          `A (${nA}): Only number in the ${(h - 1) * 100 + 50}s.`,
          `B (${nB}): Only number greater than ${h * 100}.`,
          `C (${nC}): Only odd number and only multiple of 5.`,
          `D (${nD}): Only number rounding down to ${(h - 1) * 100} (nearest hundred).`,
        ],
      };
    },
    (rng) => {
      const h = randInt(rng, 5, 8);
      const sumTarget = h * 100;
      const offSum = (h - 1) * 100;
      const half = sumTarget / 2;
      return {
        headline: `Four Addition Pairs Near ${sumTarget}`,
        stimulus: `Compare these four addition expressions near ${sumTarget} (${(h - 2) * 100 + 50}+50, ${(h - 2) * 100 - 1}+201, ${(h - 2) * 100 + 20}+180, ${half}+${half}). Which one doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${(h - 2) * 100 + 50} + 50`,
            sublabel: 'Multiples of 50',
            whyUnique: `Only expression whose sum is ${offSum} instead of ${sumTarget}.`,
          },
          {
            label: 'B',
            display: `${(h - 2) * 100 - 1} + 201`,
            sublabel: 'Near-hundreds',
            whyUnique: 'Only expression with odd addends.',
          },
          {
            label: 'C',
            display: `${(h - 2) * 100 + 20} + 180`,
            sublabel: 'Multiples of 10',
            whyUnique: 'Only expression combining 20 + 80 in the tens and ones.',
          },
          {
            label: 'D',
            display: `${half} + ${half}`,
            sublabel: 'Doubles',
            whyUnique: 'Only doubles fact (identical addends).',
          },
        ],
        talkQuestions: [
          `Which three expressions add up to ${sumTarget}?`,
          'Which expression requires regrouping in the ones place?',
        ],
        revealAnswer: 'A, B, C, or D can each be defended!',
        revealStrategies: [
          `A: Only sum equal to ${offSum} (others equal ${sumTarget}).`,
          'B: Only pair of odd addends.',
          'C: Only expression combining 2 tens + 8 tens.',
          `D: Only doubles expression (${half} + ${half}).`,
        ],
      };
    },
  ],
};

const G3_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 4, 9);
      const b = randInt(rng, 6, 9);
      const prod = a * b;
      return {
        headline: `Think Multiplication: ${prod} ÷ ${a}`,
        stimulus: `Solve ${prod} ÷ ${a} mentally using a related multiplication fact.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} × ? = ${prod}`,
          note: 'Fact family connection',
        },
        talkQuestions: [
          `If ${a} × 5 = ${a * 5}, how many more ${a}s do you need to reach ${prod}?`,
          'What are all four equations in this fact family?',
        ],
        revealAnswer: `Quotient: ${b}`,
        revealStrategies: [
          `Start at ${a} × 5 = ${a * 5} and add ${b - 5} more group${b - 5 === 1 ? '' : 's'} of ${a} → ${b}.`,
          `Recall ${a} × ${b} = ${prod}, so ${prod} ÷ ${a} = ${b}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 3, 8);
      const q2 = randInt(rng, 2, 5);
      const q = 10 + q2;
      const dividend = a * q;
      const item = pick(rng, ['chairs', 'cones', 'books', 'tiles'] as const);
      return {
        headline: `Break-Apart Division: ${dividend} ÷ ${a}`,
        stimulus: `There are ${dividend} ${item} arranged in ${a} equal rows. How many ${item} are in each row?`,
        visual: {
          kind: 'equation-card',
          expression: `${dividend} ÷ ${a} = ?`,
          note: `Try splitting ${dividend} into ${a * 10} + ${a * q2}!`,
        },
        talkQuestions: [
          `How does knowing ${a} × 10 = ${a * 10} help with ${dividend} ÷ ${a}?`,
          `What is left after putting 10 ${item} in each of the ${a} rows?`,
        ],
        revealAnswer: `${q} ${item} per row`,
        revealStrategies: [
          `Split ${dividend} = ${a * 10} + ${a * q2}. ${a * 10} ÷ ${a} = 10 and ${a * q2} ÷ ${a} = ${q2} → ${q}.`,
          `Check: ${a} × ${q} = ${dividend}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 3, 8);
      let b = randInt(rng, 4, 9);
      if (b === a) b = a === 9 ? 7 : a + 1;
      const prod = a * b;
      return {
        headline: `Fact Family Order: ${prod}, ${a}, and ${b}`,
        stimulus: `${student} wrote the fact family for ${prod} ÷ ${a} = ${b}. Check line 3!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${prod} ÷ ${a} = ${b} means ${b} ÷ ${a} = ${prod}.`,
          steps: [`${a} × ${b} = ${prod}`, `${b} × ${a} = ${prod}`, `${b} ÷ ${a} = ${prod}`],
        },
        talkQuestions: [
          'In division, which number must stay the total (dividend) being shared?',
          `What is the true second division equation for ${a}, ${b}, and ${prod}?`,
        ],
        revealAnswer: `The second division equation is ${prod} ÷ ${b} = ${a} (not ${b} ÷ ${a} = ${prod}).`,
        revealStrategies: [
          `The total (${prod}) must be the dividend: ${prod} ÷ ${a} = ${b} and ${prod} ÷ ${b} = ${a}.`,
          `${b} cannot be divided by ${a} to make ${prod}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d = randInt(rng, 3, 9);
      const item = pick(rng, ['cookies', 'stickers', 'pencils', 'cards'] as const);
      return {
        headline: `Zero in Division: 0 ÷ ${d}`,
        stimulus: `${student} wrote: "0 ÷ ${d} = ${d} because you still have ${d}." Is ${student} right?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `0 ÷ ${d} = ${d}`,
          steps: [`0 ${item} shared among ${d} friends`, `Each friend gets ${d}?`],
        },
        talkQuestions: [
          `If there are 0 ${item} on the table for ${d} friends, how many does each friend get?`,
          `Check with multiplication: does ${d} × ${d} equal 0?`,
        ],
        revealAnswer: `0 (0 ${item} shared among ${d} friends gives 0 each, because ${d} × 0 = 0).`,
        revealStrategies: [
          `Zero divided by any nonzero number is 0: 0 ÷ ${d} = 0.`,
          `Related multiplication check: ${d} × 0 = 0.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = randInt(rng, 3, 7);
      let b = randInt(rng, 4, 9);
      if (b === a) b = a + 1;
      const prod = a * b;
      return {
        headline: `Sharing vs. Grouping ${prod} Pencils`,
        stimulus: `Compare these two division stories for ${prod} pencils. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Model', 'Story', 'Equation'],
          rows: [
            ['Equal Sharing', `${prod} pencils shared into ${a} bins`, `${prod} ÷ ${a} = ?`],
            ['Equal Grouping', `${prod} pencils packed ${a} per box`, `${prod} ÷ ${a} = ?`],
          ],
        },
        talkQuestions: [
          `Both problems use ${prod} ÷ ${a} — what does the quotient mean in each story?`,
          'How does the same multiplication fact solve both?',
        ],
        revealAnswer: `Both equal ${b} (${b} pencils per bin vs. ${b} boxes); both use ${a} × ${b} = ${prod}.`,
        revealStrategies: [
          `Equal sharing finds the group size (${b} pencils per bin).`,
          `Equal grouping finds the number of groups (${b} boxes).`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 3, 8);
      return {
        headline: `Division Doubling Pattern (÷ ${d})`,
        stimulus: `Look down the dividend and quotient columns for ÷ ${d}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Dividend', 'Quotient'],
          rows: [
            [`${d * 2} ÷ ${d}`, String(d * 2), '2'],
            [`${d * 4} ÷ ${d}`, String(d * 4), '4'],
            [`${d * 8} ÷ ${d}`, String(d * 8), '8'],
            [`${d * 10} ÷ ${d}`, String(d * 10), '?'],
          ],
        },
        talkQuestions: [
          'What happens to the quotient each time the dividend doubles?',
          'What number replaces the ? in the last row?',
        ],
        revealAnswer: `10 (${d * 10} ÷ ${d} = 10); doubling the dividend doubles the quotient.`,
        revealStrategies: [
          `${d} × 10 = ${d * 10}, so ${d * 10} ÷ ${d} = 10.`,
          'Notice 2 → 4 → 8 doubles as the dividend doubles.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 3, 7);
      const b = randInt(rng, a + 1, 9);
      const prod = a * b;
      return {
        headline: `Four Fact-Family Cards (${a}, ${b}, ${prod})`,
        stimulus: `Compare these four equations using ${a}, ${b}, and ${prod}. Which card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${a} × ${b} = ${prod}`,
            sublabel: 'Multiplication',
            whyUnique: 'Only multiplication equation.',
          },
          {
            label: 'B',
            display: `${prod} ÷ ${a} = ${b}`,
            sublabel: 'Division',
            whyUnique: `Only true equation dividing by ${a}.`,
          },
          {
            label: 'C',
            display: `${prod} ÷ ${b} = ${a}`,
            sublabel: 'Division',
            whyUnique: `Only equation dividing by ${b}.`,
          },
          {
            label: 'D',
            display: `${b} ÷ ${a} = ${prod}`,
            sublabel: 'Check me!',
            whyUnique: 'Only mathematically false equation.',
          },
        ],
        talkQuestions: [
          'Which three cards form part of a valid fact family?',
          'Why is card D impossible for whole numbers?',
        ],
        revealAnswer: 'Any of A, B, C, or D has a clear mathematical reason!',
        revealStrategies: [
          'A: Only multiplication equation.',
          `B: Only true equation with divisor ${a}.`,
          `C: Only equation with divisor ${b}.`,
          `D: Only false equation (${b} ÷ ${a} cannot equal ${prod}).`,
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 4, 9);
      let q = randInt(rng, 3, 8);
      if (q === k) q = k === 8 ? 6 : k + 1;
      const prod = k * q;
      return {
        headline: `Unknown-Factor Puzzles Around ${prod}`,
        stimulus: `Compare these four missing-number puzzles involving ${k}, ${q}, and ${prod}. Which puzzle doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${k} × ? = ${prod}`,
            sublabel: 'Missing factor',
            whyUnique: 'Only puzzle written as multiplication.',
          },
          {
            label: 'B',
            display: `${prod} ÷ ${k} = ?`,
            sublabel: 'Division',
            whyUnique: `Only division puzzle whose answer is ${q}.`,
          },
          {
            label: 'C',
            display: `${prod} ÷ ${q} = ?`,
            sublabel: 'Division',
            whyUnique: `Only puzzle whose answer is ${k} instead of ${q}.`,
          },
          {
            label: 'D',
            display: `${prod + k} ÷ ${k} = ?`,
            sublabel: 'Division',
            whyUnique: `Only puzzle with dividend ${prod + k} (answer ${q + 1}).`,
          },
        ],
        talkQuestions: [
          `Which puzzles have ? = ${q}?`,
          'How do A, B, and C share the same fact family?',
        ],
        revealAnswer: 'Each puzzle A, B, C, or D can be defended!',
        revealStrategies: [
          'A: Only puzzle using ×.',
          `B: Only division puzzle with quotient ${q}.`,
          `C: Only puzzle with quotient ${k}.`,
          `D: Only puzzle using total ${prod + k} (quotient ${q + 1}).`,
        ],
      };
    },
  ],
};

const G3_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const opts = [
        { den: 2, w: 3 },
        { den: 3, w: 2 },
        { den: 3, w: 3 },
        { den: 4, w: 2 },
        { den: 4, w: 3 },
        { den: 6, w: 2 },
        { den: 8, w: 2 },
      ] as const;
      const o = pick(rng, opts);
      const num = o.w * o.den;
      return {
        headline: `Whole-Number Fractions: ${num}/${o.den}`,
        stimulus: `How many whole bars equal ${num}/${o.den}?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            {
              label: `${num}/${o.den}`,
              num,
              den: o.den,
              tone: 'amber',
              splitAt: o.den,
            },
          ],
        },
        talkQuestions: [
          `How many ${denWord(o.den)} make 1 whole bar?`,
          `How do you see ${num} ÷ ${o.den} in the fraction bar?`,
        ],
        revealAnswer: `${o.w} wholes`,
        revealStrategies: [
          `Each whole holds ${o.den}/${o.den}, and ${num} ÷ ${o.den} = ${o.w} wholes.`,
          `Count the unit dividers: ${o.w} full bars of ${o.den} parts.`,
        ],
      };
    },
    (rng) => {
      const num = randInt(rng, 1, 3);
      const d1 = randInt(rng, Math.max(3, num + 1), 5);
      const d2 = pick(rng, [6, 8, 10, 12] as const);
      return {
        headline: `Same Numerator: ${num}/${d1} vs. ${num}/${d2}`,
        stimulus: `Which fraction is greater: ${num}/${d1} or ${num}/${d2}?`,
        visual: {
          kind: 'equation-card',
          expression: `${num}/${d1}  ___  ${num}/${d2}`,
          note: `Both fractions have ${num} shaded piece${num === 1 ? '' : 's'}!`,
        },
        talkQuestions: [
          `Which denominator cuts the whole into larger pieces: ${d1} or ${d2}?`,
          `If both have ${pluralize(num, 'piece')}, why does piece size decide the winner?`,
        ],
        revealAnswer: `${num}/${d1} is greater`,
        revealStrategies: [
          `Fewer cuts (${d1}) make larger pieces than ${d2} cuts, so ${num}/${d1} > ${num}/${d2}.`,
          `Compare unit pieces: 1/${d1} > 1/${d2}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const den = pick(rng, [3, 4, 5, 6] as const);
      const num = randInt(rng, 1, den - 1);
      return {
        headline: `Ticks vs. Spaces on 0–1 (${denWord(den)})`,
        stimulus: `${student} looked at the ? point on this number line and wrote ${num}/${den + 1}. Spot the mistake!`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: `0 to 1 partitioned into ${den} equal spaces`,
          markers: [
            { pos: 0, label: '0' },
            { pos: num / den, label: '?' },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          'Should we count tick marks or equal spaces between 0 and 1?',
          `How many equal spaces are between 0 and 1?`,
        ],
        revealAnswer: `${num}/${den}, not ${num}/${den + 1} (there are ${den} equal spaces between 0 and 1).`,
        revealStrategies: [
          `Count the ${den} equal jumps from 0 to 1; the point is ${num} jump${num === 1 ? '' : 's'} past 0 → ${num}/${den}.`,
          `${student} counted tick marks instead of spaces.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d1 = pick(rng, [3, 4, 5] as const);
      const d2 = pick(rng, [6, 8, 10, 12] as const);
      return {
        headline: `Bigger Denominator Trap: 1/${d1} vs. 1/${d2}`,
        stimulus: `${student} compared 1/${d1} and 1/${d2} and claimed 1/${d2} is greater. Explain why that is backwards.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `1/${d2} > 1/${d1}`,
          steps: [`${d2} is bigger than ${d1}`, `So 1/${d2} must be bigger than 1/${d1}.`],
        },
        talkQuestions: [
          `If one pizza is cut into ${d2} slices and an equal pizza into ${d1} slices, which slice is bigger?`,
          'What does the denominator tell us about the size of each equal part?',
        ],
        revealAnswer: `1/${d1} is greater than 1/${d2}; cutting a whole into ${d2} parts makes smaller pieces.`,
        revealStrategies: [
          `More equal parts (${d2}) means smaller pieces, so 1/${d1} > 1/${d2}.`,
          'For unit fractions, the smaller denominator gives the larger piece.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const bases = [
        { n: 1, d: 2 },
        { n: 1, d: 3 },
        { n: 2, d: 3 },
        { n: 1, d: 4 },
        { n: 3, d: 4 },
      ] as const;
      const b = pick(rng, bases);
      return {
        headline: `Equivalent Bars for ${b.n}/${b.d}`,
        stimulus: `Study these three fraction bars starting from ${b.n}/${b.d}. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${b.n}/${b.d}`, num: b.n, den: b.d, tone: 'amber' },
            { label: `${b.n * 2}/${b.d * 2}`, num: b.n * 2, den: b.d * 2, tone: 'indigo' },
            { label: `${b.n * 3}/${b.d * 3}`, num: b.n * 3, den: b.d * 3, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'Do the three shaded amounts end at the exact same spot?',
          'How do the numerator and denominator change from bar to bar?',
        ],
        revealAnswer: `All three bars show the exact same amount: ${b.n}/${b.d} = ${b.n * 2}/${b.d * 2} = ${b.n * 3}/${b.d * 3}.`,
        revealStrategies: [
          'Doubling or tripling the total parts also doubles or triples the shaded parts.',
          'Equivalent fractions name the exact same point on a number line.',
        ],
      };
    },
    (rng) => {
      const den = pick(rng, [2, 3, 4] as const);
      const num = randInt(rng, den + 1, 2 * den - 1);
      const extra = num - den;
      return {
        headline: `Fractions Beyond 1 Whole: ${num}/${den}`,
        stimulus: `Look at ${num}/${den} plotted past 1 on this 0–2 number line. What do you notice and wonder?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 2,
          stepLabel: `0 to 2 in ${denWord(den)}`,
          markers: [
            { pos: 0, label: '0' },
            { pos: 1, label: '1' },
            { pos: num / den, label: `${num}/${den}`, highlight: true },
            { pos: 2, label: '2' },
          ],
        },
        talkQuestions: [
          `How many ${denWord(den)} past 1 whole is ${num}/${den}?`,
          `How would you write ${num}/${den} as a mixed number?`,
        ],
        revealAnswer: `${num}/${den} is greater than 1 whole (equal to 1 and ${extra}/${den}).`,
        revealStrategies: [
          `1 whole = ${den}/${den}, plus ${extra}/${den} more reaches ${num}/${den}.`,
          `It sits ${extra} jump${extra === 1 ? '' : 's'} to the right of 1.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const dHalf = pick(rng, [4, 6, 8] as const);
      const dWhole = pick(rng, [3, 4, 5, 6] as const);
      const dUnit = pick(rng, [3, 5, 7].filter((d) => d !== dWhole));
      const dImp = pick(rng, [2, 3, 4] as const);
      return {
        headline: `Four Fractions Around 1/2 and 1 (${denWord(dHalf)} & ${denWord(dWhole)})`,
        stimulus: `Compare ${dHalf / 2}/${dHalf}, ${dWhole}/${dWhole}, 1/${dUnit}, and ${dImp + 1}/${dImp}. Which fraction card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${dHalf / 2}/${dHalf}`,
            sublabel: 'Benchmark',
            whyUnique: 'Only fraction equal to 1/2.',
          },
          {
            label: 'B',
            display: `${dWhole}/${dWhole}`,
            sublabel: 'Whole',
            whyUnique: 'Only fraction equal to 1 whole.',
          },
          {
            label: 'C',
            display: `1/${dUnit}`,
            sublabel: 'Unit fraction',
            whyUnique: 'Only unit fraction (numerator 1, less than 1/2).',
          },
          {
            label: 'D',
            display: `${dImp + 1}/${dImp}`,
            sublabel: 'Improper',
            whyUnique: 'Only fraction greater than 1 whole.',
          },
        ],
        talkQuestions: [
          'Which fraction is less than 1/2? Which is greater than 1?',
          'Can you place all four fractions in order from least to greatest?',
        ],
        revealAnswer: 'Every fraction A, B, C, or D has a valid reason not to belong!',
        revealStrategies: [
          `A (${dHalf / 2}/${dHalf}): Only fraction equal to 1/2.`,
          `B (${dWhole}/${dWhole}): Only fraction equal to 1 whole.`,
          `C (1/${dUnit}): Only unit fraction less than 1/2.`,
          `D (${dImp + 1}/${dImp}): Only fraction greater than 1.`,
        ],
      };
    },
    (rng) => {
      const families = [
        { bN: 1, bD: 2, oN: 2, oD: 3 },
        { bN: 1, bD: 3, oN: 2, oD: 5 },
        { bN: 1, bD: 4, oN: 3, oD: 5 },
        { bN: 2, bD: 3, oN: 3, oD: 4 },
      ] as const;
      const f = pick(rng, families);
      return {
        headline: `Equivalence Cards Around ${f.bN}/${f.bD}`,
        stimulus: `Compare ${f.bN}/${f.bD}, ${f.bN * 2}/${f.bD * 2}, ${f.oN}/${f.oD}, and ${f.bN * 3}/${f.bD * 3}. Which fraction card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${f.bN}/${f.bD}`,
            sublabel: 'Simplest form',
            whyUnique: 'Only equivalent card written in simplest form.',
          },
          {
            label: 'B',
            display: `${f.bN * 2}/${f.bD * 2}`,
            sublabel: 'Scaled ×2',
            whyUnique: `Only fraction with denominator ${f.bD * 2}.`,
          },
          {
            label: 'C',
            display: `${f.oN}/${f.oD}`,
            sublabel: 'Check value!',
            whyUnique: `Only fraction NOT equivalent to ${f.bN}/${f.bD}.`,
          },
          {
            label: 'D',
            display: `${f.bN * 3}/${f.bD * 3}`,
            sublabel: 'Scaled ×3',
            whyUnique: `Only fraction with denominator ${f.bD * 3}.`,
          },
        ],
        talkQuestions: [
          `Which three fractions are equivalent to ${f.bN}/${f.bD}?`,
          `How can you prove ${f.oN}/${f.oD} is not equal to ${f.bN}/${f.bD}?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only simplest-form fraction for ${f.bN}/${f.bD}.`,
          `B: Only card with denominator ${f.bD * 2}.`,
          `C: Only fraction not equal to ${f.bN}/${f.bD}.`,
          `D: Only card with denominator ${f.bD * 3}.`,
        ],
      };
    },
  ],
};

const G3_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const startH = randInt(rng, 1, 11);
      const startM = pick(rng, [35, 40, 45, 50] as const);
      const addM = pick(rng, [25, 30, 35, 40, 45] as const);
      const totalM = startM + addM;
      const endH = ((startH + Math.floor(totalM / 60) - 1) % 12) + 1;
      const endM = totalM % 60;
      const endLabel = formatClockTime(endH, endM);
      return {
        headline: `Elapsed Time Across ${((startH % 12) + 1)}:00`,
        stimulus: `Recess starts at ${formatClockTime(startH, startM)} and lasts ${addM} minutes. What time does it end?`,
        visual: {
          kind: 'equation-card',
          expression: `${formatClockTime(startH, startM)} + ${addM} min = ?`,
          note: `Bridge through ${((startH % 12) + 1)}:00 first!`,
        },
        talkQuestions: [
          `How many minutes does it take to reach ${((startH % 12) + 1)}:00?`,
          'How many minutes remain after crossing the hour mark?',
        ],
        revealAnswer: endLabel,
        revealStrategies: [
          `Jump ${60 - startM} min to ${((startH % 12) + 1)}:00, then add ${addM - (60 - startM)} min → ${endLabel}.`,
          `Or add 1 hour (${addM} is ${60 - addM} min shy of 60) and step back ${60 - addM} min → ${endLabel}.`,
        ],
      };
    },
    (rng) => {
      const whole = randInt(rng, 0, 5);
      const halfNum = whole * 2 + 1;
      const quarters = halfNum * 2;
      const label = whole === 0 ? '1/2' : `${whole} 1/2`;
      return {
        headline: `Quarter-Inch Ruler: ${label} Inches`,
        stimulus: `A ribbon measures ${label} inches. How many quarter-inch segments is that?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${label} in (halves)`, num: halfNum, den: 2, tone: 'amber' },
            { label: '?/4 in (quarters)', num: quarters, den: 4, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'How many quarter inches fit inside 1/2 inch?',
          `How many quarter inches are in ${whole > 0 ? `${whole} whole inch${whole === 1 ? '' : 'es'} plus ` : ''}1/2 inch?`,
        ],
        revealAnswer: `${quarters}/4 inches (${quarters} quarter-inch segments)`,
        revealStrategies: [
          `Each 1/2 inch equals 2/4 inch, so ${label} = ${quarters}/4 inches.`,
          `Multiply numerator and denominator by 2: ${halfNum}/2 = ${quarters}/4.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const startH = randInt(rng, 2, 10);
      const startM = pick(rng, [35, 40, 45, 50] as const);
      const endM = pick(rng, [10, 15, 20, 25] as const);
      const endH = (startH % 12) + 1;
      const wrongMin = 100 + endM - startM;
      const trueMin = 60 - startM + endM;
      return {
        headline: `100-Minute Hour Trap: ${formatClockTime(startH, startM)} to ${formatClockTime(endH, endM)}`,
        stimulus: `${student} subtracted times like base-10 numbers and got ${wrongMin} minutes. Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `From ${formatClockTime(startH, startM)} to ${formatClockTime(endH, endM)} is ${wrongMin} minutes.`,
          steps: [
            `Wrote ${endH}${endM < 10 ? `0${endM}` : endM} − ${startH}${startM}`,
            `Subtracted ${100 + endM} − ${startM} = ${wrongMin} minutes`,
          ],
        },
        talkQuestions: [
          'How many minutes are in 1 hour — 100 or 60?',
          `How many minutes from ${formatClockTime(startH, startM)} to ${formatClockTime(endH, 0)}, plus ${endM} more?`,
        ],
        revealAnswer: `${trueMin} minutes (1 hour is 60 minutes, not 100 minutes).`,
        revealStrategies: [
          `Count up to the hour: ${60 - startM} min + ${endM} min = ${trueMin} minutes.`,
          'Never regroup 1 hour as 100 minutes.',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const endTick = randInt(rng, 4, 8);
      const trueLen = endTick - 1;
      const obj = pick(rng, ['crayon', 'leaf', 'marker', 'pencil'] as const);
      return {
        headline: `Broken Ruler Check: 1 to ${endTick} Inches`,
        stimulus: `${student} lined up a ${obj} from the 1-inch mark to the ${endTick}-inch mark and wrote "${endTick} inches." Fix it!`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 8,
          stepLabel: `Ruler in inches (object spans from 1 to ${endTick})`,
          markers: [
            { pos: 0, label: '0' },
            { pos: 1, label: 'Start (1)', highlight: true },
            { pos: endTick, label: `End (${endTick})`, highlight: true },
          ],
        },
        talkQuestions: [
          'Did the object start at 0 or at 1?',
          `How many 1-inch spaces are between 1 and ${endTick}?`,
        ],
        revealAnswer: `${trueLen} inches (${endTick} − 1 = ${trueLen}).`,
        revealStrategies: [
          `Subtract the starting mark: ${endTick} − 1 = ${trueLen} inches.`,
          `Count the inch intervals from 1 to ${endTick}: ${trueLen} intervals.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const base = randInt(rng, 1, 6);
      const q1 = base * 4 + 1; // e.g. 5/4 -> 1 1/4
      const q2 = base * 4 + 2; // 1 2/4
      const q3 = base * 4 + 3; // 1 3/4
      const q4 = base * 4 + 4; // 2
      const fmtQ = (q: number) => {
        const w = Math.floor(q / 4);
        const r = q % 4;
        return r === 0 ? `${w} in` : `${w} ${r}/4 in`;
      };
      return {
        headline: `Quarter-Inch Length Table (${base}–${base + 1} in)`,
        stimulus: `Study this table of ${base}–${base + 1} inch ribbons measured to the nearest quarter inch. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Ribbon', 'Length', 'Difference From Shortest?'],
          rows: [
            ['A', fmtQ(q1), '0 in'],
            ['B', fmtQ(q2), '1/4 in'],
            ['C', fmtQ(q3), '2/4 in'],
            ['D', fmtQ(q4), '?'],
          ],
        },
        talkQuestions: [
          'How much longer is each ribbon than the one before it?',
          'What is the difference between the longest (D) and shortest (A) ribbon?',
        ],
        revealAnswer: `3/4 in (${fmtQ(q4)} − ${fmtQ(q1)} = 3/4 inch).`,
        revealStrategies: [
          `Count quarter inches from ${fmtQ(q1)} to ${fmtQ(q4)}: 3 quarter inches = 3/4 in.`,
          `Each step down the table increases by 1/4 inch, so 3 steps = 3/4 inch.`,
        ],
      };
    },
    (rng) => {
      const val = pick(rng, [250, 350, 450, 550, 650, 750] as const);
      const isLiquid = rng() < 0.5;
      const unit = isLiquid ? 'mL' : 'g';
      const big = isLiquid ? '1 liter (1,000 mL)' : '1 kilogram (1,000 g)';
      return {
        headline: `Make 1,000 ${unit}: ${val} + ?`,
        stimulus: `A container holds ${val} ${unit}. How much more is needed to reach ${big}?`,
        visual: {
          kind: 'equation-card',
          expression: `${val} ${unit} + ? = 1,000 ${unit}`,
          note: `1 ${isLiquid ? 'L' : 'kg'} = 1,000 ${unit}`,
        },
        talkQuestions: [
          `How can you jump from ${val} to the next hundred, then to 1,000?`,
          `Why does knowing 100 − ${val / 10} help here?`,
        ],
        revealAnswer: `${1000 - val} ${unit} more`,
        revealStrategies: [
          `Count up: ${val} + 50 = ${val + 50}, then ${val + 50} + ${950 - val} = 1,000 → ${1000 - val} ${unit}.`,
          `Subtract from 1,000: 1,000 − ${val} = ${1000 - val} ${unit}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const m1 = pick(rng, [15, 20, 25] as const);
      const m3 = pick(rng, [35, 40, 45] as const);
      const m2 = pick(rng, [75, 80, 90] as const);
      return {
        headline: `Four Time Durations (${m1}m, 1h, ${m3}m, ${m2}m)`,
        stimulus: `Compare these four time durations (1 hour, ${m1} min, ${m3} min, and ${m2} min). Which duration doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: '1 hour',
            sublabel: 'Clock unit',
            whyUnique: 'Only duration written in hours instead of minutes.',
          },
          {
            label: 'B',
            display: `${m1} minutes`,
            sublabel: 'Minutes',
            whyUnique: 'Only duration less than 30 minutes (half an hour).',
          },
          {
            label: 'C',
            display: `${m3} minutes`,
            sublabel: 'Minutes',
            whyUnique: 'Only duration strictly between 30 and 60 minutes.',
          },
          {
            label: 'D',
            display: `${m2} minutes`,
            sublabel: 'Minutes',
            whyUnique: 'Only duration greater than 1 hour (60 minutes).',
          },
        ],
        talkQuestions: [
          'Which card equals 60 minutes? Which are shorter or longer?',
          'How would you write card D in hours and minutes?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only duration expressed in hours.',
          `B (${m1} min): Only duration under half an hour.`,
          `C (${m3} min): Only duration between 30 and 60 minutes.`,
          `D (${m2} min): Only duration longer than 1 hour.`,
        ],
      };
    },
    (rng) => {
      const v1 = pick(rng, [250, 500, 750] as const);
      const v2 = pick(rng, [200, 400, 600] as const);
      const v3 = pick(rng, [4, 6, 8] as const);
      const v4 = pick(rng, [15, 25, 35] as const);
      return {
        headline: `Four Measurement Attributes (${v1} mL, ${v2} g, ${v3} in, ${v4} min)`,
        stimulus: `Compare ${v1} mL, ${v2} g, ${v3} in, and ${v4} min. Which measurement doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${v1} milliliters`,
            sublabel: 'mL',
            whyUnique: 'Only measurement of liquid volume.',
          },
          {
            label: 'B',
            display: `${v2} grams`,
            sublabel: 'g',
            whyUnique: 'Only measurement of mass/weight.',
          },
          {
            label: 'C',
            display: `${v3} inches`,
            sublabel: 'in',
            whyUnique: 'Only measurement of length.',
          },
          {
            label: 'D',
            display: `${v4} minutes`,
            sublabel: 'min',
            whyUnique: 'Only measurement of time.',
          },
        ],
        talkQuestions: [
          'What tool would you use to measure each card?',
          'Which units belong to the metric system?',
        ],
        revealAnswer: 'Any of A, B, C, or D measures a unique attribute!',
        revealStrategies: [
          'A: Liquid volume (graduated beaker).',
          'B: Mass/weight (pan balance or scale).',
          'C: Length (ruler).',
          'D: Time (clock or stopwatch).',
        ],
      };
    },
  ],
};

const G3_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const w = randInt(rng, 4, 9);
      const l = randInt(rng, w + 2, 14);
      const perim = 2 * (w + l);
      return {
        headline: `Rectangle Perimeter: ${w} × ${l}`,
        stimulus: `Find the perimeter of a ${w} ft by ${l} ft rectangular garden.`,
        visual: {
          kind: 'equation-card',
          expression: `${w} + ${l} + ${w} + ${l} = ?`,
          note: 'Try adding two sides first, then doubling!',
        },
        talkQuestions: [
          `What is ${w} + ${l}? How does doubling that give the perimeter?`,
          `Could you instead do (2 × ${w}) + (2 × ${l})?`,
        ],
        revealAnswer: `${perim} feet`,
        revealStrategies: [
          `Double the half-perimeter: 2 × (${w} + ${l}) = 2 × ${w + l} = ${perim} feet.`,
          `(2 × ${w}) + (2 × ${l}) = ${2 * w} + ${2 * l} = ${perim} feet.`,
        ],
      };
    },
    (rng) => {
      const s1 = randInt(rng, 4, 8);
      const s2 = randInt(rng, 5, 9);
      const s3 = randInt(rng, Math.abs(s1 - s2) + 2, s1 + s2 - 2);
      const perim = s1 + s2 + s3;
      return {
        headline: `Missing Triangle Side (Perimeter ${perim} in)`,
        stimulus: `A triangle has a total perimeter of ${perim} inches. Two sides measure ${s1} inches and ${s2} inches. Find the third side.`,
        visual: {
          kind: 'equation-card',
          expression: `${s1} + ${s2} + ? = ${perim}`,
          note: `Subtract ${s1} + ${s2} from ${perim}`,
        },
        talkQuestions: [
          `What is the sum of the two known sides (${s1} + ${s2})?`,
          `How far is ${s1 + s2} from ${perim}?`,
        ],
        revealAnswer: `${s3} inches`,
        revealStrategies: [
          `Add known sides: ${s1} + ${s2} = ${s1 + s2}. Then ${perim} − ${s1 + s2} = ${s3} inches.`,
          `Check total perimeter: ${s1} + ${s2} + ${s3} = ${perim} inches.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 4, 8);
      const l = randInt(rng, w + 2, 13);
      const half = w + l;
      const full = 2 * half;
      return {
        headline: `Half-Perimeter Trap: ${w} × ${l} Garden`,
        stimulus: `${student} found the perimeter of a ${w} ft by ${l} ft rectangular garden and wrote "${half} feet." What went wrong?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Perimeter is ${half} feet.`,
          steps: [`Width = ${w} ft, Length = ${l} ft`, `${w} + ${l} = ${half}`],
        },
        talkQuestions: [
          'How many sides does a rectangle have?',
          `Which two sides did ${student} leave out?`,
        ],
        revealAnswer: `${full} feet (a rectangle has 4 sides, not 2).`,
        revealStrategies: [
          `Add all 4 sides: ${w} + ${l} + ${w} + ${l} = ${full} feet.`,
          `Or double the half-perimeter: 2 × ${half} = ${full} feet.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const s = randInt(rng, 4, 9);
      return {
        headline: `Rhombus vs. Square (${s} cm Sides)`,
        stimulus: `${student} drew a tilted quadrilateral with four ${s} cm sides and wrote: "Every rhombus is a square." Spot the geometry error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: 'Every rhombus is automatically a square.',
          steps: [`All 4 sides equal ${s} cm`, 'Angles are 60° and 120°', 'Therefore it is a square?'],
        },
        talkQuestions: [
          'What angle property is required for a shape to be a square?',
          'Is every square a rhombus, or is every rhombus a square?',
        ],
        revealAnswer: `Not always — a rhombus only becomes a square if all 4 angles are right angles (90°).`,
        revealStrategies: [
          'A square needs BOTH 4 equal sides AND 4 right angles.',
          'Every square is a rhombus, but a slanted rhombus is not a square.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const sets = [
        { area: 12, rects: [['1 × 12', 26], ['2 × 6', 16], ['3 × 4', 14]] },
        { area: 16, rects: [['1 × 16', 34], ['2 × 8', 20], ['4 × 4', 16]] },
        { area: 18, rects: [['1 × 18', 38], ['2 × 9', 22], ['3 × 6', 18]] },
        { area: 20, rects: [['1 × 20', 42], ['2 × 10', 24], ['4 × 5', 18]] },
        { area: 24, rects: [['1 × 24', 50], ['2 × 12', 28], ['4 × 6', 20]] },
        { area: 30, rects: [['1 × 30', 62], ['2 × 15', 34], ['5 × 6', 22]] },
        { area: 36, rects: [['1 × 36', 74], ['3 × 12', 30], ['4 × 9', 26]] },
      ] as const;
      const s = pick(rng, sets);
      const last = s.rects[s.rects.length - 1];
      return {
        headline: `Same Area (${s.area}), Different Perimeters`,
        stimulus: `All three rectangles in this table have an area of ${s.area} sq units. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Rectangle', 'Area', 'Perimeter'],
          rows: [
            [s.rects[0][0], `${s.area} sq units`, `${s.rects[0][1]} units`],
            [s.rects[1][0], `${s.area} sq units`, `${s.rects[1][1]} units`],
            [last[0], `${s.area} sq units`, '?'],
          ],
        },
        talkQuestions: [
          'As the rectangle gets more square-like, does the perimeter grow or shrink?',
          'What is the missing perimeter in the bottom row?',
        ],
        revealAnswer: `${last[1]} units; skinny rectangles have larger perimeters for the same area.`,
        revealStrategies: [
          `Add all 4 sides of ${last[0]} to get ${last[1]} units.`,
          'Compact shapes pack the same area inside a shorter boundary.',
        ],
      };
    },
    (rng) => {
      const polys = [
        { name: 'Triangle', sides: 3 },
        { name: 'Square', sides: 4 },
        { name: 'Pentagon', sides: 5 },
        { name: 'Hexagon', sides: 6 },
        { name: 'Octagon', sides: 8 },
      ] as const;
      const p = pick(rng, polys);
      const len = randInt(rng, 4, 9);
      const perim = p.sides * len;
      return {
        headline: `Regular ${p.name} Perimeter (${len} cm Sides)`,
        stimulus: `A regular ${p.name.toLowerCase()} has ${p.sides} equal sides of length ${len} cm. How can you find its perimeter quickly?`,
        visual: {
          kind: 'equation-card',
          expression: `${p.sides} × ${len} cm = ?`,
          note: `All ${p.sides} sides have equal length`,
        },
        talkQuestions: [
          'Why can we use multiplication for a regular polygon’s perimeter?',
          `What if the side length doubled to ${len * 2} cm?`,
        ],
        revealAnswer: `${perim} cm (${p.sides} × ${len})`,
        revealStrategies: [
          `Multiply number of sides by side length: ${p.sides} × ${len} = ${perim} cm.`,
          `Repeated addition of ${p.sides} equal ${len} cm sides gives ${perim} cm.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const s = randInt(rng, 4, 8);
      const rW = randInt(rng, 3, 6);
      const rL = randInt(rng, rW + 2, 11);
      return {
        headline: `Four Quadrilaterals (Square ${s}×${s} & Rectangle ${rW}×${rL})`,
        stimulus: `Compare the ${s}×${s} square, ${rW}×${rL} rectangle, ${s + 1} cm rhombus, and trapezoid. Which quadrilateral doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `Square (${s} × ${s})`,
            sublabel: '4 right angles',
            whyUnique: 'Only shape with BOTH 4 equal sides AND 4 right angles.',
          },
          {
            label: 'B',
            display: `Rectangle (${rW} × ${rL})`,
            sublabel: '4 right angles',
            whyUnique: 'Only shape with 4 right angles and unequal adjacent sides.',
          },
          {
            label: 'C',
            display: `Rhombus (${s + 1} cm sides)`,
            sublabel: '60° / 120° angles',
            whyUnique: 'Only shape with 4 equal sides and no right angles.',
          },
          {
            label: 'D',
            display: 'Trapezoid',
            sublabel: '1 parallel pair',
            whyUnique: 'Only quadrilateral with only 1 pair of parallel sides.',
          },
        ],
        talkQuestions: [
          'Which shapes are parallelograms (2 pairs of parallel sides)?',
          'Which shapes have 4 equal sides?',
        ],
        revealAnswer: 'Every quadrilateral A, B, C, or D has a clear geometric reason!',
        revealStrategies: [
          'A: Only shape with both 4 equal sides and 4 right angles.',
          'B: Only rectangle with unequal side lengths.',
          'C: Only rhombus without right angles.',
          'D: Only shape with just 1 pair of parallel sides.',
        ],
      };
    },
    (rng) => {
      const p = pick(rng, [24, 36, 48] as const);
      const triS = p / 3;
      const sqS = p / 4;
      const hexS = p / 6;
      return {
        headline: `Four Polygons With Perimeter ${p} cm`,
        stimulus: `All four polygons below have a perimeter of ${p} cm. Which one doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `Triangle (${triS}-${triS}-${triS})`,
            sublabel: '3 equal sides',
            whyUnique: 'Only 3-sided polygon.',
          },
          {
            label: 'B',
            display: `Square (${sqS} × ${sqS})`,
            sublabel: '4 equal sides',
            whyUnique: 'Only 4-sided shape with all sides equal.',
          },
          {
            label: 'C',
            display: `Rectangle (${sqS - 2} × ${sqS + 2})`,
            sublabel: '4 right angles',
            whyUnique: 'Only 4-sided shape with unequal adjacent sides.',
          },
          {
            label: 'D',
            display: `Hexagon (${hexS} cm × 6)`,
            sublabel: '6 equal sides',
            whyUnique: 'Only 6-sided polygon.',
          },
        ],
        talkQuestions: [
          'Which shapes are regular polygons (all sides and angles equal)?',
          'Check that every perimeter really adds up to the same total!',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only triangle (3 sides).',
          'B: Only square (4 equal sides and 4 right angles).',
          'C: Only non-regular polygon (unequal adjacent sides).',
          'D: Only hexagon (6 sides).',
        ],
      };
    },
  ],
};

// ============================================================================
// GRADE 4 TEMPLATES
// ============================================================================

function computeFactorPairs(n: number): string[] {
  const pairs: string[] = [];
  for (let i = 1; i * i <= n; i += 1) {
    if (n % i === 0) pairs.push(`${i} × ${n / i}`);
  }
  return pairs;
}

const G4_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const n = pick(rng, [18, 20, 24, 28, 30, 32, 36, 40, 42, 48] as const);
      const pairs = computeFactorPairs(n);
      const totalFactors = pairs.reduce((sum, p) => {
        const [a, b] = p.split(' × ');
        return sum + (a === b ? 1 : 2);
      }, 0);
      return {
        headline: `All Factor Pairs of ${n}`,
        stimulus: `Name every whole-number factor pair that multiplies to ${n}.`,
        visual: {
          kind: 'equation-card',
          expression: `? × ? = ${n}`,
          note: `Test factors in order: 1, 2, 3, 4...`,
        },
        talkQuestions: [
          `How do you know when you have found ALL factor pairs of ${n} without missing any?`,
          `Is ${n} prime or composite? How do you know?`,
        ],
        revealAnswer: `${pairs.join(', ')} (${totalFactors} factors total)`,
        revealStrategies: [
          `Check each whole number from 1 upward: ${pairs.join(', ')}.`,
          `Because ${n} has more than 2 factors, it is composite.`,
        ],
      };
    },
    (rng) => {
      const specs = [
        { a: 2, b: 3, step: 3, max: 12, lcm: 6 },
        { a: 3, b: 4, step: 4, max: 24, lcm: 12 },
        { a: 2, b: 5, step: 5, max: 20, lcm: 10 },
        { a: 3, b: 5, step: 5, max: 30, lcm: 15 },
        { a: 4, b: 6, step: 6, max: 24, lcm: 12 },
      ] as const;
      const s = pick(rng, specs);
      const markers: Array<{ pos: number; label: string }> = [];
      for (let x = 0; x <= s.max; x += s.step) {
        markers.push({ pos: x, label: String(x) });
      }
      return {
        headline: `Common Multiples of ${s.a} and ${s.b} (0–${s.max})`,
        stimulus: `The number line marks multiples of ${s.b}. Which nonzero numbers on this line are ALSO multiples of ${s.a}?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: s.max,
          stepLabel: `Multiples of ${s.b} from 0 to ${s.max}`,
          markers,
        },
        talkQuestions: [
          `Which marked multiples of ${s.b} can also be divided evenly by ${s.a}?`,
          'What pattern do you notice between the first common multiple and the second?',
        ],
        revealAnswer: `${s.lcm} and ${s.lcm * 2}`,
        revealStrategies: [
          `Test each multiple of ${s.b} for divisibility by ${s.a}: ${s.lcm} and ${s.lcm * 2}.`,
          `Every common multiple is a multiple of the least common multiple (${s.lcm}).`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const oddComposites = [
        { n: 9, f1: 3, f2: 3 },
        { n: 15, f1: 3, f2: 5 },
        { n: 21, f1: 3, f2: 7 },
        { n: 25, f1: 5, f2: 5 },
        { n: 27, f1: 3, f2: 9 },
        { n: 33, f1: 3, f2: 11 },
        { n: 35, f1: 5, f2: 7 },
        { n: 39, f1: 3, f2: 13 },
        { n: 45, f1: 5, f2: 9 },
        { n: 49, f1: 7, f2: 7 },
      ] as const;
      const c = pick(rng, oddComposites);
      return {
        headline: `Odd-Is-Prime Trap: Is ${c.n} Prime?`,
        stimulus: `${student} claimed "${c.n} is prime because ${c.n} is odd." Explain why ${student} is mistaken.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${c.n} is prime.`,
          steps: [`${c.n} is not divisible by 2`, `So ${c.n} must be prime!`],
        },
        talkQuestions: [
          'Does being odd automatically make a number prime?',
          `What rectangle dimensions other than 1 × ${c.n} have area ${c.n}?`,
        ],
        revealAnswer: `${c.n} is composite because ${c.f1} × ${c.f2} = ${c.n} (it has more than 2 factors).`,
        revealStrategies: [
          `${c.n} = ${c.f1} × ${c.f2}, so it has factors besides 1 and ${c.n}.`,
          'Prime means exactly 2 factors — odd numbers can still be composite!',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const n = pick(rng, [6, 8, 9, 12, 15] as const);
      const k = randInt(rng, 2, 4);
      const m = n * k;
      return {
        headline: `Factor vs. Multiple: ${n} and ${m}`,
        stimulus: `${student} wrote: "${m} is a factor of ${n}." Spot and fix the vocabulary mix-up.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${m} is a factor of ${n}.`,
          steps: [`${n} × ${k} = ${m}`, `So ${m} is a factor of ${n}?`],
        },
        talkQuestions: [
          `Can a factor of ${n} be larger than ${n}?`,
          `Which number is the factor, and which number is the multiple?`,
        ],
        revealAnswer: `${m} is a MULTIPLE of ${n}; ${n} is a FACTOR of ${m}.`,
        revealStrategies: [
          `Factors divide evenly into a number (${n} divides ${m}); multiples are skip-counted products (${m} = ${n} × ${k}).`,
          `Check: factors of ${n} are ≤ ${n}, whereas ${m} > ${n}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const p = pick(rng, [7, 11, 13, 17, 19] as const);
      const c = pick(rng, [12, 16, 18, 20, 24] as const);
      const cPairs = computeFactorPairs(c);
      return {
        headline: `Factor Rectangles: ${p} vs. ${c}`,
        stimulus: `Compare the number of whole-number rectangles for ${p}, ${c}, and 1. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Number', 'Rectangles (Factor Pairs)', 'Classification'],
          rows: [
            ['1', '1 × 1 (1 rectangle)', 'Neither'],
            [String(p), `1 × ${p} (1 rectangle)`, 'Prime'],
            [String(c), `${cPairs.join(', ')} (${cPairs.length} rectangles)`, '?'],
          ],
        },
        talkQuestions: [
          `Why does ${p} only make 1 rectangle, while ${c} makes ${cPairs.length}?`,
          'Why is 1 classified as neither prime nor composite?',
        ],
        revealAnswer: `${c} is composite (${cPairs.length} factor rectangles); prime numbers have exactly 2 distinct factors.`,
        revealStrategies: [
          `Count distinct factors: 1 has 1 factor, ${p} has 2 factors, and ${c} has more than 2 factors (composite).`,
          `${c} can form ${cPairs.length} different rectangles: ${cPairs.join(', ')}.`,
        ],
      };
    },
    (rng) => {
      const clues = [
        { M: 24, d: 6, lo: 7, hi: 20, ans: 12 },
        { M: 36, d: 9, lo: 10, hi: 30, ans: 18 },
        { M: 30, d: 5, lo: 11, hi: 20, ans: 15 },
        { M: 28, d: 7, lo: 8, hi: 20, ans: 14 },
        { M: 32, d: 8, lo: 9, hi: 25, ans: 16 },
        { M: 40, d: 10, lo: 11, hi: 30, ans: 20 },
      ] as const;
      const cl = pick(rng, clues);
      return {
        headline: `Mystery Factor Clue (Factor of ${cl.M})`,
        stimulus: `I am a factor of ${cl.M}, a multiple of ${cl.d}, and strictly between ${cl.lo} and ${cl.hi}. What number am I?`,
        visual: {
          kind: 'equation-card',
          expression: `Factor of ${cl.M} · Multiple of ${cl.d}`,
          note: `Range: strictly between ${cl.lo} and ${cl.hi}`,
        },
        talkQuestions: [
          `Which multiples of ${cl.d} fall between ${cl.lo} and ${cl.hi}?`,
          `Which of those also divide evenly into ${cl.M}?`,
        ],
        revealAnswer: `Mystery number: ${cl.ans}`,
        revealStrategies: [
          `Multiples of ${cl.d} in (${cl.lo}, ${cl.hi}) narrow the candidates; only ${cl.ans} is also a factor of ${cl.M}.`,
          `Check: ${cl.M} ÷ ${cl.ans} = ${cl.M / cl.ans} and ${cl.ans} ÷ ${cl.d} = ${cl.ans / cl.d}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const sq = pick(rng, [9, 49] as const);
      const m5 = pick(rng, [10, 20, 30, 40] as const);
      const p2 = pick(rng, [11, 13, 17, 19, 23] as const);
      return {
        headline: `Four Numbers: 2, ${sq}, ${m5}, ${p2}`,
        stimulus: `Compare the four numbers 2, ${sq}, ${m5}, and ${p2}. Which number doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: '2', sublabel: 'Single digit', whyUnique: 'Only even prime number.' },
          { label: 'B', display: String(sq), sublabel: 'Odd square', whyUnique: 'Only odd composite number.' },
          { label: 'C', display: String(m5), sublabel: 'Multiple of 10', whyUnique: 'Only even composite number (multiple of 5 and 10).' },
          { label: 'D', display: String(p2), sublabel: '2-digit prime', whyUnique: 'Only two-digit prime number.' },
        ],
        talkQuestions: [
          'Which two numbers are prime? Which two are composite?',
          'Which two are even? Which two are odd?',
        ],
        revealAnswer: 'Every number A, B, C, or D has a unique factor-and-parity trait!',
        revealStrategies: [
          'A (2): Only even prime.',
          `B (${sq}): Only odd composite.`,
          `C (${m5}): Only even composite (and multiple of 5/10).`,
          `D (${p2}): Only two-digit prime.`,
        ],
      };
    },
    (rng) => {
      const p = pick(rng, [7, 11, 13, 17] as const);
      const sq = pick(rng, [9, 25, 49] as const);
      const cEven = pick(rng, [12, 18, 20] as const);
      const cOdd = pick(rng, [15, 21, 33] as const);
      const fmtList = (n: number) => {
        const fs: number[] = [];
        for (let i = 1; i <= n; i += 1) if (n % i === 0) fs.push(i);
        return fs.join(', ');
      };
      return {
        headline: `Four Factor Lists (${p}, ${sq}, ${cEven}, ${cOdd})`,
        stimulus: `Compare the factor lists for ${p}, ${sq}, ${cEven}, and ${cOdd}. Which factor list doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: fmtList(p), sublabel: `Factors of ${p}`, whyUnique: `Only list with exactly 2 factors (prime).` },
          { label: 'B', display: fmtList(sq), sublabel: `Factors of ${sq}`, whyUnique: 'Only list with 3 factors (odd count — square number).' },
          { label: 'C', display: fmtList(cEven), sublabel: `Factors of ${cEven}`, whyUnique: 'Only list for an even composite number (6 factors).' },
          { label: 'D', display: fmtList(cOdd), sublabel: `Factors of ${cOdd}`, whyUnique: 'Only list with 4 factors, all odd.' },
        ],
        talkQuestions: [
          'Count how many factors are in each list — why does B have an odd number of factors?',
          'Which list includes the factor 2?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out!',
        revealStrategies: [
          `A: Only prime (2 factors).`,
          `B: Only square number (3 factors).`,
          `C: Only even number (6 factors).`,
          `D: Only odd non-square composite (4 odd factors).`,
        ],
      };
    },
  ],
};

const G4_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const den = pick(rng, [6, 8, 10, 12] as const);
      let num = randInt(rng, 1, den - 1);
      if (num * 2 === den) num += 1;
      const rel = num * 2 < den ? 'less than' : 'greater than';
      return {
        headline: `Compare ${num}/${den} to Benchmark 1/2`,
        stimulus: `Is ${num}/${den} less than or greater than 1/2? Explain mentally.`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: `Benchmark 1/2 on 0–1`,
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.5, label: '1/2', highlight: true },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          `How many ${denWord(den)} make exactly 1/2?`,
          `Compare ${num} to ${den / 2} — which side of 1/2 does ${num}/${den} land on?`,
        ],
        revealAnswer: `${num}/${den} is ${rel} 1/2`,
        revealStrategies: [
          `Half of ${den} is ${den / 2}, so 1/2 = ${den / 2}/${den}. Since ${num} ${num * 2 < den ? '<' : '>'} ${den / 2}, ${num}/${den} is ${rel} 1/2.`,
          `Compare 2 × ${num} = ${2 * num} against ${den}: ${2 * num} ${2 * num < den ? '<' : '>'} ${den}.`,
        ],
      };
    },
    (rng) => {
      const bases = [
        { n: 1, d: 2 },
        { n: 1, d: 3 },
        { n: 2, d: 3 },
        { n: 1, d: 4 },
        { n: 3, d: 4 },
        { n: 2, d: 5 },
        { n: 3, d: 5 },
      ] as const;
      const b = pick(rng, bases);
      const scale = pick(rng, [2, 3, 4].filter((s) => b.d * s <= 24));
      const targetDen = b.d * scale;
      const targetNum = b.n * scale;
      return {
        headline: `Equivalent Numerator: ${b.n}/${b.d} = ?/${targetDen}`,
        stimulus: `Find the missing numerator that makes ${b.n}/${b.d} equivalent to ?/${targetDen}.`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${b.n}/${b.d}`, num: b.n, den: b.d, tone: 'indigo' },
            { label: `?/${targetDen}`, num: targetNum, den: targetDen, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          `By what factor did the denominator grow from ${b.d} to ${targetDen}?`,
          'How must the numerator change to keep the shaded length identical?',
        ],
        revealAnswer: `${targetNum}/${targetDen}`,
        revealStrategies: [
          `Multiply numerator and denominator by ${scale}: (${b.n} × ${scale})/(${b.d} × ${scale}) = ${targetNum}/${targetDen}.`,
          `Each 1/${b.d} unit splits into ${scale} smaller parts of size 1/${targetDen}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const bases = [
        { n: 1, d: 2 },
        { n: 1, d: 3 },
        { n: 2, d: 3 },
        { n: 3, d: 4 },
        { n: 2, d: 5 },
      ] as const;
      const b = pick(rng, bases);
      const k = randInt(rng, 2, 4);
      return {
        headline: `Add-vs.-Multiply Equivalence: ${b.n}/${b.d}`,
        stimulus: `${student} tried to find a fraction equivalent to ${b.n}/${b.d} by adding ${k} to top and bottom. Spot the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${b.n}/${b.d} = ${b.n + k}/${b.d + k}`,
          steps: [`Added ${k} to numerator: ${b.n} + ${k} = ${b.n + k}`, `Added ${k} to denominator: ${b.d} + ${k} = ${b.d + k}`],
        },
        talkQuestions: [
          `Compare ${b.n}/${b.d} and ${b.n + k}/${b.d + k} against 1/2 — are they really equal?`,
          'Which operation creates equivalent fractions?',
        ],
        revealAnswer: `You must MULTIPLY both top and bottom by the same number, not add ${k} (true equivalent: ${b.n * k}/${b.d * k}).`,
        revealStrategies: [
          `Adding ${k} changes the value; multiplying both parts by ${k} gives ${b.n * k}/${b.d * k}.`,
          `Equivalent fractions preserve the ratio between numerator and denominator via × or ÷.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const pairs = [
        { n1: 3, d1: 4, n2: 5, d2: 6 },
        { n1: 2, d1: 3, n2: 4, d2: 5 },
        { n1: 4, d1: 5, n2: 7, d2: 8 },
        { n1: 5, d1: 6, n2: 9, d2: 10 },
      ] as const;
      const p = pick(rng, pairs);
      return {
        headline: `Distance-From-1 Trap: ${p.n1}/${p.d1} vs. ${p.n2}/${p.d2}`,
        stimulus: `${student} said ${p.n1}/${p.d1} and ${p.n2}/${p.d2} are equal because both are 1 piece away from 1 whole. Fix this!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${p.n1}/${p.d1} = ${p.n2}/${p.d2}`,
          steps: [
            `${p.n1}/${p.d1} is 1/${p.d1} away from 1`,
            `${p.n2}/${p.d2} is 1/${p.d2} away from 1`,
            'Both are 1 piece short, so they are equal?',
          ],
        },
        talkQuestions: [
          `Are the missing pieces 1/${p.d1} and 1/${p.d2} the same size?`,
          `Which fraction is closer to 1 whole?`,
        ],
        revealAnswer: `${p.n2}/${p.d2} is greater because 1/${p.d2} is a smaller missing piece from 1 than 1/${p.d1}.`,
        revealStrategies: [
          `Since 1/${p.d2} < 1/${p.d1}, ${p.n2}/${p.d2} is closer to 1 whole and therefore greater.`,
          `Think of a pie missing 1/${p.d2} vs. missing a larger 1/${p.d1} slice.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const bases = [
        { n: 1, d: 3 },
        { n: 2, d: 3 },
        { n: 1, d: 4 },
        { n: 3, d: 4 },
        { n: 2, d: 5 },
      ] as const;
      const b = pick(rng, bases);
      return {
        headline: `Equivalence Chain for ${b.n}/${b.d}`,
        stimulus: `Study this equivalence chain for ${b.n}/${b.d}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Multiplier', 'Fraction', 'Same Value?'],
          rows: [
            ['× 1', `${b.n}/${b.d}`, 'Yes'],
            ['× 2', `${b.n * 2}/${b.d * 2}`, 'Yes'],
            ['× 3', `${b.n * 3}/${b.d * 3}`, 'Yes'],
            ['× 4', '?', 'Yes'],
          ],
        },
        talkQuestions: [
          'What pattern do the numerators follow? What pattern do the denominators follow?',
          'What fraction belongs in the × 4 row?',
        ],
        revealAnswer: `${b.n * 4}/${b.d * 4}; every equivalent fraction multiplies numerator and denominator by the same factor.`,
        revealStrategies: [
          `Multiply top and bottom by 4: ${b.n * 4}/${b.d * 4}.`,
          `Each row scales both parts equally: ×1, ×2, ×3, ×4.`,
        ],
      };
    },
    (rng) => {
      const lessPairs = [
        { n: 2, d: 5 },
        { n: 3, d: 8 },
        { n: 4, d: 10 },
        { n: 5, d: 12 },
      ] as const;
      const greaterPairs = [
        { n: 4, d: 6 },
        { n: 5, d: 8 },
        { n: 7, d: 10 },
        { n: 7, d: 12 },
      ] as const;
      const a = pick(rng, lessPairs);
      const b = pick(rng, greaterPairs);
      return {
        headline: `Bars Around 1/2: ${a.n}/${a.d} vs. ${b.n}/${b.d}`,
        stimulus: `Compare ${a.n}/${a.d} and ${b.n}/${b.d} against the 1/2 benchmark bar. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${a.n}/${a.d}`, num: a.n, den: a.d, tone: 'amber' },
            { label: '1/2 benchmark', num: 1, den: 2, tone: 'indigo' },
            { label: `${b.n}/${b.d}`, num: b.n, den: b.d, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'Which bar stops short of 1/2, and which extends past 1/2?',
          'How can 1/2 compare these two fractions without finding a common denominator?',
        ],
        revealAnswer: `${b.n}/${b.d} is greater because it is more than 1/2, while ${a.n}/${a.d} is less than 1/2.`,
        revealStrategies: [
          `Use 1/2 as a bridge: ${a.n}/${a.d} < 1/2 < ${b.n}/${b.d}.`,
          `Half of ${a.d} is ${a.d / 2} (${a.n} < ${a.d / 2}), while half of ${b.d} is ${b.d / 2} (${b.n} > ${b.d / 2}).`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d1 = pick(rng, [3, 4, 5, 6] as const);
      const d2 = pick(rng, [3, 4, 5, 6] as const);
      const h = pick(rng, [2, 3, 4, 5] as const);
      const d3 = pick(rng, [3, 4, 5, 6] as const);
      return {
        headline: `Four Benchmark Fractions (${h}/${2 * h} & Friends)`,
        stimulus: `Compare 0/${d1}, 1/${d2}, ${h}/${2 * h}, and ${d3 - 1}/${d3}. Which benchmark fraction doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `0/${d1}`, sublabel: 'Zero', whyUnique: 'Only fraction equal to 0.' },
          { label: 'B', display: `1/${d2}`, sublabel: 'Unit fraction', whyUnique: 'Only fraction strictly between 0 and 1/2.' },
          { label: 'C', display: `${h}/${2 * h}`, sublabel: 'Half', whyUnique: 'Only fraction equal to 1/2.' },
          { label: 'D', display: `${d3 - 1}/${d3}`, sublabel: 'Near 1', whyUnique: 'Only fraction strictly greater than 1/2.' },
        ],
        talkQuestions: [
          'Order the four fractions from least to greatest.',
          'Which fraction equals 1/2?',
        ],
        revealAnswer: 'Every fraction A, B, C, or D sits in a distinct benchmark region!',
        revealStrategies: [
          'A: Equal to 0.',
          'B: Between 0 and 1/2.',
          'C: Equal to 1/2.',
          'D: Greater than 1/2.',
        ],
      };
    },
    (rng) => {
      const families = [
        { bN: 2, bD: 3, oN: 5, oD: 8 },
        { bN: 3, bD: 4, oN: 4, oD: 6 },
        { bN: 3, bD: 5, oN: 5, oD: 8 },
        { bN: 2, bD: 5, oN: 3, oD: 7 },
      ] as const;
      const f = pick(rng, families);
      return {
        headline: `Fraction Cards Around ${f.bN}/${f.bD}`,
        stimulus: `Compare ${f.bN}/${f.bD}, ${f.bN * 2}/${f.bD * 2}, ${f.oN}/${f.oD}, and ${f.bN * 3}/${f.bD * 3}. Which fraction card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${f.bN}/${f.bD}`, sublabel: 'Simplest', whyUnique: 'Only card written in simplest form.' },
          { label: 'B', display: `${f.bN * 2}/${f.bD * 2}`, sublabel: 'Scaled ×2', whyUnique: `Only card with denominator ${f.bD * 2}.` },
          { label: 'C', display: `${f.oN}/${f.oD}`, sublabel: 'Check me!', whyUnique: `Only fraction NOT equivalent to ${f.bN}/${f.bD}.` },
          { label: 'D', display: `${f.bN * 3}/${f.bD * 3}`, sublabel: 'Scaled ×3', whyUnique: `Only card with denominator ${f.bD * 3}.` },
        ],
        talkQuestions: [
          `Which three cards are equivalent to ${f.bN}/${f.bD}?`,
          `How does comparing to ${f.bN}/${f.bD} spot card C?`,
        ],
        revealAnswer: 'Any of A, B, C, or D has a valid mathematical reason!',
        revealStrategies: [
          'A: Only simplest form.',
          `B: Only denominator ${f.bD * 2}.`,
          `C: Only non-equivalent fraction.`,
          `D: Only denominator ${f.bD * 3}.`,
        ],
      };
    },
  ],
};

const G4_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const den = pick(rng, [4, 5, 6, 8, 10, 12] as const);
      let num = randInt(rng, 1, den - 1);
      if (num * 2 === den) num = num > 1 ? num - 1 : 1;
      const comp = den - num;
      return {
        headline: `Make 1 Whole From ${num}/${den}`,
        stimulus: `What fraction added to ${num}/${den} makes 1 whole?`,
        visual: {
          kind: 'equation-card',
          expression: `${num}/${den} + ? = 1`,
          note: `1 whole = ${den}/${den}`,
        },
        talkQuestions: [
          `How many ${denWord(den)} make 1 whole?`,
          `How many more ${denWord(den)} are needed from ${num}/${den} to reach ${den}/${den}?`,
        ],
        revealAnswer: `${comp}/${den}`,
        revealStrategies: [
          `Subtract from ${den}/${den}: ${den}/${den} − ${num}/${den} = ${comp}/${den}.`,
          `Count up from ${num} to ${den}: ${num} + ${comp} = ${den}, so ${comp}/${den} completes 1 whole.`,
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 2, 6);
      const den = pick(rng, [3, 4, 5, 6, 8] as const);
      const num = randInt(rng, 1, den - 1);
      const prodNum = k * num;
      return {
        headline: `Multiply: ${k} × ${num}/${den}`,
        stimulus: `Solve ${k} × ${num}/${den} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${k} × ${num}/${den} = ?`,
          note: `${k} copies of ${formatUnitParts(num, den)}`,
        },
        talkQuestions: [
          'When you repeat a fraction, does the size of each piece (denominator) change?',
          `How many total ${denWord(den)} do ${k} copies of ${num}/${den} make?`,
        ],
        revealAnswer: `${prodNum}/${den}`,
        revealStrategies: [
          `Multiply whole × numerator and keep the denominator: (${k} × ${num})/${den} = ${prodNum}/${den}.`,
          `Add ${num}/${den} repeatedly ${k} times to get ${prodNum}/${den}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const den = pick(rng, [4, 5, 6, 8] as const);
      const a = randInt(rng, 1, den - 2);
      const b = randInt(rng, 1, den - a);
      const wrongDen = den * 2;
      return {
        headline: `Denominator Check: ${a}/${den} + ${b}/${den}`,
        stimulus: `${student} added ${a}/${den} + ${b}/${den} and got ${a + b}/${wrongDen}. Spot the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a}/${den} + ${b}/${den} = ${a + b}/${wrongDen}`,
          steps: [`Top: ${a} + ${b} = ${a + b}`, `Bottom: ${den} + ${den} = ${wrongDen}`],
        },
        talkQuestions: [
          `If you join ${formatUnitParts(a, den)} and ${formatUnitParts(b, den)}, does the piece size shrink to ${denWord(wrongDen)}?`,
          'Which part of the fraction stays the same when adding like denominators?',
        ],
        revealAnswer: `${a + b}/${den} (keep the denominator ${den}; never add denominators).`,
        revealStrategies: [
          `Like denominators count pieces of the same size: (${a} + ${b})/${den} = ${a + b}/${den}.`,
          `Adding denominators would shrink 1/${den} pieces into 1/${wrongDen} pieces, which changes the unit.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w1 = randInt(rng, 3, 6);
      const w2 = randInt(rng, 1, w1 - 1);
      const den = pick(rng, [4, 5, 6, 8] as const);
      const n1 = randInt(rng, 1, den - 2);
      const n2 = randInt(rng, n1 + 1, den - 1);
      const wrongFrac = n2 - n1;
      const trueW = w1 - 1 - w2;
      const trueN = den + n1 - n2;
      return {
        headline: `Mixed Subtraction: ${w1} ${n1}/${den} − ${w2} ${n2}/${den}`,
        stimulus: `${student} subtracted ${w1} ${n1}/${den} − ${w2} ${n2}/${den} and wrote ${w1 - w2} ${wrongFrac}/${den}. What went wrong?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${w1} ${n1}/${den} − ${w2} ${n2}/${den} = ${w1 - w2} ${wrongFrac}/${den}`,
          steps: [
            `Wholes: ${w1} − ${w2} = ${w1 - w2}`,
            `Fractions: ${n2}/${den} − ${n1}/${den} = ${wrongFrac}/${den}`,
          ],
        },
        talkQuestions: [
          `Can you subtract ${n2}/${den} from ${n1}/${den} without regrouping?`,
          `If you trade 1 whole from ${w1} for ${den}/${den}, how many ${denWord(den)} do you have before subtracting?`,
        ],
        revealAnswer: `${trueW} ${trueN}/${den} (${student} flipped the fractions instead of regrouping 1 whole).`,
        revealStrategies: [
          `Regroup ${w1} ${n1}/${den} as ${w1 - 1} ${den + n1}/${den}, then subtract ${w2} ${n2}/${den} = ${trueW} ${trueN}/${den}.`,
          `Or count up from ${w2} ${n2}/${den} to ${w1} ${n1}/${den}: add ${den - n2}/${den} to ${w2 + 1}, then ${trueW} + ${n1}/${den}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const den = pick(rng, [4, 5, 6, 8] as const);
      const num = pick(rng, [1, 2, 3].filter((n) => n < den));
      return {
        headline: `Repeated Copies of ${num}/${den}`,
        stimulus: `Examine this table of repeated copies of ${num}/${den}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Copies', 'Repeated Addition', 'Total'],
          rows: [
            ['1×', `${num}/${den}`, `${num}/${den}`],
            ['2×', `${num}/${den} + ${num}/${den}`, `${2 * num}/${den}`],
            ['3×', `3 × ${num}/${den}`, `${3 * num}/${den}`],
            ['4×', `4 × ${num}/${den}`, '?'],
          ],
        },
        talkQuestions: [
          'What happens to the numerator in each row, and what happens to the denominator?',
          'What total belongs in the 4× row?',
        ],
        revealAnswer: `${4 * num}/${den}; multiplying by a whole number scales only the numerator.`,
        revealStrategies: [
          `4 × ${num}/${den} = (4 × ${num})/${den} = ${4 * num}/${den}.`,
          `Add ${num}/${den} four times: ${num}/${den} + ${num}/${den} + ${num}/${den} + ${num}/${den} = ${4 * num}/${den}.`,
        ],
      };
    },
    (rng) => {
      const den = pick(rng, [4, 5, 6, 8] as const);
      const num = randInt(rng, den + 2, 2 * den - 1);
      const rem = num - den;
      return {
        headline: `Three Ways to Break Apart ${num}/${den}`,
        stimulus: `All three bars show ${num}/${den} split at different points. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${den}/${den} + ${rem}/${den}`, num, den, tone: 'amber', splitAt: den },
            { label: `${den - 1}/${den} + ${rem + 1}/${den}`, num, den, tone: 'indigo', splitAt: den - 1 },
            { label: `1/${den} + ${num - 1}/${den}`, num, den, tone: 'teal', splitAt: 1 },
          ],
        },
        talkQuestions: [
          `Why is the top split (${den}/${den} + ${rem}/${den}) especially useful for writing a mixed number?`,
          'Do all three bars have the exact same total shaded length?',
        ],
        revealAnswer: `All three equal ${num}/${den} (or 1 and ${rem}/${den}).`,
        revealStrategies: [
          `${den}/${den} = 1 whole, so ${num}/${den} = 1 ${rem}/${den}.`,
          `Every bar shades ${num} pieces of size 1/${den}, split at different breakpoints.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const den = pick(rng, [4, 6, 8] as const);
      const target = den + 2; // 6, 8, 10 (all even)
      const halfT = target / 2;
      return {
        headline: `Four Fraction Expressions Around ${target}/${den}`,
        stimulus: `Compare these four ${denWord(den)} expressions around ${target}/${den}. Which expression doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `1/${den} + ${target - 1}/${den}`,
            sublabel: 'Sum',
            whyUnique: `Only expression adding two fractions (equals ${target}/${den}).`,
          },
          {
            label: 'B',
            display: `${target} × 1/${den}`,
            sublabel: 'Unit × whole',
            whyUnique: `Only multiplication expression using unit fraction 1/${den}.`,
          },
          {
            label: 'C',
            display: `2 × ${halfT}/${den}`,
            sublabel: 'Non-unit × whole',
            whyUnique: `Only multiplication expression using non-unit fraction ${halfT}/${den}.`,
          },
          {
            label: 'D',
            display: `${target - 1}/${den} + 2/${den}`,
            sublabel: 'Check total!',
            whyUnique: `Only expression whose value is ${target + 1}/${den} instead of ${target}/${den}.`,
          },
        ],
        talkQuestions: [
          `Which three expressions equal ${target}/${den}?`,
          'How do B and C show two different ways to multiply to the same total?',
        ],
        revealAnswer: 'Every expression A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only addition expression.',
          `B: Only multiplication with unit fraction 1/${den}.`,
          `C: Only multiplication with non-unit fraction ${halfT}/${den}.`,
          `D: Only expression equal to ${target + 1}/${den}.`,
        ],
      };
    },
    (rng) => {
      const w = pick(rng, [1, 2] as const);
      const d = pick(rng, [3, 4, 5, 6] as const);
      const imp = w * d + 1;
      return {
        headline: `Four Forms Around ${w} 1/${d}`,
        stimulus: `Compare ${w} 1/${d}, ${imp}/${d}, ${w} + 1/${d}, and ${imp - 2}/${d}. Which fraction card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${w} 1/${d}`,
            sublabel: 'Mixed',
            whyUnique: 'Only value written as a mixed number.',
          },
          {
            label: 'B',
            display: `${imp}/${d}`,
            sublabel: 'Improper',
            whyUnique: `Only value written as a single improper fraction equal to ${w} 1/${d}.`,
          },
          {
            label: 'C',
            display: `${w} + 1/${d}`,
            sublabel: 'Expanded',
            whyUnique: 'Only card written as an addition expression.',
          },
          {
            label: 'D',
            display: `${imp - 2}/${d}`,
            sublabel: 'Check value!',
            whyUnique: `Only value less than ${pluralize(w, 'whole')} (not equal to ${w} 1/${d}).`,
          },
        ],
        talkQuestions: [
          `Which three cards equal ${w} 1/${d}?`,
          `How many ${denWord(d)} make ${pluralize(w, 'whole')}?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only mixed number.',
          'B: Only improper fraction.',
          'C: Only addition expression.',
          `D: Only value less than ${w}.`,
        ],
      };
    },
  ],
};

const G4_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const d = randInt(rng, 3, 9);
      const exp = pick(rng, [2, 3, 4] as const);
      const val = d * 10 ** exp;
      const ans = val * 10;
      return {
        headline: `10× Place-Value Shift: ${formatCommaInt(val)}`,
        stimulus: `What number is 10 times as large as ${formatCommaInt(val)}?`,
        visual: {
          kind: 'equation-card',
          expression: `${formatCommaInt(val)} × 10 = ?`,
          note: 'Each digit shifts 1 place LEFT!',
        },
        talkQuestions: [
          `What place is the digit ${d} in inside ${formatCommaInt(val)}?`,
          'Where does that digit move when you multiply by 10?',
        ],
        revealAnswer: formatCommaInt(ans),
        revealStrategies: [
          `Multiplying by 10 shifts every digit one place to the left: ${formatCommaInt(val)} × 10 = ${formatCommaInt(ans)}.`,
          `Think: 10 groups of ${d} × 10^${exp} equals ${d} × 10^${exp + 1} = ${formatCommaInt(ans)}.`,
        ],
      };
    },
    (rng) => {
      const t = randInt(rng, 2, 6);
      let h = randInt(rng, 11, 38);
      if (h % 10 === 0) h += 3;
      const total = t * 10 + h;
      return {
        headline: `Combine ${t}/10 + ${h}/100 on a Grid`,
        stimulus: `Add ${t}/10 + ${h}/100 using this 10×10 hundredths grid.`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: t * 10,
          secondaryHundredths: h,
          mode: 'combine',
          caption: `${t} tenths (amber) + ${h} hundredths (teal)`,
        },
        talkQuestions: [
          `How many hundredths are in ${t} tenths?`,
          `How do you write ${total} hundredths as a decimal?`,
        ],
        revealAnswer: `${formatHundredths(total)} (or ${total}/100)`,
        revealStrategies: [
          `Convert ${t}/10 = ${t * 10}/100, then add ${t * 10}/100 + ${h}/100 = ${total}/100 = ${formatHundredths(total)}.`,
          `Add tenths (${t} + ${Math.floor(h / 10)}) and hundredths (${h % 10}) to get ${formatHundredths(total)}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const t = randInt(rng, 4, 8);
      let h = randInt(rng, 12, t * 10 - 2);
      if (h % 10 === 0) h -= 1;
      return {
        headline: `Decimal Length Trap: 0.${t} vs. 0.${h}`,
        stimulus: `${student} compared 0.${t} and 0.${h} and said "0.${h} is bigger because ${h} > ${t}." Use the grids to fix it!`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: t * 10,
          secondaryHundredths: h,
          mode: 'compare',
          caption: `Left: 0.${t} (${t * 10} hundredths) · Right: 0.${h} (${h} hundredths)`,
        },
        talkQuestions: [
          `How many hundredths squares are shaded in 0.${t} compared to 0.${h}?`,
          'Why do more digits after the decimal point NOT automatically mean a larger number?',
        ],
        revealAnswer: `0.${t} is greater than 0.${h} because 0.${t} = 0.${t}0 (${t * 10} hundredths > ${h} hundredths).`,
        revealStrategies: [
          `Compare tenths first: ${t} ${t === 1 ? 'tenth' : 'tenths'} > ${Math.floor(h / 10)} ${Math.floor(h / 10) === 1 ? 'tenth' : 'tenths'}, or compare hundredths: ${t * 10} > ${h}.`,
          `On the 10×10 grids, 0.${t} fills ${t} full columns while 0.${h} fills fewer squares.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const hTh = randInt(rng, 2, 8);
      const h = randInt(rng, 2, 9);
      const o = randInt(rng, 1, 9);
      const fullNum = hTh * 100_000 + h * 100 + o;
      const wrongNum = hTh * 100 + h * 10 + o;
      return {
        headline: `Zero Placeholder Check: ${formatCommaInt(fullNum)}`,
        stimulus: `${student} wrote "${hTh} hundred thousands + ${h} hundreds + ${o} ones" as ${formatCommaInt(wrongNum)}. Spot the missing placeholders!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${hTh} hundred thousands + ${h} hundreds + ${o} ones = ${formatCommaInt(wrongNum)}`,
          steps: [`Digit ${hTh} for hundred-thousands`, `Digit ${h} for hundreds`, `Digit ${o} for ones`],
        },
        talkQuestions: [
          'Which place-value columns have zero value and still need a 0 placeholder?',
          'How many digits must a hundred-thousands number have?',
        ],
        revealAnswer: `${formatCommaInt(fullNum)}; missing zeros shift digits into the wrong place values.`,
        revealStrategies: [
          `Put 0 in ten-thousands, thousands, and tens: ${formatCommaInt(fullNum)}.`,
          `Write expanded form to check every place: ${hTh}00,000 + ${h}00 + ${o} = ${formatCommaInt(fullNum)}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const base = randInt(rng, 12, 88) * 1000 + randInt(rng, 120, 880);
      const r1k = roundIntAt(base, 1000);
      const r10k = roundIntAt(base, 10_000);
      return {
        headline: `Multi-Place Rounding of ${formatCommaInt(base)}`,
        stimulus: `Look at how ${formatCommaInt(base)} rounds to different places. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Original Number', 'Rounding Target', 'Rounded Value'],
          rows: [
            [formatCommaInt(base), 'Nearest 100', formatCommaInt(roundIntAt(base, 100))],
            [formatCommaInt(base), 'Nearest 1,000', formatCommaInt(r1k)],
            [formatCommaInt(base), 'Nearest 10,000', '?'],
          ],
        },
        talkQuestions: [
          'Which digit decides when rounding to the nearest 10,000?',
          'What number belongs in the bottom row?',
        ],
        revealAnswer: `${formatCommaInt(r10k)} (look at the thousands digit to round to the nearest 10,000).`,
        revealStrategies: [
          `Check the thousands digit of ${formatCommaInt(base)} to round to ${formatCommaInt(r10k)}.`,
          `Notice how rounding to larger place values keeps fewer nonzero digits.`,
        ],
      };
    },
    (rng) => {
      let h = randInt(rng, 14, 86);
      if (h % 10 === 0) h += 3;
      const t = Math.floor(h / 10);
      const onesH = h % 10;
      return {
        headline: `Tenths & Hundredths on a ${h}-Square Grid`,
        stimulus: `Study this 10×10 grid with ${h} shaded squares. What fractions and decimals do you notice?`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: h,
          mode: 'combine',
          caption: `${h} out of 100 squares shaded`,
        },
        talkQuestions: [
          `How many full columns (tenths) are shaded, plus how many extra hundredths?`,
          'How can you write this shaded amount both as a fraction and as a decimal?',
        ],
        revealAnswer: `${h}/100 = ${formatHundredths(h)} = ${t}/10 + ${onesH}/100.`,
        revealStrategies: [
          `Count ${t} full columns of 10 (${t}/10) plus ${onesH} single squares (${onesH}/100) = ${formatHundredths(h)}.`,
          `Each square is 1/100 (0.01), so ${h} squares = ${h}/100 = ${formatHundredths(h)}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const t = randInt(rng, 2, 8);
      return {
        headline: `Four Decimal & Fraction Forms (${t} Tenths Family)`,
        stimulus: `Compare 0.${t}, ${t * 10}/100, 0.${t}0, and 0.0${t}. Which value card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `0.${t}`, sublabel: 'Tenths decimal', whyUnique: 'Only decimal written to the tenths place.' },
          { label: 'B', display: `${t * 10}/100`, sublabel: 'Fraction', whyUnique: 'Only value written as a fraction over 100.' },
          { label: 'C', display: `0.${t}0`, sublabel: 'Hundredths decimal', whyUnique: 'Only equivalent decimal showing a trailing zero in hundredths.' },
          { label: 'D', display: `0.0${t}`, sublabel: 'Check value!', whyUnique: `Only value equal to ${t} hundredths instead of ${t * 10} hundredths.` },
        ],
        talkQuestions: [
          `Which three cards all equal ${t}/10?`,
          `Why is 0.0${t} ten times smaller than 0.${t}?`,
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only tenths decimal.',
          'B: Only fraction.',
          'C: Only equivalent hundredths decimal.',
          `D: Only value equal to ${t}/100.`,
        ],
      };
    },
    (rng) => {
      const lead = randInt(rng, 2, 7);
      const mid = randInt(rng, 2, 8);
      return {
        headline: `Four Large Whole Numbers (${lead}00,000s)`,
        stimulus: `Compare ${lead}4,500, ${lead}0${mid},500, ${lead}40,500, and ${lead}0${mid},501. Which whole number doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${lead}4,500`, sublabel: '5 digits', whyUnique: 'Only 5-digit number (no hundred-thousands digit).' },
          { label: 'B', display: `${lead}0${mid},500`, sublabel: '6 digits', whyUnique: 'Only 6-digit even number with 0 in the ten-thousands place.' },
          { label: 'C', display: `${lead}40,500`, sublabel: '6 digits', whyUnique: 'Only 6-digit number with 4 in the ten-thousands place.' },
          { label: 'D', display: `${lead}0${mid},501`, sublabel: '6 digits', whyUnique: 'Only odd number.' },
        ],
        talkQuestions: [
          'Which number has the smallest value?',
          'Which number is odd?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only 5-digit number.',
          'B: Only 6-digit even number with 0 ten-thousands.',
          'C: Only number with 4 ten-thousands.',
          'D: Only odd number.',
        ],
      };
    },
  ],
};

const G4_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const base = randInt(rng, 4, 12);
      const times = randInt(rng, 3, 9);
      const item = pick(rng, ['stickers', 'shells', 'cards', 'marbles'] as const);
      const total = base * times;
      return {
        headline: `Times as Many: ${times} × ${base}`,
        stimulus: `Elena has ${base} ${item}. Leo has ${times} times as many ${item}. How many ${item} does Leo have?`,
        visual: {
          kind: 'equation-card',
          expression: `${times} × ${base} = ?`,
          note: `${times} equal groups of ${base}`,
        },
        talkQuestions: [
          `What does "${times} times as many" mean mathematically?`,
          `How can you split ${times} or ${base} to multiply mentally?`,
        ],
        revealAnswer: `${total} ${item}`,
        revealStrategies: [
          `Multiply ${times} × ${base} = ${total} ${item}.`,
          `Add ${base} repeatedly ${times} times (or split ${base} into tens and ones) → ${total} ${item}.`,
        ],
      };
    },
    (rng) => {
      const convs = [
        { from: 'km', to: 'm', factor: 1000 },
        { from: 'kg', to: 'g', factor: 1000 },
        { from: 'L', to: 'mL', factor: 1000 },
        { from: 'm', to: 'cm', factor: 100 },
      ] as const;
      const c = pick(rng, convs);
      const major = randInt(rng, 2, 9);
      return {
        headline: `Convert ${major} ${c.from} to ${c.to}`,
        stimulus: `Convert ${major} ${c.from} into ${c.to} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${major} ${c.from} = ? ${c.to}`,
          note: `1 ${c.from} = ${formatCommaInt(c.factor)} ${c.to}`,
        },
        talkQuestions: [
          `When converting from a larger unit (${c.from}) to a smaller unit (${c.to}), does the number get larger or smaller?`,
          `How many ${c.to} are in 1 ${c.from}?`,
        ],
        revealAnswer: `${formatCommaInt(major * c.factor)} ${c.to}`,
        revealStrategies: [
          `Multiply ${major} × ${formatCommaInt(c.factor)} = ${formatCommaInt(major * c.factor)} ${c.to}.`,
          `Think: each 1 ${c.from} equals ${formatCommaInt(c.factor)} ${c.to}, so ${major} groups give ${formatCommaInt(major * c.factor)} ${c.to}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const base = randInt(rng, 4, 12);
      const times = randInt(rng, 3, 8);
      return {
        headline: `"Times as Many" vs. "More Than": ${times} × ${base}`,
        stimulus: `A red ribbon is ${base} cm long. A blue ribbon is ${times} times as long. ${student} wrote "${base + times} cm." Fix it!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Blue ribbon is ${base + times} cm.`,
          steps: [`Red = ${base} cm`, `Blue = ${base} + ${times} = ${base + times} cm`],
        },
        talkQuestions: [
          `Did the problem say "${times} cm longer" or "${times} times as long"?`,
          'How do we calculate multiplicative comparison?',
        ],
        revealAnswer: `${base * times} cm (${times} times as long means ${times} × ${base}, not ${base} + ${times}).`,
        revealStrategies: [
          `Multiply instead of adding: ${times} × ${base} = ${base * times} cm.`,
          `Think of ${times} copies of a ${base} cm bar placed end to end → ${base * times} cm.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const specs = [
        { from: 'ft', to: 'in', trueF: 12, wrongF: 10 },
        { from: 'lb', to: 'oz', trueF: 16, wrongF: 10 },
        { from: 'hr', to: 'min', trueF: 60, wrongF: 100 },
        { from: 'yd', to: 'ft', trueF: 3, wrongF: 12 },
      ] as const;
      const s = pick(rng, specs);
      const n = randInt(rng, 2, 6);
      return {
        headline: `Conversion Factor Check: ${n} ${s.from} to ${s.to}`,
        stimulus: `${student} converted ${n} ${s.from} to ${s.to} and got ${n * s.wrongF} ${s.to}. Find the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${n} ${s.from} = ${n * s.wrongF} ${s.to}`,
          steps: [`Used 1 ${s.from} = ${s.wrongF} ${s.to}`, `${n} × ${s.wrongF} = ${n * s.wrongF}`],
        },
        talkQuestions: [
          `How many ${s.to} are actually in 1 ${s.from}?`,
          `What is the correct total in ${s.to}?`,
        ],
        revealAnswer: `${n * s.trueF} ${s.to} (1 ${s.from} = ${s.trueF} ${s.to}, not ${s.wrongF}).`,
        revealStrategies: [
          `Multiply by the true factor ${s.trueF}: ${n} × ${s.trueF} = ${n * s.trueF} ${s.to}.`,
          `Add ${s.trueF} repeatedly ${n} times to verify ${n * s.trueF} ${s.to}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const specs = [
        { from: 'pounds (lb)', to: 'ounces (oz)', factor: 16 },
        { from: 'feet (ft)', to: 'inches (in)', factor: 12 },
        { from: 'hours (hr)', to: 'minutes (min)', factor: 60 },
        { from: 'yards (yd)', to: 'feet (ft)', factor: 3 },
      ] as const;
      const s = pick(rng, specs);
      const start = randInt(rng, 1, 3);
      return {
        headline: `${s.from} to ${s.to} Conversion Table`,
        stimulus: `Study this conversion table from ${s.from} to ${s.to}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: [s.from, s.to],
          rows: [
            ['1', String(s.factor)],
            [String(start + 1), String((start + 1) * s.factor)],
            [String(start + 2), String((start + 2) * s.factor)],
            [String(start + 3), '?'],
          ],
        },
        talkQuestions: [
          `What is the constant rule connecting ${s.from} to ${s.to}?`,
          `What number belongs in the ${start + 3} row?`,
        ],
        revealAnswer: `${(start + 3) * s.factor} (multiply ${s.from} by ${s.factor}).`,
        revealStrategies: [
          `Multiply ${start + 3} × ${s.factor} = ${(start + 3) * s.factor}.`,
          `Add ${s.factor} to the previous row (${(start + 2) * s.factor} + ${s.factor}) = ${(start + 3) * s.factor}.`,
        ],
      };
    },
    (rng) => {
      const times = randInt(rng, 3, 6);
      const baseVal = randInt(rng, 4, 12);
      const unit = pick(rng, ['cm', 'kg', 'mL', 'miles'] as const);
      return {
        headline: `Tape Diagram: ${times} Times as Many (${baseVal} ${unit})`,
        stimulus: `Look at this comparison bar model where 1 part represents ${baseVal} ${unit}. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `Base (${baseVal} ${unit})`, num: 1, den: times, tone: 'amber' },
            { label: `${times}× Base`, num: times, den: times, tone: 'indigo' },
          ],
        },
        talkQuestions: [
          `If 1 part is ${baseVal} ${unit}, what is the total value of the bottom bar?`,
          `How much MORE is the bottom bar than the top bar?`,
        ],
        revealAnswer: `${times * baseVal} ${unit} (${times} equal copies of ${baseVal}; difference is ${(times - 1) * baseVal} ${unit}).`,
        revealStrategies: [
          `Multiply ${times} × ${baseVal} = ${times * baseVal} ${unit}.`,
          `The bottom bar has ${times - 1} more equal parts than the top bar, which is ${(times - 1) * baseVal} ${unit} more.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const base = randInt(rng, 2, 6);
      return {
        headline: `Four Length Measurements (${base} m Family)`,
        stimulus: `Compare ${base} m, ${base * 100} cm, ${base * 1000} mm, and ${base * 10} cm. Which length card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${base} m`, sublabel: 'Meters', whyUnique: 'Only measurement written in meters.' },
          { label: 'B', display: `${base * 100} cm`, sublabel: 'Centimeters', whyUnique: `Only measurement equal to ${base} m written in centimeters.` },
          { label: 'C', display: `${base * 1000} mm`, sublabel: 'Millimeters', whyUnique: `Only measurement written in millimeters (equal to ${base} m).` },
          { label: 'D', display: `${base * 10} cm`, sublabel: 'Check value!', whyUnique: `Only measurement NOT equal to ${base} meters.` },
        ],
        talkQuestions: [
          `Which three cards represent the exact same length as ${base} meters?`,
          'Which unit is smallest?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only card in meters.',
          'B: Only card in centimeters equal to A.',
          'C: Only card in millimeters.',
          `D: Only card not equal to ${base} m (equals ${base * 10} cm = 0.${base} m).`,
        ],
      };
    },
    (rng) => {
      const b = randInt(rng, 3, 8);
      const t = randInt(rng, 3, 6);
      const prod = b * t;
      const sum = b + t;
      return {
        headline: `Four Comparison Statements (${t} and ${b})`,
        stimulus: `Compare these four comparison statements involving ${t} and ${b}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${t} times as many as ${b}`, sublabel: 'Multiplicative', whyUnique: `Only multiplicative "times as many" statement (equals ${prod}).` },
          { label: 'B', display: `${b} groups of ${t}`, sublabel: 'Equal groups', whyUnique: `Only equal-groups phrasing equal to ${prod}.` },
          { label: 'C', display: `${prod - b} more than ${b}`, sublabel: 'Additive', whyUnique: `Only additive comparison equal to ${prod}.` },
          { label: 'D', display: `${t} more than ${b}`, sublabel: 'Check total!', whyUnique: `Only statement equal to ${sum} instead of ${prod}.` },
        ],
        talkQuestions: [
          `Which three cards describe the number ${prod}?`,
          'Why is card D much smaller than card A?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only "times as many" phrasing.',
          'B: Only equal-groups phrasing.',
          `C: Only additive statement reaching ${prod}.`,
          `D: Only card equal to ${sum}.`,
        ],
      };
    },
  ],
};

const G4_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = pick(rng, [1204, 2103, 1302, 2041, 3102, 1024, 2301] as const);
      const d = randInt(rng, 2, 7);
      const prod = a * d;
      return {
        headline: `Break Apart ${formatCommaInt(a)} × ${d}`,
        stimulus: `Multiply ${formatCommaInt(a)} × ${d} mentally by place value.`,
        visual: {
          kind: 'equation-card',
          expression: `${formatCommaInt(a)} × ${d} = ?`,
          note: 'Split thousands, hundreds, tens, and ones!',
        },
        talkQuestions: [
          `How does the 0 in ${formatCommaInt(a)} make this mental problem faster?`,
          'What partial products do you add together?',
        ],
        revealAnswer: formatCommaInt(prod),
        revealStrategies: [
          `Multiply each nonzero place by ${d} and add the partial products to get ${formatCommaInt(prod)}.`,
          `Estimate first to verify magnitude: around ${Math.round(a / 1000) * 1000} × ${d} = ${formatCommaInt(Math.round(a / 1000) * 1000 * d)}.`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 3, 8);
      const q2 = randInt(rng, 2, 9);
      const q = 100 + q2;
      const dividend = d * q;
      return {
        headline: `Friendly Chunks: ${dividend} ÷ ${d}`,
        stimulus: `Divide ${dividend} ÷ ${d} mentally using friendly multiples of ${d}.`,
        visual: {
          kind: 'equation-card',
          expression: `${dividend} ÷ ${d} = ?`,
          note: `Split ${dividend} = ${d * 100} + ${d * q2}`,
        },
        talkQuestions: [
          `How many groups of ${d} are in ${d * 100}?`,
          `How many groups of ${d} are in the remaining ${d * q2}?`,
        ],
        revealAnswer: `Quotient: ${q}`,
        revealStrategies: [
          `${d * 100} ÷ ${d} = 100 and ${d * q2} ÷ ${d} = ${q2} → 100 + ${q2} = ${q}.`,
          `Check with multiplication: ${d} × ${q} = ${dividend}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a1 = randInt(rng, 2, 5);
      const a0 = randInt(rng, 2, 7);
      const b1 = randInt(rng, 1, 4);
      const b0 = randInt(rng, 2, 8);
      const a = a1 * 10 + a0;
      const b = b1 * 10 + b0;
      const wrong = a1 * 10 * (b1 * 10) + a0 * b0;
      const cross1 = a1 * 10 * b0;
      const cross2 = a0 * (b1 * 10);
      return {
        headline: `2×2 Area Model: ${a} × ${b}`,
        stimulus: `${student} multiplied ${a} × ${b} and got ${formatCommaInt(wrong)}. Which area-model boxes are missing?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} × ${b} = ${formatCommaInt(wrong)}`,
          steps: [
            `${a1 * 10} × ${b1 * 10} = ${a1 * 10 * b1 * 10}`,
            `${a0} × ${b0} = ${a0 * b0}`,
            `Added = ${formatCommaInt(wrong)}`,
          ],
        },
        talkQuestions: [
          'How many boxes should a 2-digit × 2-digit area model have?',
          `What two cross-products did ${student} skip?`,
        ],
        revealAnswer: `${formatCommaInt(a * b)} (${student} skipped ${cross1} and ${cross2}).`,
        revealStrategies: [
          `Add all 4 boxes: ${a1 * 10 * b1 * 10} + ${cross1} + ${cross2} + ${a0 * b0} = ${formatCommaInt(a * b)}.`,
          `Or compute by rows: (${a} × ${b1 * 10}) + (${a} × ${b0}) = ${formatCommaInt(a * b1 * 10)} + ${formatCommaInt(a * b0)} = ${formatCommaInt(a * b)}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d = randInt(rng, 3, 7);
      const h = randInt(rng, 1, 2);
      const o = randInt(rng, 2, 8);
      const q = h * 100 + o;
      const wrongQ = h * 10 + o;
      const dividend = d * q;
      return {
        headline: `Missing Zero Check: ${formatCommaInt(dividend)} ÷ ${d}`,
        stimulus: `${student} divided ${formatCommaInt(dividend)} ÷ ${d} and wrote "${wrongQ}." What place-value error happened?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${formatCommaInt(dividend)} ÷ ${d} = ${wrongQ}`,
          steps: [`${d * h * 100} ÷ ${d} = ${h * 100}?`, `Wrote ${h} then ${o} = ${wrongQ}`],
        },
        talkQuestions: [
          `Estimate first: is ${wrongQ} × ${d} close to ${formatCommaInt(dividend)}?`,
          'Why do we need a 0 in the tens place of the quotient?',
        ],
        revealAnswer: `${q}, not ${wrongQ} (0 must hold the tens place).`,
        revealStrategies: [
          `${h * 100} + ${o} = ${q}; check ${q} × ${d} = ${formatCommaInt(dividend)}.`,
          `Estimate: ${d} × 100 = ${d * 100} ≤ ${formatCommaInt(dividend)}, so the quotient must be a 3-digit number.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = pick(rng, [15, 25, 35, 45] as const);
      const b = pick(rng, [4, 8, 12, 16] as const);
      const prod = a * b;
      return {
        headline: `Halving & Doubling: ${a} × ${b}`,
        stimulus: `Examine these equivalent multiplication pairs starting from ${a} × ${b}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Factor 1', 'Factor 2', 'Product'],
          rows: [
            [String(a), String(b), String(prod)],
            [String(a * 2), String(b / 2), String(prod)],
            [String(a * 4), String(b / 4), '?'],
          ],
        },
        talkQuestions: [
          'What happens to the product when you double one factor and halve the other?',
          'Which row is easiest to multiply mentally?',
        ],
        revealAnswer: `Every row equals ${prod}; halving and doubling preserves the area/product.`,
        revealStrategies: [
          `2× one factor × (1/2)× the other factor leaves the product ${prod} unchanged.`,
          `Use the friendliest row (${a * 2} × ${b / 2}) to verify ${prod} mentally.`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 4, 9);
      const q = randInt(rng, 12, 29);
      const r = randInt(rng, 1, d - 1);
      const dividend = d * q + r;
      return {
        headline: `Check ${dividend} ÷ ${d} = ${q} R ${r}`,
        stimulus: `How can multiplication verify that ${dividend} ÷ ${d} = ${q} with remainder ${r}?`,
        visual: {
          kind: 'equation-card',
          expression: `(${q} × ${d}) + ${r} = ?`,
          note: `Also check: is remainder ${r} < divisor ${d}?`,
        },
        talkQuestions: [
          'Why must the remainder always be smaller than the divisor?',
          `What does ${q} × ${d} equal before adding ${r}?`,
        ],
        revealAnswer: `Yes, ${q} × ${d} + ${r} = ${dividend} and remainder ${r} < divisor ${d}.`,
        revealStrategies: [
          `${q} × ${d} = ${q * d}, and ${q * d} + ${r} = ${dividend}.`,
          `Since ${r} < ${d}, no more full groups of ${d} can be taken out.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = randInt(rng, 3, 6);
      const q = pick(rng, [24, 32, 36, 42] as const);
      return {
        headline: `Four Division Expressions Around Quotient ${q}`,
        stimulus: `Compare ${q * d} ÷ ${d}, ${q * (d + 1)} ÷ ${d + 1}, ${q * 2} ÷ 2, and ${q * d + 2} ÷ ${d}. Which division card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${q * d} ÷ ${d}`, sublabel: 'Exact', whyUnique: `Only expression dividing by ${d} with no remainder.` },
          { label: 'B', display: `${q * (d + 1)} ÷ ${d + 1}`, sublabel: 'Exact', whyUnique: `Only expression dividing by ${d + 1}.` },
          { label: 'C', display: `${q * 2} ÷ 2`, sublabel: 'Halving', whyUnique: 'Only expression dividing by 2.' },
          { label: 'D', display: `${q * d + 2} ÷ ${d}`, sublabel: 'Remainder!', whyUnique: 'Only division expression with a remainder (R 2).' },
        ],
        talkQuestions: [
          `Which three expressions equal exactly ${q}?`,
          'Which expression has a remainder?',
        ],
        revealAnswer: 'Every division card A, B, C, or D stands out clearly!',
        revealStrategies: [
          `A: Only exact division by ${d}.`,
          `B: Only division by ${d + 1}.`,
          'C: Only division by 2.',
          'D: Only division with a nonzero remainder.',
        ],
      };
    },
    (rng) => {
      const x = pick(rng, [15, 25, 35, 45] as const);
      const y = pick(rng, [12, 16, 24] as const);
      const prod = x * y;
      const off = (x + 1) * y;
      return {
        headline: `Four Two-Digit Products Around ${prod}`,
        stimulus: `Compare ${x} × ${y}, ${x * 2} × ${y / 2}, ${x} × (${y - 2} + 2), and ${x + 1} × ${y}. Which product expression doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${x} × ${y}`, sublabel: 'Standard', whyUnique: `Only expression multiplying odd ${x} by ${y}.` },
          { label: 'B', display: `${x * 2} × ${y / 2}`, sublabel: 'Doubled & halved', whyUnique: `Only expression using the doubled-and-halved pair ${x * 2} × ${y / 2}.` },
          { label: 'C', display: `${x} × (${y - 2} + 2)`, sublabel: 'Distributive', whyUnique: 'Only expression written in distributive form.' },
          { label: 'D', display: `${x + 1} × ${y}`, sublabel: 'Check product!', whyUnique: `Only expression equal to ${off} instead of ${prod}.` },
        ],
        talkQuestions: [
          `Which three expressions equal ${prod}?`,
          'Which strategy feels easiest to solve in your head?',
        ],
        revealAnswer: 'Any of A, B, C, or D has a valid math reason!',
        revealStrategies: [
          `A: Only product of odd ${x} and ${y}.`,
          'B: Only doubled-and-halved equivalent.',
          'C: Only distributive expression.',
          `D: Only expression equal to ${off}.`,
        ],
      };
    },
  ],
};

const G4_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const degA = pick(rng, [35, 40, 45, 50, 55, 65, 70, 75, 110, 120, 130, 140] as const);
      const missing = 180 - degA;
      return {
        headline: `Straight Angle Partner for ${degA}°`,
        stimulus: `Two adjacent angles form a straight 180° line. One angle measures ${degA}°. What is the missing angle?`,
        visual: {
          kind: 'angle-sketch',
          degA,
          degB: 180,
          labelA: `${degA}°`,
          labelB: '?° (Straight = 180°)',
        },
        talkQuestions: [
          'How many degrees are in a straight angle?',
          `How can you count up from ${degA}° to 180°?`,
        ],
        revealAnswer: `${missing}°`,
        revealStrategies: [
          `Subtract from 180°: 180° − ${degA}° = ${missing}°.`,
          `Count up from ${degA}° to 180°: add ${missing}° to form the straight line.`,
        ],
      };
    },
    (rng) => {
      const degA = pick(rng, [25, 30, 35, 40, 50, 55, 60, 65] as const);
      const missing = 90 - degA;
      return {
        headline: `Right-Angle Split: ${degA}° + ?° = 90°`,
        stimulus: `A right angle (90°) is split into two angles. One measures ${degA}°. Find the missing angle.`,
        visual: {
          kind: 'angle-sketch',
          degA,
          degB: 90,
          labelA: `${degA}°`,
          labelB: '90° total (?° missing)',
        },
        talkQuestions: [
          'How many degrees are in a right angle?',
          `What angle partners with ${degA}° to make 90°?`,
        ],
        revealAnswer: `${missing}°`,
        revealStrategies: [
          `Subtract from 90°: 90° − ${degA}° = ${missing}°.`,
          `Check additive angles: ${degA}° + ${missing}° = 90°.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const degA = pick(rng, [35, 40, 45, 50, 55, 60, 65, 115, 125, 130, 140, 145] as const);
      const wrong = 180 - degA;
      const kind = degA < 90 ? 'acute' : 'obtuse';
      return {
        headline: `Protractor Scale Check: ${degA}° vs. ${wrong}°`,
        stimulus: `${student} read a protractor for the green angle and wrote "${wrong}°." Use angle benchmark 90° to spot the mistake!`,
        visual: {
          kind: 'angle-sketch',
          degA,
          labelA: `${degA}° or ${wrong}°?`,
        },
        talkQuestions: [
          'Is the green opening narrower (acute) or wider (obtuse) than a 90° right corner?',
          'Why does a protractor show both an inner and outer scale?',
        ],
        revealAnswer: `${degA}° (${kind} — ${degA < 90 ? 'less than 90°' : 'greater than 90°'}).`,
        revealStrategies: [
          `Compare to 90°: the angle is ${kind}, so it must be ${degA}° rather than ${wrong}°.`,
          'Always read the protractor scale starting from 0° along the baseline ray.',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 4, 8);
      const l = randInt(rng, w + 2, 13);
      return {
        headline: `Symmetry Check: ${w} × ${l} Rectangle`,
        stimulus: `${student} claimed a ${w} × ${l} rectangle has 4 lines of symmetry, including both diagonals. Test this claim!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `A ${w} × ${l} rectangle has 4 lines of symmetry.`,
          steps: ['Vertical midline', 'Horizontal midline', 'Both corner-to-corner diagonals?'],
        },
        talkQuestions: [
          `If you fold a ${w} × ${l} paper rectangle along a diagonal, do the corners match up?`,
          'Which special rectangle actually DOES have diagonal lines of symmetry?',
        ],
        revealAnswer: `A non-square rectangle has only 2 lines of symmetry (vertical and horizontal midlines), not diagonals.`,
        revealStrategies: [
          'Because adjacent sides have different lengths, folding on a diagonal leaves the corners mismatched.',
          'Only a square (equal sides + 90° angles) has all 4 lines of symmetry.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const mode = randInt(rng, 0, 3);
      const specs = [
        {
          title: 'Quarter-Turn Fractions & Degrees',
          rows: [
            ['1/4 turn', '90°'],
            ['1/2 turn', '180°'],
            ['3/4 turn', '?'],
            ['1 full turn', '360°'],
          ],
          ans: '270° (3 × 90° = 270°).',
          strat: 'Each 1/4 turn adds 90°, so 3/4 turn = 270°.',
        },
        {
          title: 'Sixth-Turn Fractions & Degrees',
          rows: [
            ['1/6 turn', '60°'],
            ['1/3 turn', '120°'],
            ['1/2 turn', '180°'],
            ['2/3 turn', '?'],
          ],
          ans: '240° (4 × 60° = 240°).',
          strat: 'Each 1/6 turn adds 60°, so 4/6 = 2/3 turn = 240°.',
        },
        {
          title: 'Eighth-Turn Fractions & Degrees',
          rows: [
            ['1/8 turn', '45°'],
            ['1/4 turn', '90°'],
            ['3/8 turn', '?'],
            ['1/2 turn', '180°'],
          ],
          ans: '135° (3 × 45° = 135°).',
          strat: 'Each 1/8 turn adds 45°, so 3/8 turn = 135°.',
        },
        {
          title: 'Twelfth-Turn Fractions & Degrees',
          rows: [
            ['1/12 turn', '30°'],
            ['1/6 turn', '60°'],
            ['1/4 turn', '90°'],
            ['5/12 turn', '?'],
          ],
          ans: '150° (5 × 30° = 150°).',
          strat: 'Each 1/12 turn adds 30°, so 5/12 turn = 150°.',
        },
      ] as const;
      const sp = specs[mode];
      return {
        headline: sp.title,
        stimulus: `Study this ${sp.title.toLowerCase()} table. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Fraction of Circle', 'Degrees'],
          rows: sp.rows.map((r) => [r[0], r[1]]),
        },
        talkQuestions: [
          'How many degrees are in one full turn around a circle?',
          'What degree measure belongs in the ? cell?',
        ],
        revealAnswer: sp.ans,
        revealStrategies: [
          sp.strat,
          'Every fraction of a full turn multiplies 360° by that fraction.',
        ],
      };
    },
    (rng) => {
      const degA = pick(rng, [30, 35, 40, 45, 50] as const);
      const degB = pick(rng, [95, 105, 115, 125, 135] as const);
      const between = degB - degA;
      return {
        headline: `Angle Between ${degA}° and ${degB}° Rays`,
        stimulus: `Ray A is at ${degA}° and Ray B is at ${degB}° from the same 0° baseline. What is the angle BETWEEN Ray A and Ray B?`,
        visual: {
          kind: 'angle-sketch',
          degA,
          degB,
          labelA: `Ray A (${degA}°)`,
          labelB: `Ray B (${degB}°)`,
        },
        talkQuestions: [
          'Do we add or subtract the two ray positions to find the opening between them?',
          `Is the angle between ${degA}° and ${degB}° acute or obtuse?`,
        ],
        revealAnswer: `${between}° between Ray A and Ray B`,
        revealStrategies: [
          `Subtract the two ray measures: ${degB}° − ${degA}° = ${between}°.`,
          `Count up from ${degA}° to ${degB}°: ${degA}° + ${between}° = ${degB}°.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const acute = pick(rng, [35, 45, 55, 65] as const);
      const obtuse = pick(rng, [115, 125, 135, 145] as const);
      return {
        headline: `Four Angle Measures (${acute}°, 90°, ${obtuse}°, 180°)`,
        stimulus: `Compare the four angles ${acute}°, 90°, ${obtuse}°, and 180°. Which angle measure doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${acute}°`, sublabel: 'Acute', whyUnique: 'Only acute angle (less than 90°).' },
          { label: 'B', display: '90°', sublabel: 'Right', whyUnique: 'Only right angle (exactly one-quarter turn).' },
          { label: 'C', display: `${obtuse}°`, sublabel: 'Obtuse', whyUnique: 'Only obtuse angle (between 90° and 180°).' },
          { label: 'D', display: '180°', sublabel: 'Straight', whyUnique: 'Only straight angle (half turn).' },
        ],
        talkQuestions: [
          'Which angles can you form by combining two of the other cards?',
          'Classify every angle as acute, right, obtuse, or straight.',
        ],
        revealAnswer: 'Every angle A, B, C, or D has its own classification!',
        revealStrategies: [
          `A (${acute}°): Only acute angle.`,
          'B (90°): Only right angle.',
          `C (${obtuse}°): Only obtuse angle.`,
          'D (180°): Only straight angle.',
        ],
      };
    },
    (rng) => {
      const side = randInt(rng, 4, 8);
      return {
        headline: `Four Polygons & Symmetry (${side}-Unit Shapes)`,
        stimulus: `Compare these four ${side}-cm polygons and their symmetry lines. Which polygon card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `Equilateral Triangle (${side} cm)`, sublabel: '3 lines', whyUnique: 'Only polygon with 3 sides (3 lines of symmetry).' },
          { label: 'B', display: `Square (${side} cm)`, sublabel: '4 lines', whyUnique: 'Only quadrilateral with 4 lines of symmetry.' },
          { label: 'C', display: `Rectangle (${side} × ${side + 3})`, sublabel: '2 lines', whyUnique: 'Only quadrilateral with 4 right angles and only 2 lines of symmetry.' },
          { label: 'D', display: `Scalene Triangle (${side}-${side + 2}-${side + 3})`, sublabel: '0 lines', whyUnique: 'Only polygon with 0 lines of symmetry.' },
        ],
        talkQuestions: [
          'Which shapes have at least one right angle?',
          'How many lines of symmetry does each polygon have?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only regular triangle (3 lines of symmetry).',
          'B: Only 4-line-symmetry quadrilateral.',
          'C: Only 2-line-symmetry rectangle.',
          'D: Only asymmetric polygon (0 lines).',
        ],
      };
    },
  ],
};

// ============================================================================
// GRADE 5 TEMPLATES
// ============================================================================

const G5_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const l = randInt(rng, 3, 8);
      const w = randInt(rng, 2, 6);
      const h = randInt(rng, 2, 6);
      const unit = pick(rng, ['cm', 'in', 'ft'] as const);
      const vol = l * w * h;
      return {
        headline: `Layer-by-Layer Prism: ${l} × ${w} × ${h} ${unit}`,
        stimulus: `Find the volume of this ${l} ${unit} × ${w} ${unit} × ${h} ${unit} rectangular prism mentally.`,
        visual: { kind: 'prism-dims', l, w, h, unit },
        talkQuestions: [
          `How many unit cubes fit in the bottom layer (${l} × ${w})?`,
          `How many layers high is the prism?`,
        ],
        revealAnswer: `${vol} cubic ${unit}`,
        revealStrategies: [
          `Base area = ${l} × ${w} = ${l * w}, times height ${h} = ${vol} cubic ${unit}.`,
          `Or multiply (${l} × ${h}) × ${w} = ${l * h} × ${w} = ${vol} cubic ${unit}.`,
        ],
      };
    },
    (rng) => {
      const l = randInt(rng, 4, 8);
      const w = randInt(rng, 3, 6);
      const h = pick(rng, [2, 3, 4, 5, 6, 7, 8].filter((v) => v !== l && v !== w));
      const base = l * w;
      const vol = base * h;
      return {
        headline: `Missing Height (Volume ${vol} cu cm)`,
        stimulus: `A box has a volume of ${vol} cubic cm and a rectangular base of ${l} cm by ${w} cm. What is its height?`,
        visual: {
          kind: 'equation-card',
          expression: `(${l} × ${w}) × ? = ${vol}`,
          note: `Base area = ${base} sq cm`,
        },
        talkQuestions: [
          `How many cubes are in 1 layer (${l} × ${w})?`,
          `How many layers of ${base} make ${vol}?`,
        ],
        revealAnswer: `${h} cm`,
        revealStrategies: [
          `Divide volume by base area: ${vol} ÷ ${base} = ${h} cm.`,
          `Check with multiplication: ${l} × ${w} × ${h} = ${vol} cubic cm.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      let l = randInt(rng, 3, 8);
      let w = randInt(rng, 2, 6);
      let h = randInt(rng, 2, 6);
      while (l * w * h === l + w + h) {
        l += 1;
      }
      const sum = l + w + h;
      const vol = l * w * h;
      return {
        headline: `Volume Formula Check: ${l} × ${w} × ${h}`,
        stimulus: `${student} found the volume of a ${l} × ${w} × ${h} prism and wrote "${sum} cubic units." Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Volume = ${sum} cubic units`,
          steps: [`Length = ${l}, Width = ${w}, Height = ${h}`, `${l} + ${w} + ${h} = ${sum}`],
        },
        talkQuestions: [
          'Do we add or multiply length, width, and height to count 3D unit cubes?',
          `How many cubes are in just the bottom layer (${l} × ${w})?`,
        ],
        revealAnswer: `${vol} cubic units (${student} added ${l} + ${w} + ${h} instead of multiplying ${l} × ${w} × ${h}).`,
        revealStrategies: [
          `Multiply all 3 dimensions: ${l} × ${w} × ${h} = ${vol} cubic units.`,
          `Think in layers: ${l * w} cubes in the base layer × ${h} layers = ${vol} cubic units.`,
        ],
      };
    },
    (rng) => {
      const l = randInt(rng, 3, 7);
      const w = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 5);
      const vol = l * w * h;
      return {
        headline: `Unit Label Check: ${l} × ${w} × ${h} cm Box`,
        stimulus: `A student calculated ${l} × ${w} × ${h} and labeled the box's volume "${vol} square cm." What needs fixing?`,
        visual: { kind: 'prism-dims', l, w, h, unit: 'cm' },
        talkQuestions: [
          'Is the number correct, or is the measurement unit wrong?',
          'When do we use square units vs. cubic units?',
        ],
        revealAnswer: `${vol} CUBIC cm (not square cm) because volume measures 3D space.`,
        revealStrategies: [
          '2D area uses square units (cm²); 3D volume uses cubic units (cm³ or cubic cm).',
          `The prism holds ${vol} unit cubes (1 cm × 1 cm × 1 cm each).`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const l = randInt(rng, 2, 5);
      const w = randInt(rng, 2, 4);
      const h = randInt(rng, 2, 4);
      const v = l * w * h;
      return {
        headline: `Doubling Dimensions of a ${l} × ${w} × ${h} Prism`,
        stimulus: `Look at what happens to volume when we double 1 side vs. all 3 sides of a ${l} × ${w} × ${h} prism.`,
        visual: {
          kind: 'data-table',
          headers: ['Prism Dimensions', 'Change', 'Volume'],
          rows: [
            [`${l} × ${w} × ${h}`, 'Original', `${v} cu units`],
            [`${2 * l} × ${w} × ${h}`, 'Double length only', `${2 * v} cu units`],
            [`${2 * l} × ${2 * w} × ${2 * h}`, 'Double all 3 sides', '?'],
          ],
        },
        talkQuestions: [
          'Does doubling all 3 dimensions double the volume, or multiply it by something much bigger?',
          'What volume belongs in the ? cell?',
        ],
        revealAnswer: `${8 * v} cubic units; doubling all 3 sides makes the volume 8 times as large (2 × 2 × 2 = 8).`,
        revealStrategies: [
          `(${2 * l}) × (${2 * w}) × (${2 * h}) = 8 × (${l} × ${w} × ${h}) = ${8 * v} cubic units.`,
          `Doubling each dimension contributes a factor of 2, so total volume scales by 2³ = 8.`,
        ],
      };
    },
    (rng) => {
      const l1 = randInt(rng, 2, 5);
      const w1 = randInt(rng, 2, 4);
      const h1 = randInt(rng, 2, 4);
      const l2 = randInt(rng, 2, 5);
      const w2 = randInt(rng, 2, 4);
      const h2 = randInt(rng, 2, 4);
      const v1 = l1 * w1 * h1;
      const v2 = l2 * w2 * h2;
      return {
        headline: `Composite Figure: (${l1}×${w1}×${h1}) + (${l2}×${w2}×${h2})`,
        stimulus: `A composite figure joins a ${l1}×${w1}×${h1} prism and a ${l2}×${w2}×${h2} prism. Find the total volume.`,
        visual: {
          kind: 'equation-card',
          expression: `(${l1} × ${w1} × ${h1}) + (${l2} × ${w2} × ${h2}) = ?`,
          note: 'Prism A + Prism B = Total Volume',
        },
        talkQuestions: [
          'What is the volume of Prism A? What is the volume of Prism B?',
          'How do we combine two non-overlapping prisms?',
        ],
        revealAnswer: `${v1 + v2} cubic units`,
        revealStrategies: [
          `Prism A = ${v1}, Prism B = ${v2}, Total = ${v1} + ${v2} = ${v1 + v2} cubic units.`,
          'Find each prism’s volume separately, then add the two volumes.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const k = pick(rng, [3, 4, 5, 6, 7, 8] as const);
      const vol = 4 * k * k;
      const offVol = 4 * k * (k + 1);
      return {
        headline: `Four Prisms Around Volume ${vol}`,
        stimulus: `Compare these four rectangular prisms (${k}×${k}×4, 1×${k}×${4 * k}, 2×${k}×${2 * k}, and ${k}×${k + 1}×4). Which prism doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${k} × ${k} × 4`, sublabel: `Vol = ${vol}`, whyUnique: `Only prism with a ${k} × ${k} square base.` },
          { label: 'B', display: `1 × ${k} × ${4 * k}`, sublabel: `Vol = ${vol}`, whyUnique: 'Only prism with a 1-unit edge.' },
          { label: 'C', display: `2 × ${k} × ${2 * k}`, sublabel: `Vol = ${vol}`, whyUnique: `Only prism with 3 distinct edge lengths equal to ${vol}.` },
          { label: 'D', display: `${k} × ${k + 1} × 4`, sublabel: `Vol = ${offVol}`, whyUnique: `Only prism whose volume is ${offVol} instead of ${vol}.` },
        ],
        talkQuestions: [
          `Which three prisms have a volume of ${vol} cubic units?`,
          'Which prism has a square base?',
        ],
        revealAnswer: 'Every prism A, B, C, or D stands out!',
        revealStrategies: [
          `A: Only ${k} × ${k} base.`,
          'B: Only 1-unit edge.',
          'C: Only prism with 3 different side lengths.',
          `D: Only prism with volume ${offVol}.`,
        ],
      };
    },
    (rng) => {
      const l = randInt(rng, 5, 8);
      const w = randInt(rng, 3, 4);
      const h = 2;
      const vol = l * w * h;
      const perim = 2 * (l + w);
      return {
        headline: `Volume vs. Base Perimeter (${l} × ${w} × ${h})`,
        stimulus: `Compare these four expressions for a ${l} × ${w} × ${h} prism. Which expression doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${l} × ${w} × ${h}`, sublabel: '3 factors', whyUnique: `Only expression multiplying all 3 dimensions (volume = ${vol}).` },
          { label: 'B', display: `${l * w} × ${h}`, sublabel: 'Base × height', whyUnique: `Only expression using base area ${l * w} × height ${h}.` },
          { label: 'C', display: `(${l} × ${h}) × ${w}`, sublabel: 'Front × depth', whyUnique: `Only expression grouping the front face (${l} × ${h}) first.` },
          { label: 'D', display: `2 × (${l} + ${w})`, sublabel: 'Check meaning!', whyUnique: `Only expression computing base perimeter (${perim}) instead of volume.` },
        ],
        talkQuestions: [
          `Which three expressions equal the volume ${vol}?`,
          'What does expression D actually measure?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only 3-factor product.',
          'B: Only B × h expression.',
          'C: Only front-face grouping.',
          `D: Only perimeter expression (${perim}).`,
        ],
      };
    },
  ],
};

const G5_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const pairs = [
        { a: 2, b: 3 },
        { a: 2, b: 5 },
        { a: 3, b: 4 },
        { a: 3, b: 5 },
        { a: 3, b: 7 },
        { a: 4, b: 5 },
        { a: 4, b: 7 },
        { a: 5, b: 6 },
        { a: 5, b: 8 },
        { a: 7, b: 4 },
      ] as const;
      const p = pick(rng, pairs);
      const foods = [
        { plural: 'sandwiches', singular: 'sandwich' },
        { plural: 'pizzas', singular: 'pizza' },
        { plural: 'granola bars', singular: 'granola bar' },
        { plural: 'pies', singular: 'pie' },
      ] as const;
      const f = pick(rng, foods);
      return {
        headline: `Fair Share: ${p.a} ${f.plural} ÷ ${p.b} Friends`,
        stimulus: `${p.a} ${f.plural} are shared equally among ${p.b} friends. How much does each friend get?`,
        visual: {
          kind: 'equation-card',
          expression: `${p.a} ÷ ${p.b} = ?`,
          note: 'Write your answer as a fraction!',
        },
        talkQuestions: [
          `If 1 ${f.singular} is shared among ${p.b} friends, each gets 1/${p.b}. What if ${p.a} ${f.plural} are shared?`,
          `Is each share less than or greater than 1 whole ${f.singular}?`,
        ],
        revealAnswer: `${p.a}/${p.b} of a ${f.singular}`,
        revealStrategies: [
          `Each whole splits into ${denWord(p.b)}, and ${p.a} wholes give ${p.a} × 1/${p.b} = ${p.a}/${p.b}.`,
          `Connect division directly to fractions: ${p.a} ÷ ${p.b} = ${p.a}/${p.b}.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 2, 6);
      const d = pick(rng, [3, 4, 5, 6, 8] as const);
      let n = randInt(rng, 1, d - 1);
      while (gcd(n, d) !== 1) n += 1;
      const prodNum = w * n;
      const simp = simplifyFrac(prodNum, d);
      const simpStr = simp.den === 1 ? String(simp.num) : `${simp.num}/${simp.den}`;
      return {
        headline: `Whole × Fraction: ${w} × ${n}/${d}`,
        stimulus: `Multiply ${w} × ${n}/${d} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${w} × ${n}/${d} = ?`,
          note: `${w} groups of ${n}/${d}`,
        },
        talkQuestions: [
          `How many ${denWord(d)} are in ${w} groups of ${n}/${d}?`,
          'Can the product also be written as a mixed number or simplified fraction?',
        ],
        revealAnswer: `${prodNum}/${d}${simpStr !== `${prodNum}/${d}` ? ` (${simpStr})` : ''}`,
        revealStrategies: [
          `Multiply whole × numerator: (${w} × ${n})/${d} = ${prodNum}/${d}.`,
          `Think of ${w} repeated jumps of ${n}/${d} along a number line.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const b = randInt(rng, 4, 9);
      const coprime: number[] = [];
      for (let v = 2; v < b; v += 1) {
        if (gcd(v, b) === 1) coprime.push(v);
      }
      const a = pick(rng, coprime);
      const food = pick(rng, ['cakes', 'loaves', 'melons', 'sub rolls'] as const);
      return {
        headline: `Division Order: ${a} Shared Among ${b}`,
        stimulus: `${student} shared ${a} ${food} equally among ${b} people and wrote "${b}/${a}." Spot the reversal!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Each person gets ${b}/${a}.`,
          steps: [`${a} ${food}`, `${b} people`, `Wrote ${b}/${a}`],
        },
        talkQuestions: [
          `Does ${b}/${a} mean more than 1 whole? Can each person get more than 1 when sharing ${a} among ${b}?`,
          'Which number is the dividend (numerator) and which is the divisor (denominator)?',
        ],
        revealAnswer: `${a}/${b} (${a} ÷ ${b} puts the total ${a} on top, not ${b}).`,
        revealStrategies: [
          `Dividend ÷ Divisor = Dividend/Divisor → ${a}/${b}, which is less than 1 whole.`,
          `Each of the ${a} ${food} splits into ${denWord(b)}, giving ${a} pieces of size 1/${b}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 2, 5);
      const d = pick(rng, [3, 4, 5, 6] as const);
      const n = randInt(rng, 1, d - 1);
      return {
        headline: `Whole × Fraction Trap: ${w} × ${n}/${d}`,
        stimulus: `${student} multiplied ${w} × ${n}/${d} by multiplying BOTH top and bottom by ${w}. Explain why that is wrong!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${w} × ${n}/${d} = ${w * n}/${w * d}`,
          steps: [`Top: ${w} × ${n} = ${w * n}`, `Bottom: ${w} × ${d} = ${w * d}`],
        },
        talkQuestions: [
          `Wait — what is ${w * n}/${w * d} equivalent to?`,
          `Should ${w} copies of ${n}/${d} equal ${n}/${d}, or ${w} times as much?`,
        ],
        revealAnswer: `${w * n}/${d} (multiplying top and bottom by ${w} just renames ${n}/${d} equivalently).`,
        revealStrategies: [
          `Multiply only the numerator by ${w}: (${w} × ${n})/${d} = ${w * n}/${d}.`,
          `Think of ${w} × ${n}/${d} as ${w} groups of ${pluralize(n, 'piece')} of size 1/${d}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const b = pick(rng, [3, 4, 5, 6] as const);
      return {
        headline: `Fair-Share Table Among ${b} Friends`,
        stimulus: `Study how sharing 1, 2, 3, or 4 loaves among ${b} friends creates fractions. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Loaves Shared', 'Friends', 'Each Share'],
          rows: [
            ['1', String(b), `1/${b}`],
            ['2', String(b), `2/${b}`],
            ['3', String(b), `3/${b}`],
            ['4', String(b), '?'],
          ],
        },
        talkQuestions: [
          'How does the numerator relate to the number of loaves?',
          'Which row first gives a share equal to or greater than 1 whole?',
        ],
        revealAnswer: `4/${b}; the number shared is always the numerator and ${b} is the denominator.`,
        revealStrategies: [
          `4 loaves ÷ ${b} friends = 4/${b} loaf per friend.`,
          `Each additional loaf adds 1/${b} to every friend's share.`,
        ],
      };
    },
    (rng) => {
      const cases = [
        { w: 3, n: 1, d: 4 },
        { w: 4, n: 1, d: 3 },
        { w: 3, n: 2, d: 5 },
        { w: 2, n: 3, d: 4 },
      ] as const;
      const c = pick(rng, cases);
      return {
        headline: `Fraction Copies: ${c.w} × ${c.n}/${c.d}`,
        stimulus: `Look at how ${c.w} copies of ${c.n}/${c.d} fill the fraction bar. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `1 copy (${c.n}/${c.d})`, num: c.n, den: c.d, tone: 'amber' },
            { label: `${c.w} copies`, num: c.w * c.n, den: c.d, tone: 'teal' },
          ],
        },
        talkQuestions: [
          `How many ${denWord(c.d)} are shaded in the bottom bar?`,
          'Is the total less than, equal to, or greater than 1 whole?',
        ],
        revealAnswer: `${c.w * c.n}/${c.d} (${c.w} copies of ${pluralize(c.n, 'part')} out of ${c.d}).`,
        revealStrategies: [
          `Count ${c.w} groups of ${pluralize(c.n, 'part')} = ${c.w * c.n}/${c.d}.`,
          `Multiply ${c.w} × ${c.n}/${c.d} = (${c.w} × ${c.n})/${c.d} = ${c.w * c.n}/${c.d}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 2, 4);
      const b = pick(rng, [5, 7] as const);
      return {
        headline: `Quotients & Fractions (${a} and ${b})`,
        stimulus: `Compare ${a} ÷ ${b}, ${a}/${b}, ${a * 2}/${b * 2}, and ${b}/${a}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${a} ÷ ${b}`, sublabel: 'Division', whyUnique: `Only card written with a ÷ sign (equals ${a}/${b}).` },
          { label: 'B', display: `${a}/${b}`, sublabel: 'Fraction', whyUnique: 'Only value written directly as a simplified fraction.' },
          { label: 'C', display: `${a * 2}/${b * 2}`, sublabel: 'Equivalent', whyUnique: `Only equivalent fraction with denominator ${b * 2}.` },
          { label: 'D', display: `${b}/${a}`, sublabel: 'Check order!', whyUnique: `Only improper fraction greater than 1 (equals ${b} ÷ ${a}, not ${a} ÷ ${b}).` },
        ],
        talkQuestions: [
          `Which three cards all represent ${a} ÷ ${b}?`,
          'How does D differ in value from A, B, and C?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a clear mathematical reason!',
        revealStrategies: [
          'A: Only ÷ expression.',
          'B: Only simplified fraction.',
          `C: Only denominator ${b * 2}.`,
          'D: Only value greater than 1.',
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 2, 5);
      const d = pick(rng, [3, 5, 7] as const);
      return {
        headline: `Whole × Fraction Cards (${w} and ${d})`,
        stimulus: `Compare ${w} × 1/${d}, 1 × ${w}/${d}, ${w}/${d}, and ${w} × ${d}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${w} × 1/${d}`, sublabel: 'Repeated unit', whyUnique: `Only multiplication with unit fraction 1/${d}.` },
          { label: 'B', display: `1 × ${w}/${d}`, sublabel: 'Identity', whyUnique: 'Only expression multiplying by 1.' },
          { label: 'C', display: `${w}/${d}`, sublabel: 'Value', whyUnique: 'Only standalone fraction (no × sign).' },
          { label: 'D', display: `${w} × ${d}`, sublabel: 'Whole × whole', whyUnique: `Only whole-number product (${w * d} instead of ${w}/${d}).` },
        ],
        talkQuestions: [
          `Which three cards equal ${w}/${d}?`,
          'Why is card D so much larger than the others?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only unit fraction × ${w}.`,
          'B: Only × 1 identity.',
          'C: Only standalone fraction.',
          `D: Only whole-number product (${w * d}).`,
        ],
      };
    },
  ],
};

const G5_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const d1 = pick(rng, [2, 3, 4, 5] as const);
      const d2 = pick(rng, [2, 3, 4, 5] as const);
      let n1 = randInt(rng, 1, d1 - 1);
      let n2 = randInt(rng, 1, d2 - 1);
      while (gcd(n1, d1) !== 1) n1 = 1;
      while (gcd(n2, d2) !== 1) n2 = 1;
      const simp = simplifyFrac(n1 * n2, d1 * d2);
      const rawAns = `${n1 * n2}/${d1 * d2}`;
      const simpAns = `${simp.num}/${simp.den}`;
      return {
        headline: `Fraction Area: ${n1}/${d1} × ${n2}/${d2}`,
        stimulus: `Find the product ${n1}/${d1} × ${n2}/${d2} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${n1}/${d1} × ${n2}/${d2} = ?`,
          note: 'Area of a rectangle with fractional sides!',
        },
        talkQuestions: [
          `Will the product be smaller or larger than ${n1}/${d1}? Why?`,
          'How do you find the numerator and denominator of the overlap?',
        ],
        revealAnswer: simpAns === rawAns ? rawAns : `${rawAns} (or ${simpAns})`,
        revealStrategies: [
          `Multiply numerators and denominators: (${n1} × ${n2})/(${d1} × ${d2}) = ${rawAns}.`,
          `Visualize a unit square split into ${d1} rows and ${d2} columns (${d1 * d2} total parts, ${n1 * n2} overlapping).`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 9);
      const d = randInt(rng, 2, 6);
      const ans = w * d;
      return {
        headline: `How Many 1/${d}s Fit in ${w}?`,
        stimulus: `Solve ${w} ÷ 1/${d} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${w} ÷ 1/${d} = ?`,
          note: `Think: how many 1/${d}-inch strips fit inside ${w} inches?`,
        },
        talkQuestions: [
          `How many 1/${d} pieces are in 1 whole?`,
          `So how many 1/${d} pieces are in ${w} wholes?`,
        ],
        revealAnswer: `${ans} pieces`,
        revealStrategies: [
          `Each whole holds ${d} pieces of size 1/${d}, so ${w} wholes hold ${w} × ${d} = ${ans} pieces.`,
          `Check with multiplication: ${ans} × 1/${d} = ${ans}/${d} = ${w}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 3, 8);
      const d = randInt(rng, 2, 6);
      const ans = w * d;
      return {
        headline: `Dividing by a Unit Fraction: ${w} ÷ 1/${d}`,
        stimulus: `${student} solved ${w} ÷ 1/${d} and wrote "1/${ans}." Explain why the answer should NOT shrink!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${w} ÷ 1/${d} = 1/${ans}`,
          steps: [`Multiplied ${w} × ${d} = ${ans}`, `Put it under 1 → 1/${ans}`],
        },
        talkQuestions: [
          `If you cut ${w} pizzas into 1/${d}-pizza slices, do you get 1/${ans} of a slice or ${ans} slices?`,
          `Why is dividing BY a small fraction different from dividing a fraction by ${w}?`,
        ],
        revealAnswer: `${ans} (each of the ${w} wholes holds ${d} pieces of size 1/${d}).`,
        revealStrategies: [
          `${w} ÷ 1/${d} asks how many 1/${d}s are in ${w}: ${w} × ${d} = ${ans}.`,
          `Dividing by a fraction < 1 produces a quotient larger than the starting whole number ${w}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 2, 6);
      const d = randInt(rng, 2, 5);
      const prod = w * d;
      return {
        headline: `Unit Fraction ÷ Whole: 1/${d} ÷ ${w}`,
        stimulus: `${student} solved 1/${d} ÷ ${w} and wrote "${prod}." Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `1/${d} ÷ ${w} = ${prod}`,
          steps: [`Saw ${d} and ${w}`, `Multiplied ${d} × ${w} = ${prod}`],
        },
        talkQuestions: [
          `If you share 1/${d} of a pan of brownies equally among ${w} friends, can each friend get ${prod} whole pans?`,
          'Should each share be smaller or larger than 1 whole?',
        ],
        revealAnswer: `1/${prod} (sharing 1/${d} among ${w} people makes each share smaller, not larger).`,
        revealStrategies: [
          `Splitting each 1/${d} piece into ${w} parts creates pieces of size 1/(${d} × ${w}) = 1/${prod}.`,
          `Check with multiplication: ${w} × 1/${prod} = ${w}/${prod} = 1/${d}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const n = randInt(rng, 6, 15);
      const den = pick(rng, [3, 4, 5] as const);
      return {
        headline: `Scaling ${n} by Fractions Around 1`,
        stimulus: `Compare these three multiplication expressions scaling ${n} before computing. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Factor vs. 1', `Product vs. ${n}`],
          rows: [
            [`${n} × ${den - 1}/${den}`, '< 1', '?'],
            [`${n} × ${den}/${den}`, '= 1', String(n)],
            [`${n} × ${den + 1}/${den}`, '> 1', '?'],
          ],
        },
        talkQuestions: [
          `When does multiplying ${n} by a fraction make the product smaller than ${n}?`,
          'When does it keep the product equal or make it larger?',
        ],
        revealAnswer: `× ${den - 1}/${den} is less than ${n}; × ${den + 1}/${den} is greater than ${n}.`,
        revealStrategies: [
          'Scaling by < 1 shrinks; scaling by = 1 preserves; scaling by > 1 grows.',
          `Compare each fraction factor to ${den}/${den} = 1 without multiplying out.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 6);
      let d = randInt(rng, 2, 5);
      if (d === w) d = d === 5 ? 4 : d + 1;
      return {
        headline: `Compare ${w} ÷ 1/${d} vs. 1/${d} ÷ ${w}`,
        stimulus: `Notice how swapping ${w} and 1/${d} changes the division story completely!`,
        visual: {
          kind: 'equation-card',
          expression: `${w} ÷ 1/${d}   vs.   1/${d} ÷ ${w}`,
          note: 'Which is a big whole number, and which is a tiny fraction?',
        },
        talkQuestions: [
          'Which expression means "how many small pieces fit in wholes"?',
          'Which expression means "share one small piece among people"?',
        ],
        revealAnswer: `${w} ÷ 1/${d} = ${w * d} while 1/${d} ÷ ${w} = 1/${w * d}.`,
        revealStrategies: [
          `Whole ÷ unit fraction gives a whole number (${w * d}); unit fraction ÷ whole gives a smaller unit fraction (1/${w * d}).`,
          'Division is not commutative — the order of dividend and divisor determines the size of the answer.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const n = pick(rng, [8, 12, 16, 20] as const);
      return {
        headline: `Four Scaling Expressions Around ${n}`,
        stimulus: `Compare ${n} × 3/4, ${n} × 4/4, ${n} × 5/4, and ${n} ÷ 1/4. Which scaling card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${n} × 3/4`, sublabel: 'Scale < 1', whyUnique: `Only product smaller than ${n} (factor < 1).` },
          { label: 'B', display: `${n} × 4/4`, sublabel: 'Scale = 1', whyUnique: `Only product equal to ${n} (factor = 1).` },
          { label: 'C', display: `${n} × 5/4`, sublabel: 'Scale > 1', whyUnique: `Only product greater than ${n} (factor > 1).` },
          { label: 'D', display: `${n} ÷ 1/4`, sublabel: 'Division', whyUnique: `Only division expression (equals ${n * 4}).` },
        ],
        talkQuestions: [
          'Which three cards use multiplication?',
          `Order all four cards relative to ${n}.`,
        ],
        revealAnswer: 'Every scaling card A, B, C, or D stands out!',
        revealStrategies: [
          `A: Only value < ${n}.`,
          `B: Only value = ${n}.`,
          `C: Only multiplication > ${n}.`,
          `D: Only division expression (${n * 4}).`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 5);
      const d = randInt(rng, 3, 6);
      const prod = w * d;
      return {
        headline: `Four Fraction Operations (${w} and 1/${d})`,
        stimulus: `Compare these four expressions built from ${w} and 1/${d}. Which fraction operation doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${w} ÷ 1/${d}`, sublabel: 'Whole ÷ unit', whyUnique: `Only expression whose answer is a whole number greater than 1 (${prod}).` },
          { label: 'B', display: `1/${d} ÷ ${w}`, sublabel: 'Unit ÷ whole', whyUnique: `Only division expression whose answer is less than 1 (1/${prod}).` },
          { label: 'C', display: `2/${d} × 1/${w}`, sublabel: 'Fraction × fraction', whyUnique: `Only multiplication with a non-unit factor (2/${d}).` },
          { label: 'D', display: `${w}/${w} × 1/${d}`, sublabel: '× 1 whole', whyUnique: `Only expression equivalent to 1/${d}.` },
        ],
        talkQuestions: [
          'Which two cards use division? Which two use multiplication?',
          'Which card has the largest value?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only value > 1 (${prod}).`,
          `B: Only division with value < 1 (1/${prod}).`,
          `C: Only product with 2/${d}.`,
          `D: Only value equal to 1/${d}.`,
        ],
      };
    },
  ],
};

const G5_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 14, 48);
      const b = pick(rng, [19, 21, 29, 31, 49, 51, 99] as const);
      const near = b % 10 === 9 ? b + 1 : b - 1;
      const opSign = b % 10 === 9 ? '−' : '+';
      const prod = a * b;
      return {
        headline: `Friendly Factor: ${a} × ${b}`,
        stimulus: `Multiply ${a} × ${b} mentally by adjusting from ${near}.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} × ${b} = ?`,
          note: `Use ${a} × ${near}, then ${opSign} ${a}!`,
        },
        talkQuestions: [
          `What is ${a} × ${near}?`,
          `Should you add or subtract one more group of ${a}?`,
        ],
        revealAnswer: formatCommaInt(prod),
        revealStrategies: [
          `Compute ${a} × ${near} = ${formatCommaInt(a * near)}, then ${b % 10 === 9 ? 'subtract' : 'add'} ${a} → ${formatCommaInt(prod)}.`,
          `Or split ${a} into tens and ones to multiply by ${b} → ${formatCommaInt(prod)}.`,
        ],
      };
    },
    (rng) => {
      const d = pick(rng, [12, 14, 15, 16, 18, 22, 24, 25] as const);
      const q = pick(rng, [21, 22, 23, 31, 32, 41, 42] as const);
      const tensQ = Math.floor(q / 10) * 10;
      const onesQ = q % 10;
      const dividend = d * q;
      return {
        headline: `Partial Quotients: ${formatCommaInt(dividend)} ÷ ${d}`,
        stimulus: `Divide ${formatCommaInt(dividend)} ÷ ${d} mentally using tens and ones groups.`,
        visual: {
          kind: 'equation-card',
          expression: `${formatCommaInt(dividend)} ÷ ${d} = ?`,
          note: `Try ${tensQ} × ${d} = ${d * tensQ} first!`,
        },
        talkQuestions: [
          `After subtracting ${tensQ} groups of ${d} (${d * tensQ}), how much is left?`,
          `How many more groups of ${d} fit into ${d * onesQ}?`,
        ],
        revealAnswer: `Quotient: ${q}`,
        revealStrategies: [
          `${d * tensQ} ÷ ${d} = ${tensQ} and ${d * onesQ} ÷ ${d} = ${onesQ} → ${q}.`,
          `Check with multiplication: ${q} × ${d} = ${formatCommaInt(dividend)}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 24, 68);
      let b = randInt(rng, 13, 37);
      if (b % 10 === 0) b += 4;
      const onesB = b % 10;
      const tensDigitB = Math.floor(b / 10);
      const p1 = a * onesB;
      const p2NoZero = a * tensDigitB;
      const wrong = p1 + p2NoZero;
      return {
        headline: `Tens-Row Zero Check: ${a} × ${b}`,
        stimulus: `${student} used the standard algorithm for ${a} × ${b} and got ${formatCommaInt(wrong)}. Spot the missing placeholder!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} × ${b} = ${formatCommaInt(wrong)}`,
          steps: [
            `Ones row (${onesB} × ${a}) = ${p1}`,
            `Tens row (${tensDigitB} × ${a}) = ${p2NoZero}`,
            `Added ${p1} + ${p2NoZero} = ${formatCommaInt(wrong)}`,
          ],
        },
        talkQuestions: [
          `Does the ${tensDigitB} in ${b} mean ${tensDigitB} ones or ${tensDigitB * 10}?`,
          `Estimate ${a} × ${b} first — why is ${formatCommaInt(wrong)} way too small?`,
        ],
        revealAnswer: `${formatCommaInt(a * b)} (${student} forgot the tens-row 0 placeholder for ${tensDigitB * 10} × ${a} = ${formatCommaInt(a * tensDigitB * 10)}).`,
        revealStrategies: [
          `Add ${p1} + ${formatCommaInt(p2NoZero * 10)} = ${formatCommaInt(a * b)}.`,
          `Estimate ${a} × ${tensDigitB * 10} ≈ ${formatCommaInt(a * tensDigitB * 10)} to spot that ${formatCommaInt(wrong)} is far too small.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d = randInt(rng, 14, 28);
      const q = randInt(rng, 12, 24);
      const r = d + 3;
      const dividend = d * (q + 1) + 3;
      return {
        headline: `Remainder Trap: ${dividend} ÷ ${d}`,
        stimulus: `${student} divided ${dividend} ÷ ${d} and stopped with "${q} R ${r}." Why isn't ${student} finished yet?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${dividend} ÷ ${d} = ${q} R ${r}`,
          steps: [`Took ${q} groups of ${d} = ${q * d}`, `Leftover = ${dividend} − ${q * d} = ${r}`],
        },
        talkQuestions: [
          `Compare remainder ${r} to divisor ${d} — can another group of ${d} be subtracted?`,
          'What is the true quotient and remainder?',
        ],
        revealAnswer: `Quotient is ${q + 1} R 3 (remainder ${r} ≥ divisor ${d}, so 1 more group of ${d} fits).`,
        revealStrategies: [
          `Subtract one more ${d}: ${r} − ${d} = 3, raising quotient from ${q} to ${q + 1} R 3.`,
          `Always verify remainder < divisor (${r} < ${d} is false, whereas 3 < ${d} is true).`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const d = randInt(rng, 14, 32);
      return {
        headline: `Easy Multiples Table for ÷ ${d}`,
        stimulus: `Study this Easy Multiples reference chart for divisor ${d}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Multiple', 'Equation', 'Product'],
          rows: [
            ['1×', `1 × ${d}`, String(d)],
            ['2×', `2 × ${d}`, String(2 * d)],
            ['5×', `5 × ${d}`, String(5 * d)],
            ['10×', `10 × ${d}`, String(10 * d)],
            ['20×', `20 × ${d}`, '?'],
          ],
        },
        talkQuestions: [
          'How does 10× help you find 5× and 20× in seconds?',
          `What belongs in the 20× row for ${d}?`,
        ],
        revealAnswer: `20 × ${d} = ${20 * d}; easy multiples build fast partial quotients.`,
        revealStrategies: [
          `Double the 10× row: 2 × ${10 * d} = ${20 * d}.`,
          `Knowing 1×, 2×, 5×, 10×, and 20× lets you subtract big chunks in box division.`,
        ],
      };
    },
    (rng) => {
      const a1 = randInt(rng, 2, 5);
      const a0 = randInt(rng, 2, 8);
      const b1 = randInt(rng, 1, 4);
      const b0 = randInt(rng, 2, 8);
      const a = a1 * 10 + a0;
      const b = b1 * 10 + b0;
      const box1 = a1 * 10 * b1 * 10;
      const box2 = a0 * b1 * 10;
      const box3 = a1 * 10 * b0;
      const box4 = a0 * b0;
      return {
        headline: `Four-Box Area Sum: ${a} × ${b}`,
        stimulus: `Notice how the 4 partial products add together to give ${a} × ${b}.`,
        visual: {
          kind: 'equation-card',
          expression: `${box1} + ${box2} + ${box3} + ${box4} = ?`,
          note: `Partial products of (${a1 * 10} + ${a0}) × (${b1 * 10} + ${b0})`,
        },
        talkQuestions: [
          'Which two boxes come from the tens row? Which two come from the ones row?',
          'How can you group the four numbers mentally to add them cleanly?',
        ],
        revealAnswer: formatCommaInt(a * b),
        revealStrategies: [
          `Combine (${box1} + ${box2}) + (${box3} + ${box4}) = ${box1 + box2} + ${box3 + box4} = ${formatCommaInt(a * b)}.`,
          `Or add columns first: (${box1} + ${box3}) + (${box2} + ${box4}) = ${box1 + box3} + ${box2 + box4} = ${formatCommaInt(a * b)}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const t = pick(rng, [20, 30, 40] as const);
      const k = pick(rng, [20, 30, 40, 50].filter((v) => v !== t));
      const baseP = t * k;
      return {
        headline: `Four Products Near ${baseP}`,
        stimulus: `Compare ${t} × ${k}, ${t + 1} × ${k}, ${t} × ${k - 1}, and ${t + 2} × ${k + 2}. Which product expression doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${t} × ${k}`, sublabel: 'Round factors', whyUnique: 'Only product ending in two zeros (multiple of 100).' },
          { label: 'B', display: `${t + 1} × ${k}`, sublabel: 'Adjust 1st', whyUnique: `Only product equal to ${(t + 1) * k} (one more ${k} than ${baseP}).` },
          { label: 'C', display: `${t} × ${k - 1}`, sublabel: 'Adjust 2nd', whyUnique: `Only product less than ${baseP} (${t * (k - 1)}).` },
          { label: 'D', display: `${t + 2} × ${k + 2}`, sublabel: 'Adjust both', whyUnique: 'Only expression where BOTH factors increased by 2.' },
        ],
        talkQuestions: [
          `Compare every expression against ${baseP} without fully multiplying first!`,
          'Which expression has the largest product? Which has the smallest?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          `A: Only multiple of 100 (${baseP}).`,
          `B: Only value ${(t + 1) * k}.`,
          `C: Only value below ${baseP}.`,
          'D: Only card adjusting both factors (+2 each).',
        ],
      };
    },
    (rng) => {
      const q = pick(rng, [24, 32, 36, 45] as const);
      return {
        headline: `Four Division Quotients Around ${q}`,
        stimulus: `Compare ${q * 12} ÷ 12, ${q * 24} ÷ 24, ${q * 6} ÷ 6, and ${q * 12 + 12} ÷ 12. Which division card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${q * 12} ÷ 12`, sublabel: '÷ 12', whyUnique: 'Only expression dividing by 12 with quotient ' + q + '.' },
          { label: 'B', display: `${q * 24} ÷ 24`, sublabel: '÷ 24', whyUnique: 'Only expression dividing by 24.' },
          { label: 'C', display: `${q * 6} ÷ 6`, sublabel: '÷ 6', whyUnique: 'Only expression with a 1-digit divisor.' },
          { label: 'D', display: `${q * 12 + 12} ÷ 12`, sublabel: 'Check quotient!', whyUnique: `Only expression whose quotient is ${q + 1} instead of ${q}.` },
        ],
        talkQuestions: [
          `Which three expressions all have quotient ${q}?`,
          'How do A, B, and C show scaling both dividend and divisor by 2?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out clearly!',
        revealStrategies: [
          `A: Only exact division by 12 (quotient ${q}).`,
          'B: Only divisor 24.',
          'C: Only 1-digit divisor.',
          `D: Only quotient ${q + 1}.`,
        ],
      };
    },
  ],
};

const G5_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const w1 = randInt(rng, 1, 5);
      const w2 = randInt(rng, 1, 4);
      const c = pick(rng, [25, 35, 45, 55, 65, 75, 15, 85] as const);
      const aH = w1 * 100 + c;
      const bH = w2 * 100 + (100 - c);
      const sumH = aH + bH;
      return {
        headline: `Compatible Decimals: ${formatHundredths(aH)} + ${formatHundredths(bH)}`,
        stimulus: `Add ${formatHundredths(aH)} + ${formatHundredths(bH)} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${formatHundredths(aH)} + ${formatHundredths(bH)} = ?`,
          note: `Notice 0.${c} + 0.${100 - c < 10 ? `0${100 - c}` : 100 - c} makes 1 whole!`,
        },
        talkQuestions: [
          'What do the hundredths parts add up to?',
          'How does making a whole make decimal addition mental?',
        ],
        revealAnswer: `${w1 + w2 + 1} wholes`,
        revealStrategies: [
          `Combine hundredths to make 1 whole, then add wholes: ${w1} + ${w2} + 1 = ${formatHundredthsCompact(sumH)}.`,
          `Or add tenths and hundredths separately before regrouping 100 hundredths into 1 whole.`,
        ],
      };
    },
    (rng) => {
      const baseW = randInt(rng, 1, 4);
      const fracH = pick(rng, [24, 28, 35, 42, 56, 64, 75] as const);
      const startH = baseW * 100 + fracH;
      const midW = baseW + 1;
      const endW = baseW + 2;
      const endH = endW * 100;
      const diffH = endH - startH;
      return {
        headline: `Decimal Count-Up: ${endW}.00 − ${formatHundredths(startH)}`,
        stimulus: `Find ${endW}.00 − ${formatHundredths(startH)} mentally by counting up.`,
        visual: {
          kind: 'number-line',
          min: baseW,
          max: endW,
          stepLabel: `Count up from ${formatHundredths(startH)} to ${endW}.00`,
          markers: [
            { pos: startH / 100, label: formatHundredths(startH), highlight: true },
            { pos: midW, label: `${midW}.00` },
            { pos: endW, label: `${endW}.00`, highlight: true },
          ],
        },
        talkQuestions: [
          `How much do you add to ${formatHundredths(startH)} to reach ${midW}.00?`,
          `From ${midW}.00 to ${endW}.00 is 1.00 — what is the total distance?`,
        ],
        revealAnswer: formatHundredths(diffH),
        revealStrategies: [
          `Jump ${formatHundredths(100 - fracH)} to ${midW}.00, then + 1.00 to ${endW}.00 → ${formatHundredths(diffH)}.`,
          `Check by adding back: ${formatHundredths(startH)} + ${formatHundredths(diffH)} = ${endW}.00.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w1 = randInt(rng, 2, 7);
      const t1 = randInt(rng, 1, 8);
      const d2 = randInt(rng, 1, 8);
      const d3 = randInt(rng, 1, 9);
      const aH = w1 * 100 + t1 * 10;
      const bH = d2 * 10 + d3;
      const wrongH = w1 * 10 + t1 + bH;
      const trueH = aH + bH;
      return {
        headline: `Align the Decimal Point: ${formatHundredthsCompact(aH)} + ${formatHundredths(bH)}`,
        stimulus: `${student} added ${formatHundredthsCompact(aH)} + ${formatHundredths(bH)} and got ${formatHundredths(wrongH)}. Spot the alignment error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${formatHundredthsCompact(aH)} + ${formatHundredths(bH)} = ${formatHundredths(wrongH)}`,
          steps: [
            `Lined up the rightmost digits (${t1} above ${d3})`,
            `Added ${w1 * 10 + t1} hundredths + ${bH} hundredths = ${wrongH} hundredths`,
          ],
        },
        talkQuestions: [
          `Should the ${w1} in ${formatHundredthsCompact(aH)} line up with tenths or ones?`,
          'How does annexing a zero to make ' + formatHundredths(aH) + ' help prevent this mistake?',
        ],
        revealAnswer: `${formatHundredths(trueH)} (${student} lined up the right digits instead of the decimal points).`,
        revealStrategies: [
          `Align decimal points: ${formatHundredths(aH)} + ${formatHundredths(bH)} = ${formatHundredths(trueH)}.`,
          `Estimate first: ${w1}.${t1} + 0.${d2}${d3} must be slightly above ${w1}.${t1}, not smaller.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 2, 8);
      const t = randInt(rng, 1, 8);
      const lowSide = rng() < 0.5;
      const h = lowSide ? randInt(rng, 1, 3) : randInt(rng, 6, 8);
      const th = lowSide ? randInt(rng, 6, 9) : randInt(rng, 1, 3);
      const nTh = w * 1000 + t * 100 + h * 10 + th;
      const trueRounded = lowSide ? formatTenthsFromWholeAndTenth(w, t) : formatTenthsFromWholeAndTenth(w, t + 1);
      const wrongRounded = lowSide ? formatTenthsFromWholeAndTenth(w, t + 1) : formatTenthsFromWholeAndTenth(w, t);
      return {
        headline: `Round ${formatThousandths(nTh)} to Nearest Tenth`,
        stimulus: `${student} rounded ${formatThousandths(nTh)} to the nearest tenth and wrote ${wrongRounded} by looking at the last digit (${th}). Fix it!`,
        visual: {
          kind: 'number-line',
          min: (w * 10 + t) / 10,
          max: (w * 10 + t + 1) / 10,
          stepLabel: `Nearest tenth window around ${formatThousandths(nTh)}`,
          markers: [
            { pos: (w * 10 + t) / 10, label: formatTenthsFromWholeAndTenth(w, t) },
            { pos: nTh / 1000, label: formatThousandths(nTh), highlight: true },
            { pos: (w * 10 + t + 1) / 10, label: formatTenthsFromWholeAndTenth(w, t + 1) },
          ],
        },
        talkQuestions: [
          'When rounding to the nearest TENTH, which place digit decides up or down?',
          `Is ${formatThousandths(nTh)} closer to ${formatTenthsFromWholeAndTenth(w, t)} or ${formatTenthsFromWholeAndTenth(w, t + 1)}?`,
        ],
        revealAnswer: `${trueRounded} (look at the hundredths digit ${h}, not the thousandths digit ${th}).`,
        revealStrategies: [
          `Hundredths digit is ${h} (${h < 5 ? '< 5, round down' : '≥ 5, round up'}) → ${trueRounded}.`,
          `On the number line, ${formatThousandths(nTh)} is closer to ${trueRounded} than to ${wrongRounded}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 1, 9);
      const c = randInt(rng, 1, 9);
      const baseStr = `${a}.${b}${c}`;
      const tenX = `${a}${b}.${c}`;
      const tenthX = `0.${a}${b}${c}`;
      return {
        headline: `×10 and 1/10 Place-Value Shifts of ${baseStr}`,
        stimulus: `Study this place-value shift table starting from ${baseStr}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Operation', 'Expression', 'Result'],
          rows: [
            ['10 times as large', `${baseStr} × 10`, tenX],
            ['Original number', baseStr, baseStr],
            ['1/10 as large', `${baseStr} ÷ 10`, '?'],
          ],
        },
        talkQuestions: [
          'Which direction do the digits move on a place-value chart when multiplying by 10 vs. taking 1/10?',
          'What belongs in the bottom row?',
        ],
        revealAnswer: `${tenthX} (dividing by 10 shifts every digit one place to the right).`,
        revealStrategies: [
          `Shift digits 1 place right: ${baseStr} ÷ 10 = ${tenthX}.`,
          `Taking 1/10 of ${a} ones gives ${a} tenths (0.${a}).`,
        ],
      };
    },
    (rng) => {
      let h = randInt(rng, 18, 82);
      if (h % 10 === 0) h += 4;
      const comp = 100 - h;
      return {
        headline: `Make 1.00 From ${formatHundredths(h)}`,
        stimulus: `Look at ${formatHundredths(h)} on this hundredths grid. How much is left unshaded to make 1.00?`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: h,
          mode: 'combine',
          caption: `${h} hundredths shaded out of 100`,
        },
        talkQuestions: [
          'How many full unshaded columns (tenths) do you see, plus extra squares?',
          'How can you check your complement using addition?',
        ],
        revealAnswer: `${formatHundredths(comp)} (${h} + ${comp} = 100 hundredths = 1 whole).`,
        revealStrategies: [
          `100 − ${h} = ${comp} hundredths = ${formatHundredths(comp)}.`,
          `Count up to the next tenth, then to 1.00 to verify ${formatHundredths(comp)}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = pick(rng, [3, 4, 6, 7, 8] as const);
      return {
        headline: `Four Decimal Forms (${d} Tenths vs. ${d} Hundredths)`,
        stimulus: `Compare 0.${d}, 0.${d}0, 0.${d}00, and 0.0${d}. Which decimal card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `0.${d}`, sublabel: 'Tenths', whyUnique: 'Only decimal written to the tenths place.' },
          { label: 'B', display: `0.${d}0`, sublabel: 'Hundredths', whyUnique: `Only decimal written to hundredths equal to 0.${d}.` },
          { label: 'C', display: `0.${d}00`, sublabel: 'Thousandths', whyUnique: `Only decimal written to thousandths equal to 0.${d}.` },
          { label: 'D', display: `0.0${d}`, sublabel: 'Check value!', whyUnique: `Only decimal equal to ${d} hundredths instead of ${d} tenths.` },
        ],
        talkQuestions: [
          `Which three decimals represent the exact same point on a number line?`,
          `How many times larger is 0.${d} than 0.0${d}?`,
        ],
        revealAnswer: 'Every decimal A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only tenths notation.',
          'B: Only hundredths notation equal to A.',
          'C: Only thousandths notation equal to A.',
          `D: Only value equal to 0.0${d}.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 2, 7);
      const t = randInt(rng, 3, 7);
      return {
        headline: `Four Rounding Decimals Near ${w}.${t}`,
        stimulus: `Compare ${w}.${t}2, ${w}.${t - 1}5, ${w}.${t - 1}84, and ${w}.${t}6 when rounding to the nearest tenth. Which decimal doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${w}.${t}2`, sublabel: '2 decimals', whyUnique: `Only number that rounds down to ${w}.${t}.` },
          { label: 'B', display: `${w}.${t - 1}5`, sublabel: 'Halfway', whyUnique: `Only number at an exact midpoint ending in 5 (rounds up to ${w}.${t}).` },
          { label: 'C', display: `${w}.${t - 1}84`, sublabel: '3 decimals', whyUnique: `Only 3-decimal-place number (thousandths, rounds up to ${w}.${t}).` },
          { label: 'D', display: `${w}.${t}6`, sublabel: 'Check round!', whyUnique: `Only number that rounds up to ${w}.${t + 1} instead of ${w}.${t}.` },
        ],
        talkQuestions: [
          `Which three numbers all round to ${w}.${t} (nearest tenth)?`,
          'Which number sits exactly halfway between two tenths?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only number rounding down to ${w}.${t}.`,
          'B: Only exact midpoint ending in 5.',
          'C: Only thousandths-place number.',
          `D: Only number rounding to ${w}.${t + 1}.`,
        ],
      };
    },
  ],
};

const G5_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const inputs = ['4.75', '0.62', '12.4', '3.08', '82.5', '0.45', '19.3'] as const;
      const input = pick(rng, inputs);
      const op = rng() < 0.5 ? 'mul' : 'div';
      const exp = randInt(rng, 1, 3);
      const sol = shiftByPowerOfTen(input, op, exp);
      const sym = op === 'mul' ? '×' : '÷';
      return {
        headline: `Power-of-10 Shift: ${input} ${sym} ${sol.powerSymbol}`,
        stimulus: `Solve ${input} ${sym} ${sol.powerSymbol} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${input} ${sym} ${sol.powerSymbol} = ?`,
          note: `${sol.powerSymbol} = ${sol.powerValueStr}`,
        },
        talkQuestions: [
          `How many places do the digits shift for ${sol.powerSymbol}?`,
          `Which direction do the digits move when ${op === 'mul' ? 'multiplying' : 'dividing'}?`,
        ],
        revealAnswer: sol.result,
        revealStrategies: [
          sol.narration,
          `${sol.powerSymbol} = ${sol.powerValueStr}, so shift ${exp} place${exp === 1 ? '' : 's'} ${op === 'mul' ? 'left' : 'right'} to get ${sol.result}.`,
        ],
      };
    },
    (rng) => {
      const pairs = [
        { aN: 1, aD: 2, bN: 1, bD: 4, lcd: 4, sumN: 3 },
        { aN: 1, aD: 2, bN: 1, bD: 3, lcd: 6, sumN: 5 },
        { aN: 1, aD: 2, bN: 1, bD: 6, lcd: 6, sumN: 4 },
        { aN: 1, aD: 3, bN: 1, bD: 6, lcd: 6, sumN: 3 },
        { aN: 1, aD: 4, bN: 1, bD: 8, lcd: 8, sumN: 3 },
        { aN: 2, aD: 3, bN: 1, bD: 6, lcd: 6, sumN: 5 },
      ] as const;
      const p = pick(rng, pairs);
      const simp = simplifyFrac(p.sumN, p.lcd);
      const ans = `${simp.num}/${simp.den}`;
      return {
        headline: `Unlike Fractions: ${p.aN}/${p.aD} + ${p.bN}/${p.bD}`,
        stimulus: `Add ${p.aN}/${p.aD} + ${p.bN}/${p.bD} mentally using a common denominator.`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${p.aN}/${p.aD}`, num: p.aN, den: p.aD, tone: 'indigo' },
            { label: `${p.bN}/${p.bD}`, num: p.bN, den: p.bD, tone: 'amber' },
            { label: `?/${p.lcd} total`, num: p.sumN, den: p.lcd, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          `What common denominator works for ${denWord(p.aD)} and ${denWord(p.bD)}?`,
          `How many ${denWord(p.lcd)} is ${p.aN}/${p.aD} equal to?`,
        ],
        revealAnswer: ans === `${p.sumN}/${p.lcd}` ? ans : `${p.sumN}/${p.lcd} (or ${ans})`,
        revealStrategies: [
          `Convert to ${denWord(p.lcd)}: ${(p.aN * p.lcd) / p.aD}/${p.lcd} + ${(p.bN * p.lcd) / p.bD}/${p.lcd} = ${p.sumN}/${p.lcd}.`,
          `Rename the larger-unit fraction so both bars use identical 1/${p.lcd} pieces.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const base = pick(rng, ['3.5', '4.2', '6.8', '1.25', '7.4'] as const);
      const k = pick(rng, [2, 3, 4] as const);
      const info = getPowerOfTenInfo(k);
      const sol = shiftByPowerOfTen(base, 'mul', k);
      const wrongScaled = Number.parseInt(base.replace('.', ''), 10) * k;
      const decPlaces = (base.split('.')[1] ?? '').length;
      const wrongStr =
        decPlaces === 1
          ? `${Math.floor(wrongScaled)}0`.replace(/^(\d+)(\d)$/, '$1.$2')
          : `${wrongScaled}`;
      const wrongDisplay =
        decPlaces === 1
          ? String(Number.parseInt(base.replace('.', ''), 10) * k)
          : String((Number.parseInt(base.replace('.', ''), 10) * k) / 10);
      void wrongStr;
      return {
        headline: `Exponent Trap: ${base} × ${info.symbol}`,
        stimulus: `${student} evaluated ${base} × ${info.symbol} by multiplying ${base} × ${10 * k} = ${wrongDisplay}. Spot the exponent error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${base} × ${info.symbol} = ${wrongDisplay}`,
          steps: [`Thought ${info.symbol} = 10 × ${k} = ${10 * k}`, `Computed ${base} × ${10 * k} = ${wrongDisplay}`],
        },
        talkQuestions: [
          `What does the exponent ${k} in ${info.symbol} actually mean?`,
          `How many times do we multiply 10 by itself?`,
        ],
        revealAnswer: `${sol.result} (${info.symbol} means ${info.expanded} = ${info.valueStr}, not 10 × ${k} = ${10 * k}).`,
        revealStrategies: [
          `Shift digits ${k} places left: ${base} × ${info.valueStr} = ${sol.result}.`,
          `An exponent tells how many factors of 10 to multiply together, not what to multiply 10 by.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aT = randInt(rng, 2, 8);
      const bT = randInt(rng, 2, 8);
      const prodH = aT * bT;
      const trueStr = formatHundredths(prodH);
      const wrongStr = prodH >= 10 ? `${Math.floor(prodH / 10)}.${prodH % 10}` : `0.${prodH}`;
      const finalWrong = prodH >= 10 ? wrongStr : `0.${prodH} (tenths)`;
      return {
        headline: `Tenths × Tenths: 0.${aT} × 0.${bT}`,
        stimulus: `${student} multiplied 0.${aT} × 0.${bT} and wrote "${finalWrong}." Use the 10×10 grid to fix the decimal place!`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: prodH,
          mode: 'combine',
          caption: `0.${aT} × 0.${bT} covers ${prodH} out of 100 squares`,
        },
        talkQuestions: [
          `Look at the shaded squares: is ${prodH} out of 100 squares more or less than 1 whole?`,
          'What is tenths × tenths: tenths or hundredths?',
        ],
        revealAnswer: `${trueStr} (${prodH} hundredths, not tenths).`,
        revealStrategies: [
          `Tenths × tenths produces hundredths: 0.${aT} × 0.${bT} = ${prodH} hundredths = ${trueStr}.`,
          `Estimate: both factors are less than 1, so their product must be smaller than either factor (${trueStr} < 0.${aT}).`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const sets = [
        { base: 36, div: 4 },
        { base: 48, div: 6 },
        { base: 54, div: 9 },
        { base: 63, div: 9 },
        { base: 72, div: 8 },
        { base: 56, div: 7 },
      ] as const;
      const s = pick(rng, sets);
      const q = s.base / s.div;
      const row2Div = `${Math.floor(s.base / 10)}.${s.base % 10}`;
      const row3Div = `0.${s.base}`;
      const row2Q = `0.${q}`;
      const row3Q = `0.0${q}`;
      return {
        headline: `Scaled Decimal Division (÷ ${s.div})`,
        stimulus: `Look down this division pattern for ÷ ${s.div}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Dividend Shift', 'Quotient'],
          rows: [
            [`${s.base} ÷ ${s.div}`, 'Whole', String(q)],
            [`${row2Div} ÷ ${s.div}`, '÷ 10', row2Q],
            [`${row3Div} ÷ ${s.div}`, '÷ 100', '?'],
          ],
        },
        talkQuestions: [
          'What happens to the quotient each time the dividend is divided by 10?',
          'What quotient belongs in the ? cell?',
        ],
        revealAnswer: `${row3Q}; dividing the dividend by 10 divides the quotient by 10.`,
        revealStrategies: [
          `${s.base} hundredths ÷ ${s.div} = ${q} hundredths = ${row3Q}.`,
          `Check with multiplication: ${s.div} × ${row3Q} = ${row3Div}.`,
        ],
      };
    },
    (rng) => {
      const pairs = [
        { aN: 1, aD: 2, bN: 1, bD: 3, lcd: 6, sumN: 5, diffN: 1 },
        { aN: 1, aD: 3, bN: 1, bD: 4, lcd: 12, sumN: 7, diffN: 1 },
        { aN: 1, aD: 4, bN: 1, bD: 5, lcd: 20, sumN: 9, diffN: 1 },
        { aN: 2, aD: 3, bN: 1, bD: 4, lcd: 12, sumN: 11, diffN: 5 },
      ] as const;
      const p = pick(rng, pairs);
      return {
        headline: `Sum & Difference of ${p.aN}/${p.aD} and ${p.bN}/${p.bD}`,
        stimulus: `How can one common denominator solve BOTH ${p.aN}/${p.aD} + ${p.bN}/${p.bD} and ${p.aN}/${p.aD} − ${p.bN}/${p.bD}?`,
        visual: {
          kind: 'equation-card',
          expression: `${p.aN}/${p.aD} ± ${p.bN}/${p.bD}`,
          note: `Common denominator = ${p.lcd}`,
        },
        talkQuestions: [
          `What are both fractions when renamed as ${denWord(p.lcd)}?`,
          'Once renamed, how easy are the sum and difference?',
        ],
        revealAnswer: `Sum: ${p.sumN}/${p.lcd}; Difference: ${p.diffN}/${p.lcd}.`,
        revealStrategies: [
          `Rename to ${denWord(p.lcd)}, then add (${p.sumN}/${p.lcd}) and subtract (${p.diffN}/${p.lcd}).`,
          `Finding the common denominator ${p.lcd} once solves both operations.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const k = pick(rng, [2, 3, 4, 5] as const);
      const info = getPowerOfTenInfo(k);
      const repeated = info.expanded;
      return {
        headline: `Four Forms Around ${info.symbol}`,
        stimulus: `Compare ${info.symbol}, ${info.valueStr}, ${repeated}, and 10 × ${k}. Which power-of-10 card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: info.symbol, sublabel: 'Exponent', whyUnique: 'Only card written in exponent form.' },
          { label: 'B', display: info.valueStr, sublabel: 'Standard', whyUnique: 'Only card written in standard form.' },
          { label: 'C', display: repeated, sublabel: 'Expanded', whyUnique: 'Only card written as repeated multiplication of 10s.' },
          { label: 'D', display: `10 × ${k}`, sublabel: 'Check value!', whyUnique: `Only card equal to ${10 * k} instead of ${info.valueStr}.` },
        ],
        talkQuestions: [
          `Which three cards equal ${info.valueStr}?`,
          `Why is 10 × ${k} NOT equal to ${info.symbol}?`,
        ],
        revealAnswer: 'Every card A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only exponent form.',
          'B: Only standard form.',
          'C: Only expanded product of 10s.',
          `D: Only value equal to ${10 * k}.`,
        ],
      };
    },
    (rng) => {
      const sets = [
        { frac: '1/4', dec: '0.25', frac100: '25/100', trap: '0.4' },
        { frac: '1/2', dec: '0.5', frac100: '50/100', trap: '0.2' },
        { frac: '3/4', dec: '0.75', frac100: '75/100', trap: '0.34' },
        { frac: '1/5', dec: '0.2', frac100: '20/100', trap: '0.15' },
        { frac: '2/5', dec: '0.4', frac100: '40/100', trap: '0.25' },
        { frac: '3/5', dec: '0.6', frac100: '60/100', trap: '0.35' },
        { frac: '4/5', dec: '0.8', frac100: '80/100', trap: '0.45' },
        { frac: '3/10', dec: '0.3', frac100: '30/100', trap: '0.03' },
        { frac: '7/10', dec: '0.7', frac100: '70/100', trap: '0.07' },
      ] as const;
      const s = pick(rng, sets);
      return {
        headline: `Four Fraction & Decimal Cards (${s.frac})`,
        stimulus: `Compare ${s.frac}, ${s.dec}, ${s.frac100}, and ${s.trap}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: s.frac, sublabel: 'Simplified', whyUnique: 'Only value written as a simplified fraction.' },
          { label: 'B', display: s.dec, sublabel: 'Decimal', whyUnique: `Only decimal equivalent to ${s.frac}.` },
          { label: 'C', display: s.frac100, sublabel: 'Over 100', whyUnique: 'Only fraction written with denominator 100.' },
          { label: 'D', display: s.trap, sublabel: 'Check value!', whyUnique: `Only value NOT equal to ${s.frac}.` },
        ],
        talkQuestions: [
          `Which three cards all represent the exact same value (${s.frac})?`,
          `Why is ${s.trap} a common mistake for ${s.frac}?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only simplified fraction.',
          `B: Only decimal equal to ${s.frac}.`,
          'C: Only denominator-100 fraction.',
          `D: Only non-equivalent value (${s.trap}).`,
        ],
      };
    },
  ],
};

const G5_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const isHoriz = rng() < 0.5;
      const c = randInt(rng, 2, 8);
      const p1 = randInt(rng, 1, 4);
      const p2 = randInt(rng, p1 + 3, 9);
      const ptA = isHoriz ? { x: p1, y: c } : { x: c, y: p1 };
      const ptB = isHoriz ? { x: p2, y: c } : { x: c, y: p2 };
      const dist = p2 - p1;
      return {
        headline: `Grid Distance: (${ptA.x}, ${ptA.y}) to (${ptB.x}, ${ptB.y})`,
        stimulus: `How many units apart are A(${ptA.x}, ${ptA.y}) and B(${ptB.x}, ${ptB.y}) on this coordinate grid?`,
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: ptA.x, y: ptA.y, label: `A(${ptA.x},${ptA.y})` },
            { x: ptB.x, y: ptB.y, label: `B(${ptB.x},${ptB.y})` },
          ],
        },
        talkQuestions: [
          'Which coordinate stays the same for both points, and which changes?',
          'How does subtracting the changing coordinates give the exact grid distance?',
        ],
        revealAnswer: `${dist} units`,
        revealStrategies: [
          `${isHoriz ? 'Horizontal' : 'Vertical'} distance: ${p2} − ${p1} = ${dist} units.`,
          `Count grid steps along the ${isHoriz ? 'x-axis' : 'y-axis'} from ${p1} to ${p2}: ${dist} steps.`,
        ],
      };
    },
    (rng) => {
      const stepX = randInt(rng, 2, 4);
      const stepY = randInt(rng, 5, 9);
      const x4 = stepX * 4;
      const y4 = stepY * 4;
      return {
        headline: `Two-Rule Pattern: +${stepX} and +${stepY}`,
        stimulus: `Rule X starts at 0 and adds ${stepX}. Rule Y starts at 0 and adds ${stepY}. What is the 4th nonzero ordered pair (Step 4)?`,
        visual: {
          kind: 'equation-card',
          expression: `(0,0), (${stepX},${stepY}), (${2 * stepX},${2 * stepY}), (${3 * stepX},${3 * stepY}), ?`,
          note: `Add +${stepX} to x and +${stepY} to y`,
        },
        talkQuestions: [
          `What is ${3 * stepX} + ${stepX}? What is ${3 * stepY} + ${stepY}?`,
          'How does each y-coordinate compare to its x-coordinate?',
        ],
        revealAnswer: `(${x4}, ${y4})`,
        revealStrategies: [
          `Add +${stepX} to ${3 * stepX} → ${x4}; add +${stepY} to ${3 * stepY} → ${y4} → (${x4}, ${y4}).`,
          `Or multiply Step 4 directly by each rule: (4 × ${stepX}, 4 × ${stepY}) = (${x4}, ${y4}).`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const x = randInt(rng, 1, 4);
      const y = randInt(rng, 6, 9);
      return {
        headline: `Ordered Pair Swap: Target (${x}, ${y})`,
        stimulus: `${student} tried to plot (${x}, ${y}) and placed the point shown on the grid. What went wrong?`,
        visual: {
          kind: 'coordinate-mini',
          points: [{ x: y, y: x, label: `Plotted (${y},${x})` }],
        },
        talkQuestions: [
          `Did ${student} move ${x} along the x-axis or ${y} along the x-axis?`,
          'Which direction do we move first in (x, y)?',
        ],
        revealAnswer: `Move ${x} right (x-axis) then ${y} up (y-axis) — ${student} plotted (${y}, ${x}) instead of (${x}, ${y}).`,
        revealStrategies: [
          `In (x, y), x goes across right (${x}) first, then y goes up (${y}).`,
          'Think: walk across the hallway first (x), then ride the elevator up (y).',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const x0 = randInt(rng, 1, 3);
      const y0 = randInt(rng, 1, 3);
      const w = randInt(rng, 3, 6);
      let h = randInt(rng, 3, 6);
      if (h === w) h = w === 6 ? 4 : w + 1;
      const wrongX = x0 + 1;
      const trueY = y0 + h;
      return {
        headline: `Missing Corner of a ${w} × ${h} Rectangle`,
        stimulus: `Three corners of a rectangle are (${x0}, ${y0}), (${x0 + w}, ${y0}), and (${x0 + w}, ${trueY}). ${student} guessed (${wrongX}, ${trueY}). Fix it!`,
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: x0, y: y0, label: `(${x0},${y0})` },
            { x: x0 + w, y: y0, label: `(${x0 + w},${y0})` },
            { x: x0 + w, y: trueY, label: `(${x0 + w},${trueY})` },
          ],
        },
        talkQuestions: [
          `What x-coordinate lines up vertically above (${x0}, ${y0})?`,
          `What y-coordinate lines up horizontally across from (${x0 + w}, ${trueY})?`,
        ],
        revealAnswer: `(${x0}, ${trueY}), not (${wrongX}, ${trueY}).`,
        revealStrategies: [
          `Match x = ${x0} with (${x0}, ${y0}) and y = ${trueY} with (${x0 + w}, ${trueY}) → (${x0}, ${trueY}).`,
          `Opposite sides of a rectangle have equal lengths and parallel alignments.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const stepX = randInt(rng, 2, 4);
      const mult = randInt(rng, 2, 5);
      const stepY = stepX * mult;
      return {
        headline: `Rule A (+${stepX}) and Rule B (+${stepY}) Table`,
        stimulus: `Study this table of Rule A (add ${stepX}) and Rule B (add ${stepY}), both starting at 0.`,
        visual: {
          kind: 'data-table',
          headers: ['Step', 'Rule A (x)', 'Rule B (y)', 'Ordered Pair'],
          rows: [
            ['Start', '0', '0', '(0, 0)'],
            ['Step 1', String(stepX), String(stepY), `(${stepX}, ${stepY})`],
            ['Step 2', String(2 * stepX), String(2 * stepY), `(${2 * stepX}, ${2 * stepY})`],
            ['Step 3', String(3 * stepX), '?', `(${3 * stepX}, ?)`],
          ],
        },
        talkQuestions: [
          'How many times as large as x is y in every row?',
          'If you plot these pairs on a coordinate grid, what shape will they lie on?',
        ],
        revealAnswer: `Step 3 is (${3 * stepX}, ${3 * stepY}); y is always ${mult} × x, forming a straight line.`,
        revealStrategies: [
          `Rule B adds ${stepY}: ${2 * stepY} + ${stepY} = ${3 * stepY} (and ${mult} × ${3 * stepX} = ${3 * stepY}).`,
          'Constant ratio between x and y keeps every point on a straight ray from (0, 0).',
        ],
      };
    },
    (rng) => {
      const xL = randInt(rng, 1, 3);
      const w = pick(rng, [4, 6] as const);
      const yB = randInt(rng, 1, 3);
      const h = randInt(rng, 4, 6);
      const xMid = xL + w / 2;
      return {
        headline: `Triangle With Base ${w} on the Grid`,
        stimulus: `Look at the three plotted vertices A(${xL}, ${yB}), B(${xL + w}, ${yB}), and C(${xMid}, ${yB + h}). What do you notice and wonder?`,
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: xL, y: yB, label: `A(${xL},${yB})` },
            { x: xL + w, y: yB, label: `B(${xL + w},${yB})` },
            { x: xMid, y: yB + h, label: `C(${xMid},${yB + h})` },
          ],
        },
        talkQuestions: [
          'How long is the horizontal bottom side AB?',
          `Where does x = ${xMid} sit between x = ${xL} and x = ${xL + w}?`,
        ],
        revealAnswer: `Base AB is ${w} units long, and C(${xMid}, ${yB + h}) sits right above the midpoint x = ${xMid}.`,
        revealStrategies: [
          `${xL + w} − ${xL} = ${w} units; midpoint x = (${xL} + ${xL + w}) ÷ 2 = ${xMid}.`,
          'Because C is centered above AB, sides AC and BC have equal length.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 2, 4);
      const dx = b + 1;
      const dy = 2 * dx <= 10 ? 2 * dx : dx + 2;
      return {
        headline: `Four Ordered Pairs Around Axes & (${b}, ${b})`,
        stimulus: `Compare the ordered pairs (0, ${a}), (${a}, 0), (${b}, ${b}), and (${dx}, ${dy}). Which ordered pair doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `(0, ${a})`, sublabel: 'y-axis', whyUnique: 'Only point sitting on the vertical y-axis (x = 0).' },
          { label: 'B', display: `(${a}, 0)`, sublabel: 'x-axis', whyUnique: 'Only point sitting on the horizontal x-axis (y = 0).' },
          { label: 'C', display: `(${b}, ${b})`, sublabel: 'Equal x & y', whyUnique: 'Only point where x equals y.' },
          { label: 'D', display: `(${dx}, ${dy})`, sublabel: 'Distinct', whyUnique: 'Only point with two distinct nonzero coordinates.' },
        ],
        talkQuestions: [
          'Which two points lie directly on an axis?',
          'Which points have two nonzero coordinates?',
        ],
        revealAnswer: 'Every point A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only point on the y-axis.',
          'B: Only point on the x-axis.',
          'C: Only point with x = y.',
          'D: Only point with two distinct nonzero coordinates.',
        ],
      };
    },
    (rng) => {
      const m = pick(rng, [2, 3, 4, 5, 6] as const);
      const evenMult = m === 2 ? 3 : 2;
      return {
        headline: `Four Coordinate Patterns (×${m} and +${m})`,
        stimulus: `Compare these four coordinate patterns (y = ${m}x, y = ${evenMult}x, y = x + ${m}, and y = x). Which pattern doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `(1, ${m}), (2, ${2 * m}), (3, ${3 * m})`, sublabel: `y = ${m}x`, whyUnique: `Only multiplicative pattern where y = ${m}x.` },
          {
            label: 'B',
            display: `(2, ${2 * evenMult}), (4, ${4 * evenMult}), (6, ${6 * evenMult})`,
            sublabel: `y = ${evenMult}x`,
            whyUnique: 'Only pattern where every x and y coordinate is even.',
          },
          { label: 'C', display: `(1, ${m + 1}), (2, ${m + 2}), (3, ${m + 3})`, sublabel: `y = x + ${m}`, whyUnique: `Only additive pattern (y = x + ${m}).` },
          { label: 'D', display: '(0, 0), (1, 1), (2, 2)', sublabel: 'y = x', whyUnique: 'Only pattern starting at the origin (0, 0) with x = y.' },
        ],
        talkQuestions: [
          'Test the rule connecting x to y in each pattern!',
          `Which card adds ${m} to x instead of multiplying x?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only multiplicative pattern ×${m}.`,
          'B: Only pattern with exclusively even coordinates.',
          `C: Only additive rule (x + ${m}).`,
          'D: Only pattern starting at (0, 0) with x = y.',
        ],
      };
    },
  ],
};

// ============================================================================
// REGISTRY & INVARIANT GUARDRAILS
// ============================================================================

const TEMPLATES_BY_KEY: Record<`${WarmUpGrade}-${WarmUpUnitNumber}`, Record<WarmUpRoutine, readonly PromptTemplateFn[]>> = {
  '3-1': G3_U1_TEMPLATES,
  '3-2': G3_U2_TEMPLATES,
  '3-3': G3_U3_TEMPLATES,
  '3-4': G3_U4_TEMPLATES,
  '3-5': G3_U5_TEMPLATES,
  '3-6': G3_U6_TEMPLATES,
  '3-7': G3_U7_TEMPLATES,
  '4-1': G4_U1_TEMPLATES,
  '4-2': G4_U2_TEMPLATES,
  '4-3': G4_U3_TEMPLATES,
  '4-4': G4_U4_TEMPLATES,
  '4-5': G4_U5_TEMPLATES,
  '4-6': G4_U6_TEMPLATES,
  '4-7': G4_U7_TEMPLATES,
  '5-1': G5_U1_TEMPLATES,
  '5-2': G5_U2_TEMPLATES,
  '5-3': G5_U3_TEMPLATES,
  '5-4': G5_U4_TEMPLATES,
  '5-5': G5_U5_TEMPLATES,
  '5-6': G5_U6_TEMPLATES,
  '5-7': G5_U7_TEMPLATES,
};

const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;
const BAD_TEXT_TOKENS = /\bNaN\b|\bundefined\b/;

function isCleanText(s: string): boolean {
  return s.trim().length > 0 && !BAD_TEXT_TOKENS.test(s) && !FORBIDDEN_AI_WORDS.test(s);
}

function validateVisualInvariants(visual: WarmUpVisual | undefined, prompt: WarmUpPrompt): boolean {
  if (!visual) return true;

  if (visual.kind === 'equation-card') {
    if (!isCleanText(visual.expression)) return false;
    if (visual.expression.includes(prompt.revealAnswer)) return false;
    if (visual.note && (!isCleanText(visual.note) || visual.note.includes(prompt.revealAnswer))) return false;
    return true;
  }

  if (visual.kind === 'student-work') {
    if (!isCleanText(visual.studentName) || !isCleanText(visual.claim) || visual.steps.length === 0) return false;
    if (visual.claim === prompt.revealAnswer) return false;
    return visual.steps.every((st) => isCleanText(st));
  }

  if (visual.kind === 'array') {
    if (visual.rows < 2 || visual.rows > 9 || visual.cols < 2 || visual.cols > 10) return false;
    if (visual.splitCol !== undefined && (visual.splitCol < 1 || visual.splitCol >= visual.cols)) return false;
    if (visual.caption && (!isCleanText(visual.caption) || visual.caption.includes(prompt.revealAnswer))) return false;
    return true;
  }

  if (visual.kind === 'number-line') {
    if (!(visual.min < visual.max)) return false;
    const span = visual.max - visual.min;
    const sorted = [...visual.markers].sort((a, b) => a.pos - b.pos);
    for (let i = 0; i < sorted.length; i += 1) {
      const m = sorted[i];
      if (m.pos < visual.min || m.pos > visual.max) return false;
      if (BAD_TEXT_TOKENS.test(m.label) || FORBIDDEN_AI_WORDS.test(m.label)) return false;
      if (m.label && m.label.includes(prompt.revealAnswer)) return false;
      if (i > 0 && sorted[i].pos - sorted[i - 1].pos < span * 0.08 - 1e-9) return false;
    }
    return true;
  }

  if (visual.kind === 'fraction-bars') {
    if (visual.bars.length === 0) return false;
    for (const bar of visual.bars) {
      if (!isCleanText(bar.label)) return false;
      if (bar.den < 2 || bar.den > 24) return false;
      const totalUnits = Math.ceil(Math.max(bar.den, bar.num) / bar.den);
      if (totalUnits * bar.den > 24) return false;
      if (bar.label.includes('?') && !bar.hideCountBeforeReveal) return false;
      if (bar.label.includes(prompt.revealAnswer)) return false;
    }
    return true;
  }

  if (visual.kind === 'decimal-grid') {
    if (visual.shadedHundredths < 1 || visual.shadedHundredths > 100) return false;
    if (visual.mode === 'compare') {
      if (
        visual.secondaryHundredths === undefined ||
        visual.secondaryHundredths < 1 ||
        visual.secondaryHundredths > 100 ||
        visual.secondaryHundredths === visual.shadedHundredths
      ) {
        return false;
      }
    } else if (visual.shadedHundredths + (visual.secondaryHundredths ?? 0) > 100) {
      return false;
    }
    if (visual.caption && (!isCleanText(visual.caption) || visual.caption.includes(prompt.revealAnswer))) return false;
    return true;
  }

  if (visual.kind === 'data-table') {
    if (visual.headers.length === 0 || new Set(visual.headers).size !== visual.headers.length) return false;
    if (!visual.headers.every((h) => isCleanText(h))) return false;
    for (const row of visual.rows) {
      if (row.length !== visual.headers.length) return false;
      for (const cell of row) {
        if (!isCleanText(cell) || cell.includes(prompt.revealAnswer)) return false;
      }
    }
    return true;
  }

  if (visual.kind === 'prism-dims') {
    if (
      !Number.isInteger(visual.l) ||
      !Number.isInteger(visual.w) ||
      !Number.isInteger(visual.h) ||
      visual.l < 1 ||
      visual.l > 12 ||
      visual.w < 1 ||
      visual.w > 12 ||
      visual.h < 1 ||
      visual.h > 12
    ) {
      return false;
    }
    return isCleanText(visual.unit);
  }

  if (visual.kind === 'coordinate-mini') {
    for (let i = 0; i < visual.points.length; i += 1) {
      const p = visual.points[i];
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.x > 10 || p.y < 0 || p.y > 10) {
        return false;
      }
      if (!isCleanText(p.label) || p.label.includes(prompt.revealAnswer)) return false;
      for (let j = i + 1; j < visual.points.length; j += 1) {
        const q = visual.points[j];
        if (Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) < 2) return false;
      }
    }
    return true;
  }

  // angle-sketch
  if (visual.degA < 20 || visual.degA > 155) return false;
  if (!visual.labelA || !isCleanText(visual.labelA) || visual.labelA.includes(prompt.revealAnswer)) return false;
  if (visual.degB !== undefined) {
    if (!((visual.degB >= 20 && visual.degB <= 165) || visual.degB === 180)) return false;
    if (Math.abs(visual.degA - visual.degB) < 25) return false;
    if (!visual.labelB || !isCleanText(visual.labelB) || visual.labelB.includes(prompt.revealAnswer)) return false;
  }
  return true;
}

function isValidGeneratedPrompt(prompt: WarmUpPrompt): boolean {
  if (
    !isCleanText(prompt.standard) ||
    !isCleanText(prompt.unitTitle) ||
    !isCleanText(prompt.headline) ||
    !isCleanText(prompt.stimulus) ||
    !isCleanText(prompt.revealAnswer)
  ) {
    return false;
  }

  if (prompt.talkQuestions.length < 2 || prompt.revealStrategies.length < 2) return false;
  if (prompt.headline.includes(prompt.revealAnswer) || prompt.stimulus.includes(prompt.revealAnswer)) return false;

  for (const q of prompt.talkQuestions) {
    if (!isCleanText(q) || q.includes(prompt.revealAnswer)) return false;
  }
  for (const s of prompt.revealStrategies) {
    if (!isCleanText(s)) return false;
  }

  if (prompt.routine === 'wodb') {
    if (!prompt.wodbItems || prompt.wodbItems.length !== 4) return false;
    const labels = prompt.wodbItems.map((i) => i.label);
    if (labels.join(',') !== 'A,B,C,D') return false;
    const displays = new Set<string>();
    const reasons = new Set<string>();
    for (const item of prompt.wodbItems) {
      if (!isCleanText(item.display) || !isCleanText(item.whyUnique)) return false;
      if (item.sublabel && !isCleanText(item.sublabel)) return false;
      if (prompt.headline.includes(item.whyUnique) || prompt.stimulus.includes(item.whyUnique)) return false;
      if (prompt.talkQuestions.some((q) => q.includes(item.whyUnique))) return false;
      displays.add(item.display.trim());
      reasons.add(item.whyUnique.trim());
    }
    if (displays.size !== 4 || reasons.size !== 4) return false;
  } else if (prompt.wodbItems !== undefined) {
    return false;
  }

  return validateVisualInvariants(prompt.visual, prompt);
}

export function generateWarmUpBatch(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  seed: number,
  options?: GenerateWarmUpBatchOptions
): readonly WarmUpPrompt[] {
  const normalizedSeed =
    Number.isFinite(seed) && Math.floor(seed) > 0 ? Math.min(999_999_999, Math.floor(seed)) : 1;
  const rawCount = options?.count ?? WARM_UP_BATCH_SIZE;
  const count = Math.max(
    1,
    Math.min(4, Number.isFinite(rawCount) ? Math.floor(rawCount) : WARM_UP_BATCH_SIZE)
  );

  const key: `${WarmUpGrade}-${WarmUpUnitNumber}` = `${grade}-${unitNumber}`;
  const meta = UNIT_META_BY_KEY[key];
  const templates = TEMPLATES_BY_KEY[key][routine];
  const rng = mulberry32(
    (normalizedSeed ^ (grade * 1_000_003) ^ (unitNumber * 100_003) ^ hashRoutine(routine)) >>> 0
  );

  const usedHeadlines = new Set((options?.excludeHeadlines ?? []).map((h) => h.trim()));
  const usedStimuli = new Set((options?.excludeStimuli ?? []).map((s) => s.trim()));
  const results: WarmUpPrompt[] = [];

  for (let variationIndex = 0; variationIndex < count; variationIndex += 1) {
    let chosen: WarmUpPrompt | null = null;
    let fallback: WarmUpPrompt | null = null;

    for (let attempt = 0; attempt < 48; attempt += 1) {
      const templateIdx =
        attempt < 24
          ? variationIndex % templates.length
          : (variationIndex + attempt) % templates.length;
      const content = templates[templateIdx](rng);
      const candidate: WarmUpPrompt = {
        id: `g${grade}-u${unitNumber}-${routine}-b${normalizedSeed}-${variationIndex}`,
        grade,
        unitNumber,
        routine,
        variationIndex,
        standard: meta.standard,
        unitTitle: meta.unitTitle,
        ...content,
      };

      if (!isValidGeneratedPrompt(candidate)) continue;
      if (!fallback) fallback = candidate;

      const hKey = candidate.headline.trim();
      const sKey = candidate.stimulus.trim();
      if (!usedHeadlines.has(hKey) && !usedStimuli.has(sKey)) {
        chosen = candidate;
        break;
      }
    }

    if (!chosen) {
      const base =
        fallback ??
        (() => {
          const content = templates[variationIndex % templates.length](rng);
          return {
            id: `g${grade}-u${unitNumber}-${routine}-b${normalizedSeed}-${variationIndex}`,
            grade,
            unitNumber,
            routine,
            variationIndex,
            standard: meta.standard,
            unitTitle: meta.unitTitle,
            ...content,
          };
        })();
      const suffix = ` (Set ${variationIndex + 1})`;
      chosen = {
        ...base,
        headline: usedHeadlines.has(base.headline.trim()) ? `${base.headline}${suffix}` : base.headline,
        stimulus: usedStimuli.has(base.stimulus.trim()) ? `${base.stimulus}${suffix}` : base.stimulus,
      };
    }

    usedHeadlines.add(chosen.headline.trim());
    usedStimuli.add(chosen.stimulus.trim());
    results.push(chosen);
  }

  return results;
}

export function getWarmUpBatchPrompts(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  batchSeed = 0
): readonly WarmUpPrompt[] {
  if (!Number.isFinite(batchSeed) || batchSeed <= 0) {
    return getWarmUpPrompts(grade, unitNumber, routine);
  }
  return generateWarmUpBatch(grade, unitNumber, routine, batchSeed);
}

export function getWarmUpBatchPrompt(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  variationIndex = 0,
  batchSeed = 0
): WarmUpPrompt {
  const list = getWarmUpBatchPrompts(grade, unitNumber, routine, batchSeed);
  const safeIndex = Number.isFinite(variationIndex) ? Math.floor(variationIndex) : 0;
  const wrappedIdx =
    list.length > 0 ? ((safeIndex % list.length) + list.length) % list.length : 0;
  return list[wrappedIdx];
}

export function pickNextWarmUpSeed(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  currentSeed: number,
  currentPrompts?: readonly WarmUpPrompt[]
): number {
  const currentStimuli = new Set((currentPrompts ?? []).map((p) => p.stimulus.trim()));
  const currentTuples = new Set(
    (currentPrompts ?? []).map((p) => `${p.headline.trim()}\0${p.stimulus.trim()}`)
  );

  let bestSeed = 0;
  let bestOverlap = Number.POSITIVE_INFINITY;
  const triedSeeds = new Set<number>([currentSeed]);
  let lastSeed = randomWarmUpSeed();

  for (let attempt = 0; attempt < 48; attempt += 1) {
    let candidateSeed =
      attempt < 24
        ? randomWarmUpSeed()
        : 100_000 + ((lastSeed - 100_000 + 7919) % 900_000);
    while (triedSeeds.has(candidateSeed)) {
      candidateSeed = candidateSeed >= 999_999 ? 100_000 : candidateSeed + 1;
    }
    triedSeeds.add(candidateSeed);
    lastSeed = candidateSeed;

    if (!currentPrompts || currentPrompts.length === 0) {
      return candidateSeed;
    }

    const batch = generateWarmUpBatch(grade, unitNumber, routine, candidateSeed);
    let overlap = 0;
    for (const p of batch) {
      const sKey = p.stimulus.trim();
      const tKey = `${p.headline.trim()}\0${sKey}`;
      if (currentStimuli.has(sKey) || currentTuples.has(tKey)) {
        overlap += 1;
      }
    }

    if (overlap === 0) {
      return candidateSeed;
    }

    if (overlap < bestOverlap) {
      bestOverlap = overlap;
      bestSeed = candidateSeed;
    }
  }

  return bestSeed || (currentSeed === 100_001 ? 100_002 : 100_001);
}
