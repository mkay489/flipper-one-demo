import type { AppId, Key, OSProfileId } from "./types";
import { LAB_APP_META } from "./lab/catalog";
import { CUSTOM_APP_META } from "./custom/registry";

export const PANEL = { width: 256, height: 144 } as const;

export const DEVICE = {
  width: 1740,
  height: 743,
  screen: { left: 33.7931, top: 22.4764, width: 33.8506, height: 44.6837 },
} as const;

export type ZoneAction = Key | "touchpad";

export interface DeviceZone {
  action: ZoneAction;
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
  shape?: "round" | "cut" | "pad";
  touch?: boolean;
}

// Hotspot geometry as fractions of the 1740×743 Flipper One render
// (public/assets/device.png). 13 hardware buttons plus the touchpad: the
// middle soft key is the power button, the dark key below the D-pad is the
// app switcher, and the orange round key on the lower right is Back.
export const DEVICE_ZONES: DeviceZone[] = [
  { action: "ptt", label: "PTT", left: 0.204598, top: 0.030956, width: 0.07931, height: 0.047106 },
  { action: "touchpad", label: "TOUCHPAD", left: 0.12931, top: 0.417227, width: 0.162069, height: 0.269179, shape: "pad", touch: true },
  { action: "esc", label: "ESC", left: 0.337931, top: 0.7214, width: 0.065517, height: 0.071332 },
  { action: "view", label: "VIEW", left: 0.406897, top: 0.7214, width: 0.064368, height: 0.071332 },
  { action: "power", label: "POWER", left: 0.474713, top: 0.7214, width: 0.064368, height: 0.071332 },
  { action: "edit", label: "EDIT", left: 0.542529, top: 0.7214, width: 0.064368, height: 0.071332 },
  { action: "run", label: "RUN", left: 0.61092, top: 0.7214, width: 0.063793, height: 0.071332 },
  { action: "up", label: "UP", left: 0.772989, top: 0.267833, width: 0.055172, height: 0.113055 },
  { action: "left", label: "LEFT", left: 0.724713, top: 0.35397, width: 0.048276, height: 0.183042 },
  { action: "ok", label: "OK", left: 0.772989, top: 0.380888, width: 0.055172, height: 0.129206, shape: "round" },
  { action: "right", label: "RIGHT", left: 0.828161, top: 0.35397, width: 0.048276, height: 0.183042 },
  { action: "down", label: "DOWN", left: 0.772989, top: 0.510094, width: 0.055172, height: 0.09825 },
  { action: "appsw", label: "APP SWITCHER", left: 0.715517, top: 0.608345, width: 0.071264, height: 0.130552 },
  { action: "back", label: "BACK", left: 0.856897, top: 0.629879, width: 0.055172, height: 0.130552, shape: "round" },
];

export interface OSProfile {
  id: OSProfileId;
  name: string;
  short: string;
  tag: string;
  detail: string;
  icon: string;
  phases: [string, string, string];
}

export const OS_PROFILES: OSProfile[] = [
  {
    id: "normal",
    name: "Normal",
    short: "Basic",
    tag: "OPENUI",
    detail: "Handheld OpenUI with every app.",
    icon: "desktop.png",
    phases: ["MOUNTING ROOTFS", "STARTING OPENUI", "LOADING APPS"],
  },
  {
    id: "desktop",
    name: "Desktop Mode",
    short: "Desktop",
    tag: "USB-C / 4K",
    detail: "Full desktop over USB-C DisplayPort.",
    icon: "desktop.png",
    phases: ["MOUNTING PROFILE", "STARTING DISPLAY", "OPENING DESKTOP"],
  },
  {
    id: "media",
    name: "TV Media Box",
    short: "Media",
    tag: "HDMI / CEC",
    detail: "Kodi, Plex + Chromium on a 4K TV.",
    icon: "media.png",
    phases: ["MOUNTING PROFILE", "STARTING HDMI OUTPUT", "LAUNCHING KODI"],
  },
  {
    id: "router",
    name: "Router",
    short: "Router",
    tag: "MULTI-WAN",
    detail: "Gateway, failover, hotspot, firewall.",
    icon: "router.png",
    phases: ["MOUNTING PROFILE", "BRINGING UP UPLINKS", "STARTING ROUTER"],
  },
  {
    id: "nogfx",
    name: "No Graphics",
    short: "No-GFX",
    tag: "HEADLESS",
    detail: "Minimal Linux with video hardware disabled.",
    icon: "system.png",
    phases: ["MOUNTING PROFILE", "DISABLING VIDEO", "STARTING HEADLESS"],
  },
  {
    id: "minimal",
    name: "Minimal System",
    short: "Minimal",
    tag: "CLI",
    detail: "Small base system, no extras.",
    icon: "system.png",
    phases: ["MOUNTING PROFILE", "STARTING BASE SYSTEM", "WAITING FOR INPUT"],
  },
];

