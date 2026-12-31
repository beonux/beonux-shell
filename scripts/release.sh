#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0

# Write the files of a release into dist/. It sends nothing anywhere: release.yml does that, and only for a signed tag.
#
#   scripts/release.sh source     everything that the build needs, so that it works without a network
#   scripts/release.sh program    what `make install` puts on a computer, for this processor
#   scripts/release.sh sums       the checksums, and the recipe for Arch with the right one
#   scripts/release.sh notes      prints the text beside the files; behind it the file with what GitHub says about the
#                                 merged changes, or nothing for a trial
#
# The same commit gives the same archives: names, owners and times in them are fixed.
set -euo pipefail

name=beonux-shell
cd "$(dirname "$0")/.."
version=$(cat quickshell/VERSION)
SOURCE_DATE_EPOCH=$(git log -1 --format=%ct)
export SOURCE_DATE_EPOCH
mkdir -p dist

pack() { # ARCHIVE FOLDER ENTRY
    tar --sort=name --owner=0 --group=0 --numeric-owner --mtime="@$SOURCE_DATE_EPOCH" -C "$2" -cf - "$3" | gzip -n -9 > "dist/$1"
}

case ${1:-} in
source)
    work=$(mktemp -d)
    trap 'rm -rf "$work"' EXIT
    tree=$work/$name-$version
    mkdir "$tree"
    # The commit, the two submodules at the commits that it names, and the libraries of the program.
    git archive HEAD | tar -x -C "$tree"
    for module in dux-qml-common dux-qt-runtime; do
        test "$(git -C "$module" rev-parse HEAD)" = "$(git rev-parse "HEAD:$module")"
        git -C "$module" archive HEAD | tar -x -C "$tree/$module"
    done
    (cd "$tree/core" && GOWORK=off go mod vendor)
    git rev-parse HEAD > "$tree/COMMIT"
    pack "$name-$version.tar.gz" "$work" "$name-$version"
    python3 scripts/sbom.py --libraries --output "dist/$name-$version.spdx.json"
    python3 -I scripts/cyclonedx.py "$name" "$version" < "dist/$name-$version.spdx.json" > "dist/$name-$version.cdx.json"
    ;;
program)
    stage=$(mktemp -d)
    trap 'rm -rf "$stage"' EXIT
    tree=$name-$version-$(uname -m)-linux
    scripts/package.sh "$stage/$tree" "$(git rev-parse --short=8 HEAD)"
    pack "$tree.tar.gz" "$stage" "$tree"
    ;;
sums)
    sum=$(sha256sum "dist/$name-$version.tar.gz" | cut -d' ' -f1)
    sed "s|^sha256sums=.*|sha256sums=('$sum')|" pkg/arch/PKGBUILD > dist/PKGBUILD
    (cd dist && rm -f SHA256SUMS && sha256sum -- * > SHA256SUMS && sha256sum --quiet -c SHA256SUMS)
    cat dist/SHA256SUMS
    ;;
notes)
    python3 -I scripts/release_text.py "$version" "${@:2}"
    ;;
*)
    echo "release.sh: source, program, sums or notes" >&2
    exit 2
    ;;
esac
