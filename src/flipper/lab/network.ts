import type { DemoState, LabAppId } from "../types";
import type { LabModule } from "./contract";
import { labModal, labToast, patchLab } from "./contract";
import {
  C,
  clamp,
  fill,
  fillChamfer,
  fmtBytes,
  g,
  gauge,
  measure,
  menu,
  pad2,
  rule,
  stroke,
  text,
  waveform,
} from "./kit";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function fmtSec(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
}

function fmtMs(ms: number): string {
  return fmtSec(Math.floor(Math.max(0, ms) / 1000));
}

function parseDurMs(label: string): number {
  const parts = label.split(":");
  if (parts.length !== 2) return 5_000;
  const m = Number(parts[0]);
  const s = Number(parts[1]);
  if (!Number.isFinite(m) || !Number.isFinite(s)) return 5_000;
  return Math.max(500, (m * 60 + s) * 1000);
}

// ---------------------------------------------------------------------------
// Browser — kiosk with local mock pages only
// ---------------------------------------------------------------------------

interface BrowserLink {
  label: string;
  status: string;
  page: number;
}

interface BrowserPage {
  path: string;
  title: string;
  lines: string[];
}

const BROWSER_LINKS: BrowserLink[] = [
  { label: "Router status", status: "WAN", page: 1 },
  { label: "Handheld docs", status: "docs", page: 2 },
  { label: "5G modem", status: "5G", page: 3 },
  { label: "SDR receiver", status: "RX", page: 4 },
  { label: "Network scan", status: "LAN", page: 5 },
];

const BROWSER_PAGES: BrowserPage[] = [
  {
    path: "/",
    title: "device.local",
    lines: [],
  },
  {
    path: "/router",
    title: "Router · WAN + LAN",
    lines: [
      "WAN1 ETH0 1 Gb/s       up",
      "WAN2 5G n78 410 Mb/s    up",
      "WAN3 Wi-Fi Flipper One  up",
      "LAN 192.168.8.1/24 · DHCP on",
      "VPN WireGuard · leak-proof on",
      "Clients 4 · failover automatic",
    ],
  },
  {
    path: "/docs",
    title: "Handheld OS docs",
    lines: [
      "Handheld OS 0.1 · OpenUI 8899",
      "6 profiles · 4 snapshots",
      "Boot menu: kexec / pivot",
      "Power Meter: 3 chips live",
      "API + docs: device.local/docs",
      "All data on this page is mock",
    ],
  },
  {
    path: "/modem",
    title: "5G modem · RM520N-GL",
    lines: [
      "Carrier Handheld SIM · 5G SA n78",
      "RSRP -88 dBm · RSRQ -11 dB",
      "SINR 18 dB · antennas 4/4",
      "Data 410 Mb/s down / 88 up",
      "eSIM ready · Nano-SIM fallback",
      "ModemManager over D-Bus",
    ],
  },
  {
    path: "/sdr",
    title: "BirriaSDR · MT7921",
    lines: [
      "BirriaSDR · MT7921 RX only",
      "Tune 2.15-2.61 GHz / 4.5-6.2",
      "5.8 GHz FPV camera locked",
      "Stream on :8080/fpv (sim)",
      "Wi-Fi + BT paused in SDR mode",
      "Gain AGC · BW 10 MHz",
    ],
  },
  {
    path: "/scan",
    title: "LAN discovery",
    lines: [
      "LAN 10.0.0.0/24 · ETH0 up",
      "10.0.0.1  gateway  router",
      "10.0.0.12 IP camera  rtsp",
      "10.0.0.23 printer  ipp",
      "10.0.0.31 NAS  smb/445",
      "Passive ARP watch running",
    ],
  },
];

function browserOpenPage(state: DemoState, now: number, page: number): DemoState {
  const s = state.apps.lab.browser;
  const next = ((page % BROWSER_PAGES.length) + BROWSER_PAGES.length) % BROWSER_PAGES.length;
  return patchLab(state, "browser", {
    page: next,
    cursor: 0,
    mode: 1,
    startedAt: now,
    value: 0,
    step: s.step,
  });
}

function browserSoft(state: DemoState): string[] {
  const s = state.apps.lab.browser;
  if (s.mode === 1) return ["Close", "Reload", "Power", "", "Wait"];
  if (s.page === 0) return ["Close", "Reload", "Power", "", "Open"];
  return ["Close", "Reload", "Power", "Start", "Info"];
}

function drawBrowser(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const s = state.apps.lab.browser;
  const pageIndex = clamp(s.page, 0, BROWSER_PAGES.length - 1);
  const page = BROWSER_PAGES[pageIndex];

  // Address bar with lock glyph and a "SIM" badge.
  fillChamfer(ctx, 4, 14, 248, 15, { tl: 3, tr: 3, br: 3, bl: 3 }, C.black);
  fill(ctx, 10, 21, 5, 4, C.white);
  fill(ctx, 11, 19, 1, 2, C.white);
  fill(ctx, 13, 19, 1, 2, C.white);
  fill(ctx, 12, 18, 2, 1, C.white);
  text(ctx, `https://device.local${page.path}`, 18, 25, "title", C.white, "left", 206);
  text(ctx, "SIM", 249, 25, "title", C.faint, "right");

  if (s.mode === 1) {
    const progress = clamp((now - s.startedAt) / 520, 0, 1);
    text(ctx, "Loading local page...", 128, 62, "active", C.ink, "center");
    gauge(ctx, 48, 72, 160, 8, progress);
    text(ctx, `${Math.round(progress * 100)}% · mock only`, 128, 100, "title", C.dim, "center");
    return;
  }

  if (pageIndex === 0) {
    const rows = BROWSER_LINKS.map((link) => ({ label: link.label, status: link.status }));
    menu(ctx, rows, clamp(s.cursor, 0, rows.length - 1), {
      top: 35,
      rowHeight: 18,
      visible: 5,
      width: 248,
    });
    return;
  }

  text(ctx, page.title, 6, 42, "active", C.ink, "left", 242);
  rule(ctx, 4, 252, 47, C.divider);
  const maxScroll = Math.max(0, page.lines.length - 5);
  const scroll = clamp(s.cursor, 0, maxScroll);
  const width = maxScroll > 0 ? 224 : 238;
  for (let i = 0; i < 5; i += 1) {
    const line = page.lines[scroll + i];
    if (!line) continue;
    text(ctx, line, 6, 61 + i * 15, "title", C.ink, "left", width);
  }
  if (maxScroll > 0) {
    text(ctx, `${scroll + 1}/${maxScroll + 1}`, 250, 121, "title", C.dim, "right");
  }
}

function browserOnSoft(state: DemoState, slot: number, now: number): DemoState | null {
  const s = state.apps.lab.browser;
  if (slot === 1) {
    if (s.mode === 1) return patchLab(state, "browser", { startedAt: now });
    return labToast(browserOpenPage(state, now, s.page), "Reloading", now, 600);
  }
  if (slot === 3 && s.page !== 0) {
    return patchLab(state, "browser", { page: 0, cursor: 0, mode: 0, value: 0 });
  }
  return null;
}

