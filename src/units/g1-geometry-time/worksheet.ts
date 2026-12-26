import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import { formatG1Time } from '../../math/g1GeometryTime.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const CLOCK_EVENTS = [
  'Morning Circle',
  'Reading Time',
  'Math Workshop',
  'Lunch Bell',
  'Art Center',
  'Recess Line-Up',
  'Story Time',
];

interface BondGeometryItem {
  prompt: string;
  answer: string;
  stepsSummary: string;
  whole: number | null;
  partA: number | null;
  partB: number | null;
  unknown: 'whole' | 'partA' | 'partB';
}

const BOND_POOL: ReadonlyArray<BondGeometryItem> = [
  {
    prompt: 'A pizza is cut into 2 equal shares. 1 half is eaten. How many halves are left?',
    answer: '1',
    stepsSummary: '2 halves make 1 whole: 2 − 1 = 1 half left.',
    whole: 2,
    partA: 1,
    partB: null,
    unknown: 'partB',
  },
  {
    prompt: 'A square sandwich is cut into 4 equal shares (fourths). 1 fourth has cheese and the rest are plain. How many fourths are plain?',
    answer: '3',
    stepsSummary: '4 fourths make 1 whole: 4 − 1 = 3 fourths are plain.',
    whole: 4,
    partA: 1,
    partB: null,
    unknown: 'partB',
  },
  {
    prompt: 'A circle pie is cut into 4 equal quarters. 2 quarters have berries and the rest do not. How many quarters do not have berries?',
    answer: '2',
    stepsSummary: '4 quarters make 1 whole: 4 − 2 = 2 quarters.',
    whole: 4,
    partA: 2,
    partB: null,
    unknown: 'partB',
  },
  {
    prompt: 'A rectangle is cut into 4 equal fourths. If 3 fourths are shaded, how many fourths are unshaded?',
    answer: '1',
    stepsSummary: '4 fourths total minus 3 shaded fourths leaves 1 unshaded fourth.',
    whole: 4,
    partA: null,
    partB: 3,
    unknown: 'partA',
  },
  {
    prompt: 'A triangle has 3 corners and a square has 4 corners. How many corners do the two shapes have together?',
    answer: '7',
    stepsSummary: 'Combine both parts in the number bond: 3 + 4 = 7 corners.',
    whole: null,
    partA: 3,
    partB: 4,
    unknown: 'whole',
  },
  {
    prompt: 'A half-circle has 1 straight side and a trapezoid has 4 straight sides. How many straight sides do they have in all?',
    answer: '5',
    stepsSummary: 'Combine both parts in the number bond: 1 + 4 = 5 straight sides.',
    whole: null,
    partA: 1,
    partB: 4,
    unknown: 'whole',
  },
];

export function buildG1GeometryTimeWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();
  const usedTimes = new Set<string>();

  // 4 Clock problems (2 hour :00, 2 half-hour :30) with hideDigital: true
  const shuffledEvents = [...CLOCK_EVENTS].sort(() => Math.random() - 0.5);
  const minutesSchedule: ReadonlyArray<0 | 30> = [0, 30, 0, 30];

  for (let i = 0; i < minutesSchedule.length; i++) {
    const minute = minutesSchedule[i];
    let hour = randInt(1, 12);
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidateHour = randInt(1, 12);
      const key = `${candidateHour}:${minute}`;
      if (!usedTimes.has(key)) {
        hour = candidateHour;
        usedTimes.add(key);
        break;
      }
    }

    const timeStr = formatG1Time(hour, minute);
    const eventName = shuffledEvents[i % shuffledEvents.length];
    const prompt = `${eventName}: Read the clock hands and write the time (${
      minute === 0 ? 'to the hour' : 'to the half-hour'
    }).`;
    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: K2WorksheetVisual = {
      kind: 'clock-face',
      hour,
      minute,
      precision: minute === 0 ? 'hour' : 'half-hour',
      hideDigital: true,
    };

    problems.push({
      id: problems.length + 1,
      prompt,
      answer: timeStr,
      stepsSummary:
        minute === 0
          ? `Short hour hand points to ${hour} and long minute hand points to 12 (:00) → ${timeStr}.`
          : `Short hour hand is halfway past ${hour} and long minute hand points to 6 (:30) → ${timeStr}.`,
      visual,
    });
  }

  // 3 Equal Shares / Shape Attribute Number-Bond problems
  const shuffledBonds = [...BOND_POOL].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 3; i++) {
    const item = shuffledBonds[i];
    if (usedPrompts.has(item.prompt)) continue;
    usedPrompts.add(item.prompt);

    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole: item.whole,
      partA: item.partA,
      partB: item.partB,
      unknown: item.unknown,
    };

    problems.push({
      id: problems.length + 1,
      prompt: item.prompt,
      answer: item.answer,
      stepsSummary: item.stepsSummary,
      visual,
    });
  }

  return {
    title: 'Shapes, Equal Shares & Telling Time',
    subtitle: 'Grade 1 · Unit 7 · 1.G.A.1–3, 1.MD.B.3',
    directions:
      'Read each analog clock to the hour (:00) or half-hour (:30). Use the number bonds to solve equal-shares and shape-attribute problems.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
