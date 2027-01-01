# beonux shell 0.0.1 (unreleased)

## Highlights

* **One field finds it all**: apps, settings and, if you allow it, your files. Every part that Beonux is made of is there too.
* **Private while you share**: messages, the clipboard and password windows stay out of a shared screen, and you still see them.
* **The day under the clock**: your next events, the time in other cities, the weather and a small calculator.
* **Sharp on every screen**: every symbol of the interface is a vector drawing, in light and dark.

## Changes

- Under the clock the next events and the cities stand together, and the calculator's button is on the line of its field.
- The colours of the night follow within a minute when the clock is set to another time.
- In French every number keeps its space before the percent sign.
- The launcher puts the line that searches all parts below the apps, settings and files with the same name.
- After a break you are back at the desktop, and no panel from before is still open.
- A new note has its name in the language of the desktop, also when you change the language later, and the buttons at the
  foot of Notepad stay inside the window in every language.
- The question about a tool keeps a gap between the parts of what the tool is given, so that the end of a long one does not
  look like the next.
- The rows of the launcher have room above and below their two lines of text. The line that searches all parts has no
  badge any more, since it is no setting, and in French System Settings has one name there.
- Notepad in a narrow window leaves out the number of lines, so that "Saved" can be read in every language.
- After "Stop" on the lock screen typing goes to the password again, and the large clock makes room for the card of an alarm.
- Notepad closes the empty note it started with when you open a first file, and the open tab is never cut off at an edge.
- A question of its own when an agent wants to use one of the tools that you gave it: the name of the tool, what it is
  given, and Don't Allow, Allow Once or Allow Until It Closes. It works with the pointer, a finger and the keyboard.
- The French quotes of The Wiser One were read by the owner. Eighteen have better words, and no line begins with a
  lone colon.
- When an alarm or a timer rings while the screen is locked, the lock screen says which one and has its two buttons. It
  never shows the name, since everybody can read a lock screen.
- The accent in light is a little darker and quiet text in dark a little brighter, so that both have 7 to 1 on every
  panel and row.
- A break shows "Remind me in 5 min" and "End break" again. The two buttons and their row waited for each other to be
  seen, so only Escape ended a break. A test now refuses such a pair in every file.
- While the break timer is paused, the card says "Paused".
- Eleven new commits of Dux Shell are in: a panel opens on the first click when the desktop has just started, Control and
  the wheel change the size of the letters in Notepad, and the bar names no window of another screen.
- The full screen of a break has larger buttons, and the fine marks of its watch no longer break up into dots.
- The Wiser One is in the bar: a small tree opens the quote of the day beside the clock and the month. A break timer
  under it takes turns of 25 minutes of work and 5 of break, with 15 after the fourth. A break fills the screen with
  the quote, trees in the fog and a watch whose hands are the x of Beonux. It waits while others see your screen.
- The package holds the licence text of every Go library inside the program.
- The file with the colours of windows held a line for the ring that the window manager never used. The line is gone.
- The pages said that a library puts the finished program under the GPL-3.0. That library left on 29 December; the pages are right now.
- A release names the 62 Go libraries inside the program with their licences, in SPDX and in CycloneDX. Its text has the
  same four parts as in every other repository of Beonux.
- `make uninstall` takes the manual page out too. It no longer deletes a whole folder that only old versions of Dux Shell
  filled: each file goes by its name, and what somebody else put beside it stays.
- Every statement of the Go files that we wrote runs in a test, and a check keeps it so. The rest is Dux Shell's; there the
  tests may only reach more than before.
- The manual is one page, `docs/USER-MANUAL.md`, with steps for people who come from Windows, macOS or another Linux.
- The last line of Notepad fits a narrow window in every language, and the title of a window stands further from the handle above it.
- The launcher finds what Beonux is made of: a line below the settings opens the list of all parts with the words that you typed.
- Our own Go code has two more gates: no function gets harder to read, and the tests never reach less of it than before. CodeQL reads the Go and JavaScript code too.
- The power menu says "Restart the desktop" for what restarts only the desktop. It had the name of the whole system there.
- A release has a source that builds without a network, a finished program for two processors, and checksums. A recipe for
  Arch Linux is in `pkg/`. Each change of them is tried in Arch, Debian and Fedora.
