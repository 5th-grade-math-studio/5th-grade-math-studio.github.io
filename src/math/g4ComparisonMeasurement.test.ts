import { describe, expect, it } from 'vitest';
import { buildG4ComparisonMeasurementWorksheet } from '../units/g4-comparison-measurement/worksheet.ts';
import {
  buildComparisonDemoSteps,
  buildConversionDemoSteps,
  buildConversionTableRows,
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  convertUnitsExact,
  CUSTOMARY_CONVERSIONS,
  generateComparisonProblem,
  generateConversionProblem,
  generateG4Unit5SprintProblem,
  getConversionSpec,
  getG4Unit5SprintKey,
  METRIC_CONVERSIONS,
  UNIT_CONVERSIONS,
} from './g4ComparisonMeasurement.ts';

function makeSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('g4ComparisonMeasurement math engine', () => {
  describe('multiplicative comparison feedback & additive trap edge cases', () => {
    it('checks exact match BEFORE additive trap even for (base=2, times=2)', () => {
      const fbTotal = checkMultiplicativeComparisonGuess(2, 2, 'total', 4);
      expect(fbTotal.ok).toBe(true);
      expect(fbTotal.kind).toBe('correct');

      const fbTimes = checkMultiplicativeComparisonGuess(2, 2, 'times', 2);
      expect(fbTimes.ok).toBe(true);
      expect(fbTimes.kind).toBe('correct');

      const fbBase = checkMultiplicativeComparisonGuess(2, 2, 'base', 2);
      expect(fbBase.ok).toBe(true);
      expect(fbBase.kind).toBe('correct');
    });

    it('detects additive trap for unknown total, times, and base', () => {
      // unknown total: 6 + 4 = 10 instead of 24
      const trapTotal = checkMultiplicativeComparisonGuess(6, 4, 'total', 10);
      expect(trapTotal.ok).toBe(false);
      expect(trapTotal.kind).toBe('additive-trap');
      expect(trapTotal.message).toContain('additive trap');
      expect(trapTotal.message).not.toContain('= 24');

      // unknown times: 24 - 6 = 18 instead of 4
      const trapTimes = checkMultiplicativeComparisonGuess(6, 4, 'times', 18);
      expect(trapTimes.ok).toBe(false);
      expect(trapTimes.kind).toBe('additive-trap');
      expect(trapTimes.message).toContain('additive trap');
      expect(trapTimes.message).not.toContain('= 4');

      // unknown base: 24 - 4 = 20 instead of 6
      const trapBase = checkMultiplicativeComparisonGuess(6, 4, 'base', 20);
      expect(trapBase.ok).toBe(false);
      expect(trapBase.kind).toBe('additive-trap');
      expect(trapBase.message).toContain('additive trap');
      expect(trapBase.message).not.toContain('= 6');

      // generic wrong guesses must not spoil the answer
      expect(checkMultiplicativeComparisonGuess(6, 4, 'total', 99).message).not.toContain('= 24');
      expect(checkMultiplicativeComparisonGuess(6, 4, 'times', 99).message).not.toContain('= 4');
      expect(checkMultiplicativeComparisonGuess(6, 4, 'base', 99).message).not.toContain('= 6');
    });

    it('rejects invalid non-positive or non-integer guesses', () => {
      expect(checkMultiplicativeComparisonGuess(5, 3, 'total', 0).kind).toBe('invalid');
      expect(checkMultiplicativeComparisonGuess(5, 3, 'total', -4).kind).toBe('invalid');
      expect(checkMultiplicativeComparisonGuess(5, 3, 'total', 7.5).kind).toBe('invalid');
    });

    it('excludes (base=2, times=2) across generated comparison problems', () => {
      const rng = makeSeededRng(12345);
      for (let i = 0; i < 200; i++) {
        const p = generateComparisonProblem(rng);
        expect(p.base === 2 && p.times === 2).toBe(false);
        expect(p.total).toBe(p.base * p.times);
      }
    });
  });

  describe('exact unit conversions (metric, customary, time)', () => {
    it('defines all 5 metric and 7 customary/time conversions accurately', () => {
      expect(METRIC_CONVERSIONS.map((c) => c.id)).toEqual(['km-m', 'm-cm', 'cm-mm', 'kg-g', 'L-mL']);
      expect(CUSTOMARY_CONVERSIONS.map((c) => c.id)).toEqual([
        'yd-ft',
        'ft-in',
        'lb-oz',
        'gal-qt',
        'qt-pt',
        'hr-min',
        'min-sec',
      ]);
      expect(UNIT_CONVERSIONS).toHaveLength(12);
    });

    it('computes pure and mixed-unit conversions with exact integer arithmetic', () => {
      expect(convertUnitsExact('km-m', 4).total).toBe(4000);
      expect(convertUnitsExact('m-cm', 2, 35).total).toBe(235);
      expect(convertUnitsExact('m-cm', 2, 5).total).toBe(205);
      expect(convertUnitsExact('cm-mm', 9, 4).total).toBe(94);
      expect(convertUnitsExact('kg-g', 3, 250).total).toBe(3250);
      expect(convertUnitsExact('L-mL', 6, 50).total).toBe(6050);

      expect(convertUnitsExact('yd-ft', 5, 2).total).toBe(17);
      expect(convertUnitsExact('ft-in', 3, 4).total).toBe(40);
      expect(convertUnitsExact('lb-oz', 3).total).toBe(48);
      expect(convertUnitsExact('gal-qt', 4, 3).total).toBe(19);
      expect(convertUnitsExact('qt-pt', 6, 1).total).toBe(13);
      expect(convertUnitsExact('hr-min', 2, 45).total).toBe(165);
      expect(convertUnitsExact('min-sec', 4, 15).total).toBe(255);
    });

    it('builds conversion table rows including 1..5 and custom targetAmount', () => {
      const rowsDefault = buildConversionTableRows('lb-oz', 3);
      expect(rowsDefault).toHaveLength(5);
      expect(rowsDefault.find((r) => r.fromAmount === 3)?.isTarget).toBe(true);
      expect(rowsDefault.find((r) => r.fromAmount === 3)?.toAmount).toBe(48);

      const rowsExtended = buildConversionTableRows('m-cm', 8);
      expect(rowsExtended).toHaveLength(6);
      expect(rowsExtended[5]).toEqual({ fromAmount: 8, toAmount: 800, isTarget: true });
    });

    it('diagnoses mixed-unit concatenation, wrong base-10 customary multiplier, forgot minor, and dividing traps', () => {
      // Exact check first (even when 2 m 35 cm -> 235 happens to equal concatenation of digits)
      const okConcatLike = checkConversionGuess('m-cm', 2, 35, 235);
      expect(okConcatLike.ok).toBe(true);
      expect(okConcatLike.kind).toBe('correct');

      // Mixed-unit concatenation trap: 2 m 5 cm -> 25 instead of 205
      const concatTrap = checkConversionGuess('m-cm', 2, 5, 25);
      expect(concatTrap.ok).toBe(false);
      expect(concatTrap.kind).toBe('mixed-concat');
      expect(concatTrap.message).not.toContain('200 cm');
      expect(concatTrap.message).not.toContain('205 cm');

      // Customary mixed-unit concatenation: 3 ft 4 in -> 34 instead of 40
      const custConcat = checkConversionGuess('ft-in', 3, 4, 34);
      expect(custConcat.ok).toBe(false);
      expect(custConcat.kind).toBe('mixed-concat');
      expect(custConcat.message).not.toContain('40 in');

      // Forgot minor units: 2 m 35 cm -> 200
      const forgotMinor = checkConversionGuess('m-cm', 2, 35, 200);
      expect(forgotMinor.ok).toBe(false);
      expect(forgotMinor.kind).toBe('forgot-minor');
      expect(forgotMinor.message).not.toContain('235 cm');

      // Wrong base-10 multiplier on customary/time: 3 ft -> 30 in, 3 hr -> 300 min
      const wrongBase10Ft = checkConversionGuess('ft-in', 3, 0, 30);
      expect(wrongBase10Ft.ok).toBe(false);
      expect(wrongBase10Ft.kind).toBe('wrong-base10');
      expect(wrongBase10Ft.message).not.toContain('36 in');

      const wrongBase10Hr = checkConversionGuess('hr-min', 3, 0, 300);
      expect(wrongBase10Hr.ok).toBe(false);
      expect(wrongBase10Hr.kind).toBe('wrong-base10');
      expect(wrongBase10Hr.message).not.toContain('180 min');

      // Wrong base-10 power on metric: 4 m -> 40 cm or 4000 cm
      const wrongMetricPow = checkConversionGuess('m-cm', 4, 0, 40);
      expect(wrongMetricPow.ok).toBe(false);
      expect(wrongMetricPow.kind).toBe('wrong-base10');
      expect(wrongMetricPow.message).not.toContain('400 cm');

      // Generic wrong conversion must not spoil product or total
      const genericWrong = checkConversionGuess('m-cm', 2, 35, 999);
      expect(genericWrong.ok).toBe(false);
      expect(genericWrong.kind).toBe('wrong');
      expect(genericWrong.message).not.toContain('200');
      expect(genericWrong.message).not.toContain('235');

      // Divided or unchanged: 5 yd -> 1 ft or 5 ft
      const dividedTrap = checkConversionGuess('yd-ft', 5, 0, 1);
      expect(dividedTrap.ok).toBe(false);
      expect(dividedTrap.kind).toBe('divided-or-unchanged');

      const unchangedTrap = checkConversionGuess('lb-oz', 4, 0, 4);
      expect(unchangedTrap.ok).toBe(false);
      expect(unchangedTrap.kind).toBe('divided-or-unchanged');
    });
  });

  describe('demo steps and sprint generators', () => {
    it('builds 4-step demo sequences for comparison and conversions', () => {
      const cmpSteps = buildComparisonDemoSteps(6, 4);
      expect(cmpSteps).toHaveLength(4);
      expect(cmpSteps[2].showAdditiveGhost).toBe(true);
      expect(cmpSteps[3].showTotal).toBe(true);

      const convSteps = buildConversionDemoSteps('ft-in', 3, 4);
      expect(convSteps).toHaveLength(4);
      expect(convSteps[2].narration).toContain('36');
      expect(convSteps[3].narration).toContain('40');

      // Regression: singular unit label when safeMajor === 1 (never "1 meters")
      const singularSteps = buildConversionDemoSteps('m-cm', 1, 0);
      expect(singularSteps[2].narration).toContain('1 m by 100');
      expect(singularSteps[2].narration).not.toContain('1 meters');
    });

    it('generates valid sprint problems across all 3 tabs', () => {
      const rng = makeSeededRng(99);
      for (const tab of ['times-as-many', 'metric', 'customary'] as const) {
        for (let i = 0; i < 30; i++) {
          const prob = generateG4Unit5SprintProblem(tab, rng);
          expect(prob.tab).toBe(tab);
          expect(prob.prompt.length).toBeGreaterThan(10);
          if (prob.kind === 'comparison') {
            expect(prob.base === 2 && prob.times === 2).toBe(false);
            expect(checkMultiplicativeComparisonGuess(prob.base, prob.times, prob.unknown, prob.answer).ok).toBe(true);
          } else {
            const spec = getConversionSpec(prob.convId);
            expect(prob.answer).toBe(prob.major * spec.factor + prob.minor);
            expect(checkConversionGuess(prob.convId, prob.major, prob.minor, prob.answer).ok).toBe(true);
          }
        }
      }

      const pureConv = generateConversionProblem('metric', rng, false);
      expect(pureConv.minor).toBe(0);

      // Consecutive diversity regression with prevKey / prevId exclusion
      for (const tab of ['times-as-many', 'metric', 'customary'] as const) {
        let prev = generateG4Unit5SprintProblem(tab, rng);
        for (let i = 0; i < 20; i++) {
          const next = generateG4Unit5SprintProblem(tab, rng, getG4Unit5SprintKey(prev));
          expect(getG4Unit5SprintKey(next)).not.toBe(getG4Unit5SprintKey(prev));
          const nextById = generateG4Unit5SprintProblem(tab, rng, next.id);
          expect(getG4Unit5SprintKey(nextById)).not.toBe(getG4Unit5SprintKey(next));
          prev = nextById;
        }
      }
    });
  });

  describe('worksheet builder', () => {
    it('builds 6 deduplicated, varied problems respecting tape-diagram and pure conversion invariants', () => {
      const s1 = buildG4ComparisonMeasurementWorksheet();
      const s2 = buildG4ComparisonMeasurementWorksheet();

      for (const sheet of [s1, s2]) {
        expect(sheet.title.trim().length).toBeGreaterThan(0);
        expect(sheet.subtitle.trim().length).toBeGreaterThan(0);
        expect(sheet.directions.trim().length).toBeGreaterThan(0);
        expect(sheet.columns).toBe(2);
        expect(sheet.problems).toHaveLength(6);

        const prompts = sheet.problems.map((p) => p.prompt.trim());
        expect(new Set(prompts).size).toBe(6);

        const tapeProblems = sheet.problems.filter(
          (p) => p.visual.kind === 'g4-comparison-measurement' && p.visual.variant === 'tape-diagram'
        );
        const tableProblems = sheet.problems.filter(
          (p) => p.visual.kind === 'g4-comparison-measurement' && p.visual.variant === 'conversion-table'
        );
        expect(tapeProblems).toHaveLength(2);
        expect(tableProblems).toHaveLength(4);

        // Problem 1 has baseVal defined, Problem 2 omits baseVal (unknown base)
        expect(tapeProblems[0].visual.kind === 'g4-comparison-measurement' && tapeProblems[0].visual.baseVal).toBeDefined();
        expect(tapeProblems[1].visual.kind === 'g4-comparison-measurement' && tapeProblems[1].visual.baseVal).toBeUndefined();

        // No (2, 2) on tape problems
        for (const tp of tapeProblems) {
          if (tp.visual.kind === 'g4-comparison-measurement') {
            expect(tp.visual.baseVal === 2 && tp.visual.times === 2).toBe(false);
          }
        }

        // All conversion-table problems are pure single-unit conversions matching inputAmount
        for (const cp of tableProblems) {
          if (cp.visual.kind === 'g4-comparison-measurement') {
            expect(cp.visual.inputAmount).toBeGreaterThan(0);
            expect(cp.visual.conversionFactor).toBeGreaterThan(1);
            expect(cp.prompt).toContain(`${cp.visual.inputAmount} ${cp.visual.unitFrom} = ____ ${cp.visual.unitTo}`);
          }
        }
      }

      const sig = (s: ReturnType<typeof buildG4ComparisonMeasurementWorksheet>) =>
        s.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
      let varied = sig(s1) !== sig(s2);
      if (!varied) {
        varied = sig(s1) !== sig(buildG4ComparisonMeasurementWorksheet());
      }
      expect(varied).toBe(true);
    });
  });
});
