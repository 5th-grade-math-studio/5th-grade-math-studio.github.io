export type QrEccLevel = 'L' | 'M';

export interface QrEncodeOptions {
  /** Error correction level. Defaults to 'M' (15% recovery, optimal for smartboards). */
  ecc?: QrEccLevel;
  /** Quiet zone modules per side. Defaults to 4 (ISO minimum). */
  quietZone?: number;
}

export interface QrMatrix {
  version: number;
  size: number;
  ecc: QrEccLevel;
  quietZone: number;
  modules: boolean[][];
  svgViewBoxSize: number;
  pathData: string;
}

interface EccBlockSpec {
  readonly ecCodewordsPerBlock: number;
  readonly group1Blocks: number;
  readonly group1DataCodewords: number;
  readonly group2Blocks: number;
  readonly group2DataCodewords: number;
}

/**
 * ISO/IEC 18004 Table 9 block specs for Versions 1..40 at ECC 'L' and 'M'.
 * Index 0 is unused; indices 1..40 correspond to QR Version 1..40.
 */
const ECC_TABLE: Record<QrEccLevel, readonly (EccBlockSpec | null)[]> = {
  L: [
    null,
    { ecCodewordsPerBlock: 7, group1Blocks: 1, group1DataCodewords: 19, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 10, group1Blocks: 1, group1DataCodewords: 34, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 15, group1Blocks: 1, group1DataCodewords: 55, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 20, group1Blocks: 1, group1DataCodewords: 80, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 26, group1Blocks: 1, group1DataCodewords: 108, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 18, group1Blocks: 2, group1DataCodewords: 68, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 20, group1Blocks: 2, group1DataCodewords: 78, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 24, group1Blocks: 2, group1DataCodewords: 97, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 30, group1Blocks: 2, group1DataCodewords: 116, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 18, group1Blocks: 2, group1DataCodewords: 68, group2Blocks: 2, group2DataCodewords: 69 },
    { ecCodewordsPerBlock: 20, group1Blocks: 4, group1DataCodewords: 81, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 24, group1Blocks: 2, group1DataCodewords: 92, group2Blocks: 2, group2DataCodewords: 93 },
    { ecCodewordsPerBlock: 26, group1Blocks: 4, group1DataCodewords: 107, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 30, group1Blocks: 3, group1DataCodewords: 115, group2Blocks: 1, group2DataCodewords: 116 },
    { ecCodewordsPerBlock: 22, group1Blocks: 5, group1DataCodewords: 87, group2Blocks: 1, group2DataCodewords: 88 },
    { ecCodewordsPerBlock: 24, group1Blocks: 5, group1DataCodewords: 98, group2Blocks: 1, group2DataCodewords: 99 },
    { ecCodewordsPerBlock: 28, group1Blocks: 1, group1DataCodewords: 107, group2Blocks: 5, group2DataCodewords: 108 },
    { ecCodewordsPerBlock: 30, group1Blocks: 5, group1DataCodewords: 120, group2Blocks: 1, group2DataCodewords: 121 },
    { ecCodewordsPerBlock: 28, group1Blocks: 3, group1DataCodewords: 113, group2Blocks: 4, group2DataCodewords: 114 },
    { ecCodewordsPerBlock: 28, group1Blocks: 3, group1DataCodewords: 107, group2Blocks: 5, group2DataCodewords: 108 },
    { ecCodewordsPerBlock: 28, group1Blocks: 4, group1DataCodewords: 116, group2Blocks: 4, group2DataCodewords: 117 },
    { ecCodewordsPerBlock: 28, group1Blocks: 2, group1DataCodewords: 111, group2Blocks: 7, group2DataCodewords: 112 },
    { ecCodewordsPerBlock: 30, group1Blocks: 4, group1DataCodewords: 121, group2Blocks: 5, group2DataCodewords: 122 },
    { ecCodewordsPerBlock: 30, group1Blocks: 6, group1DataCodewords: 117, group2Blocks: 4, group2DataCodewords: 118 },
    { ecCodewordsPerBlock: 26, group1Blocks: 8, group1DataCodewords: 106, group2Blocks: 4, group2DataCodewords: 107 },
    { ecCodewordsPerBlock: 28, group1Blocks: 10, group1DataCodewords: 114, group2Blocks: 2, group2DataCodewords: 115 },
    { ecCodewordsPerBlock: 30, group1Blocks: 8, group1DataCodewords: 122, group2Blocks: 4, group2DataCodewords: 123 },
    { ecCodewordsPerBlock: 30, group1Blocks: 3, group1DataCodewords: 117, group2Blocks: 10, group2DataCodewords: 118 },
    { ecCodewordsPerBlock: 30, group1Blocks: 7, group1DataCodewords: 116, group2Blocks: 7, group2DataCodewords: 117 },
    { ecCodewordsPerBlock: 30, group1Blocks: 5, group1DataCodewords: 115, group2Blocks: 10, group2DataCodewords: 116 },
    { ecCodewordsPerBlock: 30, group1Blocks: 13, group1DataCodewords: 115, group2Blocks: 3, group2DataCodewords: 116 },
    { ecCodewordsPerBlock: 30, group1Blocks: 17, group1DataCodewords: 115, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 30, group1Blocks: 17, group1DataCodewords: 115, group2Blocks: 1, group2DataCodewords: 116 },
    { ecCodewordsPerBlock: 30, group1Blocks: 13, group1DataCodewords: 115, group2Blocks: 6, group2DataCodewords: 116 },
    { ecCodewordsPerBlock: 30, group1Blocks: 12, group1DataCodewords: 121, group2Blocks: 7, group2DataCodewords: 122 },
    { ecCodewordsPerBlock: 30, group1Blocks: 6, group1DataCodewords: 121, group2Blocks: 14, group2DataCodewords: 122 },
    { ecCodewordsPerBlock: 30, group1Blocks: 17, group1DataCodewords: 122, group2Blocks: 4, group2DataCodewords: 123 },
    { ecCodewordsPerBlock: 30, group1Blocks: 4, group1DataCodewords: 122, group2Blocks: 18, group2DataCodewords: 123 },
    { ecCodewordsPerBlock: 30, group1Blocks: 20, group1DataCodewords: 117, group2Blocks: 4, group2DataCodewords: 118 },
    { ecCodewordsPerBlock: 30, group1Blocks: 19, group1DataCodewords: 118, group2Blocks: 6, group2DataCodewords: 119 },
  ],
  M: [
    null,
    { ecCodewordsPerBlock: 10, group1Blocks: 1, group1DataCodewords: 16, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 16, group1Blocks: 1, group1DataCodewords: 28, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 26, group1Blocks: 1, group1DataCodewords: 44, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 18, group1Blocks: 2, group1DataCodewords: 32, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 24, group1Blocks: 2, group1DataCodewords: 43, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 16, group1Blocks: 4, group1DataCodewords: 27, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 18, group1Blocks: 4, group1DataCodewords: 31, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 22, group1Blocks: 2, group1DataCodewords: 38, group2Blocks: 2, group2DataCodewords: 39 },
    { ecCodewordsPerBlock: 22, group1Blocks: 3, group1DataCodewords: 36, group2Blocks: 2, group2DataCodewords: 37 },
    { ecCodewordsPerBlock: 26, group1Blocks: 4, group1DataCodewords: 43, group2Blocks: 1, group2DataCodewords: 44 },
    { ecCodewordsPerBlock: 30, group1Blocks: 1, group1DataCodewords: 50, group2Blocks: 4, group2DataCodewords: 51 },
    { ecCodewordsPerBlock: 22, group1Blocks: 6, group1DataCodewords: 36, group2Blocks: 2, group2DataCodewords: 37 },
    { ecCodewordsPerBlock: 22, group1Blocks: 8, group1DataCodewords: 37, group2Blocks: 1, group2DataCodewords: 38 },
    { ecCodewordsPerBlock: 24, group1Blocks: 4, group1DataCodewords: 40, group2Blocks: 5, group2DataCodewords: 41 },
    { ecCodewordsPerBlock: 24, group1Blocks: 5, group1DataCodewords: 41, group2Blocks: 5, group2DataCodewords: 42 },
    { ecCodewordsPerBlock: 28, group1Blocks: 7, group1DataCodewords: 45, group2Blocks: 3, group2DataCodewords: 46 },
    { ecCodewordsPerBlock: 28, group1Blocks: 10, group1DataCodewords: 46, group2Blocks: 1, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 26, group1Blocks: 9, group1DataCodewords: 43, group2Blocks: 4, group2DataCodewords: 44 },
    { ecCodewordsPerBlock: 26, group1Blocks: 3, group1DataCodewords: 44, group2Blocks: 11, group2DataCodewords: 45 },
    { ecCodewordsPerBlock: 26, group1Blocks: 3, group1DataCodewords: 41, group2Blocks: 13, group2DataCodewords: 42 },
    { ecCodewordsPerBlock: 26, group1Blocks: 17, group1DataCodewords: 42, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 28, group1Blocks: 17, group1DataCodewords: 46, group2Blocks: 0, group2DataCodewords: 0 },
    { ecCodewordsPerBlock: 28, group1Blocks: 4, group1DataCodewords: 47, group2Blocks: 14, group2DataCodewords: 48 },
    { ecCodewordsPerBlock: 28, group1Blocks: 6, group1DataCodewords: 45, group2Blocks: 14, group2DataCodewords: 46 },
    { ecCodewordsPerBlock: 28, group1Blocks: 8, group1DataCodewords: 47, group2Blocks: 13, group2DataCodewords: 48 },
    { ecCodewordsPerBlock: 28, group1Blocks: 19, group1DataCodewords: 46, group2Blocks: 4, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 22, group1DataCodewords: 45, group2Blocks: 3, group2DataCodewords: 46 },
    { ecCodewordsPerBlock: 28, group1Blocks: 3, group1DataCodewords: 45, group2Blocks: 23, group2DataCodewords: 46 },
    { ecCodewordsPerBlock: 28, group1Blocks: 21, group1DataCodewords: 45, group2Blocks: 7, group2DataCodewords: 46 },
    { ecCodewordsPerBlock: 28, group1Blocks: 19, group1DataCodewords: 47, group2Blocks: 10, group2DataCodewords: 48 },
    { ecCodewordsPerBlock: 28, group1Blocks: 2, group1DataCodewords: 46, group2Blocks: 29, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 10, group1DataCodewords: 46, group2Blocks: 23, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 14, group1DataCodewords: 46, group2Blocks: 21, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 14, group1DataCodewords: 46, group2Blocks: 23, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 12, group1DataCodewords: 47, group2Blocks: 26, group2DataCodewords: 48 },
    { ecCodewordsPerBlock: 28, group1Blocks: 6, group1DataCodewords: 47, group2Blocks: 34, group2DataCodewords: 48 },
    { ecCodewordsPerBlock: 28, group1Blocks: 29, group1DataCodewords: 46, group2Blocks: 14, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 13, group1DataCodewords: 46, group2Blocks: 32, group2DataCodewords: 47 },
    { ecCodewordsPerBlock: 28, group1Blocks: 40, group1DataCodewords: 47, group2Blocks: 7, group2DataCodewords: 48 },
    { ecCodewordsPerBlock: 28, group1Blocks: 18, group1DataCodewords: 47, group2Blocks: 31, group2DataCodewords: 48 },
  ],
};

