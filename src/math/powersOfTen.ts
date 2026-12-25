export interface PowerOfTenInfo {
  exponent: number; // 1..5
  symbol: string; // e.g., 10³
  expanded: string; // e.g., "10 × 10 × 10"
  valueStr: string; // e.g., "1,000"
  valueNum: number;
}

const SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵'];

export function getPowerOfTenInfo(exp: number): PowerOfTenInfo {
  const e = Math.max(1, Math.min(5, Math.round(exp)));
  const val = 10 ** e;
  return {
    exponent: e,
    symbol: `10${SUPERSCRIPTS[e]}`,
    expanded: Array.from({ length: e }).map(() => '10').join(' × '),
    valueStr: val.toLocaleString('en-US'),
    valueNum: val,
  };
}

export interface PowerShiftResult {
  valid: boolean;
  input: string;
  op: 'mul' | 'div';
  exponent: number;
  powerSymbol: string;
  powerValueStr: string;
  result: string;
  directionLabel: string;
  narration: string;
  error?: string;
}

/** Exact string-based shift by 10^exp (ZERO floating-point drift) */
export function shiftByPowerOfTen(raw: string, op: 'mul' | 'div', exp: number): PowerShiftResult {
  const cleaned = raw.trim().replace(/,/g, '');
  const info = getPowerOfTenInfo(exp);
  if (!cleaned || !/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return {
      valid: false,
      input: raw,
      op,
      exponent: info.exponent,
      powerSymbol: info.symbol,
      powerValueStr: info.valueStr,
      result: '',
      directionLabel: '',
      narration: '',
      error: 'Enter a valid non-negative number or decimal.',
    };
  }

  const [rawInt = '0', rawFrac = ''] = cleaned.split('.');
  const intStr = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const fracStr = rawFrac.replace(/0+$/, '');
  const combined = intStr + fracStr;
  const shift = op === 'mul' ? info.exponent : -info.exponent;
  const newDecPos = intStr.length + shift;

  let resInt = '0';
  let resFrac = '';
  if (newDecPos <= 0) {
    resInt = '0';
    resFrac = '0'.repeat(Math.abs(newDecPos)) + combined;
  } else if (newDecPos >= combined.length) {
    resInt = combined + '0'.repeat(newDecPos - combined.length);
  } else {
    resInt = combined.slice(0, newDecPos);
    resFrac = combined.slice(newDecPos);
  }

  resInt = resInt.replace(/^0+(?=\d)/, '') || '0';
  resFrac = resFrac.replace(/0+$/, '');

  const result = resFrac.length > 0 ? `${resInt}.${resFrac}` : resInt;
  const displayInput = fracStr.length > 0 ? `${intStr}.${fracStr}` : intStr;
  const directionLabel =
    op === 'mul'
      ? `Shift digits ${info.exponent} place${info.exponent === 1 ? '' : 's'} LEFT`
      : `Shift digits ${info.exponent} place${info.exponent === 1 ? '' : 's'} RIGHT`;

  return {
    valid: true,
    input: displayInput,
    op,
    exponent: info.exponent,
    powerSymbol: info.symbol,
    powerValueStr: info.valueStr,
    result,
    directionLabel,
    narration: `${displayInput} ${op === 'mul' ? '×' : '÷'} ${info.symbol} (${info.valueStr}) = ${result}. ${directionLabel}!`,
  };
}

export type MetricFamily = 'length' | 'mass' | 'capacity';

export interface MetricUnitInfo {
  unit: string;
  family: MetricFamily;
  powerOfTenFromBase: number;
  label: string;
}

export const METRIC_UNITS: Record<string, MetricUnitInfo> = {
  km: { unit: 'km', family: 'length', powerOfTenFromBase: 6, label: 'Kilometer (km)' },
  m: { unit: 'm', family: 'length', powerOfTenFromBase: 3, label: 'Meter (m)' },
  cm: { unit: 'cm', family: 'length', powerOfTenFromBase: 1, label: 'Centimeter (cm)' },
  mm: { unit: 'mm', family: 'length', powerOfTenFromBase: 0, label: 'Millimeter (mm)' },
  kg: { unit: 'kg', family: 'mass', powerOfTenFromBase: 3, label: 'Kilogram (kg)' },
  g: { unit: 'g', family: 'mass', powerOfTenFromBase: 0, label: 'Gram (g)' },
  L: { unit: 'L', family: 'capacity', powerOfTenFromBase: 3, label: 'Liter (L)' },
  mL: { unit: 'mL', family: 'capacity', powerOfTenFromBase: 0, label: 'Milliliter (mL)' },
};

