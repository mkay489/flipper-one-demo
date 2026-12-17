# Asset sources and provenance

This file records every binary asset in `public/` and its origin. A full
per-file SHA-256 manifest is in `LICENSES/ASSET-MANIFEST.sha256` (regenerate
with the command at the end of this file after changing assets).

## Fonts

| File | Origin | License | Modified? | SHA-256 |
| --- | --- | --- | --- | --- |
| `public/fonts/flipctl/HaxrCorp4090-FlipCTL.ttf` | flipctl-fonts → `HaxrCorp4090-FlipCTL` (adaptation by Flipper Devices of HaxrCorp 4089 by sahwar); loaded in the UI as **OpenMono** | CC BY-SA 3.0 | No | `12ee14dda9284f1f74175f9a5b2b9d4c51797076743adf040180272ac4560843` |
| `public/fonts/flipctl/Busy9px-FlipCTL.ttf` | flipctl-fonts → `Busy9px-FlipCTL` (Flipper Devices; Yana Odobesku, Lunev Mikhail) | MIT | No | `b1612298c5bda8df6f8af3f7aef2de2d677f5e9b753793b60d00c85200a80427` |
| `public/fonts/flipctl/Born2bSportyV2-FlipCTL.ttf` | flipctl-fonts → `Born2bSportyV2-FlipCTL` (JapanYoshi; FlipCTL glyphs) | Unlicense | No | `e5dbceab6f8924913ae8ac99457b65d3ae63bc9a8ca4369f3fad2f19dc5a9eab` |
| `public/fonts/Inter-Variable.woff2` | Inter by The Inter Project Authors (rsms/inter) | SIL OFL 1.1 | No | `2a54364257349b6c145fa4dd7ec41d3e0b8ab3144205b6f0cd58578aa370e671` |

The unverified `public/fonts/HaxrCorp-4089.woff2` file from the research
workspace has been **removed**. Its `@font-face` rule, HTML preload,
`FONT_SPECS` entry and all CSS/canvas fallback references are gone. The UI
monospace font is now `OpenMono`, loaded from the properly licensed
`HaxrCorp4090-FlipCTL.ttf` above.

License texts: `LICENSES/HaxrCorp4090-FlipCTL.txt`,
`LICENSES/Busy9px-FlipCTL.txt`, `LICENSES/Born2bSportyV2-FlipCTL.txt`,
`LICENSES/Inter.txt` (copies also remain in `public/licenses/` for the footer
links).

## Device render

