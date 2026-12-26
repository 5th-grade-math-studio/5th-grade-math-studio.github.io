import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { PdfWorksheetRequest } from '../server/src/schemas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(REPO_ROOT, 'server');
const OUT_DIR = path.join(REPO_ROOT, 'reports', 'pdf-visual-sheet');
const SUMMARY_PATH = path.join(OUT_DIR, 'summary.md');

interface PdfTestCase {
  id: string;
  gradeLabel: string;
  language: 'en' | 'es';
  expectedSpanishTokens?: string[];
  request: PdfWorksheetRequest;
}

interface SubprocessPdfResult {
  id: string;
  pdfPath: string;
  pageCount: number;
  streamCount: number;
  hasMojibake: boolean;
  mojibakeSamples: string[];
  missingSpanishTokens: string[];
  outOfBoundsCount: number;
  collisionCount: number;
  boundsViolationCount: number;
  geometryDetails: string[];
  byteLength: number;
}

interface WinRtPageMetrics {
  page: 1 | 2;
  pngPath: string;
  width: number;
  height: number;
  inkDensityPct: number;
}

interface WinRtPdfResult {
  id: string;
  winrtPageCount: number;
  pages: WinRtPageMetrics[];
}

function build12PdfCases(): PdfTestCase[] {
  return [
    {
      id: 'g0-en',
      gradeLabel: 'Kindergarten',
      language: 'en',
      request: {
        title: 'Kindergarten Counting, Make 10 & Flat Shapes Practice',
        subtitle: 'Ten-frames, number bonds, comparison, and 2D flat shapes',
        directions:
          'Count carefully using the ten-frame, find the missing part in the number bond, compare both sets without guessing, and identify the flat shape attributes.',
        grade: 0,
        themeLabel: 'Animals',
        readingLevelLabel: 'Standard',
        language: 'en',
        includeAnswerKey: true,
        vocab: [
          { term: 'Ten-Frame', definition: 'A 2-by-5 grid that helps us count and make groups of 10.' },
          { term: 'Number Bond', definition: 'A model showing how a whole number splits into two parts.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Counting to 10',
            standard: 'K.CC.B.4',
            prompt:
              'Mia sees some ladybugs resting on the garden leaf ten-frame below. Count every ladybug shown and write how many there are in all.',
            expectedDisplay: '7',
            hint: 'Count each counter from left to right starting on the top row.',
            clueReason: 'The top row has 5 counters and the bottom row has 2 more: 5 + 2 = 7.',
            workStyle: 'box',
            workspace: { kind: 'ten-frame', frameSize: 10, filledA: 7, hideCount: true },
          },
          {
            id: 2,
            unitLabel: 'Make 10',
            standard: 'K.OA.A.4',
            prompt:
              'Leo already has 6 acorns in his basket and wants 10 acorns altogether for the squirrel trail. How many more acorns does Leo need to make 10?',
            expectedDisplay: '4',
            hint: 'Start at 6 and count on to reach 10.',
            clueReason: '6 + 4 = 10.',
            workStyle: 'box',
            workspace: { kind: 'number-bond', whole: 10, partA: 6, partB: null, unknown: 'partB' },
          },
          {
            id: 3,
            unitLabel: 'Compare Numbers',
            standard: 'K.CC.C.6',
            prompt:
              'Compare Group A and Group B shown in the paired ten-frames. Write whether Group A is greater than, less than, or equal to Group B.',
            expectedDisplay: 'Greater than (>)',
            hint: 'Match one counter in Group A to one counter in Group B.',
            clueReason: '8 counters is more than 5 counters.',
            workStyle: 'box',
            workspace: {
              kind: 'k2-compare',
              variant: 'ten-frames',
              labelA: 'Group A',
              valueA: 8,
              labelB: 'Group B',
              valueB: 5,
              hideComparison: true,
            },
          },
          {
            id: 4,
            unitLabel: 'Flat Shapes',
            standard: 'K.G.A.2',
            prompt:
              'Look closely at this flat closed shape. Count all of its straight sides and corners, then write the name of the shape.',
            expectedDisplay: 'Hexagon (6 sides)',
            hint: 'Count around the edges starting from the top vertex.',
            clueReason: 'A hexagon always has 6 straight sides and 6 corners.',
            workStyle: 'box',
            workspace: { kind: 'k2-shape-diagram', variant: 'flat-shape', shapeId: 'hexagon', rotationDeg: 15 },
          },
        ],
      },
    },
    {
      id: 'g0-es',
      gradeLabel: 'Kindergarten',
      language: 'es',
      expectedSpanishTokens: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
      request: {
        title: 'Kindergarten: Números hasta 10 y Figuras Planas',
        subtitle: 'Marcos de diez, vínculos numéricos, balanzas y partes iguales',
        directions:
          '¡Vamos a practicar! Observa cada dibujo matemático con atención, usa el marco de diez o el vínculo numérico y escribe tu respuesta clara en el recuadro.',
        grade: 0,
        themeLabel: 'Naturaleza',
        readingLevelLabel: 'Estándar',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          { term: 'Vínculo numérico', definition: 'Dibujo que muestra cómo un número entero se separa en dos partes.' },
          { term: 'Fracción en partes iguales', definition: 'Partes del mismo tamaño dentro de una figura entera.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Contar hasta 10',
            standard: 'K.CC.B.4',
            prompt:
              '¿Cuántas piñas y semillas hay en total en este marco de diez? Cuenta cada ficha con cuidado desde la fila superior.',
            expectedDisplay: '9',
            hint: 'Hay 5 fichas arriba y 4 fichas abajo.',
            clueReason: 'Cinco más cuatro es igual a nueve (5 + 4 = 9).',
            workStyle: 'box',
            workspace: { kind: 'ten-frame', frameSize: 10, filledA: 5, filledB: 4, hideCount: true },
          },
          {
            id: 2,
            unitLabel: 'Formar 10',
            standard: 'K.OA.A.4',
            prompt:
              'Sofía reunió 7 hojas otoñales para su álbum escolar y quiere completar 10 hojas. ¿Cuántas hojas más necesita encontrar?',
            expectedDisplay: '3',
            hint: 'Cuenta desde 7 hasta llegar a 10.',
            clueReason: '7 + 3 = 10.',
            workStyle: 'box',
            workspace: { kind: 'number-bond', whole: 10, partA: 7, partB: null, unknown: 'partB' },
          },
          {
            id: 3,
            unitLabel: 'Equilibrio numérico',
            standard: 'K.OA.A.1',
            prompt:
              '¡Observa la balanza! En el lado izquierdo hay 4 + 5 y en el lado derecho hay 6 + ?. ¿Qué número falta para mantener el equilibrio?',
            expectedDisplay: '3',
            hint: 'Primero suma 4 + 5 para hallar el total del lado izquierdo.',
            clueReason: '4 + 5 = 9 y 6 + 3 = 9.',
            workStyle: 'box',
            workspace: {
              kind: 'k2-compare',
              variant: 'balance-eq',
              labelA: '4 + 5',
              labelB: '6 + ?',
              hideComparison: true,
            },
          },
          {
            id: 4,
            unitLabel: 'Partes iguales',
            standard: 'K.G.B.6',
            prompt:
              '¿En cuántas partes iguales está dividido este círculo? Escribe el número de porciones iguales que ves en la figura.',
            expectedDisplay: '4 cuartos',
            hint: 'Cuenta cada sección del círculo completo.',
            clueReason: 'El círculo está dividido en 4 partes iguales.',
            workStyle: 'box',
            workspace: { kind: 'k2-shape-diagram', variant: 'equal-shares', shareShape: 'circle', shares: 4 },
          },
        ],
      },
    },
    {
      id: 'g1-en',
      gradeLabel: 'Grade 1',
      language: 'en',
      request: {
        title: 'Grade 1 Place Value, Open Number Line, Clock & Ruler',
        subtitle: 'Base-ten blocks, mental jumps, half-hour time, and non-zero measurement',
        directions:
          'Use the base-ten chart, open number line, analog clock, and centimeter ruler to show each step clearly before writing your final answer.',
        grade: 1,
        themeLabel: 'School',
        readingLevelLabel: 'Standard',
        language: 'en',
        includeAnswerKey: true,
        vocab: [
          { term: 'Ten-Rod', definition: 'One long block worth 10 unit cubes.' },
          { term: 'Half-Hour', definition: '30 minutes after the hour, when the minute hand points to 6.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Numbers to 99',
            standard: '1.NBT.B.2',
            prompt:
              'Look at the tens rods and ones cubes in the place-value chart. Write the two-digit number represented by all the blocks together.',
            expectedDisplay: '46',
            hint: 'Count the tens by 10s first, then count on by 1s.',
            clueReason: '4 tens (40) + 6 ones (6) = 46.',
            workStyle: 'box',
            workspace: { kind: 'base-ten-chart', hundreds: 0, tens: 4, ones: 6, showValueBoxes: true, hideTotal: true },
          },
          {
            id: 2,
            unitLabel: 'Adding Within 100',
            standard: '1.NBT.C.4',
            prompt:
              'Start at 38 on the open number line and make jumps of +20 and +5 to model 38 + 25. Where do you land on the line?',
            expectedDisplay: '63',
            hint: 'Add 20 to 38 to reach 58, then jump 5 more.',
            clueReason: '38 + 20 = 58, and 58 + 5 = 63.',
            workStyle: 'box',
            workspace: { kind: 'open-number-line', min: 20, max: 80, start: 38, jumps: [20, 5], hideEnd: true },
          },
          {
            id: 3,
            unitLabel: 'Telling Time',
            standard: '1.MD.B.3',
            prompt:
              'Read the hour hand and minute hand on the analog clock face. What time does the classroom clock show right now?',
            expectedDisplay: '3:30',
            hint: 'The minute hand points straight down to 6, which means 30 minutes.',
            clueReason: 'The hour hand is halfway between 3 and 4, and the minute hand is at 6 (3:30).',
            workStyle: 'box',
            workspace: { kind: 'clock-face', hour: 3, minute: 30, precision: 'half-hour', hideDigital: true },
          },
          {
            id: 4,
            unitLabel: 'Length Measurement',
            standard: '1.MD.A.2',
            prompt:
              'A wooden pencil starts at the 2 cm mark on a broken ruler and ends at the 9 cm mark. How many centimeters long is the pencil?',
            expectedDisplay: '7 cm',
            hint: 'Count the unit intervals from 2 to 9 instead of reading the right endpoint alone.',
            clueReason: '9 - 2 = 7 cm.',
            workStyle: 'box',
            workspace: {
              kind: 'ruler-measure',
              unit: 'cm',
              maxUnits: 12,
              startUnit: 2,
              objectUnits: 7,
              objectLabel: 'Pencil',
              hideMeasurement: true,
            },
          },
        ],
      },
    },
    {
      id: 'g1-es',
      gradeLabel: 'Grade 1',
      language: 'es',
      expectedSpanishTokens: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
      request: {
        title: 'Grado 1: Valor Posicional, Recta Numérica y Geometría',
        subtitle: 'Bloques base diez, saltos en la recta, longitudes y cuerpos sólidos',
        directions:
          '¡Resuelve cada reto paso a paso! Usa los bloques de decenas y unidades, la recta numérica abierta y las barras de comparación para explicar tu respuesta.',
        grade: 1,
        themeLabel: 'Taller',
        readingLevelLabel: 'Apoyo ELL',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          { term: 'Decena', definition: 'Un grupo exacto de diez unidades juntas.' },
          { term: 'Cuerpo geométrico', definition: 'Una figura sólida en tres dimensiones como un cilindro o cono.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Números hasta 99',
            standard: '1.NBT.B.2',
            prompt:
              '¿Qué número forman 5 barras de decena y 8 cubitos de unidad? Escribe el número completo en el recuadro.',
            expectedDisplay: '58',
            hint: 'Cuenta de 10 en 10 cinco veces y luego suma las 8 unidades.',
            clueReason: '50 + 8 = 58.',
            workStyle: 'box',
            workspace: { kind: 'base-ten-chart', hundreds: 0, tens: 5, ones: 8, showValueBoxes: true, hideTotal: true },
          },
          {
            id: 2,
            unitLabel: 'Resta en recta',
            standard: '1.OA.C.6',
            prompt:
              'Comienza en 45 en la recta numérica abierta y retrocede 10 y luego 4. ¿En qué número terminará la rana al final del salto?',
            expectedDisplay: '31',
            hint: 'Resta primero 10 a 45 para llegar a 35.',
            clueReason: '45 - 10 = 35 y 35 - 4 = 31.',
            workStyle: 'box',
            workspace: { kind: 'open-number-line', min: 20, max: 60, start: 45, jumps: [-10, -4], hideEnd: true },
          },
          {
            id: 3,
            unitLabel: 'Ordenar longitudes',
            standard: '1.MD.A.1',
            prompt:
              'Compara las longitudes del lápiz, la crayola y el pincel en el diagrama. ¿Cuál objeto es el más largo y cuánto más largo es que la crayola?',
            expectedDisplay: 'Lápiz (4 unidades más)',
            hint: 'Resta las unidades de la crayola a las unidades del lápiz.',
            clueReason: '8 - 4 = 4 unidades más largo.',
            workStyle: 'box',
            workspace: {
              kind: 'k2-compare',
              variant: 'length-order',
              items: [
                { label: 'Lápiz', units: 8 },
                { label: 'Crayola', units: 4 },
                { label: 'Pincel', units: 6 },
              ],
            },
          },
          {
            id: 4,
            unitLabel: 'Cuerpos 3D',
            standard: '1.G.A.2',
            prompt:
              'Observa este cuerpo sólido en tres dimensiones. ¿Cómo se llama esta figura que tiene dos caras circulares planas y puede rodar?',
            expectedDisplay: 'Cilindro',
            hint: 'Piensa en la forma de una lata o un tambor pequeño.',
            clueReason: 'Un cilindro tiene 2 bases circulares planas y una superficie curva.',
            workStyle: 'box',
            workspace: { kind: 'k2-shape-diagram', variant: 'solid-shape', shapeId: 'cylinder' },
          },
        ],
      },
    },
    {
      id: 'g2-en',
      gradeLabel: 'Grade 2',
      language: 'en',
      request: {
        title: 'Grade 2 Coins, Weight Comparison, Number Line & Inches',
        subtitle: 'Money totals, capacity comparison, and inch measurement',
        directions:
          'Count the coins by starting with the greatest value, compare the container capacities, use the number line to check order, and read the inch ruler accurately.',
        grade: 2,
        themeLabel: 'Makerspace',
        readingLevelLabel: 'Standard',
        language: 'en',
        includeAnswerKey: true,
        vocab: [
          { term: 'Quarter', definition: 'A US coin worth 25 cents.' },
          { term: 'Dime', definition: 'A US coin worth 10 cents.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Counting Coins',
            standard: '2.MD.C.8',
            prompt:
              'Nadia empties her makerspace supply jar and finds 2 quarters, 1 dime, 1 nickel, and 3 pennies. What is the total value of her coins in cents?',
            expectedDisplay: '68¢',
            hint: 'Count 25, 50, then add 10, 5, and 3 ones.',
            clueReason: '25 + 25 + 10 + 5 + 3 = 68 cents.',
            workStyle: 'box',
            workspace: {
              kind: 'coin-tray',
              coins: ['quarter', 'quarter', 'dime', 'nickel', 'penny', 'penny', 'penny'],
              hideTotal: true,
            },
          },
          {
            id: 2,
            unitLabel: 'Compare Capacity',
            standard: '2.MD.A.4',
            prompt:
              'A classroom watering pitcher holds 12 cups of water and a small watering can holds 5 cups. How many more cups does the pitcher hold than the can?',
            expectedDisplay: '7 cups',
            hint: 'Subtract the smaller capacity from the larger capacity.',
            clueReason: '12 - 5 = 7 cups.',
            workStyle: 'box',
            workspace: {
              kind: 'k2-compare',
              variant: 'weight-capacity',
              labelA: 'Pitcher',
              valueA: 12,
              labelB: 'Can',
              valueB: 5,
              unitLabel: 'cups',
            },
          },
          {
            id: 3,
            unitLabel: 'Compare on Number Line',
            standard: '2.NBT.A.4',
            prompt:
              'Point A is at 14 and Point B is at 19 on the number line. How much greater is Point B than Point A, and which symbol belongs between 14 and 19?',
            expectedDisplay: '5 greater (14 < 19)',
            hint: 'Find the distance between 14 and 19 on the line.',
            clueReason: '19 is 5 units to the right of 14, so 14 < 19.',
            workStyle: 'box',
            workspace: {
              kind: 'k2-compare',
              variant: 'number-line',
              labelA: 'A',
              valueA: 14,
              labelB: 'B',
              valueB: 19,
              hideComparison: true,
            },
          },
          {
            id: 4,
            unitLabel: 'Measuring Inches',
            standard: '2.MD.A.1',
            prompt:
              'Measure the wooden craft stick on the inch ruler below. Write its length in whole inches.',
            expectedDisplay: '6 in',
            hint: 'Check where the right tip of the craft stick aligns on the ruler.',
            clueReason: 'The stick runs from 0 to 6, so it is 6 inches long.',
            workStyle: 'box',
            workspace: {
              kind: 'ruler-measure',
              unit: 'in',
              maxUnits: 10,
              startUnit: 0,
              objectUnits: 6,
              objectLabel: 'Craft Stick',
              hideMeasurement: true,
            },
          },
        ],
      },
    },
    {
      id: 'g2-es',
      gradeLabel: 'Grade 2',
      language: 'es',
      expectedSpanishTokens: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
      request: {
        title: 'Grado 2: Monedas, Reloj, Centenas y Saltos hasta 1,000',
        subtitle: 'Conteo de centavos, reloj de 5 minutos, bloques base diez y recta abierta',
        directions:
          '¡Excelente trabajo! Cuenta primero las monedas de mayor valor, lee la hora exacta cada 5 minutos, calcula el número de tres dígitos y completa la suma en la recta.',
        grade: 2,
        themeLabel: 'Cocina',
        readingLevelLabel: 'Estándar',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          { term: 'Centena', definition: 'Un bloque plano formado por diez decenas o cien unidades.' },
          { term: 'Minutero', definition: 'La manecilla larga del reloj que señala los minutos de cinco en cinco.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Dinero y monedas',
            standard: '2.MD.C.8',
            prompt:
              'Mateo tiene 1 moneda de 25¢, 2 monedas de 10¢, 1 moneda de 5¢ y 2 centavos para comprar fruta en la feria. ¿Cuántos centavos tiene Mateo en total?',
            expectedDisplay: '52¢',
            hint: 'Suma 25 + 10 + 10 + 5 + 2.',
            clueReason: '25 + 20 = 45, 45 + 5 = 50, y 50 + 2 = 52 centavos.',
            workStyle: 'box',
            workspace: {
              kind: 'coin-tray',
              coins: ['quarter', 'dime', 'dime', 'nickel', 'penny', 'penny'],
              hideTotal: true,
            },
          },
          {
            id: 2,
            unitLabel: 'Leer el reloj',
            standard: '2.MD.C.7',
            prompt:
              '¿Qué hora marca el reloj analógico de la panadería cuando el horario pasó las 8 y el minutero apunta al 7?',
            expectedDisplay: '8:35',
            hint: 'Cuenta de 5 en 5 desde el 12 hasta el 7.',
            clueReason: '7 x 5 = 35 minutos después de las 8 (8:35).',
            workStyle: 'box',
            workspace: { kind: 'clock-face', hour: 8, minute: 35, precision: '5-min', hideDigital: true },
          },
          {
            id: 3,
            unitLabel: 'Números hasta 1,000',
            standard: '2.NBT.A.1',
            prompt:
              'Observa el tablero de centenas, decenas y unidades. ¿Qué número de tres dígitos representan 2 placas de centena, 3 barras de decena y 7 unidades?',
            expectedDisplay: '237',
            hint: 'Combina 200 + 30 + 7.',
            clueReason: '2 centenas (200) + 3 decenas (30) + 7 unidades (7) = 237.',
            workStyle: 'box',
            workspace: { kind: 'base-ten-chart', hundreds: 2, tens: 3, ones: 7, showValueBoxes: true, hideTotal: true },
          },
          {
            id: 4,
            unitLabel: 'Recta hasta 1,000',
            standard: '2.NBT.B.7',
            prompt:
              '¡Sigue los saltos! Empieza en 240 y avanza +100 y luego +35 en la recta numérica abierta. ¿A qué número llegas al final?',
            expectedDisplay: '375',
            hint: 'Suma 100 a 240 primero y luego añade 35.',
            clueReason: '240 + 100 = 340 y 340 + 35 = 375.',
            workStyle: 'box',
            workspace: { kind: 'open-number-line', min: 200, max: 450, start: 240, jumps: [100, 35], hideEnd: true },
          },
        ],
      },
    },
    {
      id: 'g3-en',
      gradeLabel: 'Grade 3',
      language: 'en',
      request: {
        title: 'Grade 3 Scaled Graphs, Area Grid, Fractions & Liquid Volume',
        subtitle: 'Pictographs, unit square arrays, fraction strips, and beaker reading',
        directions:
          'Check the scale on the graph, count rows and columns on the area grid, shade or compare the fraction strips, and read the liquid level in milliliters.',
        grade: 3,
        themeLabel: 'Space',
        readingLevelLabel: 'Challenge',
        language: 'en',
        includeAnswerKey: true,
        vocab: [
          { term: 'Scale', definition: 'The number of items each picture or bar interval stands for.' },
          { term: 'Liquid Volume', definition: 'The amount of space a liquid takes up, measured in mL or L.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Scaled Graphs',
            standard: '3.MD.B.3',
            prompt:
              'Each bar interval on the science club graph represents a scale of 5 students. How many more students voted for Rockets than for Rovers?',
            expectedDisplay: '10 students',
            hint: 'Multiply each bar count by 5, then find the difference.',
            clueReason: 'Rockets = 4 x 5 = 20; Rovers = 2 x 5 = 10; 20 - 10 = 10 students.',
            workStyle: 'box',
            workspace: {
              kind: 'scaled-graph',
              graphType: 'bar',
              scale: 5,
              title: 'Club Votes',
              categories: [
                { label: 'Rockets', count: 4 },
                { label: 'Planets', count: 3 },
                { label: 'Rovers', count: 2 },
              ],
            },
          },
          {
            id: 2,
            unitLabel: 'Area & Multiplication',
            standard: '3.MD.C.7',
            prompt:
              'Look at the rectangular garden tiled on the 6-by-8 unit grid. Write a multiplication equation to find the total area in square units.',
            expectedDisplay: '48 square units (6 x 8 = 48)',
            hint: 'Multiply the number of rows by the number of columns.',
            clueReason: '6 rows x 8 columns = 48 square units.',
            workStyle: 'box',
            workspace: { kind: 'unit-grid', cols: 8, rows: 6, rectW: 8, rectH: 6 },
          },
          {
            id: 3,
            unitLabel: 'Fractions on Bars',
            standard: '3.NF.A.3',
            prompt:
              'Compare the two fraction strips showing 2/3 and 4/6. Explain why the two shaded parts represent equivalent fractions.',
            expectedDisplay: 'Equivalent (2/3 = 4/6)',
            hint: 'Check whether both shaded regions reach the exact same length.',
            clueReason: 'Both strips cover the exact same portion of the whole: 2/3 = 4/6.',
            workStyle: 'box',
            workspace: {
              kind: 'fraction-bars',
              bars: [
                { total: 3, shaded: 2, label: '2/3' },
                { total: 6, shaded: 4, label: '4/6' },
              ],
            },
          },
          {
            id: 4,
            unitLabel: 'Liquid Volume',
            standard: '3.MD.A.2',
            prompt:
              'A lab beaker has a 1,000 mL capacity and holds 450 mL of blue solution. How many more milliliters are needed to fill the beaker completely to 1,000 mL?',
            expectedDisplay: '550 mL',
            hint: 'Subtract the current level from 1,000 mL.',
            clueReason: '1,000 - 450 = 550 mL.',
            workStyle: 'box',
            workspace: { kind: 'beaker', capacityMl: 1000, fillMl: 450, unit: 'mL', hideLabel: true },
          },
        ],
      },
    },
    {
      id: 'g3-es',
      gradeLabel: 'Grade 3',
      language: 'es',
      expectedSpanishTokens: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
      request: {
        title: 'Grado 3: Diagrama de Puntos, Regla, Tiempo y Masa',
        subtitle: 'Cuartos de pulgada, lectura de reloj y balanza en gramos',
        directions:
          '¡Lee con mucha precisión cada instrumento! Observa el diagrama de puntos, mide en cuartos de pulgada, calcula la hora y lee la masa en gramos en la balanza.',
        grade: 3,
        themeLabel: 'Deportes',
        readingLevelLabel: 'Estándar',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          { term: 'Diagrama de puntos', definition: 'Gráfica sobre una línea numérica que muestra frecuencias con marcas X.' },
          { term: 'Gramo (g)', definition: 'Unidad métrica pequeña usada para medir la masa de objetos ligeros.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Diagrama de puntos',
            standard: '3.MD.B.4',
            prompt:
              '¿Cuántos listones miden exactamente 1 1/2 pulgadas o más en este diagrama de puntos de medidas del salón?',
            expectedDisplay: '5 listones',
            hint: 'Cuenta las marcas en 1 1/2, 1 3/4 y 2.',
            clueReason: '2 + 2 + 1 = 5 listones en total.',
            workStyle: 'box',
            workspace: {
              kind: 'line-plot',
              labels: ['1', '1 1/4', '1 1/2', '1 3/4', '2'],
              counts: [1, 3, 2, 2, 1],
            },
          },
          {
            id: 2,
            unitLabel: 'Medir cuartos de pulgada',
            standard: '3.MD.B.4',
            prompt:
              'Observa la barra sombreada encima de la regla graduada en cuartos de pulgada. ¿Cuál es la longitud exacta de la tira?',
            expectedDisplay: '2 3/4 pulg.',
            hint: 'Cuenta los enteros completos y luego los cuartos después del 2.',
            clueReason: '11 cuartos de pulgada equivalen a 2 3/4 pulgadas.',
            workStyle: 'box',
            workspace: { kind: 'ruler', maxInches: 4, quarterInches: 11 },
          },
          {
            id: 3,
            unitLabel: 'Tiempo transcurrido',
            standard: '3.MD.A.1',
            prompt:
              '¡El entrenamiento empieza a la hora que marca el reloj y dura 35 minutos! ¿A qué hora termina la práctica de fútbol?',
            expectedDisplay: '3:15',
            hint: 'Avanza 20 minutos para llegar a las 3:00 y luego 15 minutos más.',
            clueReason: '2:40 + 35 minutos = 3:15.',
            workStyle: 'box',
            workspace: { kind: 'clock', hour: 2, minute: 40 },
          },
          {
            id: 4,
            unitLabel: 'Masa en balanza',
            standard: '3.MD.A.2',
            prompt:
              '¿Cuántos gramos marca la aguja en esta balanza de 1,000 g si está exactamente en la marca de 400 g?',
            expectedDisplay: '400 g',
            hint: 'Lee las divisiones de 100 en 100 en la carátula.',
            clueReason: 'La aguja señala directamente 400 g.',
            workStyle: 'box',
            workspace: { kind: 'scale', maxKg: 1000, massKg: 400, unit: 'g', hideLabel: true },
          },
        ],
      },
    },
    {
      id: 'g4-en',
      gradeLabel: 'Grade 4',
      language: 'en',
      request: {
        title: 'Grade 4 Multiples, Hundredths Decimals & Angle Measure',
        subtitle: 'Multiples strip, hundredths decimal grids, protractor, and angle sums',
        directions:
          'Complete the multiples strip, compare the hundredths grids, read the protractor scale carefully, and solve for the missing adjacent angle measure.',
        grade: 4,
        themeLabel: 'Makerspace',
        readingLevelLabel: 'Standard',
        language: 'en',
        includeAnswerKey: true,
        vocab: [
          { term: 'Obtuse Angle', definition: 'An angle measuring greater than 90° and less than 180°.' },
          { term: 'Common Multiple', definition: 'A number that appears in the multiples list of two numbers.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Factors & Multiples',
            standard: '4.OA.B.4',
            prompt:
              'Use the multiples strips for 4 and 6 to find the smallest non-zero common multiple shared by both numbers.',
            expectedDisplay: '12',
            hint: 'List the first few multiples of 4 and 6 until you spot a match.',
            clueReason: 'Multiples of 4: 4, 8, 12...; Multiples of 6: 6, 12... Least common multiple = 12.',
            workStyle: 'box',
            workspace: { kind: 'multiples-strip', numbers: [4, 6], length: 6 },
          },
          {
            id: 2,
            unitLabel: 'Place Value & Decimals',
            standard: '4.NF.C.7',
            prompt:
              'Compare the two hundredths grids: Grid A has 0.48 shaded and Grid B has 0.53 shaded. Write a comparison statement using <, =, or >.',
            expectedDisplay: '0.48 < 0.53',
            hint: 'Compare the tenths digit first: 4 tenths vs. 5 tenths.',
            clueReason: '48 hundredths is less than 53 hundredths.',
            workStyle: 'box',
            workspace: { kind: 'hundredths-grid', shadedA: 48, shadedB: 53, labelA: '0.48', labelB: '0.53' },
          },
          {
            id: 3,
            unitLabel: 'Protractor Measure',
            standard: '4.MD.C.6',
            prompt:
              'Measure the angle on the protractor starting from 0° on the right baseline ray. What is the angle measure in degrees, and is it acute or obtuse?',
            expectedDisplay: '135° (Obtuse)',
            hint: 'Read the inner scale starting from 0° on the right.',
            clueReason: '135° is greater than 90° and less than 180°, so it is obtuse.',
            workStyle: 'box',
            workspace: { kind: 'protractor', angleDeg: 135, showRay: true },
          },
          {
            id: 4,
            unitLabel: 'Additive Angles',
            standard: '4.MD.C.7',
            prompt:
              'Two adjacent angles form a straight line measuring 180°. One part measures 65°. Write an equation to find the unknown angle measure.',
            expectedDisplay: '115° (180 - 65 = 115)',
            hint: 'Subtract the known 65° part from the 180° straight angle.',
            clueReason: '65° + 115° = 180°.',
            workStyle: 'box',
            workspace: { kind: 'angle-diagram', totalDeg: 180, knownDeg: 65, angleBDeg: 115, unknown: 'part' },
          },
        ],
      },
    },
    {
      id: 'g4-es',
      gradeLabel: 'Grade 4',
      language: 'es',
      expectedSpanishTokens: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
      request: {
        title: 'Grado 4: Diagramas de Cinta, Conversión, Perímetro y Área',
        subtitle: 'Comparación multiplicativa, tablas de unidades y modelo de área',
        directions:
          '¡Resuelve cada problema con orden! Usa el diagrama de cinta, completa la tabla de conversión métrica, calcula el lado faltante y descompón el modelo de área.',
        grade: 4,
        themeLabel: 'Escuela',
        readingLevelLabel: 'Desafío',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          { term: 'Diagrama de cinta', definition: 'Barra dividida en partes iguales para mostrar comparaciones multiplicativas.' },
          { term: 'Perímetro', definition: 'La distancia total alrededor del contorno de una figura plana.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Comparación con cinta',
            standard: '4.OA.A.2',
            prompt:
              'La cinta de Sofía mide 9 metros y la cinta de Diego es 4 veces más larga. ¿Cuánto mide la cinta de Diego en metros?',
            expectedDisplay: '36 metros',
            hint: 'Multiplica la barra base de 9 por 4 partes iguales.',
            clueReason: '4 x 9 = 36 metros.',
            workStyle: 'box',
            workspace: { kind: 'tape-diagram', parts: 4, partLabel: '9 m', totalLabel: '? m', multiplier: 4 },
          },
          {
            id: 2,
            unitLabel: 'Conversión métrica',
            standard: '4.MD.A.1',
            prompt:
              '¿Cuántos centímetros equivalen a 3 metros y a 7 metros según la tabla de conversión (1 m = 100 cm)? Completa los valores faltantes.',
            expectedDisplay: '300 cm y 700 cm',
            hint: 'Multiplica cada cantidad de metros por 100.',
            clueReason: '3 x 100 = 300 cm y 7 x 100 = 700 cm.',
            workStyle: 'box',
            workspace: {
              kind: 'conversion-table',
              fromUnit: 'm',
              toUnit: 'cm',
              factor: 100,
              rows: [
                { from: '1', to: '100' },
                { from: '3', to: '?' },
                { from: '7', to: '?' },
              ],
            },
          },
          {
            id: 3,
            unitLabel: 'Lado faltante',
            standard: '4.MD.A.3',
            prompt:
              'El perímetro de este rectángulo es 34 cm y dos lados miden 11 cm cada uno. ¿Cuál es la longitud de cada lado ancho desconocido?',
            expectedDisplay: '6 cm',
            hint: 'Resta 11 + 11 = 22 del perímetro 34 y divide entre 2.',
            clueReason: '34 - 22 = 12, y 12 / 2 = 6 cm.',
            workStyle: 'box',
            workspace: {
              kind: 'shape-diagram',
              shapeType: 'missing-side',
              sides: [11, 6, 11, 6],
              missingIndex: 1,
              knownPerimeter: 34,
            },
          },
          {
            id: 4,
            unitLabel: 'Modelo de área 2D',
            standard: '4.NBT.B.5',
            prompt:
              '¡Calcula el producto 34 x 26 descomponiendo por valor posicional en el modelo de área! Suma los cuatro productos parciales.',
            expectedDisplay: '884',
            hint: 'Calcula (30+4) x (20+6) = 600 + 180 + 80 + 24.',
            clueReason: '600 + 180 + 80 + 24 = 884.',
            workStyle: 'box',
            workspace: { kind: 'area-model', factorA: 34, factorB: 26 },
          },
        ],
      },
    },
    {
      id: 'g5-en',
      gradeLabel: 'Grade 5',
      language: 'en',
      request: {
        title: 'Grade 5 Volume, Coordinate Plane, Box Division & Number Line',
        subtitle: 'Composite prisms, Quadrant I vertices, partial quotients, and mixed numbers',
        directions:
          'Show your multiplication and division equations clearly. Use the prism diagram, Quadrant I coordinate grid, box division frame, and fractional number line.',
        grade: 5,
        themeLabel: 'Space',
        readingLevelLabel: 'Challenge',
        language: 'en',
        includeAnswerKey: true,
        vocab: [
          { term: 'Composite Volume', definition: 'Total volume found by adding the volumes of two non-overlapping rectangular prisms.' },
          { term: 'Ordered Pair', definition: 'A pair (x, y) giving horizontal distance then vertical distance from (0, 0).' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Composite Volume',
            standard: '5.MD.C.5',
            prompt:
              'A composite container has Prism A (5 x 3 x 4 units) joined to Prism B (2 x 3 x 2 units). Find the combined total volume in cubic units.',
            expectedDisplay: '72 cubic units',
            hint: 'Find V_A = 5 x 3 x 4 and V_B = 2 x 3 x 2, then add.',
            clueReason: '60 + 12 = 72 cubic units.',
            workStyle: 'box',
            workspace: { kind: 'volume-prism', variant: 'composite', length: 5, width: 3, height: 4, l2: 2, w2: 3, h2: 2 },
          },
          {
            id: 2,
            unitLabel: 'Coordinate Plane',
            standard: '5.G.A.2',
            prompt:
              'Plot and connect vertices A(2, 2), B(2, 7), C(6, 7), and D(6, 2) on the Quadrant I coordinate plane. What shape is formed and what is its perimeter?',
            expectedDisplay: 'Rectangle, Perimeter = 18 units',
            hint: 'Count horizontal units from x=2 to x=6 and vertical units from y=2 to y=7.',
            clueReason: 'Width = 4, Height = 5, Perimeter = 2*(4 + 5) = 18 units.',
            workStyle: 'box',
            workspace: {
              kind: 'coordinate-plane',
              maxAxis: 10,
              connectPolygon: true,
              points: [
                { x: 2, y: 2, label: 'A' },
                { x: 2, y: 7, label: 'B' },
                { x: 6, y: 7, label: 'C' },
                { x: 6, y: 2, label: 'D' },
              ],
            },
          },
          {
            id: 3,
            unitLabel: 'Box Division',
            standard: '5.NBT.B.6',
            prompt:
              'Divide 768 by 24 using the three-column Box Division model. Record each quotient digit and carry any remainder cleanly to the next column.',
            expectedDisplay: '32',
            hint: '24 goes into 76 three times (72), leaving 4 tens to bring up to 48.',
            clueReason: '24 x 30 = 720 and 24 x 2 = 48, so 768 / 24 = 32.',
            workStyle: 'box',
            workspace: { kind: 'box-division', dividend: 768, divisor: 24, digits: 3 },
          },
          {
            id: 4,
            unitLabel: 'Number Line Jumps',
            standard: '5.NF.A.1',
            prompt:
              'Locate 3/4 and 1 1/2 on the fraction number line divided into fourths from 0 to 2. How far apart are these two points?',
            expectedDisplay: '3/4',
            hint: 'Count the number of 1/4 steps from 3/4 to 6/4.',
            clueReason: '6/4 - 3/4 = 3/4.',
            workStyle: 'box',
            workspace: {
              kind: 'number-line',
              min: 0,
              max: 2,
              stepDenom: 4,
              tickLabels: ['0', '', '1/2', '3/4', '1', '', '1 1/2', '', '2'],
              highlightTicks: [3, 6],
            },
          },
        ],
      },
    },
    {
      id: 'g5-es',
      gradeLabel: 'Grade 5',
      language: 'es',
      expectedSpanishTokens: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
      request: {
        title: 'Grado 5: División Decimal, Sumas, Potencias de 10 y Fracciones',
        subtitle: 'Cajas decimales, cuadrícula alineada, tabla posicional y fracciones distintas',
        directions:
          '¡Aplica tus estrategias de quinto grado! Alinea cuidadosamente los puntos decimales, explica los cambios de valor posicional y usa barras equivalentes para sumar fracciones.',
        grade: 5,
        themeLabel: 'Ciencia',
        readingLevelLabel: 'Estándar',
        language: 'es',
        includeAnswerKey: true,
        vocab: [
          { term: 'Cociente decimal', definition: 'El resultado de dividir un número decimal entre un divisor entero o decimal.' },
          { term: 'Fracciones heterogéneas', definition: 'Fracciones con denominadores distintos que requieren un denominador común.' },
        ],
        problems: [
          {
            id: 1,
            unitLabel: 'Dividir decimales',
            standard: '5.NBT.B.7',
            prompt:
              '¿Cuál es el cociente de 4.32 ÷ 6 usando el modelo de caja con punto decimal? Verifica que la coma o punto decimal quede alineado arriba.',
            expectedDisplay: '0.72',
            hint: 'Divide 43 décimas entre 6 (7 décimas, sobra 1 décima) y luego 12 centésimas entre 6.',
            clueReason: '6 x 0.72 = 4.32.',
            workStyle: 'box',
            workspace: {
              kind: 'decimals-divide',
              dividendStr: '4.32',
              divisor: 6,
              digits: 3,
              decimalAfterBoxIndex: 0,
              shiftHint: 'Divisor entero: 6',
            },
          },
          {
            id: 2,
            unitLabel: 'Sumar decimales',
            standard: '5.NBT.B.7',
            prompt:
              '¡Alinea las columnas por valor posicional y suma 12.45 + 3.80! Anota cada reagrupación arriba del dígito siguiente.',
            expectedDisplay: '16.25',
            hint: 'Suma centésimas, luego décimas (4 + 8 = 12 décimas = 1 unidad y 2 décimas).',
            clueReason: '12.45 + 3.80 = 16.25.',
            workStyle: 'box',
            workspace: {
              kind: 'decimals-add-sub',
              op: 'add',
              aStr: '12.45',
              bStr: '3.80',
              columns: ['D', 'U', '.', 'd', 'c'],
            },
          },
          {
            id: 3,
            unitLabel: 'Potencias de 10',
            standard: '5.NBT.A.2',
            prompt:
              'Si multiplicas 4.67 × 10² en la tabla de valor posicional, ¿cuántos lugares se desplazan los dígitos hacia la izquierda y cuál es el resultado?',
            expectedDisplay: '467 (2 lugares)',
            hint: 'Cada factor de 10 mueve todos los dígitos una columna a la izquierda.',
            clueReason: '4.67 x 100 = 467.',
            workStyle: 'box',
            workspace: {
              kind: 'place-value-table',
              columns: ['C', 'D', 'U', '.', 'd', 'c'],
              seedRows: [['', '', '4', '.', '6', '7']],
            },
          },
          {
            id: 4,
            unitLabel: 'Fracciones distintas',
            standard: '5.NF.A.1',
            prompt:
              'Suma 1/2 + 1/3 usando un denominador común. ¿Cuál fracción equivalente representa la suma total de ambas barras sombreadas?',
            expectedDisplay: '5/6',
            hint: 'Convierte 1/2 = 3/6 y 1/3 = 2/6.',
            clueReason: '3/6 + 2/6 = 5/6.',
            workStyle: 'box',
            workspace: {
              kind: 'fraction-bars',
              bars: [
                { total: 2, shaded: 1, label: '1/2' },
                { total: 3, shaded: 1, label: '1/3' },
              ],
              showBlankStrip: true,
            },
          },
        ],
      },
    },
  ];
}

