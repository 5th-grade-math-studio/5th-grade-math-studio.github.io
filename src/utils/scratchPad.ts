export type ScratchTool = 'pen' | 'eraser';
export type ScratchInkId = 'slate' | 'teal' | 'indigo' | 'amber' | 'rose' | 'emerald';
export type ScratchDockMode = 'right' | 'left' | 'bottom' | 'float';
export type ScratchPadPolicy = 'standard' | 'focus' | 'off';
export type ExitTicketPadSetting = 'focus' | 'off';

export interface ScratchPoint {
  x: number;
  y: number;
}

export interface ScratchStroke {
  id: number;
  tool: ScratchTool;
  inkId: ScratchInkId;
  width: number;
  points: ScratchPoint[];
}

export interface ScratchOffset {
  x: number;
  y: number;
}

export interface ScratchSize {
  width: number;
  height: number;
}

export interface ScratchPadState {
  strokes: ScratchStroke[];
  redoStack: ScratchStroke[];
  tool: ScratchTool;
  inkId: ScratchInkId;
  dockMode: ScratchDockMode | null;
  floatOffset: ScratchOffset | null;
  floatSize?: ScratchSize | null;
  nextStrokeId: number;
}

export interface ScratchInkOption {
  id: ScratchInkId;
  label: string;
  hex: string;
  swatchClass: string;
}

export const SCRATCH_PEN_WIDTH = 3;
export const SCRATCH_FOCUS_PEN_WIDTH = 2.5;
export const SCRATCH_ERASER_WIDTH = 20;

export const SCRATCH_INKS: readonly ScratchInkOption[] = [
  { id: 'slate', label: 'Slate Ink', hex: '#1E293B', swatchClass: 'scratch-swatch-slate' },
  { id: 'teal', label: 'Teal Ink', hex: '#0F766E', swatchClass: 'scratch-swatch-teal' },
  { id: 'indigo', label: 'Indigo Ink', hex: '#4338CA', swatchClass: 'scratch-swatch-indigo' },
  { id: 'amber', label: 'Amber Ink', hex: '#B45309', swatchClass: 'scratch-swatch-amber' },
  { id: 'rose', label: 'Rose Ink', hex: '#BE123C', swatchClass: 'scratch-swatch-rose' },
  { id: 'emerald', label: 'Emerald Ink', hex: '#047857', swatchClass: 'scratch-swatch-emerald' },
] as const;

export const SCRATCH_FOCUS_INKS: readonly ScratchInkOption[] = SCRATCH_INKS.filter(
  (ink) => ink.id === 'slate' || ink.id === 'teal'
);

export function getAllowedScratchInks(policy: ScratchPadPolicy): readonly ScratchInkOption[] {
  if (policy === 'off') return [];
  if (policy === 'focus') return SCRATCH_FOCUS_INKS;
  return SCRATCH_INKS;
}

export function getScratchPenWidth(policy: ScratchPadPolicy): number {
  return policy === 'focus' ? SCRATCH_FOCUS_PEN_WIDTH : SCRATCH_PEN_WIDTH;
}

export function normalizeScratchInkForPolicy(
  inkId: ScratchInkId,
  policy: ScratchPadPolicy
): ScratchInkId {
  if (policy === 'focus' && inkId !== 'slate' && inkId !== 'teal') {
    return 'slate';
  }
  return inkId;
}

export function parseExitTicketPadSetting(raw: string | undefined): ExitTicketPadSetting {
  return raw === 'off' ? 'off' : 'focus';
}

export function resolveEffectiveScratchPadPolicy(
  routePolicy: ScratchPadPolicy,
  userFocusMode: boolean
): ScratchPadPolicy {
  if (routePolicy === 'off') return 'off';
  if (routePolicy === 'focus') return 'focus';
  return userFocusMode ? 'focus' : 'standard';
}

const INK_HEX_MAP: Record<ScratchInkId, string> = {
  slate: '#1E293B',
  teal: '#0F766E',
  indigo: '#4338CA',
  amber: '#B45309',
  rose: '#BE123C',
  emerald: '#047857',
};

export function getScratchInkHex(inkId: ScratchInkId): string {
  return INK_HEX_MAP[inkId] ?? INK_HEX_MAP.slate;
}

export function createInitialScratchPadState(): ScratchPadState {
  return {
    strokes: [],
    redoStack: [],
    tool: 'pen',
    inkId: 'slate',
    dockMode: null,
    floatOffset: null,
    nextStrokeId: 1,
  };
}

export type ScratchPadAction =
  | {
      type: 'commitStroke';
      tool: ScratchTool;
      inkId: ScratchInkId;
      points: readonly ScratchPoint[];
      width?: number;
    }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'clear' }
  | { type: 'setTool'; tool: ScratchTool }
  | { type: 'setInk'; inkId: ScratchInkId }
  | { type: 'setDockMode'; dockMode: ScratchDockMode }
  | { type: 'setFloatOffset'; floatOffset: ScratchOffset | null }
  | { type: 'setFloatSize'; floatSize: ScratchSize | null }
  | { type: 'applyPolicy'; policy: ScratchPadPolicy };