export interface AppMeta {
  id: AppId;
  name: string;
  description: string;
  icon: string;
  status: string;
  runtime: string;
}

const CORE: Record<string, AppMeta> = {
  fpv: {
    id: "fpv",
    name: "FPV Receiver",
    description: "Analog 5.8 GHz video on the panel. Scan channels, tune and stream.",
    icon: "lab-fpv.png",
    status: "5.8G",
    runtime: "Rust · SDR · MT7921",
  },
  camdetect: {
    id: "camdetect",
    name: "Wi-Fi Cam Detector",
    description: "Passive scan for nearby Wi-Fi cameras by radio and traffic signatures.",
    icon: "wifi_100.png",
    status: "radar",
    runtime: "Rust · Wi-Fi monitor",
  },
  wifisec: {
    id: "wifisec",
    name: "WLAN Security",
    description: "Audit nearby Wi-Fi networks for weak encryption, WPS and rogue APs.",
    icon: "system_info.png",
    status: "audit",
    runtime: "Rust · audit",
  },
  netscan: {
    id: "netscan",
    name: "Network Scanner",
    description: "Discover hosts, open ports and services, and watch passive anomalies.",
    icon: "network_animated.png",
    status: "LAN",
    runtime: "Rust · sensor",
  },
  mediabox: {
    id: "mediabox",
    name: "TV Media Box",
    description: "HDMI-CEC remote for Kodi, Plex and Chromium on the big screen.",
    icon: "desktop.png",
    status: "HDMI",
    runtime: "Kodi · Plex · CEC",
  },
  hello: {
    id: "hello",
    name: "Hello World",
    description: "The smallest OpenUI app. Rows, a gauge and a canvas page.",
    icon: "lab-hello.png",
    status: "demo",
    runtime: "Rust · OpenUI app",
  },
  sysmon: {
    id: "sysmon",
    name: "System Monitor",
    description: "Live CPU, GPU, memory and thermal readings with sparklines.",
    icon: "lab-sysmon.png",
    status: "live",
    runtime: "Rust · OpenUI app",
  },
  wifi: {
    id: "wifi",
    name: "Wi-Fi Scanner",
    description: "Visible access points, signal strength and security details.",
    icon: "lab-wifi.png",
    status: "wlan",
    runtime: "Rust · OpenUI app",
  },
  uptime: {
    id: "uptime",
    name: "Uptime",
    description: "System uptime, boot time and load average.",
    icon: "lab-uptime.png",
    status: "live",
    runtime: "JavaScript · runtime",
  },
  ping: {
    id: "ping",
    name: "Ping",
    description: "ICMP reachability test with live replies and packet loss.",
    icon: "lab-ping.png",
    status: "net",
    runtime: "Python · runtime",
  },
  radio: {
    id: "radio",
    name: "Internet Radio",
    description: "A list of stations, a live spectrum and panel volume control.",
    icon: "lab-radio.png",
    status: "audio",
    runtime: "Rust · OpenUI app",
  },
  speedtest: {
    id: "speedtest",
    name: "Speed Test",
    description: "Latency, download and upload measurement against a server.",
    icon: "lab-speedtest.png",
    status: "net",
    runtime: "Rust · framework",
  },
  modem: {
    id: "modem",
    name: "5G Modem",
    description: "ModemManager view: carrier, signal, RSRP, RSRQ, SINR and data.",
    icon: "modem_5g.png",
    status: "5G",
    runtime: "Rust · framework",
  },
};

const LAB = new Map<string, AppMeta>(LAB_APP_META.map((app) => [app.id, app]));
function lab(id: string): AppMeta {
  const meta = LAB.get(id);
  if (!meta) throw new Error(`Missing lab app metadata: ${id}`);
  return meta;
}