function runServerPdfSubprocess(cases: PdfTestCase[], outDir: string): SubprocessPdfResult[] {
  const tsxCli = path.join(SERVER_DIR, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  if (!fs.existsSync(tsxCli)) {
    throw new Error(`Missing server tsx CLI at ${tsxCli}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'em-pdf-visual-sub-'));
  const runnerPath = path.join(tmpDir, 'runPdfVisualChecks.mts');

  const schemasUrl = pathToFileURL(path.join(SERVER_DIR, 'src', 'schemas.ts')).href;
  const pdfGenUrl = pathToFileURL(path.join(SERVER_DIR, 'src', 'services', 'pdfGenerator.ts')).href;
  const pdfAuditUrl = pathToFileURL(path.join(SERVER_DIR, 'scripts', 'auditPdfWorkspaces.ts')).href;

  const runnerSource = `
import fs from 'node:fs';
import path from 'node:path';
import { PdfWorksheetRequestSchema } from ${JSON.stringify(schemasUrl)};
import { generateWorksheetPdf } from ${JSON.stringify(pdfGenUrl)};
import {
  auditPdfPageGeometry,
  extractPdfPagesInfo,
  extractPdfStreams,
} from ${JSON.stringify(pdfAuditUrl)};

const MOJIBAKE_RE = /[ÃÂ\\uFFFD]/;

function decodeWinAnsiStreamLiterals(stream: string): string {
  const chunks: string[] = [];
  const re = /\\(([^()\\\\]*(?:\\\\.[^()\\\\]*)*)\\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stream)) !== null) {
    const raw = m[1];
    let decoded = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch !== '\\\\') {
        decoded += ch;
        continue;
      }
      const next = raw[++i];
      if (next === undefined) break;
      if (next === 'n') decoded += '\\n';
      else if (next === 'r') decoded += '\\r';
      else if (next === 't') decoded += '\\t';
      else if (/[0-7]/.test(next)) {
        let oct = next;
        if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) oct += raw[++i];
        if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) oct += raw[++i];
        decoded += String.fromCharCode(parseInt(oct, 8));
      } else {
        decoded += next;
      }
    }
    if (decoded.trim()) chunks.push(decoded);
  }
  return chunks.join(' ');
}

