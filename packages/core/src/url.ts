/**
 * Minimal hostname extraction that accepts either a bare domain or a full URL,
 * without relying on Node's 'url' module (so this file is portable to a
 * browser extension content/background script).
 */

const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;

export function extractHostname(input: string): string {
  let rest = input.trim();
  if (rest.length === 0) return '';

  const schemeMatch = rest.match(SCHEME_RE);
  if (schemeMatch) {
    rest = rest.slice(schemeMatch[0].length);
  } else if (rest.startsWith('//')) {
    rest = rest.slice(2);
  }

  const authorityEnd = rest.search(/[/?#]/);
  let authority = authorityEnd === -1 ? rest : rest.slice(0, authorityEnd);

  const atIndex = authority.lastIndexOf('@');
  if (atIndex !== -1) {
    authority = authority.slice(atIndex + 1);
  }

  if (authority.startsWith('[')) {
    const closeIndex = authority.indexOf(']');
    if (closeIndex !== -1) {
      return authority.slice(1, closeIndex).toLowerCase();
    }
  }

  authority = authority.replace(/:\d+$/, '');
  return authority.toLowerCase();
}

/** Label separators that IDNA treats as equivalent to U+002E FULL STOP. */
const LABEL_SEPARATORS = /[。．｡]/g;

export function normalizeLabelSeparators(hostname: string): string {
  return hostname.replace(LABEL_SEPARATORS, '.');
}

export function splitLabels(hostname: string): string[] {
  return normalizeLabelSeparators(hostname)
    .split('.')
    .filter((label) => label.length > 0);
}
