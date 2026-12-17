import {
  APPS,
  FPV_ACTIVE_CHANNELS,
  FPV_CHANNELS,
  FPV_DEFAULT_CHANNEL,
  FPV_SETUP_ROWS,
  FPV_SIGNALS,
  NETWORK_HOSTS,
  OS_PROFILES,
  PING_TARGETS,
  RADIO_STATIONS,
  SPEED_SERVERS,
  WIFI_AUDITS,
  WIFI_CAMERAS,
  WIFI_NETWORKS,
  installedApps,
} from "./data";
import type {
  AppId,
  AppStates,
  BuiltinStates,
  DemoAction,
  DemoState,
  Key,
  Modal,
  OSProfileId,
  Screen,
  Settings,
} from "./types";
import { routeKey } from "./types";
import { applyTvAction, createTvState, tickTv } from "./tv";
import {
  isLabApp,
  labOnAdjust,
  labOnBack,
  labOnPrimary,
  labOnSoft,
  labOnTick,
  labOnVertical,
  labOpen,
  labSoftLabels,
} from "./lab";
import { createLabState, createLabStates } from "./lab/state";
import { createBootProfiles, createBootState, handleBootKey, tickBootModes } from "./boot";
import { builtinModule } from "./builtin";
import type { BuiltinScreen } from "./builtin";
import { createCustomState, createCustomStates, isCustomApp } from "./custom/registry";
import {
  customOnBack,
  customOnKey,
  customOnOpen,
  customOnTick,
  customSoftLabels,
} from "./custom/runtime";

export const BOOT_MS = 1750;

export function showTv(state: DemoState): boolean {
  return (
    state.powered === "on" &&
    (state.activeProfile === "media" ||
      (state.route.name === "app" && state.route.app === "mediabox"))
  );
}

export function showDesktop(state: DemoState): boolean {
  return state.powered === "on" && state.activeProfile === "desktop";
}

export function profileMeta(id: OSProfileId) {
  return OS_PROFILES.find((profile) => profile.id === id) ?? OS_PROFILES[0];
}

const BACKLIGHT_STEPS = [30, 50, 70, 85, 100];
const AUTOLOCK_STEPS = [15, 30, 60, 120, 300];

export function createBuiltinStates(): BuiltinStates {
  return {
    powerMeter: { page: 0, scenario: 0, charger: false, cursor: 0 },
    router: { page: 0, cursor: 0, vpn: true, failover: true, firewall: true },
  };
}

export function createAppStates(now: number): AppStates {
  return {
    hello: { presses: 0, page: "main" },
    sysmon: { page: 0, refreshedAt: now },
    uptime: {
      paused: false,
      accumulatedMs: 0,
      runningSince: now,
      format: 0,
    },
    ping: {
      target: 0,
      running: false,
      nextAt: 0,
      seq: 0,
      sent: 0,
      recv: 0,
      lines: [],
    },
    wifi: { selected: 0, scanning: false, scanStart: 0, scanRound: 0 },
    camdetect: { scanning: false, scanStart: 0, scanRound: 0, selected: 0, detail: false },
    wifisec: { scanning: false, scanStart: 0, scanRound: 0, selected: 0, detail: false },
    fpv: {
      channel: FPV_DEFAULT_CHANNEL,
      selectedChannel: FPV_DEFAULT_CHANNEL,
      page: 0,
      scanning: false,
      scanStart: 0,
      found: [],
      scanned: false,
      stream: false,
      gain: 0,
      fit: 0,
      autoTune: 0,
      setupIndex: 0,
    },
    netscan: { scanning: false, scanStart: 0, scanRound: 0, selected: 0, page: "hosts" },
    radio: { station: 0, playing: false, volume: 70 },
    speedtest: {
      server: 0,
      phase: "idle",
      phaseStart: 0,
      download: 0,
      upload: 0,
      ping: 0,
    },
    modem: { selected: 0 },
    lab: createLabStates(now),
    custom: createCustomStates(),
  };
}

export function createInitialState(now: number): DemoState {
  return {
    powered: "bootmenu",
    bootStartedAt: now,
    bootReason: "boot",
    bootAt: now,
    activeProfile: "normal",
    bootProfile: "normal",
    activeProfileName: "Normal",
    bootProfileName: "Normal",
    activeEntryId: "normal",
    profiles: createBootProfiles(),
    boot: createBootState(now),
    bootMenuIndex: 0,
    route: { name: "home" },
    history: [],
    cursor: 0,
    cursors: {},
    apps: createAppStates(now),
    builtin: createBuiltinStates(),
    tv: createTvState(now),
    openApps: [],
    removedApps: [],
    switcher: { open: false, index: 0 },
    modal: null,
    settings: {
      backlight: 70,
      sound: true,
      haptics: true,
      autolock: 30,
      clock24: true,
    },
    system: {
      wifiOn: true,
      ipv6: true,
      nat: true,
      mode: "NAT",
      dataOn: true,
      antenna: 0,
    },
    toast: null,
    pressedKey: null,
    pressedUntil: 0,
    ptt: false,
  };
}

export function switcherItems(state: DemoState): Array<"home" | AppId> {
  return ["home", ...state.openApps];
}

export function rowCount(screen: Screen, state?: DemoState): number {
  switch (screen.name) {
    case "home":
      return 5;
    case "apps":
      return state ? installedApps(state.removedApps).length : APPS.length;
    case "network":
      return 5;
    case "wifi-settings":
      return 5;
    case "ethernet":
      return 3;
    case "routing":
      return 5;
    case "settings":
      return 6;
    case "power":
      return 6;
    case "power-meter":
    case "router":
      return 1;
    case "about":
      return 7;
    default:
      return 1;
  }
}

export function softLabels(state: DemoState): string[] {
  if (state.powered !== "on") return ["", "", "", "", ""];
  if (state.modal) return ["Close", "", "", "", "OK"];
  if (state.switcher.open) return ["Close", "", "", "Kill", "Switch"];

  const route = state.route;
  if (route.name === "power-meter" || route.name === "router") {
    return builtinModule.soft(state, route.name, state.toast?.until ?? 0);
  }
  if (route.name === "app") {
    if (isCustomApp(route.app)) return customSoftLabels(route.app);
    if (isLabApp(route.app)) return labSoftLabels(state, route.app, state.toast?.until ?? 0);
    const a = state.apps;
    switch (route.app) {
      case "hello":
        return ["Close", a.hello.page === "main" ? "Draw" : "Rows", "Power", "", "Add"];
      case "sysmon":
        return ["Close", "Page", "Power", "", "Refresh"];
      case "uptime":
        return ["Close", "Format", "Power", "", a.uptime.paused ? "Resume" : "Pause"];
      case "ping":
        return ["Close", "Clear", "Power", "", a.ping.running ? "Stop" : "Ping"];
      case "wifi":
        return ["Close", "Rescan", "Power", "", "Info"];
      case "radio":
        return ["Close", "Next", "Power", "", a.radio.playing ? "Stop" : "Play"];
      case "speedtest": {
        const running = a.speedtest.phase === "ping" || a.speedtest.phase === "download" || a.speedtest.phase === "upload";
        return ["Close", "Server", "Power", "", running ? "Cancel" : "Start"];
      }
      case "modem":
        return ["Close", "Info", "Power", "Config", "Toggle"];
      case "camdetect":
        return ["Close", "Rescan", "Power", "", a.camdetect.detail ? "List" : a.camdetect.scanRound === 0 ? "Scan" : "Info"];
      case "wifisec":
        return ["Close", "Rescan", "Power", "", a.wifisec.detail ? "List" : a.wifisec.scanRound === 0 ? "Scan" : "Report"];
      case "fpv": {
        if (a.fpv.scanning) return ["Close", "Stop", "Power", "", "Scan.."];
        const first = a.fpv.page === 0 ? "Channels" : "Video";
        const third = a.fpv.page === 2 ? "Setup" : a.fpv.page === 3 ? "Info" : "Info";
        return ["Close", first, "Power", third, "Scan"];
      }
      case "netscan":
        return [
          "Close",
          "Rescan",
          "Power",
          a.netscan.page === "passive" ? "Hosts" : "Monitor",
          a.netscan.page === "host" ? "Back" : a.netscan.page === "passive" ? "Hosts" : "Detail",
        ];
      case "mediabox":
        return [
          "Close",
          state.tv.mode !== "browse" && state.tv.playing ? "Pause" : "Play",
          "Power",
          "Stop",
          "Select",
        ];
    }
  }

  switch (route.name) {
    case "home":
      return ["", "Demo", "Power", "Info", "Open"];
    case "apps":
      return ["Back", "Info", "Power", "", "Run"];
    case "network":
    case "wifi-settings":
      return ["Back", "Info", "Power", "", "Open"];
    case "ethernet":
      return ["Back", "Info", "Power", "", "Details"];
    case "routing":
      return ["Back", "Info", "Power", "", "Toggle"];
    case "disk":
      return ["Back", "Parts", "Power", "", ""];
    case "battery":
      return ["Back", "Charge", "Power", "", ""];
    case "settings":
      return ["Back", "Info", "Power", "", state.cursor === 5 ? "Boot" : "Change"];
    case "power":
      return ["Back", "Info", "", "", "Run"];
    case "about":
      return ["Back", "Credits", "", "", ""];
    default:
      return ["Back", "", "Power", "", ""];
  }
}

