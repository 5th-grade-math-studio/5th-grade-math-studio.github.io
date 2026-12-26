import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import { solveSinglePrism } from '../volume.ts';
import {
  SUPERSCRIPT_EXPONENTS,
  applyRemixedLabelsToVisual,
  decomposeExpanded,
  mapDecimalToCols,
  parseDimLabel,
  parseWhole,
  translatePlaceColumns,
  type DeriveVisualOptions,
  type SingleTopic,
} from './shared.ts';

function deriveUnit1(prompt: string): WorksheetVisual | undefined {
  const prismMatch = prompt.match(
    /(\d+) units long,\s*(\d+) units wide,\s*and (\d+) units tall/i
  );
  if (prismMatch) {
    const l = Math.max(1, Math.min(8, Number(prismMatch[1])));
    const w = Math.max(1, Math.min(8, Number(prismMatch[2])));
    const h = Math.max(1, Math.min(8, Number(prismMatch[3])));
    const sol = solveSinglePrism({ l, w, h });
    return {
      kind: 'volume',
      variant: 'prism',
      cubes: sol.cubes,
      dimLabel: `${l} × ${w} × ${h}`,
    };
  }
  return undefined;
}

function deriveUnit2(prompt: string): WorksheetVisual | undefined {
  const shareMatch = prompt.match(/(\d+)\s+sandwiches are shared equally among\s+(\d+)\s+friends/i);
  if (shareMatch) {
    return {
      kind: 'fractions-division',
      variant: 'fair-share',
      a: Number(shareMatch[1]),
      b: Number(shareMatch[2]),
    };
  }

  const wholeTimesMatch = prompt.match(/Multiply:\s*(\d+)\s*[×x]\s*(\d+)\/(\d+)/i);
  if (wholeTimesMatch) {
    return {
      kind: 'g4-fraction-operations',
      variant: 'whole-times',
      op: 'mul',
      w1: 0,
      n1: Number(wholeTimesMatch[2]),
      d1: Number(wholeTimesMatch[3]),
      w2: 0,
      n2: 0,
      d2: Number(wholeTimesMatch[3]),
      times: Number(wholeTimesMatch[1]),
    };
  }
  return undefined;
}

function deriveUnit3(prompt: string): WorksheetVisual | undefined {
  const areaMatch = prompt.match(/Find the product:\s*(\d+)\/(\d+)\s*[×x]\s*(\d+)\/(\d+)/i);
  if (areaMatch) {
    const numA = Number(areaMatch[1]);
    const denA = Number(areaMatch[2]);
    const numB = Number(areaMatch[3]);
    const denB = Number(areaMatch[4]);
    return {
      kind: 'fractions-ops',
      variant: 'area',
      numA,
      denA,
      numB,
      denB,
      label: `${numA}/${denA} × ${numB}/${denB}`,
    };
  }

  const scalingMatch = prompt.match(/Without calculating,\s*(\d+)\s*[×x]\s*(\d+)\/(\d+)\s+is\s+______/i);
  if (scalingMatch) {
    return {
      kind: 'fractions-ops',
      variant: 'scaling',
      numA: Number(scalingMatch[2]),
      denA: Number(scalingMatch[3]),
      numB: 1,
      denB: 1,
      label: scalingMatch[1],
    };
  }

  const wholeDivMatch = prompt.match(/Divide:\s*(\d+)\s*÷\s*1\/(\d+)\s*=\s*\?/i);
  if (wholeDivMatch) {
    const w = Number(wholeDivMatch[1]);
    const d = Number(wholeDivMatch[2]);
    return {
      kind: 'fractions-ops',
      variant: 'unit-div',
      numA: w,
      denA: 1,
      numB: 1,
      denB: d,
      label: `${w} ÷ 1/${d}`,
    };
  }

  const unitDivMatch = prompt.match(/Divide:\s*1\/(\d+)\s*÷\s*(\d+)\s*=\s*\?/i);
  if (unitDivMatch) {
    const d = Number(unitDivMatch[1]);
    const w = Number(unitDivMatch[2]);
    return {
      kind: 'fractions-ops',
      variant: 'unit-div',
      numA: 1,
      denA: d,
      numB: w,
      denB: 1,
      label: `1/${d} ÷ ${w}`,
    };
  }
  return undefined;
}

