import { articlePhrase, withIndefiniteArticle } from '../utils/grammar.ts';
import { ratCmp, ratFromMixedOrFrac } from './mathOracle.ts';

export interface WordProblemContext {
  scenario: string;
  cluePhrases: string[];
  clueReason: string;
  category: string;
  grade?: 0 | 1 | 2 | 3 | 4 | 5;
  standard?: string;
  requiredNumbers?: string[];
  operationSummary?: string;
}

export type WordProblemSpec =
  | { kind: 'box-division'; dividend: number; divisor: number }
  | { kind: 'whole-multiply'; a: number; b: number }
  | { kind: 'fractions-division'; sub: 'fair-share'; a: number; b: number }
  | { kind: 'fractions-division'; sub: 'whole-frac'; w: number; n: number; d: number }
  | { kind: 'fractions-ops'; sub: 'area'; aLabel: string; bLabel: string }
  | { kind: 'fractions-ops'; sub: 'scaling'; startValue: string; factorLabel: string }
  | { kind: 'fractions-ops'; sub: 'unit-div'; divKind: 'whole-by-unit' | 'unit-by-whole'; whole: number; unitDen: number }
  | { kind: 'powers-of-ten'; sub: 'exponents'; input: string; op: 'mul' | 'div'; exp: number; powerSymbol: string }
  | { kind: 'powers-of-ten'; sub: 'metric'; value: string; fromUnit: string; toUnit: string; op: 'mul' | 'div'; exp: number }
  | { kind: 'coordinate-plane'; sub: 'plot'; x: number; y: number }
  | { kind: 'coordinate-plane'; sub: 'shapes'; shapeName: string; missingLabel: string }
  | { kind: 'coordinate-plane'; sub: 'patterns'; ruleLabel: string; ruleX: string; ruleY: string }
  | { kind: 'volume'; l: number; w: number; h: number; isComposite?: boolean; secondLabel?: string }
  | { kind: 'decimals-add-sub'; op: 'add' | 'sub'; a: string; b: string }
  | { kind: 'decimals-multiply'; a: string; b: string }
  | { kind: 'decimals-divide'; dividend: string; divisor: string }
  | { kind: 'decimals-place-value'; sub: 'shift'; input: string; factorLabel: string; shift: number }
  | { kind: 'decimals-place-value'; sub: 'digit'; number: string; placeLabel: string }
  | { kind: 'decimals-place-value'; sub: 'compare'; a: string; b: string }
  | { kind: 'decimals-place-value'; sub: 'round'; value: string; targetLabel: string }
  | { kind: 'fractions-unlike'; op: 'add' | 'sub'; aLabel: string; bLabel: string }
  | { kind: 'g3-equal-groups'; groups: number; size: number; containerLabel?: string; itemLabel?: string }
  | {
      kind: 'g3-scaled-graphs';
      title: string;
      scale: 2 | 5 | 10;
      categoryLabel: string;
      iconCount: number;
      unitWord: string;
    }
  | { kind: 'g3-area-multiplication'; sub: 'tiling'; rows: number; cols: number }
  | { kind: 'g3-area-multiplication'; sub: 'distributive'; rows: number; cols: number; splitCol: number }
  | {
      kind: 'g3-area-multiplication';
      sub: 'composite';
      outerRows: number;
      outerCols: number;
      cutRows: number;
      cutCols: number;
    }
  | { kind: 'g3-add-sub-1000'; sub: 'round'; value: number; nearest: 10 | 100 }
  | { kind: 'g3-add-sub-1000'; sub: 'add'; a: number; b: number }
  | { kind: 'g3-add-sub-1000'; sub: 'sub'; a: number; b: number }
  | {
      kind: 'g3-multiplication-division';
      sub: 'fact-family' | 'share' | 'group' | 'unknown-factor';
      total?: number;
      knownA?: number;
      knownB?: number;
      unknownRole?: 'product' | 'factorA' | 'factorB';
    }
  | { kind: 'g3-fractions-number-line'; sub: 'number-line'; num: number; den: number }
  | { kind: 'g3-fractions-number-line'; sub: 'equivalence'; numA: number; denA: number; denB: number }
  | { kind: 'g3-fractions-number-line'; sub: 'compare'; aLabel: string; bLabel: string }
  | { kind: 'g3-measurement-time'; sub: 'time'; startLabel: string; elapsedMinutes: number }
  | { kind: 'g3-measurement-time'; sub: 'ruler-plot'; measureLabel: string }
  | { kind: 'g3-measurement-time'; sub: 'volume-mass'; value: number; unit: string; secondValue?: number }
  | { kind: 'g3-shapes-perimeter'; sub: 'classify'; shapeName: string }
  | { kind: 'g3-shapes-perimeter'; sub: 'perimeter'; shapeName: string; sidesLabel: string }
  | {
      kind: 'g3-shapes-perimeter';
      sub: 'missing-side';
      shapeName: string;
      knownPerimeter: number;
      knownSidesLabel: string;
    }
  | { kind: 'g3-shapes-perimeter'; sub: 'area-perim'; rectALabel: string; rectBLabel: string }
  | { kind: 'g4-factors-multiples'; sub: 'factors'; target: number }
  | { kind: 'g4-factors-multiples'; sub: 'prime'; value: number }
  | { kind: 'g4-factors-multiples'; sub: 'multiples'; a: number; b?: number }
  | { kind: 'g4-fraction-equivalence'; sub: 'equivalent'; num: number; den: number; targetDen: number }
  | { kind: 'g4-fraction-equivalence'; sub: 'benchmarks'; num: number; den: number }
  | { kind: 'g4-fraction-equivalence'; sub: 'compare'; aLabel: string; bLabel: string }
  | { kind: 'g4-fraction-operations'; sub: 'add-sub'; op: 'add' | 'sub'; aLabel: string; bLabel: string }
  | { kind: 'g4-fraction-operations'; sub: 'mixed'; op: 'add' | 'sub'; aLabel: string; bLabel: string }
  | { kind: 'g4-fraction-operations'; sub: 'whole-times'; k: number; fracLabel: string }
  | { kind: 'g4-place-value-decimals'; sub: 'place-value'; value: number }
  | { kind: 'g4-place-value-decimals'; sub: 'round-whole'; value: number; roundTo: number }
  | {
      kind: 'g4-place-value-decimals';
      sub: 'decimals';
      tenthsOrA: string;
      hundredthsOrB: string;
      decKind: 'add' | 'compare';
    }
  | {
      kind: 'g4-comparison-measurement';
      sub: 'times-as-many';
      base?: number;
      times?: number;
      total?: number;
      unknown?: 'total' | 'times' | 'base';
    }
  | {
      kind: 'g4-comparison-measurement';
      sub: 'conversion';
      major: number;
      fromUnit: string;
      toUnit: string;
      minor?: number;
    }
  | { kind: 'g4-multi-digit-ops'; sub: 'multiply'; a: number; b: number }
  | { kind: 'g4-multi-digit-ops'; sub: 'divide'; dividend: number; divisor: number }
  | { kind: 'g4-angles-shapes'; sub: 'protractor'; deg: number }
  | {
      kind: 'g4-angles-shapes';
      sub: 'angle-sums';
      partA: number;
      partB: number;
      total: number;
      unknown?: 'total' | 'partA' | 'partB';
    }
  | { kind: 'g4-angles-shapes'; sub: 'shapes-symmetry'; shapeName: string }
  | { kind: 'g1-add-sub-data'; sub: 'within-10'; op: 'add' | 'sub'; a: number; b: number }
  | { kind: 'g1-add-sub-data'; sub: 'data'; title: string; catA: string; countA: number; catB: string; countB: number }
  | { kind: 'g1-story-problems'; sub: 'bond'; bondKind: 'put-together' | 'take-apart' | 'unknown-addend' | 'three-addends'; a: number; b: number; c?: number }
  | { kind: 'g1-story-problems'; sub: 'balance'; leftText: string; rightText: string }
  | { kind: 'g1-within-20'; op: 'add' | 'sub' | 'missing-addend'; a: number; b: number }
  | { kind: 'g1-numbers-to-99'; sub: 'tens-ones' | 'chart-120' | 'compare'; a: number; b?: number }
  | { kind: 'g1-adding-within-100'; sub: 'add-tens' | 'sub-tens' | 'make-new-ten' | 'ten-more-less'; a: number; b: number }
  | { kind: 'g1-length-measurement'; sub: 'order-three' | 'unit-cubes'; lenA: number; lenB?: number; lenC?: number; itemLabel?: string }
  | { kind: 'g1-geometry-time'; sub: 'shapes' | 'shares' | 'time'; label: string; valueA: number; valueB?: number }
  | { kind: 'g2-add-sub-data'; sub: 'within-20'; op: 'add' | 'sub' | 'missing-addend'; a: number; b: number }
  | { kind: 'g2-add-sub-data'; sub: 'graph'; title: string; catA: string; countA: number; catB: string; countB: number }
  | { kind: 'g2-add-sub-100'; op: 'add' | 'sub'; a: number; b: number }
  | { kind: 'g2-measuring-length'; sub: 'measure' | 'compare'; unit: 'in' | 'cm'; lenA: number; lenB?: number; itemLabel?: string }
  | { kind: 'g2-number-line-ops'; op: 'add' | 'sub'; start: number; change: number; missingJump?: boolean }
  | { kind: 'g2-numbers-to-1000'; sub: 'place-value' | 'skip-count' | 'compare'; a: number; b?: number; step?: 5 | 10 | 100 }
  | { kind: 'g2-geometry-time-money'; sub: 'time' | 'money' | 'shares'; label: string; valueA: number; valueB?: number }
  | { kind: 'g2-add-sub-1000-arrays'; sub: 'add-sub-1000' | 'odd-even' | 'arrays'; op?: 'add' | 'sub'; a: number; b?: number }
  | { kind: 'gk-counting-10'; sub: 'count' | 'count-forward'; count: number; start?: number; itemWord?: string }
  | { kind: 'gk-compare-numbers'; sub: 'compare-groups' | 'compare-numerals'; a: number; b: number; itemA?: string; itemB?: string }
  | { kind: 'gk-flat-shapes'; sub: 'identify' | 'position'; shapeName: string; sides: number; positionWord?: string }
  | { kind: 'gk-add-sub-stories'; op: 'add' | 'sub'; a: number; b: number; itemWord?: string }
  | { kind: 'gk-make-10'; sub: 'make-10' | 'decompose'; whole: number; partA: number }
  | { kind: 'gk-teen-numbers'; sub: 'compose' | 'missing-ones' | 'count-to-20'; ones: number; count?: number }
  | { kind: 'gk-solid-shapes-measure'; sub: 'solid-shape' | 'compare-measure' | 'sort-count'; labelA: string; countA?: number; attribute?: string };

const SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵'];
const NUMBER_TOKEN_REGEX = /^[\d,./()-]{1,20}$/;

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

function pluralize(valStr: string, singular: string, plural: string): string {
  const trimmed = valStr.trim();
  if (trimmed === '1') return singular;
  const fracMatch = /^(\d+)\/(\d+)$/.exec(trimmed);
  if (fracMatch) {
    const n = Number.parseInt(fracMatch[1], 10);
    const d = Number.parseInt(fracMatch[2], 10);
    if (d > 0 && n <= d) return singular;
  }
  return plural;
}

function singularizeUnit(label: string): string {
  const trimmed = label.trim();
  if (trimmed.toLowerCase() === 'boxes') return trimmed.slice(0, -2);
  if (trimmed.length > 1 && trimmed.endsWith('s')) return trimmed.slice(0, -1);
  return trimmed;
}

function pluralizeNoun(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return trimmed;
  if (trimmed.toLowerCase() === 'box') return `${trimmed}es`;
  if (trimmed.endsWith('s')) return trimmed;
  return `${trimmed}s`;
}

function denominatorPluralWord(den: number): string {
  const map: Record<number, string> = {
    2: 'halves',
    3: 'thirds',
    4: 'fourths',
    5: 'fifths',
    6: 'sixths',
    7: 'sevenths',
    8: 'eighths',
    9: 'ninths',
    10: 'tenths',
    11: 'elevenths',
    12: 'twelfths',
  };
  return map[den] ?? `${den}ths`;
}

function orderSubNumbers(a: number, b: number): [number, number] {
  return a >= b ? [a, b] : [b, a];
}

function orderSubLabels(aLabel: string, bLabel: string): [string, string] {
  const ra = ratFromMixedOrFrac(aLabel);
  const rb = ratFromMixedOrFrac(bLabel);
  if (ra && rb && ratCmp(ra, rb) < 0) {
    return [bLabel, aLabel];
  }
  return [aLabel, bLabel];
}

function getConversionDomain(unit: string): 'length' | 'mass' | 'capacity' | 'time' {
  const u = unit.trim().toLowerCase();
  if (u === 'kg' || u === 'g' || u === 'lb' || u === 'lbs' || u === 'oz') return 'mass';
  if (u === 'l' || u === 'ml' || u === 'gal' || u === 'qt' || u === 'pt' || u === 'cup') return 'capacity';
  if (u === 'hr' || u === 'min' || u === 'sec') return 'time';
  return 'length';
}

function powerValueStr(exp: number): string {
  const e = Math.max(0, Math.min(5, Math.round(exp)));
  return (10 ** e).toLocaleString('en-US');
}

