import { TV_DEFAULT_SETTINGS, TV_SECTIONS, TV_SETTINGS_ROWS } from "./data";
import { labToast } from "./lab/contract";
import type { DemoState, TvAction, TvState } from "./types";

const SLEEP_ROW = 6;
const SLEEP_MINUTES = [0, 1, 5, 15, 30];
const MINUTE_MS = 60_000;

function itemKey(tv: TvState): string {
  return `${tv.section}:${tv.index}`;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function setSleepSetting(tv: TvState, value: number): TvState {
  const values = [...tv.settingValues];
  values[SLEEP_ROW] = value;
  return { ...tv, settingValues: values, sleepDeadline: 0 };
}

function clearSleepTimer(tv: TvState): TvState {
  if (tv.sleepDeadline === 0 && (tv.settingValues[SLEEP_ROW] ?? 0) === 0) return tv;
  return setSleepSetting(tv, 0);
}

/** Save a video position so the next open can resume where playback stopped. */
function saveVideoProgress(tv: TvState, type: "save" | "clear" = "save"): TvState {
  const section = TV_SECTIONS[tv.section];
  const item = section?.items[tv.index];
  if (!item || item.kind !== "video") return tv;
  const key = itemKey(tv);
  const duration = Math.max(1, tv.duration || item.duration || 600);
  const progress = { ...tv.progress };
  if (type === "clear") {
    delete progress[key];
  } else if (tv.position > 5 && tv.position < duration - 5) {
    progress[key] = tv.position;
  } else {
    delete progress[key];
  }
  return { ...tv, progress };
}

export function createTvState(now: number): TvState {
  return {
    section: 0,
    focus: "sidebar",
    index: 0,
    mode: "browse",
    playing: false,
    position: 0,
    duration: 0,
    volume: 70,
    photoElapsed: 0,
    lastTickAt: now,
    addons: [true, true, true, true],
    settingValues: [...TV_DEFAULT_SETTINGS],
    progress: {},
    sleepDeadline: 0,
  };
}

export function tvIsSettings(tv: TvState): boolean {
  return TV_SECTIONS[tv.section]?.id === "settings";
}

export function tvIsAddons(tv: TvState): boolean {
  return TV_SECTIONS[tv.section]?.id === "addons";
}

export function tvItemCount(section: number): number {
  if (TV_SECTIONS[section]?.id === "settings") return TV_SETTINGS_ROWS.length;
  return TV_SECTIONS[section]?.items.length ?? 0;
}

export function tvCurrentItem(state: DemoState) {
  const tv = state.tv;
  const section = TV_SECTIONS[tv.section];
  if (!section || section.id === "settings") return null;
  return section.items[Math.max(0, Math.min(tv.index, section.items.length - 1))] ?? null;
}

export function tvNowPlaying(state: DemoState) {
  if (state.tv.mode === "browse") return null;
  return tvCurrentItem(state);
}

export function tvPlayLabel(tv: TvState): string {
  if (tv.mode === "browse") return "Play";
  return tv.playing ? "Pause" : "Play";
}

export function tvScreenLabel(state: DemoState): string {
  const tv = state.tv;
  const section = TV_SECTIONS[tv.section];
  if (tv.mode === "player") {
    const item = tvCurrentItem(state);
    return `${tv.playing ? "Playing" : "Paused"}: ${item?.title ?? "Video"}`;
  }
  if (tv.mode === "slideshow") {
    const item = tvCurrentItem(state);
    return `Photos: ${item?.title ?? "Slideshow"}`;
  }
  return section?.name ?? "TV Media Box";
}

export function tvSelectionLabel(state: DemoState): string {
  const tv = state.tv;
  if (tvIsSettings(tv)) {
    const row = TV_SETTINGS_ROWS[Math.max(0, Math.min(tv.index, TV_SETTINGS_ROWS.length - 1))];
    const value = TV_SETTINGS_ROWS[tv.index]?.options[tv.settingValues[tv.index] ?? 0] ?? "";
    return `${row?.label ?? "Setting"}: ${value}`;
  }
  const item = tvCurrentItem(state);
  if (!item) return "No selection";
  if (tvIsAddons(tv)) {
    return `${item.title}: ${tv.addons[tv.index] === false ? "Off" : "On"}`;
  }
  return item.title;
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function mod(value: number, length: number): number {
  if (length <= 0) return 0;
  return ((value % length) + length) % length;
}

function cycleSetting(tv: TvState, index: number, direction: number, now: number): TvState {
  const row = TV_SETTINGS_ROWS[index];
  if (!row || row.options.length <= 1) return tv;
  const values = [...tv.settingValues];
  const value = mod((values[index] ?? 0) + direction, row.options.length);
  values[index] = value;
  if (index === SLEEP_ROW) {
    const minutes = SLEEP_MINUTES[value] ?? 0;
    return { ...tv, settingValues: values, sleepDeadline: minutes > 0 ? now + minutes * MINUTE_MS : 0 };
  }
  return { ...tv, settingValues: values };
}

function togglePlay(tv: TvState, now: number): TvState {
  return { ...tv, playing: !tv.playing, lastTickAt: now };
}

function openSelected(tv: TvState, now: number): TvState {
  if (tv.focus === "sidebar") return { ...tv, focus: "content" };
  if (tvIsAddons(tv)) {
    const addons = [...tv.addons];
    addons[tv.index] = !addons[tv.index];
    return { ...tv, addons };
  }
  if (tvIsSettings(tv)) return cycleSetting(tv, tv.index, 1, now);
  const section = TV_SECTIONS[tv.section];
  const item = section?.items[tv.index];
  if (!item) return tv;
  if (item.kind === "photo") {
    return {
      ...tv,
      mode: "slideshow",
      playing: true,
      index: tv.index,
      photoElapsed: 0,
      position: 0,
      duration: 4,
      lastTickAt: now,
    };
  }
  const duration = item.duration ?? 600;
  const saved = item.kind === "video" ? tv.progress[`${tv.section}:${tv.index}`] ?? 0 : 0;
  const position = saved > 5 && saved < duration - 5 ? saved : 0;
  return {
    ...tv,
    mode: "player",
    playing: true,
    position,
    duration,
    lastTickAt: now,
  };
}

/** Open the selected item from browse mode and toast when resuming a video. */
function openSelectedWithState(state: DemoState, now: number): DemoState {
  const before = state.tv;
  const next = openSelected(before, now);
  if (next === before) return state;
  const item = TV_SECTIONS[next.section]?.items[next.index];
  const resumed =
    next.mode === "player" &&
    item?.kind === "video" &&
    next.position > 5 &&
    next.position === (before.progress[`${next.section}:${next.index}`] ?? 0);
  const opened = { ...state, tv: next };
  return resumed ? labToast(opened, `Resume: ${item?.title} at ${formatClock(next.position)}`, now, 1300) : opened;
}

export function applyTvAction(state: DemoState, action: TvAction, now: number): DemoState {
  let tv = state.tv;
  const section = TV_SECTIONS[tv.section];

  if (action === "volup" || action === "voldown") {
    const volume = clamp(tv.volume + (action === "volup" ? 5 : -5), 0, 100);
    if (volume === tv.volume) return state;
    return { ...state, tv: { ...tv, volume } };
  }

  if (action === "stop") {
    if (tv.mode === "browse") return state;
    if (tv.mode === "player") tv = saveVideoProgress(tv, "save");
    tv = clearSleepTimer({ ...tv, mode: "browse", playing: false, position: 0, photoElapsed: 0 });
    return { ...state, tv };
  }

  if (action === "playpause") {
    if (tv.mode === "browse") return openSelectedWithState(state, now);
    tv = togglePlay(tv, now);
    return { ...state, tv };
  }

  if (tv.mode === "player") {
    switch (action) {
      case "ok":
        tv = togglePlay(tv, now);
        break;
      case "left":
        tv = { ...tv, position: clamp(tv.position - 10, 0, Math.max(0, tv.duration - 0.5)) };
        break;
      case "right":
        tv = { ...tv, position: clamp(tv.position + 10, 0, Math.max(0, tv.duration - 0.5)) };
        break;
      case "up":
        tv = { ...tv, volume: clamp(tv.volume + 5, 0, 100) };
        break;
      case "down":
        tv = { ...tv, volume: clamp(tv.volume - 5, 0, 100) };
        break;
      case "back":
        tv = saveVideoProgress(tv, "save");
        tv = clearSleepTimer({ ...tv, mode: "browse", playing: false, position: 0, lastTickAt: now });
        break;
      default:
        break;
    }
    return { ...state, tv };
  }

  if (tv.mode === "slideshow") {
    const count = Math.max(1, section?.items.length ?? 1);
    switch (action) {
      case "ok":
        tv = togglePlay(tv, now);
        break;
      case "left":
        tv = { ...tv, index: mod(tv.index - 1, count), photoElapsed: 0, lastTickAt: now };
        break;
      case "right":
        tv = { ...tv, index: mod(tv.index + 1, count), photoElapsed: 0, lastTickAt: now };
        break;
      case "back":
        tv = clearSleepTimer({ ...tv, mode: "browse", playing: false, photoElapsed: 0 });
        break;
      default:
        break;
    }
    return { ...state, tv };
  }

  // Browse mode
  const count = tvItemCount(tv.section);
  switch (action) {
    case "up":
    case "down": {
      const delta = action === "up" ? -1 : 1;
      if (tv.focus === "sidebar") {
        const s = mod(tv.section + delta, TV_SECTIONS.length);
        tv = { ...tv, section: s, index: 0 };
      } else if (count > 0) {
        tv = { ...tv, index: mod(tv.index + delta, count) };
      }
      break;
    }
    case "left":
      if (tv.focus === "content") {
        if (tvIsSettings(tv)) tv = cycleSetting(tv, tv.index, -1, now);
        else tv = { ...tv, focus: "sidebar" };
      }
      break;
    case "right":
      if (tv.focus === "sidebar") tv = { ...tv, focus: "content" };
      else if (tvIsSettings(tv)) tv = cycleSetting(tv, tv.index, 1, now);
      break;
    case "ok":
      return openSelectedWithState(state, now);
    case "back":
      if (tv.focus === "content") tv = { ...tv, focus: "sidebar" };
      else if (tv.section !== 0) tv = { ...tv, section: 0, index: 0 };
      break;
    default:
      break;
  }
  return tv === state.tv ? state : { ...state, tv };
}

export function tickTv(state: DemoState, now: number, visible: boolean): DemoState {
  const tv = state.tv;
  if (!visible) return state;

  // Sleep timer expires while playing, or silently resets if it ran out in the menu.
  if (tv.sleepDeadline > 0 && now >= tv.sleepDeadline) {
    if ((tv.mode === "player" || tv.mode === "slideshow") && tv.playing) {
      let stopped = tv.mode === "player" ? saveVideoProgress(tv, "save") : tv;
      stopped = clearSleepTimer({ ...stopped, mode: "browse", playing: false, position: 0, photoElapsed: 0 });
      return labToast({ ...state, tv: stopped }, "Sleep timer: playback stopped", now, 1600);
    }
    if (tv.mode === "browse") {
      return { ...state, tv: clearSleepTimer(tv) };
    }
  }

  const active = (tv.mode === "player" || tv.mode === "slideshow") && tv.playing;
  if (!active) return state;
  const dt = clamp((now - tv.lastTickAt) / 1000, 0, 0.25);
  if (dt <= 0) return state;
  let next: TvState = { ...tv, lastTickAt: now };
  if (tv.mode === "player") {
    const section = TV_SECTIONS[tv.section];
    const item = section?.items[tv.index];
    const duration = tv.duration > 0 ? tv.duration : 1;
    const position = tv.position + dt;
    if (position >= duration) {
      if (item?.kind === "video") {
        // Finished: clear saved progress and return to the library.
        next = clearSleepTimer({ ...next, progress: { ...tv.progress }, mode: "browse", playing: false, position: 0, photoElapsed: 0 });
        delete next.progress[itemKey(tv)];
        return labToast({ ...state, tv: next }, "Playback finished", now, 1300);
      }
      next = { ...next, position: position % duration };
    } else {
      next = { ...next, position };
      if (item?.kind === "video") {
        next = { ...next, progress: { ...tv.progress, [itemKey(tv)]: position } };
      }
    }
  } else if (tv.mode === "slideshow") {
    const count = Math.max(1, TV_SECTIONS[tv.section]?.items.length ?? 1);
    let elapsed = tv.photoElapsed + dt;
    let index = tv.index;
    if (elapsed >= 4) {
      elapsed = 0;
      index = (index + 1) % count;
    }
    next = { ...next, photoElapsed: elapsed, index };
  }
  return { ...state, tv: next };
}
