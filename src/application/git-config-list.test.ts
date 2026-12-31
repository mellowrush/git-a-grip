import { expect, test } from 'vitest';
import { parseConfigList } from '#application/git-config-list.js';

test('keeps newlines and equals signs in values, and tells empty from absent', () => {
  const output = [
    'global\0file:/home/a b/.gitconfig\0alias.x\n!a=b\nc\0',
    'local\0file:.git/config\0core.bare\0',
    'command\0command line:\0user.name\n\0',
  ].join('');
  expect(parseConfigList(output)).toEqual([
    { scope: 'global', origin: 'file:/home/a b/.gitconfig', key: 'alias.x', value: '!a=b\nc' },
    { scope: 'local', origin: 'file:.git/config', key: 'core.bare' },
    { scope: 'command', origin: 'command line:', key: 'user.name', value: '' },
  ]);
});

test('empty output is an empty list', () => {
  expect(parseConfigList('')).toEqual([]);
});

test.each(['user.name=x\n', 'global\0file:x\0a.b\nc', 'global\0a.b\nc\0'])(
  'rejects malformed output %j',
  (output) => {
    expect(parseConfigList(output)).toBeUndefined();
  },
);