export const ALL_METRIC_UNITS: readonly string[] = ['km', 'm', 'cm', 'mm', 'kg', 'g', 'L', 'mL'];

const UNIT_CANONICAL_MAP: Record<string, string> = {
  km: 'km',
  m: 'm',
  cm: 'cm',
  mm: 'mm',
  kg: 'kg',
  g: 'g',
  l: 'L',
  ml: 'mL',
};

export function normalizeMetricUnit(raw?: string): string | null {
  if (!raw) return null;
  return UNIT_CANONICAL_MAP[raw.trim().toLowerCase()] ?? null;
}

export function getMetricUnitFamily(unit: string): MetricFamily | null {
  const canonical = normalizeMetricUnit(unit);
  return canonical ? METRIC_UNITS[canonical].family : null;
}

export function getValidMetricTargets(fromUnit: string): string[] {
  const canonical = normalizeMetricUnit(fromUnit);
  if (!canonical) return [];
  const fromInfo = METRIC_UNITS[canonical];
  return ALL_METRIC_UNITS.filter((candidate) => {
    if (candidate === canonical) return false;
    const info = METRIC_UNITS[candidate];
    if (info.family !== fromInfo.family) return false;
    const diff = Math.abs(fromInfo.powerOfTenFromBase - info.powerOfTenFromBase);
    return diff >= 1 && diff <= 5;
  });
}

function formatNumericWithCommas(numStr: string): string {
  const [intPart = '0', fracPart = ''] = numStr.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fracPart.length > 0 ? `${formattedInt}.${fracPart}` : formattedInt;
}

function fitsMetricBounds(valStr: string): boolean {
  const [intPart = '0', fracPart = ''] = valStr.split('.');
  return intPart.length <= 6 && fracPart.length <= 4;
}

export interface MetricConversionPreset {
  id: string;
  family: MetricFamily;
  value: string;
  fromUnit: string;
  toUnit: string;
  op: 'mul' | 'div';
  exponent: number;
  result: string;
  explanation: string;
}

export interface MetricChartRule {
  id: string;
  family: MetricFamily;
  fromUnit: string;
  toUnit: string;
  exponent: number;
  label: string;
  valueLabel: string;
}

export const METRIC_CHART_RULES: readonly MetricChartRule[] = [
  { id: 'km-m', family: 'length', fromUnit: 'km', toUnit: 'm', exponent: 3, label: '1 km = 1,000 m', valueLabel: '10³' },
  { id: 'm-cm', family: 'length', fromUnit: 'm', toUnit: 'cm', exponent: 2, label: '1 m = 100 cm', valueLabel: '10²' },
  { id: 'cm-mm', family: 'length', fromUnit: 'cm', toUnit: 'mm', exponent: 1, label: '1 cm = 10 mm', valueLabel: '10¹' },
  { id: 'm-mm', family: 'length', fromUnit: 'm', toUnit: 'mm', exponent: 3, label: '1 m = 1,000 mm', valueLabel: '10³' },
  { id: 'km-cm', family: 'length', fromUnit: 'km', toUnit: 'cm', exponent: 5, label: '1 km = 100,000 cm', valueLabel: '10⁵' },
  { id: 'kg-g', family: 'mass', fromUnit: 'kg', toUnit: 'g', exponent: 3, label: '1 kg = 1,000 g', valueLabel: '10³' },
  { id: 'L-mL', family: 'capacity', fromUnit: 'L', toUnit: 'mL', exponent: 3, label: '1 L = 1,000 mL', valueLabel: '10³' },
];