function browserOnPrimary(state: DemoState, now: number): DemoState | null {
  const s = state.apps.lab.browser;
  if (s.mode === 1) return labToast(state, "Loading...", now, 600);
  if (s.page === 0) {
    const link = BROWSER_LINKS[clamp(s.cursor, 0, BROWSER_LINKS.length - 1)];
    return browserOpenPage(state, now, link.page);
  }
  const page = BROWSER_PAGES[clamp(s.page, 0, BROWSER_PAGES.length - 1)];
  return labModal(state, page.title, [
    `URL: https://device.local${page.path}`,
    "Source: local mock page",
    "No live network requests",
    "Rendered inside Browser",
    "UP/DOWN scrolls · LEFT/RIGHT pages",
  ]);
}

function browserOnAdjust(state: DemoState, dir: -1 | 1, now: number): DemoState {
  const s = state.apps.lab.browser;
  const next = (clamp(s.page, 0, BROWSER_PAGES.length - 1) + dir + BROWSER_PAGES.length) % BROWSER_PAGES.length;
  return browserOpenPage(state, now, next);
}

function browserOnVertical(state: DemoState, delta: -1 | 1): DemoState {
  const s = state.apps.lab.browser;
  if (s.mode === 1) return state;
  if (s.page === 0) {
    const cursor = (s.cursor + delta + BROWSER_LINKS.length) % BROWSER_LINKS.length;
    return patchLab(state, "browser", { cursor });
  }
  const page = BROWSER_PAGES[clamp(s.page, 0, BROWSER_PAGES.length - 1)];
  const maxScroll = Math.max(0, page.lines.length - 5);
  const cursor = clamp(s.cursor + delta, 0, maxScroll);
  if (cursor === s.cursor) return state;
  return patchLab(state, "browser", { cursor });
}

function browserOnBack(state: DemoState): DemoState | null {
  const s = state.apps.lab.browser;
  if (s.mode === 1) return patchLab(state, "browser", { mode: 0 });
  if (s.page !== 0) return patchLab(state, "browser", { page: 0, cursor: 0, mode: 0, value: 0 });
  return null;
}

function browserOnTick(state: DemoState, now: number): DemoState {
  const s = state.apps.lab.browser;
  if (s.mode === 1 && now >= s.startedAt + 520) {
    return labToast(
      patchLab(state, "browser", { mode: 0, cursor: 0, step: s.step + 1 }),
      "Page loaded · local mock",
      now,
      850,
    );
  }
  return state;
}

// ---------------------------------------------------------------------------
// Radio Detector — receive-only SDR survey
// ---------------------------------------------------------------------------

interface RadioSignal {
  name: string;
  mhz: number;
  dbm: number;
  bw: number;
  kind: string;
  note: string;
}

interface RadioBand {
  label: string;
  start: number;
  end: number;
  signals: RadioSignal[];
}

const RADIO_BANDS: RadioBand[] = [
  {
    label: "2.4 GHz",
    start: 2400,
    end: 2484,
    signals: [
      { name: "Wi-Fi · Flipper One", mhz: 2437, dbm: -42, bw: 20, kind: "802.11ax AP", note: "WPA3 · ch 6 · 20 MHz" },
      { name: "Wi-Fi · Guest", mhz: 2462, dbm: -61, bw: 20, kind: "802.11ax AP", note: "WPA2 · ch 11 · 20 MHz" },
      { name: "Bluetooth LE", mhz: 2441, dbm: -68, bw: 2, kind: "BLE burst", note: "Low duty cycle advertising" },
      { name: "Microwave oven", mhz: 2450, dbm: -74, bw: 40, kind: "Noise burst", note: "Pulsed broadband leakage" },
      { name: "Wireless camera", mhz: 2468, dbm: -79, bw: 10, kind: "Video burst", note: "Analog NTSC-like signal" },
    ],
  },
  {
    label: "5.8 GHz",
    start: 5600,
    end: 5945,
    signals: [
      { name: "FPV · Racer 01", mhz: 5658, dbm: -46, bw: 20, kind: "Analog FM video", note: "5.8 GHz FPV carrier" },
      { name: "FPV · Tiny Whoop", mhz: 5732, dbm: -63, bw: 20, kind: "Analog FM video", note: "Low power · indoor" },
      { name: "Wi-Fi · 5 GHz", mhz: 5745, dbm: -58, bw: 80, kind: "802.11ax AP", note: "ch 149 · 80 MHz" },
      { name: "Wireless camera", mhz: 5785, dbm: -71, bw: 10, kind: "Digital video", note: "Encrypted · 10 MHz" },
      { name: "Weather radar", mhz: 5860, dbm: -82, bw: 40, kind: "Radar burst", note: "Sweep · receive only" },
    ],
  },
];

function radioBand(mode: number): RadioBand {
  return RADIO_BANDS[clamp(mode, 0, RADIO_BANDS.length - 1)];
}

function radioOffset(band: RadioBand, mhz: number): number {
  return clamp(((mhz - band.start) / (band.end - band.start)) * 100, 0, 100);
}

function radioTuned(band: RadioBand, value: number): number {
  return Math.round(band.start + (clamp(value, 0, 100) / 100) * (band.end - band.start));
}

function radioSpectrum(band: RadioBand, mhz: number, now: number, idx: number): number {
  let level = 0.07 + 0.05 * Math.abs(Math.sin(idx * 1.71 + now / 850 + band.start * 0.001));
  for (const sig of band.signals) {
    const dist = Math.abs(mhz - sig.mhz);
    const spread = Math.max(3.2, sig.bw * 0.55);
    if (dist > spread * 2.6) continue;
    const strength = clamp((sig.dbm + 92) / 50, 0.2, 0.94);
    const bell = Math.exp(-(dist * dist) / (2 * spread * spread));
    level = Math.max(level, 0.08 + strength * bell * 0.92);
  }
  return clamp(level, 0.04, 0.98);
}

function radioNearest(band: RadioBand, mhz: number): number {
  let best = 0;
  let bestDist = Infinity;
  band.signals.forEach((sig, index) => {
    const dist = Math.abs(sig.mhz - mhz);
    if (dist < bestDist) {
      bestDist = dist;
      best = index;
    }
  });
  return best;
}

function radioSoft(state: DemoState): string[] {
  const s = state.apps.lab.radiodet;
  return [
    "Close",
    s.mode === 0 ? "5.8G" : "2.4G",
    "Power",
    s.page === 1 ? "Spec" : "Water",
    s.running ? "Scan.." : "Scan",
  ];
}

function radioOnSoft(state: DemoState, slot: number, now: number): DemoState | null {
  const s = state.apps.lab.radiodet;
  if (slot === 1) {
    const mode = s.mode === 0 ? 1 : 0;
    const band = radioBand(mode);
    const next = patchLab(state, "radiodet", {
      mode,
      cursor: 0,
      value: radioOffset(band, band.signals[0].mhz),
      running: false,
      page: clamp(s.page, 0, 1),
    });
    return labToast(next, `Band ${band.label}`, now, 800);
  }
  if (slot === 3) {
    return patchLab(state, "radiodet", { page: s.page === 0 ? 1 : 0 });
  }
  if (slot === 4) {
    if (s.running) return labToast(state, "Scan in progress", now, 800);
    const band = radioBand(s.mode);
    const next = patchLab(state, "radiodet", { running: true, startedAt: now });
    return labToast(next, `Scanning ${band.label}`, now, 800);
  }
  return null;
}

