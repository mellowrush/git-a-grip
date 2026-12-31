# ADR 0006: Signing trust and signer binding

Status: accepted by maintainer, 2026-12-14; amendment accepted 2026-12-31.
Terms: [glossary](../CONTEXT.md).
Resolves the binding-policy item left open by ADR 0001 and REVIEW item 4.

Context: Phase 0 showed native verification succeeds when the signing key is
trusted for a principal different from the commit's identity. Trust answers "is
this key allowed", not "is this the committer's key". The signer of a commit is
its committer; author differs after rebase or cherry-pick, or with a committer
override.

Decisions:

- Verification reports three separate results: **valid**, **trusted**, **bound**.
- **Bound** compares the trusted principal with the commit's effective
  **committer** email (equal to author email when no override).
- Managed allowed-signers entries use the identity's effective committer email as
  principal with `namespaces="git"`. Unowned entries are never rewritten.
- Binding mismatch: WARN by default; FAIL under `--strict`.
- Email change (edit/rename): plan includes a separate, plainly explained
  operation "principal X → Y; old entry kept as historical so past commits still
  verify". Shown in wizard and plan diff, never folded into a bulk change.
- Wizard explains: "the signature proves who committed, not who wrote the code".

Consequences: managed setups are bound by construction. The open
question on persistent `committer.name`/`committer.email` support is closed by the
amendment below.

## Amendment, accepted by maintainer 2026-12-31

Evidence: [decision probes](../phase-0/DECISION-PROBES.md). Git 2.34.1 can write
an unsigned commit and exit 0 when the signing program exits 0 without producing
a signature. Git 2.39.5 (Apple) and 2.43.0 abort instead.

- Verification never infers signing from the commit exit code. It reads the
  commit object: no signature header means **unsigned**, reported as FAIL when a
  signing test expected a signature. Valid, trusted and bound are evaluated only
  when a signature is present.
- The Git floor in ADR 0003 is 2.34.1. The behaviour is a documented
  limitation of affected versions: git-a-grip detects it in its own signing test
  but cannot prevent it in the user's later commits.
- Closes the `committer.*` open item: persistent `committer.*` works on 2.34.1, 2.39.5
  and 2.43.0. The introducing version was not bisected; it is at or below the floor.
