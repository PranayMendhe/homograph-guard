import { describe, expect, it, vi } from 'vitest';
import { checkDomainAge } from '../src/rdap.js';

function mockFetch(impl: (url: string, init?: RequestInit) => Promise<Response> | Response) {
  return vi.fn(impl) as unknown as typeof fetch;
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('checkDomainAge', () => {
  it('flags a domain registered 1 day ago as newly registered', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const fetchImpl = mockFetch(() =>
      jsonResponse({
        events: [{ eventAction: 'registration', eventDate: '2026-12-12T00:00:00Z' }],
        entities: [
          {
            roles: ['registrar'],
            vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', 'Evil Registrar Inc']]],
          },
        ],
      })
    );

    const result = await checkDomainAge('newly-registered-example.com', { fetch: fetchImpl, now });

    expect(result.ok).toBe(true);
    expect(result.ageDays).toBe(1);
    expect(result.isNewlyRegistered).toBe(true);
    expect(result.isRecent).toBe(true);
    expect(result.registrar).toBe('Evil Registrar Inc');
    expect(result.rdapUrl).toBe('https://rdap.org/domain/newly-registered-example.com');
  });

  it('treats a domain registered 10 years ago as safe / not newly registered', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const fetchImpl = mockFetch(() =>
      jsonResponse({
        events: [{ eventAction: 'registration', eventDate: '2016-12-13T00:00:00Z' }],
      })
    );

    const result = await checkDomainAge('microsoft.com', { fetch: fetchImpl, now });

    expect(result.ok).toBe(true);
    expect(result.ageDays).toBeGreaterThan(3600);
    expect(result.isNewlyRegistered).toBe(false);
    expect(result.isRecent).toBe(false);
  });

  it('handles a 404 (unregistered / unknown domain) gracefully without throwing', async () => {
    const fetchImpl = mockFetch(() => jsonResponse({ errorCode: 404 }, 404));

    const result = await checkDomainAge('definitely-not-a-real-domain-xyz.com', { fetch: fetchImpl });

    expect(result.ok).toBe(false);
    expect(result.createdAt).toBeNull();
    expect(result.ageDays).toBeNull();
    expect(result.error).toMatch(/404/);
  });

  it('handles a timeout gracefully without throwing', async () => {
    const fetchImpl = mockFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal;
          signal?.addEventListener('abort', () => {
            const err = new Error('The operation was aborted');
            err.name = 'AbortError';
            reject(err);
          });
        })
    );

    const result = await checkDomainAge('slow-example.com', { fetch: fetchImpl, timeoutMs: 20 });

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/timed out/i);
  }, 2000);

  it('handles a network error gracefully without throwing', async () => {
    const fetchImpl = mockFetch(() => Promise.reject(new Error('network down')));

    const result = await checkDomainAge('example.com', { fetch: fetchImpl });

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/network down/);
  });

  it('handles a malformed response (no registration event) gracefully', async () => {
    const fetchImpl = mockFetch(() => jsonResponse({ events: [] }));

    const result = await checkDomainAge('example.com', { fetch: fetchImpl });

    expect(result.ok).toBe(false);
    expect(result.createdAt).toBeNull();
  });

  it('builds the RDAP URL from the punycode form of a Unicode domain', async () => {
    const fetchImpl = mockFetch((url) => {
      expect(url).toBe('https://rdap.org/domain/xn--microsft-sbh.com');
      return jsonResponse({ events: [{ eventAction: 'registration', eventDate: '2020-01-01T00:00:00Z' }] });
    });

    const result = await checkDomainAge('microsоft.com', { fetch: fetchImpl });
    expect(result.rdapUrl).toBe('https://rdap.org/domain/xn--microsft-sbh.com');
    expect(result.ok).toBe(true);
  });

  it('reports an error instead of throwing when no fetch implementation is available', async () => {
    const original = globalThis.fetch;
    // @ts-expect-error - simulate an environment with no global fetch (e.g. old Node)
    delete globalThis.fetch;
    try {
      const result = await checkDomainAge('example.com', {});
      expect(result.ok).toBe(false);
      expect(result.error).toBeTruthy();
    } finally {
      globalThis.fetch = original;
    }
  });
});
