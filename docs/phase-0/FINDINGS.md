# Phase 0 findings — 2026-12-13

Latest: [evidence review and inspection-boundary experiments](REVIEW.md).
Historical statements below are superseded only where the later reports say so.

Follow-up: [live-source review and additional native path evidence](FOLLOWUP.md).
The follow-up supersedes earlier access/naming limitations where explicitly stated.

Status: partial validation; **Phase 0 gate remains open**. No application implementation,
dependencies, package scaffold, real configuration changes, network authentication,
publication or commits were performed. Acceptance checkboxes and requirements
remain unchanged; the roadmap now links this evidence. This report proposes resolutions; it does not approve changes to
scope or safety requirements.

Read before investigation: AGENTS.md, PRODUCT.md, ARCHITECTURE.md, CLI.md,
SECURITY.md, TESTING.md, IMPLEMENTATION.md, TYPESCRIPT.md, GIT.md and README.md.

## Evidence and reproducibility

Run `python3 docs/phase-0/probe.py` with native Git, ssh and ssh-keygen available.
The probe uses a protected disposable directory, allowlisted environment, isolated
HOME/XDG/global Git config, disabled system Git config, no inherited agent and no
network commands. All config is synthetic. Signing creates a disposable unencrypted
Ed25519 key through ssh-keygen; only its public file is read by the probe. Git alone
reads the private key for signing. The commit uses an absent hooks directory.
Temporary artifacts are removed on exit, including failures. This cleanup is test
fixture disposal, not a proposed product key-deletion behavior.

[Captured output](results-macos.json): 37 assertions passed, process exit 0 on
Darwin, Apple Git 2.39.5 (Apple Git-154), OpenSSH 10.3p1 / LibreSSL 3.3.6.
This establishes behavior for these executables only, not a support floor.
The initial probe failed its first include assertion because the temporary path
contained a symlinked ancestor. Canonicalizing the generated fixture root resolved
it. Retain lexical and physical path cases as separate future fixtures; do not
generalize a path-normalization policy from this correction.

Separate [native Node experiment](node-probe.mjs), runnable with
`node docs/phase-0/node-probe.mjs`: Node v25.6.0 `execFileSync(process.execPath,
['-e', script, '--', ...args])` round-tripped spaces, Unicode, literal `$()` and
semicolon arguments through JSON with exit 0 and no shell.
[Captured Node output](results-node-macos.json). This is macOS evidence
only; it does not validate Windows resolution, ACLs or supported Node LTS versions.
Git printed a `confstr()` temporary-directory warning in the trust-failure test;
the result still distinguished a good signature from missing trusted principal.

Official documentation consulted locally:

- Git-distributed `git-config(1)` at
  `/Library/Developer/CommandLineTools/usr/share/man/man1/git-config.1`
  (manual identifies Git 2.39.0): conditional includes, configuration scope and
  environment precedence, author/committer settings, excludesFile, signing trust.
- OS-shipped `/usr/share/man/man5/ssh_config.5`: first obtained values, Match exec,
  Include and IdentityFile. This is the OS manual, not proof it matches every
  feature of the selected ssh executable.