function areValidPoints(points: readonly ScratchPoint[]): boolean {
  if (points.length === 0) return false;
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
      return false;
    }
  }
  return true;
}

export function scratchPadReducer(state: ScratchPadState, action: ScratchPadAction): ScratchPadState {
  switch (action.type) {
    case 'commitStroke': {
      if (!areValidPoints(action.points)) {
        return state;
      }
      const fallbackWidth = action.tool === 'eraser' ? SCRATCH_ERASER_WIDTH : SCRATCH_PEN_WIDTH;
      const strokeWidth =
        action.width !== undefined && Number.isFinite(action.width) && action.width > 0
          ? action.width
          : fallbackWidth;
      const stroke: ScratchStroke = {
        id: state.nextStrokeId,
        tool: action.tool,
        inkId: action.inkId,
        width: strokeWidth,
        points: action.points.map((pt) => ({ x: pt.x, y: pt.y })),
      };
      return {
        ...state,
        strokes: [...state.strokes, stroke],
        redoStack: [],
        nextStrokeId: state.nextStrokeId + 1,
      };
    }
    case 'undo': {
      if (state.strokes.length === 0) return state;
      const last = state.strokes[state.strokes.length - 1];
      return {
        ...state,
        strokes: state.strokes.slice(0, -1),
        redoStack: [...state.redoStack, last],
      };
    }
    case 'redo': {
      if (state.redoStack.length === 0) return state;
      const restored = state.redoStack[state.redoStack.length - 1];
      return {
        ...state,
        strokes: [...state.strokes, restored],
        redoStack: state.redoStack.slice(0, -1),
      };
    }
    case 'clear': {
      if (state.strokes.length === 0 && state.redoStack.length === 0) return state;
      return {
        ...state,
        strokes: [],
        redoStack: [],
      };
    }
    case 'setTool': {
      if (state.tool === action.tool) return state;
      return {
        ...state,
        tool: action.tool,
      };
    }
    case 'setInk': {
      return {
        ...state,
        inkId: action.inkId,
        tool: 'pen',
      };
    }
    case 'setDockMode': {
      if (state.dockMode === action.dockMode) return state;
      return {
        ...state,
        dockMode: action.dockMode,
      };
    }
    case 'setFloatOffset': {
      const next = action.floatOffset ? { x: action.floatOffset.x, y: action.floatOffset.y } : null;
      return {
        ...state,
        floatOffset: next,
      };
    }
    case 'setFloatSize': {
      if (action.floatSize === null) {
        if (state.floatSize == null) return state;
        return {
          ...state,
          floatSize: null,
        };
      }
      const { width, height } = action.floatSize;
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        return state;
      }
      return {
        ...state,
        floatSize: {
          width: Math.round(width),
          height: Math.round(height),
        },
      };
    }
    case 'applyPolicy': {
      if (action.policy === 'off') {
        if (state.strokes.length === 0 && state.redoStack.length === 0) return state;
        return {
          ...state,
          strokes: [],
          redoStack: [],
        };
      }
      if (action.policy === 'focus') {
        const nextInk = normalizeScratchInkForPolicy(state.inkId, 'focus');
        const nextDock = state.dockMode === 'float' ? 'right' : state.dockMode;
        if (nextInk === state.inkId && nextDock === state.dockMode) return state;
        return {
          ...state,
          inkId: nextInk,
          dockMode: nextDock,
        };
      }
      return state;
    }
    default:
      return state;
  }
}

export function resolveEffectiveDockMode(
  dockMode: ScratchDockMode | null,
  isMdUp: boolean,
  policy: ScratchPadPolicy = 'standard'
): ScratchDockMode {
  if (!isMdUp) return 'bottom';
  if (policy === 'focus' && dockMode === 'float') return 'right';
  return dockMode ?? 'right';
}

export interface FloatBounds {
  panelWidth: number;
  panelHeight: number;
  headerBottom: number;
  viewportW: number;
  viewportH: number;
}

const PAD_MARGIN = 12;
export const SCRATCH_FLOAT_MIN_WIDTH = 320;
export const SCRATCH_FLOAT_MIN_HEIGHT = 280;

