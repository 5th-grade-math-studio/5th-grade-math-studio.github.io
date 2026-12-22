import { lazy, Suspense, useState } from 'react';
import {
  ArrowRight,
  Box,
  ClipboardCheck,
  Compass,
  Grid2x2,
  Layers,
  MapPin,
  Plus,
  Presentation,
  Puzzle,
  Ruler,
  Sandwich,
  ShieldCheck,
  Slash,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { StudioMode } from '../components/ModeSwitcher.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';

const SchoolApprovalModal = lazy(() =>
  import('../components/SchoolApprovalModal.tsx').then((m) => ({ default: m.SchoolApprovalModal }))
);

interface HubPageProps {
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

const MODE_BUTTONS: Array<{ id: StudioMode; label: string; icon: typeof Compass }> = [
  { id: 'explore', label: 'Sandbox', icon: Compass },
  { id: 'demo', label: 'Demo', icon: Presentation },
  { id: 'guided', label: 'Guided', icon: Puzzle },
  { id: 'sprint', label: 'Sprint', icon: Zap },
];

interface StudioCardDef {
  title: string;
  desc: string;
  path: string;
  primaryMode: StudioMode;
  accentBox: string;
  primaryBtn: string;
  icon: typeof Box;
  standardTag: string;
}

interface CurriculumUnitDef {
  id: string;
  unitNumber: number;
  emoji: string;
  title: string;
  summary: string;
  badgeCls: string;
  studios: StudioCardDef[];
}

const CURRICULUM_UNITS: CurriculumUnitDef[] = [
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
        desc: 'Interactive first-quadrant grid, tap-to-plot (x, y), missing-vertex 2D shape puzzles, and rule tables.',
        path: '/unit-7/coordinate-plane',
        primaryMode: 'explore',
        accentBox: 'border-teal-300 bg-teal-50 text-teal-800',
        primaryBtn: 'bg-teal-700 hover:bg-teal-800',
        icon: MapPin,
      },
    ],
  },
];

export function HubPage({ onNavigate }: HubPageProps) {
  const { playSound } = useClassroom();
  const [approvalOpen, setApprovalOpen] = useState(false);

  const launch = (path: string, mode: StudioMode) => {
    playSound('click');
    onNavigate(path, { mode });
  };

  const scrollToUnit = (id: string) => {
    playSound('click');
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-7">
      {/* Hero Banner */}
      <section className="studio-card mb-4 rounded-3xl p-4 sm:mb-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1 max-w-2xl">
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900 sm:mb-2 sm:px-3 sm:py-1 sm:text-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero Student Data Saved · Grade 5 (All 7 Units Active)
            </div>
            <h1 className="text-xl font-black tracking-tight text-[var(--ink)] sm:text-4xl">
              Elementary Math
            </h1>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:mt-2 sm:text-base">
              Choose any curriculum unit below for <strong>Sandbox</strong> modeling, <strong>Demo</strong> walkthroughs,{' '}
              <strong>Guided</strong> practice, or <strong>Sprint</strong> fluency.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setApprovalOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-[1.5px] border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-950 shadow-2xs transition hover:bg-emerald-100"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                For Teachers &amp; School IT
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/exit-ticket');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800"
              >
                <ClipboardCheck className="h-4 w-4" />
                Exit Ticket Builder
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="no-scrollbar flex min-w-0 flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:gap-2 md:max-w-[19rem] md:justify-end">
            {[
              { label: 'Whole', cls: 'role-slate' },
              { label: 'Tenths / Divisor', cls: 'role-amber' },
              { label: 'Hundredths / Answer', cls: 'role-emerald' },
              { label: 'Subtracted / Shrink', cls: 'role-rose' },
              { label: 'Carry / Pattern', cls: 'role-indigo' },
            ].map((chip) => (
              <span key={chip.label} className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold sm:text-[11px] ${chip.cls}`}>
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Jump Strip for all 7 Units */}
      <nav aria-label="Jump to unit" className="no-scrollbar mb-5 flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
        {CURRICULUM_UNITS.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => scrollToUnit(u.id)}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600/40 hover:bg-teal-50"
          >
            <span aria-hidden="true">{u.emoji}</span>
            <span>Unit {u.unitNumber}</span>
          </button>
        ))}
      </nav>

      {/* 7 Curriculum Units */}
      <div className="space-y-6">
        {CURRICULUM_UNITS.map((unit) => (
          <section key={unit.id} id={unit.id} className="scroll-mt-20">
            <div className="mb-2.5 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${unit.badgeCls}`}>
                  Unit {unit.unitNumber}
                </span>
                <h2 className="text-base font-black text-[var(--ink)] sm:text-lg">
                  <span className="mr-1.5" aria-hidden="true">{unit.emoji}</span>
                  {unit.title}
                </h2>
              </div>
              <p className="mt-0.5 text-xs font-medium text-[var(--ink-soft)] sm:text-sm">{unit.summary}</p>
            </div>

            <div className={`grid gap-3.5 ${unit.studios.length === 1 ? '' : 'md:grid-cols-2'}`}>
              {unit.studios.map((studio) => {
                const Icon = studio.icon;
                const isSingle = unit.studios.length === 1;
                return (
                  <div
                    key={studio.path}
                    className={`studio-card rounded-3xl p-4 transition hover:border-teal-600/40 sm:p-5 ${
                      isSingle ? 'flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between' : 'flex flex-col justify-between gap-4'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 shadow-xs ${studio.accentBox}`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black leading-snug text-[var(--ink)] sm:text-lg">
                            {studio.title}
                          </h3>
                          <span className="role-slate inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-extrabold">
                            {studio.standardTag}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                          {studio.desc}
                        </p>
                      </div>
                    </div>

                    <div className={`grid grid-cols-2 gap-2 sm:grid-cols-4 ${isSingle ? 'lg:flex lg:shrink-0 lg:items-center' : ''}`}>
                      {MODE_BUTTONS.map((m) => {
                        const ModeIcon = m.icon;
                        const isPrimary = m.id === studio.primaryMode;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => launch(studio.path, m.id)}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition sm:min-h-[38px] sm:gap-1 sm:py-1.5 ${
                              isPrimary
                                ? `${studio.primaryBtn} text-white shadow-xs`
                                : 'border border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:bg-slate-200/70'
                            }`}
                          >
                            <ModeIcon className="h-3.5 w-3.5" />
                            <span>{m.label}</span>
                            {isPrimary && <ArrowRight className="h-3 w-3" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Privacy Footer */}
      <footer className="mt-8 flex flex-col items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-white/75 px-4 py-3 text-center text-xs font-medium text-[var(--ink-soft)] sm:flex-row sm:text-left">
        <span>
          <strong className="text-[var(--ink-muted)]">Safe for School:</strong> No accounts, no cookies, no
          analytics, no localStorage, and no external trackers. Sprint scores live only in this tab and reset
          when closed.
        </span>
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setApprovalOpen(true);
          }}
          className="inline-flex min-h-[38px] shrink-0 items-center rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-100"
        >
          For Teachers &amp; School IT
        </button>
      </footer>

      {approvalOpen && (
        <Suspense fallback={null}>
          <SchoolApprovalModal
            open={approvalOpen}
            onClose={() => setApprovalOpen(false)}
            onNavigate={onNavigate}
          />
        </Suspense>
      )}
    </main>
  );
}
