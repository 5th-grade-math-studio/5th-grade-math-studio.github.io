import type { PdfWorksheetRequest } from '../schemas.js';

export type PdfLanguage = 'en' | 'es';

export interface PdfUiLabels {
  namePrefix: string;
  datePrefix: string;
  nameField: string;
  dateField: string;
  themePrefix: string;
  levelPrefix: string;
  languageBadge: string | null;
  mathWordsBanner: string;
  answerKeyPrefix: string;
  strategyPrefix: string;
  defaultKeyNotes: string;
  subjectSuffix: string;
  footerPrivacy: string;
  footerPage: string;
  answerLineCompact: string;
  answerLineWide: string;
  showYourThinking: string;
  // Workspace labels (Total: ?, Total: ?°, Total: ?¢ stay invariant across EN/ES)
  totalQuestion: 'Total: ?';
  totalDegreesQuestion: 'Total: ?°';
  totalCentsQuestion: 'Total: ?¢';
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
  scale: string;
  parts: string;
  model: string;
  dimensions: string;
  beakerA: string;
  beakerB: string;
  scaleLabelA: string;
  scaleLabelB: string;
  unknown: string;
  circle: string;
  step: string;
  perimeter: string;
  area: string;
  symmetry: string;
  boxDivPlaceLabels: readonly string[];
}

export const ENGLISH_PDF_LABELS: PdfUiLabels = {
  namePrefix: 'Name:',
  datePrefix: 'Date:',
  nameField: 'Name: ________________________',
  dateField: 'Date: ________________________',
  themePrefix: 'Theme:',
  levelPrefix: 'Level:',
  languageBadge: null,
  mathWordsBanner: 'MATH WORDS TO KNOW',
  answerKeyPrefix: 'Teacher Answer Key - ',
  strategyPrefix: 'Strategy: ',
  defaultKeyNotes: 'Verified Answers & Strategy Notes',
  subjectSuffix: 'Math Practice Worksheet',
  footerPrivacy: 'Zero Student Data Saved',
  footerPage: 'Page',
  answerLineCompact: 'Answer: ______________',
  answerLineWide: 'Answer: __________________________',
  showYourThinking: 'Show your thinking:',
  totalQuestion: 'Total: ?',
  totalDegreesQuestion: 'Total: ?°',
  totalCentsQuestion: 'Total: ?¢',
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
  scale: 'Scale:',
  parts: 'parts',
  model: 'Model:',
  dimensions: 'Dimensions:',
  beakerA: 'A',
  beakerB: 'B',
  scaleLabelA: 'Scale A',
  scaleLabelB: 'Scale B',
  unknown: 'Unknown',
  circle: 'circle',
  step: 'step',
  perimeter: 'Perimeter',
  area: 'Area',
  symmetry: 'Symmetry',
  boxDivPlaceLabels: ['M', 'HTh', 'TTh', 'Th', 'H', 'T', 'O'],
};

export const SPANISH_PDF_LABELS: PdfUiLabels = {
  namePrefix: 'Nombre:',
  datePrefix: 'Fecha:',
  nameField: 'Nombre: ________________________',
  dateField: 'Fecha: ________________________',
  themePrefix: 'Tema:',
  levelPrefix: 'Nivel:',
  languageBadge: 'Idioma: Español',
  mathWordsBanner: 'PALABRAS MATEMÁTICAS',
  answerKeyPrefix: 'Clave de respuestas para docentes - ',
  strategyPrefix: 'Estrategia: ',
  defaultKeyNotes: 'Respuestas verificadas y estrategias',
  subjectSuffix: 'Práctica de Matemáticas',
  footerPrivacy: 'Sin datos de estudiantes',
  footerPage: 'Página',
  answerLineCompact: 'Respuesta: ____________',
  answerLineWide: 'Respuesta: ______________________',
  showYourThinking: 'Muestra tu razonamiento:',
  totalQuestion: 'Total: ?',
  totalDegreesQuestion: 'Total: ?°',
  totalCentsQuestion: 'Total: ?¢',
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
  scale: 'Escala:',
  parts: 'partes',
  model: 'Modelo:',
  dimensions: 'Dimensiones:',
  beakerA: 'A',
  beakerB: 'B',
  scaleLabelA: 'Balanza A',
  scaleLabelB: 'Balanza B',
  unknown: 'Desconocido',
  circle: 'círculo',
  step: 'paso',
  perimeter: 'Perímetro',
  area: 'Área',
  symmetry: 'Simetría',
  boxDivPlaceLabels: ['M', 'CM', 'DM', 'UM', 'C', 'D', 'U'],
};

export function getPdfLabels(lang: PdfLanguage = 'en'): PdfUiLabels {
  return lang === 'es' ? SPANISH_PDF_LABELS : ENGLISH_PDF_LABELS;
}

export function formatPdfGradeLabel(
  grade: PdfWorksheetRequest['grade'],
  lang: PdfLanguage = 'en'
): string {
  if (grade === 0) return 'Kindergarten';
  return lang === 'es' ? `Grado ${grade}` : `Grade ${grade}`;
}
