import { useEffect, useRef, useState } from 'react';
import { Pencil, PencilOff } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import type { GradeId } from '../data/curriculum.ts';
import {
  pickNextScribble,
  pickNextSlot,
  RARE_COOLDOWN_SPAWNS,
  RARE_MIN_INITIAL_SPAWNS,
  type ScribbleDef,
  type ScribbleSlotId,
} from './notebookScribblesData.ts';
import './notebookScribbles.css';

export interface ActiveScribble {
  instanceId: number;
  scribble: ScribbleDef;
  slot: ScribbleSlotId;
}

type ScribbleLayoutMode = 'compact' | 'side-margins';

interface NotebookScribblesLayerProps {
  grade?: GradeId;
}

const SCRIBBLE_LIFE_MS = 12500;
const QUIET_PAUSE_MS = 3000;
const INITIAL_LEFT_DELAY_MS = 900;
const INITIAL_RIGHT_DELAY_MS = 3800;
const SIDE_MARGIN_MIN_WIDTH_PX = 1400;
export const RECENT_SCRIBBLE_WINDOW = 5;

export function pushRecentScribbleId(
  recentIds: readonly string[],
  nextId: string,
  limit: number = RECENT_SCRIBBLE_WINDOW
): string[] {
  if (limit <= 0) return [];
  return [...recentIds.filter((id) => id !== nextId), nextId].slice(-limit);
}

export function buildScribbleExcludeSet(
  recentIds: readonly string[],
  activeOtherId: string | null,
  prevOwnId: string | null,
  lastRareId: string | null
): Set<string> {
  const exclude = new Set<string>();
  for (const id of recentIds) {
    if (id) exclude.add(id);
  }
  if (activeOtherId) exclude.add(activeOtherId);
  if (prevOwnId) exclude.add(prevOwnId);
  if (lastRareId) exclude.add(lastRareId);
  return exclude;
}

function readLayoutMode(): ScribbleLayoutMode {
  if (typeof window === 'undefined') {
    return 'compact';
  }
  return window.innerWidth >= SIDE_MARGIN_MIN_WIDTH_PX ? 'side-margins' : 'compact';
}

function readCanAnimateEnvironment(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (document.visibilityState === 'hidden') return false;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  return true;
}

export function renderScribbleSvg(active: ActiveScribble, extraClassName: string) {
  const rareClass = active.scribble.kind === 'rare' ? ' scribble-item-rare' : '';
  return (
    <svg
      key={active.instanceId}
      viewBox={active.scribble.viewBox}
      className={`scribble-item ${extraClassName}${rareClass}`}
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
  );
}

