import type { LocalAppId } from "./types";

/**
 * Persistent virtual file system for the browser demo. It replaces the old
 * read-only FILE_SYSTEM table: files can be created, uploaded, renamed and
 * deleted, and app files in ~/Apps become local apps on the handheld.
 */

export const HOME_DIR = "/home/lab";
export const APPS_DIR = "/home/lab/Apps";

const STORAGE_KEY = "flipper-one-demo.vfs.v1";
const MAX_UPLOAD_BYTES = 64 * 1024 * 1024;
const SEED_TIME = Date.UTC(2026, 11, 17, 12, 0, 0);

export type VfsKind = "folder" | "file";
export type LocalAppKind = "appimage" | "script";

export interface LocalAppInfo {
  id: LocalAppId;
  name: string;
  fileName: string;
  path: string;
  kind: LocalAppKind;
  kindLabel: string;
  runtime: string;
  description: string;
  size: number;
  sha256: string;
  installedAt: number;
}

export interface VfsEntry {
  path: string;
  name: string;
  kind: VfsKind;
  size: number;
  modified: number;
  content?: string;
  mime?: string;
  app?: LocalAppInfo;
}

export interface VfsSnapshot {
  version: number;
  entries: Record<string, VfsEntry>;
}

export interface VfsResult {
  ok: boolean;
  error?: string;
  path?: string;
}

export interface UploadResult {
  added: VfsEntry[];
  errors: string[];
}

export const README_TEXT = `FLIPPER ONE DEMO / DESKTOP MODE
===============================
USB-C DisplayPort Alt Mode drives this 16:10 monitor.
Use your mouse or touch here; the handheld keeps Handheld OS on its own screen.

Profiles on the boot menu:
  01 Normal        Handheld OS with every app
  02 Desktop Mode  Full desktop on an external monitor
  03 TV Media Box  HDMI 2.1 + CEC, Kodi / Plex / Chromium
  04 Router        Multi-WAN gateway, failover, hotspot, WireGuard
  05 No Graphics   Minimal Linux with video hardware disabled
  06 Minimal       Small base system for the CLI

Desktop tips:
  - Drag windows by their title bar
  - Double-click a title bar to maximize
  - Alt+Left/Right snaps the active window; Alt+Up maximizes; Alt+Down restores
  - Ctrl+Space (or the dock launcher) searches desktop apps; ? shows shortcuts
  - Dock: Files, Terminal, Browser, Video (MPV), Software, Network Lab, Monitor, Notes, Settings
  - Software lists all 86 catalog apps plus local apps; click Installed to remove or add them
  - Software installs your own AppImages and .fap scripts into ~/Apps
  - Files can create, upload, rename and delete files; changes persist in this browser
  - Network Lab defines the virtual access points the handheld Wi-Fi Scanner sees
  - Try 'handheld-os', 'profiles', '5g', 'sdr' or 'btrfs-show-space' in Terminal
  - Everything here is a simulation for the web demo.
`;

