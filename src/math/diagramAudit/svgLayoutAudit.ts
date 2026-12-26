import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WarmUpVisualBoard } from '../../components/warmUp/WarmUpVisualBoard.tsx';
import { ProblemVisual, WorksheetPrintLayout } from '../../components/worksheet/WorksheetPrintLayout.tsx';
import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import { GRADE_LIST } from '../../data/curriculum.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from '../exitTicket.ts';
import { deriveTopicPrintVisual } from '../printWorkspace.ts';
import { generateReviewPacket } from '../reviewPacket.ts';
import {
  WARM_UP_ROUTINES,
  generateWarmUpBatch,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpUnitNumber,
  type WarmUpVisual,
} from '../warmUp.ts';
import { WORKSHEET_BUILDERS, withSeededMathRandom } from './auditor.ts';

export interface SvgViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export interface SvgTextBox {
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  fontSize: number;
  textAnchor: string;
  drawOrder: number;
}

export interface SvgStrokeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth: number;
  drawOrder: number;
}

export interface SvgOpaqueShape {
  left: number;
  top: number;
  right: number;
  bottom: number;
  drawOrder: number;
}

export interface SvgLayoutViolation {
  kind: 'svg-text-escape' | 'svg-text-overlap' | 'svg-text-line-overlap' | 'svg-text-tiny';
  surface: string;
  source: string;
  svgIndex: number;
  ariaLabel?: string;
  message: string;
}

export interface SvgMarkupAuditResult {
  svgCount: number;
  textCount: number;
  violations: SvgLayoutViolation[];
}

export interface FullSvgLayoutAuditResult {
  checkedRenderCount: number;
  svgCount: number;
  textCount: number;
  violations: SvgLayoutViolation[];
}

type Matrix2D = readonly [number, number, number, number, number, number];
const IDENTITY_MATRIX: Matrix2D = [1, 0, 0, 1, 0, 0];

function multiplyMatrix(m1: Matrix2D, m2: Matrix2D): Matrix2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMatrix(m: Matrix2D, x: number, y: number): { x: number; y: number } {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}

function parseTransformAttr(transformStr: string | undefined): Matrix2D {
  if (!transformStr) return IDENTITY_MATRIX;
  let result = IDENTITY_MATRIX;
  const fnRe = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = fnRe.exec(transformStr)) !== null) {
    const fn = match[1];
    const nums = match[2]
      .trim()
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    let m: Matrix2D = IDENTITY_MATRIX;
    if (fn === 'translate' && nums.length >= 1) {
      m = [1, 0, 0, 1, nums[0], nums[1] ?? 0];
    } else if (fn === 'scale' && nums.length >= 1) {
      m = [nums[0], 0, 0, nums[1] ?? nums[0], 0, 0];
    } else if (fn === 'rotate' && nums.length >= 1) {
      const rad = (nums[0] * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      if (nums.length >= 3) {
        const cx = nums[1];
        const cy = nums[2];
        const t1: Matrix2D = [1, 0, 0, 1, cx, cy];
        const r: Matrix2D = [cos, sin, -sin, cos, 0, 0];
        const t2: Matrix2D = [1, 0, 0, 1, -cx, -cy];
        m = multiplyMatrix(multiplyMatrix(t1, r), t2);
      } else {
        m = [cos, sin, -sin, cos, 0, 0];
      }
    } else if (fn === 'skewX' && nums.length >= 1) {
      const rad = (nums[0] * Math.PI) / 180;
      m = [1, 0, Math.tan(rad), 1, 0, 0];
    } else if (fn === 'skewY' && nums.length >= 1) {
      const rad = (nums[0] * Math.PI) / 180;
      m = [1, Math.tan(rad), 0, 1, 0, 0];
    } else if (fn === 'matrix' && nums.length >= 6) {
      m = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]];
    }
    result = multiplyMatrix(result, m);
  }
  return result;
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&nbsp;', ' ');
}

function parseAttributes(rawAttrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(rawAttrStr)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = decodeHtmlEntities(val);
  }
  return attrs;
}

function parseFirstNumber(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const first = raw.trim().split(/[\s,]+/)[0];
  const n = Number.parseFloat(first);
  return Number.isFinite(n) ? n : fallback;
}