function radioOnPrimary(state: DemoState, now: number): DemoState {
  const s = state.apps.lab.radiodet;
  if (s.running) return labToast(state, "Scan in progress", now, 800);
  const band = radioBand(s.mode);
  const sig = band.signals[clamp(s.cursor, 0, band.signals.length - 1)];
  return labModal(state, sig.name, [
    `Band: ${band.label}`,
    `Frequency: ${sig.mhz} MHz`,
    `Power: ${sig.dbm} dBm`,
    `Bandwidth: ${sig.bw} MHz`,
    `Type: ${sig.kind}`,
    sig.note,
    "Receive only · no TX",
  ]);
}

function radioOnAdjust(state: DemoState, dir: -1 | 1): DemoState {
  const s = state.apps.lab.radiodet;
  const band = radioBand(s.mode);
  const value = clamp(s.value + dir * 2, 0, 100);
  if (value === s.value) return state;
  return patchLab(state, "radiodet", {
    value,
    cursor: radioNearest(band, radioTuned(band, value)),
  });
}

function radioOnVertical(state: DemoState, delta: -1 | 1): DemoState {
  const s = state.apps.lab.radiodet;
  const band = radioBand(s.mode);
  const cursor = (s.cursor + delta + band.signals.length) % band.signals.length;
  return patchLab(state, "radiodet", { cursor, value: radioOffset(band, band.signals[cursor].mhz) });
}

function radioOnBack(state: DemoState): DemoState | null {
  const s = state.apps.lab.radiodet;
  if (s.page !== 0) return patchLab(state, "radiodet", { page: 0 });
  return null;
}

function radioOnTick(state: DemoState, now: number): DemoState {
  const s = state.apps.lab.radiodet;
  if (s.running && now >= s.startedAt + 1600) {
    const band = radioBand(s.mode);
    return labToast(
      patchLab(state, "radiodet", { running: false, step: s.step + 1 }),
      `Scan complete · ${band.signals.length} carriers`,
      now,
      1200,
    );
  }
  return state;
}

function drawRadioDetector(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const s = state.apps.lab.radiodet;
  const band = radioBand(s.mode);
  const page = clamp(s.page, 0, 1);
  const top = 30;
  const bottom = 64;
  const left = 8;
  const width = 240;
  const height = bottom - top;

  text(ctx, `${band.label} band`, 6, 25, "active", C.ink, "left", 144);
  text(ctx, "RX ONLY", 250, 25, "title", C.dim, "right");

  rule(ctx, left, left + width, bottom, C.ink);
  for (let x = left + 8; x < left + width; x += 8) fill(ctx, x, Math.round((top + bottom) / 2), 1, 1, C.divider);

  if (page === 0) {
    const bars = 40;
    const sweep = s.running ? clamp((now - s.startedAt) / 1600, 0, 1) : 0;
    const sweepIndex = Math.floor(sweep * bars);
    for (let i = 0; i < bars; i += 1) {
      const mhz = band.start + ((i + 0.5) / bars) * (band.end - band.start);
      let level = radioSpectrum(band, mhz, now, i);
      if (s.running && Math.abs(i - sweepIndex) <= 1) level = Math.min(0.98, level + 0.18);
      const h = Math.max(2, Math.round(level * (height - 2)));
      fill(ctx, left + i * 6, bottom - h, 4, h, C.black);
    }
    if (s.running) {
      const x = left + sweep * width;
      fill(ctx, x, top, 1, height, C.black);
      const label = `SCANNING ${Math.round(sweep * 100)}%`;
      const labelW = measure(ctx, label, "title");
      fill(ctx, 128 - labelW / 2 - 4, top + 3, labelW + 8, 13, C.white);
      text(ctx, label, 128, top + 14, "title", C.ink, "center");
    }
  } else {
    const rows = 34;
    const cols = 40;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const mhz = band.start + ((c + 0.5) / cols) * (band.end - band.start);
        const level = radioSpectrum(band, mhz, now - r * 110, c + r * 0.01);
        if (level > 0.3) fill(ctx, left + c * 6, top + r, 6, 1, C.black);
      }
    }
  }

  const markerX = left + (clamp(s.value, 0, 100) / 100) * width;
  for (let y = top; y < bottom; y += 4) fill(ctx, markerX, y, 1, 2, C.black);
  fill(ctx, markerX - 2, bottom - 2, 5, 1, C.white);
  fill(ctx, markerX, bottom - 1, 1, 3, C.black);

  text(ctx, String(band.start), 6, 73, "title", C.dim, "left");
  text(ctx, String(band.end), 250, 73, "title", C.dim, "right");
  text(ctx, String(radioTuned(band, s.value)), clamp(markerX, 42, 214), 73, "title", C.ink, "center");

  const rows = band.signals.map((sig) => ({ label: sig.name, status: `${sig.dbm}dBm` }));
  menu(ctx, rows, clamp(s.cursor, 0, rows.length - 1), {
    top: 78,
    rowHeight: 16,
    visible: 3,
    width: 248,
  });
}

// ---------------------------------------------------------------------------
// Video Player — local clips with procedural scenes
// ---------------------------------------------------------------------------

interface Clip {
  title: string;
  duration: number;
  desc: string;
}

const CLIPS: Clip[] = [
  { title: "Aurora", duration: 72, desc: "Northern lights" },
  { title: "City Drive", duration: 48, desc: "Night road" },
  { title: "Ocean", duration: 96, desc: "Swell at dusk" },
  { title: "Orbit", duration: 30, desc: "Low orbit" },
];

function clipIndex(cursor: number): number {
  return clamp(cursor, 0, CLIPS.length - 1);
}

function videoPosition(value: number, running: boolean, startedAt: number, now: number, duration: number): number {
  const pos = value + (running ? Math.max(0, now - startedAt) / 1000 : 0);
  return clamp(pos, 0, duration);
}

function videoStart(state: DemoState, now: number): DemoState {
  return patchLab(state, "videoplayer", {
    page: 1,
    running: true,
    value: 0,
    startedAt: now,
    cursor: clipIndex(state.apps.lab.videoplayer.cursor),
  });
}

function videoToggle(state: DemoState, now: number): DemoState {
  const s = state.apps.lab.videoplayer;
  const clip = CLIPS[clipIndex(s.cursor)];
  const pos = videoPosition(s.value, s.running, s.startedAt, now, clip.duration);
  if (s.running) {
    return patchLab(state, "videoplayer", { running: false, value: pos, startedAt: now });
  }
  const restart = pos >= clip.duration - 0.05;
  return patchLab(state, "videoplayer", {
    running: true,
    value: restart ? 0 : pos,
    startedAt: now,
  });
}

function videoSeek(state: DemoState, seconds: number, now: number): DemoState {
  const s = state.apps.lab.videoplayer;
  const clip = CLIPS[clipIndex(s.cursor)];
  const pos = videoPosition(s.value, s.running, s.startedAt, now, clip.duration);
  const next = clamp(pos + seconds, 0, clip.duration);
  const ended = next >= clip.duration - 0.001;
  return patchLab(state, "videoplayer", {
    running: s.running && !ended,
    value: next,
    startedAt: now,
  });
}

function videoSoft(state: DemoState): string[] {
  const s = state.apps.lab.videoplayer;
  if (s.page === 0) return ["Close", "Open", "Power", "", "Play"];
  return ["Close", "List", "Power", "Stop", s.running ? "Pause" : "Play"];
}

