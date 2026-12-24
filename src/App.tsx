import { Suspense, useEffect, useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader.tsx';
import { BookmarkToast } from './components/BookmarkToast.tsx';
import { NotebookScribblesLayer } from './components/NotebookScribblesLayer.tsx';
import { StudioErrorBoundary } from './components/StudioErrorBoundary.tsx';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext.tsx';
import { getRouteMeta, type GradeId } from './data/curriculum.ts';
import { useHashRoute } from './hooks/useHashRoute.ts';
import { LaunchPage } from './pages/LaunchPage.tsx';
import { retryableLazy } from './utils/retryableLazy.ts';
import { resolveEffectiveDockMode } from './utils/scratchPad.ts';

const OnScreenKeypad = retryableLazy(() =>
  import('./components/OnScreenKeypad.tsx').then((m) => ({ default: m.OnScreenKeypad }))
);
const ScratchPadOverlay = retryableLazy(() =>
  import('./components/ScratchPadOverlay.tsx').then((m) => ({ default: m.ScratchPadOverlay }))
);
const MathGlossaryModal = retryableLazy(() =>
  import('./components/MathGlossaryModal.tsx').then((m) => ({ default: m.MathGlossaryModal }))
);

const GradeHubPage = retryableLazy(() =>
  import('./pages/GradeHubPage.tsx').then((m) => ({ default: m.GradeHubPage }))
);
const ExitTicketPage = retryableLazy(() =>
  import('./pages/ExitTicketPage.tsx').then((m) => ({ default: m.ExitTicketPage }))
);
const ReviewPacketPage = retryableLazy(() =>
  import('./pages/ReviewPacketPage.tsx').then((m) => ({ default: m.ReviewPacketPage }))
);
const WarmUpPage = retryableLazy(() =>
  import('./pages/WarmUpPage.tsx').then((m) => ({ default: m.WarmUpPage }))
);
const WordProblemStudioPage = retryableLazy(() =>
  import('./pages/WordProblemStudioPage.tsx').then((m) => ({ default: m.WordProblemStudioPage }))
);

// Grade 3 · All 7 Units
const G3EqualGroupsStudio = retryableLazy(() =>
  import('./units/g3-equal-groups/EqualGroupsStudio.tsx').then((m) => ({ default: m.EqualGroupsStudio }))
);
const G3ScaledGraphsStudio = retryableLazy(() =>
  import('./units/g3-scaled-graphs/ScaledGraphsStudio.tsx').then((m) => ({ default: m.ScaledGraphsStudio }))
);
const G3AreaMultiplicationStudio = retryableLazy(() =>
  import('./units/g3-area-multiplication/AreaMultiplicationStudio.tsx').then((m) => ({
    default: m.AreaMultiplicationStudio,
  }))
);
const G3AddSub1000Studio = retryableLazy(() =>
  import('./units/g3-add-sub-1000/AddSub1000Studio.tsx').then((m) => ({
    default: m.AddSub1000Studio,
  }))
);
const G3MultiplicationDivisionStudio = retryableLazy(() =>
  import('./units/g3-multiplication-division/MultiplicationDivisionStudio.tsx').then((m) => ({
    default: m.MultiplicationDivisionStudio,
  }))
);
const G3FractionsNumberLineStudio = retryableLazy(() =>
  import('./units/g3-fractions-number-line/FractionsNumberLineStudio.tsx').then((m) => ({
    default: m.FractionsNumberLineStudio,
  }))
);
const G3MeasurementTimeStudio = retryableLazy(() =>
  import('./units/g3-measurement-time/MeasurementTimeStudio.tsx').then((m) => ({
    default: m.MeasurementTimeStudio,
  }))
);
const G3ShapesPerimeterStudio = retryableLazy(() =>
  import('./units/g3-shapes-perimeter/ShapesPerimeterStudio.tsx').then((m) => ({
    default: m.ShapesPerimeterStudio,
  }))
);

// Grade 4 · All 7 Units
const G4FactorsMultiplesStudio = retryableLazy(() =>
  import('./units/g4-factors-multiples/FactorsMultiplesStudio.tsx').then((m) => ({
    default: m.FactorsMultiplesStudio,
  }))
);
const G4FractionEquivalenceStudio = retryableLazy(() =>
  import('./units/g4-fraction-equivalence/FractionEquivalenceStudio.tsx').then((m) => ({
    default: m.FractionEquivalenceStudio,
  }))
);
const G4FractionOperationsStudio = retryableLazy(() =>
  import('./units/g4-fraction-operations/FractionOperationsStudio.tsx').then((m) => ({
    default: m.FractionOperationsStudio,
  }))
);
const G4PlaceValueDecimalsStudio = retryableLazy(() =>
  import('./units/g4-place-value-decimals/PlaceValueDecimalsStudio.tsx').then((m) => ({
    default: m.PlaceValueDecimalsStudio,
  }))
);
const G4ComparisonMeasurementStudio = retryableLazy(() =>
  import('./units/g4-comparison-measurement/ComparisonMeasurementStudio.tsx').then((m) => ({
    default: m.ComparisonMeasurementStudio,
  }))
);
const G4MultiDigitOpsStudio = retryableLazy(() =>
  import('./units/g4-multi-digit-ops/MultiDigitOpsStudio.tsx').then((m) => ({
    default: m.MultiDigitOpsStudio,
  }))
);
const G4AnglesShapesStudio = retryableLazy(() =>
  import('./units/g4-angles-shapes/AnglesShapesStudio.tsx').then((m) => ({
    default: m.AnglesShapesStudio,
  }))
);

// Grade 5 · All 7 Units
const BoxDivisionStudio = retryableLazy(() =>
  import('./units/box-division/BoxDivisionStudio.tsx').then((m) => ({ default: m.BoxDivisionStudio }))
);
const CoordinatePlaneStudio = retryableLazy(() =>
  import('./units/coordinate-plane/CoordinatePlaneStudio.tsx').then((m) => ({ default: m.CoordinatePlaneStudio }))
);
const DecimalsAddSubStudio = retryableLazy(() =>
  import('./units/decimals-add-sub/DecimalsAddSubStudio.tsx').then((m) => ({ default: m.DecimalsAddSubStudio }))
);
const DecimalsDivideStudio = retryableLazy(() =>
  import('./units/decimals-divide/DecimalsDivideStudio.tsx').then((m) => ({ default: m.DecimalsDivideStudio }))
);
const DecimalsMultiplyStudio = retryableLazy(() =>
  import('./units/decimals-multiply/DecimalsMultiplyStudio.tsx').then((m) => ({ default: m.DecimalsMultiplyStudio }))
);
const DecimalsPlaceValueStudio = retryableLazy(() =>
  import('./units/decimals-place-value/DecimalsPlaceValueStudio.tsx').then((m) => ({
    default: m.DecimalsPlaceValueStudio,
  }))
);
const FractionsDivisionStudio = retryableLazy(() =>
  import('./units/fractions-division/FractionsDivisionStudio.tsx').then((m) => ({
    default: m.FractionsDivisionStudio,
  }))
);
const FractionsOpsStudio = retryableLazy(() =>
  import('./units/fractions-ops/FractionsOpsStudio.tsx').then((m) => ({ default: m.FractionsOpsStudio }))
);
const FractionsUnlikeStudio = retryableLazy(() =>
  import('./units/fractions-unlike/FractionsUnlikeStudio.tsx').then((m) => ({ default: m.FractionsUnlikeStudio }))
);
const PowersOfTenStudio = retryableLazy(() =>
  import('./units/powers-of-ten/PowersOfTenStudio.tsx').then((m) => ({ default: m.PowersOfTenStudio }))
);
const VolumeStudio = retryableLazy(() =>
  import('./units/volume/VolumeStudio.tsx').then((m) => ({ default: m.VolumeStudio }))
);
const WholeMultiplyStudio = retryableLazy(() =>
  import('./units/whole-multiply/WholeMultiplyStudio.tsx').then((m) => ({ default: m.WholeMultiplyStudio }))
);

function StudioLoadingCard() {
  return (
    <main className="mx-auto max-w-6xl px-3 py-6 sm:px-5">
      <div
        role="status"
        aria-live="polite"
        className="studio-card flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border-warm)] border-t-teal-700" />
        <p className="text-sm font-extrabold text-[var(--ink-muted)]">Loading Elementary Math...</p>
      </div>
    </main>
  );
}

function MathStudioShell() {
  const { path, params, navigate, updateParams, getShareUrl } = useHashRoute();
  const { classDisplay, keypadOpen, scratchPadOpen, effectiveScratchPadPolicy, scratchPadState } = useClassroom();
  const [bookmarkToastGrade, setBookmarkToastGrade] = useState<GradeId | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glossaryInitialGrade, setGlossaryInitialGrade] = useState<GradeId | 'all'>('all');
  const [boundaryResetSeq, setBoundaryResetSeq] = useState(0);
  const [isMdUp, setIsMdUp] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsMdUp(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const navigateAndReset = (nextPath: string, nextParams?: Record<string, string>) => {
    setBoundaryResetSeq((seq) => seq + 1);
    navigate(nextPath, nextParams);
  };

  const openGlossary = (initialGrade: GradeId | 'all' = 'all') => {
    setGlossaryInitialGrade(initialGrade);
    setGlossaryOpen(true);
  };

  const boundaryResetKey = `${path}#${boundaryResetSeq}`;

  const meta = getRouteMeta(path);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = meta.showBack ? `${meta.title} · Elementary Math` : 'Elementary Math';
  }, [meta.showBack, meta.title]);

  const prevPathRef = useRef(path);
  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = path;
    if (bookmarkToastGrade !== null && prevPath !== path && path !== `/grade-${bookmarkToastGrade}`) {
      setBookmarkToastGrade(null);
    }
  }, [bookmarkToastGrade, path]);

  let backPath = meta.backPath;
  let backLabel =
    meta.backPath === '/' ? 'Back to All Grades' : meta.grade ? `Back to Grade ${meta.grade} Hub` : 'Back';

  if (
    (path === '/exit-ticket' || path === '/review-packet' || path === '/word-problems' || path === '/warm-up') &&
    (params.grade === '3' || params.grade === '4' || params.grade === '5')
  ) {
    backPath = `/grade-${params.grade}`;
    backLabel = `Back to Grade ${params.grade} Hub`;
  }

  const effectiveScratchDock =
    scratchPadOpen && effectiveScratchPadPolicy !== 'off'
      ? resolveEffectiveDockMode(scratchPadState.dockMode, isMdUp, effectiveScratchPadPolicy)
      : null;

  const keypadBottomClearance = keypadOpen
    ? classDisplay
      ? 'pb-[344px] sm:pb-[420px]'
      : 'pb-[296px] sm:pb-[360px]'
    : 'pb-10 sm:pb-14';

  const scratchShellClass =
    effectiveScratchDock === 'right'
      ? 'app-shell-scratch-right'
      : effectiveScratchDock === 'left'
        ? 'app-shell-scratch-left'
        : effectiveScratchDock === 'bottom'
          ? 'app-shell-scratch-bottom'
          : effectiveScratchDock === 'float'
            ? 'app-shell-scratch-float'
            : '';

  const shellPaddingClass =
    effectiveScratchDock === 'bottom'
      ? keypadOpen
        ? 'app-shell-dock-bottom-keypad'
        : 'app-shell-dock-bottom'
      : effectiveScratchDock === 'right'
        ? `${keypadBottomClearance} ${
            effectiveScratchPadPolicy === 'focus' ? 'app-shell-dock-focus-right' : 'app-shell-dock-right'
          }`
        : effectiveScratchDock === 'left'
          ? `${keypadBottomClearance} ${
              effectiveScratchPadPolicy === 'focus' ? 'app-shell-dock-focus-left' : 'app-shell-dock-left'
            }`
          : keypadBottomClearance;

  return (
    <div id="app-shell" className={`relative isolate min-h-screen${scratchShellClass ? ` ${scratchShellClass}` : ''}`}>
      <AppHeader
        title={meta.title}
        subtitle={meta.subtitle}
        showBack={meta.showBack}
        onBack={() => navigateAndReset(backPath)}
        onHome={() => navigateAndReset('/')}
        backLabel={backLabel}
        shareUrl={getShareUrl()}
        onOpenGlossary={() => openGlossary(meta.grade ?? 'all')}
      />

      <NotebookScribblesLayer grade={meta.grade} />

      <div className="relative z-10">
        <div className={shellPaddingClass}>
        <div id="app-shell-workspace" className="@container min-w-0">
        <StudioErrorBoundary resetKey={boundaryResetKey} onGoHome={() => navigateAndReset('/')}>
          <Suspense fallback={<StudioLoadingCard />}>
        {path === '/grade-3' ? (
          <GradeHubPage grade={3} onNavigate={navigate} onOpenGlossary={() => openGlossary(3)} />
        ) : path === '/grade-4' ? (
          <GradeHubPage grade={4} onNavigate={navigate} onOpenGlossary={() => openGlossary(4)} />
        ) : path === '/grade-5' ? (
          <GradeHubPage grade={5} onNavigate={navigate} onOpenGlossary={() => openGlossary(5)} />
        ) : path === '/g3/unit-1/equal-groups' ? (
          <G3EqualGroupsStudio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-1/scaled-graphs' ? (
          <G3ScaledGraphsStudio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-2/area-multiplication' ? (
          <G3AreaMultiplicationStudio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-3/add-sub-1000' ? (
          <G3AddSub1000Studio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-4/multiplication-division' ? (
          <G3MultiplicationDivisionStudio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-5/fractions-number-line' ? (
          <G3FractionsNumberLineStudio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-6/measurement-time' ? (
          <G3MeasurementTimeStudio params={params} updateParams={updateParams} />
        ) : path === '/g3/unit-7/shapes-perimeter' ? (
          <G3ShapesPerimeterStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-1/factors-multiples' ? (
          <G4FactorsMultiplesStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-2/fraction-equivalence' ? (
          <G4FractionEquivalenceStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-3/fraction-operations' ? (
          <G4FractionOperationsStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-4/place-value-decimals' ? (
          <G4PlaceValueDecimalsStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-5/comparison-measurement' ? (
          <G4ComparisonMeasurementStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-6/multi-digit-ops' ? (
          <G4MultiDigitOpsStudio params={params} updateParams={updateParams} />
        ) : path === '/g4/unit-7/angles-shapes' ? (
          <G4AnglesShapesStudio params={params} updateParams={updateParams} />
        ) : path === '/unit-1/volume' ? (
          <VolumeStudio params={params} updateParams={updateParams} />
        ) : path === '/unit-2/fractions-division' ? (
          <FractionsDivisionStudio params={params} updateParams={updateParams} />
        ) : path === '/unit-3/fraction-ops' ? (
          <FractionsOpsStudio params={params} updateParams={updateParams} />
        ) : path === '/unit-4/multiply' ? (
          <WholeMultiplyStudio params={params} updateParams={updateParams} />
        ) : path === '/division' ? (
          <BoxDivisionStudio params={params} updateParams={updateParams} />
        ) : path === '/decimals/place-value' ? (
          <DecimalsPlaceValueStudio params={params} updateParams={updateParams} />
        ) : path === '/decimals/add-subtract' ? (
          <DecimalsAddSubStudio params={params} updateParams={updateParams} />
        ) : path === '/unit-6/powers-of-10' ? (
          <PowersOfTenStudio params={params} updateParams={updateParams} />
        ) : path === '/decimals/multiply' ? (
          <DecimalsMultiplyStudio params={params} updateParams={updateParams} />
        ) : path === '/decimals/divide' ? (
          <DecimalsDivideStudio params={params} updateParams={updateParams} />
        ) : path === '/unit-6/unlike-fractions' ? (
          <FractionsUnlikeStudio params={params} updateParams={updateParams} />
        ) : path === '/warm-up' ? (
          <WarmUpPage params={params} updateParams={updateParams} onNavigate={navigate} />
        ) : path === '/exit-ticket' ? (
          <ExitTicketPage params={params} updateParams={updateParams} />
        ) : path === '/review-packet' ? (
          <ReviewPacketPage params={params} updateParams={updateParams} />
        ) : path === '/word-problems' ? (
          <WordProblemStudioPage params={params} updateParams={updateParams} />
        ) : path === '/unit-7/coordinate-plane' ? (
          <CoordinatePlaneStudio params={params} updateParams={updateParams} />
        ) : (
          <LaunchPage
            onNavigate={navigate}
            onBookmarkGrade={setBookmarkToastGrade}
            onOpenGlossary={() => openGlossary('all')}
          />
        )}
          </Suspense>
        </StudioErrorBoundary>
        </div>
        </div>
      </div>

      {bookmarkToastGrade !== null && path === `/grade-${bookmarkToastGrade}` && (
        <BookmarkToast
          grade={bookmarkToastGrade}
          shareUrl={getShareUrl()}
          onDismiss={() => setBookmarkToastGrade(null)}
        />
      )}

      {keypadOpen && (
        <StudioErrorBoundary resetKey={boundaryResetKey} silent>
          <Suspense fallback={null}>
            <OnScreenKeypad />
          </Suspense>
        </StudioErrorBoundary>
      )}

      {scratchPadOpen && (
        <StudioErrorBoundary resetKey={boundaryResetKey} silent>
          <Suspense fallback={null}>
            <ScratchPadOverlay />
          </Suspense>
        </StudioErrorBoundary>
      )}

      {glossaryOpen && (
        <StudioErrorBoundary resetKey={boundaryResetKey} silent>
          <Suspense fallback={null}>
            <MathGlossaryModal
              open={glossaryOpen}
              initialGrade={glossaryInitialGrade}
              onClose={() => setGlossaryOpen(false)}
              onNavigate={navigateAndReset}
            />
          </Suspense>
        </StudioErrorBoundary>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ClassroomProvider>
      <MathStudioShell />
    </ClassroomProvider>
  );
}