function parseFontSize(attrs: Record<string, string>, inheritedFontSize?: number): number {
  const rawFs = attrs['font-size'] ?? attrs.fontsize;
  if (rawFs) {
    const trimmed = rawFs.trim().toLowerCase();
    const num = Number.parseFloat(trimmed);
    if (Number.isFinite(num) && num > 0) {
      if (trimmed.endsWith('rem') || trimmed.endsWith('em')) return num * 16;
      if (trimmed.endsWith('pt')) return num * (4 / 3);
      return num;
    }
  }

  const cls = attrs.class ?? '';
  if (cls) {
    const pxMatch = cls.match(/\btext-\[(\d+(?:\.\d+)?)px\]/);
    if (pxMatch) {
      const n = Number.parseFloat(pxMatch[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const remMatch = cls.match(/\btext-\[(\d+(?:\.\d+)?)rem\]/);
    if (remMatch) {
      const n = Number.parseFloat(remMatch[1]);
      if (Number.isFinite(n) && n > 0) return n * 16;
    }
    if (/\btext-xs\b/.test(cls)) return 12;
    if (/\btext-sm\b/.test(cls)) return 14;
    if (/\btext-base\b/.test(cls)) return 16;
    if (/\btext-lg\b/.test(cls)) return 18;
    if (/\btext-xl\b/.test(cls)) return 20;
    if (/\btext-2xl\b/.test(cls)) return 24;
  }

  return inheritedFontSize ?? 16;
}

function parseViewBox(attrs: Record<string, string>): SvgViewBox {
  const vb = attrs.viewbox;
  if (vb) {
    const parts = vb
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return {
        minX: parts[0],
        minY: parts[1],
        width: parts[2],
        height: parts[3],
      };
    }
  }
  const w = parseFirstNumber(attrs.width, 300);
  const h = parseFirstNumber(attrs.height, 150);
  return { minX: 0, minY: 0, width: w > 0 ? w : 300, height: h > 0 ? h : 150 };
}

function estimateTextWidth(text: string, fontSize: number): number {
  let sum = 0;
  for (const ch of text) {
    if ("il1I.,:;'|°! ".includes(ch)) sum += 0.32;
    else if ('tfrj()/-=[]'.includes(ch)) sum += 0.42;
    else if ('MWmw@%'.includes(ch)) sum += 0.78;
    else sum += 0.54;
  }
  return Math.max(fontSize * 0.45, sum * fontSize);
}

interface SvgStackFrame {
  svgIndex: number;
  ariaLabel?: string;
  viewBox: SvgViewBox;
  transformStack: Matrix2D[];
  fontSizeStack: Array<number | undefined>;
  textAnchorStack: Array<string | undefined>;
  tagStack: string[];
  texts: SvgTextBox[];
  segments: SvgStrokeSegment[];
  opaqueShapes: SvgOpaqueShape[];
  drawSeq: number;
}

const LIGHT_GRID_STROKES = new Set(['none', '#cbd5e1', '#e2e8f0', '#e5ded2', '#f1f5f9', '#d4cab8']);

function parsePathSegments(d: string, matrix: Matrix2D, strokeWidth: number, drawOrder: number): SvgStrokeSegment[] {
  const out: SvgStrokeSegment[] = [];
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return out;

  let idx = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;

  const nextNum = (): number | null => {
    if (idx >= tokens.length || /^[a-zA-Z]$/.test(tokens[idx])) return null;
    const val = Number(tokens[idx]);
    idx += 1;
    return Number.isFinite(val) ? val : null;
  };

  const pushSeg = (x1: number, y1: number, x2: number, y2: number) => {
    if (Math.hypot(x2 - x1, y2 - y1) < 0.2) return;
    const p1 = applyMatrix(matrix, x1, y1);
    const p2 = applyMatrix(matrix, x2, y2);
    out.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, strokeWidth, drawOrder });
  };

  while (idx < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[idx])) {
      cmd = tokens[idx];
      idx += 1;
      if (cmd === 'Z' || cmd === 'z') {
        pushSeg(cx, cy, startX, startY);
        cx = startX;
        cy = startY;
      }
      continue;
    }

    const isRel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();
    if (upper === 'M') {
      const nx = nextNum();
      const ny = nextNum();
      if (nx === null || ny === null) break;
      cx = isRel ? cx + nx : nx;
      cy = isRel ? cy + ny : ny;
      startX = cx;
      startY = cy;
      cmd = isRel ? 'l' : 'L';
    } else if (upper === 'L') {
      const nx = nextNum();
      const ny = nextNum();
      if (nx === null || ny === null) break;
      const tx = isRel ? cx + nx : nx;
      const ty = isRel ? cy + ny : ny;
      pushSeg(cx, cy, tx, ty);
      cx = tx;
      cy = ty;
    } else if (upper === 'H') {
      const nx = nextNum();
      if (nx === null) break;
      const tx = isRel ? cx + nx : nx;
      pushSeg(cx, cy, tx, cy);
      cx = tx;
    } else if (upper === 'V') {
      const ny = nextNum();
      if (ny === null) break;
      const ty = isRel ? cy + ny : ny;
      pushSeg(cx, cy, cx, ty);
      cy = ty;
    } else if (upper === 'Q') {
      const qx = nextNum();
      const qy = nextNum();
      const ex = nextNum();
      const ey = nextNum();
      if (qx === null || qy === null || ex === null || ey === null) break;
      const cpx = isRel ? cx + qx : qx;
      const cpy = isRel ? cy + qy : qy;
      const tx = isRel ? cx + ex : ex;
      const ty = isRel ? cy + ey : ey;
      let px = cx;
      let py = cy;
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const nx = u * u * cx + 2 * u * t * cpx + t * t * tx;
        const ny = u * u * cy + 2 * u * t * cpy + t * t * ty;
        pushSeg(px, py, nx, ny);
        px = nx;
        py = ny;
      }
      cx = tx;
      cy = ty;
    } else if (upper === 'C') {
      const x1 = nextNum();
      const y1 = nextNum();
      const x2 = nextNum();
      const y2 = nextNum();
      const ex = nextNum();
      const ey = nextNum();
      if (x1 === null || y1 === null || x2 === null || y2 === null || ex === null || ey === null) break;
      const cp1x = isRel ? cx + x1 : x1;
      const cp1y = isRel ? cy + y1 : y1;
      const cp2x = isRel ? cx + x2 : x2;
      const cp2y = isRel ? cy + y2 : y2;
      const tx = isRel ? cx + ex : ex;
      const ty = isRel ? cy + ey : ey;
      let px = cx;
      let py = cy;
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const nx = u * u * u * cx + 3 * u * u * t * cp1x + 3 * u * t * t * cp2x + t * t * t * tx;
        const ny = u * u * u * cy + 3 * u * u * t * cp1y + 3 * u * t * t * cp2y + t * t * t * ty;
        pushSeg(px, py, nx, ny);
        px = nx;
        py = ny;
      }
      cx = tx;
      cy = ty;
    } else if (upper === 'A') {
      nextNum();
      nextNum();
      nextNum();
      nextNum();
      nextNum();
      const ex = nextNum();
      const ey = nextNum();
      if (ex === null || ey === null) break;
      cx = isRel ? cx + ex : ex;
      cy = isRel ? cy + ey : ey;
    } else {
      idx += 1;
    }
  }
  return out;
}

