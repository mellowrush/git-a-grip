# ADR 0003: Platform and version support for 0.1.0

Status: accepted by maintainer, 2026-12-14; exact Git/OpenSSH floor accepted
2026-12-31. Terms: [glossary](../CONTEXT.md).

Context: P01/T16 promised macOS, Linux and Windows. Phase 0 has native evidence
for macOS and Linux only ([REVIEW](../phase-0/REVIEW.md),
[PORTABILITY](../phase-0/PORTABILITY.md)). Windows executable resolution,
shell-wrapper rejection, ACLs, reparse points, replacement/locking and
process-tree cancellation are unvalidated. SECURITY.md requires aborting where
safe handling is unavailable.

Decisions:

- **Platforms:** 0.1.0 supports macOS and Linux. On Windows the CLI detects the
  platform and refuses to run with a clear message. Windows is the 0.2 gate.
  This narrows P01/T16 with maintainer approval.
- **Node:** 24 and 26 (`engines: ">=24"`); CI runs both on macOS and Linux.
  Node 22 excluded (end of life 2027-04-30). Evidence: Node 24.16 (macOS) and
  26.12 (Linux) argument-boundary probes passed.
- **Git/OpenSSH floor:** Git 2.34.1 and OpenSSH 8.9p1, the versions on Ubuntu
  22.04 and the oldest CI will run. Intended CI set: Ubuntu 22.04, Ubuntu 24.04,
  macOS. Evidence: all Phase 0 probes ran on the 22.04 image
  ([decision probes](../phase-0/DECISION-PROBES.md)). Known limitation at the
  floor: Git 2.34.1 can write an unsigned commit with exit 0; see the
  [ADR 0006](0006-signing-trust-and-binding.md) amendment.
- **Capability gating:** features gated by runtime positive/negative capability
  probes, not version strings (parse success does not prove a feature).
- **Below floor:** doctor/inspect/status run with an "untested version" warning;
  all writes refused. No override flag.

Consequences: Windows users get a refusal, not partial behaviour. "Supported"
means "CI ran it". SECURITY.md Windows controls remain requirements for 0.2.
