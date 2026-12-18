import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { PointerEvent as ReactPointerEvent, ReactElement, ReactNode } from "react";
import { APPS, OS_PROFILES, findAppMeta, localAppMeta } from "../flipper/data";
import type { AppId } from "../flipper/types";
import {
  LAB_BANDS,
  LAB_CHANNELS,
  addLabAp,
  clearLab,
  getLabAps,
  labSignal,
  removeLabAp,
  resetLab,
  signalDbm,
  subscribeLab,
  updateLabAp,
} from "../flipper/networkLab";
import type { LabAp, LabApInput, LabBand, LabSecurity } from "../flipper/networkLab";
import {
  APPS_DIR,
  HOME_DIR,
  README_TEXT,
  baseName,
  createFolder,
  createTextFile,
  deleteEntry,
  entryDetail,
  fileTypeLabel,
  formatBytes,
  getVfsSnapshot,
  installAppFiles,
  listDir,
  localAppList,
  parentDir,
  removeLocalApp,
  renameEntry,
  resolveVfsPath,
  subscribeVfs,
  uploadFilesToDir,
  writeTextFile,
} from "../flipper/vfs";
import type { LocalAppInfo, VfsEntry, VfsSnapshot } from "../flipper/vfs";
import "../external.css";
import "../desktop-extra.css";

export type WindowId =
  | "files"
  | "terminal"
  | "browser"
  | "video"
  | "software"
  | "netlab"
  | "monitor"
  | "notes"
  | "settings";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type SnapSide = "left" | "right";

interface WindowState extends Rect {
  open: boolean;
  minimized: boolean;
  z: number;
  maximized: boolean;
  /** Floating geometry to restore from a snap or maximize. */
  prev?: Rect;
  /** Current half-screen snap while not maximized. */
  snap?: SnapSide | null;
  /** Snap state to restore when leaving maximize. */
  prevSnapped?: SnapSide | null;
}

interface DeskNotification {
  id: number;
  text: string;
  time: string;
  kind: "info" | "ok" | "warn";
  read: boolean;
}

interface NotesDoc {
  path: string | null;
  name: string;
  content: string;
}

function useVfs(): VfsSnapshot {
  return useSyncExternalStore(subscribeVfs, getVfsSnapshot, getVfsSnapshot);
}

function useLabAps(): LabAp[] {
  return useSyncExternalStore(subscribeLab, getLabAps, getLabAps);
}

type DeskOverlay = "calendar" | "notifications" | "overview" | "search" | "help";

type GlyphId = WindowId | "home" | "trash" | "readme" | "search" | "bell" | "overview" | "help";

const SCREEN_W = 480;
const SCREEN_H = 300;
const TOP_H = 20;
const DOCK_H = 30;
const WORK_Y = TOP_H;
const WORK_H = SCREEN_H - TOP_H - DOCK_H;

const INITIAL_WINDOWS: Record<WindowId, WindowState> = {
  files: { x: 46, y: 28, w: 304, h: 206, open: false, minimized: false, z: 1, maximized: false },
  terminal: { x: 4, y: 28, w: 250, h: 210, open: true, minimized: false, z: 9, maximized: false },
  browser: { x: 86, y: 30, w: 322, h: 206, open: false, minimized: false, z: 3, maximized: false },
  monitor: { x: 258, y: 22, w: 218, h: 172, open: true, minimized: false, z: 8, maximized: false },
  notes: { x: 128, y: 38, w: 288, h: 200, open: false, minimized: false, z: 5, maximized: false },
  settings: { x: 150, y: 46, w: 256, h: 196, open: false, minimized: false, z: 6, maximized: false },
  video: { x: 116, y: 28, w: 300, h: 222, open: false, minimized: false, z: 7, maximized: false },
  software: { x: 92, y: 26, w: 330, h: 228, open: false, minimized: false, z: 8, maximized: false },
  netlab: { x: 84, y: 24, w: 330, h: 228, open: false, minimized: false, z: 7, maximized: false },
};

const WINDOW_TITLES: Record<WindowId, string> = {
  files: "Files — /home/lab",
  terminal: "Terminal — handheld",
  browser: "Chromium — handheld.local",
  video: "MPV — Video Player",
  software: "Software — App Manager",
  netlab: "Network Lab — Virtual Wi-Fi",
  monitor: "System Monitor",
  notes: "Notes",
  settings: "Desktop Settings",
};

type TerminalKind = "cmd" | "out" | "ok" | "warn" | "log";

interface TermLine {
  text: string;
  kind: TerminalKind;
}

const TERMINAL_SESSION: TermLine[] = [
  { text: "lab@handheld:~$ sudo apt update && sudo apt full-upgrade -y", kind: "cmd" },
  { text: "Get:79 http://security.debian.org/debian-security trixie-security/main arm64 libc6 2.41-12+deb13u1 [2,742 kB]", kind: "log" },
  { text: "Get:80 http://security.debian.org/debian-security trixie-security/main arm64 openssl 3.5.1-1+deb13u2 [1,024 kB]", kind: "log" },
  { text: "Get:81 http://deb.debian.org/debian trixie/main arm64 libssl3t64 3.5.1-1+deb13u2 [2,318 kB]", kind: "log" },
  { text: "Get:82 http://security.debian.org/debian-security trixie-security/main arm64 curl 8.14.1-2+deb13u2 [452 kB]", kind: "log" },
  { text: "Get:83 http://deb.debian.org/debian trixie/main arm64 python3 3.13.5-1 [612 kB]", kind: "log" },
  { text: "Get:84 http://security.debian.org/debian-security trixie-security/main arm64 linux-image-7.0.0-handheld 7.0.0-1 [71.8 MB]", kind: "log" },
  { text: "Fetched 78.9 MB in 9s (8,766 kB/s)", kind: "out" },
  { text: "Handheld OS 0.1 · RK3576 · aarch64", kind: "out" },
  { text: "OpenUI shell (simulation). Type 'help' for commands.", kind: "out" },
];