function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  // Liang-Barsky clipping
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - left, right - x1, y1 - top, bottom - y1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-9) {
      if (q[i] < 0) return false;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

interface ActiveTextCapture {
  attrs: Record<string, string>;
  matrix: Matrix2D;
  fontSize: number;
  textAnchor: string;
  dominantBaseline: string;
  chunks: string[];
}

export function auditSvgMarkup(
  html: string,
  context: { surface: string; source: string }
): SvgMarkupAuditResult {
  let svgCount = 0;
  let textCount = 0;
  const violations: SvgLayoutViolation[] = [];

  const svgStack: SvgStackFrame[] = [];
  let activeText: ActiveTextCapture | null = null;
  let ignoreDepth = 0;

  const finalizeText = (svgFrame: SvgStackFrame, capture: ActiveTextCapture) => {
    const rawText = capture.chunks.join('').replace(/\s+/g, ' ').trim();
    if (!rawText) return;

    const ax = parseFirstNumber(capture.attrs.x, 0) + parseFirstNumber(capture.attrs.dx, 0);
    const ay = parseFirstNumber(capture.attrs.y, 0) + parseFirstNumber(capture.attrs.dy, 0);
    const w = estimateTextWidth(rawText, capture.fontSize);
    const h = capture.fontSize * 1.05;

    let localLeft = ax;
    if (capture.textAnchor === 'middle') {
      localLeft = ax - w / 2;
    } else if (capture.textAnchor === 'end') {
      localLeft = ax - w;
    }
    const localRight = localLeft + w;

    let localTop = ay - capture.fontSize * 0.85;
    if (capture.dominantBaseline === 'central' || capture.dominantBaseline === 'middle') {
      localTop = ay - h / 2;
    } else if (
      capture.dominantBaseline === 'hanging' ||
      capture.dominantBaseline === 'text-before-edge'
    ) {
      localTop = ay;
    }
    const localBottom = localTop + h;

    const corners = [
      applyMatrix(capture.matrix, localLeft, localTop),
      applyMatrix(capture.matrix, localRight, localTop),
      applyMatrix(capture.matrix, localRight, localBottom),
      applyMatrix(capture.matrix, localLeft, localBottom),
    ];
    const left = Math.min(...corners.map((c) => c.x));
    const right = Math.max(...corners.map((c) => c.x));
    const top = Math.min(...corners.map((c) => c.y));
    const bottom = Math.max(...corners.map((c) => c.y));

    textCount += 1;
    svgFrame.drawSeq += 1;
    svgFrame.texts.push({
      text: rawText,
      left,
      top,
      right,
      bottom,
      fontSize: capture.fontSize,
      textAnchor: capture.textAnchor,
      drawOrder: svgFrame.drawSeq,
    });
  };

  const evaluateSvgFrame = (frame: SvgStackFrame) => {
    const vb = frame.viewBox;
    const minX = vb.minX - 2;
    const maxX = vb.minX + vb.width + 2;
    const minY = vb.minY - 2;
    const maxY = vb.minY + vb.height + 2;
    const maxVbDim = Math.max(vb.width, vb.height);

    for (const box of frame.texts) {
      if (box.left < minX || box.right > maxX || box.top < minY || box.bottom > maxY) {
        violations.push({
          kind: 'svg-text-escape',
          surface: context.surface,
          source: context.source,
          svgIndex: frame.svgIndex,
          ariaLabel: frame.ariaLabel,
          message: `<text> "${box.text}" box [${box.left.toFixed(1)}, ${box.top.toFixed(1)}, ${box.right.toFixed(1)}, ${box.bottom.toFixed(1)}] escapes viewBox [${vb.minX}, ${vb.minY}, ${vb.width}, ${vb.height}] (±2px)`,
        });
      }

      if (box.fontSize < 4.5 || (maxVbDim > 0 && box.fontSize / maxVbDim < 0.015)) {
        violations.push({
          kind: 'svg-text-tiny',
          surface: context.surface,
          source: context.source,
          svgIndex: frame.svgIndex,
          ariaLabel: frame.ariaLabel,
          message: `<text> "${box.text}" fontSize=${box.fontSize.toFixed(1)} is too small for viewBox ${vb.width}×${vb.height}`,
        });
      }

      // Check <text>-over-line/hand/arc intersections (mid-glyph core, excluding axes & lines shielded by opaque shapes)
      const padX = Math.min(0.6, (box.right - box.left) * 0.08);
      const padY = Math.min(0.4, (box.bottom - box.top) * 0.08);
      const cLeft = box.left + padX;
      const cRight = box.right - padX;
      const cTop = box.top + padY;
      const cBot = box.bottom - padY;
      if (cRight > cLeft && cBot > cTop) {
        for (const seg of frame.segments) {
          if (seg.drawOrder > box.drawOrder) continue;
          const isLongVerticalAxis =
            Math.abs(seg.x2 - seg.x1) < 0.5 && Math.abs(seg.y2 - seg.y1) > vb.height * 0.5;
          const isLongHorizontalAxis =
            Math.abs(seg.y2 - seg.y1) < 0.5 && Math.abs(seg.x2 - seg.x1) > vb.width * 0.5;
          if (isLongVerticalAxis || isLongHorizontalAxis) continue;
          const shieldedByShape = frame.opaqueShapes.some(
            (r) =>
              r.drawOrder > seg.drawOrder &&
              r.drawOrder < box.drawOrder &&
              r.left <= box.left + 1 &&
              r.right >= box.right - 1 &&
              r.top <= box.top + 1 &&
              r.bottom >= box.bottom - 1
          );
          if (shieldedByShape) continue;
          if (segmentIntersectsRect(seg.x1, seg.y1, seg.x2, seg.y2, cLeft, cTop, cRight, cBot)) {
            violations.push({
              kind: 'svg-text-line-overlap',
              surface: context.surface,
              source: context.source,
              svgIndex: frame.svgIndex,
              ariaLabel: frame.ariaLabel,
              message: `<text> "${box.text}" [${box.left.toFixed(1)}, ${box.top.toFixed(1)}, ${box.right.toFixed(1)}, ${box.bottom.toFixed(1)}] intersects stroke (${seg.x1.toFixed(1)},${seg.y1.toFixed(1)})→(${seg.x2.toFixed(1)},${seg.y2.toFixed(1)})`,
            });
            break;
          }
        }
      }
    }

    for (let i = 0; i < frame.texts.length; i += 1) {
      for (let j = i + 1; j < frame.texts.length; j += 1) {
        const a = frame.texts[i];
        const b = frame.texts[j];
        const overlapW = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapH = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlapW > 1.5 && overlapH > 1.5) {
          violations.push({
            kind: 'svg-text-overlap',
            surface: context.surface,
            source: context.source,
            svgIndex: frame.svgIndex,
            ariaLabel: frame.ariaLabel,
            message: `<text> "${a.text}" [${a.left.toFixed(1)}, ${a.top.toFixed(1)}, ${a.right.toFixed(1)}, ${a.bottom.toFixed(1)}] overlaps "${b.text}" [${b.left.toFixed(1)}, ${b.top.toFixed(1)}, ${b.right.toFixed(1)}, ${b.bottom.toFixed(1)}] by ${overlapW.toFixed(1)}×${overlapH.toFixed(1)}`,
          });
        }
      }
    }
  };

  // Tokenize tags and text nodes
  const tokenRe = /(<\/?[a-zA-Z][\w:-]*(?:\s+[^<>]*?)?\/?>)|([^<]+)/g;
  let tok: RegExpExecArray | null;
  while ((tok = tokenRe.exec(html)) !== null) {
    const tagToken = tok[1];
    const textToken = tok[2];

    if (textToken !== undefined) {
      if (activeText && ignoreDepth === 0) {
        activeText.chunks.push(decodeHtmlEntities(textToken));
      }
      continue;
    }

    if (!tagToken) continue;
    const isClosing = tagToken.startsWith('</');
    const isSelfClosing = !isClosing && tagToken.endsWith('/>');
    const nameMatch = tagToken.match(/^<\/?([a-zA-Z][\w:-]*)/);
    if (!nameMatch) continue;
    const tagName = nameMatch[1].toLowerCase();

    if (isClosing) {
      if (ignoreDepth > 0 && (tagName === 'title' || tagName === 'desc')) {
        ignoreDepth -= 1;
        continue;
      }
      const currentSvg = svgStack[svgStack.length - 1];
      if (!currentSvg) continue;

      if (tagName === 'text' && activeText) {
        finalizeText(currentSvg, activeText);
        activeText = null;
      }

      if (tagName === 'svg') {
        const closedSvg = svgStack.pop()!;
        evaluateSvgFrame(closedSvg);
      } else {
        const popped = currentSvg.tagStack.pop();
        if (popped === 'g') {
          currentSvg.transformStack.pop();
          currentSvg.fontSizeStack.pop();
          currentSvg.textAnchorStack.pop();
        }
      }
      continue;
    }

    const attrSlice = tagToken.slice(
      nameMatch[0].length,
      tagToken.length - (isSelfClosing ? 2 : 1)
    );
    const attrs = parseAttributes(attrSlice);

    if (tagName === 'svg') {
      svgCount += 1;
      const frame: SvgStackFrame = {
        svgIndex: svgCount,
        ariaLabel: attrs['aria-label'],
        viewBox: parseViewBox(attrs),
        transformStack: [parseTransformAttr(attrs.transform)],
        fontSizeStack: [attrs['font-size'] || attrs.class ? parseFontSize(attrs) : undefined],
        textAnchorStack: [attrs['text-anchor']?.toLowerCase()],
        tagStack: [],
        texts: [],
        segments: [],
        opaqueShapes: [],
        drawSeq: 0,
      };
      if (isSelfClosing) {
        evaluateSvgFrame(frame);
      } else {
        svgStack.push(frame);
      }
      continue;
    }

    const currentSvg = svgStack[svgStack.length - 1];
    if (!currentSvg) continue;

    if (!isSelfClosing && (tagName === 'title' || tagName === 'desc')) {
      ignoreDepth += 1;
      continue;
    }

    if (tagName === 'g') {
      if (!isSelfClosing) {
        const prevMatrix =
          currentSvg.transformStack[currentSvg.transformStack.length - 1] ?? IDENTITY_MATRIX;
        const ownMatrix = parseTransformAttr(attrs.transform);
        currentSvg.transformStack.push(multiplyMatrix(prevMatrix, ownMatrix));

        const prevFs = currentSvg.fontSizeStack[currentSvg.fontSizeStack.length - 1];
        const nextFs =
          attrs['font-size'] || attrs.class ? parseFontSize(attrs, prevFs) : prevFs;
        currentSvg.fontSizeStack.push(nextFs);

        const prevAnchor = currentSvg.textAnchorStack[currentSvg.textAnchorStack.length - 1];
        currentSvg.textAnchorStack.push(attrs['text-anchor']?.toLowerCase() ?? prevAnchor);
        currentSvg.tagStack.push('g');
      }
      continue;
    }

    if (tagName === 'text') {
      const parentMatrix =
        currentSvg.transformStack[currentSvg.transformStack.length - 1] ?? IDENTITY_MATRIX;
      const ownMatrix = parseTransformAttr(attrs.transform);
      const inheritedFs = currentSvg.fontSizeStack[currentSvg.fontSizeStack.length - 1];
      const inheritedAnchor = currentSvg.textAnchorStack[currentSvg.textAnchorStack.length - 1];

      const capture: ActiveTextCapture = {
        attrs,
        matrix: multiplyMatrix(parentMatrix, ownMatrix),
        fontSize: parseFontSize(attrs, inheritedFs),
        textAnchor: (attrs['text-anchor'] ?? inheritedAnchor ?? 'start').toLowerCase(),
        dominantBaseline: (attrs['dominant-baseline'] ?? 'alphabetic').toLowerCase(),
        chunks: [],
      };
      if (isSelfClosing) {
        finalizeText(currentSvg, capture);
      } else {
        activeText = capture;
        currentSvg.tagStack.push('text');
      }
      continue;
    }

    if (tagName === 'rect') {
      const fill = (attrs.fill ?? '').trim().toLowerCase();
      if (fill && fill !== 'none' && fill !== 'transparent') {
        const parentMatrix =
          currentSvg.transformStack[currentSvg.transformStack.length - 1] ?? IDENTITY_MATRIX;
        const ownMatrix = parseTransformAttr(attrs.transform);
        const m = multiplyMatrix(parentMatrix, ownMatrix);
        const rx = parseFirstNumber(attrs.x, 0);
        const ry = parseFirstNumber(attrs.y, 0);
        const rw = parseFirstNumber(attrs.width, 0);
        const rh = parseFirstNumber(attrs.height, 0);
        if (rw > 0 && rh > 0) {
          const corners = [
            applyMatrix(m, rx, ry),
            applyMatrix(m, rx + rw, ry),
            applyMatrix(m, rx + rw, ry + rh),
            applyMatrix(m, rx, ry + rh),
          ];
          currentSvg.drawSeq += 1;
          currentSvg.opaqueShapes.push({
            left: Math.min(...corners.map((c) => c.x)),
            top: Math.min(...corners.map((c) => c.y)),
            right: Math.max(...corners.map((c) => c.x)),
            bottom: Math.max(...corners.map((c) => c.y)),
            drawOrder: currentSvg.drawSeq,
          });
        }
      }
    } else if (tagName === 'circle') {
      const fill = (attrs.fill ?? '').trim().toLowerCase();
      if (fill && fill !== 'none' && fill !== 'transparent') {
        const parentMatrix =
          currentSvg.transformStack[currentSvg.transformStack.length - 1] ?? IDENTITY_MATRIX;
        const ownMatrix = parseTransformAttr(attrs.transform);
        const m = multiplyMatrix(parentMatrix, ownMatrix);
        const cx = parseFirstNumber(attrs.cx, 0);
        const cy = parseFirstNumber(attrs.cy, 0);
        const r = parseFirstNumber(attrs.r, 0);
        if (r > 0) {
          const p1 = applyMatrix(m, cx - r * 0.75, cy - r * 0.75);
          const p2 = applyMatrix(m, cx + r * 0.75, cy + r * 0.75);
          currentSvg.drawSeq += 1;
          currentSvg.opaqueShapes.push({
            left: Math.min(p1.x, p2.x),
            top: Math.min(p1.y, p2.y),
            right: Math.max(p1.x, p2.x),
            bottom: Math.max(p1.y, p2.y),
            drawOrder: currentSvg.drawSeq,
          });
        }
      }
    } else if (tagName === 'line' || tagName === 'polyline' || tagName === 'path') {
      const stroke = (attrs.stroke ?? '').trim().toLowerCase();
      const strokeWidth = parseFirstNumber(attrs['stroke-width'] ?? attrs.strokewidth, 1);
      const fill = (attrs.fill ?? '').trim().toLowerCase();
      if (
        stroke &&
        !LIGHT_GRID_STROKES.has(stroke) &&
        strokeWidth >= 0.9 &&
        (tagName !== 'path' || !fill || fill === 'none')
      ) {
        const parentMatrix =
          currentSvg.transformStack[currentSvg.transformStack.length - 1] ?? IDENTITY_MATRIX;
        const ownMatrix = parseTransformAttr(attrs.transform);
        const m = multiplyMatrix(parentMatrix, ownMatrix);
        currentSvg.drawSeq += 1;
        const seq = currentSvg.drawSeq;
        if (tagName === 'line') {
          const x1 = parseFirstNumber(attrs.x1, 0);
          const y1 = parseFirstNumber(attrs.y1, 0);
          const x2 = parseFirstNumber(attrs.x2, 0);
          const y2 = parseFirstNumber(attrs.y2, 0);
          if (Math.hypot(x2 - x1, y2 - y1) >= 8) {
            const p1 = applyMatrix(m, x1, y1);
            const p2 = applyMatrix(m, x2, y2);
            currentSvg.segments.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, strokeWidth, drawOrder: seq });
          }
        } else if (tagName === 'polyline' && attrs.points) {
          const nums = attrs.points.trim().split(/[\s,]+/).map(Number).filter(Number.isFinite);
          for (let i = 0; i + 3 < nums.length; i += 2) {
            const p1 = applyMatrix(m, nums[i], nums[i + 1]);
            const p2 = applyMatrix(m, nums[i + 2], nums[i + 3]);
            currentSvg.segments.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, strokeWidth, drawOrder: seq });
          }
        } else if (tagName === 'path' && attrs.d) {
          currentSvg.segments.push(...parsePathSegments(attrs.d, m, strokeWidth, seq));
        }
      }
    }

    if (!isSelfClosing) {
      currentSvg.tagStack.push(tagName);
    }
  }

  return { svgCount, textCount, violations };
}

