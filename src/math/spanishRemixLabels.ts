import { G1_DATA_DATASETS } from './g1AddSubData.ts';
import { G1_SHAPES_2D, G1_SHAPES_3D } from './g1GeometryTime.ts';
import { ORDER_THREE_PRESETS, UNIT_CUBES_PRESETS } from './g1LengthMeasurement.ts';
import { GRAPH_DATASETS } from './g2AddSubData.ts';
import { G2_SHAPES } from './g2GeometryTimeMoney.ts';
import { SHARE_GROUP_THEME_LIST } from './g3MultiplicationDivision.ts';
import { SCALED_GRAPH_DATASETS } from './g3ScaledGraphs.ts';
import { G4_SHAPES } from './g4AnglesShapes.ts';
import { GK_FLAT_SHAPES, GK_POSITION_SCENES, GK_SHAPE_PUZZLES } from './gkFlatShapes.ts';
import { GK_MEASURE_COMPARE_PRESETS, GK_SOLID_SHAPES, GK_SORT_SETS } from './gkSolidShapesMeasure.ts';

export type SupportedLanguage = 'en' | 'es';

export interface WorksheetUiStrings {
  nameLabel: string;
  dateLabel: string;
  directionsLabel: string;
  mathWordsLabel: string;
  mathWordsBannerLabel: string;
  answerLabel: string;
  workSpaceAnswerLabel: string;
  teacherKeyTitle: string;
  page2KeyBadge: string;
  stepsLabel: string;
  strategyLabel: string;
  clueLabel: string;
  standardLabel: string;
  languageLabel: string;
  languageValueLabel: string;
  themeLabel: string;
  levelLabel: string;
  verifiedNotesTitle: string;
  wordProblemsHeading: string;
  builtInClassroomTheme: string;
  defaultDirections: string;
  setPrefix: string;
  themeLabels: Record<'space' | 'sports' | 'cooking' | 'animals' | 'nature' | 'makerspace' | 'school', string>;
  readingLevelLabels: Record<'standard' | 'ell' | 'challenge', string>;
  // Diagram & workspace labels (Total: ?, Total: ?°, Total: ?¢ stay invariant across EN/ES)
  totalQuestion: 'Total: ?';
  totalDegreesQuestion: 'Total: ?°';
  totalCentsQuestion: 'Total: ?¢';
  showYourThinking: string;
  groupA: string;
  groupB: string;
  landing: string;
  start: string;
  base: string;
  multiplesOf: string;
  hundreds: string;
  tens: string;
  ones: string;
  max: string;
  key: string;
  parts: string;
  model: string;
  dimensions: string;
  beakerA: string;
  beakerB: string;
  scaleA: string;
  scaleB: string;
  rowsCols: string;
  equation: string;
  rectA: string;
  rectB: string;
  unknown: string;
  sqUnits: string;
  cubicUnits: string;
  remainder: string;
  quotient: string;
  countLabel: string;
  lengthLabel: string;
  timeLabel: string;
  totalLabel: string;
  skipCountLabel: string;
  commonLabel: string;
  skipCountRule: string;
  factorPairs: string;
  allFactors: string;
  primeLabel: string;
  compositeLabel: string;
  commonDenominatorModel: string;
  showOnGridAndWrite: string;
  perimeterLabel: string;
  areaLabel: string;
  symbolWord: string;
  stepWord: string;
  andWord: string;
  isWord: string;
  gradeLabel: (grade: 0 | 1 | 2 | 3 | 4 | 5) => string;
}

export interface RemixedDiagramLabels {
  itemLabel?: string;
  containerLabel?: string;
  symbolLabel?: string;
  graphTitle?: string;
  groupLabels: [string, string];
  categoryLabels?: string[];
  unitWord?: string;
  objectLabel?: string;
  subjectLabel?: string;
  anchorLabel?: string;
}