function seedEntries(): Record<string, VfsEntry> {
  const entries: Record<string, VfsEntry> = {};
  const encoder = new TextEncoder();
  const addFolder = (path: string): void => {
    entries[path] = {
      path,
      name: path.split("/").pop() ?? path,
      kind: "folder",
      size: 0,
      modified: SEED_TIME,
    };
  };
  const addFile = (dir: string, name: string, content: string, mime: string): void => {
    const path = `${dir}/${name}`;
    entries[path] = {
      path,
      name,
      kind: "file",
      size: encoder.encode(content).length,
      modified: SEED_TIME,
      content,
      mime,
    };
  };

  addFolder(HOME_DIR);
  addFolder(`${HOME_DIR}/FPV Captures`);
  addFolder(`${HOME_DIR}/Notes`);
  addFolder(`${HOME_DIR}/Pictures`);
  addFolder(APPS_DIR);

  addFile(
    HOME_DIR,
    "wifi-audit.json",
    `{
  "profile": "Desktop Mode",
  "networks": 7,
  "high_risk": 2,
  "findings": [
    { "ssid": "Cafe-Guest", "grade": "D", "issue": "Open + WPS" },
    { "ssid": "Home-2019", "grade": "C", "issue": "WPA2 + WPS pin" }
  ]
}`,
    "application/json",
  );

  addFile(
    HOME_DIR,
    "fpv-scan.csv",
    `channel,mhz,dbm,snr,carrier
R1,5658,-44,31,RACER 01
F4,5800,-58,23,FREESTYLE 02
E2,5665,-71,14,TINY WHOOP
R7,5880,-65,18,DRONE CAM 07`,
    "text/csv",
  );

  addFile(
    HOME_DIR,
    "profiles.txt",
    `HANDHELD OS / PROFILES & SNAPSHOTS
=================================
Stock profiles (Btrfs subvolumes):
  Normal         Handheld OS with every app
  Desktop Mode   Debian/KDE desktop over USB-C DisplayPort
  TV Media Box   HDMI 2.1 + CEC, Kodi / Plex / Chromium
  Router         Multi-WAN gateway, failover, WireGuard
  No Graphics    Minimal Linux with video hardware disabled
  Minimal        Small base system, no extras

Shared between profiles: /home, /var/log, /var/cache, /boot
Snapshots are read-only restore points and are not bootable.
Stock snapshots: Desktop_stock, Router_stock, TV-Media-Box_stock,
                 No_Graphics_stock, Minimal_stock

CLI helpers: list-profile, create-profile, delete-profile,
rename-profile, check-profile, btrfs-show-space, boot-profile`,
    "text/plain",
  );

  addFile(
    HOME_DIR,
    "router.conf",
    `# /etc/router/router.conf (simulation)
[wan]
uplinks = eth0, wwan0, wlan0
metric = 10, 20, 30
failover = automatic

[lan]
bridge = br0
address = 192.168.1.1/24
dhcp = enabled
hotspot_ap = wlan0

[vpn]
provider = wireguard
mode = leak-proof
dns = tunnel
ipv6 = tunnel

[firewall]
zone_wan = drop-inbound
zone_lan = accept
adblock = enabled`,
    "text/plain",
  );

  addFile(
    HOME_DIR,
    "openui-apps.toml",
    `# OpenUI app catalog (simulation snippet)
# Source: open app catalog (MIT)

[catalog]
installed = 86
categories = ["Network", "SDR", "Media", "USB", "System", "Games", "Runtimes", "Test Tools"]

[[app]]
name = "Browser"
runtime = "Rust · WebKit"

[[app]]
name = "FPV Receiver"
runtime = "Rust · SDR · MT7921"

[[app]]
name = "Radio Detector"
runtime = "Rust · SDR · MT7921"

[[app]]
name = "Doom"
runtime = "Rust · SDL"

[[app]]
name = "Python Runtime"
runtime = "Python 3 · OpenUI"

[[app]]
name = "JavaScript Runtime"
runtime = "QuickJS · OpenUI"

[[app]]
name = "USB Analyzer"
runtime = "Python · usbmon"`,
    "application/toml",
  );

  addFile(
    HOME_DIR,
    "power-report.txt",
    `POWER METER / LAST 24 H
=======================
Battery: 24 Wh · 87% · 8.42 V
USB-C1: PD input up to 60 W · output up to 36 W
USB-C2 / USB-A: 15 W each · GPIO: 25 W · M.2: 13 W

Measured scenarios:
  Linux idle (radios off)   0.96 W   ~24 h
  Web browsing over Wi-Fi    2.5 W   ~9.6 h
  Wired smart-home server    1.5 W   ~16 h
  Wi-Fi router               4.5 W   ~5.3 h
  MeshCore node              1.1 W   ~21.8 h

Charger IC: BQ25792 · Fuel gauge: BQ28Z620
Total current sense: INA219`,
    "text/plain",
  );

  addFile(
    HOME_DIR,
    "setup-notes.txt",
    `FLIPPER ONE DEMO / DESKTOP QUICK NOTES
===================================
Display:  USB-C1 DisplayPort Alt Mode, up to 4K 120 Hz
Video:    full-size HDMI 2.1 + CEC (TV Media Box profile)
Network:  2x RJ45 Gigabit (ETH0 WAN, ETH1 LAN), Wi-Fi 6E, BT 5.2
Storage:  64 GB UFS · microSD UHS-I · M.2 Key-B NVMe
Power:    USB-C1 PD in/out · USB-C2 host · USB-A host

Desktop apps: Files · Terminal · Chromium · MPV · Software ·
              Network Lab · System Monitor · Notes · Settings

Try in Terminal:
  handheld-os           profiles
  btrfs-show-space      openui apps
  5g                    sdr
  power                 usb

Everything on this page is a local simulation. No real network
or hardware is accessed by this web demo.`,
    "text/plain",
  );

  addFile(HOME_DIR, "README.txt", README_TEXT, "text/plain");

  addFile(
    `${HOME_DIR}/FPV Captures`,
    "R1_racer01.png",
    "FPV capture R1 / 5658 MHz / -44 dBm / PAL 25 fps",
    "text/plain",
  );
  addFile(
    `${HOME_DIR}/FPV Captures`,
    "F4_freestyle.png",
    "FPV capture F4 / 5800 MHz / -58 dBm / NTSC 30 fps",
    "text/plain",
  );
  addFile(
    `${HOME_DIR}/FPV Captures`,
    "scan_5g8.csv",
    "All 48 channels scanned across A/B/E/F/R/L bands.",
    "text/csv",
  );

  addFile(`${HOME_DIR}/Notes`, "README.txt", README_TEXT, "text/plain");
  addFile(
    `${HOME_DIR}/Notes`,
    "network-cheatsheet.md",
    `# Network cheat sheet
- wlan0: 192.168.1.110/24
- usb0 (desktop link): 10.42.0.1/24
- Default route: 192.168.1.1
- DNS: 192.168.1.1, 1.1.1.1
- Passive sensor: tcpdump on wlan0 monitor mode`,
    "text/markdown",
  );

  addFile(
    `${HOME_DIR}/Pictures`,
    "desktop-mode.png",
    "Desktop Mode screenshot — USB-C DP Alt to 16:10 monitor.",
    "text/plain",
  );
  addFile(
    `${HOME_DIR}/Pictures`,
    "boot-menu.png",
    "Boot menu with six OS profiles.",
    "text/plain",
  );
  addFile(
    `${HOME_DIR}/Pictures`,
    "tv-media-box.png",
    "TV Media Box — Kodi library over HDMI 2.1 with CEC.",
    "text/plain",
  );

  return entries;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVfsEntry(value: unknown): value is VfsEntry {
  if (!isRecord(value)) return false;
  if (typeof value.path !== "string" || typeof value.name !== "string") return false;
  if (value.kind !== "folder" && value.kind !== "file") return false;
  if (typeof value.size !== "number" || typeof value.modified !== "number") return false;
  if (value.content !== undefined && typeof value.content !== "string") return false;
  if (value.mime !== undefined && typeof value.mime !== "string") return false;
  if (value.app !== undefined) {
    if (!isRecord(value.app)) return false;
    if (typeof value.app.id !== "string" || typeof value.app.name !== "string") return false;
    if (typeof value.app.fileName !== "string" || typeof value.app.path !== "string") return false;
    if (value.app.kind !== "appimage" && value.app.kind !== "script") return false;
    if (typeof value.app.kindLabel !== "string" || typeof value.app.runtime !== "string") return false;
    if (typeof value.app.description !== "string") return false;
    if (typeof value.app.size !== "number" || typeof value.app.sha256 !== "string") return false;
    if (typeof value.app.installedAt !== "number") return false;
  }
  return true;
}

function loadEntries(): Record<string, VfsEntry> {
  if (typeof localStorage === "undefined") return seedEntries();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedEntries();
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed) && isRecord(parsed.entries)) {
      const entries: Record<string, VfsEntry> = {};
      for (const [path, entry] of Object.entries(parsed.entries)) {
        if (isVfsEntry(entry) && entry.path === path) entries[path] = entry;
      }
      if (entries[HOME_DIR]?.kind === "folder") {
        if (!entries[APPS_DIR]) {
          entries[APPS_DIR] = {
            path: APPS_DIR,
            name: "Apps",
            kind: "folder",
            size: 0,
            modified: SEED_TIME,
          };
        }
        return entries;
      }
    }
  } catch {
    // Fall back to the seed tree when storage is blocked or corrupt.
  }
  return seedEntries();
}

