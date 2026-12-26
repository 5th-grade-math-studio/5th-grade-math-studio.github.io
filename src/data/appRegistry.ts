import { GRADE_LIST, type GradeId } from './curriculum.ts';

export type AppDomain =
  | 'math'
  | 'ela'
  | 'phonics'
  | 'science'
  | 'game'
  | 'simulation'
  | 'tool';

export type AppModuleKind = 'studio' | 'tool' | 'subject-hub' | 'standalone';

export interface AppCapabilities {
  has4Modes: boolean;
  hasWorksheet: boolean;
  hasPrintLayout: boolean;
  hasReadAloud: boolean;
  hasBilingualGlossary: boolean;
  hasExitTicket?: boolean;
  hasWarmUp?: boolean;
  hasReviewPacket?: boolean;
  hasEarlyReader?: boolean;
  hasContainerQueryLayout?: boolean;
  hasDemoCustomLoader?: boolean;
}

export interface AppModuleEntry {
  id: string;
  path: string;
  title: string;
  domain: AppDomain;
  kind: AppModuleKind;
  grade?: GradeId;
  unitId?: string;
  unitNumber?: number;
  unitDir?: string;
  componentPath?: string;
  exportName?: string;
  capabilities: AppCapabilities;
  standards?: readonly string[];
  legacyAlias?: boolean;
}

export interface SubjectDefinition {
  id: AppDomain;
  label: string;
  basePath: string;
  enabled: boolean;
  engineDir?: string;
  defaultCapabilities: AppCapabilities;
  modules: readonly AppModuleEntry[];
}

export function DEFAULT_MATH_STUDIO_CAPABILITIES(grade: GradeId): AppCapabilities {
  return {
    has4Modes: true,
    hasWorksheet: true,
    hasPrintLayout: true,
    hasReadAloud: true,
    hasBilingualGlossary: true,
    hasExitTicket: true,
    hasWarmUp: true,
    hasReviewPacket: true,
    hasEarlyReader: grade <= 2,
    hasContainerQueryLayout: grade >= 3,
    hasDemoCustomLoader: true,
  };
}

