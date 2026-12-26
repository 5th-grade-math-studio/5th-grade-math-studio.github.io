import {
  BarChart3,
  Box,
  Clock,
  Compass,
  GitCommitHorizontal,
  Grid2x2,
  Layers,
  LayoutGrid,
  MapPin,
  Plus,
  Ruler,
  Sandwich,
  Scale,
  Shapes,
  Slash,
  Sparkles,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { StudioMode } from '../components/ModeSwitcher.tsx';
import type { AppCapabilities, AppDomain } from './appRegistry.ts';

export type GradeId = 0 | 1 | 2 | 3 | 4 | 5; // 0 = Kindergarten internally

export const TARGET_UNITS_PER_GRADE = 7;

export interface GradeAccentDef {
  grade: GradeId;
  label: string;          // 'Kindergarten' | 'Grade 1' .. 'Grade 5'
  shortLabel: string;     // 'K' | 'G1' .. 'G5'
  badgeNumeral: string;   // 'K' | '1' .. '5'
  ccssPrefix: string;     // 'K' | '1' .. '5'
  hubPath: string;        // '/grade-k' | '/grade-1' .. '/grade-5'
  routePrefix: string;    // '/gk' | '/g1' | '/g2' | '/g3' | '/g4' | ''
  badgeCls: string;
  accentBorder: string;
  accentBg: string;
  accentText: string;
  buttonCls: string;
  ringCls: string;
  pillActiveCls: string;
}

export const GRADE_ACCENTS: Record<GradeId, GradeAccentDef> = {
  0: {
    grade: 0,
    label: 'Kindergarten',
    shortLabel: 'K',
    badgeNumeral: 'K',
    ccssPrefix: 'K',
    hubPath: '/grade-k',
    routePrefix: '/gk',
    badgeCls: 'bg-rose-700 text-white',
    accentBorder: 'border-rose-300',
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-800',
    buttonCls: 'bg-rose-700 text-white hover:bg-rose-800',
    ringCls: 'hover:border-rose-500/60 focus-visible:ring-rose-500',
    pillActiveCls: 'border-rose-700 bg-rose-700 text-white shadow-xs',
  },
  1: {
    grade: 1,
    label: 'Grade 1',
    shortLabel: 'G1',
    badgeNumeral: '1',
    ccssPrefix: '1',
    hubPath: '/grade-1',
    routePrefix: '/g1',
    badgeCls: 'bg-sky-700 text-white',
    accentBorder: 'border-sky-300',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-800',
    buttonCls: 'bg-sky-700 text-white hover:bg-sky-800',
    ringCls: 'hover:border-sky-500/60 focus-visible:ring-sky-500',
    pillActiveCls: 'border-sky-700 bg-sky-700 text-white shadow-xs',
  },
  2: {
    grade: 2,
    label: 'Grade 2',
    shortLabel: 'G2',
    badgeNumeral: '2',
    ccssPrefix: '2',
    hubPath: '/grade-2',
    routePrefix: '/g2',
    badgeCls: 'bg-emerald-700 text-white',
    accentBorder: 'border-emerald-300',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    buttonCls: 'bg-emerald-700 text-white hover:bg-emerald-800',
    ringCls: 'hover:border-emerald-500/60 focus-visible:ring-emerald-500',
    pillActiveCls: 'border-emerald-700 bg-emerald-700 text-white shadow-xs',
  },
  3: {
    grade: 3,
    label: 'Grade 3',
    shortLabel: 'G3',
    badgeNumeral: '3',
    ccssPrefix: '3',
    hubPath: '/grade-3',
    routePrefix: '/g3',
    badgeCls: 'bg-amber-700 text-white',
    accentBorder: 'border-amber-300',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    buttonCls: 'bg-amber-700 text-white hover:bg-amber-800',
    ringCls: 'hover:border-amber-500/60 focus-visible:ring-amber-500',
    pillActiveCls: 'border-amber-700 bg-amber-700 text-white shadow-xs',
  },
  4: {
    grade: 4,
    label: 'Grade 4',
    shortLabel: 'G4',
    badgeNumeral: '4',
    ccssPrefix: '4',
    hubPath: '/grade-4',
    routePrefix: '/g4',
    badgeCls: 'bg-indigo-600 text-white',
    accentBorder: 'border-indigo-300',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-800',
    buttonCls: 'bg-indigo-600 text-white hover:bg-indigo-700',
    ringCls: 'hover:border-indigo-500/60 focus-visible:ring-indigo-500',
    pillActiveCls: 'border-indigo-600 bg-indigo-600 text-white shadow-xs',
  },
  5: {
    grade: 5,
    label: 'Grade 5',
    shortLabel: 'G5',
    badgeNumeral: '5',
    ccssPrefix: '5',
    hubPath: '/grade-5',
    routePrefix: '',
    badgeCls: 'bg-teal-700 text-white',
    accentBorder: 'border-teal-300',
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-800',
    buttonCls: 'bg-teal-700 text-white hover:bg-teal-800',
    ringCls: 'hover:border-teal-600/60 focus-visible:ring-teal-600',
    pillActiveCls: 'border-teal-700 bg-teal-700 text-white shadow-xs',
  },
};

export function parseGradeId(raw: string | number | undefined | null): GradeId | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 0 && raw <= 5 ? (raw as GradeId) : null;
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return null;
  if (
    normalized === '0' ||
    normalized === 'k' ||
    normalized === 'kindergarten' ||
    normalized === 'kinder' ||
    normalized === 'gk' ||
    normalized === 'grade-k'
  ) {
    return 0;
  }
  if (/^[1-5]$/.test(normalized)) {
    return Number(normalized) as GradeId;
  }
  const prefixed = /^(?:g|grade-)([1-5])$/.exec(normalized);
  if (prefixed) {
    return Number(prefixed[1]) as GradeId;
  }
  return null;
}

export function formatGradeShort(grade: GradeId): 'K' | 'G1' | 'G2' | 'G3' | 'G4' | 'G5' {
  return GRADE_ACCENTS[grade].shortLabel as 'K' | 'G1' | 'G2' | 'G3' | 'G4' | 'G5';
}

export function formatGradeLabel(grade: GradeId): string {
  return GRADE_ACCENTS[grade].label;
}

export function formatGradeParam(grade: GradeId): string {
  return grade === 0 ? 'k' : String(grade);
}

export function getGradeCcssPrefix(grade: GradeId): 'K' | '1' | '2' | '3' | '4' | '5' {
  return GRADE_ACCENTS[grade].ccssPrefix as 'K' | '1' | '2' | '3' | '4' | '5';
}

export function getGradeHubPath(grade: GradeId): string {
  return GRADE_ACCENTS[grade].hubPath;
}

export function getGradeRoutePrefix(grade: GradeId): string {
  return GRADE_ACCENTS[grade].routePrefix;
}

