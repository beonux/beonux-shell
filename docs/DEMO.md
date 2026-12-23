# Recording the desktop tour

The [animation](../.github/demo.gif) combines six real Wayland screenshots. The first preview used Linux arm64, niri 26.04 with 5120 × 2880 captures at 3.5× desktop scale, the pinned Dux runtime, Qt 6.12.1 and software rendering. The session had no network, audio devices or Bluetooth service. The inactive tiles reflect that environment. Local sample desktop entries populated the launcher. The tour never starts those applications.

## Capture

Use a disposable, single-output niri session. The script captures the entire screen, replaces the clipboard, changes the palette and closes panels. Keep notifications, personal files and unrelated windows out of the session. Use niri’s built-in screenshot action on the capture host and ImageMagick 7 with WebP support on the rendering host.

1. Build the shell as described in [Install](../README.md#install). In a new test account, copy [settings.json](../dms/settings.json) into `~/.config/dms/` and [session.json](../dms/session.json) into `~/.local/state/dms/`. The session preset names the two wallpapers from the beonux image. Supply them at the listed paths or expect a different background.
2. Configure a native 5120 × 2880 output with scale 3.5. The renderer rejects smaller frames to avoid upscaling. Set `layout { default-column-width { proportion 1.0; }; }` in the test compositor configuration so Settings can show both panes. Start the shell in Dusk. Dismiss first-run dialogs and close the launcher, settings and control centre.
3. From a separate terminal outside the recorded output with access to the same Wayland and IPC sockets, run `make capture-demo`. Set `DMS_BIN` to use a different executable. The script waits twelve seconds between views to let screenshot notifications expire. Increase `DEMO_DELAY` for slower systems.
4. Inspect the six PNG files in `build/demo/` for private information and incomplete transitions. Run `make demo` to render the GIF and full-size WebP screenshots. If using a separate rendering host, copy the PNGs there and pass `DEMO_DIR=/path/to/frames`.

The [capture script](../scripts/demo.sh) uses the same IPC calls as the [examples](../README.md#examples). The [renderer](../scripts/render-demo.sh) stores each screenshot as a lossless 5K WebP. It downsamples the PNGs directly to 3840 × 2160 with a Lanczos filter for the GIF. Each frame has its own palette so the two finishes do not have to share 256 colours.

## Publication

The [4K tour](https://cloudcdn.pro/beonux-shell/v1/images/demo-0.0.1.gif) and six 5K WebP screenshots use immutable URLs under `https://cloudcdn.pro/beonux-shell/v1/images/`. Keep the original GIF and screenshots in this repository for comparison.

Publish new artwork under the version that ships it in `clients/beonux-shell/v1/images/` in CloudCDN. Run the manifest and tenant generators there. Compare each deployed file with its local source before updating the README and its checks. Keep existing URLs intact for older releases.
