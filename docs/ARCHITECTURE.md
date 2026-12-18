# Architecture

Flipper One Demo is a single-page React 19 + Vite 8 + TypeScript strict app.
It has no server, router, state library or CSS framework. The entire product is
a pure state machine rendered to three surfaces: the 256×144 panel canvas, the
TV canvas, and the Desktop Mode DOM.

## Runtime overview

```
App.tsx
  ├─ loadAssets()               preload fonts, icons, device image (loader progress)
  ├─ <Loader>                   boot log overlay, then fades out
  └─ <Demo assets>
       ├─ reducer state        useReducer(demoReducer, createInitialState)
       ├─ keyboard/power/PTT   global listeners (Demo.tsx)
       ├─ <DeviceStage>        device image + hotspot buttons + PanelRenderer
       ├─ <ExternalStage>      TV canvas + click remote (HDMI/CEC profiles)
       ├─ <DesktopStage>       desktop window manager (Desktop Mode)
       ├─ <TouchDeck>          on-page button deck
       └─ <Ticker>/<Guide>/<SiteFooter>
```

### State (`src/flipper/types.ts`)

`DemoState` contains everything needed to draw a frame:

- power and boot: `powered` (`off | bootmenu | boot | on`), `bootStartedAt`,
  `bootProfile`, `activeProfile`, `bootMenuIndex`, plus boot options, profile
  entries, snapshots and recovery/installer/MCU state (`boot.ts`)
- navigation: `route`, `history`, `cursor`, per-route `cursors`
- apps: `apps` (rich state for classic apps, `lab: Record<LabAppId,
  LabAppState>` and `custom: Record<string, CustomState>` for apps loaded from
  `/apps`), `builtin` (Power Meter / Router dashboard), `openApps`,
  `removedApps`, `switcher`
- TV: `tv` (`section`, `index`, `mode`, `volume`, playback timers, settings,
  `progress` per video and `sleepDeadline`)
- system: `settings` (backlight, sound, haptics, autolock, clock, `dnd`,
  `batterySaver`, `saverPrevBacklight`) and `system` (Wi-Fi, IPv6, NAT/bridge,
  mobile data, antenna, `hotspotOn`, `vpnOn`, `firewallOn`). `vpnOn` and
  `firewallOn` are the single source for Quick Settings, Routing and the Router
  dashboard.
- built-in screens: `builtin.powerMeter` keeps the rolling `history` samples,
  monotonic `peak` and `lastSampleAt`; `builtin.router` keeps failover, QoS and
  lease reservations.
- transient UI: `modal`, `toast`, `notifications` (last 8, wall-clock `at`),
  `appFilter`, `pressedKey`, `pressedUntil`, `ptt`

### Reducer (`src/flipper/engine.ts`)

`demoReducer(state, action)` is pure and handles:

- `key`: boot-menu navigation, modal/switcher handling, Media Box key capture,
  soft keys (ESC/VIEW/POWER/EDIT/RUN), D-pad, OK, BACK
- `powerLong`: off ↔ boot menu transitions
- `ptt`: simulated push-to-talk flag
- `tv`: remote actions from `ExternalStage`
- `tick`: boot completion, scan completion, ping replies, speed test phases,
  TV timers, lab-app ticks, toast/key timeout cleanup

Screen-specific handlers are split into `handleSoft`, `primaryAction`,
`adjustLeftRight`, `moveVertical`, `handleBack`, and the tick block. They are
verbose but deterministic and easy to test by calling the reducer directly.
All toasts go through `withToast` in `src/flipper/toast.ts`, which records the
notification history and suppresses the transient toast while DND is on. The
engine, boot tools, lab apps, built-in screens, TV and custom-app runtime all
use this one emitter.

### Panel rendering (`src/flipper/draw.ts`)

`PanelRenderer` owns a 256×144 offscreen canvas:

1. `drawScreen` paints a greyscale frame using three custom pixel fonts
   (`OpenMono`, `OpenBusy`, `OpenSporty` loaded via `FontFace`).
2. `PanelRenderer.render` reads the pixel data, quantises each value to the
   nearest of 25 design-token greys and maps it through an amber backlight LUT.
3. The result is written to the visible canvas at 1:1; CSS scales it with
   `image-rendering: pixelated`.

Layout constants: status bar 0–13 px, content 14–129 px, soft-key bar 130–144
px. `drawSoftbar` always paints the five soft-key labels returned by
`softLabels(state)`.

### Device surface (`DeviceStage.tsx`)

