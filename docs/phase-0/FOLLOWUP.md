# Phase 0 follow-up — 2026-12-13

Subsequent decision: [git-a-grip naming review](NAMING.md) supersedes this
report's pending product/package-name decision. Other blockers remain open.

Phase 0 remains incomplete. This increment extends validation; it does not start
Phase 1 or approve a support matrix, namespace, ADR, or safety-policy change.
Earlier live-access and naming statements in FINDINGS.md describe that earlier
attempt; the successful reads below supersede those blockers only where stated.

## Live official-source review

The browser tool still returned a response-decoding error. Approved command-line
reads succeeded for the sources below. Git's rendered website returned HTTP 403;
its official source documentation was used instead. No dependency was installed.

- [Git source documentation](https://raw.githubusercontent.com/git/git/master/Documentation/config.adoc)
  describes recursive directory patterns, case-insensitive gitdir conditions and
  a worktree condition matching checkout locations. This is mutable development
  documentation, not evidence of a released minimum Git version. The installed
  Apple Git 2.39.5 did not select either ordinary or linked checkout fixtures using
  the worktree condition. Capability checks remain necessary; do not assume that
  a successful config read means the condition was recognized.
- [OpenSSH configuration manual](https://man.openbsd.org/ssh_config) documents
  order-dependent settings, executable Match criteria and identity-file options.
  This supports the existing conservative inspection policy. Reading current
  documentation does not validate the installed binary's complete feature set.
- [Node process documentation](https://nodejs.org/api/child_process.html) documents
  executable spawning and the Windows limitation on directly launching cmd/bat
  files through execFile. Keep shell wrappers outside the safe native-process
  adapter; Windows resolution and ACL behavior still need native experiments.
- [Node release metadata](https://nodejs.org/dist/index.json) returned latest LTS
  entries v26.15.0 (Lithium), v24.24.0 (Krypton), and v22.24.0 (Jod), all dated
  2026-12-07. The [official lifecycle schedule](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json)
  lists end dates 2029-04-30, 2028-04-30 and 2027-04-30 respectively. Node 26 is
  an active-LTS candidate; Node 24 and 22 are maintenance-LTS candidates on this
  observation date. None was executed here: the native process probe used the
  installed Node v25.6.0. Select support only after maintainer review and CI.

## Package naming

Read-only npm registry requests returned HTTP 200 for both provisional names:
[git-identity](https://registry.npmjs.org/git-identity) has latest tag 1.1.4 and
[git-doctor](https://registry.npmjs.org/git-doctor) has latest tag 1.0.2.
Neither unscoped name can be treated as available for a new independent package.
These observations do not establish ownership, reservation, executable safety or
GitHub availability. A maintainer namespace/package-manager decision is pending;
no package or repository was created. GitHub owner remains unspecified.

## Reproducible offline experiments

Run `python3 docs/phase-0/path-probe.py` for the new synthetic Git path checks.
It uses a protected disposable root, isolated HOME/XDG/Git configuration, an
allowlisted environment and argument-array execution with a 20-second timeout
per process. It performs no transport operation, reads no keys and inherits no
agent. The empty synthetic commit disables hooks and signing. The submodule
fixture is a generated gitlink with a separate gitdir, not a downloaded project
or complete end-to-end submodule-management test. Fixture cleanup removes only
this run's temporary artifacts.

[Captured follow-up results](results-followup-macos.json) contain actual JSON
from all three successful commands, each with exit code 0:

| Command | Actual result |
| --- | --- |
| `python3 docs/phase-0/probe.py` | 37 assertions passed |
| `node docs/phase-0/node-probe.mjs` | Argument-boundary experiment passed |
| `python3 docs/phase-0/path-probe.py` | 10 assertions passed |

New path evidence on Apple Git 2.39.5:

- A trailing slash selects descendant gitdirs; the same parent without a slash
  does not. A double-star crosses directory boundaries; a single-star does not.
- A relative pattern receives recursive-prefix matching.
- A bare repository matches its actual gitdir; its worktree condition does not
  match. That negative result alone cannot establish condition support.
- Native Git recognizes the generated gitlink's superproject. Its checkout path
  does not select an absorbed-style gitdir, while the actual modules path does.
- Worktree-condition observations were false in both ordinary and linked
  checkouts. These are capability observations, not two extra passing assertions.

The first new-probe run failed because the generated `.git/modules` parent was
absent. The fixture now creates that directory before native initialization;
subsequent standalone and captured runs passed. No earlier failed result is
represented as passing. Temporary fixtures were cleaned on failure and success.

## Requirements and remaining gate

This evidence supports P01/P04 and narrow portions of T06/T16. The repeated
original probes also provide narrow evidence for T11–T14/T21. No application
acceptance check T01–T22 is complete or newly checked off.

Changed files for this increment: path-probe.py, results-followup-macos.json,
this follow-up, FINDINGS.md, IMPLEMENTATION.md and ADR 0001. Existing unfinished
work was preserved. No application code, dependency changes, commits, publication
or real user-configuration mutations were made.

Before Phase 1, obtain a maintainer naming/package-manager decision, review the
proposed ADR, select and validate a supported matrix, and run Linux/Windows
experiments. Windows executable resolution, cmd/bat rejection, ACLs, reparse
points and safe replacement remain unverified. More adversarial SSH/include
fixtures and a bounded observation policy remain open. No Linux/Windows runner
was used in this increment; no claim is made that the earlier runner limitations
were rechecked. The safety contract and cross-platform scope remain unchanged.
