import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { StudioMode } from '../components/ModeSwitcher.tsx';
import { useWorksheetPrint } from '../components/worksheet/PrintWorksheetButton.tsx';
import type { WorksheetSpec } from '../components/worksheet/types.ts';
import { useClassroom, type KeypadHandler } from '../context/ClassroomContext.tsx';
import type { GradeId } from '../data/curriculum.ts';
import { isEditableEventTarget } from '../utils/keyboard.ts';
import type { SoundKind } from '../utils/sound.ts';
import { stopSpeaking, type SpeechLanguage } from '../utils/speech.ts';

export type DemoSpeed = 'slow' | 'normal' | 'fast';

export const DEMO_SPEED_MS: Record<DemoSpeed, number> = {
  slow: 2600,
  normal: 1700,
  fast: 900,
};

const VALID_MODES: ReadonlySet<string> = new Set(['explore', 'demo', 'guided', 'sprint']);

function resolveMode(raw: string | undefined, fallback: StudioMode): StudioMode {
  if (raw && VALID_MODES.has(raw)) {
    return raw as StudioMode;
  }
  return fallback;
}

export interface UseStudioShellOptions<TTab extends string = string> {
  grade: GradeId;
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
  buildWorksheet: () => WorksheetSpec;
  defaultMode?: StudioMode;
  defaultTab?: TTab;
  parseTab?: (raw?: string) => TTab;
  demoStepCount?: number;
  onDemoStepChange?: (nextStep: number) => void;
  speechText?: string | null;
  speechLang?: SpeechLanguage;
  keypadHandler?: KeypadHandler | null;
  earlyReaderOverride?: boolean;
}

export interface UseStudioShellReturn<TTab extends string = string> {
  mode: StudioMode;
  setMode: (nextMode: StudioMode, extraParams?: Record<string, string | undefined>) => void;
  tab: TTab;
  setTab: (nextTab: TTab, extraParams?: Record<string, string | undefined>) => void;
  demoStep: number;
  setDemoStep: (step: number | ((prev: number) => number)) => void;
  autoPlay: boolean;
  setAutoPlay: (playing: boolean | ((prev: boolean) => boolean)) => void;
  speed: DemoSpeed;
  setSpeed: (speed: DemoSpeed) => void;
  stepDemoPrev: () => void;
  stepDemoNext: () => void;
  resetDemo: () => void;
  earlyReaderMode: boolean;
  setEarlyReaderMode: (enabled: boolean) => void;
  triggerPrint: () => void;
  triggerDownloadPdf: () => Promise<void>;
  pdfLoading: boolean;
  pdfNotice: string | null;
  printOverlay: ReactNode;
  playSound: (kind: SoundKind) => void;
}

