import type { ProcessRequest, Workspace } from '#domain/ports.js';

/**
 * The per-command allowlist required by ADR 0002: every native command the tool runs
 * is built here. Before adding one, review what it can execute or contact, and add an
 * adversarial test. `git status`, `git diff` and similar can run configured helpers.
 */

const LIMITS = { timeoutMs: 10_000, maxOutputBytes: 1024 * 1024 } as const;

interface Tool {
  readonly executable: string;
  readonly searchPath: readonly string[];
  readonly signal?: AbortSignal | undefined;
}

function request(
  tool: Tool,
  args: readonly string[],
  cwd: string,
  env: Readonly<Record<string, string>> = {},
): ProcessRequest {
  return {
    ...LIMITS,
    executable: tool.executable,
    args,
    cwd,
    env: { PATH: tool.searchPath.join(':'), LC_ALL: 'C', ...env },
    ...(tool.signal && { signal: tool.signal }),
  };
}

/** Points every Git configuration source at the workspace, whose root acts as HOME. */
function fixtureGitEnvironment(fixture: Workspace): Record<string, string> {
  return {
    HOME: fixture.root,
    XDG_CONFIG_HOME: `${fixture.root}/.config`,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CEILING_DIRECTORIES: fixture.root,
    GIT_TERMINAL_PROMPT: '0',
  };
}

/** Prints the version. Reads no configuration. */
export function gitVersion(tool: Tool): ProcessRequest {
  return request(tool, ['--version'], '/');
}

/** Prints the version to stderr. Reads no configuration. */
export function sshVersion(tool: Tool): ProcessRequest {
  return request(tool, ['-V'], '/');
}

/** Lists configuration of a generated repository. Runs no configured helpers. */
export function fixtureGitConfigList(
  tool: Tool,
  fixture: Workspace,
  repository: string,
): ProcessRequest {
  return request(
    tool,
    ['config', '--list', '--show-origin', '--show-scope', '-z'],
    `${fixture.root}/${repository}`,
    fixtureGitEnvironment(fixture),
  );
}

/** Prints the committer of a generated repository. Not reviewed for user repositories. */
export function fixtureGitCommitter(
  tool: Tool,
  fixture: Workspace,
  repository: string,
): ProcessRequest {
  return request(
    tool,
    ['var', 'GIT_COMMITTER_IDENT'],
    `${fixture.root}/${repository}`,
    fixtureGitEnvironment(fixture),
  );
}

/**
 * Resolves a host against a generated file; `-F` also disables the system file.
 * `-G` can run `Match exec`, so it must never see discovered configuration (ADR 0007).
 */
export function fixtureSshResolve(
  tool: Tool,
  fixture: Workspace,
  configFile: string,
  host: string,
): ProcessRequest {
  return request(tool, ['-G', '-F', `${fixture.root}/${configFile}`, '--', host], fixture.root, {
    HOME: fixture.root,
  });
}
