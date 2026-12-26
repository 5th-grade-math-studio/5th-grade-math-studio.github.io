import type { SupportedLanguage } from '../../math/spanishRemixLabels.ts';

export interface UnitCubeCoord {
  x: number;
  y: number;
  z: number;
  group?: 'A' | 'B';
}

export type K2WorksheetVisual =
  | {
      kind: 'ten-frame';
      frameSize: 5 | 10 | 20;
      filledA: number;
      filledB?: number;
      hideCount?: boolean;
    }
  | {
      kind: 'number-bond';
      whole?: number | null;
      partA?: number | null;
      partB?: number | null;
      unknown?: 'whole' | 'partA' | 'partB';
    }
  | {
      kind: 'base-ten-chart';
      hundreds?: number;
      tens?: number;
      ones?: number;
      showValueBoxes?: boolean;
      hideTotal?: boolean;
    }
  | {
      kind: 'open-number-line';
      min: number;
      max: number;
      start?: number;
      jumps?: number[];
      hideEnd?: boolean;
    }
  | {
      kind: 'coin-tray';
      coins: Array<'penny' | 'nickel' | 'dime' | 'quarter'>;
      hideTotal?: boolean;
    }
  | {
      kind: 'clock-face';
      hour: number;
      minute: number;
      precision?: 'hour' | 'half-hour' | '5-min';
      hideDigital?: boolean;
    }
  | {
      kind: 'ruler-measure';
      unit: 'cm' | 'in';
      maxUnits: number;
      startUnit?: number;
      objectUnits?: number;
      objectLabel?: string;
      hideMeasurement?: boolean;
    }
  | {
      kind: 'k2-compare';
      variant:
        | 'ten-frames'
        | 'number-line'
        | 'balance-eq'
        | 'length-order'
        | 'weight-capacity'
        | 'place-value';
      labelA?: string;
      valueA?: number;
      labelB?: string;
      valueB?: number;
      items?: Array<{ label: string; units: number }>;
      unitLabel?: string;
      hideComparison?: boolean;
    }
  | {
      kind: 'k2-shape-diagram';
      variant: 'flat-shape' | 'solid-shape' | 'position' | 'shape-puzzle' | 'equal-shares';
      shapeId?:
        | 'circle'
        | 'triangle'
        | 'square'
        | 'rectangle'
        | 'hexagon'
        | 'cube'
        | 'sphere'
        | 'cone'
        | 'cylinder';
      rotationDeg?: 0 | 45 | 180;
      shares?: 2 | 3 | 4;
      shareShape?: 'circle' | 'rectangle' | 'square';
      subjectLabel?: string;
      anchorLabel?: string;
      targetName?: string;
      pieceName?: string;
    };

export type G5WorksheetVisual =
  | {
      kind: 'box-division';
      dividend: number;
      divisor: number;
      digits: 3 | 4;
      digitParts: number[];
    }
  | {
      kind: 'whole-multiply';
      a: number;
      b: number;
      colLabels: string[];
      rowLabels: string[];
    }
  | {
      kind: 'powers-of-ten';
      value: string;
      op: 'mul' | 'div';
      exponent: number;
      metricNote?: string;
    }
  | {
      kind: 'decimals-place-value';
      variant: 'shift' | 'compare' | 'round';
      a: string;
      b?: string;
      shiftLabel?: string;
      roundTarget?: string;
      lower?: string;
      mid?: string;
      upper?: string;
    }
  | {
      kind: 'decimals-add-sub';
      aAligned: string;
      bAligned: string;
      op: 'add' | 'sub';
      cols: number;
    }
  | {
      kind: 'decimals-multiply';
      variant: 'overlap' | 'area';
      a: string;
      b: string;
      rowLabels?: string[];
      colLabels?: string[];
    }
  | {
      kind: 'decimals-divide';
      dividend: string;
      divisor: string;
      boxes: Array<{ label: string; digit: string; decimalAfter?: boolean }>;
      shiftHint?: string;
    }
  | {
      kind: 'fractions-division';
      variant: 'fair-share' | 'whole-frac';
      a: number;
      b: number;
      c?: number;
    }
  | {
      kind: 'fractions-ops';
      variant: 'area' | 'unit-div' | 'scaling';
      numA: number;
      denA: number;
      numB: number;
      denB: number;
      label: string;
    }
  | {
      kind: 'fractions-unlike';
      op: 'add' | 'sub';
      w1: number;
      n1: number;
      d1: number;
      w2: number;
      n2: number;
      d2: number;
    }
  | {
      kind: 'volume';
      variant: 'prism' | 'composite';
      cubes: UnitCubeCoord[];
      dimLabel: string;
    }
  | {
      kind: 'coordinate-plane';
      variant: 'read' | 'plot' | 'missing-vertex';
      points: Array<{ x: number; y: number; label?: string }>;
      connectPolygon?: boolean;
    };

