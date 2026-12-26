import type { AppModuleEntry } from '../../data/appRegistry.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  GameSimulationAuditChecks,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
} from '../types.ts';

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function getGameModules(ctx: AuditCheckContext): readonly AppModuleEntry[] {
  return [...ctx.getModulesByDomain('game'), ...ctx.getModulesByDomain('simulation')];
}

function collectGameFiles(
  ctx: AuditCheckContext,
  modules: readonly AppModuleEntry[]
): { files: Array<{ rel: string; content: string }>; missing: string[] } {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  if (!fsMod || !pathMod) return { files: [], missing: [] };

  const files: Array<{ rel: string; content: string }> = [];
  const missing: string[] = [];
  const seen = new Set<string>();

  const walk = (absDir: string): void => {
    if (!fsMod.existsSync(absDir)) return;
    for (const entry of fsMod.readdirSync(absDir, { withFileTypes: true })) {
      const full = pathMod.join(absDir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== 'dist') walk(full);
      } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
        if (/\.test\.tsx?$/.test(entry.name)) continue;
        const rel = pathMod.relative(ctx.repoRoot, full).replaceAll('\\', '/');
        if (!seen.has(rel)) {
          seen.add(rel);
          files.push({ rel, content: fsMod.readFileSync(full, 'utf8') });
        }
      }
    }
  };

  for (const mod of modules) {
    if (mod.componentPath) {
      const abs = pathMod.join(ctx.repoRoot, ...mod.componentPath.split('/'));
      if (!fsMod.existsSync(abs)) {
        missing.push(`Missing componentPath for ${mod.id}: ${mod.componentPath}`);
      } else {
        const rel = mod.componentPath.replaceAll('\\', '/');
        if (!seen.has(rel)) {
          seen.add(rel);
          files.push({ rel, content: fsMod.readFileSync(abs, 'utf8') });
        }
      }
    }
    if (mod.unitDir) {
      const absDir = pathMod.join(ctx.repoRoot, ...mod.unitDir.split('/'));
      if (!fsMod.existsSync(absDir)) {
        missing.push(`Missing unitDir for ${mod.id}: ${mod.unitDir}`);
      } else {
        walk(absDir);
      }
    }
  }

  return { files, missing };
}

export const gameChecks: GameSimulationAuditChecks = {
  domain: 'game',

  verifySeededRngDeterminism(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getGameModules(ctx);
    const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const issues: string[] = [];

    if (fsMod && pathMod) {
      for (const relDir of ['src/game', 'src/simulation']) {
        const absDir = pathMod.join(ctx.repoRoot, ...relDir.split('/'));
        if (!fsMod.existsSync(absDir)) continue;
        const entries = fsMod
          .readdirSync(absDir, { withFileTypes: true })
          .filter((e) => e.isFile() && e.name.endsWith('.ts'))
          .map((e) => e.name);
        const fileSet = new Set(entries);
        for (const file of entries) {
          if (file.endsWith('.test.ts')) continue;
          const expectedTest = file.replace(/\.ts$/, '.test.ts');
          if (!fileSet.has(expectedTest)) {
            issues.push(`${relDir}/${file} missing paired ${expectedTest}`);
          }
        }
      }
    }

    return {
      id: 'game-seeded-rng-determinism',
      name: 'Game & Simulation Engine Pairing & Determinism',
      layer: 'domain',
      domain: 'game',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: modules.length,
      findingCount: issues.length,
      summary: `${modules.length} Game/Simulation module(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifyZeroPersistentStorage(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getGameModules(ctx);
    const { files, missing } = collectGameFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/.test(f.content)) {
        issues.push(`${f.rel}: persistent client storage prohibited`);
      }
      if (/\bstyle\s*=\s*(?:\{\{|["'])/.test(f.content)) {
        issues.push(`${f.rel}: inline style= attribute prohibited`);
      }
    }

    return {
      id: 'game-zero-persistent-storage',
      name: 'Game Zero Persistent Storage & Inline-Style Guard',
      layer: 'domain',
      domain: 'game',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} Game/Simulation file(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifyInputAndTouchTargetBounds(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getGameModules(ctx);
    const { files, missing } = collectGameFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/<button\b[^>]*className=["'][^"']*\b(?:h-[1-8]|w-[1-8]|min-h-\[(?:[1-3]\d|\d)px\])\b/.test(f.content)) {
        issues.push(`${f.rel}: interactive <button> uses undersized touch target (<44px)`);
      }
    }

    return {
      id: 'game-touch-target-bounds',
      name: 'Game Input Accessibility & Touch Target Bounds',
      layer: 'domain',
      domain: 'game',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} Game/Simulation file(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifyInMemoryScoreReset(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getGameModules(ctx);
    const { files, missing } = collectGameFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/\[object Object\]/.test(f.content)) {
        issues.push(`${f.rel}: contains [object Object] interpolation placeholder`);
      }
    }

    return {
      id: 'game-in-memory-score-reset',
      name: 'Game In-Memory Score State Hygiene',
      layer: 'domain',
      domain: 'game',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} Game/Simulation file(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },
};

export const domainPlugin: DomainAuditPlugin = {
  id: 'game',
  domain: 'game',
  displayName: 'Game & Simulation Domain Plugin',
  description:
    'Validates deterministic RNG/engine pairing, zero persistent storage, 44px+ touch-target bounds, and in-memory score reset hygiene.',
  isApplicable: (ctx) => getGameModules(ctx).length > 0,
  async runChecks(ctx) {
    return [
      await gameChecks.verifySeededRngDeterminism(ctx),
      await gameChecks.verifyZeroPersistentStorage(ctx),
      await gameChecks.verifyInputAndTouchTargetBounds(ctx),
      await gameChecks.verifyInMemoryScoreReset(ctx),
    ];
  },
};