export function getGradeAccent(grade: GradeId): GradeAccentDef {
  return GRADE_ACCENTS[grade];
}

export interface StudioCardDef {
  title: string;
  desc: string;
  path: string;
  primaryMode: StudioMode;
  accentBox: string;
  primaryBtn: string;
  icon: LucideIcon;
  standardTag: string;
  standardsFull: string;
  skillsSummary: string;
  domain?: AppDomain;
  capabilities?: Partial<AppCapabilities>;
}

export interface CurriculumUnitDef {
  id: string;
  unitNumber: number;
  emoji: string;
  title: string;
  summary: string;
  badgeCls: string;
  studios: StudioCardDef[];
}

export interface GradeCurriculum {
  grade: GradeId;
  domain?: AppDomain;
  label: string;
  shortLabel: string;
  hubPath: string;
  routePrefix: string;
  badgeCls: string;
  accentBorder: string;
  accentBg: string;
  accentText: string;
  buttonCls: string;
  ringCls: string;
  pillActiveCls: string;
  tagline: string;
  heroSummary: string;
  units: CurriculumUnitDef[];
}

export interface CurriculumTotals {
  gradeCount: number;
  unitCount: number;
  studioCount: number;
  gradeRangeLabel: string;
}

export const GRADE_LIST: GradeCurriculum[] = [
  {
    grade: 0,
    label: GRADE_ACCENTS[0].label,
    shortLabel: GRADE_ACCENTS[0].shortLabel,
    hubPath: GRADE_ACCENTS[0].hubPath,
    routePrefix: GRADE_ACCENTS[0].routePrefix,
    badgeCls: GRADE_ACCENTS[0].badgeCls,
    accentBorder: GRADE_ACCENTS[0].accentBorder,
    accentBg: GRADE_ACCENTS[0].accentBg,
    accentText: GRADE_ACCENTS[0].accentText,
    buttonCls: GRADE_ACCENTS[0].buttonCls,
    ringCls: GRADE_ACCENTS[0].ringCls,
    pillActiveCls: GRADE_ACCENTS[0].pillActiveCls,
    tagline: 'Counting & subitizing 1–10, comparing groups, 2D & 3D shapes, making 10, teen numbers (11–19), and size comparison.',
    heroSummary:
      'Choose any curriculum unit below for Sandbox modeling, Demo walkthroughs, Guided practice, or Sprint fluency. All 7 units and 7 studios are live.',
    units: [
      {
        id: 'unit-1',
        unitNumber: 1,
        emoji: '⭐',
        title: 'Counting & Subitizing 1–10',
        summary: 'One-to-one counting in lines, arrays, circles, and scatters plus instant dot-pattern, 5-frame, and 10-frame subitizing.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Counting & Subitizing 1–10',
            standardTag: 'K.CC.A.1–3, K.CC.B.4–5',
            standardsFull: 'K.CC.A.1, K.CC.A.2, K.CC.A.3, K.CC.B.4, K.CC.B.5',
            skillsSummary: '1-to-1 counting 1–10, counting forward, dot patterns, 5-frame & 10-frame subitizing',
            desc: 'Touch-to-count stars, apples, cubes, and ducks in lines, arrays, circles, or scatters and subitize quick dot, 5-frame, and 10-frame cards.',
            path: '/gk/unit-1/counting-10',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Sparkles,
          },
        ],
      },
      {
        id: 'unit-2',
        unitNumber: 2,
        emoji: '⚖️',
        title: 'Comparing Groups & Numbers 1–10',
        summary: 'One-to-one matching lines to tell More, Fewer, or Same and comparing written numerals 1–10.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Comparing Groups & Numbers 1–10',
            standardTag: 'K.CC.C.6–7',
            standardsFull: 'K.CC.C.6, K.CC.C.7',
            skillsSummary: '1-to-1 matching lines, more/fewer/same, numeral comparison 1–10',
            desc: 'Draw matching lines between two groups of objects on 10-frames and compare written numerals 1–10 on a counting line.',
            path: '/gk/unit-2/compare-numbers',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Scale,
          },
        ],
      },
      {
        id: 'unit-3',
        unitNumber: 3,
        emoji: '🔺',
        title: 'Flat Shapes All Around Us',
        summary: 'Identifying circles, triangles, squares, rectangles, and hexagons regardless of tilt, plus position words and shape puzzles.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Flat Shapes All Around Us',
            standardTag: 'K.G.A.1–3, K.G.B.4–6',
            standardsFull: 'K.G.A.1, K.G.A.2, K.G.A.3, K.G.B.4, K.G.B.5, K.G.B.6',
            skillsSummary: '2D shape sides & corners, orientation invariance, position words, shape puzzles',
            desc: 'Rotate flat shapes to check sides and corners, explore above/below/beside/behind scenes, and build bigger shapes from smaller puzzle pieces.',
            path: '/gk/unit-3/flat-shapes',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Shapes,
          },
        ],
      },
      {
        id: 'unit-4',
        unitNumber: 4,
        emoji: '➕',
        title: 'Understanding Addition & Subtraction',
        summary: 'Acting out concrete put-together and take-apart story mats within 10 using 10-frames and number bonds.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Understanding Addition & Subtraction',
            standardTag: 'K.OA.A.1–2',
            standardsFull: 'K.OA.A.1, K.OA.A.2',
            skillsSummary: 'Put-together (+) and take-away (−) story mats, 10-frames, number bonds within 10',
            desc: 'Act out put-together and take-away stories with ducks, apples, blocks, and birds on interactive 10-frame and number-bond story mats.',
            path: '/gk/unit-4/add-sub-stories',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Plus,
          },
        ],
      },
      {
        id: 'unit-5',
        unitNumber: 5,
        emoji: '🔟',
        title: 'Composing & Making 10',
        summary: 'Shaking & spilling two-color counters, finding Friends of 10, and building fast fluency within 5.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Composing & Making 10',
            standardTag: 'K.OA.A.3–5',
            standardsFull: 'K.OA.A.3, K.OA.A.4, K.OA.A.5',
            skillsSummary: 'Friends of 10, Shake & Spill decomposition, number bonds, fluency within 5',
            desc: 'Find missing Friends of 10 on 10-frames, Shake & Spill two-color counters into number bonds, and practice fast facts within 5.',
            path: '/gk/unit-5/make-10',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Grid2x2,
          },
        ],
      },
      {
        id: 'unit-6',
        unitNumber: 6,
        emoji: '🧮',
        title: 'Teen Numbers (11–19) & Counting to 20',
        summary: 'Building teen numbers (11–19) as "10 and some more ones" on double 10-frames, rekenreks, and counting to 20.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Teen Numbers (11–19) & Counting to 20',
            standardTag: 'K.NBT.A.1, K.CC.A.1–3',
            standardsFull: 'K.NBT.A.1, K.CC.A.1, K.CC.A.2, K.CC.A.3',
            skillsSummary: '10 and some more (11–19), double 10-frame, 20-bead rekenrek, count to 20',
            desc: 'See teen numbers 11–19 as 1 full ten and 1–9 extra ones on double 10-frames, rekenreks, and number bonds, plus count forward to 20.',
            path: '/gk/unit-6/teen-numbers',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Layers,
          },
        ],
      },
      {
        id: 'unit-7',
        unitNumber: 7,
        emoji: '🧊',
        title: 'Solid Shapes & Comparing Size',
        summary: 'Exploring 3D solids (cube, sphere, cone, cylinder), comparing length/weight/capacity, and sorting objects to count.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Solid Shapes & Comparing Size',
            standardTag: 'K.G.A.2–3, K.G.B.4, K.MD.A–B',
            standardsFull: 'K.G.A.2, K.G.A.3, K.G.B.4, K.MD.A.1, K.MD.A.2, K.MD.B.3',
            skillsSummary: '3D solids (cube, sphere, cone, cylinder), longer/heavier/capacity, sort & count',
            desc: 'Inspect 3D solid faces and roll/slide/stack properties, compare length, weight, and capacity, and sort items into category graphs.',
            path: '/gk/unit-7/solid-shapes-measure',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Box,
          },
        ],
      },
    ],
  },
  {
    grade: 1,
    label: GRADE_ACCENTS[1].label,
    shortLabel: GRADE_ACCENTS[1].shortLabel,
    hubPath: GRADE_ACCENTS[1].hubPath,
    routePrefix: GRADE_ACCENTS[1].routePrefix,
    badgeCls: GRADE_ACCENTS[1].badgeCls,
    accentBorder: GRADE_ACCENTS[1].accentBorder,
    accentBg: GRADE_ACCENTS[1].accentBg,
    accentText: GRADE_ACCENTS[1].accentText,
    buttonCls: GRADE_ACCENTS[1].buttonCls,
    ringCls: GRADE_ACCENTS[1].ringCls,
    pillActiveCls: GRADE_ACCENTS[1].pillActiveCls,
    tagline: 'Fluency within 20, number bonds, tens & ones to 120, adding within 100, length, shapes & time.',
    heroSummary:
      'Choose any curriculum unit below for Sandbox modeling, Demo walkthroughs, Guided practice, or Sprint fluency. All 7 units and 7 studios are live.',
    units: [
      {
        id: 'unit-1',
        unitNumber: 1,
        emoji: '🔟',
        title: 'Add, Subtract & Organize Data',
        summary: 'Adding and subtracting within 10 using 10-frames plus organizing up to 3 categories with tallies and 1:1 charts.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Add, Subtract & Organize Data',
            standardTag: '1.OA.C.5–6, 1.MD.C.4',
            standardsFull: '1.OA.C.5, 1.OA.C.6, 1.MD.C.4',
            skillsSummary: '10-frame fluency within 10, count-on/count-back, 3-category tally & 1:1 charts',
            desc: 'Model addition and subtraction within 10 on interactive 10-frames and organize class data into tally and 1:1 category charts.',
            path: '/g1/unit-1/add-sub-data',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: BarChart3,
          },
        ],
      },
      {
        id: 'unit-2',
        unitNumber: 2,
        emoji: '🔗',
        title: 'Addition & Subtraction Stories',
        summary: 'Solving story problems with number bonds, unknown addends, three addends, and true/false equal signs.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Addition & Subtraction Stories',
            standardTag: '1.OA.A.1–2, 1.OA.B.4, 1.OA.D.7–8',
            standardsFull: '1.OA.A.1, 1.OA.A.2, 1.OA.B.4, 1.OA.D.7, 1.OA.D.8',
            skillsSummary: 'Number-bond stories, 3-addend sums, unknown addends, true/false = balance scale',
            desc: 'Connect story problems to part-whole number bonds, find unknown addends, and test true/false equations on a balance scale.',
            path: '/g1/unit-2/story-problems',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: Scale,
          },
        ],
      },
      {
        id: 'unit-3',
        unitNumber: 3,
        emoji: '🧮',
        title: 'Add & Subtract Within 20',
        summary: 'Using Make-a-10, doubles, and related facts on double 10-frames and 20-bead rekenreks.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Add & Subtract Within 20',
            standardTag: '1.OA.B.3, 1.OA.C.6',
            standardsFull: '1.OA.B.3, 1.OA.C.6',
            skillsSummary: 'Make-a-10 on double 10-frames, 20-bead rekenrek, step-back to 10, commutative pairs',
            desc: 'Bridge through 10 on double 10-frames and 20-bead rekenreks to master addition and subtraction strategies within 20.',
            path: '/g1/unit-3/within-20',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: Plus,
          },
        ],
      },
      {
        id: 'unit-4',
        unitNumber: 4,
        emoji: '💯',
        title: 'Numbers to 99 & Place Value',
        summary: 'Understanding tens and ones, counting to 120, spotting 120-chart patterns, and comparing two-digit numbers.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Numbers to 99 & Place Value',
            standardTag: '1.NBT.A.1, 1.NBT.B.2–3',
            standardsFull: '1.NBT.A.1, 1.NBT.B.2, 1.NBT.B.3',
            skillsSummary: 'Tens & ones base-10 blocks, 120-chart count patterns, < = > two-digit comparison',
            desc: 'Build two-digit numbers with tens rods and ones cubes, explore patterns on a 120-chart, and compare numbers using <, =, and >.',
            path: '/g1/unit-4/numbers-to-99',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: Sparkles,
          },
        ],
      },
      {
        id: 'unit-5',
        unitNumber: 5,
        emoji: '➕',
        title: 'Adding Within 100',
        summary: 'Adding multiples of 10, making a new ten with base-ten blocks, and finding 10 more or 10 less.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Adding Within 100',
            standardTag: '1.NBT.C.4–6',
            standardsFull: '1.NBT.C.4, 1.NBT.C.5, 1.NBT.C.6',
            skillsSummary: 'Add/subtract multiples of 10, make a new ten, 10 more / 10 less mental shifts',
            desc: 'Add within 100 by combining tens and ones, bundling 10 ones into a new ten, and jumping 10 more or 10 less.',
            path: '/g1/unit-5/adding-within-100',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: Layers,
          },
        ],
      },
      {
        id: 'unit-6',
        unitNumber: 6,
        emoji: '📏',
        title: 'Length Measurement',
        summary: 'Ordering three objects by length and measuring by laying unit cubes end-to-end without gaps or overlaps.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Length Measurement',
            standardTag: '1.MD.A.1–2',
            standardsFull: '1.MD.A.1, 1.MD.A.2',
            skillsSummary: 'Order 3 objects longest to shortest, iterate non-overlapping unit cubes',
            desc: 'Compare and order three objects indirectly by length and measure lengths by placing unit cubes end-to-end with no gaps or overlaps.',
            path: '/g1/unit-6/length-measurement',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: Ruler,
          },
        ],
      },
      {
        id: 'unit-7',
        unitNumber: 7,
        emoji: '🕒',
        title: 'Shapes & Telling Time',
        summary: 'Defining 2D/3D shape attributes, composing shapes, partitioning halves and quarters, and telling hour/half-hour time.',
        badgeCls: 'bg-sky-700 text-white',
        studios: [
          {
            title: 'Shapes & Telling Time',
            standardTag: '1.G.A.1–3, 1.MD.B.3',
            standardsFull: '1.G.A.1, 1.G.A.2, 1.G.A.3, 1.MD.B.3',
            skillsSummary: 'Defining 2D/3D attributes, composite shapes, halves & quarters, hour & half-hour clocks',
            desc: 'Sort 2D and 3D shapes by defining attributes, build composite shapes, share into halves and fourths, and tell time to the hour and half-hour.',
            path: '/g1/unit-7/geometry-time',
            primaryMode: 'explore',
            accentBox: 'border-sky-300 bg-sky-50 text-sky-800',
            primaryBtn: 'bg-sky-700 hover:bg-sky-800',
            icon: Clock,
          },
        ],
      },
    ],
  },
  {
    grade: 2,
    label: GRADE_ACCENTS[2].label,
    shortLabel: GRADE_ACCENTS[2].shortLabel,
    hubPath: GRADE_ACCENTS[2].hubPath,
    routePrefix: GRADE_ACCENTS[2].routePrefix,
    badgeCls: GRADE_ACCENTS[2].badgeCls,
    accentBorder: GRADE_ACCENTS[2].accentBorder,
    accentBg: GRADE_ACCENTS[2].accentBg,
    accentText: GRADE_ACCENTS[2].accentText,
    buttonCls: GRADE_ACCENTS[2].buttonCls,
    ringCls: GRADE_ACCENTS[2].ringCls,
    pillActiveCls: GRADE_ACCENTS[2].pillActiveCls,
    tagline: 'Addition & subtraction to 1,000, number lines, length, time, money, and equal groups.',
    heroSummary:
      'Choose any curriculum unit below for Sandbox modeling, Demo walkthroughs, Guided practice, or Sprint fluency. All 7 units and 7 studios are live.',
    units: [
      {
        id: 'unit-1',
        unitNumber: 1,
        emoji: '📊',
        title: 'Add, Subtract & Data',
        summary: 'Addition and subtraction fluency within 20 plus 1:1 unscaled picture and bar graphs.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Add, Subtract & Picture/Bar Graphs',
            standardTag: '2.OA.A–B, 2.MD.D.10',
            standardsFull: '2.OA.A.1, 2.OA.B.2, 2.MD.D.10',
            skillsSummary: 'Make-a-10 within 20, ten frames, rekenrek, 1:1 picture & bar graphs',
            desc: 'Build addition and subtraction fluency within 20 on ten frames and rekenreks, and read or build 1:1 picture and bar graphs.',
            path: '/g2/unit-1/add-sub-data',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: BarChart3,
          },
        ],
      },
      {
        id: 'unit-2',
        unitNumber: 2,
        emoji: '🧱',
        title: 'Add & Subtract Within 100',
        summary: 'Two-digit addition and subtraction with base-ten regrouping and number-bond story problems.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Add & Subtract Within 100',
            standardTag: '2.NBT.B.5, 2.OA.A.1',
            standardsFull: '2.NBT.B.5, 2.OA.A.1',
            skillsSummary: 'Base-10 regrouping (bundle/unbundle 10), number-bond story problems',
            desc: 'Regroup tens and ones with interactive base-ten blocks and solve one- and two-step story problems using number bonds.',
            path: '/g2/unit-2/add-sub-100',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: Plus,
          },
        ],
      },
      {
        id: 'unit-3',
        unitNumber: 3,
        emoji: '📏',
        title: 'Measuring Length',
        summary: 'Measuring in inches and centimeters, comparing lengths, and building whole-unit line plots.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Measuring Length & Line Plots',
            standardTag: '2.MD.A.1–4, 2.MD.B.5, 2.MD.D.9',
            standardsFull: '2.MD.A.1, 2.MD.A.2, 2.MD.A.3, 2.MD.A.4, 2.MD.B.5, 2.MD.D.9',
            skillsSummary: 'Inch & centimeter rulers, off-zero start, comparing lengths, line plots',
            desc: 'Measure objects in inches and centimeters on interactive rulers, compare lengths, and build whole-unit line plots.',
            path: '/g2/unit-3/measuring-length',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: Ruler,
          },
        ],
      },
      {
        id: 'unit-4',
        unitNumber: 4,
        emoji: '🐸',
        title: 'Addition & Subtraction on the Number Line',
        summary: 'Modeling sums and differences within 100 as friendly +10/+1 and −10/−1 jumps.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Add & Subtract on the Number Line',
            standardTag: '2.MD.B.6, 2.NBT.B.5',
            standardsFull: '2.MD.B.6, 2.NBT.B.5',
            skillsSummary: 'Open number line +10/+1 and −10/−1 jumps, friendly-10 bridges',
            desc: 'Represent sums and differences within 100 as +10, +1, −10, and −1 hops along an interactive open number line.',
            path: '/g2/unit-4/number-line-ops',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: GitCommitHorizontal,
          },
        ],
      },
      {
        id: 'unit-5',
        unitNumber: 5,
        emoji: '💯',
        title: 'Numbers to 1,000',
        summary: 'Three-digit place value, expanded and word forms, skip-counting by 5s/10s/100s, and < = > compare.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Place Value to 1,000',
            standardTag: '2.NBT.A.1–4',
            standardsFull: '2.NBT.A.1, 2.NBT.A.2, 2.NBT.A.3, 2.NBT.A.4',
            skillsSummary: 'Hundreds/tens/ones blocks, expanded/word form, skip-count 5s/10s/100s, < = >',
            desc: 'Model 3-digit numbers up to 1,000 with base-ten blocks, skip-count by 5s, 10s, and 100s, and compare with <, =, and >.',
            path: '/g2/unit-5/numbers-to-1000',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: Sparkles,
          },
        ],
      },
      {
        id: 'unit-6',
        unitNumber: 6,
        emoji: '🪙',
        title: 'Geometry, Time, and Money',
        summary: 'Telling time to 5 minutes, counting US coins and bills, polygon attributes, and equal shares.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Shapes, Time & Money',
            standardTag: '2.G.A.1–3, 2.MD.C.7–8',
            standardsFull: '2.G.A.1, 2.G.A.2, 2.G.A.3, 2.MD.C.7, 2.MD.C.8',
            skillsSummary: 'Clock to 5 minutes (a.m./p.m.), coins & bills, 2D/3D shapes & equal shares',
            desc: 'Tell time to the nearest 5 minutes, count US coins and dollar bills, identify polygons and cubes, and partition halves, thirds, and fourths.',
            path: '/g2/unit-6/geometry-time-money',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: Clock,
          },
        ],
      },
      {
        id: 'unit-7',
        unitNumber: 7,
        emoji: '🧩',
        title: 'Add & Subtract Within 1,000 & Equal Groups',
        summary: 'Three-digit addition and subtraction with regrouping, odd/even pairing, and 5×5 arrays.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Add & Subtract Within 1,000 & Equal Groups',
            standardTag: '2.NBT.B.7–9, 2.OA.C.3–4',
            standardsFull: '2.NBT.B.7, 2.NBT.B.8, 2.NBT.B.9, 2.OA.C.3, 2.OA.C.4',
            skillsSummary: '3-digit add/sub with regrouping, odd/even pairs, 5×5 rectangular arrays',
            desc: 'Add and subtract within 1,000 with concrete place-value regrouping, test odd and even pairs, and build up to 5×5 arrays.',
            path: '/g2/unit-7/add-sub-1000-arrays',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: LayoutGrid,
          },
        ],
      },
    ],
  },
  {
    grade: 3,
    label: GRADE_ACCENTS[3].label,
    shortLabel: GRADE_ACCENTS[3].shortLabel,
    hubPath: GRADE_ACCENTS[3].hubPath,
    routePrefix: GRADE_ACCENTS[3].routePrefix,
    badgeCls: GRADE_ACCENTS[3].badgeCls,
    accentBorder: GRADE_ACCENTS[3].accentBorder,
    accentBg: GRADE_ACCENTS[3].accentBg,
    accentText: GRADE_ACCENTS[3].accentText,
    buttonCls: GRADE_ACCENTS[3].buttonCls,
    ringCls: GRADE_ACCENTS[3].ringCls,
    pillActiveCls: GRADE_ACCENTS[3].pillActiveCls,
    tagline: 'Multiplication, area, arithmetic, division, fractions, measurement, and shapes.',
    heroSummary:
      'Choose any curriculum unit below for Sandbox modeling, Demo walkthroughs, Guided practice, or Sprint fluency. All 7 units and 8 studios are live.',
    units: [
      {
        id: 'unit-1',
        unitNumber: 1,
        emoji: '✖️',
        title: 'Introducing Multiplication',
        summary: 'Understanding equal groups, rectangular arrays, skip counting, and scaled picture and bar graphs.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Equal Groups & Arrays',
            standardTag: '3.OA.A.1–3',
            standardsFull: '3.OA.A.1, 3.OA.A.2, 3.OA.A.3',
            skillsSummary: 'Equal-group bags, tile arrays, commutative flip, skip counting',
            desc: 'Build equal-group bags and rectangular tile arrays, flip rows and columns to see commutativity, and skip count by 2s–10s.',
            path: '/g3/unit-1/equal-groups',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: LayoutGrid,
          },
          {
            title: 'Scaled Picture & Bar Graphs',
            standardTag: '3.MD.B.3',
            standardsFull: '3.MD.B.3',
            skillsSummary: 'Picture & bar graphs with ×2, ×5, ×10 scale keys and comparisons',
            desc: 'Read and build scaled picture and bar graphs using ×2, ×5, and ×10 keys, total prompts, and comparison questions.',
            path: '/g3/unit-1/scaled-graphs',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: BarChart3,
          },
        ],
      },
      {
        id: 'unit-2',
        unitNumber: 2,
        emoji: '📐',
        title: 'Area and Multiplication',
        summary: 'Tiling rectangles, side-length multiplication, and splitting composite areas.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Area and Multiplication',
            standardTag: '3.MD.C.5–7',
            standardsFull: '3.MD.C.5, 3.MD.C.6, 3.MD.C.7',
            skillsSummary: 'Unit-square tiling, distributive split, composite L-shape area',
            desc: 'Tile unit-square rectangles, split arrays with the distributive property, and decompose composite L-shapes into two rectangles.',
            path: '/g3/unit-2/area-multiplication',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Grid2x2,
          },
        ],
      },
      {
        id: 'unit-3',
        unitNumber: 3,
        emoji: '➕',
        title: 'Wrapping Up Addition & Subtraction Within 1,000',
        summary: 'Place-value rounding to 10/100 and multi-digit regrouping fluency.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Add & Subtract Within 1,000',
            standardTag: '3.NBT.A.1–2',
            standardsFull: '3.NBT.A.1, 3.NBT.A.2',
            skillsSummary: 'Rounding number line (10/100), vertical regrouping, borrowing across zeros',
            desc: 'Round numbers to the nearest 10 or 100 on a number line and solve 3-digit addition and subtraction with regrouping and borrowing across zeros.',
            path: '/g3/unit-3/add-sub-1000',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Plus,
          },
        ],
      },
      {
        id: 'unit-4',
        unitNumber: 4,
        emoji: '➗',
        title: 'Relating Multiplication to Division',
        summary: 'Fact families, equal sharing/grouping, and unknown-factor problems.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Relating Multiplication to Division',
            standardTag: '3.OA.A–C',
            standardsFull: '3.OA.A.2, 3.OA.A.3, 3.OA.B.6, 3.OA.C.7',
            skillsSummary: 'Fact-family triangles, equal sharing vs. grouping, unknown-factor division',
            desc: 'Connect multiplication and division with fact-family triangles, model equal sharing and equal grouping, and solve unknown-factor problems.',
            path: '/g3/unit-4/multiplication-division',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Slash,
          },
        ],
      },
      {
        id: 'unit-5',
        unitNumber: 5,
        emoji: '🍰',
        title: 'Fractions as Numbers',
        summary: 'Unit fractions, number line plots, equivalence, and comparison.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Fractions as Numbers',
            standardTag: '3.NF.A.1–3',
            standardsFull: '3.NF.A.1, 3.NF.A.2, 3.NF.A.3',
            skillsSummary: 'Unit-fraction jumps on 0–3 number lines, equivalence, fraction comparison',
            desc: 'Plot unit and non-unit fractions on 0–1, 0–2, and 0–3 number lines, match equivalent strips and whole numbers, and compare fractions.',
            path: '/g3/unit-5/fractions-number-line',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: GitCommitHorizontal,
          },
        ],
      },
      {
        id: 'unit-6',
        unitNumber: 6,
        emoji: '⏱️',
        title: 'Measuring Length, Time, Liquid Volume & Weight',
        summary: 'Elapsed time, rulers to quarter inches, liters, grams, and line plots.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Measurement, Time & Line Plots',
            standardTag: '3.MD.A–B',
            standardsFull: '3.MD.A.1, 3.MD.A.2, 3.MD.B.4',
            skillsSummary: 'Analog clock & elapsed time, quarter-inch rulers & line plots, liters & grams',
            desc: 'Tell time to the minute and jump along elapsed-time lines, measure to quarter inches with line plots, and read liters and grams.',
            path: '/g3/unit-6/measurement-time',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Clock,
          },
        ],
      },
      {
        id: 'unit-7',
        unitNumber: 7,
        emoji: '⬡',
        title: 'Two-Dimensional Shapes and Perimeter',
        summary: 'Classifying quadrilaterals and finding polygon perimeter.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Shapes and Perimeter',
            standardTag: '3.G.A.1, 3.MD.D.8',
            standardsFull: '3.G.A.1, 3.MD.D.8',
            skillsSummary: 'Quadrilateral attributes, polygon perimeter & missing sides, same area vs. perimeter',
            desc: 'Classify quadrilaterals by right angles, parallel sides, and equal lengths, find missing polygon sides, and compare area vs. perimeter.',
            path: '/g3/unit-7/shapes-perimeter',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Shapes,
          },
        ],
      },
    ],
  },
  {
    grade: 4,
    label: GRADE_ACCENTS[4].label,
    shortLabel: GRADE_ACCENTS[4].shortLabel,
    hubPath: GRADE_ACCENTS[4].hubPath,
    routePrefix: GRADE_ACCENTS[4].routePrefix,
    badgeCls: GRADE_ACCENTS[4].badgeCls,
    accentBorder: GRADE_ACCENTS[4].accentBorder,
    accentBg: GRADE_ACCENTS[4].accentBg,
    accentText: GRADE_ACCENTS[4].accentText,
    buttonCls: GRADE_ACCENTS[4].buttonCls,
    ringCls: GRADE_ACCENTS[4].ringCls,
    pillActiveCls: GRADE_ACCENTS[4].pillActiveCls,
    tagline: 'Factors, fractions, multi-digit ops, measurement, and angles.',
    heroSummary:
      'Choose any curriculum unit below for Sandbox modeling, Demo walkthroughs, Guided practice, or Sprint fluency. All 7 units and 7 studios are live.',
    units: [
      {
        id: 'unit-1',
        unitNumber: 1,
        emoji: '🧱',
        title: 'Factors and Multiples',
        summary: 'Building factor rectangles, sorting prime and composite numbers, and spotting multiples patterns on a 100-chart.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'Factors, Primes & Multiples',
            standardTag: '4.OA.B.4',
            standardsFull: '4.OA.B.4',
            skillsSummary: 'Factor rectangle builder, prime vs. composite sorter, 100-chart multiples',
            desc: 'Build every factor rectangle for a number, sort primes from composites, and uncover multiples patterns on a 100-chart.',
            path: '/g4/unit-1/factors-multiples',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Shapes,
          },
        ],
      },
      {
        id: 'unit-2',
        unitNumber: 2,
        emoji: '📏',
        title: 'Fraction Equivalence and Comparison',
        summary: 'Visual fraction strips, benchmark comparisons, and equivalent fractions.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'Fraction Equivalence and Comparison',
            standardTag: '4.NF.A.1–2',
            standardsFull: '4.NF.A.1, 4.NF.A.2',
            skillsSummary: 'Visual fraction strips, 1/2 benchmark number line, fraction comparisons',
            desc: 'Split and scale visual fraction strips to prove equivalence, compare fractions to 0, 1/2, and 1 benchmarks, and test fraction pairs.',
            path: '/g4/unit-2/fraction-equivalence',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Scale,
          },
        ],
      },
      {
        id: 'unit-3',
        unitNumber: 3,
        emoji: '🧩',
        title: 'Extending Operations to Fractions',
        summary: 'Adding/subtracting like denominators, mixed numbers, and whole × fraction.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'Extending Operations to Fractions',
            standardTag: '4.NF.B.3–4',
            standardsFull: '4.NF.B.3, 4.NF.B.4',
            skillsSummary: 'Like-denominator add/subtract, mixed-number regrouping, whole × fraction',
            desc: 'Add and subtract like-denominator fractions, borrow and regroup mixed numbers with visual bars, and multiply whole numbers by fractions.',
            path: '/g4/unit-3/fraction-operations',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Layers,
          },
        ],
      },
      {
        id: 'unit-4',
        unitNumber: 4,
        emoji: '💯',
        title: 'From Hundredths to Hundred Thousands',
        summary: 'Large whole-number place value, rounding, and tenths/hundredths decimals.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'From Hundredths to Hundred Thousands',
            standardTag: '4.NBT.A / 4.NF.C',
            standardsFull: '4.NBT.A.1, 4.NBT.A.2, 4.NBT.A.3, 4.NF.C.5, 4.NF.C.6, 4.NF.C.7',
            skillsSummary: '6-place whole-number chart, rounding number line, tenths & hundredths grids',
            desc: 'Shift digits across a 6-column place-value chart up to 100,000s, round multi-digit wholes, and model tenths and hundredths on 10×10 grids.',
            path: '/g4/unit-4/place-value-decimals',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Sparkles,
          },
        ],
      },
      {
        id: 'unit-5',
        unitNumber: 5,
        emoji: '⚖️',
        title: 'Multiplicative Comparison and Measurement',
        summary: '"Times as many" bar models and metric/customary unit conversions.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'Multiplicative Comparison and Measurement',
            standardTag: '4.OA.A / 4.MD.A',
            standardsFull: '4.OA.A.1, 4.OA.A.2, 4.MD.A.1, 4.MD.A.2',
            skillsSummary: '"Times as many" tape diagrams, metric & customary conversion tables',
            desc: 'Compare quantities with "times as many" tape diagrams and build proportional metric and customary measurement conversion tables.',
            path: '/g4/unit-5/comparison-measurement',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Ruler,
          },
        ],
      },
      {
        id: 'unit-6',
        unitNumber: 6,
        emoji: '🔢',
        title: 'Multiplying and Dividing Multi-Digit Numbers',
        summary: 'Area model partial products and partial-quotient division up to 4 digits.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'Multiplying and Dividing Multi-Digit Numbers',
            standardTag: '4.NBT.B.5–6',
            standardsFull: '4.NBT.B.5, 4.NBT.B.6',
            skillsSummary: 'Area model partial products (4×1 and 2×2) and 1-digit box division',
            desc: 'Break apart multi-digit products with area models and divide up to 4 digits by 1-digit divisors with place-value box carries and remainders.',
            path: '/g4/unit-6/multi-digit-ops',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Grid2x2,
          },
        ],
      },
      {
        id: 'unit-7',
        unitNumber: 7,
        emoji: '📐',
        title: 'Angles and Properties of Shapes',
        summary: 'Interactive protractor measuring, angle sums, symmetry, and triangles.',
        badgeCls: 'bg-indigo-600 text-white',
        studios: [
          {
            title: 'Angles and Properties of Shapes',
            standardTag: '4.MD.C / 4.G.A',
            standardsFull: '4.MD.C.5, 4.MD.C.6, 4.MD.C.7, 4.G.A.1, 4.G.A.2, 4.G.A.3',
            skillsSummary: 'Interactive 180° protractor, additive angle sums, lines of symmetry',
            desc: 'Measure and classify angles on an interactive 180° protractor, solve additive angle sums, and fold polygons to test lines of symmetry.',
            path: '/g4/unit-7/angles-shapes',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-600 hover:bg-indigo-700',
            icon: Compass,
          },
        ],
      },
    ],
  },
  {
    grade: 5,
    label: GRADE_ACCENTS[5].label,
    shortLabel: GRADE_ACCENTS[5].shortLabel,
    hubPath: GRADE_ACCENTS[5].hubPath,
    routePrefix: GRADE_ACCENTS[5].routePrefix,
    badgeCls: GRADE_ACCENTS[5].badgeCls,
    accentBorder: GRADE_ACCENTS[5].accentBorder,
    accentBg: GRADE_ACCENTS[5].accentBg,
    accentText: GRADE_ACCENTS[5].accentText,
    buttonCls: GRADE_ACCENTS[5].buttonCls,
    ringCls: GRADE_ACCENTS[5].ringCls,
    pillActiveCls: GRADE_ACCENTS[5].pillActiveCls,
    tagline: 'Volume, fractions, multi-digit ops, decimals, and graphs.',
    heroSummary:
      'Choose any curriculum unit below for Sandbox modeling, Demo walkthroughs, Guided practice, or Sprint fluency. All 7 units and 12 studios are live.',
    units: [
      {
        id: 'unit-1',
        unitNumber: 1,
        emoji: '📦',
        title: 'Volume',
        summary: 'Measuring volume with unit cubes and finding the volume of figures made of rectangular prisms.',
        badgeCls: 'bg-emerald-700 text-white',
        studios: [
          {
            title: 'Volume & Composite Prisms',
            standardTag: '5.MD.C',
            standardsFull: '5.MD.C.3, 5.MD.C.4, 5.MD.C.5',
            skillsSummary: 'Unit cubes, B × h layers, composite rectangular prisms',
            desc: 'Interactive 3D isometric unit cubes, layer slicing (B × h), and splitting composite figures into Prism A + B.',
            path: '/unit-1/volume',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: Box,
          },
        ],
      },
      {
        id: 'unit-2',
        unitNumber: 2,
        emoji: '🥪',
        title: 'Fractions as Quotients & Multiplication',
        summary: 'Connecting division to fractions and solving whole-number division problems with fractional answers.',
        badgeCls: 'bg-amber-700 text-white',
        studios: [
          {
            title: 'Fractions as Division & Whole × Fraction',
            standardTag: '5.NF.B.3–4',
            standardsFull: '5.NF.B.3, 5.NF.B.4a',
            skillsSummary: 'Equal-share quotients (a ÷ b = a/b), repeated groups',
            desc: 'Fair-share sandwich bars (a ÷ b = a/b) with mixed-number regrouping and whole × fraction bar copies.',
            path: '/unit-2/fractions-division',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Sandwich,
          },
        ],
      },
      {
        id: 'unit-3',
        unitNumber: 3,
        emoji: '📐',
        title: 'Multiplying & Dividing Fractions',
        summary: 'Multiplying fractions and mixed numbers, area problems, and understanding how multiplying by a fraction scales a number.',
        badgeCls: 'bg-indigo-700 text-white',
        studios: [
          {
            title: 'Multiply & Divide Fractions',
            standardTag: '5.NF.B.4–7',
            standardsFull: '5.NF.B.4b, 5.NF.B.5, 5.NF.B.7',
            skillsSummary: 'Area overlap models, scaling (< = >), unit-fraction division',
            desc: 'Fractional area overlap grids, scaling intuition (< 1, = 1, > 1), and unit-fraction division bar models.',
            path: '/unit-3/fraction-ops',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-700 hover:bg-indigo-800',
            icon: Ruler,
          },
        ],
      },
      {
        id: 'unit-4',
        unitNumber: 4,
        emoji: '🔢',
        title: 'Multi-Digit Whole Numbers',
        summary: 'Using the standard algorithm and partial products to multiply, and partial quotients to divide.',
        badgeCls: 'bg-teal-700 text-white',
        studios: [
          {
            title: 'Multi-Digit Multiplication',
            standardTag: '5.NBT.B.5',
            standardsFull: '5.NBT.B.5',
            skillsSummary: 'Area model partial products & standard algorithm',
            desc: 'Side-by-side Area Model partial products and Standard Algorithm with carries and zero placeholders.',
            path: '/unit-4/multiply',
            primaryMode: 'explore',
            accentBox: 'border-teal-300 bg-teal-50 text-teal-800',
            primaryBtn: 'bg-teal-700 hover:bg-teal-800',
            icon: X,
          },
          {
            title: 'Box Division Studio',
            standardTag: '5.NBT.B.6',
            standardsFull: '5.NBT.B.6',
            skillsSummary: '3- and 4-digit ÷ 2-digit with difference < divisor check',
            desc: '3-digit and 4-digit place-value area model with clickable Easy Multiples and multiplication check.',
            path: '/division',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Grid2x2,
          },
        ],
      },
      {
        id: 'unit-5',
        unitNumber: 5,
        emoji: '🔍',
        title: 'Place Value Patterns & Decimals',
        summary: 'Reading, writing, comparing, and rounding decimals through the thousandths place and beyond.',
        badgeCls: 'bg-slate-800 text-white',
        studios: [
          {
            title: 'Place Value, Compare & Round',
            standardTag: '5.NBT.A',
            standardsFull: '5.NBT.A.1, 5.NBT.A.3, 5.NBT.A.4',
            skillsSummary: 'Decimal place shifts, length-trap compare, rounding',
            desc: 'Hundreds–Thousandths chart with ×10/÷10 digit shifts, Base-10 blocks, length-trap grid, and rounding line.',
            path: '/decimals/place-value',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-700 hover:bg-indigo-800',
            icon: Sparkles,
          },
          {
            title: 'Add & Subtract Decimals',
            standardTag: '5.NBT.B.7',
            standardsFull: '5.NBT.B.7',
            skillsSummary: 'Decimal-aligned columns, regrouping, 10×10 grids',
            desc: 'Decimal-aligned column grids with animated carrying, borrowing across zeros, and 10×10 hundredths grids.',
            path: '/decimals/add-subtract',
            primaryMode: 'explore',
            accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
            primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
            icon: Plus,
          },
        ],
      },
      {
        id: 'unit-6',
        unitNumber: 6,
        emoji: '⚡',
        title: 'More Decimal & Fraction Operations',
        summary:
          'Adding and subtracting fractions with unlike denominators, powers of 10 with exponents, and multiplying or dividing decimals.',
        badgeCls: 'bg-rose-700 text-white',
        studios: [
          {
            title: 'Add & Subtract Unlike Fractions',
            standardTag: '5.NF.A.1–2',
            standardsFull: '5.NF.A.1, 5.NF.A.2',
            skillsSummary: 'Equivalent bars, common denominators, mixed regrouping',
            desc: 'Interactive Equivalent-Denominator Bar Splitter, mixed-number regrouping, and 5.NF.A.2 word problems.',
            path: '/unit-6/unlike-fractions',
            primaryMode: 'explore',
            accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
            primaryBtn: 'bg-indigo-700 hover:bg-indigo-800',
            icon: Layers,
          },
          {
            title: 'Powers of 10 & Exponents',
            standardTag: '5.NBT.A.2',
            standardsFull: '5.NBT.A.2, 5.MD.A.1',
            skillsSummary: 'Exponent notation (10¹–10⁴), exact shifts, metric ladder',
            desc: 'Interactive exponent expansion (10¹–10⁴), exact decimal shifts, and a visual metric conversion ladder.',
            path: '/unit-6/powers-of-10',
            primaryMode: 'explore',
            accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
            primaryBtn: 'bg-amber-700 hover:bg-amber-800',
            icon: Zap,
          },
          {
            title: 'Multiply Decimals',
            standardTag: '5.NBT.B.7',
            standardsFull: '5.NBT.B.7',
            skillsSummary: '10×10 overlap area grids & multi-digit decimal box models',
            desc: '10×10 overlap area grids (0.4 × 0.6) plus color-coded multi-digit box area models.',
            path: '/decimals/multiply',
            primaryMode: 'explore',
            accentBox: 'border-teal-300 bg-teal-50 text-teal-800',
            primaryBtn: 'bg-teal-700 hover:bg-teal-800',
            icon: X,
          },
          {
            title: 'Divide Decimals',
            standardTag: '5.NBT.B.7',
            standardsFull: '5.NBT.B.7',
            skillsSummary: 'Decimal box division, ×10/×100 shift, equal sharing',
            desc: 'Decimal Box Division with floating decimal points, ×10/×100 divisor shifting, and equal-sharing grids.',
            path: '/decimals/divide',
            primaryMode: 'explore',
            accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
            primaryBtn: 'bg-rose-700 hover:bg-rose-800',
            icon: Slash,
          },
        ],
      },
      {
        id: 'unit-7',
        unitNumber: 7,
        emoji: '📍',
        title: 'Shapes on the Coordinate Plane',
        summary: 'Plotting points on a coordinate grid, writing ordered pairs, and exploring 2D geometry patterns.',
        badgeCls: 'bg-teal-800 text-white',
        studios: [
          {
            title: 'Coordinate Plane & 2D Patterns',
            standardTag: '5.G.A / 5.OA.B',
            standardsFull: '5.G.A.1, 5.G.A.2, 5.OA.B.3',
            skillsSummary: 'First-quadrant (x, y) plots, polygons, rule tables',
            desc: 'Interactive first-quadrant grid, tap-to-plot (x, y), missing-vertex 2D shape puzzles, and rule tables.',
            path: '/unit-7/coordinate-plane',
            primaryMode: 'explore',
            accentBox: 'border-teal-300 bg-teal-50 text-teal-800',
            primaryBtn: 'bg-teal-700 hover:bg-teal-800',
            icon: MapPin,
          },
        ],
      },
    ],
  },
];

