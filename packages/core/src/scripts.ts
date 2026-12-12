/**
 * Minimal Unicode script detection by code point range.
 * Not a full UCD port - covers the scripts relevant to homograph/IDN spoofing.
 */

export type ScriptName =
  | 'Common'
  | 'Latin'
  | 'Cyrillic'
  | 'Greek'
  | 'Armenian'
  | 'Cherokee'
  | 'Han'
  | 'Hiragana'
  | 'Katakana'
  | 'Hangul'
  | 'Arabic'
  | 'Hebrew'
  | 'Devanagari'
  | 'Thai'
  | 'Mathematical Alphanumeric Symbols'
  | 'Fullwidth'
  | 'Unknown';

interface Range {
  start: number;
  end: number;
  script: ScriptName;
}

// Ordered; first match wins. Ranges intentionally do not need to be exhaustive
// per-script - they target blocks that actually show up in domain name spoofing.
const RANGES: Range[] = [
  // Common: ASCII digits/punctuation/hyphen/dot and general separators used in domains
  { start: 0x0000, end: 0x0040, script: 'Common' }, // control, digits, punctuation incl. '.'
  { start: 0x005b, end: 0x0060, script: 'Common' },
  { start: 0x007b, end: 0x007f, script: 'Common' },
  { start: 0x00a0, end: 0x00bf, script: 'Common' }, // Latin-1 punctuation/symbols
  { start: 0x2000, end: 0x206f, script: 'Common' }, // General Punctuation
  { start: 0x3000, end: 0x303f, script: 'Common' }, // CJK Symbols and Punctuation (incl. U+3002)

  // Latin
  { start: 0x0041, end: 0x005a, script: 'Latin' },
  { start: 0x0061, end: 0x007a, script: 'Latin' },
  { start: 0x00c0, end: 0x00ff, script: 'Latin' }, // Latin-1 Supplement letters
  { start: 0x0100, end: 0x017f, script: 'Latin' }, // Latin Extended-A
  { start: 0x0180, end: 0x024f, script: 'Latin' }, // Latin Extended-B
  { start: 0x0250, end: 0x02af, script: 'Latin' }, // IPA Extensions
  { start: 0x1e00, end: 0x1eff, script: 'Latin' }, // Latin Extended Additional
  { start: 0x2c60, end: 0x2c7f, script: 'Latin' }, // Latin Extended-C
  { start: 0xa720, end: 0xa7ff, script: 'Latin' }, // Latin Extended-D

  // Cyrillic
  { start: 0x0400, end: 0x04ff, script: 'Cyrillic' },
  { start: 0x0500, end: 0x052f, script: 'Cyrillic' }, // Cyrillic Supplement
  { start: 0x2de0, end: 0x2dff, script: 'Cyrillic' }, // Cyrillic Extended-A
  { start: 0xa640, end: 0xa69f, script: 'Cyrillic' }, // Cyrillic Extended-B

  // Greek
  { start: 0x0370, end: 0x03ff, script: 'Greek' },
  { start: 0x1f00, end: 0x1fff, script: 'Greek' }, // Greek Extended

  // Armenian
  { start: 0x0530, end: 0x058f, script: 'Armenian' },

  // Hebrew
  { start: 0x0590, end: 0x05ff, script: 'Hebrew' },

  // Arabic
  { start: 0x0600, end: 0x06ff, script: 'Arabic' },
  { start: 0x0750, end: 0x077f, script: 'Arabic' },

  // Devanagari
  { start: 0x0900, end: 0x097f, script: 'Devanagari' },

  // Thai
  { start: 0x0e00, end: 0x0e7f, script: 'Thai' },

  // Cherokee
  { start: 0x13a0, end: 0x13ff, script: 'Cherokee' },
  { start: 0xab70, end: 0xabbf, script: 'Cherokee' }, // Cherokee Supplement

  // Hangul
  { start: 0xac00, end: 0xd7a3, script: 'Hangul' },
  { start: 0x1100, end: 0x11ff, script: 'Hangul' }, // Jamo

  // Hiragana / Katakana
  { start: 0x3040, end: 0x309f, script: 'Hiragana' },
  { start: 0x30a0, end: 0x30ff, script: 'Katakana' },

  // Han
  { start: 0x4e00, end: 0x9fff, script: 'Han' },
  { start: 0x3400, end: 0x4dbf, script: 'Han' }, // Extension A
  { start: 0xf900, end: 0xfaff, script: 'Han' }, // Compatibility Ideographs

  // Mathematical Alphanumeric Symbols (used as Latin-lookalikes, not a "real" script in domains)
  { start: 0x1d400, end: 0x1d7ff, script: 'Mathematical Alphanumeric Symbols' },

  // Fullwidth / Halfwidth forms
  { start: 0xff00, end: 0xff60, script: 'Fullwidth' },
  { start: 0xffe0, end: 0xffe6, script: 'Fullwidth' },
  { start: 0xff61, end: 0xff9f, script: 'Fullwidth' }, // halfwidth katakana incl. U+FF61
];

export function getScript(codePoint: number): ScriptName {
  for (const range of RANGES) {
    if (codePoint >= range.start && codePoint <= range.end) {
      return range.script;
    }
  }
  return 'Unknown';
}

export function getScripts(text: string): Set<ScriptName> {
  const scripts = new Set<ScriptName>();
  for (const char of Array.from(text)) {
    const cp = char.codePointAt(0)!;
    scripts.add(getScript(cp));
  }
  return scripts;
}

/**
 * Scripts that commonly and legitimately co-occur in the same label without
 * implying a spoofing attempt (e.g. Japanese text mixing Han/Hiragana/Katakana,
 * or Latin punctuation/digits alongside any other script).
 */
const BENIGN_COMBINATIONS: ScriptName[][] = [
  ['Han', 'Hiragana', 'Katakana'],
  ['Han', 'Hangul'],
  ['Latin', 'Han'],
  ['Latin', 'Hiragana'],
  ['Latin', 'Katakana'],
  ['Latin', 'Hangul'],
  ['Latin', 'Han', 'Hiragana', 'Katakana'],
];

export function isBenignScriptMix(scripts: Set<ScriptName>): boolean {
  const significant = [...scripts].filter((s) => s !== 'Common');
  if (significant.length <= 1) return true;

  return BENIGN_COMBINATIONS.some((combo) => significant.every((s) => combo.includes(s)));
}
