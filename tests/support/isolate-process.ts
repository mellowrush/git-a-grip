import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll } from 'vitest';

/**
 * Runs before every test file, so no test can reach the developer's home directory,
 * Git or SSH configuration, or key agent through the inherited environment.
 */
const home = realpathSync(mkdtempSync(join(tmpdir(), 'git-a-grip-test-home-')));

for (const name of Object.keys(process.env)) {
  if (/^(GIT|SSH|XDG|GPG)_/.test(name)) Reflect.deleteProperty(process.env, name);
}
process.env['HOME'] = home;
process.env['XDG_CONFIG_HOME'] = join(home, '.config');
process.env['GIT_CONFIG_NOSYSTEM'] = '1';
process.env['GIT_TERMINAL_PROMPT'] = '0';

afterAll(() => {
  rmSync(home, { recursive: true, force: true });
});
