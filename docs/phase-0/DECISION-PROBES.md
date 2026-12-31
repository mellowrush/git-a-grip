# Phase 0: design-review decision probes — 2026-12-18

Runs the six probes listed in [IMPLEMENTATION.md](../../IMPLEMENTATION.md) §0
that were required after the 2026-12-14 design review.

## Environments

| Host | Git | OpenSSH | Filesystem |
|---|---|---|---|
| macOS (local) | 2.39.5 (Apple Git-154) | OpenSSH_10.3p1, LibreSSL 3.3.6 | APFS, case-insensitive |
| Ubuntu 22.04 (Docker) | 2.34.1 (`1:2.34.1-1ubuntu1.20`) | 8.9p1 (`1:8.9p1-3ubuntu0.18`) | overlay/tmpfs, case-sensitive |
| Ubuntu 24.04 (Docker) | 2.43.0 (`1:2.43.0-1ubuntu7.5`) | 9.6p1 (`1:9.6p1-3ubuntu13.20`) | overlay/tmpfs, case-sensitive |

Image IDs are recorded in `results-ubuntu-lts.json`. Containers ran with
`--network none`, read-only root, no capabilities, unprivileged user, probes
mounted read-only (see `ubuntu-runner.py`). Images were built with network
access approved by the maintainer. No real keys, agents or user configuration.

Raw results: `results-ubuntu-lts.json`, `results-decision-macos.json`,
`results-ssh-auth-macos.json`.

Ext4 was not tested directly; the Linux runs used Docker's overlay/tmpfs,
which are case-sensitive like ext4.

## Actual results

1. **Git/OpenSSH floor (ADR 0003).** All five probes (`probe.py`,
   `path-probe.py`, `safety-probe.py`, `decision-probe.py`,
   `ssh-auth-probe.py`) pass on Git 2.34.1/OpenSSH 8.9p1 and Git 2.43.0/OpenSSH 9.6p1.
   This happened after the safety probe fix described below.
2. **Case (ADR 0004).** On every host, `gitdir:` with the on-disk case
   matches and `gitdir:` with swapped case does not. `gitdir/i:` with swapped
   case matches. On macOS APFS, Git reports the on-disk case for every typed
   form that was tried: swapped-case cwd, swapped-case shell `PWD` and
   swapped-case `git -C`. So `gitdir:` with the on-disk path matched in each
   case, and `gitdir:` with the typed case did not. The typed-case experiments
   are skipped on case-sensitive volumes because the swapped path does not exist.
3. **Symlinks (ADR 0004).** On all hosts, Git reports the physical
   `absolute-git-dir` for symlinked cwd and for `git -C` through a symlink. Only
   the physical `gitdir:` pattern matches. One exception: when the shell `PWD`
   names the symlinked path, the lexical pattern **also** matches. This fits
   ADR 0004 emitting physical paths only. Lexical-path patterns depend on how
   the user entered the directory.
4. **Include depth (ADR 0008).** The maximum depth is 10 on all hosts. Depth 11
   fails with `fatal: exceeded maximum include depth (10)`.
5. **Persistent `committer.*` (ADR 0006).** `committer.name`/`committer.email`
   config produces a separate committer on 2.34.1, 2.39.5 and 2.43.0. The
   version that introduced it was not bisected. The supported floor (≥2.34)
   already has it.
6. **SSH auth evidence (ADR 0007).** Against a loopback `sshd` fixture on all
   hosts:
   - accepted key: `Authenticated to … using "publickey".`, and the exit code
     equals the remote command's exit code (0 or 1)
   - rejected key: exit 255, `Permission denied (publickey).`
   - unknown host key with strict checking: exit 255,
     `Host key verification failed.`

   So the exit code alone does not prove authentication. The "Authenticated
   to" line separates an authenticated remote failure from an auth failure.

## New finding: Git 2.34 commits unsigned on signing failure

Rerun 2026-12-31 on the same images (offline) and macOS. `safety-probe.py` now
reads the resulting commit object; the 2026-12-18 version only inferred
"unsigned commit written" from exit code 0. Results are the same for a literal
key and a key file:

| Synthetic `gpg.ssh.program` | Git 2.34.1 | Git 2.39.5 (Apple) | Git 2.43.0 |
|---|---|---|---|
| exits 0, writes no signature | **exit 0, commit written, no `gpgsig`**, `verify-commit` exits 1 | exit 128, no commit | exit 128, no commit |
| exits 1 | exit 128, no commit | exit 128, no commit | exit 128, no commit |

The helper runs in every case. Consequence: on the 22.04 floor, commit exit
code 0 does not show that a commit was signed. Verification must inspect the
commit object. The trigger is a misbehaving signing program; a program that
reports failure aborts the commit on every tested version. The Git version that
fixed this was not bisected.

## Gate impact

Probes 1–6 now have results. On 2026-12-31 the maintainer accepted the floor of
Git 2.34.1 / OpenSSH 8.9p1 (ADR 0003) and the ADR 0006 amendment covering the
22.04 signing behaviour. The gate closed the same day; see
[ADR 0011](../adr/0011-phase-0-closure.md) for the remaining decisions.
