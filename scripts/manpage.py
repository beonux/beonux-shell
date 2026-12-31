#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""Write the manual page of the program from what its own help says, so that it is never old.

    scripts/manpage.py PROGRAM > dms.1
"""
import re
import subprocess
import sys
from pathlib import Path

HEADINGS = {"Usage:": "SYNOPSIS", "Available Commands:": "COMMANDS", "Flags:": "OPTIONS", "Global Flags:": "OPTIONS", "Aliases:": "ALIASES",
            "Examples:": "EXAMPLES"}
# A command or an option, at least two spaces, and what it does.
ENTRY = re.compile(r"^\s+(\S.*?)\s{2,}(\S.*)$")


def told(program, *words):
    """What the program says about itself or about one of its commands.

    `dms help X` and not `dms X --help`: root may ask it too, and a command that hands its words on to another program answers as well.
    """
    return subprocess.run([program, "help", *words], check=True, capture_output=True, text=True).stdout


def plain(text):
    """Text that roff leaves alone."""
    text = text.replace("\\", "\\e").replace("-", "\\-")
    return "\\&" + text if text.startswith((".", "'")) else text


def sections(text):
    """The parts of a help text: its description first, then each heading with its lines."""
    found = [("DESCRIPTION", [])]
    for line in text.splitlines():
        if line in HEADINGS:
            found.append((HEADINGS[line], []))
        elif line.strip() and not line.startswith('Use "'):
            found[-1][1].append(line)
    return [(heading, lines) for heading, lines in found if lines]


def body(lines):
    """The lines of one part: commands and options as a list, and others as they are."""
    for line in lines:
        if entry := ENTRY.match(line):
            yield f".TP\n.B {plain(entry[1])}\n{plain(entry[2])}"
        else:
            yield f"{plain(line.strip())}\n.br"


def commands(text):
    """The names of the commands that a help text lists."""
    return [ENTRY.match(line)[1] for heading, lines in sections(text) if heading == "COMMANDS" for line in lines if ENTRY.match(line)]


def page(program):
    """The whole page: the program, then each command with its options."""
    name, top = Path(program).name, told(program)
    out = [f'.TH {name.upper()} 1 "" "Beonux" "Beonux manual"', ".SH NAME", f"{name} \\- the desktop shell of Beonux"]
    for heading, lines in sections(top):
        out += [f".SH {heading}", *body(lines)]
    out.append(".SH EACH COMMAND")
    for command in commands(top):
        out.append(f'.SS "{name} {command}"')
        for heading, lines in sections(told(program, command)):
            out += [] if heading == "DESCRIPTION" else [".PP", f".I {heading.capitalize()}", ".br"]
            out += body(lines)
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    print(page(sys.argv[1]), end="")
