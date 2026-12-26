import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import {
  buildComparisonStoryPrompt,
  CUSTOMARY_CONVERSIONS,
  METRIC_CONVERSIONS,
  type MultiplicativeUnknown,
  type UnitConversionSpec,
} from '../../math/g4ComparisonMeasurement.ts';

function pickUnique<T>(pool: readonly T[], count: number, keyOf: (item: T) => string, used: Set<string>): T[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked: T[] = [];
  for (const item of shuffled) {
    if (picked.length >= count) break;
    const key = keyOf(item);
    if (used.has(key)) continue;
    used.add(key);
    picked.push(item);
  }
  return picked;
}

const WORKSHEET_CMP_POOL: ReadonlyArray<{ base: number; times: number; tplIdx: number }> = [
  { base: 4, times: 5, tplIdx: 0 },
  { base: 6, times: 4, tplIdx: 1 },
  { base: 7, times: 3, tplIdx: 2 },
  { base: 8, times: 4, tplIdx: 3 },
  { base: 9, times: 5, tplIdx: 0 },
  { base: 12, times: 3, tplIdx: 1 },
  { base: 5, times: 6, tplIdx: 2 },
  { base: 7, times: 4, tplIdx: 3 },
  { base: 15, times: 3, tplIdx: 0 },
  { base: 6, times: 7, tplIdx: 1 },
];

const METRIC_AMOUNTS = [3, 4, 5, 6, 7, 8, 9];
const CUSTOMARY_AMOUNTS = [3, 4, 5, 6, 7, 8];

export function buildG4ComparisonMeasurementWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();

  // 1-2: Two multiplicative comparison tape-diagram problems (1 unknown total, 1 unknown base)
  const cmpChoices = pickUnique(
    WORKSHEET_CMP_POOL,
    2,
    (c) => `cmp-${c.base}-${c.times}`,
    new Set<string>()
  );
  const unknowns: MultiplicativeUnknown[] = ['total', 'base'];

  cmpChoices.forEach((choice, idx) => {
    const unknown = unknowns[idx];
    const total = choice.base * choice.times;
    const prompt = buildComparisonStoryPrompt(choice.base, choice.times, unknown, choice.tplIdx + idx);
    usedPrompts.add(prompt);

    const expected = unknown === 'total' ? total : choice.base;
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: `${expected} (${choice.times} × ${choice.base} = ${total})`,
      stepsSummary:
        unknown === 'total'
          ? `Multiply ${choice.times} equal groups of ${choice.base}: ${choice.times} × ${choice.base} = ${total}.`
          : `Divide the total by ${choice.times} equal groups: ${total} ÷ ${choice.times} = ${choice.base}.`,
      visual:
        unknown === 'base'
          ? {
              kind: 'g4-comparison-measurement',
              variant: 'tape-diagram',
              // Omit baseVal when base is unknown so the tape diagram renders '?'
              times: choice.times,
              totalVal: total,
            }
          : {
              kind: 'g4-comparison-measurement',
              variant: 'tape-diagram',
              baseVal: choice.base,
              times: choice.times,
            },
    });
  });

  // 3-4: Two pure single-unit metric conversion problems
  const metricSpecs = pickUnique(
    METRIC_CONVERSIONS,
    2,
    (s) => `metric-${s.id}`,
    new Set<string>()
  );
  const metricAmts = pickUnique(METRIC_AMOUNTS, 2, (a) => `m-amt-${a}`, new Set<string>());

  metricSpecs.forEach((spec: UnitConversionSpec, idx: number) => {
    const amt = metricAmts[idx] ?? 5 + idx;
    const ans = amt * spec.factor;
    const prompt = `Complete the conversion table and find: ${amt} ${spec.fromUnit} = ____ ${spec.toUnit} (${spec.fromPlural} to ${spec.toPlural}).`;
    usedPrompts.add(prompt);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: `${ans.toLocaleString('en-US')} ${spec.toUnit}`,
      stepsSummary: `1 ${spec.fromUnit} = ${spec.factor.toLocaleString('en-US')} ${spec.toUnit}, so ${amt} × ${spec.factor.toLocaleString('en-US')} = ${ans.toLocaleString('en-US')} ${spec.toUnit}.`,
      visual: {
        kind: 'g4-comparison-measurement',
        variant: 'conversion-table',
        unitFrom: spec.fromUnit,
        unitTo: spec.toUnit,
        conversionFactor: spec.factor,
        inputAmount: amt,
      },
    });
  });

  // 5-6: Two pure single-unit customary/time conversion problems
  const customarySpecs = pickUnique(
    CUSTOMARY_CONVERSIONS,
    2,
    (s) => `cust-${s.id}`,
    new Set<string>()
  );
  const customaryAmts = pickUnique(CUSTOMARY_AMOUNTS, 2, (a) => `c-amt-${a}`, new Set<string>());

  customarySpecs.forEach((spec: UnitConversionSpec, idx: number) => {
    const amt = customaryAmts[idx] ?? 3 + idx;
    const ans = amt * spec.factor;
    const prompt = `Use the conversion table to convert: ${amt} ${spec.fromUnit} = ____ ${spec.toUnit} (${spec.fromPlural} to ${spec.toPlural}).`;
    usedPrompts.add(prompt);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: `${ans.toLocaleString('en-US')} ${spec.toUnit}`,
      stepsSummary: `1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit}, so ${amt} × ${spec.factor} = ${ans.toLocaleString('en-US')} ${spec.toUnit}.`,
      visual: {
        kind: 'g4-comparison-measurement',
        variant: 'conversion-table',
        unitFrom: spec.fromUnit,
        unitTo: spec.toUnit,
        conversionFactor: spec.factor,
        inputAmount: amt,
      },
    });
  });

  return {
    title: 'Multiplicative Comparison & Measurement Practice',
    subtitle: 'Unit 5 · Elementary Math · Grade 4 (4.OA.A.1–2, 4.MD.A.1–2)',
    directions:
      'Use tape diagrams to model "times as many" comparisons, and multiply down the conversion table to change larger units into smaller units.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
