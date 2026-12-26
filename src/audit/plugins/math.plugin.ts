import { runArithmeticChainAudit } from '../../math/arithmeticChainAudit.ts';
import {
  runNarrationAudit,
  runSpeechHygieneAudit,
  scanUnsafeArticleInterpolations,
} from '../../math/narrationAudit.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  NodeChildProcessLike,
  NodeCryptoLike,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
  NodeUrlLike,
} from '../types.ts';

function getNodeBuiltin<T>(id: string): T {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  const mod = proc?.getBuiltinModule?.(id) as T | undefined;
  if (!mod) {
    throw new Error(`Node builtin "${id}" is required in src/audit/plugins/math.plugin.ts.`);
  }
  return mod;
}

function getProcessExecPath(): string {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!proc?.execPath) {
    throw new Error('process.execPath is required in src/audit/plugins/math.plugin.ts.');
  }
  return proc.execPath;
}

function summarizeLines(text: string, maxLines = 10): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(-maxLines);
}

function sha256(cryptoMod: NodeCryptoLike, text: string): string {
  return cryptoMod.createHash('sha256').update(text, 'utf8').digest('hex');
}

function readPngDimensions(fsMod: NodeFsLike, pngPath: string): { width: number; height: number } {
  const bytes = fsMod.readFileSync(pngPath);
  if (bytes.length < 24) {
    throw new Error(`PNG file too small (${bytes.length} bytes)`);
  }
  const expectedSig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < expectedSig.length; i++) {
    if (bytes[i] !== expectedSig[i]) {
      throw new Error('Invalid PNG signature');
    }
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

interface CurriculumTotalsLike {
  gradeCount: number;
  unitCount: number;
  studioCount: number;
  gradeRangeLabel: string;
}

interface CurriculumModuleLike {
  GRADE_LIST: readonly unknown[];
  getCurriculumTotals: (grades: readonly unknown[]) => CurriculumTotalsLike;
}

interface BuildProductsModuleLike {
  buildPinterestSundayQueue: () => string;
  buildSchoolGiftEmail: () => string;
  buildStoreListingFiles: () => Record<string, string>;
  buildUploadChecklist: () => string;
}

interface ExportManifestModuleLike {
  buildK5CurriculumManifest: () => {
    totals: CurriculumTotalsLike & { glossaryCount: number };
  };
}

function collectNonTestTsSources(
  fsMod: NodeFsLike,
  pathMod: NodePathLike,
  rootDir: string,
  relBase: string
): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    if (!fsMod.existsSync(dir)) return;
    for (const name of fsMod.readdirSync(dir)) {
      if (name === 'node_modules' || name === 'dist' || name === 'out') continue;
      const full = pathMod.join(dir, name);
      if (fsMod.statSync(full).isDirectory()) {
        walk(full);
      } else if ((name.endsWith('.ts') || name.endsWith('.tsx')) && !/\.test\.tsx?$/.test(name)) {
        const rel = pathMod.relative(relBase, full).replace(/\\/g, '/');
        out[rel] = fsMod.readFileSync(full, 'utf8');
      }
    }
  };
  walk(rootDir);
  return out;
}

function runMathNarrationCheck(ctx: AuditCheckContext): AuditCheckOutcome {
  const start = Date.now();
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const narration = runNarrationAudit();
  const speech = runSpeechHygieneAudit();
  const sources = {
    ...collectNonTestTsSources(fsMod, pathMod, pathMod.join(ctx.repoRoot, 'src'), ctx.repoRoot),
    ...collectNonTestTsSources(fsMod, pathMod, pathMod.join(ctx.repoRoot, 'server', 'src'), ctx.repoRoot),
    ...collectNonTestTsSources(fsMod, pathMod, pathMod.join(ctx.repoRoot, 'store-kit'), ctx.repoRoot),
  };
  const articleLeaks = scanUnsafeArticleInterpolations(sources);
  const totalFindings =
    narration.findings.length + speech.findings.length + articleLeaks.length;
  const ok =
    totalFindings === 0 &&
    narration.checked > 0 &&
    speech.checked > 0 &&
    Object.keys(sources).length > 0;
  const details: string[] = [
    ...narration.findings.slice(0, 10).map((f) => `[${f.rule}] ${f.source}: ${f.excerpt}`),
    ...speech.findings.slice(0, 5).map((f) => `[speech:${f.leak}] ${f.source}: ${f.spoken}`),
    ...articleLeaks.slice(0, 10).map((f) => `[unsafe-article-template] ${f.file}:${f.line}: ${f.excerpt}`),
  ];
  return {
    id: 'math-narration-audit',
    name: 'Math Narration, Grammar, Speech & Template Hygiene',
    layer: 'domain',
    domain: 'math',
    status: ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    checkedCount: narration.checked + speech.checked + Object.keys(sources).length,
    findingCount: totalFindings,
    summary: `${narration.checked} text · ${speech.checked} speech · ${Object.keys(sources).length} template files · ${totalFindings} findings`,
    details: details.length > 0 ? details : undefined,
  };
}

