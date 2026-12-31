#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
# Install into an empty folder, as a package does, and see that every file is there and that nothing went anywhere else.
# Then take it out again: every file of ours goes, and a file of somebody else beside them stays.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
stage=$(mktemp -d)
home=$(mktemp -d)
HOME="$home" SUDO_USER='' make --no-print-directory install DESTDIR="$stage" PREFIX=/usr
for file in bin/dms lib/systemd/user/dms.service share/man/man1/dms.1 share/bash-completion/completions/dms \
    share/zsh/site-functions/_dms share/fish/vendor_completions.d/dms.fish share/applications/dms-open.desktop \
    share/icons/hicolor/scalable/apps/dev.duxlabs.shell.svg share/polkit-1/rules.d/dev.duxlabs.shell.rules; do
    test -s "$stage/usr/$file" || { echo "not installed: /usr/$file" >&2; exit 1; }
done
grep -q '^ExecStart=/usr/bin/dms ' "$stage/usr/lib/systemd/user/dms.service"
found=$(find "$home" -type f)
[[ -z "$found" ]] || { echo "written into the home of whoever builds: $found" >&2; exit 1; }
for file in share/man/man1/other.1 share/quickshell/dms/other.qml bin/other; do
    install -D -m 644 /dev/null "$stage/usr/$file"
done
HOME="$home" SUDO_USER='' make --no-print-directory uninstall DESTDIR="$stage" PREFIX=/usr
found=$(cd "$stage/usr" && find . -type f | LC_ALL=C sort | tr '\n' ' ')
[[ "$found" == './bin/other ./share/man/man1/other.1 ./share/quickshell/dms/other.qml ' ]] ||
    { echo "only the three files of somebody else should be left, not: $found" >&2; exit 1; }
echo "Installed into $stage and taken out again. Nothing else was touched."