export function NotebookScribblesLayer({ grade }: NotebookScribblesLayerProps) {
  const { classDisplay, scribblesEnabled, toggleScribbles, playSound, keypadOpen } = useClassroom();
  const [leftActive, setLeftActive] = useState<ActiveScribble | null>(null);
  const [rightActive, setRightActive] = useState<ActiveScribble | null>(null);
  const [envReady, setEnvReady] = useState(false);
  const [layoutMode, setLayoutMode] = useState<ScribbleLayoutMode>('compact');

  const gradeRef = useRef<GradeId | undefined>(grade);
  const keypadOpenRef = useRef<boolean>(keypadOpen);
  const layoutModeRef = useRef<ScribbleLayoutMode>(layoutMode);
  const nextInstanceIdRef = useRef(1);
  const activeIdsRef = useRef<{ left: string | null; right: string | null }>({ left: null, right: null });
  const lastIdsRef = useRef<{ left: string | null; right: string | null }>({ left: null, right: null });
  const recentIdsRef = useRef<string[]>([]);
  const totalSpawnsRef = useRef(0);
  const spawnsSinceRareRef = useRef(RARE_COOLDOWN_SPAWNS);
  const lastRareIdRef = useRef<string | null>(null);
  const activeRareSidesRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const lastSlotsRef = useRef<{ left: ScribbleSlotId | null; right: ScribbleSlotId | null }>({
    left: null,
    right: null,
  });

  useEffect(() => {
    gradeRef.current = grade;
  }, [grade]);

  useEffect(() => {
    keypadOpenRef.current = keypadOpen;
  }, [keypadOpen]);

  useEffect(() => {
    layoutModeRef.current = layoutMode;
  }, [layoutMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const updateEnv = () => {
      setEnvReady(readCanAnimateEnvironment());
      setLayoutMode(readLayoutMode());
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

  useEffect(() => {
    if (keypadOpen && layoutMode === 'side-margins') {
      lastSlotsRef.current.right = 'tr';
      setRightActive((prev) => (prev && prev.slot !== 'tr' ? { ...prev, slot: 'tr' } : prev));
    }
  }, [keypadOpen, layoutMode]);

  const isActive = scribblesEnabled && !classDisplay && envReady;

  useEffect(() => {
    if (!isActive) {
      activeIdsRef.current = { left: null, right: null };
      activeRareSidesRef.current = { left: false, right: false };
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

        const exclude = buildScribbleExcludeSet(
          recentIdsRef.current,
          activeIdsRef.current[otherSide],
          lastIdsRef.current[side],
          lastRareIdRef.current
        );

        const spawnNumber = totalSpawnsRef.current++;
        const canSpawnRare =
          !activeRareSidesRef.current[otherSide] &&
          spawnNumber >= RARE_MIN_INITIAL_SPAWNS &&
          spawnsSinceRareRef.current >= RARE_COOLDOWN_SPAWNS;

        const scribble = pickNextScribble(gradeRef.current, exclude, Math.random, {
          allowRare: canSpawnRare,
        });
        recentIdsRef.current = pushRecentScribbleId(recentIdsRef.current, scribble.id);
        const isRare = scribble.kind === 'rare';
        activeRareSidesRef.current[side] = isRare;
        if (isRare) {
          spawnsSinceRareRef.current = 0;
          lastRareIdRef.current = scribble.id;
        } else {
          spawnsSinceRareRef.current += 1;
        }

        const slot =
          side === 'right' && layoutModeRef.current === 'side-margins' && keypadOpenRef.current
            ? 'tr'
            : pickNextSlot(side, lastSlotsRef.current[side]);
        const instanceId = nextInstanceIdRef.current++;

        activeIdsRef.current[side] = scribble.id;
        lastIdsRef.current[side] = scribble.id;
        lastSlotsRef.current[side] = slot;

        setSlotState({ instanceId, scribble, slot });

        const clearTimer = window.setTimeout(() => {
          if (cancelled) return;
          activeIdsRef.current[side] = null;
          activeRareSidesRef.current[side] = false;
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
      activeRareSidesRef.current = { left: false, right: false };
    };
  }, [isActive]);

  const items = [leftActive, rightActive].filter((entry): entry is ActiveScribble => entry !== null);

  return (
    <>
      <div
        className={`notebook-scribbles-strip no-print mx-auto flex w-full max-w-6xl items-center gap-2 px-3 sm:px-5 ${
          scribblesEnabled ? 'justify-between py-1' : 'justify-end py-0.5'
        }`}
      >
        {scribblesEnabled && (
          <div
            className="scribble-slot-compact-l pointer-events-none h-[3.15rem] w-[4rem] shrink-0 sm:h-[3.73rem] sm:w-[4.75rem]"
            aria-hidden="true"
          >
            {leftActive ? renderScribbleSvg(leftActive, 'scribble-item-compact') : null}
          </div>
        )}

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
          className={`notebook-scribbles-toggle pointer-events-auto inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-[#fffdf9]/90 px-3 py-1.5 text-[11px] font-bold text-[var(--ink-soft)] opacity-75 shadow-xs backdrop-blur-xs transition hover:border-teal-600/40 hover:text-[var(--ink)] hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 sm:min-h-[34px] ${
            keypadOpen ? 'notebook-scribbles-toggle-keypad' : ''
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

        {scribblesEnabled && (
          <div
            className="scribble-slot-compact-r pointer-events-none h-[3.15rem] w-[4rem] shrink-0 sm:h-[3.73rem] sm:w-[4.75rem]"
            aria-hidden="true"
          >
            {rightActive ? renderScribbleSvg(rightActive, 'scribble-item-compact') : null}
          </div>
        )}
      </div>

      <div
        className="notebook-scribbles-layer no-print pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
        aria-hidden="true"
      >
        {items.map((active) => renderScribbleSvg(active, `scribble-slot-${active.slot}`))}
      </div>
    </>
  );
}
