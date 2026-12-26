# SPDX-License-Identifier: Apache-2.0 OR MIT
"""Assemble a standalone shell without changing the upstream worktree."""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
OVERLAY = ROOT / "overlay"
BUILD = ROOT / "build"
# Beonux text is set in Beonux Sans, so these upstream typefaces stay out of the build.
UNUSED_FONTS = ("google-sans-flex", "dm-serif-display", "notable", "gochi-hand")


def logo_shape(svg):
    """Convert the official b path to the shared wallpaper's unit-square cubics."""
    root = ElementTree.parse(svg).getroot()
    _, _, width, height = map(float, root.attrib["viewBox"].split())
    path = root.find("{http://www.w3.org/2000/svg}path").attrib["d"]
    curves = []
    for command, data in re.findall(r"([A-Za-z])([^A-Za-z]*)", path):
        points = [float(n) / (width if i % 2 == 0 else height)
                  for i, n in enumerate(data.split())]
        if command == "M" and len(points) == 2:
            start = current = points
        elif command == "C" and len(points) == 6:
            curves.append(current + points)
            current = points[-2:]
        elif (command == "L" and len(points) == 2) or command == "Z":
            end = start if command == "Z" else points
            if current != end:
                curves.append(current + current + end + end)
            current = end
        else:
            raise ValueError(f"Unexpected beonux logo path command {command}")
    return ".pragma library\nvar cubics = " + json.dumps(curves) + ";\n"


def assemble(shell, *, inventory_enabled=True):
    """Function `assemble`."""
    if (shell / "DCommon").is_symlink():
        raise SystemExit("Assemble a copy first to keep the shared submodule clean")
    subprocess.run(["git", "apply", "--no-index", "--whitespace=error",
                    OVERLAY / "shell.patch"], cwd=shell, check=True)
    for name in UNUSED_FONTS:
        shutil.rmtree(shell / "DCommon/assets/fonts" / name)
    (shell / "DCommon/Widgets/DLogoShape.js").write_text(logo_shape(shell / "assets/beonux.svg"))
    symbols = json.loads((OVERLAY / "symbols.json").read_text())
    (shell / "DCommon/Widgets/Symbols.js").write_text(
        ".pragma library\nvar symbols = " + json.dumps(symbols) + ";\n"
        'function path(name) { return Object.prototype.hasOwnProperty.call(symbols, name)'
        ' ? "file:///usr/share/icons/beonux/" + symbols[name] : ""; }\n'
    )
    subprocess.run([sys.executable, "-B", "translations/extract_settings_index.py"],
                   cwd=shell, check=True)
    if not inventory_enabled:
        return
    inventory = {}
    glyph = re.compile(r'\b(?:iconName|icon|name):\s*"([a-z][a-z0-9_]+)"')
    for path in sorted(shell.rglob("*.qml")):
        text = path.read_text()
        inventory[str(path.relative_to(shell))] = {
            "candidates": sorted(set(glyph.findall(text)) - symbols.keys()),
            "colours": sorted(set(re.findall(r'"(#[0-9a-fA-F]{6,8})"', text))),
            "branding": [i for i, line in enumerate(text.splitlines(), 1)
                         if re.search(r'\b(DMS|Dux|Dank\w*)\b', line)],
        }
    BUILD.mkdir(exist_ok=True)
    (BUILD / "review.json").write_text(json.dumps(inventory, indent=2) + "\n")
    print(f"{len(inventory)} QML files scanned, {len(symbols)} symbol mappings")


def main():
    """Function `main`."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--embed", type=Path)
    args = parser.parse_args()
    if args.embed:
        assemble(args.embed.resolve(), inventory_enabled=False)
        return
    BUILD.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
        stage = Path(tmp)
        if not (ROOT / "quickshell/DCommon/Widgets/DIcon.qml").is_file():
            raise SystemExit("Missing DCommon. Run make fetch first.")
        shutil.copytree(ROOT / "quickshell", stage / "shell")
        assemble(stage / "shell")
        output = BUILD / "shell"
        if output.exists():
            output.rename(stage / "previous")
        (stage / "shell").rename(output)


if __name__ == "__main__":
    main()