/** ISO/IEC 18004 Annex E alignment pattern center coordinates for Versions 1..40. */
const ALIGNMENT_COORDS: readonly (readonly number[])[] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
  [6, 30, 58, 86, 114],
  [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122],
  [6, 30, 54, 78, 102, 126],
  [6, 26, 52, 78, 104, 130],
  [6, 30, 56, 82, 108, 134],
  [6, 34, 60, 86, 112, 138],
  [6, 30, 58, 86, 114, 142],
  [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150],
  [6, 24, 50, 76, 102, 128, 154],
  [6, 28, 54, 80, 106, 132, 158],
  [6, 32, 58, 84, 110, 136, 162],
  [6, 26, 54, 82, 110, 138, 166],
  [6, 30, 58, 86, 114, 142, 170],
];

const REMAINDER_BITS: readonly number[] = [
  0,
  0, 7, 7, 7, 7, 7, 0, 0, 0, 0,
  0, 0, 0, 3, 3, 3, 3, 3, 3, 3,
  4, 4, 4, 4, 4, 4, 4, 3, 3, 3,
  3, 3, 3, 3, 0, 0, 0, 0, 0, 0,
];

// GF(256) lookup tables modulo 0x11D (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let val = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = val;
    GF_EXP[i + 255] = val;
    GF_LOG[val] = i;
    val <<= 1;
    if ((val & 0x100) !== 0) {
      val ^= 0x11d;
    }
  }
  GF_EXP[510] = GF_EXP[0];
  GF_EXP[511] = GF_EXP[1];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(ecCount: number): Uint8Array {
  let gen = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(gen.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], root);
    }
    gen = next;
  }
  return gen;
}

