import type { ScriptName } from './scripts.js';

export interface ConfusableEntry {
  /** The ASCII (or digit) character(s) this code point visually resembles. */
  looksLike: string;
  script: ScriptName;
}

/**
 * Curated subset of Unicode UTS #39 ("Unicode Security Mechanisms") confusables,
 * focused on code points that are realistically used in IDN homograph attacks
 * against Latin-script brand names. Not an exhaustive port of confusables.txt.
 */
const STATIC_CONFUSABLES: Record<number, ConfusableEntry> = {
  // --- Cyrillic -> Latin ---
  0x0430: { looksLike: 'a', script: 'Cyrillic' }, // а CYRILLIC SMALL LETTER A
  0x0410: { looksLike: 'A', script: 'Cyrillic' }, // А
  0x0435: { looksLike: 'e', script: 'Cyrillic' }, // е CYRILLIC SMALL LETTER IE
  0x0415: { looksLike: 'E', script: 'Cyrillic' }, // Е
  0x043e: { looksLike: 'o', script: 'Cyrillic' }, // о CYRILLIC SMALL LETTER O
  0x041e: { looksLike: 'O', script: 'Cyrillic' }, // О
  0x0440: { looksLike: 'p', script: 'Cyrillic' }, // р CYRILLIC SMALL LETTER ER
  0x0420: { looksLike: 'P', script: 'Cyrillic' }, // Р
  0x0441: { looksLike: 'c', script: 'Cyrillic' }, // с CYRILLIC SMALL LETTER ES
  0x0421: { looksLike: 'C', script: 'Cyrillic' }, // С
  0x0445: { looksLike: 'x', script: 'Cyrillic' }, // х CYRILLIC SMALL LETTER HA
  0x0425: { looksLike: 'X', script: 'Cyrillic' }, // Х
  0x0443: { looksLike: 'y', script: 'Cyrillic' }, // у CYRILLIC SMALL LETTER U
  0x04cf: { looksLike: 'l', script: 'Cyrillic' }, // ӏ CYRILLIC SMALL LETTER PALOCHKA
  0x0456: { looksLike: 'i', script: 'Cyrillic' }, // і CYRILLIC SMALL LETTER BYELORUSSIAN-UKRAINIAN I
  0x0406: { looksLike: 'I', script: 'Cyrillic' }, // І
  0x0455: { looksLike: 's', script: 'Cyrillic' }, // ѕ CYRILLIC SMALL LETTER DZE
  0x0405: { looksLike: 'S', script: 'Cyrillic' }, // Ѕ
  0x0458: { looksLike: 'j', script: 'Cyrillic' }, // ј CYRILLIC SMALL LETTER JE
  0x0408: { looksLike: 'J', script: 'Cyrillic' }, // Ј
  0x04bb: { looksLike: 'h', script: 'Cyrillic' }, // һ CYRILLIC SMALL LETTER SHHA
  0x04ba: { looksLike: 'H', script: 'Cyrillic' }, // Һ
  0x043c: { looksLike: 'm', script: 'Cyrillic' }, // м CYRILLIC SMALL LETTER EM (approximate)
  0x041c: { looksLike: 'M', script: 'Cyrillic' }, // М
  0x0432: { looksLike: 'b', script: 'Cyrillic' }, // в CYRILLIC SMALL LETTER VE (approximate)
  0x0437: { looksLike: '3', script: 'Cyrillic' }, // з CYRILLIC SMALL LETTER ZE (digit lookalike)
  0x0417: { looksLike: '3', script: 'Cyrillic' }, // З

  // --- Greek -> Latin ---
  0x03b1: { looksLike: 'a', script: 'Greek' }, // α GREEK SMALL LETTER ALPHA
  0x0391: { looksLike: 'A', script: 'Greek' }, // Α
  0x03bf: { looksLike: 'o', script: 'Greek' }, // ο GREEK SMALL LETTER OMICRON
  0x039f: { looksLike: 'O', script: 'Greek' }, // Ο
  0x03c1: { looksLike: 'p', script: 'Greek' }, // ρ GREEK SMALL LETTER RHO
  0x03a1: { looksLike: 'P', script: 'Greek' }, // Ρ
  0x03c5: { looksLike: 'u', script: 'Greek' }, // υ GREEK SMALL LETTER UPSILON
  0x03a5: { looksLike: 'Y', script: 'Greek' }, // Υ
  0x03bd: { looksLike: 'v', script: 'Greek' }, // ν GREEK SMALL LETTER NU
  0x039d: { looksLike: 'N', script: 'Greek' }, // Ν
  0x03b9: { looksLike: 'i', script: 'Greek' }, // ι GREEK SMALL LETTER IOTA
  0x0399: { looksLike: 'I', script: 'Greek' }, // Ι
  0x03b5: { looksLike: 'e', script: 'Greek' }, // ε GREEK SMALL LETTER EPSILON
  0x0395: { looksLike: 'E', script: 'Greek' }, // Ε
  0x03ba: { looksLike: 'k', script: 'Greek' }, // κ GREEK SMALL LETTER KAPPA
  0x039a: { looksLike: 'K', script: 'Greek' }, // Κ
  0x03c7: { looksLike: 'x', script: 'Greek' }, // χ GREEK SMALL LETTER CHI
  0x03a7: { looksLike: 'X', script: 'Greek' }, // Χ
  0x03c2: { looksLike: 's', script: 'Greek' }, // ς GREEK SMALL LETTER FINAL SIGMA
  0x0396: { looksLike: 'Z', script: 'Greek' }, // Ζ
  0x03b2: { looksLike: 'b', script: 'Greek' }, // β GREEK SMALL LETTER BETA (approximate)
  0x0392: { looksLike: 'B', script: 'Greek' }, // Β
  0x03c9: { looksLike: 'w', script: 'Greek' }, // ω GREEK SMALL LETTER OMEGA (approximate)

  // --- Armenian -> Latin ---
  0x057d: { looksLike: 'u', script: 'Armenian' }, // ս ARMENIAN SMALL LETTER SEH
  0x0570: { looksLike: 'h', script: 'Armenian' }, // հ ARMENIAN SMALL LETTER HO
  0x0578: { looksLike: 'n', script: 'Armenian' }, // ո ARMENIAN SMALL LETTER VO
  0x0585: { looksLike: 'o', script: 'Armenian' }, // օ ARMENIAN SMALL LETTER OH
  0x0584: { looksLike: 'q', script: 'Armenian' }, // ք ARMENIAN SMALL LETTER KEH
  0x0566: { looksLike: 'q', script: 'Armenian' }, // զ ARMENIAN SMALL LETTER ZA (approximate)

  // --- Cherokee -> Latin (approximate visual matches) ---
  0x13a0: { looksLike: 'D', script: 'Cherokee' }, // Ꭰ CHEROKEE LETTER A
  0x13a1: { looksLike: 'R', script: 'Cherokee' }, // Ꭱ CHEROKEE LETTER E
  0x13a2: { looksLike: 'T', script: 'Cherokee' }, // Ꭲ CHEROKEE LETTER I
  0x13a3: { looksLike: 'O', script: 'Cherokee' }, // Ꭳ CHEROKEE LETTER O
  0x13da: { looksLike: 'W', script: 'Cherokee' }, // Ꮪ CHEROKEE LETTER DO
  0x13d8: { looksLike: 'B', script: 'Cherokee' }, // Ꮘ CHEROKEE LETTER TLV (approximate)

  // --- Latin Extended / IPA -> ASCII Latin ---
  0x0261: { looksLike: 'g', script: 'Latin' }, // ɡ LATIN SMALL LETTER SCRIPT G
  0x0131: { looksLike: 'i', script: 'Latin' }, // ı LATIN SMALL LETTER DOTLESS I
  0x0269: { looksLike: 'i', script: 'Latin' }, // ɩ LATIN SMALL LETTER IOTA
  0x026a: { looksLike: 'I', script: 'Latin' }, // ɪ LATIN LETTER SMALL CAPITAL I
  0x0282: { looksLike: 's', script: 'Latin' }, // ʂ LATIN SMALL LETTER S WITH HOOK
  0x0283: { looksLike: 'f', script: 'Latin' }, // ʃ LATIN SMALL LETTER ESH
  0x026f: { looksLike: 'w', script: 'Latin' }, // ɯ LATIN SMALL LETTER TURNED M
  0x0254: { looksLike: 'o', script: 'Latin' }, // ɔ LATIN SMALL LETTER OPEN O
  0x0250: { looksLike: 'a', script: 'Latin' }, // ɐ LATIN SMALL LETTER TURNED A
  0x028f: { looksLike: 'Y', script: 'Latin' }, // ʏ LATIN LETTER SMALL CAPITAL Y
  0x0287: { looksLike: 't', script: 'Latin' }, // ʇ LATIN SMALL LETTER TURNED T
  0x0279: { looksLike: 'r', script: 'Latin' }, // ɹ LATIN SMALL LETTER TURNED R
  0x0272: { looksLike: 'n', script: 'Latin' }, // ɲ LATIN SMALL LETTER N WITH LEFT HOOK
  0x026d: { looksLike: 'l', script: 'Latin' }, // ɭ LATIN SMALL LETTER L WITH RETROFLEX HOOK
  0x1d05: { looksLike: 'D', script: 'Latin' }, // ᴅ LATIN LETTER SMALL CAPITAL D
  0x1d07: { looksLike: 'E', script: 'Latin' }, // ᴇ LATIN LETTER SMALL CAPITAL E
  0x1d0f: { looksLike: 'O', script: 'Latin' }, // ᴏ LATIN LETTER SMALL CAPITAL O
  0x1d18: { looksLike: 'P', script: 'Latin' }, // ᴘ LATIN LETTER SMALL CAPITAL P
  0x1d1b: { looksLike: 'T', script: 'Latin' }, // ᴛ LATIN LETTER SMALL CAPITAL T
  0x1d22: { looksLike: 'Z', script: 'Latin' }, // ᴢ LATIN LETTER SMALL CAPITAL Z
  0x0251: { looksLike: 'a', script: 'Latin' }, // ɑ LATIN SMALL LETTER ALPHA
  0x0273: { looksLike: 'n', script: 'Latin' }, // ɳ LATIN SMALL LETTER N WITH RETROFLEX HOOK
};

