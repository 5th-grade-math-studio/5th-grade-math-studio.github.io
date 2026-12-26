import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CircleDot,
  HelpCircle,
  KeyRound,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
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
  buildGraphDemoSteps,
  buildGraphQuestion,
  clampIconCount,
  cloneDataset,
  CURATED_GRAPH_DEMOS,
  generateScaledGraphSprintItem,
  getCategoryIconSum,
  getCategoryValue,
  getDatasetById,
  getDatasetTotal,
  getScaledGraphFeedback,
  GRAPH_SCALES,
  SCALED_GRAPH_DATASETS,
  validateCustomGraphDemo,
  type CategoryRole,
  type GraphQuestionKind,
  type GraphScale,
  type GraphViewMode,
  type ScaledGraphDataset,
  type ScaledGraphSprintItem,
} from '../../math/g3ScaledGraphs.ts';
import { buildG3ScaledGraphsWorksheet } from './worksheet.ts';

interface ScaledGraphsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Scale Key', swatchClass: 'role-amber' },
  { label: 'Category A', swatchClass: 'role-slate' },
  { label: 'Category B', swatchClass: 'role-emerald' },
  { label: 'Category C', swatchClass: 'role-indigo' },
];

const THEME_SHORT_LABELS: Record<string, string> = {
  fruit: 'Favorite Fruit',
  pets: 'Class Pets',
  books: 'Books Read',
  trips: 'Field Trip Votes',
};

const ROLE_SVG_COLORS: Record<
  CategoryRole,
  { fill: string; softFill: string; stroke: string; text: string }
> = {
  slate: { fill: '#64748b', softFill: '#eef2f6', stroke: '#475569', text: '#1e293b' },
  amber: { fill: '#f59e0b', softFill: '#fef3c7', stroke: '#b45309', text: '#92400e' },
  emerald: { fill: '#10b981', softFill: '#d1fae5', stroke: '#047857', text: '#065f46' },
  indigo: { fill: '#6366f1', softFill: '#e0e7ff', stroke: '#4338ca', text: '#3730a3' },
};

const ROLE_BADGE_CLASS: Record<CategoryRole, string> = {
  slate: 'role-slate',
  amber: 'role-amber',
  emerald: 'role-emerald',
  indigo: 'role-indigo',
};

function parseView(raw?: string): GraphViewMode {
  return raw === 'bar' ? 'bar' : 'picture';
}

function parseScale(raw?: string): GraphScale | undefined {
  if (raw === '2') return 2;
  if (raw === '5') return 5;
  if (raw === '10') return 10;
  return undefined;
}

interface ChartProps {
  dataset: ScaledGraphDataset;
  graphType: GraphViewMode;
  focusIds: string[];
  showValues: boolean;
  showMultiplyBadge?: boolean;
  showKeyPulse?: boolean;
}

