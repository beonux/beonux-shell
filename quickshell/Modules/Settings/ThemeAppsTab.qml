import QtQuick
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Modules.Settings.Widgets

Item {
    id: root

    property var parentModal: null
    property var templateDetection: []
    readonly property var neovimDarkBaseThemes: ["aquarium", "ashes", "aylin", "ayu_dark", "bearded-arc", "carbonfox", "catppuccin", "chadracula", "chadracula-evondev", "chadtain", "chocolate", "darcula-dark", "dark_horizon", "decay", "default-dark", "doomchad", "eldritch", "embark", "everblush", "everforest", "falcon", "flexoki", "flouromachine", "gatekeeper", "github_dark", "gruvbox", "gruvchad", "hiberbee", "horizon", "jabuti", "jellybeans", "kanagawa", "kanagawa-dragon", "material-darker", "material-deep-ocean", "melange", "midnight_breeze", "mito-laser", "monekai", "monochrome", "mountain", "neofusion", "nightfox", "nightlamp", "nightowl", "nord", "obsidian-ember", "oceanic-next", "onedark", "onenord", "oxocarbon", "palenight", "pastelDark", "pastelbeans", "penumbra_dark", "poimandres", "radium", "rosepine", "rxyhn", "scaryforest", "seoul256_dark", "solarized_dark", "solarized_osaka", "starlight", "sweetpastel", "tokyodark", "tokyonight", "tomorrow_night", "tundra", "vesper", "vscode_dark", "wombat", "yoru", "zenburn"]
    readonly property var neovimLightBaseThemes: ["ayu_light", "blossom_light", "catppuccin-latte", "default-light", "everforest_light", "flex-light", "flexoki-light", "github_light", "gruvbox_light", "material-lighter", "nano-light", "oceanic-light", "one_light", "onenord_light", "penumbra_light", "rosepine-dawn", "seoul256_light", "solarized_light", "sunrise_breeze", "vscode_light"]

    readonly property bool compositorTemplateEnabled: {
        switch (CompositorService.compositor) {
        case "niri":
            return SettingsData.matugenTemplateNiri;
        case "hyprland":
            return SettingsData.matugenTemplateHyprland;
        case "mango":
            return SettingsData.matugenTemplateMangowc;
        case "umbriel":
            return SettingsData.matugenTemplateUmbriel;
        default:
            return false;
        }
    }

    function setNeovimSetting(mode, key, value) {
        const settings = JSON.parse(JSON.stringify(SettingsData.matugenTemplateNeovimSettings));
        settings[mode][key] = value;
        SettingsData.set("matugenTemplateNeovimSettings", settings);
    }

    function isTemplateDetected(templateId) {
        if (!templateDetection || templateDetection.length === 0)
            return true;
        const item = templateDetection.find(i => i.id === templateId);
        return !item || item.detected !== false;
    }

    function templateDescription(templateId, baseDescription) {
        if (isTemplateDetected(templateId))
            return baseDescription;
        if (baseDescription)
            return baseDescription + " · " + I18n.tr("Not detected");
        return I18n.tr("Not detected");
    }

    function templateDescriptionColor(templateId) {
        if (isTemplateDetected(templateId))
            return Theme.surfaceVariantText;
        return Theme.warning;
    }

    ConfigInclude {
        id: colorsInclude
        includeKind: "colors"
        onFixed: {
            CacheData.set("matugenAppliedKey", "");
            Theme.generateSystemThemesFromCurrentTheme();
        }
    }

    onVisibleChanged: {
        if (visible && colorsInclude.compositorSupported)
            colorsInclude.check();
    }

    Component.onCompleted: {
        Proc.runCommand("template-check", [Proc.dmsBin, "matugen", "check"], (output, exitCode) => {
            if (exitCode !== 0)
                return;
            try {
                root.templateDetection = JSON.parse(output.trim());
            } catch (e) {}
        });
    }

    SettingsPage {
        id: mainColumn

        IncludeSetupBanner {
            include: colorsInclude
            visibleCondition: SettingsData.runDmsMatugenTemplates && root.compositorTemplateEnabled
        }

        SettingsNoteRow {
            paintBackground: false
            noteIconName: "info"
            text: I18n.tr("The below settings will modify your GTK and Qt settings. If you wish to preserve your current configurations, please back them up (%1 and %2).", "theme apps backup note, %1 and %2 are config paths").arg("qt5ct.conf|qt6ct.conf|qtengine/config.json").arg("~/.config/gtk-3.0|gtk-4.0")
        }

        SettingsDeferred {
            when: Theme.matugenAvailable

            SettingsCard {
                tab: "theme"
                tags: ["system", "app", "theming", "gtk", "qt"]
                title: I18n.tr("GTK & Qt")
                settingKey: "systemAppTheming"
                iconName: "brush"

                SettingsRow {
                    body: Row {
                        width: parent.width
                        spacing: Theme.spacingM

                        DButton {
                            width: (parent.width - Theme.spacingM) / 2
                            iconName: "settings"
                            text: I18n.tr("Apply GTK colors")
                            variant: "tonal"
                            onClicked: Theme.applyGtkColors()
                        }

                        DButton {
                            width: (parent.width - Theme.spacingM) / 2
                            iconName: "settings"
                            text: I18n.tr("Apply Qt colors")
                            variant: "tonal"
                            onClicked: Theme.applyQtColors()
                        }
                    }
                }

                SettingsRow {
                    body: StyledText {
                        text: I18n.tr('Generate baseline GTK3/4, QT5/QT6, or qtengine configurations to follow Beonux Dusk & Porcelain colors. Only needed once.<br /><br />It is recommended to configure %1 prior to applying GTK themes.', 'app theming help text, %1 is a link to adw-gtk3').arg(`<a href="https://github.com/lassekongo83/adw-gtk3" style="text-decoration:none; color:${Theme.primary};">adw-gtk3</a>`)
                        textFormat: Text.RichText
                        linkColor: Theme.primary
                        onLinkActivated: url => Qt.openUrlExternally(url)
                        font.pixelSize: Theme.fontSizeSmall
                        color: Theme.surfaceVariantText
                        wrapMode: Text.WordWrap
                        width: parent.width
                        horizontalAlignment: Text.AlignHCenter

                        MouseArea {
                            anchors.fill: parent
                            cursorShape: parent.hoveredLink ? Qt.PointingHandCursor : Qt.ArrowCursor
                            acceptedButtons: Qt.NoButton
                            propagateComposedEvents: true
                        }
                    }
                }
            }
        }

        SettingsDeferred {
            SettingsCard {
                tab: "theme"
                tags: ["applications", "portal", "dark", "terminal"]
                title: I18n.tr("Portal & terminals")
                settingKey: "applications"
                iconName: "apps"

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["portal", "sync", "dark", "mode", "xdg"]
                    settingKey: "syncModeWithPortal"
                    text: I18n.tr("Sync with portal")
                    description: I18n.tr("Light and dark mode follow and set the system color scheme", "sync with portal toggle description")
                    checked: SettingsData.syncModeWithPortal
                    onToggled: checked => SettingsData.set("syncModeWithPortal", checked)
                }

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["terminal", "dark", "always", "scheme"]
                    settingKey: "terminalsAlwaysDark"
                    text: I18n.tr("Terminals always dark")
                    checked: SettingsData.terminalsAlwaysDark
                    onToggled: checked => SettingsData.set("terminalsAlwaysDark", checked)
                }

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["terminal", "opacity", "transparency", "background", "kitty", "foot", "ghostty", "alacritty"]
                    settingKey: "terminalOpacityEnabled"
                    text: I18n.tr("Opacity")
                    checked: SettingsData.terminalOpacityEnabled
                    enabled: Theme.matugenAvailable
                    onToggled: checked => SettingsData.set("terminalOpacityEnabled", checked)
                }

                SettingsToggleSliderRow {
                    tab: "theme"
                    visible: SettingsData.terminalOpacityEnabled
                    tags: ["terminal", "opacity", "transparency", "background", "override", "interface", "style", "kitty", "foot", "ghostty", "alacritty"]
                    settingKey: "terminalOpacityOverride"
                    valueKeys: ["terminalOpacity"]
                    text: I18n.tr("Override", "verb, toggle to override the global setting for this item")
                    description: I18n.tr("Opacity")
                    sliderText: I18n.tr("Opacity")
                    checked: SettingsData.terminalOpacityOverride
                    value: SettingsData.terminalOpacity
                    minimum: SettingsData.terminalOpacityMinimum
                    maximum: 100
                    unit: "%"
                    enabled: Theme.matugenAvailable
                    onToggled: checked => SettingsData.set("terminalOpacityOverride", checked)
                    onSliderDragFinished: finalValue => SettingsData.set("terminalOpacity", finalValue)
                }

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["terminal", "palette", "ansi", "colors", "wallpaper", "intensity"]
                    settingKey: "terminalPalette"
                    text: I18n.tr("Colors from wallpaper")
                    enabled: Theme.matugenAvailable
                    checked: SettingsData.terminalPalette !== "default"
                    onToggled: checked => SettingsData.set("terminalPalette", checked ? "medium" : "default")
                }

                SettingsButtonGroupRow {
                    text: I18n.tr("Intensity")
                    description: I18n.tr("How far terminal colors shift toward the wallpaper color", "terminal wallpaper colors intensity description")
                    visible: SettingsData.terminalPalette !== "default"
                    enabled: Theme.matugenAvailable
                    model: [I18n.tr("Low"), I18n.tr("Medium"), I18n.tr("High")]
                    values: ["low", "medium", "high"]
                    value: SettingsData.terminalPalette
                    fallbackValue: "medium"
                    onValueSelected: value => SettingsData.set("terminalPalette", value)
                }
            }
        }

        SettingsDeferred {
            when: Theme.matugenAvailable

            SettingsCard {
                tab: "theme"
                tags: ["browser", "chrome", "chromium", "firefox", "zen", "theming"]
                title: I18n.tr("Browsers")
                settingKey: "browserTheming"
                iconName: "language"

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["browser", "chrome", "chromium", "brave", "edge", "helium", "policy"]
                    settingKey: "matugenChromiumPolicy"
                    text: I18n.tr("Chromium browsers")
                    description: I18n.tr("Sets the theme color in Chrome, Chromium, Brave, Edge and Helium through a system policy. Needs admin rights and locks the browser's own color picker", "chromium browsers theming toggle description")
                    checked: SettingsData.matugenChromiumPolicy
                    onToggled: checked => SettingsData.set("matugenChromiumPolicy", checked)
                }

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["browser", "firefox", "zen", "librewolf", "floorp", "userchrome", "profile"]
                    settingKey: "matugenBrowserProfiles"
                    text: I18n.tr("Firefox and Zen profiles")
                    description: I18n.tr("Adds the DMS colors to Zen and Material Fox profiles and turns on userChrome. Restart the browser to apply", "firefox and zen profiles theming toggle description")
                    checked: SettingsData.matugenBrowserProfiles
                    onToggled: checked => SettingsData.set("matugenBrowserProfiles", checked)
                }
            }
        }

        SettingsDeferred {
            when: Theme.matugenAvailable

            SettingsCard {
                tab: "theme"
                tags: ["matugen", "templates", "theming"]
                title: I18n.tr("Matugen templates")
                settingKey: "matugenTemplates"
                iconName: "auto_awesome"
                collapsible: true
                expanded: false

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["matugen", "user", "templates"]
                    settingKey: "runUserMatugenTemplates"
                    text: I18n.tr("Run user templates")
                    description: I18n.tr("Also runs the templates in your %1", "run user matugen templates toggle description, %1 is the matugen config file").arg("matugen config.toml")
                    checked: SettingsData.runUserMatugenTemplates
                    onToggled: checked => SettingsData.set("runUserMatugenTemplates", checked)
                }

                SettingsToggleRow {
                    tab: "theme"
                    tags: ["matugen", "dms", "templates"]
                    settingKey: "runDmsMatugenTemplates"
                    text: I18n.tr("Run DMS templates")
                    checked: SettingsData.runDmsMatugenTemplates
                    onToggled: checked => SettingsData.set("runDmsMatugenTemplates", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "gtk", "template"]
                    settingKey: "matugenTemplateGtk"
                    text: "GTK"
                    description: root.templateDescription("gtk", "")
                    descriptionColor: root.templateDescriptionColor("gtk")
                    checked: SettingsData.matugenTemplateGtk
                    onToggled: checked => SettingsData.set("matugenTemplateGtk", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "niri", "template"]
                    settingKey: "matugenTemplateNiri"
                    text: "niri"
                    description: root.templateDescription("niri", "")
                    descriptionColor: root.templateDescriptionColor("niri")
                    checked: SettingsData.matugenTemplateNiri
                    onToggled: checked => SettingsData.set("matugenTemplateNiri", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "hyprland", "template"]
                    settingKey: "matugenTemplateHyprland"
                    text: "Hyprland"
                    description: root.templateDescription("hyprland", "")
                    descriptionColor: root.templateDescriptionColor("hyprland")
                    checked: SettingsData.matugenTemplateHyprland
                    onToggled: checked => SettingsData.set("matugenTemplateHyprland", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "mangowc", "template"]
                    settingKey: "matugenTemplateMangowc"
                    text: "mangowc"
                    description: root.templateDescription("mangowc", "")
                    descriptionColor: root.templateDescriptionColor("mangowc")
                    checked: SettingsData.matugenTemplateMangowc
                    onToggled: checked => SettingsData.set("matugenTemplateMangowc", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "umbriel", "template"]
                    settingKey: "matugenTemplateUmbriel"
                    text: "Umbriel"
                    description: root.templateDescription("umbriel", "")
                    descriptionColor: root.templateDescriptionColor("umbriel")
                    checked: SettingsData.matugenTemplateUmbriel
                    onToggled: checked => SettingsData.set("matugenTemplateUmbriel", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "qt5ct", "template"]
                    settingKey: "matugenTemplateQt5ct"
                    text: "qt5ct"
                    description: root.templateDescription("qt5ct", "")
                    descriptionColor: root.templateDescriptionColor("qt5ct")
                    checked: SettingsData.matugenTemplateQt5ct
                    onToggled: checked => SettingsData.set("matugenTemplateQt5ct", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "qt6ct", "template"]
                    settingKey: "matugenTemplateQt6ct"
                    text: "qt6ct"
                    description: root.templateDescription("qt6ct", "")
                    descriptionColor: root.templateDescriptionColor("qt6ct")
                    checked: SettingsData.matugenTemplateQt6ct
                    onToggled: checked => SettingsData.set("matugenTemplateQt6ct", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "qtengine", "template", "qt"]
                    settingKey: "matugenTemplateQtengine"
                    text: "qtengine"
                    description: root.templateDescription("qtengine", "")
                    descriptionColor: root.templateDescriptionColor("qtengine")
                    checked: SettingsData.matugenTemplateQtengine
                    onToggled: checked => SettingsData.set("matugenTemplateQtengine", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "fcitx5", "input", "template"]
                    settingKey: "matugenTemplateFcitx5"
                    text: "Fcitx5"
                    description: root.templateDescription("fcitx5", "")
                    descriptionColor: root.templateDescriptionColor("fcitx5")
                    checked: SettingsData.matugenTemplateFcitx5
                    onToggled: checked => SettingsData.set("matugenTemplateFcitx5", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "firefox", "template"]
                    settingKey: "matugenTemplateFirefox"
                    text: "Firefox"
                    description: root.templateDescription("firefox", "")
                    descriptionColor: root.templateDescriptionColor("firefox")
                    checked: SettingsData.matugenTemplateFirefox
                    onToggled: checked => SettingsData.set("matugenTemplateFirefox", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "pywalfox", "template"]
                    settingKey: "matugenTemplatePywalfox"
                    text: "pywalfox"
                    description: root.templateDescription("pywalfox", "")
                    descriptionColor: root.templateDescriptionColor("pywalfox")
                    checked: SettingsData.matugenTemplatePywalfox
                    onToggled: checked => SettingsData.set("matugenTemplatePywalfox", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "zenbrowser", "template"]
                    settingKey: "matugenTemplateZenBrowser"
                    text: "zenbrowser"
                    description: root.templateDescription("zenbrowser", "")
                    descriptionColor: root.templateDescriptionColor("zenbrowser")
                    checked: SettingsData.matugenTemplateZenBrowser
                    onToggled: checked => SettingsData.set("matugenTemplateZenBrowser", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "vesktop", "discord", "template"]
                    settingKey: "matugenTemplateVesktop"
                    text: "vesktop"
                    description: root.templateDescription("vesktop", "")
                    descriptionColor: root.templateDescriptionColor("vesktop")
                    checked: SettingsData.matugenTemplateVesktop
                    onToggled: checked => SettingsData.set("matugenTemplateVesktop", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "vencord", "discord", "template"]
                    settingKey: "matugenTemplateVencord"
                    text: "vencord"
                    description: root.templateDescription("vencord", "")
                    descriptionColor: root.templateDescriptionColor("vencord")
                    checked: SettingsData.matugenTemplateVencord
                    onToggled: checked => SettingsData.set("matugenTemplateVencord", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "equicord", "discord", "template"]
                    settingKey: "matugenTemplateEquicord"
                    text: "equicord"
                    description: root.templateDescription("equicord", "")
                    descriptionColor: root.templateDescriptionColor("equicord")
                    checked: SettingsData.matugenTemplateEquicord
                    onToggled: checked => SettingsData.set("matugenTemplateEquicord", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "betterdiscord", "discord", "template"]
                    settingKey: "matugenTemplateBetterDiscord"
                    text: "BetterDiscord"
                    description: root.templateDescription("betterdiscord", "")
                    descriptionColor: root.templateDescriptionColor("betterdiscord")
                    checked: SettingsData.matugenTemplateBetterDiscord
                    onToggled: checked => SettingsData.set("matugenTemplateBetterDiscord", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "equibop", "discord", "template"]
                    settingKey: "matugenTemplateEquibop"
                    text: "equibop"
                    description: root.templateDescription("equibop", "")
                    descriptionColor: root.templateDescriptionColor("equibop")
                    checked: SettingsData.matugenTemplateEquibop
                    onToggled: checked => SettingsData.set("matugenTemplateEquibop", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "ghostty", "terminal", "template"]
                    settingKey: "matugenTemplateGhostty"
                    text: "Ghostty"
                    description: root.templateDescription("ghostty", "")
                    descriptionColor: root.templateDescriptionColor("ghostty")
                    checked: SettingsData.matugenTemplateGhostty
                    onToggled: checked => SettingsData.set("matugenTemplateGhostty", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "kitty", "terminal", "template"]
                    settingKey: "matugenTemplateKitty"
                    text: "kitty"
                    description: root.templateDescription("kitty", "")
                    descriptionColor: root.templateDescriptionColor("kitty")
                    checked: SettingsData.matugenTemplateKitty
                    onToggled: checked => SettingsData.set("matugenTemplateKitty", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "foot", "terminal", "template"]
                    settingKey: "matugenTemplateFoot"
                    text: "foot"
                    description: root.templateDescription("foot", "")
                    descriptionColor: root.templateDescriptionColor("foot")
                    checked: SettingsData.matugenTemplateFoot
                    onToggled: checked => SettingsData.set("matugenTemplateFoot", checked)
                }

                SettingsDivider {
                    visible: neovimThemeToggle.visible && neovimThemeToggle.checked
                }

                SettingsToggleRow {
                    id: neovimThemeToggle
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "neovim", "terminal", "template"]
                    settingKey: "matugenTemplateNeovim"
                    text: "neovim"
                    description: root.templateDescription("nvim", I18n.tr("Beonux Dusk / Porcelain Neovim theme via %1").arg("https://github.com/sebastienrousseau/dotfiles"))
                    descriptionColor: root.templateDescriptionColor("nvim")
                    checked: SettingsData.matugenTemplateNeovim
                    onToggled: checked => SettingsData.set("matugenTemplateNeovim", checked)
                }

                SettingsDropdownRow {
                    enabled: neovimThemeToggle.visible && neovimThemeToggle.checked
                    text: I18n.tr("Dark mode base")
                    tab: "theme"
                    tags: ["matugen", "neovim", "terminal", "template"]
                    settingKey: "matugenTemplateNeovimSettings"
                    resetKeys: []
                    currentValue: SettingsData.matugenTemplateNeovimSettings?.dark?.baseTheme ?? "github_dark"
                    options: root.neovimDarkBaseThemes.concat(root.neovimLightBaseThemes)
                    enableFuzzySearch: true
                    onValueChanged: value => root.setNeovimSetting("dark", "baseTheme", value)
                }

                SettingsDropdownRow {
                    enabled: neovimThemeToggle.visible && neovimThemeToggle.checked
                    text: I18n.tr("Light mode base")
                    tab: "theme"
                    tags: ["matugen", "neovim", "terminal", "template"]
                    settingKey: "matugenTemplateNeovimSettings"
                    resetKeys: []
                    currentValue: SettingsData.matugenTemplateNeovimSettings?.light?.baseTheme ?? "github_light"
                    options: root.neovimLightBaseThemes.concat(root.neovimDarkBaseThemes)
                    enableFuzzySearch: true
                    onValueChanged: value => root.setNeovimSetting("light", "baseTheme", value)
                }

                SettingsSliderRow {
                    enabled: neovimThemeToggle.visible && neovimThemeToggle.checked
                    text: I18n.tr("Dark mode harmony")
                    tags: ["matugen", "neovim", "terminal", "template", "tint"]
                    settingKey: "matugenTemplateNeovimSettings"
                    resetKeys: []
                    minimum: 0
                    maximum: 100
                    value: (SettingsData.matugenTemplateNeovimSettings?.dark?.harmony ?? 0.5) * 100
                    onSliderValueChanged: value => root.setNeovimSetting("dark", "harmony", value / 100)
                }

                SettingsSliderRow {
                    enabled: neovimThemeToggle.visible && neovimThemeToggle.checked
                    text: I18n.tr("Light mode harmony")
                    tags: ["matugen", "neovim", "terminal", "template", "tint"]
                    settingKey: "matugenTemplateNeovimSettings"
                    resetKeys: []
                    minimum: 0
                    maximum: 100
                    value: (SettingsData.matugenTemplateNeovimSettings?.light?.harmony ?? 0.5) * 100
                    onSliderValueChanged: value => root.setNeovimSetting("light", "harmony", value / 100)
                }

                SettingsToggleRow {
                    enabled: neovimThemeToggle.visible && neovimThemeToggle.checked
                    text: I18n.tr("Follow DMS background color")
                    tags: ["matugen", "neovim", "terminal", "template"]
                    settingKey: "matugenTemplateNeovimSetBackground"
                    checked: SettingsData.matugenTemplateNeovimSetBackground ?? true
                    onToggled: checked => SettingsData.set("matugenTemplateNeovimSetBackground", checked)
                }

                SettingsDivider {
                    visible: neovimThemeToggle.visible && neovimThemeToggle.checked
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "alacritty", "terminal", "template"]
                    settingKey: "matugenTemplateAlacritty"
                    text: "Alacritty"
                    description: root.templateDescription("alacritty", "")
                    descriptionColor: root.templateDescriptionColor("alacritty")
                    checked: SettingsData.matugenTemplateAlacritty
                    onToggled: checked => SettingsData.set("matugenTemplateAlacritty", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "wezterm", "terminal", "template"]
                    settingKey: "matugenTemplateWezterm"
                    text: "WezTerm"
                    description: root.templateDescription("wezterm", "")
                    descriptionColor: root.templateDescriptionColor("wezterm")
                    checked: SettingsData.matugenTemplateWezterm
                    onToggled: checked => SettingsData.set("matugenTemplateWezterm", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "dgop", "template"]
                    settingKey: "matugenTemplateDgop"
                    text: "dgop"
                    description: root.templateDescription("dgop", "")
                    descriptionColor: root.templateDescriptionColor("dgop")
                    checked: SettingsData.matugenTemplateDgop
                    onToggled: checked => SettingsData.set("matugenTemplateDgop", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "kcolorscheme", "kde", "template"]
                    settingKey: "matugenTemplateKcolorscheme"
                    text: "KColorScheme"
                    description: root.templateDescription("kcolorscheme", "")
                    descriptionColor: root.templateDescriptionColor("kcolorscheme")
                    checked: SettingsData.matugenTemplateKcolorscheme
                    onToggled: checked => SettingsData.set("matugenTemplateKcolorscheme", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "vscode", "code", "template"]
                    settingKey: "matugenTemplateVscode"
                    text: "VS Code"
                    description: root.templateDescription("vscode", I18n.tr("Requires the DMS Theme extension from the editor marketplace", "vscode matugen template description"))
                    descriptionColor: root.templateDescriptionColor("vscode")
                    checked: SettingsData.matugenTemplateVscode
                    onToggled: checked => SettingsData.set("matugenTemplateVscode", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "emacs", "template"]
                    settingKey: "matugenTemplateEmacs"
                    text: "Emacs"
                    description: root.templateDescription("emacs", "")
                    descriptionColor: root.templateDescriptionColor("emacs")
                    checked: SettingsData.matugenTemplateEmacs
                    onToggled: checked => SettingsData.set("matugenTemplateEmacs", checked)
                }

                SettingsToggleRow {
                    enabled: SettingsData.runDmsMatugenTemplates
                    tab: "theme"
                    tags: ["matugen", "zed", "template"]
                    settingKey: "matugenTemplateZed"
                    text: "Zed"
                    description: root.templateDescription("zed", "")
                    descriptionColor: root.templateDescriptionColor("zed")
                    checked: SettingsData.matugenTemplateZed
                    onToggled: checked => SettingsData.set("matugenTemplateZed", checked)
                }
            }
        }
    }
}
