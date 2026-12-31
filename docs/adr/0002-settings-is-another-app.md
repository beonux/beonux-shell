# Settings are an app of their own

- Status: Accepted
- Date: 2026-12-26

## Context

The settings of Dux Shell are a window of the shell. They cover the desktop only, and end when the shell ends.

## Decision

[beonux-settings](https://github.com/beonux/beonux-settings) is a program of its own for the desktop and the computer. The shell opens a page of it by name, and leaves out the pages that it replaced.

## Consequences

- One place for everything that can be changed.
- A fault in a page cannot take the bar with it.
- Without that app the entries lead nowhere, so a package of this shell should ask for it.

## Evidence

`quickshell/Services/SystemSettings.qml`; the build says how many files it left out.