function deriveUnit4(prompt: string): WorksheetVisual | undefined {
  const mulMatch = prompt.match(/Multiply:\s*([\d,]+)\s*[×x]\s*([\d,]+)\s*=\s*\?/i);
  if (mulMatch) {
    const a = parseWhole(mulMatch[1]);
    const b = parseWhole(mulMatch[2]);
    return {
      kind: 'whole-multiply',
      a,
      b,
      colLabels: decomposeExpanded(a),
      rowLabels: decomposeExpanded(b),
    };
  }

  const divMatch = prompt.match(/Divide:\s*([\d,]+)\s*÷\s*(\d+)\s*=\s*\?/i);
  if (divMatch) {
    const dividend = parseWhole(divMatch[1]);
    const divisor = Number(divMatch[2]);
    const digitParts = String(dividend)
      .split('')
      .map((d) => Number(d) || 0);
    return {
      kind: 'box-division',
      dividend,
      divisor,
      digits: digitParts.length === 4 ? 4 : 3,
      digitParts,
    };
  }
  return undefined;
}

function deriveUnit5(prompt: string): WorksheetVisual | undefined {
  const cmpMatch = prompt.match(/Compare:\s*([\d.]+)\s*___\s*([\d.]+)/i);
  if (cmpMatch) {
    return {
      kind: 'decimals-place-value',
      variant: 'compare',
      a: cmpMatch[1],
      b: cmpMatch[2],
    };
  }

  const roundMatch = prompt.match(/Round ([\d.]+) to the nearest (tenth|hundredth|one)s?/i);
  if (roundMatch) {
    return {
      kind: 'decimals-place-value',
      variant: 'round',
      a: roundMatch[1],
      roundTarget: roundMatch[2],
    };
  }
  return undefined;
}

function deriveUnit6(prompt: string): WorksheetVisual | undefined {
  const unlikeMatch = prompt.match(/Solve:\s*(\d+)\/(\d+)\s*([+−-])\s*(\d+)\/(\d+)\s*=\s*\?/i);
  if (unlikeMatch) {
    return {
      kind: 'fractions-unlike',
      op: unlikeMatch[3] === '+' ? 'add' : 'sub',
      w1: 0,
      n1: Number(unlikeMatch[1]),
      d1: Number(unlikeMatch[2]),
      w2: 0,
      n2: Number(unlikeMatch[4]),
      d2: Number(unlikeMatch[5]),
    };
  }

  const p10Match = prompt.match(/Solve:\s*([\d.,]+)\s*([×÷])\s*10([⁰¹²³⁴⁵]|\^\d+)/i);
  if (p10Match) {
    const value = p10Match[1].replace(/,/g, '');
    const op = p10Match[2] === '×' ? 'mul' : 'div';
    const rawExp = p10Match[3];
    const exponent = rawExp.startsWith('^')
      ? Number(rawExp.slice(1))
      : (SUPERSCRIPT_EXPONENTS[rawExp] ?? 1);
    return {
      kind: 'powers-of-ten',
      value,
      op,
      exponent,
    };
  }

  const metricMatch = prompt.match(/Convert\s+([\d.,]+)\s+(km|m|cm|mm|kg|g|L|mL)\s+to\s+(km|m|cm|mm|kg|g|L|mL)\b/i);
  if (metricMatch) {
    const value = metricMatch[1].replace(/,/g, '');
    const fromU = metricMatch[2];
    const toU = metricMatch[3];
    const scaleOrder: Record<string, number> = {
      km: 1000,
      m: 1,
      cm: 0.01,
      mm: 0.001,
      kg: 1000,
      g: 1,
      L: 1,
      mL: 0.001,
    };
    const ratio = (scaleOrder[fromU] ?? 1) / (scaleOrder[toU] ?? 1);
    const op: 'mul' | 'div' = ratio >= 1 ? 'mul' : 'div';
    const exponent = Math.max(1, Math.round(Math.abs(Math.log10(ratio))));
    return {
      kind: 'powers-of-ten',
      value,
      op,
      exponent,
      metricNote: `${fromU} → ${toU}`,
    };
  }
  return undefined;
}

