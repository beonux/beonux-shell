<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->

<p align="center">
  <img src="https://cloudcdn.pro/beonux-icons/v1/logos/beonux-icons.svg" alt="beonux b logo" width="128" />
</p>

<h1 align="center">Beonux shell</h1>

<p align="center">
  The bar, launcher, dock and lock screen of Beonux. Find an app, a file or a setting with one key, and let the colours follow the sun.
</p>

<p align="center">
  <a href="https://github.com/beonux/beonux-shell/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/beonux/beonux-shell/ci.yml?event=pull_request&amp;style=for-the-badge&amp;logo=github" alt="Build" height="28" /></a>
  <a href="https://github.com/beonux/beonux-shell/tree/main"><img src="https://img.shields.io/badge/source-v0.0.1-fc8d62?style=for-the-badge&amp;logo=github" alt="Source v0.0.1" height="28" /></a>
  <a href="docs/manual/README.md"><img src="https://img.shields.io/badge/docs-user%20manual-4466bb?style=for-the-badge&amp;labelColor=555555&amp;logo=readthedocs" alt="Docs" height="28" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/beonux/beonux-shell"><img src="https://img.shields.io/ossf-scorecard/github.com/beonux/beonux-shell?style=for-the-badge&amp;label=OpenSSF%20Scorecard&amp;logo=openssf" alt="OpenSSF Scorecard" height="28" /></a>
  <a href="https://www.bestpractices.dev/projects/19074"><img src="https://img.shields.io/cii/percentage/19074?style=for-the-badge&amp;label=OpenSSF%20Best%20Practices&amp;logo=openssf" alt="OpenSSF Best Practices" height="28" /></a>
  <a href="#license"><img src="https://img.shields.io/badge/license-MIT%20and%20others-blue.svg?style=for-the-badge" alt="License: MIT and others, see License" height="28" /></a>
  <a href="core/go.mod"><img src="https://img.shields.io/badge/Go-1.27.3%2B-93450a.svg?style=for-the-badge&amp;logo=go" alt="Go 1.27.3 or newer" height="28" /></a>
</p>

<p align="center">
  <img src="https://cloudcdn.pro/beonux-shell/v1/images/demo-1200-0.0.1.webp" alt="The Dusk desktop opens the app launcher, control centre and appearance settings, then switches to Porcelain" width="100%" />
</p>

<p align="center">
  <a href="#repository-structure">Repository Structure</a> · <a href="#see-it-in-action">See it in Action</a> · <a href="#installation">Installation</a> · <a href="#quick-start">Quick Start</a>
</p>

---

## Contents

**Getting started**

