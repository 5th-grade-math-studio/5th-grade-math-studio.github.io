import type { GradeId } from '../data/curriculum.ts';

export type ScribbleInk = 'graphite' | 'amber' | 'emerald' | 'indigo' | 'teal' | 'rose';
export type ScribbleDelay = 'd1' | 'd2' | 'd3' | 'd4' | 'd5' | 'd6' | 'd7' | 'd8' | 'd9' | 'd10';
export type ScribbleSlotId = 'tl' | 'ml' | 'bl' | 'tr' | 'mr' | 'br';
export type ScribbleKind = 'sketch' | 'handwriting' | 'rare';

export interface ScribbleStroke {
  d: string;
  ink: ScribbleInk;
  delay: ScribbleDelay;
  dashed?: boolean;
}

export interface ScribbleDef {
  id: string;
  grade: GradeId | 'all';
  kind: ScribbleKind;
  label: string;
  viewBox: string;
  strokes: ScribbleStroke[];
}

export interface PickScribbleOptions {
  allowRare?: boolean;
  rareChance?: number;
  rareRng?: () => number;
}

export const RARE_SCRIBBLE_CHANCE = 0.05;
export const RARE_MIN_INITIAL_SPAWNS = 2;
export const RARE_COOLDOWN_SPAWNS = 8;

export const LEFT_SCRIBBLE_SLOTS: readonly ScribbleSlotId[] = ['tl', 'ml', 'bl'] as const;
export const RIGHT_SCRIBBLE_SLOTS: readonly ScribbleSlotId[] = ['tr', 'mr', 'br'] as const;

