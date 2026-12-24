import { describe, expect, it } from 'vitest';
import {
  buildQrSvgPathData,
  encodeUtf8Bytes,
  generateQrMatrix,
  getQrCapacityBytes,
  selectQrVersion,
  type QrEccLevel,
  type QrMatrix,
} from './qrCode.ts';

// Independent GF(256) and BCH decoder helpers for strict round-trip verification
const TEST_GF_EXP = new Uint8Array(512);
const TEST_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    TEST_GF_EXP[i] = x;
    TEST_GF_EXP[i + 255] = x;
    TEST_GF_LOG[x] = i;
    x <<= 1;
    if ((x & 0x100) !== 0) x ^= 0x11d;
  }
  TEST_GF_EXP[510] = TEST_GF_EXP[0];
  TEST_GF_EXP[511] = TEST_GF_EXP[1];
})();

function testGfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return TEST_GF_EXP[TEST_GF_LOG[a] + TEST_GF_LOG[b]];
}

function evalPolyAt(coeffs: Uint8Array, x: number): number {
  let y = 0;
  for (let i = 0; i < coeffs.length; i++) {
    y = testGfMul(y, x) ^ coeffs[i];
  }
  return y;
}

const ALIGN_TABLE: readonly (readonly number[])[] = [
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

// Independent ISO/IEC 18004 block specs [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const ISO_BLOCK_SPECS: Record<QrEccLevel, readonly (readonly [number, number, number, number, number] | null)[]> = {
  L: [
    null,
    [7, 1, 19, 0, 0],
    [10, 1, 34, 0, 0],
    [15, 1, 55, 0, 0],
    [20, 1, 80, 0, 0],
    [26, 1, 108, 0, 0],
    [18, 2, 68, 0, 0],
    [20, 2, 78, 0, 0],
    [24, 2, 97, 0, 0],
    [30, 2, 116, 0, 0],
    [18, 2, 68, 2, 69],
    [20, 4, 81, 0, 0],
    [24, 2, 92, 2, 93],
    [26, 4, 107, 0, 0],
    [30, 3, 115, 1, 116],
    [22, 5, 87, 1, 88],
    [24, 5, 98, 1, 99],
    [28, 1, 107, 5, 108],
    [30, 5, 120, 1, 121],
    [28, 3, 113, 4, 114],
    [28, 3, 107, 5, 108],
    [28, 4, 116, 4, 117],
    [28, 2, 111, 7, 112],
    [30, 4, 121, 5, 122],
    [30, 6, 117, 4, 118],
    [26, 8, 106, 4, 107],
    [28, 10, 114, 2, 115],
    [30, 8, 122, 4, 123],
    [30, 3, 117, 10, 118],
    [30, 7, 116, 7, 117],
    [30, 5, 115, 10, 116],
    [30, 13, 115, 3, 116],
    [30, 17, 115, 0, 0],
    [30, 17, 115, 1, 116],
    [30, 13, 115, 6, 116],
    [30, 12, 121, 7, 122],
    [30, 6, 121, 14, 122],
    [30, 17, 122, 4, 123],
    [30, 4, 122, 18, 123],
    [30, 20, 117, 4, 118],
    [30, 19, 118, 6, 119],
  ],
  M: [
    null,
    [10, 1, 16, 0, 0],
    [16, 1, 28, 0, 0],
    [26, 1, 44, 0, 0],
    [18, 2, 32, 0, 0],
    [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0],
    [18, 4, 31, 0, 0],
    [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37],
    [26, 4, 43, 1, 44],
    [30, 1, 50, 4, 51],
    [22, 6, 36, 2, 37],
    [22, 8, 37, 1, 38],
    [24, 4, 40, 5, 41],
    [24, 5, 41, 5, 42],
    [28, 7, 45, 3, 46],
    [28, 10, 46, 1, 47],
    [26, 9, 43, 4, 44],
    [26, 3, 44, 11, 45],
    [26, 3, 41, 13, 42],
    [26, 17, 42, 0, 0],
    [28, 17, 46, 0, 0],
    [28, 4, 47, 14, 48],
    [28, 6, 45, 14, 46],
    [28, 8, 47, 13, 48],
    [28, 19, 46, 4, 47],
    [28, 22, 45, 3, 46],
    [28, 3, 45, 23, 46],
    [28, 21, 45, 7, 46],
    [28, 19, 47, 10, 48],
    [28, 2, 46, 29, 47],
    [28, 10, 46, 23, 47],
    [28, 14, 46, 21, 47],
    [28, 14, 46, 23, 47],
    [28, 12, 47, 26, 48],
    [28, 6, 47, 34, 48],
    [28, 29, 46, 14, 47],
    [28, 13, 46, 32, 47],
    [28, 40, 47, 7, 48],
    [28, 18, 47, 31, 48],
  ],
};

