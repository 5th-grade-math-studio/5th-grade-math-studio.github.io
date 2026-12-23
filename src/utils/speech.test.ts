import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatMathForSpeech, isSpeechSupported, speakText, stopSpeaking } from './speech.ts';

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
