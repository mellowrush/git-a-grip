# git-identity

**Your Git environment, under control.**

A proposed local-first Git configuration auditor and setup assistant for developers who use multiple identities, SSH accounts and commit-signing keys. Bring an existing setup or start from scratch. Inspect first, review changes, apply safely and verify what actually works.

## Project status
Specification only. No executable, npm package or tested implementation exists yet. The name and examples below are provisional; do not run them expecting an available package.

## Planned usage
- `npx git-identity doctor` — diagnose without changing configuration.
- `npx git-identity setup` — guided setup or repair.
- `git-identity status` — inspect identities and drift after installation.
- `git-identity plan` / `git-identity apply` — review and apply changes separately.

## What it will do
Multiple reusable identities, directory-based rules and repository exceptions; optional SSH authentication and signing; existing configuration adoption; global ignores; safe previews, backups and rollback; static diagnostics and opt-in active verification. macOS, Linux and Windows are target platforms, not yet validated compatibility claims.

Git and SSH remain native. No telemetry, backend or account. Uninstalling the tool should not break your configuration.

## Specification index
- [PRODUCT.md](PRODUCT.md): scope, requirements and principles.
- [ARCHITECTURE.md](ARCHITECTURE.md): state, boundaries, ownership and execution.
- [CLI.md](CLI.md): commands, wizard and output contract.
- [SECURITY.md](SECURITY.md): threat model and safeguards.
- [TESTING.md](TESTING.md): release acceptance checklist.
- [IMPLEMENTATION.md](IMPLEMENTATION.md): phased implementation roadmap.
- [AGENTS.md](AGENTS.md): implementation agent instructions.

Start with PRODUCT.md, then ARCHITECTURE.md and SECURITY.md. Implementation starts at phase 0 of IMPLEMENTATION.md. The intended licence is MIT; a licence file and copyright holder will be established before publication.
