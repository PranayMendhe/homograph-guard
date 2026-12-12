# homograph-guard

Detect Unicode **homograph attacks** - lookalike domains that use
non-Latin Unicode characters to impersonate a trusted brand, e.g.
`microsоft.com` (Cyrillic `о`, U+043E) which encodes to
`xn--microsft-sbh.com`.

This is a TypeScript monorepo (npm workspaces) with two packages:

| Package | What it is |
| --- | --- |
| [`packages/core`](packages/core) | The `homograph-guard` npm library + CLI: Punycode codec, script/confusable inspection, brand-skeleton matching, RDAP domain-age lookups. Zero runtime dependencies. |
| [`packages/chrome-extension`](packages/chrome-extension) | A Manifest V3 Chrome extension that bundles `packages/core` to warn you in-browser. |

Detection combines four signals:

1. **Punycode decoding** - converts `xn--...` ACE labels back to Unicode (and vice versa), implemented from scratch per RFC 3492 (no Node `punycode`/`url` modules), so the same code runs in Node, a CLI, and a browser extension.
2. **Mixed-script / confusable inspection** - classifies every character's Unicode script (Latin, Cyrillic, Greek, Armenian, Cherokee, Han, Hiragana, Katakana, Hangul, Arabic, Hebrew, Devanagari, Thai, Mathematical Alphanumerics, Fullwidth, ...) and checks it against a curated [UTS #39](https://www.unicode.org/reports/tr39/) confusables table.
3. **Brand-skeleton matching** - computes a UTS #39-style "skeleton" (every confusable mapped to the ASCII letter it mimics) and compares it against ~100 curated major brand/bank/tech/Indian domains (microsoft.com, google.com, apple.com, paypal.com, hdfcbank.com, icicibank.com, sbi.co.in, ...).
4. **RDAP domain age** - a domain registered days ago is a strong phishing signal, checked via [rdap.org](https://rdap.org).

Legitimate internationalized domains (`münchen.de`, `日本語.jp`, `пример.рф`) are **not** flagged as attacks - only domains that mix scripts with visually-confusable characters, or whose skeleton collides with a known brand, are escalated to `high` risk.

## Install

```bash
npm install homograph-guard
```

> **Package name note:** this package publishes as the unscoped `homograph-guard`
> (the name is currently unclaimed on npm). If that ever changes before you
> install it, the scoped fallback is `@pranaymendhe/homograph-guard`.

## Library usage

```ts
import { inspectDomain, analyzeUrl, toPunycode, fromPunycode } from 'homograph-guard';

toPunycode('https://microsоft.com/login');   // 'xn--microsft-sbh.com'
fromPunycode('xn--microsft-sbh.com');        // 'microsоft.com'

const report = inspectDomain('https://microsоft.com/login');
// riskLevel: 'high', matchedBrand: 'microsoft.com', ...

const withAge = await analyzeUrl('https://microsоft.com/login', { checkAge: true });
console.log(withAge.finalRiskLevel, withAge.age?.ageDays);
```

See [`packages/core/README.md`](packages/core/README.md) for the full API reference.

## CLI usage

```bash
npx homograph-guard microsоft.com --age
```

```
  homograph-guard report for microsоft.com
  --------------------------------------------------
  Risk level       : HIGH
  Reasons:
    - domain skeleton matches brand "microsoft.com" but the hostname is not that domain (likely brand spoofing)
    - mixes multiple scripts with characters that are visually confusable with Latin letters (classic homograph attack pattern)
  Non-Latin characters:
    "о" U+043E [Cyrillic] looks like "o"

  Domain age (RDAP):
    NEW DOMAIN RED FLAG - registered under 30 days ago
```

Flags: `--age` (RDAP lookup), `--json` (machine-readable output), `--help`.

## Chrome extension

The extension in `packages/chrome-extension` runs the same detection locally in
your browser:

- **Toolbar badge**: clear/green when safe, amber `!` for a suspicious/IDN
  domain, red `!!` for a likely homograph attack.
- **Warning banner**: a closed-shadow-DOM top bar injected into high-risk
  pages (not shown for domains you've allowlisted), showing the Unicode vs.
  Punycode hostname and which characters are confusable, with **Leave site**
  and **Trust this domain** buttons.
- **Popup**: current-tab analysis with an interactive character strip, a
  manual URL/`xn--` checker, an RDAP "Check Domain Age" button with a **NEW
  DOMAIN RED FLAG** callout for domains under 30 days old, and allowlist
  management.

Permissions are intentionally minimal: `tabs`, `storage`, `activeTab`, and
`host_permissions` limited to `https://rdap.org/*` for domain-age lookups. No
remote code is loaded - everything is bundled at build time.

### Screenshots

`npm run shots` (Playwright) renders the built popup/banner against a mocked
`chrome` API and mocked RDAP response, and writes four PNGs:

- `popup-homograph-attack.png` - current tab on a Cyrillic lookalike of
  `microsoft.com`, showing HIGH risk, the matched brand, the confusable
  character, and a 2-day-old RDAP result with a NEW DOMAIN RED FLAG.
- `popup-safe.png` - current tab on `github.com`, showing SAFE.
- `popup-manual-checker.png` - the Manual Checker tab decoding an `xn--`
  string for a Cyrillic lookalike of `paypal.com`.
- `banner.png` - the content-script warning banner rendered over a page.

These are written to `/workspace/homograph-guard-shots` (outside this repo,
per this project's working-directory convention) rather than committed here.

### Load the unpacked extension in Chrome

```bash
npm install
npm run build -w homograph-guard-chrome-extension
```

Then in Chrome:

1. Go to `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select `packages/chrome-extension/dist`.

`npm run build` (at the repo root) also produces a zipped, store-ready build
at `homograph-guard-chrome-extension.zip` (gitignored).

## Development

```bash
npm install                # installs all workspaces
npm run build              # builds core (tsup) + chrome-extension (esbuild) + zips the extension
npm test                   # runs vitest in both packages
npm run typecheck          # tsc --noEmit across both packages
npm run pack:core          # npm pack --dry-run for packages/core
npm run shots               # Playwright screenshots into /workspace/homograph-guard-shots
```

CI (`.github/workflows/ci.yml`) runs install, typecheck, test, and build on
every push/PR against `main`.

## Publishing `packages/core` (not done by this repo)

```bash
npm login
cd packages/core
npm publish --access public
```

This repository does **not** publish or push - that's a manual, deliberate
step for a maintainer to run.

## License

MIT - see [LICENSE](LICENSE).
