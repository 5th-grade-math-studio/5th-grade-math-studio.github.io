import { describe, expect, it } from 'vitest';
import { buildG4FractionEquivalenceWorksheet } from '../units/g4-fraction-equivalence/worksheet.ts';
import {
  benchmarkLabel,
  buildBenchmarkDemoSteps,
  buildCompareDemoSteps,
  buildEquivalenceDemoSteps,
  buildEquivalentFraction,
  checkEquivalentGuess,
  classifyBenchmark,
  compareToHalf,
  compareTwoFractions,
  generateG4Unit2SprintProblem,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
  getG4Unit2SprintKey,
  getSimplificationDivisors,
  validateFractionInput,
} from './g4FractionEquivalence.ts';

function makeSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('g4FractionEquivalence math engine', () => {
  it('validates fraction inputs with classroom-friendly errors', () => {
    expect(validateFractionInput(2, 3)).toEqual({ valid: true, num: 2, den: 3 });
    expect(validateFractionInput(0, 4)).toEqual({ valid: true, num: 0, den: 4 });
    expect(validateFractionInput(4, 4)).toEqual({ valid: true, num: 4, den: 4 });

    expect(validateFractionInput(1, 0).valid).toBe(false);
    expect(validateFractionInput(5, 4).valid).toBe(false);
    expect(validateFractionInput(-1, 4).valid).toBe(false);
    expect(validateFractionInput(1, 25).valid).toBe(false);
    expect(validateFractionInput(3, 100, 100).valid).toBe(true);
    expect(validateFractionInput(1.5, 4).valid).toBe(false);
  });

  it('builds exact scaled equivalent fractions and simplification divisors', () => {
    const built = buildEquivalentFraction(2, 3, 4);
    expect(built.original).toEqual({ num: 2, den: 3 });
    expect(built.scaled).toEqual({ num: 8, den: 12 });
    expect(built.factor).toBe(4);
    expect(built.equationLabel).toBe('2/3 = (2 × 4)/(3 × 4) = 8/12');

    expect(getSimplificationDivisors(6, 12)).toEqual([2, 3, 6]);
    expect(getSimplificationDivisors(3, 5)).toEqual([]);
  });

  it('checks equivalent guesses and detects additive and single-side traps', () => {
    const exactScale = checkEquivalentGuess(2, 3, 8, 12);
    expect(exactScale.ok).toBe(true);
    expect(exactScale.kind).toBe('exact');

    const exactSimplify = checkEquivalentGuess(6, 8, 3, 4);
    expect(exactSimplify.ok).toBe(true);
    expect(exactSimplify.kind).toBe('exact');

    const exactCross = checkEquivalentGuess(4, 6, 6, 9);
    expect(exactCross.ok).toBe(true);
    expect(exactCross.kind).toBe('exact');

    // Additive trap: 2/3 -> (2+2)/(3+2) = 4/5
    const additive = checkEquivalentGuess(2, 3, 4, 5);
    expect(additive.ok).toBe(false);
    expect(additive.kind).toBe('additive-trap');
    expect(additive.message).toContain('Adding the same number');

    // Changed only denominator: 2/3 -> 2/6
    const onlyDen = checkEquivalentGuess(2, 3, 2, 6);
    expect(onlyDen.ok).toBe(false);
    expect(onlyDen.kind).toBe('only-den-changed');

    // Regression: singular "1 piece" vs plural "pieces" when denominator is 1
    const onlyDenOne = checkEquivalentGuess(2, 3, 2, 1);
    expect(onlyDenOne.ok).toBe(false);
    expect(onlyDenOne.kind).toBe('only-den-changed');
    expect(onlyDenOne.message).toContain('1 piece ');
    expect(onlyDenOne.message).not.toContain('1 pieces');

    // Changed only numerator: 2/3 -> 4/3
    const onlyNum = checkEquivalentGuess(2, 3, 4, 3);
    expect(onlyNum.ok).toBe(false);
    expect(onlyNum.kind).toBe('only-num-changed');

    // Same fraction
    const same = checkEquivalentGuess(2, 3, 2, 3);
    expect(same.ok).toBe(false);
    expect(same.kind).toBe('same-fraction');

    // Wrong scale must not spoil expected numerator (= 8)
    const wrongScale = checkEquivalentGuess(2, 3, 5, 12);
    expect(wrongScale.ok).toBe(false);
    expect(wrongScale.kind).toBe('wrong-scale');
    expect(wrongScale.message).toContain('multiply by 4');
    expect(wrongScale.message).not.toContain('= 8');
    expect(wrongScale.message).not.toContain('2 × 4 = 8');
  });

  it('classifies benchmarks using exact integer arithmetic (no floats)', () => {
    expect(classifyBenchmark(0, 6)).toBe('zero');
    expect(classifyBenchmark(3, 8)).toBe('less-than-half');
    expect(classifyBenchmark(4, 8)).toBe('half');
    expect(classifyBenchmark(5, 8)).toBe('between-half-and-one');
    expect(classifyBenchmark(8, 8)).toBe('one');
    expect(classifyBenchmark(9, 8)).toBe('greater-than-one');

    expect(compareToHalf(5, 12)).toBe('<');
    expect(compareToHalf(6, 12)).toBe('=');
    expect(compareToHalf(7, 12)).toBe('>');

    expect(benchmarkLabel('half')).toBe('Equal to 1/2');
    expect(getBenchmarkCompareFeedback(3, 8, '<').ok).toBe(true);
    const bmWrongLt = getBenchmarkCompareFeedback(3, 8, '>');
    expect(bmWrongLt.ok).toBe(false);
    expect(bmWrongLt.message).toContain('half of 8');
    expect(bmWrongLt.message).not.toContain('< 1/2');

    const bmWrongEq = getBenchmarkCompareFeedback(4, 8, '<');
    expect(bmWrongEq.ok).toBe(false);
    expect(bmWrongEq.message).not.toContain('is equal to 1/2');

    const bmWrongGt = getBenchmarkCompareFeedback(5, 8, '<');
    expect(bmWrongGt.ok).toBe(false);
    expect(bmWrongGt.message).not.toContain('> 1/2');

    // Regression: odd denominators must use plain-language halfway phrasing, never "2.5/5"
    const oddLt = getBenchmarkCompareFeedback(2, 5, '<');
    expect(oddLt.ok).toBe(true);
    expect(oddLt.message).toContain('halfway between 2/5 and 3/5');
    expect(oddLt.message).not.toMatch(/\d+\.5\/\d+/);

    const oddGt = getBenchmarkCompareFeedback(3, 5, '>');
    expect(oddGt.ok).toBe(true);
    expect(oddGt.message).toContain('halfway between 2/5 and 3/5');
    expect(oddGt.message).not.toMatch(/\d+\.5\/\d+/);

    // Regression: singular "1 part" vs plural "parts" in benchmark feedback (1/3 vs 1/2)
    const onePartLt = getBenchmarkCompareFeedback(1, 3, '<');
    expect(onePartLt.ok).toBe(true);
    expect(onePartLt.message).toContain('1 part');
    expect(onePartLt.message).not.toContain('1 parts');
  });

  it('compares fraction pairs accurately and diagnoses larger-denominator trap', () => {
    const cmp1 = compareTwoFractions({ num: 2, den: 3 }, { num: 3, den: 5 });
    expect(cmp1.symbol).toBe('>');
    expect(cmp1.commonDen).toBe(15);
    expect(cmp1.scaledANum).toBe(10);
    expect(cmp1.scaledBNum).toBe(9);

    const cmpEq = compareTwoFractions({ num: 2, den: 6 }, { num: 1, den: 3 });
    expect(cmpEq.symbol).toBe('=');

    // Same numerator trap: 3/8 vs 3/5, student guesses 3/8 > 3/5
    const trapSameNum = getFractionCompareFeedback(
      { num: 3, den: 8 },
      { num: 3, den: 5 },
      '>'
    );
    expect(trapSameNum.ok).toBe(false);
    expect(trapSameNum.kind).toBe('larger-den-trap');
    expect(trapSameNum.message).toContain('denominator trap');

    // Larger denominator on right: 1/3 vs 1/6, student guesses 1/3 < 1/6
    const trapRight = getFractionCompareFeedback(
      { num: 1, den: 3 },
      { num: 1, den: 6 },
      '<'
    );
    expect(trapRight.ok).toBe(false);
    expect(trapRight.kind).toBe('larger-den-trap');

    // Numerator-only trap: 2/5 vs 1/2 -> 2 > 1 so student guesses 2/5 > 1/2
    const numTrap = getFractionCompareFeedback(
      { num: 2, den: 5 },
      { num: 1, den: 2 },
      '>'
    );
    expect(numTrap.ok).toBe(false);
    expect(numTrap.kind).toBe('numerator-only-trap');

    // Regression: singular "1 piece" vs plural "pieces" in same-numerator trap (1/4 vs 1/6)
    const onePieceTrap = getFractionCompareFeedback(
      { num: 1, den: 4 },
      { num: 1, den: 6 },
      '<'
    );
    expect(onePieceTrap.ok).toBe(false);
    expect(onePieceTrap.kind).toBe('larger-den-trap');
    expect(onePieceTrap.message).toContain('1 piece');
    expect(onePieceTrap.message).not.toContain('1 pieces');
    expect(onePieceTrap.message).not.toContain('1/4 > 1/6');

    // Regression: fallback wrong and equal-pair wrong messages do not spoil < / = / >
    const wrongCmp = getFractionCompareFeedback(
      { num: 2, den: 3 },
      { num: 3, den: 5 },
      '='
    );
    expect(wrongCmp.ok).toBe(false);
    expect(wrongCmp.kind).toBe('wrong');
    expect(wrongCmp.message).toContain('15');
    expect(wrongCmp.message).not.toContain('2/3 (10/15) > 3/5 (9/15)');
    expect(wrongCmp.message).not.toContain('>');

    const wrongEq = getFractionCompareFeedback(
      { num: 2, den: 6 },
      { num: 1, den: 3 },
      '<'
    );
    expect(wrongEq.ok).toBe(false);
    expect(wrongEq.kind).toBe('wrong');
    expect(wrongEq.message).not.toContain('EQUAL (=)');
  });

  it('builds 4-step demo sequences for all three tabs', () => {
    const eqSteps = buildEquivalenceDemoSteps(2, 3, 4);
    expect(eqSteps).toHaveLength(4);
    expect(eqSteps[3].title).toContain('2/3 = 8/12');

    const bmSteps = buildBenchmarkDemoSteps(5, 8);
    expect(bmSteps).toHaveLength(4);
    expect(bmSteps[3].title).toContain('5/8 > 1/2');

    const oddBmSteps = buildBenchmarkDemoSteps(1, 3);
    expect(oddBmSteps).toHaveLength(4);
    expect(oddBmSteps[1].narration).toContain('halfway between 1/3 and 2/3');
    expect(oddBmSteps[1].narration).not.toMatch(/\d+\.5\/\d+/);

    const cmpSteps = buildCompareDemoSteps({ num: 3, den: 4 }, { num: 5, den: 8 });
    expect(cmpSteps).toHaveLength(4);
    expect(cmpSteps[3].title).toContain('3/4 > 5/8');
  });

  it('generates valid sprint problems across all tabs', () => {
    const rng = makeSeededRng(2026);
    for (let i = 0; i < 20; i += 1) {
      const eq = generateG4Unit2SprintProblem('equivalent', rng);
      expect(eq.kind).toBe('equivalent-missing');
      if (eq.kind === 'equivalent-missing') {
        expect(eq.answer * eq.baseDen).toBe(eq.baseNum * eq.targetDen);
      }

      const bm = generateG4Unit2SprintProblem('benchmarks', rng);
      expect(bm.kind).toBe('benchmark-sort');
      if (bm.kind === 'benchmark-sort') {
        expect(bm.answer).toBe(compareToHalf(bm.num, bm.den));
      }

      const cmp = generateG4Unit2SprintProblem('compare', rng);
      expect(cmp.kind).toBe('compare-pair');
      if (cmp.kind === 'compare-pair') {
        expect(cmp.answer).toBe(compareTwoFractions(cmp.a, cmp.b).symbol);
      }
    }

    // Consecutive diversity regression with prevKey / prevId exclusion
    for (const tab of ['equivalent', 'benchmarks', 'compare'] as const) {
      let prev = generateG4Unit2SprintProblem(tab, rng);
      for (let i = 0; i < 20; i += 1) {
        const next = generateG4Unit2SprintProblem(tab, rng, getG4Unit2SprintKey(prev));
        expect(getG4Unit2SprintKey(next)).not.toBe(getG4Unit2SprintKey(prev));
        const nextById = generateG4Unit2SprintProblem(tab, rng, next.id);
        expect(getG4Unit2SprintKey(nextById)).not.toBe(getG4Unit2SprintKey(next));
        prev = nextById;
      }
    }
  });

  it('builds a 6-problem deduplicated worksheet with expected visual variants', () => {
    const s1 = buildG4FractionEquivalenceWorksheet();
    const s2 = buildG4FractionEquivalenceWorksheet();

    expect(s1.title.length).toBeGreaterThan(0);
    expect(s1.subtitle).toContain('Unit 2');
    expect(s1.columns).toBe(2);
    expect(s1.problems).toHaveLength(6);

    const prompts = s1.problems.map((p) => p.prompt);
    expect(new Set(prompts).size).toBe(6);

    const variants = s1.problems.map((p) => {
      expect(p.visual.kind).toBe('g4-fraction-equivalence');
      return p.visual.kind === 'g4-fraction-equivalence' ? p.visual.variant : '';
    });
    expect(variants).toEqual([
      'equivalent',
      'equivalent',
      'benchmark',
      'benchmark',
      'compare',
      'compare',
    ]);

    const sig1 = s1.problems.map((p) => p.prompt).join('|');
    const sig2 = s2.problems.map((p) => p.prompt).join('|');
    const sig3 = buildG4FractionEquivalenceWorksheet().problems.map((p) => p.prompt).join('|');
    expect(sig1 !== sig2 || sig1 !== sig3).toBe(true);
  });
});
