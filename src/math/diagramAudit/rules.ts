import type { GradeId } from '../../data/curriculum.ts';
import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import type {
  AuditQuestionInput,
  AuditSurfaceId,
  MismatchCategory,
  MismatchFinding,
  MismatchSeverity,
} from './types.ts';

export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function describeVisual(visual: WorksheetVisual | undefined): string {
  if (!visual) return 'none';
  switch (visual.kind) {
    case 'ten-frame':
      return `ten-frame(size=${visual.frameSize}, A=${visual.filledA}, B=${visual.filledB ?? 0}, hide=${visual.hideCount ?? true})`;
    case 'number-bond':
      return `number-bond(whole=${visual.whole ?? '?'}, A=${visual.partA ?? '?'}, B=${visual.partB ?? '?'}, unknown=${visual.unknown ?? 'none'})`;
    case 'base-ten-chart':
      return `base-ten-chart(H=${visual.hundreds ?? 0}, T=${visual.tens ?? 0}, O=${visual.ones ?? 0}, hide=${visual.hideTotal ?? true})`;
    case 'open-number-line':
      return `open-number-line(${visual.min}..${visual.max}, start=${visual.start ?? visual.min}, jumps=[${(visual.jumps ?? []).join(',')}], hide=${visual.hideEnd ?? true})`;
    case 'coin-tray':
      return `coin-tray(${visual.coins.join(',')}, hide=${visual.hideTotal ?? true})`;
    case 'clock-face':
      return `clock-face(${visual.hour}:${String(visual.minute).padStart(2, '0')}, hide=${visual.hideDigital ?? true})`;
    case 'ruler-measure':
      return `ruler-measure(${visual.unit}, max=${visual.maxUnits}, start=${visual.startUnit ?? 0}, obj=${visual.objectUnits ?? 'none'}, label=${visual.objectLabel ?? ''}, hide=${visual.hideMeasurement ?? true})`;
    case 'k2-compare':
      return `k2-compare(${visual.variant}, A=${visual.labelA ?? ''}:${visual.valueA ?? ''}, B=${visual.labelB ?? ''}:${visual.valueB ?? ''}, items=${(visual.items ?? []).length}, unit=${visual.unitLabel ?? ''}, hide=${visual.hideComparison ?? true})`;
    case 'k2-shape-diagram':
      return `k2-shape-diagram(${visual.variant}, shape=${visual.shapeId ?? visual.shareShape ?? ''}, rot=${visual.rotationDeg ?? 0}, shares=${visual.shares ?? ''})`;
    case 'box-division':
      return `box-division(${visual.dividend} ÷ ${visual.divisor}, digits=${visual.digits})`;
    case 'whole-multiply':
      return `whole-multiply(${visual.a} × ${visual.b})`;
    case 'powers-of-ten':
      return `powers-of-ten(${visual.value} ${visual.op} 10^${visual.exponent})`;
    case 'decimals-place-value':
      return `decimals-place-value(${visual.variant}, a=${visual.a}, b=${visual.b ?? ''})`;
    case 'decimals-add-sub':
      return `decimals-add-sub(${visual.op}, a=${visual.aAligned.trim()}, b=${visual.bAligned.trim()})`;
    case 'decimals-multiply':
      return `decimals-multiply(${visual.variant}, a=${visual.a}, b=${visual.b})`;
    case 'decimals-divide':
      return `decimals-divide(${visual.dividend} ÷ ${visual.divisor})`;
    case 'fractions-division':
      return `fractions-division(${visual.variant}, a=${visual.a}, b=${visual.b}, c=${visual.c ?? ''})`;
    case 'fractions-ops':
      return `fractions-ops(${visual.variant}, ${visual.numA}/${visual.denA}, ${visual.numB}/${visual.denB}, label=${visual.label})`;
    case 'fractions-unlike':
      return `fractions-unlike(${visual.op}, ${visual.w1} ${visual.n1}/${visual.d1}, ${visual.w2} ${visual.n2}/${visual.d2})`;
    case 'volume':
      return `volume(${visual.variant}, ${visual.dimLabel})`;
    case 'coordinate-plane':
      return `coordinate-plane(${visual.variant}, pts=${visual.points.map((p) => `(${p.x},${p.y})`).join(';')})`;
    case 'g3-equal-groups':
      return `g3-equal-groups(${visual.variant}, ${visual.groups}×${visual.size})`;
    case 'g3-scaled-graphs':
      return `g3-scaled-graphs(${visual.graphType}, scale=${visual.scale}, cats=${visual.categories.length})`;
    case 'g3-area-multiplication':
      return `g3-area-multiplication(${visual.variant}, ${visual.rows}×${visual.cols})`;
    case 'g3-add-sub-1000':
      return `g3-add-sub-1000(${visual.variant}, a=${visual.a}, b=${visual.b ?? ''})`;
    case 'g3-multiplication-division':
      return `g3-multiplication-division(${visual.variant}, ${visual.factorA}×${visual.factorB}=${visual.product}, unk=${visual.unknown})`;
    case 'g3-fractions-number-line':
      return `g3-fractions-number-line(${visual.variant}, ${visual.numA}/${visual.denA}, ${visual.numB ?? '?'}/${visual.denB ?? '?'})`;
    case 'g3-measurement-time':
      return `g3-measurement-time(${visual.variant})`;
    case 'g3-shapes-perimeter':
      return `g3-shapes-perimeter(${visual.variant}, shape=${visual.shapeId ?? ''}, sides=${(visual.sides ?? []).join(',')})`;
    case 'g4-factors-multiples':
      return `g4-factors-multiples(${visual.variant}, n=${visual.number}, n2=${visual.secondNumber ?? ''})`;
    case 'g4-fraction-equivalence':
      return `g4-fraction-equivalence(${visual.variant}, ${visual.aNum}/${visual.aDen}, ${visual.bNum ?? '?'}/${visual.bDen ?? '?'})`;
    case 'g4-fraction-operations':
      return `g4-fraction-operations(${visual.variant}, ${visual.op}, ${visual.w1} ${visual.n1}/${visual.d1}, ${visual.w2} ${visual.n2}/${visual.d2}, k=${visual.times ?? ''})`;
    case 'g4-place-value-decimals':
      return `g4-place-value-decimals(${visual.variant}, val=${visual.value}, v2=${visual.secondValue ?? ''})`;
    case 'g4-comparison-measurement':
      return `g4-comparison-measurement(${visual.variant}, base=${visual.baseVal ?? ''}, times=${visual.times ?? ''}, total=${visual.totalVal ?? ''}, amt=${visual.inputAmount ?? ''})`;
    case 'g4-multi-digit-ops':
      return `g4-multi-digit-ops(${visual.variant}, a=${visual.a}, b=${visual.b})`;
    case 'g4-angles-shapes':
      return `g4-angles-shapes(${visual.variant}, a=${visual.angleA}, b=${visual.angleB ?? ''}, tot=${visual.totalAngle ?? ''}, shape=${visual.shapeLabel ?? visual.shapeId ?? ''})`;
  }
}

