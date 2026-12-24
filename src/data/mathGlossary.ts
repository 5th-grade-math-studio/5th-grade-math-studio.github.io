import type { GradeId } from './curriculum.ts';

export interface GlossaryUnitRef {
  grade: GradeId;
  unitNumber: number;
  studioPath: string;
}

export interface MathGlossaryEntry {
  id: string;
  termEn: string;
  termEs: string;
  defEn: string;
  defEs: string;
  example: string;
  roleClass: 'role-slate' | 'role-amber' | 'role-emerald' | 'role-rose' | 'role-indigo';
  unitRefs: GlossaryUnitRef[];
}

export interface GlossaryFilterOptions {
  grade?: GradeId | 'all';
  unitNumber?: number | 'all';
  query?: string;
}

export function normalizeGlossaryText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterGlossaryEntries(
  entries: readonly MathGlossaryEntry[],
  options: GlossaryFilterOptions = {}
): MathGlossaryEntry[] {
  const grade = options.grade ?? 'all';
  const unitNumber = options.unitNumber ?? 'all';
  const normalizedQuery = normalizeGlossaryText(options.query ?? '');

  return entries.filter((entry) => {
    if (grade !== 'all') {
      const matchesGradeAndUnit = entry.unitRefs.some(
        (ref) => ref.grade === grade && (unitNumber === 'all' || ref.unitNumber === unitNumber)
      );
      if (!matchesGradeAndUnit) return false;
    } else if (unitNumber !== 'all') {
      const matchesUnit = entry.unitRefs.some((ref) => ref.unitNumber === unitNumber);
      if (!matchesUnit) return false;
    }

    if (!normalizedQuery) return true;

    const searchableFields = [
      entry.termEn,
      entry.termEs,
      entry.defEn,
      entry.defEs,
      entry.example,
    ];
    return searchableFields.some((field) => normalizeGlossaryText(field).includes(normalizedQuery));
  });
}

