import { AppHeader } from './components/AppHeader.tsx';
import { OnScreenKeypad } from './components/OnScreenKeypad.tsx';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext.tsx';
import { useHashRoute } from './hooks/useHashRoute.ts';
import { HubPage } from './pages/HubPage.tsx';
import { BoxDivisionStudio } from './units/box-division/BoxDivisionStudio.tsx';
import { DecimalsAddSubStudio } from './units/decimals-add-sub/DecimalsAddSubStudio.tsx';
import { DecimalsDivideStudio } from './units/decimals-divide/DecimalsDivideStudio.tsx';
import { DecimalsMultiplyStudio } from './units/decimals-multiply/DecimalsMultiplyStudio.tsx';
import { DecimalsPlaceValueStudio } from './units/decimals-place-value/DecimalsPlaceValueStudio.tsx';

function MathStudioShell() {
  const { path, params, navigate, updateParams, getShareUrl } = useHashRoute();
  const { keypadOpen } = useClassroom();

  let title = '5th-Grade Math Studio';
  let subtitle = 'Interactive Place-Value & Visual Math Lab';
  let showBack = false;

  if (path === '/division') {
    title = 'Box Division Studio';
    subtitle = 'Unit 1 · Place-Value Area Model';
    showBack = true;
  } else if (path === '/decimals/place-value') {
    title = 'Decimals: Place Value, Compare & Round';
    subtitle = 'Unit 2, Lesson 1 · Visual Decimal Suite';
    showBack = true;
  } else if (path === '/decimals/add-subtract') {
    title = 'Add & Subtract Decimals';
    subtitle = 'Unit 2, Lesson 2 · Column Grids & Hundredths Flats';
    showBack = true;
  } else if (path === '/decimals/multiply') {
    title = 'Multiply Decimals';
    subtitle = 'Unit 2, Lesson 3 · Overlap Grid & Area Model';
    showBack = true;
  } else if (path === '/decimals/divide') {
    title = 'Divide Decimals';
    subtitle = 'Unit 2, Lesson 4 · Decimal Box Division & Shift';
    showBack = true;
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

      {path === '/division' ? (
        <BoxDivisionStudio params={params} updateParams={updateParams} />
      ) : path === '/decimals/place-value' ? (
        <DecimalsPlaceValueStudio params={params} updateParams={updateParams} />
      ) : path === '/decimals/add-subtract' ? (
        <DecimalsAddSubStudio params={params} updateParams={updateParams} />
      ) : path === '/decimals/multiply' ? (
        <DecimalsMultiplyStudio params={params} updateParams={updateParams} />
      ) : path === '/decimals/divide' ? (
        <DecimalsDivideStudio params={params} updateParams={updateParams} />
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
