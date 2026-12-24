import type { WorksheetVisual } from '../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../services/cloudApi.ts';
import type { ExitTicketTopic } from './exitTicket.ts';
import { G4_SHAPES } from './g4AnglesShapes.ts';
import { UNIT_CONVERSIONS } from './g4ComparisonMeasurement.ts';
import { formatQuarterInches, parseQuarterInchInput } from './g3MeasurementTime.ts';
import { solveSinglePrism } from './volume.ts';

type SingleTopic = Exclude<ExitTicketTopic, 'mixed' | 'g3-mixed' | 'g4-mixed'>;

const SUPERSCRIPT_EXPONENTS: Record<string, number> = {
  '⁰': 0,
  '¹': 1,
  '²': 2,
  '³': 3,
  '⁴': 4,
  '⁵': 5,
};

function parseWhole(raw: string): number {
  return Number.parseInt(raw.replace(/,/g, ''), 10);
}

function decomposeExpanded(n: number): string[] {
  const s = String(Math.max(0, Math.round(n)));
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]);
    if (d === 0) continue;
    parts.push((d * 10 ** (s.length - 1 - i)).toLocaleString('en-US'));
  }
  return parts.length > 0 ? parts : [String(n)];
}

function mapDecimalToCols(raw: string, cols: readonly string[]): string[] {
  const cleaned = raw.trim().replace(/,/g, '');
  const [intPartRaw = '0', fracPart = ''] = cleaned.split('.');
  const intPart = intPartRaw || '0';
  const dotIdx = cols.indexOf('.');
  const out: string[] = cols.map((c) => (c === '.' ? '.' : ''));

  if (dotIdx >= 0) {
    for (let i = 0; i < intPart.length && dotIdx - 1 - i >= 0; i++) {
      out[dotIdx - 1 - i] = intPart[intPart.length - 1 - i];
    }
    for (let i = 0; i < fracPart.length && dotIdx + 1 + i < cols.length; i++) {
      out[dotIdx + 1 + i] = fracPart[i];
    }
  } else {
    const digits = intPart.replace(/[^0-9]/g, '');
    for (let i = 0; i < digits.length && cols.length - 1 - i >= 0; i++) {
      out[cols.length - 1 - i] = digits[digits.length - 1 - i];
    }
  }
  return out;
}

function mapWholeToCols(raw: string, cols: readonly string[]): string[] {
  const digits = raw.replace(/[^0-9]/g, '');
  const out: string[] = cols.map(() => '');
  for (let i = 0; i < digits.length && cols.length - 1 - i >= 0; i++) {
    out[cols.length - 1 - i] = digits[digits.length - 1 - i];
  }
  return out;
}

function parseDimLabel(dimLabel: string): {
  variant: 'single' | 'composite';
  length?: number;
  width?: number;
  height?: number;
  l2?: number;
  w2?: number;
  h2?: number;
} | null {
  const compMatch = dimLabel.match(
    /A:\s*(\d+)\s*[×x]\s*(\d+)\s*[×x]\s*(\d+)\s*\|\s*B:\s*(\d+)\s*[×x]\s*(\d+)\s*[×x]\s*(\d+)/i
  );
  if (compMatch) {
    return {
      variant: 'composite',
      length: Number(compMatch[1]),
      width: Number(compMatch[2]),
      height: Number(compMatch[3]),
      l2: Number(compMatch[4]),
      w2: Number(compMatch[5]),
      h2: Number(compMatch[6]),
    };
  }
  const singleMatch = dimLabel.match(/(\d+)\s*[×x]\s*(\d+)\s*[×x]\s*(\d+)/i);
  if (singleMatch) {
    return {
      variant: 'single',
      length: Number(singleMatch[1]),
      width: Number(singleMatch[2]),
      height: Number(singleMatch[3]),
    };
  }
  return null;
}

