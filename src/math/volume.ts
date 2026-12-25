export interface PrismDims {
  l: number; // length (x-axis, 1..8)
  w: number; // width (y-axis, 1..8)
  h: number; // height (z-axis, 1..8)
}

export interface UnitCubeCoord {
  x: number;
  y: number;
  z: number;
  group: 'A' | 'B';
}

export interface PrismVolumeSolution {
  dims: PrismDims;
  baseArea: number; // l * w
  volume: number; // l * w * h
  formulaLabel: string;
  baseFormulaLabel: string;
  cubes: UnitCubeCoord[];
}

export interface CompositeVolumeSolution {
  label: string;
  prismA: PrismDims;
  prismB: PrismDims;
  offsetB: { x: number; y: number; z: number };
  volA: number;
  volB: number;
  totalVolume: number;
  cubes: UnitCubeCoord[];
  splitSummary: string;
}

export const PRISM_PRESETS: Array<{ label: string; tag: string; dims: PrismDims }> = [
  { label: '3 × 2 × 4', tag: 'Starter', dims: { l: 3, w: 2, h: 4 } },
  { label: '4 × 3 × 2', tag: 'Wide', dims: { l: 4, w: 3, h: 2 } },
  { label: '3 × 3 × 3', tag: 'Cube', dims: { l: 3, w: 3, h: 3 } },
  { label: '5 × 2 × 3', tag: 'Long', dims: { l: 5, w: 2, h: 3 } },
  { label: '4 × 4 × 3', tag: 'Big Base', dims: { l: 4, w: 4, h: 3 } },
];

export interface CompositePreset {
  id: string;
  label: string;
  tag: string;
  prismA: PrismDims;
  prismB: PrismDims;
  offsetB: { x: number; y: number; z: number };
}

export const COMPOSITE_PRESETS: CompositePreset[] = [
  {
    id: 'l-shape',
    label: 'L-Shape Dock',
    tag: 'Side by Side',
    prismA: { l: 2, w: 2, h: 3 },
    prismB: { l: 3, w: 2, h: 1 },
    offsetB: { x: 2, y: 0, z: 0 },
  },
  {
    id: 'step-tower',
    label: 'Stepped Tower',
    tag: 'Stacked',
    prismA: { l: 4, w: 2, h: 2 },
    prismB: { l: 2, w: 2, h: 2 },
    offsetB: { x: 0, y: 0, z: 2 },
  },
  {
    id: 'corner-step',
    label: 'Corner Stair',
    tag: 'Stacked',
    prismA: { l: 3, w: 3, h: 1 },
    prismB: { l: 2, w: 2, h: 2 },
    offsetB: { x: 0, y: 0, z: 1 },
  },
  {
    id: 'tall-bench',
    label: 'Bench & Pillar',
    tag: 'Side by Side',
    prismA: { l: 2, w: 3, h: 3 },
    prismB: { l: 2, w: 2, h: 2 },
    offsetB: { x: 2, y: 0, z: 0 },
  },
];

export function validatePrismDims(l: number, w: number, h: number): { valid: boolean; error?: string } {
  const vals = [l, w, h];
  if (vals.some((v) => !Number.isInteger(v) || v < 1 || v > 8)) {
    return { valid: false, error: 'Choose whole-number dimensions from 1 to 8 unit cubes.' };
  }
  return { valid: true };
}

/** Painter's algorithm sort: back-to-front (x + y ascending, then z ascending) */
export function sortCubesForIsometric(cubes: UnitCubeCoord[]): UnitCubeCoord[] {
  return [...cubes].sort((a, b) => {
    const depthA = a.x + a.y;
    const depthB = b.x + b.y;
    if (depthA !== depthB) return depthA - depthB;
    if (a.z !== b.z) return a.z - b.z;
    return a.x - b.x;
  });
}