export function useStudioShell<TTab extends string = string>(
  options: UseStudioShellOptions<TTab>
): UseStudioShellReturn<TTab> {
  const {
    grade,
    params,
    updateParams,
    buildWorksheet,
    defaultMode = 'explore',
    defaultTab = '' as TTab,
    parseTab,
    demoStepCount = 1,
    onDemoStepChange,
    speechText,
    speechLang = 'en',
    keypadHandler,
    earlyReaderOverride,
  } = options;

  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } =
    useWorksheetPrint(buildWorksheet);

  const [mode, setModeState] = useState<StudioMode>(() =>
    resolveMode(params.mode, defaultMode)
  );
  const [tab, setTabState] = useState<TTab>(() =>
    parseTab ? parseTab(params.tab) : defaultTab
  );
  const [demoStep, setDemoStepState] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [speed, setSpeed] = useState<DemoSpeed>('normal');
  const [earlyReaderMode, setEarlyReaderMode] = useState<boolean>(
    () => earlyReaderOverride ?? (grade as number) <= 2
  );

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const tabRef = useRef(tab);
  tabRef.current = tab;

  const demoStepRef = useRef(demoStep);
  demoStepRef.current = demoStep;

  const maxStep = Math.max(0, demoStepCount - 1);

  const onDemoStepChangeRef = useRef(onDemoStepChange);
  onDemoStepChangeRef.current = onDemoStepChange;

  // Sync external route param changes for mode without calling updateParams or playSound
  useEffect(() => {
    const incoming = resolveMode(params.mode, defaultMode);
    if (incoming !== modeRef.current) {
      modeRef.current = incoming;
      setModeState(incoming);
      if (incoming !== 'demo') {
        setAutoPlay(false);
      }
    }
  }, [params.mode, defaultMode]);

  // Sync external route param changes for tab without calling updateParams or playSound
  useEffect(() => {
    if (!parseTab) return;
    const incomingTab = parseTab(params.tab);
    if (incomingTab !== tabRef.current) {
      tabRef.current = incomingTab;
      setTabState(incomingTab);
    }
  }, [params.tab, parseTab]);

  // Clamp demoStep if demoStepCount shrinks
  useEffect(() => {
    if (demoStepRef.current > maxStep) {
      demoStepRef.current = maxStep;
      setDemoStepState(maxStep);
    }
  }, [maxStep]);

  const setMode = useCallback(
    (nextMode: StudioMode, extraParams?: Record<string, string | undefined>) => {
      modeRef.current = nextMode;
      setModeState(nextMode);
      if (nextMode !== 'demo') {
        setAutoPlay(false);
      }
      updateParams(extraParams ? { ...extraParams, mode: nextMode } : { mode: nextMode });
    },
    [updateParams]
  );

  const setTab = useCallback(
    (nextTab: TTab, extraParams?: Record<string, string | undefined>) => {
      tabRef.current = nextTab;
      setTabState(nextTab);
      updateParams(extraParams ? { ...extraParams, tab: nextTab } : { tab: nextTab });
    },
    [updateParams]
  );

  const setDemoStep = useCallback(
    (step: number | ((prev: number) => number)) => {
      const resolved =
        typeof step === 'function' ? step(demoStepRef.current) : step;
      const clamped = Math.max(0, Math.min(maxStep, resolved));
      demoStepRef.current = clamped;
      setDemoStepState(clamped);
    },
    [maxStep]
  );

  const stepDemoPrev = useCallback(() => {
    setAutoPlay(false);
    const prev = Math.max(0, demoStepRef.current - 1);
    if (prev !== demoStepRef.current) {
      demoStepRef.current = prev;
      setDemoStepState(prev);
      onDemoStepChangeRef.current?.(prev);
      playSound('click');
    }
  }, [playSound]);

  const stepDemoNext = useCallback(() => {
    setAutoPlay(false);
    const next = Math.min(maxStep, demoStepRef.current + 1);
    if (next !== demoStepRef.current) {
      demoStepRef.current = next;
      setDemoStepState(next);
      onDemoStepChangeRef.current?.(next);
      playSound(next >= maxStep ? 'complete' : 'step');
    }
  }, [maxStep, playSound]);

  const resetDemo = useCallback(() => {
    setAutoPlay(false);
    demoStepRef.current = 0;
    setDemoStepState(0);
    onDemoStepChangeRef.current?.(0);
  }, []);

  // Auto-Play timer: StrictMode-safe (playSound outside setState updater)
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= maxStep) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(maxStep, demoStep + 1);
      demoStepRef.current = next;
      setDemoStepState(next);
      onDemoStepChangeRef.current?.(next);
      playSound(next >= maxStep ? 'complete' : 'step');
    }, DEMO_SPEED_MS[speed]);

    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, maxStep, speed, playSound]);

  // Demo ArrowLeft / ArrowRight keyboard shortcuts
  useEffect(() => {
    if (mode !== 'demo' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepDemoNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepDemoPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, stepDemoNext, stepDemoPrev]);

  // Read Aloud speech text synchronization & unmount cleanup
  useEffect(() => {
    setActiveSpeechText(speechText ?? null, speechLang);
  }, [speechText, speechLang, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  // On-screen keypad handler registration & cleanup
  useEffect(() => {
    if (keypadHandler) {
      registerKeypadHandler(keypadHandler);
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
    return undefined;
  }, [keypadHandler, registerKeypadHandler]);

  return {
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
  };
}
