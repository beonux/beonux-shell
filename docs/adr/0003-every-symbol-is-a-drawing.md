# Every symbol is a drawing

- Status: Accepted
- Date: 2026-12-30

## Context

Symbols came from an icon font. They had soft edges on some screens, and a missing font turned them into words.

## Decision

Each symbol has an SVG of [beonux-icons](https://github.com/beonux/beonux-icons), listed in `overlay/symbols.json`. The build stops at a picture that is made of points, and at a symbol without a drawing. Only a photograph may be made of points. It lies in `quickshell/pictures`, where nothing else is taken.

## Consequences

- Edges are sharp at every size and scale.
- A new symbol needs a drawing first.

## Evidence

`only_vectors` in `scripts/build.py` and its test.
