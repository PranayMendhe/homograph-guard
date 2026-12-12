import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addToAllowlist, getAllowlist, isAllowlisted, removeFromAllowlist } from '../src/lib/allowlist.js';

function installMockChromeStorage() {
  let store: Record<string, unknown> = {};

  const local = {
    get: vi.fn(async (keys: string[]) => {
      const result: Record<string, unknown> = {};
      for (const key of keys) {
        if (key in store) result[key] = store[key];
      }
      return result;
    }),
    set: vi.fn(async (items: Record<string, unknown>) => {
      store = { ...store, ...items };
    }),
  };

  // @ts-expect-error - minimal mock of the chrome global for Node-side unit tests.
  globalThis.chrome = { storage: { local } };
  return { reset: () => (store = {}) };
}

describe('allowlist helpers (mocked chrome.storage.local)', () => {
  const mock = installMockChromeStorage();

  beforeEach(() => {
    mock.reset();
  });

  it('starts empty', async () => {
    expect(await getAllowlist()).toEqual([]);
    expect(await isAllowlisted('microsoft.com')).toBe(false);
  });

  it('adds a hostname to the allowlist', async () => {
    await addToAllowlist('microsоft.com');
    expect(await getAllowlist()).toEqual(['microsоft.com']);
    expect(await isAllowlisted('microsоft.com')).toBe(true);
  });

  it('normalizes hostnames to lowercase', async () => {
    await addToAllowlist('MicroSoft.COM');
    expect(await getAllowlist()).toEqual(['microsoft.com']);
    expect(await isAllowlisted('MICROSOFT.com')).toBe(true);
  });

  it('does not add duplicate entries', async () => {
    await addToAllowlist('github.com');
    await addToAllowlist('github.com');
    expect(await getAllowlist()).toEqual(['github.com']);
  });

  it('removes a hostname from the allowlist', async () => {
    await addToAllowlist('github.com');
    await addToAllowlist('gitlab.com');
    await removeFromAllowlist('github.com');
    expect(await getAllowlist()).toEqual(['gitlab.com']);
    expect(await isAllowlisted('github.com')).toBe(false);
  });

  it('removing a hostname that is not present is a no-op', async () => {
    await addToAllowlist('github.com');
    await removeFromAllowlist('not-there.com');
    expect(await getAllowlist()).toEqual(['github.com']);
  });
});
