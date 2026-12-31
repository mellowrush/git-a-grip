# ADR 0001: Native resolution and bounded inspection

Status: accepted by maintainer 2026-12-14 (proposed 2026-12-13). Open points
resolved by ADRs 0004 (matching, fallback), 0006 (binding policy) and 0007 (SSH).

Context: [Phase 0 findings](../phase-0/FINDINGS.md) show order-sensitive Git includes,
persistent committer overrides, scalar excludes, additive SSH IdentityFile entries
and executable Match conditions during ssh -G. Product promises must preserve
native behavior and SECURITY.md prohibits automatic untrusted execution.

Follow-up evidence: [official-source/path review](../phase-0/FOLLOWUP.md).
Git development documentation now describes a worktree include condition, while
local Apple Git 2.39.5 does not match the ordinary/linked fixtures using it.
Do not treat checkout-based mapping as universally unavailable or universally
supported: any future use needs released-version evidence and capability tests.
This observation does not approve the ADR or change the support matrix.

Proposed decisions:

- Use native author/committer configuration, subject to capability checks; no runtime
  wrapper or background process to persist identity selection.
- Order managed directory includes broad to narrow. Conflicts with external values
  remain findings; generated order is not authority over all native scopes.
- Do not use include files to pretend scalar excludes/trust paths are additive.
  Migration requires preservation and explicit review.
- Default inspection treats config as data. Never run ssh -G on arbitrary discovered
  config. Only evaluate a demonstrably safe synthetic projection; if accurate
  projection is unavailable, report unknown. Active operations need separate consent.
- Report configured, applied, cryptographically valid, trusted and authenticated as
  separate evidence states. Key presence proves neither authentication nor account.
- Treat author-email binding as distinct from signer trust: native verification can
  succeed with a different allowed principal. Report the evidence; decide binding
  policy explicitly before implementing verification.
- Never describe ignore concatenation as behavior preservation: a later broad pattern
  can cancel an existing negation. Trust migration likewise must retain signer
  restrictions and revocation behavior, not merely public-key text.
- Detect linked worktrees and worktree configuration scope before offering mappings;
  checkout-path gitdir rules do not provide the ordinary directory behavior there.

Consequences: additional capability/safety fixtures are required; complex SSH Match
and include behavior may yield unknown. No relaxation of P01–P14 or SECURITY.md is
approved. Exact parser/projection policy, native process allowlist, minimum versions
and cross-platform support remain unresolved. Acceptance requires maintainer review
and further Phase 0 evidence; this ADR does not authorize Phase 1 implementation.