export interface StressVisualCase {
  id: string;
  visual: WorksheetVisual;
}

export interface StressWarmUpCase {
  id: string;
  visual: WarmUpVisual;
}

export function buildStressWorksheetVisualCases(): StressVisualCase[] {
  return [
    {
      id: 'stress-box-division-4digit',
      visual: {
        kind: 'box-division',
        dividend: 9876,
        divisor: 87,
        digits: 4,
        digitParts: [9, 8, 7, 6],
      },
    },
    {
      id: 'stress-whole-multiply-3x2',
      visual: {
        kind: 'whole-multiply',
        a: 987,
        b: 65,
        colLabels: ['900', '80', '7'],
        rowLabels: ['60', '5'],
      },
    },
    {
      id: 'stress-g4-area-2d-3x2',
      visual: {
        kind: 'g4-multi-digit-ops',
        variant: 'area-2d',
        a: 987,
        b: 65,
        colLabels: ['900', '80', '7'],
        rowLabels: ['60', '5'],
      },
    },
    {
      id: 'stress-coordinate-plane-adjacent',
      visual: {
        kind: 'coordinate-plane',
        variant: 'read',
        points: [
          { x: 0, y: 0, label: 'A (0, 0)' },
          { x: 1, y: 0, label: 'B (1, 0)' },
          { x: 0, y: 1, label: 'C (0, 1)' },
          { x: 9, y: 10, label: 'D (9, 10)' },
          { x: 10, y: 10, label: 'E (10, 10)' },
        ],
        connectPolygon: false,
      },
    },
    {
      id: 'stress-coordinate-plane-short-labels',
      visual: {
        kind: 'coordinate-plane',
        variant: 'missing-vertex',
        points: [
          { x: 0, y: 10, label: 'P' },
          { x: 10, y: 10, label: 'Q' },
          { x: 10, y: 0, label: 'R' },
          { x: 9, y: 10, label: 'S' },
        ],
        connectPolygon: true,
      },
    },
    {
      id: 'stress-g3-rounding-number-line-3digit',
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'round-100',
        a: 387,
        lower: '300',
        mid: '350',
        upper: '400',
      },
    },
    {
      id: 'stress-g4-round-whole-4digit',
      visual: {
        kind: 'g4-place-value-decimals',
        variant: 'round-whole',
        value: '8499',
        roundTo: 1000,
        lower: '8,000',
        mid: '8,500',
        upper: '9,000',
      },
    },
    {
      id: 'stress-g4-protractor-0',
      visual: {
        kind: 'g4-angles-shapes',
        variant: 'protractor',
        angleA: 135,
      },
    },
    {
      id: 'stress-g4-protractor-10',
      visual: {
        kind: 'g4-angles-shapes',
        variant: 'protractor',
        angleA: 15,
      },
    },
    {
      id: 'stress-g4-angle-sum',
      visual: {
        kind: 'g4-angles-shapes',
        variant: 'angle-sum',
        angleA: 115,
        angleB: 35,
        totalAngle: 150,
      },
    },
    {
      id: 'stress-k2-clock',
      visual: {
        kind: 'clock-face',
        hour: 12,
        minute: 55,
        precision: '5-min',
        hideDigital: true,
      },
    },
    {
      id: 'stress-g3-clock',
      visual: {
        kind: 'g3-measurement-time',
        variant: 'clock',
        hour: 11,
        minute: 47,
      },
    },
    {
      id: 'stress-g3-line-plot-crowded-quarters',
      visual: {
        kind: 'g3-measurement-time',
        variant: 'line-plot',
        linePlotQuarters: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 6, 6, 6, 12, 12],
        linePlotLabel: 'Pencil Lengths (inches, ¼-in ticks)',
      },
    },
    {
      id: 'stress-g3-scaled-bar-long-labels',
      visual: {
        kind: 'g3-scaled-graphs',
        graphType: 'bar',
        scale: 10,
        title: 'Elementary School Science Fair Votes',
        symbolLabel: 'Votes',
        categories: [
          { label: 'Solar System', iconCount: 4 },
          { label: 'Rainforest', iconCount: 6 },
          { label: 'Ocean Reefs', iconCount: 3 },
          { label: 'Volcanoes', iconCount: 5 },
        ],
      },
    },
    {
      id: 'stress-g3-scaled-picture-long-labels',
      visual: {
        kind: 'g3-scaled-graphs',
        graphType: 'picture',
        scale: 5,
        title: 'Books Read This Month',
        symbolLabel: 'Book',
        categories: [
          { label: 'Kindergarten', iconCount: 5 },
          { label: 'First Grade', iconCount: 7 },
          { label: 'Second Grade', iconCount: 6 },
        ],
      },
    },
    {
      id: 'stress-g4-fraction-24-segments',
      visual: {
        kind: 'g4-fraction-equivalence',
        variant: 'equivalent',
        aNum: 2,
        aDen: 3,
        bNum: 16,
        bDen: 24,
        multiplier: 8,
      },
    },
    {
      id: 'stress-g3-fraction-number-line',
      visual: {
        kind: 'g3-fractions-number-line',
        variant: 'number-line',
        numA: 7,
        denA: 8,
        maxWhole: 3,
        hidePointLabel: false,
      },
    },
    {
      id: 'stress-k2-open-number-line-tight-jumps',
      visual: {
        kind: 'open-number-line',
        min: 100,
        max: 1000,
        start: 345,
        jumps: [200, 30, 4, 1],
        hideEnd: true,
      },
    },
  ];
}

