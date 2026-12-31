# Domain glossary

Status: agreed in design review 2026-12-14. Use these terms exactly in docs,
JSON output, finding IDs and code. Decisions: ADRs 0003–0010.

## Identities and matching

- **Identity** — named, managed set of author details, optional committer
  override, optional authentication and signing references, preferences and
  enabled state. Stable ID independent of display name.
- **DirectoryRule** — maps one plain directory (no user globs) to one identity.
  Stores a **lexical path** (as entered; display only) and a **physical path**
  (realpath at plan time; used for emission, specificity and conflicts).
  Specificity = number of physical path segments; deeper wins. Same normalized
  path → different identities = conflict. See ADR 0004.
- **RepositoryOverride** — explicit identity for one repository, written to its
  local config. Shared by all linked worktrees of that repository.
- **Anchor path** — the repository's actual git directory. Rules match the anchor
  path, not the checkout path. Linked worktrees anchor in the main repository;
  absorbed submodules anchor in the parent's `.git/modules`. Checkout path is
  display only.
- **External rule** — native include/condition not written by the tool (e.g. glob
  `includeIf`, `insteadOf`). Preserved, inspected, never managed.
- **Fallback policy** — exactly one per environment, governs repositories no rule
  matches:
  - **default identity** — one managed identity written to global `user.*`;
  - **strict** — `user.useConfigOnly=true`, no global `user.*`; unmatched commits
    fail. A guard, not enforcement: `GIT_AUTHOR_*`/`GIT_COMMITTER_*` override it;
  - **external** — existing global `user.*` left unmanaged and reported.
- **Configured vs effective identity** — configured is what files say; effective is
  what Git would use in a given context, including environment overrides.

## Ownership and state

- **Owned / managed** — a file, block or line the tool wrote, recorded in applied
  state with path and content hash. Applied state is the authority; comment
  markers are hints only. Keys are referenced, never owned for deletion.
- **Desired state** — user intent. **Applied state** — last successful managed
  writes. **Observed state** — current native environment.
- State comparison (by content hash, never timestamps):

| desired vs applied | applied vs observed | Term |
|---|---|---|
| same | same | **in sync** |
| changed | same | **pending change** |
| same | changed | **drift** |
| changed | changed | **conflict** |
| — | exists, never written by tool | **external** |

  Drift is never auto-fixed: keep theirs, restore ours or adopt into desired.
  Conflicts block until resolved; `--yes` does not resolve them.
- **Apply ID** — groups snapshots and journal for one apply; target of
  `rollback <apply-id>`.

## Observation

- **Partial** — observation stopped at a bound or rejected input (special file,
  limit, escaping symlink, cycle). Finding names file and limit; dependent plans
  blocked.
- **Unknown** — check could not establish a result safely (unmodelled SSH
  `Match`, changed input during read, timeout). Never reported as pass. WARN by
  default; counts as failure under `--strict`.

## Signing and authentication

- **unsigned** — commit object has no signature header. Read from the object,
  never inferred from the commit exit code. FAIL when a signing test expected a
  signature; valid, trusted and bound are then not evaluated.
- **valid** — signature verifies cryptographically.
- **trusted** — signing key is in allowed-signers under some principal.
- **bound** — that principal equals the commit's effective **committer** email
  (equals author when no committer override). Mismatch: WARN; FAIL under
  `--strict`.
- **Historical principal** — allowed-signers entry kept after an email change or
  identity removal so past commits still verify.
- **authenticated** — native SSH log shows public-key authentication to the host
  in an opt-in active test. Account identity is never inferred; server text is
  shown verbatim.
- Evidence states stay separate: configured, applied, valid, trusted, bound,
  authenticated.

## Output

- **Export** — portable desired state, unredacted (user's own data, no secrets).
- **Diagnostic report** — doctor/inspect output; redacted by default.
