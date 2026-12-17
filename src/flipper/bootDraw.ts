import type { Assets } from "./assets";
import {
  C,
  clamp,
  fill,
  fit,
  frameChamfer,
  measure,
  rule,
  selectedFrame,
  text,
} from "./lab/kit";
import type { DemoState, ProfileEntry, SnapshotEntry } from "./types";

const W = 256;

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function drawAssetIcon(
  ctx: CanvasRenderingContext2D,
  assets: Assets,
  name: string,
  x: number,
  y: number,
  size: number,
): void {
  const image = assets.icons[name];
  if (!image) {
    fill(ctx, x, y, size, size, C.mid);
    return;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, Math.round(x), Math.round(y), size, size);
}

function headerBar(ctx: CanvasRenderingContext2D, left: string, right: string): void {
  fill(ctx, 0, 0, W, 15, C.black);
  text(ctx, fit(ctx, left, "title", 128), 5, 12, "title", C.white);
  if (right) text(ctx, fit(ctx, right, "title", 118), 251, 12, "title", 204, "right");
}

function modeHeader(ctx: CanvasRenderingContext2D, title: string, badge = ""): void {
  text(ctx, fit(ctx, title, "title", 168), 6, 14, "title", C.white);
  if (badge) text(ctx, fit(ctx, badge, "title", 82), 250, 14, "title", C.dim, "right");
  rule(ctx, 5, 251, 18, C.dim);
}

function hint(ctx: CanvasRenderingContext2D, value: string, y: number, color: number = C.mid): void {
  text(ctx, fit(ctx, value, "title", 248), 128, y, "title", color, "center");
}

function hintCycle(ctx: CanvasRenderingContext2D, now: number, a: string, b: string, y: number): void {
  const value = Math.floor(now / 3600) % 2 === 0 ? a : b;
  hint(ctx, value, y);
}

function drawScrollbar(
  ctx: CanvasRenderingContext2D,
  top: number,
  bottom: number,
  start: number,
  maxStart: number,
  visible: number,
  count: number,
): void {
  const trackH = bottom - top;
  const thumbH = Math.max(4, Math.round((trackH * visible) / count));
  const thumbY = top + Math.round((trackH - thumbH) * (maxStart === 0 ? 0 : start / maxStart));
  fill(ctx, 254, top, 1, trackH, C.divider);
  fill(ctx, 253, thumbY, 3, thumbH, C.black);
}

function windowStart(selected: number, count: number, visible: number): { start: number; maxStart: number; haveScroll: boolean } {
  const maxStart = Math.max(0, count - visible);
  return {
    start: clamp(selected - (visible - 1), 0, maxStart),
    maxStart,
    haveScroll: count > visible,
  };
}

function storageLabel(state: DemoState): string {
  return state.boot.storage === "ufs" ? "UFS 64 GB" : "microSD 128 GB";
}

function kernelLabel(state: DemoState): string {
  return state.boot.kernel === "mainline" ? "Mainline 7.0" : "BSP 6.1";
}

function videoLabel(state: DemoState): string {
  if (state.boot.video === "dp4k") return "4K USB-DP";
  if (state.boot.video === "nogfx") return "No Graphics";
  return "HDMI + eDP";
}

function headerBadge(state: DemoState): string {
  const storage = state.boot.storage === "ufs" ? "UFS" : "SD";
  const kernel = state.boot.kernel === "mainline" ? "7.0" : "BSP";
  if (state.boot.video === "dp4k") return `${storage} ${kernel} DP4K`;
  if (state.boot.video === "nogfx") return `${storage} ${kernel} NOGFX`;
  return `${storage} · ${kernel}`;
}

function isPressed(state: DemoState, now: number): boolean {
  return (state.pressedKey === "ok" || state.pressedKey === "run" || state.pressedKey === "left" || state.pressedKey === "right") && state.pressedUntil > now;
}

function defaultProfile(state: DemoState): ProfileEntry | undefined {
  return state.profiles.find((profile) => profile.id === state.boot.defaultId) ?? state.profiles[0];
}

// ---------------------------------------------------------------------------
// Boot menu panels (light panel)
// ---------------------------------------------------------------------------

