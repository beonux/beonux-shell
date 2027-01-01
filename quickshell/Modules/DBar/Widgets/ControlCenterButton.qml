pragma ComponentBehavior: Bound
import QtQuick
import Quickshell
import qs.Common
import qs.Modules.Plugins
import qs.Services
import qs.DCommon.Widgets
import "../../../DCommon/Common/WheelInput.js" as WheelInput
import "../BarScroll.js" as BarScroll

BasePill {
    id: root

    property bool isActive: false
    property var popoutTarget: null
    property var widgetData: null
    property string screenName: ""
    property bool showNetworkIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showNetworkIcon")
    property bool showBluetoothIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showBluetoothIcon")
    property bool showAudioIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showAudioIcon")
    property bool showAudioPercent: SettingsData.widgetOption("controlCenterButton", widgetData, "showAudioPercent")
    property bool showVpnIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showVpnIcon")
    property bool showBrightnessIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showBrightnessIcon")
    property bool showBrightnessPercent: SettingsData.widgetOption("controlCenterButton", widgetData, "showBrightnessPercent")
    property bool showMicIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showMicIcon")
    property bool showMicPercent: SettingsData.widgetOption("controlCenterButton", widgetData, "showMicPercent")
    property bool showBatteryIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showBatteryIcon")
    property bool showPrinterIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showPrinterIcon")
    property bool showScreenSharingIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showScreenSharingIcon")
    property bool showIdleInhibitorIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showIdleInhibitorIcon")
    property bool showDoNotDisturbIcon: SettingsData.widgetOption("controlCenterButton", widgetData, "showDoNotDisturbIcon")
    property bool scrollEnabled: SettingsData.widgetOption("controlCenterButton", widgetData, "scrollEnabled")
    property real touchpadThreshold: 100
    property real micAccumulator: 0
    property real volumeAccumulator: 0
    property real brightnessAccumulator: 0
    readonly property real vIconSize: Theme.barIconSize(root.barThickness, -4, root.barConfig?.maximizeWidgetIcons, root.barConfig?.iconScale)
    property var _hRow: null
    property var _vCol: null
    property var _hAudio: null
    property var _hBrightness: null
    property var _hMic: null
    property var _vAudio: null
    property var _vBrightness: null
    property var _vMic: null
    property var _interactionDelegates: []
    readonly property var defaultControlCenterGroupOrder: ["network", "vpn", "bluetooth", "audio", "microphone", "brightness", "battery", "printer", "screenSharing", "idleInhibitor", "doNotDisturb"]
    readonly property var effectiveControlCenterGroupOrder: controlCenterGroupOrderInUse()
    readonly property var controlCenterRenderModel: currentControlCenterRenderModel()
    readonly property var visibleControlGroups: controlCenterRenderModel.filter(entry => entry.visible)

    // Someone who shares their screen sees it here, also when alerts stay on meanwhile.
    Ref {
        service: PrivacyService
        active: root.showScreenSharingIcon
    }

    onIsVerticalOrientationChanged: root.clearInteractionRefs()

    onWheel: function (wheelEvent) {
        if (!root.scrollEnabled || WheelInput.isHorizontal(wheelEvent))
            return;
        const delta = wheelEvent.angleDelta.y;
        if (delta === 0) {
            if (wheelEvent.phase === Qt.ScrollEnd) {
                micAccumulator = 0;
                volumeAccumulator = 0;
                brightnessAccumulator = 0;
            }
            return;
        }

        root.refreshInteractionRefs();

        const rootX = wheelEvent.x - root.leftMargin;
        const rootY = wheelEvent.y - root.topMargin;
        let handled = false;

        if (root.isVerticalOrientation && _vCol) {
            const pos = root.mapToItem(_vCol, rootX, rootY);
            if (_vBrightness?.visible && pos.y >= _vBrightness.y && pos.y < _vBrightness.y + _vBrightness.height) {
                handled = root.handleBrightnessWheel(wheelEvent, delta);
            } else if (_vMic?.visible && pos.y >= _vMic.y && pos.y < _vMic.y + _vMic.height) {
                handled = root.handleMicWheel(wheelEvent, delta);
            } else {
                handled = root.handleVolumeWheel(wheelEvent, delta);
            }
        } else if (_hRow) {
            const pos = root.mapToItem(_hRow, rootX, rootY);
            if (_hBrightness?.visible && pos.x >= _hBrightness.x && pos.x < _hBrightness.x + _hBrightness.width) {
                handled = root.handleBrightnessWheel(wheelEvent, delta);
            } else if (_hMic?.visible && pos.x >= _hMic.x && pos.x < _hMic.x + _hMic.width) {
                handled = root.handleMicWheel(wheelEvent, delta);
            } else {
                handled = root.handleVolumeWheel(wheelEvent, delta);
            }
        } else {
            handled = root.handleVolumeWheel(wheelEvent, delta);
        }
        wheelEvent.accepted = handled;
    }

    onRightClicked: function (rootX, rootY) {
        root.refreshInteractionRefs();

        if (root.isVerticalOrientation && _vCol) {
            const pos = root.mapToItem(_vCol, rootX, rootY);
            if (_vAudio?.visible && pos.y >= _vAudio.y && pos.y < _vAudio.y + _vAudio.height) {
                AudioService.toggleMute();
                return;
            }
            if (_vMic?.visible && pos.y >= _vMic.y && pos.y < _vMic.y + _vMic.height) {
                AudioService.toggleMicMute();
                return;
            }
        } else if (_hRow) {
            const pos = root.mapToItem(_hRow, rootX, rootY);
            if (_hAudio?.visible && pos.x >= _hAudio.x && pos.x < _hAudio.x + _hAudio.width) {
                AudioService.toggleMute();
                return;
            }
            if (_hMic?.visible && pos.x >= _hMic.x && pos.x < _hMic.x + _hMic.width) {
                AudioService.toggleMicMute();
                return;
            }
        }
    }

    Loader {
        active: root.showPrinterIcon
        sourceComponent: Component {
            Ref {
                service: CupsService
            }
        }
    }

    function networkIconName() {
        if (NetworkService.wifiToggling)
            return "sync";
        switch (NetworkService.networkStatus) {
        case "ethernet":
            return "lan";
        case "cellular":
            return "network_cell";
        case "vpn":
            return NetworkService.ethernetConnected ? "lan" : (NetworkService.cellularConnected ? "network_cell" : NetworkService.wifiSignalIcon);
        default:
            return NetworkService.wifiSignalIcon;
        }
    }

    function networkIconColor() {
        if (NetworkService.wifiToggling)
            return Theme.widgetActiveIconColor;
        if (NetworkService.isConnecting && !NetworkService.ethernetConnected)
            return Theme.widgetActiveIconColor;
        return Theme.widgetIconColor;
    }

    // One colour for every symbol, as on macOS. Only what needs attention stands out.
    function groupIconColor(id) {
        switch (id) {
        case "screenSharing":
            return Theme.widgetActiveIconColor;
        case "network":
            return networkIconColor();
        case "bluetooth":
            return BluetoothService.connecting ? Theme.widgetActiveIconColor : Theme.widgetIconColor;
        case "battery":
            return batteryIconColor();
        default:
            return Theme.widgetIconColor;
        }
    }

    function isIconBlinking(id) {
        if (id === "network")
            return NetworkService.isWifiConnecting;
        if (id === "bluetooth")
            return BluetoothService.connecting;
        return false;
    }

    function micIconName() {
        if (!AudioService.source?.audio)
            return "mic";
        if (AudioService.source.audio.muted || AudioService.source.audio.volume === 0)
            return "mic_off";
        return "mic";
    }

    function audioIconColor() {
        if (AudioService.sinkSilent)
            return Theme.widgetInactiveIconColor;
        return Theme.widgetIconColor;
    }

    function currentBrightnessIconName() {
        const deviceName = effectiveBrightnessDevice();
        return BrightnessService.brightnessIconName(BrightnessService.currentDeviceInfoByName(deviceName), BrightnessService.deviceBrightnessFor(deviceName));
    }

    function brightnessTargets() {
        const pinned = BrightnessService.screenPinnedDevices(root.parentScreen ?? root.screenName);
        if (pinned.length > 0)
            return pinned;
        const targets = BrightnessService.screenBrightnessTargets(root.parentScreen ?? root.screenName);
        return targets.length > 0 ? targets : [BrightnessService.defaultBrightnessDevice()];
    }

    function effectiveBrightnessDevice() {
        return brightnessTargets()[0];
    }

    function stepWheelAccumulator(accumulatorKey, wheelEvent, delta) {
        const isTouchpad = WheelInput.isTouchpad(wheelEvent);
        if (isTouchpad && wheelEvent.phase === Qt.ScrollBegin)
            root[accumulatorKey] = 0;
        const res = BarScroll.stepAccumulator(root[accumulatorKey], delta, isTouchpad ? touchpadThreshold : 120);
        root[accumulatorKey] = res.remainder;
        return {
            units: res.units,
            sign: res.sign,
            isTouchpad: isTouchpad
        };
    }

    function handleVolumeWheel(wheelEvent, delta) {
        if (!AudioService.sink?.audio)
            return false;

        const res = stepWheelAccumulator("volumeAccumulator", wheelEvent, delta);
        if (res.units <= 0)
            return true;
        const step = res.isTouchpad ? res.units : Math.max(1, AudioService.wheelVolumeStep) * res.units;
        AudioService.adjustDefaultSinkVolume(step, res.sign);
        return true;
    }

    function handleMicWheel(wheelEvent, delta) {
        if (!AudioService.source?.audio)
            return false;

        const res = stepWheelAccumulator("micAccumulator", wheelEvent, delta);
        if (res.units <= 0)
            return true;
        const step = res.isTouchpad ? res.units : 5 * res.units;
        const currentVolume = AudioService.source.audio.volume * 100;
        const newVolume = res.sign > 0 ? Math.min(100, currentVolume + step) : Math.max(0, currentVolume - step);
        AudioService.source.audio.muted = false;
        AudioService.source.audio.volume = newVolume / 100;
        AudioService.micVolumeChanged();
        return true;
    }

    function handleBrightnessWheel(wheelEvent, delta) {
        if (!BrightnessService.brightnessAvailable)
            return false;

        const res = stepWheelAccumulator("brightnessAccumulator", wheelEvent, delta);
        if (res.units <= 0)
            return true;
        const step = res.isTouchpad ? res.units : Math.max(1, root.barConfig?.scrollBrightnessStep ?? 5) * res.units;
        return BrightnessService.adjustScreenBrightness(root.parentScreen ?? root.screenName, step, res.sign);
    }

    function brightnessShare() {
        const deviceName = effectiveBrightnessDevice();
        if (!deviceName) {
            return;
        }
        return BrightnessService.deviceBrightnessFor(deviceName) / 100;
    }

    function batteryIconColor() {
        if (!BatteryService.batteryAvailable)
            return Theme.widgetIconColor;
        if (BatteryService.isLowBattery && !BatteryService.isCharging)
            return Theme.error;
        if (BatteryService.isCharging || BatteryService.isPluggedIn)
            return Theme.widgetActiveIconColor;
        return Theme.widgetIconColor;
    }

    function hasPrintJobs() {
        return CupsService.totalJobCount() > 0;
    }

    function controlCenterIconSize() {
        return Theme.barIconSize(root.barThickness, -4, root.barConfig?.maximizeWidgetIcons, root.barConfig?.iconScale);
    }

    function controlCenterGroupOrderInUse() {
        const knownIds = root.defaultControlCenterGroupOrder;
        const savedOrder = root.widgetData?.controlCenterGroupOrder;
        const result = [];
        const seen = {};

        if (savedOrder && typeof savedOrder.length === "number") {
            for (let i = 0; i < savedOrder.length; ++i) {
                const groupId = savedOrder[i];
                if (knownIds.indexOf(groupId) === -1 || seen[groupId])
                    continue;

                seen[groupId] = true;
                result.push(groupId);
            }
        }

        for (let i = 0; i < knownIds.length; ++i) {
            const groupId = knownIds[i];
            if (seen[groupId])
                continue;

            seen[groupId] = true;
            result.push(groupId);
        }

        return result;
    }

    function isGroupVisible(groupId) {
        switch (groupId) {
        case "screenSharing":
            return root.showScreenSharingIcon && PrivacyService.screensharingActive;
        case "network":
            return root.showNetworkIcon && NetworkService.networkAvailable;
        case "vpn":
            return root.showVpnIcon && NetworkService.vpnAvailable && NetworkService.vpnConnected;
        case "bluetooth":
            return root.showBluetoothIcon && BluetoothService.available && BluetoothService.enabled;
        case "audio":
            return root.showAudioIcon;
        case "microphone":
            return root.showMicIcon;
        case "brightness":
            return root.showBrightnessIcon && BrightnessService.brightnessAvailable && root.effectiveBrightnessDevice().length > 0;
        case "battery":
            return root.showBatteryIcon && BatteryService.batteryAvailable;
        case "printer":
            return root.showPrinterIcon && CupsService.cupsAvailable && root.hasPrintJobs();
        case "idleInhibitor":
            return root.showIdleInhibitorIcon && (SessionService.idleInhibited || NiriService.awakeApp !== "");
        case "doNotDisturb":
            return root.showDoNotDisturbIcon && SessionData.doNotDisturb;
        default:
            return false;
        }
    }

    function isCompositeGroup(groupId) {
        return groupId === "audio" || groupId === "microphone" || groupId === "brightness";
    }

    function currentControlCenterRenderModel() {
        return root.effectiveControlCenterGroupOrder.map(groupId => ({
                    "id": groupId,
                    "visible": root.isGroupVisible(groupId),
                    "composite": root.isCompositeGroup(groupId)
                }));
    }

    function clearInteractionRefs() {
        root._hAudio = null;
        root._hBrightness = null;
        root._hMic = null;
        root._vAudio = null;
        root._vBrightness = null;
        root._vMic = null;
    }

    function registerInteractionDelegate(isVertical, item) {
        if (!item)
            return;

        for (let i = 0; i < root._interactionDelegates.length; ++i) {
            const entry = root._interactionDelegates[i];
            if (entry && entry.item === item) {
                entry.isVertical = isVertical;
                return;
            }
        }

        root._interactionDelegates = root._interactionDelegates.concat([
            {
                "isVertical": isVertical,
                "item": item
            }
        ]);
    }

    function unregisterInteractionDelegate(item) {
        if (!item)
            return;

        root._interactionDelegates = root._interactionDelegates.filter(entry => entry && entry.item !== item);
    }

    function refreshInteractionRefs() {
        root.clearInteractionRefs();

        for (let i = 0; i < root._interactionDelegates.length; ++i) {
            const entry = root._interactionDelegates[i];
            const item = entry?.item;
            if (!item || !item.visible)
                continue;

            const groupId = item.interactionGroupId;
            if (entry.isVertical) {
                if (groupId === "audio")
                    root._vAudio = item;
                else if (groupId === "microphone")
                    root._vMic = item;
                else if (groupId === "brightness")
                    root._vBrightness = item;
            } else {
                if (groupId === "audio")
                    root._hAudio = item;
                else if (groupId === "microphone")
                    root._hMic = item;
                else if (groupId === "brightness")
                    root._hBrightness = item;
            }
        }
    }

    function hasNoVisibleIcons() {
        return !root.controlCenterRenderModel.some(entry => entry.visible);
    }

    content: Component {
        Item {
            implicitWidth: root.isVerticalOrientation ? Math.max(root.contentThickness, root.vIconSize) : controlIndicators.implicitWidth
            implicitHeight: root.isVerticalOrientation ? controlColumn.implicitHeight : root.contentThickness

            Component.onCompleted: {
                root._hRow = controlIndicators;
                root._vCol = controlColumn;
                root.clearInteractionRefs();
            }

            Column {
                id: controlColumn
                visible: root.isVerticalOrientation
                width: parent.width
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: Theme.spacingXS

                Repeater {
                    model: root.isVerticalOrientation ? root.visibleControlGroups : []
                    Item {
                        id: verticalGroupItem
                        required property var modelData
                        required property int index
                        property string interactionGroupId: modelData.id

                        width: parent.width
                        height: {
                            switch (modelData.id) {
                            case "audio":
                                return root.vIconSize + (audioPercentV.visible ? audioPercentV.implicitHeight + 2 : 0);
                            case "microphone":
                                return root.vIconSize + (micPercentV.visible ? micPercentV.implicitHeight + 2 : 0);
                            case "brightness":
                                return root.vIconSize + (brightnessPercentV.visible ? brightnessPercentV.implicitHeight + 2 : 0);
                            default:
                                return root.vIconSize;
                            }
                        }
                        visible: modelData.visible

                        Component.onCompleted: {
                            root.registerInteractionDelegate(true, verticalGroupItem);
                            root.refreshInteractionRefs();
                        }
                        Component.onDestruction: {
                            if (root) {
                                root.unregisterInteractionDelegate(verticalGroupItem);
                                root.refreshInteractionRefs();
                            }
                        }
                        onVisibleChanged: root.refreshInteractionRefs()
                        onInteractionGroupIdChanged: {
                            root.refreshInteractionRefs();
                        }

                        DIcon {
                            id: vIconOnlyItem
                            anchors.centerIn: parent
                            visible: !verticalGroupItem.modelData.composite
                            name: {
                                switch (verticalGroupItem.modelData.id) {
                                case "screenSharing":
                                    return "screen_record";
                                case "network":
                                    return root.networkIconName();
                                case "vpn":
                                    return "vpn_lock";
                                case "bluetooth":
                                    return BluetoothService.connected ? "bluetooth_connected" : "bluetooth";
                                case "battery":
                                    return Theme.batteryIcon(BatteryService.displayBatteryLevel, BatteryService.isCharging, BatteryService.batteryAvailable);
                                case "printer":
                                    return "print";
                                case "idleInhibitor":
                                    return "local_cafe";
                                case "doNotDisturb":
                                    return "do_not_disturb_on";
                                default:
                                    return "settings";
                                }
                            }
                            size: root.vIconSize
                            color: root.groupIconColor(verticalGroupItem.modelData.id)

                            DBlink {
                                target: vIconOnlyItem
                                running: root.surfaceLive && root.isIconBlinking(verticalGroupItem.modelData.id)
                            }
                        }

                        DIcon {
                            id: audioIconV
                            visible: verticalGroupItem.modelData.id === "audio"
                            name: AudioService.sinkVolumeIconName
                            size: root.vIconSize
                            color: root.audioIconColor()
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.top: parent.top
                        }

                        NumericText {
                            id: audioPercentV
                            visible: verticalGroupItem.modelData.id === "audio" && root.showAudioPercent && isFinite(AudioService.sink?.audio?.volume)
                            text: AudioService.sinkVolumePercent + I18n.percent
                            reserveText: "100%"
                            font.pixelSize: Theme.barTextSize(root.barThickness, root.barConfig?.fontScale, root.barConfig?.maximizeWidgetText)
                            color: Theme.widgetTextColor
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.top: audioIconV.bottom
                            anchors.topMargin: 2
                        }

                        DIcon {
                            id: micIconV
                            visible: verticalGroupItem.modelData.id === "microphone"
                            name: root.micIconName()
                            size: root.vIconSize
                            color: Theme.widgetIconColor
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.top: parent.top
                        }

                        NumericText {
                            id: micPercentV
                            visible: verticalGroupItem.modelData.id === "microphone" && root.showMicPercent && isFinite(AudioService.source?.audio?.volume)
                            text: Math.round((AudioService.source?.audio?.volume ?? 0) * 100) + I18n.percent
                            reserveText: "100%"
                            font.pixelSize: Theme.barTextSize(root.barThickness, root.barConfig?.fontScale, root.barConfig?.maximizeWidgetText)
                            color: Theme.widgetTextColor
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.top: micIconV.bottom
                            anchors.topMargin: 2
                        }

                        DIcon {
                            id: brightnessIconV
                            visible: verticalGroupItem.modelData.id === "brightness"
                            name: root.currentBrightnessIconName()
                            size: root.vIconSize
                            color: Theme.widgetIconColor
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.top: parent.top
                        }

                        NumericText {
                            id: brightnessPercentV
                            visible: verticalGroupItem.modelData.id === "brightness" && root.showBrightnessPercent && isFinite(brightnessShare())
                            text: Math.round(brightnessShare() * 100) + I18n.percent
                            reserveText: "100%"
                            font.pixelSize: Theme.barTextSize(root.barThickness, root.barConfig?.fontScale, root.barConfig?.maximizeWidgetText)
                            color: Theme.widgetTextColor
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.top: brightnessIconV.bottom
                            anchors.topMargin: 2
                        }
                    }
                }

                Item {
                    width: parent.width
                    height: root.vIconSize
                    visible: root.hasNoVisibleIcons()

                    DIcon {
                        name: "settings"
                        size: root.vIconSize
                        color: root.isActive ? Theme.widgetActiveIconColor : Theme.widgetIconColor
                        anchors.centerIn: parent
                    }
                }
            }

            Row {
                id: controlIndicators
                visible: !root.isVerticalOrientation
                anchors.centerIn: parent
                spacing: Theme.spacingXS

                Repeater {
                    model: root.isVerticalOrientation ? [] : root.visibleControlGroups

                    Item {
                        id: horizontalGroupItem
                        required property var modelData
                        required property int index
                        property string interactionGroupId: modelData.id

                        width: {
                            switch (modelData.id) {
                            case "audio":
                                return audioGroup.width;
                            case "microphone":
                                return micGroup.width;
                            case "brightness":
                                return brightnessGroup.width;
                            default:
                                return root.controlCenterIconSize();
                            }
                        }
                        implicitWidth: width
                        height: Math.max(root.contentThickness, root.controlCenterIconSize())
                        visible: modelData.visible

                        Component.onCompleted: {
                            root.registerInteractionDelegate(false, horizontalGroupItem);
                            root.refreshInteractionRefs();
                        }
                        Component.onDestruction: {
                            if (root) {
                                root.unregisterInteractionDelegate(horizontalGroupItem);
                                root.refreshInteractionRefs();
                            }
                        }
                        onVisibleChanged: root.refreshInteractionRefs()
                        onInteractionGroupIdChanged: {
                            root.refreshInteractionRefs();
                        }

                        DIcon {
                            id: iconOnlyItem
                            anchors.verticalCenter: parent.verticalCenter
                            anchors.left: parent.left
                            visible: !horizontalGroupItem.modelData.composite
                            name: {
                                switch (horizontalGroupItem.modelData.id) {
                                case "screenSharing":
                                    return "screen_record";
                                case "network":
                                    return root.networkIconName();
                                case "vpn":
                                    return "vpn_lock";
                                case "bluetooth":
                                    return BluetoothService.connected ? "bluetooth_connected" : "bluetooth";
                                case "battery":
                                    return Theme.batteryIcon(BatteryService.displayBatteryLevel, BatteryService.isCharging, BatteryService.batteryAvailable);
                                case "printer":
                                    return "print";
                                case "idleInhibitor":
                                    return "local_cafe";
                                case "doNotDisturb":
                                    return "do_not_disturb_on";
                                default:
                                    return "settings";
                                }
                            }
                            size: root.controlCenterIconSize()
                            color: root.groupIconColor(horizontalGroupItem.modelData.id)

                            DBlink {
                                target: iconOnlyItem
                                running: root.surfaceLive && root.isIconBlinking(horizontalGroupItem.modelData.id)
                            }
                        }

                        Rectangle {
                            id: audioGroup
                            width: audioContent.implicitWidth + 2
                            implicitWidth: width
                            height: parent.height
                            color: "transparent"
                            anchors.verticalCenter: parent.verticalCenter
                            visible: horizontalGroupItem.modelData.id === "audio"

                            Row {
                                id: audioContent
                                anchors.left: parent.left
                                anchors.leftMargin: 1
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: Theme.spacingXXS

                                DIcon {
                                    id: audioIcon
                                    name: AudioService.sinkVolumeIconName
                                    size: root.controlCenterIconSize()
                                    color: root.audioIconColor()
                                    anchors.verticalCenter: parent.verticalCenter
                                }

                                NumericText {
                                    id: audioPercent
                                    visible: root.showAudioPercent && isFinite(AudioService.sink?.audio?.volume)
                                    text: AudioService.sinkVolumePercent + I18n.percent
                                    reserveText: "100%"
                                    font.pixelSize: Theme.barTextSize(root.barThickness, root.barConfig?.fontScale, root.barConfig?.maximizeWidgetText)
                                    color: Theme.widgetTextColor
                                    anchors.verticalCenter: parent.verticalCenter
                                    width: visible ? reservedWidth : 0
                                }
                            }
                        }

                        Rectangle {
                            id: micGroup
                            width: micContent.implicitWidth + 2
                            implicitWidth: width
                            height: parent.height
                            color: "transparent"
                            anchors.verticalCenter: parent.verticalCenter
                            visible: horizontalGroupItem.modelData.id === "microphone"

                            Row {
                                id: micContent
                                anchors.left: parent.left
                                anchors.leftMargin: 1
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: Theme.spacingXXS

                                DIcon {
                                    id: micIcon
                                    name: root.micIconName()
                                    size: root.controlCenterIconSize()
                                    color: Theme.widgetIconColor
                                    anchors.verticalCenter: parent.verticalCenter
                                }

                                NumericText {
                                    id: micPercent
                                    visible: root.showMicPercent && isFinite(AudioService.source?.audio?.volume)
                                    text: Math.round((AudioService.source?.audio?.volume ?? 0) * 100) + I18n.percent
                                    reserveText: "100%"
                                    font.pixelSize: Theme.barTextSize(root.barThickness, root.barConfig?.fontScale, root.barConfig?.maximizeWidgetText)
                                    color: Theme.widgetTextColor
                                    anchors.verticalCenter: parent.verticalCenter
                                    width: visible ? reservedWidth : 0
                                }
                            }
                        }

                        Rectangle {
                            id: brightnessGroup
                            width: brightnessContent.implicitWidth + 2
                            implicitWidth: width
                            height: parent.height
                            color: "transparent"
                            anchors.verticalCenter: parent.verticalCenter
                            visible: horizontalGroupItem.modelData.id === "brightness"

                            Row {
                                id: brightnessContent
                                anchors.left: parent.left
                                anchors.leftMargin: 1
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: Theme.spacingXXS

                                DIcon {
                                    id: brightnessIcon
                                    name: root.currentBrightnessIconName()
                                    size: root.controlCenterIconSize()
                                    color: Theme.widgetIconColor
                                    anchors.verticalCenter: parent.verticalCenter
                                }

                                NumericText {
                                    id: brightnessPercent
                                    visible: root.showBrightnessPercent && isFinite(brightnessShare())
                                    text: Math.round(brightnessShare() * 100) + I18n.percent
                                    reserveText: "100%"
                                    font.pixelSize: Theme.barTextSize(root.barThickness, root.barConfig?.fontScale, root.barConfig?.maximizeWidgetText)
                                    color: Theme.widgetTextColor
                                    anchors.verticalCenter: parent.verticalCenter
                                    width: visible ? reservedWidth : 0
                                }
                            }
                        }
                    }
                }

                DIcon {
                    name: "settings"
                    size: root.controlCenterIconSize()
                    color: root.isActive ? Theme.widgetActiveIconColor : Theme.widgetIconColor
                    anchors.verticalCenter: parent.verticalCenter
                    visible: root.hasNoVisibleIcons()
                }
            }

            MouseArea {
                anchors.fill: parent
                cursorShape: Qt.PointingHandCursor
                acceptedButtons: Qt.NoButton
            }
        }
    }
}
