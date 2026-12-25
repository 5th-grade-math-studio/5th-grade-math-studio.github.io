import type { GradeId } from '../data/curriculum.ts';

export type ScribbleInk = 'graphite' | 'amber' | 'emerald' | 'indigo' | 'teal' | 'rose';
export type ScribbleDelay = 'd1' | 'd2' | 'd3' | 'd4' | 'd5' | 'd6' | 'd7' | 'd8' | 'd9' | 'd10';
export type ScribbleSlotId = 'tl' | 'ml' | 'bl' | 'tr' | 'mr' | 'br';
export type ScribbleKind = 'sketch' | 'handwriting';

export interface ScribbleStroke {
  d: string;
  ink: ScribbleInk;
  delay: ScribbleDelay;
  dashed?: boolean;
}

export interface ScribbleDef {
  id: string;
  grade: GradeId;
  kind: ScribbleKind;
  label: string;
  viewBox: string;
  strokes: ScribbleStroke[];
}

export const LEFT_SCRIBBLE_SLOTS: readonly ScribbleSlotId[] = ['tl', 'ml', 'bl'] as const;
export const RIGHT_SCRIBBLE_SLOTS: readonly ScribbleSlotId[] = ['tr', 'mr', 'br'] as const;

export const NOTEBOOK_SCRIBBLES: readonly ScribbleDef[] = [
  // Grade 2 (12 doodles: 9 sketches + 3 handwriting)
  {
    id: 'g2-ten-frame',
    grade: 2,
    kind: 'sketch',
    label: 'Double ten-frame counters sketch',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M18 28 L122 28 L122 76 L18 76 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M18 52 L122 52', ink: 'graphite', delay: 'd2' },
      { d: 'M39 28 L39 76 M60 28 L60 76 M81 28 L81 76 M102 28 L102 76', ink: 'graphite', delay: 'd3' },
      { d: 'M28 40 C24 35, 34 35, 30 40 C34 45, 24 45, 28 40 M49 40 C45 35, 55 35, 51 40 C55 45, 45 45, 49 40 M70 40 C66 35, 76 35, 72 40 C76 45, 66 45, 70 40', ink: 'amber', delay: 'd4' },
      { d: 'M91 40 C87 35, 97 35, 93 40 C97 45, 87 45, 91 40 M112 40 C108 35, 118 35, 114 40 C118 45, 108 45, 112 40', ink: 'emerald', delay: 'd5' },
      { d: 'M28 64 C24 59, 34 59, 30 64 C34 69, 24 69, 28 64 M49 64 C45 59, 55 59, 51 64 C55 69, 45 69, 49 64', ink: 'rose', delay: 'd6' },
    ],
  },
  {
    id: 'g2-number-bond',
    grade: 2,
    kind: 'sketch',
    label: 'Whole and two parts number bond',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 C86 16, 86 42, 70 42 C54 42, 54 16, 70 16', ink: 'graphite', delay: 'd1' },
      { d: 'M60 40 L40 68 M80 40 L100 68', ink: 'graphite', delay: 'd2' },
      { d: 'M36 66 C50 66, 50 92, 36 92 C22 92, 22 66, 36 66', ink: 'amber', delay: 'd3' },
      { d: 'M104 66 C118 66, 118 92, 104 92 C90 92, 90 66, 104 66', ink: 'indigo', delay: 'd4' },
      { d: 'M100 74 C100 69, 109 69, 109 75 C109 79, 104 80, 104 85 M104 89 l0.5 0.5', ink: 'indigo', delay: 'd5' },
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
      { d: 'M74 84 L90 84 M98 84 L114 84 M120 84 L126 84', ink: 'indigo', delay: 'd5', dashed: true },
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
      { d: 'M24 44 L24 52 M94 44 L94 52', ink: 'indigo', delay: 'd5', dashed: true },
    ],
  },
  {
    id: 'g2-coins-tray',
    grade: 2,
    kind: 'sketch',
    label: 'Quarter, dime, nickel, and penny coins',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M34 32 C50 32, 50 58, 34 58 C18 58, 18 32, 34 32', ink: 'graphite', delay: 'd1' },
      { d: 'M72 34 C84 34, 84 54, 72 54 C60 54, 60 34, 72 34', ink: 'teal', delay: 'd2' },
      { d: 'M106 31 C120 31, 120 57, 106 57 C92 57, 92 31, 106 31', ink: 'indigo', delay: 'd3' },
      { d: 'M52 64 C64 64, 64 88, 52 88 C40 88, 40 64, 52 64', ink: 'rose', delay: 'd4' },
      { d: 'M86 64 C98 64, 98 88, 86 88 C74 88, 74 64, 86 64', ink: 'amber', delay: 'd5' },
    ],
  },
  {
    id: 'g2-clock-five',
    grade: 2,
    kind: 'sketch',
    label: 'Analog clock counting by fives',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M70 16 C96 16, 112 34, 112 56 C112 78, 94 94, 70 94 C46 94, 28 78, 28 56 C28 34, 44 16, 70 16', ink: 'graphite', delay: 'd1' },
      { d: 'M70 22 L70 29 M106 55 L99 55 M70 88 L70 81 M34 55 L41 55', ink: 'graphite', delay: 'd2' },
      { d: 'M70 55 L88 46', ink: 'amber', delay: 'd3' },
      { d: 'M70 55 L94 74', ink: 'indigo', delay: 'd4' },
      { d: 'M74 12 C94 12, 112 24, 118 42', ink: 'emerald', delay: 'd5' },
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
    label: 'Equal rows rectangular tile array',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 24 L116 24 L116 86 L24 86 Z', ink: 'graphite', delay: 'd1' },
      { d: 'M24 44 L116 44 M24 65 L116 65', ink: 'emerald', delay: 'd2' },
      { d: 'M47 24 L47 86 M70 24 L70 86 M93 24 L93 86', ink: 'emerald', delay: 'd3' },
      { d: 'M16 26 C10 38, 10 72, 16 84', ink: 'amber', delay: 'd4' },
      { d: 'M28 16 C48 10, 92 10, 112 16', ink: 'indigo', delay: 'd5' },
    ],
  },
  {
    id: 'g2-note-make-10',
    grade: 2,
    kind: 'handwriting',
    label: 'Handwritten make a ten loop cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M16 64 L16 34 M32 48 C32 34, 52 34, 52 48 C52 62, 32 62, 32 48', ink: 'emerald', delay: 'd1' },
      { d: 'M64 49 L86 49 M75 38 L75 60', ink: 'amber', delay: 'd2' },
      { d: 'M98 34 L122 34 L122 64 L98 64 Z', ink: 'indigo', delay: 'd3' },
      { d: 'M18 82 C48 92, 92 92, 122 80', ink: 'teal', delay: 'd4' },
      { d: 'M116 74 L124 80 L116 87', ink: 'teal', delay: 'd5' },
    ],
  },
  {
    id: 'g2-note-skip-hops',
    grade: 2,
    kind: 'handwriting',
    label: 'Handwritten skip count arcs and arrow',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M14 78 L126 78', ink: 'graphite', delay: 'd1' },
      { d: 'M16 58 C28 30, 48 30, 60 58', ink: 'emerald', delay: 'd2' },
      { d: 'M60 58 C72 30, 92 30, 104 58', ink: 'emerald', delay: 'd3' },
      { d: 'M30 22 L42 22 M36 16 L36 28', ink: 'amber', delay: 'd4' },
      { d: 'M74 22 L86 22 M80 16 L80 28', ink: 'amber', delay: 'd5' },
      { d: 'M108 42 L124 42 M118 35 L125 42 L118 49', ink: 'indigo', delay: 'd6' },
    ],
  },
  {
    id: 'g2-note-even-pairs',
    grade: 2,
    kind: 'handwriting',
    label: 'Handwritten paired dots and check cue',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M24 34 l0.5 0.5 M24 54 l0.5 0.5 M46 34 l0.5 0.5 M46 54 l0.5 0.5 M68 34 l0.5 0.5 M68 54 l0.5 0.5', ink: 'indigo', delay: 'd1' },
      { d: 'M18 24 L30 24 L30 64 L18 64 Z', ink: 'emerald', delay: 'd2' },
      { d: 'M40 24 L52 24 L52 64 L40 64 Z', ink: 'emerald', delay: 'd3' },
      { d: 'M62 24 L74 24 L74 64 L62 64 Z', ink: 'emerald', delay: 'd4' },
      { d: 'M90 48 L100 58 L120 30', ink: 'emerald', delay: 'd5' },
      { d: 'M20 82 L44 82 M56 82 L80 82 M92 82 L116 82', ink: 'amber', delay: 'd6', dashed: true },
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
      { d: 'M22 50 l0.5 0.5 M31 51 l0.5 0.5 M26 60 l0.5 0.5', ink: 'amber', delay: 'd4' },
      { d: 'M64 43 l0.5 0.5 M73 44 l0.5 0.5 M68 53 l0.5 0.5', ink: 'amber', delay: 'd5' },
      { d: 'M105 52 l0.5 0.5 M114 53 l0.5 0.5 M109 62 l0.5 0.5', ink: 'amber', delay: 'd6' },
    ],
  },
  {
    id: 'g3-tile-array',
    grade: 3,
    kind: 'sketch',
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
    kind: 'sketch',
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
    label: 'Equal-mass balance scale',
    viewBox: '0 0 140 110',
    strokes: [
      { d: 'M46 94 L94 94 M70 94 L70 36 M60 94 L70 76 L80 94', ink: 'graphite', delay: 'd1' },
      { d: 'M24 38 L116 36', ink: 'graphite', delay: 'd2' },
      { d: 'M32 38 L20 68 L44 68 Z M18 68 C22 78, 42 78, 46 68', ink: 'teal', delay: 'd3' },
      { d: 'M108 36 L96 66 L120 66 Z M94 66 C98 76, 118 76, 122 66', ink: 'amber', delay: 'd4' },
      { d: 'M26 59 L38 59 L38 68 L26 68 Z M102 57 L114 57 L114 66 L102 66 Z', ink: 'indigo', delay: 'd5' },
      { d: 'M70 24 L70 34 M65 28 L75 28', ink: 'emerald', delay: 'd6' },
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
      { d: 'M70 16 L70 54', ink: 'emerald', delay: 'd4', dashed: true },
      { d: 'M29 76 L70 56 M111 76 L70 56', ink: 'emerald', delay: 'd5', dashed: true },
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
      { d: 'M46 68 C45 64, 49 64, 48 68 C47 71, 46 70, 46 68', ink: 'indigo', delay: 'd2' },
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
      { d: 'M76 89 L76 46 M28 46 L76 46', ink: 'teal', delay: 'd4', dashed: true },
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
      { d: 'M130 20 L130 39 M129 46 C129 44, 132 44, 132 46 C132 48, 129 48, 129 46', ink: 'emerald', delay: 'd7' },
      { d: 'M30 70 L30 92 M30 78 C34 70, 41 69, 44 74 M50 81 L64 79 C64 70, 50 70, 50 81 C49 91, 62 92, 65 87', ink: 'indigo', delay: 'd8' },
      { d: 'M72 71 L72 92 M72 77 C75 69, 83 70, 84 78 L84 92 M84 77 C87 69, 95 70, 96 78 L96 92', ink: 'indigo', delay: 'd9' },
      { d: 'M104 69 C104 61, 118 61, 118 69 C118 76, 110 78, 111 85 M109 93 C109 90, 113 90, 113 93 C113 96, 109 96, 109 93', ink: 'rose', delay: 'd10' },
    ],
  },
];

export function getScribblePool(grade?: GradeId): readonly ScribbleDef[] {
  if (grade === undefined) return NOTEBOOK_SCRIBBLES;
  const matched = NOTEBOOK_SCRIBBLES.filter((item) => item.grade === grade);
  return matched.length > 0 ? matched : NOTEBOOK_SCRIBBLES;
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
