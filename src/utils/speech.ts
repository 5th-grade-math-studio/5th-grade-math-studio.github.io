export type SpeechLanguage = 'en' | 'es';

export interface SpeakOptions {
  lang?: SpeechLanguage;
}

const SPANISH_DIACRITIC_OR_PUNCT_REGEX = /[¿¡ñÑáéíóúüÁÉÍÓÚÜ]/;
const SPANISH_TOKEN_REGEX =
  /\b(?:cuántos|cuántas|fracción|cociente|residuo|cada|entre|sobre|más|menos|igual|tiene|cuál|qué)\b/gi;

export function detectSpeechLanguage(text: string): SpeechLanguage {
  if (!text) return 'en';
  if (SPANISH_DIACRITIC_OR_PUNCT_REGEX.test(text)) {
    return 'es';
  }
  const matches = text.match(SPANISH_TOKEN_REGEX);
  return matches && matches.length >= 2 ? 'es' : 'en';
}

const SUPERSCRIPT_ORDINALS: Record<string, string> = {
  '⁰': '0th',
  '¹': '1st',
  '²': '2nd',
  '³': '3rd',
  '⁴': '4th',
  '⁵': '5th',
  '⁶': '6th',
  '⁷': '7th',
  '⁸': '8th',
  '⁹': '9th',
};

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

const MEASUREMENT_WORDS_EN: Record<string, [singular: string, plural: string]> = {
  mm: ['millimeter', 'millimeters'],
  cm: ['centimeter', 'centimeters'],
  km: ['kilometer', 'kilometers'],
  mL: ['milliliter', 'milliliters'],
  ml: ['milliliter', 'milliliters'],
  kg: ['kilogram', 'kilograms'],
  'in.': ['inch', 'inches'],
  ft: ['foot', 'feet'],
  yd: ['yard', 'yards'],
  yds: ['yard', 'yards'],
  oz: ['ounce', 'ounces'],
  lb: ['pound', 'pounds'],
  lbs: ['pound', 'pounds'],
  gal: ['gallon', 'gallons'],
  qt: ['quart', 'quarts'],
  qts: ['quart', 'quarts'],
  pt: ['pint', 'pints'],
  pts: ['pint', 'pints'],
  hr: ['hour', 'hours'],
  hrs: ['hour', 'hours'],
  min: ['minute', 'minutes'],
  sec: ['second', 'seconds'],
  m: ['meter', 'meters'],
  L: ['liter', 'liters'],
  g: ['gram', 'grams'],
};

const MEASUREMENT_WORDS_ES: Record<string, [singular: string, plural: string]> = {
  mm: ['milímetro', 'milímetros'],
  cm: ['centímetro', 'centímetros'],
  km: ['kilómetro', 'kilómetros'],
  mL: ['mililitro', 'mililitros'],
  ml: ['mililitro', 'mililitros'],
  kg: ['kilogramo', 'kilogramos'],
  'in.': ['pulgada', 'pulgadas'],
  ft: ['pie', 'pies'],
  yd: ['yarda', 'yardas'],
  yds: ['yarda', 'yardas'],
  oz: ['onza', 'onzas'],
  lb: ['libra', 'libras'],
  lbs: ['libra', 'libras'],
  gal: ['galón', 'galones'],
  qt: ['cuarto', 'cuartos'],
  qts: ['cuarto', 'cuartos'],
  pt: ['pinta', 'pintas'],
  pts: ['pinta', 'pintas'],
  hr: ['hora', 'horas'],
  hrs: ['hora', 'horas'],
  min: ['minuto', 'minutos'],
  sec: ['segundo', 'segundos'],
  m: ['metro', 'metros'],
  L: ['litro', 'litros'],
  g: ['gramo', 'gramos'],
};

