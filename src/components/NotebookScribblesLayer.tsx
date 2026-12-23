import { useEffect, useRef, useState } from 'react';
import { Pencil, PencilOff } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import type { GradeId } from '../data/curriculum.ts';
import {
  pickNextScribble,
  pickNextSlot,
  type ScribbleDef,
  type ScribbleSlotId,
} from './notebookScribblesData.ts';
import './notebookScribbles.css';

interface ActiveScribble {
  instanceId: number;
  scribble: ScribbleDef;
  slot: ScribbleSlotId;
}

interface NotebookScribblesLayerProps {
  grade?: GradeId;
}

const SCRIBBLE_LIFE_MS = 12500;
const QUIET_PAUSE_MS = 3000;
const INITIAL_LEFT_DELAY_MS = 1200;
const INITIAL_RIGHT_DELAY_MS = 7000;
const MIN_SCRIBBLE_WIDTH_PX = 640;

function readCanAnimateEnvironment(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (document.visibilityState === 'hidden') return false;
  if (window.innerWidth < MIN_SCRIBBLE_WIDTH_PX) return false;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  return true;
}

export function NotebookScribblesLayer({ grade }: NotebookScribblesLayerProps) {
  const { classDisplay, scribblesEnabled, toggleScribbles, playSound, keypadOpen } = useClassroom();
  const [leftActive, setLeftActive] = useState<ActiveScribble | null>(null);
  const [rightActive, setRightActive] = useState<ActiveScribble | null>(null);
  const [envReady, setEnvReady] = useState(false);

  const gradeRef = useRef<GradeId | undefined>(grade);
  const nextInstanceIdRef = useRef(1);
  const activeIdsRef = useRef<{ left: string | null; right: string | null }>({ left: null, right: null });
  const lastIdsRef = useRef<{ left: string | null; right: string | null }>({ left: null, right: null });
  const lastSlotsRef = useRef<{ left: ScribbleSlotId | null; right: ScribbleSlotId | null }>({
    left: null,
    right: null,
  });

  useEffect(() => {
    gradeRef.current = grade;
  }, [grade]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const updateEnv = () => {
      setEnvReady(readCanAnimateEnvironment());
    };

    updateEnv();

    window.addEventListener('resize', updateEnv);
    document.addEventListener('visibilitychange', updateEnv);

    const motionQuery =
      typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', updateEnv);
      } else if (typeof motionQuery.addListener === 'function') {
        motionQuery.addListener(updateEnv);
      }
    }

    return () => {
      window.removeEventListener('resize', updateEnv);
      document.removeEventListener('visibilitychange', updateEnv);
      if (motionQuery) {
        if (typeof motionQuery.removeEventListener === 'function') {
          motionQuery.removeEventListener('change', updateEnv);
        } else if (typeof motionQuery.removeListener === 'function') {
          motionQuery.removeListener(updateEnv);
        }
      }
    };
  }, []);

  const isActive = scribblesEnabled && !classDisplay && envReady;

  useEffect(() => {
    if (!isActive) {
      activeIdsRef.current = { left: null, right: null };
      setLeftActive(null);
      setRightActive(null);
      return;
    }

    let cancelled = false;
    const timers: number[] = [];

    const scheduleSide = (side: 'left' | 'right', delayMs: number) => {
      const otherSide: 'left' | 'right' = side === 'left' ? 'right' : 'left';
      const setSlotState = side === 'left' ? setLeftActive : setRightActive;

      const spawnTimer = window.setTimeout(() => {
        if (cancelled) return;

        const exclude = new Set<string>();
        const prevOwn = lastIdsRef.current[side];
        const currentOther = activeIdsRef.current[otherSide];
        if (prevOwn) exclude.add(prevOwn);
        if (currentOther) exclude.add(currentOther);

        const scribble = pickNextScribble(gradeRef.current, exclude);
        const slot = pickNextSlot(side, lastSlotsRef.current[side]);
        const instanceId = nextInstanceIdRef.current++;

        activeIdsRef.current[side] = scribble.id;
        lastIdsRef.current[side] = scribble.id;
        lastSlotsRef.current[side] = slot;

        setSlotState({ instanceId, scribble, slot });

        const clearTimer = window.setTimeout(() => {
          if (cancelled) return;
          activeIdsRef.current[side] = null;
          setSlotState(null);
          scheduleSide(side, QUIET_PAUSE_MS);
        }, SCRIBBLE_LIFE_MS);

        timers.push(clearTimer);
      }, delayMs);

      timers.push(spawnTimer);
    };

    scheduleSide('left', INITIAL_LEFT_DELAY_MS);
    scheduleSide('right', INITIAL_RIGHT_DELAY_MS);

    return () => {
      cancelled = true;
      for (const id of timers) {
        window.clearTimeout(id);
      }
      activeIdsRef.current = { left: null, right: null };
    };
  }, [isActive]);

  const items = [leftActive, rightActive].filter((entry): entry is ActiveScribble => entry !== null);

  return (
    <>
      <div
        className="notebook-scribbles-layer no-print pointer-events-none fixed inset-0 z-0 hidden select-none overflow-hidden sm:block"
        aria-hidden="true"
      >
        {items.map((active) => (
          <svg
            key={active.instanceId}
            viewBox={active.scribble.viewBox}
            className={`scribble-item scribble-slot-${active.slot}`}
            fill="none"
          >
            {active.scribble.strokes.map((stroke, idx) => (
              <path
                key={idx}
                pathLength={1}
                d={stroke.d}
                className={`scribble-stroke scribble-ink-${stroke.ink} scribble-${stroke.delay}${
                  stroke.dashed ? ' scribble-stroke-dashed' : ''
                }`}
              />
            ))}
          </svg>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          playSound('click');
          toggleScribbles();
        }}
        aria-pressed={scribblesEnabled}
        aria-label={
          scribblesEnabled
            ? 'Background notebook doodles on — click for quiet paper'
            : 'Background notebook doodles off — click to turn on'
        }
        className={`notebook-scribbles-toggle no-print fixed right-3 z-20 hidden min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-[#fffdf9]/90 px-3 py-1.5 text-[11px] font-bold text-[var(--ink-soft)] opacity-80 shadow-xs backdrop-blur-xs transition hover:border-teal-600/40 hover:text-[var(--ink)] hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 sm:inline-flex ${
          keypadOpen ? 'bottom-[272px]' : 'bottom-3'
        }`}
      >
        {scribblesEnabled ? (
          <>
            <Pencil className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
            <span>Doodles</span>
          </>
        ) : (
          <>
            <PencilOff className="h-3.5 w-3.5 shrink-0 text-[var(--ink-soft)]" aria-hidden="true" />
            <span>Quiet</span>
          </>
        )}
      </button>
    </>
  );
}
