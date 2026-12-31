# Implementation roadmap

Target 0.1.0; 1.0.0 after real-world validation. Implement in small reviewable increments. Each phase requires tests and documented limitations before proceeding.

## 0. Validate assumptions

**Closed 2026-12-31.** Decisions: ADRs 0001–0011 in [docs/adr](docs/adr/) and the
[glossary](docs/CONTEXT.md). [ADR 0011](docs/adr/0011-phase-0-closure.md) records the
closing decisions and accepted gaps.

Supported in 0.1.0: macOS and Linux, Node 24 and 26, Git 2.34.1 and OpenSSH 8.9p1 or
later. Windows is deferred to 0.2 (ADR 0003).

Evidence, oldest first; later reports supersede earlier ones:
[findings](docs/phase-0/FINDINGS.md), [follow-up](docs/phase-0/FOLLOWUP.md),
[naming](docs/phase-0/NAMING.md), [review](docs/phase-0/REVIEW.md),
[portability](docs/phase-0/PORTABILITY.md),
[decision probes](docs/phase-0/DECISION-PROBES.md) and
[cancellation results](docs/phase-0/results-cancel.json).

- [x] Check npm/GitHub naming and executable collision; choose supported Node/Git/SSH matrix. (Node 24/26 chosen; Git 2.34.1 / OpenSSH 8.9p1 floor accepted 2026-12-31; GitHub owner availability not checked, moved to Phase 8 by ADR 0011.)
- [x] Prototype native Git precedence/include semantics, committer override mechanism, signing/trust and excludes scalar behaviour. (Done 2026-12-31: `probe.py`, `path-probe.py`, `safety-probe.py` and `decision-probe.py` results on macOS, Ubuntu 22.04 and 24.04. ext4 itself untested; the version introducing `committer.*` not bisected.)
- [x] Prototype safe SSH inspection including executable directives, alias ordering and authentication evidence. (Done 2026-12-31: `probe.py`, `safety-probe.py` and `ssh-auth-probe.py` results on the same hosts. Windows process/ACL moved to 0.2.)
- [x] Record consequential decisions and capability gaps in ADRs; revise contracts if necessary. (ADRs 0001–0011 accepted; `--signing-test` specified in CLI.md.)

## 1. Foundation (P01,P11)
- [ ] Establish strict TypeScript ESM package, npm scripts, lint/format/test and CI matrix.
- [x] Define domain types, ports, schema versions, finding IDs, error and exit-code contracts. (Plan and snapshot types follow with Phases 3 and 4.)
- [x] Implement platform/process/filesystem adapters and isolated test harness.
- [ ] Gate: native capability discovery and safe process tests pass.

Status 2026-12-31: the full suite passes on macOS (Node 25.6, Git 2.39.5, OpenSSH 10.3p1).
On Ubuntu 22.04 and 24.04 images (Node 24.24, offline) only capability discovery and
process-group timeout were run, and both passed. The CI workflow is written but has never
run, so the first item and the gate stay open until it passes on Node 24 and 26.
The command allowlist (ADR 0002) is `src/application/native-commands.ts`.
SSH signing capability is not probed; it needs a key and belongs to `--signing-test`.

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
- [ ] Check GitHub owner name availability; recheck npm and executable names (ADR 0011).
- [ ] Publish only after explicit maintainer approval; do not assume credentials or name availability.

## Repository layout
Root docs and licence; src/cli, src/application, src/domain, src/infrastructure with co-located unit tests; schemas/; templates/; tests/integration, tests/e2e, tests/fixtures; docs/adr; .github/workflows. Adjust boundaries to actual complexity, avoid premature monorepo/plugin framework.