export const CURRICULUM_BY_GRADE: Record<GradeId, GradeCurriculum> = {
  0: GRADE_LIST[0],
  1: GRADE_LIST[1],
  2: GRADE_LIST[2],
  3: GRADE_LIST[3],
  4: GRADE_LIST[4],
  5: GRADE_LIST[5],
};

export function getGradeCurriculum(grade: GradeId): GradeCurriculum | undefined {
  return CURRICULUM_BY_GRADE[grade];
}

export function getCurriculumTotals(grades: readonly GradeCurriculum[] = GRADE_LIST): CurriculumTotals {
  const gradeCount = grades.length;
  const unitCount = grades.reduce((sum, g) => sum + g.units.length, 0);
  const studioCount = grades.reduce(
    (sum, g) => sum + g.units.reduce((unitSum, u) => unitSum + u.studios.length, 0),
    0
  );
  const sortedGrades = [...new Set(grades.map((g) => g.grade))].sort((a, b) => a - b);
  let gradeRangeLabel = 'Grades K–5';
  if (sortedGrades.length === 1) {
    gradeRangeLabel = formatGradeLabel(sortedGrades[0]);
  } else if (sortedGrades.length > 1) {
    const first = sortedGrades[0];
    const last = sortedGrades[sortedGrades.length - 1];
    gradeRangeLabel = `Grades ${getGradeCcssPrefix(first)}–${getGradeCcssPrefix(last)}`;
  }

  return {
    gradeCount,
    unitCount,
    studioCount,
    gradeRangeLabel,
  };
}

