import type { WorksheetVisual } from '../components/worksheet/types.ts';

export interface BigRational {
  readonly num: bigint;
  readonly den: bigint;
}

export function bigintAbs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

export function bigintGcd(a: bigint, b: bigint): bigint {
  let x = bigintAbs(a);
  let y = bigintAbs(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function bigintLcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return bigintAbs((a / bigintGcd(a, b)) * b);
}

export function ratNormalize(num: bigint, den: bigint): BigRational {
  if (den === 0n) {
    throw new Error('Division by zero in BigRational');
  }
  if (num === 0n) {
    return { num: 0n, den: 1n };
  }
  const sign = den < 0n ? -1n : 1n;
  const sNum = num * sign;
  const sDen = bigintAbs(den);
  const g = bigintGcd(sNum, sDen);
  return { num: sNum / g, den: sDen / g };
}

export function ratFromInt(n: number | bigint): BigRational {
  if (typeof n === 'bigint') return { num: n, den: 1n };
  if (!Number.isFinite(n) || !Number.isInteger(n)) {
    throw new Error(`ratFromInt expected integer, got ${n}`);
  }
  return { num: BigInt(n), den: 1n };
}

export function ratFromDecimalStr(raw: string): BigRational | null {
  let cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;

  let sign = 1n;
  if (cleaned.startsWith('-')) {
    sign = -1n;
    cleaned = cleaned.slice(1).trim();
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1).trim();
  }

  if (cleaned === '.' || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
    return null;
  }

  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) {
    return { num: sign * BigInt(cleaned), den: 1n };
  }

  const intPart = cleaned.slice(0, dotIdx) || '0';
  const fracPart = cleaned.slice(dotIdx + 1);
  if (fracPart.length === 0) {
    return { num: sign * BigInt(intPart), den: 1n };
  }

  const scale = 10n ** BigInt(fracPart.length);
  const num = sign * (BigInt(intPart) * scale + BigInt(fracPart));
  return ratNormalize(num, scale);
}

export function ratFromMixedOrFrac(raw: string): BigRational | null {
  let s = raw.trim().replace(/,/g, '').replace(/\s+/g, ' ');
  if (!s) return null;

  let sign = 1n;
  if (s.startsWith('-')) {
    sign = -1n;
    s = s.slice(1).trim();
  } else if (s.startsWith('+')) {
    s = s.slice(1).trim();
  }

  // Mixed number: "w n/d"
  const mixedMatch = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (mixedMatch) {
    const w = BigInt(mixedMatch[1]);
    const n = BigInt(mixedMatch[2]);
    const d = BigInt(mixedMatch[3]);
    if (d === 0n) return null;
    return ratNormalize(sign * (w * d + n), d);
  }

  // Simple fraction: "n/d"
  const fracMatch = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (fracMatch) {
    const n = BigInt(fracMatch[1]);
    const d = BigInt(fracMatch[2]);
    if (d === 0n) return null;
    return ratNormalize(sign * n, d);
  }

  // Decimal or integer
  const dec = ratFromDecimalStr(s);
  if (!dec) return null;
  return { num: sign * dec.num, den: dec.den };
}

export function ratAdd(a: BigRational, b: BigRational): BigRational {
  return ratNormalize(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function ratSub(a: BigRational, b: BigRational): BigRational {
  return ratNormalize(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function ratMul(a: BigRational, b: BigRational): BigRational {
  return ratNormalize(a.num * b.num, a.den * b.den);
}

export function ratDiv(a: BigRational, b: BigRational): BigRational {
  if (b.num === 0n) {
    throw new Error('Division by zero in ratDiv');
  }
  return ratNormalize(a.num * b.den, a.den * b.num);
}

export function ratCmp(a: BigRational, b: BigRational): -1 | 0 | 1 {
  const left = a.num * b.den;
  const right = b.num * a.den;
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function ratEq(a: BigRational, b: BigRational): boolean {
  return a.num * b.den === b.num * a.den;
}

export function ratToCanonicalString(r: BigRational): string {
  const n = ratNormalize(r.num, r.den);
  if (n.den === 1n) return n.num.toString();
  return `${n.num}/${n.den}`;
}

export function ratToMixedString(r: BigRational): string {
  const n = ratNormalize(r.num, r.den);
  if (n.den === 1n) return n.num.toString();
  const absNum = bigintAbs(n.num);
  if (absNum < n.den) return `${n.num}/${n.den}`;
  const whole = absNum / n.den;
  const rem = absNum % n.den;
  const prefix = n.num < 0n ? '-' : '';
  if (rem === 0n) return `${prefix}${whole}`;
  return `${prefix}${whole} ${rem}/${n.den}`;
}

export function ratToDecimalString(r: BigRational): string | null {
  const n = ratNormalize(r.num, r.den);
  let d = n.den;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos += 1;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives += 1;
  }
  if (d !== 1n) return null;

  const places = Math.max(twos, fives);
  if (places === 0) return n.num.toString();
  const mult = 2n ** BigInt(places - twos) * 5n ** BigInt(places - fives);
  const absScaled = bigintAbs(n.num) * mult;
  const s = absScaled.toString().padStart(places + 1, '0');
  const intPart = s.slice(0, s.length - places);
  const fracPart = s.slice(s.length - places).replace(/0+$/, '');
  const sign = n.num < 0n ? '-' : '';
  return fracPart ? `${sign}${intPart}.${fracPart}` : `${sign}${intPart}`;
}

export function ratRoundAtExponent(r: BigRational, exponent: number): BigRational {
  const norm = ratNormalize(r.num, r.den);
  const place: BigRational =
    exponent >= 0
      ? { num: 10n ** BigInt(exponent), den: 1n }
      : { num: 1n, den: 10n ** BigInt(-exponent) };
  const scaled = ratDiv(norm, place);
  const absNum = bigintAbs(scaled.num);
  const q = absNum / scaled.den;
  const rem = absNum % scaled.den;
  const roundedInt = rem * 2n >= scaled.den ? q + 1n : q;
  const signedInt = scaled.num < 0n ? -roundedInt : roundedInt;
  return ratMul({ num: signedInt, den: 1n }, place);
}

export function ratRoundAtPlace(r: BigRational, placePower10: number | BigRational): BigRational {
  if (typeof placePower10 !== 'number') {
    const scaled = ratDiv(r, placePower10);
    const absNum = bigintAbs(scaled.num);
    const q = absNum / scaled.den;
    const rem = absNum % scaled.den;
    const roundedInt = rem * 2n >= scaled.den ? q + 1n : q;
    const signedInt = scaled.num < 0n ? -roundedInt : roundedInt;
    return ratMul({ num: signedInt, den: 1n }, placePower10);
  }
  if (!Number.isFinite(placePower10) || placePower10 <= 0) {
    throw new Error(`Invalid rounding place: ${placePower10}`);
  }
  const str = placePower10.toString();
  const placeRat = ratFromDecimalStr(str);
  if (!placeRat) {
    throw new Error(`Unsupported rounding place: ${placePower10}`);
  }
  return ratRoundAtPlace(r, placeRat);
}

// ============================================================================
// Superscripts & Arithmetic Expression Evaluator
// ============================================================================

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

function normalizeSuperscripts(expr: string): string {
  return expr.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (sup) => {
    const digits = Array.from(sup)
      .map((ch) => SUPERSCRIPT_MAP[ch] ?? '')
      .join('');
    return `^${digits}`;
  });
}

type ExprToken =
  | { type: 'num'; value: BigRational }
  | { type: 'op'; op: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeMathExpr(rawExpr: string): ExprToken[] | null {
  const expr = normalizeSuperscripts(rawExpr)
    .replaceAll('−', '-')
    .replaceAll('–', '-')
    .replaceAll('×', '*')
    .replaceAll('÷', ' ÷ ')
    .trim();
  if (!expr) return null;

  const tokens: ExprToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '+' || ch === '*' || ch === '^' || ch === '÷') {
      tokens.push({ type: 'op', op: ch === '÷' ? '/' : ch });
      i += 1;
      continue;
    }
    if (ch === '/') {
      tokens.push({ type: 'op', op: '/' });
      i += 1;
      continue;
    }
    if (ch === '-') {
      tokens.push({ type: 'op', op: '-' });
      i += 1;
      continue;
    }

    // Number / Mixed number / Fraction / Decimal
    if (/\d/.test(ch) || (ch === '.' && i + 1 < expr.length && /\d/.test(expr[i + 1]))) {
      const rest = expr.slice(i);
      // Mixed number literal: "w n/d" only if not preceded by a number or rparen
      const mixedMatch = /^(\d+(?:,\d{3})*)\s+(\d+)\s*\/\s*(\d+)(?![.\d])/.exec(rest);
      if (mixedMatch) {
        const prev = tokens[tokens.length - 1];
        if (!prev || prev.type === 'op' || prev.type === 'lparen') {
          const rat = ratFromMixedOrFrac(`${mixedMatch[1]} ${mixedMatch[2]}/${mixedMatch[3]}`);
          if (!rat) return null;
          tokens.push({ type: 'num', value: rat });
          i += mixedMatch[0].length;
          continue;
        }
      }

      // Fraction literal: "n/d" (tighter than surrounding × or ÷)
      const fracMatch = /^(\d+)\s*\/\s*(\d+)(?![.\d])/.exec(rest);
      if (fracMatch) {
        const afterIdx = fracMatch[0].length;
        const nextChar = rest[afterIdx];
        if (nextChar !== '^') {
          const rat = ratFromMixedOrFrac(`${fracMatch[1]}/${fracMatch[2]}`);
          if (!rat) return null;
          tokens.push({ type: 'num', value: rat });
          i += fracMatch[0].length;
          continue;
        }
      }

      // Decimal or integer with optional commas
      const numMatch = /^(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d*)?|\.\d+)/.exec(rest);
      if (!numMatch) return null;
      const rat = ratFromDecimalStr(numMatch[0]);
      if (!rat) return null;
      tokens.push({ type: 'num', value: rat });
      i += numMatch[0].length;
      continue;
    }

    return null;
  }

  return tokens;
}

export function evaluateArithmeticExpr(rawExpr: string): BigRational | null {
  const tokens = tokenizeMathExpr(rawExpr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;

  function parseAddSub(): BigRational | null {
    let left = parseMulDiv();
    if (!left) return null;
    while (pos < tokens!.length) {
      const tok = tokens![pos];
      if (tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
        pos += 1;
        const right = parseMulDiv();
        if (!right) return null;
        left = tok.op === '+' ? ratAdd(left, right) : ratSub(left, right);
      } else {
        break;
      }
    }
    return left;
  }

  function parseMulDiv(): BigRational | null {
    let left = parsePow();
    if (!left) return null;
    while (pos < tokens!.length) {
      const tok = tokens![pos];
      if (tok.type === 'op' && (tok.op === '*' || tok.op === '/')) {
        pos += 1;
        const right = parsePow();
        if (!right) return null;
        if (tok.op === '/') {
          if (right.num === 0n) return null;
          left = ratDiv(left, right);
        } else {
          left = ratMul(left, right);
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePow(): BigRational | null {
    const base = parseUnary();
    if (!base) return null;
    if (pos < tokens!.length) {
      const tok = tokens![pos];
      if (tok.type === 'op' && tok.op === '^') {
        pos += 1;
        const exp = parseUnary();
        if (!exp || exp.den !== 1n || exp.num < 0n || exp.num > 12n) return null;
        let acc: BigRational = { num: 1n, den: 1n };
        for (let k = 0n; k < exp.num; k += 1n) {
          acc = ratMul(acc, base);
        }
        return acc;
      }
    }
    return base;
  }

  function parseUnary(): BigRational | null {
    if (pos < tokens!.length) {
      const tok = tokens![pos];
      if (tok.type === 'op' && tok.op === '-') {
        pos += 1;
        const inner = parseUnary();
        if (!inner) return null;
        return { num: -inner.num, den: inner.den };
      }
      if (tok.type === 'op' && tok.op === '+') {
        pos += 1;
        return parseUnary();
      }
    }
    return parsePrimary();
  }

  function parsePrimary(): BigRational | null {
    if (pos >= tokens!.length) return null;
    const tok = tokens![pos];
    if (tok.type === 'num') {
      pos += 1;
      return tok.value;
    }
    if (tok.type === 'lparen') {
      pos += 1;
      const inner = parseAddSub();
      if (!inner || pos >= tokens!.length || tokens![pos].type !== 'rparen') {
        return null;
      }
      pos += 1;
      return inner;
    }
    return null;
  }

  const result = parseAddSub();
  if (!result || pos !== tokens.length) return null;
  return result;
}

// ============================================================================
// Multi-Format Answer Parser
// ============================================================================

export type ParsedMathAnswer =
  | { kind: 'rational'; value: BigRational; raw: string }
  | {
      kind: 'division-remainder';
      quotient: bigint;
      remainder: bigint;
      rational?: BigRational;
      altForms: BigRational[];
      raw: string;
    }
  | { kind: 'comparison'; symbol: '<' | '=' | '>'; raw: string }
  | { kind: 'pair'; x: BigRational; y: BigRational; raw: string }
  | { kind: 'time'; hour: number; minute: number; totalMinutes: number; raw: string }
  | { kind: 'money'; cents: bigint; value: BigRational; raw: string }
  | { kind: 'boolean'; value: boolean; raw: string }
  | { kind: 'parity'; value: 'even' | 'odd'; raw: string }
  | { kind: 'primality'; value: 'prime' | 'composite'; raw: string }
  | { kind: 'angle-class'; value: 'acute' | 'right' | 'obtuse' | 'straight'; raw: string }
  | { kind: 'list'; items: BigRational[]; raw: string }
  | { kind: 'word'; value: string; raw: string };

const UNIT_SUFFIX_RE =
  /\s*(?:cubic\s+(?:units|cm|in|ft|m)|square\s+(?:units|cm|in|ft|m)|sq\.?\s*(?:units|cm|in|ft|m)|cu\.?\s*(?:units|cm|in|ft|m)|unit\s+cubes?|cubes?|units?|inches|inch|in|centimeters?|cm|meters?|m|kilometers?|km|millimeters?|mm|milliliters?|mL|liters?|L|grams?|g|kilograms?|kg|minutes?|mins?|min|hours?|hrs?|hr|seconds?|sec|yards?|yd|feet|foot|ft|pounds?|lb|lbs|ounces?|oz|gallons?|gal|quarts?|qt|pints?|pt|cups?|c|cents?|lines?\s+of\s+symmetry|pairs?|wholes?|whole|students?|pets?|votes?|pages?|plates?|bags?|jars?|boxes?|sheets?|apples?|stickers?|frogs?|marbles?|crayons?|books?|blocks?|cards?|stars?|pencils?|leaves?|flowers?|cookies?|tomatoes?|birds?|ducks?|bears?|°)\s*$/i;

export function stripUnitSuffix(raw: string): string {
  let prev = raw.trim();
  for (let pass = 0; pass < 3; pass++) {
    const next = prev.replace(UNIT_SUFFIX_RE, '').trim();
    if (next === prev) break;
    prev = next;
  }
  return prev;
}

export function parseComparisonToken(raw: string): '<' | '=' | '>' | null {
  const norm = raw.trim().toLowerCase();
  if (norm === '<' || norm === 'less' || norm === 'less than' || norm === 'fewer') return '<';
  if (norm === '=' || norm === 'equal' || norm === 'equal to' || norm === 'same') return '=';
  if (norm === '>' || norm === 'greater' || norm === 'greater than' || norm === 'more') return '>';
  return null;
}

export function parseMathAnswer(raw: string): ParsedMathAnswer {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  // Comparison symbol
  const cmpSym = parseComparisonToken(trimmed);
  if (cmpSym) {
    return { kind: 'comparison', symbol: cmpSym, raw };
  }

  // Boolean / Parity / Primality / Angle class
  if (lower === 'true' || lower === 'false') {
    return { kind: 'boolean', value: lower === 'true', raw };
  }
  if (lower === 'even' || lower === 'odd') {
    return { kind: 'parity', value: lower, raw };
  }
  if (lower === 'prime' || lower === 'composite') {
    return { kind: 'primality', value: lower, raw };
  }
  if (lower === 'acute' || lower === 'right' || lower === 'obtuse' || lower === 'straight') {
    return { kind: 'angle-class', value: lower, raw };
  }

  // Money: "48¢", "$1.25"
  const centMatch = /^(\d+(?:,\d{3})*)\s*¢$/.exec(trimmed);
  if (centMatch) {
    const cents = BigInt(centMatch[1].replace(/,/g, ''));
    return { kind: 'money', cents, value: ratNormalize(cents, 100n), raw };
  }
  const dollarMatch = /^\$\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)$/.exec(trimmed);
  if (dollarMatch) {
    const dec = ratFromDecimalStr(dollarMatch[1]);
    if (dec) {
      const scaled = ratMul(dec, { num: 100n, den: 1n });
      if (scaled.den === 1n) {
        return { kind: 'money', cents: scaled.num, value: dec, raw };
      }
    }
  }

  // 12-hour clock time: "h:mm"
  const timeMatch = /^(\d{1,2})\s*:\s*(\d{2})$/.exec(trimmed);
  if (timeMatch) {
    const hour = Number.parseInt(timeMatch[1], 10);
    const minute = Number.parseInt(timeMatch[2], 10);
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute < 60) {
      return { kind: 'time', hour, minute, totalMinutes: (hour % 12) * 60 + minute, raw };
    }
  }

  // Ordered pair: "(x, y)" or "x, y"
  const pairMatch = /^\(\s*(-?[\d.,/\s]+)\s*,\s*(-?[\d.,/\s]+)\s*\)$/.exec(trimmed);
  if (pairMatch) {
    const x = ratFromMixedOrFrac(pairMatch[1]);
    const y = ratFromMixedOrFrac(pairMatch[2]);
    if (x && y) {
      return { kind: 'pair', x, y, raw };
    }
  }

  // Division with Remainder: "1,913 R 3" or "424 R 5"
  const remMatch = /^(\d+(?:,\d{3})*)\s+[Rr]\s*(\d+)$/.exec(trimmed);
  if (remMatch) {
    const q = BigInt(remMatch[1].replace(/,/g, ''));
    const r = BigInt(remMatch[2]);
    return { kind: 'division-remainder', quotient: q, remainder: r, altForms: [], raw };
  }

  // Fractional remainder with parenthetical: "36 1/4 (36 2/8)" or "26 3/4 (26 24/32)"
  const fracRemParen = /^(\d+\s+\d+\/\d+|\d+\/\d+)\s*\(\s*(\d+\s+\d+\/\d+|\d+\/\d+)\s*\)$/.exec(trimmed);
  if (fracRemParen) {
    const r1 = ratFromMixedOrFrac(fracRemParen[1]);
    const r2 = ratFromMixedOrFrac(fracRemParen[2]);
    if (r1 && r2) {
      const q = r1.num / r1.den;
      const rem = r1.num % r1.den;
      return {
        kind: 'division-remainder',
        quotient: q,
        remainder: rem,
        rational: r1,
        altForms: [r1, r2],
        raw,
      };
    }
  }

  // Strip common unit suffixes and check rational
  const stripped = stripUnitSuffix(trimmed);
  const directRat = ratFromMixedOrFrac(stripped);
  if (directRat) {
    return { kind: 'rational', value: directRat, raw };
  }

  // Comma-separated list of integers/decimals/fractions (e.g. "6, 12, 18, 24, 30, 36")
  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const rats = parts.map((p) => ratFromMixedOrFrac(p));
      if (rats.every((r): r is BigRational => r !== null)) {
        // Distinguish 2-item "x, y" vs list? Only if explicitly no parens: keep as list
        return { kind: 'list', items: rats, raw };
      }
    }
  }

  return { kind: 'word', value: lower, raw };
}

export function extractRationalList(raw: string): BigRational[] | null {
  const parts = raw
    .split(',')
    .map((p) => ratFromMixedOrFrac(p.trim()))
    .filter((r): r is BigRational => r !== null);
  return parts.length > 0 ? parts : null;
}

// ============================================================================
// Self-Contained Geometry, Counting, Number Theory & Unit Rules
// ============================================================================

export function countDots(text: string): number {
  return (text.match(/●/g) ?? []).length;
}

export interface FlatShapeRule {
  readonly name: string;
  readonly sides: number;
  readonly corners: number;
  readonly curved: number;
}

export const K2_FLAT_SHAPES_ORACLE: Record<string, FlatShapeRule> = {
  circle: { name: 'Circle', sides: 0, corners: 0, curved: 1 },
  triangle: { name: 'Triangle', sides: 3, corners: 3, curved: 0 },
  square: { name: 'Square', sides: 4, corners: 4, curved: 0 },
  rectangle: { name: 'Rectangle', sides: 4, corners: 4, curved: 0 },
  hexagon: { name: 'Hexagon', sides: 6, corners: 6, curved: 0 },
  pentagon: { name: 'Pentagon', sides: 5, corners: 5, curved: 0 },
  trapezoid: { name: 'Trapezoid', sides: 4, corners: 4, curved: 0 },
  rhombus: { name: 'Rhombus', sides: 4, corners: 4, curved: 0 },
  parallelogram: { name: 'Parallelogram', sides: 4, corners: 4, curved: 0 },
};

export interface SolidShapeRule {
  readonly name: string;
  readonly flatFaces: number;
  readonly curvedSurfaces: number;
}

export const K_SOLID_SHAPES_ORACLE: Record<string, SolidShapeRule> = {
  cube: { name: 'Cube', flatFaces: 6, curvedSurfaces: 0 },
  sphere: { name: 'Sphere', flatFaces: 0, curvedSurfaces: 1 },
  cone: { name: 'Cone', flatFaces: 1, curvedSurfaces: 1 },
  cylinder: { name: 'Cylinder', flatFaces: 2, curvedSurfaces: 1 },
};

export const G3_QUAD_HIERARCHY_ORACLE: Record<string, readonly string[]> = {
  square: ['Quadrilateral', 'Parallelogram', 'Rectangle', 'Rhombus', 'Square'],
  rectangle: ['Quadrilateral', 'Parallelogram', 'Rectangle'],
  rhombus: ['Quadrilateral', 'Parallelogram', 'Rhombus'],
  parallelogram: ['Quadrilateral', 'Parallelogram'],
  trapezoid: ['Quadrilateral', 'Trapezoid'],
  'general-quad': ['Quadrilateral'],
};

export function classifyAngleOracle(deg: number): 'Acute' | 'Right' | 'Obtuse' | 'Straight' {
  if (deg === 90) return 'Right';
  if (deg === 180) return 'Straight';
  if (deg > 0 && deg < 90) return 'Acute';
  return 'Obtuse';
}

export const G4_SYMMETRY_ORACLE: Record<string, number> = {
  square: 4,
  rectangle: 2,
  rhombus: 2,
  'equilateral-triangle': 3,
  'equilateral triangle': 3,
  'isosceles-triangle': 1,
  'isosceles triangle': 1,
  'isosceles-trapezoid': 1,
  'isosceles trapezoid': 1,
  trapezoid: 1,
  'scalene-triangle': 0,
  'scalene triangle': 0,
  'right-triangle': 0,
  'right triangle': 0,
  parallelogram: 0,
  'regular-hexagon': 6,
  'regular hexagon': 6,
  'regular-pentagon': 5,
  'regular pentagon': 5,
};

export const US_COIN_CENTS_ORACLE: Record<'penny' | 'nickel' | 'dime' | 'quarter', number> = {
  penny: 1,
  nickel: 5,
  dime: 10,
  quarter: 25,
};

export const UNIT_CONVERSION_FACTORS_ORACLE: Record<string, number> = {
  'km->m': 1000,
  'm->cm': 100,
  'm->mm': 1000,
  'cm->mm': 10,
  'kg->g': 1000,
  'l->ml': 1000,
  'hr->min': 60,
  'min->sec': 60,
  'yd->ft': 3,
  'ft->in': 12,
  'yd->in': 36,
  'lb->oz': 16,
  'gal->qt': 4,
  'qt->pt': 2,
  'pt->cup': 2,
  'gal->pt': 8,
  'gal->cup': 16,
  'qt->cup': 4,
};

export function gcdOracle(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcmOracle(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a / gcdOracle(a, b)) * b);
}

export function getFactorPairsOracle(n: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let i = 1; i * i <= n; i += 1) {
    if (n % i === 0) {
      pairs.push([i, n / i]);
    }
  }
  return pairs;
}

