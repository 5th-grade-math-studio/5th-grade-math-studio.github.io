/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import appSource from '../App.tsx?raw';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import type { GradeId } from '../data/curriculum.ts';
import {
  buildScribbleExcludeSet,
  NotebookScribblesLayer,
  pushRecentScribbleId,
  RECENT_SCRIBBLE_WINDOW,
  renderScribbleSvg,
  type ActiveScribble,
} from './NotebookScribblesLayer.tsx';
import scribblesLayerSource from './NotebookScribblesLayer.tsx?raw';
import {
  getRareScribblePool,
  getScribblePool,
  LEFT_SCRIBBLE_SLOTS,
  NOTEBOOK_SCRIBBLES,
  pickNextScribble,
  pickNextSlot,
  RARE_COOLDOWN_SPAWNS,
  RARE_MIN_INITIAL_SPAWNS,
  RARE_NOTEBOOK_SCRIBBLES,
  RARE_SCRIBBLE_CHANCE,
  RIGHT_SCRIBBLE_SLOTS,
  type ScribbleDelay,
  type ScribbleInk,
} from './notebookScribblesData.ts';

async function readNotebookScribblesCss(): Promise<string> {
  const fsModuleId: string = 'node:fs';
  const fs = (await import(/* @vite-ignore */ fsModuleId)) as {
    readFileSync: (path: URL, encoding: 'utf8') => string;
  };
  return fs.readFileSync(new URL('./notebookScribbles.css', import.meta.url), 'utf8');
}

const mockClassroomOverride = vi.hoisted(() => ({
  current: null as null | {
    classDisplay?: boolean;
    scribblesEnabled?: boolean;
    keypadOpen?: boolean;
  },
}));

vi.mock('../context/ClassroomContext.tsx', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/ClassroomContext.tsx')>();
  return {
    ...actual,
    useClassroom: () => {
      if (!mockClassroomOverride.current) {
        return actual.useClassroom();
      }
      return {
        classDisplay: false,
        toggleClassDisplay: () => {},
        soundEnabled: true,
        toggleSound: () => {},
        playSound: () => {},
        readAloudEnabled: false,
        toggleReadAloud: () => {},
        setActiveSpeechText: () => {},
        speakNow: () => {},
        scribblesEnabled: true,
        toggleScribbles: () => {},
        keypadOpen: false,
        toggleKeypad: () => {},
        closeKeypad: () => {},
        registerKeypadHandler: () => {},
        dispatchKeypadKey: () => {},
        ...mockClassroomOverride.current,
      };
    },
  };
});

afterEach(() => {
  mockClassroomOverride.current = null;
});

const VALID_INKS = new Set<ScribbleInk>(['graphite', 'amber', 'emerald', 'indigo', 'teal', 'rose']);
const VALID_DELAYS = new Set<ScribbleDelay>(['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'd10']);

const ORIGINAL_18_IDS = [
  'g3-equal-groups',
  'g3-tile-array',
  'g3-clock',
  'g3-fraction-line',
  'g3-ruler',
  'g3-perimeter-quad',
  'g4-factor-rainbow',
  'g4-equiv-bars',
  'g4-protractor-arc',
  'g4-symmetry-fold',
  'g4-tape-bar',
  'g4-ten-times-hops',
  'g5-unit-cube',
  'g5-area-box',
  'g5-decimal-hops',
  'g5-coord-axes',
  'g5-fraction-overlap',
  'g5-box-division',
] as const;

interface CubicSegment {
  start: { x: number; y: number };
  cp1: { x: number; y: number };
  cp2: { x: number; y: number };
  end: { x: number; y: number };
}

interface ParsedSubpath {
  points: Array<{ x: number; y: number }>;
  cubics: CubicSegment[];
}

function parsePathSubpaths(d: string): ParsedSubpath[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)/g) ?? [];
  const subpaths: ParsedSubpath[] = [];
  let current: ParsedSubpath | null = null;
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;

  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[a-zA-Z]$/.test(token)) {
      cmd = token;
      i++;
      if (cmd === 'Z' || cmd === 'z') continue;
    }

    if (cmd === 'M') {
      const x = Number(tokens[i++]);
      const y = Number(tokens[i++]);
      current = { points: [{ x, y }], cubics: [] };
      subpaths.push(current);
      cx = x;
      cy = y;
      cmd = 'L';
    } else if (cmd === 'L') {
      const x = Number(tokens[i++]);
      const y = Number(tokens[i++]);
      current?.points.push({ x, y });
      cx = x;
      cy = y;
    } else if (cmd === 'l') {
      const dx = Number(tokens[i++]);
      const dy = Number(tokens[i++]);
      cx += dx;
      cy += dy;
      current?.points.push({ x: cx, y: cy });
    } else if (cmd === 'C') {
      const x1 = Number(tokens[i++]);
      const y1 = Number(tokens[i++]);
      const x2 = Number(tokens[i++]);
      const y2 = Number(tokens[i++]);
      const x = Number(tokens[i++]);
      const y = Number(tokens[i++]);
      current?.points.push({ x: x1, y: y1 }, { x: x2, y: y2 }, { x, y });
      current?.cubics.push({
        start: { x: cx, y: cy },
        cp1: { x: x1, y: y1 },
        cp2: { x: x2, y: y2 },
        end: { x, y },
      });
      cx = x;
      cy = y;
    } else {
      throw new Error(`Unexpected SVG path command "${cmd}" in "${d}"`);
    }
  }

  return subpaths;
}