const CHOICE_MAP_ES: Record<string, string> = {
  // Comparisons & Booleans
  More: 'Más',
  Fewer: 'Menos',
  Same: 'Igual',
  Equal: 'Igual',
  True: 'Verdadero',
  False: 'Falso',
  'Less than': 'Menor que',
  'Equal to': 'Igual a',
  'Greater than': 'Mayor que',
  'Rectangle A': 'Rectángulo A',
  'Rectangle B': 'Rectángulo B',
  '<': '<',
  '=': '=',
  '>': '>',
  // Fraction shares & number properties
  Halves: 'Mitades',
  Thirds: 'Tercios',
  Fourths: 'Cuartos',
  Even: 'Par',
  Odd: 'Impar',
  Prime: 'Primo',
  Composite: 'Compuesto',
  // Angles
  Acute: 'Agudo',
  Right: 'Recto',
  Obtuse: 'Obtuso',
  Straight: 'Llano',
  // Positions
  above: 'arriba',
  below: 'abajo',
  beside: 'al lado de',
  behind: 'detrás',
  'in front of': 'delante de',
  'next to': 'junto a',
  // Flat & 3D shapes
  Circle: 'Círculo',
  Triangle: 'Triángulo',
  Square: 'Cuadrado',
  Rectangle: 'Rectángulo',
  Hexagon: 'Hexágono',
  Rhombus: 'Rombo',
  Trapezoid: 'Trapecio',
  'Isosceles Trapezoid': 'Trapecio isósceles',
  Parallelogram: 'Paralelogramo',
  Quadrilateral: 'Cuadrilátero',
  Pentagon: 'Pentágono',
  'Half-Circle': 'Semicírculo',
  'Quarter-Circle': 'Cuarto de círculo',
  Cube: 'Cubo',
  Sphere: 'Esfera',
  Cone: 'Cono',
  Cylinder: 'Cilindro',
  'Rectangular Prism': 'Prisma rectangular',
  'Equilateral Triangle': 'Triángulo equilátero',
  'Isosceles Triangle': 'Triángulo isósceles',
  'Scalene Triangle': 'Triángulo escaleno',
  'Right Triangle': 'Triángulo rectángulo',
  'Regular Hexagon': 'Hexágono regular',
  // Measurement & ordering objects (K-2)
  Pencil: 'Lápiz',
  Crayon: 'Crayón',
  Marker: 'Marcador',
  Ribbon: 'Cinta',
  Straw: 'Popote',
  Yarn: 'Estambre',
  String: 'Cuerda',
  Fork: 'Tenedor',
  Spoon: 'Cuchara',
  Acorn: 'Bellota',
  Leaf: 'Hoja',
  Twig: 'Ramita',
  Clip: 'Clip',
  Eraser: 'Borrador',
  Brush: 'Pincel',
  Rock: 'Roca',
  Feather: 'Pluma',
  'Big Sponge': 'Esponja grande',
  'Small Brass Weight': 'Pesa pequeña',
  Pitcher: 'Jarra',
  'Small Cup': 'Vaso pequeño',
  'Paperclip Chain': 'Cadena de clips',
  'Wax Crayon': 'Crayón de cera',
  'Craft Stick': 'Palito de madera',
  'New Pencil': 'Lápiz nuevo',
  Paintbrush: 'Pincel',
  'Paper Strip': 'Tira de papel',
  Bookmark: 'Separador',
  Chalk: 'Gis',
  Stick: 'Palito',
};

const LOWER_CHOICE_MAP_ES: Record<string, string> = {};
for (const [en, es] of Object.entries(CHOICE_MAP_ES)) {
  LOWER_CHOICE_MAP_ES[en.toLowerCase()] = es;
}

// Canonical coverage registry referencing source-of-truth K-5 choice arrays
const CANONICAL_CHOICE_TRANSLATIONS_ES: Record<string, string> = {};
for (const shape of GK_FLAT_SHAPES) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[shape.name] = CHOICE_MAP_ES[shape.name] ?? shape.name;
}
for (const shape of GK_SOLID_SHAPES) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[shape.name] = CHOICE_MAP_ES[shape.name] ?? shape.name;
}
for (const scene of GK_POSITION_SCENES) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[scene.positionWord] =
    CHOICE_MAP_ES[scene.positionWord] ?? scene.positionWord;
}
for (const preset of GK_MEASURE_COMPARE_PRESETS) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[preset.labelA] = CHOICE_MAP_ES[preset.labelA] ?? preset.labelA;
  CANONICAL_CHOICE_TRANSLATIONS_ES[preset.labelB] = CHOICE_MAP_ES[preset.labelB] ?? preset.labelB;
}
for (const shape of G1_SHAPES_2D) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[shape.name] = CHOICE_MAP_ES[shape.name] ?? shape.name;
}
for (const shape of G1_SHAPES_3D) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[shape.name] = CHOICE_MAP_ES[shape.name] ?? shape.name;
}
for (const preset of ORDER_THREE_PRESETS) {
  for (const item of preset.items) {
    CANONICAL_CHOICE_TRANSLATIONS_ES[item.label] = CHOICE_MAP_ES[item.label] ?? item.label;
  }
}
for (const shape of G2_SHAPES) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[shape.name] = CHOICE_MAP_ES[shape.name] ?? shape.name;
}
for (const shape of G4_SHAPES) {
  CANONICAL_CHOICE_TRANSLATIONS_ES[shape.name] = CHOICE_MAP_ES[shape.name] ?? shape.name;
}
export { CANONICAL_CHOICE_TRANSLATIONS_ES };

