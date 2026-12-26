import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  ALL_PDF_WORKSPACE_KINDS,
  auditPdfPageGeometry,
  auditPdfRequests,
  buildAll32KindsSelfTestRequests,
  buildStressPdfAuditRequests,
  extractPdfPagesInfo,
} from '../scripts/auditPdfWorkspaces.js';
import { createApp } from './app.js';
import { PdfWorksheetRequestSchema, type PdfWorksheetRequest } from './schemas.js';
import { generateWorksheetPdf } from './services/pdfGenerator.js';
import { getPdfLabels, SPANISH_PDF_LABELS, type PdfLanguage } from './services/pdfLabels.js';

function countRawPdfPages(buffer: Buffer): number {
  const raw = buffer.toString('latin1');
  return (raw.match(/\/Type\s*\/Page\b/g) ?? []).length;
}

function assertCleanExactPages(
  buffer: Buffer,
  expectedPages: 1 | 2,
  label: string,
  language: PdfLanguage = 'en'
) {
  const labels = getPdfLabels(language);
  expect(buffer.subarray(0, 5).toString('ascii'), `${label} %PDF- header`).toBe('%PDF-');
  const rawPages = countRawPdfPages(buffer);
  const pagesInfo = extractPdfPagesInfo(buffer);
  expect(rawPages, `${label} raw page count`).toBe(expectedPages);
  expect(pagesInfo.length, `${label} content page count`).toBe(expectedPages);
  for (let i = 0; i < pagesInfo.length; i++) {
    expect(pagesInfo[i].outOfBoundsCount, `${label} page ${i + 1} outOfBoundsCount`).toBe(0);
  }
  const geom = auditPdfPageGeometry(pagesInfo);
  expect(geom.collisions, `${label} collisions`).toEqual([]);
  expect(geom.boundsViolations, `${label} boundsViolations`).toEqual([]);
  if (expectedPages === 2) {
    expect(pagesInfo[1].text, `${label} page 2 answer key`).toContain(labels.answerKeyPrefix);
  } else {
    expect(pagesInfo[0].text, `${label} page 1 omits answer key`).not.toContain(labels.answerKeyPrefix);
  }
  return pagesInfo;
}

function toHttpBuffer(res: request.Response): Buffer {
  return Buffer.isBuffer(res.body)
    ? res.body
    : Buffer.from(typeof res.text === 'string' ? res.text : '', 'latin1');
}

