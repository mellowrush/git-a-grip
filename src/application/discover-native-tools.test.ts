import { expect, test } from 'vitest';
import { discoverNativeTools, type NativeToolsPorts } from '#application/discover-native-tools.js';
import { nativeToolFindings } from '#application/native-tool-findings.js';
import type { ProcessRequest, ProcessResult } from '#domain/ports.js';

const exited = (stdout: string, stderr = '', exitCode = 0): ProcessResult => ({
  outcome: 'exited',
  exitCode,
  stdout: new TextEncoder().encode(stdout),
  stderr: new TextEncoder().encode(stderr),
});

function fakePorts(options: {
  readonly executables: readonly string[];
  readonly respond: (request: ProcessRequest) => ProcessResult;
}) {
  const requests: ProcessRequest[] = [];
  const unused = () => Promise.reject(new Error('not expected'));
  const ports: NativeToolsPorts = {
    platform: {
      os: 'linux',
      home: '/home/user',
      searchPath: ['/first', '/second/'],
      environment: { GIT_SSH_COMMAND: 'evil', SSH_AUTH_SOCK: '/agent' },
    },
    files: {
      facts: unused,
      physicalPath: unused,
      read: unused,
      isExecutableFile: (path) => Promise.resolve(options.executables.includes(path)),
    },
    processes: {
      run: (request) => {
        requests.push(request);
        return Promise.resolve(options.respond(request));
      },
    },
    workspaces: {
      withWorkspace: (use) =>
        use({
          root: '/workspace',
          makeDirectory: () => Promise.resolve(),
          writeFile: () => Promise.resolve(),
        }),
    },
  };
  return { ports, requests };
}

const idsOf = (tools: Parameters<typeof nativeToolFindings>[0]) =>
  nativeToolFindings(tools).map(({ id }) => id);

test('reports missing tools without starting anything', async () => {
  const { ports, requests } = fakePorts({ executables: [], respond: () => exited('') });
  const tools = await discoverNativeTools(ports);
  expect(requests).toEqual([]);
  expect(tools).toEqual({ capabilities: [], writesSupported: false });
  expect(idsOf(tools)).toEqual(['git.not-found', 'ssh.not-found', 'ssh-keygen.not-found']);
});

test('uses the first match on the search path', async () => {
  const { ports } = fakePorts({
    executables: ['/first/ssh', '/second/ssh', '/second/git'],
    respond: () => exited('git version 2.40.0', 'OpenSSH_9.6p1'),
  });
  const tools = await discoverNativeTools(ports);
  expect(tools.git?.path).toBe('/second/git');
  expect(tools.ssh?.path).toBe('/first/ssh');
});

test('Git alone supports writes; an old SSH client blocks them', async () => {
  const respond = () => exited('git version 2.34.1', 'OpenSSH_8.8p1');
  const gitOnly = fakePorts({ executables: ['/first/git'], respond });
  expect((await discoverNativeTools(gitOnly.ports)).writesSupported).toBe(true);

  const oldSsh = fakePorts({ executables: ['/first/git', '/first/ssh'], respond });
  const tools = await discoverNativeTools(oldSsh.ports);
  expect(tools.writesSupported).toBe(false);
  expect(idsOf(tools)).toContain('ssh.version-untested');
});

test('a timeout is unknown, never supported or unsupported', async () => {
  const { ports } = fakePorts({
    executables: ['/first/git', '/first/ssh', '/first/ssh-keygen'],
    respond: () => ({ outcome: 'timed-out' }),
  });
  const tools = await discoverNativeTools(ports);
  expect(tools.writesSupported).toBe(false);
  expect(tools.capabilities).toHaveLength(5);
  expect(new Set(tools.capabilities.map(({ status }) => status))).toEqual(new Set(['unknown']));
  expect(new Set(idsOf(tools))).toEqual(
    new Set([
      'git.version-unknown',
      'ssh.version-unknown',
      'git.capability-unknown',
      'ssh.capability-unknown',
    ]),
  );
});

test('an include condition that also applies elsewhere is unsupported', async () => {
  const entry = (key: string) => `global\0file:/x\0${key}\ntrue\0`;
  const { ports } = fakePorts({
    executables: ['/first/git'],
    respond: ({ args }) =>
      args[0] === 'config'
        ? exited(entry('probe.gitdir-match') + entry('probe.gitdir-other'))
        : exited('git version 2.40.0'),
  });
  const { capabilities } = await discoverNativeTools(ports);
  expect(capabilities.find(({ id }) => id === 'git.include-gitdir')?.status).toBe('unsupported');
});

test('no inherited variable reaches a native process', async () => {
  const { ports, requests } = fakePorts({
    executables: ['/first/git', '/first/ssh'],
    respond: () => exited('git version 2.40.0', 'OpenSSH_9.6p1'),
  });
  await discoverNativeTools(ports);
  expect(requests).toHaveLength(6);
  for (const { env } of requests) {
    expect(env).not.toHaveProperty('GIT_SSH_COMMAND');
    expect(env).not.toHaveProperty('SSH_AUTH_SOCK');
    expect(env['HOME'] ?? '/workspace').toBe('/workspace');
  }
});
