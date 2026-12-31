import qs.Common
import qs.DCommon.Common
import qs.DCommon.Widgets

DListHighlight {
    // Cards keep their translucent surface: selection is a tint and a thin ring, not an opaque fill
    property bool ring: false
    color: ring ? Theme.primaryHoverLight : Style.selectedContainer
    radius: ring ? Theme.cornerRadiusXL : Style.groupedListInnerRadius
    // The fill alone differs from the ground by 1.4 to 1. The line says which row Return opens.
    border.width: ring ? Theme.outlineWidth : Theme.outlineWidthFocused
    border.color: Theme.primary
}
