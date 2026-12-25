import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { SprintScoreboard, INITIAL_SPRINT_STATS, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { DEMO_SPEED_MS, type DemoSpeed } from '../../hooks/useStudioShell.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import {
  buildCompositeSteps,
  buildPrismSteps,
  COMPOSITE_PRESETS,
  findCompositePresetById,
  generateRandomComposite,
  generateRandomPrism,
  getCompositeDiagnosticFeedback,
  getVolumeDiagnosticFeedback,
  parseCompositePresetId,
  parsePrismDimsParams,
  PRISM_PRESETS,
  solveCompositePrism,
  solveSinglePrism,
  validatePrismDims,
  type CompositePreset,
  type PrismDims,
} from '../../math/volume.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { IsometricPrismSvg } from './components/IsometricPrismSvg.tsx';
import { LayerStackHelper } from './components/LayerStackHelper.tsx';
import { buildVolumeWorksheet } from './worksheet.ts';

type VolTab = 'prism' | 'composite';

interface SprintQuestion {
  kind: VolTab;
  dims?: PrismDims;
  comp?: CompositePreset;
}

const VOL_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Dimensions', swatchClass: 'role-slate' },
  { label: 'Prism A', swatchClass: 'role-emerald' },
  { label: 'Prism B', swatchClass: 'role-amber' },
  { label: 'Layer', swatchClass: 'role-indigo' },
];

interface VolumeStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): VolTab {
  return raw === 'composite' ? 'composite' : 'prism';
}

function parseInitialSprintQuestion(params: Record<string, string>, initialMode: StudioMode): SprintQuestion {
  if (initialMode === 'sprint') {
    const urlComp = findCompositePresetById(params.comp);
    if (urlComp) return { kind: 'composite', comp: urlComp };
    const urlDims = parsePrismDimsParams(params.l, params.w, params.h);
    if (urlDims) return { kind: 'prism', dims: urlDims };
    if (params.tab === 'composite') {
      return { kind: 'composite', comp: generateRandomComposite() };
    }
  }
  return { kind: 'prism', dims: generateRandomPrism() };
}

