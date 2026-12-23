import type { GradeId } from '../data/curriculum.ts';

export type ScribbleInk = 'graphite' | 'amber' | 'emerald' | 'indigo' | 'teal' | 'rose';
export type ScribbleDelay = 'd1' | 'd2' | 'd3' | 'd4' | 'd5' | 'd6';
export type ScribbleSlotId = 'tl' | 'ml' | 'bl' | 'tr' | 'mr' | 'br';

export interface ScribbleStroke {
  d: string;
  ink: ScribbleInk;
  delay: ScribbleDelay;
  dashed?: boolean;
}

export interface ScribbleDef {
  id: string;
  grade: GradeId;
  label: string;
  viewBox: string;
  strokes: ScribbleStroke[];
}

export const LEFT_SCRIBBLE_SLOTS: readonly ScribbleSlotId[] = ['tl', 'ml', 'bl'] as const;
export const RIGHT_SCRIBBLE_SLOTS: readonly ScribbleSlotId[] = ['tr', 'mr', 'br'] as const;

export const NOTEBOOK_SCRIBBLES: readonly ScribbleDef[] = [
  // Grade 3 (6 doodles)
  {
    id: 'g3-equal-groups',
    grade: 3,
    label: 'Equal groups circles',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 55 C13 38, 38 37, 39 54 C40 71, 15 72, 14 55', ink: 'graphite', delay: 'd1' },
      { d: 'M55 48 C54 31, 80 30, 81 47 C82 64, 56 65, 55 48', ink: 'graphite', delay: 'd2' },
      { d: 'M97 57 C96 40, 122 39, 123 56 C124 73, 98 74, 97 57', ink: 'graphite', delay: 'd3' },
      { d: 'M22 50 l0.5 0.5 M31 51 l0.5 0.5 M26 60 l0.5 0.5', ink: 'amber', delay: 'd4' },
      { d: 'M64 43 l0.5 0.5 M73 44 l0.5 0.5 M68 53 l0.5 0.5', ink: 'amber', delay: 'd5' },
      { d: 'M105 52 l0.5 0.5 M114 53 l0.5 0.5 M109 62 l0.5 0.5', ink: 'amber', delay: 'd6' },
    ],
  },
  {
    id: 'g3-tile-array',
    grade: 3,
    label: 'Rectangular tile array',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 28 L112 26 L113 84 L29 85 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M28 47 L112 46 M29 66 L113 65', ink: 'graphite', delay: 'd2' },
      { d: 'M49 27 L50 85 M70 27 L71 84 M91 26 L92 84', ink: 'graphite', delay: 'd3' },
      { d: 'M20 30 C14 38, 15 74, 21 82', ink: 'amber', delay: 'd4' },
      { d: 'M32 18 C48 12, 92 12, 108 17', ink: 'teal', delay: 'd5' },
    ],
  },
  {
    id: 'g3-clock',
    grade: 3,
    label: 'Analog clock face',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 C96 15, 111 33, 110 56 C109 80, 91 96, 68 95 C44 94, 29 77, 30 54 C31 31, 47 17, 70 16', ink: 'graphite', delay: 'd1' },
      { d: 'M70 23 L70 30 M103 55 L96 55 M70 88 L70 81 M37 55 L44 55', ink: 'graphite', delay: 'd2' },
      { d: 'M70 55 L70 34', ink: 'teal', delay: 'd3' },
      { d: 'M70 55 L89 63', ink: 'teal', delay: 'd4' },
      { d: 'M70 55 C68 55, 69 53, 71 54 C72 56, 70 57, 70 55', ink: 'graphite', delay: 'd5' },
    ],
  },
  {
    id: 'g3-fraction-line',
    grade: 3,
    label: 'Unit fraction hops on number line',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 68 L126 67', ink: 'graphite', delay: 'd1' },
      { d: 'M22 60 L22 76 M46 62 L46 74 M70 60 L70 76 M94 62 L94 74 M118 60 L118 76', ink: 'graphite', delay: 'd2' },
      { d: 'M22 60 C27 38, 41 38, 46 60', ink: 'emerald', delay: 'd3' },
      { d: 'M46 60 C51 38, 65 38, 70 60', ink: 'emerald', delay: 'd4' },
      { d: 'M70 60 C75 38, 89 38, 94 60', ink: 'emerald', delay: 'd5' },
      { d: 'M94 60 C99 38, 113 38, 118 60', ink: 'emerald', delay: 'd6' },
    ],
  },
  {
    id: 'g3-ruler',
    grade: 3,
    label: 'Quarter-inch ruler ticks',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M12 50 L128 49 L128 76 L12 77 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M26 50 L26 64 M46 50 L46 59 M66 50 L66 64 M86 50 L86 59 M106 50 L106 64', ink: 'graphite', delay: 'd2' },
      { d: 'M36 50 L36 56 M56 50 L56 56 M76 50 L76 56 M96 50 L96 56 M116 50 L116 56', ink: 'graphite', delay: 'd3' },
      { d: 'M26 42 C38 26, 74 26, 86 42', ink: 'indigo', delay: 'd4' },
      { d: 'M81 36 L86 42 L79 44', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g3-perimeter-quad',
    grade: 3,
    label: 'Perimeter polygon with equal ticks',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 32 L114 30 L108 82 L24 80 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M71 25 L71 36', ink: 'rose', delay: 'd2' },
      { d: 'M66 75 L66 86', ink: 'rose', delay: 'd3' },
      { d: 'M21 56 L32 57', ink: 'rose', delay: 'd4' },
      { d: 'M105 56 L116 57', ink: 'rose', delay: 'd5' },
    ],
  },

  // Grade 4 (6 doodles)
  {
    id: 'g4-factor-rainbow',
    grade: 4,
    label: 'Factor pair rainbow arcs',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 82 L126 81', ink: 'graphite', delay: 'd1' },
      { d: 'M24 80 C26 22, 114 22, 116 80', ink: 'indigo', delay: 'd2' },
      { d: 'M42 80 C44 40, 96 40, 98 80', ink: 'teal', delay: 'd3' },
      { d: 'M59 80 C61 58, 79 58, 81 80', ink: 'amber', delay: 'd4' },
    ],
  },
  {
    id: 'g4-equiv-bars',
    grade: 4,
    label: 'Equivalent fraction bars',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 28 L122 27 L122 49 L18 50 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M70 28 L70 49', ink: 'graphite', delay: 'd2' },
      { d: 'M18 61 L122 60 L122 82 L18 83 Z', ink: 'graphite', delay: 'd3' },
      { d: 'M44 61 L44 82 M70 61 L70 82 M96 60 L96 82', ink: 'emerald', delay: 'd4' },
      { d: 'M24 38 L64 38 M24 72 L64 71', ink: 'emerald', delay: 'd5' },
    ],
  },
  {
    id: 'g4-protractor-arc',
    grade: 4,
    label: 'Protractor arc with ray',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 80 L122 79', ink: 'graphite', delay: 'd1' },
      { d: 'M26 79 C26 30, 114 30, 114 79', ink: 'graphite', delay: 'd2' },
      { d: 'M70 37 L70 44 M40 50 L45 55 M100 50 L95 55', ink: 'graphite', delay: 'd3' },
      { d: 'M70 79 L103 39', ink: 'amber', delay: 'd4' },
      { d: 'M88 79 C88 68, 84 62, 79 59', ink: 'amber', delay: 'd5' },
    ],
  },
  {
    id: 'g4-symmetry-fold',
    grade: 4,
    label: 'Polygon with symmetry fold line',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 20 L110 55 L70 90 L30 55 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M70 12 L70 22 M70 30 L70 42 M70 50 L70 62 M70 70 L70 82 M70 90 L70 98', ink: 'indigo', delay: 'd2', dashed: true },
      { d: 'M54 55 C59 48, 81 48, 86 55', ink: 'indigo', delay: 'd3' },
      { d: 'M82 49 L86 55 L80 57', ink: 'indigo', delay: 'd4' },
    ],
  },
  {
    id: 'g4-tape-bar',
    grade: 4,
    label: 'Multiplicative comparison tape bars',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M20 31 L54 30 L54 50 L20 51 Z', ink: 'teal', delay: 'd1' },
      { d: 'M20 62 L122 61 L122 81 L20 82 Z', ink: 'graphite', delay: 'd2' },
      { d: 'M54 62 L54 81 M88 61 L88 81', ink: 'teal', delay: 'd3' },
      { d: 'M22 90 C44 97, 98 97, 120 90', ink: 'amber', delay: 'd4' },
    ],
  },
  {
    id: 'g4-ten-times-hops',
    grade: 4,
    label: 'Place-value ten-times hop arrows',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 76 L38 76 M50 76 L70 76 M82 76 L102 76 M114 76 L128 76', ink: 'graphite', delay: 'd1' },
      { d: 'M121 66 C117 44, 97 44, 92 66', ink: 'amber', delay: 'd2' },
      { d: 'M89 60 L92 66 L98 62', ink: 'amber', delay: 'd3' },
      { d: 'M90 66 C85 44, 65 44, 60 66', ink: 'indigo', delay: 'd4' },
      { d: 'M57 60 L60 66 L66 62', ink: 'indigo', delay: 'd5' },
    ],
  },

  // Grade 5 (6 doodles)
  {
    id: 'g5-unit-cube',
    grade: 5,
    label: 'Isometric unit cube',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 L112 36 L70 57 L28 36 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M28 36 L29 76 L70 96 L70 57', ink: 'graphite', delay: 'd2' },
      { d: 'M112 36 L111 76 L70 96', ink: 'graphite', delay: 'd3' },
      { d: 'M70 16 L70 54', ink: 'emerald', delay: 'd4', dashed: true },
      { d: 'M29 76 L70 56 M111 76 L70 56', ink: 'emerald', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g5-area-box',
    grade: 5,
    label: 'Two-by-two area model box',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 26 L116 25 L117 85 L25 86 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M78 25 L79 85', ink: 'graphite', delay: 'd2' },
      { d: 'M24 62 L116 61', ink: 'graphite', delay: 'd3' },
      { d: 'M32 34 L46 48 M34 49 L55 32 M52 54 L69 36', ink: 'teal', delay: 'd4' },
      { d: 'M88 68 L104 80 M86 78 L102 66', ink: 'amber', delay: 'd5' },
    ],
  },
  {
    id: 'g5-decimal-hops',
    grade: 5,
    label: 'Decimal shift curved hops',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M22 72 L40 72 M54 72 L72 72 M86 72 L104 72 M116 72 L128 72', ink: 'graphite', delay: 'd1' },
      { d: 'M46 68 C45 64, 49 64, 48 68 C47 71, 46 70, 46 68', ink: 'indigo', delay: 'd2' },
      { d: 'M47 60 C55 38, 72 38, 79 60', ink: 'indigo', delay: 'd3' },
      { d: 'M79 60 C87 38, 104 38, 111 60', ink: 'indigo', delay: 'd4' },
      { d: 'M106 54 L111 60 L116 54', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g5-coord-axes',
    grade: 5,
    label: 'First quadrant coordinate axes',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 90 L29 18 M23 25 L29 17 L35 25', ink: 'graphite', delay: 'd1' },
      { d: 'M28 90 L122 89 M114 83 L123 89 L115 95', ink: 'graphite', delay: 'd2' },
      { d: 'M52 86 L52 94 M76 86 L76 94 M100 86 L100 94 M24 68 L32 68 M24 46 L32 46', ink: 'graphite', delay: 'd3' },
      { d: 'M76 89 L76 46 M28 46 L76 46', ink: 'teal', delay: 'd4', dashed: true },
      { d: 'M76 37 L79 44 L86 45 L80 49 L81 56 L76 52 L71 56 L72 49 L66 45 L73 44 Z', ink: 'teal', delay: 'd5' },
    ],
  },
  {
    id: 'g5-fraction-overlap',
    grade: 5,
    label: 'Fraction multiplication overlap grid',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M32 20 L108 19 L109 91 L33 92 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M57 20 L58 91 M83 19 L84 91', ink: 'graphite', delay: 'd2' },
      { d: 'M32 44 L108 43 M33 68 L109 67', ink: 'graphite', delay: 'd3' },
      { d: 'M38 26 L53 40 M38 38 L52 24 M63 26 L78 40 M38 50 L53 64 M63 50 L78 64', ink: 'rose', delay: 'd4' },
    ],
  },
  {
    id: 'g5-box-division',
    grade: 5,
    label: 'Open box division frame',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 38 L118 37 L119 86 L25 87 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M56 38 L57 86 M87 37 L88 86', ink: 'graphite', delay: 'd2' },
      { d: 'M49 56 C52 22, 66 22, 69 44', ink: 'amber', delay: 'd3' },
      { d: 'M64 38 L69 45 L73 37', ink: 'amber', delay: 'd4' },
      { d: 'M81 56 C84 22, 98 22, 101 44', ink: 'emerald', delay: 'd5' },
    ],
  },
];

export function getScribblePool(grade?: GradeId): readonly ScribbleDef[] {
  if (grade === undefined) return NOTEBOOK_SCRIBBLES;
  return NOTEBOOK_SCRIBBLES.filter((item) => item.grade === grade);
}

export function pickNextScribble(
  grade: GradeId | undefined,
  excludeIds: ReadonlySet<string>,
  rng: () => number = Math.random
): ScribbleDef {
  const pool = getScribblePool(grade);
  const candidates = pool.filter((item) => !excludeIds.has(item.id));
  const source = candidates.length > 0 ? candidates : pool;
  const idx = Math.floor(rng() * source.length);
  return source[Math.min(Math.max(idx, 0), source.length - 1)];
}

export function pickNextSlot(
  side: 'left' | 'right',
  prevSlot: ScribbleSlotId | null,
  rng: () => number = Math.random
): ScribbleSlotId {
  const slots = side === 'left' ? LEFT_SCRIBBLE_SLOTS : RIGHT_SCRIBBLE_SLOTS;
  const candidates = prevSlot ? slots.filter((s) => s !== prevSlot) : slots;
  const idx = Math.floor(rng() * candidates.length);
  return candidates[Math.min(Math.max(idx, 0), candidates.length - 1)];
}
