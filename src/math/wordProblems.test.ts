import { describe, expect, it } from 'vitest';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';

const STANDARD_REGEX = /^[345]\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?(?:\s*\/\s*[345]\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?)?$/;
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
      expect(result.grade).toBe(5);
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

      if (spec.kind === 'coordinate-plane' && spec.sub === 'shapes') {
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
      { kind: 'powers-of-ten', sub: 'exponents', input: '1', op: 'div', exp: 2, powerSymbol: '10²' },
      { kind: 'decimals-add-sub', op: 'add', a: '1', b: '2.4' },
      { kind: 'decimals-add-sub', op: 'sub', a: '1', b: '0.4' },
      { kind: 'decimals-multiply', a: '1', b: '0.6' },
      { kind: 'decimals-divide', dividend: '1', divisor: '0.25' },
      { kind: 'decimals-divide', dividend: '1', divisor: '4' },
    ];
    for (const spec of singularSpecs) {
      const res = buildWordProblem(spec);
      expect(res.scenario).not.toMatch(/\b1 (miles|cups|grams|kilometers|liters|meters)\b/);
      for (const phrase of res.cluePhrases) {
        expect(res.scenario).toContain(phrase);
      }
    }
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
});