function buildFunctionMask(version: number): boolean[][] {
  const size = 4 * version + 17;
  const fn = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const markFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r >= 0 && r < size && c >= 0 && c < size) {
          fn[r][c] = true;
        }
      }
    }
  };
  markFinder(0, 0);
  markFinder(0, size - 7);
  markFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    fn[6][i] = true;
    fn[i][6] = true;
  }
  fn[4 * version + 9][8] = true;

  const coords = ALIGN_TABLE[version];
  for (const r of coords) {
    for (const c of coords) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          fn[r + dr][c + dc] = true;
        }
      }
    }
  }

  for (let i = 0; i <= 8; i++) {
    fn[8][i] = true;
    fn[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    fn[8][size - 1 - i] = true;
    fn[size - 1 - i][8] = true;
  }

  if (version >= 7) {
    for (let a = 0; a < 6; a++) {
      for (let b = size - 11; b < size - 8; b++) {
        fn[a][b] = true;
        fn[b][a] = true;
      }
    }
  }
  return fn;
}

function bchRemainder(val: number, gen: number, shift: number): number {
  let rem = val << shift;
  const topBit = shift + (gen.toString(2).length - 1);
  for (let i = topBit; i >= shift; i--) {
    if (((rem >>> i) & 1) !== 0) {
      rem ^= gen << (i - shift);
    }
  }
  return rem;
}

function decodeFormatInfo(modules: boolean[][]): { ecc: QrEccLevel; mask: number } {
  const size = modules.length;
  let copy1 = 0;
  const copy1Coords: [number, number][] = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  for (const [r, c] of copy1Coords) {
    copy1 = (copy1 << 1) | (modules[r][c] ? 1 : 0);
  }

  let copy2 = 0;
  const copy2Coords: [number, number][] = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8],
    [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5],
    [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1],
  ];
  for (const [r, c] of copy2Coords) {
    copy2 = (copy2 << 1) | (modules[r][c] ? 1 : 0);
  }

  expect(copy1).toBe(copy2);

  const unmasked = copy1 ^ 0x5412;
  const data = unmasked >>> 10;
  const expected = (data << 10) | bchRemainder(data, 0x537, 10);
  expect(unmasked).toBe(expected);

  const ecIndicator = (data >>> 3) & 0x3;
  const mask = data & 0x7;
  const ecc: QrEccLevel = ecIndicator === 0b01 ? 'L' : 'M';
  expect(ecIndicator === 0b01 || ecIndicator === 0b00).toBe(true);
  return { ecc, mask };
}

function decodeVersionInfo(modules: boolean[][]): number {
  const size = modules.length;
  let blBits = 0;
  let trBits = 0;
  for (let i = 17; i >= 0; i--) {
    const a = Math.floor(i / 3);
    const b = size - 11 + (i % 3);
    blBits = (blBits << 1) | (modules[b][a] ? 1 : 0);
    trBits = (trBits << 1) | (modules[a][b] ? 1 : 0);
  }
  expect(blBits).toBe(trBits);
  const version = blBits >>> 12;
  const expected = (version << 12) | bchRemainder(version, 0x1f25, 12);
  expect(blBits).toBe(expected);
  return version;
}

function maskPredicate(mask: number, r: number, c: number): boolean {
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
      throw new Error(`Invalid mask ${mask}`);
  }
}