function runVisualContactSheetCheck(ctx: AuditCheckContext): AuditCheckOutcome {
  const start = Date.now();
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const cpMod = getNodeBuiltin<NodeChildProcessLike>('node:child_process');
  const execPath = getProcessExecPath();

  const res = cpMod.spawnSync(
    execPath,
    [pathMod.join(ctx.repoRoot, 'scripts', 'generateVisualContactSheet.ts')],
    {
      cwd: ctx.repoRoot,
      encoding: 'utf8',
    }
  );
  const durationMs = Date.now() - start;

  if (res.status !== 0) {
    return {
      id: 'math-visual-contact-sheet',
      name: 'Visual Contact Sheet & B&W Pattern Integrity',
      layer: 'domain',
      domain: 'math',
      status: 'FAIL',
      durationMs,
      summary: `Contact sheet audit exited with code ${res.status ?? 'null'}`,
      details: [(res.stderr || res.stdout || '').trim().slice(0, 600)],
    };
  }

  let parsed: {
    ok: boolean;
    studiosDiscovered: number;
    visualKindsCovered: number;
    expectedVisualKinds: number;
    cardsRendered: number;
    totalSvgsAudited: number;
    duplicatePatternIds: string[];
    svgLayoutViolations: Array<{ entry: string; kind: string; message: string }>;
  };
  try {
    const stdout = (res.stdout || '').trim();
    const jsonStart = stdout.lastIndexOf('\n{');
    const jsonStr = jsonStart >= 0 ? stdout.slice(jsonStart + 1) : stdout.slice(stdout.indexOf('{'));
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    return {
      id: 'math-visual-contact-sheet',
      name: 'Visual Contact Sheet & B&W Pattern Integrity',
      layer: 'domain',
      domain: 'math',
      status: 'FAIL',
      durationMs,
      summary: 'Failed to parse JSON summary from generateVisualContactSheet.ts',
      details: [err instanceof Error ? err.message : String(err)],
    };
  }

  const coverageOk = parsed.visualKindsCovered === parsed.expectedVisualKinds;
  const dupOk = parsed.duplicatePatternIds.length === 0;
  const layoutOk = parsed.svgLayoutViolations.length === 0;
  const ok = Boolean(parsed.ok) && coverageOk && dupOk && layoutOk;

  const details: string[] = [
    ...parsed.duplicatePatternIds.map((id) => `[dup-pattern-id] ${id}`),
    ...parsed.svgLayoutViolations
      .slice(0, 15)
      .map((v) => `[${v.kind}] ${v.entry}: ${v.message}`),
  ];

  return {
    id: 'math-visual-contact-sheet',
    name: 'Visual Contact Sheet & B&W Pattern Integrity',
    layer: 'domain',
    domain: 'math',
    status: ok ? 'PASS' : 'FAIL',
    durationMs,
    checkedCount: parsed.totalSvgsAudited,
    findingCount: parsed.duplicatePatternIds.length + parsed.svgLayoutViolations.length + (coverageOk ? 0 : 1),
    summary: `${parsed.studiosDiscovered} studios · ${parsed.visualKindsCovered}/${parsed.expectedVisualKinds} kinds · ${parsed.cardsRendered} cards · ${parsed.totalSvgsAudited} SVGs · ${parsed.svgLayoutViolations.length} violations`,
    details: details.length > 0 ? details : undefined,
  };
}

