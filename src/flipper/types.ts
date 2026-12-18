export type Key =
  | "up"
  | "down"
  | "left"
  | "right"
  | "ok"
  | "back"
  | "esc"
  | "view"
  | "edit"
  | "run"
  | "power"
  | "appsw"
  | "ptt";

export type LabAppId =
  | "browser"
  | "radiodet"
  | "videoplayer"
  | "screenrec"
  | "voicerec"
  | "usbanalyzer"
  | "usbaudio"
  | "usbkb"
  | "usbdevice"
  | "thermals"
  | "doom"
  | "python"
  | "js"
  | "breathled"
  | "diskbench"
  | "dither"
  | "ethled"
  | "ethtester"
  | "nau8822"
  | "netleds"
  | "tonelab"
  | "modules";

export type CustomAppId = `custom:${string}`;
export type LocalAppId = `local:${string}`;

/** Plain-data state slice of one app loaded from `/apps`. */
export type CustomState = Record<string, unknown>;

export type AppId =
  | "fpv"
  | "camdetect"
  | "wifisec"
  | "netscan"
  | "mediabox"
  | "hello"
  | "sysmon"
  | "wifi"
  | "uptime"
  | "ping"
  | "radio"
  | "speedtest"
  | "modem"
  | LabAppId
  | CustomAppId
  | LocalAppId;

export type OSProfileId = "normal" | "desktop" | "media" | "router" | "minimal" | "nogfx";

export type Powered = "off" | "bootmenu" | "boot" | "on" | "mcu" | "recovery" | "installer";

export type TvAction =
  | "up"
  | "down"
  | "left"
  | "right"
  | "ok"
  | "back"
  | "playpause"
  | "stop"
  | "volup"
  | "voldown";

export type Screen =
  | { name: "home" }
  | { name: "quick-settings" }
  | { name: "apps" }
  | { name: "app"; app: AppId }
  | { name: "network" }
  | { name: "wifi-settings" }
  | { name: "ethernet" }
  | { name: "routing" }
  | { name: "disk" }
  | { name: "battery" }
  | { name: "settings" }
  | { name: "power" }
  | { name: "power-meter" }
  | { name: "router" }
  | { name: "about" };

export interface Modal {
  title: string;
  lines: string[];
}

export interface PingLine {
  text: string;
  ok: boolean;
}

export interface TvState {
  section: number;
  focus: "sidebar" | "content";
  index: number;
  mode: "browse" | "player" | "slideshow";
  playing: boolean;
  position: number;
  duration: number;
  volume: number;
  photoElapsed: number;
  lastTickAt: number;
  addons: boolean[];
  settingValues: number[];
  /** Saved playback position in seconds, keyed by `section:index`. */
  progress: Record<string, number>;
  /** Timestamp when the sleep timer stops playback; 0 means off. */
  sleepDeadline: number;
}

/**
 * Shared state record for the catalog apps rendered by the lab modules.
 * `page`, `cursor`, `step` and `mode` are small integer state machines; the
 * remaining fields cover timers, gauges, text input and historical readouts.
 */
export interface LabAppState {
  page: number;
  cursor: number;
  running: boolean;
  step: number;
  startedAt: number;
  value: number;
  value2: number;
  mode: number;
  text: string;
  lines: string[];
  flags: number[];
}

export interface AppStates {
  hello: { presses: number; page: "main" | "canvas" };
  sysmon: { page: number; refreshedAt: number };
  uptime: {
    paused: boolean;
    accumulatedMs: number;
    runningSince: number;
    format: number;
  };
  ping: {
    target: number;
    running: boolean;
    nextAt: number;
    seq: number;
    sent: number;
    recv: number;
    lines: PingLine[];
  };
  wifi: {
    selected: number;
    scanning: boolean;
    scanStart: number;
    scanRound: number;
  };
  camdetect: {
    scanning: boolean;
    scanStart: number;
    scanRound: number;
    selected: number;
    detail: boolean;
  };
  wifisec: {
    scanning: boolean;
    scanStart: number;
    scanRound: number;
    selected: number;
    detail: boolean;
  };
  fpv: {
    channel: number;
    selectedChannel: number;
    page: number;
    scanning: boolean;
    scanStart: number;
    found: string[];
    scanned: boolean;
    stream: boolean;
    gain: number;
    fit: number;
    autoTune: number;
    setupIndex: number;
  };
  netscan: {
    scanning: boolean;
    scanStart: number;
    scanRound: number;
    selected: number;
    page: "hosts" | "host" | "passive";
  };
  radio: { station: number; playing: boolean; volume: number };
  speedtest: {
    server: number;
    phase: "idle" | "ping" | "download" | "upload" | "done";
    phaseStart: number;
    download: number;
    upload: number;
    ping: number;
  };
  modem: { selected: number };
  lab: Record<LabAppId, LabAppState>;
  custom: Record<string, CustomState>;
}