const NEOFETCH = [
  "      /\\        lab@handheld",
  "     /  \\       OS: Handheld OS 0.1 (Debian 13 base)",
  "    / /\\ \\      Host: Handheld One (RK3576 + RP2350B)",
  "   / ____ \\     Profile: Desktop Mode",
  "  /_/    \\_\\    Display: 16:10 via USB-C DP Alt",
  "                Kernel: Linux 7.0.0-handheld (mainline)",
  `                Apps: ${APPS.length} installed / 0 closed-source`,
  "                Profiles: 6 in boot menu · Btrfs snapshots",
  "                GPU: Mali-G52 MC3 · NPU: 6 TOPS INT8",
  "                Battery: 87% / 8.42 V",
];

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function isoWeekNumber(value: Date): number {
  const date = new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function shortWindowTitle(id: WindowId): string {
  return WINDOW_TITLES[id].split(" — ")[0];
}

function DeskGlyph({ id, size = 15 }: { id: GlyphId; size?: number }): ReactElement {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };
  if (id === "files" || id === "home") {
    return (
      <svg {...common}>
        <path d="M1.8 4.2h4.2l1.4 1.6h6.8v6.4H1.8z" />
        <path d="M1.8 6.6h12.4" />
      </svg>
    );
  }
  if (id === "trash") {
    return (
      <svg {...common}>
        <path d="M3.2 4.8h9.6l-.8 8.2H4z" />
        <path d="M2.4 4.8h11.2M6 4.8V3.2h4v1.6M6.4 7.4v3.4M9.6 7.4v3.4" />
      </svg>
    );
  }
  if (id === "readme") {
    return (
      <svg {...common}>
        <path d="M4 1.8h5.4L12.4 5v9.2H4z" />
        <path d="M9.2 1.8V5h3.2M6 7.4h4.4M6 9.6h4.4M6 11.8h3" />
      </svg>
    );
  }
  if (id === "terminal") {
    return (
      <svg {...common}>
        <rect x="1.6" y="2.6" width="12.8" height="10.8" rx="1.4" />
        <path d="M4.2 6.2l2.2 2-2.2 2M7.6 10.4h4" />
      </svg>
    );
  }
  if (id === "browser") {
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="6.2" />
        <path d="M1.8 8h12.4M8 1.8c2 1.8 2 10.4 0 12.4M8 1.8c-2 1.8-2 10.4 0 12.4" />
      </svg>
    );
  }
  if (id === "monitor") {
    return (
      <svg {...common}>
        <rect x="1.6" y="2.4" width="12.8" height="8.8" rx="1" />
        <path d="M5.6 13.6h4.8M8 11.2v2.4M3.6 8.6l1.8-2.2 1.8 1.4 2.4-3 1.6 1.8 1.2-0.8" />
      </svg>
    );
  }
  if (id === "notes") {
    return (
      <svg {...common}>
        <path d="M3 2.2h10v11.6H3z" />
        <path d="M5.2 5.2h5.6M5.2 7.6h5.6M5.2 10h3.6" />
      </svg>
    );
  }
  if (id === "software") {
    return (
      <svg {...common}>
        <rect x="2" y="2" width="5" height="5" rx="0.8" />
        <rect x="9" y="2" width="5" height="5" rx="0.8" />
        <rect x="2" y="9" width="5" height="5" rx="0.8" />
        <path d="M11.5 9.2v4.6M9.2 11.5h4.6" />
      </svg>
    );
  }
  if (id === "video") {
    return (
      <svg {...common}>
        <rect x="1.6" y="3" width="12.8" height="10" rx="1.4" />
        <path d="M6.6 5.7l4.2 2.3-4.2 2.3z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === "netlab") {
    return (
      <svg {...common}>
        <path d="M2.2 6.2a8.2 8.2 0 0 1 11.6 0M4.2 8.6a5.2 5.2 0 0 1 7.6 0M6.3 11a2.4 2.4 0 0 1 3.4 0" />
        <circle cx="8" cy="13" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === "search") {
    return (
      <svg {...common}>
        <circle cx="7" cy="7" r="4.3" />
        <path d="M10.3 10.3l3 3" />
      </svg>
    );
  }
  if (id === "bell") {
    return (
      <svg {...common}>
        <path d="M3.4 11.4h9.2l-1.1-1.7V7a3.5 3.5 0 0 0-7 0v2.7z" />
        <path d="M6.5 12.6a1.6 1.6 0 0 0 3 0M8 2.2v1.2" />
      </svg>
    );
  }
  if (id === "overview") {
    return (
      <svg {...common}>
        <rect x="2" y="2.4" width="5.2" height="4.6" rx="0.6" />
        <rect x="8.8" y="2.4" width="5.2" height="4.6" rx="0.6" />
        <rect x="2" y="9" width="5.2" height="4.6" rx="0.6" />
        <rect x="8.8" y="9" width="5.2" height="4.6" rx="0.6" />
      </svg>
    );
  }
  if (id === "help") {
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="6.2" />
        <path d="M6.1 6.2a2 2 0 1 1 3.1 1.7c-.8.5-1.2.9-1.2 1.8M8 11.7v.2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="2.2" />
      <path d="M8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M12.4 3.6l-1.3 1.3M4.9 11.1l-1.3 1.3" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

function FilesApp({
  onOpenText,
  onOpenAppFile,
  onNotify,
}: {
  onOpenText: (name: string, content: string, path?: string) => void;
  onOpenAppFile: (id: AppId) => void;
  onNotify: (text: string, kind?: DeskNotification["kind"]) => void;
}): ReactElement {
  const snapshot = useVfs();
  const [path, setPath] = useState(HOME_DIR);
  const [selected, setSelected] = useState(0);
  const [prompt, setPrompt] = useState<{ mode: "file" | "folder" | "rename"; value: string; error?: string } | null>(null);
  const [confirm, setConfirm] = useState<VfsEntry | null>(null);
  const [notice, setNotice] = useState<{ text: string; kind: "ok" | "warn" | "info" } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const safePath = snapshot.entries[path]?.kind === "folder" ? path : HOME_DIR;
  const entries = listDir(snapshot, safePath);
  const clamped = Math.min(selected, Math.max(0, entries.length - 1));
  const entry = entries[clamped];
  const places = [
    HOME_DIR,
    ...listDir(snapshot, HOME_DIR)
      .filter((item) => item.kind === "folder")
      .map((item) => item.path),
  ];
  const displayPath = safePath === HOME_DIR ? "~" : safePath.replace(HOME_DIR, "~");

  useEffect(() => {
    if (path !== safePath) setPath(safePath);
  }, [path, safePath]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [notice]);

  const go = (next: string) => {
    setPath(next);
    setSelected(0);
    setPrompt(null);
  };

  const report = (text: string, kind: "ok" | "warn" | "info" = "info") => {
    setNotice({ text, kind });
  };

  const selectPath = (target: string) => {
    const index = listDir(getVfsSnapshot(), safePath).findIndex((item) => item.path === target);
    if (index >= 0) setSelected(index);
  };

  const openEntry = (item: VfsEntry | undefined) => {
    if (!item) return;
    if (item.kind === "folder") {
      go(item.path);
      return;
    }
    if (item.app) {
      onOpenAppFile(item.app.id);
      onNotify(`Local app: ${item.app.name}`, "info");
      return;
    }
    if (item.content !== undefined) {
      onOpenText(item.name, item.content, item.path);
      return;
    }
    report(`${item.name} is binary - no text preview.`, "warn");
  };

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const target = safePath;
    const result = await uploadFilesToDir(target, files);
    if (result.added.length > 0) {
      const names = result.added.map((item) => item.name).join(", ");
      report(`Uploaded ${names} to ${target === HOME_DIR ? "~" : target.replace(HOME_DIR, "~")}`, "ok");
      onNotify(
        `Uploaded ${result.added.length} file${result.added.length === 1 ? "" : "s"} to ${target === HOME_DIR ? "~" : target.replace(HOME_DIR, "~")}`,
        "ok",
      );
    }
    if (result.errors.length > 0) {
      report(result.errors.join(" "), "warn");
      onNotify(result.errors[0], "warn");
    }
  };

  const submitPrompt = () => {
    if (!prompt) return;
    const value = prompt.value.trim();
    if (prompt.mode === "file") {
      const result = createTextFile(safePath, value, "");
      if (!result.ok) {
        setPrompt({ ...prompt, error: result.error });
        return;
      }
      report(`Created ${value}`, "ok");
      onNotify(`Created ${value}`, "ok");
      if (result.path) selectPath(result.path);
    } else if (prompt.mode === "folder") {
      const result = createFolder(safePath, value);
      if (!result.ok) {
        setPrompt({ ...prompt, error: result.error });
        return;
      }
      report(`Created folder ${value}`, "ok");
      onNotify(`Created folder ${value}`, "ok");
      if (result.path) selectPath(result.path);
    } else if (entry) {
      const result = renameEntry(entry.path, value);
      if (!result.ok) {
        setPrompt({ ...prompt, error: result.error });
        return;
      }
      report(`Renamed to ${value}`, "ok");
      onNotify(`Renamed to ${value}`, "ok");
      if (result.path) selectPath(result.path);
    }
    setPrompt(null);
  };

  const confirmDelete = () => {
    if (!confirm) return;
    const result = deleteEntry(confirm.path);
    if (!result.ok) {
      report(result.error ?? "Delete failed.", "warn");
    } else {
      report(`Deleted ${confirm.name}`, "info");
      onNotify(`Deleted ${confirm.name}`, "info");
    }
    setConfirm(null);
  };

  return (
    <div
      className={`files${dragOver ? " is-dragover" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setDragOver(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        void handleFiles(Array.from(event.dataTransfer.files));
      }}
    >
      <div className="files__places">
        <span className="files__label">PLACES</span>
        {places.map((place) => (
          <button
            key={place}
            type="button"
            className={place === safePath ? "is-active" : undefined}
            onClick={() => go(place)}
          >
            {place === HOME_DIR ? "Home" : baseName(place)}
          </button>
        ))}
        <span className="files__hint">Browser store</span>
      </div>
      <div className="files__main">
        <div className="files__toolbar">
          <button type="button" disabled={safePath === HOME_DIR} onClick={() => go(parentDir(safePath))} aria-label="Up one folder">
            ‹
          </button>
          <span className="files__path" title={safePath}>
            {displayPath}
          </span>
          <button type="button" disabled={!entry} onClick={() => openEntry(entry)}>
            Open
          </button>
        </div>
        <div className="files__actions">
          <button type="button" onClick={() => setPrompt({ mode: "file", value: "" })}>
            + File
          </button>
          <button type="button" onClick={() => setPrompt({ mode: "folder", value: "" })}>
            + Folder
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            Upload
          </button>
          <button type="button" disabled={!entry} onClick={() => entry && setPrompt({ mode: "rename", value: entry.name })}>
            Rename
          </button>
          <button
            type="button"
            disabled={!entry || entry.path === APPS_DIR || entry.path === HOME_DIR}
            onClick={() => entry && setConfirm(entry)}
          >
            Delete
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="files__fileinput"
            aria-label="Upload files"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              void handleFiles(files);
            }}
          />
        </div>
        {prompt && (
          <form
            className="files__prompt"
            onSubmit={(event) => {
              event.preventDefault();
              submitPrompt();
            }}
          >
            <span>{prompt.mode === "file" ? "New file" : prompt.mode === "folder" ? "New folder" : "Rename"}</span>
            <input
              autoFocus
              value={prompt.value}
              spellCheck={false}
              placeholder={prompt.mode === "folder" ? "Folder name" : "File name (e.g. notes.txt)"}
              aria-label={prompt.mode === "file" ? "New file name" : prompt.mode === "folder" ? "New folder name" : "New name"}
              onChange={(event) => setPrompt({ ...prompt, value: event.target.value, error: undefined })}
            />
            <button type="submit">{prompt.mode === "rename" ? "Rename" : "Create"}</button>
            <button type="button" onClick={() => setPrompt(null)}>
              Cancel
            </button>
            {prompt.error && <em className="files__error">{prompt.error}</em>}
          </form>
        )}
        {confirm && (
          <div className="files__confirm" role="alertdialog" aria-label={`Delete ${confirm.name}`}>
            <span>
              Delete <strong>{confirm.name}</strong>
              {confirm.kind === "folder" ? " and its contents" : ""}?
            </span>
            <button type="button" className="bpage__btn" onClick={confirmDelete}>
              Delete
            </button>
            <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => setConfirm(null)}>
              Cancel
            </button>
          </div>
        )}
        {notice && <p className={`files__notice files__notice--${notice.kind}`}>{notice.text}</p>}
        <div className="files__list" role="listbox" aria-label={`Files in ${displayPath}`}>
          {entries.length === 0 ? (
            <p className="files__empty">Empty folder. Create a file or drop files here to upload.</p>
          ) : (
            entries.map((item, index) => (
              <button
                key={item.path}
                type="button"
                role="option"
                aria-selected={index === clamped}
                className={`files__row${index === clamped ? " is-selected" : ""}${item.app ? " is-app" : ""}`}
                onClick={() => setSelected(index)}
                onDoubleClick={() => openEntry(item)}
              >
                <span className={`files__icon files__icon--${item.app ? "app" : item.kind}`}>
                  {item.kind === "folder" ? "▸" : item.app ? "◆" : "·"}
                </span>
                <span className="files__name">{item.name}</span>
                <span className="files__meta">
                  {item.kind === "folder" ? `${listDir(snapshot, item.path).length} items` : fileTypeLabel(item)}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="files__preview">
          {entry ? (
            <>
              <strong>{entry.name}</strong>
              <span>
                {entryDetail(entry)}
                {entry.app ? ` · SHA ${entry.app.sha256.slice(0, 12)}…` : ""}
              </span>
              <p>
                {entry.kind === "folder"
                  ? `${listDir(snapshot, entry.path).length} items - double-click to open.`
                  : entry.app
                    ? "Local app in ~/Apps - manage it in Software > Local Apps. ARM64 apps run on Flipper One."
                    : entry.content !== undefined
                      ? entry.content.split("\n")[0] || "(empty file)"
                      : "Binary file - no text preview."}
              </p>
            </>
          ) : (
            <span>Empty folder</span>
          )}
        </div>
        {dragOver && <div className="files__drop">Drop files to upload to {displayPath}</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Terminal
// ---------------------------------------------------------------------------

function wrapList(items: string[], width = 66): string[] {
  const lines: string[] = [];
  let line = "";
  for (const item of items) {
    const next = line ? `${line}, ${item}` : item;
    if (next.length > width) {
      if (line) lines.push(`  ${line}`);
      line = item;
    } else {
      line = next;
    }
  }
  if (line) lines.push(`  ${line}`);
  return lines;
}

function profileLines(): TermLine[] {
  return [
    { text: `${OS_PROFILES.length} OS profiles in boot menu:`, kind: "ok" },
    ...OS_PROFILES.map((profile, index) => ({
      text: `  ${String(index + 1).padStart(2, "0")} ${profile.name} [${profile.tag}] — ${profile.detail}`,
      kind: "out" as const,
    })),
    { text: "Default: Normal · snapshots are read-only and not bootable.", kind: "out" },
  ];
}

function runTerminalCommand(
  raw: string,
  openWindow: (id: WindowId) => void,
  setNotesDoc: (doc: NotesDoc) => void,
  clear: () => void,
  extras: { history: string[]; setTheme: (name: string) => boolean },
): TermLine[] {
  const input = raw.trim();
  if (!input) return [];
  const [cmd, ...args] = input.split(/\s+/);
  const lower = cmd.toLowerCase();
  const arg = args.join(" ");
  if (lower === "clear") {
    clear();
    return [];
  }
  if (lower === "help") {
    return [
      { text: "Available commands:", kind: "ok" },
      { text: "  ls [dir] · pwd · cat <file> · mkdir <dir> · touch <file> · rm <file>", kind: "out" },
      { text: "  whoami · uname -a · neofetch · ip a · usb", kind: "out" },
      { text: "  uptime · free -h · df -h · history", kind: "out" },
      { text: "  theme <original|dusk|plain> · open <app>", kind: "out" },
      { text: "  handheld-os · profiles · btrfs-show-space · power", kind: "out" },
      { text: "  openui · openui apps · openui profiles · apps", kind: "out" },
      { text: "  5g · modem · sdr · fpv scan · wifi scan", kind: "out" },
      { text: "  open <files|terminal|browser|video|software|netlab|monitor|notes|settings>", kind: "out" },
      { text: "  handheld web · reboot", kind: "out" },
    ];
  }
  if (lower === "uptime") {
    return [
      { text: " 15:42:07 up 3:42,  1 user,  load average: 0.42, 0.31, 0.28", kind: "ok" },
      { text: "Session: Desktop Mode · USB-C DP Alt · simulated uptime", kind: "out" },
    ];
  }
  if (lower === "free") {
    return [
      { text: "               total        used        free      shared  buff/cache   available", kind: "out" },
      { text: "Mem:           7.6Gi       2.1Gi       4.6Gi        84Mi       1.2Gi       5.2Gi", kind: "out" },
      { text: "Swap:          2.0Gi          0B       2.0Gi", kind: "out" },
      { text: "Mock memory table for the simulation.", kind: "ok" },
    ];
  }
  if (lower === "df") {
    return [
      { text: "Filesystem      Size  Used Avail Use% Mounted on", kind: "out" },
      { text: "/dev/root        64G   34G   24G  59% /", kind: "out" },
      { text: "tmpfs           3.8G   12M  3.8G   1% /run", kind: "out" },
      { text: "/dev/mmcblk0p1  119G  4.1G  115G   4% /media/sd", kind: "out" },
      { text: "/dev/nvme0n1p1  931G  118G  813G  13% /mnt/nvme", kind: "out" },
    ];
  }
  if (lower === "history") {
    if (extras.history.length === 0) return [{ text: "No command history yet.", kind: "out" }];
    return [
      { text: "Command history (this session):", kind: "ok" },
      ...extras.history.slice(-12).map((entry, index) => ({
        text: `${String(Math.max(1, extras.history.length - Math.min(12, extras.history.length) + index + 1)).padStart(3, " ")}  ${entry}`,
        kind: "out" as const,
      })),
    ];
  }
  if (lower === "theme") {
    const name = arg.trim().toLowerCase();
    if (!name) return [{ text: "usage: theme <original|dusk|plain>", kind: "warn" }];
    if (extras.setTheme(name)) {
      return [{ text: `Desktop wallpaper set to ${name}.`, kind: "ok" }];
    }
    return [{ text: `theme: unknown wallpaper '${arg}' (use original, dusk or plain)`, kind: "warn" }];
  }
  if (lower === "ls") {
    const snapshot = getVfsSnapshot();
    const target = resolveVfsPath(arg);
    const node = snapshot.entries[target];
    if (!node) return [{ text: `ls: ${arg || target}: No such file or directory`, kind: "warn" }];
    if (node.kind === "file") return [{ text: node.name, kind: "ok" }];
    const entries = listDir(snapshot, target);
    if (entries.length === 0) return [{ text: "(empty folder)", kind: "out" }];
    const names = entries.map((item) => (item.kind === "folder" ? `${item.name}/` : item.name));
    return wrapList(names).map((text) => ({ text, kind: "ok" as const }));
  }
  if (lower === "pwd") return [{ text: HOME_DIR, kind: "ok" }];
  if (lower === "whoami") return [{ text: "lab", kind: "ok" }];
  if (lower === "date") return [{ text: new Date().toString(), kind: "ok" }];
  if (lower === "echo") return [{ text: arg, kind: "ok" }];
  if (lower === "uname") {
    return [{ text: "Linux handheld 7.0.0-handheld #1 SMP aarch64 GNU/Linux", kind: "ok" }];
  }
  if (lower === "neofetch") return NEOFETCH.map((text) => ({ text, kind: "ok" as const }));
  if (lower === "cat") {
    if (!arg) return [{ text: "usage: cat <file>", kind: "warn" }];
    const snapshot = getVfsSnapshot();
    const entry = snapshot.entries[resolveVfsPath(arg)];
    if (!entry || entry.kind !== "file") return [{ text: `cat: ${arg}: No such file`, kind: "warn" }];
    if (entry.content === undefined) return [{ text: `cat: ${arg}: binary file`, kind: "warn" }];
    return entry.content.split("\n").map((text) => ({ text, kind: "out" as const }));
  }
  if (lower === "mkdir") {
    if (!arg) return [{ text: "usage: mkdir <dir>", kind: "warn" }];
    const target = resolveVfsPath(arg);
    const result = createFolder(parentDir(target), baseName(target));
    if (!result.ok) return [{ text: `mkdir: ${result.error}`, kind: "warn" }];
    return [{ text: `created ${target.replace(HOME_DIR, "~")}`, kind: "ok" }];
  }
  if (lower === "touch") {
    if (!arg) return [{ text: "usage: touch <file>", kind: "warn" }];
    const target = resolveVfsPath(arg);
    if (getVfsSnapshot().entries[target]) return [{ text: `touched ${arg}`, kind: "ok" }];
    const result = createTextFile(parentDir(target), baseName(target), "");
    if (!result.ok) return [{ text: `touch: ${result.error}`, kind: "warn" }];
    return [{ text: `created ${target.replace(HOME_DIR, "~")}`, kind: "ok" }];
  }
  if (lower === "rm") {
    if (!arg) return [{ text: "usage: rm <file|dir>", kind: "warn" }];
    const target = resolveVfsPath(arg);
    const result = deleteEntry(target);
    if (!result.ok) return [{ text: `rm: ${result.error}`, kind: "warn" }];
    return [{ text: `removed ${target.replace(HOME_DIR, "~")}`, kind: "ok" }];
  }
  if (lower === "ip" && (args[0] === "a" || args[0] === "addr")) {
    return [
      { text: "1: lo: <LOOPBACK,UP> mtu 65536", kind: "out" },
      { text: "    inet 127.0.0.1/8 scope host lo", kind: "out" },
      { text: "2: usb0: <BROADCAST,UP> mtu 1500", kind: "out" },
      { text: "    inet 10.42.0.1/24 scope global usb0", kind: "ok" },
      { text: "3: wlan0: <BROADCAST,UP> mtu 1500", kind: "out" },
      { text: "    inet 192.168.1.110/24 brd 192.168.1.255", kind: "ok" },
    ];
  }
  if (lower === "openui" && args.length === 0) {
    const localCount = localAppList(getVfsSnapshot()).length;
    return [
      { text: "OpenUI 0.1 — panel UI, app manager and system control", kind: "ok" },
      { text: "Web UI: http://192.168.1.110:8899 (simulated)", kind: "out" },
      { text: `Profile: Desktop Mode · ${APPS.length + localCount} apps (${localCount} local) · 6 OS profiles`, kind: "out" },
      { text: "Use 'openui apps', 'openui profiles' or 'ls Apps'.", kind: "out" },
    ];
  }
  if ((lower === "openui" && args[0] === "apps") || lower === "apps") {
    const localNames = localAppList(getVfsSnapshot()).map((app) => app.name);
    return [
      { text: `${APPS.length + localNames.length} apps installed (${localNames.length} local from ~/Apps):`, kind: "ok" },
      ...wrapList([...APPS.map((app) => app.name), ...localNames]).map((text) => ({ text, kind: "out" as const })),
    ];
  }
  if ((lower === "openui" && args[0] === "profiles") || lower === "profiles") return profileLines();
  if (lower === "handheld-os" || (lower === "handheld" && args[0] === "os")) {
    return [
      { text: "Handheld OS 0.1 — Debian 13 base + profile layer", kind: "ok" },
      { text: "Host: Handheld One · RK3576 (4x A72 + 4x A53) + RP2350B", kind: "out" },
      { text: "Kernel: Linux 7.0.0-handheld (mainline) · BSP 6.1 fallback", kind: "out" },
      { text: "Boot: U-Boot -> kexec -> Linux · ~9.5 s to desktop", kind: "out" },
      { text: "Root: Btrfs profiles · shared /home /var/log /var/cache /boot", kind: "out" },
      { text: "Recovery: LU3 128 MiB RAM image · Installer: dry-run by default", kind: "out" },
      { text: "Storage: 34.2 / 64 GB used · microSD UHS-I ready", kind: "out" },
      { text: "Update channel: release · A/B U-Boot slots healthy", kind: "out" },
    ];
  }
  if (lower === "btrfs-show-space" || (lower === "btrfs" && args[0] === "show-space")) {
    return [
      { text: "== filesystem ==   (simulated)", kind: "ok" },
      { text: "Device size: 59.50GiB · Used: 2.42GiB · Free: 56.86GiB", kind: "out" },
      { text: "Data ratio: 1.00 · Metadata ratio: 2.00", kind: "out" },
      { text: "NAME                          UNIQUE   REFERENCED", kind: "out" },
      { text: "@snapshots/@Desktop_2026-07-14      0.0B    2.0GiB", kind: "out" },
      { text: "@Normal                       4.0KiB    1.4GiB", kind: "out" },
      { text: "@Desktop                     12.0KiB    2.0GiB  <- booted", kind: "ok" },
      { text: "@Desktop_stock               76.0KiB    2.0GiB", kind: "out" },
      { text: "@Router                         0.0B    1.4GiB", kind: "out" },
      { text: "@TV-Media-Box                   0.0B    2.0GiB", kind: "out" },
      { text: "@No-Graphics                    0.0B    1.4GiB", kind: "out" },
      { text: "@Minimal                        0.0B    1.4GiB", kind: "out" },
    ];
  }
  if (lower === "5g" || lower === "modem" || (lower === "openui" && args[0] === "5g")) {
    return [
      { text: "5G Modem · Quectel RM520N-GL (M.2 Key-B)", kind: "ok" },
      { text: "Carrier: Handheld SIM · Network: 5G SA · band n78", kind: "out" },
      { text: "RSRP: -88 dBm · RSRQ: -11 dB · SINR: 18 dB", kind: "out" },
      { text: "Antenna: auto (4x SMA) · SIM: physical SIM", kind: "out" },
      { text: "Data: on · APN: internet.lab · FW: RM520NGL", kind: "out" },
      { text: "Manage in Apps -> 5G Modem (ModemManager over D-Bus).", kind: "out" },
    ];
  }
  if (lower === "sdr") {
    return [
      { text: "BirriaSDR · MT7921 receive-only SDR (simulated)", kind: "ok" },
      { text: "Tuning: 2.156–2.610 GHz and 4.5–6.2 GHz · 14-bit I/Q", kind: "out" },
      { text: "Sample rates: 10 / 20 / 40 / 80 MSps · 1 RX chain", kind: "out" },
      { text: "Wi-Fi/BT unavailable while the chip is in SDR mode.", kind: "out" },
      { text: "Apps: FPV Receiver (5.8 GHz analog) · Radio Detector", kind: "out" },
      { text: "Try 'fpv scan' or open Apps -> Radio Detector.", kind: "out" },
    ];
  }
  if (lower === "power" || lower === "power-meter" || lower === "powermeter") {
    return [
      { text: "Power Meter · battery 24 Wh · 87% · 8.42 V", kind: "ok" },
      { text: "Draw: 3.9 W · charger input: USB-C1 PD 60 W", kind: "out" },
      { text: "Idle Linux 0.96 W (~24 h) · Wi-Fi browse 2.5 W (~9.6 h)", kind: "out" },
      { text: "Wired server 1.5 W (~16 h) · Wi-Fi router 4.5 W (~5.3 h)", kind: "out" },
      { text: "Rails: BQ25792 charger · BQ28Z620 gauge · INA219 total", kind: "out" },
      { text: "Outputs: USB-C1 36 W · USB-C2/A 15 W · GPIO 25 W · M.2 13 W", kind: "out" },
    ];
  }
  if (lower === "usb" || lower === "lsusb") {
    return [
      { text: "Bus 001 Device 001: 1d6b:0002 Linux 6.0 root hub", kind: "out" },
      { text: "Bus 001 Device 002: 1d6b:0003 USB 3.1 5 Gbps hub", kind: "out" },
      { text: "Bus 001 Device 003: 2e8a:000c RP2350 debug probe (CMSIS-DAP)", kind: "out" },
      { text: "Bus 001 Device 004: 2c7c:0801 Quectel RM520N-GL 5G modem", kind: "ok" },
      { text: "Bus 002 Device 001: 0781:5583 USB 3.1 storage (64 GB)", kind: "out" },
    ];
  }
  if (lower === "fpv" && args[0] === "scan") {
    return [
      { text: "Scanning 5.8 GHz · bands A/B/E/F/R/L · 48 channels...", kind: "out" },
      { text: "R1  5658 MHz  -44 dBm  SNR 31  RACER 01      PAL 25 fps", kind: "ok" },
      { text: "F4  5800 MHz  -58 dBm  SNR 23  FREESTYLE 02  NTSC 30 fps", kind: "ok" },
      { text: "E2  5665 MHz  -71 dBm  SNR 14  TINY WHOOP    NTSC 30 fps", kind: "ok" },
      { text: "R7  5880 MHz  -65 dBm  SNR 18  DRONE CAM 07  PAL 25 fps", kind: "ok" },
      { text: "4 carriers found. Stream would be at rtsp://192.168.1.110:8080/fpv (simulation).", kind: "out" },
    ];
  }
  if (lower === "wifi" && args[0] === "scan") {
    const networks = getLabAps();
    if (networks.length === 0) {
      return [{ text: "wifi scan: no networks - add virtual APs in Desktop > Network Lab", kind: "warn" }];
    }
    const rows = networks.map((ap) => {
      const signal = labSignal(ap, 1);
      const ssid = ap.ssid.length > 16 ? `${ap.ssid.slice(0, 15)}~` : ap.ssid.padEnd(16);
      return {
        text: `${ssid} ${String(ap.channel).padStart(3)}   ${String(signalDbm(signal)).padStart(4)} dBm  ${ap.security}`,
        kind: ap.security === "OPEN" ? ("warn" as const) : ("ok" as const),
      };
    });
    return [
      { text: "SSID             CH   SIGNAL   SECURITY", kind: "out" },
      ...rows,
      { text: "Virtual lab only - the browser does not scan real Wi-Fi.", kind: "out" },
    ];
  }
  if (lower === "open") {
    const requested = arg.toLowerCase();
    const aliases: Record<string, WindowId> = {
      files: "files",
      terminal: "terminal",
      browser: "browser",
      video: "video",
      mpv: "video",
      software: "software",
      apps: "software",
      appmanager: "software",
      netlab: "netlab",
      lab: "netlab",
      "network-lab": "netlab",
      monitor: "monitor",
      notes: "notes",
      settings: "settings",
    };
    const target = aliases[requested];
    if (target) {
      openWindow(target);
      return [{ text: `Opening ${target}...`, kind: "ok" }];
    }
    return [{ text: `open: unknown app '${arg}'`, kind: "warn" }];
  }
  if (lower === "reboot") {
    return [{ text: "Use the power key on the device to reboot through the boot menu.", kind: "warn" }];
  }
  if (lower === "handheld" && args[0] === "web") {
    setNotesDoc({ path: `${HOME_DIR}/README.txt`, name: "README.txt", content: README_TEXT });
    openWindow("notes");
    return [{ text: "Opening README.txt in Notes.", kind: "ok" }];
  }
  return [{ text: `openui: command not found: ${cmd} (try 'help')`, kind: "warn" }];
}

function TerminalApp({
  openWindow,
  setNotesDoc,
  onNotify,
  setTheme,
}: {
  openWindow: (id: WindowId) => void;
  setNotesDoc: (doc: NotesDoc) => void;
  onNotify: (text: string, kind?: DeskNotification["kind"]) => void;
  setTheme: (name: string) => boolean;
}): ReactElement {
  const [lines, setLines] = useState<TermLine[]>(TERMINAL_SESSION);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIndex, setHistIndex] = useState(-1);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [lines]);

  const submit = () => {
    const raw = value;
    const cleared = { current: false };
    const output = runTerminalCommand(
      raw,
      openWindow,
      setNotesDoc,
      () => {
        cleared.current = true;
      },
      { history, setTheme },
    );
    if (cleared.current) {
      setLines([]);
    } else {
      const cmdLine: TermLine = { text: `lab@handheld:~$ ${raw}`, kind: "cmd" };
      setLines((prev) => [...prev, cmdLine, ...output].slice(-160));
    }
    const trimmed = raw.trim();
    if (trimmed) {
      if (trimmed.toLowerCase() !== "clear") onNotify(`Terminal: ${trimmed.slice(0, 42)}`);
      setHistory((prev) => [...prev, raw].slice(-40));
    }
    setHistIndex(-1);
    setValue("");
  };

  return (
    <div
      className="term"
      onClick={() => inputRef.current?.focus()}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp") {
          event.preventDefault();
          if (history.length === 0) return;
          const next = histIndex < 0 ? history.length - 1 : Math.max(0, histIndex - 1);
          setHistIndex(next);
          setValue(history[next] ?? "");
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          if (histIndex < 0) return;
          const next = histIndex + 1;
          if (next >= history.length) {
            setHistIndex(-1);
            setValue("");
          } else {
            setHistIndex(next);
            setValue(history[next] ?? "");
          }
        }
      }}
    >
      <div className="term__head">
        <span className="term__host">handheld@rk3576: ~</span>
        <span className="term__tag">bash · 80×24 · UTF-8</span>
      </div>
      <div className="term__log" ref={logRef}>
        {lines.map((line, index) => (
          <div key={index} className={`term__line term__line--${line.kind}`}>
            {line.text}
          </div>
        ))}
      </div>
      <div className={`term__input-row${focused ? " is-focused" : ""}`}>
        <span>lab@handheld:~$</span>
        <input
          ref={inputRef}
          value={value}
          spellCheck={false}
          autoComplete="off"
          aria-label="Terminal command"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Browser
// ---------------------------------------------------------------------------

type BrowserPage = "home" | "docs" | "router" | "modem" | "sdr" | "fpv";

function browserAddress(page: BrowserPage): string {
  switch (page) {
    case "home":
      return "handheld.local/one";
    case "docs":
      return "handheld.local/one/docs";
    case "router":
      return "192.168.1.1/status";
    case "modem":
      return "handheld.local/one/5g";
    case "sdr":
      return "handheld.local/one/sdr";
    case "fpv":
      return "192.168.1.110:8080/fpv";
  }
}

function BrowserApp(): ReactElement {
  const [page, setPage] = useState<BrowserPage>("home");
  const [address, setAddress] = useState(browserAddress("home"));
  const [history, setHistory] = useState<BrowserPage[]>(["home"]);
  const [histIndex, setHistIndex] = useState(0);
  const [vpnOn, setVpnOn] = useState(true);
  const [simMode, setSimMode] = useState<"SIM" | "eSIM">("SIM");
  const [dataOn, setDataOn] = useState(true);

  const navigate = (next: BrowserPage) => {
    setPage(next);
    setAddress(browserAddress(next));
    if (history[histIndex] !== next) {
      const cut = [...history.slice(0, histIndex + 1), next];
      setHistory(cut);
      setHistIndex(cut.length - 1);
    }
  };
  const step = (dir: -1 | 1) => {
    const nextIndex = clamp(histIndex + dir, 0, history.length - 1);
    if (nextIndex === histIndex) return;
    setHistIndex(nextIndex);
    const next = history[nextIndex];
    setPage(next);
    setAddress(browserAddress(next));
  };
  const submitAddress = () => {
    const lower = address.toLowerCase();
    const next: BrowserPage =
      lower.includes("docs") || lower.includes("help")
        ? "docs"
        : lower.includes("fpv") || lower.includes("8080")
          ? "fpv"
          : lower.includes("router") || lower.includes("192.168.1.1")
            ? "router"
            : lower.includes("5g") || lower.includes("modem")
              ? "modem"
              : lower.includes("sdr") || lower.includes("radio")
                ? "sdr"
                : "home";
    navigate(next);
  };

  return (
    <div className="browser">
      <div className="browser__bar">
        <button type="button" aria-label="Back" disabled={histIndex === 0} onClick={() => step(-1)}>
          ‹
        </button>
        <button type="button" aria-label="Forward" disabled={histIndex >= history.length - 1} onClick={() => step(1)}>
          ›
        </button>
        <button type="button" aria-label="Reload" onClick={() => navigate(page)}>
          ⟳
        </button>
        <input
          className="browser__address"
          value={address}
          spellCheck={false}
          aria-label="Address"
          onChange={(event) => setAddress(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submitAddress();
            }
          }}
        />
        <span className="browser__badge">SIM</span>
      </div>
      <div className="browser__page">
        {page === "home" ? (
          <div className="bpage bpage--home">
            <span className="bpage__kicker">HANDHELD LOCAL / ONE</span>
            <h3>
              One device. <em>Every system.</em>
            </h3>
            <p>
              A handheld Linux computer that becomes a desktop over USB-C, a 4K media box on HDMI and a
              travel router on Wi-Fi.
            </p>
            <div className="bpage__grid">
              <span>RK3576</span>
              <span>{APPS.length} apps</span>
              <span>{OS_PROFILES.length} OS profiles</span>
              <span>4K / 120 Hz</span>
            </div>
            <div className="bpage__actions">
              <button type="button" className="bpage__btn" onClick={() => navigate("docs")}>
                Open docs
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("router")}>
                Router status
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("modem")}>
                5G modem
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("sdr")}>
                SDR lab
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("fpv")}>
                FPV stream
              </button>
            </div>
            <small>Simulated local pages — no real network access.</small>
          </div>
        ) : page === "docs" ? (
          <div className="bpage bpage--docs">
            <button type="button" className="bpage__back" onClick={() => navigate("home")}>
              ‹ handheld.local/one
            </button>
            <h3>Handheld OS docs</h3>
            <div className="bpage__row">
              <strong>Boot profiles · {OS_PROFILES.length}</strong>
              <span>{OS_PROFILES.map((profile) => profile.name).join(" · ")}</span>
            </div>
            <div className="bpage__row">
              <strong>Desktop Mode</strong>
              <span>USB-C DisplayPort Alt Mode, 16:10 monitor, mouse/touch here; handheld stays on its LCD.</span>
            </div>
            <div className="bpage__row">
              <strong>TV Media Box</strong>
              <span>HDMI 2.1 up to 4K 120 Hz, CEC remote, Kodi / Plex / Chromium.</span>
            </div>
            <div className="bpage__row">
              <strong>App catalog · {APPS.length} apps</strong>
              <span>Network, SDR, Media, USB, System, Games, Runtimes, Test Tools and expansion modules.</span>
            </div>
            <div className="bpage__row">
              <strong>Inside this desktop</strong>
              <span>App Manager (Software), MPV video player, Chromium, Files, Terminal, Monitor, Notes, Settings.</span>
            </div>
            <div className="bpage__row">
              <strong>Terminal shortcuts</strong>
              <span>handheld-os · profiles · btrfs-show-space · openui apps · 5g · sdr · power · usb</span>
            </div>
            <div className="bpage__actions">
              <button type="button" className="bpage__btn" onClick={() => navigate("fpv")}>
                View FPV stream
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("router")}>
                Router
              </button>
            </div>
          </div>
        ) : page === "router" ? (
          <div className="bpage bpage--router">
            <button type="button" className="bpage__back" onClick={() => navigate("home")}>
              ‹ handheld.local/one
            </button>
            <h3>
              Router <em>status</em>
            </h3>
            <div className="bpage__row">
              <strong>WAN uplinks · multi-WAN</strong>
              <span>ETH0 · 1 Gb/s (active) · 5G n78 (standby) · Wi-Fi Flipper One (standby)</span>
            </div>
            <div className="bpage__row">
              <strong>Failover &amp; firewall</strong>
              <span>Automatic · metric 10 / 20 / 30 · NAT + IPv6 · adblock on</span>
            </div>
            <div className="bpage__row">
              <strong>WireGuard VPN</strong>
              <span>{vpnOn ? "Leak-proof tunnel up · DNS + IPv6 forced · 10.8.0.2" : "Tunnel down · traffic uses ETH0 directly"}</span>
              <button
                type="button"
                className={`bpage__toggle${vpnOn ? " is-on" : ""}`}
                aria-label="Toggle WireGuard VPN"
                onClick={() => setVpnOn((value) => !value)}
              >
                {vpnOn ? "Disconnect" : "Connect"}
              </button>
            </div>
            <div className="bpage__clients" aria-label="Connected clients">
              <strong>Connected clients · 4</strong>
              <div>
                <span>laptop-01</span>
                <span>192.168.1.42</span>
                <span>ETH1</span>
              </div>
              <div>
                <span>phone-lab</span>
                <span>192.168.1.57</span>
                <span>Wi-Fi 6E</span>
              </div>
              <div>
                <span>smart-cam</span>
                <span>192.168.1.73</span>
                <span>Wi-Fi</span>
              </div>
              <div>
                <span>handheld-desktop</span>
                <span>192.168.1.110</span>
                <span>USB-C</span>
              </div>
            </div>
            <div className="bpage__actions">
              <button type="button" className="bpage__btn" onClick={() => navigate("modem")}>
                5G modem
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("home")}>
                Back to start
              </button>
            </div>
          </div>
        ) : page === "modem" ? (
          <div className="bpage bpage--modem">
            <button type="button" className="bpage__back" onClick={() => navigate("home")}>
              ‹ handheld.local/one
            </button>
            <h3>
              5G <em>modem</em>
            </h3>
            <div className="bpage__row">
              <strong>Quectel RM520N-GL · M.2 Key-B</strong>
              <span>{dataOn ? "5G SA · band n78 · carrier Handheld SIM" : "Radio off · no service"}</span>
            </div>
            <div className="bpage__row">
              <strong>Signal</strong>
              <span>{dataOn ? "RSRP -88 dBm · RSRQ -11 dB · SINR 18 dB" : "RSRP -- · RSRQ -- · SINR --"}</span>
            </div>
            <div className="bpage__row">
              <strong>SIM slot</strong>
              <span>{simMode === "SIM" ? "Physical Nano-SIM active" : "Soldered eSIM profile active"}</span>
              <button
                type="button"
                className={`bpage__toggle${simMode === "eSIM" ? " is-on" : ""}`}
                aria-label="Toggle SIM slot"
                onClick={() => setSimMode((value) => (value === "SIM" ? "eSIM" : "SIM"))}
              >
                Switch to {simMode === "SIM" ? "eSIM" : "SIM"}
              </button>
            </div>
            <div className="bpage__actions">
              <button
                type="button"
                className={`bpage__toggle${dataOn ? " is-on" : ""}`}
                aria-label="Toggle mobile data"
                onClick={() => setDataOn((value) => !value)}
              >
                {dataOn ? "Turn data off" : "Turn data on"}
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("router")}>
                Router
              </button>
            </div>
          </div>
        ) : page === "sdr" ? (
          <div className="bpage bpage--sdr">
            <button type="button" className="bpage__back" onClick={() => navigate("home")}>
              ‹ handheld.local/one
            </button>
            <h3>
              SDR <em>lab</em>
            </h3>
            <div className="bpage__row">
              <strong>BirriaSDR · MT7921 receive-only</strong>
              <span>2.156–2.610 GHz + 4.5–6.2 GHz · 14-bit I/Q · 10–80 MSps · one RX chain</span>
            </div>
            <div className="bpage__row">
              <strong>FPV Receiver</strong>
              <span>5.8 GHz analog video · 48 channels · 4 carriers found · PAL / NTSC</span>
            </div>
            <div className="bpage__row">
              <strong>Radio Detector</strong>
              <span>2.4 GHz and 5.8 GHz survey · cameras, bursts, telemetry and noise floor</span>
            </div>
            <div className="bpage__row">
              <strong>Radio sharing</strong>
              <span>Wi-Fi and Bluetooth are unavailable while the chip is in SDR mode.</span>
            </div>
            <div className="bpage__actions">
              <button type="button" className="bpage__btn" onClick={() => navigate("fpv")}>
                Open FPV stream
              </button>
              <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => navigate("router")}>
                Router
              </button>
            </div>
          </div>
        ) : (
          <div className="bpage bpage--fpv">
            <div className="bfpv">
              <span className="bfpv__live">● LIVE / SIMULATED</span>
              <span className="bfpv__channel">R1 · 5658 MHz · RACER 01</span>
              <div className="bfpv__cross" aria-hidden="true" />
              <span className="bfpv__lock">LOCK -44 dBm / SNR 31 dB / PAL 25 fps</span>
            </div>
            <p>
              Lab Stream is watching the 5.8 GHz receiver at rtsp://192.168.1.110:8080/fpv. The feed
              is a visual simulation on this page.
            </p>
            <div className="bpage__actions">
              <button type="button" className="bpage__btn" onClick={() => navigate("home")}>
                Back to start
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Software / App Manager
// ---------------------------------------------------------------------------

const APP_CATEGORY_ORDER = [
  "Network",
  "SDR",
  "Media",
  "USB",
  "System",
  "Games",
  "Runtimes",
  "Test Tools",
  "Security",
  "Expansion",
  "Custom",
  "Local",
] as const;

const APP_CATEGORY: Record<string, string> = {
  browser: "Network",
  ping: "Network",
  speedtest: "Network",
  wifi: "Network",
  fpv: "SDR",
  radiodet: "SDR",
  mediabox: "Media",
  radio: "Media",
  videoplayer: "Media",
  screenrec: "Media",
  voicerec: "Media",
  usbanalyzer: "USB",
  usbaudio: "USB",
  usbkb: "USB",
  usbdevice: "USB",
  sysmon: "System",
  uptime: "System",
  thermals: "System",
  modem: "System",
  hello: "System",
  doom: "Games",
  python: "Runtimes",
  js: "Runtimes",
  breathled: "Test Tools",
  diskbench: "Test Tools",
  dither: "Test Tools",
  ethled: "Test Tools",
  ethtester: "Test Tools",
  nau8822: "Test Tools",
  netleds: "Test Tools",
  tonelab: "Test Tools",
  camdetect: "Security",
  wifisec: "Security",
  netscan: "Security",
  modules: "Expansion",
};

function appCategory(id: string): string {
  if (id.startsWith("local:")) return "Local";
  return APP_CATEGORY[id] ?? (id.startsWith("custom:") ? "Custom" : "System");
}

function appSize(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const mb = 0.9 + (hash % 74) / 10;
  return `${mb.toFixed(1)} MB`;
}

function SoftwareApp({
  removedApps,
  onToggleApp,
  focusId,
  onFocusHandled,
  onNotify,
}: {
  removedApps: AppId[];
  onToggleApp: (id: AppId) => void;
  focusId: string | null;
  onFocusHandled: () => void;
  onNotify: (text: string, kind?: DeskNotification["kind"]) => void;
}): ReactElement {
  const snapshot = useVfs();
  const local = useMemo(() => localAppList(snapshot), [snapshot]);
  const localMetas = useMemo(() => local.map(localAppMeta), [local]);
  const allApps = useMemo(() => [...APPS, ...localMetas], [localMetas]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<string>(APPS[0]?.id ?? "");
  const [notice, setNotice] = useState<{ text: string; kind: "ok" | "warn" | "info" } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!focusId) return;
    setSelected(focusId);
    setCategory("All");
    onFocusHandled();
  }, [focusId, onFocusHandled]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  const installed = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const app of APPS) map[app.id] = !removedApps.includes(app.id);
    for (const app of localMetas) map[app.id] = true;
    return map;
  }, [removedApps, localMetas]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allApps.length };
    for (const app of allApps) {
      const name = appCategory(app.id);
      counts[name] = (counts[name] ?? 0) + 1;
    }
    return counts;
  }, [allApps]);

  const categories = useMemo(
    () => ["All", ...APP_CATEGORY_ORDER.filter((name) => (categoryCounts[name] ?? 0) > 0)],
    [categoryCounts],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return allApps.filter((app) => {
      const appCat = appCategory(app.id);
      if (category !== "All" && appCat !== category) return false;
      if (!needle) return true;
      return [app.name, app.description, app.runtime, app.status, appCat].some((field) =>
        field.toLowerCase().includes(needle),
      );
    });
  }, [allApps, category, query]);

  const groups = APP_CATEGORY_ORDER.map((groupName) => ({
    category: groupName,
    apps: filtered.filter((app) => appCategory(app.id) === groupName),
  })).filter((group) => group.apps.length > 0);

  const current = filtered.find((app) => app.id === selected) ?? filtered[0];
  const currentLocal = current ? local.find((item) => item.id === current.id) ?? null : null;
  const installedCount = allApps.filter((app) => installed[app.id]).length;
  const currentInstalled = current ? !!installed[current.id] : false;
  const currentCategory = current ? appCategory(current.id) : "System";

  const installFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const result = await installAppFiles(files);
    if (result.added.length > 0) {
      const names = result.added.map((item) => item.app?.name ?? item.name).join(", ");
      setNotice({
        text: `Installed ${names} into ~/Apps. Listed under Local Apps on the handheld.`,
        kind: "ok",
      });
      onNotify(`Installed ${names}`, "ok");
      setCategory("All");
      const firstId = result.added[0].app?.id;
      if (firstId) setSelected(firstId);
    }
    if (result.errors.length > 0) {
      setNotice({ text: result.errors.join(" "), kind: "warn" });
      onNotify(`Install failed: ${result.errors[0]}`, "warn");
    }
  };

  const removeLocal = (app: LocalAppInfo) => {
    removeLocalApp(app.id);
    setNotice({ text: `Removed ${app.name} and deleted ~/Apps/${app.fileName}.`, kind: "info" });
    onNotify(`Removed ${app.name}`, "info");
  };

  const toggleInstalled = (id: string) => {
    onToggleApp(id as AppId);
  };

  return (
    <div
      className={`software${dragOver ? " is-dragover" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setDragOver(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        void installFiles(Array.from(event.dataTransfer.files));
      }}
    >
      <div className="software__bar">
        <span className="software__title">OpenUI App Manager</span>
        <input
          className="software__search"
          value={query}
          spellCheck={false}
          placeholder={`Search ${allApps.length} apps…`}
          aria-label="Search apps"
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="button" className="software__installbtn" onClick={() => fileInputRef.current?.click()}>
          Install app…
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".AppImage,.appimage,.fap.py,.fap.js,.fap.lua,.fap.sh"
          className="files__fileinput"
          aria-label="Install local app files"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void installFiles(files);
          }}
        />
      </div>
      {notice && <p className={`software__notice software__notice--${notice.kind}`}>{notice.text}</p>}
      <div className="software__filters" role="group" aria-label="Filter apps by category">
        {categories.map((name) => (
          <button
            key={name}
            type="button"
            className={`software__chip${category === name ? " is-active" : ""}`}
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
          >
            {name} <b>{categoryCounts[name] ?? 0}</b>
          </button>
        ))}
        <span className="software__resultcount">{filtered.length} shown</span>
      </div>
      <div className="software__body">
        <div className="software__list" role="listbox" aria-label="App catalog">
          {groups.length === 0 ? (
            <p className="software__empty">
              No apps match{query.trim() ? ` “${query.trim()}”` : ""}
              {category !== "All" ? ` in ${category}` : ""}.
            </p>
          ) : (
            groups.map((group) => (
              <div key={group.category} className="software__group">
                <div className="software__cat">
                  {group.category} · {group.apps.length}
                </div>
                {group.apps.map((app) => {
                  const isSelected = current?.id === app.id;
                  const isInstalled = !!installed[app.id];
                  return (
                    <button
                      key={app.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`software__row${isSelected ? " is-selected" : ""}`}
                      onClick={() => setSelected(app.id)}
                    >
                      <span className="software__name">{app.name}</span>
                      <span className={`software__state${isInstalled ? " is-on" : ""}`} aria-hidden="true">
                        {isInstalled ? "●" : "○"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
        {current && (
          <div className="software__detail">
            <span className="software__kicker">
              {currentCategory} / {current.status}
            </span>
            <strong>{current.name}</strong>
            <span className="software__runtime">{current.runtime}</span>
            <p>{current.description}</p>
            <dl className="software__facts">
              <dt>Size</dt>
              <dd>{currentLocal ? formatBytes(currentLocal.size) : appSize(current.id)}</dd>
              <dt>Source</dt>
              <dd>
                {currentLocal
                  ? `~/Apps/${currentLocal.fileName}`
                  : current.id.startsWith("custom:")
                    ? `apps/${current.id.slice("custom:".length)}`
                    : "open app catalog"}
              </dd>
              {currentLocal && (
                <>
                  <dt>SHA-256</dt>
                  <dd title={currentLocal.sha256}>{currentLocal.sha256.slice(0, 24)}…</dd>
                </>
              )}
              <dt>Status</dt>
              <dd>{currentInstalled ? "Installed in ~/Apps" : "Available — not installed"}</dd>
            </dl>
            {currentLocal && (
              <p className="software__note">
                Local {currentLocal.kindLabel}. Runs on Flipper One; this browser study only validates and manages the
                file.
              </p>
            )}
            <div className="software__actions">
              {currentLocal ? (
                <button
                  type="button"
                  className="bpage__btn bpage__btn--ghost"
                  aria-label={`Remove ${current.name}`}
                  onClick={() => removeLocal(currentLocal)}
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  className={currentInstalled ? "bpage__btn bpage__btn--ghost" : "bpage__btn"}
                  aria-label={`${currentInstalled ? "Remove" : "Install"} ${current.name}`}
                  onClick={() => toggleInstalled(current.id)}
                >
                  {currentInstalled ? "Remove" : "Install"}
                </button>
              )}
              <span className="software__count">
                {installedCount} / {allApps.length} installed
              </span>
            </div>
          </div>
        )}
      </div>
      {dragOver && <div className="software__drop">Drop .AppImage or .fap.py / .fap.js / .fap.lua / .fap.sh to install</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Network Lab (virtual Wi-Fi access points)
// ---------------------------------------------------------------------------

function NetworkLabApp({
  onNotify,
}: {
  onNotify: (text: string, kind?: DeskNotification["kind"]) => void;
}): ReactElement {
  const aps = useLabAps();
  const [editing, setEditing] = useState<string | null>(null);
  const [ssid, setSsid] = useState("");
  const [security, setSecurity] = useState<LabSecurity>("WPA2");
  const [freq, setFreq] = useState<LabBand>("2.4 GHz");
  const [channel, setChannel] = useState(6);
  const [base, setBase] = useState(70);
  const [wps, setWps] = useState(false);
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState("");

  const channels = LAB_CHANNELS[freq];
  const beginAdd = () => {
    setEditing("new");
    setSsid("");
    setSecurity("WPA2");
    setFreq("2.4 GHz");
    setChannel(6);
    setBase(70);
    setWps(false);
    setCamera(false);
    setError("");
  };
  const beginEdit = (ap: LabAp) => {
    setEditing(ap.id);
    setSsid(ap.ssid);
    setSecurity(ap.security);
    setFreq(ap.freq);
    setChannel(ap.channel);
    setBase(ap.base);
    setWps(ap.wps);
    setCamera(ap.camera);
    setError("");
  };
  const changeFreq = (next: LabBand) => {
    setFreq(next);
    const list = LAB_CHANNELS[next];
    if (!list.includes(channel)) setChannel(list[0]);
  };
  const submit = () => {
    const name = ssid.trim();
    if (!name) {
      setError("SSID is required.");
      return;
    }
    if (name.length > 32) {
      setError("SSID must be 32 characters or fewer.");
      return;
    }
    const input: LabApInput = { ssid: name, security, freq, channel, base, wps, camera };
    if (editing === "new") {
      addLabAp(input);
      onNotify(`Added virtual AP ${name}`, "ok");
    } else if (editing) {
      updateLabAp(editing, input);
      onNotify(`Updated virtual AP ${name}`, "ok");
    }
    setEditing(null);
  };
  const remove = (ap: LabAp) => {
    removeLabAp(ap.id);
    onNotify(`Removed virtual AP ${ap.ssid}`, "info");
  };

  return (
    <div className={`netlab${editing ? " netlab--editing" : ""}`}>
      <div className="netlab__head">
        <div>
          <span className="netlab__kicker">VIRTUAL WI-FI LAB</span>
          <strong>
            {aps.length} virtual AP{aps.length === 1 ? "" : "s"}
          </strong>
        </div>
        <div className="netlab__head-actions">
          <button
            type="button"
            onClick={() => {
              resetLab();
              setEditing(null);
              onNotify("Restored demo access points", "ok");
            }}
          >
            Reset
          </button>
          <button
            type="button"
            disabled={aps.length === 0}
            onClick={() => {
              clearLab();
              setEditing(null);
              onNotify("Virtual Wi-Fi lab cleared", "warn");
            }}
          >
            Clear
          </button>
        </div>
      </div>
      <p className="netlab__note">
        Only these virtual APs exist for the handheld scanner. The browser never scans your real Wi-Fi.
      </p>
      {editing ? (
        <form
          className="netlab__form"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="netlab__grid">
            <label className="netlab__field netlab__field--wide">
              SSID
              <input
                value={ssid}
                maxLength={32}
                autoFocus
                onChange={(event) => {
                  setSsid(event.target.value);
                  setError("");
                }}
              />
            </label>
            <label className="netlab__field">
              Security
              <select value={security} onChange={(event) => setSecurity(event.target.value as LabSecurity)}>
                <option value="OPEN">OPEN</option>
                <option value="WPA2">WPA2</option>
                <option value="WPA3">WPA3</option>
              </select>
            </label>
            <label className="netlab__field">
              Band
              <select value={freq} onChange={(event) => changeFreq(event.target.value as LabBand)}>
                {LAB_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </label>
            <label className="netlab__field">
              Channel
              <select value={channel} onChange={(event) => setChannel(Number(event.target.value))}>
                {channels.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="netlab__field netlab__field--wide">
              Base signal <span>{base}%</span>
              <input type="range" min={15} max={99} value={base} onChange={(event) => setBase(Number(event.target.value))} />
            </label>
            <label className="netlab__check">
              <input type="checkbox" checked={wps} onChange={(event) => setWps(event.target.checked)} /> WPS
            </label>
            <label className="netlab__check">
              <input type="checkbox" checked={camera} onChange={(event) => setCamera(event.target.checked)} /> Camera-like
            </label>
          </div>
          {error && <p className="netlab__error">{error}</p>}
          <div className="netlab__form-actions">
            <button type="submit" className="bpage__btn">
              {editing === "new" ? "Add AP" : "Save AP"}
            </button>
            <button type="button" className="bpage__btn bpage__btn--ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="netlab__bar">
          <button type="button" className="bpage__btn" onClick={beginAdd}>
            + Add virtual AP
          </button>
          <span>Scans use these SSIDs, BSSIDs and channels.</span>
        </div>
      )}
      <div className="netlab__list" role="list">
        {aps.length === 0 ? (
          <p className="netlab__empty">
            No virtual access points. Add one so the handheld Wi-Fi Scanner has something to find.
          </p>
        ) : (
          aps.map((ap) => (
            <div key={ap.id} className="netlab__row" role="listitem">
              <span className="netlab__dot" aria-hidden="true" />
              <span className="netlab__ssid">
                {ap.ssid}
                {ap.camera && <em>camera</em>}
                {ap.wps && <em>WPS</em>}
              </span>
              <span className="netlab__meta">
                {ap.security} · {ap.freq} ch {ap.channel} · {labSignal(ap, 0)}%
              </span>
              <span className="netlab__row-actions">
                <button type="button" aria-label={`Edit ${ap.ssid}`} onClick={() => beginEdit(ap)}>
                  Edit
                </button>
                <button type="button" aria-label={`Delete ${ap.ssid}`} onClick={() => remove(ap)}>
                  ×
                </button>
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MPV video player
// ---------------------------------------------------------------------------

type ClipKind = "neon" | "aurora" | "orbit";

const VIDEO_CLIPS: Array<{ title: string; duration: number; kind: ClipKind }> = [
  { title: "Neon Horizon", duration: 48, kind: "neon" },
  { title: "Aurora Drift", duration: 36, kind: "aurora" },
  { title: "Deep Orbit", duration: 42, kind: "orbit" },
];

function formatClipTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function drawVideoFrame(
  canvas: HTMLCanvasElement | null,
  kind: ClipKind,
  position: number,
  duration: number,
): void {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const t = position;
  const p = position / Math.max(1, duration);

  if (kind === "neon") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, "#120a2c");
    sky.addColorStop(0.55, "#4c1b48");
    sky.addColorStop(1, "#d86b2a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i += 1) {
      const sx = (i * 97 + 13) % w;
      const sy = (i * 41 + 7) % Math.floor(h * 0.45);
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.3 + i);
      ctx.fillStyle = "#ffe3b0";
      ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.globalAlpha = 1;
    const horizon = Math.round(h * 0.58);
    const sunX = Math.round(w * 0.68);
    const sunY = horizon - 8;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4c1b48";
    for (let i = 0; i < 5; i += 1) ctx.fillRect(sunX - 22, sunY - 8 + i * 5, 44, 2);
    ctx.fillStyle = "#1a0f2f";
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= w; x += 16) {
      const ridge = 8 * Math.sin(x * 0.045) + 5 * Math.sin(x * 0.11 + 1.3);
      ctx.lineTo(x, horizon - Math.abs(ridge) - 4);
    }
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0d0719";
    ctx.fillRect(0, horizon, w, h - horizon);
    const speed = (t * 0.35) % 1;
    ctx.strokeStyle = "rgba(255,130,0,0.72)";
    ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w / 2, horizon);
      ctx.lineTo(w / 2 + i * 52, h);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,150,80,0.6)";
    for (let i = 0; i < 8; i += 1) {
      const k = (i + speed) / 8;
      const y = horizon + Math.round(k * k * (h - horizon));
      if (y < h) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#0d0719";
    ctx.beginPath();
    ctx.moveTo(w * 0.44, h);
    ctx.lineTo(w * 0.49, horizon);
    ctx.lineTo(w * 0.51, horizon);
    ctx.lineTo(w * 0.56, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffcf80";
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      const k = (i / 4 + speed) % 1;
      const y1 = horizon + k * k * (h - horizon);
      const y2 = horizon + Math.min(1, k + 0.08) ** 2 * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(w / 2, y1);
      ctx.lineTo(w / 2, y2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (kind === "aurora") {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#040b1a");
    sky.addColorStop(0.62, "#0b2238");
    sky.addColorStop(1, "#132a2c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i += 1) {
      const sx = (i * 73 + 5) % w;
      const sy = (i * 29 + 3) % Math.floor(h * 0.56);
      ctx.globalAlpha = 0.3 + 0.45 * Math.abs(Math.sin(t * 0.9 + i * 1.7));
      ctx.fillStyle = "#e6f4ff";
      ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.globalAlpha = 1;
    const bands: Array<[string, number, number, number]> = [
      ["rgba(80,255,180,0.36)", 20, 0.8, 0.07],
      ["rgba(80,190,255,0.28)", 33, 1.15, 0.055],
      ["rgba(190,110,255,0.22)", 44, 0.65, 0.08],
    ];
    for (const [color, baseY, speed, amp] of bands) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y =
          baseY +
          Math.sin(x * 0.035 + t * speed) * 10 +
          Math.sin(x * 0.018 + t * speed * 0.5) * 6 * amp * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + 18);
      ctx.lineTo(0, baseY + 18);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    const ridge = h * 0.75;
    ctx.fillStyle = "#071218";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, ridge + 6);
    for (let x = 0; x <= w; x += 14) {
      ctx.lineTo(x, ridge + Math.sin(x * 0.06 + 2) * 5 - Math.sin(x * 0.02) * 7);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffb347";
    ctx.fillRect(w * 0.24, ridge - 1, 3, 2);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(0, 0, w, h);
    return;
  }

  const space = ctx.createRadialGradient(w * 0.62, h * 0.42, 4, w * 0.62, h * 0.42, w * 0.7);
  space.addColorStop(0, "#1a1738");
  space.addColorStop(0.55, "#070a17");
  space.addColorStop(1, "#020308");
  ctx.fillStyle = space;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i += 1) {
    const depth = 0.4 + ((i * 17) % 10) / 14;
    const sx = (((i * 89 + w - (t * 9 * depth) % w) % w) + w) % w;
    const sy = (i * 37 + 11) % h;
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.1 + i * 0.9);
    ctx.fillStyle = i % 7 === 0 ? "#ffcf99" : "#d9e8ff";
    ctx.fillRect(Math.round(sx), sy, i % 11 === 0 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
  const planetX = w * 0.63 + Math.sin(t * 0.16) * 5;
  const planetY = h * 0.48;
  const planetR = 19;
  const glow = ctx.createRadialGradient(planetX - 6, planetY - 6, 2, planetX, planetY, planetR);
  glow.addColorStop(0, "#ffb46a");
  glow.addColorStop(0.55, "#a24b2b");
  glow.addColorStop(1, "#2a1220");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,190,120,0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(planetX, planetY, planetR + 10, 6, -0.32, 0, Math.PI * 2);
  ctx.stroke();
  const orbitAngle = p * Math.PI * 2;
  const satX = planetX + Math.cos(orbitAngle) * (planetR + 16);
  const satY = planetY + Math.sin(orbitAngle) * 10;
  ctx.fillStyle = "#fff3d6";
  ctx.fillRect(Math.round(satX), Math.round(satY), 3, 2);
  ctx.strokeStyle = "rgba(255,130,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(w * 0.25, h * 0.35, 26, 12, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.fillRect(0, 0, w, h);
}

const MPV_SPEEDS = [0.5, 1, 1.5, 2] as const;

function VideoApp(): ReactElement {
  const [clipIndex, setClipIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [position, setPosition] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [loop, setLoop] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clip = VIDEO_CLIPS[clipIndex] ?? VIDEO_CLIPS[0];
  const speed = MPV_SPEEDS[speedIndex] ?? 1;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPosition((prev) => {
        const next = prev + 0.1 * speed;
        if (next < clip.duration) return next;
        return loop ? 0 : clip.duration;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, clip.duration, speed, loop]);

  useEffect(() => {
    if (!loop && playing && position >= clip.duration) setPlaying(false);
  }, [clip.duration, loop, playing, position]);

  useEffect(() => {
    drawVideoFrame(canvasRef.current, clip.kind, position, clip.duration);
  }, [clip.kind, clip.duration, position]);

  const switchClip = (dir: -1 | 1) => {
    setClipIndex((prev) => (prev + dir + VIDEO_CLIPS.length) % VIDEO_CLIPS.length);
    setPosition(0);
    setPlaying(true);
  };

  const seekPercent = clamp((position / Math.max(1, clip.duration)) * 100, 0, 100);

  return (
    <div className="mpv">
      <div className="mpv__head">
        <span className="mpv__badge">MPV</span>
        <span className="mpv__title">{clip.title}</span>
        <span className="mpv__codec">H.264 · HW decode</span>
      </div>
      <div className={`mpv__screen${playing ? "" : " is-paused"}`}>
        <canvas ref={canvasRef} width={256} height={96} aria-label={`Video preview: ${clip.title}`} />
      </div>
      <div className="mpv__controls">
        <button type="button" aria-label="Previous clip" title="Previous clip" onClick={() => switchClip(-1)}>
          ‹
        </button>
        <button
          type="button"
          className="mpv__play"
          aria-label={playing ? "Pause video" : "Play video"}
          title={playing ? "Pause" : "Play"}
          onClick={() => {
            if (!playing && position >= clip.duration) setPosition(0);
            setPlaying((value) => !value);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <label className="mpv__seek">
          <span className="mpv__sr">Seek video</span>
          <span className="mpv__seek-track" aria-hidden="true">
            <i style={{ width: `${seekPercent}%` }} />
          </span>
          <input
            type="range"
            min={0}
            max={clip.duration}
            step={0.1}
            value={Math.min(position, clip.duration)}
            aria-label="Seek video"
            aria-valuetext={`${formatClipTime(position)} of ${formatClipTime(clip.duration)}`}
            onChange={(event) => setPosition(Number(event.target.value))}
          />
        </label>
        <button
          type="button"
          className="mpv__flag"
          aria-label={`Playback speed ${speed}x`}
          title={`Playback speed ${speed}x`}
          onClick={() => setSpeedIndex((prev) => (prev + 1) % MPV_SPEEDS.length)}
        >
          {speed}x
        </button>
        <button
          type="button"
          className={`mpv__flag${loop ? " is-on" : ""}`}
          aria-label={loop ? "Loop playback on" : "Loop playback off"}
          aria-pressed={loop}
          title={loop ? "Loop on" : "Loop off"}
          onClick={() => setLoop((value) => !value)}
        >
          Loop
        </button>
        <button type="button" aria-label="Next clip" title="Next clip" onClick={() => switchClip(1)}>
          ›
        </button>
      </div>
      <div className="mpv__clips" role="tablist" aria-label="Video clips">
        {VIDEO_CLIPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            role="tab"
            aria-selected={index === clipIndex}
            className={index === clipIndex ? "is-active" : undefined}
            onClick={() => {
              setClipIndex(index);
              setPosition(0);
              setPlaying(true);
            }}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="mpv__meta">
        <span>
          {formatClipTime(position)} / {formatClipTime(clip.duration)}
        </span>
        <span>
          256×144 · 25 fps · {speed}x{loop ? " · Loop" : ""}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// System monitor
// ---------------------------------------------------------------------------

function graphPoints(values: number[], width: number, height: number): string {
  return values
    .map((value, index) => {
      const x = (index / Math.max(1, values.length - 1)) * width;
      const y = height - (clamp(value, 0, 100) / 100) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function MonitorApp(): ReactElement {
  const [cpu, setCpu] = useState<number[]>([18, 26, 22, 31, 28, 24, 35, 30, 27, 32, 29, 36, 33, 30, 38, 34]);
  const [net, setNet] = useState<number[]>([12, 18, 14, 26, 22, 30, 18, 24, 34, 28, 20, 26, 32, 36, 24, 30]);
  const [ram, setRam] = useState(41);
  const tick = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      tick.current += 1;
      const t = tick.current;
      const nextCpu = clamp(30 + Math.sin(t * 0.7) * 14 + Math.sin(t * 1.9) * 7, 8, 92);
      const nextNet = clamp(28 + Math.sin(t * 0.5 + 1) * 18 + Math.cos(t * 1.3) * 10, 4, 96);
      setCpu((prev) => [...prev.slice(1), nextCpu]);
      setNet((prev) => [...prev.slice(1), nextNet]);
      setRam(() => Math.round(clamp(41 + Math.sin(t * 0.33) * 4, 30, 60)));
    }, 850);
    return () => window.clearInterval(id);
  }, []);

  const latestCpu = cpu[cpu.length - 1] ?? 0;
  const latestNet = net[net.length - 1] ?? 0;
  const temp = 42 + latestCpu * 0.14;

  return (
    <div className="monitor">
      <div className="monitor__ribbon">
        <span>RK3576</span>
        <span>LINUX 7.0.0</span>
        <span>UP 03:42</span>
        <span>NPU 6 TOPS</span>
      </div>
      <div className="monitor__stats">
        <div className="mstat">
          <span>CPU LOAD</span>
          <strong>{Math.round(latestCpu)}%</strong>
        </div>
        <div className="mstat">
          <span>MEMORY</span>
          <strong>{ram}%</strong>
        </div>
        <div className="mstat">
          <span>PACKAGE TEMP</span>
          <strong>{temp.toFixed(1)}°C</strong>
        </div>
        <div className="mstat">
          <span>NETWORK</span>
          <strong>{latestNet.toFixed(0)} Mb/s</strong>
        </div>
      </div>
      <div className="monitor__chart">
        <div className="monitor__chart-label">
          <span>CPU 0-3</span>
          <span>RK3576 · 8 cores</span>
        </div>
        <svg viewBox="0 0 160 40" preserveAspectRatio="none" aria-label="CPU load graph">
          <defs>
            <linearGradient id="monitorCpuFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,130,0,0.45)" />
              <stop offset="100%" stopColor="rgba(255,130,0,0.02)" />
            </linearGradient>
          </defs>
          <polyline points={`0,40 ${graphPoints(cpu, 160, 40)} 160,40`} fill="url(#monitorCpuFill)" stroke="none" />
          <polyline points={graphPoints(cpu, 160, 40)} fill="none" stroke="#ff8200" strokeWidth="1.4" />
        </svg>
        <div className="monitor__cores">
          {[0, 1, 2, 3].map((core) => (
            <div key={core} className="mcore">
              <span>C{core}</span>
              <i>
                <b style={{ width: `${clamp(latestCpu + Math.sin(core * 1.7 + tick.current) * 14, 5, 100)}%` }} />
              </i>
            </div>
          ))}
        </div>
      </div>
      <div className="monitor__chart">
        <div className="monitor__chart-label">
          <span>NETWORK</span>
          <span>wlan0 · usb0</span>
        </div>
        <svg viewBox="0 0 160 34" preserveAspectRatio="none" aria-label="Network graph">
          <polyline points={graphPoints(net, 160, 34)} fill="none" stroke="#d8d4cc" strokeWidth="1.2" />
        </svg>
      </div>
      <div className="monitor__procs">
        <div className="monitor__proc-head">
          <span>PROCESS</span>
          <span>CPU</span>
        </div>
        <div>
          <span>openui-ui</span>
          <span>4.2%</span>
        </div>
        <div>
          <span>handheld-desktop</span>
          <span>2.8%</span>
        </div>
        <div>
          <span>kwin_wayland</span>
          <span>2.1%</span>
        </div>
        <div>
          <span>kodi</span>
          <span>1.1%</span>
        </div>
        <div>
          <span>fpv-receiver</span>
          <span>0.9%</span>
        </div>
        <div>
          <span>networkd</span>
          <span>0.6%</span>
        </div>
        <div>
          <span>lab-agent</span>
          <span>0.4%</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

function NotesApp({
  doc,
  onChange,
  onSave,
  onNotify,
}: {
  doc: NotesDoc;
  onChange: (content: string) => void;
  onSave?: () => boolean | Promise<boolean>;
  onNotify: (text: string, kind?: DeskNotification["kind"]) => void;
}): ReactElement {
  const [saved, setSaved] = useState("READY");
  const words = doc.content.trim() ? doc.content.trim().split(/\s+/).length : 0;
  const lines = doc.content.length === 0 ? 0 : doc.content.split("\n").length;
  const stamp = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

  useEffect(() => {
    setSaved("READY");
  }, [doc.name]);

  const exportNote = () => {
    const fileName = doc.name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "note.txt";
    const blob = new Blob([doc.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved(`EXPORTED ${stamp()}`);
    onNotify(`Exported ${doc.name}`, "ok");
  };

  return (
    <div className="notes">
      <div className="notes__bar">
        <span className="notes__name">{doc.name}</span>
        <span className="notes__count">
          {words}w · {doc.content.length}c
        </span>
        <button
          type="button"
          title={`Download ${doc.name}`}
          aria-label={`Export ${doc.name} as text file`}
          onClick={exportNote}
        >
          Export
        </button>
        <button
          type="button"
          onClick={async () => {
            const ok = onSave ? await onSave() : true;
            if (!ok) {
              setSaved("SAVE FAILED");
              return;
            }
            setSaved(`SAVED ${stamp()}`);
            onNotify(`Saved ${doc.name}`, "ok");
          }}
        >
          Save
        </button>
      </div>
      <textarea
        value={doc.content}
        spellCheck={false}
        aria-label="Notes editor"
        onChange={(event) => {
          onChange(event.target.value);
          setSaved("EDITED");
        }}
      />
      <div className="notes__status">
        <span>{saved}</span>
        <span>
          {words} words · {doc.content.length} chars · {lines} lines
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

interface DeskSettings {
  wallpaper: number;
  nightLight: boolean;
  dock: boolean;
  notifications: boolean;
}

const WALLPAPERS = ["Original", "Dusk", "Plain"];
const WALLPAPER_CLASSES = ["desktop-screen--grid", "desktop-screen--dusk", "desktop-screen--plain"];

function SettingsApp({
  settings,
  onChange,
}: {
  settings: DeskSettings;
  onChange: (next: DeskSettings) => void;
}): ReactElement {
  const cycle = (key: "wallpaper", length: number) => {
    onChange({ ...settings, [key]: (settings[key] + 1) % length });
  };
  return (
    <div className="dsettings">
      <div className="dsettings__row">
        <span>Wallpaper</span>
        <button type="button" onClick={() => cycle("wallpaper", WALLPAPERS.length)}>
          ‹ {WALLPAPERS[settings.wallpaper]} ›
        </button>
      </div>
      <div className="dsettings__row">
        <span>Resolution</span>
        <em>2560×1600 @ 120 Hz</em>
      </div>
      <div className="dsettings__row">
        <span>Display link</span>
        <em>USB-C DP Alt · 16:10</em>
      </div>
      <div className="dsettings__row">
        <span>Display scaling</span>
        <em>100% · 1.0×</em>
      </div>
      <div className="dsettings__row">
        <span>GPU / NPU</span>
        <em>Mali-G52 MC3 · 6 TOPS</em>
      </div>
      <div className="dsettings__row">
        <span>Storage</span>
        <em>64 GB UFS · 53% used</em>
      </div>
      <div className="dsettings__row">
        <span>Night light</span>
        <button
          type="button"
          className={settings.nightLight ? "is-on" : undefined}
          onClick={() => onChange({ ...settings, nightLight: !settings.nightLight })}
        >
          {settings.nightLight ? "On" : "Off"}
        </button>
      </div>
      <div className="dsettings__row">
        <span>Show dock</span>
        <button
          type="button"
          className={settings.dock ? "is-on" : undefined}
          onClick={() => onChange({ ...settings, dock: !settings.dock })}
        >
          {settings.dock ? "On" : "Off"}
        </button>
      </div>
      <div className="dsettings__row">
        <span>Desktop tips</span>
        <button
          type="button"
          className={settings.notifications ? "is-on" : undefined}
          onClick={() => onChange({ ...settings, notifications: !settings.notifications })}
        >
          {settings.notifications ? "On" : "Off"}
        </button>
      </div>
      <div className="dsettings__row">
        <span>Profile</span>
        <em>Desktop Mode</em>
      </div>
      <div className="dsettings__row">
        <span>Kernel</span>
        <em>Linux 7.0.0-handheld</em>
      </div>
      <p className="dsettings__note">
        Handheld OS 0.1 · Flipper One Demo study. Desktop changes stay in this browser tab.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Desktop window manager
// ---------------------------------------------------------------------------

const WINDOW_ORDER: WindowId[] = [
  "files",
  "terminal",
  "browser",
  "video",
  "software",
  "netlab",
  "monitor",
  "notes",
  "settings",
];

const DOCK_APPS: Array<{ id: WindowId; label: string }> = [
  { id: "files", label: "Files" },
  { id: "terminal", label: "Terminal" },
  { id: "browser", label: "Browser" },
  { id: "video", label: "Video" },
  { id: "software", label: "Software" },
  { id: "netlab", label: "Network Lab" },
  { id: "monitor", label: "Monitor" },
  { id: "notes", label: "Notes" },
  { id: "settings", label: "Settings" },
];

const APP_KEYWORDS: Record<WindowId, string> = {
  files: "file manager home folder delete upload",
  terminal: "shell console command",
  browser: "web page internet",
  video: "mpv player media clip",
  software: "apps app manager install appimage local",
  netlab: "wifi virtual access points networks lab scanner",
  monitor: "system cpu memory graphs",
  notes: "text editor readme document",
  settings: "preferences wallpaper night light dock",
};

export function DesktopStage({
  removedApps = [],
  onToggleApp = () => {},
  visible = true,
}: {
  removedApps?: AppId[];
  onToggleApp?: (id: AppId) => void;
  visible?: boolean;
} = {}): ReactElement {
  const [windows, setWindows] = useState<Record<WindowId, WindowState>>(() => {
    const copy = {} as Record<WindowId, WindowState>;
    for (const id of WINDOW_ORDER) copy[id] = { ...INITIAL_WINDOWS[id] };
    return copy;
  });
  const [active, setActive] = useState<WindowId | null>("terminal");
  const [notesDoc, setNotesDoc] = useState<NotesDoc>({
    path: `${HOME_DIR}/README.txt`,
    name: "README.txt",
    content: README_TEXT,
  });
  const [softwareFocus, setSoftwareFocus] = useState<string | null>(null);
  const [deskSettings, setDeskSettings] = useState<DeskSettings>({
    wallpaper: 0,
    nightLight: false,
    dock: true,
    notifications: true,
  });
  const [clock, setClock] = useState(() => new Date());
  const [layout, setLayout] = useState({ scale: 1, x: 0, y: 0 });
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [notifications, setNotifications] = useState<DeskNotification[]>([]);
  const [overlay, setOverlay] = useState<DeskOverlay | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIndex, setSearchIndex] = useState(0);
  const [desktopShown, setDesktopShown] = useState(false);
  const zRef = useRef(20);
  const shellRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const headerFsRef = useRef<HTMLButtonElement | null>(null);
  const topFsRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const notifIdRef = useRef(0);
  const overlayReturnRef = useRef<HTMLElement | null>(null);
  const showDesktopRef = useRef<WindowId[]>([]);
  const scaleRef = useRef(1);
  const dragRef = useRef({ id: null as WindowId | null, pointerId: -1, startX: 0, startY: 0, originX: 0, originY: 0 });
  const wasFullscreenRef = useRef(false);
  const isFullscreen = fallbackFullscreen || nativeFullscreen;

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const pushNotification = useCallback((text: string, kind: DeskNotification["kind"] = "info") => {
    const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    notifIdRef.current += 1;
    const entry: DeskNotification = {
      id: notifIdRef.current,
      text,
      time: stamp,
      kind,
      read: false,
    };
    setNotifications((prev) => [...prev, entry].slice(-12));
  }, []);

  useEffect(() => {
    const onChange = () => setNativeFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("desk-fullscreen-lock", fallbackFullscreen);
    return () => document.body.classList.remove("desk-fullscreen-lock");
  }, [fallbackFullscreen]);

  useEffect(
    () => () => {
      document.body.classList.remove("desk-fullscreen-lock");
      if (document.fullscreenElement === shellRef.current && typeof document.exitFullscreen === "function") {
        void document.exitFullscreen().catch(() => {});
      }
    },
    [],
  );

  const exitFullscreen = useCallback(async () => {
    setFallbackFullscreen(false);
    if (document.fullscreenElement === shellRef.current && typeof document.exitFullscreen === "function") {
      try {
        await document.exitFullscreen();
      } catch {
        // The fallback state is already cleared.
      }
    }
  }, []);

  const enterFullscreen = useCallback(async () => {
    const element = shellRef.current;
    if (element && typeof element.requestFullscreen === "function" && document.fullscreenEnabled) {
      try {
        await element.requestFullscreen();
        return;
      } catch {
        // Embedded previews can block native fullscreen; use the CSS overlay.
      }
    }
    setFallbackFullscreen(true);
  }, []);

  const toggleFullscreen = useCallback(() => {
    pushNotification(isFullscreen ? "Fullscreen desktop off" : "Fullscreen desktop on");
    if (isFullscreen) void exitFullscreen();
    else void enterFullscreen();
  }, [enterFullscreen, exitFullscreen, isFullscreen, pushNotification]);

  useEffect(() => {
    if (!visible && isFullscreen) void exitFullscreen();
    if (!visible) {
      setOverlay(null);
      overlayReturnRef.current = null;
    }
  }, [exitFullscreen, isFullscreen, visible]);

  const restoreOverlayFocus = useCallback(() => {
    const target = overlayReturnRef.current;
    overlayReturnRef.current = null;
    if (target && document.contains(target)) {
      window.setTimeout(() => target.focus(), 0);
    }
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlay(null);
    restoreOverlayFocus();
  }, [restoreOverlayFocus]);

  const toggleOverlay = useCallback(
    (next: DeskOverlay, trigger?: HTMLElement | null) => {
      if (overlay === next) {
        setOverlay(null);
        restoreOverlayFocus();
        return;
      }
      const source =
        trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      overlayReturnRef.current = source && source !== document.body ? source : null;
      if (next === "search") {
        setSearchQuery("");
        setSearchIndex(0);
      }
      setOverlay(next);
    },
    [overlay, restoreOverlayFocus],
  );

  useEffect(() => {
    if (overlay !== "search") return;
    const id = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [overlay]);

  useEffect(() => {
    if (overlay !== "notifications") return;
    setNotifications((prev) =>
      prev.some((entry) => !entry.read)
        ? prev.map((entry) => (entry.read ? entry : { ...entry, read: true }))
        : prev,
    );
  }, [overlay, notifications]);

  // Move keyboard focus into the desktop when entering fullscreen, and back
  // to the header control when leaving, so the hidden header never keeps it.
  useEffect(() => {
    if (isFullscreen && !wasFullscreenRef.current) {
      wasFullscreenRef.current = true;
      const id = window.setTimeout(() => topFsRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
    if (!isFullscreen && wasFullscreenRef.current) {
      wasFullscreenRef.current = false;
      headerFsRef.current?.focus();
    }
  }, [isFullscreen]);

  // Keep the rest of the page out of the tab order while the CSS fallback
  // overlay is active (native fullscreen already isolates the element).
  useEffect(() => {
    const shell = shellRef.current;
    if (!fallbackFullscreen || !shell) return;
    const touched: Element[] = [];
    let node: Element | null = shell;
    while (node !== null && node !== document.body) {
      const parent: Element | null = node.parentElement;
      if (parent !== null) {
        const siblings: Element[] = Array.from(parent.children);
        for (const sibling of siblings) {
          if (sibling !== node && !sibling.hasAttribute("inert")) {
            sibling.setAttribute("inert", "");
            touched.push(sibling);
          }
        }
      }
      node = parent;
    }
    return () => {
      for (const item of touched) item.removeAttribute("inert");
    };
  }, [fallbackFullscreen]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const update = () => {
      const rect = viewport.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const next = clamp(Math.min(rect.width / SCREEN_W, rect.height / SCREEN_H), 0.2, 8);
      scaleRef.current = next;
      setLayout({
        scale: next,
        x: Math.max(0, (rect.width - SCREEN_W * next) / 2),
        y: Math.max(0, (rect.height - SCREEN_H * next) / 2),
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [isFullscreen]);

  const focusWindow = useCallback((id: WindowId) => {
    zRef.current += 1;
    const z = zRef.current;
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], z } }));
    setActive(id);
  }, []);

  const openWindow = useCallback(
    (id: WindowId) => {
      zRef.current += 1;
      const z = zRef.current;
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], open: true, minimized: false, z },
      }));
      setActive(id);
      setDesktopShown((shown) => {
        if (shown) {
          showDesktopRef.current = [];
          return false;
        }
        return shown;
      });
      pushNotification(`Opened ${shortWindowTitle(id)}`);
    },
    [pushNotification],
  );

  const closeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        open: false,
        minimized: false,
        maximized: false,
        snap: null,
        prevSnapped: null,
        prev: undefined,
      },
    }));
    setActive((current) => (current === id ? null : current));
  }, []);

  const minimizeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], minimized: true } }));
    setActive((current) => (current === id ? null : current));
  }, []);

  const toggleMaximize = useCallback(
    (id: WindowId) => {
      const win = windows[id];
      if (!win) return;
      zRef.current += 1;
      const z = zRef.current;
      setWindows((prev) => {
        const cur = prev[id];
        if (!cur) return prev;
        if (cur.maximized && cur.prev) {
          if (cur.prevSnapped) {
            const rect: Rect =
              cur.prevSnapped === "left"
                ? { x: 0, y: WORK_Y, w: SCREEN_W / 2, h: WORK_H }
                : { x: SCREEN_W / 2, y: WORK_Y, w: SCREEN_W / 2, h: WORK_H };
            return {
              ...prev,
              [id]: {
                ...cur,
                ...rect,
                prev: cur.prev,
                prevSnapped: null,
                snap: cur.prevSnapped,
                maximized: false,
                minimized: false,
                z,
              },
            };
          }
          return {
            ...prev,
            [id]: {
              ...cur,
              ...cur.prev,
              prev: undefined,
              prevSnapped: null,
              snap: null,
              maximized: false,
              minimized: false,
              z,
            },
          };
        }
        const origin: Rect = cur.snap && cur.prev ? cur.prev : { x: cur.x, y: cur.y, w: cur.w, h: cur.h };
        return {
          ...prev,
          [id]: {
            ...cur,
            x: 0,
            y: WORK_Y,
            w: SCREEN_W,
            h: WORK_H,
            prev: origin,
            prevSnapped: cur.snap ?? null,
            snap: null,
            maximized: true,
            minimized: false,
            z,
          },
        };
      });
      setActive(id);
      pushNotification(`${win.maximized ? "Restored" : "Maximized"} ${shortWindowTitle(id)}`);
    },
    [pushNotification, windows],
  );

  const snapActive = useCallback(
    (mode: SnapSide | "maximize" | "restore") => {
      const id = active;
      if (!id) return;
      const win = windows[id];
      if (!win || !win.open || win.minimized) return;
      if (mode === "maximize") {
        toggleMaximize(id);
        return;
      }
      if (mode === "restore") {
        if (win.maximized) {
          toggleMaximize(id);
          return;
        }
        if (!win.snap || !win.prev) return;
        zRef.current += 1;
        const z = zRef.current;
        setWindows((prev) => {
          const cur = prev[id];
          if (!cur) return prev;
          const origin = cur.prev ?? cur;
          return {
            ...prev,
            [id]: {
              ...cur,
              ...origin,
              prev: undefined,
              prevSnapped: null,
              snap: null,
              maximized: false,
              minimized: false,
              z,
            },
          };
        });
        setActive(id);
        pushNotification(`Restored ${shortWindowTitle(id)}`);
        return;
      }
      zRef.current += 1;
      const z = zRef.current;
      setWindows((prev) => {
        const cur = prev[id];
        if (!cur) return prev;
        const origin: Rect = cur.maximized && cur.prev ? cur.prev : cur.snap && cur.prev ? cur.prev : { x: cur.x, y: cur.y, w: cur.w, h: cur.h };
        const rect: Rect =
          mode === "left"
            ? { x: 0, y: WORK_Y, w: SCREEN_W / 2, h: WORK_H }
            : { x: SCREEN_W / 2, y: WORK_Y, w: SCREEN_W / 2, h: WORK_H };
        return {
          ...prev,
          [id]: {
            ...cur,
            ...rect,
            prev: origin,
            prevSnapped: null,
            snap: mode,
            maximized: false,
            minimized: false,
            z,
          },
        };
      });
      setActive(id);
      pushNotification(`Snapped ${shortWindowTitle(id)} ${mode}`);
    },
    [active, pushNotification, toggleMaximize, windows],
  );

  const toggleShowDesktop = useCallback(() => {
    if (!desktopShown) {
      const ids = WINDOW_ORDER.filter((id) => windows[id].open && !windows[id].minimized);
      showDesktopRef.current = ids;
      setWindows((prev) => {
        const next = { ...prev };
        for (const id of WINDOW_ORDER) {
          if (next[id].open && !next[id].minimized) next[id] = { ...next[id], minimized: true };
        }
        return next;
      });
      setActive(null);
      setDesktopShown(true);
      pushNotification("Show desktop — windows minimized");
      return;
    }
    const ids = showDesktopRef.current;
    showDesktopRef.current = [];
    setWindows((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        if (next[id].open) {
          zRef.current += 1;
          next[id] = { ...next[id], minimized: false, z: zRef.current };
        }
      }
      return next;
    });
    const lastOpen = [...ids].reverse().find((id) => windows[id].open) ?? null;
    setActive(lastOpen);
    setDesktopShown(false);
    pushNotification("Windows restored");
  }, [desktopShown, pushNotification, windows]);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const updateDeskSettings = useCallback(
    (next: DeskSettings) => {
      if (next.wallpaper !== deskSettings.wallpaper) {
        pushNotification(`Wallpaper: ${WALLPAPERS[next.wallpaper]}`);
      } else if (next.nightLight !== deskSettings.nightLight) {
        pushNotification(`Night light ${next.nightLight ? "on" : "off"}`);
      } else if (next.dock !== deskSettings.dock) {
        pushNotification(`Dock ${next.dock ? "shown" : "hidden"}`);
      } else if (next.notifications !== deskSettings.notifications) {
        pushNotification(`Desktop tips ${next.notifications ? "on" : "off"}`);
      }
      setDeskSettings(next);
    },
    [deskSettings, pushNotification],
  );

  const applyTheme = useCallback(
    (name: string): boolean => {
      const index = WALLPAPERS.findIndex((item) => item.toLowerCase() === name.toLowerCase());
      if (index < 0) return false;
      if (index !== deskSettings.wallpaper) {
        setDeskSettings((prev) => ({ ...prev, wallpaper: index }));
        pushNotification(`Wallpaper: ${WALLPAPERS[index]}`, "ok");
      }
      return true;
    },
    [deskSettings.wallpaper, pushNotification],
  );

  const handleToggleApp = useCallback(
    (id: AppId) => {
      const wasRemoved = removedApps.includes(id);
      onToggleApp(id);
      const app = findAppMeta(id);
      pushNotification(`${wasRemoved ? "Installed" : "Removed"} ${app?.name ?? id}`, wasRemoved ? "ok" : "info");
    },
    [onToggleApp, pushNotification, removedApps],
  );

  const openText = useCallback(
    (name: string, content: string, path?: string) => {
      setNotesDoc({ path: path ?? null, name, content });
      openWindow("notes");
    },
    [openWindow],
  );

  const openSoftwareApp = useCallback(
    (id: AppId) => {
      setSoftwareFocus(id);
      openWindow("software");
    },
    [openWindow],
  );

  const clearSoftwareFocus = useCallback(() => setSoftwareFocus(null), []);

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>, id: WindowId) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button")) return;
    const win = windows[id];
    if (win.maximized) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: win.x,
      originY: win.y,
    };
    focusWindow(id);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.id === null || drag.pointerId !== event.pointerId) return;
    const dx = (event.clientX - drag.startX) / scaleRef.current;
    const dy = (event.clientY - drag.startY) / scaleRef.current;
    const id = drag.id;
    setWindows((prev) => {
      const win = prev[id];
      const x = clamp(drag.originX + dx, 70 - win.w, SCREEN_W - 70);
      const y = clamp(drag.originY + dy, TOP_H, SCREEN_H - 50);
      if (win.snap) {
        return { ...prev, [id]: { ...win, x, y, snap: null, prev: undefined, prevSnapped: null } };
      }
      return { ...prev, [id]: { ...win, x, y } };
    });
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current.id !== null && dragRef.current.pointerId === event.pointerId) {
      dragRef.current.id = null;
      dragRef.current.pointerId = -1;
    }
  };

  const searchResults = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const list = DOCK_APPS.map((item) => ({
      id: item.id,
      label: item.label,
      title: WINDOW_TITLES[item.id],
      keywords: APP_KEYWORDS[item.id],
    }));
    if (!needle) return list;
    return list.filter((item) =>
      [item.label, item.title, item.keywords, item.id].some((field) => field.toLowerCase().includes(needle)),
    );
  }, [searchQuery]);

  const launchApp = useCallback(
    (id: WindowId) => {
      openWindow(id);
      closeOverlay();
    },
    [closeOverlay, openWindow],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!visible) return;
      const target = event.target as HTMLElement | null;
      const typing =
        !!target && !!target.closest("input, textarea, select, [contenteditable='true']");
      if (event.key === "Escape") {
        if (overlay) {
          event.preventDefault();
          event.stopPropagation();
          closeOverlay();
          return;
        }
        if (isFullscreen) {
          event.preventDefault();
          event.stopPropagation();
          void exitFullscreen();
          return;
        }
        return;
      }
      if (event.ctrlKey && !event.altKey && !event.metaKey && event.code === "Space") {
        if (typing && overlay !== "search") return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) {
          if (overlay === "search") closeOverlay();
          else toggleOverlay("search");
        }
        return;
      }
      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        if (typing) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) {
            snapActive(
              event.key === "ArrowLeft"
                ? "left"
                : event.key === "ArrowRight"
                  ? "right"
                  : event.key === "ArrowUp"
                    ? "maximize"
                    : "restore",
            );
          }
        }
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (typing) return;
      if (event.key === "?") {
        event.preventDefault();
        event.stopPropagation();
        if (overlay === "help") closeOverlay();
        else toggleOverlay("help");
        return;
      }
      if (event.key.toLowerCase() !== "f") return;
      event.preventDefault();
      event.stopPropagation();
      toggleFullscreen();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [closeOverlay, exitFullscreen, isFullscreen, overlay, snapActive, toggleFullscreen, toggleOverlay, visible]);

  const wallpaperClass = WALLPAPER_CLASSES[deskSettings.wallpaper] ?? WALLPAPER_CLASSES[0];
  const dateLabel = clock.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" });
  const fullDateLabel = clock.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const timeLabel = clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const weekNumber = isoWeekNumber(clock);
  const activeWindowLabel =
    active && windows[active].open && !windows[active].minimized ? shortWindowTitle(active) : "Desktop";
  const unreadCount = notifications.filter((entry) => !entry.read).length;
  const openWindowCount = WINDOW_ORDER.filter((id) => windows[id].open).length;
  const clampedSearchIndex = Math.min(searchIndex, Math.max(0, searchResults.length - 1));
  const selectedSearch = searchResults[clampedSearchIndex] ?? null;

  const renderApp = (id: WindowId): ReactNode => {
    if (id === "files") {
      return <FilesApp onOpenText={openText} onOpenAppFile={openSoftwareApp} onNotify={pushNotification} />;
    }
    if (id === "terminal") {
      return (
        <TerminalApp
          openWindow={openWindow}
          setNotesDoc={setNotesDoc}
          onNotify={pushNotification}
          setTheme={applyTheme}
        />
      );
    }
    if (id === "browser") return <BrowserApp />;
    if (id === "video") return <VideoApp />;
    if (id === "software") {
      return (
        <SoftwareApp
          removedApps={removedApps}
          onToggleApp={handleToggleApp}
          focusId={softwareFocus}
          onFocusHandled={clearSoftwareFocus}
          onNotify={pushNotification}
        />
      );
    }
    if (id === "netlab") return <NetworkLabApp onNotify={pushNotification} />;
    if (id === "monitor") return <MonitorApp />;
    if (id === "notes") {
      return (
        <NotesApp
          doc={notesDoc}
          onChange={(content) => setNotesDoc((prev) => ({ ...prev, content }))}
          onSave={async () => {
            if (!notesDoc.path) return true;
            const result = await writeTextFile(notesDoc.path, notesDoc.content);
            if (!result.ok) {
              pushNotification(`Save failed: ${result.error}`, "warn");
              return false;
            }
            return true;
          }}
          onNotify={pushNotification}
        />
      );
    }
    return <SettingsApp settings={deskSettings} onChange={updateDeskSettings} />;
  };

  return (
    <section
      ref={shellRef}
      className={`ext-stage desk-ext${isFullscreen ? " is-fullscreen" : ""}`}
      aria-label="Desktop Mode monitor"
    >
      <span className="ext-cable" aria-hidden="true" />
      <header className="ext-stage__head">
        <span className="ext-stage__tag">
          <i className="ext-dot" aria-hidden="true" />
          USB-C · DP ALT
        </span>
        <span className="ext-stage__actions">
          <span className="ext-stage__meta">DESKTOP MODE / MONITOR</span>
          <button
            ref={headerFsRef}
            type="button"
            className="desk-fs-btn"
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen desktop" : "Use desktop in fullscreen"}
            onClick={toggleFullscreen}
          >
            <span aria-hidden="true">{isFullscreen ? "⤡" : "⛶"}</span>
            {isFullscreen ? "Exit" : "Fullscreen"}
          </button>
        </span>
      </header>

      <div className="desk-unit">
        <div className="desk-bezel">
          <div className="desk-viewport" ref={viewportRef}>
            <div
              className={`desktop-screen ${wallpaperClass}`}
              style={{ transform: `translate(${layout.x}px, ${layout.y}px) scale(${layout.scale})` }}
              onKeyDown={(event) => {
                const target = event.target as HTMLElement;
                event.stopPropagation();
                if (target.closest("input, textarea, select, [contenteditable='true']")) return;
              }}
            >
              <div className="desk-wallpaper" aria-hidden="true">
                <div className="desk-wallpaper__glow" />
                <div className="desk-wallpaper__grid" />
                <div className="desk-wallpaper__frame" />
                <div className="desk-wallpaper__mark">
                  <span className="desk-flipper-logo" aria-hidden="true" />
                </div>
              </div>

              <div className="desk-top">
                <div className="desk-top__left">
                  <span className="desk-top__brand">F</span>
                  <span className="desk-top__active">{activeWindowLabel}</span>
                </div>
                <button
                  type="button"
                  className="desk-top__clock"
                  aria-haspopup="dialog"
                  aria-expanded={overlay === "calendar"}
                  aria-label={`Date and time ${dateLabel} ${timeLabel}. Open calendar and quick settings`}
                  title="Date, time and quick settings"
                  onClick={(event) => toggleOverlay("calendar", event.currentTarget)}
                >
                  <span className="desk-top__mode">Desktop Mode</span>
                  <span className="desk-top__date">{dateLabel}</span>
                  <strong>{timeLabel}</strong>
                </button>
                <div className="desk-top__right">
                  <span className="desk-top__link">USB-C</span>
                  <span className="desk-top__vol">VOL 70</span>
                  <span className="desk-top__batt">87%</span>
                  <button
                    type="button"
                    className="desk-top__icon"
                    aria-haspopup="dialog"
                    aria-expanded={overlay === "notifications"}
                    aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                    title="Notifications"
                    onClick={(event) => toggleOverlay("notifications", event.currentTarget)}
                  >
                    <DeskGlyph id="bell" size={11} />
                    {unreadCount > 0 && (
                      <b className="desk-top__badge" aria-hidden="true">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </b>
                    )}
                  </button>
                  <button
                    type="button"
                    className="desk-top__icon"
                    aria-haspopup="dialog"
                    aria-expanded={overlay === "overview"}
                    aria-label="Window overview"
                    title="Window overview"
                    onClick={(event) => toggleOverlay("overview", event.currentTarget)}
                  >
                    <DeskGlyph id="overview" size={11} />
                  </button>
                  <button
                    type="button"
                    className="desk-top__icon"
                    aria-haspopup="dialog"
                    aria-expanded={overlay === "help"}
                    aria-label="Keyboard shortcuts"
                    title="Keyboard shortcuts (?)"
                    onClick={(event) => toggleOverlay("help", event.currentTarget)}
                  >
                    <DeskGlyph id="help" size={11} />
                  </button>
                  <button
                    ref={topFsRef}
                    type="button"
                    className="desk-top__fs"
                    aria-pressed={isFullscreen}
                    aria-label={isFullscreen ? "Exit fullscreen desktop" : "Use desktop in fullscreen"}
                    title={isFullscreen ? "Exit fullscreen (Esc)" : "Fullscreen (F)"}
                    onClick={toggleFullscreen}
                  >
                    <span aria-hidden="true">{isFullscreen ? "⤡" : "⛶"}</span>
                  </button>
                </div>
              </div>

              <div className="desk-icons">
                <button type="button" onDoubleClick={() => openWindow("files")} onClick={() => openWindow("files")}>
                  <span className="desk-icon__box">
                    <DeskGlyph id="home" size={15} />
                  </span>
                  <span>Home</span>
                </button>
                <button type="button" onClick={() => openText("README.txt", README_TEXT, `${HOME_DIR}/README.txt`)}>
                  <span className="desk-icon__box">
                    <DeskGlyph id="readme" size={15} />
                  </span>
                  <span>README.txt</span>
                </button>
                <button type="button" onClick={() => openWindow("software")} aria-label="Open Software">
                  <span className="desk-icon__box">
                    <DeskGlyph id="software" size={15} />
                  </span>
                  <span>Software</span>
                </button>
                <button type="button" onClick={() => openWindow("netlab")} aria-label="Open Network Lab">
                  <span className="desk-icon__box">
                    <DeskGlyph id="netlab" size={15} />
                  </span>
                  <span>Network Lab</span>
                </button>
                <button type="button" onClick={() => openWindow("files")}>
                  <span className="desk-icon__box">
                    <DeskGlyph id="trash" size={15} />
                  </span>
                  <span>Trash</span>
                </button>
              </div>

              {WINDOW_ORDER.map((id) => {
                const win = windows[id];
                if (!win.open) return null;
                const isActive = active === id && !win.minimized;
                return (
                  <div
                    key={id}
                    data-app={id}
                    className={`desk-window${isActive ? " is-active" : ""}${win.maximized ? " is-maximized" : ""}`}
                    style={{
                      left: win.x,
                      top: win.y,
                      width: win.w,
                      height: win.h,
                      zIndex: win.z,
                      display: win.minimized ? "none" : "flex",
                    }}
                    onPointerDown={() => {
                      if (active !== id) focusWindow(id);
                    }}
                  >
                    <div
                      className="desk-window__bar"
                      onPointerDown={(event) => startDrag(event, id)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      onDoubleClick={(event) => {
                        if (!(event.target as HTMLElement).closest("button")) toggleMaximize(id);
                      }}
                    >
                      <span className="desk-window__icon">
                        <DeskGlyph id={id} size={10} />
                      </span>
                      <span className="desk-window__title">
                        {id === "files" ? "Files — ~" : id === "notes" ? `Notes — ${notesDoc.name}` : WINDOW_TITLES[id]}
                      </span>
                      <button
                        type="button"
                        aria-label={`Minimize ${WINDOW_TITLES[id]}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => minimizeWindow(id)}
                      >
                        –
                      </button>
                      <button
                        type="button"
                        aria-label={`${win.maximized ? "Restore" : "Maximize"} ${WINDOW_TITLES[id]}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => toggleMaximize(id)}
                      >
                        {win.maximized ? "❐" : "▢"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Close ${WINDOW_TITLES[id]}`}
                        className="desk-window__close"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => closeWindow(id)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="desk-window__body">{renderApp(id)}</div>
                  </div>
                );
              })}

              {deskSettings.dock && (
                <nav className="desk-dock" aria-label="Dock">
                  <button
                    type="button"
                    className="desk-dock__launcher"
                    title="Search desktop apps (Ctrl+Space)"
                    aria-label="Search desktop apps"
                    aria-expanded={overlay === "search"}
                    onClick={(event) => toggleOverlay("search", event.currentTarget)}
                  >
                    <span className="desk-flipper-logo desk-flipper-logo--dock" aria-hidden="true" />
                  </button>
                  <span className="desk-dock__sep" aria-hidden="true" />
                  <div className="desk-dock__apps">
                    {DOCK_APPS.map((item) => {
                      const win = windows[item.id];
                      const isActive = active === item.id && win.open && !win.minimized;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.label}
                          aria-label={`Open ${item.label}`}
                          className={`desk-dock__app${isActive ? " is-active" : ""}${win.open ? " is-open" : ""}`}
                          onClick={() => openWindow(item.id)}
                        >
                          <DeskGlyph id={item.id} size={14} />
                          {win.open && <i aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="desk-dock__spacer" aria-hidden="true" />
                  <div className="desk-dock__status" aria-hidden="true">
                    <span>2 / 4</span>
                    <b>
                      <i />
                      <i />
                      <i />
                      <i />
                    </b>
                  </div>
                </nav>
              )}

              {deskSettings.nightLight && <div className="desktop-screen__night" aria-hidden="true" />}
              {deskSettings.notifications && active === null && (
                <div className="desk-toast">Click a dock icon to open an app</div>
              )}

              {overlay && (
                <div
                  className={`desk-overlay-backdrop${overlay === "search" || overlay === "help" ? " desk-overlay-backdrop--modal" : ""}`}
                  aria-hidden="true"
                  onPointerDown={closeOverlay}
                />
              )}

              {overlay === "calendar" && (
                <div className="desk-popover desk-clockpop" role="dialog" aria-label="Date, time and quick settings">
                  <div className="desk-popover__head">
                    <span>Desktop clock</span>
                    <button type="button" className="desk-popover__close" aria-label="Close calendar" onClick={closeOverlay}>
                      ×
                    </button>
                  </div>
                  <strong className="desk-clockpop__time">{timeLabel}</strong>
                  <span className="desk-clockpop__date">{fullDateLabel}</span>
                  <div className="desk-clockpop__meta">
                    <span>ISO week {weekNumber}</span>
                    <span>Up 03:42</span>
                  </div>
                  <div className="desk-clockpop__row">
                    <span>Night light</span>
                    <button
                      type="button"
                      className={`desk-pill${deskSettings.nightLight ? " is-on" : ""}`}
                      aria-pressed={deskSettings.nightLight}
                      onClick={() => updateDeskSettings({ ...deskSettings, nightLight: !deskSettings.nightLight })}
                    >
                      {deskSettings.nightLight ? "On" : "Off"}
                    </button>
                  </div>
                  <p className="desk-popover__foot">USB-C DP Alt · 2560×1600 @ 120 Hz</p>
                </div>
              )}

              {overlay === "notifications" && (
                <div className="desk-popover desk-notify" role="dialog" aria-label="Notifications">
                  <div className="desk-popover__head">
                    <strong>Notifications</strong>
                    <span className="desk-popover__actions">
                      <button
                        type="button"
                        className="desk-popover__action"
                        disabled={notifications.length === 0}
                        onClick={clearNotifications}
                      >
                        Clear all
                      </button>
                      <button
                        type="button"
                        className="desk-popover__close"
                        aria-label="Close notifications"
                        onClick={closeOverlay}
                      >
                        ×
                      </button>
                    </span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="desk-popover__empty">No notifications yet. Open an app or run a terminal command.</p>
                  ) : (
                    <ul className="desk-notify__list">
                      {[...notifications].reverse().map((item) => (
                        <li key={item.id} className={`desk-notify__item desk-notify__item--${item.kind}`}>
                          <span className="desk-notify__dot" aria-hidden="true" />
                          <span className="desk-notify__text">{item.text}</span>
                          <time>{item.time}</time>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="desk-popover__foot">Session activity · last 12 actions</p>
                </div>
              )}

              {overlay === "overview" && (
                <div className="desk-popover desk-overview" role="dialog" aria-label="Window overview">
                  <div className="desk-popover__head">
                    <strong>Windows</strong>
                    <span className="desk-overview__headmeta">
                      <span className="desk-overview__count">{openWindowCount} open</span>
                      <button
                        type="button"
                        className="desk-popover__close"
                        aria-label="Close window overview"
                        onClick={closeOverlay}
                      >
                        ×
                      </button>
                    </span>
                  </div>
                  <ul className="desk-overview__list">
                    {WINDOW_ORDER.map((id) => {
                      const win = windows[id];
                      const stateLabel = !win.open
                        ? "Closed"
                        : win.minimized
                          ? "Minimized"
                          : active === id
                            ? "Active"
                            : "Open";
                      return (
                        <li key={id} className={`desk-overview__item${win.open && !win.minimized ? " is-open" : ""}`}>
                          <span className="desk-overview__app">
                            <span className="desk-overview__icon">
                              <DeskGlyph id={id} size={11} />
                            </span>
                            <span>
                              <strong>{shortWindowTitle(id)}</strong>
                              <em>{stateLabel}</em>
                            </span>
                          </span>
                          <span className="desk-overview__actions">
                            <button
                              type="button"
                              onClick={() => launchApp(id)}
                              aria-label={`${win.open ? "Focus" : "Open"} ${shortWindowTitle(id)}`}
                            >
                              {win.open ? "Focus" : "Open"}
                            </button>
                            <button
                              type="button"
                              disabled={!win.open || win.minimized}
                              onClick={() => minimizeWindow(id)}
                              aria-label={`Minimize ${shortWindowTitle(id)}`}
                            >
                              –
                            </button>
                            <button
                              type="button"
                              disabled={!win.open}
                              onClick={() => closeWindow(id)}
                              aria-label={`Close ${shortWindowTitle(id)}`}
                            >
                              ×
                            </button>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="desk-overview__foot">
                    <button
                      type="button"
                      className={`desk-overview__showdesk${desktopShown ? " is-on" : ""}`}
                      aria-pressed={desktopShown}
                      onClick={toggleShowDesktop}
                    >
                      {desktopShown ? "Restore windows" : "Show desktop"}
                    </button>
                    <span>Alt+←/→ snap · Alt+↑ max</span>
                  </div>
                </div>
              )}

              {overlay === "search" && (
                <div className="desk-modal desk-search" role="dialog" aria-modal="true" aria-label="Desktop search">
                  <div className="desk-search__inputwrap">
                    <span className="desk-search__glyph">
                      <DeskGlyph id="search" size={12} />
                    </span>
                    <input
                      ref={searchInputRef}
                      className="desk-search__input"
                      autoFocus
                      value={searchQuery}
                      placeholder={`Search ${DOCK_APPS.length} desktop apps…`}
                      spellCheck={false}
                      autoComplete="off"
                      aria-label="Search desktop apps"
                      role="combobox"
                      aria-expanded="true"
                      aria-controls="desk-search-results"
                      aria-autocomplete="list"
                      aria-activedescendant={selectedSearch ? `desk-search-opt-${selectedSearch.id}` : undefined}
                      onChange={(event) => {
                        setSearchQuery(event.target.value);
                        setSearchIndex(0);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown") {
                          event.preventDefault();
                          setSearchIndex((prev) => Math.min(Math.max(0, searchResults.length - 1), prev + 1));
                        } else if (event.key === "ArrowUp") {
                          event.preventDefault();
                          setSearchIndex((prev) => Math.max(0, prev - 1));
                        } else if (event.key === "Enter") {
                          event.preventDefault();
                          if (selectedSearch) launchApp(selectedSearch.id);
                        }
                      }}
                    />
                  </div>
                  <div id="desk-search-results" className="desk-search__results" role="listbox" aria-label="Desktop apps">
                    {searchResults.length === 0 ? (
                      <p className="desk-search__empty">No apps match “{searchQuery.trim()}”.</p>
                    ) : (
                      searchResults.map((item, index) => (
                        <button
                          key={item.id}
                          id={`desk-search-opt-${item.id}`}
                          type="button"
                          role="option"
                          aria-selected={index === clampedSearchIndex}
                          className={`desk-search__item${index === clampedSearchIndex ? " is-selected" : ""}`}
                          onMouseEnter={() => setSearchIndex(index)}
                          onClick={() => launchApp(item.id)}
                        >
                          <span className="desk-search__icon">
                            <DeskGlyph id={item.id} size={12} />
                          </span>
                          <span className="desk-search__label">{item.label}</span>
                          <span className="desk-search__meta">{item.keywords}</span>
                          {index === clampedSearchIndex && (
                            <span className="desk-search__enter" aria-hidden="true">
                              ↵
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="desk-search__foot">
                    <span>
                      <kbd>↑</kbd>
                      <kbd>↓</kbd> select
                    </span>
                    <span>
                      <kbd>↵</kbd> open
                    </span>
                    <span>
                      <kbd>Esc</kbd> close
                    </span>
                  </div>
                </div>
              )}

              {overlay === "help" && (
                <div className="desk-modal desk-help" role="dialog" aria-modal="true" aria-labelledby="desk-help-title">
                  <div className="desk-modal__head">
                    <strong id="desk-help-title">Keyboard shortcuts</strong>
                    <button
                      type="button"
                      className="desk-popover__close"
                      aria-label="Close keyboard shortcuts"
                      onClick={closeOverlay}
                      autoFocus
                    >
                      ×
                    </button>
                  </div>
                  <dl className="desk-help__list">
                    <div>
                      <dt><kbd>F</kbd></dt>
                      <dd>Toggle desktop fullscreen</dd>
                    </div>
                    <div>
                      <dt><kbd>Esc</kbd></dt>
                      <dd>Exit fullscreen or close this panel</dd>
                    </div>
                    <div>
                      <dt><kbd>Alt</kbd> + <kbd>←</kbd> / <kbd>→</kbd></dt>
                      <dd>Snap active window left or right</dd>
                    </div>
                    <div>
                      <dt><kbd>Alt</kbd> + <kbd>↑</kbd></dt>
                      <dd>Maximize active window</dd>
                    </div>
                    <div>
                      <dt><kbd>Alt</kbd> + <kbd>↓</kbd></dt>
                      <dd>Restore active window</dd>
                    </div>
                    <div>
                      <dt><kbd>Ctrl</kbd> + <kbd>Space</kbd></dt>
                      <dd>Search desktop apps</dd>
                    </div>
                    <div>
                      <dt><kbd>?</kbd></dt>
                      <dd>Show this shortcut list</dd>
                    </div>
                    <div>
                      <dt>Double-click</dt>
                      <dd>Maximize a window title bar</dd>
                    </div>
                  </dl>
                  <p className="desk-modal__foot">The dock launcher also opens app search.</p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="desk-stand__neck" aria-hidden="true" />
        <div className="desk-stand__foot" aria-hidden="true" />
      </div>

      <p className="ext-stage__hint">
        DOCK · DRAG TITLE BARS · CTRL+SPACE SEARCH · ALT+ARROWS SNAP · F FULLSCREEN · ? HELP
      </p>
    </section>
  );
}
