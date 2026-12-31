import { EXIT_CODE, type ExitCode } from '#domain/exit-code.js';

/** Published identifiers: never rename or reuse one. */
export const FINDING_IDS = [
  'git.not-found',
  'git.version-untested',
  'git.version-unknown',
  'git.capability-missing',
  'git.capability-unknown',
  'ssh.not-found',
  'ssh.version-untested',
  'ssh.version-unknown',
  'ssh.capability-missing',
  'ssh.capability-unknown',
  'ssh-keygen.not-found',
] as const;

export type FindingId = (typeof FINDING_IDS)[number];

export type Severity = 'PASS' | 'INFO' | 'WARN' | 'FAIL';

/** `unknown`: could not be established safely. `skipped`: deliberately not attempted. */
export type VerificationStatus = 'verified' | 'failed' | 'unknown' | 'skipped';

export interface Finding {
  readonly id: FindingId;
  readonly severity: Severity;
  /** What the finding is about, such as an executable or capability name. */
  readonly scope: string;
  readonly explanation: string;
  readonly impact: string;
  readonly evidence: readonly string[];
  readonly suggestion: string;
  readonly verification: VerificationStatus;
}

export function exitCodeForFindings(
  findings: readonly Finding[],
  options: { readonly strict: boolean },
): ExitCode {
  const failed = findings.some(
    ({ severity, verification }) =>
      severity === 'FAIL' ||
      (options.strict && (severity === 'WARN' || verification === 'unknown')),
  );
  return failed ? EXIT_CODE.checkFailed : EXIT_CODE.success;
}
