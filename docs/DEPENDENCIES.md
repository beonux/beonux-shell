# What the shell takes from others

Each library, action and tool that we ask for ourselves, with the reason for it. `scripts/check_dependencies.py` fails when one is missing here, when one stands here that has left, and when the number grows. A new one needs the owner's yes by name.

`dependency-baseline.json` holds the numbers. They count what comes along too, so they are higher than the lines below.

## What `dms` is built with

| Library | What we need it for |
| :--- | :--- |
| `github.com/BurntSushi/toml` | Reads the window rules of the window managers that write TOML |
| `github.com/Wifx/gonetworkmanager/v2` | Speaks to NetworkManager: networks, passwords, VPN |
| `github.com/alecthomas/chroma/v2` | Colours program text in Notepad and in copied text |
| `github.com/charmbracelet/lipgloss` | Colours and columns of `dms doctor` in a terminal |
| `github.com/dlclark/regexp2/v2` | Rules of `chroma` for languages that Go's own search patterns cannot express |
| `github.com/duxlabs-dev/dux-go` | The socket, folders and safe writing of files. By the authors of Dux Shell |
| `github.com/duxlabs-dev/dux-gop` | Processor, memory, disks and programs for the task list. By the same authors |
| `github.com/duxlabs-dev/dux-icons` | Finds the symbol of an app. By the same authors |
| `github.com/fsnotify/fsnotify` | Hears when a file changes, so nothing has to look again and again |
| `github.com/go-git/go-git/v6` | Fetches plugins and themes, without Git on the computer |
| `github.com/godbus/dbus/v5` | Speaks to the services of the system |
| `github.com/holoplot/go-evdev` | Hears the state of Caps Lock |
| `github.com/kevinburke/ssh_config` | Finds the key for a plugin that is fetched by SSH |
| `github.com/klauspost/compress` | Unpacks symbols, and writes pictures of the screen faster than the standard library |
| `github.com/lucasb-eyer/go-colorful` | Makes the 16 colours of a terminal from those of the theme |
| `github.com/mattn/go-isatty` | Knows whether a QR code goes to a terminal or into a file |
| `github.com/sblinch/kdl-go` | Reads shortcuts and window rules in KDL, the form that beonux-makiniri uses |
| `github.com/spf13/afero` | A made-up disk for the tests of what reads and writes system files |
| `github.com/spf13/cobra` | Commands, their help, the manual page and completions |
| `github.com/spf13/pflag` | Options of these commands |
| `github.com/srwiley/oksvg` | Draws the symbol of an app to find its main colour |
| `github.com/srwiley/rasterx` | The drawing part of `oksvg` |
| `github.com/stretchr/testify` | Comparisons in tests. Not in the program |
| `github.com/yuin/goldmark` | Shows Markdown in Notepad |
| `go.etcd.io/bbolt` | Keeps the clipboard and the time spent in apps, in one file each |
| `golang.org/x/crypto` | Checks the key of a server when a plugin is fetched by SSH |
| `golang.org/x/image` | Reads BMP, TIFF and WebP, scales pictures, draws letters |
| `golang.org/x/sys` | Calls of the kernel that the standard library does not have |
| `golang.org/x/text` | Capital letters in the questions of a VPN |
| `gopkg.in/yaml.v3` | Reads the shortcuts of Miracle, which writes YAML |

## What CI uses

| Action or tool | What we need it for |
| :--- | :--- |
| `actions/checkout` | Fetches the repository |
| `actions/setup-go` | Installs the Go version of `core/go.mod` |
| `actions/cache` | Keeps the Flatpak runtime that one test needs |
| `actions/upload-artifact` | Keeps the input that broke a fuzz test, and the files of a release |
| `actions/attest-build-provenance` | States who built the files of a release. The owner approved it by name on 2026-12-30 |
| `cachix/install-nix-action` | Tries the Nix package when it changes |
| `github/codeql-action/analyze` | Looks for unsafe code |
| `github/codeql-action/init` | The same |
| `github/codeql-action/upload-sarif` | Hands the result of Scorecard to GitHub |
| `j178/prek-action` | Runs the checks of `.pre-commit-config.yaml` |
| `leanprover/lean-action` | Checks the proofs |
| `ossf/scorecard-action` | Rates how the repository is protected |
| `ruff` | Looks for faults in our Python |

## Not in a list

- **Dux Shell**, the source of most files here, at the revision in `upstream.lock`.
- **dux-qml-common** and **dux-qt-runtime**, two submodules by the same authors: the shared controls, and Qt with what the interface needs.
- **beonux-icons**, ours, at the revision in `icons.lock`.
- **qrc**, ours, from [beonux-qr](https://github.com/beonux/beonux-qr): the program draws the code of a Wi-Fi network and of copied text. It reads the text on standard input, so no other program sees it.
- **rust-code-analysis-cli** measures how hard a function is to read, and **govulncheck** looks for known faults. CI installs both at a fixed version.
- **Xvfb**, a screen without a monitor, lets Qt load every file of the shell in a test. It and Quickshell come from Arch Linux.
- The hooks of **pre-commit-hooks**, at the version in `.pre-commit-config.yaml`.

## What left

The Go library for QR codes, on 2027-01-01, and five more with it. `qrc` does its work.

The installer of Dux Shell, on 2026-12-31. It would have installed Dux Shell and not this one. Seven libraries went with it.