function uniqueTokens(tokens: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tokens) {
    const trimmed = raw.trim();
    if (!trimmed || !NUMBER_TOKEN_REGEX.test(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function extractNumberTokens(text: string): string[] {
  const matches = text.match(/\d+\/\d+|\d+(?:,\d{3})*(?:\.\d+)?/g) ?? [];
  return uniqueTokens(matches);
}

function clampSummary(text: string): string {
  const trimmed = text.trim();
  return trimmed.length <= 160 ? trimmed : trimmed.slice(0, 160);
}

export function buildWordProblem(spec: WordProblemSpec): WordProblemContext {
  switch (spec.kind) {
    case 'box-division': {
      const a = fmtInt(spec.dividend);
      const b = fmtInt(spec.divisor);
      const isExact = spec.dividend % spec.divisor === 0;
      if (isExact) {
        const bookWordA = pluralize(String(spec.dividend), 'book', 'books');
        const bookWordB = pluralize(String(spec.divisor), 'book', 'books');
        return {
          category: 'Equal Groups',
          grade: 5,
          standard: '5.NBT.B.6',
          operationSummary: clampSummary(`${a} ÷ ${b}`),
          requiredNumbers: uniqueTokens([a, b]),
          scenario: `A school library is packing ${a} ${bookWordA} into crates. Each crate holds ${b} ${bookWordB}. How many full crates can they pack?`,
          cluePhrases: [`${a} ${bookWordA}`, `Each crate holds ${b} ${bookWordB}`, 'How many full crates'],
          clueReason: `Splitting ${a} total items into equal groups of ${b} means divide: ${a} ÷ ${b}.`,
        };
      }
      const meterWord = pluralize(String(spec.dividend), 'meter', 'meters');
      const tableWord = pluralize(String(spec.divisor), 'art table', 'art tables');
      return {
        category: 'Equal Sharing',
        grade: 5,
        standard: '5.NBT.B.6',
        operationSummary: clampSummary(`${a} ÷ ${b} with remainder as a fraction`),
        requiredNumbers: uniqueTokens([a, b]),
        scenario: `A school makerspace has ${a} ${meterWord} of craft ribbon to share equally among ${b} ${tableWord}. How many meters of ribbon does each table get? Write any leftover as a fraction of a meter.`,
        cluePhrases: [`${a} ${meterWord} of craft ribbon`, `share equally among ${b} ${tableWord}`, 'fraction of a meter'],
        clueReason: `Sharing ${a} ${meterWord} equally among ${b} tables means divide: ${a} ÷ ${b}. Write the leftover remainder over the divisor (${b}) as a fraction.`,
      };
    }

    case 'whole-multiply': {
      const a = fmtInt(spec.a);
      const b = fmtInt(spec.b);
      const rowWord = pluralize(String(spec.b), 'row', 'rows');
      const seedlingWord = pluralize(String(spec.a), 'seedling', 'seedlings');
      return {
        category: 'Arrays & Area',
        grade: 5,
        standard: '5.NBT.B.5',
        operationSummary: clampSummary(`${b} × ${a}`),
        requiredNumbers: uniqueTokens([b, a]),
        scenario: `A community garden has ${b} ${rowWord} of planters with ${a} ${seedlingWord} in each row. How many seedlings are planted in all?`,
        cluePhrases: [`${b} ${rowWord}`, `${a} ${seedlingWord} in each row`, 'in all'],
        clueReason: `Equal rows × items in each row gives the total: ${b} × ${a} = ${a} × ${b}.`,
      };
    }

    case 'fractions-division': {
      if (spec.sub === 'fair-share') {
        const subLabel = spec.a === 1 ? '1 giant sub sandwich' : `${spec.a} giant sub sandwiches`;
        const verb = spec.a === 1 ? 'is' : 'are';
        const teammateWord = pluralize(String(spec.b), 'teammate', 'teammates');
        return {
          category: 'Fair Share',
          grade: 5,
          standard: '5.NF.B.3',
          operationSummary: clampSummary(`${spec.a} ÷ ${spec.b}`),
          requiredNumbers: uniqueTokens([String(spec.a), String(spec.b)]),
          scenario: `${subLabel} ${verb} shared equally among ${spec.b} ${teammateWord} after soccer practice. How much sandwich does each teammate get?`,
          cluePhrases: [subLabel, `shared equally among ${spec.b} ${teammateWord}`, 'each teammate get'],
          clueReason: `Sharing ${spec.a} whole${spec.a === 1 ? '' : 's'} equally among ${spec.b} people equals ${spec.a} ÷ ${spec.b} = ${spec.a}/${spec.b}.`,
        };
      }
      const batchLabel = spec.w === 1 ? '1 batch' : `${spec.w} batches`;
      const groupLabel = spec.w === 1 ? '1 equal group' : `${spec.w} equal groups`;
      const cupPerBatch = pluralize(`${spec.n}/${spec.d}`, 'cup', 'cups');
      return {
        category: 'Repeated Groups',
        grade: 5,
        standard: '5.NF.B.4',
        operationSummary: clampSummary(`${spec.w} × ${spec.n}/${spec.d}`),
        requiredNumbers: uniqueTokens([`${spec.n}/${spec.d}`, String(spec.w)]),
        scenario: `Each batch of trail mix uses ${spec.n}/${spec.d} ${cupPerBatch} of dried mango. A camper makes ${batchLabel} for a weekend hike. How many cups of dried mango are needed altogether?`,
        cluePhrases: [`Each batch`, `${spec.n}/${spec.d} ${cupPerBatch}`, batchLabel, 'altogether'],
        clueReason: `${groupLabel} of ${spec.n}/${spec.d} means multiply: ${spec.w} × ${spec.n}/${spec.d}.`,
      };
    }

    case 'fractions-ops': {
      if (spec.sub === 'area') {
        const yardA = pluralize(spec.aLabel, 'yard', 'yards');
        const yardB = pluralize(spec.bLabel, 'yard', 'yards');
        return {
          category: 'Fractional Area',
          grade: 5,
          standard: '5.NF.B.4',
          operationSummary: clampSummary(`${spec.aLabel} × ${spec.bLabel}`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(spec.aLabel),
            ...extractNumberTokens(spec.bLabel),
          ]),
          scenario: `A rectangular painting canvas is ${spec.aLabel} ${yardA} wide and ${spec.bLabel} ${yardB} tall. What is the area of the canvas in square yards?`,
          cluePhrases: [`${spec.aLabel} ${yardA} wide`, `${spec.bLabel} ${yardB} tall`, 'area'],
          clueReason: `Area of a rectangle = width × height, so multiply ${spec.aLabel} × ${spec.bLabel}.`,
        };
      }
      if (spec.sub === 'scaling') {
        const mileWord = pluralize(spec.startValue, 'mile', 'miles');
        return {
          category: 'Scaling & Comparison',
          grade: 5,
          standard: '5.NF.B.5',
          operationSummary: clampSummary(`Compare ${spec.startValue} × ${spec.factorLabel} to ${spec.startValue}`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(spec.startValue),
            ...extractNumberTokens(spec.factorLabel),
          ]),
          scenario: `A bike trail is ${spec.startValue} ${mileWord} long. Maya plans to ride ${spec.factorLabel} of the trail today. Without calculating, is her ride shorter than, equal to, or longer than ${spec.startValue} ${mileWord}?`,
          cluePhrases: [`${spec.startValue} ${mileWord}`, `${spec.factorLabel} of the trail`, 'shorter than, equal to, or longer than'],
          clueReason: `Multiplying ${spec.startValue} by a fraction less than 1 shrinks it, equal to 1 keeps it the same, and greater than 1 stretches it.`,
        };
      }
      if (spec.divKind === 'whole-by-unit') {
        const cupWord = pluralize(String(spec.whole), 'cup', 'cups');
        return {
          category: 'Measuring Pieces',
          grade: 5,
          standard: '5.NF.B.7',
          operationSummary: clampSummary(`${spec.whole} ÷ 1/${spec.unitDen}`),
          requiredNumbers: uniqueTokens([String(spec.whole), `1/${spec.unitDen}`]),
          scenario: `A baker has ${spec.whole} ${cupWord} of frosting and puts 1/${spec.unitDen} cup on every cupcake. How many cupcakes can the baker frost?`,
          cluePhrases: [`${spec.whole} ${cupWord}`, `1/${spec.unitDen} cup on every cupcake`, 'How many cupcakes'],
          clueReason: `Finding how many 1/${spec.unitDen} scoops fit inside ${spec.whole} ${cupWord} means divide: ${spec.whole} ÷ 1/${spec.unitDen}.`,
        };
      }
      const siblingPhrase = spec.whole === 1 ? '1 sibling shares' : `${spec.whole} siblings share`;
      return {
        category: 'Sharing a Fraction',
        grade: 5,
        standard: '5.NF.B.7',
        operationSummary: clampSummary(`1/${spec.unitDen} ÷ ${spec.whole}`),
        requiredNumbers: uniqueTokens([`1/${spec.unitDen}`, String(spec.whole)]),
        scenario: `Only 1/${spec.unitDen} of a pan of cornbread is left. ${siblingPhrase} that leftover piece equally. What fraction of the whole pan does each sibling get?`,
        cluePhrases: [`1/${spec.unitDen} of a pan`, siblingPhrase, 'equally'],
        clueReason: `Sharing 1/${spec.unitDen} equally among ${spec.whole} people means divide: 1/${spec.unitDen} ÷ ${spec.whole}.`,
      };
    }

    case 'powers-of-ten': {
      if (spec.sub === 'exponents') {
        const clampedExp = Math.max(0, Math.min(5, Math.round(spec.exp)));
        const expVal = powerValueStr(clampedExp);
        if (spec.op === 'mul') {
          return {
            category: 'Place-Value Scaling',
            grade: 5,
            standard: '5.NBT.A.2',
            operationSummary: clampSummary(`${spec.input} × ${spec.powerSymbol} (${expVal})`),
            requiredNumbers: uniqueTokens([spec.input, expVal]),
            scenario: `A science museum display enlarges ${withIndefiniteArticle(spec.input)} ${spec.input} millimeter fossil model by a factor of ${spec.powerSymbol} (${expVal}). How many millimeters long is the enlarged model?`,
            cluePhrases: [`${spec.input} millimeter`, `enlarges`, `factor of ${spec.powerSymbol}`],
            clueReason: `Enlarging by ${spec.powerSymbol} means multiply by 10${SUPERSCRIPTS[clampedExp]} (${expVal}) — shift every digit ${clampedExp} place${clampedExp === 1 ? '' : 's'} LEFT.`,
          };
        }
        const gramWord = pluralize(spec.input, 'gram', 'grams');
        const trayWord = pluralize(expVal, 'tray', 'trays');
        return {
          category: 'Place-Value Scaling',
          grade: 5,
          standard: '5.NBT.A.2',
          operationSummary: clampSummary(`${spec.input} ÷ ${spec.powerSymbol} (${expVal})`),
          requiredNumbers: uniqueTokens([spec.input, expVal]),
          scenario: `A robotics club splits ${spec.input} ${gramWord} of clay evenly among ${spec.powerSymbol} (${expVal}) tiny test ${trayWord}. How many grams go in each tray?`,
          cluePhrases: [`${spec.input} ${gramWord}`, `splits`, `evenly among ${spec.powerSymbol}`],
          clueReason: `Splitting evenly into ${spec.powerSymbol} (${expVal}) groups means divide — shift every digit ${clampedExp} place${clampedExp === 1 ? '' : 's'} RIGHT.`,
        };
      }
      const clampedExp = Math.max(0, Math.min(5, Math.round(spec.exp)));
      const actionWord = spec.op === 'mul' ? 'bigger to smaller' : 'smaller to larger';
      const domain = getConversionDomain(spec.fromUnit);
      const metricScenario =
        domain === 'mass'
          ? `In science lab, Elena weighs a rock sample at ${spec.value} ${spec.fromUnit}. Her lab sheet needs it converted into ${spec.toUnit}. How many ${spec.toUnit} is that?`
          : domain === 'capacity'
            ? `In science lab, Elena measures ${spec.value} ${spec.fromUnit} of water in a beaker. Her lab sheet needs it converted into ${spec.toUnit}. How many ${spec.toUnit} is that?`
            : `During track practice, Elena records a distance of ${spec.value} ${spec.fromUnit}. Her coach needs it converted into ${spec.toUnit}. How many ${spec.toUnit} is that?`;
      return {
        category: 'Metric Conversion',
        grade: 5,
        standard: '5.MD.A.1',
        operationSummary: clampSummary(`Convert ${spec.value} ${spec.fromUnit} to ${spec.toUnit}`),
        requiredNumbers: uniqueTokens([spec.value]),
        scenario: metricScenario,
        cluePhrases: [`${spec.value} ${spec.fromUnit}`, `converted into ${spec.toUnit}`],
        clueReason: `Converting ${actionWord} units (${spec.fromUnit} → ${spec.toUnit}) uses ${spec.op === 'mul' ? '×' : '÷'} 10${SUPERSCRIPTS[clampedExp]} (${powerValueStr(clampedExp)}).`,
      };
    }

    case 'coordinate-plane': {
      if (spec.sub === 'plot') {
        return {
          category: 'Map Navigation',
          grade: 5,
          standard: '5.G.A.1',
          operationSummary: clampSummary(`Plot ordered pair (${spec.x}, ${spec.y})`),
          requiredNumbers: uniqueTokens([String(spec.x), String(spec.y)]),
          scenario: `On a neighborhood park map, the entrance is at (0, 0). The new splash pad is located at (${spec.x}, ${spec.y}). Start at the entrance and plot where the splash pad goes.`,
          cluePhrases: [`entrance is at (0, 0)`, `(${spec.x}, ${spec.y})`],
          clueReason: `Always move RIGHT ${spec.x} units along the x-axis first, then UP ${spec.y} units along the y-axis.`,
        };
      }
      if (spec.sub === 'shapes') {
        return {
          category: 'Park Design',
          grade: 5,
          standard: '5.G.A.2',
          operationSummary: clampSummary(`Locate vertex ${spec.missingLabel} of ${articlePhrase(spec.shapeName.toLowerCase())}`),
          requiredNumbers: [],
          scenario: `An architect is laying out ${withIndefiniteArticle(spec.shapeName)} ${spec.shapeName.toLowerCase()}-shaped flower bed on a coordinate grid, and marker ${spec.missingLabel} got lost. Use the other corners to find the exact spot for vertex ${spec.missingLabel}.`,
          cluePhrases: [`${spec.shapeName.toLowerCase()}-shaped`, `vertex ${spec.missingLabel}`],
          clueReason: `Use the opposite/matching side lengths and alignment of the ${spec.shapeName.toLowerCase()} to locate corner ${spec.missingLabel}.`,
        };
      }
      const scenario = `A plant grows across days following the coordinate pattern "${spec.ruleLabel}" (x rule: ${spec.ruleX}; y rule: ${spec.ruleY}). Predict the next ordered pair on the graph!`;
      return {
        category: 'Growing Patterns',
        grade: 5,
        standard: '5.OA.B.3',
        operationSummary: clampSummary(`Pattern ${spec.ruleLabel} (x: ${spec.ruleX}; y: ${spec.ruleY})`),
        requiredNumbers: extractNumberTokens(scenario),
        scenario,
        cluePhrases: [`"${spec.ruleLabel}"`, `x rule: ${spec.ruleX}`, `y rule: ${spec.ruleY}`],
        clueReason: `Apply the x rule to the last x-value and the y rule to the last y-value to find the next (x, y) point.`,
      };
    }

    case 'volume': {
      const dims = `${spec.l} × ${spec.w} × ${spec.h}`;
      if (spec.isComposite && spec.secondLabel) {
        return {
          category: 'Shipping & Packing',
          grade: 5,
          standard: '5.MD.C.5',
          operationSummary: clampSummary(`Composite volume: (${dims}) + (${spec.secondLabel})`),
          requiredNumbers: uniqueTokens([
            String(spec.l),
            String(spec.w),
            String(spec.h),
            ...extractNumberTokens(spec.secondLabel),
          ]),
          scenario: `A museum builder glues two block displays together: Prism A (${dims}) and Prism B (${spec.secondLabel}). How many 1-unit cubes fit inside the entire composite display?`,
          cluePhrases: [`Prism A (${dims})`, `Prism B (${spec.secondLabel})`, 'entire composite display'],
          clueReason: `Find the volume of each rectangular prism separately, then ADD them together.`,
        };
      }
      const unitL = pluralize(String(spec.l), 'unit', 'units');
      const unitW = pluralize(String(spec.w), 'unit', 'units');
      const unitH = pluralize(String(spec.h), 'unit', 'units');
      return {
        category: 'Packing Unit Cubes',
        grade: 5,
        standard: '5.MD.C.5',
        operationSummary: clampSummary(`Volume: ${dims}`),
        requiredNumbers: uniqueTokens([String(spec.l), String(spec.w), String(spec.h)]),
        scenario: `A toy maker fills a rectangular box that is ${spec.l} ${unitL} long, ${spec.w} ${unitW} wide, and ${spec.h} ${unitH} tall with 1-unit wooden cubes. How many cubes fill the box completely?`,
        cluePhrases: [`${spec.l} ${unitL} long`, `${spec.w} ${unitW} wide`, `${spec.h} ${unitH} tall`, 'How many cubes'],
        clueReason: `Multiply length × width × height (${dims}) to find the total volume in cubic units.`,
      };
    }

    case 'decimals-add-sub': {
      const decPlaces = (s: string) => (s.includes('.') ? s.split('.')[1].length : 0);
      const maxPlaces = Math.max(decPlaces(spec.a), decPlaces(spec.b));
      if (spec.op === 'add') {
        if (maxPlaces === 2) {
          const fmtMoney = (s: string) => {
            const [w, f = ''] = s.split('.');
            return `${w}.${f.padEnd(2, '0')}`;
          };
          const ma = fmtMoney(spec.a);
          const mb = fmtMoney(spec.b);
          return {
            category: 'Shopping',
            grade: 5,
            standard: '5.NBT.B.7',
            operationSummary: clampSummary(`${ma} + ${mb}`),
            requiredNumbers: uniqueTokens([ma, mb]),
            scenario: `Jordan buys a sketchbook for $${ma} and colored pencils for $${mb}. How much does Jordan spend in total?`,
            cluePhrases: [`$${ma}`, `$${mb}`, 'in total'],
            clueReason: `Line up the decimal points and ADD to find the total cost.`,
          };
        }
        const kmA = pluralize(spec.a, 'kilometer', 'kilometers');
        const kmB = pluralize(spec.b, 'kilometer', 'kilometers');
        return {
          category: 'Length & Measurement',
          grade: 5,
          standard: '5.NBT.B.7',
          operationSummary: clampSummary(`${spec.a} + ${spec.b}`),
          requiredNumbers: uniqueTokens([spec.a, spec.b]),
          scenario: `A hiker walks ${spec.a} ${kmA} before lunch and ${spec.b} ${kmB} after lunch. How many kilometers does the hiker walk in total?`,
          cluePhrases: [`${spec.a} ${kmA}`, `${spec.b} ${kmB}`, 'in total'],
          clueReason: `Line up the decimal points and ADD to find the total distance.`,
        };
      }
      const [subA, subB] = orderSubLabels(spec.a, spec.b);
      const literA = pluralize(subA, 'liter', 'liters');
      const literB = pluralize(subB, 'liter', 'liters');
      const numA = Number.parseFloat(subA);
      const isBottle = Number.isFinite(numA) && numA <= 2.5;
      const containerFull = isBottle ? 'water bottle' : 'water jug';
      const containerShort = isBottle ? 'bottle' : 'jug';
      return {
        category: 'Capacity & Measurement',
        grade: 5,
        standard: '5.NBT.B.7',
        operationSummary: clampSummary(`${subA} - ${subB}`),
        requiredNumbers: uniqueTokens([subA, subB]),
        scenario: `${articlePhrase(containerFull, true)} held ${subA} ${literA} before lunch. Students drank ${subB} ${literB}. How many liters remain in the ${containerShort}?`,
        cluePhrases: [`${subA} ${literA}`, `drank ${subB} ${literB}`, 'remain'],
        clueReason: `Line up the decimal points (add placeholder zeros if needed) and SUBTRACT to find what remains.`,
      };
    }

    case 'decimals-multiply': {
      const mA = pluralize(spec.a, 'meter', 'meters');
      const mB = pluralize(spec.b, 'meter', 'meters');
      return {
        category: 'Area & Measurement',
        grade: 5,
        standard: '5.NBT.B.7',
        operationSummary: clampSummary(`${spec.a} × ${spec.b}`),
        requiredNumbers: uniqueTokens([spec.a, spec.b]),
        scenario: `A craft tile measures ${spec.a} ${mA} wide by ${spec.b} ${mB} long. What is the area of the tile in square meters?`,
        cluePhrases: [`${spec.a} ${mA} wide`, `${spec.b} ${mB} long`, 'area'],
        clueReason: `Multiply width × length (${spec.a} × ${spec.b}) and place the decimal using total decimal places.`,
      };
    }

    case 'decimals-divide': {
      const isWholeDivisor = !spec.divisor.includes('.');
      if (isWholeDivisor) {
        const literWord = pluralize(spec.dividend, 'liter', 'liters');
        const bowlWord = pluralize(spec.divisor, 'bowl', 'bowls');
        return {
          category: 'Equal Sharing',
          grade: 5,
          standard: '5.NBT.B.7',
          operationSummary: clampSummary(`${spec.dividend} ÷ ${spec.divisor}`),
          requiredNumbers: uniqueTokens([spec.dividend, spec.divisor]),
          scenario: `A chef has ${spec.dividend} ${literWord} of soup to pour equally into ${spec.divisor} ${bowlWord}. How many liters of soup go into each bowl?`,
          cluePhrases: [`${spec.dividend} ${literWord}`, `${spec.divisor} ${bowlWord}`, 'equally'],
          clueReason: `Sharing ${spec.dividend} ${literWord} equally among ${spec.divisor} ${bowlWord} means divide: ${spec.dividend} ÷ ${spec.divisor}.`,
        };
      }
      const meterWord = pluralize(spec.dividend, 'meter', 'meters');
      return {
        category: 'Equal Groups',
        grade: 5,
        standard: '5.NBT.B.7',
        operationSummary: clampSummary(`${spec.dividend} ÷ ${spec.divisor}`),
        requiredNumbers: uniqueTokens([spec.dividend, spec.divisor]),
        scenario: `A roll of copper wire is ${spec.dividend} ${meterWord} long. How many ${spec.divisor}-meter pieces can be cut from the roll?`,
        cluePhrases: [`${spec.dividend} ${meterWord} long`, `${spec.divisor}-meter pieces`],
        clueReason: `Finding how many ${spec.divisor}-meter groups fit inside ${spec.dividend} ${meterWord} means divide: ${spec.dividend} ÷ ${spec.divisor}.`,
      };
    }

    case 'decimals-place-value': {
      if (spec.sub === 'shift') {
        const mag = spec.shift === 0 ? '1' : powerValueStr(Math.abs(spec.shift));
        if (spec.shift > 0) {
          const meterWord = pluralize(spec.input, 'meter', 'meters');
          return {
            category: 'Decimal Place-Value Shift',
            grade: 5,
            standard: '5.NBT.A.1',
            operationSummary: clampSummary(`${spec.input} ${spec.factorLabel}`),
            requiredNumbers: uniqueTokens([spec.input, mag]),
            scenario: `A science banner is ${spec.input} ${meterWord} long. A designer enlarges it by a factor of ${mag} (${spec.factorLabel}). What is the enlarged length?`,
            cluePhrases: [`${spec.input} ${meterWord}`, 'enlarges', `factor of ${mag}`],
            clueReason: `Multiplying by ${mag} shifts every digit ${Math.abs(spec.shift)} place${Math.abs(spec.shift) === 1 ? '' : 's'} LEFT while the decimal point stays anchored.`,
          };
        }
        if (spec.shift < 0) {
          const gramWord = pluralize(spec.input, 'gram', 'grams');
          return {
            category: 'Decimal Place-Value Shift',
            grade: 5,
            standard: '5.NBT.A.1',
            operationSummary: clampSummary(`${spec.input} ${spec.factorLabel}`),
            requiredNumbers: uniqueTokens([spec.input, mag]),
            scenario: `A lab splits ${spec.input} ${gramWord} of salt equally into ${mag} tiny vials (${spec.factorLabel}). How many grams go in each vial?`,
            cluePhrases: [`${spec.input} ${gramWord}`, 'splits', `equally into ${mag}`],
            clueReason: `Dividing by ${mag} shifts every digit ${Math.abs(spec.shift)} place${Math.abs(spec.shift) === 1 ? '' : 's'} RIGHT to make each digit ${mag} times smaller.`,
          };
        }
        const gramWord = pluralize(spec.input, 'gram', 'grams');
        return {
          category: 'Decimal Place-Value Shift',
          grade: 5,
          standard: '5.NBT.A.1',
          operationSummary: clampSummary(`${spec.input} ${spec.factorLabel}`),
          requiredNumbers: uniqueTokens([spec.input, '1']),
          scenario: `A science tray holds ${withIndefiniteArticle(spec.input)} ${spec.input} ${gramWord} mineral sample scaled by 1 (no shift). What value does the scale show?`,
          cluePhrases: [`${spec.input} ${gramWord}`, 'scaled by 1'],
          clueReason: `Multiplying by 1 keeps every digit in its exact starting place-value column.`,
        };
      }
      if (spec.sub === 'digit') {
        const gramWord = pluralize(spec.number, 'gram', 'grams');
        return {
          category: 'Reading Decimal Places',
          grade: 5,
          standard: '5.NBT.A.1',
          operationSummary: clampSummary(`Identify ${spec.placeLabel} digit in ${spec.number}`),
          requiredNumbers: uniqueTokens([spec.number]),
          scenario: `A digital balance reads ${spec.number} ${gramWord}. Which digit sits in the ${spec.placeLabel} place?`,
          cluePhrases: [spec.number, `${spec.placeLabel} place`],
          clueReason: `Each column on the place-value chart (${spec.placeLabel}) is 10 times the column to its right.`,
        };
      }
      if (spec.sub === 'compare') {
        const secA = pluralize(spec.a, 'second', 'seconds');
        const secB = pluralize(spec.b, 'second', 'seconds');
        return {
          category: 'Comparing Decimals',
          grade: 5,
          standard: '5.NBT.A.3',
          operationSummary: clampSummary(`Compare ${spec.a} and ${spec.b}`),
          requiredNumbers: uniqueTokens([spec.a, spec.b]),
          scenario: `Two sprinters record times of ${spec.a} ${secA} and ${spec.b} ${secB}. Compare ${spec.a} and ${spec.b} using <, =, or >.`,
          cluePhrases: [`${spec.a} ${secA}`, `${spec.b} ${secB}`, 'Compare'],
          clueReason: `Line up the decimal points, annex trailing zeros so both have equal length, and compare digits from left to right.`,
        };
      }
      const inchWord = pluralize(spec.value, 'inch', 'inches');
      return {
        category: 'Rounding Decimals',
        grade: 5,
        standard: '5.NBT.A.4',
        operationSummary: clampSummary(`Round ${spec.value} to nearest ${spec.targetLabel}`),
        requiredNumbers: uniqueTokens([spec.value]),
        scenario: `A rain gauge measures ${spec.value} ${inchWord} of rainfall. Round ${spec.value} to the nearest ${spec.targetLabel}.`,
        cluePhrases: [`${spec.value} ${inchWord}`, `nearest ${spec.targetLabel}`],
        clueReason: `Place ${spec.value} between two ${spec.targetLabel} benchmarks and check the decider digit to the right (5 or more rounds up).`,
      };
    }

    case 'fractions-unlike': {
      if (spec.op === 'add') {
        const cupA = pluralize(spec.aLabel, 'cup', 'cups');
        const cupB = pluralize(spec.bLabel, 'cup', 'cups');
        return {
          category: 'Unlike Fractions Addition',
          grade: 5,
          standard: '5.NF.A.1 / 5.NF.A.2',
          operationSummary: clampSummary(`${spec.aLabel} + ${spec.bLabel}`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(spec.aLabel),
            ...extractNumberTokens(spec.bLabel),
          ]),
          scenario: `A baker pours ${spec.aLabel} ${cupA} of oat flour and ${spec.bLabel} ${cupB} of wheat flour into a bowl. How many cups of flour are in the bowl altogether?`,
          cluePhrases: [`${spec.aLabel} ${cupA}`, `${spec.bLabel} ${cupB}`, 'altogether'],
          clueReason: `Find a common denominator for ${spec.aLabel} and ${spec.bLabel}, split both bars into equal-sized parts, and ADD.`,
        };
      }
      const [subA, subB] = orderSubLabels(spec.aLabel, spec.bLabel);
      const footA = pluralize(subA, 'foot', 'feet');
      const footB = pluralize(subB, 'foot', 'feet');
      return {
        category: 'Unlike Fractions Subtraction',
        grade: 5,
        standard: '5.NF.A.1 / 5.NF.A.2',
        operationSummary: clampSummary(`${subA} − ${subB}`),
        requiredNumbers: uniqueTokens([
          ...extractNumberTokens(subA),
          ...extractNumberTokens(subB),
        ]),
        scenario: `A woodworker has a board ${subA} ${footA} long and trims off ${subB} ${footB}. How many feet of board remain?`,
        cluePhrases: [`${subA} ${footA}`, `trims off ${subB}`, 'remain'],
        clueReason: `Find a common denominator for ${subA} and ${subB}, regroup 1 whole if needed, and SUBTRACT.`,
      };
    }

    case 'g3-equal-groups': {
      const gStr = fmtInt(spec.groups);
      const sStr = fmtInt(spec.size);
      const rawContainer = spec.containerLabel ?? 'bags';
      const rawItem = spec.itemLabel ?? 'apples';
      const pluralContainer = pluralizeNoun(rawContainer);
      const pluralItem = pluralizeNoun(rawItem);
      const container = spec.groups === 1 ? singularizeUnit(pluralContainer) : pluralContainer;
      const item = spec.size === 1 ? singularizeUnit(pluralItem) : pluralItem;
      return {
        category: 'Equal Groups',
        grade: 3,
        standard: '3.OA.A.3',
        operationSummary: clampSummary(`${gStr} × ${sStr}`),
        requiredNumbers: uniqueTokens([gStr, sStr]),
        scenario: `A student packs ${gStr} ${container} with ${sStr} ${item} in each. How many ${pluralItem} are there in all?`,
        cluePhrases: [`${gStr} ${container}`, `${sStr} ${item} in each`, 'in all'],
        clueReason: `Equal groups means multiply: ${gStr} equal groups of ${sStr} gives ${gStr} × ${sStr}.`,
      };
    }

    case 'g3-scaled-graphs': {
      const iconWord = spec.iconCount === 1 ? 'symbol' : 'symbols';
      return {
        category: 'Scaled Graphs',
        grade: 3,
        standard: '3.MD.B.3',
        operationSummary: clampSummary(`${spec.iconCount} × ${spec.scale} ${spec.unitWord}`),
        requiredNumbers: uniqueTokens([String(spec.scale), String(spec.iconCount)]),
        scenario: `On the "${spec.title}" graph, each symbol stands for ${spec.scale} ${spec.unitWord}. The row for ${spec.categoryLabel} shows ${spec.iconCount} ${iconWord}. How many ${spec.unitWord} does ${spec.categoryLabel} represent?`,
        cluePhrases: [`each symbol stands for ${spec.scale} ${spec.unitWord}`, `${spec.iconCount} ${iconWord}`],
        clueReason: `Multiply the number of symbols (${spec.iconCount}) by the graph scale (${spec.scale}) to find the total ${spec.unitWord}.`,
      };
    }

    case 'g3-area-multiplication': {
      if (spec.sub === 'tiling') {
        const rowWord = pluralize(String(spec.rows), 'row', 'rows');
        const tileWord = pluralize(String(spec.cols), 'tile', 'tiles');
        return {
          category: 'Area & Tiling',
          grade: 3,
          standard: '3.MD.C.7',
          operationSummary: clampSummary(`${spec.rows} × ${spec.cols}`),
          requiredNumbers: uniqueTokens([String(spec.rows), String(spec.cols)]),
          scenario: `A classroom rug is covered with ${spec.rows} ${rowWord} of square tiles with ${spec.cols} ${tileWord} in each row. What is the total area in square units?`,
          cluePhrases: [`${spec.rows} ${rowWord}`, `${spec.cols} ${tileWord} in each row`, 'total area'],
          clueReason: `Equal rows of unit squares tile without gaps or overlaps, so multiply rows × columns: ${spec.rows} × ${spec.cols}.`,
        };
      }
      if (spec.sub === 'distributive') {
        return {
          category: 'Distributive Area',
          grade: 3,
          standard: '3.MD.C.7',
          operationSummary: clampSummary(`${spec.rows} × ${spec.cols} split at ${spec.splitCol}`),
          requiredNumbers: uniqueTokens([String(spec.rows), String(spec.cols), String(spec.splitCol)]),
          scenario: `A garden bed is ${spec.rows} units wide and ${spec.cols} units long. A gardener splits the ${spec.cols}-unit length at ${spec.splitCol} into two smaller rectangles. Find the total area.`,
          cluePhrases: [`${spec.rows} units wide`, `${spec.cols} units long`, 'splits', 'total area'],
          clueReason: `Break ${spec.cols} into ${spec.splitCol} + ${Math.max(0, spec.cols - spec.splitCol)}, multiply each part by ${spec.rows}, and ADD the two areas.`,
        };
      }
      return {
        category: 'Composite L-Shape Area',
        grade: 3,
        standard: '3.MD.C.7',
        operationSummary: clampSummary(`(${spec.outerRows} × ${spec.outerCols}) − (${spec.cutRows} × ${spec.cutCols})`),
        requiredNumbers: uniqueTokens([
          String(spec.outerRows),
          String(spec.outerCols),
          String(spec.cutRows),
          String(spec.cutCols),
        ]),
        scenario: `An L-shaped hallway starts as ${withIndefiniteArticle(spec.outerRows)} ${spec.outerRows} by ${spec.outerCols} rectangle with ${withIndefiniteArticle(spec.cutRows)} ${spec.cutRows} by ${spec.cutCols} corner removed. What is the area of the remaining L-shape?`,
        cluePhrases: [`${spec.outerRows} by ${spec.outerCols}`, `${spec.cutRows} by ${spec.cutCols}`, 'remaining L-shape'],
        clueReason: `Split the L-shape into two rectangles and ADD their areas, or subtract the ${spec.cutRows} × ${spec.cutCols} cutout from ${spec.outerRows} × ${spec.outerCols}.`,
      };
    }

    case 'g3-add-sub-1000': {
      if (spec.sub === 'round') {
        const v = fmtInt(spec.value);
        const stickerWord = pluralize(String(spec.value), 'sticker', 'stickers');
        return {
          category: 'Rounding Within 1,000',
          grade: 3,
          standard: '3.NBT.A.1',
          operationSummary: clampSummary(`Round ${v} to nearest ${spec.nearest}`),
          requiredNumbers: uniqueTokens([v, String(spec.nearest)]),
          scenario: `A school fair gave out ${v} ${stickerWord}. Round ${v} to the nearest ${spec.nearest}.`,
          cluePhrases: [`${v} ${stickerWord}`, `nearest ${spec.nearest}`],
          clueReason: `Place ${v} between two multiples of ${spec.nearest} and check the digit to the right (5 or more rounds up).`,
        };
      }
      const a = fmtInt(spec.a);
      const b = fmtInt(spec.b);
      if (spec.sub === 'add') {
        const pageA = pluralize(String(spec.a), 'page', 'pages');
        const pageB = pluralize(String(spec.b), 'page', 'pages');
        return {
          category: 'Addition Within 1,000',
          grade: 3,
          standard: '3.NBT.A.2',
          operationSummary: clampSummary(`${a} + ${b}`),
          requiredNumbers: uniqueTokens([a, b]),
          scenario: `Third graders read ${a} ${pageA} before lunch and ${b} ${pageB} after lunch. How many pages did they read altogether?`,
          cluePhrases: [`${a} ${pageA}`, `${b} ${pageB}`, 'altogether'],
          clueReason: `Line up ones, tens, and hundreds, ADD from right to left, and regroup 10 of a place into 1 of the next place left.`,
        };
      }
      const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
      const subA = fmtInt(subAVal);
      const subB = fmtInt(subBVal);
      const mufA = pluralize(String(subAVal), 'muffin', 'muffins');
      const mufB = pluralize(String(subBVal), 'muffin', 'muffins');
      return {
        category: 'Subtraction Within 1,000',
        grade: 3,
        standard: '3.NBT.A.2',
        operationSummary: clampSummary(`${subA} − ${subB}`),
        requiredNumbers: uniqueTokens([subA, subB]),
        scenario: `A bakery made ${subA} ${mufA} and sold ${subB} ${mufB} during morning recess. How many muffins are left?`,
        cluePhrases: [`made ${subA} ${mufA}`, `sold ${subB} ${mufB}`, 'are left'],
        clueReason: `Line up place values and SUBTRACT ${subB} from ${subA}, regrouping 1 ten or 1 hundred when the top digit is smaller.`,
      };
    }

    case 'g3-multiplication-division': {
      if (spec.sub === 'fact-family') {
        if (spec.unknownRole === 'product' || (spec.total === undefined && spec.knownA !== undefined && spec.knownB !== undefined)) {
          const a = spec.knownA ?? 4;
          const b = spec.knownB ?? 6;
          return {
            category: 'Fact Family Triangle',
            grade: 3,
            standard: '3.OA.A.3 / 3.OA.B.6',
            operationSummary: clampSummary(`${a} × ${b} = ?`),
            requiredNumbers: uniqueTokens([String(a), String(b)]),
            scenario: `A fact triangle shows ${a} and ${b} in the bottom corners. What total product belongs at the top of the triangle?`,
            cluePhrases: [`${a} and ${b}`, 'total product'],
            clueReason: `Multiply the two bottom factors (${a} × ${b}) to find the total product at the top of the triangle.`,
          };
        }
        if (spec.total !== undefined && spec.unknownRole && (spec.knownA !== undefined || spec.knownB !== undefined)) {
          const k = spec.knownA ?? spec.knownB ?? 4;
          return {
            category: 'Fact Family Triangle',
            grade: 3,
            standard: '3.OA.A.3 / 3.OA.B.6',
            operationSummary: clampSummary(`${spec.total} ÷ ${k} = ?`),
            requiredNumbers: uniqueTokens([String(spec.total), String(k)]),
            scenario: `A fact triangle has ${spec.total} at the top and ${k} in one bottom corner. Find the missing partner factor that completes the fact family.`,
            cluePhrases: [`${spec.total} at the top`, `${k} in one bottom corner`, 'missing partner factor'],
            clueReason: `Use the related division or missing-factor fact: ${spec.total} ÷ ${k} = ? (since ? × ${k} = ${spec.total}).`,
          };
        }
        const a = spec.knownA ?? 4;
        const b = spec.knownB ?? 6;
        const t = spec.total ?? a * b;
        return {
          category: 'Fact Family Triangle',
          grade: 3,
          standard: '3.OA.A.3 / 3.OA.B.6',
          operationSummary: clampSummary(`Fact family for ${a}, ${b}, ${t}`),
          requiredNumbers: uniqueTokens([String(a), String(b), String(t)]),
          scenario: `A fact family connects ${a}, ${b}, and ${t}. Build the related multiplication and division equations for this triangle.`,
          cluePhrases: [`${a}, ${b}, and ${t}`, 'multiplication and division'],
          clueReason: `The same three numbers (${a}, ${b}, ${t}) form inverse multiplication and division facts.`,
        };
      }
      if (spec.sub === 'share') {
        const g = spec.knownA ?? spec.knownB ?? 4;
        const t = spec.total ?? g * (spec.knownB ?? 6);
        const binWord = pluralize(String(g), 'bin', 'bins');
        const markerWord = pluralize(String(t), 'marker', 'markers');
        return {
          category: 'Fair-Sharing Division',
          grade: 3,
          standard: '3.OA.A.3 / 3.OA.B.6',
          operationSummary: clampSummary(`${t} ÷ ${g} (sharing)`),
          requiredNumbers: uniqueTokens([String(t), String(g)]),
          scenario: `An art teacher has ${t} ${markerWord} to share equally into ${g} ${binWord}. How many markers go into each bin?`,
          cluePhrases: [`${t} ${markerWord}`, `share equally into ${g} ${binWord}`, 'each bin'],
          clueReason: `Sharing ${t} items equally into ${g} groups means divide to find the group size: ${t} ÷ ${g}.`,
        };
      }
      if (spec.sub === 'group') {
        const s = spec.knownB ?? spec.knownA ?? 6;
        const t = spec.total ?? (spec.knownA ?? 4) * s;
        const bulbWord = pluralize(String(s), 'bulb', 'bulbs');
        const totalBulbWord = pluralize(String(t), 'tulip bulb', 'tulip bulbs');
        return {
          category: 'Equal-Grouping Division',
          grade: 3,
          standard: '3.OA.A.3 / 3.OA.B.6',
          operationSummary: clampSummary(`${t} ÷ ${s} (grouping)`),
          requiredNumbers: uniqueTokens([String(t), String(s)]),
          scenario: `A gardener has ${t} ${totalBulbWord} and puts ${s} ${bulbWord} in each pot. How many pots does the gardener fill?`,
          cluePhrases: [`${t} ${totalBulbWord}`, `${s} ${bulbWord} in each pot`, 'How many pots'],
          clueReason: `Packing ${t} items with ${s} in each group means divide to find how many groups: ${t} ÷ ${s}.`,
        };
      }
      if (spec.unknownRole === 'product' || (spec.total === undefined && spec.knownA !== undefined && spec.knownB !== undefined)) {
        const a = spec.knownA ?? 4;
        const b = spec.knownB ?? 6;
        const trayWord = pluralize(String(a), 'tray', 'trays');
        const rollWord = pluralize(String(b), 'roll', 'rolls');
        return {
          category: 'Think Multiplication',
          grade: 3,
          standard: '3.OA.A.3 / 3.OA.B.6',
          operationSummary: clampSummary(`${a} × ${b} = ?`),
          requiredNumbers: uniqueTokens([String(a), String(b)]),
          scenario: `A kitchen sets out ${a} ${trayWord} with ${b} ${rollWord} on each tray. How many rolls are there in total?`,
          cluePhrases: [`${a} ${trayWord}`, `${b} ${rollWord} on each tray`, 'in total'],
          clueReason: `Both factors (${a} and ${b}) are given, so multiply ${a} × ${b} to find the total product.`,
        };
      }
      const k = spec.knownA ?? spec.knownB ?? 4;
      const t = spec.total ?? 24;
      if (spec.unknownRole === 'factorB') {
        const rowWord = pluralize(String(k), 'row', 'rows');
        return {
          category: 'Unknown Factor',
          grade: 3,
          standard: '3.OA.A.3 / 3.OA.B.6',
          operationSummary: clampSummary(`${k} × ? = ${t}`),
          requiredNumbers: uniqueTokens([String(t), String(k)]),
          scenario: `A baker arranges ${t} muffins into ${k} equal ${rowWord}. Solve ${k} × ? = ${t} to find how many muffins are in each row.`,
          cluePhrases: [`${t} muffins`, `${k} equal ${rowWord}`, `= ${t}`],
          clueReason: `Think multiplication to solve ${t} ÷ ${k}: ask what number times ${k} equals ${t}.`,
        };
      }
      const mufWord = pluralize(String(k), 'muffin', 'muffins');
      return {
        category: 'Unknown Factor',
        grade: 3,
        standard: '3.OA.A.3 / 3.OA.B.6',
        operationSummary: clampSummary(`? × ${k} = ${t}`),
        requiredNumbers: uniqueTokens([String(t), String(k)]),
        scenario: `A baker packs ${t} muffins with ${k} ${mufWord} in each box. Solve ? × ${k} = ${t} to find how many boxes are needed.`,
        cluePhrases: [`${t} muffins`, `${k} ${mufWord} in each box`, `= ${t}`],
        clueReason: `Think multiplication to solve ${t} ÷ ${k}: ask what number times ${k} equals ${t}.`,
      };
    }

    case 'g3-fractions-number-line': {
      if (spec.sub === 'number-line') {
        const uFrac = `1/${spec.den}`;
        const fStr = `${spec.num}/${spec.den}`;
        const jumpWord = pluralize(String(spec.num), 'jump', 'jumps');
        return {
          category: 'Fractions on a Number Line',
          grade: 3,
          standard: '3.NF.A.2',
          operationSummary: clampSummary(`Locate ${fStr} with ${uFrac} jumps`),
          requiredNumbers: uniqueTokens([String(spec.den), uFrac, fStr, String(spec.num)]),
          scenario: `A runner splits each mile on a track into ${spec.den} equal parts of size ${uFrac}. Locate ${fStr} after ${spec.num} equal ${jumpWord} from 0.`,
          cluePhrases: [`${spec.den} equal parts`, uFrac, fStr],
          clueReason: `Each whole interval has ${spec.den} equal spaces of ${uFrac}, so count ${spec.num} jumps from 0 to reach ${fStr}.`,
        };
      }
      if (spec.sub === 'equivalence') {
        const fA = `${spec.numA}/${spec.denA}`;
        return {
          category: 'Equivalent Fractions',
          grade: 3,
          standard: '3.NF.A.3',
          operationSummary: clampSummary(`${fA} = ?/${spec.denB}`),
          requiredNumbers: uniqueTokens([fA, String(spec.denB)]),
          scenario: `A ribbon stops at ${fA} on a number line. Partition the same whole into ${spec.denB} equal parts to find an equivalent fraction with denominator ${spec.denB}.`,
          cluePhrases: [fA, `${spec.denB} equal parts`, 'equivalent fraction'],
          clueReason: `Equivalent fractions land at the exact same point on the number line even when the whole is split into ${spec.denB} parts.`,
        };
      }
      return {
        category: 'Comparing Fractions',
        grade: 3,
        standard: '3.NF.A.3',
        operationSummary: clampSummary(`Compare ${spec.aLabel} and ${spec.bLabel}`),
        requiredNumbers: uniqueTokens([
          ...extractNumberTokens(spec.aLabel),
          ...extractNumberTokens(spec.bLabel),
        ]),
        scenario: `Two students shade ${spec.aLabel} and ${spec.bLabel} of identical paper strips. Compare ${spec.aLabel} and ${spec.bLabel} using <, =, or >.`,
        cluePhrases: [spec.aLabel, spec.bLabel, 'identical paper strips'],
        clueReason: `On same-sized wholes, equal denominators compare piece counts, while equal numerators compare piece sizes.`,
      };
    }

    case 'g3-measurement-time': {
      if (spec.sub === 'time') {
        if (spec.elapsedMinutes <= 0) {
          return {
            category: 'Telling Time',
            grade: 3,
            standard: '3.MD.A.1',
            operationSummary: clampSummary(`Read clock at ${spec.startLabel}`),
            requiredNumbers: uniqueTokens(extractNumberTokens(spec.startLabel)),
            scenario: `A classroom analog clock is set to ${spec.startLabel}. Read the hour hand and minute hand to tell the exact time.`,
            cluePhrases: [spec.startLabel, 'hour hand and minute hand'],
            clueReason: `Read the shorter hour hand first, then count by 5s and 1s around the minute ring to read the exact minutes.`,
          };
        }
        const minWord = pluralize(String(spec.elapsedMinutes), 'minute', 'minutes');
        return {
          category: 'Elapsed Time',
          grade: 3,
          standard: '3.MD.A.1',
          operationSummary: clampSummary(`${spec.startLabel} + ${spec.elapsedMinutes} min`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(spec.startLabel),
            String(spec.elapsedMinutes),
          ]),
          scenario: `A music class starts at ${spec.startLabel} and lasts ${spec.elapsedMinutes} ${minWord}. What time does music class end?`,
          cluePhrases: [`starts at ${spec.startLabel}`, `${spec.elapsedMinutes} ${minWord}`],
          clueReason: `Jump along an open time line from ${spec.startLabel} to the next friendly ten or hour, then add any remaining minutes.`,
        };
      }
      if (spec.sub === 'ruler-plot') {
        const inchWord = pluralize(spec.measureLabel, 'inch', 'inches');
        return {
          category: 'Quarter-Inch Ruler & Plot',
          grade: 3,
          standard: '3.MD.B.4',
          operationSummary: clampSummary(`Measure ${spec.measureLabel} in`),
          requiredNumbers: uniqueTokens(extractNumberTokens(spec.measureLabel)),
          scenario: `A craft stick measures ${spec.measureLabel} ${inchWord} on a quarter-inch ruler. Use quarter-inch marks (1/4, 1/2, 3/4) to locate and compare lengths.`,
          cluePhrases: [spec.measureLabel, 'quarter-inch'],
          clueReason: `Count whole inches from 0, then count quarter-inch tick marks (1/4, 2/4 = 1/2, 3/4) between whole numbers.`,
        };
      }
      const v1 = fmtInt(spec.value);
      if (spec.secondValue !== undefined) {
        const v2 = fmtInt(spec.secondValue);
        return {
          category: 'Liquid Volume & Mass',
          grade: 3,
          standard: '3.MD.A.2',
          operationSummary: clampSummary(`${v1} ${spec.unit} and ${v2} ${spec.unit}`),
          requiredNumbers: uniqueTokens([v1, v2]),
          scenario: `Container A measures ${v1} ${spec.unit} and Container B measures ${v2} ${spec.unit}. Compare or combine both measurements in ${spec.unit}.`,
          cluePhrases: [`${v1} ${spec.unit}`, `${v2} ${spec.unit}`],
          clueReason: `Check the tick-mark interval on the ${spec.unit} scale, then add or subtract with matching units.`,
        };
      }
      return {
        category: 'Liquid Volume & Mass',
        grade: 3,
        standard: '3.MD.A.2',
        operationSummary: clampSummary(`Measure ${v1} ${spec.unit}`),
        requiredNumbers: uniqueTokens([v1]),
        scenario: `A science container holds ${v1} ${spec.unit}. Use the major numbers and tick marks on the scale to verify the measurement.`,
        cluePhrases: [`${v1} ${spec.unit}`, 'tick marks'],
        clueReason: `Find how many spaces lie between two labeled marks on the ${spec.unit} scale to determine each small tick value.`,
      };
    }

    case 'g3-shapes-perimeter': {
      if (spec.sub === 'classify') {
        const shapeLower = spec.shapeName.toLowerCase();
        return {
          category: 'Classifying Quadrilaterals',
          grade: 3,
          standard: '3.G.A.1',
          operationSummary: clampSummary(`Classify ${spec.shapeName}`),
          requiredNumbers: [],
          scenario: `A geometry card shows ${articlePhrase(shapeLower)}. Inspect its side lengths, parallel pairs, and right angles to list every category it belongs to.`,
          cluePhrases: [shapeLower, 'side lengths', 'right angles'],
          clueReason: `Compare shared attributes (4 sides, parallel opposite sides, equal side lengths, and 90° right angles) to classify the ${shapeLower}.`,
        };
      }
      if (spec.sub === 'missing-side') {
        const shapeLower = spec.shapeName.toLowerCase();
        const pStr = fmtInt(spec.knownPerimeter);
        return {
          category: 'Missing Side Perimeter',
          grade: 3,
          standard: '3.MD.D.8',
          operationSummary: clampSummary(`Total P = ${pStr}; known: ${spec.knownSidesLabel}`),
          requiredNumbers: uniqueTokens([pStr, ...extractNumberTokens(spec.knownSidesLabel)]),
          scenario: `${articlePhrase(shapeLower, true)} garden fence has a total perimeter of ${pStr} units. The known sides measure ${spec.knownSidesLabel} units, and one side is ?. Find the missing side length.`,
          cluePhrases: [`total perimeter of ${pStr} units`, spec.knownSidesLabel, 'missing side'],
          clueReason: `Add the known sides (${spec.knownSidesLabel}) first, then subtract that sum from the total perimeter (${pStr}).`,
        };
      }
      if (spec.sub === 'perimeter') {
        const shapeLower = spec.shapeName.toLowerCase();
        return {
          category: 'Polygon Perimeter',
          grade: 3,
          standard: '3.MD.D.8',
          operationSummary: clampSummary(`Perimeter of ${spec.shapeName}: ${spec.sidesLabel}`),
          requiredNumbers: uniqueTokens(extractNumberTokens(spec.sidesLabel)),
          scenario: `${articlePhrase(shapeLower, true)} sign has outside edges measuring ${spec.sidesLabel} units. What is the total perimeter around the sign?`,
          cluePhrases: [shapeLower, spec.sidesLabel, 'total perimeter'],
          clueReason: `Perimeter is the distance around the outside — ADD all the side lengths (${spec.sidesLabel}).`,
        };
      }
      return {
        category: 'Perimeter vs. Area',
        grade: 3,
        standard: '3.MD.D.8',
        operationSummary: clampSummary(`Compare ${spec.rectALabel} and ${spec.rectBLabel}`),
        requiredNumbers: uniqueTokens([
          ...extractNumberTokens(spec.rectALabel),
          ...extractNumberTokens(spec.rectBLabel),
        ]),
        scenario: `Two rectangular rugs measure ${spec.rectALabel} and ${spec.rectBLabel}. Compare their outside perimeters and inside areas in square units.`,
        cluePhrases: [spec.rectALabel, spec.rectBLabel, 'perimeters and inside areas'],
        clueReason: `Area multiplies rows × columns (inside squares), while perimeter adds all 4 outside edges.`,
      };
    }

    case 'g4-factors-multiples': {
      if (spec.sub === 'factors') {
        return {
          category: 'Factor Pairs',
          grade: 4,
          standard: '4.OA.B.4',
          operationSummary: clampSummary(`Factor pairs of ${spec.target}`),
          requiredNumbers: uniqueTokens([String(spec.target)]),
          scenario: `A band director arranges ${spec.target} ${pluralize(String(spec.target), 'musician', 'musicians')} into equal rectangular rows with none left over. Which factor pairs divide ${spec.target} evenly?`,
          cluePhrases: [`${spec.target}`, 'equal rectangular rows', 'factor pairs'],
          clueReason: `Test whole numbers from 1 upward to find every pair (a × b = ${spec.target}) that makes a complete rectangle.`,
        };
      }
      if (spec.sub === 'prime') {
        const tileWord = pluralize(String(spec.value), 'tile', 'tiles');
        return {
          category: 'Prime & Composite',
          grade: 4,
          standard: '4.OA.B.4',
          operationSummary: clampSummary(`Classify ${spec.value} as prime or composite`),
          requiredNumbers: uniqueTokens([String(spec.value), '1']),
          scenario: `Can ${spec.value} ${tileWord} make more than one distinct rectangle, or only a single 1 × ${spec.value} strip? Decide whether ${spec.value} is prime or composite.`,
          cluePhrases: [`1 × ${spec.value}`, 'prime or composite'],
          clueReason: `A prime number has exactly 2 factors (1 and itself); a composite number has more than 2 factors.`,
        };
      }
      if (spec.b !== undefined) {
        const minA = pluralize(String(spec.a), 'minute', 'minutes');
        const minB = pluralize(String(spec.b), 'minute', 'minutes');
        return {
          category: 'Multiples & Common Multiples',
          grade: 4,
          standard: '4.OA.B.4',
          operationSummary: clampSummary(`Multiples of ${spec.a} and ${spec.b}`),
          requiredNumbers: uniqueTokens([String(spec.a), String(spec.b)]),
          scenario: `Shuttle A leaves every ${spec.a} ${minA} and Shuttle B leaves every ${spec.b} ${minB}. Skip-count to find common multiples when both shuttles leave together.`,
          cluePhrases: [`every ${spec.a} ${minA}`, `every ${spec.b} ${minB}`, 'common multiples'],
          clueReason: `List the skip-count multiples of ${spec.a} and ${spec.b}; any number appearing in both lists is a common multiple.`,
        };
      }
      const stepWord = pluralize(String(spec.a), 'step', 'steps');
      return {
        category: 'Multiples',
        grade: 4,
        standard: '4.OA.B.4',
        operationSummary: clampSummary(`Multiples of ${spec.a}`),
        requiredNumbers: uniqueTokens([String(spec.a)]),
        scenario: `A stone path places a flag every ${spec.a} ${stepWord}. Skip-count by ${spec.a} to list its multiples.`,
        cluePhrases: [`every ${spec.a} ${stepWord}`, `Skip-count by ${spec.a}`],
        clueReason: `Multiples of ${spec.a} come from multiplying ${spec.a} by 1, 2, 3, and so on.`,
      };
    }

    case 'g4-fraction-equivalence': {
      if (spec.sub === 'equivalent') {
        const frac = `${spec.num}/${spec.den}`;
        const cupWord = pluralize(frac, 'cup', 'cups');
        const denWord = denominatorPluralWord(spec.targetDen);
        return {
          category: 'Equivalent Fractions',
          grade: 4,
          standard: '4.NF.A.1',
          operationSummary: clampSummary(`${frac} = ?/${spec.targetDen}`),
          requiredNumbers: uniqueTokens([frac, String(spec.targetDen)]),
          scenario: `A recipe uses ${frac} ${cupWord} of oats, and your measuring scoop is marked in ${denWord}. Find an equivalent fraction to ${frac} with denominator ${spec.targetDen}.`,
          cluePhrases: [frac, `denominator ${spec.targetDen}`, 'equivalent fraction'],
          clueReason: `Multiply or divide both the numerator and denominator of ${frac} by the same nonzero whole number to reach denominator ${spec.targetDen}.`,
        };
      }
      if (spec.sub === 'benchmarks') {
        const frac = `${spec.num}/${spec.den}`;
        return {
          category: 'Fraction Benchmarks',
          grade: 4,
          standard: '4.NF.A.2',
          operationSummary: clampSummary(`Compare ${frac} to 1/2`),
          requiredNumbers: uniqueTokens([frac, '1/2']),
          scenario: `A rain barrel is ${frac} full. Use the benchmark 1/2 to tell whether ${frac} is less than, equal to, or greater than 1/2.`,
          cluePhrases: [frac, 'benchmark 1/2'],
          clueReason: `Compare ${spec.num} to half of ${spec.den} (or compare ${frac} to 0 and 1) on a number line.`,
        };
      }
      return {
        category: 'Comparing Fractions',
        grade: 4,
        standard: '4.NF.A.2',
        operationSummary: clampSummary(`Compare ${spec.aLabel} and ${spec.bLabel}`),
        requiredNumbers: uniqueTokens([
          ...extractNumberTokens(spec.aLabel),
          ...extractNumberTokens(spec.bLabel),
        ]),
        scenario: `Two cyclists ride ${spec.aLabel} and ${spec.bLabel} of the same bike loop. Compare ${spec.aLabel} and ${spec.bLabel} using <, =, or >.`,
        cluePhrases: [spec.aLabel, spec.bLabel, 'same bike loop'],
        clueReason: `Compare using benchmarks like 1/2 or rewrite ${spec.aLabel} and ${spec.bLabel} with a common denominator.`,
      };
    }

    case 'g4-fraction-operations': {
      if (spec.sub === 'add-sub') {
        if (spec.op === 'add') {
          const cupA = pluralize(spec.aLabel, 'cup', 'cups');
          const cupB = pluralize(spec.bLabel, 'cup', 'cups');
          return {
            category: 'Like-Denominator Addition',
            grade: 4,
            standard: '4.NF.B.3',
            operationSummary: clampSummary(`${spec.aLabel} + ${spec.bLabel}`),
            requiredNumbers: uniqueTokens([
              ...extractNumberTokens(spec.aLabel),
              ...extractNumberTokens(spec.bLabel),
            ]),
            scenario: `A baker mixes ${spec.aLabel} ${cupA} of berries with ${spec.bLabel} ${cupB} of yogurt. How many cups are in the bowl altogether?`,
            cluePhrases: [`${spec.aLabel} ${cupA}`, `${spec.bLabel} ${cupB}`, 'altogether'],
            clueReason: `With matching denominators, ADD the numerators while keeping the size of each fractional part unchanged.`,
          };
        }
        const [subA, subB] = orderSubLabels(spec.aLabel, spec.bLabel);
        const literA = pluralize(subA, 'liter', 'liters');
        const literB = pluralize(subB, 'liter', 'liters');
        return {
          category: 'Like-Denominator Subtraction',
          grade: 4,
          standard: '4.NF.B.3',
          operationSummary: clampSummary(`${subA} − ${subB}`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(subA),
            ...extractNumberTokens(subB),
          ]),
          scenario: `A pitcher holds ${subA} ${literA} of juice and students pour out ${subB} ${literB}. How much juice remains?`,
          cluePhrases: [`${subA} ${literA}`, `pour out ${subB}`, 'remains'],
          clueReason: `With matching denominators, SUBTRACT the numerators while keeping the denominator the same.`,
        };
      }
      if (spec.sub === 'mixed') {
        if (spec.op === 'add') {
          const mileA = pluralize(spec.aLabel, 'mile', 'miles');
          const mileB = pluralize(spec.bLabel, 'mile', 'miles');
          return {
            category: 'Mixed Number Addition',
            grade: 4,
            standard: '4.NF.B.3',
            operationSummary: clampSummary(`${spec.aLabel} + ${spec.bLabel}`),
            requiredNumbers: uniqueTokens([
              ...extractNumberTokens(spec.aLabel),
              ...extractNumberTokens(spec.bLabel),
            ]),
            scenario: `A hiker walks ${spec.aLabel} ${mileA} in the morning and ${spec.bLabel} ${mileB} in the afternoon. How many miles did the hiker walk in total?`,
            cluePhrases: [`${spec.aLabel} ${mileA}`, `${spec.bLabel} ${mileB}`, 'in total'],
            clueReason: `Add the whole numbers and fraction parts separately, regrouping into 1 new whole if the fraction sum reaches 1 or more.`,
          };
        }
        const [subA, subB] = orderSubLabels(spec.aLabel, spec.bLabel);
        const lbA = pluralize(subA, 'pound', 'pounds');
        const lbB = pluralize(subB, 'pound', 'pounds');
        return {
          category: 'Mixed Number Subtraction',
          grade: 4,
          standard: '4.NF.B.3',
          operationSummary: clampSummary(`${subA} − ${subB}`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(subA),
            ...extractNumberTokens(subB),
          ]),
          scenario: `A chef starts with ${subA} ${lbA} of dough and uses ${subB} ${lbB} for loaves. How many pounds of dough remain?`,
          cluePhrases: [`${subA} ${lbA}`, `uses ${subB}`, 'remain'],
          clueReason: `Subtract the fraction parts first (borrowing 1 whole if needed), then subtract the whole numbers.`,
        };
      }
      const bannerWord = pluralize(String(spec.k), 'banner', 'banners');
      const yardWord = pluralize(spec.fracLabel, 'yard', 'yards');
      return {
        category: 'Whole × Fraction',
        grade: 4,
        standard: '4.NF.B.4',
        operationSummary: clampSummary(`${spec.k} × ${spec.fracLabel}`),
        requiredNumbers: uniqueTokens([String(spec.k), ...extractNumberTokens(spec.fracLabel)]),
        scenario: `Each craft banner uses ${spec.fracLabel} ${yardWord} of ribbon. How many yards of ribbon are needed for ${spec.k} ${bannerWord}?`,
        cluePhrases: [`Each craft banner uses ${spec.fracLabel}`, `${spec.k} ${bannerWord}`],
        clueReason: `Multiplying ${spec.k} by ${spec.fracLabel} combines ${spec.k} equal copies — multiply ${spec.k} × the numerator.`,
      };
    }

    case 'g4-place-value-decimals': {
      if (spec.sub === 'place-value') {
        const v = fmtInt(spec.value);
        const visWord = pluralize(String(spec.value), 'visitor', 'visitors');
        return {
          category: 'Multi-Digit Place Value',
          grade: 4,
          standard: '4.NBT.A.1',
          operationSummary: clampSummary(`Place value of ${v}`),
          requiredNumbers: uniqueTokens([v]),
          scenario: `A city museum welcomed ${v} ${visWord} this year. Represent ${v} on the 6-place chart where each place is 10 times the place to its right.`,
          cluePhrases: [`${v} ${visWord}`, '10 times the place to its right'],
          clueReason: `Decompose ${v} across Hundred Thousands to Ones; shifting digits left multiplies by 10.`,
        };
      }
      if (spec.sub === 'round-whole') {
        const v = fmtInt(spec.value);
        const r = fmtInt(spec.roundTo);
        const ftWord = pluralize(String(spec.value), 'foot', 'feet');
        return {
          category: 'Rounding Multi-Digit Wholes',
          grade: 4,
          standard: '4.NBT.A.3',
          operationSummary: clampSummary(`Round ${v} to nearest ${r}`),
          requiredNumbers: uniqueTokens([v, r]),
          scenario: `A mountain trail is ${v} ${ftWord} long. Round ${v} to the nearest ${r}.`,
          cluePhrases: [`${v} ${ftWord}`, `nearest ${r}`],
          clueReason: `Bracket ${v} between two multiples of ${r} and check the decider digit immediately to the right.`,
        };
      }
      if (spec.decKind === 'add') {
        const aFrac = spec.tenthsOrA.includes('/') ? spec.tenthsOrA : `${spec.tenthsOrA}/10`;
        const bFrac = spec.hundredthsOrB.includes('/') ? spec.hundredthsOrB : `${spec.hundredthsOrB}/100`;
        const literA = pluralize(aFrac, 'liter', 'liters');
        const literB = pluralize(bFrac, 'liter', 'liters');
        return {
          category: 'Tenths + Hundredths',
          grade: 4,
          standard: '4.NF.C.6 / 4.NF.C.7',
          operationSummary: clampSummary(`${aFrac} + ${bFrac}`),
          requiredNumbers: uniqueTokens([
            ...extractNumberTokens(aFrac),
            ...extractNumberTokens(bFrac),
            '100',
          ]),
          scenario: `A science lab mixes ${aFrac} ${literA} of water with ${bFrac} ${literB} of juice. Rewrite both fractions with denominator 100 and write the total as a decimal.`,
          cluePhrases: [aFrac, bFrac, 'denominator 100'],
          clueReason: `Multiply the tenths fraction top and bottom by 10 to make hundredths before adding.`,
        };
      }
      const gA = pluralize(spec.tenthsOrA, 'gram', 'grams');
      const gB = pluralize(spec.hundredthsOrB, 'gram', 'grams');
      return {
        category: 'Comparing Hundredths',
        grade: 4,
        standard: '4.NF.C.6 / 4.NF.C.7',
        operationSummary: clampSummary(`Compare ${spec.tenthsOrA} and ${spec.hundredthsOrB}`),
        requiredNumbers: uniqueTokens([
          ...extractNumberTokens(spec.tenthsOrA),
          ...extractNumberTokens(spec.hundredthsOrB),
        ]),
        scenario: `Two rock samples weigh ${spec.tenthsOrA} ${gA} and ${spec.hundredthsOrB} ${gB}. Compare ${spec.tenthsOrA} and ${spec.hundredthsOrB} on a 10×10 hundredths grid.`,
        cluePhrases: [`${spec.tenthsOrA} ${gA}`, `${spec.hundredthsOrB} ${gB}`, 'hundredths grid'],
        clueReason: `Write both decimals to hundredths so you compare equal-sized hundredth squares on the grid.`,
      };
    }

    case 'g4-comparison-measurement': {
      if (spec.sub === 'times-as-many') {
        if (spec.unknown === 'times' && spec.base !== undefined && spec.total !== undefined) {
          const stBase = pluralize(String(spec.base), 'sticker', 'stickers');
          const stTotal = pluralize(String(spec.total), 'sticker', 'stickers');
          return {
            category: 'Multiplicative Comparison',
            grade: 4,
            standard: '4.OA.A.2',
            operationSummary: clampSummary(`? × ${spec.base} = ${spec.total}`),
            requiredNumbers: uniqueTokens([String(spec.base), String(spec.total)]),
            scenario: `Maya collected ${spec.base} ${stBase}, and Leo collected ${spec.total} ${stTotal}. How many times as many stickers did Leo collect as Maya?`,
            cluePhrases: [`${spec.base} ${stBase}`, `${spec.total} ${stTotal}`, 'times as many'],
            clueReason: `Multiplicative comparison asks what factor times ${spec.base} equals ${spec.total} — divide ${spec.total} ÷ ${spec.base}.`,
          };
        }
        if (spec.unknown === 'base' && spec.times !== undefined && spec.total !== undefined) {
          const stTotal = pluralize(String(spec.total), 'sticker', 'stickers');
          return {
            category: 'Multiplicative Comparison',
            grade: 4,
            standard: '4.OA.A.2',
            operationSummary: clampSummary(`${spec.times} × ? = ${spec.total}`),
            requiredNumbers: uniqueTokens([String(spec.total), String(spec.times)]),
            scenario: `Leo has ${spec.total} ${stTotal}, which is ${spec.times} times as many as Maya has. How many stickers does Maya have?`,
            cluePhrases: [`${spec.total} ${stTotal}`, `${spec.times} times as many`],
            clueReason: `The total (${spec.total}) represents ${spec.times} equal bars of Maya's base amount, so divide ${spec.total} ÷ ${spec.times}.`,
          };
        }
        const base = spec.base ?? 6;
        const times = spec.times ?? 4;
        const stBase = pluralize(String(base), 'sticker', 'stickers');
        return {
          category: 'Multiplicative Comparison',
          grade: 4,
          standard: '4.OA.A.2',
          operationSummary: clampSummary(`${times} × ${base}`),
          requiredNumbers: uniqueTokens([String(base), String(times)]),
          scenario: `Maya has ${base} ${stBase}. Leo has ${times} times as many stickers as Maya. How many stickers does Leo have?`,
          cluePhrases: [`${base} ${stBase}`, `${times} times as many`],
          clueReason: `"${times} times as many as ${base}" means ${times} equal groups of ${base} — multiply ${times} × ${base} instead of adding.`,
        };
      }
      const convDomain = getConversionDomain(spec.fromUnit);
      if (spec.minor && spec.minor > 0) {
        const minorScenario =
          convDomain === 'mass'
            ? `A parcel weighs ${spec.major} ${spec.fromUnit} ${spec.minor} ${spec.toUnit}. Convert the entire weight into ${spec.toUnit}.`
            : convDomain === 'capacity'
              ? `A cooler holds ${spec.major} ${spec.fromUnit} ${spec.minor} ${spec.toUnit} of water. Convert the entire capacity into ${spec.toUnit}.`
              : convDomain === 'time'
                ? `A robotics project takes ${spec.major} ${spec.fromUnit} ${spec.minor} ${spec.toUnit} to finish. Convert the entire time into ${spec.toUnit}.`
                : spec.fromUnit.trim().toLowerCase() === 'km'
                  ? `A cyclist rides ${spec.major} ${spec.fromUnit} ${spec.minor} ${spec.toUnit}. Convert the entire distance into ${spec.toUnit}.`
                  : `A track jumper leaps ${spec.major} ${spec.fromUnit} ${spec.minor} ${spec.toUnit}. Convert the entire measurement into ${spec.toUnit}.`;
        return {
          category: 'Unit Conversion',
          grade: 4,
          standard: '4.MD.A.1',
          operationSummary: clampSummary(`Convert ${spec.major} ${spec.fromUnit} ${spec.minor} ${spec.toUnit} to ${spec.toUnit}`),
          requiredNumbers: uniqueTokens([String(spec.major), String(spec.minor)]),
          scenario: minorScenario,
          cluePhrases: [`${spec.major} ${spec.fromUnit}`, `${spec.minor} ${spec.toUnit}`, `into ${spec.toUnit}`],
          clueReason: `Multiply ${spec.major} ${spec.fromUnit} by the conversion factor to get ${spec.toUnit}, then add ${spec.minor} ${spec.toUnit}.`,
        };
      }
      const majorScenario =
        convDomain === 'mass'
          ? `A crate of books weighs ${spec.major} ${spec.fromUnit}. Convert ${spec.major} ${spec.fromUnit} into ${spec.toUnit}.`
          : convDomain === 'capacity'
            ? `A large pitcher holds ${spec.major} ${spec.fromUnit} of lemonade. Convert ${spec.major} ${spec.fromUnit} into ${spec.toUnit}.`
            : convDomain === 'time'
              ? `A science documentary lasts ${spec.major} ${spec.fromUnit}. Convert ${spec.major} ${spec.fromUnit} into ${spec.toUnit}.`
              : spec.fromUnit.trim().toLowerCase() === 'km'
                ? `A nature trail is ${spec.major} ${spec.fromUnit} long. Convert ${spec.major} ${spec.fromUnit} into ${spec.toUnit}.`
                : `A science bench measures ${spec.major} ${spec.fromUnit} long. Convert ${spec.major} ${spec.fromUnit} into ${spec.toUnit}.`;
      return {
        category: 'Unit Conversion',
        grade: 4,
        standard: '4.MD.A.1',
        operationSummary: clampSummary(`Convert ${spec.major} ${spec.fromUnit} to ${spec.toUnit}`),
        requiredNumbers: uniqueTokens([String(spec.major)]),
        scenario: majorScenario,
        cluePhrases: [`${spec.major} ${spec.fromUnit}`, `into ${spec.toUnit}`],
        clueReason: `Since ${spec.fromUnit} is larger than ${spec.toUnit}, multiply ${spec.major} by the conversion factor.`,
      };
    }

    case 'g4-multi-digit-ops': {
      if (spec.sub === 'multiply') {
        const a = fmtInt(spec.a);
        const b = fmtInt(spec.b);
        const rowWord = pluralize(String(spec.b), 'row', 'rows');
        const seatWord = pluralize(String(spec.a), 'seat', 'seats');
        return {
          category: 'Multi-Digit Multiplication',
          grade: 4,
          standard: '4.NBT.B.5',
          operationSummary: clampSummary(`${b} × ${a}`),
          requiredNumbers: uniqueTokens([b, a]),
          scenario: `A theater has ${b} ${rowWord} with ${a} ${seatWord} in each row. How many seats are in the theater?`,
          cluePhrases: [`${b} ${rowWord}`, `${a} ${seatWord} in each row`],
          clueReason: `Decompose ${a} (and ${b} if 2-digit) by place value on an area model, find each partial product, and ADD them.`,
        };
      }
      const a = fmtInt(spec.dividend);
      const b = fmtInt(spec.divisor);
      const markerWord = pluralize(String(spec.dividend), 'marker', 'markers');
      const boxWord = pluralize(String(spec.divisor), 'box', 'boxes');
      return {
        category: 'Multi-Digit Division',
        grade: 4,
        standard: '4.NBT.B.6',
        operationSummary: clampSummary(`${a} ÷ ${b}`),
        requiredNumbers: uniqueTokens([a, b]),
        scenario: `A warehouse packs ${a} ${markerWord} equally into ${b} ${boxWord}. How many markers go in each box, and how many are left over?`,
        cluePhrases: [`${a} ${markerWord}`, `equally into ${b} ${boxWord}`, 'left over'],
        clueReason: `Divide place by place from left to right (${a} ÷ ${b}), carrying any leftover remainder to the next place right.`,
      };
    }

    case 'g4-angles-shapes': {
      if (spec.sub === 'protractor') {
        return {
          category: 'Measuring Angles',
          grade: 4,
          standard: '4.MD.C.6',
          operationSummary: clampSummary(`Measure & classify ${spec.deg}° angle`),
          requiredNumbers: uniqueTokens([String(spec.deg), '0']),
          scenario: `A solar panel tilts at ${spec.deg}° above the baseline ray. Read the protractor scale starting at 0° to classify and measure the ${spec.deg}° angle.`,
          cluePhrases: [`${spec.deg}°`, 'starting at 0°'],
          clueReason: `Follow the protractor scale that begins at 0° on the baseline ray and compare the opening to a 90° right corner.`,
        };
      }
      if (spec.sub === 'angle-sums') {
        if (spec.unknown === 'partB') {
          return {
            category: 'Additive Angles',
            grade: 4,
            standard: '4.MD.C.7',
            operationSummary: clampSummary(`${spec.partA}° + ? = ${spec.total}°`),
            requiredNumbers: uniqueTokens([String(spec.total), String(spec.partA)]),
            scenario: `Two adjacent angles combine to form ${withIndefiniteArticle(spec.total)} ${spec.total}° angle. If one angle measures ${spec.partA}°, what is the measure of the other angle?`,
            cluePhrases: [`${spec.total}°`, `${spec.partA}°`, 'other angle'],
            clueReason: `Adjacent non-overlapping angles add up to the total, so subtract the known part (${spec.total}° − ${spec.partA}°).`,
          };
        }
        if (spec.unknown === 'partA') {
          return {
            category: 'Additive Angles',
            grade: 4,
            standard: '4.MD.C.7',
            operationSummary: clampSummary(`? + ${spec.partB}° = ${spec.total}°`),
            requiredNumbers: uniqueTokens([String(spec.total), String(spec.partB)]),
            scenario: `Two adjacent angles combine to form ${withIndefiniteArticle(spec.total)} ${spec.total}° angle. If the second angle measures ${spec.partB}°, what is the measure of the first angle?`,
            cluePhrases: [`${spec.total}°`, `${spec.partB}°`, 'first angle'],
            clueReason: `Adjacent non-overlapping angles add up to the total, so subtract the known part (${spec.total}° − ${spec.partB}°).`,
          };
        }
        if (spec.unknown === 'total') {
          return {
            category: 'Additive Angles',
            grade: 4,
            standard: '4.MD.C.7',
            operationSummary: clampSummary(`${spec.partA}° + ${spec.partB}° = ?`),
            requiredNumbers: uniqueTokens([String(spec.partA), String(spec.partB)]),
            scenario: `Two adjacent angles measure ${spec.partA}° and ${spec.partB}° without overlapping. What is their combined total measure?`,
            cluePhrases: [`${spec.partA}°`, `${spec.partB}°`, 'combined total'],
            clueReason: `Adjacent non-overlapping angles add together: ${spec.partA}° + ${spec.partB}°.`,
          };
        }
        return {
          category: 'Additive Angles',
          grade: 4,
          standard: '4.MD.C.7',
          operationSummary: clampSummary(`${spec.partA}° + ${spec.partB}° = ${spec.total}°`),
          requiredNumbers: uniqueTokens([String(spec.partA), String(spec.partB), String(spec.total)]),
          scenario: `Two adjacent angles measuring ${spec.partA}° and ${spec.partB}° combine without overlapping to form ${withIndefiniteArticle(spec.total)} ${spec.total}° angle.`,
          cluePhrases: [`${spec.partA}°`, `${spec.partB}°`, `${spec.total}°`],
          clueReason: `Non-overlapping adjacent angles satisfy Part A + Part B = Total, so a missing part equals Total − Known Part.`,
        };
      }
      const shapeLower = spec.shapeName.toLowerCase();
      return {
        category: 'Lines & Symmetry',
        grade: 4,
        standard: '4.G.A.3',
        operationSummary: clampSummary(`Inspect symmetry of ${spec.shapeName}`),
        requiredNumbers: [],
        scenario: `An art student folds a paper ${shapeLower} to test which fold lines match both halves evenly. Inspect its parallel sides, perpendicular corners, and lines of symmetry.`,
        cluePhrases: [shapeLower, 'fold lines', 'lines of symmetry'],
        clueReason: `A line of symmetry folds ${articlePhrase(shapeLower)} so both halves match edge-to-edge with no overhanging corners.`,
      };
    }

    case 'g1-add-sub-data': {
      if (spec.sub === 'within-10') {
        if (spec.op === 'add') {
          const aStr = fmtInt(spec.a);
          const bStr = fmtInt(spec.b);
          const counterA = pluralize(String(spec.a), 'counter', 'counters');
          const counterB = pluralize(String(spec.b), 'counter', 'counters');
          return {
            category: 'Add Within 10',
            grade: 1,
            standard: '1.OA.C.5 / 1.OA.C.6',
            operationSummary: clampSummary(`${aStr} + ${bStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `Leo places ${aStr} red ${counterA} and ${bStr} yellow ${counterB} on a 10-frame. How many counters are on the 10-frame in all?`,
            cluePhrases: [`${aStr} red ${counterA}`, `${bStr} yellow ${counterB}`, 'in all'],
            clueReason: `Putting two groups together on a 10-frame means add: ${aStr} + ${bStr}.`,
          };
        }
        const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
        const aStr = fmtInt(subAVal);
        const bStr = fmtInt(subBVal);
        const counterA = pluralize(String(subAVal), 'counter', 'counters');
        const counterB = pluralize(String(subBVal), 'counter', 'counters');
        return {
          category: 'Subtract Within 10',
          grade: 1,
          standard: '1.OA.C.5 / 1.OA.C.6',
          operationSummary: clampSummary(`${aStr} − ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `Maya places ${aStr} ${counterA} on a 10-frame and takes away ${bStr} ${counterB}. How many counters remain on the 10-frame?`,
          cluePhrases: [`${aStr} ${counterA}`, `takes away ${bStr} ${counterB}`, 'remain'],
          clueReason: `Taking away ${bStr} from ${aStr} means subtract: ${aStr} − ${bStr}.`,
        };
      }
      const cA = fmtInt(spec.countA);
      const cB = fmtInt(spec.countB);
      const voteA = pluralize(String(spec.countA), 'vote', 'votes');
      const voteB = pluralize(String(spec.countB), 'vote', 'votes');
      if (spec.countA !== spec.countB) {
        const [moreCat, lessCat] = spec.countA > spec.countB ? [spec.catA, spec.catB] : [spec.catB, spec.catA];
        return {
          category: 'Organize Data',
          grade: 1,
          standard: '1.MD.C.4',
          operationSummary: clampSummary(`Compare ${moreCat} and ${lessCat} on ${spec.title}`),
          requiredNumbers: uniqueTokens([cA, cB]),
          scenario: `On the "${spec.title}" tally chart, ${spec.catA} got ${cA} ${voteA} and ${spec.catB} got ${cB} ${voteB}. How many more votes did ${moreCat} get than ${lessCat}?`,
          cluePhrases: [`${spec.catA} got ${cA} ${voteA}`, `${spec.catB} got ${cB} ${voteB}`, 'How many more'],
          clueReason: `Comparing two categories ("how many more") means subtract the smaller count from the larger count.`,
        };
      }
      return {
        category: 'Organize Data',
        grade: 1,
        standard: '1.MD.C.4',
        operationSummary: clampSummary(`${cA} + ${cB} on ${spec.title}`),
        requiredNumbers: uniqueTokens([cA, cB]),
        scenario: `On the "${spec.title}" tally chart, ${spec.catA} got ${cA} ${voteA} and ${spec.catB} got ${cB} ${voteB}. How many votes did ${spec.catA} and ${spec.catB} get altogether?`,
        cluePhrases: [`${spec.catA} got ${cA} ${voteA}`, `${spec.catB} got ${cB} ${voteB}`, 'altogether'],
        clueReason: `Finding the combined votes for two categories means add ${cA} + ${cB}.`,
      };
    }

    case 'g1-story-problems': {
      if (spec.sub === 'bond') {
        const aStr = fmtInt(spec.a);
        const bStr = fmtInt(spec.b);
        if (spec.bondKind === 'put-together') {
          const appleA = pluralize(String(spec.a), 'apple', 'apples');
          const appleB = pluralize(String(spec.b), 'apple', 'apples');
          return {
            category: 'Put Together Stories',
            grade: 1,
            standard: '1.OA.A.1',
            operationSummary: clampSummary(`${aStr} + ${bStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `A basket holds ${aStr} red ${appleA} and ${bStr} green ${appleB}. How many apples are in the basket altogether?`,
            cluePhrases: [`${aStr} red ${appleA}`, `${bStr} green ${appleB}`, 'altogether'],
            clueReason: `Combining two parts in a number bond finds the whole: ${aStr} + ${bStr}.`,
          };
        }
        if (spec.bondKind === 'take-apart') {
          const [wholeVal, partVal] = spec.a >= spec.b ? [spec.a, spec.b] : [spec.b, spec.a];
          const wStr = fmtInt(wholeVal);
          const pStr = fmtInt(partVal);
          const birdW = pluralize(String(wholeVal), 'bird', 'birds');
          const birdP = pluralize(String(partVal), 'bird', 'birds');
          return {
            category: 'Take Apart Stories',
            grade: 1,
            standard: '1.OA.A.1',
            operationSummary: clampSummary(`${wStr} − ${pStr}`),
            requiredNumbers: uniqueTokens([wStr, pStr]),
            scenario: `${wStr} ${birdW} sit on a fence, and ${pStr} ${birdP} fly away. How many birds stay on the fence?`,
            cluePhrases: [`${wStr} ${birdW}`, `${pStr} ${birdP} fly away`, 'stay on the fence'],
            clueReason: `Starting with the whole (${wStr}) and taking away one part (${pStr}) leaves the other part: ${wStr} − ${pStr}.`,
          };
        }
        if (spec.bondKind === 'unknown-addend') {
          if (spec.b >= spec.a) {
            const stickerA = pluralize(String(spec.a), 'sticker', 'stickers');
            const stickerB = pluralize(String(spec.b), 'sticker', 'stickers');
            return {
              category: 'Unknown Addend Stories',
              grade: 1,
              standard: '1.OA.A.1 / 1.OA.B.4',
              operationSummary: clampSummary(`${aStr} + ? = ${bStr}`),
              requiredNumbers: uniqueTokens([aStr, bStr]),
              scenario: `Maya has ${aStr} ${stickerA} and needs ${bStr} ${stickerB} in all to fill her chart. How many more stickers does Maya need?`,
              cluePhrases: [`${aStr} ${stickerA}`, `${bStr} ${stickerB} in all`, 'How many more'],
              clueReason: `You know one part (${aStr}) and the whole (${bStr}). Count on from ${aStr} or subtract ${bStr} − ${aStr}.`,
            };
          }
          const stickerA = pluralize(String(spec.a), 'sticker', 'stickers');
          const stickerB = pluralize(String(spec.b), 'sticker', 'stickers');
          return {
            category: 'Unknown Addend Stories',
            grade: 1,
            standard: '1.OA.A.1 / 1.OA.B.4',
            operationSummary: clampSummary(`${bStr} + ? = ${aStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `Maya needs ${aStr} ${stickerA} in all and already has ${bStr} ${stickerB}. How many more stickers does Maya need?`,
            cluePhrases: [`${aStr} ${stickerA} in all`, `already has ${bStr} ${stickerB}`, 'How many more'],
            clueReason: `You know the whole (${aStr}) and one part (${bStr}). Count on from ${bStr} or subtract ${aStr} − ${bStr}.`,
          };
        }
        const cVal = spec.c ?? 2;
        const cStr = fmtInt(cVal);
        const frogWord = pluralize(String(spec.a), 'frog', 'frogs');
        const turtleWord = pluralize(String(spec.b), 'turtle', 'turtles');
        const duckWord = pluralize(String(cVal), 'duck', 'ducks');
        return {
          category: 'Three-Addend Stories',
          grade: 1,
          standard: '1.OA.A.2',
          operationSummary: clampSummary(`${aStr} + ${bStr} + ${cStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr, cStr]),
          scenario: `At the pond, Leo counts ${aStr} ${frogWord}, ${bStr} ${turtleWord}, and ${cStr} ${duckWord}. How many animals does Leo count in all?`,
          cluePhrases: [`${aStr} ${frogWord}`, `${bStr} ${turtleWord}`, `${cStr} ${duckWord}`, 'in all'],
          clueReason: `Look for two numbers that make 10 first, then add the third number to find the total of all three addends.`,
        };
      }
      return {
        category: 'Equal Sign Balance',
        grade: 1,
        standard: '1.OA.D.7 / 1.OA.D.8',
        operationSummary: clampSummary(`Balance ${spec.leftText} and ${spec.rightText}`),
        requiredNumbers: uniqueTokens(extractNumberTokens(`${spec.leftText} ${spec.rightText}`)),
        scenario: `On a balance scale, the left pan shows ${spec.leftText} and the right pan shows ${spec.rightText}. Test whether both sides have the same value.`,
        cluePhrases: [spec.leftText, spec.rightText, 'same value'],
        clueReason: `The equal sign (=) means both sides have the exact same value, not "put the answer next."`,
      };
    }

    case 'g1-within-20': {
      const aStr = fmtInt(spec.a);
      const bStr = fmtInt(spec.b);
      if (spec.op === 'add') {
        const counterA = pluralize(String(spec.a), 'counter', 'counters');
        const counterB = pluralize(String(spec.b), 'counter', 'counters');
        return {
          category: 'Make a 10 Within 20',
          grade: 1,
          standard: '1.OA.B.3 / 1.OA.C.6',
          operationSummary: clampSummary(`${aStr} + ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `A double 10-frame has ${aStr} red ${counterA} and ${bStr} yellow ${counterB}. Use Make-a-10 to find how many counters there are in all.`,
          cluePhrases: [`${aStr} red ${counterA}`, `${bStr} yellow ${counterB}`, 'in all'],
          clueReason: `Fill the first 10-frame to make 10, then add the remaining counters in the second frame.`,
        };
      }
      if (spec.op === 'sub') {
        const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
        const subAStr = fmtInt(subAVal);
        const subBStr = fmtInt(subBVal);
        const beadA = pluralize(String(subAVal), 'bead', 'beads');
        const beadB = pluralize(String(subBVal), 'bead', 'beads');
        return {
          category: 'Subtract Within 20',
          grade: 1,
          standard: '1.OA.B.3 / 1.OA.C.6',
          operationSummary: clampSummary(`${subAStr} − ${subBStr}`),
          requiredNumbers: uniqueTokens([subAStr, subBStr]),
          scenario: `A 20-bead rekenrek starts with ${subAStr} ${beadA} and slides back ${subBStr} ${beadB}. How many beads remain?`,
          cluePhrases: [`${subAStr} ${beadA}`, `slides back ${subBStr} ${beadB}`, 'remain'],
          clueReason: `Step back to 10 first, then subtract any leftover beads from 10.`,
        };
      }
      if (spec.b >= spec.a) {
        const beadA = pluralize(String(spec.a), 'bead', 'beads');
        const beadB = pluralize(String(spec.b), 'bead', 'beads');
        return {
          category: 'Think Addition Within 20',
          grade: 1,
          standard: '1.OA.B.3 / 1.OA.C.6',
          operationSummary: clampSummary(`${aStr} + ? = ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `Priya has ${aStr} blue ${beadA} and adds green beads until she reaches ${bStr} ${beadB} in all. How many green beads did Priya add?`,
          cluePhrases: [`${aStr} blue ${beadA}`, `${bStr} ${beadB} in all`, 'green beads'],
          clueReason: `Bridge from ${aStr} to 10 and then up to ${bStr} (or subtract ${bStr} − ${aStr}) to find the missing addend.`,
        };
      }
      const beadTot = pluralize(String(spec.a), 'bead', 'beads');
      const beadPart = pluralize(String(spec.b), 'bead', 'beads');
      return {
        category: 'Think Addition Within 20',
        grade: 1,
        standard: '1.OA.B.3 / 1.OA.C.6',
        operationSummary: clampSummary(`${bStr} + ? = ${aStr}`),
        requiredNumbers: uniqueTokens([aStr, bStr]),
        scenario: `Priya has ${aStr} ${beadTot} in all. ${bStr} ${beadPart} are blue and the rest are green. How many green beads does Priya have?`,
        cluePhrases: [`${aStr} ${beadTot} in all`, `${bStr} ${beadPart}`, 'the rest are green'],
        clueReason: `Bridge from ${bStr} to 10 and then up to ${aStr} (or subtract ${aStr} − ${bStr}) to find the missing addend.`,
      };
    }

    case 'g1-numbers-to-99': {
      const aStr = fmtInt(spec.a);
      if (spec.sub === 'tens-ones') {
        return {
          category: 'Tens & Ones Place Value',
          grade: 1,
          standard: '1.NBT.B.2',
          operationSummary: clampSummary(`Decompose ${aStr} into tens and ones`),
          requiredNumbers: uniqueTokens([aStr, '10']),
          scenario: `A student builds ${aStr} using tens rods of 10 and single ones cubes. How many tens and ones make ${aStr}?`,
          cluePhrases: [aStr, 'tens rods of 10', 'ones cubes'],
          clueReason: `The left digit of ${aStr} tells how many groups of 10 (tens), and the right digit tells how many leftover ones.`,
        };
      }
      if (spec.sub === 'chart-120') {
        if (spec.b !== undefined) {
          const bStr = fmtInt(spec.b);
          return {
            category: 'Counting to 120',
            grade: 1,
            standard: '1.NBT.A.1',
            operationSummary: clampSummary(`Count from ${aStr} toward ${bStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `Start at ${aStr} on the 120-chart and count forward toward ${bStr}. Which numbers follow ${aStr} as you count by 1s?`,
            cluePhrases: [`Start at ${aStr}`, `toward ${bStr}`, '120-chart'],
            clueReason: `Each step right on the 120-chart adds 1, and each step down one row adds 10.`,
          };
        }
        return {
          category: '120-Chart Patterns',
          grade: 1,
          standard: '1.NBT.A.1',
          operationSummary: clampSummary(`Find neighbors of ${aStr} on 120-chart`),
          requiredNumbers: uniqueTokens([aStr, '1', '10']),
          scenario: `Locate ${aStr} on the 120-chart. Which numbers sit 1 step before, 1 step after, and 10 steps below ${aStr}?`,
          cluePhrases: [aStr, '120-chart', '10 steps below'],
          clueReason: `Moving right or left changes the ones by 1; moving down or up one row changes the tens by 10.`,
        };
      }
      const bVal = spec.b ?? spec.a;
      const bStr = fmtInt(bVal);
      const cubeA = pluralize(String(spec.a), 'cube', 'cubes');
      const cubeB = pluralize(String(bVal), 'cube', 'cubes');
      return {
        category: 'Comparing Two-Digit Numbers',
        grade: 1,
        standard: '1.NBT.B.3',
        operationSummary: clampSummary(`Compare ${aStr} and ${bStr}`),
        requiredNumbers: uniqueTokens([aStr, bStr]),
        scenario: `Tray A holds ${aStr} ${cubeA} and Tray B holds ${bStr} ${cubeB}. Compare ${aStr} and ${bStr} using <, =, or >.`,
        cluePhrases: [`${aStr} ${cubeA}`, `${bStr} ${cubeB}`, 'Compare'],
        clueReason: `Always compare the tens digits first; only compare the ones digits when both numbers have the same number of tens.`,
      };
    }

    case 'g1-adding-within-100': {
      const aStr = fmtInt(spec.a);
      const bStr = fmtInt(spec.b);
      if (spec.sub === 'add-tens') {
        const cubeA = pluralize(String(spec.a), 'cube', 'cubes');
        const cubeB = pluralize(String(spec.b), 'cube', 'cubes');
        return {
          category: 'Adding Multiples of 10',
          grade: 1,
          standard: '1.NBT.C.4',
          operationSummary: clampSummary(`${aStr} + ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `A bin holds ${aStr} ${cubeA}, and a student adds ${bStr} more ${cubeB} in tens rods. How many cubes are in the bin altogether?`,
          cluePhrases: [`${aStr} ${cubeA}`, `${bStr} more ${cubeB}`, 'altogether'],
          clueReason: `Add the tens rods together while keeping the ones cubes unchanged.`,
        };
      }
      if (spec.sub === 'sub-tens') {
        const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
        const subAStr = fmtInt(subAVal);
        const subBStr = fmtInt(subBVal);
        const bookA = pluralize(String(subAVal), 'book', 'books');
        const bookB = pluralize(String(subBVal), 'book', 'books');
        return {
          category: 'Subtracting Multiples of 10',
          grade: 1,
          standard: '1.NBT.C.6',
          operationSummary: clampSummary(`${subAStr} − ${subBStr}`),
          requiredNumbers: uniqueTokens([subAStr, subBStr]),
          scenario: `A shelf starts with ${subAStr} ${bookA} in bundles of 10, and ${subBStr} ${bookB} are checked out. How many books remain on the shelf?`,
          cluePhrases: [`${subAStr} ${bookA}`, `${subBStr} ${bookB}`, 'remain'],
          clueReason: `Subtract tens from tens just like single digits: think of ${subAStr} and ${subBStr} as numbers of tens.`,
        };
      }
      if (spec.sub === 'ten-more-less') {
        const isLess = spec.b < 0;
        const absB = Math.abs(spec.b) || 10;
        const absBStr = fmtInt(absB);
        if (isLess) {
          return {
            category: '10 Less Mentally',
            grade: 1,
            standard: '1.NBT.C.5',
            operationSummary: clampSummary(`${aStr} − ${absBStr}`),
            requiredNumbers: uniqueTokens([aStr, absBStr]),
            scenario: `Noah starts at ${aStr} on a 120-chart and jumps up one row to find ${absBStr} less. What number is ${absBStr} less than ${aStr}?`,
            cluePhrases: [`starts at ${aStr}`, `${absBStr} less`],
            clueReason: `Finding 10 less decreases the tens digit by 1 while keeping the ones digit identical.`,
          };
        }
        return {
          category: '10 More Mentally',
          grade: 1,
          standard: '1.NBT.C.5',
          operationSummary: clampSummary(`${aStr} + ${absBStr}`),
          requiredNumbers: uniqueTokens([aStr, absBStr]),
          scenario: `Maya starts at ${aStr} on a 120-chart and jumps down one row to find ${absBStr} more. What number is ${absBStr} more than ${aStr}?`,
          cluePhrases: [`starts at ${aStr}`, `${absBStr} more`],
          clueReason: `Finding 10 more increases the tens digit by 1 while keeping the ones digit identical.`,
        };
      }
      const beadA = pluralize(String(spec.a), 'bead', 'beads');
      const beadB = pluralize(String(spec.b), 'bead', 'beads');
      return {
        category: 'Making a New Ten',
        grade: 1,
        standard: '1.NBT.C.4',
        operationSummary: clampSummary(`${aStr} + ${bStr}`),
        requiredNumbers: uniqueTokens([aStr, bStr]),
        scenario: `A tray has ${aStr} ${beadA} and receives ${bStr} more ${beadB}. Combine tens and ones — bundling 10 ones into a new ten if needed — to find the total.`,
        cluePhrases: [`${aStr} ${beadA}`, `${bStr} more ${beadB}`, 'total'],
        clueReason: `Add the ones and tens; whenever the ones reach 10 or more, bundle 10 ones into 1 new ten.`,
      };
    }

    case 'g1-length-measurement': {
      const lenAStr = fmtInt(spec.lenA);
      const cubeA = pluralize(String(spec.lenA), 'unit cube', 'unit cubes');
      if (spec.sub === 'order-three') {
        const lenBVal = spec.lenB ?? spec.lenA + 2;
        const lenCVal = spec.lenC ?? spec.lenA + 4;
        const lenBStr = fmtInt(lenBVal);
        const lenCStr = fmtInt(lenCVal);
        const cubeB = pluralize(String(lenBVal), 'unit cube', 'unit cubes');
        const cubeC = pluralize(String(lenCVal), 'unit cube', 'unit cubes');
        return {
          category: 'Ordering Three Lengths',
          grade: 1,
          standard: '1.MD.A.1',
          operationSummary: clampSummary(`Order ${lenAStr}, ${lenBStr}, and ${lenCStr} cubes`),
          requiredNumbers: uniqueTokens([lenAStr, lenBStr, lenCStr]),
          scenario: `Three classroom items measure ${lenAStr} ${cubeA}, ${lenBStr} ${cubeB}, and ${lenCStr} ${cubeC} long. Order the three items from shortest to longest.`,
          cluePhrases: [`${lenAStr} ${cubeA}`, `${lenBStr} ${cubeB}`, `${lenCStr} ${cubeC}`, 'shortest to longest'],
          clueReason: `Align all items at the same start line and compare their lengths from fewest unit cubes to most unit cubes.`,
        };
      }
      const item = (spec.itemLabel ?? 'crayon').trim() || 'crayon';
      return {
        category: 'Measuring with Unit Cubes',
        grade: 1,
        standard: '1.MD.A.2',
        operationSummary: clampSummary(`Measure ${item} (${lenAStr} cubes)`),
        requiredNumbers: uniqueTokens([lenAStr]),
        scenario: `${articlePhrase(item, true)} stretches across ${lenAStr} same-size ${cubeA} laid end-to-end with zero gaps and zero overlaps. How many unit cubes long is the ${item}?`,
        cluePhrases: [`${lenAStr} same-size ${cubeA}`, 'end-to-end', 'zero gaps'],
        clueReason: `Count every same-size unit cube from the left end to the right end without leaving gaps or overlaps.`,
      };
    }

    case 'g1-geometry-time': {
      if (spec.sub === 'shapes') {
        const shapeLower = spec.label.trim().toLowerCase() || 'triangle';
        const aStr = fmtInt(spec.valueA);
        const sideWord = pluralize(String(spec.valueA), 'side', 'sides');
        if (spec.valueB !== undefined) {
          const bStr = fmtInt(spec.valueB);
          const cornerWord = pluralize(String(spec.valueB), 'corner', 'corners');
          return {
            category: 'Defining Shape Attributes',
            grade: 1,
            standard: '1.G.A.1 / 1.G.A.2',
            operationSummary: clampSummary(`Inspect ${shapeLower} (${aStr} ${sideWord}, ${bStr} ${cornerWord})`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `An attribute card describes a closed ${shapeLower} with ${aStr} straight ${sideWord} and ${bStr} ${cornerWord}. Check its defining attributes regardless of color or size.`,
            cluePhrases: [shapeLower, `${aStr} straight ${sideWord}`, `${bStr} ${cornerWord}`],
            clueReason: `Defining attributes like straight sides and corners stay the same even when color, size, or rotation changes.`,
          };
        }
        return {
          category: 'Defining Shape Attributes',
          grade: 1,
          standard: '1.G.A.1 / 1.G.A.2',
          operationSummary: clampSummary(`Inspect ${shapeLower} (${aStr})`),
          requiredNumbers: uniqueTokens([aStr]),
          scenario: `An attribute card describes ${articlePhrase(shapeLower)} with ${aStr} defining ${sideWord} or faces. Check its defining attributes regardless of color or size.`,
          cluePhrases: [shapeLower, `${aStr} defining`],
          clueReason: `Defining attributes stay unchanged when you turn a shape or change its color or size.`,
        };
      }
      if (spec.sub === 'shares') {
        const shapeWord = spec.label.trim() ? spec.label.trim().toLowerCase() : 'circle';
        const parts = spec.valueA;
        const shareName = parts === 2 ? 'halves' : parts === 4 ? 'fourths' : 'equal shares';
        const partWord = pluralize(String(parts), 'equal share', 'equal shares');
        if (spec.valueB !== undefined && spec.valueB > 0) {
          const shadedWord = pluralize(String(spec.valueB), 'part', 'parts');
          return {
            category: 'Halves & Fourths',
            grade: 1,
            standard: '1.G.A.3',
            operationSummary: clampSummary(`${spec.valueB} of ${parts} equal shares (${shareName})`),
            requiredNumbers: uniqueTokens([String(parts), String(spec.valueB)]),
            scenario: `Two friends cut ${withIndefiniteArticle(shapeWord)} ${shapeWord} waffle into ${parts} ${partWord} (${shareName}) and shade ${spec.valueB} ${shadedWord}. Name the equal shares of the whole ${shapeWord}.`,
            cluePhrases: [shapeWord, `${parts} ${partWord}`, shareName],
            clueReason: `Equal shares must be the exact same size: 2 equal shares make halves and 4 equal shares make fourths (quarters).`,
          };
        }
        return {
          category: 'Halves & Fourths',
          grade: 1,
          standard: '1.G.A.3',
          operationSummary: clampSummary(`Partition ${shapeWord} into ${parts} ${shareName}`),
          requiredNumbers: uniqueTokens([String(parts)]),
          scenario: `A student folds ${withIndefiniteArticle(shapeWord)} ${shapeWord} paper into ${parts} ${partWord} called ${shareName}. Check that every share is the exact same size.`,
          cluePhrases: [shapeWord, `${parts} ${partWord}`, shareName],
          clueReason: `Cutting ${articlePhrase(shapeWord)} into more equal shares makes smaller pieces: fourths are smaller than halves of the same whole.`,
        };
      }
      const minute = Math.max(0, Math.min(59, Math.round(spec.valueB ?? 0)));
      const timeStr = `${spec.valueA}:${String(minute).padStart(2, '0')}`;
      const rawLabel = spec.label.trim();
      const eventName = rawLabel && rawLabel !== timeStr ? rawLabel : 'Story Time';
      return {
        category: 'Hour & Half-Hour Time',
        grade: 1,
        standard: '1.MD.B.3',
        operationSummary: clampSummary(`Show ${timeStr} on the clock`),
        requiredNumbers: uniqueTokens(extractNumberTokens(timeStr)),
        scenario: `${eventName} begins at ${timeStr}. Point the short hour hand and the long minute hand to show ${timeStr} on the analog clock.`,
        cluePhrases: [`begins at ${timeStr}`, 'short hour hand', 'long minute hand'],
        clueReason: `On the hour (:00), the minute hand points at 12; at half past (:30), the minute hand points at 6 and the hour hand sits halfway between hours.`,
      };
    }

    case 'g2-add-sub-data': {
      if (spec.sub === 'within-20') {
        const aStr = fmtInt(spec.a);
        const bStr = fmtInt(spec.b);
        if (spec.op === 'add') {
          const appleA = pluralize(String(spec.a), 'apple', 'apples');
          const appleB = pluralize(String(spec.b), 'apple', 'apples');
          return {
            category: 'Add Within 20',
            grade: 2,
            standard: '2.OA.A.1 / 2.OA.B.2',
            operationSummary: clampSummary(`${aStr} + ${bStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `Leo puts ${aStr} red ${appleA} and ${bStr} green ${appleB} in a basket. How many apples are in the basket in all?`,
            cluePhrases: [`${aStr} red ${appleA}`, `${bStr} green ${appleB}`, 'in all'],
            clueReason: `Putting two groups together means add: ${aStr} + ${bStr}. Try making a 10 or counting on!`,
          };
        }
        if (spec.op === 'sub') {
          const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
          const subAStr = fmtInt(subAVal);
          const subBStr = fmtInt(subBVal);
          const stickerA = pluralize(String(subAVal), 'sticker', 'stickers');
          const stickerB = pluralize(String(subBVal), 'sticker', 'stickers');
          return {
            category: 'Subtract Within 20',
            grade: 2,
            standard: '2.OA.A.1 / 2.OA.B.2',
            operationSummary: clampSummary(`${subAStr} − ${subBStr}`),
            requiredNumbers: uniqueTokens([subAStr, subBStr]),
            scenario: `Nora has ${subAStr} ${stickerA} and gives ${subBStr} ${stickerB} to a friend. How many stickers does Nora have left?`,
            cluePhrases: [`${subAStr} ${stickerA}`, `gives ${subBStr} ${stickerB}`, 'have left'],
            clueReason: `Taking away ${subBStr} from ${subAStr} means subtract: ${subAStr} − ${subBStr}.`,
          };
        }
        if (spec.b >= spec.a) {
          const crayA = pluralize(String(spec.a), 'crayon', 'crayons');
          const crayTot = pluralize(String(spec.b), 'crayon', 'crayons');
          return {
            category: 'Missing Addend Within 20',
            grade: 2,
            standard: '2.OA.A.1 / 2.OA.B.2',
            operationSummary: clampSummary(`${aStr} + ? = ${bStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `Maya has ${aStr} blue ${crayA} and some yellow crayons. She has ${bStr} ${crayTot} in all. How many yellow crayons does Maya have?`,
            cluePhrases: [`${aStr} blue ${crayA}`, `${bStr} ${crayTot} in all`, 'some yellow crayons'],
            clueReason: `You know one part (${aStr}) and the total (${bStr}). Count on from ${aStr} or subtract ${bStr} − ${aStr} to find the missing part.`,
          };
        }
        const crayTot = pluralize(String(spec.a), 'crayon', 'crayons');
        const crayB = pluralize(String(spec.b), 'crayon', 'crayons');
        return {
          category: 'Missing Addend Within 20',
          grade: 2,
          standard: '2.OA.A.1 / 2.OA.B.2',
          operationSummary: clampSummary(`${bStr} + ? = ${aStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `Maya has ${aStr} ${crayTot} in all. ${bStr} ${crayB} are blue and the rest are yellow. How many yellow crayons does Maya have?`,
          cluePhrases: [`${aStr} ${crayTot} in all`, `${bStr} ${crayB}`, 'the rest are yellow'],
          clueReason: `You know the total (${aStr}) and one part (${bStr}). Count on from ${bStr} or subtract ${aStr} − ${bStr} to find the missing part.`,
        };
      }
      const cA = fmtInt(spec.countA);
      const cB = fmtInt(spec.countB);
      const voteA = pluralize(String(spec.countA), 'vote', 'votes');
      const voteB = pluralize(String(spec.countB), 'vote', 'votes');
      if (spec.countA !== spec.countB) {
        const [moreCat, lessCat] = spec.countA > spec.countB ? [spec.catA, spec.catB] : [spec.catB, spec.catA];
        return {
          category: 'Picture & Bar Graphs',
          grade: 2,
          standard: '2.MD.D.10',
          operationSummary: clampSummary(`Compare ${moreCat} and ${lessCat} on ${spec.title}`),
          requiredNumbers: uniqueTokens([cA, cB]),
          scenario: `On the "${spec.title}" graph, ${spec.catA} got ${cA} ${voteA} and ${spec.catB} got ${cB} ${voteB}. How many more votes did ${moreCat} get than ${lessCat}?`,
          cluePhrases: [`${spec.catA} got ${cA} ${voteA}`, `${spec.catB} got ${cB} ${voteB}`, 'How many more'],
          clueReason: `Comparing two bars or picture rows ("how many more") means subtract the smaller count from the larger count.`,
        };
      }
      return {
        category: 'Picture & Bar Graphs',
        grade: 2,
        standard: '2.MD.D.10',
        operationSummary: clampSummary(`${cA} + ${cB} on ${spec.title}`),
        requiredNumbers: uniqueTokens([cA, cB]),
        scenario: `On the "${spec.title}" graph, ${spec.catA} got ${cA} ${voteA} and ${spec.catB} got ${cB} ${voteB}. How many votes did ${spec.catA} and ${spec.catB} get altogether?`,
        cluePhrases: [`${spec.catA} got ${cA} ${voteA}`, `${spec.catB} got ${cB} ${voteB}`, 'altogether'],
        clueReason: `Finding the combined votes for two categories on a 1:1 graph means add ${cA} + ${cB}.`,
      };
    }

    case 'g2-add-sub-100': {
      const aStr = fmtInt(spec.a);
      const bStr = fmtInt(spec.b);
      if (spec.op === 'add') {
        const beadA = pluralize(String(spec.a), 'bead', 'beads');
        const beadB = pluralize(String(spec.b), 'bead', 'beads');
        return {
          category: 'Add Within 100',
          grade: 2,
          standard: '2.NBT.B.5 / 2.OA.A.1',
          operationSummary: clampSummary(`${aStr} + ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `A craft box holds ${aStr} blue ${beadA} and ${bStr} yellow ${beadB}. How many beads are in the box in all?`,
          cluePhrases: [`${aStr} blue ${beadA}`, `${bStr} yellow ${beadB}`, 'in all'],
          clueReason: `Add the ones and tens in ${aStr} + ${bStr}. If you make 10 ones, bundle them into 1 new ten!`,
        };
      }
      const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
      const subAStr = fmtInt(subAVal);
      const subBStr = fmtInt(subBVal);
      const cardA = pluralize(String(subAVal), 'card', 'cards');
      const cardB = pluralize(String(subBVal), 'card', 'cards');
      return {
        category: 'Subtract Within 100',
        grade: 2,
        standard: '2.NBT.B.5 / 2.OA.A.1',
        operationSummary: clampSummary(`${subAStr} − ${subBStr}`),
        requiredNumbers: uniqueTokens([subAStr, subBStr]),
        scenario: `Eli had ${subAStr} game ${cardA} and traded ${subBStr} ${cardB} at recess. How many game cards does Eli have left?`,
        cluePhrases: [`${subAStr} game ${cardA}`, `traded ${subBStr} ${cardB}`, 'have left'],
        clueReason: `Subtract ${subBStr} from ${subAStr}. If there are not enough ones on top, unbundle 1 ten into 10 ones first!`,
      };
    }

    case 'g2-measuring-length': {
      const unitSingular = spec.unit === 'in' ? 'inch' : 'centimeter';
      const unitPlural = spec.unit === 'in' ? 'inches' : 'centimeters';
      const unitWordA = pluralize(String(spec.lenA), unitSingular, unitPlural);
      const item = (spec.itemLabel ?? 'pencil').trim() || 'pencil';
      const lenAStr = fmtInt(spec.lenA);
      if (spec.sub === 'measure') {
        const rulerPhrase = spec.unit === 'in' ? 'an inch ruler' : 'a centimeter ruler';
        const rulerClue = spec.unit === 'in' ? 'inch ruler' : 'centimeter ruler';
        return {
          category: 'Measuring Length',
          grade: 2,
          standard: '2.MD.A.1',
          operationSummary: clampSummary(`Measure ${lenAStr} ${spec.unit}`),
          requiredNumbers: uniqueTokens([lenAStr, '0']),
          scenario: `${withIndefiniteArticle(item, true)} ${item} stretches from 0 to ${lenAStr} ${unitWordA} on ${rulerPhrase}. Count the equal unit spaces from 0 to check the ${lenAStr}-${spec.unit} length.`,
          cluePhrases: [`from 0 to ${lenAStr} ${unitWordA}`, rulerClue],
          clueReason: `Line up the left end at 0 (not the edge of the ruler) and count each ${unitSingular} space to the right end.`,
        };
      }
      const lenBVal = spec.lenB ?? Math.max(1, spec.lenA - 2);
      const lenBStr = fmtInt(lenBVal);
      const unitWordB = pluralize(String(lenBVal), unitSingular, unitPlural);
      const cmpWord = spec.lenA >= lenBVal ? 'longer' : 'shorter';
      return {
        category: 'Comparing Lengths',
        grade: 2,
        standard: '2.MD.A.4',
        operationSummary: clampSummary(`Compare ${lenAStr} ${spec.unit} and ${lenBStr} ${spec.unit}`),
        requiredNumbers: uniqueTokens([lenAStr, lenBStr]),
        scenario: `${withIndefiniteArticle(item, true)} ${item} is ${lenAStr} ${unitWordA} long and a marker is ${lenBStr} ${unitWordB} long. How many ${unitPlural} ${cmpWord} is the ${item} than the marker?`,
        cluePhrases: [`${lenAStr} ${unitWordA}`, `${lenBStr} ${unitWordB}`, cmpWord],
        clueReason: `To compare two lengths measured in ${unitPlural}, subtract the shorter length from the longer length.`,
      };
    }

    case 'g2-number-line-ops': {
      const [subStart, subChange] = spec.op === 'sub' ? orderSubNumbers(spec.start, spec.change) : [spec.start, spec.change];
      const startStr = fmtInt(subStart);
      const changeStr = fmtInt(subChange);
      if (spec.missingJump) {
        const targetStr = fmtInt(
          spec.op === 'add' ? subStart + subChange : subStart - subChange
        );
        const dirWord = spec.op === 'add' ? 'forward' : 'backward';
        return {
          category: spec.op === 'add' ? 'Number Line Addition' : 'Number Line Subtraction',
          grade: 2,
          standard: '2.MD.B.6 / 2.NBT.B.5',
          operationSummary: clampSummary(`${startStr} ${spec.op === 'add' ? '+' : '−'} ? = ${targetStr}`),
          requiredNumbers: uniqueTokens([startStr, targetStr]),
          scenario: `A frog starts at ${startStr} on an open number line and hops ${dirWord} to land on ${targetStr}. How many spaces did the frog jump?`,
          cluePhrases: [`starts at ${startStr}`, `hops ${dirWord}`, `land on ${targetStr}`],
          clueReason: `Bridge by friendly tens and ones from ${startStr} to ${targetStr} to find the missing jump.`,
        };
      }
      const stepWord = pluralize(String(subChange), 'space', 'spaces');
      if (spec.op === 'add') {
        return {
          category: 'Number Line Addition',
          grade: 2,
          standard: '2.MD.B.6 / 2.NBT.B.5',
          operationSummary: clampSummary(`${startStr} + ${changeStr}`),
          requiredNumbers: uniqueTokens([startStr, changeStr]),
          scenario: `A frog starts at ${startStr} on an open number line and hops forward ${changeStr} ${stepWord}. What number does the frog land on?`,
          cluePhrases: [`starts at ${startStr}`, `hops forward ${changeStr} ${stepWord}`],
          clueReason: `Hopping forward adds on the number line. Try jumping by friendly +10 hops first, then +1 hops!`,
        };
      }
      return {
        category: 'Number Line Subtraction',
        grade: 2,
        standard: '2.MD.B.6 / 2.NBT.B.5',
        operationSummary: clampSummary(`${startStr} − ${changeStr}`),
        requiredNumbers: uniqueTokens([startStr, changeStr]),
        scenario: `A frog starts at ${startStr} on an open number line and hops backward ${changeStr} ${stepWord}. What number does the frog land on?`,
        cluePhrases: [`starts at ${startStr}`, `hops backward ${changeStr} ${stepWord}`],
        clueReason: `Hopping backward subtracts on the number line. Try jumping back by −10 hops first, then −1 hops!`,
      };
    }

    case 'g2-numbers-to-1000': {
      const aStr = fmtInt(spec.a);
      if (spec.sub === 'place-value') {
        const stickerWord = pluralize(String(spec.a), 'sticker', 'stickers');
        return {
          category: 'Place Value to 1,000',
          grade: 2,
          standard: '2.NBT.A.1 / 2.NBT.A.3',
          operationSummary: clampSummary(`Build ${aStr} with hundreds, tens, and ones`),
          requiredNumbers: uniqueTokens([aStr, '100', '10']),
          scenario: `A school store has ${aStr} ${stickerWord} packed in boxes of 100, rolls of 10, and single ones. Show ${aStr} with base-ten blocks and expanded form.`,
          cluePhrases: [`${aStr} ${stickerWord}`, 'boxes of 100', 'rolls of 10'],
          clueReason: `Read the hundreds, tens, and ones digits of ${aStr} from left to right. Remember 10 tens bundle to make 1 hundred!`,
        };
      }
      if (spec.sub === 'skip-count') {
        const step = spec.step ?? 10;
        const targetText = spec.b !== undefined ? ` toward ${fmtInt(spec.b)}` : '';
        return {
          category: 'Skip-Counting Within 1,000',
          grade: 2,
          standard: '2.NBT.A.2',
          operationSummary: clampSummary(`Skip-count from ${aStr} by ${step}s`),
          requiredNumbers: uniqueTokens([
            aStr,
            String(step),
            ...(spec.b !== undefined ? [fmtInt(spec.b)] : []),
          ]),
          scenario: `A bunny starts at ${aStr} and skip-counts forward by ${step}s${targetText}. Which numbers come next in the skip-count pattern?`,
          cluePhrases: [`starts at ${aStr}`, `skip-counts forward by ${step}s`],
          clueReason: `Each hop adds ${step}. Watch which place-value digit changes and regroup when you cross a ten or a hundred!`,
        };
      }
      const bVal = spec.b ?? spec.a;
      const bStr = fmtInt(bVal);
      const marbleA = pluralize(String(spec.a), 'marble', 'marbles');
      const marbleB = pluralize(String(bVal), 'marble', 'marbles');
      return {
        category: 'Comparing 3-Digit Numbers',
        grade: 2,
        standard: '2.NBT.A.4',
        operationSummary: clampSummary(`Compare ${aStr} and ${bStr}`),
        requiredNumbers: uniqueTokens([aStr, bStr]),
        scenario: `Jar A holds ${aStr} ${marbleA} and Jar B holds ${bStr} ${marbleB}. Compare ${aStr} and ${bStr} using <, =, or >.`,
        cluePhrases: [`${aStr} ${marbleA}`, `${bStr} ${marbleB}`, 'Compare'],
        clueReason: `Compare the hundreds digits first. If they match, compare the tens digits, then the ones digits.`,
      };
    }

    case 'g2-geometry-time-money': {
      if (spec.sub === 'time') {
        const minute = Math.max(0, Math.min(59, Math.round(spec.valueB ?? 0)));
        const timeStr = `${spec.valueA}:${String(minute).padStart(2, '0')}`;
        const rawLabel = spec.label.trim();
        const eventName = rawLabel && rawLabel !== timeStr ? rawLabel : 'Reading Circle';
        return {
          category: 'Time to 5 Minutes',
          grade: 2,
          standard: '2.MD.C.7',
          operationSummary: clampSummary(`Show ${timeStr} on the clock`),
          requiredNumbers: uniqueTokens(extractNumberTokens(timeStr)),
          scenario: `${eventName} begins at ${timeStr}. Point the short hour hand and count by 5s with the long minute hand to show ${timeStr}.`,
          cluePhrases: [`begins at ${timeStr}`, 'short hour hand', 'count by 5s'],
          clueReason: `Read the short hour hand first, then count by 5s around the clock from 12 to place the long minute hand.`,
        };
      }
      if (spec.sub === 'money') {
        const itemName = spec.label.trim() || 'notebook';
        const aStr = fmtInt(spec.valueA);
        const centA = pluralize(String(spec.valueA), 'cent', 'cents');
        if (spec.valueB !== undefined) {
          const bStr = fmtInt(spec.valueB);
          const centB = pluralize(String(spec.valueB), 'cent', 'cents');
          return {
            category: 'Coins & Money',
            grade: 2,
            standard: '2.MD.C.8',
            operationSummary: clampSummary(`${aStr}¢ + ${bStr}¢`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `Ava has ${aStr} ${centA} in her pocket and finds ${bStr} ${centB} more to buy ${articlePhrase(itemName)}. How many cents does Ava have altogether?`,
            cluePhrases: [`${aStr} ${centA}`, `${bStr} ${centB}`, 'altogether'],
            clueReason: `Combine both amounts by adding the coin values (quarters 25¢, dimes 10¢, nickels 5¢, pennies 1¢).`,
          };
        }
        return {
          category: 'Coins & Money',
          grade: 2,
          standard: '2.MD.C.8',
          operationSummary: clampSummary(`Make ${aStr}¢ with coins`),
          requiredNumbers: uniqueTokens([aStr]),
          scenario: `${articlePhrase(itemName, true)} at the class store costs ${aStr} ${centA}. Build ${aStr}¢ using quarters, dimes, nickels, and pennies.`,
          cluePhrases: [`${aStr} ${centA}`, 'quarters, dimes, nickels, and pennies'],
          clueReason: `Start with the largest-value coins first (25¢ quarters, 10¢ dimes, 5¢ nickels, 1¢ pennies) and skip-count up to ${aStr}¢.`,
        };
      }
      const shapeWord = spec.label.trim() ? spec.label.trim().toLowerCase() : 'rectangle';
      const parts = spec.valueA;
      const shareName = parts === 2 ? 'halves' : parts === 3 ? 'thirds' : parts === 4 ? 'fourths' : 'equal shares';
      const partWord = pluralize(String(parts), 'equal share', 'equal shares');
      if (spec.valueB !== undefined && spec.valueB > 0) {
        const shadedWord = pluralize(String(spec.valueB), 'part', 'parts');
        return {
          category: 'Shapes & Equal Shares',
          grade: 2,
          standard: '2.G.A.3',
          operationSummary: clampSummary(`${spec.valueB} of ${parts} equal shares (${shareName})`),
          requiredNumbers: uniqueTokens([String(parts), String(spec.valueB)]),
          scenario: `A chef cuts ${withIndefiniteArticle(shapeWord)} ${shapeWord} pizza into ${parts} ${partWord} (${shareName}) and tops ${spec.valueB} ${shadedWord}. Name the equal shares of the whole ${shapeWord}.`,
          cluePhrases: [shapeWord, `${parts} ${partWord}`, shareName],
          clueReason: `Equal shares must all be the exact same size: 2 shares make halves, 3 make thirds, and 4 make fourths.`,
        };
      }
      return {
        category: 'Shapes & Equal Shares',
        grade: 2,
        standard: '2.G.A.3',
        operationSummary: clampSummary(`Partition ${shapeWord} into ${parts} ${shareName}`),
        requiredNumbers: uniqueTokens([String(parts)]),
        scenario: `A student folds ${withIndefiniteArticle(shapeWord)} ${shapeWord} paper into ${parts} ${partWord} called ${shareName}. Check that every piece is the exact same size.`,
        cluePhrases: [shapeWord, `${parts} ${partWord}`, shareName],
        clueReason: `Partitioning ${articlePhrase(shapeWord)} into ${parts} equal parts makes ${shareName} — different shapes of parts can still have equal area.`,
      };
    }

    case 'g2-add-sub-1000-arrays': {
      if (spec.sub === 'add-sub-1000') {
        const op = spec.op ?? 'add';
        const aStr = fmtInt(spec.a);
        const bVal = spec.b ?? 100;
        const bStr = fmtInt(bVal);
        if (op === 'add') {
          const bookA = pluralize(String(spec.a), 'book', 'books');
          const bookB = pluralize(String(bVal), 'book', 'books');
          return {
            category: 'Add Within 1,000',
            grade: 2,
            standard: '2.NBT.B.7',
            operationSummary: clampSummary(`${aStr} + ${bStr}`),
            requiredNumbers: uniqueTokens([aStr, bStr]),
            scenario: `A school library has ${aStr} story ${bookA} and ${bStr} science ${bookB}. How many books are in the library in all?`,
            cluePhrases: [`${aStr} story ${bookA}`, `${bStr} science ${bookB}`, 'in all'],
            clueReason: `Add ones, tens, and hundreds in ${aStr} + ${bStr}, bundling 10 ones into 1 ten or 10 tens into 1 hundred when needed.`,
          };
        }
        const [subAVal, subBVal] = orderSubNumbers(spec.a, bVal);
        const subAStr = fmtInt(subAVal);
        const subBStr = fmtInt(subBVal);
        const seedA = pluralize(String(subAVal), 'seed', 'seeds');
        const seedB = pluralize(String(subBVal), 'seed', 'seeds');
        return {
          category: 'Subtract Within 1,000',
          grade: 2,
          standard: '2.NBT.B.7',
          operationSummary: clampSummary(`${subAStr} − ${subBStr}`),
          requiredNumbers: uniqueTokens([subAStr, subBStr]),
          scenario: `A garden club started with ${subAStr} flower ${seedA} and planted ${subBStr} ${seedB}. How many seeds are left in the packet?`,
          cluePhrases: [`${subAStr} flower ${seedA}`, `planted ${subBStr} ${seedB}`, 'are left'],
          clueReason: `Subtract ${subBStr} from ${subAStr} place by place, unbundling 1 ten or 1 hundred if a top place needs more.`,
        };
      }
      if (spec.sub === 'odd-even') {
        const aStr = fmtInt(spec.a);
        const cubeWord = pluralize(String(spec.a), 'cube', 'cubes');
        return {
          category: 'Odd & Even Numbers',
          grade: 2,
          standard: '2.OA.C.3',
          operationSummary: clampSummary(`Test if ${aStr} is even or odd`),
          requiredNumbers: uniqueTokens([aStr]),
          scenario: `A student lines up ${aStr} ${cubeWord} in pairs to test whether ${aStr} is even or odd. Can all ${aStr} ${cubeWord} pair up with none left over?`,
          cluePhrases: [`${aStr} ${cubeWord}`, 'in pairs', 'even or odd'],
          clueReason: `Even numbers make equal pairs (or two equal groups) with 0 left over; odd numbers always leave 1 extra.`,
        };
      }
      const rows = spec.a;
      const cols = spec.b ?? spec.a;
      const rowWord = pluralize(String(rows), 'row', 'rows');
      const tileWord = pluralize(String(cols), 'tile', 'tiles');
      return {
        category: 'Rectangular Arrays',
        grade: 2,
        standard: '2.OA.C.4',
        operationSummary: clampSummary(`${rows} rows of ${cols}`),
        requiredNumbers: uniqueTokens([String(rows), String(cols)]),
        scenario: `A classroom rug has ${rows} ${rowWord} with ${cols} ${tileWord} in each row. Write a repeated addition equation to find the total number of tiles.`,
        cluePhrases: [`${rows} ${rowWord}`, `${cols} ${tileWord} in each row`, 'repeated addition'],
        clueReason: `Count the equal groups by adding ${cols} a total of ${rows} times (or adding ${rows} a total of ${cols} times).`,
      };
    }

    case 'gk-counting-10': {
      const countStr = fmtInt(spec.count);
      const rawItem = (spec.itemWord ?? 'stars').trim() || 'stars';
      const pluralRawItem = pluralizeNoun(rawItem);
      const itemLabel = spec.count === 1 ? singularizeUnit(pluralRawItem) : pluralRawItem;
      if (spec.sub === 'count-forward') {
        const start = spec.start ?? 3;
        const startStr = fmtInt(start);
        const step = Math.max(1, spec.count - start);
        const stepStr = fmtInt(step);
        const stepWord = step === 1 ? 'step' : 'steps';
        return {
          category: 'Count Forward Within 10',
          grade: 0,
          standard: 'K.CC.A.2',
          operationSummary: clampSummary(`Start at ${startStr}, count forward ${stepStr}`),
          requiredNumbers: uniqueTokens([startStr, stepStr]),
          scenario: `Leo starts at ${startStr} on the number mat and counts forward ${stepStr} ${stepWord}. What number does Leo say last?`,
          cluePhrases: [`starts at ${startStr}`, `counts forward ${stepStr} ${stepWord}`],
          clueReason: `Hold ${startStr} in your head and count forward ${stepStr} ${stepWord} without recounting from 1.`,
        };
      }
      return {
        category: 'Counting & Subitizing 1–10',
        grade: 0,
        standard: 'K.CC.B.4',
        operationSummary: clampSummary(`Count ${countStr} ${itemLabel} on 10-frame`),
        requiredNumbers: uniqueTokens([countStr]),
        scenario: `Maya lines up ${countStr} ${itemLabel} on a counting mat. Touch and count each one once to check how many ${pluralRawItem} there are in all.`,
        cluePhrases: [`${countStr} ${itemLabel}`, 'how many', 'in all'],
        clueReason: `Say one number word for each object. The last number word (${countStr}) tells how many in all.`,
      };
    }

    case 'gk-compare-numbers': {
      const aStr = fmtInt(spec.a);
      const bStr = fmtInt(spec.b);
      if (spec.sub === 'compare-numerals') {
        return {
          category: 'Compare Numerals 1–10',
          grade: 0,
          standard: 'K.CC.C.7',
          operationSummary: clampSummary(`Compare ${aStr} and ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `Card A shows the number ${aStr} and Card B shows the number ${bStr}. Which number is greater, or are they the same?`,
          cluePhrases: [`number ${aStr}`, `number ${bStr}`, 'greater'],
          clueReason: `Numbers farther to the right on the 0–10 counting line are greater; equal numbers name the same spot.`,
        };
      }
      const rawA = (spec.itemA ?? 'bears').trim() || 'bears';
      const rawB = (spec.itemB ?? 'frogs').trim() || 'frogs';
      const itemA = spec.a === 1 ? singularizeUnit(rawA) : rawA;
      const itemB = spec.b === 1 ? singularizeUnit(rawB) : rawB;
      return {
        category: 'Compare Groups 1–10',
        grade: 0,
        standard: 'K.CC.C.6',
        operationSummary: clampSummary(`Compare ${aStr} ${itemA} and ${bStr} ${itemB}`),
        requiredNumbers: uniqueTokens([aStr, bStr]),
        scenario: `There ${spec.a === 1 ? 'is' : 'are'} ${aStr} ${itemA} in Basket A and ${bStr} ${itemB} in Basket B. Does Basket A have more, fewer, or the same number as Basket B?`,
        cluePhrases: [`${aStr} ${itemA}`, `${bStr} ${itemB}`, 'more, fewer, or the same'],
        clueReason: `Match objects one-to-one between Basket A and Basket B to see which group has extra objects left over.`,
      };
    }

    case 'gk-flat-shapes': {
      const shapeLower = spec.shapeName.trim().toLowerCase() || 'triangle';
      if (spec.sub === 'position') {
        const pos = (spec.positionWord ?? 'above').trim() || 'above';
        return {
          category: 'Positions & Shapes',
          grade: 0,
          standard: 'K.G.A.1',
          operationSummary: clampSummary(`Describe ${shapeLower} ${pos} anchor`),
          requiredNumbers: [],
          scenario: `On the classroom mat, ${articlePhrase(shapeLower)} sits ${pos} the picture box. Use position words to tell where the ${shapeLower} is located.`,
          cluePhrases: [shapeLower, pos, 'located'],
          clueReason: `Position words like "${pos}" tell where an object sits without changing its shape.`,
        };
      }
      const sidesStr = fmtInt(spec.sides);
      const sideWord = spec.sides === 1 ? 'straight side' : 'straight sides';
      return {
        category: 'Flat 2D Shapes',
        grade: 0,
        standard: 'K.G.A.2',
        operationSummary: clampSummary(`Identify ${shapeLower} (${sidesStr} sides)`),
        requiredNumbers: uniqueTokens([sidesStr]),
        scenario: `Priya traces a flat shape with ${sidesStr} ${sideWord}. Even when turned sideways, what shape is this ${shapeLower} card?`,
        cluePhrases: [`${sidesStr} ${sideWord}`, 'turned sideways'],
        clueReason: `Name flat shapes by counting straight sides and corners (or curved edges), never by color, size, or tilt.`,
      };
    }

    case 'gk-add-sub-stories': {
      const rawItem = (spec.itemWord ?? 'apples').trim() || 'apples';
      const pluralRawItem = pluralizeNoun(rawItem);
      if (spec.op === 'add') {
        const aStr = fmtInt(spec.a);
        const bStr = fmtInt(spec.b);
        const itemA = spec.a === 1 ? singularizeUnit(pluralRawItem) : pluralRawItem;
        return {
          category: 'Addition Story Within 10',
          grade: 0,
          standard: 'K.OA.A.2',
          operationSummary: clampSummary(`${aStr} + ${bStr}`),
          requiredNumbers: uniqueTokens([aStr, bStr]),
          scenario: `There ${spec.a === 1 ? 'is' : 'are'} ${aStr} ${itemA} on the story mat. ${bStr} more ${spec.b === 1 ? singularizeUnit(pluralRawItem) + ' joins' : pluralRawItem + ' join'} them. How many ${pluralRawItem} are on the mat in all?`,
          cluePhrases: [`${aStr} ${itemA}`, `${bStr} more`, 'in all'],
          clueReason: `Putting two groups together means add: ${aStr} + ${bStr}.`,
        };
      }
      const [subAVal, subBVal] = orderSubNumbers(spec.a, spec.b);
      const aStr = fmtInt(subAVal);
      const bStr = fmtInt(subBVal);
      const itemA = subAVal === 1 ? singularizeUnit(pluralRawItem) : pluralRawItem;
      const itemB = subBVal === 1 ? singularizeUnit(pluralRawItem) : pluralRawItem;
      const goVerb = subBVal === 1 ? 'goes' : 'go';
      return {
        category: 'Subtraction Story Within 10',
        grade: 0,
        standard: 'K.OA.A.1',
        operationSummary: clampSummary(`${aStr} − ${bStr}`),
        requiredNumbers: uniqueTokens([aStr, bStr]),
        scenario: `There ${subAVal === 1 ? 'is' : 'are'} ${aStr} ${itemA} on the story mat. ${bStr} ${itemB} ${goVerb} away. How many ${pluralRawItem} are left on the mat?`,
        cluePhrases: [`${aStr} ${itemA}`, `${bStr} ${itemB} ${goVerb} away`, 'are left'],
        clueReason: `Starting with ${aStr} and taking away ${bStr} means subtract: ${aStr} − ${bStr}.`,
      };
    }

    case 'gk-make-10': {
      if (spec.sub === 'make-10') {
        const wholeStr = fmtInt(spec.whole);
        const partAStr = fmtInt(spec.partA);
        const counterWord = pluralize(String(spec.partA), 'counter', 'counters');
        return {
          category: 'Friends of 10',
          grade: 0,
          standard: 'K.OA.A.4',
          operationSummary: clampSummary(`${partAStr} + ? = ${wholeStr}`),
          requiredNumbers: uniqueTokens([partAStr, wholeStr]),
          scenario: `Sam puts ${partAStr} ${counterWord} into ${withIndefiniteArticle(wholeStr)} ${wholeStr}-frame. How many more counters fill the rest of the frame to make ${wholeStr}?`,
          cluePhrases: [`${partAStr} ${counterWord}`, `make ${wholeStr}`],
          clueReason: `Count the empty squares on the ${wholeStr}-frame to find the partner that completes ${partAStr} + ? = ${wholeStr}.`,
        };
      }
      const [wholeVal, partAVal] = orderSubNumbers(spec.whole, spec.partA);
      const wholeStr = fmtInt(wholeVal);
      const partAStr = fmtInt(partAVal);
      const counterWord = pluralize(String(wholeVal), 'two-color counter', 'two-color counters');
      return {
        category: 'Shake & Spill Decompose',
        grade: 0,
        standard: 'K.OA.A.3',
        operationSummary: clampSummary(`${wholeStr} = ${partAStr} + ?`),
        requiredNumbers: uniqueTokens([wholeStr, partAStr]),
        scenario: `Tessa spills ${wholeStr} ${counterWord} out of a cup. ${partAStr} ${partAVal === 1 ? 'lands' : 'land'} amber and the rest land rose. How many counters landed rose?`,
        cluePhrases: [`spills ${wholeStr}`, `${partAStr} ${partAVal === 1 ? 'lands' : 'land'} amber`, 'the rest land rose'],
        clueReason: `Both parts make the whole ${wholeStr}. Find the missing part so ${partAStr} + ? = ${wholeStr}.`,
      };
    }

    case 'gk-teen-numbers': {
      const onesStr = fmtInt(spec.ones);
      const oneWord = spec.ones === 1 ? 'one' : 'ones';
      if (spec.sub === 'missing-ones') {
        const teenStr = fmtInt(10 + spec.ones);
        return {
          category: 'Teen Numbers (11–19)',
          grade: 0,
          standard: 'K.NBT.A.1',
          operationSummary: clampSummary(`${teenStr} = 10 + ?`),
          requiredNumbers: uniqueTokens([teenStr, '10']),
          scenario: `Owen builds ${teenStr} using 1 full 10-frame (10) and some extra ones. How many extra ones make ${teenStr}?`,
          cluePhrases: ['1 full 10-frame (10)', 'some extra ones', teenStr],
          clueReason: `A teen number is 10 and some more ones. Count on from 10 to ${teenStr} or subtract ${teenStr} − 10.`,
        };
      }
      if (spec.sub === 'count-to-20') {
        const countStr = fmtInt(spec.count ?? 10 + spec.ones);
        return {
          category: 'Count to 20',
          grade: 0,
          standard: 'K.CC.A.2',
          operationSummary: clampSummary(`Count forward to ${countStr}`),
          requiredNumbers: uniqueTokens([countStr]),
          scenario: `Elena is counting stepping stones on the playground path up to ${countStr}. Start at 10 and count forward to reach ${countStr}.`,
          cluePhrases: [`up to ${countStr}`, 'Start at 10', 'count forward'],
          clueReason: `Count forward one number at a time past 10 without repeating the starting number.`,
        };
      }
      return {
        category: 'Teen Numbers (11–19)',
        grade: 0,
        standard: 'K.NBT.A.1',
        operationSummary: clampSummary(`10 + ${onesStr}`),
        requiredNumbers: uniqueTokens(['10', onesStr]),
        scenario: `Owen fills 1 full 10-frame (10) and puts ${onesStr} more ${oneWord} in a second 10-frame. What teen number equals 10 and ${onesStr} more?`,
        cluePhrases: ['1 full 10-frame (10)', `${onesStr} more ${oneWord}`],
        clueReason: `Every teen number is made of 1 full ten (10) and 1–9 extra ones: 10 + ${onesStr}.`,
      };
    }

    case 'gk-solid-shapes-measure': {
      const label = spec.labelA.trim() || 'Cube';
      if (spec.sub === 'solid-shape') {
        return {
          category: '3D Solid Shapes',
          grade: 0,
          standard: 'K.G.A.2',
          operationSummary: clampSummary(`Inspect 3D ${label}`),
          requiredNumbers: [],
          scenario: `Noah holds a 3D ${label.toLowerCase()} in the block corner. Check its flat faces and curved surfaces to see whether it can roll, slide, or stack.`,
          cluePhrases: [label.toLowerCase(), 'flat faces', 'roll, slide, or stack'],
          clueReason: `3D solid shapes have thickness: flat faces let shapes slide or stack, while curved surfaces let them roll.`,
        };
      }
      if (spec.sub === 'sort-count') {
        const cnt = spec.countA ?? 4;
        const cntStr = fmtInt(cnt);
        const itemWord = pluralize(String(cnt), 'item', 'items');
        return {
          category: 'Sort & Count Categories',
          grade: 0,
          standard: 'K.MD.B.3',
          operationSummary: clampSummary(`Count ${cntStr} in ${label}`),
          requiredNumbers: uniqueTokens([cntStr]),
          scenario: `The class sorted blocks into groups and counted ${cntStr} ${itemWord} in the "${label}" category. Check each item in the group to verify the count.`,
          cluePhrases: [`${cntStr} ${itemWord}`, `"${label}"`],
          clueReason: `Sort objects by one shared attribute first, then count how many are in each category.`,
        };
      }
      const attr = (spec.attribute ?? 'longer').trim() || 'longer';
      const compareClause = attr.toLowerCase().startsWith('holds ') ? attr : `is ${attr}`;
      const cntStr = spec.countA !== undefined ? fmtInt(spec.countA) : undefined;
      return {
        category: 'Compare Length & Size',
        grade: 0,
        standard: 'K.MD.A.2',
        operationSummary: clampSummary(`Compare ${label} (${attr})`),
        requiredNumbers: cntStr ? uniqueTokens([cntStr]) : [],
        scenario: cntStr
          ? `${articlePhrase(label.toLowerCase(), true)} measures ${cntStr} units when lined up at 0. Compare it side by side with another object to tell which ${compareClause}.`
          : `Line up the ${label.toLowerCase()} at the exact same starting mark (0) as a second object to compare which one ${compareClause}.`,
        cluePhrases: [label.toLowerCase(), attr],
        clueReason: `Always start both objects at the same zero mark (or place both on a balance scale) before comparing "${attr}".`,
      };
    }
  }
}