export type G3WorksheetVisual =
  | {
      kind: 'g3-equal-groups';
      variant: 'groups' | 'array';
      groups: number;
      size: number;
      itemLabel: string;
    }
  | {
      kind: 'g3-scaled-graphs';
      graphType: 'picture' | 'bar';
      scale: 2 | 5 | 10;
      title: string;
      symbolLabel: string;
      categories: Array<{ label: string; iconCount: number }>;
    }
  | {
      kind: 'g3-area-multiplication';
      variant: 'tile-count' | 'distributive-split' | 'l-shape';
      rows: number;
      cols: number;
      splitLeftCols?: number;
      cutRows?: number;
      cutCols?: number;
    }
  | {
      kind: 'g3-add-sub-1000';
      variant: 'round-10' | 'round-100' | 'add' | 'sub';
      a: number;
      b?: number;
      lower?: string;
      mid?: string;
      upper?: string;
    }
  | {
      kind: 'g3-multiplication-division';
      variant: 'fact-triangle' | 'equal-share' | 'equal-group' | 'unknown-factor';
      factorA: number;
      factorB: number;
      product: number;
      unknown: 'product' | 'factorA' | 'factorB';
      itemLabel?: string;
    }
  | {
      kind: 'g3-fractions-number-line';
      variant: 'number-line' | 'equiv-strips' | 'compare';
      numA: number;
      denA: number;
      numB?: number;
      denB?: number;
      maxWhole?: 1 | 2 | 3;
      hidePointLabel?: boolean;
    }
  | {
      kind: 'g3-measurement-time';
      variant: 'clock' | 'elapsed-line' | 'ruler' | 'line-plot' | 'beaker' | 'scale';
      hour?: number;
      minute?: number;
      endHour?: number;
      endMinute?: number;
      elapsedMinutes?: number;
      quarterInches?: number;
      linePlotQuarters?: number[];
      linePlotWholeValues?: number[];
      linePlotUnit?: 'in' | 'cm';
      linePlotLabel?: string;
      measureValue?: number;
      measureMax?: number;
      unit?: 'mL' | 'L' | 'g' | 'kg';
      secondValue?: number;
    }
  | {
      kind: 'g3-shapes-perimeter';
      variant: 'quad-classify' | 'perimeter' | 'missing-side' | 'same-area-perim';
      shapeId?:
        | 'square'
        | 'rectangle'
        | 'rhombus'
        | 'parallelogram'
        | 'trapezoid'
        | 'general-quad'
        | 'triangle'
        | 'pentagon'
        | 'hexagon';
      sides?: number[];
      missingIndex?: number;
      knownPerimeter?: number;
      rows?: number;
      cols?: number;
      rowsB?: number;
      colsB?: number;
    };

export type G4WorksheetVisual =
  | {
      kind: 'g4-factors-multiples';
      variant: 'factors' | 'prime' | 'multiples';
      number: number;
      secondNumber?: number;
    }
  | {
      kind: 'g4-fraction-equivalence';
      variant: 'equivalent' | 'compare' | 'benchmark';
      aNum: number;
      aDen: number;
      bNum?: number;
      bDen?: number;
      multiplier?: number;
    }
  | {
      kind: 'g4-fraction-operations';
      variant: 'add-sub' | 'mixed' | 'whole-times';
      op: 'add' | 'sub' | 'mul';
      w1: number;
      n1: number;
      d1: number;
      w2: number;
      n2: number;
      d2: number;
      times?: number;
    }
  | {
      kind: 'g4-place-value-decimals';
      variant: 'place-value' | 'round-whole' | 'hundredths-grid';
      value: string;
      secondValue?: string;
      roundTo?: number;
      lower?: string;
      mid?: string;
      upper?: string;
    }
  | {
      kind: 'g4-comparison-measurement';
      variant: 'tape-diagram' | 'conversion-table';
      baseVal?: number;
      times?: number;
      totalVal?: number;
      unknownTimes?: boolean;
      unitFrom?: string;
      unitTo?: string;
      conversionFactor?: number;
      inputAmount?: number;
    }
  | {
      kind: 'g4-multi-digit-ops';
      variant: 'area-1d' | 'area-2d' | 'box-div-1d';
      a: number;
      b: number;
      colLabels?: string[];
      rowLabels?: string[];
      digitParts?: number[];
    }
  | {
      kind: 'g4-angles-shapes';
      variant: 'protractor' | 'angle-sum' | 'shape-symmetry' | 'circle-turn';
      angleA: number;
      angleB?: number;
      totalAngle?: number;
      shapeId?: string;
      shapeLabel?: string;
      turnNum?: number;
      turnDen?: number;
    };

export type WorksheetVisual =
  | K2WorksheetVisual
  | G3WorksheetVisual
  | G4WorksheetVisual
  | G5WorksheetVisual;

export interface WorksheetProblem {
  id: number;
  prompt: string;
  answer: string;
  stepsSummary: string;
  visual: WorksheetVisual;
}

export interface WorksheetSpec {
  title: string;
  subtitle: string;
  directions: string;
  columns?: 2;
  language?: SupportedLanguage;
  problems: WorksheetProblem[];
}
