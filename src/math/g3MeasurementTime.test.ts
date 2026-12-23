import { describe, expect, it } from 'vitest';
import {
  addMinutes,
  analyzeLinePlot,
  buildMeasureSteps,
  checkElapsedMinutesAnswer,
  checkMeasureAnswer,
  checkQuarterInchAnswer,
  checkTimeAnswer,
  elapsedMinutesBetween,
  formatQuarterInches,
  formatTime,
  generateG3Unit6SprintProblem,
  LINE_PLOT_DATASETS,
  MEASURE_SCALES,
  parseQuarterInchInput,
  parseSeparateQuarterInputs,
  quarterInchesToMixed,
  solveElapsedTime,
  TIME_PRESETS,
  validateClockTime,
  VOLUME_MASS_PRESETS,
} from './g3MeasurementTime.ts';
import { buildG3MeasurementTimeWorksheet } from '../units/g3-measurement-time/worksheet.ts';

describe('g3MeasurementTime — Time & Elapsed Time (3.MD.A.1)', () => {
  it('validates and formats 12-hour clock times cleanly', () => {
    expect(validateClockTime(12, 0).valid).toBe(true);
    expect(validateClockTime(1, 59).valid).toBe(true);
    expect(validateClockTime(0, 15).valid).toBe(false);
    expect(validateClockTime(13, 15).valid).toBe(false);
    expect(validateClockTime(2, 60).valid).toBe(false);

    expect(formatTime(3, 5)).toBe('3:05');
    expect(formatTime(12, 0)).toBe('12:00');
    expect(formatTime(11, 59)).toBe('11:59');
  });

  it('adds minutes cleanly and wraps around 12:00', () => {
    expect(addMinutes(11, 50, 25)).toEqual({ hour: 12, minute: 15 });
    expect(addMinutes(12, 40, 45)).toEqual({ hour: 1, minute: 25 });
    expect(addMinutes(12, 0, 60)).toEqual({ hour: 1, minute: 0 });
    expect(addMinutes(2, 45, 35)).toEqual({ hour: 3, minute: 20 });
    expect(addMinutes(10, 15, 180)).toEqual({ hour: 1, minute: 15 });
  });

  it('computes forward elapsedMinutesBetween accurately', () => {
    expect(elapsedMinutesBetween(2, 45, 3, 20)).toBe(35);
    expect(elapsedMinutesBetween(11, 50, 12, 15)).toBe(25);
    expect(elapsedMinutesBetween(12, 40, 1, 25)).toBe(45);
    expect(elapsedMinutesBetween(4, 25, 5, 10)).toBe(45);
    expect(elapsedMinutesBetween(9, 17, 10, 5)).toBe(48);
  });

  it('solves multi-jump elapsed time steps whose sum equals total elapsed minutes', () => {
    for (const preset of TIME_PRESETS) {
      const sol = solveElapsedTime(preset.startHour, preset.startMinute, preset.elapsedMinutes);
      expect(sol.valid).toBe(true);
      expect(sol.steps.length).toBeGreaterThanOrEqual(2);

      const jumpSum = sol.steps.reduce((acc, s) => acc + s.deltaMinutes, 0);
      expect(jumpSum).toBe(preset.elapsedMinutes);
      expect(sol.steps[sol.steps.length - 1].cumulativeMinutes).toBe(preset.elapsedMinutes);
      expect(sol.steps[sol.steps.length - 1].toTime).toEqual(sol.end);
      expect(sol.end).toEqual(addMinutes(preset.startHour, preset.startMinute, preset.elapsedMinutes));
    }

    // Also test a 3-hour boundary case with non-multiple-of-10 minute
    const tricky = solveElapsedTime(9, 17, 148);
    expect(tricky.valid).toBe(true);
    expect(tricky.steps.reduce((acc, s) => acc + s.deltaMinutes, 0)).toBe(148);
    expect(tricky.end).toEqual({ hour: 11, minute: 45 });
  });

  it('rejects out-of-range elapsed time inputs', () => {
    expect(solveElapsedTime(13, 0, 20).valid).toBe(false);
    expect(solveElapsedTime(3, 60, 20).valid).toBe(false);
    expect(solveElapsedTime(3, 15, 0).valid).toBe(false);
    expect(solveElapsedTime(3, 15, 181).valid).toBe(false);
  });

  it('diagnoses 100-minute hour trap, hour>12 trap, and hand-swap misconceptions', () => {
    const trap100 = checkTimeAnswer({ hour: 3, minute: 15 }, '2', '75');
    expect(trap100.ok).toBe(false);
    expect(trap100.kind).toBe('misconception');
    expect(trap100.message).toMatch(/60-minute/i);

    const trapOver12 = checkTimeAnswer({ hour: 1, minute: 15 }, '13', '15');
    expect(trapOver12.ok).toBe(false);
    expect(trapOver12.kind).toBe('misconception');
    expect(trapOver12.message).toMatch(/12-hour clock/i);

    const swapTrap = checkTimeAnswer({ hour: 3, minute: 30 }, '6', '15', { isClockRead: true });
    expect(swapTrap.ok).toBe(false);
    expect(swapTrap.kind).toBe('misconception');
    expect(swapTrap.message).toMatch(/SHORT.*LONG/i);

    const digitSubTrap = checkElapsedMinutesAnswer({ hour: 4, minute: 25 }, { hour: 5, minute: 10 }, 45, '85');
    expect(digitSubTrap.ok).toBe(false);
    expect(digitSubTrap.kind).toBe('misconception');
    expect(digitSubTrap.message).toMatch(/60 minutes/i);

    expect(checkTimeAnswer({ hour: 12, minute: 15 }, '12', '15').ok).toBe(true);
    expect(checkElapsedMinutesAnswer({ hour: 4, minute: 25 }, { hour: 5, minute: 10 }, 45, '45').ok).toBe(true);
  });

  it('rejects alphanumeric garbage and non-digit inputs strictly (P0-2)', () => {
    expect(checkTimeAnswer({ hour: 3, minute: 25 }, '3abc', '25')).toMatchObject({
      ok: false,
      kind: 'invalid',
    });
    expect(checkTimeAnswer({ hour: 3, minute: 25 }, '3', '25abc')).toMatchObject({
      ok: false,
      kind: 'invalid',
    });
    expect(checkTimeAnswer({ hour: 3, minute: 25 }, '-3', '25')).toMatchObject({
      ok: false,
      kind: 'invalid',
    });

    expect(checkElapsedMinutesAnswer({ hour: 2, minute: 0 }, { hour: 2, minute: 25 }, 25, '25abc')).toMatchObject({
      ok: false,
      kind: 'invalid',
    });
    expect(checkElapsedMinutesAnswer({ hour: 2, minute: 0 }, { hour: 2, minute: 25 }, 25, '25.5')).toMatchObject({
      ok: false,
      kind: 'invalid',
    });

    expect(parseSeparateQuarterInputs('2abc', '3', '4').valid).toBe(false);
    expect(parseSeparateQuarterInputs('2', '3abc', '4').valid).toBe(false);
    expect(parseSeparateQuarterInputs('2', '3', '4abc').valid).toBe(false);
    expect(checkQuarterInchAnswer(11, '2abc', '3', '4')).toMatchObject({
      ok: false,
      kind: 'invalid',
    });

    expect(checkMeasureAnswer(650, 'mL', '650abc', { op: 'read', valueA: 650 })).toMatchObject({
      ok: false,
      kind: 'invalid',
    });
    expect(checkMeasureAnswer(650, 'mL', '-650', { op: 'read', valueA: 650 })).toMatchObject({
      ok: false,
      kind: 'invalid',
    });
  });
});