function extractPathPoints(d: string): Array<{ x: number; y: number }> {
  return parsePathSubpaths(d).flatMap((subpath) => subpath.points);
}

const TINY_REL_L_SPECK_PATTERN = /\bl\s*[-+]?(?:0(?:\.\d+)?|1(?:\.0+)?)\s+[-+]?(?:0(?:\.\d+)?|1(?:\.0+)?)\b/;

function assertNoTinySpecksOrBowties(defId: string, d: string): void {
  expect(d, `${defId} has tiny relative l speck`).not.toMatch(TINY_REL_L_SPECK_PATTERN);

  const subpaths = parsePathSubpaths(d);
  expect(subpaths.length, `${defId} must contain at least one subpath`).toBeGreaterThan(0);

  for (const subpath of subpaths) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const pt of subpath.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const span = Math.max(maxX - minX, maxY - minY);
    expect(span, `${defId} has sub-2.5px speck subpath in "${d}"`).toBeGreaterThanOrEqual(2.5);

    for (let idx = 0; idx + 1 < subpath.cubics.length; idx++) {
      const c1 = subpath.cubics[idx];
      const c2 = subpath.cubics[idx + 1];
      const endDist = Math.hypot(c2.end.x - c1.start.x, c2.end.y - c1.start.y);
      if (endDist < 3) {
        const midDist = Math.hypot(c1.end.x - c1.start.x, c1.end.y - c1.start.y);
        expect(midDist, `${defId} has pinched bowtie loop (midDist=${midDist}) in "${d}"`).toBeGreaterThanOrEqual(3);

        const vx = c1.end.x - c1.start.x;
        const vy = c1.end.y - c1.start.y;
        const cross = (pt: { x: number; y: number }) =>
          vx * (pt.y - c1.start.y) - vy * (pt.x - c1.start.x);
        const s1a = cross(c1.cp1);
        const s1b = cross(c1.cp2);
        const s2a = cross(c2.cp1);
        const s2b = cross(c2.cp2);
        const c1SameSide = (s1a > 0 && s1b > 0) || (s1a < 0 && s1b < 0);
        const c2SameSide = (s2a > 0 && s2b > 0) || (s2a < 0 && s2b < 0);
        expect(c1SameSide && c2SameSide && s1a * s2a < 0, `${defId} has crossing/pinched curve control points in "${d}"`).toBe(true);
      }
    }
  }
}