export const METRIC_PRESETS: MetricConversionPreset[] = [
  {
    id: 'm-cm',
    family: 'length',
    value: '3.4',
    fromUnit: 'm',
    toUnit: 'cm',
    op: 'mul',
    exponent: 2,
    result: '340',
    explanation: '1 m = 100 cm (10²). Multiply 3.4 × 10² = 340 cm.',
  },
  {
    id: 'km-m',
    family: 'length',
    value: '2.75',
    fromUnit: 'km',
    toUnit: 'm',
    op: 'mul',
    exponent: 3,
    result: '2750',
    explanation: '1 km = 1,000 m (10³). Multiply 2.75 × 10³ = 2,750 m.',
  },
  {
    id: 'cm-m',
    family: 'length',
    value: '450',
    fromUnit: 'cm',
    toUnit: 'm',
    op: 'div',
    exponent: 2,
    result: '4.5',
    explanation: '100 cm = 1 m (10²). Divide 450 ÷ 10² = 4.5 m.',
  },
  {
    id: 'g-kg',
    family: 'mass',
    value: '1850',
    fromUnit: 'g',
    toUnit: 'kg',
    op: 'div',
    exponent: 3,
    result: '1.85',
    explanation: '1,000 g = 1 kg (10³). Divide 1,850 ÷ 10³ = 1.85 kg.',
  },
  {
    id: 'l-ml',
    family: 'capacity',
    value: '0.6',
    fromUnit: 'L',
    toUnit: 'mL',
    op: 'mul',
    exponent: 3,
    result: '600',
    explanation: '1 L = 1,000 mL (10³). Multiply 0.6 × 10³ = 600 mL.',
  },
];

export function solveCustomMetricConversion(
  rawValue: string,
  fromUnitRaw: string,
  toUnitRaw: string
): { valid: boolean; preset?: MetricConversionPreset; error?: string } {
  const fromUnit = normalizeMetricUnit(fromUnitRaw);
  const toUnit = normalizeMetricUnit(toUnitRaw);
  if (!fromUnit || !toUnit) {
    return { valid: false, error: 'Choose valid metric units (km, m, cm, mm, kg, g, L, mL).' };
  }
  const fromInfo = METRIC_UNITS[fromUnit];
  const toInfo = METRIC_UNITS[toUnit];
  if (fromInfo.family !== toInfo.family) {
    return {
      valid: false,
      error: `Cannot convert between ${fromInfo.family} (${fromInfo.unit}) and ${toInfo.family} (${toInfo.unit}).`,
    };
  }
  if (fromInfo.unit === toInfo.unit) {
    return { valid: false, error: 'Choose two different metric units to convert.' };
  }

  const diff = fromInfo.powerOfTenFromBase - toInfo.powerOfTenFromBase;
  const exponent = Math.abs(diff);
  if (exponent < 1 || exponent > 5) {
    return {
      valid: false,
      error: `Jumps larger than 10⁵ (such as ${fromInfo.unit} ↔ ${toInfo.unit}) are outside this chart.`,
    };
  }
  const op: 'mul' | 'div' = diff > 0 ? 'mul' : 'div';

  const cleaned = rawValue.trim().replace(/,/g, '');
  if (!cleaned || !/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '.') {
    return { valid: false, error: 'Enter a positive measurement value.' };
  }
  if (!/[1-9]/.test(cleaned)) {
    return { valid: false, error: 'Measurement must be greater than 0.' };
  }

  const shifted = shiftByPowerOfTen(cleaned, op, exponent);
  if (!shifted.valid) {
    return { valid: false, error: shifted.error ?? 'Enter a valid positive number.' };
  }
  if (!fitsMetricBounds(shifted.input) || !fitsMetricBounds(shifted.result)) {
    return {
      valid: false,
      error: 'Keep starting and converted values within 6 whole digits and 4 decimal places.',
    };
  }

  const matchingPreset = METRIC_PRESETS.find(
    (p) =>
      p.fromUnit === fromInfo.unit &&
      p.toUnit === toInfo.unit &&
      exactNumericStringsEqual(p.value, shifted.input)
  );
  if (matchingPreset) {
    return { valid: true, preset: matchingPreset };
  }

  const expInfo = getPowerOfTenInfo(exponent);
  const inputDisp = formatNumericWithCommas(shifted.input);
  const resultDisp = formatNumericWithCommas(shifted.result);
  const explanation =
    op === 'mul'
      ? `1 ${fromInfo.unit} = ${expInfo.valueStr} ${toInfo.unit} (${expInfo.symbol}). Multiply ${inputDisp} × ${expInfo.symbol} = ${resultDisp} ${toInfo.unit}.`
      : `${expInfo.valueStr} ${fromInfo.unit} = 1 ${toInfo.unit} (${expInfo.symbol}). Divide ${inputDisp} ÷ ${expInfo.symbol} = ${resultDisp} ${toInfo.unit}.`;

  return {
    valid: true,
    preset: {
      id: `custom-${fromInfo.unit}-${toInfo.unit}-${shifted.input}`,
      family: fromInfo.family,
      value: shifted.input,
      fromUnit: fromInfo.unit,
      toUnit: toInfo.unit,
      op,
      exponent,
      result: shifted.result,
      explanation,
    },
  };
}