function ScaledGraphSvg({
  dataset,
  graphType,
  focusIds,
  showValues,
  showMultiplyBadge = false,
  showKeyPulse = false,
}: ChartProps) {
  const hasFocus = focusIds.length > 0;
  const maxIcons = 8;

  if (graphType === 'picture') {
    const startX = 148;
    const stepX = 52;
    const firstRowY = 92;
    const rowStepY = 50;
    const valueColX = 590;

    return (
      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg
          viewBox="0 0 640 300"
          role="img"
          aria-label={`${dataset.title} picture graph with scale 1 dot equals ${dataset.scale} ${dataset.unitWord}`}
          className="block h-auto w-full min-w-[500px] max-w-[640px] shrink-0 select-none"
        >
        <rect
          x="6"
          y="6"
          width="628"
          height="288"
          rx="16"
          fill="#fffdf9"
          stroke={showKeyPulse ? '#f59e0b' : '#dfd7cb'}
          strokeWidth={showKeyPulse ? 2.5 : 1.5}
        />

        {/* Title */}
        <text
          x="320"
          y="36"
          textAnchor="middle"
          fill="#1e293b"
          fontSize="18"
          fontWeight="800"
        >
          {dataset.title}
        </text>

        {/* Subtle column guides 1..8 */}
        {Array.from({ length: maxIcons }, (_, idx) => {
          const cx = startX + idx * stepX;
          return (
            <g key={idx}>
              <line
                x1={cx}
                y1="58"
                x2={cx}
                y2="274"
                stroke="#ede7dc"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={cx}
                y="56"
                textAnchor="middle"
                fill="#475569"
                fontSize="12"
                fontWeight="700"
              >
                {idx + 1}
              </text>
            </g>
          );
        })}

        <text
          x={valueColX}
          y="56"
          textAnchor="middle"
          fill="#64748b"
          fontSize="12"
          fontWeight="800"
        >
          {showValues ? 'VALUE' : 'CHECK'}
        </text>

        {/* Rows */}
        {dataset.categories.map((cat, rowIdx) => {
          const cy = firstRowY + rowIdx * rowStepY;
          const colors = ROLE_SVG_COLORS[cat.role];
          const isFocused = hasFocus && focusIds.includes(cat.id);
          const dimOpacity = hasFocus && !isFocused ? 0.34 : 1;
          const val = getCategoryValue(cat, dataset.scale);

          return (
            <g key={cat.id} opacity={dimOpacity}>
              <rect
                x="18"
                y={cy - 21}
                width="604"
                height="42"
                rx="10"
                fill={isFocused ? colors.softFill : '#f8f5ef'}
                stroke={isFocused ? colors.stroke : '#e6dfd3'}
                strokeWidth={isFocused ? 2.5 : 1}
              />

              {/* Category label */}
              <text
                x="34"
                y={cy + 5}
                textAnchor="start"
                fill={colors.text}
                fontSize="15"
                fontWeight="800"
              >
                {cat.label}
              </text>

              {/* Picture tokens */}
              {Array.from({ length: cat.iconCount }, (_, i) => {
                const cx = startX + i * stepX;
                return (
                  <g key={i}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="14"
                      fill={colors.fill}
                      stroke={colors.stroke}
                      strokeWidth="1.5"
                    />
                    <circle cx={cx} cy={cy} r="5.5" fill="#ffffff" opacity="0.88" />
                  </g>
                );
              })}

              {/* Right-hand value badge */}
              <rect
                x={valueColX - 30}
                y={cy - 14}
                width="60"
                height="28"
                rx="8"
                fill={showValues ? '#ffffff' : '#f1f5f9'}
                stroke={isFocused ? colors.stroke : '#cbd5e1'}
                strokeWidth="1.25"
              />
              <text
                x={valueColX}
                y={cy + 5}
                textAnchor="middle"
                fill={showValues ? colors.text : '#64748b'}
                fontSize={showMultiplyBadge && isFocused ? '12' : '14'}
                fontWeight="800"
              >
                {showValues
                  ? showMultiplyBadge && isFocused
                    ? `${cat.iconCount}×${dataset.scale}=${val}`
                    : `${val}`
                  : '?'}
              </text>
            </g>
          );
        })}

        {/* Bottom inline scale reminder */}
        <text
          x="320"
          y="286"
          textAnchor="middle"
          fill={showKeyPulse ? '#b45309' : '#64748b'}
          fontSize="12.5"
          fontWeight="800"
        >
          {`Each dot = ${dataset.scale} ${dataset.unitWord}`}
        </text>
      </svg>
      </div>
    );
  }

  // Bar Graph view
  const chartLeft = 80;
  const chartRight = 602;
  const chartTop = 58;
  const chartBottom = 236;
  const chartWidth = chartRight - chartLeft;
  const chartHeight = chartBottom - chartTop;
  const stepY = chartHeight / maxIcons;
  const slotWidth = chartWidth / dataset.categories.length;
  const barWidth = Math.min(82, slotWidth - 36);

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        viewBox="0 0 640 300"
        role="img"
        aria-label={`${dataset.title} bar graph with scale steps of ${dataset.scale} ${dataset.unitWord}`}
        className="block h-auto w-full min-w-[500px] max-w-[640px] shrink-0 select-none"
      >
      <rect
        x="6"
        y="6"
        width="628"
        height="288"
        rx="16"
        fill="#fffdf9"
        stroke={showKeyPulse ? '#f59e0b' : '#dfd7cb'}
        strokeWidth={showKeyPulse ? 2.5 : 1.5}
      />

      {/* Title */}
      <text x="320" y="34" textAnchor="middle" fill="#1e293b" fontSize="18" fontWeight="800">
        {dataset.title}
      </text>

      {/* Y-axis unit label */}
      <text
        x="24"
        y="148"
        textAnchor="middle"
        fill="#64748b"
        fontSize="12"
        fontWeight="800"
        transform="rotate(-90 24 148)"
      >
        {dataset.unitWord.toUpperCase()}
      </text>

      {/* Horizontal gridlines 0..8 */}
      {Array.from({ length: maxIcons + 1 }, (_, tick) => {
        const y = chartBottom - tick * stepY;
        const tickValue = tick * dataset.scale;
        const isZero = tick === 0;
        return (
          <g key={tick}>
            <line
              x1={chartLeft}
              y1={y}
              x2={chartRight}
              y2={y}
              stroke={isZero ? '#475569' : '#e2dcd0'}
              strokeWidth={isZero ? 2 : 1.2}
              strokeDasharray={isZero ? undefined : '4 4'}
            />
            <text
              x={chartLeft - 10}
              y={y + 4}
              textAnchor="end"
              fill={showKeyPulse && tick === 1 ? '#b45309' : '#475569'}
              fontSize="12"
              fontWeight={showKeyPulse && tick === 1 ? '900' : '700'}
            >
              {tickValue}
            </text>
          </g>
        );
      })}

      {/* Left axis spine */}
      <line
        x1={chartLeft}
        y1={chartTop}
        x2={chartLeft}
        y2={chartBottom}
        stroke="#475569"
        strokeWidth="2"
      />

      {/* Bars */}
      {dataset.categories.map((cat, idx) => {
        const colors = ROLE_SVG_COLORS[cat.role];
        const isFocused = hasFocus && focusIds.includes(cat.id);
        const dimOpacity = hasFocus && !isFocused ? 0.34 : 1;
        const barHeight = cat.iconCount * stepY;
        const barX = chartLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
        const barY = chartBottom - barHeight;
        const val = getCategoryValue(cat, dataset.scale);
        const labelX = barX + barWidth / 2;

        return (
          <g key={cat.id} opacity={dimOpacity}>
            {/* Bar rectangle */}
            <rect
              x={barX}
              y={barY}
              width={barWidth}
              height={barHeight}
              rx="8"
              fill={colors.fill}
              stroke={isFocused ? '#1e293b' : colors.stroke}
              strokeWidth={isFocused ? 3 : 1.5}
            />

            {/* Step tick marks inside the bar so students can visually count scaled units */}
            {Array.from({ length: cat.iconCount - 1 }, (_, stepIdx) => {
              const lineY = chartBottom - (stepIdx + 1) * stepY;
              return (
                <line
                  key={stepIdx}
                  x1={barX + 6}
                  y1={lineY}
                  x2={barX + barWidth - 6}
                  y2={lineY}
                  stroke="#ffffff"
                  strokeWidth="1.25"
                  opacity="0.65"
                />
              );
            })}

            {/* Top value callout */}
            {showValues ? (
              <text
                x={labelX}
                y={barY - 6}
                textAnchor="middle"
                fill={colors.text}
                fontSize={showMultiplyBadge && isFocused ? '12' : '13'}
                fontWeight="800"
              >
                {showMultiplyBadge && isFocused
                  ? `${cat.iconCount}×${dataset.scale}=${val}`
                  : `${val}`}
              </text>
            ) : isFocused ? (
              <text
                x={labelX}
                y={barY - 6}
                textAnchor="middle"
                fill={colors.stroke}
                fontSize="13"
                fontWeight="900"
              >
                ?
              </text>
            ) : null}

            {/* X-axis category label */}
            <text
              x={labelX}
              y={chartBottom + 24}
              textAnchor="middle"
              fill={colors.text}
              fontSize="14"
              fontWeight="800"
            >
              {cat.label}
            </text>
          </g>
        );
      })}

      {/* Bottom scale note */}
      <text
        x="320"
        y="286"
        textAnchor="middle"
        fill={showKeyPulse ? '#b45309' : '#64748b'}
        fontSize="12.5"
        fontWeight="800"
      >
        {`Each grid step = ${dataset.scale} ${dataset.unitWord}`}
      </text>
    </svg>
    </div>
  );
}

interface ScaleKeyBadgeProps {
  scale: GraphScale;
  unitWord: string;
  graphType: GraphViewMode;
  highlight?: boolean;
}

