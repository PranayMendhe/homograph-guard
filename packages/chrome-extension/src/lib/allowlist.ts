const STORAGE_KEY = 'homographGuardAllowlist';

type StorageArea = {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
};

function storage(): StorageArea {
  return chrome.storage.local as unknown as StorageArea;
}

/** Returns the full list of hostnames the user has chosen to trust. */
export async function getAllowlist(): Promise<string[]> {
  const data = await storage().get([STORAGE_KEY]);
  const list = data[STORAGE_KEY];
  return Array.isArray(list) ? (list as string[]) : [];
}

export async function isAllowlisted(hostname: string): Promise<boolean> {
  const list = await getAllowlist();
  return list.includes(hostname.toLowerCase());
}

export async function addToAllowlist(hostname: string): Promise<string[]> {
  const normalized = hostname.toLowerCase();
  const list = await getAllowlist();
  if (!list.includes(normalized)) {
    list.push(normalized);
    await storage().set({ [STORAGE_KEY]: list });
  }
  return list;
}

export async function removeFromAllowlist(hostname: string): Promise<string[]> {
  const normalized = hostname.toLowerCase();
  const list = (await getAllowlist()).filter((entry) => entry !== normalized);
  await storage().set({ [STORAGE_KEY]: list });
  return list;
}