The device render (`public/assets/device.png`) is the original Flipper One
front render from `flipctl-slint` (MIT, © 2026 Flipper Devices), cropped to
1740×743 from the 2048×1080 source with 24 px transparent padding. It sits
above the live 256×144 canvas, which shows through the render's transparent
screen cutout. An absolutely positioned hotspot layer covers the device.
Hotspot geometry lives in `DEVICE_ZONES` (`src/flipper/data.ts`) as fractions
of the 1740×743 image and defines **14 zones**: 13 hardware buttons (PTT, soft
keys ESC/VIEW/POWER/EDIT/RUN, D-pad UP/LEFT/OK/RIGHT/DOWN, app switcher, BACK)
plus the touchpad. The middle soft key is the power button; the dark key below
the D-pad is the app switcher; the orange round key is BACK. There is no
separate round power hotspot. Each zone maps to a `Key` or the touchpad.
Touchpad pointer drags become arrow keys, taps become OK. Hovering reveals
labels; pressing adds feedback.

### External surfaces

- **TV** (`ExternalStage.tsx`, `tv.ts`, `tvDraw.ts`): a 640×360 canvas with a
  Kodi-style library, 12 procedural scenes, player, slideshow, visualizer and a
  compact 9-row settings grid. Sleep timer, subtitles, audio-track selection
  and per-video resume progress are stored in `TvState` (`sleepDeadline`,
  `progress`, `settingValues`). The on-page remote always works; physical keys
  control the TV when the Media Box app is active. Volume is handled by
  `TvAction` `volup`/`voldown`.
- **Desktop** (`DesktopStage.tsx`, styles in `external.css` and
  `desktop-extra.css`): a 480×300 logical desktop scaled to fit its monitor or
  the full viewport. The terminal and system monitor open at boot; windows are
  DOM nodes with drag, focus, minimize, maximize, close and Alt+Arrow snapping.
  Dock apps: Files, Terminal, Browser, Video (MPV), Software, Network Lab,
  System Monitor, Notes and Settings. Top-bar controls open the calendar/Night
  Light popover, notification center, window overview and shortcut help;
  Ctrl+Space or the dock launcher opens app search. The fullscreen button, the
  top-bar button or **F** toggles native fullscreen with a CSS-overlay
  fallback; **Esc** exits. The browser has extra router/5G/SDR/docs pages and
  the terminal supports `handheld-os`, `profiles`, `btrfs-show-space`, `apps`,
  `5g`, `sdr`, `power`, `usb`, `neofetch`, `date`, `uptime`, `whoami`, `pwd`,
  `ls [dir]`, `cat`, `mkdir`, `touch`, `rm`, `free -h`, `df -h`, `ip a`,
  `history`, `theme`, `wifi scan` (virtual lab) and `open`. Files creates,
  uploads, renames and deletes entries in the persistent VFS; opening a text
  file loads it in Notes, where Save writes it back. Software has live search,
  category filters including Local Apps, and installs/removes AppImages and
  FlipCTL `.fap.*` scripts in `~/Apps`; Network Lab edits the virtual Wi-Fi APs.
  MPV has speed, loop and seek controls; Notes has live counts and `.txt`
  export. The desktop tree stays mounted while hidden during the Media Box
  detour so window state survives.
- **Virtual file system and Wi-Fi lab** (`src/flipper/vfs.ts`,
  `src/flipper/networkLab.ts`): module stores outside `DemoState`, exposed to
  React through `useSyncExternalStore`. The VFS persists under
  `flipper-one-demo.vfs.v1` and seeds `/home/lab` plus `~/Apps`; uploads validate
  AppImage magic (`ELF` + `AI\x01`/`AI\x02`) or the `# /// flipctl` script
  manifest before a file becomes a local app (`local:<filename>`), shown in
  Software, the handheld Apps filter (Local Apps), app info and app switcher.
  AppImages are never executed. The lab persists under
  `flipper-one-demo.network-lab.v1`; `labWifiNetworks()`,
  `labWifiAudits()` and `labWifiCameras()` derive the handheld scanner, audit
  and cam-detector lists (including virtual signal drift) from those APs only.
  Nothing reads the host's real Wi-Fi adapter.
- **External visibility** (`engine.ts`): `showTv(state)` is true for the Media
  profile or the Media Box app; `showDesktop(state)` is true for the Desktop
  profile. `Demo.tsx` switches the stage to a two-column split when either is
  visible.

### Lab-app modules (`src/flipper/lab/`)

The 22 lab apps (catalog apps and built-in expansions) use a small plugin
architecture:

- `contract.ts` — `LabModule` interface, `patchLab`, `labToast`, `labModal`
- `kit.ts` — canvas paint helpers for the panel look (pixel fonts,
  chamfered selection frame, scrollable menu, gauge, sparkline, waveform)
- `catalog.ts` — metadata for the lab apps (names, icons, runtimes)
- `state.ts` — creates one generic `LabAppState` per app
- `network.ts`, `system.ts`, `compute.ts`, `modules.ts` — implementations
- `index.ts` — registry used by `engine.ts` and `draw.ts`

Each module owns its ids and exports `soft`, optional `onOpen`, `onSoft`,
`onPrimary`, `onAdjust`, `onVertical`, `onBack`, `onTick`, and `draw`.
Handlers return `null` when they do not consume an input. The generic
`LabAppState` (`page`, `cursor`, `running`, `step`, `startedAt`, `value`,
`value2`, `mode`, `text`, `lines`, `flags`) is intentionally flexible.

