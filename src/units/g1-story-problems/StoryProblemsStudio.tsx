import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ExploreRevealToggle } from '../../components/ExploreRevealToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { NumberBondSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  BALANCE_EQ_PRESETS,
  STORY_BOND_PRESETS,
  evaluateBalanceEquation,
  generateG1Unit2SprintProblem,
  getBalanceEqFeedback,
  getG1Unit2SprintKey,
  getStoryBondFeedback,
  solveMissingBalanceNumber,
  solveStoryBond,
  validateStoryBond,
  type BalanceEqKind,
  type G1Unit2SprintProblem,
  type G1Unit2Tab,
  type StoryBondKind,
} from '../../math/g1StoryProblems.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { BalanceScaleEqSvg } from './components/BalanceScaleEqSvg.tsx';
import { buildG1StoryProblemsWorksheet } from './worksheet.ts';

interface StoryProblemsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Whole', swatchClass: 'role-slate' },
  { label: 'First Part / Left', swatchClass: 'role-amber' },
  { label: 'Second Part / Right', swatchClass: 'role-indigo' },
  { label: 'Balanced / Verified', swatchClass: 'role-emerald' },
];

function parseTab(raw?: string): G1Unit2Tab {
  return raw === 'equal-balance' ? 'equal-balance' : 'number-bonds';
}