export const POWER_SHIFT_PRESETS: Array<{ label: string; input: string; op: 'mul' | 'div'; exp: number }> = [
  { label: '4.75 × 10²', input: '4.75', op: 'mul', exp: 2 },
  { label: '32.4 ÷ 10²', input: '32.4', op: 'div', exp: 2 },
  { label: '0.06 × 10³', input: '0.06', op: 'mul', exp: 3 },
  { label: '540 ÷ 10³', input: '540', op: 'div', exp: 3 },
  { label: '1.8 × 10¹', input: '1.8', op: 'mul', exp: 1 },
];

export function getPowerOfTenFeedback(_expectedVal: number, exp: number, userVal: number): string {
  if (userVal === 10 * exp) {
    return `Watch out! 10${SUPERSCRIPTS[exp]} means multiplying 10 by itself ${exp} times (NOT 10 × ${exp} = ${10 * exp}). It equals 1 followed by ${exp} zeros!`;
  }
  return `Count the exponent (${exp}): write 1 followed by ${exp} zero${exp === 1 ? '' : 's'}.`;
}

export function getPowerShiftFeedback(sol: PowerShiftResult, userRaw: string): string {
  const placeLabel = `${sol.exponent} ${sol.exponent === 1 ? 'place' : 'places'}`;
  const wrongDir = shiftByPowerOfTen(sol.input, sol.op === 'mul' ? 'div' : 'mul', sol.exponent);
  if (exactNumericStringsEqual(userRaw, wrongDir.result)) {
    return sol.op === 'mul'
      ? `Wrong direction! Multiplying by ${sol.powerSymbol} makes the number BIGGER — shift digits LEFT ${placeLabel}.`
      : `Wrong direction! Dividing by ${sol.powerSymbol} makes the number SMALLER — shift digits RIGHT ${placeLabel}.`;
  }
  return `Shift every digit ${placeLabel} ${sol.op === 'mul' ? 'LEFT' : 'RIGHT'} across the decimal point.`;
}

export function exactNumericStringsEqual(a: string, b: string): boolean {
  const norm = (s: string) => {
    const c = s.trim().replace(/,/g, '');
    if (!/^\d*(\.\d*)?$/.test(c) || c === '.' || c === '') return null;
    const [i = '0', f = ''] = c.split('.');
    const ni = i.replace(/^0+(?=\d)/, '') || '0';
    const nf = f.replace(/0+$/, '');
    return nf ? `${ni}.${nf}` : ni;
  };
  const na = norm(a);
  const nb = norm(b);
  return na !== null && nb !== null && na === nb;
}

