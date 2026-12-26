import type {
  WorksheetProblem,
  WorksheetSpec,
  WorksheetVisual,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import {
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
} from '../../math/g3AreaMultiplication.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG3AreaMultiplicationWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();
  let nextId = 1;

  // 2 Tile-count / side-length multiplication problems
  const usedTiling = new Set<string>();
  for (let i = 0; i < 2; i++) {
    let rows = 3 + i * 2;
    let cols = 5 + i * 2;
    for (let attempt = 0; attempt < 40; attempt++) {
      const r = randInt(2, 9);
      const c = randInt(3, 9);
      const key = `${r}x${c}`;
      if (usedTiling.has(key)) continue;
      usedTiling.add(key);
      rows = r;
      cols = c;
      break;
    }
    const sol = solveTilingArea(rows, cols);
    const prompt =
      i === 0
        ? `A rectangle has ${sol.rows} rows of ${sol.cols} unit squares. Write a multiplication equation and find the area.`
        : `This rectangle has ${sol.rows} rows of ${sol.cols} unit squares. Write a multiplication equation and find the area.`;
    usedPrompts.add(prompt);
    const visual: WorksheetVisual = {
      kind: 'g3-area-multiplication',
      variant: 'tile-count',
      rows: sol.rows,
      cols: sol.cols,
    };
    problems.push({
      id: nextId++,
      prompt,
      answer: `${sol.area} square units (${sol.equation})`,
      stepsSummary: `Multiply side lengths: ${sol.rows} rows × ${sol.cols} columns = ${sol.area} square units.`,
      visual,
    });
  }

  // 2 Distributive split problems
  const usedDist = new Set<string>();
  for (let i = 0; i < 2; i++) {
    let rows = 4 + i * 2;
    let cols = 7 + i;
    let splitCol = 5;
    for (let attempt = 0; attempt < 40; attempt++) {
      const r = randInt(3, 9);
      const c = randInt(5, 9);
      const s = randInt(2, c - 2);
      const key = `${r}x${c}:${s}`;
      if (usedDist.has(key)) continue;
      usedDist.add(key);
      rows = r;
      cols = c;
      splitCol = s;
      break;
    }
    const sol = solveDistributiveArea(rows, cols, splitCol);
    const prompt = `Split the ${sol.rows} × ${sol.cols} rectangle into ${sol.rows} × (${sol.leftCols} + ${sol.rightCols}) to find the total area.`;
    usedPrompts.add(prompt);
    const visual: WorksheetVisual = {
      kind: 'g3-area-multiplication',
      variant: 'distributive-split',
      rows: sol.rows,
      cols: sol.cols,
      splitLeftCols: sol.leftCols,
    };
    problems.push({
      id: nextId++,
      prompt,
      answer: `${sol.totalArea} square units`,
      stepsSummary: `Left: ${sol.rows} × ${sol.leftCols} = ${sol.leftArea}; Right: ${sol.rows} × ${sol.rightCols} = ${sol.rightArea}. Total: ${sol.leftArea} + ${sol.rightArea} = ${sol.totalArea} square units.`,
      visual,
    });
  }

  // 2 Composite L-shape rectilinear area problems
  const usedComp = new Set<string>();
  for (let i = 0; i < 2; i++) {
    let oR = 6 + i;
    let oC = 7 + i;
    let cR = 2;
    let cC = 3;
    for (let attempt = 0; attempt < 40; attempt++) {
      const r = randInt(5, 9);
      const c = randInt(5, 9);
      const cr = randInt(1, r - 2);
      const cc = randInt(1, c - 2);
      const key = `${r}x${c}-${cr}x${cc}`;
      const promptCheck = `Split this L-shaped figure (outer ${r} × ${c}, corner cut ${cr} × ${cc}) into two rectangles. Find the total area.`;
      if (usedComp.has(key) || usedPrompts.has(promptCheck)) continue;
      usedComp.add(key);
      oR = r;
      oC = c;
      cR = cr;
      cC = cc;
      break;
    }
    const sol = solveCompositeLShape(oR, oC, cR, cC);
    const prompt = `Split this L-shaped figure (outer ${sol.outerRows} × ${sol.outerCols}, corner cut ${sol.cutRows} × ${sol.cutCols}) into two rectangles. Find the total area.`;
    usedPrompts.add(prompt);
    const visual: WorksheetVisual = {
      kind: 'g3-area-multiplication',
      variant: 'l-shape',
      rows: sol.outerRows,
      cols: sol.outerCols,
      cutRows: sol.cutRows,
      cutCols: sol.cutCols,
    };
    problems.push({
      id: nextId++,
      prompt,
      answer: `${sol.totalArea} square units`,
      stepsSummary: `Horizontal cut: ${sol.horizontal.equation}. Vertical cut: ${sol.vertical.equation}.`,
      visual,
    });
  }

  return {
    title: 'Area and Multiplication',
    subtitle: 'Grade 3 · Unit 2 · 3.MD.C.5–7',
    directions:
      'Multiply side lengths to find rectangle area, break apart big rectangles using the distributive property, and split L-shapes into two rectangles.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
