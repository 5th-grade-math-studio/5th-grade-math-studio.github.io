import { withIndefiniteArticle } from '../../utils/grammar.ts';
import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  generateRandomPrism,
  solveCompositePrism,
  solveSinglePrism,
  type CompositePreset,
  type PrismDims,
} from '../../math/volume.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildRandomComposite(idx: number, seenPrompts: Set<string>): CompositePreset {
  for (let attempt = 0; attempt < 50; attempt++) {
    const stacked = idx % 2 === 1;
    const preset: CompositePreset = stacked
      ? (() => {
          const lA = randInt(3, 5);
          const wA = randInt(2, 3);
          const hA = randInt(1, 2);
          const lB = randInt(1, lA - 1);
          const wB = randInt(1, wA);
          const hB = randInt(1, 3);
          return {
            id: `comp-${idx}-${attempt}`,
            label: 'Stepped Composite',
            tag: 'Stacked',
            prismA: { l: lA, w: wA, h: hA },
            prismB: { l: lB, w: wB, h: hB },
            offsetB: { x: 0, y: 0, z: hA },
          };
        })()
      : (() => {
          const lA = randInt(2, 3);
          const wA = randInt(2, 3);
          const hA = randInt(2, 3);
          const lB = randInt(2, 3);
          const wB = randInt(1, wA);
          const hB = randInt(1, hA - 1);
          return {
            id: `comp-${idx}-${attempt}`,
            label: 'L-Shape Composite',
            tag: 'Side by Side',
            prismA: { l: lA, w: wA, h: hA },
            prismB: { l: lB, w: wB, h: hB },
            offsetB: { x: lA, y: 0, z: 0 },
          };
        })();

    const dimLabel = `A: ${preset.prismA.l}×${preset.prismA.w}×${preset.prismA.h} | B: ${preset.prismB.l}×${preset.prismB.w}×${preset.prismB.h}`;
    const prompt = `Find the total volume of the composite figure (${dimLabel}).`;
    if (!seenPrompts.has(prompt)) {
      return preset;
    }
  }

  return idx % 2 === 1
    ? {
        id: `fallback-${idx}`,
        label: 'Stepped Composite',
        tag: 'Stacked',
        prismA: { l: 4, w: 2, h: 2 },
        prismB: { l: 2, w: 2, h: 2 },
        offsetB: { x: 0, y: 0, z: 2 },
      }
    : {
        id: `fallback-${idx}`,
        label: 'L-Shape Composite',
        tag: 'Side by Side',
        prismA: { l: 2, w: 2, h: 3 },
        prismB: { l: 3, w: 2, h: 1 },
        offsetB: { x: 2, y: 0, z: 0 },
      };
}

export function buildVolumeWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const seenPrompts = new Set<string>();

  const prismFallbacks: PrismDims[] = [
    { l: 3, w: 2, h: 4 },
    { l: 4, w: 3, h: 2 },
    { l: 5, w: 2, h: 3 },
    { l: 4, w: 4, h: 3 },
  ];

  const prismStems = [
    (l: number, w: number, h: number) => `Find the base area and total volume of the ${l} × ${w} × ${h} prism.`,
    (l: number, w: number, h: number) => `Calculate base area and volume for ${withIndefiniteArticle(l)} ${l} × ${w} × ${h} box.`,
    (l: number, w: number, h: number) => `How many unit cubes fill ${withIndefiniteArticle(l)} ${l} × ${w} × ${h} prism? Include its base area.`,
    (l: number, w: number, h: number) => `Determine the base area and volume of the ${l} × ${w} × ${h} rectangular prism.`,
  ];

  // 4 freshly randomized rectangular prisms
  for (let i = 0; i < 4; i++) {
    const makePrompt = prismStems[i % prismStems.length];
    let dims: PrismDims = prismFallbacks[i];
    let prompt = makePrompt(dims.l, dims.w, dims.h);
    for (let attempt = 0; attempt < 50; attempt++) {
      const cand = generateRandomPrism();
      const candPrompt = makePrompt(cand.l, cand.w, cand.h);
      if (cand.h >= 2 && !seenPrompts.has(candPrompt)) {
        dims = cand;
        prompt = candPrompt;
        break;
      }
    }
    seenPrompts.add(prompt);
    const sol = solveSinglePrism(dims);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: `${sol.volume} cubic units (Base = ${sol.baseArea})`,
      stepsSummary: `Base = ${dims.l} × ${dims.w} = ${sol.baseArea}; Volume = ${sol.baseArea} × ${dims.h} = ${sol.volume} cu. units`,
      visual: {
        kind: 'volume',
        variant: 'prism',
        cubes: sol.cubes,
        dimLabel: `${dims.l} × ${dims.w} × ${dims.h}`,
      },
    });
  }

  // 2 freshly randomized composite prisms
  for (let i = 0; i < 2; i++) {
    const preset = buildRandomComposite(i, seenPrompts);
    const sol = solveCompositePrism(preset);
    const dimLabel = `A: ${sol.prismA.l}×${sol.prismA.w}×${sol.prismA.h} | B: ${sol.prismB.l}×${sol.prismB.w}×${sol.prismB.h}`;
    const prompt = `Find the total volume of the composite figure (${dimLabel}).`;
    seenPrompts.add(prompt);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: `${sol.totalVolume} cubic units`,
      stepsSummary: sol.splitSummary,
      visual: {
        kind: 'volume',
        variant: 'composite',
        cubes: sol.cubes,
        dimLabel,
      },
    });
  }

  return {
    title: 'Volume & Composite Prisms Practice',
    subtitle: 'Unit 1 · Elementary Math · Grade 5 (5.MD.C.3 – 5.MD.C.5)',
    directions: 'Find the area of the base layer (B = l × w) and multiply by height (h), or split composite figures into Prism A + Prism B.',
    columns: 2,
    problems,
  };
}