- A printer that sends a broken answer gets a clear message. It ended the question with an internal error. Nine fuzz tests
  now read what printers, networks, themes and other apps send, on each change and every night.
- The calculator under the clock says `≈` before a rounded answer. It copies the number without the sign.
- The installer of Dux Shell is gone, with seven libraries. It would have installed Dux Shell and not this one.
- `docs/DEPENDENCIES.md` gives the reason for each library, and a check keeps the number from growing.
- There is a short manual, a page for those who make packages, a page on coming from another version, and the decisions with
  their reasons. The pages on how the shell is built and what it protects from describe this shell now, and not any program.
- While the screen is shared, no field for a password has an eye, on the lock screen neither. A word that was shown goes back
  to dots (F520).
- The first opening of the launcher after a sign-in is there at once (F512). A helper that is an app is listed once, and
  says what it does.
- After a question about a changed file, Notepad has the keyboard again (F513).
- `REUSE.toml` names the people who made each file. Most files are Dux Shell's, under MIT, and some sounds, a picture and
  the Wayland protocols have licences of their own. A check keeps it true (F524).
- `make install` writes only below `DESTDIR` and `PREFIX`. The service went into the home of whoever built a package. There is a
  manual page, made from the program's own help (F525).
- Whoever reports a security fault gets an answer within 14 days.
- The panel under the clock, which lists your messages, stays out of a shared screen too. The launcher lists nothing that you copied while the screen is shared.
- Two files for the window manager are written again: what a shared screen leaves out, and the colours of windows. A test runs the real command now.
- The chosen row of the launcher and the open tab of Notepad have a line around them. Their colour alone was too close to the ground.
- Notepad keeps the words of an opened file that you have not saved, also after a restart. Before, they were only in memory. A tab in the background is shown, and asks, before it closes with such words.
- A text file that is opened as the first thing after a start no longer takes the place of your notes in Notepad. Notes that lost their tab that way are back.
- "Today" beside the month is there only while another day is chosen. Switched off, it looked like a fault.
- The panel under the clock shows the next events of Calendar and the time in up to three cities of Clock.
- The card for a sum is there. The engine refused it, because one of its parts was called "escape".
- An event on the chosen day has a mark that can be seen. It had the colour of the day itself.
- A question of an app no longer puts a second symbol of that app into the dock.
- "Light by day" looks at the clock every minute. After a start with a wrong clock it could stay dark all morning.
- "Cancel" and "Close" look the same in every question: a line around quiet words, before the main button.
- A text field and a switch look and measure as in every app of Beonux. A field says inside what belongs there, and the
  one with a fault has a thick red line. A question has no x: "Cancel" and Escape leave it.
- The ring of the weather stops when the service refuses, and the page says so in plain words. It turned for ever beside
  "openmeteo: HTTP 429".
- A window of the desktop has no buttons for closing or for its size: its handle does that, and Escape closes it.
- The pill of a window has six dots to move it by, plain words, and room for a finger on each. "Width" is new.
- Buttons have one height, one corner and one size of words. All but the main one have a line around them.
- Every symbol and control is an SVG. The build stops at a picture made of points.
- A security key that is waited for no longer holds a typed password back, and a finger can leave the wait. A key that
  was added or taken away counts at the next lock.

- An agent asks before it sees or uses a terminal, for each window anew. The question says what a yes means: it can run
  any command as you.
- Light and dark can follow the sun, with a wallpaper for each. The night light goes down to deep red. When no place was
  chosen, both take the sun of the city of the time zone. The night light took that of London.
- Escape closes the menu of the dock, and so does any press beside it. The small pictures of windows step aside while all
  windows are shown.
- The menu of an app in the dock shows all of its windows side by side, when it has more than one. Hold the icon, or
  press the right button of the mouse.
- Six known faults in Go and in one of its libraries are out. A bad website or server could have used up memory or
  processor time. A check now looks for such faults on every change.
