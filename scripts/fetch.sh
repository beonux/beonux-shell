#!/bin/sh
# SPDX-License-Identifier: Apache-2.0 OR MIT
set -eu
mkdir -p build
dir=build/icons
rev=$(cat icons.lock)
case "$rev" in *[!0-9a-f]*|'') exit 2 ;; esac
test "${#rev}" = 40
if ! test -d "$dir/.git"; then
    git init -q "$dir"
    git -C "$dir" remote add origin https://github.com/sebastienrousseau/beonux-icons.git
fi
test -z "$(git -C "$dir" status --porcelain)"
if ! git -C "$dir" cat-file -e "$rev^{commit}" 2>/dev/null; then
    git -C "$dir" fetch --depth=1 --filter=blob:none origin "$rev"
fi
git -C "$dir" sparse-checkout set themes/beonux/symbolic themes/beonux/16/places
git -C "$dir" checkout -q --detach "$rev"