/** All 29 catalog apps, 6 built-in/lab expansions and apps from `/apps`. */
export const APPS: AppMeta[] = [
  CORE.fpv,
  lab("radiodet"),
  CORE.wifi,
  CORE.camdetect,
  CORE.wifisec,
  CORE.netscan,
  CORE.ping,
  CORE.speedtest,
  lab("browser"),
  CORE.modem,
  CORE.mediabox,
  CORE.radio,
  lab("videoplayer"),
  lab("screenrec"),
  lab("voicerec"),
  CORE.sysmon,
  CORE.uptime,
  lab("thermals"),
  lab("doom"),
  CORE.hello,
  lab("python"),
  lab("js"),
  lab("usbanalyzer"),
  lab("usbaudio"),
  lab("usbkb"),
  lab("usbdevice"),
  lab("breathled"),
  lab("diskbench"),
  lab("dither"),
  lab("ethled"),
  lab("ethtester"),
  lab("nau8822"),
  lab("netleds"),
  lab("tonelab"),
  lab("modules"),
  ...CUSTOM_APP_META,
];

/** Apps currently installed on the simulated device (all minus removed ones). */
export function installedApps(removed: readonly AppId[]): AppMeta[] {
  return APPS.filter((app) => !removed.includes(app.id));
}

export const ICON_FILES = [
  "desktop.png",
  "apps_animated.png",
  "network_animated.png",
  "settings_animated.png",
  "power_settings.png",
  "about.png",
  "wifi.png",
  "ethernet.png",
  "modem_5g.png",
  "router.png",
  "sdcard.png",
  "battery_vertical.png",
  "media.png",
  "folder.png",
  "info_icon.png",
  "system.png",
  "spinner_22x20px.png",
  "system_info.png",
  "wifi_100.png",
  ...[
    "fpv", "hello", "sysmon", "wifi", "uptime", "ping", "radio", "speedtest",
    "browser", "radiodet", "videoplayer", "screenrec", "voicerec", "usbanalyzer",
    "usbaudio", "usbkb", "usbdevice", "thermals", "doom", "python", "js",
    "breathled", "diskbench", "dither", "ethled", "ethtester", "nau8822",
    "netleds", "tonelab",
  ].map((key) => `lab-${key}.png`),
] as const;

export const FONT_SPECS = [
  {
    family: "Inter Variable",
    url: "/fonts/Inter-Variable.woff2",
    weight: "100 900",
    log: "WEB FONT / INTER VARIABLE",
  },
  {
    family: "OpenMono",
    url: "/fonts/flipctl/HaxrCorp4090-FlipCTL.ttf",
    weight: "400",
    log: "PANEL FONT / OPENMONO",
  },
  {
    family: "OpenBusy",
    url: "/fonts/flipctl/Busy9px-FlipCTL.ttf",
    weight: "400",
    log: "PANEL FONT / BUSY9PX",
  },
  {
    family: "OpenSporty",
    url: "/fonts/flipctl/Born2bSportyV2-FlipCTL.ttf",
    weight: "400",
    log: "PANEL FONT / BORN2BSPORTYV2",
  },
] as const;

export interface WifiNetwork {
  ssid: string;
  security: string;
  channel: number;
  freq: string;
  base: number;
  bssid: string;
}

export const WIFI_NETWORKS: WifiNetwork[] = [
  { ssid: "Flipper One", security: "WPA3", channel: 36, freq: "5 GHz", base: 92, bssid: "A4:2B:8C:11:7E:20" },
  { ssid: "Handheld-Guest", security: "WPA2", channel: 6, freq: "2.4 GHz", base: 78, bssid: "A4:2B:8C:11:7E:21" },
  { ssid: "TowerNet 5G", security: "WPA3", channel: 100, freq: "5 GHz", base: 67, bssid: "F0:9F:C2:44:0A:91" },
  { ssid: "Home_2.4", security: "WPA2", channel: 1, freq: "2.4 GHz", base: 58, bssid: "E8:94:F6:32:1D:04" },
  { ssid: "Cafe_Free", security: "OPEN", channel: 11, freq: "2.4 GHz", base: 44, bssid: "3C:84:6A:9E:12:B7" },
  { ssid: "Neighbor-IoT", security: "WPA2", channel: 40, freq: "5 GHz", base: 33, bssid: "50:C7:BF:07:66:12" },
  { ssid: "Workshop-6E", security: "WPA3", channel: 37, freq: "6 GHz", base: 26, bssid: "D8:3A:DD:5A:90:3F" },
];

