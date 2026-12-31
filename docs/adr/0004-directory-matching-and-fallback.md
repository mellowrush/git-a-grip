# ADR 0004: Directory matching and fallback policy

Status: accepted by maintainer, 2026-12-14. Terms: [glossary](../CONTEXT.md).
Resolves REVIEW open item 4 (specificity, ties, fallback). Supplements ADR 0001.

Context: P04 requires "more specific wins" among managed rules. Native
`includeIf` accepts globs, `~/`, trailing `/` and `gitdir/i:`; with arbitrary
globs specificity has no total order. Phase 0 showed gitdir matching follows the
actual git directory for linked worktrees and absorbed submodules, and that
`worktree:` conditions did not match on tested Git builds.

Decisions:

- **Rule shape:** DirectoryRule is a plain directory; no user globs. Normalize
  (absolute, `~` expanded, trailing `/`) and emit `gitdir:<path>/`. Escape or
  reject glob metacharacters in paths. Existing glob includes are external rules.
- **Specificity:** number of physical path segments; deeper wins. Emit managed
  includes broad to narrow. Same normalized physical path mapped to different
  identities is a conflict that blocks the plan.
- **Case:** probe case sensitivity per rule's volume. Case-insensitive: emit
  `gitdir/i:` and compare rules case-folded for conflicts. Case-sensitive: emit
  `gitdir:`. Unknown: emit `gitdir/i:` plus WARN.
- **Symlinks:** store lexical and physical paths; emit physical only;
  specificity/conflicts on physical. Lexical ≠ physical: INFO. Symlink retargeted
  later: drift, re-approval required. Missing directory: lexical only, WARN,
  resolved at apply with stale check. **Condition:** probe must confirm Git
  matches realpaths on tested builds; otherwise emit both forms for symlinked
  paths only and amend this ADR.
- **Anchor path:** identity follows the git directory. Linked worktrees follow
  the main repository; absorbed submodules follow the parent. Checkout-path vs
  anchor-path identity mismatch: WARN with both paths. Suggested fix is a
  RepositoryOverride; plan states it applies to all worktrees of the repository.
  Bare repositories map by their own path (INFO). No `worktree:` conditions in
  0.1.0.
- **Fallback policy:** exactly one of default identity, strict, external.
  - Fresh setup defaults to default identity; strict offered in advanced path.
  - Adopt defaults to external, offering conversion to managed default identity.
  - Strict requires a separately approved operation removing global `user.*`,
    shown on its own in the plan diff; declining blocks the plan.
  - Every inspect reports `GIT_AUTHOR_*`/`GIT_COMMITTER_*` overrides.

Consequences: glob users keep their rules but unmanaged. Case and realpath
behaviour confirmed by [decision probes](../phase-0/DECISION-PROBES.md): physical
`gitdir:` patterns match through symlinks on every tested build, so no amendment
is needed. Linux ran on case-sensitive overlay/tmpfs; ext4 itself is untested.
