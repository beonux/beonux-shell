import QtQuick
import qs.Common
import qs.Modules.Plugins
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets

BasePill {
    id: root

    property bool isActive: false
    property var hyprlandOverviewLoader: null
    property var widgetData: null

    // The symbol stands bare, without the patch that other items have.
    widgetBackground: false

    content: Component {
        Item {
            implicitWidth: root.contentThickness
            implicitHeight: root.contentThickness

            // The b alone. In the round logo it fills under half the height, too small to read in the bar.
            DIcon {
                anchors.centerIn: parent
                name: "beonux"
                size: Math.round(root.widgetThickness * 0.68)
                color: Theme.widgetTextColor
            }
        }
    }

    onRightClicked: {
        if (CompositorService.isNiri) {
            NiriService.toggleOverview();
        } else if (CompositorService.isMango || CompositorService.isUmbriel) {
            CompositorService.toggleOverview(root.parentScreen?.name);
        } else if (root.hyprlandOverviewLoader?.item) {
            root.hyprlandOverviewLoader.item.overviewOpen = !root.hyprlandOverviewLoader.item.overviewOpen;
        }
    }
}
