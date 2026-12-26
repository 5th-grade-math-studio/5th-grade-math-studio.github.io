import type { GradeId } from '../../data/curriculum.ts';
import { formatQuarterInches } from '../../math/g3MeasurementTime.ts';
import { worksheetVisualToPdfWorkspace } from '../../math/printWorkspace.ts';
import {
  getWorksheetUiStrings,
  type SupportedLanguage,
} from '../../math/spanishRemixLabels.ts';
import type { PdfWorksheetRequest } from '../../services/cloudApi.ts';
import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from './types.ts';

export function formatWorksheetPromptForPdf(
  problem: WorksheetProblem,
  language: SupportedLanguage = 'en'
): string {
  const base = problem.prompt.trim();
  const visual = problem.visual;
  const isEs = language === 'es';

  switch (visual.kind) {
    case 'g3-scaled-graphs': {
      const stepWord =
        visual.graphType === 'picture'
          ? isEs
            ? 'símbolo'
            : 'symbol'
          : isEs
            ? 'paso de cuadrícula'
            : 'grid step';
      const cats = visual.categories
        .map((c) => {
          const countWord =
            visual.graphType === 'picture'
              ? c.iconCount === 1
                ? isEs
                  ? 'símbolo'
                  : 'symbol'
                : isEs
                  ? 'símbolos'
                  : 'symbols'
              : c.iconCount === 1
                ? isEs
                  ? 'paso'
                  : 'step'
                : isEs
                  ? 'pasos'
                  : 'steps';
          return `${c.label}: ${c.iconCount} ${countWord}`;
        })
        .join(', ');
      return (
        isEs
          ? `${base} Datos (1 ${stepWord} = ${visual.scale} ${visual.symbolLabel}): ${cats}.`
          : `${base} Data (1 ${stepWord} = ${visual.scale} ${visual.symbolLabel}): ${cats}.`
      ).slice(0, 600);
    }

    case 'g3-shapes-perimeter': {
      if (visual.variant === 'missing-side' && visual.sides && visual.sides.length > 0) {
        const knownSides = visual.sides.filter((_, idx) => idx !== visual.missingIndex);
        if (knownSides.length > 0) {
          return `${base} ${isEs ? 'Lados conocidos' : 'Known sides'}: ${knownSides.join(', ')}.`.slice(
            0,
            600
          );
        }
      }
      return base.slice(0, 600);
    }

    case 'g3-fractions-number-line': {
      if (visual.variant === 'number-line') {
        const maxWhole = visual.maxWhole ?? 1;
        const stepWord = visual.numA === 1 ? 'step' : 'steps';
        return `${base} Number line: each whole from 0 to ${maxWhole} has ${visual.denA} equal spaces; point is ${visual.numA} ${stepWord} right of 0.`.slice(
          0,
          600
        );
      }
      return base.slice(0, 600);
    }

    case 'g3-measurement-time': {
      if (visual.variant === 'clock') {
        const h = ((visual.hour ?? 12) % 12) || 12;
        const m = Math.max(0, Math.min(59, Math.round(visual.minute ?? 0)));
        const minMark = Math.floor(m / 5) || 12;
        const remMin = m % 5;
        const hourDesc = m === 0 ? `hour hand points at ${h}` : `hour hand is past ${h}`;
        const minDesc =
          remMin === 0
            ? `minute hand points directly at ${minMark}`
            : `minute hand is ${remMin} ${remMin === 1 ? 'tick' : 'ticks'} past ${minMark}`;
        return `${base} Clock hands: ${hourDesc}; ${minDesc}.`.slice(0, 600);
      }

      if (visual.variant === 'ruler') {
        const q = Math.max(0, Math.round(visual.quarterInches ?? 0));
        const wholes = Math.floor(q / 4);
        const remQ = q % 4;
        const wholeWord = wholes === 1 ? 'inch' : 'inches';
        const markWord = remQ === 1 ? 'mark' : 'marks';
        return `${base} Ruler reading: starts at 0, passes ${wholes} whole ${wholeWord}, and reaches ${remQ} quarter-inch ${markWord} past ${wholes}.`.slice(
          0,
          600
        );
      }

      if (visual.variant === 'line-plot') {
        const raw = (visual.linePlotQuarters ?? []).filter((q) => Number.isFinite(q));
        const counts = new Map<number, number>();
        for (const q of raw) {
          counts.set(q, (counts.get(q) ?? 0) + 1);
        }
        const sorted = Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
        if (sorted.length > 0) {
          const summary = sorted
            .map(([q, count]) => `${formatQuarterInches(q)} (${count} ${count === 1 ? 'X' : 'Xs'})`)
            .join(', ');
          return `${base} Line plot X-marks (in): ${summary}.`.slice(0, 600);
        }
        return base.slice(0, 600);
      }

      if (visual.variant === 'beaker') {
        const unit = visual.unit ?? 'mL';
        if (visual.secondValue !== undefined) {
          return `${base} Beaker A: ${visual.measureValue ?? 0} ${unit}, Beaker B: ${visual.secondValue} ${unit}.`.slice(
            0,
            600
          );
        }
        const maxVal = Math.max(1, visual.measureMax ?? (unit === 'L' ? 10 : 1000));
        const val = Math.max(0, Math.min(maxVal, visual.measureValue ?? 0));
        const majorSections = maxVal >= 100 ? 5 : Math.max(1, Math.round(maxVal));
        const ticksPerSection = maxVal >= 100 ? 4 : 1;
        const majorStep = maxVal / majorSections;
        const tickStep = majorStep / ticksPerSection;
        const majorCount = Math.floor(val / majorStep);
        const remTicks = Math.round((val - majorCount * majorStep) / tickStep);
        const parts: string[] = [];
        if (majorCount > 0) {
          parts.push(`${majorCount} major ${majorCount === 1 ? 'mark' : 'marks'}`);
        }
        if (remTicks > 0) {
          parts.push(`${remTicks} small ${remTicks === 1 ? 'tick' : 'ticks'}`);
        }
        const posDesc = parts.length > 0 ? `${parts.join(' and ')} above 0` : 'at 0';
        return `${base} Beaker (0–${maxVal.toLocaleString('en-US')} ${unit}, ${majorSections} equal major intervals with ${ticksPerSection} ${ticksPerSection === 1 ? 'tick' : 'ticks'} each): water line is ${posDesc}.`.slice(
          0,
          600
        );
      }

      if (visual.variant === 'scale') {
        const unit = visual.unit ?? 'g';
        if (visual.secondValue !== undefined) {
          return `${base} Scale A: ${visual.measureValue ?? 0} ${unit}, Scale B: ${visual.secondValue} ${unit}.`.slice(
            0,
            600
          );
        }
        const maxVal = Math.max(1, visual.measureMax ?? (unit === 'kg' ? 10 : 1000));
        const val = Math.max(0, Math.min(maxVal, visual.measureValue ?? 0));
        if (maxVal >= 100) {
          const majorStep = maxVal / 5;
          const tickStep = maxVal / 20;
          const majorCount = Math.floor(val / majorStep);
          const remTicks = Math.round((val - majorCount * majorStep) / tickStep);
          const parts: string[] = [];
          if (majorCount > 0) {
            parts.push(`${majorCount} major ${majorCount === 1 ? 'interval' : 'intervals'}`);
          }
          if (remTicks > 0) {
            parts.push(`${remTicks} small ${remTicks === 1 ? 'tick' : 'ticks'}`);
          }
          const posDesc = parts.length > 0 ? `${parts.join(' and ')} clockwise from 0` : 'at 0';
          return `${base} Scale (0–${maxVal.toLocaleString('en-US')} ${unit} dial, 5 major intervals of 4 ticks each): pointer is ${posDesc}.`.slice(
            0,
            600
          );
        }
        const half = Math.floor(maxVal / 2);
        const posDesc =
          val === half
            ? 'at the top half-mark'
            : val > half
              ? `${val - half} ${val - half === 1 ? 'mark' : 'marks'} past the top half-mark`
              : `${val} ${val === 1 ? 'mark' : 'marks'} clockwise from 0`;
        return `${base} Scale (0–${maxVal} ${unit} dial with ${maxVal} equal marks): pointer is ${posDesc}.`.slice(
          0,
          600
        );
      }

      return base.slice(0, 600);
    }

    case 'g4-angles-shapes': {
      if (visual.variant === 'protractor') {
        const deg = Math.max(0, Math.min(180, Math.round(visual.angleA)));
        const rem = deg % 10;
        const tens = Math.floor(deg / 10);
        const rayDesc =
          rem === 0
            ? `${tens} ten-degree ${tens === 1 ? 'mark' : 'marks'}`
            : `${rem}° past ${tens * 10}°`;
        return `${base} Protractor: base ray at 0°, second ray at ${rayDesc}.`.slice(0, 600);
      }
      return base.slice(0, 600);
    }

    case 'coordinate-plane': {
      if (visual.variant === 'read') {
        const pt = visual.points[0];
        if (pt) {
          return `${base} Start at (0, 0): move ${pt.x} ${pt.x === 1 ? 'unit' : 'units'} right along the x-axis, then ${pt.y} ${pt.y === 1 ? 'unit' : 'units'} up along the y-axis.`.slice(
            0,
            600
          );
        }
      }
      return base.slice(0, 600);
    }

    default:
      return base.slice(0, 600);
  }
}