function computeRsRemainder(data: Uint8Array, ecCount: number, gen: Uint8Array): Uint8Array {
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

function assertValidVersionAndEcc(version: number, ecc: QrEccLevel): EccBlockSpec {
  if (!Number.isInteger(version) || version < 1 || version > 40) {
    throw new RangeError(`QR version must be an integer between 1 and 40 (received ${String(version)})`);
  }
  if (ecc !== 'L' && ecc !== 'M') {
    throw new RangeError(`Unsupported QR ECC level: ${String(ecc)}`);
  }
  const spec = ECC_TABLE[ecc][version];
  if (!spec) {
    throw new Error(`Missing QR block specification for version ${version} (${ecc})`);
  }
  return spec;
}

function getTotalDataCodewords(spec: EccBlockSpec): number {
  return spec.group1Blocks * spec.group1DataCodewords + spec.group2Blocks * spec.group2DataCodewords;
}

function getByteCountIndicatorBits(version: number): number {
  return version <= 9 ? 8 : 16;
}

export function encodeUtf8Bytes(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let codePoint = text.charCodeAt(i);
    if (codePoint >= 0xd800 && codePoint <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        codePoint = 0x10000 + ((codePoint - 0xd800) << 10) + (low - 0xdc00);
        i++;
      }
    } else if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
      codePoint = 0xfffd;
    }

    if (codePoint < 0x80) {
      bytes.push(codePoint);
    } else if (codePoint < 0x800) {
      bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    } else if (codePoint < 0x10000) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f)
      );
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f)
      );
    }
  }
  return Uint8Array.from(bytes);
}

