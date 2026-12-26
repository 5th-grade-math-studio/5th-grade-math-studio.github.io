import { withIndefiniteArticle } from '../utils/grammar.ts';

export type G3Unit2Tab = 'tiling' | 'distributive' | 'composite';

export interface TilingSolution {
  rows: number;
  cols: number;
  area: number;
  perimeter: number;
  sumTrap: number;
  repeatedAddition: string;
  equation: string;
  commutativeEquation: string;
}

export interface DistributiveSolution {
  rows: number;
  cols: number;
  splitCol: number;
  leftCols: number;
  rightCols: number;
  leftArea: number;
  rightArea: number;
  totalArea: number;
  perimeter: number;
  splitExpression: string;
  sumExpression: string;
  fullEquation: string;
}

export interface RectSubPart {
  label: string;
  rows: number;
  cols: number;
  area: number;
  rowOffset: number;
  colOffset: number;
}

export type CompositeCutMode = 'horizontal' | 'vertical';

export interface CompositeLShapeSolution {
  outerRows: number;
  outerCols: number;
  cutRows: number;
  cutCols: number;
  boundingArea: number;
  cutoutArea: number;
  totalArea: number;
  horizontal: {
    rectA: RectSubPart;
    rectB: RectSubPart;
    sumArea: number;
    equation: string;
  };
  vertical: {
    rectA: RectSubPart;
    rectB: RectSubPart;
    sumArea: number;
    equation: string;
  };
}

export interface ValidationResult<T> {
  valid: boolean;
  value?: T;
  error?: string;
}

export interface AreaDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  equationDisplay: string;
  highlightMode: 'none' | 'rows' | 'all' | 'left' | 'right' | 'both-parts' | 'cut-h' | 'cut-v';
  highlightedRows?: number;
  showAnswer?: boolean;
  cutMode?: CompositeCutMode;
}

export interface AreaDiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'perimeter-trap'
    | 'addition-trap'
    | 'cutout-add-trap'
    | 'single-part-trap'
    | 'invalid'
    | 'wrong';
  message: string;
}

export interface TilingPreset {
  label: string;
  rows: number;
  cols: number;
}

export interface DistributivePreset {
  label: string;
  rows: number;
  cols: number;
  splitCol: number;
}

export interface CompositePreset {
  label: string;
  outerRows: number;
  outerCols: number;
  cutRows: number;
  cutCols: number;
}

export const TILING_PRESETS: readonly TilingPreset[] = [
  { label: '3 × 5', rows: 3, cols: 5 },
  { label: '4 × 7', rows: 4, cols: 7 },
  { label: '6 × 8', rows: 6, cols: 8 },
  { label: '7 × 9', rows: 7, cols: 9 },
];

export const DISTRIBUTIVE_PRESETS: readonly DistributivePreset[] = [
  { label: '4 × (5 + 2)', rows: 4, cols: 7, splitCol: 5 },
  { label: '6 × (5 + 3)', rows: 6, cols: 8, splitCol: 5 },
  { label: '7 × (5 + 4)', rows: 7, cols: 9, splitCol: 5 },
  { label: '8 × (4 + 3)', rows: 8, cols: 7, splitCol: 4 },
];

export const COMPOSITE_PRESETS: readonly CompositePreset[] = [
  { label: '6×7 (cut 2×3)', outerRows: 6, outerCols: 7, cutRows: 2, cutCols: 3 },
  { label: '5×8 (cut 2×4)', outerRows: 5, outerCols: 8, cutRows: 2, cutCols: 4 },
  { label: '7×6 (cut 3×2)', outerRows: 7, outerCols: 6, cutRows: 3, cutCols: 2 },
  { label: '8×8 (cut 3×5)', outerRows: 8, outerCols: 8, cutRows: 3, cutCols: 5 },
];

function parseWhole(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) ? raw : null;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number.parseInt(trimmed, 10);
}

export function validateTilingDims(
  rawRows: string | number,
  rawCols: string | number
): ValidationResult<{ rows: number; cols: number }> {
  const rows = parseWhole(rawRows);
  const cols = parseWhole(rawCols);
  if (rows === null || cols === null) {
    return { valid: false, error: 'Enter whole numbers for both rows and columns.' };
  }
  if (rows < 2 || rows > 9 || cols < 2 || cols > 9) {
    return { valid: false, error: 'Keep rows and columns between 2 and 9 so unit squares fit clearly.' };
  }
  return { valid: true, value: { rows, cols } };
}

