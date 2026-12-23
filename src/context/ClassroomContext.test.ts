import { describe, expect, it, vi } from 'vitest';
import { applyKeypadFallback } from './ClassroomContext.tsx';

function makeMockInput(type: string, value = '', opts: { readOnly?: boolean; disabled?: boolean } = {}) {
  const dispatchEvent = vi.fn(() => true);
  return {
    tagName: 'INPUT',
    type,
    value,
    readOnly: opts.readOnly ?? false,
    disabled: opts.disabled ?? false,
    dispatchEvent,
  } as unknown as Element & { value: string; dispatchEvent: ReturnType<typeof vi.fn> };
}

describe('applyKeypadFallback', () => {
  it('appends digits, decimal point, backspace, and clear on text-like inputs', () => {
    const input = makeMockInput('text', '4');
    expect(applyKeypadFallback(input, '.')).toBe(true);
    expect(input.value).toBe('4.');
    expect(applyKeypadFallback(input, '5')).toBe(true);
    expect(input.value).toBe('4.5');
    // Second decimal point is ignored cleanly
    expect(applyKeypadFallback(input, '.')).toBe(true);
    expect(input.value).toBe('4.5');
    expect(applyKeypadFallback(input, 'BACKSPACE')).toBe(true);
    expect(input.value).toBe('4.');
    expect(applyKeypadFallback(input, 'CLEAR')).toBe(true);
    expect(input.value).toBe('');
    expect(input.dispatchEvent).toHaveBeenCalled();
  });

  it('ignores "." on type="number" inputs so existing digits are not cleared by invalid "4." state', () => {
    const numInput = makeMockInput('number', '4');
    expect(applyKeypadFallback(numInput, '.')).toBe(false);
    expect(numInput.value).toBe('4');
    expect(applyKeypadFallback(numInput, '2')).toBe(true);
    expect(numInput.value).toBe('42');
  });

  it('never mutates range, checkbox, radio, readOnly, disabled, or non-input elements', () => {
    for (const type of ['range', 'checkbox', 'radio', 'button', 'submit']) {
      const el = makeMockInput(type, '5');
      expect(applyKeypadFallback(el, '9')).toBe(false);
      expect(el.value).toBe('5');
    }

    const readOnlyEl = makeMockInput('text', '12', { readOnly: true });
    expect(applyKeypadFallback(readOnlyEl, '3')).toBe(false);
    expect(readOnlyEl.value).toBe('12');

    const disabledEl = makeMockInput('text', '12', { disabled: true });
    expect(applyKeypadFallback(disabledEl, '3')).toBe(false);
    expect(disabledEl.value).toBe('12');

    const buttonEl = { tagName: 'BUTTON', value: 'go' } as unknown as Element;
    expect(applyKeypadFallback(buttonEl, '3')).toBe(false);
    expect(applyKeypadFallback(null, '3')).toBe(false);
  });
});
