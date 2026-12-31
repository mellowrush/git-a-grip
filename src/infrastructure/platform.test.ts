import { expect, test } from 'vitest';
import { detectPlatform } from '#infrastructure/platform.js';

const host = { platform: 'linux', environment: {}, accountHome: '/home/account' };

test('drops relative, empty and duplicate PATH entries', () => {
  const environment = { PATH: '/usr/bin:.::bin:/opt/a b:/usr/bin' };
  expect(detectPlatform({ ...host, environment }).searchPath).toEqual(['/usr/bin', '/opt/a b']);
});

test('HOME overrides the account home and must be absolute', () => {
  expect(detectPlatform(host).home).toBe('/home/account');
  expect(detectPlatform({ ...host, environment: { HOME: '/custom' } }).home).toBe('/custom');
  expect(() => detectPlatform({ ...host, environment: { HOME: 'relative' } })).toThrow(/absolute/);
});

test.each(['win32', 'freebsd'])('refuses %s', (platform) => {
  expect(() => detectPlatform({ ...host, platform })).toThrow(
    expect.objectContaining({ code: 'unsupported-platform' }),
  );
});
