/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { renderHighlightedSegments } from './components/StoryContextCard.tsx';
import {
  addFractions,
  formatFraction,
  formatMixed,
  parseFractionInput,
  simplifyFraction,
  toMixedNumber,
} from './math/fractions.ts';
import { buildWordProblem, type WordProblemSpec } from './math/wordProblems.ts';

const studioSources = import.meta.glob<string>('./units/**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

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
});
