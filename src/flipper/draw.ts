import {
  FPV_CHANNELS,
  FPV_SETUP_ROWS,
  FPV_SIGNALS,
  NETWORK_HOSTS,
  OS_PROFILES,
  PANEL,
  PASSIVE_EVENTS,
  PING_TARGETS,
  RADIO_STATIONS,
  SPEED_SERVERS,
  TV_SECTIONS,
  findAppMeta,
  installedApps,
} from "./data";
import type { Assets } from "./assets";
import {
  BOOT_MS,
  appFilterLabel,
  filteredApps,
  pressedSlot,
  profileMeta,
  softLabels,
  splitLines,
  switcherItems,
  uptimeMs,
} from "./engine";
import { tvCurrentItem, tvIsSettings, tvPlayLabel, tvSelectionLabel } from "./tv";
import { drawLabApp, isLabApp } from "./lab";
import { drawCustomApp, isCustomApp } from "./custom/runtime";
import { drawBootMode } from "./bootDraw";
import { builtinModule } from "./builtin";
import { labSignal, labWifiAudits, labWifiCameras, labWifiNetworks } from "./networkLab";
import { formatBytes, getLocalApp, isLocalAppId } from "./vfs";
import type { AppId, DemoState, Screen } from "./types";

const W = PANEL.width;
const H = PANEL.height;

const C = {
  white: 255,
  black: 0,
  ink: 0,
  dim: 153,
  mid: 102,
  faint: 187,
  divider: 204,
  rule: 229,
  weak: 179,
  dark: 34,
} as const;

type FontKind = "title" | "row" | "active";

const FONT_FAMILY: Record<FontKind, string> = {
  title: '"OpenMono"',
  row: '"OpenBusy"',
  active: '"OpenSporty"',
};

// The panel is an 8-bit greyscale LCD behind an amber backlight. Quantising to
// the design-token greys keeps every pixel inside the approved palette.
const TOKEN_GREYS = [
  0, 34, 51, 102, 105, 109, 110, 117, 128, 136, 153, 167, 179, 187, 192, 204,
  208, 217, 224, 225, 228, 229, 238, 245, 255,
];

const QUANT = new Uint8Array(256);
for (let value = 0; value < 256; value += 1) {
  let best = TOKEN_GREYS[0];
  let distance = 999;
  for (const token of TOKEN_GREYS) {
    const d = Math.abs(token - value);
    if (d < distance) {
      distance = d;
      best = token;
    }
  }
  QUANT[value] = best;
}

