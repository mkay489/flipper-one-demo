# Brand and image sources

This folder holds the visual source files for Flipper One Demo and their
provenance. The page shows the original Flipper One look: the device image is
the front render published in the MIT-licensed `flipctl-slint` repository.

## `device-reference.png`

- **What:** unmodified copy of the Flipper One front render from
  `flipctl-slint`: `crates/flipper-ui/assets/remote/device.png`
  (https://github.com/flipperdevices/flipctl-slint). 2048×1080 RGBA with a
  transparent background and an already-transparent screen area (source px
  x 695–1283, y 312–643).
- **Content:** the render includes the "FLIPPER" wordmark, "PORTABLE LINUX
  COMPUTER" and the port/LED labels ("ETH 0", "ETH 1", "WI-FI", "LINK",
  "MIC"). It is used for factual depiction of the device in an unofficial
  study.
- **License:** MIT, © 2026 Flipper Devices (the repository's `REUSE.toml`
  covers `crates/**` as MIT). MIT does not grant trademark rights; the project
  uses the name Flipper One Demo with a clear unofficial disclaimer. See
  `../docs/LEGAL.md`.
- **SHA-256:** `cbe4162c57a0901f58149e34d5a696e265366d025eb16585306d5cef234bdd86`
- **Shipped copy:** `../public/assets/device.png` — the same pixels cropped to
  the content bounding box plus 24 px transparent padding, crop box
  (107,145)–(1847,888) → **1740×743 RGBA**. Nothing was recolored, redrawn or
  retouched. SHA-256
  `3f4c78274bd04af495abab22eda313402ed1a6c30abff0cc04e8b4f4ac07de65`.

## `preview-dark.png`

Preview composite of `public/assets/device.png` (resized to 1392 px wide) on
the site background `#0b0c0d`. Not shipped in `dist/`; kept for design review.

- **SHA-256:** `8248184da1d963273af957a4a791c91d4b9144f59c25cff51c128021e5b30e98`

## Hotspot geometry

`DEVICE_ZONES` in `src/flipper/data.ts` stores the 14 hotspot rectangles
(13 hardware buttons plus the touchpad) as fractions of the 1740×743 shipped
render. The screen rectangle for the live LCD canvas and glass overlay is
`left 33.7931%`, `top 22.4764%`, `width 33.8506%`, `height 44.6837%`. If the
render is ever replaced, update `DEVICE.width` / `DEVICE.height`, the screen
rect and hotspots in `src/flipper/data.ts`, the percentages in `src/stage.css`
and the `aspect-ratio` of `.stage__device`, then check every hotspot visually.

Hardware mapping: the five soft keys under the screen are ESC, VIEW, POWER
(the middle key is the power button), EDIT and RUN; the orange disc is the
D-pad with OK in the centre; the dark key below it is the app switcher; the
orange round key on the right is BACK; the orange tab on the top-left edge is
PTT; the textured pad on the left is the touchpad.

## Brand mark and favicon

The amber chamfered “F” monogram in `public/favicon.svg` and the header,
loader and footer is an original drawing created for Flipper One Demo (MIT).
It is not derived from the Flipper logo or wordmark. The official Flipper
splash mark shown inside the simulated Desktop Mode is separate and documented
in `ASSET_SOURCES.md`.