- The play key starts a song again that has played to its end. It did nothing.
- A tray icon says its name while the pointer or a finger rests on it. Holding an icon opens its menu, which needed a
  right click before.
- A text file opens in a window of the Notepad (`dms ipc call notepad editFile /path`), and a text that could not be
  saved says so. It was silent.
- A text from the clipboard history keeps its bold, its links and its lists where the app can use them. "Paste as text"
  leaves them out (idea of Dux Shell pull request 4582, written anew without its reader for web pages).
- One click on the bell of a new message keeps its app quiet for an hour. The menu of its messages in the message centre undoes it.
- A version of Beonux that did not start well on this computer is not offered again. The one after it is.
- A message has a fine edge, so you see where it ends when it lies on a window of the same colour.
- The automatic place of the weather follows a time zone that was changed in System Settings, and its name is read from
  the list of the system. Before, nominatim.openstreetmap.org was asked for the name after such a change.
- Nobody on the internet is asked where this computer is. The automatic place of the weather and of the evening colours
  is the city of your time zone. It was a question to ip-api.com without encryption.
- The launcher opens a file or folder whose whole path you type, such as `~/Notes` or `/etc/hosts`, also when it may not
  search your files (idea of Dux Shell pull request 4819, written anew).
- An unlock is never lost: if the background service was away, it hears of it when it is back, and the screen does not
  lock again (issue 4020).
- The notepad asks before it opens a text above 512 kB. The limit was 5 MB, and a text of 1 MB held the desktop for
  about a second (issue 3435).
- `dms ipc call brightness keyboard up` and `down` change the light of the keyboard, also one with two or
  three levels only (Dux Shell issue 4752).
