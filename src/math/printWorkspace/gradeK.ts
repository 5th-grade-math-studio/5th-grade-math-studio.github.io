import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import { applyRemixedLabelsToVisual, type DeriveVisualOptions, type SingleTopic } from './shared.ts';

function deriveGkUnit1(prompt: string): WorksheetVisual | undefined {
  const dotsMatch = prompt.match(/Count the [a-z]+ \(([● ]+)\)/i);
  if (dotsMatch) {
    const count = Math.max(1, Math.min(10, (dotsMatch[1].match(/●/g) ?? []).length));
    const useFive = /5-frame/i.test(prompt) && count <= 5;
    return {
      kind: 'ten-frame',
      frameSize: useFive ? 5 : 10,
      filledA: count,
      hideCount: true,
    };
  }

  const fiveRowMatch = prompt.match(/A 5-frame shows \[([● ]+)\]/i);
  if (fiveRowMatch) {
    const count = Math.max(1, Math.min(5, (fiveRowMatch[1].match(/●/g) ?? []).length));
    return {
      kind: 'ten-frame',
      frameSize: 5,
      filledA: count,
      hideCount: true,
    };
  }

  const tenRowMatch = prompt.match(/A 10-frame shows a full top row of 5 \[([● ]+)\] and a bottom row \[([● ]+)\]/i);
  if (tenRowMatch) {
    const top = (tenRowMatch[1].match(/●/g) ?? []).length;
    const bottom = (tenRowMatch[2].match(/●/g) ?? []).length;
    const count = Math.max(1, Math.min(10, top + bottom));
    return {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: count,
      hideCount: true,
    };
  }

  const fwdMatch = prompt.match(/Start at (\d+) and count forward (\d+) steps?/i);
  if (fwdMatch) {
    const rawStart = Number(fwdMatch[1]);
    const rawSteps = Number(fwdMatch[2]);
    if (rawStart >= 10 || rawStart + rawSteps > 10) {
      return undefined;
    }
    const start = Math.max(0, Math.min(9, rawStart));
    const steps = Math.max(1, Math.min(10 - start, rawSteps));
    return {
      kind: 'open-number-line',
      min: 0,
      max: start + steps >= 10 ? 12 : 10,
      start,
      jumps: Array.from({ length: steps }, () => 1),
      hideEnd: true,
    };
  }

  return {
    kind: 'ten-frame',
    frameSize: 10,
    filledA: 0,
    hideCount: true,
  };
}

function deriveGkUnit2(prompt: string): WorksheetVisual | undefined {
  const groupMatch = prompt.match(/Group A has (\d+) .+? and Group B has (\d+)/i);
  if (groupMatch) {
    const a = Math.max(0, Math.min(10, Number(groupMatch[1])));
    const b = Math.max(0, Math.min(10, Number(groupMatch[2])));
    return {
      kind: 'k2-compare',
      variant: 'ten-frames',
      labelA: 'Group A',
      valueA: a,
      labelB: 'Group B',
      valueB: b,
      hideComparison: true,
    };
  }

  const jumpCompareMatch = prompt.match(
    /Compare \d+ and \d+ on the 0[–-]10 line\.\s*Start at (\d+) and jump \+(\d+)/i
  );
  if (jumpCompareMatch) {
    const start = Math.max(0, Math.min(10, Number(jumpCompareMatch[1])));
    const diff = Math.max(0, Math.min(10 - start, Number(jumpCompareMatch[2])));
    return {
      kind: 'open-number-line',
      min: 0,
      max: 10,
      start,
      jumps: diff > 0 ? [diff] : [],
      hideEnd: true,
    };
  }

  const symMatch = prompt.match(/:\s*(\d+)\s*___\s*(\d+)/i);
  if (symMatch) {
    const a = Math.max(0, Math.min(10, Number(symMatch[1])));
    const b = Math.max(0, Math.min(10, Number(symMatch[2])));
    return {
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: a,
      valueB: b,
      hideComparison: true,
    };
  }

  const numPairMatch = prompt.match(/Compare the numbers (\d+) and (\d+)/i);
  if (numPairMatch) {
    const a = Math.max(0, Math.min(10, Number(numPairMatch[1])));
    const b = Math.max(0, Math.min(10, Number(numPairMatch[2])));
    return {
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: a,
      valueB: b,
      hideComparison: true,
    };
  }

  const moreFewerMatch = prompt.match(
    /Which number is (?:MORE|FEWER)\s*(?:\([^)]+\))?\s*between\s*(\d+)\s+.+?\s+and\s+(\d+)/i
  );
  if (moreFewerMatch) {
    const a = Math.max(0, Math.min(10, Number(moreFewerMatch[1])));
    const b = Math.max(0, Math.min(10, Number(moreFewerMatch[2])));
    return {
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: a,
      valueB: b,
      hideComparison: true,
    };
  }

  return undefined;
}