export function validateDistributiveSplit(
  rawRows: string | number,
  rawCols: string | number,
  rawSplit: string | number
): ValidationResult<{ rows: number; cols: number; splitCol: number }> {
  const rows = parseWhole(rawRows);
  const cols = parseWhole(rawCols);
  const splitCol = parseWhole(rawSplit);
  if (rows === null || cols === null || splitCol === null) {
    return { valid: false, error: 'Enter whole numbers for rows, total columns, and the split column.' };
  }
  if (rows < 2 || rows > 9) {
    return { valid: false, error: 'Rows must be between 2 and 9.' };
  }
  if (cols < 3 || cols > 9) {
    return { valid: false, error: 'Total columns must be between 3 and 9 to split into two parts.' };
  }
  if (splitCol < 1 || splitCol >= cols) {
    return { valid: false, error: `Split column must be between 1 and ${cols - 1}.` };
  }
  return { valid: true, value: { rows, cols, splitCol } };
}

export function validateCompositeLShape(
  rawOuterRows: string | number,
  rawOuterCols: string | number,
  rawCutRows: string | number,
  rawCutCols: string | number
): ValidationResult<{ outerRows: number; outerCols: number; cutRows: number; cutCols: number }> {
  const outerRows = parseWhole(rawOuterRows);
  const outerCols = parseWhole(rawOuterCols);
  const cutRows = parseWhole(rawCutRows);
  const cutCols = parseWhole(rawCutCols);

  if (outerRows === null || outerCols === null || cutRows === null || cutCols === null) {
    return { valid: false, error: 'Enter whole numbers for all L-shape dimensions.' };
  }
  if (outerRows < 4 || outerRows > 9 || outerCols < 4 || outerCols > 9) {
    return { valid: false, error: 'Outer width and height must be between 4 and 9 units.' };
  }
  if (cutRows < 1 || cutRows > outerRows - 2) {
    return { valid: false, error: `Cutout height must be between 1 and ${outerRows - 2}.` };
  }
  if (cutCols < 1 || cutCols > outerCols - 2) {
    return { valid: false, error: `Cutout width must be between 1 and ${outerCols - 2}.` };
  }
  return { valid: true, value: { outerRows, outerCols, cutRows, cutCols } };
}

export function solveTilingArea(rows: number, cols: number): TilingSolution {
  const r = Math.max(2, Math.min(9, Math.round(rows)));
  const c = Math.max(2, Math.min(9, Math.round(cols)));
  const area = r * c;
  const perimeter = 2 * (r + c);
  const repeatedAddition = Array.from({ length: r }, () => String(c)).join(' + ');

  return {
    rows: r,
    cols: c,
    area,
    perimeter,
    sumTrap: r + c,
    repeatedAddition,
    equation: `${r} × ${c} = ${area}`,
    commutativeEquation: `${c} × ${r} = ${area}`,
  };
}

export function solveDistributiveArea(
  rows: number,
  cols: number,
  splitCol: number
): DistributiveSolution {
  const r = Math.max(2, Math.min(9, Math.round(rows)));
  const c = Math.max(3, Math.min(9, Math.round(cols)));
  const leftCols = Math.max(1, Math.min(c - 1, Math.round(splitCol)));
  const rightCols = c - leftCols;
  const leftArea = r * leftCols;
  const rightArea = r * rightCols;
  const totalArea = r * c;

  return {
    rows: r,
    cols: c,
    splitCol: leftCols,
    leftCols,
    rightCols,
    leftArea,
    rightArea,
    totalArea,
    perimeter: 2 * (r + c),
    splitExpression: `${r} × (${leftCols} + ${rightCols})`,
    sumExpression: `(${r} × ${leftCols}) + (${r} × ${rightCols}) = ${leftArea} + ${rightArea}`,
    fullEquation: `${r} × ${c} = ${leftArea} + ${rightArea} = ${totalArea}`,
  };
}

