import fs from 'node:fs';
import request from 'supertest';
import { createApp } from '../src/app.js';

interface RoundTripPayload {
  label: string;
  request: unknown;
}

async function main() {
  const raw = fs.readFileSync(0, 'utf8');
  const payloads = JSON.parse(raw) as RoundTripPayload[];
  if (!Array.isArray(payloads) || payloads.length === 0) {
    throw new Error('Expected non-empty JSON array of { label, request } payloads on stdin.');
  }

  const app = createApp({
    storyClient: null,
    rateLimits: {
      pdf: { windowMs: 60_000, maxRequests: Math.max(500, payloads.length + 10) },
    },
  });

  const failures: string[] = [];
  for (const item of payloads) {
    const res = await request(app)
      .post('/api/v1/pdf/worksheet')
      .send(item.request as object);
    const contentType = String(res.headers['content-type'] ?? '');
    const pdfBuf = Buffer.isBuffer(res.body)
      ? res.body
      : Buffer.from(typeof res.text === 'string' ? res.text : '', 'latin1');
    const header = pdfBuf.subarray(0, 5).toString('ascii');
    const rawPageCount = (pdfBuf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;

    if (
      res.status !== 200 ||
      !contentType.includes('application/pdf') ||
      pdfBuf.length <= 500 ||
      header !== '%PDF-' ||
      rawPageCount !== 2
    ) {
      failures.push(
        `${item.label}: status=${res.status}, contentType=${contentType}, bytes=${pdfBuf.length}, header=${JSON.stringify(header)}, pages=${rawPageCount}`
      );
    }
  }

  console.log(JSON.stringify({ ok: failures.length === 0, count: payloads.length, failures }));
  if (failures.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
