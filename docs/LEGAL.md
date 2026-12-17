# Legal and brand notes

> This document is general project guidance, not legal advice. If you plan a
> commercial launch, contact a qualified lawyer in your jurisdiction.

## Name and independence

Flipper One Demo is an unofficial, fan-made interaction study of the Flipper One
handheld. Flipper Devices publishes a strict compliance policy for its brand and
product names, and its website terms reserve all rights in the website, product
renders, artwork and text. Public visibility of a repository is not a license to
reuse that material. The device picture is handled separately: it is the
MIT-licensed front render from the `flipctl-slint` source repository, not an
asset taken from the Flipper website (see “Device render (restored original
look)” below).

The project uses “Flipper One Demo” as a descriptive name for the device it
studies. It does not claim official status, partnership or endorsement. Keep
these rules:

| Use | Avoid |
| --- | --- |
| “Flipper One Demo” / `flipper-one-demo` as project, repository, package and domain name | “Official”, “by Flipper”, “Flipper team”, “partner” or any wording that implies endorsement |
| Original “F” monogram for project branding/favicon; credited MIT-licensed device render; official Flipper splash mark inside the simulated Desktop Mode only (documented below) | Official Flipper marks as project logo, favicon or endorsement claim; unlicensed renders or official UI screenshots |
| Original procedural screens and original text | Official UI screenshots or documentation prose |
| Clear unofficial disclaimer in README, footer and NOTICE | Removing or hiding the disclaimer |

“Flipper One”, “Flipper”, “FlipCTL” and “Flipper OS” are trademarks of Flipper
Devices Inc. and are used only as factual, nominative references to describe
the subject of this study. The simulated in-app OS uses fictional names
(“Handheld OS”, “Handheld One”, “OpenUI”, “Handheld SIM”).

Required disclaimer (keep it visible in the README and footer):

> Independent, unofficial fan-made interaction study. Not affiliated with,
> endorsed by, or sponsored by Flipper Devices Inc. Flipper One and Flipper are
> trademarks of Flipper Devices Inc., used only for factual reference.
> Simulation only.

## What is included, and under which terms

- **Original code and text** — MIT (see `LICENSE`).
- **UI sprites and reference app icons** — from `flipctl-slint` and
  `flipctl-apps`, both MIT-licensed source repositories. Their license texts
  are reproduced in `LICENSES/`. The MIT license covers copyright only and does
  not grant trademark rights.
- **Pixel fonts** — HaxrCorp 4090 (CC BY-SA 3.0, loaded in the UI as
  `OpenMono`), Busy9px (MIT), Born2bSportyV2 (Unlicense); Inter (SIL OFL 1.1).
  Full texts are in `LICENSES/` and `public/licenses/`. Modifications and
  attribution are noted in `NOTICE`.
- **Device render** — the front render of Flipper One from `flipctl-slint`
  (`crates/flipper-ui/assets/remote/device.png`), MIT, © 2026 Flipper Devices,
  covered by the `crates/**` annotation in `REUSE.toml`. Cropped to 1740×743
  for the web (`public/assets/device.png`); unmodified source copy in
  `brand/device-reference.png`. It visibly shows the Flipper wordmark and
  trade dress; see the section below and `ASSET_SOURCES.md`.
- **Brand mark and favicon** — an original amber chamfered “F” monogram created
  for this project.
- **Desktop wallpaper mark** — the official Flipper splash SVG (dolphin +
  FLIPPER pixel wordmark) from
  `flipperdevices/flipperone-linux-build-scripts`,
  `overlays/profile-kde/usr/share/plasma/look-and-feel/com.flipper.desktop/contents/splash/images/flipper.svg`
  (commit `3b58bbab4bd94af6e0f6c9d52a04ef8622ff8a9c`, 2026-12-14), copied
  unmodified to `public/assets/flipper-logo.svg`. No license file is present in
  that repository; copyright and trademark rights remain with Flipper Devices
  Inc. It is included at the project owner's request solely as a factual
  depiction inside the simulated Desktop Mode (wallpaper mark bottom right and
  dock launcher glyph). It is not the project logo, favicon or brand mark and
  does not imply affiliation or endorsement. If a rights holder objects,
  replace the file and update `NOTICE`, `ASSET_SOURCES.md` and the manifest.
