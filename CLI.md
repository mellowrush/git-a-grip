# CLI contract

Selected package and executable name: git-a-grip. npm/npx distribution; [registry and collision checks](docs/phase-0/NAMING.md) found no npm metadata or local executable on 2026-12-13. Publication eligibility and owner-specific GitHub availability remain unverified; no name is reserved. Running without arguments opens a menu in a TTY, otherwise prints help without prompting.

| Command | Contract |
|---|---|
| setup | Adaptive inspect/adopt/create/repair wizard; preview and approval before writes |
| doctor | Read-only static diagnosis by default |
| inspect | Effective config, origins, identity and SSH/remotes for selected context |
| status | Identity mappings, managed state and drift summary |
| identity | Create/import/edit/rename/reassign/disable/remove/verify; mutations use planning pipeline |
| plan | Produce reviewable plan; optionally save protected plan for later |
| apply | Apply reviewed plan after freshness checks and approval |
| verify | Static verification; explicit opt-in for active tests |
| backup | List/create protected snapshots |
| rollback | Preview and restore snapshot subject to drift checks |
| export | Portable desired configuration, unredacted (no secrets stored); key references revalidated on import ([ADR 0009](docs/adr/0009-export-and-redaction.md)) |
| import | Validate and adopt portable config through planning |
| cleanup | Preview and remove only owned configuration |

## Flags and automation
Common where applicable: --json, --verbose, --dry-run, --yes, --config, --no-interactive, --strict. Active tests: --ssh-test (per-run consent naming the host; refused for hosts with unknown or executable SSH config, [ADR 0007](docs/adr/0007-ssh-key-selection-inspection-and-testing.md)); --signing-test (per-run consent; offline, temporary repository, native ssh-keygen only; refused when a custom signing program is configured, [ADR 0011](docs/adr/0011-phase-0-closure.md)). --allow-empty-passphrase is required for non-interactive key generation. --no-redact disables diagnostic redaction. --yes approves a valid plan, not unresolved conflicts, unsafe actions, network tests or strict-mode removal of global user.*. Non-interactive missing required input fails clearly; no prompts. Dry run makes no configuration changes or key generation; explicit report/plan output is permitted. JSON stdout contains only versioned machine-readable output; diagnostics/progress go to stderr, redacted. Respect NO_COLOR, non-TTY, keyboard navigation and cancellation.

## Wizard
Discover → classify fresh/existing/incomplete → choose beginner/advanced → adopt or define identities → map directories/exceptions → optional authentication → optional signing → optional global ignore/preferences → resolve conflicts → review diff/affected files/backups → approve → apply → verify → report remaining actions. Prefill reliably observed values, explain unfamiliar settings in context, allow back/skip for optional stages. No configuration writes before approval. Key generation is separately explicit; use native ssh-keygen, do not collect passphrases in tool logs. External registration of public keys is manual and provider-agnostic.

## Diagnostics and verification
PASS, WARN, FAIL, INFO with stable IDs, scope, explanation, impact, evidence and suggested fix. Include explicit skipped/unknown verification state; never call an unperformed test successful. Static checks: config validity, origins, matching, keys/permissions, aliases, signing trust, remotes and leakage risk. Active tests: isolated temporary repositories for identity and signed commit verification; no user repo commits. SSH test requires explicit network consent and host trust; arbitrary servers may not identify account or use conventional success exit codes. Report evidence and limitations, never infer account identity from key presence. Verify signature and trust separately. No pushes.

## Output contract
Versioned JSON envelope: schemaVersion, command, status, findings, changes, verification, limitations, exitCode. Stable finding codes; state terms and evidence states as in the [glossary](docs/CONTEXT.md). Diagnostic reports redact emails and home paths by default; exports carry desired state unredacted and never secrets. Human output: concise summary, details on demand, actionable errors. Completion distinguishes applied, verified, pending and failed; include backup/rollback reference when available.

## Exit codes
0 success; 1 unexpected error; 2 invalid input/config; 3 diagnostic/verification failure; 4 unresolved conflict; 5 apply/rollback failure; 130 interruption. Precedence for multiple failures: 130 > 5 > 1 > 2 > 4 > 3 > 0; JSON lists every failure. Warnings alone do not fail; under --strict, WARN and unknown results become 3 ([ADR 0008](docs/adr/0008-inspection-bounds-and-exit-codes.md)). Exit code for the Windows unsupported-platform refusal is still to be decided.