const COMMON_VISUAL_LABELS_ES: Record<string, string> = {
  ...CHOICE_MAP_ES,
  'Group A': 'Grupo A',
  'Group B': 'Grupo B',
  Start: 'Inicio',
  Landing: 'Llegada',
  tiles: 'fichas',
  apples: 'manzanas',
  stickers: 'estampas',
  marbles: 'canicas',
  cookies: 'galletas',
  books: 'libros',
  students: 'estudiantes',
  pets: 'mascotas',
  votes: 'votos',
  pencils: 'lápices',
  leaves: 'hojas',
  cubes: 'cubos',
  blocks: 'bloques',
  scoops: 'cucharadas',
  triangles: 'triángulos',
  squares: 'cuadrados',
  // Position scene labels
  Sun: 'Sol',
  Cloud: 'Nube',
  Ball: 'Pelota',
  Bench: 'Banca',
  Star: 'Estrella',
  Box: 'Caja',
  Cone: 'Cono',
  Fence: 'Cerca',
  Tree: 'Árbol',
  House: 'Casa',
  Flag: 'Bandera',
  Tent: 'Tienda',
  // GK Sort & G1/G2/G3 Graph datasets
  'Classroom 3D Shapes': 'Figuras 3D del salón',
  'Sorted Buttons': 'Botones ordenados',
  'Building Blocks': 'Bloques de construcción',
  'Favorite Fruit': 'Fruta favorita',
  'Favorite Snack Fruit': 'Fruta favorita',
  'Class Pets': 'Mascotas de la clase',
  'Class Pets Survey': 'Encuesta de mascotas',
  'April Weather Days': 'Días del clima en abril',
  'Books Checked Out': 'Libros prestados',
  'Books Read This Week': 'Libros leídos esta semana',
  'Field Trip Votes': 'Votos de excursión',
  'Favorite Lunch Choices': 'Almuerzo favorito',
  'Recess Games Survey': 'Juegos de recreo',
  'Class Pet Votes': 'Votos de mascotas',
  Apples: 'Manzanas',
  Bananas: 'Plátanos',
  Berries: 'Bayas',
  Pears: 'Peras',
  Grapes: 'Uvas',
  Oranges: 'Naranjas',
  Dogs: 'Perros',
  Cats: 'Gatos',
  Fish: 'Peces',
  Birds: 'Pájaros',
  Sunny: 'Soleado',
  Cloudy: 'Nublado',
  Rainy: 'Lluvioso',
  Windy: 'Ventoso',
  Animals: 'Animales',
  Space: 'Espacio',
  Sports: 'Deportes',
  Art: 'Arte',
  days: 'días',
  Zoo: 'Zoológico',
  Museum: 'Museo',
  Farm: 'Granja',
  Park: 'Parque',
  Pizza: 'Pizza',
  Tacos: 'Tacos',
  Pasta: 'Pasta',
  Swings: 'Columpios',
  Slide: 'Resbaladilla',
  Tag: 'Atrapadas',
  Turtle: 'Tortuga',
  Rabbit: 'Conejo',
  Cubes: 'Cubos',
  Spheres: 'Esferas',
  Cylinders: 'Cilindros',
  Red: 'Rojo',
  Blue: 'Azul',
  Yellow: 'Amarillo',
  Tall: 'Alto',
  Short: 'Corto',
  Round: 'Redondo',
};

// Populate dataset titles and categories from canonical sources so nothing drifts
for (const ds of [...G1_DATA_DATASETS, ...GRAPH_DATASETS, ...SCALED_GRAPH_DATASETS]) {
  if (!(ds.title in COMMON_VISUAL_LABELS_ES)) {
    COMMON_VISUAL_LABELS_ES[ds.title] = ds.title;
  }
}
for (const theme of SHARE_GROUP_THEME_LIST) {
  if (!(theme.plural in COMMON_VISUAL_LABELS_ES)) {
    COMMON_VISUAL_LABELS_ES[theme.plural] = theme.plural;
  }
}
for (const p of GK_SHAPE_PUZZLES) {
  if (!(p.pieceName in COMMON_VISUAL_LABELS_ES)) {
    COMMON_VISUAL_LABELS_ES[p.pieceName] = p.pieceName;
  }
}
for (const s of GK_SORT_SETS) {
  if (!(s.title in COMMON_VISUAL_LABELS_ES)) {
    COMMON_VISUAL_LABELS_ES[s.title] = s.title;
  }
}
for (const u of UNIT_CUBES_PRESETS) {
  if (!(u.objectLabel in COMMON_VISUAL_LABELS_ES)) {
    COMMON_VISUAL_LABELS_ES[u.objectLabel] = u.objectLabel;
  }
}

const LOWER_VISUAL_LABELS_ES: Record<string, string> = {};
for (const [en, es] of Object.entries(COMMON_VISUAL_LABELS_ES)) {
  LOWER_VISUAL_LABELS_ES[en.toLowerCase()] = es;
}