function ScaleKeyBadge({ scale, unitWord, graphType, highlight = false }: ScaleKeyBadgeProps) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold transition @min-[640px]:text-sm ${
        highlight
          ? 'border-amber-500 bg-amber-100 text-amber-950 ring-4 ring-amber-200/80 shadow-sm'
          : 'border-amber-400 bg-amber-50 text-amber-950 shadow-2xs'
      }`}
    >
      <KeyRound className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
      <span className="uppercase tracking-wide text-amber-800">Key:</span>
      {graphType === 'picture' ? (
        <span className="inline-flex items-center gap-1.5">
          <span>Each</span>
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 rounded-full border-2 border-amber-700 bg-amber-500"
          />
          <span className="tabular-nums">= {scale} {unitWord}</span>
        </span>
      ) : (
        <span className="tabular-nums">Each grid step = {scale} {unitWord}</span>
      )}
    </div>
  );
}

export function ScaledGraphsStudio({ params, updateParams }: ScaledGraphsStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  const [graphType, setGraphType] = useState<GraphViewMode>(() => parseView(params.view));
  const [themeId, setThemeId] = useState<string>(() => getDatasetById(params.theme).id);
  const [scale, setScale] = useState<GraphScale>(() => {
    const parsed = parseScale(params.scale);
    if (parsed) return parsed;
    return getDatasetById(params.theme).scale;
  });

  // Editable explore dataset (initialized from selected theme & scale)
  const [exploreDataset, setExploreDataset] = useState<ScaledGraphDataset>(() =>
    cloneDataset(getDatasetById(params.theme), parseScale(params.scale))
  );

  // Demo state + custom graph loader
  const [demoIdx, setDemoIdx] = useState(0);
  const [customDemo, setCustomDemo] = useState<{
    dataset: ScaledGraphDataset;
    graphType: GraphViewMode;
    kind: GraphQuestionKind;
    catAIdx: number;
    catBIdx?: number;
  } | null>(null);
  const [draftScale, setDraftScale] = useState<GraphScale>(5);
  const [draftGraphType, setDraftGraphType] = useState<GraphViewMode>('picture');
  const [draftKind, setDraftKind] = useState<GraphQuestionKind>('read');
  const [draftCounts, setDraftCounts] = useState<[string, string, string, string]>(['6', '4', '7', '3']);
  const [draftCatAIdx, setDraftCatAIdx] = useState<number>(0);
  const [draftCatBIdx, setDraftCatBIdx] = useState<number>(1);
  const [customDemoError, setCustomDemoError] = useState<string | null>(null);

  // Guided state (3-step scaffold: 1 = scale key, 2 = icon count, 3 = final scaled answer)
  const [guidedItem, setGuidedItem] = useState<ScaledGraphSprintItem>(() =>
    generateScaledGraphSprintItem()
  );
  const [guidedStage, setGuidedStage] = useState<1 | 2 | 3>(1);
  const [guidedScaleInput, setGuidedScaleInput] = useState('');
  const [guidedCountInput, setGuidedCountInput] = useState('');
  const [guidedAnswerInput, setGuidedAnswerInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [guidedSolved, setGuidedSolved] = useState(false);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintItem, setSprintItem] = useState<ScaledGraphSprintItem>(() =>
    generateScaledGraphSprintItem()
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);

  const guidedInputRef = useRef<HTMLInputElement | null>(null);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Active demo objects
  const activeDemo = CURATED_GRAPH_DEMOS[demoIdx % CURATED_GRAPH_DEMOS.length];
  const customBaseDataset = useMemo(
    () => getDatasetById(activeDemo.datasetId),
    [activeDemo.datasetId]
  );
  const demoDataset = useMemo(
    () =>
      customDemo
        ? customDemo.dataset
        : cloneDataset(getDatasetById(activeDemo.datasetId), activeDemo.scale),
    [customDemo, activeDemo]
  );
  const demoGraphType: GraphViewMode = customDemo ? customDemo.graphType : activeDemo.graphType;
  const demoQuestion = useMemo(
    () =>
      customDemo
        ? buildGraphQuestion(
            demoDataset,
            customDemo.kind,
            customDemo.catAIdx,
            customDemo.catBIdx,
            demoGraphType
          )
        : buildGraphQuestion(
            demoDataset,
            activeDemo.kind,
            activeDemo.catAIdx,
            activeDemo.catBIdx,
            demoGraphType
          ),
    [demoDataset, customDemo, activeDemo, demoGraphType]
  );
  const demoSteps = useMemo(
    () => buildGraphDemoSteps(demoDataset, demoQuestion, demoGraphType),
    [demoDataset, demoQuestion, demoGraphType]
  );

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
    buildWorksheet: buildG3ScaledGraphsWorksheet,
    defaultMode: 'explore',
    demoStepCount: demoSteps.length,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  // Sync URL hash parameters
  const syncParams = useCallback(
    (nextView: GraphViewMode, nextScale: GraphScale, nextTheme: string) => {
      updateParams({
        view: nextView,
        scale: String(nextScale),
        theme: nextTheme,
      });
    },
    [updateParams]
  );

  const handleModeChange = (nextMode: typeof mode) => {
    setMode(nextMode, {
      view: graphType,
      scale: String(scale),
      theme: themeId,
    });
  };

  const handleViewChange = (nextView: GraphViewMode) => {
    playSound('click');
    setGraphType(nextView);
    syncParams(nextView, scale, themeId);
  };

  const handleThemeChange = (nextThemeId: string) => {
    playSound('click');
    const template = getDatasetById(nextThemeId);
    setThemeId(template.id);
    setScale(template.scale);
    setExploreDataset(cloneDataset(template, template.scale));
    syncParams(graphType, template.scale, template.id);
  };

  const handleScaleChange = (nextScale: GraphScale) => {
    playSound('click');
    setScale(nextScale);
    setExploreDataset((prev) => ({ ...prev, scale: nextScale }));
    syncParams(graphType, nextScale, themeId);
  };

  const adjustExploreCategory = (catId: string, delta: number) => {
    playSound('click');
    setExploreDataset((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.id === catId ? { ...cat, iconCount: clampIconCount(cat.iconCount + delta) } : cat
      ),
    }));
  };

  const resetExploreDataset = () => {
    playSound('click');
    const template = getDatasetById(themeId);
    setExploreDataset(cloneDataset(template, scale));
  };

  const handleLoadCustomDemo = () => {
    const res = validateCustomGraphDemo({
      rawCounts: draftCounts,
      scale: draftScale,
      graphType: draftGraphType,
      kind: draftKind,
      catAIdx: draftCatAIdx,
      catBIdx: draftKind === 'compare' ? draftCatBIdx : undefined,
      categoryLabels: customBaseDataset.categories.map((c) => c.label),
    });
    if (!res.valid) {
      playSound('nudge');
      setCustomDemoError(res.error);
      return;
    }
    playSound('click');
    setCustomDemoError(null);
    const nextDataset: ScaledGraphDataset = {
      ...customBaseDataset,
      scale: res.scale,
      categories: customBaseDataset.categories.map((cat, idx) => ({
        ...cat,
        iconCount: res.counts[idx],
      })),
    };
    setCustomDemo({
      dataset: nextDataset,
      graphType: res.graphType,
      kind: res.kind,
      catAIdx: res.catAIdx,
      catBIdx: res.catBIdx,
    });
    resetDemo();
  };

  // Guided handlers
  const loadNextGuided = useCallback(() => {
    playSound('click');
    const next = generateScaledGraphSprintItem();
    setGuidedItem(next);
    setGuidedStage(1);
    setGuidedScaleInput('');
    setGuidedCountInput('');
    setGuidedAnswerInput('');
    setGuidedFeedback(null);
    setGuidedSolved(false);
  }, [playSound]);

  const checkGuidedStage = useCallback(() => {
    if (guidedSolved) return;

    if (guidedStage === 1) {
      const val = Number.parseInt(guidedScaleInput.trim(), 10);
      if (val === guidedItem.dataset.scale) {
        playSound('correct');
        setGuidedFeedback({
          ok: true,
          message: `Great start! Each ${guidedItem.graphType === 'picture' ? 'dot' : 'grid step'} equals ${guidedItem.dataset.scale} ${guidedItem.dataset.unitWord}.`,
        });
        setGuidedStage(2);
      } else {
        playSound('nudge');
        setGuidedFeedback({
          ok: false,
          message: `Look at the amber Scale Key badge above the graph. What number is each ${guidedItem.graphType === 'picture' ? 'dot' : 'grid step'} worth?`,
        });
      }
      return;
    }

    if (guidedStage === 2) {
      const val = Number.parseInt(guidedCountInput.trim(), 10);
      if (val === guidedItem.question.iconCountAnswer) {
        playSound('correct');
        setGuidedFeedback({
          ok: true,
          message: `Nice counting! Now multiply ${val} × ${guidedItem.dataset.scale} for the final scaled answer.`,
        });
        setGuidedStage(3);
      } else {
        playSound('nudge');
        const verb =
          guidedItem.question.kind === 'compare'
            ? 'subtract the smaller count from the larger count'
            : guidedItem.question.kind === 'total'
              ? `add the highlighted ${guidedItem.graphType === 'picture' ? 'symbol' : 'grid step'} counts together`
              : `count the highlighted ${guidedItem.graphType === 'picture' ? 'symbols' : 'grid steps'}`;
        setGuidedFeedback({
          ok: false,
          message: `Check the highlighted categories and ${verb} (before multiplying by ${guidedItem.dataset.scale}).`,
        });
      }
      return;
    }

    // Stage 3: final answer check
    const fb = getScaledGraphFeedback(
      guidedAnswerInput,
      guidedItem.question,
      guidedItem.dataset.scale,
      guidedItem.graphType
    );
    if (fb.ok) {
      playSound('complete');
      setGuidedSolved(true);
      setGuidedFeedback({ ok: true, message: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ ok: false, message: fb.message });
    }
  }, [
    guidedSolved,
    guidedStage,
    guidedScaleInput,
    guidedCountInput,
    guidedAnswerInput,
    guidedItem,
    playSound,
  ]);

  const showGuidedHintStep = () => {
    playSound('step');
    if (guidedStage === 1) {
      setGuidedScaleInput(String(guidedItem.dataset.scale));
      setGuidedFeedback({
        ok: true,
        message: `Scale Key filled in: ${guidedItem.dataset.scale}. Now click Check Step ${guidedStage} or type Step 2.`,
      });
    } else if (guidedStage === 2) {
      setGuidedCountInput(String(guidedItem.question.iconCountAnswer));
      setGuidedFeedback({
        ok: true,
        message: `${guidedItem.graphType === 'picture' ? 'Symbol' : 'Grid step'} count filled in: ${guidedItem.question.iconCountAnswer}. Now multiply by ${guidedItem.dataset.scale}!`,
      });
    } else {
      setGuidedAnswerInput(String(guidedItem.question.answer));
      setGuidedSolved(true);
      setGuidedFeedback({
        ok: true,
        message: guidedItem.question.explanation,
      });
    }
  };

  // Sprint handlers
  const loadNextSprint = useCallback(() => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintItem((prev) => generateScaledGraphSprintItem(Math.random, prev.key));
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
  }, [playSound]);

  const checkSprintAnswer = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb = getScaledGraphFeedback(
      sprintInput,
      sprintItem.question,
      sprintItem.dataset.scale,
      sprintItem.graphType
    );
    if (fb.ok) {
      sprintCheckLockRef.current = true;
      playSound('correct');
      setSprintSolved(true);
      setSprintFeedback({ ok: true, message: fb.message });
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      playSound('nudge');
      setSprintFeedback({ ok: false, message: fb.message });
      if (fb.kind !== 'invalid') {
        setSprintStats((prev) => ({
          ...prev,
          streak: 0,
          attempts: prev.attempts + 1,
        }));
      }
    }
  }, [sprintSolved, sprintInput, sprintItem, playSound]);

  // Wire on-screen keypad handler for Guided & Sprint inputs
  useEffect(() => {
    if (mode === 'guided' && !guidedSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        const updateField = (updater: (prev: string) => string) => {
          if (guidedStage === 1) setGuidedScaleInput(updater);
          else if (guidedStage === 2) setGuidedCountInput(updater);
          else setGuidedAnswerInput(updater);
        };
        if (key === 'ENTER') {
          checkGuidedStage();
        } else if (key === 'BACKSPACE') {
          updateField((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          updateField(() => '');
        } else if (key !== '.') {
          updateField((v) => (v.length < 4 ? v + key : v));
        }
      };
      return;
    }

    if (mode === 'sprint' && !sprintSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') {
          checkSprintAnswer();
        } else if (key === 'BACKSPACE') {
          setSprintInput((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          setSprintInput('');
        } else if (key !== '.') {
          setSprintInput((v) => (v.length < 4 ? v + key : v));
        }
      };
      return;
    }

    keypadActionRef.current = null;
  }, [mode, guidedStage, guidedSolved, sprintSolved, checkGuidedStage, checkSprintAnswer]);

  // Keep Read Aloud active text updated
  useEffect(() => {
    if (mode === 'demo') {
      setActiveSpeechText(
        `${demoQuestion.prompt} Step ${currentDemoStep.stepNumber}: ${currentDemoStep.title}. ${currentDemoStep.narration}`
      );
    } else if (mode === 'guided') {
      setActiveSpeechText(
        guidedFeedback?.message ??
          `${guidedItem.dataset.title}. Scale key: each ${guidedItem.graphType === 'picture' ? 'dot' : 'grid step'} equals ${guidedItem.dataset.scale} ${guidedItem.dataset.unitWord}. ${guidedItem.question.prompt}`
      );
    } else if (mode === 'sprint') {
      setActiveSpeechText(
        sprintFeedback?.message ??
          `${sprintItem.dataset.title}. Scale key: each ${sprintItem.graphType === 'picture' ? 'dot' : 'grid step'} equals ${sprintItem.dataset.scale} ${sprintItem.dataset.unitWord}. ${sprintItem.question.prompt}`
      );
    } else {
      setActiveSpeechText(
        `${exploreDataset.title}. Each ${graphType === 'picture' ? 'dot' : 'grid step'} equals ${exploreDataset.scale} ${exploreDataset.unitWord}. Total is ${getDatasetTotal(exploreDataset)} ${exploreDataset.unitWord}.`
      );
    }
  }, [
    mode,
    demoQuestion,
    currentDemoStep,
    guidedItem,
    guidedFeedback,
    sprintItem,
    sprintFeedback,
    exploreDataset,
    graphType,
    setActiveSpeechText,
  ]);

  const exploreTotal = getDatasetTotal(exploreDataset);
  const exploreIconSum = getCategoryIconSum(exploreDataset);

  const storyProblem = useMemo(() => {
    const activeDataset =
      mode === 'demo'
        ? demoDataset
        : mode === 'guided'
          ? guidedItem.dataset
          : mode === 'sprint'
            ? sprintItem.dataset
            : exploreDataset;
    const targetIds =
      mode === 'demo'
        ? demoQuestion.targetIds
        : mode === 'guided'
          ? guidedItem.question.targetIds
          : mode === 'sprint'
            ? sprintItem.question.targetIds
            : [];
    const activeCat =
      activeDataset.categories.find((c) => targetIds.includes(c.id)) ?? activeDataset.categories[0];

    return buildWordProblem({
      kind: 'g3-scaled-graphs',
      title: activeDataset.title,
      scale: activeDataset.scale,
      categoryLabel: activeCat.label,
      iconCount: activeCat.iconCount,
      unitWord: activeDataset.unitWord,
    });
  }, [mode, demoDataset, demoQuestion.targetIds, guidedItem, sprintItem, exploreDataset]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-900">
            <span>Grade 3 · Unit 1B · 3.MD.B.3</span>
          </div>
          <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
            Scaled Picture &amp; Bar Graphs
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
          title="How to Read Scaled Graphs"
          steps={[
            {
              label: 'Check the Scale Key',
              detail: 'Look at the amber key first to see what each dot or grid step is worth (2, 5, or 10).',
              roleClass: 'role-amber',
            },
            {
              label: 'Count Symbols or Steps',
              detail: 'Count the dots in a row or follow the top of the bar straight across to the axis.',
              roleClass: 'role-slate',
            },
            {
              label: 'Multiply to Solve',
              detail: 'Multiply the count by the scale key. Subtract for "how many more," or add for "altogether."',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Counting 1 dot or 1 bar step as 1 instead of multiplying by the scale key (×2, ×5, or ×10)!"
        />
        <StoryContextCard className="mb-3" problem={storyProblem} />
      </div>

      {/* EXPLORE MODE */}
      {mode === 'explore' && (
        <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
          {/* Controls Row */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {/* Theme Chips */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Graph themes">
              {SCALED_GRAPH_DATASETS.map((ds) => {
                const active = ds.id === themeId;
                return (
                  <button
                    key={ds.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleThemeChange(ds.id)}
                    className={`min-h-[44px] rounded-xl border-[1.5px] px-3 py-1.5 text-xs font-extrabold transition @min-[640px]:text-sm ${
                      active
                        ? 'border-amber-700 bg-amber-700 text-white shadow-xs hover:bg-amber-800'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:border-amber-400 hover:bg-amber-50 hover:text-amber-950'
                    }`}
                  >
                    {THEME_SHORT_LABELS[ds.id] ?? ds.title}
                  </button>
                );
              })}
            </div>

            {/* Graph Type Switcher */}
            <div
              className="inline-flex rounded-xl border-[1.5px] border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
              role="group"
              aria-label="Graph view mode"
            >
              <button
                type="button"
                aria-pressed={graphType === 'picture'}
                onClick={() => handleViewChange('picture')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition @min-[640px]:text-sm ${
                  graphType === 'picture'
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <CircleDot className="h-4 w-4" aria-hidden="true" />
                <span>Picture Graph</span>
              </button>
              <button
                type="button"
                aria-pressed={graphType === 'bar'}
                onClick={() => handleViewChange('bar')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition @min-[640px]:text-sm ${
                  graphType === 'bar'
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                <span>Bar Graph</span>
              </button>
            </div>
          </div>

          {/* Scale Key & Multiplier Strip */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
            <ScaleKeyBadge
              scale={exploreDataset.scale}
              unitWord={exploreDataset.unitWord}
              graphType={graphType}
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Scale:
              </span>
              {GRAPH_SCALES.map((s) => {
                const active = scale === s;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleScaleChange(s)}
                    className={`min-h-[44px] min-w-[52px] tabular-nums rounded-xl border-[1.5px] px-3 py-1.5 text-sm font-black transition ${
                      active
                        ? 'border-amber-700 bg-amber-700 text-white shadow-xs hover:bg-amber-800'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:border-amber-400 hover:bg-amber-50'
                    }`}
                  >
                    ×{s}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={resetExploreDataset}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] transition hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* SVG Graph */}
          <div className="mb-4 overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white p-2 @min-[640px]:p-3">
            <ScaledGraphSvg
              dataset={exploreDataset}
              graphType={graphType}
              focusIds={[]}
              showValues={true}
            />
          </div>

          {/* Category Builders */}
          <div className="grid gap-2.5 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-4">
            {exploreDataset.categories.map((cat) => {
              const catVal = getCategoryValue(cat, exploreDataset.scale);
              return (
                <div
                  key={cat.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-3 ${ROLE_BADGE_CLASS[cat.role]}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black">{cat.label}</span>
                    <span className="tabular-nums rounded-lg bg-white/80 px-2 py-0.5 text-sm font-black">
                      {catVal}
                    </span>
                  </div>
                  <div className="mt-1 tabular-nums text-[11px] font-bold opacity-85">
                    {cat.iconCount}{' '}
                    {graphType === 'picture'
                      ? cat.iconCount === 1
                        ? 'symbol'
                        : 'symbols'
                      : cat.iconCount === 1
                        ? 'grid step'
                        : 'grid steps'}{' '}
                    × {exploreDataset.scale} = {catVal}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={cat.iconCount <= 1}
                      aria-label={`Remove one ${graphType === 'bar' ? 'grid step' : 'symbol'} from ${cat.label}`}
                      onClick={() => adjustExploreCategory(cat.id, -1)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-current/25 bg-white/90 text-[var(--ink)] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="tabular-nums text-lg font-black">{cat.iconCount}</span>
                    <button
                      type="button"
                      disabled={cat.iconCount >= 8}
                      aria-label={`Add one ${graphType === 'bar' ? 'grid step' : 'symbol'} to ${cat.label}`}
                      onClick={() => adjustExploreCategory(cat.id, 1)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-current/25 bg-white/90 text-[var(--ink)] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Total Banner */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3">
            <div className="text-xs font-bold text-emerald-900 @min-[640px]:text-sm">
              Graph Total:{' '}
              <span className="tabular-nums font-black">
                {exploreIconSum}{' '}
                {graphType === 'picture'
                  ? exploreIconSum === 1
                    ? 'symbol'
                    : 'symbols'
                  : exploreIconSum === 1
                    ? 'grid step'
                    : 'grid steps'}{' '}
                × {exploreDataset.scale} = {exploreTotal} {exploreDataset.unitWord}
              </span>
            </div>
            <SpeakButton
              text={`${exploreDataset.title}. Each ${graphType === 'picture' ? 'dot' : 'grid step'} equals ${exploreDataset.scale} ${exploreDataset.unitWord}. Altogether there ${exploreIconSum === 1 ? 'is' : 'are'} ${exploreIconSum} ${
                graphType === 'picture'
                  ? exploreIconSum === 1
                    ? 'symbol'
                    : 'symbols'
                  : exploreIconSum === 1
                    ? 'grid step'
                    : 'grid steps'
              } times ${exploreDataset.scale}, which equals ${exploreTotal} ${exploreDataset.unitWord}.`}
            />
          </div>
        </section>
      )}

      {/* DEMO MODE */}
      {mode === 'demo' && (
        <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
          {/* Demo Presets */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Worked graph examples">
              {CURATED_GRAPH_DEMOS.map((d, idx) => {
                const active = !customDemo && idx === demoIdx;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      playSound('click');
                      setCustomDemo(null);
                      setCustomDemoError(null);
                      setDemoIdx(idx);
                      resetDemo();
                    }}
                    className={`min-h-[44px] rounded-xl border-[1.5px] px-3 py-1.5 text-xs font-extrabold transition @min-[640px]:text-sm ${
                      active
                        ? 'border-amber-700 bg-amber-700 text-white shadow-xs hover:bg-amber-800'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:border-amber-400 hover:bg-amber-50'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>

            <ScaleKeyBadge
              scale={demoDataset.scale}
              unitWord={demoDataset.unitWord}
              graphType={demoGraphType}
              highlight={currentDemoStep.focusKey}
            />
          </div>

          {/* Custom Graph Demo Loader */}
          <div className="mb-4 space-y-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                Custom Graph Demo ({customBaseDataset.title})
              </span>
              {customDemo && (
                <span className="role-emerald rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold">
                  Custom Graph Active
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Scale */}
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Custom graph scale">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Scale:</span>
                {GRAPH_SCALES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={draftScale === s}
                    onClick={() => {
                      playSound('click');
                      setDraftScale(s);
                    }}
                    className={`min-h-[44px] min-w-[44px] tabular-nums rounded-lg border px-2.5 py-1 text-xs font-black transition ${
                      draftScale === s
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    ×{s}
                  </button>
                ))}
              </div>

              {/* Graph Type */}
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Custom graph type">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Type:</span>
                {(
                  [
                    { id: 'picture', label: 'Picture' },
                    { id: 'bar', label: 'Bar' },
                  ] as const
                ).map((gt) => (
                  <button
                    key={gt.id}
                    type="button"
                    aria-pressed={draftGraphType === gt.id}
                    onClick={() => {
                      playSound('click');
                      setDraftGraphType(gt.id);
                    }}
                    className={`min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                      draftGraphType === gt.id
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    {gt.label}
                  </button>
                ))}
              </div>

              {/* Question Kind */}
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Custom question kind">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Question:</span>
                {(
                  [
                    { id: 'read', label: 'Read' },
                    { id: 'compare', label: 'Compare' },
                    { id: 'total', label: 'Total' },
                  ] as const
                ).map((qk) => (
                  <button
                    key={qk.id}
                    type="button"
                    aria-pressed={draftKind === qk.id}
                    onClick={() => {
                      playSound('click');
                      setDraftKind(qk.id);
                    }}
                    className={`min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                      draftKind === qk.id
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    {qk.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Category Count Inputs */}
            <div className="grid gap-2 @min-[640px]:grid-cols-2 @min-[900px]:grid-cols-4">
              {customBaseDataset.categories.map((cat, idx) => (
                <label
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[var(--ink)]"
                >
                  <span>{cat.label} (1–8)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftCounts[idx]}
                    aria-label={`${cat.label} ${draftGraphType === 'bar' ? 'grid step' : 'symbol'} count`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftCounts((prev) => {
                        const next: [string, string, string, string] = [...prev] as [
                          string,
                          string,
                          string,
                          string,
                        ];
                        next[idx] = val;
                        return next;
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleLoadCustomDemo();
                    }}
                    className="tabular-nums min-h-[44px] w-14 rounded-lg border border-amber-300 bg-white px-2 text-center text-sm font-black text-[var(--ink)]"
                  />
                </label>
              ))}
            </div>

            {/* Target Category Pickers + Load Button */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {draftKind !== 'total' ? (
                  <>
                    <label className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-muted)]">
                      <span>{draftKind === 'compare' ? 'Category A:' : 'Target Category:'}</span>
                      <select
                        aria-label="Target category A"
                        value={draftCatAIdx}
                        onChange={(e) => setDraftCatAIdx(Number(e.target.value))}
                        className="min-h-[44px] rounded-lg border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink)]"
                      >
                        {customBaseDataset.categories.map((cat, idx) => (
                          <option key={cat.id} value={idx}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {draftKind === 'compare' && (
                      <label className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-muted)]">
                        <span>Category B:</span>
                        <select
                          aria-label="Target category B"
                          value={draftCatBIdx}
                          onChange={(e) => setDraftCatBIdx(Number(e.target.value))}
                          className="min-h-[44px] rounded-lg border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink)]"
                        >
                          {customBaseDataset.categories.map((cat, idx) => (
                            <option key={cat.id} value={idx}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </>
                ) : (
                  <span className="text-xs font-bold text-[var(--ink-soft)]">
                    Totals all 4 categories on the graph.
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleLoadCustomDemo}
                className="min-h-[44px] rounded-xl bg-amber-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-amber-800"
              >
                Load Custom Graph
              </button>
            </div>

            {customDemoError && (
              <div
                role="status"
                aria-live="polite"
                className="role-rose rounded-xl border px-3 py-2 text-xs font-bold"
              >
                {customDemoError}
              </div>
            )}
          </div>

          {/* Question Header */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
            <div className="text-sm font-black text-[var(--ink)] @min-[640px]:text-base">
              {demoQuestion.prompt}
            </div>
            <SpeakButton text={`${demoQuestion.prompt} ${currentDemoStep.narration}`} />
          </div>

          {/* Graph Visual */}
          <div className="mb-4 overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white p-2 @min-[640px]:p-3">
            <ScaledGraphSvg
              dataset={demoDataset}
              graphType={demoGraphType}
              focusIds={currentDemoStep.focusIds}
              showValues={currentDemoStep.showMultiply}
              showMultiplyBadge={currentDemoStep.showMultiply}
              showKeyPulse={currentDemoStep.focusKey}
            />
          </div>

          {/* Step Narration Banner */}
          <div
            key={`${customDemo ? 'custom' : demoIdx}-${demoStep}`}
            className="animate-step-pop mb-4 rounded-2xl border-2 border-amber-300 bg-[#fffdf7] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="role-amber inline-flex h-7 w-7 items-center justify-center rounded-lg border text-sm font-black tabular-nums">
                  {currentDemoStep.stepNumber}
                </span>
                <span className="text-sm font-black text-[var(--ink)] @min-[640px]:text-base">
                  {currentDemoStep.title}
                </span>
              </div>
              <span className="tabular-nums rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-900 @min-[640px]:text-sm">
                {currentDemoStep.formulaText}
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--ink-muted)]">
              {currentDemoStep.narration}
            </p>
          </div>

          {/* Stepper Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={demoStep === 0}
                onClick={stepDemoPrev}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3.5 py-2 text-sm font-extrabold text-[var(--ink)] transition hover:bg-[var(--surface-strip)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={demoStep >= demoSteps.length - 1}
                onClick={stepDemoNext}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-sm font-extrabold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Next Step</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  resetDemo();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-extrabold text-[var(--ink-muted)] transition hover:bg-slate-200/70 @min-[640px]:text-sm"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={autoPlay}
                onClick={() => {
                  playSound('click');
                  if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                  setAutoPlay((v) => !v);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] px-3.5 py-2 text-xs font-extrabold transition @min-[640px]:text-sm ${
                  autoPlay
                    ? 'border-rose-400 bg-rose-50 text-rose-900'
                    : 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100'
                }`}
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Auto-Play</span>
                  </>
                )}
              </button>

              <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
                {(['slow', 'normal', 'fast'] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    aria-pressed={speed === spd}
                    onClick={() => {
                      playSound('click');
                      setSpeed(spd);
                    }}
                    className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 py-1.5 text-xs font-extrabold capitalize transition ${
                      speed === spd
                        ? 'bg-slate-800 text-white'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {spd}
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

          <p className="mt-2.5 text-center text-[11px] font-semibold text-[var(--ink-soft)]">
            Tip: Use your keyboard ← and → arrows to step through the worked example.
          </p>
        </section>
      )}

      {/* GUIDED MODE */}
      {mode === 'guided' && (
        <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <ScaleKeyBadge
              scale={guidedItem.dataset.scale}
              unitWord={guidedItem.dataset.unitWord}
              graphType={guidedItem.graphType}
              highlight={guidedStage === 1}
            />
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1 text-xs font-extrabold text-[var(--ink-muted)]">
                Step {guidedStage} of 3
              </span>
              <SpeakButton text={guidedItem.question.prompt} />
            </div>
          </div>

          <div className="mb-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm font-black text-[var(--ink)] @min-[640px]:text-base">
            {guidedItem.question.prompt}
          </div>

          <div className="mb-4 overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white p-2 @min-[640px]:p-3">
            <ScaledGraphSvg
              dataset={guidedItem.dataset}
              graphType={guidedItem.graphType}
              focusIds={guidedStage >= 2 ? guidedItem.question.targetIds : []}
              showValues={guidedSolved}
              showKeyPulse={guidedStage === 1}
            />
          </div>

          {/* 3-Step Scaffold Form */}
          <div className="grid gap-3 @min-[768px]:grid-cols-3">
            {/* Step 1: Scale Key */}
            <div
              className={`rounded-2xl border-2 p-3 transition ${
                guidedStage === 1 && !guidedSolved
                  ? 'border-amber-500 bg-amber-50/70'
                  : guidedStage > 1 || guidedSolved
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-[var(--border-warm)] bg-[var(--surface-strip)]'
              }`}
            >
              <label
                htmlFor="guided-scale-input"
                className="block text-xs font-black uppercase tracking-wide text-amber-900"
              >
                1. What is the scale key?
              </label>
              <p className="mt-1 text-[11px] font-semibold text-[var(--ink-muted)]">
                Each {guidedItem.graphType === 'picture' ? 'dot' : 'grid step'} equals:
              </p>
              <input
                id="guided-scale-input"
                type="text"
                inputMode="numeric"
                disabled={guidedStage !== 1 || guidedSolved}
                value={guidedScaleInput}
                onChange={(e) => setGuidedScaleInput(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') checkGuidedStage();
                }}
                placeholder="2, 5, or 10"
                className="tabular-nums mt-2 w-full rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-2 text-base font-black text-[var(--ink)] disabled:bg-emerald-50/60"
              />
            </div>

            {/* Step 2: Unscaled count / sum / diff */}
            <div
              className={`rounded-2xl border-2 p-3 transition ${
                guidedStage === 2 && !guidedSolved
                  ? 'border-amber-500 bg-amber-50/70'
                  : guidedStage > 2 || guidedSolved
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-[var(--border-warm)] bg-[var(--surface-strip)] opacity-75'
              }`}
            >
              <label
                htmlFor="guided-count-input"
                className="block text-xs font-black uppercase tracking-wide text-[var(--ink)]"
              >
                2. How many {guidedItem.graphType === 'picture' ? 'dots' : 'grid steps'}?
              </label>
              <p className="mt-1 text-[11px] font-semibold text-[var(--ink-muted)]">
                {guidedItem.question.kind === 'compare'
                  ? `Difference in ${guidedItem.graphType === 'picture' ? 'dots' : 'grid steps'} (before multiplying):`
                  : guidedItem.question.kind === 'total'
                    ? `Total ${guidedItem.graphType === 'picture' ? 'dots' : 'grid steps'} added together:`
                    : `Count the ${guidedItem.graphType === 'picture' ? 'dots' : 'grid steps'} for that category:`}
              </p>
              <input
                id="guided-count-input"
                type="text"
                inputMode="numeric"
                disabled={guidedStage !== 2 || guidedSolved}
                value={guidedCountInput}
                onChange={(e) => setGuidedCountInput(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') checkGuidedStage();
                }}
                placeholder="Count first"
                className="tabular-nums mt-2 w-full rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-2 text-base font-black text-[var(--ink)] disabled:bg-emerald-50/60"
              />
            </div>

            {/* Step 3: Final scaled answer */}
            <div
              className={`rounded-2xl border-2 p-3 transition ${
                guidedStage === 3 && !guidedSolved
                  ? 'border-amber-500 bg-amber-50/70'
                  : guidedSolved
                    ? 'border-emerald-400 bg-emerald-50'
                    : 'border-[var(--border-warm)] bg-[var(--surface-strip)] opacity-75'
              }`}
            >
              <label
                htmlFor="guided-answer-input"
                className="block text-xs font-black uppercase tracking-wide text-emerald-900"
              >
                3. Final scaled answer
              </label>
              <p className="mt-1 tabular-nums text-[11px] font-semibold text-[var(--ink-muted)]">
                Multiply your count × {guidedItem.dataset.scale}:
              </p>
              <input
                id="guided-answer-input"
                ref={guidedInputRef}
                type="text"
                inputMode="numeric"
                disabled={guidedStage !== 3 || guidedSolved}
                value={guidedAnswerInput}
                onChange={(e) => setGuidedAnswerInput(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') checkGuidedStage();
                }}
                placeholder={guidedItem.dataset.unitWord}
                className="tabular-nums mt-2 w-full rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-2 text-base font-black text-[var(--ink)] disabled:bg-emerald-50/60"
              />
            </div>
          </div>

          {/* Feedback */}
          {guidedFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`animate-step-pop mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-bold ${
                guidedFeedback.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-rose-300 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2">
                {guidedFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
                )}
                <span>{guidedFeedback.message}</span>
              </div>
              <SpeakButton text={guidedFeedback.message} />
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {!guidedSolved && (
                <>
                  <button
                    type="button"
                    onClick={checkGuidedStage}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2 text-sm font-extrabold text-white shadow-xs transition hover:bg-amber-800"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Check Step {guidedStage}</span>
                  </button>
                  <button
                    type="button"
                    onClick={showGuidedHintStep}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-4 py-2 text-sm font-extrabold text-[var(--ink-muted)] transition hover:bg-[var(--surface-strip)]"
                  >
                    <Sparkles className="h-4 w-4 text-amber-700" aria-hidden="true" />
                    <span>Show Step</span>
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={loadNextGuided}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-extrabold transition ${
                guidedSolved
                  ? 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
                  : 'border-[1.5px] border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:bg-slate-200/70'
              }`}
            >
              <span>Next Problem</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* SPRINT MODE */}
      {mode === 'sprint' && (
        <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <ScaleKeyBadge
              scale={sprintItem.dataset.scale}
              unitWord={sprintItem.dataset.unitWord}
              graphType={sprintItem.graphType}
            />
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1 text-xs font-extrabold capitalize text-[var(--ink-muted)]">
                {sprintItem.graphType} · {sprintItem.question.kind}
              </span>
              <SpeakButton text={sprintItem.question.prompt} />
            </div>
          </div>

          <div className="mb-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm font-black text-[var(--ink)] @min-[640px]:text-base">
            {sprintItem.question.prompt}
          </div>

          <div className="mb-4 overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white p-2 @min-[640px]:p-3">
            <ScaledGraphSvg
              dataset={sprintItem.dataset}
              graphType={sprintItem.graphType}
              focusIds={sprintSolved ? sprintItem.question.targetIds : []}
              showValues={sprintSolved}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="sprint-answer-input" className="sr-only">
              Your answer in {sprintItem.dataset.unitWord}
            </label>
            <input
              id="sprint-answer-input"
              ref={sprintInputRef}
              type="text"
              inputMode="numeric"
              disabled={sprintSolved}
              value={sprintInput}
              onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (sprintSolved) loadNextSprint();
                  else checkSprintAnswer();
                }
              }}
              placeholder={`Enter ${sprintItem.dataset.unitWord}`}
              className="tabular-nums min-h-[46px] w-44 rounded-xl border-2 border-[var(--border-warm)] bg-white px-4 py-2 text-lg font-black text-[var(--ink)] focus:border-amber-500 disabled:bg-emerald-50/60"
            />

            {!sprintSolved ? (
              <button
                type="button"
                onClick={checkSprintAnswer}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2 text-sm font-extrabold text-white shadow-xs transition hover:bg-amber-800"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Check Answer</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={loadNextSprint}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-extrabold text-white shadow-xs transition hover:bg-emerald-800"
              >
                <span>Next Question</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {sprintFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`animate-step-pop mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-bold ${
                sprintFeedback.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-rose-300 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2">
                {sprintFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
                )}
                <span>{sprintFeedback.message}</span>
              </div>
              <SpeakButton text={sprintFeedback.message} />
            </div>
          )}
        </section>
      )}

      {printOverlay}
    </main>
  );
}
