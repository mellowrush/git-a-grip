import { access, readdir } from 'node:fs/promises';
import { expect } from 'vitest';
import { discoverNativeTools } from '#application/discover-native-tools.js';
import { nativeToolFindings } from '#application/native-tool-findings.js';
import { CAPABILITY_IDS } from '#domain/native-tools.js';
import { nodeFileReader } from '#infrastructure/file-reader.js';
import { detectPlatform } from '#infrastructure/platform.js';
import { nodeProcessRunner } from '#infrastructure/process-runner.js';
import { temporaryWorkspaces } from '#infrastructure/workspace.js';
import { test } from '../support/sandbox.js';

function portsFor(environment: Readonly<Record<string, string | undefined>>) {
  return {
    platform: detectPlatform({ platform: process.platform, environment, accountHome: '/nowhere' }),
    files: nodeFileReader,
    processes: nodeProcessRunner,
    workspaces: temporaryWorkspaces,
  };
}

test('finds native tools at the floor or later, with every capability', async ({ sandbox }) => {
  const tools = await discoverNativeTools(
    portsFor({ PATH: process.env['PATH'], HOME: sandbox.root }),
  );
  expect(tools.git?.meetsFloor).toBe(true);
  expect(tools.ssh?.meetsFloor).toBe(true);
  expect(tools.sshKeygen).toBeDefined();
  expect(tools.writesSupported).toBe(true);
  expect(tools.capabilities.map(({ id, status }) => [id, status])).toEqual(
    CAPABILITY_IDS.map((id) => [id, 'supported']),
  );
  expect(nativeToolFindings(tools)).toEqual([]);
  expect(await readdir(sandbox.root)).toEqual([]);
});

test('never runs helpers from user configuration or environment', async ({ sandbox }) => {
  const marker = sandbox.path('marker');
  const helper = await sandbox.write('helper', `#!/bin/sh\n: > '${marker}'\n`, 0o700);
  const gitConfig = await sandbox.write(
    '.gitconfig',
    `[core]\n\tfsmonitor = "'${helper}'"\n\tpager = "'${helper}'"\n[committer]\n\tname = Hostile\n`,
  );
  await sandbox.write('.ssh/config', `Match exec "'${helper}'"\n\tUser hostile\n`);

  const tools = await discoverNativeTools(
    portsFor({
      PATH: process.env['PATH'],
      HOME: sandbox.root,
      GIT_CONFIG_GLOBAL: gitConfig,
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'core.fsmonitor',
      GIT_CONFIG_VALUE_0: helper,
      GIT_COMMITTER_NAME: 'Hostile',
      GIT_SSH_COMMAND: helper,
      GIT_PAGER: helper,
      GIT_EXEC_PATH: sandbox.root,
    }),
  );
  expect(tools.capabilities.every(({ status }) => status === 'supported')).toBe(true);
  await expect(access(marker)).rejects.toThrow('ENOENT');
});

test('an old Git that ignores conditions is reported, and writes are refused', async ({
  sandbox,
}) => {
  await sandbox.write(
    'bin/git',
    '#!/bin/sh\n[ "$1" = --version ] && echo "git version 2.17.1" && exit 0\nexit 129\n',
    0o700,
  );
  const tools = await discoverNativeTools(
    portsFor({ PATH: `${sandbox.path('bin')}:/usr/bin:/bin`, HOME: sandbox.root }),
  );
  expect(tools.git).toMatchObject({ path: sandbox.path('bin/git'), version: [2, 17, 1] });
  expect(tools.writesSupported).toBe(false);
  expect(nativeToolFindings(tools).map(({ id }) => id)).toEqual([
    'git.version-untested',
    'git.capability-missing',
    'git.capability-unknown',
    'git.capability-unknown',
    'git.capability-unknown',
  ]);
});