function resolveSingleTopicFromStandard(topic: ExitTicketTopic, standard?: string): SingleTopic | null {
  if (topic !== 'mixed' && topic !== 'g3-mixed' && topic !== 'g4-mixed') {
    return topic;
  }
  const std = (standard ?? '').trim().toUpperCase();
  if (!std) return null;

  if (std.startsWith('5.MD.C')) return 'unit-1';
  if (std.startsWith('5.NF.B.3') || std.startsWith('5.NF.B.4A')) return 'unit-2';
  if (std.startsWith('5.NF.B')) return 'unit-3';
  if (std.startsWith('5.NBT.B')) return 'unit-4';
  if (std.startsWith('5.NBT.A.3') || std.startsWith('5.NBT.A.4')) return 'unit-5';
  if (std.startsWith('5.NF.A') || std.startsWith('5.NBT.A.2') || std.startsWith('5.MD.A')) return 'unit-6';
  if (std.startsWith('5.G.A') || std.startsWith('5.OA.B')) return 'unit-7';

  if (std.startsWith('4.OA.B')) return 'g4-unit-1';
  if (std.startsWith('4.NF.A')) return 'g4-unit-2';
  if (std.startsWith('4.NF.B')) return 'g4-unit-3';
  if (std.startsWith('4.NBT.A') || std.startsWith('4.NF.C')) return 'g4-unit-4';
  if (std.startsWith('4.OA.A') || std.startsWith('4.MD.A')) return 'g4-unit-5';
  if (std.startsWith('4.NBT.B')) return 'g4-unit-6';
  if (std.startsWith('4.MD.C') || std.startsWith('4.G.A')) return 'g4-unit-7';

  if (std.startsWith('3.OA.A.1') || std.startsWith('3.MD.B.3')) return 'g3-unit-1';
  if (std.startsWith('3.MD.C')) return 'g3-unit-2';
  if (std.startsWith('3.NBT.A')) return 'g3-unit-3';
  if (std.startsWith('3.OA.B') || std.startsWith('3.OA.A.2')) return 'g3-unit-4';
  if (std.startsWith('3.NF.A')) return 'g3-unit-5';
  if (std.startsWith('3.MD.A') || std.startsWith('3.MD.B.4')) return 'g3-unit-6';
  if (std.startsWith('3.MD.D') || std.startsWith('3.G.A')) return 'g3-unit-7';

  return null;
}

function getCandidateTopics(topic: ExitTicketTopic, standard?: string): SingleTopic[] {
  const direct = resolveSingleTopicFromStandard(topic, standard);
  if (direct) return [direct];

  if (topic === 'g3-mixed') {
    return ['g3-unit-1', 'g3-unit-2', 'g3-unit-3', 'g3-unit-4', 'g3-unit-5', 'g3-unit-6', 'g3-unit-7'];
  }
  if (topic === 'g4-mixed') {
    return ['g4-unit-1', 'g4-unit-2', 'g4-unit-3', 'g4-unit-4', 'g4-unit-5', 'g4-unit-6', 'g4-unit-7'];
  }
  return ['unit-1', 'unit-2', 'unit-3', 'unit-4', 'unit-5', 'unit-6', 'unit-7'];
}

function deriveG3Unit1(prompt: string): WorksheetVisual | undefined {
  const arrayMatch = prompt.match(/array has (\d+) rows with (\d+) tiles in each row/i);
  if (arrayMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'array',
      groups: Math.min(10, Math.max(1, Number(arrayMatch[1]))),
      size: Math.min(10, Math.max(1, Number(arrayMatch[2]))),
      itemLabel: 'tiles',
    };
  }

  const groupMatch = prompt.match(/There are (\d+) [a-z]+ with (\d+) ([a-z]+) in each/i);
  if (groupMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'groups',
      groups: Math.min(10, Math.max(1, Number(groupMatch[1]))),
      size: Math.min(10, Math.max(1, Number(groupMatch[2]))),
      itemLabel: groupMatch[3].toLowerCase(),
    };
  }

  const graphMatch = prompt.match(
    /Picture graph\s*[—-]\s*([^(]+?)\s*\(Each symbol\s*=\s*(\d+)\s+([^.]+)\.\s*([^)]+)\)/i
  );
  if (graphMatch) {
    const title = graphMatch[1].trim();
    const rawScale = Number(graphMatch[2]);
    const scale: 2 | 5 | 10 = rawScale === 2 || rawScale === 5 || rawScale === 10 ? rawScale : 5;
    const symbolLabel = graphMatch[3].trim();
    const catsRaw = graphMatch[4].split(',');
    const categories: Array<{ label: string; iconCount: number }> = [];
    for (const part of catsRaw) {
      const m = part.trim().match(/^(.+?):\s*(\d+)\s+symbols?$/i);
      if (m) {
        categories.push({
          label: m[1].trim().slice(0, 24),
          iconCount: Math.max(0, Math.min(20, Number(m[2]))),
        });
      }
    }
    if (categories.length > 0) {
      return {
        kind: 'g3-scaled-graphs',
        graphType: 'picture',
        scale,
        title,
        symbolLabel,
        categories,
      };
    }
  }
  return undefined;
}

