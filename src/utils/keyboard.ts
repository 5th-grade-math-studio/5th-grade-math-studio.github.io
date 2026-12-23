const EDITABLE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isEditableNode(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false;

  if (typeof HTMLInputElement !== 'undefined' && node instanceof HTMLInputElement) return true;
  if (typeof HTMLTextAreaElement !== 'undefined' && node instanceof HTMLTextAreaElement) return true;
  if (typeof HTMLSelectElement !== 'undefined' && node instanceof HTMLSelectElement) return true;
  if (typeof HTMLElement !== 'undefined' && node instanceof HTMLElement && node.isContentEditable) return true;

  const candidate = node as {
    tagName?: unknown;
    isContentEditable?: unknown;
    contentEditable?: unknown;
    getAttribute?: (name: string) => string | null;
  };

  if (typeof candidate.tagName === 'string' && EDITABLE_TAG_NAMES.has(candidate.tagName.toUpperCase())) {
    return true;
  }

  if (candidate.isContentEditable === true) {
    return true;
  }

  if (typeof candidate.contentEditable === 'string') {
    const ce = candidate.contentEditable.toLowerCase();
    if (ce === 'true' || ce === 'plaintext-only' || ce === '') {
      return true;
    }
  }

  if (typeof candidate.getAttribute === 'function') {
    const attr = candidate.getAttribute('contenteditable');
    if (attr !== null) {
      const normalized = attr.toLowerCase();
      if (normalized === '' || normalized === 'true' || normalized === 'plaintext-only') {
        return true;
      }
    }
  }

  return false;
}

/**
 * Guards global keyboard shortcuts (such as Demo ArrowLeft / ArrowRight step navigation)
 * so they do not hijack typing, dropdown selection, range sliders, or contentEditable regions.
 */
export function isEditableEventTarget(event: { target: EventTarget | null }): boolean {
  if (isEditableNode(event.target)) {
    return true;
  }

  if (typeof document !== 'undefined' && isEditableNode(document.activeElement)) {
    return true;
  }

  return false;
}
