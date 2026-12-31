# git-a-grip naming review — 2026-12-13

Maintainer-selected product, npm package and executable name: **git-a-grip**.
This supersedes git-identity, git-doctor and the Git Alibi naming proposals.

Primary tagline: **Your configuration. Finally coherent.**
Supporting copy: **Take control of your Git affairs.**
The supporting copy corrects the supplied spelling of affairs.

## Observed checks

The browser returned a response-decoding error. Approved read-only command-line
requests produced these results:

- [npm registry](https://registry.npmjs.org/git-a-grip): HTTP 404. No package
  metadata was returned at check time. This does not reserve the name or establish
  that npm will allow publication.
- Local PATH: no git-a-grip executable found. Native Git exec-path: no git-a-grip,
  git-a-grip.exe, git-a-grip.cmd or git-a-grip.bat entry found. This is local-host
  evidence only, not a global executable-namespace guarantee.
- [GitHub repository search](https://api.github.com/search/repositories?q=git-a-grip+in:name&per_page=5):
  HTTP 200, nine results. Returned repositories included Yuvrajsinggh/git-a-grip,
  TATE-nda2/git-a-grip, oranfry/git-a-grip, monarchxr/git-a-grip and
  dannybrown37/git-a-grip. Search results are not an exact-match count. GitHub
  repositories are owner-scoped; the intended owner was not supplied, so its
  availability is unverified. No trademark clearance or ownership was established.

Earlier read-only checks found npm packages git-identity (latest tag 1.1.4),
git-doctor (1.0.2) and git-alibi (1.0.0). The latter exposes a git-alibi executable.
No existing package was installed, run, claimed or modified.

## Applied documentation decision

README, product and CLI docs use git-a-grip. Planned Unix state uses
~/.config/git-a-grip/config.json; no user configuration was created or migrated.
Historical experiments, captured results and earlier findings retain their
original names to preserve evidence. The repository directory was not renamed.

Package-manager choice, supported Node/Git/SSH matrix, proposed ADR approval and
Linux/Windows experiments remain open. The combined Phase 0 checklist remains
unchecked; naming selection does not close the whole gate. No scaffold, package
reservation, publication, global installation or commit was performed.

## Increment verification

Changed files: README.md, PRODUCT.md, CLI.md, ARCHITECTURE.md, IMPLEMENTATION.md,
FOLLOWUP.md and this record. This documents naming for P14 and namespace choices
for P11/P13; it implements no application behavior. No application tests are
required for this documentation-only increment. No T01–T22 result is claimed.