export function selectWorkStyle(visual: WorksheetVisual): 'box' | 'grid' | 'lines' {
  if (
    visual.kind === 'coordinate-plane' ||
    visual.kind === 'whole-multiply' ||
    visual.kind === 'g3-area-multiplication' ||
    visual.kind === 'decimals-multiply' ||
    (visual.kind === 'g3-equal-groups' && visual.variant === 'array') ||
    (visual.kind === 'g4-place-value-decimals' && visual.variant === 'hundredths-grid') ||
    (visual.kind === 'g4-multi-digit-ops' &&
      (visual.variant === 'area-1d' || visual.variant === 'area-2d'))
  ) {
    return 'grid';
  }
  return 'box';
}

export function resolveWorksheetGrade(spec: WorksheetSpec): GradeId {
  if (/\bKindergarten\b|\bGrade\s*K\b|\bK\.[A-Z]/i.test(spec.subtitle)) return 0;
  if (/\bGrade\s*1\b|\b1\.[A-Z]/i.test(spec.subtitle)) return 1;
  if (/\bGrade\s*2\b|\b2\.[A-Z]/i.test(spec.subtitle)) return 2;
  if (/\bGrade\s*3\b|\b3\.[A-Z]/i.test(spec.subtitle)) return 3;
  if (/\bGrade\s*4\b|\b4\.[A-Z]/i.test(spec.subtitle)) return 4;
  if (/\bGrade\s*5\b|\b5\.[A-Z]/i.test(spec.subtitle)) return 5;
  const firstKind = spec.problems[0]?.visual.kind ?? '';
  if (firstKind.startsWith('g3-')) return 3;
  if (firstKind.startsWith('g4-')) return 4;
  if (firstKind.startsWith('gk-')) return 0;
  if (firstKind.startsWith('g1-')) return 1;
  if (firstKind.startsWith('g2-')) return 2;
  if (firstKind === 'coin-tray' || firstKind === 'ruler-measure') return 2;
  if (firstKind === 'ten-frame' || firstKind === 'number-bond') return 0;
  if (firstKind === 'base-ten-chart' || firstKind === 'open-number-line' || firstKind === 'clock-face') {
    return 1;
  }
  return 5;
}