function matchCase(translated: string, original: string): string {
  if (!original) return translated;
  const first = original[0];
  if (first === first.toLowerCase() && first !== first.toUpperCase()) {
    return translated.charAt(0).toLowerCase() + translated.slice(1);
  }
  return translated;
}

export function translateChoiceLabel(choice: string, lang: SupportedLanguage): string {
  if (lang !== 'es' || !choice) return choice;
  const trimmed = choice.trim();
  if (!trimmed) return choice;

  const exact = CHOICE_MAP_ES[trimmed];
  if (exact !== undefined) return exact;

  const lower = LOWER_CHOICE_MAP_ES[trimmed.toLowerCase()];
  if (lower !== undefined) return matchCase(lower, trimmed);

  if (trimmed.includes(', ')) {
    return trimmed
      .split(', ')
      .map((part) => translateChoiceLabel(part, lang))
      .join(', ');
  }

  return choice;
}

export function translateDiagramLabel(label: string, lang: SupportedLanguage): string {
  if (lang !== 'es' || !label) return label;
  const trimmed = label.trim();
  if (!trimmed) return label;

  const exact = COMMON_VISUAL_LABELS_ES[trimmed];
  if (exact !== undefined) return exact;

  const lower = LOWER_VISUAL_LABELS_ES[trimmed.toLowerCase()];
  if (lower !== undefined) return matchCase(lower, trimmed);

  return label;
}

const UI_STRINGS_EN: WorksheetUiStrings = {
  nameLabel: 'Name:',
  dateLabel: 'Date:',
  directionsLabel: 'Directions:',
  mathWordsLabel: 'Math Words',
  mathWordsBannerLabel: 'MATH WORDS TO KNOW',
  answerLabel: 'Answer:',
  workSpaceAnswerLabel: 'Work space / Answer:',
  teacherKeyTitle: 'Teacher Answer Key',
  page2KeyBadge: 'Page 2 · Key',
  stepsLabel: 'Steps:',
  strategyLabel: 'Strategy:',
  clueLabel: 'Math Clue:',
  standardLabel: 'Standard',
  languageLabel: 'Language:',
  languageValueLabel: 'English',
  themeLabel: 'Theme:',
  levelLabel: 'Level:',
  verifiedNotesTitle: 'Verified Answers & Strategy Notes',
  wordProblemsHeading: 'Word Problems',
  builtInClassroomTheme: 'Built-In Classroom',
  defaultDirections:
    'Read each problem carefully, highlight key numbers, and show your steps in the workspace.',
  setPrefix: 'Set #',
  themeLabels: {
    space: 'Space',
    sports: 'Sports',
    cooking: 'Cooking',
    animals: 'Animals',
    nature: 'Nature',
    makerspace: 'Makerspace',
    school: 'School',
  },
  readingLevelLabels: {
    standard: 'Standard',
    ell: 'ELL Friendly',
    challenge: 'Challenge',
  },
  totalQuestion: 'Total: ?',
  totalDegreesQuestion: 'Total: ?°',
  totalCentsQuestion: 'Total: ?¢',
  showYourThinking: 'Show your thinking:',
  groupA: 'Group A',
  groupB: 'Group B',
  landing: 'Landing',
  start: 'Start',
  base: 'Base',
  multiplesOf: 'Multiples of',
  hundreds: 'Hundreds',
  tens: 'Tens',
  ones: 'Ones',
  max: 'Max:',
  key: 'Key:',
  parts: 'parts',
  model: 'Model:',
  dimensions: 'Dimensions:',
  beakerA: 'Beaker A',
  beakerB: 'Beaker B',
  scaleA: 'Scale A',
  scaleB: 'Scale B',
  rowsCols: 'Rows × Cols:',
  equation: 'Equation:',
  rectA: 'Rect A',
  rectB: 'Rect B',
  unknown: 'Unknown',
  sqUnits: 'sq units',
  cubicUnits: 'cubic units',
  remainder: 'Remainder',
  quotient: 'Quotient',
  countLabel: 'Count:',
  lengthLabel: 'Length:',
  timeLabel: 'Time:',
  totalLabel: 'Total:',
  skipCountLabel: 'Skip-count:',
  commonLabel: 'Common:',
  skipCountRule: 'Skip-count rule:',
  factorPairs: 'Factor pairs (rows × cols):',
  allFactors: 'All factors:',
  primeLabel: 'Prime',
  compositeLabel: 'Composite',
  commonDenominatorModel: 'Common-denominator model',
  showOnGridAndWrite: 'Show on grid and write:',
  perimeterLabel: 'Perimeter',
  areaLabel: 'Area',
  symbolWord: 'symbol',
  stepWord: 'step',
  andWord: 'and',
  isWord: 'is',
  gradeLabel: (grade) => (grade === 0 ? 'Kindergarten' : `Grade ${grade}`),
};

