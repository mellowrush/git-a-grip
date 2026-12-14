# Architecture

## Boundaries
Single npm package initially, developed with pnpm. macOS and Linux only in 0.1.0 ([ADR 0003](docs/adr/0003-platform-and-version-support.md)). TypeScript strict, ESM, Node 24 and 26; provisional Commander, Clack, Zod, Vitest, ESLint, Prettier, GitHub Actions. Prefer native APIs. Validate dependency versions and Windows process behaviour before selection.

CLI/presentation → application use cases → domain policies and ports ← infrastructure adapters. Core never imports terminal UI or platform-specific APIs. Adapters: Git, SSH, process execution, filesystem, platform paths/permissions, state storage. Inject adapters for tests. Keep native executable output separate from domain findings.

## Domain model
Terms are defined in the [glossary](docs/CONTEXT.md); decisions in ADRs 0001–0010.
- Identity: stable ID, display name, author details, optional committer override, authentication reference, signing reference, preferences, enabled state.
- DirectoryRule: identity ID, plain directory (no globs) with lexical and physical paths, case-sensitivity of its volume; specificity = physical segment count ([ADR 0004](docs/adr/0004-directory-matching-and-fallback.md)). RepositoryOverride: repository locator, identity ID, approved local changes; shared by all linked worktrees. Rules match a repository's anchor path (its git directory).
- FallbackPolicy: exactly one of default identity, strict, external.
- Authentication: host alias, real hostname, SSH user, optional port, key reference or external configuration; independent of signing.
- Signing: mode, key reference, required/optional policy, trust principals and public key references. Preserve unsupported signing modes.
- Observation: effective values, origins/scopes, raw relevant evidence, capabilities, limitations and timestamps.
- Finding: stable ID, severity, explanation, impact, evidence, suggested resolution, verification status.
- Plan: schema version, plan ID, desired revision, observed fingerprints, ordered operations, ownership, conflicts, prerequisites, risk and rollback metadata.
- Snapshot: protected original bytes/metadata or absence marker, affected paths, operation journal and integrity hashes.

## State and storage
Desired state = user intent; applied state = last successful managed changes; observed state = current native environment. Three-way comparison by content hash yields in sync, pending change, drift, conflict or external; drift is never auto-fixed. Desired state never automatically overrides reality. Use versioned JSON with schema validation and explicit migrations. Unix default XDG_CONFIG_HOME or ~/.config/git-a-grip/config.json; Windows platform-native config directory unless explicitly overridden. Separate protected state/backups from portable config. Store references, not private keys or credentials. Export excludes snapshots, secrets and machine-specific observations by default. Import validates schema, paths, ownership and key availability.

## Inspection and resolution
Use native Git commands to discover effective config, scopes and origins, with capability-aware fallbacks. Inspect system/global/local/worktree configuration, environment overrides, conditional includes and actual repository context. Respect custom HOME/XDG/GIT_CONFIG settings; do not assume ~/.gitconfig is the only file. Use native effective SSH configuration inspection where safe; beware Match exec and other executable directives. Do not evaluate untrusted executable directives automatically. Include reads use a bounded metadata pre-pass before native listing ([ADR 0008](docs/adr/0008-inspection-bounds-and-exit-codes.md)); SSH config is parsed statically only in 0.1.0. Inspect only public keys and file metadata. Report inaccessible or unsupported checks as unknown, not pass.

Directory matching uses verified Git conditional include semantics (normally gitdir patterns); trailing slash, case, symlink, nested include ordering, linked worktrees and Windows paths require fixtures. Do not assume a worktree: include condition exists. Explicit local overrides can be superseded by other Git scopes or environment settings; report actual precedence. Strict mode is optional: user.useConfigOnly plus deliberate fallback policy, with effective identity tests. Committer overrides may require environment or other mechanisms; validate native persistence semantics before promising them.

## Native configuration and ownership
Placement, ownership, ignores, lifecycle and retention: [ADR 0005](docs/adr/0005-native-ownership-and-writes.md). SSH key selection defaults to per-identity core.sshCommand; no generated insteadOf ([ADR 0007](docs/adr/0007-ssh-key-selection-inspection-and-testing.md)). Prefer dedicated managed identity files and narrowly scoped includes; preserve unrelated bytes/comments/order where feasible. SSH managed fragments or marked blocks only, with ordering tested against OpenSSH first-value semantics. Never claim an alias controls authentication unless the remote URL or effective SSH invocation selects it; remote rewrites require explicit approval. Dedicated allowed-signers file must preserve existing effective trust or require explicit migration approval. Git has one effective core.excludesFile: merge safely or use an explicitly approved managed replacement preserving existing patterns. Do not assume additive includes for these scalar paths. Existing unmanaged files/keys are never claimed silently.

## Planning and execution
1. Observe without configuration writes; record fingerprints and relevant metadata.
2. Compare desired/applied/observed states; produce minimal ordered operations and explicit conflicts.
3. Resolve keep (retain observed), adopt (update desired), replace (approved change), skip (unresolved, no dependent writes). Unattended mode fails unresolved conflicts.
4. Validate plan, paths, capabilities, permissions and native syntax using isolated fixtures where possible.
5. Approve reviewed plan; recheck fingerprints, acquire tool-local lock, snapshot affected files before writing.
6. Stage writes on same filesystem where possible; preserve permissions; use atomic replacement per file where supported. Journal each step; validate after writes; stop and recover on failure.
7. Record applied state only for successful operations; report partial outcomes and verification separately.

Multi-file atomicity is not guaranteed. Rollback uses journal and snapshots, checks current fingerprints and refuses to overwrite later external edits without explicit resolution. Never delete generated or existing keys as automatic rollback. Repeated identical plans must be no-ops. Cleanup removes only recorded owned entries after preview; retain externally modified entries pending resolution.

## Technical validation gates
Verify Git include semantics, config parsing/escaping, scope precedence, signing key formats, allowed-signers syntax and trust, SSH Include/Host/Match behaviour, agent handling, safe process spawning, Windows ACLs and path rules. Verify package/executable name availability and supported version matrix. Document capability gaps before release. No arbitrary safe.directory changes.
