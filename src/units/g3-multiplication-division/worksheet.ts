import type {
  WorksheetProblem,
  WorksheetSpec,
  WorksheetVisual,
} from '../../components/worksheet/types.ts';
import {
  SHARE_GROUP_THEME_LIST,
  buildDivisionInterpretation,
  buildFactFamily,
  buildUnknownFactorProblem,
  type UnknownRole,
} from '../../math/g3MultiplicationDivision.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

type Blueprint =
  | { variant: 'fact-triangle'; unknown: UnknownRole }
  | { variant: 'equal-share' }
  | { variant: 'equal-group' }
  | { variant: 'unknown-factor'; unknown: 'factorA' | 'factorB' };

const BLUEPRINTS: readonly Blueprint[] = [
  { variant: 'fact-triangle', unknown: 'product' },
  { variant: 'equal-share' },
  { variant: 'equal-group' },
  { variant: 'unknown-factor', unknown: 'factorA' },
  { variant: 'unknown-factor', unknown: 'factorB' },
  { variant: 'fact-triangle', unknown: 'factorB' },
];

export function buildG3MultiplicationDivisionWorksheet(): WorksheetSpec {
  const usedPairs = new Set<string>();
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < BLUEPRINTS.length; i++) {
    const bp = BLUEPRINTS[i];
    let factorA = 3;
    let factorB = 4;

    for (let attempt = 0; attempt < 60; attempt++) {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      // Avoid square facts on non-square-friendly prompts except optional last fact triangle
      if (bp.variant !== 'fact-triangle' && a === b) continue;
      const key = `${bp.variant}:${a}x${b}`;
      const pairKey = `${Math.min(a, b)}x${Math.max(a, b)}`;
      if (usedPairs.has(key) || usedPairs.has(pairKey)) continue;
      usedPairs.add(key);
      usedPairs.add(pairKey);
      factorA = a;
      factorB = b;
      break;
    }

    const product = factorA * factorB;
    const theme = SHARE_GROUP_THEME_LIST[randInt(0, SHARE_GROUP_THEME_LIST.length - 1)];

    if (bp.variant === 'fact-triangle') {
      const ff = buildFactFamily(factorA, factorB);
      const missingText =
        bp.unknown === 'product'
          ? `Find the missing product at the top of the triangle (${factorA} and ${factorB}), then write the fact family.`
          : `Find the missing factor in the triangle (${product} at the top, ${factorA} on the left), then write the fact family.`;

      const visual: WorksheetVisual = {
        kind: 'g3-multiplication-division',
        variant: 'fact-triangle',
        factorA: ff.factorA,
        factorB: ff.factorB,
        product: ff.product,
        unknown: bp.unknown,
      };

      const missingVal = bp.unknown === 'product' ? ff.product : ff.factorB;
      problems.push({
        id: i + 1,
        prompt: missingText,
        answer: `${missingVal}; ${ff.uniqueEquations.map((eq) => eq.text).join(', ')}`,
        stepsSummary: ff.isSquare
          ? `${ff.factorA} × ${ff.factorA} = ${ff.product} and ${ff.product} ÷ ${ff.factorA} = ${ff.factorA} (square fact).`
          : `Bottom corners multiply to the top (${ff.factorA} × ${ff.factorB} = ${ff.product}). Divide from the top to get each factor.`,
        visual,
      });
      continue;
    }

    if (bp.variant === 'equal-share') {
      const interp = buildDivisionInterpretation(product, factorA, 'share', theme.id);
      const visual: WorksheetVisual = {
        kind: 'g3-multiplication-division',
        variant: 'equal-share',
        factorA,
        factorB,
        product,
        unknown: 'factorB',
        itemLabel: theme.plural,
      };

      problems.push({
        id: i + 1,
        prompt: `Equal Sharing: ${interp.questionPrompt} Write a division equation.`,
        answer: `${interp.equation} (${factorB} ${theme.plural} in each ${theme.containerSingular})`,
        stepsSummary: `Share ${product} evenly into ${factorA} ${theme.containerPlural}. Think ${factorA} × ? = ${product} → ${factorA} × ${factorB} = ${product}.`,
        visual,
      });
      continue;
    }

    if (bp.variant === 'equal-group') {
      const interp = buildDivisionInterpretation(product, factorB, 'group', theme.id);
      const visual: WorksheetVisual = {
        kind: 'g3-multiplication-division',
        variant: 'equal-group',
        factorA,
        factorB,
        product,
        unknown: 'factorA',
        itemLabel: theme.plural,
      };

      problems.push({
        id: i + 1,
        prompt: `Equal Grouping: ${interp.questionPrompt} Write a division equation.`,
        answer: `${interp.equation} (${factorA} ${theme.containerPlural})`,
        stepsSummary: `Pack ${factorB} ${theme.plural} per ${theme.containerSingular} until you reach ${product}. Think ? × ${factorB} = ${product} → ${factorA} × ${factorB} = ${product}.`,
        visual,
      });
      continue;
    }

    // unknown-factor
    const uf = buildUnknownFactorProblem(factorA, factorB, bp.unknown);
    const visual: WorksheetVisual = {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: uf.factorA,
      factorB: uf.factorB,
      product: uf.product,
      unknown: bp.unknown,
    };

    problems.push({
      id: i + 1,
      prompt: `Solve using multiplication and division: ${uf.divisionEquation} (Think: ${uf.multiplicationEquation})`,
      answer: `${uf.answer} (${uf.completedMultiplication})`,
      stepsSummary: `Skip-count by ${uf.knownFactor}: ${uf.skipCounts.join(', ')}. Since ${uf.completedMultiplication}, ${uf.completedDivision}.`,
      visual,
    });
  }

  return {
    title: 'Relating Multiplication & Division',
    subtitle: 'Grade 3 · Unit 4 · 3.OA.A–C',
    directions:
      'Use Fact Triangles, Equal Sharing, Equal Grouping, and "Think Multiplication" to connect multiplication and division facts.',
    columns: 2,
    problems,
  };
}
