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
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import {
  EQUAL_GROUPS_PRESETS,
  EQUAL_GROUPS_THEMES,
  THEME_LIST,
  buildEqualGroupsDemoSteps,
  buildEqualGroupsProblem,
  flipProblem,
  generateEqualGroupsSprintProblem,
  getEqualGroupsFeedback,
  type EqualGroupsProblem,
  type EqualGroupsSprintProblem,
  type EqualGroupsTheme,
} from '../../math/g3EqualGroups.ts';
import { buildG3EqualGroupsWorksheet } from './worksheet.ts';

type ViewMode = 'groups' | 'array' | 'both';
type GuidedStep = 1 | 2 | 3;

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Groups / Rows', swatchClass: 'role-amber' },
  { label: 'Items / Columns', swatchClass: 'role-slate' },
  { label: 'Product / Total', swatchClass: 'role-emerald' },
  { label: 'Skip-Count Jump', swatchClass: 'role-indigo' },
];

interface EqualGroupsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseView(raw?: string): ViewMode {
  if (raw === 'groups' || raw === 'array' || raw === 'both') return raw;
  return 'both';
}

function parseFactor(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(2, Math.min(10, n));
}

function getTokenGridPositions(count: number): Array<{ cx: number; cy: number; r: number }> {
  const cols = count <= 4 ? 2 : count <= 9 ? 3 : 4;
  const rows = Math.ceil(count / cols);
  const w = 96;
  const h = 64;
  const padX = 14;
  const padY = 12;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;
  const stepX = usableW / (cols - 1);
  const stepY = rows === 1 ? 0 : usableH / (rows - 1);
  const r = count <= 4 ? 8 : count <= 6 ? 7 : count <= 9 ? 6 : 5.2;

  return Array.from({ length: count }, (_, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const itemsInRow = row === rows - 1 ? count - row * cols : cols;
    const rowOffset = itemsInRow < cols ? ((cols - itemsInRow) * stepX) / 2 : 0;
    return {
      cx: padX + rowOffset + col * stepX,
      cy: rows === 1 ? h / 2 : padY + row * stepY,
      r,
    };
  });
}

interface EqualGroupsVisualProps {
  problem: EqualGroupsProblem;
  theme: EqualGroupsTheme;
  highlightedGroups: number;
  showProduct: boolean;
  hideGroupCount?: boolean;
  hideGroupSize?: boolean;
  interactive: boolean;
  onGroupClick?: (groupNumber: number) => void;
}

