import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { playSynthesizedSound, type SoundKind } from '../utils/sound.ts';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'BACKSPACE' | 'CLEAR' | 'ENTER';

export type KeypadHandler = (key: KeypadKey) => void;

interface ClassroomContextValue {
  classDisplay: boolean;
  toggleClassDisplay: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  playSound: (kind: SoundKind) => void;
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
  const [keypadOpen, setKeypadOpen] = useState(false);
  const keypadHandlerRef = useRef<KeypadHandler | null>(null);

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
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && !active.readOnly && !active.disabled) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        const current = active.value;
        if (key === 'ENTER') {
          active.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          return;
        }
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
        if (setter) {
          setter.call(active, next);
          active.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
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
