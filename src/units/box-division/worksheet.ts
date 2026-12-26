import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { formatInt, generateRandomDivisionProblem, solveBoxDivision } from '../../math/boxDivision.ts';

export function buildBoxDivisionWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const seenPrompts = new Set<string>();

  const specs: Array<{ digits: '3' | '4'; remainderMode: 'exact' | 'remainders' }> = [
    { digits: '3', remainderMode: 'exact' },
    { digits: '3', remainderMode: 'exact' },
    { digits: '3', remainderMode: 'remainders' },
    { digits: '4', remainderMode: 'exact' },
    { digits: '4', remainderMode: 'exact' },
    { digits: '4', remainderMode: 'remainders' },
  ];
  const fallbacks: Array<{ dividend: number; divisor: number }> = [
    { dividend: 768, divisor: 24 },
    { dividend: 648, divisor: 18 },
    { dividend: 857, divisor: 32 },
    { dividend: 3264, divisor: 32 },
    { dividend: 2592, divisor: 24 },
    { dividend: 4735, divisor: 18 },
  ];

  const boxStems = [
    (d: string, b: number) => `Divide using Box Division: ${d} ÷ ${b}`,
    (d: string, b: number) => `Find the quotient with Box Division: ${d} ÷ ${b}`,
    (d: string, b: number) => `Use a place-value box grid to divide ${d} ÷ ${b}`,
    (d: string, b: number) => `Solve with partial-quotient boxes: ${d} ÷ ${b}`,
    (d: string, b: number) => `Split into place-value boxes and divide ${d} ÷ ${b}`,
    (d: string, b: number) => `Complete the Box Division steps for ${d} ÷ ${b}`,
  ];

  specs.forEach((spec, idx) => {
    const makePrompt = boxStems[idx % boxStems.length];
    let prob = fallbacks[idx];
    let prompt = makePrompt(formatInt(prob.dividend), prob.divisor);
    for (let attempt = 0; attempt < 50; attempt++) {
      const cand = generateRandomDivisionProblem(spec);
      const candPrompt = makePrompt(formatInt(cand.dividend), cand.divisor);
      if (!seenPrompts.has(candPrompt)) {
        prob = cand;
        prompt = candPrompt;
        break;
      }
    }

    seenPrompts.add(prompt);
    const sol = solveBoxDivision(prob.dividend, prob.divisor);
    const ans = sol.answerLabel;
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: ans,
      stepsSummary: `${sol.expandedSumLabel} (Check: ${sol.multiplicationCheck})`,
      visual: {
        kind: 'box-division',
        dividend: prob.dividend,
        divisor: prob.divisor,
        digits: sol.digits,
        digitParts: String(prob.dividend).split('').map(Number),
      },
    });
  });

  return {
    title: 'Box Division Practice',
    subtitle: 'Unit 4 · Elementary Math · Grade 5 (5.NBT.B.6)',
    directions:
      'For each place-value box: Divide, Multiply, Subtract, Check that remainder < divisor, and Bring Up to the next box. Write any final remainder as a fraction over the divisor (quotient r/d).',
    columns: 2,
    problems,
  };
}
