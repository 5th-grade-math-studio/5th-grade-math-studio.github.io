import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import { mapWholeToCols, translatePlaceColumns, type DeriveVisualOptions } from './shared.ts';

function clampBound(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function k2WorksheetVisualToPdfWorkspace(
  visual: WorksheetVisual,
  opts?: DeriveVisualOptions
): PdfWorkspaceSpec | undefined {
  switch (visual.kind) {
    case 'ten-frame': {
      const filledA = Math.round(clampBound(visual.filledA, 0, visual.frameSize));
      const filledB =
        visual.filledB !== undefined
          ? Math.round(clampBound(visual.filledB, 0, visual.frameSize - filledA))
          : undefined;
      return {
        kind: 'ten-frame',
        frameSize: visual.frameSize,
        filledA,
        ...(filledB !== undefined ? { filledB } : {}),
        hideCount: visual.hideCount ?? true,
      };
    }

    case 'number-bond': {
      const clampSlot = (v: number | null | undefined): number | null | undefined => {
        if (v === undefined || v === null) return v;
        return clampBound(v, 0, 1000);
      };
      return {
        kind: 'number-bond',
        ...(visual.whole !== undefined ? { whole: clampSlot(visual.whole) } : {}),
        ...(visual.partA !== undefined ? { partA: clampSlot(visual.partA) } : {}),
        ...(visual.partB !== undefined ? { partB: clampSlot(visual.partB) } : {}),
        ...(visual.unknown !== undefined ? { unknown: visual.unknown } : {}),
      };
    }

    case 'base-ten-chart': {
      return {
        kind: 'base-ten-chart',
        hundreds: Math.round(clampBound(visual.hundreds ?? 0, 0, 9)),
        tens: Math.round(clampBound(visual.tens ?? 0, 0, 20)),
        ones: Math.round(clampBound(visual.ones ?? 0, 0, 20)),
        ...(visual.showValueBoxes !== undefined
          ? { showValueBoxes: visual.showValueBoxes }
          : {}),
        hideTotal: visual.hideTotal ?? true,
      };
    }

    case 'open-number-line': {
      const min = clampBound(visual.min, -100, 999);
      const max = clampBound(Math.max(min + 1, visual.max), -100, 1000);
      return {
        kind: 'open-number-line',
        min,
        max,
        ...(visual.start !== undefined
          ? { start: clampBound(visual.start, -100, 1000) }
          : {}),
        ...(visual.jumps !== undefined
          ? {
              jumps: visual.jumps
                .slice(0, 12)
                .map((j) => clampBound(j, -1000, 1000)),
            }
          : {}),
        hideEnd: visual.hideEnd ?? true,
      };
    }

    case 'coin-tray': {
      const coins = visual.coins.slice(0, 20);
      if (coins.length === 0) return undefined;
      return {
        kind: 'coin-tray',
        coins,
        hideTotal: visual.hideTotal ?? true,
      };
    }

    case 'clock-face': {
      const rawHour = Number.isFinite(visual.hour) ? Math.round(visual.hour) : 12;
      const hour = ((((rawHour - 1) % 12) + 12) % 12) + 1;
      const minute = Math.round(clampBound(visual.minute, 0, 59));
      return {
        kind: 'clock-face',
        hour,
        minute,
        ...(visual.precision !== undefined ? { precision: visual.precision } : {}),
        hideDigital: visual.hideDigital ?? true,
      };
    }

    case 'ruler-measure': {
      const maxUnits = Math.round(clampBound(visual.maxUnits, 1, 30));
      const maxStart = Math.min(29, Math.max(0, maxUnits - 1));
      return {
        kind: 'ruler-measure',
        unit: visual.unit,
        maxUnits,
        ...(visual.startUnit !== undefined
          ? { startUnit: Math.round(clampBound(visual.startUnit, 0, maxStart)) }
          : {}),
        ...(visual.objectUnits !== undefined
          ? { objectUnits: Math.round(clampBound(visual.objectUnits, 0, maxUnits)) }
          : {}),
        ...(visual.objectLabel !== undefined
          ? { objectLabel: visual.objectLabel.slice(0, 32) }
          : {}),
        hideMeasurement: visual.hideMeasurement ?? true,
      };
    }

    case 'k2-compare': {
      if (visual.variant === 'place-value') {
        const valA = Math.max(0, Math.min(999, Math.round(visual.valueA ?? 0)));
        const valB = Math.max(0, Math.min(999, Math.round(visual.valueB ?? 0)));
        const cols = translatePlaceColumns(
          valA >= 100 || valB >= 100 ? ['H', 'T', 'O'] : ['T', 'O'],
          opts?.language
        );
        return {
          kind: 'place-value-table',
          columns: cols,
          seedRows: [
            mapWholeToCols(String(valA), cols),
            mapWholeToCols(String(valB), cols),
          ],
        };
      }
      return {
        kind: 'k2-compare',
        variant: visual.variant,
        ...(visual.labelA !== undefined ? { labelA: visual.labelA.trim().slice(0, 32) } : {}),
        ...(visual.valueA !== undefined ? { valueA: clampBound(visual.valueA, 0, 1000) } : {}),
        ...(visual.labelB !== undefined ? { labelB: visual.labelB.trim().slice(0, 32) } : {}),
        ...(visual.valueB !== undefined ? { valueB: clampBound(visual.valueB, 0, 1000) } : {}),
        ...(visual.items !== undefined
          ? {
              items: visual.items.slice(0, 5).map((item) => ({
                label: item.label.trim().slice(0, 24) || 'Item',
                units: clampBound(item.units, 0, 100),
              })),
            }
          : {}),
        ...(visual.unitLabel !== undefined ? { unitLabel: visual.unitLabel.trim().slice(0, 24) } : {}),
        hideComparison: visual.hideComparison ?? true,
      };
    }

    case 'k2-shape-diagram': {
      return {
        kind: 'k2-shape-diagram',
        variant: visual.variant,
        ...(visual.shapeId !== undefined ? { shapeId: visual.shapeId } : {}),
        ...(visual.rotationDeg !== undefined
          ? { rotationDeg: Math.round(clampBound(visual.rotationDeg, 0, 360)) }
          : {}),
        ...(visual.shares !== undefined ? { shares: visual.shares } : {}),
        ...(visual.shareShape !== undefined ? { shareShape: visual.shareShape } : {}),
        ...(visual.subjectLabel !== undefined
          ? { subjectLabel: visual.subjectLabel.trim().slice(0, 32) }
          : {}),
        ...(visual.anchorLabel !== undefined
          ? { anchorLabel: visual.anchorLabel.trim().slice(0, 32) }
          : {}),
        ...(visual.targetName !== undefined
          ? { targetName: visual.targetName.trim().slice(0, 32) }
          : {}),
        ...(visual.pieceName !== undefined
          ? { pieceName: visual.pieceName.trim().slice(0, 32) }
          : {}),
      };
    }

    default:
      return undefined;
  }
}