export const REVIEW_PACKET_PATH = '/review-packet';

export interface RouteMeta {
  title: string;
  subtitle: string;
  showBack: boolean;
  backPath: string;
  grade?: GradeId;
}

export function getRouteMeta(path: string): RouteMeta {
  const matchedGrade = GRADE_LIST.find((g) => g.hubPath === path);
  if (matchedGrade) {
    return {
      title: `${matchedGrade.label} Math`,
      subtitle: `Elementary Math · All ${matchedGrade.units.length} Units Active`,
      showBack: true,
      backPath: '/',
      grade: matchedGrade.grade,
    };
  }
  if (path === '/warm-up') {
    return {
      title: 'Daily Warm-Up',
      subtitle: '5-Minute Number Talk · Projector Mode',
      showBack: true,
      backPath: '/',
    };
  }
  if (path === '/exit-ticket') {
    return {
      title: 'Exit Ticket Check',
      subtitle: 'Stateless 3–5 Problem Quick Check',
      showBack: true,
      backPath: '/',
    };
  }
  if (path === REVIEW_PACKET_PATH) {
    return {
      title: 'Spiral Review Packet',
      subtitle: 'Multi-Unit Practice Sheet & Teacher Answer Key',
      showBack: true,
      backPath: '/',
    };
  }
  if (path === '/word-problems') {
    return {
      title: 'Word Problem & PDF Studio',
      subtitle: `Themed ${getCurriculumTotals().gradeRangeLabel} Word Problems & Printable PDFs`,
      showBack: true,
      backPath: '/',
    };
  }

  for (const g of GRADE_LIST) {
    for (const u of g.units) {
      const studio = u.studios.find((s) => s.path === path);
      if (studio) {
        return {
          title: studio.title,
          subtitle: `${g.label} · Unit ${u.unitNumber} · ${u.emoji} ${u.title}`,
          showBack: true,
          backPath: g.hubPath,
          grade: g.grade,
        };
      }
    }
  }

  return {
    title: 'Elementary Math',
    subtitle: `Visual Math Lab · ${getCurriculumTotals().gradeRangeLabel}`,
    showBack: false,
    backPath: '/',
  };
}