export interface Settings {
  backlight: number;
  sound: boolean;
  haptics: boolean;
  autolock: number;
  clock24: boolean;
  dnd: boolean;
  batterySaver: boolean;
  /** Backlight level to restore when Battery Saver is switched off. */
  saverPrevBacklight: number;
}

export interface SystemState {
  wifiOn: boolean;
  ipv6: boolean;
  nat: boolean;
  mode: "NAT" | "BRIDGE";
  dataOn: boolean;
  antenna: number;
  hotspotOn: boolean;
  vpnOn: boolean;
  firewallOn: boolean;
}

export interface ProfileEntry {
  id: string;
  base: OSProfileId;
  name: string;
  short: string;
  tag: string;
  detail: string;
  icon: string;
  phases: [string, string, string];
  stock: boolean;
}

export interface SnapshotEntry {
  id: string;
  name: string;
  sourceId: string;
  sourceName: string;
  base: OSProfileId;
  createdAt: number;
  sizeMb: number;
  kind: "stock" | "manual" | "auto";
}

export type BootPanel = "menu" | "manage" | "snapshots" | "options";

export interface PowerMeterState {
  page: number;
  scenario: number;
  charger: boolean;
  cursor: number;
  /** Rolling draw samples in watts, newest last (max 60). */
  history: number[];
  /** Monotonic peak draw since the meter was opened/reset. */
  peak: number;
  /** Monotonic timestamp of the last recorded sample. */
  lastSampleAt: number;
}

export interface RouterHudState {
  page: number;
  cursor: number;
  failover: boolean;
  /** Per-client QoS priority (0 low, 1 normal, 2 high). */
  qos: number[];
  /** Per-client static lease reservation flag. */
  leases: number[];
}

export interface BuiltinStates {
  powerMeter: PowerMeterState;
  router: RouterHudState;
}

export interface BootState {
  panel: BootPanel;
  cursor: number;
  defaultId: string;
  storage: "ufs" | "sd";
  kernel: "mainline" | "bsp";
  video: "default" | "dp4k" | "nogfx";
  nextCustomId: number;
  snapshots: SnapshotEntry[];
  snapshotCursor: number;
  modeCursor: number;
  modeStep: number;
  modeStartedAt: number;
  modeOption: number;
  modeLines: string[];
}

export interface NotificationEntry {
  text: string;
  at: number;
}

export interface DemoState {
  powered: Powered;
  bootStartedAt: number;
  bootReason: "boot" | "reboot";
  bootAt: number;
  activeProfile: OSProfileId;
  bootProfile: OSProfileId;
  activeProfileName: string;
  bootProfileName: string;
  activeEntryId: string;
  profiles: ProfileEntry[];
  boot: BootState;
  bootMenuIndex: number;
  route: Screen;
  history: Screen[];
  cursor: number;
  cursors: Record<string, number>;
  apps: AppStates;
  builtin: BuiltinStates;
  tv: TvState;
  openApps: AppId[];
  removedApps: AppId[];
  switcher: { open: boolean; index: number };
  modal: Modal | null;
  settings: Settings;
  system: SystemState;
  toast: { text: string; until: number } | null;
  /** Recent toast messages, newest last (max 8). */
  notifications: NotificationEntry[];
  /** Selected category index on the Apps screen. */
  appFilter: number;
  pressedKey: Key | null;
  pressedUntil: number;
  ptt: boolean;
}

export type DemoAction =
  | { type: "key"; key: Key; now: number }
  | { type: "powerLong"; now: number }
  | { type: "ptt"; on: boolean }
  | { type: "tv"; action: TvAction; now: number }
  | { type: "toggleApp"; id: AppId; now: number }
  | { type: "tick"; now: number };

export function routeKey(screen: Screen): string {
  return screen.name === "app" ? `app:${screen.app}` : screen.name;
}
