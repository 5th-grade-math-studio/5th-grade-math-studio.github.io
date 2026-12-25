import { describe, expect, it } from 'vitest';
import {
  buildFactorsDemoSteps,
  buildMultiplesDemoSteps,
  classifyPrimeComposite,
  FACTOR_PRESETS,
  generateG4Unit1SprintProblem,
  getCommonMultiples,
  getFactorCheckFeedback,
  getFactorPairs,
  getFactors,
  getG4Unit1SprintKey,
  getLcm,
  getMultipleCheckFeedback,
  getMultiplesUpTo,
  getPrimeClassificationFeedback,
  isPrime,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
  validateCustomFactorTarget,
  validateCustomMultiplePair,
} from './g4FactorsMultiples.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('g4FactorsMultiples math engine', () => {
  it('computes exact sorted factor pairs for 12, 13, 16, 24, and 36', () => {
    expect(getFactorPairs(12)).toEqual([
      [1, 12],
      [2, 6],
      [3, 4],
    ]);
    expect(getFactorPairs(13)).toEqual([[1, 13]]);
    expect(getFactorPairs(16)).toEqual([
      [1, 16],
      [2, 8],
      [4, 4],
    ]);
    expect(getFactorPairs(24)).toEqual([
      [1, 24],
      [2, 12],
      [3, 8],
      [4, 6],
    ]);
    expect(getFactorPairs(36)).toEqual([
      [1, 36],
      [2, 18],
      [3, 12],
      [4, 9],
      [6, 6],
    ]);
    expect(getFactorPairs(0)).toEqual([]);
    expect(getFactorPairs(-6)).toEqual([]);
  });

  it('returns unique sorted factors including perfect squares', () => {
    expect(getFactors(16)).toEqual([1, 2, 4, 8, 16]);
    expect(getFactors(36)).toEqual([1, 2, 3, 4, 6, 9, 12, 18, 36]);
    expect(getFactors(13)).toEqual([1, 13]);
    expect(getFactors(1)).toEqual([1]);
  });

  it('classifies prime, composite, and neither accurately', () => {
    const cases: Array<[number, boolean, 'prime' | 'composite' | 'neither']> = [
      [1, false, 'neither'],
      [2, true, 'prime'],
      [3, true, 'prime'],
      [9, false, 'composite'],
      [13, true, 'prime'],
      [15, false, 'composite'],
      [21, false, 'composite'],
      [25, false, 'composite'],
      [27, false, 'composite'],
      [29, true, 'prime'],
      [35, false, 'composite'],
    ];

    for (const [n, prime, cls] of cases) {
      expect(isPrime(n)).toBe(prime);
      expect(classifyPrimeComposite(n)).toBe(cls);
    }

    expect(isPrime(0)).toBe(false);
    expect(isPrime(-5)).toBe(false);
    expect(isPrime(2.5)).toBe(false);
  });

  it('computes multiples and common multiples up to 100', () => {
    expect(getMultiplesUpTo(12, 100)).toEqual([12, 24, 36, 48, 60, 72, 84, 96]);
    expect(getMultiplesUpTo(25, 100)).toEqual([25, 50, 75, 100]);
    expect(getCommonMultiples(4, 6, 100)).toEqual([12, 24, 36, 48, 60, 72, 84, 96]);
    expect(getCommonMultiples(3, 5, 100)).toEqual([15, 30, 45, 60, 75, 90]);
    expect(getLcm(6, 8)).toBe(24);
  });

  it('exposes the expected Grade 4 presets', () => {
    expect(FACTOR_PRESETS).toEqual([12, 18, 24, 16, 20, 36]);
    expect(PRIME_PRESETS).toEqual([2, 9, 13, 15, 17, 21, 25, 27]);
    expect(MULTIPLE_PAIR_PRESETS).toEqual([
      [3, 4],
      [4, 6],
      [2, 5],
      [3, 5],
      [6, 8],
    ]);
  });

  it('returns misconception-aware diagnostic feedback', () => {
    // Factor vs multiple trap
    const factorOk = getFactorCheckFeedback(12, 3);
    expect(factorOk.ok).toBe(true);
    expect(factorOk.kind).toBe('factor');

    const multNotFactor = getFactorCheckFeedback(12, 24);
    expect(multNotFactor.ok).toBe(false);
    expect(multNotFactor.kind).toBe('is-multiple-not-factor');
    expect(multNotFactor.message.toLowerCase()).toContain('multiple');

    const notFactor = getFactorCheckFeedback(12, 5);
    expect(notFactor.ok).toBe(false);
    expect(notFactor.kind).toBe('not-factor');

    const factorInvalid = getFactorCheckFeedback(12, 0);
    expect(factorInvalid.kind).toBe('invalid');

    // Odd-composite trap (non-spoiling)
    for (const oddComp of [9, 15, 21]) {
      const fb = getPrimeClassificationFeedback(oddComp, 'prime');
      expect(fb.ok).toBe(false);
      expect(fb.kind).toBe('odd-composite-trap');
      expect(fb.message).toContain('Not every odd number');
      expect(fb.message).not.toContain('is composite');
      expect(fb.message).not.toContain(`= ${oddComp}`);
    }

    // Even-2 trap (non-spoiling)
    const twoFb = getPrimeClassificationFeedback(2, 'composite');
    expect(twoFb.ok).toBe(false);
    expect(twoFb.kind).toBe('even-two-trap');
    expect(twoFb.message).toContain('factor of 2');
    expect(twoFb.message).not.toContain('only even prime');

    // Wrong guess on prime and composite must not spoil answer
    const primeWrong = getPrimeClassificationFeedback(13, 'composite');
    expect(primeWrong.ok).toBe(false);
    expect(primeWrong.message).not.toContain('is actually prime');

    const compWrong = getPrimeClassificationFeedback(12, 'prime');
    expect(compWrong.ok).toBe(false);
    expect(compWrong.message).not.toContain('is actually composite');
    expect(compWrong.message).not.toContain('= 12');

    // Factor-not-multiple trap
    const factorNotMult = getMultipleCheckFeedback(12, 3);
    expect(factorNotMult.ok).toBe(false);
    expect(factorNotMult.kind).toBe('is-factor-not-multiple');
    expect(factorNotMult.message.toLowerCase()).toContain('factor');

    const multOk = getMultipleCheckFeedback(6, 24);
    expect(multOk.ok).toBe(true);
    expect(multOk.kind).toBe('correct');
  });

  it('builds coherent demo steps for factors and multiples', () => {
    const fSteps = buildFactorsDemoSteps(12);
    expect(fSteps.length).toBe(5); // intro + 3 pairs + summary
    expect(fSteps[fSteps.length - 1].highlightPrime).toBe(true);

    const pSteps = buildFactorsDemoSteps(13);
    expect(pSteps.length).toBe(3); // intro + 1x13 + prime summary
    expect(pSteps[pSteps.length - 1].title).toContain('Prime');

    const mSteps = buildMultiplesDemoSteps(4, 6);
    expect(mSteps.length).toBe(4);
    expect(mSteps[3].focusCommon).toBe(true);
    expect(mSteps[3].narration).toContain('12');

    // Regression: LCM past 100 reports empty common multiples <= 100 and exact LCM > 100
    expect(getCommonMultiples(11, 12, 100)).toEqual([]);
    expect(getLcm(11, 12)).toBe(132);
    const pastHundredSteps = buildMultiplesDemoSteps(11, 12);
    expect(pastHundredSteps[3].narration).toContain('132');
    expect(pastHundredSteps[3].narration).toContain('past 100');
  });

  it('generates valid sprint problems across all 3 tabs', () => {
    const rng = makeSeededRng(42);
    const seenKinds = new Set<string>();

    for (let i = 0; i < 20; i++) {
      const fp = generateG4Unit1SprintProblem('factors', rng);
      expect(fp.kind).toBe('factor-pair');
      if (fp.kind === 'factor-pair') {
        expect(fp.knownFactor * fp.answer).toBe(fp.target);
        expect(fp.validFactors).toContain(fp.answer);
        seenKinds.add(fp.kind);
      }

      const pc = generateG4Unit1SprintProblem('prime', rng);
      expect(pc.kind).toBe('prime-check');
      if (pc.kind === 'prime-check') {
        expect(pc.answer).toBe(isPrime(pc.target) ? 'prime' : 'composite');
        seenKinds.add(pc.kind);
      }

      const mp = generateG4Unit1SprintProblem('multiples', rng);
      expect(['multiple-check', 'common-multiple']).toContain(mp.kind);
      if (mp.kind === 'multiple-check') {
        expect(mp.answer).toBe(mp.base * mp.multipleIndex);
      } else if (mp.kind === 'common-multiple') {
        expect(mp.answer % mp.a).toBe(0);
        expect(mp.answer % mp.b).toBe(0);
        expect(mp.answer).toBe(getLcm(mp.a, mp.b));
      }
      seenKinds.add(mp.kind);
    }

    expect(seenKinds.has('factor-pair')).toBe(true);
    expect(seenKinds.has('prime-check')).toBe(true);
    expect(seenKinds.has('multiple-check')).toBe(true);
    expect(seenKinds.has('common-multiple')).toBe(true);

    // Consecutive diversity regression with prevKey / prevId exclusion
    for (const tab of ['factors', 'prime', 'multiples'] as const) {
      let prev = generateG4Unit1SprintProblem(tab, rng);
      for (let i = 0; i < 20; i++) {
        const next = generateG4Unit1SprintProblem(tab, rng, getG4Unit1SprintKey(prev));
        expect(getG4Unit1SprintKey(next)).not.toBe(getG4Unit1SprintKey(prev));
        const nextById = generateG4Unit1SprintProblem(tab, rng, next.id);
        expect(getG4Unit1SprintKey(nextById)).not.toBe(getG4Unit1SprintKey(next));
        prev = nextById;
      }
    }
  });

  it('validateCustomFactorTarget validates trimmed integer bounds and rejects decimals/non-digits', () => {
    expect(validateCustomFactorTarget('2')).toEqual({ valid: true, value: 2 });
    expect(validateCustomFactorTarget('36')).toEqual({ valid: true, value: 36 });
    expect(validateCustomFactorTarget(' 18 ')).toEqual({ valid: true, value: 18 });
    expect(validateCustomFactorTarget('40', 2, 40)).toEqual({ valid: true, value: 40 });

    const invalidCases: Array<{ raw: string; min?: number; max?: number; expectedMatch: RegExp }> = [
      { raw: '', expectedMatch: /whole number from 2 to 36/i },
      { raw: '   ', expectedMatch: /whole number from 2 to 36/i },
      { raw: '12.5', expectedMatch: /no decimals, signs, or letters/i },
      { raw: '4abc', expectedMatch: /no decimals, signs, or letters/i },
      { raw: '+12', expectedMatch: /no decimals, signs, or letters/i },
      { raw: '-6', expectedMatch: /no decimals, signs, or letters/i },
      { raw: 'twelve', expectedMatch: /no decimals, signs, or letters/i },
      { raw: '0', expectedMatch: /between 2 and 36/i },
      { raw: '1', expectedMatch: /between 2 and 36/i },
      { raw: '37', expectedMatch: /between 2 and 36/i },
      { raw: '41', min: 2, max: 40, expectedMatch: /between 2 and 40/i },
    ];

    for (const c of invalidCases) {
      const res = validateCustomFactorTarget(c.raw, c.min, c.max);
      expect(res.valid, `Expected "${c.raw}" to be invalid`).toBe(false);
      if (!res.valid) {
        expect(res.error).toMatch(c.expectedMatch);
      }
    }
  });

  it('validateCustomMultiplePair validates distinct integer pairs and rejects invalid/equal inputs', () => {
    expect(validateCustomMultiplePair('2', '12')).toEqual({ valid: true, a: 2, b: 12 });
    expect(validateCustomMultiplePair(' 4 ', ' 6 ')).toEqual({ valid: true, a: 4, b: 6 });

    const invalidCases: Array<{ a: string; b: string; expectedMatch: RegExp }> = [
      { a: '', b: '6', expectedMatch: /two whole numbers from 2 to 12/i },
      { a: '4', b: '   ', expectedMatch: /two whole numbers from 2 to 12/i },
      { a: '4.5', b: '6', expectedMatch: /First number.*no decimals, signs, or letters/i },
      { a: '4', b: '6.2', expectedMatch: /Second number.*no decimals, signs, or letters/i },
      { a: '4abc', b: '6', expectedMatch: /First number.*no decimals, signs, or letters/i },
      { a: '4', b: '6xyz', expectedMatch: /Second number.*no decimals, signs, or letters/i },
      { a: '+4', b: '6', expectedMatch: /First number.*no decimals, signs, or letters/i },
      { a: '4', b: '-6', expectedMatch: /Second number.*no decimals, signs, or letters/i },
      { a: '1', b: '6', expectedMatch: /First number must be between 2 and 12/i },
      { a: '4', b: '13', expectedMatch: /Second number must be between 2 and 12/i },
      { a: '4', b: '4', expectedMatch: /two different numbers/i },
      { a: ' 6 ', b: '6', expectedMatch: /two different numbers/i },
    ];

    for (const c of invalidCases) {
      const res = validateCustomMultiplePair(c.a, c.b);
      expect(res.valid, `Expected (${c.a}, ${c.b}) to be invalid`).toBe(false);
      if (!res.valid) {
        expect(res.error).toMatch(c.expectedMatch);
      }
    }
  });
});
