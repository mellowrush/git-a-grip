import { chmod, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test as base } from 'vitest';

export interface Sandbox {
  /** Physical path of a temporary directory whose name has a space and non-ASCII letters. */
  readonly root: string;
  path(relativePath: string): string;
  write(relativePath: string, content: string, mode?: number): Promise<string>;
}

export const test = base.extend<{ sandbox: Sandbox }>({
  // eslint-disable-next-line no-empty-pattern -- Vitest requires a destructured first parameter.
  sandbox: async ({}, use) => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'git-a-grip test ș-')));
    const path = (relativePath: string) => join(root, relativePath);
    try {
      await use({
        root,
        path,
        async write(relativePath, content, mode = 0o600) {
          const target = path(relativePath);
          await mkdir(dirname(target), { recursive: true });
          await writeFile(target, content);
          await chmod(target, mode);
          return target;
        },
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
});
