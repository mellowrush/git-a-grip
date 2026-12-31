import { spawn } from 'node:child_process';
import { isAbsolute } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { GripError } from '#domain/errors.js';
import type { ProcessRequest, ProcessResult, ProcessRunner } from '#domain/ports.js';

const TERMINATION_GRACE_MS = 500;
const GROUP_POLL_MS = 20;

/** Returns false when the group has nothing left to signal. */
function signalGroup(groupId: number, signal: NodeJS.Signals | 0): boolean {
  try {
    process.kill(-groupId, signal);
    return true;
  } catch (error: unknown) {
    const code = error instanceof Error && 'code' in error ? error.code : undefined;
    // macOS reports EPERM instead of ESRCH while only unreaped members remain.
    if (code === 'ESRCH' || code === 'EPERM') return false;
    throw error;
  }
}

/** SIGTERM, grace period, SIGKILL, for the whole group (ADR 0011). */
async function terminateGroup(groupId: number): Promise<void> {
  if (!signalGroup(groupId, 'SIGTERM')) return;
  const deadline = performance.now() + TERMINATION_GRACE_MS;
  while (performance.now() < deadline) {
    await sleep(GROUP_POLL_MS);
    if (!signalGroup(groupId, 0)) return;
  }
  signalGroup(groupId, 'SIGKILL');
}

function assertWellFormed({ executable, args, cwd }: ProcessRequest): void {
  if (!isAbsolute(executable) || !isAbsolute(cwd)) {
    throw new GripError('unexpected', 'Process executable and working directory must be absolute.');
  }
  if ([executable, cwd, ...args].some((value) => value.includes('\0'))) {
    throw new GripError('invalid-input', 'Process arguments must not contain NUL characters.');
  }
}

/**
 * Runs non-interactive processes without a shell, each in its own process group.
 * A helper that starts its own session can outlive cancellation (ADR 0011).
 */
export const nodeProcessRunner: ProcessRunner = {
  async run(request) {
    assertWellFormed(request);
    const { signal } = request;
    if (signal?.aborted) return { outcome: 'cancelled' };

    return new Promise<ProcessResult>((resolve, reject) => {
      const child = spawn(request.executable, [...request.args], {
        cwd: request.cwd,
        env: { ...request.env },
        shell: false,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];
      let outputBytes = 0;
      let stopping = false;

      const cleanUp = () => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      };
      const stop = (outcome: 'timed-out' | 'cancelled' | 'output-limit') => {
        if (stopping || child.pid === undefined) return;
        stopping = true;
        cleanUp();
        // An escaped helper may hold the pipes open, so do not wait for them to close.
        child.stdout.destroy();
        child.stderr.destroy();
        terminateGroup(child.pid).then(() => {
          resolve({ outcome });
        }, reject);
      };
      const onAbort = () => {
        stop('cancelled');
      };
      const collect = (chunks: Buffer[]) => (chunk: Buffer) => {
        outputBytes += chunk.length;
        if (outputBytes > request.maxOutputBytes) stop('output-limit');
        else chunks.push(chunk);
      };

      const timer = setTimeout(() => {
        stop('timed-out');
      }, request.timeoutMs);
      signal?.addEventListener('abort', onAbort, { once: true });
      child.stdout.on('data', collect(stdout));
      child.stderr.on('data', collect(stderr));
      child.once('error', (error) => {
        if (stopping) return;
        cleanUp();
        resolve({ outcome: 'not-started', reason: error.message });
      });
      child.once('close', (exitCode, exitSignal) => {
        if (stopping) return;
        cleanUp();
        if (exitCode === null) {
          resolve({ outcome: 'signalled', signal: exitSignal ?? 'unknown' });
          return;
        }
        resolve({
          outcome: 'exited',
          exitCode,
          stdout: Buffer.concat(stdout),
          stderr: Buffer.concat(stderr),
        });
      });
    });
  },
};