export function solveCompositeLShape(
  outerRows: number,
  outerCols: number,
  cutRows: number,
  cutCols: number
): CompositeLShapeSolution {
  const oR = Math.max(4, Math.min(9, Math.round(outerRows)));
  const oC = Math.max(4, Math.min(9, Math.round(outerCols)));
  const cR = Math.max(1, Math.min(oR - 2, Math.round(cutRows)));
  const cC = Math.max(1, Math.min(oC - 2, Math.round(cutCols)));

  const topWidth = oC - cC;
  const bottomHeight = oR - cR;

  // Horizontal split: Top rectangle + Bottom full-width rectangle
  const hRectA: RectSubPart = {
    label: 'Top Rect',
    rows: cR,
    cols: topWidth,
    area: cR * topWidth,
    rowOffset: 0,
    colOffset: 0,
  };
  const hRectB: RectSubPart = {
    label: 'Bottom Rect',
    rows: bottomHeight,
    cols: oC,
    area: bottomHeight * oC,
    rowOffset: cR,
    colOffset: 0,
  };
  const hSum = hRectA.area + hRectB.area;

  // Vertical split: Left full-height rectangle + Right lower rectangle
  const vRectA: RectSubPart = {
    label: 'Left Rect',
    rows: oR,
    cols: topWidth,
    area: oR * topWidth,
    rowOffset: 0,
    colOffset: 0,
  };
  const vRectB: RectSubPart = {
    label: 'Right Rect',
    rows: bottomHeight,
    cols: cC,
    area: bottomHeight * cC,
    rowOffset: cR,
    colOffset: topWidth,
  };
  const vSum = vRectA.area + vRectB.area;

  const boundingArea = oR * oC;
  const cutoutArea = cR * cC;
  const totalArea = boundingArea - cutoutArea;

  return {
    outerRows: oR,
    outerCols: oC,
    cutRows: cR,
    cutCols: cC,
    boundingArea,
    cutoutArea,
    totalArea,
    horizontal: {
      rectA: hRectA,
      rectB: hRectB,
      sumArea: hSum,
      equation: `(${hRectA.rows} × ${hRectA.cols}) + (${hRectB.rows} × ${hRectB.cols}) = ${hRectA.area} + ${hRectB.area} = ${hSum}`,
    },
    vertical: {
      rectA: vRectA,
      rectB: vRectB,
      sumArea: vSum,
      equation: `(${vRectA.rows} × ${vRectA.cols}) + (${vRectB.rows} × ${vRectB.cols}) = ${vRectA.area} + ${vRectB.area} = ${vSum}`,
    },
  };
}

export function buildTilingDemoSteps(sol: TilingSolution): AreaDemoStep[] {
  const rowWord = sol.rows === 1 ? 'row' : 'rows';
  const colWord = sol.cols === 1 ? 'col' : 'cols';
  const sqWord = sol.cols === 1 ? 'unit square' : 'unit squares';
  const areaSqWord = sol.area === 1 ? 'square unit' : 'square units';
  return [
    {
      stepNumber: 1,
      title: 'Measure the side lengths',
      narration: `Look at the outer sides of the rectangle: ${sol.rows} ${sol.rows === 1 ? 'unit' : 'units'} tall (${rowWord}) and ${sol.cols} ${sol.cols === 1 ? 'unit' : 'units'} wide (${sol.cols === 1 ? 'column' : 'columns'}).`,
      equationDisplay: `${sol.rows} ${rowWord} × ${sol.cols} ${colWord}`,
      highlightMode: 'none',
      highlightedRows: 0,
      showAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Tile the first row',
      narration: `Tile 1 full row across the top: it takes ${sol.cols} ${sqWord} to reach the right edge.`,
      equationDisplay: `1 row = ${sol.cols} ${sol.cols === 1 ? 'sq unit' : 'sq units'}`,
      highlightMode: 'rows',
      highlightedRows: 1,
      showAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Repeat for all rows',
      narration: `Fill all ${sol.rows} ${rowWord} with ${sol.cols} ${sol.cols === 1 ? 'square' : 'squares'} each: ${sol.repeatedAddition}.`,
      equationDisplay: `${sol.rows} × ${sol.cols} = ?`,
      highlightMode: 'all',
      highlightedRows: sol.rows,
      showAnswer: false,
    },
    {
      stepNumber: 4,
      title: 'Multiply side lengths for area',
      narration: `Instead of counting one square at a time, multiply the side lengths: ${sol.rows} × ${sol.cols} = ${sol.area} ${areaSqWord}!`,
      equationDisplay: `${sol.equation} ${sol.area === 1 ? 'sq unit' : 'sq units'}`,
      highlightMode: 'all',
      highlightedRows: sol.rows,
      showAnswer: true,
    },
  ];
}