export function buildStressWarmUpVisualCases(): StressWarmUpCase[] {
  return [
    {
      id: 'stress-warmup-fraction-bars-24',
      visual: {
        kind: 'fraction-bars',
        bars: [
          { label: '16/24', num: 16, den: 24, tone: 'teal' },
          { label: '2/3', num: 2, den: 3, tone: 'amber' },
        ],
      },
    },
    {
      id: 'stress-warmup-coordinate-adjacent',
      visual: {
        kind: 'coordinate-mini',
        points: [
          { x: 0, y: 0, label: 'A(0,0)' },
          { x: 1, y: 0, label: 'B(1,0)' },
          { x: 9, y: 10, label: 'C(9,10)' },
          { x: 10, y: 10, label: 'D(10,10)' },
        ],
      },
    },
    {
      id: 'stress-warmup-number-line-tight',
      visual: {
        kind: 'number-line',
        min: 0,
        max: 1000,
        stepLabel: 'Rounding Benchmarks',
        markers: [
          { pos: 0, label: '0' },
          { pos: 300, label: '300' },
          { pos: 350, label: '350', highlight: true },
          { pos: 400, label: '400' },
          { pos: 1000, label: '1,000' },
        ],
      },
    },
    {
      id: 'stress-warmup-prism-3digit',
      visual: {
        kind: 'prism-dims',
        l: 120,
        w: 45,
        h: 36,
        unit: 'cm',
      },
    },
  ];
}