const UI_STRINGS_ES: WorksheetUiStrings = {
  nameLabel: 'Nombre:',
  dateLabel: 'Fecha:',
  directionsLabel: 'Instrucciones:',
  mathWordsLabel: 'Palabras matemáticas',
  mathWordsBannerLabel: 'PALABRAS MATEMÁTICAS',
  answerLabel: 'Respuesta:',
  workSpaceAnswerLabel: 'Espacio de trabajo / Respuesta:',
  teacherKeyTitle: 'Clave de respuestas para docentes',
  page2KeyBadge: 'Página 2 · Clave',
  stepsLabel: 'Pasos:',
  strategyLabel: 'Estrategia:',
  clueLabel: 'Pista matemática:',
  standardLabel: 'Estándar',
  languageLabel: 'Idioma:',
  languageValueLabel: 'Español',
  themeLabel: 'Tema:',
  levelLabel: 'Nivel:',
  verifiedNotesTitle: 'Respuestas verificadas y estrategias',
  wordProblemsHeading: 'Problemas matemáticos',
  builtInClassroomTheme: 'Aula integrada',
  defaultDirections:
    'Lee cada problema con atención, identifica los números clave y muestra tus pasos en el espacio de trabajo.',
  setPrefix: 'Conjunto #',
  themeLabels: {
    space: 'Espacio',
    sports: 'Deportes',
    cooking: 'Cocina',
    animals: 'Animales',
    nature: 'Naturaleza',
    makerspace: 'Taller',
    school: 'Escuela',
  },
  readingLevelLabels: {
    standard: 'Estándar',
    ell: 'Apoyo ELL',
    challenge: 'Desafío',
  },
  totalQuestion: 'Total: ?',
  totalDegreesQuestion: 'Total: ?°',
  totalCentsQuestion: 'Total: ?¢',
  showYourThinking: 'Muestra tu razonamiento:',
  groupA: 'Grupo A',
  groupB: 'Grupo B',
  landing: 'Llegada',
  start: 'Inicio',
  base: 'Base',
  multiplesOf: 'Múltiplos de',
  hundreds: 'Centenas',
  tens: 'Decenas',
  ones: 'Unidades',
  max: 'Máx:',
  key: 'Clave:',
  parts: 'partes',
  model: 'Modelo:',
  dimensions: 'Dimensiones:',
  beakerA: 'Vaso A',
  beakerB: 'Vaso B',
  scaleA: 'Balanza A',
  scaleB: 'Balanza B',
  rowsCols: 'Filas × Cols:',
  equation: 'Ecuación:',
  rectA: 'Rect A',
  rectB: 'Rect B',
  unknown: 'Desconocido',
  sqUnits: 'unid. cuad.',
  cubicUnits: 'unid. cúb.',
  remainder: 'Residuo',
  quotient: 'Cociente',
  countLabel: 'Conteo:',
  lengthLabel: 'Longitud:',
  timeLabel: 'Hora:',
  totalLabel: 'Total:',
  skipCountLabel: 'Conteo de salto:',
  commonLabel: 'Común:',
  skipCountRule: 'Regla de salto:',
  factorPairs: 'Pares de factores (filas × cols):',
  allFactors: 'Todos los factores:',
  primeLabel: 'Primo',
  compositeLabel: 'Compuesto',
  commonDenominatorModel: 'Modelo de denominador común',
  showOnGridAndWrite: 'Muestra en la cuadrícula y escribe:',
  perimeterLabel: 'Perímetro',
  areaLabel: 'Área',
  symbolWord: 'símbolo',
  stepWord: 'paso',
  andWord: 'y',
  isWord: 'es',
  gradeLabel: (grade) => (grade === 0 ? 'Kindergarten' : `Grado ${grade}`),
};

export function getWorksheetUiStrings(lang: SupportedLanguage): WorksheetUiStrings {
  return lang === 'es' ? UI_STRINGS_ES : UI_STRINGS_EN;
}

const STOPWORDS = new Set([
  'in', 'of', 'on', 'at', 'to', 'for', 'by', 'with', 'from', 'into', 'out', 'more', 'less',
  'fewer', 'each', 'equal', 'same', 'times', 'and', 'or', 'the', 'a', 'an', 'is', 'are',
  'was', 'were', 'has', 'have', 'had', 'that', 'this', 'than', 'up', 'down', 'left', 'right',
  'long', 'wide', 'tall', 'high', 'deep', 'away', 'over', 'per', 'all', 'total', 'altogether',
  'combined', 'between', 'what', 'which', 'how', 'many', 'much', 'still', 'now', 'make', 'makes',
  'en', 'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'con', 'por',
  'para', 'cada', 'más', 'mas', 'menos', 'igual', 'iguales', 'veces', 'y', 'o', 'es', 'son',
  'tiene', 'tienen', 'hay', 'entre', 'que', 'largo', 'ancho', 'alto', 'hacia', 'arriba',
  'abajo', 'izquierda', 'derecha', 'cuántos', 'cuántas', 'cuantos', 'cuantas', 'todo', 'todos',
  'juntos', 'juntas', 'si', 'al', 'su', 'sus',
]);

