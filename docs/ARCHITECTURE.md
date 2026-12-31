# How the shell is built

The shell is everything on the screen that is not an app: the bar, the launcher, the dock, messages, the control centre, the lock screen and Notepad. It has two parts. One draws, in QML, and runs in Quickshell. The other knows the computer, in Go, and is the program `dms`. The window manager, [beonux-makiniri](https://github.com/beonux/beonux-makiniri), is a separate program and places the windows.

## While it runs

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 48, "rankSpacing": 76}}}%%
flowchart TB
    UNIT["<b>dms.service</b><br/>Starts with the session"]:::control
    GO["<b>dms</b><br/>Go: what the computer knows"]:::control
    QML["<b>Quickshell</b><br/>QML: what a person sees"]:::ingress
    WM["<b>beonux-makiniri</b><br/>Windows and keys"]:::storage
    BUS["<b>System services</b><br/>Network, sound, power"]:::storage
    PAM["<b>PAM</b><br/>Checks the password"]:::security
    UNIT --> GO
    GO -->|starts| QML
    QML <-->|private socket| GO
    QML <-->|its socket| WM
    GO <-->|D-Bus| BUS
    QML -->|lock screen| PAM
    classDef ingress fill:#E8F0FE,stroke:#1D4ED8,stroke-width:2px,color:#0F172A
    classDef control fill:#FEF3E2,stroke:#9A4A00,stroke-width:2px,color:#0F172A
    classDef security fill:#E7F6EC,stroke:#166534,stroke-width:2px,color:#0F172A
    classDef storage fill:#EEF2F6,stroke:#334155,stroke-width:2px,color:#0F172A
```

Figure 1. The programs of a session and how they speak to each other. All of this is on one computer and belongs to one person.

**Legend:** blue draws, amber starts and serves, green decides who may pass, grey is not in this repository. A line is a connection, with its kind beside it.

**Terms & units:** D-Bus: the way Linux programs call each other. PAM: the part of Linux that checks passwords and keys. QML: the language of the interface. Socket: a connection between two programs, here a file in the person's own runtime folder.

1. systemd starts `dms run --session` with the desktop. In Beonux `DMS_SHELL_DIR` names the folder of the interface. Elsewhere `dms` uses the copy inside itself.
2. `dms` starts Quickshell, and the two speak over one socket in `$XDG_RUNTIME_DIR`. The interface asks for a subject, such as `network`, and hears each change of it.
3. A key or another program calls the shell with `dms ipc call launcher open`. [DMSShellIPC.qml](../quickshell/DMSShellIPC.qml) holds these calls.
4. When Quickshell ends by a fault, `dms` ends too, and systemd starts both again.

## Where things are

| Folder | What is in it |
| :--- | :--- |
| `quickshell/Modules/` | One folder for each part that a person sees |
| `quickshell/Modals/` | Windows that open above the others, such as the launcher |
| `quickshell/Services/` | What the interface knows: network, sound, windows, messages |
| `quickshell/Common/` | Colours, sizes, settings, and JavaScript without a window, which the tests run alone |
| `core/internal/server/` | One Go package for each subject on the socket |
| `core/cmd/dms/` | The commands of the program |
| `dux-qml-common/`, `dux-qt-runtime/` | Shared controls and the Qt parts of Dux Shell, unchanged |
| `overlay/` | Our changes to the shared controls, and the drawing for each symbol |

## From these files to the shell

`make beonux-shell` copies the interface to `build/shell`, applies `overlay/shell.patch` to the shared controls, gives each symbol its drawing of [beonux-icons](https://github.com/beonux/beonux-icons), leaves out the pages that System Settings replaced, and refuses a picture that is not an SVG. `make build` compiles `dms` with that folder inside. Nothing below `build/` is edited by hand.

## What was decided, and why

[docs/adr](adr/README.md) has one page for each decision. The [threat model](THREAT_MODEL.md) says what the shell protects, and [DEVELOPMENT.md](../DEVELOPMENT.md) how to change it.
