# SPDX-License-Identifier: Apache-2.0 OR MIT
"""Check the primary README against the standards template without fetching URLs."""
import re
import struct
from pathlib import Path

expected = [
    "Contents", "Install", "Requirements", "Quick Start", "The Beonux shell ecosystem",
    "Capabilities at a glance", "Ecosystem comparison", "Benchmarks", "Features",
    "Configuration", "Examples", "When not to use Beonux shell", "Development",
    "Security", "Documentation", "Stability guarantees", "License",
]
readme = Path("README.md").read_text(encoding="utf-8")
if re.findall(r"^## (.+)$", readme, re.M) != expected:
    raise SystemExit("README headings differ from README-TEMPLATE.md")
if re.search(r"{{[A-Z_0-9]+}}", readme):
    raise SystemExit("Unresolved README template variable")
for section in ("Repository Structure", "See it in Action", "Put it on your system"):
    if f"### {section}\n" not in readme:
        raise SystemExit(f"Missing shell guide section {section}")
for title in expected[1:]:
    anchor = title.lower().replace(" ", "-")
    if f"](#{anchor})" not in readme:
        raise SystemExit(f"Missing contents entry for {title}")
for target in re.findall(r'(?:\]\(|(?:src|href)=")([^")]+)', readme):
    if not target.startswith(("https://", "#")) and not Path(target.split("#")[0]).exists():
        raise SystemExit(f"Missing README target {target}")
for tag in re.findall(r"<img [^>]+>", readme):
    if not re.search(r'alt="[^"]+"', tag):
        raise SystemExit(f"Missing alternative text in {tag}")
media = "https://cloudcdn.pro/beonux-shell/v1/images/"
with Path(".github/demo.gif").open("rb") as file:
    if file.read(10) != struct.pack("<6sHH", b"GIF89a", 3840, 2160):
        raise SystemExit("Expected a 3840 × 2160 demo")
for view in ("desktop", "launcher", "control", "appearance", "porcelain", "light"):
    path = Path(f"docs/images/{view}-0.0.1.webp")
    url = media + path.name
    # GitHub does not show the 6 MB desktop file, so its thumbnail is a small copy.
    thumbnail = media + "desktop-1600-0.0.1.webp" if view == "desktop" else url
    if f'<a href="{url}"><img src="{thumbnail}"' not in readme:
        raise SystemExit(f"Missing full-size screenshot link for {path}")
    with path.open("rb") as file:
        header = file.read(25)
    # A stripped lossless WebP stores two 14-bit dimensions minus one.
    if header[8:16] != b"WEBPVP8L" or header[20:21] != b"\x2f":
        raise SystemExit(f"Expected lossless WebP for {path}")
    size = int.from_bytes(header[21:25], "little")
    if (1 + (size & 0x3fff), 1 + ((size >> 14) & 0x3fff)) != (5120, 2880):
        raise SystemExit(f"Expected a 5120 × 2880 screenshot for {path}")
if f'<img src="{media}demo-1200-0.0.1.webp"' not in readme.split("## Contents")[0]:
    raise SystemExit("The versioned CloudCDN demo belongs above Contents")
print("README headings, links, CloudCDN URLs and media dimensions passed")