export interface WifiCamera {
  name: string;
  kind: string;
  vendor: string;
  model: string;
  bssid: string;
  channel: number;
  freq: string;
  dbm: number;
  distance: string;
  confidence: number;
  reason: string;
  shortReason: string;
}

export const WIFI_CAMERAS: WifiCamera[] = [
  {
    name: "FRONT-DOOR-CAM",
    kind: "Doorbell",
    vendor: "Espressif",
    model: "ESP32-CAM",
    bssid: "84:F7:03:6A:2C:10",
    channel: 6,
    freq: "2.4 GHz",
    dbm: -48,
    distance: "~3 m",
    confidence: 96,
    reason: "Camera OUI + RTSP/ONVIF probe + constant uplink",
    shortReason: "OUI + RTSP probe",
  },
  {
    name: "BabyCam_2F",
    kind: "Baby monitor",
    vendor: "Tuya Smart",
    model: "TY-WCAM01",
    bssid: "18:69:D8:4B:11:7A",
    channel: 11,
    freq: "2.4 GHz",
    dbm: -57,
    distance: "~6 m",
    confidence: 91,
    reason: "Tuya camera OUI + P2P keepalive traffic",
    shortReason: "Tuya OUI + P2P",
  },
  {
    name: "IPCam-4A2C",
    kind: "IP camera",
    vendor: "Hikvision",
    model: "DS-2CD2",
    bssid: "44:19:B6:4A:2C:91",
    channel: 3,
    freq: "2.4 GHz",
    dbm: -63,
    distance: "~9 m",
    confidence: 88,
    reason: "ONVIF multicast + RTSP server banner",
    shortReason: "ONVIF + RTSP",
  },
  {
    name: "PTZ-GARDEN",
    kind: "PTZ camera",
    vendor: "Reolink",
    model: "RLC-820A",
    bssid: "EC:71:DB:09:7F:42",
    channel: 36,
    freq: "5 GHz",
    dbm: -67,
    distance: "~12 m",
    confidence: 82,
    reason: "Camera OUI + RTSP port 554 open",
    shortReason: "Camera OUI + port 554",
  },
  {
    name: "DASHCAM_AP",
    kind: "Dashcam",
    vendor: "70mai",
    model: "A800S",
    bssid: "A0:BD:1D:66:0E:31",
    channel: 1,
    freq: "2.4 GHz",
    dbm: -72,
    distance: "~16 m",
    confidence: 74,
    reason: "Dashcam AP name pattern + camera OUI",
    shortReason: "AP pattern + OUI",
  },
];

export interface WifiAudit {
  ssid: string;
  security: string;
  grade: string;
  score: number;
  channel: number;
  freq: string;
  bssid: string;
  issues: string[];
  advice: string;
  level: "ok" | "warn" | "risk";
}

export const WIFI_AUDITS: WifiAudit[] = [
  {
    ssid: "Flipper One",
    security: "WPA3-SAE",
    grade: "A",
    score: 94,
    channel: 36,
    freq: "5 GHz",
    bssid: "A4:2B:8C:11:7E:20",
    issues: ["PMF required", "No WPS"],
    advice: "No action needed.",
    level: "ok",
  },
  {
    ssid: "Workshop-6E",
    security: "WPA3-SAE",
    grade: "A",
    score: 90,
    channel: 37,
    freq: "6 GHz",
    bssid: "D8:3A:DD:5A:90:3F",
    issues: ["PMF enabled", "WPA3 only"],
    advice: "No action needed.",
    level: "ok",
  },
  {
    ssid: "TowerNet 5G",
    security: "WPA3 / WPA2",
    grade: "B",
    score: 80,
    channel: 100,
    freq: "5 GHz",
    bssid: "F0:9F:C2:44:0A:91",
    issues: ["Transition mode", "WPA2 fallback"],
    advice: "Use WPA3-only where possible.",
    level: "warn",
  },
  {
    ssid: "Handheld-Guest",
    security: "WPA2-PSK",
    grade: "B",
    score: 72,
    channel: 6,
    freq: "2.4 GHz",
    bssid: "A4:2B:8C:11:7E:21",
    issues: ["WPA2 only", "PMF optional"],
    advice: "Enable PMF and WPA3 transition.",
    level: "warn",
  },
  {
    ssid: "Home_2.4",
    security: "WPA2-PSK",
    grade: "C",
    score: 58,
    channel: 1,
    freq: "2.4 GHz",
    bssid: "E8:94:F6:32:1D:04",
    issues: ["WPS enabled", "WPA2 only"],
    advice: "Disable WPS, move to WPA3.",
    level: "warn",
  },
  {
    ssid: "Neighbor-IoT",
    security: "WPA2-PSK",
    grade: "D",
    score: 42,
    channel: 40,
    freq: "5 GHz",
    bssid: "50:C7:BF:07:66:12",
    issues: ["WPS PIN active", "Default admin"],
    advice: "Disable WPS and change default login.",
    level: "risk",
  },
  {
    ssid: "Cafe_Free",
    security: "OPEN",
    grade: "F",
    score: 14,
    channel: 11,
    freq: "2.4 GHz",
    bssid: "3C:84:6A:9E:12:B7",
    issues: ["No encryption", "Evil twin suspected"],
    advice: "Use a VPN; avoid sensitive traffic.",
    level: "risk",
  },
];