function deriveG3Unit2(prompt: string): WorksheetVisual | undefined {
  const tileMatch = prompt.match(/tiled with (\d+) rows and (\d+) columns/i);
  if (tileMatch) {
    return {
      kind: 'g3-area-multiplication',
      variant: 'tile-count',
      rows: Math.min(10, Math.max(2, Number(tileMatch[1]))),
      cols: Math.min(10, Math.max(2, Number(tileMatch[2]))),
    };
  }

  const distMatch = prompt.match(/find (\d+)\s*[×x]\s*(\d+) by splitting \d+ into (\d+)\s*\+\s*(\d+)/i);
  if (distMatch) {
    return {
      kind: 'g3-area-multiplication',
      variant: 'distributive-split',
      rows: Math.min(10, Math.max(2, Number(distMatch[1]))),
      cols: Math.min(10, Math.max(2, Number(distMatch[2]))),
      splitLeftCols: Number(distMatch[3]),
    };
  }

  const lMatch = prompt.match(
    /L-shaped .*?(\d+)\s*[×x]\s*(\d+) rectangle with a (\d+)\s*[×x]\s*(\d+) corner cut out/i
  );
  if (lMatch) {
    return {
      kind: 'g3-area-multiplication',
      variant: 'l-shape',
      rows: Math.min(10, Math.max(2, Number(lMatch[1]))),
      cols: Math.min(10, Math.max(2, Number(lMatch[2]))),
      cutRows: Number(lMatch[3]),
      cutCols: Number(lMatch[4]),
    };
  }
  return undefined;
}

function deriveG3Unit3(prompt: string): WorksheetVisual | undefined {
  const roundMatch = prompt.match(/Round ([\d,]+) to the nearest (10|100)\b/i);
  if (roundMatch) {
    const val = parseWhole(roundMatch[1]);
    const place = Number(roundMatch[2]);
    // Omit lower/mid/upper so student charts don't expose rounded answer on Print / Review Sheets
    return {
      kind: 'g3-add-sub-1000',
      variant: place === 100 ? 'round-100' : 'round-10',
      a: val,
    };
  }

  const addMatch = prompt.match(/Add:\s*([\d,]+)\s*\+\s*([\d,]+)\s*=\s*\?/i);
  if (addMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'add',
      a: parseWhole(addMatch[1]),
      b: parseWhole(addMatch[2]),
    };
  }

  const subMatch = prompt.match(/Subtract:\s*([\d,]+)\s*[−-]\s*([\d,]+)\s*=\s*\?/i);
  if (subMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'sub',
      a: parseWhole(subMatch[1]),
      b: parseWhole(subMatch[2]),
    };
  }
  return undefined;
}

function deriveG3Unit4(prompt: string): WorksheetVisual | undefined {
  const unkLeft = prompt.match(/Find the missing number:\s*\?\s*[×x]\s*(\d+)\s*=\s*(\d+)/i);
  if (unkLeft) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: 1,
      factorB: Number(unkLeft[1]),
      product: Number(unkLeft[2]),
      unknown: 'factorA',
    };
  }

  const unkRight = prompt.match(/Find the missing number:\s*(\d+)\s*[×x]\s*\?\s*=\s*(\d+)/i);
  if (unkRight) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: Number(unkRight[1]),
      factorB: 1,
      product: Number(unkRight[2]),
      unknown: 'factorB',
    };
  }

  const unkProd = prompt.match(/Find the missing number:\s*(\d+)\s*[×x]\s*(\d+)\s*=\s*\?/i);
  if (unkProd) {
    const a = Number(unkProd[1]);
    const b = Number(unkProd[2]);
    return {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: a,
      factorB: b,
      product: 0,
      unknown: 'product',
    };
  }

  const shareMatch = prompt.match(
    /^(\d+)\s+([a-z]+)\s+are shared equally into\s+(\d+)\s+[a-z]+/i
  );
  if (shareMatch) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'equal-share',
      factorA: Number(shareMatch[3]),
      factorB: 1,
      product: Number(shareMatch[1]),
      unknown: 'factorB',
      itemLabel: shareMatch[2].toLowerCase(),
    };
  }

  const groupMatch = prompt.match(
    /^(\d+)\s+([a-z]+)\s+are packed with\s+(\d+)\s+in each/i
  );
  if (groupMatch) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'equal-group',
      factorA: 1,
      factorB: Number(groupMatch[3]),
      product: Number(groupMatch[1]),
      unknown: 'factorA',
      itemLabel: groupMatch[2].toLowerCase(),
    };
  }
  return undefined;
}

