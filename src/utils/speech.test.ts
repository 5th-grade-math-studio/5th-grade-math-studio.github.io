import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectSpeechLanguage,
  formatMathForSpeech,
  isSpeechSupported,
  speakText,
  stopSpeaking,
} from './speech.ts';

describe('formatMathForSpeech', () => {
  it('converts mixed numbers before simple fractions', () => {
    expect(formatMathForSpeech('1 2/3')).toBe('1 and 2 over 3');
    expect(formatMathForSpeech('Solve 1 1/2 + 2 1/3 = 3 5/6')).toBe(
      'Solve 1 and 1 over 2 plus 2 and 1 over 3 equals 3 and 5 over 6'
    );
  });

  it('converts simple fractions without spaces while preserving spaced labels', () => {
    expect(formatMathForSpeech('Add 1/2 and 1/3')).toBe('Add 1 over 2 and 1 over 3');
    expect(formatMathForSpeech('Step 0 / 3')).toBe('Step 0 / 3');
    expect(formatMathForSpeech('Compare ×/÷')).toBe('Compare times / divided by');
  });

  it('converts Unicode math operators and superscript powers of 10', () => {
    expect(formatMathForSpeech('3 × 4 ÷ 2 − 1')).toBe('3 times 4 divided by 2 minus 1');
    expect(formatMathForSpeech('1/2 + 1/3 ≠ 2/5')).toBe('1 over 2 plus 1 over 3 is not equal to 2 over 5');
    expect(formatMathForSpeech('a ≤ b and c ≥ d')).toBe(
      'a is less than or equal to b and c is greater than or equal to d'
    );
    expect(formatMathForSpeech('4.5 × 10¹ × 10² × 10³ × 10⁴ × 10⁵')).toBe(
      '4.5 times 10 to the 1st power times 10 to the 2nd power times 10 to the 3rd power times 10 to the 4th power times 10 to the 5th power'
    );
  });

  it('converts spaced ASCII +, -, = without breaking hyphenated words', () => {
    expect(formatMathForSpeech('Step-Through Demo: 12 + 8 - 5 = 15')).toBe(
      'Step-Through Demo: 12 plus 8 minus 5 equals 15'
    );
    expect(formatMathForSpeech('five-tenths and three-fourths')).toBe('five-tenths and three-fourths');
  });

  it('returns empty string for empty input', () => {
    expect(formatMathForSpeech('')).toBe('');
    expect(formatMathForSpeech('   ')).toBe('');
  });

  it('converts degrees and angle notation cleanly', () => {
    expect(formatMathForSpeech('1°')).toBe('1 degree');
    expect(formatMathForSpeech('45°')).toBe('45 degrees');
    expect(formatMathForSpeech('Measure a 90° angle')).toBe('Measure a 90 degree angle');
    expect(formatMathForSpeech('∠ABC = 45° and ∠1 = 135°')).toBe(
      'angle ABC equals 45 degrees and angle 1 equals 135 degrees'
    );
  });

  it('converts numeric ordered pairs while leaving prose parentheticals untouched', () => {
    expect(formatMathForSpeech('Plot (3, 5) and (0, 10)')).toBe(
      'Plot ordered pair 3 comma 5 and ordered pair 0 comma 10'
    );
    expect(formatMathForSpeech('Use (10³) and (Step 1) and (Exact)')).toBe(
      'Use (10 to the 3rd power) and (Step 1) and (Exact)'
    );
  });

  it('converts division remainders without mangling headers or words', () => {
    expect(formatMathForSpeech('74 ÷ 5 = 14 R 4')).toBe('74 divided by 5 equals 14 remainder 4');
    expect(formatMathForSpeech('14 R2')).toBe('14 remainder 2');
    expect(formatMathForSpeech('Columns Q R r stay intact')).toBe('Columns Q R r stay intact');
  });

  it('converts numeric-prefixed measurement abbreviations without corrupting English words', () => {
    expect(formatMathForSpeech('5 mm, 12 cm, 3 km, 250 mL, 2 kg')).toBe(
      '5 millimeters, 12 centimeters, 3 kilometers, 250 milliliters, 2 kilograms'
    );
    expect(formatMathForSpeech('5 m, 3 L, 200 g, 1 m, 1 L, 1 g')).toBe(
      '5 meters, 3 liters, 200 grams, 1 meter, 1 liter, 1 gram'
    );
    expect(formatMathForSpeech('24 sq units and 12 cu. units and 8 cu units')).toBe(
      '24 square units and 12 cubic units and 8 cubic units'
    );
    expect(formatMathForSpeech('6 in., 3 ft, 2 yd, 16 oz, 4 lb')).toBe(
      '6 inches, 3 feet, 2 yards, 16 ounces, 4 pounds'
    );
    expect(formatMathForSpeech('1 gal, 2 qt, 3 pt, 1 hr, 45 min, 30 sec')).toBe(
      '1 gallon, 2 quarts, 3 pints, 1 hour, 45 minutes, 30 seconds'
    );
    expect(formatMathForSpeech('Step 1 in Guided mode is at 5 in the box or 2 miles')).toBe(
      'Step 1 in Guided mode is at 5 in the box or 2 miles'
    );
  });
});

