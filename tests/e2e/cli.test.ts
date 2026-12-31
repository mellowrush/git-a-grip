import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const main = fileURLToPath(new URL('../../dist/cli/main.js', import.meta.url));

/** Tests the built package, including its "imports" map. */
test.skipIf(!existsSync(main))('the built executable prints help and exits 0', () => {
  const result = spawnSync(process.execPath, [main, '--help'], { encoding: 'utf8' });
  expect(result).toMatchObject({ status: 0, stderr: '' });
  expect(result.stdout).toContain('Usage: git-a-grip');
});
