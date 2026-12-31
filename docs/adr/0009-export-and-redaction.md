# ADR 0009: Export versus diagnostic redaction

Status: accepted by maintainer, 2026-12-14. Terms: [glossary](../CONTEXT.md).
Amends CLI.md `export` contract.

Context: CLI.md said export is "redacted by default", but desired state consists
of names, emails and paths; redacting it makes export unimportable. The tool
stores no secrets (keys are references).

Decisions:

- **Export:** full desired state, unredacted. Home-relative paths (`~/…`). Key
  references as path hint plus public-key fingerprint; import locates the key
  and checks the fingerprint, otherwise reports the reference unresolved (T19).
  Excludes snapshots, applied state and observations. Written 0600; warn if the
  target is inside a Git repository.
- **Diagnostic reports** (doctor/inspect, human and JSON): redacted by default —
  emails masked (`a***@example.com`), home paths as `~`, hostnames kept.
  `--no-redact` disables explicitly.

Consequences: "redacted by default" applies to reports, not export.
