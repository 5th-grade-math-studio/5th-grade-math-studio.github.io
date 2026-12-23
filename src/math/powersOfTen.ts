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

export interface MetricConversionPreset {
  id: string;
  family: 'length' | 'mass' | 'capacity';
  value: string;
  fromUnit: string;
  toUnit: string;
  op: 'mul' | 'div';
  exponent: number;
  result: string;
  explanation: string;
}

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
  const wrongDir = shiftByPowerOfTen(sol.input, sol.op === 'mul' ? 'div' : 'mul', sol.exponent);
  if (exactNumericStringsEqual(userRaw, wrongDir.result)) {
    return sol.op === 'mul'
      ? `Wrong direction! Multiplying by ${sol.powerSymbol} makes the number BIGGER — shift digits LEFT ${sol.exponent} place(s).`
      : `Wrong direction! Dividing by ${sol.powerSymbol} makes the number SMALLER — shift digits RIGHT ${sol.exponent} place(s).`;
  }
  return `Shift every digit ${sol.exponent} place(s) ${sol.op === 'mul' ? 'LEFT' : 'RIGHT'} across the decimal point.`;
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
  const offByOne = [preset.exponent - 1, preset.exponent + 1].filter((e) => e >= 1 && e <= 4);
  for (const e of offByOne) {
    const attempt = shiftByPowerOfTen(preset.value, preset.op, e);
    if (exactNumericStringsEqual(userRaw, attempt.result)) {
      return `Close — you shifted ${e} place(s), but ${preset.fromUnit} to ${preset.toUnit} uses 10${SUPERSCRIPTS[preset.exponent]} (${preset.exponent} places).`;
    }
  }
  return `Use ${preset.op === 'mul' ? '×' : '÷'} 10${SUPERSCRIPTS[preset.exponent]} and shift every digit ${preset.exponent} place(s) ${preset.op === 'mul' ? 'LEFT' : 'RIGHT'}.`;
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
