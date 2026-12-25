import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeypadHandler } from '../context/ClassroomContext.tsx';
import type { GradeId } from '../data/curriculum.ts';
import type { WorksheetSpec } from '../components/worksheet/types.ts';
import { DEMO_SPEED_MS, type UseStudioShellOptions, type UseStudioShellReturn } from './useStudioShell.ts';

function makeWorksheetSpec(): WorksheetSpec {
  return {
    title: 'Sample Worksheet',
    subtitle: 'Grade 1 · Unit 1 · 1.OA.A.1',
    directions: 'Solve each problem.',
    problems: [],
  };
}

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!next || !prev) return true;
  if (prev.length !== next.length) return true;
  for (let i = 0; i < next.length; i++) {
    if (!Object.is(prev[i], next[i])) return true;
  }
  return false;
}

describe('useStudioShell', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.doUnmock('../components/worksheet/PrintWorksheetButton.tsx');
    vi.doUnmock('../utils/speech.ts');
    vi.restoreAllMocks();
    vi.resetModules();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  async function mountHookHarness<TTab extends string = string>(
    initialOptions: UseStudioShellOptions<TTab>
  ) {
    const playSoundMock = vi.fn();
    const registerKeypadHandlerMock = vi.fn();
    const setActiveSpeechTextMock = vi.fn();
    const stopSpeakingMock = vi.fn();
    const triggerPrintMock = vi.fn();
    const triggerDownloadPdfMock = vi.fn(async () => {});
    const fakeOverlay: ReactNode = 'PRINT_OVERLAY_NODE';

    const listeners = new Map<string, Set<(e: KeyboardEvent) => void>>();
    const scheduledTimers = new Map<number, { fn: () => void; ms: number }>();
    let nextTimerId = 1;

    vi.stubGlobal('window', {
      setTimeout: vi.fn((fn: () => void, ms: number) => {
        const id = nextTimerId++;
        scheduledTimers.set(id, { fn, ms });
        return id;
      }),
      clearTimeout: vi.fn((id: number) => {
        scheduledTimers.delete(id);
      }),
      addEventListener: vi.fn((type: string, cb: (e: KeyboardEvent) => void) => {
        let set = listeners.get(type);
        if (!set) {
          set = new Set();
          listeners.set(type, set);
        }
        set.add(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: (e: KeyboardEvent) => void) => {
        listeners.get(type)?.delete(cb);
      }),
    });

    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: playSoundMock,
        registerKeypadHandler: registerKeypadHandlerMock,
        setActiveSpeechText: setActiveSpeechTextMock,
      }),
    }));

    vi.doMock('../components/worksheet/PrintWorksheetButton.tsx', () => ({
      useWorksheetPrint: () => ({
        triggerPrint: triggerPrintMock,
        triggerDownloadPdf: triggerDownloadPdfMock,
        pdfLoading: false,
        pdfNotice: null,
        printOverlay: fakeOverlay,
      }),
    }));

    vi.doMock('../utils/speech.ts', () => ({
      stopSpeaking: stopSpeakingMock,
    }));

    const stateSlots: unknown[] = [];
    const refSlots: Array<{ current: unknown }> = [];
    const effectRecords: Array<{
      deps: unknown[] | undefined;
      fn: () => void | (() => void);
      cleanup?: (() => void) | void;
      dirty: boolean;
    }> = [];
    const unmountCleanups: Array<(() => void) | void> = [];
    let stateIdx = 0;
    let refIdx = 0;
    let effectIdx = 0;
    let updatingStateViaUpdater = false;
    let stateMutated = false;

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] =
              typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setter = (next: unknown) => {
            const prev = stateSlots[idx];
            let resolved: unknown;
            if (typeof next === 'function') {
              updatingStateViaUpdater = true;
              try {
                resolved = (next as (p: unknown) => unknown)(prev);
              } finally {
                updatingStateViaUpdater = false;
              }
            } else {
              resolved = next;
            }
            if (!Object.is(prev, resolved)) {
              stateSlots[idx] = resolved;
              stateMutated = true;
            }
          };
          return [stateSlots[idx], setter];
        },
        useRef: (initial: unknown) => {
          const idx = refIdx++;
          if (!(idx in refSlots)) {
            refSlots[idx] = { current: initial };
          }
          return refSlots[idx];
        },
        useCallback: <T extends (...args: never[]) => unknown>(fn: T) => fn,
        useEffect: (fn: () => void | (() => void), deps?: unknown[]) => {
          const idx = effectIdx++;
          const prev = effectRecords[idx];
          if (!prev) {
            effectRecords[idx] = { deps, fn, dirty: true };
          } else {
            const changed = depsChanged(prev.deps, deps);
            prev.deps = deps;
            prev.fn = fn;
            prev.dirty = changed;
          }
        },
      };
    });

    // Guard: fail immediately if playSound is ever called inside a setState updater
    playSoundMock.mockImplementation(() => {
      if (updatingStateViaUpdater) {
        throw new Error('playSound must not be called inside a setState updater');
      }
    });

    const { useStudioShell } = await import('./useStudioShell.ts');

    let latestResult: UseStudioShellReturn<TTab> | null = null;
    let currentOpts = initialOptions;

    function Probe() {
      latestResult = useStudioShell(currentOpts);
      return null;
    }

    const flushEffects = () => {
      for (let i = 0; i < effectRecords.length; i++) {
        const rec = effectRecords[i];
        if (rec.dirty) {
          rec.dirty = false;
          if (typeof rec.cleanup === 'function') {
            rec.cleanup();
          }
          const nextCleanup = rec.fn();
          rec.cleanup = nextCleanup;
          unmountCleanups[i] = nextCleanup;
        }
      }
    };

    const render = (nextOpts?: UseStudioShellOptions<TTab>) => {
      if (nextOpts) {
        currentOpts = nextOpts;
      }
      for (let pass = 0; pass < 5; pass++) {
        stateIdx = 0;
        refIdx = 0;
        effectIdx = 0;
        stateMutated = false;
        renderToStaticMarkup(createElement(Probe));
        flushEffects();
        if (!stateMutated) break;
      }
      return latestResult!;
    };

    const unmount = () => {
      for (const cleanup of unmountCleanups) {
        if (typeof cleanup === 'function') {
          cleanup();
        }
      }
    };

    render();

    return {
      render,
      unmount,
      get result() {
        return latestResult!;
      },
      playSoundMock,
      registerKeypadHandlerMock,
      setActiveSpeechTextMock,
      stopSpeakingMock,
      triggerPrintMock,
      triggerDownloadPdfMock,
      fakeOverlay,
      scheduledTimers,
      listeners,
    };
  }

  it('sets earlyReaderMode by grade (<=2 true, >=3 false) and honors earlyReaderOverride', async () => {
    const kHarness = await mountHookHarness({
      grade: 0 as unknown as GradeId,
      params: {},
      updateParams: vi.fn(),
      buildWorksheet: makeWorksheetSpec,
    });
    expect(kHarness.result.earlyReaderMode).toBe(true);
    kHarness.unmount();

    vi.resetModules();
    const g2Harness = await mountHookHarness({
      grade: 2 as unknown as GradeId,
      params: {},
      updateParams: vi.fn(),
      buildWorksheet: makeWorksheetSpec,
    });
    expect(g2Harness.result.earlyReaderMode).toBe(true);
    g2Harness.unmount();

    vi.resetModules();
    const g3Harness = await mountHookHarness({
      grade: 3,
      params: {},
      updateParams: vi.fn(),
      buildWorksheet: makeWorksheetSpec,
    });
    expect(g3Harness.result.earlyReaderMode).toBe(false);
    g3Harness.unmount();

    vi.resetModules();
    const overrideHarness = await mountHookHarness({
      grade: 5,
      params: {},
      updateParams: vi.fn(),
      buildWorksheet: makeWorksheetSpec,
      earlyReaderOverride: true,
    });
    expect(overrideHarness.result.earlyReaderMode).toBe(true);
    overrideHarness.unmount();
  });

  it('falls back invalid params.mode to defaultMode, syncs external params without calling updateParams or playSound, and stops autoPlay when leaving demo', async () => {
    const updateParams = vi.fn();
    type MyTab = 'build' | 'compare';
    const parseTab = (raw?: string): MyTab => (raw === 'compare' ? 'compare' : 'build');

    const harness = await mountHookHarness<MyTab>({
      grade: 1 as unknown as GradeId,
      params: { mode: 'bogus-mode', tab: 'unknown' },
      updateParams,
      buildWorksheet: makeWorksheetSpec,
      defaultMode: 'guided',
      defaultTab: 'build',
      parseTab,
      demoStepCount: 4,
    });

    expect(harness.result.mode).toBe('guided');
    expect(harness.result.tab).toBe('build');
    expect(updateParams).not.toHaveBeenCalled();
    expect(harness.playSoundMock).not.toHaveBeenCalled();

    // Switch to demo and enable autoPlay
    harness.result.setMode('demo');
    harness.render();
    expect(updateParams).toHaveBeenLastCalledWith({ mode: 'demo' });
    harness.result.setAutoPlay(true);
    harness.render();
    expect(harness.result.autoPlay).toBe(true);

    // External route sync to explore & compare must not call updateParams or playSound, and must stop autoPlay
    updateParams.mockClear();
    harness.playSoundMock.mockClear();
    harness.render({
      grade: 1 as unknown as GradeId,
      params: { mode: 'explore', tab: 'compare' },
      updateParams,
      buildWorksheet: makeWorksheetSpec,
      defaultMode: 'guided',
      defaultTab: 'build',
      parseTab,
      demoStepCount: 4,
    });

    expect(harness.result.mode).toBe('explore');
    expect(harness.result.tab).toBe('compare');
    expect(harness.result.autoPlay).toBe(false);
    expect(updateParams).not.toHaveBeenCalled();
    expect(harness.playSoundMock).not.toHaveBeenCalled();

    // setTab updates tab and calls updateParams
    harness.result.setTab('build');
    harness.render();
    expect(harness.result.tab).toBe('build');
    expect(updateParams).toHaveBeenLastCalledWith({ tab: 'build' });

    // Leaving demo via setMode stops autoPlay
    harness.result.setMode('demo');
    harness.render();
    harness.result.setAutoPlay(true);
    harness.render();
    harness.result.setMode('sprint');
    harness.render();
    expect(harness.result.autoPlay).toBe(false);
    harness.unmount();
  });

  it('merges extraParams in setMode(nextMode, extraParams) and setTab(nextTab, extraParams) with mode/tab taking precedence', async () => {
    const updateParams = vi.fn();
    type MyTab = 'build' | 'compare';
    const parseTab = (raw?: string): MyTab => (raw === 'compare' ? 'compare' : 'build');

    const harness = await mountHookHarness<MyTab>({
      grade: 5,
      params: { mode: 'explore', tab: 'build' },
      updateParams,
      buildWorksheet: makeWorksheetSpec,
      defaultMode: 'explore',
      defaultTab: 'build',
      parseTab,
      demoStepCount: 3,
    });

    harness.result.setMode('demo', { a: '12', b: '4', mode: 'explore' });
    harness.render();
    expect(harness.result.mode).toBe('demo');
    expect(updateParams).toHaveBeenCalledTimes(1);
    expect(updateParams).toHaveBeenLastCalledWith({ a: '12', b: '4', mode: 'demo' });

    harness.result.setAutoPlay(true);
    harness.render();
    expect(harness.result.autoPlay).toBe(true);

    updateParams.mockClear();
    harness.result.setMode('guided', { clearMe: undefined });
    harness.render();
    expect(harness.result.mode).toBe('guided');
    expect(harness.result.autoPlay).toBe(false);
    expect(updateParams).toHaveBeenCalledTimes(1);
    expect(updateParams).toHaveBeenLastCalledWith({ clearMe: undefined, mode: 'guided' });

    updateParams.mockClear();
    harness.result.setTab('compare', { n: '5.5', op: undefined, tab: 'build' });
    harness.render();
    expect(harness.result.tab).toBe('compare');
    expect(updateParams).toHaveBeenCalledTimes(1);
    expect(updateParams).toHaveBeenLastCalledWith({ n: '5.5', op: undefined, tab: 'compare' });

    harness.unmount();
  });

  it('advances Auto-Play via setTimeout at DEMO_SPEED_MS, calls playSound outside state updaters, and auto-stops at demoStepCount - 1', async () => {
    const onDemoStepChange = vi.fn();
    const harness = await mountHookHarness({
      grade: 2 as unknown as GradeId,
      params: { mode: 'demo' },
      updateParams: vi.fn(),
      buildWorksheet: makeWorksheetSpec,
      demoStepCount: 3,
      onDemoStepChange,
    });

    harness.result.setSpeed('fast');
    harness.result.setAutoPlay(true);
    harness.render();

    expect(harness.scheduledTimers.size).toBe(1);
    const firstTimer = Array.from(harness.scheduledTimers.values())[0];
    expect(firstTimer.ms).toBe(DEMO_SPEED_MS.fast);

    // Fire step 0 -> 1
    firstTimer.fn();
    harness.render();
    expect(harness.result.demoStep).toBe(1);
    expect(onDemoStepChange).toHaveBeenLastCalledWith(1);
    expect(harness.playSoundMock).toHaveBeenLastCalledWith('step');
    expect(harness.result.autoPlay).toBe(true);

    // Fire step 1 -> 2 (final step)
    const secondTimer = Array.from(harness.scheduledTimers.values()).pop()!;
    secondTimer.fn();
    harness.render();
    expect(harness.result.demoStep).toBe(2);
    expect(onDemoStepChange).toHaveBeenLastCalledWith(2);
    expect(harness.playSoundMock).toHaveBeenLastCalledWith('complete');
    // At final step, autoPlay stops automatically
    harness.render();
    expect(harness.result.autoPlay).toBe(false);

    // resetDemo resets step to 0 and stops autoPlay
    harness.result.setAutoPlay(true);
    harness.render();
    harness.result.resetDemo();
    harness.render();
    expect(harness.result.demoStep).toBe(0);
    expect(harness.result.autoPlay).toBe(false);
    expect(onDemoStepChange).toHaveBeenLastCalledWith(0);

    harness.unmount();
  });

  it('handles ArrowLeft / ArrowRight shortcuts only in demo mode and ignores editable targets', async () => {
    const onDemoStepChange = vi.fn();
    const harness = await mountHookHarness({
      grade: 1 as unknown as GradeId,
      params: { mode: 'demo' },
      updateParams: vi.fn(),
      buildWorksheet: makeWorksheetSpec,
      demoStepCount: 3,
      onDemoStepChange,
    });

    const keydownListeners = harness.listeners.get('keydown');
    expect(keydownListeners?.size).toBe(1);

    const dispatchKey = (key: string, tagName = 'BODY') => {
      const preventDefault = vi.fn();
      for (const cb of Array.from(harness.listeners.get('keydown') ?? [])) {
        cb({
          key,
          target: { tagName } as unknown as EventTarget,
          preventDefault,
        } as unknown as KeyboardEvent);
      }
      return preventDefault;
    };

    // Editable target is ignored
    const inputPrevent = dispatchKey('ArrowRight', 'INPUT');
    expect(inputPrevent).not.toHaveBeenCalled();
    expect(harness.result.demoStep).toBe(0);

    // Non-editable ArrowRight advances
    const nextPrevent = dispatchKey('ArrowRight', 'BUTTON');
    expect(nextPrevent).toHaveBeenCalledTimes(1);
    harness.render();
    expect(harness.result.demoStep).toBe(1);

    // Non-editable ArrowLeft moves back
    const prevPrevent = dispatchKey('ArrowLeft', 'BUTTON');
    expect(prevPrevent).toHaveBeenCalledTimes(1);
    harness.render();
    expect(harness.result.demoStep).toBe(0);

    // Leaving demo mode removes keydown listeners
    harness.result.setMode('explore');
    harness.render();
    expect(harness.listeners.get('keydown')?.size ?? 0).toBe(0);

    harness.unmount();
  });

  it('wires speechText, speechLang, keypadHandler, printOverlay, and unmount cleanups', async () => {
    const keypadFn: KeypadHandler = vi.fn();
    const updateParams = vi.fn();

    const harness = await mountHookHarness({
      grade: 0 as unknown as GradeId,
      params: {},
      updateParams,
      buildWorksheet: makeWorksheetSpec,
      speechText: 'Count 5 counters',
      speechLang: 'en',
      keypadHandler: keypadFn,
    });

    expect(harness.setActiveSpeechTextMock).toHaveBeenCalledWith('Count 5 counters', 'en');
    expect(harness.registerKeypadHandlerMock).toHaveBeenCalledWith(keypadFn);
    expect(harness.result.printOverlay).toBe(harness.fakeOverlay);

    harness.result.triggerPrint();
    expect(harness.triggerPrintMock).toHaveBeenCalledTimes(1);
    await harness.result.triggerDownloadPdf();
    expect(harness.triggerDownloadPdfMock).toHaveBeenCalledTimes(1);

    // Unmount cleans up speech and keypad
    harness.setActiveSpeechTextMock.mockClear();
    harness.registerKeypadHandlerMock.mockClear();
    harness.unmount();
    expect(harness.setActiveSpeechTextMock).toHaveBeenCalledWith(null);
    expect(harness.stopSpeakingMock).toHaveBeenCalledTimes(1);
    expect(harness.registerKeypadHandlerMock).toHaveBeenCalledWith(null);
  });
});
