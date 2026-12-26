import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorksheetPdfRequest } from '../src/components/worksheet/worksheetPdfRequest.ts';
import { GRADE_LIST } from '../src/data/curriculum.ts';
import {
  WORKSHEET_BUILDERS,
  buildPdfAuditRequests,
  withSeededMathRandom,
} from '../src/math/diagramAudit/auditor.ts';
import { EXIT_TICKET_TOPICS } from '../src/math/exitTicket.ts';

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

  // All single-unit Exit Ticket topics across all grades (self-expanding)
  const singleExitTopics = EXIT_TICKET_TOPICS.filter((t) => !t.id.endsWith('mixed'));
  for (const topicMeta of singleExitTopics) {
    const sample = auditPayloads.find(
      (p) => p.surface === 'exit-ticket' && p.generator.startsWith(`${topicMeta.id}:`)
    );
    if (!sample) {
      throw new Error(`Missing exit-ticket round-trip payload for topic "${topicMeta.id}".`);
    }
    payloads.push({ label: `exit-ticket:${sample.generator}`, request: sample.request });
  }

  // Representative Review Packet requests across all grades
  for (const g of GRADE_LIST) {
    const gradeReviewSamples = auditPayloads.filter(
      (p) =>
        p.surface === 'review-packet' &&
        p.generator.startsWith(`review-packet:g${g.grade}:`) &&
        p.generator.endsWith(':s202605')
    );
    if (gradeReviewSamples.length === 0) {
      throw new Error(`Missing review-packet round-trip payloads for grade ${g.grade}.`);
    }
    for (const sample of gradeReviewSamples) {
      payloads.push({ label: sample.generator, request: sample.request });
    }
  }

  // Word Problem Studio payloads (all grades mixed + Spanish explicit + vocab)
  const wpPayloads = auditPayloads.filter((p) => p.surface === 'word-problem-studio');
  if (wpPayloads.length === 0) {
    throw new Error('Missing word-problem-studio round-trip sample payloads.');
  }
  for (const sample of wpPayloads) {
    payloads.push({ label: sample.generator, request: sample.request });
  }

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
  console.log(`Server HTTP PDF round-trip PASS: ${parsed.count}/${parsed.count} real client payloads rendered valid 2-page %PDF-`);
}

main();
