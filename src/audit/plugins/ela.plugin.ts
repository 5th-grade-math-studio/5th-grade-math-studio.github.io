import type { AppModuleEntry } from '../../data/appRegistry.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  ElaPhonicsAuditChecks,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
} from '../types.ts';

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function getElaPhonicsModules(ctx: AuditCheckContext): readonly AppModuleEntry[] {
  return [...ctx.getModulesByDomain('ela'), ...ctx.getModulesByDomain('phonics')];
}

function collectModuleSourceFiles(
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

function checkEngineDirTests(ctx: AuditCheckContext, relDirs: readonly string[]): string[] {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  if (!fsMod || !pathMod) return [];

  const issues: string[] = [];
  for (const relDir of relDirs) {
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
  return issues;
}

export const elaChecks: ElaPhonicsAuditChecks = {
  domain: 'ela',

  verifyDecodabilityBounds(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getElaPhonicsModules(ctx);
    const issues: string[] = [];

    for (const mod of modules) {
      if (!mod.capabilities.hasReadAloud) {
        issues.push(`ELA/Phonics module "${mod.id}" must enable capabilities.hasReadAloud`);
      }
    }
    issues.push(...checkEngineDirTests(ctx, ['src/ela', 'src/phonics']));

    return {
      id: 'ela-decodability-bounds',
      name: 'ELA & Phonics Read-Aloud Capability & Engine Pairing',
      layer: 'domain',
      domain: 'ela',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: modules.length,
      findingCount: issues.length,
      summary: `${modules.length} ELA/Phonics module(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifyReadAloudNoAutoplay(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getElaPhonicsModules(ctx);
    const { files, missing } = collectModuleSourceFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/useEffect\s*\([\s\S]{0,240}(?:speechSynthesis\.speak|speakText)\s*\(/.test(f.content)) {
        issues.push(`${f.rel}: autoplay speech synthesis inside useEffect is prohibited`);
      }
      if (/\bstyle\s*=\s*(?:\{\{|["'])/.test(f.content)) {
        issues.push(`${f.rel}: inline style= attribute prohibited`);
      }
      if (/\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/.test(f.content)) {
        issues.push(`${f.rel}: persistent client storage prohibited`);
      }
    }

    return {
      id: 'ela-read-aloud-no-autoplay',
      name: 'ELA Read-Aloud Manual Trigger & Privacy Guard',
      layer: 'domain',
      domain: 'ela',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} ELA/Phonics file(s) checked · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },

  verifyComprehensionAnswerKey(ctx: AuditCheckContext): AuditCheckOutcome {
    const start = Date.now();
    const modules = getElaPhonicsModules(ctx);
    const { files, missing } = collectModuleSourceFiles(ctx, modules);
    const issues = [...missing];

    for (const f of files) {
      if (/\[object Object\]/.test(f.content)) {
        issues.push(`${f.rel}: contains [object Object] interpolation placeholder`);
      }
      if (/\bTODO_ANSWER\b|\bPLACEHOLDER_KEY\b/.test(f.content)) {
        issues.push(`${f.rel}: contains placeholder answer key marker`);
      }
    }

    return {
      id: 'ela-comprehension-answer-key',
      name: 'ELA Comprehension Answer Key Integrity',
      layer: 'domain',
      domain: 'ela',
      status: issues.length === 0 ? 'PASS' : 'FAIL',
      durationMs: Date.now() - start,
      checkedCount: files.length,
      findingCount: issues.length,
      summary: `${files.length} ELA/Phonics file(s) verified · ${issues.length} findings`,
      details: issues.length > 0 ? issues : undefined,
    };
  },
};

export const domainPlugin: DomainAuditPlugin = {
  id: 'ela',
  domain: 'ela',
  displayName: 'ELA & Phonics Domain Plugin',
  description:
    'Validates decodability/phonics engine test pairing, manual-only Read Aloud compliance, privacy rules, and comprehension answer keys.',
  isApplicable: (ctx) => getElaPhonicsModules(ctx).length > 0,
  async runChecks(ctx) {
    return [
      await elaChecks.verifyDecodabilityBounds(ctx),
      await elaChecks.verifyReadAloudNoAutoplay(ctx),
      await elaChecks.verifyComprehensionAnswerKey(ctx),
    ];
  },
};
