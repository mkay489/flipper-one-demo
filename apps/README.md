# Your own apps (`/apps`)

Every folder in `/apps` that contains an `app.ts` file is a custom app. The
build finds it automatically — there is no list to edit. Apps you add here
appear in the demo on the handheld like any built-in app.

- The repository ships 50 new working panel apps plus `apps/example-counter/`
  (51 loaded apps; 86 apps total with the 35 built-in apps).
- `apps/example-counter/` is a small working example and is loaded by default.
- `apps/_template/` is a starter you can copy. Folders that start with `_` or
  `.` are ignored by the loader.
- Custom apps are **simulations only**. They draw on the 256×144 panel and
  use mock data. They must not call the network, run shell commands or touch
  real radios, USB devices or other hardware.

## Shipped apps

These 50 apps are normal custom apps in this folder and can be copied as
starting points. They reuse the built-in icon set and contain no third-party
assets or network calls.

| Category | Apps |
| --- | --- |
| Productivity & time | `pomodoro-timer`, `unit-converter`, `tip-calculator`, `stopwatch`, `countdown-timer`, `world-clock`, `habit-tracker`, `water-tracker`, `grocery-list`, `budget-planner`, `packing-list`, `expense-log` |
| Utilities & reference | `random-picker`, `dice-roller`, `coin-flipper`, `password-forge`, `qr-sketch`, `palette-lab`, `binary-clock`, `hex-viewer`, `resistor-code`, `subnet-calc`, `logic-gates`, `periodic-table`, `planet-guide` |
| Science, outdoors & health | `star-map`, `moon-phase`, `tide-table`, `weather-station`, `compass-rose`, `pedometer`, `pulse-coach`, `sleep-log`, `caffeine-log` |
| Kitchen, home & hobbies | `recipe-cards`, `brew-timer`, `tea-steep`, `plant-care`, `aquarium-monitor`, `guitar-tuner`, `chord-library`, `drum-sequencer` |
| Creative & games | `metronome`, `morse-trainer`, `pixel-paint`, `ascii-banner`, `memory-grid`, `tic-tac-toe`, `lights-out`, `snake-panel` |

## Quick start

1. Copy the template and give the folder a short name in lowercase letters,
   numbers and hyphens:

   ```bash
   cp -r apps/_template apps/my-app
   ```

2. Open `apps/my-app/app.ts` and change `name`, `description`, the initial
   state, the key handlers and `draw`.
3. Start the demo with `npm run dev` and open <http://localhost:5173>.
4. Boot the **Normal** profile. Go to **Home → Apps** and open **My App**.
5. Optional: delete `apps/example-counter/` when you no longer need it.

To publish, commit the new folder and push to GitHub. Vercel runs
`npm run build` and ships the app automatically. No extra configuration is
needed.

The folder name becomes the app id: `apps/my-app/app.ts` is
`custom:my-app`.

## Folder layout

```
apps/
├── README.md
├── _template/            ignored starter — copy this
│   └── app.ts
├── example-counter/      loaded example app
│   ├── app.ts
│   └── icon.png          optional icon
└── my-app/               your app
    ├── app.ts            required
    └── icon.png          optional icon
```

Rules:

- The folder must sit directly under `apps/`.
- The entry file must be named `app.ts` and must default-export `defineApp(...)`.
- Keep the app self-contained in its folder. Extra helper files can be
  imported with a relative path such as `./helper`.
- Use lowercase letters, numbers and hyphens for the folder name
  (`my-app`, `pomodoro-timer`). Do not start it with `_` or `.`.

## Minimal app

This complete app counts button presses and shows the count on the panel:

```ts
import { C, defineApp, fill, text } from "../../src/flipper/custom";

export default defineApp<{ count: number }>({
  name: "My App",
  description: "My first custom app.",
  status: "new",
  softKeys: ["Close", "", "Power", "", "+1"],
  initialState: { count: 0 },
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

`apps/example-counter/app.ts` shows more: soft keys, a modal, D-pad step
changes and toast messages. `apps/_template/app.ts` also shows a blinking
animation driven by `now`.

## App options

```ts
import { defineApp } from "../../src/flipper/custom";

