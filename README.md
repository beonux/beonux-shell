# beonux shell

[![Shell checks](https://github.com/sebastienrousseau/beonux-shell/actions/workflows/ci.yml/badge.svg)](https://github.com/sebastienrousseau/beonux-shell/actions/workflows/ci.yml)
[0.0.2](CHANGELOG.MD) · [Security](SECURITY.md) · [Licence](#license)

A desktop shell for niri with Dusk and Porcelain finishes, built from a reviewed revision of [Dux Modular Shell](https://github.com/duxlabs-dev/dux-shell).

[Install](#install) · [Requirements](#requirements) · [Quick start](#quick-start) · [Configuration](#configuration) · [Development](#development) · [Verification](DEVELOPMENT.md)

## Install

From the repository root, fetch sources and build as an unprivileged user.

```sh
make fetch
make check
make build
```

The Linux build embeds the UI in `core/bin/dms`. See [building from source](CONTRIBUTING.md) for Go and runtime dependencies. Install the complete [beonux icon themes](https://github.com/sebastienrousseau/beonux-icons) into `/usr/share/icons` from the revision in `icons.lock`. The sparse checkout used for validation contains only part of the theme.

## Requirements

* Build with Git, Make, Python 3.10+ and Qt 6.8+ including qmlformat, qmltestrunner, Qt Quick Controls and Qt Test.
* Run on Linux with niri, Dux and its matching dux-qt-runtime from `upstream.lock`, Qt SVG, Qt5Compat GraphicalEffects for Qt 6, Inter, Inter Display and JetBrains Mono. The current lock tracks the 2.3 beta line. Use a complete Git checkout with submodules.

## Quick start

In a disposable niri session with no other shell running, use the built directory directly.

```sh
./core/bin/dms run
```

For an image that ships the assembled `build/shell` separately, set `DMS_SHELL_DIR=/usr/share/beonux/shell` on the Dux service. Remove the override and restart the service to return to the packaged UI. User settings persist across both UIs.

## Features

* A floating bar with numbered workspaces and a quiet centre, a 44 px dock icon size and rounded control tiles.
* A keyboard-accessible appearance picker with Dusk and Porcelain previews, stronger contrast, reduced transparency and reduced motion.
* Shared type, semantic colours and glass recipes for launchers, popouts and status surfaces. The shell resolves 107 glyph names through beonux Symbols and keeps the original glyph when a mapping or file is missing.

## Configuration

Appearance settings use the existing light-mode switch and schedule. The two fixed palettes replace the stock palette browser. Editing `quickshell/Common/Beonux.js` and rebuilding changes palette values and accessibility defaults. Existing profiles take precedence over bar, dock, font and icon defaults. Validate a fresh profile separately from upgrades.

## When not to use beonux shell

This preview needs a matching runtime. Do not install it over an older distribution shell or rely on it for login and screen locking until the [session checks](DEVELOPMENT.md) pass on the target image.

## Development

Run `make latest` to compare both lock files to GitHub. See [Contributing](CONTRIBUTING.md) for updating the locks, reviewing upstream changes and sending fixes back. The original backend reference is in [UPSTREAM.md](UPSTREAM.md).

## Security

[Report vulnerabilities privately](SECURITY.md). The build executes the pinned upstream settings indexer. Review changes to it, the submodules and the overlay before accepting a new revision. The build never writes to a live desktop profile.

## Documentation

* [Design guidelines 0.0.4](https://cloudcdn.pro/beonux-icons/v1/documents/beonux-design-guidelines-0.0.4.pdf)
* [Build workbook 0.0.2](https://cloudcdn.pro/beonux-icons/v1/documents/beonux-build-workbook-0.0.2.pdf)
* [Repository standards](https://github.com/sebastienrousseau/standards)

## License

Original overlay code is available under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE). Dux retains its [MIT licence](LICENSE) and the shared components retain their own notices. Icons and trademarks remain subject to the [beonux icon licence](https://github.com/sebastienrousseau/beonux-icons/blob/main/LICENSE).
