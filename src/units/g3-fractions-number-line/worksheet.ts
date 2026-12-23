import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { compareG3Fractions, type G3MaxWhole } from '../../math/g3FractionsNumberLine.ts';

function pickUnique<T>(pool: T[], count: number, keyOf: (item: T) => string, used: Set<string>): T[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked: T[] = [];
  for (const item of shuffled) {
    if (picked.length >= count) break;
    const key = keyOf(item);
    if (used.has(key)) continue;
    used.add(key);
    picked.push(item);
  }
  return picked;
}

const NL_WORKSHEET_POOL: Array<{ num: number; den: number; maxWhole: G3MaxWhole }> = [
  { num: 3, den: 4, maxWhole: 1 },
  { num: 2, den: 3, maxWhole: 1 },
  { num: 5, den: 6, maxWhole: 1 },
  { num: 5, den: 8, maxWhole: 1 },
  { num: 5, den: 4, maxWhole: 2 },
  { num: 4, den: 3, maxWhole: 2 },
  { num: 3, den: 2, maxWhole: 2 },
  { num: 7, den: 4, maxWhole: 2 },
  { num: 7, den: 3, maxWhole: 3 },
  { num: 6, den: 2, maxWhole: 3 },
];

const EQUIV_WORKSHEET_POOL: Array<{
  numA: number;
  denA: number;
  answerNum: number;
  denB: number;
  maxWhole: G3MaxWhole;
}> = [
  { numA: 1, denA: 2, answerNum: 2, denB: 4, maxWhole: 1 },
  { numA: 1, denA: 2, answerNum: 3, denB: 6, maxWhole: 1 },
  { numA: 1, denA: 2, answerNum: 4, denB: 8, maxWhole: 1 },
  { numA: 1, denA: 3, answerNum: 2, denB: 6, maxWhole: 1 },
  { numA: 2, denA: 3, answerNum: 4, denB: 6, maxWhole: 1 },
  { numA: 3, denA: 4, answerNum: 6, denB: 8, maxWhole: 1 },
  { numA: 1, denA: 1, answerNum: 4, denB: 4, maxWhole: 1 },
  { numA: 2, denA: 1, answerNum: 4, denB: 2, maxWhole: 2 },
  { numA: 2, denA: 1, answerNum: 6, denB: 3, maxWhole: 2 },
  { numA: 3, denA: 1, answerNum: 6, denB: 2, maxWhole: 3 },
];

const COMPARE_WORKSHEET_POOL: Array<{
  numA: number;
  denA: number;
  numB: number;
  denB: number;
}> = [
  { numA: 3, denA: 4, numB: 1, denB: 4 },
  { numA: 2, denA: 6, numB: 5, denB: 6 },
  { numA: 5, denA: 8, numB: 3, denB: 8 },
  { numA: 1, denA: 3, numB: 1, denB: 6 },
  { numA: 1, denA: 8, numB: 1, denB: 4 },
  { numA: 2, denA: 3, numB: 2, denB: 6 },
  { numA: 3, denA: 4, numB: 3, denB: 8 },
  { numA: 4, denA: 8, numB: 1, denB: 2 },
  { numA: 4, denA: 6, numB: 2, denB: 3 },
];

export function buildG3FractionsNumberLineWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Number Line problems
  const nlItems = pickUnique(
    NL_WORKSHEET_POOL,
    2,
    (item) => `nl-${item.num}-${item.den}-${item.maxWhole}`,
    usedKeys
  );
  nlItems.forEach((item, idx) => {
    const pointLetter = String.fromCharCode(65 + idx);
    const wholeVal = item.num / item.den;
    const wholeNote =
      item.num % item.den === 0 ? ` (or ${wholeVal} ${wholeVal === 1 ? 'whole' : 'wholes'})` : '';
    problems.push({
      id: problems.length + 1,
      prompt: `Point ${pointLetter}: Count the 1/${item.den} spaces from 0 to name the marked fraction on the 0–${item.maxWhole} number line.`,
      answer: `${item.num}/${item.den}${wholeNote}`,
      stepsSummary: `Each whole has ${item.den} equal spaces (unit 1/${item.den}). Count ${item.num} ${item.num === 1 ? 'jump' : 'jumps'} from 0 to land at ${item.num}/${item.den}.`,
      visual: {
        kind: 'g3-fractions-number-line',
        variant: 'number-line',
        numA: item.num,
        denA: item.den,
        maxWhole: item.maxWhole,
        hidePointLabel: true,
      },
    });
  });

  // 2 Equivalence & Whole-Numbers-as-Fractions strip problems
  const eqItems = pickUnique(
    EQUIV_WORKSHEET_POOL,
    2,
    (item) => `eq-${item.numA}-${item.denA}-${item.denB}`,
    usedKeys
  );
  for (const item of eqItems) {
    const baseLabel = item.denA === 1 ? `${item.numA} (${item.numA}/1)` : `${item.numA}/${item.denA}`;
    problems.push({
      id: problems.length + 1,
      prompt: `Shade the bottom strip to match the length of ${baseLabel}: ${item.numA}/${item.denA} = ?/${item.denB}`,
      answer: `${item.answerNum}/${item.denB} (missing numerator = ${item.answerNum})`,
      stepsSummary: `Line up the shaded edge vertically across ${item.maxWhole} whole${item.maxWhole === 1 ? '' : 's'}: ${item.answerNum} ${item.answerNum === 1 ? 'part' : 'parts'} of 1/${item.denB} match ${baseLabel}.`,
      visual: {
        kind: 'g3-fractions-number-line',
        variant: 'equiv-strips',
        numA: item.numA,
        denA: item.denA,
        denB: item.denB,
        maxWhole: item.maxWhole,
      },
    });
  }

  // 2 Comparison problems
  const cmpItems = pickUnique(
    COMPARE_WORKSHEET_POOL,
    2,
    (item) => `cmp-${item.numA}-${item.denA}-${item.numB}-${item.denB}`,
    usedKeys
  );
  for (const item of cmpItems) {
    const summary = compareG3Fractions(
      { num: item.numA, den: item.denA },
      { num: item.numB, den: item.denB }
    );
    problems.push({
      id: problems.length + 1,
      prompt: `Use the fraction strips to compare with <, =, or >: ${item.numA}/${item.denA} ___ ${item.numB}/${item.denB}`,
      answer: `${item.numA}/${item.denA} ${summary.symbol} ${item.numB}/${item.denB}`,
      stepsSummary: summary.explanation,
      visual: {
        kind: 'g3-fractions-number-line',
        variant: 'compare',
        numA: item.numA,
        denA: item.denA,
        numB: item.numB,
        denB: item.denB,
        maxWhole: 1,
      },
    });
  }

  return {
    title: 'Fractions on the Number Line & Equivalence',
    subtitle: 'Unit 5 · Elementary Math · Grade 3 (3.NF.A.1–3)',
    directions:
      'Count equal intervals from 0 on each number line, shade aligned fraction strips to find equivalent and whole-number fractions, and compare pairs with <, =, or >.',
    columns: 2,
    problems,
  };
}
