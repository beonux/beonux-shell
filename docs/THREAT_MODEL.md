# What the shell protects, and from whom

The shell stands between a person and everything on their computer. It locks the screen, shows messages, keeps the clipboard and asks for passwords. This page says who could misuse that, what stops them, and what does not.

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 48, "rankSpacing": 76}}}%%
flowchart TB
    NEAR["<b>Somebody at the computer</b><br/>Screen, keyboard, USB"]:::ingress
    CALL["<b>Whoever sees a shared screen</b><br/>A call or a recording"]:::ingress
    APP["<b>An app of the person</b><br/>Files, messages, D-Bus"]:::ingress
    NET["<b>A server</b><br/>Weather, covers, places"]:::ingress
    LOCK["<b>Lock screen and PAM</b>"]:::security
    HIDE["<b>What is left out</b><br/>Messages, passwords, clipboard"]:::security
    READ["<b>Reading with limits</b><br/>Size, form, time"]:::security
    SESSION["<b>The session of the person</b>"]:::storage
    NEAR --> LOCK --> SESSION
    CALL --> HIDE --> SESSION
    APP --> READ
    NET --> READ --> SESSION
    classDef ingress fill:#E8F0FE,stroke:#1D4ED8,stroke-width:2px,color:#0F172A
    classDef security fill:#E7F6EC,stroke:#166534,stroke-width:2px,color:#0F172A
    classDef storage fill:#EEF2F6,stroke:#334155,stroke-width:2px,color:#0F172A
```

Figure 1. Four ways into a session, and what stands in each.

**Legend:** blue is who might attack, green is what stops them, grey is what they want. A line is a way in.

**Terms & units:** D-Bus: the way Linux programs call each other. PAM: the part of Linux that checks passwords and keys.

## Who might attack, and what stops them

| Who | What they try | What stops them | Where it is checked |
| :--- | :--- | :--- | :--- |
| Somebody at the locked computer | Guess the password | PAM checks it, never the shell. Beonux locks the account for a while after several wrong ones. Return in an empty field sends nothing | `quickshell/tests/lock/`, `empty-password.test.mjs` |
| | End the lock screen by a fault | The window manager keeps the screen locked when the program that locked it ends | the image tests of [beonux-core](https://github.com/beonux/beonux-core) |
| | Read messages on the lock screen | It shows how many there are and from which app, unless the person chose more | `quickshell/tests/` |
| Whoever sees a shared screen | Read a password, a message or what was copied | Messages, their list and the clipboard are left out of the shared picture. No field for a password has an eye while the screen is shared | `shared-screen-passwords.test.mjs`, `niri-private-rules.test.mjs` |
| An app of the person | Send a message with harmful text or an image that is too large | A message can hold simple formatting and links, and no program. A link opens only when the person clicks it | not tested |
| | Call the shell over its socket | The socket is in a folder that only this person can open. An app that runs as the person, outside a sandbox, can call it. See below | `core/internal/server/` |
| A server that lies | Send an answer that breaks the shell | What `dms` fetches has a limit in size and time, and is read as data | `core/internal/netfetch/netfetch_test.go` |
| Somebody who changes a library | Bring harmful code into a build | Each library is fixed by its checksum, `govulncheck` runs on each change and each day, and the revision of Dux Shell is fixed in `upstream.lock` | `known-faults.yml`, `make verify-upstream` |

## Rights

The shell runs as the person. Two helpers run as root, after polkit has asked for a password: one shows all programs in the task list, one changes the firewall. Each speaks over its own input and output, not over a socket, and ends with the window that started it.

Two things need no password from an administrator who sits at the computer: the time zone, so that the clock can follow the place, and the colour of a Chromium browser. [The rules](../assets/polkit/dev.duxlabs.shell.rules) allow exactly these calls.

## The network

The shell opens no port. One exception: while a person signs in to a Fortinet VPN by a website, it listens on `127.0.0.1` for the answer of that website.

It asks servers for these things, and only when the part is used: the weather and the name of a place (Open-Meteo, OpenStreetMap, Photon, BigDataCloud), and the cover of a song (YouTube, Apple). It does not ask for updates of itself in Beonux: a build of a distribution leaves that out.

## What it does not protect from

- **A harmful program that runs as you, outside a sandbox.** It can read your files, and it can call the shell as well. Apps from the store run in a sandbox.
- **Somebody who changes the computer itself.** Secure Boot, the signed system and the encrypted disk of beonux-core are for that.
- **The shadow of the password window** in a shared picture. Others see that it is open, and none of its words.
- **How long a password is.** Whoever sees the lock screen in a shared picture sees the dots.

Found a gap? [SECURITY.md](../SECURITY.md) says how to tell us in private.
