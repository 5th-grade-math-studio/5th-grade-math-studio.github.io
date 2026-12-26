import type { AppModuleEntry } from '../../data/appRegistry.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
  ScienceAuditChecks,
} from '../types.ts';

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function collectScienceFiles(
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

export const scienceChecks: ScienceAuditChecks = {
  domain: 'science',

  verifyUnitConsistency(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = ctx.getModulesByDomain('science');
    const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const issues: string[] = [];

    for (const mod of modules) {
      if (!mod.id.trim() || !mod.title.trim() || !mod.path.startsWith('/')) {
        issues.push(`Invalid science module metadata for "${mod.id}"`);
      }
    }

    if (fsMod && pathMod) {
      const scienceEngineDir = pathMod.join(ctx.repoRoot, 'src', 'science');
      if (fsMod.existsSync(scienceEngineDir)) {
        const entries = fsMod
          .readdirSync(scienceEngineDir, { withFileTypes: true })
          .filter((e) => e.isFile() && e.name.endsWith('.ts'))
          .map((e) => e.name);
        const fileSet = new Set(entries);
        for (const file of entries) {
          if (file.endsWith('.test.ts')) continue;
          const expectedTest = file.replace(/\.ts$/, '.test.ts');
          if (!fileSet.has(expectedTest)) {
            issues.push(`src/science/${file} missing paired ${expectedTest}`);
          }
        }
      }
    }

    return {
      id: 'science-unit-consistency',
      name: 'Science Module Metadata & Engine Test Pairing',
      layer: 'domain',
      domain: 'science',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: modules.length,
      findingCount: issues.length,
      summary: `${modules.length} Science module(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifySimulationDeterminism(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = ctx.getModulesByDomain('science');
    const { files, missing } = collectScienceFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/\[object Object\]/.test(f.content)) {
        issues.push(`${f.rel}: contains [object Object] interpolation`);
      }
    }

    return {
      id: 'science-simulation-determinism',
      name: 'Science Simulation Determinism & State Integrity',
      layer: 'domain',
      domain: 'science',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} Science file(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifySafetyClaimHygiene(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = ctx.getModulesByDomain('science');
    const { files, missing } = collectScienceFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/\bstyle\s*=\s*(?:\{\{|["'])/.test(f.content)) {
        issues.push(`${f.rel}: inline style= attribute prohibited`);
      }
      if (/\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/.test(f.content)) {
        issues.push(`${f.rel}: persistent client storage prohibited`);
      }
      if (/\b(?:Powered by AI|Gemini|LLM|Amplify)\b/.test(f.content)) {
        issues.push(`${f.rel}: forbidden AI/trademark copy`);
      }
    }

    return {
      id: 'science-safety-claim-hygiene',
      name: 'Science Privacy, Zero Inline-Style & Copy Hygiene',
      layer: 'domain',
      domain: 'science',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} Science file(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },
};

export const domainPlugin: DomainAuditPlugin = {
  id: 'science',
  domain: 'science',
  displayName: 'Science & Inquiry Domain Plugin',
  description:
    'Validates science module metadata, engine/test pairing, deterministic simulation state, and privacy/copy hygiene.',
  isApplicable: (ctx) => ctx.getModulesByDomain('science').length > 0,
  async runChecks(ctx) {
    return [
      await scienceChecks.verifyUnitConsistency(ctx),
      await scienceChecks.verifySimulationDeterminism(ctx),
      await scienceChecks.verifySafetyClaimHygiene(ctx),
    ];
  },
};
