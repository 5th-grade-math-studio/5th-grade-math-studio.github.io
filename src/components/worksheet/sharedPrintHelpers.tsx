import type { SupportedLanguage } from '../../math/spanishRemixLabels.ts';

export const POWER_COLS = ['TTh', 'Th', 'H', 'T', 'O', '.', 't', 'h', 'th'] as const;
export const POWER_COLS_ES = ['DM', 'UM', 'C', 'D', 'U', '.', 'd', 'c', 'm'] as const;

export const PRINT_BOX_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  7: 'grid-cols-7',
  8: 'grid-cols-8',
};

export const PRINT_AREA_COLS: Record<number, string> = {
  1: 'print-area-cols-1',
  2: 'print-area-cols-2',
  3: 'print-area-cols-3',
  4: 'print-area-cols-4',
  5: 'print-area-cols-5',
};

export const BOX_DIV_PLACE_LABELS = ['TTh', 'Th', 'H', 'T', 'O'];
export const BOX_DIV_PLACE_LABELS_ES = ['DM', 'UM', 'C', 'D', 'U'];

export function getPowerCols(lang: SupportedLanguage = 'en'): readonly string[] {
  return lang === 'es' ? POWER_COLS_ES : POWER_COLS;
}

export function getBoxDivPlaceLabels(lang: SupportedLanguage = 'en'): readonly string[] {
  return lang === 'es' ? BOX_DIV_PLACE_LABELS_ES : BOX_DIV_PLACE_LABELS;
}

export function mapDecimalToPowerCols(
  raw: string,
  lang: SupportedLanguage = 'en'
): Record<string, string> {
  const cleaned = raw.trim().replace(/,/g, '');
  const [intPartRaw, fracPart = ''] = cleaned.split('.');
  const intPart = intPartRaw || '0';
  const out: Record<string, string> = {};

  const wholeNames = lang === 'es' ? ['U', 'D', 'C', 'UM', 'DM'] : ['O', 'T', 'H', 'Th', 'TTh'];
  for (let i = 0; i < intPart.length && i < wholeNames.length; i++) {
    out[wholeNames[i]] = intPart[intPart.length - 1 - i];
  }

  const fracNames = lang === 'es' ? ['d', 'c', 'm'] : ['t', 'h', 'th'];
  for (let i = 0; i < fracPart.length && i < fracNames.length; i++) {
    out[fracNames[i]] = fracPart[i];
  }

  return out;
}

export function formatClockLabel(hour: number, minute: number): string {
  const h = ((hour % 12) + 12) % 12 || 12;
  const m = Math.max(0, Math.min(59, Math.round(minute)));
  return `${h}:${String(m).padStart(2, '0')}`;
}
