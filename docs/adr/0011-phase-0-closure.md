# ADR 0011: Process cancellation, signing test and Phase 0 closure

Status: accepted 2026-12-31. The maintainer delegated the remaining Phase 0
decisions and asked for the gate to be closed; revise if later evidence disagrees.
Terms: [glossary](../CONTEXT.md).

Context: three items kept Phase 0 open: the cancellation experiment required by
ADR 0002, the unspecified `--signing-test`, and GitHub owner name availability.

## Process cancellation

Evidence: [`cancel-probe.mjs`](../phase-0/cancel-probe.mjs) and
[results](../phase-0/results-cancel.json), macOS (Node 25.6) and Linux (Node 24.24,
Alpine container). Killing only the direct child leaves its grandchild running.
Killing the process group stops both. A grandchild that starts its own session
survives a group kill.

- Non-interactive native processes run in their own process group (`detached: true`).
  On timeout or cancellation: SIGTERM to the group, 500 ms grace, SIGKILL to the
  group. The result is **unknown**, never a pass.
- Interactive processes (passphrase, PIN or touch prompts) stay in the foreground
  with the inherited terminal, because a new session loses it. They have no
  timeout; the user interrupts them.
- Known limitation: a helper that starts its own session can outlive cancellation.
  Avoiding execution of untrusted helpers (ADR 0002) remains the primary control.

## `--signing-test`

- Runs only with the flag or an explicit wizard confirmation, per run. `--yes` is
  not consent. No network.
- Creates one empty commit in a temporary repository with isolated HOME and
  Git config, hooks disabled, then removes the repository. User repositories,
  configuration and trust files are never written.
- Uses only the identity's name, emails, SSH signing key reference and
  allowed-signers file. Signs with the native `ssh-keygen`; discovered
  `gpg.ssh.program` or other signing programs are never executed. If one is
  configured, the test is refused and reported **unknown** with the reason.
- GPG and X.509 signing are not tested in 0.1.0: reported **unknown**.
- The inherited agent is allowed; the report states whether it was available.
- Interactive runs may prompt through native tooling. Non-interactive runs never
  prompt and time out after 15 s as **unknown**.
- Results follow ADR 0006: **unsigned** or invalid is FAIL; **valid**, **trusted**
  and **bound** are reported separately. Untrusted is FAIL; not bound is WARN, or
  FAIL under `--strict`. Exit codes follow ADR 0008.

## GitHub owner name

Moved to Phase 8. It affects publishing only, availability can change before then,
and no design depends on it. npm and executable names are rechecked at the same time.

## Accepted without further Phase 0 work

- The per-command allowlist is written with the Phase 1 process adapter (ADR 0002).
- ext4 is untested; case-sensitive overlay/tmpfs stands in for it. CI covers it.
- The Git version that introduced `committer.*`, and the one that fixed the
  unsigned commit, are not bisected. Support starts at 2.34.1, and the signing
  test reads the commit object on every version.

Consequences: Phase 0 is closed and Phase 1 may start. No T01–T22 check is
satisfied by Phase 0 evidence; those need the implementation.