function drawMenuPanel(ctx: CanvasRenderingContext2D, assets: Assets, state: DemoState, now: number): void {
  const profiles = state.profiles;
  const selected = clamp(state.bootMenuIndex, 0, Math.max(0, profiles.length - 1));
  headerBar(ctx, "BOOT MENU", headerBadge(state));

  const visible = 5;
  const { start, maxStart, haveScroll } = windowStart(selected, profiles.length, visible);
  const pressed = isPressed(state, now);
  const rowW = haveScroll ? 243 : 246;

  for (let i = 0; i < Math.min(visible, profiles.length); i += 1) {
    const gi = start + i;
    const profile = profiles[gi];
    if (!profile) continue;
    const rowY = 18 + i * 18;
    const isSelected = gi === selected;
    if (isSelected) selectedFrame(ctx, 4, rowY - 1, rowW, 18, pressed);
    drawAssetIcon(ctx, assets, profile.icon, 8, rowY + 1, 14);
    const font = isSelected ? "active" : "row";
    const marker = state.boot.defaultId === profile.id ? "*" : " ";
    const status = profile.stock ? profile.short : "CUSTOM";
    const statusX = haveScroll ? 244 : 248;
    const statusW = measure(ctx, status, font);
    const maxLabel = Math.max(50, statusX - statusW - 6 - 26);
    text(ctx, fit(ctx, `${marker}${profile.name}`, font, maxLabel), 26, rowY + 13, font, C.ink);
    text(ctx, fit(ctx, status, font, 74), statusX, rowY + 13, font, isSelected ? C.ink : C.mid, "right");
  }

  if (haveScroll) drawScrollbar(ctx, 18, 108, start, maxStart, visible, profiles.length);

  const active = profiles[selected];
  if (active) {
    text(ctx, fit(ctx, `${active.name}: ${active.detail}`, "title", 244), 128, 123, "title", C.mid, "center");
  }
  hintCycle(ctx, now, "UP/DN  OK BOOT  VIEW OPTIONS", "EDIT PROFILES  BACK SNAPSHOTS", 140);
}

function drawManagePanel(ctx: CanvasRenderingContext2D, assets: Assets, state: DemoState, now: number): void {
  const profiles = state.profiles;
  headerBar(ctx, "PROFILES", `${profiles.length} TOTAL`);
  const selected = clamp(state.boot.cursor, 0, Math.max(0, profiles.length - 1));
  const visible = 5;
  const { start, maxStart, haveScroll } = windowStart(selected, profiles.length, visible);
  const pressed = isPressed(state, now);
  const rowW = haveScroll ? 243 : 246;

  for (let i = 0; i < Math.min(visible, profiles.length); i += 1) {
    const gi = start + i;
    const profile = profiles[gi];
    if (!profile) continue;
    const rowY = 18 + i * 18;
    const isSelected = gi === selected;
    if (isSelected) selectedFrame(ctx, 4, rowY - 1, rowW, 18, pressed);
    drawAssetIcon(ctx, assets, profile.icon, 8, rowY + 1, 14);
    const font = isSelected ? "active" : "row";
    const isDefault = state.boot.defaultId === profile.id;
    const marker = isDefault ? "*" : " ";
    const status = profile.stock ? (isDefault ? "DEF" : "STOCK") : isDefault ? "DEF" : "USER";
    const statusX = haveScroll ? 244 : 248;
    const statusW = measure(ctx, status, font);
    const maxLabel = Math.max(50, statusX - statusW - 6 - 26);
    text(ctx, fit(ctx, `${marker}${profile.name}`, font, maxLabel), 26, rowY + 13, font, C.ink);
    text(ctx, fit(ctx, status, font, 70), statusX, rowY + 13, font, isSelected ? C.ink : C.mid, "right");
  }

  if (haveScroll) drawScrollbar(ctx, 18, 108, start, maxStart, visible, profiles.length);

  rule(ctx, 8, 248, 112, C.divider);
  hint(ctx, "OK DEFAULT  VIEW CLONE  RUN BOOT", 125, C.ink);
  hint(ctx, "EDIT RENAME  ESC DELETE  BACK", 140);
}

