#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0

# Build the shell and put it into a folder, as a package has it: scripts/package.sh FOLDER [COMMIT]
# The runtime of Qt is not inside: a package asks for dux-qt-runtime, and a home-made build has `make install`.
set -euo pipefail

into=$1 commit=${2:-unknown}
mkdir -p "$into"
into=$(cd "$into" && pwd)
cd "$(dirname "$0")/.."
version=$(cat quickshell/VERSION)
when=$(date -u -d "@${SOURCE_DATE_EPOCH:-0}" '+%Y-%m-%d_%H:%M:%S')
# No folder of the computer that builds stays in the program.
make --no-print-directory -C core build-distro QTRUNTIME=0 GO='env GOFLAGS=-trimpath go' \
    VERSION="$version" COMMIT="$commit" BUILD_TIME="$when"
make --no-print-directory install DESTDIR="$into" PREFIX=/usr
texts=$into/usr/share/licenses/beonux-shell
install -Dm644 -t "$texts" LICENSES/*.txt REUSE.toml
# Most libraries of Go ask that their licence goes along with the program.
python3 -I scripts/go_libraries.py > "$texts/libraries.txt"
install -m644 core/pkg/ipp/CREDITS.MD "$texts/CREDITS-ipp.md"
install -m644 quickshell/assets/sounds/freedesktop/CREDITS "$texts/CREDITS-sounds"