| File | Origin | License | Modified? | SHA-256 |
| --- | --- | --- | --- | --- |
| `public/assets/device.png` | flipctl-slint → `crates/flipper-ui/assets/remote/device.png` (https://github.com/flipperdevices/flipctl-slint) | MIT, © 2026 Flipper Devices (covered by `crates/**` in `REUSE.toml`); trademark rights not granted | Yes — cropped to content bbox + 24 px transparent padding, (107,145)–(1847,888), 1740×743 RGBA; no pixel changes; background and screen cutout already transparent in source | `3f4c78274bd04af495abab22eda313402ed1a6c30abff0cc04e8b4f4ac07de65` |
| `brand/device-reference.png` | Same source render, unmodified source copy (2048×1080 RGBA) | MIT, © 2026 Flipper Devices | No | `cbe4162c57a0901f58149e34d5a696e265366d025eb16585306d5cef234bdd86` |
| `brand/preview-dark.png` | Composite of `public/assets/device.png` resized to 1392 px wide on `#0b0c0d` (not shipped in `dist/`) | MIT, © 2026 Flipper Devices (render) | Yes — resized and composited | `8248184da1d963273af957a4a791c91d4b9144f59c25cff51c128021e5b30e98` |

The shipped device image is the original Flipper One front render from the
MIT-licensed `flipctl-slint` repository, cropped for the web. It visibly shows
the Flipper wordmark, the "PORTABLE LINUX COMPUTER" marking and the port/LED
labels ("ETH 0", "ETH 1", "WI-FI", "LINK", "MIC") for factual depiction of
the device in this unofficial study. The MIT license covers copyright in the
render; it does not grant trademark rights. The project name and UI brand use
“Flipper One Demo” with a clear unofficial disclaimer. Full license text:
`LICENSES/flipctl-slint-MIT.txt` (also in `public/licenses/`).

## Flipper desktop wallpaper mark

| File | Origin | License | Modified? | SHA-256 |
| --- | --- | --- | --- | --- |
| `public/assets/flipper-logo.svg` | flipperone-linux-build-scripts → `overlays/profile-kde/usr/share/plasma/look-and-feel/com.flipper.desktop/contents/splash/images/flipper.svg` (https://github.com/flipperdevices/flipperone-linux-build-scripts, commit `3b58bbab4bd94af6e0f6c9d52a04ef8622ff8a9c`, 2026-12-14) | No license file in the source repository; © Flipper Devices Inc.; all rights remain with the rights holder. Included at the project owner's request for factual depiction inside the simulated Desktop Mode. | No — byte-identical copy | `0c238412f932f83a7c139d116748dd21c0d790a96e2d25da176d5553c18e21ad` |

This is the official Flipper splash mark (dolphin + FLIPPER pixel wordmark).
It is drawn as a CSS mask at the bottom right of the Desktop Mode wallpaper
and as a small glyph in the dock launcher. It is **not** the project logo,
favicon or brand mark and does not imply affiliation or endorsement. No
license is granted by the source repository; the MIT license of the project
does not cover this file. If a rights holder objects, replace
`public/assets/flipper-logo.svg` and update `NOTICE`, `docs/LEGAL.md` and
`LICENSES/ASSET-MANIFEST.sha256`.

## Base UI icons (24 files)

All files in `public/assets/icons/` that do **not** start with `lab-` are
byte-identical to files in
`reference/flipctl-slint/crates/flipper-ui/assets/icons/`:

`about.png`, `apps_animated.png`, `battery_statusbar.png`,
`battery_vertical.png`, `charging_status_bar.png`, `desktop.png`,
`ethernet.png`, `folder.png`, `info_icon.png`, `media.png`, `modem_5g.png`,
`network_animated.png`, `power_settings.png`, `router.png`, `sdcard.png`,
`settings_animated.png`, `spinner_22x20px.png`, `system.png`,
`system_info.png`, `wifi.png`, `wifi_0.png`, `wifi_100.png`, `wifi_25.png`,
`wifi_50.png`.

- Source: https://github.com/flipperdevices/flipctl-slint
- Copyright: © 2026 Flipper Devices
- License: MIT (crates/** and assets covered by `REUSE.toml`); full text in
  `LICENSES/flipctl-slint-MIT.txt`.
- Modified: no.

## App icons (`public/assets/icons/lab-*.png`, 29 files)

Extracted without modification from the published `flipctl-apps` catalog or app
directories (https://github.com/flipperdevices/flipctl-apps, MIT, © 2026
Flipper Devices; full text in `LICENSES/flipctl-apps-MIT.txt`):

| Local file | Source in flipctl-apps |
| --- | --- |
| `lab-breathled.png` | `apps.toml` → Breathing LED icon (14×14 PNG data URL) |
| `lab-ethled.png` | `apps.toml` → ETH LED icon |
| `lab-ethtester.png` | `apps.toml` → Ethernet Tester icon |
| `lab-nau8822.png` | `apps.toml` → NAU8822 Bring-up icon |
| `lab-netleds.png` | `apps.toml` → Network LEDs icon |
| `lab-ping.png` | `apps.toml` → Ping icon |
| `lab-thermals.png` | `apps.toml` → Thermals icon |
| `lab-uptime.png` | `apps.toml` → Uptime icon |
| `lab-usbanalyzer.png` | `apps.toml` → USB Analyzer icon |
| `lab-browser.png` | `apps/browser/icon.png` |
| `lab-diskbench.png` | `apps/disk-benchmark/icon.png` |
| `lab-dither.png` | `apps/dither-test/icon.png` |
| `lab-doom.png` | `apps/doom/icon.png` |
| `lab-fpv.png` | `apps/fpv/icon.png` |
| `lab-hello.png` | `apps/hello/icon.png` |
| `lab-js.png` | `apps/js-runtime/icon.png` |
| `lab-python.png` | `apps/python-runtime/icon.png` |
| `lab-radio.png` | `apps/radio/icon.png` |
| `lab-radiodet.png` | `apps/radio-detector/icon.png` |
| `lab-screenrec.png` | `apps/screen-recorder/icon.png` |
| `lab-speedtest.png` | `apps/speedtest/icon.png` |
| `lab-sysmon.png` | `apps/sysmon/icon.png` |
| `lab-tonelab.png` | `apps/tone-lab/icon.png` |
| `lab-usbaudio.png` | `apps/usb-audio-bridge/icon.png` |
| `lab-usbdevice.png` | `apps/usb-device-bridge/icon.png` |
| `lab-usbkb.png` | `apps/usb-keyboard-touchpad/icon.png` |
| `lab-videoplayer.png` | `apps/video-player/icon.png` |
| `lab-voicerec.png` | `apps/recorder/icon.png` |
| `lab-wifi.png` | `apps/wifi-scanner/icon.png` |

The catalog app names, descriptions and runtime labels in
`src/flipper/lab/catalog.ts` and `src/flipper/data.ts` are original demo text
that references those apps; no source code from the app bundles is included.

## Original project assets

- `index.html`, UI CSS, layout, canvas drawings and all procedural scenes are
  original to this repository (MIT).
- Favicon (`public/favicon.svg`) and page brand mark: original amber chamfered
  “F” monogram created for Flipper One Demo. It is not derived from the
  Flipper logo or wordmark. The separate Desktop Mode wallpaper mark is the
  official Flipper splash asset documented above.
- Device render (`public/assets/device.png`, source
  `brand/device-reference.png`): the original Flipper One front render from
  `flipctl-slint` (MIT, © 2026 Flipper Devices), cropped to 1740×743. See the
  table above.

## Names used nominatively

No third-party code, media, skins, fonts or artwork are bundled for: Doom,
Kodi, Plex, Chromium, Debian, KDE, Python, QuickJS, WireGuard, OpenVPN, IKEv2,
Meshtastic, MeshCore, Reticulum, GNSS constellations, or the Android/USB
implementations. These names describe simulated compatibility targets only.
All depicted device screens are procedural drawings; the only non-procedural
desktop artwork is the credited Flipper wallpaper mark above.

## Served license texts

`public/NOTICE`, `public/LICENSE` and all files in `public/licenses/` mirror the
repository notices, so the deployed bundle serves every required attribution
under `/NOTICE`, `/LICENSE` and `/licenses/`. The footer links to them.

## Regenerating the manifest

```bash
find public -type f | sort | xargs sha256sum > LICENSES/ASSET-MANIFEST.sha256
```

The manifest covers every shipped file under `public/`: favicon, device
render, fonts, icons and license texts.
