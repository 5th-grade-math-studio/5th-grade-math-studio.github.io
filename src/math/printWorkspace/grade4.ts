import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import { G4_SHAPES } from '../g4AnglesShapes.ts';
import { UNIT_CONVERSIONS } from '../g4ComparisonMeasurement.ts';
import { translateChoiceLabel } from '../spanishRemixLabels.ts';
import {
  applyRemixedLabelsToVisual,
  decomposeExpanded,
  mapWholeToCols,
  parseWhole,
  translatePlaceColumns,
  type DeriveVisualOptions,
  type SingleTopic,
} from './shared.ts';

function deriveG4Unit1(prompt: string): WorksheetVisual | undefined {
  const factorMatch = prompt.match(/factor pairs.*?area of (\d+)/i);
  if (factorMatch) {
    return {
      kind: 'g4-factors-multiples',
      variant: 'factors',
      number: Number(factorMatch[1]),
    };
  }

  const primeMatch = prompt.match(/Is the number (\d+) prime or composite/i);
  if (primeMatch) {
    return {
      kind: 'g4-factors-multiples',
      variant: 'prime',
      number: Number(primeMatch[1]),
    };
  }

  const lcmMatch = prompt.match(/common multiple \(LCM\) of (\d+) and (\d+)/i);
  if (lcmMatch) {
    return {
      kind: 'g4-factors-multiples',
      variant: 'multiples',
      number: Number(lcmMatch[1]),
      secondNumber: Number(lcmMatch[2]),
    };
  }
  return undefined;
}

function deriveG4Unit2(prompt: string): WorksheetVisual | undefined {
  const equivMatch = prompt.match(/missing numerator:\s*(\d+)\/(\d+)\s*=\s*\?\/(\d+)/i);
  if (equivMatch) {
    return {
      kind: 'g4-fraction-equivalence',
      variant: 'equivalent',
      aNum: Number(equivMatch[1]),
      aDen: Number(equivMatch[2]),
      bDen: Number(equivMatch[3]),
    };
  }

  const benchMatch = prompt.match(/Compare\s+(\d+)\/(\d+)\s*___\s*1\/2/i);
  if (benchMatch) {
    return {
      kind: 'g4-fraction-equivalence',
      variant: 'benchmark',
      aNum: Number(benchMatch[1]),
      aDen: Number(benchMatch[2]),
      bNum: 1,
      bDen: 2,
    };
  }

  const cmpMatch = prompt.match(/Compare:\s*(\d+)\/(\d+)\s*___\s*(\d+)\/(\d+)/i);
  if (cmpMatch) {
    return {
      kind: 'g4-fraction-equivalence',
      variant: 'compare',
      aNum: Number(cmpMatch[1]),
      aDen: Number(cmpMatch[2]),
      bNum: Number(cmpMatch[3]),
      bDen: Number(cmpMatch[4]),
    };
  }
  return undefined;
}

function deriveG4Unit3(prompt: string): WorksheetVisual | undefined {
  const wholeTimesMatch = prompt.match(/Multiply:\s*(\d+)\s*[×x]\s*(\d+)\/(\d+)\s*=\s*\?/i);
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

  const mixedMatch = prompt.match(
    /Solve:\s*(?:(\d+)\s+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+))\s*([+−-])\s*(?:(\d+)\s+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+))\s*=\s*\?/i
  );
  if (mixedMatch) {
    const w1 = mixedMatch[1] ? Number(mixedMatch[1]) : mixedMatch[6] ? Number(mixedMatch[6]) : 0;
    const n1 = mixedMatch[2] ? Number(mixedMatch[2]) : mixedMatch[4] ? Number(mixedMatch[4]) : 0;
    const rawD1 = mixedMatch[3] ? Number(mixedMatch[3]) : mixedMatch[5] ? Number(mixedMatch[5]) : 0;
    const op = mixedMatch[7] === '+' ? 'add' : 'sub';
    const w2 = mixedMatch[8] ? Number(mixedMatch[8]) : mixedMatch[13] ? Number(mixedMatch[13]) : 0;
    const n2 = mixedMatch[9] ? Number(mixedMatch[9]) : mixedMatch[11] ? Number(mixedMatch[11]) : 0;
    const rawD2 = mixedMatch[10] ? Number(mixedMatch[10]) : mixedMatch[12] ? Number(mixedMatch[12]) : 0;
    const d1 = rawD1 || rawD2 || 4;
    const d2 = rawD2 || rawD1 || 4;
    const isMixed = w1 > 0 || w2 > 0;
    return {
      kind: 'g4-fraction-operations',
      variant: isMixed ? 'mixed' : 'add-sub',
      op,
      w1,
      n1,
      d1,
      w2,
      n2,
      d2,
    };
  }
  return undefined;
}