export function getMetricFeedback(preset: MetricConversionPreset, userRaw: string): string {
  const wrongDir = shiftByPowerOfTen(preset.value, preset.op === 'mul' ? 'div' : 'mul', preset.exponent);
  if (exactNumericStringsEqual(userRaw, wrongDir.result)) {
    return preset.op === 'mul'
      ? `Wrong direction! Converting larger to smaller (${preset.fromUnit} → ${preset.toUnit}) gives MORE units — multiply by 10${SUPERSCRIPTS[preset.exponent]} (shift digits LEFT).`
      : `Wrong direction! Converting smaller to larger (${preset.fromUnit} → ${preset.toUnit}) gives FEWER units — divide by 10${SUPERSCRIPTS[preset.exponent]} (shift digits RIGHT).`;
  }
  const offByOne = [preset.exponent - 1, preset.exponent + 1].filter((e) => e >= 1 && e <= 5);
  for (const e of offByOne) {
    const attempt = shiftByPowerOfTen(preset.value, preset.op, e);
    if (exactNumericStringsEqual(userRaw, attempt.result)) {
      return `Close — you shifted ${e} ${e === 1 ? 'place' : 'places'}, but ${preset.fromUnit} to ${preset.toUnit} uses 10${SUPERSCRIPTS[preset.exponent]} (${preset.exponent} ${preset.exponent === 1 ? 'place' : 'places'}).`;
    }
  }
  return `Use ${preset.op === 'mul' ? '×' : '÷'} 10${SUPERSCRIPTS[preset.exponent]} and shift every digit ${preset.exponent} ${preset.exponent === 1 ? 'place' : 'places'} ${preset.op === 'mul' ? 'LEFT' : 'RIGHT'}.`;
}

export interface PowerShiftStep {
  phase: 'powerValue' | 'direction' | 'result';
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedValue: string;
  expectedDirection?: 'left' | 'right';
}

export function buildPowerShiftSteps(sol: PowerShiftResult): PowerShiftStep[] {
  const info = getPowerOfTenInfo(sol.exponent);
  const dir: 'left' | 'right' = sol.op === 'mul' ? 'left' : 'right';
  const opSym = sol.op === 'mul' ? '×' : '÷';

  return [
    {
      phase: 'powerValue',
      promptTitle: `Step 1: What is ${sol.powerSymbol} as a standard number?`,
      promptTip: `Multiply 10 by itself ${sol.exponent} time${sol.exponent === 1 ? '' : 's'} (1 followed by ${sol.exponent} zero${sol.exponent === 1 ? '' : 's'}).`,
      narration:
        sol.exponent === 1
          ? `${sol.powerSymbol} = 10.`
          : `${sol.powerSymbol} = ${info.expanded} = ${info.valueStr}.`,
      expectedValue: String(info.valueNum),
    },
    {
      phase: 'direction',
      promptTitle: `Step 2: Which direction do digits shift for ${opSym} ${sol.powerSymbol}?`,
      promptTip: `Does ${sol.op === 'mul' ? 'multiplying' : 'dividing'} by ${info.valueStr} make ${sol.input} BIGGER or SMALLER?`,
      narration: `${
        sol.op === 'mul' ? 'Multiplying makes the number BIGGER' : 'Dividing makes the number SMALLER'
      }, so ${sol.directionLabel.toLowerCase()}.`,
      expectedValue: dir,
      expectedDirection: dir,
    },
    {
      phase: 'result',
      promptTitle: `Step 3: Shift ${sol.exponent} place${sol.exponent === 1 ? '' : 's'} ${dir.toUpperCase()}. What is ${sol.input} ${opSym} ${sol.powerSymbol}?`,
      promptTip: `Keep the decimal point fixed and fill empty place-value spots with 0.`,
      narration: sol.narration,
      expectedValue: sol.result,
    },
  ];
}

export function getPowerStepFeedback(step: PowerShiftStep, sol: PowerShiftResult, userRaw: string): string {
  if (step.phase === 'powerValue') {
    const cleaned = userRaw.trim().replace(/,/g, '');
    const parsed = /^\d+$/.test(cleaned) ? Number.parseInt(cleaned, 10) : NaN;
    if (Number.isNaN(parsed)) {
      return `Count the exponent (${sol.exponent}): write 1 followed by ${sol.exponent} zero${sol.exponent === 1 ? '' : 's'}.`;
    }
    return getPowerOfTenFeedback(10 ** sol.exponent, sol.exponent, parsed);
  }
  if (step.phase === 'direction') {
    return sol.op === 'mul'
      ? `Multiplying by ${sol.powerSymbol} makes ${sol.input} BIGGER — shift digits LEFT!`
      : `Dividing by ${sol.powerSymbol} makes ${sol.input} SMALLER — shift digits RIGHT!`;
  }
  return getPowerShiftFeedback(sol, userRaw);
}

export interface MetricStep {
  phase: 'factor' | 'result';
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedOp: 'mul' | 'div';
  expectedExponent: number;
  expectedFactorKey: string;
  expectedValue: string;
}

