/**
 * Hand-rolled RFC 3492 ("Punycode") bootstring codec, plus thin IDNA-ish
 * label helpers. Deliberately has zero dependency on Node's built-in
 * 'punycode' or 'url' modules so this module works unmodified inside a
 * browser extension (service worker / content script) as well as Node.
 */
import { extractHostname, splitLabels } from './url.js';

const BASE = 36;
const TMIN = 1;
const TMAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_N = 128;
const DELIMITER = '-';
const MAX_INT = 0x7fffffff;

function adapt(delta: number, numPoints: number, firstTime: boolean): number {
  let d = firstTime ? Math.floor(delta / DAMP) : Math.floor(delta / 2);
  d += Math.floor(d / numPoints);

  let k = 0;
  while (d > Math.floor(((BASE - TMIN) * TMAX) / 2)) {
    d = Math.floor(d / (BASE - TMIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - TMIN + 1) * d) / (d + SKEW));
}

/** Encodes a generalized variable-length integer digit (0-35) to a basic code point. */
function digitToBasic(digit: number): number {
  // 0-25 -> 'a'-'z', 26-35 -> '0'-'9'
  return digit + 22 + (digit < 26 ? 75 : 0);
}

/** Decodes a basic code point into its digit value (0-35), or BASE if invalid. */
function basicToDigit(codePoint: number): number {
  if (codePoint >= 0x30 && codePoint <= 0x39) return codePoint - 0x30 + 26; // '0'-'9'
  if (codePoint >= 0x41 && codePoint <= 0x5a) return codePoint - 0x41; // 'A'-'Z'
  if (codePoint >= 0x61 && codePoint <= 0x7a) return codePoint - 0x61; // 'a'-'z'
  return BASE;
}

function isBasicCodePoint(codePoint: number): boolean {
  return codePoint < 0x80;
}

/**
 * Decodes a Punycode string (the part after "xn--", or any bootstring
 * payload) into the original sequence of Unicode code points.
 */
export function punyDecode(input: string): string {
  const output: number[] = [];
  let n = INITIAL_N;
  let i = 0;
  let bias = INITIAL_BIAS;

  let basicLength = input.lastIndexOf(DELIMITER);
  if (basicLength < 0) basicLength = 0;

  for (let j = 0; j < basicLength; j++) {
    const codePoint = input.charCodeAt(j);
    if (!isBasicCodePoint(codePoint)) {
      throw new Error('Illegal punycode input: non-basic code point before delimiter');
    }
    output.push(codePoint);
  }

  let index = basicLength > 0 ? basicLength + 1 : 0;
  const inputLength = input.length;

  while (index < inputLength) {
    const oldI = i;
    let w = 1;

    for (let k = BASE; ; k += BASE) {
      if (index >= inputLength) {
        throw new Error('Illegal punycode input: truncated');
      }
      const digit = basicToDigit(input.charCodeAt(index++));
      if (digit >= BASE) {
        throw new Error('Illegal punycode input: invalid digit');
      }
      if (digit > Math.floor((MAX_INT - i) / w)) {
        throw new Error('Punycode overflow');
      }
      i += digit * w;

      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (digit < t) break;
      if (w > Math.floor(MAX_INT / (BASE - t))) {
        throw new Error('Punycode overflow');
      }
      w *= BASE - t;
    }

    const numPoints = output.length + 1;
    bias = adapt(i - oldI, numPoints, oldI === 0);

    if (Math.floor(i / numPoints) > MAX_INT - n) {
      throw new Error('Punycode overflow');
    }
    n += Math.floor(i / numPoints);
    i %= numPoints;

    output.splice(i, 0, n);
    i++;
  }

  return String.fromCodePoint(...output);
}

/**
 * Encodes a Unicode string into its Punycode payload (without the "xn--"
 * prefix).
 */
export function punyEncode(input: string): string {
  const codePoints = Array.from(input).map((ch) => ch.codePointAt(0)!);
  const output: string[] = [];

  let n = INITIAL_N;
  let delta = 0;
  let bias = INITIAL_BIAS;

  const basicCodePoints = codePoints.filter((cp) => isBasicCodePoint(cp));
  const basicLength = basicCodePoints.length;
  let handled = basicLength;

  for (const cp of basicCodePoints) {
    output.push(String.fromCharCode(cp));
  }
  if (basicLength > 0) output.push(DELIMITER);

  const inputLength = codePoints.length;

  while (handled < inputLength) {
    let m = MAX_INT;
    for (const cp of codePoints) {
      if (cp >= n && cp < m) m = cp;
    }

    if (m - n > Math.floor((MAX_INT - delta) / (handled + 1))) {
      throw new Error('Punycode overflow');
    }
    delta += (m - n) * (handled + 1);
    n = m;

    for (const cp of codePoints) {
      if (cp < n) {
        delta++;
        if (delta > MAX_INT) throw new Error('Punycode overflow');
      }
      if (cp === n) {
        let q = delta;
        for (let k = BASE; ; k += BASE) {
          const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
          if (q < t) break;
          const digit = t + ((q - t) % (BASE - t));
          output.push(String.fromCharCode(digitToBasic(digit)));
          q = Math.floor((q - t) / (BASE - t));
        }
        output.push(String.fromCharCode(digitToBasic(q)));
        bias = adapt(delta, handled + 1, handled === basicLength);
        delta = 0;
        handled++;
      }
    }

    delta++;
    n++;
  }

  return output.join('');
}

export function isAscii(text: string): boolean {
  return /^[\x00-\x7f]*$/.test(text);
}

/** Encodes a single domain label to its ACE ("xn--...") form if needed. */
export function encodeLabel(label: string): string {
  if (isAscii(label)) return label;
  return 'xn--' + punyEncode(label);
}

/** Decodes a single ACE-encoded ("xn--...") domain label back to Unicode. */
export function decodeLabel(label: string): string {
  if (!/^xn--/i.test(label)) return label;
  const payload = label.slice(4);
  try {
    return punyDecode(payload);
  } catch {
    return label;
  }
}

export function isPunycodeLabel(label: string): boolean {
  return /^xn--/i.test(label);
}

/**
 * Converts a bare domain or full URL's hostname into its fully ASCII
 * ("xn--...") Punycode form.
 */
export function toPunycode(input: string): string {
  const hostname = extractHostname(input);
  return splitLabels(hostname).map(encodeLabel).join('.');
}

/**
 * Converts a bare domain or full URL's hostname (ASCII/Punycode or already
 * Unicode) into its decoded Unicode form.
 */
export function fromPunycode(input: string): string {
  const hostname = extractHostname(input);
  return splitLabels(hostname).map(decodeLabel).join('.');
}
