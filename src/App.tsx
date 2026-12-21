import { AppHeader } from './components/AppHeader.tsx';
import { OnScreenKeypad } from './components/OnScreenKeypad.tsx';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext.tsx';
import { useHashRoute } from './hooks/useHashRoute.ts';
import { HubPage } from './pages/HubPage.tsx';
import { BoxDivisionStudio } from './units/box-division/BoxDivisionStudio.tsx';
import { CoordinatePlaneStudio } from './units/coordinate-plane/CoordinatePlaneStudio.tsx';
import { DecimalsAddSubStudio } from './units/decimals-add-sub/DecimalsAddSubStudio.tsx';
import { DecimalsDivideStudio } from './units/decimals-divide/DecimalsDivideStudio.tsx';
import { DecimalsMultiplyStudio } from './units/decimals-multiply/DecimalsMultiplyStudio.tsx';
import { DecimalsPlaceValueStudio } from './units/decimals-place-value/DecimalsPlaceValueStudio.tsx';
import { FractionsDivisionStudio } from './units/fractions-division/FractionsDivisionStudio.tsx';
import { FractionsOpsStudio } from './units/fractions-ops/FractionsOpsStudio.tsx';
import { PowersOfTenStudio } from './units/powers-of-ten/PowersOfTenStudio.tsx';
import { VolumeStudio } from './units/volume/VolumeStudio.tsx';
import { WholeMultiplyStudio } from './units/whole-multiply/WholeMultiplyStudio.tsx';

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
    case '/unit-7/coordinate-plane':
      title = 'Coordinate Plane & Patterns';
      subtitle = 'Unit 7 · 📍 Shapes & Ordered Pairs';
      showBack = true;
      break;
  }

  return (
    <div className={`min-h-screen ${keypadOpen ? 'pb-[244px] sm:pb-14' : 'pb-10 sm:pb-14'}`}>
      <AppHeader
        title={title}
        subtitle={subtitle}
        showBack={showBack}
        onBack={() => navigate('/')}
        shareUrl={getShareUrl()}
      />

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
      ) : path === '/unit-7/coordinate-plane' ? (
        <CoordinatePlaneStudio params={params} updateParams={updateParams} />
      ) : (
        <HubPage onNavigate={navigate} />
      )}

      <OnScreenKeypad />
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