function videoOnSoft(state: DemoState, slot: number, now: number): DemoState | null {
  const s = state.apps.lab.videoplayer;
  if (slot === 1) {
    if (s.page === 0) {
      return patchLab(state, "videoplayer", {
        page: 1,
        running: false,
        value: 0,
        startedAt: now,
        cursor: clipIndex(s.cursor),
      });
    }
    return patchLab(state, "videoplayer", { page: 0, running: false, value: 0, startedAt: now });
  }
  if (slot === 3 && s.page === 1) {
    return labToast(
      patchLab(state, "videoplayer", { running: false, value: 0, startedAt: now }),
      "Stopped",
      now,
      800,
    );
  }
  return null;
}

function videoOnPrimary(state: DemoState, now: number): DemoState {
  const s = state.apps.lab.videoplayer;
  if (s.page === 0) return videoStart(state, now);
  return videoToggle(state, now);
}

function videoOnAdjust(state: DemoState, dir: -1 | 1, now: number): DemoState {
  const s = state.apps.lab.videoplayer;
  if (s.page !== 1) return state;
  return videoSeek(state, dir * 10, now);
}

function videoOnVertical(state: DemoState, delta: -1 | 1, now: number): DemoState {
  const s = state.apps.lab.videoplayer;
  if (s.page === 0) {
    const cursor = (clipIndex(s.cursor) + delta + CLIPS.length) % CLIPS.length;
    return patchLab(state, "videoplayer", { cursor });
  }
  return videoSeek(state, delta * 2, now);
}

function videoOnBack(state: DemoState, now: number): DemoState | null {
  const s = state.apps.lab.videoplayer;
  if (s.page !== 0) {
    return patchLab(state, "videoplayer", { page: 0, running: false, value: 0, startedAt: now });
  }
  return null;
}

function videoOnTick(state: DemoState, now: number): DemoState {
  const s = state.apps.lab.videoplayer;
  if (s.page !== 1 || !s.running) return state;
  const clip = CLIPS[clipIndex(s.cursor)];
  const pos = s.value + Math.max(0, now - s.startedAt) / 1000;
  if (pos >= clip.duration) {
    return labToast(
      patchLab(state, "videoplayer", {
        running: false,
        value: clip.duration,
        startedAt: now,
      }),
      "Playback finished",
      now,
      1100,
    );
  }
  return patchLab(state, "videoplayer", { value: pos, startedAt: now });
}

function drawVideoList(ctx: CanvasRenderingContext2D, state: DemoState): void {
  const s = state.apps.lab.videoplayer;
  const rows = CLIPS.map((clip) => ({ label: clip.title, status: fmtSec(clip.duration) }));
  menu(ctx, rows, clipIndex(s.cursor), {
    breadcrumb: "< Apps > Video Player",
    top: 28,
    rowHeight: 20,
    visible: 4,
  });
  text(ctx, "4 local clips · simulated MPV playback", 6, 125, "title", C.dim, "left", 244);
}

function drawClipScene(ctx: CanvasRenderingContext2D, index: number, t: number, now: number): void {
  if (index === 0) drawAuroraScene(ctx, t);
  else if (index === 1) drawCityScene(ctx, t);
  else if (index === 2) drawOceanScene(ctx, t, now);
  else drawOrbitScene(ctx, t, now);
}

function drawVideoFrame(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const s = state.apps.lab.videoplayer;
  const clip = CLIPS[clipIndex(s.cursor)];
  const pos = videoPosition(s.value, s.running, s.startedAt, now, clip.duration);
  const frac = clip.duration > 0 ? clamp(pos / clip.duration, 0, 1) : 0;

  stroke(ctx, 4, 16, 248, 93, C.ink);
  ctx.save();
  ctx.beginPath();
  ctx.rect(5, 17, 246, 91);
  ctx.clip();
  ctx.translate(5, 17);
  drawClipScene(ctx, clipIndex(s.cursor), pos, now);
  ctx.restore();

  const titleW = measure(ctx, clip.title, "active") + 12;
  fill(ctx, 8, 19, titleW, 14, C.black);
  text(ctx, clip.title, 14, 30, "active", C.white, "left", 140);
  const tag = "H.264 256x144";
  const tagW = measure(ctx, tag, "title") + 10;
  fill(ctx, 252 - tagW - 4, 19, tagW, 14, C.black);
  text(ctx, tag, 244, 30, "title", C.white, "right", tagW - 6);

  if (!s.running) {
    const label = pos >= clip.duration - 0.05 ? "END" : "PAUSED";
    const w = measure(ctx, label, "active") + 18;
    fill(ctx, 128 - w / 2, 49, w, 15, C.black);
    text(ctx, label, 128, 61, "active", C.white, "center");
  }

  fill(ctx, 10, 111, 236, 5, C.black);
  fill(ctx, 11, 112, 234, 3, C.white);
  const filled = Math.round(234 * frac);
  if (filled > 0) fill(ctx, 11, 112, filled, 3, C.black);

  text(ctx, `${fmtSec(pos)} / ${fmtSec(clip.duration)}`, 6, 127, "title", C.ink, "left", 130);
  text(ctx, s.running ? "PLAYING" : "PAUSED", 250, 127, "title", s.running ? C.ink : C.dim, "right");
}

function drawVideoPlayer(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const s = state.apps.lab.videoplayer;
  if (s.page === 0) {
    drawVideoList(ctx, state);
    return;
  }
  drawVideoFrame(ctx, state, now);
}

function drawAuroraScene(ctx: CanvasRenderingContext2D, t: number): void {
  fill(ctx, 0, 0, 246, 91, 14);
  const sky = [18, 24, 30, 36, 42, 48, 54, 60];
  for (let i = 0; i < sky.length; i += 1) fill(ctx, 0, i * 9, 246, 9, sky[i]);
  fill(ctx, 0, 72, 246, 19, 62);

  for (let i = 0; i < 36; i += 1) {
    const sx = (i * 73 + 11) % 246;
    const sy = (i * 31 + 5) % 54;
    const tw = Math.sin(t * 2.2 + i * 1.7);
    if (tw > 0.1 || i % 4 === 0) fill(ctx, sx, sy, 1, 1, tw > 0.55 ? 255 : 200);
  }

  for (let r = 0; r < 3; r += 1) {
    for (let x = 0; x < 246; x += 4) {
      const base = 18 + r * 4 + Math.sin(x * 0.035 + t * 0.85 + r * 1.4) * 9 + Math.sin(x * 0.014 - t * 0.5) * 5;
      const thick = 13 + Math.sin(x * 0.05 + t * 0.6 + r) * 4 - r * 2;
      for (let k = 0; k < thick; k += 1) {
        const v = Math.round(248 - (k / thick) * 150 - r * 22);
        if (v > 40) fill(ctx, x, base + k, 4, 1, v);
      }
    }
  }

  ctx.fillStyle = g(8);
  ctx.beginPath();
  ctx.moveTo(0, 91);
  ctx.lineTo(0, 79);
  ctx.lineTo(32, 64);
  ctx.lineTo(66, 78);
  ctx.lineTo(108, 60);
  ctx.lineTo(148, 76);
  ctx.lineTo(196, 62);
  ctx.lineTo(246, 80);
  ctx.lineTo(246, 91);
  ctx.closePath();
  ctx.fill();
  fill(ctx, 27, 66, 11, 2, 175);
  fill(ctx, 103, 62, 11, 2, 175);
  fill(ctx, 191, 64, 11, 2, 175);
}

