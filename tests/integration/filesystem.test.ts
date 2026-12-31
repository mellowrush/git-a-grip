import { execFileSync } from 'node:child_process';
import { access, chmod, mkdir, stat, symlink } from 'node:fs/promises';
import { expect } from 'vitest';
import { nodeFileReader } from '#infrastructure/file-reader.js';
import { temporaryWorkspaces } from '#infrastructure/workspace.js';
import { test } from '../support/sandbox.js';

const limits = { maxBytes: 8 };
const isRoot = process.getuid?.() === 0;

test('reads a regular file up to and including the limit', async ({ sandbox }) => {
  const exact = await sandbox.write('exact', '12345678');
  const over = await sandbox.write('over', '123456789');
  expect(await nodeFileReader.read(exact, limits)).toEqual({
    ok: true,
    value: Buffer.from('12345678'),
  });
  expect(await nodeFileReader.read(over, limits)).toEqual({ ok: false, reason: 'too-large' });
});

test('refuses missing files, symlinks, directories and FIFOs without blocking', async ({
  sandbox,
}) => {
  await sandbox.write('target', 'x');
  await symlink(sandbox.path('target'), sandbox.path('link'));
  await mkdir(sandbox.path('directory'));
  execFileSync('mkfifo', [sandbox.path('fifo')]);

  const reasonFor = async (name: string) => {
    const result = await nodeFileReader.read(sandbox.path(name), limits);
    return result.ok ? 'read' : result.reason;
  };
  expect(await reasonFor('missing')).toBe('missing');
  expect(await reasonFor('link')).toBe('symlink');
  expect(await reasonFor('directory')).toBe('not-regular');
  expect(await reasonFor('fifo')).toBe('not-regular');
});

test.skipIf(isRoot)('reports a denied read', async ({ sandbox }) => {
  const path = await sandbox.write('private', 'x', 0o000);
  expect(await nodeFileReader.read(path, limits)).toEqual({ ok: false, reason: 'denied' });
});

test('facts describe a symlink itself; physicalPath resolves it', async ({ sandbox }) => {
  const target = await sandbox.write('target', 'abc', 0o640);
  await symlink(target, sandbox.path('link'));
  expect(await nodeFileReader.facts(target)).toMatchObject({
    ok: true,
    value: { kind: 'file', size: 3, mode: 0o640, uid: process.getuid?.() },
  });
  expect(await nodeFileReader.facts(sandbox.path('link'))).toMatchObject({
    value: { kind: 'symlink' },
  });
  expect(await nodeFileReader.physicalPath(sandbox.path('link'))).toEqual({
    ok: true,
    value: target,
  });
});

test('an executable must be a regular file with execute permission', async ({ sandbox }) => {
  const executable = await sandbox.write('tool', '', 0o700);
  await symlink(executable, sandbox.path('link'));
  await mkdir(sandbox.path('directory'));
  const plain = await sandbox.write('plain', '', 0o600);
  expect(await nodeFileReader.isExecutableFile(executable)).toBe(true);
  expect(await nodeFileReader.isExecutableFile(sandbox.path('link'))).toBe(true);
  expect(await nodeFileReader.isExecutableFile(sandbox.path('directory'))).toBe(false);
  expect(await nodeFileReader.isExecutableFile(plain)).toBe(false);
  expect(await nodeFileReader.isExecutableFile(sandbox.path('missing'))).toBe(false);
});

test('a workspace is private, confined and removed even after failure', async ({ sandbox }) => {
  const outside = await sandbox.write('outside', 'x');
  let root = '';
  const failing = temporaryWorkspaces.withWorkspace(async (workspace) => {
    root = workspace.root;
    expect((await stat(root)).mode & 0o777).toBe(0o700);
    await workspace.writeFile('file', 'x');
    expect((await stat(`${root}/file`)).mode & 0o777).toBe(0o600);
    await expect(workspace.writeFile('../escape', 'x')).rejects.toThrow(/inside/);
    await expect(workspace.writeFile(outside, 'x')).rejects.toThrow(/inside/);
    await chmod(`${root}/file`, 0o400);
    throw new Error('probe failed');
  });
  await expect(failing).rejects.toThrow('probe failed');
  await expect(access(root)).rejects.toThrow('ENOENT');
});