export function parsePatternShownPoints(prompt: string): Array<{ x: number; y: number }> | null {
  if (!/next ordered pair in the pattern/i.test(prompt)) return null;
  const colonIdx = prompt.indexOf(':');
  const tail = colonIdx >= 0 ? prompt.slice(colonIdx + 1) : prompt;
  const pairs: Array<{ x: number; y: number }> = [];
  for (const m of tail.matchAll(/\((\d+)\s*,\s*(\d+)\)/g)) {
    pairs.push({ x: Number(m[1]), y: Number(m[2]) });
  }
  return pairs.length > 0 ? pairs : null;
}

function deriveUnit7(prompt: string): WorksheetVisual | undefined {
  // 5.G.A.2 missing corner of a shape: plot ONLY the 3 given corners
  if (/missing corner/i.test(prompt)) {
    const points: Array<{ x: number; y: number; label?: string }> = [];
    for (const m of prompt.matchAll(/\b([A-Z])\((\d+)\s*,\s*(\d+)\)/g)) {
      points.push({ x: Number(m[2]), y: Number(m[3]), label: m[1] });
    }
    if (points.length >= 2) {
      return {
        kind: 'coordinate-plane',
        variant: 'missing-vertex',
        points,
        connectPolygon: true,
      };
    }
  }

  // 5.OA.B.3 number pattern: plot only shown points if all <= 10; if any > 10, emit unlabeled 0-10 grid
  const patternPoints = parsePatternShownPoints(prompt);
  if (patternPoints) {
    const maxCoord = Math.max(...patternPoints.flatMap((p) => [p.x, p.y]));
    if (maxCoord > 10) {
      return {
        kind: 'coordinate-plane',
        variant: 'plot',
        points: [],
      };
    }
    return {
      kind: 'coordinate-plane',
      variant: 'read',
      points: patternPoints,
    };
  }

  // 5.G.A.1 navigation: plot ONLY starting coordinate (never target)
  const startAtMatch = prompt.match(/Start at \((\d+)\s*,\s*(\d+)\) on a coordinate grid/i);
  if (startAtMatch) {
    return {
      kind: 'coordinate-plane',
      variant: 'read',
      points: [{ x: Number(startAtMatch[1]), y: Number(startAtMatch[2]), label: 'Start' }],
    };
  }

  if (/Starting from the origin \(0,\s*0\)/i.test(prompt)) {
    return {
      kind: 'coordinate-plane',
      variant: 'read',
      points: [{ x: 0, y: 0, label: 'Start' }],
    };
  }
  return undefined;
}

const G5_VISUAL_DERIVERS: Partial<Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined>> = {
  'unit-1': deriveUnit1,
  'unit-2': deriveUnit2,
  'unit-3': deriveUnit3,
  'unit-4': deriveUnit4,
  'unit-5': deriveUnit5,
  'unit-6': deriveUnit6,
  'unit-7': deriveUnit7,
};

export function deriveG5TopicPrintVisual(
  topic: SingleTopic,
  prompt: string,
  opts?: DeriveVisualOptions
): WorksheetVisual | undefined {
  const visual = G5_VISUAL_DERIVERS[topic]?.(prompt);
  return visual ? applyRemixedLabelsToVisual(visual, prompt, opts) : undefined;
}

