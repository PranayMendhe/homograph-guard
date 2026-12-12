import { describe, expect, it } from 'vitest';
import { getBadgeState } from '../src/lib/badge.js';

describe('getBadgeState', () => {
  it('clears the badge (green, empty text) for a safe domain', () => {
    const state = getBadgeState('safe');
    expect(state.text).toBe('');
    expect(state.color).toBe('#16a34a');
  });

  it('shows an amber "!" for a low-risk IDN', () => {
    const state = getBadgeState('low');
    expect(state.text).toBe('!');
    expect(state.color).toBe('#f59e0b');
  });

  it('shows an amber "!" for a medium-risk domain', () => {
    const state = getBadgeState('medium');
    expect(state.text).toBe('!');
    expect(state.color).toBe('#f59e0b');
  });

  it('shows a red "!!" for a high-risk homograph attack', () => {
    const state = getBadgeState('high');
    expect(state.text).toBe('!!');
    expect(state.color).toBe('#ef4444');
  });

  it('overrides to a green/cleared badge when the domain is allowlisted, even if high-risk', () => {
    const state = getBadgeState('high', true);
    expect(state.text).toBe('');
    expect(state.color).toBe('#16a34a');
    expect(state.title).toMatch(/allowlist/i);
  });

  it('does not alter the safe badge when allowlisted', () => {
    const state = getBadgeState('safe', true);
    expect(state.text).toBe('');
  });
});
