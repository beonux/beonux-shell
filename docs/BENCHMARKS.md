# Shell assembly time

The measurement covers the work after cloning and fetching dependencies. It copies the QML sources, applies the shared widget patch, builds the icon map, regenerates settings search and writes the UI inventory. It excludes network transfers, Go and C++ compilation and desktop startup.

Run `make fetch` once and then `python3 scripts/benchmark-shell.py` from the repository root. The script warms the filesystem cache with one unmeasured assembly and times five more using a monotonic clock. Each run replaces the previous generated shell.

| Host | Python | Five runs in seconds | Median |
| :--- | :--- | :--- | ---: |
| Darwin 27.3.0, arm64 | 3.12.16 | 3.271, 3.470, 3.110, 3.103, 3.072 | 3.110 s |

The host ran the build tools only. These figures say nothing about Linux frame rate, idle memory, power consumption or input latency.