export function buildDistributiveDemoSteps(sol: DistributiveSolution): AreaDemoStep[] {
  return [
    {
      stepNumber: 1,
      title: 'Start with the full rectangle',
      narration: `We want the area of ${withIndefiniteArticle(sol.rows)} ${sol.rows} × ${sol.cols} rectangle. Let's split the ${sol.cols} columns into easier friendly parts!`,
      equationDisplay: `${sol.rows} × ${sol.cols} = ?`,
      highlightMode: 'none',
      showAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Split the columns into two parts',
      narration: `Draw a cut line to break ${sol.cols} into ${sol.leftCols} + ${sol.rightCols}. Now we have ${sol.splitExpression}.`,
      equationDisplay: sol.splitExpression,
      highlightMode: 'left',
      showAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Find each smaller rectangle',
      narration: `Left part: ${sol.rows} × ${sol.leftCols} = ${sol.leftArea} sq units. Right part: ${sol.rows} × ${sol.rightCols} = ${sol.rightArea} sq units.`,
      equationDisplay: `(${sol.rows} × ${sol.leftCols}) + (${sol.rows} × ${sol.rightCols}) = ${sol.leftArea} + ${sol.rightArea}`,
      highlightMode: 'both-parts',
      showAnswer: false,
    },
    {
      stepNumber: 4,
      title: 'Add the two parts together',
      narration: `Combine both areas: ${sol.leftArea} + ${sol.rightArea} = ${sol.totalArea} square units! Breaking apart never changes the total area.`,
      equationDisplay: sol.fullEquation,
      highlightMode: 'both-parts',
      showAnswer: true,
    },
  ];
}

export function buildCompositeDemoSteps(sol: CompositeLShapeSolution): AreaDemoStep[] {
  const h = sol.horizontal;
  const v = sol.vertical;
  return [
    {
      stepNumber: 1,
      title: 'Inspect the L-shaped figure',
      narration: `This figure isn't one single rectangle, so we can cut it into two smaller rectangles whose areas we know how to multiply.`,
      equationDisplay: `Outer ${sol.outerRows} × ${sol.outerCols} (cut ${sol.cutRows} × ${sol.cutCols})`,
      highlightMode: 'none',
      cutMode: 'horizontal',
      showAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Try a horizontal cut',
      narration: `Cut across horizontally! Top Rect is ${h.rectA.rows} × ${h.rectA.cols} = ${h.rectA.area}. Bottom Rect is ${h.rectB.rows} × ${h.rectB.cols} = ${h.rectB.area}.`,
      equationDisplay: `${h.rectA.area} + ${h.rectB.area} = ${h.sumArea}`,
      highlightMode: 'cut-h',
      cutMode: 'horizontal',
      showAnswer: true,
    },
    {
      stepNumber: 3,
      title: 'Check with a vertical cut',
      narration: `Now cut vertically instead! Left Rect is ${v.rectA.rows} × ${v.rectA.cols} = ${v.rectA.area}. Right Rect is ${v.rectB.rows} × ${v.rectB.cols} = ${v.rectB.area}.`,
      equationDisplay: `${v.rectA.area} + ${v.rectB.area} = ${v.sumArea}`,
      highlightMode: 'cut-v',
      cutMode: 'vertical',
      showAnswer: true,
    },
    {
      stepNumber: 4,
      title: 'Either cut gives the same area!',
      narration: `Both ways match: ${h.sumArea} square units = ${v.sumArea} square units. You can also check by subtracting the missing corner: ${sol.boundingArea} − ${sol.cutoutArea} = ${sol.totalArea}.`,
      equationDisplay: `Total Area = ${sol.totalArea} sq units`,
      highlightMode: 'cut-h',
      cutMode: 'horizontal',
      showAnswer: true,
    },
  ];
}

