import type {
  WarmUpGrade,
  WarmUpPrompt,
  WarmUpRoutine,
  WarmUpUnitNumber,
  WarmUpVisual,
} from '../warmUp.ts';

export const WARM_UP_BATCH_SIZE = 2;

export interface GenerateWarmUpBatchOptions {
  count?: number;
  excludeStimuli?: readonly string[];
  excludeHeadlines?: readonly string[];
}

export interface UnitMeta {
  standard: string;
  unitTitle: string;
}

export const UNIT_META_BY_KEY: Record<`${WarmUpGrade}-${WarmUpUnitNumber}`, UnitMeta> = {
  '0-1': { standard: 'K.CC.A.1–3, K.CC.B.4–5', unitTitle: 'Counting & Subitizing 1–10' },
  '0-2': { standard: 'K.CC.C.6–7', unitTitle: 'Comparing Groups & Numbers 1–10' },
  '0-3': { standard: 'K.G.A.1–3, K.G.B.4–6', unitTitle: 'Flat Shapes All Around Us' },
  '0-4': { standard: 'K.OA.A.1–2', unitTitle: 'Understanding Addition & Subtraction' },
  '0-5': { standard: 'K.OA.A.3–5', unitTitle: 'Composing & Making 10' },
  '0-6': { standard: 'K.NBT.A.1, K.CC.A.1–3', unitTitle: 'Teen Numbers (11–19) & Counting to 20' },
  '0-7': { standard: 'K.G.A.2–3, K.G.B.4, K.MD.A.1–2, K.MD.B.3', unitTitle: 'Solid Shapes & Comparing Size' },
  '1-1': { standard: '1.OA.C.5, 1.OA.C.6, 1.MD.C.4', unitTitle: 'Add, Subtract & Organize Data' },
  '1-2': { standard: '1.OA.A.1–2, 1.OA.B.4, 1.OA.D.7–8', unitTitle: 'Addition & Subtraction Stories' },
  '1-3': { standard: '1.OA.B.3, 1.OA.C.6', unitTitle: 'Add & Subtract Within 20' },
  '1-4': { standard: '1.NBT.A.1, 1.NBT.B.2–3', unitTitle: 'Numbers to 99 & Place Value' },
  '1-5': { standard: '1.NBT.C.4–6', unitTitle: 'Adding Within 100' },
  '1-6': { standard: '1.MD.A.1–2', unitTitle: 'Length Measurement' },
  '1-7': { standard: '1.G.A.1–3, 1.MD.B.3', unitTitle: 'Shapes & Telling Time' },
  '2-1': { standard: '2.OA.A.1, 2.OA.B.2, 2.MD.D.10', unitTitle: 'Add, Subtract & Data' },
  '2-2': { standard: '2.NBT.B.5, 2.OA.A.1', unitTitle: 'Add & Subtract Within 100' },
  '2-3': { standard: '2.MD.A.1–4, 2.MD.B.5, 2.MD.D.9', unitTitle: 'Measuring Length' },
  '2-4': { standard: '2.MD.B.6, 2.NBT.B.5', unitTitle: 'Addition & Subtraction on the Number Line' },
  '2-5': { standard: '2.NBT.A.1–4', unitTitle: 'Numbers to 1,000' },
  '2-6': { standard: '2.G.A.1–3, 2.MD.C.7–8', unitTitle: 'Geometry, Time, and Money' },
  '2-7': { standard: '2.NBT.B.7–9, 2.OA.C.3–4', unitTitle: 'Add & Subtract Within 1,000 & Equal Groups' },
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

export type PromptContent = Omit<
  WarmUpPrompt,
  'id' | 'grade' | 'unitNumber' | 'routine' | 'variationIndex' | 'standard' | 'unitTitle'
>;

export type PromptTemplateFn = (rng: () => number) => PromptContent;

export const STUDENTS = ['Maya', 'Leo', 'Priya', 'Noah', 'Elena', 'Sam', 'Tessa', 'Owen', 'Ava', 'Mateo'] as const;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashRoutine(routine: WarmUpRoutine): number {
  let h = 2166136261;
  for (let i = 0; i < routine.length; i += 1) {
    h ^= routine.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function simplifyFrac(num: number, den: number): { num: number; den: number } {
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

export function formatCommaInt(n: number): string {
  return n.toLocaleString('en-US');
}

export function formatHundredths(scaled: number): string {
  const whole = Math.floor(scaled / 100);
  const frac = scaled % 100;
  const fracStr = frac < 10 ? `0${frac}` : String(frac);
  return `${whole}.${fracStr}`;
}

export function formatHundredthsCompact(scaled: number): string {
  const whole = Math.floor(scaled / 100);
  const frac = scaled % 100;
  if (frac === 0) return String(whole);
  if (frac % 10 === 0) return `${whole}.${frac / 10}`;
  const fracStr = frac < 10 ? `0${frac}` : String(frac);
  return `${whole}.${fracStr}`;
}

export function formatThousandths(scaled: number): string {
  const whole = Math.floor(scaled / 1000);
  const frac = scaled % 1000;
  const fracStr = frac < 10 ? `00${frac}` : frac < 100 ? `0${frac}` : String(frac);
  return `${whole}.${fracStr}`;
}

export function formatTenthsFromWholeAndTenth(whole: number, tenth: number): string {
  return `${whole}.${tenth}`;
}

export function roundIntAt(value: number, place: number): number {
  const rem = value % place;
  const half = place / 2;
  return rem >= half ? value - rem + place : value - rem;
}

export function formatClockTime(hour: number, minute: number): string {
  const h = ((hour - 1) % 12) + 1;
  return `${h}:${minute < 10 ? `0${minute}` : minute}`;
}

export function denWord(d: number): string {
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

export function denSingular(d: number): string {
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

export function formatUnitParts(count: number, den: number): string {
  return count === 1 ? `1 ${denSingular(den)}` : `${count} ${denWord(den)}`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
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


export const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;
export const BAD_TEXT_TOKENS = /\bNaN\b|\bundefined\b/;

export function isCleanText(s: string): boolean {
  return s.trim().length > 0 && !BAD_TEXT_TOKENS.test(s) && !FORBIDDEN_AI_WORDS.test(s);
}

export function validateVisualInvariants(visual: WarmUpVisual | undefined, prompt: WarmUpPrompt): boolean {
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

export function isValidGeneratedPrompt(prompt: WarmUpPrompt): boolean {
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
