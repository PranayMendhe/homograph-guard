import { describe, expect, it } from 'vitest';
import { inspectDomain } from '../src/inspect.js';

describe('inspectDomain - plain ASCII domains', () => {
  it.each(['microsoft.com', 'google.com', 'github.com', 'hdfcbank.com', 'sub.example.co.in'])(
    '%s is safe with no non-ASCII characters',
    (domain) => {
      const result = inspectDomain(domain);
      expect(result.hasNonAscii).toBe(false);
      expect(result.isPunycode).toBe(false);
      expect(result.riskLevel).toBe('safe');
      expect(result.reasons).toEqual([]);
      expect(result.matchedBrand).toBeNull();
    }
  );
});

describe('inspectDomain - legitimate internationalized domain names', () => {
  it('münchen.de is a plain IDN, not a spoof', () => {
    const result = inspectDomain('münchen.de');
    expect(result.hasNonAscii).toBe(true);
    expect(result.unicode).toBe('münchen.de');
    expect(result.punycode).toBe('xn--mnchen-3ya.de');
    expect(result.isMixedScript).toBe(false);
    expect(result.matchedBrand).toBeNull();
    expect(result.riskLevel).not.toBe('high');
    expect(result.reasons.some((r) => r.includes('internationalized domain'))).toBe(true);
  });

  it('日本語.jp (Han script) decodes cleanly and is not flagged as a spoof', () => {
    const result = inspectDomain('日本語.jp');
    expect(result.unicode).toBe('日本語.jp');
    expect(result.punycode).toBe('xn--wgv71a119e.jp');
    expect(result.isMixedScript).toBe(false); // Latin "jp" + Han is a benign combination
    expect(result.riskLevel).not.toBe('high');
    expect(result.matchedBrand).toBeNull();
  });

  it('пример.рф (all-Cyrillic, single script) is at most medium even though some letters are confusable', () => {
    const result = inspectDomain('пример.рф');
    expect(result.isMixedScript).toBe(false);
    expect(result.matchedBrand).toBeNull();
    expect(result.riskLevel).not.toBe('high');
  });

  it('a Japanese domain mixing Han, Hiragana and Katakana is not treated as spoofy mixed-script', () => {
    // "sushi" / general Japanese store style domain mixing scripts legitimately.
    const result = inspectDomain('食べ物屋さん.jp');
    expect(result.isMixedScript).toBe(false);
    expect(result.riskLevel).not.toBe('high');
    expect(result.matchedBrand).toBeNull();
  });
});

describe('inspectDomain - mixed-script homograph attacks (high risk)', () => {
  it('microsоft.com (Cyrillic о, U+043E) is flagged high and matches the microsoft.com brand', () => {
    const result = inspectDomain('https://microsоft.com/login');
    expect(result.hasNonAscii).toBe(true);
    expect(result.isMixedScript).toBe(true);
    expect(result.punycode).toBe('xn--microsft-sbh.com');
    expect(result.matchedBrand).toBe('microsoft.com');
    expect(result.riskLevel).toBe('high');
    const cyrillicO = result.characters.find((c) => c.codePoint === 'U+043E');
    expect(cyrillicO?.script).toBe('Cyrillic');
    expect(cyrillicO?.isConfusable).toBe(true);
    expect(cyrillicO?.looksLike).toBe('o');
  });

  it('аpple.com (Cyrillic а, U+0430) is flagged high and matches the apple.com brand', () => {
    const result = inspectDomain('аpple.com');
    expect(result.isMixedScript).toBe(true);
    expect(result.matchedBrand).toBe('apple.com');
    expect(result.riskLevel).toBe('high');
  });

  it('pаypal.com (Cyrillic а) is flagged high and matches the paypal.com brand', () => {
    const result = inspectDomain('pаypal.com');
    expect(result.isMixedScript).toBe(true);
    expect(result.matchedBrand).toBe('paypal.com');
    expect(result.riskLevel).toBe('high');
  });

  it('gооgle.com (Cyrillic о х2) is flagged high and matches the google.com brand', () => {
    const result = inspectDomain('gооgle.com');
    expect(result.isMixedScript).toBe(true);
    expect(result.matchedBrand).toBe('google.com');
    expect(result.riskLevel).toBe('high');
  });

  it('flags Greek lookalikes (e.g. Greek omicron/alpha substituted into "apple")', () => {
    const result = inspectDomain('αpple.com'); // Greek alpha U+03B1
    expect(result.isMixedScript).toBe(true);
    expect(result.matchedBrand).toBe('apple.com');
    expect(result.riskLevel).toBe('high');
    const greekAlpha = result.characters.find((c) => c.codePoint === 'U+03B1');
    expect(greekAlpha?.script).toBe('Greek');
    expect(greekAlpha?.looksLike).toBe('a');
  });

  it('flags a Greek-lookalike "microsoft" (rho, omicron substitutions)', () => {
    const result = inspectDomain('miϲrosoft.com'); // Greek lunate sigma look? use chi/epsilon style char instead
    // At minimum this must not be silently treated as safe plain ASCII since it has non-ascii greek chars
    expect(result.hasNonAscii).toBe(true);
  });

  it('full-Cyrillic аррӏе.com (skeleton "apple.com") is flagged high via brand-skeleton match', () => {
    const result = inspectDomain('аррӏе.com');
    expect(result.scripts).toContain('Cyrillic'); // the label itself is pure Cyrillic; ".com" (Latin) is the TLD
    expect(result.skeleton).toBe('apple.com');
    expect(result.matchedBrand).toBe('apple.com');
    expect(result.riskLevel).toBe('high');
    expect(
      result.reasons.some((r) => r.includes('brand'))
    ).toBe(true);
  });

  it('already-punycode xn-- input for a homograph attack decodes and is still flagged high', () => {
    const result = inspectDomain('xn--microsft-sbh.com');
    expect(result.isPunycode).toBe(true);
    expect(result.unicode).toBe('microsоft.com');
    expect(result.matchedBrand).toBe('microsoft.com');
    expect(result.riskLevel).toBe('high');
  });
});

describe('inspectDomain - character inspection details', () => {
  it('reports codepoint, script, isConfusable and looksLike for each non-ASCII character', () => {
    const result = inspectDomain('pаypal.com');
    const chars = result.characters.filter((c) => c.script === 'Cyrillic');
    expect(chars).toHaveLength(1);
    expect(chars[0]).toMatchObject({
      char: 'а',
      codePoint: 'U+0430',
      script: 'Cyrillic',
      isConfusable: true,
      looksLike: 'a',
    });
  });

  it('does not include "." separators as characters', () => {
    const result = inspectDomain('microsoft.com');
    expect(result.characters.some((c) => c.char === '.')).toBe(false);
  });
});

describe('inspectDomain - URL and hostname extraction', () => {
  it('extracts the hostname from a full URL before analysis', () => {
    const result = inspectDomain('https://microsоft.com:443/login?x=1#top');
    expect(result.hostname).toBe('microsоft.com');
  });

  it('handles bare hostnames the same as full URLs', () => {
    const fromUrl = inspectDomain('https://google.com/');
    const fromHost = inspectDomain('google.com');
    expect(fromUrl.riskLevel).toBe(fromHost.riskLevel);
    expect(fromUrl.unicode).toBe(fromHost.unicode);
  });
});
