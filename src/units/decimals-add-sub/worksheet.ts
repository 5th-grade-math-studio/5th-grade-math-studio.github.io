import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { solveDecimalAddSub, validateAddSub, type AddSubOp } from '../../math/decimalsAddSub.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeDecimal(maxWhole: number, places: 1 | 2 | 3): string {
  const whole = randInt(0, maxWhole);
  let frac = randInt(1, 10 ** places - 1);
  if (frac % 10 === 0) frac += 1;
  return `${whole}.${String(frac).padStart(places, '0')}`;
}

export function buildDecimalsAddSubWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  const problems: WorksheetProblem[] = [];

  // 8 freshly randomized problems (4 add, 4 sub, including ragged decimals & regrouping)
  const ops: AddSubOp[] = ['add', 'sub', 'add', 'sub', 'add', 'sub', 'add', 'sub'];

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    let chosen: { a: string; b: string } | null = null;

    for (let attempt = 0; attempt < 80; attempt++) {
      const placesA: 1 | 2 | 3 = pick([1, 2, 2, 3]);
      const placesB: 1 | 2 | 3 = attempt % 2 === 0 ? (placesA === 1 ? 2 : 1) : placesA;
      let a = makeDecimal(14, placesA);
      let b = makeDecimal(14, placesB);

      // Include occasional borrow-across-zero style subtraction (e.g. 5.00 - 1.37)
      if (op === 'sub' && attempt % 4 === 1) {
        const w = randInt(3, 12);
        a = `${w}.00`;
        b = makeDecimal(w - 1, 2);
      }

      if (!validateAddSub(a, b, op).valid) {
        if (op === 'sub' && validateAddSub(b, a, op).valid) {
          [a, b] = [b, a];
        } else {
          continue;
        }
      }

      if (op === 'sub' && a === b) continue;
      const key = `${op}|${a}|${b}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      chosen = { a, b };
      break;
    }

    const finalA = chosen?.a ?? (op === 'add' ? '3.4' : '4.5');
    const finalB = chosen?.b ?? (op === 'add' ? '1.28' : '1.28');
    const sol = solveDecimalAddSub(finalA, finalB, op);
    const opSym = op === 'add' ? '+' : '−';
    const cols = Math.max(sol.aAligned.length, sol.bAligned.length, sol.resultStr.length);
    const stepNotes = sol.steps.map((s) => `${s.label}: ${s.expectedDigit}`).join(' · ');

    problems.push({
      id: i + 1,
      prompt: `Find ${sol.aRaw} ${opSym} ${sol.bRaw}.`,
      answer: sol.resultCompact,
      stepsSummary: `${sol.isRagged ? `Annex zeros (${sol.aAligned} ${opSym} ${sol.bAligned}). ` : ''}${stepNotes} → ${sol.resultCompact}.`,
      visual: {
        kind: 'decimals-add-sub',
        aAligned: sol.aAligned,
        bAligned: sol.bAligned,
        op,
        cols,
      },
    });
  }

  return {
    title: 'Add & Subtract Decimals',
    subtitle: 'Unit 5 · 5.NBT.B.7',
    directions:
      'Line up the decimal points, annex trailing zeros when needed, and solve from right to left. Show any carrying or regrouping above the top digits.',
    columns: 2,
    problems,
  };
}
