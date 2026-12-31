export type SupportedOs = 'macos' | 'linux';

/** Maps a Node platform name to a supported one; undefined means refuse to run (ADR 0003). */
export function supportedOs(platform: string): SupportedOs | undefined {
  if (platform === 'darwin') return 'macos';
  if (platform === 'linux') return 'linux';
  return undefined;
}
