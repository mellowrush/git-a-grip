import { combineExitCodes, type ExitCode } from '#domain/exit-code.js';
import { exitCodeForFindings, type Finding, type VerificationStatus } from '#domain/finding.js';
import { SCHEMA_VERSION } from '#domain/schema-version.js';

export interface VerificationResult {
  readonly check: string;
  readonly status: VerificationStatus;
  readonly evidence: readonly string[];
}

export interface Failure {
  readonly exitCode: ExitCode;
  readonly message: string;
}

/** The JSON envelope from CLI.md. */
export interface Report {
  readonly schemaVersion: typeof SCHEMA_VERSION.report;
  readonly command: string;
  readonly status: 'ok' | 'failed';
  readonly findings: readonly Finding[];
  readonly changes: readonly string[];
  readonly verification: readonly VerificationResult[];
  readonly limitations: readonly string[];
  /** Every failure, including those the exit code does not show (ADR 0008). */
  readonly failures: readonly Failure[];
  readonly exitCode: ExitCode;
}

export interface ReportInput {
  readonly command: string;
  readonly strict: boolean;
  readonly findings?: readonly Finding[];
  readonly changes?: readonly string[];
  readonly verification?: readonly VerificationResult[];
  readonly limitations?: readonly string[];
  readonly failures?: readonly Failure[];
}

export function createReport(input: ReportInput): Report {
  const { command, strict, findings = [], verification = [], failures = [] } = input;
  const verificationFailed = verification.some(
    ({ status }) => status === 'failed' || (strict && status === 'unknown'),
  );
  const exitCode = combineExitCodes([
    ...failures.map((failure) => failure.exitCode),
    exitCodeForFindings(findings, { strict }),
    verificationFailed ? 3 : 0,
  ]);
  return {
    schemaVersion: SCHEMA_VERSION.report,
    command,
    status: exitCode === 0 ? 'ok' : 'failed',
    findings,
    changes: input.changes ?? [],
    verification,
    limitations: input.limitations ?? [],
    failures,
    exitCode,
  };
}