export function getFactorsOracle(n: number): number[] {
  const small: number[] = [];
  const large: number[] = [];
  for (let i = 1; i * i <= n; i += 1) {
    if (n % i === 0) {
      small.push(i);
      if (i !== n / i) large.unshift(n / i);
    }
  }
  return [...small, ...large];
}

export function isPrimeOracle(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) return false;
  }
  return true;
}

// ============================================================================
// Compound Answer Verifier (Checks Every Sub-Clause & Parenthetical)
// ============================================================================

export function verifyCompoundNumberAnswer(
  answerStr: string,
  expectedRational: BigRational,
  options?: {
    expectedBaseArea?: BigRational;
    expectedQuotient?: bigint;
    expectedRemainder?: bigint;
    expectedDivisor?: bigint;
    expectedMissingNumerator?: bigint;
    expectedAngleClass?: 'Acute' | 'Right' | 'Obtuse' | 'Straight';
    expectedFactFamily?: { a: number; b: number; prod: number };
    expectedPair?: { x: number; y: number };
    expectedCmpSymbol?: '<' | '=' | '>';
    expectedCmpWords?: string[];
  }
): { ok: boolean; reason?: string } {
  const trimmed = answerStr.trim();

  // Case 1: Remainder division "q r/d (q r_unsimp/d)" or "q R r"
  if (options?.expectedQuotient !== undefined && options?.expectedRemainder !== undefined) {
    const q = options.expectedQuotient;
    const r = options.expectedRemainder;
    const d = options.expectedDivisor;

    if (r === 0n) {
      if (trimmed.includes('=') && !trimmed.includes(';')) {
        return verifyEqualityChain(trimmed, { num: q, den: 1n });
      }
      const p = parseMathAnswer(trimmed);
      if (p.kind !== 'rational' || !ratEq(p.value, { num: q, den: 1n })) {
        return { ok: false, reason: `Expected exact quotient ${q}, got "${trimmed}"` };
      }
      return { ok: true };
    }

    // Whole remainder format: "Q R r" (or "a ÷ b = Q R r")
    const wholeRemBody = trimmed.includes('=') ? trimmed.split('=').pop()!.trim() : trimmed;
    const wholeRemM = /^(\d+(?:,\d{3})*)\s+R\s+(\d+)$/i.exec(wholeRemBody);
    if (wholeRemM) {
      const gotQ = BigInt(wholeRemM[1].replace(/,/g, ''));
      const gotR = BigInt(wholeRemM[2]);
      if (gotQ !== q || gotR !== r) {
        return { ok: false, reason: `Expected ${q} R ${r}, got "${trimmed}"` };
      }
      if (trimmed.includes('=') && d !== undefined) {
        const lhsVal = evaluateArithmeticExpr(trimmed.split('=')[0]);
        if (!lhsVal || !ratEq(lhsVal, ratNormalize(q * d + r, d))) {
          return { ok: false, reason: `LHS mismatch in "${trimmed}"` };
        }
      }
      return { ok: true };
    }

    // Fractional remainder format: "q num/den" or "q s_num/s_den (q r/d)"
    if (d !== undefined) {
      const targetRat = ratNormalize(q * d + r, d);
      const parenM = /^([^()]+)\(([^()]+)\)$/.exec(trimmed);
      if (parenM) {
        const leftRat = ratFromMixedOrFrac(parenM[1].trim());
        const rightRat = ratFromMixedOrFrac(parenM[2].trim());
        if (!leftRat || !rightRat || !ratEq(leftRat, targetRat) || !ratEq(rightRat, targetRat)) {
          return {
            ok: false,
            reason: `Fractional remainder parenthetical "${trimmed}" does not equal ${q} + ${r}/${d}`,
          };
        }
        return { ok: true };
      }
      const singleRat = ratFromMixedOrFrac(trimmed);
      if (!singleRat || !ratEq(singleRat, targetRat)) {
        return { ok: false, reason: `Expected ${q} ${r}/${d}, got "${trimmed}"` };
      }
      return { ok: true };
    }
  }

  // Case 2: Volume with Base parenthetical: "30 cubic units (Base = 15)"
  if (options?.expectedBaseArea !== undefined) {
    const baseM = /^(.+?)\s*\(\s*Base\s*=\s*(\d+(?:,\d{3})*)\s*\)$/i.exec(trimmed);
    if (baseM) {
      const volParsed = parseMathAnswer(baseM[1]);
      const baseRat = ratFromDecimalStr(baseM[2]);
      if (volParsed.kind !== 'rational' || !ratEq(volParsed.value, expectedRational)) {
        return { ok: false, reason: `Volume mismatch in "${trimmed}"` };
      }
      if (!baseRat || !ratEq(baseRat, options.expectedBaseArea)) {
        return {
          ok: false,
          reason: `Base area mismatch in "${trimmed}": expected ${ratToCanonicalString(options.expectedBaseArea)}`,
        };
      }
      return { ok: true };
    }
  }

  // Case 3: Missing numerator parenthetical: "4/10 (missing numerator = 4)"
  if (options?.expectedMissingNumerator !== undefined) {
    const missM = /^(.+?)\s*\(\s*missing\s+numerator\s*=\s*(\d+)\s*\)$/i.exec(trimmed);
    if (missM) {
      const fracStr = missM[1].trim();
      const fracRat = ratFromMixedOrFrac(fracStr);
      const missVal = BigInt(missM[2]);
      if (!fracRat || !ratEq(fracRat, expectedRational)) {
        return { ok: false, reason: `Fraction equivalence mismatch in "${trimmed}"` };
      }
      if (missVal !== options.expectedMissingNumerator) {
        return {
          ok: false,
          reason: `Missing numerator mismatch in "${trimmed}": expected ${options.expectedMissingNumerator}`,
        };
      }
      const rawFracParts = /^(\d+)\s*\/\s*(\d+)$/.exec(fracStr);
      if (rawFracParts && BigInt(rawFracParts[1]) !== options.expectedMissingNumerator) {
        return {
          ok: false,
          reason: `Fraction numerator in "${trimmed}" does not match missing numerator ${options.expectedMissingNumerator}`,
        };
      }
      return { ok: true };
    }
  }

  // Case 4: Protractor angle + type: "120° (Obtuse)"
  if (options?.expectedAngleClass !== undefined) {
    const angM = /^(\d+)\s*°\s*\(\s*(Acute|Right|Obtuse|Straight)\s*\)$/i.exec(trimmed);
    if (!angM) {
      return { ok: false, reason: `Expected angle + classification, got "${trimmed}"` };
    }
    const degRat = ratFromInt(Number.parseInt(angM[1], 10));
    if (!ratEq(degRat, expectedRational)) {
      return { ok: false, reason: `Angle measure mismatch in "${trimmed}"` };
    }
    if (angM[2].toLowerCase() !== options.expectedAngleClass.toLowerCase()) {
      return {
        ok: false,
        reason: `Angle class mismatch in "${trimmed}": expected ${options.expectedAngleClass}`,
      };
    }
    return { ok: true };
  }

  // Case 5: Comparison statement "a < b", "< (Less than)", or bare "<"
  if (options?.expectedCmpSymbol !== undefined) {
    const bareCmp = parseComparisonToken(trimmed);
    if (bareCmp !== null) {
      if (bareCmp !== options.expectedCmpSymbol) {
        return { ok: false, reason: `Comparison symbol mismatch in "${trimmed}"` };
      }
      return { ok: true };
    }
    const symParenM = /^([<=>])\s*\(\s*([^)]+)\s*\)$/.exec(trimmed);
    if (symParenM) {
      if (symParenM[1] !== options.expectedCmpSymbol) {
        return { ok: false, reason: `Comparison symbol mismatch in "${trimmed}"` };
      }
      const wordNorm = symParenM[2].trim().toLowerCase();
      if (options.expectedCmpWords) {
        if (!options.expectedCmpWords.map((w) => w.toLowerCase()).includes(wordNorm)) {
          return { ok: false, reason: `Comparison label mismatch in "${trimmed}"` };
        }
      }
      const symLabelOk =
        (symParenM[1] === '<' && wordNorm.includes('less')) ||
        (symParenM[1] === '>' && wordNorm.includes('greater')) ||
        (symParenM[1] === '=' && wordNorm.includes('equal'));
      if (
        (wordNorm.includes('less') || wordNorm.includes('greater') || wordNorm.includes('equal')) &&
        !symLabelOk
      ) {
        return { ok: false, reason: `Comparison label "${symParenM[2]}" contradicts symbol "${symParenM[1]}"` };
      }
      return { ok: true };
    }
    const cmpLineM = /^(.+?)\s+([<=>])\s+(.+)$/.exec(trimmed);
    if (cmpLineM) {
      if (cmpLineM[2] !== options.expectedCmpSymbol) {
        return { ok: false, reason: `Comparison symbol mismatch in "${trimmed}"` };
      }
      const leftRat = ratFromMixedOrFrac(cmpLineM[1].trim());
      const rightRat = ratFromMixedOrFrac(cmpLineM[3].trim());
      if (leftRat && rightRat) {
        const actualCmp = ratCmp(leftRat, rightRat);
        const actualSym = actualCmp < 0 ? '<' : actualCmp > 0 ? '>' : '=';
        if (actualSym !== cmpLineM[2]) {
          return { ok: false, reason: `False comparison "${trimmed}"` };
        }
      }
      return { ok: true };
    }
  }

  // Case 6: Equalities & "(or ...)" chains like "6/4 = 1 2/4 (or 1 1/2)" or "3/4 = 6/8" or "87/100 = 0.87" or "3/2 = 1 1/2"
  const parenOrM = /^(.+?)\s*\(\s*or\s+([^()]+)\s*\)$/i.exec(trimmed);
  if (parenOrM) {
    const leftChecks = verifyEqualityChain(parenOrM[1].trim(), expectedRational);
    if (!leftChecks.ok) return leftChecks;
    const rightRat = ratFromMixedOrFrac(stripUnitSuffix(parenOrM[2].trim()));
    if (!rightRat || !ratEq(rightRat, expectedRational)) {
      return { ok: false, reason: `Parenthetical alternative "${parenOrM[2]}" != expected` };
    }
    return { ok: true };
  }

  // Equality chain with trailing non-equation prose note: "35 ÷ 7 = 5 (5 cookies in each plate)" or "54 ÷ 9 = 6 (6 sheets)"
  const trailingProseParenM = /^(.+?)\s*\((?!\s*or\s+)([^()=]+)\)$/i.exec(trimmed);
  if (trailingProseParenM && trailingProseParenM[1].includes('=') && !trailingProseParenM[1].includes(';')) {
    const chainRes = verifyEqualityChain(trailingProseParenM[1].trim(), expectedRational);
    if (!chainRes.ok) return chainRes;
    const noteText = trailingProseParenM[2].trim();
    const leadingNumM = /^(\d+(?:,\d{3})*(?:\.\d+)?|\d+\/\d+)\s+[a-zA-Z]/.exec(noteText);
    if (leadingNumM) {
      const noteVal = ratFromMixedOrFrac(leadingNumM[1]);
      if (!noteVal || !ratEq(noteVal, expectedRational)) {
        return {
          ok: false,
          reason: `Parenthetical count "${noteText}" does not match expected ${ratToCanonicalString(expectedRational)}`,
        };
      }
    }
    return { ok: true };
  }

  // Equation in parenthetical like "24 square units (4 × 6 = 24)" or "12 (3 × 4 = 12)"
  const eqParenM = /^(.+?)\s*\(([^()]+)\)$/.exec(trimmed);
  if (eqParenM && eqParenM[2].includes('=') && !eqParenM[1].includes('=')) {
    const mainParsed = parseMathAnswer(stripUnitSuffix(eqParenM[1].trim()));
    if (mainParsed.kind !== 'rational' || !ratEq(mainParsed.value, expectedRational)) {
      return { ok: false, reason: `Leading answer "${eqParenM[1]}" != expected` };
    }
    const innerVerify = verifyStepsSummaryEquations(eqParenM[2]);
    if (!innerVerify.ok) {
      return { ok: false, reason: innerVerify.failures.join('; ') };
    }
    return { ok: true };
  }

  // Equality chain like "5/3 = 1 2/3" or "3/2 = 1 1/2" or "87/100 = 0.87" or "15/5 = 3"
  if (trimmed.includes('=') && !trimmed.includes(';')) {
    return verifyEqualityChain(trimmed, expectedRational);
  }

  // Plain rational
  const parsed = parseMathAnswer(trimmed);
  if (parsed.kind === 'rational' && ratEq(parsed.value, expectedRational)) {
    return { ok: true };
  }

  return {
    ok: false,
    reason: `Answer "${trimmed}" did not match expected ${ratToCanonicalString(expectedRational)}`,
  };
}