- [Install](#install): try it with Beonux, or build it. [Installation](#installation) puts it on a system.
- [Requirements](#requirements) lists the Linux and Qt dependencies.
- [Quick Start](#quick-start) launches a test session.

**The Beonux shell ecosystem**

- [The Beonux shell ecosystem](#the-beonux-shell-ecosystem) names every repository of Beonux and what it is for.
- [Repository Structure](#repository-structure) maps the code and design files.

**Desktop reference**

- [Capabilities at a glance](#capabilities-at-a-glance)
- [Ecosystem comparison](#ecosystem-comparison)
- [Benchmarks](#benchmarks)
- [Features](#features) · [See it in Action](#see-it-in-action) with a 4K tour and six 5K screenshots
- [Configuration](#configuration)
- [Examples](#examples)

**Operational**

- [When not to use Beonux shell](#when-not-to-use-beonux-shell)
- [Development](#development)
- [Security](#security)
- [Documentation](#documentation)
- [Stability guarantees](#stability-guarantees)
- [License](#license)

---

## Install

The easiest way to use this shell is Beonux itself, which has it from the first start. There is no release yet.

To build it on Linux, get the [requirements](#requirements) and run this as a regular user:

```sh
git clone --branch feat/v0.0.1 --recurse-submodules https://github.com/beonux/beonux-shell.git
cd beonux-shell
make fetch
make check
make build
```

The program is then `core/bin/dms`, with the interface inside. It keeps the name that Dux Shell gave it, so shortcuts and plugins go on working.

### Installation

[Quick Start](#quick-start) tries it without installing anything. To put it on the system, in place of Dux Shell:

```sh
sudo make install PREFIX=/usr/local
```

This installs the program, its manual page, completions, the service that starts it with the session, and two [polkit rules](assets/polkit/dev.duxlabs.shell.rules). `sudo make uninstall PREFIX=/usr/local` takes them out again, except the manual page. Your settings stay in both cases.

Making a package for a distribution? Read [docs/packaging.md](docs/packaging.md).

---

## Requirements

- Run a Linux Wayland session with [beonux-makiniri](https://github.com/beonux/beonux-makiniri), or with [niri](https://github.com/niri-wm/niri). Install the [Beonux fonts](https://github.com/beonux/beonux-fonts).
- Build with Git, Make, Python 3.10+, [Go 1.27.3+](core/go.mod), CMake, Ninja and the [pinned Qt runtime dependencies](https://github.com/duxlabs-dev/dux-qt-runtime/blob/f87837a7af6e4307d8e806c6887276d23563dd79/BUILD.md).
- Provide Qt 6.8+ with Quick Controls, SVG and Qt Test. Put `qmlformat` and `qmltestrunner` on your path.

Use `make build QTRUNTIME=1` to embed the pinned runtime or `make build QTRUNTIME=0` if the matching runtime is already installed.

---

## Quick Start

**On a Beonux desktop**, start with two windows. Press **Super + Return** for Terminal, then **Super + Alt + E** for Files. The new window opens beside the first. Use **Super + Alt + ←** and **Super + Alt + →** to move between them. Your terminal stays the size you left it. These shortcuts come from the [configuration of beonux-core](https://github.com/beonux/beonux-core/blob/feat/v0.0.1/mkosi.extra/usr/share/beonux/niri/config.kdl). On most PC keyboards, Super is the Windows key.

**Trying the shell from source?** Open a terminal in a test session of a window manager that it knows, such as beonux-makiniri, with no other shell running. From the checkout, run

```sh
./core/bin/dms run
```

Select **b** at the left of the bar to find an app. Choose a numbered workspace to switch tasks. Open **System Settings → Appearance** to try the light theme, Porcelain. Existing Dux profiles can override the initial layout.

---

## The Beonux shell ecosystem

The window manager, beonux-makiniri, arranges the windows. This repository draws the controls around them. A reviewed snapshot of [Dux Modular Shell](https://github.com/duxlabs-dev/dux-shell) provides the services behind those controls.

Start with the [Beonux website](https://beonux.com/) for a tour of the desktop, or read the [USB guide](https://github.com/beonux/beonux-core/blob/main/docs/LIVE-ISO.md) to try it on your computer.

| Component | Purpose | Use case |
| :--- | :--- | :--- |
| [beonux.github.io](https://github.com/beonux/beonux.github.io) | The website, beonux.com. | Discover |
| [beonux-wiki](https://github.com/beonux/beonux-wiki) | The handbook, from the first start to troubleshooting. | Discover |
| [beonux-typography](https://github.com/beonux/beonux-typography) | How Beonux uses type, as a website in English and French. | Discover |
| [beonux-core](https://github.com/beonux/beonux-core) | The system image, its installer and its image tests. | Install |
| [beonux-mac](https://github.com/beonux/beonux-mac) | A Mac app that puts Beonux beside macOS. In preparation. | Install |
| [beonux-iso](https://github.com/beonux/beonux-iso) | The earlier builder of a live USB key. Archived: beonux-core does this now. | Install |
| [beonux-calamares](https://github.com/beonux/beonux-calamares) | The earlier graphical installer. Archived: beonux-core does this now. | Install |
| [beonux-shell](https://github.com/beonux/beonux-shell) | The top bar, dock, launcher, control centre and lock screen. | Desktop |
| [beonux-makiniri](https://github.com/beonux/beonux-makiniri) | The window manager of Beonux, and a Mac app with the same layout. | Desktop |
| [beonux-settings](https://github.com/beonux/beonux-settings) | System Settings, one app for every setting. | Desktop |
| [beonux-ai](https://github.com/beonux/beonux-ai) | The offline assistant, off until you turn it on. | Desktop |
| [beonux-fonts](https://github.com/beonux/beonux-fonts) | Beonux Sans, its terminal cut, and fonts for other languages. | Desktop |
| [beonux-icons](https://github.com/beonux/beonux-icons) | The icons, for light and dark. | Desktop |
| [beonux-wallpapers](https://github.com/beonux/beonux-wallpapers) | The wallpapers, each for light and dark. | Desktop |
| [beonux-plymouth](https://github.com/beonux/beonux-plymouth) | The picture while the computer starts. | Desktop |
| [beonux-common](https://github.com/beonux/beonux-common) | The code that the Beonux apps share. In preparation. | Apps |
| [beonux-preview](https://github.com/beonux/beonux-preview) | Pictures and PDF files. In preparation. | Apps |
| [beonux-video](https://github.com/beonux/beonux-video) | Video Player. In preparation. | Apps |
| [beonux-music](https://github.com/beonux/beonux-music) | Audio Player. In preparation. | Apps |
| [beonux-terminal](https://github.com/beonux/beonux-terminal) | Terminal, for people who type commands. In preparation. | Apps |
| [beonux-calculator](https://github.com/beonux/beonux-calculator) | Calculator, with exact fractions, units and a list of sums. In preparation. | Apps |
| [beonux-calendar](https://github.com/beonux/beonux-calendar) | Calendar, kept in one file on the computer. In preparation. | Apps |
| [beonux-clock](https://github.com/beonux/beonux-clock) | Clock: world times, alarms, a stopwatch and timers. In preparation. | Apps |
| [beonux-qr](https://github.com/beonux/beonux-qr) | QR codes, as a Rust library. | System |
| [beonux-passkey](https://github.com/beonux/beonux-passkey) | Passkeys kept on the computer. In preparation. | System |
| [beonux-decisions](https://github.com/beonux/beonux-decisions) | The rules for updates and for going back, with their proofs. | System |
| [beonux-upgrade](https://github.com/beonux/beonux-upgrade) | Updates: look for one, try it, keep it or go back. | Maintenance |
| [beonux-recovery](https://github.com/beonux/beonux-recovery) | Tools that repair a computer that does not start. | Maintenance |
| [beonux-press](https://github.com/beonux/beonux-press) | Pictures, artwork and facts for reviewers. | Project |
| [beonux-inventory](https://github.com/beonux/beonux-inventory) | Search everything that Beonux is made of. | System |
| [beonux-i18n](https://github.com/beonux/beonux-i18n) | The words of every translation, their style rules and one check. | Project |
| [.github](https://github.com/beonux/.github) | The page of the organisation and the rules of the community. | Project |

For the whole desktop, start with the [USB guide](https://github.com/beonux/beonux-core/blob/main/docs/LIVE-ISO.md). The [system image](https://github.com/beonux/beonux-core/tree/main) supplies the CachyOS kernel and read-only system files. [Beonux Upgrade](https://github.com/beonux/beonux-upgrade/tree/main) provides diagnostics. Installing this shell on another distribution leaves its kernel and update system in place.

### Repository Structure

```text
beonux-shell/
├── quickshell/             Desktop interface
│   ├── Common/             Palettes, typography and settings
│   ├── Modules/            Bar, dock, launcher, control centre and settings
│   ├── Services/           Audio, notifications and desktop integration
│   └── Widgets/            Shared controls and launcher artwork
├── core/                   Go backend, command line and IPC
├── overlay/                Shared widget patch and symbol mappings
├── dms/                    Initial settings and session presets
├── theme/                  Design tokens and palette files
├── dux-qml-common/         Pinned shared widgets
├── dux-qt-runtime/         Pinned Qt runtime
├── scripts/                Assembly, capture and verification
├── tests/                  Shell and theme checks
└── docs/                   Manual, decisions, packaging and pictures
```

To change a panel, start in [Modules](quickshell/Modules/). To update a shared control, edit [the overlay](overlay/) and run `make beonux-shell`. The build replaces `build/shell/` on every run. See [Contributing](CONTRIBUTING.md) for the upstream review process.

---

## Capabilities at a glance

| Area | Capability | Status |
| :--- | :--- | :--- |
| Navigation | Numbered workspaces, app search and pinned apps | Included |
| Appearance | Dusk, Porcelain and separate wallpapers | Included |
| Accessibility | Increase contrast, reduce transparency and reduce motion | Independently selectable |
| Symbols | A drawing for every name in [symbols.json](overlay/symbols.json) | Beonux drawings, with no icon font |
| Device controls | Audio, Wi-Fi and Bluetooth | Depend on host services |

---

## Ecosystem comparison

These defaults apply to new profiles at the reviewed [upstream revision](upstream.lock).

| Project | Bar centre | Clock | Comfortable dock icon size |
| :--- | :---: | :---: | :---: |
| **Beonux shell** | Empty | Right | 44 px |
| Dux Modular Shell | Music, clock and weather | Centre | 42 px |

See [`docs/COMPARISON.md`](docs/COMPARISON.md) for the evidence and complete matrix.

---

## Benchmarks

The build assembles the interface from local sources. This measurement excludes downloads, native compilation and desktop startup.

| Scenario | Result | Environment |
| :--- | ---: | :--- |
| Median of five warm `make beonux-shell` runs | 3.110 s | Darwin 27.3.0, arm64, Python 3.12.16 |

See [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md) for methodology and full results.

---

## Features

### See it in Action

[Watch the 4K tour](https://cloudcdn.pro/beonux-shell/v1/images/demo-0.0.1.gif) to see the launcher, control centre and palette switch in sequence. Select any screenshot below to open its lossless **5120 × 2880** original.

#### Move between workspaces

The active workspace lights up beside the launcher. The clock and status indicators sit on the right, leaving the centre clear. Pin frequent apps to the dock at the bottom.

<a href="https://cloudcdn.pro/beonux-shell/v1/images/desktop-0.0.1.webp"><img src="https://cloudcdn.pro/beonux-shell/v1/images/desktop-1600-0.0.1.webp" alt="Dusk desktop with workspace one selected in the floating bar and four apps pinned to the dock" width="100%" /></a>

#### Find an app or change a setting

Type part of an app name in the launcher, then press Enter to open the selected result. Open the control centre to adjust volume, silence notifications or switch the desktop to light mode.

<p align="center">
  <a href="https://cloudcdn.pro/beonux-shell/v1/images/launcher-0.0.1.webp"><img src="https://cloudcdn.pro/beonux-shell/v1/images/launcher-0.0.1.webp" alt="Centred launcher with search above the list of applications" width="49%" /></a>
  <a href="https://cloudcdn.pro/beonux-shell/v1/images/control-0.0.1.webp"><img src="https://cloudcdn.pro/beonux-shell/v1/images/control-0.0.1.webp" alt="Control centre with audio sliders, connectivity tiles and Do not disturb" width="49%" /></a>
</p>

#### Choose Dusk or Porcelain

Select a palette with the keyboard or pointer. The three accessibility switches below the previews let you keep the colours you like while adjusting contrast, transparency and motion.

<p align="center">
  <a href="https://cloudcdn.pro/beonux-shell/v1/images/appearance-0.0.1.webp"><img src="https://cloudcdn.pro/beonux-shell/v1/images/appearance-0.0.1.webp" alt="Dusk selected above the three accessibility switches" width="49%" /></a>
  <a href="https://cloudcdn.pro/beonux-shell/v1/images/porcelain-0.0.1.webp"><img src="https://cloudcdn.pro/beonux-shell/v1/images/porcelain-0.0.1.webp" alt="Appearance settings with the light Porcelain palette selected" width="49%" /></a>
</p>

The supplied profile pairs each palette with its own wallpaper. The bar, workspace selection and pinned apps stay in place when you switch.

<a href="https://cloudcdn.pro/beonux-shell/v1/images/light-0.0.1.webp"><img src="https://cloudcdn.pro/beonux-shell/v1/images/light-0.0.1.webp" alt="Porcelain desktop with a cream wallpaper, light bar and floating dock" width="100%" /></a>

[Capture notes](docs/DEMO.md) describe the isolated Linux session, sample apps and unavailable hardware.

---

## Configuration

| Setting | Where to change it |
| :--- | :--- |
| Bar, dock and launcher | [System Settings](https://github.com/beonux/beonux-settings) or `$XDG_CONFIG_HOME/dms/settings.json` |
| Active mode, wallpaper and pins | `$XDG_STATE_HOME/dms/session.json` |
| Shell directory for a packaged image | Set `DMS_SHELL_DIR` to the folder, on the service |

The default roots are `~/.config` and `~/.local/state`. Seed [the optional presets](dms/) only on new profiles. Image builders can install [theme files](theme/) under `/usr/share/beonux/theme` and use the [service override](systemd/dms.service.d/). Remove the directory override and restart the service to use the embedded UI again.

---

## Examples

With the shell running, try these commands individually from another terminal. A shortcut of the window manager can call them too, with the full path of the program.

```sh
./core/bin/dms ipc call launcher open
./core/bin/dms ipc call launcher close
./core/bin/dms ipc call control-center toggle
./core/bin/dms ipc call control-center hide
./core/bin/dms ipc call settings openWith theme
./core/bin/dms ipc call theme light
./core/bin/dms ipc call theme dark
```

---

## When not to use Beonux shell

This preview needs a matching runtime and a Wayland compositor. Avoid replacing a distribution shell or relying on this build for login and locking until you complete the [session checks](DEVELOPMENT.md) on your target image.

---

## Development

```bash
make fetch
make test
make fuzz
```

Change the interface under `quickshell/`, the shared controls in [the overlay](overlay/shell.patch), and the program under `core/`. `build/shell` is made anew each time. [DEVELOPMENT.md](DEVELOPMENT.md) lists every check of CI with its command, and [CONTRIBUTING.md](CONTRIBUTING.md) says how to bring in a new Dux Shell or send a repair back to it.

---

## Security

The shell locks the screen, shows messages and keeps the clipboard. The [threat model](docs/THREAT_MODEL.md) says what it protects, from whom, and what it does not. Found a gap? [SECURITY.md](SECURITY.md) says how to report it in private.

---

## Documentation

- Use it: [the manual](docs/manual/README.md), [when something is wrong](docs/RUNBOOK.md), [coming from another version](docs/MIGRATION.md)
- Change it: [how it is built](docs/ARCHITECTURE.md), [the decisions](docs/adr/README.md), [development](DEVELOPMENT.md)
- Package it: [packaging](docs/packaging.md), [dependencies](docs/DEPENDENCIES.md)
- [Changelog](CHANGELOG.MD), [the README of Dux Shell](UPSTREAM.md) and the [standards](https://github.com/sebastienrousseau/standards) we follow

---

## Stability guarantees

Version 0.0.1 is a preview. Settings, IPC targets and toolchain requirements may change before 1.0. The lock files identify the source revisions reviewed for this build. Back up existing settings before testing an upgrade.

---

## License

[REUSE.toml](REUSE.toml) names the authors and the licence of every file. In short:

- What comes from Dux Shell, and our changes to those files: [MIT](LICENSE), by Avenge Media LLC.
- What we wrote ourselves: [Apache-2.0](LICENSE-APACHE) or [MIT](LICENSE-MIT), as you prefer.
- The finished program holds the library `go-udev`, so as a whole it is under the GPL-3.0.
- A few sounds and symbols have licences of their own.
- The symbols and the mark of Beonux follow the [licence of beonux-icons](https://github.com/beonux/beonux-icons/blob/main/LICENSE).
