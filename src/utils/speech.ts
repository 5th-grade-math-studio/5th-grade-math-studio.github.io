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

const MEASUREMENT_WORDS: Record<string, [singular: string, plural: string]> = {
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

const MEASUREMENT_PATTERN =
  /(?<![A-Za-z])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(?:(sq\.?\s*units?|cu\.?\s*units?)|(mm|cm|km|mL|ml|kg|in\.|ft|yds?|oz|lbs?|gal|qts?|pts?|hrs?|min|sec|m|L|g))(?![A-Za-z])/g;

/**
 * Formats math expressions into natural spoken English for local browser TTS
 * without disturbing hyphenated words (e.g. "Step-Through") or spaced labels
 * (e.g. "Step 0 / 3" or "×/÷").
 */
export function formatMathForSpeech(text: string): string {
  if (!text) return '';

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
        const entry = MEASUREMENT_WORDS[unitToken];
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

  // 10. Spaced ASCII operators (+, -, =, <, >) so hyphenated words stay intact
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

export function speakText(text: string): void {
  if (!isSpeechSupported()) return;
  const spoken = formatMathForSpeech(text);
  if (!spoken) return;

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.rate = 0.95;
    utterance.lang = 'en-US';

    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const localVoice =
      voices.find((v) => v.localService && v.lang.toLowerCase().startsWith('en')) ??
      voices.find((v) => v.localService);
    if (localVoice) {
      utterance.voice = localVoice;
    }

    synth.speak(utterance);
  } catch {
    // Ignore speech synthesis errors so classroom flow never crashes
  }
}