export function clampFloatSize(
  size: ScratchSize,
  offset: ScratchOffset | null,
  viewport: { width: number; height: number }
): ScratchSize {
  const safeW = Number.isFinite(viewport.width) && viewport.width > 0 ? viewport.width : 1280;
  const safeH = Number.isFinite(viewport.height) && viewport.height > 0 ? viewport.height : 800;
  const safeX =
    offset && Number.isFinite(offset.x) ? Math.max(PAD_MARGIN, offset.x) : PAD_MARGIN;
  const safeY =
    offset && Number.isFinite(offset.y) ? Math.max(PAD_MARGIN, offset.y) : PAD_MARGIN;

  const minW = Math.min(SCRATCH_FLOAT_MIN_WIDTH, Math.max(160, Math.floor(safeW - PAD_MARGIN * 2)));
  const minH = Math.min(SCRATCH_FLOAT_MIN_HEIGHT, Math.max(160, Math.floor(safeH - PAD_MARGIN * 2)));
  const maxW = Math.max(minW, Math.floor(safeW - safeX - PAD_MARGIN));
  const maxH = Math.max(minH, Math.floor(safeH - safeY - PAD_MARGIN));

  const rawW = Number.isFinite(size.width) ? size.width : minW;
  const rawH = Number.isFinite(size.height) ? size.height : minH;

  return {
    width: Math.round(Math.min(maxW, Math.max(minW, rawW))),
    height: Math.round(Math.min(maxH, Math.max(minH, rawH))),
  };
}

export function clampFloatOffset(offset: ScratchOffset, bounds: FloatBounds): ScratchOffset {
  const safeHeaderBottom = Number.isFinite(bounds.headerBottom) && bounds.headerBottom >= 0 ? bounds.headerBottom : 0;
  const safeW = Number.isFinite(bounds.viewportW) && bounds.viewportW > 0 ? bounds.viewportW : 1280;
  const safeH = Number.isFinite(bounds.viewportH) && bounds.viewportH > 0 ? bounds.viewportH : 800;
  const safePanelW = Number.isFinite(bounds.panelWidth) && bounds.panelWidth > 0 ? bounds.panelWidth : 400;
  const safePanelH = Number.isFinite(bounds.panelHeight) && bounds.panelHeight > 0 ? bounds.panelHeight : 380;

  const minX = PAD_MARGIN;
  const maxX = Math.max(minX, safeW - safePanelW - PAD_MARGIN);
  const minY = Math.max(PAD_MARGIN, Math.round(safeHeaderBottom) + PAD_MARGIN);
  const maxY = Math.max(minY, safeH - safePanelH - PAD_MARGIN);

  const clampedX = Math.min(maxX, Math.max(minX, Number.isFinite(offset.x) ? offset.x : minX));
  const clampedY = Math.min(maxY, Math.max(minY, Number.isFinite(offset.y) ? offset.y : minY));

  return {
    x: Math.round(clampedX),
    y: Math.round(clampedY),
  };
}

export function computeInitialFloatOffset(
  panelWidth: number,
  panelHeight: number,
  headerBottom: number,
  viewportW: number,
  viewportH: number
): ScratchOffset {
  const rawX = viewportW - panelWidth - 16;
  const rawY = headerBottom + 12;
  return clampFloatOffset(
    { x: rawX, y: rawY },
    { panelWidth, panelHeight, headerBottom, viewportW, viewportH }
  );
}

function applyStrokeStyles(
  ctx: CanvasRenderingContext2D,
  tool: ScratchTool,
  inkId: ScratchInkId,
  width: number
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
    ctx.fillStyle = 'rgba(0, 0, 0, 1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    const hex = getScratchInkHex(inkId);
    ctx.strokeStyle = hex;
    ctx.fillStyle = hex;
  }
}

export function drawScratchDot(
  ctx: CanvasRenderingContext2D,
  point: ScratchPoint,
  tool: ScratchTool,
  inkId: ScratchInkId,
  width: number,
  dpr = 1
): void {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  ctx.save();
  ctx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
  applyStrokeStyles(ctx, tool, inkId, width);
  ctx.beginPath();
  ctx.arc(point.x, point.y, width / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawScratchCurveStep(
  ctx: CanvasRenderingContext2D,
  from: ScratchPoint,
  control: ScratchPoint,
  to: ScratchPoint,
  tool: ScratchTool,
  inkId: ScratchInkId,
  width: number,
  dpr = 1
): void {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  ctx.save();
  ctx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
  applyStrokeStyles(ctx, tool, inkId, width);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(control.x, control.y, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

export function drawScratchStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Pick<ScratchStroke, 'tool' | 'inkId' | 'width' | 'points'>
): void {
  const { points, tool, inkId, width } = stroke;
  if (points.length === 0) return;

  ctx.save();
  applyStrokeStyles(ctx, tool, inkId, width);

  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y);
  } else {
    for (let i = 1; i < points.length - 1; i += 1) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  ctx.stroke();
  ctx.restore();
}

export function renderScratchStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: readonly ScratchStroke[],
  cssWidth: number,
  cssHeight: number,
  dpr = 1
): void {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  ctx.save();
  ctx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  for (const stroke of strokes) {
    drawScratchStroke(ctx, stroke);
  }
  ctx.restore();
}
