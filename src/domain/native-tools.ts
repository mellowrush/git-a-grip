export type ToolName = 'git' | 'ssh' | 'ssh-keygen';

/** Major, minor, patch. OpenSSH's portable level (`p1`) takes the patch position. */
export type Version = readonly [number, number, number];

/** Oldest versions CI runs (ADR 0003). */
export const VERSION_FLOOR = {
  git: [2, 34, 1],
  ssh: [8, 9, 1],
} as const satisfies Record<string, Version>;

export const CAPABILITY_IDS = [
  'git.config-origins',
  'git.include-gitdir',
  'git.include-gitdir-ignore-case',
  'git.committer-config',
  'ssh.include',
] as const;

export type CapabilityId = (typeof CAPABILITY_IDS)[number];

export interface Capability {
  readonly id: CapabilityId;
  readonly status: 'supported' | 'unsupported' | 'unknown';
  readonly evidence: string;
}

const VERSION_PATTERN = {
  git: /^git version (\d+)\.(\d+)(?:\.(\d+))?/,
  ssh: /^OpenSSH_(\d+)\.(\d+)(?:p(\d+))?/,
} as const;

export function parseVersion(
  tool: keyof typeof VERSION_PATTERN,
  text: string,
): Version | undefined {
  const match = VERSION_PATTERN[tool].exec(text);
  if (!match) return undefined;
  return [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
}

export function meetsFloor(version: Version, floor: Version): boolean {
  for (const [index, required] of floor.entries()) {
    const actual = version[index] ?? 0;
    if (actual !== required) return actual > required;
  }
  return true;
}