function drawSnapshotsPanel(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const snapshots = state.boot.snapshots;
  headerBar(ctx, "SNAPSHOTS", `${snapshots.length} SNAP`);
  const selected = snapshots.length > 0 ? clamp(state.boot.snapshotCursor, 0, snapshots.length - 1) : 0;
  const visible = 5;
  const { start, maxStart, haveScroll } = windowStart(selected, snapshots.length, visible);
  const pressed = isPressed(state, now);
  const rowW = haveScroll ? 243 : 246;

  if (snapshots.length === 0) {
    text(ctx, "No snapshots yet", 128, 60, "active", C.ink, "center");
    const profile = state.profiles[clamp(state.bootMenuIndex, 0, Math.max(0, state.profiles.length - 1))];
    text(ctx, fit(ctx, `Selected: ${profile?.name ?? "profile"}`, "title", 238), 128, 80, "title", C.mid, "center");
    hint(ctx, "VIEW CREATE SNAPSHOT  BACK  RUN BOOT", 140);
    return;
  }

  for (let i = 0; i < Math.min(visible, snapshots.length); i += 1) {
    const gi = start + i;
    const snap = snapshots[gi];
    if (!snap) continue;
    const rowY = 18 + i * 18;
    const isSelected = gi === selected;
    if (isSelected) selectedFrame(ctx, 4, rowY - 1, rowW, 18, pressed);
    const font = isSelected ? "active" : "row";
    const status = snap.kind === "stock" ? "STOCK" : `${(snap.sizeMb / 1024).toFixed(1)}G`;
    const statusX = haveScroll ? 244 : 248;
    const statusW = measure(ctx, status, font);
    const maxLabel = Math.max(60, statusX - statusW - 6 - 10);
    fill(ctx, 9, rowY + 5, 4, 4, isSelected ? C.ink : C.mid);
    text(ctx, fit(ctx, snap.name, font, maxLabel), 17, rowY + 13, font, C.ink);
    text(ctx, fit(ctx, status, font, 68), statusX, rowY + 13, font, isSelected ? C.ink : C.mid, "right");
  }

  if (haveScroll) drawScrollbar(ctx, 18, 108, start, maxStart, visible, snapshots.length);

  const snap: SnapshotEntry | undefined = snapshots[selected];
  rule(ctx, 8, 248, 112, C.divider);
  if (snap) {
    text(
      ctx,
      fit(ctx, `From ${snap.sourceName} · ${(snap.sizeMb / 1024).toFixed(1)} GB · ${snap.kind}`, "title", 242),
      128,
      125,
      "title",
      C.ink,
      "center",
    );
  }
  hintCycle(ctx, now, "VIEW SNAP  OK RESTORE  ESC DELETE", "EDIT NEW PROFILE  BACK  RUN BOOT", 140);
}

interface OptionRow {
  label: string;
  status: string;
  note: string;
}

function optionRows(state: DemoState): OptionRow[] {
  const def = defaultProfile(state);
  const note3 =
    state.boot.video === "nogfx"
      ? "Next boot: video hardware off"
      : state.boot.video === "dp4k"
        ? "Route 4K to USB-C DisplayPort"
        : "HDMI0 + eDP default routing";
  return [
    { label: "Default profile", status: def?.name ?? "Normal", note: "Profile used for autoboot" },
    { label: "Boot storage", status: storageLabel(state), note: "Where Handheld OS is installed" },
    { label: "Kernel", status: kernelLabel(state), note: "Kernel selected in boot entries" },
    { label: "Video output", status: videoLabel(state), note: note3 },
    { label: "Recovery OS", status: "RAM boot", note: "Minimal RAM image on UFS LU3" },
    { label: "Installer", status: "dry run", note: "Verified bundle · nothing written" },
    { label: "MCU Power Bank", status: "M40 / M41", note: "Only RP2350 active · USB-C out" },
  ];
}

function drawOptionsPanel(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const rows = optionRows(state);
  const selected = clamp(state.boot.cursor, 0, rows.length - 1);
  headerBar(ctx, "BOOT OPTIONS", headerBadge(state));
  const visible = 5;
  const { start, maxStart, haveScroll } = windowStart(selected, rows.length, visible);
  const pressed = isPressed(state, now);
  const rowW = haveScroll ? 243 : 246;

  for (let i = 0; i < Math.min(visible, rows.length); i += 1) {
    const gi = start + i;
    const row = rows[gi];
    if (!row) continue;
    const rowY = 18 + i * 18;
    const isSelected = gi === selected;
    if (isSelected) selectedFrame(ctx, 4, rowY - 1, rowW, 18, pressed);
    const font = isSelected ? "active" : "row";
    const statusX = haveScroll ? 244 : 248;
    const statusW = measure(ctx, row.status, font);
    const maxLabel = Math.max(50, statusX - Math.min(statusW, 104) - 6 - 8);
    text(ctx, fit(ctx, row.label, font, maxLabel), 9, rowY + 13, font, C.ink);
    text(ctx, fit(ctx, row.status, font, 104), statusX, rowY + 13, font, isSelected ? C.ink : C.mid, "right");
  }

  if (haveScroll) drawScrollbar(ctx, 18, 108, start, maxStart, visible, rows.length);

  rule(ctx, 8, 248, 112, C.divider);
  const note = rows[selected]?.note ?? "";
  hint(ctx, note, 125, C.ink);
  hint(ctx, "UP/DN  LEFT/RIGHT CHANGE  OK SELECT  BACK", 140);
}

