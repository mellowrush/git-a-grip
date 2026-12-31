import { decodeText } from '#application/decode-text.js';
import { parseConfigList } from '#application/git-config-list.js';
import {
  fixtureGitCommitter,
  fixtureGitConfigList,
  fixtureSshResolve,
} from '#application/native-commands.js';
import type { Capability, CapabilityId } from '#domain/native-tools.js';
import type { ProcessRequest, ProcessRunner, Workspace } from '#domain/ports.js';

/**
 * Behavioural probes against generated fixtures. Each checks a case that must apply and
 * one that must not: Git exits 0 for an unknown include condition, so parsing proves nothing.
 */
interface ProbeContext {
  readonly processes: ProcessRunner;
  readonly executable: string;
  readonly searchPath: readonly string[];
  readonly signal?: AbortSignal | undefined;
}

type Output = { readonly text: string } | { readonly problem: string; readonly rejected: boolean };

async function outputOf(processes: ProcessRunner, request: ProcessRequest): Promise<Output> {
  const result = await processes.run(request);
  if (result.outcome !== 'exited') return { problem: result.outcome, rejected: false };
  if (result.exitCode !== 0) {
    return { problem: `exit code ${String(result.exitCode)}`, rejected: true };
  }
  const text = decodeText(result.stdout);
  return text === undefined ? { problem: 'output is not UTF-8', rejected: false } : { text };
}

function judged(id: CapabilityId, supported: boolean, evidence: string): Capability {
  return { id, status: supported ? 'supported' : 'unsupported', evidence };
}

function unknown(id: CapabilityId, evidence: string): Capability {
  return { id, status: 'unknown', evidence };
}

const REPOSITORY = 'match';

/** `./` in a gitdir condition means the directory of the file containing it. */
const GIT_CONFIG = `[user]
	name = Probe Author
	email = author@probe.invalid
[committer]
	name = Probe Committer
	email = committer@probe.invalid
[includeIf "gitdir:./match/"]
	path = gitdir-match.inc
[includeIf "gitdir:./other/"]
	path = gitdir-other.inc
[includeIf "gitdir/i:./MATCH/"]
	path = ignore-case-match.inc
[includeIf "gitdir/i:./OTHER/"]
	path = ignore-case-other.inc
`;

async function writeGitFixture(fixture: Workspace): Promise<void> {
  await fixture.writeFile('.gitconfig', GIT_CONFIG);
  for (const name of ['gitdir-match', 'gitdir-other', 'ignore-case-match', 'ignore-case-other']) {
    await fixture.writeFile(`${name}.inc`, `[probe]\n\t${name} = true\n`);
  }
  // The minimum Git accepts as a repository; avoids running `git init` and its templates.
  await fixture.makeDirectory(`${REPOSITORY}/.git/objects`);
  await fixture.makeDirectory(`${REPOSITORY}/.git/refs`);
  await fixture.writeFile(`${REPOSITORY}/.git/HEAD`, 'ref: refs/heads/main\n');
}

export async function probeGit(
  context: ProbeContext,
  fixture: Workspace,
): Promise<readonly Capability[]> {
  await writeGitFixture(fixture);
  const [list, committer] = await Promise.all([
    outputOf(context.processes, fixtureGitConfigList(context, fixture, REPOSITORY)),
    outputOf(context.processes, fixtureGitCommitter(context, fixture, REPOSITORY)),
  ]);
  return [...judgeConfigList(list), judgeCommitter(committer)];
}

function judgeConfigList(output: Output): readonly Capability[] {
  const entries = 'text' in output ? parseConfigList(output.text) : undefined;
  if (entries === undefined) {
    const evidence = 'text' in output ? 'unrecognized output' : output.problem;
    const rejected = 'rejected' in output && output.rejected;
    return [
      rejected
        ? judged('git.config-origins', false, evidence)
        : unknown('git.config-origins', evidence),
      unknown('git.include-gitdir', 'configuration could not be listed'),
      unknown('git.include-gitdir-ignore-case', 'configuration could not be listed'),
    ];
  }

  const keys = new Set(entries.map(({ key }) => key));
  const judgeCondition = (id: CapabilityId, prefix: string) => {
    const matched = keys.has(`probe.${prefix}-match`);
    const overmatched = keys.has(`probe.${prefix}-other`);
    return judged(
      id,
      matched && !overmatched,
      `matching include applied: ${String(matched)}; non-matching include applied: ${String(overmatched)}`,
    );
  };
  const author = entries.find(({ key }) => key === 'user.name');
  const hasOrigins = author?.scope === 'global' && author.origin.startsWith('file:');
  return [
    judged(
      'git.config-origins',
      hasOrigins,
      `global user.name reported as scope ${author?.scope ?? 'none'}`,
    ),
    judgeCondition('git.include-gitdir', 'gitdir'),
    judgeCondition('git.include-gitdir-ignore-case', 'ignore-case'),
  ];
}

function judgeCommitter(output: Output): Capability {
  const id = 'git.committer-config';
  if (!('text' in output)) return unknown(id, output.problem);
  const separate = output.text.startsWith('Probe Committer <committer@probe.invalid> ');
  return judged(id, separate, `committer differs from author: ${String(separate)}`);
}

/** Paths that need no quoting or glob escaping in ssh_config. */
const PLAIN_PATH = /^[\w/.+-]+$/;

export async function probeSsh(
  context: ProbeContext,
  fixture: Workspace,
): Promise<readonly Capability[]> {
  const id = 'ssh.include';
  // Relative includes resolve against the account's real ~/.ssh, so the path must be absolute.
  if (!PLAIN_PATH.test(fixture.root)) {
    return [unknown(id, 'the temporary directory path needs quoting')];
  }
  await fixture.writeFile('fragment', 'Host probe-match\n\tHostName included.invalid\n');
  await fixture.writeFile(
    'config',
    `Include ${fixture.root}/fragment\nHost *\n\tHostName fallback.invalid\n`,
  );
  const resolve = (host: string) =>
    outputOf(context.processes, fixtureSshResolve(context, fixture, 'config', host));
  const [match, other] = await Promise.all([resolve('probe-match'), resolve('probe-other')]);
  if (!('text' in match)) return [unknown(id, match.problem)];
  if (!('text' in other)) return [unknown(id, other.problem)];

  const matched = hasLine(match.text, 'hostname included.invalid');
  const fellThrough = hasLine(other.text, 'hostname fallback.invalid');
  return [
    judged(
      id,
      matched && fellThrough,
      `included host applied first: ${String(matched)}; other host unaffected: ${String(fellThrough)}`,
    ),
  ];
}

function hasLine(text: string, line: string): boolean {
  return text.split('\n').includes(line);
}