export function getQrCapacityBytes(version: number, ecc: QrEccLevel): number {
  const spec = assertValidVersionAndEcc(version, ecc);
  const totalBits = getTotalDataCodewords(spec) * 8;
  const headerBits = 4 + getByteCountIndicatorBits(version);
  return Math.floor((totalBits - headerBits) / 8);
}

export function selectQrVersion(byteLength: number, ecc: QrEccLevel): number {
  if (!Number.isInteger(byteLength) || byteLength <= 0) {
    throw new RangeError(`QR byte length must be a positive integer (received ${String(byteLength)})`);
  }
  for (let version = 1; version <= 40; version++) {
    if (byteLength <= getQrCapacityBytes(version, ecc)) {
      return version;
    }
  }
  const maxCap = getQrCapacityBytes(40, ecc);
  throw new RangeError(
    `Payload of ${byteLength} UTF-8 bytes exceeds QR Version 40 (${ecc}) capacity of ${maxCap} bytes`
  );
}

function appendBits(target: number[], value: number, bitCount: number): void {
  for (let i = bitCount - 1; i >= 0; i--) {
    target.push((value >>> i) & 1);
  }
}

function buildDataCodewords(bytes: Uint8Array, version: number, spec: EccBlockSpec): Uint8Array {
  const totalDataCodewords = getTotalDataCodewords(spec);
  const totalDataBits = totalDataCodewords * 8;
  const bits: number[] = [];

  // Byte mode indicator: 0100
  appendBits(bits, 0b0100, 4);
  // Character count indicator: 8 bits for v1..9, 16 bits for v10..40
  appendBits(bits, bytes.length, getByteCountIndicatorBits(version));
  for (let i = 0; i < bytes.length; i++) {
    appendBits(bits, bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const terminatorLen = Math.min(4, totalDataBits - bits.length);
  for (let i = 0; i < terminatorLen; i++) {
    bits.push(0);
  }

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords = new Uint8Array(totalDataCodewords);
  const filledBytes = bits.length / 8;
  for (let i = 0; i < filledBytes; i++) {
    let cw = 0;
    for (let b = 0; b < 8; b++) {
      cw = (cw << 1) | bits[i * 8 + b];
    }
    codewords[i] = cw;
  }

  // Alternating pad codewords 0xEC, 0x11
  for (let i = filledBytes; i < totalDataCodewords; i++) {
    codewords[i] = (i - filledBytes) % 2 === 0 ? 0xec : 0x11;
  }

  return codewords;
}

function buildInterleavedBitStream(dataCodewords: Uint8Array, version: number, spec: EccBlockSpec): number[] {
  const totalBlocks = spec.group1Blocks + spec.group2Blocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  const rsGen = buildRsGenerator(spec.ecCodewordsPerBlock);

  let offset = 0;
  for (let b = 0; b < totalBlocks; b++) {
    const blockLen = b < spec.group1Blocks ? spec.group1DataCodewords : spec.group2DataCodewords;
    const block = dataCodewords.slice(offset, offset + blockLen);
    offset += blockLen;
    dataBlocks.push(block);
    ecBlocks.push(computeRsRemainder(block, spec.ecCodewordsPerBlock, rsGen));
  }

  const maxDataLen = Math.max(spec.group1DataCodewords, spec.group2DataCodewords);
  const bits: number[] = [];

  for (let col = 0; col < maxDataLen; col++) {
    for (let b = 0; b < totalBlocks; b++) {
      if (col < dataBlocks[b].length) {
        appendBits(bits, dataBlocks[b][col], 8);
      }
    }
  }

  for (let col = 0; col < spec.ecCodewordsPerBlock; col++) {
    for (let b = 0; b < totalBlocks; b++) {
      appendBits(bits, ecBlocks[b][col], 8);
    }
  }

  const remBits = REMAINDER_BITS[version];
  for (let i = 0; i < remBits; i++) {
    bits.push(0);
  }

  return bits;
}

function createGrid(size: number, initial: boolean): boolean[][] {
  return Array.from({ length: size }, () => Array<boolean>(size).fill(initial));
}

function placeFinderWithSeparator(
  modules: boolean[][],
  isFunction: boolean[][],
  topRow: number,
  leftCol: number
): void {
  const size = modules.length;
  for (let dr = -1; dr <= 7; dr++) {
    const r = topRow + dr;
    if (r < 0 || r >= size) continue;
    for (let dc = -1; dc <= 7; dc++) {
      const c = leftCol + dc;
      if (c < 0 || c >= size) continue;
      const inOuterBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const inInnerSquare = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      const isSeparator = dr === -1 || dr === 7 || dc === -1 || dc === 7;
      modules[r][c] = !isSeparator && (inOuterBorder || inInnerSquare);
      isFunction[r][c] = true;
    }
  }
}

function placeAlignmentPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  centerRow: number,
  centerCol: number
): void {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      modules[centerRow + dr][centerCol + dc] = dist === 0 || dist === 2;
      isFunction[centerRow + dr][centerCol + dc] = true;
    }
  }
}

