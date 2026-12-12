#!/usr/bin/env node
/**
 * Build pipeline for the Homograph Guard Chrome (MV3) extension:
 *  1. (Re)build packages/core so `homograph-guard` resolves to fresh dist/.
 *  2. Generate the toolbar/store PNG icons.
 *  3. Bundle background/content/popup scripts with esbuild (no remote code).
 *  4. Copy static assets (manifest.json, popup.html/css, icons) into dist/.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, copyFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as esbuild from 'esbuild';
import { generateIconBuffers } from './icons/generate-icons.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreDir = join(__dirname, '..', 'core');
const distDir = join(__dirname, 'dist');

function buildCore() {
  console.log('[chrome-extension] building packages/core...');
  execFileSync('npm', ['run', 'build'], { cwd: coreDir, stdio: 'inherit' });
}

function writeIcons() {
  const iconsDir = join(distDir, 'icons');
  mkdirSync(iconsDir, { recursive: true });
  for (const { size, buffer } of generateIconBuffers()) {
    writeFileSync(join(iconsDir, `icon${size}.png`), buffer);
  }
}

async function bundleScripts() {
  const common = {
    bundle: true,
    target: 'chrome110',
    outdir: distDir,
    sourcemap: true,
    platform: 'browser',
    logLevel: 'info',
  };

  // The background service worker is declared "type": "module" in manifest.json.
  await esbuild.build({
    ...common,
    entryPoints: { background: join(__dirname, 'src', 'background.ts') },
    format: 'esm',
  });

  // Content scripts run as classic (non-module) scripts injected by Chrome.
  await esbuild.build({
    ...common,
    entryPoints: { content: join(__dirname, 'src', 'content.ts') },
    format: 'iife',
  });

  // popup.html loads popup.js via <script type="module">.
  await esbuild.build({
    ...common,
    entryPoints: { popup: join(__dirname, 'src', 'popup', 'popup.ts') },
    format: 'esm',
  });
}

function copyStaticAssets() {
  copyFileSync(join(__dirname, 'manifest.json'), join(distDir, 'manifest.json'));
  copyFileSync(join(__dirname, 'src', 'popup', 'popup.html'), join(distDir, 'popup.html'));
  copyFileSync(join(__dirname, 'src', 'popup', 'popup.css'), join(distDir, 'popup.css'));
}

async function main() {
  if (existsSync(distDir)) rmSync(distDir, { recursive: true, force: true });
  mkdirSync(distDir, { recursive: true });

  buildCore();
  writeIcons();
  await bundleScripts();
  copyStaticAssets();

  console.log(`[chrome-extension] build complete -> ${distDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
