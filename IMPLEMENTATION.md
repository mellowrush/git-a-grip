# Implementation roadmap

Target 0.1.0; 1.0.0 after real-world validation. Implement in small reviewable increments. Each phase requires tests and documented limitations before proceeding. No application code exists in this package.

## 0. Validate assumptions

[Linux and LTS follow-up](docs/phase-0/PORTABILITY.md): Linux Git/SSH probes and
Node 24/26 process experiments now pass. Windows native safety validation and
unresolved architectural decisions still keep the Phase 0 gate open.

Latest evidence: [Phase 0 review](docs/phase-0/REVIEW.md) reruns the existing probes,
checks official sources and adds controlled executable-directive experiments.
Inspection boundaries are proposed in [ADR 0002](docs/adr/0002-inspection-command-boundaries.md).
Phase 0 remains incomplete; no application implementation is authorized by this evidence.

Evidence: [Phase 0 findings](docs/phase-0/FINDINGS.md), reproducible native probes and
[proposed ADR](docs/adr/0001-native-resolution-and-safe-inspection.md).
Follow-up: [official-source and path validation](docs/phase-0/FOLLOWUP.md);
both provisional unscoped npm names already exist. No gate is closed.
Maintainer selected git-a-grip; [naming review](docs/phase-0/NAMING.md) records
registry and executable checks. Local macOS checks pass; owner-specific GitHub
availability, the supported version matrix and Linux/Windows validation remain open. Phase 0 is incomplete; the following checkboxes remain open.

Design review 2026-12-14: maintainer accepted ADRs 0001–0010 and the
[glossary](docs/CONTEXT.md). Windows deferred to 0.2 (ADR 0003), which removes
Windows probes from this gate. Contracts amended: PRODUCT P01, TESTING T16 and
fixtures, CLI export/flags/exit codes, ARCHITECTURE, SECURITY, docs/TYPESCRIPT.md.

Probe results 2026-12-18: [decision probes](docs/phase-0/DECISION-PROBES.md) ran
probes 1–6 on macOS, Ubuntu 22.04 and 24.04; all pass. New finding: Git 2.34.1
writes an unsigned commit with exit 0 when the signing helper emits no signature,
so signing verification must inspect the commit object. Confirmed 2026-12-31 by
reading commit objects. [ADR 0006](docs/adr/0006-signing-trust-and-binding.md)
amendment and the Git 2.34.1 / OpenSSH 8.9p1 floor (ADR 0003) accepted by
maintainer 2026-12-31.

Probes required before the gate closes (results linked above):
1. Phase 0 probes on Ubuntu 22.04 and 24.04 to fix the Git/OpenSSH floor (ADR 0003).
2. Typed vs on-disk case seen by Git; `gitdir:` vs `gitdir/i:` on APFS and ext4 (ADR 0004).
3. `gitdir:` matching through symlinks to realpaths (ADR 0004).
4. Git native maximum include depth (ADR 0008).
5. Git version introducing persistent `committer.*` config (ADR 0006).
6. OpenSSH verbose "Authenticated to" line against a local `sshd` fixture (ADR 0007).

- [ ] Check npm/GitHub naming and executable collision; choose supported Node/Git/SSH matrix. (Node 24/26 chosen; Git 2.34.1 / OpenSSH 8.9p1 floor accepted 2026-12-31; GitHub owner availability unverified.)
- [x] Prototype native Git precedence/include semantics, committer override mechanism, signing/trust and excludes scalar behaviour. (Done 2026-12-31: `probe.py`, `path-probe.py`, `safety-probe.py` and `decision-probe.py` results on macOS, Ubuntu 22.04 and 24.04. ext4 itself untested; the version introducing `committer.*` not bisected.)
- [x] Prototype safe SSH inspection including executable directives, alias ordering and authentication evidence. (Done 2026-12-31: `probe.py`, `safety-probe.py` and `ssh-auth-probe.py` results on the same hosts. Windows process/ACL moved to 0.2.)
- [ ] Record consequential decisions and capability gaps in ADRs; revise contracts if necessary. (ADRs 0001–0010 accepted and probe-dependent items closed. Remaining: POSIX process-cancellation experiment required by ADR 0002; `--signing-test` unspecified in CLI.md.)

## 1. Foundation (P01,P11)
- [ ] Establish strict TypeScript ESM package, npm scripts, lint/format/test and CI matrix.
- [ ] Define domain types, ports, schema versions, finding IDs, error and exit-code contracts.
- [ ] Implement platform/process/filesystem adapters and isolated test harness.
- [ ] Gate: native capability discovery and safe process tests pass.

## 2. Read-only inspection (P01,P02,P04,P09)
- [ ] Discover config locations/scopes/origins, includes, repository context and environment overrides.
- [ ] Inspect SSH aliases, key metadata, remotes, signing/trust and ignores without unsafe execution.
- [ ] Implement doctor, inspect and status observation reports; unknown states explicit.
- [ ] Gate: fresh/complex/broken fixtures diagnosed without writes or network.

## 3. Planning (P03–P09,P12)
- [ ] Define desired/applied/observed schemas, identity lifecycle and directory/repository mappings.
- [ ] Build templates, ownership tracking, minimal diffs, drift and conflict resolution.
- [ ] Validate plan prerequisites and fingerprints; support dry run and saved plans.
- [ ] Gate: deterministic plans, native precedence fixtures, no-op repeat plans.

## 4. Safe execution (P08,P13)
- [ ] Implement approval, protected backups, lock, staging, journaling and stale-plan checks.
- [ ] Implement narrow Git/SSH/ignore/trust writes, native optional key generation, rollback and cleanup.
- [ ] Gate: failure injection, external-edit protection and secret-redaction tests.

## 5. Verification (P10)
- [ ] Implement isolated identity and signed-commit tests; separate signature/trust results.
- [ ] Implement opt-in SSH auth test with host verification and evidence-based reporting.
- [ ] Gate: no real repo mutation, no unsolicited network, pending/unknown outcomes accurate.

## 6. Wizard (P02–P07,P11,P12)
- [ ] Adaptive fresh/adopt/repair flows, beginner/advanced prompts, back/skip/cancel.
- [ ] Review conflicts, diffs, backups and sensitive operations; final report.
- [ ] Gate: end-to-end TTY and cancellation scenarios.

## 7. Automation and portability (P11,P13)
- [ ] Non-interactive flags, JSON schemas, strict mode, exit codes, resume/apply.
- [ ] Export/import, schema migrations, cleanup and uninstall documentation.
- [ ] Gate: deterministic automation and cross-machine revalidation fixtures.

## 8. Release hardening (P14)
- [ ] Standalone templates, concise README, configuration reference and troubleshooting.
- [ ] Security review, dependency review, all TESTING.md gates, npm pack/install smoke tests.
- [ ] Establish private vulnerability reporting, MIT licence, changelog, semantic versioning and release workflow.
- [ ] Publish only after explicit maintainer approval; do not assume credentials or name availability.

## Proposed repository layout (not scaffolded)
Root docs and licence; src/cli, src/application, src/domain, src/infrastructure with co-located unit tests; schemas/; templates/; tests/integration, tests/e2e, tests/fixtures; docs/adr; .github/workflows. Adjust boundaries to actual complexity, avoid premature monorepo/plugin framework.
