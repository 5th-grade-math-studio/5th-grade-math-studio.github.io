import { articlePhrase } from '../../utils/grammar.ts';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { ShapePartitionSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GK_FLAT_SHAPES,
  GK_POSITION_SCENES,
  GK_SHAPE_PUZZLES,
  buildGkPositionSteps,
  buildGkPuzzleSteps,
  buildGkShapeSteps,
  formatCornerWord,
  formatSideWord,
  generateGkUnit3SprintProblem,
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getGkUnit3SprintKey,
  getPositionFeedback,
  getPuzzleCountFeedback,
  type GkFlatShapeId,
  type GkFlatShapeSpec,
  type GkPositionSceneSpec,
  type GkPositionWord,
  type GkShapePuzzleSpec,
  type GkUnit3SprintProblem,
  type GkUnit3Tab,
} from '../../math/gkFlatShapes.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildGkFlatShapesWorksheet } from './worksheet.ts';

interface FlatShapesStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

type ShapeColorTheme = 'rose' | 'amber' | 'emerald' | 'indigo';
type ShapeRotation = 0 | 45 | 90 | 180;

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Flat Shape', swatchClass: 'role-rose' },
  { label: 'Straight Sides / Anchor', swatchClass: 'role-amber' },
  { label: 'Joined / Verified', swatchClass: 'role-emerald' },
  { label: 'Corners / Position', swatchClass: 'role-indigo' },
];

const SHAPE_PALETTES: Record<ShapeColorTheme, { fill: string; stroke: string }> = {
  rose: { fill: '#ffe4e6', stroke: '#be123c' },
  amber: { fill: '#fef3c7', stroke: '#b45309' },
  emerald: { fill: '#d1fae5', stroke: '#047857' },
  indigo: { fill: '#e0e7ff', stroke: '#4338ca' },
};

const ROTATION_OPTIONS: readonly ShapeRotation[] = [0, 45, 90, 180];
const COLOR_OPTIONS: ReadonlyArray<{ id: ShapeColorTheme; label: string }> = [
  { id: 'rose', label: 'Rose' },
  { id: 'amber', label: 'Gold' },
  { id: 'emerald', label: 'Green' },
  { id: 'indigo', label: 'Blue' },
];

const POSITION_WORDS: readonly GkPositionWord[] = [
  'above',
  'below',
  'beside',
  'in front of',
  'behind',
  'next to',
];

function parseTab(raw?: string): GkUnit3Tab {
  return raw === 'position-puzzles' ? 'position-puzzles' : 'flat-shapes';
}

function getShapeCorners(id: GkFlatShapeId): ReadonlyArray<[number, number]> {
  switch (id) {
    case 'triangle':
      return [
        [110, 28],
        [48, 140],
        [172, 140],
      ];
    case 'square':
      return [
        [62, 40],
        [158, 40],
        [158, 136],
        [62, 136],
      ];
    case 'rectangle':
      return [
        [38, 46],
        [182, 46],
        [182, 130],
        [38, 130],
      ];
    case 'hexagon':
      return [
        [78, 34],
        [142, 34],
        [174, 88],
        [142, 142],
        [78, 142],
        [46, 88],
      ];
    case 'circle':
    default:
      return [];
  }
}