const MATH_AND_UNIT_WORDS = new Set([
  'unit', 'units', 'unidad', 'unidades', 'square', 'cuadrada', 'cuadradas', 'cubic',
  'cúbica', 'cúbicas', 'cubica', 'cubicas', 'part', 'parts', 'parte', 'partes', 'share',
  'shares', 'step', 'steps', 'paso', 'pasos', 'jump', 'jumps', 'salto', 'saltos', 'minute',
  'minutes', 'minuto', 'minutos', 'hour', 'hours', 'hora', 'horas', 'second', 'seconds',
  'segundo', 'segundos', 'degree', 'degrees', 'grado', 'grados', 'percent', 'ciento',
  'hundred', 'hundreds', 'ten', 'tens', 'one', 'ones', 'centena', 'centenas', 'decena',
  'decenas', 'tenth', 'tenths', 'hundredth', 'hundredths', 'thousandth', 'thousandths',
  'décimo', 'décimos', 'centésimo', 'centésimos', 'milésimo', 'milésimos',
  'inch', 'inches', 'pulgada', 'pulgadas', 'centimeter', 'centimeters', 'centímetro',
  'centímetros', 'centimetro', 'centimetros', 'meter', 'meters', 'metro', 'metros',
  'kilometer', 'kilometers', 'kilómetro', 'kilómetros', 'liter', 'liters', 'litro', 'litros',
  'gram', 'grams', 'gramo', 'gramos', 'kilogram', 'kilograms', 'kilogramo', 'kilogramos',
  'cm', 'mm', 'km', 'm', 'kg', 'g', 'ml', 'l', 'ft', 'yd', 'mi', 'lb', 'oz', 'gal', 'qt', 'pt',
  'cent', 'cents', 'centavo', 'centavos', 'dollar', 'dollars', 'dólar', 'dólares',
  'symbol', 'symbols', 'símbolo', 'símbolos', 'simbolo', 'simbolos',
  'cube', 'cubes', 'cubo', 'cubos', 'block', 'blocks', 'bloque', 'bloques', 'scoop', 'scoops',
  'cucharada', 'cucharadas', 'tile', 'tiles', 'ficha', 'fichas',
  'side', 'sides', 'lado', 'lados', 'corner', 'corners', 'esquina', 'esquinas',
  'angle', 'angles', 'ángulo', 'ángulos', 'angulo', 'angulos', 'number', 'numbers', 'número', 'números',
]);

const CONTAINER_WORDS = new Set([
  'box', 'boxes', 'bag', 'bags', 'crate', 'crates', 'pack', 'packs', 'packet', 'packets',
  'jar', 'jars', 'tray', 'trays', 'basket', 'baskets', 'bin', 'bins', 'plate', 'plates',
  'sheet', 'sheets', 'team', 'teams', 'shelf', 'shelves', 'group', 'groups', 'row', 'rows',
  'column', 'columns', 'rack', 'racks', 'case', 'cases', 'container', 'containers', 'nest',
  'nests', 'bowl', 'bowls', 'bucket', 'buckets', 'bus', 'buses', 'car', 'cars', 'table', 'tables',
  'caja', 'cajas', 'bolsa', 'bolsas', 'paquete', 'paquetes', 'frasco', 'frascos', 'bandeja',
  'bandejas', 'canasta', 'canastas', 'cesta', 'cestas', 'plato', 'platos', 'hoja', 'hojas',
  'equipo', 'equipos', 'estante', 'estantes', 'grupo', 'grupos', 'fila', 'filas', 'columna',
  'columnas', 'nido', 'nidos', 'tazón', 'tazones', 'cubeta', 'cubetas', 'mesa', 'mesas',
]);

const TRAILING_MODIFIER_WORDS = new Set([
  'per', 'in', 'on', 'at', 'to', 'of', 'for', 'with', 'from', 'by', 'and', 'or', 'is', 'are',
  'were', 'was', 'that', 'which', 'left', 'over', 'more', 'each', 'equally', 'into', 'out',
  'en', 'de', 'del', 'con', 'por', 'para', 'y', 'o', 'es', 'son', 'que', 'cada', 'entre',
  'iguales', 'al', 'sin', 'sobre', 'como',
]);

export function sanitizeWinAnsiLabel(raw: string, maxLen = 22): string {
  const cleaned = raw
    .replace(/<[^>]*>/g, ' ')
    .normalize('NFC')
    .replaceAll('÷', '/')
    .replaceAll('×', 'x')
    .replaceAll('−', '-')
    .replaceAll('—', '-')
    .replaceAll('–', '-')
    .replaceAll('’', "'")
    .replaceAll('‘', "'")
    .replaceAll('“', '"')
    .replaceAll('”', '"')
    .replaceAll('→', '->')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[,.;:!?'"()[\]\s]+|[,.;:!?'"()[\]\s]+$/g, '')
    .trim();

  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace >= Math.floor(maxLen * 0.55)) {
    return sliced.slice(0, lastSpace).trimEnd();
  }
  return sliced;
}