export interface FpvChannel {
  name: string;
  band: string;
  number: number;
  mhz: number;
}

const FPV_BANDS: Array<[string, number[]]> = [
  ["A", [5865, 5845, 5825, 5805, 5785, 5765, 5745, 5725]],
  ["B", [5733, 5752, 5771, 5790, 5809, 5828, 5847, 5866]],
  ["E", [5705, 5685, 5665, 5645, 5885, 5905, 5925, 5945]],
  ["F", [5740, 5760, 5780, 5800, 5820, 5840, 5860, 5880]],
  ["R", [5658, 5695, 5732, 5769, 5806, 5843, 5880, 5917]],
  ["L", [5362, 5399, 5436, 5473, 5510, 5547, 5584, 5621]],
];

// Analog FPV channel plan (48 channels across six bands).
export const FPV_CHANNELS: FpvChannel[] = FPV_BANDS.flatMap(([band, freqs]) =>
  freqs.map((mhz, index) => ({ name: `${band}${index + 1}`, band, number: index + 1, mhz })),
);

export interface FpvSignal {
  name: string;
  dbm: number;
  snr: number;
  video: string;
  seed: number;
}

export const FPV_SIGNALS: Record<string, FpvSignal> = {
  R1: { name: "RACER 01", dbm: -44, snr: 31, video: "PAL / 25 fps", seed: 3 },
  F4: { name: "FREESTYLE 02", dbm: -58, snr: 23, video: "NTSC / 30 fps", seed: 7 },
  E2: { name: "TINY WHOOP", dbm: -71, snr: 14, video: "NTSC / 30 fps", seed: 11 },
  R7: { name: "DRONE CAM 07", dbm: -65, snr: 18, video: "PAL / 25 fps", seed: 19 },
};

export const FPV_DEFAULT_CHANNEL = Math.max(
  0,
  FPV_CHANNELS.findIndex((channel) => channel.name === "R1"),
);

export const FPV_ACTIVE_CHANNELS = FPV_CHANNELS.map((channel, index) => ({ channel, index }))
  .filter(({ channel }) => FPV_SIGNALS[channel.name])
  .map(({ index }) => index);

export const FPV_SETUP_ROWS = ["Stream", "Gain", "Fit", "Auto-tune"] as const;

export interface NetPort {
  port: number;
  service: string;
  state: string;
}

export interface NetHost {
  ip: string;
  name: string;
  mac: string;
  vendor: string;
  os: string;
  latency: string;
  ports: NetPort[];
}