function fullRoundTripDecode(qr: QrMatrix): {
  ecc: QrEccLevel;
  mask: number;
  decodedText: string;
} {
  const { ecc, mask } = decodeFormatInfo(qr.modules);
  expect(ecc).toBe(qr.ecc);
  if (qr.version >= 7) {
    expect(decodeVersionInfo(qr.modules)).toBe(qr.version);
  }

  const size = qr.size;
  const isFn = buildFunctionMask(qr.version);
  const rawBits: number[] = [];
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const col = rightCol - dc;
        if (!isFn[row][col]) {
          const mod = qr.modules[row][col];
          const unmasked = maskPredicate(mask, row, col) ? !mod : mod;
          rawBits.push(unmasked ? 1 : 0);
        }
      }
    }
    upward = !upward;
  }

  const spec = ISO_BLOCK_SPECS[ecc][qr.version]!;
  const [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = spec;
  const totalBlocks = g1Blocks + g2Blocks;
  const totalDataCw = g1Blocks * g1Data + g2Blocks * g2Data;
  const totalCw = totalDataCw + totalBlocks * ecPerBlock;
  expect(Math.floor(rawBits.length / 8)).toBe(totalCw);

  const codewords = new Uint8Array(totalCw);
  for (let i = 0; i < totalCw; i++) {
    let cw = 0;
    for (let b = 0; b < 8; b++) {
      cw = (cw << 1) | rawBits[i * 8 + b];
    }
    codewords[i] = cw;
  }

  // De-interleave data blocks and EC blocks
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < totalBlocks; b++) {
    const len = b < g1Blocks ? g1Data : g2Data;
    dataBlocks.push(new Uint8Array(len));
    ecBlocks.push(new Uint8Array(ecPerBlock));
  }

  let cursor = 0;
  const maxDataLen = Math.max(g1Data, g2Data);
  for (let col = 0; col < maxDataLen; col++) {
    for (let b = 0; b < totalBlocks; b++) {
      if (col < dataBlocks[b].length) {
        dataBlocks[b][col] = codewords[cursor++];
      }
    }
  }
  for (let col = 0; col < ecPerBlock; col++) {
    for (let b = 0; b < totalBlocks; b++) {
      ecBlocks[b][col] = codewords[cursor++];
    }
  }
  expect(cursor).toBe(totalCw);

  // Verify zero Reed-Solomon syndrome for every block across all roots alpha^0..alpha^(ecPerBlock-1)
  for (let b = 0; b < totalBlocks; b++) {
    const combined = new Uint8Array(dataBlocks[b].length + ecPerBlock);
    combined.set(dataBlocks[b], 0);
    combined.set(ecBlocks[b], dataBlocks[b].length);
    for (let rootIdx = 0; rootIdx < ecPerBlock; rootIdx++) {
      const syndrome = evalPolyAt(combined, TEST_GF_EXP[rootIdx]);
      expect(syndrome).toBe(0);
    }
  }

  // Reassemble data bitstream
  const dataBits: number[] = [];
  for (const block of dataBlocks) {
    for (let i = 0; i < block.length; i++) {
      for (let bit = 7; bit >= 0; bit--) {
        dataBits.push((block[i] >>> bit) & 1);
      }
    }
  }

  const readBits = (offset: number, count: number): number => {
    let val = 0;
    for (let i = 0; i < count; i++) {
      val = (val << 1) | dataBits[offset + i];
    }
    return val;
  };

  const mode = readBits(0, 4);
  expect(mode).toBe(0b0100);
  const countBits = qr.version <= 9 ? 8 : 16;
  const byteLen = readBits(4, countBits);
  const payload = new Uint8Array(byteLen);
  let bitPos = 4 + countBits;
  for (let i = 0; i < byteLen; i++) {
    payload[i] = readBits(bitPos, 8);
    bitPos += 8;
  }

  const decodedText = new TextDecoder().decode(payload);
  return { ecc, mask, decodedText };
}

