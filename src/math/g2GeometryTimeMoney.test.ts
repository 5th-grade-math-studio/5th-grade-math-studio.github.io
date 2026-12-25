import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { resolveWorksheetGrade } from '../components/worksheet/PrintWorksheetButton.tsx';
import { WorksheetPrintLayout } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { GeometryTimeMoneyStudio } from '../units/g2-geometry-time-money/GeometryTimeMoneyStudio.tsx';
import { buildG2GeometryTimeMoneyWorksheet } from '../units/g2-geometry-time-money/worksheet.ts';
import {
  EQUAL_SHARES_PRESETS,
  G2_SHAPES,
  MONEY_PRESETS,
  TIME_5MIN_PRESETS,
  buildMoneyDemoSteps,
  buildShapesSharesDemoSteps,
  buildTime5MinDemoSteps,
  computeMoneyTotalCents,
  formatCentsAsDollarsOrCents,
  formatCoinLabel,
  formatTime5Min,
  generateG2Unit6SprintProblem,
  getEqualSharesFeedback,
  getG2Unit6SprintKey,
  getMoneyFeedback,
  getTime5MinFeedback,
  parseMoneyCentsInput,
  parseTime5MinInput,
} from './g2GeometryTimeMoney.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('g2GeometryTimeMoney math engine', () => {
  it('formats and parses 5-minute clock times accurately', () => {
    expect(formatTime5Min(8, 5)).toBe('8:05');
    expect(formatTime5Min(12, 45)).toBe('12:45');
    expect(parseTime5MinInput('8:05')).toEqual({ hour: 8, minute: 5 });
    expect(parseTime5MinInput('10:35 a.m.')).toEqual({ hour: 10, minute: 35 });
    expect(parseTime5MinInput('13:00')).toBeNull();
    expect(parseTime5MinInput('abc')).toBeNull();

    const steps = buildTime5MinDemoSteps(10, 35, 'a.m.');
    expect(steps).toHaveLength(3);
    expect(steps[2].revealDigital).toBe(true);
  });

  it('computes, formats, and parses US coins and dollar bills up to $5.00', () => {
    expect(formatCoinLabel('penny', 1)).toBe('1 penny');
    expect(formatCoinLabel('penny', 3)).toBe('3 pennies');

    const cents67 = computeMoneyTotalCents(['quarter', 'quarter', 'dime', 'nickel', 'penny', 'penny']);
    expect(cents67).toBe(67);
    expect(formatCentsAsDollarsOrCents(cents67)).toBe('67¢');

    const cents135 = computeMoneyTotalCents(['quarter', 'dime'], [1]);
    expect(cents135).toBe(135);
    expect(formatCentsAsDollarsOrCents(cents135)).toBe('$1.35');

    expect(parseMoneyCentsInput('67¢')).toBe(67);
    expect(parseMoneyCentsInput('$1.35')).toBe(135);
    expect(parseMoneyCentsInput('135')).toBe(135);
    expect(parseMoneyCentsInput('$2')).toBe(200);
    expect(parseMoneyCentsInput('-5')).toBeNull();

    const mSteps = buildMoneyDemoSteps(['quarter', 'dime'], [1]);
    expect(mSteps).toHaveLength(3);
    expect(mSteps[2].revealTotal).toBe(true);
  });

  it('diagnoses clock, money, and equal-share misconceptions without leaking answers', () => {
    const minTrap = getTime5MinFeedback('10:07', 10, 35);
    expect(minTrap.ok).toBe(false);
    expect(minTrap.kind).toBe('minute-numeral-trap');
    expect(minTrap.message).not.toContain('10:35');

    const betweenTrap = getTime5MinFeedback('11:35', 10, 35);
    expect(betweenTrap.ok).toBe(false);
    expect(betweenTrap.kind).toBe('hour-hand-between');
    expect(betweenTrap.message).not.toContain('10:35');

    const coinCountTrap = getMoneyFeedback('3', ['quarter', 'dime'], [1]);
    expect(coinCountTrap.ok).toBe(false);
    expect(coinCountTrap.kind).toBe('counted-items-not-value');
    expect(coinCountTrap.message).not.toContain('135');

    const billTrap = getMoneyFeedback('35', ['quarter', 'dime'], [1]);
    expect(billTrap.ok).toBe(false);
    expect(billTrap.kind).toBe('forgot-bills');

    expect(getEqualSharesFeedback('thirds', 'thirds', 3).ok).toBe(true);
    expect(getEqualSharesFeedback('quarters', 'fourths', 4).ok).toBe(true);
    const badShare = getEqualSharesFeedback('halves', 'thirds', 3);
    expect(badShare.ok).toBe(false);
    expect(badShare.kind).toBe('wrong-share-name');

    const ssSteps = buildShapesSharesDemoSteps('rectangle', 3, 2);
    expect(ssSteps).toHaveLength(3);
    expect(ssSteps[2].revealFraction).toBe(true);
  });

  it('generates deterministic non-repeating Sprint problems across all tabs', () => {
    const rng = makeSeededRng(202606);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit6SprintProblem('all', rng, prevKey);
      const key = getG2Unit6SprintKey(p);
      expect(key).not.toBe(prevKey);
      prevKey = key;
      expect(p.prompt.length).toBeGreaterThan(0);
      expect(p.answer.length).toBeGreaterThan(0);
    }
    expect(TIME_5MIN_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(MONEY_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(G2_SHAPES.length).toBeGreaterThanOrEqual(5);
    expect(EQUAL_SHARES_PRESETS.length).toBeGreaterThanOrEqual(3);
  });

  it('builds non-spoiling varied K2 worksheets and renders all 4 studio modes cleanly', () => {
    const k2Kinds = new Set([
      'ten-frame',
      'number-bond',
      'base-ten-chart',
      'open-number-line',
      'coin-tray',
      'clock-face',
      'ruler-measure',
    ]);
    const s1 = buildG2GeometryTimeMoneyWorksheet();
    const s2 = buildG2GeometryTimeMoneyWorksheet();
    expect(resolveWorksheetGrade(s1)).toBe(2);
    expect(s1.problems.length).toBeGreaterThanOrEqual(6);
    expect(s1.problems.length).toBeLessThanOrEqual(8);
    expect(new Set(s1.problems.map((p) => p.prompt)).size).toBe(s1.problems.length);
    for (const p of s1.problems) {
      expect(k2Kinds.has(p.visual.kind)).toBe(true);
      if (p.visual.kind === 'clock-face') expect(p.visual.hideDigital).toBe(true);
      if (p.visual.kind === 'coin-tray') expect(p.visual.hideTotal).toBe(true);
    }
    const sig = (s: typeof s1) => s.problems.map((p) => `${p.prompt}::${p.answer}`).join('|');
    expect(sig(s1) !== sig(s2) || sig(s1) !== sig(buildG2GeometryTimeMoneyWorksheet())).toBe(true);
    const html = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec: s1 }));
    expect(html).toContain('Teacher Answer Key');

    for (const mode of ['explore', 'demo', 'guided', 'sprint'] as const) {
      const studioHtml = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(GeometryTimeMoneyStudio, { params: { mode }, updateParams: () => {} })
        )
      );
      expect(studioHtml).toContain('Shapes, Time &amp; Money');
    }
  });
});
