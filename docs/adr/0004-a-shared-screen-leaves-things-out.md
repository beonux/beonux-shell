# A shared screen leaves private things out

- Status: Accepted
- Date: 2026-12-30

## Context

In a call, everybody sees what the screen shows: a message that arrives, what was copied, a password that somebody looks at.

## Decision

Messages, their list, the clipboard and the password window are not in the shared picture. The window manager leaves them out, so no app can ask for them. No field for a password has an eye while the screen is shared.

## Consequences

- The person still sees all of it.
- The shadow of the password window can be seen by the others, without a word in it.
- Dots on the lock screen show how long a password is.

## Evidence

`niri-private-rules.test.mjs`, `shared-screen-passwords.test.mjs`, and a shared picture in the image tests of beonux-core.
