import { describe, expect, it } from 'vitest';
import {
  FACT_FAMILY_PRESETS,
  SHARE_GROUP_PRESETS,
  UNKNOWN_FACTOR_PRESETS,
  buildDivisionInterpretation,
  buildFactFamily,
  buildFactFamilyDemoSteps,
  buildShareGroupDemoSteps,
  buildUnknownFactorDemoSteps,
  buildUnknownFactorProblem,
  clampFactor,
  generateG3Unit4SprintProblem,
  getMultiplicationDivisionFeedback,
  validateDivisionPair,
  validateFactors,
} from './g3MultiplicationDivision.ts';

describe('g3MultiplicationDivision math engine', () => {
  it('validates factor bounds 2..10 and rejects invalid inputs', () => {
    expect(clampFactor(1)).toBe(2);
    expect(clampFactor(15)).toBe(10);
    expect(clampFactor(Number.NaN)).toBe(2);

    expect(validateFactors('4', '7')).toEqual({
      ok: true,
      value: { factorA: 4, factorB: 7, product: 28 },
    });
    expect(validateFactors(1, 5).ok).toBe(false);
    expect(validateFactors(4, 11).ok).toBe(false);
    expect(validateFactors('abc', '5').ok).toBe(false);
    expect(validateFactors('3.5', '4').ok).toBe(false);
  });

  it('validates division pairs cleanly', () => {
    expect(validateDivisionPair(24, 6)).toEqual({
      ok: true,
      value: { product: 24, divisor: 6, quotient: 4 },
    });
    expect(validateDivisionPair(25, 6).ok).toBe(false);
    expect(validateDivisionPair(24, 1).ok).toBe(false);
    expect(validateDivisionPair(80, 2).ok).toBe(false); // quotient 40 > 10
    expect(validateDivisionPair('oops', '4').ok).toBe(false);
  });

  it('builds 4-equation fact families and handles square facts cleanly with 2 unique equations', () => {
    const ff = buildFactFamily(4, 7);
    expect(ff.product).toBe(28);
    expect(ff.isSquare).toBe(false);
    expect(ff.uniqueCount).toBe(4);
    expect(ff.squareNote).toBeNull();
    expect(ff.equations.map((e) => e.text)).toEqual([
      '4 × 7 = 28',
      '7 × 4 = 28',
      '28 ÷ 4 = 7',
      '28 ÷ 7 = 4',
    ]);
    expect(ff.uniqueEquations).toHaveLength(4);

    const sq = buildFactFamily(6, 6);
    expect(sq.product).toBe(36);
    expect(sq.isSquare).toBe(true);
    expect(sq.uniqueCount).toBe(2);
    expect(sq.squareNote).toContain('2 unique equations');
    expect(sq.equations).toHaveLength(4);
    expect(sq.uniqueEquations.map((e) => e.text)).toEqual([
      '6 × 6 = 36',
      '36 ÷ 6 = 6',
    ]);
  });

  it('contrasts Equal Sharing vs Equal Grouping interpretations cleanly', () => {
    const share = buildDivisionInterpretation(24, 6, 'share', 'apples');
    expect(share.quotient).toBe(4);
    expect(share.containerCount).toBe(6);
    expect(share.itemsPerContainer).toBe(4);
    expect(share.unknownRole).toBe('per-container');
    expect(share.equation).toBe('24 ÷ 6 = 4');
    expect(share.multiplicationLink).toBe('6 × ? = 24');
    expect(share.summary).toContain('6 bags');
    expect(share.summary).toContain('4 apples in each bag');

    const group = buildDivisionInterpretation(24, 6, 'group', 'apples');
    expect(group.quotient).toBe(4);
    expect(group.containerCount).toBe(4);
    expect(group.itemsPerContainer).toBe(6);
    expect(group.unknownRole).toBe('container-count');
    expect(group.equation).toBe('24 ÷ 6 = 4');
    expect(group.multiplicationLink).toBe('? × 6 = 24');
    expect(group.summary).toContain('bags of 6 each');
    expect(group.summary).toContain('4 bags');

    const asymmetricShare = buildDivisionInterpretation(35, 5, 'share', 'stickers');
    expect(asymmetricShare.containerCount).toBe(5);
    expect(asymmetricShare.itemsPerContainer).toBe(7);

    const asymmetricGroup = buildDivisionInterpretation(35, 5, 'group', 'stickers');
    expect(asymmetricGroup.containerCount).toBe(7);
    expect(asymmetricGroup.itemsPerContainer).toBe(5);
  });

  it('builds unknown-factor problems linking multiplication and division for all 3 missing roles', () => {
    const missA = buildUnknownFactorProblem(7, 6, 'factorA');
    expect(missA.answer).toBe(7);
    expect(missA.multiplicationEquation).toBe('? × 6 = 42');
    expect(missA.divisionEquation).toBe('42 ÷ 6 = ?');
    expect(missA.skipCounts).toEqual([6, 12, 18, 24, 30, 36, 42]);

    const missB = buildUnknownFactorProblem(8, 7, 'factorB');
    expect(missB.answer).toBe(7);
    expect(missB.multiplicationEquation).toBe('8 × ? = 56');
    expect(missB.divisionEquation).toBe('56 ÷ 8 = ?');
    expect(missB.skipCounts).toEqual([8, 16, 24, 32, 40, 48, 56]);

    const missP = buildUnknownFactorProblem(4, 9, 'product');
    expect(missP.answer).toBe(36);
    expect(missP.multiplicationEquation).toBe('4 × 9 = ?');
    expect(missP.divisionEquation).toBe('? ÷ 4 = 9');
  });

  it('generates 4-step demo sequences and valid presets for all 3 tabs', () => {
    expect(FACT_FAMILY_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(SHARE_GROUP_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(UNKNOWN_FACTOR_PRESETS.length).toBeGreaterThanOrEqual(4);

    const ffSteps = buildFactFamilyDemoSteps(3, 8);
    expect(ffSteps).toHaveLength(4);
    expect(ffSteps[3].showDivision).toBe(true);

    const shareSteps = buildShareGroupDemoSteps(24, 6, 'share', 'apples');
    expect(shareSteps).toHaveLength(4);
    expect(shareSteps[2].revealedItems).toBe(24);
    expect(shareSteps[3].showArray).toBe(true);

    const groupSteps = buildShareGroupDemoSteps(24, 6, 'group', 'marbles');
    expect(groupSteps).toHaveLength(4);
    expect(groupSteps[1].revealedContainers).toBe(1);
    expect(groupSteps[2].revealedContainers).toBe(4);

    const ufSteps = buildUnknownFactorDemoSteps(7, 6, 'factorA');
    expect(ufSteps).toHaveLength(4);
    expect(ufSteps[3].revealed).toBe(true);
  });

  it('detects common multiplication/division misconceptions', () => {
    // Expected: 42 ÷ 6 = 7
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '7',
        expected: 7,
        product: 42,
        knownValue: 6,
        mode: 'unknown-factor',
      })
    ).toMatchObject({ ok: true, kind: 'correct' });

    // Multiplied p × b = 252
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '252',
        expected: 7,
        product: 42,
        knownValue: 6,
        mode: 'unknown-factor',
      }).kind
    ).toBe('multiplied-instead');

    // Subtracted p - b = 36
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '36',
        expected: 7,
        product: 42,
        knownValue: 6,
        mode: 'unknown-factor',
      }).kind
    ).toBe('subtracted-instead');

    // Added p + b = 48
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '48',
        expected: 7,
        product: 42,
        knownValue: 6,
        mode: 'unknown-factor',
      }).kind
    ).toBe('added-instead');

    // Group count vs group size confusion: 35 ÷ 5 = 7, student enters 5
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '5',
        expected: 7,
        product: 35,
        knownValue: 5,
        mode: 'share',
      }).kind
    ).toBe('group-confusion');

    // Off by one
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '8',
        expected: 7,
        product: 42,
        knownValue: 6,
        mode: 'unknown-factor',
      }).kind
    ).toBe('off-by-one');

    // Invalid
    expect(
      getMultiplicationDivisionFeedback({
        userInput: '',
        expected: 7,
        product: 42,
        knownValue: 6,
        mode: 'fact-family',
      }).kind
    ).toBe('invalid');
  });

  it('generates bounded sprint problems across all topic filters', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const seenTopics = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const p = generateG3Unit4SprintProblem('all', rng);
      expect(p.factorA).toBeGreaterThanOrEqual(2);
      expect(p.factorA).toBeLessThanOrEqual(10);
      expect(p.factorB).toBeGreaterThanOrEqual(2);
      expect(p.factorB).toBeLessThanOrEqual(10);
      expect(p.product).toBe(p.factorA * p.factorB);
      expect(p.expected).toBeGreaterThan(0);
      seenTopics.add(p.topic);
    }
    expect(seenTopics.size).toBe(3);

    const ffOnly = generateG3Unit4SprintProblem('fact-family', rng);
    expect(ffOnly.topic).toBe('fact-family');

    const sgOnly = generateG3Unit4SprintProblem('share-group', rng);
    expect(sgOnly.topic).toBe('share-group');

    const ufOnly = generateG3Unit4SprintProblem('unknown-factor', rng);
    expect(ufOnly.topic).toBe('unknown-factor');

    for (const filter of ['all', 'fact-family', 'share-group', 'unknown-factor'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i++) {
        const p = generateG3Unit4SprintProblem(filter, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });

  it('aligns unknown-factor product demo skip-count narration with factorA and skipCounts', () => {
    const prob = buildUnknownFactorProblem(7, 8, 'product');
    expect(prob.knownFactor).toBe(7);
    expect(prob.skipCounts).toEqual([7, 14, 21, 28, 35, 42, 49, 56]);

    const steps = buildUnknownFactorDemoSteps(7, 8, 'product');
    expect(steps[2].narration).toContain('Skip-count by 7 (8 times)');
    expect(steps[2].narration).toContain('7, 14, 21, 28, 35, 42, 49, 56');
  });
});
