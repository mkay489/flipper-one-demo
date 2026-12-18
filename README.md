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
- **86 interactive apps** — 35 built-in apps (all 29 apps from the published
  community app catalog plus Wi-Fi Cam Detector, WLAN Security, Network
  Scanner, TV Media Box, 5G Modem and the Expansion Bay) and 51 apps in
  [`apps/`](apps/README.md) (50 new panel apps plus the Counter example).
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
  with four pages (including live history and peak hold), five scenarios,
  charger and USB-PD readouts; a six-page router dashboard with multi-WAN,
  failover, clients, VPN, firewall, QoS priorities and DHCP leases.
- **TV Media Box over HDMI/CEC** — a simulated TV appears next to the handheld
  with a Kodi-style library, player, slideshow, visualizer, settings, sleep
  timer, subtitles, audio-track selection, per-title resume progress and an
  on-page remote.
- **Desktop Mode over USB-C DisplayPort** — a dark/orange desktop with the
  official Flipper splash logo bottom right, orange wallpaper geometry,
  full-width dock, pre-opened log terminal and teal system monitor, plus a
  persistent virtual file manager (create, upload, rename, delete; saved in
  localStorage), browser, notes with `.txt` export, settings, software/app
  manager with live search and category filters (installs local AppImages and
  FlipCTL `.fap.*` scripts into `~/Apps`, validates ELF/AppImage and manifest
  headers, shows SHA-256, removes them), Network Lab (virtual Wi-Fi access
  points), MPV media player with speed, loop and seek controls, window
  snapping (Alt+Arrows), app search (Ctrl+Space),
  calendar popover, notification center, window overview and shortcut help
  (`?`). Press **F** or the fullscreen button to use the desktop fullscreen
  (Esc exits). Window state survives a detour through the Media Box app.
- **SDR and FPV** — 48-channel 5.8 GHz analog FPV receiver with scan, tuning,
  gain, fit, stream and auto-tune; plus a wideband Radio Detector.
- **Wi-Fi and network lab** — Network Lab in Desktop Mode defines the virtual
  access points; Wi-Fi Scanner, Wi-Fi Cam Detector and WLAN Security audit read
  only those APs (empty lab = no networks, never a host scan). Plus Network
  Scanner with passive log, Ping, Speed Test, Browser, multi-WAN router views,
  5G modem with SIM/eSIM and antenna telemetry.
- **Expansion Bay** — M.2 and GPIO modules: 5G, LoRa (Meshtastic / MeshCore /
  Reticulum), GNSS, SDR, camera, walkie-talkie, NVMe, NPU and Power Bank.
- **Hardware test tools** — Thermals, Disk Benchmark, Dither Test, Tone Lab,
  NAU8822 codec bring-up and LED / Ethernet test utilities.
- **Accessible controls** — mouse, touch, touchpad swipes and a full keyboard
  map. Screen-reader labels and reduced-motion support are included.

## New in this release: 25 features and 50 apps

### 25 new features

**Desktop Mode (10)**

1. **Window snapping** — Alt+Left/Right snap the active window to a half,
   Alt+Up toggles maximize, Alt+Down restores.
2. **Desktop search launcher** — Ctrl+Space or the dock Flipper launcher opens
   a searchable app launcher (arrows select, Enter opens, Esc closes).
3. **Clock and calendar popover** — full date, ISO week, uptime and a Night
   Light quick toggle.
4. **Notification center** — unread badge, timestamped history of desktop
   actions and Clear all.
5. **Window overview** — Focus/Open, Minimize and Close for every window plus
   a Show desktop toggle.
6. **Expanded terminal commands** — `date`, `uptime`, `whoami`, `pwd`, `ls`,
   `cat`, `mkdir`, `touch`, `rm`, `free -h`, `df -h`, `ip a`, `history`,
   `theme`, `wifi scan` (virtual lab) and `open <app>`.
7. **Software manager search and category filters** — live search, category
   chips with counts and an empty state across all 86 apps, plus local
   AppImage/FlipCTL script install and removal.
8. **MPV controls** — playback speed (0.5x/1x/1.5x/2x), loop toggle and a
   clickable seek bar.
9. **Notes enhancements** — live word/character/line counts and `.txt` export.
10. **Keyboard shortcuts help** — `?` or the top-bar button opens the shortcut
    list.

**Handheld OpenUI (8)**

11. **Quick Settings screen** — new Home row with 13 controls (Wi-Fi, mobile
    data, IPv6, NAT, hotspot, VPN, firewall, DND, battery saver, sound,
    haptics, backlight and notifications).
