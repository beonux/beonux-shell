#!/bin/sh
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
# Runs every fuzz test of the Go program, each for some seconds: scripts/fuzz.sh [SECONDS]
# What breaks one is written below its testdata/fuzz. Commit it with the repair: from then on "go test" repeats it.
set -eu
seconds=${1:-20}
cd "$(dirname "$0")/../core"
ran=0
for file in $(git ls-files --cached --others --exclude-standard '*_test.go'); do
    for name in $(sed -n 's/^func \(Fuzz[A-Za-z0-9_]*\)(.*/\1/p' "$file"); do
        echo "== $name in $(dirname "$file")"
        go test -run '^$' -fuzz "^$name\$" -fuzztime "${seconds}s" -parallel "${FUZZ_WORKERS:-2}" "./$(dirname "$file")"
        ran=$((ran + 1))
    done
done
echo "$ran fuzz tests, $seconds seconds each"
test "$ran" -gt 0