describe('Printable 2-page guard (No Orphan Page 3)', () => {
  it('enforces exact 2-page output across all 6 grades (0..5) with Kindergarten formatting for grade 0', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 100 } },
    });

    for (const grade of [0, 1, 2, 3, 4, 5] as const) {
      const payload: PdfWorksheetRequest = {
        title: `Grade ${grade === 0 ? 'K' : grade} Two-Page Check`,
        subtitle: `${grade === 0 ? 'Kindergarten' : `Grade ${grade}`} · Practice`,
        directions: 'Show your work cleanly in each box.',
        grade,
        language: 'en',
        includeAnswerKey: true,
        problems: Array.from({ length: 6 }, (_, idx) => ({
          id: idx + 1,
          unitLabel: `Unit ${idx + 1}`,
          standard: `${grade === 0 ? 'K' : grade}.OA.A.1`,
          prompt: `Problem ${idx + 1}: Solve carefully and explain your reasoning.`,
          expectedDisplay: String((idx + 1) * 5),
          hint: 'Use place-value structure to solve.',
          workStyle: 'box',
          workspace: {
            kind: 'number-line',
            min: 0,
            max: 20,
            stepDenom: 1,
            tickLabels: ['0', '', '', '', '', '5', '', '', '', '', '10', '', '', '', '', '15', '', '', '', '', '20'],
          },
        })),
      };

      const directBuf = await generateWorksheetPdf(payload);
      const directPages = assertCleanExactPages(directBuf, 2, `direct:grade-${grade}`);
      if (grade === 0) {
        expect(directPages[0].text).toContain('Kindergarten');
        expect(directPages[0].text).not.toContain('Grade 0');
        expect(directPages[1].text).toContain('Kindergarten');
        expect(directPages[1].text).not.toContain('Grade 0');
      } else {
        expect(directPages[0].text).toContain(`Grade ${grade}`);
      }

      const httpRes = await request(app).post('/api/v1/pdf/worksheet').send(payload);
      expect(httpRes.status).toBe(200);
      expect(String(httpRes.headers['content-type'])).toContain('application/pdf');
      assertCleanExactPages(toHttpBuffer(httpRes), 2, `http:grade-${grade}`);
    }
  }, 30_000);

  it('enforces exact 2-page (and 1-page when includeAnswerKey=false) output for problem counts 1..8 and omitted includeAnswerKey', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 100 } },
    });

    for (let count = 1; count <= 8; count++) {
      const problems = Array.from({ length: count }, (_, idx) => ({
        id: idx + 1,
        unitLabel: `Unit ${idx + 1}`,
        standard: '5.NBT.B.6',
        prompt: `Problem ${idx + 1}: Divide ${240 + idx * 24} by 24 using partial quotients.`,
        expectedDisplay: String(10 + idx),
        hint: 'Break the dividend into friendly multiples of 24.',
        workStyle: 'box' as const,
        workspace: {
          kind: 'box-division' as const,
          dividend: 240 + idx * 24,
          divisor: 24,
          digits: 3,
        },
      }));

      const withKey: PdfWorksheetRequest = {
        title: `${count}-Problem Worksheet (With Key)`,
        subtitle: 'Grade 5 · Box Division',
        directions: 'Solve every problem in the box.',
        grade: 5,
        language: 'en',
        includeAnswerKey: true,
        problems,
      };
      const directTwo = await generateWorksheetPdf(withKey);
      assertCleanExactPages(directTwo, 2, `direct:count-${count}:key-true`);

      const httpTwo = await request(app).post('/api/v1/pdf/worksheet').send(withKey);
      expect(httpTwo.status).toBe(200);
      assertCleanExactPages(toHttpBuffer(httpTwo), 2, `http:count-${count}:key-true`);

      const withoutKey: PdfWorksheetRequest = {
        ...withKey,
        title: `${count}-Problem Worksheet (Student Only)`,
        includeAnswerKey: false,
      };
      const directOne = await generateWorksheetPdf(withoutKey);
      assertCleanExactPages(directOne, 1, `direct:count-${count}:key-false`);

      const httpOne = await request(app).post('/api/v1/pdf/worksheet').send(withoutKey);
      expect(httpOne.status).toBe(200);
      assertCleanExactPages(toHttpBuffer(httpOne), 1, `http:count-${count}:key-false`);
    }

    // Direct call with includeAnswerKey omitted (undefined) must still produce 2 pages matching Zod schema default(true)
    const omittedKeyRaw = {
      title: 'Default Answer Key Check',
      subtitle: 'Grade 4 · Area Model',
      directions: 'Multiply using the area model.',
      grade: 4 as const,
      language: 'en' as const,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 6',
          standard: '4.NBT.B.5',
          prompt: 'Multiply 34 × 26.',
          expectedDisplay: '884',
          workStyle: 'box' as const,
          workspace: { kind: 'area-model' as const, factorA: 34, factorB: 26 },
        },
      ],
    };
    const directOmitted = await generateWorksheetPdf(omittedKeyRaw as unknown as PdfWorksheetRequest);
    assertCleanExactPages(directOmitted, 2, 'direct:includeAnswerKey-undefined');

    const parsedDefault = PdfWorksheetRequestSchema.parse(omittedKeyRaw);
    expect(parsedDefault.includeAnswerKey).toBe(true);
  }, 30_000);

  it('packs all 32 PdfWorkspaceSpec kinds into both 1-problem and 8-problem 2-column layouts across HTTP and direct generation on exact 2 pages', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 120 } },
    });

    const all32 = buildAll32KindsSelfTestRequests();
    expect(all32).toHaveLength(ALL_PDF_WORKSPACE_KINDS.length);

    // Individual 1-column checks via HTTP
    for (const item of all32) {
      const httpRes = await request(app).post('/api/v1/pdf/worksheet').send(item.request);
      expect(httpRes.status, `HTTP status for ${item.generator}`).toBe(200);
      expect(String(httpRes.headers['content-type'])).toContain('application/pdf');
      assertCleanExactPages(toHttpBuffer(httpRes), 2, `http:1col:${item.generator}`);
    }

    // Packed 8-problem 2-column batches covering all 32 kinds inside narrow 261pt cards
    for (let i = 0; i < all32.length; i += 8) {
      const slice = all32.slice(i, i + 8);
      const batchPayload: PdfWorksheetRequest = {
        title: `2-Column 32-Kind Batch ${i / 8 + 1}`,
        subtitle: 'Grades K-5 Vector Workspace Pack',
        directions: 'Use each compact 2-column workspace to solve and write your final answer.',
        grade: 3,
        language: 'en',
        includeAnswerKey: true,
        problems: slice.map((item, idx) => ({
          ...item.request.problems[0],
          id: idx + 1,
        })),
      };

      const directBuf = await generateWorksheetPdf(batchPayload);
      assertCleanExactPages(directBuf, 2, `direct:2col-batch-${i / 8 + 1}`);

      const httpRes = await request(app).post('/api/v1/pdf/worksheet').send(batchPayload);
      expect(httpRes.status).toBe(200);
      assertCleanExactPages(toHttpBuffer(httpRes), 2, `http:2col-batch-${i / 8 + 1}`);
    }
  }, 45_000);

  it('passes all buildStressPdfAuditRequests() and worst-case Spanish + 6-vocab + 6-choices 8-problem payloads on exact 2 pages', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 120 } },
    });

    const stressItems = buildStressPdfAuditRequests();
    const auditRes = await auditPdfRequests(stressItems);
    expect(auditRes.findings).toEqual([]);

    for (const item of stressItems) {
      const httpRes = await request(app).post('/api/v1/pdf/worksheet').send(item.request);
      expect(httpRes.status, `HTTP status for ${item.generator}`).toBe(200);
      assertCleanExactPages(
        toHttpBuffer(httpRes),
        2,
        `http:${item.generator}`,
        item.request.language ?? 'en'
      );
    }

    // Worst-case 8-problem Spanish payload with max 6 vocab items and 6 choices per problem
    const worstCaseEs: PdfWorksheetRequest = {
      title: 'Práctica Máxima en Español (8 Problemas, 6 Vocablos y 6 Opciones)',
      subtitle: 'Grado 5 · Evaluación Completa de Fracciones, Decimales y Plano Cartesiano',
      answerKeySubtitle:
        'Elementary Math · Grado 5 · Clave Verificada para Docentes · Paquete #2026 con Estrategias Detalladas',
      directions:
        'Lee atentamente cada problema, analiza el modelo visual en el espacio de trabajo y selecciona o escribe tu respuesta final con las unidades correctas.',
      grade: 5,
      themeLabel: 'Makerspace Engineering',
      readingLevelLabel: 'ELL Friendly Support',
      language: 'es',
      includeAnswerKey: true,
      vocab: Array.from({ length: 6 }, (_, vIdx) => ({
        term: `Término Matemático ${vIdx + 1} (Valor Posicional)`,
        definition:
          'Definición clara y breve para apoyar la comprensión lectora de los estudiantes en matemáticas.',
      })),
      problems: Array.from({ length: 8 }, (_, idx) => ({
        id: idx + 1,
        unitLabel: `Unidad ${idx + 1} · Práctica Extendida`,
        standard: '5.NBT.B.7',
        prompt: `Problema ${idx + 1}: Un equipo de ingeniería mide 4.5${idx} metros y divide en partes iguales para construir ${idx + 2} módulos. ¿Cuánto mide cada parte?`,
        choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F'],
        expectedDisplay: `Resultado #${idx + 1}: ${(4.5 / (idx + 2)).toFixed(2)} metros`,
        clueReason:
          'Usa el valor posicional decimal para alinear las unidades y verifica multiplicando el cociente por el divisor.',
        workStyle: 'box',
        workspace:
          idx % 2 === 0
            ? {
                kind: 'decimals-divide',
                dividendStr: `4.5${idx}`,
                divisor: idx + 2,
                digits: 4,
                decimalAfterBoxIndex: 0,
                shiftHint: 'Alinea el punto decimal encima de la casilla correspondiente.',
              }
            : {
                kind: 'coordinate-plane',
                maxAxis: 10,
                points: [
                  { x: 2, y: 3, label: 'A' },
                  { x: 6, y: 7, label: 'B' },
                ],
              },
      })),
    };

    const directWorst = await generateWorksheetPdf(worstCaseEs);
    const worstPages = assertCleanExactPages(directWorst, 2, 'direct:worst-case-es-8-6vocab-6choices', 'es');
    expect(worstPages[0].text).toContain(SPANISH_PDF_LABELS.mathWordsBanner);
    expect(worstPages[0].text).toContain(SPANISH_PDF_LABELS.languageBadge!);

    const httpWorst = await request(app).post('/api/v1/pdf/worksheet').send(worstCaseEs);
    expect(httpWorst.status).toBe(200);
    assertCleanExactPages(toHttpBuffer(httpWorst), 2, 'http:worst-case-es-8-6vocab-6choices', 'es');
  }, 45_000);

  it('Gate 2 regression: renders clock-face, clock, and scale cleanly with zero collisions inside squeezed 8-problem Spanish + 6-vocab + 6-choices 2-column cards', async () => {
    const app = createApp({
      storyClient: null,
      rateLimits: { pdf: { windowMs: 60_000, maxRequests: 60 } },
    });

    const squeezedPayloads: PdfWorksheetRequest[] = [
      {
        title: 'Regresión Máxima: Relojes y Balanzas en Español (8 Problemas, 6 Vocablos, 6 Opciones)',
        subtitle: 'Grado 3 · Medición de Tiempo y Masa con Espacios Compactos',
        answerKeySubtitle:
          'Elementary Math · Grado 3 · Clave Verificada · Relojes Analógicos y Balanzas Compactas',
        directions:
          'Lee cada problema con atención, observa el reloj o la balanza en el espacio de trabajo y selecciona o escribe tu respuesta final con la unidad correcta.',
        grade: 3,
        themeLabel: 'School Classroom',
        readingLevelLabel: 'ELL Friendly Support',
        language: 'es',
        includeAnswerKey: true,
        vocab: Array.from({ length: 6 }, (_, vIdx) => ({
          term: `Término de Medida ${vIdx + 1} (Tiempo y Masa)`,
          definition:
            'Definición breve en español para apoyar el vocabulario matemático de relojes analógicos y escalas de masa.',
        })),
        problems: [
          {
            id: 1,
            unitLabel: 'Unidad 6 · Tiempo en Reloj',
            standard: '3.MD.A.1',
            prompt:
              'Problema 1: Observa la hora exacta marcada por las manecillas del reloj analógico y explica cómo leer los minutos.',
            choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F'],
            expectedDisplay: '3:25',
            clueReason: 'La manecilla corta está entre el 3 y el 4 y la larga señala el 5 (25 minutos).',
            workStyle: 'box',
            workspace: { kind: 'clock', hour: 3, minute: 25 },
          },
          {
            id: 2,
            unitLabel: 'Unidad 7 · Reloj K-2',
            standard: '2.MD.C.7',
            prompt:
              'Problema 2: ¿Qué hora muestra este reloj analógico? Completa el recuadro digital usando las marcas de 5 minutos.',
            choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F'],
            expectedDisplay: '4:35',
            clueReason: 'Cuenta de 5 en 5 desde el 12 hasta el 7 para obtener 35 minutos.',
            workStyle: 'box',
            workspace: { kind: 'clock-face', hour: 4, minute: 35, precision: '5-min', hideDigital: true },
          },
          {
            id: 3,
            unitLabel: 'Unidad 6 · Balanza en Kilogramos',
            standard: '3.MD.A.2',
            prompt:
              'Problema 3: Lee la aguja de la balanza circular graduada en kilogramos y escribe la masa total del paquete.',
            choices: ['4 kg', '5 kg', '6 kg', '7 kg', '8 kg', '9 kg'],
            expectedDisplay: '6 kg',
            clueReason: 'Cada marca principal representa 2 kg y la aguja señala exactamente 6 kg.',
            workStyle: 'box',
            workspace: { kind: 'scale', maxKg: 10, massKg: 6, unit: 'kg', hideLabel: true },
          },
          {
            id: 4,
            unitLabel: 'Unidad 6 · Doble Balanza en Gramos',
            standard: '3.MD.A.2',
            prompt:
              'Problema 4: Suma las masas mostradas en la Balanza A y la Balanza B usando la escala graduada en gramos.',
            choices: ['850 g', '900 g', '950 g', '1,000 g', '1,050 g', '1,100 g'],
            expectedDisplay: '950 g',
            clueReason: 'La Balanza A marca 350 g y la Balanza B marca 600 g; 350 + 600 = 950 g.',
            workStyle: 'box',
            workspace: { kind: 'scale', maxKg: 1000, massKg: 350, secondMassKg: 600, unit: 'g', hideLabel: true },
          },
          {
            id: 5,
            unitLabel: 'Unidad 6 · Hora y Media',
            standard: '1.MD.B.3',
            prompt:
              'Problema 5: Lee la hora en punto o media hora que muestra la carátula del reloj analógico sin marcas de minuto.',
            choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F'],
            expectedDisplay: '2:30',
            clueReason: 'La manecilla horaria está entre 2 y 3 y el minutero apunta al 6.',
            workStyle: 'box',
            workspace: { kind: 'clock-face', hour: 2, minute: 30, precision: 'half-hour', hideDigital: true },
          },
          {
            id: 6,
            unitLabel: 'Unidad 6 · Minuto Exacto',
            standard: '3.MD.A.1',
            prompt:
              'Problema 6: Lee la hora al minuto más cercano en el reloj analógico para calcular la salida del autobús.',
            choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F'],
            expectedDisplay: '7:42',
            clueReason: 'El minutero está 2 marcas pequeñas después del 8 (40 + 2 = 42).',
            workStyle: 'box',
            workspace: { kind: 'clock', hour: 7, minute: 42 },
          },
          {
            id: 7,
            unitLabel: 'Unidad 6 · Balanza Decimal',
            standard: '3.MD.A.2',
            prompt:
              'Problema 7: Lee la masa en kilogramos que indica la aguja de la balanza circular entre 4 kg y 5 kg.',
            choices: ['4.0 kg', '4.2 kg', '4.5 kg', '4.8 kg', '5.0 kg', '5.5 kg'],
            expectedDisplay: '4.5 kg',
            clueReason: 'La aguja está exactamente a la mitad entre 4 kg y 5 kg.',
            workStyle: 'box',
            workspace: { kind: 'scale', maxKg: 10, massKg: 4.5, unit: 'kg', hideLabel: true },
          },
          {
            id: 8,
            unitLabel: 'Unidad 7 · Reloj en Punto',
            standard: '1.MD.B.3',
            prompt:
              'Problema 8: ¿Qué hora exacta marca el reloj cuando la manecilla corta apunta al 9 y la larga apunta al 12?',
            choices: ['Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F'],
            expectedDisplay: '9:00',
            clueReason: 'La manecilla de las horas señala 9 y el minutero señala 12 (00 minutos).',
            workStyle: 'box',
            workspace: { kind: 'clock-face', hour: 9, minute: 0, precision: 'hour', hideDigital: true },
          },
        ],
      },
    ];

    const auditRes = await auditPdfRequests(
      squeezedPayloads.map((req, idx) => ({
        surface: 'server-pdf',
        generator: `gate2-squeezed-clock-scale-${idx + 1}`,
        request: req,
      }))
    );
    expect(auditRes.findings).toEqual([]);

    for (const payload of squeezedPayloads) {
      const directBuf = await generateWorksheetPdf(payload);
      assertCleanExactPages(directBuf, 2, 'direct:gate2-squeezed-clock-scale', 'es');

      const httpRes = await request(app).post('/api/v1/pdf/worksheet').send(payload);
      expect(httpRes.status).toBe(200);
      assertCleanExactPages(toHttpBuffer(httpRes), 2, 'http:gate2-squeezed-clock-scale', 'es');
    }
  }, 30_000);
});