describe('g3MeasurementTime — Ruler & Line Plots (3.MD.B.4)', () => {
  it('formats exact quarter-inches as simplified mixed numbers', () => {
    expect(formatQuarterInches(0)).toBe('0');
    expect(formatQuarterInches(1)).toBe('1/4');
    expect(formatQuarterInches(2)).toBe('1/2');
    expect(formatQuarterInches(3)).toBe('3/4');
    expect(formatQuarterInches(4)).toBe('1');
    expect(formatQuarterInches(10)).toBe('2 1/2');
    expect(formatQuarterInches(11)).toBe('2 3/4');
    expect(formatQuarterInches(20)).toBe('5');

    expect(quarterInchesToMixed(10)).toEqual({ whole: 2, num: 1, den: 2 });
    expect(quarterInchesToMixed(11)).toEqual({ whole: 2, num: 3, den: 4 });
    expect(quarterInchesToMixed(8)).toEqual({ whole: 2, num: 0, den: 1 });
  });

  it('parses equivalent quarter-inch strings using exact integer math', () => {
    expect(parseQuarterInchInput('2 3/4')).toBe(11);
    expect(parseQuarterInchInput('2 1/2')).toBe(10);
    expect(parseQuarterInchInput('2 2/4')).toBe(10);
    expect(parseQuarterInchInput('11/4')).toBe(11);
    expect(parseQuarterInchInput('3')).toBe(12);
    expect(parseQuarterInchInput('1/4')).toBe(1);
    expect(parseQuarterInchInput('1/3')).toBeNull();
    expect(parseQuarterInchInput('')).toBeNull();
  });

  it('parses separate whole/num/den touch keypad inputs accurately', () => {
    expect(parseSeparateQuarterInputs('2', '3', '4')).toEqual({ valid: true, quarters: 11 });
    expect(parseSeparateQuarterInputs('2', '1', '2')).toEqual({ valid: true, quarters: 10 });
    expect(parseSeparateQuarterInputs('2', '2', '4')).toEqual({ valid: true, quarters: 10 });
    expect(parseSeparateQuarterInputs('3', '', '')).toEqual({ valid: true, quarters: 12 });
    expect(parseSeparateQuarterInputs('', '3', '4')).toEqual({ valid: true, quarters: 3 });
    expect(parseSeparateQuarterInputs('2', '1', '3').valid).toBe(false);
    expect(parseSeparateQuarterInputs('', '', '').valid).toBe(false);
  });

  it('analyzes line plot datasets with exact integer counts, mode, range, and total', () => {
    const ds = LINE_PLOT_DATASETS[0]; // [9, 10, 10, 11, 11, 11, 12, 14, 15]
    const analysis = analyzeLinePlot(ds.quarters);
    expect(analysis.totalCount).toBe(9);
    expect(analysis.mostCommon).toBe(11);
    expect(analysis.mostCommonQuarters).toEqual([11]);
    expect(analysis.minQuarters).toBe(9);
    expect(analysis.maxQuarters).toBe(15);
    expect(analysis.rangeQuarters).toBe(6); // 1 1/2 inches
    expect(analysis.totalQuarters).toBe(103);
  });

  it('diagnoses ruler start-at-1, missing whole, and 1/2 vs 1/4 misconceptions', () => {
    // Expected 2 3/4 (11 quarters), student answered 3 3/4 (started counting at 1)
    const startAtOne = checkQuarterInchAnswer(11, '3', '3', '4', { isRuler: true });
    expect(startAtOne.ok).toBe(false);
    expect(startAtOne.kind).toBe('misconception');
    expect(startAtOne.message).toMatch(/0 mark/i);

    // Forgot whole number 2
    const forgotWhole = checkQuarterInchAnswer(11, '', '3', '4', { isRuler: true });
    expect(forgotWhole.ok).toBe(false);
    expect(forgotWhole.kind).toBe('misconception');
    expect(forgotWhole.message).toMatch(/whole inches/i);

    // Confused 1/2 with 1/4 on 2 1/2
    const halfQuarter = checkQuarterInchAnswer(10, '2', '1', '4', { isRuler: true });
    expect(halfQuarter.ok).toBe(false);
    expect(halfQuarter.kind).toBe('misconception');
    expect(halfQuarter.message).toMatch(/4 equal fourths/i);

    // Accepts equivalent 2 2/4 for 2 1/2
    expect(checkQuarterInchAnswer(10, '2', '2', '4', { isRuler: true }).ok).toBe(true);
  });
});

