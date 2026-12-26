import type { ExitTicketQuestion, ExitTicketTopic, SingleExitTicketTopic } from './types.ts';
import { diversifyLeadingArticle, ensureAntiAdjacency, replaceWordInText } from '../antiAdjacency.ts';
import { mulberry32, shuffleInPlace } from './helpers.ts';
import { GK_UNIT_BUILDERS } from './gradeK.ts';
import { G1_UNIT_BUILDERS } from './grade1.ts';
import { G2_UNIT_BUILDERS } from './grade2.ts';
import { G3_UNIT_BUILDERS } from './grade3.ts';
import { G4_UNIT_BUILDERS } from './grade4.ts';
import { G5_UNIT_BUILDERS } from './grade5.ts';

export * from './types.ts';
export {
  EXIT_TICKET_TOPICS,
  getExitTicketTopicsForGrade,
  getDefaultTopicForGrade,
  parseExitTicketGrade,
  parseExitTicketTopic,
  parseExitTicketCount,
  parseExitTicketSeed,
  randomSeed,
} from './helpers.ts';

const UNIT_BUILDERS: Record<SingleExitTicketTopic, (rng: () => number, idx: number) => ExitTicketQuestion> = {
  ...GK_UNIT_BUILDERS,
  ...G1_UNIT_BUILDERS,
  ...G2_UNIT_BUILDERS,
  ...G3_UNIT_BUILDERS,
  ...G4_UNIT_BUILDERS,
  ...G5_UNIT_BUILDERS,
};

export function generateExitTicket(
  topic: ExitTicketTopic,
  count: number,
  seed: number
): ExitTicketQuestion[] {
  const safeCount = Number.isFinite(count) ? Math.max(1, Math.min(20, Math.floor(count))) : 5;
  const rng = mulberry32(seed);
  const results: ExitTicketQuestion[] = [];
  const usedPrompts = new Set<string>();

  const spiralOrder: SingleExitTicketTopic[] =
    topic === 'gk-mixed'
      ? ['gk-unit-1', 'gk-unit-2', 'gk-unit-3', 'gk-unit-4', 'gk-unit-5', 'gk-unit-6', 'gk-unit-7']
      : topic === 'g1-mixed'
        ? ['g1-unit-1', 'g1-unit-2', 'g1-unit-3', 'g1-unit-4', 'g1-unit-5', 'g1-unit-6', 'g1-unit-7']
        : topic === 'g2-mixed'
          ? ['g2-unit-1', 'g2-unit-2', 'g2-unit-3', 'g2-unit-4', 'g2-unit-5', 'g2-unit-6', 'g2-unit-7']
          : topic === 'g3-mixed'
            ? ['g3-unit-1', 'g3-unit-2', 'g3-unit-3', 'g3-unit-4', 'g3-unit-5', 'g3-unit-6', 'g3-unit-7']
            : topic === 'g4-mixed'
              ? ['g4-unit-1', 'g4-unit-2', 'g4-unit-3', 'g4-unit-4', 'g4-unit-5', 'g4-unit-6', 'g4-unit-7']
              : ['unit-1', 'unit-2', 'unit-3', 'unit-4', 'unit-5', 'unit-6', 'unit-7'];

  const isMixed =
    topic === 'mixed' ||
    topic === 'gk-mixed' ||
    topic === 'g1-mixed' ||
    topic === 'g2-mixed' ||
    topic === 'g3-mixed' ||
    topic === 'g4-mixed';
  if (isMixed) {
    shuffleInPlace(spiralOrder, rng);
  }

  for (let i = 0; i < safeCount; i++) {
    const unitKey: SingleExitTicketTopic = isMixed ? spiralOrder[i % spiralOrder.length] : topic;
    let q = UNIT_BUILDERS[unitKey](rng, i);
    for (let attempt = 0; attempt < 24 && usedPrompts.has(q.prompt); attempt++) {
      q = UNIT_BUILDERS[unitKey](rng, i + attempt + 1);
    }
    usedPrompts.add(q.prompt);
    results.push(q);
  }

  return ensureAntiAdjacency(results, {
    allowReorder: true,
    getText: (q) => q.prompt,
    getExtraNamesText: (q) => q.hint,
    renameCharacter: (q, fromName, toName) => ({
      ...q,
      prompt: replaceWordInText(q.prompt, fromName, toName),
      hint: replaceWordInText(q.hint, fromName, toName),
      checkAnswer: (raw: string) => {
        const res = q.checkAnswer(raw);
        return {
          ...res,
          feedback: replaceWordInText(res.feedback, fromName, toName),
        };
      },
    }),
    diversifyOpener: (q, leadingNoun) => ({
      ...q,
      prompt: diversifyLeadingArticle(q.prompt, leadingNoun),
    }),
  });
}
