# SPDX-License-Identifier: Apache-2.0 OR MIT
"""Let Qt load every file of the built shell, and fail when it refuses one.

A file that does not load takes away all that uses it: on 31 December 2026 one name in a button left the desktop
without its bar. Needs quickshell, Xvfb and `python3 scripts/build.py`. No window is shown and nothing is started.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SHELL = Path(__file__).resolve().parents[1] / "build/shell"
PATIENCE = 300
# Only the Quickshell of dux-qt-runtime knows this. The one that distributions have does not.
OURS = re.compile(r"^ *inputOnly:.*\n", re.MULTILINE)
START = """import QtQuick
import Quickshell
import Quickshell.Io
%s
ShellRoot {
    FileView { id: list; path: Quickshell.shellPath("parts.txt"); blockLoading: true }
    Component.onCompleted: {
        const names = list.text().trim().split("\\n");
        const parts = names.map(name => [name, Qt.createComponent(name)]);
        const refused = parts.filter(([_, part]) => part.status !== Component.Ready);
        refused.forEach(([name, part]) => console.warn("REFUSED", name, part.errorString()));
        console.warn("LOADED", names.length - refused.length, "of", names.length);
    }
}
"""


def prepare(shell, place):
    """Copy the shell, with a first file that loads each of the others. Returns how many there are."""
    shutil.copytree(shell, place, dirs_exist_ok=True)
    names = sorted(path.relative_to(place) for path in place.rglob("*.qml"))
    names = [name for name in names if name.parts[0] not in ("tests", "shell.qml")]
    for name in names:
        file = place / name
        file.write_text(OURS.sub("", file.read_text()))
    folders = sorted({".".join(name.parts[:-1]) for name in names if len(name.parts) > 1})
    # Quickshell knows a folder only when a file asks for it.
    imports = [f"import qs.{folder} as Part{number}" for number, folder in enumerate(folders)]
    (place / "shell.qml").write_text(START % "\n".join(imports))
    (place / "parts.txt").write_text("\n".join(map(str, names)))
    return len(names)


def load(place):
    """What Quickshell says until it has tried each file."""
    home = place / "home"
    home.mkdir(mode=0o700)
    room = {"HOME": home, "XDG_CONFIG_HOME": home, "XDG_RUNTIME_DIR": home, "QT_QPA_PLATFORM": "xcb",
            "LIBGL_ALWAYS_SOFTWARE": "1", "NO_COLOR": "1"}
    command = ["timeout", str(PATIENCE), "xvfb-run", "-a", "quickshell", "-p", str(place)]
    said = []
    with subprocess.Popen(command, env=os.environ | {key: str(value) for key, value in room.items()},
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) as program:
        for line in program.stdout:
            said.append(line)
            if "LOADED" in line:
                program.terminate()
                break
    return "".join(said)


def main():
    """Load the built shell."""
    with tempfile.TemporaryDirectory() as folder:
        place = Path(folder) / "shell"
        count = prepare(SHELL, place)
        said = load(place)
    if f"LOADED {count} of {count}" not in said:
        sys.exit(said[said.find("REFUSED"):] if "REFUSED" in said else said)
    print(f"shell: Qt loads all {count} files")


if __name__ == "__main__":
    main()