/** Arabic-Indic digits 0-9 -> ASCII digit lookalikes. */
for (let i = 0; i <= 9; i++) {
  STATIC_CONFUSABLES[0x0660 + i] = { looksLike: String(i), script: 'Arabic' };
  STATIC_CONFUSABLES[0x06f0 + i] = { looksLike: String(i), script: 'Arabic' }; // Extended Arabic-Indic
  STATIC_CONFUSABLES[0x0966 + i] = { looksLike: String(i), script: 'Devanagari' };
  STATIC_CONFUSABLES[0x0e50 + i] = { looksLike: String(i), script: 'Thai' };
}

/**
 * Mathematical Alphanumeric Symbols (U+1D400-U+1D7FF): bold/italic/script/
 * fraktur/double-struck/sans-serif/monospace variants of A-Z, a-z, 0-9.
 * Computed rather than hand-tabulated since the block is formulaic; a handful
 * of "holes" in the Script/Fraktur sub-blocks (reserved code points that defer
 * to legacy Letterlike Symbols characters) are not modelled.
 */
function buildMathAlphanumeric(): Record<number, ConfusableEntry> {
  const table: Record<number, ConfusableEntry> = {};
  const script: ScriptName = 'Mathematical Alphanumeric Symbols';

  for (let cp = 0x1d400; cp <= 0x1d7cb; cp++) {
    const idx = cp - 0x1d400;
    const withinStyle = idx % 52;
    const letterIndex = withinStyle % 26;
    const isUpper = withinStyle < 26;
    const letter = String.fromCharCode((isUpper ? 65 : 97) + letterIndex);
    table[cp] = { looksLike: letter, script };
  }

  for (let cp = 0x1d7ce; cp <= 0x1d7ff; cp++) {
    const digit = (cp - 0x1d7ce) % 10;
    table[cp] = { looksLike: String(digit), script };
  }

  return table;
}