export function auditAllRenderedSvgLayouts(): FullSvgLayoutAuditResult {
  let checkedRenderCount = 0;
  let svgCount = 0;
  let textCount = 0;
  const violations: SvgLayoutViolation[] = [];

  const scan = (html: string, surface: string, source: string) => {
    checkedRenderCount += 1;
    const res = auditSvgMarkup(html, { surface, source });
    svgCount += res.svgCount;
    textCount += res.textCount;
    violations.push(...res.violations);
  };

  // 1. All 48 unit worksheets x 3 seeds (full WorksheetPrintLayout)
  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of [101, 202, 303] as const) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      const html = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec }));
      scan(html, 'unit-worksheet', `${builder.id} (seed=${seed})`);
    }
  }

  // 2. All 48 Exit Ticket topics x 3 seeds
  for (const topicMeta of EXIT_TICKET_TOPICS) {
    for (const seed of [202605, 1, 42] as const) {
      const questions = generateExitTicket(topicMeta.id, 6, seed);
      for (const q of questions) {
        const printVisual = deriveTopicPrintVisual(topicMeta.id, q.prompt, q.standard);
        if (!printVisual) continue;
        const html = renderToStaticMarkup(createElement(ProblemVisual, { visual: printVisual }));
        scan(html, 'exit-ticket', `${topicMeta.id} (seed=${seed}, q=${q.id})`);
      }
    }
  }

  // 3. Review Packets across all 6 grades
  for (const g of GRADE_LIST) {
    for (const units of [
      ['unit-1', 'unit-2', 'unit-3'],
      ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
    ] as const) {
      for (const seed of [202605, 202603] as const) {
        const packet = generateReviewPacket({ grade: g.grade, units: [...units], count: 6, seed });
        for (const p of packet.problems) {
          const topic = (
            g.grade === 5 ? p.unitId : g.grade === 0 ? `gk-${p.unitId}` : `g${g.grade}-${p.unitId}`
          ) as ExitTicketTopic;
          const printVisual = deriveTopicPrintVisual(topic, p.prompt, p.standard);
          if (!printVisual) continue;
          const html = renderToStaticMarkup(createElement(ProblemVisual, { visual: printVisual }));
          scan(html, 'review-packet', `${topic} (${units.join(',')}, seed=${seed}, #${p.number})`);
        }
      }
    }
  }

  // 4. WarmUpVisualBoard (Grades 0..5 x Units 1..7 x 4 routines, static + batch, revealed false/true)
  const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
  const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
  for (const g of grades) {
    for (const u of units) {
      for (const routine of WARM_UP_ROUTINES) {
        const prompts = [
          ...getWarmUpPrompts(g, u, routine.id),
          ...generateWarmUpBatch(g, u, routine.id, 202605),
        ];
        for (const p of prompts) {
          for (const revealed of [false, true] as const) {
            const html = renderToStaticMarkup(
              createElement(WarmUpVisualBoard, {
                visual: p.visual,
                wodbItems: p.wodbItems,
                revealed,
              })
            );
            scan(html, 'warm-up', `${p.id} (revealed=${revealed})`);
          }
        }
      }
    }
  }

  // 5. Worst-case multi-digit stress visuals
  for (const sc of buildStressWorksheetVisualCases()) {
    const html = renderToStaticMarkup(createElement(ProblemVisual, { visual: sc.visual }));
    scan(html, 'stress-worksheet', sc.id);
  }
  for (const sc of buildStressWarmUpVisualCases()) {
    const html = renderToStaticMarkup(
      createElement(WarmUpVisualBoard, { visual: sc.visual, revealed: true })
    );
    scan(html, 'stress-warm-up', sc.id);
  }

  return { checkedRenderCount, svgCount, textCount, violations };
}
