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

  // 2. Mixed numbers BEFORE simple fractions (e.g. "1 2/3" -> "1 and 2 over 3")
  out = out.replace(/\b(\d+)\s+(\d+)\/(\d+)\b/g, '$1 and $2 over $3');

  // 3. Simple fractions with NO spaces around "/" (e.g. "1/2" -> "1 over 2", ignoring "Step 0 / 3")
  out = out.replace(/\b(\d+)\/(\d+)\b/g, '$1 over $2');

  // 4. Unicode math operators and relations
  out = out
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/−/g, ' minus ')
    .replace(/≠/g, ' is not equal to ')
    .replace(/≤/g, ' is less than or equal to ')
    .replace(/≥/g, ' is greater than or equal to ');

  // 5. Spaced ASCII operators (+, -, =, <, >) so hyphenated words stay intact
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
