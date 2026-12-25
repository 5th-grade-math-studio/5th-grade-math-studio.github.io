import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { resolveWorksheetGrade } from '../components/worksheet/PrintWorksheetButton.tsx';
import { WorksheetPrintLayout } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { AddSub1000ArraysStudio } from '../units/g2-add-sub-1000-arrays/AddSub1000ArraysStudio.tsx';
import { buildG2AddSub1000ArraysWorksheet } from '../units/g2-add-sub-1000-arrays/worksheet.ts';
import {
  ADD_SUB_1000_PRESETS,
  ARRAY_25_PRESETS,
  analyzeOddEven,
  buildArray25DemoSteps,
  buildOddEvenDemoSteps,
  generateG2Unit7SprintProblem,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getG2Unit7SprintKey,
  getOddEvenFeedback,
  solveArray25,
  solveG2AddSub1000,
  validateAddSub1000,
} from './g2AddSub1000Arrays.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('g2AddSub1000Arrays math engine', () => {
  it('validates 3-digit addition/subtraction bounds within 1,000', () => {
    expect(validateAddSub1000('add', 348, 276).valid).toBe(true);
    expect(validateAddSub1000('add', 600, 450).valid).toBe(false);
    expect(validateAddSub1000('sub', 500, 264).valid).toBe(true);
    expect(validateAddSub1000('sub', 200, 300).valid).toBe(false);
  });

  it('solves 3-digit add and sub with concrete regrouping and across-zero borrowing', () => {
    const addSol = solveG2AddSub1000('add', 348, 276);
    expect(addSol.result).toBe(624);
    expect(addSol.hasRegrouping).toBe(true);
    expect(addSol.steps).toHaveLength(3);
    expect(addSol.steps.map((s) => s.expectedInput)).toEqual([4, 2, 6]);

    const subSol = solveG2AddSub1000('sub', 500, 264);
    expect(subSol.result).toBe(236);
    expect(subSol.hasRegrouping).toBe(true);
    expect(subSol.steps.map((s) => s.expectedInput)).toEqual([6, 3, 2]);
  });

  it('analyzes odd/even numbers up to 20 and 5x5 arrays with repeated addition', () => {
    const even14 = analyzeOddEven(14);
    expect(even14.isEven).toBe(true);
    expect(even14.pairsCount).toBe(7);
    expect(even14.leftover).toBe(0);
    expect(even14.doublesEquation).toBe('7 + 7 = 14');

    const odd15 = analyzeOddEven(15);
    expect(odd15.isEven).toBe(false);
    expect(odd15.pairsCount).toBe(7);
    expect(odd15.leftover).toBe(1);
    expect(odd15.doublesEquation).toBe('7 + 7 + 1 = 15');

    const oeSteps = buildOddEvenDemoSteps(15);
    expect(oeSteps).toHaveLength(3);
    expect(oeSteps[2].revealParity).toBe(true);

    const arr = solveArray25(3, 4);
    expect(arr.total).toBe(12);
    expect(arr.rowAddition).toBe('4 + 4 + 4 = 12');
    expect(arr.colAddition).toBe('3 + 3 + 3 + 3 = 12');
    const arrSteps = buildArray25DemoSteps(3, 4);
    expect(arrSteps).toHaveLength(3);
    expect(arrSteps[2].revealTotal).toBe(true);
  });

  it('diagnoses regrouping, parity, and array misconceptions without leaking answers', () => {
    const addSol = solveG2AddSub1000('add', 348, 276);
    const forgotCarry = getG2AddSub1000Feedback('614', addSol);
    expect(forgotCarry.ok).toBe(false);
    expect(forgotCarry.kind).toBe('forgot-carry-ten');
    expect(forgotCarry.message).not.toContain('624');

    const subSol = solveG2AddSub1000('sub', 500, 264);
    const upsideDown = getG2AddSub1000Feedback('364', subSol);
    expect(upsideDown.ok).toBe(false);
    expect(upsideDown.kind).toBe('upside-down-sub');
    expect(upsideDown.message).not.toContain('236');

    const zeroTrap = getG2AddSub1000Feedback('246', subSol);
    expect(zeroTrap.ok).toBe(false);
    expect(zeroTrap.kind).toBe('zero-borrowing-trap');

    const oeFb = getOddEvenFeedback('Even', 15);
    expect(oeFb.ok).toBe(false);
    expect(oeFb.message).not.toContain('Odd');

    const arrFb = getArray25Feedback('7', 3, 4);
    expect(arrFb.ok).toBe(false);
    expect(arrFb.kind).toBe('added-rows-and-cols');
    expect(arrFb.message).not.toContain('12');
  });

  it('generates deterministic non-repeating Sprint problems across all tabs', () => {
    const rng = makeSeededRng(202607);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit7SprintProblem('all', rng, prevKey);
      const key = getG2Unit7SprintKey(p);
      expect(key).not.toBe(prevKey);
      prevKey = key;
      expect(p.prompt.length).toBeGreaterThan(0);
      expect(p.answer.length).toBeGreaterThan(0);
    }
    expect(ADD_SUB_1000_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(ARRAY_25_PRESETS.length).toBeGreaterThanOrEqual(4);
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
      'g3-add-sub-1000',
    ]);
    const s1 = buildG2AddSub1000ArraysWorksheet();
    const s2 = buildG2AddSub1000ArraysWorksheet();
    expect(resolveWorksheetGrade(s1)).toBe(2);
    expect(s1.problems.length).toBeGreaterThanOrEqual(6);
    expect(s1.problems.length).toBeLessThanOrEqual(8);
    expect(new Set(s1.problems.map((p) => p.prompt)).size).toBe(s1.problems.length);
    for (const p of s1.problems) {
      expect(k2Kinds.has(p.visual.kind)).toBe(true);
      if (p.visual.kind === 'base-ten-chart') expect(p.visual.hideTotal).toBe(true);
      if (p.visual.kind === 'ten-frame') expect(p.visual.hideCount).toBe(true);
      if (p.visual.kind === 'open-number-line') expect(p.visual.hideEnd).toBe(true);
    }
    const sig = (s: typeof s1) => s.problems.map((p) => `${p.prompt}::${p.answer}`).join('|');
    expect(sig(s1) !== sig(s2) || sig(s1) !== sig(buildG2AddSub1000ArraysWorksheet())).toBe(true);
    const html = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec: s1 }));
    expect(html).toContain('Teacher Answer Key');

    for (const mode of ['explore', 'demo', 'guided', 'sprint'] as const) {
      const studioHtml = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(AddSub1000ArraysStudio, { params: { mode }, updateParams: () => {} })
        )
      );
      expect(studioHtml).toContain('Add &amp; Subtract Within 1,000 &amp; Equal Groups');
    }
  });

  it('renders 500 + 500 as Total: 1000 and keeps subtraction unbundling cues free of bundle copy', () => {
    const add1000Html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AddSub1000ArraysStudio, {
          params: { mode: 'explore', tab: 'add-sub-1000', op: 'add', a: '500', b: '500' },
          updateParams: () => {},
        })
      )
    );
    expect(add1000Html).toContain('Total: 1000');
    expect(add1000Html).not.toContain('Total: 900');

    const subDemoHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AddSub1000ArraysStudio, {
          params: { mode: 'demo', tab: 'add-sub-1000', op: 'sub', a: '500', b: '264' },
          updateParams: () => {},
        })
      )
    );
    expect(subDemoHtml).not.toContain('10 ones can bundle into 1 ten!');

    const subExploreHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AddSub1000ArraysStudio, {
          params: { mode: 'explore', tab: 'add-sub-1000', op: 'sub', a: '342', b: '158' },
          updateParams: () => {},
        })
      )
    );
    expect(subExploreHtml).not.toContain('10 ones can bundle into 1 ten!');
  });
});
