import { describe, expect, it } from 'vitest';
import {
  addTenthsAndHundredths,
  buildDecimalsDemoSteps,
  buildPlaceValueDemoSteps,
  buildRoundWholeDemoSteps,
  compareHundredthsDecimals,
  compareWholeNumbers,
  decomposeWhole,
  formatHundredths,
  formatWholeComma,
  generateG4Unit4SprintProblem,
  getG4Unit4SprintKey,
  getHundredthsCompareFeedback,
  getTenthsHundredthsAddFeedback,
  getWholePlaceValueFeedback,
  getWholeRoundingFeedback,
  hundredthsEqual,
  parseHundredthsDecimal,
  parseWholeNumber,
  roundWholeNumber,
  shiftWholeByTen,
  wholeNumberToWords,
} from './g4PlaceValueDecimals.ts';
import { buildG4PlaceValueDecimalsWorksheet } from '../units/g4-place-value-decimals/worksheet.ts';

describe('g4PlaceValueDecimals exact math engine', () => {
  it('formats whole numbers with commas including 0 and 1,000,000', () => {
    expect(formatWholeComma(0)).toBe('0');
    expect(formatWholeComma(45326)).toBe('45,326');
    expect(formatWholeComma(999999)).toBe('999,999');
    expect(formatWholeComma(1000000)).toBe('1,000,000');
  });

  it('parses whole numbers safely up to 999,999 and rejects invalid inputs', () => {
    expect(parseWholeNumber('40,506').value).toBe(40506);
    expect(parseWholeNumber('0').value).toBe(0);
    expect(parseWholeNumber('999999').formatted).toBe('999,999');
    expect(parseWholeNumber('1000000').valid).toBe(false);
    expect(parseWholeNumber('-12').valid).toBe(false);
    expect(parseWholeNumber('12.5').valid).toBe(false);
  });

  it('decomposes 6-place whole numbers into expanded form, word form, and digit columns', () => {
    const d = decomposeWhole(45326);
    expect(d.digits).toEqual({ hth: null, tth: 4, th: 5, h: 3, t: 2, o: 6 });
    expect(d.expandedForm).toBe('40,000 + 5,000 + 300 + 20 + 6');
    expect(d.wordForm).toBe('forty-five thousand, three hundred twenty-six');

    const zeroD = decomposeWhole(40506);
    expect(zeroD.digits).toEqual({ hth: null, tth: 4, th: 0, h: 5, t: 0, o: 6 });
    expect(zeroD.expandedForm).toBe('40,000 + 500 + 6');
    expect(wholeNumberToWords(1000000)).toBe('one million');
  });

  it('guards ×10 when HTh > 0 and handles ÷10 cleanly', () => {
    const mulOk = shiftWholeByTen(4500, 'mul10');
    expect(mulOk.valid).toBe(true);
    expect(mulOk.result).toBe(45000);

    const mulGuarded = shiftWholeByTen(120000, 'mul10');
    expect(mulGuarded.valid).toBe(false);
    expect(mulGuarded.message).toContain('Hundred Thousands');

    const divOk = shiftWholeByTen(45000, 'div10');
    expect(divOk.valid).toBe(true);
    expect(divOk.result).toBe(4500);

    const divNonZeroOnes = shiftWholeByTen(45003, 'div10');
    expect(divNonZeroOnes.valid).toBe(false);
  });

  it('compares two 5–6 digit whole numbers left to right', () => {
    const cmp1 = compareWholeNumbers(308410, 308140);
    expect(cmp1.relation).toBe('>');
    expect(cmp1.decidingPlace).toBe('h');

    const cmp2 = compareWholeNumbers(99999, 100000);
    expect(cmp2.relation).toBe('<');
    expect(cmp2.decidingPlace).toBe('hth');
  });

  it('rounds whole numbers across 10..100,000 including exact midpoints and 1,000,000 carry-over', () => {
    const r1 = roundWholeNumber(46720, 1000);
    expect(r1.lower).toBe(46000);
    expect(r1.mid).toBe(46500);
    expect(r1.upper).toBe(47000);
    expect(r1.deciderDigit).toBe(7);
    expect(r1.direction).toBe('up');
    expect(r1.rounded).toBe(47000);
    expect(r1.roundedFormatted).toBe('47,000');

    const rMid = roundWholeNumber(384500, 1000);
    expect(rMid.isExactMidpoint).toBe(true);
    expect(rMid.direction).toBe('up');
    expect(rMid.rounded).toBe(385000);

    const rMillion = roundWholeNumber(964200, 100000);
    expect(rMillion.lower).toBe(900000);
    expect(rMillion.mid).toBe(950000);
    expect(rMillion.upper).toBe(1000000);
    expect(rMillion.rounded).toBe(1000000);
    expect(rMillion.roundedFormatted).toBe('1,000,000');
  });

  it('detects zero placeholder omission and dropped trailing zeros traps', () => {
    const zeroTrap = getWholePlaceValueFeedback(40506, '4506');
    expect(zeroTrap.ok).toBe(false);
    expect(zeroTrap.kind).toBe('zero-placeholder-trap');

    const r = roundWholeNumber(46720, 1000);
    const droppedTrap = getWholeRoundingFeedback(r, '47');
    expect(droppedTrap.ok).toBe(false);
    expect(droppedTrap.kind).toBe('dropped-zeros-trap');

    const wrongDir = getWholeRoundingFeedback(r, '46000');
    expect(wrongDir.ok).toBe(false);
    expect(wrongDir.kind).toBe('wrong-round-direction');
  });

  it('parses and formats hundredths decimals using exact integer scaling (no float drift)', () => {
    const p1 = parseHundredthsDecimal('0.4');
    expect(p1.valid).toBe(true);
    expect(p1.scaledHundredths).toBe(40);
    expect(formatHundredths(40, true)).toBe('0.40');
    expect(formatHundredths(40, false)).toBe('0.4');

    expect(hundredthsEqual('0.6', '0.60')).toBe(true);
    expect(hundredthsEqual('1.30', '1.3')).toBe(true);
    expect(parseHundredthsDecimal('1.234').valid).toBe(false);
  });

  it('adds tenths + hundredths and detects the numerator/denominator trap', () => {
    const sum = addTenthsAndHundredths(3, 27);
    expect(sum.equivalentHundredths).toBe(30);
    expect(sum.totalHundredths).toBe(57);
    expect(sum.decimalStr).toBe('0.57');
    expect(sum.wholeUnits).toBe(0);
    expect(sum.gridHundredths).toBe(57);

    const overOne = addTenthsAndHundredths(7, 45);
    expect(overOne.totalHundredths).toBe(115);
    expect(overOne.wholeUnits).toBe(1);
    expect(overOne.gridHundredths).toBe(15);
    expect(overOne.decimalStr).toBe('1.15');

    const trap1 = getTenthsHundredthsAddFeedback(3, 27, '30', '100');
    expect(trap1.ok).toBe(false);
    expect(trap1.kind).toBe('numerator-denom-trap');
    expect(trap1.message).not.toContain('57');
    expect(trap1.message).not.toContain('0.57');

    const trap2 = getTenthsHundredthsAddFeedback(3, 27, '30', '110');
    expect(trap2.ok).toBe(false);
    expect(trap2.kind).toBe('numerator-denom-trap');
    expect(trap2.message).not.toContain('57');

    const wrongNum = getTenthsHundredthsAddFeedback(3, 27, '45', '100');
    expect(wrongNum.ok).toBe(false);
    expect(wrongNum.kind).toBe('wrong');
    expect(wrongNum.message).not.toContain('57');

    // P0-2 regression: reject malformed alphanumeric inputs before parseInt
    for (const [badNum, badDen] of [
      ['57abc', '100'],
      ['57', '100abc'],
      ['30px', '100'],
      ['-5', '100'],
      ['5.7', '100'],
    ]) {
      const invalid = getTenthsHundredthsAddFeedback(3, 27, badNum, badDen);
      expect(invalid.ok).toBe(false);
      expect(invalid.kind).toBe('invalid');
    }

    const ok = getTenthsHundredthsAddFeedback(3, 27, '57', '100');
    expect(ok.ok).toBe(true);
  });

  it('compares decimals accurately and catches the 0.38 > 0.4 length trap', () => {
    const cmp = compareHundredthsDecimals('0.4', '0.38');
    expect(cmp.relation).toBe('>');
    expect(cmp.isLengthTrap).toBe(true);

    const trap = getHundredthsCompareFeedback(cmp, '<');
    expect(trap.ok).toBe(false);
    expect(trap.kind).toBe('decimal-length-trap');
    expect(trap.message).toContain('40 hundredths');
    expect(trap.message).toContain('38 squares');

    const eqCmp = compareHundredthsDecimals('0.6', '0.60');
    expect(eqCmp.relation).toBe('=');
  });

  it('builds demo steps and generates varied sprint problems across all 3 tabs', () => {
    expect(buildPlaceValueDemoSteps(45326).length).toBe(4);
    expect(buildRoundWholeDemoSteps(46720, 1000).length).toBe(4);
    expect(buildDecimalsDemoSteps(3, 27).length).toBe(3);

    const pv = generateG4Unit4SprintProblem('place-value', () => 0.1);
    const rw = generateG4Unit4SprintProblem('round-whole', () => 0.2);
    const dc = generateG4Unit4SprintProblem('decimals', () => 0.3);
    expect(pv.tab).toBe('place-value');
    expect(rw.tab).toBe('round-whole');
    expect(dc.tab).toBe('decimals');

    // Consecutive diversity regression with prevKey / prevId exclusion
    let seed = 17;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (const tab of ['place-value', 'round-whole', 'decimals'] as const) {
      let prev = generateG4Unit4SprintProblem(tab, rng);
      for (let i = 0; i < 20; i++) {
        const next = generateG4Unit4SprintProblem(tab, rng, getG4Unit4SprintKey(prev));
        expect(getG4Unit4SprintKey(next)).not.toBe(getG4Unit4SprintKey(prev));
        const nextById = generateG4Unit4SprintProblem(tab, rng, next.id);
        expect(getG4Unit4SprintKey(nextById)).not.toBe(getG4Unit4SprintKey(next));
        prev = nextById;
      }
    }
  });

  it('does not claim Hundred Thousands is filled when building demo steps for 0', () => {
    const steps = buildPlaceValueDemoSteps(0);
    expect(steps.length).toBeGreaterThanOrEqual(3);
    for (const step of steps) {
      expect(step.narration).not.toContain('Hundred Thousands is filled');
      expect(step.narration).not.toContain('Millions');
    }
  });

  it('builds a 6-problem deduplicated worksheet with varied outputs', () => {
    const sheet1 = buildG4PlaceValueDecimalsWorksheet();
    const sheet2 = buildG4PlaceValueDecimalsWorksheet();
    expect(sheet1.problems).toHaveLength(6);
    expect(new Set(sheet1.problems.map((p) => p.prompt)).size).toBe(6);
    for (const p of sheet1.problems) {
      expect(p.visual.kind).toBe('g4-place-value-decimals');
      expect(p.answer.trim().length).toBeGreaterThan(0);
      expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
    }
    const sig1 = sheet1.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    const sig2 = sheet2.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    const sig3 = buildG4PlaceValueDecimalsWorksheet().problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    expect(sig2 !== sig1 || sig3 !== sig1).toBe(true);
  });
});