export function g5WorksheetVisualToPdfWorkspace(
  visual: WorksheetVisual,
  opts?: DeriveVisualOptions
): PdfWorkspaceSpec | undefined {
  switch (visual.kind) {
    case 'box-division':
      return {
        kind: 'box-division',
        dividend: Math.max(0, Math.min(9999999, visual.dividend)),
        divisor: Math.max(1, Math.min(99999, visual.divisor)),
        digits: Math.max(1, Math.min(8, visual.digitParts.length)),
      };

    case 'whole-multiply':
      return {
        kind: 'area-model',
        factorA: Math.max(1, Math.min(100000, visual.a)),
        factorB: Math.max(1, Math.min(100000, visual.b)),
      };

    case 'powers-of-ten': {
      const cols = translatePlaceColumns(
        ['TTh', 'Th', 'H', 'T', 'O', '.', 't', 'h', 'th'],
        opts?.language
      );
      return {
        kind: 'place-value-table',
        columns: cols,
        seedRows: [mapDecimalToCols(visual.value, cols)],
      };
    }

    case 'decimals-place-value': {
      if (visual.variant === 'round') {
        if (
          visual.lower === undefined &&
          visual.mid === undefined &&
          visual.upper === undefined
        ) {
          const [intPart = ''] = visual.a.trim().replace(/,/g, '').split('.');
          const cols = translatePlaceColumns(
            intPart.replace(/[^0-9]/g, '').length >= 3
              ? ['H', 'T', 'O', '.', 't', 'h', 'th']
              : ['T', 'O', '.', 't', 'h', 'th'],
            opts?.language
          );
          return {
            kind: 'place-value-table',
            columns: cols,
            seedRows: [mapDecimalToCols(visual.a, cols)],
          };
        }
        return {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepDenom: 1,
          tickLabels: [
            visual.lower ?? '',
            '',
            '',
            '',
            '',
            visual.mid ?? '',
            '',
            '',
            '',
            '',
            visual.upper ?? '',
          ],
        };
      }
      if (visual.variant === 'compare') {
        const cols = translatePlaceColumns(['O', '.', 't', 'h', 'th'], opts?.language);
        return {
          kind: 'place-value-table',
          columns: cols,
          seedRows: [
            mapDecimalToCols(visual.a, cols),
            mapDecimalToCols(visual.b ?? '', cols),
          ],
        };
      }
      const cols = translatePlaceColumns(['H', 'T', 'O', '.', 't', 'h', 'th'], opts?.language);
      return {
        kind: 'place-value-table',
        columns: cols,
        seedRows: [mapDecimalToCols(visual.a, cols)],
      };
    }

    case 'decimals-add-sub': {
      const cols = Array.from({ length: Math.max(1, Math.min(12, visual.cols)) }, (_, idx) => {
        const sampleChar = visual.aAligned.padStart(visual.cols, ' ')[idx];
        return sampleChar === '.' ? '.' : '#';
      });
      // Replace '#' with standard place labels aligned around decimal point
      const dotIdx = cols.indexOf('.');
      const namedCols = translatePlaceColumns(
        cols.map((c, idx) => {
          if (c === '.') return '.';
          if (dotIdx === -1) return ['TTh', 'Th', 'H', 'T', 'O'][5 - cols.length + idx] ?? 'D';
          if (idx < dotIdx) {
            const dist = dotIdx - 1 - idx;
            return ['O', 'T', 'H', 'Th', 'TTh'][dist] ?? 'W';
          }
          const fracDist = idx - dotIdx - 1;
          return ['t', 'h', 'th'][fracDist] ?? 'd';
        }),
        opts?.language
      );
      return {
        kind: 'decimals-add-sub',
        op: visual.op,
        aStr: visual.aAligned.trim(),
        bStr: visual.bAligned.trim(),
        columns: namedCols,
      };
    }

    case 'decimals-multiply': {
      if (visual.variant === 'area') {
        const fa = Number(visual.a);
        const fb = Number(visual.b);
        return {
          kind: 'area-model',
          factorA: Number.isFinite(fa) && fa > 0 ? Math.min(100000, fa) : 1,
          factorB: Number.isFinite(fb) && fb > 0 ? Math.min(100000, fb) : 1,
        };
      }
      return { kind: 'hundredths-grid' };
    }

    case 'decimals-divide': {
      const divisorNum = Number(visual.divisor.replace(/,/g, ''));
      const decIdx = visual.boxes.findIndex((b) => b.decimalAfter);
      const boxDigits = visual.boxes.map((b) => b.digit.replace(/[^0-9]/g, '')).join('');
      const dividendStr =
        boxDigits.length > 0
          ? (
              decIdx >= 0 && decIdx < visual.boxes.length - 1
                ? visual.boxes
                    .map((b, idx) => {
                      const d = b.digit.replace(/[^0-9]/g, '');
                      return idx === decIdx ? `${d}.` : d;
                    })
                    .join('')
                : boxDigits
            ).slice(0, 24)
          : visual.dividend.slice(0, 24);
      return {
        kind: 'decimals-divide',
        dividendStr,
        divisor: Number.isFinite(divisorNum) && divisorNum > 0 ? Math.min(99999, divisorNum) : 1,
        digits: Math.max(1, Math.min(8, visual.boxes.length)),
        ...(decIdx >= 0 && decIdx < 7 ? { decimalAfterBoxIndex: decIdx } : {}),
        ...(visual.shiftHint ? { shiftHint: visual.shiftHint.slice(0, 120) } : {}),
      };
    }

    case 'fractions-division': {
      const barCount = Math.max(1, Math.min(5, visual.a));
      const parts = Math.max(
        2,
        Math.min(24, visual.variant === 'fair-share' ? visual.b : (visual.c ?? visual.b))
      );
      return {
        kind: 'fraction-bars',
        bars: Array.from({ length: barCount }, () => ({ total: parts, shaded: 0 })),
      };
    }

    case 'fractions-ops': {
      if (visual.variant === 'area') {
        return {
          kind: 'unit-grid',
          cols: Math.max(2, Math.min(20, visual.denA)),
          rows: Math.max(2, Math.min(20, visual.denB)),
        };
      }
      if (visual.variant === 'scaling') {
        return {
          kind: 'number-line',
          min: 0,
          max: 2,
          stepDenom: 1,
          tickLabels: ['0', visual.label.slice(0, 16), ''],
        };
      }
      const wholeCount = visual.denA === 1 ? Math.max(1, Math.min(5, visual.numA)) : 1;
      const partsPerBar =
        visual.denA === 1
          ? Math.max(2, Math.min(24, visual.denB))
          : Math.max(2, Math.min(24, visual.denA));
      return {
        kind: 'fraction-bars',
        bars: Array.from({ length: wholeCount }, () => ({
          total: partsPerBar,
          shaded: visual.denA === 1 ? 0 : Math.min(partsPerBar, visual.numA),
        })),
      };
    }

    case 'fractions-unlike': {
      const d1 = Math.max(1, Math.min(24, visual.d1));
      const d2 = Math.max(1, Math.min(24, visual.d2));
      const labelA = visual.w1 > 0 ? `${visual.w1} ${visual.n1}/${d1}` : `${visual.n1}/${d1}`;
      const labelB = visual.w2 > 0 ? `${visual.w2} ${visual.n2}/${d2}` : `${visual.n2}/${d2}`;
      return {
        kind: 'fraction-bars',
        bars: [
          { total: d1, shaded: Math.min(d1, visual.n1), label: labelA.slice(0, 24) },
          { total: d2, shaded: Math.min(d2, visual.n2), label: labelB.slice(0, 24) },
        ],
        showBlankStrip: true,
      };
    }

    case 'volume': {
      const parsed = parseDimLabel(visual.dimLabel);
      if (parsed) {
        return {
          kind: 'volume-prism',
          ...parsed,
        };
      }
      const maxX = Math.max(1, ...visual.cubes.map((c) => c.x + 1));
      const maxY = Math.max(1, ...visual.cubes.map((c) => c.y + 1));
      const maxZ = Math.max(1, ...visual.cubes.map((c) => c.z + 1));
      return {
        kind: 'volume-prism',
        variant: visual.variant === 'composite' ? 'composite' : 'single',
        length: Math.min(100, maxX),
        width: Math.min(100, maxY),
        height: Math.min(100, maxZ),
      };
    }

    case 'coordinate-plane': {
      // §4.1 Anti-spoiler invariant: MUST strip points when variant === 'plot'
      if (visual.variant === 'plot') {
        return {
          kind: 'coordinate-plane',
          maxAxis: 10,
          connectPolygon: false,
          points: [],
        };
      }
      return {
        kind: 'coordinate-plane',
        maxAxis: 10,
        connectPolygon: visual.variant === 'missing-vertex' ? Boolean(visual.connectPolygon) : false,
        points: visual.points.slice(0, 16).map((pt) => ({
          x: Math.max(0, Math.min(20, pt.x)),
          y: Math.max(0, Math.min(20, pt.y)),
          ...(pt.label ? { label: pt.label.slice(0, 12) } : {}),
        })),
      };
    }

    default:
      return undefined;
  }
}