export const NOTEBOOK_SCRIBBLES: readonly ScribbleDef[] = [
  // Kindergarten (12 doodles: 9 sketches + 3 handwriting)
  {
    id: 'gk-five-frame-dots',
    grade: 0,
    kind: 'sketch',
    label: 'Five-frame with four counters',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M15 40 L125 40 L125 68 L15 68 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M37 40 L37 68 M59 40 L59 68 M81 40 L81 68 M103 40 L103 68', ink: 'graphite', delay: 'd2' },
      { d: 'M21 54 C21 47.3, 31 47.3, 31 54 C31 60.7, 21 60.7, 21 54 M43 54 C43 47.3, 53 47.3, 53 54 C53 60.7, 43 60.7, 43 54', ink: 'rose', delay: 'd3' },
      { d: 'M65 54 C65 47.3, 75 47.3, 75 54 C75 60.7, 65 60.7, 65 54 M87 54 C87 47.3, 97 47.3, 97 54 C97 60.7, 87 60.7, 87 54', ink: 'amber', delay: 'd4' },
    ],
  },
  {
    id: 'gk-ten-frame-seven',
    grade: 0,
    kind: 'sketch',
    label: 'Ten-frame showing five and two more',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 32 L124 32 L124 78 L16 78 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M16 55 L124 55 M38 32 L38 78 M59 32 L59 78 M81 32 L81 78 M102 32 L102 78', ink: 'graphite', delay: 'd2' },
      { d: 'M22.5 44 C22.5 38, 31.5 38, 31.5 44 C31.5 50, 22.5 50, 22.5 44 M43.5 44 C43.5 38, 52.5 38, 52.5 44 C52.5 50, 43.5 50, 43.5 44 M65.5 44 C65.5 38, 74.5 38, 74.5 44 C74.5 50, 65.5 50, 65.5 44 M86.5 44 C86.5 38, 95.5 38, 95.5 44 C95.5 50, 86.5 50, 86.5 44 M108.5 44 C108.5 38, 117.5 38, 117.5 44 C117.5 50, 108.5 50, 108.5 44', ink: 'rose', delay: 'd3' },
      { d: 'M22.5 66 C22.5 60, 31.5 60, 31.5 66 C31.5 72, 22.5 72, 22.5 66 M43.5 66 C43.5 60, 52.5 60, 52.5 66 C52.5 72, 43.5 72, 43.5 66', ink: 'emerald', delay: 'd4' },
    ],
  },
  {
    id: 'gk-matching-pairs',
    grade: 0,
    kind: 'sketch',
    label: 'One-to-one matching lines comparing groups',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 24 C38 24, 38 40, 28 40 C18 40, 18 24, 28 24 M56 24 C66 24, 66 40, 56 40 C46 40, 46 24, 56 24 M84 24 C94 24, 94 40, 84 40 C74 40, 74 24, 84 24 M112 24 C122 24, 122 40, 112 40 C102 40, 102 24, 112 24', ink: 'amber', delay: 'd1' },
      { d: 'M28 70 L36 86 L20 86 Z M56 70 L64 86 L48 86 Z M84 70 L92 86 L76 86 Z', ink: 'indigo', delay: 'd2' },
      { d: 'M28 43 L28 49 M28 53 L28 59 M28 63 L28 67 M56 43 L56 49 M56 53 L56 59 M56 63 L56 67 M84 43 L84 49 M84 53 L84 59 M84 63 L84 67', ink: 'teal', delay: 'd3', dashed: true },
    ],
  },
  {
    id: 'gk-flat-shapes-trio',
    grade: 0,
    kind: 'sketch',
    label: 'Circle, tilted square, and hexagon',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M30 34 C42 34, 42 58, 30 58 C18 58, 18 34, 30 34', ink: 'rose', delay: 'd1' },
      { d: 'M70 24 L88 42 L70 60 L52 42 Z', ink: 'teal', delay: 'd2' },
      { d: 'M106 30 L122 30 L130 44 L122 58 L106 58 L98 44 Z', ink: 'indigo', delay: 'd3' },
      { d: 'M20 78 L30 78 M35 78 L45 78 M50 78 L60 78 M65 78 L75 78 M80 78 L90 78 M95 78 L105 78 M110 78 L120 78', ink: 'graphite', delay: 'd4', dashed: true },
    ],
  },
  {
    id: 'gk-number-bond-10',
    grade: 0,
    kind: 'sketch',
    label: 'Friends of 10 number bond',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 C86 16, 86 42, 70 42 C54 42, 54 16, 70 16', ink: 'graphite', delay: 'd1' },
      { d: 'M60 40 L40 66 M80 40 L100 66', ink: 'graphite', delay: 'd2' },
      { d: 'M36 66 C52 66, 52 92, 36 92 C20 92, 20 66, 36 66', ink: 'rose', delay: 'd3' },
      { d: 'M104 66 C120 66, 120 92, 104 92 C88 92, 88 66, 104 66', ink: 'emerald', delay: 'd4' },
      { d: 'M64 23 L64 35 M74 23 C80 23, 80 35, 74 35 C68 35, 68 23, 74 23', ink: 'graphite', delay: 'd5' },
    ],
  },
  {
    id: 'gk-double-ten-14',
    grade: 0,
    kind: 'sketch',
    label: 'Double ten-frame for teen number 14',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 18 L122 18 L122 48 L18 48 Z M18 33 L122 33 M18 60 L122 60 L122 90 L18 90 Z M18 75 L122 75', ink: 'graphite', delay: 'd1' },
      { d: 'M39 18 L39 48 M60 18 L60 48 M81 18 L81 48 M102 18 L102 48 M39 60 L39 90 M60 60 L60 90 M81 60 L81 90 M102 60 L102 90', ink: 'graphite', delay: 'd2' },
      { d: 'M25 25.5 C25 20.8, 32 20.8, 32 25.5 C32 30.2, 25 30.2, 25 25.5 M46 25.5 C46 20.8, 53 20.8, 53 25.5 C53 30.2, 46 30.2, 46 25.5 M67 25.5 C67 20.8, 74 20.8, 74 25.5 C74 30.2, 67 30.2, 67 25.5 M88 25.5 C88 20.8, 95 20.8, 95 25.5 C95 30.2, 88 30.2, 88 25.5 M109 25.5 C109 20.8, 116 20.8, 116 25.5 C116 30.2, 109 30.2, 109 25.5', ink: 'amber', delay: 'd3' },
      { d: 'M25 40.5 C25 35.8, 32 35.8, 32 40.5 C32 45.2, 25 45.2, 25 40.5 M46 40.5 C46 35.8, 53 35.8, 53 40.5 C53 45.2, 46 45.2, 46 40.5 M67 40.5 C67 35.8, 74 35.8, 74 40.5 C74 45.2, 67 45.2, 67 40.5 M88 40.5 C88 35.8, 95 35.8, 95 40.5 C95 45.2, 88 45.2, 88 40.5 M109 40.5 C109 35.8, 116 35.8, 116 40.5 C116 45.2, 109 45.2, 109 40.5', ink: 'teal', delay: 'd4' },
      { d: 'M25 67.5 C25 62.8, 32 62.8, 32 67.5 C32 72.2, 25 72.2, 25 67.5 M46 67.5 C46 62.8, 53 62.8, 53 67.5 C53 72.2, 46 72.2, 46 67.5 M67 67.5 C67 62.8, 74 62.8, 74 67.5 C74 72.2, 67 72.2, 67 67.5 M88 67.5 C88 62.8, 95 62.8, 95 67.5 C95 72.2, 88 72.2, 88 67.5', ink: 'rose', delay: 'd5' },
    ],
  },
  {
    id: 'gk-solids-cone-cube',
    grade: 0,
    kind: 'sketch',
    label: '3D cone, sphere, and cube sketch',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M22 76 L38 26 L54 76 M22 76 C28 84, 48 84, 54 76', ink: 'rose', delay: 'd1' },
      { d: 'M78 38 C94 38, 94 74, 78 74 C62 74, 62 38, 78 38 M66 56 C71 63, 85 63, 90 56', ink: 'teal', delay: 'd2' },
      { d: 'M66 55 C67 53, 68 52, 69 51 M72 50 C73 49.5, 74 49, 75 49 M77 49 C78 49, 79 49, 80 49 M82 49.5 C83 50, 84 50.5, 85 51 M87 52.5 C88 53.5, 89 54.5, 90 55', ink: 'teal', delay: 'd3', dashed: true },
      { d: 'M100 44 L122 44 L122 66 L100 66 Z M108 36 L130 36 L130 58 L122 66 M100 44 L108 36 M122 44 L130 36', ink: 'indigo', delay: 'd4' },
    ],
  },
  {
    id: 'gk-balance-heavier',
    grade: 0,
    kind: 'sketch',
    label: 'Tilted balance scale comparing weight',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M46 92 L94 92 M70 92 L70 40', ink: 'graphite', delay: 'd1' },
      { d: 'M24 30 L116 54', ink: 'amber', delay: 'd2' },
      { d: 'M28 31 L18 56 L38 56 Z', ink: 'teal', delay: 'd3' },
      { d: 'M112 53 L100 80 L124 80 Z', ink: 'rose', delay: 'd4' },
    ],
  },
  {
    id: 'gk-aligned-bars',
    grade: 0,
    kind: 'sketch',
    label: 'Two objects lined up at zero mark',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 18 L24 25 M24 29 L24 36 M24 40 L24 47 M24 51 L24 58 M24 62 L24 69 M24 73 L24 80 M24 84 L24 91', ink: 'indigo', delay: 'd1', dashed: true },
      { d: 'M24 30 L114 30 L122 37 L114 44 L24 44 Z', ink: 'emerald', delay: 'd2' },
      { d: 'M24 60 L76 60 L76 74 L24 74 Z', ink: 'amber', delay: 'd3' },
      { d: 'M42 60 L42 74 M60 60 L60 74', ink: 'graphite', delay: 'd4' },
    ],
  },
  {
    id: 'gk-note-count-123',
    grade: 0,
    kind: 'handwriting',
    label: 'Handwritten numerals 1, 2, 3',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 34 L28 76 M22 40 L28 34 M20 76 L36 76', ink: 'rose', delay: 'd1' },
      { d: 'M56 42 C56 30, 80 30, 80 42 C80 54, 56 64, 56 76 L82 76', ink: 'teal', delay: 'd2' },
      { d: 'M98 36 C114 32, 120 46, 104 52 C122 56, 120 76, 98 74', ink: 'indigo', delay: 'd3' },
    ],
  },
  {
    id: 'gk-note-make-10',
    grade: 0,
    kind: 'handwriting',
    label: 'Handwritten 5 and 5 friends of ten note',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M32 34 L18 34 L18 50 C30 48, 34 62, 18 66', ink: 'amber', delay: 'd1' },
      { d: 'M42 50 L58 50 M50 42 L50 58', ink: 'graphite', delay: 'd2' },
      { d: 'M80 34 L66 34 L66 50 C78 48, 82 62, 66 66', ink: 'rose', delay: 'd3' },
      { d: 'M90 46 L104 46 M90 54 L104 54 M114 34 L114 66 M124 34 C132 34, 132 66, 124 66 C116 66, 116 34, 124 34', ink: 'emerald', delay: 'd4' },
    ],
  },
  {
    id: 'gk-note-teen-10-4',
    grade: 0,
    kind: 'handwriting',
    label: 'Handwritten 10 and 4 teen place-value card',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 24 L16 50 M28 24 C36 24, 36 50, 28 50 C20 50, 20 24, 28 24', ink: 'amber', delay: 'd1' },
      { d: 'M42 37 L54 37 M48 31 L48 43', ink: 'graphite', delay: 'd2' },
      { d: 'M62 24 L62 39 L74 39 M71 24 L71 50', ink: 'rose', delay: 'd3' },
      { d: 'M54 54 C64 68, 76 68, 84 62 M79 58 L85 62 L80 68', ink: 'teal', delay: 'd4' },
      { d: 'M88 22 L126 22 L126 74 L88 74 Z', ink: 'indigo', delay: 'd5' },
      { d: 'M107 26 L107 32 M107 37 L107 43 M107 48 L107 54 M107 59 L107 65 M107 69 L107 73 M20 86 L34 86 M42 86 L56 86 M64 86 L78 86', ink: 'graphite', delay: 'd6', dashed: true },
      { d: 'M98 34 L98 62', ink: 'amber', delay: 'd7' },
      { d: 'M112 34 L112 50 L122 50 M119 34 L119 62', ink: 'rose', delay: 'd8' },
    ],
  },

  // Grade 1 (12 doodles: 9 sketches + 3 handwriting)
  {
    id: 'g1-ten-frame-10',
    grade: 1,
    kind: 'sketch',
    label: 'Single ten-frame with counters',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 32 L124 32 L124 78 L16 78 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M16 55 L124 55', ink: 'graphite', delay: 'd2' },
      { d: 'M38 32 L38 78 M59 32 L59 78 M81 32 L81 78 M102 32 L102 78', ink: 'graphite', delay: 'd3' },
      { d: 'M22.5 44 C22.5 38, 31.5 38, 31.5 44 C31.5 50, 22.5 50, 22.5 44 M43.5 44 C43.5 38, 52.5 38, 52.5 44 C52.5 50, 43.5 50, 43.5 44 M65.5 44 C65.5 38, 74.5 38, 74.5 44 C74.5 50, 65.5 50, 65.5 44', ink: 'amber', delay: 'd4' },
      { d: 'M86.5 44 C86.5 38, 95.5 38, 95.5 44 C95.5 50, 86.5 50, 86.5 44 M108.5 44 C108.5 38, 117.5 38, 117.5 44 C117.5 50, 108.5 50, 108.5 44', ink: 'amber', delay: 'd5' },
      { d: 'M22.5 66 C22.5 60, 31.5 60, 31.5 66 C31.5 72, 22.5 72, 22.5 66 M43.5 66 C43.5 60, 52.5 60, 52.5 66 C52.5 72, 43.5 72, 43.5 66', ink: 'emerald', delay: 'd6' },
    ],
  },
  {
    id: 'g1-tally-marks',
    grade: 1,
    kind: 'sketch',
    label: 'Three-category tally mark chart',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 22 L122 22 L122 88 L18 88 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M18 44 L122 44 M18 66 L122 66 M50 22 L50 88', ink: 'graphite', delay: 'd2' },
      { d: 'M62 28 L62 39 M69 28 L69 39 M76 28 L76 39 M83 28 L83 39 M58 38 L88 29', ink: 'teal', delay: 'd3' },
      { d: 'M62 50 L62 61 M69 50 L69 61 M76 50 L76 61', ink: 'amber', delay: 'd4' },
      { d: 'M62 72 L62 83 M69 72 L69 83 M76 72 L76 83 M83 72 L83 83 M58 82 L88 73 M96 72 L96 83', ink: 'indigo', delay: 'd5' },
      { d: 'M28.5 33 C28.5 25.7, 39.5 25.7, 39.5 33 C39.5 40.3, 28.5 40.3, 28.5 33 M34 49 L40 61 L28 61 Z M28 71 L40 71 L40 83 L28 83 Z', ink: 'rose', delay: 'd6' },
    ],
  },
  {
    id: 'g1-number-bond-part',
    grade: 1,
    kind: 'sketch',
    label: 'Missing-part subtraction number bond',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 C86 16, 86 44, 70 44 C54 44, 54 16, 70 16', ink: 'graphite', delay: 'd1' },
      { d: 'M59 42 L40 66 M81 42 L100 66', ink: 'graphite', delay: 'd2' },
      { d: 'M36 66 C52 66, 52 94, 36 94 C20 94, 20 66, 36 66', ink: 'amber', delay: 'd3' },
      { d: 'M104 66 C120 66, 120 94, 104 94 C88 94, 88 66, 104 66', ink: 'indigo', delay: 'd4' },
      { d: 'M75 26 C75 20, 65 20, 65 26 C65 32, 75 32, 75 26 L75 36 C75 40, 67 40, 65 37', ink: 'graphite', delay: 'd5' },
      { d: 'M41 72 L32 72 L32 79 C39 78, 42 87, 31 88', ink: 'amber', delay: 'd6' },
      { d: 'M100 75 C100 69, 109 69, 109 75 C109 80, 104 81, 104 85 M102 90 C102 87.3, 106 87.3, 106 90 C106 92.7, 102 92.7, 102 90', ink: 'indigo', delay: 'd7' },
    ],
  },
  {
    id: 'g1-balance-eq',
    grade: 1,
    kind: 'sketch',
    label: 'Balanced equal sign scale with unit cubes',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M46 92 L94 92 M70 92 L70 36 M60 92 L70 76 L80 92', ink: 'graphite', delay: 'd1' },
      { d: 'M24 38 L116 38', ink: 'graphite', delay: 'd2' },
      { d: 'M32 38 L20 68 L44 68 Z M18 68 C22 78, 42 78, 46 68', ink: 'teal', delay: 'd3' },
      { d: 'M108 38 L96 68 L120 68 Z M94 68 C98 78, 118 78, 122 68', ink: 'amber', delay: 'd4' },
      { d: 'M64 18 L76 18 M64 25 L76 25', ink: 'emerald', delay: 'd5' },
      { d: 'M22 61 L28 61 L28 67 L22 67 Z M29 61 L35 61 L35 67 L29 67 Z M36 61 L42 61 L42 67 L36 67 Z', ink: 'teal', delay: 'd6' },
      { d: 'M98 61 L104 61 L104 67 L98 67 Z M105 61 L111 61 L111 67 L105 67 Z M112 61 L118 61 L118 67 L112 67 Z', ink: 'amber', delay: 'd7' },
    ],
  },
  {
    id: 'g1-rekenrek-20',
    grade: 1,
    kind: 'sketch',
    label: 'Twenty-bead rekenrek rack',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 24 L124 24 L124 86 L16 86 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M16 44 L124 44 M16 66 L124 66', ink: 'graphite', delay: 'd2' },
      { d: 'M21.5 44 C21.5 38, 30.5 38, 30.5 44 C30.5 50, 21.5 50, 21.5 44 M33.5 44 C33.5 38, 42.5 38, 42.5 44 C42.5 50, 33.5 50, 33.5 44 M45.5 44 C45.5 38, 54.5 38, 54.5 44 C54.5 50, 45.5 50, 45.5 44', ink: 'rose', delay: 'd3' },
      { d: 'M93.5 44 C93.5 38, 102.5 38, 102.5 44 C102.5 50, 93.5 50, 93.5 44 M105.5 44 C105.5 38, 114.5 38, 114.5 44 C114.5 50, 105.5 50, 105.5 44', ink: 'indigo', delay: 'd4' },
      { d: 'M21.5 66 C21.5 60, 30.5 60, 30.5 66 C30.5 72, 21.5 72, 21.5 66 M33.5 66 C33.5 60, 42.5 60, 42.5 66 C42.5 72, 33.5 72, 33.5 66 M105.5 66 C105.5 60, 114.5 60, 114.5 66 C114.5 72, 105.5 72, 105.5 66', ink: 'teal', delay: 'd5' },
    ],
  },
  {
    id: 'g1-tens-ones-rods',
    grade: 1,
    kind: 'sketch',
    label: 'Tens rods and ones cubes',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M20 22 L32 22 L32 82 L20 82 Z M40 22 L52 22 L52 82 L40 82 Z M60 22 L72 22 L72 82 L60 82 Z', ink: 'amber', delay: 'd1' },
      { d: 'M20 42 L32 42 M20 62 L32 62 M40 42 L52 42 M40 62 L52 62 M60 42 L72 42 M60 62 L72 62', ink: 'graphite', delay: 'd2' },
      { d: 'M88 30 L100 30 L100 42 L88 42 Z M108 30 L120 30 L120 42 L108 42 Z', ink: 'emerald', delay: 'd3' },
      { d: 'M88 52 L100 52 L100 64 L88 64 Z M108 52 L120 52 L120 64 L108 64 Z', ink: 'emerald', delay: 'd4' },
      { d: 'M20 92 L28 92 M34 92 L42 92 M48 92 L56 92 M62 92 L72 92 M88 92 L95 92 M100 92 L107 92 M112 92 L120 92', ink: 'indigo', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g1-cube-measure',
    grade: 1,
    kind: 'sketch',
    label: 'End-to-end unit cube length measure',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M20 28 L96 28 L108 35 L96 42 L20 42 Z', ink: 'indigo', delay: 'd1' },
      { d: 'M20 54 L108 54 L108 72 L20 72 Z', ink: 'emerald', delay: 'd2' },
      { d: 'M38 54 L38 72 M56 54 L56 72 M74 54 L74 72 M92 54 L92 72', ink: 'emerald', delay: 'd3' },
      { d: 'M20 20 L20 25 M20 45 L20 51 M20 74 L20 78 M20 80 L20 84 M108 20 L108 25 M108 45 L108 51 M108 74 L108 78 M108 80 L108 84', ink: 'amber', delay: 'd4', dashed: true },
      { d: 'M20 84 L108 84', ink: 'graphite', delay: 'd5' },
    ],
  },
  {
    id: 'g1-shapes-2d-3d',
    grade: 1,
    kind: 'sketch',
    label: 'Triangle, trapezoid, and cube shapes',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 52 L34 22 L50 52 Z', ink: 'teal', delay: 'd1' },
      { d: 'M22 66 L56 66 L66 88 L12 88 Z', ink: 'amber', delay: 'd2' },
      { d: 'M82 36 L114 36 L114 68 L82 68 Z', ink: 'indigo', delay: 'd3' },
      { d: 'M94 24 L126 24 L126 56 L114 68 M82 36 L94 24 M114 36 L126 24', ink: 'indigo', delay: 'd4' },
      { d: 'M82 68 L85 65 M87 63 L90 60 M91.5 58.5 L94 56 M94 26 L94 33 M94 37 L94 44 M94 48 L94 55 M96 56 L103 56 M107 56 L114 56 M118 56 L125 56', ink: 'graphite', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g1-clock-half-hour',
    grade: 1,
    kind: 'sketch',
    label: 'Analog clock showing 4:30 half-hour sweep',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 17 C120.7 17, 120.7 93, 70 93 C19.3 93, 19.3 17, 70 17', ink: 'graphite', delay: 'd1' },
      { d: 'M70 18 L70 23 M88 23 L86 27 M102 37 L98 39 M107 55 L102 55 M102 73 L98 71 M88 87 L86 83 M70 92 L70 87 M52 87 L54 83 M38 73 L42 71 M33 55 L38 55 M38 37 L42 39 M52 23 L54 27', ink: 'graphite', delay: 'd2' },
      { d: 'M70 55 L83 68', ink: 'amber', delay: 'd3' },
      { d: 'M70 55 L70 84', ink: 'teal', delay: 'd4' },
      { d: 'M67.5 55 C67.5 51.7, 72.5 51.7, 72.5 55 C72.5 58.3, 67.5 58.3, 67.5 55', ink: 'graphite', delay: 'd5' },
      { d: 'M72 10 C130 12, 130 98, 72 100 M78 96 L71 100 L78 104', ink: 'rose', delay: 'd6' },
    ],
  },
  {
    id: 'g1-note-plus-minus',
    grade: 1,
    kind: 'handwriting',
    label: 'Handwritten plus, minus, and equal signs',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 46 L42 46 M30 34 L30 58', ink: 'emerald', delay: 'd1' },
      { d: 'M56 46 L82 46', ink: 'rose', delay: 'd2' },
      { d: 'M96 40 L122 40 M96 52 L122 52', ink: 'indigo', delay: 'd3' },
      { d: 'M18 78 C48 86, 92 74, 122 82', ink: 'amber', delay: 'd4' },
    ],
  },
  {
    id: 'g1-note-make-ten',
    grade: 1,
    kind: 'handwriting',
    label: 'Handwritten 8 and 2 make 10 rainbow partner cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 38 C16 38, 16 24, 24 24 C32 24, 32 38, 24 38 C15 38, 15 54, 24 54 C33 54, 33 38, 24 38', ink: 'amber', delay: 'd1' },
      { d: 'M40 40 L52 40 M46 34 L46 46', ink: 'graphite', delay: 'd2' },
      { d: 'M58 32 C58 23, 72 23, 72 32 C72 41, 58 46, 58 54 L73 54', ink: 'teal', delay: 'd3' },
      { d: 'M24 20 C36 8, 56 8, 66 20 M76 40 L90 40 M85 35 L91 40 L85 45', ink: 'indigo', delay: 'd4' },
      { d: 'M100 24 L100 54 M114 24 C124 24, 124 54, 114 54 C104 54, 104 24, 114 24', ink: 'emerald', delay: 'd5' },
      { d: 'M18 76 L32 76 M40 76 L54 76 M62 76 L76 76 M84 76 L98 76 M106 76 L120 76', ink: 'graphite', delay: 'd6', dashed: true },
    ],
  },
  {
    id: 'g1-note-halves-quarters',
    grade: 1,
    kind: 'handwriting',
    label: 'Handwritten halves and quarters with fraction labels',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M22 38 C22 14, 58 14, 58 38 C58 62, 22 62, 22 38 M40 20 L40 56', ink: 'graphite', delay: 'd1' },
      { d: 'M26 32 L38 24 M24 41 L38 32 M27 49 L38 41', ink: 'emerald', delay: 'd2' },
      { d: 'M82 38 C82 14, 118 14, 118 38 C118 62, 82 62, 82 38 M100 20 L100 56 M82 38 L118 38', ink: 'graphite', delay: 'd3' },
      { d: 'M87 30 L98 23 M85 36 L98 29', ink: 'amber', delay: 'd4' },
      { d: 'M26 70 L26 86 M36 86 L46 68 M50 73 C50 67, 59 67, 59 73 C59 78, 50 81, 50 86 L60 86', ink: 'emerald', delay: 'd5' },
      { d: 'M84 70 L84 86 M94 86 L104 68 M108 69 L108 79 L118 79 M115 69 L115 86', ink: 'amber', delay: 'd6' },
    ],
  },

  // Grade 2 (12 doodles: 9 sketches + 3 handwriting)
  {
    id: 'g2-ten-frame',
    grade: 2,
    kind: 'sketch',
    label: 'Double ten-frame 8 and 5 make-a-ten jump',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 14 L104 14 L104 46 L14 46 Z M14 30 L104 30 M14 64 L104 64 L104 96 L14 96 Z M14 80 L104 80', ink: 'graphite', delay: 'd1' },
      { d: 'M32 14 L32 46 M50 14 L50 46 M68 14 L68 46 M86 14 L86 46 M32 64 L32 96 M50 64 L50 96 M68 64 L68 96 M86 64 L86 96', ink: 'graphite', delay: 'd2' },
      { d: 'M19 22 C19 16.7, 27 16.7, 27 22 C27 27.3, 19 27.3, 19 22 M37 22 C37 16.7, 45 16.7, 45 22 C45 27.3, 37 27.3, 37 22 M55 22 C55 16.7, 63 16.7, 63 22 C63 27.3, 55 27.3, 55 22 M73 22 C73 16.7, 81 16.7, 81 22 C81 27.3, 73 27.3, 73 22 M91 22 C91 16.7, 99 16.7, 99 22 C99 27.3, 91 27.3, 91 22', ink: 'amber', delay: 'd3' },
      { d: 'M19 38 C19 32.7, 27 32.7, 27 38 C27 43.3, 19 43.3, 19 38 M37 38 C37 32.7, 45 32.7, 45 38 C45 43.3, 37 43.3, 37 38 M55 38 C55 32.7, 63 32.7, 63 38 C63 43.3, 55 43.3, 55 38', ink: 'amber', delay: 'd4' },
      { d: 'M19 72 C19 66.7, 27 66.7, 27 72 C27 77.3, 19 77.3, 19 72 M37 72 C37 66.7, 45 66.7, 45 72 C45 77.3, 37 77.3, 37 72 M55 72 C55 66.7, 63 66.7, 63 72 C63 77.3, 55 77.3, 55 72 M73 72 C73 66.7, 81 66.7, 81 72 C81 77.3, 73 77.3, 73 72 M91 72 C91 66.7, 99 66.7, 99 72 C99 77.3, 91 77.3, 91 72', ink: 'emerald', delay: 'd5' },
      { d: 'M107 72 C130 66, 130 44, 107 38 M113 33 L105 38 L112 44', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g2-number-bond',
    grade: 2,
    kind: 'sketch',
    label: 'Place-value number bond for 145',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M12 55 C12 31, 48 31, 48 55 C48 79, 12 79, 12 55', ink: 'graphite', delay: 'd1' },
      { d: 'M46 46 L80 22 M48 55 L80 55 M46 64 L80 88', ink: 'graphite', delay: 'd2' },
      { d: 'M80 22 C80 4.7, 128 4.7, 128 22 C128 39.3, 80 39.3, 80 22', ink: 'amber', delay: 'd3' },
      { d: 'M80 55 C80 37.7, 128 37.7, 128 55 C128 72.3, 80 72.3, 80 55', ink: 'teal', delay: 'd4' },
      { d: 'M80 88 C80 70.7, 128 70.7, 128 88 C128 105.3, 80 105.3, 80 88', ink: 'indigo', delay: 'd5' },
      { d: 'M20 49 L20 62 M26 48 L26 56 L33 56 M32 48 L32 62 M42 48 L36 48 L36 54 C42 53, 43 62, 35 62', ink: 'graphite', delay: 'd6' },
      { d: 'M91 16 L91 28 M102 16 C108 16, 108 28, 102 28 C96 28, 96 16, 102 16 M115 16 C121 16, 121 28, 115 28 C109 28, 109 16, 115 16', ink: 'amber', delay: 'd7' },
      { d: 'M94 49 L94 57 L102 57 M100 49 L100 62 M111 49 C117 49, 117 62, 111 62 C105 62, 105 49, 111 49', ink: 'teal', delay: 'd8' },
      { d: 'M100 84 C100 79, 108 79, 108 84 C108 88, 104 89, 104 92 M102 96 C102 93.3, 106 93.3, 106 96 C106 98.7, 102 98.7, 102 96', ink: 'indigo', delay: 'd9' },
    ],
  },
  {
    id: 'g2-base-ten-blocks',
    grade: 2,
    kind: 'sketch',
    label: 'Hundred flat, ten rods, and ones cubes',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 26 L62 26 L62 72 L16 72 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M31 26 L31 72 M46 26 L46 72 M16 41 L62 41 M16 56 L62 56', ink: 'graphite', delay: 'd2' },
      { d: 'M74 26 L84 26 L84 72 L74 72 Z M92 26 L102 26 L102 72 L92 72 Z', ink: 'amber', delay: 'd3' },
      { d: 'M112 32 L124 32 L124 44 L112 44 Z M112 54 L124 54 L124 66 L112 66 Z', ink: 'emerald', delay: 'd4' },
      { d: 'M16 84 L26 84 M32 84 L42 84 M48 84 L58 84 M74 84 L84 84 M90 84 L100 84 M110 84 L124 84', ink: 'indigo', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g2-open-number-line',
    grade: 2,
    kind: 'sketch',
    label: 'Open number line with friendly hops',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M12 76 L128 76', ink: 'graphite', delay: 'd1' },
      { d: 'M24 68 L24 84 M66 68 L66 84 M94 68 L94 84 M114 68 L114 84', ink: 'graphite', delay: 'd2' },
      { d: 'M24 68 C34 34, 56 34, 66 68', ink: 'emerald', delay: 'd3' },
      { d: 'M66 68 C73 42, 87 42, 94 68', ink: 'indigo', delay: 'd4' },
      { d: 'M94 68 C99 52, 109 52, 114 68', ink: 'amber', delay: 'd5' },
    ],
  },
  {
    id: 'g2-ruler-cm',
    grade: 2,
    kind: 'sketch',
    label: 'Centimeter ruler with crayon bar',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 54 L126 54 L126 82 L14 82 Z', ink: 'amber', delay: 'd1' },
      { d: 'M24 54 L24 68 M44 54 L44 68 M64 54 L64 68 M84 54 L84 68 M104 54 L104 68 M124 54 L124 68', ink: 'graphite', delay: 'd2' },
      { d: 'M34 54 L34 62 M54 54 L54 62 M74 54 L74 62 M94 54 L94 62 M114 54 L114 62', ink: 'graphite', delay: 'd3' },
      { d: 'M24 30 L84 30 L94 36 L84 42 L24 42 Z', ink: 'emerald', delay: 'd4' },
      { d: 'M24 22 L24 27 M24 44 L24 48 M24 50 L24 54 M24 84 L24 90 M94 22 L94 27 M94 44 L94 48 M94 50 L94 54 M94 84 L94 90', ink: 'indigo', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g2-coins-tray',
    grade: 2,
    kind: 'sketch',
    label: 'Quarter, nickel, penny, and dime coins',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 36 C16 12, 52 12, 52 36 C52 60, 16 60, 16 36 M20 36 C20 17.3, 48 17.3, 48 36 C48 54.7, 20 54.7, 20 36', ink: 'graphite', delay: 'd1' },
      { d: 'M25 32 C25 28, 32 28, 32 32 C32 36, 25 39, 25 42 L33 42 M42 29 L36 29 L36 35 C42 34, 43 42, 35 42', ink: 'indigo', delay: 'd2' },
      { d: 'M89 36 C89 16, 119 16, 119 36 C119 56, 89 56, 89 36 M92.5 36 C92.5 20.7, 115.5 20.7, 115.5 36 C115.5 51.3, 92.5 51.3, 92.5 36', ink: 'teal', delay: 'd3' },
      { d: 'M108 30 L100 30 L100 35 C108 34, 109 42, 100 42', ink: 'teal', delay: 'd4' },
      { d: 'M31 82 C31 64.7, 57 64.7, 57 82 C57 99.3, 31 99.3, 31 82 M34.5 82 C34.5 69.3, 53.5 69.3, 53.5 82 C53.5 94.7, 34.5 94.7, 34.5 82', ink: 'rose', delay: 'd5' },
      { d: 'M42 78 L44 76 L44 88 M41 88 L47 88', ink: 'rose', delay: 'd6' },
      { d: 'M87 82 C87 67.3, 109 67.3, 109 82 C109 96.7, 87 96.7, 87 82 M90 82 C90 71.3, 106 71.3, 106 82 C106 92.7, 90 92.7, 90 82', ink: 'amber', delay: 'd7' },
      { d: 'M93 78 L93 86 M101 78 C105 78, 105 86, 101 86 C97 86, 97 78, 101 78', ink: 'amber', delay: 'd8' },
    ],
  },
  {
    id: 'g2-clock-five',
    grade: 2,
    kind: 'sketch',
    label: 'Analog clock showing 2:25 skip-count petals',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 19 C118 19, 118 91, 70 91 C22 91, 22 19, 70 19', ink: 'graphite', delay: 'd1' },
      { d: 'M70 20 L70 25 M88 24 L85 28 M101 37 L97 40 M105 55 L100 55 M101 73 L97 70 M88 86 L85 82 M70 90 L70 85 M52 86 L55 82 M39 73 L43 70 M35 55 L40 55 M39 37 L43 40 M52 24 L55 28', ink: 'graphite', delay: 'd2' },
      { d: 'M70 55 L89 49', ink: 'amber', delay: 'd3' },
      { d: 'M70 55 L85 81', ink: 'indigo', delay: 'd4' },
      { d: 'M67.5 55 C67.5 51.7, 72.5 51.7, 72.5 55 C72.5 58.3, 67.5 58.3, 67.5 55', ink: 'graphite', delay: 'd5' },
      { d: 'M70 15 C82 8, 92 12, 90 20 M90 20 C102 18, 108 26, 105 35 M105 35 C115 40, 117 50, 110 55 M110 55 C117 62, 114 72, 105 75 M105 75 C106 85, 98 92, 90 90', ink: 'emerald', delay: 'd6' },
    ],
  },
  {
    id: 'g2-equal-shares',
    grade: 2,
    kind: 'sketch',
    label: 'Partitioned rectangle into equal thirds',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M20 26 L120 26 L120 84 L20 84 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M53 26 L53 84 M87 26 L87 84', ink: 'indigo', delay: 'd2' },
      { d: 'M24 32 L48 56 M24 52 L48 76 M24 68 L38 80', ink: 'rose', delay: 'd3' },
      { d: 'M58 32 L82 56 M58 52 L82 76', ink: 'emerald', delay: 'd4' },
    ],
  },
  {
    id: 'g2-array-4x5',
    grade: 2,
    kind: 'sketch',
    label: 'Equal rows rectangular counter array',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 28 C24 22.7, 32 22.7, 32 28 C32 33.3, 24 33.3, 24 28 M44 28 C44 22.7, 52 22.7, 52 28 C52 33.3, 44 33.3, 44 28 M64 28 C64 22.7, 72 22.7, 72 28 C72 33.3, 64 33.3, 64 28 M84 28 C84 22.7, 92 22.7, 92 28 C92 33.3, 84 33.3, 84 28 M104 28 C104 22.7, 112 22.7, 112 28 C112 33.3, 104 33.3, 104 28', ink: 'emerald', delay: 'd1' },
      { d: 'M24 46 C24 40.7, 32 40.7, 32 46 C32 51.3, 24 51.3, 24 46 M44 46 C44 40.7, 52 40.7, 52 46 C52 51.3, 44 51.3, 44 46 M64 46 C64 40.7, 72 40.7, 72 46 C72 51.3, 64 51.3, 64 46 M84 46 C84 40.7, 92 40.7, 92 46 C92 51.3, 84 51.3, 84 46 M104 46 C104 40.7, 112 40.7, 112 46 C112 51.3, 104 51.3, 104 46', ink: 'teal', delay: 'd2' },
      { d: 'M24 64 C24 58.7, 32 58.7, 32 64 C32 69.3, 24 69.3, 24 64 M44 64 C44 58.7, 52 58.7, 52 64 C52 69.3, 44 69.3, 44 64 M64 64 C64 58.7, 72 58.7, 72 64 C72 69.3, 64 69.3, 64 64 M84 64 C84 58.7, 92 58.7, 92 64 C92 69.3, 84 69.3, 84 64 M104 64 C104 58.7, 112 58.7, 112 64 C112 69.3, 104 69.3, 104 64', ink: 'emerald', delay: 'd3' },
      { d: 'M24 82 C24 76.7, 32 76.7, 32 82 C32 87.3, 24 87.3, 24 82 M44 82 C44 76.7, 52 76.7, 52 82 C52 87.3, 44 87.3, 44 82 M64 82 C64 76.7, 72 76.7, 72 82 C72 87.3, 64 87.3, 64 82 M84 82 C84 76.7, 92 76.7, 92 82 C92 87.3, 84 87.3, 84 82 M104 82 C104 76.7, 112 76.7, 112 82 C112 87.3, 104 87.3, 104 82', ink: 'teal', delay: 'd4' },
      { d: 'M16 24 C10 38, 10 72, 16 86', ink: 'amber', delay: 'd5' },
      { d: 'M24 16 C48 10, 92 10, 112 16', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g2-note-make-10',
    grade: 2,
    kind: 'handwriting',
    label: 'Handwritten bridge to ten decomposition cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M26 24 C26 17, 14 17, 14 24 C14 31, 26 31, 26 24 L26 40 C26 44, 17 45, 15 41', ink: 'teal', delay: 'd1' },
      { d: 'M34 30 L46 30 M40 24 L40 36', ink: 'graphite', delay: 'd2' },
      { d: 'M68 20 L56 20 L56 29 C67 28, 70 42, 55 42', ink: 'amber', delay: 'd3' },
      { d: 'M61 46 L48 60 M61 46 L76 60', ink: 'indigo', delay: 'd4' },
      { d: 'M46 64 L46 84 M72 64 L72 76 L84 76 M81 64 L81 84', ink: 'teal', delay: 'd5' },
      { d: 'M10 22 C6 54, 20 92, 48 90 C58 88, 56 60, 42 54 C30 48, 32 14, 20 14 C12 14, 10 18, 10 22', ink: 'rose', delay: 'd6' },
      { d: 'M46 92 C78 102, 104 90, 114 52 M108 58 L114 51 L119 59', ink: 'rose', delay: 'd7' },
      { d: 'M104 20 L104 46 M118 20 C128 20, 128 46, 118 46 C108 46, 108 20, 118 20', ink: 'emerald', delay: 'd8' },
    ],
  },
  {
    id: 'g2-note-skip-hops',
    grade: 2,
    kind: 'handwriting',
    label: 'Handwritten skip count by fives arcs and arrow',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 82 L126 82', ink: 'graphite', delay: 'd1' },
      { d: 'M16 64 C28 36, 48 36, 60 64', ink: 'emerald', delay: 'd2' },
      { d: 'M60 64 C72 36, 92 36, 104 64', ink: 'emerald', delay: 'd3' },
      { d: 'M24 24 L34 24 M29 19 L29 29 M48 16 L39 16 L39 22 C47 21, 49 30, 38 30', ink: 'amber', delay: 'd4' },
      { d: 'M68 24 L78 24 M73 19 L73 29 M92 16 L83 16 L83 22 C91 21, 93 30, 82 30', ink: 'amber', delay: 'd5' },
      { d: 'M108 48 L124 48 M118 41 L125 48 L118 55', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g2-note-even-pairs',
    grade: 2,
    kind: 'handwriting',
    label: 'Handwritten paired dots and check cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M21 34 C21 30, 27 30, 27 34 C27 38, 21 38, 21 34 M21 54 C21 50, 27 50, 27 54 C27 58, 21 58, 21 54 M43 34 C43 30, 49 30, 49 34 C49 38, 43 38, 43 34 M43 54 C43 50, 49 50, 49 54 C49 58, 43 58, 43 54 M65 34 C65 30, 71 30, 71 34 C71 38, 65 38, 65 34 M65 54 C65 50, 71 50, 71 54 C71 58, 65 58, 65 54', ink: 'indigo', delay: 'd1' },
      { d: 'M18 24 L30 24 L30 64 L18 64 Z', ink: 'emerald', delay: 'd2' },
      { d: 'M40 24 L52 24 L52 64 L40 64 Z', ink: 'emerald', delay: 'd3' },
      { d: 'M62 24 L74 24 L74 64 L62 64 Z', ink: 'emerald', delay: 'd4' },
      { d: 'M90 48 L100 58 L120 30', ink: 'emerald', delay: 'd5' },
      { d: 'M20 82 L30 82 M36 82 L46 82 M52 82 L62 82 M68 82 L78 82 M84 82 L94 82 M100 82 L114 82', ink: 'amber', delay: 'd6', dashed: true },
    ],
  },

  // Grade 3 (12 doodles: 6 sketches + 3 new sketches + 3 new handwriting)
  {
    id: 'g3-equal-groups',
    grade: 3,
    kind: 'sketch',
    label: 'Equal groups circles',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 55 C13 38, 38 37, 39 54 C40 71, 15 72, 14 55', ink: 'graphite', delay: 'd1' },
      { d: 'M55 48 C54 31, 80 30, 81 47 C82 64, 56 65, 55 48', ink: 'graphite', delay: 'd2' },
      { d: 'M97 57 C96 40, 122 39, 123 56 C124 73, 98 74, 97 57', ink: 'graphite', delay: 'd3' },
      { d: 'M19 50 C19 46, 25 46, 25 50 C25 54, 19 54, 19 50 M28 51 C28 47, 34 47, 34 51 C34 55, 28 55, 28 51 M23 60 C23 56, 29 56, 29 60 C29 64, 23 64, 23 60', ink: 'amber', delay: 'd4' },
      { d: 'M61 43 C61 39, 67 39, 67 43 C67 47, 61 47, 61 43 M70 44 C70 40, 76 40, 76 44 C76 48, 70 48, 70 44 M65 53 C65 49, 71 49, 71 53 C71 57, 65 57, 65 53', ink: 'amber', delay: 'd5' },
      { d: 'M102 52 C102 48, 108 48, 108 52 C108 56, 102 56, 102 52 M111 53 C111 49, 117 49, 117 53 C117 57, 111 57, 111 53 M106 62 C106 58, 112 58, 112 62 C112 66, 106 66, 106 62', ink: 'amber', delay: 'd6' },
    ],
  },
  {
    id: 'g3-tile-array',
    grade: 3,
    kind: 'sketch',
    label: 'Rectangular tile array with unit square',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 28 L112 26 L113 84 L29 85 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M28 47 L112 46 M29 66 L113 65', ink: 'graphite', delay: 'd2' },
      { d: 'M49 27 L50 85 M70 27 L71 84 M91 26 L92 84', ink: 'graphite', delay: 'd3' },
      { d: 'M20 30 C14 38, 15 74, 21 82', ink: 'amber', delay: 'd4' },
      { d: 'M32 18 C48 12, 92 12, 108 17', ink: 'teal', delay: 'd5' },
      { d: 'M32 32 L44 44 M32 41 L38 45 M39 29 L46 36', ink: 'rose', delay: 'd6' },
    ],
  },
  {
    id: 'g3-clock',
    grade: 3,
    kind: 'sketch',
    label: 'Analog clock showing 10:15 elapsed time sweep',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 19 C118 19, 118 91, 70 91 C22 91, 22 19, 70 19', ink: 'graphite', delay: 'd1' },
      { d: 'M70 20 L70 25 M88 24 L85 28 M101 37 L97 40 M105 55 L100 55 M104 62 L100 61 M100 69 L97 67 M95 78 L92 75 M88 86 L85 82 M82 88 L80 84 M76 90 L75 86 M70 90 L70 85 M52 86 L55 82 M39 73 L43 70 M35 55 L40 55 M39 37 L43 40 M52 24 L55 28', ink: 'graphite', delay: 'd2' },
      { d: 'M70 55 L54 43', ink: 'teal', delay: 'd3' },
      { d: 'M70 55 L99 55', ink: 'teal', delay: 'd4' },
      { d: 'M67.5 55 C67.5 51.7, 72.5 51.7, 72.5 55 C72.5 58.3, 67.5 58.3, 67.5 55', ink: 'graphite', delay: 'd5' },
      { d: 'M67 56.7 L62 59.6 M59 61.4 L54 64.3 M51 66 L46 68.9 M43 70.7 L39 73', ink: 'amber', delay: 'd6', dashed: true },
      { d: 'M78 60 L92 66 M72 64 L85 77 M63 64 L69 81 M54 66 L54 78', ink: 'rose', delay: 'd7' },
      { d: 'M113 55 C113 94, 64 106, 34 78 M32 85 L33 77 L41 79', ink: 'indigo', delay: 'd8' },
    ],
  },
  {
    id: 'g3-fraction-line',
    grade: 3,
    kind: 'sketch',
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
    kind: 'sketch',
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
    kind: 'sketch',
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
  {
    id: 'g3-bar-graph',
    grade: 3,
    kind: 'sketch',
    label: 'Scaled bar graph with scale ticks',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 20 L24 88 L122 88', ink: 'graphite', delay: 'd1' },
      { d: 'M19 36 L29 36 M19 53 L29 53 M19 70 L29 70', ink: 'graphite', delay: 'd2' },
      { d: 'M32 36 L44 36 M52 36 L64 36 M72 36 L84 36 M92 36 L104 36 M112 36 L122 36', ink: 'graphite', delay: 'd3', dashed: true },
      { d: 'M36 88 L36 53 L56 53 L56 88', ink: 'teal', delay: 'd4' },
      { d: 'M66 88 L66 28 L86 28 L86 88', ink: 'amber', delay: 'd5' },
      { d: 'M96 88 L96 44 L116 44 L116 88', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g3-balance-scale',
    grade: 3,
    kind: 'sketch',
    label: 'Mass balance scale with gram weights and pointer',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M46 94 L94 94 M70 94 L70 36 M60 94 L70 76 L80 94', ink: 'graphite', delay: 'd1' },
      { d: 'M24 38 L116 38', ink: 'graphite', delay: 'd2' },
      { d: 'M32 38 L20 68 L44 68 Z M18 68 C22 78, 42 78, 46 68', ink: 'teal', delay: 'd3' },
      { d: 'M108 38 L96 68 L120 68 Z M94 68 C98 78, 118 78, 122 68', ink: 'amber', delay: 'd4' },
      { d: 'M26 53 L38 53 L40 67 L24 67 Z M29 49 C29 45, 35 45, 35 49 M99 58 L106 58 L107 67 L98 67 Z M110 58 L117 58 L118 67 L109 67 Z', ink: 'indigo', delay: 'd5' },
      { d: 'M58 26 C64 16, 76 16, 82 26 M70 36 L70 15', ink: 'emerald', delay: 'd6' },
    ],
  },
  {
    id: 'g3-unit-squares',
    grade: 3,
    kind: 'sketch',
    label: 'Tiled unit-square corner with length brackets',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M32 24 L112 24 L112 44 L52 44 L52 84 L32 84 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M52 24 L52 44 M72 24 L72 44 M92 24 L92 44 M32 44 L52 44 M32 64 L52 64', ink: 'graphite', delay: 'd2' },
      { d: 'M60 84 L74 84 M84 84 L98 84 M106 84 L112 84 L112 78 M112 70 L112 56 M112 48 L112 44', ink: 'teal', delay: 'd3', dashed: true },
      { d: 'M32 16 C48 10, 96 10, 112 16', ink: 'amber', delay: 'd4' },
      { d: 'M22 24 C15 40, 15 68, 22 84', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g3-note-ops',
    grade: 3,
    kind: 'handwriting',
    label: 'Handwritten multiplication and division symbols',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M20 28 L56 66', ink: 'amber', delay: 'd1' },
      { d: 'M56 28 L20 66', ink: 'amber', delay: 'd2' },
      { d: 'M78 47 L122 47', ink: 'teal', delay: 'd3' },
      { d: 'M96 29 C96 23, 106 23, 106 29 C106 35, 96 35, 96 29', ink: 'teal', delay: 'd4' },
      { d: 'M96 65 C96 59, 106 59, 106 65 C106 71, 96 71, 96 65', ink: 'teal', delay: 'd5' },
      { d: 'M18 84 C48 92, 92 78, 122 84 C130 86, 126 95, 114 92', ink: 'graphite', delay: 'd6' },
    ],
  },
  {
    id: 'g3-note-equal',
    grade: 3,
    kind: 'handwriting',
    label: 'Handwritten equal question cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M12 56 L26 54 C26 44, 12 44, 11 56 C10 68, 25 69, 27 63', ink: 'graphite', delay: 'd1' },
      { d: 'M46 47 C38 43, 31 48, 31 57 C31 66, 39 69, 46 63 M46 45 L46 81 C46 83, 49 82, 51 78', ink: 'graphite', delay: 'd2' },
      { d: 'M54 46 L54 62 C54 68, 66 68, 68 58 L68 46 L69 67', ink: 'graphite', delay: 'd3' },
      { d: 'M89 48 C81 44, 74 49, 74 57 C74 66, 82 68, 89 62 M89 46 L90 67', ink: 'graphite', delay: 'd4' },
      { d: 'M97 26 L98 63 C98 67, 102 67, 104 64', ink: 'graphite', delay: 'd5' },
      { d: 'M110 34 C110 24, 125 24, 125 34 C125 42, 116 44, 117 53', ink: 'rose', delay: 'd6' },
      { d: 'M115 64 C115 61, 120 61, 120 64 C120 67, 115 67, 115 64', ink: 'rose', delay: 'd7' },
      { d: 'M12 88 C28 80, 42 94, 58 86 C74 78, 88 94, 104 86 C114 81, 122 86, 128 88', ink: 'teal', delay: 'd8' },
    ],
  },
  {
    id: 'g3-note-area',
    grade: 3,
    kind: 'handwriting',
    label: 'Handwritten area and L by W cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 82 L14 16 L84 16', ink: 'graphite', delay: 'd1' },
      { d: 'M42 32 C34 28, 27 33, 27 41 C27 49, 35 51, 42 45 M42 30 L43 50', ink: 'teal', delay: 'd2' },
      { d: 'M51 31 L51 50 M51 38 C54 31, 61 30, 64 34', ink: 'teal', delay: 'd3' },
      { d: 'M70 40 L85 38 C85 30, 70 30, 70 40 C69 50, 83 51, 86 46', ink: 'teal', delay: 'd4' },
      { d: 'M108 32 C100 28, 93 33, 93 41 C93 49, 101 51, 108 45 M108 30 L109 50', ink: 'teal', delay: 'd5' },
      { d: 'M30 62 L30 90 L48 90', ink: 'amber', delay: 'd6' },
      { d: 'M58 68 L74 86 M74 68 L58 86', ink: 'rose', delay: 'd7' },
      { d: 'M84 64 L91 90 L99 72 L107 90 L115 64', ink: 'indigo', delay: 'd8' },
      { d: 'M126 52 L126 98 L72 98', ink: 'graphite', delay: 'd9' },
    ],
  },

  // Grade 4 (12 doodles: 6 sketches + 3 new sketches + 3 new handwriting)
  {
    id: 'g4-factor-rainbow',
    grade: 4,
    kind: 'sketch',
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
    kind: 'sketch',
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
    kind: 'sketch',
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
    kind: 'sketch',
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
    kind: 'sketch',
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
    kind: 'sketch',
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
  {
    id: 'g4-right-angle',
    grade: 4,
    kind: 'sketch',
    label: 'Perpendicular rays with right-angle square',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M34 90 L34 18 M28 26 L34 17 L40 26', ink: 'graphite', delay: 'd1' },
      { d: 'M34 90 L122 90 M114 84 L123 90 L114 96', ink: 'graphite', delay: 'd2' },
      { d: 'M34 72 L52 72 L52 90', ink: 'rose', delay: 'd3' },
      { d: 'M34 90 L46 78 M54 70 L66 58 M74 50 L86 38 M94 30 L104 20', ink: 'amber', delay: 'd4', dashed: true },
      { d: 'M74 90 C74 68, 60 52, 34 50', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g4-decimal-line',
    grade: 4,
    kind: 'sketch',
    label: 'Zoomed tenths number line segment',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 30 L124 30 M28 24 L28 36 M112 24 L112 36', ink: 'graphite', delay: 'd1' },
      { d: 'M48 38 L38 48 M30 56 L20 66 M66 38 L82 48 M96 56 L114 66', ink: 'indigo', delay: 'd2', dashed: true },
      { d: 'M16 74 L124 74', ink: 'graphite', delay: 'd3' },
      { d: 'M20 65 L20 83 M30 69 L30 79 M40 69 L40 79 M50 69 L50 79 M60 69 L60 79 M70 67 L70 81 M80 69 L80 79 M90 69 L90 79 M100 69 L100 79 M110 69 L110 79 M120 65 L120 83', ink: 'teal', delay: 'd4' },
      { d: 'M50 86 C52 96, 78 96, 80 86', ink: 'amber', delay: 'd5' },
      { d: 'M77 74 C77 70, 83 70, 83 74 C83 78, 77 78, 77 74', ink: 'rose', delay: 'd6' },
    ],
  },
  {
    id: 'g4-partial-products',
    grade: 4,
    kind: 'sketch',
    label: 'Blank partial-products place-value frame',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M22 24 L120 24 L120 74 L22 74 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M62 24 L62 74 M96 24 L96 74 M22 50 L120 50', ink: 'graphite', delay: 'd2' },
      { d: 'M30 15 L54 15 M70 15 L88 15 M102 15 L114 15', ink: 'amber', delay: 'd3' },
      { d: 'M12 32 L12 44 M12 56 L12 68', ink: 'teal', delay: 'd4' },
      { d: 'M12 85 L18 85 M15 82 L15 88 M26 86 L56 86 M68 86 L94 86 M102 86 L116 86 M22 96 L120 96', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g4-note-times-ten',
    grade: 4,
    kind: 'handwriting',
    label: 'Handwritten times ten with place-value shift arrow',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 30 L50 58 M50 30 L24 58', ink: 'amber', delay: 'd1' },
      { d: 'M64 32 L72 22 L72 62 M62 62 L82 62', ink: 'teal', delay: 'd2' },
      { d: 'M98 22 C112 22, 114 62, 98 62 C82 62, 84 22, 98 22', ink: 'teal', delay: 'd3' },
      { d: 'M18 90 L38 90 M48 90 L68 90 M78 90 L98 90 M108 90 L126 90', ink: 'graphite', delay: 'd4' },
      { d: 'M114 82 C108 66, 94 66, 88 82', ink: 'indigo', delay: 'd5' },
      { d: 'M84 76 L88 83 L94 78', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g4-note-angle',
    grade: 4,
    kind: 'handwriting',
    label: 'Handwritten angle symbol, degree loop, and label',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M56 20 L26 48 L64 48', ink: 'amber', delay: 'd1' },
      { d: 'M44 48 C45 40, 41 35, 37 36', ink: 'amber', delay: 'd2' },
      { d: 'M88 26 C88 18, 100 18, 100 26 C100 34, 88 34, 88 26', ink: 'rose', delay: 'd3' },
      { d: 'M30 66 C22 61, 14 67, 14 76 C14 85, 23 87, 30 80 M30 64 L31 85', ink: 'graphite', delay: 'd4' },
      { d: 'M40 65 L40 85 M40 72 C43 63, 55 63, 56 72 L56 85', ink: 'graphite', delay: 'd5' },
      { d: 'M78 66 C70 62, 64 68, 64 76 C64 84, 71 86, 78 80 M78 64 L78 94 C78 100, 68 101, 64 96', ink: 'graphite', delay: 'd6' },
      { d: 'M89 54 L90 82 C90 86, 94 86, 96 83', ink: 'graphite', delay: 'd7' },
      { d: 'M104 75 L122 73 C122 63, 104 63, 104 75 C103 86, 119 87, 123 81', ink: 'graphite', delay: 'd8' },
    ],
  },
  {
    id: 'g4-note-compare',
    grade: 4,
    kind: 'handwriting',
    label: 'Handwritten less-than, equal, and greater-than symbols',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M42 28 L16 49 L42 70', ink: 'teal', delay: 'd1' },
      { d: 'M56 41 L84 41', ink: 'indigo', delay: 'd2' },
      { d: 'M56 57 L84 57', ink: 'indigo', delay: 'd3' },
      { d: 'M98 28 L124 49 L98 70', ink: 'amber', delay: 'd4' },
      { d: 'M16 86 C48 92, 92 82, 124 88', ink: 'graphite', delay: 'd5' },
      { d: 'M54 94 L86 94', ink: 'rose', delay: 'd6' },
    ],
  },

  // Grade 5 (12 doodles: 6 sketches + 3 new sketches + 3 new handwriting)
  {
    id: 'g5-unit-cube',
    grade: 5,
    kind: 'sketch',
    label: 'Isometric unit cube',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 L112 36 L70 57 L28 36 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M28 36 L29 76 L70 96 L70 57', ink: 'graphite', delay: 'd2' },
      { d: 'M112 36 L111 76 L70 96', ink: 'graphite', delay: 'd3' },
      { d: 'M70 18 L70 24 M70 28 L70 34 M70 38 L70 44 M70 48 L70 54', ink: 'emerald', delay: 'd4', dashed: true },
      { d: 'M32 74.5 L38 71.5 M42 69.5 L48 66.5 M51 65 L57 62 M61 60 L67 57 M108 74.5 L102 71.5 M98 69.5 L92 66.5 M89 65 L83 62 M79 60 L73 57', ink: 'emerald', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g5-area-box',
    grade: 5,
    kind: 'sketch',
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
    kind: 'sketch',
    label: 'Decimal shift curved hops',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M22 72 L40 72 M54 72 L72 72 M86 72 L104 72 M116 72 L128 72', ink: 'graphite', delay: 'd1' },
      { d: 'M44.5 68 C44.5 64.7, 49.5 64.7, 49.5 68 C49.5 71.3, 44.5 71.3, 44.5 68', ink: 'indigo', delay: 'd2' },
      { d: 'M47 60 C55 38, 72 38, 79 60', ink: 'indigo', delay: 'd3' },
      { d: 'M79 60 C87 38, 104 38, 111 60', ink: 'indigo', delay: 'd4' },
      { d: 'M106 54 L111 60 L116 54', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g5-coord-axes',
    grade: 5,
    kind: 'sketch',
    label: 'First quadrant coordinate axes',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 90 L29 18 M23 25 L29 17 L35 25', ink: 'graphite', delay: 'd1' },
      { d: 'M28 90 L122 89 M114 83 L123 89 L115 95', ink: 'graphite', delay: 'd2' },
      { d: 'M52 86 L52 94 M76 86 L76 94 M100 86 L100 94 M24 68 L32 68 M24 46 L32 46', ink: 'graphite', delay: 'd3' },
      { d: 'M76 85 L76 79 M76 75 L76 69 M76 65 L76 59 M76 55 L76 49 M32 46 L38 46 M43 46 L49 46 M54 46 L60 46 M65 46 L71 46', ink: 'teal', delay: 'd4', dashed: true },
      { d: 'M76 37 L79 44 L86 45 L80 49 L81 56 L76 52 L71 56 L72 49 L66 45 L73 44 Z', ink: 'teal', delay: 'd5' },
    ],
  },
  {
    id: 'g5-fraction-overlap',
    grade: 5,
    kind: 'sketch',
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
    kind: 'sketch',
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
  {
    id: 'g5-prism-layers',
    grade: 5,
    kind: 'sketch',
    label: 'Stacked rectangular prism layer slices',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 18 L112 31 L70 44 L28 31 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M49 24.5 L91 37.5 M49 37.5 L91 24.5', ink: 'teal', delay: 'd2' },
      { d: 'M28 31 L28 79 L70 92 L112 79 L112 31 M70 44 L70 92', ink: 'graphite', delay: 'd3' },
      { d: 'M28 47 L70 60 L112 47', ink: 'emerald', delay: 'd4' },
      { d: 'M28 63 L70 76 L112 63', ink: 'emerald', delay: 'd5' },
      { d: 'M119 31 C126 42, 126 68, 119 79', ink: 'amber', delay: 'd6' },
    ],
  },
  {
    id: 'g5-place-value-chart',
    grade: 5,
    kind: 'sketch',
    label: 'Decimal place-value chart with shift arc',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 34 L126 34 L126 82 L14 82 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M14 50 L126 50 M40 34 L40 82 M66 34 L66 82 M96 34 L96 82', ink: 'graphite', delay: 'd2' },
      { d: 'M20 42 L34 42 M46 42 L60 42 M74 42 L88 42 M102 42 L118 42', ink: 'teal', delay: 'd3' },
      { d: 'M63 72 C63 68, 69 68, 69 72 C69 76, 63 76, 63 72', ink: 'rose', delay: 'd4' },
      { d: 'M52 28 C58 14, 76 14, 82 28', ink: 'indigo', delay: 'd5' },
      { d: 'M77 23 L82 29 L87 22', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g5-fraction-bars-grid',
    grade: 5,
    kind: 'sketch',
    label: 'Subdivided unlike-fraction comparison strips',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 20 L124 20 L124 40 L16 40 Z M52 20 L52 40 M88 20 L88 40', ink: 'graphite', delay: 'd1' },
      { d: 'M22 24 L32 36 M32 24 L42 36 M40 24 L48 34', ink: 'teal', delay: 'd2' },
      { d: 'M16 48 L124 48 L124 68 L16 68 Z M43 48 L43 68 M70 48 L70 68 M97 48 L97 68', ink: 'graphite', delay: 'd3' },
      { d: 'M21 52 L31 64 M30 52 L39 63', ink: 'amber', delay: 'd4' },
      { d: 'M16 78 L124 78 L124 96 L16 96 Z', ink: 'indigo', delay: 'd5' },
      { d: 'M25 79 L25 85 M25 89 L25 95 M34 79 L34 85 M34 89 L34 95 M43 79 L43 85 M43 89 L43 95 M52 79 L52 85 M52 89 L52 95 M61 79 L61 85 M61 89 L61 95 M70 79 L70 85 M70 89 L70 95 M79 79 L79 85 M79 89 L79 95 M88 79 L88 85 M88 89 L88 95 M97 79 L97 85 M97 89 L97 95 M106 79 L106 85 M106 89 L106 95 M115 79 L115 85 M115 89 L115 95', ink: 'indigo', delay: 'd6', dashed: true },
    ],
  },
  {
    id: 'g5-note-units-cubed',
    grade: 5,
    kind: 'handwriting',
    label: 'Handwritten units cubed with mini wireframe cube',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M10 52 L10 74 C10 82, 24 82, 25 70 L25 52 L26 81', ink: 'graphite', delay: 'd1' },
      { d: 'M34 52 L34 81 M34 61 C37 50, 48 50, 49 61 L49 81', ink: 'graphite', delay: 'd2' },
      { d: 'M58 53 L58 81 M57 42 C57 39, 61 39, 61 42 C61 45, 57 45, 57 42', ink: 'graphite', delay: 'd3' },
      { d: 'M70 38 L70 76 C70 82, 76 82, 78 78 M64 53 L78 53', ink: 'graphite', delay: 'd4' },
      { d: 'M95 55 C86 50, 82 58, 88 64 C96 70, 94 82, 82 79', ink: 'graphite', delay: 'd5' },
      { d: 'M100 32 C108 28, 110 38, 102 41 C111 43, 110 53, 99 51', ink: 'emerald', delay: 'd6' },
      { d: 'M104 72 L120 72 L120 88 L104 88 Z', ink: 'teal', delay: 'd7' },
      { d: 'M112 64 L128 64 L128 80 L120 88 M104 72 L112 64 M120 72 L128 64', ink: 'teal', delay: 'd8' },
      { d: 'M10 92 L94 92', ink: 'amber', delay: 'd9' },
    ],
  },
  {
    id: 'g5-note-xy',
    grade: 5,
    kind: 'handwriting',
    label: 'Handwritten ordered pair (x, y) with axis ticks',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M28 24 C16 38, 16 64, 28 78', ink: 'graphite', delay: 'd1' },
      { d: 'M36 38 L56 66 M56 38 L36 66', ink: 'teal', delay: 'd2' },
      { d: 'M64 64 C66 69, 64 76, 59 79', ink: 'graphite', delay: 'd3' },
      { d: 'M76 38 L86 64 M98 38 L80 84', ink: 'indigo', delay: 'd4' },
      { d: 'M106 24 C118 38, 118 64, 106 78', ink: 'graphite', delay: 'd5' },
      { d: 'M18 94 L122 94 M18 86 L18 98', ink: 'amber', delay: 'd6' },
      { d: 'M46 89 L46 98 M87 89 L87 98', ink: 'amber', delay: 'd7' },
    ],
  },
  {
    id: 'g5-note-check',
    grade: 5,
    kind: 'handwriting',
    label: 'Handwritten check and remainder cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 34 L24 46 L40 20', ink: 'emerald', delay: 'd1' },
      { d: 'M58 31 C46 28, 44 48, 58 47', ink: 'graphite', delay: 'd2' },
      { d: 'M64 20 L64 48 M64 36 C67 29, 75 29, 76 37 L76 48', ink: 'graphite', delay: 'd3' },
      { d: 'M82 38 L94 36 C94 29, 82 29, 82 38 C81 47, 92 48, 95 43', ink: 'graphite', delay: 'd4' },
      { d: 'M108 31 C98 29, 97 47, 108 46', ink: 'graphite', delay: 'd5' },
      { d: 'M114 20 L114 48 M124 30 L114 39 L124 48', ink: 'graphite', delay: 'd6' },
      { d: 'M130 20 L130 39 M128 46 C128 43.3, 132 43.3, 132 46 C132 48.7, 128 48.7, 128 46', ink: 'emerald', delay: 'd7' },
      { d: 'M30 70 L30 92 M30 78 C34 70, 41 69, 44 74 M50 81 L64 79 C64 70, 50 70, 50 81 C49 91, 62 92, 65 87', ink: 'indigo', delay: 'd8' },
      { d: 'M72 71 L72 92 M72 77 C75 69, 83 70, 84 78 L84 92 M84 77 C87 69, 95 70, 96 78 L96 92', ink: 'indigo', delay: 'd9' },
      { d: 'M104 69 C104 61, 118 61, 118 69 C118 76, 110 78, 111 85 M109 93 C109 90, 113 90, 113 93 C113 96, 109 96, 109 93', ink: 'rose', delay: 'd10' },
    ],
  },
];

