#!/bin/sh
# SPDX-License-Identifier: Apache-2.0 OR MIT
# Run in a disposable niri session, starting with closed panels in Dusk.
set -eu
out=${DEMO_DIR:-build/demo}
ipc() { "${DMS_BIN:-./core/bin/dms}" ipc call "$@"; }
capture() {
    # Let the previous screenshot notification expire before the next view.
    sleep "${DEMO_DELAY:-12}"
    frame="$tmp/$1.png"
    niri msg action screenshot-screen --path "$frame" --show-pointer false
    # niri returns before its PNG encoder finishes writing the file.
    for _ in $(seq 1 100); do
        if [ -s "$frame" ] && tail -c 12 "$frame" | grep -aq IEND; then
            mv "$frame" "$out/$1.png"
            return
        fi
        sleep 0.2
    done
    echo "Timed out saving $frame" >&2
    exit 1
}
command -v niri >/dev/null
mkdir -p "$out"
if [ "$(ipc theme getMode)" != dark ]; then
    echo 'Select Dusk before recording.' >&2
    exit 1
fi
tmp=$(mktemp -d "$(cd "$out" && pwd)/.capture.XXXXXXXX")
trap 'rm -rf "$tmp"; ipc launcher close; ipc control-center hide; ipc settings close; ipc theme dark' EXIT
capture desktop
ipc launcher open
capture launcher
ipc launcher close
ipc control-center toggle
capture control
ipc control-center hide
ipc settings openWith theme
capture appearance
ipc theme light
capture porcelain
ipc settings close
capture light
