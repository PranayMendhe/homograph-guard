import { inspectDomain, checkDomainAge, type InspectDomainResult } from 'homograph-guard';
import { getAllowlist, isAllowlisted, addToAllowlist, removeFromAllowlist } from '../lib/allowlist.js';
import { renderAnalysis, renderAge } from './render.js';

function setupTabs(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('.tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`panel-${tab.dataset.tab}`)?.classList.add('active');
    });
  });
}

function wireAnalysisActions(container: HTMLElement, result: InspectDomainResult, onAllowlistChange: () => void): void {
  const ageBtn = container.querySelector<HTMLButtonElement>('[data-action="check-age"]');
  const ageBox = container.querySelector<HTMLElement>('[data-age-box]');

  ageBtn?.addEventListener('click', async () => {
    if (!ageBox) return;
    ageBox.hidden = false;
    ageBox.textContent = 'Looking up RDAP registration data…';
    const age = await checkDomainAge(result.unicode || result.hostname);
    renderAge(ageBox, age);
  });

  const allowlistBtn = container.querySelector<HTMLButtonElement>('[data-action="toggle-allowlist"]');
  allowlistBtn?.addEventListener('click', async () => {
    const hostname = allowlistBtn.dataset.hostname ?? result.hostname;
    const nowAllowlisted = allowlistBtn.textContent?.trim() === 'Trust this domain';
    if (nowAllowlisted) {
      await addToAllowlist(hostname);
    } else {
      await removeFromAllowlist(hostname);
    }
    onAllowlistChange();
  });
}

async function renderCurrentTab(): Promise<void> {
  const loading = document.getElementById('current-loading')!;
  const content = document.getElementById('current-content') as HTMLElement;

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tabs[0]?.url;

  if (!url || !/^https?:\/\//i.test(url)) {
    loading.textContent = 'This page cannot be analyzed (not an http/https URL).';
    return;
  }

  const result = inspectDomain(url);
  const trusted = await isAllowlisted(result.hostname);

  loading.hidden = true;
  content.hidden = false;
  renderAnalysis(content, result, trusted);
  wireAnalysisActions(content, result, () => void renderCurrentTab());

  if (result.riskLevel === 'medium' || result.riskLevel === 'high') {
    const ageBox = content.querySelector<HTMLElement>('[data-age-box]');
    if (ageBox) {
      ageBox.hidden = false;
      ageBox.textContent = 'Looking up RDAP registration data…';
      const age = await checkDomainAge(result.unicode || result.hostname);
      renderAge(ageBox, age);
    }
  }
}

function setupManualChecker(): void {
  const input = document.getElementById('manual-input') as HTMLInputElement;
  const button = document.getElementById('manual-check-btn') as HTMLButtonElement;
  const resultBox = document.getElementById('manual-result') as HTMLElement;

  const run = async () => {
    const value = input.value.trim();
    if (!value) return;
    const result = inspectDomain(value);
    const trusted = await isAllowlisted(result.hostname);
    renderAnalysis(resultBox, result, trusted);
    wireAnalysisActions(resultBox, result, () => void run());
  };

  button.addEventListener('click', run);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') run();
  });
}

async function renderAllowlist(): Promise<void> {
  const list = await getAllowlist();
  const itemsEl = document.getElementById('allowlist-items') as HTMLUListElement;
  const emptyEl = document.getElementById('allowlist-empty') as HTMLElement;

  itemsEl.innerHTML = '';
  emptyEl.hidden = list.length > 0;

  for (const hostname of list) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.className = 'host';
    span.textContent = hostname;
    const removeBtn = document.createElement('button');
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', async () => {
      await removeFromAllowlist(hostname);
      void renderAllowlist();
    });
    li.appendChild(span);
    li.appendChild(removeBtn);
    itemsEl.appendChild(li);
  }
}

setupTabs();
setupManualChecker();
void renderCurrentTab();
void renderAllowlist();

document.querySelector('[data-tab="allowlist"]')?.addEventListener('click', () => void renderAllowlist());
