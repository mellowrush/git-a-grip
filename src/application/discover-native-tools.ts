import { decodeText } from '#application/decode-text.js';
import { gitVersion, sshVersion } from '#application/native-commands.js';
import { probeGit, probeSsh } from '#application/probe-capabilities.js';
import {
  meetsFloor,
  parseVersion,
  VERSION_FLOOR,
  type Capability,
  type ToolName,
  type Version,
} from '#domain/native-tools.js';
import type { FileReader, Platform, ProcessRunner, WorkspaceProvider } from '#domain/ports.js';

export interface NativeToolsPorts {
  readonly platform: Platform;
  readonly files: FileReader;
  readonly processes: ProcessRunner;
  readonly workspaces: WorkspaceProvider;
}

export interface VersionedTool {
  readonly path: string;
  /** Absent when the version could not be read. */
  readonly version?: Version;
  readonly versionText: string;
  readonly meetsFloor: boolean;
}

export interface NativeTools {
  readonly git?: VersionedTool;
  readonly ssh?: VersionedTool;
  readonly sshKeygen?: { readonly path: string };
  readonly capabilities: readonly Capability[];
  /** Writes need Git at or above the floor, and SSH too when it is installed (ADR 0003). */
  readonly writesSupported: boolean;
}

export async function discoverNativeTools(
  ports: NativeToolsPorts,
  signal?: AbortSignal,
): Promise<NativeTools> {
  const [git, ssh, keygenPath] = await Promise.all([
    inspectTool(ports, 'git', signal),
    inspectTool(ports, 'ssh', signal),
    locate(ports, 'ssh-keygen'),
  ]);
  const capabilities = await Promise.all([
    git ? probe(ports, 'git', git.path, signal) : [],
    ssh ? probe(ports, 'ssh', ssh.path, signal) : [],
  ]);
  return {
    ...(git && { git }),
    ...(ssh && { ssh }),
    ...(keygenPath !== undefined && { sshKeygen: { path: keygenPath } }),
    capabilities: capabilities.flat(),
    writesSupported: git?.meetsFloor === true && ssh?.meetsFloor !== false,
  };
}

async function locate(
  { platform, files }: NativeToolsPorts,
  name: ToolName,
): Promise<string | undefined> {
  for (const directory of platform.searchPath) {
    const path = `${directory.replace(/\/+$/, '')}/${name}`;
    if (await files.isExecutableFile(path)) return path;
  }
  return undefined;
}

async function inspectTool(
  ports: NativeToolsPorts,
  name: 'git' | 'ssh',
  signal: AbortSignal | undefined,
): Promise<VersionedTool | undefined> {
  const path = await locate(ports, name);
  if (path === undefined) return undefined;

  const tool = { executable: path, searchPath: ports.platform.searchPath, signal };
  const result = await ports.processes.run(name === 'git' ? gitVersion(tool) : sshVersion(tool));
  if (result.outcome !== 'exited' || result.exitCode !== 0) {
    const versionText =
      result.outcome === 'exited' ? `exit code ${String(result.exitCode)}` : result.outcome;
    return { path, versionText, meetsFloor: false };
  }
  const text = decodeText(name === 'git' ? result.stdout : result.stderr) ?? '';
  const version = parseVersion(name, text);
  return {
    path,
    ...(version && { version }),
    versionText: text.split('\n')[0] ?? '',
    meetsFloor: version !== undefined && meetsFloor(version, VERSION_FLOOR[name]),
  };
}

async function probe(
  { platform, processes, workspaces }: NativeToolsPorts,
  name: 'git' | 'ssh',
  executable: string,
  signal: AbortSignal | undefined,
): Promise<readonly Capability[]> {
  const context = { processes, executable, searchPath: platform.searchPath, signal };
  const run = name === 'git' ? probeGit : probeSsh;
  return workspaces.withWorkspace((fixture) => run(context, fixture));
}
