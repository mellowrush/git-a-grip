import { expect, test } from 'vitest';
import { FINDING_IDS, type Finding } from '#domain/finding.js';
import { createReport } from '#domain/report.js';

const finding: Finding = {
  id: 'git.version-untested',
  severity: 'WARN',
  scope: 'git',
  explanation: '',
  impact: '',
  evidence: [],
  suggestion: '',
  verification: 'verified',
};

test('finding IDs are stable: changing this list breaks consumers', () => {
  expect(FINDING_IDS).toEqual([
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
  ]);
});

test('an empty report has the complete versioned envelope', () => {
  expect(createReport({ command: 'doctor', strict: false })).toEqual({
    schemaVersion: 1,
    command: 'doctor',
    status: 'ok',
    findings: [],
    changes: [],
    verification: [],
    limitations: [],
    failures: [],
    exitCode: 0,
  });
});

test.each([
  { severity: 'WARN', verification: 'verified', relaxed: 0, strict: 3 },
  { severity: 'INFO', verification: 'unknown', relaxed: 0, strict: 3 },
  { severity: 'INFO', verification: 'skipped', relaxed: 0, strict: 0 },
  { severity: 'FAIL', verification: 'failed', relaxed: 3, strict: 3 },
] as const)('$severity/$verification exits $relaxed, or $strict when strict', (row) => {
  const findings = [{ ...finding, severity: row.severity, verification: row.verification }];
  expect(createReport({ command: 'doctor', strict: false, findings }).exitCode).toBe(row.relaxed);
  expect(createReport({ command: 'doctor', strict: true, findings }).exitCode).toBe(row.strict);
});

test('an unknown verification fails only when strict', () => {
  const verification = [{ check: 'signing', status: 'unknown', evidence: [] }] as const;
  expect(createReport({ command: 'verify', strict: false, verification }).exitCode).toBe(0);
  expect(createReport({ command: 'verify', strict: true, verification }).exitCode).toBe(3);
});

test('lists every failure while exiting with the most important one', () => {
  const failures = [
    { exitCode: 4, message: 'conflict' },
    { exitCode: 5, message: 'apply' },
  ] as const;
  const report = createReport({ command: 'apply', strict: false, failures });
  expect(report).toMatchObject({ status: 'failed', exitCode: 5, failures });
});
