import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ProblemVisual } from '../../components/worksheet/WorksheetPrintLayout.tsx';
import {
  auditAllRenderedSvgLayouts,
  auditSvgMarkup,
} from './svgLayoutAudit.ts';

describe('SVG layout geometry, viewBox containment & text-collision audit', () => {
  it('flags synthetic out-of-bounds and overlapping <text> elements including short tick labels', () => {
    const outOfBounds = `
      <svg viewBox="0 0 100 50">
        <text x="98" y="25" font-size="12" text-anchor="start">1000</text>
      </svg>
    `;
    const escapeRes = auditSvgMarkup(outOfBounds, { surface: 'unit-test', source: 'escape' });
    expect(escapeRes.violations.some((v) => v.kind === 'svg-text-escape')).toBe(true);

    const tickOverlap = `
      <svg viewBox="0 0 200 60">
        <text x="50" y="30" font-size="10" text-anchor="middle">10</text>
        <text x="53" y="30" font-size="10" text-anchor="middle">20</text>
      </svg>
    `;
    const overlapRes = auditSvgMarkup(tickOverlap, { surface: 'unit-test', source: 'tick-overlap' });
    expect(overlapRes.violations.some((v) => v.kind === 'svg-text-overlap')).toBe(true);

    const rotatedTransform = `
      <svg viewBox="0 0 100 100">
        <g transform="translate(50, 50) rotate(90)">
          <text x="0" y="0" font-size="12" text-anchor="middle">Hello</text>
        </g>
      </svg>
    `;
    const rotRes = auditSvgMarkup(rotatedTransform, { surface: 'unit-test', source: 'rotated' });
    expect(rotRes.violations).toHaveLength(0);

    const tailwindClassFallback = `
      <svg viewBox="0 0 60 30">
        <text x="30" y="20" class="text-[10px]" text-anchor="middle">OK</text>
      </svg>
    `;
    const twRes = auditSvgMarkup(tailwindClassFallback, { surface: 'unit-test', source: 'tw' });
    expect(twRes.violations).toHaveLength(0);

    // <text>-over-line/polyline/path collision detection
    const textOverLine = `
      <svg viewBox="0 0 120 80">
        <line x1="30" y1="20" x2="90" y2="60" stroke="#0f172a" stroke-width="2" />
        <text x="60" y="43" font-size="12" text-anchor="middle">12</text>
      </svg>
    `;
    const lineOverlapRes = auditSvgMarkup(textOverLine, { surface: 'unit-test', source: 'line-overlap' });
    expect(lineOverlapRes.violations.some((v) => v.kind === 'svg-text-line-overlap')).toBe(true);

    const textOverPath = `
      <svg viewBox="0 0 120 80">
        <path d="M 20 50 Q 60 20 100 50" fill="none" stroke="#4f46e5" stroke-width="2" />
        <text x="60" y="38" font-size="11" text-anchor="middle">+10</text>
      </svg>
    `;
    const pathOverlapRes = auditSvgMarkup(textOverPath, { surface: 'unit-test', source: 'path-overlap' });
    expect(pathOverlapRes.violations.some((v) => v.kind === 'svg-text-line-overlap')).toBe(true);

    // Opaque shield (<rect> / <circle> drawn between stroke and <text>) prevents false-positive overlap
    const shieldedByRect = `
      <svg viewBox="0 0 120 80">
        <line x1="20" y1="40" x2="100" y2="40" stroke="#0f172a" stroke-width="2" />
        <rect x="44" y="30" width="32" height="18" rx="4" fill="#ffffff" />
        <text x="60" y="43" font-size="12" text-anchor="middle">12</text>
      </svg>
    `;
    const shieldedRes = auditSvgMarkup(shieldedByRect, { surface: 'unit-test', source: 'shielded-rect' });
    expect(shieldedRes.violations.some((v) => v.kind === 'svg-text-line-overlap')).toBe(false);

    // Tiny SVG text detection (< 4.5 SVG units or < 1.5% of max viewBox dimension)
    const tinyText = `
      <svg viewBox="0 0 400 100">
        <text x="200" y="50" font-size="4" text-anchor="middle">tiny</text>
      </svg>
    `;
    const tinyRes = auditSvgMarkup(tinyText, { surface: 'unit-test', source: 'tiny-text' });
    expect(tinyRes.violations.some((v) => v.kind === 'svg-text-tiny')).toBe(true);
  });

  it('has zero SVG <text> escapes or collisions across all 48 unit worksheets, 48 Exit Tickets, Review Packets, Warm-Ups, and stress visuals', () => {
    const result = auditAllRenderedSvgLayouts();
    expect(result.svgCount).toBeGreaterThan(500);
    expect(result.textCount).toBeGreaterThan(2000);

    if (result.violations.length > 0) {
      const sample = result.violations
        .slice(0, 30)
        .map((v) => `[${v.kind}] ${v.surface} :: ${v.source} (svg#${v.svgIndex} ${v.ariaLabel ?? ''}): ${v.message}`)
        .join('\n');
      expect(result.violations, `Found ${result.violations.length} SVG layout violations:\n${sample}`).toEqual([]);
    }
  });

  it('clamps extreme PrintRulerMeasure objectLabel cleanly inside viewBox', () => {
    const html = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: {
          kind: 'ruler-measure',
          unit: 'cm',
          maxUnits: 30,
          startUnit: 0,
          objectUnits: 1,
          objectLabel: 'Very long crayon label',
          hideMeasurement: true,
        },
      })
    );
    const res = auditSvgMarkup(html, {
      surface: 'stress-worksheet',
      source: 'stress-ruler-measure-long-label',
    });
    expect(res.svgCount).toBe(1);
    expect(res.violations).toEqual([]);
  });
});
