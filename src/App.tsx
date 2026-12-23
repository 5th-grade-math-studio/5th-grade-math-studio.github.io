import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader.tsx';
import { BookmarkToast } from './components/BookmarkToast.tsx';
import { NotebookScribblesLayer } from './components/NotebookScribblesLayer.tsx';
import { StudioErrorBoundary } from './components/StudioErrorBoundary.tsx';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext.tsx';
import { getRouteMeta, type GradeId } from './data/curriculum.ts';
import { useHashRoute } from './hooks/useHashRoute.ts';
import { LaunchPage } from './pages/LaunchPage.tsx';

const OnScreenKeypad = lazy(() =>
  import('./components/OnScreenKeypad.tsx').then((m) => ({ default: m.OnScreenKeypad }))
);

const GradeHubPage = lazy(() =>
  import('./pages/GradeHubPage.tsx').then((m) => ({ default: m.GradeHubPage }))
);
const ExitTicketPage = lazy(() =>
  import('./pages/ExitTicketPage.tsx').then((m) => ({ default: m.ExitTicketPage }))
);
const WordProblemStudioPage = lazy(() =>
  import('./pages/WordProblemStudioPage.tsx').then((m) => ({ default: m.WordProblemStudioPage }))
);

// Grade 3 · All 7 Units
const G3EqualGroupsStudio = lazy(() =>
  import('./units/g3-equal-groups/EqualGroupsStudio.tsx').then((m) => ({ default: m.EqualGroupsStudio }))
);
const G3ScaledGraphsStudio = lazy(() =>
  import('./units/g3-scaled-graphs/ScaledGraphsStudio.tsx').then((m) => ({ default: m.ScaledGraphsStudio }))
);
const G3AreaMultiplicationStudio = lazy(() =>
  import('./units/g3-area-multiplication/AreaMultiplicationStudio.tsx').then((m) => ({
    default: m.AreaMultiplicationStudio,
  }))
);
const G3AddSub1000Studio = lazy(() =>
  import('./units/g3-add-sub-1000/AddSub1000Studio.tsx').then((m) => ({
    default: m.AddSub1000Studio,
  }))
);
const G3MultiplicationDivisionStudio = lazy(() =>
  import('./units/g3-multiplication-division/MultiplicationDivisionStudio.tsx').then((m) => ({
    default: m.MultiplicationDivisionStudio,
  }))
);
const G3FractionsNumberLineStudio = lazy(() =>
  import('./units/g3-fractions-number-line/FractionsNumberLineStudio.tsx').then((m) => ({
    default: m.FractionsNumberLineStudio,
  }))
);
const G3MeasurementTimeStudio = lazy(() =>
  import('./units/g3-measurement-time/MeasurementTimeStudio.tsx').then((m) => ({
    default: m.MeasurementTimeStudio,
  }))
);
const G3ShapesPerimeterStudio = lazy(() =>
  import('./units/g3-shapes-perimeter/ShapesPerimeterStudio.tsx').then((m) => ({
    default: m.ShapesPerimeterStudio,
  }))
);

// Grade 4 · All 7 Units
const G4FactorsMultiplesStudio = lazy(() =>
  import('./units/g4-factors-multiples/FactorsMultiplesStudio.tsx').then((m) => ({
    default: m.FactorsMultiplesStudio,
  }))
);
const G4FractionEquivalenceStudio = lazy(() =>
  import('./units/g4-fraction-equivalence/FractionEquivalenceStudio.tsx').then((m) => ({
    default: m.FractionEquivalenceStudio,
  }))
);
const G4FractionOperationsStudio = lazy(() =>
  import('./units/g4-fraction-operations/FractionOperationsStudio.tsx').then((m) => ({
    default: m.FractionOperationsStudio,
  }))
);
const G4PlaceValueDecimalsStudio = lazy(() =>
  import('./units/g4-place-value-decimals/PlaceValueDecimalsStudio.tsx').then((m) => ({
    default: m.PlaceValueDecimalsStudio,
  }))
);
const G4ComparisonMeasurementStudio = lazy(() =>
  import('./units/g4-comparison-measurement/ComparisonMeasurementStudio.tsx').then((m) => ({
    default: m.ComparisonMeasurementStudio,
  }))
);
const G4MultiDigitOpsStudio = lazy(() =>
  import('./units/g4-multi-digit-ops/MultiDigitOpsStudio.tsx').then((m) => ({
    default: m.MultiDigitOpsStudio,
  }))
);
const G4AnglesShapesStudio = lazy(() =>
  import('./units/g4-angles-shapes/AnglesShapesStudio.tsx').then((m) => ({
    default: m.AnglesShapesStudio,
  }))
);