function cleanNounPhrase(rawPhrase: string): string | undefined {
  const words = rawPhrase
    .replace(/<[^>]*>/g, ' ')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  while (words.length > 0 && STOPWORDS.has(words[0].toLowerCase())) {
    words.shift();
  }
  while (
    words.length > 0 &&
    (STOPWORDS.has(words[words.length - 1].toLowerCase()) ||
      TRAILING_MODIFIER_WORDS.has(words[words.length - 1].toLowerCase()))
  ) {
    words.pop();
  }
  if (words.length === 0) return undefined;

  // Drop trailing math/unit descriptors if a preceding concrete noun remains
  while (words.length > 1 && MATH_AND_UNIT_WORDS.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }

  const joined = words.slice(0, 2).join(' ');
  const lower = joined.toLowerCase();
  if (words.every((w) => STOPWORDS.has(w.toLowerCase()) || MATH_AND_UNIT_WORDS.has(w.toLowerCase()))) {
    return undefined;
  }
  if (lower.length < 2) return undefined;
  const safe = sanitizeWinAnsiLabel(joined, 22);
  return safe || undefined;
}

function extractUnitWordFromPrompt(text: string, lang: SupportedLanguage): string | undefined {
  const unitChecks: Array<{ regex: RegExp; en: string; es: string }> = [
    { regex: /\b(?:cubos?|cubes?)\b/i, en: 'cubes', es: 'cubos' },
    { regex: /\b(?:bloques?|blocks?)\b/i, en: 'blocks', es: 'bloques' },
    { regex: /\b(?:cucharadas?|scoops?)\b/i, en: 'scoops', es: 'cucharadas' },
    { regex: /\b(?:fichas?|tiles?)\b/i, en: 'tiles', es: 'fichas' },
    { regex: /\b(?:estudiantes?|students?)\b/i, en: 'students', es: 'estudiantes' },
    { regex: /\b(?:votos?|votes?)\b/i, en: 'votes', es: 'votos' },
    { regex: /\b(?:mascotas?|pets?)\b/i, en: 'pets', es: 'mascotas' },
  ];
  for (const check of unitChecks) {
    if (check.regex.test(text)) {
      return lang === 'es' ? check.es : check.en;
    }
  }
  return undefined;
}

