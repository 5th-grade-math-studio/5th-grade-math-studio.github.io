import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { NotebookScribblesLayer } from './NotebookScribblesLayer.tsx';
import {
  getScribblePool,
  LEFT_SCRIBBLE_SLOTS,
  NOTEBOOK_SCRIBBLES,
  pickNextScribble,
  pickNextSlot,
  RIGHT_SCRIBBLE_SLOTS,
  type ScribbleDelay,
  type ScribbleInk,
} from './notebookScribblesData.ts';

const VALID_INKS = new Set<ScribbleInk>(['graphite', 'amber', 'emerald', 'indigo', 'teal', 'rose']);
const VALID_DELAYS = new Set<ScribbleDelay>(['d1', 'd2', 'd3', 'd4', 'd5', 'd6']);

describe('notebookScribblesData', () => {
  it('defines 18 unique doodles (6 per grade 3, 4, 5) with valid strokes, inks, and delays', () => {
    expect(NOTEBOOK_SCRIBBLES).toHaveLength(18);
    const ids = NOTEBOOK_SCRIBBLES.map((s) => s.id);
    expect(new Set(ids).size).toBe(18);

    expect(getScribblePool(3)).toHaveLength(6);
    expect(getScribblePool(4)).toHaveLength(6);
    expect(getScribblePool(5)).toHaveLength(6);
    expect(getScribblePool(undefined)).toHaveLength(18);

    for (const def of NOTEBOOK_SCRIBBLES) {
      expect(def.viewBox).toBe('0 0 140 110');
      expect(def.label.trim().length).toBeGreaterThan(3);
      expect(def.strokes.length).toBeGreaterThanOrEqual(3);
      expect(def.strokes.length).toBeLessThanOrEqual(6);
      for (const stroke of def.strokes) {
        expect(stroke.d.trim().length).toBeGreaterThan(4);
        expect(VALID_INKS.has(stroke.ink)).toBe(true);
        expect(VALID_DELAYS.has(stroke.delay)).toBe(true);
      }
    }
  });

  it('pickNextScribble respects grade scope, avoids excluded IDs, and falls back gracefully when all are excluded', () => {
    const g3Pool = getScribblePool(3);
    const excluded = new Set<string>([g3Pool[0].id, g3Pool[1].id]);
    for (let i = 0; i < 40; i++) {
      const picked = pickNextScribble(3, excluded, () => (i % 10) / 10);
      expect(picked.grade).toBe(3);
      expect(excluded.has(picked.id)).toBe(false);
    }

    const allG4Excluded = new Set<string>(getScribblePool(4).map((s) => s.id));
    const fallback = pickNextScribble(4, allG4Excluded, () => 0);
    expect(fallback.grade).toBe(4);
  });

  it('pickNextSlot stays on the requested side and rotates away from previous slot', () => {
    for (const prev of LEFT_SCRIBBLE_SLOTS) {
      const next = pickNextSlot('left', prev, () => 0);
      expect(LEFT_SCRIBBLE_SLOTS).toContain(next);
      expect(next).not.toBe(prev);
    }
    for (const prev of RIGHT_SCRIBBLE_SLOTS) {
      const next = pickNextSlot('right', prev, () => 0.99);
      expect(RIGHT_SCRIBBLE_SLOTS).toContain(next);
      expect(next).not.toBe(prev);
    }
  });
});

describe('NotebookScribblesLayer', () => {
  it('renders decorative non-blocking layer and Quiet/Doodles toggle with zero inline styles', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(NotebookScribblesLayer, { grade: 5 }))
    );

    expect(html).toContain('notebook-scribbles-layer');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('pointer-events-none');
    expect(html).toContain('no-print');
    expect(html).toContain('hidden select-none overflow-hidden sm:block');
    expect(html).toContain('notebook-scribbles-toggle');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Doodles');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });
});
