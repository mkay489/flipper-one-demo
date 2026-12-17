import { OS_PROFILES } from "./data";
import { createTvState } from "./tv";
import type {
  BootState,
  DemoState,
  Key,
  OSProfileId,
  ProfileEntry,
  SnapshotEntry,
} from "./types";

const MAX_NAME = 18;

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function timeStamp(_now: number): string {
  // Action timestamps use performance.now(); snapshot names use the wall clock.
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}_${pad2(d.getHours())}-${pad2(d.getMinutes())}`;
}

function truncateName(value: string, max = MAX_NAME): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max).trimEnd();
}

function uniqueName(profiles: ProfileEntry[], desired: string, ignoreId?: string): string {
  const base = truncateName(desired);
  const existing = new Set(
    profiles.filter((profile) => profile.id !== ignoreId).map((profile) => profile.name.toLowerCase()),
  );
  if (!existing.has(base.toLowerCase())) return base;
  for (let n = 2; n < 100; n += 1) {
    const suffix = ` ${n}`;
    const candidate = `${truncateName(base, MAX_NAME - suffix.length)}${suffix}`;
    if (!existing.has(candidate.toLowerCase())) return candidate;
  }
  return base;
}

function stockTemplate(base: OSProfileId): ProfileEntry {
  const profile = OS_PROFILES.find((item) => item.id === base) ?? OS_PROFILES[0];
  return {
    id: profile.id,
    base: profile.id,
    name: profile.name,
    short: profile.short,
    tag: profile.tag,
    detail: profile.detail,
    icon: profile.icon,
    phases: [profile.phases[0], profile.phases[1], profile.phases[2]],
    stock: true,
  };
}

function snapshotSize(base: OSProfileId): number {
  if (base === "desktop") return 2410;
  if (base === "media") return 1980;
  return 1120;
}

function stockSnapshots(profiles: ProfileEntry[], now: number): SnapshotEntry[] {
  return profiles
    .filter((profile) => profile.stock)
    .map((profile, index) => ({
      id: `stock-${profile.id}`,
      name: `${profile.name.replace(/\s+/g, "_")}_stock`,
      sourceId: profile.id,
      sourceName: profile.name,
      base: profile.base,
      createdAt: now - (index + 1) * 86_400_000,
      sizeMb: snapshotSize(profile.base),
      kind: "stock" as const,
    }));
}

/** Stock profiles plus user profiles and snapshots (Handheld OS profile layer). */
export function createBootProfiles(): ProfileEntry[] {
  return OS_PROFILES.map((profile) => stockTemplate(profile.id));
}

export function createBootState(now: number): BootState {
  const profiles = createBootProfiles();
  return {
    panel: "menu",
    cursor: 0,
    defaultId: "normal",
    storage: "ufs",
    kernel: "mainline",
    video: "default",
    nextCustomId: 1,
    snapshots: stockSnapshots(profiles, now),
    snapshotCursor: 0,
    modeCursor: 0,
    modeStep: 0,
    modeStartedAt: 0,
    modeOption: 0,
    modeLines: [],
  };
}

function press(state: DemoState, key: Key, now: number): DemoState {
  return { ...state, pressedKey: key, pressedUntil: now + 140 };
}

function withBoot(state: DemoState, patch: Partial<BootState>): DemoState {
  return { ...state, boot: { ...state.boot, ...patch } };
}

function withToast(state: DemoState, text: string, now: number, ms = 1400): DemoState {
  return { ...state, toast: { text, until: now + ms } };
}

function enterMcu(state: DemoState): DemoState {
  return {
    ...state,
    powered: "mcu",
    modal: null,
    toast: null,
    switcher: { open: false, index: 0 },
    pressedKey: null,
    pressedUntil: 0,
    boot: {
      ...state.boot,
      panel: "menu",
      modeCursor: 0,
      modeStep: 0,
      modeStartedAt: 0,
      modeOption: 0,
      modeLines: [],
    },
  };
}

function enterRecovery(state: DemoState, now: number): DemoState {
  return {
    ...state,
    powered: "recovery",
    modal: null,
    toast: null,
    switcher: { open: false, index: 0 },
    pressedKey: null,
    pressedUntil: 0,
    boot: {
      ...state.boot,
      modeCursor: 0,
      modeStep: 0,
      modeStartedAt: now,
      modeOption: 0,
      modeLines: [],
    },
  };
}

function enterInstaller(state: DemoState, now: number): DemoState {
  return {
    ...state,
    powered: "installer",
    modal: null,
    toast: null,
    switcher: { open: false, index: 0 },
    pressedKey: null,
    pressedUntil: 0,
    boot: {
      ...state.boot,
      modeCursor: 0,
      modeStep: 0,
      modeStartedAt: now,
      modeOption: 0,
      modeLines: [],
    },
  };
}

function backToBootMenu(state: DemoState, now: number, text?: string): DemoState {
  const index = clamp(state.bootMenuIndex, 0, Math.max(0, state.profiles.length - 1));
  return {
    ...state,
    powered: "bootmenu",
    modal: null,
    toast: text ? { text, until: now + 1700 } : null,
    switcher: { open: false, index: 0 },
    pressedKey: null,
    pressedUntil: 0,
    boot: {
      ...state.boot,
      panel: "menu",
      cursor: index,
      snapshotCursor: clamp(state.boot.snapshotCursor, 0, Math.max(0, state.boot.snapshots.length - 1)),
      modeCursor: 0,
      modeStep: 0,
      modeStartedAt: 0,
      modeOption: 0,
      modeLines: [],
    },
  };
}

function bootSelected(state: DemoState, now: number): DemoState {
  const profiles = state.profiles;
  if (profiles.length === 0) return state;
  const index = clamp(state.bootMenuIndex, 0, profiles.length - 1);
  const entry = profiles[index];
  const effectiveBase: OSProfileId = state.boot.video === "nogfx" ? "nogfx" : entry.base;
  return {
    ...state,
    powered: "boot",
    bootStartedAt: now,
    bootReason: "boot",
    bootProfile: effectiveBase,
    bootProfileName: entry.name,
    activeProfile: effectiveBase,
    activeProfileName: entry.name,
    activeEntryId: entry.id,
    route: { name: "home" },
    history: [],
    cursor: 0,
    cursors: {},
    openApps: [],
    switcher: { open: false, index: 0 },
    modal: null,
    toast: null,
    pressedKey: null,
    pressedUntil: 0,
    ptt: false,
    tv: createTvState(now),
    boot: {
      ...state.boot,
      panel: "menu",
      modeCursor: 0,
      modeStep: 0,
      modeStartedAt: 0,
      modeOption: 0,
      modeLines: [],
    },
  };
}

// ---------------------------------------------------------------------------
// Panel: boot menu
// ---------------------------------------------------------------------------

function handleMenuPanel(state: DemoState, key: Key, now: number): DemoState {
  const count = state.profiles.length;
  const selected = clamp(state.bootMenuIndex, 0, Math.max(0, count - 1));
  switch (key) {
    case "up":
      if (count <= 0) return state;
      return { ...state, bootMenuIndex: (selected - 1 + count) % count };
    case "down":
      if (count <= 0) return state;
      return { ...state, bootMenuIndex: (selected + 1) % count };
    case "ok":
    case "run":
      return bootSelected(state, now);
    case "view":
      return withBoot(state, { panel: "options", cursor: 0 });
    case "edit":
      return withBoot(state, { panel: "manage", cursor: selected });
    case "back":
      return withBoot(state, { panel: "snapshots", snapshotCursor: 0 });
    case "power":
      return enterMcu(state);
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Panel: profile manager
// ---------------------------------------------------------------------------

function cloneProfile(state: DemoState, now: number, index: number): DemoState {
  const entry = state.profiles[index];
  if (!entry) return state;
  const id = `custom-${state.boot.nextCustomId}`;
  const name = uniqueName(state.profiles, `${entry.name} Copy`);
  const clone: ProfileEntry = { ...entry, id, name, stock: false };
  const profiles = [...state.profiles, clone];
  const newIndex = profiles.length - 1;
  return withToast(
    {
      ...state,
      profiles,
      bootMenuIndex: newIndex,
      boot: { ...state.boot, nextCustomId: state.boot.nextCustomId + 1, cursor: newIndex },
    },
    `Cloned as ${name}`,
    now,
  );
}

function renameProfile(state: DemoState, now: number, index: number): DemoState {
  const entry = state.profiles[index];
  if (!entry) return state;
  const cleanRaw = entry.name
    .replace(/ (Lab|Test|Work)( \d+)?$/, "")
    .replace(/ (Copy|from snap)( \d+)?$/, "")
    .replace(/ \d+$/, "");
  // Leave room for the longest rename suffix so long names still change.
  const clean = truncateName(cleanRaw, MAX_NAME - 4);
  let desired: string;
  if (/ Lab( \d+)?$/.test(entry.name)) desired = `${clean} Test`;
  else if (/ Test( \d+)?$/.test(entry.name)) desired = `${clean} Work`;
  else if (/ Work( \d+)?$/.test(entry.name)) desired = clean;
  else desired = `${clean} Lab`;
  let candidate = uniqueName(state.profiles, desired, entry.id);
  if (candidate === entry.name) candidate = uniqueName(state.profiles, `${truncateName(clean, MAX_NAME - 6)} Lab 2`, entry.id);
  if (candidate === entry.name) candidate = uniqueName(state.profiles, `${truncateName(clean, MAX_NAME - 2)} 2`, entry.id);
  const profiles = state.profiles.map((profile, i) => (i === index ? { ...profile, name: candidate } : profile));
  const activeProfileName = state.activeEntryId === entry.id ? candidate : state.activeProfileName;
  return withToast(
    {
      ...state,
      profiles,
      activeProfileName,
      bootProfileName: state.activeEntryId === entry.id ? candidate : state.bootProfileName,
    },
    `Renamed to ${candidate}`,
    now,
  );
}

function deleteProfile(state: DemoState, now: number, index: number): DemoState {
  const entry = state.profiles[index];
  if (!entry) return state;
  if (entry.stock) return withToast(state, "Stock profile is protected", now, 1300);
  const profiles = state.profiles.filter((_, i) => i !== index);
  if (profiles.length === 0) return state;
  const newIndex = clamp(index, 0, profiles.length - 1);
  const fallback = profiles.find((profile) => profile.stock) ?? profiles[0];
  const defaultId = state.boot.defaultId === entry.id ? fallback.id : state.boot.defaultId;
  let activeEntryId = state.activeEntryId;
  let activeProfileName = state.activeProfileName;
  if (activeEntryId === entry.id) {
    activeEntryId = fallback.id;
    activeProfileName = fallback.name;
  }
  return withToast(
    {
      ...state,
      profiles,
      bootMenuIndex: newIndex,
      activeEntryId,
      activeProfileName,
      boot: { ...state.boot, cursor: newIndex, defaultId },
    },
    `Deleted ${entry.name}`,
    now,
    1300,
  );
}

function handleManagePanel(state: DemoState, key: Key, now: number): DemoState {
  const profiles = state.profiles;
  if (profiles.length === 0) return withBoot(state, { panel: "menu" });
  const cursor = clamp(state.boot.cursor, 0, profiles.length - 1);
  const entry = profiles[cursor];
  switch (key) {
    case "up":
    case "down": {
      const next = (cursor + (key === "up" ? -1 : 1) + profiles.length) % profiles.length;
      return {
        ...state,
        bootMenuIndex: next,
        boot: { ...state.boot, cursor: next },
      };
    }
    case "ok": {
      const boot = { ...state.boot, defaultId: entry.id };
      return withToast({ ...state, boot }, `Default: ${entry.name}`, now, 1200);
    }
    case "view":
      return cloneProfile(state, now, cursor);
    case "edit":
      return renameProfile(state, now, cursor);
    case "esc":
      return deleteProfile(state, now, cursor);
    case "back":
      return withBoot(state, { panel: "menu", cursor: clamp(state.bootMenuIndex, 0, profiles.length - 1) });
    case "run":
      return bootSelected(state, now);
    case "power":
      return enterMcu(state);
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Panel: snapshots
// ---------------------------------------------------------------------------

function createSnapshot(state: DemoState, now: number): DemoState {
  const profiles = state.profiles;
  if (profiles.length === 0) return state;
  const profile = profiles[clamp(state.bootMenuIndex, 0, profiles.length - 1)];
  const baseName = `@${profile.name.replace(/\s+/g, "")}_${timeStamp(now)}`;
  let name = baseName;
  for (let n = 2; state.boot.snapshots.some((snap) => snap.name === name) && n < 50; n += 1) {
    name = `${baseName}_${n}`;
  }
  const snapshot: SnapshotEntry = {
    id: `snap-${Math.floor(now)}-${state.boot.snapshots.length}`,
    name,
    sourceId: profile.id,
    sourceName: profile.name,
    base: profile.base,
    createdAt: now,
    sizeMb: snapshotSize(profile.base),
    kind: "manual",
  };
  const snapshots = [...state.boot.snapshots, snapshot];
  return withToast(
    withBoot(state, { snapshots, snapshotCursor: snapshots.length - 1, nextCustomId: state.boot.nextCustomId }),
    "Snapshot created",
    now,
    1300,
  );
}

function restoreSnapshot(state: DemoState, now: number, snapshot: SnapshotEntry): DemoState {
  const sourceIndex = state.profiles.findIndex((profile) => profile.id === snapshot.sourceId);
  if (sourceIndex >= 0) {
    const profiles = state.profiles.map((profile, i) =>
      i === sourceIndex ? { ...profile, base: snapshot.base } : profile,
    );
    const restored = profiles[sourceIndex];
    return withToast(
      {
        ...state,
        profiles,
        activeProfileName: state.activeEntryId === restored.id ? restored.name : state.activeProfileName,
      },
      `Restored ${snapshot.name}`,
      now,
      1600,
    );
  }
  const template = stockTemplate(snapshot.base);
  const id = `custom-${state.boot.nextCustomId}`;
  const name = uniqueName(state.profiles, `${snapshot.sourceName} Restored`);
  const entry: ProfileEntry = {
    ...template,
    id,
    name,
    base: snapshot.base,
    stock: false,
  };
  const profiles = [...state.profiles, entry];
  const index = profiles.length - 1;
  return withToast(
    {
      ...state,
      profiles,
      bootMenuIndex: index,
      boot: { ...state.boot, nextCustomId: state.boot.nextCustomId + 1, cursor: index },
    },
    `Restored as ${name}`,
    now,
    1600,
  );
}

function profileFromSnapshot(state: DemoState, now: number, snapshot: SnapshotEntry): DemoState {
  const template = stockTemplate(snapshot.base);
  const id = `custom-${state.boot.nextCustomId}`;
  const name = uniqueName(state.profiles, `${snapshot.sourceName} from snap`);
  const entry: ProfileEntry = {
    ...template,
    id,
    name,
    base: snapshot.base,
    stock: false,
  };
  const profiles = [...state.profiles, entry];
  const index = profiles.length - 1;
  return withToast(
    {
      ...state,
      profiles,
      bootMenuIndex: index,
      boot: { ...state.boot, nextCustomId: state.boot.nextCustomId + 1, cursor: index },
    },
    `Profile created: ${name}`,
    now,
    1600,
  );
}

function handleSnapshotsPanel(state: DemoState, key: Key, now: number): DemoState {
  const snapshots = state.boot.snapshots;
  const cursor = snapshots.length > 0 ? clamp(state.boot.snapshotCursor, 0, snapshots.length - 1) : 0;
  const snapshot = snapshots[cursor];
  switch (key) {
    case "up":
    case "down": {
      if (!snapshot) return state;
      const next = (cursor + (key === "up" ? -1 : 1) + snapshots.length) % snapshots.length;
      return withBoot(state, { snapshotCursor: next });
    }
    case "view":
      return createSnapshot(state, now);
    case "ok":
      return snapshot ? restoreSnapshot(state, now, snapshot) : state;
    case "edit":
      return snapshot ? profileFromSnapshot(state, now, snapshot) : state;
    case "esc": {
      if (!snapshot) return state;
      if (snapshot.kind === "stock") return withToast(state, "Stock snapshot is protected", now, 1300);
      const nextSnapshots = snapshots.filter((_, i) => i !== cursor);
      return withToast(
        withBoot(state, {
          snapshots: nextSnapshots,
          snapshotCursor: clamp(cursor, 0, Math.max(0, nextSnapshots.length - 1)),
        }),
        "Snapshot deleted",
        now,
        1300,
      );
    }
    case "back":
      return withBoot(state, { panel: "menu", cursor: clamp(state.bootMenuIndex, 0, Math.max(0, state.profiles.length - 1)) });
    case "run":
      return bootSelected(state, now);
    case "power":
      return enterMcu(state);
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Panel: boot options
// ---------------------------------------------------------------------------

function adjustOption(state: DemoState, cursor: number, dir: -1 | 1, now: number): DemoState {
  const boot = state.boot;
  switch (cursor) {
    case 0: {
      const profiles = state.profiles;
      if (profiles.length === 0) return state;
      const current = profiles.findIndex((profile) => profile.id === boot.defaultId);
      const next = ((current < 0 ? 0 : current) + dir + profiles.length) % profiles.length;
      const entry = profiles[next];
      return withToast(
        {
          ...state,
          bootMenuIndex: next,
          boot: { ...boot, defaultId: entry.id, cursor: 0 },
        },
        `Default: ${entry.name}`,
        now,
        1200,
      );
    }
    case 1: {
      const storage = boot.storage === "ufs" ? "sd" : "ufs";
      return withToast(withBoot(state, { storage }), storage === "ufs" ? "Boot storage: UFS" : "Boot storage: microSD", now, 1200);
    }
    case 2: {
      const kernel = boot.kernel === "mainline" ? "bsp" : "mainline";
      return withToast(withBoot(state, { kernel }), kernel === "mainline" ? "Kernel: Mainline 7.0" : "Kernel: Rockchip BSP 6.1", now, 1200);
    }
    case 3: {
      const order: Array<BootState["video"]> = ["default", "dp4k", "nogfx"];
      const current = order.indexOf(boot.video);
      const next = order[(current + dir + order.length) % order.length];
      const label = next === "default" ? "Video: HDMI + eDP" : next === "dp4k" ? "Video: 4K USB-DP" : "Video: No Graphics";
      return withToast(withBoot(state, { video: next }), label, now, 1300);
    }
    default:
      return state;
  }
}

function handleOptionsPanel(state: DemoState, key: Key, now: number): DemoState {
  const cursor = clamp(state.boot.cursor, 0, 6);
  switch (key) {
    case "up":
      return withBoot(state, { cursor: (cursor - 1 + 7) % 7 });
    case "down":
      return withBoot(state, { cursor: (cursor + 1) % 7 });
    case "left":
      if (cursor <= 3) return adjustOption(state, cursor, -1, now);
      return state;
    case "right":
      if (cursor <= 3) return adjustOption(state, cursor, 1, now);
      return state;
    case "ok":
    case "run":
      if (cursor <= 3) return adjustOption(state, cursor, 1, now);
      if (cursor === 4) return enterRecovery(state, now);
      if (cursor === 5) return enterInstaller(state, now);
      if (cursor === 6) return enterMcu(state);
      return state;
    case "back":
      return withBoot(state, { panel: "menu", cursor: clamp(state.bootMenuIndex, 0, Math.max(0, state.profiles.length - 1)) });
    case "power":
      return enterMcu(state);
    default:
      return state;
  }
}

function handleBootMenuKey(state: DemoState, key: Key, now: number): DemoState {
  switch (state.boot.panel) {
    case "menu":
      return handleMenuPanel(state, key, now);
    case "manage":
      return handleManagePanel(state, key, now);
    case "snapshots":
      return handleSnapshotsPanel(state, key, now);
    case "options":
      return handleOptionsPanel(state, key, now);
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// MCU power-bank mode
// ---------------------------------------------------------------------------

function handleMcuKey(state: DemoState, key: Key, now: number): DemoState {
  const pressed = press(state, key, now);
  if (key === "power" || key === "ok" || key === "run") {
    return backToBootMenu(pressed, now);
  }
  return pressed;
}

// ---------------------------------------------------------------------------
// Recovery OS
// ---------------------------------------------------------------------------

const REINSTALL_LINES = [
  "Detect UFS logical units ... ok",
  "Mount snapshot bundle ... ok",
  "Verify SHA-256 checksum ... ok",
  "Restore system subvolumes ... ok",
  "Finalise boot entries ... ok",
];

const RESTORE_LINES = [
  "Locate newest snapshot ... ok",
  "Restore profile subvolume ... ok",
  "Rebuild boot entries ... ok",
];

function handleRecoveryKey(state: DemoState, key: Key, now: number): DemoState {
  const pressed = press(state, key, now);
  const boot = state.boot;
  if (boot.modeStep > 0) return pressed;
  if (boot.modeOption === 1) {
    // Recovery shell: any key closes it.
    return withBoot(pressed, { modeOption: 0, modeStep: 0, modeLines: [] });
  }
  const cursor = clamp(boot.modeCursor, 0, 3);
  switch (key) {
    case "up":
      return withBoot(pressed, { modeCursor: (cursor - 1 + 4) % 4 });
    case "down":
      return withBoot(pressed, { modeCursor: (cursor + 1) % 4 });
    case "ok":
    case "run": {
      if (cursor === 0) {
        return withBoot(pressed, {
          modeCursor: 0,
          modeStep: 1,
          modeStartedAt: now,
          modeOption: 2,
          modeLines: [REINSTALL_LINES[0]],
        });
      }
      if (cursor === 1) {
        return withBoot(pressed, {
          modeCursor: 1,
          modeStep: 1,
          modeStartedAt: now,
          modeOption: 3,
          modeLines: [RESTORE_LINES[0]],
        });
      }
      if (cursor === 2) {
        return withBoot(pressed, { modeCursor: 2, modeStep: 0, modeOption: 1, modeLines: [] });
      }
      return backToBootMenu(pressed, now);
    }
    case "back":
    case "esc":
    case "power":
      return backToBootMenu(pressed, now);
    default:
      return pressed;
  }
}

function tickRecovery(state: DemoState, now: number): DemoState | null {
  const boot = state.boot;
  const reinstall = boot.modeOption === 2;
  const lines = reinstall ? REINSTALL_LINES : RESTORE_LINES;
  const totalSteps = lines.length;
  const stepMs = reinstall ? 500 : 450;
  const duration = reinstall ? 2700 : 1500;
  const elapsed = Math.max(0, now - boot.modeStartedAt);
  if (elapsed >= duration) {
    return backToBootMenu(
      { ...state, toast: null },
      now,
      reinstall ? "Recovery: reinstall complete" : "Recovery: profile restored",
    );
  }
  const step = clamp(1 + Math.floor(elapsed / stepMs), 1, totalSteps);
  const shown = lines.slice(0, step);
  if (step !== boot.modeStep || shown.length !== boot.modeLines.length) {
    return { ...state, boot: { ...boot, modeStep: step, modeLines: shown } };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Handheld OS installer
// ---------------------------------------------------------------------------

const INSTALL_LINES = [
  "Detect UFS logical units ... ok",
  "Fetch release-candidate bundle ... ok",
  "Verify SHA-256 checksum ... ok",
  "Install rootfs via btrfs receive ... ok",
  "Write U-Boot A/B LUs ... ok",
  "Write boot menu + recovery FIT ... ok",
  "Update MCU firmware ... ok",
];

function handleInstallerKey(state: DemoState, key: Key, now: number): DemoState {
  const pressed = press(state, key, now);
  const boot = state.boot;
  if (boot.modeStep > 0) {
    if (key === "back" || key === "esc") return backToBootMenu(pressed, now, "Installer cancelled");
    return pressed;
  }
  const cursor = clamp(boot.modeCursor, 0, 3);
  const toggleTarget = () => {
    const storage: BootState["storage"] = boot.storage === "ufs" ? "sd" : "ufs";
    return withBoot(pressed, { storage });
  };
  const toggleMode = () => {
    const modeOption = boot.modeOption === 0 ? 1 : 0;
    return withBoot(pressed, { modeOption });
  };
  switch (key) {
    case "up":
      return withBoot(pressed, { modeCursor: (cursor - 1 + 4) % 4 });
    case "down":
      return withBoot(pressed, { modeCursor: (cursor + 1) % 4 });
    case "left":
    case "right":
      if (cursor === 0) return toggleTarget();
      return toggleMode();
    case "ok":
    case "run": {
      if (cursor === 0) return toggleTarget();
      if (cursor === 1) return toggleMode();
      if (cursor === 2) {
        const target = boot.storage === "ufs" ? "UFS logical units" : "microSD card";
        return withBoot(pressed, {
          modeStep: 1,
          modeStartedAt: now,
          modeLines: [`Detect ${target} ... ok`],
        });
      }
      return backToBootMenu(pressed, now);
    }
    case "back":
    case "esc":
    case "power":
      return backToBootMenu(pressed, now);
    default:
      return pressed;
  }
}

function tickInstaller(state: DemoState, now: number): DemoState | null {
  const boot = state.boot;
  const stepMs = 450;
  const totalSteps = INSTALL_LINES.length;
  const duration = 3400;
  const elapsed = Math.max(0, now - boot.modeStartedAt);
  if (elapsed >= duration) {
    const text = boot.modeOption === 1 ? "Install complete: reboot to boot" : "Dry-run OK: nothing written";
    return backToBootMenu({ ...state, toast: null }, now, text);
  }
  const step = clamp(1 + Math.floor(elapsed / stepMs), 1, totalSteps);
  const targetLine =
    boot.storage === "ufs" ? "Detect UFS logical units ... ok" : "Detect microSD card ... ok";
  const lines = [targetLine, ...INSTALL_LINES.slice(1)];
  const shown = lines.slice(0, step);
  if (step !== boot.modeStep || shown.length !== boot.modeLines.length) {
    return { ...state, boot: { ...boot, modeStep: step, modeLines: shown } };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Public entry points
// ---------------------------------------------------------------------------

/**
 * Handle keys for bootmenu, MCU power-bank, recovery and installer modes.
 * `powerLong` (off) is handled by the engine before this is called.
 */
export function handleBootKey(state: DemoState, key: Key, now: number): DemoState {
  const pressed = press(state, key, now);
  switch (state.powered) {
    case "bootmenu":
      return handleBootMenuKey(pressed, key, now);
    case "mcu":
      return handleMcuKey(state, key, now);
    case "recovery":
      return handleRecoveryKey(state, key, now);
    case "installer":
      return handleInstallerKey(state, key, now);
    default:
      return state;
  }
}

export function tickBootModes(state: DemoState, now: number): DemoState | null {
  if (state.powered === "recovery" && state.boot.modeStep > 0) return tickRecovery(state, now);
  if (state.powered === "installer" && state.boot.modeStep > 0) return tickInstaller(state, now);
  return null;
}
