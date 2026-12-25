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