function computeFormatBits(ecc: QrEccLevel, mask: number): number {
  // Format EC indicator: L = 0b01 (1), M = 0b00 (0)
  const ecBits = ecc === 'L' ? 0b01 : 0b00;
  const data = (ecBits << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if (((rem >>> i) & 1) !== 0) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if (((rem >>> i) & 1) !== 0) {
      rem ^= 0x1f25 << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function drawFormatInfo(
  modules: boolean[][],
  isFunction: boolean[][],
  ecc: QrEccLevel,
  mask: number
): void {
  const size = modules.length;
  const bits = computeFormatBits(ecc, mask);

  for (let i = 0; i < 15; i++) {
    const bitVal = ((bits >>> (14 - i)) & 1) === 1;
    // Copy 1 (top-left)
    if (i < 6) {
      modules[8][i] = bitVal;
      isFunction[8][i] = true;
    } else if (i === 6) {
      modules[8][7] = bitVal;
      isFunction[8][7] = true;
    } else if (i === 7) {
      modules[8][8] = bitVal;
      isFunction[8][8] = true;
    } else if (i === 8) {
      modules[7][8] = bitVal;
      isFunction[7][8] = true;
    } else {
      modules[14 - i][8] = bitVal;
      isFunction[14 - i][8] = true;
    }

    // Copy 2 (bottom-left and top-right)
    if (i < 7) {
      modules[size - 1 - i][8] = bitVal;
      isFunction[size - 1 - i][8] = true;
    } else {
      modules[8][size - 15 + i] = bitVal;
      isFunction[8][size - 15 + i] = true;
    }
  }
}

function drawVersionInfo(
  modules: boolean[][],
  isFunction: boolean[][],
  version: number
): void {
  if (version < 7) return;
  const size = modules.length;
  const bits = computeVersionBits(version);
  for (let i = 0; i < 18; i++) {
    const bitVal = ((bits >>> i) & 1) === 1;
    const a = Math.floor(i / 3);
    const b = size - 11 + (i % 3);
    modules[b][a] = bitVal;
    isFunction[b][a] = true;
    modules[a][b] = bitVal;
    isFunction[a][b] = true;
  }
}

function setupFunctionPatterns(version: number): { modules: boolean[][]; isFunction: boolean[][] } {
  const size = 4 * version + 17;
  const modules = createGrid(size, false);
  const isFunction = createGrid(size, false);

  // Three 7x7 finder patterns + 1-module separators
  placeFinderWithSeparator(modules, isFunction, 0, 0);
  placeFinderWithSeparator(modules, isFunction, 0, size - 7);
  placeFinderWithSeparator(modules, isFunction, size - 7, 0);

  // Timing patterns along row 6 and col 6
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    modules[6][i] = dark;
    isFunction[6][i] = true;
    modules[i][6] = dark;
    isFunction[i][6] = true;
  }

  // Dark module at (4 * version + 9, 8)
  modules[4 * version + 9][8] = true;
  isFunction[4 * version + 9][8] = true;

  // Alignment patterns (skipping centers overlapping finder patterns/separators)
  const coords = ALIGNMENT_COORDS[version];
  for (let i = 0; i < coords.length; i++) {
    for (let j = 0; j < coords.length; j++) {
      const r = coords[i];
      const c = coords[j];
      const overlapsTopLeft = r <= 8 && c <= 8;
      const overlapsTopRight = r <= 8 && c >= size - 9;
      const overlapsBottomLeft = r >= size - 9 && c <= 8;
      if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) {
        continue;
      }
      placeAlignmentPattern(modules, isFunction, r, c);
    }
  }

  // Reserve format info (placeholder mask 0) and version info before placing data bits
  drawFormatInfo(modules, isFunction, 'M', 0);
  drawVersionInfo(modules, isFunction, version);

  return { modules, isFunction };
}

function placeDataBits(modules: boolean[][], isFunction: boolean[][], dataBits: number[]): void {
  const size = modules.length;
  let bitIdx = 0;
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) {
      rightCol = 5;
    }
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const col = rightCol - dc;
        if (!isFunction[row][col]) {
          modules[row][col] = bitIdx < dataBits.length ? dataBits[bitIdx] === 1 : false;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }
}