function deriveG4Unit4(prompt: string): WorksheetVisual | undefined {
  const mul10Match = prompt.match(/10 times as much as ([\d,]+)/i);
  if (mul10Match) {
    return {
      kind: 'g4-place-value-decimals',
      variant: 'place-value',
      value: mul10Match[1],
    };
  }

  const div10Match = prompt.match(/Divide:\s*([\d,]+)\s*÷\s*10\s*=\s*\?/i);
  if (div10Match) {
    return {
      kind: 'g4-place-value-decimals',
      variant: 'place-value',
      value: div10Match[1],
    };
  }

  const roundMatch = prompt.match(/Round ([\d,]+) to the nearest ([\d,]+)/i);
  if (roundMatch) {
    return {
      kind: 'g4-place-value-decimals',
      variant: 'round-whole',
      value: roundMatch[1],
      roundTo: parseWhole(roundMatch[2]),
    };
  }

  const addTenthsMatch = prompt.match(/Add:\s*(\d+)\/10\s*\+\s*(\d+)\/100/i);
  if (addTenthsMatch) {
    return {
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: '0',
    };
  }

  const cmpDecMatch = prompt.match(/Compare:\s*(\d+\.\d+)\s*___\s*(\d+\.\d+)/i);
  if (cmpDecMatch) {
    return {
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: cmpDecMatch[1],
      secondValue: cmpDecMatch[2],
    };
  }

  const cmpWholeMatch = prompt.match(/Compare:\s*([\d,]+)\s*___\s*([\d,]+)/i);
  if (cmpWholeMatch) {
    return {
      kind: 'g4-place-value-decimals',
      variant: 'place-value',
      value: cmpWholeMatch[1],
      secondValue: cmpWholeMatch[2],
    };
  }
  return undefined;
}

function deriveG4Unit5(prompt: string): WorksheetVisual | undefined {
  // Conversion stories
  const convMatch = prompt.match(
    /^Convert (\d+)\s+([A-Za-z]+)(?:\s+(\d+)\s+([A-Za-z]+))?\s+to\s+[a-z]+\s+\(([A-Za-z]+)\)/i
  );
  if (convMatch) {
    const major = Number(convMatch[1]);
    const fromUnit = convMatch[2];
    const toUnit = convMatch[5];
    const spec = UNIT_CONVERSIONS.find(
      (c) => c.fromUnit.toLowerCase() === fromUnit.toLowerCase() && c.toUnit.toLowerCase() === toUnit.toLowerCase()
    );
    if (spec) {
      return {
        kind: 'g4-comparison-measurement',
        variant: 'conversion-table',
        unitFrom: spec.fromUnit,
        unitTo: spec.toUnit,
        conversionFactor: spec.factor,
        inputAmount: major,
      };
    }
  }

  // Unknown times ("... base ... total ... How many times ...")
  if (/How many times/i.test(prompt) || /how many times/i.test(prompt)) {
    const nums = prompt.match(/\d+/g);
    if (nums && nums.length >= 2) {
      const base = Number(nums[0]);
      const total = Number(nums[1]);
      return {
        kind: 'g4-comparison-measurement',
        variant: 'tape-diagram',
        baseVal: base,
        totalVal: total,
        unknownTimes: true,
      };
    }
  }

  // Unknown base ("total ... which is times times as many ...")
  const baseMatch = prompt.match(/(\d+)\s+[^,]+,\s*which is\s+(\d+)\s+times as/i);
  if (baseMatch) {
    return {
      kind: 'g4-comparison-measurement',
      variant: 'tape-diagram',
      times: Number(baseMatch[2]),
      totalVal: Number(baseMatch[1]),
    };
  }

  // Unknown total ("... base ... times times as many ...")
  const totalMatch = prompt.match(/(\d+)\s+[^.]+\.\s*[^.]+?\b(\d+)\s+times as/i);
  if (totalMatch) {
    return {
      kind: 'g4-comparison-measurement',
      variant: 'tape-diagram',
      baseVal: Number(totalMatch[1]),
      times: Number(totalMatch[2]),
    };
  }
  return undefined;
}

