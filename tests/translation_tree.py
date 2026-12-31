"""A small copy of the shell with a translation service that is not real.

The tests of the programs for translations run in it. Nothing leaves this
computer, and each call, line and file is written down.
"""

from __future__ import annotations

import contextlib
import importlib
import json
import os
import shutil
import subprocess
import sys
import types
from collections.abc import Iterator
from pathlib import Path
from unittest import mock
from urllib import parse

ROOT = Path(__file__).resolve().parents[1]
MODULES = ("i18nsync", "i18nsync_plugins", "extract_translations", "extract_settings_index", "check_term_variants")
LANGUAGES = {"fr": "fr.json", "de": "de.json"}
MAIN, PLUGINS = "1", "2"
KEYS = {"POEDITOR_API_TOKEN": "t", "POEDITOR_PROJECT_ID": MAIN, "POEDITOR_PLUGINS_PROJECT_ID": PLUGINS}


def term(text: str, context: str = "", tags: tuple[str, ...] = (), content: str = "") -> dict:
    """A term as the service lists it."""
    return {"term": text, "context": context, "tags": list(tags), "translation": {"content": content}}


class Service:
    """The translation service, and what it was asked."""

    def __init__(self, log: list) -> None:
        self.log = log
        self.terms: dict = {MAIN: {}, PLUGINS: {}}
        self.exports: dict = {MAIN: {}, PLUGINS: {}}
        self.uploaded: dict = {"terms": {"added": 1}, "translations": {"added": 2, "updated": 1}}
        self.refuses: set[str] = set()

    def open(self, wanted, *_: object, **__: object) -> contextlib.AbstractContextManager:
        """Answer in the place of `urlopen`."""
        answer = self.download(wanted) if isinstance(wanted, str) else self.answer(wanted)
        body = json.dumps(answer).encode()
        return contextlib.nullcontext(types.SimpleNamespace(read=lambda: body))

    def download(self, address: str) -> dict:
        """The export that `address` names."""
        _, project, language = address.rsplit("/", 2)
        return self.exports[project].get(language, {})

    def answer(self, wanted) -> dict:
        """The answer to a call, which goes to the log."""
        endpoint = wanted.full_url.split("/v2/")[1]
        if endpoint == "projects/upload":
            self.log.append(["upload", wanted.data.decode()])
            result = self.uploaded
        else:
            asked = dict(parse.parse_qsl(wanted.data.decode()))
            self.log.append([endpoint, asked])
            result = self.result(endpoint, asked)
        status = "fail" if endpoint in self.refuses else "success"
        return {"response": {"status": status, "code": "1"}, "result": result}

    def result(self, endpoint: str, asked: dict) -> dict:
        """What the service gives for a call that sends no file."""
        if endpoint == "terms/list":
            terms = self.terms[asked["id"]]
            return {"terms": terms.get(asked.get("language"), terms.get(None, []))}
        if endpoint == "projects/export":
            return {"url": f"https://service.invalid/{asked['id']}/{asked['language']}"}
        return {"terms": {"deleted": len(json.loads(asked["data"]))}}


class Voice:
    """Where a program writes. Both voices share one log, so the order counts."""

    def __init__(self, name: str, log: list) -> None:
        self.name, self.log = name, log

    def write(self, text: str) -> int:
        """Join what one line says."""
        if self.log and self.log[-1][0] == self.name:
            self.log[-1][1] += text
        else:
            self.log.append([self.name, text])
        return len(text)

    def flush(self) -> None:
        """Nothing waits here."""


