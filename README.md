# git-a-grip

**Your configuration. Finally coherent.**

Take control of your Git affairs.

A proposed local-first Git configuration auditor and setup assistant for developers who use multiple identities, SSH accounts and commit-signing keys. Bring an existing setup or start from scratch. Inspect first, review changes, apply safely and verify what actually works.

## Project status
Early development: the foundation (Phase 1) exists, but no command is implemented and no npm package is published. The name is selected; the examples below describe planned behavior, not an available package. [Naming checks](docs/phase-0/NAMING.md) found no npm package metadata on 2026-12-13; no name is reserved.

## Planned usage
- `npx git-a-grip doctor` — diagnose without changing configuration.
- `npx git-a-grip setup` — guided setup or repair.
- `git-a-grip status` — inspect identities and drift after installation.
- `git-a-grip plan` / `git-a-grip apply` — review and apply changes separately.

## What it will do
Multiple reusable identities, directory-based rules and repository exceptions; optional SSH authentication and signing; existing configuration adoption; global ignores; safe previews, backups and rollback; static diagnostics and opt-in active verification. macOS and Linux are the 0.1.0 target platforms, not yet validated compatibility claims; Windows is deferred to 0.2.

Git and SSH remain native. No telemetry, backend or account. Uninstalling the tool should not break your configuration.

## Specification index
- [PRODUCT.md](PRODUCT.md): scope, requirements and principles.
- [ARCHITECTURE.md](ARCHITECTURE.md): state, boundaries, ownership and execution.
- [CLI.md](CLI.md): commands, wizard and output contract.
- [SECURITY.md](SECURITY.md): threat model and safeguards.
- [TESTING.md](TESTING.md): release acceptance checklist.
- [IMPLEMENTATION.md](IMPLEMENTATION.md): phased implementation roadmap.
- [AGENTS.md](AGENTS.md): implementation agent instructions.

Start with PRODUCT.md, then ARCHITECTURE.md and SECURITY.md. Phase 0 of IMPLEMENTATION.md is closed; phase 1 is in progress. The intended licence is MIT; a licence file and copyright holder will be established before publication.

## Development
Needs Node 24 or later and pnpm. Run `pnpm install`, then `pnpm check` for types, lint, formatting, build and tests.
