# beonux shell 0.0.1 (unreleased)

## Highlights

* **One field finds it all**: apps, settings and, if you allow it, your files. Every part that Beonux is made of is there too.
* **Private while you share**: messages, the clipboard and password windows stay out of a shared screen, and you still see them.
* **The day under the clock**: your next events, the time in other cities and a small calculator. The weather joins them when you turn it on.
* **Sharp on every screen**: every symbol of the interface is a vector drawing, in light and dark.

## Changes

### Find and open

- A QR code comes from `qrc`, our own program. A text that is too long for a code is named, and no longer only refused. What goes into one, such as the password of a network, stays out of the histories of the clipboard and the launcher.
- The launcher opens with Super and Space. What you type first comes first, whether it is an app or a page of System Settings.
- Type a whole path, such as `~/Notes`, and it opens that file or folder, also when it may not search your files.
- What the launcher does not find, you can ask Beonux AI, if you have turned that on.
- With large letters the rows of the launcher grow, and no word at its lower edge lies on a button. Fields and the tiles of the control centre grow as well. The system monitor and Notes keep each word and symbol in its place.
- The system monitor names Beonux Shell and makiniri, and shows no red bar for the system that is always full, and neither does the control centre. Its system check no longer warns about parts that Beonux leaves out on purpose.
- The list of keys speaks French on a French computer. A media key shows its name, and a long sentence takes two lines.
- With two screens the dock stands on the main one: the built-in screen, or the one that you choose in System Settings. The bar is on both.
- A program can ask to keep an app in the dock: `dms ipc call dock pin` and the name of the app. `unpin` takes it out.
- Every app has an icon of the same size. One from the store stands on the tile of Beonux.
- A main screen that is plugged in later gets the dock.
- The dock shows all windows of an app side by side. Hold its icon, or press the right button of the mouse.
- Notepad keeps the words that you have not saved, also after a restart. It asks before it opens a text above 512 kB.

### The clock and The Wiser One

- The battery in the bar goes on a computer that has none. It showed an empty one there.
- The panel under the clock has the month, your next events, up to three cities and a calculator. `≈` stands before a rounded answer.
- The weather is off at first. Turn it on, and it comes from Open-Meteo, for the city of your time zone or a place that you choose.
- A small tree in the bar opens the quote of the day. Its break timer takes turns of 25 minutes of work and 5 of rest, with 15 after the fourth.
- A break waits while your microphone is on, while others see your screen and while a window fills it.

### Messages and privacy

- A message shows its buttons at once. Its menu keeps an app quiet for an hour, and undoes that too.
- While you share your screen, others see no message, nothing from the clipboard and no window that asks for a password.
- What a browser extension copies, mostly a password, stays out of the clipboard history.
- Nobody on the internet is asked where this computer is. The place comes from your time zone.
- Lyrics and moving album covers are off until you turn them on.

### Lock screen

- The screen locks before the computer sleeps, and after a time without use.
- The key that turns the screen on is not taken for the first letter of your password. Return in an empty field counts as no try.
- An alarm that rings while the screen is locked has its two buttons there. Its name stays hidden, since everybody can read a lock screen.
- The keyboard on the lock screen has your own layout, with accents.

### Agents

- An agent asks before it sees or uses a terminal, for each window anew. The question says what a yes means.
- When an agent wants to use a tool, the question shows the tool and what it is given. Choose Don't Allow, Allow Once or Allow Until It Closes.

### Light, dark and movement

- Light and dark can follow the sun, with a wallpaper for each. The night light goes down to deep red.
- Panels and menus finish moving within 300 milliseconds, and you can switch movement off.

### For everybody, in English and French

- Text has a contrast of 7 to 1 or more, in both looks. All of it follows the size that you choose.
- After the first touch, rows and buttons are at least 44 pixels high. A keyboard opens when a finger goes into a field for text.
- Panels, menus and questions work with the keyboard alone, and Escape closes them.
- An error says first in plain words what went wrong. What the program said stands below.
- The interface speaks English and French, with the names of cities and keys. A check holds the French to the words of [beonux-i18n](https://github.com/beonux/beonux-i18n).

### How it is made

- This shell is built on [Dux Shell](https://github.com/duxlabs-dev/dux-shell), and most of its files come from there. The About page thanks its people, `REUSE.toml` names who made each file, and [their own notes](docs/UPSTREAM-NOTES.md) are kept. Several changes here follow their reports and pull requests, with the authors named in the commits.
- The icons come from [beonux-icons](https://github.com/beonux/beonux-icons), with no icon font.
- A release has a source that builds without a network, a finished program for two processors, checksums, and a list of every library with its licence.
- Each package is tried in Arch, Debian and Fedora, and `make uninstall` removes each file by its name. Fuzz tests read what printers, networks, themes and other apps send, on each change and every night.
- A [manual](docs/USER-MANUAL.md) has steps for people who come from Windows, macOS or another Linux. Whoever reports a security fault gets an answer within 14 days.