/**
 * Fullwidth ASCII variants (U+FF01-U+FF5E) map directly onto ASCII 0x21-0x7E,
 * and halfwidth/fullwidth punctuation includes the dot-like U+FF61/U+FF0E.
 */
function buildFullwidth(): Record<number, ConfusableEntry> {
  const table: Record<number, ConfusableEntry> = {};
  const script: ScriptName = 'Fullwidth';

  for (let cp = 0xff01; cp <= 0xff5e; cp++) {
    table[cp] = { looksLike: String.fromCharCode(cp - 0xfee0), script };
  }

  return table;
}

const CONFUSABLES: Record<number, ConfusableEntry> = {
  ...STATIC_CONFUSABLES,
  ...buildMathAlphanumeric(),
  ...buildFullwidth(),
};

export function getConfusable(codePoint: number): ConfusableEntry | undefined {
  return CONFUSABLES[codePoint];
}

export function isAsciiAlnum(char: string): boolean {
  return /^[a-z0-9]$/i.test(char);
}

/**
 * UTS #39 style "skeleton": maps every character to the ASCII letter/digit it
 * is visually confusable with (if any), lowercases ASCII letters/digits, and
 * passes through everything else (dots, hyphens, unmapped non-ASCII) as-is.
 */
export function skeletonOf(text: string): string {
  let result = '';
  for (const char of Array.from(text)) {
    const cp = char.codePointAt(0)!;
    if (isAsciiAlnum(char)) {
      result += char.toLowerCase();
      continue;
    }
    const confusable = getConfusable(cp);
    if (confusable) {
      result += confusable.looksLike.toLowerCase();
      continue;
    }
    result += char;
  }
  return result;
}
