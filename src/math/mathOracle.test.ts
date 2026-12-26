import { describe, expect, it } from 'vitest';
import { buildG3MeasurementTimeWorksheet } from '../units/g3-measurement-time/worksheet.ts';
import { withSeededMathRandom } from './diagramAudit/auditor.ts';
import {
  bigintGcd,
  bigintLcm,
  classifyAngleOracle,
  countDots,
  evaluateArithmeticExpr,
  G3_QUAD_HIERARCHY_ORACLE,
  G4_SYMMETRY_ORACLE,
  getFactorPairsOracle,
  getFactorsOracle,
  isPrimeOracle,
  K2_FLAT_SHAPES_ORACLE,
  K_SOLID_SHAPES_ORACLE,
  lcmOracle,
  parseMathAnswer,
  ratAdd,
  ratCmp,
  ratDiv,
  ratEq,
  ratFromDecimalStr,
  ratFromInt,
  ratFromMixedOrFrac,
  ratMul,
  ratRoundAtExponent,
  ratRoundAtPlace,
  ratSub,
  ratToCanonicalString,
  ratToDecimalString,
  ratToMixedString,
  verifyCompoundNumberAnswer,
  verifyStepsSummaryEquations,
  verifyTextPromptWithOracle,
} from './mathOracle.ts';

describe('mathOracle exact BigInt rational core', () => {
  it('computes gcd, lcm, and normalized rationals accurately', () => {
    expect(bigintGcd(24n, 36n)).toBe(12n);
    expect(bigintLcm(6n, 8n)).toBe(24n);
    expect(ratToCanonicalString(ratFromInt(42))).toBe('42');
    expect(ratToMixedString({ num: 7n, den: 4n })).toBe('1 3/4');
    expect(ratToDecimalString({ num: 3n, den: 8n })).toBe('0.375');
    expect(ratToDecimalString({ num: 1n, den: 3n })).toBeNull();
  });

  it('parses decimals (.5, 0.50, 1,200) and mixed numbers/fractions without floating-point error', () => {
    const a = ratFromDecimalStr('0.1')!;
    const b = ratFromDecimalStr('0.2')!;
    const c = ratFromDecimalStr('.3')!;
    expect(ratEq(ratAdd(a, b), c)).toBe(true);

    const halfA = ratFromDecimalStr('0.50')!;
    const halfB = ratFromDecimalStr('.5')!;
    const halfFrac = ratFromMixedOrFrac('2/4')!;
    expect(ratEq(halfA, halfB)).toBe(true);
    expect(ratEq(halfA, halfFrac)).toBe(true);

    const big = ratFromDecimalStr('1,200')!;
    expect(ratEq(big, ratFromInt(1200))).toBe(true);

    const mixed = ratFromMixedOrFrac('1 1/2')!;
    expect(ratEq(mixed, ratFromMixedOrFrac('3/2')!)).toBe(true);
  });

  it('performs exact arithmetic on repeating/non-terminating fractions (1/3, 1/7)', () => {
    const third = ratFromMixedOrFrac('1/3')!;
    const seventh = ratFromMixedOrFrac('1/7')!;
    expect(ratToCanonicalString(ratAdd(third, seventh))).toBe('10/21');
    expect(ratToCanonicalString(ratSub(third, seventh))).toBe('4/21');
    expect(ratToCanonicalString(ratMul(third, seventh))).toBe('1/21');
    expect(ratToCanonicalString(ratDiv(third, seventh))).toBe('7/3');
    expect(ratCmp(third, seventh)).toBe(1);
  });

  it('rounds half-up at whole and decimal places without float binary artifacts', () => {
    expect(ratToDecimalString(ratRoundAtPlace(ratFromDecimalStr('3.845')!, 0.01))).toBe('3.85');
    expect(ratToDecimalString(ratRoundAtPlace(ratFromDecimalStr('3.844')!, 0.01))).toBe('3.84');
    expect(ratToDecimalString(ratRoundAtPlace(ratFromDecimalStr('4.672')!, 0.1))).toBe('4.7');
    expect(ratToCanonicalString(ratRoundAtPlace(ratFromInt(350), 100))).toBe('400');
    expect(ratToCanonicalString(ratRoundAtPlace(ratFromInt(349), 100))).toBe('300');
    expect(ratToCanonicalString(ratRoundAtExponent(ratFromInt(384500), 4))).toBe('380000');
    expect(ratToCanonicalString(ratRoundAtExponent(ratFromInt(385000), 4))).toBe('390000');
  });
});