class Tree:
    """A small copy of the shell with its plugins."""

    def __init__(self, folder: Path) -> None:
        self.folder = folder
        self.shell = folder / "quickshell"
        self.log: list = []
        self.service = Service(self.log)
        for name in ("scripts/i18nsync.py", "scripts/i18nsync_plugins.py", "translations/extract_translations.py"):
            (self.shell / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(ROOT / "quickshell" / name, self.shell / name)
        self.write("quickshell/Main.qml", 'Text { text: I18n.tr("Close") }\nText { text: I18n.tr("Open", "a door", true) }\n')
        self.write("dux-qml-common/translations/en.json", [{"term": "Close", "context": "Close", "tags": ["x"]}, {"term": "Back"}])
        self.plugin("alpha", "official", 'I18n.trFor("alpha", "Rain")', 'I18n.trFor("alpha", "Snow", "sky", true)', 'I18n.tr("Lost")')
        self.plugin("beta", "external", 'I18n.trFor("beta", "Rain")')
        self.write(
            "quickshell/dms-plugins-external/.registry/plugins/beta.json", {"id": "beta", "repo": "https://r.invalid/b", "i18n": True}
        )
        self.write("quickshell/dms-plugins-external/.registry/plugins/other.json", {"id": "other", "repo": "https://r.invalid/o"})
        self.git("init", "-q")
        self.commit()

    def write(self, name: str, content: object) -> None:
        """Write text as it is, and all else as JSON."""
        path = self.folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content if isinstance(content, str) else json.dumps(content), encoding="utf-8")

    def plugin(self, name: str, kind: str, *calls: str) -> None:
        """A plugin that uses these texts."""
        home = "quickshell/dms-plugins" + ("-external" if kind == "external" else "")
        self.write(f"{home}/{name}/plugin.json", {"id": name})
        self.write(f"{home}/{name}/Main.qml", "".join(f"Text {{ text: {call} }}\n" for call in calls))

    def git(self, *words: str) -> None:
        """Git without the settings of the person."""
        who = ("-c", "user.name=T", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false")
        subprocess.run(["git", *who, *words], cwd=self.folder, check=True, capture_output=True)  # noqa: S603, S607

    def commit(self) -> None:
        """Commit all there is."""
        self.git("add", "-A")
        self.git("commit", "-q", "--allow-empty", "-m", "all")

    def started(self, real):
        """In the place of `subprocess.run`: nothing leaves this computer."""

        def run(words, **options):
            """Write a clone or a pull down, and start all else."""
            if words[:2] in (["git", "clone"], ["git", "pull"]):
                self.log.append(["start", " ".join(map(str, words))])
                return subprocess.CompletedProcess(words, 0, "", "")
            if words[0] == sys.executable:
                options["capture_output"] = True
            return real(words, **options)

        return run

    def run(self, program: str, *words: str, **settings: str) -> object:
        """Run a program with these words, and give back how it ended."""
        surroundings = {**os.environ, "POEDITOR_UPLOAD_INTERVAL": "0", **KEYS, **settings}
        path = [str(self.shell / "scripts"), str(self.shell / "translations"), *sys.path]
        voices = mock.patch.multiple(sys, argv=[program, *words], path=path, stdout=Voice("out", self.log), stderr=Voice("err", self.log))
        with fresh_modules(), voices, mock.patch.dict(os.environ, surroundings, clear=True):
            module = importlib.import_module(program)
            languages = importlib.import_module("i18nsync").LANGUAGES
            languages.clear()
            languages.update(LANGUAGES)
            with (
                mock.patch("urllib.request.urlopen", self.service.open),
                mock.patch("subprocess.run", self.started(subprocess.run)),
                mock.patch("time.sleep"),
            ):
                # A program that comes to its end has the status 0.
                return end_of(module.main) or "exit 0"

    def files(self) -> dict:
        """What Git finds changed, with its content."""
        listed = subprocess.run(  # noqa: S603
            ["git", "status", "--porcelain", "-uall", "--no-renames"],  # noqa: S607
            cwd=self.folder,
            capture_output=True,
            text=True,
            check=True,
        )
        lines = [line for line in listed.stdout.splitlines() if "__pycache__" not in line]
        texts = {line: self.folder / line[3:] for line in lines}
        changed = {name: path.read_text(encoding="utf-8") if path.is_file() else None for name, path in texts.items()}
        return changed | {f"state {path.name}": state_in(path) for path in sorted((self.shell / ".git").glob("*.json"))}

    def told(self, ends: list) -> dict:
        """All that happened, without the name of this folder."""
        said = json.dumps({"ends": ends, "log": self.log, "files": self.files()}, ensure_ascii=False)
        return json.loads(said.replace(str(self.folder.resolve()), "TREE").replace(str(self.folder), "TREE"))


def state_in(path: Path) -> object:
    """What a sync remembers. The order of its members was never the same twice."""
    text = path.read_text(encoding="utf-8")
    with contextlib.suppress(json.JSONDecodeError):
        return json.loads(text)
    return text


@contextlib.contextmanager
def fresh_modules() -> Iterator[None]:
    """The programs are read again, each time from their own tree."""
    kept = {name: sys.modules.pop(name) for name in MODULES if name in sys.modules}
    written, sys.dont_write_bytecode = sys.dont_write_bytecode, True
    try:
        yield
    finally:
        sys.dont_write_bytecode = written
        for name in MODULES:
            sys.modules.pop(name, None)
        sys.modules.update(kept)


def end_of(work, *given: object) -> object:
    """What `work` gives, or how it ends the program."""
    try:
        return work(*given)
    except SystemExit as end:
        return f"exit {end.code}"