let snapshot: VfsSnapshot = { version: 1, entries: loadEntries() };
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries: snapshot.entries }));
  } catch {
    // The file system still works for this session when storage is unavailable.
  }
}

function commit(entries: Record<string, VfsEntry>): void {
  snapshot = { version: snapshot.version + 1, entries };
  persist();
  for (const listener of listeners) listener();
}

export function subscribeVfs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getVfsSnapshot(): VfsSnapshot {
  return snapshot;
}

export function isLocalAppId(value: string): value is LocalAppId {
  return value.startsWith("local:");
}

export function parentDir(path: string): string {
  const index = path.lastIndexOf("/");
  return index <= 0 ? "/" : path.slice(0, index);
}

export function baseName(path: string): string {
  const index = path.lastIndexOf("/");
  return index < 0 ? path : path.slice(index + 1);
}

export function joinPath(dir: string, name: string): string {
  return dir === "/" ? `/${name}` : `${dir}/${name}`;
}

export function resolveVfsPath(input: string): string {
  const raw = input.trim();
  const expanded =
    raw === ""
      ? HOME_DIR
      : raw.startsWith("~")
        ? `${HOME_DIR}${raw.slice(1)}`
        : raw.startsWith("/")
          ? raw
          : `${HOME_DIR}/${raw}`;
  const parts: string[] = [];
  for (const part of expanded.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return `/${parts.join("/")}`;
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Name is required.";
  if (trimmed === "." || trimmed === "..") return "That name is reserved.";
  if (trimmed.includes("/") || trimmed.includes("\\")) return "Name cannot contain slashes.";
  if (trimmed.length > 80) return "Name is too long (max 80 characters).";
  return null;
}

export function listDir(state: VfsSnapshot, dir: string): VfsEntry[] {
  const prefix = dir === "/" ? "/" : `${dir}/`;
  return Object.values(state.entries)
    .filter((entry) => entry.path.startsWith(prefix) && !entry.path.slice(prefix.length).includes("/"))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

export function readTextFile(state: VfsSnapshot, path: string): string | null {
  const entry = state.entries[path];
  if (!entry || entry.kind !== "file") return null;
  return entry.content ?? null;
}

export function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function fileTypeLabel(entry: VfsEntry): string {
  if (entry.kind === "folder") return "Folder";
  if (entry.app) return entry.app.kindLabel;
  const dot = entry.name.lastIndexOf(".");
  if (dot <= 0 || dot === entry.name.length - 1) return "File";
  return entry.name.slice(dot + 1).toUpperCase();
}

export function entryDetail(entry: VfsEntry): string {
  if (entry.kind === "folder") return "Folder";
  if (entry.app) return `${entry.app.kindLabel} · ${formatBytes(entry.size)}`;
  return `${formatBytes(entry.size)} · ${fileTypeLabel(entry)}`;
}

export function createFolder(dir: string, name: string): VfsResult {
  const error = validateName(name);
  if (error) return { ok: false, error };
  const trimmed = name.trim();
  const parent = snapshot.entries[dir];
  if (!parent || parent.kind !== "folder") return { ok: false, error: "Folder does not exist." };
  const path = joinPath(dir, trimmed);
  if (snapshot.entries[path]) return { ok: false, error: "An item with that name already exists." };
  const entries = {
    ...snapshot.entries,
    [path]: { path, name: trimmed, kind: "folder" as const, size: 0, modified: Date.now() },
  };
  commit(entries);
  return { ok: true, path };
}

export function createTextFile(dir: string, name: string, content = ""): VfsResult {
  const error = validateName(name);
  if (error) return { ok: false, error };
  const trimmed = name.trim();
  const parent = snapshot.entries[dir];
  if (!parent || parent.kind !== "folder") return { ok: false, error: "Folder does not exist." };
  const path = joinPath(dir, trimmed);
  if (snapshot.entries[path]) return { ok: false, error: "An item with that name already exists." };
  const entries = {
    ...snapshot.entries,
    [path]: {
      path,
      name: trimmed,
      kind: "file" as const,
      size: new TextEncoder().encode(content).length,
      modified: Date.now(),
      content,
      mime: mimeForName(trimmed),
    },
  };
  commit(entries);
  return { ok: true, path };
}

export async function writeTextFile(path: string, content: string): Promise<VfsResult> {
  const existing = snapshot.entries[path];
  if (!existing || existing.kind !== "file") return { ok: false, error: "File not found." };
  const bytes = new TextEncoder().encode(content);
  const updated: VfsEntry = {
    ...existing,
    content,
    size: bytes.length,
    modified: Date.now(),
  };
  if (existing.app?.kind === "script") {
    const info = validateAppFile(existing.name, bytes, content);
    updated.app = {
      ...existing.app,
      ...(info.ok ? { name: info.info.name, runtime: info.info.runtime, description: info.info.description } : {}),
      size: updated.size,
      sha256: await sha256Hex(bytes),
    };
  }
  commit({ ...snapshot.entries, [path]: updated });
  return { ok: true, path };
}

export function renameEntry(path: string, newName: string): VfsResult {
  const error = validateName(newName);
  if (error) return { ok: false, error };
  if (path === HOME_DIR || path === APPS_DIR) return { ok: false, error: "This folder cannot be renamed." };
  const existing = snapshot.entries[path];
  if (!existing) return { ok: false, error: "Item not found." };
  const trimmed = newName.trim();
  const dir = parentDir(path);
  const nextPath = joinPath(dir, trimmed);
  if (nextPath === path) return { ok: true, path };
  if (snapshot.entries[nextPath]) return { ok: false, error: "An item with that name already exists." };
  if (existing.app && dir === APPS_DIR && isAppFileName(trimmed)) {
    if (appKindForName(trimmed) !== existing.app.kind) {
      return { ok: false, error: "Cannot change app type by renaming." };
    }
    if (existing.app.kind === "script") {
      const text = existing.content ?? "";
      const validation = validateAppFile(trimmed, new TextEncoder().encode(text), text);
      if (!validation.ok) return { ok: false, error: validation.error };
    }
  }

  const entries: Record<string, VfsEntry> = {};
  for (const [key, entry] of Object.entries(snapshot.entries)) {
    if (key === path) {
      const next: VfsEntry = { ...entry, path: nextPath, name: trimmed, modified: Date.now() };
      if (entry.app) {
        if (dir === APPS_DIR && isAppFileName(trimmed)) {
          if (entry.app.kind === "script") {
            const text = entry.content ?? "";
            const validation = validateAppFile(trimmed, new TextEncoder().encode(text), text);
            if (validation.ok) {
              next.app = {
                ...entry.app,
                id: `local:${trimmed}`,
                fileName: trimmed,
                path: nextPath,
                kindLabel: validation.info.kindLabel,
                runtime: validation.info.runtime,
                name: validation.info.name,
                description: validation.info.description,
              };
            }
          } else {
            next.app = { ...entry.app, id: `local:${trimmed}`, fileName: trimmed, path: nextPath };
          }
        } else {
          delete next.app;
        }
      }
      entries[nextPath] = next;
    } else if (key.startsWith(`${path}/`)) {
      const suffix = key.slice(path.length);
      entries[`${nextPath}${suffix}`] = { ...entry, path: `${nextPath}${suffix}` };
    } else {
      entries[key] = entry;
    }
  }
  commit(entries);
  return { ok: true, path: nextPath };
}

export function deleteEntry(path: string): VfsResult {
  if (path === HOME_DIR || path === APPS_DIR) return { ok: false, error: "This folder cannot be deleted." };
  if (!snapshot.entries[path]) return { ok: false, error: "Item not found." };
  const entries: Record<string, VfsEntry> = {};
  for (const [key, entry] of Object.entries(snapshot.entries)) {
    if (key === path || key.startsWith(`${path}/`)) continue;
    entries[key] = entry;
  }
  commit(entries);
  return { ok: true };
}

export function isAppFileName(name: string): boolean {
  return /\.(?:appimage|fap\.(?:py|js|lua|sh))$/i.test(name);
}

export function appKindForName(name: string): LocalAppKind {
  return /\.appimage$/i.test(name) ? "appimage" : "script";
}

function scriptExtension(name: string): string {
  const match = /\.fap\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toLowerCase() : "";
}

function runtimeLabel(ext: string): string {
  switch (ext) {
    case "py":
      return "Python script";
    case "js":
      return "JavaScript script";
    case "lua":
      return "Lua script";
    case "sh":
      return "Shell script";
    default:
      return "FlipCTL script";
  }
}

function prettifyAppName(fileName: string): string {
  const base = fileName
    .replace(/\.appimage$/i, "")
    .replace(/\.fap\.[a-z0-9]+$/i, "")
    .replace(/[-_.](?:aarch64|arm64|x86_64|amd64)$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();
  if (!base) return "Local app";
  return base
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function parseScriptManifest(text: string): Record<string, string> | null {
  const lines = text.split(/\r?\n/).slice(0, 200);
  for (const marker of ["#", "//", "--"]) {
    const start = lines.findIndex((line) => line.trim() === `${marker} /// flipctl`);
    if (start < 0) continue;
    const fields: Record<string, string> = {};
    for (let i = start + 1; i < lines.length; i += 1) {
      const trimmed = lines[i].trim();
      if (trimmed === `${marker} ///`) return fields;
      if (!trimmed.startsWith(marker)) continue;
      const body = trimmed.slice(marker.length).trim();
      const eq = body.indexOf("=");
      if (eq <= 0) continue;
      const key = body.slice(0, eq).trim();
      let value = body.slice(eq + 1).trim();
      if (
        value.length >= 2 &&
        ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
      ) {
        value = value.slice(1, -1);
      }
      if (key) fields[key] = value;
    }
  }
  return null;
}

export type AppValidation =
  | {
      ok: true;
      info: { kind: LocalAppKind; kindLabel: string; runtime: string; name: string; description: string };
    }
  | { ok: false; error: string };

export function validateAppFile(name: string, bytes: Uint8Array, text?: string): AppValidation {
  const kind = appKindForName(name);
  if (kind === "appimage") {
    if (bytes.length < 11) return { ok: false, error: "Not a valid AppImage (file is too small)." };
    const elf = bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46;
    if (!elf) return { ok: false, error: "Not a valid AppImage (missing ELF header)." };
    const ai = bytes[8] === 0x41 && bytes[9] === 0x49 && (bytes[10] === 0x01 || bytes[10] === 0x02);
    if (!ai) return { ok: false, error: "Not a valid AppImage (missing AppImage type 1/2 magic)." };
    return {
      ok: true,
      info: {
        kind,
        kindLabel: "AppImage",
        runtime: "AppImage · ARM64",
        name: prettifyAppName(name),
        description: `AppImage bundle installed from ~/Apps/${name}.`,
      },
    };
  }

  const source = text ?? "";
  const manifest = parseScriptManifest(source);
  if (!manifest) {
    return { ok: false, error: 'Not a FlipCTL script (missing "# /// flipctl" manifest block).' };
  }
  const ext = scriptExtension(name);
  const runtime = manifest.runtime?.trim() || ext || "script";
  const label = runtimeLabel(ext || runtime.toLowerCase());
  const appName = manifest.name?.trim() || prettifyAppName(name);
  const description = manifest.description?.trim() || `FlipCTL script installed from ~/Apps/${name}.`;
  return {
    ok: true,
    info: {
      kind,
      kindLabel: label,
      runtime: `${label}${manifest.runtime ? ` · ${manifest.runtime}` : ""}`,
      name: appName,
      description,
    },
  };
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
      return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    } catch {
      // Fall through to the deterministic fallback below.
    }
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i += 1) {
    h1 = Math.imul(h1 ^ bytes[i], 16777619) >>> 0;
    h2 = Math.imul(h2 + bytes[i], 2246822519) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`.repeat(4).slice(0, 64);
}

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "json",
  "toml",
  "csv",
  "conf",
  "cfg",
  "ini",
  "log",
  "yml",
  "yaml",
  "xml",
  "html",
  "css",
  "js",
  "ts",
  "tsx",
  "jsx",
  "py",
  "lua",
  "sh",
  "c",
  "h",
  "rs",
  "go",
]);

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

function mimeForName(name: string): string {
  switch (extensionOf(name)) {
    case "json":
      return "application/json";
    case "toml":
      return "application/toml";
    case "md":
      return "text/markdown";
    case "txt":
    case "log":
      return "text/plain";
    case "csv":
      return "text/csv";
    case "html":
      return "text/html";
    case "css":
      return "text/css";
    case "js":
      return "text/javascript";
    case "py":
      return "text/x-python";
    case "sh":
      return "text/x-shellscript";
    case "mp4":
      return "video/mp4";
    default:
      return "application/octet-stream";
  }
}

function isTextFile(name: string, mime: string): boolean {
  if (mime.startsWith("text/")) return true;
  if (mime === "application/json" || mime === "application/xml" || mime === "application/toml") return true;
  return TEXT_EXTENSIONS.has(extensionOf(name));
}

export async function uploadFilesToDir(
  dir: string,
  files: File[],
  options: { requireApps?: boolean } = {},
): Promise<UploadResult> {
  const added: VfsEntry[] = [];
  const errors: string[] = [];
  const parent = snapshot.entries[dir];
  if (!parent || parent.kind !== "folder") return { added, errors: ["Target folder does not exist."] };

  const nextEntries: Record<string, VfsEntry> = { ...snapshot.entries };
  for (const file of files) {
    const name = file.name.trim();
    const nameError = validateName(name);
    if (nameError) {
      errors.push(`${file.name || "File"}: ${nameError}`);
      continue;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      errors.push(`${name}: file is too large (max 64 MB).`);
      continue;
    }
    const appLike = isAppFileName(name);
    if (options.requireApps && !appLike) {
      errors.push(`${name}: only .AppImage and .fap.* scripts can be installed.`);
      continue;
    }
    const path = joinPath(dir, name);
    const existing = nextEntries[path];
    if (existing?.kind === "folder") {
      errors.push(`${name}: a folder with that name already exists.`);
      continue;
    }

    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      errors.push(`${name}: could not read the file.`);
      continue;
    }

    let text: string | undefined;
    if (isTextFile(name, file.type) || (dir === APPS_DIR && appLike && appKindForName(name) === "script")) {
      text = new TextDecoder().decode(bytes);
    }

    let app: LocalAppInfo | undefined;
    if (dir === APPS_DIR && appLike) {
      const validation = validateAppFile(name, bytes, text);
      if (!validation.ok) {
        errors.push(`${name}: ${validation.error}`);
        continue;
      }
      app = {
        id: `local:${name}`,
        name: validation.info.name,
        fileName: name,
        path,
        kind: validation.info.kind,
        kindLabel: validation.info.kindLabel,
        runtime: validation.info.runtime,
        description: validation.info.description,
        size: bytes.length,
        sha256: await sha256Hex(bytes),
        installedAt: Date.now(),
      };
    }

    const entry: VfsEntry = {
      path,
      name,
      kind: "file",
      size: bytes.length,
      modified: Date.now(),
      mime: file.type || mimeForName(name),
      ...(text !== undefined ? { content: text } : {}),
      ...(app ? { app } : {}),
    };
    nextEntries[path] = entry;
    added.push(entry);
  }

  if (added.length > 0) commit(nextEntries);
  return { added, errors };
}

export function installAppFiles(files: File[]): Promise<UploadResult> {
  return uploadFilesToDir(APPS_DIR, files, { requireApps: true });
}

export function removeLocalApp(id: string): VfsEntry | null {
  const entry = Object.values(snapshot.entries).find((item) => item.app?.id === id);
  if (!entry) return null;
  deleteEntry(entry.path);
  return entry;
}

export function localAppList(state: VfsSnapshot = snapshot): LocalAppInfo[] {
  return Object.values(state.entries)
    .filter((entry) => entry.app && parentDir(entry.path) === APPS_DIR)
    .map((entry) => entry.app as LocalAppInfo)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getLocalApp(id: string, state: VfsSnapshot = snapshot): LocalAppInfo | null {
  const entry = Object.values(state.entries).find((item) => item.app?.id === id);
  return entry?.app ?? null;
}
