/** Returns undefined for invalid UTF-8 instead of silently replacing bytes. */
export function decodeText(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch (error: unknown) {
    if (error instanceof TypeError) return undefined;
    throw error;
  }
}
