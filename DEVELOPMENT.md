# Verification for 0.0.2

Run `make fetch`, `make check`, `actionlint` and `make latest`. The build assembles the UI from the fork and regenerates the settings index. Run `make test-qml` with GNU find and the C locale on macOS. Use `make -C core sync-shell` to validate the embedded copy. Qt tests exercise the preview control, keyboard and pointer actions, labels and icon resolution. Python checks file names against the case-sensitive Git tree, parses changed QML and checks normal text and accent contrast against solid surfaces at 4.5 to 1.

## Review scope

The source is Dux 2.3 beta. The workbook describes an earlier shell. Review the generated paths below when the base changes.

| Surface | Source under build/shell | Session check |
| --- | --- | --- |
| Bar and workspaces | Modules/DBar | Verify 12 px insets, numbered workspaces, a 32 px strip and no collisions on a narrow output. |
| Dock | Modules/Dock | Launch, pin and switch apps, then verify the reserved space and 19 px corners. |
| Control centre | Modules/ControlCenter | Test Wi-Fi, audio and Bluetooth, then check 12 px tile corners and padding. |
| Launcher | Modals/DLauncherV2 | Search, navigate by keyboard, open an app and dismiss with Escape. |
| Appearance | Modules/Settings | Switch modes and accessibility controls. Restart and check persistence and automatic switching. |
| Alerts and indicators | Modules/Notifications and Modules/OSD | Send an actionable alert. Check volume, mute, brightness and long content. |
| Session | Modules/Lock, Modules/PowerMenu and Modals/Greeter | In a disposable VM verify unlock, authentication failures, suspend and resume. |
| Shared controls | DCommon/Widgets | Inspect fallback icons, focus rings, contrast, right-to-left layouts and 200% scaling. |

Repeat in both finishes on light and dark wallpapers at 1x and fractional scale. Check a second display, existing settings, missing icon assets and reduced motion. Inspect frame timing with the panel open.

## Outstanding validation

The macOS component run cannot establish visual parity, compositor blur, runtime loading or session security. The generated `build/review.json` lists candidate icon names, literal colours and possible upstream references per QML file. These include internal identifiers and omit dynamic strings. Review translations, plug-ins, first run, lock and greeter separately. Full visual sign-off, Linux session testing, release provenance and complete standards scoring remain open.