export function describePdfWorkspace(ws: PdfWorkspaceSpec | undefined): string {
  if (!ws) return 'none';
  switch (ws.kind) {
    case 'ten-frame':
      return `pdf:ten-frame(size=${ws.frameSize}, A=${ws.filledA}, B=${ws.filledB ?? 0})`;
    case 'number-bond':
      return `pdf:number-bond(whole=${ws.whole ?? '?'}, A=${ws.partA ?? '?'}, B=${ws.partB ?? '?'}, unk=${ws.unknown ?? 'none'})`;
    case 'base-ten-chart':
      return `pdf:base-ten-chart(H=${ws.hundreds ?? 0}, T=${ws.tens ?? 0}, O=${ws.ones ?? 0})`;
    case 'open-number-line':
      return `pdf:open-number-line(${ws.min}..${ws.max}, start=${ws.start ?? ws.min}, jumps=[${(ws.jumps ?? []).join(',')}])`;
    case 'coin-tray':
      return `pdf:coin-tray(${ws.coins.length} coins)`;
    case 'clock-face':
      return `pdf:clock-face(${ws.hour}:${String(ws.minute).padStart(2, '0')})`;
    case 'ruler-measure':
      return `pdf:ruler-measure(${ws.unit}, max=${ws.maxUnits}, start=${ws.startUnit ?? 0}, obj=${ws.objectUnits ?? 'none'})`;
    case 'k2-compare':
      return `pdf:k2-compare(${ws.variant}, A=${ws.labelA ?? ''}:${ws.valueA ?? ''}, B=${ws.labelB ?? ''}:${ws.valueB ?? ''}, items=${(ws.items ?? []).length}, unit=${ws.unitLabel ?? ''}, hide=${ws.hideComparison ?? true})`;
    case 'k2-shape-diagram':
      return `pdf:k2-shape-diagram(${ws.variant}, shape=${ws.shapeId ?? ws.shareShape ?? ''}, rot=${ws.rotationDeg ?? 0}, shares=${ws.shares ?? ''})`;
    case 'box-division':
      return `pdf:box-division(${ws.dividend} ÷ ${ws.divisor})`;
    case 'decimals-divide':
      return `pdf:decimals-divide(${ws.dividendStr} ÷ ${ws.divisor})`;
    case 'decimals-add-sub':
      return `pdf:decimals-add-sub(${ws.op}, ${ws.aStr}, ${ws.bStr})`;
    case 'area-model':
      return `pdf:area-model(${ws.factorA} × ${ws.factorB})`;
    case 'coordinate-plane':
      return `pdf:coordinate-plane(max=${ws.maxAxis ?? 10}, pts=${(ws.points ?? []).length})`;
    case 'number-line':
      return `pdf:number-line(${ws.min}..${ws.max}, denom=${ws.stepDenom})`;
    case 'fraction-bars':
      return `pdf:fraction-bars(${ws.bars.map((b) => `${b.shaded}/${b.total}`).join(', ')})`;
    case 'tape-diagram':
      return `pdf:tape-diagram(parts=${ws.parts}, part=${ws.partLabel ?? ''}, total=${ws.totalLabel ?? ''})`;
    case 'hundredths-grid':
      return `pdf:hundredths-grid(A=${ws.shadedA ?? 0}${ws.labelA ? `[${ws.labelA}]` : ''}, B=${ws.shadedB ?? 0}${ws.labelB ? `[${ws.labelB}]` : ''})`;
    case 'place-value-table':
      return `pdf:place-value-table(cols=${ws.columns.length}, rows=${(ws.seedRows ?? []).length})`;
    case 'unit-grid':
      return `pdf:unit-grid(${ws.rows}×${ws.cols})`;
    case 'shape-diagram':
      return `pdf:shape-diagram(${ws.shapeType}, label=${ws.shapeLabel ?? ''})`;
    case 'protractor':
      return `pdf:protractor(${ws.angleDeg ?? ''})`;
    case 'angle-diagram':
      return `pdf:angle-diagram(tot=${ws.totalDeg}, known=${ws.knownDeg}, unk=${ws.unknown ?? 'part'})`;
    case 'clock':
      return `pdf:clock(${ws.hour}:${String(ws.minute).padStart(2, '0')})`;
    case 'ruler':
      return `pdf:ruler(max=${ws.maxInches ?? 5}, q=${ws.quarterInches ?? ''})`;
    case 'line-plot':
      return `pdf:line-plot(labels=${ws.labels.length})`;
    case 'beaker':
      return `pdf:beaker(${ws.fillMl}/${ws.capacityMl} ${ws.unit ?? 'mL'})`;
    case 'scale':
      return `pdf:scale(${ws.massKg}/${ws.maxKg} ${ws.unit ?? 'kg'})`;
    case 'volume-prism':
      return `pdf:volume-prism(${ws.variant ?? 'single'}, ${ws.length ?? ''}×${ws.width ?? ''}×${ws.height ?? ''})`;
    case 'conversion-table':
      return `pdf:conversion-table(${ws.fromUnit}->${ws.toUnit}, ×${ws.factor})`;
    case 'multiples-strip':
      return `pdf:multiples-strip(${ws.numbers.join(',')})`;
    case 'scaled-graph':
      return `pdf:scaled-graph(${ws.graphType}, scale=${ws.scale})`;
  }
}

export function isWhitelistedGeometryMcq(prompt: string): boolean {
  return (
    /\bWhich quadrilateral\b/i.test(prompt) ||
    /\bWhich shape is a closed flat figure\b/i.test(prompt) ||
    /\bWhich shape is a solid 3D figure\b/i.test(prompt) ||
    /\bWhich 3D solid shape\b/i.test(prompt) ||
    /\bWhich shape can you compose\b/i.test(prompt) ||
    /\bWhich flat shape is\b/i.test(prompt)
  );
}

function makeFinding(
  input: {
    surface: AuditSurfaceId;
    generator: string;
    grade: GradeId;
    unitOrTopic: string;
    standard: string;
    seed?: number;
    prompt: string;
    expectedDiagram: string;
    actualDiagram: string;
    actualVisualKind: string;
    category: MismatchCategory;
    severity: MismatchSeverity;
    reason: string;
    suspectedFiles: string[];
  }
): MismatchFinding {
  const key = [
    input.surface,
    input.generator,
    input.grade,
    input.category,
    input.prompt,
    input.actualVisualKind,
    input.reason,
  ].join('|');
  return {
    id: fnv1aHash(key),
    ...input,
  };
}

