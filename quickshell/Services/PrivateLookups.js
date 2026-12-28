.pragma library

// SPDX-License-Identifier: MIT OR Apache-2.0
// Says "blocked" when private lookups are on, the company that is asked can be reached, and it still answers
// no question. Without the second part a line that is down would be blamed on the network's rules.
const TRIAL = `test -e /etc/systemd/resolved.conf.d/20-beonux-private.conf || exit 0
for try in 1 2; do
    timeout 5 resolvectl query --cache=no --legend=no cloudflare-dns.com >/dev/null 2>&1 && exit 0
done
timeout 5 bash -c ': </dev/tcp/1.1.1.1/443' 2>/dev/null && echo blocked`;
