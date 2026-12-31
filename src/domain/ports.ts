import type { SupportedOs } from '#domain/platform.js';

export interface Platform {
  readonly os: SupportedOs;
  readonly home: string;
  /** Absolute PATH entries only: relative ones would resolve against an untrusted directory. */
  readonly searchPath: readonly string[];
  /** Snapshot for evidence. Never pass it to a child process wholesale (ADR 0002). */
  readonly environment: Readonly<Record<string, string>>;
}

export interface ProcessRequest {
  /** Absolute path, so nothing searches PATH again. */
  readonly executable: string;
  readonly args: readonly string[];
  readonly cwd: string;
  /** The child's complete environment; nothing is inherited. */
  readonly env: Readonly<Record<string, string>>;
  readonly timeoutMs: number;
  /** Limit for stdout and stderr together. */
  readonly maxOutputBytes: number;
  readonly signal?: AbortSignal;
}

/** Only `exited` is an answer. Every other outcome means the result is unknown. */
export type ProcessResult =
  | {
      readonly outcome: 'exited';
      readonly exitCode: number;
      readonly stdout: Uint8Array;
      readonly stderr: Uint8Array;
    }
  | { readonly outcome: 'signalled'; readonly signal: string }
  | { readonly outcome: 'timed-out' }
  | { readonly outcome: 'cancelled' }
  | { readonly outcome: 'output-limit' }
  | { readonly outcome: 'not-started'; readonly reason: string };

export interface ProcessRunner {
  /** Runs a non-interactive process. Rejects only when the request itself is malformed. */
  run(request: ProcessRequest): Promise<ProcessResult>;
}

export type FileKind = 'file' | 'directory' | 'symlink' | 'other';

export interface FileFacts {
  readonly kind: FileKind;
  readonly size: number;
  /** Permission bits only. */
  readonly mode: number;
  readonly uid: number;
}

export type FileAccessFailure = 'missing' | 'denied' | 'symlink' | 'not-regular' | 'too-large';

export type FileResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: FileAccessFailure };

export interface FileReader {
  /** Does not follow a final symlink. */
  facts(path: string): Promise<FileResult<FileFacts>>;
  physicalPath(path: string): Promise<FileResult<string>>;
  /**
   * Refuses special files and final symlinks, and never blocks on a FIFO.
   * Callers must not pass private key paths.
   */
  read(path: string, limits: { readonly maxBytes: number }): Promise<FileResult<Uint8Array>>;
  /** Follows symlinks; true only for a regular file the current user may execute. */
  isExecutableFile(path: string): Promise<boolean>;
}

/** A private temporary directory. Not for user files. */
export interface Workspace {
  /** Physical path. */
  readonly root: string;
  makeDirectory(relativePath: string): Promise<void>;
  writeFile(relativePath: string, content: string): Promise<void>;
}

export interface WorkspaceProvider {
  /** Removes the workspace afterwards, including when `use` fails. */
  withWorkspace<T>(use: (workspace: Workspace) => Promise<T>): Promise<T>;
}