Official online references for the outstanding review:
[Git config](https://git-scm.com/docs/git-config),
[OpenSSH config](https://man.openbsd.org/ssh_config),
[OpenSSH key/signature tooling](https://man.openbsd.org/ssh-keygen),
[Node releases](https://nodejs.org/en/about/previous-releases),
[Node process API](https://nodejs.org/api/child_process.html).
Live browser opens and searches failed with response-decoding network errors;
curl to git-scm.com failed DNS resolution (exit 6). These URLs are references to
revisit, not claims that current online content was successfully checked.

## Findings and proposed resolutions

| Finding | Evidence / implication | Proposed resolution | Contract |
| --- | --- | --- | --- |
| Directory specificity is not native precedence | Broad then narrow selects Narrow; reverse selects Broad. Origins report each included global file. | Sort managed includes broad to narrow; treat unmanaged later assignments, local/worktree/command scope and environment as possible overrides. Verify in real repo context. | P02,P04; T06 |
| Persistent committer overrides are available | `committer.name/email` drive `git var GIT_COMMITTER_IDENT`; `GIT_COMMITTER_NAME` wins over config. | Prefer these native settings rather than wrappers/hooks; probe capability before offering. Keep author separate; inspect identity env overrides without logging sensitive values. | P03; T12 |
| Command scope wins over files | Local beats global; explicit `-c` beats GIT_CONFIG_COUNT pairs. | Preserve source/scope evidence and distinguish config resolution from actual author/committer environment resolution. Never claim a local exception is absolute. | P01,P04,P09; T06,T12 |
| Strict mode does not enforce directory assignment | useConfigOnly fails with missing author; a configured fallback can still supply identity. | Require an explicit fallback policy. Report unmatched/overlapping directories even with useConfigOnly; do not call it leakage prevention by itself. | P04,P06,P09; T12 |
| Global excludes are scalar | Two excludesFile assignments ignore only the second file's pattern. | Offer explicit migration or a reviewed edit preserving existing effective rules, ordering and negation. Never promise additive include-based ignores. | P07; T21 |
| Signing validity and trust differ | File-key SSH signing works; trusted verification succeeds; empty allowed-signers file produces a good cryptographic signature but nonzero verification and no matching principal. | Track validity and trust separately. Dedicated trust file must preserve existing effective trust or require explicit migration approval. Preserve external GPG settings. | P06,P10; T13,T21 |
| `ssh -G` is unsafe on arbitrary config | A deliberately trusted synthetic Match exec creates a marker during `-G`, without connecting. | Never invoke it directly on discovered untrusted configuration. Use a reviewed safe projection, or return unknown when equivalence cannot be established. | P01,P09; T11,T14 |
| Alias ordering alone is insufficient | First User wins; both IdentityFile entries accumulate across wildcard and specific Host blocks. | Evaluate collisions and additive key lists; do not claim one configured IdentityFile isolates account selection. Alias must actually be selected by URL/invocation. | P05,P09; T03,T14 |
| Static authentication claims are unsupported | `-G` evidence establishes configuration only; no SSH server was contacted. | Report authentication/account verification pending. Active tests require consent, host trust and reviewed effective configuration; arbitrary banners/exit codes are evidence, not universal account proof. | P05,P10; T14 |
| Path interpretation remains a risk | Initial temporary-path include failed through a symlinked ancestor. | Add lexical/physical path, trailing slash, case, Unicode, relative Include, linked worktree, submodule and Windows fixtures before promising mapping correctness. | P01,P04; T06,T16 |

## Extended local checks

The follow-up run extends the original 12 assertions to 37, with these additional
results. These establish native semantics, not an implemented product guarantee.

| Check | Actual result | Consequence |
| --- | --- | --- |
| Relative nested include | Leaf resolves relative to including file; outer assignment follows leaf. | Preserve include location and ordering in observations. |
| Explicit `git config --file` | Includes do not expand unless `--includes` is supplied. | Inspection must distinguish raw and expanded reads; do not silently omit included values. |
| Recursive/malformed includes | Nonzero native exits. | Preserve failure and partial/unknown status; bound process runtime and output. |
| Missing include | Silently skipped by native Git. | Successful config parse does not prove all intended files exist. |
| Config escaping | Native write/read with NUL delimiter preserves newline, quotes, backslash, punctuation and literal shell syntax. | Use argument arrays and structured/native parsing; newline-delimited ad hoc parsing is insufficient. |
| Spaces and Unicode | Directory condition matches the generated repository. | Narrow positive evidence; brackets/globs and Windows escaping remain untested. |
| Case | `gitdir/i` matches uppercase condition; `gitdir` does not. | Case policy must be explicit, independent of filesystem case behavior. |
| Symlink invocation | Invoking Git through a symlinked checkout still matches physical gitdir rule. | Retain physical and lexical paths in further tests. |
| Linked worktree | Checkout-path condition does not match; actual `.git/worktrees/...` directory does. | Do not map linked checkout directories as ordinary repositories automatically. |
| Worktree scope | With extensions.worktreeConfig enabled, linked worktree override wins without affecting primary checkout. | Discover extension and scope; shared local config is not sufficient. |
| Signing principal | Same key trusted under a different principal still verifies a commit whose author email is unchanged. | Trust success is not proof of an author-email binding. Report principal/email differences; agree binding policy separately. |
| Namespace and revocation | Wrong allowed-signers namespace and explicit public-key revocation each reject verification. | Preserve options/revocation configuration during migration; copying key bytes alone is insufficient. |
| Scalar trust path | Command-scope empty trust file replaces local effective trust. | Dedicated file needs explicit migration, not another assumed additive include. |
| Two-key trust migration | Union of public entries verifies both signatures; replacing it with second key only breaks historical first-key verification. | Validate old and new trust, including historical signatures. |
| Ignore migration | Appending a broad pattern overrides an earlier negation for important.cache. | Byte preservation or concatenation alone cannot promise behavior preservation; detect overlaps or require explicit semantic-change approval. |
| SSH Include ordering | Specific included User wins before wildcard fallback; late Include cannot override earlier User. | Managed include placement is consequential. |
| Included Match exec | Executable condition hidden in a fragment also executes under `-G`. | Top-level scanning is insufficient to establish safety. |
| ProxyCommand under `-G` | Synthetic ProxyCommand is printed but not executed. | Do not conflate parsing-time Match execution with connection-time directives; both still need safe handling. |

Installed Git manual cross-checks: lines 614–616 (config environment), 9582–9610
(author/committer), 5302–5340 (trust/revocation), and sections Conditional Includes,
FILES, core.excludesFile. Installed SSH manual cross-checks: lines 59–70 (first
obtained values), Match exec around 192, IdentityFile around 1158, Include around
1223. Line numbers identify this machine's manual files, not stable online anchors.

## Contradictions and unresolved decisions

1. **Naming is unresolved.** Directory name is git-doctor; README, examples and state
   path use git-identity. Neither npm name nor a GitHub owner/repository has been
   verified or reserved. Follow-up `shutil.which` checks found neither executable
   in this host's PATH; neither file exists in native Git's exec-path either.
   A GitHub owner is not specified. Choose a package/bin/state namespace only after
   maintainer input and registry/owner checks; local PATH absence is not availability.
2. **No supported version matrix yet.** Only macOS executables above were tested;
   installed Node 25 is not evidence for the specified supported-LTS policy. Propose
   a capability-first matrix on macOS/Linux/Windows, with LTS lines selected after
   successful official lifecycle review and CI. SSH signing must be capability-gated;
   do not infer Git/SSH minima from one installed version. No dependencies selected.
3. **Windows remains a Phase 0 blocker.** No Windows runner here. Test direct native
   executable spawning (including spaces/Unicode), cmd/bat rejection, executable
   search attacks, ACLs, reparse points, replacement/locking and permissions failures.
   Abort mutations when ownership or safe handling cannot be established. Do not
   weaken P01 or SECURITY.md to claim cross-platform completion.
4. **Safe observation needs a bounded policy.** Git config includes are file reads,
   while helpers/hooks/filters, signing programs and SSH executable directives can
   execute in other commands. Config discovery can also traverse untrusted includes,
   cycles, devices or inaccessible paths. Define resource limits, path policy and a
   native-command allowlist before Phase 2. Do not run effective identity/signing or
   SSH commands against unchecked user config as a generic inspection shortcut.
   An SSH parser cannot safely discard Match/Include and call the result equivalent;
   incomplete interpretation must produce unknown, with no executable evaluation.
5. **No `worktree:` include capability established.** Use documented gitdir semantics;
   linked worktree tests now establish that the git directory differs from the checkout
   path. This is not an implemented workaround. Bare/submodule/worktree unsupported
   mutations must be explicit, per existing scope.
6. **Tooling conventions need reconciliation before Phase 1.** TYPESCRIPT.md prescribes
   MSW/memfs and co-located tests while architecture proposes minimal dependencies and
   tests/unit/integration/e2e. GIT.md requires pnpm checks but no package manager has
   been selected. Propose co-located domain unit tests plus separate native integration
   fixtures, no HTTP mocks until needed, and maintainer choice of package manager.
   AGENTS.md links docs/GIT.md although the supplied file is GIT.md. No fixes made.
7. **Other architectural decisions remain open:** equal-specificity mapping conflicts,
   unavailable include paths, trust/ignore migration semantics, backup retention and
   protection, portable default Windows state location, JSON redaction and stable
   finding/exit-code precedence. These require explicit contracts and later tests;
   Phase 0 probes do not establish transactional or rollback safety.

## Gate and next increment

Live browser retry for Git/OpenSSH/Node/registry and a subsequent npm/Node search
failed again with response-decoding network errors. Registry availability and
current lifecycle claims remain unverified. No package was installed or reserved.
Local Docker and Podman binaries exist, but Docker image listing failed with socket
permission denied (exit 1). Podman machine listing failed trying to initialize
`~/.config/containers` outside permitted roots (exit 125); no machine was started
and no image was pulled. These routes cannot supply Linux validation in this session.
No Windows runner or PowerShell executable was found. No permission escalation or
host configuration changes were attempted.

No T01–T22 acceptance check is marked passed: these probes provide narrow evidence
for T06,T11–T14,T21, not application acceptance. No Windows/Linux CI, remote auth,
agent/hardware/passphrase flow, certificate trust, hostile include graph beyond the
synthetic recursion fixture,
ACL or rollback test was performed.

Before Phase 1: complete accessible official Node/version and package-name review;
run Linux/Windows native probes; extend glob/submodule and SSH safety fixtures; agree
namespace, supported matrix and the proposed ADRs. Material scope or safety changes
require maintainer approval under AGENTS.md. All Phase 0 checklist items remain open
because each is incomplete or contains an unresolved decision.