describe('g3MeasurementTime — Liquid Volume & Mass (3.MD.A.2)', () => {
  it('provides step breakdowns for all curated presets', () => {
    expect(MEASURE_SCALES.mL.minorStep).toBe(50);
    expect(MEASURE_SCALES.kg.max).toBe(20);
    for (const preset of VOLUME_MASS_PRESETS) {
      const steps = buildMeasureSteps(preset);
      expect(steps).toHaveLength(3);
    }
  });

  it('diagnoses scale interval misreads and wrong operations', () => {
    // 650 mL: majorBelow = 600, 1 tick of 50 mL above. Answering 601 or 610 = interval misconception
    const tick1Trap = checkMeasureAnswer(650, 'mL', '601', { op: 'read', valueA: 650 });
    expect(tick1Trap.ok).toBe(false);
    expect(tick1Trap.kind).toBe('misconception');
    expect(tick1Trap.message).toMatch(/50 mL/);

    const wrongSub = checkMeasureAnswer(450, 'g', '1150', { op: 'sub', valueA: 800, valueB: 350 });
    expect(wrongSub.ok).toBe(false);
    expect(wrongSub.kind).toBe('misconception');
    expect(wrongSub.message).toMatch(/subtract/i);

    const wrongDiv = checkMeasureAnswer(6, 'kg', '54', { op: 'div', valueA: 18, valueB: 3 });
    expect(wrongDiv.ok).toBe(false);
    expect(wrongDiv.kind).toBe('misconception');
    expect(wrongDiv.message).toMatch(/divide/i);

    expect(checkMeasureAnswer(650, 'mL', '650', { op: 'read', valueA: 650 }).ok).toBe(true);
  });
});

