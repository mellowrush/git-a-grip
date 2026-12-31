# Phase 0 evidence review — 2026-12-13

Subsequent evidence: [Linux and LTS runtime validation](PORTABILITY.md).
That increment supersedes the Linux/runtime availability gaps below and explains
the updated eight-assertion safety fixture. Windows and policy gates remain open.

Status: **Phase 0 incomplete; no application implementation started.**
This review supplements [FINDINGS.md](FINDINGS.md), [FOLLOWUP.md](FOLLOWUP.md)
and [NAMING.md](NAMING.md). It proposes resolutions, without approving a support
matrix, accepting ADRs, or changing the product or security contract.

Read before edits: AGENTS.md, PRODUCT.md, ARCHITECTURE.md, CLI.md, SECURITY.md,
TESTING.md, IMPLEMENTATION.md, TYPESCRIPT.md, GIT.md, README.md, all existing
Phase 0 reports and ADR 0001. Existing uncommitted specification changes and
evidence were preserved.

## Official documentation checked

Browser opens and searches failed with response-decoding errors. Sandboxed curl
failed DNS resolution. Read-only curl requests with network escalation succeeded.
[Source manifest](sources-review.json) records URLs, actual HTTP statuses, byte
counts, SHA-256 hashes and observed Node lifecycle metadata. Hashes identify the
retrieved bytes; they do not make mutable URLs immutable or establish binary
compatibility. Source bodies remain temporary local files, not vendored manuals.

