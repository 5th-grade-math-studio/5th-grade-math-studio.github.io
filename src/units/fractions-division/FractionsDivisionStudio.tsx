import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, Lightbulb, Pause, Play, RotateCcw } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { fractionsEqual } from '../../math/fractions.ts';
import {
  FAIR_SHARE_PRESETS,
  generateFairShareProblem,
  generateWholeFracProblem,
  getFairShareFeedback,
  getWholeTimesFractionFeedback,
  solveFairShare,
  solveWholeTimesFraction,
  WHOLE_FRAC_PRESETS,
} from '../../math/fractionsDivision.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { EqualShareBarsSvg } from './components/EqualShareBarsSvg.tsx';
import { buildFractionsDivisionWorksheet } from './worksheet.ts';

type SubTab = 'fair-share' | 'whole-frac';

const DENOM_NAMES: Record<number, string> = {
  2: 'halves',
  3: 'thirds',
  4: 'fourths',
  5: 'fifths',
  6: 'sixths',
  7: 'sevenths',
  8: 'eighths',
};

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Wholes / Dividend', swatchClass: 'role-slate' },
  { label: '1 Share / Product', swatchClass: 'role-emerald' },
  { label: 'Group Copies', swatchClass: 'role-amber' },
];

interface FractionsDivisionStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): SubTab {
  return raw === 'whole-frac' ? 'whole-frac' : 'fair-share';
}