export const RARE_NOTEBOOK_SCRIBBLES: readonly ScribbleDef[] = [
  {
    id: 'rare-cool-s',
    grade: 'all',
    kind: 'rare',
    label: 'Classic pointed notebook S doodle',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M46 28 L46 47 M70 28 L70 47 M94 28 L94 47', ink: 'graphite', delay: 'd1' },
      { d: 'M46 63 L46 82 M70 63 L70 82 M94 63 L94 82', ink: 'graphite', delay: 'd2' },
      { d: 'M46 47 L70 63 M70 47 L94 63', ink: 'graphite', delay: 'd3' },
      { d: 'M94 47 L82 55 M46 63 L58 55', ink: 'graphite', delay: 'd4' },
      { d: 'M46 28 L70 11 L94 28', ink: 'graphite', delay: 'd5' },
      { d: 'M46 82 L70 99 L94 82', ink: 'graphite', delay: 'd6' },
      { d: 'M26 24 L26 36 M20 30 L32 30 M114 74 L114 86 M108 80 L120 80', ink: 'amber', delay: 'd7' },
      { d: 'M109 32 L115 32 M112 29 L112 35 M25 78 L31 78 M28 75 L28 81', ink: 'teal', delay: 'd8' },
    ],
  },
  {
    id: 'rare-penrose-triangle',
    grade: 'all',
    kind: 'rare',
    label: 'Impossible Penrose triangle optical illusion',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M31 93 L109 93 L115.5 81.8', ink: 'graphite', delay: 'd1' },
      { d: 'M115.5 81.8 L76.5 14.2 L63.5 14.2', ink: 'graphite', delay: 'd2' },
      { d: 'M63.5 14.2 L24.5 81.8 L31 93', ink: 'graphite', delay: 'd3' },
      { d: 'M115.5 81.8 L50.5 81.8 L70 48', ink: 'graphite', delay: 'd4' },
      { d: 'M63.5 14.2 L96 70.5 L57 70.5', ink: 'graphite', delay: 'd5' },
      { d: 'M31 93 L63.5 36.7 L83 70.5', ink: 'graphite', delay: 'd6' },
      { d: 'M42 91 L47 83.5 M56 91 L61 83.5 M70 91 L75 83.5 M84 91 L89 83.5 M98 91 L103 83.5', ink: 'indigo', delay: 'd7', dashed: true },
    ],
  },
  {
    id: 'rare-paper-airplane',
    grade: 'all',
    kind: 'rare',
    label: 'Folded paper airplane with loop-de-loop trail',
    viewBox: '0 0 140 110',
    strokes: [
      {
        d: 'M14 92 C21 89, 27 86, 33 82 M39 77 C44 72, 48 66, 48 59 M46 53 C43 48, 36 48, 32 52 M28 58 C27 64, 30 70, 36 72 M43 73 C49 72, 55 70, 61 67 M67 64 L73 61',
        ink: 'teal',
        delay: 'd1',
        dashed: true,
      },
      { d: 'M64 41 L124 20 L104 68', ink: 'graphite', delay: 'd2' },
      { d: 'M64 41 L82 53 L124 20', ink: 'graphite', delay: 'd3' },
      { d: 'M104 68 L88 57 L124 20', ink: 'graphite', delay: 'd4' },
      { d: 'M82 53 L84 68 L94 61', ink: 'amber', delay: 'd5' },
      { d: 'M56 35 L66 32 M96 76 L106 72', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'rare-fortune-teller',
    grade: 'all',
    kind: 'rare',
    label: 'Origami paper fortune teller sketch',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M26 14 L114 14 L114 96 L26 96 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M26 14 L114 96 M114 14 L26 96', ink: 'graphite', delay: 'd2' },
      { d: 'M70 14 L114 55 L70 96 L26 55 Z', ink: 'teal', delay: 'd3' },
      { d: 'M70 20 L70 27 M70 33 L70 40 M70 70 L70 77 M70 83 L70 90 M32 55 L40 55 M46 55 L54 55 M86 55 L94 55 M100 55 L108 55', ink: 'indigo', delay: 'd4', dashed: true },
      { d: 'M44 21 C44 15.7, 52 15.7, 52 21 C52 26.3, 44 26.3, 44 21', ink: 'rose', delay: 'd5' },
      { d: 'M88 21 L96 21 M92 17 L92 25', ink: 'amber', delay: 'd6' },
      { d: 'M48 84 L53 93 L43 93 Z', ink: 'emerald', delay: 'd7' },
      { d: 'M92 84 L97 89 L92 94 L87 89 Z', ink: 'indigo', delay: 'd8' },
    ],
  },
  {
    id: 'rare-shooting-star',
    grade: 'all',
    kind: 'rare',
    label: 'One-stroke shooting star with comet tail',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M98 12 L113.3 59 L73.3 30 L122.7 30 L82.7 59 Z', ink: 'amber', delay: 'd1' },
      { d: 'M14 90 C36 84, 58 70, 74 48', ink: 'teal', delay: 'd2' },
      { d: 'M24 98 C48 92, 72 78, 86 62', ink: 'indigo', delay: 'd3' },
      { d: 'M18 76 C23 74, 27 72, 31 69 M37 65 C41 62, 45 59, 49 56 M54 51 C58 48, 61 45, 64 41 M68 36 L71 32 M44 96 C49 94, 54 91, 58 88', ink: 'rose', delay: 'd4', dashed: true },
      { d: 'M36 52 L44 52 M40 48 L40 56', ink: 'amber', delay: 'd5' },
      { d: 'M56 78 L61 83 L56 88 L51 83 Z', ink: 'emerald', delay: 'd6' },
    ],
  },
  {
    id: 'rare-fibonacci-spiral',
    grade: 'all',
    kind: 'rare',
    label: 'Fibonacci golden squares and spiral shell',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 22 L122 22 L122 86 L18 86 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M82 22 L82 86 M82 62 L122 62 M98 62 L98 86 M82 70 L98 70 M90 62 L90 70', ink: 'graphite', delay: 'd2' },
      { d: 'M98 70 C98 65.6, 94.4 62, 90 62 C85.6 62, 82 65.6, 82 70 C82 78.8, 89.2 86, 98 86 C111.3 86, 122 75.3, 122 62 C122 39.9, 104.1 22, 82 22 C46.7 22, 18 50.7, 18 86', ink: 'teal', delay: 'd3' },
      { d: 'M36 68 L42 62 M54 44 L60 38 M88 30 L85 38 M112 42 L104 46 M110 72 L104 68 M92 78 L94 72', ink: 'amber', delay: 'd4', dashed: true },
      { d: 'M87.5 66 C87.5 62.7, 92.5 62.7, 92.5 66 C92.5 69.3, 87.5 69.3, 87.5 66', ink: 'indigo', delay: 'd5' },
    ],
  },
];

