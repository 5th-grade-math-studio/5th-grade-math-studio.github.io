import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyKeypadFallback } from './ClassroomContext.tsx';

function makeMockInput(type: string, value = '', opts: { readOnly?: boolean; disabled?: boolean } = {}) {
  const dispatchEvent = vi.fn(() => true);
  return {
    tagName: 'INPUT',
    type,
    value,
    readOnly: opts.readOnly ?? false,
    disabled: opts.disabled ?? false,
    dispatchEvent,
  } as unknown as Element & { value: string; dispatchEvent: ReturnType<typeof vi.fn> };
}

describe('applyKeypadFallback', () => {
  it('appends digits, decimal point, backspace, and clear on text-like inputs', () => {
    const input = makeMockInput('text', '4');
    expect(applyKeypadFallback(input, '.')).toBe(true);
    expect(input.value).toBe('4.');
    expect(applyKeypadFallback(input, '5')).toBe(true);
    expect(input.value).toBe('4.5');
    // Second decimal point is ignored cleanly
    expect(applyKeypadFallback(input, '.')).toBe(true);
    expect(input.value).toBe('4.5');
    expect(applyKeypadFallback(input, 'BACKSPACE')).toBe(true);
    expect(input.value).toBe('4.');
    expect(applyKeypadFallback(input, 'CLEAR')).toBe(true);
    expect(input.value).toBe('');
    expect(input.dispatchEvent).toHaveBeenCalled();
  });

  it('ignores "." on type="number" inputs so existing digits are not cleared by invalid "4." state', () => {
    const numInput = makeMockInput('number', '4');
    expect(applyKeypadFallback(numInput, '.')).toBe(false);
    expect(numInput.value).toBe('4');
    expect(applyKeypadFallback(numInput, '2')).toBe(true);
    expect(numInput.value).toBe('42');
  });

  it('never mutates range, checkbox, radio, readOnly, disabled, or non-input elements', () => {
    for (const type of ['range', 'checkbox', 'radio', 'button', 'submit']) {
      const el = makeMockInput(type, '5');
      expect(applyKeypadFallback(el, '9')).toBe(false);
      expect(el.value).toBe('5');
    }

    const readOnlyEl = makeMockInput('text', '12', { readOnly: true });
    expect(applyKeypadFallback(readOnlyEl, '3')).toBe(false);
    expect(readOnlyEl.value).toBe('12');

    const disabledEl = makeMockInput('text', '12', { disabled: true });
    expect(applyKeypadFallback(disabledEl, '3')).toBe(false);
    expect(disabledEl.value).toBe('12');

    const buttonEl = { tagName: 'BUTTON', value: 'go' } as unknown as Element;
    expect(applyKeypadFallback(buttonEl, '3')).toBe(false);
    expect(applyKeypadFallback(null, '3')).toBe(false);
  });
});

