import { describe, expect, it } from 'vitest';
import { ratCmp, ratFromMixedOrFrac, verifyStepsSummaryEquations } from './mathOracle.ts';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';

// Discrete countable nouns that must NEVER be paired with a non-integer quantity
const DISCRETE_NOUNS_RE =
  /\b(\d+(?:,\d{3})*(?:\.\d+)?|\d+\/\d+)\s+(?!1-unit\b)(people|teammates?|siblings?|students?|friends?|musicians?|sprinters?|bowls?|crates?|box(?:es)?|bags?|trays?|bins?|pots?|baskets?|cupcakes?|stickers?|books?|markers?|apples?|muffins?|ducks?|frogs?|birds?|turtles?|beads?|unit cubes?|cubes?|tiles?|banners?|seats?|cards?|marbles?|crayons?|seedlings?|rolls?|tulip bulbs?|bulbs?|visitors?|art tables?|giant sub sandwich(?:es)?|batch(?:es)?)\b/gi;

const SINGULAR_PLURAL_TRAP_RE =
  /\b1\s+(books|meters|art tables|rows|seedlings|teammates|cups|yards|miles|grams|trays|liters|kilometers|seconds|inches|feet|pounds|minutes|steps|markers|bins|bulbs|pots|rolls|muffins|boxes|jumps|musicians|tiles|banners|visitors|stickers|seats|counters|votes|apples|birds|frogs|turtles|ducks|beads|cubes|crayons|cards|marbles|cents|spaces|parts|sides|corners|items|stars|bears)\b/i;

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function assertWholeCountIntegrity(scenario: string, label: string): void {
  // Mask hyphenated compound modifiers like "1-unit wooden cubes" or "20-bead rekenrek"
  const masked = scenario.replace(/\b\d+(?:\.\d+)?-(?:unit|bead|frame|meter)\b/gi, '[COMPOUND]');
  let m: RegExpExecArray | null;
  DISCRETE_NOUNS_RE.lastIndex = 0;
  while ((m = DISCRETE_NOUNS_RE.exec(masked)) !== null) {
    const qty = m[1];
    const noun = m[2];
    expect(
      /^\d+(?:,\d{3})*$/.test(qty),
      `${label}: fractional/decimal quantity "${qty}" paired with discrete noun "${noun}" in "${scenario}"`
    ).toBe(true);
    const numVal = Number.parseInt(qty.replace(/,/g, ''), 10);
    expect(
      numVal,
      `${label}: non-positive quantity "${qty}" paired with discrete noun "${noun}" in "${scenario}"`
    ).toBeGreaterThanOrEqual(1);
  }
}

