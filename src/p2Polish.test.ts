/// <reference types="vite/client" />
import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderHighlightedScenario, renderHighlightedSegments } from './components/StoryContextCard.tsx';
import { formatMixed, parseFractionInput, toMixedNumber } from './math/fractions.ts';
import exitTicketPageSource from './pages/ExitTicketPage.tsx?raw';
import wordProblemStudioPageSource from './pages/WordProblemStudioPage.tsx?raw';

const studioSources = import.meta.glob<string>('./units/**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const allTsxSources = import.meta.glob<string>('./**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const MULTI_TAB_STUDIOS = [
  // Grade 5 (7)
  './units/coordinate-plane/CoordinatePlaneStudio.tsx',
  './units/decimals-multiply/DecimalsMultiplyStudio.tsx',
  './units/decimals-place-value/DecimalsPlaceValueStudio.tsx',
  './units/fractions-division/FractionsDivisionStudio.tsx',
  './units/fractions-ops/FractionsOpsStudio.tsx',
  './units/powers-of-ten/PowersOfTenStudio.tsx',
  './units/volume/VolumeStudio.tsx',
  // Grade 3 (6)
  './units/g3-area-multiplication/AreaMultiplicationStudio.tsx',
  './units/g3-add-sub-1000/AddSub1000Studio.tsx',
  './units/g3-multiplication-division/MultiplicationDivisionStudio.tsx',
  './units/g3-fractions-number-line/FractionsNumberLineStudio.tsx',
  './units/g3-measurement-time/MeasurementTimeStudio.tsx',
  './units/g3-shapes-perimeter/ShapesPerimeterStudio.tsx',
  // Grade 4 (7)
  './units/g4-factors-multiples/FactorsMultiplesStudio.tsx',
  './units/g4-fraction-equivalence/FractionEquivalenceStudio.tsx',
  './units/g4-fraction-operations/FractionOperationsStudio.tsx',
  './units/g4-place-value-decimals/PlaceValueDecimalsStudio.tsx',
  './units/g4-comparison-measurement/ComparisonMeasurementStudio.tsx',
  './units/g4-multi-digit-ops/MultiDigitOpsStudio.tsx',
  './units/g4-angles-shapes/AnglesShapesStudio.tsx',
] as const;

const SHELL_MULTI_TAB_STUDIOS = [
  // Kindergarten (7)
  './units/gk-counting-10/Counting10Studio.tsx',
  './units/gk-compare-numbers/CompareNumbersStudio.tsx',
  './units/gk-flat-shapes/FlatShapesStudio.tsx',
  './units/gk-add-sub-stories/AddSubStoriesStudio.tsx',
  './units/gk-make-10/Make10Studio.tsx',
  './units/gk-teen-numbers/TeenNumbersStudio.tsx',
  './units/gk-solid-shapes-measure/SolidShapesMeasureStudio.tsx',
  // Grade 1 (7)
  './units/g1-add-sub-data/AddSubDataStudio.tsx',
  './units/g1-story-problems/StoryProblemsStudio.tsx',
  './units/g1-within-20/Within20Studio.tsx',
  './units/g1-numbers-to-99/NumbersTo99Studio.tsx',
  './units/g1-adding-within-100/AddingWithin100Studio.tsx',
  './units/g1-length-measurement/LengthMeasurementStudio.tsx',
  './units/g1-geometry-time/GeometryTimeStudio.tsx',
  // Grade 2 (7)
  './units/g2-add-sub-data/AddSubDataStudio.tsx',
  './units/g2-add-sub-100/AddSub100Studio.tsx',
  './units/g2-measuring-length/MeasuringLengthStudio.tsx',
  './units/g2-number-line-ops/NumberLineOpsStudio.tsx',
  './units/g2-numbers-to-1000/NumbersTo1000Studio.tsx',
  './units/g2-geometry-time-money/GeometryTimeMoneyStudio.tsx',
  './units/g2-add-sub-1000-arrays/AddSub1000ArraysStudio.tsx',
] as const;

const SINGLE_TAB_STUDIOS = [
  './units/box-division/BoxDivisionStudio.tsx',
  './units/decimals-add-sub/DecimalsAddSubStudio.tsx',
  './units/decimals-divide/DecimalsDivideStudio.tsx',
  './units/fractions-unlike/FractionsUnlikeStudio.tsx',
  './units/whole-multiply/WholeMultiplyStudio.tsx',
  './units/g3-equal-groups/EqualGroupsStudio.tsx',
  './units/g3-scaled-graphs/ScaledGraphsStudio.tsx',
] as const;

const GRADE_5_STUDIOS = [
  './units/box-division/BoxDivisionStudio.tsx',
  './units/coordinate-plane/CoordinatePlaneStudio.tsx',
  './units/decimals-add-sub/DecimalsAddSubStudio.tsx',
  './units/decimals-divide/DecimalsDivideStudio.tsx',
  './units/decimals-multiply/DecimalsMultiplyStudio.tsx',
  './units/decimals-place-value/DecimalsPlaceValueStudio.tsx',
  './units/fractions-division/FractionsDivisionStudio.tsx',
  './units/fractions-ops/FractionsOpsStudio.tsx',
  './units/fractions-unlike/FractionsUnlikeStudio.tsx',
  './units/powers-of-ten/PowersOfTenStudio.tsx',
  './units/volume/VolumeStudio.tsx',
  './units/whole-multiply/WholeMultiplyStudio.tsx',
] as const;

describe('P2 Polish acceptance and regression checks', () => {
  it('R1: all 48 studios import and render StoryContextCard with buildWordProblem', () => {
    const entries = Object.entries(studioSources);
    expect(entries).toHaveLength(48);

    for (const [file, src] of entries) {
      expect(src, `${file} must import StoryContextCard`).toMatch(
        /import\s*\{[^}]*\bStoryContextCard\b[^}]*\}\s*from/
      );
      expect(src, `${file} must render <StoryContextCard>`).toContain('<StoryContextCard');
      expect(src, `${file} must import buildWordProblem`).toMatch(
        /import\s*\{[^}]*\bbuildWordProblem\b[^}]*\}\s*from/
      );
      expect(src, `${file} must invoke buildWordProblem(...)`).toMatch(/\bbuildWordProblem\s*\(/);
    }
  });

  it('R2: all 48 studios provide Demo Auto-Play/Pause, speed-enabled studios provide Slow/Normal/Fast + SPEED_MS or useStudioShell, and FractionsOpsStudio/CoordinatePlaneStudio include aria-pressed and StrictMode-safe timer sound', () => {
    const entries = Object.entries(studioSources);
    expect(entries).toHaveLength(48);

    const fixedDelayStudios = new Set<string>([]);
    const shellHandledStudios = new Set<string>(SHELL_MULTI_TAB_STUDIOS);
    const legacyHeightStudios = new Set<string>([]);

    for (const [file, src] of entries) {
      expect(src, `${file} must provide Auto-Play control`).toContain('Auto-Play');
      expect(src, `${file} must provide Pause control`).toContain('Pause');
      if (legacyHeightStudios.has(file)) {
        expect(src, `${file} uses legacy Demo button height`).toContain('min-h-[36px]');
      } else {
        expect(src, `${file} must enforce min-h-[44px] touch targets`).toContain('min-h-[44px]');
      }

      if (shellHandledStudios.has(file)) {
        expect(src, `${file} must use useStudioShell`).toContain('useStudioShell');
        expect(src, `${file} must provide Slow speed control`).toMatch(/\bslow\b/i);
        expect(src, `${file} must provide Normal speed control`).toMatch(/\bnormal\b/i);
        expect(src, `${file} must provide Fast speed control`).toMatch(/\bfast\b/i);
      } else if (!fixedDelayStudios.has(file)) {
        expect(src, `${file} must define SPEED_MS`).toContain('SPEED_MS');
        expect(src, `${file} must provide Slow speed control`).toMatch(/\bslow\b/i);
        expect(src, `${file} must provide Normal speed control`).toMatch(/\bnormal\b/i);
        expect(src, `${file} must provide Fast speed control`).toMatch(/\bfast\b/i);
      }
    }

    for (const file of [
      './units/fractions-division/FractionsDivisionStudio.tsx',
      './units/powers-of-ten/PowersOfTenStudio.tsx',
      './units/fractions-ops/FractionsOpsStudio.tsx',
      './units/coordinate-plane/CoordinatePlaneStudio.tsx',
    ]) {
      const src = studioSources[file];
      expect(src, `${file} missing from studioSources`).toBeDefined();
      expect(src, `${file} must define SPEED_MS`).toContain('SPEED_MS');

      const buttons = src.match(/<button\b[\s\S]*?<\/button>/g) ?? [];
      const autoPlayBtn = buttons.find((b) => b.includes('Auto-Play') && b.includes('Pause'));
      expect(autoPlayBtn, `${file} must have Auto-Play/Pause button`).toBeDefined();
      expect(autoPlayBtn!, `${file} Auto-Play button must include aria-pressed`).toMatch(
        /aria-pressed=\{[^}]*(?:demoPlaying|autoPlay|playing)/i
      );
      expect(autoPlayBtn!, `${file} Auto-Play button must include min-h-[44px]`).toContain('min-h-[44px]');

      const speedBtn = buttons.find((b) => /aria-pressed=\{[^}]*(?:demoSpeed|speed)\s*===/i.test(b));
      expect(speedBtn, `${file} speed buttons must include aria-pressed`).toBeDefined();
      expect(speedBtn!, `${file} speed buttons must include min-h-[44px]`).toContain('min-h-[44px]');

      // StrictMode-safe timer: playSound must be called directly in setTimeout callback, never inside setDemoStep((prev) => ...)
      expect(src, `${file} must not call playSound inside setDemoStep updater`).not.toMatch(
        /setDemoStep\s*\(\s*\([^)]*\)\s*=>\s*\{[\s\S]*?\bplaySound\b/
      );
      expect(src, `${file} must call setDemoStep(next) and playSound inside setTimeout`).toMatch(
        /window\.setTimeout\s*\([\s\S]*?setDemoStep\s*\(\s*next\s*\)[\s\S]*?playSound\s*\(/
      );
    }
  });

  it('R3: all 20 legacy multi-tab studios and 21 useStudioShell K–2 multi-tab studios define parseTab and sync params.tab', () => {
    expect(MULTI_TAB_STUDIOS).toHaveLength(20);
    expect(SHELL_MULTI_TAB_STUDIOS).toHaveLength(21);
    expect(SINGLE_TAB_STUDIOS).toHaveLength(7);

    for (const file of MULTI_TAB_STUDIOS) {
      const src = studioSources[file];
      expect(src, `${file} missing from studioSources`).toBeDefined();
      expect(src, `${file} must define parseTab`).toMatch(/\b(?:function|const)\s+parseTab\b/);
      expect(src, `${file} must call parseTab(params.tab)`).toContain('parseTab(params.tab)');
      expect(src, `${file} must have useEffect depending on params.tab`).toMatch(
        /\},\s*\[[^\]]*\bparams\.tab\b[^\]]*\]\s*\)/
      );
      expect(src, `${file} must use useRef for tab sync`).toMatch(/\buseRef\b/);
      expect(src, `${file} must read a tab ref (.current) during sync`).toMatch(/\b\w*tab\w*Ref\.current\b/i);
    }

    for (const file of SHELL_MULTI_TAB_STUDIOS) {
      const src = studioSources[file];
      expect(src, `${file} missing from studioSources`).toBeDefined();
      expect(src, `${file} must define parseTab`).toMatch(/\b(?:function|const)\s+parseTab\b/);
      expect(src, `${file} must use useStudioShell`).toContain('useStudioShell');
      expect(src, `${file} must pass parseTab to useStudioShell`).toContain('parseTab');
    }

    for (const file of SINGLE_TAB_STUDIOS) {
      const src = studioSources[file];
      expect(src, `${file} missing from studioSources`).toBeDefined();
      expect(src, `${file} is single-tab and should not reference params.tab`).not.toContain('params.tab');
    }
  });

  it('R4: zero <input type="number"> across all .tsx files and K–4 studios use type="text" + inputMode="numeric"', () => {
    const tsxEntries = Object.entries(allTsxSources);
    expect(tsxEntries.length).toBeGreaterThan(48);

    const offenders: string[] = [];
    for (const [file, src] of tsxEntries) {
      if (/\btype\s*=\s*["']number["']/.test(src)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);

    const k4Studios = Object.entries(studioSources).filter(
      ([file]) =>
        file.startsWith('./units/gk-') ||
        file.startsWith('./units/g1-') ||
        file.startsWith('./units/g2-') ||
        file.startsWith('./units/g3-') ||
        file.startsWith('./units/g4-')
    );
    expect(k4Studios).toHaveLength(36);

    for (const [file, src] of k4Studios) {
      expect(src, `${file} must use type="text"`).toContain('type="text"');
      expect(src, `${file} must use inputMode="numeric"`).toContain('inputMode="numeric"');
    }
  });

  it('R5a: Grade 5 studios use Show Step/Hide Step instead of Hint/Show Hint/Hide Hint', () => {
    expect(GRADE_5_STUDIOS).toHaveLength(12);

    for (const file of GRADE_5_STUDIOS) {
      const src = studioSources[file];
      expect(src, `${file} missing from studioSources`).toBeDefined();
      expect(src, `${file} must not render Hint button label`).not.toMatch(/>\s*(?:Show\s+|Hide\s+)?Hint\s*</);
      expect(src, `${file} must not contain Show/Hide Hint copy`).not.toMatch(/['"](?:Show|Hide)\s+[Hh]int['"]/);
    }

    for (const file of [
      './units/coordinate-plane/CoordinatePlaneStudio.tsx',
      './units/fractions-division/FractionsDivisionStudio.tsx',
      './units/fractions-ops/FractionsOpsStudio.tsx',
      './units/powers-of-ten/PowersOfTenStudio.tsx',
    ]) {
      expect(studioSources[file], `${file} must use Show Step`).toContain('Show Step');
    }

    expect(
      studioSources['./units/coordinate-plane/CoordinatePlaneStudio.tsx'],
      'CoordinatePlaneStudio.tsx must use Hide Step'
    ).toContain('Hide Step');
  });

  it('R5b: ExitTicketPage and WordProblemStudioPage interactive chips include aria-pressed', () => {
    expect(exitTicketPageSource).toContain('aria-pressed={!studentMode}');
    expect(exitTicketPageSource).toContain('aria-pressed={studentMode}');
    expect(exitTicketPageSource).toContain('aria-pressed={topic === item.id}');
    expect(exitTicketPageSource).toContain('aria-pressed={count === n}');

    expect(wordProblemStudioPageSource).toContain('aria-pressed={topic === item.id}');
    expect(wordProblemStudioPageSource).toContain('aria-pressed={count === n}');
  });

  it('R5c: StoryContextCard boundary highlighter matches whole tokens and rejects partial matches', () => {
    const wholeMatchCases: Array<{ text: string; clue: string; expected: string }> = [
      { text: 'What is the area of the canvas?', clue: 'area', expected: 'area' },
      { text: 'How many seedlings are planted in all?', clue: 'in all', expected: 'in all' },
      { text: 'Jordan buys a sketchbook for $3.45 and pencils.', clue: '$3.45', expected: '$3.45' },
      { text: 'Enlarge the model by a factor of 10² (100).', clue: '10²', expected: '10²' },
      { text: 'A baker pours 1/2 cup of oat flour.', clue: '1/2', expected: '1/2' },
      { text: 'The splash pad is located at (3, 7) on the map.', clue: '(3, 7)', expected: '(3, 7)' },
      { text: 'The splash pad is located at (3, 7) on the map.', clue: '3', expected: '3' },
      { text: 'Jordan buys a sketchbook for $3.45 total.', clue: '3.45', expected: '3.45' },
    ];

    for (const { text, clue, expected } of wholeMatchCases) {
      const segments = renderHighlightedSegments(text, [clue]);
      const highlighted = segments.filter((s) => s.highlight).map((s) => s.text);
      expect(highlighted, `Expected "${clue}" to highlight in "${text}"`).toEqual([expected]);

      const rendered = renderHighlightedScenario(text, [clue]);
      expect(Array.isArray(rendered)).toBe(true);
      const hasMark = (rendered as unknown[]).some(
        (node) => isValidElement(node) && node.type === 'mark'
      );
      expect(hasMark, `Expected <mark> element for "${clue}" in "${text}"`).toBe(true);
    }

    const partialRejectCases: Array<{ text: string; clue: string }> = [
      { text: 'Draw a line on the grid.', clue: 'in' },
      { text: 'Compare both areas side by side.', clue: 'area' },
      { text: 'There are 14 desks in the room.', clue: '4' },
      { text: 'The stadium holds 4,000 fans.', clue: '4' },
      { text: 'The track is 1,400 meters long.', clue: '4' },
      { text: 'A rock weighs 4.75 grams.', clue: '4' },
      { text: 'Shade 1/4 of the fraction strip.', clue: '4' },
      { text: 'Shade 4/5 of the fraction strip.', clue: '4' },
      { text: 'Multiply by a factor of 10².', clue: '10' },
    ];

    for (const { text, clue } of partialRejectCases) {
      const segments = renderHighlightedSegments(text, [clue]);
      const highlighted = segments.filter((s) => s.highlight);
      expect(highlighted, `Expected "${clue}" NOT to match inside "${text}"`).toEqual([]);

      const rendered = renderHighlightedScenario(text, [clue]);
      expect(rendered).toBe(text);
    }
  });

  it('R5d: fractions.ts handles -0 1/2, -0 0/2, -0/2, -0, and negative proper fractions accurately', () => {
    expect(parseFractionInput('-0 1/2')).toEqual({ num: -1, den: 2 });

    const negZeroMixed = parseFractionInput('-0 0/2');
    expect(negZeroMixed).toEqual({ num: 0, den: 2 });
    expect(Object.is(negZeroMixed?.num, 0)).toBe(true);

    const negZeroFrac = parseFractionInput('-0/2');
    expect(negZeroFrac).toEqual({ num: 0, den: 2 });
    expect(Object.is(negZeroFrac?.num, 0)).toBe(true);

    const negZeroInt = parseFractionInput('-0');
    expect(negZeroInt).toEqual({ num: 0, den: 1 });
    expect(Object.is(negZeroInt?.num, 0)).toBe(true);

    const mixedNegProper = toMixedNumber({ num: -1, den: 2 });
    expect(mixedNegProper).toEqual({ whole: 0, num: -1, den: 2 });
    expect(Object.is(mixedNegProper.whole, 0)).toBe(true);

    expect(formatMixed({ num: -1, den: 2 })).toBe('-1/2');
  });
});
