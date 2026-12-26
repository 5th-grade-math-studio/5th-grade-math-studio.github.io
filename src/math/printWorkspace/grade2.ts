import type { UsCoinKind } from '../../components/manipulatives/CoinsAndClockSvg.tsx';
import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import { solveAddSub100 } from '../g2AddSub100.ts';
import { solveNumberLineOp } from '../g2NumberLineOps.ts';
import { applyRemixedLabelsToVisual, type DeriveVisualOptions, type SingleTopic } from './shared.ts';

function deriveG2Unit1(prompt: string): WorksheetVisual | undefined {
  const addMatch = prompt.match(/Use a double 10-frame to add:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
  if (addMatch) {
    const a = Math.max(0, Math.min(20, Number(addMatch[1])));
    const b = Math.max(0, Math.min(20 - a, Number(addMatch[2])));
    return {
      kind: 'ten-frame',
      frameSize: 20,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
  }

  const subMatch = prompt.match(/Subtract within 20:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*\?/i);
  if (subMatch) {
    return {
      kind: 'number-bond',
      whole: Number(subMatch[1]),
      partA: Number(subMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const missingMatch = prompt.match(/Find the missing part in the number bond:\s*(\d+)\s*\+\s*\?\s*=\s*(\d+)/i);
  if (missingMatch) {
    return {
      kind: 'number-bond',
      whole: Number(missingMatch[2]),
      partA: Number(missingMatch[1]),
      partB: null,
      unknown: 'partB',
    };
  }

  const graphMatch = prompt.match(/1:1 (?:picture|bar) graph\s*[—-]\s*[^(]+\(([^)]+)\)\.\s*(.+)/i);
  if (graphMatch) {
    const countMap = new Map<string, number>();
    for (const part of graphMatch[1].split(',')) {
      const m = part.trim().match(/^(.+?):\s*(\d+)$/);
      if (m) countMap.set(m[1].trim().toLowerCase(), Number(m[2]));
    }
    const question = graphMatch[2];
    const totalMatch = question.match(/do (.+?) and (.+?) have altogether/i);
    if (totalMatch) {
      const cA = countMap.get(totalMatch[1].trim().toLowerCase());
      const cB = countMap.get(totalMatch[2].trim().toLowerCase());
      if (cA !== undefined && cB !== undefined) {
        return {
          kind: 'number-bond',
          whole: null,
          partA: cA,
          partB: cB,
          unknown: 'whole',
        };
      }
    }
    const cmpMatch = question.match(/does (.+?) have than (.+?)\?/i);
    if (cmpMatch) {
      const cA = countMap.get(cmpMatch[1].trim().toLowerCase());
      const cB = countMap.get(cmpMatch[2].trim().toLowerCase());
      if (cA !== undefined && cB !== undefined) {
        return {
          kind: 'number-bond',
          whole: Math.max(cA, cB),
          partA: Math.min(cA, cB),
          partB: null,
          unknown: 'partB',
        };
      }
    }
    const vals = Array.from(countMap.values());
    if (vals.length >= 2) {
      return {
        kind: 'number-bond',
        whole: null,
        partA: vals[0],
        partB: vals[1],
        unknown: 'whole',
      };
    }
  }
  return undefined;
}

function deriveG2Unit2(prompt: string): WorksheetVisual | undefined {
  const addMatch = prompt.match(/Add within 100[^:]*:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
  if (addMatch) {
    const a = Math.max(0, Math.min(99, Number(addMatch[1])));
    const b = Math.max(0, Math.min(99 - a, Number(addMatch[2])));
    const sol = solveAddSub100('add', a, b);
    return {
      kind: 'base-ten-chart',
      hundreds: 0,
      tens: Math.min(20, sol.combinedTensBeforeRegroup),
      ones: Math.min(20, sol.combinedOnesBeforeRegroup),
      showValueBoxes: true,
      hideTotal: true,
    };
  }

  const subMatch = prompt.match(/Subtract within 100:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*\?/i);
  if (subMatch) {
    return {
      kind: 'number-bond',
      whole: Number(subMatch[1]),
      partA: Number(subMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const addStoryMatch = prompt.match(/has (\d+) [a-z]+ and gets (\d+) more/i);
  if (addStoryMatch) {
    return {
      kind: 'number-bond',
      whole: null,
      partA: Number(addStoryMatch[1]),
      partB: Number(addStoryMatch[2]),
      unknown: 'whole',
    };
  }

  const subStoryMatch = prompt.match(/holds (\d+) [a-z]+\.\s*[A-Za-z]+ takes out (\d+)/i);
  if (subStoryMatch) {
    return {
      kind: 'number-bond',
      whole: Number(subStoryMatch[1]),
      partA: Number(subStoryMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }
  return undefined;
}

function deriveG2Unit3(prompt: string): WorksheetVisual | undefined {
  const brokenRulerMatch = prompt.match(
    /A (.+?) starts at (\d+) (in|cm) and ends at (\d+) (?:in|cm) on the (?:inch|centimeter) ruler/i
  );
  if (brokenRulerMatch) {
    const rawObj = brokenRulerMatch[1].trim();
    const objectLabel = rawObj.charAt(0).toUpperCase() + rawObj.slice(1);
    const startTick = Number(brokenRulerMatch[2]);
    const unit = brokenRulerMatch[3].toLowerCase() === 'cm' ? 'cm' : 'in';
    const endTick = Number(brokenRulerMatch[4]);
    const maxUnits = Math.min(30, Math.max(unit === 'in' ? 12 : 25, endTick));
    return {
      kind: 'ruler-measure',
      unit,
      maxUnits,
      startUnit: startTick,
      objectUnits: Math.max(1, endTick - startTick),
      objectLabel,
      hideMeasurement: true,
    };
  }

  const measureMatch = prompt.match(/Measure the ([a-z]+) starting at 0 on the (inch|centimeter) ruler/i);
  if (measureMatch) {
    const unit = measureMatch[2].toLowerCase() === 'centimeter' ? 'cm' : 'in';
    return {
      kind: 'ruler-measure',
      unit,
      maxUnits: unit === 'in' ? 12 : 25,
      hideMeasurement: true,
    };
  }

  const cmpMatch = prompt.match(/is (\d+) (?:inch|inches|cm) long and an? [a-z]+ is (\d+) (?:inch|inches|cm) long/i);
  if (cmpMatch) {
    const a = Number(cmpMatch[1]);
    const b = Number(cmpMatch[2]);
    return {
      kind: 'number-bond',
      whole: Math.max(a, b),
      partA: Math.min(a, b),
      partB: null,
      unknown: 'partB',
    };
  }

  const lpMatch = prompt.match(/Line plot lengths of ([a-z ]+?) \((in|cm)\):\s*([^.]+)\./i);
  if (lpMatch) {
    const itemLabel = lpMatch[1].trim();
    const unit = lpMatch[2].toLowerCase() === 'cm' ? 'cm' : 'in';
    const nums = lpMatch[3]
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    if (nums.length > 0) {
      return {
        kind: 'g3-measurement-time',
        variant: 'line-plot',
        linePlotWholeValues: nums,
        linePlotUnit: unit,
        linePlotLabel: `${itemLabel} (${unit})`,
      };
    }
    return {
      kind: 'ruler-measure',
      unit,
      maxUnits: unit === 'in' ? 12 : 20,
      hideMeasurement: true,
    };
  }
  return undefined;
}

function deriveG2Unit4(prompt: string): WorksheetVisual | undefined {
  const addJump = prompt.match(/Start at (\d+) on the open number line and jump \+(\d+)/i);
  if (addJump) {
    const start = Number(addJump[1]);
    const change = Number(addJump[2]);
    const sol = solveNumberLineOp('add', start, change, 'friendly-ten');
    return {
      kind: 'open-number-line',
      min: 0,
      max: 100,
      start: sol.start,
      jumps: sol.jumps,
      hideEnd: true,
    };
  }

  const subJump = prompt.match(/Start at (\d+) on the open number line and jump [−-](\d+)/i);
  if (subJump) {
    const start = Number(subJump[1]);
    const change = Number(subJump[2]);
    const sol = solveNumberLineOp('sub', start, change, 'friendly-ten');
    return {
      kind: 'open-number-line',
      min: 0,
      max: 100,
      start: sol.start,
      jumps: sol.jumps,
      hideEnd: true,
    };
  }

  const missingJump = prompt.match(/you start at (\d+) and land on (\d+)/i);
  if (missingJump) {
    return {
      kind: 'number-bond',
      whole: Number(missingJump[2]),
      partA: Number(missingJump[1]),
      partB: null,
      unknown: 'partB',
    };
  }
  return undefined;
}

function deriveG2Unit5(prompt: string): WorksheetVisual | undefined {
  const pvMatch = prompt.match(
    /made of (\d+) hundreds?,\s*(\d+) tens?,\s*and (\d+) ones?/i
  );
  if (pvMatch) {
    return {
      kind: 'base-ten-chart',
      hundreds: Math.max(0, Math.min(9, Number(pvMatch[1]))),
      tens: Math.max(0, Math.min(20, Number(pvMatch[2]))),
      ones: Math.max(0, Math.min(20, Number(pvMatch[3]))),
      showValueBoxes: true,
      hideTotal: true,
    };
  }

  const skipMatch = prompt.match(/Skip-count by (\d+)s \((forward|backward)\):\s*([^_]+),\s*___/i);
  if (skipMatch) {
    const step = Number(skipMatch[1]);
    const dir = skipMatch[2].toLowerCase() === 'backward' ? -1 : 1;
    const vals = skipMatch[3]
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    if (vals.length >= 2) {
      return {
        kind: 'open-number-line',
        min: 0,
        max: 1000,
        start: vals[0],
        jumps: Array.from({ length: vals.length }, () => dir * step),
        hideEnd: true,
      };
    }
  }

  const cmpMatch = prompt.match(/Compare the two 3-digit numbers:\s*(\d+)\s*___\s*(\d+)/i);
  if (cmpMatch) {
    const a = Math.max(0, Math.min(999, Number(cmpMatch[1])));
    const b = Math.max(0, Math.min(999, Number(cmpMatch[2])));
    return {
      kind: 'k2-compare',
      variant: 'place-value',
      valueA: a,
      valueB: b,
      hideComparison: true,
    };
  }
  return undefined;
}

function deriveG2Unit6(prompt: string): WorksheetVisual | undefined {
  if (/Which shape/i.test(prompt)) {
    return undefined;
  }

  const clockMatch = prompt.match(
    /hour hand (?:pointing at|just past) (\d+) and its long minute hand pointing at (\d+)/i
  );
  if (clockMatch) {
    const hour = Math.max(1, Math.min(12, Number(clockMatch[1])));
    const minSlot = Number(clockMatch[2]);
    const minute = minSlot === 12 ? 0 : Math.max(0, Math.min(55, minSlot * 5));
    return {
      kind: 'clock-face',
      hour,
      minute,
      precision: '5-min',
      hideDigital: true,
    };
  }

  const coinsMatch = prompt.match(/Count the coins:\s*([^.]+)\./i);
  if (coinsMatch) {
    const raw = coinsMatch[1];
    const coins: UsCoinKind[] = [];
    const pushCount = (regex: RegExp, kind: UsCoinKind) => {
      const m = raw.match(regex);
      if (m) {
        const c = Math.max(0, Math.min(10, Number(m[1])));
        for (let i = 0; i < c; i++) coins.push(kind);
      }
    };
    pushCount(/(\d+)\s+quarters?/i, 'quarter');
    pushCount(/(\d+)\s+dimes?/i, 'dime');
    pushCount(/(\d+)\s+nickels?/i, 'nickel');
    pushCount(/(\d+)\s+penn(?:y|ies)/i, 'penny');
    if (coins.length > 0) {
      return {
        kind: 'coin-tray',
        coins: coins.slice(0, 20),
        hideTotal: true,
      };
    }
  }

  const sharesMatch = prompt.match(/A (circle|rectangle|square) is partitioned into (2|3|4) equal shares/i);
  if (sharesMatch) {
    return {
      kind: 'k2-shape-diagram',
      variant: 'equal-shares',
      shareShape: sharesMatch[1].toLowerCase() as 'circle' | 'rectangle' | 'square',
      shares: Number(sharesMatch[2]) as 2 | 3 | 4,
    };
  }
  return undefined;
}

function deriveG2Unit7(prompt: string): WorksheetVisual | undefined {
  const addSubMatch = prompt.match(/(Add|Subtract) within 1,000:\s*([\d,]+)\s*([+−-])\s*([\d,]+)\s*=\s*\?/i);
  if (addSubMatch) {
    const isAdd = addSubMatch[1].toLowerCase() === 'add' || addSubMatch[3] === '+';
    const a = Math.max(0, Math.min(999, Number(addSubMatch[2].replace(/,/g, ''))));
    const b = Math.max(0, Math.min(999, Number(addSubMatch[4].replace(/,/g, ''))));
    return {
      kind: 'g3-add-sub-1000',
      variant: isAdd ? 'add' : 'sub',
      a,
      b,
    };
  }

  const oddEvenMatch = prompt.match(/Pair (\d+) counters by 2s on a 20-frame/i);
  if (oddEvenMatch) {
    const n = Math.max(1, Math.min(20, Number(oddEvenMatch[1])));
    return {
      kind: 'ten-frame',
      frameSize: 20,
      filledA: n,
      hideCount: true,
    };
  }

  const arrayMatch = prompt.match(/rectangular array has (\d+) rows with (\d+) tiles/i);
  if (arrayMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'array',
      groups: Math.max(1, Math.min(5, Number(arrayMatch[1]))),
      size: Math.max(1, Math.min(5, Number(arrayMatch[2]))),
      itemLabel: 'tiles',
    };
  }
  return undefined;
}

const G2_VISUAL_DERIVERS: Partial<Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined>> = {
  'g2-unit-1': deriveG2Unit1,
  'g2-unit-2': deriveG2Unit2,
  'g2-unit-3': deriveG2Unit3,
  'g2-unit-4': deriveG2Unit4,
  'g2-unit-5': deriveG2Unit5,
  'g2-unit-6': deriveG2Unit6,
  'g2-unit-7': deriveG2Unit7,
};

export function deriveG2TopicPrintVisual(
  topic: SingleTopic,
  prompt: string,
  opts?: DeriveVisualOptions
): WorksheetVisual | undefined {
  const visual = G2_VISUAL_DERIVERS[topic]?.(prompt);
  return visual ? applyRemixedLabelsToVisual(visual, prompt, opts) : undefined;
}
