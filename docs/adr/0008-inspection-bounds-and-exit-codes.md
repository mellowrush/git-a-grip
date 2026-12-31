# ADR 0008: Include read bounds and exit-code precedence

Status: accepted by maintainer, 2026-12-14. Terms: [glossary](../CONTEXT.md).
Resolves the bounds left undecided by ADR 0002 and exit-code precedence required
by CLI.md.

Context: hostile or broken includes may reference special files, huge files or
cycles. Phase 0 showed `git config --list` left the fsmonitor helper dormant in
the tested fixture, making it an allowlist candidate.

Decisions:

- **Include reading:**
  1. Metadata pre-pass over the include graph: `lstat` and bounded reads of
     `include.path`/`includeIf` lines only. Reject non-regular files,
     unreadable files, symlinks escaping allowed roots (reported, not followed)
     and cycles. Initial limits: depth 10, 64 files, 1 MiB per file, 8 MiB total.
  2. Only if clean: `git config --list --show-origin --show-scope -z` with
     restricted environment, 10 s timeout and 16 MiB output cap.
  3. Any limit or rejection: that scope's observation is **partial**; finding
     names file and limit; plans touching that scope blocked.
  - Pre-pass fingerprints compared after listing; change → **unknown**. TOCTOU
    gap is narrowed, not eliminated.
  - Limits are initial and tuned by adversarial fixtures. Git's native
    maximum include depth is 10 on every tested build
    ([decision probes](../phase-0/DECISION-PROBES.md)).
- **Exit-code precedence:** `130 > 5 > 1 > 2 > 4 > 3 > 0`. JSON envelope lists
  every failure. Warnings never fail except under `--strict`, where WARN and
  unknown become 3.

Consequences: Git stays authoritative for config semantics; the tool explains
why an observation is incomplete.