function extractNumbers(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/\b\d[\d,]*(?:\.\d+)?\b/g)) {
    const n = Number(m[0].replace(/,/g, ''));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function extractDotCount(text: string): number | null {
  const dots = text.match(/●/g);
  return dots ? dots.length : null;
}

function isGeometryArithmeticPrompt(prompt: string): boolean {
  return (
    /\b(?:together|altogether|in all|left|more corners|more triangles|still need|before joining|unshaded|not have berries|are plain|total surfaces?)\b/i.test(
      prompt
    ) || /\bCount the counters in the (?:5|10)-frame\b/i.test(prompt)
  );
}

export function evaluateQuestionDiagram(input: AuditQuestionInput): MismatchFinding[] {
  const findings: MismatchFinding[] = [];
  const {
    surface,
    generator,
    grade,
    unitOrTopic,
    standard,
    seed,
    prompt,
    choices,
    expectedDisplay,
    printVisual,
    pdfWorkspace,
    suspectedFiles,
    allowUndefinedVisual,
  } = input;

  const actualKind = printVisual?.kind ?? 'none';
  const actualDesc = describeVisual(printVisual);

  const push = (
    category: MismatchCategory,
    severity: MismatchSeverity,
    expectedDiagram: string,
    reason: string,
    actualOverride?: string
  ) => {
    findings.push(
      makeFinding({
        surface,
        generator,
        grade,
        unitOrTopic,
        standard,
        seed,
        prompt,
        expectedDiagram,
        actualDiagram: actualOverride ?? actualDesc,
        actualVisualKind: actualKind,
        category,
        severity,
        reason,
        suspectedFiles,
      })
    );
  };

  // 1. Missing diagram check
  if (!printVisual) {
    if (!allowUndefinedVisual && !isWhitelistedGeometryMcq(prompt)) {
      push(
        'missing-diagram',
        'major',
        'Topic-matched structured visual workspace',
        'No print visual was derived; worksheet falls back to an empty dashed box.'
      );
    }
    if (pdfWorkspace) {
      push(
        'pdf-parity-mismatch',
        'major',
        'Undefined PDF workspace matching print visual',
        `Print visual is undefined while PDF workspace rendered ${describePdfWorkspace(pdfWorkspace)}.`,
        describePdfWorkspace(pdfWorkspace)
      );
    }
    return findings;
  }

  // 2. Blank / unconfigured fallback checks
  if (printVisual.kind === 'number-bond') {
    if (printVisual.whole == null && printVisual.partA == null && printVisual.partB == null) {
      push(
        'blank-fallback',
        'critical',
        'Topic-specific shape/measurement diagram or populated model',
        'Rendered an unconfigured blank Number Bond (?, ?, ?) fallback with no values from the prompt.'
      );
    }
  } else if (printVisual.kind === 'ten-frame') {
    const totalDots = (printVisual.filledA ?? 0) + (printVisual.filledB ?? 0);
    if (totalDots === 0 && !/\b0\b/.test(prompt)) {
      push(
        'blank-fallback',
        'critical',
        'Populated 5/10/20-frame or topic-matched shape diagram',
        'Rendered an empty 0-counter Ten-Frame fallback.'
      );
    }
  } else if (printVisual.kind === 'open-number-line') {
    const jumps = printVisual.jumps ?? [];
    const start = printVisual.start ?? printVisual.min;
    if (jumps.length === 0 && start === printVisual.min) {
      push(
        'blank-fallback',
        'critical',
        'Topic-matched comparison/measurement/number-line diagram with prompt values',
        `Rendered an empty ${printVisual.min}–${printVisual.max} Open Number Line with 0 jumps and default start ${printVisual.min}.`
      );
    }
  } else if (printVisual.kind === 'base-ten-chart') {
    const total =
      (printVisual.hundreds ?? 0) * 100 +
      (printVisual.tens ?? 0) * 10 +
      (printVisual.ones ?? 0);
    if (total === 0 && !/\b0\b/.test(prompt)) {
      push(
        'blank-fallback',
        'critical',
        'Base-ten blocks matching prompt value',
        'Rendered an empty 0-block Base-Ten Chart fallback.'
      );
    }
  } else if (printVisual.kind === 'ruler-measure') {
    if (
      (printVisual.objectUnits === undefined || printVisual.objectUnits === 0) &&
      !/\b0\b/.test(prompt)
    ) {
      push(
        'blank-fallback',
        'major',
        'Ruler with aligned object bar or topic-matched comparison model',
        `Rendered a ${printVisual.unit} ruler without an object bar (objectUnits=${printVisual.objectUnits ?? 'undefined'}).`
      );
    }
  }

  // 3. Semantic question-to-model compatibility
  const isSortedCategoryPrompt = /^Sorted\b/i.test(prompt);
  const is2DShapePrompt =
    !isSortedCategoryPrompt &&
    (/\b(?:straight sides|corners|flat shape|closed flat figure|shape puzzle)\b/i.test(prompt) ||
      /^K\.G\.(?:A\.2|B\.4|B\.6)$/i.test(standard.trim())) &&
    !/\b(?:3D|solid|flat faces)\b/i.test(prompt);

  if (is2DShapePrompt && !isGeometryArithmeticPrompt(prompt)) {
    if (
      printVisual.kind === 'number-bond' ||
      printVisual.kind === 'ten-frame' ||
      printVisual.kind === 'open-number-line'
    ) {
      push(
        'wrong-model',
        'critical',
        '2D flat-shape visual diagram (or non-spoiling shape/attribute prompt)',
        `2D geometry question rendered an unrelated ${printVisual.kind} instead of a 2D shape diagram.`
      );
    }
  }

  const is3DSolidPrompt = !isSortedCategoryPrompt && /\b(?:3D|solid|flat faces)\b/i.test(prompt);
  if (is3DSolidPrompt && !isGeometryArithmeticPrompt(prompt)) {
    if (
      printVisual.kind === 'number-bond' ||
      printVisual.kind === 'ten-frame' ||
      printVisual.kind === 'open-number-line'
    ) {
      push(
        'wrong-model',
        'critical',
        '3D solid shape visual diagram',
        `3D solid shape question rendered an unrelated ${printVisual.kind}.`
      );
    }
  }

  if (/\bposition word\b/i.test(prompt) || /^K\.G\.A\.1$/i.test(standard.trim())) {
    if (
      printVisual.kind === 'open-number-line' ||
      printVisual.kind === 'number-bond' ||
      printVisual.kind === 'ten-frame'
    ) {
      push(
        'wrong-model',
        'critical',
        'Spatial position scene diagram (subject relative to anchor)',
        `Spatial position-word question rendered an unrelated ${printVisual.kind}.`
      );
    }
  }

  const isComparePrompt =
    /\bWhich number is (?:MORE|FEWER)\b/i.test(prompt) ||
    /\bGroup A has \d+ .+ and Group B has \d+/i.test(prompt) ||
    /\bCompare\b.*\b___\b/i.test(prompt) ||
    /\bCompare the numbers \d+ and \d+/i.test(prompt);
  const explicitJumpCompare = /\bStart at \d+ and jump\b/i.test(prompt);

  if (isComparePrompt && !explicitJumpCompare) {
    if (printVisual.kind === 'open-number-line') {
      push(
        'wrong-model',
        'critical',
        'Two-quantity comparison model (e.g., dual ten-frames, matching groups, or marked comparison line)',
        `Comparison question rendered an addition-jump/empty Open Number Line (${actualDesc}) instead of comparing both numbers.`
      );
    } else if (printVisual.kind === 'ten-frame') {
      if (/\bGroup A has (\d+) .+ and Group B has (\d+)/i.test(prompt)) {
        push(
          'missing-operand',
          'critical',
          'Dual comparison diagram showing both Group A and Group B',
          'Ten-frame only depicts Group A and omits Group B completely.'
        );
      }
    } else if (printVisual.kind === 'base-ten-chart') {
      if (/\bCompare\b.*\b(\d+)\s*___\s*(\d+)/i.test(prompt)) {
        push(
          'missing-operand',
          'critical',
          'Side-by-side place-value comparison table showing both numbers',
          'Base-ten chart only shows the first number and omits the second compared number.'
        );
      }
    }
  }

  if (
    printVisual.kind === 'k2-compare' &&
    printVisual.variant === 'weight-capacity' &&
    !/\b(?:heavier|lighter|weight|weighs|pounds|ounces|blocks|holds more|holds less|capacity|scoops|cups)\b/i.test(
      prompt
    )
  ) {
    push(
      'wrong-model',
      'critical',
      'Topic-matched comparison or measurement visual',
      'k2-compare(weight-capacity) used for a non-weight/non-capacity prompt.'
    );
  }

  if (/\b(?:heavier|lighter|pounds|ounces|holds more|holds less|cups)\b/i.test(prompt)) {
    if (printVisual.kind === 'ruler-measure') {
      push(
        'wrong-model',
        'critical',
        'Weight balance scale or capacity container comparison visual',
        'Weight/capacity comparison question rendered a length ruler (ruler-measure).'
      );
    }
  }

  if (/\bOrder these three objects\b/i.test(prompt)) {
    if (printVisual.kind === 'open-number-line') {
      push(
        'wrong-model',
        'critical',
        'Three-object length comparison bar diagram',
        'Ordering three objects by length rendered an Open Number Line.'
      );
    }
  }

  if (/\bstarts at \d+ (?:in|cm) and ends at \d+/i.test(prompt)) {
    if (printVisual.kind === 'open-number-line') {
      push(
        'wrong-model',
        'critical',
        'Inch/centimeter ruler showing object aligned from start tick to end tick',
        'Broken-ruler measurement question rendered an Open Number Line instead of a ruler.'
      );
    }
  }

  if (/\bLine plot lengths\b/i.test(prompt) || /\bA line plot of\b/i.test(prompt)) {
    if (printVisual.kind === 'open-number-line' || printVisual.kind === 'ruler-measure') {
      push(
        'wrong-model',
        'critical',
        'Line plot with X-marks above measured lengths',
        `Line plot question rendered ${printVisual.kind} without plotting the measurement data points.`
      );
    }
  }

  if (/\bpartitioned into (\d+) equal shares\b/i.test(prompt)) {
    if (printVisual.kind === 'number-bond' || printVisual.kind === 'g3-equal-groups') {
      push(
        'wrong-model',
        'critical',
        'Partitioned shape / equal-shares fraction bar diagram',
        `Equal-shares geometry question rendered ${printVisual.kind} (${actualDesc}) instead of a partitioned shape/bar.`
      );
    }
  }

  // 4. Operand & value parity checks
  const promptNums = extractNumbers(prompt);

  if (printVisual.kind === 'number-bond') {
    const knownVals = [printVisual.whole, printVisual.partA, printVisual.partB].filter(
      (v): v is number => v !== null && v !== undefined
    );
    const balMatch = prompt.match(
      /balance both sides(?:\s+of the equal sign)?:\s*(\d+)\s*([+−-])\s*(\d+)\s*=\s*(\d+)\s*([+−-])\s*(?:\?|___)/i
    );
    const tfEqMatch = prompt.match(/True or False\?\s*(\d+)(?:\s*\+\s*(\d+))?\s*=\s*(\d+)(?:\s*\+\s*(\d+))?/i);

    if (tfEqMatch) {
      const sideCount = [tfEqMatch[1], tfEqMatch[2], tfEqMatch[3], tfEqMatch[4]].filter(Boolean).length;
      if (sideCount >= 3) {
        push(
          'missing-operand',
          'major',
          'Balance scale / dual-side equation visual showing both sides',
          'Single Number Bond represents only one side of the True/False equation and drops the other side.'
        );
      }
    } else if (balMatch) {
      const a = Number(balMatch[1]);
      const b = Number(balMatch[3]);
      const expectedWhole = balMatch[2] === '+' ? a + b : a - b;
      if (printVisual.whole !== expectedWhole) {
        push(
          'value-mismatch',
          'critical',
          `Number bond with whole=${expectedWhole}`,
          `Number bond whole (${printVisual.whole}) does not match ${a} ${balMatch[2]} ${b} = ${expectedWhole}.`
        );
      }
    } else if (knownVals.length > 0) {
      for (const kv of knownVals) {
        if (!promptNums.includes(kv)) {
          push(
            'value-mismatch',
            'critical',
            `Number bond values drawn from prompt [${promptNums.join(', ')}]`,
            `Number bond contains value ${kv} which does not appear in prompt.`
          );
          break;
        }
      }
    }
  }

  if (printVisual.kind === 'ten-frame') {
    const totalShown = printVisual.filledA + (printVisual.filledB ?? 0);
    const dotCount = extractDotCount(prompt);
    const isShapeNonArith = is2DShapePrompt && !isGeometryArithmeticPrompt(prompt);
    const isVisualCountFromFrame =
      /\bcount the\b[^.]*\b(?:5|10|20)-frame\b/i.test(prompt);
    if (totalShown > 0 && !isShapeNonArith && !isVisualCountFromFrame) {
      if (dotCount !== null) {
        // K.MD.B.3 sort prompt has multiple category dot runs; K.CC.B.4/5 has single group dot count
        if (!/Sorted "/i.test(prompt) && printVisual.filledA !== dotCount) {
          push(
            'value-mismatch',
            'critical',
            `Ten-frame showing ${dotCount} counters`,
            `Ten-frame shows ${printVisual.filledA} counters while prompt shows ${dotCount} dots.`
          );
        }
      } else if (printVisual.filledB && printVisual.filledB > 0) {
        if (!promptNums.includes(printVisual.filledA) || !promptNums.includes(printVisual.filledB)) {
          push(
            'value-mismatch',
            'critical',
            `Ten-frame parts matching prompt [${promptNums.join(', ')}]`,
            `Ten-frame parts (${printVisual.filledA}, ${printVisual.filledB}) do not match prompt operands.`
          );
        }
      } else if (
        !/\bGroup A has \d+/i.test(prompt) &&
        !/Sorted "/i.test(prompt) &&
        !promptNums.includes(printVisual.filledA)
      ) {
        push(
          'value-mismatch',
          'critical',
          `Ten-frame count matching prompt [${promptNums.join(', ')}]`,
          `Ten-frame shows ${printVisual.filledA} counters which does not appear in prompt.`
        );
      }
    }
  }

  if (printVisual.kind === 'base-ten-chart') {
    const total =
      (printVisual.hundreds ?? 0) * 100 +
      (printVisual.tens ?? 0) * 10 +
      (printVisual.ones ?? 0);
    const addMatch =
      prompt.match(/(?:Add within 100|Add within 1,000|Subtract within 1,000)[^:]*:\s*([\d,]+)\s*([+−-])\s*([\d,]+)/i) ??
      prompt.match(/^(?:Add|Combine)\s+([\d,]+)\s*([+−-])\s*([\d,]+)\b/i) ??
      prompt.match(/(?:Add|Subtract)[^:]*:\s*([\d,]+)\s*([+−-])\s*([\d,]+)\s*=\s*\?/i);
    if (addMatch) {
      const a = Number(addMatch[1].replace(/,/g, ''));
      const op = addMatch[2];
      const b = Number(addMatch[3].replace(/,/g, ''));
      if (/Add within 100|^(?:Add|Combine)\s+\d+\s*\+/i.test(prompt)) {
        if (total !== a + b) {
          push(
            'value-mismatch',
            'critical',
            `Base-ten blocks totaling ${a + b} (${a} + ${b})`,
            `Base-ten chart shows ${total} instead of combined blocks for ${a} + ${b}.`
          );
        }
      } else if (total === a) {
        push(
          'missing-operand',
          'critical',
          `Place-value/base-ten model showing both ${a} and ${b} (${a} ${op} ${b})`,
          `Base-ten chart only models the first operand (${a}) and drops the second operand (${b}).`
        );
      }
    } else if (/\b\d+\s+hundreds?\b|\b\d+\s+tens?\b|\b\d+\s+ones?\b/i.test(prompt)) {
      const hM = prompt.match(/(\d+)\s+hundreds?/i);
      const tM = prompt.match(/(\d+)\s+tens?/i);
      const oM = prompt.match(/(\d+)\s+ones?/i);
      const expH = hM ? Number(hM[1]) : 0;
      const expT = tM ? Number(tM[1]) : 0;
      const expO = oM ? Number(oM[1]) : 0;
      if (
        (printVisual.hundreds ?? 0) !== expH ||
        (printVisual.tens ?? 0) !== expT ||
        (printVisual.ones ?? 0) !== expO
      ) {
        push(
          'value-mismatch',
          'critical',
          `Base-ten chart with ${expH}H ${expT}T ${expO}O`,
          `Base-ten chart shows ${printVisual.hundreds ?? 0}H ${printVisual.tens ?? 0}T ${printVisual.ones ?? 0}O.`
        );
      }
    } else if (total > 0 && !promptNums.includes(total)) {
      push(
        'value-mismatch',
        'critical',
        `Base-ten chart matching prompt value in [${promptNums.join(', ')}]`,
        `Base-ten chart represents ${total}, which does not match prompt values.`
      );
    }
  }

  if (printVisual.kind === 'open-number-line') {
    const jumps = printVisual.jumps ?? [];
    if (jumps.length > 0 && !isComparePrompt) {
      const start = printVisual.start ?? printVisual.min;
      const jumpSum = jumps.reduce((s, j) => s + j, 0);
      const firstNum = promptNums[0];
      if (/Skip-count by/i.test(prompt)) {
        const skipM = prompt.match(/Skip-count by (\d+)s \((forward|backward)\):\s*([^_]+),\s*___/i);
        if (skipM) {
          const step = Number(skipM[1]);
          const expectedDir = skipM[2].toLowerCase() === 'backward' ? -1 : 1;
          if (jumps.some((j) => j !== expectedDir * step)) {
            push(
              'value-mismatch',
              'critical',
              `Open number line skip-counting by ${expectedDir * step}`,
              `Jump steps [${jumps.join(',')}] do not match skip-count step ${expectedDir * step}.`
            );
          }
        }
      } else if (/What number is 10 (more|less) than (\d+)/i.test(prompt)) {
        const m = prompt.match(/What number is 10 (more|less) than (\d+)/i)!;
        const expStart = Number(m[2]);
        const expJump = m[1].toLowerCase() === 'less' ? -10 : 10;
        if (start !== expStart || jumpSum !== expJump) {
          push(
            'value-mismatch',
            'critical',
            `Open number line start=${expStart}, jump=${expJump}`,
            `Open number line has start=${start}, jumpSum=${jumpSum}.`
          );
        }
      } else if (
        firstNum !== undefined &&
        !promptNums.includes(start) &&
        !(start === 0 && jumps.every((j) => promptNums.includes(Math.abs(j))))
      ) {
        push(
          'value-mismatch',
          'critical',
          `Open number line starting at a prompt operand [${promptNums.join(', ')}]`,
          `Open number line start (${start}) is not present in prompt.`
        );
      }
    }
  }

  if (printVisual.kind === 'coin-tray') {
    const counts = {
      quarter: printVisual.coins.filter((c) => c === 'quarter').length,
      dime: printVisual.coins.filter((c) => c === 'dime').length,
      nickel: printVisual.coins.filter((c) => c === 'nickel').length,
      penny: printVisual.coins.filter((c) => c === 'penny').length,
    };
    const checkCoin = (re: RegExp, actual: number, name: string) => {
      const m = prompt.match(re);
      const expected = m ? Number(m[1]) : 0;
      if (m && actual !== expected) {
        push(
          'value-mismatch',
          'critical',
          `${expected} ${name}(s)`,
          `Coin tray has ${actual} ${name}(s), prompt states ${expected}.`
        );
      }
    };
    checkCoin(/(\d+)\s+quarters?/i, counts.quarter, 'quarter');
    checkCoin(/(\d+)\s+dimes?/i, counts.dime, 'dime');
    checkCoin(/(\d+)\s+nickels?/i, counts.nickel, 'nickel');
    checkCoin(/(\d+)\s+penn(?:y|ies)/i, counts.penny, 'penny');
  }

  if (printVisual.kind === 'clock-face') {
    const timeM = prompt.match(/(\d{1,2}):(\d{2})/);
    if (timeM) {
      const expH = ((Number(timeM[1]) - 1) % 12) + 1;
      const expM = Number(timeM[2]);
      if (printVisual.hour !== expH || printVisual.minute !== expM) {
        push(
          'value-mismatch',
          'critical',
          `Clock showing ${expH}:${String(expM).padStart(2, '0')}`,
          `Clock face shows ${printVisual.hour}:${String(printVisual.minute).padStart(2, '0')}.`
        );
      }
    } else {
      const hCue = prompt.match(/hour hand (?:pointing at|just past|halfway between) (\d+)/i);
      if (hCue && Number(hCue[1]) !== printVisual.hour) {
        push(
          'value-mismatch',
          'critical',
          `Clock hour hand at ${hCue[1]}`,
          `Clock face hour is ${printVisual.hour} instead of ${hCue[1]}.`
        );
      }
    }
  }

  if (printVisual.kind === 'ruler-measure') {
    if (/\b(?:inch|inches)\b/i.test(prompt) && printVisual.unit !== 'in') {
      push(
        'value-mismatch',
        'critical',
        'Inch ruler (unit=in)',
        `Prompt asks for inches, but ruler-measure uses ${printVisual.unit}.`
      );
    }
    if (/\b(?:centimeter|centimeters|cm)\b/i.test(prompt) && printVisual.unit !== 'cm') {
      push(
        'value-mismatch',
        'critical',
        'Centimeter ruler (unit=cm)',
        `Prompt asks for centimeters, but ruler-measure uses ${printVisual.unit}.`
      );
    }
  }

  if (printVisual.kind === 'box-division') {
    const divM = prompt.match(/([\d,]+)\s*÷\s*(\d+)/);
    if (divM) {
      const expDividend = Number(divM[1].replace(/,/g, ''));
      const expDivisor = Number(divM[2]);
      if (printVisual.dividend !== expDividend || printVisual.divisor !== expDivisor) {
        push(
          'value-mismatch',
          'critical',
          `Box division for ${expDividend} ÷ ${expDivisor}`,
          `Box division shows ${printVisual.dividend} ÷ ${printVisual.divisor}.`
        );
      }
    }
  }

  if (printVisual.kind === 'whole-multiply') {
    const mulM = prompt.match(/([\d,]+)\s*[×x]\s*([\d,]+)/);
    if (mulM) {
      const expA = Number(mulM[1].replace(/,/g, ''));
      const expB = Number(mulM[2].replace(/,/g, ''));
      if (printVisual.a !== expA || printVisual.b !== expB) {
        push(
          'value-mismatch',
          'critical',
          `Area model for ${expA} × ${expB}`,
          `Whole multiply shows ${printVisual.a} × ${printVisual.b}.`
        );
      }
    }
  }

  if (printVisual.kind === 'g4-multi-digit-ops') {
    if (printVisual.variant === 'box-div-1d') {
      const divM = prompt.match(/([\d,]+)\s*÷\s*(\d+)/);
      if (divM) {
        const expA = Number(divM[1].replace(/,/g, ''));
        const expB = Number(divM[2]);
        if (printVisual.a !== expA || printVisual.b !== expB) {
          push(
            'value-mismatch',
            'critical',
            `Box division for ${expA} ÷ ${expB}`,
            `Box division shows ${printVisual.a} ÷ ${printVisual.b}.`
          );
        }
      }
    } else {
      const mulMatches = Array.from(prompt.matchAll(/(\d[\d,]*)\s*[×x]\s*(\d[\d,]*)/g));
      const mulM = mulMatches[mulMatches.length - 1];
      if (mulM) {
        const expA = Number(mulM[1].replace(/,/g, ''));
        const expB = Number(mulM[2].replace(/,/g, ''));
        if (printVisual.a !== expA || printVisual.b !== expB) {
          push(
            'value-mismatch',
            'critical',
            `Area model for ${expA} × ${expB}`,
            `Area model shows ${printVisual.a} × ${printVisual.b}.`
          );
        }
      }
    }
  }

  if (printVisual.kind === 'volume') {
    const dimM = prompt.match(/(\d+) units long,\s*(\d+) units wide,\s*and (\d+) units tall/i);
    if (dimM) {
      const expectedDim = `${dimM[1]} × ${dimM[2]} × ${dimM[3]}`;
      if (printVisual.dimLabel !== expectedDim) {
        push(
          'value-mismatch',
          'critical',
          `Prism ${expectedDim}`,
          `Volume prism shows ${printVisual.dimLabel} instead of ${expectedDim}.`
        );
      }
    }
  }

  if (printVisual.kind === 'g3-equal-groups') {
    const eqM = prompt.match(/(?:(\d+) rows with (\d+) tiles|(\d+) [a-z]+ with (\d+) [a-z]+ in each)/i);
    if (eqM) {
      const g = Number(eqM[1] ?? eqM[3]);
      const s = Number(eqM[2] ?? eqM[4]);
      if (printVisual.groups !== g || printVisual.size !== s) {
        push(
          'value-mismatch',
          'critical',
          `Equal groups ${g} × ${s}`,
          `Visual shows ${printVisual.groups} × ${printVisual.size} instead of ${g} × ${s}.`
        );
      }
    }
  }

  if (printVisual.kind === 'g3-area-multiplication') {
    const tileM = prompt.match(/(\d+) rows and (\d+) columns/i);
    if (tileM && (printVisual.rows !== Number(tileM[1]) || printVisual.cols !== Number(tileM[2]))) {
      push(
        'value-mismatch',
        'critical',
        `Tiled rectangle ${tileM[1]} × ${tileM[2]}`,
        `Visual shows ${printVisual.rows} × ${printVisual.cols}.`
      );
    }
  }

  if (printVisual.kind === 'g3-measurement-time') {
    if (printVisual.variant === 'beaker' || printVisual.variant === 'scale') {
      if (printVisual.secondValue === undefined && promptNums.length >= 2) {
        push(
          'missing-operand',
          'critical',
          `Dual ${printVisual.variant} or operation model showing both values [${promptNums.slice(0, 2).join(', ')}]`,
          `${printVisual.variant} visual only shows ${printVisual.measureValue} and omits the second measurement.`
        );
      }
    }
  }

  if (printVisual.kind === 'g4-place-value-decimals' && printVisual.variant === 'hundredths-grid') {
    // Check if PDF workspace loses shadedA / shadedB or if printVisual is '0' for 3/10 + 45/100
    if (/Add:\s*(\d+)\/10\s*\+\s*(\d+)\/100/i.test(prompt) && printVisual.value === '0') {
      // Wait: blank 10x10 grid for Add: 3/10 + 45/100 is intentional non-spoiling in renderG4Visual!
    }
  }

  // 5. Anti-spoiler / answer leak checks
  const choicesContainExpected = Boolean(choices && choices.includes(expectedDisplay));
  const promptContainsExpected =
    expectedDisplay.length > 0 &&
    prompt.toLowerCase().includes(expectedDisplay.toLowerCase());

  if (printVisual.kind === 'ten-frame' && printVisual.hideCount === false && !promptContainsExpected) {
    push(
      'answer-leak',
      'critical',
      'ten-frame with hideCount=true',
      `Ten-frame reveals Total: ${printVisual.filledA + (printVisual.filledB ?? 0)} on the student sheet.`
    );
  }
  if (printVisual.kind === 'base-ten-chart' && printVisual.hideTotal === false && !promptContainsExpected) {
    push(
      'answer-leak',
      'critical',
      'base-ten-chart with hideTotal=true',
      'Base-ten chart reveals Total on the student sheet.'
    );
  }
  if (printVisual.kind === 'open-number-line' && printVisual.hideEnd === false && !promptContainsExpected) {
    push(
      'answer-leak',
      'critical',
      'open-number-line with hideEnd=true',
      'Open number line reveals the landing number on the student sheet.'
    );
  }
  if (printVisual.kind === 'coin-tray' && printVisual.hideTotal === false && !promptContainsExpected) {
    push(
      'answer-leak',
      'critical',
      'coin-tray with hideTotal=true',
      'Coin tray reveals total cents on the student sheet.'
    );
  }
  if (printVisual.kind === 'clock-face' && printVisual.hideDigital === false && !promptContainsExpected) {
    push(
      'answer-leak',
      'critical',
      'clock-face with hideDigital=true',
      'Clock face reveals digital time on the student sheet.'
    );
  }
  if (printVisual.kind === 'ruler-measure' && printVisual.hideMeasurement === false && !promptContainsExpected) {
    push(
      'answer-leak',
      'critical',
      'ruler-measure with hideMeasurement=true',
      'Ruler bar reveals measurement on the student sheet.'
    );
  }
  if (printVisual.kind === 'k2-compare') {
    if (printVisual.hideComparison === false && !promptContainsExpected) {
      push(
        'answer-leak',
        'critical',
        'k2-compare with hideComparison=true',
        'k2-compare reveals comparison answer on the student sheet.'
      );
    }
    if (printVisual.hideComparison !== false) {
      const fieldsToCheck = [
        printVisual.labelA,
        printVisual.labelB,
        printVisual.unitLabel,
        ...(printVisual.items ?? []).map((it) => it.label),
      ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
      const leakRe =
        /[><=]|\b(?:more|fewer|same|true|false|winner|is\s+longer|is\s+shorter|is\s+heavier|is\s+lighter|holds\s+more|holds\s+less)\b/i;
      for (const field of fieldsToCheck) {
        if (leakRe.test(field)) {
          push(
            'answer-leak',
            'critical',
            'k2-compare labels without comparison answers or winner callouts',
            `k2-compare label "${field}" leaks a comparison answer while hideComparison is enabled.`
          );
          break;
        }
      }
    }
  }
  if (printVisual.kind === 'k2-shape-diagram') {
    const labelFields = [
      printVisual.subjectLabel,
      printVisual.anchorLabel,
      printVisual.targetName,
      printVisual.pieceName,
    ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0);

    for (const lbl of labelFields) {
      if (/\b(?:halves|thirds|fourths|half|third|fourth)\b/i.test(lbl)) {
        push(
          'answer-leak',
          'critical',
          'k2-shape-diagram without share-name spoilers',
          `k2-shape-diagram label "${lbl}" leaks equal-share name.`
        );
        break;
      }
      if (
        (printVisual.variant === 'flat-shape' || printVisual.variant === 'solid-shape') &&
        (/\b\d+\b|\b(?:sides?|corners?|faces?|edges?|vertices)\b/i.test(lbl) ||
          (printVisual.shapeId && lbl.toLowerCase().includes(printVisual.shapeId.toLowerCase())))
      ) {
        push(
          'answer-leak',
          'critical',
          'k2-shape-diagram without shapeId or side/face count spoilers',
          `k2-shape-diagram(${printVisual.variant}) label "${lbl}" leaks shape name or side/face count.`
        );
        break;
      }
      if (
        printVisual.variant === 'position' &&
        /\b(?:above|below|beside|next to|in front of|behind|under|over|on top of)\b/i.test(lbl)
      ) {
        push(
          'answer-leak',
          'critical',
          'k2-shape-diagram(position) without position-word spoilers',
          `k2-shape-diagram(position) label "${lbl}" leaks position word.`
        );
        break;
      }
      if (printVisual.variant === 'shape-puzzle' && /\b\d+\b/.test(lbl)) {
        push(
          'answer-leak',
          'critical',
          'k2-shape-diagram(shape-puzzle) without piece-count spoilers',
          `k2-shape-diagram(shape-puzzle) label "${lbl}" leaks numeric piece count.`
        );
        break;
      }
    }
  }
  if (
    printVisual.kind === 'number-bond' &&
    printVisual.whole != null &&
    printVisual.partA != null &&
    printVisual.partB != null &&
    !printVisual.unknown
  ) {
    push(
      'answer-leak',
      'critical',
      'number-bond with target unknown masked as null/?',
      'Number bond fills all three values (whole, partA, partB) with no unknown.'
    );
  }
  if (
    printVisual.kind === 'g3-fractions-number-line' &&
    printVisual.variant === 'number-line' &&
    printVisual.hidePointLabel === false &&
    !promptContainsExpected &&
    !choicesContainExpected
  ) {
    push(
      'answer-leak',
      'critical',
      'g3-fractions-number-line with hidePointLabel=true',
      'Fraction number line exposes the point label on the student sheet.'
    );
  }
  if (printVisual.kind === 'coordinate-plane') {
    const expPair = expectedDisplay.match(/^\(?(\d+)\s*,\s*(\d+)\)?$/);
    if (
      expPair &&
      printVisual.variant === 'plot' &&
      pdfWorkspace?.kind === 'coordinate-plane' &&
      (pdfWorkspace.points ?? []).some(
        (p) => p.x === Number(expPair[1]) && p.y === Number(expPair[2])
      )
    ) {
      push(
        'answer-leak',
        'critical',
        'coordinate-plane(plot) omitting target answer point',
        `PDF coordinate plane plot variant includes target point (${expPair[1]}, ${expPair[2]}) on the student sheet.`
      );
    }
    if (expPair && printVisual.variant === 'missing-vertex') {
      const ex = Number(expPair[1]);
      const ey = Number(expPair[2]);
      if (printVisual.points.some((p) => p.x === ex && p.y === ey)) {
        push(
          'answer-leak',
          'critical',
          'coordinate-plane(missing-vertex) omitting target vertex',
          `Coordinate plane plots the missing vertex (${ex}, ${ey}).`
        );
      }
    }
  }

  // 6. Print-to-PDF parity checks
  if (!pdfWorkspace) {
    push(
      'pdf-parity-mismatch',
      'major',
      `PdfWorkspaceSpec matching ${printVisual.kind}`,
      `Print visual (${printVisual.kind}) failed to map to a PDF workspace (returned undefined).`,
      'none'
    );
    return findings;
  }

  const pdfDesc = describePdfWorkspace(pdfWorkspace);
  if (printVisual.kind === 'number-bond' && pdfWorkspace.kind === 'number-bond') {
    if (
      (printVisual.whole ?? null) !== (pdfWorkspace.whole ?? null) ||
      (printVisual.partA ?? null) !== (pdfWorkspace.partA ?? null) ||
      (printVisual.partB ?? null) !== (pdfWorkspace.partB ?? null)
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF number-bond (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'ten-frame' && pdfWorkspace.kind === 'ten-frame') {
    if (
      printVisual.filledA !== pdfWorkspace.filledA ||
      (printVisual.filledB ?? 0) !== (pdfWorkspace.filledB ?? 0) ||
      printVisual.frameSize !== pdfWorkspace.frameSize
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF ten-frame (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'open-number-line' && pdfWorkspace.kind === 'open-number-line') {
    if (
      (printVisual.start ?? printVisual.min) !== (pdfWorkspace.start ?? pdfWorkspace.min) ||
      (printVisual.jumps ?? []).join(',') !== (pdfWorkspace.jumps ?? []).join(',')
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF open-number-line (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'base-ten-chart' && pdfWorkspace.kind === 'base-ten-chart') {
    if (
      (printVisual.hundreds ?? 0) !== (pdfWorkspace.hundreds ?? 0) ||
      (printVisual.tens ?? 0) !== (pdfWorkspace.tens ?? 0) ||
      (printVisual.ones ?? 0) !== (pdfWorkspace.ones ?? 0)
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF base-ten-chart (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'coin-tray' && pdfWorkspace.kind === 'coin-tray') {
    if (printVisual.coins.join(',') !== pdfWorkspace.coins.join(',')) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF coin-tray (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'clock-face' && pdfWorkspace.kind === 'clock-face') {
    if (printVisual.hour !== pdfWorkspace.hour || printVisual.minute !== pdfWorkspace.minute) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF clock-face (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'ruler-measure' && pdfWorkspace.kind === 'ruler-measure') {
    if (
      printVisual.unit !== pdfWorkspace.unit ||
      printVisual.objectUnits !== pdfWorkspace.objectUnits ||
      (printVisual.startUnit ?? 0) !== (pdfWorkspace.startUnit ?? 0)
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF ruler-measure (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'k2-compare') {
    if (printVisual.variant === 'place-value') {
      const valA = Math.max(0, Math.min(999, Math.round(printVisual.valueA ?? 0)));
      const valB = Math.max(0, Math.min(999, Math.round(printVisual.valueB ?? 0)));
      if (pdfWorkspace.kind !== 'place-value-table') {
        push(
          'pdf-parity-mismatch',
          'critical',
          `PDF place-value-table comparing ${valA} and ${valB}`,
          `k2-compare(place-value) mapped to ${pdfDesc} instead of place-value-table.`,
          pdfDesc
        );
      } else {
        const rows = pdfWorkspace.seedRows ?? [];
        const rowA = Number((rows[0] ?? []).join(''));
        const rowB = Number((rows[1] ?? []).join(''));
        if (rows.length < 2 || rowA !== valA || rowB !== valB) {
          push(
            'pdf-parity-mismatch',
            'critical',
            `PDF place-value-table rows [${valA}, ${valB}]`,
            `PDF place-value-table (${pdfDesc}) rows [${rowA}, ${rowB}] do not match [${valA}, ${valB}].`,
            pdfDesc
          );
        }
      }
    } else if (pdfWorkspace.kind !== 'k2-compare' || pdfWorkspace.variant !== printVisual.variant) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `Print visual ${actualDesc} mapped to mismatched PDF workspace (${pdfDesc}).`,
        pdfDesc
      );
    } else {
      const clampVal = (v: number | undefined) =>
        v !== undefined ? Math.max(0, Math.min(1000, v)) : undefined;
      const expLabelA = printVisual.labelA !== undefined ? printVisual.labelA.trim().slice(0, 32) : undefined;
      const expLabelB = printVisual.labelB !== undefined ? printVisual.labelB.trim().slice(0, 32) : undefined;
      const expUnit = printVisual.unitLabel !== undefined ? printVisual.unitLabel.trim().slice(0, 24) : undefined;
      if (
        expLabelA !== pdfWorkspace.labelA ||
        expLabelB !== pdfWorkspace.labelB ||
        clampVal(printVisual.valueA) !== pdfWorkspace.valueA ||
        clampVal(printVisual.valueB) !== pdfWorkspace.valueB ||
        (printVisual.items?.length ?? 0) !== (pdfWorkspace.items?.length ?? 0) ||
        expUnit !== pdfWorkspace.unitLabel
      ) {
        push(
          'pdf-parity-mismatch',
          'critical',
          actualDesc,
          `PDF k2-compare (${pdfDesc}) differs from print visual (${actualDesc}).`,
          pdfDesc
        );
      }
    }
  } else if (printVisual.kind === 'k2-shape-diagram') {
    if (pdfWorkspace.kind !== 'k2-shape-diagram') {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `Print visual ${actualDesc} mapped to mismatched PDF workspace (${pdfDesc}).`,
        pdfDesc
      );
    } else if (
      pdfWorkspace.variant !== printVisual.variant ||
      pdfWorkspace.shapeId !== printVisual.shapeId ||
      pdfWorkspace.shares !== printVisual.shares ||
      pdfWorkspace.shareShape !== printVisual.shareShape ||
      (printVisual.rotationDeg ?? undefined) !== (pdfWorkspace.rotationDeg ?? undefined)
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF k2-shape-diagram (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (
    printVisual.kind === 'g3-measurement-time' &&
    printVisual.variant === 'line-plot' &&
    printVisual.linePlotWholeValues &&
    printVisual.linePlotWholeValues.length > 0
  ) {
    if (pdfWorkspace.kind !== 'line-plot') {
      push(
        'pdf-parity-mismatch',
        'critical',
        'PDF line-plot workspace matching linePlotWholeValues',
        `Print visual g3-measurement-time(line-plot) mapped to ${pdfDesc} instead of line-plot.`,
        pdfDesc
      );
    } else {
      const rawInts = printVisual.linePlotWholeValues
        .filter((v) => Number.isFinite(v) && v >= 0 && v <= 100)
        .map((v) => Math.round(v));
      if (rawInts.length > 0) {
        const minInt = Math.min(...rawInts);
        let maxInt = Math.max(...rawInts);
        if (maxInt <= minInt) maxInt = minInt + 1;
        if (maxInt - minInt + 1 > 24) maxInt = minInt + 23;
        const countMap = new Map<number, number>();
        for (const n of rawInts) countMap.set(n, (countMap.get(n) ?? 0) + 1);
        const expLabels: string[] = [];
        const expCounts: number[] = [];
        for (let v = minInt; v <= maxInt && expLabels.length < 24; v++) {
          expLabels.push(String(v));
          expCounts.push(Math.min(15, countMap.get(v) ?? 0));
        }
        if (
          pdfWorkspace.labels.join(',') !== expLabels.join(',') ||
          (pdfWorkspace.counts ?? []).join(',') !== expCounts.join(',')
        ) {
          push(
            'pdf-parity-mismatch',
            'critical',
            `PDF line-plot labels=[${expLabels.join(',')}] counts=[${expCounts.join(',')}]`,
            `PDF line-plot (${pdfDesc}) does not match print linePlotWholeValues.`,
            pdfDesc
          );
        }
      }
    }
  } else if (printVisual.kind === 'box-division' && pdfWorkspace.kind === 'box-division') {
    if (
      printVisual.dividend !== pdfWorkspace.dividend ||
      printVisual.divisor !== pdfWorkspace.divisor
    ) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF box-division (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (printVisual.kind === 'whole-multiply' && pdfWorkspace.kind === 'area-model') {
    if (printVisual.a !== pdfWorkspace.factorA || printVisual.b !== pdfWorkspace.factorB) {
      push(
        'pdf-parity-mismatch',
        'critical',
        actualDesc,
        `PDF area-model (${pdfDesc}) differs from print visual (${actualDesc}).`,
        pdfDesc
      );
    }
  } else if (
    printVisual.kind === 'g4-place-value-decimals' &&
    printVisual.variant === 'hundredths-grid' &&
    printVisual.secondValue !== undefined
  ) {
    const expA = printVisual.value.trim().slice(0, 24);
    const expB = printVisual.secondValue.trim().slice(0, 24);
    if (
      pdfWorkspace.kind !== 'hundredths-grid' ||
      pdfWorkspace.shadedB === undefined ||
      pdfWorkspace.labelA !== expA ||
      pdfWorkspace.labelB !== expB
    ) {
      push(
        'pdf-parity-mismatch',
        'major',
        `Dual hundredths grids comparing ${expA} and ${expB}`,
        `PDF hundredths-grid (${pdfDesc}) does not preserve both shaded grids and labels (${expA}, ${expB}).`,
        pdfDesc
      );
    }
  }

  if (
    pdfWorkspace.kind === 'number-line' &&
    Array.isArray(pdfWorkspace.tickLabels) &&
    pdfWorkspace.tickLabels.length > 0 &&
    pdfWorkspace.tickLabels.every((lbl) => lbl.trim() === '')
  ) {
    push(
      'pdf-parity-mismatch',
      'major',
      `Labeled number-line with benchmark/endpoint labels matching ${printVisual.kind}`,
      `PDF number-line renders ${pdfWorkspace.min}..${pdfWorkspace.max} with all-empty tickLabels and omits prompt/benchmark values.`,
      pdfDesc
    );
  }

  return findings;
}

export function sortFindingsDeterministically(findings: MismatchFinding[]): MismatchFinding[] {
  return [...findings].sort((a, b) => {
    return (
      a.surface.localeCompare(b.surface) ||
      a.grade - b.grade ||
      a.generator.localeCompare(b.generator) ||
      a.category.localeCompare(b.category) ||
      a.prompt.localeCompare(b.prompt) ||
      a.id.localeCompare(b.id)
    );
  });
}
