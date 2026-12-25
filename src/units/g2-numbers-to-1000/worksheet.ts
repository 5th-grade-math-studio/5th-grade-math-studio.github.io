import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';
import {
  buildSkipCountSequence,
  decomposeNumberTo1000,
  type SkipDirection,
  type SkipStep,
} from '../../math/g2NumbersTo1000.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG2NumbersTo1000Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();

  // 4 Base-ten place-value problems (including zero-placeholder cases)
  for (let i = 0; i < 4; i++) {
    let n = 342;
    for (let attempt = 0; attempt < 30; attempt++) {
      const h = randInt(1, 9);
      const t = i === 1 ? 0 : randInt(1, 9);
      const o = i === 2 ? 0 : randInt(1, 9);
      const candidate = h * 100 + t * 10 + o;
      const prompt = `Write the 3-digit number shown by the base-ten blocks (${h} ${
        h === 1 ? 'hundred' : 'hundreds'
      }, ${t} ${t === 1 ? 'ten' : 'tens'}, ${o} ${o === 1 ? 'one' : 'ones'}).`;
      if (!usedPrompts.has(prompt)) {
        usedPrompts.add(prompt);
        n = candidate;
        const dec = decomposeNumberTo1000(n);
        const visual: WorksheetVisual = {
          kind: 'base-ten-chart',
          hundreds: dec.displayHundreds,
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
  }

  // 4 Skip-counting open-number-line problems
  const skipConfigs: ReadonlyArray<{ step: SkipStep; direction: SkipDirection }> = [
    { step: 100, direction: 'up' },
    { step: 10, direction: 'up' },
    { step: 5, direction: 'up' },
    { step: 10, direction: 'down' },
  ];

  for (const cfg of skipConfigs) {
    for (let attempt = 0; attempt < 30; attempt++) {
      let start = 200;
      if (cfg.step === 100) {
        start = randInt(1, 5) * 100 + randInt(1, 9) * 10 + randInt(0, 9);
      } else if (cfg.step === 10) {
        const baseH = cfg.direction === 'up' ? randInt(1, 8) : randInt(2, 9);
        const baseT = cfg.direction === 'up' ? randInt(6, 9) : randInt(0, 3);
        start = baseH * 100 + baseT * 10 + randInt(0, 9);
      } else {
        start = randInt(12, 85) * 10 + (Math.random() < 0.5 ? 0 : 5);
      }

      const seq = buildSkipCountSequence(start, cfg.step, 4, cfg.direction);
      if (seq.values.length < 4) continue;

      const endVal = seq.values[seq.values.length - 1];
      const prompt = `Start at ${seq.start} and skip-count ${
        cfg.direction === 'up' ? 'forward' : 'backward'
      } by ${cfg.step}s (${seq.jumps.length} hops). Where do you land?`;
      if (usedPrompts.has(prompt)) continue;
      usedPrompts.add(prompt);

      const visual: WorksheetVisual = {
        kind: 'open-number-line',
        min: 0,
        max: 1000,
        start: seq.start,
        jumps: seq.jumps,
        hideEnd: true,
      };

      problems.push({
        id: problems.length + 1,
        prompt,
        answer: String(endVal),
        stepsSummary: seq.narration,
        visual,
      });
      break;
    }
  }

  return {
    title: 'Place Value & Skip-Counting to 1,000',
    subtitle: 'Grade 2 · Unit 5 · 2.NBT.A.1–4',
    directions:
      'Count the hundreds, tens, and ones on each place-value chart, or follow the skip-count jumps on the open number line to find the landing number.',
    columns: 2,
    problems,
  };
}
