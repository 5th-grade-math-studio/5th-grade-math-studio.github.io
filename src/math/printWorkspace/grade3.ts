import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import { formatQuarterInches, parseQuarterInchInput } from '../g3MeasurementTime.ts';
import { sanitizeWinAnsiLabel, translateChoiceLabel } from '../spanishRemixLabels.ts';
import {
  applyRemixedLabelsToVisual,
  mapWholeToCols,
  parseWhole,
  translatePlaceColumns,
  type DeriveVisualOptions,
  type SingleTopic,
} from './shared.ts';

function deriveG3Unit1(prompt: string): WorksheetVisual | undefined {
  const arrayMatch = prompt.match(/array has (\d+) rows with (\d+) tiles in each row/i);
  if (arrayMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'array',
      groups: Math.min(10, Math.max(1, Number(arrayMatch[1]))),
      size: Math.min(10, Math.max(1, Number(arrayMatch[2]))),
      itemLabel: 'tiles',
    };
  }

  const groupMatch = prompt.match(/There are (\d+) [a-z]+ with (\d+) ([a-z]+) in each/i);
  if (groupMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'groups',
      groups: Math.min(10, Math.max(1, Number(groupMatch[1]))),
      size: Math.min(10, Math.max(1, Number(groupMatch[2]))),
      itemLabel: groupMatch[3].toLowerCase(),
    };
  }

  const graphMatch = prompt.match(
    /Picture graph\s*[—-]\s*([^(]+?)\s*\(Each symbol\s*=\s*(\d+)\s+([^.]+)\.\s*([^)]+)\)/i
  );
  if (graphMatch) {
    const title = graphMatch[1].trim();
    const rawScale = Number(graphMatch[2]);
    const scale: 2 | 5 | 10 = rawScale === 2 || rawScale === 5 || rawScale === 10 ? rawScale : 5;
    const symbolLabel = graphMatch[3].trim();
    const catsRaw = graphMatch[4].split(',');
    const categories: Array<{ label: string; iconCount: number }> = [];
    for (const part of catsRaw) {
      const m = part.trim().match(/^(.+?):\s*(\d+)\s+symbols?$/i);
      if (m) {
        categories.push({
          label: m[1].trim().slice(0, 24),
          iconCount: Math.max(0, Math.min(20, Number(m[2]))),
        });
      }
    }
    if (categories.length > 0) {
      return {
        kind: 'g3-scaled-graphs',
        graphType: 'picture',
        scale,
        title,
        symbolLabel,
        categories,
      };
    }
  }
  return undefined;
}

function deriveG3Unit2(prompt: string): WorksheetVisual | undefined {
  const tileMatch = prompt.match(/tiled with (\d+) rows and (\d+) columns/i);
  if (tileMatch) {
    return {
      kind: 'g3-area-multiplication',
      variant: 'tile-count',
      rows: Math.min(10, Math.max(2, Number(tileMatch[1]))),
      cols: Math.min(10, Math.max(2, Number(tileMatch[2]))),
    };
  }

  const distMatch = prompt.match(/find (\d+)\s*[×x]\s*(\d+) by splitting \d+ into (\d+)\s*\+\s*(\d+)/i);
  if (distMatch) {
    return {
      kind: 'g3-area-multiplication',
      variant: 'distributive-split',
      rows: Math.min(10, Math.max(2, Number(distMatch[1]))),
      cols: Math.min(10, Math.max(2, Number(distMatch[2]))),
      splitLeftCols: Number(distMatch[3]),
    };
  }

  const lMatch = prompt.match(
    /L-shaped .*?(\d+)\s*[×x]\s*(\d+) rectangle with an? (\d+)\s*[×x]\s*(\d+) corner cut out/i
  );
  if (lMatch) {
    return {
      kind: 'g3-area-multiplication',
      variant: 'l-shape',
      rows: Math.min(10, Math.max(2, Number(lMatch[1]))),
      cols: Math.min(10, Math.max(2, Number(lMatch[2]))),
      cutRows: Number(lMatch[3]),
      cutCols: Number(lMatch[4]),
    };
  }
  return undefined;
}

