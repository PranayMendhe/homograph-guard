# homograph-guard

Detect Unicode **homograph attacks** (IDN lookalike domains) such as
`microsоft.com` (Cyrillic `о`, U+043E) or `xn--pypal-4ve.com`:

- RFC 3492 Punycode encode/decode, implemented from scratch (no Node
  `punycode`/`url` modules), so it works unmodified in a browser extension.
- Script detection (Latin, Cyrillic, Greek, Armenian, Cherokee, Han,
  Hiragana, Katakana, Hangul, Arabic, Hebrew, Devanagari, Thai, and more)
  and a curated [UTS #39](https://www.unicode.org/reports/tr39/) confusables
  table.
- Brand-skeleton matching against ~100 major brand/bank/tech domains to
  catch lookalikes of `microsoft.com`, `paypal.com`, `hdfcbank.com`, etc.
- RDAP domain-age lookups (`rdap.org`) - newly registered domains are a
  strong phishing signal.
- Zero runtime dependencies.

> **Package name note:** this package publishes as the unscoped
> `homograph-guard` (the name is currently unclaimed on npm). If that ever
> changes before you install it, the scoped fallback is
> `@pranaymendhe/homograph-guard`.

## Install

```bash
npm install homograph-guard
```

## Library usage

```ts
import { inspectDomain, analyzeUrl, toPunycode, fromPunycode } from 'homograph-guard';

toPunycode('https://microsоft.com/login');
// => 'xn--microsft-q2b.com'

fromPunycode('xn--microsft-q2b.com');
// => 'microsоft.com'

const report = inspectDomain('https://microsоft.com/login');
// {
//   hostname: 'microsоft.com',
//   unicode: 'microsоft.com',
//   punycode: 'xn--microsft-q2b.com',
//   isPunycode: false,
//   hasNonAscii: true,
//   scripts: ['Latin', 'Cyrillic', 'Common'],
//   isMixedScript: true,
//   characters: [ ... { char: 'о', codePoint: 'U+043E', script: 'Cyrillic', isConfusable: true, looksLike: 'o' } ... ],
//   skeleton: 'microsoft.com',
//   matchedBrand: 'microsoft.com',
//   riskLevel: 'high',
//   reasons: [ 'domain skeleton matches brand "microsoft.com" but the hostname is not that domain (likely brand spoofing)', ... ]
// }

const withAge = await analyzeUrl('https://microsоft.com/login', { checkAge: true });
console.log(withAge.finalRiskLevel); // 'high'
console.log(withAge.age?.ageDays);   // e.g. 2
```

### API

- `toPunycode(input: string): string` - accepts a bare domain or full URL, returns the ASCII (`xn--`) hostname.
- `fromPunycode(input: string): string` - accepts a bare domain, full URL, or ACE-encoded hostname, returns the decoded Unicode hostname.
- `inspectDomain(input: string): InspectDomainResult` - synchronous script/confusable/brand analysis.
- `checkDomainAge(domain, options?): Promise<CheckDomainAgeResult>` - RDAP lookup; never throws.
- `analyzeUrl(input, options?): Promise<AnalyzeUrlResult>` - combines the two; pass `{ checkAge: true }` to include RDAP.
- `punyEncode(input)` / `punyDecode(input)` - raw RFC 3492 bootstring codec (no `xn--` handling, no hostname parsing).
- `getScript(codePoint)`, `getScripts(text)`, `skeletonOf(text)`, `BRAND_DOMAINS` - lower-level building blocks.

## CLI usage

```bash
npx homograph-guard microsоft.com --age
```

```
  homograph-guard report for microsоft.com
  --------------------------------------------------
  Unicode hostname : microsоft.com
  Punycode form    : xn--microsft-q2b.com
  ...
  Risk level       : HIGH
  Reasons:
    - domain skeleton matches brand "microsoft.com" but the hostname is not that domain (likely brand spoofing)
    - mixes multiple scripts with characters that are visually confusable with Latin letters (classic homograph attack pattern)
  Non-Latin characters:
    "о" U+043E [Cyrillic] looks like "o"

  Domain age (RDAP):
    Registered on  : 2026-12-11T00:00:00Z
    Age (days)     : 2
    Registrar      : Example Registrar
    NEW DOMAIN RED FLAG - registered under 30 days ago
```

Flags: `--age` (RDAP lookup), `--json` (machine-readable output), `--help`.

## Development

```bash
npm install
npm run build      # tsup -> dist/ (ESM + CJS + .d.ts, dual CLI binary)
npm test           # vitest
npm run typecheck  # tsc --noEmit
```

## License

MIT