async function main() {
  const input = JSON.parse(fs.readFileSync(0, 'utf8')) as {
    outDir: string;
    cases: Array<{
      id: string;
      language: 'en' | 'es';
      expectedSpanishTokens?: string[];
      request: unknown;
    }>;
  };

  const results = [];
  for (const item of input.cases) {
    const parsed = PdfWorksheetRequestSchema.parse(item.request);
    const pdfBuffer = await generateWorksheetPdf(parsed);
    const pdfPath = path.join(input.outDir, item.id + '.pdf');
    fs.writeFileSync(pdfPath, pdfBuffer);

    const pagesInfo = extractPdfPagesInfo(pdfBuffer);
    const rawStreams = extractPdfStreams(pdfBuffer);
    const geometry = auditPdfPageGeometry(pagesInfo);

    const decodedFromPages = pagesInfo.map((p) => p.text).join('\\n');
    const decodedFromStreams = rawStreams.map(decodeWinAnsiStreamLiterals).join('\\n');
    const combinedDecoded = decodedFromPages + '\\n' + decodedFromStreams;

    const mojibakeMatches = combinedDecoded.match(/[ÃÂ\\uFFFD]/g) ?? [];
    const missingSpanishTokens = (item.expectedSpanishTokens ?? []).filter(
      (tok) => !decodedFromPages.includes(tok) && !decodedFromStreams.includes(tok)
    );

    const outOfBoundsCount = pagesInfo.reduce((sum, p) => sum + p.outOfBoundsCount, 0);
    const geometryDetails: string[] = [];
    for (const c of geometry.collisions) {
      geometryDetails.push(
        'Page ' + c.page + ' collision: "' + c.a.text + '" & "' + c.b.text + '"'
      );
    }
    for (const bv of geometry.boundsViolations) {
      geometryDetails.push('Page ' + bv.page + ' ' + bv.kind + ': ' + bv.detail);
    }
    for (let pi = 0; pi < pagesInfo.length; pi++) {
      if (pagesInfo[pi].outOfBoundsCount > 0) {
        geometryDetails.push(
          'Page ' + (pi + 1) + ' path outOfBoundsCount=' + pagesInfo[pi].outOfBoundsCount + ' (' + (pagesInfo[pi].sampleOutOfBounds ?? '') + ')'
        );
      }
    }

    results.push({
      id: item.id,
      pdfPath,
      pageCount: pagesInfo.length,
      streamCount: rawStreams.length,
      hasMojibake: MOJIBAKE_RE.test(combinedDecoded),
      mojibakeSamples: Array.from(new Set(mojibakeMatches)).slice(0, 6),
      missingSpanishTokens,
      outOfBoundsCount,
      collisionCount: geometry.collisions.length,
      boundsViolationCount: geometry.boundsViolations.length,
      geometryDetails: geometryDetails.slice(0, 10),
      byteLength: pdfBuffer.length,
    });
  }

  process.stdout.write(JSON.stringify(results));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack || err.message : String(err));
  process.exit(1);
});
`;

  try {
    fs.writeFileSync(runnerPath, runnerSource, 'utf8');
    const res = spawnSync(process.execPath, [tsxCli, runnerPath], {
      cwd: SERVER_DIR,
      input: JSON.stringify({ outDir, cases }),
      encoding: 'utf8',
      maxBuffer: 25 * 1024 * 1024,
    });

    if (res.status !== 0) {
      throw new Error(
        `Server PDF generation/stream check subprocess failed (exit ${res.status}):\n${res.stderr || res.stdout}`
      );
    }

    return JSON.parse((res.stdout ?? '[]').trim()) as SubprocessPdfResult[];
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function rasterizeAndMeasureInkViaWinRt(
  items: Array<{ id: string; pdfPath: string; p1Path: string; p2Path: string }>
): WinRtPdfResult[] {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'em-pdf-winrt-'));
  const manifestPath = path.join(tmpDir, 'manifest.json');
  const outJsonPath = path.join(tmpDir, 'winrt-results.json');
  fs.writeFileSync(manifestPath, JSON.stringify(items), 'utf8');

  const psScript = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
[void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType=WindowsRuntime]
[void][Windows.Data.Pdf.PdfPageRenderOptions, Windows.Data.Pdf, ContentType=WindowsRuntime]
[void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]

$asTaskOp = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and
  $_.IsGenericMethod -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]

$asTaskAction = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and
  (-not $_.IsGenericMethod) -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'
})[0]

function Await-WinRtOp($op, [Type]$t) {
  $task = $asTaskOp.MakeGenericMethod($t).Invoke($null, @($op))
  return $task.GetAwaiter().GetResult()
}

function Await-WinRtAction($act) {
  $task = $asTaskAction.Invoke($null, @($act))
  [void]$task.GetAwaiter().GetResult()
}

$manifestJson = [System.IO.File]::ReadAllText(${JSON.stringify(manifestPath)}, [System.Text.Encoding]::UTF8)
$manifest = $manifestJson | ConvertFrom-Json
$results = @()

foreach ($item in $manifest) {
  $fs = [System.IO.File]::OpenRead($item.pdfPath)
  $ras = $null
  $pdfDoc = $null
  try {
    $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($fs)
    $pdfDoc = Await-WinRtOp ([Windows.Data.Pdf.PdfDocument]::LoadFromStreamAsync($ras)) ([Windows.Data.Pdf.PdfDocument])
    $winrtCount = [int]$pdfDoc.PageCount
    $pageMetrics = @()
    $limit = [Math]::Min(2, $winrtCount)
    for ($pIdx = 0; $pIdx -lt $limit; $pIdx++) {
      $outPath = if ($pIdx -eq 0) { $item.p1Path } else { $item.p2Path }
      $pdfPage = $pdfDoc.GetPage([uint32]$pIdx)
      $memStream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
      try {
        $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
        $opts.DestinationWidth = 1224
        Await-WinRtAction ($pdfPage.RenderToStreamAsync($memStream, $opts))
        [void]$memStream.Seek(0)
        $netStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($memStream.GetInputStreamAt(0))
        $outFs = [System.IO.File]::Create($outPath)
        try {
          [void]$netStream.CopyTo($outFs)
        } finally {
          $outFs.Dispose()
          $netStream.Dispose()
        }
      } finally {
        $memStream.Dispose()
        $pdfPage.Dispose()
      }

      $bmp = New-Object System.Drawing.Bitmap $outPath
      try {
        $w = $bmp.Width
        $h = $bmp.Height
        $nonWhite = 0
        $sampled = 0
        for ($py = 0; $py -lt $h; $py += 3) {
          for ($px = 0; $px -lt $w; $px += 3) {
            $c = $bmp.GetPixel($px, $py)
            $sampled++
            if ($c.R -lt 245 -or $c.G -lt 245 -or $c.B -lt 245) {
              $nonWhite++
            }
          }
        }
        $density = if ($sampled -gt 0) { [Math]::Round(($nonWhite / $sampled) * 100.0, 2) } else { 0.0 }
        $pageMetrics += [PSCustomObject]@{
          page = ($pIdx + 1)
          pngPath = $outPath
          width = $w
          height = $h
          inkDensityPct = $density
        }
      } finally {
        $bmp.Dispose()
      }
    }

    $results += [PSCustomObject]@{
      id = $item.id
      winrtPageCount = $winrtCount
      pages = $pageMetrics
    }
  } finally {
    if ($ras) { $ras.Dispose() }
    $fs.Dispose()
  }
}

$jsonOut = ConvertTo-Json -InputObject @($results) -Depth 5
[System.IO.File]::WriteAllText(${JSON.stringify(outJsonPath)}, $jsonOut, (New-Object System.Text.UTF8Encoding($false)))
`;

  try {
    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
    const res = spawnSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );
    if (res.status !== 0) {
      throw new Error(
        `WinRT PDF rasterization failed (exit ${res.status}):\n${res.stderr || res.stdout}`
      );
    }
    const rawOut = fs.readFileSync(outJsonPath, 'utf8').trim();
    const parsed = JSON.parse(rawOut || '[]') as WinRtPdfResult | WinRtPdfResult[];
    return Array.isArray(parsed) ? parsed : [parsed];
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const name of fs.readdirSync(OUT_DIR)) {
    if (/\.(pdf|png)$/i.test(name)) {
      fs.rmSync(path.join(OUT_DIR, name), { force: true });
    }
  }

  const cases = build12PdfCases();
  const subResults = runServerPdfSubprocess(cases, OUT_DIR);

  const winrtManifest = subResults.map((sr) => ({
    id: sr.id,
    pdfPath: sr.pdfPath,
    p1Path: path.join(OUT_DIR, `${sr.id}-p1.png`),
    p2Path: path.join(OUT_DIR, `${sr.id}-p2.png`),
  }));
  const winrtResults = rasterizeAndMeasureInkViaWinRt(winrtManifest);
  const winrtById = new Map(winrtResults.map((r) => [r.id, r]));

  const rows: Array<{
    id: string;
    gradeLabel: string;
    language: 'en' | 'es';
    pageCount: number;
    winrtPageCount: number;
    p1Ink: number;
    p2Ink: number;
    ok: boolean;
    failures: string[];
  }> = [];

  for (const c of cases) {
    const sr = subResults.find((x) => x.id === c.id);
    const wr = winrtById.get(c.id);
    const failures: string[] = [];

    if (!sr) {
      failures.push('Missing subprocess PDF result.');
    } else {
      if (sr.pageCount !== 2) failures.push(`Expected 2 pages in stream info, got ${sr.pageCount}`);
      if (sr.hasMojibake) {
        failures.push(`Mojibake detected in decoded streams: ${sr.mojibakeSamples.join(', ')}`);
      }
      if (sr.missingSpanishTokens.length > 0) {
        failures.push(`Missing Spanish diacritics/punctuation: ${sr.missingSpanishTokens.join(' ')}`);
      }
      if (sr.collisionCount > 0 || sr.boundsViolationCount > 0 || sr.outOfBoundsCount > 0) {
        failures.push(
          `Geometry violations (collisions=${sr.collisionCount}, bounds=${sr.boundsViolationCount}, oobPaths=${sr.outOfBoundsCount}): ${sr.geometryDetails.slice(0, 3).join(' | ')}`
        );
      }
    }

    let p1Ink = 0;
    let p2Ink = 0;
    if (!wr) {
      failures.push('Missing WinRT rasterization result.');
    } else {
      if (wr.winrtPageCount !== 2) failures.push(`Expected WinRT PageCount === 2, got ${wr.winrtPageCount}`);
      const p1 = wr.pages.find((p) => p.page === 1);
      const p2 = wr.pages.find((p) => p.page === 2);
      if (!p1 || !fs.existsSync(p1.pngPath)) failures.push('Missing Page 1 PNG.');
      else {
        p1Ink = p1.inkDensityPct;
        if (p1Ink < 0.5 || p1Ink > 65) failures.push(`Page 1 inkDensity=${p1Ink}% outside [0.5%, 65%]`);
      }
      if (!p2 || !fs.existsSync(p2.pngPath)) failures.push('Missing Page 2 PNG.');
      else {
        p2Ink = p2.inkDensityPct;
        if (p2Ink < 0.5 || p2Ink > 65) failures.push(`Page 2 inkDensity=${p2Ink}% outside [0.5%, 65%]`);
      }
    }

    rows.push({
      id: c.id,
      gradeLabel: c.gradeLabel,
      language: c.language,
      pageCount: sr?.pageCount ?? 0,
      winrtPageCount: wr?.winrtPageCount ?? 0,
      p1Ink,
      p2Ink,
      ok: failures.length === 0,
      failures,
    });
  }

  const passedCount = rows.filter((r) => r.ok).length;
  const failedRows = rows.filter((r) => !r.ok);

  const mdLines: string[] = [
    '# Server PDFKit Visual & Encoding Audit Summary',
    '',
    `- **PDFs generated & rasterized:** ${rows.length} (6 EN + 6 ES across Grades K–5, 24 PNGs)`,
    `- **Result:** ${passedCount}/${rows.length} PASS`,
    '',
  ];

  if (failedRows.length > 0) {
    mdLines.push('## Failures', '');
    for (const f of failedRows) {
      mdLines.push(`- **${f.id}** (${f.gradeLabel}, ${f.language}): ${f.failures.join(' | ')}`);
    }
    mdLines.push('');
  }

  mdLines.push(
    '## Worksheet Matrix',
    '',
    '| ID | Grade | Lang | Pages (Stream / WinRT) | P1 Ink % | P2 Ink % | PNGs | Status |',
    '|---|---|---|---|---|---|---|---|'
  );
  for (const r of rows) {
    mdLines.push(
      `| \`${r.id}\` | ${r.gradeLabel} | ${r.language.toUpperCase()} | ${r.pageCount} / ${r.winrtPageCount} | ${r.p1Ink}% | ${r.p2Ink}% | \`${r.id}-p1.png\`, \`${r.id}-p2.png\` | ${r.ok ? 'PASS' : 'FAIL'} |`
    );
  }

  fs.writeFileSync(SUMMARY_PATH, `${mdLines.join('\n')}\n`, 'utf8');

  console.log(
    JSON.stringify(
      {
        ok: failedRows.length === 0,
        totalPdfs: rows.length,
        passedCount,
        failedCount: failedRows.length,
        pngCount: rows.length * 2,
        summary: path.relative(REPO_ROOT, SUMMARY_PATH).replaceAll('\\', '/'),
        rows,
      },
      null,
      2
    )
  );

  if (failedRows.length > 0) {
    process.exitCode = 1;
  }
}

main();