describe('mathOracle expression evaluator & multi-format parser', () => {
  it('evaluates nested arithmetic expressions with mixed numbers, powers of 10, and precedence', () => {
    expect(ratToCanonicalString(evaluateArithmeticExpr('(4 × 5) + (4 × 1)')!)).toBe('24');
    expect(ratToCanonicalString(evaluateArithmeticExpr('2 × (4 + 6)')!)).toBe('20');
    expect(ratToCanonicalString(evaluateArithmeticExpr('600 + 80 + 180 + 24')!)).toBe('884');
    expect(ratToCanonicalString(evaluateArithmeticExpr('1 2/3 + 1 3/4')!)).toBe('41/12');
    expect(ratToDecimalString(evaluateArithmeticExpr('4.75 × 10²')!)).toBe('475');
    expect(ratToCanonicalString(evaluateArithmeticExpr('(3 × 2)/5')!)).toBe('6/5');
    expect(ratToCanonicalString(evaluateArithmeticExpr('36 × 4 + 1')!)).toBe('145');
  });

  it('parses multi-format answers accurately', () => {
    expect(parseMathAnswer('1,548')).toMatchObject({ kind: 'rational', value: { num: 1548n, den: 1n } });
    expect(parseMathAnswer('30 cubic units')).toMatchObject({ kind: 'rational', value: { num: 30n, den: 1n } });
    expect(parseMathAnswer('(3, 7)')).toMatchObject({
      kind: 'pair',
      x: { num: 3n, den: 1n },
      y: { num: 7n, den: 1n },
    });
    expect(parseMathAnswer('4:25')).toMatchObject({ kind: 'time', hour: 4, minute: 25, totalMinutes: 265 });
    expect(parseMathAnswer('48¢')).toMatchObject({ kind: 'money', cents: 48n });
    expect(parseMathAnswer('$1.25')).toMatchObject({ kind: 'money', cents: 125n });
    expect(parseMathAnswer('424 R 5')).toMatchObject({ kind: 'division-remainder', quotient: 424n, remainder: 5n });
    expect(parseMathAnswer('36 1/4 (36 2/8)')).toMatchObject({ kind: 'division-remainder', quotient: 36n, remainder: 1n });
    expect(parseMathAnswer('Less than')).toMatchObject({ kind: 'comparison', symbol: '<' });
    expect(parseMathAnswer('True')).toMatchObject({ kind: 'boolean', value: true });
    expect(parseMathAnswer('Even')).toMatchObject({ kind: 'parity', value: 'even' });
    expect(parseMathAnswer('Composite')).toMatchObject({ kind: 'primality', value: 'composite' });
    expect(parseMathAnswer('Obtuse')).toMatchObject({ kind: 'angle-class', value: 'obtuse' });
  });

  it('verifies compound sub-clauses and parentheticals strictly', () => {
    expect(
      verifyCompoundNumberAnswer('36 1/4 (36 2/8)', ratFromMixedOrFrac('145/4')!, {
        expectedQuotient: 36n,
        expectedRemainder: 1n,
        expectedDivisor: 4n,
      }).ok
    ).toBe(true);

    // Must fail if parenthetical unsimplified form is wrong!
    expect(
      verifyCompoundNumberAnswer('36 1/4 (36 3/8)', ratFromMixedOrFrac('145/4')!, {
        expectedQuotient: 36n,
        expectedRemainder: 1n,
        expectedDivisor: 4n,
      }).ok
    ).toBe(false);

    expect(
      verifyCompoundNumberAnswer('30 cubic units (Base = 15)', ratFromInt(30), {
        expectedBaseArea: ratFromInt(15),
      }).ok
    ).toBe(true);

    expect(
      verifyCompoundNumberAnswer('30 cubic units (Base = 12)', ratFromInt(30), {
        expectedBaseArea: ratFromInt(15),
      }).ok
    ).toBe(false);

    expect(
      verifyCompoundNumberAnswer('4/10 (missing numerator = 4)', ratFromMixedOrFrac('2/5')!, {
        expectedMissingNumerator: 4n,
      }).ok
    ).toBe(true);

    expect(
      verifyCompoundNumberAnswer('120° (Obtuse)', ratFromInt(120), {
        expectedAngleClass: 'Obtuse',
      }).ok
    ).toBe(true);

    expect(
      verifyCompoundNumberAnswer('120° (Acute)', ratFromInt(120), {
        expectedAngleClass: 'Obtuse',
      }).ok
    ).toBe(false);
  });

  it('verifies stepsSummary equations and flags false arithmetic or bad remainder checks', () => {
    const good = verifyStepsSummaryEquations(
      'Base = 3 × 5 = 15; Volume = 15 × 2 = 30 cu. units. Check: 36 × 4 + 1 = 145.'
    );
    expect(good.ok).toBe(true);
    expect(good.checkedCount).toBeGreaterThanOrEqual(3);

    const badArith = verifyStepsSummaryEquations('Multiply: 6 × 4 = 25.');
    expect(badArith.ok).toBe(false);

    const badCheck = verifyStepsSummaryEquations('Check: 36 × 4 + 2 = 145.');
    expect(badCheck.ok).toBe(false);

    const badDivRem = verifyStepsSummaryEquations('Tenths 14÷4=3 r3');
    expect(badDivRem.ok).toBe(false);

    const goodDivRem = verifyStepsSummaryEquations('Tenths 14÷4=3 r2');
    expect(goodDivRem.ok).toBe(true);

    const goodElapsedClock = verifyStepsSummaryEquations('Count forward from 2:25 to 2:45 = 20 min.');
    expect(goodElapsedClock.ok).toBe(true);
    expect(goodElapsedClock.checkedCount).toBe(1);

    const badElapsedClock = verifyStepsSummaryEquations('Count forward from 2:25 to 2:45 = 25 min.');
    expect(badElapsedClock.ok).toBe(false);

    for (const seed of [900025, 900074]) {
      const ws = withSeededMathRandom(seed, () => buildG3MeasurementTimeWorksheet());
      for (const prob of ws.problems) {
        const res = verifyStepsSummaryEquations(prob.stepsSummary);
        expect(res.ok, `seed=${seed} #${prob.id} "${prob.stepsSummary}": ${res.failures.join('; ')}`).toBe(true);
      }
    }
  });

  it('provides self-contained geometry, counting, and number theory rules', () => {
    expect(countDots('● ● ● ● ●')).toBe(5);
    expect(K2_FLAT_SHAPES_ORACLE.hexagon.sides).toBe(6);
    expect(K_SOLID_SHAPES_ORACLE.cylinder.flatFaces).toBe(2);
    expect(G3_QUAD_HIERARCHY_ORACLE.square).toContain('Rhombus');
    expect(classifyAngleOracle(90)).toBe('Right');
    expect(G4_SYMMETRY_ORACLE.rectangle).toBe(2);
    expect(getFactorPairsOracle(12)).toHaveLength(3);
    expect(getFactorsOracle(12)).toEqual([1, 2, 3, 4, 6, 12]);
    expect(isPrimeOracle(2)).toBe(true);
    expect(isPrimeOracle(9)).toBe(false);
    expect(lcmOracle(6, 8)).toBe(24);
  });
});