describe('speech synthesis helpers', () => {
  const originalWindow = globalThis.window;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      globalThis.window = originalWindow;
    }
    if (originalUtterance === undefined) {
      delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
    } else {
      globalThis.SpeechSynthesisUtterance = originalUtterance;
    }
    vi.restoreAllMocks();
  });

  it('handles missing window.speechSynthesis safely', () => {
    delete (globalThis as { window?: unknown }).window;
    expect(isSpeechSupported()).toBe(false);
    expect(() => speakText('1/2 + 1/3')).not.toThrow();
    expect(() => stopSpeaking()).not.toThrow();
  });

  it('prefers localService English voices, sets rate 0.95 and en-US, and cancels prior speech', () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    const remoteEnVoice = { name: 'Google US English', lang: 'en-US', localService: false };
    const localFrVoice = { name: 'Local French', lang: 'fr-FR', localService: true };
    const localEnVoice = { name: 'Local English', lang: 'en-US', localService: true };
    const getVoices = vi.fn(() => [remoteEnVoice, localFrVoice, localEnVoice]);

    class MockUtterance {
      text: string;
      rate = 1;
      lang = '';
      voice: unknown = null;
      constructor(t: string) {
        this.text = t;
      }
    }

    (globalThis as { window: unknown }).window = {
      speechSynthesis: { cancel, speak, getVoices },
    };
    (globalThis as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = MockUtterance;

    expect(isSpeechSupported()).toBe(true);
    speakText('1/2 + 1/3');

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
    const spokenUtterance = speak.mock.calls[0][0] as MockUtterance;
    expect(spokenUtterance.text).toBe('1 over 2 plus 1 over 3');
    expect(spokenUtterance.rate).toBe(0.95);
    expect(spokenUtterance.lang).toBe('en-US');
    expect(spokenUtterance.voice).toBe(localEnVoice);

    stopSpeaking();
    expect(cancel).toHaveBeenCalledTimes(2);
  });

  it('falls back to any localService voice when no local English voice exists', () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    const remoteEnVoice = { name: 'Remote EN', lang: 'en-US', localService: false };
    const localOtherVoice = { name: 'Local Other', lang: 'es-ES', localService: true };

    class MockUtterance {
      text: string;
      rate = 1;
      lang = '';
      voice: unknown = null;
      constructor(t: string) {
        this.text = t;
      }
    }

    (globalThis as { window: unknown }).window = {
      speechSynthesis: { cancel, speak, getVoices: () => [remoteEnVoice, localOtherVoice] },
    };
    (globalThis as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = MockUtterance;

    speakText('Step-Through');
    const spokenUtterance = speak.mock.calls[0][0] as MockUtterance;
    expect(spokenUtterance.voice).toBe(localOtherVoice);
  });
});

