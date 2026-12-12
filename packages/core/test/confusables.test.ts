import { describe, expect, it } from 'vitest';
import { getConfusable, skeletonOf } from '../src/confusables.js';

describe('getConfusable', () => {
  it('maps curated Cyrillic/Greek lookalikes to their ASCII target', () => {
    expect(getConfusable(0x0430)).toMatchObject({ looksLike: 'a', script: 'Cyrillic' }); // а
    expect(getConfusable(0x03bf)).toMatchObject({ looksLike: 'o', script: 'Greek' }); // ο
  });

  it('maps Mathematical Alphanumeric Symbols onto their plain-ASCII letter/digit', () => {
    expect(getConfusable(0x1d400)).toMatchObject({ looksLike: 'A' }); // MATHEMATICAL BOLD CAPITAL A
    expect(getConfusable(0x1d7ce)).toMatchObject({ looksLike: '0' }); // MATHEMATICAL BOLD DIGIT ZERO
  });

  it('maps fullwidth ASCII variants onto their ASCII equivalent', () => {
    expect(getConfusable(0xff21)).toMatchObject({ looksLike: 'A' }); // FULLWIDTH LATIN CAPITAL LETTER A
    expect(getConfusable(0xff41)).toMatchObject({ looksLike: 'a' }); // FULLWIDTH LATIN SMALL LETTER A
  });

  it('returns undefined for characters with no known confusable mapping', () => {
    expect(getConfusable('日'.codePointAt(0)!)).toBeUndefined();
  });
});

describe('skeletonOf', () => {
  it('lowercases plain ASCII', () => {
    expect(skeletonOf('MicroSoft.COM')).toBe('microsoft.com');
  });

  it('maps confusable characters to their ASCII lookalike, producing a brand-matching skeleton', () => {
    expect(skeletonOf('microsоft.com')).toBe('microsoft.com'); // Cyrillic о -> o
    expect(skeletonOf('pаypal.com')).toBe('paypal.com'); // Cyrillic а -> a
    expect(skeletonOf('аррӏе.com')).toBe('apple.com');
  });

  it('passes through unmapped non-ASCII characters unchanged', () => {
    expect(skeletonOf('日本語.jp')).toBe('日本語.jp');
  });
});
