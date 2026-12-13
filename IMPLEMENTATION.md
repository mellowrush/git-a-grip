# Implementation roadmap

Target 0.1.0; 1.0.0 after real-world validation. Implement in small reviewable increments. Each phase requires tests and documented limitations before proceeding. No application code exists in this package.

## 0. Validate assumptions
- [ ] Check npm/GitHub naming and executable collision; choose supported Node/Git/SSH matrix.
- [ ] Prototype native Git precedence/include semantics, committer override mechanism, signing/trust and excludes scalar behaviour.
- [ ] Prototype safe SSH inspection including executable directives, alias ordering, authentication evidence and Windows process/ACL behaviour.
- [ ] Record consequential decisions and capability gaps in ADRs; revise contracts if necessary.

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
Root docs and licence; src/cli, src/application, src/domain, src/infrastructure; schemas/; templates/; tests/unit, tests/integration, tests/e2e, tests/fixtures; docs/adr; .github/workflows. Adjust boundaries to actual complexity, avoid premature monorepo/plugin framework.
