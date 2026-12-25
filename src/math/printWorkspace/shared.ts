import type { ExitTicketTopic } from '../exitTicket.ts';

export type SingleTopic = Exclude<ExitTicketTopic, 'mixed' | 'gk-mixed' | 'g1-mixed' | 'g2-mixed' | 'g3-mixed' | 'g4-mixed'>;

export const SUPERSCRIPT_EXPONENTS: Record<string, number> = {
  '⁰': 0,
  '¹': 1,
  '²': 2,
  '³': 3,
  '⁴': 4,
  '⁵': 5,
};

export function parseWhole(raw: string): number {
  return Number.parseInt(raw.replace(/,/g, ''), 10);
}

export function decomposeExpanded(n: number): string[] {
  const s = String(Math.max(0, Math.round(n)));
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]);
    if (d === 0) continue;
    parts.push((d * 10 ** (s.length - 1 - i)).toLocaleString('en-US'));
  }
  return parts.length > 0 ? parts : [String(n)];
}

export function mapDecimalToCols(raw: string, cols: readonly string[]): string[] {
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

export function mapWholeToCols(raw: string, cols: readonly string[]): string[] {
  const digits = raw.replace(/[^0-9]/g, '');
  const out: string[] = cols.map(() => '');
  for (let i = 0; i < digits.length && cols.length - 1 - i >= 0; i++) {
    out[cols.length - 1 - i] = digits[digits.length - 1 - i];
  }
  return out;
}

export function parseDimLabel(dimLabel: string): {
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

export function resolveSingleTopicFromStandard(topic: ExitTicketTopic, standard?: string): SingleTopic | null {
  if (
    topic !== 'mixed' &&
    topic !== 'gk-mixed' &&
    topic !== 'g1-mixed' &&
    topic !== 'g2-mixed' &&
    topic !== 'g3-mixed' &&
    topic !== 'g4-mixed'
  ) {
    return topic;
  }
  const std = (standard ?? '').trim().toUpperCase();
  if (!std) return null;

  if (std.startsWith('K.CC.A') || std.startsWith('K.CC.B')) return 'gk-unit-1';
  if (std.startsWith('K.CC.C')) return 'gk-unit-2';
  if (std.startsWith('K.G.A') || std.startsWith('K.G.B')) return 'gk-unit-3';
  if (std.startsWith('K.OA.A.1') || std.startsWith('K.OA.A.2')) return 'gk-unit-4';
  if (std.startsWith('K.OA.A.3') || std.startsWith('K.OA.A.4') || std.startsWith('K.OA.A.5')) return 'gk-unit-5';
  if (std.startsWith('K.NBT.A')) return 'gk-unit-6';
  if (std.startsWith('K.MD.A') || std.startsWith('K.MD.B')) return 'gk-unit-7';

  if (std.startsWith('1.OA.C.5') || std.startsWith('1.MD.C')) return 'g1-unit-1';
  if (std.startsWith('1.OA.A') || std.startsWith('1.OA.B.4') || std.startsWith('1.OA.D')) return 'g1-unit-2';
  if (std.startsWith('1.OA.B.3') || std.startsWith('1.OA.C.6')) return 'g1-unit-3';
  if (std.startsWith('1.NBT.A') || std.startsWith('1.NBT.B')) return 'g1-unit-4';
  if (std.startsWith('1.NBT.C')) return 'g1-unit-5';
  if (std.startsWith('1.MD.A')) return 'g1-unit-6';
  if (std.startsWith('1.G.A') || std.startsWith('1.MD.B')) return 'g1-unit-7';

  if (std.startsWith('2.OA.A') || std.startsWith('2.OA.B') || std.startsWith('2.MD.D.10')) return 'g2-unit-1';
  if (std.startsWith('2.NBT.B.5')) return 'g2-unit-2';
  if (std.startsWith('2.MD.A') || std.startsWith('2.MD.B.5') || std.startsWith('2.MD.D.9')) return 'g2-unit-3';
  if (std.startsWith('2.MD.B.6')) return 'g2-unit-4';
  if (std.startsWith('2.NBT.A')) return 'g2-unit-5';
  if (std.startsWith('2.G.A') || std.startsWith('2.MD.C')) return 'g2-unit-6';
  if (std.startsWith('2.NBT.B') || std.startsWith('2.OA.C')) return 'g2-unit-7';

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

export function getCandidateTopics(topic: ExitTicketTopic, standard?: string): SingleTopic[] {
  const std = (standard ?? '').trim().toUpperCase();
  if (topic === 'gk-mixed') {
    if (std.startsWith('K.CC.A.2')) return ['gk-unit-1', 'gk-unit-6'];
    if (std.startsWith('K.G.A.2') || std.startsWith('K.G.B.4')) return ['gk-unit-3', 'gk-unit-7'];
  }
  if (topic === 'g1-mixed') {
    if (std.startsWith('1.OA.C.6')) return ['g1-unit-1', 'g1-unit-3'];
  }
  if (topic === 'g2-mixed') {
    if (std.startsWith('2.OA.A')) return ['g2-unit-1', 'g2-unit-2'];
    if (std.startsWith('2.NBT.B.5')) return ['g2-unit-2', 'g2-unit-4'];
  }

  const direct = resolveSingleTopicFromStandard(topic, standard);
  if (direct) return [direct];

  if (topic === 'gk-mixed') {
    return ['gk-unit-1', 'gk-unit-2', 'gk-unit-3', 'gk-unit-4', 'gk-unit-5', 'gk-unit-6', 'gk-unit-7'];
  }
  if (topic === 'g1-mixed') {
    return ['g1-unit-1', 'g1-unit-2', 'g1-unit-3', 'g1-unit-4', 'g1-unit-5', 'g1-unit-6', 'g1-unit-7'];
  }
  if (topic === 'g2-mixed') {
    return ['g2-unit-1', 'g2-unit-2', 'g2-unit-3', 'g2-unit-4', 'g2-unit-5', 'g2-unit-6', 'g2-unit-7'];
  }
  if (topic === 'g3-mixed') {
    return ['g3-unit-1', 'g3-unit-2', 'g3-unit-3', 'g3-unit-4', 'g3-unit-5', 'g3-unit-6', 'g3-unit-7'];
  }
  if (topic === 'g4-mixed') {
    return ['g4-unit-1', 'g4-unit-2', 'g4-unit-3', 'g4-unit-4', 'g4-unit-5', 'g4-unit-6', 'g4-unit-7'];
  }
  return ['unit-1', 'unit-2', 'unit-3', 'unit-4', 'unit-5', 'unit-6', 'unit-7'];
}
