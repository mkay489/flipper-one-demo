import { TV_DEFAULT_SETTINGS, TV_SECTIONS, TV_SETTINGS_ROWS } from "./data";
import type { DemoState, TvAction, TvState } from "./types";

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

function cycleSetting(tv: TvState, index: number, direction: number): TvState {
  const row = TV_SETTINGS_ROWS[index];
  if (!row || row.options.length <= 1) return tv;
  const values = [...tv.settingValues];
  values[index] = mod((values[index] ?? 0) + direction, row.options.length);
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
  if (tvIsSettings(tv)) return cycleSetting(tv, tv.index, 1);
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
  return {
    ...tv,
    mode: "player",
    playing: true,
    position: 0,
    duration: item.duration ?? 600,
    lastTickAt: now,
  };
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
    tv = { ...tv, mode: "browse", playing: false, position: 0, photoElapsed: 0 };
    return { ...state, tv };
  }

  if (action === "playpause") {
    if (tv.mode === "browse") {
      tv = openSelected(tv, now);
      return tv === state.tv ? state : { ...state, tv };
    }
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
        tv = { ...tv, mode: "browse", playing: false, position: 0, lastTickAt: now };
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
        tv = { ...tv, mode: "browse", playing: false, photoElapsed: 0 };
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
        if (tvIsSettings(tv)) tv = cycleSetting(tv, tv.index, -1);
        else tv = { ...tv, focus: "sidebar" };
      }
      break;
    case "right":
      if (tv.focus === "sidebar") tv = { ...tv, focus: "content" };
      else if (tvIsSettings(tv)) tv = cycleSetting(tv, tv.index, 1);
      break;
    case "ok":
      tv = openSelected(tv, now);
      break;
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
  const active = (tv.mode === "player" || tv.mode === "slideshow") && tv.playing;
  if (!active) return state;
  const dt = clamp((now - tv.lastTickAt) / 1000, 0, 0.25);
  if (dt <= 0) return state;
  let next: TvState = { ...tv, lastTickAt: now };
  if (tv.mode === "player") {
    const duration = tv.duration > 0 ? tv.duration : 1;
    let position = tv.position + dt;
    if (position >= duration) position %= duration;
    next = { ...next, position };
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
