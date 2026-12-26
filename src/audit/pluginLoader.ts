/// <reference types="vite/client" />
import type { AppDomain } from '../data/appRegistry.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
  NodeUrlLike,
} from './types.ts';

const VALID_DOMAINS = new Set<AppDomain>([
  'math',
  'ela',
  'phonics',
  'science',
  'game',
  'simulation',
  'tool',
]);

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function resolveDefaultPluginsDir(): string {
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!pathMod) {
    throw new Error('node:path builtin is required to discover domain plugins.');
  }
  if (urlMod && typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')) {
    const currentDir = pathMod.dirname(urlMod.fileURLToPath(import.meta.url));
    return pathMod.join(currentDir, 'plugins');
  }
  if (proc) {
    return pathMod.join(proc.cwd(), 'src', 'audit', 'plugins');
  }
  throw new Error('Unable to resolve domain plugins directory.');
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function extractPluginFromModule(
  mod: Record<string, unknown>,
  fileLabel: string
): DomainAuditPlugin {
  if (!isObjectRecord(mod)) {
    throw new Error(`Plugin module "${fileLabel}" did not evaluate to a module object.`);
  }

  const candidateObjects = new Set<unknown>();
  if ('domainPlugin' in mod) {
    candidateObjects.add(mod.domainPlugin);
  }
  for (const [exportKey, exportVal] of Object.entries(mod)) {
    if (exportKey === 'domainPlugin') continue;
    if (!isObjectRecord(exportVal)) continue;
    if (typeof exportVal.runChecks === 'function') {
      candidateObjects.add(exportVal);
    } else if (
      exportKey === 'default' &&
      ('id' in exportVal || 'domain' in exportVal || 'displayName' in exportVal)
    ) {
      candidateObjects.add(exportVal);
    }
  }

  const candidates = [...candidateObjects];
  if (candidates.length === 0) {
    throw new Error(
      `Plugin module "${fileLabel}" must export a valid domainPlugin (found 0 plugin exports).`
    );
  }
  if (candidates.length > 1) {
    throw new Error(
      `Plugin module "${fileLabel}" exported ${candidates.length} plugins; expected exactly 1.`
    );
  }

  const raw = candidates[0];
  if (!isObjectRecord(raw)) {
    throw new Error(`Plugin module "${fileLabel}" domainPlugin export must be a non-null object.`);
  }

  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new Error(`Plugin module "${fileLabel}" domainPlugin.id must be a non-empty string.`);
  }
  if (typeof raw.domain !== 'string' || !VALID_DOMAINS.has(raw.domain as AppDomain)) {
    throw new Error(
      `Plugin module "${fileLabel}" domainPlugin.domain "${String(raw.domain)}" is invalid.`
    );
  }
  if (typeof raw.displayName !== 'string' || raw.displayName.trim().length === 0) {
    throw new Error(
      `Plugin module "${fileLabel}" domainPlugin.displayName must be a non-empty string.`
    );
  }
  if (typeof raw.description !== 'string') {
    throw new Error(`Plugin module "${fileLabel}" domainPlugin.description must be a string.`);
  }
  if (typeof raw.runChecks !== 'function') {
    throw new Error(
      `Plugin module "${fileLabel}" domainPlugin.runChecks must be a function.`
    );
  }
  if (
    raw.requiredSuites !== undefined &&
    (!Array.isArray(raw.requiredSuites) || raw.requiredSuites.some((s) => typeof s !== 'string'))
  ) {
    throw new Error(
      `Plugin module "${fileLabel}" domainPlugin.requiredSuites must be a string array when provided.`
    );
  }
  if (raw.isApplicable !== undefined && typeof raw.isApplicable !== 'function') {
    throw new Error(
      `Plugin module "${fileLabel}" domainPlugin.isApplicable must be a function when provided.`
    );
  }

  return raw as unknown as DomainAuditPlugin;
}

async function loadPluginModulesMap(
  pluginsDir?: string
): Promise<Record<string, Record<string, unknown>>> {
  if (pluginsDir === undefined) {
    try {
      return import.meta.glob<Record<string, unknown>>('./plugins/*.plugin.ts', {
        eager: true,
      });
    } catch {
      // Plain Node fallback below
    }
  }

  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
  if (!fsMod || !pathMod || !urlMod) {
    throw new Error(
      'Cannot discover domain plugins: neither Vite import.meta.glob nor Node builtins (fs/path/url) are available.'
    );
  }

  const targetDir = pluginsDir ?? resolveDefaultPluginsDir();
  if (!fsMod.existsSync(targetDir)) {
    throw new Error(`Domain plugins directory does not exist: ${targetDir}`);
  }

  const files = fsMod
    .readdirSync(targetDir, { withFileTypes: true })
    .filter(
      (entry) =>
        (entry.isFile() ||
          (entry.isSymbolicLink() &&
            fsMod.statSync(pathMod.join(targetDir, entry.name)).isFile())) &&
        entry.name.endsWith('.plugin.ts') &&
        !entry.name.endsWith('.test.ts')
    )
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const modulesByPath: Record<string, Record<string, unknown>> = {};
  for (const fileName of files) {
    const absPath = pathMod.join(targetDir, fileName);
    const mod = (await import(/* @vite-ignore */ urlMod.pathToFileURL(absPath).href)) as Record<
      string,
      unknown
    >;
    modulesByPath[absPath] = mod;
  }
  return modulesByPath;
}