function GkFlatShapeSvg({
  shape,
  rotationDeg,
  colorTheme,
  hideName,
}: {
  shape: GkFlatShapeSpec;
  rotationDeg: ShapeRotation;
  colorTheme: ShapeColorTheme;
  hideName: boolean;
}) {
  const pal = SHAPE_PALETTES[colorTheme];
  const corners = getShapeCorners(shape.id);

  return (
    <div
      className="flex w-full max-w-[340px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={
        hideName
          ? 'Flat shape mystery card'
          : `${shape.name}: ${formatSideWord(shape.straightSides)}, ${formatCornerWord(shape.corners)}`
      }
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {hideName ? 'Mystery Flat Shape' : shape.name}
        </span>
        {hideName ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-rose-400 bg-rose-50 px-2.5 py-0.5 text-xs font-black text-rose-900">
            Shape: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {shape.straightSides} sides · {shape.corners} corners
          </span>
        )}
      </div>

      <svg viewBox="0 0 220 176" className="h-44 w-52 select-none" aria-hidden="true">
        <g transform={`rotate(${rotationDeg} 110 88)`}>
          {shape.id === 'circle' && (
            <circle cx="110" cy="88" r="56" fill={pal.fill} stroke={pal.stroke} strokeWidth="3.5" />
          )}
          {shape.id === 'triangle' && (
            <polygon
              points="110,28 48,140 172,140"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'square' && (
            <rect
              x="62"
              y="40"
              width="96"
              height="96"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'rectangle' && (
            <rect
              x="38"
              y="46"
              width="144"
              height="84"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'hexagon' && (
            <polygon
              points="78,34 142,34 174,88 142,142 78,142 46,88"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          {corners.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="4.8"
              fill="#ffffff"
              stroke={pal.stroke}
              strokeWidth="2.2"
            />
          ))}
        </g>
      </svg>

      {!hideName && (
        <p className="text-center text-[11px] font-bold text-slate-700">{shape.nonDefiningNote}</p>
      )}
    </div>
  );
}

function GkPositionSceneSvg({
  scene,
  hideWord,
}: {
  scene: GkPositionSceneSpec;
  hideWord: boolean;
}) {
  return (
    <div
      className="flex w-full max-w-[360px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={hideWord ? `Picture showing ${scene.subjectLabel} and ${scene.anchorLabel}` : scene.description}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Position Picture Mat
        </span>
        {hideWord ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950">
            Where?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black uppercase text-emerald-950">
            {scene.positionWord}
          </span>
        )}
      </div>

      <svg viewBox="0 0 280 180" className="h-44 w-full select-none" aria-hidden="true">
        <rect x="6" y="6" width="268" height="168" rx="14" fill="#faf7f2" stroke="#dfd7cb" strokeWidth="2" />

        {scene.id === 'sun-above-cloud' && (
          <g>
            <circle cx="140" cy="48" r="24" fill="#fef3c7" stroke="#b45309" strokeWidth="2.8" />
            <text x="140" y="52" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350f">Sun</text>
            <rect x="78" y="102" width="124" height="44" rx="22" fill="#e0e7ff" stroke="#4338ca" strokeWidth="2.8" />
            <text x="140" y="128" textAnchor="middle" fontSize="12" fontWeight="900" fill="#312e81">Cloud</text>
          </g>
        )}

        {scene.id === 'cat-below-table' && (
          <g>
            <rect x="70" y="46" width="140" height="22" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="2.8" />
            <line x1="86" y1="68" x2="86" y2="112" stroke="#b45309" strokeWidth="4" />
            <line x1="194" y1="68" x2="194" y2="112" stroke="#b45309" strokeWidth="4" />
            <text x="140" y="61" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350f">Bench</text>
            <circle cx="140" cy="136" r="22" fill="#ffe4e6" stroke="#be123c" strokeWidth="2.8" />
            <text x="140" y="140" textAnchor="middle" fontSize="11" fontWeight="900" fill="#881337">Ball</text>
          </g>
        )}

        {scene.id === 'star-beside-box' && (
          <g>
            <polygon
              points="74,56 83,76 105,78 88,92 93,114 74,102 55,114 60,92 43,78 65,76"
              fill="#ffe4e6"
              stroke="#be123c"
              strokeWidth="2.6"
            />
            <text x="74" y="136" textAnchor="middle" fontSize="11" fontWeight="900" fill="#881337">Star</text>
            <rect x="145" y="54" width="84" height="72" rx="8" fill="#fef3c7" stroke="#b45309" strokeWidth="2.8" />
            <text x="187" y="94" textAnchor="middle" fontSize="12" fontWeight="900" fill="#78350f">Box</text>
          </g>
        )}

        {scene.id === 'cone-in-front-of-fence' && (
          <g>
            <rect x="64" y="48" width="152" height="76" rx="6" fill="#e0e7ff" stroke="#4338ca" strokeWidth="2.6" />
            <line x1="102" y1="48" x2="102" y2="124" stroke="#4338ca" strokeWidth="2" />
            <line x1="140" y1="48" x2="140" y2="124" stroke="#4338ca" strokeWidth="2" />
            <line x1="178" y1="48" x2="178" y2="124" stroke="#4338ca" strokeWidth="2" />
            <text x="182" y="40" textAnchor="middle" fontSize="11" fontWeight="900" fill="#312e81">Fence</text>
            <polygon points="140,66 110,144 170,144" fill="#ffe4e6" stroke="#be123c" strokeWidth="2.8" />
            <text x="140" y="134" textAnchor="middle" fontSize="11" fontWeight="900" fill="#881337">Cone</text>
          </g>
        )}

        {scene.id === 'tree-behind-house' && (
          <g>
            <circle cx="176" cy="58" r="32" fill="#d1fae5" stroke="#047857" strokeWidth="2.8" />
            <rect x="168" y="88" width="16" height="44" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
            <text x="176" y="54" textAnchor="middle" fontSize="11" fontWeight="900" fill="#065f46">Tree</text>
            <polygon points="74,84 124,48 174,84" fill="#ffe4e6" stroke="#be123c" strokeWidth="2.6" />
            <rect x="84" y="84" width="80" height="58" fill="#fef3c7" stroke="#b45309" strokeWidth="2.8" />
            <text x="124" y="116" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350f">House</text>
          </g>
        )}

        {scene.id === 'flag-next-to-tent' && (
          <g>
            <polygon points="116,44 56,136 176,136" fill="#fef3c7" stroke="#b45309" strokeWidth="2.8" />
            <text x="116" y="118" textAnchor="middle" fontSize="12" fontWeight="900" fill="#78350f">Tent</text>
            <line x1="204" y1="54" x2="204" y2="136" stroke="#334155" strokeWidth="3" />
            <polygon points="204,54 246,70 204,86" fill="#ffe4e6" stroke="#be123c" strokeWidth="2.4" />
            <text x="220" y="152" textAnchor="middle" fontSize="11" fontWeight="900" fill="#881337">Flag</text>
          </g>
        )}
      </svg>
    </div>
  );
}

