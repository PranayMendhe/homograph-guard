import { describe, expect, it } from 'vitest';
import { getScript, getScripts, isBenignScriptMix } from '../src/scripts.js';

describe('getScript', () => {
  it('identifies Latin, Cyrillic, Greek and Han code points', () => {
    expect(getScript('a'.codePointAt(0)!)).toBe('Latin');
    expect(getScript(0x0430)).toBe('Cyrillic'); // а
    expect(getScript(0x03b1)).toBe('Greek'); // α
    expect(getScript(0x65e5)).toBe('Han'); // 日
    expect(getScript(0x3042)).toBe('Hiragana'); // あ
    expect(getScript(0x30a2)).toBe('Katakana'); // ア
    expect(getScript(0xac00)).toBe('Hangul'); // 가
  });

  it('classifies ASCII digits and punctuation as Common', () => {
    expect(getScript('.'.codePointAt(0)!)).toBe('Common');
    expect(getScript('5'.codePointAt(0)!)).toBe('Common');
  });
});

describe('getScripts', () => {
  it('collects the distinct scripts used across a string', () => {
    const scripts = getScripts('microsоft.com');
    expect(scripts.has('Latin')).toBe(true);
    expect(scripts.has('Cyrillic')).toBe(true);
    expect(scripts.has('Common')).toBe(true);
  });
});

describe('isBenignScriptMix', () => {
  it('treats a single significant script as benign', () => {
    expect(isBenignScriptMix(new Set(['Latin', 'Common']))).toBe(true);
  });

  it('treats Han+Hiragana+Katakana (Japanese) as benign', () => {
    expect(isBenignScriptMix(new Set(['Han', 'Hiragana', 'Katakana']))).toBe(true);
  });

  it('treats Latin+Han as benign', () => {
    expect(isBenignScriptMix(new Set(['Latin', 'Han']))).toBe(true);
  });

  it('does not treat Latin+Cyrillic as benign (classic homograph pattern)', () => {
    expect(isBenignScriptMix(new Set(['Latin', 'Cyrillic']))).toBe(false);
  });

  it('does not treat Latin+Greek as benign', () => {
    expect(isBenignScriptMix(new Set(['Latin', 'Greek']))).toBe(false);
  });
});
