import { exitCodeForError, GripError } from '#domain/errors.js';
import { EXIT_CODE, type ExitCode } from '#domain/exit-code.js';
import { detectPlatform, type HostFacts } from '#infrastructure/platform.js';

export interface CliIo {
  readonly out: (text: string) => void;
  readonly err: (text: string) => void;
}

const HELP = `git-a-grip: Your configuration. Finally coherent.

Usage: git-a-grip [--help]

No commands are implemented yet.
`;

/** Phase 1 entry point: refuses unsupported platforms and prints help. */
export function runCli(args: readonly string[], host: HostFacts, io: CliIo): ExitCode {
  try {
    detectPlatform(host);
    const [first] = args;
    if (first !== undefined && first !== '--help' && first !== '-h') {
      throw new GripError('invalid-input', 'Unknown command or option. See git-a-grip --help.');
    }
    io.out(HELP);
    return EXIT_CODE.success;
  } catch (error: unknown) {
    io.err(`${error instanceof GripError ? error.message : 'Unexpected error.'}\n`);
    return exitCodeForError(error);
  }
}