- **Dependencies** — React, ReactDOM and scheduler (MIT), bundled at build time.

## What is NOT included

- No Flipper firmware, Linux images, bootloader, recovery images, device
  schematics or production binaries.
- No website or marketing assets, product photography, UI Figma exports or
  documentation text. The only official artwork is the MIT-licensed device
  render described below and the Desktop Mode wallpaper mark described above.
- No code copied from GPL components.
- No real scanning, packet injection, deauthentication, credential capture,
  radio transmission, SDR decoding, USB or serial access.
- No third-party media or game data (e.g. Doom WADs, Kodi skins, Plex media).
  The “Doom” entry is an original mini raycaster drawn procedurally; “Kodi”,
  “Plex”, “Chromium”, “Debian” and “KDE” are named only as simulated targets.

## Removed unverified font

`public/fonts/HaxrCorp-4089.woff2` had no clear redistribution license in the
research workspace and has been **removed** from the repository. Its
`@font-face` rule in `src/site.css`, its preload in `index.html`, its entry in
`FONT_SPECS` (`src/flipper/data.ts`) and all `--font-mono` / `MONO` fallback
references that named it are gone. The UI monospace font is now `OpenMono`,
loaded from the properly licensed `HaxrCorp4090-FlipCTL.ttf` (CC BY-SA 3.0).

## Device render (restored original look)

The device picture on the page is the original Flipper One front render from
the MIT-licensed `flipctl-slint` repository
(`crates/flipper-ui/assets/remote/device.png`). The repository's `REUSE.toml`
applies `SPDX-License-Identifier = "MIT"` to `crates/**`; the MIT notice is
reproduced in `LICENSES/flipctl-slint-MIT.txt` and served at
`/licenses/flipctl-slint-MIT.txt`. The render is cropped to 1740×743 for the
web without pixel changes (`public/assets/device.png`); the unmodified source
copy is `brand/device-reference.png`.

The render shows the Flipper One body design, the "FLIPPER" wordmark and the
"PORTABLE LINUX COMPUTER", "ETH 0", "ETH 1", "WI-FI", "LINK" and "MIC"
markings. It is used for factual depiction of the device this unofficial study
simulates. The MIT license covers copyright in the asset, but it does **not**
grant trademark rights or permission to imply endorsement. Therefore:

- the project name, repository, domain, package name, favicon, page title and
  UI branding use “Flipper One Demo” with a clear unofficial disclaimer;
- the footer, README and NOTICE keep the clear “not affiliated, not endorsed”
  disclaimer;
- the render is not used to promote forks, products or services or to imply
  endorsement.

If a rights holder objects to the render or the project name, rename the
project, repository, package and domain, replace `public/assets/device.png`
and remove `brand/device-reference.png`; update the screen rectangle and
hotspot geometry in `src/flipper/data.ts` and `src/stage.css`, update NOTICE,
`ASSET_SOURCES.md` and this document, and regenerate
`LICENSES/ASSET-MANIFEST.sha256`.

## Attribution and takedown contact

If you are a rights holder and believe something in a fork infringes your
rights, open a private report through the repository's security/contact route
or e-mail the maintainer listed on the repository profile. Include the exact
file and basis of the claim. Good-faith reports are reviewed and disputed
assets are removed promptly while the claim is checked.

## Being noticed responsibly

The strongest route to recognition is a clean, original, well-documented
project plus concrete contributions to public `help wanted` tasks in the
relevant open-source projects. Do not imply partnership or endorsement, do not
tag employees repeatedly, and do not use official marks to promote the study.
Link the live demo from relevant open-source discussions as an independent UX
prototype.