export function VolumeStudio({ params, updateParams }: VolumeStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } =
    useWorksheetPrint(buildVolumeWorksheet);

  const initialMode = useMemo(() => parseMode(params.mode), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [tab, setTab] = useState<VolTab>(() => parseTab(params.tab));
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Single prism dims + Explore state
  const initialDims = useMemo(
    () => parsePrismDimsParams(params.l, params.w, params.h) ?? { l: 3, w: 2, h: 4 },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const [dims, setDims] = useState<PrismDims>(initialDims);
  const dimsRef = useRef(dims);
  dimsRef.current = dims;
  const [draftL, setDraftL] = useState(String(initialDims.l));
  const [draftW, setDraftW] = useState(String(initialDims.w));
  const [draftH, setDraftH] = useState(String(initialDims.h));
  const [dimError, setDimError] = useState<string | null>(null);
  const [visibleLayers, setVisibleLayers] = useState<number>(initialDims.h);
  const [spotlightLayer, setSpotlightLayer] = useState<number | null>(null);

  // Composite state
  const [compPreset, setCompPreset] = useState<CompositePreset>(() => parseCompositePresetId(params.comp));
  const compPresetRef = useRef(compPreset);
  compPresetRef.current = compPreset;
  const [splitApart, setSplitApart] = useState(false);
  const [hiddenGroups, setHiddenGroups] = useState<Set<'A' | 'B'>>(() => new Set());
  const [spotlightGroup, setSpotlightGroup] = useState<'A' | 'B' | null>(null);

  // Live sidekick helper toggle
  const [showHelper, setShowHelper] = useState<boolean>(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );

  const prismSol = useMemo(() => solveSinglePrism(dims), [dims]);
  const compSol = useMemo(() => solveCompositePrism(compPreset), [compPreset]);
  const prismSteps = useMemo(() => buildPrismSteps(prismSol), [prismSol]);
  const compSteps = useMemo(() => buildCompositeSteps(compSol), [compSol]);

  // Demo state (layers animate 1..h, or composite steps 0..3)
  const [demoStep, setDemoStep] = useState(0);
  const demoStepRef = useRef(demoStep);
  demoStepRef.current = demoStep;
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<DemoSpeed>('normal');
  const demoMax = tab === 'prism' ? dims.h : 3;

  // Guided state
  const [gStep, setGStep] = useState(0); // prism: 0=baseArea, 1=volume; composite: 0=volA, 1=volB, 2=total
  const [gInput, setGInput] = useState('');
  const [gFeedback, setGFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (in-memory stats only)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintKind, setSprintKind] = useState<'mixed' | VolTab>('mixed');
  const [sprintQ, setSprintQ] = useState<SprintQuestion>(() =>
    parseInitialSprintQuestion(params, initialMode)
  );
  const sprintQRef = useRef(sprintQ);
  sprintQRef.current = sprintQ;
  const [sprintStep, setSprintStep] = useState(0);
  const [sprintInput, setSprintInput] = useState('');
  const [sprintStatus, setSprintStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);
  const [sprintPeek, setSprintPeek] = useState(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const sprintPrismSol = useMemo(() => (sprintQ.dims ? solveSinglePrism(sprintQ.dims) : null), [sprintQ]);
  const sprintCompSol = useMemo(() => (sprintQ.comp ? solveCompositePrism(sprintQ.comp) : null), [sprintQ]);
  const sprintSteps = useMemo(() => {
    if (sprintQ.kind === 'prism' && sprintPrismSol) return buildPrismSteps(sprintPrismSol);
    if (sprintQ.kind === 'composite' && sprintCompSol) return buildCompositeSteps(sprintCompSol);
    return [];
  }, [sprintQ.kind, sprintPrismSol, sprintCompSol]);

  // Mount-once URL initialization when initial URL omits valid active problem params
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;

    if (modeRef.current === 'sprint') {
      const q = sprintQRef.current;
      if (q.kind === 'composite' && q.comp) {
        const hasMatch =
          params.comp === q.comp.id &&
          params.l === undefined &&
          params.w === undefined &&
          params.h === undefined;
        if (!hasMatch) {
          updateParams({
            comp: q.comp.id,
            l: undefined,
            w: undefined,
            h: undefined,
          });
        }
      } else if (q.dims) {
        const hasMatch =
          params.l === String(q.dims.l) &&
          params.w === String(q.dims.w) &&
          params.h === String(q.dims.h) &&
          params.comp === undefined;
        if (!hasMatch) {
          updateParams({
            l: String(q.dims.l),
            w: String(q.dims.w),
            h: String(q.dims.h),
            comp: undefined,
          });
        }
      }
      return;
    }

    if (tabRef.current === 'composite') {
      const hasMatch =
        params.comp === compPresetRef.current.id &&
        params.l === undefined &&
        params.w === undefined &&
        params.h === undefined;
      if (!hasMatch) {
        updateParams({
          comp: compPresetRef.current.id,
          l: undefined,
          w: undefined,
          h: undefined,
        });
      }
    } else {
      const parsed = parsePrismDimsParams(params.l, params.w, params.h);
      const hasMatch =
        parsed !== null &&
        parsed.l === dimsRef.current.l &&
        parsed.w === dimsRef.current.w &&
        parsed.h === dimsRef.current.h &&
        params.comp === undefined;
      if (!hasMatch) {
        updateParams({
          l: String(dimsRef.current.l),
          w: String(dimsRef.current.w),
          h: String(dimsRef.current.h),
          comp: undefined,
        });
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Dedicated params.tab sync (no updateParams, no playSound)
  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    tabRef.current = nextTab;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    setSpotlightLayer(null);
    setSpotlightGroup(null);
  }, [params.tab]);

  // External hash navigation sync (no updateParams, no playSound)
  useEffect(() => {
    const nextMode = parseMode(params.mode);
    if (nextMode !== modeRef.current) {
      modeRef.current = nextMode;
      setMode(nextMode);
      setDemoPlaying(false);
      setDemoStep(0);
      setSpotlightLayer(null);
      setSpotlightGroup(null);
    }

    if (nextMode === 'sprint') {
      const urlComp = findCompositePresetById(params.comp);
      const urlDims = parsePrismDimsParams(params.l, params.w, params.h);
      if (urlComp) {
        if (sprintQRef.current.kind !== 'composite' || sprintQRef.current.comp?.id !== urlComp.id) {
          const nextQ: SprintQuestion = { kind: 'composite', comp: urlComp };
          sprintQRef.current = nextQ;
          setSprintQ(nextQ);
          setSprintStep(0);
          setSprintInput('');
          setSprintStatus(null);
          setSprintRevealed(false);
        }
      } else if (urlDims) {
        const curr = sprintQRef.current;
        if (
          curr.kind !== 'prism' ||
          !curr.dims ||
          curr.dims.l !== urlDims.l ||
          curr.dims.w !== urlDims.w ||
          curr.dims.h !== urlDims.h
        ) {
          const nextQ: SprintQuestion = { kind: 'prism', dims: urlDims };
          sprintQRef.current = nextQ;
          setSprintQ(nextQ);
          setSprintStep(0);
          setSprintInput('');
          setSprintStatus(null);
          setSprintRevealed(false);
        }
      }
      return;
    }

    const urlDims = parsePrismDimsParams(params.l, params.w, params.h);
    if (
      urlDims &&
      (urlDims.l !== dimsRef.current.l || urlDims.w !== dimsRef.current.w || urlDims.h !== dimsRef.current.h)
    ) {
      dimsRef.current = urlDims;
      setDims(urlDims);
      setDraftL(String(urlDims.l));
      setDraftW(String(urlDims.w));
      setDraftH(String(urlDims.h));
      setDimError(null);
      setVisibleLayers(urlDims.h);
      setSpotlightLayer(null);
      setDemoPlaying(false);
      setDemoStep(0);
      setGStep(0);
      setGInput('');
      setGFeedback(null);
      setGSolved(false);
    }

    const urlComp = findCompositePresetById(params.comp);
    if (urlComp && urlComp.id !== compPresetRef.current.id) {
      compPresetRef.current = urlComp;
      setCompPreset(urlComp);
      setSplitApart(false);
      setHiddenGroups(new Set());
      setSpotlightGroup(null);
      setDemoPlaying(false);
      setDemoStep(0);
      setGStep(0);
      setGInput('');
      setGFeedback(null);
      setGSolved(false);
    }
  }, [params]);

  // StrictMode-safe Demo Auto-Play timer
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= demoMax) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(demoMax, demoStep + 1);
      setDemoStep(next);
      playSound(next >= demoMax ? 'complete' : 'step');
    }, DEMO_SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoMax, demoSpeed, playSound]);

  // Demo ArrowLeft / ArrowRight keyboard navigation
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKey = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        const next = Math.min(demoMax, demoStepRef.current + 1);
        if (next !== demoStepRef.current) {
          setDemoStep(next);
          playSound(next >= demoMax ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        const prev = Math.max(0, demoStepRef.current - 1);
        if (prev !== demoStepRef.current) {
          setDemoStep(prev);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, demoMax, playSound]);

  const applyPrismDims = useCallback(
    (next: PrismDims, syncUrl = true) => {
      dimsRef.current = next;
      setDims(next);
      setDraftL(String(next.l));
      setDraftW(String(next.w));
      setDraftH(String(next.h));
      setDimError(null);
      setVisibleLayers(next.h);
      setSpotlightLayer(null);
      setDemoPlaying(false);
      setDemoStep(0);
      setGStep(0);
      setGInput('');
      setGFeedback(null);
      setGSolved(false);
      if (syncUrl) {
        updateParams({
          l: String(next.l),
          w: String(next.w),
          h: String(next.h),
          comp: undefined,
        });
      }
    },
    [updateParams]
  );

  const applyCompPreset = useCallback(
    (next: CompositePreset, syncUrl = true) => {
      compPresetRef.current = next;
      setCompPreset(next);
      setSplitApart(false);
      setHiddenGroups(new Set());
      setSpotlightGroup(null);
      setDemoPlaying(false);
      setDemoStep(0);
      setGStep(0);
      setGInput('');
      setGFeedback(null);
      setGSolved(false);
      if (syncUrl) {
        updateParams({
          comp: next.id,
          l: undefined,
          w: undefined,
          h: undefined,
        });
      }
    },
    [updateParams]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    setDemoPlaying(false);
    setDemoStep(0);
    setSpotlightLayer(null);
    setSpotlightGroup(null);

    if (nextMode === 'sprint') {
      const q = sprintQRef.current;
      if (q.kind === 'composite' && q.comp) {
        updateParams({
          mode: nextMode,
          comp: q.comp.id,
          l: undefined,
          w: undefined,
          h: undefined,
        });
      } else if (q.dims) {
        updateParams({
          mode: nextMode,
          l: String(q.dims.l),
          w: String(q.dims.w),
          h: String(q.dims.h),
          comp: undefined,
        });
      } else {
        updateParams({ mode: nextMode });
      }
      return;
    }

    if (tabRef.current === 'composite') {
      updateParams({
        mode: nextMode,
        tab: 'composite',
        comp: compPresetRef.current.id,
        l: undefined,
        w: undefined,
        h: undefined,
      });
    } else {
      updateParams({
        mode: nextMode,
        tab: 'prism',
        l: String(dimsRef.current.l),
        w: String(dimsRef.current.w),
        h: String(dimsRef.current.h),
        comp: undefined,
      });
    }
  };

  const handleTabChange = (nextTab: VolTab) => {
    playSound('click');
    tabRef.current = nextTab;
    setTab(nextTab);
    setDemoStep(0);
    setDemoPlaying(false);
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    setSpotlightLayer(null);
    setSpotlightGroup(null);

    if (nextTab === 'composite') {
      updateParams({
        tab: 'composite',
        comp: compPresetRef.current.id,
        l: undefined,
        w: undefined,
        h: undefined,
      });
    } else {
      updateParams({
        tab: 'prism',
        l: String(dimsRef.current.l),
        w: String(dimsRef.current.w),
        h: String(dimsRef.current.h),
        comp: undefined,
      });
    }
  };

  const handleDimInputChange = (key: keyof PrismDims, raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, '').slice(0, 2);
    const nextDraftL = key === 'l' ? cleaned : draftL;
    const nextDraftW = key === 'w' ? cleaned : draftW;
    const nextDraftH = key === 'h' ? cleaned : draftH;
    setDraftL(nextDraftL);
    setDraftW(nextDraftW);
    setDraftH(nextDraftH);

    if (!nextDraftL || !nextDraftW || !nextDraftH) {
      setDimError(null);
      return;
    }

    const parsed = parsePrismDimsParams(nextDraftL, nextDraftW, nextDraftH);
    if (parsed) {
      applyPrismDims(parsed);
    } else {
      const check = validatePrismDims(
        Number.parseInt(nextDraftL, 10),
        Number.parseInt(nextDraftW, 10),
        Number.parseInt(nextDraftH, 10)
      );
      setDimError(check.error ?? 'Choose whole-number dimensions from 1 to 8 unit cubes.');
    }
  };

  const handleLoadCustomDims = () => {
    const parsed = parsePrismDimsParams(draftL, draftW, draftH);
    if (!parsed) {
      playSound('nudge');
      setDimError('Choose whole-number dimensions from 1 to 8 unit cubes.');
      return;
    }
    playSound('step');
    applyPrismDims(parsed);
  };

  const resetGuided = (randomize = false) => {
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    if (randomize) {
      if (tab === 'prism') {
        applyPrismDims(generateRandomPrism());
      } else {
        applyCompPreset(generateRandomComposite(compPreset.id));
      }
    }
  };

  const handleGuidedCheck = useCallback(() => {
    if (gSolved || !gInput.trim()) return;
    const val = Number.parseInt(gInput.trim(), 10);

    if (tab === 'prism') {
      if (gStep === 0) {
        if (val === prismSol.baseArea) {
          playSound('correct');
          setGStep(1);
          setGInput('');
          setGFeedback({
            kind: 'success',
            text: `Yes! Bottom layer = ${dims.l} × ${dims.w} = ${prismSol.baseArea} cubes. Now multiply by ${dims.h} layer${dims.h === 1 ? '' : 's'}!`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 30);
        } else {
          playSound('nudge');
          setGFeedback({ kind: 'error', text: `Check the bottom layer: ${dims.l} × ${dims.w} = ?` });
        }
      } else {
        if (val === prismSol.volume) {
          playSound('complete');
          setGSolved(true);
          setGFeedback({
            kind: 'success',
            text: `Exact! ${prismSol.formulaLabel} (${prismSol.baseFormulaLabel}).`,
          });
        } else {
          playSound('nudge');
          setGFeedback({ kind: 'error', text: getVolumeDiagnosticFeedback(dims, val) });
        }
      }
      return;
    }

    // Composite guided
    if (gStep === 0) {
      if (val === compSol.volA) {
        playSound('correct');
        setGStep(1);
        setGInput('');
        setSplitApart(true);
        setGFeedback({
          kind: 'success',
          text: `Prism A = ${compSol.volA} cubic units! Now find Prism B (amber).`,
        });
        window.setTimeout(() => guidedInputRef.current?.focus(), 30);
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getVolumeDiagnosticFeedback(compSol.prismA, val) });
      }
    } else if (gStep === 1) {
      if (val === compSol.volB) {
        playSound('correct');
        setGStep(2);
        setGInput('');
        setGFeedback({
          kind: 'success',
          text: `Prism B = ${compSol.volB}! Now add Prism A + Prism B for the total volume.`,
        });
        window.setTimeout(() => guidedInputRef.current?.focus(), 30);
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getVolumeDiagnosticFeedback(compSol.prismB, val) });
      }
    } else {
      if (val === compSol.totalVolume) {
        playSound('complete');
        setGSolved(true);
        setGFeedback({ kind: 'success', text: `Solved! ${compSol.splitSummary}` });
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getCompositeDiagnosticFeedback(compSol, val) });
      }
    }
  }, [gSolved, gInput, tab, gStep, prismSol, dims, compSol, playSound]);

  const handleGuidedShowStep = () => {
    if (gSolved) return;
    if (tab === 'prism') {
      const step = prismSteps[gStep];
      if (gStep === 0) {
        playSound('step');
        setGStep(1);
        setGInput('');
        setGFeedback({
          kind: 'info',
          text: `${step.narration} Now multiply by ${dims.h} layer${dims.h === 1 ? '' : 's'}!`,
        });
        window.setTimeout(() => guidedInputRef.current?.focus(), 30);
      } else {
        playSound('complete');
        setGSolved(true);
        setGInput('');
        setGFeedback({ kind: 'info', text: prismSol.formulaLabel });
      }
      return;
    }

    const step = compSteps[gStep];
    if (gStep === 0) {
      playSound('step');
      setGStep(1);
      setSplitApart(true);
      setGInput('');
      setGFeedback({ kind: 'info', text: `${step.narration} Now find Prism B!` });
      window.setTimeout(() => guidedInputRef.current?.focus(), 30);
    } else if (gStep === 1) {
      playSound('step');
      setGStep(2);
      setSplitApart(true);
      setGInput('');
      setGFeedback({ kind: 'info', text: `${step.narration} Now add Prism A + Prism B!` });
      window.setTimeout(() => guidedInputRef.current?.focus(), 30);
    } else {
      playSound('complete');
      setGSolved(true);
      setGInput('');
      setGFeedback({ kind: 'info', text: compSol.splitSummary });
    }
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintRevealed || !sprintInput.trim()) return;
    const val = Number.parseInt(sprintInput.trim(), 10);

    if (sprintQ.kind === 'prism' && sprintPrismSol && sprintQ.dims) {
      if (sprintStep === 0) {
        if (val === sprintPrismSol.baseArea) {
          playSound('correct');
          setSprintStats((p) => ({
            ...p,
            score: p.score + 10,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
          }));
          setSprintStep(1);
          setSprintInput('');
          setSprintStatus({
            kind: 'ok',
            text: `Base layer = ${sprintPrismSol.baseArea} cubes! Now multiply by ${sprintQ.dims.h} layer${sprintQ.dims.h === 1 ? '' : 's'} for total volume.`,
          });
          window.setTimeout(() => sprintInputRef.current?.focus(), 30);
        } else {
          playSound('nudge');
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
          setSprintStatus({
            kind: 'err',
            text: `Check the bottom layer: ${sprintQ.dims.l} × ${sprintQ.dims.w} = ?`,
          });
        }
      } else {
        if (val === sprintPrismSol.volume) {
          playSound('complete');
          setSprintStats((p) => ({
            score: p.score + 25,
            streak: p.streak + 1,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
            solved: p.solved + 1,
          }));
          setSprintStatus({ kind: 'ok', text: sprintPrismSol.formulaLabel });
          setSprintRevealed(true);
        } else {
          playSound('nudge');
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
          setSprintStatus({
            kind: 'err',
            text: getVolumeDiagnosticFeedback(sprintQ.dims, val),
          });
        }
      }
      return;
    }

    if (sprintQ.kind === 'composite' && sprintCompSol) {
      if (sprintStep === 0) {
        if (val === sprintCompSol.volA) {
          playSound('correct');
          setSprintStats((p) => ({
            ...p,
            score: p.score + 10,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
          }));
          setSprintStep(1);
          setSprintInput('');
          setSprintStatus({
            kind: 'ok',
            text: `Prism A = ${sprintCompSol.volA} cubic units! Now find Prism B.`,
          });
          window.setTimeout(() => sprintInputRef.current?.focus(), 30);
        } else {
          playSound('nudge');
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
          setSprintStatus({
            kind: 'err',
            text: getVolumeDiagnosticFeedback(sprintCompSol.prismA, val),
          });
        }
      } else if (sprintStep === 1) {
        if (val === sprintCompSol.volB) {
          playSound('correct');
          setSprintStats((p) => ({
            ...p,
            score: p.score + 10,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
          }));
          setSprintStep(2);
          setSprintInput('');
          setSprintStatus({
            kind: 'ok',
            text: `Prism B = ${sprintCompSol.volB} cubic units! Now add Prism A + Prism B.`,
          });
          window.setTimeout(() => sprintInputRef.current?.focus(), 30);
        } else {
          playSound('nudge');
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
          setSprintStatus({
            kind: 'err',
            text: getVolumeDiagnosticFeedback(sprintCompSol.prismB, val),
          });
        }
      } else {
        if (val === sprintCompSol.totalVolume) {
          playSound('complete');
          setSprintStats((p) => ({
            score: p.score + 25,
            streak: p.streak + 1,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
            solved: p.solved + 1,
          }));
          setSprintStatus({ kind: 'ok', text: sprintCompSol.splitSummary });
          setSprintRevealed(true);
        } else {
          playSound('nudge');
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
          setSprintStatus({
            kind: 'err',
            text: getCompositeDiagnosticFeedback(sprintCompSol, val),
          });
        }
      }
    }
  }, [sprintRevealed, sprintInput, sprintQ, sprintStep, sprintPrismSol, sprintCompSol, playSound]);

  const nextSprintQ = (filter: 'mixed' | VolTab = sprintKind) => {
    playSound('click');
    const chosen: VolTab = filter === 'mixed' ? (Math.random() < 0.65 ? 'prism' : 'composite') : filter;
    const nextQ: SprintQuestion =
      chosen === 'prism'
        ? { kind: 'prism', dims: generateRandomPrism() }
        : { kind: 'composite', comp: generateRandomComposite(sprintQ.comp?.id) };

    sprintQRef.current = nextQ;
    setSprintQ(nextQ);
    setSprintStep(0);
    setSprintInput('');
    setSprintStatus(null);
    setSprintRevealed(false);

    if (nextQ.kind === 'composite' && nextQ.comp) {
      updateParams({
        comp: nextQ.comp.id,
        l: undefined,
        w: undefined,
        h: undefined,
      });
    } else if (nextQ.dims) {
      updateParams({
        l: String(nextQ.dims.l),
        w: String(nextQ.dims.w),
        h: String(nextQ.dims.h),
        comp: undefined,
      });
    }
  };

  useEffect(() => {
    if (mode === 'guided' && !gSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGInput('');
        else if (key !== '.') setGInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'sprint' && !sprintRevealed) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, gSolved, sprintRevealed, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  const demoNarration =
    mode === 'demo'
      ? tab === 'prism'
        ? demoStep === 0
          ? `Start with an empty ${dims.l} × ${dims.w} footprint. Press Next Step to stack layers of ${prismSol.baseArea} unit cubes!`
          : `${demoStep} of ${dims.h} layer${dims.h === 1 ? '' : 's'} stacked: Base (${dims.l} × ${dims.w} = ${prismSol.baseArea}) × ${demoStep} = ${demoStep * prismSol.baseArea} cubic units.`
        : demoStep === 0
          ? `Composite figure: ${compSol.label}. Click Next Step to split into two rectangular prisms!`
          : demoStep === 1
            ? `Split apart! Green is Prism A (${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h}) and amber is Prism B (${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h}).`
            : demoStep === 2
              ? `Find each prism's volume: Prism A = ${compSol.volA} cubic units, Prism B = ${compSol.volB} cubic units.`
              : `Add them together! ${compSol.splitSummary}.`
      : null;

  const guidedPromptText =
    mode === 'guided'
      ? gSolved
        ? tab === 'prism'
          ? prismSol.formulaLabel
          : compSol.splitSummary
        : tab === 'prism'
          ? (prismSteps[gStep]?.promptTitle ?? null)
          : (compSteps[gStep]?.promptTitle ?? null)
      : mode === 'sprint'
        ? sprintRevealed
          ? sprintQ.kind === 'prism' && sprintPrismSol
            ? sprintPrismSol.formulaLabel
            : sprintCompSol?.splitSummary ?? null
          : (sprintSteps[sprintStep]?.promptTitle ?? null)
        : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'prism'
        ? visibleLayers === 0
          ? `${dims.l} × ${dims.w} base footprint shown. Click the base grid or a layer row to stack layers!`
          : visibleLayers < dims.h
            ? `${dims.l} × ${dims.w} × ${visibleLayers} shown: Base layer ${prismSol.baseArea} cubes, ${visibleLayers * prismSol.baseArea} cubes stacked so far.`
            : `${dims.l} × ${dims.w} × ${dims.h}: Base layer ${prismSol.baseArea} cubes, Volume ${prismSol.volume} cubic units.`
        : hiddenGroups.size > 0
          ? `Split the composite shape into two non-overlapping rectangular prisms. Tap a dashed prism or Reveal All to uncover Prism A and Prism B.`
          : `Split the composite shape into two non-overlapping rectangular prisms: ${compSol.splitSummary}.`
      : null;

  const activeFeedbackText =
    mode === 'guided' ? gFeedback?.text ?? null : mode === 'sprint' ? sprintStatus?.text ?? null : null;

  const activeSpeechText = activeFeedbackText ?? demoNarration ?? guidedPromptText ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const renderTabs = () => (
    <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
      {(
        [
          { id: 'prism', label: 'Rectangular Prism' },
          { id: 'composite', label: 'Composite Figures' },
        ] as Array<{ id: VolTab; label: string }>
      ).map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={tab === item.id}
          onClick={() => handleTabChange(item.id)}
          className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:flex-none sm:text-sm ${
            tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const helperLabel = tab === 'prism' ? 'Layer Helper' : 'Prism Helper';

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={VOL_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode !== 'sprint' && renderTabs()}

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Volume of Rectangular Prisms"
            steps={[
              { label: 'Find Base Area (B)', detail: 'Count the cubes in the bottom layer: length × width.', roleClass: 'role-indigo' },
              { label: 'Multiply by Height (h)', detail: 'Stack h equal layers: V = l × w × h = B × h.', roleClass: 'role-emerald' },
              { label: 'Split Composite Shapes', detail: 'Break composite shapes into Prism A + Prism B, find each volume, and add!', roleClass: 'role-amber' },
            ]}
            commonMistake="Add composite volumes, don't multiply them! And never count hidden back cubes as zero."
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              mode === 'sprint'
                ? sprintQ.kind === 'prism' && sprintQ.dims
                  ? { kind: 'volume', l: sprintQ.dims.l, w: sprintQ.dims.w, h: sprintQ.dims.h }
                  : sprintCompSol
                    ? {
                        kind: 'volume',
                        l: sprintCompSol.prismA.l,
                        w: sprintCompSol.prismA.w,
                        h: sprintCompSol.prismA.h,
                        isComposite: true,
                        secondLabel: `${sprintCompSol.prismB.l} × ${sprintCompSol.prismB.w} × ${sprintCompSol.prismB.h}`,
                      }
                    : { kind: 'volume', l: dims.l, w: dims.w, h: dims.h }
                : tab === 'prism'
                  ? { kind: 'volume', l: dims.l, w: dims.w, h: dims.h }
                  : {
                      kind: 'volume',
                      l: compPreset.prismA.l,
                      w: compPreset.prismA.w,
                      h: compPreset.prismA.h,
                      isComposite: true,
                      secondLabel: `${compPreset.prismB.l} × ${compPreset.prismB.w} × ${compPreset.prismB.h}`,
                    }
            )}
          />
        </div>

        {/* Preset Strip */}
        {mode !== 'sprint' && tab === 'prism' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {PRISM_PRESETS.map((p) => {
              const active = dims.l === p.dims.l && dims.w === p.dims.w && dims.h === p.dims.h;
              return (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    playSound('click');
                    applyPrismDims(p.dims);
                  }}
                  className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}

        {mode !== 'sprint' && tab === 'composite' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Figures:</span>
            {COMPOSITE_PRESETS.map((p) => {
              const active = compPreset.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    playSound('click');
                    applyCompPreset(p);
                  }}
                  className={`min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}

        {/* ==================== EXPLORE ==================== */}
        {mode === 'explore' && tab === 'prism' && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-3">
              {[
                { key: 'l' as const, label: 'Length (l)', val: dims.l, draft: draftL },
                { key: 'w' as const, label: 'Width (w)', val: dims.w, draft: draftW },
                { key: 'h' as const, label: 'Height (h)', val: dims.h, draft: draftH },
              ].map((ctrl) => (
                <div key={ctrl.key}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs font-extrabold text-[var(--ink)]">
                    <span>{ctrl.label}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={ctrl.draft}
                      onChange={(e) => handleDimInputChange(ctrl.key, e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustomDims()}
                      aria-label={`Custom ${ctrl.label}`}
                      className="tabular-nums h-9 w-12 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-black text-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    />
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={ctrl.val}
                    aria-label={ctrl.label}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      const updated = { ...dims, [ctrl.key]: nextVal };
                      applyPrismDims(updated);
                    }}
                    className="w-full accent-teal-700"
                  />
                </div>
              ))}
            </div>

            {dimError && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
              >
                {dimError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleLoadCustomDims}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    applyPrismDims(generateRandomPrism());
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <Dices className="h-3.5 w-3.5 text-indigo-600" />
                  Random
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('step');
                    setVisibleLayers(dims.h);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setVisibleLayers(0);
                    setSpotlightLayer(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide All
                </button>
                <button
                  type="button"
                  aria-pressed={showHelper}
                  onClick={() => setShowHelper((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    showHelper
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {helperLabel}
                </button>
              </div>
            </div>

            <div className={`grid gap-4 ${showHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <IsometricPrismSvg
                    cubes={prismSol.cubes}
                    visibleLayers={visibleLayers}
                    highlightLayer={
                      spotlightLayer !== null
                        ? spotlightLayer
                        : visibleLayers > 0 && visibleLayers < dims.h
                          ? visibleLayers - 1
                          : null
                    }
                    footprintDims={visibleLayers === 0 ? { l: dims.l, w: dims.w } : undefined}
                    onClickFootprint={() => {
                      playSound('click');
                      setVisibleLayers(1);
                    }}
                    onClickLayer={(z) => {
                      playSound('click');
                      if (visibleLayers < dims.h) {
                        setVisibleLayers((v) => Math.min(dims.h, v + 1));
                      } else {
                        setVisibleLayers(z);
                      }
                    }}
                    dimensionBadge={
                      visibleLayers === dims.h
                        ? `${dims.l} × ${dims.w} × ${dims.h}`
                        : `${dims.l} × ${dims.w} × ${visibleLayers} (${visibleLayers} / ${dims.h} layers)`
                    }
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <span className="text-xs font-bold text-[var(--ink-muted)]">Slice layers:</span>
                    <input
                      type="range"
                      min={0}
                      max={dims.h}
                      value={visibleLayers}
                      onChange={(e) => {
                        setVisibleLayers(Number(e.target.value));
                        setSpotlightLayer(null);
                      }}
                      aria-label="Visible layers"
                      className="w-36 accent-indigo-600"
                    />
                    <span className="role-indigo tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-extrabold">
                      {visibleLayers} / {dims.h} layer{dims.h === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="role-indigo rounded-2xl border px-4 py-3 text-center">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider">Base Layer (B = l × w)</div>
                    <div className="tabular-nums text-lg font-black">
                      {visibleLayers === 0 ? `${dims.l} × ${dims.w} = ?` : `${dims.l} × ${dims.w} = ${prismSol.baseArea} cubes`}
                    </div>
                  </div>
                  <div className="role-emerald rounded-2xl border px-4 py-3 text-center">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider">Volume (V = l × w × h)</div>
                    <div className="tabular-nums text-lg font-black">
                      {visibleLayers === dims.h
                        ? `${prismSol.volume} cubic units`
                        : visibleLayers === 0
                          ? '? cubic units'
                          : `${visibleLayers * prismSol.baseArea} cubes shown (${visibleLayers} of ${dims.h})`}
                    </div>
                  </div>
                </div>
              </div>

              {showHelper && (
                <LayerStackHelper
                  tab="prism"
                  dims={dims}
                  compSol={compSol}
                  mode="demo"
                  revealedLayers={visibleLayers}
                  spotlightKey={spotlightLayer}
                  onSelectLayer={(layers) => {
                    playSound('click');
                    if (visibleLayers < layers) setVisibleLayers(layers);
                    setSpotlightLayer((prev) => (prev === layers - 1 ? null : layers - 1));
                  }}
                  onHide={() => setShowHelper(false)}
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-bold text-teal-950 sm:text-sm">
              <span>{exploreSummary}</span>
              <SpeakButton text={exploreSummary} />
            </div>
          </div>
        )}

        {mode === 'explore' && tab === 'composite' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] sm:text-sm">
                <span>Tap Prism A or B on the figure to reveal or hide it, then add both volumes!</span>
                <SpeakButton text={exploreSummary} />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('step');
                    setHiddenGroups(new Set());
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setHiddenGroups(new Set(['A', 'B']));
                    setSpotlightGroup(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide All
                </button>
                <button
                  type="button"
                  aria-pressed={splitApart}
                  onClick={() => {
                    playSound('click');
                    setSplitApart((v) => !v);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    splitApart ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-indigo-300 bg-indigo-50 text-indigo-900'
                  }`}
                >
                  <Scissors className="h-4 w-4" />
                  {splitApart ? 'Join Back Together' : 'Split Into Prism A + B'}
                </button>
                <button
                  type="button"
                  aria-pressed={showHelper}
                  onClick={() => setShowHelper((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    showHelper
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {helperLabel}
                </button>
              </div>
            </div>

            <div className={`grid gap-4 ${showHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <IsometricPrismSvg
                    cubes={compSol.cubes}
                    splitApart={splitApart}
                    hiddenGroups={hiddenGroups}
                    highlightGroup={spotlightGroup}
                    onClickGroup={(group) => {
                      playSound('click');
                      setHiddenGroups((prev) => {
                        const next = new Set(prev);
                        if (next.has(group)) next.delete(group);
                        else next.add(group);
                        return next;
                      });
                    }}
                    dimensionBadge={compSol.label}
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="role-emerald rounded-2xl border px-3 py-2.5 text-center">
                    <div className="text-[10px] font-extrabold uppercase">Prism A</div>
                    <div className="tabular-nums text-base font-black">
                      {hiddenGroups.has('A')
                        ? `${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h} = ?`
                        : `${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h} = ${compSol.volA}`}
                    </div>
                  </div>
                  <div className="role-amber rounded-2xl border px-3 py-2.5 text-center">
                    <div className="text-[10px] font-extrabold uppercase">Prism B</div>
                    <div className="tabular-nums text-base font-black">
                      {hiddenGroups.has('B')
                        ? `${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h} = ?`
                        : `${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h} = ${compSol.volB}`}
                    </div>
                  </div>
                  <div className="role-slate rounded-2xl border px-3 py-2.5 text-center">
                    <div className="text-[10px] font-extrabold uppercase">Total Volume</div>
                    <div className="tabular-nums text-base font-black">
                      {hiddenGroups.has('A') || hiddenGroups.has('B')
                        ? '? cubic units'
                        : `${compSol.totalVolume} cubic units`}
                    </div>
                  </div>
                </div>
              </div>

              {showHelper && (
                <LayerStackHelper
                  tab="composite"
                  dims={dims}
                  compSol={compSol}
                  mode="demo"
                  hiddenGroups={hiddenGroups}
                  spotlightKey={spotlightGroup}
                  onSelectGroup={(group) => {
                    playSound('click');
                    if (group === 'total') {
                      setHiddenGroups(new Set());
                      setSpotlightGroup(null);
                      return;
                    }
                    setHiddenGroups((prev) => {
                      if (!prev.has(group)) return prev;
                      const next = new Set(prev);
                      next.delete(group);
                      return next;
                    });
                    setSpotlightGroup((prev) => (prev === group ? null : group));
                  }}
                  onHide={() => setShowHelper(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    const prev = Math.max(0, demoStep - 1);
                    setDemoStep(prev);
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoMax}
                  onClick={() => {
                    setDemoPlaying(false);
                    const next = Math.min(demoMax, demoStep + 1);
                    setDemoStep(next);
                    playSound(next >= demoMax ? 'complete' : 'step');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-40 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={demoPlaying}
                  onClick={() => {
                    if (demoStep >= demoMax) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    demoPlaying ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep(0);
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as DemoSpeed[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={demoSpeed === s}
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2.5 py-0.5 capitalize focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {demoMax}
                </span>
                <button
                  type="button"
                  aria-pressed={showHelper}
                  onClick={() => setShowHelper((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    showHelper
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {helperLabel}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <div className={`grid gap-4 ${showHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                {tab === 'prism' ? (
                  <IsometricPrismSvg
                    cubes={prismSol.cubes}
                    visibleLayers={demoStep}
                    highlightLayer={
                      spotlightLayer !== null ? spotlightLayer : demoStep > 0 ? demoStep - 1 : null
                    }
                    footprintDims={{ l: dims.l, w: dims.w }}
                    dimensionBadge={
                      demoStep === dims.h
                        ? `${dims.l} × ${dims.w} × ${dims.h}`
                        : `${dims.l} × ${dims.w} × ${demoStep} shown (target ${dims.l} × ${dims.w} × ${dims.h})`
                    }
                  />
                ) : (
                  <IsometricPrismSvg
                    cubes={compSol.cubes}
                    splitApart={demoStep >= 1 && demoStep < 3}
                    highlightGroup={spotlightGroup}
                    dimensionBadge={demoStep >= 3 ? `Total = ${compSol.totalVolume} cu. units` : compSol.label}
                  />
                )}
              </div>

              {showHelper && (
                <LayerStackHelper
                  tab={tab}
                  dims={dims}
                  compSol={compSol}
                  mode="demo"
                  spotlightKey={tab === 'prism' ? spotlightLayer : spotlightGroup}
                  onSelectLayer={(layers) => {
                    playSound('click');
                    setSpotlightLayer((prev) => (prev === layers - 1 ? null : layers - 1));
                  }}
                  onSelectGroup={(group) => {
                    playSound('click');
                    if (group === 'total') {
                      setSpotlightGroup(null);
                      return;
                    }
                    setSpotlightGroup((prev) => (prev === group ? null : group));
                  }}
                  onHide={() => setShowHelper(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== GUIDED ==================== */}
        {mode === 'guided' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                {(tab === 'prism'
                  ? [
                      { n: 1, label: 'Base Layer' },
                      { n: 2, label: 'Total Volume' },
                    ]
                  : [
                      { n: 1, label: 'Prism A' },
                      { n: 2, label: 'Prism B' },
                      { n: 3, label: 'Total' },
                    ]
                ).map((item, idx) => (
                  <span
                    key={item.label}
                    className={`rounded-full border px-2.5 py-1 transition ${
                      !gSolved && gStep === idx
                        ? 'border-teal-600 bg-teal-100 text-teal-950 shadow-xs'
                        : gSolved || gStep > idx
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.n}. {item.label}
                  </span>
                ))}
              </div>

              <button
                type="button"
                aria-pressed={showHelper}
                onClick={() => setShowHelper((v) => !v)}
                className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  showHelper
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                {helperLabel}
              </button>
            </div>

            <div className={`grid gap-3 sm:gap-4 ${showHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  {tab === 'prism' ? (
                    <IsometricPrismSvg
                      cubes={prismSol.cubes}
                      visibleLayers={gStep === 0 && !gSolved ? 1 : dims.h}
                      highlightLayer={gStep === 0 && !gSolved ? 0 : null}
                      dimensionBadge={`l = ${dims.l}, w = ${dims.w}, h = ${dims.h}`}
                    />
                  ) : (
                    <IsometricPrismSvg
                      cubes={compSol.cubes}
                      splitApart={splitApart || gStep >= 1}
                      highlightGroup={!gSolved ? (gStep === 0 ? 'A' : gStep === 1 ? 'B' : null) : null}
                      dimensionBadge={`A: ${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h} | B: ${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h}`}
                    />
                  )}
                </div>

                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-extrabold text-[var(--ink)] sm:text-base">
                        {guidedPromptText}
                      </div>
                      <SpeakButton text={guidedPromptText} />
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {!gSolved ? (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="numeric"
                            value={gInput}
                            onChange={(e) => setGInput(e.target.value.replace(/[^\d]/g, ''))}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                            placeholder="?"
                            aria-label={guidedPromptText ?? 'Volume answer'}
                            className="tabular-nums h-11 w-20 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedCheck}
                            className="min-h-[44px] flex-1 rounded-xl bg-teal-700 px-4 py-2 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:flex-none"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={handleGuidedShowStep}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                          >
                            Show Step
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => resetGuided(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white hover:bg-emerald-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          <Dices className="h-4 w-4" />
                          Next Problem
                        </button>
                      )}
                    </div>
                  </div>
                  {gFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                        gFeedback.kind === 'error'
                          ? 'border-rose-300 bg-rose-50 text-rose-900'
                          : gFeedback.kind === 'success'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                      }`}
                    >
                      <span>{gFeedback.text}</span>
                      <SpeakButton text={gFeedback.text} />
                    </div>
                  )}
                </div>
              </div>

              {showHelper && (
                <LayerStackHelper
                  tab={tab}
                  dims={dims}
                  compSol={compSol}
                  mode="guided"
                  activeStep={gStep}
                  solved={gSolved}
                  onSelectLayer={(layers, cubes) => {
                    if (gSolved) return;
                    playSound('click');
                    setGInput(String(cubes));
                    setGFeedback({
                      kind: 'info',
                      text: `Selected ${layers} ${layers === 1 ? 'layer' : 'layers'} = ${cubes}. Press Check!`,
                    });
                    guidedInputRef.current?.focus();
                  }}
                  onSelectGroup={(group, value) => {
                    if (gSolved) return;
                    playSound('click');
                    setGInput(String(value));
                    setGFeedback({
                      kind: 'info',
                      text: `Selected ${group === 'total' ? 'total' : `Prism ${group}`} = ${value}. Press Check!`,
                    });
                    guidedInputRef.current?.focus();
                  }}
                  onHide={() => setShowHelper(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== SPRINT ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                {(
                  [
                    { id: 'mixed', label: 'Mixed' },
                    { id: 'prism', label: 'Prisms' },
                    { id: 'composite', label: 'Composite' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={sprintKind === item.id}
                    onClick={() => {
                      setSprintKind(item.id);
                      nextSprintQ(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      sprintKind === item.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={sprintPeek}
                  onClick={() => setSprintPeek((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    sprintPeek
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Layers Peek
                </button>
                <button
                  type="button"
                  onClick={() => nextSprintQ()}
                  className="min-h-[44px] rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  New Problem
                </button>
              </div>
            </div>

            <div className={`grid gap-4 ${sprintPeek ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs font-extrabold text-teal-950 sm:text-sm">
                  <span className="tabular-nums">
                    Sprint: {guidedPromptText}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!sprintRevealed && (
                      <div className="flex items-center gap-1 text-[11px] font-extrabold">
                        {(sprintQ.kind === 'prism'
                          ? ['Base', 'Volume']
                          : ['Prism A', 'Prism B', 'Total']
                        ).map((label, idx) => (
                          <span
                            key={label}
                            className={`rounded-full border px-2 py-0.5 ${
                              sprintStep === idx
                                ? 'border-teal-600 bg-teal-100 text-teal-950'
                                : sprintStep > idx
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]'
                            }`}
                          >
                            {idx + 1}. {label}
                          </span>
                        ))}
                      </div>
                    )}
                    <SpeakButton text={guidedPromptText} />
                  </div>
                </div>

                {sprintQ.kind === 'prism' && sprintPrismSol && sprintQ.dims ? (
                  <IsometricPrismSvg
                    cubes={sprintPrismSol.cubes}
                    visibleLayers={sprintStep === 0 && !sprintRevealed ? 1 : sprintQ.dims.h}
                    highlightLayer={sprintStep === 0 && !sprintRevealed ? 0 : null}
                    dimensionBadge={`${sprintQ.dims.l} × ${sprintQ.dims.w} × ${sprintQ.dims.h}`}
                  />
                ) : sprintCompSol ? (
                  <IsometricPrismSvg
                    cubes={sprintCompSol.cubes}
                    splitApart={sprintStep >= 1 || sprintRevealed}
                    highlightGroup={!sprintRevealed ? (sprintStep === 0 ? 'A' : sprintStep === 1 ? 'B' : null) : null}
                    dimensionBadge={`A: ${sprintCompSol.prismA.l}×${sprintCompSol.prismA.w}×${sprintCompSol.prismA.h} | B: ${sprintCompSol.prismB.l}×${sprintCompSol.prismB.w}×${sprintCompSol.prismB.h}`}
                  />
                ) : null}

                {!sprintRevealed && (
                  <div className="flex flex-wrap justify-center gap-2">
                    <input
                      ref={sprintInputRef}
                      type="text"
                      inputMode="numeric"
                      value={sprintInput}
                      onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                      placeholder="?"
                      aria-label={guidedPromptText ?? 'Sprint step answer'}
                      autoFocus
                      className="tabular-nums h-12 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-xl font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    />
                    <button
                      type="button"
                      onClick={handleSprintCheck}
                      className="min-h-[44px] h-12 rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      Check
                    </button>
                  </div>
                )}

                {sprintStatus && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                      sprintStatus.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {sprintStatus.kind === 'ok' && <CheckCircle2 className="h-4 w-4 text-emerald-700" />}
                      {sprintStatus.text}
                    </span>
                    <div className="flex items-center gap-2">
                      <SpeakButton text={sprintStatus.text} />
                      {sprintRevealed && (
                        <button
                          type="button"
                          onClick={() => nextSprintQ()}
                          className="min-h-[44px] rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          Next Problem →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {sprintPeek && (
                <LayerStackHelper
                  tab={sprintQ.kind}
                  dims={sprintQ.dims ?? sprintCompSol?.prismA ?? dims}
                  compSol={sprintCompSol ?? compSol}
                  mode="peek"
                  onHide={() => setSprintPeek(false)}
                />
              )}
            </div>
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