function buildMathStudioId(path: string): string {
  const slug = path
    .replace(/^\/+/, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `math-${slug}`;
}

function parseStandardsList(standardsFull: string): readonly string[] {
  return standardsFull
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const MATH_STUDIO_MODULES: readonly AppModuleEntry[] = GRADE_LIST.flatMap((gradeEntry) =>
  gradeEntry.units.flatMap((unit) =>
    unit.studios.map((studio) => {
      const baseCaps = DEFAULT_MATH_STUDIO_CAPABILITIES(gradeEntry.grade);
      const capabilities: AppCapabilities = studio.capabilities
        ? { ...baseCaps, ...studio.capabilities }
        : baseCaps;
      const domain: AppDomain = studio.domain ?? gradeEntry.domain ?? 'math';
      return {
        id: buildMathStudioId(studio.path),
        path: studio.path,
        title: studio.title,
        domain,
        kind: 'studio' as const,
        grade: gradeEntry.grade,
        unitId: unit.id,
        unitNumber: unit.unitNumber,
        capabilities,
        standards: parseStandardsList(studio.standardsFull),
      };
    })
  )
);

const TOOL_DEFAULT_CAPABILITIES: AppCapabilities = {
  has4Modes: false,
  hasWorksheet: false,
  hasPrintLayout: false,
  hasReadAloud: true,
  hasBilingualGlossary: false,
};

const TOOL_MODULES: readonly AppModuleEntry[] = [
  {
    id: 'tool-warm-up',
    path: '/warm-up',
    title: 'Daily Warm-Up',
    domain: 'tool',
    kind: 'tool',
    componentPath: 'src/pages/WarmUpPage.tsx',
    exportName: 'WarmUpPage',
    capabilities: {
      has4Modes: false,
      hasWorksheet: false,
      hasPrintLayout: false,
      hasReadAloud: true,
      hasBilingualGlossary: false,
    },
  },
  {
    id: 'tool-exit-ticket',
    path: '/exit-ticket',
    title: 'Exit Ticket Check',
    domain: 'tool',
    kind: 'tool',
    componentPath: 'src/pages/ExitTicketPage.tsx',
    exportName: 'ExitTicketPage',
    capabilities: {
      has4Modes: false,
      hasWorksheet: false,
      hasPrintLayout: true,
      hasReadAloud: true,
      hasBilingualGlossary: false,
    },
  },
  {
    id: 'tool-review-packet',
    path: '/review-packet',
    title: 'Spiral Review Packet',
    domain: 'tool',
    kind: 'tool',
    componentPath: 'src/pages/ReviewPacketPage.tsx',
    exportName: 'ReviewPacketPage',
    capabilities: {
      has4Modes: false,
      hasWorksheet: false,
      hasPrintLayout: true,
      hasReadAloud: true,
      hasBilingualGlossary: false,
    },
  },
  {
    id: 'tool-word-problems',
    path: '/word-problems',
    title: 'Word Problem & PDF Studio',
    domain: 'tool',
    kind: 'tool',
    componentPath: 'src/pages/WordProblemStudioPage.tsx',
    exportName: 'WordProblemStudioPage',
    capabilities: {
      has4Modes: false,
      hasWorksheet: false,
      hasPrintLayout: true,
      hasReadAloud: true,
      hasBilingualGlossary: true,
    },
  },
];

// Extensible hooks for contract-first scaffolded modules and subjects
export const EXTRA_APP_MODULES: readonly AppModuleEntry[] = [];
export const EXTRA_SUBJECTS: readonly SubjectDefinition[] = [];

function buildSubjectRegistry(): Readonly<Partial<Record<AppDomain, SubjectDefinition>>> {
  const registry: Partial<Record<AppDomain, SubjectDefinition>> = {
    math: {
      id: 'math',
      label: 'Elementary Math (K–5)',
      basePath: '/',
      enabled: true,
      engineDir: 'src/math',
      defaultCapabilities: DEFAULT_MATH_STUDIO_CAPABILITIES(5),
      modules: MATH_STUDIO_MODULES,
    },
    tool: {
      id: 'tool',
      label: 'Classroom Tools',
      basePath: '/',
      enabled: true,
      defaultCapabilities: TOOL_DEFAULT_CAPABILITIES,
      modules: TOOL_MODULES,
    },
  };

  for (const subject of EXTRA_SUBJECTS) {
    const existing = registry[subject.id];
    if (!existing) {
      registry[subject.id] = {
        ...subject,
        modules: [...subject.modules],
      };
    } else {
      const seenPaths = new Set(existing.modules.map((m) => m.path));
      const merged = [
        ...existing.modules,
        ...subject.modules.filter((m) => !seenPaths.has(m.path)),
      ];
      registry[subject.id] = {
        ...existing,
        ...subject,
        modules: merged,
      };
    }
  }

  for (const extraMod of EXTRA_APP_MODULES) {
    const target = registry[extraMod.domain];
    if (target && !target.modules.some((m) => m.path === extraMod.path)) {
      registry[extraMod.domain] = {
        ...target,
        modules: [...target.modules, extraMod],
      };
    }
  }

  return registry;
}

export const SUBJECT_REGISTRY: Readonly<Partial<Record<AppDomain, SubjectDefinition>>> =
  buildSubjectRegistry();

function buildAppRegistry(): readonly AppModuleEntry[] {
  const seenPaths = new Set<string>();
  const entries: AppModuleEntry[] = [];

  for (const subject of Object.values(SUBJECT_REGISTRY)) {
    if (!subject) continue;
    for (const mod of subject.modules) {
      if (seenPaths.has(mod.path)) continue;
      seenPaths.add(mod.path);
      entries.push(mod);
    }
  }

  for (const extraMod of EXTRA_APP_MODULES) {
    if (seenPaths.has(extraMod.path)) continue;
    seenPaths.add(extraMod.path);
    entries.push(extraMod);
  }

  return entries;
}

export const APP_REGISTRY: readonly AppModuleEntry[] = buildAppRegistry();

export const APP_REGISTRY_BY_PATH: ReadonlyMap<string, AppModuleEntry> = new Map(
  APP_REGISTRY.map((entry) => [entry.path, entry])
);

export function getAppModule(path: string): AppModuleEntry | undefined {
  return APP_REGISTRY_BY_PATH.get(path);
}

export function getModulesByCapability(
  cap: keyof AppCapabilities,
  domain?: AppDomain
): readonly AppModuleEntry[] {
  return APP_REGISTRY.filter(
    (entry) =>
      entry.capabilities[cap] === true && (domain === undefined || entry.domain === domain)
  );
}

export function getModulesByDomain(domain: AppDomain): readonly AppModuleEntry[] {
  return APP_REGISTRY.filter((entry) => entry.domain === domain);
}

export function getActiveDomains(): readonly AppDomain[] {
  const domains = new Set<AppDomain>();
  for (const entry of APP_REGISTRY) {
    domains.add(entry.domain);
  }
  return Array.from(domains);
}
