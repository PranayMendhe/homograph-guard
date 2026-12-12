import { describe, expect, it, vi, afterEach } from 'vitest';
import { run } from '../src/cli.js';

describe('CLI run()', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints usage and returns exit code 1 when no arguments are given', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = await run([]);
    expect(code).toBe(1);
    expect(logSpy).toHaveBeenCalled();
    expect(logSpy.mock.calls.join('\n')).toMatch(/Usage:/);
  });

  it('prints usage and returns exit code 0 for --help', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = await run(['--help']);
    expect(code).toBe(0);
    expect(logSpy.mock.calls.join('\n')).toMatch(/Usage:/);
  });

  it('exits 0 and reports safe for a clean ASCII domain', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = await run(['github.com']);
    expect(code).toBe(0);
    expect(logSpy.mock.calls.join('\n')).toMatch(/SAFE/);
  });

  it('exits 2 and reports high risk for a homograph attack domain', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = await run(['https://microsоft.com/login']);
    expect(code).toBe(2);
    expect(logSpy.mock.calls.join('\n')).toMatch(/HIGH/);
  });

  it('prints machine-readable JSON with --json', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = await run(['https://microsоft.com/login', '--json']);
    expect(code).toBe(2);
    const output = logSpy.mock.calls.map((c) => c[0]).join('');
    const parsed = JSON.parse(output);
    expect(parsed.finalRiskLevel).toBe('high');
    expect(parsed.matchedBrand).toBe('microsoft.com');
  });
});