export function deriveRemixedDiagramLabels(opts: {
  basePrompt: string;
  activePrompt: string;
  theme?: string;
  language: SupportedLanguage;
  standard?: string;
}): RemixedDiagramLabels {
  const lang = opts.language;
  const ui = getWorksheetUiStrings(lang);
  const groupLabels: [string, string] = [ui.groupA, ui.groupB];

  const cleanActive = opts.activePrompt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanBase = opts.basePrompt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const isRemixed = cleanActive.length > 0 && cleanActive !== cleanBase;

  if (!isRemixed && lang === 'en') {
    return { groupLabels };
  }

  const out: RemixedDiagramLabels = { groupLabels };
  const source = cleanActive || cleanBase;

  // 1. Extract graph title, category labels & symbol scale label when present in graph-style prompts
  const graphTitleMatch = source.match(
    /(?:(?:1:1\s+)?(?:Picture|Bar)\s+(?:graph|chart)|(?:Gr[aá]fica|Grafica)\s+de\s+(?:dibujos|barras))\s*[—-]\s*([^(.:]+)/i
  );
  if (graphTitleMatch) {
    const titleCandidate = sanitizeWinAnsiLabel(translateDiagramLabel(graphTitleMatch[1], lang), 22);
    if (titleCandidate) {
      out.graphTitle = titleCandidate;
    }
  }

  const catMatches: string[] = [];
  for (const m of source.matchAll(
    /(?:^|[(,;])\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 '-]{0,28}?):\s*(\d+)\s*(?:symbols?|símbolos?|simbolos?|steps?|pasos?)?/gi
  )) {
    const label = sanitizeWinAnsiLabel(m[1], 22);
    if (label && !/^(?:each|cada|key|clave|picture|gráfica|grafica)/i.test(label)) {
      catMatches.push(translateDiagramLabel(label, lang));
    }
  }
  if (catMatches.length > 0) {
    out.categoryLabels = catMatches.slice(0, 8);
  }

  const symbolScaleMatch = source.match(
    /(?:Each symbol|Cada símbolo|Cada simbolo|1 symbol|1 símbolo|1 simbolo)\s*=\s*\d+\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{1,28})/i
  );
  if (symbolScaleMatch) {
    const cleanedSymbol = cleanNounPhrase(symbolScaleMatch[1]);
    if (cleanedSymbol) {
      out.symbolLabel = sanitizeWinAnsiLabel(translateDiagramLabel(cleanedSymbol, lang), 22);
    }
  }

  // 2. Extract Group A / Group B names if prompt explicitly compares two named items
  const twoGroupMatch = source.match(
    /(?:Group A|Grupo A)\s+(?:has|tiene)\s+\d+\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+?)\s+(?:and|y)\s+(?:Group B|Grupo B)\s+(?:has|tiene)\s+\d+\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+?)(?:[.?]|$)/i
  );
  if (twoGroupMatch) {
    const itemA = cleanNounPhrase(twoGroupMatch[1]);
    const itemB = cleanNounPhrase(twoGroupMatch[2]);
    if (itemA && itemB && itemA.toLowerCase() !== itemB.toLowerCase()) {
      out.groupLabels = [
        sanitizeWinAnsiLabel(`${ui.groupA}: ${itemA}`, 22),
        sanitizeWinAnsiLabel(`${ui.groupB}: ${itemB}`, 22),
      ];
    }
  }

  // 3. Extract counted item & container noun phrases following numeric quantities
  const itemCandidates: string[] = [];
  const containerCandidates: string[] = [];
  for (const m of source.matchAll(
    /(?<![\d.,])\d+(?:,\d{3})*(?:\.\d+)?\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+){0,2})/g
  )) {
    const phrase = cleanNounPhrase(m[1]);
    if (!phrase) continue;
    const firstWord = phrase.split(/\s+/)[0].toLowerCase();
    const lastWord = phrase.split(/\s+/).pop()!.toLowerCase();
    if (CONTAINER_WORDS.has(firstWord) || CONTAINER_WORDS.has(lastWord)) {
      if (!containerCandidates.includes(phrase)) containerCandidates.push(phrase);
    } else if (!itemCandidates.includes(phrase)) {
      itemCandidates.push(phrase);
    }
  }

  if (itemCandidates.length > 0) {
    out.itemLabel = sanitizeWinAnsiLabel(itemCandidates[0], 22);
    if (!out.symbolLabel) {
      out.symbolLabel = out.itemLabel;
    }
  } else if (containerCandidates.length > 0) {
    out.itemLabel = sanitizeWinAnsiLabel(containerCandidates[0], 22);
  }
  if (containerCandidates.length > 0) {
    out.containerLabel = sanitizeWinAnsiLabel(containerCandidates[0], 22);
  }

  // 4. Extract position subject/anchor labels and measurement objectLabel
  const posMatch =
    source.match(
      /where\s+(?:the\s+)?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)\s+is\s+compared\s+to\s+(?:the\s+)?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)(?:\?|\.|$)/i
    ) ??
    source.match(
      /d[oó]nde\s+est[aá]\s+(?:el\s+|la\s+)?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)\s+(?:respecto\s+a|comparado\s+con|frente\s+a|junto\s+a)\s+(?:el\s+|la\s+)?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)(?:\?|\.|$)/i
    );
  if (posMatch) {
    const subj = cleanNounPhrase(posMatch[1]) ?? sanitizeWinAnsiLabel(posMatch[1], 22);
    const anch = cleanNounPhrase(posMatch[2]) ?? sanitizeWinAnsiLabel(posMatch[2], 22);
    if (subj) out.subjectLabel = sanitizeWinAnsiLabel(translateDiagramLabel(subj, lang), 22);
    if (anch) out.anchorLabel = sanitizeWinAnsiLabel(translateDiagramLabel(anch, lang), 22);
  }

  const objMatch =
    source.match(
      /(?:Line up|Measure)\s+(?:the\s+)?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)\s+(?:at\s+0|starting\s+at|on\s+the)/i
    ) ??
    source.match(
      /^(?:A|An)\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)\s+starts\s+at/i
    ) ??
    source.match(
      /(?:Alinea|Mide)\s+(?:el\s+|la\s+)?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)\s+(?:en\s+0|empezando\s+en|en\s+la\s+regla)/i
    ) ??
    source.match(
      /^(?:Un|Una|El|La)\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ '-]{2,24}?)\s+(?:empieza|comienza)\s+en/i
    );
  if (objMatch) {
    const obj = cleanNounPhrase(objMatch[1]) ?? sanitizeWinAnsiLabel(objMatch[1], 22);
    if (obj) {
      out.objectLabel = sanitizeWinAnsiLabel(translateDiagramLabel(obj, lang), 22);
    }
  } else if (out.itemLabel) {
    out.objectLabel = out.itemLabel;
  }

  const unitWord = extractUnitWordFromPrompt(source, lang);
  if (unitWord) {
    out.unitWord = unitWord;
  }

  return out;
}
