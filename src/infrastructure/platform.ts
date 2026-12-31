import { homedir } from 'node:os';
import { delimiter, isAbsolute } from 'node:path';
import { GripError } from '#domain/errors.js';
import { supportedOs } from '#domain/platform.js';
import type { Platform } from '#domain/ports.js';

export interface HostFacts {
  readonly platform: string;
  readonly environment: Readonly<Record<string, string | undefined>>;
  readonly accountHome: string;
}

export function readHostFacts(): HostFacts {
  return { platform: process.platform, environment: process.env, accountHome: homedir() };
}

/** Throws `unsupported-platform` outside macOS and Linux (ADR 0003). */
export function detectPlatform(facts: HostFacts): Platform {
  const os = supportedOs(facts.platform);
  if (os === undefined) {
    throw new GripError(
      'unsupported-platform',
      `git-a-grip supports macOS and Linux; this platform (${facts.platform}) is not supported yet. Nothing was changed.`,
    );
  }
  const environment = Object.fromEntries(
    Object.entries(facts.environment).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
  const home = environment['HOME'] ?? facts.accountHome;
  if (!isAbsolute(home)) {
    throw new GripError('invalid-input', 'HOME must be an absolute path.');
  }
  const entries = (environment['PATH'] ?? '').split(delimiter);
  return { os, home, environment, searchPath: [...new Set(entries.filter(isAbsolute))] };
}