export function FractionsDivisionStudio({ params, updateParams }: FractionsDivisionStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildFractionsDivisionWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Fair share state (synced to URL hash for Copy Link)
  const [a, setA] = useState(() => {
    const n = Number.parseInt(params.a ?? '', 10);
    return Number.isInteger(n) && n >= 1 && n <= 8 ? n : 3;
  });
  const [b, setB] = useState(() => {
    const n = Number.parseInt(params.b ?? '', 10);
    return Number.isInteger(n) && n >= 2 && n <= 8 ? n : 4;
  });
  const [showSlices, setShowSlices] = useState(true);
  const [highlightOne, setHighlightOne] = useState(true);

  // Whole × Fraction state
  const [wfW, setWfW] = useState(3);
  const [wfN, setWfN] = useState(2);
  const [wfD, setWfD] = useState(5);

  const fsSol = useMemo(() => solveFairShare(a, b), [a, b]);
  const wfSol = useMemo(() => solveWholeTimesFraction(wfW, wfN, wfD), [wfW, wfN, wfD]);

  // Demo state
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setNumIn('');
    setDenIn('');
    setGFeedback(null);
    setGSolved(false);
    setSprintRevealed(false);
    setDemoPlaying(false);
    setDemoStep(0);
  }, [params.tab]);

  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= 2) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDemoStep((p) => Math.min(2, p + 1));
      playSound('step');
    }, 1600);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.min(2, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  // Guided / Sprint fraction input (num / den boxes)
  const [numIn, setNumIn] = useState('');
  const [denIn, setDenIn] = useState('');
  const [activeField, setActiveField] = useState<'num' | 'den'>('num');
  const [gFeedback, setGFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);

  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintRevealed, setSprintRevealed] = useState(false);

  const handleCheck = useCallback(
    (isSprint = false) => {
      if ((isSprint ? sprintRevealed : gSolved) || !numIn.trim() || !denIn.trim()) return;
      const n = Number.parseInt(numIn.trim(), 10);
      const d = Number.parseInt(denIn.trim(), 10);
      const user = Number.isInteger(n) && Number.isInteger(d) && d > 0 ? { num: n, den: d } : null;

      const ok =
        tab === 'fair-share'
          ? Boolean(user && fractionsEqual(user, fsSol.rawFraction))
          : Boolean(user && fractionsEqual(user, wfSol.simplified));

      if (ok) {
        playSound(isSprint ? 'correct' : 'complete');
        setGFeedback({ kind: 'ok', text: tab === 'fair-share' ? fsSol.narration : wfSol.narration });
        if (isSprint) {
          setSprintRevealed(true);
          setSprintStats((p) => ({
            score: p.score + 25,
            streak: p.streak + 1,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
            solved: p.solved + 1,
          }));
        } else {
          setGSolved(true);
        }
      } else {
        playSound('nudge');
        if (isSprint) setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
        setGFeedback({
          kind: 'err',
          text: tab === 'fair-share' ? getFairShareFeedback(fsSol, user) : getWholeTimesFractionFeedback(wfSol, user),
        });
      }
    },
    [sprintRevealed, gSolved, numIn, denIn, tab, fsSol, wfSol, playSound]
  );

  const nextProblem = (targetTab: SubTab = tab) => {
    playSound('click');
    setNumIn('');
    setDenIn('');
    setGFeedback(null);
    setGSolved(false);
    setSprintRevealed(false);
    setActiveField('num');
    if (targetTab === 'fair-share') {
      const next = generateFairShareProblem(`${a}/${b}`);
      setA(next.a);
      setB(next.b);
      updateParams({ a: String(next.a), b: String(next.b) });
    } else {
      const next = generateWholeFracProblem(`${wfW}x${wfN}/${wfD}`);
      setWfW(next.w);
      setWfN(next.n);
      setWfD(next.d);
    }
  };

  useEffect(() => {
    if ((mode === 'guided' && !gSolved) || (mode === 'sprint' && !sprintRevealed)) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleCheck(mode === 'sprint');
        } else if (key === 'BACKSPACE') {
          if (activeField === 'num') setNumIn((v) => v.slice(0, -1));
          else setDenIn((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          if (activeField === 'num') setNumIn('');
          else setDenIn('');
        } else if (key !== '.') {
          if (activeField === 'num') setNumIn((v) => (v.length < 3 ? v + key : v));
          else setDenIn((v) => (v.length < 3 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, gSolved, sprintRevealed, activeField, handleCheck, registerKeypadHandler]);

  const demoNarration =
    mode === 'demo'
      ? tab === 'fair-share'
        ? demoStep === 0
          ? `Start with ${a} whole sandwich${a === 1 ? '' : 'es'} to share equally among ${b} people.`
          : demoStep === 1
            ? `Slice each sandwich into ${b} equal pieces (so each piece is 1/${b}).`
            : fsSol.narration
        : demoStep === 0
          ? `Start with ${wfW} equal groups of ${wfN}/${wfD}. Click Next to multiply.`
          : demoStep === 1
            ? `Multiply whole × numerator (${wfW} × ${wfN} = ${wfW * wfN}) and keep the denominator ${wfD}.`
            : wfSol.narration
      : null;

  const guidedPrompt =
    mode === 'guided' || mode === 'sprint'
      ? tab === 'fair-share'
        ? `Write the division as a fraction: ${a} ÷ ${b}`
        : `Multiply whole × fraction: ${wfW} × ${wfN}/${wfD}`
      : null;

  const exploreSummary =
    mode === 'explore' ? (tab === 'fair-share' ? fsSol.narration : wfSol.narration) : null;

  const activeFeedbackText =
    mode === 'guided' || mode === 'sprint' ? (gFeedback?.text ?? null) : null;

  const activeSpeechText = activeFeedbackText ?? demoNarration ?? guidedPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const renderFractionInput = (isSprint: boolean) => (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <div className="flex flex-col items-center">
        <input
          type="text"
          inputMode="numeric"
          value={numIn}
          onFocus={() => setActiveField('num')}
          onChange={(e) => setNumIn(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && handleCheck(isSprint)}
          placeholder="top"
          aria-label="Numerator"
          className={`tabular-nums h-11 w-16 rounded-xl border-2 bg-white text-center text-lg font-black ${
            activeField === 'num' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
          }`}
        />
        <div className="my-1 h-[3px] w-16 rounded-full bg-slate-800" />
        <input
          type="text"
          inputMode="numeric"
          value={denIn}
          onFocus={() => setActiveField('den')}
          onChange={(e) => setDenIn(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && handleCheck(isSprint)}
          placeholder="bot"
          aria-label="Denominator"
          className={`tabular-nums h-11 w-16 rounded-xl border-2 bg-white text-center text-lg font-black ${
            activeField === 'den' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
          }`}
        />
      </div>
      <button
        type="button"
        onClick={() => handleCheck(isSprint)}
        className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white"
      >
        Check
      </button>
      {!isSprint ? (
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setGFeedback({
              kind: 'info',
              text:
                tab === 'fair-share'
                  ? `Hint: ${a} shared among ${b} puts ${a} on TOP (numerator) and ${b} on BOTTOM (denominator).`
                  : `Hint: Multiply ${wfW} × ${wfN} for the top number and keep ${wfD} on the bottom!`,
            });
          }}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
          Show Step
        </button>
      ) : (
        <button
          type="button"
          onClick={() => nextProblem()}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
        >
          New Problem
        </button>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          setGFeedback(null);
          setGSolved(false);
          setSprintRevealed(false);
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
          {(
            [
              { id: 'fair-share', label: 'Fair Share (a ÷ b = a/b)' },
              { id: 'whole-frac', label: 'Whole × Fraction' },
            ] as Array<{ id: SubTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playSound('click');
                setTab(item.id);
                setNumIn('');
                setDenIn('');
                setGFeedback(null);
                setGSolved(false);
                setSprintRevealed(false);
                setDemoPlaying(false);
                setDemoStep(0);
                updateParams({ tab: item.id });
              }}
              className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold sm:flex-none sm:text-sm ${
                tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mb-1 flex flex-wrap items-start gap-2">
          {tab === 'fair-share' ? (
            <QuickTipCard
              title="Fractions as Quotients"
              steps={[
                { label: 'Spot the Division', detail: 'a ÷ b always becomes the fraction a/b (top ÷ bottom).', roleClass: 'role-slate' },
                { label: 'Slice Equally', detail: 'Cut every whole bar into b equal pieces so 1 person gets a pieces.', roleClass: 'role-amber' },
                { label: 'Simplify or Regroup', detail: 'Write improper fractions as mixed numbers when numerator > denominator.', roleClass: 'role-emerald' },
              ]}
              commonMistake="Don't flip the fraction! The number being shared (dividend) always goes on TOP."
            />
          ) : (
            <QuickTipCard
              title="Whole × Fraction"
              steps={[
                { label: 'Picture Equal Groups', detail: 'w × n/d means w equal copies of n/d placed together.', roleClass: 'role-slate' },
                { label: 'Multiply the Numerator', detail: 'Multiply whole × numerator (w × n) to count the total shaded pieces.', roleClass: 'role-amber' },
                { label: 'Keep the Denominator', detail: 'Piece size (d) stays the same! Simplify or regroup into mixed numbers.', roleClass: 'role-emerald' },
              ]}
              commonMistake="Don't multiply the denominator by the whole number! Only multiply the numerator (how many pieces), not the piece size."
            />
          )}
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              tab === 'fair-share'
                ? { kind: 'fractions-division', sub: 'fair-share', a, b }
                : { kind: 'fractions-division', sub: 'whole-frac', w: wfW, n: wfN, d: wfD }
            )}
          />
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {tab === 'fair-share'
              ? FAIR_SHARE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setA(p.a);
                      setB(p.b);
                      setDemoStep(0);
                      setGFeedback(null);
                      setGSolved(false);
                      updateParams({ a: String(p.a), b: String(p.b) });
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      a === p.a && b === p.b ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))
              : WHOLE_FRAC_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setWfW(p.w);
                      setWfN(p.n);
                      setWfD(p.d);
                      setDemoStep(0);
                      setGFeedback(null);
                      setGSolved(false);
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      wfW === p.w && wfN === p.n && wfD === p.d
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-[var(--border-warm)] bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
          </div>
        )}

        {/* Explore */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {tab === 'fair-share' ? (
              <>
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>Sandwiches (a)</span>
                      <span className="tabular-nums text-teal-800">{a}</span>
                    </div>
                    <input type="range" min={1} max={8} value={a} onChange={(e) => { const v = Number(e.target.value); setA(v); updateParams({ a: String(v) }); }} aria-label="Sandwiches (a)" className="w-full accent-teal-700" />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>People sharing (b)</span>
                      <span className="tabular-nums text-amber-800">{b}</span>
                    </div>
                    <input type="range" min={2} max={8} value={b} onChange={(e) => { const v = Number(e.target.value); setB(v); updateParams({ b: String(v) }); }} aria-label="People sharing (b)" className="w-full accent-amber-500" />
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSlices((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${showSlices ? 'border-amber-400 bg-amber-100' : 'border-[var(--border-warm)] bg-white'}`}
                  >
                    Slice into {DENOM_NAMES[b] ?? `${b}ths`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHighlightOne((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${highlightOne ? 'border-emerald-400 bg-emerald-100' : 'border-[var(--border-warm)] bg-white'}`}
                  >
                    Highlight 1 Person
                  </button>
                </div>
                <EqualShareBarsSvg fairShare={fsSol} showSlices={showSlices} highlightPerson={highlightOne} />
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950">
                  <span>{fsSol.narration}</span>
                  <SpeakButton text={fsSol.narration} />
                </div>
              </>
            ) : (
              <>
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Whole (w)</span><span className="tabular-nums text-teal-800">{wfW}</span></div>
                    <input type="range" min={1} max={6} value={wfW} onChange={(e) => setWfW(Number(e.target.value))} aria-label="Whole number (w)" className="w-full accent-teal-700" />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Numerator</span><span className="tabular-nums text-amber-800">{wfN}</span></div>
                    <input type="range" min={1} max={Math.max(1, wfD - 1)} value={wfN} onChange={(e) => setWfN(Number(e.target.value))} aria-label="Fraction numerator" className="w-full accent-amber-500" />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Denominator</span><span className="tabular-nums text-indigo-800">{wfD}</span></div>
                    <input
                      type="range"
                      min={2}
                      max={8}
                      value={wfD}
                      onChange={(e) => {
                        const d = Number(e.target.value);
                        setWfD(d);
                        if (wfN >= d) setWfN(d - 1);
                      }}
                      aria-label="Fraction denominator"
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>
                <EqualShareBarsSvg wholeFrac={wfSol} />
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950">
                  <span>{wfSol.narration}</span>
                  <SpeakButton text={wfSol.narration} />
                </div>
              </>
            )}
          </div>
        )}

        {/* Demo */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={demoStep === 0} onClick={() => setDemoStep((p) => Math.max(0, p - 1))} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Prev</button>
                <button type="button" disabled={demoStep >= 2} onClick={() => setDemoStep((p) => Math.min(2, p + 1))} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40">Next<ArrowRight className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => { if (demoStep >= 2) setDemoStep(0); setDemoPlaying((p) => !p); }} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold">{demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}{demoPlaying ? 'Pause' : 'Auto-Play'}</button>
                <button type="button" onClick={() => { setDemoPlaying(false); setDemoStep(0); }} aria-label="Reset demo steps" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"><RotateCcw className="h-3.5 w-3.5" /></button>
              </div>
              <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">Step {demoStep} / 2</span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            {tab === 'fair-share' ? (
              <EqualShareBarsSvg fairShare={fsSol} showSlices={demoStep >= 1} highlightPerson={demoStep >= 2} />
            ) : (
              <EqualShareBarsSvg wholeFrac={wfSol} visibleGroups={demoStep === 0 ? 1 : wfW} revealAnswer={demoStep >= 2} />
            )}
          </div>
        )}

        {/* Guided & Sprint */}
        {(mode === 'guided' || mode === 'sprint') && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-800">
                <span>{tab === 'fair-share' ? 'Write the division as a fraction' : 'Multiply whole × fraction'}</span>
                <SpeakButton text={guidedPrompt} />
              </div>
              <div className="tabular-nums mt-1 text-3xl font-black text-[var(--ink)] sm:text-4xl">
                {tab === 'fair-share' ? `${a} ÷ ${b} = ?` : `${wfW} × ${wfN}/${wfD} = ?`}
              </div>
            </div>

            {(mode === 'guided' || sprintRevealed) &&
              (tab === 'fair-share' ? (
                <EqualShareBarsSvg fairShare={fsSol} showSlices={true} highlightPerson={gSolved || sprintRevealed} />
              ) : (
                <EqualShareBarsSvg wholeFrac={wfSol} revealAnswer={mode === 'sprint' ? sprintRevealed : gSolved} />
              ))}

            {!(mode === 'guided' ? gSolved : sprintRevealed) ? (
              renderFractionInput(mode === 'sprint')
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => nextProblem()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white"
                >
                  <Dices className="h-4 w-4" />
                  Next Problem →
                </button>
              </div>
            )}

            {gFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                  gFeedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : gFeedback.kind === 'info'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <span>
                  {gFeedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
                  {gFeedback.text}
                </span>
                <SpeakButton text={gFeedback.text} />
              </div>
            )}
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
