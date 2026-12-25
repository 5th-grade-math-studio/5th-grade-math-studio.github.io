import { describe, expect, it } from 'vitest';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';

const STANDARD_REGEX = /^(?:K|[12345])\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?(?:\s*\/\s*(?:K|[12345])\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?)?$/;
const NUMBER_TOKEN_REGEX = /^[\d,./()-]{1,20}$/;

describe('wordProblems generator', () => {
  const cases: WordProblemSpec[] = [
    { kind: 'box-division', dividend: 768, divisor: 24 },
    { kind: 'box-division', dividend: 857, divisor: 32 },
    { kind: 'whole-multiply', a: 34, b: 26 },
    { kind: 'fractions-division', sub: 'fair-share', a: 1, b: 3 },
    { kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 },
    { kind: 'fractions-division', sub: 'whole-frac', w: 1, n: 3, d: 4 },
    { kind: 'fractions-division', sub: 'whole-frac', w: 3, n: 2, d: 5 },
    { kind: 'fractions-ops', sub: 'area', aLabel: '2/3', bLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'area', aLabel: '1 1/2', bLabel: '2/3' },
    { kind: 'fractions-ops', sub: 'scaling', startValue: '8', factorLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 3, unitDen: 4 },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 4, unitDen: 3 },
    { kind: 'powers-of-ten', sub: 'exponents', input: '4.75', op: 'mul', exp: 2, powerSymbol: '10²' },
    { kind: 'powers-of-ten', sub: 'exponents', input: '540', op: 'div', exp: 3, powerSymbol: '10³' },
    { kind: 'powers-of-ten', sub: 'metric', value: '3.4', fromUnit: 'm', toUnit: 'cm', op: 'mul', exp: 2 },
    { kind: 'coordinate-plane', sub: 'plot', x: 3, y: 7 },
    { kind: 'coordinate-plane', sub: 'shapes', shapeName: 'Rectangle', missingLabel: 'D' },
    { kind: 'coordinate-plane', sub: 'patterns', ruleLabel: 'y = 2x', ruleX: 'Start 0, +1', ruleY: 'Start 0, +2' },
    { kind: 'volume', l: 4, w: 3, h: 2 },
    { kind: 'volume', l: 4, w: 3, h: 2, isComposite: true, secondLabel: '2 × 3 × 5' },
    { kind: 'decimals-add-sub', op: 'add', a: '3.45', b: '1.8' },
    { kind: 'decimals-add-sub', op: 'add', a: '2.4', b: '1.7' },
    { kind: 'decimals-add-sub', op: 'sub', a: '5.2', b: '1.75' },
    { kind: 'decimals-multiply', a: '0.4', b: '0.6' },
    { kind: 'decimals-divide', dividend: '3.75', divisor: '0.25' },
    { kind: 'decimals-divide', dividend: '4.8', divisor: '4' },
    // Remaining Grade 5 studios
    { kind: 'decimals-place-value', sub: 'shift', input: '0.47', factorLabel: '× 100', shift: 2 },
    { kind: 'decimals-place-value', sub: 'shift', input: '45', factorLabel: '÷ 10', shift: -1 },
    { kind: 'decimals-place-value', sub: 'shift', input: '3.2', factorLabel: '× 1', shift: 0 },
    { kind: 'decimals-place-value', sub: 'digit', number: '4.672', placeLabel: 'Hundredths' },
    { kind: 'decimals-place-value', sub: 'compare', a: '3.4', b: '3.38' },
    { kind: 'decimals-place-value', sub: 'round', value: '4.672', targetLabel: 'Tenth' },
    { kind: 'fractions-unlike', op: 'add', aLabel: '1/2', bLabel: '1/3' },
    { kind: 'fractions-unlike', op: 'sub', aLabel: '2 1/4', bLabel: '2/3' },
    // Grade 3 studios
    { kind: 'g3-equal-groups', groups: 4, size: 6, containerLabel: 'bags', itemLabel: 'apples' },
    { kind: 'g3-equal-groups', groups: 1, size: 1, containerLabel: 'boxes', itemLabel: 'markers' },
    { kind: 'g3-scaled-graphs', title: 'Favorite Fruit', scale: 5, categoryLabel: 'Apples', iconCount: 6, unitWord: 'students' },
    { kind: 'g3-scaled-graphs', title: 'Class Pets', scale: 2, categoryLabel: 'Dogs', iconCount: 1, unitWord: 'pets' },
    { kind: 'g3-area-multiplication', sub: 'tiling', rows: 4, cols: 7 },
    { kind: 'g3-area-multiplication', sub: 'distributive', rows: 6, cols: 8, splitCol: 5 },
    { kind: 'g3-area-multiplication', sub: 'composite', outerRows: 6, outerCols: 7, cutRows: 2, cutCols: 3 },
    { kind: 'g3-add-sub-1000', sub: 'round', value: 467, nearest: 10 },
    { kind: 'g3-add-sub-1000', sub: 'add', a: 348, b: 276 },
    { kind: 'g3-add-sub-1000', sub: 'sub', a: 500, b: 264 },
    { kind: 'g3-multiplication-division', sub: 'fact-family', total: 24, knownA: 4, knownB: 6 },
    { kind: 'g3-multiplication-division', sub: 'fact-family', knownA: 4, knownB: 6, unknownRole: 'product' },
    { kind: 'g3-multiplication-division', sub: 'fact-family', total: 24, knownA: 4, unknownRole: 'factorB' },
    { kind: 'g3-multiplication-division', sub: 'share', total: 24, knownA: 4 },
    { kind: 'g3-multiplication-division', sub: 'group', total: 24, knownB: 6 },
    { kind: 'g3-multiplication-division', sub: 'unknown-factor', total: 24, knownB: 6, unknownRole: 'factorA' },
    { kind: 'g3-multiplication-division', sub: 'unknown-factor', total: 24, knownA: 4, unknownRole: 'factorB' },
    { kind: 'g3-multiplication-division', sub: 'unknown-factor', knownA: 4, knownB: 6, unknownRole: 'product' },
    { kind: 'g3-fractions-number-line', sub: 'number-line', num: 3, den: 4 },
    { kind: 'g3-fractions-number-line', sub: 'equivalence', numA: 2, denA: 3, denB: 6 },
    { kind: 'g3-fractions-number-line', sub: 'compare', aLabel: '3/4', bLabel: '3/8' },
    { kind: 'g3-measurement-time', sub: 'time', startLabel: '2:45', elapsedMinutes: 35 },
    { kind: 'g3-measurement-time', sub: 'time', startLabel: '2:45', elapsedMinutes: 0 },
    { kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: '2 3/4' },
    { kind: 'g3-measurement-time', sub: 'volume-mass', value: 650, unit: 'mL' },
    { kind: 'g3-measurement-time', sub: 'volume-mass', value: 650, unit: 'mL', secondValue: 250 },
    { kind: 'g3-shapes-perimeter', sub: 'classify', shapeName: 'Rhombus' },
    { kind: 'g3-shapes-perimeter', sub: 'perimeter', shapeName: 'Rectangle', sidesLabel: '9, 5, 9, 5' },
    { kind: 'g3-shapes-perimeter', sub: 'missing-side', shapeName: 'Triangle', knownPerimeter: 21, knownSidesLabel: '6, 8' },
    { kind: 'g3-shapes-perimeter', sub: 'area-perim', rectALabel: '1 × 5', rectBLabel: '3 × 3' },
    // Grade 4 studios
    { kind: 'g4-factors-multiples', sub: 'factors', target: 24 },
    { kind: 'g4-factors-multiples', sub: 'prime', value: 17 },
    { kind: 'g4-factors-multiples', sub: 'multiples', a: 4 },
    { kind: 'g4-factors-multiples', sub: 'multiples', a: 4, b: 6 },
    { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 2, den: 3, targetDen: 12 },
    { kind: 'g4-fraction-equivalence', sub: 'benchmarks', num: 3, den: 8 },
    { kind: 'g4-fraction-equivalence', sub: 'compare', aLabel: '2/3', bLabel: '3/5' },
    { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'add', aLabel: '2/5', bLabel: '4/5' },
    { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'sub', aLabel: '4/5', bLabel: '1/5' },
    { kind: 'g4-fraction-operations', sub: 'mixed', op: 'add', aLabel: '1 3/5', bLabel: '1 4/5' },
    { kind: 'g4-fraction-operations', sub: 'mixed', op: 'sub', aLabel: '3 1/5', bLabel: '1 3/5' },
    { kind: 'g4-fraction-operations', sub: 'whole-times', k: 3, fracLabel: '2/5' },
    { kind: 'g4-place-value-decimals', sub: 'place-value', value: 45326 },
    { kind: 'g4-place-value-decimals', sub: 'round-whole', value: 46720, roundTo: 1000 },
    { kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '3', hundredthsOrB: '27', decKind: 'add' },
    { kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '0.4', hundredthsOrB: '0.38', decKind: 'compare' },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 6, times: 4, unknown: 'total' },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 6, total: 24, unknown: 'times' },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', times: 4, total: 24, unknown: 'base' },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 4, fromUnit: 'm', toUnit: 'cm' },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 4, fromUnit: 'm', toUnit: 'cm', minor: 25 },
    { kind: 'g4-multi-digit-ops', sub: 'multiply', a: 342, b: 4 },
    { kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 847, divisor: 4 },
    { kind: 'g4-angles-shapes', sub: 'protractor', deg: 60 },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90 },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'partB' },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'partA' },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 45, partB: 60, total: 105, unknown: 'total' },
    { kind: 'g4-angles-shapes', sub: 'shapes-symmetry', shapeName: 'Rectangle' },
    // Grade 1 studios
    { kind: 'g1-add-sub-data', sub: 'within-10', op: 'add', a: 6, b: 4 },
    { kind: 'g1-add-sub-data', sub: 'within-10', op: 'sub', a: 9, b: 3 },
    { kind: 'g1-add-sub-data', sub: 'data', title: 'Favorite Lunch', catA: 'Pizza', countA: 7, catB: 'Tacos', countB: 4 },
    { kind: 'g1-add-sub-data', sub: 'data', title: 'Class Pets', catA: 'Dogs', countA: 5, catB: 'Cats', countB: 5 },
    { kind: 'g1-story-problems', sub: 'bond', bondKind: 'put-together', a: 6, b: 5 },
    { kind: 'g1-story-problems', sub: 'bond', bondKind: 'take-apart', a: 14, b: 6 },
    { kind: 'g1-story-problems', sub: 'bond', bondKind: 'unknown-addend', a: 8, b: 13 },
    { kind: 'g1-story-problems', sub: 'bond', bondKind: 'three-addends', a: 7, b: 3, c: 4 },
    { kind: 'g1-story-problems', sub: 'balance', leftText: '5 + 3', rightText: '4 + 4' },
    { kind: 'g1-within-20', op: 'add', a: 8, b: 5 },
    { kind: 'g1-within-20', op: 'sub', a: 15, b: 7 },
    { kind: 'g1-within-20', op: 'missing-addend', a: 8, b: 14 },
    { kind: 'g1-numbers-to-99', sub: 'tens-ones', a: 46 },
    { kind: 'g1-numbers-to-99', sub: 'chart-120', a: 89, b: 95 },
    { kind: 'g1-numbers-to-99', sub: 'compare', a: 27, b: 72 },
    { kind: 'g1-adding-within-100', sub: 'add-tens', a: 34, b: 20 },
    { kind: 'g1-adding-within-100', sub: 'sub-tens', a: 80, b: 30 },
    { kind: 'g1-adding-within-100', sub: 'make-new-ten', a: 28, b: 5 },
    { kind: 'g1-adding-within-100', sub: 'ten-more-less', a: 56, b: 10 },
    { kind: 'g1-adding-within-100', sub: 'ten-more-less', a: 56, b: -10 },
    { kind: 'g1-length-measurement', sub: 'order-three', lenA: 4, lenB: 6, lenC: 9 },
    { kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 7, itemLabel: 'crayon' },
    { kind: 'g1-geometry-time', sub: 'shapes', label: 'Triangle', valueA: 3, valueB: 3 },
    { kind: 'g1-geometry-time', sub: 'shares', label: 'Circle', valueA: 4, valueB: 1 },
    { kind: 'g1-geometry-time', sub: 'time', label: 'Math Time', valueA: 7, valueB: 30 },
    // Grade 2 studios
    { kind: 'g2-add-sub-data', sub: 'within-20', op: 'add', a: 8, b: 7 },
    { kind: 'g2-add-sub-data', sub: 'within-20', op: 'sub', a: 14, b: 6 },
    { kind: 'g2-add-sub-data', sub: 'within-20', op: 'missing-addend', a: 7, b: 15 },
    { kind: 'g2-add-sub-data', sub: 'within-20', op: 'missing-addend', a: 15, b: 7 },
    { kind: 'g2-add-sub-data', sub: 'graph', title: 'Favorite Pet', catA: 'Dogs', countA: 9, catB: 'Cats', countB: 5 },
    { kind: 'g2-add-sub-data', sub: 'graph', title: 'Class Snacks', catA: 'Apples', countA: 4, catB: 'Bananas', countB: 4 },
    { kind: 'g2-add-sub-100', op: 'add', a: 37, b: 25 },
    { kind: 'g2-add-sub-100', op: 'sub', a: 62, b: 28 },
    { kind: 'g2-measuring-length', sub: 'measure', unit: 'in', lenA: 5, itemLabel: 'paintbrush' },
    { kind: 'g2-measuring-length', sub: 'measure', unit: 'cm', lenA: 14, itemLabel: 'crayon' },
    { kind: 'g2-measuring-length', sub: 'compare', unit: 'in', lenA: 9, lenB: 4, itemLabel: 'ribbon' },
    { kind: 'g2-measuring-length', sub: 'compare', unit: 'cm', lenA: 12, lenB: 18, itemLabel: 'twig' },
    { kind: 'g2-number-line-ops', op: 'add', start: 34, change: 23 },
    { kind: 'g2-number-line-ops', op: 'sub', start: 72, change: 25 },
    { kind: 'g2-numbers-to-1000', sub: 'place-value', a: 348 },
    { kind: 'g2-numbers-to-1000', sub: 'skip-count', a: 285, b: 325, step: 10 },
    { kind: 'g2-numbers-to-1000', sub: 'compare', a: 412, b: 398 },
    { kind: 'g2-geometry-time-money', sub: 'time', label: 'Art Class', valueA: 3, valueB: 25 },
    { kind: 'g2-geometry-time-money', sub: 'time', label: '9:05', valueA: 9, valueB: 5 },
    { kind: 'g2-geometry-time-money', sub: 'money', label: 'sticker pack', valueA: 75 },
    { kind: 'g2-geometry-time-money', sub: 'money', label: 'pencil box', valueA: 45, valueB: 30 },
    { kind: 'g2-geometry-time-money', sub: 'shares', label: 'Circle', valueA: 4, valueB: 1 },
    { kind: 'g2-geometry-time-money', sub: 'shares', label: 'Rectangle', valueA: 3 },
    { kind: 'g2-add-sub-1000-arrays', sub: 'add-sub-1000', op: 'add', a: 245, b: 178 },
    { kind: 'g2-add-sub-1000-arrays', sub: 'add-sub-1000', op: 'sub', a: 420, b: 165 },
    { kind: 'g2-add-sub-1000-arrays', sub: 'odd-even', a: 13 },
    { kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 3, b: 4 },
    // Kindergarten studios
    { kind: 'gk-counting-10', sub: 'count', count: 7, itemWord: 'apples' },
    { kind: 'gk-counting-10', sub: 'count-forward', count: 7, start: 4 },
    { kind: 'gk-compare-numbers', sub: 'compare-groups', a: 6, b: 4, itemA: 'bears', itemB: 'frogs' },
    { kind: 'gk-compare-numbers', sub: 'compare-numerals', a: 8, b: 5 },
    { kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Triangle', sides: 3 },
    { kind: 'gk-flat-shapes', sub: 'position', shapeName: 'Triangle', sides: 3, positionWord: 'above' },
    { kind: 'gk-add-sub-stories', op: 'add', a: 4, b: 3 },
    { kind: 'gk-add-sub-stories', op: 'sub', a: 8, b: 3 },
    { kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: 6 },
    { kind: 'gk-make-10', sub: 'decompose', whole: 8, partA: 5 },
    { kind: 'gk-teen-numbers', sub: 'compose', ones: 4 },
    { kind: 'gk-teen-numbers', sub: 'missing-ones', ones: 4 },
    { kind: 'gk-teen-numbers', sub: 'count-to-20', ones: 7, count: 17 },
    { kind: 'g2-number-line-ops', op: 'add', start: 34, change: 27, missingJump: true },
    { kind: 'g2-number-line-ops', op: 'sub', start: 72, change: 25, missingJump: true },
    { kind: 'gk-solid-shapes-measure', sub: 'solid-shape', labelA: 'Cube' },
    { kind: 'gk-solid-shapes-measure', sub: 'compare-measure', labelA: 'pencil', attribute: 'longer' },
    { kind: 'gk-solid-shapes-measure', sub: 'compare-measure', labelA: 'pencil', countA: 6, attribute: 'longer' },
    { kind: 'gk-solid-shapes-measure', sub: 'sort-count', labelA: 'Triangles', countA: 5 },
  ];

  it('produces valid scenarios with verbatim clue phrases for every studio kind', () => {
    for (const spec of cases) {
      const result = buildWordProblem(spec);
      expect(result.scenario.length).toBeGreaterThan(25);
      expect(result.clueReason.length).toBeGreaterThan(15);
      expect(result.cluePhrases.length).toBeGreaterThan(0);
      expect(result.scenario).not.toMatch(/\d+\.\d{5,}/);
      for (const phrase of result.cluePhrases) {
        expect(result.scenario).toContain(phrase);
      }
    }
  });

  it('populates grade, standard, operationSummary, and verbatim requiredNumbers across all variants', () => {
    for (const spec of cases) {
      const result = buildWordProblem(spec);
      const expectedGrade = spec.kind.startsWith('gk-')
        ? 0
        : spec.kind.startsWith('g1-')
          ? 1
          : spec.kind.startsWith('g2-')
            ? 2
            : spec.kind.startsWith('g3-')
              ? 3
              : spec.kind.startsWith('g4-')
                ? 4
                : 5;
      expect(result.grade).toBe(expectedGrade);
      expect(result.standard).toBeDefined();
      expect(result.standard).toMatch(STANDARD_REGEX);
      expect(result.operationSummary).toBeDefined();
      expect(result.operationSummary!.length).toBeGreaterThanOrEqual(1);
      expect(result.operationSummary!.length).toBeLessThanOrEqual(160);
      expect(Array.isArray(result.requiredNumbers)).toBe(true);

      const nums = result.requiredNumbers ?? [];
      expect(nums.length).toBeLessThanOrEqual(8);
      for (const token of nums) {
        expect(token).toMatch(NUMBER_TOKEN_REGEX);
        expect(result.scenario).toContain(token);
      }

      if (
        (spec.kind === 'coordinate-plane' && spec.sub === 'shapes') ||
        (spec.kind === 'g3-shapes-perimeter' && spec.sub === 'classify') ||
        (spec.kind === 'g4-angles-shapes' && spec.sub === 'shapes-symmetry') ||
        (spec.kind === 'gk-flat-shapes' && spec.sub === 'position') ||
        (spec.kind === 'gk-solid-shapes-measure' &&
          (spec.sub === 'solid-shape' || (spec.sub === 'compare-measure' && spec.countA === undefined)))
      ) {
        expect(nums).toEqual([]);
      } else {
        expect(nums.length).toBeGreaterThan(0);
      }
    }
  });

  it('populates exact expected requiredNumbers and standards for key special variants', () => {
    const expMul = buildWordProblem({ kind: 'powers-of-ten', sub: 'exponents', input: '4.75', op: 'mul', exp: 2, powerSymbol: '10²' });
    expect(expMul.standard).toBe('5.NBT.A.2');
    expect(expMul.requiredNumbers).toEqual(['4.75', '100']);

    const plot = buildWordProblem({ kind: 'coordinate-plane', sub: 'plot', x: 3, y: 7 });
    expect(plot.standard).toBe('5.G.A.1');
    expect(plot.requiredNumbers).toEqual(['3', '7']);

    const shapes = buildWordProblem({ kind: 'coordinate-plane', sub: 'shapes', shapeName: 'Rectangle', missingLabel: 'D' });
    expect(shapes.standard).toBe('5.G.A.2');
    expect(shapes.requiredNumbers).toEqual([]);

    const mixedArea = buildWordProblem({ kind: 'fractions-ops', sub: 'area', aLabel: '1 1/2', bLabel: '2/3' });
    expect(mixedArea.standard).toBe('5.NF.B.4');
    expect(mixedArea.requiredNumbers).toEqual(['1', '1/2', '2/3']);

    const moneyAdd = buildWordProblem({ kind: 'decimals-add-sub', op: 'add', a: '3.45', b: '1.8' });
    expect(moneyAdd.standard).toBe('5.NBT.B.7');
    expect(moneyAdd.requiredNumbers).toEqual(['3.45', '1.80']);

    const compositeVol = buildWordProblem({ kind: 'volume', l: 4, w: 3, h: 2, isComposite: true, secondLabel: '2 × 3 × 5' });
    expect(compositeVol.standard).toBe('5.MD.C.5');
    expect(compositeVol.requiredNumbers).toEqual(['4', '3', '2', '5']);
  });

  it('fixes fair-share wording cleanly with no awkward placeholder', () => {
    const res = buildWordProblem({ kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 });
    expect(res.scenario).not.toContain('— wait');
  });

  it('uses continuous ribbon context for box division with remainders and crates for exact division', () => {
    const exact = buildWordProblem({ kind: 'box-division', dividend: 768, divisor: 24 });
    expect(exact.scenario).toContain('books');
    const rem = buildWordProblem({ kind: 'box-division', dividend: 857, divisor: 32 });
    expect(rem.scenario).toContain('meters of craft ribbon');
    expect(rem.scenario).toContain('fraction of a meter');
  });

  it('pluralizes unit words accurately for 1 and keeps cluePhrases matching verbatim', () => {
    const singularSpecs: WordProblemSpec[] = [
      { kind: 'fractions-ops', sub: 'scaling', startValue: '1', factorLabel: '3/4' },
      { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 1, unitDen: 4 },
      { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 1, unitDen: 3 },
      { kind: 'fractions-ops', sub: 'area', aLabel: '2', bLabel: '3' },
      { kind: 'powers-of-ten', sub: 'exponents', input: '1', op: 'div', exp: 2, powerSymbol: '10²' },
      { kind: 'powers-of-ten', sub: 'exponents', input: '4.5', op: 'mul', exp: 0, powerSymbol: '10⁰' },
      { kind: 'g4-factors-multiples', sub: 'prime', value: 1 },
      { kind: 'decimals-add-sub', op: 'add', a: '1', b: '2.4' },
      { kind: 'decimals-add-sub', op: 'sub', a: '1', b: '0.4' },
      { kind: 'decimals-multiply', a: '1', b: '0.6' },
      { kind: 'decimals-divide', dividend: '1', divisor: '0.25' },
      { kind: 'decimals-divide', dividend: '1', divisor: '4' },
    ];
    for (const spec of singularSpecs) {
      const res = buildWordProblem(spec);
      expect(res.scenario).not.toMatch(/\b1 (miles|cups|grams|kilometers|liters|meters|siblings|tiles|trays)\b/);
      expect(res.scenario).not.toMatch(/\b[2-9] yard\b/);
      for (const phrase of res.cluePhrases) {
        expect(res.scenario).toContain(phrase);
      }
    }
    const expZero = buildWordProblem({
      kind: 'powers-of-ten',
      sub: 'exponents',
      input: '4.5',
      op: 'mul',
      exp: 0,
      powerSymbol: '10⁰',
    });
    expect(expZero.scenario).toContain('10⁰ (1)');
    expect(expZero.requiredNumbers).toEqual(['4.5', '1']);
  });

  it('differentiates decimals-divide whole vs decimal divisor without repeating ribbon and scales sub container', () => {
    const decWhole = buildWordProblem({ kind: 'decimals-divide', dividend: '4.8', divisor: '4' });
    const decDec = buildWordProblem({ kind: 'decimals-divide', dividend: '3.75', divisor: '0.25' });
    expect(decWhole.scenario.toLowerCase()).not.toContain('ribbon');
    expect(decDec.scenario.toLowerCase()).not.toContain('ribbon');
    expect(decWhole.scenario).not.toEqual(decDec.scenario);

    const smallSub = buildWordProblem({ kind: 'decimals-add-sub', op: 'sub', a: '2.5', b: '0.8' });
    expect(smallSub.scenario).toContain('water bottle');
    const largeSub = buildWordProblem({ kind: 'decimals-add-sub', op: 'sub', a: '5.2', b: '1.75' });
    expect(largeSub.scenario).toContain('water jug');
  });

  it('never leaks masked unknown answers in g3/g4 missing-value word problems', () => {
    const missingSide = buildWordProblem({
      kind: 'g3-shapes-perimeter',
      sub: 'missing-side',
      shapeName: 'Triangle',
      knownPerimeter: 21,
      knownSidesLabel: '6, 8',
    });
    expect(missingSide.scenario).not.toMatch(/\b7\b/);
    expect(missingSide.requiredNumbers).toEqual(['21', '6', '8']);

    const multUnknownFactor = buildWordProblem({
      kind: 'g3-multiplication-division',
      sub: 'unknown-factor',
      total: 24,
      knownB: 6,
      unknownRole: 'factorA',
    });
    expect(multUnknownFactor.scenario).not.toMatch(/\b4\b/);
    expect(multUnknownFactor.requiredNumbers).toEqual(['24', '6']);

    const multUnknownProduct = buildWordProblem({
      kind: 'g3-multiplication-division',
      sub: 'unknown-factor',
      knownA: 4,
      knownB: 6,
      unknownRole: 'product',
    });
    expect(multUnknownProduct.scenario).not.toMatch(/\b24\b/);
    expect(multUnknownProduct.requiredNumbers).toEqual(['4', '6']);

    const cmpTimes = buildWordProblem({
      kind: 'g4-comparison-measurement',
      sub: 'times-as-many',
      base: 6,
      total: 24,
      unknown: 'times',
    });
    expect(cmpTimes.scenario).not.toMatch(/\b4\b/);
    expect(cmpTimes.requiredNumbers).toEqual(['6', '24']);

    const cmpBase = buildWordProblem({
      kind: 'g4-comparison-measurement',
      sub: 'times-as-many',
      times: 4,
      total: 24,
      unknown: 'base',
    });
    expect(cmpBase.scenario).not.toMatch(/\b6\b/);
    expect(cmpBase.requiredNumbers).toEqual(['24', '4']);

    const anglePartB = buildWordProblem({
      kind: 'g4-angles-shapes',
      sub: 'angle-sums',
      partA: 35,
      partB: 55,
      total: 90,
      unknown: 'partB',
    });
    expect(anglePartB.scenario).not.toMatch(/\b55\b/);
    expect(anglePartB.requiredNumbers).toEqual(['90', '35']);
  });

  it('supports all Grade 2 specs with exact pluralization, non-spoiling prompts, and clean classroom copy', () => {
    const g2Missing = buildWordProblem({
      kind: 'g2-add-sub-data',
      sub: 'within-20',
      op: 'missing-addend',
      a: 7,
      b: 15,
    });
    expect(g2Missing.grade).toBe(2);
    expect(g2Missing.standard).toBe('2.OA.A.1 / 2.OA.B.2');
    expect(g2Missing.scenario).not.toMatch(/\b8\b/);
    expect(g2Missing.requiredNumbers).toEqual(['7', '15']);

    const g2MissingReversed = buildWordProblem({
      kind: 'g2-add-sub-data',
      sub: 'within-20',
      op: 'missing-addend',
      a: 15,
      b: 7,
    });
    expect(g2MissingReversed.scenario).not.toMatch(/\b8\b/);
    expect(g2MissingReversed.requiredNumbers).toEqual(['15', '7']);

    const g2Graph = buildWordProblem({
      kind: 'g2-add-sub-data',
      sub: 'graph',
      title: 'Favorite Pet',
      catA: 'Dogs',
      countA: 9,
      catB: 'Cats',
      countB: 5,
    });
    expect(g2Graph.standard).toBe('2.MD.D.10');
    expect(g2Graph.scenario).not.toMatch(/\b4\b/);

    const g2SingularSpecs: WordProblemSpec[] = [
      { kind: 'g2-add-sub-data', sub: 'within-20', op: 'add', a: 1, b: 1 },
      { kind: 'g2-add-sub-data', sub: 'graph', title: 'Pets', catA: 'Fish', countA: 1, catB: 'Birds', countB: 3 },
      { kind: 'g2-add-sub-100', op: 'sub', a: 21, b: 1 },
      { kind: 'g2-measuring-length', sub: 'measure', unit: 'in', lenA: 1, itemLabel: 'eraser' },
      { kind: 'g2-measuring-length', sub: 'compare', unit: 'cm', lenA: 5, lenB: 1, itemLabel: 'clip' },
      { kind: 'g2-number-line-ops', op: 'add', start: 25, change: 1 },
      { kind: 'g2-geometry-time-money', sub: 'money', label: 'stamp', valueA: 1 },
      { kind: 'g2-geometry-time-money', sub: 'shares', label: 'Square', valueA: 2, valueB: 1 },
      { kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 1, b: 1 },
    ];
    for (const spec of g2SingularSpecs) {
      const res = buildWordProblem(spec);
      expect(res.scenario).not.toMatch(/\b1 (apples|stickers|crayons|votes|beads|cards|inches|centimeters|spaces|cents|parts|rows|tiles)\b/);
      expect(res.scenario).not.toMatch(/\b(AI|Gemini|LLM|Amplify)\b/i);
      for (const phrase of res.cluePhrases) {
        expect(res.scenario).toContain(phrase);
      }
    }

    const g2Time = buildWordProblem({ kind: 'g2-geometry-time-money', sub: 'time', label: '9:05', valueA: 9, valueB: 5 });
    expect(g2Time.standard).toBe('2.MD.C.7');
    expect(g2Time.scenario).toContain('9:05');
    expect(g2Time.scenario).not.toContain('9:05 begins at 9:05');
    expect(g2Time.requiredNumbers).toEqual(['9', '05']);

    const g2Array = buildWordProblem({ kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 3, b: 4 });
    expect(g2Array.standard).toBe('2.OA.C.4');
    expect(g2Array.scenario).not.toMatch(/\b12\b/);
    expect(g2Array.requiredNumbers).toEqual(['3', '4']);
  });

  it('supports all Grade 1 specs with exact pluralization, non-spoiling prompts, and clean classroom copy', () => {
    const g1Missing = buildWordProblem({
      kind: 'g1-story-problems',
      sub: 'bond',
      bondKind: 'unknown-addend',
      a: 8,
      b: 13,
    });
    expect(g1Missing.grade).toBe(1);
    expect(g1Missing.standard).toBe('1.OA.A.1 / 1.OA.B.4');
    expect(g1Missing.scenario).not.toMatch(/\b5\b/);
    expect(g1Missing.requiredNumbers).toEqual(['8', '13']);

    const g1Within20Miss = buildWordProblem({
      kind: 'g1-within-20',
      op: 'missing-addend',
      a: 8,
      b: 14,
    });
    expect(g1Within20Miss.grade).toBe(1);
    expect(g1Within20Miss.scenario).not.toMatch(/\b6\b/);
    expect(g1Within20Miss.requiredNumbers).toEqual(['8', '14']);

    const g1SingularSpecs: WordProblemSpec[] = [
      { kind: 'g1-add-sub-data', sub: 'within-10', op: 'add', a: 1, b: 1 },
      { kind: 'g1-add-sub-data', sub: 'data', title: 'Pets', catA: 'Fish', countA: 1, catB: 'Cats', countB: 3 },
      { kind: 'g1-story-problems', sub: 'bond', bondKind: 'take-apart', a: 10, b: 1 },
      { kind: 'g1-story-problems', sub: 'bond', bondKind: 'three-addends', a: 1, b: 1, c: 1 },
      { kind: 'g1-within-20', op: 'sub', a: 11, b: 1 },
      { kind: 'g1-adding-within-100', sub: 'make-new-ten', a: 19, b: 1 },
      { kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 1, itemLabel: 'paperclip' },
      { kind: 'g1-geometry-time', sub: 'shares', label: 'Square', valueA: 2, valueB: 1 },
    ];
    for (const spec of g1SingularSpecs) {
      const res = buildWordProblem(spec);
      expect(res.scenario).not.toMatch(
        /\b1 (counters|votes|birds|frogs|turtles|ducks|beads|cubes|books|unit cubes|parts|sides|corners)\b/
      );
      expect(res.scenario).not.toMatch(/\b(AI|Gemini|LLM|Amplify)\b/i);
      for (const phrase of res.cluePhrases) {
        expect(res.scenario).toContain(phrase);
      }
    }
  });

  it('supports all Kindergarten specs with grade=0, exact pluralization, and non-spoiling prompts', () => {
    const gkMake10 = buildWordProblem({ kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: 6 });
    expect(gkMake10.grade).toBe(0);
    expect(gkMake10.standard).toBe('K.OA.A.4');
    expect(gkMake10.scenario).not.toMatch(/\b4\b/);
    expect(gkMake10.requiredNumbers).toEqual(['6', '10']);

    const gkTeen = buildWordProblem({ kind: 'gk-teen-numbers', sub: 'compose', ones: 4 });
    expect(gkTeen.grade).toBe(0);
    expect(gkTeen.standard).toBe('K.NBT.A.1');
    expect(gkTeen.scenario).not.toMatch(/\b14\b/);
    expect(gkTeen.requiredNumbers).toEqual(['10', '4']);

    const gkTeenMissingOnes = buildWordProblem({ kind: 'gk-teen-numbers', sub: 'missing-ones', ones: 4 });
    expect(gkTeenMissingOnes.grade).toBe(0);
    expect(gkTeenMissingOnes.standard).toBe('K.NBT.A.1');
    expect(gkTeenMissingOnes.operationSummary).toContain('?');
    expect(gkTeenMissingOnes.operationSummary).toBe('14 = 10 + ?');
    expect(gkTeenMissingOnes.scenario).not.toMatch(/\b4\b/);
    expect(gkTeenMissingOnes.requiredNumbers).toEqual(['14', '10']);
    for (const phrase of gkTeenMissingOnes.cluePhrases) {
      expect(gkTeenMissingOnes.scenario).toContain(phrase);
    }

    const g2MissingJumpAdd = buildWordProblem({
      kind: 'g2-number-line-ops',
      op: 'add',
      start: 34,
      change: 27,
      missingJump: true,
    });
    expect(g2MissingJumpAdd.grade).toBe(2);
    expect(g2MissingJumpAdd.standard).toBe('2.MD.B.6 / 2.NBT.B.5');
    expect(g2MissingJumpAdd.operationSummary).toContain('?');
    expect(g2MissingJumpAdd.operationSummary).toBe('34 + ? = 61');
    expect(g2MissingJumpAdd.scenario).not.toMatch(/\b27\b/);
    expect(g2MissingJumpAdd.requiredNumbers).toEqual(['34', '61']);
    for (const phrase of g2MissingJumpAdd.cluePhrases) {
      expect(g2MissingJumpAdd.scenario).toContain(phrase);
    }

    const g2MissingJumpSub = buildWordProblem({
      kind: 'g2-number-line-ops',
      op: 'sub',
      start: 72,
      change: 25,
      missingJump: true,
    });
    expect(g2MissingJumpSub.grade).toBe(2);
    expect(g2MissingJumpSub.operationSummary).toContain('?');
    expect(g2MissingJumpSub.operationSummary).toBe('72 − ? = 47');
    expect(g2MissingJumpSub.scenario).not.toMatch(/\b25\b/);
    expect(g2MissingJumpSub.requiredNumbers).toEqual(['72', '47']);
    for (const phrase of g2MissingJumpSub.cluePhrases) {
      expect(g2MissingJumpSub.scenario).toContain(phrase);
    }

    const gkSingularSpecs: WordProblemSpec[] = [
      { kind: 'gk-counting-10', sub: 'count', count: 1, itemWord: 'apples' },
      { kind: 'gk-counting-10', sub: 'count-forward', count: 5, start: 4 },
      { kind: 'gk-compare-numbers', sub: 'compare-groups', a: 1, b: 3, itemA: 'bears', itemB: 'frogs' },
      { kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Circle', sides: 0 },
      { kind: 'gk-add-sub-stories', op: 'add', a: 1, b: 1 },
      { kind: 'gk-add-sub-stories', op: 'sub', a: 5, b: 1 },
      { kind: 'gk-make-10', sub: 'decompose', whole: 6, partA: 1 },
      { kind: 'gk-teen-numbers', sub: 'compose', ones: 1 },
      { kind: 'gk-solid-shapes-measure', sub: 'sort-count', labelA: 'Cubes', countA: 1 },
    ];
    for (const spec of gkSingularSpecs) {
      const res = buildWordProblem(spec);
      expect(res.grade).toBe(0);
      expect(res.scenario).not.toMatch(/\b1 (apples|steps|numbers|bears|frogs|blocks|counters|stars|cubes|shapes|ones|straight sides|items)\b/);
      expect(res.scenario).not.toMatch(/\b(AI|Gemini|LLM|Amplify)\b/i);
      for (const phrase of res.cluePhrases) {
        expect(res.scenario).toContain(phrase);
      }
    }
  });

  it('uses domain-appropriate conversion contexts and ordinal denominator words', () => {
    const timeConv = buildWordProblem({
      kind: 'g4-comparison-measurement',
      sub: 'conversion',
      major: 3,
      fromUnit: 'hr',
      toUnit: 'min',
      minor: 15,
    });
    expect(timeConv.scenario).toContain('3 hr 15 min');
    expect(timeConv.scenario).not.toMatch(/leaps|bench/i);

    const massConv = buildWordProblem({
      kind: 'g4-comparison-measurement',
      sub: 'conversion',
      major: 5,
      fromUnit: 'kg',
      toUnit: 'g',
    });
    expect(massConv.scenario).toContain('weighs 5 kg');
    expect(massConv.scenario).not.toContain('long');

    const equivHalves = buildWordProblem({
      kind: 'g4-fraction-equivalence',
      sub: 'equivalent',
      num: 1,
      den: 4,
      targetDen: 2,
    });
    expect(equivHalves.scenario).toContain('halves');
    expect(equivHalves.scenario).not.toContain('2ths');

    const equivThirds = buildWordProblem({
      kind: 'g4-fraction-equivalence',
      sub: 'equivalent',
      num: 2,
      den: 6,
      targetDen: 3,
    });
    expect(equivThirds.scenario).toContain('thirds');
    expect(equivThirds.scenario).not.toContain('3ths');
  });
});