export function StoryProblemsStudio({ params, updateParams }: StoryProblemsStudioProps) {
  // Tab 1: Number Bonds state
  const [bondKind, setBondKind] = useState<StoryBondKind>('unknown-addend');
  const [exploreRevealed, setExploreRevealed] = useState(false);
  const [whole, setWhole] = useState<number>(13);
  const [partA, setPartA] = useState<number>(8);
  const [partB, setPartB] = useState<number>(5);
  const [partC, setPartC] = useState<number>(4);

  // Custom Demo draft for bonds
  const [draftWhole, setDraftWhole] = useState('13');
  const [draftPartA, setDraftPartA] = useState('8');
  const [draftPartB, setDraftPartB] = useState('5');
  const [draftPartC, setDraftPartC] = useState('4');
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Tab 2: Balance Scale state
  const [balancePresetIdx, setBalancePresetIdx] = useState(0);
  const [eqKind, setEqKind] = useState<BalanceEqKind>(() => BALANCE_EQ_PRESETS[0].eqKind);
  const [leftA, setLeftA] = useState<number>(() => BALANCE_EQ_PRESETS[0].leftA);
  const [leftOp] = useState<'+' | '-'>('+');
  const [leftB, setLeftB] = useState<number>(() => BALANCE_EQ_PRESETS[0].leftB);
  const [rightA, setRightA] = useState<number>(() => BALANCE_EQ_PRESETS[0].rightA);
  const [rightOp] = useState<'+' | '-'>('+');
  const [rightB, setRightB] = useState<number>(() => BALANCE_EQ_PRESETS[0].rightB);
  const [singleLeft, setSingleLeft] = useState<boolean>(() => Boolean(BALANCE_EQ_PRESETS[0].singleLeft));
  const [singleRight, setSingleRight] = useState<boolean>(() => Boolean(BALANCE_EQ_PRESETS[0].singleRight));
  const [missingSide, setMissingSide] = useState<'left' | 'right'>('left');
  const [missingSlot, setMissingSlot] = useState<'A' | 'B'>('B');

  // Guided state
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit2Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit2SprintProblem>(() =>
    generateG1Unit2SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const bondSol = useMemo(() => {
    if (bondKind === 'put-together') {
      const check = validateStoryBond('put-together', null, partA, partB);
      if (check.valid) return solveStoryBond('put-together', null, partA, partB);
      return solveStoryBond('put-together', null, 6, 5);
    }
    if (bondKind === 'three-addends') {
      const check = validateStoryBond('three-addends', null, partA, partB, partC);
      if (check.valid) return solveStoryBond('three-addends', null, partA, partB, partC);
      return solveStoryBond('three-addends', null, 7, 3, 4);
    }
    const check = validateStoryBond(bondKind, whole, partA, null);
    if (check.valid) return solveStoryBond(bondKind, whole, partA, null);
    return solveStoryBond('unknown-addend', 13, 8, null);
  }, [bondKind, whole, partA, partB, partC]);

  const balanceTarget = useMemo(() => {
    if (eqKind === 'true-false') {
      return evaluateBalanceEquation(leftA, leftOp, leftB, rightA, rightOp, rightB, {
        singleLeft,
        singleRight,
      });
    }
    try {
      return solveMissingBalanceNumber(
        leftA,
        leftOp,
        leftB,
        rightA,
        rightOp,
        rightB,
        missingSide,
        missingSlot,
        { singleLeft, singleRight }
      );
    } catch {
      return solveMissingBalanceNumber(9, '+', 0, 14, '+', 0, 'left', 'B', { singleRight: true });
    }
  }, [eqKind, leftA, leftOp, leftB, rightA, rightOp, rightB, singleLeft, singleRight, missingSide, missingSlot]);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoStepCount =
    currentTabFromParams === 'equal-balance'
      ? balanceTarget.steps.length
      : bondSol.steps.length;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      if (currentTabFromParams === 'equal-balance') {
        const s = balanceTarget.steps[speechStep] ?? balanceTarget.steps[0];
        return s ? `${s.title}. ${s.narration}` : balanceTarget.narration;
      }
      const s = bondSol.steps[speechStep] ?? bondSol.steps[0];
      return s ? `${s.title}. ${s.narration}` : bondSol.bondEquation;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'equal-balance') return balanceTarget.promptTitle;
      return `Solve ${bondSol.questionEquationText}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'equal-balance') {
      if (!exploreRevealed) {
        return `${balanceTarget.promptTitle} Compute both sides of the equal sign to check if they match.`;
      }
      return balanceTarget.narration;
    }
    if (bondKind === 'unknown-addend') {
      return exploreRevealed
        ? `${bondSol.bondEquation}. ${bondSol.steps[2].narration}`
        : `Solve ${bondSol.questionEquationText}. Count on from ${bondSol.partA} to ${bondSol.whole} to find the missing part.`;
    }
    return `${bondSol.bondEquation}.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    exploreRevealed,
    bondKind,
    balanceTarget,
    bondSol,
    speechStep,
    guidedFeedback,
    sprintFeedback,
    sprintProblem,
  ]);

  const checkGuidedRef = useRef<() => void>(() => {});
  const checkSprintRef = useRef<() => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (currentModeFromParams === 'guided' && !guidedDone) {
      if (currentTabFromParams === 'equal-balance' && balanceTarget.eqKind === 'true-false') {
        return null;
      }
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    if (currentModeFromParams === 'sprint' && !sprintSolved) {
      if (sprintProblem.kind === 'equal-balance' && sprintProblem.eqKind === 'true-false') {
        return null;
      }
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    return null;
  }, [currentModeFromParams, currentTabFromParams, guidedDone, balanceTarget.eqKind, sprintSolved, sprintProblem]);

  const {
    mode,
    setMode,
    tab,
    setTab,
    demoStep,
    setDemoStep,
    autoPlay,
    setAutoPlay,
    speed,
    setSpeed,
    stepDemoPrev,
    stepDemoNext,
    resetDemo,
    earlyReaderMode,
    setEarlyReaderMode,
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell<G1Unit2Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1StoryProblemsWorksheet,
    defaultMode: 'explore',
    defaultTab: 'number-bonds',
    parseTab,
    demoStepCount,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  useEffect(() => {
    setExploreRevealed(false);
  }, [mode, tab]);

  const resetGuidedState = useCallback(() => {
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setExploreRevealed(false);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: G1Unit2Tab) => {
    playSound('click');
    setTab(nextTab);
    setExploreRevealed(false);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const applyBondPreset = useCallback(
    (kind: StoryBondKind, nextWhole: number, nextA: number, nextB: number, nextC = 4) => {
      setBondKind(kind);
      setExploreRevealed(false);
      setWhole(nextWhole);
      setPartA(nextA);
      setPartB(nextB);
      setPartC(nextC);
      setDraftWhole(String(nextWhole));
      setDraftPartA(String(nextA));
      setDraftPartB(String(nextB));
      setDraftPartC(String(nextC));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
    },
    [resetGuidedState, setAutoPlay, setDemoStep]
  );

  const handleSelectBalancePreset = (idx: number) => {
    playSound('click');
    setExploreRevealed(false);
    const p = BALANCE_EQ_PRESETS[idx] ?? BALANCE_EQ_PRESETS[0];
    setBalancePresetIdx(idx);
    setEqKind(p.eqKind);
    setLeftA(p.leftA);
    setLeftB(p.leftB);
    setRightA(p.rightA);
    setRightB(p.rightB);
    setSingleLeft(Boolean(p.singleLeft));
    setSingleRight(Boolean(p.singleRight));
    setMissingSide(p.missingSide ?? 'left');
    setMissingSlot(p.missingSlot ?? 'B');
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const handleApplyCustomBond = () => {
    const w = Number.parseInt(draftWhole.trim(), 10);
    const pA = Number.parseInt(draftPartA.trim(), 10);
    const pB = Number.parseInt(draftPartB.trim(), 10);
    const pC = Number.parseInt(draftPartC.trim(), 10);

    if (bondKind === 'put-together') {
      const check = validateStoryBond('put-together', null, pA, pB);
      if (!check.valid) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check both parts.');
        return;
      }
      playSound('step');
      applyBondPreset('put-together', pA + pB, pA, pB);
      return;
    }

    if (bondKind === 'three-addends') {
      const check = validateStoryBond('three-addends', null, pA, pB, pC);
      if (!check.valid) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check all three parts.');
        return;
      }
      playSound('step');
      applyBondPreset('three-addends', pA + pB + pC, pA, pB, pC);
      return;
    }

    const check = validateStoryBond(bondKind, w, pA, null);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check the whole and known part.');
      return;
    }
    playSound('step');
    applyBondPreset(bondKind, w, pA, w - pA);
  };

  const handleGuidedCheck = useCallback(
    (overrideValue?: string) => {
      if (guidedDone) return;
      const valToCheck = overrideValue ?? guidedInput;
      if (tab === 'equal-balance') {
        const fb = getBalanceEqFeedback(valToCheck, balanceTarget);
        if (fb.ok) {
          playSound('complete');
          setGuidedDone(true);
          setGuidedFeedback({ kind: 'ok', text: fb.message });
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }

      const fb = getStoryBondFeedback(valToCheck, bondSol);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [guidedDone, guidedInput, tab, balanceTarget, bondSol, playSound]
  );

  checkGuidedRef.current = () => handleGuidedCheck();

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'equal-balance') {
      handleSelectBalancePreset((balancePresetIdx + 1) % BALANCE_EQ_PRESETS.length);
      return;
    }
    const next = generateG1Unit2SprintProblem('number-bonds');
    if (next.kind === 'number-bonds') {
      const s = next.solution;
      applyBondPreset(s.kind, s.whole, s.partA, s.partB, s.partC ?? 4);
    }
  };

  const handleSprintCheck = useCallback(
    (overrideValue?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const valToCheck = overrideValue ?? sprintInput;
      const fb =
        sprintProblem.kind === 'number-bonds'
          ? getStoryBondFeedback(valToCheck, sprintProblem.solution)
          : sprintProblem.evaluation
            ? getBalanceEqFeedback(valToCheck, sprintProblem.evaluation)
            : getBalanceEqFeedback(valToCheck, sprintProblem.missing!);

      if (fb.ok) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintFeedback({ kind: 'ok', text: fb.message });
        setSprintStats((prev) => ({
          score: prev.score + 20,
          streak: prev.streak + 1,
          attempts: prev.attempts + 1,
          correct: prev.correct + 1,
          solved: prev.solved + 1,
        }));
      } else {
        playSound('nudge');
        setSprintFeedback({ kind: 'err', text: fb.message });
        if (fb.kind !== 'invalid') {
          setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
        }
      }
    },
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  checkSprintRef.current = () => handleSprintCheck();

  const handleNextSprint = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateG1Unit2SprintProblem(sprintFilter, Math.random, getG1Unit2SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(() => {
    if (tab === 'equal-balance') {
      const lTxt =
        balanceTarget.eqKind === 'missing-number'
          ? balanceTarget.questionEquationText.split('=')[0].trim()
          : balanceTarget.leftText;
      const rTxt =
        balanceTarget.eqKind === 'missing-number'
          ? balanceTarget.questionEquationText.split('=')[1].trim()
          : balanceTarget.rightText;
      return buildWordProblem({
        kind: 'g1-story-problems',
        sub: 'balance',
        leftText: lTxt,
        rightText: rTxt,
      });
    }
    return buildWordProblem({
      kind: 'g1-story-problems',
      sub: 'bond',
      bondKind,
      a: bondKind === 'put-together' || bondKind === 'three-addends' ? bondSol.partA : bondSol.whole,
      b: bondKind === 'put-together' || bondKind === 'three-addends' ? bondSol.partB : bondSol.partA,
      c: bondKind === 'three-addends' ? bondSol.partC : undefined,
    });
  }, [tab, balanceTarget, bondKind, bondSol]);

  const currentBondDemo = bondSol.steps[demoStep] ?? bondSol.steps[0];
  const currentBalanceDemo = balanceTarget.steps[demoStep] ?? balanceTarget.steps[0];

  const hideBondAnswer =
    (mode === 'explore' && bondKind === 'unknown-addend' && !exploreRevealed) ||
    (mode === 'demo' && !currentBondDemo.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const hideBalanceAnswer =
    (mode === 'explore' && !exploreRevealed) ||
    (mode === 'demo' && !currentBalanceDemo.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const balanceScaleDisplay = useMemo(() => {
    if (balanceTarget.eqKind === 'true-false') {
      return {
        leftText: balanceTarget.leftText,
        rightText: balanceTarget.rightText,
        leftVal: balanceTarget.leftVal,
        rightVal: balanceTarget.rightVal,
      };
    }
    const eqParts = (hideBalanceAnswer
      ? balanceTarget.questionEquationText
      : balanceTarget.equationText
    ).split('=');
    return {
      leftText: (eqParts[0] ?? '').trim(),
      rightText: (eqParts[1] ?? '').trim(),
      leftVal: balanceTarget.knownSideVal,
      rightVal: balanceTarget.knownSideVal,
    };
  }, [balanceTarget, hideBalanceAnswer]);

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
              Grade 1 · Unit 2 · 1.OA.A.1–2, 1.OA.B.4, 1.OA.D.7–8
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Addition &amp; Subtraction Stories
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="sky"
            />
            <div
              role="tablist"
              aria-label="Unit 2 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'number-bonds', label: 'Story Number Bonds' },
                  { id: 'equal-balance', label: 'True/False & Balance Scale' },
                ] as const
              ).map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(t.id)}
                    className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-sky-700 text-white shadow-xs hover:bg-sky-800'
                        : 'text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <ModeSwitcher
          mode={mode}
          onChange={handleModeChange}
          colorKey={COLOR_KEY}
          onPrintWorksheet={triggerPrint}
          onDownloadPdf={triggerDownloadPdf}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Connect Stories, Bonds & the Equal Sign"
          steps={[
            {
              label: 'Whole & Parts',
              detail: 'The two parts combine to make the whole. Subtracting a known part finds the other part.',
              roleClass: 'role-slate',
            },
            {
              label: 'Make 10 With 3 Addends',
              detail: 'When adding 3 numbers, look for two addends that make 10 first!',
              roleClass: 'role-amber',
            },
            {
              label: 'Equal Means Same Value',
              detail: 'The = sign works both ways (7 = 3 + 4). Both sides must equal the same total.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake='In equations like 5 + 3 = ? + 2, the = sign does NOT mean "put 8 right here." Both sides must balance to 8!'
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {/* TAB 1: STORY NUMBER BONDS */}
        {mode !== 'sprint' && tab === 'number-bonds' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'put-together', label: 'Put Together' },
                      { id: 'take-apart', label: 'Take Apart' },
                      { id: 'unknown-addend', label: 'Unknown Addend' },
                      { id: 'three-addends', label: '3 Addends' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        if (item.id === 'put-together') applyBondPreset('put-together', 11, 6, 5);
                        else if (item.id === 'take-apart') applyBondPreset('take-apart', 14, 6, 8);
                        else if (item.id === 'unknown-addend') applyBondPreset('unknown-addend', 13, 8, 5);
                        else applyBondPreset('three-addends', 14, 7, 3, 4);
                      }}
                      aria-pressed={bondKind === item.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        bondKind === item.id
                          ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-black tabular-nums text-slate-900">
                  {hideBondAnswer ? bondSol.questionEquationText : bondSol.bondEquation}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4">
                {bondKind !== 'three-addends' ? (
                  <NumberBondSvg
                    whole={hideBondAnswer && bondSol.unknownSlot === 'whole' ? null : bondSol.whole}
                    partA={bondSol.partA}
                    partB={hideBondAnswer && bondSol.unknownSlot === 'partB' ? null : bondSol.partB}
                    unknownSlot={hideBondAnswer ? bondSol.unknownSlot : null}
                    highlightSlot={
                      mode === 'explore' && bondKind === 'unknown-addend' && exploreRevealed
                        ? 'partB'
                        : null
                    }
                    onUnknownClick={
                      mode === 'explore' && bondKind === 'unknown-addend' && !exploreRevealed
                        ? () => {
                            playSound('click');
                            setExploreRevealed(true);
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div className="flex w-full max-w-[380px] flex-col items-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-4">
                    <div
                      className={`flex h-16 w-24 items-center justify-center rounded-2xl border-2 text-2xl font-black tabular-nums ${
                        hideBondAnswer
                          ? 'border-dashed border-slate-500 bg-slate-50 text-slate-900'
                          : 'border-slate-500 bg-slate-100 text-slate-900'
                      }`}
                    >
                      {hideBondAnswer ? '?' : bondSol.whole}
                    </div>
                    <div className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Three Parts Make the Whole
                    </div>
                    <div className="grid w-full grid-cols-3 gap-2">
                      {[bondSol.partA, bondSol.partB, bondSol.partC ?? 0].map((val, idx) => (
                        <div
                          key={idx}
                          className="flex min-h-[52px] items-center justify-center rounded-xl border-2 border-amber-500 bg-amber-100 text-lg font-black tabular-nums text-amber-950"
                        >
                          {val}
                        </div>
                      ))}
                    </div>
                    {bondSol.makeTenGrouping && (
                      <div className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-950">
                        Make 10 First: {bondSol.makeTenGrouping.pairValues[0]} +{' '}
                        {bondSol.makeTenGrouping.pairValues[1]} = 10
                      </div>
                    )}
                  </div>
                )}
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
                  {bondKind === 'unknown-addend' ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-base font-black tabular-nums text-sky-950">
                          <span>{bondSol.partA} +</span>
                          {exploreRevealed ? (
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {bondSol.partB}
                            </span>
                          ) : (
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          )}
                          <span>= {bondSol.whole}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <ExploreRevealToggle
                            revealed={exploreRevealed}
                            onToggle={() => {
                              playSound('click');
                              setExploreRevealed((v) => !v);
                            }}
                            accent="sky"
                            className="min-h-[48px]"
                          />
                          <SpeakButton
                            text={
                              exploreRevealed
                                ? `${bondSol.bondEquation}. ${bondSol.steps[2].narration}`
                                : `Solve ${bondSol.questionEquationText}. Count on from ${bondSol.partA} to ${bondSol.whole} to find the missing part.`
                            }
                            prominent={earlyReaderMode}
                            label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                          />
                        </div>
                      </div>
                      <p
                        className={
                          earlyReaderMode
                            ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                            : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                        }
                      >
                        {exploreRevealed
                          ? bondSol.steps[2].narration
                          : `Solve ${bondSol.questionEquationText}. Count on from ${bondSol.partA} to ${bondSol.whole} to find the missing part.`}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-base font-black tabular-nums text-sky-950">
                          {bondSol.bondEquation}
                        </div>
                        <SpeakButton
                          text={bondSol.steps[2].narration}
                          prominent={earlyReaderMode}
                          label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                        />
                      </div>
                      <p
                        className={
                          earlyReaderMode
                            ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                            : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                        }
                      >
                        {bondSol.steps[2].narration}
                      </p>
                    </>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    {(bondKind === 'take-apart' || bondKind === 'unknown-addend') && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-slate-800">Whole:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const nextW = Math.max(partA, whole - 1);
                            applyBondPreset(bondKind, nextW, partA, nextW - partA);
                          }}
                          aria-label="Decrease whole"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-400 bg-white text-slate-900"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                          {whole}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const nextW = Math.min(20, whole + 1);
                            applyBondPreset(bondKind, nextW, partA, nextW - partA);
                          }}
                          aria-label="Increase whole"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-400 bg-white text-slate-900"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">Part 1:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const nextA = Math.max(1, partA - 1);
                          applyBondPreset(
                            bondKind,
                            bondKind === 'put-together' ? nextA + partB : bondKind === 'three-addends' ? nextA + partB + partC : whole,
                            nextA,
                            bondKind === 'take-apart' || bondKind === 'unknown-addend' ? whole - nextA : partB,
                            partC
                          );
                        }}
                        aria-label="Decrease part 1"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                        {partA}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxA =
                            bondKind === 'put-together'
                              ? 20 - partB
                              : bondKind === 'three-addends'
                                ? 20 - partB - partC
                                : whole;
                          const nextA = Math.min(maxA, partA + 1);
                          applyBondPreset(
                            bondKind,
                            bondKind === 'put-together' ? nextA + partB : bondKind === 'three-addends' ? nextA + partB + partC : whole,
                            nextA,
                            bondKind === 'take-apart' || bondKind === 'unknown-addend' ? whole - nextA : partB,
                            partC
                          );
                        }}
                        aria-label="Increase part 1"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {(bondKind === 'put-together' || bondKind === 'three-addends') && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-indigo-900">Part 2:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const nextB = Math.max(1, partB - 1);
                            applyBondPreset(
                              bondKind,
                              bondKind === 'three-addends' ? partA + nextB + partC : partA + nextB,
                              partA,
                              nextB,
                              partC
                            );
                          }}
                          aria-label="Decrease part 2"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                          {partB}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const maxB = bondKind === 'three-addends' ? 20 - partA - partC : 20 - partA;
                            const nextB = Math.min(maxB, partB + 1);
                            applyBondPreset(
                              bondKind,
                              bondKind === 'three-addends' ? partA + nextB + partC : partA + nextB,
                              partA,
                              nextB,
                              partC
                            );
                          }}
                          aria-label="Increase part 2"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Story Bond Presets
                  </h2>
                  <div className="grid gap-2">
                    {STORY_BOND_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyBondPreset(preset.kind, preset.whole, preset.partA, preset.partB, preset.partC ?? 4);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          bondKind === preset.kind && whole === preset.whole && partA === preset.partA
                            ? 'border-sky-600 bg-sky-50 text-sky-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-sky-50/40'
                        }`}
                      >
                        <div className="text-xs font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {preset.kind !== 'unknown-addend' ||
                          (exploreRevealed &&
                            bondKind === preset.kind &&
                            whole === preset.whole &&
                            partA === preset.partA)
                            ? preset.note
                            : 'Count on from the known part to the whole to find the missing part.'}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {currentBondDemo.stepNumber} of {bondSol.steps.length}
                    </span>
                    <SpeakButton
                      text={`${currentBondDemo.title}. ${currentBondDemo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentBondDemo.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }
                    >
                      {currentBondDemo.narration}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= bondSol.steps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-700 px-2.5 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-500 bg-sky-50 px-3 text-xs font-extrabold text-sky-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink-muted)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Story Bond (0–20)</div>
                    <div className="flex flex-wrap items-center gap-2">
                      {(bondKind === 'take-apart' || bondKind === 'unknown-addend') && (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftWhole}
                          onChange={(e) => setDraftWhole(e.target.value)}
                          aria-label="Whole"
                          className="min-h-[44px] w-14 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                        />
                      )}
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftPartA}
                        onChange={(e) => setDraftPartA(e.target.value)}
                        aria-label="First part"
                        className="min-h-[44px] w-14 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                      />
                      {(bondKind === 'put-together' || bondKind === 'three-addends') && (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftPartB}
                          onChange={(e) => setDraftPartB(e.target.value)}
                          aria-label="Second part"
                          className="min-h-[44px] w-14 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                        />
                      )}
                      {bondKind === 'three-addends' && (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftPartC}
                          onChange={(e) => setDraftPartC(e.target.value)}
                          aria-label="Third part"
                          className="min-h-[44px] w-14 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                        />
                      )}
                      <button
                        type="button"
                        onClick={handleApplyCustomBond}
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
                      >
                        Load
                      </button>
                    </div>
                    {customError && (
                      <p className="text-xs font-bold text-rose-700" role="alert">
                        {customError}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Number Bond
                    </span>
                    <SpeakButton
                      text={`Solve ${bondSol.questionEquationText}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {earlyReaderMode
                        ? `Find the missing number: ${bondSol.questionEquationText}`
                        : `Solve: ${bondSol.questionEquationText}`}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={guidedInput}
                        disabled={guidedDone}
                        onChange={(e) => setGuidedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleGuidedCheck();
                        }}
                        aria-label="Guided bond answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleGuidedCheck()}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {bondSol.steps[1]?.promptTip}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span className="flex-1">{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: TRUE/FALSE & BALANCE SCALE */}
        {mode !== 'sprint' && tab === 'equal-balance' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-sky-900">
                  {balanceTarget.eqKind === 'true-false' ? 'True or False Equation' : 'Find Missing Number'}
                </span>
                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-black tabular-nums text-slate-900">
                  {balanceTarget.eqKind === 'true-false'
                    ? balanceTarget.equationText
                    : hideBalanceAnswer
                      ? balanceTarget.questionEquationText
                      : balanceTarget.equationText}
                </span>
              </div>

              <div className="flex justify-center">
                <BalanceScaleEqSvg
                  leftText={balanceScaleDisplay.leftText}
                  rightText={balanceScaleDisplay.rightText}
                  leftVal={balanceScaleDisplay.leftVal}
                  rightVal={balanceScaleDisplay.rightVal}
                  eqKind={balanceTarget.eqKind}
                  hideTruth={balanceTarget.eqKind === 'true-false' && hideBalanceAnswer}
                  hideUnknown={balanceTarget.eqKind === 'missing-number' && hideBalanceAnswer}
                />
              </div>

              {mode === 'explore' && (
                <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-black tabular-nums text-sky-950">
                      {!exploreRevealed ? (
                        balanceTarget.eqKind === 'true-false' ? (
                          <span>{balanceTarget.promptTitle}</span>
                        ) : (
                          (() => {
                            const [qBefore = '', qAfter = ''] = balanceTarget.questionEquationText.split('?');
                            return (
                              <span className="inline-flex flex-wrap items-center gap-1">
                                <span>Find the missing number: {qBefore}</span>
                                <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                                  ?
                                </span>
                                <span>{qAfter}</span>
                              </span>
                            );
                          })()
                        )
                      ) : balanceTarget.eqKind === 'true-false' ? (
                        <span className="inline-flex flex-wrap items-center gap-2">
                          <span>{balanceTarget.equationText}</span>
                          <span
                            className={`inline-flex items-center rounded-lg border-2 px-2 py-0.5 text-xs font-black ${
                              balanceTarget.isTrue ? 'role-emerald' : 'role-rose'
                            }`}
                          >
                            {balanceTarget.isTrue ? 'True (=)' : 'False (≠)'}
                          </span>
                        </span>
                      ) : (
                        (() => {
                          const [qBefore = '', qAfter = ''] = balanceTarget.questionEquationText.split('?');
                          return (
                            <span className="inline-flex flex-wrap items-center gap-1">
                              <span>{qBefore}</span>
                              <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                                {balanceTarget.answer}
                              </span>
                              <span>{qAfter}</span>
                            </span>
                          );
                        })()
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ExploreRevealToggle
                        revealed={exploreRevealed}
                        onToggle={() => {
                          playSound('click');
                          setExploreRevealed((v) => !v);
                        }}
                        unknownLabel={balanceTarget.eqKind === 'true-false' ? 'Answer' : 'Missing Number (?)'}
                        accent="sky"
                        className="min-h-[48px]"
                      />
                      <SpeakButton
                        text={
                          exploreRevealed
                            ? balanceTarget.narration
                            : `${balanceTarget.promptTitle} Compute both sides of the equal sign to check if they match.`
                        }
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)]'
                    }
                  >
                    {exploreRevealed
                      ? balanceTarget.narration
                      : `${balanceTarget.promptTitle} Compute both sides of the equal sign to check if they match.`}
                  </p>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Balance Scale Presets
                  </h2>
                  <div className="grid gap-2">
                    {BALANCE_EQ_PRESETS.map((preset, idx) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectBalancePreset(idx)}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          balancePresetIdx === idx
                            ? 'border-sky-600 bg-sky-50 text-sky-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-sky-50/40'
                        }`}
                      >
                        <div className="text-xs font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {exploreRevealed && balancePresetIdx === idx
                            ? preset.note
                            : preset.eqKind === 'true-false'
                              ? 'Compute both sides to test whether the equation balances.'
                              : 'Balance both sides to find the missing number.'}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {currentBalanceDemo.stepNumber} of {balanceTarget.steps.length}
                    </span>
                    <SpeakButton
                      text={`${currentBalanceDemo.title}. ${currentBalanceDemo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentBalanceDemo.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold text-[var(--ink-muted)]'
                      }
                    >
                      {currentBalanceDemo.narration}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= balanceTarget.steps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-700 px-2.5 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-500 bg-sky-50 px-3 text-xs font-extrabold text-sky-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Balance Check
                    </span>
                    <SpeakButton
                      text={balanceTarget.promptTitle}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {balanceTarget.promptTitle}
                    </p>
                    {balanceTarget.eqKind === 'true-false' ? (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {(['true', 'false'] as const).map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            disabled={guidedDone}
                            onClick={() => handleGuidedCheck(choice)}
                            className="min-h-[44px] cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold uppercase text-white hover:bg-sky-800 disabled:opacity-50"
                          >
                            {choice === 'true' ? 'True (=)' : 'False (≠)'}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          ref={guidedInputRef}
                          type="text"
                          inputMode="numeric"
                          value={guidedInput}
                          disabled={guidedDone}
                          onChange={(e) => setGuidedInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleGuidedCheck();
                          }}
                          aria-label="Missing balance number"
                          placeholder="?"
                          className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                        />
                        <button
                          type="button"
                          onClick={() => handleGuidedCheck()}
                          disabled={guidedDone}
                          className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Check
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {balanceTarget.promptTip}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span className="flex-1">{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'number-bonds', label: 'Story Bonds' },
                  { id: 'equal-balance', label: 'Balance Scale' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG1Unit2SprintProblem(f.id, Math.random, getG1Unit2SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
                    setSprintSolved(false);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
              <div className="flex min-w-0 justify-center">
                {sprintProblem.kind === 'number-bonds' ? (
                  sprintProblem.solution.kind === 'three-addends' ? (
                    <div className="flex w-full max-w-[340px] flex-col items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-4">
                      <div
                        className={`flex h-14 w-20 items-center justify-center rounded-xl border-2 text-xl font-black tabular-nums ${
                          sprintSolved
                            ? 'border-slate-500 bg-slate-100 text-slate-900'
                            : 'border-dashed border-slate-500 bg-slate-50 text-slate-900'
                        }`}
                      >
                        {sprintSolved ? sprintProblem.solution.whole : '?'}
                      </div>
                      <div className="grid w-full grid-cols-3 gap-2">
                        {[
                          sprintProblem.solution.partA,
                          sprintProblem.solution.partB,
                          sprintProblem.solution.partC ?? 0,
                        ].map((v, i) => (
                          <div
                            key={i}
                            className="flex min-h-[48px] items-center justify-center rounded-xl border-2 border-amber-500 bg-amber-100 text-base font-black tabular-nums text-amber-950"
                          >
                            {v}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <NumberBondSvg
                      whole={
                        !sprintSolved && sprintProblem.solution.unknownSlot === 'whole'
                          ? null
                          : sprintProblem.solution.whole
                      }
                      partA={sprintProblem.solution.partA}
                      partB={
                        !sprintSolved && sprintProblem.solution.unknownSlot === 'partB'
                          ? null
                          : sprintProblem.solution.partB
                      }
                      unknownSlot={!sprintSolved ? sprintProblem.solution.unknownSlot : null}
                    />
                  )
                ) : sprintProblem.evaluation ? (
                  <BalanceScaleEqSvg
                    leftText={sprintProblem.evaluation.leftText}
                    rightText={sprintProblem.evaluation.rightText}
                    leftVal={sprintProblem.evaluation.leftVal}
                    rightVal={sprintProblem.evaluation.rightVal}
                    eqKind="true-false"
                    hideTruth={!sprintSolved}
                  />
                ) : (
                  <BalanceScaleEqSvg
                    leftText={(sprintSolved
                      ? sprintProblem.missing!.equationText
                      : sprintProblem.missing!.questionEquationText
                    )
                      .split('=')[0]
                      .trim()}
                    rightText={(sprintSolved
                      ? sprintProblem.missing!.equationText
                      : sprintProblem.missing!.questionEquationText
                    )
                      .split('=')[1]
                      .trim()}
                    leftVal={sprintProblem.missing!.knownSideVal}
                    rightVal={sprintProblem.missing!.knownSideVal}
                    eqKind="missing-number"
                    hideUnknown={!sprintSolved}
                  />
                )}
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-black text-[var(--ink)] sm:text-base'
                    }
                  >
                    {sprintProblem.prompt}
                  </h2>
                  <SpeakButton
                    text={sprintProblem.prompt}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                {sprintProblem.kind === 'equal-balance' && sprintProblem.eqKind === 'true-false' ? (
                  <div className="grid grid-cols-2 gap-2">
                    {(['true', 'false'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        disabled={sprintSolved}
                        onClick={() => handleSprintCheck(choice)}
                        className="min-h-[44px] cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold uppercase text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        {choice === 'true' ? 'True (=)' : 'False (≠)'}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      ref={sprintInputRef}
                      type="text"
                      inputMode="numeric"
                      value={sprintInput}
                      disabled={sprintSolved}
                      onChange={(e) => setSprintInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSprintCheck();
                      }}
                      aria-label="Sprint answer"
                      placeholder="?"
                      className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                    />
                    <button
                      type="button"
                      onClick={() => handleSprintCheck()}
                      disabled={sprintSolved}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Check
                    </button>
                  </div>
                )}

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                    } ${
                      sprintFeedback.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span className="flex-1">{sprintFeedback.text}</span>
                    <SpeakButton
                      text={sprintFeedback.text}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleNextSprint}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-sky-50/50"
                >
                  <Dices className="h-4 w-4" />
                  Next Sprint Problem
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {printOverlay}
    </section>
  );
}
