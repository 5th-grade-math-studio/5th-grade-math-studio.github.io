import { describe, expect, it } from 'vitest';
import {
  COMPARE_99_PRESETS,
  NUMBERS_TO_99_PRESETS,
  compareTwoDigit,
  decomposeTwoDigit,
  formatG1PlaceUnit,
  generateG1Unit4SprintProblem,
  getChart120Neighbor,
  getCompare99Feedback,
  getG1Unit4SprintKey,
  getTensOnesFeedback,
  numberToWordFormG1,
  validateNumberTo120,
  validateNumberTo99,
} from './g1NumbersTo99.ts';

function makeSeededRng(seed = 505): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1NumbersTo99 math engine', () => {
  it('validates 0..99 and 1..120 bounds cleanly', () => {
    expect(validateNumberTo99(0)).toEqual({ valid: true });
    expect(validateNumberTo99(99)).toEqual({ valid: true });
    expect(validateNumberTo99(-1).valid).toBe(false);
    expect(validateNumberTo99(100).valid).toBe(false);
    expect(validateNumberTo99(12.5).valid).toBe(false);

    expect(validateNumberTo120(1)).toEqual({ valid: true });
    expect(validateNumberTo120(120)).toEqual({ valid: true });
    expect(validateNumberTo120(0).valid).toBe(false);
    expect(validateNumberTo120(121).valid).toBe(false);
    expect(() => decomposeTwoDigit(100)).toThrow();
  });

  it('decomposes two-digit numbers with exact pluralization and word forms', () => {
    expect(formatG1PlaceUnit(1, 'ten')).toBe('1 ten');
    expect(formatG1PlaceUnit(4, 'ten')).toBe('4 tens');
    expect(formatG1PlaceUnit(1, 'one')).toBe('1 one');
    expect(formatG1PlaceUnit(0, 'one')).toBe('0 ones');

    const d40 = decomposeTwoDigit(40);
    expect(d40.tens).toBe(4);
    expect(d40.ones).toBe(0);
    expect(d40.expandedForm).toBe('40');
    expect(d40.unitForm).toBe('4 tens');
    expect(d40.wordForm).toBe('forty');
    expect(d40.steps).toHaveLength(3);
    expect(d40.steps[0].revealTotal).toBe(false);
    expect(d40.steps[2].revealTotal).toBe(true);

    const d11 = decomposeTwoDigit(11);
    expect(d11.unitForm).toBe('1 ten, 1 one');
    expect(d11.wordForm).toBe('eleven');

    const d16 = decomposeTwoDigit(16);
    expect(d16.expandedForm).toBe('10 + 6');
    expect(d16.wordForm).toBe('sixteen');

    expect(numberToWordFormG1(100)).toBe('one hundred');
    expect(numberToWordFormG1(114)).toBe('one hundred fourteen');
    expect(() => numberToWordFormG1(121)).toThrow();
  });

  it('handles 120-chart neighbors and enforces 1..120 chart boundaries', () => {
    const cross90 = getChart120Neighbor(89, '+1');
    expect(cross90.valid).toBe(true);
    expect(cross90.to).toBe(90);
    expect(cross90.steps).toHaveLength(2);

    const cross100 = getChart120Neighbor(99, '+10');
    expect(cross100.valid).toBe(true);
    expect(cross100.to).toBe(109);
    expect(cross100.crossedTen).toBe(true);

    const down10 = getChart120Neighbor(114, '-10');
    expect(down10.valid).toBe(true);
    expect(down10.to).toBe(104);

    expect(getChart120Neighbor(1, '-1').valid).toBe(false);
    expect(getChart120Neighbor(120, '+1').valid).toBe(false);
    expect(getChart120Neighbor(115, '+10').valid).toBe(false);
    expect(getChart120Neighbor(8, '-10').valid).toBe(false);
    expect(getChart120Neighbor(0, '+1').valid).toBe(false);
  });

  it('produces distinct same-row vs row-wrap 120-chart narration and non-hedged promptTips (R1)', () => {
    const plusOneSameRow = [
      { n: 59, to: 60 },
      { n: 1, to: 2 },
      { n: 119, to: 120 },
    ];
    for (const { n, to } of plusOneSameRow) {
      const res = getChart120Neighbor(n, '+1');
      expect(res.valid).toBe(true);
      expect(res.to).toBe(to);
      expect(res.crossedTen).toBe(false);
      expect(res.explanation).toBe(`Start at ${n} and move 1 square to the right to land on ${to}.`);
      expect(res.steps[1].narration).toBe(res.explanation);
      for (const step of res.steps) {
        expect(step.promptTip.toLowerCase()).toContain('right');
        expect(step.promptTip).not.toMatch(/\bor\b/i);
      }
    }

    const plusOneWrap = [
      { n: 60, to: 61 },
      { n: 10, to: 11 },
      { n: 100, to: 101 },
    ];
    for (const { n, to } of plusOneWrap) {
      const res = getChart120Neighbor(n, '+1');
      expect(res.valid).toBe(true);
      expect(res.to).toBe(to);
      expect(res.crossedTen).toBe(true);
      expect(res.explanation).toBe(
        `Start at ${n} at the end of the row and wrap down to the start of the next row to land on ${to}.`
      );
      expect(res.steps[1].narration).toBe(res.explanation);
      for (const step of res.steps) {
        expect(step.promptTip.toLowerCase()).toMatch(/wraps? down/);
        expect(step.promptTip).not.toMatch(/\bor\b/i);
      }
    }

    const minusOneSameRow = [
      { n: 60, to: 59 },
      { n: 10, to: 9 },
      { n: 120, to: 119 },
    ];
    for (const { n, to } of minusOneSameRow) {
      const res = getChart120Neighbor(n, '-1');
      expect(res.valid).toBe(true);
      expect(res.to).toBe(to);
      expect(res.crossedTen).toBe(false);
      expect(res.explanation).toBe(`Start at ${n} and move 1 square to the left to land on ${to}.`);
      expect(res.steps[1].narration).toBe(res.explanation);
      for (const step of res.steps) {
        expect(step.promptTip.toLowerCase()).toContain('left');
        expect(step.promptTip).not.toMatch(/\bor\b/i);
      }
    }

    const minusOneWrap = [
      { n: 61, to: 60 },
      { n: 11, to: 10 },
      { n: 101, to: 100 },
    ];
    for (const { n, to } of minusOneWrap) {
      const res = getChart120Neighbor(n, '-1');
      expect(res.valid).toBe(true);
      expect(res.to).toBe(to);
      expect(res.crossedTen).toBe(true);
      expect(res.explanation).toBe(
        `Start at ${n} at the start of the row and wrap up to the end of the previous row to land on ${to}.`
      );
      expect(res.steps[1].narration).toBe(res.explanation);
      for (const step of res.steps) {
        expect(step.promptTip.toLowerCase()).toMatch(/wraps? up/);
        expect(step.promptTip).not.toMatch(/\bor\b/i);
      }
    }

    const downRow = getChart120Neighbor(59, '+10');
    const upRow = getChart120Neighbor(59, '-10');
    expect(downRow.crossedTen).toBe(true);
    expect(upRow.crossedTen).toBe(true);
    expect(downRow.explanation).toContain('move 1 row down');
    expect(upRow.explanation).toContain('move 1 row up');
    expect(downRow.steps[1].narration).toBe(downRow.explanation);
    expect(upRow.steps[1].narration).toBe(upRow.explanation);
    expect(downRow.steps[0].promptTip).not.toBe(upRow.steps[0].promptTip);
    expect(downRow.steps[1].promptTip).not.toBe(upRow.steps[1].promptTip);
    expect(downRow.steps[0].promptTip).toContain('down');
    expect(upRow.steps[0].promptTip).toContain('up');

    const moves = ['+1', '-1', '+10', '-10'] as const;
    for (let n = 1; n <= 120; n++) {
      for (const move of moves) {
        const res = getChart120Neighbor(n, move);
        if (!res.valid || res.to === null) continue;
        const expectedCrossed = Math.floor((n - 1) / 10) !== Math.floor((res.to - 1) / 10);
        expect(res.crossedTen).toBe(expectedCrossed);
        expect(res.steps[1].narration).toBe(res.explanation);
        const allText = [
          res.explanation,
          ...res.steps.map((s) => `${s.narration} ${s.promptTip}`),
        ].join(' ');
        expect(allText).not.toContain('left or right');
        expect(allText).not.toContain('(to the right, or');
        expect(allText).not.toContain('(to the left, or');
      }
    }
  });

  it('compares two-digit numbers and builds matching demo steps across presets', () => {
    expect(NUMBERS_TO_99_PRESETS.length).toBeGreaterThanOrEqual(6);
    expect(COMPARE_99_PRESETS.length).toBeGreaterThanOrEqual(4);

    const c1 = compareTwoDigit(27, 72);
    expect(c1.symbol).toBe('<');
    expect(c1.steps.some((s) => s.focusPlace === 'tens')).toBe(true);
    expect(c1.steps[c1.steps.length - 1].revealSymbol).toBe(true);

    const c2 = compareTwoDigit(46, 42);
    expect(c2.symbol).toBe('>');
    expect(c2.steps.some((s) => s.focusPlace === 'ones')).toBe(true);

    const c3 = compareTwoDigit(64, 64);
    expect(c3.symbol).toBe('=');
  });

  it('diagnoses swapped-digits, tens-as-ones, and ones-before-tens traps without leaking', () => {
    expect(getTensOnesFeedback('27', 27, 'value').ok).toBe(true);
    expect(getTensOnesFeedback('', 27, 'value').kind).toBe('invalid');
    const swapped = getTensOnesFeedback('72', 27, 'value');
    expect(swapped.kind).toBe('swapped-digits');
    expect(swapped.message).not.toContain('27');

    const tensAsOnes40 = getTensOnesFeedback('4', 40, 'value');
    expect(tensAsOnes40.kind).toBe('tens-as-ones');
    expect(tensAsOnes40.message).not.toContain('40');

    const tensAsOnesSum = getTensOnesFeedback('9', 27, 'value');
    expect(tensAsOnesSum.kind).toBe('tens-as-ones');

    const tensModeTrap = getTensOnesFeedback('40', 4, 'tens');
    expect(tensModeTrap.kind).toBe('tens-as-ones');
    expect(getTensOnesFeedback('5', 4, 'tens').kind).toBe('off-by-one');
    expect(getTensOnesFeedback('6', 7, 'ones').kind).toBe('off-by-one');

    expect(getCompare99Feedback('<', 27, 72).ok).toBe(true);
    expect(getCompare99Feedback('?', 27, 72).kind).toBe('invalid');
    expect(getCompare99Feedback('>', 27, 72).kind).toBe('ones-before-tens');
    expect(getCompare99Feedback('=', 27, 72).kind).toBe('wrong-equal');
    expect(getCompare99Feedback('<', 46, 42).kind).toBe('wrong-direction');
  });

  it('generates Sprint problems within bounds and without consecutive duplicates', () => {
    const rng = makeSeededRng(606);
    let prevKey: string | undefined;
    for (let i = 0; i < 45; i++) {
      const p = generateG1Unit4SprintProblem('all', rng, prevKey);
      const key = getG1Unit4SprintKey(p);
      if (prevKey) {
        expect(key).not.toBe(prevKey);
      }
      prevKey = key;
      expect(p.prompt).not.toMatch(/NaN|undefined/);

      if (p.kind === 'tens-ones') {
        const expected =
          p.subKind === 'value'
            ? p.value
            : p.subKind === 'tens'
              ? p.decomposition.tens
              : p.decomposition.ones;
        expect(getTensOnesFeedback(p.answer, expected, p.subKind).ok).toBe(true);
      } else if (p.kind === 'compare') {
        expect(getCompare99Feedback(p.answer, p.a, p.b).ok).toBe(true);
      } else {
        expect(p.neighbor.valid).toBe(true);
        expect(p.neighbor.to).toBeGreaterThanOrEqual(1);
        expect(p.neighbor.to).toBeLessThanOrEqual(120);
      }
    }

    expect(generateG1Unit4SprintProblem('tens-ones', makeSeededRng(11)).tab).toBe('tens-ones');
    expect(generateG1Unit4SprintProblem('chart-120', makeSeededRng(11)).tab).toBe('chart-120');
  });
});
