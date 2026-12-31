# ADR 0010: Package manager and test layout

Status: accepted by maintainer, 2026-12-14. Resolves REVIEW open item 5.

Context: docs/GIT.md requires pnpm; docs/TYPESCRIPT.md required co-located tests
with memfs/MSW; ARCHITECTURE/TESTING require minimal dependencies and real
isolated native fixtures. Most risk is native (permissions, symlinks, case,
atomic rename, Git reading real files), which memfs cannot represent. The tool
makes no HTTP calls.

Decisions:

- pnpm for development with committed lockfile; npm for distribution (`npx git-a-grip`).
- Unit tests co-located (`foo.test.ts`), pure domain logic, ports faked with
  plain in-memory test doubles.
- Integration and end-to-end tests in `tests/integration` and `tests/e2e` against
  real temporary directories, real Git/SSH and isolated HOME/XDG/`GIT_CONFIG_*`.
- memfs and MSW dropped.

Consequences: docs/TYPESCRIPT.md and ARCHITECTURE.md layout updated.
