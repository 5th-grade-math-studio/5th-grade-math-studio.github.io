import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import { verifyStoryPayload, type StoryModelClient } from './services/storyGenerator.js';

describe('verifyStoryPayload', () => {
  it('accepts matching comma/uncomma numbers and filters invalid clues', () => {
    const result = verifyStoryPayload(
      'A rover carries 1,200 bolts shared among 24 kits. How many bolts go in each kit?',
      ['1200', '24'],
      ['1,200 bolts', 'not in text', 'shared among 24 kits']
    );
    expect(result.ok).toBe(true);
    expect(result.missingNumbers).toEqual([]);
    expect(result.validClues).toEqual(['1,200 bolts', 'shared among 24 kits']);
  });

  it('flags missing or altered numbers', () => {
    const result = verifyStoryPayload(
      'A rover carries 1,205 bolts shared among 24 kits.',
      ['1200', '24'],
      []
    );
    expect(result.ok).toBe(false);
    expect(result.missingNumbers).toEqual(['1200']);
  });

  it('accepts required integers, decimals, and fractions immediately before sentence periods while rejecting extra digits', () => {
    const moneyRes = verifyStoryPayload(
      'Jordan buys a sketchbook for $3.45 and colored pencils for $1.80. How much does Jordan spend in total?',
      ['3.45', '1.80'],
      ['$3.45', '$1.80']
    );
    expect(moneyRes.ok).toBe(true);
    expect(moneyRes.missingNumbers).toEqual([]);

    const intAndFracRes = verifyStoryPayload(
      'Round 225 to the nearest 10. Find the product: 1/2 × 2/3.',
      ['225', '10', '1/2', '2/3'],
      []
    );
    expect(intAndFracRes.ok).toBe(true);
    expect(intAndFracRes.missingNumbers).toEqual([]);

    const extraDigitRes = verifyStoryPayload(
      'Jordan spends $1.805 and rounds to 10.5.',
      ['1.80', '10'],
      []
    );
    expect(extraDigitRes.ok).toBe(false);
    expect(extraDigitRes.missingNumbers).toEqual(['1.80', '10']);
  });
});