describe('mathOracle worksheet answer-format quirks & K–5 prompt coverage', () => {
  it('distinguishes additive shape-sides/corners from multiplication (quirk 1)', () => {
    const kShapes = 'A triangle has 3 sides. A square has 4 sides. How many sides in all?';
    expect(verifyTextPromptWithOracle(kShapes, '7')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(kShapes, '12')).toMatchObject({ matched: true, ok: false });

    const g1Shapes =
      'A half-circle has 1 straight side and a trapezoid has 4 straight sides. How many straight sides do they have in all?';
    expect(verifyTextPromptWithOracle(g1Shapes, '5')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(g1Shapes, '4')).toMatchObject({ matched: true, ok: false });
  });

  it('validates division/multiplication equations with trailing unit prose (quirk 2)', () => {
    const sharePrompt =
      'Equal Sharing: 35 cookies are shared equally into 7 plates. How many cookies go in each plate? Write a division equation.';
    expect(
      verifyTextPromptWithOracle(sharePrompt, '35 ÷ 7 = 5 (5 cookies in each plate)')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle(sharePrompt, '35 ÷ 7 = 6 (6 cookies in each plate)')
    ).toMatchObject({ matched: true, ok: false });
    expect(
      verifyTextPromptWithOracle(sharePrompt, '35 ÷ 7 = 5 (6 cookies in each plate)')
    ).toMatchObject({ matched: true, ok: false });

    const groupPrompt =
      'Equal Grouping: 54 stickers are packed with 9 in each sheet. How many sheets are filled? Write a division equation.';
    expect(verifyTextPromptWithOracle(groupPrompt, '54 ÷ 9 = 6 (6 sheets)')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle(groupPrompt, '54 ÷ 9 = 7 (7 sheets)')).toMatchObject({
      matched: true,
      ok: false,
    });
  });

  it('branches equivalent-fraction missing numerator for worksheet annotated vs scalar exit-ticket answers (quirk 3)', () => {
    const wsPrompt = 'Shade the bottom strip and find the missing numerator: 5/6 = ?/12';
    expect(verifyTextPromptWithOracle(wsPrompt, '10/12 (missing numerator = 10)')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle(wsPrompt, '10/12 (missing numerator = 9)')).toMatchObject({
      matched: true,
      ok: false,
    });
    expect(verifyTextPromptWithOracle(wsPrompt, '9/12 (missing numerator = 9)')).toMatchObject({
      matched: true,
      ok: false,
    });

    const scalarPrompt = 'Find the missing numerator: 5/6 = ?/12';
    expect(verifyTextPromptWithOracle(scalarPrompt, '10')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(scalarPrompt, '11')).toMatchObject({ matched: true, ok: false });
  });

  it('validates Box Division R-remainder and mixed-number fractional remainder answers (quirk 4)', () => {
    const g4Div = 'Find the quotient with a Box Division grid: 1,963 ÷ 5';
    expect(verifyTextPromptWithOracle(g4Div, '392 R 3')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(g4Div, '392 R 4')).toMatchObject({ matched: true, ok: false });

    const g5Box = 'Use a place-value box grid to divide 730 ÷ 26';
    expect(verifyTextPromptWithOracle(g5Box, '28 2/26 (28 1/13)')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle(g5Box, '28 2/26 (28 3/13)')).toMatchObject({
      matched: true,
      ok: false,
    });
  });

  it('validates multiplication equations and area-model answers (quirk 5)', () => {
    const eqPrompt =
      'Find the total number of apples in 3 equal bags of 8. Write a multiplication equation.';
    expect(verifyTextPromptWithOracle(eqPrompt, '3 × 8 = 24')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(eqPrompt, '3 × 8 = 21')).toMatchObject({ matched: true, ok: false });

    const areaPrompt =
      'A rectangle has 3 rows of 8 unit squares. Write a multiplication equation and find the area.';
    expect(verifyTextPromptWithOracle(areaPrompt, '24 square units (3 × 8 = 24)')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle(areaPrompt, '21 square units (3 × 7 = 21)')).toMatchObject({
      matched: true,
      ok: false,
    });
  });

  it('validates comparison statements and labeled comparison answers (quirk 6)', () => {
    const fracCmp = 'Mark 7/12 on the 0–1 line and compare with <, =, or >: 7/12 ___ 1/2';
    expect(verifyTextPromptWithOracle(fracCmp, '7/12 > 1/2')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(fracCmp, '7/12 < 1/2')).toMatchObject({ matched: true, ok: false });

    const decCmp = 'Compare 6.566 and 6.4 (<, =, or >).';
    expect(verifyTextPromptWithOracle(decCmp, '6.566 > 6.4')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(decCmp, '6.566 < 6.4')).toMatchObject({ matched: true, ok: false });

    const scaleCmp = 'Compare without multiplying: 6 × 1/2  ○  6';
    expect(verifyTextPromptWithOracle(scaleCmp, '< (Less than)')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle(scaleCmp, '> (Greater than)')).toMatchObject({ matched: true, ok: false });
    expect(verifyTextPromptWithOracle(scaleCmp, '< (Greater than)')).toMatchObject({ matched: true, ok: false });
  });

  it('validates protractor classification and volume with Base area (quirk 7)', () => {
    expect(
      verifyCompoundNumberAnswer('150° (Obtuse)', ratFromInt(150), { expectedAngleClass: 'Obtuse' }).ok
    ).toBe(true);
    expect(
      verifyCompoundNumberAnswer('150° (Acute)', ratFromInt(150), { expectedAngleClass: 'Obtuse' }).ok
    ).toBe(false);

    const volPrompt = 'Find the base area and total volume of the 2 × 4 × 3 prism.';
    expect(verifyTextPromptWithOracle(volPrompt, '24 cubic units (Base = 8)')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle(volPrompt, '24 cubic units (Base = 6)')).toMatchObject({
      matched: true,
      ok: false,
    });
  });

  it('verifies K–2 counting, make-10, compare, place-value, coin, and measurement patterns', () => {
    // Kindergarten
    expect(
      verifyTextPromptWithOracle('Look at the 10-frame. How many more counters make 10? (3 + ___ = 10)', '7')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle('Look at the 10-frame. How many more counters make 10? (3 + ___ = 10)', '6')
    ).toMatchObject({ matched: true, ok: false });

    expect(
      verifyTextPromptWithOracle('Count 10 and 2 ones more on the double 10-frame: 10 + 2 = ___', '12')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle('Count 10 and 2 ones more on the double 10-frame: 10 + 2 = ___', '13')
    ).toMatchObject({ matched: true, ok: false });

    expect(verifyTextPromptWithOracle('Compare the numbers 4 and 1. Write >, <, or =.', '>')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle('Compare the numbers 4 and 1. Write >, <, or =.', '<')).toMatchObject({
      matched: true,
      ok: false,
    });

    // Grade 1
    expect(verifyTextPromptWithOracle('Use the 10-frame to add: 2 + 7 = ___', '9')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle('Use the 10-frame to add: 2 + 7 = ___', '8')).toMatchObject({
      matched: true,
      ok: false,
    });

    expect(verifyTextPromptWithOracle('Count the 3 tens and 0 ones. Write the 2-digit number.', '30')).toMatchObject({
      matched: true,
      ok: true,
    });
    expect(verifyTextPromptWithOracle('Count the 3 tens and 0 ones. Write the 2-digit number.', '3')).toMatchObject({
      matched: true,
      ok: false,
    });

    expect(
      verifyTextPromptWithOracle('Add 24 + 9. Bundle 10 ones into 1 new ten if needed and write the sum.', '33')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle('Add 24 + 9. Bundle 10 ones into 1 new ten if needed and write the sum.', '32')
    ).toMatchObject({ matched: true, ok: false });

    expect(
      verifyTextPromptWithOracle('A leaf is 5 cubes long. A twig is 6 cubes longer. How many cubes long is the twig?', '11 cubes')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle('A leaf is 5 cubes long. A twig is 6 cubes longer. How many cubes long is the twig?', '10 cubes')
    ).toMatchObject({ matched: true, ok: false });

    // Grade 2
    expect(
      verifyTextPromptWithOracle('Build the 3-digit number from 6 hundreds, 0 tens, and 4 ones.', '604')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle('Build the 3-digit number from 6 hundreds, 0 tens, and 4 ones.', '640')
    ).toMatchObject({ matched: true, ok: false });

    expect(
      verifyTextPromptWithOracle(
        'Count the coins in Tray 1 (2 quarters, 3 nickels). Write the total amount in cents.',
        '65¢'
      )
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle(
        'Count the coins in Tray 1 (2 quarters, 3 nickels). Write the total amount in cents.',
        '60¢'
      )
    ).toMatchObject({ matched: true, ok: false });

    expect(
      verifyTextPromptWithOracle('Count the 14 counters in pairs on the 20-frame. Is 14 Even or Odd?', 'Even')
    ).toMatchObject({ matched: true, ok: true });
    expect(
      verifyTextPromptWithOracle('Count the 14 counters in pairs on the 20-frame. Is 14 Even or Odd?', 'Odd')
    ).toMatchObject({ matched: true, ok: false });

    // Grade 5 trailing blank check
    expect(verifyTextPromptWithOracle('Divide: 768 ÷ 24 = ___', '32')).toMatchObject({ matched: true, ok: true });
    expect(verifyTextPromptWithOracle('Divide: 768 ÷ 24 = ___', '33')).toMatchObject({ matched: true, ok: false });
  });
});
