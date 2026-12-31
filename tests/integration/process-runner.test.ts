import { readFileSync } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { describe, expect, vi } from 'vitest';
import type { ProcessRequest } from '#domain/ports.js';
import { nodeProcessRunner } from '#infrastructure/process-runner.js';
import { test } from '../support/sandbox.js';

const nodeScript = (script: string, overrides: Partial<ProcessRequest> = {}): ProcessRequest => ({
  executable: process.execPath,
  args: ['-e', script],
  cwd: '/',
  env: {},
  timeoutMs: 10_000,
  maxOutputBytes: 64 * 1024,
  ...overrides,
});

/**
 * A killed process stays a zombie until its parent reaps it, which PID 1 never does in some
 * containers. Signal 0 still succeeds then, so Linux also needs the process state.
 */
function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    if (process.platform !== 'linux') return true;
    return !/\) Z [^)]*$/.test(readFileSync(`/proc/${String(pid)}/stat`, 'utf8'));
  } catch {
    return false;
  }
}

/** Starts a grandchild that ignores SIGTERM and records its PID, then lingers. */
const lingerWithGrandchild = (pidFile: string) => `
  const grandchild = "process.on('SIGTERM', () => {}); setTimeout(() => {}, 30000);" +
    "require('fs').writeFileSync(" + JSON.stringify(${JSON.stringify(pidFile)}) + ", String(process.pid))";
  require('child_process').spawn(process.execPath, ['-e', grandchild], { stdio: 'inherit' });
  setTimeout(() => {}, 30000);`;

async function readPid(pidFile: string): Promise<number> {
  return vi.waitFor(
    async () => {
      const pid = Number(await readFile(pidFile, 'utf8'));
      expect(pid).toBeGreaterThan(0);
      return pid;
    },
    { timeout: 5_000 },
  );
}

test('passes hostile arguments literally, without a shell', async ({ sandbox }) => {
  const hostile = ['a b', 'ș', '$(touch marker)', '; touch marker', '`touch marker`', '*', ''];
  const script = 'process.stdout.write(JSON.stringify(process.argv.slice(1)))';
  const result = await nodeProcessRunner.run(
    nodeScript(script, { args: ['-e', script, '--', ...hostile], cwd: sandbox.root }),
  );
  expect(result).toMatchObject({ outcome: 'exited', exitCode: 0 });
  if (result.outcome === 'exited') {
    expect(new TextDecoder().decode(result.stdout)).toBe(JSON.stringify(hostile));
  }
  await expect(access(sandbox.path('marker'))).rejects.toThrow('ENOENT');
});

test('gives the child only the requested environment', async () => {
  vi.stubEnv('GRIP_SECRET', 'secret');
  try {
    const result = await nodeProcessRunner.run(
      nodeScript('process.stdout.write(String(process.env.GRIP_SECRET) + process.env.GIVEN)', {
        env: { GIVEN: 'yes' },
      }),
    );
    expect(result.outcome === 'exited' && new TextDecoder().decode(result.stdout)).toBe(
      'undefinedyes',
    );
  } finally {
    vi.unstubAllEnvs();
  }
});

test('separates exit codes, output streams and signals', async () => {
  const failed = await nodeProcessRunner.run(
    nodeScript('process.stdout.write("out"); process.stderr.write("err"); process.exitCode = 7'),
  );
  expect(failed).toEqual({
    outcome: 'exited',
    exitCode: 7,
    stdout: Buffer.from('out'),
    stderr: Buffer.from('err'),
  });
  const killed = await nodeProcessRunner.run(nodeScript('process.kill(process.pid, "SIGKILL")'));
  expect(killed).toEqual({ outcome: 'signalled', signal: 'SIGKILL' });
});

test('reports an executable that cannot start', async ({ sandbox }) => {
  const executable = sandbox.path('missing');
  expect(await nodeProcessRunner.run(nodeScript('', { executable }))).toMatchObject({
    outcome: 'not-started',
  });
});

test('rejects relative executables and NUL characters', async () => {
  await expect(nodeProcessRunner.run(nodeScript('', { executable: 'git' }))).rejects.toThrow(
    /absolute/,
  );
  await expect(nodeProcessRunner.run(nodeScript('', { args: ['a\0b'] }))).rejects.toThrow(/NUL/);
});

test('stops a process that exceeds the output limit', async () => {
  const flood = 'setInterval(() => process.stdout.write("x".repeat(65536)), 1)';
  expect(await nodeProcessRunner.run(nodeScript(flood, { maxOutputBytes: 100_000 }))).toEqual({
    outcome: 'output-limit',
  });
});

describe('stopping the process group (ADR 0011)', () => {
  test('timeout also stops a grandchild that ignores SIGTERM', async ({ sandbox }) => {
    const pidFile = sandbox.path('pid');
    const running = nodeProcessRunner.run(
      nodeScript(lingerWithGrandchild(pidFile), { timeoutMs: 2_000 }),
    );
    const grandchild = await readPid(pidFile);
    expect(isRunning(grandchild)).toBe(true);
    expect(await running).toEqual({ outcome: 'timed-out' });
    await vi.waitFor(() => {
      expect(isRunning(grandchild)).toBe(false);
    });
  });

  test('cancellation also stops a grandchild that ignores SIGTERM', async ({ sandbox }) => {
    const pidFile = sandbox.path('pid');
    const controller = new AbortController();
    const running = nodeProcessRunner.run(
      nodeScript(lingerWithGrandchild(pidFile), { signal: controller.signal }),
    );
    const grandchild = await readPid(pidFile);
    controller.abort();
    expect(await running).toEqual({ outcome: 'cancelled' });
    await vi.waitFor(() => {
      expect(isRunning(grandchild)).toBe(false);
    });
  });

  test('a cooperative process does not wait out the grace period', async () => {
    const controller = new AbortController();
    const running = nodeProcessRunner.run(
      nodeScript('setTimeout(() => {}, 30000)', { signal: controller.signal }),
    );
    await sleep(200);
    const start = performance.now();
    controller.abort();
    await running;
    expect(performance.now() - start).toBeLessThan(450);
  });

  test('an already cancelled request starts nothing', async ({ sandbox }) => {
    const script = `require('fs').writeFileSync(${JSON.stringify(sandbox.path('marker'))}, '')`;
    const result = await nodeProcessRunner.run(nodeScript(script, { signal: AbortSignal.abort() }));
    expect(result).toEqual({ outcome: 'cancelled' });
    await expect(access(sandbox.path('marker'))).rejects.toThrow('ENOENT');
  });
});