function drawBootToast(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  if (!state.toast || now >= state.toast.until) return;
  const message = state.toast.text;
  const w = Math.min(240, Math.max(90, Math.round(measure(ctx, message, "title")) + 16));
  const x = Math.round((W - w) / 2);
  frameChamfer(ctx, x, 111, w, 16, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.black, C.black);
  text(ctx, fit(ctx, message, "title", w - 10), 128, 122, "title", C.white, "center");
}

function drawBootMenuScreen(ctx: CanvasRenderingContext2D, assets: Assets, state: DemoState, now: number): void {
  fill(ctx, 0, 0, W, 144, C.white);
  switch (state.boot.panel) {
    case "manage":
      drawManagePanel(ctx, assets, state, now);
      break;
    case "snapshots":
      drawSnapshotsPanel(ctx, state, now);
      break;
    case "options":
      drawOptionsPanel(ctx, state, now);
      break;
    case "menu":
    default:
      drawMenuPanel(ctx, assets, state, now);
      break;
  }
  drawBootToast(ctx, state, now);
}

// ---------------------------------------------------------------------------
// MCU power-bank mode (dark panel)
// ---------------------------------------------------------------------------

function darkBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fraction: number): void {
  fill(ctx, x, y, w, h, C.white);
  fill(ctx, x + 1, y + 1, w - 2, h - 2, C.black);
  const inner = Math.round((w - 2) * clamp01(fraction));
  if (inner > 0) fill(ctx, x + 1, y + 1, inner, h - 2, C.white);
}

function drawMcuScreen(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  fill(ctx, 0, 0, W, 144, C.black);
  modeHeader(ctx, "MCU MODE / POWER BANK", "RP2350B");
  text(ctx, "Battery", 10, 36, "title", C.white);
  text(ctx, "87%  ·  21.0 Wh", 246, 36, "title", C.white, "right");
  darkBar(ctx, 10, 43, 236, 11, 0.87);

  const pulse = Math.floor(now / 450) % 2 === 0;
  text(ctx, "USB-C1 PD IN   15V 1.2A", 10, 70, "title", C.white);
  if (pulse) fill(ctx, 230, 62, 8, 4, C.white);
  text(ctx, "USB-C2 OUT    5V 0.0A", 10, 86, "title", C.dim);
  text(ctx, "GPIO  M40 / M41 available", 10, 102, "title", C.white);
  text(ctx, "Linux CPU off  ·  MCU only", 10, 118, "title", C.dim);
  hint(ctx, "POWER / OK: BACK TO BOOT MENU", 139, C.faint);
  void state;
}

// ---------------------------------------------------------------------------
// Recovery OS
// ---------------------------------------------------------------------------

const SHELL_LINES = [
  "recovery:~# uname -a",
  "Linux recovery 7.0.0 aarch64",
  "recovery:~# btrfs subvolume list /mnt",
  "@Desktop  @Desktop_stock  @Router",
  "recovery:~# _",
];

function drawRecoveryScreen(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  fill(ctx, 0, 0, W, 144, C.black);
  const boot = state.boot;
  if (boot.modeStep > 0) {
    const reinstall = boot.modeOption === 2;
    modeHeader(ctx, reinstall ? "RECOVERY · REINSTALL" : "RECOVERY · RESTORE", storageLabel(state));
    const total = reinstall ? 5 : 3;
    const lines = boot.modeLines.slice(-5);
    lines.forEach((line, index) => {
      const latest = index === lines.length - 1;
      text(ctx, fit(ctx, line, "title", 240), 9, 38 + index * 15, "title", latest ? C.white : C.dim);
    });
    const fraction = boot.modeStep / total;
    darkBar(ctx, 12, 112, 232, 9, fraction);
    text(ctx, `${Math.round(fraction * 100)}%`, 128, 126, "title", C.white, "center");
    hint(ctx, "PLEASE WAIT  ·  DO NOT POWER OFF", 141, C.dim);
    return;
  }
  if (boot.modeOption === 1) {
    modeHeader(ctx, "RECOVERY SHELL", "RAM DISK");
    SHELL_LINES.forEach((line, index) => {
      text(ctx, fit(ctx, line, "title", 240), 9, 40 + index * 15, "title", index === SHELL_LINES.length - 1 ? C.white : C.dim);
    });
    hintCycle(ctx, now, "ANY KEY: RETURN TO RECOVERY", "RDWR RAM DISK  ·  NO CHANGES SAVED", 140);
    return;
  }

  modeHeader(ctx, "RECOVERY OS", "LU3 · 128 MiB");
  text(ctx, "RAM-booted · Falcon FIT · no changes saved", 128, 32, "title", C.dim, "center");
  const options = [
    { label: "Reinstall Handheld OS", status: "OS" },
    { label: "Restore profile from snapshot", status: `${state.boot.snapshots.length} snap` },
    { label: "Open shell", status: "TTY" },
    { label: "Reboot to boot menu", status: "BOOT" },
  ];
  const cursor = clamp(boot.modeCursor, 0, options.length - 1);
  const pressed = isPressed(state, now);
  options.forEach((option, index) => {
    const rowY = 42 + index * 20;
    const isSelected = index === cursor;
    if (isSelected) selectedFrame(ctx, 4, rowY - 1, 248, 19, pressed);
    const font = isSelected ? "active" : "row";
    text(ctx, fit(ctx, option.label, font, 172), 10, rowY + 13, font, C.ink);
    text(ctx, fit(ctx, option.status, font, 56), 246, rowY + 13, font, C.mid, "right");
  });
  hint(ctx, "UP/DN  OK RUN  BACK EXIT", 140, C.faint);
}

