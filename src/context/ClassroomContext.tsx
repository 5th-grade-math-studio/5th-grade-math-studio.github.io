import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { playSynthesizedSound, type SoundKind } from '../utils/sound.ts';
import { speakText, stopSpeaking, type SpeechLanguage } from '../utils/speech.ts';
import {
  SCRATCH_ERASER_WIDTH,
  createInitialScratchPadState,
  getScratchPenWidth,
  normalizeScratchInkForPolicy,
  resolveEffectiveScratchPadPolicy,
  scratchPadReducer,
  type ScratchDockMode,
  type ScratchInkId,
  type ScratchOffset,
  type ScratchPadPolicy,
  type ScratchPadState,
  type ScratchPoint,
  type ScratchSize,
  type ScratchTool,
} from '../utils/scratchPad.ts';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'BACKSPACE' | 'CLEAR' | 'ENTER';

export type KeypadHandler = (key: KeypadKey) => void;

const ALLOWED_KEYPAD_INPUT_TYPES = new Set(['text', 'number', 'search', 'tel', '']);

interface EditableInputLike {
  tagName?: string;
  type?: string;
  value: string;
  readOnly?: boolean;
  disabled?: boolean;
  dispatchEvent?: (event: Event) => boolean;
}

function isEditableInputElement(active: Element | null): active is Element & EditableInputLike {
  if (!active || typeof active !== 'object') return false;
  if (typeof HTMLInputElement !== 'undefined') {
    return active instanceof HTMLInputElement;
  }
  const candidate = active as Partial<EditableInputLike>;
  return typeof candidate.tagName === 'string' && candidate.tagName.toUpperCase() === 'INPUT';
}

