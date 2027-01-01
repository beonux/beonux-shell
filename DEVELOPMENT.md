# Change the shell

How to set up a computer, run every check that CI runs, and try what you changed. [ARCHITECTURE.md](docs/ARCHITECTURE.md) says how the parts fit together, [CONTRIBUTING.md](CONTRIBUTING.md) how a change gets in.

## Set up

You need Git, `make`, Python 3.12, Node.js, the Go version of [core/go.mod](core/go.mod), and Qt 6.8 or later with `qmlformat` and `qmltestrunner`. Then:

```sh
git clone --recurse-submodules https://github.com/beonux/beonux-shell.git
cd beonux-shell
make fetch
make test
```

`make test` builds the interface and runs what needs no screen. It works on Linux and macOS. The whole program builds on Linux only, with `make build`.

On macOS the checks need the GNU tools `find` and `sed` ahead of the system's own in `PATH`, and `LC_ALL=C`.

## What CI runs, and how you run it

| Check on GitHub | On your computer |
| :--- | :--- |
| Shell: interface, tests, coverage of the scripts | `make fetch verify-upstream test bench coverage` |
| Shell: newest Dux Shell and beonux-icons | `make latest` |
| Shell: links, README and the reasons for each library | `make check-docs` |
| QML tests | `make test-qml` |
| Go CI: tests, builds, installation | `cd core && go test -race ./...`, then `make build check-install` |
| Go CI: no Go function of ours gets harder to read, and the tests reach as much as before | `make verify-upstream go-gates`, on Linux |
| Go CI: FreeBSD | `cd core && GOOS=freebsd CGO_ENABLED=0 go build ./...` with the `GOFLAGS` of the workflow |
| Fuzzing | `make fuzz SECONDS_EACH=20` |
| Pre-commit: format, shellcheck, golangci-lint, index of settings | `make hooks`, which `make check` runs too. It needs prek |
| Release: the files of a release, tried on Arch, Debian and Fedora | `scripts/release.sh source`, `program` and `sums`, then `scripts/try-package.sh` in a container |
| Dev container: built from nothing, then `make fetch check build` in it | `docker build .devcontainer`, or your editor |
| Python lint | `ruff check .` |
| No Python or Rust function gets harder to read | `python3 -I scripts/complexity_check.py` |
| French | `beonux-i18n check` with the two files that [ci.yml](.github/workflows/ci.yml) names |
| Lean 4 | `make lean` |
| Known faults | `cd core && go run golang.org/x/vuln/cmd/govulncheck@v1.11.0 ./...` |
| CodeQL (Go, JavaScript, Python, workflows) and Scorecard | on GitHub only |

## Fuzzing

`scripts/fuzz.sh` finds every Go function that begins with `Fuzz` and feeds it made-up data. These tests stand beside the code that reads what we do not write ourselves: answers of printers, names of networks, colour profiles, icon themes, what an app copied, lists of plugins, key layouts and messages of the kernel.

Go brings its own fuzzer, so nothing has to be added for it. ClusterFuzzLite would need one more library in the program for the same tests. When a test breaks, Go writes the input below `testdata/fuzz` beside it. Commit that file with the repair: from then on `go test` repeats it.

## Try it on a screen

Tests do not see a glow that is cut off or a word that is too long. Look at each change in a session of its own: `make run` starts the shell from `build/shell`, in a window manager that it knows and with no other shell running.

Look at it in light and in dark, at 100 % and 200 %, on a narrow and a wide screen, with the keyboard alone and with a finger. The images of [beonux-core](https://github.com/beonux/beonux-core) then try it as a whole: signing in, locking, two screens, a shared screen.

## Text

Every text goes through `I18n.tr`. After a new one, run `python3 quickshell/translations/extract_translations.py` and add the French to `quickshell/translations/poexports/fr.json`.
