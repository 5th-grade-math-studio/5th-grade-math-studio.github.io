import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import {
  auditPdfPageGeometry,
  auditPdfRequests,
  buildAll32KindsSelfTestRequests,
  extractPdfPagesInfo,
  extractPdfStreams,
} from '../scripts/auditPdfWorkspaces.js';
import { SPANISH_PDF_LABELS } from './services/pdfLabels.js';
import {
  getGradeReadingCalibration,
  verifyRemixedStory,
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

  it('rejects extra stray numbers and spelled-out numbers while respecting fixed manipulative/origin/power exemptions', () => {
    // Rejects extra stray digit/fraction/decimal tokens
    const strayInt = verifyRemixedStory(
      'Five astronauts pack 768 books into 24 boxes for 3 days. How many books per box?',
      ['768', '24'],
      [],
      20,
      580,
      { category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(strayInt.ok).toBe(false);
    expect(strayInt.extraNumbers).toContain('3');
    expect(strayInt.spelledNumbers).toContain('five');

    // Rejects stray numbers when requiredNumbers is []
    const emptyReqStray = verifyRemixedStory(
      'Locate vertex D of a rectangle with 4 sides on the grid.',
      [],
      [],
      20,
      580,
      { category: 'Park Design', operationSummary: 'Locate vertex D of a rectangle' }
    );
    expect(emptyReqStray.ok).toBe(false);
    expect(emptyReqStray.extraNumbers).toEqual(['4']);

    // Exempts (0, 0) ONLY when present in baseScenario/operationSummary
    const originAllowed = verifyRemixedStory(
      'Start at the museum entrance at (0, 0) and walk to the fossil exhibit at (4, 7).',
      ['(4, 7)'],
      [],
      20,
      580,
      {
        category: 'Map Navigation',
        operationSummary: 'Plot ordered pair (4, 7)',
        baseScenario: 'Start at the entrance at (0, 0) and plot (4, 7).',
      }
    );
    expect(originAllowed.ok).toBe(true);

    const originRejected = verifyRemixedStory(
      'A baker has 24 muffins starting at (0, 0) and packs 6 per box.',
      ['24', '6'],
      [],
      20,
      580,
      {
        category: 'Equal Groups',
        operationSummary: '24 ÷ 6',
        baseScenario: 'A baker packs 24 muffins into boxes of 6.',
      }
    );
    expect(originRejected.ok).toBe(false);

    // Exempts fixed manipulative/unit idioms ("1-unit", "10-frame", "5-frame", "120-chart" & Spanish equivalents)
    const tenFrameEs = verifyRemixedStory(
      'Leo coloca 4 fichas rojas y 3 amarillas en un marco de 10. ¿Cuántas fichas hay en total?',
      ['4', '3'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Add Within 10',
        operationSummary: '4 + 3',
        baseScenario: 'Leo places 4 red counters and 3 yellow counters on a 10-frame. How many in all?',
      }
    );
    expect(tenFrameEs.ok).toBe(true);

    const unitCubeEs = verifyRemixedStory(
      'Una caja mide 4 por 3 por 2 unidades y se llena con cubos de 1 unidad. ¿Cuántos cubos caben?',
      ['4', '3', '2'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Packing Unit Cubes',
        operationSummary: 'Volume: 4 × 3 × 2',
        baseScenario: 'A box is 4 by 3 by 2 units filled with 1-unit wooden cubes.',
      }
    );
    expect(unitCubeEs.ok).toBe(true);

    // Exempts superscript powers (10², 10³, 10⁴) when in baseScenario/operationSummary
    const powAllowed = verifyRemixedStory(
      'A rocket travels 4.5 × 10³ (1,000) meters to reach orbit. How many meters is that?',
      ['4.5', '1000'],
      [],
      20,
      580,
      {
        category: 'Place-Value Scaling',
        operationSummary: '4.5 × 10³ (1000)',
        baseScenario: 'Multiply 4.5 by 10³ (1,000).',
      }
    );
    expect(powAllowed.ok).toBe(true);

    const wrongPowRejected = verifyRemixedStory(
      'A rocket travels 4.5 × 10⁴ meters (1,000) to reach orbit.',
      ['4.5', '1000'],
      [],
      20,
      580,
      {
        category: 'Place-Value Scaling',
        operationSummary: '4.5 × 10³ (1000)',
        baseScenario: 'Multiply 4.5 by 10³ (1,000).',
      }
    );
    expect(wrongPowRejected.ok).toBe(false);
  });

  it('rejects European comma-decimals and conflicting dot-thousands in Spanish while preserving 3-decimal US numbers', () => {
    // Valid 3-decimal US numbers in requiredNumbers (4.672, 0.375, 1.805) MUST be preserved in lang=es
    const valid3Dec = verifyRemixedStory(
      'Una estación mide 4.672 litros y luego agrega 0.375 litros y 1.805 litros. ¿Cuánto hay en total?',
      ['4.672', '0.375', '1.805'],
      [],
      20,
      580,
      { language: 'es', category: 'Decimal Addition', operationSummary: '4.672 + 0.375 + 1.805' }
    );
    expect(valid3Dec.ok).toBe(true);

    // Rejects comma-decimals like 3,45
    const commaDec = verifyRemixedStory(
      'Sofía paga $3,45 por un cuaderno y $1.80 por lápices. ¿Cuánto gasta?',
      ['3.45', '1.80'],
      [],
      20,
      580,
      { language: 'es', category: 'Shopping', operationSummary: '3.45 + 1.80' }
    );
    expect(commaDec.ok).toBe(false);

    // Rejects conflicting dot-thousands 1.200 when 1200/1,200 is required
    const dotThousands = verifyRemixedStory(
      'Un camión lleva 1.200 botellas repartidas en 24 cajas. ¿Cuántas botellas hay en cada caja?',
      ['1200', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '1,200 ÷ 24' }
    );
    expect(dotThousands.ok).toBe(false);

    // Exempts "un" / "una" Spanish articles and English "once" / "one", while rejecting "un medio" and Spanish "once" (11)
    const esArticlesOk = verifyRemixedStory(
      'Un astronauta guarda 768 muestras en una caja de 24 compartimentos. ¿Cuántas van en cada uno?',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(esArticlesOk.ok).toBe(true);

    const esSpelledFraction = verifyRemixedStory(
      'Un astronauta comparte un medio litro con 24 kits y 768 muestras.',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(esSpelledFraction.ok).toBe(false);
    expect(esSpelledFraction.spelledNumbers).toContain('un medio');

    const enOnceOk = verifyRemixedStory(
      'Once a week, Maya packs 768 books into crates of 24 books each. How many crates?',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'en', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(enOnceOk.ok).toBe(true);

    const esOnceRejected = verifyRemixedStory(
      'Una clase lleva once cajas con 768 libros en 24 estantes. ¿Cuántos por estante?',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(esOnceRejected.ok).toBe(false);
    expect(esOnceRejected.spelledNumbers).toContain('once');
  });

  it('preserves operation semantics across composite volume, multiplication "in all", division, addition, and subtraction', () => {
    // Composite volume with multiplication + addition structure allows "in all"
    const compositeOk = verifyRemixedStory(
      'A rocket bay joins a 4 × 3 × 2 cargo module and a 2 × 3 × 5 lab module. How many 1-unit cubes fit in all?',
      ['4', '3', '2', '5'],
      [],
      20,
      580,
      {
        category: 'Shipping & Packing',
        operationSummary: 'Composite volume: (4 × 3 × 2) + (2 × 3 × 5)',
        baseScenario: 'Prism A (4 × 3 × 2) and Prism B (2 × 3 × 5) with 1-unit cubes.',
      }
    );
    expect(compositeOk.ok).toBe(true);

    // Multiplication allows "in all" / "en total"
    const multOk = verifyRemixedStory(
      'A garden plants 24 rows with 16 seeds in each row. How many seeds are planted in all?',
      ['24', '16'],
      [],
      20,
      580,
      { category: 'Equal Groups', operationSummary: '24 × 16' }
    );
    expect(multOk.ok).toBe(true);

    // Division drifting into "in all" is rejected
    const divDrift = verifyRemixedStory(
      'A library has 768 books and 24 crates. How many books are there in all?',
      ['768', '24'],
      [],
      20,
      580,
      { category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(divDrift.ok).toBe(false);
    expect(divDrift.operationDrift).toBeDefined();

    // Addition drifting into subtraction removal is rejected
    const addDrift = verifyRemixedStory(
      'Maya had 45 stickers and gave away 18 stickers. How many stickers remain?',
      ['45', '18'],
      [],
      20,
      580,
      { category: 'Addition Within 100', operationSummary: '45 + 18' }
    );
    expect(addDrift.ok).toBe(false);
    expect(addDrift.operationDrift).toBeDefined();

    // Subtraction drifting into addition without subtraction cue is rejected
    const subDrift = verifyRemixedStory(
      'Maya collects 45 shells and 18 rocks. How many items in all?',
      ['45', '18'],
      [],
      20,
      580,
      { category: 'Subtraction Within 1,000', operationSummary: '45 − 18' }
    );
    expect(subDrift.ok).toBe(false);
    expect(subDrift.operationDrift).toBeDefined();
  });

  it('rejects Spanish outputs with English math terminology or English question boilerplate', () => {
    const englishVocabLeak = verifyRemixedStory(
      'Un observatorio empaca 768 mapas en 24 cajas iguales. ¿Cuántos mapas van en cada caja?',
      ['768', '24'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Equal Groups',
        operationSummary: '768 ÷ 24',
        clueReason: 'Divide para hallar el cociente.',
        vocab: [{ term: 'Quotient', definition: 'El resultado de dividir.' }],
      }
    );
    expect(englishVocabLeak.ok).toBe(false);
    expect(englishVocabLeak.languageIssue).toContain('Quotient');

    const englishBoilerplate = verifyRemixedStory(
      'Un observatorio empaca 768 mapas en 24 cajas. How many mapas en total?',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(englishBoilerplate.ok).toBe(false);
    expect(englishBoilerplate.languageIssue).toBeDefined();
  });

  it('Gate 2 regressions (G2-2, G2-3, G2-4): catches 3rd-person division drift, Spanish [oó] boundaries, divide->multiply, subtract->sum, mixed/eq answer leaks, and expanded ES/EN vocabulary/number words', () => {
    // G2-2: 3rd-person singular "shares ... equally" in multiply
    const sharesEqually = verifyRemixedStory(
      'Maya shares 24 books equally among 4 tables. How many books per table?',
      ['24', '4'],
      [],
      20,
      580,
      {
        category: 'Equal Groups',
        operationSummary: '24 × 4',
        baseScenario: 'Maya packs 24 crates with 4 books in each crate.',
      }
    );
    expect(sharesEqually.ok).toBe(false);
    expect(sharesEqually.operationDrift).toBeDefined();

    // G2-2: trailing accented [oó] boundary (regaló / gastó / usó)
    const regaleSubDrift = verifyRemixedStory(
      'Sofía tenía 24 estampas en 4 filas y regaló algunas al final.',
      ['24', '4'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Equal Groups',
        operationSummary: '24 × 4',
        baseScenario: 'Sofía has 24 rows with 4 stickers in each row.',
      }
    );
    expect(regaleSubDrift.ok).toBe(false);
    expect(regaleSubDrift.operationDrift).toBeDefined();

    // G2-2: exempt "each crate holds" when baseScenario is multiply
    const multEachHoldsOk = verifyRemixedStory(
      'A rocket base has 24 crates. Each crate holds 16 star charts. How many star charts in all?',
      ['24', '16'],
      [],
      20,
      580,
      {
        category: 'Arrays & Area',
        operationSummary: '24 × 16',
        baseScenario: 'A school has 24 crates. Each crate holds 16 books. How many books in all?',
      }
    );
    expect(multEachHoldsOk.ok).toBe(true);

    // G2-2: reject divide -> multiply flip
    const divToMult = verifyRemixedStory(
      'A garden has 24 rows with 768 seedlings in each row. How many seedlings are planted?',
      ['768', '24'],
      [],
      20,
      580,
      {
        category: 'Equal Groups',
        operationSummary: '768 ÷ 24',
        baseScenario: 'A library packs 768 books into 24 boxes.',
      }
    );
    expect(divToMult.ok).toBe(false);
    expect(divToMult.operationDrift).toBeDefined();

    // G2-2: reject subtract -> "sum of" / "total number of" flip
    const subToSum = verifyRemixedStory(
      'Maya has 45 muffins and 18 cupcakes. What is the sum of the muffins?',
      ['45', '18'],
      [],
      20,
      580,
      {
        category: 'Subtraction Within 1,000',
        operationSummary: '45 − 18',
        baseScenario: 'Maya baked 45 muffins and sold 18. How many are left?',
      }
    );
    expect(subToSum.ok).toBe(false);
    expect(subToSum.operationDrift).toBeDefined();

    // G2-3: contiguous mixed-number expectedDisplay leak even when parts are in requiredNumbers
    const mixedLeak = verifyRemixedStory(
      'A baker uses 1 and 1/2 cups, making 1 1/2 cups total for the recipe.',
      ['1', '1/2'],
      [],
      20,
      580,
      {
        category: 'Fractions',
        operationSummary: '1 + 1/2',
        expectedDisplay: '1 1/2',
      }
    );
    expect(mixedLeak.ok).toBe(false);
    expect(mixedLeak.leakedAnswer).toBe('1 1/2');

    // G2-3: explicit equation answer leak even when expectedDisplay equals a requiredNumber
    const eqLeak = verifyRemixedStory(
      'Share 4 apples among 2 friends (4 ÷ 2 = 2). How many apples each?',
      ['4', '2'],
      [],
      20,
      580,
      {
        category: 'Equal Sharing',
        operationSummary: '4 ÷ 2',
        expectedDisplay: '2',
      }
    );
    expect(eqLeak.ok).toBe(false);
    expect(eqLeak.leakedAnswer).toBe('2');

    // G2-4: Spanish uno, veintiún, doscientos, English dozen
    const esUno = verifyRemixedStory(
      'Un equipo empaca 768 libros en 24 cajas y agrega uno más al final.',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(esUno.ok).toBe(false);
    expect(esUno.spelledNumbers).toContain('uno');

    const esDoscientos = verifyRemixedStory(
      'Un almacén envía doscientos mapas con 768 libros en 24 cajas.',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(esDoscientos.ok).toBe(false);
    expect(esDoscientos.spelledNumbers).toContain('doscientos');

    const enDozen = verifyRemixedStory(
      'Maya packs a dozen crates with 24 books and 16 pencils.',
      ['24', '16'],
      [],
      20,
      580,
      { language: 'en', category: 'Arrays & Area', operationSummary: '24 × 16' }
    );
    expect(enDozen.ok).toBe(false);
    expect(enDozen.spelledNumbers).toContain('dozen');

    // G2-4: singular English math leaks & expanded boilerplate in lang=es
    const esSingularLeak = verifyRemixedStory(
      'Un equipo empaca 768 libros en 24 cajas iguales. ¿Cuál es el resultado?',
      ['768', '24'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Equal Groups',
        operationSummary: '768 ÷ 24',
        vocab: [{ term: 'Fraction', definition: 'Parte de un entero.' }],
      }
    );
    expect(esSingularLeak.ok).toBe(false);
    expect(esSingularLeak.languageIssue).toContain('Fraction');

    const esExpandedBoilerplate = verifyRemixedStory(
      'Un equipo empaca 768 mapas en 24 cajas. How long es cada ruta?',
      ['768', '24'],
      [],
      20,
      580,
      { language: 'es', category: 'Equal Groups', operationSummary: '768 ÷ 24' }
    );
    expect(esExpandedBoilerplate.ok).toBe(false);
    expect(esExpandedBoilerplate.languageIssue).toBeDefined();
  });

  it('accepts valid Spanish "tenía" and "Factor"/"factor desconocido", while rejecting additive "more + sum of" subtraction bypasses', () => {
    // 1. "tenía" must NOT trigger English "ten" inside findSpelledOutStrayNumbers
    const teniaOk = verifyRemixedStory(
      'Maya tenía 500 estampas y regaló 264 estampas en su salón. ¿Cuántas estampas le quedan?',
      ['500', '264'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Subtraction Within 1,000',
        operationSummary: '500 − 264',
        baseScenario: 'Maya had 500 stickers and gave away 264. How many are left?',
      }
    );
    expect(teniaOk.ok).toBe(true);
    expect(teniaOk.spelledNumbers).toEqual([]);

    // 2. Canonical Spanish "Factor" / "factor desconocido" must NOT be flagged by ENGLISH_MATH_LEAK_RE
    const spanishFactorOk = verifyRemixedStory(
      'Un grupo arma 24 cajas con 15 libros cada una. ¿Cuántos libros hay en total?',
      ['24', '15'],
      [],
      20,
      580,
      {
        language: 'es',
        category: 'Equal Groups',
        operationSummary: '24 × 15',
        clueReason: 'Multiplica cada factor para encontrar el total.',
        vocab: [
          { term: 'Factor', definition: 'Un número que se multiplica por otro número.' },
          { term: 'Factor desconocido', definition: 'El número que falta en una multiplicación.' },
        ],
      }
    );
    expect(spanishFactorOk.ok).toBe(true);
    expect(spanishFactorOk.languageIssue).toBeUndefined();

    // 3. Subtraction story with additive "more" + "sum of" must be rejected
    const additiveMoreBypass = verifyRemixedStory(
      'A bakery made 500 space muffins and baked 264 more muffins. What is the sum of the muffins?',
      ['500', '264'],
      [],
      20,
      580,
      {
        category: 'Subtraction Within 1,000',
        operationSummary: '500 − 264',
        baseScenario: 'A bakery made 500 space muffins and sold 264. How many are left?',
      }
    );
    expect(additiveMoreBypass.ok).toBe(false);
    expect(additiveMoreBypass.operationDrift).toBeDefined();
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
  it('renders valid %PDF- documents for all 32 PdfWorkspaceSpec kinds and a Spanish vocab payload', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: {
        pdf: { windowMs: 60_000, maxRequests: 100 },
      },
    });

    const assertPdfResponse = async (label: string, payload: unknown) => {
      const res = await request(app)
        .post('/api/v1/pdf/worksheet')
        .send(payload as object);
      expect(res.status, `${label} HTTP status`).toBe(200);
      expect(res.headers['content-type'], `${label} content-type`).toMatch(/application\/pdf/);
      const pdfBuf = Buffer.isBuffer(res.body)
        ? res.body
        : Buffer.from(typeof res.text === 'string' ? res.text : '', 'latin1');
      expect(pdfBuf.length, `${label} byte length`).toBeGreaterThan(500);
      expect(pdfBuf.subarray(0, 5).toString('ascii'), `${label} %PDF- header`).toBe('%PDF-');
    };

    const all32 = buildAll32KindsSelfTestRequests();
    expect(all32.length).toBe(32);
    for (const item of all32) {
      await assertPdfResponse(`kind:${item.generator}`, item.request);
    }

    await assertPdfResponse('spanish-vocab', {
      title: 'Práctica de fracciones y vocabulario',
      subtitle: 'Grado 5 · Español',
      directions: 'Resuelve cada problema y muestra tu trabajo.',
      grade: 5,
      language: 'es',
      includeAnswerKey: true,
      vocab: [
        { term: 'Fracción equivalente', definition: 'Fracciones que representan la misma cantidad.' },
        { term: 'Denominador', definition: 'Número de partes iguales en un entero.' },
      ],
      problems: [
        {
          id: 1,
          unitLabel: 'Unidad 6',
          standard: '5.NF.A.1',
          prompt: 'Suma 1/2 + 1/3 usando un denominador común.',
          expectedDisplay: '5/6',
          hint: 'Convierte ambas fracciones a sextos.',
          workStyle: 'box',
          workspace: { kind: 'fraction-bars', bars: [{ label: '1/2', total: 2, shaded: 1 }, { label: '1/3', total: 3, shaded: 1 }] },
        },
      ],
    });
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

describe('R2-B hardened Story Remix & Worksheet routes', () => {
  it('retries with specific correctionNote when Spanish remix leaks English math vocab or stray numbers, and accepts empty requiredNumbers', async () => {
    const generateJson = vi
      .fn<StoryModelClient['generateJson']>()
      .mockResolvedValueOnce({
        scenario: 'Un equipo empaca 768 mapas en 24 cajas para 3 días. ¿Cuántos mapas por caja?',
        cluePhrases: ['768 mapas'],
        clueReason: 'Encuentra el quotient.',
        vocab: [{ term: 'Remainder', definition: 'Lo que sobra.' }],
      })
      .mockResolvedValueOnce({
        scenario: 'Un observatorio empaca 768 mapas estelares en 24 cajas iguales. ¿Cuántos mapas van en cada caja?',
        cluePhrases: ['768 mapas estelares', '24 cajas iguales'],
        clueReason: 'Repartir 768 entre 24 grupos iguales significa dividir.',
        vocab: [{ term: 'Cociente', definition: 'El resultado de una división.' }],
      })
      .mockResolvedValueOnce({
        scenario: 'En el mapa del parque, ubica el vértice faltante de un rectángulo usando los lados paralelos.',
        cluePhrases: ['vértice faltante'],
        clueReason: 'Los lados opuestos de un rectángulo tienen la misma longitud.',
        vocab: [{ term: 'Rectángulo', definition: 'Figura con cuatro ángulos rectos.' }],
      });

    const app = createApp({ storyClient: { generateJson } });
    const esRes = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        grade: 5,
        category: 'Equal Groups',
        standard: '5.NBT.B.6',
        operationSummary: '768 ÷ 24',
        requiredNumbers: ['768', '24'],
        baseScenario: 'A school library is packing 768 books into crates. Each crate holds 24 books.',
        baseClueReason: 'Splitting 768 into equal groups of 24 means divide.',
        theme: 'space',
        readingLevel: 'standard',
        language: 'es',
        variationSeed: 701,
      });

    expect(esRes.status).toBe(200);
    expect(esRes.body.usedFallback).toBe(false);
    expect(generateJson).toHaveBeenCalledTimes(2);
    const retryPrompt = generateJson.mock.calls[1][0].userPrompt;
    expect(retryPrompt).toContain('IMPORTANT CORRECTION:');
    expect(retryPrompt).toContain('3');
    expect(retryPrompt).toContain('English-only math terminology');

    const emptyReqRes = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        grade: 5,
        category: 'Park Design',
        standard: '5.G.A.2',
        operationSummary: 'Locate vertex D of a rectangle',
        requiredNumbers: [],
        baseScenario: 'Find the missing vertex D of a rectangle on the park map.',
        baseClueReason: 'Opposite sides of a rectangle match.',
        theme: 'nature',
        readingLevel: 'standard',
        language: 'es',
        variationSeed: 702,
      });
    expect(emptyReqRes.status).toBe(200);
    expect(emptyReqRes.body.usedFallback).toBe(false);
  });

  it('rejects answer leaks in /api/v1/stories/worksheet and falls back cleanly per item', async () => {
    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      items: [
        {
          id: 'leak-1',
          scenario: 'A library packs 768 books into 24 crates, giving 32 books per crate.',
          cluePhrases: ['768 books'],
          clueReason: 'Divide 768 by 24.',
        },
        {
          id: 'ok-2',
          scenario: 'A bakery packs 24 muffins into 6 boxes with equal muffins in each box. How many per box?',
          cluePhrases: ['24 muffins', '6 boxes'],
          clueReason: 'Divide 24 by 6.',
        },
      ],
      vocab: [],
    });

    const app = createApp({ storyClient: { generateJson } });
    const res = await request(app)
      .post('/api/v1/stories/worksheet')
      .send({
        grade: 5,
        topicLabel: 'Unit 4 · Division',
        theme: 'school',
        readingLevel: 'standard',
        language: 'en',
        variationSeed: 703,
        items: [
          {
            id: 'leak-1',
            unitLabel: 'Unit 4',
            standard: '5.NBT.B.6',
            basePrompt: 'Divide 768 by 24.',
            requiredNumbers: ['768', '24'],
            expectedDisplay: '32',
            hint: 'Divide 768 by 24.',
          },
          {
            id: 'ok-2',
            unitLabel: 'Unit 4',
            standard: '3.OA.A.2',
            basePrompt: 'Share 24 muffins equally into 6 boxes.',
            requiredNumbers: ['24', '6'],
            expectedDisplay: '4',
            hint: 'Divide 24 by 6.',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.usedFallbackCount).toBe(1);
    expect(res.body.items[0].usedFallback).toBe(true);
    expect(res.body.items[0].scenario).toBe('Divide 768 by 24.');
    expect(res.body.items[1].usedFallback).toBe(false);
  });

  it('validates Spanish /api/v1/stories/remix schema & fallback and round-trips Spanish /api/v1/pdf/worksheet with localized choices and workspaces', async () => {
    const generateJson = vi.fn<StoryModelClient['generateJson']>().mockResolvedValue({
      scenario: 'Un equipo de astronautas reparte 500 mapas estelares.',
      cluePhrases: ['500 mapas'],
      clueReason: 'Divide.',
      vocab: [],
    });
    const app = createApp({
      storyClient: { generateJson },
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 50 } },
    });

    // Rejects unsupported language
    const badLang = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        grade: 5,
        category: 'Equal Groups',
        operationSummary: '768 ÷ 24',
        requiredNumbers: ['768', '24'],
        baseScenario: 'A school packs 768 books into 24 boxes.',
        baseClueReason: 'Divide 768 by 24.',
        theme: 'space',
        readingLevel: 'standard',
        language: 'fr',
        variationSeed: 11,
      });
    expect(badLang.status).toBe(400);

    // Falls back cleanly to baseScenario when Spanish remix fails verification twice
    const esFallback = await request(app)
      .post('/api/v1/stories/remix')
      .send({
        grade: 5,
        category: 'Equal Groups',
        operationSummary: '768 ÷ 24',
        requiredNumbers: ['768', '24'],
        baseScenario: 'A school packs 768 books into 24 boxes.',
        baseClueReason: 'Divide 768 by 24.',
        theme: 'space',
        readingLevel: 'standard',
        language: 'es',
        variationSeed: 12,
      });
    expect(esFallback.status).toBe(200);
    expect(esFallback.body.usedFallback).toBe(true);
    expect(esFallback.body.scenario).toBe('A school packs 768 books into 24 boxes.');

    // Round-trip /api/v1/pdf/worksheet with language: 'es', translated choices, and localized workspaces
    const pdfRes = await request(app)
      .post('/api/v1/pdf/worksheet')
      .send({
        title: 'Taller de Problemas en Español',
        subtitle: 'Kindergarten · Unidad 2',
        directions: 'Lee cada problema y muestra tu trabajo.',
        grade: 0,
        themeLabel: 'Deportes',
        readingLevelLabel: 'Apoyo ELL',
        language: 'es',
        includeAnswerKey: true,
        vocab: [{ term: 'Grupo', definition: 'Conjunto de objetos iguales.' }],
        problems: [
          {
            id: 1,
            unitLabel: 'Unidad 2',
            standard: 'K.CC.C.6',
            prompt: 'Grupo A tiene 4 balones y Grupo B tiene 7 trofeos. ¿El Grupo A tiene MÁS, MENOS o IGUAL?',
            choices: ['Más', 'Menos', 'Igual'],
            expectedDisplay: 'Menos',
            clueReason: 'Compara 4 y 7.',
            workStyle: 'box',
            workspace: {
              kind: 'k2-compare',
              variant: 'ten-frames',
              valueA: 4,
              valueB: 7,
              hideComparison: true,
            },
          },
          {
            id: 2,
            unitLabel: 'Unidad 5',
            standard: '2.NBT.A.1',
            prompt: '¿Qué número representa 1 centena, 3 decenas y 7 unidades?',
            expectedDisplay: '137',
            clueReason: 'Suma 100 + 30 + 7.',
            workStyle: 'box',
            workspace: {
              kind: 'base-ten-chart',
              hundreds: 1,
              tens: 3,
              ones: 7,
              hideTotal: true,
            },
          },
          {
            id: 3,
            unitLabel: 'Unidad 7',
            standard: '4.MD.C.7',
            prompt: 'Dos ángulos miden 35° y 55°. ¿Cuál es el ángulo total?',
            expectedDisplay: '90°',
            clueReason: 'Suma 35° + 55°.',
            workStyle: 'box',
            workspace: {
              kind: 'angle-diagram',
              totalDeg: 90,
              knownDeg: 35,
              angleBDeg: 55,
              unknown: 'total',
            },
          },
        ],
      });

    expect(pdfRes.status).toBe(200);
    expect(String(pdfRes.headers['content-type'])).toContain('application/pdf');
    const pdfBuf = Buffer.isBuffer(pdfRes.body)
      ? pdfRes.body
      : Buffer.from(typeof pdfRes.text === 'string' ? pdfRes.text : '', 'latin1');
    const pagesInfo = extractPdfPagesInfo(pdfBuf);
    expect(pagesInfo).toHaveLength(2);
    const geom = auditPdfPageGeometry(pagesInfo);
    expect(geom.collisions).toEqual([]);
    expect(geom.boundsViolations).toEqual([]);

    const [studentPage, keyPage] = pagesInfo;
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.namePrefix);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.datePrefix);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.languageBadge!);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.mathWordsBanner);
    expect(studentPage.text).toContain('[ ] Más');
    expect(studentPage.text).toContain('[ ] Menos');
    expect(studentPage.text).toContain('[ ] Igual');
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.groupA);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.groupB);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.hundreds);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.tens);
    expect(studentPage.text).toContain(SPANISH_PDF_LABELS.ones);
    expect(studentPage.text).toContain('Total: ?');
    expect(studentPage.text).toContain('Total: ?°');

    expect(keyPage.text).toContain(SPANISH_PDF_LABELS.answerKeyPrefix);
    expect(keyPage.text).toContain(SPANISH_PDF_LABELS.strategyPrefix.trim());
    expect(keyPage.text).toContain('Menos');
  });

  it('renders distinct vector paths/circles (never falling back to identical rectangles) for Spanish shape-diagram and k2-shape-diagram workspaces', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 50 } },
    });

    const extractPolygonSignature = (stream: string, expectedVertices?: number): string => {
      // Find contiguous `x y m` + `(x y l)+` polygon sequences inside the workspace
      const polyMatches = [...stream.matchAll(/(\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s+m(?:\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s+l)+)/g)];
      const polygons = polyMatches.map((m) => m[1].trim().split(/\n|\r?\n/).map((line) => line.trim()));
      const matching = expectedVertices
        ? polygons.find((pts) => pts.length === expectedVertices)
        : polygons.find((pts) => pts.length >= 3);
      expect(matching, `Expected polygon with ${expectedVertices ?? '>=3'} vertices`).toBeDefined();
      return matching!.join(' | ');
    };

    const shapeCases: Array<{ label: string; expectedVertices: number }> = [
      { label: 'Rombo', expectedVertices: 4 },
      { label: 'Trapecio', expectedVertices: 4 },
      { label: 'Cuadrado', expectedVertices: 4 },
      { label: 'Triángulo rectángulo', expectedVertices: 3 },
      { label: 'Triángulo isósceles', expectedVertices: 3 },
      { label: 'Hexágono regular', expectedVertices: 6 },
    ];

    const shapeSignatures = new Set<string>();
    for (const sc of shapeCases) {
      const res = await request(app)
        .post('/api/v1/pdf/worksheet')
        .send({
          title: `Figura ${sc.label}`,
          subtitle: 'Grado 4 · Unidad 7',
          directions: 'Clasifica la figura.',
          grade: 4,
          language: 'es',
          includeAnswerKey: false,
          problems: [
            {
              id: 1,
              unitLabel: 'Unidad 7',
              standard: '4.G.A.2',
              prompt: `Identifica las propiedades de: ${sc.label}.`,
              expectedDisplay: sc.label,
              workStyle: 'box',
              workspace: {
                kind: 'shape-diagram',
                shapeType: 'polygon',
                shapeLabel: sc.label,
              },
            },
          ],
        });
      expect(res.status).toBe(200);
      const buf = Buffer.isBuffer(res.body)
        ? res.body
        : Buffer.from(typeof res.text === 'string' ? res.text : '', 'latin1');
      const [studentStream] = extractPdfStreams(buf);
      expect(studentStream).toBeDefined();
      const sig = extractPolygonSignature(studentStream, sc.expectedVertices);
      shapeSignatures.add(sig);
    }
    expect(shapeSignatures.size).toBe(shapeCases.length);

    // Spanish k2-shape-diagram (shape-puzzle) targets: Hexágono, Triángulo, Cuadrado, Círculo
    const k2Vectors = new Map<string, string>();
    for (const targetName of ['Hexágono', 'Triángulo', 'Cuadrado', 'Círculo'] as const) {
      const res = await request(app)
        .post('/api/v1/pdf/worksheet')
        .send({
          title: `Rompecabezas ${targetName}`,
          subtitle: 'Grado 1 · Unidad 7',
          directions: 'Arma la figura.',
          grade: 1,
          language: 'es',
          includeAnswerKey: false,
          problems: [
            {
              id: 1,
              unitLabel: 'Unidad 7',
              standard: '1.G.A.2',
              prompt: `Usa piezas para formar un ${targetName.toLowerCase()}.`,
              expectedDisplay: '2',
              workStyle: 'box',
              workspace: {
                kind: 'k2-shape-diagram',
                variant: 'shape-puzzle',
                targetName,
                pieceName: 'piezas',
              },
            },
          ],
        });
      expect(res.status).toBe(200);
      const buf = Buffer.isBuffer(res.body)
        ? res.body
        : Buffer.from(typeof res.text === 'string' ? res.text : '', 'latin1');
      const [studentStream] = extractPdfStreams(buf);
      expect(studentStream).toBeDefined();

      if (targetName === 'Hexágono') {
        k2Vectors.set(targetName, `poly6:${extractPolygonSignature(studentStream, 6)}`);
      } else if (targetName === 'Triángulo') {
        k2Vectors.set(targetName, `poly3:${extractPolygonSignature(studentStream, 3)}`);
      } else if (targetName === 'Cuadrado') {
        const rects = [...studentStream.matchAll(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+re\b/g)];
        const squareRect = rects.find((m) => Math.abs(Number(m[3]) - Number(m[4])) < 0.01 && Number(m[3]) > 20 && Number(m[3]) < 100);
        expect(squareRect, 'Expected equal-sided square rect for Cuadrado').toBeDefined();
        k2Vectors.set(targetName, `square:${squareRect![3]}x${squareRect![4]}`);
      } else if (targetName === 'Círculo') {
        // PDFKit doc.circle() emits 4 cubic bezier `c` segments with radius ~34
        const bezierCount = (studentStream.match(/\s+c\b/g) ?? []).length;
        expect(bezierCount).toBeGreaterThanOrEqual(4);
        k2Vectors.set(targetName, `circle:${bezierCount}`);
      }
    }
    expect(new Set(k2Vectors.values()).size).toBe(4);
  });
});
