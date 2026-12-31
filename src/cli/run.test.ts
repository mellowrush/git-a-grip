import { expect, test } from 'vitest';
import { runCli } from '#cli/run.js';

function run(args: readonly string[], platform = 'linux') {
  let out = '';
  let err = '';
  const exitCode = runCli(
    args,
    { platform, environment: { HOME: '/home/user' }, accountHome: '/home/user' },
    { out: (text) => (out += text), err: (text) => (err += text) },
  );
  return { exitCode, out, err };
}

test('prints help', () => {
  expect(run([])).toMatchObject({ exitCode: 0, err: '' });
  expect(run(['--help']).out).toContain('Usage: git-a-grip');
});

test('rejects unknown commands on stderr', () => {
  expect(run(['bogus'])).toMatchObject({ exitCode: 2, out: '' });
});

test('refuses Windows before doing anything else', () => {
  const result = run(['--help'], 'win32');
  expect(result).toMatchObject({ exitCode: 2, out: '' });
  expect(result.err).toContain('not supported');
});