function shouldFlipMask(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function applyMask(
  baseModules: boolean[][],
  isFunction: boolean[][],
  mask: number
): boolean[][] {
  const size = baseModules.length;
  const masked = createGrid(size, false);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = baseModules[r][c];
      masked[r][c] = !isFunction[r][c] && shouldFlipMask(mask, r, c) ? !val : val;
    }
  }
  return masked;
}

function evaluatePenalty(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;

  // N1: runs of >= 5 same-color modules in rows and columns
  for (let r = 0; r < size; r++) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let c = 0; c < size; c++) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // N2: 2x2 blocks of same-color modules
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const color = modules[r][c];
      if (
        modules[r][c + 1] === color &&
        modules[r + 1][c] === color &&
        modules[r + 1][c + 1] === color
      ) {
        penalty += 3;
      }
    }
  }

  // N3: 1:1:3:1:1 finder-like patterns preceded or followed by 4 light modules
  const isPatternA = (line: boolean[], i: number): boolean =>
    line[i] &&
    !line[i + 1] &&
    line[i + 2] &&
    line[i + 3] &&
    line[i + 4] &&
    !line[i + 5] &&
    line[i + 6] &&
    !line[i + 7] &&
    !line[i + 8] &&
    !line[i + 9] &&
    !line[i + 10];

  const isPatternB = (line: boolean[], i: number): boolean =>
    !line[i] &&
    !line[i + 1] &&
    !line[i + 2] &&
    !line[i + 3] &&
    line[i + 4] &&
    !line[i + 5] &&
    line[i + 6] &&
    line[i + 7] &&
    line[i + 8] &&
    !line[i + 9] &&
    line[i + 10];

  for (let r = 0; r < size; r++) {
    const row = modules[r];
    for (let c = 0; c <= size - 11; c++) {
      if (isPatternA(row, c) || isPatternB(row, c)) {
        penalty += 40;
      }
    }
  }

  const colLine = new Array<boolean>(size);
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size; r++) {
      colLine[r] = modules[r][c];
    }
    for (let r = 0; r <= size - 11; r++) {
      if (isPatternA(colLine, r) || isPatternB(colLine, r)) {
        penalty += 40;
      }
    }
  }

  // N4: dark module proportion deviation from 50%
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) darkCount++;
    }
  }
  const totalModules = size * size;
  const k = Math.floor(Math.abs(darkCount * 20 - totalModules * 10) / totalModules);
  penalty += k * 10;

  return penalty;
}