function deriveG3Unit5(prompt: string): WorksheetVisual | undefined {
  const nlMatch = prompt.match(
    /number line from 0 to (\d+) is split into (\d+) equal parts.*?make (\d+) jumps? of 1\/\d+/i
  );
  if (nlMatch) {
    const rawMax = Number(nlMatch[1]);
    const maxWhole: 1 | 2 | 3 = rawMax === 3 ? 3 : rawMax === 2 ? 2 : 1;
    const denA = Math.max(2, Number(nlMatch[2]));
    const numA = Math.max(0, Number(nlMatch[3]));
    return {
      kind: 'g3-fractions-number-line',
      variant: 'number-line',
      numA,
      denA,
      maxWhole,
      hidePointLabel: true,
    };
  }

  const equivMatch = prompt.match(/equivalent fraction:\s*(\d+)\/(\d+)\s*=\s*\?\/(\d+)/i);
  if (equivMatch) {
    return {
      kind: 'g3-fractions-number-line',
      variant: 'equiv-strips',
      numA: Number(equivMatch[1]),
      denA: Number(equivMatch[2]),
      denB: Number(equivMatch[3]),
    };
  }

  const cmpMatch = prompt.match(/Compare:\s*(\d+)\/(\d+)\s*___\s*(\d+)\/(\d+)/i);
  if (cmpMatch) {
    return {
      kind: 'g3-fractions-number-line',
      variant: 'compare',
      numA: Number(cmpMatch[1]),
      denA: Number(cmpMatch[2]),
      numB: Number(cmpMatch[3]),
      denB: Number(cmpMatch[4]),
    };
  }
  return undefined;
}

function deriveG3Unit6(prompt: string): WorksheetVisual | undefined {
  const endMatch = prompt.match(/Start at (\d{1,2}):(\d{2}) and add (\d+) minutes/i);
  if (endMatch) {
    return {
      kind: 'g3-measurement-time',
      variant: 'elapsed-line',
      hour: Number(endMatch[1]),
      minute: Number(endMatch[2]),
      elapsedMinutes: Number(endMatch[3]),
    };
  }

  const durMatch = prompt.match(/From (\d{1,2}):(\d{2}) to (\d{1,2}):(\d{2}), how many minutes passed/i);
  if (durMatch) {
    return {
      kind: 'g3-measurement-time',
      variant: 'elapsed-line',
      hour: Number(durMatch[1]),
      minute: Number(durMatch[2]),
      endHour: Number(durMatch[3]),
      endMinute: Number(durMatch[4]),
    };
  }

  const lpMatch = prompt.match(/line plot of "([^"]+)"[^:]*:\s*([^.]+)\./i);
  if (lpMatch) {
    const title = lpMatch[1].trim();
    const rawTokens = lpMatch[2].split(',');
    const quarters: number[] = [];
    for (const tok of rawTokens) {
      const parsed = parseQuarterInchInput(tok.trim());
      if (parsed !== null && parsed >= 0 && parsed <= 20) {
        quarters.push(parsed);
      }
    }
    if (quarters.length > 0) {
      return {
        kind: 'g3-measurement-time',
        variant: 'line-plot',
        linePlotQuarters: quarters,
        linePlotLabel: title,
      };
    }
  }

  // Liquid volume / mass measurement stories (3.MD.A.2)
  const addMlMatch = prompt.match(/(\d+)\s*mL of water and you pour in (\d+)\s*mL/i);
  if (addMlMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'add',
      a: Number(addMlMatch[1]),
      b: Number(addMlMatch[2]),
    };
  }
  const addGMatch = prompt.match(/mass of (\d+)\s*g and a shell has a mass of (\d+)\s*g/i);
  if (addGMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'add',
      a: Number(addGMatch[1]),
      b: Number(addGMatch[2]),
    };
  }

  const subMlMatch = prompt.match(/starts with (\d+)\s*mL of juice\.\s*You pour out (\d+)\s*mL/i);
  if (subMlMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'sub',
      a: Number(subMlMatch[1]),
      b: Number(subMlMatch[2]),
    };
  }
  const subGMatch = prompt.match(/mass of (\d+)\s*g and a pear has a mass of (\d+)\s*g/i);
  if (subGMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'sub',
      a: Number(subGMatch[1]),
      b: Number(subGMatch[2]),
    };
  }

  const mulMeasMatch = prompt.match(/^(\d+)\s+(?:water jugs|backpacks) each (?:hold|have a mass of)\s+(\d+)\s*(L|kg)\b/i);
  if (mulMeasMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'groups',
      groups: Math.min(10, Math.max(1, Number(mulMeasMatch[1]))),
      size: Math.min(10, Math.max(1, Number(mulMeasMatch[2]))),
      itemLabel: mulMeasMatch[3],
    };
  }

  const divMeasMatch = prompt.match(/^(\d+)\s*(L|kg)\s+of\s+\w+\s+is\s+(?:poured|divided)\s+equally\s+into\s+(\d+)\s+/i);
  if (divMeasMatch) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'equal-share',
      factorA: Number(divMeasMatch[3]),
      factorB: 1,
      product: Number(divMeasMatch[1]),
      unknown: 'factorB',
      itemLabel: divMeasMatch[2],
    };
  }

  // Fallback for direct reading prompts
  const mlMatch = prompt.match(/(\d+)\s*mL\b/i);
  if (mlMatch) {
    const firstVal = Number(mlMatch[1]);
    const cap = Math.max(1000, Math.ceil((firstVal * 2) / 500) * 500);
    return {
      kind: 'g3-measurement-time',
      variant: 'beaker',
      measureValue: firstVal,
      measureMax: cap,
      unit: 'mL',
    };
  }

  const lMatch = prompt.match(/(\d+)\s*L\b/);
  if (lMatch) {
    const firstVal = Number(lMatch[1]);
    return {
      kind: 'g3-measurement-time',
      variant: 'beaker',
      measureValue: firstVal,
      measureMax: Math.max(10, firstVal),
      unit: 'L',
    };
  }

  const gMatch = prompt.match(/(\d+)\s*g\b/);
  if (gMatch) {
    const firstVal = Number(gMatch[1]);
    const maxG = Math.max(1000, Math.ceil((firstVal * 2) / 500) * 500);
    return {
      kind: 'g3-measurement-time',
      variant: 'scale',
      measureValue: firstVal,
      measureMax: maxG,
      unit: 'g',
    };
  }

  const kgMatch = prompt.match(/(\d+)\s*kg\b/i);
  if (kgMatch) {
    const firstVal = Number(kgMatch[1]);
    return {
      kind: 'g3-measurement-time',
      variant: 'scale',
      measureValue: firstVal,
      measureMax: Math.max(10, firstVal),
      unit: 'kg',
    };
  }
  return undefined;
}