export function screenTitle(state: DemoState): string {
  if (state.powered === "off") return "Off";
  if (state.powered === "boot") return "Booting";
  if (state.powered === "bootmenu") return "Boot Menu";
  if (state.powered === "mcu") return "MCU Mode";
  if (state.powered === "recovery") return "Recovery";
  if (state.powered === "installer") return "Installer";
  const route = state.route;
  if (route.name === "app") {
    return `App: ${APPS.find((app) => app.id === route.app)?.name ?? route.app}`;
  }
  const titles: Record<Exclude<Screen["name"], "app">, string> = {
    home: "Home",
    apps: "Apps",
    network: "Network",
    "wifi-settings": "Wi-Fi",
    ethernet: "Ethernet",
    routing: "Routing",
    disk: "Disk",
    battery: "Battery",
    settings: "Settings",
    power: "Power",
    "power-meter": "Power Meter",
    router: "Router",
    about: "About",
  };
  return titles[route.name];
}

export function uptimeMs(state: DemoState, now: number): number {
  const u = state.apps.uptime;
  return u.paused ? u.accumulatedMs : u.accumulatedMs + Math.max(0, now - u.runningSince);
}

function withToast(state: DemoState, text: string, now: number, ms = 1400): DemoState {
  return { ...state, toast: { text, until: now + ms } };
}

function withModal(state: DemoState, modal: Modal): DemoState {
  return { ...state, modal };
}

function saveCursor(state: DemoState): Record<string, number> {
  if (state.route.name === "app") return state.cursors;
  return { ...state.cursors, [routeKey(state.route)]: state.cursor };
}

function navigate(state: DemoState, route: Screen): DemoState {
  const cursors = saveCursor(state);
  return {
    ...state,
    route,
    history: [...state.history, state.route],
    cursor: cursors[routeKey(route)] ?? 0,
    cursors,
    modal: null,
  };
}

function openApp(state: DemoState, app: AppId, now: number): DemoState {
  if (state.activeProfile === "minimal") {
    return withToast(state, "Minimal profile: apps not installed", now);
  }
  if (state.activeProfile === "nogfx") {
    return withToast(state, "No Graphics: video disabled", now);
  }
  if (state.removedApps.includes(app)) {
    return withToast(state, "App not installed", now);
  }
  const openApps = state.openApps.includes(app) ? state.openApps : [...state.openApps, app];
  let next = navigate({ ...state, openApps }, { name: "app", app });
  if (app === "sysmon") {
    next = { ...next, apps: { ...next.apps, sysmon: { ...next.apps.sysmon, refreshedAt: now } } };
  }
  if (app === "camdetect") {
    const w = next.apps.camdetect;
    if (state.system.wifiOn && !w.scanning) {
      next = {
        ...next,
        apps: { ...next.apps, camdetect: { ...w, scanning: true, scanStart: now, detail: false } },
      };
    } else if (!state.system.wifiOn) {
      next = withToast({ ...next, apps: { ...next.apps, camdetect: { ...w, detail: false } } }, "Wi-Fi is off", now);
    }
  }
  if (app === "wifisec") {
    const w = next.apps.wifisec;
    if (state.system.wifiOn && !w.scanning) {
      next = {
        ...next,
        apps: { ...next.apps, wifisec: { ...w, scanning: true, scanStart: now, detail: false } },
      };
    } else if (!state.system.wifiOn) {
      next = withToast({ ...next, apps: { ...next.apps, wifisec: { ...w, detail: false } } }, "Wi-Fi is off", now);
    }
  }
  if (app === "netscan") {
    const w = next.apps.netscan;
    if (!w.scanning && w.scanRound === 0 && w.page === "hosts") {
      next = {
        ...next,
        apps: { ...next.apps, netscan: { ...w, scanning: true, scanStart: now } },
      };
    }
  }
  if (app === "mediabox") {
    next = { ...next, tv: { ...next.tv, lastTickAt: now } };
  }
  if (isLabApp(app)) next = labOpen(next, app, now);
  if (isCustomApp(app)) next = customOnOpen(next, app, now);
  return next;
}

function appInfo(state: DemoState): DemoState {
  const route = state.route;
  if (route.name !== "apps") return state;
  const list = installedApps(state.removedApps);
  const app = list[Math.min(state.cursor, Math.max(0, list.length - 1))];
  if (!app) return state;
  return withModal(state, {
    title: app.name,
    lines: [
      `Runtime: ${app.runtime}`,
      isCustomApp(app.id)
        ? `Custom app · /apps/${app.id.slice("custom:".length)}`
        : `Demo: yes · size 5.2 MB`,
      ...splitLines(app.description, 26),
    ],
  });
}