export const MATH_GLOSSARY_ENTRIES: MathGlossaryEntry[] = [
  // --- Multiplication, Equal Groups, Area & Operations ---
  {
    id: 'equal-groups',
    termEn: 'Equal Groups',
    termEs: 'Grupos iguales',
    defEn: 'Groups that each have the exact same number of objects.',
    defEs: 'Grupos que tienen exactamente la misma cantidad de objetos cada uno.',
    example: '4 bags of 5 apples = 20 apples (4 × 5 = 20)',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/equal-groups' },
      { grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' },
    ],
  },
  {
    id: 'array',
    termEn: 'Array',
    termEs: 'Matriz (arreglo rectangular)',
    defEn: 'Objects arranged in equal rows and equal columns.',
    defEs: 'Objetos organizados en filas iguales y columnas iguales.',
    example: '3 rows of 6 tiles = 18 tiles (3 × 6 = 18)',
    roleClass: 'role-amber',
    unitRefs: [
      { grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/equal-groups' },
      { grade: 3, unitNumber: 2, studioPath: '/g3/unit-2/area-multiplication' },
      { grade: 4, unitNumber: 1, studioPath: '/g4/unit-1/factors-multiples' },
    ],
  },
  {
    id: 'factor',
    termEn: 'Factor',
    termEs: 'Factor',
    defEn: 'A number that is multiplied by another number to find a product.',
    defEs: 'Un número que se multiplica por otro número para encontrar un producto.',
    example: 'In 6 × 7 = 42, both 6 and 7 are factors.',
    roleClass: 'role-amber',
    unitRefs: [
      { grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/equal-groups' },
      { grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' },
      { grade: 4, unitNumber: 1, studioPath: '/g4/unit-1/factors-multiples' },
    ],
  },
  {
    id: 'product',
    termEn: 'Product',
    termEs: 'Producto',
    defEn: 'The result you get when you multiply two or more numbers.',
    defEs: 'El resultado que obtienes al multiplicar dos o más números.',
    example: 'In 8 × 4 = 32, the product is 32.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/equal-groups' },
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/unit-4/multiply' },
    ],
  },
  {
    id: 'scaled-picture-graph',
    termEn: 'Scaled Picture Graph',
    termEs: 'Gráfica de dibujos con escala',
    defEn: 'A graph where each picture or symbol stands for more than 1 item.',
    defEs: 'Una gráfica donde cada dibujo o símbolo representa más de 1 elemento.',
    example: 'If 1 star = 5 books, then 4 stars = 20 books.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/scaled-graphs' }],
  },
  {
    id: 'scaled-bar-graph',
    termEn: 'Scaled Bar Graph',
    termEs: 'Gráfica de barras con escala',
    defEn: 'A bar graph whose number axis counts by equal steps such as 2, 5, or 10.',
    defEs: 'Una gráfica de barras cuyo eje numérico cuenta en saltos iguales como 2, 5 o 10.',
    example: 'Axis ticks labeled 0, 10, 20, 30 use a scale of 10.',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/scaled-graphs' }],
  },
  {
    id: 'area',
    termEn: 'Area',
    termEs: 'Área',
    defEn: 'The amount of flat surface inside a 2D shape, measured in square units.',
    defEs: 'La cantidad de superficie plana dentro de una figura 2D, medida en unidades cuadradas.',
    example: 'A 4 cm by 6 cm rectangle has an area of 24 sq cm.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 2, studioPath: '/g3/unit-2/area-multiplication' },
      { grade: 3, unitNumber: 7, studioPath: '/g3/unit-7/shapes-perimeter' },
      { grade: 5, unitNumber: 3, studioPath: '/unit-3/fraction-ops' },
    ],
  },
  {
    id: 'square-unit',
    termEn: 'Square Unit',
    termEs: 'Unidad cuadrada',
    defEn: 'A square with side length 1 unit used to measure area without gaps or overlaps.',
    defEs: 'Un cuadrado con lado de longitud 1 unidad que se usa para medir el área sin espacios ni superposiciones.',
    example: '12 unit squares cover a 3 × 4 rectangle (12 sq units).',
    roleClass: 'role-slate',
    unitRefs: [{ grade: 3, unitNumber: 2, studioPath: '/g3/unit-2/area-multiplication' }],
  },
  {
    id: 'distributive-property',
    termEn: 'Distributive Property',
    termEs: 'Propiedad distributiva',
    defEn: 'Splitting a multiplication problem into two smaller rectangles and adding their products.',
    defEs: 'Dividir una multiplicación en dos rectángulos más pequeños y sumar sus productos.',
    example: '6 × 14 = (6 × 10) + (6 × 4) = 60 + 24 = 84',
    roleClass: 'role-indigo',
    unitRefs: [
      { grade: 3, unitNumber: 2, studioPath: '/g3/unit-2/area-multiplication' },
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/unit-4/multiply' },
    ],
  },

  // --- Place Value, Addition, Subtraction & Rounding ---
  {
    id: 'place-value',
    termEn: 'Place Value',
    termEs: 'Valor posicional',
    defEn: 'The value a digit has because of its position in a number.',
    defEs: 'El valor que tiene un dígito según su posición dentro de un número.',
    example: 'In 4,582, the digit 5 is in the hundreds place, so its value is 500.',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 3, unitNumber: 3, studioPath: '/g3/unit-3/add-sub-1000' },
      { grade: 4, unitNumber: 4, studioPath: '/g4/unit-4/place-value-decimals' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/place-value' },
    ],
  },
  {
    id: 'rounding',
    termEn: 'Rounding',
    termEs: 'Redondeo',
    defEn: 'Replacing a number with the nearest friendly value on a number line, such as the nearest 10, 100, or tenth.',
    defEs: 'Reemplazar un número por el valor cercano más fácil en la recta numérica, como la decena, centena o décima más cercana.',
    example: '368 rounds to 370 (nearest 10) and 400 (nearest 100).',
    roleClass: 'role-indigo',
    unitRefs: [
      { grade: 3, unitNumber: 3, studioPath: '/g3/unit-3/add-sub-1000' },
      { grade: 4, unitNumber: 4, studioPath: '/g4/unit-4/place-value-decimals' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/place-value' },
    ],
  },
  {
    id: 'regrouping',
    termEn: 'Regrouping',
    termEs: 'Reagrupación',
    defEn: 'Trading 10 of a smaller place value for 1 of the next larger place (carrying) or 1 larger unit for 10 smaller units (borrowing).',
    defEs: 'Cambiar 10 de un valor menor por 1 del siguiente valor mayor (llevar) o 1 unidad mayor por 10 menores (pedir prestado).',
    example: 'In 405 − 168, regroup 4 hundreds into 3 hundreds and 10 tens.',
    roleClass: 'role-rose',
    unitRefs: [
      { grade: 3, unitNumber: 3, studioPath: '/g3/unit-3/add-sub-1000' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/add-subtract' },
    ],
  },
  {
    id: 'sum',
    termEn: 'Sum',
    termEs: 'Suma (total)',
    defEn: 'The total amount when two or more numbers are added together.',
    defEs: 'La cantidad total cuando se suman dos o más números.',
    example: '245 + 138 = 383, so the sum is 383.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 3, studioPath: '/g3/unit-3/add-sub-1000' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/add-subtract' },
    ],
  },
  {
    id: 'difference',
    termEn: 'Difference',
    termEs: 'Diferencia',
    defEn: 'The amount left or the distance between two numbers when you subtract.',
    defEs: 'La cantidad que queda o la distancia entre dos números cuando restas.',
    example: '500 − 268 = 232, so the difference is 232.',
    roleClass: 'role-rose',
    unitRefs: [
      { grade: 3, unitNumber: 3, studioPath: '/g3/unit-3/add-sub-1000' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/add-subtract' },
    ],
  },

  // --- Division, Fact Families & Multi-Digit Operations ---
  {
    id: 'dividend',
    termEn: 'Dividend',
    termEs: 'Dividendo',
    defEn: 'The total amount being shared or split into equal groups in a division problem.',
    defEs: 'La cantidad total que se reparte o divide en grupos iguales en una división.',
    example: 'In 768 ÷ 24 = 32, the dividend is 768.',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' },
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/division' },
    ],
  },
  {
    id: 'divisor',
    termEn: 'Divisor',
    termEs: 'Divisor',
    defEn: 'The number you divide by—either how many equal groups or the size of each group.',
    defEs: 'El número entre el cual divides: la cantidad de grupos iguales o el tamaño de cada grupo.',
    example: 'In 768 ÷ 24 = 32, the divisor is 24.',
    roleClass: 'role-amber',
    unitRefs: [
      { grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' },
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/division' },
      { grade: 5, unitNumber: 6, studioPath: '/decimals/divide' },
    ],
  },
  {
    id: 'quotient',
    termEn: 'Quotient',
    termEs: 'Cociente',
    defEn: 'The answer to a division problem.',
    defEs: 'El resultado de una división.',
    example: 'In 768 ÷ 24 = 32, the quotient is 32.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' },
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 2, studioPath: '/unit-2/fractions-division' },
      { grade: 5, unitNumber: 4, studioPath: '/division' },
      { grade: 5, unitNumber: 6, studioPath: '/decimals/divide' },
    ],
  },
  {
    id: 'fact-family',
    termEn: 'Fact Family',
    termEs: 'Familia de operaciones',
    defEn: 'A set of related multiplication and division equations made from the same three numbers.',
    defEs: 'Un conjunto de ecuaciones relacionadas de multiplicación y división formadas con los mismos tres números.',
    example: '3 × 8 = 24, 8 × 3 = 24, 24 ÷ 3 = 8, 24 ÷ 8 = 3',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' }],
  },
  {
    id: 'remainder',
    termEn: 'Remainder',
    termEs: 'Residuo (resto)',
    defEn: 'The amount left over when a dividend does not divide evenly.',
    defEs: 'La cantidad que sobra cuando el dividendo no se divide en partes enteras exactas.',
    example: '26 ÷ 4 = 6 R 2 (or 6 2/4)',
    roleClass: 'role-indigo',
    unitRefs: [
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/division' },
    ],
  },
  {
    id: 'partial-products',
    termEn: 'Partial Products',
    termEs: 'Productos parciales',
    defEn: 'The smaller products found by multiplying each place-value part before adding them together.',
    defEs: 'Los productos más pequeños que se obtienen al multiplicar cada parte del valor posicional antes de sumarlos.',
    example: '24 × 13 = (20×10) + (4×10) + (20×3) + (4×3) = 200 + 40 + 60 + 12 = 312',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/unit-4/multiply' },
    ],
  },
  {
    id: 'partial-quotients',
    termEn: 'Partial Quotients',
    termEs: 'Cocientes parciales',
    defEn: 'Friendly chunks subtracted from the dividend step by step to build the full quotient.',
    defEs: 'Partes fáciles que se restan del dividendo paso a paso para formar el cociente completo.',
    example: 'To solve 156 ÷ 12, subtract 10 × 12 = 120, then 3 × 12 = 36, so 10 + 3 = 13.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 4, unitNumber: 6, studioPath: '/g4/unit-6/multi-digit-ops' },
      { grade: 5, unitNumber: 4, studioPath: '/division' },
    ],
  },

  // --- Fractions (Grades 3, 4, 5) ---
  {
    id: 'fraction',
    termEn: 'Fraction',
    termEs: 'Fracción',
    defEn: 'A number that names equal parts of a whole or a point between whole numbers.',
    defEs: 'Un número que nombra partes iguales de un entero o un punto entre números enteros.',
    example: '3/4 means 3 equal parts out of 4 equal parts in 1 whole.',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 3, unitNumber: 5, studioPath: '/g3/unit-5/fractions-number-line' },
      { grade: 4, unitNumber: 2, studioPath: '/g4/unit-2/fraction-equivalence' },
      { grade: 5, unitNumber: 2, studioPath: '/unit-2/fractions-division' },
    ],
  },
  {
    id: 'unit-fraction',
    termEn: 'Unit Fraction',
    termEs: 'Fracción unitaria',
    defEn: 'A fraction with a numerator of 1, representing one equal piece of a whole.',
    defEs: 'Una fracción con numerador igual a 1, que representa una parte igual de un entero.',
    example: '1/2, 1/3, 1/4, and 1/8 are unit fractions.',
    roleClass: 'role-amber',
    unitRefs: [
      { grade: 3, unitNumber: 5, studioPath: '/g3/unit-5/fractions-number-line' },
      { grade: 4, unitNumber: 3, studioPath: '/g4/unit-3/fraction-operations' },
      { grade: 5, unitNumber: 3, studioPath: '/unit-3/fraction-ops' },
    ],
  },
  {
    id: 'numerator',
    termEn: 'Numerator',
    termEs: 'Numerador',
    defEn: 'The top number of a fraction; it counts how many equal parts are shaded or selected.',
    defEs: 'El número de arriba de una fracción; cuenta cuántas partes iguales están sombreadas o seleccionadas.',
    example: 'In 3/5, the numerator is 3.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 5, studioPath: '/g3/unit-5/fractions-number-line' },
      { grade: 4, unitNumber: 2, studioPath: '/g4/unit-2/fraction-equivalence' },
      { grade: 4, unitNumber: 3, studioPath: '/g4/unit-3/fraction-operations' },
    ],
  },
  {
    id: 'denominator',
    termEn: 'Denominator',
    termEs: 'Denominador',
    defEn: 'The bottom number of a fraction; it tells how many equal parts make 1 whole.',
    defEs: 'El número de abajo de una fracción; indica cuántas partes iguales forman 1 entero.',
    example: 'In 3/5, the denominator is 5.',
    roleClass: 'role-amber',
    unitRefs: [
      { grade: 3, unitNumber: 5, studioPath: '/g3/unit-5/fractions-number-line' },
      { grade: 4, unitNumber: 2, studioPath: '/g4/unit-2/fraction-equivalence' },
      { grade: 5, unitNumber: 6, studioPath: '/unit-6/unlike-fractions' },
    ],
  },
  {
    id: 'equivalent-fractions',
    termEn: 'Equivalent Fractions',
    termEs: 'Fracciones equivalentes',
    defEn: 'Fractions that use different numbers to name the exact same value or point on a number line.',
    defEs: 'Fracciones que usan números diferentes para nombrar exactamente el mismo valor o punto en la recta numérica.',
    example: '1/2 = 2/4 = 4/8',
    roleClass: 'role-indigo',
    unitRefs: [
      { grade: 3, unitNumber: 5, studioPath: '/g3/unit-5/fractions-number-line' },
      { grade: 4, unitNumber: 2, studioPath: '/g4/unit-2/fraction-equivalence' },
      { grade: 5, unitNumber: 6, studioPath: '/unit-6/unlike-fractions' },
    ],
  },
  {
    id: 'benchmark-fraction',
    termEn: 'Benchmark Fraction',
    termEs: 'Fracción de referencia',
    defEn: 'A familiar fraction like 0, 1/2, or 1 used to estimate and compare other fractions.',
    defEs: 'Una fracción conocida como 0, 1/2 o 1 que se usa para estimar y comparar otras fracciones.',
    example: 'Compare 3/8 and 5/6 using 1/2: 3/8 < 1/2 < 5/6.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 4, unitNumber: 2, studioPath: '/g4/unit-2/fraction-equivalence' }],
  },
  {
    id: 'mixed-number',
    termEn: 'Mixed Number',
    termEs: 'Número mixto',
    defEn: 'A number written with a whole number part and a fraction part together.',
    defEs: 'Un número escrito con una parte entera y una parte fraccionaria juntas.',
    example: '7 ÷ 4 = 7/4 = 1 3/4',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 4, unitNumber: 3, studioPath: '/g4/unit-3/fraction-operations' },
      { grade: 5, unitNumber: 2, studioPath: '/unit-2/fractions-division' },
      { grade: 5, unitNumber: 6, studioPath: '/unit-6/unlike-fractions' },
    ],
  },
  {
    id: 'like-denominators',
    termEn: 'Like Denominators',
    termEs: 'Denominadores iguales',
    defEn: 'Fractions that have the same bottom number, meaning the whole is cut into the same-size pieces.',
    defEs: 'Fracciones que tienen el mismo número abajo, lo que significa que el entero está dividido en partes del mismo tamaño.',
    example: '2/6 + 3/6 = 5/6',
    roleClass: 'role-slate',
    unitRefs: [{ grade: 4, unitNumber: 3, studioPath: '/g4/unit-3/fraction-operations' }],
  },
  {
    id: 'common-denominator',
    termEn: 'Common Denominator',
    termEs: 'Denominador común',
    defEn: 'A shared denominator used so two fractions with unlike denominators have same-size parts.',
    defEs: 'Un denominador compartido que se usa para que dos fracciones con distinto denominador tengan partes del mismo tamaño.',
    example: 'For 1/2 + 1/3, use 6 as a common denominator: 3/6 + 2/6 = 5/6.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 5, unitNumber: 6, studioPath: '/unit-6/unlike-fractions' }],
  },
  {
    id: 'scaling',
    termEn: 'Scaling',
    termEs: 'Escalamiento',
    defEn: 'Resizing a quantity by multiplying: multiplying by < 1 shrinks it, by 1 keeps it equal, and by > 1 grows it.',
    defEs: 'Cambiar el tamaño de una cantidad al multiplicar: por menos de 1 la achica, por 1 la mantiene igual y por más de 1 la agranda.',
    example: '6 × 1/2 = 3 (shrinks), 6 × 3/2 = 9 (grows)',
    roleClass: 'role-rose',
    unitRefs: [{ grade: 5, unitNumber: 3, studioPath: '/unit-3/fraction-ops' }],
  },
  {
    id: 'reciprocal-fraction-division',
    termEn: 'Equal-Share Fraction Quotient',
    termEs: 'Fracción como cociente',
    defEn: 'When a wholes are shared equally among b groups, each group gets a/b.',
    defEs: 'Cuando se reparten a enteros en partes iguales entre b grupos, cada grupo recibe a/b.',
    example: '3 sandwiches shared among 4 friends = 3/4 sandwich each (3 ÷ 4 = 3/4).',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 5, unitNumber: 2, studioPath: '/unit-2/fractions-division' }],
  },

  // --- Measurement, Time & Line Plots (Grade 3 Unit 6 & Grade 4 Unit 5) ---
  {
    id: 'elapsed-time',
    termEn: 'Elapsed Time',
    termEs: 'Tiempo transcurrido',
    defEn: 'The amount of time that passes from a start time to an end time.',
    defEs: 'La cantidad de tiempo que pasa desde una hora de inicio hasta una hora final.',
    example: 'From 2:15 PM to 2:50 PM is 35 minutes of elapsed time.',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 3, unitNumber: 6, studioPath: '/g3/unit-6/measurement-time' }],
  },
  {
    id: 'line-plot',
    termEn: 'Line Plot',
    termEs: 'Diagrama de puntos',
    defEn: 'A graph that marks data values with X symbols above a number line.',
    defEs: 'Una gráfica que marca los datos con símbolos X sobre una recta numérica.',
    example: 'Three X marks above 1 1/2 inches show 3 objects measured 1 1/2 in.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 3, unitNumber: 6, studioPath: '/g3/unit-6/measurement-time' }],
  },
  {
    id: 'liquid-volume-mass',
    termEn: 'Liquid Volume & Mass',
    termEs: 'Volumen líquido y masa',
    defEn: 'Liquid volume (liters, milliliters) measures how much liquid fits; mass (grams, kilograms) measures how heavy matter is.',
    defEs: 'El volumen líquido (litros, mililitros) mide cuánto líquido cabe; la masa (gramos, kilogramos) mide cuánta materia hay.',
    example: '1 liter (L) = 1,000 mL; 1 kilogram (kg) = 1,000 g.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 6, studioPath: '/g3/unit-6/measurement-time' },
      { grade: 4, unitNumber: 5, studioPath: '/g4/unit-5/comparison-measurement' },
    ],
  },
  {
    id: 'multiplicative-comparison',
    termEn: 'Multiplicative Comparison',
    termEs: 'Comparación multiplicativa',
    defEn: 'Comparing two amounts by telling how many times as many one amount is than the other.',
    defEs: 'Comparar dos cantidades indicando cuántas veces más es una cantidad que la otra.',
    example: '24 is 4 times as many as 6 (4 × 6 = 24).',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 4, unitNumber: 5, studioPath: '/g4/unit-5/comparison-measurement' }],
  },
  {
    id: 'tape-diagram',
    termEn: 'Tape Diagram',
    termEs: 'Diagrama de cinta',
    defEn: 'A rectangular bar model used to show equal parts or "times as many" comparisons.',
    defEs: 'Un modelo de barras rectangulares que se usa para mostrar partes iguales o comparaciones de "veces más".',
    example: 'One bar of 8 compared with 3 bars of 8 shows 3 × 8 = 24.',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 4, unitNumber: 5, studioPath: '/g4/unit-5/comparison-measurement' },
      { grade: 5, unitNumber: 3, studioPath: '/unit-3/fraction-ops' },
    ],
  },
  {
    id: 'unit-conversion',
    termEn: 'Unit Conversion',
    termEs: 'Conversión de unidades',
    defEn: 'Changing a measurement from one unit to an equivalent amount in another unit.',
    defEs: 'Cambiar una medida de una unidad a una cantidad equivalente en otra unidad.',
    example: '3 feet = 36 inches; 2.5 kilometers = 2,500 meters.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 4, unitNumber: 5, studioPath: '/g4/unit-5/comparison-measurement' },
      { grade: 5, unitNumber: 6, studioPath: '/unit-6/powers-of-10' },
    ],
  },

  // --- Shapes, Perimeter, Angles & Symmetry (Grade 3 Unit 7 & Grade 4 Unit 7) ---
  {
    id: 'perimeter',
    termEn: 'Perimeter',
    termEs: 'Perímetro',
    defEn: 'The total distance around the outside boundary of a 2D shape.',
    defEs: 'La distancia total alrededor del borde exterior de una figura 2D.',
    example: 'A 5 cm by 3 cm rectangle has perimeter 5 + 3 + 5 + 3 = 16 cm.',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 3, unitNumber: 7, studioPath: '/g3/unit-7/shapes-perimeter' }],
  },
  {
    id: 'quadrilateral',
    termEn: 'Quadrilateral',
    termEs: 'Cuadrilátero',
    defEn: 'Any closed 2D polygon with 4 straight sides and 4 angles.',
    defEs: 'Cualquier polígono cerrado de 2D con 4 lados rectos y 4 ángulos.',
    example: 'Squares, rectangles, rhombuses, and trapezoids are quadrilaterals.',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 3, unitNumber: 7, studioPath: '/g3/unit-7/shapes-perimeter' },
      { grade: 4, unitNumber: 7, studioPath: '/g4/unit-7/angles-shapes' },
    ],
  },
  {
    id: 'right-angle',
    termEn: 'Right Angle',
    termEs: 'Ángulo recto',
    defEn: 'A square-corner angle measuring exactly 90°.',
    defEs: 'Un ángulo de esquina cuadrada que mide exactamente 90°.',
    example: 'Every corner of a rectangle is a 90° right angle.',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 3, unitNumber: 7, studioPath: '/g3/unit-7/shapes-perimeter' },
      { grade: 4, unitNumber: 7, studioPath: '/g4/unit-7/angles-shapes' },
    ],
  },
  {
    id: 'acute-obtuse-angle',
    termEn: 'Acute & Obtuse Angles',
    termEs: 'Ángulo agudo y obtuso',
    defEn: 'An acute angle measures less than 90°; an obtuse angle measures between 90° and 180°.',
    defEs: 'Un ángulo agudo mide menos de 90°; un ángulo obtuso mide entre 90° y 180°.',
    example: '45° is acute; 130° is obtuse; 180° is a straight angle.',
    roleClass: 'role-rose',
    unitRefs: [{ grade: 4, unitNumber: 7, studioPath: '/g4/unit-7/angles-shapes' }],
  },
  {
    id: 'protractor',
    termEn: 'Protractor',
    termEs: 'Transportador',
    defEn: 'A curved tool marked in degrees (0° to 180°) used to measure and draw angles.',
    defEs: 'Una herramienta curva marcada en grados (0° a 180°) que sirve para medir y trazar ángulos.',
    example: 'Line up one ray on 0° and read where the second ray crosses 65°.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 4, unitNumber: 7, studioPath: '/g4/unit-7/angles-shapes' }],
  },
  {
    id: 'line-of-symmetry',
    termEn: 'Line of Symmetry',
    termEs: 'Eje de simetría',
    defEn: 'A fold line that splits a figure into two matching halves that cover each other.',
    defEs: 'Una línea de doblez que divide una figura en dos mitades iguales que coinciden exactamente.',
    example: 'A square has 4 lines of symmetry; a rectangle has 2.',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 4, unitNumber: 7, studioPath: '/g4/unit-7/angles-shapes' }],
  },

  // --- Factors, Primes, Multiples (Grade 4 Unit 1) ---
  {
    id: 'multiple',
    termEn: 'Multiple',
    termEs: 'Múltiplo',
    defEn: 'The product of a given whole number and any whole number 1, 2, 3, ...',
    defEs: 'El producto de un número entero dado por cualquier número entero 1, 2, 3, ...',
    example: 'The first five multiples of 6 are 6, 12, 18, 24, and 30.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 4, unitNumber: 1, studioPath: '/g4/unit-1/factors-multiples' }],
  },
  {
    id: 'prime-number',
    termEn: 'Prime Number',
    termEs: 'Número primo',
    defEn: 'A whole number greater than 1 that has exactly two factors: 1 and itself.',
    defEs: 'Un número entero mayor que 1 que tiene exactamente dos factores: 1 y él mismo.',
    example: '2, 3, 5, 7, 11, and 13 are prime numbers.',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 4, unitNumber: 1, studioPath: '/g4/unit-1/factors-multiples' }],
  },
  {
    id: 'composite-number',
    termEn: 'Composite Number',
    termEs: 'Número compuesto',
    defEn: 'A whole number greater than 1 that has more than two factors (more than one rectangle).',
    defEs: 'Un número entero mayor que 1 que tiene más de dos factores (forma más de un rectángulo).',
    example: '12 is composite because its factors are 1, 2, 3, 4, 6, and 12.',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 4, unitNumber: 1, studioPath: '/g4/unit-1/factors-multiples' }],
  },

  // --- Decimals & Powers of 10 (Grade 4 Unit 4, Grade 5 Units 5 & 6) ---
  {
    id: 'tenth',
    termEn: 'Tenth',
    termEs: 'Décima',
    defEn: 'One of 10 equal parts of 1 whole (0.1 or 1/10).',
    defEs: 'Una de 10 partes iguales de 1 entero (0.1 o 1/10).',
    example: '0.7 = 7 tenths = 7/10',
    roleClass: 'role-amber',
    unitRefs: [
      { grade: 4, unitNumber: 4, studioPath: '/g4/unit-4/place-value-decimals' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/place-value' },
      { grade: 5, unitNumber: 6, studioPath: '/decimals/multiply' },
    ],
  },
  {
    id: 'hundredth',
    termEn: 'Hundredth',
    termEs: 'Centésima',
    defEn: 'One of 100 equal parts of 1 whole (0.01 or 1/100).',
    defEs: 'Una de 100 partes iguales de 1 entero (0.01 o 1/100).',
    example: '0.45 = 45 hundredths = 45/100',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 4, unitNumber: 4, studioPath: '/g4/unit-4/place-value-decimals' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/place-value' },
      { grade: 5, unitNumber: 6, studioPath: '/decimals/multiply' },
    ],
  },
  {
    id: 'thousandth',
    termEn: 'Thousandth',
    termEs: 'Milésima',
    defEn: 'One of 1,000 equal parts of 1 whole (0.001 or 1/1,000).',
    defEs: 'Una de 1,000 partes iguales de 1 entero (0.001 o 1/1,000).',
    example: '4.672 has 2 in the thousandths place (2/1,000).',
    roleClass: 'role-rose',
    unitRefs: [{ grade: 5, unitNumber: 5, studioPath: '/decimals/place-value' }],
  },
  {
    id: 'decimal-point',
    termEn: 'Decimal Point',
    termEs: 'Punto decimal',
    defEn: 'The dot that separates the whole-number places on the left from fractional decimal places on the right.',
    defEs: 'El punto que separa los lugares de números enteros a la izquierda de los lugares decimales a la derecha.',
    example: 'In 12.35, the decimal point separates 12 ones from 35 hundredths.',
    roleClass: 'role-slate',
    unitRefs: [
      { grade: 4, unitNumber: 4, studioPath: '/g4/unit-4/place-value-decimals' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/add-subtract' },
      { grade: 5, unitNumber: 6, studioPath: '/decimals/divide' },
    ],
  },
  {
    id: 'powers-of-ten',
    termEn: 'Powers of 10 & Exponents',
    termEs: 'Potencias de 10 y exponentes',
    defEn: 'Numbers formed by repeatedly multiplying 10; the exponent tells how many factors of 10 are multiplied.',
    defEs: 'Números formados al multiplicar 10 repetidamente; el exponente indica cuántos factores de 10 se multiplican.',
    example: '10³ = 10 × 10 × 10 = 1,000; 4.5 × 10² = 450',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 5, unitNumber: 6, studioPath: '/unit-6/powers-of-10' }],
  },

  // --- Volume (Grade 5 Unit 1) ---
  {
    id: 'volume',
    termEn: 'Volume',
    termEs: 'Volumen',
    defEn: 'The amount of 3D space inside a solid figure, measured in cubic units.',
    defEs: 'La cantidad de espacio tridimensional dentro de una figura sólida, medida en unidades cúbicas.',
    example: 'A prism 4 × 3 × 2 has volume 24 cubic units.',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 5, unitNumber: 1, studioPath: '/unit-1/volume' }],
  },
  {
    id: 'cubic-unit',
    termEn: 'Cubic Unit',
    termEs: 'Unidad cúbica',
    defEn: 'A cube with edge length 1 unit (1 × 1 × 1) used to pack and measure 3D volume.',
    defEs: 'Un cubo con arista de longitud 1 unidad (1 × 1 × 1) que se usa para llenar y medir volumen 3D.',
    example: '15 unit cubes pack a 5 × 3 × 1 layer (15 cu units).',
    roleClass: 'role-slate',
    unitRefs: [{ grade: 5, unitNumber: 1, studioPath: '/unit-1/volume' }],
  },
  {
    id: 'rectangular-prism',
    termEn: 'Rectangular Prism',
    termEs: 'Prisma rectangular',
    defEn: 'A solid 3D box with 6 rectangular faces; its volume equals length × width × height (or Base × height).',
    defEs: 'Una caja sólida 3D con 6 caras rectangulares; su volumen es largo × ancho × altura (o Base × altura).',
    example: 'Base = 4 × 3 = 12 sq units; with 5 layers, V = 12 × 5 = 60 cu units.',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 5, unitNumber: 1, studioPath: '/unit-1/volume' }],
  },
  {
    id: 'composite-solid',
    termEn: 'Composite Solid Figure',
    termEs: 'Figura sólida compuesta',
    defEn: 'A 3D figure built from two or more non-overlapping rectangular prisms whose volumes add together.',
    defEs: 'Una figura 3D formada por dos o más prismas rectangulares que no se superponen y cuyos volúmenes se suman.',
    example: 'Split an L-prism into Prism A (24 cu units) + Prism B (16 cu units) = 40 cu units.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 5, unitNumber: 1, studioPath: '/unit-1/volume' }],
  },

  // --- Coordinate Plane & Patterns (Grade 5 Unit 7) ---
  {
    id: 'coordinate-plane',
    termEn: 'Coordinate Plane',
    termEs: 'Plano de coordenadas',
    defEn: 'A grid formed by a horizontal x-axis and a vertical y-axis meeting at the origin (0, 0).',
    defEs: 'Una cuadrícula formada por un eje horizontal x y un eje vertical y que se cruzan en el origen (0, 0).',
    example: 'Move right along the x-axis, then up parallel to the y-axis.',
    roleClass: 'role-slate',
    unitRefs: [{ grade: 5, unitNumber: 7, studioPath: '/unit-7/coordinate-plane' }],
  },
  {
    id: 'ordered-pair',
    termEn: 'Ordered Pair',
    termEs: 'Par ordenado',
    defEn: 'A pair of numbers (x, y) giving a point’s exact horizontal and vertical location on the coordinate plane.',
    defEs: 'Un par de números (x, y) que indica la ubicación horizontal y vertical exacta de un punto en el plano.',
    example: 'To plot (3, 5), go right 3 units and up 5 units.',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 5, unitNumber: 7, studioPath: '/unit-7/coordinate-plane' }],
  },
  {
    id: 'origin',
    termEn: 'Origin',
    termEs: 'Origen',
    defEn: 'The starting point (0, 0) where the x-axis and y-axis intersect.',
    defEs: 'El punto de inicio (0, 0) donde se cruzan el eje x y el eje y.',
    example: 'Start at the origin (0, 0) before counting right and up.',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 5, unitNumber: 7, studioPath: '/unit-7/coordinate-plane' }],
  },
  {
    id: 'axes',
    termEn: 'x-Axis & y-Axis',
    termEs: 'Eje x y eje y',
    defEn: 'The x-axis is the horizontal number line; the y-axis is the vertical number line on a coordinate grid.',
    defEs: 'El eje x es la recta numérica horizontal; el eje y es la recta numérica vertical en una cuadrícula de coordenadas.',
    example: 'Points on the x-axis have y = 0, such as (4, 0).',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 5, unitNumber: 7, studioPath: '/unit-7/coordinate-plane' }],
  },

  // --- Additional Core Terms Ensuring >= 3 Strong Entries Per Unit ---
  {
    id: 'commutative-property',
    termEn: 'Commutative Property',
    termEs: 'Propiedad conmutativa',
    defEn: 'Changing the order of factors (or addends) does not change the product (or sum).',
    defEs: 'Cambiar el orden de los factores (o sumandos) no cambia el producto (ni la suma).',
    example: '3 × 7 = 7 × 3 = 21',
    roleClass: 'role-indigo',
    unitRefs: [
      { grade: 3, unitNumber: 1, studioPath: '/g3/unit-1/equal-groups' },
      { grade: 3, unitNumber: 2, studioPath: '/g3/unit-2/area-multiplication' },
    ],
  },
  {
    id: 'unknown-factor',
    termEn: 'Unknown Factor',
    termEs: 'Factor desconocido',
    defEn: 'A missing number in a multiplication equation that can be solved using division.',
    defEs: 'Un número faltante en una multiplicación que se puede resolver usando la división.',
    example: '6 × ? = 48 → 48 ÷ 6 = 8',
    roleClass: 'role-amber',
    unitRefs: [{ grade: 3, unitNumber: 4, studioPath: '/g3/unit-4/multiplication-division' }],
  },
  {
    id: 'fraction-on-number-line',
    termEn: 'Fraction on a Number Line',
    termEs: 'Fracción en la recta numérica',
    defEn: 'A point marking the distance from 0 when each interval from 0 to 1 is split into equal parts.',
    defEs: 'Un punto que marca la distancia desde 0 cuando cada intervalo de 0 a 1 se divide en partes iguales.',
    example: '3 jumps of 1/4 from 0 land at 3/4.',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 3, unitNumber: 5, studioPath: '/g3/unit-5/fractions-number-line' }],
  },
  {
    id: 'standard-algorithm',
    termEn: 'Standard Algorithm',
    termEs: 'Algoritmo estándar',
    defEn: 'A step-by-step place-value method that multiplies or adds digits column by column with regrouping.',
    defEs: 'Un método paso a paso por valor posicional que multiplica o suma dígitos columna por columna con reagrupación.',
    example: '34 × 26 = 204 + 680 = 884',
    roleClass: 'role-slate',
    unitRefs: [{ grade: 5, unitNumber: 4, studioPath: '/unit-4/multiply' }],
  },
  {
    id: 'decimal-area-model',
    termEn: 'Hundredths Area Model',
    termEs: 'Modelo de área de centésimas',
    defEn: 'A 10 × 10 grid where overlapping tenths rows and columns show the product of two decimals.',
    defEs: 'Una cuadrícula de 10 × 10 donde las filas y columnas de décimas superpuestas muestran el producto de dos decimales.',
    example: '0.4 × 0.6 covers 24 small squares = 0.24',
    roleClass: 'role-emerald',
    unitRefs: [{ grade: 5, unitNumber: 6, studioPath: '/decimals/multiply' }],
  },
  {
    id: 'annex-zeros',
    termEn: 'Annexing Zeros',
    termEs: 'Agregar ceros decimales',
    defEn: 'Writing trailing zeros to the right of a decimal so numbers align to the same place value without changing value.',
    defEs: 'Escribir ceros a la derecha de un decimal para alinear las columnas del mismo valor posicional sin cambiar su valor.',
    example: '3.4 = 3.40 = 3.400',
    roleClass: 'role-indigo',
    unitRefs: [
      { grade: 5, unitNumber: 5, studioPath: '/decimals/add-subtract' },
      { grade: 5, unitNumber: 5, studioPath: '/decimals/place-value' },
    ],
  },
  {
    id: 'fraction-of-whole',
    termEn: 'Fraction of a Whole Number',
    termEs: 'Fracción de un número entero',
    defEn: 'Finding a fractional part of a quantity by multiplying a whole number by a fraction.',
    defEs: 'Encontrar una parte fraccionaria de una cantidad multiplicando un número entero por una fracción.',
    example: '4 × 2/3 = 8/3 = 2 2/3',
    roleClass: 'role-emerald',
    unitRefs: [
      { grade: 4, unitNumber: 3, studioPath: '/g4/unit-3/fraction-operations' },
      { grade: 5, unitNumber: 2, studioPath: '/unit-2/fractions-division' },
      { grade: 5, unitNumber: 3, studioPath: '/unit-3/fraction-ops' },
    ],
  },
  {
    id: 'unit-fraction-division',
    termEn: 'Dividing with Unit Fractions',
    termEs: 'División con fracciones unitarias',
    defEn: 'Splitting a whole by a unit fraction (how many 1/b pieces fit) or sharing a unit fraction equally among wholes.',
    defEs: 'Dividir un entero entre una fracción unitaria (cuántas partes 1/b caben) o repartir una fracción unitaria en partes iguales.',
    example: '4 ÷ 1/3 = 12; 1/3 ÷ 4 = 1/12',
    roleClass: 'role-rose',
    unitRefs: [{ grade: 5, unitNumber: 3, studioPath: '/unit-3/fraction-ops' }],
  },
  {
    id: 'ruler-quarter-inch',
    termEn: 'Quarter-Inch Measurement',
    termEs: 'Medición a cuartos de pulgada',
    defEn: 'Measuring length to the nearest 1/4 or 1/2 inch using equal marks between whole inches on a ruler.',
    defEs: 'Medir longitudes al cuarto (1/4) o medio (1/2) de pulgada más cercano usando marcas iguales entre pulgadas enteras.',
    example: 'Between 2 and 3 inches, the second mark is 2 2/4 = 2 1/2 inches.',
    roleClass: 'role-slate',
    unitRefs: [{ grade: 3, unitNumber: 6, studioPath: '/g3/unit-6/measurement-time' }],
  },
  {
    id: 'number-pattern-rule',
    termEn: 'Number Pattern Rule',
    termEs: 'Regla de patrón numérico',
    defEn: 'A mathematical rule that generates ordered pairs (x, y) by applying an operation to each step.',
    defEs: 'Una regla matemática que genera pares ordenados (x, y) aplicando una operación en cada paso.',
    example: 'Rule "y = 2 × x": (1, 2), (2, 4), (3, 6), (4, 8)',
    roleClass: 'role-indigo',
    unitRefs: [{ grade: 5, unitNumber: 7, studioPath: '/unit-7/coordinate-plane' }],
  },
];
