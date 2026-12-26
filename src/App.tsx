import { Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { AppHeader } from './components/AppHeader.tsx';
import { BookmarkToast } from './components/BookmarkToast.tsx';
import { NotebookScribblesLayer } from './components/NotebookScribblesLayer.tsx';
import { StudioErrorBoundary } from './components/StudioErrorBoundary.tsx';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext.tsx';
import { getAppModule } from './data/appRegistry.ts';
import {
  GRADE_LIST,
  formatGradeLabel,
  getGradeHubPath,
  getRouteMeta,
  parseGradeId,
  type GradeId,
} from './data/curriculum.ts';
import { getStudioRoute } from './data/studioRoutes.ts';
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

export interface ExtraAppComponentProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
  onNavigate?: (path: string, params?: Record<string, string>) => void;
}

export const EXTRA_APP_COMPONENTS: Readonly<Record<string, ComponentType<ExtraAppComponentProps>>> = {};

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

  const baseMeta = getRouteMeta(path);
  const matchedExtraApp = getAppModule(path);
  const meta =
    !baseMeta.showBack && matchedExtraApp && path !== '/'
      ? {
          title: matchedExtraApp.title,
          subtitle: `${matchedExtraApp.domain.toUpperCase()} · ${
            matchedExtraApp.kind === 'tool' ? 'Classroom Tool' : 'Interactive Studio'
          }`,
          showBack: true,
          backPath:
            matchedExtraApp.grade !== undefined ? getGradeHubPath(matchedExtraApp.grade) : '/',
          ...(matchedExtraApp.grade !== undefined ? { grade: matchedExtraApp.grade } : {}),
        }
      : baseMeta;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = meta.showBack ? `${meta.title} · Elementary Math` : 'Elementary Math';
  }, [meta.showBack, meta.title]);

  const prevPathRef = useRef(path);
  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = path;
    if (
      bookmarkToastGrade !== null &&
      prevPath !== path &&
      path !== getGradeHubPath(bookmarkToastGrade)
    ) {
      setBookmarkToastGrade(null);
    }
  }, [bookmarkToastGrade, path]);

  let backPath = meta.backPath;
  let backLabel =
    meta.backPath === '/'
      ? 'Back to All Grades'
      : meta.grade !== undefined
        ? `Back to ${formatGradeLabel(meta.grade)} Hub`
        : 'Back';

  if (
    path === '/exit-ticket' ||
    path === '/review-packet' ||
    path === '/word-problems' ||
    path === '/warm-up'
  ) {
    const parsedParamGrade = parseGradeId(params.grade);
    const matchedParamGrade =
      parsedParamGrade !== null ? GRADE_LIST.find((g) => g.grade === parsedParamGrade) : undefined;
    if (matchedParamGrade) {
      backPath = matchedParamGrade.hubPath;
      backLabel = `Back to ${matchedParamGrade.label} Hub`;
    }
  }

  const matchedGradeHub = GRADE_LIST.find((g) => g.hubPath === path);
  const matchedStudioRoute = getStudioRoute(path);
  const StudioComponent = matchedStudioRoute?.component;
  const ExtraAppComponent =
    matchedExtraApp !== undefined ? EXTRA_APP_COMPONENTS[matchedExtraApp.path] : undefined;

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
        {matchedGradeHub ? (
          <GradeHubPage
            grade={matchedGradeHub.grade}
            onNavigate={navigate}
            onOpenGlossary={() => openGlossary(matchedGradeHub.grade)}
          />
        ) : StudioComponent ? (
          <StudioComponent params={params} updateParams={updateParams} />
        ) : path === '/warm-up' ? (
          <WarmUpPage params={params} updateParams={updateParams} onNavigate={navigate} />
        ) : path === '/exit-ticket' ? (
          <ExitTicketPage params={params} updateParams={updateParams} />
        ) : path === '/review-packet' ? (
          <ReviewPacketPage params={params} updateParams={updateParams} />
        ) : path === '/word-problems' ? (
          <WordProblemStudioPage params={params} updateParams={updateParams} />
        ) : ExtraAppComponent ? (
          <ExtraAppComponent params={params} updateParams={updateParams} onNavigate={navigate} />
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

      {bookmarkToastGrade !== null && path === getGradeHubPath(bookmarkToastGrade) && (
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
