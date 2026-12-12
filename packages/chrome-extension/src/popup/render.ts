import type { CheckDomainAgeResult, InspectDomainResult } from 'homograph-guard';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

export function renderAnalysis(container: HTMLElement, result: InspectDomainResult, isAllowlisted: boolean): void {
  const nonLatin = result.characters.filter((c) => c.script !== 'Latin' && c.script !== 'Common');

  const charStrip = nonLatin
    .map((c) => {
      const cls = c.isConfusable ? 'char-chip confusable' : 'char-chip non-latin';
      const looksLike = c.looksLike ? `→ "${escapeHtml(c.looksLike)}"` : '';
      return `<div class="${cls}"><span class="glyph">${escapeHtml(c.char)}</span>${c.codePoint}<br/>${c.script} ${looksLike}</div>`;
    })
    .join('');

  const brandWarning = result.matchedBrand
    ? `<div class="brand-warning">⚠ This looks like it is impersonating <strong>${escapeHtml(result.matchedBrand)}</strong> but is a different domain.</div>`
    : '';

  const reasons = result.reasons.length
    ? `<ul class="reasons">${result.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`
    : '';

  const allowlistNote = isAllowlisted
    ? `<div class="field"><label>Allowlist</label><code>Trusted - banner suppressed on this domain</code></div>`
    : '';

  container.innerHTML = `
    <div class="risk-badge ${result.riskLevel}">${result.riskLevel.toUpperCase()}</div>
    ${brandWarning}
    <div class="field">
      <label>Unicode hostname</label>
      <code class="${result.isMixedScript ? 'flag' : ''}">${escapeHtml(result.unicode)}</code>
    </div>
    <div class="field">
      <label>Punycode (ACE) form</label>
      <code>${escapeHtml(result.punycode)}</code>
    </div>
    ${reasons}
    ${charStrip ? `<div class="char-strip">${charStrip}</div>` : ''}
    ${allowlistNote}
    <button class="action" data-action="check-age" type="button">Check Domain Age (RDAP)</button>
    <button class="action ${isAllowlisted ? 'danger' : ''}" data-action="toggle-allowlist" data-hostname="${escapeHtml(result.hostname)}">
      ${isAllowlisted ? 'Remove from allowlist' : 'Trust this domain'}
    </button>
    <div class="age-box" data-age-box hidden></div>
  `;
}

export function renderAge(container: HTMLElement, age: CheckDomainAgeResult): void {
  if (!age.ok) {
    container.innerHTML = `<div>RDAP lookup failed: ${escapeHtml(age.error ?? 'unknown error')}</div>`;
    container.hidden = false;
    return;
  }

  const flag = age.isNewlyRegistered
    ? '<div class="new-domain-flag">⚠ NEW DOMAIN RED FLAG - registered under 30 days ago</div>'
    : age.isRecent
      ? '<div class="new-domain-flag" style="color: var(--amber)">Recently registered domain (under 90 days)</div>'
      : '';

  container.innerHTML = `
    <div><strong>Registered:</strong> ${escapeHtml(age.createdAt ?? 'unknown')}</div>
    <div><strong>Age:</strong> ${age.ageDays} day(s)</div>
    <div><strong>Registrar:</strong> ${escapeHtml(age.registrar ?? 'unknown')}</div>
    ${flag}
  `;
  container.hidden = false;
}