function GkShapePuzzleSvg({
  puzzle,
  assembled,
  hideAnswer,
}: {
  puzzle: GkShapePuzzleSpec;
  assembled: boolean;
  hideAnswer: boolean;
}) {
  const gap = assembled ? 0 : 10;

  return (
    <div
      className="flex w-full max-w-[360px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={`Shape puzzle with ${puzzle.pieceCount} ${puzzle.pieceName} making ${articlePhrase(puzzle.targetName)}`}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Shape Puzzle
        </span>
        {hideAnswer ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Pieces: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-950">
            {puzzle.pieceCount} {puzzle.pieceName} → {puzzle.targetName}
          </span>
        )}
      </div>

      <svg viewBox="0 0 240 164" className="h-40 w-56 select-none" aria-hidden="true">
        {puzzle.id === '2-triangles-square' && (
          <g>
            <polygon
              points={`${76 - gap},${38 - gap} ${164 - gap},${38 - gap} ${76 - gap},${126 - gap}`}
              fill="#ffe4e6"
              stroke="#be123c"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <polygon
              points={`${164 + gap},${38 + gap} ${164 + gap},${126 + gap} ${76 + gap},${126 + gap}`}
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </g>
        )}

        {puzzle.id === '2-squares-rectangle' && (
          <g>
            <rect
              x={56 - gap}
              y="50"
              width="64"
              height="64"
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="2.8"
            />
            <rect
              x={120 + gap}
              y="50"
              width="64"
              height="64"
              fill="#e0e7ff"
              stroke="#4338ca"
              strokeWidth="2.8"
            />
          </g>
        )}

        {puzzle.id === '6-triangles-hexagon' && (
          <g>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a1 = (i * Math.PI) / 3;
              const a2 = ((i + 1) * Math.PI) / 3;
              const mid = (a1 + a2) / 2;
              const ox = Math.cos(mid) * (assembled ? 0 : 8);
              const oy = Math.sin(mid) * (assembled ? 0 : 8);
              const cx = 120 + ox;
              const cy = 82 + oy;
              const r = 54;
              const x1 = cx + r * Math.cos(a1);
              const y1 = cy + r * Math.sin(a1);
              const x2 = cx + r * Math.cos(a2);
              const y2 = cy + r * Math.sin(a2);
              const fills = ['#ffe4e6', '#fef3c7', '#d1fae5', '#e0e7ff', '#ffe4e6', '#fef3c7'];
              const strokes = ['#be123c', '#b45309', '#047857', '#4338ca', '#be123c', '#b45309'];
              return (
                <polygon
                  key={i}
                  points={`${cx.toFixed(1)},${cy.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
                  fill={fills[i]}
                  stroke={strokes[i]}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              );
            })}
          </g>
        )}

        {puzzle.id === '2-triangles-big-triangle' && (
          <g>
            <polygon
              points={`${120 - gap},32 ${56 - gap},132 ${120 - gap},132`}
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <polygon
              points={`${120 + gap},32 ${184 + gap},132 ${120 + gap},132`}
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

export function FlatShapesStudio({ params, updateParams }: FlatShapesStudioProps) {
  const [selectedShape, setSelectedShape] = useState<GkFlatShapeSpec>(GK_FLAT_SHAPES[1]);
  const [rotationDeg, setRotationDeg] = useState<ShapeRotation>(0);
  const [colorTheme, setColorTheme] = useState<ShapeColorTheme>('rose');

  const [posOrPuzzle, setPosOrPuzzle] = useState<'position' | 'puzzle'>('position');
  const [selectedScene, setSelectedScene] = useState<GkPositionSceneSpec>(GK_POSITION_SCENES[0]);
  const [selectedPuzzle, setSelectedPuzzle] = useState<GkShapePuzzleSpec>(GK_SHAPE_PUZZLES[0]);
  const [puzzleAssembled, setPuzzleAssembled] = useState<boolean>(true);
  const [speechStep, setSpeechStep] = useState<number>(0);

  // Guided state
  const [guidedShapeMode, setGuidedShapeMode] = useState<'name' | 'sides'>('sides');
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit3Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit3SprintProblem>(() =>
    generateGkUnit3SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoSteps = useMemo(() => {
    if (currentTabFromParams === 'position-puzzles') {
      return posOrPuzzle === 'position'
        ? buildGkPositionSteps(selectedScene)
        : buildGkPuzzleSteps(selectedPuzzle);
    }
    return buildGkShapeSteps(selectedShape, rotationDeg);
  }, [currentTabFromParams, posOrPuzzle, selectedScene, selectedPuzzle, selectedShape, rotationDeg]);

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = demoSteps[speechStep] ?? demoSteps[0];
      return s ? `${s.title}. ${s.narration}` : null;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'position-puzzles') {
        return posOrPuzzle === 'position'
          ? `Where is the ${selectedScene.subjectLabel} compared to the ${selectedScene.anchorLabel}?`
          : `How many smaller ${selectedPuzzle.pieceName} make this ${selectedPuzzle.targetName}?`;
      }
      return guidedShapeMode === 'name'
        ? 'Look at the sides and corners. Which flat shape is this?'
        : `How many straight sides does this ${selectedShape.name.toLowerCase()} have?`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'position-puzzles') {
      return posOrPuzzle === 'position' ? selectedScene.description : selectedPuzzle.description;
    }
    return `${selectedShape.name}: ${selectedShape.definingNote}`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    demoSteps,
    speechStep,
    guidedFeedback,
    posOrPuzzle,
    selectedScene,
    selectedPuzzle,
    guidedShapeMode,
    selectedShape,
    sprintFeedback,
    sprintProblem,
  ]);

  const checkGuidedNumericRef = useRef<(override?: string) => void>(() => {});
  const checkSprintNumericRef = useRef<(override?: string) => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (
      currentModeFromParams === 'guided' &&
      !guidedDone &&
      ((currentTabFromParams === 'flat-shapes' && guidedShapeMode === 'sides') ||
        (currentTabFromParams === 'position-puzzles' && posOrPuzzle === 'puzzle'))
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedNumericRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    if (
      currentModeFromParams === 'sprint' &&
      !sprintSolved &&
      (sprintProblem.kind === 'count-sides' || sprintProblem.kind === 'puzzle-count')
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintNumericRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    return null;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    guidedDone,
    guidedShapeMode,
    posOrPuzzle,
    sprintSolved,
    sprintProblem.kind,
  ]);

  const {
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
  } = useStudioShell<GkUnit3Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkFlatShapesWorksheet,
    defaultMode: 'explore',
    defaultTab: 'flat-shapes',
    parseTab,
    demoStepCount: demoSteps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: GkUnit3Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const handleGuidedChoice = (choice: string) => {
    if (guidedDone) return;
    const fb =
      tab === 'position-puzzles'
        ? getPositionFeedback(choice, selectedScene)
        : getFlatShapeChoiceFeedback(choice, selectedShape, rotationDeg);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  };

  const handleGuidedNumericCheck = useCallback(
    (override?: string) => {
      if (guidedDone) return;
      const guess = override ?? guidedInput;
      const fb =
        tab === 'position-puzzles'
          ? getPuzzleCountFeedback(guess, selectedPuzzle)
          : getFlatShapeCountFeedback(guess, selectedShape, 'sides');

      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedInput(guess);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [guidedDone, guidedInput, tab, selectedPuzzle, selectedShape, playSound]
  );

  checkGuidedNumericRef.current = handleGuidedNumericCheck;

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'position-puzzles') {
      if (posOrPuzzle === 'position') {
        const idx = (GK_POSITION_SCENES.findIndex((s) => s.id === selectedScene.id) + 1) % GK_POSITION_SCENES.length;
        setSelectedScene(GK_POSITION_SCENES[idx]);
      } else {
        const idx = (GK_SHAPE_PUZZLES.findIndex((p) => p.id === selectedPuzzle.id) + 1) % GK_SHAPE_PUZZLES.length;
        setSelectedPuzzle(GK_SHAPE_PUZZLES[idx]);
      }
    } else {
      const idx = (GK_FLAT_SHAPES.findIndex((s) => s.id === selectedShape.id) + 1) % GK_FLAT_SHAPES.length;
      setSelectedShape(GK_FLAT_SHAPES[idx]);
      setRotationDeg(ROTATION_OPTIONS[(idx + 1) % ROTATION_OPTIONS.length]);
      setGuidedShapeMode((m) => (m === 'sides' ? 'name' : 'sides'));
    }
    resetGuidedState();
  };

  const handleSprintCheck = useCallback(
    (override?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const guess = override ?? sprintInput;
      const fb =
        sprintProblem.kind === 'identify-shape'
          ? getFlatShapeChoiceFeedback(guess, sprintProblem.shape, sprintProblem.rotationDeg)
          : sprintProblem.kind === 'count-sides'
            ? getFlatShapeCountFeedback(guess, sprintProblem.shape, sprintProblem.attribute)
            : sprintProblem.kind === 'position'
              ? getPositionFeedback(guess, sprintProblem.scene)
              : getPuzzleCountFeedback(guess, sprintProblem.puzzle);

      if (fb.ok) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintInput(guess);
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
          setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
        }
      }
    },
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  checkSprintNumericRef.current = handleSprintCheck;

  const handleNextSprint = (nextFilter: 'all' | GkUnit3Tab = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateGkUnit3SprintProblem(nextFilter, Math.random, getGkUnit3SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(() => {
    if (tab === 'position-puzzles' && posOrPuzzle === 'position') {
      return buildWordProblem({
        kind: 'gk-flat-shapes',
        sub: 'position',
        shapeName: selectedScene.subjectLabel.toLowerCase(),
        sides: 0,
        positionWord: selectedScene.positionWord,
      });
    }
    return buildWordProblem({
      kind: 'gk-flat-shapes',
      sub: 'identify',
      shapeName: selectedShape.name.toLowerCase(),
      sides: selectedShape.straightSides,
    });
  }, [tab, posOrPuzzle, selectedScene, selectedShape]);

  const currentDemoStep = demoSteps[demoStep] ?? demoSteps[0];
  const hideShapeAnswer =
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone && guidedShapeMode === 'name');

  const guidedPrompt =
    tab === 'position-puzzles'
      ? posOrPuzzle === 'position'
        ? `Where is the ${selectedScene.subjectLabel} compared to the ${selectedScene.anchorLabel}?`
        : `How many smaller ${selectedPuzzle.pieceName} make this ${selectedPuzzle.targetName}?`
      : guidedShapeMode === 'name'
        ? 'Look at the straight sides and corners. Name this shape!'
        : `How many straight sides does this ${selectedShape.name.toLowerCase()} have?`;

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 3 · K.G.A.1–3, K.G.B.4–6
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Flat Shapes All Around Us
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="rose"
            />
            <div
              role="tablist"
              aria-label="Unit 3 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'flat-shapes', label: 'Flat Shapes & Sides' },
                  { id: 'position-puzzles', label: 'Positions & Shape Puzzles' },
                ] as const
              ).map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(t.id)}
                    className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-rose-700 text-white shadow-xs hover:bg-rose-800'
                        : 'text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <ModeSwitcher
          mode={mode}
          onChange={handleModeChange}
          colorKey={COLOR_KEY}
          onPrintWorksheet={triggerPrint}
          onDownloadPdf={() => {
            void triggerDownloadPdf();
          }}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Name Flat Shapes, Positions & Shape Puzzles"
          steps={[
            {
              label: 'Count Straight Sides',
              detail: 'Triangles have 3, squares and rectangles have 4, hexagons have 6, and circles have 0.',
              roleClass: 'role-rose',
            },
            {
              label: 'Use Position Words',
              detail: 'Describe where objects sit using above, below, beside, in front of, behind, and next to.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Build Bigger Shapes',
              detail: 'Slide smaller triangles or squares edge-to-edge to compose larger flat shapes.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Turning a square so a corner points down does NOT make it a different shape — 4 equal straight sides and 4 square corners always make a square!"
        />

        {mode !== 'sprint' &&
          !(
            (tab === 'flat-shapes' && hideShapeAnswer) ||
            (tab === 'flat-shapes' && mode === 'guided' && guidedShapeMode === 'name') ||
            (tab === 'position-puzzles' &&
              posOrPuzzle === 'position' &&
              ((mode === 'demo' && !currentDemoStep.revealAnswer) ||
                (mode === 'guided' && !guidedDone)))
          ) && (
            <div className="mb-4">
              <StoryContextCard problem={storyProblem} />
            </div>
          )}

        {mode !== 'sprint' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_350px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              {tab === 'flat-shapes' ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {GK_FLAT_SHAPES.map((s) => {
                      const maskSelection =
                        (mode === 'guided' && guidedShapeMode === 'name') ||
                        (mode === 'demo' && demoStep < 2);
                      const isActive = !maskSelection && selectedShape.id === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={mode === 'guided' && guidedShapeMode === 'name'}
                          onClick={() => {
                            playSound('click');
                            setSelectedShape(s);
                            setDemoStep(0);
                            setSpeechStep(0);
                            resetGuidedState();
                          }}
                          aria-pressed={isActive}
                          className={`min-h-[56px] cursor-pointer rounded-xl border px-3.5 text-xs font-extrabold disabled:cursor-default disabled:opacity-60 sm:text-sm ${
                            isActive
                              ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-slate-800 hover:bg-rose-50'
                          }`}
                        >
                          {s.name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="min-w-0 overflow-x-auto px-1">
                    <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                      <GkFlatShapeSvg
                        shape={selectedShape}
                        rotationDeg={rotationDeg}
                        colorTheme={colorTheme}
                        hideName={hideShapeAnswer}
                      />
                      {!hideShapeAnswer &&
                        (selectedShape.id === 'circle' ||
                          selectedShape.id === 'square' ||
                          selectedShape.id === 'rectangle') && (
                          <ShapePartitionSvg
                            shape={selectedShape.id}
                            parts={1}
                            shadedParts={1}
                            hideFraction={hideShapeAnswer}
                          />
                        )}
                    </div>
                  </div>

                  {mode === 'explore' && (
                    <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={
                            earlyReaderMode
                              ? 'text-base font-black leading-snug text-rose-950 sm:text-lg'
                              : 'text-xs font-black uppercase tracking-wide text-rose-950'
                          }
                        >
                          Turn or Recolor (Shape Stays the Same!)
                        </span>
                        <SpeakButton
                          text={`${selectedShape.name}: ${selectedShape.nonDefiningNote}`}
                          prominent={earlyReaderMode}
                          label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ROTATION_OPTIONS.map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setRotationDeg(deg);
                            }}
                            aria-pressed={rotationDeg === deg}
                            className={`inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-extrabold ${
                              rotationDeg === deg
                                ? 'border-rose-700 bg-rose-700 text-white'
                                : 'border-[var(--border-warm)] bg-white text-slate-800'
                            }`}
                          >
                            {deg}°
                          </button>
                        ))}
                        {COLOR_OPTIONS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setColorTheme(c.id);
                            }}
                            aria-pressed={colorTheme === c.id}
                            className={`inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-extrabold ${
                              colorTheme === c.id
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-[var(--border-warm)] bg-white text-slate-800'
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'position', label: 'Position Words' },
                          { id: 'puzzle', label: 'Shape Puzzles' },
                        ] as const
                      ).map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setPosOrPuzzle(sub.id);
                            setDemoStep(0);
                            setSpeechStep(0);
                            resetGuidedState();
                          }}
                          aria-pressed={posOrPuzzle === sub.id}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                            posOrPuzzle === sub.id
                              ? 'border-rose-700 bg-rose-700 text-white'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-slate-800'
                          }`}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>

                    {posOrPuzzle === 'puzzle' && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setPuzzleAssembled((v) => !v);
                        }}
                        aria-pressed={puzzleAssembled}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950"
                      >
                        {puzzleAssembled ? 'Separate Pieces' : 'Slide Together'}
                      </button>
                    )}
                  </div>

                  <div className="flex justify-center">
                    {posOrPuzzle === 'position' ? (
                      <GkPositionSceneSvg
                        scene={selectedScene}
                        hideWord={
                          (mode === 'demo' && !currentDemoStep.revealAnswer) ||
                          (mode === 'guided' && !guidedDone)
                        }
                      />
                    ) : (
                      <GkShapePuzzleSvg
                        puzzle={selectedPuzzle}
                        assembled={mode === 'demo' ? demoStep >= 1 : puzzleAssembled}
                        hideAnswer={
                          (mode === 'demo' && !currentDemoStep.revealAnswer) ||
                          (mode === 'guided' && !guidedDone)
                        }
                      />
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  {tab === 'flat-shapes' ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                          Shape Clues
                        </h2>
                        <SpeakButton
                          text={`${selectedShape.name}. ${selectedShape.definingNote}`}
                          prominent={earlyReaderMode}
                          label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                        />
                      </div>
                      <div className="rounded-xl border border-rose-300 bg-white p-3 space-y-2">
                        <div className="text-base font-black text-rose-950">{selectedShape.name}</div>
                        <p
                          className={
                            earlyReaderMode
                              ? 'text-base font-black leading-snug text-slate-800 sm:text-lg'
                              : 'text-xs font-bold text-slate-700'
                          }
                        >
                          {selectedShape.definingNote}
                        </p>
                        <div className="flex flex-wrap gap-1.5 text-xs font-black">
                          <span className="rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1 text-amber-950">
                            {formatSideWord(selectedShape.straightSides)}
                          </span>
                          <span className="rounded-lg border border-indigo-400 bg-indigo-50 px-2.5 py-1 text-indigo-950">
                            {formatCornerWord(selectedShape.corners)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : posOrPuzzle === 'position' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                          Pick a Scene
                        </h2>
                        <SpeakButton
                          text={selectedScene.description}
                          prominent={earlyReaderMode}
                          label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                        />
                      </div>
                      <div className="grid gap-2">
                        {GK_POSITION_SCENES.map((sc) => (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setSelectedScene(sc);
                            }}
                            aria-pressed={selectedScene.id === sc.id}
                            className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                              selectedScene.id === sc.id
                                ? 'border-rose-600 bg-rose-50 text-rose-950'
                                : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                            }`}
                          >
                            <div className="text-xs font-black uppercase">{sc.positionWord}</div>
                            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                              {sc.description}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                          Pick a Shape Puzzle
                        </h2>
                        <SpeakButton
                          text={selectedPuzzle.description}
                          prominent={earlyReaderMode}
                          label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                        />
                      </div>
                      <div className="grid gap-2">
                        {GK_SHAPE_PUZZLES.map((pz) => (
                          <button
                            key={pz.id}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setSelectedPuzzle(pz);
                            }}
                            aria-pressed={selectedPuzzle.id === pz.id}
                            className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                              selectedPuzzle.id === pz.id
                                ? 'border-rose-600 bg-rose-50 text-rose-950'
                                : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                            }`}
                          >
                            <div className="text-xs font-black">Make a {pz.targetName}</div>
                            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                              {pz.description}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Step {currentDemoStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${currentDemoStep.title}. ${currentDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentDemoStep.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }`}
                    >
                      {currentDemoStep.narration}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= demoSteps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-700 px-2.5 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-rose-500 bg-rose-50 px-3 text-xs font-extrabold text-rose-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink-muted)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-rose-700 bg-rose-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-bold text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>

                    {tab === 'position-puzzles' && posOrPuzzle === 'position' ? (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {POSITION_WORDS.map((word) => (
                          <button
                            key={word}
                            type="button"
                            disabled={guidedDone}
                            onClick={() => handleGuidedChoice(word)}
                            className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 px-2 text-xs font-black capitalize text-rose-950 hover:bg-rose-100 disabled:opacity-50"
                          >
                            {word}
                          </button>
                        ))}
                      </div>
                    ) : tab === 'flat-shapes' && guidedShapeMode === 'name' ? (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {GK_FLAT_SHAPES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            disabled={guidedDone}
                            onClick={() => handleGuidedChoice(s.id)}
                            className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 px-2 text-xs font-black text-rose-950 hover:bg-rose-100 disabled:opacity-50"
                          >
                            {s.name}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        <div className="grid grid-cols-5 gap-1.5">
                          {[0, 2, 3, 4, 6].map((num) => (
                            <button
                              key={num}
                              type="button"
                              disabled={guidedDone}
                              onClick={() => handleGuidedNumericCheck(String(num))}
                              className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 text-base font-black tabular-nums text-rose-950 hover:bg-rose-100 disabled:opacity-50"
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="numeric"
                            value={guidedInput}
                            disabled={guidedDone}
                            onChange={(e) => setGuidedInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleGuidedNumericCheck();
                            }}
                            aria-label="Guided side or piece count"
                            placeholder="?"
                            className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                          />
                          <button
                            type="button"
                            onClick={() => handleGuidedNumericCheck()}
                            disabled={guidedDone}
                            className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Check
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {tab === 'position-puzzles'
                        ? posOrPuzzle === 'position'
                          ? selectedScene.hint
                          : `Count every smaller piece inside the ${selectedPuzzle.targetName}.`
                        : `Count straight sides carefully: circles have 0, triangles have 3, squares and rectangles have 4, and hexagons have 6.`}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-black' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span>{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'flat-shapes', label: 'Flat Shapes & Sides' },
                  { id: 'position-puzzles', label: 'Positions & Puzzles' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    handleNextSprint(f.id);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-rose-700 bg-rose-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
              <div className="flex justify-center">
                {sprintProblem.kind === 'position' ? (
                  <GkPositionSceneSvg scene={sprintProblem.scene} hideWord={!sprintSolved} />
                ) : sprintProblem.kind === 'puzzle-count' ? (
                  <GkShapePuzzleSvg
                    puzzle={sprintProblem.puzzle}
                    assembled={true}
                    hideAnswer={!sprintSolved}
                  />
                ) : (
                  <GkFlatShapeSvg
                    shape={sprintProblem.shape}
                    rotationDeg={sprintProblem.rotationDeg}
                    colorTheme="rose"
                    hideName={!sprintSolved}
                  />
                )}
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-bold text-[var(--ink)]'
                    }
                  >
                    {sprintProblem.prompt}
                  </h2>
                  <SpeakButton
                    text={sprintProblem.prompt}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                {sprintProblem.kind === 'identify-shape' ? (
                  <div className="grid grid-cols-2 gap-2">
                    {GK_FLAT_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={sprintSolved}
                        onClick={() => handleSprintCheck(s.id)}
                        className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white px-2 text-xs font-black text-rose-950 hover:bg-rose-50 disabled:opacity-50"
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                ) : sprintProblem.kind === 'position' ? (
                  <div className="grid grid-cols-2 gap-2">
                    {POSITION_WORDS.map((word) => (
                      <button
                        key={word}
                        type="button"
                        disabled={sprintSolved}
                        onClick={() => handleSprintCheck(word)}
                        className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white px-2 text-xs font-black capitalize text-rose-950 hover:bg-rose-50 disabled:opacity-50"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[0, 2, 3, 4, 6].map((num) => (
                        <button
                          key={num}
                          type="button"
                          disabled={sprintSolved}
                          onClick={() => handleSprintCheck(String(num))}
                          className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white text-base font-black tabular-nums text-rose-950 hover:bg-rose-50 disabled:opacity-50"
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={sprintInputRef}
                        type="text"
                        inputMode="numeric"
                        value={sprintInput}
                        disabled={sprintSolved}
                        onChange={(e) => setSprintInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSprintCheck();
                        }}
                        aria-label="Sprint answer"
                        placeholder="?"
                        className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleSprintCheck()}
                        disabled={sprintSolved}
                        className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </>
                )}

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-black' : 'text-xs font-bold'
                    } ${
                      sprintFeedback.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span>{sprintFeedback.text}</span>
                    <SpeakButton
                      text={sprintFeedback.text}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleNextSprint()}
                  className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-rose-50/50"
                >
                  <Dices className="h-4 w-4" />
                  Next Sprint Problem
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {printOverlay}
    </section>
  );
}
