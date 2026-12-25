/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from './context/ClassroomContext.tsx';
import { renderHighlightedSegments } from './components/StoryContextCard.tsx';
import {
  addFractions,
  formatFraction,
  formatMixed,
  parseFractionInput,
  simplifyFraction,
  toMixedNumber,
} from './math/fractions.ts';
import { solveMissingBalanceNumber } from './math/g1StoryProblems.ts';
import { AddingWithin100Studio } from './units/g1-adding-within-100/AddingWithin100Studio.tsx';
import { GeometryTimeStudio } from './units/g1-geometry-time/GeometryTimeStudio.tsx';
import { Within20Studio } from './units/g1-within-20/Within20Studio.tsx';
import { buildWordProblem, type WordProblemSpec } from './math/wordProblems.ts';
import {
  buildG4MultiplyAlgoSteps,
  getG4MultiplyStepFeedback,
  solveMultiply1d,
  solveMultiply2d,
  type G4MultiplySolution,
} from './math/g4MultiDigitOps.ts';
import { solveSubtractWithin1000, validateSubtractWithin1000 } from './math/g3AddSub1000.ts';
import { GRADE_LIST, parseGradeId } from './data/curriculum.ts';
import { MATH_GLOSSARY_ENTRIES, filterGlossaryEntries } from './data/mathGlossary.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  getDefaultTopicForGrade,
  parseExitTicketGrade,
  parseExitTicketTopic,
} from './math/exitTicket.ts';
import { deriveGKTopicPrintVisual } from './math/printWorkspace/gradeK.ts';
import { generateReviewPacket, parseReviewPacketGrade } from './math/reviewPacket.ts';
import {
  WARM_UP_ROUTINES,
  getExitTicketTopicForWarmUp,
  parseWarmUpGrade,
  type WarmUpUnitNumber,
} from './math/warmUp.ts';
import { generateWarmUpBatch } from './math/warmUpGenerator.ts';
import { ExitTicketPage } from './pages/ExitTicketPage.tsx';
import { GradeHubPage } from './pages/GradeHubPage.tsx';
import { ReviewPacketPage } from './pages/ReviewPacketPage.tsx';
import { WarmUpPage } from './pages/WarmUpPage.tsx';
import { WordProblemStudioPage } from './pages/WordProblemStudioPage.tsx';
import { formatMathForSpeech } from './utils/speech.ts';
import deployCloudRunWorkflow from '../.github/workflows/deploy-cloud-run.yml?raw';

