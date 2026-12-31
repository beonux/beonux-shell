# When something is wrong

For people who look after a computer with this shell, or who maintain this repository.

## On a computer

| What you see | What to do |
| :--- | :--- |
| No bar and no dock | `systemctl --user status dms` says whether it runs. `systemctl --user restart dms` starts it again. Open windows stay |
| It ends again and again | `journalctl --user -u dms -b` shows the last lines before it ended |
| Something is missing in the bar | `dms doctor` checks the parts that the shell needs, and says which one is not there |
| A setting broke it | Rename `~/.config/dms/settings.json` and restart the shell. It starts with the built-in values, which differ a little from those of a new Beonux account |
| Notepad opens the wrong text | The texts are in `~/.local/state/dms/notepad-files`, the list of tabs beside them in `notepad-session.json` |
| The screen is locked and nothing answers | Ctrl+Alt+F3 opens a text console. Sign in there, then `loginctl unlock-session` with the number that `loginctl` shows |

Nothing of this deletes a file of yours. When you report a fault, add the answer of `dms doctor` and the lines of the journal, and read them first: they can hold names of files and networks.

## In this repository

| What failed | Where to look first |
| :--- | :--- |
| Newest Dux Shell and icons | Dux Shell or beonux-icons has a newer head. [CONTRIBUTING.md](../CONTRIBUTING.md) says how to bring it in |
| Shell, step `make verify-upstream` | The licence record is old: stage your files, then `python3 scripts/licences.py write` |
| French | A new text has no French, or one that breaks a rule of beonux-i18n |
| No function gets harder to read | The step names the function and its limit. Make it smaller, the list of known ones only gets shorter |
| Fuzzing | The run keeps the input that broke a test. Put it into `testdata/fuzz` beside that test, and repair the reader |
| Known faults | A library that we use has a fault. Raise its version in `core/go.mod` |

`make sbom` writes the list of all files with their checksums.