function deriveG3Unit7(prompt: string): WorksheetVisual | undefined {
  // 3.G.A.1 quadrilateral MCQs: MUST NOT render a single-shape quad-classify polygon (anti-spoiler)
  if (/Which quadrilateral/i.test(prompt)) {
    return undefined;
  }

  const rectPerimMatch = prompt.match(
    /A rectangle is (\d+) cm long and (\d+) cm wide\. What is its perimeter/i
  );
  if (rectPerimMatch) {
    const l = Number(rectPerimMatch[1]);
    const w = Number(rectPerimMatch[2]);
    return {
      kind: 'g3-shapes-perimeter',
      variant: 'perimeter',
      shapeId: 'rectangle',
      sides: [l, w, l, w],
    };
  }

  const triMissingMatch = prompt.match(
    /A triangle has a perimeter of (\d+) cm and two sides measuring (\d+) cm and (\d+) cm/i
  );
  if (triMissingMatch) {
    const p = Number(triMissingMatch[1]);
    const s1 = Number(triMissingMatch[2]);
    const s2 = Number(triMissingMatch[3]);
    return {
      kind: 'g3-shapes-perimeter',
      variant: 'missing-side',
      shapeId: 'triangle',
      sides: [s1, s2, 1],
      missingIndex: 2,
      knownPerimeter: p,
    };
  }

  const sameAreaMatch = prompt.match(
    /Rectangle A is (\d+)\s*[×x]\s*(\d+) and Rectangle B is (\d+)\s*[×x]\s*(\d+)/i
  );
  if (sameAreaMatch) {
    return {
      kind: 'g3-shapes-perimeter',
      variant: 'same-area-perim',
      rows: Number(sameAreaMatch[1]),
      cols: Number(sameAreaMatch[2]),
      rowsB: Number(sameAreaMatch[3]),
      colsB: Number(sameAreaMatch[4]),
    };
  }
  return undefined;
}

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

  const classifyMatch = prompt.match(/An angle measures (\d+)°\.\s*Classify it/i);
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

  const symMatch = prompt.match(/How many lines of symmetry does a (.+?) have\?/i);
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