export const NETWORK_HOSTS: NetHost[] = [
  {
    ip: "192.168.1.1",
    name: "router.lan",
    mac: "F0:9F:C2:44:0A:90",
    vendor: "Flipper One",
    os: "Linux / Handheld OS",
    latency: "0.8 ms",
    ports: [
      { port: 22, service: "ssh", state: "open" },
      { port: 80, service: "http", state: "open" },
      { port: 443, service: "https", state: "open" },
    ],
  },
  {
    ip: "192.168.1.110",
    name: "handheld.lan",
    mac: "02:00:27:FE:4E:66",
    vendor: "Flipper One",
    os: "Linux 7.0 / Handheld OS",
    latency: "0.2 ms",
    ports: [
      { port: 22, service: "ssh", state: "open" },
      { port: 8899, service: "openui-web", state: "open" },
    ],
  },
  {
    ip: "192.168.1.24",
    name: "desk-pc.lan",
    mac: "D8:BB:C1:52:09:14",
    vendor: "ASUSTek",
    os: "Linux / Windows mix",
    latency: "1.4 ms",
    ports: [
      { port: 22, service: "ssh", state: "open" },
      { port: 80, service: "http", state: "open" },
      { port: 445, service: "smb", state: "open" },
      { port: 3389, service: "rdp", state: "filtered" },
    ],
  },
  {
    ip: "192.168.1.31",
    name: "nas.lan",
    mac: "24:5E:BE:11:A3:70",
    vendor: "QNAP Systems",
    os: "Linux / QTS",
    latency: "1.1 ms",
    ports: [
      { port: 80, service: "http", state: "open" },
      { port: 443, service: "https", state: "open" },
      { port: 445, service: "smb", state: "open" },
      { port: 548, service: "afp", state: "open" },
    ],
  },
  {
    ip: "192.168.1.42",
    name: "printer.lan",
    mac: "3C:2A:F4:7B:1C:08",
    vendor: "Brother Industries",
    os: "Embedded",
    latency: "2.2 ms",
    ports: [
      { port: 80, service: "http", state: "open" },
      { port: 515, service: "lpd", state: "open" },
      { port: 631, service: "ipp", state: "open" },
    ],
  },
  {
    ip: "192.168.1.55",
    name: "ip-cam-living.lan",
    mac: "44:19:B6:4A:2C:91",
    vendor: "Hikvision",
    os: "Linux / embedded",
    latency: "3.4 ms",
    ports: [
      { port: 80, service: "http", state: "open" },
      { port: 554, service: "rtsp", state: "open" },
      { port: 8554, service: "rtsp-alt", state: "open" },
    ],
  },
  {
    ip: "192.168.1.61",
    name: "livingroom-tv.lan",
    mac: "AC:22:0B:6C:2F:51",
    vendor: "Samsung Electronics",
    os: "Tizen",
    latency: "2.8 ms",
    ports: [
      { port: 80, service: "http", state: "open" },
      { port: 443, service: "https", state: "open" },
      { port: 8001, service: "upnp", state: "open" },
    ],
  },
];

export const PASSIVE_EVENTS: Array<{ time: string; text: string; alert?: boolean }> = [
  { time: "00:03", text: "ARP probe 192.168.1.42" },
  { time: "00:07", text: "mDNS query _ipp._tcp" },
  { time: "00:11", text: "DHCP discover 192.168.1.24" },
  { time: "00:16", text: "RTSP OPTIONS 192.168.1.55" },
  { time: "00:22", text: "DNS query example.org" },
  { time: "00:29", text: "New host 192.168.1.77", alert: true },
  { time: "00:33", text: "TLS SNI updates.example.org" },
  { time: "00:38", text: "SSDP M-SEARCH 239.255.255.250" },
  { time: "00:44", text: "ARP scan 192.168.1.0/24" },
  { time: "00:51", text: "NBNS query WORKGROUP" },
];

export interface RadioStation {
  name: string;
  genre: string;
  bitrate: string;
  track: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  { name: "Lab Radio", genre: "Synthwave", bitrate: "128 kbps", track: "Midnight Carrier — Lab Radio" },
  { name: "SomaFM Groove Salad", genre: "Ambient Downtempo", bitrate: "128 kbps", track: "A Nice Morning — Lux" },
  { name: "NTS Radio 1", genre: "Eclectic", bitrate: "192 kbps", track: "London — Live Session" },
  { name: "Radio Paradise", genre: "Eclectic Rock", bitrate: "256 kbps", track: "Main Mix — Curated" },
  { name: "KEXP 90.3", genre: "Indie", bitrate: "128 kbps", track: "Seattle — Live On Air" },
];

export interface SpeedServer {
  name: string;
  location: string;
  download: number;
  upload: number;
  ping: number;
}

export const SPEED_SERVERS: SpeedServer[] = [
  { name: "Frankfurt", location: "DE · 5 ms route", download: 842, upload: 612, ping: 8 },
  { name: "Amsterdam", location: "NL · 8 ms route", download: 764, upload: 588, ping: 11 },
  { name: "London", location: "UK · 12 ms route", download: 698, upload: 540, ping: 14 },
];

export const PING_TARGETS = [
  { host: "1.1.1.1", label: "Cloudflare", base: 8.4, ttl: 57 },
  { host: "8.8.8.8", label: "Google", base: 12.2, ttl: 116 },
  { host: "example.org", label: "Example", base: 21.6, ttl: 54 },
] as const;

