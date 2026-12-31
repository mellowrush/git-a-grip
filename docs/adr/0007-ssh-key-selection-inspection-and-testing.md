# ADR 0007: SSH key selection, inspection, key generation and active test

Status: accepted by maintainer, 2026-12-14. Terms: [glossary](../CONTEXT.md).
Supplements ADRs 0001/0002.

Context: an SSH host alias does nothing unless the remote URL or SSH invocation
selects it. Phase 0 showed `ssh -G` executes `Match exec` despite connection
safety flags, and Match evaluation is multi-pass, so filtered copies are not
equivalent.

Decisions:

- **Key selection (default):** `core.sshCommand = ssh -i <key> -o IdentitiesOnly=yes`
  inside the identity fragment. Directory-scoped; no remote rewrites. Only fixed
  arguments emitted; key paths containing characters that cannot be quoted safely
  are rejected. `GIT_SSH_COMMAND` overrides are reported.
- **Aliases (optional):** generated/reused/referenced per P05; remote rewrites via
  `git remote set-url` approved per repository.
- **Never generate `insteadOf`.** Existing rewrites reported as external.
- inspect/verify report which mechanism actually selects the key: environment,
  `core.sshCommand`, alias or default SSH.
- **Inspection:** static parsing only in 0.1.0. Read-only parser for `Include`
  (bounds as ADR 0008), `Host`, `Match` and relevant keywords (HostName, User,
  Port, IdentityFile, IdentitiesOnly, IdentityAgent, ProxyCommand, ProxyJump,
  executable keywords). If any potentially applicable block uses `Match exec`,
  unmodelled conditions or unresolved tokens, that host's view is unknown with a
  finding naming the block. `ssh -G -F <isolated file>` only on tool-generated
  fragments for syntax validation. No synthetic projection of user config.
- **Key generation:** explicit only; native `ssh-keygen`.
  - Type `ed25519`; `ed25519-sk` in advanced path.
  - Paths `~/.ssh/git-a-grip_<identity-id>_auth` and `_sign`; user-chosen names
    in advanced path. Existing private or `.pub` file refuses the plan; never
    suffix or overwrite. Permissions checked after generation.
  - Interactive: ssh-keygen prompts on inherited TTY. Non-interactive: refused
    unless `--allow-empty-passphrase` (runs `-N ""`, WARN).
  - Never add to agent; report gives instructions only.
  - Key comment `git-a-grip:<identity-id>:<purpose>`, no email.
  - Show public key and provider-agnostic manual registration steps.
- **Active SSH test (P10/T14):**
  - Runs only with `--ssh-test` or explicit wizard confirmation naming the host;
    consent per run; `--yes` is not consent.
  - **Refused** for any host whose static view is unknown or has potentially
    applicable executable directives; report explains why and what could change.
    No key-only fallback.
  - Otherwise runs as Git would (effective `core.sshCommand` with user config),
    with `StrictHostKeyChecking=yes`, `BatchMode=yes`. Unknown host: stop, print
    fingerprint and native verification steps; never write `known_hosts`.
  - Inherited agent allowed; report whether used.
  - Evidence: OpenSSH verbose "Authenticated to … using publickey" line and the
    accepted key; exit codes ignored. Server banner shown verbatim; account never
    inferred. 15 s timeout → unknown.

Consequences: hosts with executable SSH config cannot be statically or actively
verified in 0.1.0. The verbose authentication line is confirmed against a
local `sshd` fixture on every tested host
([decision probes](../phase-0/DECISION-PROBES.md)).
