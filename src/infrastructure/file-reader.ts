import { constants, type Stats } from 'node:fs';
import { access, lstat, open, realpath, stat } from 'node:fs/promises';
import type { FileAccessFailure, FileKind, FileReader, FileResult } from '#domain/ports.js';

const FAILURE_BY_CODE: ReadonlyMap<unknown, FileAccessFailure> = new Map([
  ['ENOENT', 'missing'],
  ['ENOTDIR', 'missing'],
  ['EACCES', 'denied'],
  ['EPERM', 'denied'],
  ['ELOOP', 'symlink'],
  // Opening a socket.
  ['ENXIO', 'not-regular'],
  ['EOPNOTSUPP', 'not-regular'],
]);

function accessFailure(error: unknown): FileAccessFailure {
  const code = error instanceof Error && 'code' in error ? error.code : undefined;
  const failure = FAILURE_BY_CODE.get(code);
  if (failure === undefined) throw error;
  return failure;
}

async function attempt<T>(operation: () => Promise<T>): Promise<FileResult<T>> {
  try {
    return { ok: true, value: await operation() };
  } catch (error: unknown) {
    return { ok: false, reason: accessFailure(error) };
  }
}

function kindOf(stats: Stats): FileKind {
  if (stats.isFile()) return 'file';
  if (stats.isDirectory()) return 'directory';
  if (stats.isSymbolicLink()) return 'symlink';
  return 'other';
}

async function readRegularFile(path: string, maxBytes: number): Promise<FileResult<Uint8Array>> {
  // O_NONBLOCK: opening a FIFO without a writer would otherwise hang.
  const flags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
  await using file = await open(path, flags);
  const stats = await file.stat();
  if (!stats.isFile()) return { ok: false, reason: 'not-regular' };
  if (stats.size > maxBytes) return { ok: false, reason: 'too-large' };

  // The file may grow after stat, so the limit applies to what is actually read.
  const buffer = Buffer.alloc(maxBytes + 1);
  let length = 0;
  while (length < buffer.length) {
    const { bytesRead } = await file.read(buffer, length, buffer.length - length);
    if (bytesRead === 0) return { ok: true, value: buffer.subarray(0, length) };
    length += bytesRead;
  }
  return { ok: false, reason: 'too-large' };
}

export const nodeFileReader: FileReader = {
  facts: (path) =>
    attempt(async () => {
      const stats = await lstat(path);
      return {
        kind: kindOf(stats),
        size: stats.size,
        mode: stats.mode & 0o7777,
        uid: stats.uid,
      };
    }),

  physicalPath: (path) => attempt(() => realpath(path)),

  async read(path, { maxBytes }) {
    const result = await attempt(() => readRegularFile(path, maxBytes));
    return result.ok ? result.value : result;
  },

  async isExecutableFile(path) {
    const result = await attempt(async () => {
      await access(path, constants.X_OK);
      return (await stat(path)).isFile();
    });
    return result.ok && result.value;
  },
};