export function solveSinglePrism(dims: PrismDims): PrismVolumeSolution {
  const check = validatePrismDims(dims.l, dims.w, dims.h);
  if (!check.valid) throw new Error(check.error);

  const cubes: UnitCubeCoord[] = [];
  for (let x = 0; x < dims.l; x++) {
    for (let y = 0; y < dims.w; y++) {
      for (let z = 0; z < dims.h; z++) {
        cubes.push({ x, y, z, group: 'A' });
      }
    }
  }

  const baseArea = dims.l * dims.w;
  const volume = baseArea * dims.h;
  return {
    dims,
    baseArea,
    volume,
    formulaLabel: `${dims.l} × ${dims.w} × ${dims.h} = ${volume} cubic units`,
    baseFormulaLabel: `Base ${baseArea} × ${dims.h} layer${dims.h === 1 ? '' : 's'} = ${volume} cubic units`,
    cubes: sortCubesForIsometric(cubes),
  };
}

export function solveCompositePrism(preset: CompositePreset): CompositeVolumeSolution {
  const { prismA, prismB, offsetB, label } = preset;
  const rawCubes: UnitCubeCoord[] = [];
  const occupied = new Set<string>();

  for (let x = 0; x < prismA.l; x++) {
    for (let y = 0; y < prismA.w; y++) {
      for (let z = 0; z < prismA.h; z++) {
        const key = `${x},${y},${z}`;
        if (!occupied.has(key)) {
          occupied.add(key);
          rawCubes.push({ x, y, z, group: 'A' });
        }
      }
    }
  }
  for (let x = 0; x < prismB.l; x++) {
    for (let y = 0; y < prismB.w; y++) {
      for (let z = 0; z < prismB.h; z++) {
        const key = `${x + offsetB.x},${y + offsetB.y},${z + offsetB.z}`;
        if (!occupied.has(key)) {
          occupied.add(key);
          rawCubes.push({ x: x + offsetB.x, y: y + offsetB.y, z: z + offsetB.z, group: 'B' });
        }
      }
    }
  }

  const volA = prismA.l * prismA.w * prismA.h;
  const volB = prismB.l * prismB.w * prismB.h;
  const totalVolume = volA + volB;

  return {
    label,
    prismA,
    prismB,
    offsetB,
    volA,
    volB,
    totalVolume,
    cubes: sortCubesForIsometric(rawCubes),
    splitSummary: `Prism A (${volA}) + Prism B (${volB}) = ${totalVolume} cubic units`,
  };
}

export function getVolumeDiagnosticFeedback(dims: PrismDims, userValue: number): string {
  const sum = dims.l + dims.w + dims.h;
  const base = dims.l * dims.w;
  const vol = base * dims.h;
  if (!Number.isFinite(userValue)) return 'Enter a whole number for the volume.';
  if (userValue === sum) {
    return `Oops — it looks like you added (${dims.l} + ${dims.w} + ${dims.h} = ${sum}). Multiply instead: ${dims.l} × ${dims.w} × ${dims.h}!`;
  }
  if (userValue === base && dims.h > 1) {
    return `Almost! ${base} is just ONE bottom layer (Base = ${dims.l} × ${dims.w}). Multiply by the ${dims.h} layers!`;
  }
  if (userValue < vol) {
    return `Too small — remember Volume = Length × Width × Height (${base} cubes per layer × ${dims.h} layer${dims.h === 1 ? '' : 's'}).`;
  }
  return `Too big — count the bottom layer (${dims.l} × ${dims.w} = ${base}), then multiply by height (${dims.h}).`;
}

export function getCompositeDiagnosticFeedback(sol: CompositeVolumeSolution, userValue: number): string {
  if (!Number.isFinite(userValue)) return 'Enter a whole number.';
  if (userValue === sol.volA) {
    return `You found Prism A, but don't forget to find Prism B (${sol.prismB.l} × ${sol.prismB.w} × ${sol.prismB.h}) and add Prism A + Prism B!`;
  }
  if (userValue === sol.volB) {
    return `You found Prism B, but don't forget to find Prism A (${sol.prismA.l} × ${sol.prismA.w} × ${sol.prismA.h}) and add Prism A + Prism B!`;
  }
  return `Split the figure into two prisms: find l × w × h for Prism A (${sol.prismA.l} × ${sol.prismA.w} × ${sol.prismA.h}) and Prism B (${sol.prismB.l} × ${sol.prismB.w} × ${sol.prismB.h}), then add Prism A + Prism B.`;
}

export function generateRandomPrism(): PrismDims {
  const l = Math.floor(Math.random() * 4) + 2; // 2..5
  const w = Math.floor(Math.random() * 3) + 2; // 2..4
  const h = Math.floor(Math.random() * 4) + 1; // 1..4
  return { l, w, h };
}

