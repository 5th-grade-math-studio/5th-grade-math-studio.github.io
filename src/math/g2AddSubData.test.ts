import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { AddSubDataStudio } from '../units/g2-add-sub-data/AddSubDataStudio.tsx';
import {
  GRAPH_DATASETS,
  WITHIN_20_PRESETS,
  buildGraphQuestion,
  buildWithin20DemoSteps,
  formatCounterWord,
  generateG2Unit1SprintProblem,
  getG2Unit1SprintKey,
  getUnscaledGraphFeedback,
  getWithin20Feedback,
  solveWithin20,
  splitToRekenrekRows,
  validateWithin20,
} from './g2AddSubData.ts';

function makeSeededRng(seed = 12345): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g2AddSubData math engine', () => {
  it('validates bounds and operation constraints accurately', () => {
    expect(validateWithin20('add', 8, 5)).toEqual({ valid: true });
    expect(validateWithin20('add', 15, 6).valid).toBe(false);
    expect(validateWithin20('sub', 6, 9).valid).toBe(false);
    expect(validateWithin20('missing-addend', 12, 8).valid).toBe(false);
    expect(validateWithin20('add', -1, 5).valid).toBe(false);
    expect(validateWithin20('add', 2.5, 5).valid).toBe(false);
  });

  it('solves all presets with Make-a-10 / Doubles decomposition and progressive demo steps', () => {
    for (const preset of WITHIN_20_PRESETS) {
      const sol = solveWithin20(preset.op, preset.a, preset.b);
      expect(sol.answer).toBeGreaterThanOrEqual(0);
      expect(sol.answer).toBeLessThanOrEqual(20);
      expect(sol.rekenrekRows[0] + sol.rekenrekRows[1]).toBe(
        preset.op === 'add' ? Math.min(10, preset.a) + Math.min(10, preset.b) : preset.op === 'sub' ? sol.answer : Math.min(10, preset.a) + Math.min(10, sol.answer)
      );

      const steps = buildWithin20DemoSteps(sol);
      expect(steps).toHaveLength(4);
      expect(steps[0].revealAnswer).toBe(false);
      expect(steps[3].revealAnswer).toBe(true);
    }

    const make10 = solveWithin20('add', 8, 5);
    expect(make10.answer).toBe(13);
    expect(make10.strategyLabel).toBe('Make a 10');
    expect(make10.makeTenPlan.toTen).toBe(2);
    expect(make10.makeTenPlan.rest).toBe(3);

    const dbl = solveWithin20('add', 7, 8);
    expect(dbl.answer).toBe(15);
    expect(dbl.strategyLabel).toBe('Doubles + 1');

    const sub = solveWithin20('sub', 14, 6);
    expect(sub.answer).toBe(8);
    expect(sub.strategyLabel).toBe('Get Back to 10');
    expect(sub.makeTenPlan.toTen).toBe(4);
    expect(sub.makeTenPlan.rest).toBe(2);

    const miss = solveWithin20('missing-addend', 9, 16);
    expect(miss.answer).toBe(7);
    expect(miss.strategyLabel).toBe('Bridge Through 10');
  });

  it('gives misconception-aware feedback without leaking expected answers', () => {
    const addSol = solveWithin20('add', 8, 5); // 13
    expect(getWithin20Feedback('13', addSol).ok).toBe(true);
    const wrongOpAdd = getWithin20Feedback('3', addSol);
    expect(wrongOpAdd.kind).toBe('wrong-operation');
    expect(wrongOpAdd.message).not.toContain('13');
    const missTenAdd = getWithin20Feedback('15', addSol);
    expect(missTenAdd.kind).toBe('missing-ten-trap');
    expect(missTenAdd.message).not.toContain('13');
    expect(getWithin20Feedback('12', addSol).kind).toBe('off-by-one');

    const subSol = solveWithin20('sub', 14, 6); // 8
    expect(getWithin20Feedback('8', subSol).ok).toBe(true);
    const wrongOpSub = getWithin20Feedback('20', subSol);
    expect(wrongOpSub.kind).toBe('wrong-operation');
    expect(wrongOpSub.message).not.toContain('8');
    const revSub = getWithin20Feedback('12', subSol); // 10 + (6 - 4) = 12
    expect(revSub.kind).toBe('reversed-sub');
    expect(revSub.message).not.toContain('8');

    const missSol = solveWithin20('missing-addend', 9, 16); // 7
    expect(getWithin20Feedback('7', missSol).ok).toBe(true);
    const missTrap = getWithin20Feedback('6', missSol);
    expect(missTrap.kind).toBe('missing-ten-trap');
    expect(missTrap.message).not.toContain('7');
  });

  it('builds unscaled graph questions and catches compare vs add misconceptions', () => {
    const ds = GRAPH_DATASETS[0]; // Apples 7, Bananas 4, Berries 9, Pears 3
    const moreQ = buildGraphQuestion(ds, 'how-many-more', 0, 1);
    expect(moreQ.answer).toBe(3);
    expect(getUnscaledGraphFeedback('3', moreQ).ok).toBe(true);
    const addTrap = getUnscaledGraphFeedback('11', moreQ);
    expect(addTrap.kind).toBe('wrong-operation');
    expect(addTrap.message).not.toContain('3');

    const singleCat = getUnscaledGraphFeedback('7', moreQ);
    expect(singleCat.kind).toBe('wrong-category');

    const totalQ = buildGraphQuestion(ds, 'total-two', 0, 1);
    expect(totalQ.answer).toBe(11);
    expect(getUnscaledGraphFeedback('3', totalQ).kind).toBe('wrong-operation');

    const mostQ = buildGraphQuestion(ds, 'most');
    expect(mostQ.answer).toBe(9);
    const fewestQ = buildGraphQuestion(ds, 'fewest');
    expect(fewestQ.answer).toBe(3);

    // Picture vs Bar specialized feedback across operation kinds
    const barDs = GRAPH_DATASETS[1]; // class-pets (bar)
    const picMore = buildGraphQuestion(ds, 'how-many-more', 0, 1); // 7 - 4 = 3
    const barMore = buildGraphQuestion(barDs, 'how-many-more', 0, 1); // 8 - 6 = 2

    expect(getUnscaledGraphFeedback('3', picMore).message).toContain('picture circle');
    expect(getUnscaledGraphFeedback('2', barMore).message).toContain('bar square');
    expect(getUnscaledGraphFeedback('7', picMore).message).toContain('rows');
    expect(getUnscaledGraphFeedback('8', barMore).message).toContain('bars');
    expect(getUnscaledGraphFeedback('2', picMore).message).toContain('picture circle');
    expect(getUnscaledGraphFeedback('1', barMore).message).toContain('bar step');

    for (const kind of ['most', 'fewest', 'how-many-more', 'how-many-fewer', 'total-two'] as const) {
      const pq = buildGraphQuestion(ds, kind, 0, 1);
      const bq = buildGraphQuestion(barDs, kind, 0, 1);
      const pWrong = getUnscaledGraphFeedback('99', pq).message;
      const bWrong = getUnscaledGraphFeedback('99', bq).message;
      expect(pWrong).toContain('picture circle');
      expect(bWrong).toContain('bar square');
      for (const msg of [pWrong, bWrong]) {
        expect(msg).not.toContain('symbol or bar square');
        expect(msg).not.toContain('bar step or picture circle');
        expect(msg).not.toContain('square or circle');
        expect(msg).not.toContain('check the operation');
      }
    }
  });

  it('formats singular/plural counter copy cleanly', () => {
    expect(formatCounterWord(1)).toBe('1 counter');
    expect(formatCounterWord(2)).toBe('2 counters');
    expect(formatCounterWord(0)).toBe('0 counters');
  });

  it('generates deterministic Sprint problems without consecutive duplicates', () => {
    const rng = makeSeededRng(42);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit1SprintProblem('all', rng, prevKey);
      const key = getG2Unit1SprintKey(p);
      if (prevKey) {
        expect(key).not.toBe(prevKey);
      }
      prevKey = key;
      if (p.kind === 'within-20') {
        expect(getWithin20Feedback(p.answer, p.solution).ok).toBe(true);
      } else {
        expect(getUnscaledGraphFeedback(p.answer, p.question).ok).toBe(true);
      }
    }

    const graphsOnly = generateG2Unit1SprintProblem('graphs', makeSeededRng(7));
    expect(graphsOnly.tab).toBe('graphs');
    const w20Only = generateG2Unit1SprintProblem('within-20', makeSeededRng(7));
    expect(w20Only.tab).toBe('within-20');
  });

  it('keeps guidedHint non-spoiling and distributes Rekenrek rows across both rows for >10 addends', () => {
    for (const preset of WITHIN_20_PRESETS) {
      const sol = solveWithin20(preset.op, preset.a, preset.b);
      expect(sol.makeTenPlan.guidedHint).not.toMatch(new RegExp(`\\b${sol.answer}\\b`));
    }

    const add13Plus4 = solveWithin20('add', 13, 4);
    expect(add13Plus4.rekenrekRows).toEqual([10, 7]);
    expect(add13Plus4.rekenrekRows[0] + add13Plus4.rekenrekRows[1]).toBe(17);

    const miss14To19 = solveWithin20('missing-addend', 14, 19);
    expect(miss14To19.rekenrekRows).toEqual([10, 9]);
    expect(splitToRekenrekRows(14)).toEqual([10, 4]);
  });

  it('SSR regression: doubles-near Guided avoids Make-a-10 Step 1, and subtraction Demo Step 1 renders whole 14 instead of 8', () => {
    const guidedDoublesHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AddSubDataStudio, {
          params: { mode: 'guided', tab: 'within-20', op: 'add', a: '7', b: '8' },
          updateParams: () => {},
        })
      )
    );
    expect(guidedDoublesHtml).toContain('Solve: 7 + 8 = ?');
    expect(guidedDoublesHtml).not.toContain('fill the 10-frame to 10');
    expect(guidedDoublesHtml).not.toContain('= 15');

    const subDemoStep1Html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AddSubDataStudio, {
          params: { mode: 'demo', tab: 'within-20', op: 'sub', a: '14', b: '6' },
          updateParams: () => {},
        })
      )
    );
    const groupAMatches = subDemoStep1Html.match(/#f59e0b/g) ?? [];
    expect(groupAMatches.length).toBe(14);
    expect(subDemoStep1Html).toContain('Total: ?');
  });
});
