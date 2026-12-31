# Built on Dux Shell, and kept close to it

- Status: Accepted
- Date: 2026-12-26

## Context

A desktop shell is years of work. Dux Shell has it under the MIT licence, and its authors go on improving it.

## Decision

We take a reviewed revision of Dux Shell as our source and change what a person of Beonux sees and does. `upstream.lock` names the revision. Our changes to its shared controls are a patch, so the submodules stay as they are. Names in the code may differ, and `docs/renamed.tsv` translates them.

## Consequences

- Repairs of Dux Shell reach us, and ours can go back to it. A person writes and sends those, as its authors ask.
- Most files are the work of its authors. `REUSE.toml` says so for each one.
- `make latest` fails when a newer revision exists, so nobody forgets to look.

## Evidence

`make verify-upstream`, `scripts/licences.py`, `scripts/translate-upstream.py`.
