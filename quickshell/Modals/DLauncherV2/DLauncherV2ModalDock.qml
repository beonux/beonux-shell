pragma ComponentBehavior: Bound

import QtQuick
import qs.Services

DLauncherV2ModalRouted {
    hostOpen: PopoutService.dockLauncherOpen
    openHost: (query, mode) => PopoutService.openDockLauncher(query, mode, CompositorService.currentFocusedScreen())
    toggleHost: (query, mode) => PopoutService.toggleDockLauncher(query, mode, CompositorService.currentFocusedScreen())
    closeHost: () => PopoutService.closeDockLauncher()
    onBeforeFallback: () => PopoutService.closeDockLauncher()
}
