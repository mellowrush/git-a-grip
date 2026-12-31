import { EXIT_CODE, type ExitCode } from '#domain/exit-code.js';

export type ErrorCode =
  | 'unexpected'
  | 'invalid-input'
  | 'unsupported-platform'
  | 'conflict'
  | 'apply-failed'
  | 'interrupted';

const EXIT_CODE_BY_ERROR = {
  unexpected: EXIT_CODE.unexpected,
  'invalid-input': EXIT_CODE.invalidInput,
  'unsupported-platform': EXIT_CODE.invalidInput,
  conflict: EXIT_CODE.conflict,
  'apply-failed': EXIT_CODE.applyFailed,
  interrupted: EXIT_CODE.interrupted,
} as const satisfies Record<ErrorCode, ExitCode>;

/** An expected failure. The message is shown to the user and must not contain secrets. */
export class GripError extends Error {
  override readonly name = 'GripError';
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
  }

  get exitCode(): ExitCode {
    return EXIT_CODE_BY_ERROR[this.code];
  }
}

export function exitCodeForError(error: unknown): ExitCode {
  return error instanceof GripError ? error.exitCode : EXIT_CODE.unexpected;
}