- What a browser extension copies, mostly a password, stays out of the clipboard history (Dux Shell issue 4858).
- The key that turns the screen on is no longer the first letter of the password (issue 3007).
- A volume key at the end of the scale shows the volume, so you see that it was heard (issue 1938).
- Down goes down in the launcher of the island too, and not to the right (issue 4811).
- Some moving album covers were missing: they are found by their songs now (from Dux Shell pull request 4868).
- Where the weather is for has its name in your language. When two services did not answer, the third one gave a Chinese name.
- While you share the screen, others never see the window that asks for your password, nor those with a Wi-Fi password or a Bluetooth code.
- The menu of a message works by keyboard: the arrows, Return and Escape.
- "Hide while sharing the screen" works: messages, the message centre and the clipboard are on your screen and not on the one that others see (with a part from Dux Shell pull request 4726).
- Every message has a visible button for its menu: silence the app for a time, let it through Do Not Disturb, or clear the message. It opened with the right button of a mouse only (from Dux Shell pull request 4427). There is no Block, because nothing could undo it.
- The buttons on a message are always seen. They appeared under a mouse pointer only.
- The window that asks for an administrator writes what is asked for, such as a website, as clearly as its title.
- Holding Shut down or Restart shows clearly how far it is.
- The list of people at the sign-in screen no longer offers an empty window of options.
- Repaired as Dux Shell people reported it: issues 3879, 3883, 3931, 4735 and 4852. Taken from its pull requests, with their authors named in the commits: 4568, 4622, 4803, 4817, 4823, 4827, 4847 and 4851.
- A check on GitHub holds the French texts to the words and the style of [beonux-i18n](https://github.com/beonux/beonux-i18n).
- The part that draws the windows gives back the memory of closed windows, and a picture that does not arrive no longer blocks the others (from Dux Shell).
- A hint is always plain text, and closing the system monitor cannot stop the shell (from Dux Shell). Seven of our patches for touch are gone, because Dux Shell has the same change now.
- A message keeps its words and its colour while it fades out, and the Dock no longer asks itself for its size when its icons grow (from Dux Shell).
- French says the names of the special keys on the keyboard for fingers, and one word for one thing: Vue d’ensemble, Jumeler, Sur secteur, Appareils, Mosaïque.
- One command sets the wallpaper for the dark and the light look together: `dms ipc call wallpaper setPair <dark> <light>`.
- The lock screen covers the new photos as strongly as any other picture, so its text stays readable over a bright sun or snow.
- Return in an empty password field sends nothing, on the lock screen and in the window that asks for an administrator. It counted as a wrong password, and five of them locked the account.
- The battery has the colours of the look again, and its sign stands upright (from Dux Shell).
- The picture tool works with a finger alone: the entries of its bar can be pressed, a tap chooses a window, and the corners of the area are easier to take. It starts from the launcher and from the control centre.
- A tile of the control centre has its name on it. It showed only a symbol, and the name when the pointer stood on it.
- With several screens, none starts with an empty wallpaper any more (from Dux Shell).
- The shell offers only pictures that it can draw. A WebP picture became a substitute with the logo on it; choose one in System Settings, which turns it into PNG.
- What is saved for accessibility stands in `~/.config/beonux`, no longer in a folder "Unknown Organization".
- The picture tool has the colours of Beonux, dark and light. It was light blue.
- The launcher asks Beonux AI what it does not find, with Enter or a button. The shell finds what comes in its own folder, and starts it until a person switches it off. The image had the assistant and the launcher did not know it.
- The panel of the clock stays between the bar and the dock, and scrolls. It covered the bar on a small screen.
- 75 texts that were still in English on a French computer are in French, such as the page about the quality of the air.
- A panel goes up when the keyboard on the screen would cover the field that a person types in, such as the new task of the calendar.
- After the first touch, the rows of every menu and the filters of the launcher are at least 44 pixels high and wide. The keyboard button leaves while a panel is open.
- The launcher puts the name that was typed first, also when it is a page of System Settings.
- Asking for updates of apps loads 1.9 MB from Flathub. It loaded 55.6 MB on each day without an update.
- The keyboard on the screen opens by itself when a finger goes into a field for text, and closes when the field is left.
- The lock screen has the keyboard of the desktop: the person's own layout, with accents.
- Switch between Dusk and Porcelain and adjust contrast, motion and transparency.
- Use the compact bar, floating dock and beonux symbol mappings.
- Call this release Prodigy.
- Take every icon from beonux-icons, with no icon font.
- Verify icon names and track revisions of Dux and beonux-icons.
- Say beonux in every language, and credit Dux Modular Shell on the About page.
- Describe this release in What's New, and stop fetching the Dux release list.
- Point every link at a page that exists.
- Move the BeonuxAI plugin to [beonux-ai](https://github.com/beonux/beonux-ai).
- Take every text size and space from the golden steps in the Beonux tokens.
- Keep all text, white on the accent and status colours at 7:1 contrast or more.
- Give our own windows a name people understand and an icon on the Beonux tile.
- Leave the example plugins out of the built shell. They stay in the repository.
- Let every text size follow the size a person chose, also the letters and counts in the bar.
- Make the bar 34 high, and keep the window What's New between the bar and the dock.
- Write our name as Beonux in all text, and draw every symbol in the bar in one colour.
- Keep the buttons of What's New below its text.
- Open a short welcome at the first sign-in, in place of What's New and of the tour with four pages. What's New now follows each update.
- Give clear nights, fog, snow and storms their weather symbols, which showed a plug.
- Bring in two Dux Shell fixes: the power profile of a laptop is set even when its service starts late, and wallpaper pages glide into place on a touchpad.
- Name the place on the weather page of a new account, and leave out a country that is not known.
- Add `settings values`, which gives System Settings the values of several settings at once. It and `settings set` also know light or dark, Do Not Disturb, the volume, the microphone and the dock. `plugins describe` gives the plugins with their names.
- Let `settings values` and `settings set` also know the sound devices, the night light, the place for the weather, the pointer size, wallpapers that change by themselves and apps whose notifications are silenced.
- Set text from 21 px on in the large drawing of Beonux Sans, as other apps do. It was drawn with the small one, and too wide.
- Set the large titles in Beonux Display.
- List apps by name at each start. The launcher had another order every time.
- Give the hint in search fields, other quiet text and the days of the next month a contrast of 7:1. They had down to 2.2.
- Show a note where no music plays. The drawing of a cat came out as loose strokes.
- Give a person without a picture our bare symbol, on the lock screen and in the panels.
- Show our symbol bare, as the brand kit gives it, in the dock, the welcome, What's New and notifications. It sat in a black circle.
- Refuse, in the tests, JavaScript that the engine of Qt lacks. `settings values` used such a function and never answered.
- Open the System Settings app of [beonux-settings](https://github.com/beonux/beonux-settings) wherever the shell opened its own settings. The launcher takes its list of settings from that app. The old window stays in the repository for updates of Dux, and the built shell leaves it out.
- Keep windows that are no app, such as the welcome and the one for printing, out of the dock.
- Offer Chrome in the welcome, from Flathub. Nothing is downloaded before the click.
- Draw bold text with the real Bold of our fonts. Qt had added a second bold to it.
- Lock the screen before sleep and after a time without use, warn when the battery gets low, and show the Beonux symbol in the bar without a patch behind it.
- Follow standards v0.0.27. Diagrams say what they show, in light and dark, and a check keeps them so.
- Blur what lies behind the top bar, as behind the dock.
- Keep the clock of the lock screen in one place.
- Give windows a ring and a shadow that follow light and dark.
- Make the lock screen light in the light mode, and its text readable over any
  picture in both modes.
- Make panels solid and the top bar a little less clear, so that every text on
  them keeps a contrast of 7:1 over any wallpaper. It fell to 5.6 in light.
- Tell the window manager when a person wants no movement. The rings around
  windows kept moving.
- Change GTK 3 windows, such as those for files and printing, with light and dark.
- Say nothing when the window settings are read again, and name our own window manager on the About page.
- Say in the pill of a window which keys go with its letters.
- Keep the text on light panels, and on every error and warning, at 7:1 or more. A panel was darker than the palette, and light error messages were dark on dark red.

## Upstream notes

This file is more of a quick reference so I know what to account for before next releases.

# Next
- notifications: timed per-app popup mutes (1h / 4h) from the notification context menu
- Go core migrated to dankgo (shared log/paths/errdefs/ipc/shellapp)
- Quickshell UI embedded in the dms binary, -c / DMS_SHELL_DIR override - breaking for setups relying on ~/.config/quickshell/dms auto-discovery (XDG search removed)
- release binaries + all -git packages build with withshell; sockets/pidfiles/env names unchanged, IPC APIVersion 28 wire-compatible
- -git packages (AUR dms-shell-git, fedora, opensuse, void, debian, ubuntu) no longer install /usr/share/quickshell/dms; dms greeter install falls back to the embedded UI when the greeter package is present
- ping over the socket returns {"pong":true} instead of "pong"
- startup: embedded UI resolution is keyed by build-time .dankrev (no per-start content hashing)

# 1.5.0
- Overhauled shadows
- App ID changed to com.danklinux.dms - breaking for window rules
- Greeter stuff
- Terminal mux
- Locale overrides
- new neovim theming

# 1.4.0

- Overhauled system monitor, graphs, styling
- dbus API for plugins, KDEConnect
- new dank16 algorithm
- launcher actions, customize env, args, name, icon
- launcher v2 - omega stuff, GIF search, supa powerful
- dock on bar
- window rule manager, with IPC - #TODO verify RTL layout (niri only)

# 1.2.0

- Added clipboard and clipboard history integration
- Added swipe to dismiss notification popups and from center
- Added paste from clipboard history view - requires wtype
- Optimize surface damage of OSD & Toast
- Add monitor configurator (niri, Hyprland, MangoWC)
- **BREAKING** ghostty theme changed to ~/.config/ghostty/themes/danktheme
  - requires intervention and doc update
- Added desktop widget plugins
  - dev guidance available
  - builtin clock & dgop widgets
  - new IPC targets
- Initial RTL support/i18n
- Theme registry
- Notification persistence & history
- **BREAKING** vscode theme needs re-installed
- dms doctor cmd
- niri/hypr/mango gaps/window/border overrides
- settings search
- notification display ops on lock screen
