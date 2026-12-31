# ADR 0002: Operation-specific inspection boundaries

Status: accepted by maintainer 2026-12-14 (proposed 2026-12-13). Bounds set in
ADR 0008; process cancellation in ADR 0011; SSH static-only inspection in ADR 0007; Windows deferred by ADR 0003.
The per-command allowlist itself is still to be written during Phase 1.

Context: [Phase 0 review](../phase-0/REVIEW.md) demonstrates that Git status can
execute a configured fsmonitor independently of hooksPath, SSH -G can execute
Match exec despite connection-related safety flags, and a failed signing command
can already have executed gpg.ssh.program. Read-oriented intent, shell:false and
nonzero exit codes do not establish safety. SECURITY.md prohibits automatic
execution of discovered untrusted directives.

Proposed decisions:

- Classify each native executable, command and option set by possible effects.
  Keep an explicit inspection allowlist with capability and adversarial fixtures.
  Do not admit status, diff, commit, signing or arbitrary git var queries as generic
  shortcuts against unchecked user configuration. Each allowed query needs review.
- Limit inherited environment and capture config/environment overrides as evidence
  without silently presenting a sanitized environment as the user's effective one.
  Locate and validate native executables; argument arrays do not prevent helpers
  that native tooling itself chooses to execute.
- Treat include traversal as a separate read-safety problem: constrain depth,
  files/bytes, time and output; handle special files, inaccessible files, symlinks,
  cycles and changing inputs. Where a safe complete observation is unavailable,
  report partial/unknown and block dependent plans. Exact limits remain undecided.
- Never pass discovered SSH config directly to -G. Only a demonstrably safe and
  equivalent synthetic projection may be evaluated. Preserve Include ordering,
  additive values, conditions and multipass effects; otherwise report unknown.
  A connection-helper denylist alone is insufficient.
- Active verification remains separately approved. Use isolated repositories,
  explicit reviewed executable/config selections, disabled unintended helpers,
  no inherited agent by default, and synthetic keys unless another mode is
  explicitly approved. Native tooling handles private keys. Network tests require
  consent and host verification; no pushes or automatic host trust.
- Establish per-platform process cancellation and resource containment with real
  experiments; do not claim that a Node/Python timeout kills all helper descendants.
  Windows shell wrappers, search, ACL and reparse-point behavior remain gates.

Consequences: complex configurations can yield unknown effective observations.
That is permitted by the existing contract and must be actionable in diagnostics.
The allowlist, projection/parser design, bounds and platform containment are still
unresolved; these proposals are not implementation or a security guarantee.
This ADR supplements ADR 0001 without approving it or relaxing any requirement.