describe('detectSpeechLanguage and Spanish math speech', () => {
  const originalWindow = globalThis.window;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      globalThis.window = originalWindow;
    }
    if (originalUtterance === undefined) {
      delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
    } else {
      globalThis.SpeechSynthesisUtterance = originalUtterance;
    }
    vi.restoreAllMocks();
  });

  it('detects Spanish from punctuation/diacritics or >= 2 Spanish tokens and defaults to English otherwise', () => {
    expect(detectSpeechLanguage('¿Cuánto es 1/2 + 1/3?')).toBe('es');
    expect(detectSpeechLanguage('¡Excelente trabajo!')).toBe('es');
    expect(detectSpeechLanguage('El niño tiene 3 manzanas.')).toBe('es');
    expect(detectSpeechLanguage('La fracción equivalente')).toBe('es');
    expect(detectSpeechLanguage('Cada caja tiene 6 libros.')).toBe('es');
    expect(detectSpeechLanguage('Residuo igual a 2')).toBe('es');

    expect(detectSpeechLanguage('Solve 1/2 + 1/3')).toBe('en');
    expect(detectSpeechLanguage('Step-Through Demo')).toBe('en');
    expect(detectSpeechLanguage('cada')).toBe('en');
    expect(detectSpeechLanguage('')).toBe('en');
  });

  it('formats Spanish math expressions, units, angles, ordered pairs, remainders, and powers of 10', () => {
    expect(formatMathForSpeech('4.5 × 10¹ × 10² × 10³', 'es')).toBe(
      '4.5 por 10 elevado a la 1 por 10 elevado a la 2 por 10 elevado a la 3'
    );
    expect(formatMathForSpeech('∠ABC = 45° y ∠1 = 1°', 'es')).toBe(
      'ángulo ABC es igual a 45 grados y ángulo 1 es igual a 1 grado'
    );
    expect(formatMathForSpeech('Ubica (3, 5)', 'es')).toBe('Ubica par ordenado 3 coma 5');
    expect(formatMathForSpeech('74 ÷ 5 = 14 R 4 y 14 R2', 'es')).toBe(
      '74 dividido entre 5 es igual a 14 residuo 4 y 14 residuo 2'
    );
    expect(formatMathForSpeech('1 2/3 + 1/2 − 1/4 ≠ 2', 'es')).toBe(
      '1 y 2 sobre 3 más 1 sobre 2 menos 1 sobre 4 no es igual a 2'
    );
    expect(formatMathForSpeech('a ≤ b, c ≥ d, 3 < 5, 7 > 2', 'es')).toBe(
      'a es menor o igual que b, c es mayor o igual que d, 3 es menor que 5, 7 es mayor que 2'
    );
    expect(formatMathForSpeech('5 mm, 12 cm, 3 km, 250 mL, 2 kg', 'es')).toBe(
      '5 milímetros, 12 centímetros, 3 kilómetros, 250 mililitros, 2 kilogramos'
    );
    expect(formatMathForSpeech('1 m, 1 L, 1 g, 5 m, 3 L, 200 g', 'es')).toBe(
      '1 metro, 1 litro, 1 gramo, 5 metros, 3 litros, 200 gramos'
    );
    expect(formatMathForSpeech('24 sq units y 1 cu. units', 'es')).toBe(
      '24 unidades cuadradas y 1 unidad cúbica'
    );
    expect(formatMathForSpeech('6 in., 3 ft, 2 yd, 16 oz, 4 lb', 'es')).toBe(
      '6 pulgadas, 3 pies, 2 yardas, 16 onzas, 4 libras'
    );
    expect(formatMathForSpeech('1 gal, 2 qt, 3 pt, 1 hr, 45 min, 30 sec', 'es')).toBe(
      '1 galón, 2 cuartos, 3 pintas, 1 hora, 45 minutos, 30 segundos'
    );
    expect(
      formatMathForSpeech('5 más 3, 4 múltiplos, 5 Lápices, 2 galón, 2 güeros', 'es')
    ).toBe('5 más 3, 4 múltiplos, 5 Lápices, 2 galón, 2 güeros');
  });

  it('prefers localService es-US voices (including underscore locales), sets rate 0.95 and es-US, and honors explicit vs auto-detected lang', () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    const remoteEsUs = { name: 'Remote ES-US', lang: 'es-US', localService: false };
    const localEsEs = { name: 'Local ES-ES', lang: 'es-ES', localService: true };
    const localEsUsUnderscore = { name: 'Local ES_US', lang: 'es_US', localService: true };
    const localEnUs = { name: 'Local EN_US', lang: 'en_US', localService: true };

    class MockUtterance {
      text: string;
      rate = 1;
      lang = '';
      voice: unknown = null;
      constructor(t: string) {
        this.text = t;
      }
    }

    (globalThis as { window: unknown }).window = {
      speechSynthesis: {
        cancel,
        speak,
        getVoices: () => [remoteEsUs, localEsEs, localEsUsUnderscore, localEnUs],
      },
    };
    (globalThis as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = MockUtterance;

    // 1. Explicit 'es' string
    speakText('1/2 + 1/3', 'es');
    const u1 = speak.mock.calls[0][0] as MockUtterance;
    expect(u1.text).toBe('1 sobre 2 más 1 sobre 3');
    expect(u1.lang).toBe('es-US');
    expect(u1.rate).toBe(0.95);
    expect(u1.voice).toBe(localEsUsUnderscore);

    // 2. Options object { lang: 'es' }
    speakText('14 R 2', { lang: 'es' });
    const u2 = speak.mock.calls[1][0] as MockUtterance;
    expect(u2.text).toBe('14 residuo 2');
    expect(u2.lang).toBe('es-US');
    expect(u2.voice).toBe(localEsUsUnderscore);

    // 3. Auto-detect Spanish when lang omitted
    speakText('¿Cuántos libros tiene cada caja? 3 × 4 = 12');
    const u3 = speak.mock.calls[2][0] as MockUtterance;
    expect(u3.text).toBe('¿Cuántos libros tiene cada caja? 3 por 4 es igual a 12');
    expect(u3.lang).toBe('es-US');
    expect(u3.voice).toBe(localEsUsUnderscore);

    // 4. Explicit 'en' overrides auto-detection
    speakText('1/2 + 1/3', 'en');
    const u4 = speak.mock.calls[3][0] as MockUtterance;
    expect(u4.text).toBe('1 over 2 plus 1 over 3');
    expect(u4.lang).toBe('en-US');
    expect(u4.voice).toBe(localEnUs);
  });

  it('falls back from es-US prefix to generic local es voice when no local es-US voice exists', () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    const remoteEsUs = { name: 'Remote ES-US', lang: 'es-US', localService: false };
    const localEsMx = { name: 'Local ES-MX', lang: 'es-MX', localService: true };
    const localEnUs = { name: 'Local EN-US', lang: 'en-US', localService: true };

    class MockUtterance {
      text: string;
      rate = 1;
      lang = '';
      voice: unknown = null;
      constructor(t: string) {
        this.text = t;
      }
    }

    (globalThis as { window: unknown }).window = {
      speechSynthesis: {
        cancel,
        speak,
        getVoices: () => [remoteEsUs, localEnUs, localEsMx],
      },
    };
    (globalThis as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = MockUtterance;

    speakText('1/2', 'es');
    const u = speak.mock.calls[0][0] as MockUtterance;
    expect(u.lang).toBe('es-US');
    expect(u.voice).toBe(localEsMx);
  });
});
