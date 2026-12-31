export interface ConfigEntry {
  readonly scope: string;
  readonly origin: string;
  /** Section and variable are lower case; a subsection keeps its case. */
  readonly key: string;
  /** Absent for a variable written without `=`, which Git treats as true. */
  readonly value?: string;
}

/**
 * Parses `git config --list --show-origin --show-scope -z`.
 * Returns undefined for output that does not have that shape.
 */
export function parseConfigList(output: string): readonly ConfigEntry[] | undefined {
  if (output === '') return [];
  const fields = output.split('\0');
  if (fields.pop() !== '' || fields.length % 3 !== 0) return undefined;

  const entries: ConfigEntry[] = [];
  for (let index = 0; index < fields.length; index += 3) {
    const [scope, origin, assignment] = fields.slice(index, index + 3);
    if (!scope || !origin || !assignment) return undefined;
    const separator = assignment.indexOf('\n');
    entries.push(
      separator === -1
        ? { scope, origin, key: assignment }
        : {
            scope,
            origin,
            key: assignment.slice(0, separator),
            value: assignment.slice(separator + 1),
          },
    );
  }
  return entries;
}
