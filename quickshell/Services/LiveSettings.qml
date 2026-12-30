pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.UPower
import qs.Common

// What System Settings reads and writes besides the settings of SettingsData: things that are happening now, and those
// that take more than one value to change. `settings values` and `settings set` use this table.
Singleton {
    id: root

    readonly property var table: ({
            "appearance": {
                read: () => SessionData.themeModeAutoEnabled ? "sun" : Theme.isLightMode ? "light" : "dark",
                write: value => {
                    if (value === "sun")
                        return root.followSunWithLook();
                    if (!["light", "dark"].includes(value))
                        return false;
                    SessionData.setThemeModeAutoEnabled(false);
                    Theme.setLightMode(value === "light", true, true);
                    return true;
                }
            },
            "doNotDisturb": {
                read: () => SessionData.doNotDisturb,
                write: value => {
                    if (!["true", "false"].includes(value))
                        return false;
                    SessionData.setDoNotDisturb(value === "true");
                    return true;
                }
            },
            "volume": {
                read: () => AudioService.sink?.audio ? AudioService.sinkVolumePercent : undefined,
                write: value => AudioService.setVolume(parseInt(value)).startsWith("Volume set")
            },
            "microphone": {
                read: () => AudioService.source?.audio ? Math.round(AudioService.source.audio.volume * 100) : undefined,
                write: value => !isNaN(parseInt(value)) && AudioService.setMicVolume(parseInt(value)).startsWith("Microphone volume set")
            },
            "dockHides": {
                read: () => {
                    const dock = SettingsData.dockConfigs[0];
                    return !dock ? undefined : dock.autoHide ? "always" : dock.smartAutoHide ? "covered" : "never";
                },
                write: value => ["never", "covered", "always"].includes(value) && root.changeDock({
                        autoHide: value === "always",
                        smartAutoHide: value === "covered"
                    })
            },
            "dockIconSize": {
                read: () => SettingsData.dockConfigs[0]?.iconSize,
                write: value => ["29", "39", "55"].includes(value) && root.changeDock({
                        iconSize: Number(value)
                    })
            },
            "dockShowsOpenApps": {
                read: () => SettingsData.dockConfigs[0]?.showRunningApps,
                write: value => ["true", "false"].includes(value) && root.changeDock({
                        showRunningApps: value === "true"
                    })
            },
            // The night light. "sunset" follows the sun, as "sun" does for light and dark.
            "nightLight": {
                read: () => {
                    if (!NightModeService.gammaControlAvailable)
                        return undefined;
                    if (!SessionData.nightModeEnabled)
                        return "never";
                    return !SessionData.nightModeAutoEnabled ? "always" : SessionData.nightModeAutoMode === "location" ? "sunset" : "evening";
                },
                write: value => ["never", "always", "evening", "sunset"].includes(value) && NightModeService.gammaControlAvailable && root.setNightLight(value)
            },
            // From 0, hardly warmer (6000 K), to 100, deep red (1200 K).
            "nightWarmth": {
                read: () => NightModeService.gammaControlAvailable ? Math.min(100, Math.max(0, Math.round((6000 - SessionData.nightModeTemperature) / 48))) : undefined,
                write: value => {
                    if (!/^\d{1,3}$/.test(value) || Number(value) > 100)
                        return false;
                    SessionData.setNightModeTemperature(6000 - 48 * Number(value));
                    return true;
                }
            },
            // Written as "latitude,longitude,name".
            "weatherPlace": {
                read: () => SettingsData.useAutoLocation ? "" : SessionData.weatherLocation,
                write: value => root.setPlace(value)
            },
            "increaseContrast": {
                read: () => Theme.ceramicPreferences.increaseContrast,
                write: value => {
                    if (!["true", "false"].includes(value))
                        return false;
                    Theme.ceramicPreferences.increaseContrast = value === "true";
                    return true;
                }
            },
            "pointerSize": {
                read: () => SettingsData.cursorSettings.size || 24,
                write: value => {
                    if (!["24", "32", "48", "64"].includes(value))
                        return false;
                    SettingsData.setCursorSize(Number(value));
                    return true;
                }
            },
            // How often the picture changes, in seconds.
            "pictureChanges": {
                read: () => SessionData.wallpaperCyclingEnabled ? SessionData.wallpaperCyclingInterval : 0,
                write: value => ["0", "600", "3600", "86400"].includes(value) && root.changePicture(Number(value))
            },
            "pictureFolder": {
                read: () => SessionData.wallpaperCyclingFolderPath,
                write: value => {
                    if (!value.startsWith("/"))
                        return false;
                    WallpaperCyclingService.cycleFromFolder("", value);
                    return true;
                }
            },
            "speaker": {
                read: () => root.devices(AudioService.availableSinks(), AudioService.sink),
                write: name => root.useDevice(AudioService.availableSinks(), name, node => AudioService.setSink(node))
            },
            "recorder": {
                read: () => root.devices(root.recorders(), AudioService.source),
                write: name => root.useDevice(root.recorders(), name, node => AudioService.setSource(node))
            },
            "powerMode": {
                read: () => PowerProfileWatcher.available ? PowerProfiles.profile : undefined,
                write: value => ["0", "1", "2"].includes(value) && root.setPowerMode(Number(value))
            },
            // Apps that may not interrupt. Written as "+id,name" or "-id,name".
            "quietApps": {
                read: () => (SettingsData.notificationRules ?? []).filter(rule => rule.field === "desktopEntry" && SettingsData.isAppMuted("", rule.pattern)).map(rule => rule.pattern),
                write: value => root.setQuiet(value)
            }
        })

    function changeDock(updates) {
        const dock = SettingsData.dockConfigs[0];
        if (!dock)
            return false;
        SettingsData.updateDockConfig(dock.id, updates);
        return true;
    }

    // The sun of the chosen place, or of the city of the time zone. Nobody is asked, and nothing is looked up.
    function moveSun() {
        const own = SessionData.weatherCoordinates.split(",").map(Number);
        const city = SettingsData.useAutoLocation ? ClockPlaceService.here() : null;
        const [latitude, longitude] = city ? [city.latitude, city.longitude] : own;
        if (isNaN(latitude) || isNaN(longitude))
            return false;
        SessionData.setNightModeUseIPLocation(false);
        SessionData.setLatitude(latitude);
        SessionData.setLongitude(longitude);
        return true;
    }

    function followSunWithLook() {
        if (!moveSun())
            return false;
        SessionData.setThemeModeAutoMode("location");
        SessionData.setThemeModeAutoEnabled(true);
        return true;
    }

    function setNightLight(when) {
        if (when === "never") {
            NightModeService.disableNightMode();
            return true;
        }
        if (when === "sunset" && !moveSun())
            return false;
        if (when !== "always")
            SessionData.setNightModeAutoMode(when === "sunset" ? "location" : "time");
        SessionData.setNightModeAutoEnabled(when !== "always");
        NightModeService.enableNightMode();
        return true;
    }

    function setPlace(value) {
        const [latitude, longitude, ...name] = value.split(",");
        const place = name.join(",").trim();
        const fits = (text, end) => text.trim() !== "" && Math.abs(Number(text)) <= end;
        if (!place || !fits(latitude, 90) || !fits(longitude ?? "", 180))
            return false;
        SettingsData.set("useAutoLocation", false);
        SessionData.setWeatherLocation(place, `${Number(latitude)},${Number(longitude)}`);
        // Whatever follows the sun does so at the new place.
        if (table.nightLight.read() === "sunset" || SessionData.themeModeAutoEnabled)
            moveSun();
        return true;
    }

    function changePicture(seconds) {
        if (seconds > 0) {
            SessionData.setWallpaperCyclingMode("interval");
            SessionData.setWallpaperCyclingInterval(seconds);
        }
        SessionData.setWallpaperCyclingEnabled(seconds > 0);
        return true;
    }

    function recorders() {
        const hidden = SessionData.hiddenInputDeviceNames ?? [];
        // A monitor plays back what a speaker plays. It is not a microphone.
        return AudioService.pipewireNodes.filter(node => node.audio && !node.isSink && !node.isStream && !node.name.endsWith(".monitor") && !hidden.includes(node.name));
    }

    function devices(nodes, current) {
        // PipeWire makes this one up when there is no sound card.
        return nodes.filter(node => node.name !== "auto_null").map(node => ({
                    id: node.name,
                    name: AudioService.displayName(node) || node.name,
                    used: node.name === current?.name
                }));
    }

    function useDevice(nodes, name, use) {
        const node = nodes.find(node => node.name === name);
        return node !== undefined && use(node) === true;
    }

    // With a battery there is one mode for the cable and one without it, so the one in use now is remembered.
    function setPowerMode(mode) {
        if (!PowerProfileWatcher.availableProfiles.includes(mode))
            return false;
        if (BatteryService.batteryAvailable)
            SettingsData.set(BatteryService.isPluggedIn ? "acProfileName" : "batteryProfileName", String(mode));
        return PowerProfiles.profile === mode || PowerProfileWatcher.applyProfile(mode);
    }

    // Some apps send their name and others their id, so there is a rule for each.
    function setQuiet(value) {
        const [, sign, id, name] = value.match(/^([+-])([^,]+),(.+)$/) ?? [];
        if (!sign)
            return false;
        for (const [app, entry] of [["", id], [name, ""]]) {
            if (sign === "-")
                SettingsData.removeMuteRuleForApp(app, entry);
            else if (!SettingsData.isAppMuted(app, entry))
                SettingsData.addMuteRuleForApp(app, entry, 0);
        }
        return true;
    }
}
