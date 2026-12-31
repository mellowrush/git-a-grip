# ADR 0005: Native file placement, ownership, lifecycle and retention

Status: accepted by maintainer, 2026-12-14. Terms: [glossary](../CONTEXT.md).
Resolves parts of REVIEW open item 6.

Context: Git and SSH config have no native ownership metadata. Missing include
files are silently ignored by both, so fragments inside the tool's state
directory would silently stop applying after uninstall (T15). OpenSSH uses
first-value-wins, so Include placement matters. `core.excludesFile` is scalar and
ignore concatenation can cancel existing negations.

Decisions:

- **Placement:** Git fragments in `~/.config/git/git-a-grip/<identity-id>.gitconfig`,
  loaded by `includeIf` lines in the effective global Git config. SSH fragment in
  `~/.ssh/config.d/git-a-grip.conf`, loaded by one `Include` line placed before
  the first `Host`/`Match` block of `~/.ssh/config`; the plan shows this edit
  explicitly, including when it moves above an existing `Host *` block.
- **Ownership:** applied state records each owned file/block/line with content
  hash and is the authority. A one-line `# managed by git-a-grip` comment marks
  lines added to user files; it is a hint only. Hash mismatch = externally
  modified: cleanup keeps and reports it.
- **Tool state** (`~/.config/git-a-grip/`): desired state, applied state,
  snapshots, journals, plans. Deleting it leaves Git and SSH working.
- **State comparison:** in sync, pending change, drift, conflict, external, by
  content hash. Drift never auto-fixed.
- **Global ignores:** locate the effective excludes file (configured
  `core.excludesFile`, else XDG default); create default only if absent; never
  change `core.excludesFile`. Append one marked managed block at the end. Before
  writing, check managed patterns against existing negations; a match or
  ambiguity is a conflict (keep/skip/explicit replace). Check is syntactic and
  may report false positives.
- **Retention:** no automatic deletion; explicit `backup prune` with preview.
  State directory 0700, files 0600, enforced on creation. Refuse to run if the
  state directory is a symlink, owned by another user, or group/world-writable.
  Saved plans have no expiry; fingerprint stale checks cover them. `status` shows
  snapshot count and size. Snapshots (bytes + mode, owner, mtime, hash) and
  journals are grouped per apply ID; `rollback <apply-id>`.
- **Identity lifecycle (P12):**
  - Disable: remove includes and fragment; keep identity in desired state with
    `enabled: false`; plan lists directories that will use the fallback policy;
    keep trust entries and keys. Re-enable regenerates from desired state.
  - Remove: all rules/overrides targeting it must be reassigned or explicitly
    dropped (else conflict, exit 4, not skippable by `--yes`). Removing the
    default identity requires a new fallback policy in the same plan. Owned
    artifacts removed. Allowed-signers entries kept as historical; deleting them
    is a separate approval with a warning that old signatures stop verifying.
    Keys never deleted; report lists keys left in place. Local overrides removed
    only if hash matches.

Consequences: two anchor edits in user files (global Git config includes, SSH
Include line); everything else in dedicated fragments.