describe('g3MeasurementTime — Sprint Problem Generator', () => {
  it('generates valid, bounded sprint problems across all three tabs', () => {
    const tabs = ['time', 'ruler-plot', 'volume-mass'] as const;
    for (const tab of tabs) {
      for (let i = 0; i < 15; i += 1) {
        const p = generateG3Unit6SprintProblem(tab);
        expect(p.tab).toBe(tab);
        expect(p.prompt.trim().length).toBeGreaterThan(0);

        if (p.tab === 'time') {
          expect(p.startHour).toBeGreaterThanOrEqual(1);
          expect(p.startHour).toBeLessThanOrEqual(12);
          if (p.kind === 'elapsed-minutes') {
            expect(p.expectedMinutes).toBeGreaterThan(0);
            expect(p.expectedMinutes).toBeLessThanOrEqual(180);
          } else {
            expect(p.expectedTime.hour).toBeGreaterThanOrEqual(1);
            expect(p.expectedTime.hour).toBeLessThanOrEqual(12);
            expect(p.expectedTime.minute).toBeGreaterThanOrEqual(0);
            expect(p.expectedTime.minute).toBeLessThanOrEqual(59);
          }
        } else if (p.tab === 'ruler-plot') {
          if (p.kind === 'read-ruler') {
            expect(p.quarters).toBeGreaterThanOrEqual(1);
            expect(p.quarters).toBeLessThanOrEqual(20);
          } else {
            expect(p.dataset.quarters.length).toBeGreaterThanOrEqual(6);
          }
        } else {
          expect(p.expected).toBeGreaterThan(0);
        }
      }
    }

    for (const filter of [undefined, 'time', 'ruler-plot', 'volume-mass'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 10; i += 1) {
        const p = generateG3Unit6SprintProblem(filter, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });
});

describe('buildG3MeasurementTimeWorksheet', () => {
  it('builds 6 varied problems covering clock, elapsed-line, ruler, line-plot, beaker, and scale', () => {
    const s1 = buildG3MeasurementTimeWorksheet();
    const s2 = buildG3MeasurementTimeWorksheet();

    expect(s1.problems.length).toBeGreaterThanOrEqual(6);
    expect(s1.problems.length).toBeLessThanOrEqual(8);
    expect(new Set(s1.problems.map((p) => p.prompt)).size).toBe(s1.problems.length);

    const variants = s1.problems.map((p) =>
      p.visual.kind === 'g3-measurement-time' ? p.visual.variant : null
    );
    expect(variants).toEqual(['clock', 'elapsed-line', 'ruler', 'line-plot', 'beaker', 'scale']);

    const plotProb = s1.problems[3];
    if (plotProb.visual.kind === 'g3-measurement-time') {
      expect(plotProb.visual.linePlotQuarters?.length).toBeGreaterThanOrEqual(6);
      expect(plotProb.visual.linePlotLabel).toBeTruthy();
    }

    const sig = (s: typeof s1) => s.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    let varied = sig(s1) !== sig(s2);
    if (!varied) {
      varied = sig(s1) !== sig(buildG3MeasurementTimeWorksheet());
    }
    expect(varied).toBe(true);
  });

  it('pluralizes 1 whole inch vs N whole inches and describes 1,000 mL beaker intervals accurately', () => {
    const forgotOneWhole = checkQuarterInchAnswer(7, '', '3', '4', { isRuler: true });
    expect(forgotOneWhole.ok).toBe(false);
    expect(forgotOneWhole.message).toContain('1 whole inch ');
    expect(forgotOneWhole.message).not.toContain('1 whole inches');

    const forgotTwoWhole = checkQuarterInchAnswer(11, '', '3', '4', { isRuler: true });
    expect(forgotTwoWhole.ok).toBe(false);
    expect(forgotTwoWhole.message).toContain('2 whole inches');

    // Verify 1,000 mL single-beaker worksheet stepsSummary matches 200 mL / 50 mL scale
    let sawSingleBeaker = false;
    for (let i = 0; i < 30; i++) {
      const ws = buildG3MeasurementTimeWorksheet();
      const beakerProb = ws.problems.find(
        (p) =>
          p.visual.kind === 'g3-measurement-time' &&
          p.visual.variant === 'beaker' &&
          p.visual.secondValue === undefined
      );
      if (beakerProb) {
        sawSingleBeaker = true;
        expect(beakerProb.stepsSummary).toContain('5 equal intervals of 200 mL (with 50 mL ticks)');
        expect(beakerProb.stepsSummary).not.toContain('4 equal sections of 250 mL');
      }
    }
    expect(sawSingleBeaker).toBe(true);
  });

  it('pluralizes hour/hours and minute/minutes cleanly in 100-minute trap diagnostics', () => {
    const trapOneRem = checkTimeAnswer({ hour: 3, minute: 1 }, '2', '61');
    expect(trapOneRem.ok).toBe(false);
    expect(trapOneRem.kind).toBe('misconception');
    expect(trapOneRem.message).toContain('+1 hour and keep 1 minute.');
    expect(trapOneRem.message).not.toMatch(/\b1 minutes\b/);

    const trapTwoHoursOneMin = checkTimeAnswer({ hour: 4, minute: 1 }, '2', '121');
    expect(trapTwoHoursOneMin.ok).toBe(false);
    expect(trapTwoHoursOneMin.kind).toBe('misconception');
    expect(trapTwoHoursOneMin.message).toContain('+2 hours and keep 1 minute.');
    expect(trapTwoHoursOneMin.message).not.toMatch(/\+2 hour\b/);
    expect(trapTwoHoursOneMin.message).not.toMatch(/\b1 minutes\b/);
  });
});
