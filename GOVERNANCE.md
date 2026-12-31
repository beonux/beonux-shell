# Governance

Sebastien Rousseau maintains beonux-shell and decides what it does.

- **Decisions** are made in pull requests. [CHANGELOG.MD](CHANGELOG.MD) says what changed.
- **Versions** start at 0.0.1 and go up by 0.0.1. Work for the next one happens on `feat/v<next-version>`.
- **Merging** into `main` and tagging a release are the maintainer's alone. Agents prepare branches and pull requests, and never merge or tag.
- **Conduct** is covered by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Roles

| Role | Who | What they do |
| :--- | :--- | :--- |
| Maintainer | Sebastien Rousseau ([@sebastienrousseau](https://github.com/sebastienrousseau)) | Decides, reviews, merges, signs and releases. Answers issues and [security reports](SECURITY.md). |
| Contributor | Anyone whose change is accepted | Proposes changes as [CONTRIBUTING.md](CONTRIBUTING.md) describes. |
| Agent | AI assistants that work for the maintainer | Prepare changes under [AGENTS.md](AGENTS.md), named in the commit with `Assisted-by:`. |

## What a change must pass

- `make check` and `make test-qml`, and the checks of the Go programs ([ci.yml](.github/workflows/ci.yml), [go-ci.yml](.github/workflows/go-ci.yml)).
- `govulncheck` finds no known fault that the programs reach ([known-faults.yml](.github/workflows/known-faults.yml)).
- Changes from Dux Shell come in as [CONTRIBUTING.md](CONTRIBUTING.md) describes.

## If the maintainer is away

There is one maintainer. No second person can merge, release or answer a security report. This is a known gap, and this page will say when it is closed.