describe('qrCode pure ISO/IEC 18004 encoder', () => {
  it('matches exact available module counts across all 40 versions and both ECC levels', () => {
    for (let v = 1; v <= 40; v++) {
      const size = 4 * v + 17;
      const fnMask = buildFunctionMask(v);
      let available = 0;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!fnMask[r][c]) available++;
        }
      }
      for (const ecc of ['L', 'M'] as const) {
        const spec = ISO_BLOCK_SPECS[ecc][v]!;
        const [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = spec;
        const totalCw = g1Blocks * g1Data + g2Blocks * g2Data + (g1Blocks + g2Blocks) * ecPerBlock;
        expect(Math.floor(available / 8)).toBe(totalCw);
      }
    }

    expect(getQrCapacityBytes(1, 'L')).toBe(17);
    expect(getQrCapacityBytes(1, 'M')).toBe(14);
    expect(getQrCapacityBytes(9, 'M')).toBe(180);
    expect(getQrCapacityBytes(10, 'M')).toBe(213);
    expect(getQrCapacityBytes(40, 'M')).toBe(2331);
    expect(getQrCapacityBytes(40, 'L')).toBe(2953);
  });

  it('uses 8-bit count for v1-9 and 16-bit count for v10-40 across version boundary', () => {
    expect(selectQrVersion(180, 'M')).toBe(9);
    expect(selectQrVersion(181, 'M')).toBe(10);
    expect(selectQrVersion(230, 'L')).toBe(9);
    expect(selectQrVersion(231, 'L')).toBe(10);

    const v9Payload = 'A'.repeat(180);
    const v10Payload = 'B'.repeat(181);
    const qr9 = generateQrMatrix(v9Payload, { ecc: 'M' });
    const qr10 = generateQrMatrix(v10Payload, { ecc: 'M' });

    expect(qr9.version).toBe(9);
    expect(qr10.version).toBe(10);
    expect(fullRoundTripDecode(qr9).decodedText).toBe(v9Payload);
    expect(fullRoundTripDecode(qr10).decodedText).toBe(v10Payload);
  });

  it('produces deterministic matrices for short and 250+ / 300+ UTF-8 byte stateless hash URLs', () => {
    const shortUrl = 'https://elementarymath.org/#/division?mode=guided&a=768&b=24';
    const longUrl250Plus =
      'https://elementarymath.org/#/review-packet?grade=5&units=unit-1,unit-3,unit-5,unit-7&n=8&s=948271&note=Spiral+Review+Mixed+Decimals+Volume+Fractions+Coordinate+Plane&extra=classroom-smartboard-session-packet-preview-check-long-stateless-url-payload-250-plus-bytes';
    const longUtf8Url300Plus =
      'https://elementarymath.org/#/word-problems?grade=5&mode=guided&theme=space&prompt=' +
      encodeURIComponent('3¾ ÷ ½ — Compare 0.45 × 1.2 & 4.672 🚀') +
      '&units=unit-1,unit-2,unit-4,unit-6&seed=202605&label=Classroom+Smartboard+Share+Link+With+Raw+UTF8+Symbols+÷×—½🚀+And+Extra+Context';

    expect(encodeUtf8Bytes(longUrl250Plus).length).toBeGreaterThan(250);
    expect(encodeUtf8Bytes(longUtf8Url300Plus).length).toBeGreaterThan(300);

    for (const ecc of ['L', 'M'] as const) {
      const a = generateQrMatrix(shortUrl, { ecc });
      const b = generateQrMatrix(shortUrl, { ecc });
      expect(a).toEqual(b);
      expect(a.ecc).toBe(ecc);
      expect(a.quietZone).toBe(4);
      expect(a.svgViewBoxSize).toBe(a.size + 8);
      expect(fullRoundTripDecode(a).decodedText).toBe(shortUrl);

      const longA = generateQrMatrix(longUrl250Plus, { ecc });
      const longB = generateQrMatrix(longUrl250Plus, { ecc });
      expect(longA).toEqual(longB);
      expect(longA.version).toBeGreaterThanOrEqual(10);
      expect(fullRoundTripDecode(longA).decodedText).toBe(longUrl250Plus);

      const utf8Qr = generateQrMatrix(longUtf8Url300Plus, { ecc });
      expect(utf8Qr.version).toBeGreaterThanOrEqual(11);
      expect(fullRoundTripDecode(utf8Qr).decodedText).toBe(longUtf8Url300Plus);
    }
  });

  it('places valid finder, separator, timing, dark module, alignment, format, and version patterns', () => {
    const urls = [
      'https://elementarymath.org/#/grade-5', // V2/V3
      'https://elementarymath.org/#/decimals/place-value?mode=demo&tab=round&n=4.672&extra=padding-for-v7-check-12345678901234567890', // V7+
    ];

    for (const url of urls) {
      const qr = generateQrMatrix(url, { ecc: 'M' });
      const { modules, size, version } = qr;

      expect(size).toBe(4 * version + 17);
      expect(modules.length).toBe(size);
      expect(modules.every((row) => row.length === size)).toBe(true);

      // 7x7 Finder patterns at TL, TR, BL
      const checkFinder = (r0: number, c0: number) => {
        for (let dr = 0; dr < 7; dr++) {
          for (let dc = 0; dc < 7; dc++) {
            const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            expect(modules[r0 + dr][c0 + dc]).toBe(border || center);
          }
        }
      };
      checkFinder(0, 0);
      checkFinder(0, size - 7);
      checkFinder(size - 7, 0);

      // 1-module light separators
      for (let i = 0; i < 8; i++) {
        expect(modules[7][i]).toBe(false);
        expect(modules[i][7]).toBe(false);
        expect(modules[7][size - 1 - i]).toBe(false);
        expect(modules[i][size - 8]).toBe(false);
        expect(modules[size - 8][i]).toBe(false);
        expect(modules[size - 1 - i][7]).toBe(false);
      }

      // Timing patterns
      for (let i = 8; i < size - 8; i++) {
        expect(modules[6][i]).toBe(i % 2 === 0);
        expect(modules[i][6]).toBe(i % 2 === 0);
      }

      // Dark module at (4 * V + 9, 8)
      expect(modules[4 * version + 9][8]).toBe(true);

      // Alignment patterns
      for (const r of ALIGN_TABLE[version]) {
        for (const c of ALIGN_TABLE[version]) {
          if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dist = Math.max(Math.abs(dr), Math.abs(dc));
              expect(modules[r + dr][c + dc]).toBe(dist === 0 || dist === 2);
            }
          }
        }
      }

      // Format info & Version info BCH decode
      decodeFormatInfo(modules);
      if (version >= 7) {
        expect(decodeVersionInfo(modules)).toBe(version);
      }
    }
  });

  it('round-trips multi-block Group 1 + Group 2 codes including Version 40 capacities', () => {
    // Version 8 (M) has Group 1 + Group 2 blocks; Version 20 (M) has 3+13 blocks; Version 40 max capacity
    const cases: { text: string; ecc: QrEccLevel }[] = [
      { text: '1', ecc: 'L' },
      { text: '1', ecc: 'M' },
      { text: 'X'.repeat(130), ecc: 'M' }, // V8 (2g1 + 2g2)
      { text: 'Y'.repeat(650), ecc: 'M' }, // V20 (3g1 + 13g2)
      { text: 'Z'.repeat(2331), ecc: 'M' }, // V40-M exact max
      { text: 'W'.repeat(2953), ecc: 'L' }, // V40-L exact max
    ];

    for (const { text, ecc } of cases) {
      const qr = generateQrMatrix(text, { ecc });
      const decoded = fullRoundTripDecode(qr);
      expect(decoded.decodedText).toBe(text);
    }
  });

  it('builds merged horizontal SVG path data strictly inside the quiet zone bounds', () => {
    const qr = generateQrMatrix('https://elementarymath.org/#/grade-3', { ecc: 'M', quietZone: 4 });
    expect(qr.pathData.length).toBeGreaterThan(0);

    // Rasterize M{x} {y}h{w}v1h-{w}z back and compare 1:1 with modules
    const reconstructed = Array.from({ length: qr.size }, () => Array<boolean>(qr.size).fill(false));
    const cmdRegex = /M(\d+) (\d+)h(\d+)v1h-(\d+)z/g;
    let match: RegExpExecArray | null;
    let count = 0;
    while ((match = cmdRegex.exec(qr.pathData)) !== null) {
      count++;
      const x = Number(match[1]);
      const y = Number(match[2]);
      const w = Number(match[3]);
      const wBack = Number(match[4]);
      expect(wBack).toBe(w);
      expect(x).toBeGreaterThanOrEqual(qr.quietZone);
      expect(y).toBeGreaterThanOrEqual(qr.quietZone);
      expect(x + w).toBeLessThanOrEqual(qr.quietZone + qr.size);
      expect(y + 1).toBeLessThanOrEqual(qr.quietZone + qr.size);
      for (let dx = 0; dx < w; dx++) {
        reconstructed[y - qr.quietZone][x - qr.quietZone + dx] = true;
      }
    }
    expect(count).toBeGreaterThan(0);
    expect(reconstructed).toEqual(qr.modules);

    // Adjacent dark modules merge into a single horizontal span
    const merged = buildQrSvgPathData(
      [
        [true, true, true, false, true],
        [false, false, false, false, false],
      ],
      2
    );
    expect(merged).toBe('M2 2h3v1h-3zM6 2h1v1h-1z');
  });

  it('rejects empty strings, oversized inputs, and invalid parameters', () => {
    expect(() => generateQrMatrix('')).toThrow();
    expect(() => generateQrMatrix('A'.repeat(2332), { ecc: 'M' })).toThrow();
    expect(() => generateQrMatrix('A'.repeat(2954), { ecc: 'L' })).toThrow();
    expect(() => generateQrMatrix('ok', { quietZone: -1 })).toThrow();
    expect(() => selectQrVersion(0, 'M')).toThrow();
    expect(() => selectQrVersion(2332, 'M')).toThrow();
    expect(() => getQrCapacityBytes(0, 'M')).toThrow();
    expect(() => getQrCapacityBytes(41, 'L')).toThrow();
    expect(() => buildQrSvgPathData([[true]], -2)).toThrow();
  });
});