### Custom apps (`/apps`)

Simple, self-contained apps live in the repository root under `apps/`, one
folder per app with an `app.ts` file. No core list needs editing.

- `src/flipper/custom/registry.ts` uses Vite `import.meta.glob` to import
  every `/apps/*/app.ts` at build time. Folders starting with `_` or `.` are
  excluded (so `apps/_template` is only a starter). Each folder becomes app id
  `custom:<folder>`. Optional `/apps/*/icon.png` files are imported as asset
  URLs and loaded by `assets.ts`.
- `src/flipper/custom/index.ts` is the SDK imported by app files: `defineApp`
  plus the paint kit re-exported from `lab/kit.ts`. Data files append the
  discovered metadata (`CUSTOM_APP_META`) to `APPS`, so custom apps appear in
  the Apps list, app info, app switcher, Desktop software manager and `APPS`
  counters like built-in ones.
- `src/flipper/custom/runtime.ts` owns the custom-app lifecycle. Each app gets
  a plain-data state slice in `state.apps.custom` (created from `initialState`
  on boot and reset when the app is killed in the app switcher). It validates
  definitions, invokes `onOpen`, `onKey`, `onBack` and `onTick` with a small
  context (`state`, `now`, `toast`, `modal`), shallow-merges returned state
  patches, and draws through a try/catch bridge. Toast effects and handler
  errors go through the shared `withToast` emitter, so DND and notification
  history apply to custom apps too; draw errors show an error panel. The demo
  keeps running.
- `engine.ts` dispatches keys and ticks for custom apps through this runtime:
  D-pad, OK, VIEW, EDIT and RUN go to `onKey`; BACK/Backspace/ESC call
  `onBack` first and leave the app when it returns nothing; POWER, the app
  switcher and power hold stay system-level. `draw.ts` calls the runtime's
  draw bridge for the panel frame.
- `apps/README.md` is the authoring guide. The repository ships 50 new panel
  apps plus `apps/example-counter` (51 loaded apps, 86 apps total with the 35
  built-ins); `apps/_template` is a copyable starter.

### Adding an app

**Custom app (recommended for simple apps):** copy `apps/_template` to
`apps/<name>/`, edit `app.ts` (and optionally add `icon.png`), then run
`npm run typecheck && npm run build`. Vite discovers the folder automatically.
See [apps/README.md](../apps/README.md) for the API, key map and panel drawing
bounds.

**Built-in catalog app (core demo app):**

1. `types.ts`: add the id to `LabAppId`; add any non-lab state to `AppStates`.
2. `lab/catalog.ts`: add metadata and an icon under `public/assets/icons/`.
3. `data.ts`: register the icon in `ICON_FILES` and include the app in `APPS`
   (or in `LAB_APP_META`, which `APPS` composes).
4. Implement a `LabModule` (new file or existing category module) and register
   it in `lab/index.ts`.
5. Verify typing, drawing bounds, every soft key, BACK, tick and app-switcher
   close behaviour. Run `npm run typecheck && npm run build`.

## Boot, profiles and TV data flow

- `createInitialState(now)` starts at the boot menu (`powered = "bootmenu"`).
- OK/RUN calls `bootProfile`, which records the chosen profile and starts a
  `BOOT_MS` (1750 ms) boot animation. On tick completion the device enters
  `on`; Media boots into `mediabox`, Router boots into `router`, Desktop opens
  the desktop surface, No Graphics shows the headless gate, others boot to
  Home.
- Power long-press from `off` opens the boot menu; from `on` switches off.
  Settings → Reboot also returns to the boot menu.
- Profile metadata and boot splash phases live in `OS_PROFILES` (`data.ts`).
  `boot.ts` / `bootDraw.ts` implement the boot menu, profile manager
  (clone/rename/delete/default), snapshots (create/restore/delete), boot
  options (default/storage/kernel/video), recovery, installer dry-run/write
  and MCU power-bank mode.
- `builtin.ts` implements the Power Meter and Router dashboard screens, which
  are dispatched from `engine.ts` and drawn by `draw.ts`.

## Testing and checks

There is no unit-test framework in the repository. CI runs strict typecheck
and a production build (including all `apps/*/app.ts` files). For UI checks,
run the app and drive it with keyboard and pointer input; the `aria-label`s on
controls and the stage state readout make Playwright automation
straightforward. Every interactive flow should be
verified at 1440 px desktop width and 390 px mobile width.

## Performance notes

- The panel is only 256×144 pixels; the per-pixel quantiser is cheap.
- `requestAnimationFrame` drives drawing; scans and timers are derived from
  timestamps so pausing the tab does not stall state.
- Desktop and TV canvases are independent; hidden desktop windows remain
  mounted, but drawing for unmounted TV is skipped.
- No network requests occur after the initial document/asset load.
