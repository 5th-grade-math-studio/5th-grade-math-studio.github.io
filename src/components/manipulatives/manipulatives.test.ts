import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { renderK2Visual } from '../worksheet/renderK2Visual.tsx';
import {
  AnalogClockK2Svg,
  BaseTenBlocksSvg,
  CoinsAndClockSvg,
  CoinsTraySvg,
  NumberBondSvg,
  OpenNumberLineSvg,
  PictureBarRulerSvg,
  RekenrekSvg,
  RulerMeasureSvg,
  ShapePartitionSvg,
  TenFrameSvg,
  UnscaledGraphSvg,
} from './index.ts';

const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;

function assertCleanMarkup(html: string, name: string) {
  expect(html, `${name} must render <svg>`).toContain('<svg');
  expect(html, `${name} must not contain inline style=`).not.toMatch(/\sstyle\s*=/i);
  expect(html, `${name} must not contain AI branding`).not.toMatch(FORBIDDEN_AI_WORDS);
}

describe('K–2 reusable SVG manipulatives', () => {
  it('renders TenFrameSvg in 5-frame, 10-frame, and 20-frame variants with 48px touch targets and dashed hideCount', () => {
    for (const variant of ['5-frame', '10-frame', '20-frame'] as const) {
      const html = renderToStaticMarkup(
        createElement(TenFrameSvg, {
          variant,
          countA: 4,
          countB: variant === '5-frame' ? 1 : 3,
          interactive: true,
          onToggleSlot: vi.fn(),
        })
      );
      assertCleanMarkup(html, `TenFrameSvg ${variant}`);
      expect(html).toContain('min-h-[48px]');
      expect(html).toContain('min-w-[48px]');
    }

    const hiddenHtml = renderToStaticMarkup(
      createElement(TenFrameSvg, {
        variant: '10-frame',
        countA: 6,
        countB: 2,
        hideCount: true,
      })
    );
    assertCleanMarkup(hiddenHtml, 'TenFrameSvg hideCount');
    expect(hiddenHtml).toContain('Total: ?');
    expect(hiddenHtml).toContain('border-dashed');
    expect(hiddenHtml).not.toContain('>8<');
  });

  it('renders RekenrekSvg in 20-bead and 100-bead variants with 5-grouped beads and dashed hideTotal', () => {
    const html20 = renderToStaticMarkup(
      createElement(RekenrekSvg, {
        variant: '20-bead',
        rows: [6, 4],
        interactive: true,
        onSlideRow: vi.fn(),
      })
    );
    assertCleanMarkup(html20, 'RekenrekSvg 20-bead');
    expect(html20).toContain('Left: 10');
    expect(html20).toContain('min-h-[48px]');

    const html100 = renderToStaticMarkup(
      createElement(RekenrekSvg, {
        variant: '100-bead',
        rows: [10, 10, 5, 0, 0, 0, 0, 0, 0, 0],
        hideTotal: true,
      })
    );
    assertCleanMarkup(html100, 'RekenrekSvg 100-bead');
    expect(html100).toContain('Left: ?');
    expect(html100).toContain('border-dashed');
    expect(html100).not.toContain('Left: 25');
  });

  it('renders NumberBondSvg in top-down and left-right orientations with dashed ? unknownSlot', () => {
    const topDownHtml = renderToStaticMarkup(
      createElement(NumberBondSvg, {
        whole: 12,
        partA: 7,
        partB: null,
        unknownSlot: 'partB',
        orientation: 'top-down',
        interactive: true,
        onSelectSlot: vi.fn(),
      })
    );
    assertCleanMarkup(topDownHtml, 'NumberBondSvg top-down');
    expect(topDownHtml).toContain('stroke-dasharray="6 4"');
    expect(topDownHtml).toContain('border-dashed');
    expect(topDownHtml).toContain('min-h-[48px]');
    expect(topDownHtml).toContain('Part 2:');

    const leftRightHtml = renderToStaticMarkup(
      createElement(NumberBondSvg, {
        whole: 15,
        partA: 9,
        partB: 6,
        unknownSlot: 'whole',
        orientation: 'left-right',
      })
    );
    assertCleanMarkup(leftRightHtml, 'NumberBondSvg left-right');
    expect(leftRightHtml).toContain('stroke-dasharray="6 4"');
    expect(leftRightHtml).not.toContain('>15<');
  });

  it('renders BaseTenBlocksSvg with hundreds, tens, ones, regroup cue, and interactive bundle/unbundle controls', () => {
    const html = renderToStaticMarkup(
      createElement(BaseTenBlocksSvg, {
        hundreds: 1,
        tens: 2,
        ones: 13,
        showRegroupCue: true,
        interactive: true,
        onBundleTen: vi.fn(),
        onUnbundleTen: vi.fn(),
      })
    );
    assertCleanMarkup(html, 'BaseTenBlocksSvg');
    expect(html).toContain('Total: 133');
    expect(html).toContain('10 ones can bundle into 1 ten!');
    expect(html).toContain('min-h-[48px]');

    const hiddenHtml = renderToStaticMarkup(
      createElement(BaseTenBlocksSvg, {
        hundreds: 2,
        tens: 4,
        ones: 5,
        hideTotal: true,
      })
    );
    assertCleanMarkup(hiddenHtml, 'BaseTenBlocksSvg hideTotal');
    expect(hiddenHtml).toContain('Total: ?');
    expect(hiddenHtml).toContain('border-dashed');
    expect(hiddenHtml).not.toContain('Total: 245');

    const thousandHtml = renderToStaticMarkup(
      createElement(BaseTenBlocksSvg, {
        hundreds: 10,
        tens: 0,
        ones: 0,
      })
    );
    assertCleanMarkup(thousandHtml, 'BaseTenBlocksSvg 1000');
    expect(thousandHtml).toContain('Total: 1000');
    expect(thousandHtml).toContain('<span>Hundreds</span><span class="tabular-nums">10</span>');
    expect(thousandHtml.match(/width="19" height="24"/g)).toHaveLength(10);

    const unbundleHtml = renderToStaticMarkup(
      createElement(BaseTenBlocksSvg, {
        tens: 4,
        ones: 12,
        showRegroupCue: true,
        regroupDirection: 'unbundle',
      })
    );
    assertCleanMarkup(unbundleHtml, 'BaseTenBlocksSvg unbundle cue');
    expect(unbundleHtml).toContain('1 ten unbundled into 10 ones!');
    expect(unbundleHtml).not.toContain('10 ones can bundle into 1 ten!');

    const printThousandHtml = renderToStaticMarkup(
      renderK2Visual({
        kind: 'base-ten-chart',
        hundreds: 10,
        tens: 0,
        ones: 0,
        hideTotal: false,
      })
    );
    assertCleanMarkup(printThousandHtml, 'PrintBaseTenChart 1000');
    expect(printThousandHtml).toContain('Total: 1000');
    expect(printThousandHtml.match(/width="11\.5" height="11"/g)).toHaveLength(10);
  });

  it('renders OpenNumberLineSvg across ranges with jump arcs, hideTarget ?, and 48px jump controls', () => {
    for (const range of ['0-10', '0-20', '0-100', '0-1000'] as const) {
      const html = renderToStaticMarkup(
        createElement(OpenNumberLineSvg, {
          range,
          start: range === '0-1000' ? 240 : 3,
          jumps: [{ delta: range === '0-10' ? 1 : 10 }, { delta: 1 }],
          interactive: true,
          onJump: vi.fn(),
        })
      );
      assertCleanMarkup(html, `OpenNumberLineSvg ${range}`);
      expect(html).toContain('min-h-[48px]');
    }

    const hiddenHtml = renderToStaticMarkup(
      createElement(OpenNumberLineSvg, {
        range: '0-100',
        start: 27,
        jumps: [{ delta: 10 }, { delta: 10 }, { delta: 4 }],
        hideTarget: true,
      })
    );
    assertCleanMarkup(hiddenHtml, 'OpenNumberLineSvg hideTarget');
    expect(hiddenHtml).toContain('Landing: ?');
    expect(hiddenHtml).toContain('border-dashed');
    expect(hiddenHtml).not.toContain('Landing: 51');
  });

  it('renders CoinsTraySvg, AnalogClockK2Svg, and CoinsAndClockSvg wrapper cleanly', () => {
    const coinsHtml = renderToStaticMarkup(
      createElement(CoinsTraySvg, {
        coins: ['quarter', 'dime', 'nickel', 'penny'],
        interactive: true,
        onToggleCoin: vi.fn(),
        onAddCoin: vi.fn(),
      })
    );
    assertCleanMarkup(coinsHtml, 'CoinsTraySvg');
    expect(coinsHtml).toContain('Total: 41¢');
    expect(coinsHtml).toContain('min-h-[48px]');

    const hiddenCoinsHtml = renderToStaticMarkup(
      createElement(CoinsAndClockSvg, {
        kind: 'coins',
        coins: ['quarter', 'quarter'],
        hideTotal: true,
      })
    );
    assertCleanMarkup(hiddenCoinsHtml, 'CoinsAndClockSvg coins hideTotal');
    expect(hiddenCoinsHtml).toContain('Total: ?¢');
    expect(hiddenCoinsHtml).not.toContain('Total: 50¢');

    const clockHtml = renderToStaticMarkup(
      createElement(AnalogClockK2Svg, {
        hour: 3,
        minute: 30,
        precision: 'half-hour',
        interactive: true,
        onStepMinutes: vi.fn(),
      })
    );
    assertCleanMarkup(clockHtml, 'AnalogClockK2Svg');
    expect(clockHtml).toContain('3:30');
    expect(clockHtml).toContain('transform="rotate(');
    expect(clockHtml).toContain('min-h-[48px]');

    const hiddenClockHtml = renderToStaticMarkup(
      createElement(CoinsAndClockSvg, {
        kind: 'clock',
        hour: 7,
        minute: 45,
        precision: '5-min',
        hideDigital: true,
      })
    );
    assertCleanMarkup(hiddenClockHtml, 'CoinsAndClockSvg clock hideDigital');
    expect(hiddenClockHtml).toContain('?:??');
    expect(hiddenClockHtml).not.toContain('7:45');
  });

  it('renders UnscaledGraphSvg, RulerMeasureSvg, ShapePartitionSvg (2D + 3D), and PictureBarRulerSvg wrapper', () => {
    const graphHtml = renderToStaticMarkup(
      createElement(UnscaledGraphSvg, {
        graphType: 'picture',
        title: 'Favorite Fruit',
        categories: [
          { label: 'Apples', count: 4 },
          { label: 'Pears', count: 2 },
        ],
        interactive: true,
        onSetCategoryCount: vi.fn(),
      })
    );
    assertCleanMarkup(graphHtml, 'UnscaledGraphSvg');
    expect(graphHtml).toContain('Favorite Fruit (1 = 1 item)');
    expect(graphHtml).toContain('min-h-[48px]');

    const rulerDirectHtml = renderToStaticMarkup(
      createElement(RulerMeasureSvg, {
        unit: 'in',
        maxUnits: 12,
        objectUnits: 5,
        objectLabel: 'Pencil',
      })
    );
    assertCleanMarkup(rulerDirectHtml, 'RulerMeasureSvg direct');
    expect(rulerDirectHtml).toContain('Pencil: 5 in');

    const rulerHtml = renderToStaticMarkup(
      createElement(PictureBarRulerSvg, {
        kind: 'ruler',
        unit: 'cm',
        maxUnits: 15,
        objectUnits: 9,
        objectLabel: 'Crayon',
        hideMeasurement: true,
        interactive: true,
        onChangeUnits: vi.fn(),
      })
    );
    assertCleanMarkup(rulerHtml, 'RulerMeasureSvg');
    expect(rulerHtml).toContain('Length: ? cm');
    expect(rulerHtml).not.toContain('9 cm');
    expect(rulerHtml).toContain('min-h-[48px]');

    // 2D partitioned shapes
    for (const shape of ['circle', 'rectangle', 'square'] as const) {
      const shape2d = renderToStaticMarkup(
        createElement(ShapePartitionSvg, {
          shape,
          parts: 4,
          shadedParts: 1,
          interactive: true,
          onTogglePart: vi.fn(),
        })
      );
      assertCleanMarkup(shape2d, `ShapePartitionSvg ${shape}`);
      expect(shape2d).toContain('1/4');
      expect(shape2d).toContain('min-h-[48px]');
    }

    // 2D partitioned shapes with hideFraction must not leak Halves / Fourths
    for (const parts of [2, 4] as const) {
      const hiddenShape = renderToStaticMarkup(
        createElement(ShapePartitionSvg, {
          shape: 'circle',
          parts,
          shadedParts: 1,
          hideFraction: true,
        })
      );
      assertCleanMarkup(hiddenShape, `ShapePartitionSvg hideFraction parts=${parts}`);
      expect(hiddenShape).toContain('equal shares');
      expect(hiddenShape).toContain('Shaded: ?');
      expect(hiddenShape).toContain('border-dashed');
      expect(hiddenShape).not.toMatch(/halves|fourths/i);
    }

    // 3D shapes with face highlight & hideFraction
    for (const shape of ['cube', 'rectangular-prism', 'cylinder', 'cone', 'sphere'] as const) {
      const shape3d = renderToStaticMarkup(
        createElement(PictureBarRulerSvg, {
          kind: 'shape-partition',
          shape,
          highlightFaces: true,
          hideFraction: shape === 'cylinder',
        })
      );
      assertCleanMarkup(shape3d, `ShapePartitionSvg ${shape}`);
      if (shape === 'cylinder') {
        expect(shape3d).toContain('Faces: ?');
        expect(shape3d).toContain('border-dashed');
      }
    }
  });
});
