import type {
  WorksheetProblem,
  WorksheetSpec,
  WorksheetVisual,
} from '../../components/worksheet/types.ts';
import {
  addMinutes,
  analyzeLinePlot,
  formatQuarterInches,
  formatTime,
  LINE_PLOT_DATASETS,
} from '../../math/g3MeasurementTime.ts';

function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function buildG3MeasurementTimeWorksheet(): WorksheetSpec {
  const rng = Math.random;
  const problems: WorksheetProblem[] = [];

  // 1. Analog clock reading (nearest minute)
  const clockH = randInt(1, 12, rng);
  const clockM = randInt(1, 58, rng);
  const clockAns = formatTime(clockH, clockM);
  problems.push({
    id: 1,
    prompt: 'What time is shown on the analog clock? Write the time to the nearest minute.',
    answer: clockAns,
    stepsSummary: `The short hour hand points to or past ${clockH}. Count the long minute hand by 5s and 1s to ${String(clockM).padStart(2, '0')}: ${clockAns}.`,
    visual: {
      kind: 'g3-measurement-time',
      variant: 'clock',
      hour: clockH,
      minute: clockM,
    },
  });

  // 2. Elapsed time number line (crosses hour or 12:00)
  const startH = randInt(1, 12, rng);
  const startM = randInt(5, 11, rng) * 5; // :25 .. :55 so it likely crosses an hour
  const elapsed = randInt(4, 14, rng) * 5; // 20 .. 70 min
  const endTime = addMinutes(startH, startM, elapsed);
  const askEnd = rng() < 0.5;
  const toHour = 60 - startM;
  const remAfterHour = elapsed - toHour;

  if (askEnd) {
    problems.push({
      id: 2,
      prompt: `Reading group starts at ${formatTime(startH, startM)} and lasts ${elapsed} minutes. What time does it end?`,
      answer: formatTime(endTime.hour, endTime.minute),
      stepsSummary:
        remAfterHour >= 0
          ? `Jump +${toHour} min to reach the next hour, then jump +${remAfterHour} min to ${formatTime(endTime.hour, endTime.minute)}.`
          : `Add ${elapsed} minutes to ${formatTime(startH, startM)} to reach ${formatTime(endTime.hour, endTime.minute)}.`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'elapsed-line',
        hour: startH,
        minute: startM,
        elapsedMinutes: elapsed,
      },
    });
  } else {
    problems.push({
      id: 2,
      prompt: `Music class starts at ${formatTime(startH, startM)} and ends at ${formatTime(endTime.hour, endTime.minute)}. How many minutes long is class?`,
      answer: `${elapsed} min`,
      stepsSummary:
        remAfterHour >= 0
          ? `Jump +${toHour} min to reach the hour mark, then +${remAfterHour} min to ${formatTime(endTime.hour, endTime.minute)}. Total = ${elapsed} min.`
          : `Count forward from ${formatTime(startH, startM)} to ${formatTime(endTime.hour, endTime.minute)}. Total = ${elapsed} min.`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'elapsed-line',
        hour: startH,
        minute: startM,
        endHour: endTime.hour,
        endMinute: endTime.minute,
      },
    });
  }

  // 3. Quarter-inch ruler measurement (never pure whole inch so students read ¼ or ½)
  const quarterChoices = [5, 6, 7, 9, 10, 11, 13, 14, 15, 17, 18, 19];
  const rulerQ = quarterChoices[randInt(0, quarterChoices.length - 1, rng)];
  const rulerItems = ['strip of tape', 'chalk stick', 'bookmark', 'ribbon', 'crayon'];
  const rulerItem = rulerItems[randInt(0, rulerItems.length - 1, rng)];
  const wholeInches = Math.floor(rulerQ / 4);
  const remQuarters = rulerQ % 4;
  problems.push({
    id: 3,
    prompt: `Measure the ${rulerItem} shown above the ruler to the nearest quarter inch.`,
    answer: `${formatQuarterInches(rulerQ)} in`,
    stepsSummary: `Start at 0. Pass ${wholeInches} whole ${wholeInches === 1 ? 'inch' : 'inches'}, then count ${remQuarters} quarter-inch ${remQuarters === 1 ? 'mark' : 'marks'}: ${formatQuarterInches(rulerQ)} in.`,
    visual: {
      kind: 'g3-measurement-time',
      variant: 'ruler',
      quarterInches: rulerQ,
    },
  });

  // 4. Line plot with quarter-inch measurements
  const ds = LINE_PLOT_DATASETS[randInt(0, LINE_PLOT_DATASETS.length - 1, rng)];
  const shift = randInt(-1, 1, rng);
  const plotQuarters = ds.quarters.map((q) => Math.max(2, Math.min(19, q + shift)));
  const analysis = analyzeLinePlot(plotQuarters);
  const askRange = rng() < 0.65 || analysis.mostCommonQuarters.length > 1;
  if (askRange) {
    problems.push({
      id: 4,
      prompt: `Use the "${ds.title}" line plot. What is the difference between the longest and shortest ${ds.itemLabel}?`,
      answer: `${formatQuarterInches(analysis.rangeQuarters)} in`,
      stepsSummary: `Longest = ${formatQuarterInches(analysis.maxQuarters)} in, shortest = ${formatQuarterInches(analysis.minQuarters)} in. Subtract: ${formatQuarterInches(analysis.rangeQuarters)} in.`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'line-plot',
        linePlotQuarters: plotQuarters,
        linePlotLabel: `${ds.title} (inches)`,
      },
    });
  } else {
    problems.push({
      id: 4,
      prompt: `Use the "${ds.title}" line plot. Which length appears most often?`,
      answer: `${formatQuarterInches(analysis.mostCommon)} in`,
      stepsSummary: `Find the tallest stack of X marks on the line plot: ${formatQuarterInches(analysis.mostCommon)} in (${analysis.counts[analysis.mostCommon]} ${ds.itemLabel}).`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'line-plot',
        linePlotQuarters: plotQuarters,
        linePlotLabel: `${ds.title} (inches)`,
      },
    });
  }

  // 5. Graduated beaker (liquid volume in mL or L)
  const useTwoBeakers = rng() < 0.5;
  if (useTwoBeakers) {
    const valA = randInt(3, 9, rng) * 50;
    const valB = randInt(2, 8, rng) * 50;
    const isAdd = rng() < 0.5 || valA === valB;
    const maxVal = Math.max(valA, valB);
    const minVal = Math.min(valA, valB);
    const ans = isAdd ? valA + valB : maxVal - minVal;
    problems.push({
      id: 5,
      prompt: isAdd
        ? `Read Beaker A and Beaker B (each up to 1,000 mL). If you pour them together, how many mL of water will you have in all?`
        : `Read Beaker A and Beaker B (each up to 1,000 mL). How many more mL are in the fuller beaker than the other?`,
      answer: `${ans} mL`,
      stepsSummary: isAdd
        ? `Read A = ${valA} mL and B = ${valB} mL. Add: ${valA} + ${valB} = ${ans} mL.`
        : `Read ${maxVal} mL and ${minVal} mL. Subtract: ${maxVal} − ${minVal} = ${ans} mL.`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'beaker',
        measureValue: valA,
        secondValue: valB,
        measureMax: 1000,
        unit: 'mL',
      },
    });
  } else {
    const val = randInt(3, 18, rng) * 50;
    problems.push({
      id: 5,
      prompt: 'How many milliliters (mL) of liquid are in the graduated beaker?',
      answer: `${val} mL`,
      stepsSummary: `The beaker reaches 1,000 mL at the top, with 5 equal intervals of 200 mL (with 50 mL ticks). Read the water line at ${val} mL.`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'beaker',
        measureValue: val,
        measureMax: 1000,
        unit: 'mL',
      },
    });
  }

  // 6. Dial scale (mass in g or kg)
  const useKg = rng() < 0.5;
  if (useKg) {
    const kgA = randInt(2, 9, rng);
    const kgB = randInt(2, 9, rng);
    const twoScales = rng() < 0.5;
    if (twoScales) {
      problems.push({
        id: 6,
        prompt: 'Scale A holds a watermelon and Scale B holds a bag of potatoes. What is their combined mass in kilograms (kg)?',
        answer: `${kgA + kgB} kg`,
        stepsSummary: `Read Scale A = ${kgA} kg and Scale B = ${kgB} kg. Add: ${kgA} + ${kgB} = ${kgA + kgB} kg.`,
        visual: {
          kind: 'g3-measurement-time',
          variant: 'scale',
          measureValue: kgA,
          secondValue: kgB,
          measureMax: 10,
          unit: 'kg',
        },
      });
    } else {
      problems.push({
        id: 6,
        prompt: 'Read the pointer on the scale. What is the mass of the parcel in kilograms (kg)?',
        answer: `${kgA} kg`,
        stepsSummary: `The scale runs from 0 to 10 kg. The pointer stops at ${kgA} kg.`,
        visual: {
          kind: 'g3-measurement-time',
          variant: 'scale',
          measureValue: kgA,
          measureMax: 10,
          unit: 'kg',
        },
      });
    }
  } else {
    const gVal = randInt(2, 18, rng) * 50;
    problems.push({
      id: 6,
      prompt: 'Read the pointer on the gram scale. What is the mass in grams (g)?',
      answer: `${gVal} g`,
      stepsSummary: `The scale goes from 0 to 1,000 g with 500 g at the top. The pointer shows ${gVal} g.`,
      visual: {
        kind: 'g3-measurement-time',
        variant: 'scale',
        measureValue: gVal,
        measureMax: 1000,
        unit: 'g',
      },
    });
  }

  return {
    title: 'Measuring Length, Time, Liquid Volume & Weight',
    subtitle: 'Grade 3 · Unit 6 · 3.MD.A.1–2, 3.MD.B.4',
    directions:
      'Use the clock hands (60 minutes = 1 hour), quarter-inch ruler marks (start at 0), line plot X marks, and beaker/scale intervals to solve each problem. Include units in your answers.',
    columns: 2,
    problems: problems.map((p): WorksheetProblem => ({
      ...p,
      visual: p.visual as WorksheetVisual,
    })),
  };
}
