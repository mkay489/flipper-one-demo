# Contributing to Flipper One Demo

Thanks for helping improve the project. It is an **unofficial, simulation-only**
interaction study, and every contribution must keep it that way.

## Ground rules

1. **Simulation only.** No real network scanning, packet capture, deauth,
   credential collection, radio transmission, SDR decoding, USB/serial access,
   shell execution or outbound network calls. New features must use static
   mock data or deterministic procedural drawing.
2. **Licensed assets only, one documented exception.** Do not add third-party
   logos, photos, renders, icons, fonts or documentation text unless their
   license allows it and they are recorded in `ASSET_SOURCES.md` and `NOTICE`.
   The bundled device render is the MIT-licensed Flipper One front render from
   `flipctl-slint`. The single exception is the owner-approved Desktop Mode
   wallpaper mark: an unlicensed, rights-reserved official splash SVG kept for
   factual depiction, documented in `NOTICE`, `ASSET_SOURCES.md` and
   `docs/LEGAL.md`; replace it if a rights holder objects. Do not add more
   official Flipper logos and do not imply endorsement.
3. **Respect the look.** The visual language is a dark stage with an amber
   greyscale 256×144 panel. Keep existing layout tokens and the 64-grey
   quantisation; new screens should fit the existing typography and chamfered
   selection frames.
4. **No secrets or personal data.** Do not commit `.env` files, API keys,
   real Wi-Fi credentials, BSSIDs from your neighbourhood or personal data.

## Development setup

```bash
npm ci
npm run dev       # Vite dev server on http://localhost:5173
npm run typecheck # tsc --noEmit
npm run build     # production bundle
```

Node.js 22 is recommended. Do not add a runtime dependency unless it is clearly
needed; prefer a few lines of local code over a large library.

## Code style

- TypeScript strict mode; no `any` unless unavoidable and commented.
- Pure state transitions in `src/flipper/engine.ts`; side effects stay in
  React components.
- Catalog apps live in `src/flipper/lab/` and implement the `LabModule`
  contract (`src/flipper/lab/contract.ts`). Use the paint kit in
  `src/flipper/lab/kit.ts` so screens stay consistent with the panel.
- Keep components accessible: labels on icon buttons, visible focus, keyboard
  operation and `prefers-reduced-motion` support.
- Formatting: 2 spaces, double quotes in TS/TSX, trailing commas in multi-line
  literals. `.editorconfig` covers editors.

## Adding an app

### Simple or personal apps: use `/apps`

For a self-contained app, you do not need to change any core source file.

1. Copy the starter: `cp -r apps/_template apps/my-app` (the folder name must
   not start with `_` or `.`).
2. Edit `apps/my-app/app.ts`: set the metadata, initial state, key handlers and
   `draw` function. Optionally add an `icon.png` next to it.
3. Run `npm run dev`, open the Normal profile and start the app from
   **Home → Apps**.
4. Run `npm run typecheck && npm run build`, then commit the folder.

Vite discovers every `apps/*/app.ts` automatically. Apps in `/apps` are
simulation-only, like everything else in this project. Full API, key map,
panel drawing area and troubleshooting: [apps/README.md](apps/README.md).

### Built-in catalog apps: add a lab module

1. Add the `LabAppId` to `src/flipper/types.ts`.
2. Add metadata (name, description, icon, runtime) to
   `src/flipper/lab/catalog.ts` and register icons in `ICON_FILES`
   (`src/flipper/data.ts`).
3. Add the id to a module in `src/flipper/lab/` (or create a new module and
   register it in `src/flipper/lab/index.ts`).
4. Implement handlers and a 256×144 canvas renderer within the panel safe
   area (below the status bar at y=13, above the soft-key bar at y=130).
5. Verify every soft key, BACK, tick and app-switcher path.

## Pull requests

- Branch from the default branch; keep one logical change per PR.
- Fill in the pull-request template.
- Run `npm run typecheck && npm run build` locally; CI runs the same checks.
- Add or update documentation when behaviour, controls or catalogs change.
- Screenshots are welcome for UI changes; capture them from the running app.
- By opening a PR you agree your contribution is licensed under the MIT
  License (see `LICENSE`) and that you have the right to submit it.
- A Developer Certificate of Origin sign-off (`git commit -s`) is appreciated
  but not required.

## Reporting bugs

Open an issue with the bug template. Include browser, viewport, the screen or
app, exact steps and what you expected versus what happened. Do not include
personal data or real network captures.

## Community

Be respectful and constructive; follow the
[Code of Conduct](CODE_OF_CONDUCT.md). This is a volunteer project and an
unofficial fan study, not a Flipper Devices support channel.
