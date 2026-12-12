import { describe, expect, it } from 'vitest';
import { extractHostname, normalizeLabelSeparators, splitLabels } from '../src/url.js';

describe('extractHostname', () => {
  it('accepts a bare domain', () => {
    expect(extractHostname('microsoft.com')).toBe('microsoft.com');
  });

  it('strips scheme and path from a full URL', () => {
    expect(extractHostname('https://microsoft.com/login?x=1#top')).toBe('microsoft.com');
    expect(extractHostname('http://microsoft.com')).toBe('microsoft.com');
  });

  it('strips a protocol-relative prefix', () => {
    expect(extractHostname('//microsoft.com/path')).toBe('microsoft.com');
  });

  it('strips userinfo', () => {
    expect(extractHostname('https://user:pass@microsoft.com/')).toBe('microsoft.com');
  });

  it('strips a port', () => {
    expect(extractHostname('https://microsoft.com:8443/')).toBe('microsoft.com');
    expect(extractHostname('microsoft.com:443')).toBe('microsoft.com');
  });

  it('handles bracketed IPv6 hosts', () => {
    expect(extractHostname('https://[::1]:8080/path')).toBe('::1');
  });

  it('lowercases the result', () => {
    expect(extractHostname('https://MicroSoft.COM/Login')).toBe('microsoft.com');
  });

  it('combines userinfo, port, path, query and fragment', () => {
    expect(extractHostname('https://user:pass@MicroSoft.com:8443/a/b?q=1#frag')).toBe('microsoft.com');
  });

  it('returns an empty string for empty input', () => {
    expect(extractHostname('')).toBe('');
    expect(extractHostname('   ')).toBe('');
  });
});

describe('normalizeLabelSeparators / splitLabels', () => {
  it('treats IDEOGRAPHIC FULL STOP, FULLWIDTH FULL STOP and HALFWIDTH IDEOGRAPHIC FULL STOP as "."', () => {
    expect(normalizeLabelSeparators('日本語。jp')).toBe('日本語.jp');
    expect(normalizeLabelSeparators('微软．com')).toBe('微软.com');
    expect(normalizeLabelSeparators('微软｡com')).toBe('微软.com');
  });

  it('splits hostnames into labels and drops empty labels', () => {
    expect(splitLabels('www.microsoft.com')).toEqual(['www', 'microsoft', 'com']);
    expect(splitLabels('microsoft.com.')).toEqual(['microsoft', 'com']);
  });

  it('splits using mixed-width separators', () => {
    expect(splitLabels('日本語。jp')).toEqual(['日本語', 'jp']);
  });
});
