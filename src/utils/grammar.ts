const CONSONANT_SOUND_VOWEL_PREFIX =
  /^(?:unit\w*|use\w*|usual\w*|one\w*|once|uni(?:corn|form|que|versal|verse|ty|ted|lateral|t\b)\w*|euro\w*|utensil\w*|ukulele\w*)$/i;

const SILENT_H_PREFIX = /^(?:hour\w*|honest\w*|honor\w*|heir\w*)$/i;

const VOWEL_SOUND_LETTER_PREFIX = /^(?:[FHLMNRSX])(?:-|$|\s)/i;

const VOWEL_SOUND_LEADING_INT = /^(?:8|11(?![0-9])|18(?![0-9]))/;

/**
 * Returns the appropriate English indefinite article ("a" / "an", or capitalized "A" / "An")
 * for a dynamically interpolated phrase. Handles silent-h words, consonant-sound "u" words
 * (unit, one), vowel-sound letters ("L-shaped", "x-axis"), and leading integers (8, 8.x, 80, 800, 11, 18).
 */
export function withIndefiniteArticle(phrase: string | number, capitalize = false): string {
  const trimmed = String(phrase).trim();
  if (!trimmed) return capitalize ? 'A' : 'a';

  // Strip leading quotes or punctuation
  const stripped = trimmed.replace(/^["'“”‘’(]+/, '');
  const firstToken = stripped.split(/\s+/)[0] ?? stripped;
  const alphaToken = firstToken.replace(/[^a-zA-Z-]/g, '');
  const baseWord = alphaToken.split('-')[0] ?? alphaToken;

  let useAn = false;
  if (VOWEL_SOUND_LEADING_INT.test(firstToken)) {
    useAn = true;
  } else if (VOWEL_SOUND_LETTER_PREFIX.test(firstToken)) {
    useAn = true;
  } else if (SILENT_H_PREFIX.test(baseWord)) {
    useAn = true;
  } else if (/^[aeiou]/i.test(baseWord) && !CONSONANT_SOUND_VOWEL_PREFIX.test(baseWord)) {
    useAn = true;
  }

  if (capitalize) return useAn ? 'An' : 'A';
  return useAn ? 'an' : 'a';
}

/**
 * Formats `${withIndefiniteArticle(phrase)} ${phrase}` with trimmed whitespace.
 */
export function articlePhrase(phrase: string | number, capitalize = false): string {
  const trimmed = String(phrase).trim();
  return `${withIndefiniteArticle(trimmed, capitalize)} ${trimmed}`;
}

/**
 * Formats a count with correct singular/plural noun agreement (e.g. `1 meter`, `3 meters`).
 */
export function pluralizeCount(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