function drawCityScene(ctx: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 8; i += 1) fill(ctx, 0, i * 9, 246, 9, 30 + i * 24);
  ctx.fillStyle = g(238);
  ctx.beginPath();
  ctx.arc(170, 62, 13, 0, Math.PI * 2);
  ctx.fill();

  const shift = -((t * 9) % 36);
  const heights = [24, 38, 30, 46, 26, 34, 50, 28, 42, 32];
  for (let i = 0; i < 10; i += 1) {
    const x = Math.round(shift + i * 30 - 20);
    const w = 22;
    const hgt = heights[i % heights.length];
    fill(ctx, x, 72 - hgt, w, hgt, 18);
    for (let wy = 72 - hgt + 4; wy < 67; wy += 7) {
      for (let wx = x + 3; wx < x + w - 3; wx += 6) {
        if ((i * 7 + wx + wy) % 3 === 0) fill(ctx, wx, wy, 2, 2, 238);
      }
    }
  }
  fill(ctx, 0, 71, 246, 1, 222);
  fill(ctx, 0, 72, 246, 19, 30);
  ctx.fillStyle = g(22);
  ctx.beginPath();
  ctx.moveTo(123, 72);
  ctx.lineTo(196, 91);
  ctx.lineTo(50, 91);
  ctx.closePath();
  ctx.fill();

  const pulse = (t * 1.4) % 1;
  for (let k = 0; k < 5; k += 1) {
    const z = (k + pulse) / 5;
    const y = 72 + z * z * 18;
    const w = 1 + z * 4;
    fill(ctx, 123 - w / 2, y, w, 1 + z * 2, 255);
    const lx = 123 - 12 - z * 50;
    const rx = 123 + 12 + z * 50;
    fill(ctx, lx, y, 1 + z * 2, 1 + z, 245);
    fill(ctx, rx, y, 1 + z * 2, 1 + z, 245);
  }
  fill(ctx, 0, 85, 246, 6, 8);
}

function drawOceanScene(ctx: CanvasRenderingContext2D, t: number, now: number): void {
  for (let i = 0; i < 6; i += 1) fill(ctx, 0, i * 8, 246, 8, 42 + i * 22);
  fill(ctx, 0, 46, 246, 45, 58);
  ctx.fillStyle = g(250);
  ctx.beginPath();
  ctx.arc(190, 25, 9, 0, Math.PI * 2);
  ctx.fill();
  fill(ctx, 184, 18, 12, 3, 250);

  for (let layer = 0; layer < 6; layer += 1) {
    const baseY = 48 + layer * 7;
    const amp = 2.2 + layer * 0.7;
    ctx.beginPath();
    for (let x = 0; x <= 246; x += 3) {
      const y =
        baseY +
        Math.sin(x * 0.05 + t * (0.9 + layer * 0.22) + layer * 1.1) * amp +
        Math.sin(x * 0.021 - t * 0.6) * 1.4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(246, 91);
    ctx.lineTo(0, 91);
    ctx.closePath();
    ctx.fillStyle = g(86 - layer * 11);
    ctx.fill();
    if (layer < 3) {
      ctx.beginPath();
      for (let x = 0; x <= 246; x += 3) {
        const y =
          baseY +
          Math.sin(x * 0.05 + t * (0.9 + layer * 0.22) + layer * 1.1) * amp +
          Math.sin(x * 0.021 - t * 0.6) * 1.4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = g(220 - layer * 25);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  for (let k = 0; k < 6; k += 1) {
    const y = 50 + k * 6;
    const w = 4 + k * 2.4 + Math.sin(t * 3 + k) * 2;
    fill(ctx, 190 - w / 2 + Math.sin(t * 1.5 + k + now * 0.0002) * 3, y, w, 1, 245);
  }

  const bx = 64 + Math.sin(t * 0.25) * 4;
  fill(ctx, bx, 45, 14, 2, 10);
  ctx.fillStyle = g(10);
  ctx.beginPath();
  ctx.moveTo(bx + 6, 45);
  ctx.lineTo(bx + 6, 33);
  ctx.lineTo(bx + 14, 45);
  ctx.closePath();
  ctx.fill();
}

function drawOrbitScene(ctx: CanvasRenderingContext2D, t: number, now: number): void {
  fill(ctx, 0, 0, 246, 91, 10);
  for (let i = 0; i < 48; i += 1) {
    const sx = (i * 53 + 7) % 246;
    const sy = (i * 29 + 3) % 91;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.8 + i * 2.1);
    if (tw > 0.25) fill(ctx, sx, sy, 1, 1, tw > 0.55 ? 235 : 140);
  }

  ctx.save();
  ctx.translate(123, 47);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 14, 0, 0, Math.PI * 2);
  ctx.strokeStyle = g(165);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(123, 47, 24, 0, Math.PI * 2);
  ctx.clip();
  fill(ctx, 99, 22, 48, 50, 132);
  for (let i = 0; i < 6; i += 1) fill(ctx, 99, 26 + i * 8, 48, 4, i % 2 === 0 ? 88 : 178);
  fill(ctx, 99, 22, 6, 50, 205);
  ctx.fillStyle = g(16);
  ctx.beginPath();
  ctx.arc(141, 43, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(123, 47);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 14, 0, 0, Math.PI);
  ctx.strokeStyle = g(245);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const angle = t * 0.85;
  for (let k = 5; k >= 1; k -= 1) {
    const a = angle - k * 0.07;
    fill(ctx, 123 + Math.cos(a) * 68, 47 + Math.sin(a) * 23, 1, 1, 150 - k * 16);
  }
  const sx = 123 + Math.cos(angle) * 68;
  const sy = 47 + Math.sin(angle) * 23;
  fill(ctx, sx - 2, sy - 1, 4, 2, 255);
  fill(ctx, sx - 6, sy - 1, 3, 2, 205);
  fill(ctx, sx + 3, sy - 1, 3, 2, 205);
  if (Math.floor(now / 500) % 2 === 0) fill(ctx, sx, sy - 3, 1, 1, 255);
}

// ---------------------------------------------------------------------------
// Screen Recorder — panel / HDMI capture simulation
// ---------------------------------------------------------------------------

function screenEstimateBytes(elapsedMs: number, mode: number): number {
  const rate = mode === 1 ? 1_250_000 : 180_000;
  return Math.round((Math.max(0, elapsedMs) / 1000) * rate);
}

function screenTargetShort(mode: number): string {
  return mode === 1 ? "HDMI" : "PANEL";
}

function screenStop(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (!s.running) return state;
  const elapsedMs = Math.max(500, s.value > 0 ? s.value : Math.max(0, now - s.startedAt));
  const bytes = Math.max(50_000, screenEstimateBytes(elapsedMs, s.mode));
  const name = `REC-${pad2(s.step + 1)}.MP4`;
  const line = `${name} ${fmtMs(elapsedMs)} ${(bytes / 1_000_000).toFixed(1)}M ${screenTargetShort(s.mode)}`;
  const lines = [...s.lines, line].slice(-3);
  const next = patchLab(state, app, {
    running: false,
    value: 0,
    value2: 0,
    step: s.step + 1,
    lines,
  });
  return labToast(next, `Saved ${name}`, now, 1200);
}

function screenSoft(state: DemoState): string[] {
  const s = state.apps.lab.screenrec;
  if (s.page === 0) return ["Close", "Files", "Power", "", s.running ? "Stop" : "Record"];
  return [
    "Close",
    "Capture",
    "Power",
    s.lines.length > 0 ? "Delete" : "",
    s.running ? "Stop" : "Play",
  ];
}

function screenOnSoft(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  const s = state.apps.lab[app];
  if (slot === 1) {
    const page = clamp(s.page, 0, 1) === 0 ? 1 : 0;
    return patchLab(state, app, { page, cursor: 0 });
  }
  if (slot === 3 && clamp(s.page, 0, 1) === 1) {
    if (s.lines.length === 0) return labToast(state, "No recordings", now, 800);
    const idx = clamp(s.cursor, 0, s.lines.length - 1);
    const lines = [...s.lines.slice(0, idx), ...s.lines.slice(idx + 1)];
    return labToast(
      patchLab(state, app, { lines, cursor: clamp(idx, 0, Math.max(0, lines.length - 1)) }),
      "Recording deleted",
      now,
      900,
    );
  }
  return null;
}

function screenOnPrimary(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) === 0) {
    if (s.running) return screenStop(state, app, now);
    const next = patchLab(state, app, { running: true, startedAt: now, value: 0, value2: 0 });
    return labToast(next, `Recording ${screenTargetShort(s.mode)}`, now, 700);
  }
  if (s.running) return screenStop(state, app, now);
  if (s.lines.length === 0) return labToast(state, "No recordings", now, 800);
  const line = s.lines[clamp(s.cursor, 0, s.lines.length - 1)];
  const name = line.split(" ")[0] ?? "recording";
  return labToast(state, `Playing ${name}`, now, 900);
}

