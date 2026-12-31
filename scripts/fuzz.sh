#!/bin/sh
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
# Runs every fuzz test of the Go program, each for some seconds: scripts/fuzz.sh [SECONDS]
# What breaks one is written below its testdata/fuzz. Commit it with the repair: from then on "go test" repeats it.
set -eu
seconds=${1:-20}
cd "$(dirname "$0")/../core"
tests=$(git grep --untracked -oE '^func Fuzz[A-Za-z0-9_]+' -- '*_test.go' | sed 's|/[^/]*:func | |')
test -n "$tests"
echo "$tests" | while read -r folder name; do
    echo "== $name in $folder"
    go test -run '^$' -fuzz "^$name\$" -fuzztime "${seconds}s" -parallel "${FUZZ_WORKERS:-2}" "./$folder" </dev/null
done
