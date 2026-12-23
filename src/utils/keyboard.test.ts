import { afterEach, describe, expect, it } from 'vitest';
import { isEditableEventTarget } from './keyboard.ts';

describe('isEditableEventTarget', () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDocument;
    }
  });

  it('returns true for input, textarea, select, and contentEditable targets', () => {
    expect(isEditableEventTarget({ target: { tagName: 'INPUT' } as unknown as EventTarget })).toBe(true);
    expect(isEditableEventTarget({ target: { tagName: 'textarea' } as unknown as EventTarget })).toBe(true);
    expect(isEditableEventTarget({ target: { tagName: 'Select' } as unknown as EventTarget })).toBe(true);
    expect(
      isEditableEventTarget({ target: { tagName: 'DIV', isContentEditable: true } as unknown as EventTarget })
    ).toBe(true);
    expect(
      isEditableEventTarget({
        target: {
          tagName: 'DIV',
          getAttribute: (name: string) => (name === 'contenteditable' ? 'true' : null),
        } as unknown as EventTarget,
      })
    ).toBe(true);
  });

  it('checks document.activeElement when event.target is non-editable (e.g. window/body)', () => {
    (globalThis as { document?: unknown }).document = {
      activeElement: { tagName: 'INPUT' },
    };
    expect(isEditableEventTarget({ target: { tagName: 'BODY' } as unknown as EventTarget })).toBe(true);

    (globalThis as { document?: unknown }).document = {
      activeElement: { tagName: 'DIV', isContentEditable: true },
    };
    expect(isEditableEventTarget({ target: null })).toBe(true);
  });

  it('returns false for buttons, divs, null targets, and non-editable active elements', () => {
    (globalThis as { document?: unknown }).document = {
      activeElement: { tagName: 'BUTTON', isContentEditable: false },
    };
    expect(isEditableEventTarget({ target: { tagName: 'BUTTON' } as unknown as EventTarget })).toBe(false);
    expect(isEditableEventTarget({ target: { tagName: 'DIV', isContentEditable: false } as unknown as EventTarget })).toBe(
      false
    );
    expect(isEditableEventTarget({ target: null })).toBe(false);
  });
});
