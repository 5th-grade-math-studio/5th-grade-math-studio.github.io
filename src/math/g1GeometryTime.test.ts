import { describe, expect, it } from 'vitest';
import {
  G1_CLOCK_PRESETS,
  G1_COMPOSITE_SHAPES,
  G1_SHAPES_2D,
  G1_SHAPES_3D,
  G1_SHARES_PRESETS,
  buildG1SharesSteps,
  buildG1TimeSteps,
  formatG1AttributeWord,
  formatG1ShareWord,
  formatG1Time,
  generateG1Unit7SprintProblem,
  getG1SharesFeedback,
  getG1TimeFeedback,
  getG1Unit7SprintKey,
  parseG1TimeInput,
  validateG1Time,
} from './g1GeometryTime.ts';

function makeSeededRng(seed = 107): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g1GeometryTime math engine', () => {
  it('validates, formats, and parses hour and half-hour clock times', () => {
    expect(validateG1Time(3, 0)).toEqual({ valid: true });
    expect(validateG1Time(11, 30)).toEqual({ valid: true });
    expect(validateG1Time(0, 0).valid).toBe(false);
    expect(validateG1Time(13, 0).valid).toBe(false);
    expect(validateG1Time(4, 15).valid).toBe(false);
    expect(validateG1Time(4.5, 0).valid).toBe(false);

    expect(formatG1Time(3, 0)).toBe('3:00');
    expect(formatG1Time(11, 30)).toBe('11:30');
    expect(parseG1TimeInput('7:30')).toEqual({ hour: 7, minute: 30 });
    expect(parseG1TimeInput('12:00 a.m.')).toEqual({ hour: 12, minute: 0 });
    expect(parseG1TimeInput('13:00')).toBeNull();
    expect(parseG1TimeInput('abc')).toBeNull();

    for (const preset of G1_CLOCK_PRESETS) {
      const steps = buildG1TimeSteps(preset.hour, preset.minute);
      expect(steps).toHaveLength(3);
      expect(steps[0].revealHour).toBe(true);
      expect(steps[1].revealMinutes).toBe(true);
      expect(steps[2].revealDigital).toBe(true);
      expect(steps[2].narration).toContain(formatG1Time(preset.hour, preset.minute));
      expect(steps[2].promptTip).toBe(
        'Write the hour first, then a colon, then the two minute digits from Step 2.'
      );
      expect(steps[2].promptTip).not.toContain('00 or 30');
      expect(steps[2].promptTip).not.toContain('00');
      expect(steps[2].promptTip).not.toContain('30');
    }

    expect(() => buildG1TimeSteps(3, 15 as 0)).toThrow();
  });

  it('diagnoses swapped-hands, next-hour-half-past-trap, and format errors without leaking answers', () => {
    expect(getG1TimeFeedback('7:30', 7, 30).ok).toBe(true);
    expect(getG1TimeFeedback('not-a-time', 7, 30).kind).toBe('format');
    expect(getG1TimeFeedback('3', 3, 0).kind).toBe('format');
    expect(getG1TimeFeedback('15:00', 3, 0).kind).toBe('format');

    const halfPastTrap = getG1TimeFeedback('8:30', 7, 30);
    expect(halfPastTrap.ok).toBe(false);
    expect(halfPastTrap.kind).toBe('next-hour-half-past-trap');
    expect(halfPastTrap.message).not.toContain('7:30');

    const wrapHalfPast = getG1TimeFeedback('12:30', 11, 30);
    expect(wrapHalfPast.kind).toBe('next-hour-half-past-trap');

    const swappedHour0 = getG1TimeFeedback('12:15', 3, 0);
    expect(swappedHour0.kind).toBe('swapped-hands');
    expect(swappedHour0.message).not.toContain('3:00');

    const swappedSix0 = getG1TimeFeedback('12:30', 6, 0);
    expect(swappedSix0.kind).toBe('swapped-hands');

    const swappedHalf = getG1TimeFeedback('6:15', 3, 30);
    expect(swappedHalf.kind).toBe('swapped-hands');

    const wrongTime = getG1TimeFeedback('4:00', 3, 0);
    expect(wrongTime.kind).toBe('wrong');
  });

  it('covers 2D/3D shape specs, composite shapes, equal shares presets, and exact pluralization', () => {
    expect(G1_SHAPES_2D).toHaveLength(6);
    expect(G1_SHAPES_3D).toHaveLength(5);
    expect(G1_COMPOSITE_SHAPES.length).toBeGreaterThanOrEqual(4);
    expect(G1_SHARES_PRESETS.length).toBeGreaterThanOrEqual(4);

    expect(formatG1ShareWord(1, 'half')).toBe('1 half');
    expect(formatG1ShareWord(2, 'half')).toBe('2 halves');
    expect(formatG1ShareWord(1, 'fourth')).toBe('1 fourth');
    expect(formatG1ShareWord(3, 'fourth')).toBe('3 fourths');
    expect(formatG1ShareWord(1, 'quarter')).toBe('1 quarter');
    expect(formatG1ShareWord(4, 'quarter')).toBe('4 quarters');
    expect(formatG1AttributeWord(1, 'flat face')).toBe('1 flat face');
    expect(formatG1AttributeWord(6, 'flat face')).toBe('6 flat faces');

    for (const preset of G1_SHARES_PRESETS) {
      const steps = buildG1SharesSteps(preset.shape, preset.parts, preset.shadedParts);
      expect(steps).toHaveLength(3);
      expect(steps[2].revealFraction).toBe(true);
      expect(steps[1].promptTip).toBe(
        'Count how many equal shares make the whole shape to name them.'
      );
      expect(steps[1].promptTip.toLowerCase()).not.toContain('halves');
      expect(steps[1].promptTip.toLowerCase()).not.toContain('fourths');
    }
  });

  it('diagnoses equal-share traps and accepts halves/fourths/quarters synonyms', () => {
    expect(getG1SharesFeedback('halves', 2, 1).ok).toBe(true);
    expect(getG1SharesFeedback('half', 2, 1).ok).toBe(true);
    expect(getG1SharesFeedback('1/2', 2, 1).ok).toBe(true);

    expect(getG1SharesFeedback('fourths', 4, 1).ok).toBe(true);
    expect(getG1SharesFeedback('quarters', 4, 3).ok).toBe(true);
    expect(getG1SharesFeedback('1/4', 4, 1).ok).toBe(true);

    expect(getG1SharesFeedback('', 2, 1).kind).toBe('invalid');
    expect(getG1SharesFeedback('unequal shares', 2, 1).kind).toBe('unequal-shares-trap');
    expect(getG1SharesFeedback('fourths are bigger', 4, 1).kind).toBe('more-parts-bigger-trap');
    expect(getG1SharesFeedback('halves', 4, 1).kind).toBe('wrong-share-name');
    expect(getG1SharesFeedback('fourths', 2, 1).kind).toBe('wrong-share-name');
  });

  it('generates deterministic Sprint problems across all tabs without consecutive duplicates', () => {
    const rng = makeSeededRng(202607);
    let prevKey: string | undefined;
    const seenKinds = new Set<string>();

    for (let i = 0; i < 60; i++) {
      const p = generateG1Unit7SprintProblem('all', rng, prevKey);
      const key = getG1Unit7SprintKey(p);
      if (prevKey) expect(key).not.toBe(prevKey);
      prevKey = key;
      seenKinds.add(p.kind);

      if (p.kind === 'telling-time') {
        expect(getG1TimeFeedback(p.answer, p.hour, p.minute).ok).toBe(true);
      } else if (p.kind === 'equal-shares') {
        expect(getG1SharesFeedback(p.answer, p.parts, p.shadedParts).ok).toBe(true);
      } else {
        expect(Number.parseInt(p.answer, 10)).toBeGreaterThanOrEqual(0);
      }
    }

    expect(seenKinds.size).toBe(3);
    expect(generateG1Unit7SprintProblem('telling-time', rng).tab).toBe('telling-time');
    expect(generateG1Unit7SprintProblem('shapes-shares', rng).tab).toBe('shapes-shares');
  });
});
