import { describe, expect, it, vi } from 'vitest';
import { analyzeUrl } from '../src/analyze.js';

function mockFetch(createdAt: string, status = 200) {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ events: [{ eventAction: 'registration', eventDate: createdAt }] }),
  })) as unknown as typeof fetch;
}

describe('analyzeUrl', () => {
  it('returns the inspectDomain risk level unchanged when checkAge is not requested', async () => {
    const result = await analyzeUrl('https://microsоft.com/login');
    expect(result.age).toBeNull();
    expect(result.finalRiskLevel).toBe('high');
    expect(result.finalReasons).toEqual(result.reasons);
  });

  it('escalates a safe-looking domain to high risk when newly registered', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const fetchImpl = mockFetch('2026-12-12T00:00:00Z');

    const result = await analyzeUrl('some-brand-new-site.com', { checkAge: true, fetch: fetchImpl, now });

    expect(result.riskLevel).toBe('safe'); // inspectDomain alone sees nothing wrong
    expect(result.age?.isNewlyRegistered).toBe(true);
    expect(result.finalRiskLevel).toBe('high');
    expect(result.finalReasons.some((r) => r.includes('newly registered'))).toBe(true);
  });

  it('keeps a long-registered safe domain safe', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const fetchImpl = mockFetch('2010-01-01T00:00:00Z');

    const result = await analyzeUrl('github.com', { checkAge: true, fetch: fetchImpl, now });

    expect(result.age?.ok).toBe(true);
    expect(result.age?.isNewlyRegistered).toBe(false);
    expect(result.finalRiskLevel).toBe('safe');
  });

  it('never lowers the risk level below what inspectDomain already found', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const fetchImpl = mockFetch('2010-01-01T00:00:00Z');

    const result = await analyzeUrl('https://microsоft.com/login', { checkAge: true, fetch: fetchImpl, now });

    expect(result.riskLevel).toBe('high');
    expect(result.finalRiskLevel).toBe('high');
  });

  it('combines a homograph attack with a brand-new domain for maximum signal', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const fetchImpl = mockFetch('2026-12-11T00:00:00Z');

    const result = await analyzeUrl('https://microsоft.com/login', { checkAge: true, fetch: fetchImpl, now });

    expect(result.finalRiskLevel).toBe('high');
    expect(result.age?.ageDays).toBe(2);
    expect(result.age?.isNewlyRegistered).toBe(true);
    expect(result.finalReasons.length).toBeGreaterThan(result.reasons.length);
  });

  it('degrades gracefully when the RDAP lookup fails', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })) as unknown as typeof fetch;

    const result = await analyzeUrl('github.com', { checkAge: true, fetch: fetchImpl });

    expect(result.age?.ok).toBe(false);
    expect(result.finalRiskLevel).toBe('safe');
  });
});
