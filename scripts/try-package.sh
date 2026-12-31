#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
#
# Put the files of a release on a system, ask the program, and take them away again. It changes the system, so it runs as
# root in a container of Arch Linux on GitHub. No window opens here: that is tried in the image of Beonux.
#
#   scripts/try-package.sh arch FOLDER VERSION      build the package without a network, install it, take it away
#   scripts/try-package.sh archive FOLDER VERSION   unpack the finished program on any other Linux
set -euo pipefail

how=$1 from=$(cd "$2" && pwd) version=$3
name=beonux-shell
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
chmod 755 "$work"

# The program refuses to be root. As root we ask as a user without rights; another system starts without rights at once.
as_nobody() {
    if [[ $(id -u) == 0 ]]; then
        runuser -u nobody -- env HOME=/tmp "$@"
    else
        env HOME=/tmp "$@"
    fi
}

must() { # WHAT CONDITION...
    local what=$1
    shift
    "$@" && return
    echo "try-package.sh: $what" >&2
    exit 1
}

ask() { # ROOT
    local said
    said=$(as_nobody "$1/usr/bin/dms" version)
    must "the program says '$said'" test "$said" = "dms v$version"
    as_nobody "$1/usr/bin/dms" help > "$work/help"
    must "no help" test -s "$work/help"
    must "no manual page" test -s "$1/usr/share/man/man1/dms.1" -o -s "$1/usr/share/man/man1/dms.1.gz"
    must "no licence" test -s "$1/usr/share/licenses/$name/GPL-2.0-only.txt"
}

case $how in
arch)
    cp "$from/PKGBUILD" "$from/$name-$version.tar.gz" "$work"
    depends=() makedepends=()
    # shellcheck source=/dev/null
    . "$work/PKGBUILD"
    pacman -Syu --needed --noconfirm "${depends[@]}" "${makedepends[@]}" > /dev/null
    # makepkg refuses to be root.
    chown -R nobody "$work"
    (cd "$work" && runuser -u nobody -- env HOME="$work" makepkg)
    # The container leaves manual pages out, and a person does not.
    sed '/^NoExtract/d' /etc/pacman.conf > "$work/pacman.conf"
    pacman --config "$work/pacman.conf" -U --noconfirm "$work/$name-$version"-*.pkg.tar.*
    ask ""
    pacman -Qkk "$name"
    pacman -Rn --noconfirm "$name"
    if command -v dms; then
        echo "try-package.sh: the package left something behind" >&2
        exit 1
    fi
    ;;
archive)
    tree=$name-$version-$(uname -m)-linux
    tar -xzf "$from/$tree.tar.gz" -C "$work"
    ask "$work/$tree"
    ;;
esac
echo "$(sed -n 's/^PRETTY_NAME=//p' /etc/os-release): $name $version answers"