export function getScribblePool(grade?: GradeId): readonly ScribbleDef[] {
  if (grade === undefined) return NOTEBOOK_SCRIBBLES;
  const matched = NOTEBOOK_SCRIBBLES.filter((item) => item.grade === grade);
  return matched.length > 0 ? matched : NOTEBOOK_SCRIBBLES;
}

export function getRareScribblePool(_grade?: GradeId): readonly ScribbleDef[] {
  return RARE_NOTEBOOK_SCRIBBLES;
}

export function pickNextScribble(
  grade: GradeId | undefined,
  excludeIds: ReadonlySet<string>,
  rng: () => number = Math.random,
  options?: PickScribbleOptions
): ScribbleDef {
  if (options?.allowRare) {
    const rareChance = options.rareChance ?? RARE_SCRIBBLE_CHANCE;
    const rareRoll = (options.rareRng ?? rng)();
    const rarePool = getRareScribblePool(grade);
    if (rarePool.length > 0 && rareRoll < rareChance) {
      const rareCandidates = rarePool.filter((item) => !excludeIds.has(item.id));
      const rareSource = rareCandidates.length > 0 ? rareCandidates : rarePool;
      const rareIdx = Math.floor(rng() * rareSource.length);
      return rareSource[Math.min(Math.max(rareIdx, 0), rareSource.length - 1)];
    }
  }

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
