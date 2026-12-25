import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import {
  decomposeTwoDigit,
  formatG1PlaceUnit,
  getChart120Neighbor,
  type Chart120Move,
} from '../../math/g1NumbersTo99.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG1NumbersTo99Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();

  // 4 Base-ten tens & ones problems (multiples of 10, teen numbers, and 2-digit values)
  for (let i = 0; i < 4; i++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const tens = i === 1 ? 1 : randInt(2, 9);
      const ones = i === 0 ? 0 : randInt(1, 9);
      const n = tens * 10 + ones;
      const dec = decomposeTwoDigit(n);
      const prompt = `Count the ${formatG1PlaceUnit(dec.tens, 'ten')} and ${formatG1PlaceUnit(
        dec.ones,
        'one'
      )}. Write the 2-digit number.`;
      if (usedPrompts.has(prompt)) continue;
      usedPrompts.add(prompt);

      const visual: K2WorksheetVisual = {
        kind: 'base-ten-chart',
        hundreds: 0,
        tens: dec.tens,
        ones: dec.ones,
        showValueBoxes: true,
        hideTotal: true,
      };

      problems.push({
        id: problems.length + 1,
        prompt,
        answer: String(n),
        stepsSummary: `${dec.expandedForm} = ${n} (${dec.wordForm}).`,
        visual,
      });
      break;
    }
  }

  // 4 120-chart / open-number-line counting & +1/+10/-10 jump problems (non-spoiling hideEnd: true)
  const moveConfigs: ReadonlyArray<{ move: Chart120Move; minStart: number; maxStart: number }> = [
    { move: '+1', minStart: 79, maxStart: 109 },
    { move: '+10', minStart: 42, maxStart: 105 },
    { move: '+10', minStart: 25, maxStart: 88 },
    { move: '-10', minStart: 45, maxStart: 118 },
  ];

  for (const cfg of moveConfigs) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const from = randInt(cfg.minStart, cfg.maxStart);
      const res = getChart120Neighbor(from, cfg.move);
      if (!res.valid || res.to === null) continue;
      const delta = cfg.move === '+1' ? 1 : cfg.move === '-1' ? -1 : cfg.move === '+10' ? 10 : -10;
      const prompt = `Start at ${from} and jump ${cfg.move} on the number line. What number do you land on?`;
      if (usedPrompts.has(prompt)) continue;
      usedPrompts.add(prompt);

      const visual: K2WorksheetVisual = {
        kind: 'open-number-line',
        min: 0,
        max: 120,
        start: from,
        jumps: [delta],
        hideEnd: true,
      };

      problems.push({
        id: problems.length + 1,
        prompt,
        answer: String(res.to),
        stepsSummary: `Start at ${from} and jump ${cfg.move} on the number line to land on ${res.to}.`,
        visual,
      });
      break;
    }
  }

  return {
    title: 'Numbers to 99 & 120-Chart Place Value',
    subtitle: 'Grade 1 · Unit 4 · 1.NBT.A.1, 1.NBT.B.2–3',
    directions:
      'Count the tens rods and ones cubes in each place-value chart, or follow the jump on each open number line to find the landing number.',
    columns: 2,
    problems,
  };
}