function deriveG4Unit6(prompt: string): WorksheetVisual | undefined {
  const mulMatch = prompt.match(/Multiply:\s*([\d,]+)\s*[×x]\s*([\d,]+)\s*=\s*\?/i);
  if (mulMatch) {
    const a = parseWhole(mulMatch[1]);
    const b = parseWhole(mulMatch[2]);
    return {
      kind: 'g4-multi-digit-ops',
      variant: b < 10 ? 'area-1d' : 'area-2d',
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
    return {
      kind: 'g4-multi-digit-ops',
      variant: 'box-div-1d',
      a: dividend,
      b: divisor,
      digitParts: String(dividend)
        .split('')
        .map((d) => Number(d) || 0),
    };
  }
  return undefined;
}

function deriveG4Unit7(prompt: string): WorksheetVisual | undefined {
  const turnMatch = prompt.match(/turns through (\d+)\/(\d+) of a full circle \(360°\)/i);
  if (turnMatch) {
    return {
      kind: 'g4-angles-shapes',
      variant: 'circle-turn',
      angleA: 360,
      turnNum: Number(turnMatch[1]),
      turnDen: Number(turnMatch[2]),
    };
  }

  const classifyMatch = prompt.match(/(?:An|One|This) angle measures (\d+)°\.\s*Classify it/i);
  if (classifyMatch) {
    return {
      kind: 'g4-angles-shapes',
      variant: 'protractor',
      angleA: Number(classifyMatch[1]),
    };
  }

  const rightAngleSum = prompt.match(/form a 90° right angle\.\s*One angle measures (\d+)°/i);
  if (rightAngleSum) {
    return {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: Number(rightAngleSum[1]),
      totalAngle: 90,
    };
  }

  const straightAngleSum = prompt.match(/form a 180° straight line\.\s*One angle measures (\d+)°/i);
  if (straightAngleSum) {
    return {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: Number(straightAngleSum[1]),
      totalAngle: 180,
    };
  }

  const customAngleSum = prompt.match(/combine to (\d+)°\.\s*One angle measures (\d+)°/i);
  if (customAngleSum) {
    return {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: Number(customAngleSum[2]),
      totalAngle: Number(customAngleSum[1]),
    };
  }

  const missingTotalAngleSum = prompt.match(
    /adjacent angles measure (\d+)° and (\d+)°/i
  );
  if (missingTotalAngleSum) {
    return {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: Number(missingTotalAngleSum[1]),
      angleB: Number(missingTotalAngleSum[2]),
    };
  }

  const symMatch = prompt.match(/How many lines of symmetry does an? (.+?) have\?/i);
  if (symMatch) {
    const rawName = symMatch[1].trim().toLowerCase();
    const shape = G4_SHAPES.find((s) => s.name.toLowerCase() === rawName);
    if (shape) {
      return {
        kind: 'g4-angles-shapes',
        variant: 'shape-symmetry',
        angleA: 0,
        shapeId: shape.id,
        shapeLabel: shape.name,
      };
    }
  }
  return undefined;
}

const G4_VISUAL_DERIVERS: Partial<Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined>> = {
  'g4-unit-1': deriveG4Unit1,
  'g4-unit-2': deriveG4Unit2,
  'g4-unit-3': deriveG4Unit3,
  'g4-unit-4': deriveG4Unit4,
  'g4-unit-5': deriveG4Unit5,
  'g4-unit-6': deriveG4Unit6,
  'g4-unit-7': deriveG4Unit7,
};

export function deriveG4TopicPrintVisual(
  topic: SingleTopic,
  prompt: string,
  opts?: DeriveVisualOptions
): WorksheetVisual | undefined {
  const visual = G4_VISUAL_DERIVERS[topic]?.(prompt);
  return visual ? applyRemixedLabelsToVisual(visual, prompt, opts) : undefined;
}

function parseHundredthsFractionCount(raw: string): number {
  const cleaned = raw.trim().replace(/,/g, '');
  const [, frac = ''] = cleaned.split('.');
  const digits = frac.replace(/[^0-9]/g, '');
  if (digits.length === 0) return 0;
  if (digits.length === 1) return Math.min(100, Number.parseInt(digits, 10) * 10);
  return Math.min(100, Number.parseInt(digits.slice(0, 2), 10));
}

export function g4WorksheetVisualToPdfWorkspace(
  visual: WorksheetVisual,
  opts?: DeriveVisualOptions
): PdfWorkspaceSpec | undefined {
  switch (visual.kind) {
    case 'g4-factors-multiples': {
      if (visual.variant === 'multiples') {
        const nums = visual.secondNumber ? [visual.number, visual.secondNumber] : [visual.number];
        return {
          kind: 'multiples-strip',
          numbers: nums.map((n) => Math.max(1, Math.min(1000, n))),
          length: 6,
        };
      }
      return {
        kind: 'shape-diagram',
        shapeType: 'polygon',
        gridCols: 12,
        gridRows: 6,
        shapeLabel: `${opts?.language === 'es' ? 'Área' : 'Area'} = ${visual.number}`,
      };
    }

    case 'g4-fraction-equivalence': {
      const aDen = Math.max(1, Math.min(24, visual.aDen));
      if (visual.variant === 'benchmark') {
        return {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepDenom: Math.min(24, Math.max(2, aDen)),
        };
      }
      const targetDen = Math.max(
        1,
        Math.min(24, visual.bDen ?? aDen * Math.max(1, visual.multiplier ?? 2))
      );
      if (visual.variant === 'equivalent') {
        return {
          kind: 'fraction-bars',
          bars: [
            { total: aDen, shaded: Math.min(aDen, visual.aNum), label: `${visual.aNum}/${aDen}` },
            {
              total: targetDen,
              shaded: visual.bNum !== undefined ? Math.min(targetDen, visual.bNum) : 0,
              label: visual.bNum !== undefined ? `${visual.bNum}/${targetDen}` : `?/${targetDen}`,
            },
          ],
        };
      }
      return {
        kind: 'fraction-bars',
        bars: [
          { total: aDen, shaded: Math.min(aDen, visual.aNum), label: `${visual.aNum}/${aDen}` },
          { total: targetDen, shaded: Math.min(targetDen, visual.bNum ?? 0), label: `${visual.bNum ?? 0}/${targetDen}` },
        ],
      };
    }

    case 'g4-fraction-operations': {
      const d1 = Math.max(1, Math.min(24, visual.d1));
      const d2 = Math.max(1, Math.min(24, visual.d2));
      if (visual.variant === 'whole-times') {
        const copies = Math.max(1, Math.min(6, visual.times ?? (visual.w1 > 0 ? visual.w1 : 2)));
        return {
          kind: 'fraction-bars',
          bars: Array.from({ length: copies }, () => ({
            total: d1,
            shaded: Math.min(d1, visual.n1),
            label: `${visual.n1}/${d1}`,
          })),
        };
      }
      const label1 = visual.w1 > 0 ? `${visual.w1} ${visual.n1}/${d1}` : `${visual.n1}/${d1}`;
      const label2 = visual.w2 > 0 ? `${visual.w2} ${visual.n2}/${d2}` : `${visual.n2}/${d2}`;
      return {
        kind: 'fraction-bars',
        bars: [
          { total: d1, shaded: Math.min(d1, visual.n1), label: label1.slice(0, 24) },
          { total: d2, shaded: Math.min(d2, visual.n2), label: label2.slice(0, 24) },
        ],
      };
    }

    case 'g4-place-value-decimals': {
      if (visual.variant === 'round-whole') {
        if (
          visual.lower === undefined &&
          visual.mid === undefined &&
          visual.upper === undefined
        ) {
          const cols = translatePlaceColumns(['HTh', 'TTh', 'Th', 'H', 'T', 'O'], opts?.language);
          return {
            kind: 'place-value-table',
            columns: cols,
            seedRows: [mapWholeToCols(visual.value, cols)],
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
      if (visual.variant === 'hundredths-grid') {
        if (visual.secondValue !== undefined) {
          return {
            kind: 'hundredths-grid',
            shadedA: parseHundredthsFractionCount(visual.value),
            shadedB: parseHundredthsFractionCount(visual.secondValue),
            labelA: visual.value.trim().slice(0, 24),
            labelB: visual.secondValue.trim().slice(0, 24),
          };
        }
        return { kind: 'hundredths-grid' };
      }
      const cols = translatePlaceColumns(['HTh', 'TTh', 'Th', 'H', 'T', 'O'], opts?.language);
      const seedRows = [mapWholeToCols(visual.value, cols)];
      if (visual.secondValue) {
        seedRows.push(mapWholeToCols(visual.secondValue, cols));
      }
      return {
        kind: 'place-value-table',
        columns: cols,
        seedRows,
      };
    }

    case 'g4-comparison-measurement': {
      if (visual.variant === 'conversion-table') {
        const factor = Math.max(1, Math.min(100000, visual.conversionFactor ?? 10));
        const baseRows = [1, 2, 3, 4];
        if (visual.inputAmount !== undefined && !baseRows.includes(visual.inputAmount)) {
          baseRows.push(visual.inputAmount);
        }
        return {
          kind: 'conversion-table',
          fromUnit: (visual.unitFrom ?? 'Unit A').slice(0, 24),
          toUnit: (visual.unitTo ?? 'Unit B').slice(0, 24),
          factor,
          rows: baseRows.slice(0, 8).map((amt) => ({
            from: String(amt),
            to: visual.inputAmount !== undefined && amt === visual.inputAmount ? '____' : (amt * factor).toLocaleString('en-US'),
          })),
        };
      }
      if (visual.unknownTimes && visual.totalVal !== undefined) {
        return {
          kind: 'tape-diagram',
          parts: 1,
          partLabel: visual.baseVal !== undefined ? String(visual.baseVal) : '?',
          totalLabel: String(visual.totalVal),
        };
      }
      const parts = Math.max(1, Math.min(16, visual.times ?? 3));
      return {
        kind: 'tape-diagram',
        parts,
        partLabel: visual.baseVal !== undefined ? String(visual.baseVal) : '?',
        ...(visual.baseVal === undefined && visual.totalVal !== undefined
          ? { totalLabel: String(visual.totalVal) }
          : {}),
        multiplier: parts,
      };
    }

    case 'g4-multi-digit-ops': {
      if (visual.variant === 'box-div-1d') {
        const partsCount =
          visual.digitParts && visual.digitParts.length > 0
            ? visual.digitParts.length
            : String(visual.a).length;
        return {
          kind: 'box-division',
          dividend: Math.max(0, Math.min(9999999, visual.a)),
          divisor: Math.max(1, Math.min(99999, visual.b)),
          digits: Math.max(1, Math.min(8, partsCount)),
        };
      }
      return {
        kind: 'area-model',
        factorA: Math.max(1, Math.min(100000, visual.a)),
        factorB: Math.max(1, Math.min(100000, visual.b)),
      };
    }

    case 'g4-angles-shapes': {
      if (visual.variant === 'circle-turn') {
        return {
          kind: 'protractor',
          angleDeg: 360,
          showRay: false,
        };
      }
      if (visual.variant === 'protractor') {
        return {
          kind: 'protractor',
          angleDeg: Math.max(0, Math.min(180, Math.round(visual.angleA))),
          showRay: true,
        };
      }
      if (visual.variant === 'angle-sum') {
        if (visual.totalAngle === undefined) {
          const angleB = Math.max(5, Math.min(175, Math.round(visual.angleB ?? 45)));
          const knownDeg = Math.max(5, Math.min(175, Math.round(visual.angleA)));
          const totalDeg = Math.max(20, Math.min(180, knownDeg + angleB));
          return {
            kind: 'angle-diagram',
            totalDeg,
            knownDeg,
            angleBDeg: angleB,
            unknown: 'total',
          };
        }
        const total = Math.max(20, Math.min(180, Math.round(visual.totalAngle)));
        return {
          kind: 'angle-diagram',
          totalDeg: total,
          knownDeg: Math.max(5, Math.min(total - 5, Math.round(visual.angleA))),
          unknown: 'part',
        };
      }
      const matchedShape = visual.shapeId
        ? G4_SHAPES.find((s) => s.id === visual.shapeId)
        : undefined;
      const resolvedLabelRaw = (
        visual.shapeLabel ??
        matchedShape?.name ??
        visual.shapeId
      )?.slice(0, 48);
      const resolvedLabel = resolvedLabelRaw
        ? translateChoiceLabel(resolvedLabelRaw, opts?.language ?? 'en').slice(0, 48)
        : undefined;
      const hintStr = `${resolvedLabelRaw ?? ''} ${visual.shapeId ?? ''}`.toLowerCase();
      const sideCount =
        hintStr.includes('triangle') ||
        hintStr.includes('triángulo') ||
        hintStr.includes('equilateral') ||
        hintStr.includes('isosceles') ||
        hintStr.includes('scalene')
          ? 3
          : hintStr.includes('pentagon') || hintStr.includes('pentágono')
            ? 5
            : hintStr.includes('hexagon') || hintStr.includes('hexágono')
              ? 6
              : hintStr.includes('octagon') || hintStr.includes('octágono')
                ? 8
                : 4;
      return {
        kind: 'shape-diagram',
        shapeType: 'symmetry',
        sides: Array.from({ length: sideCount }, () => 1),
        ...(resolvedLabel ? { shapeLabel: resolvedLabel } : {}),
      };
    }

    default:
      return undefined;
  }
}
