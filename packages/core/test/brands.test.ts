import { describe, expect, it } from 'vitest';
import { BRAND_DOMAINS, getRegistrableLabel, findBrandBySkeletonLabel } from '../src/brands.js';

describe('BRAND_DOMAINS', () => {
  it('includes major tech, finance and Indian brand domains', () => {
    expect(BRAND_DOMAINS).toContain('microsoft.com');
    expect(BRAND_DOMAINS).toContain('google.com');
    expect(BRAND_DOMAINS).toContain('apple.com');
    expect(BRAND_DOMAINS).toContain('paypal.com');
    expect(BRAND_DOMAINS).toContain('hdfcbank.com');
    expect(BRAND_DOMAINS).toContain('icicibank.com');
    expect(BRAND_DOMAINS).toContain('sbi.co.in');
  });

  it('has around a hundred curated entries', () => {
    expect(BRAND_DOMAINS.length).toBeGreaterThanOrEqual(80);
  });
});

describe('getRegistrableLabel', () => {
  it('returns the second-level label for a plain gTLD domain', () => {
    expect(getRegistrableLabel(['microsoft', 'com'])).toBe('microsoft');
  });

  it('skips a short generic second-level suffix like "co.in"', () => {
    expect(getRegistrableLabel(['sbi', 'co', 'in'])).toBe('sbi');
  });

  it('handles a bare single-label input', () => {
    expect(getRegistrableLabel(['localhost'])).toBe('localhost');
  });
});

describe('findBrandBySkeletonLabel', () => {
  it('finds an exact brand match', () => {
    expect(findBrandBySkeletonLabel('microsoft')?.domain).toBe('microsoft.com');
  });

  it('returns undefined for a label that does not match any curated brand', () => {
    expect(findBrandBySkeletonLabel('some-random-unrelated-label')).toBeUndefined();
  });
});
