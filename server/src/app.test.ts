import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import {
  auditPdfRequests,
  buildAll32KindsSelfTestRequests,
} from '../scripts/auditPdfWorkspaces.js';
import { buildWorksheetPdfRequest } from '../../src/components/worksheet/worksheetPdfRequest.js';
import {
  WORKSHEET_BUILDERS,
  buildPdfAuditRequests,
  withSeededMathRandom,
} from '../../src/math/diagramAudit/auditor.js';
import {
  getGradeReadingCalibration,
  verifyStoryPayload,
  type StoryModelClient,
} from './services/storyGenerator.js';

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

  it('rejects invalid language codes with 400 and remains backward compatible when language is omitted', async () => {
    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      scenario: 'A team packs 768 star charts into 24 boxes for a science mission.',
      cluePhrases: ['768 star charts', '24 boxes'],
      clueReason: 'Divide 768 by 24.',
      vocab: [],
    });
    const app = createApp({ storyClient: { generateJson } });

    const badRemix = await request(app).post('/api/v1/stories/remix').send({
      ...baseRemixPayload,
      language: 'fr',
    });
    expect(badRemix.status).toBe(400);

    const badPdf = await request(app).post('/api/v1/pdf/worksheet').send({
      title: 'Invalid Language',
      subtitle: 'Grade 5',
      directions: 'Solve.',
      grade: 5,
      language: 'fr',
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '5.NBT.B.6',
          prompt: 'Divide 768 by 24.',
          expectedDisplay: '32',
        },
      ],
    });
    expect(badPdf.status).toBe(400);

    const omittedLangRes = await request(app).post('/api/v1/stories/remix').send({
      ...baseRemixPayload,
      variationSeed: 401,
    });
    expect(omittedLangRes.status).toBe(200);
    expect(omittedLangRes.body.usedFallback).toBe(false);
    expect(generateJson.mock.calls[0][0].userPrompt).toContain('Output Language: English.');
  });

  it('isolates singleStoryCache keys between English and Spanish and requests Spanish es-US prompts', async () => {
    const generateJson = vi
      .fn<StoryModelClient['generateJson']>()
      .mockResolvedValueOnce({
        scenario: 'An observatory packs 768 star charts into 24 boxes. How many charts per box?',
        cluePhrases: ['768 star charts', '24 boxes'],
        clueReason: 'Divide 768 by 24.',
        vocab: [{ term: 'Quotient', definition: 'The result of dividing.' }],
      })
      .mockResolvedValueOnce({
        scenario:
          'Un observatorio espacial empaca 768 mapas estelares en 24 cajas iguales. ¿Cuántos mapas van en cada caja?',
        cluePhrases: ['768 mapas estelares', '24 cajas iguales'],
        clueReason: 'Repartir 768 en 24 grupos iguales significa dividir.',
        vocab: [
          {
            term: 'Cociente de división entera',
            definition:
              'El resultado que obtienes cuando repartes una cantidad total en grupos exactamente iguales sin cambiar los dígitos.',
          },
          { term: 'Divisor', definition: 'El número de grupos iguales entre los que repartes.' },
        ],
      });

    const app = createApp({ storyClient: { generateJson } });
    const sharedReq = {
      ...baseRemixPayload,
      readingLevel: 'standard' as const,
      variationSeed: 402,
    };

    const enRes = await request(app).post('/api/v1/stories/remix').send({
      ...sharedReq,
      language: 'en',
    });
    expect(enRes.status).toBe(200);
    expect(enRes.body.scenario).toContain('observatory');

    const esRes = await request(app).post('/api/v1/stories/remix').send({
      ...sharedReq,
      language: 'es',
    });
    expect(esRes.status).toBe(200);
    expect(generateJson).toHaveBeenCalledTimes(2);
    expect(esRes.body.usedFallback).toBe(false);
    expect(esRes.body.scenario).toContain('observatorio');
    expect(esRes.body.cluePhrases).toEqual(['768 mapas estelares', '24 cajas iguales']);
    expect(esRes.body.vocab).toHaveLength(2);
    expect(esRes.body.vocab[0].definition.length).toBeGreaterThan(100);

    const esCall = generateJson.mock.calls[1][0];
    expect(esCall.maxOutputTokens).toBe(700);
    expect(esCall.userPrompt).toContain('Output Language: Spanish (es-US');
    expect(esCall.userPrompt).toContain('3,45');
    expect(esCall.userPrompt).toContain('2 to 4 helpful math vocabulary items');

    // Second Spanish call hits cache, leaving model calls at 2
    const esCached = await request(app).post('/api/v1/stories/remix').send({
      ...sharedReq,
      language: 'es',
    });
    expect(esCached.status).toBe(200);
    expect(esCached.body.scenario).toBe(esRes.body.scenario);
    expect(generateJson).toHaveBeenCalledTimes(2);
  });

  it('rejects Spanish spelled-out numbers or comma-decimals and retries/falls back cleanly', async () => {
    const generateJson = vi
      .fn<StoryModelClient['generateJson']>()
      .mockResolvedValueOnce({
        scenario: 'Sofía compra un cuaderno por $3,45 y lápices por 1.80 en la tienda escolar.',
        cluePhrases: ['un cuaderno'],
        clueReason: 'Suma los precios.',
        vocab: [],
      })
      .mockResolvedValueOnce({
        scenario: 'Sofía compra un cuaderno por $3.45 y lápices de colores por $1.80. ¿Cuánto gasta en total?',
        cluePhrases: ['$3.45', '$1.80', 'frase inventada'],
        clueReason: 'Sumar $3.45 y $1.80 da el total.',
        vocab: [{ term: 'Suma decimal', definition: 'Unir cantidades con punto decimal alineado.' }],
      });

    const app = createApp({ storyClient: { generateJson } });
    const moneyPayload = {
      grade: 5 as const,
      category: 'Decimal Addition',
      standard: '5.NBT.B.7',
      operationSummary: '3.45 + 1.80',
      requiredNumbers: ['3.45', '1.80'],
      baseScenario: 'Jordan buys a notebook for $3.45 and colored pencils for $1.80. How much in total?',
      baseClueReason: 'Add $3.45 and $1.80 to find the total cost.',
      theme: 'school' as const,
      readingLevel: 'standard' as const,
      language: 'es' as const,
      variationSeed: 403,
    };

    const retryOk = await request(app).post('/api/v1/stories/remix').send(moneyPayload);
    expect(retryOk.status).toBe(200);
    expect(generateJson).toHaveBeenCalledTimes(2);
    expect(retryOk.body.usedFallback).toBe(false);
    expect(retryOk.body.cluePhrases).toEqual(['$3.45', '$1.80']);

    // Double failure with Spanish number words ("tres" / "veinticuatro") falls back to baseScenario
    const failClient: StoryModelClient = {
      generateJson: vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
        scenario: 'Sofía compra un cuaderno por tres dólares y cuarenta y cinco centavos y lápices por uno con ochenta.',
        cluePhrases: ['tres dólares'],
        clueReason: 'Suma.',
        vocab: [],
      }),
    };
    const failApp = createApp({ storyClient: failClient });
    const fallbackRes = await request(failApp)
      .post('/api/v1/stories/remix')
      .send({ ...moneyPayload, variationSeed: 404 });

    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.usedFallback).toBe(true);
    expect(fallbackRes.body.scenario).toBe(moneyPayload.baseScenario);
  });

  it('batch-generates Spanish worksheet stories with higher token budget and expanded vocab limits', async () => {
    const longTerm = 'Multiplicación de factores con valor posicional'; // 47 chars (<= 48)
    const longDef =
      'Operación matemática que consiste en sumar un número tantas veces como indica otro número para encontrar el producto total.'; // 123 chars

    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      items: [
        {
          id: 'es-1',
          scenario: 'Un equipo de robótica arma 24 cajas con 15 tornillos cada una. ¿Cuántos tornillos usan?',
          cluePhrases: ['24 cajas', '15 tornillos'],
          clueReason: 'Multiplica 24 por 15 para hallar el total.',
        },
        {
          id: 'es-2',
          scenario: 'Esta historia cambió los números a noventa y nueve.',
          cluePhrases: [],
          clueReason: 'Incorrecto.',
        },
      ],
      vocab: [{ term: longTerm, definition: longDef }],
    });

    const app = createApp({ storyClient: { generateJson } });
    const res = await request(app)
      .post('/api/v1/stories/worksheet')
      .send({
        grade: 4,
        topicLabel: 'Unit 6 · Multiplication',
        theme: 'makerspace',
        readingLevel: 'standard',
        language: 'es',
        variationSeed: 1,
        items: [
          {
            id: 'es-1',
            unitLabel: 'Unit 6',
            standard: '4.NBT.B.5',
            basePrompt: 'Multiply 24 × 15.',
            requiredNumbers: ['24', '15'],
            expectedDisplay: '360',
            hint: 'Break 15 into 10 + 5.',
          },
          {
            id: 'es-2',
            unitLabel: 'Unit 6',
            standard: '4.NBT.B.5',
            basePrompt: 'Multiply 12 × 14.',
            requiredNumbers: ['12', '14'],
            expectedDisplay: '168',
            hint: 'Break 14 into 10 + 4.',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.usedFallbackCount).toBe(1);
    expect(res.body.items[0].usedFallback).toBe(false);
    expect(res.body.items[0].scenario).toContain('robótica');
    expect(res.body.items[1].usedFallback).toBe(true);
    expect(res.body.items[1].scenario).toBe('Multiply 12 × 14.');
    expect(res.body.vocab).toEqual([{ term: longTerm, definition: longDef }]);

    const call = generateJson.mock.calls[0][0];
    expect(call.maxOutputTokens).toBe(450 + 2 * 320);
    expect(call.userPrompt).toContain('Output Language: Spanish (es-US');
    expect(call.userPrompt).toContain('3-5 helpful math vocabulary words with kid-friendly Spanish definitions');
  });

  it('validates 400-char directions and PdfWorkspaceSchema on /api/v1/pdf/worksheet', async () => {
    const app = createApp({ storyClient: null });

    const okRes = await request(app)
      .post('/api/v1/pdf/worksheet')
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (c: Buffer) => chunks.push(c));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .send({
        title: 'Coordinate Plane and Box Division Sheet',
        subtitle: 'Grade 5 Practice',
        directions: 'D'.repeat(400),
        grade: 5,
        includeAnswerKey: true,
        problems: [
          {
            id: 1,
            unitLabel: 'Unit 7',
            standard: '5.G.A.1',
            prompt: 'Plot point A at (2, 3) and point B at (6, 3).',
            expectedDisplay: '(2, 3), (6, 3)',
            workStyle: 'grid',
            workspace: {
              kind: 'coordinate-plane',
              maxAxis: 10,
              connectPolygon: true,
              points: [{ x: 2, y: 3, label: 'A' }],
            },
          },
          {
            id: 2,
            unitLabel: 'Unit 4',
            standard: '5.NBT.B.6',
            prompt: 'Divide 768 by 24.',
            expectedDisplay: '32',
            workStyle: 'box',
            workspace: {
              kind: 'box-division',
              dividend: 768,
              divisor: 24,
              digits: 3,
            },
          },
        ],
      });

    expect(okRes.status).toBe(200);
    expect(okRes.headers['content-type']).toContain('application/pdf');
    expect((okRes.body as Buffer).subarray(0, 6).toString('latin1')).toBe('%PDF-1');

    const tooLongDir = await request(app)
      .post('/api/v1/pdf/worksheet')
      .send({
        title: 'Too Long Directions',
        subtitle: 'Grade 5',
        directions: 'D'.repeat(401),
        grade: 5,
        problems: [
          {
            id: 1,
            unitLabel: 'Unit 1',
            standard: '5.MD.C.5',
            prompt: 'Find volume.',
            expectedDisplay: '24',
          },
        ],
      });
    expect(tooLongDir.status).toBe(400);

    const badWorkspace = await request(app)
      .post('/api/v1/pdf/worksheet')
      .send({
        title: 'Invalid Workspace',
        subtitle: 'Grade 5',
        directions: 'Solve.',
        grade: 5,
        problems: [
          {
            id: 1,
            unitLabel: 'Unit 1',
            standard: '5.MD.C.5',
            prompt: 'Find volume.',
            expectedDisplay: '24',
            workspace: { kind: 'unknown-kind' },
          },
        ],
      });
    expect(badWorkspace.status).toBe(400);
  });

  it('supports Grades K-2 (0, 1, 2) and K./1./2. CCSS standards with K-2 reading calibration', async () => {
    expect(getGradeReadingCalibration(0)).toContain('5-8 words');
    expect(getGradeReadingCalibration(1)).toContain('6-10 words');
    expect(getGradeReadingCalibration(2)).toContain('8-12 words');
    expect(getGradeReadingCalibration(3)).toBe('');

    const generateJson = vi
      .fn<StoryModelClient['generateJson']>()
      .mockResolvedValueOnce({
        scenario: 'Maya sees 4 ducks and 3 frogs by the pond. How many animals are there?',
        cluePhrases: ['4 ducks', '3 frogs'],
        clueReason: 'Add 4 and 3 to find how many in all.',
        vocab: [],
      })
      .mockResolvedValueOnce({
        items: [
          {
            id: 'g1-1',
            scenario: 'Leo puts 8 pencils in a cup and adds 5 more pencils. How many pencils?',
            cluePhrases: ['8 pencils', '5 more pencils'],
            clueReason: 'Add 8 + 5.',
          },
        ],
        vocab: [],
      });

    const app = createApp({ storyClient: { generateJson } });

    const kRemix = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        grade: 0,
        category: 'Add Within 10',
        standard: 'K.OA.A.1',
        operationSummary: '4 + 3',
        requiredNumbers: ['4', '3'],
        baseScenario: 'There are 4 red blocks and 3 blue blocks. How many blocks in all?',
        baseClueReason: 'Count on from 4 by 3.',
        theme: 'animals',
        readingLevel: 'standard',
        variationSeed: 1,
      });
    expect(kRemix.status).toBe(200);
    expect(kRemix.body.usedFallback).toBe(false);
    expect(generateJson.mock.calls[0][0].systemInstruction).toContain('Grades K-5');
    expect(generateJson.mock.calls[0][0].userPrompt).toContain('Grade: Kindergarten (K)');
    expect(generateJson.mock.calls[0][0].userPrompt).toContain('Early-Grade Reading Calibration:');

    const g1Worksheet = await request(app)
      .post('/api/v1/stories/worksheet')
      .send({
        grade: 1,
        topicLabel: 'Unit 2 · Add & Subtract Within 20',
        theme: 'school',
        readingLevel: 'standard',
        variationSeed: 2,
        items: [
          {
            id: 'g1-1',
            unitLabel: 'Unit 2',
            standard: '1.OA.C.6',
            basePrompt: 'There are 8 pencils and 5 more pencils. How many in all?',
            requiredNumbers: ['8', '5'],
            expectedDisplay: '13',
            hint: 'Make a 10 first: 8 + 2 + 3.',
          },
        ],
      });
    expect(g1Worksheet.status).toBe(200);
    expect(g1Worksheet.body.usedFallbackCount).toBe(0);
    expect(generateJson.mock.calls[1][0].userPrompt).toContain('Grade: 1');
    expect(generateJson.mock.calls[1][0].userPrompt).toContain('Early-Grade Reading Calibration:');

    const g2Pdf = await request(app)
      .post('/api/v1/pdf/worksheet')
      .send({
        title: 'Grade 2 Skip Counting',
        subtitle: 'Grade 2 · Unit 1',
        directions: 'Show your thinking.',
        grade: 2,
        problems: [
          {
            id: 1,
            unitLabel: 'Unit 1',
            standard: '2.NBT.A.2',
            prompt: 'Count by 5s starting at 25.',
            expectedDisplay: '30, 35, 40',
          },
        ],
      });
    expect(g2Pdf.status).toBe(200);
    expect(g2Pdf.headers['content-type']).toContain('application/pdf');

    const badGrade = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        ...baseRemixPayload,
        grade: 6,
      });
    expect(badGrade.status).toBe(400);

    const badStandard = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        ...baseRemixPayload,
        standard: '6.RP.A.1',
      });
    expect(badStandard.status).toBe(400);
  });
});