// Grade 5 · All 7 Units
const BoxDivisionStudio = lazy(() =>
  import('./units/box-division/BoxDivisionStudio.tsx').then((m) => ({ default: m.BoxDivisionStudio }))
);
const CoordinatePlaneStudio = lazy(() =>
  import('./units/coordinate-plane/CoordinatePlaneStudio.tsx').then((m) => ({ default: m.CoordinatePlaneStudio }))
);
const DecimalsAddSubStudio = lazy(() =>
  import('./units/decimals-add-sub/DecimalsAddSubStudio.tsx').then((m) => ({ default: m.DecimalsAddSubStudio }))
);
const DecimalsDivideStudio = lazy(() =>
  import('./units/decimals-divide/DecimalsDivideStudio.tsx').then((m) => ({ default: m.DecimalsDivideStudio }))
);
const DecimalsMultiplyStudio = lazy(() =>
  import('./units/decimals-multiply/DecimalsMultiplyStudio.tsx').then((m) => ({ default: m.DecimalsMultiplyStudio }))
);
const DecimalsPlaceValueStudio = lazy(() =>
  import('./units/decimals-place-value/DecimalsPlaceValueStudio.tsx').then((m) => ({
    default: m.DecimalsPlaceValueStudio,
  }))
);
const FractionsDivisionStudio = lazy(() =>
  import('./units/fractions-division/FractionsDivisionStudio.tsx').then((m) => ({
    default: m.FractionsDivisionStudio,
  }))
);
const FractionsOpsStudio = lazy(() =>
  import('./units/fractions-ops/FractionsOpsStudio.tsx').then((m) => ({ default: m.FractionsOpsStudio }))
);
const FractionsUnlikeStudio = lazy(() =>
  import('./units/fractions-unlike/FractionsUnlikeStudio.tsx').then((m) => ({ default: m.FractionsUnlikeStudio }))
);
const PowersOfTenStudio = lazy(() =>
  import('./units/powers-of-ten/PowersOfTenStudio.tsx').then((m) => ({ default: m.PowersOfTenStudio }))
);
const VolumeStudio = lazy(() =>
  import('./units/volume/VolumeStudio.tsx').then((m) => ({ default: m.VolumeStudio }))
);
const WholeMultiplyStudio = lazy(() =>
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
  const { keypadOpen } = useClassroom();
  const [bookmarkToastGrade, setBookmarkToastGrade] = useState<GradeId | null>(null);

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
    (path === '/exit-ticket' || path === '/word-problems') &&
    (params.grade === '3' || params.grade === '4' || params.grade === '5')
  ) {
    backPath = `/grade-${params.grade}`;
    backLabel = `Back to Grade ${params.grade} Hub`;
  }

  return (
    <div id="app-shell" className={`relative isolate min-h-screen ${keypadOpen ? 'pb-[280px] sm:pb-14' : 'pb-10 sm:pb-14'}`}>
      <NotebookScribblesLayer grade={meta.grade} />

      <AppHeader
        title={meta.title}
        subtitle={meta.subtitle}
        showBack={meta.showBack}
        onBack={() => navigate(backPath)}
        onHome={() => navigate('/')}
        backLabel={backLabel}
        shareUrl={getShareUrl()}
      />

      <div className="relative z-10">
        <StudioErrorBoundary resetKey={path} onGoHome={() => navigate('/')}>
        <Suspense fallback={<StudioLoadingCard />}>
        {path === '/grade-3' ? (
          <GradeHubPage grade={3} onNavigate={navigate} />
        ) : path === '/grade-4' ? (
          <GradeHubPage grade={4} onNavigate={navigate} />
        ) : path === '/grade-5' ? (
          <GradeHubPage grade={5} onNavigate={navigate} />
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
        ) : path === '/exit-ticket' ? (
          <ExitTicketPage params={params} updateParams={updateParams} />
        ) : path === '/word-problems' ? (
          <WordProblemStudioPage params={params} updateParams={updateParams} />
        ) : path === '/unit-7/coordinate-plane' ? (
          <CoordinatePlaneStudio params={params} updateParams={updateParams} />
        ) : (
          <LaunchPage onNavigate={navigate} onBookmarkGrade={setBookmarkToastGrade} />
        )}
        </Suspense>
        </StudioErrorBoundary>
      </div>

      {bookmarkToastGrade !== null && path === `/grade-${bookmarkToastGrade}` && (
        <BookmarkToast
          grade={bookmarkToastGrade}
          shareUrl={getShareUrl()}
          onDismiss={() => setBookmarkToastGrade(null)}
        />
      )}

      {keypadOpen && (
        <StudioErrorBoundary resetKey={path} silent>
          <Suspense fallback={null}>
            <OnScreenKeypad />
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
