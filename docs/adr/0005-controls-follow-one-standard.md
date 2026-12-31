# Buttons, fields and switches follow one standard

- Status: Accepted
- Date: 2026-12-30

## Context

The shell, System Settings and the apps each had their own buttons and sizes.

## Decision

The shell follows `docs/CONTROLS.md` of [beonux-common](https://github.com/beonux/beonux-common): 34 high to see, 44 for a finger, one main button, and the same words and order everywhere. Every text reaches a contrast of 7 to 1.

## Consequences

- What a person learns in one place works in the others.
- Where the shell and that page differ, the shell is wrong.

## Evidence

The contrast checks in `tests/check.py` and the QML tests.