function deriveG3Unit3(prompt: string): WorksheetVisual | undefined {
  const roundMatch = prompt.match(/Round ([\d,]+) to the nearest (10|100)\b/i);
  if (roundMatch) {
    const val = parseWhole(roundMatch[1]);
    const place = Number(roundMatch[2]);
    // Omit lower/mid/upper so student charts don't expose rounded answer on Print / Review Sheets
    return {
      kind: 'g3-add-sub-1000',
      variant: place === 100 ? 'round-100' : 'round-10',
      a: val,
    };
  }

  const addMatch = prompt.match(/Add:\s*([\d,]+)\s*\+\s*([\d,]+)\s*=\s*\?/i);
  if (addMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'add',
      a: parseWhole(addMatch[1]),
      b: parseWhole(addMatch[2]),
    };
  }

  const subMatch = prompt.match(/Subtract:\s*([\d,]+)\s*[−-]\s*([\d,]+)\s*=\s*\?/i);
  if (subMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'sub',
      a: parseWhole(subMatch[1]),
      b: parseWhole(subMatch[2]),
    };
  }
  return undefined;
}

function deriveG3Unit4(prompt: string): WorksheetVisual | undefined {
  const unkLeft = prompt.match(/Find the missing number:\s*\?\s*[×x]\s*(\d+)\s*=\s*(\d+)/i);
  if (unkLeft) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: 1,
      factorB: Number(unkLeft[1]),
      product: Number(unkLeft[2]),
      unknown: 'factorA',
    };
  }

  const unkRight = prompt.match(/Find the missing number:\s*(\d+)\s*[×x]\s*\?\s*=\s*(\d+)/i);
  if (unkRight) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: Number(unkRight[1]),
      factorB: 1,
      product: Number(unkRight[2]),
      unknown: 'factorB',
    };
  }

  const unkProd = prompt.match(/Find the missing number:\s*(\d+)\s*[×x]\s*(\d+)\s*=\s*\?/i);
  if (unkProd) {
    const a = Number(unkProd[1]);
    const b = Number(unkProd[2]);
    return {
      kind: 'g3-multiplication-division',
      variant: 'unknown-factor',
      factorA: a,
      factorB: b,
      product: 0,
      unknown: 'product',
    };
  }

  const shareMatch = prompt.match(
    /^(\d+)\s+([a-z]+)\s+are shared equally into\s+(\d+)\s+[a-z]+/i
  );
  if (shareMatch) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'equal-share',
      factorA: Number(shareMatch[3]),
      factorB: 1,
      product: Number(shareMatch[1]),
      unknown: 'factorB',
      itemLabel: shareMatch[2].toLowerCase(),
    };
  }

  const groupMatch = prompt.match(
    /^(\d+)\s+([a-z]+)\s+are packed with\s+(\d+)\s+in each/i
  );
  if (groupMatch) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'equal-group',
      factorA: 1,
      factorB: Number(groupMatch[3]),
      product: Number(groupMatch[1]),
      unknown: 'factorA',
      itemLabel: groupMatch[2].toLowerCase(),
    };
  }
  return undefined;
}

function deriveG3Unit5(prompt: string): WorksheetVisual | undefined {
  const nlMatch = prompt.match(
    /(?:from|mark) 0 to (\d+)[^.]*?(\d+) equal (?:parts|spaces).*?(?:make|hop|take) (\d+) jumps? of 1\/\d+/i
  );
  if (nlMatch) {
    const rawMax = Number(nlMatch[1]);
    const maxWhole: 1 | 2 | 3 = rawMax === 3 ? 3 : rawMax === 2 ? 2 : 1;
    const denA = Math.max(2, Number(nlMatch[2]));
    const numA = Math.max(0, Number(nlMatch[3]));
    return {
      kind: 'g3-fractions-number-line',
      variant: 'number-line',
      numA,
      denA,
      maxWhole,
      hidePointLabel: true,
    };
  }

  const equivMatch = prompt.match(/equivalent fraction:\s*(\d+)\/(\d+)\s*=\s*\?\/(\d+)/i);
  if (equivMatch) {
    return {
      kind: 'g3-fractions-number-line',
      variant: 'equiv-strips',
      numA: Number(equivMatch[1]),
      denA: Number(equivMatch[2]),
      denB: Number(equivMatch[3]),
    };
  }

  const cmpMatch = prompt.match(/Compare:\s*(\d+)\/(\d+)\s*___\s*(\d+)\/(\d+)/i);
  if (cmpMatch) {
    return {
      kind: 'g3-fractions-number-line',
      variant: 'compare',
      numA: Number(cmpMatch[1]),
      denA: Number(cmpMatch[2]),
      numB: Number(cmpMatch[3]),
      denB: Number(cmpMatch[4]),
    };
  }
  return undefined;
}

