import type { ExitTicketGrade, ExitTicketTopic, ExitTicketTopicMeta } from './types.ts';

export const EXIT_TICKET_TOPICS: ExitTicketTopicMeta[] = [
  { id: 'gk-mixed', grade: 0, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All Kindergarten CCSS' },
  { id: 'gk-unit-1', grade: 0, label: 'Unit 1 · Counting & Subitizing 1–10', shortLabel: 'Unit 1', standards: 'K.CC.A.1–3, K.CC.B.4–5' },
  { id: 'gk-unit-2', grade: 0, label: 'Unit 2 · Comparing Groups & Numbers 1–10', shortLabel: 'Unit 2', standards: 'K.CC.C.6–7' },
  { id: 'gk-unit-3', grade: 0, label: 'Unit 3 · Flat Shapes All Around Us', shortLabel: 'Unit 3', standards: 'K.G.A.1–3, K.G.B.4–6' },
  { id: 'gk-unit-4', grade: 0, label: 'Unit 4 · Understanding Addition & Subtraction', shortLabel: 'Unit 4', standards: 'K.OA.A.1–2' },
  { id: 'gk-unit-5', grade: 0, label: 'Unit 5 · Composing & Making 10', shortLabel: 'Unit 5', standards: 'K.OA.A.3–5' },
  { id: 'gk-unit-6', grade: 0, label: 'Unit 6 · Teen Numbers (11–19) & Counting to 20', shortLabel: 'Unit 6', standards: 'K.NBT.A.1, K.CC.A.1–3' },
  { id: 'gk-unit-7', grade: 0, label: 'Unit 7 · Solid Shapes & Comparing Size', shortLabel: 'Unit 7', standards: 'K.G.A.2–3, K.G.B.4, K.MD.A.1–2, K.MD.B.3' },
  { id: 'g1-mixed', grade: 1, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 1st-Grade CCSS' },
  { id: 'g1-unit-1', grade: 1, label: 'Unit 1 · Add, Subtract & Organize Data', shortLabel: 'Unit 1', standards: '1.OA.C.5–6, 1.MD.C.4' },
  { id: 'g1-unit-2', grade: 1, label: 'Unit 2 · Addition & Subtraction Stories', shortLabel: 'Unit 2', standards: '1.OA.A.1–2, 1.OA.B.4, 1.OA.D.7–8' },
  { id: 'g1-unit-3', grade: 1, label: 'Unit 3 · Add & Subtract Within 20', shortLabel: 'Unit 3', standards: '1.OA.B.3, 1.OA.C.6' },
  { id: 'g1-unit-4', grade: 1, label: 'Unit 4 · Numbers to 99 & Place Value', shortLabel: 'Unit 4', standards: '1.NBT.A.1, 1.NBT.B.2–3' },
  { id: 'g1-unit-5', grade: 1, label: 'Unit 5 · Adding Within 100', shortLabel: 'Unit 5', standards: '1.NBT.C.4–6' },
  { id: 'g1-unit-6', grade: 1, label: 'Unit 6 · Length Measurement', shortLabel: 'Unit 6', standards: '1.MD.A.1–2' },
  { id: 'g1-unit-7', grade: 1, label: 'Unit 7 · Shapes & Telling Time', shortLabel: 'Unit 7', standards: '1.G.A.1–3, 1.MD.B.3' },
  { id: 'g2-mixed', grade: 2, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 2nd-Grade CCSS' },
  { id: 'g2-unit-1', grade: 2, label: 'Unit 1 · Add, Subtract & Picture/Bar Graphs', shortLabel: 'Unit 1', standards: '2.OA.A–B, 2.MD.D.10' },
  { id: 'g2-unit-2', grade: 2, label: 'Unit 2 · Add & Subtract Within 100', shortLabel: 'Unit 2', standards: '2.NBT.B.5, 2.OA.A.1' },
  { id: 'g2-unit-3', grade: 2, label: 'Unit 3 · Measuring Length & Line Plots', shortLabel: 'Unit 3', standards: '2.MD.A.1–4, 2.MD.B.5, 2.MD.D.9' },
  { id: 'g2-unit-4', grade: 2, label: 'Unit 4 · Add & Subtract on the Number Line', shortLabel: 'Unit 4', standards: '2.MD.B.6, 2.NBT.B.5' },
  { id: 'g2-unit-5', grade: 2, label: 'Unit 5 · Place Value to 1,000', shortLabel: 'Unit 5', standards: '2.NBT.A.1–4' },
  { id: 'g2-unit-6', grade: 2, label: 'Unit 6 · Shapes, Time & Money', shortLabel: 'Unit 6', standards: '2.G.A.1–3, 2.MD.C.7–8' },
  { id: 'g2-unit-7', grade: 2, label: 'Unit 7 · Add & Subtract Within 1,000 & Equal Groups', shortLabel: 'Unit 7', standards: '2.NBT.B.7–9, 2.OA.C.3–4' },
  { id: 'g3-mixed', grade: 3, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 3rd-Grade CCSS' },
  { id: 'g3-unit-1', grade: 3, label: 'Unit 1 · Equal Groups, Arrays & Scaled Graphs', shortLabel: 'Unit 1', standards: '3.OA.A.1–3, 3.MD.B.3' },
  { id: 'g3-unit-2', grade: 3, label: 'Unit 2 · Area & Multiplication', shortLabel: 'Unit 2', standards: '3.MD.C.5–7' },
  { id: 'g3-unit-3', grade: 3, label: 'Unit 3 · Add & Subtract Within 1,000', shortLabel: 'Unit 3', standards: '3.NBT.A.1–2' },
  { id: 'g3-unit-4', grade: 3, label: 'Unit 4 · Relating Multiplication & Division', shortLabel: 'Unit 4', standards: '3.OA.A–C' },
  { id: 'g3-unit-5', grade: 3, label: 'Unit 5 · Fractions as Numbers', shortLabel: 'Unit 5', standards: '3.NF.A.1–3' },
  { id: 'g3-unit-6', grade: 3, label: 'Unit 6 · Measurement, Time & Line Plots', shortLabel: 'Unit 6', standards: '3.MD.A–B' },
  { id: 'g3-unit-7', grade: 3, label: 'Unit 7 · Shapes & Perimeter', shortLabel: 'Unit 7', standards: '3.G.A.1, 3.MD.D.8' },
  { id: 'g4-mixed', grade: 4, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 4th-Grade CCSS' },
  { id: 'g4-unit-1', grade: 4, label: 'Unit 1 · Factors, Primes & Multiples', shortLabel: 'Unit 1', standards: '4.OA.B.4' },
  { id: 'g4-unit-2', grade: 4, label: 'Unit 2 · Fraction Equivalence & Comparison', shortLabel: 'Unit 2', standards: '4.NF.A.1–2' },
  { id: 'g4-unit-3', grade: 4, label: 'Unit 3 · Extending Operations to Fractions', shortLabel: 'Unit 3', standards: '4.NF.B.3–4' },
  { id: 'g4-unit-4', grade: 4, label: 'Unit 4 · Hundredths to Hundred Thousands', shortLabel: 'Unit 4', standards: '4.NBT.A, 4.NF.C' },
  { id: 'g4-unit-5', grade: 4, label: 'Unit 5 · Comparison & Measurement', shortLabel: 'Unit 5', standards: '4.OA.A, 4.MD.A' },
  { id: 'g4-unit-6', grade: 4, label: 'Unit 6 · Multi-Digit × and ÷', shortLabel: 'Unit 6', standards: '4.NBT.B.5–6' },
  { id: 'g4-unit-7', grade: 4, label: 'Unit 7 · Angles & Properties of Shapes', shortLabel: 'Unit 7', standards: '4.MD.C, 4.G.A' },
  { id: 'mixed', grade: 5, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 5th-Grade CCSS' },
  { id: 'unit-1', grade: 5, label: 'Unit 1 · Volume', shortLabel: 'Unit 1', standards: '5.MD.C.3–5' },
  { id: 'unit-2', grade: 5, label: 'Unit 2 · Fractions as Division', shortLabel: 'Unit 2', standards: '5.NF.B.3–4' },
  { id: 'unit-3', grade: 5, label: 'Unit 3 · Multiply & Divide Fractions', shortLabel: 'Unit 3', standards: '5.NF.B.4–7' },
  { id: 'unit-4', grade: 5, label: 'Unit 4 · Multi-Digit Whole Numbers', shortLabel: 'Unit 4', standards: '5.NBT.B.5–6' },
  { id: 'unit-5', grade: 5, label: 'Unit 5 · Place Value & Decimals', shortLabel: 'Unit 5', standards: '5.NBT.A.3–4' },
  { id: 'unit-6', grade: 5, label: 'Unit 6 · Unlike Fractions & Powers of 10', shortLabel: 'Unit 6', standards: '5.NF.A.1–2, 5.NBT.A.2, 5.MD.A.1' },
  { id: 'unit-7', grade: 5, label: 'Unit 7 · Coordinate Plane & Patterns', shortLabel: 'Unit 7', standards: '5.G.A.1–2, 5.OA.B.3' },
];

export function getExitTicketTopicsForGrade(grade: ExitTicketGrade): ExitTicketTopicMeta[] {
  return EXIT_TICKET_TOPICS.filter((t) => t.grade === grade);
}

export function getDefaultTopicForGrade(grade: ExitTicketGrade): ExitTicketTopic {
  if (grade === 0) return 'gk-mixed';
  if (grade === 1) return 'g1-mixed';
  if (grade === 2) return 'g2-mixed';
  if (grade === 3) return 'g3-mixed';
  if (grade === 4) return 'g4-mixed';
  return 'mixed';
}

export function parseExitTicketGrade(raw?: string, fallbackTopic?: string): ExitTicketGrade {
  if (raw === '0' || raw?.toLowerCase() === 'k') return 0;
  if (raw === '1') return 1;
  if (raw === '2') return 2;
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  if (raw === '5') return 5;
  if (fallbackTopic?.startsWith('gk-')) return 0;
  if (fallbackTopic?.startsWith('g1-')) return 1;
  if (fallbackTopic?.startsWith('g2-')) return 2;
  if (fallbackTopic?.startsWith('g3-')) return 3;
  if (fallbackTopic?.startsWith('g4-')) return 4;
  return 5;
}

/** Deterministic PRNG so stateless hash URLs recreate the exact same ticket on every device */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 899999) + 100000;
}

export function parseStrictWhole(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number.parseInt(cleaned, 10);
  return Number.isSafeInteger(n) ? n : null;
}

export function parseExitTicketTopic(raw?: string, grade?: ExitTicketGrade): ExitTicketTopic {
  if (raw) {
    const match = EXIT_TICKET_TOPICS.find((t) => t.id === raw);
    if (match && (grade === undefined || match.grade === grade)) {
      return match.id;
    }
  }
  return grade !== undefined ? getDefaultTopicForGrade(grade) : 'mixed';
}

export function parseExitTicketCount(raw?: string): 3 | 4 | 5 {
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  return 5;
}

export function parseExitTicketSeed(raw?: string): number {
  const n = Number.parseInt(raw ?? '', 10);
  if (Number.isInteger(n) && n > 0 && n <= 9999999) return n;
  return 202605;
}

export function shuffleInPlace<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