const MEASUREMENT_PATTERN =
  /(?<!\p{L})(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(?:(sq\.?\s*units?|cu\.?\s*units?)|(mm|cm|km|mL|ml|kg|in\.|ft|yds?|oz|lbs?|gal|qts?|pts?|hrs?|min|sec|m|L|g))(?!\p{L})/gu;

function formatSpanishMathForSpeech(text: string): string {
  let out = text;

  // 1. Powers of 10 / superscript digits (e.g. 10³ -> 10 elevado a la 3)
  out = out.replace(/(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹])/g, (_m, base: string, sup: string) => {
    const expDigit = SUPERSCRIPT_DIGITS[sup] ?? sup;
    return `${base} elevado a la ${expDigit}`;
  });

  // 2. Angle notation (e.g. ∠ABC -> ángulo ABC, ∠1 -> ángulo 1)
  out = out.replace(/∠\s*([A-Za-z0-9]+)/g, 'ángulo $1');
  out = out.replace(/∠/g, 'ángulo ');

  // 3. Degrees (e.g. 1° -> 1 grado, 45° -> 45 grados)
  out = out.replace(/(\d+(?:\.\d+)?)°/g, (_m, num: string) =>
    num === '1' ? '1 grado' : `${num} grados`
  );
  out = out.replace(/°/g, ' grados');

  // 4. Numeric ordered pairs (e.g. (3, 5) -> par ordenado 3 coma 5)
  out = out.replace(/\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\)/g, 'par ordenado $1 coma $2');

  // 5. Division remainders (e.g. "14 R 2" or "14 R2" -> "14 residuo 2")
  out = out.replace(/\b(\d+)\s*R\s*(\d+)\b/g, '$1 residuo $2');

  // 6. Mixed numbers BEFORE simple fractions (e.g. "1 2/3" -> "1 y 2 sobre 3")
  out = out.replace(/\b(\d+)\s+(\d+)\/(\d+)\b/g, '$1 y $2 sobre $3');

  // 7. Simple fractions with NO spaces around "/" (e.g. "1/2" -> "1 sobre 2")
  out = out.replace(/\b(\d+)\/(\d+)\b/g, '$1 sobre $2');

  // 8. Numeric-prefixed measurement abbreviations (preserving plain words)
  out = out.replace(
    MEASUREMENT_PATTERN,
    (_m, num: string, areaVolUnit: string | undefined, unitToken: string | undefined) => {
      const singular = num === '1';
      if (areaVolUnit) {
        const lower = areaVolUnit.toLowerCase();
        if (lower.startsWith('sq')) {
          return `${num} ${singular ? 'unidad cuadrada' : 'unidades cuadradas'}`;
        }
        return `${num} ${singular ? 'unidad cúbica' : 'unidades cúbicas'}`;
      }
      if (unitToken) {
        const entry = MEASUREMENT_WORDS_ES[unitToken];
        if (entry) {
          return `${num} ${singular ? entry[0] : entry[1]}`;
        }
      }
      return _m;
    }
  );

  // 9. Unicode math operators and relations
  out = out
    .replace(/×/g, ' por ')
    .replace(/÷/g, ' dividido entre ')
    .replace(/−/g, ' menos ')
    .replace(/≠/g, ' no es igual a ')
    .replace(/≤/g, ' es menor o igual que ')
    .replace(/≥/g, ' es mayor o igual que ');

  // 10. Read-aloud hygiene: standalone 1:1 ratio, visual tally symbols, blanks, arrows, pipes
  out = out
    .replace(/(?<!\d)1:1(?!\d)/g, '1 a 1')
    .replace(/_{2,}/g, ' espacio en blanco ')
    .replace(/[→⇒]+/g, ', ')
    .replace(/[●○■□▲★•]+/g, ' ')
    .replace(/\s*\|\s*/g, ', ');

  // 11. Spaced ASCII operators (+, -, =, <, >) so hyphenated words stay intact
  out = out
    .replace(/\s+\+\s+/g, ' más ')
    .replace(/\s+-\s+/g, ' menos ')
    .replace(/\s+=\s+/g, ' es igual a ')
    .replace(/\s+<\s+/g, ' es menor que ')
    .replace(/\s+>\s+/g, ' es mayor que ');

  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Formats math expressions into natural spoken English or Spanish for local browser TTS
 * without disturbing hyphenated words (e.g. "Step-Through") or spaced labels
 * (e.g. "Step 0 / 3" or "×/÷").
 */