function deriveG3Unit6(prompt: string): WorksheetVisual | undefined {
  const endMatch = prompt.match(/Start at (\d{1,2}):(\d{2}) and add (\d+) minutes/i);
  if (endMatch) {
    return {
      kind: 'g3-measurement-time',
      variant: 'elapsed-line',
      hour: Number(endMatch[1]),
      minute: Number(endMatch[2]),
      elapsedMinutes: Number(endMatch[3]),
    };
  }

  const durMatch = prompt.match(/From (\d{1,2}):(\d{2}) to (\d{1,2}):(\d{2}), how many minutes passed/i);
  if (durMatch) {
    return {
      kind: 'g3-measurement-time',
      variant: 'elapsed-line',
      hour: Number(durMatch[1]),
      minute: Number(durMatch[2]),
      endHour: Number(durMatch[3]),
      endMinute: Number(durMatch[4]),
    };
  }

  const lpMatch = prompt.match(/line plot of "([^"]+)"[^:]*:\s*([^.]+)\./i);
  if (lpMatch) {
    const title = lpMatch[1].trim();
    const rawTokens = lpMatch[2].split(',');
    const quarters: number[] = [];
    for (const tok of rawTokens) {
      const parsed = parseQuarterInchInput(tok.trim());
      if (parsed !== null && parsed >= 0 && parsed <= 20) {
        quarters.push(parsed);
      }
    }
    if (quarters.length > 0) {
      return {
        kind: 'g3-measurement-time',
        variant: 'line-plot',
        linePlotQuarters: quarters,
        linePlotLabel: title,
      };
    }
  }

  // Liquid volume / mass measurement stories (3.MD.A.2)
  const addMlMatch = prompt.match(/(\d+)\s*mL of water and you pour in (\d+)\s*mL/i);
  if (addMlMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'add',
      a: Number(addMlMatch[1]),
      b: Number(addMlMatch[2]),
    };
  }
  const addGMatch = prompt.match(/mass of (\d+)\s*g and a shell has a mass of (\d+)\s*g/i);
  if (addGMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'add',
      a: Number(addGMatch[1]),
      b: Number(addGMatch[2]),
    };
  }

  const subMlMatch = prompt.match(/starts with (\d+)\s*mL of juice\.\s*You pour out (\d+)\s*mL/i);
  if (subMlMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'sub',
      a: Number(subMlMatch[1]),
      b: Number(subMlMatch[2]),
    };
  }
  const subGMatch = prompt.match(/mass of (\d+)\s*g and a pear has a mass of (\d+)\s*g/i);
  if (subGMatch) {
    return {
      kind: 'g3-add-sub-1000',
      variant: 'sub',
      a: Number(subGMatch[1]),
      b: Number(subGMatch[2]),
    };
  }

  const mulMeasMatch = prompt.match(/^(\d+)\s+(?:water jugs|backpacks) each (?:hold|have a mass of)\s+(\d+)\s*(L|kg)\b/i);
  if (mulMeasMatch) {
    return {
      kind: 'g3-equal-groups',
      variant: 'groups',
      groups: Math.min(10, Math.max(1, Number(mulMeasMatch[1]))),
      size: Math.min(10, Math.max(1, Number(mulMeasMatch[2]))),
      itemLabel: mulMeasMatch[3],
    };
  }

  const divMeasMatch = prompt.match(/^(\d+)\s*(L|kg)\s+of\s+\w+\s+is\s+(?:poured|divided)\s+equally\s+into\s+(\d+)\s+/i);
  if (divMeasMatch) {
    return {
      kind: 'g3-multiplication-division',
      variant: 'equal-share',
      factorA: Number(divMeasMatch[3]),
      factorB: 1,
      product: Number(divMeasMatch[1]),
      unknown: 'factorB',
      itemLabel: divMeasMatch[2],
    };
  }

  // Fallback for direct reading prompts
  const mlMatch = prompt.match(/(\d+)\s*mL\b/i);
  if (mlMatch) {
    const firstVal = Number(mlMatch[1]);
    const cap = Math.max(1000, Math.ceil((firstVal * 2) / 500) * 500);
    return {
      kind: 'g3-measurement-time',
      variant: 'beaker',
      measureValue: firstVal,
      measureMax: cap,
      unit: 'mL',
    };
  }

  const lMatch = prompt.match(/(\d+)\s*L\b/);
  if (lMatch) {
    const firstVal = Number(lMatch[1]);
    return {
      kind: 'g3-measurement-time',
      variant: 'beaker',
      measureValue: firstVal,
      measureMax: Math.max(10, firstVal),
      unit: 'L',
    };
  }

  const gMatch = prompt.match(/(\d+)\s*g\b/);
  if (gMatch) {
    const firstVal = Number(gMatch[1]);
    const maxG = Math.max(1000, Math.ceil((firstVal * 2) / 500) * 500);
    return {
      kind: 'g3-measurement-time',
      variant: 'scale',
      measureValue: firstVal,
      measureMax: maxG,
      unit: 'g',
    };
  }

  const kgMatch = prompt.match(/(\d+)\s*kg\b/i);
  if (kgMatch) {
    const firstVal = Number(kgMatch[1]);
    return {
      kind: 'g3-measurement-time',
      variant: 'scale',
      measureValue: firstVal,
      measureMax: Math.max(10, firstVal),
      unit: 'kg',
    };
  }
  return undefined;
}

