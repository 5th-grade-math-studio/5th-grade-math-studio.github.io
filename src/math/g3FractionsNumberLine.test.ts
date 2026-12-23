import { describe, expect, it } from 'vitest';
import {
  buildCompareDemoSteps,
  buildEquivalenceDemoSteps,
  buildNumberLineDemoSteps,
  buildNumberLineModel,
  checkEquivalenceAttempt,
  checkG3CompareAttempt,
  checkNumberLineFractionAttempt,
  COMPARE_PRESETS,
  compareG3Fractions,
  EQUIV_PRESETS,
  G3_DENOMINATORS,
  generateG3Unit5SprintProblem,
  NUMBER_LINE_PRESETS,
  requiredMaxWhole,
  validateG3NumberLineFraction,
} from './g3FractionsNumberLine.ts';
import { fractionsEqual } from './fractions.ts';

describe('g3FractionsNumberLine math engine', () => {
  it('validates Grade 3 denominators [2, 3, 4, 6, 8] and optional whole-number denominator 1', () => {
    for (const den of G3_DENOMINATORS) {
      expect(validateG3NumberLineFraction(1, den, 1).valid).toBe(true);
      expect(validateG3NumberLineFraction(den * 2, den, 2).valid).toBe(true);
    }

    expect(validateG3NumberLineFraction(3, 1, 3, false).valid).toBe(false);
    expect(validateG3NumberLineFraction(3, 1, 3, true).valid).toBe(true);

    // Out-of-range Grade 3 denominators
    expect(validateG3NumberLineFraction(1, 5, 1).valid).toBe(false);
    expect(validateG3NumberLineFraction(1, 7, 1).valid).toBe(false);
    expect(validateG3NumberLineFraction(1, 0, 1).valid).toBe(false);

    // Numerator out of bounds for maxWhole
    expect(validateG3NumberLineFraction(5, 4, 1).valid).toBe(false);
    expect(validateG3NumberLineFraction(5, 4, 2).valid).toBe(true);
    expect(validateG3NumberLineFraction(-1, 4, 1).valid).toBe(false);
  });

  it('computes requiredMaxWhole and exact number line unit-fraction jumps', () => {
    expect(requiredMaxWhole(3, 4)).toBe(1);
    expect(requiredMaxWhole(4, 4)).toBe(1);
    expect(requiredMaxWhole(5, 4)).toBe(2);
    expect(requiredMaxWhole(6, 3)).toBe(2);
    expect(requiredMaxWhole(7, 3)).toBe(3);

    const m1 = buildNumberLineModel(3, 4, 1);
    expect(m1.totalIntervals).toBe(4);
    expect(m1.unitFractionLabel).toBe('1/4');
    expect(m1.wholeValue).toBeNull();
    expect(m1.jumps.map((j) => j.label)).toEqual(['1/4', '2/4', '3/4']);

    const mWhole = buildNumberLineModel(6, 3, 3);
    expect(mWhole.totalIntervals).toBe(9);
    expect(mWhole.wholeValue).toBe(2);
    expect(mWhole.jumps).toHaveLength(6);
  });

  it('verifies exact equivalence and whole-numbers-as-fractions without float arithmetic', () => {
    for (const preset of EQUIV_PRESETS) {
      expect(
        fractionsEqual(
          { num: preset.numA, den: preset.denA },
          { num: preset.numB, den: preset.denB }
        )
      ).toBe(true);
    }

    expect(checkEquivalenceAttempt(1, 2, '2', '4').ok).toBe(true);
    expect(checkEquivalenceAttempt(1, 2, '3', '6').ok).toBe(true);
    expect(checkEquivalenceAttempt(1, 2, '4', '8').ok).toBe(true);
    expect(checkEquivalenceAttempt(2, 3, '4', '6').ok).toBe(true);
    expect(checkEquivalenceAttempt(3, 4, '6', '8').ok).toBe(true);
    expect(checkEquivalenceAttempt(1, 1, '4', '4').ok).toBe(true);
    expect(checkEquivalenceAttempt(2, 1, '4', '2').ok).toBe(true);
    expect(checkEquivalenceAttempt(3, 1, '6', '2').ok).toBe(true);
    expect(checkEquivalenceAttempt(6, 2, '3', '1').ok).toBe(true);

    // Same fraction rejected when allowSameFraction is false
    const sameFb = checkEquivalenceAttempt(1, 2, '1', '2');
    expect(sameFb.ok).toBe(false);
    expect(sameFb.kind).toBe('same-fraction');
  });

  it('compares same-denominator and same-numerator fractions accurately', () => {
    const s1 = compareG3Fractions({ num: 3, den: 4 }, { num: 1, den: 4 });
    expect(s1.symbol).toBe('>');
    expect(s1.strategy).toBe('same-den');

    const s2 = compareG3Fractions({ num: 1, den: 3 }, { num: 1, den: 6 });
    expect(s2.symbol).toBe('>');
    expect(s2.strategy).toBe('same-num');

    const s3 = compareG3Fractions({ num: 3, den: 8 }, { num: 3, den: 4 });
    expect(s3.symbol).toBe('<');
    expect(s3.strategy).toBe('same-num');

    const s4 = compareG3Fractions({ num: 2, den: 4 }, { num: 1, den: 2 });
    expect(s4.symbol).toBe('=');

    for (const preset of COMPARE_PRESETS) {
      const summary = compareG3Fractions(preset.a, preset.b);
      expect(summary.strategy).toBe(preset.reason);
    }
  });

  it('catches Grade 3 misconceptions cleanly in diagnostics', () => {
    // Counting tick marks instead of spaces (denominator off by 1)
    const tickDenTrap = checkNumberLineFractionAttempt(3, 4, '3', '5');
    expect(tickDenTrap.ok).toBe(false);
    expect(tickDenTrap.kind).toBe('tick-count-trap');

    // Counting 0 tick as 1 (numerator off by 1)
    const tickNumTrap = checkNumberLineFractionAttempt(3, 4, '4', '4');
    expect(tickNumTrap.ok).toBe(false);
    expect(tickNumTrap.kind).toBe('tick-count-trap');

    // Swapped numerator & denominator
    const swapTrap = checkNumberLineFractionAttempt(3, 4, '4', '3');
    expect(swapTrap.ok).toBe(false);
    expect(swapTrap.kind).toBe('swapped-num-den');

    // Equivalent on number line
    const eqAllowed = checkNumberLineFractionAttempt(2, 4, '1', '2');
    expect(eqAllowed.ok).toBe(true);
    const eqStrict = checkNumberLineFractionAttempt(2, 4, '1', '2', {
      requireExactDenominator: true,
    });
    expect(eqStrict.ok).toBe(false);
    expect(eqStrict.kind).toBe('equivalent');

    // Bigger denominator = bigger fraction trap
    const denTrap = checkG3CompareAttempt({ num: 1, den: 8 }, { num: 1, den: 4 }, '>');
    expect(denTrap.ok).toBe(false);
    expect(denTrap.kind).toBe('larger-den-trap');
    expect(denTrap.actualSymbol).toBe('<');

    // Wrong comparison does not spoil <, =, or >
    const wrongSameDen = checkG3CompareAttempt({ num: 3, den: 4 }, { num: 1, den: 4 }, '<');
    expect(wrongSameDen.ok).toBe(false);
    expect(wrongSameDen.kind).toBe('wrong');
    expect(wrongSameDen.message).not.toMatch(/[<=>]/);
    expect(wrongSameDen.message).toMatch(/numerator/i);

    const wrongOther = checkG3CompareAttempt({ num: 2, den: 4 }, { num: 1, den: 2 }, '<');
    expect(wrongOther.ok).toBe(false);
    expect(wrongOther.kind).toBe('wrong');
    expect(wrongOther.message).not.toMatch(/[<=>]/);
    expect(wrongOther.message).toMatch(/number line/i);

    // Whole-number fraction error (must not spoil exact numerator/fraction answer)
    const wholeErr = checkEquivalenceAttempt(2, 1, '2', '4', { targetDen: 4 });
    expect(wholeErr.ok).toBe(false);
    expect(wholeErr.kind).toBe('wrong-whole');
    expect(wholeErr.message).not.toContain('8');

    const wholeOverOneErr = checkEquivalenceAttempt(6, 2, '4', '1');
    expect(wholeOverOneErr.ok).toBe(false);
    expect(wholeOverOneErr.kind).toBe('wrong-whole');
    expect(wholeOverOneErr.message).not.toContain('3/1');
    expect(wholeOverOneErr.message).not.toContain('equals 3');
  });

  it('builds structured demo steps for all 3 tabs', () => {
    for (const p of NUMBER_LINE_PRESETS) {
      const steps = buildNumberLineDemoSteps(p.num, p.den, p.maxWhole);
      expect(steps).toHaveLength(3);
      expect(steps[2].showPoint).toBe(true);
    }

    const eqSteps = buildEquivalenceDemoSteps(2, 3, 4, 6);
    expect(eqSteps).toHaveLength(3);
    expect(eqSteps[2].showResult).toBe(true);

    const cmpSteps = buildCompareDemoSteps({ num: 3, den: 4 }, { num: 3, den: 8 });
    expect(cmpSteps).toHaveLength(3);
    expect(cmpSteps[2].title).toContain('>');
  });

  it('generates valid Sprint problems across all filters', () => {
    const nl = generateG3Unit5SprintProblem('number-line', () => 0.2);
    expect(nl.kind).toBe('number-line');

    const eq = generateG3Unit5SprintProblem('equivalence', () => 0.7);
    expect(eq.kind).toBe('equivalence');

    const cmp = generateG3Unit5SprintProblem('compare', () => 0.5);
    expect(cmp.kind).toBe('compare');

    for (let i = 0; i < 15; i += 1) {
      const p = generateG3Unit5SprintProblem(undefined, () => (i * 0.067) % 1);
      expect(p.prompt.length).toBeGreaterThan(0);
      expect(p.answerLabel.length).toBeGreaterThan(0);
    }

    for (const tab of ['number-line', 'equivalence', 'compare'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i += 1) {
        const p = generateG3Unit5SprintProblem(tab, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });

  it('uses singular "1 jump" and plural "N jumps" accurately', () => {
    const oneStep = buildNumberLineDemoSteps(1, 4, 1);
    expect(oneStep[1].title).toBe('Make 1 Unit Jump of 1/4');
    expect(oneStep[2].narration).toContain('1 jump of 1/4');
    expect(oneStep[2].narration).not.toContain('1 jumps');

    const fbOne = checkNumberLineFractionAttempt(1, 4, '1', '4');
    expect(fbOne.ok).toBe(true);
    expect(fbOne.message).toContain('1 jump of 1/4');
    expect(fbOne.message).not.toContain('1 jumps');

    const fbThree = checkNumberLineFractionAttempt(3, 4, '3', '4');
    expect(fbThree.ok).toBe(true);
    expect(fbThree.message).toContain('3 jumps of 1/4');
  });

  it('pluralizes 1 piece vs N pieces in compareG3Fractions explanations', () => {
    const sameDen = compareG3Fractions({ num: 3, den: 4 }, { num: 1, den: 4 });
    expect(sameDen.explanation).toContain('3 pieces > 1 piece');
    expect(sameDen.explanation).not.toContain('1 pieces');

    const sameNum = compareG3Fractions({ num: 1, den: 3 }, { num: 1, den: 6 });
    expect(sameNum.explanation).toContain('(1 piece)');
    expect(sameNum.explanation).not.toContain('1 pieces');

    const sameEqOne = compareG3Fractions({ num: 1, den: 4 }, { num: 1, den: 4 });
    expect(sameEqOne.explanation).toContain('1 piece');
    expect(sameEqOne.explanation).not.toContain('1 pieces');
  });
});