export function splitLines(text: string, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if (`${line} ${word}`.length <= width) line = `${line} ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function startWifiScan(state: DemoState, now: number): DemoState {
  if (!state.system.wifiOn) return withToast(state, "Wi-Fi is off", now);
  if (state.apps.wifi.scanning) return state;
  return {
    ...state,
    apps: {
      ...state.apps,
      wifi: { ...state.apps.wifi, scanning: true, scanStart: now },
    },
  };
}

function startCamScan(state: DemoState, now: number): DemoState {
  if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi in Network", now);
  if (state.apps.camdetect.scanning) return withToast(state, "Scan in progress", now, 900);
  return {
    ...state,
    apps: { ...state.apps, camdetect: { ...state.apps.camdetect, scanning: true, scanStart: now, detail: false } },
  };
}

function startSecScan(state: DemoState, now: number): DemoState {
  if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi in Network", now);
  if (state.apps.wifisec.scanning) return withToast(state, "Audit in progress", now, 900);
  return {
    ...state,
    apps: { ...state.apps, wifisec: { ...state.apps.wifisec, scanning: true, scanStart: now, detail: false } },
  };
}

function startNetScan(state: DemoState, now: number): DemoState {
  if (state.apps.netscan.scanning) return withToast(state, "Scan in progress", now, 900);
  return {
    ...state,
    apps: {
      ...state.apps,
      netscan: { ...state.apps.netscan, scanning: true, scanStart: now, page: "hosts" },
    },
  };
}

function toggleWifi(state: DemoState, now: number): DemoState {
  const wifiOn = !state.system.wifiOn;
  const apps = wifiOn
    ? state.apps
    : {
        ...state.apps,
        wifi: { ...state.apps.wifi, scanning: false },
        camdetect: { ...state.apps.camdetect, scanning: false, detail: false },
        wifisec: { ...state.apps.wifisec, scanning: false, detail: false },
      };
  return withToast(
    {
      ...state,
      apps,
      system: { ...state.system, wifiOn },
    },
    wifiOn ? "Wi-Fi on" : "Wi-Fi off",
    now,
  );
}

function cycleSetting(state: DemoState, index: number, direction: number, now: number): DemoState {
  const s = state.settings;
  let next: Settings = s;
  let message = "";
  switch (index) {
    case 0: {
      const i = BACKLIGHT_STEPS.indexOf(s.backlight);
      const value = BACKLIGHT_STEPS[(Math.max(0, i) + direction + BACKLIGHT_STEPS.length) % BACKLIGHT_STEPS.length];
      next = { ...s, backlight: value };
      message = `Backlight ${value}%`;
      break;
    }
    case 1:
      next = { ...s, sound: !s.sound };
      message = `Sound ${next.sound ? "on" : "off"}`;
      break;
    case 2:
      next = { ...s, haptics: !s.haptics };
      message = `Haptics ${next.haptics ? "on" : "off"}`;
      break;
    case 3: {
      const i = AUTOLOCK_STEPS.indexOf(s.autolock);
      const value = AUTOLOCK_STEPS[(Math.max(0, i) + direction + AUTOLOCK_STEPS.length) % AUTOLOCK_STEPS.length];
      next = { ...s, autolock: value };
      message = `Auto-lock ${value >= 60 ? `${value / 60} min` : `${value} sec`}`;
      break;
    }
    case 4:
      next = { ...s, clock24: !s.clock24 };
      message = `Clock ${next.clock24 ? "24h" : "12h"}`;
      break;
  }
  return withToast({ ...state, settings: next }, message, now);
}

function profileIndex(id: OSProfileId): number {
  const index = OS_PROFILES.findIndex((profile) => profile.id === id);
  return index < 0 ? 0 : index;
}

function toBootMenu(state: DemoState, now: number): DemoState {
  const entryIndex = state.profiles.findIndex((entry) => entry.id === state.activeEntryId);
  return {
    ...state,
    powered: "bootmenu",
    bootStartedAt: now,
    bootMenuIndex: entryIndex >= 0 ? entryIndex : profileIndex(state.activeProfile),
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
  };
}

function switchTo(state: DemoState, item: "home" | AppId, now: number): DemoState {
  let next: DemoState = {
    ...state,
    switcher: { ...state.switcher, open: false },
    modal: null,
  };
  if (item === "home") {
    next = { ...next, route: { name: "home" }, history: [], cursor: 0 };
  } else {
    const cursors = state.cursors;
    next = {
      ...next,
      route: { name: "app", app: item },
      history: [{ name: "apps" }],
      cursor: cursors.apps ?? 0,
    };
    if (item === "sysmon") {
      next = { ...next, apps: { ...next.apps, sysmon: { ...next.apps.sysmon, refreshedAt: now } } };
    }
  }
  const label = item === "home" ? "Home" : APPS.find((a) => a.id === item)?.name ?? item;
  return withToast(next, label, now, 900);
}

function killSelectedApp(state: DemoState, now: number): DemoState {
  const items = switcherItems(state);
  const item = items[state.switcher.index] ?? "home";
  if (item === "home") {
    return withToast(state, "Home cannot be closed", now, 1000);
  }
  const app = APPS.find((a) => a.id === item);
  const openApps = state.openApps.filter((id) => id !== item);
  let apps = state.apps;
  if (item === "ping") {
    apps = { ...apps, ping: { ...apps.ping, running: false } };
  }
  if (item === "speedtest") {
    apps = { ...apps, speedtest: { ...apps.speedtest, phase: "idle", phaseStart: 0, download: 0, upload: 0, ping: 0 } };
  }
  if (item === "radio") {
    apps = { ...apps, radio: { ...apps.radio, playing: false } };
  }
  if (item === "wifi") {
    apps = { ...apps, wifi: { ...apps.wifi, scanning: false } };
  }
  if (item === "camdetect") {
    apps = { ...apps, camdetect: { ...apps.camdetect, scanning: false, detail: false } };
  }
  if (item === "wifisec") {
    apps = { ...apps, wifisec: { ...apps.wifisec, scanning: false, detail: false } };
  }
  if (item === "fpv") {
    apps = { ...apps, fpv: { ...apps.fpv, scanning: false, page: 0 } };
  }
  if (item === "netscan") {
    apps = { ...apps, netscan: { ...apps.netscan, scanning: false, page: "hosts" } };
  }
  if (isLabApp(item)) {
    apps = { ...apps, lab: { ...apps.lab, [item]: createLabState(now) } };
  }
  if (isCustomApp(item)) {
    apps = { ...apps, custom: { ...apps.custom, [item]: createCustomState(item) } };
  }
  const nextItems = ["home", ...openApps];
  let next: DemoState = {
    ...state,
    apps,
    openApps,
    switcher: {
      open: true,
      index: Math.min(state.switcher.index, nextItems.length - 1),
    },
  };
  if (state.route.name === "app" && state.route.app === item) {
    next = {
      ...next,
      route: { name: "home" },
      history: [],
      cursor: 0,
      switcher: { open: false, index: 0 },
    };
  }
  return withToast(next, `${app?.name ?? "App"} closed`, now, 1100);
}

function currentAppId(state: DemoState): AppId | null {
  return state.route.name === "app" ? state.route.app : null;
}

function handleBack(state: DemoState, now: number): DemoState {
  if (state.modal) return { ...state, modal: null };
  if (state.switcher.open) return { ...state, switcher: { ...state.switcher, open: false } };

  const route = state.route;
  if (route.name === "home") {
    return withToast(state, "Hold POWER to switch off", now, 1100);
  }

  if (route.name === "app" && route.app === "hello" && state.apps.hello.page === "canvas") {
    return {
      ...state,
      apps: { ...state.apps, hello: { ...state.apps.hello, page: "main" } },
    };
  }

  if (route.name === "app" && route.app === "camdetect" && state.apps.camdetect.detail) {
    return { ...state, apps: { ...state.apps, camdetect: { ...state.apps.camdetect, detail: false } } };
  }
  if (route.name === "app" && route.app === "wifisec" && state.apps.wifisec.detail) {
    return { ...state, apps: { ...state.apps, wifisec: { ...state.apps.wifisec, detail: false } } };
  }
  if (route.name === "app" && route.app === "netscan" && state.apps.netscan.page !== "hosts") {
    return { ...state, apps: { ...state.apps, netscan: { ...state.apps.netscan, page: "hosts" } } };
  }
  if (route.name === "app" && route.app === "fpv" && state.apps.fpv.page !== 0) {
    return { ...state, apps: { ...state.apps, fpv: { ...state.apps.fpv, page: 0 } } };
  }
  if (route.name === "app" && isLabApp(route.app)) {
    const handled = labOnBack(state, route.app, now);
    if (handled) return handled;
  }
  if (route.name === "app" && isCustomApp(route.app)) {
    const handled = customOnBack(state, route.app, now);
    if (handled) return handled;
  }
  if (route.name === "power-meter" || route.name === "router") {
    const handled = builtinModule.onBack?.(state, route.name, now);
    if (handled) return handled;
  }

  // Leaving an app stops its transient work; internet radio can keep playing.
  let apps = state.apps;
  if (route.name === "app" && route.app === "ping" && apps.ping.running) {
    apps = { ...apps, ping: { ...apps.ping, running: false } };
  }
  if (
    route.name === "app" &&
    route.app === "speedtest" &&
    apps.speedtest.phase !== "idle" &&
    apps.speedtest.phase !== "done"
  ) {
    apps = {
      ...apps,
      speedtest: { ...apps.speedtest, phase: "idle", phaseStart: 0, download: 0, upload: 0, ping: 0 },
    };
  }

  const history = [...state.history];
  const previous = history.pop();
  const cursors = saveCursor(state);
  if (!previous) {
    return {
      ...state,
      apps,
      route: { name: "home" },
      history: [],
      cursor: 0,
      modal: null,
    };
  }
  return {
    ...state,
    apps,
    route: previous,
    history,
    cursor: cursors[routeKey(previous)] ?? 0,
    modal: null,
  };
}

function openPower(state: DemoState): DemoState {
  if (state.route.name === "power") return state;
  return navigate(state, { name: "power" });
}

function handleSoft(state: DemoState, slot: number, now: number): DemoState {
  const route = state.route;
  if (slot === 0) return handleBack(state, now);
  if (slot === 2) return openPower(state);
  if (route.name === "power-meter" || route.name === "router") {
    if (slot === 1 || slot === 3 || slot === 4) {
      return builtinModule.onSoft?.(state, route.name, slot, now) ?? state;
    }
    return state;
  }

  switch (route.name) {
    case "home": {
      if (slot === 1) {
        return withModal(state, {
          title: "Web demo",
          lines: [
            "Pick an OS profile, press OK.",
            "Normal, Desktop, TV Media Box,",
            "Router, No Graphics or Minimal.",
            "Arrows · Enter · Backspace.",
            "Z X C V B: soft keys.",
            "Tab: app switcher · A: PTT.",
          ],
        });
      }
                if (slot === 3) {
        const info: Record<number, Modal> = {
          0:
            state.activeProfile === "minimal"
              ? { title: "Apps", lines: ["Minimal profile: no extras", "are installed on this boot.", "Reboot and pick Normal or", "Desktop for the full app set."] }
              : state.activeProfile === "nogfx"
                ? { title: "Apps", lines: ["No Graphics profile:", "video hardware is disabled.", "Reboot and choose another", "profile for the full app set."] }
                : { title: "Apps", lines: [`${installedApps(state.removedApps).length} apps on this demo device.`, "FPV, cam radar, WLAN audit,", "network scanner and more.", "Apps keep running in TAB."] },
          1: { title: "Network", lines: ["Wi-Fi: Flipper One", "Ethernet: ETH0 1 Gb/s", "5G: Handheld SIM · n78", "Routing: NAT gateway"] },
          2: { title: "Settings", lines: ["Backlight, sound, haptics,", "auto-lock and clock are", "applied live in the demo."] },
          3: { title: "Power", lines: ["Battery 87% · 3.9 W", "Hold POWER for 1 second", "to switch off or open", "the OS boot menu."] },
          4: { title: "About", lines: ["Flipper One Demo study.", "Handheld OS 0.1 / OpenUI.", "RK3576 · RP2350B.", "256×144 greyscale LCD."] },
        };
        return withModal(state, info[state.cursor]);
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "apps": {
      if (slot === 1) return appInfo(state);
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "network": {
      if (slot === 1) {
        const router = state.activeProfile === "router";
        return withModal(state, {
          title: "Network",
          lines: router
            ? [
                "Profile: Router",
                "WAN1 ETH0 · WAN2 5G up",
                "WAN3 Wi-Fi: Flipper One",
                "Failover: automatic",
                `Mode: ${state.system.mode} / IPv6 ${state.system.ipv6 ? "on" : "off"}`,
              ]
            : [
                `Wi-Fi: ${state.system.wifiOn ? "Flipper One · 86%" : "off"}`,
                "Ethernet: ETH0 · 1 Gb/s",
                `5G: ${state.system.dataOn ? "Handheld SIM · 4/6" : "data off"}`,
                `Routing: ${state.system.mode}`,
                "Disk: 34.2 / 64 GB used",
              ],
        });
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "wifi-settings": {
      if (slot === 1) {
        return withModal(state, {
          title: "Wi-Fi",
          lines: [
            `Radio: ${state.system.wifiOn ? "on · 2.4 / 5 / 6 GHz" : "off"}`,
            "Connected to: Flipper One",
            "Security: WPA3 · channel 36",
            "IP: 192.168.1.110 / 24",
            "Signal: -42 dBm · 86%",
          ],
        });
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "ethernet": {
      if (slot === 1) {
        return withModal(state, {
          title: "Ethernet",
          lines: ["ETH0: 1 Gb/s full duplex", "ETH1: no cable", "USB ETH: 480 Mb/s", "RX 103 MB · TX 12 MB", "DHCP lease: 4 h"],
        });
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "routing": {
      if (slot === 1) {
        return withModal(state, {
          title: "Routing",
          lines: [`Mode: ${state.system.mode}`, "Gateway: 192.168.1.1", "DNS: 1.1.1.1", `IPv6: ${state.system.ipv6 ? "on" : "off"}`, "Table: main"],
        });
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "disk":
      if (slot === 1) return primaryAction(state, now);
      return state;
    case "battery":
      if (slot === 1) return primaryAction(state, now);
      return state;
    case "settings": {
      if (slot === 1) {
        return withModal(state, {
          title: "Settings",
          lines: [
            "Changes apply live to the demo.",
            "Backlight dims the LCD.",
            "Sound plays key clicks.",
            "Haptics uses device vibration.",
            "Auto-lock and clock are local.",
          ],
        });
      }
      if (slot === 4) {
        if (state.cursor === 5) return toBootMenu(state, now);
        const index = state.cursor;
        return cycleSetting(state, index, 1, now);
      }
      return state;
    }
    case "power": {
      if (slot === 1) {
        return withModal(state, {
          title: "Power",
          lines: ["Battery: 87% · 8.42 V", "Draw: 3.9 W · 38 °C", "USB-C1: PD 60 W", "Hold POWER for 1 s", "to switch off/on."],
        });
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
    case "about": {
      if (slot === 1) return primaryAction(state, now);
      return state;
    }
    case "app": {
      const app = route.app;
      const appStates = state.apps;
      if (isCustomApp(app)) {
        if (slot === 1) return customOnKey(state, app, "view", now) ?? state;
        if (slot === 3) return customOnKey(state, app, "edit", now) ?? state;
        if (slot === 4) return customOnKey(state, app, "run", now) ?? state;
        return state;
      }
      if (isLabApp(app)) {
        if (slot === 1 || slot === 3) return labOnSoft(state, app, slot, now) ?? state;
        if (slot === 4) return labOnSoft(state, app, slot, now) ?? labOnPrimary(state, app, now) ?? state;
        return state;
      }
      if (slot === 1) {
        switch (app) {
          case "hello": {
            const page = appStates.hello.page === "main" ? "canvas" : "main";
            return { ...state, apps: { ...appStates, hello: { ...appStates.hello, page } } };
          }
          case "sysmon":
            return {
              ...state,
              apps: {
                ...appStates,
                sysmon: { ...appStates.sysmon, page: (appStates.sysmon.page + 1) % 3, refreshedAt: now },
              },
            };
          case "uptime": {
            const format = appStates.uptime.format === 0 ? 1 : 0;
            return withToast(
              { ...state, apps: { ...appStates, uptime: { ...appStates.uptime, format } } },
              format === 0 ? "Format HH:MM:SS" : "Format seconds",
              now,
              900,
            );
          }
          case "ping": {
            const p = appStates.ping;
            return {
              ...state,
              apps: {
                ...appStates,
                ping: { ...p, seq: 0, sent: 0, recv: 0, lines: [], nextAt: p.running ? now + 420 : 0 },
              },
            };
          }
          case "wifi":
            return startWifiScan(state, now);
          case "radio": {
            const station = (appStates.radio.station + 1) % RADIO_STATIONS.length;
            return withToast(
              { ...state, apps: { ...appStates, radio: { ...appStates.radio, station } } },
              RADIO_STATIONS[station].name,
              now,
              900,
            );
          }
          case "speedtest": {
            const st = appStates.speedtest;
            if (st.phase === "ping" || st.phase === "download" || st.phase === "upload") return state;
            const server = (st.server + 1) % SPEED_SERVERS.length;
            return withToast(
              {
                ...state,
                apps: {
                  ...appStates,
                  speedtest: { ...st, server, phase: "idle", phaseStart: 0, download: 0, upload: 0, ping: 0 },
                },
              },
              SPEED_SERVERS[server].name,
              now,
              900,
            );
          }
          default:
            break;
        }
      }
      if (app === "modem") {
        if (slot === 1) {
          return withModal(state, {
            title: "5G Modem",
            lines: [
              "Carrier: Handheld SIM",
              `Network: ${state.system.dataOn ? "5G SA · n78" : "no service"}`,
              `RSRP: ${state.system.dataOn ? "-88 dBm" : "--"}`,
              `Antenna: ${state.system.antenna === 0 ? "Auto" : "External"}`,
              "APN: internet.lab",
              "IMEI: 356938035643809",
              "FW: RM520NGL",
            ],
          });
        }
        if (slot === 3) {
          return withModal(state, {
            title: "Modem config",
            lines: ["APN: internet.lab", "Auth: PAP / CHAP", "Roaming: off", "SIM: Handheld eSIM", "Band lock: auto", "AT port: /dev/ttyUSB2"],
          });
        }
      }
      if (app === "camdetect") {
        if (slot === 1) return startCamScan(state, now);
        if (slot === 4) return primaryAction(state, now);
        return state;
      }
      if (app === "wifisec") {
        if (slot === 1) return startSecScan(state, now);
        if (slot === 4) return primaryAction(state, now);
        return state;
      }
      if (app === "fpv") {
        const f = appStates.fpv;
        if (slot === 1) {
          if (f.scanning) {
            return { ...state, apps: { ...appStates, fpv: { ...f, scanning: false } } };
          }
          const page = f.page === 0 ? 1 : 0;
          return { ...state, apps: { ...appStates, fpv: { ...f, page, selectedChannel: page === 1 ? f.channel : f.selectedChannel } } };
        }
        if (slot === 3) {
          const page = f.page === 2 ? 3 : 2;
          return { ...state, apps: { ...appStates, fpv: { ...f, page } } };
        }
        if (slot === 4) {
          if (f.scanning) return withToast(state, "Scan in progress", now, 900);
          return { ...state, apps: { ...appStates, fpv: { ...f, scanning: true, scanStart: now, page: 0 } } };
        }
        return state;
      }
      if (app === "netscan") {
        if (slot === 1) return startNetScan(state, now);
        if (slot === 3) {
          const page = appStates.netscan.page === "passive" ? "hosts" : "passive";
          return { ...state, apps: { ...appStates, netscan: { ...appStates.netscan, page } } };
        }
        if (slot === 4) return primaryAction(state, now);
        return state;
      }
      if (app === "mediabox") {
        if (slot === 1) return applyTvAction(state, "playpause", now);
        if (slot === 3) return applyTvAction(state, "stop", now);
        if (slot === 4) return applyTvAction(state, "ok", now);
        return state;
      }
      if (slot === 4) return primaryAction(state, now);
      return state;
    }
  }
}

function primaryAction(state: DemoState, now: number): DemoState {
  const route = state.route;
  if (route.name === "power-meter" || route.name === "router") {
    return builtinModule.onPrimary?.(state, route.name, now) ?? state;
  }
  if (route.name === "app" && isCustomApp(route.app)) {
    return customOnKey(state, route.app, "ok", now) ?? state;
  }
  if (route.name === "app" && isLabApp(route.app)) {
    return labOnPrimary(state, route.app, now) ?? state;
  }

  switch (route.name) {
    case "home": {
      if (state.cursor === 0 && (state.activeProfile === "minimal" || state.activeProfile === "nogfx")) {
        return withToast(
          state,
          state.activeProfile === "minimal" ? "Minimal profile: apps not installed" : "No Graphics: video disabled",
          now,
        );
      }
      const routes: Screen[] = [
        { name: "apps" },
        { name: "network" },
        { name: "settings" },
        { name: "power" },
        { name: "about" },
      ];
      return navigate(state, routes[state.cursor]);
    }
    case "apps": {
      const list = installedApps(state.removedApps);
      const app = list[Math.min(state.cursor, Math.max(0, list.length - 1))];
      return app ? openApp(state, app.id, now) : state;
    }
    case "network": {
      switch (state.cursor) {
        case 0:
          return navigate(state, { name: "wifi-settings" });
        case 1:
          return navigate(state, { name: "ethernet" });
        case 2:
          return openApp(state, "modem", now);
        case 3:
          return navigate(state, { name: "routing" });
        case 4:
          return navigate(state, { name: "disk" });
        default:
          return state;
      }
    }
    case "wifi-settings": {
      switch (state.cursor) {
        case 0:
          return toggleWifi(state, now);
        case 1:
          return withToast(state, state.system.wifiOn ? "Connected to Flipper One" : "Wi-Fi is off", now);
        case 2:
          if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi first", now);
          return openApp(state, "wifi", now);
        case 3:
          return withModal(state, {
            title: "Saved networks",
            lines: ["Flipper One — WPA3", "Flipper-One-Guest — WPA2", "Home_2.4 — WPA2", "Auto-connect: on"],
          });
        case 4: {
          if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi first", now);
          const next = openApp(state, "wifi", now);
          return startWifiScan(next, now);
        }
        default:
          return state;
      }
    }
    case "ethernet": {
      if (state.cursor === 1) return withToast(state, "ETH1: no cable detected", now);
      return withModal(state, {
        title: state.cursor === 2 ? "USB ETH · Interface" : "ETH0 · Interface",
        lines:
          state.cursor === 2
            ? [
                "IPv4: 10.0.0.2 / 24",
                "MAC: 02:00:27:fe:4e:67",
                "Link: USB 480 Mb/s",
                "Mode: static",
                "RX: 1.2 MB · TX: 88 kB",
              ]
            : [
                "IPv4: 192.168.1.110 / 24",
                "IPv6: fe80::27ff:fe4e:66a1",
                "MAC: 02:00:27:fe:4e:66",
                "MTU: 1500 · 1 Gb/s full",
                "RX: 103 MB · TX: 12 MB",
                "Mode: DHCP client",
              ],
      });
    }
    case "routing": {
      if (state.cursor === 0 || state.cursor === 3) return adjustRouting(state, state.cursor, now);
      return withToast(state, "Read-only field", now, 900);
    }
    case "disk":
      return withModal(state, {
        title: "Partitions",
        lines: ["LU0: Handheld OS · btrfs", "LU1: U-Boot A · 16 MiB", "LU2: U-Boot B · 16 MiB", "LU3: Recovery · 128 MiB", "Boot order: UFS → SD → USB"],
      });
    case "battery":
      return withModal(state, {
        title: "Charging",
        lines: ["USB-C1 · USB PD 60 W", "Voltage: 8.42 V", "Current: 0.47 A", "Charge limit: 90%", "Battery health: 98%"],
      });
    case "settings":
      if (state.cursor === 5) return toBootMenu(state, now);
      return cycleSetting(state, state.cursor, 1, now);
    case "power": {
      switch (state.cursor) {
        case 0:
          return navigate(state, { name: "battery" });
        case 1: {
          const opened = navigate(state, { name: "power-meter" });
          return builtinModule.onOpen?.(opened, "power-meter", now) ?? opened;
        }
        case 2:
          return navigate(state, { name: "disk" });
        case 3:
          return { ...state, powered: "off", toast: null, switcher: { open: false, index: 0 } };
        case 4:
          return toBootMenu(state, now);
        case 5:
          return { ...state, powered: "off", toast: null, switcher: { open: false, index: 0 } };
        default:
          return state;
      }
    }
    case "about": {
      return withModal(state, {
        title: "Credits",
        lines: [
          "UI & fonts: OpenUI project",
          "OpenUI source: MIT",
          "HaxrCorp 4090: CC BY-SA 3.0",
          "Born2bSportyV2: Unlicense",
          "Busy9px: MIT",
          "Inter: SIL OFL 1.1",
          "Hardware illustration: original artwork",
        ],
      });
    }
    case "app": {
      const app = route.app;
      const apps = state.apps;
      switch (app) {
        case "hello":
          return {
            ...state,
            apps: {
              ...apps,
              hello: { ...apps.hello, presses: apps.hello.presses + 1 },
            },
          };
        case "sysmon":
          return withToast(
            {
              ...state,
              apps: { ...apps, sysmon: { ...apps.sysmon, refreshedAt: now } },
            },
            "Metrics refreshed",
            now,
            900,
          );
        case "uptime": {
          const u = apps.uptime;
          if (u.paused) {
            return {
              ...state,
              apps: { ...apps, uptime: { ...u, paused: false, runningSince: now } },
            };
          }
          return {
            ...state,
            apps: {
              ...apps,
              uptime: { ...u, paused: true, accumulatedMs: u.accumulatedMs + Math.max(0, now - u.runningSince) },
            },
          };
        }
        case "ping": {
          const p = apps.ping;
          if (p.running) {
            return {
              ...state,
              apps: { ...apps, ping: { ...p, running: false } },
            };
          }
          const target = PING_TARGETS[p.target];
          return {
            ...state,
            apps: {
              ...apps,
              ping: {
                ...p,
                running: true,
                nextAt: now + 420,
                seq: 0,
                sent: 0,
                recv: 0,
                lines: [{ text: `PING ${target.host}`, ok: true }],
              },
            },
          };
        }
        case "wifi": {
          const w = apps.wifi;
          if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi in Network", now);
          if (w.scanning) return withToast(state, "Scan in progress", now, 900);
          const network = WIFI_NETWORKS[w.selected];
          const signal = networkSignal(w.selected, w.scanRound);
          return withModal(state, {
            title: network.ssid,
            lines: [
              `Security: ${network.security}`,
              `Signal: ${signal}% · ${networkSignalDbm(signal)} dBm`,
              `Channel: ${network.channel} · ${network.freq}`,
              `BSSID: ${network.bssid}`,
              "Mode: infrastructure",
            ],
          });
        }
        case "radio":
          return {
            ...state,
            apps: { ...apps, radio: { ...apps.radio, playing: !apps.radio.playing } },
          };
        case "speedtest": {
          const st = apps.speedtest;
          if (st.phase === "ping" || st.phase === "download" || st.phase === "upload") {
            return withToast(
              {
                ...state,
                apps: {
                  ...apps,
                  speedtest: { ...st, phase: "idle", phaseStart: 0, download: 0, upload: 0, ping: 0 },
                },
              },
              "Test cancelled",
              now,
              900,
            );
          }
          return {
            ...state,
            apps: {
              ...apps,
              speedtest: { ...st, phase: "ping", phaseStart: now, download: 0, upload: 0, ping: SPEED_SERVERS[st.server].ping },
            },
          };
        }
        case "modem": {
          const selected = apps.modem.selected;
          if (selected === 3) {
            const dataOn = !state.system.dataOn;
            return withToast(
              { ...state, system: { ...state.system, dataOn } },
              dataOn ? "Mobile data on" : "Mobile data off",
              now,
            );
          }
          if (selected === 4) {
            const antenna = state.system.antenna === 0 ? 1 : 0;
            return withToast(
              { ...state, system: { ...state.system, antenna } },
              antenna === 0 ? "Antenna auto" : "Antenna external",
              now,
            );
          }
          return withToast(state, "Read-only field", now, 900);
        }
        case "camdetect": {
          const c = apps.camdetect;
          if (c.scanning) return withToast(state, "Scan in progress", now, 900);
          if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi in Network", now);
          if (c.scanRound === 0) return startCamScan(state, now);
          if (c.detail) return { ...state, apps: { ...apps, camdetect: { ...c, detail: false } } };
          return { ...state, apps: { ...apps, camdetect: { ...c, detail: true } } };
        }
        case "wifisec": {
          const w = apps.wifisec;
          if (w.scanning) return withToast(state, "Audit in progress", now, 900);
          if (!state.system.wifiOn) return withToast(state, "Enable Wi-Fi in Network", now);
          if (w.scanRound === 0) return startSecScan(state, now);
          if (w.detail) return { ...state, apps: { ...apps, wifisec: { ...w, detail: false } } };
          return { ...state, apps: { ...apps, wifisec: { ...w, detail: true } } };
        }
        case "fpv": {
          const f = apps.fpv;
          if (f.scanning) return withToast(state, "Scanning 5.8 GHz", now, 800);
          if (f.page === 0) {
            return { ...state, apps: { ...apps, fpv: { ...f, page: 1, selectedChannel: f.channel } } };
          }
          if (f.page === 1) {
            return { ...state, apps: { ...apps, fpv: { ...f, channel: f.selectedChannel, page: 0 } } };
          }
          if (f.page === 3) return adjustFpvSetup(state, now);
          return state;
        }
        case "netscan": {
          const n = apps.netscan;
          if (n.scanning) return withToast(state, "Scan in progress", now, 900);
          if (n.page === "hosts") return { ...state, apps: { ...apps, netscan: { ...n, page: "host" } } };
          if (n.page === "host") return { ...state, apps: { ...apps, netscan: { ...n, page: "hosts" } } };
          return { ...state, apps: { ...apps, netscan: { ...n, page: "hosts" } } };
        }
        case "mediabox":
          return applyTvAction(state, "ok", now);
        default:
          return state;
      }
    }
  }
}

function adjustRouting(state: DemoState, index: number, now: number): DemoState {
  if (index === 0) {
    const mode = state.system.mode === "NAT" ? "BRIDGE" : "NAT";
    return withToast({ ...state, system: { ...state.system, mode } }, `Mode ${mode}`, now);
  }
  if (index === 3) {
    const ipv6 = !state.system.ipv6;
    return withToast({ ...state, system: { ...state.system, ipv6 } }, `IPv6 ${ipv6 ? "on" : "off"}`, now);
  }
  return state;
}

export function networkSignal(index: number, scanRound: number): number {
  const network = WIFI_NETWORKS[index];
  const drift = ((scanRound * 17 + index * 9) % 9) - 4;
  return Math.max(12, Math.min(99, network.base + drift));
}

export function networkSignalDbm(signal: number): number {
  return Math.round(-30 - (100 - signal) * 0.65);
}

function adjustFpvSetup(state: DemoState, now: number): DemoState {
  const f = state.apps.fpv;
  const index = ((f.setupIndex % FPV_SETUP_ROWS.length) + FPV_SETUP_ROWS.length) % FPV_SETUP_ROWS.length;
  let next = { ...f };
  let message = "";
  if (index === 0) {
    next.stream = !f.stream;
    message = next.stream ? "Stream on" : "Stream off";
  } else if (index === 1) {
    next.gain = f.gain === 0 ? 1 : 0;
    message = `Gain ${next.gain === 0 ? "AGC" : "Manual +6 dB"}`;
  } else if (index === 2) {
    next.fit = f.fit === 0 ? 1 : 0;
    message = `Fit ${next.fit === 0 ? "Fit" : "Fill"}`;
  } else {
    next.autoTune = f.autoTune === 0 ? 1 : 0;
    message = `Auto-tune ${next.autoTune === 0 ? "Off" : "On"}`;
  }
  return withToast({ ...state, apps: { ...state.apps, fpv: next } }, message, now, 900);
}

function adjustLeftRight(state: DemoState, direction: -1 | 1, now: number): DemoState {
  const route = state.route;
  if (route.name === "power-meter" || route.name === "router") {
    return builtinModule.onAdjust?.(state, route.name, direction, now) ?? state;
  }
  if (route.name === "app" && isLabApp(route.app)) {
    return labOnAdjust(state, route.app, direction, now) ?? state;
  }
  if (route.name === "app" && isCustomApp(route.app)) {
    return customOnKey(state, route.app, direction < 0 ? "left" : "right", now) ?? state;
  }
  if (route.name === "settings") {
    if (state.cursor === 5) return state;
    return cycleSetting(state, state.cursor, direction, now);
  }
  if (route.name === "routing") {
    if (state.cursor === 0 || state.cursor === 3) return adjustRouting(state, state.cursor, now);
    return state;
  }
  if (route.name === "wifi-settings" && state.cursor === 0) return toggleWifi(state, now);
  if (route.name === "app") {
    if (route.app === "modem") {
      const apps = state.apps;
      if (apps.modem.selected === 3) return primaryAction(state, now);
      if (apps.modem.selected === 4) {
        const antenna = state.system.antenna === 0 ? 1 : 0;
        return withToast(
          { ...state, system: { ...state.system, antenna } },
          antenna === 0 ? "Antenna auto" : "Antenna external",
          now,
        );
      }
      return state;
    }
    if (route.app === "radio") {
      const volume = Math.max(0, Math.min(100, state.apps.radio.volume + direction * 10));
      return withToast(
        { ...state, apps: { ...state.apps, radio: { ...state.apps.radio, volume } } },
        `Volume ${volume}%`,
        now,
        850,
      );
    }
    if (route.app === "speedtest") {
      const st = state.apps.speedtest;
      if (st.phase === "ping" || st.phase === "download" || st.phase === "upload") return state;
      const server = (st.server + direction + SPEED_SERVERS.length) % SPEED_SERVERS.length;
      return withToast(
        {
          ...state,
          apps: {
            ...state.apps,
            speedtest: { ...st, server, phase: "idle", phaseStart: 0, download: 0, upload: 0, ping: 0 },
          },
        },
        SPEED_SERVERS[server].name,
        now,
        850,
      );
    }
    if (route.app === "wifi") {
      const w = state.apps.wifi;
      if (w.scanning || !state.system.wifiOn) return state;
      const selected = (w.selected + direction + WIFI_NETWORKS.length) % WIFI_NETWORKS.length;
      return { ...state, apps: { ...state.apps, wifi: { ...w, selected } } };
    }
    if (route.app === "camdetect") {
      const c = state.apps.camdetect;
      if (c.scanning || c.detail || !state.system.wifiOn) return state;
      const selected = (c.selected + direction + WIFI_CAMERAS.length) % WIFI_CAMERAS.length;
      return { ...state, apps: { ...state.apps, camdetect: { ...c, selected } } };
    }
    if (route.app === "wifisec") {
      const w = state.apps.wifisec;
      if (w.scanning || w.detail || !state.system.wifiOn) return state;
      const selected = (w.selected + direction + WIFI_AUDITS.length) % WIFI_AUDITS.length;
      return { ...state, apps: { ...state.apps, wifisec: { ...w, selected } } };
    }
    if (route.app === "fpv") {
      const f = state.apps.fpv;
      if (f.scanning) return state;
      if (f.page === 0) {
        const channel = (f.channel + direction + FPV_CHANNELS.length) % FPV_CHANNELS.length;
        return { ...state, apps: { ...state.apps, fpv: { ...f, channel, selectedChannel: channel } } };
      }
      if (f.page === 1) {
        const selectedChannel = (f.selectedChannel + direction + FPV_CHANNELS.length) % FPV_CHANNELS.length;
        return { ...state, apps: { ...state.apps, fpv: { ...f, selectedChannel } } };
      }
      if (f.page === 3) return adjustFpvSetup(state, now);
      return state;
    }
    if (route.app === "netscan") {
      const n = state.apps.netscan;
      if (n.scanning || n.page !== "hosts") return state;
      const selected = (n.selected + direction + NETWORK_HOSTS.length) % NETWORK_HOSTS.length;
      return { ...state, apps: { ...state.apps, netscan: { ...n, selected } } };
    }
  }
  return state;
}

function moveVertical(state: DemoState, delta: -1 | 1, now: number): DemoState {
  const route = state.route;
  if (route.name === "power-meter" || route.name === "router") {
    return builtinModule.onVertical?.(state, route.name, delta, now) ?? state;
  }
  if (route.name === "app") {
    if (isLabApp(route.app)) return labOnVertical(state, route.app, delta, now) ?? state;
    if (isCustomApp(route.app)) {
      return customOnKey(state, route.app, delta < 0 ? "up" : "down", now) ?? state;
    }
    const apps = state.apps;
    switch (route.app) {
      case "ping": {
        const p = apps.ping;
        if (p.running) return state;
        const target = (p.target + delta + PING_TARGETS.length) % PING_TARGETS.length;
        return {
          ...state,
          apps: {
            ...apps,
            ping: { ...p, target, seq: 0, sent: 0, recv: 0, lines: [] },
          },
        };
      }
      case "wifi": {
        const w = apps.wifi;
        if (!state.system.wifiOn || w.scanning) return state;
        const selected = (w.selected + delta + WIFI_NETWORKS.length) % WIFI_NETWORKS.length;
        return { ...state, apps: { ...apps, wifi: { ...w, selected } } };
      }
      case "radio": {
        const station = (apps.radio.station + delta + RADIO_STATIONS.length) % RADIO_STATIONS.length;
        return withToast(
          { ...state, apps: { ...apps, radio: { ...apps.radio, station } } },
          RADIO_STATIONS[station].name,
          now,
          900,
        );
      }
      case "speedtest": {
        const st = apps.speedtest;
        if (st.phase === "ping" || st.phase === "download" || st.phase === "upload") return state;
        const server = (st.server + delta + SPEED_SERVERS.length) % SPEED_SERVERS.length;
        return {
          ...state,
          apps: {
            ...apps,
            speedtest: { ...st, server, phase: "idle", phaseStart: 0, download: 0, upload: 0, ping: 0 },
          },
        };
      }
      case "modem": {
        const selected = (apps.modem.selected + delta + 5) % 5;
        return { ...state, apps: { ...apps, modem: { ...apps.modem, selected } } };
      }
      case "camdetect": {
        const c = apps.camdetect;
        if (c.scanning || c.detail || !state.system.wifiOn) return state;
        const selected = (c.selected + delta + WIFI_CAMERAS.length) % WIFI_CAMERAS.length;
        return { ...state, apps: { ...apps, camdetect: { ...c, selected } } };
      }
      case "wifisec": {
        const w = apps.wifisec;
        if (w.scanning || w.detail || !state.system.wifiOn) return state;
        const selected = (w.selected + delta + WIFI_AUDITS.length) % WIFI_AUDITS.length;
        return { ...state, apps: { ...apps, wifisec: { ...w, selected } } };
      }
      case "fpv": {
        const f = apps.fpv;
        if (f.scanning) return state;
        if (f.page === 0) {
          const actives = FPV_ACTIVE_CHANNELS;
          if (actives.length === 0) return state;
          const pos = actives.indexOf(f.channel);
          let nextPos: number;
          if (pos === -1) {
            nextPos = delta > 0 ? 0 : actives.length - 1;
          } else {
            nextPos = (pos + delta + actives.length) % actives.length;
          }
          const channel = actives[nextPos];
          return { ...state, apps: { ...apps, fpv: { ...f, channel, selectedChannel: channel } } };
        }
        if (f.page === 1) {
          const selectedChannel = (f.selectedChannel + delta + FPV_CHANNELS.length) % FPV_CHANNELS.length;
          return { ...state, apps: { ...apps, fpv: { ...f, selectedChannel } } };
        }
        if (f.page === 3) {
          const step = FPV_SETUP_ROWS.length;
          const setupIndex = (f.setupIndex + delta + step) % step;
          return { ...state, apps: { ...apps, fpv: { ...f, setupIndex } } };
        }
        return state;
      }
      case "netscan": {
        const n = apps.netscan;
        if (n.scanning || n.page !== "hosts") return state;
        const selected = (n.selected + delta + NETWORK_HOSTS.length) % NETWORK_HOSTS.length;
        return { ...state, apps: { ...apps, netscan: { ...n, selected } } };
      }
      default:
        return state;
    }
  }

  const count = rowCount(route, state);
  if (count <= 1) return state;
  const cursor = (state.cursor + delta + count) % count;
  return { ...state, cursor };
}

function handleAppSwitcher(state: DemoState): DemoState {
  if (state.switcher.open) return { ...state, switcher: { ...state.switcher, open: false } };
  const current = currentAppId(state);
  let openApps = state.openApps;
  if (current && !openApps.includes(current)) openApps = [...openApps, current];
  const items = ["home", ...openApps] as Array<"home" | AppId>;
  const index = current ? Math.max(0, items.indexOf(current)) : 0;
  return {
    ...state,
    openApps,
    switcher: { open: true, index },
    modal: null,
  };
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case "ptt":
      return { ...state, ptt: action.on && state.powered === "on" };

    case "tv":
      return applyTvAction(state, action.action, action.now);

    case "toggleApp": {
      const removing = !state.removedApps.includes(action.id);
      const removedApps = removing
        ? [...state.removedApps, action.id]
        : state.removedApps.filter((id) => id !== action.id);
      const openApps = removing ? state.openApps.filter((id) => id !== action.id) : state.openApps;
      const name = APPS.find((app) => app.id === action.id)?.name ?? action.id;
      return withToast(
        { ...state, removedApps, openApps },
        `${name} ${removing ? "removed" : "installed"}`,
        action.now,
        1100,
      );
    }

    case "powerLong": {
      if (state.powered === "off") return toBootMenu(state, action.now);
      if (state.powered === "boot") return state;
      return {
        ...state,
        powered: "off",
        toast: null,
        switcher: { open: false, index: 0 },
        modal: null,
        ptt: false,
        pressedKey: null,
      };
    }

    case "key": {
      const { key, now } = action;
      if (
        state.powered === "bootmenu" ||
        state.powered === "mcu" ||
        state.powered === "recovery" ||
        state.powered === "installer"
      ) {
        return handleBootKey(state, key, now);
      }
      if (state.powered !== "on") return state;
      const pressed = { ...state, pressedKey: key, pressedUntil: now + 140 };

      if (state.modal) {
        return { ...pressed, modal: null };
      }

      if (state.switcher.open) {
        switch (key) {
          case "left":
          case "up": {
            const items = switcherItems(pressed);
            return { ...pressed, switcher: { open: true, index: (pressed.switcher.index - 1 + items.length) % items.length } };
          }
          case "right":
          case "down": {
            const items = switcherItems(pressed);
            return { ...pressed, switcher: { open: true, index: (pressed.switcher.index + 1) % items.length } };
          }
          case "ok":
          case "run": {
            const items = switcherItems(pressed);
            const item = items[pressed.switcher.index] ?? "home";
            return switchTo(pressed, item, now);
          }
          case "edit":
            return killSelectedApp(pressed, now);
          case "back":
          case "esc":
          case "appsw":
            return { ...pressed, switcher: { ...pressed.switcher, open: false } };
          default:
            return pressed;
        }
      }

      if (key === "appsw") return handleAppSwitcher(pressed);
      if (key === "ptt") return pressed;

      if (pressed.route.name === "app" && pressed.route.app === "mediabox") {
        switch (key) {
          case "up":
          case "down":
          case "left":
          case "right":
          case "ok":
          case "back":
            return applyTvAction(pressed, key, now);
          case "run":
            return applyTvAction(pressed, "ok", now);
          case "view":
            return applyTvAction(pressed, "playpause", now);
          case "edit":
            return applyTvAction(pressed, "stop", now);
          case "esc":
            return handleSoft(pressed, 0, now);
          case "power":
            return handleSoft(pressed, 2, now);
          default:
            break;
        }
      }

      switch (key) {
        case "esc":
          return handleSoft(pressed, 0, now);
        case "view":
          return handleSoft(pressed, 1, now);
        case "power":
          return handleSoft(pressed, 2, now);
        case "edit":
          return handleSoft(pressed, 3, now);
        case "run":
          return handleSoft(pressed, 4, now);
        case "ok":
          return primaryAction(pressed, now);
        case "back":
          return handleBack(pressed, now);
        case "up":
          return { ...moveVertical(pressed, -1, now), pressedKey: key, pressedUntil: now + 140 };
        case "down":
          return { ...moveVertical(pressed, 1, now), pressedKey: key, pressedUntil: now + 140 };
        case "left":
          return { ...adjustLeftRight(pressed, -1, now), pressedKey: key, pressedUntil: now + 140 };
        case "right":
          return { ...adjustLeftRight(pressed, 1, now), pressedKey: key, pressedUntil: now + 140 };
      }
      return pressed;
    }

    case "tick": {
      const { now } = action;
      let next = state;
      let changed = false;

      const modeNext = tickBootModes(next, now);
      if (modeNext && modeNext !== next) {
        next = modeNext;
        changed = true;
      }

      if (next.powered === "boot" && now >= next.bootStartedAt + BOOT_MS) {
        const booted = next.bootProfile;
        let route: Screen = { name: "home" };
        let openApps: AppId[] = [];
        let history: Screen[] = [];
        let cursor = 0;
        if (booted === "media") {
          route = { name: "app", app: "mediabox" };
          openApps = ["mediabox"];
          history = [{ name: "home" }];
        } else if (booted === "router") {
          route = { name: "router" };
          history = [{ name: "home" }];
        }
        next = {
          ...next,
          powered: "on",
          activeProfile: booted,
          bootAt: next.bootStartedAt,
          route,
          history,
          cursor,
          cursors: {},
          apps: createAppStates(next.bootStartedAt),
          builtin: createBuiltinStates(),
          openApps,
          switcher: { open: false, index: 0 },
          modal: null,
          toast: booted === "router" ? { text: "Router profile · NAT ready", until: now + 1800 } : booted === "nogfx" ? { text: "No Graphics · video off", until: now + 1600 } : null,
          pressedKey: null,
          pressedUntil: 0,
        };
        if (route.name === "router") {
          next = builtinModule.onOpen?.(next, "router", now) ?? next;
        }
        changed = true;
      }

      if (
        next.powered === "on" &&
        (next.route.name === "power-meter" || next.route.name === "router")
      ) {
        const builtinNext = builtinModule.onTick?.(next, next.route.name as BuiltinScreen, now);
        if (builtinNext && builtinNext !== next) {
          next = builtinNext;
          changed = true;
        }
      }

      if (next.powered === "on" && next.route.name === "app" && isLabApp(next.route.app)) {
        const labNext = labOnTick(next, next.route.app, now);
        if (labNext && labNext !== next) {
          next = labNext;
          changed = true;
        }
      }

      if (next.powered === "on" && next.route.name === "app" && isCustomApp(next.route.app)) {
        const customNext = customOnTick(next, next.route.app, now);
        if (customNext && customNext !== next) {
          next = customNext;
          changed = true;
        }
      }

      if (next.powered === "on" && next.route.name === "app" && next.route.app === "ping") {
        const p = next.apps.ping;
        if (p.running && now >= p.nextAt) {
          const target = PING_TARGETS[p.target];
          const seq = p.seq + 1;
          const timeout = seq % 6 === 0;
          const jitter = (((seq * 37 + p.target * 11) % 17) - 8) / 10;
          const latency = Math.max(1.2, target.base + jitter);
          const text = timeout
            ? `Request timeout for icmp_seq=${seq}`
            : `icmp_seq=${seq} ttl=${target.ttl} time=${latency.toFixed(1)} ms`;
          const lines = [...p.lines, { text, ok: !timeout }].slice(-4);
          next = {
            ...next,
            apps: {
              ...next.apps,
              ping: {
                ...p,
                seq,
                sent: p.sent + 1,
                recv: p.recv + (timeout ? 0 : 1),
                nextAt: Math.max(now, p.nextAt) + 680,
                lines,
              },
            },
          };
          changed = true;
        }
      }

      if (next.powered === "on" && next.apps.wifi.scanning && now >= next.apps.wifi.scanStart + 1500) {
        const scanRound = next.apps.wifi.scanRound + 1;
        next = withToast(
          {
            ...next,
            apps: {
              ...next.apps,
              wifi: { ...next.apps.wifi, scanning: false, scanRound },
            },
          },
          "Scan complete · 7 networks",
          now,
          1400,
        );
        changed = true;
      }

      if (
        next.powered === "on" &&
        next.apps.camdetect.scanning &&
        now >= next.apps.camdetect.scanStart + 1700
      ) {
        const scanRound = next.apps.camdetect.scanRound + 1;
        next = withToast(
          {
            ...next,
            apps: {
              ...next.apps,
              camdetect: { ...next.apps.camdetect, scanning: false, scanRound },
            },
          },
          `Scan complete · ${WIFI_CAMERAS.length} cameras`,
          now,
          1400,
        );
        changed = true;
      }

      if (
        next.powered === "on" &&
        next.apps.wifisec.scanning &&
        now >= next.apps.wifisec.scanStart + 1900
      ) {
        const scanRound = next.apps.wifisec.scanRound + 1;
        next = withToast(
          {
            ...next,
            apps: {
              ...next.apps,
              wifisec: { ...next.apps.wifisec, scanning: false, scanRound },
            },
          },
          "Audit complete · 2 high risk",
          now,
          1400,
        );
        changed = true;
      }

      if (next.powered === "on" && next.apps.fpv.scanning && now >= next.apps.fpv.scanStart + 2000) {
        const f = next.apps.fpv;
        const found = Object.keys(FPV_SIGNALS);
        const current = FPV_CHANNELS[f.channel];
        let channel = current && FPV_SIGNALS[current.name] ? f.channel : FPV_DEFAULT_CHANNEL;
        if (f.autoTune === 1) {
          let strongest = "";
          let peak = -999;
          for (const [name, signal] of Object.entries(FPV_SIGNALS)) {
            if (signal.dbm > peak) {
              peak = signal.dbm;
              strongest = name;
            }
          }
          const best = FPV_CHANNELS.findIndex((item) => item.name === strongest);
          if (best >= 0) channel = best;
        }
        next = withToast(
          {
            ...next,
            apps: {
              ...next.apps,
              fpv: { ...f, scanning: false, found, scanned: true, channel, selectedChannel: channel },
            },
          },
          `Scan complete · ${found.length} carriers`,
          now,
          1400,
        );
        changed = true;
      }

      if (
        next.powered === "on" &&
        next.apps.netscan.scanning &&
        now >= next.apps.netscan.scanStart + 1700
      ) {
        const scanRound = next.apps.netscan.scanRound + 1;
        next = withToast(
          {
            ...next,
            apps: {
              ...next.apps,
              netscan: { ...next.apps.netscan, scanning: false, scanRound, page: "hosts" },
            },
          },
          `Scan complete · ${NETWORK_HOSTS.length} hosts`,
          now,
          1400,
        );
        changed = true;
      }

      if (next.powered === "on" && next.route.name === "app" && next.route.app === "speedtest") {
        const st = next.apps.speedtest;
        const server = SPEED_SERVERS[st.server];
        if (st.phase === "ping" && now >= st.phaseStart + 1000) {
          next = {
            ...next,
            apps: { ...next.apps, speedtest: { ...st, phase: "download", phaseStart: now, download: 0 } },
          };
          changed = true;
        } else if (st.phase === "download" && now >= st.phaseStart + 2600) {
          next = {
            ...next,
            apps: {
              ...next.apps,
              speedtest: { ...st, phase: "upload", phaseStart: now, download: server.download, upload: 0 },
            },
          };
          changed = true;
        } else if (st.phase === "upload" && now >= st.phaseStart + 2200) {
          next = withToast(
            {
              ...next,
              apps: {
                ...next.apps,
                speedtest: { ...st, phase: "done", phaseStart: now, download: server.download, upload: server.upload },
              },
            },
            "Speedtest complete",
            now,
            1400,
          );
          changed = true;
        }
      }

      if (next.powered === "on" && showTv(next)) {
        const tvNext = tickTv(next, now, true);
        if (tvNext !== next) {
          next = tvNext;
          changed = true;
        }
      }

      if (next.pressedKey !== null && next.pressedUntil <= now) {
        next = { ...next, pressedKey: null, pressedUntil: 0 };
        changed = true;
      }
      if (next.toast && next.toast.until <= now) {
        next = { ...next, toast: null };
        changed = true;
      }
      return changed ? next : state;
    }
  }
}

export function pressedSlot(state: DemoState, now: number): number | null {
  if (!state.pressedKey || now >= state.pressedUntil) return null;
  switch (state.pressedKey) {
    case "esc":
      return 0;
    case "view":
      return 1;
    case "power":
      return 2;
    case "edit":
      return 3;
    case "run":
      return 4;
    default:
      return null;
  }
}

export function keyKind(key: Key): "nav" | "ok" | "back" | "power" {
  if (key === "ok" || key === "run") return "ok";
  if (key === "back" || key === "esc") return "back";
  if (key === "power") return "power";
  return "nav";
}