function screenOnAdjust(state: DemoState, app: LabAppId, _dir: -1 | 1, now: number): DemoState {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) !== 0) return state;
  if (s.running) return labToast(state, "Stop recording first", now, 900);
  const mode = s.mode === 0 ? 1 : 0;
  const next = patchLab(state, app, { mode });
  return labToast(next, `Target: ${mode === 0 ? "Panel 256x144" : "HDMI 1080p"}`, now, 900);
}

function screenOnVertical(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) !== 1 || s.lines.length === 0) return state;
  const cursor = (clamp(s.cursor, 0, s.lines.length - 1) + delta + s.lines.length) % s.lines.length;
  return patchLab(state, app, { cursor });
}

function screenOnBack(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) === 1) return patchLab(state, app, { page: 0, cursor: 0 });
  if (s.running) return screenStop(state, app, now);
  return null;
}

function screenOnTick(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (!s.running) return state;
  const elapsed = Math.max(0, now - s.startedAt);
  const bytes = screenEstimateBytes(elapsed, s.mode);
  if (elapsed === s.value && bytes === s.value2) return state;
  return patchLab(state, app, { value: elapsed, value2: bytes });
}

function drawScreenRecorder(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const s = state.apps.lab.screenrec;
  const page = clamp(s.page, 0, 1);
  const blink = Math.floor(now / 450) % 2 === 0;

  if (page === 0) {
    text(ctx, "SCREEN RECORDER", 6, 25, "active", C.ink, "left", 160);
    if (s.running) {
      fill(ctx, 224, 16, 6, 6, blink ? C.black : C.faint);
      text(ctx, "REC", 250, 25, "title", C.ink, "right");
    } else {
      text(ctx, "IDLE", 250, 25, "title", C.dim, "right");
    }

    // Live capture preview (16:9).
    stroke(ctx, 6, 31, 164, 92, C.ink);
    ctx.save();
    ctx.beginPath();
    ctx.rect(7, 32, 162, 90);
    ctx.clip();
    ctx.translate(7, 32);
    fill(ctx, 0, 0, 162, 90, 12);
    for (let gx = 10; gx < 162; gx += 16) fill(ctx, gx, 0, 1, 90, 28);
    for (let gy = 14; gy < 90; gy += 12) fill(ctx, 0, gy, 162, 1, 26);

    for (let k = 0; k < 12; k += 1) {
      const bh = 5 + Math.round(12 + 10 * Math.sin(now / 300 + k * 0.9));
      fill(ctx, 6 + k * 8, 82 - bh, 6, bh, 205 - k * 8);
    }
    const wx = 10 + ((now / 38) % 116);
    fill(ctx, wx, 27, 40, 28, 238);
    fill(ctx, wx, 27, 40, 6, 86);
    fill(ctx, wx + 4, 37, 26, 2, 70);
    fill(ctx, wx + 4, 42, 20, 2, 110);
    fill(ctx, wx + 4, 47, 28, 2, 160);

    fill(ctx, 0, 0, 162, 13, 0);
    if (s.running) {
      fill(ctx, 5, 4, 4, 4, blink ? C.white : C.mid);
      text(ctx, "REC", 13, 10, "title", C.white, "left");
    } else {
      text(ctx, "LIVE OUT", 5, 10, "title", C.white, "left");
    }
    fill(ctx, 116, 78, 46, 12, 0);
    text(ctx, s.mode === 0 ? "256x144" : "1080p60", 158, 89, "title", C.white, "right");
    if (s.running) {
      fill(ctx, 3, 16, 7, 1, C.white);
      fill(ctx, 3, 16, 1, 7, C.white);
      fill(ctx, 152, 16, 7, 1, C.white);
      fill(ctx, 158, 16, 1, 7, C.white);
    }
    ctx.restore();

    // Right readout column.
    text(ctx, "TARGET", 176, 43, "title", C.dim, "left", 74);
    text(ctx, s.mode === 0 ? "Panel" : "HDMI", 176, 55, "active", C.ink, "left", 74);
    text(ctx, s.mode === 0 ? "256x144" : "1080p60", 176, 68, "title", C.ink, "left", 74);
    text(ctx, "TIME", 176, 83, "title", C.dim, "left", 74);
    text(ctx, fmtMs(s.value), 176, 96, "active", C.ink, "left", 74);
    text(ctx, "SIZE", 176, 111, "title", C.dim, "left", 74);
    text(ctx, fmtBytes(s.value2), 176, 124, "title", C.ink, "left", 74);
    return;
  }

  text(ctx, "< Screen Recorder", 4, 25, "title", C.dim, "left", 160);
  if (s.running) {
    text(ctx, `REC ${fmtMs(s.value)}`, 250, 25, "title", C.ink, "right");
    const w = measure(ctx, `REC ${fmtMs(s.value)}`, "title");
    fill(ctx, 250 - w - 10, 16, 6, 6, blink ? C.black : C.faint);
  } else {
    text(ctx, `${s.lines.length}/3 files`, 250, 25, "title", C.dim, "right");
  }

  if (s.lines.length === 0) {
    text(ctx, "No recordings yet", 128, 70, "active", C.ink, "center");
    text(ctx, "RUN starts a capture", 128, 88, "title", C.dim, "center");
    text(ctx, "Saved to ~/Videos · max 3 takes", 128, 113, "title", C.dim, "center", 240);
    return;
  }

  const rows = s.lines.map((line) => {
    const parts = line.split(" ");
    return { label: parts[0] ?? line, status: parts.slice(1).join(" ") };
  });
  menu(ctx, rows, clamp(s.cursor, 0, rows.length - 1), {
    top: 36,
    rowHeight: 24,
    visible: 3,
    width: 248,
  });
  text(ctx, "OK plays · EDIT deletes", 6, 124, "title", C.dim, "left", 244);
}