export function generateRandomComposite(excludeId?: string): CompositePreset {
  const pool = COMPOSITE_PRESETS.filter((p) => p.id !== excludeId);
  const list = pool.length > 0 ? pool : COMPOSITE_PRESETS;
  return list[Math.floor(Math.random() * list.length)];
}

export interface LayerStackEntry {
  layers: number;
  cubes: number;
}

export function getLayerStackTable(dims: PrismDims): LayerStackEntry[] {
  const check = validatePrismDims(dims.l, dims.w, dims.h);
  if (!check.valid) throw new Error(check.error);
  const baseArea = dims.l * dims.w;
  const rows: LayerStackEntry[] = [];
  for (let layers = 1; layers <= dims.h; layers++) {
    rows.push({ layers, cubes: baseArea * layers });
  }
  return rows;
}

export function findCompositePresetById(id?: string): CompositePreset | null {
  if (!id) return null;
  return COMPOSITE_PRESETS.find((p) => p.id === id) ?? null;
}

export function parseCompositePresetId(id?: string): CompositePreset {
  return findCompositePresetById(id) ?? COMPOSITE_PRESETS[0];
}

function parseStrictPositiveInt(raw?: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number.parseInt(trimmed, 10);
}

export function parsePrismDimsParams(
  lRaw?: string,
  wRaw?: string,
  hRaw?: string
): PrismDims | null {
  const l = parseStrictPositiveInt(lRaw);
  const w = parseStrictPositiveInt(wRaw);
  const h = parseStrictPositiveInt(hRaw);
  if (l === null || w === null || h === null) return null;
  if (!validatePrismDims(l, w, h).valid) return null;
  return { l, w, h };
}

export type VolumeStepPhase = 'base' | 'volume' | 'volA' | 'volB' | 'total';

export interface VolumeStep {
  phase: VolumeStepPhase;
  expectedValue: number;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export function buildPrismSteps(sol: PrismVolumeSolution): VolumeStep[] {
  const { dims, baseArea, volume, formulaLabel } = sol;
  const layerWord = dims.h === 1 ? 'layer' : 'layers';
  return [
    {
      phase: 'base',
      expectedValue: baseArea,
      promptTitle: `Step 1: How many unit cubes are in the bottom layer (${dims.l} × ${dims.w})?`,
      promptTip: `Multiply length × width (${dims.l} × ${dims.w}) to count one full base layer.`,
      narration: `Bottom layer = ${dims.l} × ${dims.w} = ${baseArea} unit cubes.`,
    },
    {
      phase: 'volume',
      expectedValue: volume,
      promptTitle: `Step 2: Multiply base (${baseArea}) × ${dims.h} ${layerWord} for total volume!`,
      promptTip: `Stack ${dims.h} equal ${layerWord} of ${baseArea} cubes: ${baseArea} × ${dims.h}.`,
      narration: `${formulaLabel} (${baseArea} × ${dims.h} ${layerWord}).`,
    },
  ];
}

export function buildCompositeSteps(sol: CompositeVolumeSolution): VolumeStep[] {
  const { prismA, prismB, volA, volB, totalVolume, splitSummary } = sol;
  return [
    {
      phase: 'volA',
      expectedValue: volA,
      promptTitle: `Step 1: Find the volume of green Prism A (${prismA.l} × ${prismA.w} × ${prismA.h}).`,
      promptTip: `Multiply length × width × height for Prism A only.`,
      narration: `Prism A = ${prismA.l} × ${prismA.w} × ${prismA.h} = ${volA} cubic units.`,
    },
    {
      phase: 'volB',
      expectedValue: volB,
      promptTitle: `Step 2: Find the volume of amber Prism B (${prismB.l} × ${prismB.w} × ${prismB.h}).`,
      promptTip: `Multiply length × width × height for Prism B only.`,
      narration: `Prism B = ${prismB.l} × ${prismB.w} × ${prismB.h} = ${volB} cubic units.`,
    },
    {
      phase: 'total',
      expectedValue: totalVolume,
      promptTitle: `Step 3: Add Prism A (${volA}) + Prism B (${volB})!`,
      promptTip: `Combine the two non-overlapping prism volumes by adding.`,
      narration: splitSummary,
    },
  ];
}
