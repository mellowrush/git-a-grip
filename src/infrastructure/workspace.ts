import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import { GripError } from '#domain/errors.js';
import type { WorkspaceProvider } from '#domain/ports.js';

function inside(root: string, relativePath: string): string {
  const path = join(root, relativePath);
  const fromRoot = relative(root, path);
  if (isAbsolute(relativePath) || fromRoot === '' || fromRoot.split('/')[0] === '..') {
    throw new GripError('unexpected', 'Workspace paths must stay inside the workspace.');
  }
  return path;
}

export const temporaryWorkspaces: WorkspaceProvider = {
  async withWorkspace(use) {
    // mkdtemp creates the directory with mode 0700.
    const root = await realpath(await mkdtemp(join(tmpdir(), 'git-a-grip-')));
    try {
      return await use({
        root,
        async makeDirectory(relativePath) {
          await mkdir(inside(root, relativePath), { recursive: true, mode: 0o700 });
        },
        async writeFile(relativePath, content) {
          await writeFile(inside(root, relativePath), content, { flag: 'wx', mode: 0o600 });
        },
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
};