// ---------------------------------------------------------------------------
// Voice Recorder — mic / TRRS takes with simulated playback
// ---------------------------------------------------------------------------

function voiceSourceLabel(mode: number): string {
  return mode === 1 ? "3.5 mm TRRS" : "Built-in mic";
}

function voiceSourceShort(mode: number): string {
  return mode === 1 ? "TRRS" : "MIC";
}

function voiceParse(line: string): { name: string; dur: string; src: string } {
  const parts = line.split("|");
  return { name: parts[0] || "TAKE", dur: parts[1] || "00:00", src: parts[2] || "MIC" };
}

function voiceIsPlaying(flags: number[]): boolean {
  return flags[1] === 1;
}

function voiceStop(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (!s.running) return state;
  const elapsedMs = Math.max(500, s.value > 0 ? s.value : Math.max(0, now - s.startedAt));
  const name = `TAKE-${pad2(s.step + 1)}.WAV`;
  const line = `${name}|${fmtMs(elapsedMs)}|${voiceSourceShort(s.mode)}`;
  const lines = [...s.lines, line].slice(-3);
  const next = patchLab(state, app, {
    running: false,
    value: 0,
    value2: 0,
    step: s.step + 1,
    lines,
    text: "",
    flags: [0, 0],
  });
  return labToast(next, `Saved ${name}`, now, 1200);
}

function voiceStart(state: DemoState, app: LabAppId, now: number): DemoState {
  const next = patchLab(state, app, {
    running: true,
    startedAt: now,
    value: 0,
    value2: 0,
    text: "",
    flags: [0, 0],
  });
  return labToast(next, "Recording", now, 700);
}

function voiceToggleSource(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (s.running) return labToast(state, "Stop recording first", now, 900);
  const mode = s.mode === 0 ? 1 : 0;
  return labToast(patchLab(state, app, { mode }), `Input: ${voiceSourceLabel(mode)}`, now, 1000);
}

function voiceSoft(state: DemoState, app: LabAppId): string[] {
  const s = state.apps.lab[app];
  const playing = voiceIsPlaying(s.flags);
  if (clamp(s.page, 0, 1) === 0) {
    return ["Close", "Source", "Power", "Takes", s.running ? "Stop" : "Record"];
  }
  return [
    "Close",
    "Source",
    "Power",
    s.lines.length > 0 ? "Delete" : "",
    s.running ? "Stop" : playing ? "Pause" : "Play",
  ];
}

function voiceOnSoft(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  const s = state.apps.lab[app];
  if (slot === 1) return voiceToggleSource(state, app, now);
  if (slot === 3) {
    if (clamp(s.page, 0, 1) === 0) {
      const cursor = clamp(s.cursor, 0, Math.max(0, s.lines.length - 1));
      return patchLab(state, app, { page: 1, cursor });
    }
    if (s.lines.length === 0) return labToast(state, "No takes", now, 800);
    const idx = clamp(s.cursor, 0, s.lines.length - 1);
    const lines = [...s.lines.slice(0, idx), ...s.lines.slice(idx + 1)];
    const next = patchLab(state, app, {
      lines,
      cursor: clamp(idx, 0, Math.max(0, lines.length - 1)),
      flags: [0, 0],
      value2: 0,
      text: "",
    });
    return labToast(next, "Take deleted", now, 900);
  }
  return null;
}

function voiceOnPrimary(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) === 0) {
    return s.running ? voiceStop(state, app, now) : voiceStart(state, app, now);
  }
  if (s.running) return voiceStop(state, app, now);
  if (voiceIsPlaying(s.flags)) return labToast(patchLab(state, app, { flags: [0, 0], value2: 0, text: "" }), "Playback stopped", now, 800);
  if (s.lines.length === 0) return labToast(state, "No takes", now, 800);
  const take = voiceParse(s.lines[clamp(s.cursor, 0, s.lines.length - 1)]);
  const next = patchLab(state, app, {
    flags: [parseDurMs(take.dur), 1],
    value2: now,
    text: take.name,
  });
  return labToast(next, `Playing ${take.name}`, now, 900);
}

function voiceOnVertical(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) !== 1 || s.lines.length === 0) return state;
  const cursor = (clamp(s.cursor, 0, s.lines.length - 1) + delta + s.lines.length) % s.lines.length;
  return patchLab(state, app, { cursor });
}

function voiceOnBack(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const s = state.apps.lab[app];
  if (clamp(s.page, 0, 1) === 1) return patchLab(state, app, { page: 0 });
  if (s.running) return voiceStop(state, app, now);
  if (voiceIsPlaying(s.flags)) {
    return patchLab(state, app, { flags: [0, 0], value2: 0, text: "" });
  }
  return null;
}

function voiceOnTick(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = state.apps.lab[app];
  if (s.running) {
    const elapsed = Math.max(0, now - s.startedAt);
    if (elapsed === s.value) return state;
    return patchLab(state, app, { value: elapsed });
  }
  if (voiceIsPlaying(s.flags)) {
    const dur = s.flags[0] ?? 0;
    if (now - s.value2 >= dur) {
      return labToast(
        patchLab(state, app, { flags: [0, 0], value2: 0, text: "" }),
        "Playback finished",
        now,
        1000,
      );
    }
  }
  return state;
}

