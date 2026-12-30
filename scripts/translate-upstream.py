#!/usr/bin/env python3
"""Give a patch from Dux Shell the names that Beonux Shell uses.

    git format-patch -1 --stdout <commit> | python3 scripts/translate-upstream.py | git am -3

`docs/renamed.tsv` lists each old and new name with the file that defines it. A name is changed only
when it is certain: the file of the patch has only the old name (it stays), or only one of the new names
(that one is taken), or the old name is gone from the whole repository and had one new name.
Anything else stays as it is and is named on the error output, and the exit status is 2.
"""
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

WORD = re.compile(r'(?P<request>"[\w-]+(?:\.\w+)+")|(?P<name>(?<![\w$])[A-Za-z_]\w*)')


def names(text):
    """All names in a text, without those of requests such as "cups.getJobs"."""
    return {found["name"] for found in WORD.finditer(text) if found["name"]}


def new_names(table):
    """The new names of each old one."""
    found = defaultdict(set)
    for line in table.splitlines()[1:]:
        old, new, _ = line.split("\t")
        found[old].add(new)
    return found


class Translator:
    """Knows the table and the files of the repository."""

    def __init__(self, root):
        self.root = Path(root)
        self.table = new_names((self.root / "docs/renamed.tsv").read_text(encoding="utf-8"))
        self.seen, self.everywhere, self.doubts = {}, None, set()

    def names_of(self, path):
        """The names in one file of the repository."""
        if path not in self.seen:
            place = self.root / path
            self.seen[path] = names(place.read_text(encoding="utf-8", errors="replace")) if place.is_file() else set()
        return self.seen[path]

    def is_gone(self, old):
        """Whether no file has the old name any more."""
        if self.everywhere is None:
            listed = subprocess.check_output(["git", "-C", self.root, "ls-files", "*.qml", "*.js", "*.mjs", "*.go", "*.sh", "*.py"], text=True)
            self.everywhere = set().union(*(self.names_of(path) for path in listed.splitlines()))
        return old not in self.everywhere

    def name_in(self, path, old):
        """The name to use in this file."""
        new = self.table.get(old)
        here = new & self.names_of(path) if new else set()
        stays = old in self.names_of(path)
        if not new or (stays and not here):
            return old
        fitting = here or new
        if not stays and len(fitting) == 1 and (here or self.is_gone(old)):
            return next(iter(fitting))
        self.doubts.add(f"{path}: {old} is now one of {', '.join(sorted(new))}")
        return old

    def line_in(self, path, line):
        """One line of a patch, with our names."""
        return WORD.sub(lambda found: found[0] if found["request"] else self.name_in(path, found["name"]), line)

    def patch(self, text):
        """A whole patch. Only the changed lines and those around them are touched."""
        path, inside, done = "", False, []
        for line in text.splitlines(keepends=True):
            if line.startswith("diff --git "):
                path, inside = line.rstrip("\n").rsplit(" b/", 1)[1], False
            elif line.startswith("@@"):
                inside = True
            elif inside and line[0] in " +-" and line.rstrip("\n") != "-- ":
                line = line[0] + self.line_in(path, line[1:])
            done.append(line)
        return "".join(done)


def main(root, source, target, errors):
    """Translate a patch and return the exit status."""
    translator = Translator(root)
    target.write(translator.patch(source.read()))
    for doubt in sorted(translator.doubts):
        print(doubt, file=errors)
    return 2 if translator.doubts else 0


if __name__ == "__main__":
    sys.exit(main(Path(__file__).resolve().parent.parent, sys.stdin, sys.stdout, sys.stderr))