describe('API routes', () => {
  const baseRemixPayload = {
    grade: 5 as const,
    category: 'Equal Groups',
    standard: '5.NBT.B.6',
    operationSummary: '768 ÷ 24',
    requiredNumbers: ['768', '24'],
    baseScenario: 'A school library is packing 768 books into crates. Each crate holds 24 books.',
    baseClueReason: 'Splitting 768 into equal groups of 24 means divide.',
    theme: 'space' as const,
    readingLevel: 'ell' as const,
    variationSeed: 1,
  };

  it('returns health status on both /healthz and /api/v1/health', async () => {
    const app = createApp({ storyClient: null });
    for (const healthPath of ['/healthz', '/api/v1/health']) {
      const res = await request(app).get(healthPath);
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body).toEqual({ ok: true, storyServiceReady: false, pdfReady: true });
    }
  });

  it('allows CORS preflight and POST requests from all three deployed site origins', async () => {
    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      scenario: 'A space research team packs 768 star charts into 24 boxes. How many charts per box?',
      cluePhrases: ['768 star charts', '24 boxes'],
      clueReason: 'Divide 768 by 24.',
      vocab: [],
    });
    const app = createApp({ storyClient: { generateJson }, isProduction: true });

    const deployedOrigins = [
      'https://elementarymath.org',
      'https://www.elementarymath.org',
      'https://5th-grade-math-studio.github.io',
    ];

    for (const origin of deployedOrigins) {
      for (const route of ['/api/v1/stories/remix', '/api/v1/stories/worksheet', '/api/v1/pdf/worksheet']) {
        const preflight = await request(app)
          .options(route)
          .set('Origin', origin)
          .set('Access-Control-Request-Method', 'POST')
          .set('Access-Control-Request-Headers', 'content-type');
        expect(preflight.status, `preflight ${route} from ${origin}`).toBe(204);
        expect(preflight.headers['access-control-allow-origin']).toBe(origin);
      }

      const postRes = await request(app)
        .post('/api/v1/stories/remix')
        .set('Origin', origin)
        .send({ ...baseRemixPayload, variationSeed: 10 });
      expect(postRes.status).toBe(200);
      expect(postRes.headers['access-control-allow-origin']).toBe(origin);
      expect(postRes.body.usedFallback).toBe(false);
    }
  });

  it('normalizes configured origins and rejects unauthorized or insecure origins in production', async () => {
    const app = createApp({
      storyClient: null,
      isProduction: true,
      allowedOrigins: ['  HTTPS://WWW.ElementaryMath.org/  '],
    });

    const okPreflight = await request(app)
      .options('/api/v1/stories/remix')
      .set('Origin', 'https://www.elementarymath.org')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    expect(okPreflight.status).toBe(204);
    expect(okPreflight.headers['access-control-allow-origin']).toBe('https://www.elementarymath.org');

    const rejectedOrigins = [
      'https://evil.example.com',
      'http://www.elementarymath.org',
      'https://www.elementarymath.org.evil.com',
      'http://localhost:5173',
    ];
    for (const badOrigin of rejectedOrigins) {
      const preflight = await request(app)
        .options('/api/v1/stories/remix')
        .set('Origin', badOrigin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');
      expect(preflight.headers['access-control-allow-origin'], `rejected ${badOrigin}`).toBeUndefined();
    }

    const devApp = createApp({ storyClient: null, isProduction: false });
    const devPreflight = await request(devApp)
      .options('/api/v1/stories/remix')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect(devPreflight.status).toBe(204);
    expect(devPreflight.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('parses ALLOWED_ORIGINS from env and falls back to defaults when blank or comma-only', async () => {
    const prev = process.env.ALLOWED_ORIGINS;
    try {
      process.env.ALLOWED_ORIGINS = ' , , ';
      const fallbackApp = createApp({ storyClient: null, isProduction: true });
      const fallbackRes = await request(fallbackApp)
        .options('/api/v1/stories/remix')
        .set('Origin', 'https://www.elementarymath.org')
        .set('Access-Control-Request-Method', 'POST');
      expect(fallbackRes.status).toBe(204);
      expect(fallbackRes.headers['access-control-allow-origin']).toBe('https://www.elementarymath.org');

      process.env.ALLOWED_ORIGINS =
        '"https://elementarymath.org/", "https://www.elementarymath.org" , , https://5th-grade-math-studio.github.io';
      const envApp = createApp({ storyClient: null, isProduction: true });
      for (const origin of [
        'https://elementarymath.org',
        'https://www.elementarymath.org',
        'https://5th-grade-math-studio.github.io',
      ]) {
        const res = await request(envApp)
          .options('/api/v1/stories/remix')
          .set('Origin', origin)
          .set('Access-Control-Request-Method', 'POST');
        expect(res.status).toBe(204);
        expect(res.headers['access-control-allow-origin']).toBe(origin);
      }

      const blankOptionApp = createApp({
        storyClient: null,
        isProduction: true,
        allowedOrigins: ['  ', 'https://www.elementarymath.org/'],
      });
      const blankOptionRes = await request(blankOptionApp)
        .options('/api/v1/stories/remix')
        .set('Origin', 'https://www.elementarymath.org')
        .set('Access-Control-Request-Method', 'POST');
      expect(blankOptionRes.status).toBe(204);
      expect(blankOptionRes.headers['access-control-allow-origin']).toBe('https://www.elementarymath.org');
    } finally {
      if (prev === undefined) {
        delete process.env.ALLOWED_ORIGINS;
      } else {
        process.env.ALLOWED_ORIGINS = prev;
      }
    }
  });

  it('rejects invalid theme or free-text oversized payloads with 400', async () => {
    const app = createApp({ storyClient: null });
    const res = await request(app).post('/api/v1/stories/remix').send({
      ...baseRemixPayload,
      theme: 'custom-free-text-theme',
    });
    expect(res.status).toBe(400);
  });

  it('returns 503 when story service is not configured', async () => {
    const app = createApp({ storyClient: null });
    const res = await request(app).post('/api/v1/stories/remix').send(baseRemixPayload);
    expect(res.status).toBe(503);
  });

  it('retries once when model drops a number and succeeds on valid retry', async () => {
    const generateJson = vi
      .fn<StoryModelClient['generateJson']>()
      .mockResolvedValueOnce({
        scenario: 'A moon base packs 760 oxygen tanks into crates of 24 tanks each. How many crates?',
        cluePhrases: ['760 oxygen tanks'],
        clueReason: 'Divide to find equal crates.',
        vocab: [],
      })
      .mockResolvedValueOnce({
        scenario: 'A moon base packs 768 oxygen tanks into crates of 24 tanks each. How many crates?',
        cluePhrases: ['768 oxygen tanks', 'crates of 24 tanks', 'bogus clue'],
        clueReason: 'Split 768 into groups of 24 by dividing.',
        vocab: [{ term: 'Equal groups', definition: 'Groups that have the same number.' }],
      });

    const app = createApp({ storyClient: { generateJson } });
    const res = await request(app).post('/api/v1/stories/remix').send({
      ...baseRemixPayload,
      variationSeed: 2,
    });

    expect(res.status).toBe(200);
    expect(generateJson).toHaveBeenCalledTimes(2);
    expect(res.body.usedFallback).toBe(false);
    expect(res.body.cluePhrases).toEqual(['768 oxygen tanks', 'crates of 24 tanks']);
    expect(res.body.vocab).toHaveLength(1);
  });

  it('falls back to base scenario when model fails number verification twice', async () => {
    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      scenario: 'A rocket has 500 bolts and puts 10 in each kit. How many kits?',
      cluePhrases: ['500 bolts'],
      clueReason: 'Divide.',
      vocab: [],
    });

    const app = createApp({ storyClient: { generateJson } });
    const res = await request(app).post('/api/v1/stories/remix').send({
      ...baseRemixPayload,
      variationSeed: 3,
    });

    expect(res.status).toBe(200);
    expect(generateJson).toHaveBeenCalledTimes(2);
    expect(res.body.usedFallback).toBe(true);
    expect(res.body.scenario).toBe(baseRemixPayload.baseScenario);
  });

  it('batch-generates worksheet stories with per-item verification fallback', async () => {
    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      items: [
        {
          id: 'q1',
          scenario: 'Coach Mia has 48 soccer balls and puts 6 in each bag. How many bags?',
          cluePhrases: ['48 soccer balls', '6 in each bag'],
          clueReason: 'Divide 48 by 6.',
        },
        {
          id: 'q2',
          scenario: 'Wrong numbers 99 and 11 here for testing fallback.',
          cluePhrases: [],
          clueReason: 'Bad item.',
        },
      ],
      vocab: [{ term: 'Quotient', definition: 'The answer to a division problem.' }],
    });

    const app = createApp({ storyClient: { generateJson } });
    const res = await request(app)
      .post('/api/v1/stories/worksheet')
      .send({
        grade: 3,
        topicLabel: 'Unit 4 · Division',
        theme: 'sports',
        readingLevel: 'standard',
        variationSeed: 1,
        items: [
          {
            id: 'q1',
            unitLabel: 'Unit 4',
            standard: '3.OA.A.2',
            basePrompt: 'Divide 48 into equal groups of 6.',
            requiredNumbers: ['48', '6'],
            expectedDisplay: '8',
            hint: 'Think 6 × ? = 48.',
          },
          {
            id: 'q2',
            unitLabel: 'Unit 1',
            standard: '3.OA.A.1',
            basePrompt: 'Find 5 × 7.',
            requiredNumbers: ['5', '7'],
            expectedDisplay: '35',
            hint: 'Skip count by 5 seven times.',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.usedFallbackCount).toBe(1);
    expect(res.body.items[0].usedFallback).toBe(false);
    expect(res.body.items[1].usedFallback).toBe(true);
    expect(res.body.items[1].scenario).toBe('Find 5 × 7.');
  });

  it('streams a downloadable PDF from /api/v1/pdf/worksheet', async () => {
    const app = createApp({ storyClient: null });
    const res = await request(app)
      .post('/api/v1/pdf/worksheet')
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (c: Buffer) => chunks.push(c));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .send({
        title: 'Test Exit Ticket',
        subtitle: 'Grade 5 Mixed Review',
        directions: 'Show your work cleanly.',
        grade: 5,
        includeAnswerKey: true,
        problems: [
          {
            id: 1,
            unitLabel: 'Unit 1',
            standard: '5.MD.C.5',
            prompt: 'Find the volume of a 3 × 4 × 5 box.',
            expectedDisplay: '60',
            hint: 'Multiply length × width × height.',
            workStyle: 'box',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toContain('test-exit-ticket.pdf');
    expect((res.body as Buffer).subarray(0, 6).toString('latin1')).toBe('%PDF-1');
  });

  it('enforces sliding-window rate limits with 429', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: {
        pdf: { windowMs: 60_000, maxRequests: 1 },
      },
    });
    const payload = {
      title: 'Rate Limit Check',
      subtitle: 'Grade 4',
      directions: 'Solve.',
      grade: 4,
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '4.OA.A.1',
          prompt: 'Solve 6 × 7.',
          expectedDisplay: '42',
          workStyle: 'box',
        },
      ],
    };

    const first = await request(app).post('/api/v1/pdf/worksheet').send(payload);
    expect(first.status).toBe(200);
    const second = await request(app)
      .post('/api/v1/pdf/worksheet')
      .set('Origin', 'https://www.elementarymath.org')
      .send(payload);
    expect(second.status).toBe(429);
    expect(second.headers['retry-after']).toBeDefined();
    expect(second.headers['access-control-allow-origin']).toBe('https://www.elementarymath.org');
  });

  it('preserves CORS headers on 503 responses and documents valid gcloud ^@^ delimiter in README', async () => {
    const app = createApp({ storyClient: null, isProduction: true });
    const res = await request(app)
      .post('/api/v1/stories/remix')
      .set('Origin', 'https://www.elementarymath.org')
      .send(baseRemixPayload);
    expect(res.status).toBe(503);
    expect(res.headers['access-control-allow-origin']).toBe('https://www.elementarymath.org');

    const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8');
    expect(readme).toContain(
      '--set-env-vars "^@^NODE_ENV=production@GEMINI_MODEL=gemini-3.5-flash-lite@ALLOWED_ORIGINS=https://elementarymath.org,https://www.elementarymath.org,https://5th-grade-math-studio.github.io"'
    );
    expect(readme).toContain(
      '--update-env-vars "^@^ALLOWED_ORIGINS=https://elementarymath.org,https://www.elementarymath.org,https://5th-grade-math-studio.github.io"'
    );
  });
});