export function buildQrSvgPathData(modules: boolean[][], quietZone = 4): string {
  if (!Number.isInteger(quietZone) || quietZone < 0) {
    throw new RangeError(`QR quietZone must be a non-negative integer (received ${String(quietZone)})`);
  }
  const size = modules.length;
  const commands: string[] = [];

  for (let r = 0; r < size; r++) {
    const row = modules[r];
    let c = 0;
    while (c < row.length) {
      if (!row[c]) {
        c++;
        continue;
      }
      const start = c;
      while (c < row.length && row[c]) {
        c++;
      }
      const width = c - start;
      commands.push(`M${start + quietZone} ${r + quietZone}h${width}v1h-${width}z`);
    }
  }

  return commands.join('');
}

export function generateQrMatrix(text: string, options: QrEncodeOptions = {}): QrMatrix {
  if (typeof text !== 'string' || text.length === 0) {
    throw new Error('QR input text must be a non-empty string');
  }

  const ecc: QrEccLevel = options.ecc ?? 'M';
  const quietZone = options.quietZone ?? 4;
  if (!Number.isInteger(quietZone) || quietZone < 0) {
    throw new RangeError(`QR quietZone must be a non-negative integer (received ${String(quietZone)})`);
  }

  const utf8Bytes = encodeUtf8Bytes(text);
  const version = selectQrVersion(utf8Bytes.length, ecc);
  const spec = assertValidVersionAndEcc(version, ecc);

  const dataCodewords = buildDataCodewords(utf8Bytes, version, spec);
  const bitStream = buildInterleavedBitStream(dataCodewords, version, spec);

  const { modules: baseModules, isFunction } = setupFunctionPatterns(version);
  placeDataBits(baseModules, isFunction, bitStream);

  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestModules = baseModules;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = applyMask(baseModules, isFunction, mask);
    drawFormatInfo(candidate, isFunction, ecc, mask);
    drawVersionInfo(candidate, isFunction, version);
    const penalty = evaluatePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  // Ensure format/version info on bestModules matches bestMask explicitly
  drawFormatInfo(bestModules, isFunction, ecc, bestMask);
  drawVersionInfo(bestModules, isFunction, version);

  const size = 4 * version + 17;
  const svgViewBoxSize = size + 2 * quietZone;
  const pathData = buildQrSvgPathData(bestModules, quietZone);

  return {
    version,
    size,
    ecc,
    quietZone,
    modules: bestModules,
    svgViewBoxSize,
    pathData,
  };
}