export function buildMetricSteps(preset: MetricConversionPreset): MetricStep[] {
  const info = getPowerOfTenInfo(preset.exponent);
  const opSym = preset.op === 'mul' ? '×' : '÷';
  const factorKey = `${preset.op}-${preset.exponent}`;

  return [
    {
      phase: 'factor',
      promptTitle: `Step 1: Which operation and power of 10 converts ${preset.fromUnit} to ${preset.toUnit}?`,
      promptTip: `Larger → smaller unit uses ×; smaller → larger unit uses ÷. Count the 10× steps on the Metric Chart!`,
      narration: `${
        preset.op === 'mul'
          ? `1 ${preset.fromUnit} = ${info.valueStr} ${preset.toUnit}`
          : `${info.valueStr} ${preset.fromUnit} = 1 ${preset.toUnit}`
      }, so use ${opSym} ${info.symbol}.`,
      expectedOp: preset.op,
      expectedExponent: preset.exponent,
      expectedFactorKey: factorKey,
      expectedValue: factorKey,
    },
    {
      phase: 'result',
      promptTitle: `Step 2: Calculate ${formatNumericWithCommas(preset.value)} ${opSym} ${info.symbol} in ${preset.toUnit}.`,
      promptTip: `Shift every digit ${preset.exponent} place${preset.exponent === 1 ? '' : 's'} ${preset.op === 'mul' ? 'LEFT' : 'RIGHT'}.`,
      narration: preset.explanation,
      expectedOp: preset.op,
      expectedExponent: preset.exponent,
      expectedFactorKey: factorKey,
      expectedValue: preset.result,
    },
  ];
}

export function getMetricStepFeedback(step: MetricStep, preset: MetricConversionPreset, userRaw: string): string {
  if (step.phase === 'factor') {
    const [userOp, expStr] = userRaw.split('-');
    const userExp = Number.parseInt(expStr ?? '', 10);
    if (userOp !== preset.op) {
      return preset.op === 'mul'
        ? `${preset.fromUnit} is LARGER than ${preset.toUnit}, so converting makes MORE units — choose × (Multiply).`
        : `${preset.fromUnit} is SMALLER than ${preset.toUnit}, so converting makes FEWER units — choose ÷ (Divide).`;
    }
    if (userExp !== preset.exponent) {
      return `Right operation (${preset.op === 'mul' ? '×' : '÷'})! Check the Metric Chart to count how many powers of 10 connect ${preset.fromUnit} and ${preset.toUnit}.`;
    }
    return `Check the Metric Chart to match ${preset.fromUnit} and ${preset.toUnit}.`;
  }
  return getMetricFeedback(preset, userRaw);
}

function fitsTthToThChart(valStr: string): boolean {
  const [intPart = '0', fracPart = ''] = valStr.split('.');
  return intPart.length <= 5 && fracPart.length <= 3;
}

export function generateRandomPowerShift(excludeKey?: string): { input: string; op: 'mul' | 'div'; exp: number } {
  const bases = ['0.06', '0.45', '1.8', '2.75', '3.08', '4.75', '6.2', '12.4', '32.4', '540', '82.5', '7.39'];
  const validTriples: Array<{ input: string; op: 'mul' | 'div'; exp: number }> = [];
  for (const input of bases) {
    for (const op of ['mul', 'div'] as const) {
      for (const exp of [1, 2, 3]) {
        const res = shiftByPowerOfTen(input, op, exp);
        if (res.valid && fitsTthToThChart(res.input) && fitsTthToThChart(res.result)) {
          validTriples.push({ input, op, exp });
        }
      }
    }
  }
  const pool = validTriples.filter((t) => `${t.input}-${t.op}-${t.exp}` !== excludeKey);
  const finalPool = pool.length > 0 ? pool : validTriples;
  return finalPool[Math.floor(Math.random() * finalPool.length)] ?? { input: '4.75', op: 'mul', exp: 2 };
}

export function generateRandomMetricProblem(excludeId?: string): MetricConversionPreset {
  const candidates = METRIC_PRESETS.filter((p) => p.id !== excludeId);
  if (candidates.length === 0) return METRIC_PRESETS[0];
  return candidates[Math.floor(Math.random() * candidates.length)];
}