export function applyKeypadFallback(active: Element | null, key: KeypadKey): boolean {
  if (!isEditableInputElement(active) || active.readOnly || active.disabled) {
    return false;
  }

  const inputType = (active.type ?? '').toLowerCase();
  if (!ALLOWED_KEYPAD_INPUT_TYPES.has(inputType)) {
    return false;
  }

  if (key === 'ENTER') {
    if (typeof KeyboardEvent !== 'undefined' && typeof active.dispatchEvent === 'function') {
      active.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    return true;
  }

  if (key === '.' && inputType === 'number') {
    return false;
  }

  const current = active.value ?? '';
  let next = current;
  if (key === 'BACKSPACE') {
    next = current.slice(0, -1);
  } else if (key === 'CLEAR') {
    next = '';
  } else if (key === '.') {
    next = current.includes('.') ? current : current + '.';
  } else {
    next = current + key;
  }

  const setter =
    typeof HTMLInputElement !== 'undefined'
      ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      : undefined;

  if (setter && typeof HTMLInputElement !== 'undefined' && active instanceof HTMLInputElement) {
    setter.call(active, next);
  } else {
    active.value = next;
  }

  if (typeof Event !== 'undefined' && typeof active.dispatchEvent === 'function') {
    active.dispatchEvent(new Event('input', { bubbles: true }));
  }
  return true;
}

interface ClassroomContextValue {
  classDisplay: boolean;
  toggleClassDisplay: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  playSound: (kind: SoundKind) => void;
  readAloudEnabled: boolean;
  toggleReadAloud: () => void;
  setActiveSpeechText: (text: string | null, lang?: SpeechLanguage) => void;
  speakNow: (text: string, lang?: SpeechLanguage) => void;
  scribblesEnabled: boolean;
  toggleScribbles: () => void;
  keypadOpen: boolean;
  toggleKeypad: () => void;
  closeKeypad: () => void;
  registerKeypadHandler: (handler: KeypadHandler | null) => void;
  dispatchKeypadKey: (key: KeypadKey) => void;
  scratchPadOpen: boolean;
  scratchPadPolicy: ScratchPadPolicy;
  scratchPadFocusMode: boolean;
  effectiveScratchPadPolicy: ScratchPadPolicy;
  setScratchPadPolicy: (policy: ScratchPadPolicy) => void;
  toggleScratchPadFocus: () => void;
  toggleScratchPad: () => void;
  closeScratchPad: () => void;
  scratchPadState: ScratchPadState;
  commitScratchStroke: (tool: ScratchTool, inkId: ScratchInkId, points: ScratchPoint[]) => void;
  undoScratchStroke: () => void;
  redoScratchStroke: () => void;
  clearScratchPad: () => void;
  setScratchTool: (tool: ScratchTool) => void;
  setScratchInk: (inkId: ScratchInkId) => void;
  setScratchDockMode: (mode: ScratchDockMode) => void;
  setScratchFloatOffset: (offset: ScratchOffset | null) => void;
  setScratchFloatSize: (size: ScratchSize | null) => void;
}

const ClassroomContext = createContext<ClassroomContextValue | null>(null);

export function ClassroomProvider({ children }: { children: ReactNode }) {
  // Strictly in-memory classroom UI preferences (zero persistent storage)
  const [classDisplay, setClassDisplay] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [readAloudEnabled, setReadAloudEnabled] = useState(false);
  const [scribblesEnabled, setScribblesEnabled] = useState(true);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [scratchPadOpen, setScratchPadOpen] = useState(false);
  const [scratchPadPolicy, setScratchPadPolicyState] = useState<ScratchPadPolicy>('standard');
  const [scratchPadFocusMode, setScratchPadFocusMode] = useState(false);
  const [scratchPadState, dispatchScratchPad] = useReducer(
    scratchPadReducer,
    undefined,
    createInitialScratchPadState
  );
  const keypadHandlerRef = useRef<KeypadHandler | null>(null);
  const readAloudEnabledRef = useRef(false);
  const activeSpeechTextRef = useRef<string | null>(null);
  const activeSpeechLangRef = useRef<SpeechLanguage>('en');
  const scratchPadPolicyRef = useRef<ScratchPadPolicy>('standard');
  const scratchPadFocusModeRef = useRef(false);
  const scratchPadOpenRef = useRef(false);
  const effectiveScratchPadPolicy = resolveEffectiveScratchPadPolicy(
    scratchPadPolicy,
    scratchPadFocusMode
  );

  useEffect(() => {
    readAloudEnabledRef.current = readAloudEnabled;
  }, [readAloudEnabled]);

  useEffect(() => {
    scratchPadPolicyRef.current = scratchPadPolicy;
  }, [scratchPadPolicy]);

  useEffect(() => {
    scratchPadFocusModeRef.current = scratchPadFocusMode;
  }, [scratchPadFocusMode]);

  useEffect(() => {
    scratchPadOpenRef.current = scratchPadOpen;
  }, [scratchPadOpen]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (classDisplay) {
      root.classList.add('class-display');
    } else {
      root.classList.remove('class-display');
    }
  }, [classDisplay]);

  const playSound = useCallback(
    (kind: SoundKind) => {
      playSynthesizedSound(kind, soundEnabled);
    },
    [soundEnabled]
  );

  const toggleClassDisplay = useCallback(() => {
    setClassDisplay((prev) => !prev);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playSynthesizedSound('click', true);
      }
      return next;
    });
  }, []);

  const toggleReadAloud = useCallback(() => {
    setReadAloudEnabled((prev) => {
      const next = !prev;
      readAloudEnabledRef.current = next;
      if (!next) {
        stopSpeaking();
      } else if (activeSpeechTextRef.current) {
        speakText(activeSpeechTextRef.current, activeSpeechLangRef.current);
      }
      return next;
    });
  }, []);

  const setActiveSpeechText = useCallback((text: string | null, lang: SpeechLanguage = 'en') => {
    const normalized = text && text.trim() ? text.trim() : null;
    const changed =
      activeSpeechTextRef.current !== normalized || activeSpeechLangRef.current !== lang;
    activeSpeechTextRef.current = normalized;
    activeSpeechLangRef.current = lang;
    if (readAloudEnabledRef.current && changed && normalized) {
      speakText(normalized, lang);
    }
  }, []);

  const speakNow = useCallback((text: string, lang: SpeechLanguage = 'en') => {
    if (text && text.trim()) {
      speakText(text, lang);
    }
  }, []);

  const toggleScribbles = useCallback(() => {
    setScribblesEnabled((prev) => !prev);
  }, []);

  const toggleKeypad = useCallback(() => {
    setKeypadOpen((prev) => !prev);
  }, []);

  const closeKeypad = useCallback(() => {
    setKeypadOpen(false);
  }, []);

  const setScratchPadPolicy = useCallback((policy: ScratchPadPolicy) => {
    scratchPadPolicyRef.current = policy;
    setScratchPadPolicyState(policy);
    if (policy === 'off') {
      scratchPadOpenRef.current = false;
      setScratchPadOpen(false);
      dispatchScratchPad({ type: 'applyPolicy', policy: 'off' });
    } else if (policy === 'focus') {
      dispatchScratchPad({ type: 'applyPolicy', policy: 'focus' });
    }
  }, []);

  const toggleScratchPadFocus = useCallback(() => {
    if (scratchPadPolicyRef.current !== 'standard') return;
    const next = !scratchPadFocusModeRef.current;
    scratchPadFocusModeRef.current = next;
    setScratchPadFocusMode(next);
    if (next) {
      dispatchScratchPad({ type: 'applyPolicy', policy: 'focus' });
    }
  }, []);

  const closeScratchPad = useCallback(() => {
    scratchPadOpenRef.current = false;
    setScratchPadOpen(false);
    const activePolicy = resolveEffectiveScratchPadPolicy(
      scratchPadPolicyRef.current,
      scratchPadFocusModeRef.current
    );
    if (activePolicy === 'focus') {
      dispatchScratchPad({ type: 'clear' });
    }
  }, []);

  const toggleScratchPad = useCallback(() => {
    if (scratchPadPolicyRef.current === 'off') return;
    if (scratchPadOpenRef.current) {
      closeScratchPad();
    } else {
      scratchPadOpenRef.current = true;
      setScratchPadOpen(true);
    }
  }, [closeScratchPad]);

  const commitScratchStroke = useCallback(
    (tool: ScratchTool, inkId: ScratchInkId, points: ScratchPoint[]) => {
      const policy = resolveEffectiveScratchPadPolicy(
        scratchPadPolicyRef.current,
        scratchPadFocusModeRef.current
      );
      if (policy === 'off') return;
      const safeInk = normalizeScratchInkForPolicy(inkId, policy);
      const width = tool === 'eraser' ? SCRATCH_ERASER_WIDTH : getScratchPenWidth(policy);
      dispatchScratchPad({ type: 'commitStroke', tool, inkId: safeInk, points, width });
    },
    []
  );

  const undoScratchStroke = useCallback(() => {
    dispatchScratchPad({ type: 'undo' });
  }, []);

  const redoScratchStroke = useCallback(() => {
    dispatchScratchPad({ type: 'redo' });
  }, []);

  const clearScratchPad = useCallback(() => {
    dispatchScratchPad({ type: 'clear' });
  }, []);

  const setScratchTool = useCallback((tool: ScratchTool) => {
    dispatchScratchPad({ type: 'setTool', tool });
  }, []);

  const setScratchInk = useCallback((inkId: ScratchInkId) => {
    const activePolicy = resolveEffectiveScratchPadPolicy(
      scratchPadPolicyRef.current,
      scratchPadFocusModeRef.current
    );
    const safeInk = normalizeScratchInkForPolicy(inkId, activePolicy);
    dispatchScratchPad({ type: 'setInk', inkId: safeInk });
  }, []);

  const setScratchDockMode = useCallback((dockMode: ScratchDockMode) => {
    const activePolicy = resolveEffectiveScratchPadPolicy(
      scratchPadPolicyRef.current,
      scratchPadFocusModeRef.current
    );
    if (activePolicy === 'focus' && dockMode === 'float') {
      dispatchScratchPad({ type: 'setDockMode', dockMode: 'right' });
      return;
    }
    dispatchScratchPad({ type: 'setDockMode', dockMode });
  }, []);

  const setScratchFloatOffset = useCallback((floatOffset: ScratchOffset | null) => {
    dispatchScratchPad({ type: 'setFloatOffset', floatOffset });
  }, []);

  const setScratchFloatSize = useCallback((floatSize: ScratchSize | null) => {
    dispatchScratchPad({ type: 'setFloatSize', floatSize });
  }, []);

  const registerKeypadHandler = useCallback((handler: KeypadHandler | null) => {
    keypadHandlerRef.current = handler;
  }, []);

  const dispatchKeypadKey = useCallback(
    (key: KeypadKey) => {
      playSynthesizedSound('click', soundEnabled);
      if (keypadHandlerRef.current) {
        keypadHandlerRef.current(key);
        return;
      }

      // Fallback: act directly on the currently focused text/number input
      applyKeypadFallback(typeof document !== 'undefined' ? document.activeElement : null, key);
    },
    [soundEnabled]
  );

  return (
    <ClassroomContext.Provider
      value={{
        classDisplay,
        toggleClassDisplay,
        soundEnabled,
        toggleSound,
        playSound,
        readAloudEnabled,
        toggleReadAloud,
        setActiveSpeechText,
        speakNow,
        scribblesEnabled,
        toggleScribbles,
        keypadOpen,
        toggleKeypad,
        closeKeypad,
        registerKeypadHandler,
        dispatchKeypadKey,
        scratchPadOpen,
        scratchPadPolicy,
        scratchPadFocusMode,
        effectiveScratchPadPolicy,
        setScratchPadPolicy,
        toggleScratchPadFocus,
        toggleScratchPad,
        closeScratchPad,
        scratchPadState,
        commitScratchStroke,
        undoScratchStroke,
        redoScratchStroke,
        clearScratchPad,
        setScratchTool,
        setScratchInk,
        setScratchDockMode,
        setScratchFloatOffset,
        setScratchFloatSize,
      }}
    >
      {children}
    </ClassroomContext.Provider>
  );
}

export function useClassroom() {
  const ctx = useContext(ClassroomContext);
  if (!ctx) {
    throw new Error('useClassroom must be used within ClassroomProvider');
  }
  return ctx;
}