function deriveG3Unit7(prompt: string): WorksheetVisual | undefined {
  // 3.G.A.1 quadrilateral MCQs: MUST NOT render a single-shape quad-classify polygon (anti-spoiler)
  if (/Which quadrilateral/i.test(prompt)) {
    return undefined;
  }

  const rectPerimMatch = prompt.match(
    /(?:A|One|This) rectangle is (\d+) cm long and (\d+) cm wide\. What is its perimeter/i
  );
  if (rectPerimMatch) {
    const l = Number(rectPerimMatch[1]);
    const w = Number(rectPerimMatch[2]);
    return {
      kind: 'g3-shapes-perimeter',
      variant: 'perimeter',
      shapeId: 'rectangle',
      sides: [l, w, l, w],
    };
  }

  const triMissingMatch = prompt.match(
    /(?:A|One|This) triangle has a perimeter of (\d+) cm and two sides measuring (\d+) cm and (\d+) cm/i
  );
  if (triMissingMatch) {
    const p = Number(triMissingMatch[1]);
    const s1 = Number(triMissingMatch[2]);
    const s2 = Number(triMissingMatch[3]);
    return {
      kind: 'g3-shapes-perimeter',
      variant: 'missing-side',
      shapeId: 'triangle',
      sides: [s1, s2, 1],
      missingIndex: 2,
      knownPerimeter: p,
    };
  }

  const sameAreaMatch = prompt.match(
    /Rectangle A is (\d+)\s*[×x]\s*(\d+) and Rectangle B is (\d+)\s*[×x]\s*(\d+)/i
  );
  if (sameAreaMatch) {
    return {
      kind: 'g3-shapes-perimeter',
      variant: 'same-area-perim',
      rows: Number(sameAreaMatch[1]),
      cols: Number(sameAreaMatch[2]),
      rowsB: Number(sameAreaMatch[3]),
      colsB: Number(sameAreaMatch[4]),
    };
  }
  return undefined;
}

const G3_VISUAL_DERIVERS: Partial<Record<SingleTopic, (prompt: string) => WorksheetVisual | undefined>> = {
  'g3-unit-1': deriveG3Unit1,
  'g3-unit-2': deriveG3Unit2,
  'g3-unit-3': deriveG3Unit3,
  'g3-unit-4': deriveG3Unit4,
  'g3-unit-5': deriveG3Unit5,
  'g3-unit-6': deriveG3Unit6,
  'g3-unit-7': deriveG3Unit7,
};

export function deriveG3TopicPrintVisual(
  topic: SingleTopic,
  prompt: string,
  opts?: DeriveVisualOptions
): WorksheetVisual | undefined {
  const visual = G3_VISUAL_DERIVERS[topic]?.(prompt);
  return visual ? applyRemixedLabelsToVisual(visual, prompt, opts) : undefined;
}