function g(value: number): string {
  return `rgb(${value},${value},${value})`;
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function formatClock(date: Date, clock24: boolean): string {
  const minutes = pad2(date.getMinutes());
  if (clock24) return `${pad2(date.getHours())}:${minutes}`;
  const suffix = date.getHours() >= 12 ? "PM" : "AM";
  const hour = date.getHours() % 12 || 12;
  return `${hour}:${minutes} ${suffix}`;
}

/** OpenUI bitmap fonts cover printable ASCII only. */
function ascii(input: string): string {
  let out = "";
  for (const char of input) {
    switch (char) {
      case "·":
      case "•":
        out += " / ";
        break;
      case "×":
        out += "x";
        break;
      case "°":
        out += " ";
        break;
      case "—":
      case "–":
        out += "-";
        break;
      case "→":
        out += ">";
        break;
      case "←":
        out += "<";
        break;
      case "↓":
        out += "v";
        break;
      case "↑":
        out += "^";
        break;
      case "…":
        out += "...";
        break;
      case "‹":
        out += "<";
        break;
      case "›":
        out += ">";
        break;
      case "●":
        out += "*";
        break;
      case "’":
      case "‘":
        out += "'";
        break;
      case "“":
      case "”":
        out += '"';
        break;
      default: {
        const code = char.codePointAt(0) ?? 0;
        out += code >= 32 && code <= 126 ? char : "?";
      }
    }
  }
  return out;
}

function setFont(ctx: CanvasRenderingContext2D, kind: FontKind): void {
  ctx.font = `16px ${FONT_FAMILY[kind]}, monospace`;
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  kind: FontKind,
  color: number,
  align: CanvasTextAlign = "left",
): void {
  setFont(ctx, kind);
  ctx.fillStyle = g(color);
  ctx.textAlign = align;
  ctx.fillText(ascii(value), Math.round(x), Math.round(y));
  ctx.textAlign = "left";
}

function measure(ctx: CanvasRenderingContext2D, value: string, kind: FontKind): number {
  setFont(ctx, kind);
  return ctx.measureText(ascii(value)).width;
}

function fit(
  ctx: CanvasRenderingContext2D,
  value: string,
  kind: FontKind,
  maxWidth: number,
): string {
  setFont(ctx, kind);
  const clean = ascii(value);
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 1 && ctx.measureText(`${cut}..`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}..`;
}

interface Corners {
  tl?: number;
  tr?: number;
  br?: number;
  bl?: number;
}

function chamferPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: Corners,
): void {
  const tl = Math.max(0, Math.min(corner.tl ?? 0, h / 2, w / 2));
  const tr = Math.max(0, Math.min(corner.tr ?? 0, h / 2, w / 2));
  const br = Math.max(0, Math.min(corner.br ?? 0, h / 2, w / 2));
  const bl = Math.max(0, Math.min(corner.bl ?? 0, h / 2, w / 2));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.lineTo(x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.lineTo(x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.lineTo(x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.closePath();
}

function fillChamfer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: Corners,
  color: number,
): void {
  chamferPath(ctx, x, y, w, h, corner);
  ctx.fillStyle = g(color);
  ctx.fill();
}

function frameChamfer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: Corners,
  lineWidth: number,
  fill: number,
  line: number,
): void {
  fillChamfer(ctx, x, y, w, h, corner, line);
  const inner: Corners = {
    tl: Math.max(0, (corner.tl ?? 0) - lineWidth),
    tr: Math.max(0, (corner.tr ?? 0) - lineWidth),
    br: Math.max(0, (corner.br ?? 0) - lineWidth),
    bl: Math.max(0, (corner.bl ?? 0) - lineWidth),
  };
  fillChamfer(ctx, x + lineWidth, y + lineWidth, w - lineWidth * 2, h - lineWidth * 2, inner, fill);
}

function ruleLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  color: number = C.divider,
): void {
  ctx.fillStyle = g(color);
  ctx.fillRect(Math.round(x1), Math.round(y), Math.max(0, Math.round(x2 - x1)), 1);
}

function drawIcon(
  ctx: CanvasRenderingContext2D,
  assets: Assets,
  name: string,
  x: number,
  y: number,
  size = 14,
): void {
  const image = assets.icons[name];
  if (!image) return;
  const sw = Math.min(size, image.naturalWidth || image.width);
  const sh = Math.min(size, image.naturalHeight || image.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, sw, sh, Math.round(x), Math.round(y), sw, sh);
}

type Glyph =
  | "moon"
  | "reboot"
  | "power"
  | "lock"
  | "chevron-left"
  | "chevron-right";

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: Glyph,
  x: number,
  y: number,
  color: number = C.ink,
): void {
  ctx.fillStyle = g(color);
  const px = (dx: number, dy: number, w = 1, h = 1) => ctx.fillRect(x + dx, y + dy, w, h);
  switch (glyph) {
    case "moon": {
      const rows: Array<[number, number]> = [
        [4, 4],
        [2, 4],
        [1, 5],
        [1, 6],
        [1, 6],
        [2, 5],
        [3, 4],
        [4, 2],
      ];
      rows.forEach(([ox, w], row) => px(ox, row + 3, w, 1));
      break;
    }
    case "reboot": {
      px(4, 1, 6, 1);
      px(2, 2, 2, 1);
      px(1, 3, 1, 3);
      px(1, 8, 1, 3);
      px(2, 11, 2, 1);
      px(4, 12, 6, 1);
      px(10, 11, 2, 1);
      px(11, 8, 1, 3);
      px(12, 3, 1, 2);
      px(9, 0, 4, 1);
      px(12, 1, 1, 2);
      px(10, 3, 3, 1);
      px(11, 2, 2, 1);
      break;
    }
    case "power": {
      px(6, 0, 2, 6);
      px(2, 4, 2, 2);
      px(10, 4, 2, 2);
      px(1, 6, 2, 6);
      px(3, 11, 8, 2);
      px(11, 6, 2, 6);
      break;
    }
    case "lock": {
      px(4, 1, 6, 1);
      px(3, 2, 1, 3);
      px(10, 2, 1, 3);
      px(2, 5, 10, 8);
      ctx.fillStyle = g(C.white);
      px(4, 7, 1, 4);
      px(6, 7, 1, 4);
      px(8, 7, 1, 4);
      px(10, 7, 1, 4);
      break;
    }
    case "chevron-left": {
      [2, 4, 6, 8, 10].forEach((row, i) => {
        const dx = 9 - Math.abs(i - 2) * 2;
        px(dx, row + 2, 2, 1);
      });
      break;
    }
    case "chevron-right": {
      [2, 4, 6, 8, 10].forEach((row, i) => {
        const dx = 3 + Math.abs(i - 2) * 2;
        px(dx, row + 2, 2, 1);
      });
      break;
    }
  }
}

function drawGauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fraction: number,
): void {
  const f = clamp(fraction, 0, 1);
  ctx.fillStyle = g(C.black);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = g(C.white);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  const inner = w - 2;
  const filled = Math.round(inner * f);
  if (filled > 0) {
    ctx.fillStyle = g(C.black);
    ctx.fillRect(x + 1, y + 1, filled, h - 2);
  }
}

function drawBatteryGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fraction: number,
  color: number,
): void {
  ctx.fillStyle = g(color);
  ctx.fillRect(x, y + 1, w - 2, 1);
  ctx.fillRect(x, y + h - 2, w - 2, 1);
  ctx.fillRect(x, y + 1, 1, h - 2);
  ctx.fillRect(x + w - 3, y + 1, 1, h - 2);
  ctx.fillRect(x + w - 2, y + 3, 2, h - 4);
  const inner = Math.round((w - 4) * clamp(fraction, 0, 1));
  ctx.fillRect(x + 2, y + 3, inner, h - 4);
}

function drawSignalBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  bottom: number,
  lit: number,
  color: number,
  offColor: number,
  count = 4,
): void {
  for (let i = 0; i < count; i += 1) {
    const h = 2 + i * 2;
    ctx.fillStyle = g(i < lit ? color : offColor);
    ctx.fillRect(x + i * 3, bottom - h, 2, h);
  }
}

function drawWifiGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: number,
  radius = 5,
): void {
  ctx.strokeStyle = g(color);
  ctx.lineWidth = 1;
  for (const r of [radius, radius - 2.2]) {
    if (r <= 0.8) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
  }
  ctx.fillStyle = g(color);
  ctx.fillRect(Math.round(cx) - 1, cy - 1, 2, 2);
}

function drawSpinner(
  ctx: CanvasRenderingContext2D,
  assets: Assets,
  cx: number,
  cy: number,
  now: number,
): void {
  const sheet = assets.icons["spinner_22x20px.png"];
  if (!sheet) return;
  const frame = Math.floor(now / 100) % 8;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, 0, frame * 20, 22, 20, Math.round(cx - 11), Math.round(cy - 10), 22, 20);
}

// ---------------------------------------------------------------------------
// Panel chrome
// ---------------------------------------------------------------------------

function drawStatusBar(ctx: CanvasRenderingContext2D, s: DemoState): void {
  ctx.fillStyle = g(C.black);
  ctx.fillRect(0, 0, W, 13);

  drawWifiGlyph(ctx, 9, 10, s.system.wifiOn ? 255 : C.mid, 5);
  drawSignalBars(ctx, 18, 11, s.system.dataOn ? 4 : 1, 255, 85, 4);

  // Tiny Ethernet link mark.
  ctx.fillStyle = g(C.white);
  ctx.fillRect(36, 4, 7, 1);
  ctx.fillRect(36, 4, 1, 6);
  ctx.fillRect(42, 4, 1, 6);
  ctx.fillRect(38, 7, 3, 1);
  ctx.fillRect(40, 9, 3, 1);

  const time = s.ptt ? "PTT TX" : formatClock(new Date(), s.settings.clock24);
  text(ctx, time, 128, 11, "title", 255, "center");
  if (s.ptt) {
    ctx.fillStyle = g(255);
    ctx.fillRect(82, 5, 3, 3);
  }
  if (s.settings.dnd) {
    text(ctx, "DND", 50, 11, "title", 255);
  }
  if (s.settings.batterySaver) {
    text(ctx, "SAVER", 204, 11, "title", 255, "right");
  }

  text(ctx, "87%", 232, 11, "title", 255, "right");
  drawBatteryGlyph(ctx, 235, 3, 16, 8, 0.87, 255);
}

function drawSoftbar(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  if (s.powered !== "on") return;
  const labels = softLabels(s);
  const active = s.modal || s.switcher.open ? null : pressedSlot(s, now);
  for (let i = 0; i < 5; i += 1) {
    const x = i * 52;
    const y = 130;
    const pressed = active === i;
    frameChamfer(ctx, x, y, 48, 14, { tl: 4, tr: 4 }, 1, pressed ? C.black : C.white, C.black);
    if (labels[i]) {
      setFont(ctx, "title");
      const label = fit(ctx, labels[i], "title", 42);
      text(ctx, label, x + 24, y + 11, "title", pressed ? 255 : 0, "center");
    }
  }
}

function drawBreadcrumb(ctx: CanvasRenderingContext2D, value: string): void {
  text(ctx, fit(ctx, value, "title", 246), 4, 25, "title", C.dim);
}

interface MenuRow {
  label: string;
  icon?: string;
  glyph?: Glyph;
  status?: string;
}

interface MenuOptions {
  breadcrumb?: string;
  pressed?: boolean;
}

function drawMenu(
  ctx: CanvasRenderingContext2D,
  assets: Assets,
  rows: MenuRow[],
  selected: number,
  options: MenuOptions = {},
): void {
  if (options.breadcrumb) drawBreadcrumb(ctx, options.breadcrumb);
  const top = options.breadcrumb ? 28 : 25;
  const visible = 5;
  const maxStart = Math.max(0, rows.length - visible);
  const start = clamp(selected - 4, 0, maxStart);
  const haveScroll = rows.length > visible;
  const index = clamp(selected, 0, Math.max(0, rows.length - 1));

  for (let i = 0; i < Math.min(visible, rows.length); i += 1) {
    const rowY = top + i * 20;
    if (i < visible - 1 && start + i < rows.length - 1) {
      ruleLine(ctx, 8, haveScroll ? 247 : 249, rowY + 20, C.divider);
    }
  }

  for (let i = 0; i < Math.min(visible, rows.length); i += 1) {
    const row = rows[start + i];
    if (!row) continue;
    const gi = start + i;
    const isSelected = gi === index;
    const rowY = top + i * 20;
    const pressed = isSelected && !!options.pressed;

    if (isSelected) {
      frameChamfer(
        ctx,
        4,
        rowY - 1,
        haveScroll ? 244 : 247,
        22,
        { tl: 3, tr: 3, br: 3, bl: 3 },
        2,
        pressed ? C.black : C.white,
        C.black,
      );
    }

    const labelColor = pressed ? C.white : C.ink;
    if (!pressed) {
      if (row.icon) drawIcon(ctx, assets, row.icon, 8, rowY + 3, 14);
      else if (row.glyph) drawGlyph(ctx, row.glyph, 8, rowY + 3, isSelected ? C.ink : C.mid);
    }

    const labelFont: FontKind = isSelected && !pressed ? "active" : "row";
    const status = row.status ?? "";
    const statusWidth = status ? measure(ctx, status, labelFont) : 0;
    const statusX = haveScroll ? 245 : 248;
    const maxLabel = status ? Math.max(40, statusX - statusWidth - 6 - 26) : 214;
    text(ctx, fit(ctx, row.label, labelFont, maxLabel), 26, rowY + 16, labelFont, labelColor);
    if (status) {
      text(
        ctx,
        fit(ctx, status, labelFont, 120),
        statusX,
        rowY + 16,
        labelFont,
        pressed ? C.white : isSelected ? C.ink : C.dim,
        "right",
      );
    }
  }

  if (haveScroll) {
    const trackTop = top;
    const trackHeight = 126 - trackTop;
    const thumbHeight = Math.max(5, Math.round((trackHeight * visible) / rows.length));
    const thumbY = trackTop + Math.round((trackHeight - thumbHeight) * (maxStart === 0 ? 0 : start / maxStart));
    ctx.fillStyle = g(C.faint);
    for (let y = trackTop; y < trackTop + trackHeight; y += 3) {
      ctx.fillRect(253, y, 1, 1);
    }
    ctx.fillStyle = g(C.black);
    ctx.fillRect(253, thumbY, 3, thumbHeight);
  }
}

function drawPair(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  y: number,
  labelColor: number = C.mid,
  valueColor: number = C.ink,
  labelFont: FontKind = "title",
  valueFont: FontKind = "title",
): void {
  text(ctx, fit(ctx, label, labelFont, 120), 10, y, labelFont, labelColor);
  text(ctx, fit(ctx, value, valueFont, 140), 246, y, valueFont, valueColor, "right");
}

function drawSparkline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  now: number,
  seed: number,
  speed: number,
): void {
  for (let i = 0; i <= 2; i += 1) {
    ruleLine(ctx, x, x + w, y + Math.round((h * i) / 2), C.rule);
  }
  const points = 44;
  const t = now / 1000;
  ctx.beginPath();
  for (let i = 0; i < points; i += 1) {
    const u = i / (points - 1);
    const wave =
      0.48 +
      0.26 * Math.sin(i * 0.42 + t * speed + seed) +
      0.12 * Math.sin(i * 1.07 - t * speed * 0.6 + seed * 2.1) +
      0.05 * Math.sin(i * 2.3 + seed);
    const px = x + Math.round(u * w);
    const py = y + h - Math.round(clamp(wave, 0.05, 0.95) * h);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------

function drawHome(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const rows: MenuRow[] = [
    {
      label: "Apps",
      icon: "apps_animated.png",
      status:
        s.activeProfile === "minimal"
          ? "not installed"
          : s.activeProfile === "nogfx"
            ? "video off"
            : `${installedApps(s.removedApps).length} apps`,
    },
    {
      label: "Network",
      icon: "network_animated.png",
      status: s.system.hotspotOn ? "Hotspot · 2 cl" : s.system.wifiOn ? "Flipper One" : "off",
    },
    { label: "Settings", icon: "settings_animated.png", status: profileMeta(s.activeProfile).short },
    { label: "Power", icon: "power_settings.png", status: "87%" },
    { label: "About", icon: "about.png", status: "demo" },
    {
      label: "Quick Settings",
      icon: "system.png",
      status: s.settings.dnd ? "DND" : s.settings.batterySaver ? "SAVER" : "quick",
    },
  ];
  const pressed = (s.pressedKey === "ok" || s.pressedKey === "run") && isPressed(s, s.pressedUntil);
  drawMenu(ctx, assets, rows, s.cursor, { pressed });
}

function isPressed(s: DemoState, until: number): boolean {
  return s.pressedKey !== null && until > 0;
}

function drawApps(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const list = filteredApps(s);
  const filter = appFilterLabel(s);
  if (list.length === 0) {
    const empty = installedApps(s.removedApps).length === 0;
    drawBreadcrumb(ctx, `< Apps / ${filter}`);
    text(ctx, empty ? "No apps installed" : "No apps in this category", 128, 68, "active", C.ink, "center");
    text(ctx, empty ? "Install apps in Desktop Mode" : "VIEW: change filter", 128, 90, "title", C.dim, "center");
    return;
  }
  const rows: MenuRow[] = list.map((app) => ({
    label: app.name,
    icon: app.icon,
    status: app.status,
  }));
  const pressed =
    (s.pressedKey === "ok" ||
      s.pressedKey === "run" ||
      s.pressedKey === "view" ||
      s.pressedKey === "left" ||
      s.pressedKey === "right") &&
    isPressed(s, s.pressedUntil);
  drawMenu(ctx, assets, rows, Math.min(s.cursor, list.length - 1), { breadcrumb: `< Apps / ${filter}`, pressed });
}

function drawNetwork(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const rows: MenuRow[] = [
    { label: "Wi-Fi", icon: "wifi.png", status: s.system.wifiOn ? "Flipper One" : "off" },
    { label: "Ethernet", icon: "ethernet.png", status: "ETH0 up" },
    { label: "5G Modem", icon: "modem_5g.png", status: s.system.dataOn ? "4/6" : "off" },
    { label: "Routing", icon: "router.png", status: s.system.hotspotOn ? `${s.system.mode} · AP` : s.system.mode },
    { label: "Disk", icon: "sdcard.png", status: "53%" },
  ];
  const pressed = (s.pressedKey === "ok" || s.pressedKey === "run") && isPressed(s, s.pressedUntil);
  drawMenu(ctx, assets, rows, s.cursor, { breadcrumb: "< Network", pressed });
}

function drawWifiSettings(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const rows: MenuRow[] = [
    { label: "Wi-Fi", icon: "wifi.png", status: s.system.wifiOn ? "< On >" : "< Off >" },
    { label: "Connected to", icon: "router.png", status: s.system.wifiOn ? "Flipper One" : "-" },
    { label: "Visible networks", icon: "apps_animated.png", status: String(labWifiNetworks().length) },
    { label: "Saved networks", icon: "folder.png", status: "3" },
    { label: "Hidden network", icon: "info_icon.png", status: "" },
  ];
  drawMenu(ctx, assets, rows, s.cursor, { breadcrumb: "< Network > Wi-Fi" });
}

function drawEthernet(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  drawBreadcrumb(ctx, "< Network > Ethernet");
  const selected = clamp(s.cursor, 0, 2);
  const cards = [
    {
      y: 28,
      h: 34,
      name: "ETH0",
      ip: "192.168.1.110",
      detail: "fe80::27ff:fe4e:66a1",
      right: "DHCP",
      pill: "RX 103M TX 12M",
      connected: true,
    },
    {
      y: 65,
      h: 21,
      name: "ETH1",
      ip: "",
      detail: "",
      right: "Disconnected",
      pill: "",
      connected: false,
    },
    {
      y: 89,
      h: 27,
      name: "USB ETH",
      ip: "10.0.0.2",
      detail: "USB 3.0 adapter",
      right: "Static",
      pill: "RX 1.2M TX 88k",
      connected: true,
    },
  ];

  cards.forEach((card, index) => {
    const isSelected = index === selected;
    const x = 4;
    const w = 248;
    const color = card.connected ? C.ink : C.dim;
    frameChamfer(
      ctx,
      x,
      card.y,
      w,
      card.h,
      { tl: 3, tr: 3, br: 3, bl: 3 },
      isSelected ? 2 : 1,
      C.white,
      isSelected ? C.black : card.connected ? C.ink : C.dim,
    );

    drawIcon(ctx, assets, "ethernet.png", x + 5, card.y + 3, 14);
    const nameW = measure(ctx, card.name, "active");
    text(ctx, card.name, x + 23, card.y + 15, "active", color);

    if (card.connected) {
      const pill = card.pill;
      const pillW = Math.min(108, Math.round(measure(ctx, pill, "row")) + 10);
      const pillX = x + w - pillW - 2;
      fillChamfer(ctx, pillX, card.y + 2, pillW, 13, { bl: 3 }, C.divider);
      text(ctx, fit(ctx, pill, "row", pillW - 4), pillX + pillW / 2, card.y + 12, "row", 0, "center");

      const ipX = x + 23 + nameW + 5;
      const ipMax = pillX - ipX - 5;
      if (ipMax > 24) {
        text(ctx, fit(ctx, card.ip, "title", ipMax), ipX, card.y + 15, "title", color);
      }

      if (card.h > 24) {
        const rightW = measure(ctx, card.right, "title");
        text(ctx, card.right, x + w - 6, card.y + card.h - 5, "title", color, "right");
        text(
          ctx,
          fit(ctx, card.detail, "title", w - 20 - rightW),
          x + 8,
          card.y + card.h - 5,
          "title",
          index === 2 ? C.mid : C.dim,
        );
      }
    } else {
      text(ctx, card.right, x + w - 8, card.y + 15, "title", C.dim, "right");
    }
  });
}

function drawRouting(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const rows: MenuRow[] = [
    { label: "Mode", icon: "router.png", status: s.system.mode },
    { label: "Gateway", icon: "network_animated.png", status: "192.168.1.1" },
    { label: "DNS", icon: "desktop.png", status: "1.1.1.1" },
    { label: "IPv6", icon: "system.png", status: s.system.ipv6 ? "< On >" : "< Off >" },
    { label: "Table", icon: "folder.png", status: "main" },
    { label: "Hotspot", icon: "wifi_100.png", status: s.system.hotspotOn ? "On · 2 cl" : "Off" },
    { label: "VPN", icon: "ethernet.png", status: s.system.vpnOn ? "On" : "Off" },
    { label: "Firewall", icon: "system_info.png", status: s.system.firewallOn ? "On" : "Off" },
  ];
  drawMenu(ctx, assets, rows, s.cursor, {
    breadcrumb: "< Network > Routing",
    pressed:
      (s.pressedKey === "ok" ||
        s.pressedKey === "run" ||
        s.pressedKey === "left" ||
        s.pressedKey === "right") &&
      isPressed(s, s.pressedUntil),
  });
}

function drawQuickSettings(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const { settings, system } = s;
  const rows: MenuRow[] = [
    { label: "Wi-Fi", icon: "wifi.png", status: system.wifiOn ? "On" : "Off" },
    { label: "Mobile data", icon: "modem_5g.png", status: system.dataOn ? "On" : "Off" },
    { label: "IPv6", icon: "network_animated.png", status: system.ipv6 ? "On" : "Off" },
    { label: "NAT", icon: "router.png", status: system.nat ? "On" : "Off" },
    { label: "Hotspot", icon: "wifi_100.png", status: system.hotspotOn ? "On · 2 cl" : "Off" },
    { label: "VPN", icon: "ethernet.png", status: system.vpnOn ? "On" : "Off" },
    { label: "Firewall", icon: "system_info.png", status: system.firewallOn ? "On" : "Off" },
    { label: "Do Not Disturb", icon: "about.png", status: settings.dnd ? "On" : "Off" },
    { label: "Battery saver", icon: "battery_vertical.png", status: settings.batterySaver ? "On" : "Off" },
    { label: "Sound", icon: "media.png", status: settings.sound ? "On" : "Off" },
    { label: "Haptics", icon: "info_icon.png", status: settings.haptics ? "On" : "Off" },
    { label: "Backlight", icon: "settings_animated.png", status: `${settings.backlight}%` },
    { label: "Notifications", icon: "desktop.png", status: String(s.notifications.length) },
  ];
  drawMenu(ctx, assets, rows, s.cursor, {
    breadcrumb: "< Home > Quick Settings",
    pressed:
      (s.pressedKey === "ok" ||
        s.pressedKey === "run" ||
        s.pressedKey === "edit" ||
        s.pressedKey === "left" ||
        s.pressedKey === "right") &&
      isPressed(s, s.pressedUntil),
  });
}

function drawSettings(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const { settings } = s;
  const lock = settings.autolock >= 60 ? `${settings.autolock / 60} min` : `${settings.autolock} sec`;
  const rows: MenuRow[] = [
    { label: "Backlight", icon: "settings_animated.png", status: `${settings.backlight}%` },
    { label: "Sound", icon: "media.png", status: settings.sound ? "On" : "Off" },
    { label: "Haptics", icon: "info_icon.png", status: settings.haptics ? "On" : "Off" },
    { label: "Auto-lock", icon: "desktop.png", status: lock },
    { label: "Clock", icon: "about.png", status: settings.clock24 ? "24h" : "12h" },
    { label: "OS Profiles", icon: "desktop.png", status: profileMeta(s.activeProfile).short },
  ];
  drawMenu(ctx, assets, rows, s.cursor, {
    breadcrumb: "< Settings",
    pressed: (s.pressedKey === "ok" || s.pressedKey === "run" || s.pressedKey === "left" || s.pressedKey === "right") && isPressed(s, s.pressedUntil),
  });
}

function drawPowerScreen(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const rows: MenuRow[] = [
    { label: "Battery", icon: "battery_vertical.png", status: "87%" },
    { label: "Power Meter", icon: "system.png", status: "live" },
    { label: "Disk", icon: "sdcard.png", status: "53%" },
    { label: "Sleep", glyph: "moon", status: "" },
    { label: "Reboot", glyph: "reboot", status: "" },
    { label: "Shut down", glyph: "power", status: "" },
  ];
  drawMenu(ctx, assets, rows, s.cursor, {
    breadcrumb: "< Power",
    pressed: (s.pressedKey === "ok" || s.pressedKey === "run") && isPressed(s, s.pressedUntil),
  });
}

function drawAbout(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  const rows: MenuRow[] = [
    { label: "Model", icon: "desktop.png", status: "Handheld One" },
    { label: "OS", icon: "system.png", status: "Handheld OS 0.1" },
    { label: "Interface", icon: "settings_animated.png", status: "OpenUI" },
    { label: "Display", icon: "desktop.png", status: "256x144" },
    { label: "CPU", icon: "system.png", status: "RK3576" },
    { label: "MCU", icon: "system.png", status: "RP2350B" },
    { label: "Build", icon: "info_icon.png", status: "web demo" },
  ];
  drawMenu(ctx, assets, rows, s.cursor, { breadcrumb: "< About" });
}

function drawDisk(ctx: CanvasRenderingContext2D): void {
  drawBreadcrumb(ctx, "< Network > Disk");
  text(ctx, "Storage", 10, 43, "active", C.ink);
  text(ctx, "34.2 / 64 GB", 246, 43, "title", C.ink, "right");
  drawGauge(ctx, 10, 49, 236, 9, 34.2 / 64);
  ruleLine(ctx, 10, 246, 66, C.divider);
  drawPair(ctx, "Used", "34.2 GB", 77);
  drawPair(ctx, "Free", "29.8 GB", 89);
  drawPair(ctx, "Profiles", "3 / 4 snapshots", 101);
  drawPair(ctx, "Filesystem", "btrfs / UFS 2.2", 113);
  drawPair(ctx, "UFS", "LU0 OS / 4 LUs", 125);
}

function drawBattery(ctx: CanvasRenderingContext2D, now: number): void {
  drawBreadcrumb(ctx, "< Power > Battery");
  const phase = now / 1000;
  const voltage = 8.42 + 0.02 * Math.sin(phase * 0.4);
  const current = 0.47 + 0.02 * Math.sin(phase * 0.55 + 1);
  const temp = 38.0 + 0.3 * Math.sin(phase * 0.25);
  text(ctx, "Battery", 10, 43, "active", C.ink);
  text(ctx, "87%", 246, 43, "active", C.ink, "right");
  drawGauge(ctx, 10, 49, 236, 9, 0.87);
  ruleLine(ctx, 10, 246, 66, C.divider);
  drawPair(ctx, "Voltage", `${voltage.toFixed(2)} V`, 82);
  drawPair(ctx, "Draw", `${(voltage * current).toFixed(1)} W / ${current.toFixed(2)} A`, 96);
  drawPair(ctx, "Temp", `${temp.toFixed(1)} C`, 110);
  drawPair(ctx, "Charging", "USB-C1 / PD 60W", 124);
}

function drawHello(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Hello World");
  const app = s.apps.hello;
  if (app.page === "main") {
    text(ctx, "Hello, Handheld One!", 12, 45, "active", C.ink);
    ruleLine(ctx, 10, 246, 54, C.divider);
    drawPair(ctx, "Presses", String(app.presses), 72, C.mid, C.ink, "title", "active");
    text(ctx, "Progress", 10, 92, "title", C.mid);
    drawGauge(ctx, 92, 85, 154, 8, Math.min(1, app.presses / 10));
    const hint = app.presses >= 10 ? "Gauge full. Keep pressing." : "Press OK or RUN to add.";
    text(ctx, hint, 12, 116, "title", C.mid);
  } else {
    ctx.fillStyle = g(C.black);
    ctx.fillRect(0, 13, W, 117);
    // A hand-painted pixel field: 8px cells on a sine ridge.
    const shift = now * 0.06;
    for (let ix = 0; ix < 30; ix += 1) {
      for (let iy = 0; iy < 11; iy += 1) {
        const wx = ix * 8 + 8;
        const ridge = 70 + Math.sin(ix * 0.42 + shift) * 18 + Math.cos(ix * 0.19 - shift * 0.4) * 6;
        const wy = 22 + iy * 8;
        const dist = Math.abs(wy + 4 - ridge);
        if (dist < 9) {
          ctx.fillStyle = g(dist < 4 ? 255 : 153);
          ctx.fillRect(wx, wy, 5, 5);
        } else if ((ix * 3 + iy * 5) % 11 === 0) {
          ctx.fillStyle = g(C.dark);
          ctx.fillRect(wx + 1, wy + 1, 2, 2);
        }
      }
    }
    text(ctx, "HELLO, WORLD", 128, 42, "active", 255, "center");
    text(ctx, "CANVAS PAGE", 128, 124, "title", 180, "center");
  }
}

function drawSysmon(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > System Monitor");
  const page = s.apps.sysmon.page % 3;
  text(ctx, `${page + 1}/3`, 250, 25, "title", C.mid, "right");
  const t = now / 1000;
  let rows: Array<[string, number, number]>; // label, fraction, fill fraction
  if (page === 0) {
    const cpu = 32 + 6 * Math.sin(t * 0.7);
    const gpu = 20 + 4 * Math.sin(t * 0.5 + 1);
    const ram = 41 + 1 * Math.sin(t * 0.2);
    const temp = 52 + 1.2 * Math.sin(t * 0.3 + 0.5);
    rows = [
      [`CPU ${Math.round(cpu)}%`, cpu / 100, 0],
      [`GPU ${Math.round(gpu)}%`, gpu / 100, 0],
      [`RAM ${Math.round(ram)}%`, ram / 100, 0],
      [`TEMP ${Math.round(temp)} C`, temp / 100, 0],
    ];
  } else if (page === 1) {
    const cpu = 52.4 + 0.6 * Math.sin(t * 0.4);
    const gpu = 47.8 + 0.5 * Math.sin(t * 0.5 + 1);
    const board = 39.1 + 0.3 * Math.sin(t * 0.3 + 2);
    const batt = 38.0 + 0.3 * Math.sin(t * 0.25);
    rows = [
      [`CPU ${cpu.toFixed(1)} C`, cpu / 100, 0],
      [`GPU ${gpu.toFixed(1)} C`, gpu / 100, 0],
      [`BOARD ${board.toFixed(1)} C`, board / 100, 0],
      [`BATT ${batt.toFixed(1)} C`, batt / 100, 0],
    ];
  } else {
    const down = 12.4 + 1.1 * Math.sin(t * 0.8);
    const up = 3.8 + 0.4 * Math.sin(t * 0.6 + 1);
    rows = [
      ["WI-FI 86%", 0.86, 0],
      [`DOWN ${down.toFixed(1)}M`, down / 20, 0],
      [`UP ${up.toFixed(1)}M`, up / 10, 0],
      ["ETH0 1Gb/s", 0.95, 0],
    ];
  }
  rows.forEach(([label, fraction], i) => {
    const top = 31 + i * 16;
    text(ctx, label, 10, top + 10, "title", C.ink);
    drawGauge(ctx, 104, top + 3, 142, 7, fraction);
  });
  ruleLine(ctx, 10, 246, 99, C.rule);
  drawSparkline(ctx, 10, 102, 236, 21, now, page * 1.7 + 0.3, page === 2 ? 2.2 : 1.4);
  text(ctx, "LIVE", 246, 99, "title", C.mid, "right");
}

function drawUptime(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Uptime");
  const app = s.apps.uptime;
  if (app.paused) text(ctx, "PAUSED", 250, 25, "title", C.ink, "right");
  const ms = uptimeMs(s, now);
  const totalSec = Math.floor(ms / 1000);
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const uptime = app.format === 0 ? `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}` : `${totalSec} sec`;
  // bootAt and now share the performance.now() clock; map back to wall time.
  const boot = new Date(Date.now() - Math.max(0, now - s.bootAt));
  const bootTime = formatClock(boot, s.settings.clock24);
  const rows: Array<[string, string]> = [
    ["Uptime", uptime],
    ["Boot time", bootTime],
    ["Load avg", "0.42 0.38 0.31"],
    ["Kernel", "7.0.0-handheld"],
    ["Profile", profileMeta(s.activeProfile).name],
  ];
  rows.forEach(([label, value], i) => {
    const y = 45 + i * 19;
    if (i > 0) ruleLine(ctx, 10, 246, y - 12, C.rule);
    text(ctx, label, 10, y, "title", C.mid);
    text(ctx, fit(ctx, value, i === 0 ? "active" : "title", 150), 246, y, i === 0 ? "active" : "title", C.ink, "right");
  });
}

function drawPing(ctx: CanvasRenderingContext2D, s: DemoState): void {
  drawBreadcrumb(ctx, "< Apps > Ping");
  const p = s.apps.ping;
  const target = PING_TARGETS[p.target];
  frameChamfer(ctx, 4, 29, 248, 22, { tl: 3, tr: 3, br: 3, bl: 3 }, 2, C.white, C.black);
  text(ctx, "Target", 12, 45, "title", C.mid);
  const targetText = p.running ? target.host : `< ${target.host} >`;
  text(ctx, targetText, 246, 45, "title", C.ink, "right");
  const loss = p.sent === 0 ? 0 : Math.round(((p.sent - p.recv) / p.sent) * 100);
  text(
    ctx,
    `sent ${p.sent}  recv ${p.recv}  loss ${loss}%`,
    10,
    64,
    "title",
    C.mid,
  );
  ruleLine(ctx, 10, 246, 70, C.divider);
  if (p.lines.length === 0) {
    text(ctx, "Press RUN or OK to ping", 128, 96, "title", C.mid, "center");
    text(ctx, `${target.label} / ${target.host}`, 128, 112, "title", C.mid, "center");
  } else {
    const visible = p.lines.slice(-4);
    visible.forEach((line, i) => {
      const y = 84 + i * 13;
      if (!line.ok) {
        ctx.fillStyle = g(C.mid);
        ctx.fillRect(10, y - 8, 2, 2);
      } else {
        ctx.fillStyle = g(C.black);
        ctx.fillRect(10, y - 8, 2, 2);
      }
      text(ctx, fit(ctx, line.text, "title", 232), 17, y, "title", line.ok ? C.ink : C.dim);
    });
  }
}

function drawWifiScanner(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Wi-Fi Scanner");
  if (!s.system.wifiOn) {
    text(ctx, "Wi-Fi is off", 128, 72, "active", C.ink, "center");
    text(ctx, "Enable it in Network", 128, 90, "title", C.mid, "center");
    return;
  }
  const w = s.apps.wifi;
  if (w.scanning) {
    drawSpinner(ctx, assets, 128, 68, now);
    text(ctx, "Scanning networks...", 128, 98, "title", C.ink, "center");
    text(ctx, "2.4 / 5 / 6 GHz", 128, 112, "title", C.mid, "center");
    return;
  }
  const networks = labWifiNetworks();
  if (networks.length === 0) {
    text(ctx, "No networks found", 128, 66, "active", C.ink, "center");
    text(ctx, "Add virtual APs in", 128, 84, "title", C.mid, "center");
    text(ctx, "Desktop > Network Lab", 128, 98, "title", C.mid, "center");
    return;
  }
  const selected = clamp(w.selected, 0, networks.length - 1);
  const top = 29;
  const visible = 7;
  const start = clamp(selected - 3, 0, Math.max(0, networks.length - visible));
  const rows = Math.min(visible, networks.length);
  for (let row = 0; row < rows; row += 1) {
    const index = start + row;
    const network = networks[index];
    const rowY = top + row * 14;
    const isSelected = index === selected;
    if (row < rows - 1) {
      ruleLine(ctx, 8, 245, rowY + 13, C.divider);
    }
    if (isSelected) {
      frameChamfer(ctx, 4, rowY - 1, 247, 15, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    const signal = labSignal(network, w.scanRound);
    const signalText = `${signal}%`;
    const signalW = measure(ctx, signalText, "title");
    const signalX = 244 - signalW;
    // 4 signal bars, 7px tall.
    const lit = Math.max(1, Math.min(4, Math.ceil(signal / 25)));
    drawSignalBars(ctx, signalX - 15, rowY + 11, lit, C.black, C.weak, 4);
    if (network.security !== "OPEN") {
      drawGlyph(ctx, "lock", signalX - 29, rowY + 3, C.mid);
    }
    text(ctx, signalText, 244, rowY + 11, "title", isSelected ? C.ink : C.mid, "right");
    const maxText = signalX - (network.security !== "OPEN" ? 36 : 22) - 8;
    text(ctx, fit(ctx, network.ssid, "title", maxText), 8, rowY + 11, "title", C.ink);
  }
  if (networks.length > visible) {
    const trackTop = 29;
    const trackH = 98;
    ctx.fillStyle = g(C.rule);
    ctx.fillRect(253, trackTop, 1, trackH);
    const thumbH = Math.max(12, Math.round((visible / networks.length) * trackH));
    const thumbY = trackTop + Math.round((start / (networks.length - visible)) * (trackH - thumbH));
    ctx.fillStyle = g(C.mid);
    ctx.fillRect(253, thumbY, 1, thumbH);
  }
}

function drawRadio(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Radio");
  const app = s.apps.radio;
  const station = RADIO_STATIONS[app.station];
  text(ctx, app.playing ? "PLAYING" : "STOPPED", 250, 25, "title", app.playing ? C.ink : C.mid, "right");
  text(ctx, fit(ctx, station.name, "active", 236), 128, 46, "active", C.ink, "center");
  text(ctx, fit(ctx, `${station.genre} / ${station.bitrate}`, "title", 236), 128, 59, "title", C.mid, "center");

  // Spectrum: 24 bars on a 4px pitch.
  ruleLine(ctx, 34, 222, 99, C.divider);
  const bars = 24;
  for (let i = 0; i < bars; i += 1) {
    let height = 2;
    if (app.playing) {
      const phase = now * 0.0038;
      const carrier = 0.5 + 0.5 * Math.sin(phase + i * 0.62 + Math.sin(phase * 0.35 + i * 0.2) * 1.8);
      height = 3 + Math.round(27 * carrier * (0.72 + 0.28 * Math.sin(i * 0.31 + phase * 0.7)));
    }
    ctx.fillStyle = g(app.playing ? C.ink : C.faint);
    ctx.fillRect(34 + i * 8, 98 - height, 4, height);
  }

  text(ctx, fit(ctx, station.track, "title", 232), 128, 112, "title", C.ink, "center");
  text(ctx, `Vol ${app.volume}%`, 10, 126, "title", C.mid);
  drawGauge(ctx, 82, 118, 164, 7, app.volume / 100);
}

function drawSpeedtest(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Speedtest");
  const st = s.apps.speedtest;
  const server = SPEED_SERVERS[st.server];
  const running = st.phase === "ping" || st.phase === "download" || st.phase === "upload";

  text(ctx, "Server", 10, 43, "title", C.mid);
  const serverLabel = running ? `${server.name} / ${server.location}` : `< ${server.name} / ${server.location} >`;
  text(ctx, fit(ctx, serverLabel, "title", 172), 246, 43, "title", C.ink, "right");
  ruleLine(ctx, 10, 246, 51, C.rule);

  const phaseLabel: Record<typeof st.phase, string> = {
    idle: "READY",
    ping: "PING",
    download: "DOWNLOAD",
    upload: "UPLOAD",
    done: "COMPLETE",
  };
  text(ctx, phaseLabel[st.phase], 128, 63, "title", C.mid, "center");

  let big = "0 Mbps";
  let current = 0;
  let gaugeFraction = 0;
  let down = st.download;
  let up = st.upload;
  if (st.phase === "ping") {
    big = `${server.ping} ms`;
    gaugeFraction = 0.08;
  } else if (st.phase === "download" || st.phase === "upload") {
    const duration = st.phase === "download" ? 2600 : 2200;
    const progress = clamp((now - st.phaseStart) / duration, 0, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const target = st.phase === "download" ? server.download : server.upload;
    current = target * ease * (0.97 + 0.03 * Math.sin(now / 55));
    if (st.phase === "download") down = current;
    else up = current;
    big = `${Math.max(0, Math.round(current))} Mbps`;
    gaugeFraction = current / 1000;
  } else if (st.phase === "done") {
    big = `${server.download} Mbps`;
    gaugeFraction = server.download / 1000;
  }
  text(ctx, big, 128, 81, "active", C.ink, "center");
  drawGauge(ctx, 16, 88, 224, 8, gaugeFraction);
  ruleLine(ctx, 10, 246, 99, C.rule);

  const downText = st.phase === "idle" || down <= 0 ? "--" : String(Math.round(down));
  const upText = st.phase === "idle" || up <= 0 ? "--" : String(Math.round(up));
  const pingText =
    st.phase === "idle" ? String(server.ping) : String(st.ping > 0 ? st.ping : server.ping);
  const summary = `DOWN ${downText}  UP ${upText}  PING ${pingText}ms`;
  text(ctx, fit(ctx, summary, "title", 234), 128, 109, "title", C.ink, "center");
}

function drawModem(ctx: CanvasRenderingContext2D, s: DemoState): void {
  drawBreadcrumb(ctx, "< Apps > 5G Modem");
  const app = s.apps.modem;
  const on = s.system.dataOn;
  text(ctx, "HANDHELD SIM", 10, 43, "active", C.ink);
  text(ctx, on ? "5G SA / n78" : "NO SERVICE", 246, 43, "title", on ? C.ink : C.mid, "right");

  // Six signal bars, solid when lit and outlined when not.
  const lit = on ? 4 : 0;
  for (let i = 0; i < 6; i += 1) {
    const h = 2 + i * 2;
    const x = 12 + i * 6;
    const y = 62 - h;
    if (i < lit) {
      ctx.fillStyle = g(C.black);
      ctx.fillRect(x, y, 4, h);
    } else {
      ctx.fillStyle = g(C.white);
      ctx.fillRect(x, y, 4, h);
      ctx.fillStyle = g(C.mid);
      ctx.fillRect(x, y, 4, 1);
      ctx.fillRect(x, y + h - 1, 4, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillRect(x + 3, y, 1, h);
    }
  }
  text(ctx, on ? "n78 / 78%" : "radio off", 58, 60, "title", C.mid);
  ruleLine(ctx, 8, 248, 67, C.divider);

  const rows: Array<[string, string]> = [
    ["RSRP", on ? "-88 dBm" : "--"],
    ["RSRQ", on ? "-11 dB" : "--"],
    ["SINR", on ? "18 dB" : "--"],
    ["Data", on ? "< On >" : "< Off >"],
    ["Antenna", s.system.antenna === 0 ? "< Auto >" : "< Extern >"],
  ];
  const selected = clamp(app.selected, 0, rows.length - 1);
  rows.forEach(([label, value], i) => {
    const rowY = 68 + i * 12;
    const isSelected = i === selected;
    if (isSelected) {
      frameChamfer(ctx, 4, rowY, 248, 13, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    text(ctx, label, 10, rowY + 11, "title", isSelected ? C.ink : C.mid);
    text(ctx, value, 246, rowY + 11, "title", C.ink, "right");
  });
}

// ---------------------------------------------------------------------------
// Security, SDR and network demos
// ---------------------------------------------------------------------------

function drawCameraGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, color: number): void {
  ctx.strokeStyle = g(color);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 1.5, y + 3.5, 8, 6);
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 5);
  ctx.lineTo(x + 13, y + 3.5);
  ctx.lineTo(x + 13, y + 9);
  ctx.lineTo(x + 10, y + 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 5.5, y + 6.5, 1.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = g(color);
  ctx.fillRect(x + 3, y + 1, 4, 2);
}

function drawCamRadar(ctx: CanvasRenderingContext2D, now: number): void {
  const cameras = labWifiCameras();
  const t = now / 1000;
  const cx = 128;
  const cy = 78;
  ctx.strokeStyle = g(C.faint);
  ctx.lineWidth = 1;
  for (const r of [34, 23, 12]) {
    ctx.beginPath();
    ctx.arc(cx + 0.5, cy + 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = g(C.rule);
  ctx.fillRect(cx, cy - 34, 1, 68);
  ctx.fillRect(cx - 34, cy, 68, 1);
  const angle = t * 2.2 - Math.PI / 2;
  ctx.strokeStyle = g(C.ink);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * 34, cy + Math.sin(angle) * 34);
  ctx.stroke();
  cameras.forEach((_, i) => {
    const a = (i * 1.57 + 0.6) % (Math.PI * 2);
    const radius = 11 + (i % 3) * 10;
    const diff = Math.abs(Math.atan2(Math.sin(angle - a), Math.cos(angle - a)));
    const pulse = diff < 0.75 ? 1 : 0.35 + 0.35 * Math.sin(t * 4 + i);
    ctx.globalAlpha = clamp(pulse, 0.25, 1);
    ctx.fillStyle = g(C.ink);
    const bx = Math.round(cx + Math.cos(a) * radius);
    const by = Math.round(cy + Math.sin(a) * radius);
    ctx.fillRect(bx - 2, by - 2, 4, 4);
    ctx.fillStyle = g(C.white);
    ctx.fillRect(bx - 1, by - 1, 2, 2);
    ctx.globalAlpha = 1;
  });
  text(ctx, "SCANNING FOR CAMERAS", 128, 36, "title", C.ink, "center");
  text(ctx, "PASSIVE / 2.4 + 5 + 6 GHZ", 128, 122, "title", C.mid, "center");
  const count = Math.min(cameras.length, Math.floor(clamp((now % 4000) / 900, 0, 4)) + 1);
  text(ctx, `${count} signals`, 248, 25, "title", C.mid, "right");
}

function drawCamDetector(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Wi-Fi Cam Detector");
  if (!s.system.wifiOn) {
    text(ctx, "Wi-Fi is off", 128, 72, "active", C.ink, "center");
    text(ctx, "Enable it in Network", 128, 90, "title", C.mid, "center");
    return;
  }
  const c = s.apps.camdetect;
  if (c.scanning) {
    drawCamRadar(ctx, now);
    return;
  }
  const cameras = labWifiCameras();
  if (cameras.length === 0) {
    text(ctx, "No camera-like devices", 128, 66, "active", C.ink, "center");
    text(ctx, "Mark a virtual AP as camera", 128, 84, "title", C.mid, "center");
    text(ctx, "in Desktop > Network Lab", 128, 98, "title", C.mid, "center");
    return;
  }
  const selected = clamp(c.selected, 0, cameras.length - 1);
  const cam = cameras[selected];
  if (c.detail) {
    text(ctx, fit(ctx, cam.name, "active", 236), 10, 43, "active", C.ink);
    text(ctx, fit(ctx, `${cam.kind} / ${cam.vendor} ${cam.model}`, "title", 236), 10, 55, "title", C.mid);
    ruleLine(ctx, 10, 246, 61, C.divider);
    drawPair(ctx, "BSSID", cam.bssid, 73);
    drawPair(ctx, "Radio", `ch ${cam.channel} / ${cam.freq}`, 85);
    drawPair(ctx, "Signal", `${cam.dbm} dBm / ${cam.distance}`, 97);
    drawPair(ctx, "Confidence", `${cam.confidence}% / camera`, 109);
    text(ctx, fit(ctx, cam.shortReason, "title", 236), 10, 123, "title", C.mid);
    return;
  }
  if (c.scanRound === 0 && !c.scanning) {
    text(ctx, "Press VIEW or RUN to scan", 128, 72, "title", C.mid, "center");
    text(ctx, "Passive / no association", 128, 88, "title", C.mid, "center");
    return;
  }
  const top = 29;
  const visible = 5;
  const start = clamp(selected - 2, 0, Math.max(0, cameras.length - visible));
  const rows = Math.min(visible, cameras.length);
  for (let row = 0; row < rows; row += 1) {
    const index = start + row;
    const item = cameras[index];
    const rowY = top + row * 19;
    const isSelected = index === selected;
    if (isSelected) {
      frameChamfer(ctx, 4, rowY, 248, 18, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    drawCameraGlyph(ctx, 8, rowY + 3, C.ink);
    text(ctx, fit(ctx, item.name, isSelected ? "active" : "title", 152), 26, rowY + 13, isSelected ? "active" : "title", C.ink);
    text(ctx, `ch${item.channel} ${item.dbm}`, 246, rowY + 13, "title", C.mid, "right");
  }
  if (cameras.length > visible) {
    const trackTop = 29;
    const trackH = 95;
    ctx.fillStyle = g(C.rule);
    ctx.fillRect(253, trackTop, 1, trackH);
    const thumbH = Math.max(12, Math.round((visible / cameras.length) * trackH));
    const thumbY = trackTop + Math.round((start / (cameras.length - visible)) * (trackH - thumbH));
    ctx.fillStyle = g(C.mid);
    ctx.fillRect(253, thumbY, 1, thumbH);
  }
}

function gradeFill(grade: string): number {
  if (grade === "A" || grade === "B") return C.ink;
  if (grade === "C") return C.dark;
  return C.ink;
}

function drawWifiSecurity(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > WLAN Security");
  if (!s.system.wifiOn) {
    text(ctx, "Wi-Fi is off", 128, 72, "active", C.ink, "center");
    text(ctx, "Enable it in Network", 128, 90, "title", C.mid, "center");
    return;
  }
  const w = s.apps.wifisec;
  const audits = labWifiAudits();
  if (w.scanning) {
    const elapsed = clamp((now - w.scanStart) / 1900, 0, 1);
    drawSpinner(ctx, assets, 128, 64, now);
    text(ctx, "WLAN SECURITY AUDIT", 128, 92, "active", C.ink, "center");
    text(ctx, "Checking encryption / WPS / PMF", 128, 106, "title", C.mid, "center");
    drawGauge(ctx, 48, 114, 160, 6, elapsed);
    text(ctx, `${Math.round(elapsed * audits.length)} / ${audits.length}`, 246, 36, "title", C.mid, "right");
    return;
  }
  if (w.scanRound === 0) {
    text(ctx, "Press VIEW or RUN to audit", 128, 72, "title", C.mid, "center");
    text(ctx, "WPA3 / WPA2 / WPS / rogue AP", 128, 88, "title", C.mid, "center");
    return;
  }
  if (audits.length === 0) {
    text(ctx, "No networks to audit", 128, 66, "active", C.ink, "center");
    text(ctx, "Add virtual APs in", 128, 84, "title", C.mid, "center");
    text(ctx, "Desktop > Network Lab", 128, 98, "title", C.mid, "center");
    return;
  }
  const selected = clamp(w.selected, 0, audits.length - 1);
  const audit = audits[selected];
  if (w.detail) {
    text(ctx, fit(ctx, audit.ssid, "active", 176), 10, 43, "active", C.ink);
    text(ctx, `${audit.grade} / ${audit.score}`, 246, 43, "active", C.ink, "right");
    drawGauge(ctx, 10, 49, 236, 7, audit.score / 100);
    ruleLine(ctx, 10, 246, 62, C.divider);
    drawPair(ctx, "Security", audit.security, 74);
    drawPair(ctx, "Radio", `ch ${audit.channel} / ${audit.freq}`, 86);
    drawPair(ctx, "BSSID", audit.bssid, 98);
    text(ctx, fit(ctx, audit.issues.join(", "), "title", 236), 10, 111, "title", C.ink);
    text(ctx, fit(ctx, audit.advice, "title", 236), 10, 123, "title", C.mid);
    return;
  }
  const top = 29;
  const visible = 7;
  const start = clamp(selected - 3, 0, Math.max(0, audits.length - visible));
  const rows = Math.min(visible, audits.length);
  for (let row = 0; row < rows; row += 1) {
    const index = start + row;
    const item = audits[index];
    const rowY = top + row * 14;
    const isSelected = index === selected;
    if (isSelected) {
      frameChamfer(ctx, 4, rowY - 1, 247, 15, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    fillChamfer(ctx, 8, rowY + 1, 14, 11, { tl: 2, tr: 2, br: 2, bl: 2 }, isSelected ? C.black : gradeFill(item.grade));
    text(ctx, item.grade, 15, rowY + 10, "row", C.white, "center");
    const right = `${item.score}`;
    const rightW = measure(ctx, right, "title");
    const maxLabel = 244 - rightW - 30;
    text(ctx, fit(ctx, item.ssid, isSelected ? "active" : "title", maxLabel), 28, rowY + 11, isSelected ? "active" : "title", C.ink);
    text(ctx, right, 245, rowY + 11, "title", C.ink, "right");
  }
  if (audits.length > visible) {
    const trackTop = 29;
    const trackH = 98;
    ctx.fillStyle = g(C.rule);
    ctx.fillRect(253, trackTop, 1, trackH);
    const thumbH = Math.max(12, Math.round((visible / audits.length) * trackH));
    const thumbY = trackTop + Math.round((start / (audits.length - visible)) * (trackH - thumbH));
    ctx.fillStyle = g(C.mid);
    ctx.fillRect(253, thumbY, 1, thumbH);
  }
}

function fpvTag(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  align: CanvasTextAlign = "left",
  fg: number = 255,
): void {
  setFont(ctx, "title");
  const w = Math.round(measure(ctx, value, "title")) + 6;
  let bx = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  bx = clamp(Math.round(bx), 0, W - w);
  ctx.fillStyle = g(0);
  ctx.fillRect(bx, y - 11, w, 13);
  const tx = align === "left" ? bx + 3 : align === "right" ? bx + w - 3 : bx + w / 2;
  text(ctx, value, tx, y, "title", fg, align);
}

function drawStaticNoise(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  seedIn: number,
): void {
  let seed = (Math.imul(seedIn, 2654435761) >>> 0) || 1;
  for (let i = 0; i < count; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const rx = x + (seed % w);
    const ry = y + ((seed >>> 11) % h);
    const bright = (seed >>> 24) > 118;
    ctx.fillStyle = g(bright ? 255 : 16);
    ctx.fillRect(rx, ry, (seed & 8) !== 0 ? 2 : 1, 1);
  }
}

function drawDroneFeed(
  ctx: CanvasRenderingContext2D,
  sigSeed: number,
  dbm: number,
  now: number,
  gain: number,
  fill: boolean,
): void {
  const top = 13;
  const bottom = 130;
  const h = bottom - top;
  const frame = Math.floor(now / 55);
  const t = now / 1000 + sigSeed * 0.73;
  const effectiveDbm = dbm + (gain === 1 ? 6 : 0);
  const strength = clamp((effectiveDbm + 86) / 45, 0.18, 1);
  ctx.save();
  if (fill) {
    ctx.beginPath();
    ctx.rect(0, top, W, h);
    ctx.clip();
    ctx.translate(128, (top + bottom) / 2);
    ctx.scale(1.14, 1.14);
    ctx.translate(-128, -(top + bottom) / 2);
  }
  const pan = Math.sin(t * 0.42) * 14;
  const horizon = top + 50 + Math.sin(t * 0.55) * 4;
  const sky = ctx.createLinearGradient(0, top, 0, horizon + 12);
  sky.addColorStop(0, g(238));
  sky.addColorStop(0.62, g(208));
  sky.addColorStop(1, g(182));
  ctx.fillStyle = sky;
  ctx.fillRect(0, top, W, horizon - top + 14);
  ctx.fillStyle = g(255);
  ctx.beginPath();
  ctx.arc(206 - pan * 0.35, top + 24, 12, 0, Math.PI * 2);
  ctx.fill();
  // Distant ridge line.
  ctx.fillStyle = g(150);
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let i = 0; i <= 16; i += 1) {
    const x = (i / 16) * W;
    const ripple = Math.sin(i * 0.9 + sigSeed) * 7 + Math.sin(i * 2.1 + sigSeed * 0.4) * 3;
    ctx.lineTo(x, horizon - 15 - ripple - pan * 0.42);
  }
  ctx.lineTo(W, horizon + 2);
  ctx.lineTo(0, horizon + 2);
  ctx.closePath();
  ctx.fill();
  // Ground.
  const ground = ctx.createLinearGradient(0, horizon, 0, bottom);
  ground.addColorStop(0, g(112));
  ground.addColorStop(0.45, g(78));
  ground.addColorStop(1, g(44));
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, W, bottom - horizon);
  // Perspective grid.
  ctx.strokeStyle = g(126);
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1;
  for (let i = -5; i <= 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(128 + i * 8, horizon);
    ctx.lineTo(128 + i * 48 - pan * 2, bottom);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i += 1) {
    const y = horizon + 4 + i * i * 2.6 + i * 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // A house roof on the horizon.
  const houseX = 162 - pan;
  ctx.fillStyle = g(52);
  ctx.beginPath();
  ctx.moveTo(houseX - 24, horizon + 1);
  ctx.lineTo(houseX - 12, horizon - 14);
  ctx.lineTo(houseX + 14, horizon - 14);
  ctx.lineTo(houseX + 26, horizon + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = g(188);
  ctx.fillRect(houseX - 10, horizon - 12, 6, 5);
  // Scrolling fence posts.
  const offset = (t * 20) % 30;
  for (let i = 0; i < 11; i += 1) {
    const x = Math.round(8 + i * 30 - offset - pan * 1.4);
    const postH = 12 + Math.round(6 * Math.sin((i + 1) * 1.3));
    ctx.fillStyle = g(38);
    ctx.fillRect(x, bottom - 14 - postH, 2, postH);
    ctx.fillRect(x - 4, bottom - 18 - postH, 10, 2);
  }
  // Horizon glow line.
  ctx.fillStyle = g(225);
  ctx.fillRect(0, Math.round(horizon), W, 1);
  // Crosshair.
  ctx.fillStyle = g(255);
  ctx.fillRect(124, 71, 8, 1);
  ctx.fillRect(128, 67, 1, 9);
  ctx.fillStyle = g(0);
  ctx.fillRect(125, 72, 6, 1);
  ctx.fillRect(129, 68, 1, 7);
  // Analog noise: weaker signals get more snow.
  const noiseCount = Math.round(60 + (1 - strength) * 640);
  drawStaticNoise(ctx, 0, top, W, h, noiseCount, frame * 7 + sigSeed * 131);
  // Scanlines.
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  for (let y = top; y < bottom; y += 2) ctx.fillRect(0, y, W, 1);
  // Rolling hum bar.
  const humY = top + ((now / 9) % h);
  const hum = ctx.createLinearGradient(0, humY - 12, 0, humY + 12);
  hum.addColorStop(0, "rgba(255,255,255,0)");
  hum.addColorStop(0.5, "rgba(255,255,255,0.12)");
  hum.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hum;
  ctx.fillRect(0, humY - 12, W, 24);
  // Occasional sync glitch.
  if (Math.sin(t * 13.1 + sigSeed) > 0.94) {
    const gy = top + ((frame * 17) % (h - 8));
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(0, gy, W, 3);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect((frame * 31) % W, gy + 3, 40, 1);
  }
  ctx.restore();
}

function drawFpvScanning(ctx: CanvasRenderingContext2D, f: DemoState["apps"]["fpv"], now: number): void {
  const progress = clamp((now - f.scanStart) / 2000, 0, 1);
  const sweepIndex = Math.min(FPV_CHANNELS.length - 1, Math.floor(progress * FPV_CHANNELS.length));
  const ch = FPV_CHANNELS[sweepIndex];
  ctx.fillStyle = g(34);
  ctx.fillRect(0, 13, W, 117);
  drawStaticNoise(ctx, 0, 13, W, 117, 950, Math.floor(now / 55) * 13 + 5);
  ctx.fillStyle = "rgba(0,0,0,0.66)";
  ctx.fillRect(0, 13, W, 117);
  fpvTag(ctx, "< Apps > FPV Receiver", 3, 24, "left");
  text(ctx, "SCANNING 5.8 GHZ", 128, 48, "active", 255, "center");
  text(ctx, `${ch.name}  ${ch.mhz} MHz`, 128, 65, "title", 255, "center");
  frameChamfer(ctx, 30, 76, 196, 10, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.black, 255);
  ctx.fillStyle = g(255);
  ctx.fillRect(32, 78, Math.round(192 * progress), 6);
  const foundSoFar = FPV_CHANNELS.slice(0, sweepIndex + 1).filter((c) => FPV_SIGNALS[c.name]).length;
  text(ctx, `${foundSoFar} carrier${foundSoFar === 1 ? "" : "s"} found`, 128, 105, "title", 204, "center");
  text(ctx, "A / B / E / F / R / L  -  48 CH", 128, 120, "title", 153, "center");
}

function drawFpvChannels(ctx: CanvasRenderingContext2D, f: DemoState["apps"]["fpv"]): void {
  drawBreadcrumb(ctx, "< Apps > FPV Receiver");
  text(ctx, "Channels", 10, 40, "title", C.ink);
  const totalText = f.found.length > 0 ? `${f.found.length} carriers` : "48 total";
  text(ctx, totalText, 246, 40, "title", C.mid, "right");
  const selected = clamp(f.selectedChannel, 0, FPV_CHANNELS.length - 1);
  const visible = 6;
  const start = clamp(selected - 2, 0, FPV_CHANNELS.length - visible);
  for (let i = 0; i < visible; i += 1) {
    const idx = start + i;
    const ch = FPV_CHANNELS[idx];
    if (!ch) continue;
    const rowY = 43 + i * 14;
    const isSelected = idx === selected;
    const sig = FPV_SIGNALS[ch.name];
    if (isSelected) {
      frameChamfer(ctx, 4, rowY, 247, 14, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    text(ctx, ch.name, 10, rowY + 11, isSelected ? "active" : "title", C.ink);
    text(ctx, `${ch.mhz}`, 50, rowY + 11, "title", C.mid);
    if (sig) {
      text(ctx, fit(ctx, sig.name, "title", 92), 108, rowY + 11, "title", C.ink);
      text(ctx, `${sig.dbm}dBm`, 246, rowY + 11, "title", C.ink, "right");
    } else {
      text(ctx, "---", 112, rowY + 11, "title", C.faint);
    }
  }
  const trackTop = 43;
  const trackHeight = 84;
  const thumbH = Math.max(5, Math.round((trackHeight * visible) / FPV_CHANNELS.length));
  const thumbY = trackTop + Math.round((trackHeight - thumbH) * (start / (FPV_CHANNELS.length - visible)));
  ctx.fillStyle = g(C.faint);
  for (let y = trackTop; y < trackTop + trackHeight; y += 3) ctx.fillRect(253, y, 1, 1);
  ctx.fillStyle = g(C.ink);
  ctx.fillRect(253, thumbY, 3, thumbH);
}

function drawFpvInfo(ctx: CanvasRenderingContext2D, f: DemoState["apps"]["fpv"], ch: (typeof FPV_CHANNELS)[number]): void {
  drawBreadcrumb(ctx, "< Apps > FPV Receiver");
  const sig = FPV_SIGNALS[ch.name];
  text(ctx, "Receiver", 10, 42, "active", C.ink);
  text(ctx, sig ? "LOCKED" : "NO SIGNAL", 246, 42, sig ? "active" : "title", sig ? C.ink : C.mid, "right");
  ruleLine(ctx, 10, 246, 47, C.divider);
  const rows: Array<[string, string]> = [
    ["Channel", `${ch.name} / ${ch.mhz} MHz`],
    ["Band", `${ch.band === "R" ? "Raceband" : `Band ${ch.band}`} / 20 MHz`],
    ["Signal", sig ? `${sig.dbm + (f.gain === 1 ? 6 : 0)} dBm / SNR ${sig.snr} dB` : "--"],
    ["Video", sig ? `${sig.video} / ${f.fit === 0 ? "Fit" : "Fill"}` : "--"],
    ["Source", `MT7921 / ${f.gain === 0 ? "AGC" : "Gain +6 dB"}`],
    ["Stream", f.stream ? "On / :8080/fpv" : "Off"],
  ];
  rows.forEach(([label, value], i) => {
    const y = 60 + i * 12;
    text(ctx, label, 10, y, "title", C.mid);
    text(ctx, fit(ctx, value, "title", 160), 246, y, "title", C.ink, "right");
  });
  text(ctx, "EDIT: Setup   VIEW: Channels", 128, 126, "title", C.mid, "center");
}

function drawFpvSetup(ctx: CanvasRenderingContext2D, f: DemoState["apps"]["fpv"]): void {
  drawBreadcrumb(ctx, "< Apps > FPV Receiver");
  text(ctx, "Setup", 10, 41, "active", C.ink);
  const values = [
    f.stream ? "On" : "Off",
    f.gain === 0 ? "AGC" : "Manual +6",
    f.fit === 0 ? "Fit" : "Fill",
    f.autoTune === 0 ? "Off" : "On",
  ];
  const selected = clamp(f.setupIndex, 0, FPV_SETUP_ROWS.length - 1);
  FPV_SETUP_ROWS.forEach((label, i) => {
    const rowY = 48 + i * 17;
    const isSelected = i === selected;
    if (isSelected) {
      frameChamfer(ctx, 4, rowY - 1, 248, 16, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    text(ctx, label, 10, rowY + 11, "title", isSelected ? C.ink : C.mid);
    text(ctx, `< ${values[i]} >`, 246, rowY + 11, "title", C.ink, "right");
  });
  text(
    ctx,
    f.stream ? "rtsp://192.168.1.110:8080/fpv" : "L/R CHANGE   OK TOGGLE",
    128,
    126,
    "title",
    C.mid,
    "center",
  );
}

function drawFpv(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  const f = s.apps.fpv;
  if (f.scanning) {
    drawFpvScanning(ctx, f, now);
    return;
  }
  const ch = FPV_CHANNELS[clamp(f.channel, 0, FPV_CHANNELS.length - 1)];
  if (f.page === 1) {
    drawFpvChannels(ctx, f);
    return;
  }
  if (f.page === 2) {
    drawFpvInfo(ctx, f, ch);
    return;
  }
  if (f.page === 3) {
    drawFpvSetup(ctx, f);
    return;
  }
  const sig = FPV_SIGNALS[ch.name];
  const frame = Math.floor(now / 55);
  if (sig) {
    drawDroneFeed(ctx, sig.seed, sig.dbm, now, f.gain, f.fit === 1);
    fpvTag(ctx, "< Apps > FPV Receiver", 3, 24, "left");
    fpvTag(ctx, `${ch.name} ${ch.mhz} MHz`, 252, 24, "right");
    fpvTag(ctx, sig.name, 3, 122, "left");
    fpvTag(ctx, f.stream ? "STREAM" : f.gain === 1 ? "GAIN +6" : "AGC", 128, 122, "center", 204);
    fpvTag(ctx, `LOCK ${sig.dbm + (f.gain === 1 ? 6 : 0)}dBm  ${sig.snr}dB`, 252, 122, "right");
  } else {
    ctx.fillStyle = g(20);
    ctx.fillRect(0, 13, W, 117);
    drawStaticNoise(ctx, 0, 13, W, 117, 980, frame * 19 + ch.mhz);
    ctx.fillStyle = g(34);
    ctx.fillRect((now / 5) % W, 13, 38, 117);
    drawStaticNoise(ctx, 0, 13, W, 117, 420, frame * 29 + 3);
    fpvTag(ctx, "< Apps > FPV Receiver", 3, 24, "left");
    fpvTag(ctx, "NO CARRIER", 252, 24, "right");
    fpvTag(ctx, "NO VIDEO", 128, 72, "center", 255);
    fpvTag(ctx, `${ch.name} / ${ch.mhz} MHz`, 128, 88, "center", 204);
    fpvTag(ctx, "L/R TUNE   UP/DOWN SIGNAL", 128, 122, "center", 187);
  }
}

function drawNetScan(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState, now: number): void {
  drawBreadcrumb(ctx, "< Apps > Network Scanner");
  const n = s.apps.netscan;
  if (n.scanning) {
    const progress = clamp((now - n.scanStart) / 1700, 0, 1);
    drawSpinner(ctx, assets, 128, 54, now);
    text(ctx, "Discovering hosts...", 128, 82, "title", C.ink, "center");
    drawGauge(ctx, 40, 90, 176, 7, progress);
    const found = Math.min(NETWORK_HOSTS.length, Math.floor(progress * 8));
    text(ctx, `${found} / ${NETWORK_HOSTS.length} hosts / ARP + ICMP`, 128, 111, "title", C.mid, "center");
    text(ctx, "Probing 192.168.1.0/24", 128, 124, "title", C.mid, "center");
    return;
  }
  const selected = clamp(n.selected, 0, NETWORK_HOSTS.length - 1);
  const host = NETWORK_HOSTS[selected];
  if (n.page === "passive") {
    drawBreadcrumb(ctx, "< Apps > Network / Passive");
    const base = Math.max(5, Math.floor(now / 1300));
    const startIdx = base - 5;
    for (let i = 0; i < 6; i += 1) {
      const seq = startIdx + i;
      const ev = PASSIVE_EVENTS[seq % PASSIVE_EVENTS.length];
      const y = 42 + i * 13;
      const newest = i === 5;
      const secs = 4 + seq * 4;
      const stamp = `${pad2(Math.floor(secs / 60) % 60)}:${pad2(secs % 60)}`;
      if (ev.alert) {
        frameChamfer(ctx, 4, y - 10, 247, 13, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.ink);
      }
      text(ctx, stamp, 9, y, "title", newest || ev.alert ? C.ink : C.mid);
      text(ctx, fit(ctx, ev.text, "title", 200), 46, y, "title", newest || ev.alert ? C.ink : C.mid);
    }
    text(ctx, "Passive sensor / 1 anomaly flagged", 128, 125, "title", C.mid, "center");
    return;
  }
  if (n.page === "host") {
    text(ctx, fit(ctx, host.name, "active", 236), 10, 42, "active", C.ink);
    text(ctx, `${host.ip} / ${host.latency}`, 10, 54, "title", C.mid);
    ruleLine(ctx, 10, 246, 60, C.divider);
    drawPair(ctx, "MAC", host.mac, 72);
    drawPair(ctx, "Vendor", host.vendor, 84);
    drawPair(ctx, "OS guess", host.os, 96);
    drawPair(ctx, "Ports", `${host.ports.filter((p) => p.state === "open").length} open`, 108);
    const ports = host.ports.map((p) => `${p.port}/${p.service}`).join("  ");
    text(ctx, fit(ctx, ports, "title", 236), 10, 122, "title", C.ink);
    return;
  }
  if (n.scanRound === 0) {
    text(ctx, "Press VIEW or RUN to scan", 128, 72, "title", C.mid, "center");
    return;
  }
  const visible = 5;
  const start = clamp(selected - 2, 0, NETWORK_HOSTS.length - visible);
  for (let i = 0; i < visible; i += 1) {
    const idx = start + i;
    const item = NETWORK_HOSTS[idx];
    if (!item) continue;
    const rowY = 30 + i * 19;
    const isSelected = idx === selected;
    if (isSelected) {
      frameChamfer(ctx, 4, rowY, 247, 18, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.black);
    }
    text(ctx, item.ip, 10, rowY + 13, isSelected ? "active" : "title", C.ink);
    text(ctx, fit(ctx, item.name, "title", 110), 246, rowY + 13, "title", C.mid, "right");
  }
  const trackTop = 31;
  const trackH = 80;
  const thumbH = Math.max(6, Math.round((trackH * visible) / NETWORK_HOSTS.length));
  const thumbY = trackTop + Math.round((trackH - thumbH) * (start / (NETWORK_HOSTS.length - visible)));
  ctx.fillStyle = g(C.faint);
  for (let y = trackTop; y < trackTop + trackH; y += 3) ctx.fillRect(253, y, 1, 1);
  ctx.fillStyle = g(C.ink);
  ctx.fillRect(253, thumbY, 3, thumbH);
}

function drawMediaBoxApp(ctx: CanvasRenderingContext2D, s: DemoState): void {
  drawBreadcrumb(ctx, "< Apps > TV Media Box");
  const tv = s.tv;
  const section = TV_SECTIONS[tv.section];
  text(ctx, "HDMI 2.1 / CEC", 10, 43, "title", C.ink);
  const link = tv.mode === "browse" ? "REMOTE" : "LINK OK";
  text(ctx, link, 246, 43, "title", C.mid, "right");
  ruleLine(ctx, 10, 246, 48, C.divider);
  if (tv.mode !== "browse") {
    const item = tvCurrentItem(s);
    text(ctx, fit(ctx, item?.title ?? "Now playing", "active", 236), 10, 65, "active", C.ink);
    text(ctx, fit(ctx, item?.subtitle ?? "", "title", 236), 10, 77, "title", C.mid);
    const dur = Math.max(1, tv.duration);
    drawGauge(ctx, 10, 86, 236, 7, tv.position / dur);
    text(ctx, `${tv.mode === "slideshow" ? (tv.playing ? "Slideshow" : "Paused") : tv.playing ? "Playing" : "Paused"}  Vol ${tv.volume}%`, 10, 106, "title", C.ink);
    text(ctx, tvPlayLabel(tv) === "Pause" ? "OK: PAUSE  BACK: LIBRARY" : "OK: PLAY  BACK: LIBRARY", 128, 121, "title", C.mid, "center");
    return;
  }
  text(ctx, section?.name ?? "Movies", 10, 65, "active", C.ink);
  text(ctx, fit(ctx, tvSelectionLabel(s), "title", 236), 10, 78, "title", C.ink);
  text(
    ctx,
    tvIsSettings(tv) ? "TV SETTINGS" : tv.focus === "sidebar" ? "RIGHT: OPEN LIBRARY" : section?.kicker ?? "",
    10,
    91,
    "title",
    C.mid,
  );
  text(ctx, `Vol ${tv.volume}%`, 10, 106, "title", C.mid);
  drawGauge(ctx, 78, 99, 168, 7, tv.volume / 100);
  text(ctx, "D-PAD: TV   OK: SELECT   BACK: BACK", 128, 122, "title", C.mid, "center");
}

// ---------------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------------

function drawModal(ctx: CanvasRenderingContext2D, modal: NonNullable<DemoState["modal"]>): void {
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = g(C.white);
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  const lines = modal.lines;
  const lineH = lines.length > 5 ? 11 : 12;
  const h = Math.min(120, 34 + lines.length * lineH + 4);
  const w = 224;
  const x = 16;
  const y = Math.max(4, Math.floor((130 - h) / 2));
  frameChamfer(ctx, x, y, w, h, { tl: 5, tr: 5, br: 5, bl: 5 }, 2, C.white, C.black);
  text(ctx, fit(ctx, modal.title, "active", w - 24), x + 12, y + 19, "active", C.ink);
  ruleLine(ctx, x + 10, x + w - 10, y + 25, C.divider);
  lines.forEach((line, i) => {
    text(ctx, fit(ctx, line, "title", w - 24), x + 12, y + 39 + i * lineH, "title", C.ink);
  });
}

function drawSwitcher(ctx: CanvasRenderingContext2D, assets: Assets, s: DemoState): void {
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = g(C.white);
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  text(ctx, "APP SWITCHER", 128, 22, "title", C.mid, "center");
  const items = switcherItems(s);
  const index = clamp(s.switcher.index, 0, items.length - 1);
  const item = items[index];

  if (index > 0) drawGlyph(ctx, "chevron-left", 7, 65, C.ink);
  if (index < items.length - 1) drawGlyph(ctx, "chevron-right", 235, 65, C.ink);

  // Side cards give the stack a depth without stealing focus.
  if (index > 0) {
    frameChamfer(ctx, 20, 39, 20, 70, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.dim);
    ctx.fillStyle = g(C.dim);
    ctx.fillRect(21, 40, 18, 12);
  }
  if (index < items.length - 1) {
    frameChamfer(ctx, 216, 39, 20, 70, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.dim);
    ctx.fillStyle = g(C.dim);
    ctx.fillRect(217, 40, 18, 12);
  }

  frameChamfer(ctx, 32, 34, 192, 76, { tl: 5, tr: 5, br: 5, bl: 5 }, 2, C.white, C.black);
  fillChamfer(ctx, 34, 36, 188, 16, { tl: 3, tr: 3 }, C.black);
  const title = item === "home" ? "Home" : findAppMeta(item)?.name ?? item;
  text(ctx, fit(ctx, title, "title", 172), 42, 49, "title", C.white);

  if (item === "home") {
    drawIcon(ctx, assets, "desktop.png", 44, 58, 14);
    text(ctx, "Handheld OS", 64, 70, "active", C.ink);
    text(ctx, fit(ctx, `${profileMeta(s.activeProfile).name} profile`, "title", 164), 44, 86, "title", C.mid);
    text(ctx, "Home screen", 44, 98, "title", C.mid);
  } else {
    const meta = findAppMeta(item);
    if (meta) {
      drawIcon(ctx, assets, meta.icon, 44, 58, 14);
      text(ctx, fit(ctx, meta.name, "active", 158), 64, 70, "active", C.ink);
      const desc = splitLines(meta.description, 30).slice(0, 2);
      desc.forEach((line, i) => text(ctx, fit(ctx, line, "title", 164), 44, 86 + i * 12, "title", C.mid));
      const active = s.route.name === "app" && s.route.app === item;
      text(ctx, active ? "ACTIVE" : "IN BACKGROUND", 216, 49, "title", active ? C.white : C.dim, "right");
    }
  }

  text(ctx, "L/R SELECT  EDIT KILL  OK OPEN", 128, 123, "title", C.mid, "center");
}

function drawToast(ctx: CanvasRenderingContext2D, message: string): void {
  setFont(ctx, "title");
  const w = clamp(Math.round(measure(ctx, message, "title")) + 16, 36, 244);
  const x = Math.round((W - w) / 2);
  const y = 111;
  frameChamfer(ctx, x, y, w, 15, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.black, C.black);
  const label = fit(ctx, message, "title", w - 10);
  text(ctx, label, W / 2, y + 11, "title", C.white, "center");
}

function drawBoot(ctx: CanvasRenderingContext2D, s: DemoState, now: number): void {
  ctx.fillStyle = g(C.black);
  ctx.fillRect(0, 0, W, H);
  const progress = clamp((now - s.bootStartedAt) / BOOT_MS, 0, 1);
  const profile = OS_PROFILES.find((item) => item.id === s.bootProfile) ?? OS_PROFILES[0];
  text(ctx, "FLIPPER ONE", 128, 34, "active", 255, "center");
  text(ctx, fit(ctx, `BOOTING ${profile.name}`.toUpperCase(), "title", 236), 128, 51, "title", C.dim, "center");
  const x = 48;
  const y = 66;
  const w = 160;
  const h = 8;
  ctx.fillStyle = g(C.white);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = g(C.black);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = g(C.white);
  ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * progress), h - 2);
  const phase = progress < 0.3 ? profile.phases[0] : progress < 0.64 ? profile.phases[1] : progress < 0.9 ? profile.phases[2] : "READY";
  text(ctx, phase, 128, 93, "title", C.white, "center");
  text(ctx, "U-BOOT > KEXEC > LINUX", 128, 109, "title", C.dim, "center");
  text(ctx, `${profile.tag} / ${Math.round(progress * 100)}%`, 128, 124, "title", C.mid, "center");
  text(ctx, "Handheld OS 0.1", 128, 138, "title", C.dim, "center");
}

// ---------------------------------------------------------------------------
// Frame orchestration and amber blitter
// ---------------------------------------------------------------------------

function drawLocalApp(ctx: CanvasRenderingContext2D, app: AppId): void {
  const meta = findAppMeta(app);
  const local = getLocalApp(app);
  drawBreadcrumb(ctx, "< Apps > Local app");
  if (!local) {
    text(ctx, fit(ctx, meta?.name ?? "Local app", "active", 236), 10, 45, "active", C.ink);
    text(ctx, "App file removed from ~/Apps", 10, 64, "title", C.mid);
    text(ctx, "Install it again in Desktop Mode", 10, 78, "title", C.mid);
    return;
  }
  text(ctx, fit(ctx, local.name, "active", 236), 10, 45, "active", C.ink);
  text(ctx, fit(ctx, local.kindLabel, "title", 236), 10, 58, "title", C.mid);
  ruleLine(ctx, 10, 246, 65, C.divider);
  drawPair(ctx, "File", `~/Apps/${local.fileName}`, 78);
  drawPair(ctx, "Size", formatBytes(local.size), 90);
  drawPair(ctx, "SHA-256", `${local.sha256.slice(0, 12)}...`, 102);
  text(ctx, fit(ctx, "Installed in ~/Apps", "title", 236), 10, 116, "title", C.mid);
  text(ctx, fit(ctx, "ARM64 app - runs on Flipper One", "title", 236), 10, 127, "title", C.mid);
}

function drawScreen(ctx: CanvasRenderingContext2D, s: DemoState, now: number, assets: Assets): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = g(C.white);
  ctx.fillRect(0, 0, W, H);

  if (s.powered === "off") {
    ctx.fillStyle = g(C.black);
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (s.powered === "boot") {
    drawBoot(ctx, s, now);
    return;
  }
  if (drawBootMode(ctx, assets, s, now)) return;

  drawStatusBar(ctx, s);

  const route: Screen = s.route;
  if (route.name === "home") drawHome(ctx, assets, s);
  else if (route.name === "quick-settings") drawQuickSettings(ctx, assets, s);
  else if (route.name === "apps") drawApps(ctx, assets, s);
  else if (route.name === "network") drawNetwork(ctx, assets, s);
  else if (route.name === "wifi-settings") drawWifiSettings(ctx, assets, s);
  else if (route.name === "ethernet") drawEthernet(ctx, assets, s);
  else if (route.name === "routing") drawRouting(ctx, assets, s);
  else if (route.name === "settings") drawSettings(ctx, assets, s);
  else if (route.name === "power") drawPowerScreen(ctx, assets, s);
  else if (route.name === "power-meter") builtinModule.draw(ctx, s, "power-meter", now);
  else if (route.name === "router") builtinModule.draw(ctx, s, "router", now);
  else if (route.name === "about") drawAbout(ctx, assets, s);
  else if (route.name === "disk") drawDisk(ctx);
  else if (route.name === "battery") drawBattery(ctx, now);
  else if (route.name === "app") {
    if (isCustomApp(route.app)) {
      drawCustomApp(ctx, s, route.app, now);
    } else if (isLabApp(route.app)) {
      drawLabApp(ctx, s, route.app, now);
    } else if (isLocalAppId(route.app)) {
      drawLocalApp(ctx, route.app);
    } else {
    switch (route.app) {
      case "hello":
        drawHello(ctx, s, now);
        break;
      case "sysmon":
        drawSysmon(ctx, s, now);
        break;
      case "uptime":
        drawUptime(ctx, s, now);
        break;
      case "ping":
        drawPing(ctx, s);
        break;
      case "wifi":
        drawWifiScanner(ctx, assets, s, now);
        break;
      case "radio":
        drawRadio(ctx, s, now);
        break;
      case "speedtest":
        drawSpeedtest(ctx, s, now);
        break;
      case "modem":
        drawModem(ctx, s);
        break;
      case "mediabox":
        drawMediaBoxApp(ctx, s);
        break;
      case "camdetect":
        drawCamDetector(ctx, s, now);
        break;
      case "wifisec":
        drawWifiSecurity(ctx, assets, s, now);
        break;
      case "fpv":
        drawFpv(ctx, s, now);
        break;
      case "netscan":
        drawNetScan(ctx, assets, s, now);
        break;
    }
    }
  }

  if (s.switcher.open) drawSwitcher(ctx, assets, s);
  if (s.modal) drawModal(ctx, s.modal);
  drawSoftbar(ctx, s, now);
  if (s.toast && now < s.toast.until && !s.modal && !s.switcher.open) {
    drawToast(ctx, s.toast.text);
  }
}

export class PanelRenderer {
  private readonly gctx: CanvasRenderingContext2D;
  private readonly vctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly words: Uint32Array;
  private readonly lut = new Uint32Array(256);
  private lutBacklight = -1;
  private readonly canvas: HTMLCanvasElement;
  private readonly layer: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = W;
    this.canvas.height = H;
    const vctx = canvas.getContext("2d");
    if (!vctx) throw new Error("Panel canvas 2D context unavailable");
    this.vctx = vctx;
    this.layer = document.createElement("canvas");
    this.layer.width = W;
    this.layer.height = H;
    const gctx = this.layer.getContext("2d", { willReadFrequently: true });
    if (!gctx) throw new Error("Offscreen canvas 2D context unavailable");
    this.gctx = gctx;
    this.image = vctx.createImageData(W, H);
    this.words = new Uint32Array(this.image.data.buffer);
  }

  private buildLut(backlight: number): void {
    const brightness = 0.58 + (0.42 * clamp(backlight, 0, 100)) / 100;
    for (let value = 0; value < 256; value += 1) {
      const quant = QUANT[value];
      const r = Math.round(quant * brightness);
      const gr = Math.round(quant * (130 / 255) * brightness);
      this.lut[value] = 0xff000000 | (0 << 16) | (gr << 8) | r;
    }
    this.lutBacklight = backlight;
  }

  render(state: DemoState, now: number, assets: Assets): void {
    drawScreen(this.gctx, state, now, assets);
    if (this.lutBacklight !== state.settings.backlight) this.buildLut(state.settings.backlight);
    const source = this.gctx.getImageData(0, 0, W, H).data;
    const lut = this.lut;
    for (let i = 0, p = 0; i < this.words.length; i += 1, p += 4) {
      this.words[i] = lut[source[p]];
    }
    this.vctx.putImageData(this.image, 0, 0);
  }
}