function verifyEqualityChain(chain: string, expected: BigRational): { ok: boolean; reason?: string } {
  const parts = chain.split('=').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { ok: false, reason: 'Empty equality chain' };
  for (const part of parts) {
    const stripped = stripUnitSuffix(part);
    const val = evaluateArithmeticExpr(stripped) ?? ratFromMixedOrFrac(stripped);
    if (!val || !ratEq(val, expected)) {
      return {
        ok: false,
        reason: `Chain part "${part}" evaluated to ${val ? ratToCanonicalString(val) : 'null'}, expected ${ratToCanonicalString(expected)}`,
      };
    }
  }
  return { ok: true };
}

// ============================================================================
// StepsSummary & Equation Verifier
// ============================================================================

export interface EquationVerificationResult {
  ok: boolean;
  checkedCount: number;
  failures: string[];
}

const HAS_OPERATOR_RE = /[+\-−×÷*/^⁰¹²³⁴⁵]/;
const PROSE_ACTION_PREFIX_RE =
  /(?:subtract|minus|add|plus|multiply|divide|take\s+away|borrow|remove|remaining)\s+$/i;

function isWordLabel(side: string): boolean {
  const cleaned = side.trim();
  if (!cleaned) return true;
  if (/[a-zA-Z]{2,}/.test(cleaned)) {
    // Allow unit suffixes only if preceded by a digit/fraction
    const stripped = stripUnitSuffix(cleaned);
    if (/[a-zA-Z]/.test(stripped)) return true;
  }
  return false;
}

export function verifyStepsSummaryEquations(text: string): EquationVerificationResult {
  const failures: string[] = [];
  let checkedCount = 0;

  // First check explicit remainder checks: "Check: q × d + r = dividend" or "q × d + r = dividend"
  const checkRemRegex =
    /(\d+(?:,\d{3})*)\s*[×x]\s*(\d+(?:,\d{3})*)\s*\+\s*(\d+(?:,\d{3})*)\s*=\s*(\d+(?:,\d{3})*)(?!\d|\s*[+\-−×÷*/])/g;
  let mRem: RegExpExecArray | null;
  while ((mRem = checkRemRegex.exec(text)) !== null) {
    const q = BigInt(mRem[1].replace(/,/g, ''));
    const d = BigInt(mRem[2].replace(/,/g, ''));
    const r = BigInt(mRem[3].replace(/,/g, ''));
    const div = BigInt(mRem[4].replace(/,/g, ''));
    checkedCount += 1;
    const prefix = text.slice(Math.max(0, mRem.index - 24), mRem.index);
    const isDivisionRemainderCheck = /\b(?:check|remainder|÷)\b/i.test(prefix) || /\bremainder\b/i.test(text);
    if (q * d + r !== div || (isDivisionRemainderCheck && r >= d)) {
      failures.push(`Invalid remainder check "${mRem[0]}"`);
    }
  }

  // Check inline division-with-remainder statements like "14÷4=3 r2" or "2,549 ÷ 6 = 424 R 5"
  const divRemRegex = /(\d+(?:,\d{3})*)\s*÷\s*(\d+(?:,\d{3})*)\s*=\s*(\d+(?:,\d{3})*)\s*[rR]\s*(\d+)/g;
  let mDivRem: RegExpExecArray | null;
  while ((mDivRem = divRemRegex.exec(text)) !== null) {
    const a = BigInt(mDivRem[1].replace(/,/g, ''));
    const b = BigInt(mDivRem[2].replace(/,/g, ''));
    const q = BigInt(mDivRem[3].replace(/,/g, ''));
    const r = BigInt(mDivRem[4].replace(/,/g, ''));
    checkedCount += 1;
    if (b === 0n || q * b + r !== a || r >= b) {
      failures.push(`Invalid division remainder "${mDivRem[0]}"`);
    }
  }

  // Split text into sentence/clause segments so labels like "Base = 12; Volume = 6 × 2 = 12" parse cleanly
  const clauses = text.split(/[;\n\r•→]+|\.(?!\d)/);

  for (const rawClause of clauses) {
    // Strip trailing "(...)" note if not containing '=' or process segments separated by ', '
    const subClauses = rawClause.split(/,\s+(?![^()]*\))/);
    let prevRhsVal: BigRational | null = null;
    for (const sub of subClauses) {
      // Remove any "Check:" or "Ones:" prefix before first '='
      const cleanedSub = sub.replace(/^\s*(?:Check|Total|Ones|Tens|Sum|Left|Right|Base|Volume|Area|Perimeter|Key|LCD[^:]*):\s*/i, '');
      if (!cleanedSub.includes('=')) {
        prevRhsVal = null;
        continue;
      }

      // Skip division-with-remainder already verified above
      if (/÷\s*\d+(?:,\d{3})*\s*=\s*\d+(?:,\d{3})*\s*[rR]\s*\d+/.test(cleanedSub)) {
        prevRhsVal = null;
        continue;
      }

      // Also strip "A = " label prefix if left side of first '=' is prose like "Base = 4 × 3 = 12"
      const parts = cleanedSub.split('=');
      if (parts.length < 2) {
        prevRhsVal = null;
        continue;
      }

      // Handle comma-chained running step like "245 + 100 = 345, + 30 = 375, + 8 = 383"
      const firstLhsClean = stripUnitSuffix(parts[0].trim());
      if (/^[+\-−]\s+\S/.test(firstLhsClean) && parts.length === 2 && prevRhsVal !== null) {
        const op = firstLhsClean.startsWith('+') ? '+' : '-';
        const deltaStr = stripUnitSuffix(firstLhsClean.slice(1).trim());
        let rhsRaw = parts[1].trim().replace(/\s*\([^)]*\)\s*$/, '').trim();
        if (rhsRaw.endsWith(')') && !rhsRaw.includes('(')) rhsRaw = rhsRaw.slice(0, -1).trim();
        const deltaVal = evaluateArithmeticExpr(deltaStr);
        const rhsVal = evaluateArithmeticExpr(stripUnitSuffix(rhsRaw));
        if (deltaVal && rhsVal) {
          const combined = op === '+' ? ratAdd(prevRhsVal, deltaVal) : ratSub(prevRhsVal, deltaVal);
          checkedCount += 1;
          if (!ratEq(combined, rhsVal)) {
            failures.push(
              `False running step "${ratToCanonicalString(prevRhsVal)} ${firstLhsClean} = ${rhsRaw}" (${ratToCanonicalString(combined)} != ${ratToCanonicalString(rhsVal)})`
            );
          }
          prevRhsVal = rhsVal;
        } else {
          prevRhsVal = null;
        }
        continue;
      }

      // Evaluate chains where adjacent segments are valid pure math expressions
      for (let idx = 0; idx < parts.length - 1; idx += 1) {
        let lhsRaw = parts[idx].trim();
        let rhsRaw = parts[idx + 1].trim();

        // Check prose verb before lhs if lhs has no operator (e.g., "... subtract 1 3/4 = 1 2/4")
        const lhsTrimmedLeading = lhsRaw.replace(/^.*\b(?:so|then|and|becomes|gives|equals|to\s+get|is)\s+/i, '');
        const hadProseVerb = PROSE_ACTION_PREFIX_RE.test(
          lhsRaw.slice(0, Math.max(0, lhsRaw.length - lhsTrimmedLeading.length))
        );

        // Trim any prose lead-in label before an expression (only when ':' is followed by whitespace, never clock times like "2:45")
        const colonMatches = Array.from(lhsRaw.matchAll(/:\s+/g));
        if (colonMatches.length > 0) {
          const lastColon = colonMatches[colonMatches.length - 1];
          lhsRaw = lhsRaw.slice((lastColon.index ?? 0) + lastColon[0].length).trim();
        }

        // Strip trailing parenthetical note from rhs (e.g. "12 (square fact)")
        rhsRaw = rhsRaw.replace(/\s*\([^)]*\)\s*$/, '').trim();
        // Strip leading '(' if lhs started inside parens like "(Check: 32 × 24"
        if (lhsRaw.startsWith('(') && !lhsRaw.includes(')')) {
          lhsRaw = lhsRaw.slice(1).trim();
        }
        if (rhsRaw.endsWith(')') && !rhsRaw.includes('(')) {
          rhsRaw = rhsRaw.slice(0, -1).trim();
        }

        // Verify elapsed clock-time equations like "Count forward from 2:25 to 2:45 = 20 min"
        const elapsedRangeM = /\bfrom\s+(\d{1,2}:\d{2})\s+to\s+(\d{1,2}:\d{2})\s*$/i.exec(lhsRaw);
        const minsRhsM = /^\s*(\d+)\s*(?:min|mins|minutes?)\s*\.?\s*$/i.exec(rhsRaw);
        if (elapsedRangeM && minsRhsM) {
          const startC = parse12HrClock(elapsedRangeM[1]);
          const endC = parse12HrClock(elapsedRangeM[2]);
          if (startC !== null && endC !== null) {
            const diff = ((endC - startC) + 720) % 720 || 720;
            const claimed = Number.parseInt(minsRhsM[1], 10);
            checkedCount += 1;
            if (diff !== claimed) {
              failures.push(`False elapsed time "${elapsedRangeM[1]} to ${elapsedRangeM[2]} = ${rhsRaw}" (${diff} min != ${claimed} min)`);
            }
            prevRhsVal = null;
            continue;
          }
        }
        const addClockM = /^\s*(\d{1,2}:\d{2})\s*([+\-−])\s*(\d+)\s*(?:min|mins|minutes?)\s*$/i.exec(lhsRaw);
        const clockRhsM = /^\s*(\d{1,2}:\d{2})\s*\.?\s*$/.exec(rhsRaw);
        if (addClockM && clockRhsM) {
          const startC = parse12HrClock(addClockM[1]);
          const endC = parse12HrClock(clockRhsM[1]);
          if (startC !== null && endC !== null) {
            const delta = Number.parseInt(addClockM[3], 10) * (addClockM[2] === '+' ? 1 : -1);
            const expectedClock = format12HrClock(startC + delta);
            const actualClock = format12HrClock(endC);
            checkedCount += 1;
            if (expectedClock !== actualClock) {
              failures.push(`False clock arithmetic "${lhsRaw} = ${rhsRaw}" (${expectedClock} != ${actualClock})`);
            }
            prevRhsVal = null;
            continue;
          }
        }

        // Strip unit suffixes on both sides
        const unitEqL = /^\s*([\d.,/]+)\s+(km|m|cm|mm|kg|g|l|ml|hr|min|sec|yd|ft|in|lb|oz|gal|qt|pt|cup)\s*$/i.exec(lhsRaw);
        const unitEqR = /^\s*([\d.,/]+)\s+(km|m|cm|mm|kg|g|l|ml|hr|min|sec|yd|ft|in|lb|oz|gal|qt|pt|cup)\s*$/i.exec(rhsRaw);
        if (unitEqL && unitEqR && unitEqL[2].toLowerCase() !== unitEqR[2].toLowerCase()) {
          const lNum = ratFromMixedOrFrac(unitEqL[1]);
          const rNum = ratFromMixedOrFrac(unitEqR[1]);
          const lu = unitEqL[2].toLowerCase();
          const ru = unitEqR[2].toLowerCase();
          const fwd = UNIT_CONVERSION_FACTORS_ORACLE[`${lu}->${ru}`];
          const rev = UNIT_CONVERSION_FACTORS_ORACLE[`${ru}->${lu}`];
          if (lNum && rNum && (fwd !== undefined || rev !== undefined)) {
            checkedCount += 1;
            const ok =
              fwd !== undefined
                ? ratEq(ratMul(lNum, ratFromInt(fwd)), rNum)
                : ratEq(lNum, ratMul(rNum, ratFromInt(rev!)));
            if (!ok) {
              failures.push(`False unit conversion "${lhsRaw} = ${rhsRaw}"`);
            }
            prevRhsVal = null;
            continue;
          }
        }

        const lhsClean = stripUnitSuffix(lhsRaw);
        const rhsClean = stripUnitSuffix(rhsRaw);

        if (isWordLabel(lhsClean) || isWordLabel(rhsClean)) {
          prevRhsVal = null;
          continue;
        }
        if (hadProseVerb && !HAS_OPERATOR_RE.test(lhsClean)) {
          prevRhsVal = null;
          continue;
        }

        const lhsVal = evaluateArithmeticExpr(lhsClean);
        const rhsVal = evaluateArithmeticExpr(rhsClean);
        if (!lhsVal || !rhsVal) {
          prevRhsVal = null;
          continue;
        }

        checkedCount += 1;
        if (!ratEq(lhsVal, rhsVal)) {
          failures.push(
            `False equation "${lhsRaw} = ${rhsRaw}" (${ratToCanonicalString(lhsVal)} != ${ratToCanonicalString(rhsVal)})`
          );
        }
        prevRhsVal = rhsVal;
      }
    }
  }

  return {
    ok: failures.length === 0,
    checkedCount,
    failures,
  };
}

