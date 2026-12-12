import { describe, expect, it } from 'vitest';
import { punyEncode, punyDecode, toPunycode, fromPunycode, isAscii } from '../src/punycode.js';

describe('punyEncode / punyDecode (RFC 3492 bootstring)', () => {
  // Sample strings from RFC 3492 Appendix.
  const vectors: [string, string][] = [
    ['ليهمابتكلموشعربي؟', 'egbpdaj6bu4bxfgehfvwxn'],
    ['他们为什么不说中文', 'ihqwcrb4cv8a8dqg056pqjye'],
    ['他們爲什麽不說中文', 'ihqwctvzc91f659drss3x8bo0yb'],
    ['Pročprostěnemluvíčesky', 'Proprostnemluvesky-uyb24dma41a'],
    ['למההםפשוטלאמדבריםעברית', '4dbcagdahymbxekheh6e0a7fei0b'],
    ['ひとつにしたいもの', 'n8jubyasttyz4m'],
    ['bücher', 'bcher-kva'],
  ];

  it.each(vectors)('encodes %s -> %s', (unicode, expected) => {
    expect(punyEncode(unicode)).toBe(expected);
  });

  it.each(vectors)('decodes %s -> %s', (unicode, encoded) => {
    expect(punyDecode(encoded)).toBe(unicode);
  });

  it('round-trips arbitrary unicode strings', () => {
    const samples = ['münchen', '日本語', 'пример', ' madeupstring日本', 'ascii-only'];
    for (const sample of samples) {
      expect(punyDecode(punyEncode(sample))).toBe(sample);
    }
  });

  it('isAscii detects pure-ASCII strings', () => {
    expect(isAscii('microsoft.com')).toBe(true);
    expect(isAscii('microsоft.com')).toBe(false);
    expect(isAscii('')).toBe(true);
  });
});

describe('toPunycode / fromPunycode on hostnames and URLs', () => {
  it('leaves ASCII-only hostnames unchanged', () => {
    expect(toPunycode('microsoft.com')).toBe('microsoft.com');
    expect(toPunycode('https://github.com/foo/bar')).toBe('github.com');
    expect(fromPunycode('microsoft.com')).toBe('microsoft.com');
  });

  it('encodes a Cyrillic-lookalike hostname extracted from a full URL', () => {
    expect(toPunycode('https://microsоft.com/login')).toBe('xn--microsft-sbh.com');
  });

  it('decodes xn-- labels back to Unicode', () => {
    expect(fromPunycode('xn--microsft-sbh.com')).toBe('microsоft.com');
    expect(fromPunycode('xn--80akhbyknj4f.xn--p1ai')).toBe('испытание.рф');
  });

  it('round-trips multi-label internationalized domains', () => {
    const unicode = 'münchen.de';
    const punycode = toPunycode(unicode);
    expect(punycode).toBe('xn--mnchen-3ya.de');
    expect(fromPunycode(punycode)).toBe(unicode);
  });

  it('is a no-op on labels that do not need encoding, even mixed with ones that do', () => {
    expect(toPunycode('www.münchen.de')).toBe('www.xn--mnchen-3ya.de');
    expect(fromPunycode('www.xn--mnchen-3ya.de')).toBe('www.münchen.de');
  });

  it('handles already-ASCII xn-- input passed to toPunycode as a pass-through', () => {
    expect(toPunycode('xn--microsft-sbh.com')).toBe('xn--microsft-sbh.com');
  });

  it('strips scheme, userinfo, port, path, query and fragment before encoding', () => {
    expect(toPunycode('https://user:pass@münchen.de:8443/path?x=1#frag')).toBe('xn--mnchen-3ya.de');
  });
});