function EqualGroupsCards({
  problem,
  theme,
  highlightedGroups,
  showProduct,
  hideGroupCount = false,
  hideGroupSize = false,
  interactive,
  onGroupClick,
}: EqualGroupsVisualProps) {
  const meta = EQUAL_GROUPS_THEMES[theme];
  const tokens = useMemo(() => getTokenGridPositions(problem.size), [problem.size]);
  const singular = meta.containerSingular;

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
          Equal Groups ({hideGroupCount ? '?' : problem.groups} {problem.containerLabel})
        </div>
        {interactive && (
          <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
            Tap any {singular} to skip-count
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 @min-[640px]:grid-cols-3 @min-[768px]:grid-cols-4">
        {Array.from({ length: problem.groups }, (_, idx) => {
          const groupNum = idx + 1;
          const isHighlighted = groupNum <= highlightedGroups;
          const cumulative = groupNum * problem.size;
          const displayBadge = isHighlighted && (showProduct || interactive || highlightedGroups > 0);

          return (
            <button
              key={groupNum}
              type="button"
              disabled={!interactive}
              onClick={() => onGroupClick?.(groupNum)}
              aria-pressed={interactive ? isHighlighted : undefined}
              aria-label={`${singular} ${groupNum}${
                displayBadge ? ` ${cumulative}` : hideGroupSize ? '' : ` ${problem.size}`
              }${hideGroupSize ? '' : ` (${problem.size} ${problem.itemLabel})`}${
                isHighlighted ? `, total so far ${cumulative}` : ''
              }`}
              className={`relative flex flex-col items-center rounded-2xl border-2 p-2 text-left transition ${
                interactive ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-xs' : 'cursor-default'
              } ${
                isHighlighted
                  ? 'border-amber-500 bg-amber-50/90 shadow-xs'
                  : 'border-[var(--border-warm)] bg-white'
              }`}
            >
              <div className="mb-1 flex w-full items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                  {singular} {groupNum}
                </span>{' '}
                {displayBadge ? (
                  <span
                    className="animate-step-pop rounded-full border border-indigo-400 bg-indigo-100 px-1.5 py-0.5 text-[10px] font-black tabular-nums text-indigo-900"
                  >
                    {cumulative}
                  </span>
                ) : (
                  <span
                    className="rounded-full border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-600"
                  >
                    {hideGroupSize ? '?' : problem.size}
                  </span>
                )}
              </div>

              <svg
                viewBox="0 0 96 64"
                className="h-14 w-full max-w-[110px]"
                aria-hidden="true"
              >
                <rect
                  x="2"
                  y="2"
                  width="92"
                  height="60"
                  rx="12"
                  fill={isHighlighted ? '#fef9c3' : '#f8fafc'}
                  stroke={isHighlighted ? '#f59e0b' : '#cbd5e1'}
                  strokeWidth="1.5"
                />
                {tokens.map((pt, tIdx) => (
                  <g key={tIdx}>
                    <circle
                      cx={pt.cx}
                      cy={pt.cy}
                      r={pt.r}
                      fill={isHighlighted ? meta.dotHighlight : meta.dotFill}
                      stroke={meta.dotStroke}
                      strokeWidth="1.4"
                    />
                    <circle
                      cx={pt.cx - pt.r * 0.28}
                      cy={pt.cy - pt.r * 0.28}
                      r={pt.r * 0.22}
                      fill="#ffffff"
                      opacity="0.65"
                    />
                  </g>
                ))}
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface TileArrayVisualProps {
  problem: EqualGroupsProblem;
  highlightedRows: number;
  isFlipped: boolean;
  onFlip: () => void;
  showProduct?: boolean;
  hideGroupCount?: boolean;
  hideGroupSize?: boolean;
  interactive: boolean;
  onRowClick?: (rowNumber: number) => void;
}

function TileArrayBoard({
  problem,
  highlightedRows,
  isFlipped,
  onFlip,
  showProduct = true,
  hideGroupCount = false,
  hideGroupSize = false,
  interactive,
  onRowClick,
}: TileArrayVisualProps) {
  const rows = problem.groups;
  const cols = problem.size;

  const cell = 34;
  const gap = 4;
  const leftPad = 56;
  const topPad = 40;
  const rightPad = 24;
  const bottomPad = 22;

  const gridW = cols * cell + (cols - 1) * gap;
  const gridH = rows * cell + (rows - 1) * gap;
  const vbW = leftPad + gridW + rightPad;
  const vbH = topPad + gridH + bottomPad;

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
            Tile Array ({hideGroupCount ? '?' : rows} rows × {hideGroupSize ? '?' : cols} cols)
          </span>
          {isFlipped && (
            <span className="animate-step-pop rounded-full border border-emerald-400 bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-900">
              Flipped! Same total
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onFlip}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-2xs transition hover:bg-amber-200"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {hideGroupCount || hideGroupSize
              ? 'Flip Array'
              : `Flip Array (${rows} × ${cols} ↔ ${cols} × ${rows})`}
          </span>
        </button>
      </div>

      <div className="flex justify-start overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-white px-1 py-2 @min-[640px]:justify-center">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="h-auto w-full min-w-[260px] max-w-[440px] shrink-0 select-none"
          role={interactive && onRowClick ? 'group' : 'img'}
          aria-label={`Tile array showing ${hideGroupCount ? 'unknown' : rows} rows and ${
            hideGroupSize ? 'unknown' : cols
          } columns${showProduct ? `, total ${rows * cols} tiles` : ''}`}
        >
          {/* Top column bracket */}
          <line
            x1={leftPad}
            y1={24}
            x2={leftPad + gridW}
            y2={24}
            stroke="#475569"
            strokeWidth="2"
          />
          <line x1={leftPad} y1={20} x2={leftPad} y2={28} stroke="#475569" strokeWidth="2" />
          <line
            x1={leftPad + gridW}
            y1={20}
            x2={leftPad + gridW}
            y2={28}
            stroke="#475569"
            strokeWidth="2"
          />
          <text
            x={leftPad + gridW / 2}
            y={15}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#1e293b"
          >
            {hideGroupSize ? '? columns' : `${cols} ${cols === 1 ? 'column' : 'columns'}`}
          </text>

          {/* Left row bracket */}
          <line
            x1={38}
            y1={topPad}
            x2={38}
            y2={topPad + gridH}
            stroke="#b45309"
            strokeWidth="2"
          />
          <line x1={34} y1={topPad} x2={42} y2={topPad} stroke="#b45309" strokeWidth="2" />
          <line
            x1={34}
            y1={topPad + gridH}
            x2={42}
            y2={topPad + gridH}
            stroke="#b45309"
            strokeWidth="2"
          />
          <text
            x={18}
            y={topPad + gridH / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="13"
            fontWeight="800"
            fill="#92400e"
            transform={`rotate(-90 18 ${topPad + gridH / 2})`}
          >
            {hideGroupCount ? '? rows' : `${rows} rows`}
          </text>

          {/* Rows & tiles */}
          {Array.from({ length: rows }, (_, rIdx) => {
            const rowNum = rIdx + 1;
            const y = topPad + rIdx * (cell + gap);
            const isHighlighted = rowNum <= highlightedRows;
            const cumulative = rowNum * cols;

            return (
              <g
                key={rowNum}
                role={interactive && onRowClick ? 'button' : undefined}
                tabIndex={interactive && onRowClick ? 0 : undefined}
                aria-label={
                  interactive && onRowClick
                    ? `Row ${rowNum} of ${rows}, ${cols} tiles, cumulative ${cumulative}`
                    : undefined
                }
                aria-pressed={interactive && onRowClick ? isHighlighted : undefined}
                className={interactive ? 'cursor-pointer' : undefined}
                onClick={interactive ? () => onRowClick?.(rowNum) : undefined}
                onKeyDown={
                  interactive && onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(rowNum);
                        }
                      }
                    : undefined
                }
              >
                {Array.from({ length: cols }, (_, cIdx) => {
                  const x = leftPad + cIdx * (cell + gap);
                  return (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={x}
                      y={y}
                      width={cell}
                      height={cell}
                      rx="7"
                      fill={isHighlighted ? '#d1fae5' : '#eef2f6'}
                      stroke={isHighlighted ? '#10b981' : '#94a3b8'}
                      strokeWidth="1.6"
                    />
                  );
                })}
                {isHighlighted && (
                  <text
                    x={leftPad + gridW + 6}
                    y={y + cell / 2 + 4}
                    fontSize="11"
                    fontWeight="800"
                    fill="#3730a3"
                  >
                    {cumulative}
                  </text>
                )}
              </g>
            );
          })}

          {/* Bottom caption */}
          <text
            x={leftPad + gridW / 2}
            y={vbH - 5}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#64748b"
          >
            {showProduct
              ? `${rows} × ${cols} = ${rows * cols}`
              : `${hideGroupCount ? '?' : rows} × ${hideGroupSize ? '?' : cols} = ?`}
          </text>
        </svg>
      </div>
    </div>
  );
}

export function EqualGroupsStudio({ params, updateParams }: EqualGroupsStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  const [view, setView] = useState<ViewMode>(() => parseView(params.view));
  const [groups, setGroups] = useState(() => parseFactor(params.g, 3));
  const [size, setSize] = useState(() => parseFactor(params.s, 4));
  const [theme, setTheme] = useState<EqualGroupsTheme>('apples');
  const [isFlipped, setIsFlipped] = useState(false);

  // Explore interactive highlight count (0..groups)
  const [exploreHighlight, setExploreHighlight] = useState(0);

  // Demo custom drafts
  const [draftG, setDraftG] = useState(() => String(parseFactor(params.g, 3)));
  const [draftS, setDraftS] = useState(() => String(parseFactor(params.s, 4)));
  const [demoError, setDemoError] = useState<string | null>(null);

  // Guided state
  const [guidedStep, setGuidedStep] = useState<GuidedStep>(1);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [guidedShowHint, setGuidedShowHint] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (in-memory only!)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<EqualGroupsSprintProblem>(() =>
    generateEqualGroupsSprintProblem()
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFlipped, setSprintFlipped] = useState(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const baseProblem = useMemo(() => buildEqualGroupsProblem(groups, size, theme), [groups, size, theme]);
  const demoSteps = useMemo(() => buildEqualGroupsDemoSteps(baseProblem, view), [baseProblem, view]);

  const activeModeFromParams = params.mode ?? 'explore';
  const keypadActionRef = useRef<((key: KeypadKey) => void) | null>(null);
  const stableKeypadHandler = useCallback((key: KeypadKey) => {
    keypadActionRef.current?.(key);
  }, []);

  const {
    mode,
    setMode,
    demoStep,
    setDemoStep,
    autoPlay,
    setAutoPlay,
    speed,
    setSpeed,
    stepDemoPrev,
    stepDemoNext,
    resetDemo,
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell({
    grade: 3,
    params,
    updateParams,
    buildWorksheet: buildG3EqualGroupsWorksheet,
    defaultMode: 'explore',
    demoStepCount: demoSteps.length,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  const currentDemoStep = demoSteps[demoStep] ?? demoSteps[0];

  const activeSprintBase = useMemo(
    () => (sprintFlipped ? flipProblem(sprintProblem) : sprintProblem),
    [sprintProblem, sprintFlipped]
  );

  // Determine which problem is displayed in the shared visual boards
  const visualProblem =
    mode === 'sprint'
      ? activeSprintBase
      : mode === 'demo' && currentDemoStep.showArrayFlip
        ? flipProblem(baseProblem)
        : baseProblem;

  const visualTheme: EqualGroupsTheme = mode === 'sprint' ? sprintProblem.theme : theme;

  const visualHighlight =
    mode === 'explore'
      ? exploreHighlight
      : mode === 'demo'
        ? currentDemoStep.showArrayFlip
          ? visualProblem.groups
          : currentDemoStep.highlightedGroups
        : mode === 'guided'
          ? guidedDone
            ? baseProblem.groups
            : guidedStep === 1
              ? 0
              : guidedStep === 2
                ? 1
                : 0
          : sprintSolved
            ? activeSprintBase.groups
            : 0;

  const visualShowProduct =
    mode === 'explore'
      ? exploreHighlight >= baseProblem.groups
      : mode === 'demo'
        ? currentDemoStep.showProduct
        : mode === 'guided'
          ? guidedDone
          : sprintSolved;

  const syncFactors = useCallback(
    (nextG: number, nextS: number, nextView?: ViewMode) => {
      const clampedG = Math.max(2, Math.min(10, nextG));
      const clampedS = Math.max(2, Math.min(10, nextS));
      setGroups(clampedG);
      setSize(clampedS);
      setDraftG(String(clampedG));
      setDraftS(String(clampedS));
      setDemoError(null);
      setExploreHighlight(0);
      resetDemo();
      updateParams({
        g: String(clampedG),
        s: String(clampedS),
        ...(nextView ? { view: nextView } : {}),
      });
    },
    [resetDemo, updateParams]
  );

  const handleFlip = useCallback(() => {
    playSound('click');
    if (mode === 'sprint') {
      setSprintFlipped((f) => !f);
      return;
    }
    const nextG = size;
    const nextS = groups;
    setIsFlipped((f) => !f);
    setGroups(nextG);
    setSize(nextS);
    setDraftG(String(nextG));
    setDraftS(String(nextS));
    setExploreHighlight(0);
    updateParams({ g: String(nextG), s: String(nextS) });
  }, [mode, groups, size, playSound, updateParams]);

  const handleGroupClick = useCallback(
    (groupNum: number) => {
      if (mode !== 'explore') return;
      playSound('click');
      setExploreHighlight((prev) => (prev === groupNum ? groupNum - 1 : groupNum));
    },
    [mode, playSound]
  );

  const handleModeChange = (nextMode: typeof mode) => {
    resetDemo();
    setDemoError(null);
    setGuidedStep(1);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowHint(false);
    setGuidedDone(false);
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
    setSprintFlipped(false);
    setMode(nextMode, { g: String(groups), s: String(size), view });
  };

  const handleViewChange = (nextView: ViewMode) => {
    playSound('click');
    setView(nextView);
    updateParams({ view: nextView });
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    const trimmed = guidedInput.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: 'Enter a whole number first.' });
      return;
    }
    const val = Number.parseInt(trimmed, 10);

    if (guidedStep === 1) {
      if (val === baseProblem.groups) {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text:
            view === 'array'
              ? `Yes! There are ${baseProblem.groups} equal rows.`
              : view === 'groups'
                ? `Yes! There are ${baseProblem.groups} equal ${baseProblem.containerLabel}.`
                : `Yes! There are ${baseProblem.groups} equal ${baseProblem.containerLabel} and rows.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
        setGuidedShowHint(false);
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text:
            val === baseProblem.size
              ? view === 'array'
                ? `That's how many tiles are in EACH row (${baseProblem.size}). Count the rows instead!`
                : view === 'groups'
                  ? `That's how many are INSIDE each ${EQUAL_GROUPS_THEMES[theme].containerSingular} (${baseProblem.size}). Count the ${baseProblem.containerLabel} instead!`
                  : `That's how many are INSIDE each group and row (${baseProblem.size}). Count the ${baseProblem.containerLabel} and rows instead!`
              : view === 'array'
                ? 'Count each horizontal row from top to bottom. How many rows do you see?'
                : view === 'groups'
                  ? `Count each ${EQUAL_GROUPS_THEMES[theme].containerSingular} one by one. How many equal ${baseProblem.containerLabel} do you see?`
                  : `Count each ${EQUAL_GROUPS_THEMES[theme].containerSingular} and row one by one. How many equal groups do you see?`,
        });
      }
      return;
    }

    if (guidedStep === 2) {
      if (val === baseProblem.size) {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text:
            view === 'array'
              ? `Great! Every row has ${baseProblem.size} tiles. Now skip-count to find the total!`
              : view === 'groups'
                ? `Great! Every ${EQUAL_GROUPS_THEMES[theme].containerSingular} has ${baseProblem.size} ${baseProblem.itemLabel}. Now skip-count to find the total!`
                : `Great! Every group and row has ${baseProblem.size} ${baseProblem.itemLabel}. Now skip-count to find the total!`,
        });
        setGuidedStep(3);
        setGuidedInput('');
        setGuidedShowHint(false);
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text:
            val === baseProblem.groups
              ? view === 'array'
                ? `That's the number of rows (${baseProblem.groups}). Count the tiles across just ONE row!`
                : view === 'groups'
                  ? `That's the number of ${baseProblem.containerLabel} (${baseProblem.groups}). Look inside just ONE ${EQUAL_GROUPS_THEMES[theme].containerSingular} and count the ${baseProblem.itemLabel}!`
                  : `That's the number of groups (${baseProblem.groups}). Look inside just ONE ${EQUAL_GROUPS_THEMES[theme].containerSingular} and count the ${baseProblem.itemLabel}!`
              : view === 'array'
                ? 'Count the tiles across the highlighted first row.'
                : view === 'groups'
                  ? `Tap or count the ${baseProblem.itemLabel} inside the highlighted first ${EQUAL_GROUPS_THEMES[theme].containerSingular}.`
                  : `Tap or count the ${baseProblem.itemLabel} inside the highlighted first ${EQUAL_GROUPS_THEMES[theme].containerSingular} and across the first row.`,
        });
      }
      return;
    }

    // Step 3: Total product
    const fb = getEqualGroupsFeedback(trimmed, baseProblem.groups, baseProblem.size);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({
        kind: 'ok',
        text: `${fb.message} ${baseProblem.groups} × ${baseProblem.size} = ${baseProblem.product}!`,
      });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [guidedDone, guidedInput, guidedStep, baseProblem, theme, playSound]);

  const handleNextGuidedProblem = () => {
    playSound('click');
    const next = generateEqualGroupsSprintProblem();
    setTheme(next.theme);
    syncFactors(next.groups, next.size);
    setGuidedStep(1);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowHint(false);
    setGuidedDone(false);
    setIsFlipped(false);
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb = getEqualGroupsFeedback(sprintInput, sprintProblem.groups, sprintProblem.size);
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
        setSprintStats((prev) => ({
          ...prev,
          streak: 0,
          attempts: prev.attempts + 1,
        }));
      }
    }
  }, [sprintSolved, sprintInput, sprintProblem, playSound]);

  const handleNextSprintProblem = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) => generateEqualGroupsSprintProblem(Math.random, prev.key));
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    setSprintFlipped(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  // Wire on-screen keypad handler
  useEffect(() => {
    if (mode === 'guided' && !guidedDone) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'sprint' && !sprintSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [mode, guidedDone, sprintSolved, handleGuidedCheck, handleSprintCheck]);

  // Speech text management
  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') {
      if (view === 'array') {
        return `${baseProblem.groups} rows of ${baseProblem.size} tiles. ${baseProblem.repeatedAddition} equals ${baseProblem.product}.`;
      }
      if (view === 'groups') {
        return `${baseProblem.groups} equal ${baseProblem.containerLabel} of ${baseProblem.size} ${baseProblem.itemLabel}. ${baseProblem.repeatedAddition} equals ${baseProblem.product}.`;
      }
      return `${baseProblem.groups} equal ${baseProblem.containerLabel} of ${baseProblem.size} ${baseProblem.itemLabel}, shown as ${baseProblem.groups} rows of ${baseProblem.size} tiles. ${baseProblem.repeatedAddition} equals ${baseProblem.product}.`;
    }
    if (mode === 'demo') {
      return `Step ${currentDemoStep.stepNumber}: ${currentDemoStep.title}. ${currentDemoStep.narration}`;
    }
    if (mode === 'guided' && !guidedDone) {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (guidedStep === 1) {
        return view === 'array'
          ? 'Step 1: How many horizontal rows do you see?'
          : view === 'groups'
            ? `Step 1: How many equal ${baseProblem.containerLabel} do you see?`
            : `Step 1: How many equal ${baseProblem.containerLabel} and rows do you see?`;
      }
      if (guidedStep === 2) {
        return view === 'array'
          ? 'Step 2: How many tiles are in each row?'
          : view === 'groups'
            ? `Step 2: How many ${baseProblem.itemLabel} are in each ${EQUAL_GROUPS_THEMES[theme].containerSingular}?`
            : `Step 2: How many ${baseProblem.itemLabel} are in each ${EQUAL_GROUPS_THEMES[theme].containerSingular} and row?`;
      }
      return `Step 3: Skip-count by ${baseProblem.size} to find the total product of ${baseProblem.groups} times ${baseProblem.size}.`;
    }
    if (mode === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      return `Completed! ${baseProblem.groups} × ${baseProblem.size} = ${baseProblem.product}`;
    }
    if (sprintFeedback?.text) return sprintFeedback.text;
    if (sprintProblem.questionKind === 'story') return sprintProblem.storyPrompt;
    return `Find ${sprintProblem.groups} times ${sprintProblem.size}.`;
  }, [
    mode,
    view,
    theme,
    baseProblem,
    currentDemoStep,
    guidedDone,
    guidedFeedback,
    guidedStep,
    sprintFeedback,
    sprintProblem,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const applyCustomDemo = () => {
    const trimmedG = draftG.trim();
    const trimmedS = draftS.trim();
    if (!/^\d+$/.test(trimmedG) || !/^\d+$/.test(trimmedS)) {
      playSound('nudge');
      setDemoError('Enter whole numbers from 2 to 10 for both groups and items per group.');
      return;
    }
    const g = Number.parseInt(trimmedG, 10);
    const s = Number.parseInt(trimmedS, 10);
    if (g < 2 || g > 10 || s < 2 || s > 10) {
      playSound('nudge');
      setDemoError('Keep groups and items per group between 2 and 10 so every dot stays visible.');
      return;
    }
    playSound('click');
    setDemoError(null);
    setIsFlipped(false);
    syncFactors(g, s);
  };

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
            Grade 3 · Unit 1A
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            3.OA.A.1–3
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Equal Groups &amp; Arrays
          </h1>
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

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How to Model Multiplication"
          steps={[
            {
              label: 'Count equal groups',
              detail: 'Find how many bags, boxes, plates, or rows you have.',
              roleClass: 'role-amber',
            },
            {
              label: 'Count items in each',
              detail: 'Check that every group or row holds the exact same number.',
              roleClass: 'role-slate',
            },
            {
              label: 'Skip-count the total',
              detail: 'Jump by the group size (like 4, 8, 12) or flip the array to double-check.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="Don't add the two numbers (3 + 4 = 7)! Multiplication counts equal groups (3 groups of 4 = 12)."
        />
        <StoryContextCard
          className="mb-3"
          problem={buildWordProblem({
            kind: 'g3-equal-groups',
            groups: visualProblem.groups,
            size: visualProblem.size,
            containerLabel: visualProblem.containerLabel,
            itemLabel: visualProblem.itemLabel,
          })}
        />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* Visual Switcher + Sprint Scoreboard */}
        {mode === 'sprint' && (
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />
        )}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Visual representation switcher"
            className="inline-flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
          >
            {(
              [
                { id: 'groups', label: 'Equal Groups' },
                { id: 'array', label: 'Tile Array' },
                { id: 'both', label: 'Both' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={view === opt.id}
                onClick={() => handleViewChange(opt.id)}
                className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-extrabold transition @min-[640px]:px-3.5 ${
                  view === opt.id
                    ? 'bg-slate-800 text-white shadow-2xs'
                    : 'text-[var(--ink-muted)] hover:bg-white/70 hover:text-[var(--ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <SpeakButton text={activeSpeechText} />
        </div>

        {/* Mode-specific controls & prompts */}
        {mode === 'explore' && (
          <div className="mb-4 grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3 @min-[1024px]:grid-cols-3">
            {/* Groups stepper + slider */}
            <div className="min-w-0 rounded-xl border border-amber-300/80 bg-white p-2.5">
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="groups-slider" className="text-xs font-extrabold text-amber-900">
                  Groups / Rows (2–10)
                </label>
                <span className="rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 text-sm font-black tabular-nums text-amber-950">
                  {groups}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease groups"
                  onClick={() => {
                    playSound('click');
                    syncFactors(groups - 1, size);
                  }}
                  disabled={groups <= 2}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="groups-slider"
                  type="range"
                  min={2}
                  max={10}
                  value={groups}
                  onChange={(e) => syncFactors(Number(e.target.value), size)}
                  className="w-full accent-amber-700"
                />
                <button
                  type="button"
                  aria-label="Increase groups"
                  onClick={() => {
                    playSound('click');
                    syncFactors(groups + 1, size);
                  }}
                  disabled={groups >= 10}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Size stepper + slider */}
            <div className="min-w-0 rounded-xl border border-slate-300/80 bg-white p-2.5">
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="size-slider" className="text-xs font-extrabold text-slate-800">
                  Items per Group (2–10)
                </label>
                <span className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-sm font-black tabular-nums text-slate-900">
                  {size}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease items per group"
                  onClick={() => {
                    playSound('click');
                    syncFactors(groups, size - 1);
                  }}
                  disabled={size <= 2}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="size-slider"
                  type="range"
                  min={2}
                  max={10}
                  value={size}
                  onChange={(e) => syncFactors(groups, Number(e.target.value))}
                  className="w-full accent-slate-700"
                />
                <button
                  type="button"
                  aria-label="Increase items per group"
                  onClick={() => {
                    playSound('click');
                    syncFactors(groups, size + 1);
                  }}
                  disabled={size >= 10}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Live Equation Card + Theme chips */}
            <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-emerald-300/80 bg-emerald-50/70 p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">
                  Live Equation
                </span>
                <span className="text-lg font-black tabular-nums text-emerald-950">
                  {baseProblem.groups} × {baseProblem.size} = {baseProblem.product}
                </span>
              </div>
              <div className="truncate text-xs font-bold tabular-nums text-emerald-900">
                {baseProblem.repeatedAddition} = {baseProblem.product}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={theme === t.id}
                    onClick={() => {
                      playSound('click');
                      setTheme(t.id);
                    }}
                    className={`min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      theme === t.id
                        ? 'border-amber-500 bg-amber-100 text-amber-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {mode === 'demo' && (
          <div className="mb-4 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {EQUAL_GROUPS_PRESETS.map((preset) => {
                  const active = groups === preset.groups && size === preset.size;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setTheme(preset.theme);
                        setIsFlipped(false);
                        syncFactors(preset.groups, preset.size);
                      }}
                      className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                        active
                          ? 'border-amber-500 bg-amber-100 text-amber-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftG}
                  aria-label="Custom groups"
                  onChange={(e) => setDraftG(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                  className="min-h-[44px] w-14 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black tabular-nums"
                />
                <span className="text-xs font-black text-[var(--ink-soft)]">×</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftS}
                  aria-label="Custom size"
                  onChange={(e) => setDraftS(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                  className="min-h-[44px] w-14 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black tabular-nums"
                />
                <button
                  type="button"
                  onClick={applyCustomDemo}
                  className="min-h-[44px] rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800"
                >
                  Load
                </button>
              </div>
            </div>

            {demoError && (
              <div role="status" aria-live="polite" className="role-rose rounded-xl border px-3 py-2 text-xs font-bold">
                {demoError}
              </div>
            )}

            {/* Narration banner */}
            <div className="animate-step-pop rounded-xl border border-indigo-200 bg-white p-3">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-indigo-800">
                  Step {currentDemoStep.stepNumber} of {demoSteps.length}: {currentDemoStep.title}
                </span>
                <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-sm font-black tabular-nums text-emerald-900">
                  {currentDemoStep.equationDisplay}
                </span>
              </div>
              <p className="text-sm font-semibold text-[var(--ink)]">{currentDemoStep.narration}</p>
            </div>

            {/* Demo controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={stepDemoPrev}
                  disabled={demoStep === 0}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={stepDemoNext}
                  disabled={demoStep >= demoSteps.length - 1}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    playSound('click');
                    if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                    setAutoPlay((v) => !v);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                    autoPlay
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-amber-700 bg-amber-700 text-white hover:bg-amber-800'
                  }`}
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    resetDemo();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold capitalize transition ${
                        speed === s
                          ? 'bg-indigo-100 text-indigo-900'
                          : 'text-[var(--ink-soft)] hover:bg-slate-100'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep + 1} / {demoSteps.length}
                </span>
                <span className="hidden rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--ink-soft)] @min-[640px]:inline-flex">
                  Keys: ← →
                </span>
              </div>
            </div>
          </div>
        )}

        {mode === 'guided' && (
          <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {([1, 2, 3] as const).map((st) => (
                  <span
                    key={st}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                      guidedDone || guidedStep > st
                        ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                        : guidedStep === st
                          ? 'border-amber-500 bg-amber-100 text-amber-950'
                          : 'border-slate-200 bg-white text-[var(--ink-soft)]'
                    }`}
                  >
                    Step {st}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={handleNextGuidedProblem}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
              >
                <Dices className="h-3.5 w-3.5 text-amber-700" />
                Next Problem
              </button>
            </div>

            <div className="mb-2 text-sm font-extrabold text-[var(--ink)]">
              {guidedDone
                ? `Completed! ${baseProblem.groups} × ${baseProblem.size} = ${baseProblem.product}`
                : guidedStep === 1
                  ? view === 'array'
                    ? 'Step 1: How many horizontal rows do you see?'
                    : view === 'groups'
                      ? `Step 1: How many equal ${baseProblem.containerLabel} do you see?`
                      : `Step 1: How many equal ${baseProblem.containerLabel} and rows do you see?`
                  : guidedStep === 2
                    ? view === 'array'
                      ? 'Step 2: How many tiles are in each row?'
                      : view === 'groups'
                        ? `Step 2: How many ${baseProblem.itemLabel} are in each ${EQUAL_GROUPS_THEMES[theme].containerSingular}?`
                        : `Step 2: How many ${baseProblem.itemLabel} are in each ${EQUAL_GROUPS_THEMES[theme].containerSingular} and row?`
                    : `Step 3: Skip-count by ${baseProblem.size} to find the total! (${baseProblem.groups} × ${baseProblem.size})`}
            </div>

            {!guidedDone && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={guidedInputRef}
                  type="text"
                  inputMode="numeric"
                  value={guidedInput}
                  onChange={(e) => setGuidedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleGuidedCheck();
                  }}
                  placeholder="Type answer"
                  aria-label="Guided step answer"
                  className="min-h-[44px] w-32 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-base font-black tabular-nums text-[var(--ink)] focus:border-amber-700"
                />
                <button
                  type="button"
                  onClick={handleGuidedCheck}
                  className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                >
                  Check
                </button>
                <button
                  type="button"
                  aria-pressed={guidedShowHint}
                  onClick={() => {
                    playSound('click');
                    setGuidedShowHint((v) => !v);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3 text-xs font-extrabold text-indigo-950 hover:bg-indigo-100"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {guidedShowHint ? 'Hide Step' : 'Show Step'}
                </button>
              </div>
            )}

            {guidedShowHint && !guidedDone && (
              <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3 py-2 text-xs font-bold text-indigo-950">
                {guidedStep === 1
                  ? view === 'array'
                    ? 'Step tip: Count the horizontal rows from top to bottom in the array.'
                    : view === 'groups'
                      ? `Step tip: Count the separate ${baseProblem.containerLabel} in the picture.`
                      : `Step tip: Count the separate ${baseProblem.containerLabel} and horizontal rows in the picture.`
                  : guidedStep === 2
                    ? view === 'array'
                      ? 'Step tip: Count the tiles across just the first highlighted row.'
                      : view === 'groups'
                        ? `Step tip: Count the dots inside just the first highlighted ${EQUAL_GROUPS_THEMES[theme].containerSingular}.`
                        : `Step tip: Count the dots in the first highlighted ${EQUAL_GROUPS_THEMES[theme].containerSingular} and tiles across the first row.`
                    : `Step tip: Skip-count by ${baseProblem.size}: ${baseProblem.skipCounts.slice(0, -1).join(', ')}, ?`}
              </div>
            )}

            {guidedFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
                  guidedFeedback.kind === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
                }`}
              >
                <div className="flex items-start gap-2">
                  {guidedFeedback.kind === 'ok' && (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  )}
                  <span>{guidedFeedback.text}</span>
                </div>
                <SpeakButton text={guidedFeedback.text} />
              </div>
            )}
          </div>
        )}

        {mode === 'sprint' && (
          <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
            <div className="mb-1 text-[11px] font-black uppercase tracking-wide text-amber-900">
              {sprintProblem.questionKind === 'story'
                ? 'Story Problem'
                : sprintProblem.questionKind === 'array'
                  ? 'Array Fluency'
                  : 'Equal Groups Fluency'}
            </div>
            <div className="mb-3 text-base font-extrabold text-[var(--ink)] @min-[640px]:text-lg">
              {sprintProblem.questionKind === 'story'
                ? sprintProblem.storyPrompt
                : sprintProblem.questionKind === 'array'
                  ? `How many tiles are in ${activeSprintBase.groups} rows of ${activeSprintBase.size}?`
                  : `${activeSprintBase.groups} equal ${activeSprintBase.containerLabel} of ${activeSprintBase.size} ${activeSprintBase.itemLabel} — what is ${activeSprintBase.groups} × ${activeSprintBase.size}?`}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!sprintSolved ? (
                <>
                  <input
                    ref={sprintInputRef}
                    type="text"
                    inputMode="numeric"
                    value={sprintInput}
                    onChange={(e) => setSprintInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSprintCheck();
                    }}
                    placeholder="Product"
                    aria-label="Sprint answer"
                    className="min-h-[44px] w-32 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-base font-black tabular-nums text-[var(--ink)] focus:border-amber-700"
                  />
                  <button
                    type="button"
                    onClick={handleSprintCheck}
                    className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                  >
                    Check
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleNextSprintProblem}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-800 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-slate-700"
                >
                  <Dices className="h-4 w-4" />
                  Next Sprint Problem
                </button>
              )}
            </div>

            {sprintFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
                  sprintFeedback.kind === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
                }`}
              >
                <div className="flex items-start gap-2">
                  {sprintFeedback.kind === 'ok' && (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  )}
                  <span>{sprintFeedback.text}</span>
                </div>
                <SpeakButton text={sprintFeedback.text} />
              </div>
            )}
          </div>
        )}

        {/* Skip-Count Jump Strip */}
        <div className="mb-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wide text-indigo-900">
              Skip-Count by{' '}
              {mode === 'guided' && !guidedDone && guidedStep <= 2 ? '?' : visualProblem.size}:
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {visualProblem.skipCounts.map((val, idx) => {
                const stepNum = idx + 1;
                const active = stepNum <= visualHighlight;
                const showNumber = visualShowProduct || active || mode === 'explore';
                return (
                  <div key={stepNum} className="inline-flex items-center gap-1">
                    {idx > 0 && (
                      <span className="text-xs font-bold text-indigo-700" aria-hidden="true">
                        →
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={mode !== 'explore'}
                      onClick={() => handleGroupClick(stepNum)}
                      aria-label={
                        showNumber
                          ? `Skip count step ${stepNum}: ${val}`
                          : `Skip count step ${stepNum}: hidden`
                      }
                      className={`min-h-[44px] min-w-[44px] rounded-lg border px-2 py-1 text-xs font-black tabular-nums transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-2xs'
                          : showNumber
                            ? 'border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-100'
                            : 'border-dashed border-indigo-300 bg-white/70 text-indigo-800'
                      }`}
                    >
                      {showNumber ? val : '?'}
                    </button>
                  </div>
                );
              })}
            </div>
            {mode === 'explore' && exploreHighlight > 0 && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setExploreHighlight(0);
                }}
                className="ml-auto min-h-[44px] rounded-lg border border-indigo-200 bg-white px-3 py-1 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Visual boards */}
        <div
          className={`grid min-w-0 gap-3 ${
            view === 'both' ? 'grid-cols-1 @min-[1024px]:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {(view === 'groups' || view === 'both') && (
            <EqualGroupsCards
              problem={visualProblem}
              theme={visualTheme}
              highlightedGroups={visualHighlight}
              showProduct={visualShowProduct}
              hideGroupCount={mode === 'guided' && !guidedDone && guidedStep === 1}
              hideGroupSize={mode === 'guided' && !guidedDone && guidedStep <= 2}
              interactive={mode === 'explore'}
              onGroupClick={handleGroupClick}
            />
          )}

          {(view === 'array' || view === 'both') && (
            <TileArrayBoard
              problem={visualProblem}
              highlightedRows={visualHighlight}
              isFlipped={mode === 'sprint' ? sprintFlipped : mode === 'demo' ? currentDemoStep.showArrayFlip : isFlipped}
              onFlip={handleFlip}
              showProduct={visualShowProduct}
              hideGroupCount={mode === 'guided' && !guidedDone && guidedStep === 1}
              hideGroupSize={mode === 'guided' && !guidedDone && guidedStep <= 2}
              interactive={mode === 'explore'}
              onRowClick={handleGroupClick}
            />
          )}
        </div>
      </section>

      {printOverlay}
    </main>
  );
}