describe('POST /api/v1/pdf/worksheet real payload integration', () => {
  it('renders valid %PDF- documents for all 48 unit worksheets and ExitTicket/ReviewPacket/WordProblem payloads', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: {
        pdf: { windowMs: 60_000, maxRequests: 250 },
      },
    });

    expect(WORKSHEET_BUILDERS.length).toBe(48);

    const assertPdfResponse = async (
      label: string,
      payload: ReturnType<typeof buildWorksheetPdfRequest>
    ) => {
      const res = await request(app)
        .post('/api/v1/pdf/worksheet')
        .send(payload);
      expect(res.status, `${label} HTTP status`).toBe(200);
      expect(res.headers['content-type'], `${label} content-type`).toMatch(/application\/pdf/);
      const pdfBuf = Buffer.isBuffer(res.body)
        ? res.body
        : Buffer.from(typeof res.text === 'string' ? res.text : '', 'latin1');
      expect(pdfBuf.length, `${label} byte length`).toBeGreaterThan(500);
      expect(pdfBuf.subarray(0, 5).toString('ascii'), `${label} %PDF- header`).toBe('%PDF-');
    };

    for (const builder of WORKSHEET_BUILDERS) {
      const spec = withSeededMathRandom(101, () => builder.build());
      const reqPayload = buildWorksheetPdfRequest(spec);
      await assertPdfResponse(`unit:${builder.id}`, reqPayload);
    }

    const auditPayloads = buildPdfAuditRequests();
    const exitSamples = [
      auditPayloads.find((p) => p.generator.startsWith('gk-unit-1:')),
      auditPayloads.find((p) => p.generator.startsWith('g3-unit-2:')),
      auditPayloads.find((p) => p.generator.startsWith('unit-1:')),
    ].filter((item): item is NonNullable<typeof item> => Boolean(item));
    expect(exitSamples.length).toBe(3);
    for (const sample of exitSamples) {
      await assertPdfResponse(sample.generator, sample.request);
    }

    const reviewSamples = auditPayloads
      .filter((p) => p.generator.startsWith('review-packet:'))
      .slice(0, 6);
    expect(reviewSamples.length).toBe(6);
    for (const sample of reviewSamples) {
      await assertPdfResponse(sample.generator, sample.request);
    }

    const wpMixed = auditPayloads.find(
      (p) => p.generator === 'word-problem-studio:mixed'
    );
    const wpExplicitSpanishVocab = auditPayloads.find(
      (p) =>
        p.generator.startsWith('word-problem-studio:explicit:') &&
        p.request.language === 'es' &&
        (p.request.vocab?.length ?? 0) > 0
    );
    expect(wpMixed).toBeDefined();
    expect(wpExplicitSpanishVocab).toBeDefined();
    await assertPdfResponse(wpMixed!.generator, wpMixed!.request);
    await assertPdfResponse(
      wpExplicitSpanishVocab!.generator,
      wpExplicitSpanishVocab!.request
    );
  }, 30_000);

  it('audits all 32 PdfWorkspaceSpec kinds cleanly and flags synthetic answer leaks, blank number lines, and invalid schemas', async () => {
    const cleanRes = await auditPdfRequests(buildAll32KindsSelfTestRequests());
    expect(cleanRes.checkedRequests).toBe(32);
    expect(cleanRes.coveredKinds.length).toBe(32);
    expect(cleanRes.findings).toEqual([]);

    const badPayloads = [
      {
        surface: 'server-pdf',
        generator: 'neg:ten-frame',
        request: {
          title: 'Neg Ten Frame',
          subtitle: 'Kindergarten',
          directions: 'Count.',
          grade: 0 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 1',
              standard: 'K.CC.B.5',
              prompt: 'How many counters?',
              expectedDisplay: '7',
              workStyle: 'box' as const,
              workspace: { kind: 'ten-frame' as const, frameSize: 10 as const, filledA: 7, hideCount: false },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:base-ten-chart',
        request: {
          title: 'Neg Base Ten',
          subtitle: 'Grade 1',
          directions: 'Count.',
          grade: 1 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 4',
              standard: '1.NBT.B.2',
              prompt: 'What number is modeled?',
              expectedDisplay: '43',
              workStyle: 'box' as const,
              workspace: { kind: 'base-ten-chart' as const, tens: 4, ones: 3, hideTotal: false },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:open-number-line',
        request: {
          title: 'Neg Open Number Line',
          subtitle: 'Grade 2',
          directions: 'Add.',
          grade: 2 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 2',
              standard: '2.NBT.B.5',
              prompt: 'Find 24 + 13.',
              expectedDisplay: '37',
              workStyle: 'box' as const,
              workspace: {
                kind: 'open-number-line' as const,
                min: 0,
                max: 50,
                start: 24,
                jumps: [10, 3],
                hideEnd: false,
              },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:coin-tray',
        request: {
          title: 'Neg Coin Tray',
          subtitle: 'Grade 2',
          directions: 'Count.',
          grade: 2 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 6',
              standard: '2.MD.C.8',
              prompt: 'Find the total value.',
              expectedDisplay: '35¢',
              workStyle: 'box' as const,
              workspace: {
                kind: 'coin-tray' as const,
                coins: ['quarter' as const, 'dime' as const],
                hideTotal: false,
              },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:clock-face',
        request: {
          title: 'Neg Clock Face',
          subtitle: 'Grade 1',
          directions: 'Tell time.',
          grade: 1 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 7',
              standard: '1.MD.B.3',
              prompt: 'What time does the clock show?',
              expectedDisplay: '4:30',
              workStyle: 'box' as const,
              workspace: {
                kind: 'clock-face' as const,
                hour: 4,
                minute: 30,
                precision: 'half-hour' as const,
                hideDigital: false,
              },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:k2-compare',
        request: {
          title: 'Neg K2 Compare',
          subtitle: 'Kindergarten',
          directions: 'Compare.',
          grade: 0 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 2',
              standard: 'K.CC.C.6',
              prompt: 'Compare 6 and 9.',
              expectedDisplay: '<',
              workStyle: 'box' as const,
              workspace: {
                kind: 'k2-compare' as const,
                variant: 'number-line' as const,
                valueA: 6,
                valueB: 9,
                labelA: '6',
                labelB: '9',
                hideComparison: false,
              },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:ruler-measure',
        request: {
          title: 'Neg Ruler Measure',
          subtitle: 'Grade 2',
          directions: 'Measure.',
          grade: 2 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 5',
              standard: '2.MD.A.1',
              prompt: 'Measure the ribbon.',
              expectedDisplay: '6 in',
              workStyle: 'box' as const,
              workspace: {
                kind: 'ruler-measure' as const,
                unit: 'in' as const,
                maxUnits: 12,
                objectUnits: 6,
                objectLabel: 'Ribbon',
                hideMeasurement: false,
              },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:blank-number-line',
        request: {
          title: 'Neg Blank Number Line',
          subtitle: 'Grade 3',
          directions: 'Locate.',
          grade: 3 as const,
          includeAnswerKey: true,
          problems: [
            {
              id: 1,
              unitLabel: 'Unit 3',
              standard: '3.NF.A.2',
              prompt: 'Locate 3/4 on the number line.',
              expectedDisplay: '3/4',
              workStyle: 'box' as const,
              workspace: {
                kind: 'number-line' as const,
                min: 0,
                max: 1,
                stepDenom: 4,
                tickLabels: ['', '', '', '', ''],
              },
            },
          ],
        },
      },
      {
        surface: 'server-pdf',
        generator: 'neg:invalid-schema',
        request: {
          title: '',
          subtitle: 'Grade 3',
          directions: 'Invalid.',
          grade: 9 as unknown as 3,
          includeAnswerKey: true,
          problems: [],
        },
      },
    ];

    const badRes = await auditPdfRequests(badPayloads);
    expect(badRes.checkedRequests).toBe(9);
    const byGen = new Map<string, string[]>();
    for (const f of badRes.findings) {
      const list = byGen.get(f.generator) ?? [];
      list.push(f.category);
      byGen.set(f.generator, list);
    }
    expect(byGen.get('server-pdf:neg:ten-frame')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:base-ten-chart')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:open-number-line')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:coin-tray')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:clock-face')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:k2-compare')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:ruler-measure')).toContain('answer-leak');
    expect(byGen.get('server-pdf:neg:blank-number-line')).toContain('blank-fallback');
    expect(byGen.get('server-pdf:neg:invalid-schema')).toContain('pdf-parity-mismatch');
  }, 30_000);
});