describe('ClassroomProvider bilingual speech language support', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../utils/speech.ts');
    vi.resetModules();
  });

  it('tracks activeSpeechLangRef across setActiveSpeechText, toggleReadAloud, and speakNow', async () => {
    vi.resetModules();
    const speakTextMock = vi.fn();
    const stopSpeakingMock = vi.fn();

    vi.doMock('../utils/speech.ts', () => ({
      speakText: speakTextMock,
      stopSpeaking: stopSpeakingMock,
    }));

    const stateSlots: unknown[] = [];
    const refSlots: Array<{ current: unknown }> = [];
    let stateIdx = 0;
    let refIdx = 0;

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setter = (next: unknown) => {
            stateSlots[idx] =
              typeof next === 'function' ? (next as (prev: unknown) => unknown)(stateSlots[idx]) : next;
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
        useReducer: (_reducer: unknown, initialArg: unknown, init?: (a: unknown) => unknown) => [
          init ? init(initialArg) : initialArg,
          vi.fn(),
        ],
        useCallback: <T extends (...args: never[]) => unknown>(fn: T) => fn,
        useEffect: () => {},
        useLayoutEffect: () => {},
      };
    });

    const { ClassroomProvider, useClassroom } = await import('./ClassroomContext.tsx');

    let capturedCtx: ReturnType<typeof useClassroom> | null = null;
    function ProbeChild() {
      capturedCtx = useClassroom();
      return null;
    }

    renderToStaticMarkup(createElement(ClassroomProvider, null, createElement(ProbeChild)));
    expect(capturedCtx).not.toBeNull();

    // 1. speakNow forwards explicit language or defaults to 'en'
    capturedCtx!.speakNow('1/2 + 1/3');
    expect(speakTextMock).toHaveBeenLastCalledWith('1/2 + 1/3', 'en');

    capturedCtx!.speakNow('1/2 + 1/3', 'es');
    expect(speakTextMock).toHaveBeenLastCalledWith('1/2 + 1/3', 'es');

    // 2. setActiveSpeechText stores language when Read Aloud is off, and toggleReadAloud replays in that language
    speakTextMock.mockClear();
    capturedCtx!.setActiveSpeechText('Problema 1: Divide 768 ÷ 24', 'es');
    expect(speakTextMock).not.toHaveBeenCalled();

    capturedCtx!.toggleReadAloud();
    expect(speakTextMock).toHaveBeenCalledTimes(1);
    expect(speakTextMock).toHaveBeenLastCalledWith('Problema 1: Divide 768 ÷ 24', 'es');

    // 3. Updating active text while Read Aloud is on speaks immediately in the new language
    capturedCtx!.setActiveSpeechText('Problem 1: Divide 768 ÷ 24', 'en');
    expect(speakTextMock).toHaveBeenCalledTimes(2);
    expect(speakTextMock).toHaveBeenLastCalledWith('Problem 1: Divide 768 ÷ 24', 'en');

    // 4. Changing only lang for identical text triggers re-speak in the updated language
    capturedCtx!.setActiveSpeechText('768 ÷ 24', 'en');
    capturedCtx!.setActiveSpeechText('768 ÷ 24', 'es');
    expect(speakTextMock).toHaveBeenLastCalledWith('768 ÷ 24', 'es');

    // 5. Toggling Read Aloud off stops speaking
    capturedCtx!.toggleReadAloud();
    expect(stopSpeakingMock).toHaveBeenCalledTimes(1);
  });

  it('toggles Focus Mode in regular studios, clears on close while focused, and ignores toggle when route policy is locked', async () => {
    vi.resetModules();
    const dispatched: Array<{ type: string; [k: string]: unknown }> = [];
    const stateSlots: unknown[] = [];
    const refSlots: Array<{ current: unknown }> = [];
    let stateIdx = 0;
    let refIdx = 0;

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setter = (next: unknown) => {
            stateSlots[idx] =
              typeof next === 'function' ? (next as (prev: unknown) => unknown)(stateSlots[idx]) : next;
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
        useReducer: (_reducer: unknown, initialArg: unknown, init?: (a: unknown) => unknown) => [
          init ? init(initialArg) : initialArg,
          (action: { type: string; [k: string]: unknown }) => dispatched.push(action),
        ],
        useCallback: <T extends (...args: never[]) => unknown>(fn: T) => fn,
        useEffect: () => {},
        useLayoutEffect: () => {},
      };
    });

    const { ClassroomProvider, useClassroom } = await import('./ClassroomContext.tsx');
    let capturedCtx: ReturnType<typeof useClassroom> | null = null;
    function ProbeChild() {
      capturedCtx = useClassroom();
      return null;
    }

    const renderProbe = () => {
      stateIdx = 0;
      refIdx = 0;
      renderToStaticMarkup(createElement(ClassroomProvider, null, createElement(ProbeChild)));
    };

    renderProbe();
    expect(capturedCtx!.scratchPadPolicy).toBe('standard');
    expect(capturedCtx!.scratchPadFocusMode).toBe(false);
    expect(capturedCtx!.effectiveScratchPadPolicy).toBe('standard');

    // Toggle Focus Mode ON in standard studio -> dispatches applyPolicy: focus & enforces focus ink/dock
    capturedCtx!.toggleScratchPadFocus();
    renderProbe();
    expect(capturedCtx!.scratchPadFocusMode).toBe(true);
    expect(capturedCtx!.effectiveScratchPadPolicy).toBe('focus');
    expect(dispatched).toContainEqual({ type: 'applyPolicy', policy: 'focus' });

    dispatched.length = 0;
    capturedCtx!.setScratchInk('rose');
    expect(dispatched).toContainEqual({ type: 'setInk', inkId: 'slate' });

    dispatched.length = 0;
    capturedCtx!.setScratchDockMode('float');
    expect(dispatched).toContainEqual({ type: 'setDockMode', dockMode: 'right' });

    dispatched.length = 0;
    capturedCtx!.commitScratchStroke('pen', 'rose', [{ x: 4, y: 4 }]);
    expect(dispatched).toContainEqual({
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'slate',
      points: [{ x: 4, y: 4 }],
      width: 2.5,
    });

    // Closing while user Focus Mode is ON clears strokes
    dispatched.length = 0;
    capturedCtx!.closeScratchPad();
    expect(dispatched).toContainEqual({ type: 'clear' });

    // Toggling Focus Mode OFF returns to standard mode
    capturedCtx!.toggleScratchPadFocus();
    renderProbe();
    expect(capturedCtx!.scratchPadFocusMode).toBe(false);
    expect(capturedCtx!.effectiveScratchPadPolicy).toBe('standard');

    dispatched.length = 0;
    capturedCtx!.closeScratchPad();
    expect(dispatched).not.toContainEqual({ type: 'clear' });

    // Locked Exit Ticket 'focus' policy blocks toggleScratchPadFocus
    capturedCtx!.setScratchPadPolicy('focus');
    renderProbe();
    capturedCtx!.toggleScratchPadFocus();
    renderProbe();
    expect(capturedCtx!.scratchPadFocusMode).toBe(false);
    expect(capturedCtx!.effectiveScratchPadPolicy).toBe('focus');

    // Locked Exit Ticket 'off' policy blocks toggleScratchPadFocus and strokes
    capturedCtx!.setScratchPadPolicy('off');
    renderProbe();
    capturedCtx!.toggleScratchPadFocus();
    renderProbe();
    expect(capturedCtx!.scratchPadFocusMode).toBe(false);
    expect(capturedCtx!.effectiveScratchPadPolicy).toBe('off');
    dispatched.length = 0;
    capturedCtx!.commitScratchStroke('pen', 'slate', [{ x: 1, y: 1 }]);
    expect(dispatched).toEqual([]);
  });
});
