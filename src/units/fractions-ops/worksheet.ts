import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { gcd, type Fraction } from '../../math/fractions.ts';
import {
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
} from '../../math/fractionsOps.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function buildFractionsOpsWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const seenPrompts = new Set<string>();

  // 2 freshly randomized Area Multiplication problems (proper fractions so denA x denB grid aligns cleanly)
  const areaFallbacks: Array<[Fraction, Fraction]> = [
    [{ num: 2, den: 3 }, { num: 3, den: 4 }],
    [{ num: 1, den: 2 }, { num: 2, den: 5 }],
  ];
  for (let i = 0; i < 2; i++) {
    let chosenA: Fraction = areaFallbacks[i][0];
    let chosenB: Fraction = areaFallbacks[i][1];
    let chosenSol = solveAreaFractionMultiply(chosenA, chosenB);
    let chosenPrompt = `Shade the overlap grid to multiply: ${chosenSol.aLabel} × ${chosenSol.bLabel}`;

    for (let attempt = 0; attempt < 60; attempt++) {
      const denA = randInt(2, 5);
      const denB = randInt(2, 5);
      const numA = randInt(1, denA - 1);
      const numB = randInt(1, denB - 1);
      if (gcd(numA, denA) !== 1 || gcd(numB, denB) !== 1) continue;
      const a: Fraction = { num: numA, den: denA };
      const b: Fraction = { num: numB, den: denB };
      const sol = solveAreaFractionMultiply(a, b);
      const prompt = `Shade the overlap grid to multiply: ${sol.aLabel} × ${sol.bLabel}`;
      if (!seenPrompts.has(prompt)) {
        chosenA = a;
        chosenB = b;
        chosenSol = sol;
        chosenPrompt = prompt;
        break;
      }
    }

    seenPrompts.add(chosenPrompt);
    problems.push({
      id: problems.length + 1,
      prompt: chosenPrompt,
      answer: chosenSol.mixedLabel,
      stepsSummary: chosenSol.narration,
      visual: {
        kind: 'fractions-ops',
        variant: 'area',
        numA: chosenA.num,
        denA: chosenA.den,
        numB: chosenB.num,
        denB: chosenB.den,
        label: `${chosenSol.aLabel} × ${chosenSol.bLabel}`,
      },
    });
  }

  // 2 freshly randomized Scaling comparison problems (one < 1, one > 1 or = 1)
  const starts = ['5', '6', '8', '9', '10', '12', '4.5', '7.5'] as const;
  const scalingFallbacks: Array<[string, Fraction]> = [
    ['8', { num: 3, den: 4 }],
    ['6', { num: 5, den: 3 }],
  ];
  for (let i = 0; i < 2; i++) {
    let chosenStart: string = scalingFallbacks[i][0];
    let chosenFactor: Fraction = scalingFallbacks[i][1];
    let chosenSol = solveScaling(chosenStart, chosenFactor);
    let chosenPrompt = `Compare without multiplying: ${chosenStart} × ${chosenSol.factorLabel}  ○  ${chosenStart}`;

    for (let attempt = 0; attempt < 60; attempt++) {
      const candStart = pickRandom(starts);
      const den = randInt(2, 6);
      const num =
        i === 0
          ? randInt(1, den - 1) // < 1
          : attempt % 3 === 0
            ? den // = 1
            : randInt(den + 1, den + 4); // > 1
      const factor: Fraction = { num, den };
      const sol = solveScaling(candStart, factor);
      const prompt = `Compare without multiplying: ${candStart} × ${sol.factorLabel}  ○  ${candStart}`;
      if (!seenPrompts.has(prompt)) {
        chosenStart = candStart;
        chosenFactor = factor;
        chosenSol = sol;
        chosenPrompt = prompt;
        break;
      }
    }

    seenPrompts.add(chosenPrompt);
    const symbol = chosenSol.relation === 'less' ? '<' : chosenSol.relation === 'greater' ? '>' : '=';
    problems.push({
      id: problems.length + 1,
      prompt: chosenPrompt,
      answer: `${symbol} (${chosenSol.relation === 'less' ? 'Less than' : chosenSol.relation === 'greater' ? 'Greater than' : 'Equal to'})`,
      stepsSummary: chosenSol.explanation,
      visual: {
        kind: 'fractions-ops',
        variant: 'scaling',
        numA: chosenFactor.num,
        denA: chosenFactor.den,
        numB: 1,
        denB: 1,
        label: chosenStart,
      },
    });
  }

  // 2 freshly randomized Unit Fraction Division problems (one whole ÷ unit, one unit ÷ whole)
  for (let i = 0; i < 2; i++) {
    const kind: 'whole-by-unit' | 'unit-by-whole' = i === 0 ? 'whole-by-unit' : 'unit-by-whole';
    let whole = 3;
    let unitDen = 4;
    let exprLabel = kind === 'whole-by-unit' ? `${whole} ÷ 1/${unitDen}` : `1/${unitDen} ÷ ${whole}`;
    let chosenPrompt = `Use the fraction bar model to find ${exprLabel} = ___`;

    for (let attempt = 0; attempt < 50; attempt++) {
      const w = randInt(2, 5);
      const d = randInt(2, 6);
      const candExpr = kind === 'whole-by-unit' ? `${w} ÷ 1/${d}` : `1/${d} ÷ ${w}`;
      const prompt = `Use the fraction bar model to find ${candExpr} = ___`;
      if (!seenPrompts.has(prompt)) {
        whole = w;
        unitDen = d;
        exprLabel = candExpr;
        chosenPrompt = prompt;
        break;
      }
    }

    seenPrompts.add(chosenPrompt);
    const sol = solveUnitFractionDivision(kind, whole, unitDen);
    problems.push({
      id: problems.length + 1,
      prompt: chosenPrompt,
      answer: sol.answerLabel,
      stepsSummary: sol.narration,
      visual: {
        kind: 'fractions-ops',
        variant: 'unit-div',
        numA: kind === 'whole-by-unit' ? whole : 1,
        denA: kind === 'whole-by-unit' ? 1 : unitDen,
        numB: kind === 'whole-by-unit' ? 1 : whole,
        denB: kind === 'whole-by-unit' ? unitDen : 1,
        label: exprLabel,
      },
    });
  }

  return {
    title: 'Multiply & Divide Fractions Practice',
    subtitle: 'Unit 3 · Elementary Math · Grade 5 (5.NF.B.4 – 5.NF.B.7)',
    directions: 'Use area overlap grids for fraction multiplication, scaling reasoning (<, =, >), and bar splitting for unit-fraction division.',
    columns: 2,
    problems,
  };
}