function runNineSurfaceDiagramCheck(ctx: AuditCheckContext): AuditCheckOutcome {
  const start = Date.now();
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const cpMod = getNodeBuiltin<NodeChildProcessLike>('node:child_process');
  const execPath = getProcessExecPath();

  const res = cpMod.spawnSync(
    execPath,
    [pathMod.join(ctx.repoRoot, 'scripts', 'auditDiagramMismatches.ts')],
    {
      cwd: ctx.repoRoot,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    }
  );

  const reportPath = pathMod.join(ctx.repoRoot, 'reports', 'diagram-mismatch-report.json');
  let ok = false;
  let summary = 'Failed to run auditDiagramMismatches.ts';
  let details: string[] = [];
  let checkedCount: number | undefined;
  let findingCount: number | undefined;

  if (res.status === 0 && fsMod.existsSync(reportPath)) {
    const parsed = JSON.parse(fsMod.readFileSync(reportPath, 'utf8')) as {
      totalChecked?: number;
      totalFindings?: number;
      surfaceSummaries?: Array<{ surface: string }>;
    };
    const totalChecked = parsed.totalChecked ?? 0;
    const totalFindings = parsed.totalFindings ?? -1;
    const surfaceCount = parsed.surfaceSummaries?.length ?? 9;
    checkedCount = totalChecked;
    findingCount = totalFindings;
    ok = totalFindings === 0 && totalChecked > 0;
    summary = `${totalChecked.toLocaleString()} instances across ${surfaceCount} surfaces · ${totalFindings} findings`;
    if (!ok) {
      details = [
        `Expected 0 findings (>0 checked), got ${totalFindings} findings / ${totalChecked} checked`,
      ];
    }
  } else {
    details = summarizeLines(
      `${res.stdout ?? ''}\n${res.stderr ?? ''}${res.error ? `\n${res.error.message}` : ''}`
    );
  }

  return {
    id: 'math-9-surface-diagram',
    name: '9-Surface PDF, Printable Diagram & Layout Audit',
    layer: 'domain',
    domain: 'math',
    status: ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    checkedCount,
    findingCount,
    summary,
    details: details.length > 0 ? details : undefined,
  };
}

function runServerPdfRoundTripCheck(ctx: AuditCheckContext): AuditCheckOutcome {
  const start = Date.now();
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const cpMod = getNodeBuiltin<NodeChildProcessLike>('node:child_process');
  const execPath = getProcessExecPath();

  const res = cpMod.spawnSync(
    execPath,
    [pathMod.join(ctx.repoRoot, 'scripts', 'auditServerRoundTrip.ts')],
    {
      cwd: ctx.repoRoot,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    }
  );

  const ok = res.status === 0;
  const stdoutLines = summarizeLines(res.stdout ?? '', 3);
  const stderrLines = summarizeLines(
    `${res.stdout ?? ''}\n${res.stderr ?? ''}${res.error ? `\n${res.error.message}` : ''}`
  );

  return {
    id: 'math-server-pdf-roundtrip',
    name: 'Server HTTP PDF Round-Trip',
    layer: 'domain',
    domain: 'math',
    status: ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    summary: ok
      ? stdoutLines[stdoutLines.length - 1] || 'Real client PDF payloads verified'
      : 'Server HTTP PDF round-trip failed',
    details: ok ? undefined : stderrLines,
  };
}