export function getTilingFeedback(rawAnswer: string, rows: number, cols: number): AreaDiagnosticFeedback {
  const sol = solveTilingArea(rows, cols);
  const trimmed = rawAnswer.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Please enter a whole number of square units.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);

  if (guess === sol.area) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${sol.rows} rows of ${sol.cols} unit squares cover ${sol.area} square units.`,
    };
  }

  if (guess === sol.perimeter) {
    return {
      ok: false,
      kind: 'perimeter-trap',
      message: `${guess} is the perimeter (distance around the outside edges: ${sol.rows} + ${sol.cols} + ${sol.rows} + ${sol.cols}). Area counts the square units INSIDE: multiply ${sol.rows} × ${sol.cols}.`,
    };
  }

  if (guess === sol.sumTrap) {
    return {
      ok: false,
      kind: 'addition-trap',
      message: `Watch out — you added the side lengths (${sol.rows} + ${sol.cols} = ${sol.sumTrap}) instead of multiplying! There are ${sol.rows} rows with ${sol.cols} squares in each row.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. Multiply ${sol.rows} rows × ${sol.cols} columns (or skip-count by ${sol.cols}, ${sol.rows} times).`,
  };
}

export function getDistributiveFeedback(
  rawAnswer: string,
  rows: number,
  cols: number,
  splitCol: number
): AreaDiagnosticFeedback {
  const sol = solveDistributiveArea(rows, cols, splitCol);
  const trimmed = rawAnswer.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Please enter a whole number for the area.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);

  if (guess === sol.totalArea) {
    return {
      ok: true,
      kind: 'correct',
      message: `Awesome! (${sol.rows} × ${sol.leftCols}) + (${sol.rows} × ${sol.rightCols}) = ${sol.leftArea} + ${sol.rightArea} = ${sol.totalArea} sq units.`,
    };
  }

  if (guess === sol.leftArea || guess === sol.rightArea) {
    const otherCols = guess === sol.leftArea ? sol.rightCols : sol.leftCols;
    return {
      ok: false,
      kind: 'single-part-trap',
      message: `${guess} is only ONE part of the split rectangle! Remember to also find (${sol.rows} × ${otherCols}) and add both parts together.`,
    };
  }

  if (guess === sol.perimeter) {
    return {
      ok: false,
      kind: 'perimeter-trap',
      message: `${guess} is the perimeter around the outside edges! For area, compute and add the two shaded inside parts: (${sol.rows} × ${sol.leftCols}) + (${sol.rows} × ${sol.rightCols}).`,
    };
  }

  if (guess === sol.rows + sol.cols) {
    return {
      ok: false,
      kind: 'addition-trap',
      message: `Don't add ${sol.rows} + ${sol.cols}! Multiply ${sol.rows} × ${sol.leftCols} and ${sol.rows} × ${sol.rightCols}, then add those two areas.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Check both parts: (${sol.rows} × ${sol.leftCols}) + (${sol.rows} × ${sol.rightCols}). Multiply each part first, then add them together.`,
  };
}

export function getCompositeFeedback(
  rawAnswer: string,
  sol: CompositeLShapeSolution
): AreaDiagnosticFeedback {
  const trimmed = rawAnswer.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Please enter a whole number for the total L-shape area.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);

  if (guess === sol.totalArea) {
    return {
      ok: true,
      kind: 'correct',
      message: `Nailed it! Both rectangles add up to ${sol.totalArea} square units.`,
    };
  }

  if (guess === sol.boundingArea + sol.cutoutArea) {
    return {
      ok: false,
      kind: 'cutout-add-trap',
      message: `Careful — you added the missing corner instead of splitting the L-shape! The outer ${sol.outerRows} × ${sol.outerCols} box is ${sol.boundingArea}, and ${withIndefiniteArticle(sol.cutRows)} ${sol.cutRows} × ${sol.cutCols} corner is missing.`,
    };
  }

  if (guess === sol.boundingArea) {
    return {
      ok: false,
      kind: 'cutout-add-trap',
      message: `${sol.boundingArea} is the full ${sol.outerRows} × ${sol.outerCols} rectangle BEFORE the ${sol.cutRows} × ${sol.cutCols} corner was cut out. Split the L-shape into two rectangles and add them!`,
    };
  }

  const parts = [
    sol.horizontal.rectA.area,
    sol.horizontal.rectB.area,
    sol.vertical.rectA.area,
    sol.vertical.rectB.area,
  ];
  if (parts.includes(guess)) {
    return {
      ok: false,
      kind: 'single-part-trap',
      message: `${guess} is the area of just ONE of the two split rectangles! Be sure to add BOTH rectangles together.`,
    };
  }

  if (guess === 2 * (sol.outerRows + sol.outerCols)) {
    return {
      ok: false,
      kind: 'perimeter-trap',
      message: `${guess} is the perimeter around the outside! Area counts the square units inside both rectangles.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Split the L-shape into two rectangles: for example, (${sol.horizontal.rectA.rows} × ${sol.horizontal.rectA.cols}) + (${sol.horizontal.rectB.rows} × ${sol.horizontal.rectB.cols}).`,
  };
}

