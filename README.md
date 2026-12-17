# Flipper One Demo

**An independent, interactive browser study of a pocket Linux multi-tool — every control, screen, profile and app simulated in one tab.**

[![License: MIT](https://img.shields.io/badge/license-MIT-ff8200.svg)](LICENSE)
[![Simulation only](https://img.shields.io/badge/simulation-only-0b0c0d.svg)](#simulation-only)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](tsconfig.json)
[![Vite](https://img.shields.io/badge/Vite-8-646cff.svg)](https://vite.dev)

**Live demo:** <https://flipper-one-demo.vercel.app>

> ### Independent, unofficial fan-made interaction study
>
> Independent, unofficial fan-made interaction study. Not affiliated with,
> endorsed by, or sponsored by Flipper Devices Inc. Flipper One and Flipper are
> trademarks of Flipper Devices Inc., used only for factual reference.
> Simulation only.
>
> Flipper One Demo is an independent, simulation-only interaction study
> inspired by the **Flipper One** handheld. It is **not** an official product,
> website, firmware, support channel or security tool. The device picture is
> the original Flipper One front render from the MIT-licensed
> [flipctl-slint](https://github.com/flipperdevices/flipctl-slint) repository,
> credited in [NOTICE](NOTICE); the project name and UI brand use “Flipper One
> Demo” with a clear unofficial disclaimer. No firmware binaries or documentation text are included. See
> [docs/LEGAL.md](docs/LEGAL.md).

---

## What is this?

A high-fidelity, fully client-side simulation of a handheld Linux multi-tool:
a 256×144 greyscale LCD, physical buttons and touchpad, a boot menu with
switchable OS profiles, HDMI/CEC TV output, a USB-C desktop mode, and the full
published app catalog — plus the security, SDR, networking and expansion
features announced for the device.

Everything runs in the browser. There is no backend, no account, no analytics
and no real hardware, radio or network access. Every readout is deterministic
mock data drawn on a canvas.

## Highlights

- **Original Flipper One look** — the page shows the official front render from
  the MIT-licensed `flipctl-slint` repository, with 14 live hotspots (five soft
  keys, D-pad, touchpad, app switcher, Back and PTT).
- **35 built-in interactive apps** — all 29 apps from the published
  community app catalog, plus Wi-Fi Cam Detector, WLAN Security, Network
  Scanner, TV Media Box, 5G Modem and the Expansion Bay.
- **Your own apps in `/apps`** — drop a folder with an `app.ts` file into
  [`apps/`](apps/README.md) and it appears in the Apps list of the demo. No
  registration step; the build finds it automatically.
- **6 bootable OS profiles** — Normal (OpenUI base), Desktop Mode, TV Media
  Box, Router, No Graphics and Minimal System.
- **Boot menu and profile tools** — pick a profile, manage defaults, storage
  source, kernel and video output, clone/rename/delete profiles, create and
  restore snapshots, run the simulated recovery and installer flows, and switch
  to MCU power-bank mode.
- **Power Meter and Router dashboard** — a dedicated whole-system wattmeter
  with three pages, five scenarios, charger and USB-PD readouts; a four-page
  router dashboard with multi-WAN, failover, clients, VPN and firewall views.
- **TV Media Box over HDMI/CEC** — a simulated TV appears next to the handheld
  with a Kodi-style library, player, slideshow, visualizer and an on-page remote.
- **Desktop Mode over USB-C DisplayPort** — a dark/orange desktop with the
  official Flipper splash logo bottom right, orange wallpaper geometry,
  full-width dock, pre-opened log terminal and teal system monitor, plus file
  manager, browser, notes, settings, software/app manager, MPV media player
  and expanded browser pages. Press **F** or the
  fullscreen button to use the desktop fullscreen (Esc exits). Window state
  survives a detour through the Media Box app.
- **SDR and FPV** — 48-channel 5.8 GHz analog FPV receiver with scan, tuning,
  gain, fit, stream and auto-tune; plus a wideband Radio Detector.
- **Wi-Fi and network lab** — Wi-Fi Scanner, Wi-Fi Cam Detector, WLAN Security
  audit, Network Scanner with passive log, Ping, Speed Test, Browser, multi-WAN
  router views, 5G modem with SIM/eSIM and antenna telemetry.
- **Expansion Bay** — M.2 and GPIO modules: 5G, LoRa (Meshtastic / MeshCore /
  Reticulum), GNSS, SDR, camera, walkie-talkie, NVMe, NPU and Power Bank.
- **Hardware test tools** — Thermals, Disk Benchmark, Dither Test, Tone Lab,
  NAU8822 codec bring-up and LED / Ethernet test utilities.
- **Accessible controls** — mouse, touch, touchpad swipes and a full keyboard
  map. Screen-reader labels and reduced-motion support are included.

## Feature coverage

The full capability matrix — hardware specs, stock profiles, all 29 catalog
apps plus 6 built-in/expansion apps, modules, and which items are interactive
simulations vs. informational — lives in
[docs/FEATURE_MATRIX.md](docs/FEATURE_MATRIX.md).

### Built-in apps (35) plus custom apps

These 35 built-in apps ship with the project. Every folder you add under
[`apps/`](apps/README.md) becomes an extra app in the demo. A ready example
(`apps/example-counter`) is included; the `apps/_template` folder is a copyable
starter that is not loaded.

| Category | Apps |
| --- | --- |
| Network & security | Browser, Ping, Speed Test, Wi-Fi Scanner, Wi-Fi Cam Detector, WLAN Security, Network Scanner |
| SDR | FPV Receiver, Radio Detector |
| Media | TV Media Box, Internet Radio, Video Player, Screen Recorder, Voice Recorder |
| System | System Monitor, Uptime, Thermals, 5G Modem |
| USB gadget | USB Analyzer, USB Audio Bridge, USB BT Keyboard Touchpad, USB Device Bridge |
| Games & runtimes | Doom (original raycaster demo), Hello World, Python Runtime, JavaScript Runtime |
| Test tools | Breathing LED, Disk Benchmark, Dither Test, ETH LED, Ethernet Tester, NAU8822 Bring-up, Network LEDs, Tone Lab |
| Expansion | Expansion Bay (M.2 / GPIO modules) |

### OS profiles (6)

| Profile | Purpose in the demo |
| --- | --- |
| Normal | Standard handheld OpenUI session with every app |
| Desktop Mode | USB-C DisplayPort desktop on an external monitor |
| TV Media Box | HDMI 2.1 + CEC TV interface |
| Router | Multi-WAN gateway dashboard and network focus |
| No Graphics | Headless profile with video output disabled |
| Minimal System | Base system without extra apps |

## Controls

| Input | Keyboard | Action |
| --- | --- | --- |
| D-pad | Arrow keys | Move / adjust |
| OK | Enter | Open / confirm |
| BACK | Backspace or Esc | Back |
| ESC | Z | Soft key 1 (close/back) |
| VIEW | X | Soft key 2 (context action) |
| POWER | C or tap | Power menu |
| EDIT | V | Soft key 4 (context action) |
| RUN | B | Soft key 5 (primary action) |
| App switcher | Tab | Switch or close running apps |
| PTT | A (hold) | Simulated push-to-talk |
| Power hold | P (hold 1 s) | Off / boot menu |

On the device itself, hover or tap the highlighted hotspots. The touchpad
supports swipes and taps. Every screen shows its five soft-key labels below
the panel.

## Quick start

Requirements: **Node.js 22** and npm.

```bash
npm ci
npm run dev       # http://localhost:5173
npm run typecheck # strict TypeScript check
npm run build     # production bundle in dist/
npm run preview   # serve the production build
```

There are no environment variables, no API keys and no server runtime.

## Your own apps (`/apps`)

Write an app in one folder under `/apps`. No list or registry needs editing.

```bash
cp -r apps/_template apps/my-app
# edit apps/my-app/app.ts, then:
npm run dev
```

1. The folder must sit directly under `apps/` and contain `app.ts` with a
   default export from `defineApp(...)`.
2. The folder name becomes the app id (`custom:<folder>`). Use lowercase
   letters, numbers and hyphens. Folders starting with `_` or `.` are
   ignored, so `_template` is never loaded.
3. Boot the **Normal** profile, open **Home → Apps** and start your app.
   Keys, touchpad, soft-key labels, toasts and dialogs work like on the
   built-in apps.
4. Optional: add your own `icon.png` in the same folder.
5. Commit and push to GitHub. If your Vercel project is connected to the
   repository, Vercel rebuilds and includes the app automatically.

A minimal app fits in one file:

```ts
import { C, defineApp, fill, text } from "../../src/flipper/custom";

export default defineApp<{ count: number }>({
  name: "My App",
  description: "My first custom app.",
  initialState: { count: 0 },
  softKeys: ["Close", "", "Power", "", "+1"],
  onKey(ctx, key) {
    if (key === "ok" || key === "run") {
      ctx.toast(`Count ${ctx.state.count + 1}`);
      return { count: ctx.state.count + 1 };
    }
  },
  draw(gfx, { state }) {
    fill(gfx, 16, 40, 224, 30, C.black);
    text(gfx, "MY APP", 24, 60, "active", C.white);
    text(gfx, String(state.count), 232, 60, "active", C.white, "right");
  },
});
```

Custom apps run in the browser and are **simulation only**: no network calls,
no real hardware or radio access, no shell commands. The full API, key map,
paint kit, icon rules and troubleshooting guide are in
[apps/README.md](apps/README.md).

## Architecture

```
apps/                      your own apps: one folder per app with app.ts
  _template/               copyable starter (ignored by the loader)
  example-counter/         loaded example custom app
src/
  App.tsx                  preloads fonts/icons, shows loader, mounts Demo
  components/
    Demo.tsx               page shell, global keyboard, power hold, stage layout
    DeviceStage.tsx        device render + hotspot overlay + LCD canvas host
    ExternalStage.tsx      HDMI/CEC TV surface and click remote
    DesktopStage.tsx       DOM window manager for Desktop Mode
    Guide.tsx              ticker, controls reference, footer
    TouchDeck.tsx          on-page button deck
  flipper/
    types.ts               state and action types
    data.ts                profiles, app catalog, mock datasets, hotspot geometry
    engine.ts              pure reducer: keys, boot, profiles, app logic
    draw.ts                LCD renderer (256×144) + amber greyscale blitter
    boot.ts / bootDraw.ts  boot menu, profiles, snapshots, recovery, installer, MCU
    builtin.ts             Power Meter and Router dashboard screens
    tv.ts / tvDraw.ts      TV state machine and renderer
    lab/                   contract + modules for the catalog apps
    custom/                SDK, auto-discovery, runtime and draw bridge for /apps
  *.css                    design system, stage, TV, desktop, guide
```

- **Pure state core.** `demoReducer` in `src/flipper/engine.ts` handles every
  key, tick, power action and TV command without DOM access.
- **Canvas panel.** `PanelRenderer` draws the 256×144 interface, quantises it
  to a 64-grey palette and applies the amber backlight.
- **Modular lab apps.** Each catalog app implements a small `LabModule`
  contract (`soft`, `onPrimary`, `onAdjust`, `onVertical`, `onBack`, `onTick`,
  `draw`) in `src/flipper/lab/`. The engine and renderer only dispatch.
- **Custom apps from `/apps`.** Vite discovers every `apps/*/app.ts` at build
  time. A small runtime in `src/flipper/custom/` stores each app's state,
  forwards keys and ticks, and catches errors so a broken custom app cannot
  stop the demo.
- **Independent surfaces.** TV and Desktop are separate React trees driven by
  the same state, so a profile or Media Box switch never loses window state.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Screenshots

No screenshots are committed yet. Capture your own from the running app and
save them under `docs/screenshots/`, then link them here. Suggested captures:

| File | Scene |
| --- | --- |
| `docs/screenshots/boot-menu.png` | Boot menu with the OS profiles |
| `docs/screenshots/tv.png` | TV Media Box with the HDMI surface and remote |
| `docs/screenshots/desktop.png` | Desktop Mode window manager |
| `docs/screenshots/fpv.png` | FPV Receiver tuning view |
| `docs/screenshots/modules.png` | Expansion Bay modules |

## Deploy to Vercel

The repository is a static Vite site and deploys without configuration:

1. Push your fork to GitHub.
2. In Vercel, **Add New → Project** and import the repository.
3. Use framework preset **Vite**, build command `npm run build`, output
   directory `dist`, Node.js **22.x**.
4. No environment variables are required.
5. Deploy. The included `vercel.json` already matches these settings.

The reference deployment is <https://flipper-one-demo.vercel.app>. Full
checklist and custom-domain notes: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Contributing

Contributions are welcome: new simulated apps, better mock datasets, renderer
polish, accessibility, documentation and tests. For a simple app, add a folder
under [`apps/`](apps/README.md); for core catalog apps, follow the
`LabModule` path in [CONTRIBUTING.md](CONTRIBUTING.md). Read
[CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md) first.

- Keep the project **simulation-only**. Do not add real scanning, packet
  capture, radio transmission, credential capture, exploit code, USB/serial
  device access or outbound network calls.
- Do not add third-party assets unless their license allows it and they are
  recorded in [ASSET_SOURCES.md](ASSET_SOURCES.md) and [NOTICE](NOTICE). The
  bundled device render is the MIT-licensed `flipctl-slint` front render; keep
  the unofficial disclaimer and do not imply affiliation or endorsement.
- Run `npm run typecheck && npm run build` before opening a pull request.

## Security

This is a static front end with no real attack surface against third parties.
See [SECURITY.md](SECURITY.md) for scope and private reporting.

## License

Original code and documentation are licensed under the [MIT License](LICENSE).
Third-party fonts, icons and dependencies keep their own licenses — see
[NOTICE](NOTICE), [LICENSES/](LICENSES/) and [ASSET_SOURCES.md](ASSET_SOURCES.md).
The MIT license does **not** grant any rights to the Flipper name, logo or
trade dress.

## Credits

Built with React, Vite and TypeScript. Pixel fonts and base sprite assets come
from open-source projects (flipctl-fonts, flipctl-slint, flipctl-apps) under
their respective licenses. The device render is the original Flipper One front
render from `flipctl-slint` (MIT, © 2026 Flipper Devices). A complete list and
provenance record is in [docs/CREDITS.md](docs/CREDITS.md).

**Not affiliated with, endorsed by, or sponsored by Flipper Devices Inc.**