function deriveGkUnit3(prompt: string): WorksheetVisual | undefined {
  if (/3D|solid|flat faces/i.test(prompt)) {
    return undefined;
  }

  if (/Which flat shape/i.test(prompt)) {
    return undefined;
  }

  const flatAttrMatch = prompt.match(
    /How many (?:straight sides|corners) does an? (circle|triangle|square|rectangle|hexagon) \((sitting flat|turned 45°|turned upside down)\)/i
  );
  if (flatAttrMatch) {
    const shapeId = flatAttrMatch[1].toLowerCase() as
      | 'circle'
      | 'triangle'
      | 'square'
      | 'rectangle'
      | 'hexagon';
    const cue = flatAttrMatch[2].toLowerCase();
    const rotationDeg: 0 | 45 | 180 = cue.includes('45')
      ? 45
      : cue.includes('upside down')
        ? 180
        : 0;
    return {
      kind: 'k2-shape-diagram',
      variant: 'flat-shape',
      shapeId,
      rotationDeg,
    };
  }

  const posMatch = prompt.match(
    /Picture clue:.*Which position word tells where the (.+?) is compared to the ([^?]+)\?/i
  );
  if (posMatch) {
    return {
      kind: 'k2-shape-diagram',
      variant: 'position',
      subjectLabel: posMatch[1].trim(),
      anchorLabel: posMatch[2].trim(),
    };
  }

  const puzzleMatch = prompt.match(
    /Shape puzzle:\s*You match\s+([a-z]+)\s+edge-to-edge to build 1\s+([A-Za-z]+)/i
  );
  if (puzzleMatch) {
    return {
      kind: 'k2-shape-diagram',
      variant: 'shape-puzzle',
      targetName: puzzleMatch[2].trim(),
      pieceName: puzzleMatch[1].trim(),
    };
  }

  return undefined;
}

