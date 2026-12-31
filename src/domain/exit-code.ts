/** Exit codes from CLI.md. */
export const EXIT_CODE = {
  success: 0,
  unexpected: 1,
  invalidInput: 2,
  checkFailed: 3,
  conflict: 4,
  applyFailed: 5,
  interrupted: 130,
} as const;

export type ExitCode = (typeof EXIT_CODE)[keyof typeof EXIT_CODE];

/** Most important first (ADR 0008). */
const PRECEDENCE: readonly ExitCode[] = [130, 5, 1, 2, 4, 3, 0];

export function combineExitCodes(codes: readonly ExitCode[]): ExitCode {
  return PRECEDENCE.find((code) => codes.includes(code)) ?? EXIT_CODE.success;
}
