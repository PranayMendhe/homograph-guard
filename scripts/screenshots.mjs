#!/usr/bin/env node
/**
 * Captures the four required screenshots of the Homograph Guard Chrome
 * extension UI using Playwright + a built dist/, with a mocked `chrome`
 * global (tabs.query/storage.local/runtime) and a mocked RDAP response
 * routed through Playwright's network interception - no real Chrome
 * extension loading or network access required.
 */
import { chromium } from 'playwright';
import { existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, extname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');
const extensionDist = join(repoRoot, 'packages', 'chrome-extension', 'dist');
const popupHtml = join(extensionDist, 'popup.html');
const contentScript = join(extensionDist, 'content.js');
const shotsDir = '/workspace/homograph-guard-shots';

const { inspectDomain } = await import(pathToFileURL(join(repoRoot, 'packages', 'core', 'dist', 'index.js')));

if (!existsSync(popupHtml) || !existsSync(contentScript)) {
  console.error(`[screenshots] ${extensionDist} is missing build output - run "npm run build" first.`);
  process.exit(1);
}
mkdirSync(shotsDir, { recursive: true });

const ATTACK_URL = 'https://microsоft.com/login'; // Cyrillic о (U+043E)
const SAFE_URL = 'https://github.com';
const MANUAL_INPUT = 'xn--pypal-4ve.com'; // decodes to pаypal.com (Cyrillic а)

const attackResult = inspectDomain(ATTACK_URL);
const daysAgoIso = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const MIME_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.map': 'application/json' };

/**
 * popup.html loads popup.js as `<script type="module">`; Chromium refuses to
 * fetch module scripts from file:// origins (CORS "null origin" error), so we
 * serve the built dist/ over a throwaway localhost HTTP server instead.
 */
function startStaticServer(rootDir) {
  const server = createServer((req, res) => {
    const filePath = join(rootDir, decodeURIComponent(req.url.split('?')[0]));
    try {
      const body = readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ url: `http://127.0.0.1:${port}`, close: () => server.close() });
    });
  });
}

/** Installs a mocked `chrome` extension API on every document of this page, before any page script runs. */
async function installChromeMock(page, { tabUrl } = {}) {
  await page.addInitScript((tabUrl) => {
    const allowlistStore = { homographGuardAllowlist: [] };

    window.chrome = {
      tabs: {
        query: async () => (tabUrl ? [{ id: 1, url: tabUrl }] : []),
        sendMessage: async () => undefined,
      },
      storage: {
        local: {
          get: async (keys) => {
            const result = {};
            for (const key of keys) {
              if (key in allowlistStore) result[key] = allowlistStore[key];
            }
            return result;
          },
          set: async (items) => Object.assign(allowlistStore, items),
        },
      },
      runtime: {
        onMessage: { addListener: () => {} },
        sendMessage: async () => undefined,
      },
      action: {
        setBadgeText: async () => {},
        setBadgeBackgroundColor: async () => {},
        setTitle: async () => {},
      },
    };
  }, tabUrl);
}

/** Removes the popup's internal 560px scroll cap so the screenshot shows true full height. */
async function unclampHeight(page) {
  await page.addStyleTag({
    content: 'html, body { height: auto !important; } main { max-height: none !important; overflow: visible !important; }',
  });
}

async function waitForAnalysis(page, selector = '#current-content') {
  await page.waitForSelector(`${selector}:not([hidden])`, { timeout: 10_000 });
  await page.waitForSelector(`${selector} .risk-badge`, { timeout: 10_000 });
}

async function shoot(page, filename) {
  const path = join(shotsDir, filename);
  await page.screenshot({ path, fullPage: true });
  console.log(`[screenshots] wrote ${path}`);
}

async function captureHomographAttackPopup(browser, serverUrl) {
  const page = await browser.newPage({ viewport: { width: 420, height: 800 } });
  const rdapUrl = `https://rdap.org/domain/${attackResult.punycode}`;

  await page.route(rdapUrl, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        events: [{ eventAction: 'registration', eventDate: daysAgoIso(2.3) }],
        entities: [
          {
            roles: ['registrar'],
            vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', 'NameShield Registrar LLC']]],
          },
        ],
      }),
    })
  );

  await installChromeMock(page, { tabUrl: ATTACK_URL });
  await page.goto(`${serverUrl}/popup.html`);
  await waitForAnalysis(page);
  await page.waitForFunction(
    () => document.querySelector('[data-age-box]')?.textContent?.includes('NEW DOMAIN RED FLAG'),
    { timeout: 10_000 }
  );
  await unclampHeight(page);
  await shoot(page, 'popup-homograph-attack.png');
  await page.close();
}

async function captureSafePopup(browser, serverUrl) {
  const page = await browser.newPage({ viewport: { width: 420, height: 500 } });
  await installChromeMock(page, { tabUrl: SAFE_URL });
  await page.goto(`${serverUrl}/popup.html`);
  await waitForAnalysis(page);
  await unclampHeight(page);
  await shoot(page, 'popup-safe.png');
  await page.close();
}

async function captureManualCheckerPopup(browser, serverUrl) {
  const page = await browser.newPage({ viewport: { width: 420, height: 800 } });
  await installChromeMock(page, { tabUrl: SAFE_URL });
  await page.goto(`${serverUrl}/popup.html`);
  await waitForAnalysis(page);

  await page.click('.tab[data-tab="manual"]');
  await page.fill('#manual-input', MANUAL_INPUT);
  await page.click('#manual-check-btn');
  await waitForAnalysis(page, '#manual-result');

  await unclampHeight(page);
  await shoot(page, 'popup-manual-checker.png');
  await page.close();
}

async function captureBanner(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 400 } });

  await page.addInitScript((result) => {
    window.chrome = {
      runtime: {
        onMessage: { addListener: () => {} },
        sendMessage: async (message, callback) => {
          if (message?.type === 'ANALYZE' && callback) {
            callback({ type: 'ANALYZE_RESULT', result, isAllowlisted: false });
          }
        },
      },
    };
  }, attackResult);

  const testPageHtml = `<!doctype html><html><head><title>Microsoft Login</title></head>
    <body style="font-family: sans-serif; padding: 40px; background: #f3f3f3;">
      <h1>Microsoft Login</h1>
      <p>Sign in to access your account.</p>
    </body></html>`;
  const testPagePath = join(shotsDir, '.banner-test-page.html');
  writeFileSync(testPagePath, testPageHtml);

  await page.goto(pathToFileURL(testPagePath).href);
  await page.addScriptTag({ path: contentScript });
  await page.waitForTimeout(500);

  await shoot(page, 'banner.png');
  await page.close();
  unlinkSync(testPagePath);
}

async function main() {
  const server = await startStaticServer(extensionDist);
  const browser = await chromium.launch();
  try {
    await captureHomographAttackPopup(browser, server.url);
    await captureSafePopup(browser, server.url);
    await captureManualCheckerPopup(browser, server.url);
    await captureBanner(browser);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
