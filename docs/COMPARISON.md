# This shell and Dux Shell

This shell is made from Dux Shell and brings in its changes. The table compares a new account of each. The settings of an existing account stay as they are.

| Question | Beonux shell 0.0.1 | Dux Shell at the [revision we reviewed](https://github.com/duxlabs-dev/dux-shell/tree/dbd03cadabfc0ddbcef111d22fcf2f39b8011794/quickshell) |
| :--- | :--- | :--- |
| What is in the centre of the bar? | Nothing | Music, clock and weather |
| Where is the clock? | At the right end | In the centre |
| How do I change the colours? | Light, dark, or with the sun | A ready theme, one from the wallpaper, or your own |
| What are the symbols? | An SVG of beonux-icons for each | Letters of an icon font |
| Where are the settings? | In System Settings, an app of its own | In a window of the shell |
| What does a shared screen show? | No message, no clipboard, no password | What the person set |
| Which window managers does it know? | The same. Beonux tests it with beonux-makiniri | niri, Hyprland, Sway and more |
| Do my shortcuts work? | Yes, the calls `dms ipc` are the same | Yes |

Choose Dux Shell if you want to change every part of the look, or use a window manager other than ours. Choose this one if you want it to look finished from the start.

The values are in [settings.json](../dms/settings.json) and [SettingsSpec.js](../quickshell/Common/settings/SettingsSpec.js).
