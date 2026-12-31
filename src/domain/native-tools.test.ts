import { expect, test } from 'vitest';
import { meetsFloor, parseVersion, VERSION_FLOOR } from '#domain/native-tools.js';

test.each([
  ['git', 'git version 2.39.5 (Apple Git-154)', [2, 39, 5]],
  ['git', 'git version 2.34.1', [2, 34, 1]],
  ['git', 'git version 3.0-rc1', [3, 0, 0]],
  ['ssh', 'OpenSSH_8.9p1 Ubuntu-3ubuntu0.18, OpenSSL 3.0.2 15 Mar 2022', [8, 9, 1]],
  ['ssh', 'OpenSSH_10.3p1, LibreSSL 3.3.6', [10, 3, 1]],
  ['git', 'hub version 2.14', undefined],
  ['ssh', 'Dropbear v2022.83', undefined],
] as const)('%s: %s', (tool, text, expected) => {
  expect(parseVersion(tool, text)).toEqual(expected);
});

test('compares versions numerically against the floor', () => {
  expect(meetsFloor([2, 34, 1], VERSION_FLOOR.git)).toBe(true);
  expect(meetsFloor([2, 100, 0], VERSION_FLOOR.git)).toBe(true);
  expect(meetsFloor([3, 0, 0], VERSION_FLOOR.git)).toBe(true);
  expect(meetsFloor([2, 34, 0], VERSION_FLOOR.git)).toBe(false);
  expect(meetsFloor([1, 99, 9], VERSION_FLOOR.git)).toBe(false);
  expect(meetsFloor([10, 0, 0], VERSION_FLOOR.ssh)).toBe(true);
});