async function runStoreKitManifestCheck(ctx: AuditCheckContext): Promise<AuditCheckOutcome> {
  const start = Date.now();
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
  const cryptoMod = getNodeBuiltin<NodeCryptoLike>('node:crypto');

  const buildProductsUrl = urlMod.pathToFileURL(
    pathMod.join(ctx.repoRoot, 'store-kit', 'buildProducts.ts')
  ).href;
  const exportManifestUrl = urlMod.pathToFileURL(
    pathMod.join(ctx.repoRoot, 'store-kit', 'exportK5Manifest.ts')
  ).href;
  const curriculumUrl = urlMod.pathToFileURL(
    pathMod.join(ctx.repoRoot, 'src', 'data', 'curriculum.ts')
  ).href;

  const [buildProductsMod, exportManifestMod, curriculumMod] = await Promise.all([
    import(/* @vite-ignore */ buildProductsUrl) as Promise<BuildProductsModuleLike>,
    import(/* @vite-ignore */ exportManifestUrl) as Promise<ExportManifestModuleLike>,
    import(/* @vite-ignore */ curriculumUrl) as Promise<CurriculumModuleLike>,
  ]);

  const liveTotals = curriculumMod.getCurriculumTotals(curriculumMod.GRADE_LIST);
  const storeOutDir = pathMod.join(ctx.repoRoot, 'store-kit', 'out');
  const storeCoversDir = pathMod.join(storeOutDir, 'covers');
  const storeListingsDir = pathMod.join(storeOutDir, 'listings');
  const manifestPath = pathMod.join(storeOutDir, 'k5-curriculum-manifest.json');
  const p6Checks: string[] = [];
  const p6Skipped: string[] = [];
  const p6Errors: string[] = [];

  const sourceFilesForMtime: string[] = [
    ...fsMod
      .readdirSync(pathMod.join(ctx.repoRoot, 'store-kit'))
      .filter((f) => f.endsWith('.ts'))
      .map((f) => pathMod.join(ctx.repoRoot, 'store-kit', f)),
    ...fsMod
      .readdirSync(pathMod.join(ctx.repoRoot, 'store-kit', 'templates'))
      .filter((f) => f.endsWith('.ts'))
      .map((f) => pathMod.join(ctx.repoRoot, 'store-kit', 'templates', f)),
    pathMod.join(ctx.repoRoot, 'src', 'data', 'curriculum.ts'),
    pathMod.join(ctx.repoRoot, 'src', 'data', 'mathGlossary.ts'),
    pathMod.join(ctx.repoRoot, 'src', 'math', 'reviewPacket.ts'),
  ];

  let maxSourceMtimeMs = 0;
  let newestSourceRel = '';
  for (const srcPath of sourceFilesForMtime) {
    if (!fsMod.existsSync(srcPath)) {
      p6Errors.push(
        `Missing source dependency for freshness check: ${pathMod.relative(ctx.repoRoot, srcPath)}`
      );
      continue;
    }
    const mtime = fsMod.statSync(srcPath).mtimeMs;
    if (mtime > maxSourceMtimeMs) {
      maxSourceMtimeMs = mtime;
      newestSourceRel = pathMod.relative(ctx.repoRoot, srcPath).replaceAll('\\', '/');
    }
  }

  const expectedManifestA = exportManifestMod.buildK5CurriculumManifest();
  const expectedManifestB = exportManifestMod.buildK5CurriculumManifest();
  const expectedJson = `${JSON.stringify(expectedManifestA, null, 2)}\n`;
  const expectedJsonB = `${JSON.stringify(expectedManifestB, null, 2)}\n`;
  const t = expectedManifestA.totals;
  const totalsMatch =
    t.gradeCount === liveTotals.gradeCount &&
    t.unitCount === liveTotals.unitCount &&
    t.studioCount === liveTotals.studioCount &&
    t.gradeRangeLabel === liveTotals.gradeRangeLabel &&
    t.gradeCount > 0 &&
    t.unitCount > 0 &&
    t.studioCount > 0;

  if (sha256(cryptoMod, expectedJson) !== sha256(cryptoMod, expectedJsonB)) {
    p6Errors.push('buildK5CurriculumManifest() is non-deterministic across consecutive runs');
  } else if (!totalsMatch) {
    p6Errors.push('k5-curriculum-manifest totals mismatch live getCurriculumTotals(GRADE_LIST)');
  } else if (!fsMod.existsSync(manifestPath)) {
    if (ctx.isCiMode) {
      p6Checks.push(
        `PASS: deterministic manifest builder verified (${t.gradeCount}G/${t.unitCount}U/${t.studioCount}S/${t.glossaryCount}T, ${t.gradeRangeLabel}; gitignored store-kit/out/ absent in CI)`
      );
    } else {
      p6Errors.push(
        'Missing store-kit/out/k5-curriculum-manifest.json (run npm.cmd run export:k5-manifest)'
      );
    }
  } else {
    const diskJson = fsMod.readFileSync(manifestPath, 'utf8').replace(/\r\n/g, '\n');
    if (sha256(cryptoMod, expectedJson) !== sha256(cryptoMod, diskJson)) {
      p6Errors.push(
        'k5-curriculum-manifest.json is stale or totals mismatch — run npm.cmd run export:k5-manifest'
      );
    } else {
      p6Checks.push(
        `PASS: k5-curriculum-manifest.json fresh (${t.gradeCount}G/${t.unitCount}U/${t.studioCount}S/${t.glossaryCount}T, ${t.gradeRangeLabel})`
      );
    }
  }

  const procEnv = (globalThis as { process?: NodeProcessLike }).process?.env;
  const envCompanionPath = procEnv?.TPT_STUDIO_MANIFEST_PATH?.trim();
  const defaultCompanionPath =
    !ctx.isCiMode && (globalThis as { process?: { platform?: string } }).process?.platform === 'win32'
      ? 'C:\\Users\\david\\.gemini\\antigravity\\scratch\\tpt-studio\\src\\data\\k5CurriculumManifest.json'
      : '';
  const companionManifestPath = envCompanionPath || defaultCompanionPath;
  if (companionManifestPath) {
    try {
      if (fsMod.existsSync(companionManifestPath)) {
        const companionJson = fsMod
          .readFileSync(companionManifestPath, 'utf8')
          .replace(/\r\n/g, '\n');
        if (sha256(cryptoMod, expectedJson) !== sha256(cryptoMod, companionJson)) {
          p6Errors.push(
            'Companion tpt-studio manifest drift detected (k5CurriculumManifest.json SHA-256 mismatch) — run npm.cmd run export:k5-manifest and sync:k5-manifest in tpt-studio'
          );
        } else {
          p6Checks.push('PASS: companion tpt-studio k5CurriculumManifest.json SHA-256 synced');
        }
      } else {
        p6Skipped.push('SKIP: companion tpt-studio manifest not accessible in this environment');
      }
    } catch {
      p6Skipped.push('SKIP: companion tpt-studio manifest not accessible in this environment');
    }
  }

  const expectedListingsA = buildProductsMod.buildStoreListingFiles();
  const expectedListingsB = buildProductsMod.buildStoreListingFiles();
  const uploadChecklistA = buildProductsMod.buildUploadChecklist();
  const uploadChecklistB = buildProductsMod.buildUploadChecklist();
  const schoolGiftEmailA = buildProductsMod.buildSchoolGiftEmail();
  const schoolGiftEmailB = buildProductsMod.buildSchoolGiftEmail();
  const pinterestQueueA = buildProductsMod.buildPinterestSundayQueue();
  const pinterestQueueB = buildProductsMod.buildPinterestSundayQueue();

  if (Object.keys(expectedListingsA).length === 0) {
    p6Errors.push('buildStoreListingFiles() returned empty map');
  }

  const expectedTextDeliverables: Array<{
    relPath: string;
    fullPath: string;
    expectedContent: string;
    secondRunContent: string;
  }> = [
    ...Object.entries(expectedListingsA).map(([filename, content]) => ({
      relPath: `listings/${filename}`,
      fullPath: pathMod.join(storeListingsDir, filename),
      expectedContent: content,
      secondRunContent: expectedListingsB[filename] ?? '',
    })),
    {
      relPath: 'UPLOAD_CHECKLIST.txt',
      fullPath: pathMod.join(storeOutDir, 'UPLOAD_CHECKLIST.txt'),
      expectedContent: uploadChecklistA,
      secondRunContent: uploadChecklistB,
    },
    {
      relPath: 'NEW_YEARS_STAFF_EMAIL.txt',
      fullPath: pathMod.join(storeOutDir, 'NEW_YEARS_STAFF_EMAIL.txt'),
      expectedContent: schoolGiftEmailA,
      secondRunContent: schoolGiftEmailB,
    },
    {
      relPath: 'PINTEREST_SUNDAY_QUEUE.md',
      fullPath: pathMod.join(storeOutDir, 'PINTEREST_SUNDAY_QUEUE.md'),
      expectedContent: pinterestQueueA,
      secondRunContent: pinterestQueueB,
    },
  ];

  for (const item of expectedTextDeliverables) {
    const expText = item.expectedContent.replace(/\r\n/g, '\n');
    const secondText = item.secondRunContent.replace(/\r\n/g, '\n');
    if (expText.trim().length === 0) {
      p6Errors.push(`Empty deterministic output from builder for store-kit/out/${item.relPath}`);
      continue;
    }
    if (sha256(cryptoMod, expText) !== sha256(cryptoMod, secondText)) {
      p6Errors.push(`Non-deterministic builder output for store-kit/out/${item.relPath}`);
      continue;
    }
    if (!fsMod.existsSync(item.fullPath)) {
      if (ctx.isCiMode) {
        p6Checks.push(
          `PASS: store-kit builder deterministic & non-empty for ${item.relPath} (absent in CI)`
        );
      } else {
        p6Errors.push(`Missing store-kit deliverable: store-kit/out/${item.relPath}`);
      }
      continue;
    }
    const diskText = fsMod.readFileSync(item.fullPath, 'utf8').replace(/\r\n/g, '\n');
    if (sha256(cryptoMod, diskText) !== sha256(cryptoMod, expText)) {
      p6Errors.push(
        `Stale text deliverable (hash mismatch): store-kit/out/${item.relPath} (run npm.cmd run build:store-kit)`
      );
    } else {
      p6Checks.push(`PASS: store-kit/out/${item.relPath} hash verified`);
    }
  }

  const expectedPdfs = [
    '01_ElementaryMath_Free_Sampler_Grades_3-5.pdf',
    '02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf',
    '03_ElementaryMath_Bundle_Preview_Watermarked.pdf',
    '04_New_Years_Gift_School_Flyer_1pg.pdf',
  ];
  const asciiDecoder = new TextDecoder('ascii');
  for (const pdfName of expectedPdfs) {
    const pdfPath = pathMod.join(storeOutDir, pdfName);
    if (!fsMod.existsSync(pdfPath)) {
      if (ctx.isCiMode) {
        p6Skipped.push(`SKIP (CI): gitignored store-kit/out/${pdfName} absent`);
      } else {
        p6Errors.push(`Missing store-kit PDF: store-kit/out/${pdfName}`);
      }
      continue;
    }
    const stat = fsMod.statSync(pdfPath);
    const bytes = fsMod.readFileSync(pdfPath);
    const head = asciiDecoder.decode(bytes.subarray(0, 5));
    if (head !== '%PDF-' || stat.size < 1024) {
      p6Errors.push(
        `Invalid or empty PDF: store-kit/out/${pdfName} (header=${head}, size=${stat.size})`
      );
      continue;
    }
    if (!ctx.isCiMode && stat.mtimeMs < maxSourceMtimeMs) {
      p6Errors.push(
        `Stale PDF: store-kit/out/${pdfName} (${new Date(stat.mtimeMs).toISOString()} < ${newestSourceRel} ${new Date(maxSourceMtimeMs).toISOString()}) — run npm.cmd run build:store-kit`
      );
      continue;
    }
    p6Checks.push(
      `PASS: store-kit/out/${pdfName} ${ctx.isCiMode ? 'valid' : 'fresh'} (${(stat.size / 1024).toFixed(1)} KB)`
    );
  }

  const expectedPngs: Array<{ name: string; width: number; height: number }> = [
    { name: 'cover_bundle_1000x1000.png', width: 1000, height: 1000 },
    { name: 'cover_free_sampler_1000x1000.png', width: 1000, height: 1000 },
    { name: 'thumb_01_anchor_charts_1000x1000.png', width: 1000, height: 1000 },
    { name: 'thumb_02_glossary_qr_1000x1000.png', width: 1000, height: 1000 },
    { name: 'tpt_banner_1200x320.png', width: 1200, height: 320 },
    { name: 'tpt_avatar_600x600.png', width: 600, height: 600 },
    { name: 'pin_01_box_division_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_02_five_roles_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_03_area_model_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_04_bilingual_glossary_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_05_unlike_fractions_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_06_decimals_volume_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_07_sku2_box_division_pack_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_08_sku3_g3_fractions_line_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_09_sku4_g4_multiply_fractions_1000x1500.png', width: 1000, height: 1500 },
    { name: 'pin_10_sku5_g5_geometry_coords_1000x1500.png', width: 1000, height: 1500 },
    { name: 'cover_sku4_g4_multiply_fractions_1000x1000.png', width: 1000, height: 1000 },
  ];
  for (const img of expectedPngs) {
    const imgPath = pathMod.join(storeCoversDir, img.name);
    if (!fsMod.existsSync(imgPath)) {
      if (ctx.isCiMode) {
        p6Skipped.push(`SKIP (CI): gitignored store-kit/out/covers/${img.name} absent`);
      } else {
        p6Errors.push(`Missing store-kit PNG: store-kit/out/covers/${img.name}`);
      }
      continue;
    }
    const stat = fsMod.statSync(imgPath);
    try {
      const dims = readPngDimensions(fsMod, imgPath);
      if (dims.width !== img.width || dims.height !== img.height) {
        p6Errors.push(
          `Dimension mismatch on store-kit/out/covers/${img.name}: expected ${img.width}x${img.height}, got ${dims.width}x${dims.height}`
        );
        continue;
      }
    } catch (err) {
      p6Errors.push(
        `Invalid PNG store-kit/out/covers/${img.name}: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }
    if (!ctx.isCiMode && stat.mtimeMs < maxSourceMtimeMs) {
      p6Errors.push(
        `Stale PNG: store-kit/out/covers/${img.name} (${new Date(stat.mtimeMs).toISOString()} < ${newestSourceRel} ${new Date(maxSourceMtimeMs).toISOString()}) — run npm.cmd run build:store-kit`
      );
      continue;
    }
    p6Checks.push(
      `PASS: covers/${img.name} (${img.width}x${img.height}) ${ctx.isCiMode ? 'valid' : 'fresh'}`
    );
  }

  const p6Ok = p6Errors.length === 0;
  const summary = p6Ok
    ? ctx.isCiMode
      ? `CI mode: ${p6Checks.length} deterministic manifest/listing checks passed · ${p6Skipped.length} gitignored binaries skipped`
      : `4 PDFs, 17 named PNGs, 7 text deliverables & K–5 manifest verified fresh (${p6Checks.length} checks)`
    : `${p6Errors.length} store-kit freshness/artifact failure(s) (${p6Checks.length} passed)`;

  return {
    id: 'math-store-kit-manifest',
    name: 'Store-Kit & K–5 Manifest Bridge Freshness',
    layer: 'domain',
    domain: 'math',
    status: p6Ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    checkedCount: p6Checks.length + p6Errors.length,
    findingCount: p6Errors.length,
    summary,
    details: p6Ok ? [...p6Checks, ...p6Skipped] : p6Errors,
  };
}

function runArithmeticChainOracleCheck(): AuditCheckOutcome {
  const start = Date.now();
  const report = runArithmeticChainAudit();
  const ok = report.failures.length === 0 && report.studiosCovered > 0;
  return {
    id: 'math-arithmetic-chain-oracle',
    name: 'Arithmetic-Chain & Rational Oracle Audit',
    layer: 'domain',
    domain: 'math',
    status: ok ? 'PASS' : 'FAIL',
    durationMs: Date.now() - start,
    checkedCount: report.casesChecked,
    findingCount: report.failures.length,
    summary: `${report.studiosCovered} studios · ${report.casesChecked} cases · ${report.stepsChecked} steps · ${report.failures.length} findings`,
    details:
      report.failures.length > 0
        ? report.failures
            .slice(0, 20)
            .map(
              (f) =>
                `[${f.category}] ${f.studioId} (${f.caseId}${f.stepIndex !== undefined ? `#${f.stepIndex}` : ''}): ${f.message}`
            )
        : undefined,
  };
}

export const domainPlugin: DomainAuditPlugin = {
  id: 'math',
  domain: 'math',
  displayName: 'Elementary Math (K–5) Domain Plugin',
  description:
    'Validates K–5 math narration, 9-surface diagrams/printables, server PDF round-trip, Store-Kit/K–5 manifest bridge, and arithmetic-chain rational oracles.',
  requiredSuites: ['src/math/mathOracle.test.ts'],
  isApplicable: (ctx) => ctx.getModulesByDomain('math').length > 0,
  async runChecks(ctx) {
    return [
      runMathNarrationCheck(ctx),
      runNineSurfaceDiagramCheck(ctx),
      runVisualContactSheetCheck(ctx),
      runServerPdfRoundTripCheck(ctx),
      await runStoreKitManifestCheck(ctx),
      runArithmeticChainOracleCheck(),
    ];
  },
};
