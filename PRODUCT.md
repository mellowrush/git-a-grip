# git-a-grip — Product specification

Status: approved product direction; implementation details subject to validation. Target: 0.1.0. Selected name: git-a-grip.

Tagline: **Your configuration. Finally coherent.**
Supporting copy: **Take control of your Git affairs.**

## Purpose
A local-first Git environment auditor and setup assistant, centred on identity management. Start from scratch or bring an existing environment; understand it, identify gaps, plan changes, apply safely and verify results. Experienced developers should retain control; beginners should not need to understand every Git setting before starting.

## Principles
Safety over automation; explicit over magical; native Git and SSH configuration; useful without write access; progressive disclosure; provider independence; no runtime dependency on this tool after setup. Hybrid defaults with advanced customization. No telemetry, accounts, backend, AI dependency or unsolicited network access.

## Requirements
| ID | Requirement |
|---|---|
| P01 | Inspect macOS and Linux environments, actual Git/SSH executables, versions, capabilities and configuration origins. Windows is deferred to 0.2: 0.1.0 detects it and refuses to run ([ADR 0003](docs/adr/0003-platform-and-version-support.md)). |
| P02 | Support fresh, existing, incomplete and broken configurations; adopt, extend or repair without replacing unrelated settings. |
| P03 | Support arbitrary named identities with author name/email, optional committer overrides, optional authentication, optional signing and preferences. |
| P04 | Map multiple directory rules to one identity; support explicit repository exceptions; report unmatched and overlapping rules. More specific directory rules win among managed rules; actual Git precedence must be verified. |
| P05 | Generate, reuse or reference SSH host aliases and keys; separate authentication and signing by default, optionally reuse; support external key management. |
| P06 | Support optional SSH commit signing, dedicated allowed-signers management, and optional strict identity mode. Preserve existing GPG settings. |
| P07 | Preserve global ignore rules; support managed ignore entries without silently replacing existing effective excludes. |
| P08 | Separate inspect, plan, apply and verify. Preview changes and conflicts; explicit approval; backups and recoverable application. |
| P09 | Diagnose effective configuration, identity leakage risks, key availability, signing trust, remote aliases and configuration drift. |
| P10 | Offer opt-in active SSH, signing and identity tests; distinguish applied from verified. |
| P11 | Interactive beginner/advanced paths, non-interactive execution, JSON output, resumable plans. |
| P12 | Create, import, edit, rename, reassign, disable, remove and verify identities. Never delete repositories or keys. |
| P13 | Export/import portable desired state; revalidate paths and key references; cleanup only owned configuration. |
| P14 | Provide standalone templates, concise practical documentation, troubleshooting and contributor guidance. |

## Scope
Initial release includes P01–P14, npm distribution, macOS/Linux CI, static diagnostics, backup/rollback and active verification. Deferred: Windows support (0.2), GPG management (preserve and diagnose now), provider-specific integrations, graphical/TUI interfaces, branch switching, advanced worktree management, HTTPS credential management, broad alias/editor customization. Detect bare repos, submodules and worktrees; report unsupported operations rather than silently misconfigure them.

## User journeys
Fresh: inspect → create identities → map directories → optional SSH/signing → review → approve → apply → verify.
Existing: inspect → adopt valid settings → resolve conflicts → plan minimal changes → approve → apply → verify.
Audit only: doctor/inspect/status → actionable findings, no configuration writes.
Automation: explicit config and flags → deterministic plan → explicit apply approval → JSON report.

## Success
Users can establish or repair a multi-identity environment without losing existing settings, understand the effective identity of a repository, verify supported authentication/signing, and uninstall the CLI without breaking Git. Release readiness is governed by TESTING.md, not feature count alone.
