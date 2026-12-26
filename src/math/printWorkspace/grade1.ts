import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import { solveAddingWithin100 } from '../g1AddingWithin100.ts';
import { applyRemixedLabelsToVisual, type DeriveVisualOptions, type SingleTopic } from './shared.ts';

function deriveG1Unit1(prompt: string): WorksheetVisual | undefined {
  const addMatch = prompt.match(/Use a 10-frame to add within 10:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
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

  const subMatch = prompt.match(/Subtract within 10:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*\?/i);
  if (subMatch) {
    return {
      kind: 'number-bond',
      whole: Number(subMatch[1]),
      partA: Number(subMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const chartMatch = prompt.match(/1:1 (?:picture|bar) chart\s*[—-]\s*[^(]+\(([^)]+)\)\.\s*(.+)/i);
  if (chartMatch) {
    const countMap = new Map<string, number>();
    for (const part of chartMatch[1].split(',')) {
      const m = part.trim().match(/^(.+?):\s*(\d+)$/);
      if (m) countMap.set(m[1].trim().toLowerCase(), Number(m[2]));
    }
    const question = chartMatch[2];
    const totalTwoMatch = question.match(/are in (.+?) and (.+?) together/i);
    if (totalTwoMatch) {
      const cA = countMap.get(totalTwoMatch[1].trim().toLowerCase());
      const cB = countMap.get(totalTwoMatch[2].trim().toLowerCase());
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

    const cmpMatch = question.match(/(?:more|fewer) [a-z]+ does (.+?) have than (.+?)\?/i);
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
    if (/all 3 categories combined/i.test(question) && vals.length >= 3) {
      return {
        kind: 'open-number-line',
        min: 0,
        max: 25,
        start: vals[0],
        jumps: [vals[1], vals[2]],
        hideEnd: true,
      };
    }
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

function deriveG1Unit2(prompt: string): WorksheetVisual | undefined {
  const putTogetherMatch = prompt.match(/puts (\d+) red .+ and (\d+) blue .+ in a basket/i);
  if (putTogetherMatch) {
    return {
      kind: 'number-bond',
      whole: null,
      partA: Number(putTogetherMatch[1]),
      partB: Number(putTogetherMatch[2]),
      unknown: 'whole',
    };
  }

  const takeApartMatch = prompt.match(/(\d+) [a-z]+ are on a table\.\s*[A-Za-z]+ puts (\d+) [a-z]+ in a bag/i);
  if (takeApartMatch) {
    return {
      kind: 'number-bond',
      whole: Number(takeApartMatch[1]),
      partA: Number(takeApartMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const unknownAddendMatch = prompt.match(/\((\d+)\s*\+\s*\?\s*=\s*(\d+)\)/i);
  if (unknownAddendMatch) {
    return {
      kind: 'number-bond',
      whole: Number(unknownAddendMatch[2]),
      partA: Number(unknownAddendMatch[1]),
      partB: null,
      unknown: 'partB',
    };
  }

  const threeAddendsMatch = prompt.match(/Add three numbers:\s*(\d+)\s*\+\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
  if (threeAddendsMatch) {
    return {
      kind: 'open-number-line',
      min: 0,
      max: 20,
      start: Number(threeAddendsMatch[1]),
      jumps: [Number(threeAddendsMatch[2]), Number(threeAddendsMatch[3])],
      hideEnd: true,
    };
  }

  const trueFalseMatch = prompt.match(/Is this equation True or False\?\s*(.+?)\s*=\s*(.+)/i);
  if (trueFalseMatch) {
    const lhs = trueFalseMatch[1].trim();
    const rhs = trueFalseMatch[2].replace(/[.?]+$/, '').trim();
    return {
      kind: 'k2-compare',
      variant: 'balance-eq',
      labelA: lhs,
      labelB: rhs,
      hideComparison: true,
    };
  }

  const missingBalMatch = prompt.match(
    /balance both sides:\s*(\d+)\s*([+−-])\s*(\d+)\s*=\s*(\d+)\s*([+−-])\s*\?/i
  );
  if (missingBalMatch) {
    const a = Number(missingBalMatch[1]);
    const op = missingBalMatch[2];
    const b = Number(missingBalMatch[3]);
    const rightA = Number(missingBalMatch[4]);
    const knownTotal = op === '+' ? a + b : Math.max(0, a - b);
    return {
      kind: 'number-bond',
      whole: knownTotal,
      partA: rightA,
      partB: null,
      unknown: 'partB',
    };
  }

  return undefined;
}

function deriveG1Unit3(prompt: string): WorksheetVisual | undefined {
  const addMatch = prompt.match(/Use Make-a-10 on a double 10-frame to add:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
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

  const subMatch = prompt.match(/Subtract within 20 by getting back to 10:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*\?/i);
  if (subMatch) {
    return {
      kind: 'number-bond',
      whole: Number(subMatch[1]),
      partA: Number(subMatch[2]),
      partB: null,
      unknown: 'partB',
    };
  }

  const missingMatch = prompt.match(/Think addition within 20:\s*(\d+)\s*\+\s*\?\s*=\s*(\d+)/i);
  if (missingMatch) {
    return {
      kind: 'number-bond',
      whole: Number(missingMatch[2]),
      partA: Number(missingMatch[1]),
      partB: null,
      unknown: 'partB',
    };
  }
  return undefined;
}

function deriveG1Unit4(prompt: string): WorksheetVisual | undefined {
  const pvMatch = prompt.match(/What 2-digit number is made of\s+(.+)\?/i);
  if (pvMatch) {
    const tensMatch = pvMatch[1].match(/(\d+)\s+tens?/i);
    const onesMatch = pvMatch[1].match(/(\d+)\s+ones?/i);
    return {
      kind: 'base-ten-chart',
      hundreds: 0,
      tens: Math.max(0, Math.min(20, tensMatch ? Number(tensMatch[1]) : 0)),
      ones: Math.max(0, Math.min(20, onesMatch ? Number(onesMatch[1]) : 0)),
      showValueBoxes: true,
      hideTotal: true,
    };
  }

  const digitMatch = prompt.match(/How many (?:tens|ones) are in (\d+)\?/i);
  if (digitMatch) {
    const n = Math.max(0, Math.min(99, Number(digitMatch[1])));
    return {
      kind: 'base-ten-chart',
      hundreds: 0,
      tens: Math.floor(n / 10),
      ones: n % 10,
      showValueBoxes: true,
      hideTotal: true,
    };
  }

  const chartMatch = prompt.match(/On the 120-chart, start at (\d+) and move ([+-](?:1|10))\./i);
  if (chartMatch) {
    const from = Math.max(1, Math.min(120, Number(chartMatch[1])));
    const delta = Number(chartMatch[2]);
    return {
      kind: 'open-number-line',
      min: 1,
      max: 120,
      start: from,
      jumps: [delta],
      hideEnd: true,
    };
  }

  const cmpMatch = prompt.match(/Compare the two-digit numbers:\s*(\d+)\s*___\s*(\d+)/i);
  if (cmpMatch) {
    const a = Math.max(0, Math.min(99, Number(cmpMatch[1])));
    const b = Math.max(0, Math.min(99, Number(cmpMatch[2])));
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

function deriveG1Unit5(prompt: string): WorksheetVisual | undefined {
  const addMatch = prompt.match(/Add within 100:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i);
  if (addMatch) {
    const a = Math.max(0, Math.min(99, Number(addMatch[1])));
    const b = Math.max(0, Math.min(100 - a, Number(addMatch[2])));
    const sol = solveAddingWithin100('add-within-100', a, b);
    return {
      kind: 'base-ten-chart',
      hundreds: 0,
      tens: Math.min(20, sol.combinedTensBeforeRegroup),
      ones: Math.min(20, sol.combinedOnesBeforeRegroup),
      showValueBoxes: true,
      hideTotal: true,
    };
  }

  const tenMoreLessMatch = prompt.match(/What number is 10 (more|less) than (\d+)\?/i);
  if (tenMoreLessMatch) {
    const isLess = tenMoreLessMatch[1].toLowerCase() === 'less';
    const start = Math.max(0, Math.min(100, Number(tenMoreLessMatch[2])));
    return {
      kind: 'open-number-line',
      min: 0,
      max: 100,
      start,
      jumps: [isLess ? -10 : 10],
      hideEnd: true,
    };
  }

  const subTensMatch = prompt.match(/Subtract tens:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*\?/i);
  if (subTensMatch) {
    const a = Math.max(0, Math.min(100, Number(subTensMatch[1])));
    const b = Math.max(0, Math.min(a, Number(subTensMatch[2])));
    return {
      kind: 'open-number-line',
      min: 0,
      max: 100,
      start: a,
      jumps: [-b],
      hideEnd: true,
    };
  }
  return undefined;
}

function deriveG1Unit6(prompt: string): WorksheetVisual | undefined {
  const orderMatch = prompt.match(/Order these three objects from [^:]+:\s*(.+?)\.?$/i);
  if (orderMatch) {
    const items: Array<{ label: string; units: number }> = [];
    for (const seg of orderMatch[1].split(',')) {
      const m = seg.trim().match(/^(.+?)\s*\((\d+)\s+cubes?\)$/i);
      if (m) {
        items.push({
          label: m[1].trim(),
          units: Math.max(0, Math.min(100, Number(m[2]))),
        });
      }
    }
    if (items.length > 0) {
      return {
        kind: 'k2-compare',
        variant: 'length-order',
        items,
        unitLabel: 'cubes',
        hideComparison: true,
      };
    }
  }

  const layMatch = prompt.match(
    /You lay (\d+) cubes? and then (\d+) cubes? more end-to-end along an? (.+?) with no gaps or overlaps/i
  );
  if (layMatch) {
    const a = Number(layMatch[1]);
    const b = Number(layMatch[2]);
    const rawObj = layMatch[3].trim();
    const objectLabel = rawObj.charAt(0).toUpperCase() + rawObj.slice(1);
    const total = a + b;
    return {
      kind: 'ruler-measure',
      unit: 'in',
      maxUnits: Math.min(30, Math.max(15, total + 2)),
      objectUnits: total,
      objectLabel,
      hideMeasurement: true,
    };
  }
  return undefined;
}

function deriveG1Unit7(prompt: string): WorksheetVisual | undefined {
  if (/Which shape/i.test(prompt)) {
    return undefined;
  }

  const hourMatch = prompt.match(
    /short hour hand pointing at (\d+) and its long minute hand pointing straight up at 12/i
  );
  if (hourMatch) {
    const hour = Math.max(1, Math.min(12, Number(hourMatch[1])));
    return {
      kind: 'clock-face',
      hour,
      minute: 0,
      precision: 'hour',
      hideDigital: true,
    };
  }

  const halfHourMatch = prompt.match(
    /short hour hand halfway between (\d+) and \d+ and its long minute hand pointing straight down at 6/i
  );
  if (halfHourMatch) {
    const hour = Math.max(1, Math.min(12, Number(halfHourMatch[1])));
    return {
      kind: 'clock-face',
      hour,
      minute: 30,
      precision: 'half-hour',
      hideDigital: true,
    };
  }

  const sharesMatch = prompt.match(/A (circle|rectangle|square) is partitioned into (2|4) equal shares/i);
  if (sharesMatch) {
    return {
      kind: 'k2-shape-diagram',
      variant: 'equal-shares',
      shareShape: sharesMatch[1].toLowerCase() as 'circle' | 'rectangle' | 'square',
      shares: Number(sharesMatch[2]) as 2 | 4,
    };
  }
  return undefined;
}

const G1_VISUAL_DERIVERS: Partial<Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined>> = {
  'g1-unit-1': deriveG1Unit1,
  'g1-unit-2': deriveG1Unit2,
  'g1-unit-3': deriveG1Unit3,
  'g1-unit-4': deriveG1Unit4,
  'g1-unit-5': deriveG1Unit5,
  'g1-unit-6': deriveG1Unit6,
  'g1-unit-7': deriveG1Unit7,
};

export function deriveG1TopicPrintVisual(
  topic: SingleTopic,
  prompt: string,
  opts?: DeriveVisualOptions
): WorksheetVisual | undefined {
  const visual = G1_VISUAL_DERIVERS[topic]?.(prompt);
  return visual ? applyRemixedLabelsToVisual(visual, prompt, opts) : undefined;
}
