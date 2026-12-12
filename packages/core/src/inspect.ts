import { extractHostname, splitLabels } from './url.js';
import { decodeLabel, encodeLabel, isPunycodeLabel } from './punycode.js';
import { getScript, getScripts, isBenignScriptMix, type ScriptName } from './scripts.js';
import { getConfusable, skeletonOf } from './confusables.js';
import { findBrandBySkeletonLabel, getRegistrableLabel } from './brands.js';

export type RiskLevel = 'safe' | 'low' | 'medium' | 'high';

export interface InspectedCharacter {
  char: string;
  codePoint: string;
  script: ScriptName;
  isConfusable: boolean;
  looksLike?: string;
}

export interface InspectDomainResult {
  hostname: string;
  unicode: string;
  punycode: string;
  isPunycode: boolean;
  hasNonAscii: boolean;
  scripts: ScriptName[];
  isMixedScript: boolean;
  characters: InspectedCharacter[];
  skeleton: string;
  matchedBrand: string | null;
  riskLevel: RiskLevel;
  reasons: string[];
}

const RISK_ORDER: RiskLevel[] = ['safe', 'low', 'medium', 'high'];

function escalate(current: RiskLevel, next: RiskLevel): RiskLevel {
  return RISK_ORDER.indexOf(next) > RISK_ORDER.indexOf(current) ? next : current;
}

function inspectCharacters(text: string): InspectedCharacter[] {
  const characters: InspectedCharacter[] = [];
  for (const char of Array.from(text)) {
    if (char === '.') continue;
    const codePoint = char.codePointAt(0)!;
    const confusable = getConfusable(codePoint);
    characters.push({
      char,
      codePoint: 'U+' + codePoint.toString(16).toUpperCase().padStart(4, '0'),
      script: getScript(codePoint),
      isConfusable: Boolean(confusable),
      looksLike: confusable?.looksLike,
    });
  }
  return characters;
}

export function inspectDomain(input: string): InspectDomainResult {
  const rawHostname = extractHostname(input);
  const rawLabels = splitLabels(rawHostname);
  const isPunycode = rawLabels.some(isPunycodeLabel);

  const unicodeLabels = rawLabels.map(decodeLabel);
  const unicode = unicodeLabels.join('.');
  const punycode = unicodeLabels.map(encodeLabel).join('.');
  const hostname = rawHostname;

  const hasNonAscii = /[^\x00-\x7f]/.test(unicode);
  const characters = inspectCharacters(unicode);

  const scriptSet = getScripts(unicode);
  const scripts = [...scriptSet];
  const isMixedScript = hasNonAscii && !isBenignScriptMix(scriptSet);
  const hasConfusables = characters.some((c) => c.isConfusable);

  const skeletonLabels = unicodeLabels.map(skeletonOf);
  const skeleton = skeletonLabels.join('.');

  const registrableSkeletonLabel = getRegistrableLabel(skeletonLabels);
  const brandMatch = registrableSkeletonLabel
    ? findBrandBySkeletonLabel(registrableSkeletonLabel)
    : undefined;
  const matchedBrand =
    brandMatch && brandMatch.domain !== unicode.toLowerCase() ? brandMatch.domain : null;

  let riskLevel: RiskLevel = 'safe';
  const reasons: string[] = [];

  if (matchedBrand) {
    riskLevel = escalate(riskLevel, 'high');
    reasons.push(
      `domain skeleton matches brand "${matchedBrand}" but the hostname is not that domain (likely brand spoofing)`
    );
  }

  if (isMixedScript && hasConfusables) {
    riskLevel = escalate(riskLevel, 'high');
    reasons.push(
      'mixes multiple scripts with characters that are visually confusable with Latin letters (classic homograph attack pattern)'
    );
  } else if (isMixedScript) {
    riskLevel = escalate(riskLevel, 'medium');
    reasons.push('domain mixes multiple unrelated scripts within one hostname');
  } else if (hasConfusables && hasNonAscii) {
    riskLevel = escalate(riskLevel, 'medium');
    reasons.push('contains characters that are visually confusable with Latin letters');
  }

  if (hasNonAscii && reasons.length === 0) {
    riskLevel = escalate(riskLevel, 'low');
    reasons.push('internationalized domain name (IDN) - not inherently malicious but worth a careful look');
  }

  return {
    hostname,
    unicode,
    punycode,
    isPunycode,
    hasNonAscii,
    scripts,
    isMixedScript,
    characters,
    skeleton,
    matchedBrand,
    riskLevel,
    reasons,
  };
}
