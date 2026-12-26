import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import { formatUnitCount, type LengthUnit } from '../../math/g2MeasuringLength.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const OBJECT_POOL = ['Crayon', 'Marker', 'Ribbon', 'Pencil', 'Leaf', 'Brush', 'Chalk', 'Stick'];

export function buildG2MeasuringLengthWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 4 ruler measurement problems (2 inches, 2 centimeters) with hideMeasurement: true
  const units: LengthUnit[] = ['in', 'cm', 'in', 'cm'];
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const maxUnits = unit === 'in' ? 12 : 20;
    let objLen = unit === 'in' ? 5 : 11;
    let objLabel = OBJECT_POOL[i];

    for (let attempt = 0; attempt < 40; attempt++) {
      const len = unit === 'in' ? randInt(2, 11) : randInt(4, 18);
      const label = OBJECT_POOL[(i + attempt) % OBJECT_POOL.length];
      const key = `${unit}-${len}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      objLen = len;
      objLabel = label;
      break;
    }

    const visual: K2WorksheetVisual = {
      kind: 'ruler-measure',
      unit,
      maxUnits,
      objectUnits: objLen,
      objectLabel: objLabel,
      hideMeasurement: true,
    };

    problems.push({
      id: problems.length + 1,
      prompt: `Measure the ${objLabel.toLowerCase()} on the ${unit === 'in' ? 'inch' : 'centimeter'} ruler. How many ${unit === 'in' ? 'inches' : 'cm'} long is it?`,
      answer: formatUnitCount(objLen, unit),
      stepsSummary: `The left end starts at 0 and the right end lines up with ${objLen} ${unit}.`,
      visual,
    });
  }

  // 2 length comparison problems using Open Number Line (hideEnd: true)
  for (let i = 0; i < 2; i++) {
    const unit: LengthUnit = i === 0 ? 'in' : 'cm';
    const maxLine = unit === 'in' ? 12 : 25;
    let shorter = 4;
    let longer = 9;
    for (let attempt = 0; attempt < 40; attempt++) {
      const s = unit === 'in' ? randInt(2, 6) : randInt(5, 12);
      const l = s + (unit === 'in' ? randInt(2, 5) : randInt(3, 9));
      if (l > maxLine) continue;
      const key = `cmp-${unit}-${s}-${l}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      shorter = s;
      longer = l;
      break;
    }
    const diff = longer - shorter;
    const visual: K2WorksheetVisual = {
      kind: 'open-number-line',
      min: 0,
      max: maxLine,
      start: shorter,
      jumps: [diff],
      hideEnd: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt:
        i === 0
          ? `A ribbon is ${formatUnitCount(shorter, unit)} long and a strip of tape is ${diff} ${unit} longer. Where does the tape end on the ${unit} line?`
          : `A string is ${formatUnitCount(shorter, unit)} long and a ribbon is ${diff} ${unit} longer. Where does the ribbon end on the ${unit} line?`,
      answer: formatUnitCount(longer, unit),
      stepsSummary: `Start at ${shorter} ${unit} and jump +${diff} ${unit} forward to land on ${formatUnitCount(longer, unit)}.`,
      visual,
    });
  }

  return {
    title: 'Measuring Length & Comparing Units',
    subtitle: 'Grade 2 · Unit 3 · 2.MD.A.1–4, 2.MD.B.5, 2.MD.D.9',
    directions:
      'Start at 0 on each ruler and count whole inch or centimeter spaces. Use the number line to compare and combine lengths.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