function drawVoiceRecorder(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number): void {
  const s = state.apps.lab[app];
  const page = clamp(s.page, 0, 1);
  const playing = !s.running && voiceIsPlaying(s.flags);
  const durMs = s.flags[0] ?? 0;
  const playElapsed = playing ? clamp(now - s.value2, 0, durMs) : 0;
  const blink = Math.floor(now / 450) % 2 === 0;

  if (page === 0) {
    text(ctx, voiceSourceLabel(s.mode), 6, 25, "active", C.ink, "left", 144);
    if (s.running) {
      const label = `REC ${fmtMs(s.value)}`;
      text(ctx, label, 250, 25, "title", C.ink, "right");
      fill(ctx, 250 - measure(ctx, label, "title") - 10, 16, 6, 6, blink ? C.black : C.faint);
    } else if (playing) {
      text(ctx, `PLAY ${fmtMs(playElapsed)}`, 250, 25, "title", C.ink, "right");
    } else {
      text(ctx, "READY", 250, 25, "title", C.dim, "right");
    }

    stroke(ctx, 5, 31, 244, 50, C.ink);
    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 32, 242, 48);
    ctx.clip();
    if (s.running) {
      const amp = clamp(0.5 + 0.28 * Math.sin(now / 150) + 0.14 * Math.sin(now / 57 + 0.7), 0.15, 0.95);
      waveform(ctx, 8, 34, 238, 44, now / 190, 11 + Math.sin(now / 420) * 2, amp, "noise");
    } else if (playing) {
      const level = 0.42 + 0.22 * Math.sin(now / 170);
      waveform(ctx, 8, 34, 238, 44, now / 140, 5 + Math.sin(now / 300) * 1.5, level, "sine");
    } else {
      waveform(ctx, 8, 34, 238, 44, 0, 0.5, 0.025, "sine");
      text(ctx, "Press RUN to record", 128, 62, "title", C.dim, "center");
    }
    ctx.restore();

    let level = 0.02;
    let dbLabel = "-- dB";
    if (s.running) {
      level = clamp(0.42 + 0.28 * Math.sin(now / 140) + 0.16 * Math.sin(now / 53 + 1.3), 0.08, 0.96);
      dbLabel = `${-48 + Math.round(level * 42)} dB`;
    } else if (playing) {
      level = clamp(0.35 + 0.2 * Math.sin(now / 170), 0.05, 0.8);
      dbLabel = `${-48 + Math.round(level * 42)} dB`;
    }
    gauge(ctx, 6, 89, 244, 9, level);
    text(ctx, "LEVEL", 6, 113, "title", C.dim, "left");
    text(ctx, dbLabel, 250, 113, "title", s.running || playing ? C.ink : C.dim, "right");
    const countLabel =
      s.lines.length === 0
        ? "No takes yet"
        : `${s.lines.length} ${s.lines.length === 1 ? "take" : "takes"} · EDIT for list`;
    text(ctx, countLabel, 6, 126, "title", C.dim, "left", 170);
    text(ctx, "WAV 48 kHz", 250, 126, "title", C.dim, "right", 68);
    return;
  }

  text(ctx, "< Voice Recorder", 4, 25, "title", C.dim, "left", 156);
  if (s.running) {
    const label = `REC ${fmtMs(s.value)}`;
    text(ctx, label, 250, 25, "title", C.ink, "right");
    fill(ctx, 250 - measure(ctx, label, "title") - 10, 16, 6, 6, blink ? C.black : C.faint);
  } else if (playing) {
    text(ctx, `PLAY ${fmtMs(playElapsed)}`, 250, 25, "title", C.ink, "right");
  } else {
    text(ctx, `${s.lines.length}/3 files`, 250, 25, "title", C.dim, "right");
  }

  if (s.lines.length === 0) {
    text(ctx, "No takes yet", 128, 70, "active", C.ink, "center");
    text(ctx, "Record a take first", 128, 88, "title", C.dim, "center");
    text(ctx, "BACK returns to recorder", 128, 113, "title", C.dim, "center", 240);
    return;
  }

  const rows = s.lines.map((line) => {
    const take = voiceParse(line);
    return { label: take.name, status: `${take.dur} ${take.src}` };
  });
  menu(ctx, rows, clamp(s.cursor, 0, rows.length - 1), {
    top: 34,
    rowHeight: 22,
    visible: 3,
    width: 248,
  });
  if (playing) {
    gauge(ctx, 6, 108, 244, 6, durMs > 0 ? clamp(playElapsed / durMs, 0, 1) : 0);
  }
  const footerY = playing ? 127 : 122;
  text(ctx, "EDIT deletes · BACK returns", 6, footerY, "title", C.dim, "left", 168);
  text(ctx, playing ? "PLAY" : "OK plays", 250, footerY, "title", playing ? C.ink : C.dim, "right");
}

export const networkModule: LabModule = {
  ids: ["browser", "radiodet", "videoplayer", "screenrec", "voicerec"],

  soft: (state, app) => {
    switch (app) {
      case "browser":
        return browserSoft(state);
      case "radiodet":
        return radioSoft(state);
      case "videoplayer":
        return videoSoft(state);
      case "screenrec":
        return screenSoft(state);
      case "voicerec":
        return voiceSoft(state, app);
      default:
        return ["Close", "", "Power", "", ""];
    }
  },

  onOpen: (state, app, now) => {
    switch (app) {
      case "browser":
        return patchLab(state, app, { page: 0, cursor: 0, mode: 0, value: 0, startedAt: now });
      case "radiodet": {
        const s = state.apps.lab.radiodet;
        const band = radioBand(s.mode);
        return patchLab(state, app, {
          running: false,
          cursor: clamp(s.cursor, 0, band.signals.length - 1),
          value: clamp(s.value, 0, 100),
          page: clamp(s.page, 0, 1),
          startedAt: now,
        });
      }
      case "videoplayer": {
        const s = state.apps.lab.videoplayer;
        return patchLab(state, app, {
          page: 0,
          running: false,
          value: 0,
          startedAt: now,
          cursor: clipIndex(s.cursor),
        });
      }
      case "screenrec": {
        const s = state.apps.lab.screenrec;
        if (s.page !== 0 || s.cursor !== 0) return patchLab(state, app, { page: 0, cursor: 0 });
        return state;
      }
      case "voicerec": {
        const s = state.apps.lab.voicerec;
        if (s.page !== 0) return patchLab(state, app, { page: 0 });
        return state;
      }
      default:
        return state;
    }
  },

  onSoft: (state, app, slot, now) => {
    switch (app) {
      case "browser":
        return browserOnSoft(state, slot, now);
      case "radiodet":
        return radioOnSoft(state, slot, now);
      case "videoplayer":
        return videoOnSoft(state, slot, now);
      case "screenrec":
        return screenOnSoft(state, app, slot, now);
      case "voicerec":
        return voiceOnSoft(state, app, slot, now);
      default:
        return null;
    }
  },

  onPrimary: (state, app, now) => {
    switch (app) {
      case "browser":
        return browserOnPrimary(state, now);
      case "radiodet":
        return radioOnPrimary(state, now);
      case "videoplayer":
        return videoOnPrimary(state, now);
      case "screenrec":
        return screenOnPrimary(state, app, now);
      case "voicerec":
        return voiceOnPrimary(state, app, now);
      default:
        return null;
    }
  },

  onAdjust: (state, app, dir, now) => {
    switch (app) {
      case "browser":
        return browserOnAdjust(state, dir, now);
      case "radiodet":
        return radioOnAdjust(state, dir);
      case "videoplayer":
        return videoOnAdjust(state, dir, now);
      case "screenrec":
        return screenOnAdjust(state, app, dir, now);
      case "voicerec":
        return state;
      default:
        return null;
    }
  },

  onVertical: (state, app, delta, now) => {
    switch (app) {
      case "browser":
        return browserOnVertical(state, delta);
      case "radiodet":
        return radioOnVertical(state, delta);
      case "videoplayer":
        return videoOnVertical(state, delta, now);
      case "screenrec":
        return screenOnVertical(state, app, delta);
      case "voicerec":
        return voiceOnVertical(state, app, delta);
      default:
        return null;
    }
  },

  onBack: (state, app, now) => {
    switch (app) {
      case "browser":
        return browserOnBack(state);
      case "radiodet":
        return radioOnBack(state);
      case "videoplayer":
        return videoOnBack(state, now);
      case "screenrec":
        return screenOnBack(state, app, now);
      case "voicerec":
        return voiceOnBack(state, app, now);
      default:
        return null;
    }
  },

  onTick: (state, app, now) => {
    switch (app) {
      case "browser":
        return browserOnTick(state, now);
      case "radiodet":
        return radioOnTick(state, now);
      case "videoplayer":
        return videoOnTick(state, now);
      case "screenrec":
        return screenOnTick(state, app, now);
      case "voicerec":
        return voiceOnTick(state, app, now);
      default:
        return state;
    }
  },

  draw: (ctx, state, app, now) => {
    switch (app) {
      case "browser":
        drawBrowser(ctx, state, now);
        break;
      case "radiodet":
        drawRadioDetector(ctx, state, now);
        break;
      case "videoplayer":
        drawVideoPlayer(ctx, state, now);
        break;
      case "screenrec":
        drawScreenRecorder(ctx, state, now);
        break;
      case "voicerec":
        drawVoiceRecorder(ctx, state, app, now);
        break;
    }
  },
};

