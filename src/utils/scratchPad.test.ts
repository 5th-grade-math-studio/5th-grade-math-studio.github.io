import { describe, expect, it, vi } from 'vitest';
import {
  SCRATCH_ERASER_WIDTH,
  SCRATCH_FLOAT_MIN_HEIGHT,
  SCRATCH_FLOAT_MIN_WIDTH,
  SCRATCH_FOCUS_INKS,
  SCRATCH_FOCUS_PEN_WIDTH,
  SCRATCH_INKS,
  SCRATCH_PEN_WIDTH,
  clampFloatOffset,
  clampFloatSize,
  computeInitialFloatOffset,
  createInitialScratchPadState,
  drawScratchCurveStep,
  drawScratchDot,
  drawScratchStroke,
  getAllowedScratchInks,
  getScratchInkHex,
  getScratchPenWidth,
  normalizeScratchInkForPolicy,
  parseExitTicketPadSetting,
  renderScratchStrokes,
  resolveEffectiveDockMode,
  resolveEffectiveScratchPadPolicy,
  scratchPadReducer,
  type ScratchInkId,
  type ScratchStroke,
} from './scratchPad.ts';

function createMockCanvasContext() {
  const ops: Array<{ op: string; args?: unknown[]; gco?: string; strokeStyle?: string; fillStyle?: string; lineWidth?: number }> = [];
  const stateStack: Array<{ gco: string; strokeStyle: string; fillStyle: string; lineWidth: number }> = [];

  const ctx = {
    globalCompositeOperation: 'source-over',
    strokeStyle: '#000000',
    fillStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    save: vi.fn(() => {
      stateStack.push({
        gco: ctx.globalCompositeOperation,
        strokeStyle: String(ctx.strokeStyle),
        fillStyle: String(ctx.fillStyle),
        lineWidth: ctx.lineWidth,
      });
      ops.push({ op: 'save' });
    }),
    restore: vi.fn(() => {
      const prev = stateStack.pop();
      if (prev) {
        ctx.globalCompositeOperation = prev.gco;
        ctx.strokeStyle = prev.strokeStyle;
        ctx.fillStyle = prev.fillStyle;
        ctx.lineWidth = prev.lineWidth;
      }
      ops.push({ op: 'restore' });
    }),
    setTransform: vi.fn((...args: unknown[]) => ops.push({ op: 'setTransform', args })),
    clearRect: vi.fn((...args: unknown[]) => ops.push({ op: 'clearRect', args })),
    beginPath: vi.fn(() => ops.push({ op: 'beginPath' })),
    moveTo: vi.fn((...args: unknown[]) => ops.push({ op: 'moveTo', args })),
    lineTo: vi.fn((...args: unknown[]) => ops.push({ op: 'lineTo', args })),
    quadraticCurveTo: vi.fn((...args: unknown[]) => ops.push({ op: 'quadraticCurveTo', args })),
    arc: vi.fn((...args: unknown[]) => ops.push({ op: 'arc', args })),
    fill: vi.fn(() =>
      ops.push({
        op: 'fill',
        gco: ctx.globalCompositeOperation,
        fillStyle: String(ctx.fillStyle),
        lineWidth: ctx.lineWidth,
      })
    ),
    stroke: vi.fn(() =>
      ops.push({
        op: 'stroke',
        gco: ctx.globalCompositeOperation,
        strokeStyle: String(ctx.strokeStyle),
        lineWidth: ctx.lineWidth,
      })
    ),
  };

  return { ctx: ctx as unknown as CanvasRenderingContext2D, raw: ctx, ops };
}

