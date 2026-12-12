import type { ExtensionMessage } from './lib/messaging.js';
import type { InspectDomainResult } from 'homograph-guard';

const HOST_ID = 'homograph-guard-banner-host';
let shadowRoot: ShadowRoot | null = null;

function ensureHost(): ShadowRoot {
  if (shadowRoot) return shadowRoot;

  const host = document.createElement('div');
  host.id = HOST_ID;
  host.style.all = 'initial';
  host.style.position = 'fixed';
  host.style.top = '0';
  host.style.left = '0';
  host.style.right = '0';
  host.style.zIndex = '2147483647';

  // Closed shadow root: the host page cannot inspect or restyle our banner.
  shadowRoot = host.attachShadow({ mode: 'closed' });
  (document.documentElement || document.body).prepend(host);
  return shadowRoot;
}

function leaveSite(): void {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = 'about:blank';
  }
}

function trustDomain(hostname: string): void {
  chrome.runtime.sendMessage({ type: 'TRUST_DOMAIN', hostname } satisfies ExtensionMessage, () => {
    hideBanner();
  });
}

function renderBanner(result: InspectDomainResult): void {
  const root = ensureHost();
  const suspiciousChars = result.characters.filter((c) => c.isConfusable || c.script !== 'Latin');

  root.innerHTML = '';
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    .bar {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      background: #1a0505;
      color: #fca5a5;
      border-bottom: 2px solid #ef4444;
      padding: 10px 16px;
      font-size: 13px;
      line-height: 1.5;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.5);
    }
    .title { font-weight: 700; color: #ef4444; white-space: nowrap; }
    .detail { color: #fecaca; }
    .mono { color: #f87171; font-weight: 600; }
    .chars { display: flex; gap: 6px; flex-wrap: wrap; }
    .chip {
      background: #450a0a;
      border: 1px solid #ef4444;
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 11px;
      white-space: nowrap;
    }
    .spacer { flex: 1 1 auto; }
    button {
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      border-radius: 4px;
      padding: 6px 12px;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .leave { background: #ef4444; color: #1a0505; }
    .leave:hover { background: #f87171; }
    .trust { background: transparent; color: #fca5a5; border-color: #7f1d1d; }
    .trust:hover { background: #450a0a; }
  `;

  const bar = document.createElement('div');
  bar.className = 'bar';

  const title = document.createElement('span');
  title.className = 'title';
  title.textContent = '⚠ Homograph Guard: possible homograph attack';
  bar.appendChild(title);

  const detail = document.createElement('span');
  detail.className = 'detail';
  const brandNote = result.matchedBrand ? ` (looks like "${result.matchedBrand}")` : '';
  detail.innerHTML = `<span class="mono">${escapeHtml(result.unicode)}</span> decodes from <span class="mono">${escapeHtml(result.punycode)}</span>${escapeHtml(brandNote)}`;
  bar.appendChild(detail);

  if (suspiciousChars.length > 0) {
    const chars = document.createElement('span');
    chars.className = 'chars';
    for (const c of suspiciousChars) {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = `"${c.char}" ${c.codePoint} [${c.script}]${c.looksLike ? ` → "${c.looksLike}"` : ''}`;
      chars.appendChild(chip);
    }
    bar.appendChild(chars);
  }

  const spacer = document.createElement('span');
  spacer.className = 'spacer';
  bar.appendChild(spacer);

  const trustBtn = document.createElement('button');
  trustBtn.className = 'trust';
  trustBtn.textContent = 'Trust this domain';
  trustBtn.addEventListener('click', () => trustDomain(result.hostname));
  bar.appendChild(trustBtn);

  const leaveBtn = document.createElement('button');
  leaveBtn.className = 'leave';
  leaveBtn.textContent = 'Leave site';
  leaveBtn.addEventListener('click', leaveSite);
  bar.appendChild(leaveBtn);

  root.appendChild(style);
  root.appendChild(bar);
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

function hideBanner(): void {
  if (shadowRoot) shadowRoot.innerHTML = '';
}

chrome.runtime.onMessage.addListener((message: ExtensionMessage) => {
  if (message.type === 'SHOW_BANNER') {
    renderBanner(message.result);
  } else if (message.type === 'HIDE_BANNER') {
    hideBanner();
  }
});

chrome.runtime.sendMessage({ type: 'ANALYZE', url: window.location.href } satisfies ExtensionMessage, (response) => {
  if (response && response.type === 'ANALYZE_RESULT' && response.result.riskLevel === 'high' && !response.isAllowlisted) {
    renderBanner(response.result);
  }
});