describe('R2-A: WordProblem plausibility, unit consistency, and non-spoiling audit', () => {
  const edgeAndPresetSpecs: WordProblemSpec[] = [
    // Grade 5
    { kind: 'box-division', dividend: 768, divisor: 24 },
    { kind: 'box-division', dividend: 857, divisor: 32 },
    { kind: 'box-division', dividend: 1, divisor: 1 },
    { kind: 'box-division', dividend: 5, divisor: 2 },
    { kind: 'whole-multiply', a: 1, b: 1 },
    { kind: 'whole-multiply', a: 34, b: 26 },
    { kind: 'fractions-division', sub: 'fair-share', a: 1, b: 3 },
    { kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 },
    { kind: 'fractions-division', sub: 'fair-share', a: 2, b: 1 },
    { kind: 'fractions-division', sub: 'whole-frac', w: 1, n: 3, d: 4 },
    { kind: 'fractions-division', sub: 'whole-frac', w: 4, n: 5, d: 4 },
    { kind: 'fractions-ops', sub: 'area', aLabel: '2/3', bLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'area', aLabel: '1 1/2', bLabel: '2/3' },
    { kind: 'fractions-ops', sub: 'scaling', startValue: '1', factorLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'scaling', startValue: '8', factorLabel: '5/4' },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 1, unitDen: 4 },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 1, unitDen: 3 },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 4, unitDen: 5 },
    { kind: 'powers-of-ten', sub: 'exponents', input: '4.75', op: 'mul', exp: 2, powerSymbol: '10²' },
    { kind: 'powers-of-ten', sub: 'exponents', input: '540', op: 'div', exp: 3, powerSymbol: '10³' },
    { kind: 'powers-of-ten', sub: 'exponents', input: '1', op: 'div', exp: 0, powerSymbol: '10⁰' },
    { kind: 'powers-of-ten', sub: 'metric', value: '3.4', fromUnit: 'm', toUnit: 'cm', op: 'mul', exp: 2 },
    { kind: 'powers-of-ten', sub: 'metric', value: '1850', fromUnit: 'g', toUnit: 'kg', op: 'div', exp: 3 },
    { kind: 'powers-of-ten', sub: 'metric', value: '0.6', fromUnit: 'L', toUnit: 'mL', op: 'mul', exp: 3 },
    { kind: 'coordinate-plane', sub: 'plot', x: 3, y: 7 },
    { kind: 'coordinate-plane', sub: 'shapes', shapeName: 'Rectangle', missingLabel: 'D' },
    { kind: 'coordinate-plane', sub: 'patterns', ruleLabel: 'y = 2x', ruleX: 'Start 0, +1', ruleY: 'Start 0, +2' },
    { kind: 'volume', l: 1, w: 1, h: 1 },
    { kind: 'volume', l: 5, w: 3, h: 1 },
    { kind: 'volume', l: 4, w: 3, h: 2, isComposite: true, secondLabel: '2 × 3 × 5' },
    { kind: 'decimals-add-sub', op: 'add', a: '3.45', b: '1.8' },
    { kind: 'decimals-add-sub', op: 'add', a: '1', b: '2.4' },
    { kind: 'decimals-add-sub', op: 'sub', a: '5.2', b: '1.75' },
    { kind: 'decimals-add-sub', op: 'sub', a: '1.2', b: '4.5' }, // reversed subtraction input
    { kind: 'decimals-multiply', a: '1', b: '0.6' },
    { kind: 'decimals-multiply', a: '2.4', b: '1.5' },
    { kind: 'decimals-divide', dividend: '4.8', divisor: '1' },
    { kind: 'decimals-divide', dividend: '4.8', divisor: '4' },
    { kind: 'decimals-divide', dividend: '3.75', divisor: '0.25' },
    { kind: 'decimals-place-value', sub: 'shift', input: '0.47', factorLabel: '× 100', shift: 2 },
    { kind: 'decimals-place-value', sub: 'shift', input: '45', factorLabel: '÷ 10', shift: -1 },
    { kind: 'decimals-place-value', sub: 'shift', input: '3.2', factorLabel: '× 1', shift: 0 },
    { kind: 'decimals-place-value', sub: 'digit', number: '4.672', placeLabel: 'Hundredths' },
    { kind: 'decimals-place-value', sub: 'compare', a: '1', b: '0.98' },
    { kind: 'decimals-place-value', sub: 'round', value: '1', targetLabel: 'Tenth' },
    { kind: 'fractions-unlike', op: 'add', aLabel: '1/2', bLabel: '1/3' },
    { kind: 'fractions-unlike', op: 'sub', aLabel: '2/3', bLabel: '2 1/4' }, // reversed subtraction input
    // Grade 4
    { kind: 'g4-factors-multiples', sub: 'factors', target: 1 },
    { kind: 'g4-factors-multiples', sub: 'factors', target: 24 },
    { kind: 'g4-factors-multiples', sub: 'prime', value: 1 },
    { kind: 'g4-factors-multiples', sub: 'multiples', a: 1 },
    { kind: 'g4-factors-multiples', sub: 'multiples', a: 1, b: 6 },
    { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 1, den: 4, targetDen: 2 },
    { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 2, den: 6, targetDen: 3 },
    { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 5, den: 4, targetDen: 8 },
    { kind: 'g4-fraction-equivalence', sub: 'benchmarks', num: 3, den: 8 },
    { kind: 'g4-fraction-equivalence', sub: 'compare', aLabel: '2/3', bLabel: '3/5' },
    { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'add', aLabel: '2/5', bLabel: '4/5' },
    { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'sub', aLabel: '1/5', bLabel: '4/5' }, // reversed
    { kind: 'g4-fraction-operations', sub: 'mixed', op: 'add', aLabel: '1 3/5', bLabel: '1 4/5' },
    { kind: 'g4-fraction-operations', sub: 'mixed', op: 'sub', aLabel: '1 3/5', bLabel: '3 1/5' }, // reversed
    { kind: 'g4-fraction-operations', sub: 'whole-times', k: 1, fracLabel: '5/4' },
    { kind: 'g4-place-value-decimals', sub: 'place-value', value: 45326 },
    { kind: 'g4-place-value-decimals', sub: 'round-whole', value: 46720, roundTo: 1000 },
    { kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '1', hundredthsOrB: '27', decKind: 'add' },
    { kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '0.4', hundredthsOrB: '0.38', decKind: 'compare' },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 1, times: 4, unknown: 'total' },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 6, total: 24, unknown: 'times' },
    { kind: 'g4-comparison-measurement', sub: 'times-as-many', times: 4, total: 24, unknown: 'base' },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 3, fromUnit: 'km', toUnit: 'm' },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 2, fromUnit: 'km', toUnit: 'm', minor: 350 },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 5, fromUnit: 'kg', toUnit: 'g', minor: 200 },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 3, fromUnit: 'lb', toUnit: 'oz' },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 2, fromUnit: 'L', toUnit: 'mL', minor: 400 },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 4, fromUnit: 'gal', toUnit: 'qt' },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 3, fromUnit: 'hr', toUnit: 'min', minor: 15 },
    { kind: 'g4-comparison-measurement', sub: 'conversion', major: 4, fromUnit: 'min', toUnit: 'sec' },
    { kind: 'g4-multi-digit-ops', sub: 'multiply', a: 1, b: 1 },
    { kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 847, divisor: 4 },
    { kind: 'g4-angles-shapes', sub: 'protractor', deg: 60 },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'partB' },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'partA' },
    { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 45, partB: 60, total: 105, unknown: 'total' },
    { kind: 'g4-angles-shapes', sub: 'shapes-symmetry', shapeName: 'Rectangle' },
    // Grade 3
    { kind: 'g3-equal-groups', groups: 1, size: 1, containerLabel: 'boxes', itemLabel: 'apples' },
    { kind: 'g3-equal-groups', groups: 4, size: 1, containerLabel: 'bag', itemLabel: 'apple' },
    { kind: 'g3-scaled-graphs', title: 'Pets', scale: 2, categoryLabel: 'Cats', iconCount: 1, unitWord: 'pets' },
    { kind: 'g3-area-multiplication', sub: 'tiling', rows: 1, cols: 1 },
    { kind: 'g3-area-multiplication', sub: 'distributive', rows: 6, cols: 8, splitCol: 5 },
    { kind: 'g3-area-multiplication', sub: 'composite', outerRows: 6, outerCols: 7, cutRows: 2, cutCols: 3 },
    { kind: 'g3-add-sub-1000', sub: 'round', value: 467, nearest: 10 },
    { kind: 'g3-add-sub-1000', sub: 'add', a: 1, b: 1 },
    { kind: 'g3-add-sub-1000', sub: 'sub', a: 264, b: 500 }, // reversed
    { kind: 'g3-multiplication-division', sub: 'fact-family', knownA: 4, knownB: 6, unknownRole: 'product' },
    { kind: 'g3-multiplication-division', sub: 'fact-family', total: 24, knownA: 4, unknownRole: 'factorB' },
    { kind: 'g3-multiplication-division', sub: 'share', total: 1, knownA: 1 },
    { kind: 'g3-multiplication-division', sub: 'group', total: 1, knownB: 1 },
    { kind: 'g3-multiplication-division', sub: 'unknown-factor', total: 24, knownB: 6, unknownRole: 'factorA' },
    { kind: 'g3-fractions-number-line', sub: 'number-line', num: 1, den: 4 },
    { kind: 'g3-fractions-number-line', sub: 'equivalence', numA: 2, denA: 3, denB: 6 },
    { kind: 'g3-fractions-number-line', sub: 'compare', aLabel: '3/4', bLabel: '3/8' },
    { kind: 'g3-measurement-time', sub: 'time', startLabel: '2:45', elapsedMinutes: 0 },
    { kind: 'g3-measurement-time', sub: 'time', startLabel: '2:45', elapsedMinutes: 1 },
    { kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: '1' },
    { kind: 'g3-measurement-time', sub: 'volume-mass', value: 650, unit: 'mL', secondValue: 250 },
    { kind: 'g3-shapes-perimeter', sub: 'classify', shapeName: 'Rhombus' },
    { kind: 'g3-shapes-perimeter', sub: 'perimeter', shapeName: 'Rectangle', sidesLabel: '9, 5, 9, 5' },
    { kind: 'g3-shapes-perimeter', sub: 'missing-side', shapeName: 'Triangle', knownPerimeter: 21, knownSidesLabel: '6, 8' },
    { kind: 'g3-shapes-perimeter', sub: 'area-perim', rectALabel: '1 × 5', rectBLabel: '3 × 3' },
    // Grades K–2 (including reversed subtraction and singulars)
    { kind: 'g2-add-sub-data', sub: 'within-20', op: 'sub', a: 6, b: 14 }, // reversed
    { kind: 'g2-add-sub-100', op: 'sub', a: 28, b: 62 }, // reversed
    { kind: 'g2-measuring-length', sub: 'measure', unit: 'in', lenA: 1, itemLabel: 'eraser' },
    { kind: 'g2-measuring-length', sub: 'compare', unit: 'cm', lenA: 5, lenB: 12, itemLabel: 'clip' },
    { kind: 'g2-number-line-ops', op: 'sub', start: 20, change: 45, missingJump: true }, // reversed
    { kind: 'g2-numbers-to-1000', sub: 'place-value', a: 348 },
    { kind: 'g2-numbers-to-1000', sub: 'skip-count', a: 285, b: 325, step: 10 },
    { kind: 'g2-numbers-to-1000', sub: 'compare', a: 412, b: 398 },
    { kind: 'g2-geometry-time-money', sub: 'time', label: '9:05', valueA: 9, valueB: 5 },
    { kind: 'g2-geometry-time-money', sub: 'money', label: 'stamp', valueA: 1 },
    { kind: 'g2-geometry-time-money', sub: 'shares', label: 'Circle', valueA: 4, valueB: 1 },
    { kind: 'g2-add-sub-1000-arrays', sub: 'add-sub-1000', op: 'sub', a: 120, b: 420 }, // reversed
    { kind: 'g2-add-sub-1000-arrays', sub: 'odd-even', a: 1 },
    { kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 1, b: 1 },
    { kind: 'g1-add-sub-data', sub: 'within-10', op: 'sub', a: 3, b: 9 }, // reversed
    { kind: 'g1-story-problems', sub: 'bond', bondKind: 'take-apart', a: 4, b: 11 }, // reversed
    { kind: 'g1-within-20', op: 'sub', a: 5, b: 14 }, // reversed
    { kind: 'g1-adding-within-100', sub: 'sub-tens', a: 20, b: 80 }, // reversed
    { kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 1, itemLabel: 'paperclip' },
    { kind: 'g1-geometry-time', sub: 'shapes', label: 'Triangle', valueA: 1, valueB: 1 },
    { kind: 'gk-counting-10', sub: 'count', count: 1, itemWord: 'star' },
    { kind: 'gk-compare-numbers', sub: 'compare-groups', a: 1, b: 4, itemA: 'bears', itemB: 'frogs' },
    { kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Circle', sides: 1 },
    { kind: 'gk-add-sub-stories', op: 'sub', a: 2, b: 7, itemWord: 'duck' }, // reversed
    { kind: 'gk-make-10', sub: 'decompose', whole: 3, partA: 8 }, // reversed
    { kind: 'gk-teen-numbers', sub: 'missing-ones', ones: 1 },
    { kind: 'gk-solid-shapes-measure', sub: 'sort-count', labelA: 'Cubes', countA: 1 },
  ];

  it('enforces whole-count entity integrity, singular/plural agreement, verbatim clues, and clean math across all edge & preset specs', () => {
    for (const spec of edgeAndPresetSpecs) {
      const ctx = buildWordProblem(spec);
      const label = `${spec.kind}:${'sub' in spec ? spec.sub : 'default'}`;

      assertWholeCountIntegrity(ctx.scenario, label);

      expect(ctx.scenario, `${label}: plural trap`).not.toMatch(SINGULAR_PLURAL_TRAP_RE);
      expect(ctx.scenario, `${label}: commercial/AI leak`).not.toMatch(/\b(AI|Gemini|LLM|Amplify)\b/i);
      expect(ctx.clueReason, `${label}: commercial/AI leak`).not.toMatch(/\b(AI|Gemini|LLM|Amplify)\b/i);

      for (const phrase of ctx.cluePhrases) {
        expect(ctx.scenario, `${label}: cluePhrase "${phrase}" missing`).toContain(phrase);
      }
      for (const reqNum of ctx.requiredNumbers ?? []) {
        expect(ctx.scenario, `${label}: requiredNumber "${reqNum}" missing`).toContain(reqNum);
      }

      const eqCheck = verifyStepsSummaryEquations(ctx.clueReason);
      expect(eqCheck.ok, `${label}: equation mismatch in clueReason: ${eqCheck.failures.join('; ')}`).toBe(true);
    }
  });

  it('enforces unit consistency across area, box-division, fraction division, and unit conversions', () => {
    // 1. Area questions ask in square <unit> matching operand <unit>
    const fracArea = buildWordProblem({ kind: 'fractions-ops', sub: 'area', aLabel: '2/3', bLabel: '3/4' });
    expect(fracArea.scenario).toMatch(/\byard/i);
    expect(fracArea.scenario).toContain('in square yards');

    const decArea = buildWordProblem({ kind: 'decimals-multiply', a: '0.4', b: '0.6' });
    expect(decArea.scenario).toMatch(/\bmeter/i);
    expect(decArea.scenario).toContain('in square meters');

    const g3Area = buildWordProblem({ kind: 'g3-area-multiplication', sub: 'tiling', rows: 4, cols: 7 });
    expect(g3Area.scenario).toContain('in square units');

    // 2. box-division exact vs remainder never puts fractional crates/books
    const exactBox = buildWordProblem({ kind: 'box-division', dividend: 144, divisor: 12 });
    expect(exactBox.scenario).toContain('crates');
    expect(exactBox.scenario).not.toContain('fraction of');

    const remBox = buildWordProblem({ kind: 'box-division', dividend: 145, divisor: 12 });
    expect(remBox.scenario).toContain('meters of craft ribbon');
    expect(remBox.scenario).toContain('fraction of a meter');
    expect(remBox.scenario).not.toContain('crate');

    // 3. Fraction division sharing vs grouping units
    const wholeByUnit = buildWordProblem({ kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 3, unitDen: 4 });
    expect(wholeByUnit.scenario).toContain('How many cupcakes');

    const unitByWhole = buildWordProblem({ kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 4, unitDen: 3 });
    expect(unitByWhole.scenario).toContain('What fraction of the whole pan');

    // 4. Unit conversion contexts match physical domain (never leaping hours or measuring gallons in length)
    const timeConv = buildWordProblem({ kind: 'g4-comparison-measurement', sub: 'conversion', major: 3, fromUnit: 'hr', toUnit: 'min', minor: 15 });
    expect(timeConv.scenario).not.toMatch(/leaps|bench|long/i);
    expect(timeConv.scenario).toContain('into min');

    const massConv = buildWordProblem({ kind: 'g4-comparison-measurement', sub: 'conversion', major: 4, fromUnit: 'lb', toUnit: 'oz' });
    expect(massConv.scenario).not.toMatch(/leaps|bench|long/i);
    expect(massConv.scenario).toContain('weighs');

    const capConv = buildWordProblem({ kind: 'g4-comparison-measurement', sub: 'conversion', major: 2, fromUnit: 'gal', toUnit: 'qt', minor: 1 });
    expect(capConv.scenario).not.toMatch(/leaps|bench|long/i);
    expect(capConv.scenario).toContain('capacity');

    const metricMass = buildWordProblem({ kind: 'powers-of-ten', sub: 'metric', value: '1850', fromUnit: 'g', toUnit: 'kg', op: 'div', exp: 3 });
    expect(metricMass.scenario).not.toContain('track practice');
    expect(metricMass.scenario).toContain('weighs');

    // 5. g4-fraction-equivalence never emits "2ths" or "3ths"
    for (const den of [2, 3, 4, 5, 6, 8, 10, 12]) {
      const eq = buildWordProblem({ kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 1, den: 2, targetDen: den });
      expect(eq.scenario).not.toMatch(/\b[23]ths\b/);
    }

    // 6. g3-equal-groups with size=1 uses plural noun in "How many ... are there in all?"
    const eqGrp1 = buildWordProblem({ kind: 'g3-equal-groups', groups: 4, size: 1, containerLabel: 'bags', itemLabel: 'apples' });
    expect(eqGrp1.scenario).toContain('1 apple in each');
    expect(eqGrp1.scenario).toContain('How many apples are there in all?');

    // 7. gk-counting-10 with singular itemWord uses plural in "how many ... there are in all"
    const gkCount1 = buildWordProblem({ kind: 'gk-counting-10', sub: 'count', count: 1, itemWord: 'star' });
    expect(gkCount1.scenario).toContain('1 star');
    expect(gkCount1.scenario).toContain('how many stars there are in all');
  });

  it('guarantees minuend >= subtrahend across all subtraction specs even when operands are reversed', () => {
    const subSpecs: WordProblemSpec[] = [
      { kind: 'decimals-add-sub', op: 'sub', a: '1.25', b: '4.5' },
      { kind: 'fractions-unlike', op: 'sub', aLabel: '1/3', bLabel: '3/4' },
      { kind: 'g3-add-sub-1000', sub: 'sub', a: 120, b: 500 },
      { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'sub', aLabel: '1/5', bLabel: '4/5' },
      { kind: 'g4-fraction-operations', sub: 'mixed', op: 'sub', aLabel: '1 3/5', bLabel: '3 1/5' },
      { kind: 'g1-add-sub-data', sub: 'within-10', op: 'sub', a: 2, b: 9 },
      { kind: 'g1-story-problems', sub: 'bond', bondKind: 'take-apart', a: 4, b: 13 },
      { kind: 'g1-within-20', op: 'sub', a: 6, b: 15 },
      { kind: 'g1-adding-within-100', sub: 'sub-tens', a: 20, b: 70 },
      { kind: 'g2-add-sub-data', sub: 'within-20', op: 'sub', a: 5, b: 14 },
      { kind: 'g2-add-sub-100', op: 'sub', a: 19, b: 64 },
      { kind: 'g2-number-line-ops', op: 'sub', start: 18, change: 45 },
      { kind: 'g2-add-sub-1000-arrays', sub: 'add-sub-1000', op: 'sub', a: 150, b: 430 },
      { kind: 'gk-add-sub-stories', op: 'sub', a: 2, b: 8 },
      { kind: 'gk-make-10', sub: 'decompose', whole: 3, partA: 9 },
    ];

    for (const spec of subSpecs) {
      const ctx = buildWordProblem(spec);
      const summary = ctx.operationSummary ?? '';
      const m = /^([^\s−-]+)\s*[−-]\s*([^\s=]+)$/.exec(summary.trim());
      if (m) {
        const left = ratFromMixedOrFrac(m[1]);
        const right = ratFromMixedOrFrac(m[2]);
        expect(left && right, `${spec.kind}: failed to parse subtraction summary "${summary}"`).toBeTruthy();
        expect(ratCmp(left!, right!), `${spec.kind}: minuend < subtrahend in "${summary}"`).toBeGreaterThanOrEqual(0);
      } else if (spec.kind === 'gk-make-10') {
        const eqM = /^(\d+)\s*=\s*(\d+)\s*\+\s*\?$/.exec(summary.trim());
        expect(eqM).toBeTruthy();
        expect(Number(eqM![1])).toBeGreaterThanOrEqual(Number(eqM![2]));
      }
    }
  });

  it('verifies seeded random specs across all grades preserve plausibility and non-spoiling', () => {
    const rng = makeSeededRng(20261225);
    const denoms = [2, 3, 4, 5, 6, 8, 10, 12];
    const metricPairs: Array<[string, string, 'mul' | 'div', number]> = [
      ['km', 'm', 'mul', 3],
      ['m', 'cm', 'mul', 2],
      ['cm', 'm', 'div', 2],
      ['kg', 'g', 'mul', 3],
      ['g', 'kg', 'div', 3],
      ['L', 'mL', 'mul', 3],
    ];

    for (let i = 0; i < 40; i++) {
      const a = 1 + Math.floor(rng() * 9);
      const b = 2 + Math.floor(rng() * 8);
      const d = denoms[Math.floor(rng() * denoms.length)];
      const mp = metricPairs[Math.floor(rng() * metricPairs.length)];

      const specs: WordProblemSpec[] = [
        { kind: 'box-division', dividend: a * 12 + (i % 2 === 0 ? 0 : 5), divisor: 12 },
        { kind: 'fractions-division', sub: 'fair-share', a, b },
        { kind: 'fractions-ops', sub: 'unit-div', divKind: i % 2 === 0 ? 'whole-by-unit' : 'unit-by-whole', whole: a, unitDen: d },
        { kind: 'powers-of-ten', sub: 'metric', value: String(a + 0.5), fromUnit: mp[0], toUnit: mp[1], op: mp[2], exp: mp[3] },
        { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 1, den: 2, targetDen: d },
        { kind: 'g3-equal-groups', groups: a, size: b === 2 ? 1 : b, containerLabel: 'bags', itemLabel: 'apples' },
        { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 25, partB: 65, total: 90, unknown: i % 2 === 0 ? 'partA' : 'partB' },
        { kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: a },
      ];

      for (const spec of specs) {
        const ctx = buildWordProblem(spec);
        assertWholeCountIntegrity(ctx.scenario, `seed-${i}:${spec.kind}`);
        expect(ctx.scenario).not.toMatch(SINGULAR_PLURAL_TRAP_RE);
        for (const p of ctx.cluePhrases) {
          expect(ctx.scenario).toContain(p);
        }
      }
    }
  });
});