describe('scratchPad pure engine', () => {
  it('defines 6 classroom ink options with unique ids, labels, swatch classes, and hex colors', () => {
    expect(SCRATCH_INKS).toHaveLength(6);
    expect(new Set(SCRATCH_INKS.map((i) => i.id)).size).toBe(6);
    expect(new Set(SCRATCH_INKS.map((i) => i.label)).size).toBe(6);
    expect(new Set(SCRATCH_INKS.map((i) => i.swatchClass)).size).toBe(6);
    expect(new Set(SCRATCH_INKS.map((i) => i.hex)).size).toBe(6);

    for (const ink of SCRATCH_INKS) {
      expect(getScratchInkHex(ink.id)).toBe(ink.hex);
    }
    expect(getScratchInkHex('unknown' as ScratchInkId)).toBe(getScratchInkHex('slate'));
  });

  it('initializes default state cleanly in memory', () => {
    const initial = createInitialScratchPadState();
    expect(initial).toEqual({
      strokes: [],
      redoStack: [],
      tool: 'pen',
      inkId: 'slate',
      dockMode: null,
      floatOffset: null,
      nextStrokeId: 1,
    });
  });

  it('commits strokes, rejects empty/non-finite coordinates, and clears redoStack on new stroke', () => {
    let state = createInitialScratchPadState();

    // Invalid strokes are ignored without state mutation
    expect(scratchPadReducer(state, { type: 'commitStroke', tool: 'pen', inkId: 'slate', points: [] })).toBe(state);
    expect(
      scratchPadReducer(state, {
        type: 'commitStroke',
        tool: 'pen',
        inkId: 'slate',
        points: [{ x: 10, y: Number.NaN }],
      })
    ).toBe(state);
    expect(
      scratchPadReducer(state, {
        type: 'commitStroke',
        tool: 'pen',
        inkId: 'slate',
        points: [
          { x: 10, y: 20 },
          { x: Number.POSITIVE_INFINITY, y: 30 },
        ],
      })
    ).toBe(state);

    const mutablePts = [
      { x: 12, y: 18 },
      { x: 40, y: 55 },
    ];
    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'teal',
      points: mutablePts,
    });
    // Mutating caller array must not mutate stored stroke
    mutablePts[0].x = 999;

    expect(state.strokes).toHaveLength(1);
    expect(state.strokes[0]).toEqual({
      id: 1,
      tool: 'pen',
      inkId: 'teal',
      width: SCRATCH_PEN_WIDTH,
      points: [
        { x: 12, y: 18 },
        { x: 40, y: 55 },
      ],
    });
    expect(state.nextStrokeId).toBe(2);

    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'eraser',
      inkId: 'teal',
      points: [{ x: 20, y: 25 }],
    });
    expect(state.strokes).toHaveLength(2);
    expect(state.strokes[1].width).toBe(SCRATCH_ERASER_WIDTH);
    expect(state.nextStrokeId).toBe(3);

    // Undo moves stroke 2 onto redoStack, then a new commit clears redoStack
    state = scratchPadReducer(state, { type: 'undo' });
    expect(state.strokes).toHaveLength(1);
    expect(state.redoStack).toHaveLength(1);

    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'rose',
      points: [{ x: 5, y: 5 }],
    });
    expect(state.strokes).toHaveLength(2);
    expect(state.strokes[1].id).toBe(3);
    expect(state.redoStack).toEqual([]);
  });

  it('handles undo, redo, and clear accurately including empty-stack no-ops and preserving preferences', () => {
    let state = createInitialScratchPadState();
    expect(scratchPadReducer(state, { type: 'undo' })).toBe(state);
    expect(scratchPadReducer(state, { type: 'redo' })).toBe(state);
    expect(scratchPadReducer(state, { type: 'clear' })).toBe(state);

    state = scratchPadReducer(state, { type: 'setInk', inkId: 'indigo' });
    state = scratchPadReducer(state, { type: 'setDockMode', dockMode: 'left' });
    state = scratchPadReducer(state, { type: 'setFloatOffset', floatOffset: { x: 100, y: 120 } });
    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'indigo',
      points: [{ x: 1, y: 2 }],
    });
    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'amber',
      points: [{ x: 3, y: 4 }],
    });

    state = scratchPadReducer(state, { type: 'undo' });
    expect(state.strokes.map((s) => s.id)).toEqual([1]);
    expect(state.redoStack.map((s) => s.id)).toEqual([2]);

    state = scratchPadReducer(state, { type: 'undo' });
    expect(state.strokes).toEqual([]);
    expect(state.redoStack.map((s) => s.id)).toEqual([2, 1]);

    state = scratchPadReducer(state, { type: 'redo' });
    expect(state.strokes.map((s) => s.id)).toEqual([1]);
    expect(state.redoStack.map((s) => s.id)).toEqual([2]);

    state = scratchPadReducer(state, { type: 'redo' });
    expect(state.strokes.map((s) => s.id)).toEqual([1, 2]);
    expect(state.redoStack).toEqual([]);

    state = scratchPadReducer(state, { type: 'undo' });
    state = scratchPadReducer(state, { type: 'clear' });
    expect(state.strokes).toEqual([]);
    expect(state.redoStack).toEqual([]);
    expect(state.inkId).toBe('indigo');
    expect(state.dockMode).toBe('left');
    expect(state.floatOffset).toEqual({ x: 100, y: 120 });
  });

  it('switches tools cleanly and auto-switches eraser back to pen when choosing an ink color', () => {
    let state = createInitialScratchPadState();
    expect(scratchPadReducer(state, { type: 'setTool', tool: 'pen' })).toBe(state);

    state = scratchPadReducer(state, { type: 'setTool', tool: 'eraser' });
    expect(state.tool).toBe('eraser');

    state = scratchPadReducer(state, { type: 'setInk', inkId: 'emerald' });
    expect(state.inkId).toBe('emerald');
    expect(state.tool).toBe('pen');

    expect(scratchPadReducer(state, { type: 'setDockMode', dockMode: 'bottom' }).dockMode).toBe('bottom');
    const bottomState = scratchPadReducer(state, { type: 'setDockMode', dockMode: 'bottom' });
    expect(scratchPadReducer(bottomState, { type: 'setDockMode', dockMode: 'bottom' })).toBe(bottomState);
    expect(scratchPadReducer(bottomState, { type: 'setFloatOffset', floatOffset: null }).floatOffset).toBeNull();
  });

  it('resolves effective dock mode across mobile (<768px) and tablet/desktop (>=768px)', () => {
    expect(resolveEffectiveDockMode(null, false)).toBe('bottom');
    expect(resolveEffectiveDockMode('right', false)).toBe('bottom');
    expect(resolveEffectiveDockMode('left', false)).toBe('bottom');
    expect(resolveEffectiveDockMode('float', false)).toBe('bottom');
    expect(resolveEffectiveDockMode('bottom', false)).toBe('bottom');

    expect(resolveEffectiveDockMode(null, true)).toBe('right');
    expect(resolveEffectiveDockMode('left', true)).toBe('left');
    expect(resolveEffectiveDockMode('bottom', true)).toBe('bottom');
    expect(resolveEffectiveDockMode('float', true)).toBe('float');
  });

  it('computes initial float position below AppHeader and clamps drag coordinates inside viewport', () => {
    const initial = computeInitialFloatOffset(440, 420, 76, 1280, 800);
    expect(initial).toEqual({ x: 824, y: 88 });
    expect(initial.y).toBeGreaterThanOrEqual(76 + 12);

    // Tall Class Display header pushes initial float offset lower
    const classDisplayInitial = computeInitialFloatOffset(440, 420, 140, 1280, 800);
    expect(classDisplayInitial.y).toBe(152);

    // Off-screen / negative / header-overlapping offsets get clamped safely
    const bounds = { panelWidth: 440, panelHeight: 420, headerBottom: 80, viewportW: 1280, viewportH: 800 };
    expect(clampFloatOffset({ x: -100, y: 0 }, bounds)).toEqual({ x: 12, y: 92 });
    expect(clampFloatOffset({ x: 2000, y: 2000 }, bounds)).toEqual({ x: 828, y: 368 });
    expect(clampFloatOffset({ x: Number.NaN, y: Number.POSITIVE_INFINITY }, bounds)).toEqual({ x: 12, y: 92 });
  });

  it('renders pen dots, 2-point lines, multi-point quadratic curves, and isolated destination-out erasers on 2D canvas', () => {
    const { ctx, raw, ops } = createMockCanvasContext();

    const strokes: ScratchStroke[] = [
      { id: 1, tool: 'pen', inkId: 'slate', width: 3, points: [{ x: 10, y: 20 }] },
      {
        id: 2,
        tool: 'pen',
        inkId: 'rose',
        width: 3,
        points: [
          { x: 15, y: 25 },
          { x: 45, y: 55 },
        ],
      },
      {
        id: 3,
        tool: 'pen',
        inkId: 'teal',
        width: 3,
        points: [
          { x: 20, y: 30 },
          { x: 40, y: 50 },
          { x: 70, y: 40 },
          { x: 90, y: 80 },
        ],
      },
      {
        id: 4,
        tool: 'eraser',
        inkId: 'teal',
        width: 20,
        points: [
          { x: 30, y: 30 },
          { x: 60, y: 60 },
        ],
      },
      {
        id: 5,
        tool: 'pen',
        inkId: 'emerald',
        width: 3,
        points: [{ x: 80, y: 90 }],
      },
    ];

    renderScratchStrokes(ctx, strokes, 360, 480, 2);

    expect(raw.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(raw.clearRect).toHaveBeenCalledWith(0, 0, 360, 480);

    // Every save() is paired with a restore(), and globalCompositeOperation returns to source-over
    const saveCount = ops.filter((o) => o.op === 'save').length;
    const restoreCount = ops.filter((o) => o.op === 'restore').length;
    expect(saveCount).toBe(restoreCount);
    expect(raw.globalCompositeOperation).toBe('source-over');

    // Dot stroke 1 & 5 used arc + fill; stroke 5 remained source-over emerald (not destination-out)
    const fills = ops.filter((o) => o.op === 'fill');
    expect(fills).toHaveLength(2);
    expect(fills[0]).toMatchObject({ gco: 'source-over', fillStyle: '#1E293B', lineWidth: 3 });
    expect(fills[1]).toMatchObject({ gco: 'source-over', fillStyle: '#047857', lineWidth: 3 });
    expect(raw.arc).toHaveBeenCalledWith(10, 20, 1.5, 0, Math.PI * 2);

    // Multi-point stroke 3 used quadraticCurveTo + final lineTo
    expect(raw.quadraticCurveTo).toHaveBeenCalledTimes(2);
    expect(raw.quadraticCurveTo).toHaveBeenNthCalledWith(1, 40, 50, 55, 45);
    expect(raw.quadraticCurveTo).toHaveBeenNthCalledWith(2, 70, 40, 80, 60);

    // Eraser stroke 4 used destination-out with width 20
    const strokeCalls = ops.filter((o) => o.op === 'stroke');
    expect(strokeCalls).toHaveLength(3);
    expect(strokeCalls[0]).toMatchObject({ gco: 'source-over', strokeStyle: '#BE123C', lineWidth: 3 });
    expect(strokeCalls[1]).toMatchObject({ gco: 'source-over', strokeStyle: '#0F766E', lineWidth: 3 });
    expect(strokeCalls[2]).toMatchObject({ gco: 'destination-out', lineWidth: 20 });

    // Empty stroke passed directly to drawScratchStroke is a safe no-op
    const beforeOps = ops.length;
    drawScratchStroke(ctx, { tool: 'pen', inkId: 'slate', width: 3, points: [] });
    expect(ops.length).toBe(beforeOps);

    // Incremental helpers handle invalid dpr gracefully
    drawScratchDot(ctx, { x: 5, y: 6 }, 'pen', 'amber', 3, 0);
    expect(raw.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);
    drawScratchCurveStep(ctx, { x: 5, y: 6 }, { x: 10, y: 12 }, { x: 15, y: 14 }, 'eraser', 'slate', 20, Number.NaN);
    expect(raw.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);
  });

  it('handles degenerate viewports, negative/infinite bounds, zero-size canvas, and high-volume undo/redo stress cleanly', () => {
    // Viewport smaller than panel size & header + panel taller than viewport
    const tightBounds = {
      panelWidth: 440,
      panelHeight: 420,
      headerBottom: 110,
      viewportW: 300,
      viewportH: 320,
    };
    expect(clampFloatOffset({ x: 500, y: 500 }, tightBounds)).toEqual({ x: 12, y: 122 });
    expect(clampFloatOffset({ x: Number.NEGATIVE_INFINITY, y: -50 }, tightBounds)).toEqual({ x: 12, y: 122 });

    // Negative / NaN / zero headerBottom & viewport fallbacks
    expect(
      clampFloatOffset(
        { x: -0, y: -0 },
        { panelWidth: 0, panelHeight: -10, headerBottom: -20, viewportW: 0, viewportH: Number.NaN }
      )
    ).toEqual({ x: 12, y: 12 });
    expect(computeInitialFloatOffset(440, 420, 0, 320, 480)).toEqual({ x: 12, y: 12 });

    // Zero-dimension canvas & negative/infinite DPR in renderScratchStrokes
    const { ctx, raw } = createMockCanvasContext();
    renderScratchStrokes(
      ctx,
      [{ id: 1, tool: 'pen', inkId: 'slate', width: 3, points: [{ x: 1, y: 2 }] }],
      0,
      0,
      -2
    );
    expect(raw.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);
    expect(raw.clearRect).toHaveBeenLastCalledWith(0, 0, 0, 0);

    renderScratchStrokes(ctx, [], 100, 100, Number.POSITIVE_INFINITY);
    expect(raw.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);

    // High-volume stroke + rapid undo/redo/clear stress
    let state = createInitialScratchPadState();
    for (let i = 0; i < 500; i += 1) {
      state = scratchPadReducer(state, {
        type: 'commitStroke',
        tool: i % 5 === 0 ? 'eraser' : 'pen',
        inkId: SCRATCH_INKS[i % SCRATCH_INKS.length].id,
        points: [
          { x: i, y: i },
          { x: i + 5, y: i + 10 },
        ],
      });
    }
    expect(state.strokes).toHaveLength(500);
    expect(state.nextStrokeId).toBe(501);

    for (let i = 0; i < 200; i += 1) {
      state = scratchPadReducer(state, { type: 'undo' });
    }
    expect(state.strokes).toHaveLength(300);
    expect(state.redoStack).toHaveLength(200);

    for (let i = 0; i < 100; i += 1) {
      state = scratchPadReducer(state, { type: 'redo' });
    }
    expect(state.strokes).toHaveLength(400);
    expect(state.redoStack).toHaveLength(100);

    state = scratchPadReducer(state, { type: 'clear' });
    expect(state.strokes).toEqual([]);
    expect(state.redoStack).toEqual([]);
    expect(state.nextStrokeId).toBe(501);
  });

  it('enforces Focus Mode and Off policy rules for inks, pen width, docking, and reducer transitions', () => {
    expect(SCRATCH_FOCUS_INKS.map((ink) => ink.id)).toEqual(['slate', 'teal']);
    expect(getAllowedScratchInks('standard')).toEqual(SCRATCH_INKS);
    expect(getAllowedScratchInks('focus')).toEqual(SCRATCH_FOCUS_INKS);
    expect(getAllowedScratchInks('off')).toEqual([]);

    expect(getScratchPenWidth('standard')).toBe(SCRATCH_PEN_WIDTH);
    expect(getScratchPenWidth('focus')).toBe(SCRATCH_FOCUS_PEN_WIDTH);
    expect(getScratchPenWidth('off')).toBe(SCRATCH_PEN_WIDTH);

    expect(normalizeScratchInkForPolicy('rose', 'standard')).toBe('rose');
    expect(normalizeScratchInkForPolicy('teal', 'focus')).toBe('teal');
    expect(normalizeScratchInkForPolicy('slate', 'focus')).toBe('slate');
    expect(normalizeScratchInkForPolicy('rose', 'focus')).toBe('slate');
    expect(normalizeScratchInkForPolicy('amber', 'focus')).toBe('slate');

    expect(parseExitTicketPadSetting(undefined)).toBe('focus');
    expect(parseExitTicketPadSetting('focus')).toBe('focus');
    expect(parseExitTicketPadSetting('standard')).toBe('focus');
    expect(parseExitTicketPadSetting('off')).toBe('off');

    // Focus mode disallows float on desktop and still forces bottom on mobile
    expect(resolveEffectiveDockMode('float', true, 'focus')).toBe('right');
    expect(resolveEffectiveDockMode('left', true, 'focus')).toBe('left');
    expect(resolveEffectiveDockMode('bottom', true, 'focus')).toBe('bottom');
    expect(resolveEffectiveDockMode('float', false, 'focus')).toBe('bottom');
    expect(resolveEffectiveDockMode('float', true, 'standard')).toBe('float');

    // Custom Focus pen width is stored cleanly on commitStroke
    let state = createInitialScratchPadState();
    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'teal',
      width: SCRATCH_FOCUS_PEN_WIDTH,
      points: [{ x: 10, y: 12 }],
    });
    expect(state.strokes[0].width).toBe(SCRATCH_FOCUS_PEN_WIDTH);

    // applyPolicy('focus') snaps float -> right and non-focus ink -> slate
    state = scratchPadReducer(state, { type: 'setInk', inkId: 'rose' });
    state = scratchPadReducer(state, { type: 'setDockMode', dockMode: 'float' });
    const focused = scratchPadReducer(state, { type: 'applyPolicy', policy: 'focus' });
    expect(focused.inkId).toBe('slate');
    expect(focused.dockMode).toBe('right');
    expect(scratchPadReducer(focused, { type: 'applyPolicy', policy: 'focus' })).toBe(focused);

    // applyPolicy('off') clears strokes and redo stack
    const undone = scratchPadReducer(focused, { type: 'undo' });
    expect(undone.redoStack).toHaveLength(1);
    const disabled = scratchPadReducer(undone, { type: 'applyPolicy', policy: 'off' });
    expect(disabled.strokes).toEqual([]);
    expect(disabled.redoStack).toEqual([]);
    expect(scratchPadReducer(disabled, { type: 'applyPolicy', policy: 'off' })).toBe(disabled);
  });

  it('resolves effective Scratch Pad policy so Exit Ticket locks always override user Focus Mode toggle', () => {
    expect(resolveEffectiveScratchPadPolicy('standard', false)).toBe('standard');
    expect(resolveEffectiveScratchPadPolicy('standard', true)).toBe('focus');
    expect(resolveEffectiveScratchPadPolicy('focus', false)).toBe('focus');
    expect(resolveEffectiveScratchPadPolicy('focus', true)).toBe('focus');
    expect(resolveEffectiveScratchPadPolicy('off', false)).toBe('off');
    expect(resolveEffectiveScratchPadPolicy('off', true)).toBe('off');
  });

  it('clamps floating scratch pad dimensions against floatOffset and viewport bounds', () => {
    // Enforces minimum 320x280 floor
    expect(clampFloatSize({ width: 120, height: 90 }, { x: 40, y: 90 }, { width: 1440, height: 900 })).toEqual({
      width: SCRATCH_FLOAT_MIN_WIDTH,
      height: SCRATCH_FLOAT_MIN_HEIGHT,
    });

    // Bounds maxWidth/maxHeight against viewport - offset - 12
    expect(
      clampFloatSize({ width: 900, height: 850 }, { x: 800, y: 200 }, { width: 1440, height: 900 })
    ).toEqual({
      width: 1440 - 800 - 12,
      height: 900 - 200 - 12,
    });

    // Null offset defaults to 12px margin and preserves valid intermediate size
    expect(clampFloatSize({ width: 520.4, height: 460.6 }, null, { width: 1920, height: 1080 })).toEqual({
      width: 520,
      height: 461,
    });

    // Non-finite inputs fall back safely
    expect(
      clampFloatSize(
        { width: Number.NaN, height: Number.POSITIVE_INFINITY },
        { x: Number.NaN, y: -20 },
        { width: 0, height: -5 }
      )
    ).toEqual({
      width: SCRATCH_FLOAT_MIN_WIDTH,
      height: SCRATCH_FLOAT_MIN_HEIGHT,
    });
  });

  it('updates and resets floatSize via setFloatSize while preserving size across clear and dock switches', () => {
    let state = createInitialScratchPadState();
    expect(scratchPadReducer(state, { type: 'setFloatSize', floatSize: null })).toBe(state);
    expect(
      scratchPadReducer(state, { type: 'setFloatSize', floatSize: { width: 0, height: 300 } })
    ).toBe(state);
    expect(
      scratchPadReducer(state, { type: 'setFloatSize', floatSize: { width: 400, height: Number.NaN } })
    ).toBe(state);

    state = scratchPadReducer(state, { type: 'setFloatSize', floatSize: { width: 540.4, height: 480.7 } });
    expect(state.floatSize).toEqual({ width: 540, height: 481 });

    // Preserved across clear and dock switches
    state = scratchPadReducer(state, {
      type: 'commitStroke',
      tool: 'pen',
      inkId: 'slate',
      points: [{ x: 10, y: 10 }],
    });
    state = scratchPadReducer(state, { type: 'setDockMode', dockMode: 'right' });
    state = scratchPadReducer(state, { type: 'clear' });
    expect(state.floatSize).toEqual({ width: 540, height: 481 });

    state = scratchPadReducer(state, { type: 'setFloatSize', floatSize: null });
    expect(state.floatSize).toBeNull();
    expect(scratchPadReducer(state, { type: 'setFloatSize', floatSize: null })).toBe(state);
  });

  it('clamps stale wide-viewport floatOffset at drag start after a passive viewport shrink', () => {
    const staleWideOffset = computeInitialFloatOffset(520, 480, 76, 1920, 1080);
    expect(staleWideOffset.x).toBe(1920 - 520 - 16);

    // After passive shrink to 1024x768, visual/drag start must clamp to 1024 - 440 - 12 = 572
    const shrunkBounds = {
      panelWidth: 440,
      panelHeight: 420,
      headerBottom: 76,
      viewportW: 1024,
      viewportH: 768,
    };
    const dragOrigin = clampFloatOffset(staleWideOffset, shrunkBounds);
    expect(dragOrigin).toEqual({ x: 572, y: 88 });

    // Dragging left by 40px immediately moves left to 532 instead of staying stuck at 572
    const afterDragLeft = clampFloatOffset({ x: dragOrigin.x - 40, y: dragOrigin.y }, shrunkBounds);
    expect(afterDragLeft).toEqual({ x: 532, y: 88 });
  });
});