export function g3WorksheetVisualToPdfWorkspace(
  visual: WorksheetVisual,
  opts?: DeriveVisualOptions
): PdfWorkspaceSpec | undefined {
  switch (visual.kind) {
    case 'g3-equal-groups': {
      if (visual.variant === 'array') {
        const rows = Math.max(1, Math.min(20, visual.groups));
        const cols = Math.max(1, Math.min(20, visual.size));
        return {
          kind: 'unit-grid',
          cols,
          rows,
          rectW: cols,
          rectH: rows,
        };
      }
      const parts = Math.max(1, Math.min(16, visual.groups));
      const cleanItem = visual.itemLabel ? sanitizeWinAnsiLabel(visual.itemLabel, 22) : '';
      const totalLabel = cleanItem ? sanitizeWinAnsiLabel(`? ${cleanItem}`, 24) : undefined;
      return {
        kind: 'tape-diagram',
        parts,
        partLabel: String(visual.size),
        ...(totalLabel ? { totalLabel } : {}),
        multiplier: parts,
      };
    }

    case 'g3-scaled-graphs':
      return {
        kind: 'scaled-graph',
        graphType: visual.graphType,
        scale: Math.max(1, Math.min(1000, visual.scale)),
        categories: visual.categories.slice(0, 8).map((c) => ({
          label: c.label.slice(0, 24) || 'Item',
          count: Math.max(0, Math.min(20, c.iconCount)),
        })),
      };

    case 'g3-area-multiplication': {
      const rows = Math.max(1, Math.min(20, visual.rows));
      const cols = Math.max(1, Math.min(20, visual.cols));
      if (visual.variant === 'distributive-split') {
        return {
          kind: 'unit-grid',
          cols,
          rows,
          rectW: Math.max(1, Math.min(cols, visual.splitLeftCols ?? Math.floor(cols / 2))),
          rectH: rows,
        };
      }
      if (visual.variant === 'l-shape') {
        return {
          kind: 'unit-grid',
          cols,
          rows,
          cutoutW: Math.max(0, Math.min(cols - 1, visual.cutCols ?? 1)),
          cutoutH: Math.max(0, Math.min(rows - 1, visual.cutRows ?? 1)),
        };
      }
      return {
        kind: 'unit-grid',
        cols,
        rows,
      };
    }

    case 'g3-add-sub-1000': {
      if (visual.variant === 'round-10' || visual.variant === 'round-100') {
        if (
          visual.lower === undefined &&
          visual.mid === undefined &&
          visual.upper === undefined
        ) {
          const cols = translatePlaceColumns(
            visual.a >= 1000 ? ['Th', 'H', 'T', 'O'] : ['H', 'T', 'O'],
            opts?.language
          );
          return {
            kind: 'place-value-table',
            columns: cols,
            seedRows: [mapWholeToCols(String(visual.a), cols)],
          };
        }
        return {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepDenom: 1,
          tickLabels: [
            visual.lower ?? '',
            '',
            '',
            '',
            '',
            visual.mid ?? '',
            '',
            '',
            '',
            '',
            visual.upper ?? '',
          ],
        };
      }
      const bVal = visual.b ?? 0;
      const useThousands =
        visual.a >= 1000 || bVal >= 1000 || (visual.variant === 'add' && visual.a + bVal >= 1000);
      const cols = translatePlaceColumns(
        useThousands ? ['Th', 'H', 'T', 'O'] : ['H', 'T', 'O'],
        opts?.language
      );
      return {
        kind: 'place-value-table',
        columns: cols,
        seedRows: [
          mapWholeToCols(String(visual.a), cols),
          mapWholeToCols(String(bVal), cols),
        ],
      };
    }

    case 'g3-multiplication-division': {
      if (visual.variant === 'equal-share') {
        const parts = Math.max(1, Math.min(16, visual.factorA));
        return {
          kind: 'tape-diagram',
          parts,
          partLabel: '?',
          totalLabel: String(visual.product),
          multiplier: parts,
        };
      }
      if (visual.variant === 'equal-group') {
        return {
          kind: 'tape-diagram',
          parts: 1,
          partLabel: String(visual.factorB),
          totalLabel: String(visual.product),
        };
      }
      if (visual.unknown === 'product') {
        const parts = Math.max(1, Math.min(16, visual.factorA));
        return {
          kind: 'tape-diagram',
          parts,
          partLabel: String(visual.factorB),
          multiplier: parts,
        };
      }
      if (visual.unknown === 'factorB') {
        const parts = Math.max(1, Math.min(16, visual.factorA));
        return {
          kind: 'tape-diagram',
          parts,
          partLabel: '?',
          totalLabel: String(visual.product),
          multiplier: parts,
        };
      }
      return {
        kind: 'tape-diagram',
        parts: 1,
        partLabel: String(visual.factorB),
        totalLabel: String(visual.product),
      };
    }

    case 'g3-fractions-number-line': {
      const denA = Math.max(1, Math.min(24, visual.denA));
      if (visual.variant === 'number-line') {
        const maxWhole = visual.maxWhole ?? (visual.numA > denA ? Math.min(3, Math.ceil(visual.numA / denA)) : 1);
        return {
          kind: 'number-line',
          min: 0,
          max: maxWhole,
          stepDenom: denA,
          highlightTicks: [visual.numA / denA],
        };
      }
      const denB = Math.max(1, Math.min(24, visual.denB ?? denA * 2));
      const wholes = Math.max(
        1,
        visual.maxWhole ?? Math.min(3, Math.ceil(Math.max(visual.numA / denA, (visual.numB ?? 0) / denB)))
      );
      if (visual.variant === 'equiv-strips') {
        return {
          kind: 'fraction-bars',
          bars: [
            { total: Math.min(24, wholes * denA), shaded: Math.min(24, visual.numA), label: `${visual.numA}/${denA}` },
            {
              total: Math.min(24, wholes * denB),
              shaded: visual.numB !== undefined ? Math.min(24, visual.numB) : 0,
              label: visual.numB !== undefined ? `${visual.numB}/${denB}` : `?/${denB}`,
            },
          ],
        };
      }
      return {
        kind: 'fraction-bars',
        bars: [
          { total: Math.min(24, wholes * denA), shaded: Math.min(24, visual.numA), label: `${visual.numA}/${denA}` },
          { total: Math.min(24, wholes * denB), shaded: Math.min(24, visual.numB ?? 0), label: `${visual.numB ?? 0}/${denB}` },
        ],
      };
    }

    case 'g3-measurement-time': {
      if (visual.variant === 'clock') {
        const h = ((visual.hour ?? 12) % 12) || 12;
        const m = Math.max(0, Math.min(59, Math.round(visual.minute ?? 0)));
        return { kind: 'clock', hour: h, minute: m };
      }
      if (visual.variant === 'elapsed-line') {
        const startH = ((visual.hour ?? 3) % 12) || 12;
        const startM = Math.max(0, Math.min(59, Math.round(visual.minute ?? 0)));
        const startLabel = `${startH}:${String(startM).padStart(2, '0')}`;
        const endLabel =
          visual.endHour !== undefined
            ? `${((visual.endHour % 12) || 12)}:${String(Math.max(0, Math.min(59, Math.round(visual.endMinute ?? 0)))).padStart(2, '0')}`
            : '? : __';
        const midLabel = visual.elapsedMinutes !== undefined ? `+${visual.elapsedMinutes}m` : '? min';
        return {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepDenom: 1,
          tickLabels: [startLabel, '', '', '', '', midLabel, '', '', '', '', endLabel],
        };
      }
      if (visual.variant === 'ruler') {
        return {
          kind: 'ruler',
          maxInches: 5,
          quarterInches: Math.max(0, Math.min(20, visual.quarterInches ?? 6)),
        };
      }
      if (visual.variant === 'line-plot') {
        if (visual.linePlotWholeValues && visual.linePlotWholeValues.length > 0) {
          const rawInts = visual.linePlotWholeValues
            .filter((v) => Number.isFinite(v) && v >= 0 && v <= 100)
            .map((v) => Math.round(v));
          if (rawInts.length > 0) {
            const minInt = Math.min(...rawInts);
            let maxInt = Math.max(...rawInts);
            if (maxInt <= minInt) {
              maxInt = minInt + 1;
            }
            if (maxInt - minInt + 1 > 24) {
              maxInt = minInt + 23;
            }
            const countMap = new Map<number, number>();
            for (const n of rawInts) {
              countMap.set(n, (countMap.get(n) ?? 0) + 1);
            }
            const labels: string[] = [];
            const counts: number[] = [];
            for (let v = minInt; v <= maxInt && labels.length < 24; v++) {
              labels.push(String(v));
              counts.push(Math.min(15, countMap.get(v) ?? 0));
            }
            return { kind: 'line-plot', labels, counts };
          }
        }
        const rawQuarters = (visual.linePlotQuarters ?? []).filter((q) => Number.isFinite(q) && q >= 0 && q <= 20);
        let minWhole = 0;
        let maxWhole = 4;
        if (rawQuarters.length > 0) {
          minWhole = Math.max(0, Math.floor(Math.min(...rawQuarters) / 4));
          maxWhole = Math.min(5, Math.ceil(Math.max(...rawQuarters) / 4));
          if (maxWhole <= minWhole) {
            if (maxWhole < 5) maxWhole = minWhole + 1;
            else minWhole = Math.max(0, maxWhole - 1);
          }
        }
        const minQ = minWhole * 4;
        const maxQ = maxWhole * 4;
        const countMap = new Map<number, number>();
        for (const q of rawQuarters) {
          countMap.set(q, (countMap.get(q) ?? 0) + 1);
        }
        const labels: string[] = [];
        const counts: number[] = [];
        for (let q = minQ; q <= maxQ && labels.length < 24; q++) {
          labels.push(formatQuarterInches(q));
          counts.push(Math.min(15, countMap.get(q) ?? 0));
        }
        return { kind: 'line-plot', labels, counts };
      }
      if (visual.variant === 'beaker') {
        const unit: 'mL' | 'L' = visual.unit === 'L' ? 'L' : 'mL';
        const cap = Math.max(1, Math.min(100000, visual.measureMax ?? (unit === 'L' ? 10 : 1000)));
        const fill = Math.max(0, Math.min(cap, visual.measureValue ?? 0));
        return {
          kind: 'beaker',
          capacityMl: cap,
          fillMl: fill,
          ...(visual.secondValue !== undefined
            ? { secondFillMl: Math.max(0, Math.min(cap, visual.secondValue)) }
            : {}),
          unit,
          hideLabel: true,
        };
      }
      // scale
      const unit: 'g' | 'kg' = visual.unit === 'g' ? 'g' : 'kg';
      const maxKg = Math.max(1, Math.min(100000, visual.measureMax ?? (unit === 'kg' ? 10 : 1000)));
      const massKg = Math.max(0, Math.min(maxKg, visual.measureValue ?? 0));
      return {
        kind: 'scale',
        maxKg,
        massKg,
        ...(visual.secondValue !== undefined
          ? { secondMassKg: Math.max(0, Math.min(maxKg, visual.secondValue)) }
          : {}),
        unit,
        hideLabel: true,
      };
    }

    case 'g3-shapes-perimeter': {
      if (visual.variant === 'same-area-perim') {
        return {
          kind: 'shape-diagram',
          shapeType: 'polygon',
          gridCols: 12,
          gridRows: 8,
        };
      }
      if (visual.variant === 'quad-classify') {
        return {
          kind: 'shape-diagram',
          shapeType: 'polygon',
          ...(visual.shapeId
            ? { shapeLabel: translateChoiceLabel(visual.shapeId, opts?.language ?? 'en') }
            : {}),
        };
      }
      const sides = (visual.sides && visual.sides.length >= 3 ? visual.sides : [5, 3, 5, 3]).map((s) =>
        Math.max(1, Math.min(10000, s))
      );
      return {
        kind: 'shape-diagram',
        shapeType: visual.variant === 'missing-side' ? 'missing-side' : 'perimeter',
        sides: sides.slice(0, 12),
        ...(visual.missingIndex !== undefined ? { missingIndex: visual.missingIndex } : {}),
        ...(visual.knownPerimeter !== undefined ? { knownPerimeter: visual.knownPerimeter } : {}),
        ...(visual.shapeId
          ? { shapeLabel: translateChoiceLabel(visual.shapeId, opts?.language ?? 'en') }
          : {}),
      };
    }

    default:
      return undefined;
  }
}
