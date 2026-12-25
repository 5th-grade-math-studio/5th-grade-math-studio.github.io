import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { MeasuringLengthStudio } from '../units/g2-measuring-length/MeasuringLengthStudio.tsx';
import { LengthLinePlotSvg } from '../units/g2-measuring-length/components/LengthLinePlotSvg.tsx';
import {
  LENGTH_LINE_PLOT_DATASETS,
  MEASURE_PRESETS,
  analyzeLengthLinePlot,
  buildCompareLengthDemoSteps,
  buildLinePlotDemoSteps,
  buildRulerDemoSteps,
  formatUnitCount,
  generateG2Unit3SprintProblem,
  getG2Unit3SprintKey,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
  singularizeLengthItem,
  validateLengthMeasurement,
} from './g2MeasuringLength.ts';

function makeSeededRng(seed = 555): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('g2MeasuringLength math engine', () => {
  it('formats unit pluralization accurately', () => {
    expect(formatUnitCount(1, 'in')).toBe('1 inch');
    expect(formatUnitCount(4, 'in')).toBe('4 inches');
    expect(formatUnitCount(1, 'cm')).toBe('1 cm');
    expect(formatUnitCount(12, 'cm')).toBe('12 cm');
  });

  it('validates inch and centimeter bounds including off-zero start marks', () => {
    expect(validateLengthMeasurement('in', 6, 0)).toEqual({ valid: true });
    expect(validateLengthMeasurement('in', 13, 0).valid).toBe(false);
    expect(validateLengthMeasurement('in', 5, 8).valid).toBe(false);
    expect(validateLengthMeasurement('cm', 25, 0)).toEqual({ valid: true });
    expect(validateLengthMeasurement('cm', 26, 0).valid).toBe(false);
    expect(validateLengthMeasurement('cm', 8, 3)).toEqual({ valid: true });
  });

  it('analyzes line plots and builds demo steps cleanly', () => {
    const ds = LENGTH_LINE_PLOT_DATASETS[0]; // [5, 6, 6, 7, 8, 8, 8, 9, 10]
    const stats = analyzeLengthLinePlot(ds.values);
    expect(stats.min).toBe(5);
    expect(stats.max).toBe(10);
    expect(stats.range).toBe(5);
    expect(stats.mostCommon).toBe(8);
    expect(stats.totalItems).toBe(9);
    expect(stats.counts[6]).toBe(2);

    for (const preset of MEASURE_PRESETS) {
      const rSteps = buildRulerDemoSteps(preset.unit, preset.length, preset.startTick, preset.label);
      expect(rSteps).toHaveLength(3);
      expect(rSteps[2].revealMeasurement).toBe(true);

      const cSteps = buildCompareLengthDemoSteps(
        preset.unit,
        preset.length,
        preset.compareLength,
        preset.label,
        preset.compareLabel
      );
      expect(cSteps).toHaveLength(3);
      expect(cSteps[2].revealMeasurement).toBe(true);
    }

    const lpSteps = buildLinePlotDemoSteps(ds);
    expect(lpSteps).toHaveLength(3);
    expect(lpSteps[2].revealMeasurement).toBe(true);
  });

  it('catches off-zero misalignment, add-instead-of-compare, and line plot mistakes without leaking answers', () => {
    const offZero = getRulerMeasureFeedback('7', 5, 'in', 2);
    expect(offZero.kind).toBe('off-zero-trap');
    expect(offZero.message).not.toContain('5 inches');
    expect(getRulerMeasureFeedback('5', 5, 'in', 2).ok).toBe(true);

    const cmpAdd = getLengthCompareFeedback('13', 9, 4, 'cm');
    expect(cmpAdd.kind).toBe('wrong-operation');
    expect(cmpAdd.message).not.toContain('5');
    expect(getLengthCompareFeedback('5', 9, 4, 'cm').ok).toBe(true);

    expect(getLinePlotFeedback('5', 5, 'range').ok).toBe(true);
    expect(getLinePlotFeedback('4', 5, 'range').kind).toBe('off-by-one');
    expect(getLinePlotFeedback('2', 8, 'most-common').kind).toBe('wrong');
  });

  it('generates deterministic Sprint problems across all 3 tabs without consecutive duplicates', () => {
    const rng = makeSeededRng(314);
    let prevKey: string | undefined;
    for (let i = 0; i < 40; i++) {
      const p = generateG2Unit3SprintProblem('all', rng, prevKey);
      const key = getG2Unit3SprintKey(p);
      if (prevKey) expect(key).not.toBe(prevKey);
      prevKey = key;
      if (p.kind === 'ruler') {
        expect(getRulerMeasureFeedback(p.answer, p.length, p.unit, p.startTick).ok).toBe(true);
      } else if (p.kind === 'compare') {
        expect(getLengthCompareFeedback(p.answer, p.lenA, p.lenB, p.unit).ok).toBe(true);
      } else {
        expect(getLinePlotFeedback(p.answer, p.expected, p.questionKind).ok).toBe(true);
      }
    }
  });

  it('singularizes line plot item labels cleanly and masks compare difference in Demo Step 1', () => {
    expect(singularizeLengthItem('leaves')).toBe('leaf');
    expect(singularizeLengthItem('pencils')).toBe('pencil');
    expect(singularizeLengthItem('brushes')).toBe('brush');

    const plotHtml = renderToStaticMarkup(
      createElement(LengthLinePlotSvg, {
        title: 'Leaf Lengths Collected',
        unit: 'cm',
        itemLabel: 'leaves',
        values: [5, 6, 8],
      })
    );
    expect(plotHtml).toContain('Each X = 1 leaf');
    expect(plotHtml).not.toContain('1 leave');

    const compareDemoHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(MeasuringLengthStudio, {
          params: { mode: 'demo', tab: 'compare', unit: 'in', len: '6' },
          updateParams: () => {},
        })
      )
    );
    expect(compareDemoHtml).toContain('Difference: ? in');
    expect(compareDemoHtml).not.toContain('Difference: 2 inches');
  });
});
