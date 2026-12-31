#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
# Install into an empty folder, as a package does, and see that every file is there and that nothing went anywhere else.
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
HOME="$home" SUDO_USER='' make --no-print-directory uninstall DESTDIR="$stage" PREFIX=/usr
# The manual page stays, and make uninstall says so.
found=$(find "$stage" -type f ! -path "$stage/usr/share/man/man1/dms.1")
[[ -z "$found" ]] || { echo "left behind: $found" >&2; exit 1; }
echo "Installed into $stage and taken out again. Nothing else was touched."
