# For those who package the shell

This page is for the maintainers of a distribution. There is no release yet, and only [beonux-core](https://github.com/beonux/beonux-core/blob/main/packages/beonux-shell/PKGBUILD) packages this shell.

[`pkg/arch/PKGBUILD`](../pkg/arch/PKGBUILD) builds a package without a network. On GitHub each change of it is built, installed and removed in Arch Linux, and the finished program answers in Debian and Fedora. A window was seen only on Beonux.

**Why no recipe for Debian and Fedora.** The shell runs in `dux-qt-runtime`, which is in the archive of neither (looked up on 2026-12-31). A package there would install and never start. So a release has the finished program for both processors, which is asked for its version, help, manual page and licences in containers of both. When a distribution has the runtime, `scripts/package.sh` is all that its recipe has to call.

The folder `distro/` came with Dux Shell and builds *its* packages, not these. We keep it unchanged so that its changes still apply.

## Licences

`REUSE.toml` names the people and the licence of each file, and `reuse lint` passes. Most of it is MIT, by the authors of Dux Shell. Look at these:

| What | Licence | Can be left out |
| :--- | :--- | :--- |
| The 62 Go libraries inside `dms` | MIT, BSD, Apache-2.0, and FTL or GPL-2.0-or-later for FreeType | no |
| Four sounds of the freedesktop theme | CC-BY-SA, GPL-2.0-or-later and GPL-2.0-only | yes, the shell is silent then |
| Two sounds of Harmony 2, one symbol | CC-BY-SA-4.0 | yes |
| Beonux Sans | OFL-1.1 | yes, with the package beonux-fonts |

The mark of Beonux is not free to use: see [TRADEMARK.md of beonux-icons](https://github.com/beonux/beonux-icons/blob/main/TRADEMARK.md). A shell that you changed needs a name and a mark of its own.

## What it needs

- To build: Go in the version of [core/go.mod](../core/go.mod), Python 3.10 or later, `make`, Git, and the two submodules.
- To run: `dux-qt-runtime`, which has Quickshell inside, with Qt 6.8 or later, PipeWire, and a window manager that it knows. Beonux uses [beonux-makiniri](https://github.com/beonux/beonux-makiniri).

- For the symbols: [beonux-icons](https://github.com/beonux/beonux-icons) at `/usr/share/icons/beonux`. Without them the buttons keep their names for a screen reader and show no picture.

## Build and install

A release has one source archive with the submodules and all libraries in it, so nothing is fetched:

```sh
tar xf beonux-shell-VERSION.tar.gz
cd beonux-shell-VERSION
scripts/package.sh "$PWD/package"
```

`scripts/release.sh source` makes the same archive from Git, with the same bytes. From a clone:

```sh
make fetch
make beonux-shell
make -C core SHELL_SRC=../build/shell VERSION=0.0.1 build-distro
make install DESTDIR="$PWD/package" PREFIX=/usr
```

`make fetch` is the only step that uses the network, together with `go mod download`. `make check-install` installs into an empty folder, looks at each file and takes them out again. CI does the same on each change.

| File | What it is |
| :--- | :--- |
| `PREFIX/bin/dms` | the program, with the interface inside |
| `PREFIX/lib/systemd/user/dms.service` | starts it with the session |
| `PREFIX/share/man/man1/dms.1` | the manual page, made from the program's own help |
| `PREFIX/share/{bash-completion,zsh,fish}` | completions |
| `PREFIX/share/applications`, `PREFIX/share/icons` | entries for the launcher, and a symbol |
| `PREFIX/share/polkit-1/rules.d/dev.duxlabs.shell.rules` | what the shell may ask for without a password. Read it before you ship it |

The program keeps the name `dms`, so that the shortcuts and plugins of Dux Shell go on working. It cannot stand beside Dux Shell on one computer: both are `dms`, so declare a conflict.

## Check what you got

[VERIFYING.md](VERIFYING.md) says how to check the signature and the checksums.

## Problems

Report a fault of the package to your distribution, and one of the shell to [the issues](https://github.com/beonux/beonux-shell/issues). [SECURITY.md](../SECURITY.md) says how to report a vulnerability.
