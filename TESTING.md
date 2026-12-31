# Testing and acceptance

Use Vitest provisionally; unit, native integration and CLI end-to-end tests. Isolate temporary HOME, XDG and Git config variables, repositories and SSH config; prevent access to developer keys/agents and external network by default. Use synthetic disposable keys only. CI: macOS and Linux (Ubuntu 22.04, 24.04) on Node 24 and 26; the Git/OpenSSH floor is the oldest versions CI runs, with features gated by capability tests ([ADR 0003](docs/adr/0003-platform-and-version-support.md)). Windows: only the refusal path is tested in 0.1.0. Unit tests co-located with plain fakes; integration/e2e in tests/ against real isolated native fixtures ([ADR 0010](docs/adr/0010-tooling-and-test-layout.md)). Controlled local SSH fixture where feasible; remote-provider tests opt-in. Test permission/ACL behaviour per OS. Prioritize safety-critical coverage over arbitrary percentages.

## Release acceptance checklist
- [ ] T01 Fresh multi-identity setup, directory mappings and exceptions (P01–P04).
- [ ] T02 Git-only identity with no SSH/signing (P03).
- [ ] T03 Separate/reused/external authentication and signing keys (P05–P06).
- [ ] T04 Adopt existing valid config without unnecessary writes (P02).
- [ ] T05 Repair partial/broken config while preserving unrelated values/comments and unsupported GPG/HTTPS features (P02,P06).
- [ ] T06 Overlapping/nested/unmatched rules and explicit local overrides; compare actual native resolution (P04).
- [ ] T07 Dry-run and cancellation leave configuration unchanged (P08).
- [ ] T08 Repeated setup produces no unnecessary changes (P08).
- [ ] T09 Inject failures before/during/after each write; recover from journal and snapshots (P08).
- [ ] T10 Stale plans and concurrent modifications abort; rollback preserves subsequent edits (P08).
- [ ] T11 No secrets in output, plans, exports or backups; malicious input cannot inject commands (P08,P09).
- [ ] T12 Effective author/committer identity and strict mode verified in isolated contexts (P03,P04,P06).
- [ ] T13 Signing verifies cryptographic signature and allowed-signers trust independently; a commit without a signature is reported unsigned and fails the signing test even when the commit exits 0 ([ADR 0006](docs/adr/0006-signing-trust-and-binding.md)) (P06,P10).
- [ ] T14 SSH tests report real evidence, unknown account identity and failures accurately; no implicit network (P05,P10).
- [ ] T15 Git works after CLI removal; cleanup removes only owned entries (P13).
- [ ] T16 macOS/Linux CI passes with spaces, Unicode, case-sensitive and case-insensitive volumes, symlinks and path differences; Windows refuses to run cleanly (P01).
- [ ] T17 Non-interactive missing inputs/conflicts fail deterministically; approval flags respected (P11).
- [ ] T18 JSON schemas, stable finding IDs and exit codes validated (P09,P11).
- [ ] T19 Export/import revalidates machine-specific references and excludes secrets (P13).
- [ ] T20 Identity create/import/edit/rename/reassign/disable/remove/verify preserves keys and repositories (P12).
- [ ] T21 Global ignore and signing trust migration preserve existing effective behaviour unless explicitly changed (P06,P07).
- [ ] T22 Standalone templates and quick start tested independently of CLI (P14).

## Fixture matrix
Fresh; single identity; multiple global files; custom HOME/XDG/env; recursive includes; malformed configs; overlapping rules; moved/missing directories; local overrides; bare/submodule/worktree; existing GPG/HTTPS; missing keys; passphrase/hardware/agent references; alias collision; SSH ordering/Match exec; existing excludes/trust; symlinked and retargeted rule paths; case-variant paths on case-insensitive volumes; checkout-path vs anchor-path identity mismatch; special/oversized/cyclic includes; allowed-signers principal change; signing program that exits 0 without a signature; excludes negation conflict; below-floor versions; permission denied; interrupted write; external edits; unsupported versions; timed-out process with a surviving grandchild; custom signing program configured. For hardware/agent cases use mocks plus documented manual checks where real devices unavailable.

## Release gates
All applicable acceptance checks pass; unsupported cases fail safely and are documented. Review native semantics and security controls, validate package install/uninstall and offline use. Record actual test evidence; this specification is not evidence that any tests have run.
