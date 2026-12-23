export interface Fraction {
  num: number; // integer numerator
  den: number; // positive integer denominator
}

export interface MixedNumber {
  whole: number;
  num: number;
  den: number;
}

export function gcd(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a) * Math.round(b)) / gcd(a, b);
}

export function simplifyFraction(f: Fraction): Fraction {
  if (f.den === 0) throw new Error('Denominator cannot be zero.');
  const sign = f.den < 0 ? -1 : 1;
  const n = Math.round(f.num) * sign;
  const d = Math.round(Math.abs(f.den));
  if (n === 0) return { num: 0, den: 1 };
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

export function toMixedNumber(f: Fraction): MixedNumber {
  const s = simplifyFraction(f);
  if (s.num === 0) return { whole: 0, num: 0, den: 1 };
  const absN = Math.abs(s.num);
  const rawWhole = Math.floor(absN / s.den) * (s.num < 0 ? -1 : 1);
  const whole = rawWhole === 0 ? 0 : rawWhole;
  const rem = absN % s.den;
  if (whole === 0 && s.num < 0 && rem > 0) {
    return { whole: 0, num: -rem, den: s.den };
  }
  return { whole, num: rem, den: s.den };
}

export function formatFraction(f: Fraction, simplify = true): string {
  const t = simplify ? simplifyFraction(f) : f;
  if (t.den === 1) return String(t.num);
  return `${t.num}/${t.den}`;
}

export function formatMixed(f: Fraction): string {
  const s = simplifyFraction(f);
  if (s.num === 0) return '0';
  const sign = s.num < 0 ? '-' : '';
  const absN = Math.abs(s.num);
  const whole = Math.floor(absN / s.den);
  const rem = absN % s.den;
  if (rem === 0) return `${sign}${whole}`;
  if (whole === 0) return `${sign}${rem}/${s.den}`;
  return `${sign}${whole} ${rem}/${s.den}`;
}

/** Exact equality using cross-multiplication (zero floating-point drift) */
export function fractionsEqual(a: Fraction, b: Fraction): boolean {
  if (a.den === 0 || b.den === 0) return false;
  return a.num * b.den === b.num * a.den;
}

export function multiplyFractions(a: Fraction, b: Fraction): Fraction {
  return simplifyFraction({ num: a.num * b.num, den: a.den * b.den });
}

export function divideFractions(a: Fraction, b: Fraction): Fraction {
  if (b.num === 0) throw new Error('Cannot divide by zero.');
  return simplifyFraction({ num: a.num * b.den, den: a.den * b.num });
}

export function addFractions(a: Fraction, b: Fraction): Fraction {
  const den = lcm(a.den, b.den);
  const num = a.num * (den / a.den) + b.num * (den / b.den);
  return simplifyFraction({ num, den });
}

export function compareFractions(a: Fraction, b: Fraction): '<' | '>' | '=' {
  const sa = simplifyFraction(a);
  const sb = simplifyFraction(b);
  const lhs = sa.num * sb.den;
  const rhs = sb.num * sa.den;
  if (lhs < rhs) return '<';
  if (lhs > rhs) return '>';
  return '=';
}

export function parseFractionInput(raw: string): Fraction | null {
  const s = raw.trim().replace(/\s+/g, ' ');
  if (!s) return null;

  // Mixed number: "1 2/3" or "-0 1/2"
  const mixedMatch = /^(-?\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mixedMatch) {
    const isNeg = mixedMatch[1].startsWith('-');
    const w = Number.parseInt(mixedMatch[1], 10);
    const n = Number.parseInt(mixedMatch[2], 10);
    const d = Number.parseInt(mixedMatch[3], 10);
    if (d === 0) return null;
    const absNum = Math.abs(w) * d + n;
    return { num: absNum === 0 ? 0 : isNeg ? -absNum : absNum, den: d };
  }

  // Simple fraction: "3/4"
  const fracMatch = /^(-?\d+)\s*\/\s*(\d+)$/.exec(s);
  if (fracMatch) {
    const n = Number.parseInt(fracMatch[1], 10);
    const d = Number.parseInt(fracMatch[2], 10);
    if (d === 0) return null;
    return { num: n === 0 ? 0 : n, den: d };
  }

  // Whole integer: "5"
  if (/^-?\d+$/.test(s)) {
    const n = Number.parseInt(s, 10);
    return { num: n === 0 ? 0 : n, den: 1 };
  }

  return null;
}