export function formatMathForSpeech(text: string, lang: SpeechLanguage = 'en'): string {
  if (!text) return '';
  if (lang === 'es') {
    return formatSpanishMathForSpeech(text);
  }

  let out = text;

  // 1. Powers of 10 / superscript digits (e.g. 10³ -> 10 to the 3rd power)
  out = out.replace(/(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹])/g, (_m, base: string, sup: string) => {
    const ord = SUPERSCRIPT_ORDINALS[sup] ?? sup;
    return `${base} to the ${ord} power`;
  });

  // 2. Angle notation (e.g. ∠ABC -> angle ABC, ∠1 -> angle 1)
  out = out.replace(/∠\s*([A-Za-z0-9]+)/g, 'angle $1');
  out = out.replace(/∠/g, 'angle ');

  // 3. Degrees (e.g. 1° -> 1 degree, 45° -> 45 degrees, 90° angle -> 90 degree angle)
  out = out.replace(/(\d+(?:\.\d+)?)°(?=\s+angles?\b)/g, '$1 degree');
  out = out.replace(/(\d+(?:\.\d+)?)°/g, (_m, num: string) =>
    num === '1' ? '1 degree' : `${num} degrees`
  );
  out = out.replace(/°/g, ' degrees');

  // 4. Numeric ordered pairs (e.g. (3, 5) -> ordered pair 3 comma 5)
  out = out.replace(/\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\)/g, 'ordered pair $1 comma $2');

  // 5. Division remainders (e.g. "14 R 2" or "14 R2" -> "14 remainder 2")
  out = out.replace(/\b(\d+)\s*R\s*(\d+)\b/g, '$1 remainder $2');

  // 6. Mixed numbers BEFORE simple fractions (e.g. "1 2/3" -> "1 and 2 over 3")
  out = out.replace(/\b(\d+)\s+(\d+)\/(\d+)\b/g, '$1 and $2 over $3');

  // 7. Simple fractions with NO spaces around "/" (e.g. "1/2" -> "1 over 2", ignoring "Step 0 / 3")
  out = out.replace(/\b(\d+)\/(\d+)\b/g, '$1 over $2');

  // 8. Numeric-prefixed measurement abbreviations (preserving plain English words)
  out = out.replace(
    MEASUREMENT_PATTERN,
    (_m, num: string, areaVolUnit: string | undefined, unitToken: string | undefined) => {
      const singular = num === '1';
      if (areaVolUnit) {
        const lower = areaVolUnit.toLowerCase();
        const kind = lower.startsWith('sq') ? 'square' : 'cubic';
        return `${num} ${kind} ${singular ? 'unit' : 'units'}`;
      }
      if (unitToken) {
        const entry = MEASUREMENT_WORDS_EN[unitToken];
        if (entry) {
          return `${num} ${singular ? entry[0] : entry[1]}`;
        }
      }
      return _m;
    }
  );

  // 9. Unicode math operators and relations
  out = out
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/−/g, ' minus ')
    .replace(/≠/g, ' is not equal to ')
    .replace(/≤/g, ' is less than or equal to ')
    .replace(/≥/g, ' is greater than or equal to ');

  // 10. Read-aloud hygiene: standalone 1:1 ratio, visual tally symbols, blanks, arrows, pipes
  out = out
    .replace(/(?<!\d)1:1(?!\d)/g, '1 to 1')
    .replace(/_{2,}/g, ' blank ')
    .replace(/[→⇒]+/g, ', ')
    .replace(/[●○■□▲★•]+/g, ' ')
    .replace(/\s*\|\s*/g, ', ');

  // 11. Spaced ASCII operators (+, -, =, <, >) so hyphenated words stay intact
  out = out
    .replace(/\s+\+\s+/g, ' plus ')
    .replace(/\s+-\s+/g, ' minus ')
    .replace(/\s+=\s+/g, ' equals ')
    .replace(/\s+<\s+/g, ' is less than ')
    .replace(/\s+>\s+/g, ' is greater than ');

  return out.replace(/\s+/g, ' ').trim();
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors in restricted environments
  }
}

function selectLocalVoice(
  voices: readonly SpeechSynthesisVoice[],
  lang: SpeechLanguage
): SpeechSynthesisVoice | undefined {
  const norm = (v: SpeechSynthesisVoice) => (v.lang ?? '').toLowerCase().replace(/_/g, '-');
  if (lang === 'es') {
    return (
      voices.find((v) => v.localService && norm(v) === 'es-us') ??
      voices.find((v) => v.localService && norm(v).startsWith('es-us')) ??
      voices.find((v) => v.localService && norm(v).startsWith('es')) ??
      voices.find((v) => v.localService)
    );
  }
  return (
    voices.find((v) => v.localService && norm(v) === 'en-us') ??
    voices.find((v) => v.localService && norm(v).startsWith('en')) ??
    voices.find((v) => v.localService)
  );
}

export function speakText(text: string, langOrOptions?: SpeechLanguage | SpeakOptions): void {
  if (!isSpeechSupported()) return;
  const explicitLang =
    typeof langOrOptions === 'string' ? langOrOptions : langOrOptions?.lang;
  const resolvedLang: SpeechLanguage = explicitLang ?? detectSpeechLanguage(text);
  const spoken = formatMathForSpeech(text, resolvedLang);
  if (!spoken) return;

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.rate = 0.95;
    utterance.lang = resolvedLang === 'es' ? 'es-US' : 'en-US';

    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const localVoice = selectLocalVoice(voices, resolvedLang);
    if (localVoice) {
      utterance.voice = localVoice;
    }

    synth.speak(utterance);
  } catch {
    // Ignore speech synthesis errors so classroom flow never crashes
  }
}
