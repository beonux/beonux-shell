#!/bin/sh
# SPDX-License-Identifier: Apache-2.0 OR MIT
set -eu
views="desktop launcher control appearance porcelain light"
for view in $views; do
    frame="$1/$view.png"
    test -s "$frame" || { echo "Missing $frame. Run make capture-demo first." >&2; exit 1; }
    if [ "$(magick identify -ping -format '%wx%h' "$frame")" != 5120x2880 ]; then
        echo "$frame must be a native 5120x2880 capture." >&2
        exit 1
    fi
done

# Quantise separately so each panel has its own 256-colour palette.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for view in $views; do
    magick "$1/$view.png" -strip -define webp:lossless=true "$tmp/$view-0.0.1.webp"
    magick "$1/$view.png" -filter Lanczos -resize 3840x2160 -strip \
        +dither -colors 256 "$tmp/$view.gif"
done
magick -delay 260 "$tmp/desktop.gif" "$tmp/launcher.gif" "$tmp/control.gif" \
    -delay 360 "$tmp/appearance.gif" "$tmp/porcelain.gif" -delay 260 "$tmp/light.gif" \
    -loop 0 "$tmp/demo.gif"
mkdir -p docs/images
mv "$tmp"/*.webp docs/images/
mv "$tmp/demo.gif" .github/demo.gif