12. **Do Not Disturb** — hides transient toasts from engine, built-in and
    custom apps, keeps notification history and shows a DND status badge.
13. **Battery Saver** — caps backlight at 30%, restores the previous level
    when turned off and shows a SAVER status badge.
14. **Hotspot toggle** — Quick Settings and Routing row with simulated AP name
    and client count.
15. **VPN toggle** — Quick Settings and Routing row for the simulated WireGuard
    tunnel.
16. **Firewall toggle** — Quick Settings and Routing row for the simulated
    default-drop policy.
17. **Apps category filter** — VIEW cycles All, Network, Media, System, Tools,
    Games, Custom Apps (all 51 `/apps` apps) and Local Apps (installed from
    `~/Apps`); the breadcrumb shows the active filter.
18. **Notification history** — Quick Settings → Notifications lists recent
    toasts with timestamps, even when DND hid them.

**TV Media Box (4)**

19. **Sleep timer** — Off/1/5/15/30 min with countdown badge and automatic stop.
20. **Subtitles** — Off/English/German with timed mock captions in the player.
21. **Audio track selector** — English 5.1, English Stereo or German 5.1 with a
    player badge.
22. **Resume progress** — per-video saved position, progress bars on cards and
    a resume toast when reopening.

**Router and Power Meter (3)**

23. **QoS page** — per-client priority (High/Normal/Low) with simulated limit
    summary.
24. **DHCP leases page** — lease list with Static/Dynamic reservation toggle.
25. **Power Meter History & Peak page** — live rolling graph from recorded
    samples, 60 s average and peak hold.

### 50 new apps

All 50 are normal simulation-only apps under [`apps/`](apps/README.md), built
with the custom-app SDK and the existing built-in icons.

| Category | Apps |
| --- | --- |
| Productivity & time (12) | Pomodoro Timer, Unit Converter, Tip Calculator, Stopwatch, Countdown Timer, World Clock, Habit Tracker, Water Tracker, Grocery List, Budget Planner, Packing List, Expense Log |
| Utilities & reference (13) | Random Picker, Dice Roller, Coin Flipper, Password Forge, QR Sketch, Palette Lab, Binary Clock, Hex Viewer, Resistor Code, Subnet Calculator, Logic Gates, Periodic Table, Planet Guide |
| Science, outdoors & health (9) | Star Map, Moon Phase, Tide Table, Weather Station, Compass Rose, Pedometer, Pulse Coach, Sleep Log, Caffeine Log |
| Kitchen, home & hobbies (8) | Recipe Cards, Brew Timer, Tea Steep, Plant Care, Aquarium Monitor, Guitar Tuner, Chord Library, Drum Sequencer |
| Creative & games (8) | Metronome, Morse Trainer, Pixel Paint, ASCII Banner, Memory Grid, Tic-Tac-Toe, Lights Out, Pixel Snake |

## Feature coverage

The full capability matrix — hardware specs, stock profiles, all 29 catalog
apps plus 6 built-in/expansion apps, the 50 shipped `/apps` apps, the 25 new
features, modules, and which items are interactive simulations vs.
informational — lives in [docs/FEATURE_MATRIX.md](docs/FEATURE_MATRIX.md).

### Built-in apps (35) plus 51 `/apps` apps

These 35 built-in apps ship with the project. In addition, 51 apps live under
[`apps/`](apps/README.md): the 50 new panel apps listed above plus the
`example-counter` example, for **86 working apps** in total. Every folder you
add under `apps/` becomes an extra app in the demo. The `apps/_template`
folder is a copyable starter that is not loaded.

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

### Desktop Mode shortcuts

| Input | Action |
| --- | --- |
| F | Toggle desktop fullscreen |
| Esc | Exit fullscreen or close the open panel |
| Ctrl+Space | Open desktop app search |
| Alt+Left / Alt+Right | Snap the active window to the left/right half |
| Alt+Up / Alt+Down | Maximize / restore the active window |
| ? | Open the keyboard shortcuts help |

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
apps/                      51 shipped apps + starter: one folder per app with app.ts
  _template/               copyable starter (ignored by the loader)
  example-counter/         loaded example custom app
  pomodoro-timer/ ...     50 new panel apps (see the list above)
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
    vfs.ts                 localStorage-backed virtual file system and local apps
    networkLab.ts          virtual Wi-Fi access points used by the handheld
    engine.ts              pure reducer: keys, boot, profiles, app logic
    toast.ts               shared toast/notification emitter (DND + history)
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
