# Choosing a shell

The comparison uses the [reviewed Dux revision](https://github.com/duxlabs-dev/dux-shell/tree/8be3a2b947a1679aa8344c078134ab3390c168a4/quickshell) and a fresh Beonux profile. Existing profiles can override the layout.

| Decision | Beonux shell 0.0.1 | Dux at the reviewed revision |
| :--- | :--- | :--- |
| What goes in the centre of the bar? | Empty by default | Music, clock and weather |
| Where is the clock? | Right edge | Centre |
| How do I change colour? | Select Dusk or Porcelain | Choose a stock, dynamic or custom theme |
| Which icons appear? | Beonux by mode, with a drawing for every symbol and no icon font | System theme by default |
| How large are dock icons? | 44 px at comfortable density | 42 px at comfortable density |
| Can I reuse existing bindings? | Uses the Dux IPC targets | Provides the Dux IPC targets |

Check [bar and icon defaults](../quickshell/Common/settings/SettingsSpec.js), [density presets](../quickshell/Common/settings/DensityPresets.js), [appearance controls](../quickshell/Modules/Settings/ThemeColorsTab.qml) and [IPC handlers](../quickshell/DMSShellIPC.qml). Compare the corresponding files under the upstream link above.

The compositor is a separate choice. niri arranges windows and handles shortcuts. The shell draws the controls and responds to those shortcuts.