- [Git v2.39.5 configuration manual](https://raw.githubusercontent.com/git/git/v2.39.5/Documentation/config.txt)
  supports checking include order, scope and gitdir behavior against a release
  corresponding to the installed version number. Apple Git is a vendor build;
  upstream documentation alone does not establish exact vendor behavior.
- [Git development configuration manual](https://raw.githubusercontent.com/git/git/master/Documentation/config.adoc)
  describes `worktree:` and `worktree/i:` conditions. The installed binary did
  not select the worktree fixtures. This is a version/capability gap, not a basis
  for claiming that the feature never exists. No released minimum was established.
- [Git v2.39.5 core settings](https://raw.githubusercontent.com/git/git/v2.39.5/Documentation/config/core.txt)
  document an executable fsmonitor setting and the global excludes path.
  [Signing settings](https://raw.githubusercontent.com/git/git/v2.39.5/Documentation/config/gpg.txt)
  document configurable signing programs, allowed signers and revocation.
- [OpenSSH configuration](https://man.openbsd.org/ssh_config) documents executable
  Match conditions, ordered values, additive identity files and connection-time
  commands. [ssh-keygen](https://man.openbsd.org/ssh-keygen) documents signature
  operations and allowed-signers constraints. Static configuration is insufficient
  evidence of authentication, account identity or author binding.
- [Node process API](https://nodejs.org/api/child_process.html) supports direct
  executable/argument-array execution, and documents Windows cmd/bat limitations.
  This does not validate executable search, ACLs, process-tree termination or
  replacement safety on Windows. Do not select shell wrappers as a workaround.
- [Node lifecycle schedule](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json)
  and [release index](https://nodejs.org/dist/index.json) returned Node 26 active
  LTS, and Node 24/22 maintenance LTS on the observation date. Observed latest LTS
  entries were 26.15.0, 24.24.0 and 22.24.0, dated 2026-12-07; scheduled end dates
  were 2029-04-30, 2028-04-30 and 2027-04-30 respectively. These are candidates,
  not declared supported runtimes. Only installed Node 25.6.0 was executed.
- [npm metadata](https://registry.npmjs.org/git-a-grip) returned HTTP 404 with
  `Not found`. The selected name remains unreserved; publication eligibility and
  intended-owner GitHub availability remain unverified. No package was installed.

## Controlled native experiments and actual results

Host: Darwin arm64; Apple Git 2.39.5 (Apple Git-154), OpenSSH 10.3p1 /
LibreSSL 3.3.6, Node 25.6.0. Reviewed existing probes before rerunning them.

| Command | Actual outcome | Evidence |
| --- | --- | --- |
| `python3 docs/phase-0/probe.py` | Exit 0; 37 assertions passed | [Rerun capture](results-review-macos.json) |
| `node docs/phase-0/node-probe.mjs` | Exit 0; literal argument roundtrip passed | Same capture |
| `python3 docs/phase-0/path-probe.py` | Exit 0; 10 assertions passed | Same capture |
| `python3 docs/phase-0/safety-probe.py` | Exit 0; 7 assertions passed | [Safety capture](results-safety-macos.json) |

The new [safety probe](safety-probe.py) uses a protected disposable POSIX root,
synthetic HOME/XDG/Git/SSH config, an allowlisted environment, system PATH for
generated helpers, argument arrays and 20-second subprocess timeouts. It inherits
no agent, performs no transport operation, reads no key material and executes only
reviewed generated marker commands. It tests executable directives deliberately;
this is not permission to evaluate discovered directives. Cleanup removes only its
temporary fixture. Existing signing probes use disposable native-generated keys;
the Python probe reads only public files, while native signing handles private keys.
No real home configuration, repository, key or agent was modified. Documentation
GET requests were the only intentional network activity; no network tests ran.

These are narrow native experiments, not product acceptance or a production
sandbox. Timeouts and captured output in trusted fixtures do not establish safe
resource handling for arbitrary hostile configuration.

## Findings and proposed resolutions

| Finding | Evidence and consequence | Proposed resolution | Contract |
| --- | --- | --- | --- |
| Read-oriented Git commands may execute helpers | New marker fixture: `status --porcelain` executes `core.fsmonitor`, even with an absent `core.hooksPath`. Config listing leaves that helper dormant in this fixture. | Explicit command/option allowlist; exclude generic status/diff/commit shortcuts from unchecked-config inspection. Config enumeration itself still needs bounded include reads. | P01,P09; T11 |
| Disabling SSH connection helpers does not make `-G` safe | Match marker executes with BatchMode=yes, PermitLocalCommand=no, ProxyCommand=none and KnownHostsCommand=none. | Do not evaluate discovered SSH config. A projection must prove safety and equivalence, otherwise report unknown. | P01,P05,P09; T11,T14 |
| SSH matching has multiple passes | A synthetic Match final block retains User obtained on the first pass. | A simplistic line filter cannot establish equivalent effective config. Preserve uncertainty when conditions/order cannot be modeled. | P05,P09; T14 |
| Signing can execute before failing | Synthetic gpg.ssh.program creates a marker; signing exits nonzero. No real key is used. | Consent alone is insufficient for unchecked config. Isolate active fixtures, select reviewed native binaries and relevant config explicitly, and audit effective executable directives. | P06,P10; T11,T13 |
| Strict mode is not identity enforcement | Author environment overrides config with user.useConfigOnly=true. | Separate configured identity from effective identity; disclose environment overrides, unmatched directories and fallback policy. | P03,P04,P06,P09; T12 |
| Successful parsing does not prove a feature | An unknown include condition exits successfully; existing worktree fixtures remain unmatched. | Test positive and negative behavior to discover capabilities, rather than accepting parse success or inferring support from version strings. | P01,P04; T06,T16 |
| Managed order is not universal precedence | Existing probes confirm later managed Git assignments win, local/worktree/command and identity environment can override; SSH first scalar value wins and IdentityFile accumulates. | Order managed rules deliberately, report external overrides and equal-specificity conflicts, verify selected context. Alias creation does not select it for a remote. | P02,P04,P05,P09; T03,T06,T12,T14 |
| Scalar migrations can change existing behavior | Existing probes show excludes/trust paths replace, ignore concatenation can override negation, and trust replacement can break historical verification. | Preserve effective semantics and signer restrictions/revocation, or require explicit migration approval; never assume additive includes or byte concatenation preserves behavior. | P06,P07; T13,T21 |
| Signer trust is distinct from author binding | Existing same-key/different-principal verification succeeds. | Report validity, trusted principal and author separately; agree an optional stricter binding policy before implementation. | P06,P10; T13 |

The existing local-path experiments also establish that gitdir mapping follows
actual gitdirs for linked worktrees and absorbed submodules, not ordinary checkout
paths. Neither those contexts nor bare repositories may be silently mapped using
ordinary-repository assumptions. Existing symlink evidence is narrow; lexical and
physical locations, glob metacharacters and per-platform case rules still need
separate policies and fixtures.

## Contradictions and decisions still open

1. **Cross-platform promise versus evidence:** P01/T16 require macOS, Linux and
   Windows; this review executed only macOS probes. No Windows ACL/reparse-point,
   executable-resolution, replacement/locking or Linux verification is claimed.
   Keep the gate open and collect native evidence on those hosts. Scope reduction
   would require maintainer approval; none is proposed here.
2. **LTS requirement versus available runtime:** the local Node 25 probe validates
   argument boundaries only. Propose testing Node 26 and 24 first; decide whether
   to include Node 22 given its shorter remaining lifecycle. Select exact CI jobs
   only with maintainer agreement and actual runs. No dependency versions selected.
3. **Native observation versus executable config:** SECURITY.md takes priority
   over convenient native evaluation. [ADR 0002](../adr/0002-inspection-command-boundaries.md)
   proposes operation-specific boundaries and fail-unknown behavior. ADR 0001 is
   still proposed. Neither ADR nor these probes provide a complete safe parser.
4. **Specificity and strictness:** define normalized path specificity, ties,
   overlapping identities, fallback identity and whether author/signer principal
   binding is required. Native Git ordering and trust do not supply these policies.
5. **Tooling conventions:** TYPESCRIPT.md requires co-located tests and MSW/memfs;
   architecture proposes minimal dependencies and a separate test tree. Propose
   co-located unit tests plus real isolated native integration fixtures, with HTTP
   mocks only if needed. GIT.md prescribes pnpm but there is no package scaffold.
   Confirm the package manager before Phase 1. AGENTS.md links absent docs/GIT.md;
   the available instructions are at root GIT.md. No commit was made.
6. **Persistence and output policies:** Windows state directory, protection and
   retention of snapshots/plans, stale-check coverage, migration ownership, export
   redaction, deterministic exit-code precedence and resource limits need explicit
   contracts. Do not claim TOCTOU elimination, portable ACL safety, process-tree
   cancellation or multi-file atomicity from these probes.

## Gate and increment report

All Phase 0 roadmap checkboxes remain open. No T01–T22 acceptance checkbox is
complete: 54 native assertions and one Node argument experiment are evidence for
parts of P01–P07/P09/P10 and T03/T06/T11–T14/T16/T21, not implemented behavior.
No package scaffold, dependency installation, remote authentication, publication,
global installation, commit or application change was performed.

Changed files in this review: this report, safety-probe.py,
results-safety-macos.json, results-review-macos.json, sources-review.json,
ADR 0002, and links in FINDINGS.md and IMPLEMENTATION.md. Tests/results are listed
above. Additional validation completed with exit 0: Python AST syntax check;
JSON exit-code/result checks confirming 54 assertions and the Node result;
10-source manifest shape/status/hash-format checks; local links from this report,
ADR 0002, FINDINGS.md and IMPLEMENTATION.md; new-file trailing-whitespace check;
and confirmation that TESTING.md has no checked acceptance boxes. `git diff --check`
also exited 0. No application typecheck or test suite exists to run.

Next work remains Phase 0: obtain Linux/Windows native evidence, test candidate LTS
runtimes and executable/permission behavior, bound hostile include traversal,
resolve the policies above and review both proposed ADRs. Findings are now available
for review before any application implementation.