function parsePatternShownPoints(prompt: string): Array<{ x: number; y: number }> | null {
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

const SINGLE_TOPIC_VISUAL_DERIVERS: Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined> = {
  'g3-unit-1': deriveG3Unit1,
  'g3-unit-2': deriveG3Unit2,
  'g3-unit-3': deriveG3Unit3,
  'g3-unit-4': deriveG3Unit4,
  'g3-unit-5': deriveG3Unit5,
  'g3-unit-6': deriveG3Unit6,
  'g3-unit-7': deriveG3Unit7,
  'g4-unit-1': deriveG4Unit1,
  'g4-unit-2': deriveG4Unit2,
  'g4-unit-3': deriveG4Unit3,
  'g4-unit-4': deriveG4Unit4,
  'g4-unit-5': deriveG4Unit5,
  'g4-unit-6': deriveG4Unit6,
  'g4-unit-7': deriveG4Unit7,
  'unit-1': deriveUnit1,
  'unit-2': deriveUnit2,
  'unit-3': deriveUnit3,
  'unit-4': deriveUnit4,
  'unit-5': deriveUnit5,
  'unit-6': deriveUnit6,
  'unit-7': deriveUnit7,
};

export function deriveTopicPrintVisual(
  topic: ExitTicketTopic,
  prompt: string,
  standard?: string
): WorksheetVisual | undefined {
  const candidates = getCandidateTopics(topic, standard);
  for (const cand of candidates) {
    const visual = SINGLE_TOPIC_VISUAL_DERIVERS[cand](prompt);
    if (visual) return visual;
  }
  return undefined;
}

export function worksheetVisualToPdfWorkspace(visual: WorksheetVisual): PdfWorkspaceSpec | undefined {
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
      const cols = ['TTh', 'Th', 'H', 'T', 'O', '.', 't', 'h', 'th'];
      return {
        kind: 'place-value-table',
        columns: cols,
        seedRows: [mapDecimalToCols(visual.value, cols)],
      };
    }

    case 'decimals-place-value': {
      if (visual.variant === 'round') {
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
        const cols = ['O', '.', 't', 'h', 'th'];
        return {
          kind: 'place-value-table',
          columns: cols,
          seedRows: [
            mapDecimalToCols(visual.a, cols),
            mapDecimalToCols(visual.b ?? '', cols),
          ],
        };
      }
      const cols = ['H', 'T', 'O', '.', 't', 'h', 'th'];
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
      const namedCols = cols.map((c, idx) => {
        if (c === '.') return '.';
        if (dotIdx === -1) return ['TTh', 'Th', 'H', 'T', 'O'][5 - cols.length + idx] ?? 'D';
        if (idx < dotIdx) {
          const dist = dotIdx - 1 - idx;
          return ['O', 'T', 'H', 'Th', 'TTh'][dist] ?? 'W';
        }
        const fracDist = idx - dotIdx - 1;
        return ['t', 'h', 'th'][fracDist] ?? 'd';
      });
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

    case 'g3-equal-groups': {
      if (visual.variant === 'array') {
        const rows = Math.max(1, Math.min(20, visual.groups));
        const cols = Math.max(1, Math.min(20, visual.size));
        return {
          kind: 'unit-grid',
          cols,
          rows,
          rectW: cols,
          rectH: rows,
        };
      }
      const parts = Math.max(1, Math.min(16, visual.groups));
      return {
        kind: 'tape-diagram',
        parts,
        partLabel: String(visual.size),
        multiplier: parts,
      };
    }

    case 'g3-scaled-graphs':
      return {
        kind: 'scaled-graph',
        graphType: visual.graphType,
        scale: Math.max(1, Math.min(1000, visual.scale)),
        categories: visual.categories.slice(0, 8).map((c) => ({
          label: c.label.slice(0, 24) || 'Item',
          count: Math.max(0, Math.min(20, c.iconCount)),
        })),
      };

    case 'g3-area-multiplication': {
      const rows = Math.max(1, Math.min(20, visual.rows));
      const cols = Math.max(1, Math.min(20, visual.cols));
      if (visual.variant === 'distributive-split') {
        return {
          kind: 'unit-grid',
          cols,
          rows,
          rectW: Math.max(1, Math.min(cols, visual.splitLeftCols ?? Math.floor(cols / 2))),
          rectH: rows,
        };
      }
      if (visual.variant === 'l-shape') {
        return {
          kind: 'unit-grid',
          cols,
          rows,
          cutoutW: Math.max(0, Math.min(cols - 1, visual.cutCols ?? 1)),
          cutoutH: Math.max(0, Math.min(rows - 1, visual.cutRows ?? 1)),
        };
      }
      return {
        kind: 'unit-grid',
        cols,
        rows,
      };
    }

    case 'g3-add-sub-1000': {
      if (visual.variant === 'round-10' || visual.variant === 'round-100') {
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
      const bVal = visual.b ?? 0;
      const useThousands =
        visual.a >= 1000 || bVal >= 1000 || (visual.variant === 'add' && visual.a + bVal >= 1000);
      const cols = useThousands ? ['Th', 'H', 'T', 'O'] : ['H', 'T', 'O'];
      return {
        kind: 'place-value-table',
        columns: cols,
        seedRows: [
          mapWholeToCols(String(visual.a), cols),
          mapWholeToCols(String(bVal), cols),
        ],
      };
    }

    case 'g3-multiplication-division': {
      if (visual.variant === 'equal-share') {
        const parts = Math.max(1, Math.min(16, visual.factorA));
        return {
          kind: 'tape-diagram',
          parts,
          partLabel: '?',
          totalLabel: String(visual.product),
          multiplier: parts,
        };
      }
      if (visual.variant === 'equal-group') {
        return {
          kind: 'tape-diagram',
          parts: 1,
          partLabel: String(visual.factorB),
          totalLabel: String(visual.product),
        };
      }
      if (visual.unknown === 'product') {
        const parts = Math.max(1, Math.min(16, visual.factorA));
        return {
          kind: 'tape-diagram',
          parts,
          partLabel: String(visual.factorB),
          multiplier: parts,
        };
      }
      if (visual.unknown === 'factorB') {
        const parts = Math.max(1, Math.min(16, visual.factorA));
        return {
          kind: 'tape-diagram',
          parts,
          partLabel: '?',
          totalLabel: String(visual.product),
          multiplier: parts,
        };
      }
      return {
        kind: 'tape-diagram',
        parts: 1,
        partLabel: String(visual.factorB),
        totalLabel: String(visual.product),
      };
    }

    case 'g3-fractions-number-line': {
      const denA = Math.max(1, Math.min(24, visual.denA));
      if (visual.variant === 'number-line') {
        const maxWhole = visual.maxWhole ?? (visual.numA > denA ? Math.min(3, Math.ceil(visual.numA / denA)) : 1);
        return {
          kind: 'number-line',
          min: 0,
          max: maxWhole,
          stepDenom: denA,
          highlightTicks: [visual.numA / denA],
        };
      }
      const denB = Math.max(1, Math.min(24, visual.denB ?? denA * 2));
      const wholes = Math.max(
        1,
        visual.maxWhole ?? Math.min(3, Math.ceil(Math.max(visual.numA / denA, (visual.numB ?? 0) / denB)))
      );
      if (visual.variant === 'equiv-strips') {
        return {
          kind: 'fraction-bars',
          bars: [
            { total: Math.min(24, wholes * denA), shaded: Math.min(24, visual.numA), label: `${visual.numA}/${denA}` },
            {
              total: Math.min(24, wholes * denB),
              shaded: visual.numB !== undefined ? Math.min(24, visual.numB) : 0,
              label: visual.numB !== undefined ? `${visual.numB}/${denB}` : `?/${denB}`,
            },
          ],
        };
      }
      return {
        kind: 'fraction-bars',
        bars: [
          { total: Math.min(24, wholes * denA), shaded: Math.min(24, visual.numA), label: `${visual.numA}/${denA}` },
          { total: Math.min(24, wholes * denB), shaded: Math.min(24, visual.numB ?? 0), label: `${visual.numB ?? 0}/${denB}` },
        ],
      };
    }

    case 'g3-measurement-time': {
      if (visual.variant === 'clock') {
        const h = ((visual.hour ?? 12) % 12) || 12;
        const m = Math.max(0, Math.min(59, Math.round(visual.minute ?? 0)));
        return { kind: 'clock', hour: h, minute: m };
      }
      if (visual.variant === 'elapsed-line') {
        const startH = ((visual.hour ?? 3) % 12) || 12;
        const startM = Math.max(0, Math.min(59, Math.round(visual.minute ?? 0)));
        const startLabel = `${startH}:${String(startM).padStart(2, '0')}`;
        const endLabel =
          visual.endHour !== undefined
            ? `${((visual.endHour % 12) || 12)}:${String(Math.max(0, Math.min(59, Math.round(visual.endMinute ?? 0)))).padStart(2, '0')}`
            : '? : __';
        const midLabel = visual.elapsedMinutes !== undefined ? `+${visual.elapsedMinutes}m` : '? min';
        return {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepDenom: 1,
          tickLabels: [startLabel, '', '', '', '', midLabel, '', '', '', '', endLabel],
        };
      }
      if (visual.variant === 'ruler') {
        return {
          kind: 'ruler',
          maxInches: 5,
          quarterInches: Math.max(0, Math.min(20, visual.quarterInches ?? 6)),
        };
      }
      if (visual.variant === 'line-plot') {
        const rawQuarters = (visual.linePlotQuarters ?? []).filter((q) => Number.isFinite(q) && q >= 0 && q <= 20);
        let minWhole = 0;
        let maxWhole = 4;
        if (rawQuarters.length > 0) {
          minWhole = Math.max(0, Math.floor(Math.min(...rawQuarters) / 4));
          maxWhole = Math.min(5, Math.ceil(Math.max(...rawQuarters) / 4));
          if (maxWhole <= minWhole) {
            if (maxWhole < 5) maxWhole = minWhole + 1;
            else minWhole = Math.max(0, maxWhole - 1);
          }
        }
        const minQ = minWhole * 4;
        const maxQ = maxWhole * 4;
        const countMap = new Map<number, number>();
        for (const q of rawQuarters) {
          countMap.set(q, (countMap.get(q) ?? 0) + 1);
        }
        const labels: string[] = [];
        const counts: number[] = [];
        for (let q = minQ; q <= maxQ && labels.length < 24; q++) {
          labels.push(formatQuarterInches(q));
          counts.push(Math.min(15, countMap.get(q) ?? 0));
        }
        return { kind: 'line-plot', labels, counts };
      }
      if (visual.variant === 'beaker') {
        const unit: 'mL' | 'L' = visual.unit === 'L' ? 'L' : 'mL';
        const cap = Math.max(1, Math.min(100000, visual.measureMax ?? (unit === 'L' ? 10 : 1000)));
        const fill = Math.max(0, Math.min(cap, visual.measureValue ?? 0));
        return {
          kind: 'beaker',
          capacityMl: cap,
          fillMl: fill,
          ...(visual.secondValue !== undefined
            ? { secondFillMl: Math.max(0, Math.min(cap, visual.secondValue)) }
            : {}),
          unit,
          hideLabel: true,
        };
      }
      // scale
      const unit: 'g' | 'kg' = visual.unit === 'g' ? 'g' : 'kg';
      const maxKg = Math.max(1, Math.min(100000, visual.measureMax ?? (unit === 'kg' ? 10 : 1000)));
      const massKg = Math.max(0, Math.min(maxKg, visual.measureValue ?? 0));
      return {
        kind: 'scale',
        maxKg,
        massKg,
        ...(visual.secondValue !== undefined
          ? { secondMassKg: Math.max(0, Math.min(maxKg, visual.secondValue)) }
          : {}),
        unit,
        hideLabel: true,
      };
    }

    case 'g3-shapes-perimeter': {
      if (visual.variant === 'same-area-perim') {
        return {
          kind: 'shape-diagram',
          shapeType: 'polygon',
          gridCols: 12,
          gridRows: 8,
        };
      }
      if (visual.variant === 'quad-classify') {
        return {
          kind: 'shape-diagram',
          shapeType: 'polygon',
          shapeLabel: visual.shapeId,
        };
      }
      const sides = (visual.sides && visual.sides.length >= 3 ? visual.sides : [5, 3, 5, 3]).map((s) =>
        Math.max(1, Math.min(10000, s))
      );
      return {
        kind: 'shape-diagram',
        shapeType: visual.variant === 'missing-side' ? 'missing-side' : 'perimeter',
        sides: sides.slice(0, 12),
        ...(visual.missingIndex !== undefined ? { missingIndex: visual.missingIndex } : {}),
        ...(visual.knownPerimeter !== undefined ? { knownPerimeter: visual.knownPerimeter } : {}),
        ...(visual.shapeId ? { shapeLabel: visual.shapeId } : {}),
      };
    }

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
        shapeLabel: `Area = ${visual.number}`,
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
        return { kind: 'hundredths-grid' };
      }
      const cols = ['HTh', 'TTh', 'Th', 'H', 'T', 'O'];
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
      const resolvedLabel = (
        visual.shapeLabel ??
        matchedShape?.name ??
        visual.shapeId
      )?.slice(0, 48);
      const hintStr = `${resolvedLabel ?? ''} ${visual.shapeId ?? ''}`.toLowerCase();
      const sideCount =
        hintStr.includes('triangle') ||
        hintStr.includes('equilateral') ||
        hintStr.includes('isosceles') ||
        hintStr.includes('scalene')
          ? 3
          : hintStr.includes('pentagon')
            ? 5
            : hintStr.includes('hexagon')
              ? 6
              : hintStr.includes('octagon')
                ? 8
                : 4;
      return {
        kind: 'shape-diagram',
        shapeType: 'symmetry',
        sides: Array.from({ length: sideCount }, () => 1),
        ...(resolvedLabel ? { shapeLabel: resolvedLabel } : {}),
      };
    }
  }
}

export function deriveTopicPdfWorkspace(
  topic: ExitTicketTopic,
  prompt: string,
  standard?: string
): PdfWorkspaceSpec | undefined {
  // Handle 5.OA.B.3 pattern prompts exceeding 10: scale maxAxis (<= 20) for PDF vector output
  const candidates = getCandidateTopics(topic, standard);
  if (candidates.includes('unit-7')) {
    const patternPoints = parsePatternShownPoints(prompt);
    if (patternPoints) {
      const maxCoord = Math.max(...patternPoints.flatMap((p) => [p.x, p.y]));
      if (maxCoord > 10 && maxCoord <= 20) {
        return {
          kind: 'coordinate-plane',
          maxAxis: Math.min(20, Math.max(10, maxCoord + 2)),
          connectPolygon: false,
          points: patternPoints.slice(0, 16),
        };
      }
      if (maxCoord > 20) {
        return {
          kind: 'coordinate-plane',
          maxAxis: 10,
          connectPolygon: false,
          points: [],
        };
      }
    }
  }

  const visual = deriveTopicPrintVisual(topic, prompt, standard);
  if (!visual) return undefined;
  return worksheetVisualToPdfWorkspace(visual);
}
