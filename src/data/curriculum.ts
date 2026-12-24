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

export type GradeId = 3 | 4 | 5;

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
  label: string;
  shortLabel: string;
  hubPath: string;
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

export const GRADE_LIST: GradeCurriculum[] = [
  {
    grade: 3,
    label: 'Grade 3',
    shortLabel: 'G3',
    hubPath: '/grade-3',
    badgeCls: 'bg-amber-700 text-white',
    accentBorder: 'border-amber-300',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    buttonCls: 'bg-amber-700 text-white hover:bg-amber-800',
    ringCls: 'hover:border-amber-500/60 focus-visible:ring-amber-500',
    pillActiveCls: 'border-amber-700 bg-amber-700 text-white shadow-xs',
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
    label: 'Grade 4',
    shortLabel: 'G4',
    hubPath: '/grade-4',
    badgeCls: 'bg-indigo-600 text-white',
    accentBorder: 'border-indigo-300',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-800',
    buttonCls: 'bg-indigo-600 text-white hover:bg-indigo-700',
    ringCls: 'hover:border-indigo-500/60 focus-visible:ring-indigo-500',
    pillActiveCls: 'border-indigo-600 bg-indigo-600 text-white shadow-xs',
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
    label: 'Grade 5',
    shortLabel: 'G5',
    hubPath: '/grade-5',
    badgeCls: 'bg-teal-700 text-white',
    accentBorder: 'border-teal-300',
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-800',
    buttonCls: 'bg-teal-700 text-white hover:bg-teal-800',
    ringCls: 'hover:border-teal-600/60 focus-visible:ring-teal-600',
    pillActiveCls: 'border-teal-700 bg-teal-700 text-white shadow-xs',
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
  3: GRADE_LIST[0],
  4: GRADE_LIST[1],
  5: GRADE_LIST[2],
};

export const REVIEW_PACKET_PATH = '/review-packet';

export interface RouteMeta {
  title: string;
  subtitle: string;
  showBack: boolean;
  backPath: string;
  grade?: GradeId;
}

export function getRouteMeta(path: string): RouteMeta {
  if (path === '/grade-3') {
    return {
      title: 'Grade 3 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 3,
    };
  }
  if (path === '/grade-4') {
    return {
      title: 'Grade 4 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 4,
    };
  }
  if (path === '/grade-5') {
    return {
      title: 'Grade 5 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 5,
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
      subtitle: 'Themed Grades 3–5 Word Problems & Printable PDFs',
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
          subtitle: `Grade ${g.grade} · Unit ${u.unitNumber} · ${u.emoji} ${u.title}`,
          showBack: true,
          backPath: g.hubPath,
          grade: g.grade,
        };
      }
    }
  }

  return {
    title: 'Elementary Math',
    subtitle: 'Interactive Visual Math Lab · Grades 3–5',
    showBack: false,
    backPath: '/',
  };
}