// ============================================================================
// Self-Contained Text Prompt Oracle (Exit Tickets, Review Packets, Store-Kit)
// ============================================================================

function numFromCommaToken(raw: string): number {
  return Number.parseInt(raw.replace(/,/g, ''), 10);
}

function format12HrClock(totalMins: number): string {
  const normalized = ((totalMins % 720) + 720) % 720;
  const h = Math.floor(normalized / 60) || 12;
  const m = normalized % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

function parse12HrClock(raw: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const h = Number.parseInt(m[1], 10);
  const min = Number.parseInt(m[2], 10);
  if (h < 1 || h > 12 || min < 0 || min >= 60) return null;
  return (h % 12) * 60 + min;
}

export function verifyTextPromptWithOracle(
  promptRaw: string,
  expectedDisplay: string
): { matched: boolean; ok: boolean; reason?: string } {
  const prompt = promptRaw.trim();
  const ans = expectedDisplay.trim();

  // K Unit 1: dot counting
  if (/Count the .+ \((●(?:\s+●)*)\)/.test(prompt)) {
    const m = /\((●(?:\s+●)*)\)/.exec(prompt)!;
    const expected = countDots(m[1]);
    return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(expected)) };
  }
  if (/A (?:5|10)-frame shows/.test(prompt) && prompt.includes('●')) {
    const expected = countDots(prompt);
    return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(expected)) };
  }

  // K Unit 7: Sort & count dots in target category
  {
    const m = /Sorted "[^"]+" \((.+)\)\. How many items are in the "([^"]+)" category\?/i.exec(prompt);
    if (m) {
      const target = m[2].trim();
      const segs = m[1].split('|').map((s) => s.trim());
      const seg = segs.find((s) => s.startsWith(`${target}:`));
      if (seg) {
        const dots = countDots(seg);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(dots)) };
      }
    }
  }

  // K Unit 1 & 6: Count forward
  {
    const m = /Start at (\d+) and count forward (\d+|one|two|three|four) step/i.exec(prompt);
    if (m) {
      const wMap: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 };
      const steps = wMap[m[2].toLowerCase()] ?? Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + steps)) };
    }
  }

  // K Unit 2: Compare groups / numbers
  {
    let m = /Group A has (\d+) \w+ and Group B has (\d+) \w+\. Does Group A have MORE, FEWER, or the SAME/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const exp = a > b ? 'More' : a < b ? 'Fewer' : 'Same';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Compare the two written numbers .*: (\d+) ___ (\d+)/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const exp = a > b ? '>' : a < b ? '<' : '=';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Which number is (MORE|FEWER) \([^)]+\) between (\d+) \w+ and (\d+) \w+\?/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[2], 10);
      const b = Number.parseInt(m[3], 10);
      const exp = m[1].toUpperCase() === 'MORE' ? Math.max(a, b) : Math.min(a, b);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
    }
  }

  // K Unit 3 & G1 Unit 7 & G2 Unit 6 & K Unit 7: Shapes, Position, Puzzles, 3D Faces
  {
    // Additive shape sides/corners: "A triangle has 3 sides. A square has 4 sides. How many sides in all?"
    if (
      /has\s+\d+\s+(?:straight\s+)?(?:sides?|corners?)/i.test(prompt) &&
      /how many (?:straight )?(?:sides?|corners?) .*(?:in all|together)/i.test(prompt)
    ) {
      const nums = Array.from(prompt.matchAll(/\bhas\s+(\d+)\s+(?:straight\s+)?(?:sides?|corners?)/gi)).map((mm) =>
        Number.parseInt(mm[1], 10)
      );
      if (nums.length >= 2) {
        const sum = nums.reduce((a, b) => a + b, 0);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
      }
    }
    let m = /each have (\d+)\s+(?:square\s+)?(?:sides?|corners?)\.\s*How many (?:sides?|corners?) in all/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(2 * Number.parseInt(m[1], 10))) };
    }
    m = /^Two\s+\w+s.*Each\s+(?:\w+\s+)?has\s+(\d+)\s+(?:sides?|corners?)\.\s*How many (?:sides?|corners?) in all/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(2 * Number.parseInt(m[1], 10))) };
    }
    m = /\bhas\s+(\d+)\s+(?:corners?|sides?)\.\s*(?:If you already counted|You count)\s+(\d+)\s+(?:corners?|sides?)\.\s*How many more/i.exec(
      prompt
    );
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /\bneeds\s+(\d+)\s+triangles\.\s*(?:You )?(?:placed|place)\s+(\d+)\.\s*How many more/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /3D\s+(\w+)\s+has\s+(\d+)\s+total\s+surfaces?\s*\((\d+)\s+curved\)/i.exec(prompt);
    if (m) {
      const rule = K_SOLID_SHAPES_ORACLE[m[1].toLowerCase()];
      const exp = rule ? rule.flatFaces : Number.parseInt(m[2], 10) - Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
    }
    m = /How many (straight sides|corners) does an? (\w+) \([^)]+\) have\?/i.exec(prompt);
    if (m) {
      const rule = K2_FLAT_SHAPES_ORACLE[m[2].toLowerCase()];
      if (rule) {
        const exp = m[1].toLowerCase().includes('side') ? rule.sides : rule.corners;
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
      }
    }
    m = /Which flat shape is .* with (\d+) straight sides and (\d+) corners(.*)\?/i.exec(prompt);
    if (m) {
      const sides = Number.parseInt(m[1], 10);
      const note = m[3].toLowerCase();
      let exp = '';
      if (sides === 0) exp = 'Circle';
      else if (sides === 3) exp = 'Triangle';
      else if (sides === 6) exp = 'Hexagon';
      else if (sides === 4) exp = note.includes('all 4 sides equal') ? 'Square' : 'Rectangle';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Picture clue: "([^"]+)" Which position word/i.exec(prompt);
    if (m) {
      const clue = m[1].toLowerCase();
      const posWords = ['in front of', 'next to', 'above', 'below', 'beside', 'behind'];
      let found = posWords.find((w) => clue.includes(w));
      if (!found) {
        if (clue.includes('higher up') || clue.includes('over the')) found = 'above';
        else if (clue.includes('underneath') || clue.includes('down under')) found = 'below';
        else if (clue.includes('from the back')) found = 'behind';
        else if (clue.includes('covering part')) found = 'in front of';
        else if (clue.includes('at the left side of') || clue.includes('at the side of')) {
          return {
            matched: true,
            ok: ans === 'beside' || ans === 'next to',
            reason: `Position clue side-word mismatch: "${ans}"`,
          };
        }
      }
      return { matched: true, ok: found !== undefined && ans === found, reason: `Position clue mismatch: "${ans}"` };
    }
    m = /^Shape puzzle:\s*(.+?)\s*Which flat shape (?:is built|do you build)\?$/i.exec(prompt);
    if (m) {
      const desc = m[1].toLowerCase();
      let exp = '';
      if (desc.includes('all 4 outer sides are equal')) exp = 'Square';
      else if (desc.includes('2 long sides and 2 short sides') || desc.includes('opposite outer sides match')) exp = 'Rectangle';
      else if (desc.includes('6 outer straight sides')) exp = 'Hexagon';
      else if (desc.includes('3-sided shape')) exp = 'Triangle';
      if (exp) {
        return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
      }
    }
    m = /Shape puzzle: You match .+ to build 1 (\w+) \(([^)]+)\)\./i.exec(prompt);
    if (m) {
      const numM = /(\d+)\s+(?:triangles?|squares?|rhombuses?|trapezoids?)\s+together/i.exec(m[2]);
      if (numM) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(numM[1], 10))) };
      }
    }
    m = /How many flat faces does an? 3D (\w+) .* have\?/i.exec(prompt);
    if (m) {
      const rule = K_SOLID_SHAPES_ORACLE[m[1].toLowerCase()];
      if (rule) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(rule.flatFaces)) };
      }
    }
    m = /Which 3D solid shape (.+)\?/i.exec(prompt);
    if (m) {
      const clue = m[1].toLowerCase();
      const exp = clue.includes('6 flat square')
        ? 'Cube'
        : clue.includes('0 flat faces')
          ? 'Sphere'
          : clue.includes('1 flat circle')
            ? 'Cone'
            : 'Cylinder';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    if (/Compare .+ \(\d+ [^)]+\) and .+ \(\d+ [^)]+\)\. Which one (?:is )?/i.test(prompt)) {
      const cm = /Compare\s+(.+?)\s+\((\d+)\s+[^)]+\)\s+and\s+(.+?)\s+\((\d+)\s+[^)]+\)\.\s+Which one (?:is\s+)?(.+)\?/i.exec(
        prompt
      );
      if (cm) {
        const a = Number.parseInt(cm[2], 10);
        const b = Number.parseInt(cm[4], 10);
        const qWord = cm[5].toLowerCase();
        const wantMin = qWord.includes('short') || qWord.includes('light') || qWord.includes('less');
        const exp = wantMin ? (a <= b ? cm[1] : cm[3]) : a >= b ? cm[1] : cm[3];
        return { matched: true, ok: ans === exp.trim(), reason: `Expected ${exp}, got "${ans}"` };
      }
    }
  }

  // K Unit 5 & 6 & 7: Shake-and-spill, Teen numbers, Cube bar, Compare on 0-10 line
  {
    let m = /Complete\s+(\d+)\s*=\s*(\d+)\s*\+\s*(?:\?|___)/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /(?:Finish the number bond|Find the missing part):\s*(\d+)\s*=\s*(\d+)\s*\+\s*(?:___|\?)/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Break\s+\d+\s+into\s+(?:10\s+and\s+some\s+more(?:\s+ones)?):\s*(\d+)\s*=\s*10\s*\+\s*(?:\?|___)/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - 10)) };
    }
    m = /What teen number is 10 \+ (\d+)\?/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(10 + Number.parseInt(m[1], 10))) };
    }
    m = /Write the teen number for 1 ten and (\d+) ones?\./i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(10 + Number.parseInt(m[1], 10))) };
    }
    m = /Compare (\d+) and (\d+) on the 0–10 line.*Which number is greater\?/i.exec(prompt);
    if (m) {
      const val = Math.max(Number.parseInt(m[1], 10), Number.parseInt(m[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Compare the numbers (\d+) and (\d+)\.\s*Write >,\s*<,\s*or =/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const sym = a > b ? '>' : a < b ? '<' : '=';
      return { matched: true, ok: ans === sym, reason: `Expected ${sym}, got "${ans}"` };
    }
    m = /You place (\d+) red cubes? and (\d+) blue cubes? end-to-end\./i.exec(prompt);
    if (m) {
      const total = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(total)) };
    }
  }

  // G1 Unit 1 & G2 Unit 1: 1:1 Data Charts & Surveys
  {
    let m = /1:1 (?:picture|bar) (?:chart|graph) — .+ \(([^)]+)\)\.\s*(.+)$/i.exec(prompt);
    if (m) {
      const cats = m[1].split(',').map((s) => {
        const pm = /^(.+?):\s*(\d+)$/.exec(s.trim())!;
        return { label: pm[1].trim(), count: Number.parseInt(pm[2], 10) };
      });
      const q = m[2];
      if (/altogether|in all|total|\btogether\b/i.test(q)) {
        const mentioned = cats.filter((c) => q.includes(c.label));
        const sum = (mentioned.length >= 2 ? mentioned : cats).reduce((s, c) => s + c.count, 0);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
      }
      const matched = cats.filter((c) => q.includes(c.label));
      if (matched.length === 2) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(Math.abs(matched[0].count - matched[1].count))) };
      }
    }
    m = /Survey(?:\s*\([^)]+\))?:\s*(.+?)\.\s*(.+)$/i.exec(prompt);
    if (m) {
      const pairList = m[1].split(/,\s*|\s+and\s+/i);
      const cats: Array<{ label: string; count: number }> = [];
      for (const part of pairList) {
        const pm = /^(.+?)\s+(?:has\s+)?(\d+)$/i.exec(part.trim());
        if (pm) cats.push({ label: pm[1].trim(), count: Number.parseInt(pm[2], 10) });
      }
      if (cats.length >= 2) {
        const q = m[2];
        const mentioned = cats.filter((c) => q.includes(c.label));
        if (/altogether|in all|total|\btogether\b/i.test(q)) {
          const sum = (mentioned.length >= 2 ? mentioned : cats).reduce((s, c) => s + c.count, 0);
          return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
        }
        if (mentioned.length === 2) {
          return {
            matched: true,
            ...verifyCompoundNumberAnswer(ans, ratFromInt(Math.abs(mentioned[0].count - mentioned[1].count))),
          };
        }
        if (mentioned.length === 1 && cats.length === 2) {
          return {
            matched: true,
            ...verifyCompoundNumberAnswer(ans, ratFromInt(Math.abs(cats[0].count - cats[1].count))),
          };
        }
      }
    }
  }

  // G1 Unit 2: Stories, True/False equations, Missing Balance
  {
    let m = /Is this equation True or False\?\s*(.+)$/i.exec(prompt);
    if (m) {
      const [lhs, rhs] = m[1].split('=').map((s) => evaluateArithmeticExpr(s.trim()));
      const exp = lhs && rhs && ratEq(lhs, rhs) ? 'True' : 'False';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /balance both sides(?:\s+of\s+the\s+equal\s+sign)?:\s*(.+)$/i.exec(prompt);
    if (m) {
      const [lhsStr, rhsStr] = m[1].split('=').map((s) => s.trim());
      const lhsVal = evaluateArithmeticExpr(lhsStr);
      const rhsNumM = /(\d+)/.exec(rhsStr);
      if (lhsVal && rhsNumM) {
        const exp = ratSub(lhsVal, ratFromInt(Number.parseInt(rhsNumM[1], 10)));
        return { matched: true, ...verifyCompoundNumberAnswer(ans, exp) };
      }
    }
    m = /puts (\d+) .+ and (\d+) .+ in a basket\. How many .+ are in all\?/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10))),
      };
    }
    m = /(\d+) \w+ are on a table\. \w+ puts (\d+) \w+ in a bag\. How many .+ are left/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
  }

  // G1 Unit 4 & G2 Unit 5: Place value, 120-chart, Skip-count, Open number line
  {
    let m = /2-digit number is made of (\d+) tens?(?:(?:\s+and\s+|,\s*)(\d+)\s+ones?)?\?/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) * 10 + Number.parseInt(m[2] ?? '0', 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Count the (\d+) tens? and (\d+) ones?\.\s*Write the 2-digit number/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) * 10 + Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /How many (tens|ones) are in (\d+)\?/i.exec(prompt);
    if (m) {
      const n = Number.parseInt(m[2], 10);
      const val = m[1].toLowerCase() === 'tens' ? Math.floor(n / 10) : n % 10;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /On the 120-chart, start at (\d+) and move ([+\-]\d+)/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Start at (\d+) and jump ([+\-−]\d+) on the number line/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2].replace('−', '-'), 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /(?:3-digit number made of|base-ten blocks \(|3-digit number from|number matches|base-ten chart \()\s*(\d+) hundreds?, (\d+) tens?, (?:and )?(\d+) ones?/i.exec(
      prompt
    );
    if (m) {
      const val =
        Number.parseInt(m[1], 10) * 100 + Number.parseInt(m[2], 10) * 10 + Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Skip-count by (\d+)s \((forward|backward)\):\s*([\d,\s]+),\s*___/i.exec(prompt);
    if (m) {
      const step = Number.parseInt(m[1], 10) * (m[2].toLowerCase() === 'forward' ? 1 : -1);
      const nums = m[3].split(',').map((s) => Number.parseInt(s.trim(), 10));
      const val = nums[nums.length - 1] + step;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /(?:Start|Begin) at (\d+)[.,]?\s*(?:and\s+)?(?:skip-count|Jump|Count) (forward|backward) by (\d+)s (?:for )?\(?(\d+) hops\)?/i.exec(
      prompt
    );
    if (m) {
      const dir = m[2].toLowerCase() === 'forward' ? 1 : -1;
      const val = Number.parseInt(m[1], 10) + dir * Number.parseInt(m[3], 10) * Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Count (forward|backward) by (\d+)s from (\d+) \((\d+) hops\)/i.exec(prompt);
    if (m) {
      const dir = m[1].toLowerCase() === 'forward' ? 1 : -1;
      const val = Number.parseInt(m[3], 10) + dir * Number.parseInt(m[2], 10) * Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Follow (\d+) hops (forward|backward) by (\d+)s starting at (\d+)/i.exec(prompt);
    if (m) {
      const dir = m[2].toLowerCase() === 'forward' ? 1 : -1;
      const val = Number.parseInt(m[4], 10) + dir * Number.parseInt(m[3], 10) * Number.parseInt(m[1], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
  }

  // G1 Unit 5: 10 more / 10 less
  {
    const m = /What number is 10 (more|less) than (\d+)\?/i.exec(prompt);
    if (m) {
      const base = Number.parseInt(m[2], 10);
      const val = m[1].toLowerCase() === 'more' ? base + 10 : base - 10;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
  }

  // G1 Unit 6: Order three objects / Measure with unit cubes
  {
    let m = /Order these three objects from (shortest to longest|longest to shortest):\s*(.+)\.$/i.exec(prompt);
    if (m) {
      const dir = m[1].toLowerCase();
      const items = Array.from(m[2].matchAll(/([A-Za-z]+)\s*\((\d+)\s+(?:unit\s+)?cubes?\)/g)).map((im) => ({
        label: im[1],
        len: Number.parseInt(im[2], 10),
      }));
      items.sort((a, b) => (dir === 'shortest to longest' ? a.len - b.len : b.len - a.len));
      const exp = items.map((i) => i.label).join(', ');
      return { matched: true, ok: ans === exp, reason: `Expected "${exp}", got "${ans}"` };
    }
    m = /You lay (\d+) (?:unit\s+)?cubes? and then (\d+) (?:unit\s+)?cubes? more/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10))),
      };
    }
    m = /\bis (\d+) (?:unit\s+)?cubes? long\.\s*(?:A|An) \w+ is (\d+) (?:unit\s+)?cubes? longer/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10))),
      };
    }
  }

  // G1 Unit 7 & G2 Unit 6: Clock, Shares, 2D/3D Shapes, Coins
  {
    if (/cut into (\d+) equal (?:shares|fourths|halves|quarters)/i.test(prompt)) {
      const mCut = /cut into (\d+) equal (?:shares|fourths|halves|quarters)(?:\s*\([^)]+\))?\.\s*(?:If\s+)?(\d+)\s+(?:half|halves|fourth|fourths|quarter|quarters)\s+(?:is|are|has|have)\b/i.exec(
        prompt
      );
      if (mCut) {
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(
            ans,
            ratFromInt(Number.parseInt(mCut[1], 10) - Number.parseInt(mCut[2], 10))
          ),
        };
      }
    }
    let m = /short hour hand (?:pointing at|halfway between|just past) (\d+)(?: and \d+)? and its long minute hand pointing (?:straight up |straight down )?at (\d+)\./i.exec(
      prompt
    );
    if (m) {
      const h = Number.parseInt(m[1], 10);
      const hand = Number.parseInt(m[2], 10);
      const mins = hand === 12 ? 0 : hand * 5;
      const exp = `${h}:${String(mins).padStart(2, '0')}`;
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /partitioned into (\d+) equal shares\. What are these equal shares called\?/i.exec(prompt);
    if (m) {
      const parts = Number.parseInt(m[1], 10);
      const exp = parts === 2 ? 'Halves' : parts === 3 ? 'Thirds' : 'Fourths';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Which shape is a closed flat figure with (.+)\?/i.exec(prompt);
    if (m) {
      const desc = m[1].toLowerCase();
      let exp = '';
      if (desc.includes('0 straight sides')) exp = 'Circle';
      else if (desc.includes('1 straight side')) exp = 'Half-Circle';
      else if (desc.includes('2 straight sides')) exp = 'Quarter-Circle';
      else if (desc.includes('3 straight sides')) exp = 'Triangle';
      else if (desc.includes('5 straight sides')) exp = 'Pentagon';
      else if (desc.includes('6 straight sides')) exp = 'Hexagon';
      else if (desc.includes('curved')) exp = 'Circle';
      else if (desc.includes('4 equal straight sides') || desc.includes('4 equal sides')) exp = 'Square';
      else if (desc.includes('1 pair of parallel')) exp = 'Trapezoid';
      else if (desc.includes('4 right angles')) exp = 'Rectangle';
      else if (desc.includes('4 straight sides')) exp = 'Quadrilateral';
      if (exp) return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Which shape can you compose by joining (\d+) equal ([\w\s-]+?)s edge-to-edge\?/i.exec(prompt);
    if (m) {
      const count = Number.parseInt(m[1], 10);
      const piece = m[2].trim().toLowerCase();
      let exp = '';
      if (piece === 'quarter circle' && count === 4) exp = 'Circle';
      else if (piece === 'half circle' && count === 2) exp = 'Circle';
      else if (piece === 'square' && count === 2) exp = 'Rectangle';
      else if (piece === 'triangle' && count === 3) exp = 'Trapezoid';
      else if (piece === 'right triangle' && count === 2) exp = 'Rectangle';
      if (exp) return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Which shape is a solid 3D figure with (.+)\?/i.exec(prompt);
    if (m) {
      const d = m[1].toLowerCase();
      const exp =
        d.includes('6 flat square') || d.includes('6 equal square')
          ? 'Cube'
        : d.includes('6 flat rectangular')
          ? 'Rectangular Prism'
          : d.includes('2 flat circular')
            ? 'Cylinder'
            : d.includes('1 flat circular')
              ? 'Cone'
              : 'Sphere';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /(?:Count the coins(?:\s+in\s+Tray\s+\d+)?|Find the value of Tray \d+|Add up Tray \d+|Sort and count Tray \d+)(?::\s*|\s*\()([^.)]+)\)?/i.exec(
      prompt
    );
    if (m && /(?:quarter|dime|nickel|penn)/i.test(m[1])) {
      let cents = 0;
      for (const part of m[1].split(',')) {
        const cm = /(\d+)\s+(quarters?|dimes?|nickels?|penn(?:y|ies))/i.exec(part.trim());
        if (cm) {
          const n = Number.parseInt(cm[1], 10);
          const word = cm[2].toLowerCase();
          if (word.startsWith('quarter')) cents += n * 25;
          else if (word.startsWith('dime')) cents += n * 10;
          else if (word.startsWith('nickel')) cents += n * 5;
          else cents += n;
        }
      }
      const parsed = parseMathAnswer(ans);
      if (parsed.kind === 'money') {
        return {
          matched: true,
          ok: parsed.cents === BigInt(cents),
          reason: `Expected ${cents}¢, got "${ans}"`,
        };
      }
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(cents)) };
    }
  }

  // G2 Unit 2, 3, 4, 7
  {
    let m = /(\w+) has (\d+) \w+ and gets (\d+) more\./i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[2], 10) + Number.parseInt(m[3], 10))),
      };
    }
    m = /(?:(?:A|One|This) bin holds|library shelf has) (\d+) \w+\.\s*(?:\w+ takes out|(\d+) are checked out)/i.exec(prompt);
    if (m) {
      const sub = m[2] ? Number.parseInt(m[2], 10) : Number.parseInt(/takes out (\d+)/i.exec(prompt)![1], 10);
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - sub)),
      };
    }
    m = /starts at (\d+) (?:in|cm) and ends at (\d+) (?:in|cm)/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[2], 10) - Number.parseInt(m[1], 10))),
      };
    }
    m = /is (\d+) (?:inches|inch|in|cm) long and (?:a|an) .+ is (\d+) (?:inches|inch|in|cm) longer\./i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10))),
      };
    }
    m = /is (\d+) (?:inches|inch|in|cm) long and an? \w+ is (\d+) (?:inches|inch|in|cm) long\. How many \w+ longer/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /Line plot lengths of \w+ \((?:in|cm)\):\s*([\d,\s]+)\.\s*(.+)$/i.exec(prompt);
    if (m) {
      const vals = m[1].split(',').map((s) => Number.parseInt(s.trim(), 10));
      const exp = /in all/i.test(m[2]) ? vals.length : Math.max(...vals) - Math.min(...vals);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
    }
    m = /Start at (\d+) on the open number line and jump ([+\-−]\d+)/i.exec(prompt);
    if (m) {
      const start = Number.parseInt(m[1], 10);
      const delta = Number.parseInt(m[2].replace('−', '-'), 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(start + delta)) };
    }
    m = /you start at (\d+) and land on (\d+)\. How many spaces/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[2], 10) - Number.parseInt(m[1], 10))),
      };
    }
    m = /(?:Pair|Count the) (\d+) counters by 2s .* Is \d+ Even or Odd\?/i.exec(prompt);
    if (!m) {
      m = /Count the (\d+) counters in pairs .* Is \d+ Even or Odd\?/i.exec(prompt);
    }
    if (m) {
      const exp = Number.parseInt(m[1], 10) % 2 === 0 ? 'Even' : 'Odd';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /rectangular array has (\d+) rows with (\d+) tiles/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
  }

  // G3 Unit 1..7
  {
    let m = /array (?:has|of) (\d+) rows (?:with|and) (\d+) (?:tiles|columns|per row)/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
    m = /Count the tiles in (\d+) rows with (\d+) per row/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
    m = /(?:Find the total number of .+ in|Count|How many .+ are in) (\d+) equal \w+ (?:of|with) (\d+)/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
    m = /rectangle has (\d+) rows of (\d+) unit squares/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
    m = /Split the \d+ × \d+ rectangle into (\d+) × \((\d+) \+ (\d+)\)/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) * (Number.parseInt(m[2], 10) + Number.parseInt(m[3], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /L-shaped figure \(outer (\d+) × (\d+), corner cut (\d+) × (\d+)\)/i.exec(prompt);
    if (m) {
      const val =
        Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10) -
        Number.parseInt(m[3], 10) * Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    if (
      /How many .+ in all\?$/i.test(prompt) &&
      !/graph|hold|basket|beaker|scale|clock|ruler|frame|sides?|corners?/i.test(prompt)
    ) {
      const nums = prompt.match(/\b\d+(?:,\d{3})*\b/g)?.map((t) => numFromCommaToken(t)) ?? [];
      if (nums.length === 2) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(nums[0] * nums[1])) };
      }
    }
    m = /Picture graph — .+ \(Each symbol = (\d+) \w+\. ([^)]+)\)\.\s*(.+)$/i.exec(prompt);
    if (m) {
      const scale = Number.parseInt(m[1], 10);
      const cats = m[2].split(',').map((s) => {
        const cm = /^(.+?):\s*(\d+)\s+symbols?$/i.exec(s.trim())!;
        return { label: cm[1].trim(), val: Number.parseInt(cm[2], 10) * scale };
      });
      const q = m[3];
      if (/in all|altogether|total/i.test(q)) {
        const mentioned = cats.filter((c) => q.includes(c.label));
        const sum = (mentioned.length >= 2 ? mentioned : cats).reduce((s, c) => s + c.val, 0);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
      }
      const matched = cats.filter((c) => q.includes(c.label));
      if (matched.length === 2) {
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, ratFromInt(Math.abs(matched[0].val - matched[1].val))),
        };
      }
      if (matched.length === 1) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(matched[0].val)) };
      }
    }
    m = /rectangle is tiled with (\d+) rows and (\d+) columns/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
    m = /distributive property .* \((\d+) × (\d+)\) \+ \((\d+) × (\d+)\)/i.exec(prompt);
    if (m) {
      const val =
        Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10) +
        Number.parseInt(m[3], 10) * Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /L-shaped patio starts as an? (\d+) × (\d+) rectangle with an? (\d+) × (\d+) corner cut out/i.exec(prompt);
    if (m) {
      const val =
        Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10) -
        Number.parseInt(m[3], 10) * Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    if (/shared equally|equally into|each \w+ holds|per \w+|boxes are needed|bags are needed|packs are needed|tables are needed|rows are needed|are packed with \d+ in each/i.test(prompt) && !/sandwiches/i.test(prompt) && !/\b\d+\s*(?:mL|L|kg|g)\b/.test(prompt)) {
      const nums = prompt.match(/\b\d+\b/g)?.map(Number) ?? [];
      if (nums.length === 2 && nums[1] > 0 && nums[0] % nums[1] === 0) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(nums[0] / nums[1])) };
      }
    }
    m = /(?:make|hop|take) (\d+) jumps? of 1\/(\d+)\b/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratNormalize(BigInt(m[1]), BigInt(m[2]))),
      };
    }
    m = /Start at (\d{1,2}:\d{2}) and add (\d+) minutes/i.exec(prompt);
    if (m) {
      const exp = format12HrClock(parse12HrClock(m[1])! + Number.parseInt(m[2], 10));
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /(?:From (\d{1,2}:\d{2}) to (\d{1,2}:\d{2}), how many minutes passed|starts at (\d{1,2}:\d{2}) and ends at (\d{1,2}:\d{2})\.\s*How many minutes)/i.exec(
      prompt
    );
    if (m) {
      const t1 = parse12HrClock(m[1] ?? m[3]);
      const t2 = parse12HrClock(m[2] ?? m[4]);
      if (t1 !== null && t2 !== null) {
        const diff = ((t2 - t1) + 720) % 720 || 720;
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(diff)) };
      }
    }
    m = /Find the missing product at the top of the triangle \((\d+) and (\d+)\)/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const prod = a * b;
      const [leadStr, eqsStr] = ans.split(';').map((s) => s.trim());
      const leadRes = verifyCompoundNumberAnswer(leadStr, ratFromInt(prod));
      const eqCheck = verifyStepsSummaryEquations(eqsStr ?? '');
      const ok = leadRes.ok && eqCheck.ok && eqCheck.checkedCount >= (a === b ? 2 : 4);
      return { matched: true, ok, reason: `Fact triangle ${a},${b}: "${ans}"` };
    }
    m = /Find the missing factor in the triangle \((\d+) at the top, (\d+) on the left\)/i.exec(prompt);
    if (m) {
      const prod = Number.parseInt(m[1], 10);
      const a = Number.parseInt(m[2], 10);
      if (a > 0 && prod % a === 0) {
        const b = prod / a;
        const [leadStr, eqsStr] = ans.split(';').map((s) => s.trim());
        const leadRes = verifyCompoundNumberAnswer(leadStr, ratFromInt(b));
        const eqCheck = verifyStepsSummaryEquations(eqsStr ?? '');
        const ok = leadRes.ok && eqCheck.ok && eqCheck.checkedCount >= (a === b ? 2 : 4);
        return { matched: true, ok, reason: `Fact triangle ${prod}/${a}: "${ans}"` };
      }
    }
    m = /Solve using multiplication and division:\s*(\d+)\s*÷\s*(\d+)\s*=\s*\?/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      if (b > 0 && a % b === 0) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(a / b)) };
      }
    }
    m = /line plot of "[^"]+" \([^)]+\) has measurements:\s*([\d/\s,]+)\.\s*(.+)$/i.exec(prompt);
    if (m) {
      const vals = m[1].split(',').map((s) => ratFromMixedOrFrac(s.trim())!);
      const q = m[2];
      if (/difference between the longest and shortest/i.test(q)) {
        let minV = vals[0];
        let maxV = vals[0];
        for (const v of vals) {
          if (ratCmp(v, minV) < 0) minV = v;
          if (ratCmp(v, maxV) > 0) maxV = v;
        }
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratSub(maxV, minV)) };
      }
      const exactM = /measure exactly ([\d\s/]+?) (?:inch|inches)\?/i.exec(q);
      if (exactM) {
        const target = ratFromMixedOrFrac(exactM[1].trim())!;
        const cnt = vals.filter((v) => ratEq(v, target)).length;
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(cnt)) };
      }
    }
    m = /mass of (\d+) g and .* mass of (\d+) g\.\s*(?:How many more grams|How much heavier|What is the difference)/i.exec(
      prompt
    );
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /has (?:(\d+) (?:mL|g) of .+ and (?:you pour in|a \w+ has a mass of)|a mass of (\d+) g and .* mass of) (\d+) (?:mL|g)/i.exec(prompt);
    if (m && !/how many more|how much heavier|difference/i.test(prompt)) {
      const v1 = Number.parseInt(m[1] ?? m[2], 10);
      const v2 = Number.parseInt(m[3], 10);
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(v1 + v2)),
      };
    }
    m = /starts with (\d+) mL .* pour out (\d+) mL/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /(\d+) (?:water jugs|backpacks) each (?:hold|have a mass of) (\d+) (?:L|kg)/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10))),
      };
    }
    m = /(\d+) (?:L|kg) of .+ is (?:poured|divided) equally into (\d+) (?:pitchers|bags)/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) / Number.parseInt(m[2], 10))),
      };
    }
    m = /rectangle is (\d+) cm long and (\d+) cm wide\. What is its perimeter/i.exec(prompt);
    if (m) {
      const p = 2 * (Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(p)) };
    }
    m = /triangle has a perimeter of (\d+) cm and two sides measuring (\d+) cm and (\d+) cm/i.exec(prompt);
    if (m) {
      const s3 =
        Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10) - Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(s3)) };
    }
    m = /Find the total perimeter of this .+ with sides ([\d,\s]+)\./i.exec(prompt);
    if (m) {
      const sides = m[1].split(',').map((s) => Number.parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n));
      if (sides.length >= 3) {
        const sum = sides.reduce((a, b) => a + b, 0);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
      }
    }
    m = /Rect A \((\d+) × (\d+)\) and Rect B \((\d+) × (\d+)\) have the SAME (perimeter|area)/i.exec(prompt);
    if (m) {
      const rA = Number.parseInt(m[1], 10);
      const cA = Number.parseInt(m[2], 10);
      const rB = Number.parseInt(m[3], 10);
      const cB = Number.parseInt(m[4], 10);
      const askArea = m[5].toLowerCase() === 'perimeter';
      const valA = askArea ? rA * cA : 2 * (rA + cA);
      const valB = askArea ? rB * cB : 2 * (rB + cB);
      const pairM = /Rect A:\s*(\d+)\s*(?:sq units|units),\s*Rect B:\s*(\d+)\s*(?:sq units|units)/i.exec(ans);
      const ok =
        pairM !== null &&
        Number.parseInt(pairM[1], 10) === valA &&
        Number.parseInt(pairM[2], 10) === valB;
      return { matched: true, ok, reason: `Expected Rect A: ${valA}, Rect B: ${valB}, got "${ans}"` };
    }
    m = /(?:Look at this|Classify this) (Square|Rectangle|Rhombus|Parallelogram|Trapezoid)\b/i.exec(prompt);
    if (m && /category names/i.test(prompt)) {
      const expectedList = G3_QUAD_HIERARCHY_ORACLE[m[1].toLowerCase()];
      if (expectedList) {
        const actualList = ans.split(',').map((s) => s.trim()).filter(Boolean);
        const ok =
          expectedList.length === actualList.length &&
          expectedList.every((e) => actualList.includes(e));
        return { matched: true, ok, reason: `Expected [${expectedList.join(', ')}], got "${ans}"` };
      }
    }
    if (/Which quadrilateral /i.test(prompt)) {
      const exp = /4 equal sides AND 4 right angles/i.test(prompt)
        ? 'Square'
        : /ONLY 1 pair of parallel sides/i.test(prompt)
          ? 'Trapezoid'
          : /4 right angles/i.test(prompt)
            ? 'Rectangle'
            : 'Rhombus';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Rectangle A is (\d+) × (\d+) and Rectangle B is (\d+) × (\d+).*GREATER perimeter\?/i.exec(prompt);
    if (m) {
      const pA = 2 * (Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10));
      const pB = 2 * (Number.parseInt(m[3], 10) + Number.parseInt(m[4], 10));
      const exp = pA > pB ? 'Rectangle A' : pB > pA ? 'Rectangle B' : 'Equal';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
  }

  // G4 Unit 1..7
  {
    let m = /How many different factor pairs .* area of (\d+)\?/i.exec(prompt);
    if (m) {
      const cnt = getFactorPairsOracle(Number.parseInt(m[1], 10)).length;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(cnt)) };
    }
    m = /List all factor pairs and all factors of (\d+)\./i.exec(prompt);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      const expFactors = getFactorsOracle(n);
      const expPairs = getFactorPairsOracle(n).length;
      const ansM = /^Factors:\s*([\d,\s]+)\s*\((\d+)\s+pairs?\)$/i.exec(ans);
      const gotFactors = ansM ? ansM[1].split(',').map((s) => Number.parseInt(s.trim(), 10)) : [];
      const gotPairs = ansM ? Number.parseInt(ansM[2], 10) : -1;
      const ok =
        gotPairs === expPairs &&
        gotFactors.length === expFactors.length &&
        gotFactors.every((v, idx) => v === expFactors[idx]);
      return { matched: true, ok, reason: `Expected Factors ${expFactors.join(', ')} (${expPairs} pairs), got "${ans}"` };
    }
    m = /(?:Is the number|Is) (\d+) prime or composite\?/i.exec(prompt);
    if (m) {
      const exp = isPrimeOracle(Number.parseInt(m[1], 10)) ? 'Prime' : 'Composite';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /first 6 multiples of (\d+)\./i.exec(prompt);
    if (m) {
      const base = Number.parseInt(m[1], 10);
      const exp = [1, 2, 3, 4, 5, 6].map((k) => base * k);
      const got = ans.split(',').map((s) => Number.parseInt(s.trim(), 10));
      const ok = got.length === 6 && got.every((v, idx) => v === exp[idx]);
      return { matched: true, ok, reason: `Expected ${exp.join(', ')}, got "${ans}"` };
    }
    m = /first 3 common multiples and the LCM of (\d+) and (\d+)\./i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const expLcm = lcmOracle(a, b);
      const ansM = /^LCM\s*=\s*(\d+)\s*\(\s*Common:\s*([\d,\s]+)\)$/i.exec(ans);
      const gotLcm = ansM ? Number.parseInt(ansM[1], 10) : -1;
      const gotCommon = ansM ? ansM[2].split(',').map((s) => Number.parseInt(s.trim(), 10)) : [];
      const ok =
        gotLcm === expLcm &&
        gotCommon.length === 3 &&
        gotCommon.every((v, idx) => v === expLcm * (idx + 1));
      return { matched: true, ok, reason: `Expected LCM=${expLcm} (${expLcm},${expLcm * 2},${expLcm * 3}), got "${ans}"` };
    }
    m = /smallest common multiple \(LCM\) of (\d+) and (\d+)\?/i.exec(prompt);
    if (m) {
      const exp = lcmOracle(Number.parseInt(m[1], 10), Number.parseInt(m[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
    }
    m = /(\d+\/\d+)\s*=\s*\?\/(\d+)/.exec(prompt);
    if (m) {
      const base = ratFromMixedOrFrac(m[1]);
      const targetDen = BigInt(m[2]);
      if (base && targetDen > 0n) {
        const scaled = ratMul(base, { num: targetDen, den: 1n });
        if (/\//.test(ans) || /missing\s+numerator\s*=/i.test(ans)) {
          if (scaled.den !== 1n) {
            return { matched: true, ok: false, reason: `Non-integer missing numerator for ${m[1]} = ?/${m[2]}` };
          }
          return {
            matched: true,
            ...verifyCompoundNumberAnswer(ans, base, { expectedMissingNumerator: scaled.num }),
          };
        }
        return { matched: true, ...verifyCompoundNumberAnswer(ans, scaled) };
      }
    }
    m = /Shade (\d+\/\d+\s*\+\s*\d+\/\d+) on the 10×10 grid/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    m = /What is 10 times as much as ([\d,]+)\?/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(numFromCommaToken(m[1]) * 10)) };
    }
    if (/how many times as (?:many|long)/i.test(prompt)) {
      const nums = prompt.match(/\b\d+\b/g)?.map(Number) ?? [];
      if (nums.length === 2 && nums[0] > 0 && nums[1] >= nums[0] && nums[1] % nums[0] === 0) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(nums[1] / nums[0])) };
      }
    }
    m = /(\d+)[^.?]*,\s*which is\s+(\d+)\s+times as (?:many|long)/i.exec(prompt);
    if (m) {
      const total = Number.parseInt(m[1], 10);
      const times = Number.parseInt(m[2], 10);
      if (times > 0 && total % times === 0) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(total / times)) };
      }
    }
    m = /(\d+)[^.?]*\.\s+[^.?]*?\b(\d+)\s+times as (?:many|long)/i.exec(prompt);
    if (m) {
      const base = Number.parseInt(m[1], 10);
      const times = Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(base * times)) };
    }
    m = /(?:Convert|Complete the conversion table and find:|Use the conversion table to convert:)\s*(\d+)\s+([a-zA-Z]+)(?:\s+(\d+)\s+([a-zA-Z]+))?\s+(?:to|=)\s*(?:____\s+)?([a-zA-Z]+)(?:\s*\(([a-zA-Z]+)\))?/i.exec(
      prompt
    );
    if (m) {
      const major = Number.parseInt(m[1], 10);
      const fromU = m[2].toLowerCase();
      const minor = m[3] ? Number.parseInt(m[3], 10) : 0;
      const toU = (m[6] ?? m[5]).toLowerCase();
      const factor = UNIT_CONVERSION_FACTORS_ORACLE[`${fromU}->${toU}`];
      if (factor !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(major * factor + minor)) };
      }
    }
    {
      const decM = /Convert\s+([\d.,]+)\s+([a-zA-Z]+)\s+to\s+([a-zA-Z]+)(?:\s*\(([a-zA-Z]+)\))?/i.exec(prompt);
      if (decM) {
        const amt = ratFromDecimalStr(decM[1]);
        const fU = decM[2].toLowerCase();
        const tU = (decM[4] ?? decM[3]).toLowerCase();
        const fwd = UNIT_CONVERSION_FACTORS_ORACLE[`${fU}->${tU}`];
        const rev = UNIT_CONVERSION_FACTORS_ORACLE[`${tU}->${fU}`];
        if (amt && fwd !== undefined) {
          return { matched: true, ...verifyCompoundNumberAnswer(ans, ratMul(amt, ratFromInt(fwd))) };
        }
        if (amt && rev !== undefined) {
          return { matched: true, ...verifyCompoundNumberAnswer(ans, ratDiv(amt, ratFromInt(rev))) };
        }
      }
    }
    m = /(?:An|One|This) angle measures (\d+)°\. Classify it\./i.exec(prompt);
    if (m) {
      const exp = classifyAngleOracle(Number.parseInt(m[1], 10));
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /turns through (\d+\/\d+) of a full circle \(360°\)/i.exec(prompt);
    if (m) {
      const frac = ratFromMixedOrFrac(m[1])!;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratMul(frac, ratFromInt(360))) };
    }
    m = /form a 90° right angle\. One angle measures (\d+)°\./i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(90 - Number.parseInt(m[1], 10))) };
    }
    m = /form a 180° straight line\. One angle measures (\d+)°\./i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(180 - Number.parseInt(m[1], 10))) };
    }
    m = /combine to (\d+)°\. One angle measures (\d+)°\./i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /Two adjacent angles make (\d+)° total\. If one part is (\d+)°/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /Two non-overlapping angles measure (\d+)° and (\d+)°/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10))),
      };
    }
    m = /How many lines of symmetry does (?:an?|this) (.+?) have\?/i.exec(prompt);
    if (m) {
      const exp = G4_SYMMETRY_ORACLE[m[1].trim().toLowerCase()];
      if (exp !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
      }
    }
  }

  // G5 Unit 1..7
  {
    let m = /(\d+) units long, (\d+) units wide, and (\d+) units tall/i.exec(prompt);
    if (m) {
      const vol =
        Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10) * Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(vol)) };
    }
    m = /(?:base area and (?:total )?volume (?:of the|for a)|unit cubes fill a|Determine the base area and volume of the)\s+(\d+)\s*×\s*(\d+)\s*×\s*(\d+)\s*(?:(?:rectangular )?prism|box)/i.exec(
      prompt
    );
    if (m) {
      const l = Number.parseInt(m[1], 10);
      const w = Number.parseInt(m[2], 10);
      const h = Number.parseInt(m[3], 10);
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(l * w * h), {
          expectedBaseArea: ratFromInt(l * w),
        }),
      };
    }
    m = /composite figure \(A:\s*(\d+)×(\d+)×(\d+)\s*\|\s*B:\s*(\d+)×(\d+)×(\d+)\)/i.exec(prompt);
    if (m) {
      const volA = Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10) * Number.parseInt(m[3], 10);
      const volB = Number.parseInt(m[4], 10) * Number.parseInt(m[5], 10) * Number.parseInt(m[6], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(volA + volB)) };
    }
    m = /(?:(\d+) sandwiches are shared equally among (\d+) friends|Share (\d+) sandwiches equally among (\d+) people:\s*\d+\s*÷\s*\d+\s*=\s*___)/i.exec(
      prompt
    );
    if (m) {
      const a = BigInt(m[1] ?? m[3]);
      const b = BigInt(m[2] ?? m[4]);
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratNormalize(a, b)),
      };
    }
    m = /Shade \d+ copies of \d+\/\d+ to find (\d+\s*×\s*\d+\/\d+)\s*=\s*(?:___|\?)/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    m = /Use the fraction bar model to find (\d+\s*÷\s*\d+\/\d+|\d+\/\d+\s*÷\s*\d+)\s*=\s*(?:___|\?)/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    m = /Without calculating,\s*([\d.]+)\s*×\s*(\d+\/\d+)\s*is\s*______/i.exec(prompt);
    if (m) {
      const f = ratFromMixedOrFrac(m[2])!;
      const c = ratCmp(f, { num: 1n, den: 1n });
      const exp = c < 0 ? 'Less than' : c > 0 ? 'Greater than' : 'Equal to';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /Plot and label point [A-Z]\((\d+),\s*(\d+)\)/i.exec(prompt);
    if (m) {
      const parsed = parseMathAnswer(ans);
      const ok =
        parsed.kind === 'pair' &&
        ratEq(parsed.x, ratFromInt(Number.parseInt(m[1], 10))) &&
        ratEq(parsed.y, ratFromInt(Number.parseInt(m[2], 10)));
      return { matched: true, ok, reason: `Expected (${m[1]}, ${m[2]}), got "${ans}"` };
    }
    m = /(?:(?:A|One|This)\s+|Three corners of a\s+)(Square|Rectangle|Parallelogram|Trapezoid|Right Triangle)(?:\s+on\s+a\s+coordinate\s+grid)?\s+(?:has corners|are plotted:?)\s*(?:\(?([A-Z]\(\d+,\s*\d+\)(?:,\s*[A-Z]\(\d+,\s*\d+\))*)\)?)(?:\s*are plotted)?\.\s*(?:What is the missing corner|Find (?:the )?missing (?:vertex|corner))\s*([A-Z])?/i.exec(
      prompt
    );
    if (m) {
      const shapeKind = m[1].trim().toLowerCase();
      const pts = Array.from(m[2].matchAll(/([A-Z])\(\s*(\d+)\s*,\s*(\d+)\s*\)/g)).map((pm) => ({
        label: pm[1],
        x: Number.parseInt(pm[2], 10),
        y: Number.parseInt(pm[3], 10),
      }));
      if (pts.length === 3) {
        const byLabel = new Map(pts.map((p) => [p.label, p]));
        let mx: number | undefined;
        let my: number | undefined;
        if (shapeKind === 'square' || shapeKind === 'rectangle') {
          mx = pts[0].x ^ pts[1].x ^ pts[2].x;
          my = pts[0].y ^ pts[1].y ^ pts[2].y;
        } else if (shapeKind === 'parallelogram') {
          const miss = (m[3] ?? '').toUpperCase();
          if (miss === 'D' && byLabel.has('A') && byLabel.has('B') && byLabel.has('C')) {
            mx = byLabel.get('A')!.x + byLabel.get('C')!.x - byLabel.get('B')!.x;
            my = byLabel.get('A')!.y + byLabel.get('C')!.y - byLabel.get('B')!.y;
          } else if (miss === 'C' && byLabel.has('A') && byLabel.has('B') && byLabel.has('D')) {
            mx = byLabel.get('B')!.x + byLabel.get('D')!.x - byLabel.get('A')!.x;
            my = byLabel.get('B')!.y + byLabel.get('D')!.y - byLabel.get('A')!.y;
          } else if (miss === 'B' && byLabel.has('A') && byLabel.has('C') && byLabel.has('D')) {
            mx = byLabel.get('A')!.x + byLabel.get('C')!.x - byLabel.get('D')!.x;
            my = byLabel.get('A')!.y + byLabel.get('C')!.y - byLabel.get('D')!.y;
          } else if (miss === 'A' && byLabel.has('B') && byLabel.has('C') && byLabel.has('D')) {
            mx = byLabel.get('B')!.x + byLabel.get('D')!.x - byLabel.get('C')!.x;
            my = byLabel.get('B')!.y + byLabel.get('D')!.y - byLabel.get('C')!.y;
          } else {
            mx = pts[0].x + pts[2].x - pts[1].x;
            my = pts[0].y + pts[2].y - pts[1].y;
          }
        } else if (shapeKind === 'trapezoid' && pts[0].y === pts[1].y) {
          mx = pts[0].x + pts[1].x - pts[2].x;
          my = pts[2].y;
        }
        if (mx !== undefined && my !== undefined) {
          const parsed = parseMathAnswer(ans);
          const ok =
            parsed.kind === 'pair' &&
            ratEq(parsed.x, ratFromInt(mx)) &&
            ratEq(parsed.y, ratFromInt(my));
          return { matched: true, ok, reason: `Expected (${mx}, ${my}), got "${ans}"` };
        }
      }
    }
    m = /next ordered pair in the pattern .*:\s*((?:\(\d+,\s*\d+\)(?:,\s*)?)+),\s*___/i.exec(prompt);
    if (m) {
      const pts = Array.from(m[1].matchAll(/\((\d+),\s*(\d+)\)/g)).map((pm) => ({
        x: Number.parseInt(pm[1], 10),
        y: Number.parseInt(pm[2], 10),
      }));
      if (pts.length >= 2) {
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        const nx = last.x + (last.x - prev.x);
        const ny = last.y + (last.y - prev.y);
        const parsed = parseMathAnswer(ans);
        const ok =
          parsed.kind === 'pair' &&
          ratEq(parsed.x, ratFromInt(nx)) &&
          ratEq(parsed.y, ratFromInt(ny));
        return { matched: true, ok, reason: `Expected (${nx}, ${ny}), got "${ans}"` };
      }
    }
    m = /Start at \((\d+),\s*(\d+)\) on a coordinate grid\. Move (\d+) units? right .* and (\d+) units? up/i.exec(prompt);
    if (m) {
      const nx = Number.parseInt(m[1], 10) + Number.parseInt(m[3], 10);
      const ny = Number.parseInt(m[2], 10) + Number.parseInt(m[4], 10);
      const parsed = parseMathAnswer(ans);
      const ok =
        parsed.kind === 'pair' && ratEq(parsed.x, ratFromInt(nx)) && ratEq(parsed.y, ratFromInt(ny));
      return { matched: true, ok, reason: `Expected (${nx}, ${ny}), got "${ans}"` };
    }
    m = /point is (\d+) units? right .* and (\d+) units? up/i.exec(prompt);
    if (m) {
      const nx = Number.parseInt(m[1], 10);
      const ny = Number.parseInt(m[2], 10);
      const parsed = parseMathAnswer(ans);
      const ok =
        parsed.kind === 'pair' && ratEq(parsed.x, ratFromInt(nx)) && ratEq(parsed.y, ratFromInt(ny));
      return { matched: true, ok, reason: `Expected (${nx}, ${ny}), got "${ans}"` };
    }
  }

  // Missing-addend / Unknown factor / Equivalence / Rounding / Compare / Box Division / Arithmetic
  {
    let m = /Round ([\d,]+(?:\.\d+)?) to the nearest (10|100|1,000|10,000|100,000|Ones|Tenths|Hundredths|tenth|hundredth)\./i.exec(
      prompt
    );
    if (m) {
      const val = ratFromDecimalStr(m[1])!;
      const t = m[2].toLowerCase();
      const place =
        t === 'ones'
          ? 1
          : t === 'tenth' || t === 'tenths'
            ? 0.1
            : t === 'hundredth' || t === 'hundredths'
              ? 0.01
              : numFromCommaToken(m[2]);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratRoundAtPlace(val, place)) };
    }
    m = /Compare(?:\s+without\s+multiplying)?:\s*(.+?)\s*(?:○|___)\s*(.+)$/i.exec(prompt);
    if (m && !/\b(?:line|fraction strips)\b/i.test(prompt)) {
      const left = evaluateArithmeticExpr(m[1]);
      const right = evaluateArithmeticExpr(m[2]);
      if (left && right) {
        const cmp = ratCmp(left, right);
        const sym: '<' | '=' | '>' = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, left, {
            expectedCmpSymbol: sym,
            expectedCmpWords: ['Less than', 'Equal to', 'Greater than'],
          }),
        };
      }
    }
    m = /Compare(?:\s+the\s+[\w-]+(?:\s+[\w-]+)*)?\s+([\d.,/]+)\s+and\s+([\d.,/]+)\s+\(<,\s*=,\s*or\s*>\)\.?$/i.exec(prompt);
    if (m) {
      const a = ratFromMixedOrFrac(m[1]);
      const b = ratFromMixedOrFrac(m[2]);
      if (a && b) {
        const c = ratCmp(a, b);
        const sym: '<' | '=' | '>' = c < 0 ? '<' : c > 0 ? '>' : '=';
        return { matched: true, ...verifyCompoundNumberAnswer(ans, a, { expectedCmpSymbol: sym }) };
      }
    }
    m = /(?:Compare(?:\s+the\s+[\w-]+(?:\s+[\w-]+)*)?|compare(?:\s+with\s+<,\s*=,\s*or\s*>|\s*\(<,\s*=,\s*>\))?):?\s*([\d.,/]+)\s+___\s+([\d.,/]+)$/i.exec(
      prompt
    );
    if (m) {
      const a = ratFromMixedOrFrac(m[1]);
      const b = ratFromMixedOrFrac(m[2]);
      if (a && b) {
        const c = ratCmp(a, b);
        const sym: '<' | '=' | '>' = c < 0 ? '<' : c > 0 ? '>' : '=';
        return { matched: true, ...verifyCompoundNumberAnswer(ans, a, { expectedCmpSymbol: sym }) };
      }
    }
    m = /(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)\s*\+\s*(?:___|\?)/.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10) - Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /(\d+)\s*\+\s*(?:\?|___)\s*=\s*(\d+)/.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[2], 10) - Number.parseInt(m[1], 10))),
      };
    }
    m = /Find the missing number:\s*(?:\?\s*×\s*(\d+)|(\d+)\s*×\s*\?)\s*=\s*(\d+)/i.exec(prompt);
    if (m) {
      const known = Number.parseInt(m[1] ?? m[2], 10);
      const prod = Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(prod / known)) };
    }
    m = /(?:Divide using Box Division|Find the quotient with (?:a )?Box Division(?: grid)?|Use a place-value box grid to divide|Solve with partial-quotient boxes|Split into place-value boxes and divide|Complete the Box Division steps for|Divide using place-value boxes):?\s*([\d,]+)\s*÷\s*(\d+)/i.exec(
      prompt
    );
    if (m) {
      const dividend = BigInt(m[1].replace(/,/g, ''));
      const divisor = BigInt(m[2]);
      if (divisor > 0n) {
        const q = dividend / divisor;
        const r = dividend % divisor;
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, ratNormalize(dividend, divisor), {
            expectedQuotient: q,
            expectedRemainder: r,
            expectedDivisor: divisor,
          }),
        };
      }
    }
    m = /Evaluate\s+([\d.,]+\s*[×÷]\s*10[⁰¹²³⁴⁵])(?:\s*\([^)]+\))?\.?$/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    m = /(?:Break apart(?:\s+[\d,.]+\s+to\s+find)?|Find the 4 partial products for|Use a 2×2 area model to solve|Use partial products to solve|Compute|Solve|Work out|Multiply|Shade the 10×10 grid to find|Model|Find the partial products for|Find the overlap product for)\s+((?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)\s*×\s*(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+))(?:\s+(?:with|using|by|in|on)\b[^.]*)?\.?$/i.exec(
      prompt
    );
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    m = /(?:Find|Add|Combine|Divide)\s+((?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)\s*[+\-−×÷]\s*(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+))(?:\s+(?:using\s+the\s+place-value\s+chart))?\.?/i.exec(
      prompt
    );
    if (m && !/=\s*\?/.test(prompt)) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    const exprPrompt = prompt
      .replace(/\s*\(write as [^)]+\)\s*$/i, '')
      .replace(/\.\s*Enter\s+[^.]+\.?\s*$/i, '');
    const opMatch =
      /(?:add|subtract|multiply|divide|solve|find the product|find the sum|find the total on the frames|find the missing part to solve|add three numbers|subtract tens|add within 100|subtract within 20|subtract within 1,000|add within 1,000|fast fact within 5|take away within 5|make a 10 to solve|make a 10 first on the frames|get back to 10 with the number bond to subtract|complete the number bond to subtract|count on with the (?:double )?10-frame|use the (?:double )?10-frame to (?:add|find the sum)|fill the (?:top |double )?10-frame to (?:find|add)|put\b[^:]*\btogether on the frame|use a [\w\s-]+ to (?:add|subtract)[^:]*|add multiples of 10 on the number line|subtract multiples of 10 on the number line):\s*([^=?_]+?)(?:\s*=\s*(?:\?|_+))?\.?\s*$/i.exec(
        exprPrompt
      ) ??
      /(?:fill the 10-frame to find|fill the top 10-frame to find|fill the double 10-frame to add|make a 10 first on the frames:?)\s*([\d,./\s]+\s*[+\-−×÷]\s*[\d,./\s]+?)\s*=\s*(?:\?|_+)\.?$/i.exec(
        exprPrompt
      ) ??
      /:\s*([\d,./\s⁰¹²³⁴⁵]+(?:\s+[+\-−×÷]\s+[\d,./\s⁰¹²³⁴⁵]+)+)\s*(?:=\s*(?:\?|_+)|\.)?$/i.exec(
        exprPrompt
      ) ??
      /^\s*([\d,./\s]+\s+[+\-−×÷]\s+[\d,./\s]+?)\s*(?:=\s*(?:_+|\?))?\.?\s*$/.exec(exprPrompt);
    if (opMatch) {
      const expr = opMatch[1].replace(/=\s*(?:\?|_+)[\s.]*$/, '').trim();
      const val = evaluateArithmeticExpr(expr);
      if (val) {
        const divWholeM = /^([\d,]+)\s*÷\s*([\d,]+)$/.exec(expr);
        if (divWholeM && (/\bR\b/i.test(ans) || /\//.test(ans))) {
          const dividend = BigInt(divWholeM[1].replace(/,/g, ''));
          const divisor = BigInt(divWholeM[2].replace(/,/g, ''));
          if (divisor > 0n) {
            return {
              matched: true,
              ...verifyCompoundNumberAnswer(ans, val, {
                expectedQuotient: dividend / divisor,
                expectedRemainder: dividend % divisor,
                expectedDivisor: divisor,
              }),
            };
          }
        }
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    const parenEqM = /\(([\d,./\s]+\s*[+\-−×÷]\s*[\d,./\s]+)\s*=\s*(?:\?|_+)\)/.exec(prompt);
    if (parenEqM) {
      const val = evaluateArithmeticExpr(parenEqM[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    const missingPartSubM = /Find the missing part to solve\s+([\d,]+)\s*[−-]\s*([\d,]+)\s*=\s*(?:_+|\?)/i.exec(
      prompt
    );
    if (missingPartSubM) {
      const a = BigInt(missingPartSubM[1].replace(/,/g, ''));
      const b = BigInt(missingPartSubM[2].replace(/,/g, ''));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(a - b)) };
    }
    const elapsedStartLastsM = /starts at\s+(\d{1,2}):(\d{2})\s+and lasts\s+(\d+)\s+minutes?\.\s*What time does it end\?/i.exec(
      prompt
    );
    if (elapsedStartLastsM) {
      const h = Number.parseInt(elapsedStartLastsM[1], 10);
      const min = Number.parseInt(elapsedStartLastsM[2], 10);
      const dur = Number.parseInt(elapsedStartLastsM[3], 10);
      if (h >= 1 && h <= 12 && min >= 0 && min < 60 && dur >= 0) {
        const expTime = formatClock12(h * 60 + min + dur);
        return { matched: true, ok: ans === expTime, reason: `Expected ${expTime}, got "${ans}"` };
      }
    }
    const angleSplitM = /A\s+(90|180)°\s+(?:right|straight)\s+angle is split into\s+(\d+)°\s+and an unknown part\.\s*Find the missing angle\./i.exec(
      prompt
    );
    if (angleSplitM) {
      const total = Number.parseInt(angleSplitM[1], 10);
      const part = Number.parseInt(angleSplitM[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(total - part)) };
    }
    const inlineTwoCatM = /:\s*([A-Za-z][A-Za-z\s'-]*?)\s+has\s+(\d+)\s+and\s+([A-Za-z][A-Za-z\s'-]*?)\s+has\s+(\d+)\.\s*How many\s+(?:days in all|[\w\s]+in all|more\s+does\s+.+?\s+have)\?/i.exec(
      prompt
    );
    if (inlineTwoCatM) {
      const vA = Number.parseInt(inlineTwoCatM[2], 10);
      const vB = Number.parseInt(inlineTwoCatM[4], 10);
      const exp = /how many more/i.test(prompt) ? Math.abs(vA - vB) : vA + vB;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
    }
    const voteListM = /:\s*([^.]+?)\.\s*How many more\s+([A-Za-z][A-Za-z\s'-]*?)\s+than\s+([A-Za-z][A-Za-z\s'-]*?)\?/i.exec(
      prompt
    );
    if (voteListM) {
      const entries = new Map<string, number>();
      for (const pair of voteListM[1].split(',')) {
        const pm = /^\s*([A-Za-z][A-Za-z\s'-]*?)\s+(\d+)\s*$/.exec(pair);
        if (pm) entries.set(pm[1].trim().toLowerCase(), Number.parseInt(pm[2], 10));
      }
      const keyA = voteListM[2].trim().toLowerCase();
      const keyB = voteListM[3].trim().toLowerCase();
      if (entries.has(keyA) && entries.has(keyB)) {
        const diff = entries.get(keyA)! - entries.get(keyB)!;
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(diff)) };
      }
    }
  }

  return { matched: false, ok: false, reason: `Unrecognized text prompt: "${prompt}"` };
}

function formatClock12(totalMinutes: number): string {
  const mod = ((Math.round(totalMinutes) % 720) + 720) % 720;
  const hour24 = Math.floor(mod / 60);
  const hour = hour24 === 0 ? 12 : hour24;
  const minute = mod % 60;
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

function parseLeadingRationalToken(ans: string): BigRational | null {
  const trimmed = ans.trim();
  const mixedM = /^(-?\d+\s+\d+\s*\/\s*\d+)/.exec(trimmed);
  if (mixedM) return ratFromMixedOrFrac(mixedM[1]);
  const fracM = /^(-?\d+\s*\/\s*\d+)/.exec(trimmed);
  if (fracM) return ratFromMixedOrFrac(fracM[1]);
  const numM = /^(-?[\d,]+(?:\.\d+)?)/.exec(trimmed);
  if (numM) return ratFromDecimalStr(numM[1]);
  return null;
}

const QUAD_HIERARCHY_ORACLE: Record<string, readonly string[]> = {
  square: ['parallelogram', 'quadrilateral', 'rectangle', 'rhombus', 'square'],
  rectangle: ['parallelogram', 'quadrilateral', 'rectangle'],
  rhombus: ['parallelogram', 'quadrilateral', 'rhombus'],
  parallelogram: ['parallelogram', 'quadrilateral'],
  trapezoid: ['quadrilateral', 'trapezoid'],
  'general-quad': ['quadrilateral'],
};

function escapeRegExpOracle(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function verifyWorksheetVisualWithOracle(
  promptRaw: string,
  expectedDisplay: string,
  visual: WorksheetVisual | undefined
): { matched: boolean; ok: boolean; reason?: string } {
  const textRes = verifyTextPromptWithOracle(promptRaw, expectedDisplay);
  if (textRes.matched) return textRes;

  const prompt = promptRaw.trim();
  const ans = expectedDisplay.trim();
  if (!visual) {
    return textRes;
  }

  switch (visual.kind) {
    case 'ten-frame': {
      const total = visual.filledA + (visual.filledB ?? 0);
      const cmpM = /MORE,\s*FEWER,\s*or\s*the\s*SAME\s*as\s*(\d+)/i.exec(prompt);
      if (cmpM) {
        const target = Number.parseInt(cmpM[1], 10);
        const expectedWord = total > target ? 'more' : total < target ? 'fewer' : 'same';
        const actualWord = ans.toLowerCase();
        return {
          matched: true,
          ok: actualWord === expectedWord,
          reason: `ten-frame(${total} vs ${target}): expected "${expectedWord}", got "${ans}"`,
        };
      }
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(total)) };
    }
    case 'ruler-measure': {
      if (typeof visual.objectUnits !== 'number') return textRes;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.objectUnits)) };
    }
    case 'clock-face': {
      const expTime = formatClock12(visual.hour * 60 + visual.minute);
      return {
        matched: true,
        ok: ans === expTime,
        reason: `clock-face: expected "${expTime}", got "${ans}"`,
      };
    }
    case 'coordinate-plane': {
      if (visual.variant !== 'read' || visual.points.length === 0) return textRes;
      const ptLabelM = /point\s+([A-Z])\b/i.exec(prompt);
      const targetPt = ptLabelM
        ? visual.points.find((pt) => (pt.label ?? '').toUpperCase() === ptLabelM[1].toUpperCase()) ??
          visual.points[0]
        : visual.points[0];
      const parsed = parseMathAnswer(ans);
      const ok =
        parsed.kind === 'pair' &&
        ratEq(parsed.x, ratFromInt(targetPt.x)) &&
        ratEq(parsed.y, ratFromInt(targetPt.y));
      return {
        matched: true,
        ok,
        reason: `coordinate-plane: expected (${targetPt.x}, ${targetPt.y}), got "${ans}"`,
      };
    }
    case 'g3-fractions-number-line': {
      if (visual.variant !== 'number-line') return textRes;
      const expectedRat = ratNormalize(BigInt(visual.numA), BigInt(visual.denA));
      const parsed = parseLeadingRationalToken(ans);
      const ok = parsed !== null && ratEq(parsed, expectedRat);
      return {
        matched: true,
        ok,
        reason: `g3-fractions-number-line: expected ${visual.numA}/${visual.denA}, got "${ans}"`,
      };
    }
    case 'g3-measurement-time': {
      if (
        visual.variant === 'clock' &&
        typeof visual.hour === 'number' &&
        typeof visual.minute === 'number'
      ) {
        const expTime = formatClock12(visual.hour * 60 + visual.minute);
        return {
          matched: true,
          ok: ans === expTime,
          reason: `g3-measurement-time(clock): expected "${expTime}", got "${ans}"`,
        };
      }
      if (
        visual.variant === 'elapsed-line' &&
        typeof visual.hour === 'number' &&
        typeof visual.minute === 'number' &&
        typeof visual.elapsedMinutes === 'number'
      ) {
        const expTime = formatClock12(visual.hour * 60 + visual.minute + visual.elapsedMinutes);
        return {
          matched: true,
          ok: ans === expTime,
          reason: `g3-measurement-time(elapsed-line): expected "${expTime}", got "${ans}"`,
        };
      }
      if (visual.variant === 'ruler' && typeof visual.quarterInches === 'number') {
        const expectedRat = ratNormalize(BigInt(visual.quarterInches), 4n);
        const parsed = parseLeadingRationalToken(ans);
        const ok = parsed !== null && ratEq(parsed, expectedRat);
        return {
          matched: true,
          ok,
          reason: `g3-measurement-time(ruler): expected ${visual.quarterInches}/4 in, got "${ans}"`,
        };
      }
      if (
        visual.variant === 'line-plot' &&
        Array.isArray(visual.linePlotQuarters) &&
        visual.linePlotQuarters.length > 0
      ) {
        const parsed = parseLeadingRationalToken(ans);
        if (/difference between the longest and shortest/i.test(prompt)) {
          const minQ = Math.min(...visual.linePlotQuarters);
          const maxQ = Math.max(...visual.linePlotQuarters);
          const expectedRat = ratNormalize(BigInt(maxQ - minQ), 4n);
          const ok = parsed !== null && ratEq(parsed, expectedRat);
          return {
            matched: true,
            ok,
            reason: `g3-measurement-time(line-plot range): expected ${maxQ - minQ}/4, got "${ans}"`,
          };
        }
        if (/appears most often/i.test(prompt)) {
          const counts = new Map<number, number>();
          for (const q of visual.linePlotQuarters) {
            counts.set(q, (counts.get(q) ?? 0) + 1);
          }
          const maxCount = Math.max(...counts.values());
          const modes = [...counts.entries()]
            .filter(([, c]) => c === maxCount)
            .map(([q]) => ratNormalize(BigInt(q), 4n));
          const ok = parsed !== null && modes.some((m) => ratEq(parsed, m));
          return {
            matched: true,
            ok,
            reason: `g3-measurement-time(line-plot mode): answer "${ans}" did not match mode(s)`,
          };
        }
      }
      if (
        (visual.variant === 'beaker' || visual.variant === 'scale') &&
        typeof visual.measureValue === 'number'
      ) {
        if (typeof visual.secondValue === 'number') {
          if (/more|heavier|difference|than/i.test(prompt)) {
            return {
              matched: true,
              ...verifyCompoundNumberAnswer(
                ans,
                ratFromInt(Math.abs(visual.measureValue - visual.secondValue))
              ),
            };
          }
          if (/combined|together|in all|altogether|total/i.test(prompt)) {
            return {
              matched: true,
              ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.measureValue + visual.secondValue)),
            };
          }
          return textRes;
        }
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.measureValue)) };
      }
      return textRes;
    }
    case 'g3-scaled-graphs': {
      const catTotals = visual.categories.map((c) => ({
        label: c.label,
        value: c.iconCount * visual.scale,
      }));
      if (/in all across the graph/i.test(prompt)) {
        const sum = catTotals.reduce((acc, c) => acc + c.value, 0);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
      }
      const matchedCats = catTotals
        .map((c) => {
          const re = new RegExp(`\\b${escapeRegExpOracle(c.label)}\\b`, 'i');
          const m = re.exec(prompt);
          return m ? { ...c, index: m.index } : null;
        })
        .filter((x): x is { label: string; value: number; index: number } => x !== null)
        .sort((a, b) => a.index - b.index);
      if (matchedCats.length === 2) {
        if (/how many more/i.test(prompt)) {
          return {
            matched: true,
            ...verifyCompoundNumberAnswer(
              ans,
              ratFromInt(Math.abs(matchedCats[0].value - matchedCats[1].value))
            ),
          };
        }
        if (/altogether|in all|combined|and/i.test(prompt)) {
          return {
            matched: true,
            ...verifyCompoundNumberAnswer(ans, ratFromInt(matchedCats[0].value + matchedCats[1].value)),
          };
        }
      }
      if (matchedCats.length === 1) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(matchedCats[0].value)) };
      }
      return textRes;
    }
    case 'g3-shapes-perimeter': {
      if (
        visual.variant === 'missing-side' &&
        Array.isArray(visual.sides) &&
        typeof visual.missingIndex === 'number' &&
        typeof visual.knownPerimeter === 'number'
      ) {
        const targetSide = visual.sides[visual.missingIndex];
        const sumAll = visual.sides.reduce((acc, s) => acc + s, 0);
        const knownOthers = sumAll - targetSide;
        const expectedMissing = visual.knownPerimeter - knownOthers;
        const parsed = parseLeadingRationalToken(ans);
        const ok =
          expectedMissing === targetSide &&
          parsed !== null &&
          ratEq(parsed, ratFromInt(expectedMissing));
        return {
          matched: true,
          ok,
          reason: `g3-shapes-perimeter(missing-side): expected ${expectedMissing} (sides[${visual.missingIndex}]=${targetSide}), got "${ans}"`,
        };
      }
      if (visual.variant === 'quad-classify' && visual.shapeId) {
        const expectedTokens = QUAD_HIERARCHY_ORACLE[visual.shapeId];
        if (!expectedTokens) return textRes;
        const actualTokens = ans
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
          .sort();
        const expSorted = [...expectedTokens].sort();
        const ok =
          actualTokens.length === expSorted.length &&
          actualTokens.every((t, i) => t === expSorted[i]);
        return {
          matched: true,
          ok,
          reason: `g3-shapes-perimeter(quad-classify:${visual.shapeId}): expected "${expSorted.join(', ')}", got "${ans}"`,
        };
      }
      return textRes;
    }
    case 'g4-angles-shapes': {
      if (visual.variant === 'protractor') {
        const expectedType = classifyAngleOracle(visual.angleA).toLowerCase();
        const hasDeg = new RegExp(`(?<!\\d)${visual.angleA}°`).test(ans);
        const hasType = ans.toLowerCase().includes(expectedType);
        return {
          matched: true,
          ok: hasDeg && hasType,
          reason: `g4-angles-shapes(protractor): expected "${visual.angleA}° (${expectedType})", got "${ans}"`,
        };
      }
      if (visual.variant === 'angle-sum' && typeof visual.totalAngle === 'number') {
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.totalAngle - visual.angleA)),
        };
      }
      if (visual.variant === 'shape-symmetry' && visual.shapeId) {
        const exp = G4_SYMMETRY_ORACLE[visual.shapeId.toLowerCase()];
        if (exp !== undefined) {
          return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(exp)) };
        }
      }
      return textRes;
    }
    case 'number-bond': {
      if (visual.unknown === 'whole' && visual.partA != null && visual.partB != null) {
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.partA + visual.partB)),
        };
      }
      if (visual.unknown === 'partB' && visual.whole != null && visual.partA != null) {
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.whole - visual.partA)),
        };
      }
      if (visual.unknown === 'partA' && visual.whole != null && visual.partB != null) {
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, ratFromInt(visual.whole - visual.partB)),
        };
      }
      return textRes;
    }
    default:
      return textRes;
  }
}