export type TvScene =
  | "bunny"
  | "sintel"
  | "tears"
  | "cosmos"
  | "spring"
  | "agent"
  | "aurora"
  | "valley"
  | "city"
  | "ocean"
  | "orbit"
  | "synth";

export interface TvItem {
  title: string;
  subtitle: string;
  meta: string;
  desc: string;
  kind: "video" | "music" | "photo" | "addon";
  scene: TvScene;
  duration?: number;
}

export interface TvSection {
  id: string;
  name: string;
  kicker: string;
  items: TvItem[];
}

export const TV_SECTIONS: TvSection[] = [
  {
    id: "movies",
    name: "Movies",
    kicker: "Shared library / 6 titles",
    items: [
      {
        title: "Big Buck Bunny",
        subtitle: "Blender Open Movie",
        meta: "10:34 · Animation · CC BY 3.0",
        desc: "A giant rabbit settles a score with three woodland bullies in the sunny meadow.",
        kind: "video",
        scene: "bunny",
        duration: 634,
      },
      {
        title: "Sintel",
        subtitle: "Blender Open Movie",
        meta: "14:48 · Fantasy · CC BY 3.0",
        desc: "A lonely warrior crosses a frozen world to find the dragon she raised.",
        kind: "video",
        scene: "sintel",
        duration: 888,
      },
      {
        title: "Tears of Steel",
        subtitle: "Blender Open Movie",
        meta: "12:14 · Sci-Fi · CC BY 3.0",
        desc: "A team of warriors and scientists gathers in a futuristic Amsterdam to fight rogue robots.",
        kind: "video",
        scene: "tears",
        duration: 734,
      },
      {
        title: "Cosmos Laundromat",
        subtitle: "Blender Open Movie",
        meta: "11:44 · Comedy · CC BY 3.0",
        desc: "A suicidal sheep meets a salesman with an offer of infinite lives on a distant island.",
        kind: "video",
        scene: "cosmos",
        duration: 704,
      },
      {
        title: "Spring",
        subtitle: "Blender Open Movie",
        meta: "10:32 · Fantasy · CC BY 3.0",
        desc: "A shepherd girl and her dog face an ancient spirit in the high mountains.",
        kind: "video",
        scene: "spring",
        duration: 632,
      },
      {
        title: "Agent 327",
        subtitle: "Blender Studio",
        meta: "04:12 · Action · CC BY 3.0",
        desc: "Dutch secret agent 327 checks in at the barbershop and finds an old enemy.",
        kind: "video",
        scene: "agent",
        duration: 252,
      },
    ],
  },
  {
    id: "series",
    name: "TV Shows",
    kicker: "Shared library / 4 episodes",
    items: [
      {
        title: "Cold Boot",
        subtitle: "Lab Files · S01E01",
        meta: "24:10 · Tech · 4K",
        desc: "The team brings up the RK3576 from a cold boot and follows the first packets on the wire.",
        kind: "video",
        scene: "city",
        duration: 1450,
      },
      {
        title: "Packet Storm",
        subtitle: "Lab Files · S01E02",
        meta: "26:42 · Tech · 4K",
        desc: "A crowded Wi-Fi channel hides an unwanted guest. The passive sensor finds the pattern.",
        kind: "video",
        scene: "tears",
        duration: 1602,
      },
      {
        title: "Signal Lost",
        subtitle: "Lab Files · S01E03",
        meta: "22:05 · Tech · 4K",
        desc: "An analog drone feed drifts across 5.8 GHz. The receiver scans Raceband for the carrier.",
        kind: "video",
        scene: "aurora",
        duration: 1325,
      },
      {
        title: "Open Source",
        subtitle: "Lab Files · S01E04",
        meta: "27:18 · Tech · 4K",
        desc: "Every driver, profile and font is shared in the open. The final episode visits the community.",
        kind: "video",
        scene: "orbit",
        duration: 1638,
      },
    ],
  },
  {
    id: "music",
    name: "Music",
    kicker: "Shared library / 4 tracks",
    items: [
      {
        title: "Amber Carrier",
        subtitle: "OpenUI",
        meta: "03:30 · Synthwave · FLAC",
        desc: "Warm analog arpeggios for a 256×144 screen glowing amber in the dark.",
        kind: "music",
        scene: "synth",
        duration: 210,
      },
      {
        title: "Raceband Nights",
        subtitle: "5.8 GHz",
        meta: "04:05 · Synthwave · FLAC",
        desc: "Forty-eight channels of static and one signal that cuts through.",
        kind: "music",
        scene: "synth",
        duration: 245,
      },
      {
        title: "Kernel Panic",
        subtitle: "Mainline Kids",
        meta: "03:18 · Electro · FLAC",
        desc: "A rolling bassline for builds, reboots and rollbacks.",
        kind: "music",
        scene: "synth",
        duration: 198,
      },
      {
        title: "Btrfs Dreams",
        subtitle: "Snapshots",
        meta: "04:24 · Ambient · FLAC",
        desc: "Soft pads and slow pulses from read-only copies of a quiet system.",
        kind: "music",
        scene: "synth",
        duration: 264,
      },
    ],
  },
  {
    id: "photos",
    name: "Photos",
    kicker: "Slideshow / 6 photos",
    items: [
      {
        title: "Alpine Dawn",
        subtitle: "Photos / Trips",
        meta: "3840×2160 · 6.4 MB",
        desc: "First light on the ridge above the valley.",
        kind: "photo",
        scene: "valley",
      },
      {
        title: "Neon District",
        subtitle: "Photos / Night",
        meta: "3840×2160 · 5.1 MB",
        desc: "Rain on the glass, signs turning amber.",
        kind: "photo",
        scene: "city",
      },
      {
        title: "Aurora Ridge",
        subtitle: "Photos / North",
        meta: "3840×2160 · 7.2 MB",
        desc: "Green curtains over a cold, black lake.",
        kind: "photo",
        scene: "aurora",
      },
      {
        title: "Coastal Drift",
        subtitle: "Photos / Coast",
        meta: "3840×2160 · 4.8 MB",
        desc: "Long exposure where the headland meets the sea.",
        kind: "photo",
        scene: "ocean",
      },
      {
        title: "Orbital View",
        subtitle: "Photos / Space",
        meta: "3840×2160 · 3.9 MB",
        desc: "A quiet arc of light over the horizon.",
        kind: "photo",
        scene: "orbit",
      },
      {
        title: "Desert Relay",
        subtitle: "Photos / Field",
        meta: "3840×2160 · 5.6 MB",
        desc: "Late sun across the red plateau.",
        kind: "photo",
        scene: "cosmos",
      },
    ],
  },
  {
    id: "addons",
    name: "Add-ons",
    kicker: "Installed / 4 programs",
    items: [
      {
        title: "Kodi",
        subtitle: "Media center",
        meta: "v21.2 · GPL-2.0",
        desc: "Full media center with library, player and CEC remote support.",
        kind: "addon",
        scene: "synth",
      },
      {
        title: "Plex",
        subtitle: "Media server client",
        meta: "v10.24 · proprietary",
        desc: "Stream from a Plex library on the local network with Direct Play.",
        kind: "addon",
        scene: "synth",
      },
      {
        title: "Chromium",
        subtitle: "Captive portal browser",
        meta: "v138 · BSD-style",
        desc: "Opens automatically when hotel or café Wi-Fi asks for a login.",
        kind: "addon",
        scene: "synth",
      },
      {
        title: "Lab Stream",
        subtitle: "FPV viewer",
        meta: "v0.4 · MIT",
        desc: "Watches the 5.8 GHz receiver stream on the TV while you tune channels.",
        kind: "addon",
        scene: "synth",
      },
    ],
  },
  {
    id: "settings",
    name: "Settings",
    kicker: "TV Media Box profile",
    items: [],
  },
];

export const TV_SETTINGS_ROWS: Array<{ label: string; options: string[] }> = [
  { label: "Video output", options: ["4K / 120 Hz", "4K / 60 Hz", "1440p / 120 Hz", "1080p / 60 Hz"] },
  { label: "HDMI CEC", options: ["Off", "On"] },
  { label: "Audio output", options: ["HDMI PCM", "HDMI passthrough"] },
  { label: "Skin", options: ["Amber", "Estuary"] },
  { label: "Profile", options: ["TV Media Box"] },
  { label: "Updates", options: ["Off", "Auto"] },
  { label: "Sleep timer", options: ["Off", "1 min", "5 min", "15 min", "30 min"] },
  { label: "Subtitles", options: ["Off", "English", "German"] },
  { label: "Audio track", options: ["English 5.1", "English Stereo", "German 5.1"] },
];

export const TV_DEFAULT_SETTINGS = [0, 1, 1, 0, 0, 1, 0, 0, 0];
