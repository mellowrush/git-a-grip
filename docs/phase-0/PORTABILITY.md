# Phase 0: Linux and LTS runtime validation — 2026-12-13

This increment closes the lack of Linux probe evidence and tests two installed LTS
runtimes. Phase 0 remains open; no application implementation or support-floor
claim is made. It supersedes earlier statements that no Linux runner or tested
Node LTS was available. Windows remains unvalidated.

## Actual results

[Captured evidence](results-portability.json):

| Environment | Command | Result |
| --- | --- | --- |
| Linux aarch64, Git 2.47.3, OpenSSH 10.0p2 Debian-7+deb13u4 | `probe.py` | Exit 0; 37 assertions passed |
| Same Linux fixture | `path-probe.py` | Exit 0; 10 assertions passed |
| Same Linux fixture | `safety-probe.py` | Exit 0; 8 assertions passed |
| Same Linux fixture, Node 26.12.1 | `node-probe.mjs` | Exit 0; literal argument roundtrip passed |
| macOS arm64, Apple Git 2.39.5, OpenSSH 10.3p1 | Updated `safety-probe.py` | Exit 0; 8 assertions passed |
| macOS arm64, Node 24.16.0 | `node-probe.mjs` | Exit 0; literal argument roundtrip passed |

Thus 55 Linux assertions and two LTS argument-boundary experiments have actually
passed. The eight macOS safety assertions replace the previous seven-assertion
fixture for reproduction; historical results retain their original meaning.
No T01–T22 acceptance checkbox is complete, and a process experiment alone does
not establish whole-application support for an LTS line.

## Reproduction and isolation

Run `python3 docs/phase-0/linux-runner.py` with Docker and the recorded image
already available. It uses immutable local image ID
`sha256:08cb9e4a747055943ab6e7d9c3940c1a622cd032e7bf2f0c63cf9afcb080158a`
(observed tag: nousresearch/hermes-agent:latest). No image was pulled or built.
Other inspected images lacked prerequisites and were not used for these results.

The runner uses argument-array execution, `--pull=never`, `--network none`,
`--read-only`, an unprivileged user, no Linux capabilities, no-new-privileges,
and only the Phase 0 directory mounted read-only. No host home, repository .git,
Docker socket or key directory is exposed inside the container. Generated
repositories, configuration, keys and markers live only on a 64 MiB disposable
tmpfs. Existing containers were not changed. The runner removes its container on
normal completion and attempts explicit cleanup on interruption/timeout.
The image is a local test fixture, not a selected product dependency or CI image.

The default tmpfs blocked execution of generated helpers in the initial run.
The original probes passed, while the safety probe stopped at its fsmonitor
assertion. [Initial failed run](results-linux-initial.json) is retained. Two
intermediate failures are captured with the final results. Separating the
hooksPath observation and populating the index did not resolve the failure.
Explicit `exec` on the disposable tmpfs did: fsmonitor executes on both tested
Git builds, including with the tested hooksPath override. The early observation
was a fixture-mount restriction, not an established native platform difference.
The runner now supplies `/tmp:rw,exec,nosuid,size=64m` to allow the deliberately
reviewed marker helpers. No discovered untrusted directives are evaluated.

## Resolutions and remaining gate

- Native includes, persistent committer settings, scalar ignores/trust, SSH
  executable directives, signer-principal behavior and linked-repository gitdir
  semantics now have evidence on both tested operating systems. Existing
  conservative proposals in ADRs 0001/0002 remain appropriate and proposed.
- Neither tested Git selects the worktree-condition fixtures. Keep capability
  checks; do not generate that condition without positive native evidence.
- Node 24/26 now have narrow LTS process evidence. Exact supported versions and
  the eventual CI matrix remain undecided; no dependencies were installed.
- Windows process resolution, shell-wrapper rejection, ACLs, reparse points,
  replacement and locking remain untested. The next missing platform gate is
  Windows, rather than more repetitions of the existing macOS/Linux probes.
- Resource bounds for hostile include graphs, migration semantics, path-conflict
  policy, backup protection and other decisions listed in REVIEW.md remain open.
  Cross-platform mutation safety is not established by these read/config fixtures.

Changed files: safety-probe.py, linux-runner.py, results-linux-initial.json,
results-portability.json, this report and links in REVIEW.md/IMPLEMENTATION.md.
Requirements covered by native evidence: P01/P03–P07/P09/P10; portions of
T03/T06/T11–T14/T16/T21. No application scaffold, global install, publication,
commit, active network test or change to real user Git/SSH configuration occurred.

Final checks exited 0: Python syntax, captured success/failure consistency,
assertion counts, LTS process results, relative report links, trailing whitespace,
unchanged acceptance status and `git diff --check`. Docker reported no remaining
container with the runner's `git-a-grip-phase0-` name prefix.