export default defineApp<State>({
  name: "My App",
  description: "Shown in the app info and the app switcher.",
  status: "demo",
  runtime: "TypeScript · /apps/my-app",
  icon: "lab-hello.png",
  softKeys: ["Close", "Info", "Power", "", "Run"],
  initialState: { count: 0 },
  onOpen(ctx) {},
  onKey(ctx, key) {},
  onBack(ctx) {},
  onTick(ctx) {},
  draw(gfx, dctx) {},
});
```

| Option | Required | Meaning |
| --- | --- | --- |
| `name` | recommended | Name in the Apps list. Defaults to the folder name. |
| `description` | no | Text in the app info dialog and the app switcher. |
| `status` | no | Short label on the right side of the Apps list. |
| `runtime` | no | Runtime line in the app info dialog. |
| `icon` | no | Name of a built-in icon, e.g. `"lab-hello.png"`. An `icon.png` in your app folder overrides it. |
| `softKeys` | no | Labels for the five soft keys, left to right: ESC, VIEW, POWER, EDIT, RUN. If omitted, the labels default to `Close` for ESC, `Power` for slot 2 and blank for the rest. Slot 2 is always the system power key; its label is forced to `"Power"`. |
| `initialState` | no | A plain object or a function that returns one. Default: `{}`. |
| `onOpen(ctx)` | no | Runs when the app is opened from the Apps list. |
| `onKey(ctx, key)` | no | Runs for the keys listed below. |
| `onBack(ctx)` | no | Runs on BACK, Backspace and soft key 0 (ESC). |
| `onTick(ctx)` | no | Runs about ten times per second while the app is open. |
| `draw(gfx, dctx)` | **yes** | Draws one frame of the app. |

### Context objects

Handlers receive `ctx`:

| Field | Meaning |
| --- | --- |
| `ctx.state` | Current app state. Treat it as read-only. |
| `ctx.now` | Current time in milliseconds. Use it for timers and animation. |
| `ctx.toast(text, ms?)` | Shows a short message at the bottom of the panel (default 1400 ms). |
| `ctx.modal(title, lines)` | Opens the system dialog. Any key closes it. |

`draw` receives the canvas context `gfx` and `dctx = { state, now, width, height }`.

### Return values

- `onKey`, `onOpen` and `onTick`: return an object with the fields you want
  to change, or return nothing. The returned fields are merged into the
  state: `{ ...state, ...patch }`. Spread nested values yourself, for example
  `return { items: [...state.items, "new"] }`.
- `onBack`: return any object — even `{}` — to stay in the app. Return
  nothing to close the app and go back.
- Use plain data in state: objects, arrays, numbers, strings and booleans.

```ts
onKey(ctx, key) {
  if (key === "ok") {
    const count = ctx.state.count + 1;
    ctx.toast(`Count ${count}`);
    return { count };
  }
  // Returning nothing keeps the state unchanged.
},
onBack(ctx) {
  if (ctx.state.count > 0) {
    ctx.toast("Press ESC again to close");
    return { count: 0 }; // handled: stay in the app
  }
  // Return nothing to let BACK close the app.
},
```

## Keys

| Input | Delivered as | Notes |
| --- | --- | --- |
| D-pad | `up`, `down`, `left`, `right` | Touchpad swipes send the same keys. |
| OK / Enter | `ok` | A touchpad tap sends `ok`. |
| Soft key 1 (VIEW) | `view` | Keyboard `X`. |
| Soft key 3 (EDIT) | `edit` | Keyboard `V`. |
| Soft key 4 (RUN) | `run` | Keyboard `B`. |
| BACK / Backspace / Esc / soft key 0 | `onBack(ctx)` | Not sent to `onKey`. Unhandled closes the app. |
| Soft key 2 (POWER) | system | Always opens the power menu. |
| App switcher | system | `Tab` or the hardware app switcher key. |
| Power hold | system | Hold `P` or the power key for one second. |

## Drawing on the panel

The LCD is 256×144 pixels. The system draws the status bar (y 0–13) and the
soft-key bar (y 130–144). Draw your app between them, for example with a
margin of 4 pixels: `x` 4–252, `y` 16–128. The background is light
(`C.white`).

`draw` runs every animation frame, so use `now` to animate. The panel is
greyscale behind an amber backlight; use the palette values below so colours
quantise correctly. For raw canvas calls, use grey values (`g(0)` to
`g(255)`), not coloured HTML colours.

The import `"../../src/flipper/custom"` re-exports a small paint kit:

| Helper | Purpose |
| --- | --- |
| `PANEL_W`, `PANEL_H` | Panel size: 256 and 144. |
| `C` | Grey palette: `white` 255, `ink` 0, `dim` 153, `mid` 102, `faint` 187, `divider` 204, `rule` 229, `weak` 179, `dark` 34. |
| `g(value)` | Grey colour string: `rgb(value, value, value)`. |
| `text(gfx, value, x, y, kind, color?, align?, maxWidth?)` | Pixel-font text. `kind` is `"title"`, `"row"` or `"active"`. `color` defaults to `C.ink`, `align` to `"left"`. |
| `fit(gfx, value, kind, maxWidth)` / `measure(gfx, value, kind)` | Truncate or measure text. |
| `fill(gfx, x, y, w, h, color)` / `stroke(...)` | Filled or outlined rectangle. |
| `fillChamfer(gfx, x, y, w, h, corners, color)` / `frameChamfer(gfx, x, y, w, h, corners, lineWidth, back, line)` | Chamfered boxes. `corners` is `{ tl, tr, br, bl }`. |
| `rule(gfx, x1, x2, y, color?)` | Horizontal divider line. |
| `breadcrumb(gfx, label)` | Small heading above the content. |
| `selectedFrame(gfx, x, y, w, h, pressed?)` | Selection frame used by menus. |
| `menu(gfx, rows, selected, options?)` | Scrollable five-row menu. Rows are `{ label, status? }`. Options: `breadcrumb`, `top`, `visible`, `pressed`, `x`, `width`, `rowHeight`. |
| `gauge(gfx, x, y, w, h, fraction)` | Horizontal bar gauge, `fraction` from 0 to 1. |
| `sparkline(...)`, `waveform(...)` | Small line charts and signal waves. |
| `fmtBytes(bytes)`, `elapsed(now, since)` | Formatting helpers. |
| `clamp(value, low, high)`, `pad2(number)`, `ascii(text)` | Small helpers. |

Exact signatures are in `src/flipper/lab/kit.ts`; the import re-exports all
of it.

## App icon

Put a PNG named `icon.png` in your app folder (32×32 works well; it is shown
at 14×14 in the Apps list and switcher). Use your own artwork or artwork with
a compatible licence. Without `icon.png`, set `icon` to an existing file name
from `public/assets/icons/`, for example `"lab-hello.png"`.

## Errors

If a handler or `draw` throws an error, the demo catches it, logs the error
to the browser console, shows a toast or an error screen, and keeps running.
Open the browser developer console (F12) if your app does not behave as
expected.

## Troubleshooting

- **App does not appear in Apps:** make sure the file is directly
  `apps/<folder>/app.ts`, that it default-exports `defineApp(...)`, and that
  the folder name does not start with `_` or `.`. Reload the page. If you
  added a new folder while `npm run dev` is running, restart the dev server.
- **App was removed from Apps:** reinstall it in Desktop Mode → Software
  manager (custom apps are listed under **Custom**), or reload the page.
- **A handler does nothing:** check the return value. Changes must be
  returned as an object; mutating `ctx.state` has no effect.
- **Error toast or error screen:** open the browser console to read the
  exact error and stack trace.
- **Type errors:** run `npm run typecheck`.

## Publishing rules

Custom apps ship to every visitor of your deployed site. Keep them
simulation-only and safe:

- No real network scanning, packet capture, deauthentication, credential
  collection, radio transmission, SDR decoding, USB/serial access or shell
  execution.
- No outbound network calls, trackers, analytics or accounts.
- No secrets, API keys or personal data.
- Only add assets you made yourself or that have a compatible licence.
- Keep the unofficial disclaimer and do not use official Flipper logos or
  imply endorsement in your app identity.

See [`CONTRIBUTING.md`](../CONTRIBUTING.md) for the project-wide ground rules.
