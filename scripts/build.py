# SPDX-License-Identifier: Apache-2.0 OR MIT
"""Assemble a standalone shell without changing the upstream worktree."""
import argparse
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
OVERLAY = ROOT / "overlay"
BUILD = ROOT / "build"
# Text is set in Beonux Sans and icons are Beonux drawings, so no upstream typeface is built in.


def drawn_to(command, points, start):
    """The two points that pull a curve, none for a line, and where the command ends."""
    if command == "C" and len(points) == 6:
        return points[:4], points[4:]
    if command == "L" and len(points) == 2:
        return None, points
    if command == "Z":
        return None, start
    raise ValueError(f"Unexpected beonux logo path command {command}")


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
            continue
        pulls, end = drawn_to(command, points, start)
        if pulls:
            curves.append(current + pulls + end)
        elif current != end:
            curves.append(current + current + end + end)
        current = end
    return ".pragma library\nvar cubics = " + json.dumps(curves) + ";\n"


def start_in_london(spec):
    """Beonux was made in London, so the weather starts there. The defaults are upstream's."""
    text = spec.read_text()
    for old, new in (("New York, NY", "London"), ("40.7128,-74.0060", "51.5074,-0.1278")):
        if text.count(f'def: "{old}"') != 1:
            raise SystemExit(f"{spec.name} no longer starts the weather at {old}")
        text = text.replace(f'def: "{old}"', f'def: "{new}"')
    spec.write_text(text)


def golden_sizes(common):
    """Give the shared widgets our sizes, each a step of the golden ratio. The defaults are upstream's."""
    sizes = json.loads((ROOT / "theme/tokens.json").read_text())["sizes"]
    text, space = sizes["text_px"], sizes["space_px"]
    style = {f"spacing{key.upper()}": value for key, value in space.items()}
    style |= {"fontSizeXSmall": text["label"], "fontSizeSmall": text["small"], "fontSizeMedium": text["body"],
              "fontSizeLarge": text["large"], "fontSizeXLarge": text["title"], "fontSizeXXLarge": text["heading"],
              "fontSizeDisplay": text["display"], "fontSizeDisplayLarge": text["hero"]}
    corners = {"xxs": 2, "xs": 5, "s": 8, "m": 13, "l": 13, "lIncreased": 21,
               "xl": 34, "xlIncreased": 34, "xxl": 55}
    replace_numbers(common / "Style.qml", {rf"(property real {name}: theme\?\.{name} \?\? )\d+$": value
                                           for name, value in style.items()})
    replace_numbers(common / "Shape.js", {rf"(^    {name}: )\d+(?=,?$)": value for name, value in corners.items()}
                    | {r"(^var maxFixedRadius = )\d+(?=;$)": 34})


def real_bold(shell):
    """Draw bold text with the bold of our fonts.

    From 700 on Qt adds a bold of its own when the file says it is Regular, and a variable font always says that.
    699 is the same weight without it.
    """
    for path in (shell / "Common/Theme.qml", shell / "DCommon/Common/Style.qml"):
        text, found = re.subn(r"Math\.min\(Font\.Black, (?=weight \+ fontWeight)", "Math.min(699, ", path.read_text())
        if found != 1:
            raise SystemExit(f"{path.name} no longer limits the weight of text")
        path.write_text(text)
    for path in shell.rglob("*.qml"):
        text = path.read_text()
        changed = re.sub(r"(font\.weight: *)Font\.(?:Bold|ExtraBold|Black)\b", r"\g<1>699", text)
        if changed != text:
            path.write_text(changed)


def replace_numbers(path, values):
    """Replace the number after each pattern. Stop when upstream has moved one."""
    text = path.read_text()
    for pattern, value in values.items():
        text, found = re.subn(pattern, rf"\g<1>{value}", text, flags=re.MULTILINE)
        if found != 1:
            raise SystemExit(f"{path.name}: expected one match for {pattern}, found {found}")
    path.write_text(text)


def still_used(code, old, names):
    """The files in `old` that the rest of the code needs. `names` has them by the name of what they hold."""
    word = re.compile(r"\b[A-Z]\w+\b")
    used, todo = set(), [path for path in code if path not in old]
    while todo:
        found = {names[name] for name in word.findall(code[todo.pop()]) if name in names} - used
        used |= found
        todo += found
    return used


def drop_old_settings(shell):
    """Leave out what only the settings window of upstream used. System Settings is an app of its own.

    The files stay in the repository, so that an update of upstream still applies.
    """
    code = {path: path.read_text() for path in shell.rglob("*") if path.suffix in {".qml", ".js"}}
    old = {path for path in code if path.relative_to(shell).parts[1:2] == ("Settings",)
           and path.relative_to(shell).parts[0] in {"Modals", "Modules"}}
    names = {path.stem: path for path in old}
    if "SettingsModal" not in names:
        raise SystemExit("The settings window of upstream has moved")
    used = still_used(code, old, names)
    if names["SettingsModal"] in used:
        raise SystemExit("Something still opens the settings window of upstream")
    for path in old - used:
        path.unlink()
    # These served its search and its list of pages.
    (shell / "Services/SettingsSearchService.qml").unlink()
    (shell / "translations/settings_search_index.json").unlink()
    print(f"{len(old - used)} of {len(old)} files of the old settings window left out")


def only_vectors(shell):
    """Stop when a symbol or a control of the interface is a picture made of points: it is soft on a sharp screen.

    A photograph can be nothing else. It has the folder `pictures`, where nothing but a photograph is taken.
    """
    points = sorted(str(path.relative_to(shell)) for path in shell.rglob("*")
                    if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".ico"}
                    and not (path.parent == shell / "pictures" and path.suffix == ".jpg"))
    points += [str(path.relative_to(shell)) for path in sorted(shell.rglob("*.svg")) if "<image" in path.read_text()]
    if points:
        raise SystemExit("Every part of the interface is an SVG, but not: " + ", ".join(points))


def assemble(shell, *, inventory_enabled=True):
    """Function `assemble`."""
    if (shell / "DCommon").is_symlink():
        raise SystemExit("Assemble a copy first to keep the shared submodule clean")
    subprocess.run(["git", "apply", "--no-index", "--whitespace=error",
                    OVERLAY / "shell.patch"], cwd=shell, check=True)
    shutil.rmtree(shell / "DCommon/assets/fonts")
    # The lock screen has the same keyboard as the desktop, in the person's own layout.
    shutil.copy(OVERLAY / "Keyboard.qml", shell / "DCommon/Session/Keyboard.qml")
    for key in ("CustomButtonKeyboard.qml", "ExpressiveKeyboardKey.qml"):
        (shell / "DCommon/Session" / key).unlink()
    # Examples for people who write plugins. Nothing loads them; they stay in the repository.
    shutil.rmtree(shell / "PLUGINS")
    drop_old_settings(shell)
    only_vectors(shell)
    (shell / "DCommon/Widgets/DLogoShape.js").write_text(logo_shape(OVERLAY / "logo-shape.svg"))
    start_in_london(shell / "DCommon/Common/settings/SharedSessionSpec.js")
    golden_sizes(shell / "DCommon/Common")
    real_bold(shell)
    symbols = json.loads((OVERLAY / "symbols.json").read_text())
    (shell / "DCommon/Widgets/Symbols.js").write_text(
        ".pragma library\nvar symbols = " + json.dumps(symbols) + ";\n"
        'function path(name) { return Object.prototype.hasOwnProperty.call(symbols, name)'
        ' ? "file:///usr/share/icons/beonux/" + symbols[name] : ""; }\n'
    )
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
