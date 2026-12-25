import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GRADE_ACCENTS,
  GRADE_LIST,
  formatGradeParam,
  getCurriculumTotals,
  type GradeId,
} from '../src/data/curriculum.ts';
import { MATH_GLOSSARY_ENTRIES } from '../src/data/mathGlossary.ts';
import {
  generateExitTicket,
  getDefaultTopicForGrade,
  type ExitTicketTopic,
} from '../src/math/exitTicket.ts';
import { deriveTopicPdfWorkspace, deriveTopicPrintVisual } from '../src/math/printWorkspace.ts';
import { getWarmUpPrompts, type WarmUpUnitNumber } from '../src/math/warmUp.ts';

const SITE_ORIGIN = 'https://elementarymath.org';
const SOURCE_REPO_PATH = 'c:\\Users\\david\\OneDrive\\Documents\\5th-Grade-Math-Studio';
const CCSS_ATTRIBUTION =
  '© Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_OUT_PATH = path.join(__dirname, 'out', 'k5-curriculum-manifest.json');

const GRADE_HEX: Record<GradeId, { solid: string; hover: string; bg: string; border: string; text: string }> = {
  0: { solid: '#BE123C', hover: '#9F1239', bg: '#FFF1F2', border: '#FDA4AF', text: '#9F1239' },
  1: { solid: '#0369A1', hover: '#075985', bg: '#F0F9FF', border: '#7DD3FC', text: '#075985' },
  2: { solid: '#047857', hover: '#065F46', bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46' },
  3: { solid: '#B45309', hover: '#92400E', bg: '#FFFBEB', border: '#FCD34D', text: '#92400E' },
  4: { solid: '#4F46E5', hover: '#4338CA', bg: '#EEF2FF', border: '#A5B4FC', text: '#3730A3' },
  5: { solid: '#0F766E', hover: '#115E59', bg: '#F0FDFA', border: '#5EEAD4', text: '#115E59' },
};

function toFullUrl(routePath: string): string {
  if (!routePath || routePath === '/') return `${SITE_ORIGIN}/`;
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${SITE_ORIGIN}/#${normalized}`;
}

function toUnitExitTicketTopic(grade: GradeId, unitNumber: number): ExitTicketTopic {
  if (grade === 0) return `gk-unit-${unitNumber}` as ExitTicketTopic;
  if (grade === 5) return `unit-${unitNumber}` as ExitTicketTopic;
  return `g${grade}-unit-${unitNumber}` as ExitTicketTopic;
}

export function buildK5CurriculumManifest() {
  const totals = getCurriculumTotals(GRADE_LIST);

  const grades = GRADE_LIST.map((gradeEntry) => {
    const g: GradeId = gradeEntry.grade;
    const gradeParam = formatGradeParam(g);
    const accent = GRADE_ACCENTS[g];
    const hex = GRADE_HEX[g];
    const exitTicketMixedTopic = getDefaultTopicForGrade(g);

    const glossaryTermIds = MATH_GLOSSARY_ENTRIES.filter((entry) =>
      entry.unitRefs.some((ref) => ref.grade === g)
    ).map((entry) => entry.id);

    const units = gradeEntry.units.map((unit) => {
      const unitNumber = unit.unitNumber as WarmUpUnitNumber;
      const exitTicketTopic = toUnitExitTicketTopic(g, unitNumber);
      const seed = 2026000 + g * 100 + unitNumber;

      const standards = Array.from(
        new Set(
          unit.studios.flatMap((s) =>
            s.standardsFull
              .split(',')
              .map((code) => code.trim())
              .filter(Boolean)
          )
        )
      );

      const studios = unit.studios.map((s) => ({
        title: s.title,
        desc: s.desc,
        path: s.path,
        url: toFullUrl(s.path),
        standardTag: s.standardTag,
        standardsFull: s.standardsFull,
        skillsSummary: s.skillsSummary,
      }));

      const glossaryTerms = MATH_GLOSSARY_ENTRIES.filter((entry) =>
        entry.unitRefs.some((ref) => ref.grade === g && ref.unitNumber === unitNumber)
      ).map((entry) => ({
        id: entry.id,
        termEn: entry.termEn,
        termEs: entry.termEs,
        defEn: entry.defEn,
        defEs: entry.defEs,
        example: entry.example,
        roleClass: entry.roleClass,
      }));

      const sampleProblems = generateExitTicket(exitTicketTopic, 4, seed).map((q) => {
        const printVisual = deriveTopicPrintVisual(exitTicketTopic, q.prompt, q.standard);
        const pdfWorkspace = deriveTopicPdfWorkspace(exitTicketTopic, q.prompt, q.standard);
        return {
          id: q.id,
          prompt: q.prompt,
          hint: q.hint,
          expectedDisplay: q.expectedDisplay,
          standard: q.standard,
          inputKind: q.inputKind,
          ...(q.choices ? { choices: q.choices } : {}),
          ...(printVisual ? { printVisual } : {}),
          ...(pdfWorkspace ? { pdfWorkspace } : {}),
        };
      });

      const mentalMathPrompts = getWarmUpPrompts(g, unitNumber, 'mental-math');
      const findErrorPrompts = getWarmUpPrompts(g, unitNumber, 'find-error');
      const sampleWarmUps = [mentalMathPrompts[0], findErrorPrompts[0]]
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .map((w) => ({
          routine: w.routine,
          standard: w.standard,
          headline: w.headline,
          stimulus: w.stimulus,
          revealAnswer: w.revealAnswer,
          revealStrategies: [...w.revealStrategies],
        }));

      return {
        id: unit.id,
        unitNumber: unit.unitNumber,
        emoji: unit.emoji,
        title: unit.title,
        summary: unit.summary,
        exitTicketTopic,
        standards,
        studios,
        glossaryTerms,
        sampleProblems,
        sampleWarmUps,
      };
    });

    return {
      grade: g,
      label: gradeEntry.label,
      shortLabel: gradeEntry.shortLabel,
      gradeParam,
      ccssPrefix: accent.ccssPrefix,
      hubPath: gradeEntry.hubPath,
      hubUrl: toFullUrl(gradeEntry.hubPath),
      routePrefix: accent.routePrefix,
      earlyReaderDefault: g <= 2,
      tagline: gradeEntry.tagline,
      exitTicketMixedTopic,
      accent: {
        badgeCls: accent.badgeCls,
        accentBorder: accent.accentBorder,
        accentBg: accent.accentBg,
        accentText: accent.accentText,
        buttonCls: accent.buttonCls,
        hex,
      },
      glossaryTermIds,
      units,
    };
  });

  const glossary = MATH_GLOSSARY_ENTRIES.map((entry) => ({
    id: entry.id,
    termEn: entry.termEn,
    termEs: entry.termEs,
    defEn: entry.defEn,
    defEs: entry.defEs,
    example: entry.example,
    roleClass: entry.roleClass,
    unitRefs: entry.unitRefs.map((ref) => ({
      grade: ref.grade,
      unitNumber: ref.unitNumber,
      studioPath: ref.studioPath,
      studioUrl: toFullUrl(ref.studioPath),
    })),
  }));

  return {
    schemaVersion: '1.0.0',
    siteOrigin: SITE_ORIGIN,
    sourceRepoPath: SOURCE_REPO_PATH,
    refreshCommand: 'npm.cmd run export:k5-manifest',
    totals: {
      gradeCount: totals.gradeCount,
      unitCount: totals.unitCount,
      studioCount: totals.studioCount,
      glossaryCount: glossary.length,
      gradeRangeLabel: totals.gradeRangeLabel,
    },
    guardrails: {
      ccssAttribution: CCSS_ATTRIBUTION,
      forbiddenTerms: ['Amplify', 'AI', 'Gemini', 'LLM', 'Powered by AI'],
      freeSiteRule:
        'https://elementarymath.org/ stays 100% free, ad-free, login-free, zero-data, and free of store or purchase links.',
      storeCrossLinkRule:
        'Strictly same-store cross-links only (never link Gumroad from TpT or TpT from Gumroad). Never select TpT Exclusive Seller.',
      nonSpoilingWorkspaceRule:
        'Every printable student worksheet/PDF must match its math topic with a structured non-spoiling workspace (never leak answers via pre-counted boxes, ticks, shaded regions, or digital clock readouts).',
      repoBoundaryRule:
        'TpT Studio must treat 5th-Grade-Math-Studio as read-only (Rule #0). Never modify src/ or dist/.',
    },
    designSystem: {
      palette: {
        bgCream: '#FAF7F2',
        dotGrid: '#E5DED2',
        surfaceCard: '#FFFFFF',
        surfaceStrip: '#F5F1EA',
        borderWarm: '#DFD7CB',
        ink: '#1E293B',
        inkMuted: '#475569',
        brandTeal: '#0F766E',
        brandTealBright: '#14B8A6',
      },
      mathRoles: [
        {
          id: 'slate',
          label: 'Whole / Total',
          bg: '#EEF2F6',
          border: '#CBD5E1',
          ink: '#1E293B',
        },
        {
          id: 'amber',
          label: 'Part / Divisor',
          bg: '#FEF3C7',
          border: '#F59E0B',
          ink: '#92400E',
        },
        {
          id: 'emerald',
          label: 'Answer / Match',
          bg: '#D1FAE5',
          border: '#10B981',
          ink: '#065F46',
        },
        {
          id: 'rose',
          label: 'Take Away / Product',
          bg: '#FFE4E6',
          border: '#FB7185',
          ink: '#9F1239',
        },
        {
          id: 'indigo',
          label: 'Regroup / Pattern',
          bg: '#E0E7FF',
          border: '#6366F1',
          ink: '#3730A3',
        },
      ],
      gradeAccents: GRADE_LIST.map((entry) => ({
        grade: entry.grade,
        label: entry.label,
        shortLabel: entry.shortLabel,
        badgeCls: GRADE_ACCENTS[entry.grade].badgeCls,
        hex: GRADE_HEX[entry.grade],
      })),
    },
    manipulatives: [
      {
        name: 'TenFrameSvg',
        file: 'src/components/manipulatives/TenFrameSvg.tsx',
        grades: [0, 1, 2],
        description: '5-frame, 10-frame, and double 20-frame with two-color counters and dashed empty slots.',
      },
      {
        name: 'RekenrekSvg',
        file: 'src/components/manipulatives/RekenrekSvg.tsx',
        grades: [0, 1, 2],
        description: '20-bead and 100-bead 5-grouped red/white counting rack.',
      },
      {
        name: 'NumberBondSvg',
        file: 'src/components/manipulatives/NumberBondSvg.tsx',
        grades: [0, 1, 2],
        description: 'Whole / part-part diagram with dashed unknown ? slots.',
      },
      {
        name: 'BaseTenBlocksSvg',
        file: 'src/components/manipulatives/BaseTenBlocksSvg.tsx',
        grades: [0, 1, 2],
        description: 'Hundreds flats, tens rods, and ones cubes with regroup/unbundle visual cues.',
      },
      {
        name: 'OpenNumberLineSvg',
        file: 'src/components/manipulatives/OpenNumberLineSvg.tsx',
        grades: [1, 2],
        description: '0–10, 0–20, 0–100, and 0–1,000 jump-arc line (+10, +1, -10, -1).',
      },
      {
        name: 'CoinsAndClockSvg',
        file: 'src/components/manipulatives/CoinsAndClockSvg.tsx',
        grades: [1, 2],
        description: 'US coins tray (1¢, 5¢, 10¢, 25¢) and analog clock (hour, half-hour, 5-min marks).',
      },
      {
        name: 'PictureBarRulerSvg',
        file: 'src/components/manipulatives/PictureBarRulerSvg.tsx',
        grades: [0, 1, 2],
        description: 'Unscaled picture/bar graphs, cm/inch ruler, and 2D/3D shape partitioner.',
      },
    ],
    workspaceReference: {
      k2Kinds: [
        'ten-frame',
        'number-bond',
        'base-ten-chart',
        'open-number-line',
        'coin-tray',
        'clock-face',
        'ruler-measure',
        'k2-compare',
        'k2-shape-diagram',
      ],
      g3To5Kinds: [
        'box-division',
        'whole-multiply',
        'powers-of-ten',
        'decimals-place-value',
        'decimals-add-sub',
        'decimals-multiply',
        'decimals-divide',
        'fractions-division',
        'fractions-ops',
        'fractions-unlike',
        'volume',
        'coordinate-plane',
        'g3-equal-groups',
        'g3-scaled-graphs',
        'g3-area-multiplication',
        'g3-add-sub-1000',
        'g3-multiplication-division',
        'g3-fractions-number-line',
        'g3-measurement-time',
        'g3-shapes-perimeter',
        'g4-factors-multiples',
        'g4-fraction-equivalence',
        'g4-fraction-operations',
        'g4-place-value-decimals',
        'g4-comparison-measurement',
        'g4-multi-digit-ops',
        'g4-angles-shapes',
      ],
      sourceFiles: {
        types: 'src/components/worksheet/types.ts',
        k2Renderer: 'src/components/worksheet/renderK2Visual.tsx',
        g3Renderer: 'src/components/worksheet/renderG3Visual.tsx',
        g4Renderer: 'src/components/worksheet/renderG4Visual.tsx',
        g5Renderer: 'src/components/worksheet/renderG5Visual.tsx',
        cloudPdfWorkspaces: 'server/src/services/pdfWorkspaces.ts',
        printWorkspaceIndex: 'src/math/printWorkspace/index.ts',
      },
    },
    grades,
    glossary,
  };
}

export type K5CurriculumManifest = ReturnType<typeof buildK5CurriculumManifest>;

export function writeK5CurriculumManifest(outPath: string = DEFAULT_OUT_PATH): K5CurriculumManifest {
  const manifest = buildK5CurriculumManifest();
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const manifest = writeK5CurriculumManifest();
  const sizeKb = (fs.statSync(DEFAULT_OUT_PATH).size / 1024).toFixed(1);
  console.log(
    `Exported K-5 manifest: ${DEFAULT_OUT_PATH} (${manifest.totals.gradeCount} grades, ${manifest.totals.unitCount} units, ${manifest.totals.studioCount} studios, ${manifest.totals.glossaryCount} glossary terms, ${sizeKb} KB)`
  );
}