export async function discoverDomainPlugins(pluginsDir?: string): Promise<DomainAuditPlugin[]> {
  const modulesByPath = await loadPluginModulesMap(pluginsDir);
  const plugins: DomainAuditPlugin[] = [];
  const seenIds = new Set<string>();

  for (const [fileLabel, mod] of Object.entries(modulesByPath)) {
    const plugin = extractPluginFromModule(mod, fileLabel);
    if (seenIds.has(plugin.id)) {
      throw new Error(`Duplicate domain plugin id "${plugin.id}" found in "${fileLabel}".`);
    }
    seenIds.add(plugin.id);
    plugins.push(plugin);
  }

  plugins.sort((a, b) => {
    const domainCmp = a.domain.localeCompare(b.domain);
    return domainCmp !== 0 ? domainCmp : a.id.localeCompare(b.id);
  });

  return plugins;
}

export interface DomainPluginRunEntry {
  id: string;
  domain: AppDomain;
  displayName: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  durationMs: number;
  checks: AuditCheckOutcome[];
}

export interface DomainPluginExecutionResult {
  overallOk: boolean;
  plugins: DomainPluginRunEntry[];
  outcomes: AuditCheckOutcome[];
}

export async function runDomainPlugins(
  plugins: readonly DomainAuditPlugin[],
  ctx: AuditCheckContext
): Promise<DomainPluginExecutionResult> {
  const pluginEntries: DomainPluginRunEntry[] = [];
  const allOutcomes: AuditCheckOutcome[] = [];
  let overallOk = true;

  for (const plugin of plugins) {
    const applicable = plugin.isApplicable ? plugin.isApplicable(ctx) : true;
    if (!applicable) {
      const skipOutcome: AuditCheckOutcome = {
        id: `plugin-${plugin.id}`,
        name: plugin.displayName,
        layer: 'domain',
        domain: plugin.domain,
        status: 'SKIP',
        durationMs: 0,
        summary: `Skipped (no active "${plugin.domain}" modules in APP_REGISTRY)`,
      };
      allOutcomes.push(skipOutcome);
      pluginEntries.push({
        id: plugin.id,
        domain: plugin.domain,
        displayName: plugin.displayName,
        status: 'SKIP',
        durationMs: 0,
        checks: [skipOutcome],
      });
      continue;
    }

    const start = Date.now();
    let pluginOutcomes: AuditCheckOutcome[];
    try {
      const rawOutcomes = await plugin.runChecks(ctx);
      if (rawOutcomes.length === 0) {
        pluginOutcomes = [
          {
            id: `plugin-${plugin.id}-empty`,
            name: `${plugin.displayName} (empty check list)`,
            layer: 'domain',
            domain: plugin.domain,
            status: 'FAIL',
            durationMs: Date.now() - start,
            summary: `Plugin "${plugin.id}" is applicable but returned 0 check outcomes.`,
          },
        ];
      } else {
        pluginOutcomes = rawOutcomes.map((o) => ({
          ...o,
          layer: 'domain' as const,
          domain: o.domain ?? plugin.domain,
        }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      pluginOutcomes = [
        {
          id: `plugin-${plugin.id}-error`,
          name: plugin.displayName,
          layer: 'domain',
          domain: plugin.domain,
          status: 'FAIL',
          durationMs: Date.now() - start,
          summary: `Plugin "${plugin.id}" threw unexpected error: ${msg}`,
          details: [msg],
        },
      ];
    }

    const hasFail = pluginOutcomes.some((o) => o.status === 'FAIL');
    if (hasFail) overallOk = false;

    const pluginStatus: 'PASS' | 'FAIL' = hasFail ? 'FAIL' : 'PASS';
    allOutcomes.push(...pluginOutcomes);
    pluginEntries.push({
      id: plugin.id,
      domain: plugin.domain,
      displayName: plugin.displayName,
      status: pluginStatus,
      durationMs: Date.now() - start,
      checks: pluginOutcomes,
    });
  }

  return {
    overallOk,
    plugins: pluginEntries,
    outcomes: allOutcomes,
  };
}