const studioSources = import.meta.glob<string>('./units/**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const g34UnitSources = import.meta.glob<string>(
  ['./units/g3-*/**/*.ts', './units/g3-*/**/*.tsx', './units/g4-*/**/*.ts', './units/g4-*/**/*.tsx'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
);

describe('Gate 2 Empirical Challenger Probes', () => {
  describe('Probe 1: R5.4 fractions.ts -0 and sign edge cases', () => {
    it('handles negative-zero and signed mixed/fraction inputs without emitting -0', () => {
      expect(parseFractionInput('-0 1/2')).toEqual({ num: -1, den: 2 });
      expect(parseFractionInput('  -0   2/4 ')).toEqual({ num: -2, den: 4 });
      expect(parseFractionInput('-1 0/3')).toEqual({ num: -3, den: 3 });

      const negZeroMixedZero = parseFractionInput('-0 0/4');
      expect(negZeroMixedZero).toEqual({ num: 0, den: 4 });
      expect(Object.is(negZeroMixedZero?.num, 0)).toBe(true);

      const negZeroFrac = parseFractionInput('-0/3');
      expect(negZeroFrac).toEqual({ num: 0, den: 3 });
      expect(Object.is(negZeroFrac?.num, 0)).toBe(true);

      const negZeroInt = parseFractionInput('-0');
      expect(negZeroInt).toEqual({ num: 0, den: 1 });
      expect(Object.is(negZeroInt?.num, 0)).toBe(true);

      // Plus sign and negative denominator inputs are rejected consistently
      expect(parseFractionInput('+0 1/2')).toBeNull();
      expect(parseFractionInput('-0/-2')).toBeNull();
      expect(parseFractionInput('0/-2')).toBeNull();

      const mixedFromNegZero = toMixedNumber({ num: -0, den: 2 });
      expect(mixedFromNegZero).toEqual({ whole: 0, num: 0, den: 1 });
      expect(Object.is(mixedFromNegZero.whole, 0)).toBe(true);
      expect(Object.is(mixedFromNegZero.num, 0)).toBe(true);

      const mixedNegHalf = toMixedNumber({ num: -1, den: 2 });
      expect(mixedNegHalf).toEqual({ whole: 0, num: -1, den: 2 });
      expect(Object.is(mixedNegHalf.whole, 0)).toBe(true);

      const simplifiedNegZeroDen = simplifyFraction({ num: -0, den: -4 });
      expect(simplifiedNegZeroDen).toEqual({ num: 0, den: 1 });
      expect(Object.is(simplifiedNegZeroDen.num, 0)).toBe(true);

      const sumZero = addFractions({ num: -1, den: 2 }, { num: 1, den: 2 });
      expect(sumZero).toEqual({ num: 0, den: 1 });
      expect(Object.is(sumZero.num, 0)).toBe(true);

      expect(formatMixed({ num: -1, den: 2 })).toBe('-1/2');
      expect(formatMixed({ num: -0, den: 2 })).toBe('0');
      expect(formatFraction({ num: -0, den: 2 })).toBe('0');
    });
  });

  describe('Probe 2: R5.3 StoryContextCard highlighting adversarial edge cases', () => {
    it('handles case-insensitivity, adjacent punctuation, currency, coordinates, and regex metacharacters', () => {
      expect(
        renderHighlightedSegments('Is the AREA equal to 4? Look at (3, 7) and $3.45!', [
          'area',
          '4',
          '(3, 7)',
          '$3.45',
        ])
          .filter((s) => s.highlight)
          .map((s) => s.text)
      ).toEqual(['AREA', '4', '(3, 7)', '$3.45']);

      // Regex metacharacters in clues should be escaped safely
      expect(
        renderHighlightedSegments('Solve a + b? (3, 7) [ok]', ['a + b?', '(3, 7)', '[ok]'])
          .filter((s) => s.highlight)
          .map((s) => s.text)
      ).toEqual(['a + b?', '(3, 7)', '[ok]']);

      // Longest-match ordering when overlapping clues share start
      expect(
        renderHighlightedSegments('Find the total area in all.', ['area', 'area in all'])
          .filter((s) => s.highlight)
          .map((s) => s.text)
      ).toEqual(['area in all']);

      // Reject partial matches inside exponents, comma-grouped numbers, decimals, fractions, and words
      const partialCases: Array<[string, string[]]> = [
        ['Multiply by 10².', ['10', '2', '²']],
        ['There are 1,400 and 4,000 meters.', ['4', '400', '1']],
        ['Shade 1/4 and 4/5 of the bar.', ['4']],
        ['Measure 4.75 liters.', ['4', '75']],
        ['Draw a line across both areas.', ['in', 'area']],
      ];
      for (const [text, clues] of partialCases) {
        expect(renderHighlightedSegments(text, clues).filter((s) => s.highlight), text).toEqual([]);
      }
    });

    it('REGRESSION BUG: should not skip a valid shorter bounded clue when an overlapping longer clue fails boundary check', () => {
      // "4 meters" fails at index 1 in "14 meters" (preceded by '1'), advancing regex.lastIndex past "meters"
      const segs1 = renderHighlightedSegments('14 meters', ['4 meters', 'meters']);
      expect(segs1.filter((s) => s.highlight).map((s) => s.text)).toEqual(['meters']);

      // "in all" fails at index 4 in "within all" (preceded by 'h'), advancing regex.lastIndex past "all"
      const segs2 = renderHighlightedSegments('within all', ['in all', 'all']);
      expect(segs2.filter((s) => s.highlight).map((s) => s.text)).toEqual(['all']);

      // "4-cup" fails at index 2 in "1/4-cup" (preceded by '1/'), advancing regex.lastIndex past "cup"
      const segs3 = renderHighlightedSegments('1/4-cup', ['4-cup', 'cup']);
      expect(segs3.filter((s) => s.highlight).map((s) => s.text)).toEqual(['cup']);
    });
  });

  describe('Probe 3: R1 wordProblems.ts boundary and grammar checks', () => {
    it('never emits NaN or undefined and preserves cluePhrases and requiredNumbers across extreme boundaries', () => {
      const boundarySpecs: WordProblemSpec[] = [
        { kind: 'decimals-place-value', sub: 'shift', input: '0', factorLabel: '× 1', shift: 0 },
        { kind: 'decimals-place-value', sub: 'shift', input: '999999', factorLabel: '÷ 100', shift: -2 },
        { kind: 'decimals-place-value', sub: 'digit', number: '0.001', placeLabel: 'Thousandths' },
        { kind: 'decimals-place-value', sub: 'compare', a: '0', b: '0.0' },
        { kind: 'decimals-place-value', sub: 'round', value: '0.005', targetLabel: 'Hundredths' },
        { kind: 'fractions-unlike', op: 'add', aLabel: '1/2', bLabel: '1/3' },
        { kind: 'fractions-unlike', op: 'sub', aLabel: '1', bLabel: '1/4' },
        { kind: 'g3-equal-groups', groups: 0, size: 0 },
        { kind: 'g3-equal-groups', groups: 1, size: 1, containerLabel: 'boxes', itemLabel: 'apples' },
        { kind: 'g3-scaled-graphs', title: 'Test', scale: 10, categoryLabel: 'A', iconCount: 0, unitWord: 'items' },
        { kind: 'g3-area-multiplication', sub: 'tiling', rows: 1, cols: 1 },
        { kind: 'g3-area-multiplication', sub: 'distributive', rows: 1, cols: 2, splitCol: 1 },
        { kind: 'g3-area-multiplication', sub: 'composite', outerRows: 10, outerCols: 10, cutRows: 1, cutCols: 1 },
        { kind: 'g3-add-sub-1000', sub: 'round', value: 0, nearest: 10 },
        { kind: 'g3-add-sub-1000', sub: 'add', a: 1, b: 1 },
        { kind: 'g3-add-sub-1000', sub: 'sub', a: 1000, b: 1 },
        { kind: 'g3-fractions-number-line', sub: 'number-line', num: 1, den: 1 },
        { kind: 'g3-measurement-time', sub: 'time', startLabel: '12:00', elapsedMinutes: 1 },
        { kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: '0' },
        { kind: 'g3-measurement-time', sub: 'volume-mass', value: 1, unit: 'L' },
        { kind: 'g4-factors-multiples', sub: 'factors', target: 1 },
        { kind: 'g4-factors-multiples', sub: 'multiples', a: 1, b: 2 },
        { kind: 'g4-fraction-operations', sub: 'whole-times', k: 1, fracLabel: '1/2' },
        { kind: 'g4-place-value-decimals', sub: 'place-value', value: 1 },
        { kind: 'g4-place-value-decimals', sub: 'round-whole', value: 1, roundTo: 10 },
        { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 1, times: 1, unknown: 'total' },
        { kind: 'g4-multi-digit-ops', sub: 'multiply', a: 1, b: 1 },
        { kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 1, divisor: 1 },
        { kind: 'g4-angles-shapes', sub: 'protractor', deg: 0 },
      ];

      for (const spec of boundarySpecs) {
        const res = buildWordProblem(spec);
        expect(res.scenario).not.toContain('NaN');
        expect(res.scenario).not.toContain('undefined');
        expect(res.clueReason).not.toContain('NaN');
        expect(res.clueReason).not.toContain('undefined');
        for (const p of res.cluePhrases) {
          expect(res.scenario).toContain(p);
        }
        for (const n of res.requiredNumbers ?? []) {
          expect(res.scenario).toContain(n);
        }
      }
    });

    it('REGRESSION BUG: singular/exponent boundary edge cases in wordProblems.ts', () => {
      const unitByOne = buildWordProblem({
        kind: 'fractions-ops',
        sub: 'unit-div',
        divKind: 'unit-by-whole',
        whole: 1,
        unitDen: 3,
      });
      expect(unitByOne.scenario).not.toContain('1 siblings');

      const areaMulti = buildWordProblem({
        kind: 'fractions-ops',
        sub: 'area',
        aLabel: '2',
        bLabel: '3',
      });
      expect(areaMulti.scenario).not.toContain('2 yard ');

      const primeOne = buildWordProblem({
        kind: 'g4-factors-multiples',
        sub: 'prime',
        value: 1,
      });
      expect(primeOne.scenario).not.toContain('1 tiles');

      const expZero = buildWordProblem({
        kind: 'powers-of-ten',
        sub: 'exponents',
        input: '4.5',
        op: 'mul',
        exp: 0,
        powerSymbol: '10⁰',
      });
      expect(expZero.scenario).toContain('10⁰ (1)');
    });
  });

  describe('Probe 4: R2/R3/R4/R5 studio structural integrity', () => {
    it('no params.tab useEffect calls updateParams or playSound', () => {
      for (const [file, src] of Object.entries(studioSources)) {
        const idx = src.indexOf('params.tab]');
        if (idx === -1) continue;
        const start = Math.max(0, src.lastIndexOf('useEffect(', idx));
        const block = src.slice(start, idx + 15);
        expect(block, `${file} params.tab useEffect must not call updateParams`).not.toMatch(/updateParams\s*\(/);
        expect(block, `${file} params.tab useEffect must not call playSound`).not.toMatch(/playSound\s*\(/);
        expect(block, `${file} params.tab useEffect must guard with tabRef.current`).toMatch(/tabRef\.current/);
      }
    });
  });

  describe('Probe 5: buildG4MultiplyAlgoSteps differential & boundary invariants', () => {
    function assembleAligned(aligned: Array<number | null>): number {
      let acc = 0;
      let started = false;
      for (const d of aligned) {
        if (d === null) {
          if (started) throw new Error(`Null gap in aligned digits: ${JSON.stringify(aligned)}`);
          continue;
        }
        started = true;
        acc = acc * 10 + d;
      }
      return started ? acc : 0;
    }

    it('matches a * b, partial-product sum, step replay, and valid areaCellIdx across boundary 1d and 2d cases', () => {
      const cases: G4MultiplySolution[] = [
        solveMultiply1d(1005, 9),
        solveMultiply1d(9999, 9),
        solveMultiply1d(102, 3),
        solveMultiply1d(121, 3),
        solveMultiply1d(99, 9),
        solveMultiply1d(10, 2),
        solveMultiply2d(11, 11),
        solveMultiply2d(99, 99),
        solveMultiply2d(20, 30),
        solveMultiply2d(47, 38),
        solveMultiply2d(40, 25),
        {
          kind: 'multiply-2d',
          a: 10,
          b: 10,
          colParts: [{ label: '10', value: 10, placeName: 'tens' }],
          rowParts: [{ label: '10', value: 10, placeName: 'tens' }],
          cells: [
            {
              index: 0,
              rowIdx: 0,
              colIdx: 0,
              rowVal: 10,
              colVal: 10,
              colPlaceName: 'tens',
              product: 100,
              equation: '10 × 10 = 100',
            },
          ],
          rowSums: [100],
          product: 100,
          sumEquation: '100',
        },
      ];

      for (const sol of cases) {
        const plan = buildG4MultiplyAlgoSteps(sol);
        const expected = sol.a * sol.b;
        expect(plan.totalCols).toBeLessThanOrEqual(6);
        expect(assembleAligned(plan.sumAligned)).toBe(expected);

        const onesDigit = sol.b % 10;
        const tensDigit = Math.floor(sol.b / 10);
        const onesVal = assembleAligned(plan.onesRowAligned);
        expect(onesVal).toBe(sol.a * onesDigit);

        if (plan.hasTensPhase) {
          const tensVal = assembleAligned(plan.tensRowAligned);
          expect(tensVal).toBe(sol.a * tensDigit * 10);
          expect(onesVal + tensVal).toBe(expected);
        }

        const r1: Array<number | null> = new Array(plan.totalCols).fill(null);
        const r2: Array<number | null> = new Array(plan.totalCols).fill(null);
        const sum: Array<number | null> = new Array(plan.totalCols).fill(null);

        for (const step of plan.steps) {
          if (step.areaCellIdx !== null) {
            expect(step.areaCellIdx).toBeGreaterThanOrEqual(0);
            expect(step.areaCellIdx).toBeLessThan(sol.cells.length);
          }
          if (step.phase === 'ones') {
            r1[step.writeCol] = step.writeDigit;
            if (step.spillCol !== null) r1[step.spillCol] = step.spillDigit;
          } else if (step.phase === 'tens') {
            r2[step.writeCol] = step.writeDigit;
            if (step.spillCol !== null) r2[step.spillCol] = step.spillDigit;
          } else {
            sum[step.writeCol] = step.writeDigit;
            if (step.spillCol !== null) sum[step.spillCol] = step.spillDigit;
          }
        }
        expect(r1).toEqual(plan.onesRowAligned);
        expect(r2).toEqual(plan.tensRowAligned);
        if (plan.hasTensPhase) expect(sum).toEqual(plan.sumAligned);
      }
    });

    it('gives non-spoiling diagnostic feedback on wrong multiplication step answers', () => {
      const plan = buildG4MultiplyAlgoSteps(solveMultiply2d(47, 38));
      const carryStep = plan.steps.find((s) => s.kind === 'multiply-digit' && s.carryIn > 0)!;
      const forgotCarryMsg = getG4MultiplyStepFeedback(carryStep, carryStep.baseWithoutCarry);
      expect(forgotCarryMsg).toContain(`+${carryStep.carryIn}`);
      expect(forgotCarryMsg).not.toMatch(new RegExp(`=\\s*${carryStep.expectedInput}\\b`));

      const zeroStep = plan.steps.find((s) => s.kind === 'zero-placeholder')!;
      expect(getG4MultiplyStepFeedback(zeroStep, 5)).toContain('zero placeholder');

      const planZero = buildG4MultiplyAlgoSteps(solveMultiply1d(1005, 9));
      const zeroPlusCarry = planZero.steps.find((s) => s.aDigit === 0 && s.carryIn > 0)!;
      expect(getG4MultiplyStepFeedback(zeroPlusCarry, 9 + zeroPlusCarry.carryIn)).toContain('9 × 0 is 0');
    });
  });

  describe('Probe 6: g3AddSub1000 across-zero subtraction invariants', () => {
    it('tracks crossedIntermediate / intermediateCrossedOut only when a 0 column passes through 10 to 9', () => {
      const acrossZeroCases: Array<[number, number, Array<'h' | 't'>]> = [
        [500, 268, ['t']],
        [1000, 437, ['h', 't']],
        [1000, 999, ['h', 't']],
        [304, 158, ['t']],
        [805, 17, ['t']],
      ];
      for (const [a, b, expectedCrossed] of acrossZeroCases) {
        const sol = solveSubtractWithin1000(a, b);
        expect(sol.difference).toBe(a - b);
        expect(sol.hasBorrowAcrossZero).toBe(true);
        for (const place of expectedCrossed) {
          const col = sol.columns.find((c) => c.place === place)!;
          expect(col.intermediateCrossedOut, `${a}-${b} ${place}`).toBe(10);
          expect(col.finalTopDigit, `${a}-${b} ${place}`).toBe(9);
        }
      }

      // 200 - 10: tens borrows from hundreds to 10, never lends to ones -> no intermediateCrossedOut
      const noLend = solveSubtractWithin1000(200, 10);
      expect(noLend.difference).toBe(190);
      expect(noLend.columns.find((c) => c.place === 't')?.intermediateCrossedOut).toBeNull();

      // 500 - 200: no borrows at all
      const noBorrow = solveSubtractWithin1000(500, 200);
      expect(noBorrow.columns.every((c) => c.intermediateCrossedOut == null)).toBe(true);

      // 543 - 268: non-zero tens never gets intermediateCrossedOut
      const nonZero = solveSubtractWithin1000(543, 268);
      expect(nonZero.columns.every((c) => c.intermediateCrossedOut == null)).toBe(true);

      // Subtrahends < 10 are rejected by validation
      expect(validateSubtractWithin1000(200, 1).valid).toBe(false);
      expect(validateSubtractWithin1000(805, 7).valid).toBe(false);
    });
  });

  describe('Probe 7: Static & structural UI parity across all 15 G3/G4 studios', () => {
    it('enforces copy, contrast, scroll-safe centering, StrictMode-safe demo timers, and aria-pressed on all 15 G3/G4 studios', () => {
      const g34Studios = Object.entries(studioSources).filter(
        ([file]) => file.startsWith('./units/g3-') || file.startsWith('./units/g4-')
      );
      expect(g34Studios).toHaveLength(15);

      for (const [file, src] of Object.entries(g34UnitSources)) {
        const isG3 = file.startsWith('./units/g3-');
        const stripped = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(stripped, `${file} user-facing copy must not mention Gemini/LLM`).not.toMatch(/\b(?:Gemini|LLM)\b/);
        expect(stripped, `${file} user-facing copy must not mention AI`).not.toMatch(/['"`>][^'"`<]*\bAI\b[^'"`<]*['"`<]/);
        expect(src, `${file} must not contain Show Hint / Hide Hint / Hint:`).not.toMatch(/Show Hint|Hide Hint|\bHint:/i);
        expect(src, `${file} must not contain inline styles`).not.toMatch(/\bstyle\s*=\s*(?:\{\{|["'])/);
        expect(src, `${file} must not use hover:bg-teal-600`).not.toContain('hover:bg-teal-600');
        if (isG3) {
          expect(src, `${file} G3 must not use bg-amber-600`).not.toMatch(/\bbg-amber-600\b/);
          expect(src, `${file} G3 must not use orange-*`).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
        }

        const classMatches = src.match(/className\s*=\s*(?:"[^"]*"|\{`[^`]*`\}|\{[^}]*\})/gs) ?? [];
        for (const cm of classMatches) {
          if (cm.includes('justify-center') && cm.includes('overflow-x-auto')) {
            expect(cm, `${file} overflow-x-auto must pair with justify-start`).toContain('justify-start');
          }
        }

        expect(src, `${file} must not call playSound inside setDemoStep* updater`).not.toMatch(
          /setDemoStep\w*\s*\(\s*\([^)]*\)\s*=>\s*\{[\s\S]{0,600}?\bplaySound\b/
        );
      }

      for (const [file, src] of g34Studios) {
        const buttons = src.match(/<button\b[\s\S]*?<\/button>/g) ?? [];
        const autoBtn = buttons.find((b) => b.includes('Auto-Play') && b.includes('Pause'));
        expect(autoBtn, `${file} missing Auto-Play button`).toBeDefined();
        expect(autoBtn!, `${file} Auto-Play button missing aria-pressed`).toContain('aria-pressed');

        const hasSpeedPressed = buttons.some((b) => /aria-pressed=\{[^}]*speed[^}]*===/i.test(b));
        expect(hasSpeedPressed, `${file} speed buttons missing aria-pressed`).toBe(true);
      }
    });
  });

  describe('Probe 8: R1 Spanish speech MEASUREMENT_PATTERN Unicode letter boundary regression', () => {
    it('REGRESSION BUG: must not expand m/L/g into metro/litro/gramo before accented Spanish letters', () => {
      // Actual units continue to expand cleanly
      expect(formatMathForSpeech('5 m, 5 mL, 2 hrs', 'es')).toBe('5 metros, 5 mililitros, 2 horas');

      // Spanish prose words beginning with m/L/g followed by an accented letter must stay intact
      expect(formatMathForSpeech('5 más 3', 'es')).toBe('5 más 3');
      expect(formatMathForSpeech('4 múltiplos de 6', 'es')).toBe('4 múltiplos de 6');
      expect(formatMathForSpeech('3 métodos distintos', 'es')).toBe('3 métodos distintos');
      expect(formatMathForSpeech('2 mínimos comunes', 'es')).toBe('2 mínimos comunes');
      expect(formatMathForSpeech('5 médicos en la clínica', 'es')).toBe('5 médicos en la clínica');
      expect(formatMathForSpeech('5 Lápices en la caja', 'es')).toBe('5 Lápices en la caja');
      expect(formatMathForSpeech('2 güeros', 'es')).toBe('2 güeros');
    });
  });

  describe('Probe 9: R2 Glossary studio coverage & R3 Cloud Run WIF workflow audit', () => {
    it('covers all 48 studios across all 42 units in MATH_GLOSSARY_ENTRIES with accent-insensitive search', () => {
      const allStudioPaths = new Set(
        GRADE_LIST.flatMap((g) => g.units.flatMap((u) => u.studios.map((s) => s.path)))
      );
      expect(allStudioPaths.size).toBe(48);

      const coveredStudios = new Set(
        MATH_GLOSSARY_ENTRIES.flatMap((entry) => entry.unitRefs.map((ref) => ref.studioPath))
      );
      expect([...allStudioPaths].filter((p) => !coveredStudios.has(p))).toEqual([]);

      expect(filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { query: 'fraccion' }).length).toBeGreaterThan(0);
      expect(filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { query: 'cociente' }).length).toBeGreaterThan(0);
    });

    it('enforces WIF security invariants in .github/workflows/deploy-cloud-run.yml', () => {
      expect(deployCloudRunWorkflow).toMatch(/^permissions:\s*\{\s*\}/m);
      expect(deployCloudRunWorkflow).not.toMatch(/credentials_json/i);
      const idTokenMatches = [...deployCloudRunWorkflow.matchAll(/id-token:\s*write/g)];
      expect(idTokenMatches).toHaveLength(1);
      const usesTargets = [...deployCloudRunWorkflow.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1]);
      expect(usesTargets.length).toBeGreaterThanOrEqual(4);
      for (const target of usesTargets) {
        expect(target, `Unpinned action ${target}`).toMatch(/@[0-9a-f]{40}$/);
      }
      expect(deployCloudRunWorkflow).toContain('https://api.elementarymath.org');
    });
  });

  describe('Probe 10: Grade 1 Gate 2 regression checks', () => {
    function renderG1Studio<T extends { params: Record<string, string>; updateParams: (p: Record<string, string | undefined>) => void }>(
      Component: (props: T) => ReturnType<typeof AddingWithin100Studio>,
      params: Record<string, string>
    ): string {
      return renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(Component as never, { params, updateParams: vi.fn() } as never)
        )
      );
    }

    it('rejects out-of-range and non-integer known-side operands in solveMissingBalanceNumber', () => {
      expect(() =>
        solveMissingBalanceNumber(25, '-', 15, 5, '+', 0, 'right', 'B', { singleRight: true })
      ).toThrow();
      expect(() =>
        solveMissingBalanceNumber(2.5, '+', 1.5, 2, '+', 0, 'right', 'B', { singleRight: true })
      ).toThrow();
      expect(() =>
        solveMissingBalanceNumber(12, '+', 25, 5, '+', 0, 'right', 'B', { singleRight: true })
      ).toThrow();
    });

    it('hides summed Total in AddingWithin100Studio Sprint (tab=add-tens) before solving', () => {
      const html = renderG1Studio(AddingWithin100Studio, { mode: 'sprint', tab: 'add-tens' });
      expect(html).toContain('Total: ?');
      expect(html).not.toMatch(/Total:\s*\d+/);
    });

    it('renders empty second-addend slots (0 rose counters) in Within20Studio Guided Step 1 (tab=make-ten)', () => {
      const html = renderG1Studio(Within20Studio, { mode: 'guided', tab: 'make-ten' });
      expect(html).toContain('Total: ?');
      expect(html).toContain('stroke-dasharray="4 3"');
      // Rose counters in TenFrameSvg use fill="#fb7185"; Guided Step 1 shows only the first addend (0 rose counters)
      expect(html).not.toContain('fill="#fb7185"');
    });

    it('does not leak Halves / Fourths inside ShapePartitionSvg in GeometryTimeStudio Guided (tab=shapes-shares)', () => {
      const html = renderG1Studio(GeometryTimeStudio, { mode: 'guided', tab: 'shapes-shares' });
      const shapeBlockMatch = html.match(
        /<div[^>]*aria-label="(?:circle|rectangle|square) partitioned into[^"]*"[\s\S]*?<\/svg><\/div>/
      );
      expect(shapeBlockMatch).not.toBeNull();
      const shapeHtml = shapeBlockMatch![0];
      expect(shapeHtml).toContain('equal shares');
      expect(shapeHtml).toContain('Shaded: ?');
      expect(shapeHtml).not.toMatch(/halves|fourths/i);
    });
  });

  describe('Probe 11: Kindergarten Gate 2 falsy-zero & regression checks', () => {
    it('handles grade === 0 across parsers, SSR pages, and generated labels without Grade 0 or g0- leaks', () => {
      for (const raw of ['0', 'k', 'K']) {
        expect(parseGradeId(raw)).toBe(0);
        expect(parseExitTicketGrade(raw)).toBe(0);
        expect(parseWarmUpGrade(raw)).toBe(0);
        expect(parseReviewPacketGrade(raw)).toBe(0);
      }
      expect(getDefaultTopicForGrade(0)).toBe('gk-mixed');
      expect(parseExitTicketTopic(undefined, 0)).toBe('gk-mixed');
      expect(parseExitTicketTopic('gk-unit-4', 0)).toBe('gk-unit-4');
      expect(getExitTicketTopicForWarmUp(0, 1)).toBe('gk-unit-1');

      const rp = generateReviewPacket({ grade: 0, units: ['unit-1', 'unit-4'], count: 4, seed: 101 });
      expect(rp.grade).toBe(0);
      expect(rp.title).toContain('Kindergarten');
      expect(rp.title).not.toContain('Grade 0');
      expect(rp.problems.every((p) => !p.id.includes('g0-'))).toBe(true);

      const ssr = (el: ReturnType<typeof createElement>) =>
        renderToStaticMarkup(createElement(ClassroomProvider, null, el));

      const pagesHtml = [
        ssr(createElement(GradeHubPage, { grade: 0, onNavigate: vi.fn() })),
        ssr(createElement(ExitTicketPage, { params: { grade: '0' }, updateParams: vi.fn() })),
        ssr(createElement(WarmUpPage, { params: { grade: '0' }, updateParams: vi.fn(), onNavigate: vi.fn() })),
        ssr(createElement(WordProblemStudioPage, { params: { grade: '0' }, updateParams: vi.fn() })),
        ssr(createElement(ReviewPacketPage, { params: { grade: '0' }, updateParams: vi.fn() })),
      ];
      for (const html of pagesHtml) {
        expect(html).toContain('Kindergarten');
        expect(html).not.toMatch(/Grade\s*0\b/i);
        expect(html).not.toMatch(/\bg0-/i);
      }
    });

    it('REGRESSION BUG: gk-add-sub-stories subtraction uses singular "goes away" when b === 1', () => {
      const res = buildWordProblem({
        kind: 'gk-add-sub-stories',
        op: 'sub',
        a: 3,
        b: 1,
        itemWord: 'apples',
      });
      expect(res.scenario).toContain('1 apple goes away');
      expect(res.scenario).not.toContain('1 apple go away');
      expect(res.cluePhrases).toContain('1 apple goes away');
    });

    it('REGRESSION BUG: deriveGKTopicPrintVisual("gk-unit-7") matches singular "1 red cube" / "1 blue cube" prompts', () => {
      const visual = deriveGKTopicPrintVisual(
        'gk-unit-7',
        'Line up the crayon at 0 on the cube bar. You place 1 red cube and 1 blue cube end-to-end. How many cubes long is it?'
      );
      expect(visual).toEqual({
        kind: 'open-number-line',
        min: 0,
        max: 10,
        start: 1,
        jumps: [1],
        hideEnd: true,
      });
    });
  });

  describe('Probe 12: K–5 Warm-Up & Exit Ticket pluralization and verb-agreement regression', () => {
    const SINGULAR_PLURAL_DEFECT_RE =
      /(?<![\d:])1\s+(?:tens|ones|hundreds|cubes|dots|blocks|apples|stickers|counters|steps|boxes|rows|columns|stars|moons|pears|beads|jumps|rods|coins|inches|minutes|hours|groups|units|layers|parts)\b/i;
    const SINGULAR_VERB_DEFECT_RE = /(?<!\d)1\s+(?:more\s+)?(?:go\s+away|join|remain)\b/i;

    it('generates zero "1 <plural>" or "1 go away / join / remain" defects across all 168 warmUpGenerator combos (seeds 1..30)', () => {
      const violations: string[] = [];
      const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];

      for (const grade of GRADE_LIST.map((g) => g.grade)) {
        for (const unitNumber of units) {
          for (const routine of WARM_UP_ROUTINES.map((r) => r.id)) {
            for (let seed = 1; seed <= 30; seed++) {
              const prompts = generateWarmUpBatch(grade, unitNumber, routine, seed);
              for (const p of prompts) {
                const fields = [
                  p.headline,
                  p.stimulus,
                  p.revealAnswer,
                  ...p.talkQuestions,
                  ...p.revealStrategies,
                  ...(p.wodbItems
                    ? p.wodbItems.flatMap((w) => [w.display, w.sublabel ?? '', w.whyUnique])
                    : []),
                ];
                for (const text of fields) {
                  const m1 = text.match(SINGULAR_PLURAL_DEFECT_RE);
                  const m2 = text.match(SINGULAR_VERB_DEFECT_RE);
                  if (m1 || m2) {
                    violations.push(
                      `g=${grade} u=${unitNumber} r=${routine} seed=${seed} (${(m1 ?? m2)![0]}): ${text}`
                    );
                  }
                }
              }
            }
          }
        }
      }

      expect(violations).toEqual([]);
    });

    it('generates zero "1 <plural>" or "1 go away / join / remain" defects across all 48 Exit Ticket topics (seeds 1..30)', () => {
      const violations: string[] = [];

      for (const topic of EXIT_TICKET_TOPICS) {
        for (let seed = 1; seed <= 30; seed++) {
          const questions = generateExitTicket(topic.id, 5, seed);
          for (const q of questions) {
            for (const text of [q.prompt, q.hint, q.expectedDisplay]) {
              const m1 = text.match(SINGULAR_PLURAL_DEFECT_RE);
              const m2 = text.match(SINGULAR_VERB_DEFECT_RE);
              if (m1 || m2) {
                violations.push(
                  `topic=${topic.id} seed=${seed} (${(m1 ?? m2)![0]}): ${text}`
                );
              }
            }
          }
        }
      }

      expect(violations).toEqual([]);
    });
  });
});
