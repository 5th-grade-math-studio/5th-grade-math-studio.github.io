import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditRenderedVisuals } from '../src/math/diagramAudit/renderedAudit.tsx';

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const result = auditRenderedVisuals();
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
