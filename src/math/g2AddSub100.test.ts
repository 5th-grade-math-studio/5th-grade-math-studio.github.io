import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { AddSub100Studio } from '../units/g2-add-sub-100/AddSub100Studio.tsx';
import {
  ADD_SUB_100_PRESETS,
  STORY_100_PRESETS,
  formatTensOnesWord,
  generateG2Unit2SprintProblem,
  getAddSub100Feedback,
  getG2Unit2SprintKey,
  getStory100Feedback,
  solveAddSub100,
  validateAddSub100,
} from './g2AddSub100.ts';

function makeSeededRng(seed = 777): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g2AddSub100 math engine', () => {
  it('validates 2-digit addition and subtraction bounds', () => {
    expect(validateAddSub100('add', 37, 28)).toEqual({ valid: true });
    expect(validateAddSub100('add', 46, 54)).toEqual({ valid: true });
    expect(validateAddSub100('add', 60, 50).valid).toBe(false);
    expect(validateAddSub100('add', 100, 0).valid).toBe(false);
    expect(validateAddSub100('sub', 25, 40).valid).toBe(false);
    expect(validateAddSub100('sub', 70, 34)).toEqual({ valid: true });
  });

  it('solves bundling and unbundling presets with 3 clear steps', () => {
    for (const preset of ADD_SUB_100_PRESETS) {
      const sol = solveAddSub100(preset.op, preset.a, preset.b);
      expect(sol.steps).toHaveLength(3);
      expect(sol.steps[2].revealAnswer).toBe(true);
      expect(sol.steps[2].expectedInput).toBe(sol.answer);
    }

    const addRegroup = solveAddSub100('add', 37, 28);
    expect(addRegroup.answer).toBe(65);
    expect(addRegroup.regroupingNeeded).toBe(true);
    expect(addRegroup.combinedOnesBeforeRegroup).toBe(15);
    expect(addRegroup.finalTens).toBe(6);
    expect(addRegroup.finalOnes).toBe(5);

    const make100 = solveAddSub100('add', 46, 54);
    expect(make100.answer).toBe(100);
    expect(make100.finalHundreds).toBe(1);
    expect(make100.finalTens).toBe(0);
    expect(make100.finalOnes).toBe(0);
    expect(make100.steps[2].promptTip).toBe(
      '10 tens bundle into 1 hundred — write the 3-digit sum.'
    );
    expect(make100.steps[2].promptTip).not.toContain('100');

    const twoDigitSum = solveAddSub100('add', 47, 25);
    expect(twoDigitSum.answer).toBe(72);
    expect(twoDigitSum.steps[2].promptTip).toBe(
      'Put the final tens and ones together to read the 2-digit sum.'
    );
    expect(twoDigitSum.steps[2].promptTip).not.toContain('100');

    const subRegroup = solveAddSub100('sub', 52, 27);
    expect(subRegroup.answer).toBe(25);
    expect(subRegroup.regroupingNeeded).toBe(true);
    expect(subRegroup.unbundledTens).toBe(4);
    expect(subRegroup.unbundledOnes).toBe(12);

    const subZero = solveAddSub100('sub', 70, 34);
    expect(subZero.answer).toBe(36);
    expect(subZero.unbundledTens).toBe(6);
    expect(subZero.unbundledOnes).toBe(10);
  });

  it('diagnoses regrouping errors without leaking expected answers', () => {
    const addSol = solveAddSub100('add', 37, 28); // 65
    expect(getAddSub100Feedback('65', addSol).ok).toBe(true);
    const forgotCarry = getAddSub100Feedback('55', addSol);
    expect(forgotCarry.kind).toBe('forgot-carry');
    expect(forgotCarry.message).not.toContain('65');

    const subSol = solveAddSub100('sub', 52, 27); // 25
    expect(getAddSub100Feedback('25', subSol).ok).toBe(true);
    const upsideDown = getAddSub100Feedback('35', subSol); // (5-2)*10 + |2-7| = 35
    expect(upsideDown.kind).toBe('upside-down-sub');
    expect(upsideDown.message).not.toContain('25');

    const subSol2 = solveAddSub100('sub', 61, 24); // 37
    const forgotReduce = getAddSub100Feedback('47', subSol2); // (6-2)*10 + 7 = 47
    expect(forgotReduce.kind).toBe('forgot-reduce-tens');
    expect(forgotReduce.message).not.toContain('37');
  });

  it('checks number-bond story problems and catches add-instead-of-subtract', () => {
    for (const story of STORY_100_PRESETS) {
      expect(getStory100Feedback(String(story.answer), story).ok).toBe(true);
    }
    const takeFrom = STORY_100_PRESETS[1]; // 72 - 29 = 43
    const addedWholeAndPart = getStory100Feedback('101', takeFrom);
    expect(addedWholeAndPart.kind).toBe('wrong-operation');
    expect(addedWholeAndPart.message).not.toContain('43');

    const upsideDown = getStory100Feedback('57', takeFrom); // (7-2)*10 + (9-2) = 57
    expect(upsideDown.kind).toBe('upside-down-sub');
  });

  it('formats singular and plural tens/ones cleanly', () => {
    expect(formatTensOnesWord(1, 'ten')).toBe('1 ten');
    expect(formatTensOnesWord(3, 'ten')).toBe('3 tens');
    expect(formatTensOnesWord(1, 'one')).toBe('1 one');
    expect(formatTensOnesWord(0, 'one')).toBe('0 ones');
  });

  it('generates deterministic Sprint problems without consecutive duplicates', () => {
    const rng = makeSeededRng(101);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit2SprintProblem('all', rng, prevKey);
      const key = getG2Unit2SprintKey(p);
      if (prevKey) expect(key).not.toBe(prevKey);
      prevKey = key;
      if (p.kind === 'base-ten') {
        expect(getAddSub100Feedback(p.answer, p.solution).ok).toBe(true);
      } else {
        expect(getStory100Feedback(p.answer, p.story).ok).toBe(true);
      }
    }
  });

  it('SSR regression: subtraction Demo Step 1 displays unbundle cue instead of bundle cue', () => {
    const subDemoHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AddSub100Studio, {
          params: { mode: 'demo', tab: 'base-ten', op: 'sub', a: '52', b: '27' },
          updateParams: () => {},
        })
      )
    );
    expect(subDemoHtml).toContain('1 ten unbundled into 10 ones!');
    expect(subDemoHtml).not.toContain('10 ones can bundle into 1 ten!');
  });
});
