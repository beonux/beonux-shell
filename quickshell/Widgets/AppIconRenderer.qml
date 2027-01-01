import qs.DCommon.Widgets as DCommon

DCommon.AppIconRenderer {
    id: root

    iconInset: plate.inset

    AppPlate {
        id: plate
        z: -1
        icon: root.iconPath
        size: Math.max(0, Math.min(root.width, root.height) - 2 * root.iconMargins)
    }
}
