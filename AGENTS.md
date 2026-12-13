# Instructions for implementation agents

Read PRODUCT.md, ARCHITECTURE.md, CLI.md SECURITY, TESTING and IMPLEMENTATION.md before changing code. Product requirements P01–P14 and acceptance checks T01–T22 are the contract. SECURITY.md controls safety-sensitive choices. Surface conflicts rather than silently choosing a weaker policy.

Implement one roadmap increment at a time. First validate phase 0 assumptions against official Git/OpenSSH/Node documentation and native experiments. Record evidence and consequential ADRs. Do not invent supported versions, package availability, native config semantics or verification outcomes. Ask maintainer before materially changing scope or safety requirements.

Use strict TypeScript, ESM, small composable modules, injected adapters, native tooling and minimal dependencies. Keep core independent of CLI and OS. No unnecessary abstractions. Add tests alongside behaviour; isolate real home directories, keys, agents and repositories. Never modify maintainer's real config in tests. No network except explicitly approved tests or dependency installation. Never execute untrusted config directives. No private-key reads, secret logs, unsafe shell interpolation, automatic host trust, remote pushes or automatic key deletion.

Every mutation goes through inspect/plan/approve/apply/verify, with ownership, snapshots, stale checks and recoverability. --yes does not waive conflicts or security. Preserve external settings; report unknowns and partial failures. No claims of multi-file atomicity. No telemetry or backend.

For each increment report changed files, requirement IDs, tests run and actual results, unresolved risks and decisions. Update docs/checklists only with evidence. Do not mark tests passed without running them. Do not publish, push, install globally or alter user environment without explicit approval. Keep commits small; conventional commits preferred.

## More docs
- TypeScript style: see [TYPESCRIPT.md](TYPESCRIPT.md).
- Commits: only when asked, in Conventional Commits format. Details in [docs/GIT.md](docs/GIT.md).