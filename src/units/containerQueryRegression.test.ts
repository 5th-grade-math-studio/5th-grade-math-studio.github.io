/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import { ALL_STUDIO_SPECS } from './studioBehavioralHarness.ts';

const allUnitTsxSources = import.meta.glob<string>(
  ['./**/*.tsx', '!./**/*.test.tsx'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
);

const allUnitStudioSources = import.meta.glob<string>('./**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

interface NodeProcessLike {
  cwd: () => string;
  getBuiltinModule?: (id: string) => unknown;
}

describe('R1 container query & Tailwind v4 compilation regression guards', () => {
  it('forbids viewport breakpoints (md:/lg:/xl:/2xl:) and viewport structural sm: layout/visibility classes in Grades 3+ studios and components', () => {
    const g3PlusUnitDirs = new Set(
      ALL_STUDIO_SPECS.filter((spec) => spec.grade >= 3).map(
        (spec) => spec.modulePath.split('/')[1]
      )
    );
    expect(g3PlusUnitDirs.size).toBeGreaterThan(0);

    const g3PlusFiles = Object.entries(allUnitTsxSources).filter(([file]) =>
      g3PlusUnitDirs.has(file.split('/')[1])
    );
    expect(g3PlusFiles.length).toBeGreaterThanOrEqual(g3PlusUnitDirs.size);

    const violations: string[] = [];
    for (const [file, src] of g3PlusFiles) {
      const vpMatches = src.match(/(?<![@\w-])(?:md|lg|xl|2xl):[^\s"'`<>}]+/g);
      if (vpMatches) {
        violations.push(`${file} -> viewport breakpoint(s): ${[...new Set(vpMatches)].join(', ')}`);
      }

      const smStructuralMatches = src.match(
        /(?<![@\w-])sm:(?:hidden|inline|inline-flex|block|flex|flex-row|flex-col|grid|grid-cols-\S+|col-span-\S+)/g
      );
      if (smStructuralMatches) {
        violations.push(
          `${file} -> viewport structural sm: class(es): ${[...new Set(smStructuralMatches)].join(', ')}`
        );
      }
    }

    expect(
      violations,
      'Grades 3+ studio/component files must use @min-[...] container queries instead of viewport breakpoints/structural sm: classes that misfire when Scratch Pad is side-docked (1024–1280px)'
    ).toEqual([]);
  });

  it('compiles every @min-[...] / @max-[...] / @[...] container class across all registered studios into valid Tailwind v4 @container rules', async () => {
    const studioEntries = Object.entries(allUnitStudioSources);
    expect(studioEntries).toHaveLength(STUDIO_ROUTE_LIST.length);
    expect(studioEntries.map(([file]) => file).sort()).toEqual(
      ALL_STUDIO_SPECS.map((spec) => spec.modulePath).sort()
    );

    const candidates = new Set<string>();
    const malformed: string[] = [];

    for (const [file, src] of Object.entries(allUnitTsxSources)) {
      const atMinMax = src.match(/@(?:min|max)[^\s"'`<>}]+/g) ?? [];
      for (const tok of atMinMax) {
        if (!/^@(?:min|max)-\[\d+(?:px|rem|em)\]:/.test(tok)) {
          malformed.push(`${file} -> ${tok}`);
        }
      }

      const containerTokens = src.match(/@(?:min|max|\[)[^\s"'`<>}]+/g) ?? [];
      for (const tok of containerTokens) {
        if (tok.includes(':')) {
          candidates.add(tok);
        }
      }
    }

    expect(malformed, 'Malformed @min/@max container query syntax').toEqual([]);
    expect(candidates.size).toBeGreaterThan(0);

    const proc = (globalThis as { process?: NodeProcessLike }).process;
    const fsMod = proc?.getBuiltinModule?.('node:fs') as
      | { readFileSync: (filePath: string, encoding: 'utf8') => string }
      | undefined;
    const pathMod = proc?.getBuiltinModule?.('node:path') as
      | { resolve: (...parts: string[]) => string; dirname: (p: string) => string }
      | undefined;
    const moduleMod = proc?.getBuiltinModule?.('node:module') as
      | { createRequire: (filename: string) => (id: string) => unknown }
      | undefined;

    expect(fsMod).toBeDefined();
    expect(pathMod).toBeDefined();
    expect(moduleMod).toBeDefined();

    const require = moduleMod!.createRequire(pathMod!.resolve(proc!.cwd(), 'package.json'));
    const { compile } = require('tailwindcss') as {
      compile: (
        css: string,
        opts: {
          base: string;
          loadStylesheet: (
            id: string,
            base: string
          ) => Promise<{ path: string; base: string; content: string }>;
        }
      ) => Promise<{ build: (candidates: string[]) => string }>;
    };

    const indexCssPath = pathMod!.resolve(proc!.cwd(), 'src', 'index.css');
    const indexCss = fsMod!.readFileSync(indexCssPath, 'utf8');
    const compiler = await compile(indexCss, {
      base: pathMod!.resolve(proc!.cwd(), 'src'),
      loadStylesheet: async (id: string, base: string) => {
        if (id === 'tailwindcss') {
          const p = pathMod!.resolve(proc!.cwd(), 'node_modules', 'tailwindcss', 'index.css');
          return { path: p, base: pathMod!.dirname(p), content: fsMod!.readFileSync(p, 'utf8') };
        }
        const resolved = pathMod!.resolve(base, id);
        return {
          path: resolved,
          base: pathMod!.dirname(resolved),
          content: fsMod!.readFileSync(resolved, 'utf8'),
        };
      },
    });

    const missingRules: string[] = [];
    for (const tok of [...candidates].sort()) {
      const css = compiler.build([tok]);
      if (!css.includes('@container')) {
        missingRules.push(tok);
      }
    }

    expect(
      missingRules,
      'Every @min-[...] / @max-[...] / @[...] class must emit a Tailwind v4 @container rule'
    ).toEqual([]);
  });
});
