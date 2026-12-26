import type { AppCapabilities, AppDomain, AppModuleEntry } from '../data/appRegistry.ts';

export type AuditLayer = 'universal' | 'domain';

export interface AuditCheckContext {
  repoRoot: string;
  isCiMode: boolean;
  activeDomains: readonly AppDomain[];
  modules: readonly AppModuleEntry[];
  getModulesByCapability: (
    cap: keyof AppCapabilities,
    domain?: AppDomain
  ) => readonly AppModuleEntry[];
  getModulesByDomain: (domain: AppDomain) => readonly AppModuleEntry[];
}

export interface AuditCheckOutcome {
  id: string;
  name: string;
  layer: AuditLayer;
  domain?: AppDomain;
  status: 'PASS' | 'FAIL' | 'SKIP';
  durationMs: number;
  summary: string;
  details?: string[];
  checkedCount?: number;
  findingCount?: number;
}

export interface DomainAuditPlugin {
  readonly id: string;
  readonly domain: AppDomain;
  readonly displayName: string;
  readonly description: string;
  readonly requiredSuites?: readonly string[];
  readonly isApplicable?: (ctx: AuditCheckContext) => boolean;
  runChecks: (ctx: AuditCheckContext) => Promise<AuditCheckOutcome[]> | AuditCheckOutcome[];
}

export interface ElaPhonicsAuditChecks {
  readonly domain: 'ela' | 'phonics';
  readonly verifyDecodabilityBounds: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifyReadAloudNoAutoplay: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifyComprehensionAnswerKey: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
}

export interface ScienceAuditChecks {
  readonly domain: 'science';
  readonly verifyUnitConsistency: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifySimulationDeterminism: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifySafetyClaimHygiene: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
}

export interface GameSimulationAuditChecks {
  readonly domain: 'game' | 'simulation';
  readonly verifySeededRngDeterminism: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifyZeroPersistentStorage: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifyInputAndTouchTargetBounds: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
  readonly verifyInMemoryScoreReset: (
    ctx: AuditCheckContext
  ) => Promise<AuditCheckOutcome> | AuditCheckOutcome;
}

export interface NodeDirEntryLike {
  name: string;
  isDirectory: () => boolean;
  isFile: () => boolean;
  isSymbolicLink: () => boolean;
}

export interface NodeStatLike {
  size: number;
  mtimeMs: number;
  isDirectory: () => boolean;
  isFile: () => boolean;
}

export interface NodeFsLike {
  existsSync: (filePath: string) => boolean;
  readFileSync: ((filePath: string, encoding: 'utf8') => string) &
    ((filePath: string) => Uint8Array);
  readdirSync: ((dirPath: string) => string[]) &
    ((dirPath: string, opts: { withFileTypes: true }) => NodeDirEntryLike[]);
  statSync: (filePath: string) => NodeStatLike;
}

export interface NodePathLike {
  dirname: (p: string) => string;
  join: (...parts: string[]) => string;
  relative: (from: string, to: string) => string;
  resolve: (...parts: string[]) => string;
}

export interface NodeUrlLike {
  fileURLToPath: (url: string | URL) => string;
  pathToFileURL: (filePath: string) => URL;
}

export interface NodeHashLike {
  update: (data: string | Uint8Array, inputEncoding?: 'utf8') => NodeHashLike;
  digest: (encoding: 'hex' | 'base64') => string;
}

export interface NodeCryptoLike {
  createHash: (algorithm: 'sha256' | 'sha384') => NodeHashLike;
}

export interface NodeSpawnSyncResultLike {
  status: number | null;
  stdout: string | null;
  stderr: string | null;
  error?: Error;
}

export interface NodeChildProcessLike {
  spawnSync: (
    command: string,
    args: readonly string[],
    options?: {
      cwd?: string;
      env?: Record<string, string | undefined>;
      encoding?: 'utf8';
      maxBuffer?: number;
    }
  ) => NodeSpawnSyncResultLike;
}

export interface NodeProcessLike {
  cwd: () => string;
  execPath: string;
  env: Record<string, string | undefined>;
  getBuiltinModule?: (id: string) => unknown;
}
