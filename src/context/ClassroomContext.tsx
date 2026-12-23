import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { playSynthesizedSound, type SoundKind } from '../utils/sound.ts';
import { speakText, stopSpeaking } from '../utils/speech.ts';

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
  setActiveSpeechText: (text: string | null) => void;
  speakNow: (text: string) => void;
  scribblesEnabled: boolean;
  toggleScribbles: () => void;
  keypadOpen: boolean;
  toggleKeypad: () => void;
  closeKeypad: () => void;
  registerKeypadHandler: (handler: KeypadHandler | null) => void;
  dispatchKeypadKey: (key: KeypadKey) => void;
}

const ClassroomContext = createContext<ClassroomContextValue | null>(null);

export function ClassroomProvider({ children }: { children: ReactNode }) {
  // Strictly in-memory classroom UI preferences (zero persistent storage)
  const [classDisplay, setClassDisplay] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [readAloudEnabled, setReadAloudEnabled] = useState(false);
  const [scribblesEnabled, setScribblesEnabled] = useState(true);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const keypadHandlerRef = useRef<KeypadHandler | null>(null);
  const readAloudEnabledRef = useRef(false);
  const activeSpeechTextRef = useRef<string | null>(null);

  useEffect(() => {
    readAloudEnabledRef.current = readAloudEnabled;
  }, [readAloudEnabled]);

  useEffect(() => {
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
        speakText(activeSpeechTextRef.current);
      }
      return next;
    });
  }, []);

  const setActiveSpeechText = useCallback((text: string | null) => {
    const normalized = text && text.trim() ? text.trim() : null;
    const changed = activeSpeechTextRef.current !== normalized;
    activeSpeechTextRef.current = normalized;
    if (readAloudEnabledRef.current && changed && normalized) {
      speakText(normalized);
    }
  }, []);

  const speakNow = useCallback((text: string) => {
    if (text && text.trim()) {
      speakText(text);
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