// ---------------------------------------------------------------------------
// Handheld OS installer
// ---------------------------------------------------------------------------

function drawInstallerScreen(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  fill(ctx, 0, 0, W, 144, C.black);
  const boot = state.boot;
  const writeMode = boot.modeOption === 1;
  if (boot.modeStep > 0) {
    modeHeader(ctx, writeMode ? "INSTALLER · WRITE" : "INSTALLER · DRY RUN", storageLabel(state));
    text(ctx, `Target: ${storageLabel(state)}`, 9, 34, "title", C.white);
    const lines = boot.modeLines.slice(-4);
    lines.forEach((line, index) => {
      const latest = index === lines.length - 1;
      text(ctx, fit(ctx, line, "title", 240), 9, 52 + index * 15, "title", latest ? C.white : C.dim);
    });
    const fraction = boot.modeStep / 7;
    darkBar(ctx, 12, 109, 232, 9, fraction);
    text(ctx, `${Math.round(fraction * 100)}%  ·  ${writeMode ? "WRITING" : "VERIFYING"}`, 128, 129, "title", C.white, "center");
    hint(ctx, "DO NOT POWER OFF  ·  BACK CANCELS", 142, C.dim);
    return;
  }

  modeHeader(ctx, "HANDHELD OS INSTALLER", "SHA-256");
  text(ctx, "<20 MB RAM image · verifies SHA-256", 128, 32, "title", C.dim, "center");
  const rows = [
    { label: "Target", status: storageLabel(state) },
    { label: "Mode", status: writeMode ? "Write changes" : "Dry run (safe)" },
    { label: "Start", status: writeMode ? "verify + write" : "verify only" },
    { label: "Reboot", status: "boot menu" },
  ];
  const cursor = clamp(boot.modeCursor, 0, rows.length - 1);
  const pressed = isPressed(state, now);
  rows.forEach((row, index) => {
    const rowY = 40 + index * 19;
    const isSelected = index === cursor;
    if (isSelected) selectedFrame(ctx, 4, rowY - 1, 248, 18, pressed);
    const font = isSelected ? "active" : "row";
    text(ctx, row.label, 10, rowY + 13, font, C.ink);
    text(ctx, fit(ctx, row.status, font, 122), 246, rowY + 13, font, isSelected ? C.ink : C.mid, "right");
  });
  const note = writeMode ? "WARNING: overwrites target!" : "Dry run verifies bundle, writes nothing";
  text(ctx, fit(ctx, note, "title", 242), 128, 126, "title", writeMode ? C.white : C.dim, "center");
  hint(ctx, "UP/DN  LEFT/RIGHT  OK/RUN  BACK", 141, C.faint);
}

/**
 * Draws bootmenu, MCU power-bank, recovery and installer screens.
 * Returns true when the screen was drawn; off/boot/on are left to draw.ts.
 */
export function drawBootMode(ctx: CanvasRenderingContext2D, assets: Assets, state: DemoState, now: number): boolean {
  if (state.powered === "bootmenu") {
    drawBootMenuScreen(ctx, assets, state, now);
    return true;
  }
  if (state.powered === "mcu") {
    drawMcuScreen(ctx, state, now);
    return true;
  }
  if (state.powered === "recovery") {
    drawRecoveryScreen(ctx, state, now);
    return true;
  }
  if (state.powered === "installer") {
    drawInstallerScreen(ctx, state, now);
    return true;
  }
  return false;
}
