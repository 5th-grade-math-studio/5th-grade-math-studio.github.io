import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorksheetPdfRequest } from '../src/components/worksheet/worksheetPdfRequest.ts';
import {
  WORKSHEET_BUILDERS,
  buildPdfAuditRequests,
  withSeededMathRandom,
} from '../src/math/diagramAudit/auditor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function main() {
  const payloads: Array<{ label: string; request: unknown }> = [];

  for (const builder of WORKSHEET_BUILDERS) {
    const spec = withSeededMathRandom(101, () => builder.build());
    payloads.push({
      label: `unit:${builder.id}`,
      request: buildWorksheetPdfRequest(spec),
    });
  }

  const auditPayloads = buildPdfAuditRequests();
  const exitSamples = [
    auditPayloads.find((p) => p.generator.startsWith('gk-unit-1:')),
    auditPayloads.find((p) => p.generator.startsWith('g3-unit-2:')),
    auditPayloads.find((p) => p.generator.startsWith('unit-1:')),
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));
  for (const sample of exitSamples) {
    payloads.push({ label: sample.generator, request: sample.request });
  }

  const reviewSamples = auditPayloads
    .filter((p) => p.generator.startsWith('review-packet:'))
    .slice(0, 6);
  for (const sample of reviewSamples) {
    payloads.push({ label: sample.generator, request: sample.request });
  }

  const wpMixed = auditPayloads.find((p) => p.generator === 'word-problem-studio:mixed');
  const wpSpanishVocab = auditPayloads.find(
    (p) =>
      p.generator.startsWith('word-problem-studio:explicit:') &&
      p.request.language === 'es' &&
      (p.request.vocab?.length ?? 0) > 0
  );
  if (!wpMixed || !wpSpanishVocab) {
    throw new Error('Missing expected word-problem-studio round-trip sample payloads.');
  }
  payloads.push({ label: wpMixed.generator, request: wpMixed.request });
  payloads.push({ label: wpSpanishVocab.generator, request: wpSpanishVocab.request });

  const tsxCli = path.join(REPO_ROOT, 'server', 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const scriptPath = path.join(REPO_ROOT, 'server', 'scripts', 'verifyHttpPdfRoundTrip.ts');
  const res = spawnSync(process.execPath, [tsxCli, scriptPath], {
    cwd: path.join(REPO_ROOT, 'server'),
    input: JSON.stringify(payloads),
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });

  if (res.status !== 0) {
    console.error(`Server HTTP PDF round-trip failed (exit ${res.status}):`);
    if (res.stdout) console.error(res.stdout.trim());
    if (res.stderr) console.error(res.stderr.trim());
    process.exit(1);
  }

  const parsed = JSON.parse((res.stdout ?? '{}').trim()) as {
    ok: boolean;
    count: number;
    failures?: string[];
  };
  if (!parsed.ok) {
    console.error('Round-trip failures:', parsed.failures);
    process.exit(1);
  }
  console.log(`Server HTTP PDF round-trip PASS: ${parsed.count}/${parsed.count} real client payloads rendered valid %PDF-`);
}

main();