function deriveGkUnit4(prompt: string): WorksheetVisual | undefined {
  const addMatch = prompt.match(/\((\d+)\s*\+\s*(\d+)\s*=\s*\?\)/i);
  if (addMatch) {
    const a = Math.max(0, Math.min(10, Number(addMatch[1])));
    const b = Math.max(0, Math.min(10 - a, Number(addMatch[2])));
    return {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
  }

  const subMatch = prompt.match(/\((\d+)\s*[−-]\s*(\d+)\s*=\s*\?\)/i);
  if (subMatch) {
    return {
      kind: 'number-bond',
      whole: Number(subMatch[1]),
      partA: Number(subMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  return {
    kind: 'number-bond',
    whole: null,
    partA: null,
    partB: null,
    unknown: 'whole',
  };
}

function deriveGkUnit5(prompt: string): WorksheetVisual | undefined {
  const make10Match = prompt.match(/\((\d+)\s*\+\s*\?\s*=\s*10\)/i);
  if (make10Match) {
    const a = Math.max(0, Math.min(10, Number(make10Match[1])));
    return {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: a,
      hideCount: true,
    };
  }

  const decompMatch = prompt.match(/Complete\s+(\d+)\s*=\s*(\d+)\s*\+\s*\?/i);
  if (decompMatch) {
    return {
      kind: 'number-bond',
      whole: Number(decompMatch[1]),
      partA: Number(decompMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const sub5Match = prompt.match(/Fast subtraction fact within 5:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*\?/i);
  if (sub5Match) {
    return {
      kind: 'number-bond',
      whole: Number(sub5Match[1]),
      partA: Number(sub5Match[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const add5Match = prompt.match(/Fast addition fact within 5:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
  if (add5Match) {
    const a = Math.max(0, Math.min(5, Number(add5Match[1])));
    const b = Math.max(0, Math.min(5 - a, Number(add5Match[2])));
    return {
      kind: 'ten-frame',
      frameSize: 5,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
  }

  return {
    kind: 'ten-frame',
    frameSize: 10,
    filledA: 0,
    hideCount: true,
  };
}

function deriveGkUnit6(prompt: string): WorksheetVisual | undefined {
  const composeMatch = prompt.match(/What teen number is 10 \+ (\d+)\?/i);
  if (composeMatch) {
    const ones = Math.max(1, Math.min(9, Number(composeMatch[1])));
    return {
      kind: 'ten-frame',
      frameSize: 20,
      filledA: 10,
      filledB: ones,
      hideCount: true,
    };
  }

  const decompMatch = prompt.match(/(\d+)\s*=\s*10\s*\+\s*\?/i);
  if (decompMatch) {
    return {
      kind: 'number-bond',
      whole: Number(decompMatch[1]),
      partA: 10,
      partB: null,
      unknown: 'partB',
    };
  }

  const fwdMatch = prompt.match(/Start at (\d+) and count forward (\d+) steps?/i);
  if (fwdMatch) {
    const start = Math.max(0, Math.min(19, Number(fwdMatch[1])));
    const steps = Math.max(1, Math.min(20 - start, Number(fwdMatch[2])));
    return {
      kind: 'open-number-line',
      min: 0,
      max: start + steps >= 20 ? 22 : 20,
      start,
      jumps: Array.from({ length: steps }, () => 1),
      hideEnd: true,
    };
  }

  return {
    kind: 'base-ten-chart',
    hundreds: 0,
    tens: 1,
    ones: 0,
    showValueBoxes: false,
    hideTotal: true,
  };
}

function deriveGkUnit7(prompt: string): WorksheetVisual | undefined {
  if (/Which 3D solid shape/i.test(prompt)) {
    return undefined;
  }

  const solidMatch = prompt.match(/How many flat faces does a 3D (cube|sphere|cone|cylinder)\b/i);
  if (solidMatch) {
    return {
      kind: 'k2-shape-diagram',
      variant: 'solid-shape',
      shapeId: solidMatch[1].toLowerCase() as 'cube' | 'sphere' | 'cone' | 'cylinder',
    };
  }

  const sortMatch = prompt.match(/Sorted "[^"]+" \(([^)]+)\)\.\s*How many items are in the "([^"]+)" category\?/i);
  if (sortMatch) {
    const targetLabel = sortMatch[2].trim().toLowerCase();
    for (const seg of sortMatch[1].split('|')) {
      const m = seg.trim().match(/^(.+?):\s*([● ]+)$/);
      if (m && m[1].trim().toLowerCase() === targetLabel) {
        const count = Math.max(1, Math.min(10, (m[2].match(/●/g) ?? []).length));
        return {
          kind: 'ten-frame',
          frameSize: 10,
          filledA: count,
          hideCount: true,
        };
      }
    }
  }

  const cubesBarMatch = prompt.match(/(\d+)\s+red cubes?\s+and\s+(\d+)\s+blue cubes?/i);
  if (cubesBarMatch) {
    const a = Math.max(1, Math.min(9, Number(cubesBarMatch[1])));
    const b = Math.max(1, Math.min(10 - a, Number(cubesBarMatch[2])));
    return {
      kind: 'open-number-line',
      min: 0,
      max: a + b >= 10 ? 12 : 10,
      start: a,
      jumps: [b],
      hideEnd: true,
    };
  }

  const lineUpMatch = prompt.match(
    /Line up the ([^.]+?) at 0 on the cube bar\..*?(\d+)\s+.*?\s+and\s+(\d+)\s+/i
  );
  if (lineUpMatch) {
    const rawObj = lineUpMatch[1].trim();
    const objectLabel = rawObj.charAt(0).toUpperCase() + rawObj.slice(1);
    const first = Number(lineUpMatch[2]);
    const second = Number(lineUpMatch[3]);
    return {
      kind: 'ruler-measure',
      unit: 'in',
      maxUnits: 10,
      objectUnits: Math.max(1, Math.min(10, first + second)),
      objectLabel,
      hideMeasurement: true,
    };
  }

  const cmpMeasureMatch = prompt.match(
    /Compare\s+(.+?)\s*\((\d+)\s+([^)]+)\)\s+and\s+(.+?)\s*\((\d+)\s+([^)]+)\)\.\s*Which one (?:is\s+)?(longer|shorter|heavier|lighter|holds more|holds less)\??/i
  );
  if (cmpMeasureMatch) {
    const labelA = cmpMeasureMatch[1].trim();
    const valueA = Number(cmpMeasureMatch[2]);
    const rawUnit = cmpMeasureMatch[3].trim().toLowerCase();
    const labelB = cmpMeasureMatch[4].trim();
    const valueB = Number(cmpMeasureMatch[5]);
    const qWord = cmpMeasureMatch[7].toLowerCase();
    const unitLabel = rawUnit.includes('scoop')
      ? 'scoops'
      : rawUnit.includes('block')
        ? 'blocks'
        : rawUnit.includes('cube')
          ? 'cubes'
          : rawUnit;
    if (qWord === 'longer' || qWord === 'shorter') {
      return {
        kind: 'k2-compare',
        variant: 'length-order',
        items: [
          { label: labelA, units: valueA },
          { label: labelB, units: valueB },
        ],
        unitLabel,
        hideComparison: true,
      };
    }
    return {
      kind: 'k2-compare',
      variant: 'weight-capacity',
      labelA,
      valueA,
      labelB,
      valueB,
      unitLabel,
      hideComparison: true,
    };
  }

  return undefined;
}

const GK_VISUAL_DERIVERS: Partial<Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined>> = {
  'gk-unit-1': deriveGkUnit1,
  'gk-unit-2': deriveGkUnit2,
  'gk-unit-3': deriveGkUnit3,
  'gk-unit-4': deriveGkUnit4,
  'gk-unit-5': deriveGkUnit5,
  'gk-unit-6': deriveGkUnit6,
  'gk-unit-7': deriveGkUnit7,
};

export function deriveGKTopicPrintVisual(
  topic: SingleTopic,
  prompt: string,
  opts?: DeriveVisualOptions
): WorksheetVisual | undefined {
  const visual = GK_VISUAL_DERIVERS[topic]?.(prompt);
  return visual ? applyRemixedLabelsToVisual(visual, prompt, opts) : undefined;
}
