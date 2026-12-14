# Security and safety policy

## Threat model
Protect user configuration, keys, credentials, repositories and local machine against accidental overwrite, malicious config, command injection, unsafe paths/symlinks, concurrent edits, partial writes, excessive permissions and secret leakage. Local machine compromise and malicious installed executables are outside the guarantee; disclose trust assumptions.

## Mandatory controls
- Use argument-array process execution, no shell interpolation; validate arguments and option boundaries. On Windows validate executable resolution and avoid unsafe shell wrappers (gate for 0.2; 0.1.0 refuses to run on Windows per ADR 0003).
- Treat discovered config as data. Git includes, filters, hooks, SSH Match exec, ProxyCommand and other executable directives can cause execution. Inspect safely or report unsupported; never run untrusted directives automatically. Active operations require reviewed effective configuration and consent.
- Never read private key contents for diagnostics, log secrets, collect passphrases or upload keys/config. Native tooling handles prompts. Never overwrite/delete keys. Generate only explicitly, with collision checks and restrictive permissions.
- No automatic network access; never disable host verification. Unknown host keys require native trust workflow; never silently accept. No remote writes/pushes.
- Validate paths, ownership, symlinks/reparse points, permissions and approved destinations. Recheck before writes; avoid race-prone assumptions. Abort if safe handling is unavailable.
- Preserve unrelated config, existing GPG and external trust. No automatic safe.directory exceptions or credential changes.
- Protect plans, snapshots, journals and temp directories; redact exported diagnostics; retention and deletion require documented user control. Never include private keys in backups.
- Snapshot before mutation, check stale plans and concurrent changes, journal writes, recover safely. Per-file atomicity where supported, not a promise of cross-file transactions. Rollback must not overwrite subsequent edits silently.
- No background processes, telemetry, account registration or backend. Uninstall leaves native configuration working.

## Verification safety
Use isolated HOME/config/repositories where feasible, disable unintended hooks and external commands, do not modify real repos for test commits. Separate cryptographic validity from trust. Report unsupported host/account verification honestly.

## Vulnerability reporting
Before publication establish a private reporting channel (e.g. GitHub private vulnerability reporting), supported versions and response expectations. Do not invent a contact address. Avoid public disclosure of exploitable details until coordinated. Dependency updates and security review are release gates.
