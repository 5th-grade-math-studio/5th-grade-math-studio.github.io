import { lazy, Suspense } from 'react';
import { AppHeader } from './components/AppHeader.tsx';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext.tsx';
import { useHashRoute } from './hooks/useHashRoute.ts';
import { HubPage } from './pages/HubPage.tsx';

const OnScreenKeypad = lazy(() =>
  import('./components/OnScreenKeypad.tsx').then((m) => ({ default: m.OnScreenKeypad }))
);

const ExitTicketPage = lazy(() =>
  import('./pages/ExitTicketPage.tsx').then((m) => ({ default: m.ExitTicketPage }))
);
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
        <p className="text-sm font-extrabold text-[var(--ink-muted)]">Loading Math Studio...</p>
      </div>
    </main>
  );
}

function MathStudioShell() {
  const { path, params, navigate, updateParams, getShareUrl } = useHashRoute();
  const { keypadOpen } = useClassroom();

  let title = '5th-Grade Math Studio';
  let subtitle = '7-Unit Interactive Math Curriculum Lab';
  let showBack = false;

  switch (path) {
    case '/unit-1/volume':
      title = 'Volume & Composite Prisms';
      subtitle = 'Unit 1 · 📦 Volume';
      showBack = true;
      break;
    case '/unit-2/fractions-division':
      title = 'Fractions as Division';
      subtitle = 'Unit 2 · 🥪 Quotients & Multiplication';
      showBack = true;
      break;
    case '/unit-3/fraction-ops':
      title = 'Multiply & Divide Fractions';
      subtitle = 'Unit 3 · 📐 Area, Scaling & Unit ÷';
      showBack = true;
      break;
    case '/unit-4/multiply':
      title = 'Multi-Digit Multiplication';
      subtitle = 'Unit 4 · 🔢 Partial Products & Standard';
      showBack = true;
      break;
    case '/division':
      title = 'Box Division Studio';
      subtitle = 'Unit 4 · 🔢 Multi-Digit Whole Numbers';
      showBack = true;
      break;
    case '/decimals/place-value':
      title = 'Place Value, Compare & Round';
      subtitle = 'Unit 5 · 🔍 Place Value & Decimals';
      showBack = true;
      break;
    case '/decimals/add-subtract':
      title = 'Add & Subtract Decimals';
      subtitle = 'Unit 5 · 🔍 Place Value & Decimals';
      showBack = true;
      break;
    case '/unit-6/powers-of-10':
      title = 'Powers of 10 & Exponents';
      subtitle = 'Unit 6 · ⚡ Decimal & Fraction Ops';
      showBack = true;
      break;
    case '/decimals/multiply':
      title = 'Multiply Decimals';
      subtitle = 'Unit 6 · ⚡ Decimal & Fraction Ops';
      showBack = true;
      break;
    case '/decimals/divide':
      title = 'Divide Decimals';
      subtitle = 'Unit 6 · ⚡ Decimal & Fraction Ops';
      showBack = true;
      break;
    case '/unit-6/unlike-fractions':
      title = 'Add & Subtract Unlike Fractions';
      subtitle = 'Unit 6 · ⚡ 5.NF.A.1 & 5.NF.A.2';
      showBack = true;
      break;
    case '/exit-ticket':
      title = 'Exit Ticket Check';
      subtitle = 'Stateless 3–5 Problem Quick Check';
      showBack = true;
      break;
    case '/unit-7/coordinate-plane':
      title = 'Coordinate Plane & Patterns';
      subtitle = 'Unit 7 · 📍 Shapes & Ordered Pairs';
      showBack = true;
      break;
  }

  return (
    <div id="app-shell" className={`min-h-screen ${keypadOpen ? 'pb-[244px] sm:pb-14' : 'pb-10 sm:pb-14'}`}>
      <AppHeader
        title={title}
        subtitle={subtitle}
        showBack={showBack}
        onBack={() => navigate('/')}
        shareUrl={getShareUrl()}
      />

      <Suspense fallback={<StudioLoadingCard />}>
        {path === '/unit-1/volume' ? (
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
        ) : path === '/unit-7/coordinate-plane' ? (
          <CoordinatePlaneStudio params={params} updateParams={updateParams} />
        ) : (
          <HubPage onNavigate={navigate} />
        )}
      </Suspense>

      {keypadOpen && (
        <Suspense fallback={null}>
          <OnScreenKeypad />
        </Suspense>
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
