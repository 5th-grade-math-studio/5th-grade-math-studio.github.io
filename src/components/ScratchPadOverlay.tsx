import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Eraser,
  Grid2x2,
  GripHorizontal,
  Lock,
  Move,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PenLine,
  PenTool,
  Redo2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import {
  SCRATCH_ERASER_WIDTH,
  clampFloatOffset,
  clampFloatSize,
  computeInitialFloatOffset,
  drawScratchCurveStep,
  drawScratchDot,
  getAllowedScratchInks,
  getScratchPenWidth,
  normalizeScratchInkForPolicy,
  renderScratchStrokes,
  resolveEffectiveDockMode,
  type ScratchDockMode,
  type ScratchInkId,
  type ScratchOffset,
  type ScratchPoint,
  type ScratchSize,
  type ScratchTool,
} from '../utils/scratchPad.ts';

interface ActiveDrawState {
  pointerId: number;
  tool: ScratchTool;
  inkId: ScratchInkId;
  width: number;
  points: ScratchPoint[];
  lastMid: ScratchPoint;
}

interface ActiveDragState {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  panelWidth: number;
  panelHeight: number;
  headerBottom: number;
  viewportW: number;
  viewportH: number;
  latestOffset: ScratchOffset;
}

interface ActiveResizeState {
  pointerId: number;
  startX: number;
  startY: number;
  originW: number;
  originH: number;
  panelOffset: ScratchOffset;
  viewportW: number;
  viewportH: number;
  latestSize: ScratchSize;
}

function readHeaderBottom(): number {
  if (typeof document === 'undefined') return 72;
  const headerEl = document.querySelector('header');
  const rectBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--app-header-bottom').trim();
  const parsed = Number.parseFloat(raw);
  const varBottom = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  const best = Math.max(rectBottom, varBottom);
  return best > 0 ? best : 72;
}

function isEditableEventTarget(e: KeyboardEvent): boolean {
  const target = (e.target instanceof Element ? e.target : document.activeElement) as Element | null;
  if (!target) return false;
  const tag = target.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target instanceof HTMLElement && target.isContentEditable;
}

function toCanvasPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number): ScratchPoint {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

export function ScratchPadOverlay() {
  const {
    classDisplay,
    keypadOpen,
    playSound,
    scratchPadOpen,
    scratchPadPolicy,
    effectiveScratchPadPolicy,
    toggleScratchPadFocus,
    closeScratchPad,
    scratchPadState,
    commitScratchStroke,
    undoScratchStroke,
    redoScratchStroke,
    clearScratchPad,
    setScratchTool,
    setScratchInk,
    setScratchDockMode,
    setScratchFloatOffset,
    setScratchFloatSize,
  } = useClassroom();

  const asideRef = useRef<HTMLElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeDrawRef = useRef<ActiveDrawState | null>(null);
  const activeDragRef = useRef<ActiveDragState | null>(null);
  const activeResizeRef = useRef<ActiveResizeState | null>(null);
  const strokesRef = useRef(scratchPadState.strokes);
  strokesRef.current = scratchPadState.strokes;
  const floatOffsetRef = useRef(scratchPadState.floatOffset);
  floatOffsetRef.current = scratchPadState.floatOffset;
  const floatSizeRef = useRef(scratchPadState.floatSize ?? null);
  floatSizeRef.current = scratchPadState.floatSize ?? null;

  const [isMdUp, setIsMdUp] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setIsMdUp(window.innerWidth >= 768);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isFocusLocked = scratchPadPolicy === 'focus';
  const isFocusMode = effectiveScratchPadPolicy === 'focus';
  const allowedInks = getAllowedScratchInks(effectiveScratchPadPolicy);
  const penWidth = getScratchPenWidth(effectiveScratchPadPolicy);
  const effectiveDockMode = resolveEffectiveDockMode(
    scratchPadState.dockMode,
    isMdUp,
    effectiveScratchPadPolicy
  );

  const replayCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const cssWidth = rect.width;
    const cssHeight = rect.height;
    if (cssWidth <= 0 || cssHeight <= 0) return;

    const dpr =
      typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
        ? window.devicePixelRatio
        : 1;
    const backingW = Math.max(1, Math.round(cssWidth * dpr));
    const backingH = Math.max(1, Math.round(cssHeight * dpr));

    if (canvas.width !== backingW) canvas.width = backingW;
    if (canvas.height !== backingH) canvas.height = backingH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderScratchStrokes(ctx, strokesRef.current, cssWidth, cssHeight, dpr);
  }, []);

  // Observe canvas container size changes cleanly (decoupled from canvas attributes)
  useEffect(() => {
    if (!scratchPadOpen) return;
    const wrap = canvasWrapRef.current;
    if (!wrap) return;

    replayCanvas();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      replayCanvas();
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [scratchPadOpen, effectiveDockMode, keypadOpen, classDisplay, replayCanvas]);

  // Replay whenever strokes change (commit / undo / redo / clear) or pad reopens
  useEffect(() => {
    if (!scratchPadOpen) return;
    replayCanvas();
  }, [scratchPadOpen, scratchPadState.strokes, replayCanvas]);

  // Position, size, and clamp floating overlay using CSSOM properties only (zero inline style attributes)
  useLayoutEffect(() => {
    const panel = asideRef.current;
    if (!panel) return;

    if (!scratchPadOpen || effectiveDockMode !== 'float') {
      panel.style.transform = '';
      panel.style.width = '';
      panel.style.height = '';
      return;
    }

    const syncFloatPosition = () => {
      const el = asideRef.current;
      if (!el) return;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      const headerBottom = readHeaderBottom();
      const storedSize = floatSizeRef.current;

      let panelWidth: number;
      let panelHeight: number;
      if (storedSize) {
        const visualSize = clampFloatSize(
          storedSize,
          { x: 12, y: Math.max(12, Math.round(headerBottom) + 12) },
          { width: viewportW, height: viewportH }
        );
        el.style.width = `${visualSize.width}px`;
        el.style.height = `${visualSize.height}px`;
        panelWidth = visualSize.width;
        panelHeight = visualSize.height;
      } else {
        el.style.width = '';
        el.style.height = '';
        const rect = el.getBoundingClientRect();
        panelWidth = rect.width > 0 ? rect.width : Math.min(440, viewportW - 24);
        panelHeight = rect.height > 0 ? rect.height : Math.min(420, Math.round(viewportH * 0.62));
      }

      const currentOffset = floatOffsetRef.current;

      if (currentOffset === null) {
        const initial = computeInitialFloatOffset(panelWidth, panelHeight, headerBottom, viewportW, viewportH);
        el.style.transform = `translate3d(${initial.x}px, ${initial.y}px, 0)`;
        floatOffsetRef.current = initial;
        setScratchFloatOffset(initial);
      } else {
        // Passive window-resize clamping stays visual-only so narrow -> wide restores user offset
        const clamped = clampFloatOffset(currentOffset, {
          panelWidth,
          panelHeight,
          headerBottom,
          viewportW,
          viewportH,
        });
        el.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`;
      }
    };

    syncFloatPosition();
    const headerEl = typeof document !== 'undefined' ? document.querySelector('header') : null;
    let headerObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && headerEl) {
      headerObserver = new ResizeObserver(syncFloatPosition);
      headerObserver.observe(headerEl);
    }
    window.addEventListener('resize', syncFloatPosition);
    return () => {
      headerObserver?.disconnect();
      window.removeEventListener('resize', syncFloatPosition);
    };
  }, [
    scratchPadOpen,
    effectiveDockMode,
    classDisplay,
    scratchPadState.floatOffset,
    scratchPadState.floatSize,
    setScratchFloatOffset,
  ]);

  // Keyboard shortcuts: Escape (only if no modal is open) + Ctrl/Cmd+Z / Ctrl/Cmd+Y inside scratch pad
  useEffect(() => {
    if (!scratchPadOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        if (document.documentElement.classList.contains('modal-open')) return;
        e.preventDefault();
        closeScratchPad();
        return;
      }

      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (!asideRef.current || !asideRef.current.contains(document.activeElement)) return;
      if (isEditableEventTarget(e)) return;

      const lower = e.key.toLowerCase();
      if (lower === 'z' && !e.shiftKey) {
        e.preventDefault();
        undoScratchStroke();
      } else if ((lower === 'z' && e.shiftKey) || lower === 'y') {
        e.preventDefault();
        redoScratchStroke();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scratchPadOpen, closeScratchPad, undoScratchStroke, redoScratchStroke]);

  // Cancel active in-progress stroke if pad closes unexpectedly
  useEffect(() => {
    if (!scratchPadOpen) {
      activeDrawRef.current = null;
      activeDragRef.current = null;
      activeResizeRef.current = null;
    }
  }, [scratchPadOpen]);

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activeDrawRef.current !== null) return;

    e.preventDefault();
    if (asideRef.current && !asideRef.current.contains(document.activeElement)) {
      asideRef.current.focus({ preventScroll: true });
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture support
    }

    const pt = toCanvasPoint(canvas, e.clientX, e.clientY);
    const tool = scratchPadState.tool;
    const inkId = normalizeScratchInkForPolicy(scratchPadState.inkId, effectiveScratchPadPolicy);
    const width = tool === 'eraser' ? SCRATCH_ERASER_WIDTH : penWidth;
    const dpr =
      typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
        ? window.devicePixelRatio
        : 1;

    activeDrawRef.current = {
      pointerId: e.pointerId,
      tool,
      inkId,
      width,
      points: [pt],
      lastMid: pt,
    };

    drawScratchDot(ctx, pt, tool, inkId, width, dpr);
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const active = activeDrawRef.current;
    if (!active || active.pointerId !== e.pointerId) return;

    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr =
      typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
        ? window.devicePixelRatio
        : 1;

    const nativeEvent = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof nativeEvent.getCoalescedEvents === 'function' ? nativeEvent.getCoalescedEvents() : null;
    const samples = coalesced && coalesced.length > 0 ? coalesced : [nativeEvent];

    for (const sample of samples) {
      const pt = toCanvasPoint(canvas, sample.clientX, sample.clientY);
      const prev = active.points[active.points.length - 1];
      if (Math.abs(pt.x - prev.x) < 0.25 && Math.abs(pt.y - prev.y) < 0.25) {
        continue;
      }
      const nextMid = {
        x: (prev.x + pt.x) / 2,
        y: (prev.y + pt.y) / 2,
      };
      drawScratchCurveStep(ctx, active.lastMid, prev, nextMid, active.tool, active.inkId, active.width, dpr);
      active.points.push(pt);
      active.lastMid = nextMid;
    }
  };

  const finishCanvasPointerStroke = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const active = activeDrawRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    activeDrawRef.current = null;

    const canvas = canvasRef.current;
    if (canvas && active.points.length >= 2) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr =
          typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
            ? window.devicePixelRatio
            : 1;
        const last = active.points[active.points.length - 1];
        drawScratchCurveStep(ctx, active.lastMid, last, last, active.tool, active.inkId, active.width, dpr);
      }
    }

    commitScratchStroke(active.tool, active.inkId, active.points);
  };

  const handleDragPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (effectiveDockMode !== 'float') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest('button')) return;

    const panel = asideRef.current;
    if (!panel) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture support
    }

    const rect = panel.getBoundingClientRect();
    const headerBottom = readHeaderBottom();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const baseOffset = clampFloatOffset(
      scratchPadState.floatOffset ??
        computeInitialFloatOffset(rect.width, rect.height, headerBottom, viewportW, viewportH),
      {
        panelWidth: rect.width,
        panelHeight: rect.height,
        headerBottom,
        viewportW,
        viewportH,
      }
    );

    activeDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: baseOffset.x,
      originY: baseOffset.y,
      panelWidth: rect.width,
      panelHeight: rect.height,
      headerBottom,
      viewportW,
      viewportH,
      latestOffset: baseOffset,
    };
  };

  const handleDragPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = activeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const panel = asideRef.current;
    if (!panel) return;

    e.preventDefault();
    const next = clampFloatOffset(
      {
        x: drag.originX + (e.clientX - drag.startX),
        y: drag.originY + (e.clientY - drag.startY),
      },
      {
        panelWidth: drag.panelWidth,
        panelHeight: drag.panelHeight,
        headerBottom: drag.headerBottom,
        viewportW: drag.viewportW,
        viewportH: drag.viewportH,
      }
    );
    drag.latestOffset = next;
    panel.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = activeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    activeDragRef.current = null;
    setScratchFloatOffset(drag.latestOffset);
  };

  const handleResizePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (effectiveDockMode !== 'float') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const panel = asideRef.current;
    if (!panel) return;

    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture support
    }

    const rect = panel.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const originW = Math.round(rect.width);
    const originH = Math.round(rect.height);
    const panelOffset = {
      x: Math.round(rect.left),
      y: Math.round(rect.top),
    };

    activeResizeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originW,
      originH,
      panelOffset,
      viewportW,
      viewportH,
      latestSize: { width: originW, height: originH },
    };
  };

  const handleResizePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const resize = activeResizeRef.current;
    if (!resize || resize.pointerId !== e.pointerId) return;
    const panel = asideRef.current;
    if (!panel) return;

    e.preventDefault();
    const nextSize = clampFloatSize(
      {
        width: resize.originW + (e.clientX - resize.startX),
        height: resize.originH + (e.clientY - resize.startY),
      },
      resize.panelOffset,
      { width: resize.viewportW, height: resize.viewportH }
    );
    resize.latestSize = nextSize;
    panel.style.width = `${nextSize.width}px`;
    panel.style.height = `${nextSize.height}px`;
  };

  const finishResize = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const resize = activeResizeRef.current;
    if (!resize || resize.pointerId !== e.pointerId) return;
    activeResizeRef.current = null;
    setScratchFloatSize(resize.latestSize);
  };

  if (!scratchPadOpen || effectiveScratchPadPolicy === 'off') return null;

  const canUndo = scratchPadState.strokes.length > 0;
  const canRedo = scratchPadState.redoStack.length > 0;
  const canClear = canUndo || canRedo;
  const selectedInkId = normalizeScratchInkForPolicy(scratchPadState.inkId, effectiveScratchPadPolicy);

  const dockPositionClass =
    effectiveDockMode === 'float'
      ? 'scratch-dock-float rounded-3xl border-2'
      : effectiveDockMode === 'left'
        ? `${isFocusMode ? 'scratch-dock-focus-left' : 'scratch-dock-left'} rounded-3xl border-2`
        : effectiveDockMode === 'right'
          ? `${
              isFocusMode
                ? keypadOpen
                  ? 'scratch-dock-focus-right-keypad'
                  : 'scratch-dock-focus-right'
                : keypadOpen
                  ? 'scratch-dock-right-keypad'
                  : 'scratch-dock-right'
            } rounded-3xl border-2`
          : `${keypadOpen ? 'scratch-dock-bottom-keypad' : 'scratch-dock-bottom'} rounded-t-3xl border-t-2 sm:rounded-3xl sm:border-2`;

  const allDockOptions: Array<{
    mode: ScratchDockMode;
    label: string;
    ariaLabel: string;
    Icon: typeof PanelRight;
    mdOnly: boolean;
  }> = [
    { mode: 'left', label: 'Left', ariaLabel: 'Dock scratch pad to left', Icon: PanelLeft, mdOnly: true },
    { mode: 'bottom', label: 'Bottom', ariaLabel: 'Dock scratch pad to bottom', Icon: PanelBottom, mdOnly: false },
    { mode: 'right', label: 'Right', ariaLabel: 'Dock scratch pad to right', Icon: PanelRight, mdOnly: true },
    { mode: 'float', label: 'Float', ariaLabel: 'Float scratch pad window', Icon: Move, mdOnly: true },
  ];
  const dockOptions = isFocusMode
    ? allDockOptions.filter((option) => option.mode !== 'float')
    : allDockOptions;

  const focusControl =
    scratchPadPolicy === 'standard' ? (
      <button
        type="button"
        onClick={() => {
          playSound('click');
          toggleScratchPadFocus();
        }}
        aria-pressed={isFocusMode}
        aria-label={
          isFocusMode
            ? 'Focus Mode On — click to switch back to standard Scratch Pad'
            : 'Focus Mode Off — click to switch to graph paper and 2-color fine pencil'
        }
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border font-extrabold transition ${
          isMdUp ? 'min-h-[30px] px-2 text-[10px]' : 'min-h-[44px] px-2.5 text-[11px]'
        } ${
          isFocusMode
            ? 'border-amber-700 bg-amber-700 text-white shadow-xs hover:bg-amber-800'
            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-amber-700/40 hover:bg-amber-50/70 hover:text-amber-900'
        }`}
      >
        <Grid2x2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Focus<span className="hidden sm:inline"> Mode</span>
          {isFocusMode ? ' On' : ''}
        </span>
      </button>
    ) : (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Locked</span>
      </span>
    );

  return (
    <aside
      ref={asideRef}
      tabIndex={-1}
      role="region"
      aria-label="Scratch pad"
      className={`@container no-print fixed z-40 flex flex-col overflow-hidden border-[var(--border-warm)] bg-[#fffdf9]/98 shadow-2xl backdrop-blur-sm focus:outline-none ${dockPositionClass}`}
    >
      {/* Header + Dock Controls (+ Drag Handle in Float mode) */}
      <div
        onPointerDown={handleDragPointerDown}
        onPointerMove={handleDragPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        className={`flex shrink-0 flex-wrap items-center justify-between gap-x-1.5 gap-y-1 border-b border-[var(--border-warm)] bg-[var(--surface-strip)]/95 px-2.5 py-1 ${
          effectiveDockMode === 'float' ? 'touch-none cursor-grab active:cursor-grabbing select-none' : ''
        }`}
      >
        <div className="order-1 flex min-w-0 items-center gap-1.5">
          {effectiveDockMode === 'float' && (
            <GripHorizontal className="h-4 w-4 shrink-0 text-[var(--ink-soft)]" aria-hidden="true" />
          )}
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-700 text-white">
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="truncate whitespace-nowrap text-xs font-extrabold tracking-tight text-[var(--ink)] sm:text-sm">
            Scratch Pad
          </span>
          {isFocusMode && (isMdUp || isFocusLocked) && (
            <span className="shrink-0 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
              Focus
            </span>
          )}
        </div>

        <div className="order-3 hidden basis-full items-center justify-between gap-2 md:flex @[380px]:order-2 @[380px]:ml-auto @[380px]:basis-auto @[380px]:justify-end">
          <span
            className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)] @[380px]:hidden"
            aria-hidden="true"
          >
            Dock
          </span>
          <div className="flex items-center gap-0.5 rounded-xl border border-[var(--border-warm)] bg-white/80 p-0.5">
            {dockOptions.map(({ mode, ariaLabel, Icon, mdOnly }) => {
              const isActive = effectiveDockMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setScratchDockMode(mode);
                  }}
                  aria-pressed={isActive}
                  aria-label={ariaLabel}
                  className={`${
                    mdOnly ? 'hidden md:inline-flex' : 'inline-flex'
                  } min-h-[30px] min-w-[30px] items-center justify-center rounded-lg px-1 py-1 text-xs font-bold transition ${
                    isActive
                      ? 'bg-slate-800 text-white shadow-2xs'
                      : 'text-[var(--ink-muted)] hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="order-2 flex shrink-0 items-center gap-1 @[380px]:order-3">
          {!isMdUp && focusControl}

          <button
            type="button"
            onClick={() => {
              playSound('click');
              closeScratchPad();
            }}
            aria-label="Close scratch pad"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] transition hover:bg-slate-100 md:min-h-[36px] md:min-w-[36px]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Drawing Tools Strip */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-[var(--border-warm)] bg-white/95 px-2.5 py-1.5 md:px-2 md:py-1">
        <div className="order-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setScratchTool('pen');
            }}
            aria-pressed={scratchPadState.tool === 'pen'}
            aria-label="Pen tool"
            title="Pen"
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition md:min-h-[36px] md:min-w-[36px] md:px-2 ${
              scratchPadState.tool === 'pen'
                ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-teal-50'
            }`}
          >
            <PenTool className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Pen</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setScratchTool('eraser');
            }}
            aria-pressed={scratchPadState.tool === 'eraser'}
            aria-label="Eraser tool"
            title="Eraser"
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition md:min-h-[36px] md:min-w-[36px] md:px-2 ${
              scratchPadState.tool === 'eraser'
                ? 'border-amber-700 bg-amber-700 text-white shadow-xs'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
            }`}
          >
            <Eraser className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Eraser</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Ink colors"
          className="order-3 flex basis-full items-center gap-1 md:gap-0.5 xl:order-2 xl:basis-auto"
        >
          <span className="mr-0.5 hidden h-5 w-px bg-[var(--border-warm)] xl:block" aria-hidden="true" />
          {allowedInks.map((ink) => {
            const isSelected = scratchPadState.tool === 'pen' && selectedInkId === ink.id;
            return (
              <button
                key={ink.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setScratchInk(ink.id);
                }}
                aria-pressed={isSelected}
                aria-label={ink.label}
                className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition md:min-h-[36px] md:min-w-[34px] ${
                  isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full border border-white shadow-xs transition md:h-4 md:w-4 ${ink.swatchClass} ${
                    isSelected ? 'scale-110 ring-2 ring-slate-800 ring-offset-2' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="order-2 ml-auto flex items-center gap-1 xl:order-3">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => {
              playSound('click');
              undoScratchStroke();
            }}
            aria-label="Undo last stroke"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 md:min-h-[36px] md:min-w-[36px]"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!canRedo}
            onClick={() => {
              playSound('click');
              redoScratchStroke();
            }}
            aria-label="Redo stroke"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 md:min-h-[36px] md:min-w-[36px]"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!canClear}
            onClick={() => {
              playSound('click');
              clearScratchPad();
            }}
            aria-label="Clear scratch pad"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink-muted)] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 disabled:cursor-not-allowed disabled:opacity-40 md:min-h-[36px] md:min-w-[36px] md:px-2"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Notebook Canvas Area */}
      <div
        ref={canvasWrapRef}
        className={`${isFocusMode ? 'scratch-paper-grid-bg' : 'scratch-paper-bg'} relative min-h-0 flex-1 overflow-hidden`}
      >
        {!canUndo && (
          <div className="pointer-events-none absolute inset-x-4 top-3 flex items-center gap-1.5 select-none text-xs font-semibold text-slate-400">
            <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isFocusLocked
                ? 'Math scratch paper — clears when closed or on next problem.'
                : isFocusMode
                  ? 'Math scratch paper — clears when closed.'
                  : 'Write or sketch here — stays saved while you solve.'}
            </span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          aria-label="Scratch pad drawing canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={finishCanvasPointerStroke}
          onPointerCancel={finishCanvasPointerStroke}
          onLostPointerCapture={finishCanvasPointerStroke}
          className="absolute inset-0 block h-full w-full cursor-crosshair touch-none select-none"
        />
      </div>

      {/* Mode Footer Bar (md+ only; on mobile control sits in header bar to preserve canvas height) */}
      {isMdUp && (
        <div
          className={`flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-warm)] bg-[var(--surface-strip)]/95 px-2.5 py-1 ${
            effectiveDockMode === 'float' ? 'pr-8' : ''
          }`}
        >
          <span className="truncate text-[10px] font-semibold text-[var(--ink-soft)] sm:text-[11px]">
            {isFocusLocked ? (
              <>
                Exit Ticket · Graph<span className="hidden lg:inline"> · 2 colors</span>
              </>
            ) : isFocusMode ? (
              <>
                Graph · 2 colors<span className="hidden lg:inline"> · clears on close</span>
              </>
            ) : (
              <>
                Dot grid · 6 colors<span className="hidden lg:inline"> · saved in tab</span>
              </>
            )}
          </span>

          {focusControl}
        </div>
      )}

      {effectiveDockMode === 'float' && (
        <button
          type="button"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={finishResize}
          onPointerCancel={finishResize}
          onLostPointerCapture={finishResize}
          aria-label="Resize floating scratch pad"
          title="Drag to resize"
          className="absolute right-0 bottom-0 z-10 flex h-7 w-7 cursor-nwse-resize touch-none items-end justify-end rounded-br-3xl p-1.5 text-[var(--ink-soft)] transition select-none hover:text-[var(--ink)]"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden="true">
            <path
              d="M3 11L11 3M7.5 11L11 7.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </aside>
  );
}
