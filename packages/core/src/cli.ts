import { analyzeUrl } from './analyze.js';
import type { RiskLevel } from './inspect.js';

const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

function colorFor(risk: RiskLevel): string {
  switch (risk) {
    case 'high':
      return COLORS.red;
    case 'medium':
      return COLORS.yellow;
    case 'low':
      return COLORS.cyan;
    default:
      return COLORS.green;
  }
}

function paint(text: string, color: string): string {
  return `${color}${text}${COLORS.reset}`;
}

function printUsage(): void {
  console.log(`
${paint('homograph-guard', COLORS.bold)} - detect Unicode homograph / IDN lookalike domains

Usage:
  homograph-guard <url-or-domain> [--age] [--json]

Options:
  --age     Also perform an RDAP domain-age lookup (newly registered domains raise risk)
  --json    Print machine-readable JSON instead of formatted text
  --help    Show this help text
`);
}

export async function run(argv: string[]): Promise<number> {
  const args = argv.filter((a) => !a.startsWith('--'));
  const flags = new Set(argv.filter((a) => a.startsWith('--')));

  if (flags.has('--help')) {
    printUsage();
    return 0;
  }

  if (args.length === 0) {
    printUsage();
    return 1;
  }

  const target = args[0];
  const result = await analyzeUrl(target, { checkAge: flags.has('--age') });

  if (flags.has('--json')) {
    console.log(JSON.stringify(result, null, 2));
    return result.finalRiskLevel === 'high' ? 2 : 0;
  }

  const color = colorFor(result.finalRiskLevel);
  console.log('');
  console.log(paint(`  homograph-guard report for ${target}`, COLORS.bold));
  console.log('  ' + '-'.repeat(50));
  console.log(`  Unicode hostname : ${result.unicode}`);
  console.log(`  Punycode form    : ${result.punycode}`);
  console.log(`  Was Punycode in  : ${result.isPunycode}`);
  console.log(`  Non-ASCII?       : ${result.hasNonAscii}`);
  console.log(`  Scripts          : ${result.scripts.join(', ')}`);
  console.log(`  Mixed scripts?   : ${result.isMixedScript}`);
  console.log(`  Skeleton         : ${result.skeleton}`);
  console.log(`  Matched brand    : ${result.matchedBrand ?? '(none)'}`);
  console.log(`  Risk level       : ${paint(result.finalRiskLevel.toUpperCase(), color)}`);

  if (result.finalReasons.length > 0) {
    console.log(`  Reasons:`);
    for (const reason of result.finalReasons) {
      console.log(paint(`    - ${reason}`, color));
    }
  }

  const suspiciousChars = result.characters.filter((c) => c.script !== 'Latin' && c.script !== 'Common');
  if (suspiciousChars.length > 0) {
    console.log(`  Non-Latin characters:`);
    for (const c of suspiciousChars) {
      const flag = c.isConfusable ? paint(`looks like "${c.looksLike}"`, COLORS.magenta) : '';
      console.log(`    "${c.char}" ${c.codePoint} [${c.script}] ${flag}`);
    }
  }

  if (result.age) {
    console.log('');
    console.log(paint('  Domain age (RDAP):', COLORS.bold));
    if (result.age.ok) {
      console.log(`    Registered on  : ${result.age.createdAt}`);
      console.log(`    Age (days)     : ${result.age.ageDays}`);
      console.log(`    Registrar      : ${result.age.registrar ?? '(unknown)'}`);
      if (result.age.isNewlyRegistered) {
        console.log(paint('    NEW DOMAIN RED FLAG - registered under 30 days ago', COLORS.red));
      } else if (result.age.isRecent) {
        console.log(paint('    Recently registered domain (under 90 days)', COLORS.yellow));
      }
    } else {
      console.log(paint(`    RDAP lookup failed: ${result.age.error}`, COLORS.dim));
    }
  }

  console.log('');
  return result.finalRiskLevel === 'high' ? 2 : 0;
}