export function extractUnitLabel(spec: WorksheetSpec): string {
  const unitMatch = spec.subtitle.match(/\bUnit\s+\d+[A-Z]?\b/i);
  const raw = unitMatch?.[0] ?? spec.title;
  const cleaned = raw.trim().replace(/[,.;:)\s]+$/, '');
  return (cleaned || 'Worksheet').slice(0, 60);
}

export function extractStandards(subtitle: string): string {
  const matches = subtitle.match(/\b(?:K|[1-5])\.[A-Z]{1,3}(?:\.[A-Z0-9\u2013-]+)*/gi) ?? [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const m of matches) {
    const token = m.replace(/[,.;:)\s-]+$/, '');
    if (!token || seen.has(token)) continue;
    seen.add(token);
    cleaned.push(token);
  }
  if (cleaned.length === 0) return 'CCSS';
  return cleaned
    .join(', ')
    .slice(0, 40)
    .replace(/[,.;:\s]+$/, '') || 'CCSS';
}

export function buildWorksheetPdfRequest(spec: WorksheetSpec): PdfWorksheetRequest {
  const grade = resolveWorksheetGrade(spec);
  const unitLabel = extractUnitLabel(spec);
  const standard = extractStandards(spec.subtitle);
  const language: SupportedLanguage = spec.language ?? 'en';
  const ui = getWorksheetUiStrings(language);

  return {
    title: spec.title.slice(0, 120),
    subtitle: spec.subtitle.slice(0, 160),
    directions: spec.directions.slice(0, 400),
    grade,
    language,
    includeAnswerKey: true,
    problems: spec.problems.slice(0, 8).map((p) => {
      const workspace = worksheetVisualToPdfWorkspace(p.visual, { language });
      const promptText = workspace
        ? p.prompt.trim().slice(0, 600)
        : formatWorksheetPromptForPdf(p, language);
      return {
        id: p.id,
        unitLabel: language === 'es' ? `${ui.standardLabel}: ${unitLabel}`.slice(0, 60) : unitLabel,
        standard,
        prompt: promptText,
        expectedDisplay: p.answer.slice(0, 80),
        hint: p.stepsSummary.slice(0, 400),
        workStyle: selectWorkStyle(p.visual),
        ...(workspace ? { workspace } : {}),
      };
    }),
  };
}
