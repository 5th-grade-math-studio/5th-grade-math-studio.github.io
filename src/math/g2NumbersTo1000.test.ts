import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { resolveWorksheetGrade } from '../components/worksheet/PrintWorksheetButton.tsx';
import { WorksheetPrintLayout } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { NumbersTo1000Studio } from '../units/g2-numbers-to-1000/NumbersTo1000Studio.tsx';
import { buildG2NumbersTo1000Worksheet } from '../units/g2-numbers-to-1000/worksheet.ts';
import {
  COMPARE_1000_PRESETS,
  PLACE_VALUE_1000_PRESETS,
  SKIP_COUNT_PRESETS,
  buildCompare1000DemoSteps,
  buildPlaceValue1000DemoSteps,
  buildSkipCountDemoSteps,
  buildSkipCountSequence,
  compareNumbersTo1000,
  decomposeNumberTo1000,
  formatPluralUnit,
  generateG2Unit5SprintProblem,
  getCompare1000Feedback,
  getG2Unit5SprintKey,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
  validateNumberTo1000,
} from './g2NumbersTo1000.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('g2NumbersTo1000 math engine', () => {
  it('validates 0..1000 bounds and rejects invalid values', () => {
    expect(validateNumberTo1000(0).valid).toBe(true);
    expect(validateNumberTo1000(1000).valid).toBe(true);
    expect(validateNumberTo1000(-1).valid).toBe(false);
    expect(validateNumberTo1000(1001).valid).toBe(false);
    expect(validateNumberTo1000(34.5).valid).toBe(false);
  });

  it('decomposes 3-digit numbers and 1,000 with exact pluralization and zero placeholders', () => {
    expect(formatPluralUnit(1, 'hundred', 'hundreds')).toBe('1 hundred');
    expect(formatPluralUnit(3, 'hundred', 'hundreds')).toBe('3 hundreds');

    const d407 = decomposeNumberTo1000(407);
    expect(d407.hundreds).toBe(4);
    expect(d407.tens).toBe(0);
    expect(d407.ones).toBe(7);
    expect(d407.expandedForm).toBe('400 + 7');
    expect(d407.wordForm).toBe('four hundred seven');
    expect(d407.unitForm).toBe('4 hundreds, 7 ones');

    const d111 = decomposeNumberTo1000(111);
    expect(d111.unitForm).toBe('1 hundred, 1 ten, 1 one');

    const d1000 = decomposeNumberTo1000(1000);
    expect(d1000.thousands).toBe(1);
    expect(d1000.displayHundreds).toBe(10);
    expect(d1000.expandedForm).toBe('1,000');
    expect(d1000.wordForm).toBe('one thousand');
  });

  it('builds skip-count sequences up and down across century rollovers', () => {
    const up10 = buildSkipCountSequence(285, 10, 5, 'up');
    expect(up10.values).toEqual([285, 295, 305, 315, 325]);
    expect(up10.jumps).toEqual([10, 10, 10, 10]);

    const down100 = buildSkipCountSequence(640, 100, 5, 'down');
    expect(down100.values).toEqual([640, 540, 440, 340, 240]);

    const steps = buildSkipCountDemoSteps(up10);
    expect(steps).toHaveLength(5);
    expect(steps[steps.length - 1].revealEnd).toBe(true);
  });

  it('compares numbers to 1,000 and builds matching demo steps', () => {
    expect(compareNumbersTo1000(312, 289).symbol).toBe('>');
    expect(compareNumbersTo1000(439, 462).symbol).toBe('<');
    expect(compareNumbersTo1000(605, 605).symbol).toBe('=');

    const stepsSameHundreds = buildCompare1000DemoSteps(439, 462);
    expect(stepsSameHundreds.some((s) => s.focusPlace === 'tens')).toBe(true);
    expect(stepsSameHundreds[stepsSameHundreds.length - 1].revealSymbol).toBe(true);

    const pvSteps = buildPlaceValue1000DemoSteps(407);
    expect(pvSteps).toHaveLength(4);
    expect(pvSteps[3].revealTotal).toBe(true);
  });

  it('diagnoses place-value, skip-count, and comparison misconceptions without leaking answers', () => {
    const zeroDrop = getPlaceValue1000Feedback('47', 407, 'value');
    expect(zeroDrop.ok).toBe(false);
    expect(zeroDrop.kind).toBe('zero-placeholder-dropped');
    expect(zeroDrop.message).not.toContain('407');

    const digitVsVal = getPlaceValue1000Feedback('4', 400, 'digit-value');
    expect(digitVsVal.ok).toBe(false);
    expect(digitVsVal.kind).toBe('digit-vs-value');
    expect(digitVsVal.message).not.toContain('400');

    const cmpTrap = getCompare1000Feedback('<', 312, 289);
    expect(cmpTrap.ok).toBe(false);
    expect(cmpTrap.kind).toBe('ones-over-hundreds');

    const skipTrap = getSkipCountFeedback('205', [285, 295, 305, 315, 325], 2, 10);
    expect(skipTrap.ok).toBe(false);
    expect(skipTrap.kind).toBe('century-rollover');
    expect(skipTrap.message).not.toContain('305');
  });

  it('generates valid non-repeating Sprint problems deterministically across all tabs', () => {
    const rng = makeSeededRng(202605);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit5SprintProblem('all', rng, prevKey);
      const key = getG2Unit5SprintKey(p);
      expect(key).not.toBe(prevKey);
      prevKey = key;
      expect(p.prompt.length).toBeGreaterThan(0);
      expect(p.answer.length).toBeGreaterThan(0);
    }
    expect(PLACE_VALUE_1000_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(SKIP_COUNT_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(COMPARE_1000_PRESETS.length).toBeGreaterThanOrEqual(4);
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
    const s1 = buildG2NumbersTo1000Worksheet();
    const s2 = buildG2NumbersTo1000Worksheet();
    expect(resolveWorksheetGrade(s1)).toBe(2);
    expect(s1.problems.length).toBeGreaterThanOrEqual(6);
    expect(s1.problems.length).toBeLessThanOrEqual(8);
    expect(new Set(s1.problems.map((p) => p.prompt)).size).toBe(s1.problems.length);
    for (const p of s1.problems) {
      expect(k2Kinds.has(p.visual.kind)).toBe(true);
      if (p.visual.kind === 'base-ten-chart') expect(p.visual.hideTotal).toBe(true);
      if (p.visual.kind === 'open-number-line') expect(p.visual.hideEnd).toBe(true);
    }
    const sig = (s: typeof s1) => s.problems.map((p) => `${p.prompt}::${p.answer}`).join('|');
    expect(sig(s1) !== sig(s2) || sig(s1) !== sig(buildG2NumbersTo1000Worksheet())).toBe(true);
    const html = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec: s1 }));
    expect(html).toContain('Teacher Answer Key');

    for (const mode of ['explore', 'demo', 'guided', 'sprint'] as const) {
      const studioHtml = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(NumbersTo1000Studio, { params: { mode }, updateParams: () => {} })
        )
      );
      expect(studioHtml).toContain('Place Value to 1,000');
    }
  });

  it('renders 1000 accurately with 10 hundreds and Total: 1000 (never Total: 900)', () => {
    const html1000 = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(NumbersTo1000Studio, {
          params: { mode: 'explore', tab: 'place-value', n: '1000' },
          updateParams: () => {},
        })
      )
    );
    expect(html1000).toContain('Total: 1000');
    expect(html1000).not.toContain('Total: 900');
    expect(html1000).toContain('<span>Hundreds</span><span class="tabular-nums">10</span>');
  });
});
