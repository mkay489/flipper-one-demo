# Credits

Flipper One Demo exists because of the open work published by many people.
This file records the projects that inspired it and the open-source components
it uses. Listing a project here does not imply endorsement of this repository
by its authors.

## Core

- **React / ReactDOM / scheduler** — MIT — Meta Platforms, Inc. and contributors.
- **Vite** — MIT — Evan You and contributors (build tooling).
- **TypeScript** — Apache-2.0 — Microsoft (type checker).
- **Inter** — SIL OFL 1.1 — The Inter Project Authors.

## Pixel fonts and UI sprites

- **flipctl-fonts** (https://github.com/flipperdevices/flipctl-fonts) —
  - HaxrCorp 4090 (FlipCTL): CC BY-SA 3.0; adaptation by Flipper Devices Inc.
    of HaxrCorp 4089 by sahwar (2009).
  - Busy9px (FlipCTL): MIT; Flipper Devices Inc.; Yana Odobesku and Lunev Mikhail.
  - Born2bSportyV2 (FlipCTL): Unlicense; based on Born2bSportyV2 by JapanYoshi.
- **flipctl-slint** (https://github.com/flipperdevices/flipctl-slint) — MIT,
  © 2026 Flipper Devices; base UI sprite icons and the device front render
  (`crates/flipper-ui/assets/remote/device.png`), cropped to 1740×743 and
  shipped as `public/assets/device.png` with unmodified source copy
  `brand/device-reference.png`.

## App catalog and icons

- **flipctl-apps** (https://github.com/flipperdevices/flipctl-apps) — MIT;
  published app names, catalog structure and app icons extracted for the
  simulation. No app runtime code is bundled from that repository.

## Artwork

- **Device render** — original Flipper One front render from `flipctl-slint`
  (MIT, © 2026 Flipper Devices), cropped to 1740×743; see the `flipctl-slint`
  credit above and [LEGAL.md](LEGAL.md).
- **Brand mark and favicon** — original amber chamfered “F” monogram.
- **Desktop wallpaper mark** — official Flipper splash logo (dolphin +
  FLIPPER wordmark) from `flipperdevices/flipperone-linux-build-scripts`,
  included unmodified at the project owner's request for the simulated
  Desktop Mode only; see [LEGAL.md](LEGAL.md) and
  [ASSET_SOURCES.md](../ASSET_SOURCES.md). Rights remain with Flipper Devices
  Inc.; no license file was found in the source repository.
- **Screens and scenes** — all 256×144 panel screens, TV scenes and the rest of
  the desktop artwork are procedural drawings written for this project (except
  the credited wallpaper mark above).

## Research and inspiration

- Flipper One public documentation, dev logs and repository ecosystem
  (https://docs.flipper.net/one) — used as factual reference for capability
  names and specifications only; no prose copied; the desktop wallpaper mark
  is credited above.
- The Flipper One community: everyone publishing profiles, app ideas, tests and
  design discussion in public.

## Original work

- Simulation engine, panel paint kit, app logic, TV renderer, desktop window
  manager, procedural scenes, copy, architecture and documentation were
  written for Flipper One Demo (MIT). The 50 shipped `/apps` panel apps and the
  25 feature additions are original TypeScript code for this project (MIT).

## Attribution obligations when redistributing

1. Keep `LICENSE`, `NOTICE`, `LICENSES/` and `public/licenses/` intact.
2. Keep the CC BY-SA 3.0 credit for HaxrCorp 4090 (loaded in the UI as
   `OpenMono`) and its FontStruct link, and license any modified version of
   that font under CC BY-SA 3.0. The unverified `HaxrCorp-4089.woff2` file is
   not part of this repository.
3. Keep the MIT notices for Busy9px, flipctl-slint, flipctl-apps, React and
   scheduler.
4. Do not use the Flipper name, logo or trade dress to promote forks or to
   imply endorsement. The bundled render and desktop wallpaper mark are factual
   depiction of the studied device and theme, not project logos.

See [LEGAL.md](LEGAL.md) and [ASSET_SOURCES.md](../ASSET_SOURCES.md).