describe('notebookScribblesData', () => {
  it('defines 72 unique doodles (12 per grade K, 1, 2, 3, 4, 5) with 9 sketches and 3 handwriting notes per grade', () => {
    expect(NOTEBOOK_SCRIBBLES).toHaveLength(72);
    const ids = NOTEBOOK_SCRIBBLES.map((s) => s.id);
    expect(new Set(ids).size).toBe(72);
    expect(getScribblePool(undefined)).toHaveLength(72);

    for (const origId of ORIGINAL_18_IDS) {
      const found = NOTEBOOK_SCRIBBLES.find((s) => s.id === origId);
      expect(found).toBeDefined();
      expect(found?.kind).toBe('sketch');
    }

    const grades: GradeId[] = [0, 1, 2, 3, 4, 5];
    for (const grade of grades) {
      const pool = getScribblePool(grade);
      expect(pool).toHaveLength(12);
      expect(pool.filter((s) => s.kind === 'sketch')).toHaveLength(9);
      expect(pool.filter((s) => s.kind === 'handwriting')).toHaveLength(3);
    }

    expect(getScribblePool(99 as GradeId)).toBe(NOTEBOOK_SCRIBBLES);
    const fallbackPicked = pickNextScribble(99 as GradeId, new Set(), () => 0);
    expect(NOTEBOOK_SCRIBBLES).toContain(fallbackPicked);
  });

  it('validates viewBox, stroke count, inks, delays, coordinate bounds, dashed subpaths, geometry, and spoiler-free content', () => {
    const spoilerEquationPattern = /\d+\s*[+\-×÷*/]\s*\d+\s*=\s*\d+|=\s*\d+/i;

    for (const def of NOTEBOOK_SCRIBBLES) {
      expect(def.viewBox).toBe('0 0 140 110');
      expect(def.label.trim().length).toBeGreaterThan(3);
      expect(def.label).not.toMatch(/<text\b/i);
      expect(def.label).not.toMatch(spoilerEquationPattern);

      expect(def.strokes.length).toBeGreaterThanOrEqual(3);
      expect(def.strokes.length).toBeLessThanOrEqual(10);

      for (const stroke of def.strokes) {
        expect(stroke.d.trim().length).toBeGreaterThan(4);
        expect(stroke.d).not.toMatch(/<text\b/i);
        expect(VALID_INKS.has(stroke.ink)).toBe(true);
        expect(VALID_DELAYS.has(stroke.delay)).toBe(true);

        const points = extractPathPoints(stroke.d);
        expect(points.length).toBeGreaterThan(0);
        for (const pt of points) {
          expect(Number.isFinite(pt.x)).toBe(true);
          expect(Number.isFinite(pt.y)).toBe(true);
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(140);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(110);
        }

        assertNoTinySpecksOrBowties(def.id, stroke.d);

        if (stroke.dashed) {
          const moveCommands = stroke.d.match(/M/g) ?? [];
          expect(moveCommands.length, `${def.id} dashed stroke needs >= 4 M subpaths`).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });

  it('pickNextScribble respects grade scope, excludes active/previous IDs, and falls back cleanly', () => {
    const grades: GradeId[] = [0, 1, 2, 3, 4, 5];
    for (const grade of grades) {
      const pool = getScribblePool(grade);
      const excluded = new Set<string>([pool[0].id, pool[1].id, pool[pool.length - 1].id]);
      for (const rngVal of [0, 0.25, 0.5, 0.999999]) {
        const picked = pickNextScribble(grade, excluded, () => rngVal);
        expect(picked.grade).toBe(grade);
        expect(excluded.has(picked.id)).toBe(false);
      }

      const allExcluded = new Set<string>(pool.map((s) => s.id));
      expect(pickNextScribble(grade, allExcluded, () => 0).grade).toBe(grade);
      expect(pickNextScribble(grade, allExcluded, () => 0.999999).grade).toBe(grade);
    }

    const allPool = getScribblePool(undefined);
    const excludeHalf = new Set<string>(allPool.slice(0, 30).map((s) => s.id));
    for (const rngVal of [0, 0.5, 0.999999]) {
      const picked = pickNextScribble(undefined, excludeHalf, () => rngVal);
      expect(excludeHalf.has(picked.id)).toBe(false);
    }

    const all72Excluded = new Set<string>(allPool.map((s) => s.id));
    const fallbackAll = pickNextScribble(undefined, all72Excluded, () => 0.999999);
    expect(allPool.map((s) => s.id)).toContain(fallbackAll.id);
  });

  it('pickNextSlot stays on the requested side, handles null prevSlot, and rotates away from previous slot', () => {
    expect(LEFT_SCRIBBLE_SLOTS).toContain(pickNextSlot('left', null, () => 0));
    expect(LEFT_SCRIBBLE_SLOTS).toContain(pickNextSlot('left', null, () => 0.999999));
    expect(RIGHT_SCRIBBLE_SLOTS).toContain(pickNextSlot('right', null, () => 0));
    expect(RIGHT_SCRIBBLE_SLOTS).toContain(pickNextSlot('right', null, () => 0.999999));

    for (const prev of LEFT_SCRIBBLE_SLOTS) {
      for (const rngVal of [0, 0.999999]) {
        const next = pickNextSlot('left', prev, () => rngVal);
        expect(LEFT_SCRIBBLE_SLOTS).toContain(next);
        expect(next).not.toBe(prev);
      }
    }
    for (const prev of RIGHT_SCRIBBLE_SLOTS) {
      for (const rngVal of [0, 0.999999]) {
        const next = pickNextSlot('right', prev, () => rngVal);
        expect(RIGHT_SCRIBBLE_SLOTS).toContain(next);
        expect(next).not.toBe(prev);
      }
    }
  });

  it('defines 6 valid rare Easter-egg doodles disjoint from grade pools with 5% rarity constants', () => {
    expect(RARE_SCRIBBLE_CHANCE).toBe(0.05);
    expect(RARE_MIN_INITIAL_SPAWNS).toBeGreaterThanOrEqual(1);
    expect(RARE_COOLDOWN_SPAWNS).toBeGreaterThanOrEqual(1);

    const expectedIds = [
      'rare-cool-s',
      'rare-penrose-triangle',
      'rare-paper-airplane',
      'rare-fortune-teller',
      'rare-shooting-star',
      'rare-fibonacci-spiral',
    ];
    expect(RARE_NOTEBOOK_SCRIBBLES).toHaveLength(6);
    expect(RARE_NOTEBOOK_SCRIBBLES.map((s) => s.id)).toEqual(expectedIds);

    const regularIds = new Set(NOTEBOOK_SCRIBBLES.map((s) => s.id));
    const spoilerEquationPattern = /\d+\s*[+\-×÷*/]\s*\d+\s*=\s*\d+|=\s*\d+/i;

    for (const def of RARE_NOTEBOOK_SCRIBBLES) {
      expect(regularIds.has(def.id)).toBe(false);
      expect(def.grade).toBe('all');
      expect(def.kind).toBe('rare');
      expect(def.viewBox).toBe('0 0 140 110');
      expect(def.label.trim().length).toBeGreaterThan(3);
      expect(def.label).not.toMatch(/<text\b/i);
      expect(def.label).not.toMatch(spoilerEquationPattern);
      expect(def.strokes.length).toBeGreaterThanOrEqual(3);
      expect(def.strokes.length).toBeLessThanOrEqual(10);

      for (const stroke of def.strokes) {
        expect(stroke.d.trim().length).toBeGreaterThan(4);
        expect(stroke.d).not.toMatch(/<text\b/i);
        expect(VALID_INKS.has(stroke.ink)).toBe(true);
        expect(VALID_DELAYS.has(stroke.delay)).toBe(true);

        const points = extractPathPoints(stroke.d);
        expect(points.length).toBeGreaterThan(0);
        for (const pt of points) {
          expect(Number.isFinite(pt.x)).toBe(true);
          expect(Number.isFinite(pt.y)).toBe(true);
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(140);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(110);
        }

        assertNoTinySpecksOrBowties(def.id, stroke.d);

        if (stroke.dashed) {
          const moveCommands = stroke.d.match(/M/g) ?? [];
          expect(moveCommands.length, `${def.id} dashed stroke needs >= 4 M subpaths`).toBeGreaterThanOrEqual(4);
        }
      }
    }

    for (const grade of [0, 1, 2, 3, 4, 5, undefined] as const) {
      expect(getRareScribblePool(grade)).toBe(RARE_NOTEBOOK_SCRIBBLES);
    }
  });

  it('pickNextScribble gates rare doodles cleanly with allowRare, rareRng, and excludeIds', () => {
    const rareIds = new Set(RARE_NOTEBOOK_SCRIBBLES.map((s) => s.id));
    for (const grade of [0, 1, 2, 3, 4, 5, undefined] as const) {
      const pickedRare = pickNextScribble(grade, new Set(), () => 0, {
        allowRare: true,
        rareRng: () => RARE_SCRIBBLE_CHANCE - 0.001,
      });
      expect(rareIds.has(pickedRare.id)).toBe(true);
      expect(pickedRare.kind).toBe('rare');

      const pickedNormal = pickNextScribble(grade, new Set(), () => 0, {
        allowRare: true,
        rareRng: () => RARE_SCRIBBLE_CHANCE,
      });
      expect(rareIds.has(pickedNormal.id)).toBe(false);
      expect(pickedNormal.kind).not.toBe('rare');
      if (grade !== undefined) {
        expect(pickedNormal.grade).toBe(grade);
      }

      const defaultPicked = pickNextScribble(grade, new Set(), () => 0);
      expect(defaultPicked.kind).not.toBe('rare');
    }

    const excludedFive = new Set<string>([
      'rare-cool-s',
      'rare-penrose-triangle',
      'rare-paper-airplane',
      'rare-fortune-teller',
      'rare-shooting-star',
    ]);
    const onlyRemaining = pickNextScribble(3, excludedFive, () => 0.5, {
      allowRare: true,
      rareRng: () => 0,
    });
    expect(onlyRemaining.id).toBe('rare-fibonacci-spiral');

    const fallbackRare = pickNextScribble(3, rareIds, () => 0.999999, {
      allowRare: true,
      rareRng: () => 0,
    });
    expect(rareIds.has(fallbackRare.id)).toBe(true);
  });

  it('rejects tiny specks, pinched bowtie loops, and under-segmented dashed paths in regression helper', () => {
    expect(() => assertNoTinySpecksOrBowties('bad-speck', 'M20 20 l0.5 0.5')).toThrow();
    expect(() => assertNoTinySpecksOrBowties('bad-subpath', 'M20 20 L21 21')).toThrow();
    expect(() =>
      assertNoTinySpecksOrBowties(
        'bad-bowtie',
        'M30 50 C26 45, 35 45, 31 50 C35 55, 26 55, 30 50'
      )
    ).toThrow();
    expect(() =>
      assertNoTinySpecksOrBowties(
        'bad-crossed-cp',
        'M20 50 C20 42, 30 58, 30 50 C30 42, 20 58, 20 50'
      )
    ).toThrow();
    expect(() =>
      assertNoTinySpecksOrBowties(
        'good-circle',
        'M20 50 C20 43.3, 30 43.3, 30 50 C30 56.7, 20 56.7, 20 50'
      )
    ).not.toThrow();
  });
});

describe('NotebookScribblesLayer SSR markup & responsive contracts', () => {
  it.each<GradeId | undefined>([0, 1, 2, 3, 4, 5, undefined])(
    'renders compact strip, side-margin layer, and Doodles toggle without inline styles (grade=%s)',
    (grade) => {
      const html = renderToStaticMarkup(
        createElement(ClassroomProvider, null, createElement(NotebookScribblesLayer, { grade }))
      );

      expect(html).toContain('notebook-scribbles-strip');
      expect(html).toContain('notebook-scribbles-layer');
      expect(html).toContain('scribble-slot-compact-l');
      expect(html).toContain('scribble-slot-compact-r');
      expect(html).toContain('notebook-scribbles-toggle');
      expect(html).toContain('no-print');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('pointer-events-none');
      expect(html).toContain('pointer-events-auto');
      expect(html).toContain('aria-pressed="true"');
      expect(html).toContain('Doodles');
      expect(html).not.toMatch(/\sstyle\s*=/i);
    }
  );

  it('enforces class-display, reduced-motion, >=1400px side-margin framing, keypad offset, and d7..d10 CSS contracts', async () => {
    const scribblesCss = await readNotebookScribblesCss();
    const classDisplayMatch = scribblesCss.match(
      /html\.class-display\s+\.notebook-scribbles-layer,\s*html\.class-display\s+\.notebook-scribbles-strip,\s*html\.class-display\s+\.notebook-scribbles-toggle\s*\{[^}]*display:\s*none;/
    );
    const reducedMotionMatch = scribblesCss.match(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.notebook-scribbles-layer,\s*\.notebook-scribbles-strip,\s*\.notebook-scribbles-toggle\s*\{[^}]*display:\s*none;/
    );
    expect(classDisplayMatch).not.toBeNull();
    expect(reducedMotionMatch).not.toBeNull();

    const mq1400Idx = scribblesCss.search(/@media\s*\(min-width:\s*1400px\)\s*\{/);
    const mq1536Idx = scribblesCss.search(/@media\s*\(min-width:\s*1536px\)\s*\{/);
    const classDisplayIdx = classDisplayMatch?.index ?? -1;
    const reducedMotionIdx = reducedMotionMatch?.index ?? -1;
    expect(mq1400Idx).toBeGreaterThan(-1);
    expect(mq1536Idx).toBeGreaterThan(mq1400Idx);
    expect(classDisplayIdx).toBeGreaterThan(mq1400Idx);
    expect(classDisplayIdx).toBeGreaterThan(mq1536Idx);
    expect(reducedMotionIdx).toBeGreaterThan(mq1400Idx);
    expect(reducedMotionIdx).toBeGreaterThan(mq1536Idx);

    expect(scribblesCss).toContain('calc(50% + ');
    expect(scribblesCss).toContain('.scribble-item-compact');
    expect(scribblesCss).toMatch(/\.notebook-scribbles-toggle\.notebook-scribbles-toggle-keypad\s*\{[^}]*bottom:\s*356px;/);
    expect(scribblesCss).toMatch(
      /@media\s*\(min-width:\s*1400px\)\s*and\s*\(max-height:\s*600px\)\s*\{\s*\.notebook-scribbles-toggle\.notebook-scribbles-toggle-keypad\s*\{[^}]*left:\s*0\.75rem;[^}]*right:\s*auto;[^}]*bottom:\s*0\.75rem;[^}]*\}[\s\S]*?\.scribble-slot-tr\s*\{[^}]*top:\s*4\.75rem;/
    );

    const mq1536ShortMatch = scribblesCss.match(
      /@media\s*\(min-width:\s*1536px\)\s*and\s*\(max-height:\s*600px\)\s*\{\s*\.scribble-item\s*\{[^}]*width:\s*7\.75rem;[^}]*height:\s*6\.1rem;/
    );
    expect(mq1536ShortMatch).not.toBeNull();
    const mq1536ShortIdx = mq1536ShortMatch?.index ?? -1;
    expect(mq1536ShortIdx).toBeGreaterThan(mq1536Idx);
    expect(classDisplayIdx).toBeGreaterThan(mq1536ShortIdx);
    expect(reducedMotionIdx).toBeGreaterThan(mq1536ShortIdx);

    for (const delay of ['d7', 'd8', 'd9', 'd10']) {
      expect(scribblesCss).toContain(`.scribble-${delay}`);
    }

    const dashedBlockMatch = scribblesCss.match(/\.scribble-stroke-dashed\s*\{([^}]*)\}/);
    expect(dashedBlockMatch).not.toBeNull();
    expect(dashedBlockMatch?.[1]).not.toContain('stroke-dasharray');

    const scratchToggleRules = Array.from(
      scribblesCss.matchAll(/#app-shell\.app-shell-scratch-[^{]*\.notebook-scribbles-toggle[^{]*\{([^}]*)\}/g)
    );
    expect(scratchToggleRules.length).toBeGreaterThanOrEqual(5);
    for (const [, body] of scratchToggleRules) {
      expect(body).not.toMatch(/\bdisplay\s*:/);
      if (/\bright\s*:(?!\s*auto\b)/.test(body)) {
        expect(body).toMatch(/\bleft\s*:\s*auto;/);
      }
      if (/\bleft\s*:(?!\s*auto\b)/.test(body)) {
        expect(body).toMatch(/\bright\s*:\s*auto;/);
      }
    }

    expect(scribblesCss).toMatch(
      /#app-shell\.app-shell-scratch-bottom\s+\.notebook-scribbles-toggle\.notebook-scribbles-toggle-keypad\s*\{[^}]*\bleft\s*:\s*auto;[^}]*\bright\s*:\s*1rem;|#app-shell\.app-shell-scratch-bottom\s+\.notebook-scribbles-toggle\.notebook-scribbles-toggle-keypad\s*\{[^}]*\bright\s*:\s*1rem;[^}]*\bleft\s*:\s*auto;/
    );
    expect(scribblesCss).toMatch(
      /@media\s*\(min-width:\s*1400px\)\s*and\s*\(max-height:\s*600px\)[\s\S]*?#app-shell\.app-shell-scratch-bottom\s+\.notebook-scribbles-toggle\.notebook-scribbles-toggle-keypad\s*\{[^}]*\bleft\s*:\s*auto;[^}]*\bright\s*:\s*1rem;/
    );

    expect(scribblesCss).toMatch(/\.scribble-ink-graphite\s*\{[^}]*rgba\(116,\s*106,\s*92,\s*0\.29\)/);
    for (const [inkName, rgbPrefix] of [
      ['amber', '217,\\s*119,\\s*6'],
      ['emerald', '16,\\s*185,\\s*129'],
      ['indigo', '99,\\s*102,\\s*241'],
      ['teal', '15,\\s*118,\\s*110'],
      ['rose', '225,\\s*29,\\s*72'],
    ] as const) {
      const inkMatch = scribblesCss.match(
        new RegExp(`\\.scribble-ink-${inkName}\\s*\\{[^}]*rgba\\(${rgbPrefix},\\s*(0\\.\\d+)\\)`)
      );
      expect(inkMatch, `missing .scribble-ink-${inkName} opacity rule`).not.toBeNull();
      const alpha = Number(inkMatch?.[1]);
      expect(alpha).toBeGreaterThanOrEqual(0.25);
      expect(alpha).toBeLessThanOrEqual(0.27);
    }
  });

  it('enforces rolling 5-doodle anti-repeat window helpers and in-memory ref usage without persistent storage', () => {
    expect(RECENT_SCRIBBLE_WINDOW).toBe(5);

    let recent: string[] = [];
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      recent = pushRecentScribbleId(recent, id);
    }
    expect(recent).toEqual(['c', 'd', 'e', 'f', 'g']);

    // Re-pushing an existing ID moves it to the end without creating duplicates
    expect(pushRecentScribbleId(['a', 'b', 'c', 'd', 'e'], 'b')).toEqual(['a', 'c', 'd', 'e', 'b']);
    expect(pushRecentScribbleId(['a', 'b'], 'c', 0)).toEqual([]);

    const excludeSet = buildScribbleExcludeSet(['id-1', 'id-2'], 'active-other', 'prev-own', 'last-rare');
    expect(Array.from(excludeSet).sort()).toEqual([
      'active-other',
      'id-1',
      'id-2',
      'last-rare',
      'prev-own',
    ]);

    // Simulate alternating left/right picks over 12 spawns within a grade pool (12 items)
    let simRecent: string[] = [];
    const active: { left: string | null; right: string | null } = { left: null, right: null };
    const last: { left: string | null; right: string | null } = { left: null, right: null };
    const sequence: string[] = [];
    let rngStep = 0;
    const deterministicRng = () => {
      rngStep = (rngStep + 1) % 7;
      return rngStep / 7;
    };

    for (let step = 0; step < 12; step++) {
      const side: 'left' | 'right' = step % 2 === 0 ? 'left' : 'right';
      const otherSide: 'left' | 'right' = side === 'left' ? 'right' : 'left';
      const exclude = buildScribbleExcludeSet(simRecent, active[otherSide], last[side], null);
      const picked = pickNextScribble(2, exclude, deterministicRng);
      expect(simRecent).not.toContain(picked.id);
      simRecent = pushRecentScribbleId(simRecent, picked.id);
      active[side] = picked.id;
      last[side] = picked.id;
      sequence.push(picked.id);
    }

    for (let idx = 0; idx < sequence.length; idx++) {
      const windowSlice = sequence.slice(Math.max(0, idx - RECENT_SCRIBBLE_WINDOW), idx);
      expect(windowSlice).not.toContain(sequence[idx]);
    }

    expect(scribblesLayerSource).toContain('RECENT_SCRIBBLE_WINDOW = 5');
    expect(scribblesLayerSource).toContain('recentIdsRef');
    expect(scribblesLayerSource).toContain('pushRecentScribbleId');
    expect(scribblesLayerSource).toContain('buildScribbleExcludeSet');
    expect(scribblesLayerSource).not.toMatch(/\b(?:localStorage|sessionStorage|indexedDB|caches|document\.cookie)\b/);
  });

  it('wires App.tsx with AppHeader before NotebookScribblesLayer, preserves navigation crash recovery, and removes old 640px animation cutoff', () => {
    const headerIdx = appSource.indexOf('<AppHeader');
    const scribblesIdx = appSource.indexOf('<NotebookScribblesLayer');
    const contentIdx = appSource.indexOf('<div className="relative z-10">');
    const boundaryIdx = appSource.indexOf('<StudioErrorBoundary', contentIdx);

    expect(headerIdx).toBeGreaterThan(-1);
    expect(scribblesIdx).toBeGreaterThan(headerIdx);
    expect(contentIdx).toBeGreaterThan(scribblesIdx);
    expect(boundaryIdx).toBeGreaterThan(contentIdx);

    for (const symbol of [
      'StudioErrorBoundary',
      'retryableLazy',
      'boundaryResetSeq',
      'navigateAndReset',
      'boundaryResetKey',
    ]) {
      expect(appSource).toContain(symbol);
    }
    expect(appSource).toContain('resetKey={boundaryResetKey}');

    expect(scribblesLayerSource).not.toContain('MIN_SCRIBBLE_WIDTH_PX');
    expect(scribblesLayerSource).toContain('SIDE_MARGIN_MIN_WIDTH_PX = 1400');
    expect(scribblesLayerSource).toContain('keypadOpenRef.current = keypadOpen');
    expect(scribblesLayerSource).toContain('layoutModeRef.current = layoutMode');
  });

  it('renderScribbleSvg emits pathLength="1", scribble-ink-*, scribble-d*, and scribble-stroke-dashed SVG markup', () => {
    const dashedDef = NOTEBOOK_SCRIBBLES.find((s) => s.strokes.some((st) => st.dashed));
    const g5CoordAxes = NOTEBOOK_SCRIBBLES.find((s) => s.id === 'g5-coord-axes');
    expect(dashedDef).toBeDefined();
    expect(g5CoordAxes).toBeDefined();

    const activeCompact: ActiveScribble = {
      instanceId: 1,
      scribble: dashedDef!,
      slot: 'tl',
    };
    const compactHtml = renderToStaticMarkup(renderScribbleSvg(activeCompact, 'scribble-item-compact'));
    expect(compactHtml).toContain('viewBox="0 0 140 110"');
    expect(compactHtml).toContain('class="scribble-item scribble-item-compact"');
    expect(compactHtml).toContain('pathLength="1"');
    expect(compactHtml).toContain('scribble-ink-');
    expect(compactHtml).toContain('scribble-d');
    expect(compactHtml).toContain('scribble-stroke-dashed');
    expect(compactHtml).not.toMatch(/\sstyle\s*=/i);

    const activeSide: ActiveScribble = {
      instanceId: 2,
      scribble: {
        ...g5CoordAxes!,
        strokes: [
          { d: 'M 20 80 L 120 80', ink: 'graphite', delay: 'd1' },
          { d: 'M 20 20 L 20 80', ink: 'teal', delay: 'd10', dashed: true },
        ],
      },
      slot: 'tr',
    };
    const sideHtml = renderToStaticMarkup(renderScribbleSvg(activeSide, 'scribble-slot-tr'));
    expect(sideHtml).toContain('class="scribble-item scribble-slot-tr"');
    expect(sideHtml).toContain('class="scribble-stroke scribble-ink-graphite scribble-d1"');
    expect(sideHtml).toContain('class="scribble-stroke scribble-ink-teal scribble-d10 scribble-stroke-dashed"');
    expect(sideHtml.match(/pathLength="1"/g)).toHaveLength(2);
    expect(sideHtml).not.toMatch(/\sstyle\s*=/i);

    for (const [idx, rareDef] of RARE_NOTEBOOK_SCRIBBLES.entries()) {
      const rareActive: ActiveScribble = {
        instanceId: 100 + idx,
        scribble: rareDef,
        slot: 'tl',
      };
      const rareHtml = renderToStaticMarkup(renderScribbleSvg(rareActive, 'scribble-slot-tl'));
      expect(rareHtml).toContain('viewBox="0 0 140 110"');
      expect(rareHtml).toContain('class="scribble-item scribble-slot-tl scribble-item-rare"');
      expect(rareHtml.match(/pathLength="1"/g)).toHaveLength(rareDef.strokes.length);
      expect(rareHtml).toMatch(/scribble-ink-(?:graphite|amber|emerald|indigo|teal|rose)/);
      expect(rareHtml).toMatch(/scribble-d(?:[1-9]|10)/);
      expect(rareHtml).not.toMatch(/\sstyle\s*=/i);
    }
  });

  it.each([
    {
      name: 'Quiet mode (scribblesEnabled=false)',
      override: { scribblesEnabled: false, keypadOpen: false },
      expectedPressed: 'false',
      expectedLabel: 'Quiet',
      expectCompactSlots: false,
      expectKeypadClass: false,
    },
    {
      name: 'Doodles mode with keypad open (keypadOpen=true)',
      override: { scribblesEnabled: true, keypadOpen: true },
      expectedPressed: 'true',
      expectedLabel: 'Doodles',
      expectCompactSlots: true,
      expectKeypadClass: true,
    },
    {
      name: 'Quiet mode with keypad open (scribblesEnabled=false, keypadOpen=true)',
      override: { scribblesEnabled: false, keypadOpen: true },
      expectedPressed: 'false',
      expectedLabel: 'Quiet',
      expectCompactSlots: false,
      expectKeypadClass: true,
    },
  ])(
    'renders classroom toggle & compact slots accurately for $name',
    ({ override, expectedPressed, expectedLabel, expectCompactSlots, expectKeypadClass }) => {
      mockClassroomOverride.current = override;
      const html = renderToStaticMarkup(createElement(NotebookScribblesLayer, { grade: 4 }));

      expect(html).toContain(`aria-pressed="${expectedPressed}"`);
      expect(html).toContain(`<span>${expectedLabel}</span>`);
      expect(html).not.toMatch(/\sstyle\s*=/i);

      if (expectCompactSlots) {
        expect(html).toContain('scribble-slot-compact-l');
        expect(html).toContain('scribble-slot-compact-r');
        expect(html).toContain('justify-between');
      } else {
        expect(html).not.toContain('scribble-slot-compact-l');
        expect(html).not.toContain('scribble-slot-compact-r');
        expect(html).toContain('justify-end');
      }

      if (expectKeypadClass) {
        expect(html).toContain('notebook-scribbles-toggle-keypad');
      } else {
        expect(html).not.toContain('notebook-scribbles-toggle-keypad');
      }
    }
  );
});
