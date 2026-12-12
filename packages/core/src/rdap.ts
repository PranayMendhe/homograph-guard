import { toPunycode } from './punycode.js';

export type FetchLike = typeof fetch;

export interface CheckDomainAgeOptions {
  fetch?: FetchLike;
  timeoutMs?: number;
  newThresholdDays?: number;
  cautionThresholdDays?: number;
  now?: Date;
}

export interface CheckDomainAgeResult {
  ok: boolean;
  createdAt: string | null;
  ageDays: number | null;
  registrar: string | null;
  isNewlyRegistered: boolean;
  isRecent: boolean;
  rdapUrl: string;
  error?: string;
}

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_NEW_THRESHOLD_DAYS = 30;
const DEFAULT_CAUTION_THRESHOLD_DAYS = 90;

interface RdapEvent {
  eventAction?: string;
  eventDate?: string;
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: unknown[];
  handle?: string;
}

interface RdapResponse {
  events?: RdapEvent[];
  entities?: RdapEntity[];
}

function extractRegistrar(data: RdapResponse): string | null {
  const entities = data.entities ?? [];
  const registrarEntity = entities.find((e) => e.roles?.includes('registrar'));
  if (!registrarEntity) return null;

  const vcard = registrarEntity.vcardArray;
  if (Array.isArray(vcard) && Array.isArray(vcard[1])) {
    const fnEntry = (vcard[1] as unknown[]).find(
      (entry) => Array.isArray(entry) && entry[0] === 'fn'
    ) as unknown[] | undefined;
    if (fnEntry && typeof fnEntry[3] === 'string') {
      return fnEntry[3];
    }
  }

  return registrarEntity.handle ?? null;
}

function extractCreatedAt(data: RdapResponse): string | null {
  const events = data.events ?? [];
  const registration = events.find((e) => e.eventAction === 'registration');
  return registration?.eventDate ?? null;
}

/**
 * Looks up a domain's registration age via RDAP (https://rdap.org/domain/<name>).
 * Never throws - all failure modes (network error, timeout, 404, malformed
 * response) are surfaced as `{ ok: false, error }` with age fields left null.
 */
export async function checkDomainAge(
  domain: string,
  options: CheckDomainAgeOptions = {}
): Promise<CheckDomainAgeResult> {
  const {
    fetch: fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    newThresholdDays = DEFAULT_NEW_THRESHOLD_DAYS,
    cautionThresholdDays = DEFAULT_CAUTION_THRESHOLD_DAYS,
    now = new Date(),
  } = options;

  const asciiDomain = toPunycode(domain);
  const rdapUrl = `https://rdap.org/domain/${asciiDomain}`;

  const base: Omit<CheckDomainAgeResult, 'ok' | 'error'> = {
    createdAt: null,
    ageDays: null,
    registrar: null,
    isNewlyRegistered: false,
    isRecent: false,
    rdapUrl,
  };

  if (!fetchImpl) {
    return { ...base, ok: false, error: 'No fetch implementation available' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(rdapUrl, { signal: controller.signal });

    if (!response.ok) {
      return { ...base, ok: false, error: `RDAP lookup failed with status ${response.status}` };
    }

    const data = (await response.json()) as RdapResponse;
    const createdAt = extractCreatedAt(data);
    const registrar = extractRegistrar(data);

    if (!createdAt) {
      return { ...base, ok: false, registrar, error: 'RDAP response had no registration event' };
    }

    const createdMs = Date.parse(createdAt);
    if (Number.isNaN(createdMs)) {
      return { ...base, ok: false, registrar, error: 'RDAP registration date was unparseable' };
    }

    const ageDays = Math.max(0, Math.floor((now.getTime() - createdMs) / (1000 * 60 * 60 * 24)));

    return {
      ok: true,
      createdAt,
      ageDays,
      registrar,
      isNewlyRegistered: ageDays < newThresholdDays,
      isRecent: ageDays < cautionThresholdDays,
      rdapUrl,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ...base,
      ok: false,
      error: isAbort ? `RDAP lookup timed out after ${timeoutMs}ms` : String((err as Error)?.message ?? err),
    };
  } finally {
    clearTimeout(timer);
  }
}
