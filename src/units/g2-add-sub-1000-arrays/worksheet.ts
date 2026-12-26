import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import {
  analyzeOddEven,
  solveArray25,
  solveG2AddSub1000,
  type AddSub1000Op,
} from '../../math/g2AddSub1000Arrays.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG2AddSub1000ArraysWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();

  // 3 Add/Sub within 1,000 problems using K2 base-ten-chart (hideTotal: true)
  const ops: AddSub1000Op[] = ['add', 'sub', 'add'];
  for (const op of ops) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const a = op === 'add' ? randInt(135, 540) : randInt(410, 890);
      const b = op === 'add' ? randInt(125, Math.min(420, 999 - a)) : randInt(125, a - 45);
      const sym = op === 'add' ? '+' : '−';
      const prompt =
        op === 'add'
          ? `Model ${a} with base-ten blocks and add ${b}: ${a} ${sym} ${b} = ?`
          : `Start with ${a} in the base-ten chart and subtract ${b}: ${a} ${sym} ${b} = ?`;
      if (usedPrompts.has(prompt)) continue;
      usedPrompts.add(prompt);

      const sol = solveG2AddSub1000(op, a, b);
      const visual: WorksheetVisual = {
        kind: 'g3-add-sub-1000',
        variant: op === 'add' ? 'add' : 'sub',
        a,
        b,
      };
      problems.push({
        id: problems.length + 1,
        prompt,
        answer: String(sol.result),
        stepsSummary: `${sol.equationLabel}. ${sol.steps.map((s) => s.title).join(' → ')}.`,
        visual,
      });
      break;
    }
  }

  // 2 Odd/Even problems using K2 ten-frame (20-frame, hideCount: true)
  for (let i = 0; i < 2; i++) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const n = i === 0 ? randInt(3, 9) * 2 : randInt(3, 9) * 2 + 1;
      const analysis = analyzeOddEven(n);
      const prompt = `Count the ${n} counters in pairs on the 20-frame. Is ${n} Even or Odd?`;
      if (usedPrompts.has(prompt)) continue;
      usedPrompts.add(prompt);

      const visual: WorksheetVisual = {
        kind: 'ten-frame',
        frameSize: 20,
        filledA: n,
        hideCount: true,
      };
      problems.push({
        id: problems.length + 1,
        prompt,
        answer: analysis.isEven ? 'Even' : 'Odd',
        stepsSummary: analysis.explanation,
        visual,
      });
      break;
    }
  }

  // 2 Array repeated-addition problems using K2 open-number-line (hideEnd: true)
  for (let i = 0; i < 2; i++) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const rows = randInt(2, 5);
      const cols = randInt(2, 5);
      const sol = solveArray25(rows, cols);
      const prompt =
        i === 0
          ? `An array has ${rows} ${rows === 1 ? 'row' : 'rows'} with ${cols} tiles in each row. Follow the repeated addition jumps to find the total.`
          : `This array has ${rows} ${rows === 1 ? 'row' : 'rows'} with ${cols} tiles in each row. Skip-count on the number line to find the total.`;
      if (usedPrompts.has(prompt)) continue;
      usedPrompts.add(prompt);

      const visual: WorksheetVisual = {
        kind: 'open-number-line',
        min: 0,
        max: 25,
        start: 0,
        jumps: Array.from({ length: rows }, () => cols),
        hideEnd: true,
      };
      problems.push({
        id: problems.length + 1,
        prompt,
        answer: String(sol.total),
        stepsSummary: sol.narration,
        visual,
      });
      break;
    }
  }

  return {
    title: 'Add & Subtract Within 1,000, Odd/Even & Arrays',
    subtitle: 'Grade 2 · Unit 7 · 2.NBT.B.7–9, 2.OA.C.3–4',
    directions:
      'Use base-ten place value to add or subtract within 1,000, pair counters in the 20-frame to test even or odd, and skip-count equal rows on the number line.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