export type G3Unit2SprintProblem =
  | {
      kind: 'tiling';
      key: string;
      rows: number;
      cols: number;
      answer: number;
      prompt: string;
    }
  | {
      kind: 'distributive';
      key: string;
      rows: number;
      cols: number;
      splitCol: number;
      answer: number;
      prompt: string;
    }
  | {
      kind: 'composite';
      key: string;
      outerRows: number;
      outerCols: number;
      cutRows: number;
      cutCols: number;
      cutMode: CompositeCutMode;
      answer: number;
      prompt: string;
    };

export type G3Unit2SprintFilter = 'all' | G3Unit2Tab;

export function generateG3Unit2SprintProblem(
  filter: G3Unit2SprintFilter = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G3Unit2SprintProblem {
  const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;

  const buildOne = (bump: number): G3Unit2SprintProblem => {
    const kind: G3Unit2Tab =
      filter === 'all'
        ? (['tiling', 'distributive', 'composite'] as const)[(randInt(0, 2) + bump) % 3]
        : filter;

    if (kind === 'tiling') {
      const rows = randInt(2, 9);
      const rawCols = randInt(2, 9);
      const cols = bump === 0 ? rawCols : ((rawCols - 2 + bump) % 8) + 2;
      const sol = solveTilingArea(rows, cols);
      return {
        kind: 'tiling',
        key: `tiling-${sol.rows}x${sol.cols}`,
        rows: sol.rows,
        cols: sol.cols,
        answer: sol.area,
        prompt: `Find the area of ${withIndefiniteArticle(sol.rows)} ${sol.rows} × ${sol.cols} rectangle in square units.`,
      };
    }

    if (kind === 'distributive') {
      const rows = randInt(3, 9);
      const rawCols = randInt(4, 9);
      const cols = bump === 0 ? rawCols : ((rawCols - 4 + bump) % 6) + 4;
      const rawSplit = randInt(2, cols - 1);
      const splitCol = bump === 0 ? rawSplit : ((rawSplit - 1 + bump) % (cols - 1)) + 1;
      const sol = solveDistributiveArea(rows, cols, splitCol);
      return {
        kind: 'distributive',
        key: `dist-${sol.rows}x${sol.cols}-${sol.splitCol}`,
        rows: sol.rows,
        cols: sol.cols,
        splitCol: sol.splitCol,
        answer: sol.totalArea,
        prompt: `Use the split ${sol.rows} × (${sol.leftCols} + ${sol.rightCols}) to find the total area.`,
      };
    }

    const outerRows = randInt(5, 9);
    const rawOuterCols = randInt(5, 9);
    const outerCols = bump === 0 ? rawOuterCols : ((rawOuterCols - 5 + bump) % 5) + 5;
    const cutRows = randInt(1, outerRows - 2);
    const cutCols = randInt(1, outerCols - 2);
    const sol = solveCompositeLShape(outerRows, outerCols, cutRows, cutCols);
    const cutMode: CompositeCutMode =
      (randInt(0, 1) + bump) % 2 === 0 ? 'horizontal' : 'vertical';

    return {
      kind: 'composite',
      key: `comp-${sol.outerRows}x${sol.outerCols}-${sol.cutRows}x${sol.cutCols}-${cutMode}`,
      outerRows: sol.outerRows,
      outerCols: sol.outerCols,
      cutRows: sol.cutRows,
      cutCols: sol.cutCols,
      cutMode,
      answer: sol.totalArea,
      prompt: 'Split the L-shaped figure into two rectangles and find the total area in square units.',
    };
  };

  let candidate = buildOne(0);
  for (let attempt = 1; attempt <= 12 && prevKey !== undefined && candidate.key === prevKey; attempt += 1) {
    candidate = buildOne(attempt > 8 ? attempt - 8 : 0);
  }
  return candidate;
}
