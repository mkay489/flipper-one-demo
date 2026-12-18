import type { DemoState, LabAppId, LabAppState } from "../types";
import { labModal, labState, labToast, patchLab } from "./contract";
import type { LabModule } from "./contract";
import {
  breadcrumb,
  C,
  clamp,
  fill,
  g,
  gauge,
  menu,
  rule,
  selectedFrame,
  stroke,
  text,
  waveform,
} from "./kit";

const APP: LabAppId = "modules";

// ---------------------------------------------------------------------------
// Module catalog and state layout
// ---------------------------------------------------------------------------

interface BayModule {
  name: string;
  bay: "M.2" | "GPIO" | "Built-in";
  note: string;
}

const MODULE_LIST: BayModule[] = [
  { name: "5G Modem", bay: "M.2", note: "RM520N-GL · sub-6 GHz" },
  { name: "LoRa Radio", bay: "M.2", note: "RP2350 + SX1262 · planned" },
  { name: "GNSS Receiver", bay: "M.2", note: "GPS / GLO / GAL / BDS" },
  { name: "SDR Module", bay: "M.2", note: "24-1700 MHz · RX only" },
  { name: "Camera Module", bay: "GPIO", note: "USB webcam · 5 V" },
  { name: "Walkie-Talkie", bay: "GPIO", note: "SA828 · VHF FM" },
  { name: "NVMe SSD", bay: "M.2", note: "PCIe 2.1 x1 · 1 TB demo" },
  { name: "AI Accelerator", bay: "M.2", note: "RK3576 NPU + M.2 card" },
  { name: "Power Bank / MCU", bay: "Built-in", note: "RP2350B only · GPIO live" },
];

const MODULE_COUNT = MODULE_LIST.length;

// Flags array layout. Slots 0..8 mirror the hot-plug state of MODULE_LIST.
const F_SIM = 9;
const F_DATA = 10;
const F_5G_BAND = 11;
const F_LORA_PROTO = 13;
const F_LORA_CHAN = 14;
const F_LORA_MSG = 15;
const F_GNSS_SAT = 16;
const F_GNSS_VIEW = 17;
const F_SDR_PRESET = 18;
const F_SDR_OFFSET = 19;
const F_CAM_FILTER = 20;
const F_CAM_ZOOM = 21;
const F_CAM_EV = 22;
const F_CAM_COUNT = 23;
const F_WALK_CH = 24;
const F_WALK_SQ = 25;
const F_WALK_START = 26;
const F_NVME_TEST = 27;
const F_NVME_DONE = 28;
const F_AI_MODEL = 29;
const F_AI_DONE = 30;
const F_AI_TARGET = 31;
const F_PD_OUT = 32;
const FLAG_COUNT = 33;

const FLAG_DEFAULTS: number[] = (() => {
  const defaults = new Array<number>(FLAG_COUNT).fill(0);
  for (let i = 0; i < 9; i += 1) defaults[i] = 1; // modules attached by default
  defaults[F_SIM] = 0; // eSIM
  defaults[F_DATA] = 1;
  defaults[F_5G_BAND] = 0; // n78
  defaults[F_LORA_PROTO] = 0; // Meshtastic
  defaults[F_LORA_CHAN] = 0; // 868.3 MHz
  defaults[F_LORA_MSG] = 0;
  defaults[F_GNSS_SAT] = 0;
  defaults[F_GNSS_VIEW] = 0; // sky
  defaults[F_SDR_PRESET] = 2; // 433 MHz ISM
  defaults[F_SDR_OFFSET] = 0;
  defaults[F_CAM_FILTER] = 0;
  defaults[F_CAM_ZOOM] = 0; // 1x
  defaults[F_CAM_EV] = 0;
  defaults[F_CAM_COUNT] = 0;
  defaults[F_WALK_CH] = 2; // CH 03 (busy carrier)
  defaults[F_WALK_SQ] = 3;
  defaults[F_WALK_START] = 2;
  defaults[F_NVME_TEST] = 0;
  defaults[F_NVME_DONE] = 0;
  defaults[F_AI_MODEL] = 0;
  defaults[F_AI_DONE] = 0;
  defaults[F_AI_TARGET] = 0;
  defaults[F_PD_OUT] = 1;
  return defaults;
})();

function ensureFlags(flags: number[]): number[] {
  const next = flags.slice(0, FLAG_COUNT);
  for (let i = 0; i < FLAG_COUNT; i += 1) {
    if (next[i] === undefined) next[i] = FLAG_DEFAULTS[i] ?? 0;
  }
  return next;
}

function flag(m: LabAppState, index: number): number {
  const value = m.flags[index];
  return value === undefined ? FLAG_DEFAULTS[index] ?? 0 : value;
}

function update(
  state: DemoState,
  patch: Partial<LabAppState>,
  flagPatch: Record<number, number> = {},
): DemoState {
  const current = labState(state, APP);
  const flags = ensureFlags(current.flags);
  for (const key of Object.keys(flagPatch)) flags[Number(key)] = flagPatch[Number(key)];
  return patchLab(state, APP, { ...patch, flags });
}

function isAttached(m: LabAppState, index: number): boolean {
  return index === MODULE_COUNT - 1 ? true : flag(m, index) === 1;
}

function pushLine(lines: string[], line: string): string[] {
  return [...lines, line].slice(-4);
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

// ---------------------------------------------------------------------------
// Module data
// ---------------------------------------------------------------------------

interface BandInfo {
  label: string;
  mhz: string;
  rsrp: number;
  rsrq: number;
  sinr: number;
  signal: number;
}

const BANDS: BandInfo[] = [
  { label: "n78", mhz: "3500 MHz", rsrp: -88, rsrq: -11, sinr: 18, signal: 78 },
  { label: "n41", mhz: "2600 MHz", rsrp: -94, rsrq: -13, sinr: 14, signal: 64 },
  { label: "n28", mhz: "700 MHz", rsrp: -82, rsrq: -9, sinr: 22, signal: 86 },
  { label: "n3", mhz: "1800 MHz", rsrp: -91, rsrq: -12, sinr: 16, signal: 71 },
];

const LORA_PROTOS = ["Meshtastic", "MeshCore", "Reticulum"];
const LORA_CHANNELS = [
  { label: "868.3 MHz", pwr: "+14 dBm", sf: "SF9 · BW125" },
  { label: "915.0 MHz", pwr: "+20 dBm", sf: "SF10 · BW250" },
];
const LORA_MESSAGES = [
  "Ping from Bay 01",
  "Meet at waypoint B",
  "Battery 87% / all good",
  "Mesh check: copy?",
];
const LORA_REPLIES: string[][] = [
  ["WAY-7: Ack / RSSI -78 dBm", "BASE: Copy you, link good", "NODE-2: Relayed 2 hops"],
  ["BASE-2: Copy that / 0 loss", "WAY-3: Seen / SNR 9.5 dB", "NODE-9: Routed via mesh"],
  ["LXMF: Delivered / -84 dBm", "RNODE: Ack / 1 hop", "PEER-4: Copy / path 3"],
];

interface SatInfo {
  id: string;
  sys: string;
  az: number;
  el: number;
  snr: number;
  used: boolean;
  drift: number;
}

const SATS: SatInfo[] = [
  { id: "G01", sys: "GPS", az: 42, el: 61, snr: 42, used: true, drift: 0.16 },
  { id: "G14", sys: "GPS", az: 128, el: 38, snr: 36, used: true, drift: -0.11 },
  { id: "G22", sys: "GPS", az: 214, el: 54, snr: 39, used: true, drift: 0.09 },
  { id: "R05", sys: "GLO", az: 301, el: 47, snr: 34, used: true, drift: -0.14 },
  { id: "E08", sys: "GAL", az: 77, el: 72, snr: 45, used: true, drift: 0.07 },
  { id: "E19", sys: "GAL", az: 194, el: 33, snr: 28, used: false, drift: -0.08 },
  { id: "B07", sys: "BDS", az: 152, el: 44, snr: 33, used: true, drift: 0.12 },
  { id: "B12", sys: "BDS", az: 248, el: 28, snr: 24, used: false, drift: -0.1 },
  { id: "E31", sys: "GAL", az: 318, el: 55, snr: 37, used: false, drift: 0.06 },
];

interface SdrPreset {
  name: string;
  mhz: number;
  span: number;
  peaks: number[];
}

const SDR_PRESETS: SdrPreset[] = [
  { name: "FM Radio", mhz: 98.5, span: 10, peaks: [0, 1.8, -2.4, 3.6] },
  { name: "Airband", mhz: 127.5, span: 8, peaks: [0.3, -1.1, 2.2] },
  { name: "ISM 433", mhz: 433.92, span: 2, peaks: [0.08, -0.32, 0.55] },
  { name: "ISM 868", mhz: 868.3, span: 2, peaks: [0.05, -0.16, 0.42] },
  { name: "NOAA WX", mhz: 137.1, span: 2, peaks: [0.0, 0.36] },
];

const VHF_CHANNELS = [
  { label: "CH 01", mhz: "155.500" },
  { label: "CH 02", mhz: "155.375" },
  { label: "CH 03", mhz: "156.050" },
  { label: "CH 04", mhz: "156.100" },
  { label: "CH 05", mhz: "156.150" },
  { label: "CH 06", mhz: "156.200" },
  { label: "CH 07", mhz: "156.250" },
  { label: "CH 08", mhz: "156.300" },
];

function isWalkieBusy(channel: number): boolean {
  return channel === 2 || channel === 5;
}

interface NvmeTest {
  label: string;
  base: number;
  unit: string;
}

const NVME_TESTS: NvmeTest[] = [
  { label: "Seq read", base: 842, unit: "MB/s" },
  { label: "Seq write", base: 618, unit: "MB/s" },
  { label: "Rand 4K read", base: 198, unit: "kIOPS" },
  { label: "Rand 4K write", base: 142, unit: "kIOPS" },
];
const NVME_DURATION = 2200;

interface AiModel {
  label: string;
  base: number;
  unit: string;
}

const AI_MODELS: AiModel[] = [
  { label: "MobileNet v2", base: 128, unit: "img/s" },
  { label: "YOLO-nano", base: 46, unit: "img/s" },
  { label: "Whisper tiny", base: 38, unit: "tok/s" },
  { label: "KWS spotter", base: 210, unit: "fps" },
];
const AI_TARGETS = [
  { name: "RK3576 NPU", tops: "6 TOPS", factor: 1 },
  { name: "M.2 AI Card", tops: "13 TOPS", factor: 2.2 },
];
const AI_DURATION = 1800;

// ---------------------------------------------------------------------------
// Shared draw helpers
// ---------------------------------------------------------------------------

function soft(state: DemoState, app: LabAppId): string[] {
  const m = labState(state, app);
  if (m.page === 0) {
    const idx = clamp(m.cursor, 0, MODULE_COUNT - 1);
    const attached = isAttached(m, idx);
    return [
      "Close",
      idx === MODULE_COUNT - 1 ? "Info" : attached ? "Detach" : "Attach",
      "Power",
      "",
      "Open",
    ];
  }
  const idx = clamp(m.page - 1, 0, MODULE_COUNT - 1);
  if (!isAttached(m, idx)) return ["Close", "Attach", "Power", "", "Attach"];
  switch (idx) {
    case 0:
      return ["Close", "SIM", "Power", "Info", flag(m, F_DATA) ? "Data-" : "Data+"];
    case 1:
      return ["Close", "Proto", "Power", "Clear", "Send"];
    case 2:
      return ["Close", flag(m, F_GNSS_VIEW) ? "Sky" : "Data", "Power", "", "Fix"];
    case 3:
      return ["Close", "Info", "Power", "Preset", m.running ? "Stop" : "Scan"];
    case 4:
      return ["Close", "Filter", "Power", "Zoom", "Snap"];
    case 5:
      return ["Close", "Chan", "Power", "Sqlch", m.running ? "Stop" : "Scan"];
    case 6:
      return ["Close", "Test", "Power", "Reset", m.running ? "Stop" : "Run"];
    case 7:
      return ["Close", "Model", "Power", "Target", m.running ? "Stop" : "Run"];
    default:
      return ["Close", "Info", "Power", "Specs", flag(m, F_PD_OUT) ? "PD Off" : "PD On"];
  }
}

function pairLine(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  y: number,
  labelColor: number = C.mid,
  valueColor: number = C.ink,
): void {
  text(ctx, label, 10, y, "title", labelColor, "left", 102);
  text(ctx, value, 246, y, "title", valueColor, "right", 126);
}

function modalBayInfo(state: DemoState): DemoState {
  return labModal(state, "Expansion Bay", [
    "M.2 Key-B: 8 hot-plug bays",
    "PCIe 2.1 x1, USB, SATA, SIM",
    "GPIO: USB 2.0, 5 V, I2C, SPI",
    "5G, LoRa, GNSS, SDR, NVMe, AI",
    "Camera + walkie-talkie on GPIO",
    "All readings are simulated.",
  ]);
}

function openDetail(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  const idx = clamp(m.cursor, 0, MODULE_COUNT - 1);
  if (!isAttached(m, idx)) return labToast(state, "Attach module first", now, 1000);
  return patchLab(state, APP, { page: idx + 1, running: false });
}

function toggleAttach(state: DemoState, now: number, idx: number): DemoState {
  const m = labState(state, APP);
  if (idx === MODULE_COUNT - 1) return modalBayInfo(state);
  const attach = flag(m, idx) !== 1;
  const next = update(state, { running: false }, { [idx]: attach ? 1 : 0 });
  return labToast(next, `${MODULE_LIST[idx].name} ${attach ? "attached" : "detached"}`, now, 1100);
}

// ---------------------------------------------------------------------------
// List and detached screens
// ---------------------------------------------------------------------------

function drawList(ctx: CanvasRenderingContext2D, state: DemoState, m: LabAppState): void {
  const rows = MODULE_LIST.map((mod, index) => {
    const attached = isAttached(m, index);
    const status =
      index === MODULE_COUNT - 1 ? "built-in" : attached ? "attached" : "detached";
    return { label: mod.name, status };
  });
  menu(ctx, rows, clamp(m.cursor, 0, MODULE_COUNT - 1), {
    breadcrumb: "< Apps > Expansion Bay",
  });
  void state;
}

function drawDetached(ctx: CanvasRenderingContext2D, index: number): void {
  const mod = MODULE_LIST[index];
  breadcrumb(ctx, `< Bay > ${mod.name}`);
  // Empty module slot illustration.
  fill(ctx, 102, 50, 52, 28, C.white);
  stroke(ctx, 102, 50, 52, 28, C.ink);
  for (let i = 0; i < 6; i += 1) fill(ctx, 108 + i * 7, 74, 4, 4, C.ink);
  fill(ctx, 120, 38, 16, 8, C.mid);
  text(ctx, "MODULE DETACHED", 128, 99, "active", C.ink, "center", 240);
  text(ctx, "Slot is empty / hot-plug simulated", 128, 113, "title", C.mid, "center", 236);
  text(ctx, "Press VIEW or RUN to attach", 128, 126, "title", C.ink, "center", 236);
}

// ---------------------------------------------------------------------------
// 5G Modem
// ---------------------------------------------------------------------------

function draw5g(ctx: CanvasRenderingContext2D, m: LabAppState): void {
  breadcrumb(ctx, "< Bay > 5G Modem");
  const on = flag(m, F_DATA) === 1;
  const nanoSim = flag(m, F_SIM) === 1;
  const band = BANDS[clamp(Math.round(flag(m, F_5G_BAND)), 0, BANDS.length - 1)];

  text(ctx, "RM520N-GL", 10, 42, "active", C.ink, "left", 150);
  text(ctx, on ? (nanoSim ? "NANO SIM" : "eSIM") : "RADIO OFF", 246, 42, "title", on ? C.ink : C.mid, "right", 90);
  text(ctx, `${band.label} ${band.mhz}`, 10, 54, "title", C.mid, "left", 144);
  text(ctx, "sub-6 GHz", 246, 54, "title", C.dim, "right");
  rule(ctx, 10, 246, 58, C.divider);

  // Six signal bars on the left, numeric strength beside them.
  const lit = on ? Math.round((band.signal / 100) * 6) : 0;
  for (let i = 0; i < 6; i += 1) {
    const h = 2 + i * 2;
    const x = 12 + i * 6;
    const y = 74 - h;
    if (i < lit) {
      fill(ctx, x, y, 4, h, C.ink);
    } else {
      fill(ctx, x, y, 4, h, C.white);
      stroke(ctx, x, y, 4, h, C.mid);
    }
  }
  text(ctx, on ? `Signal ${band.signal}% / 4x4 MIMO` : "No service / radio off", 58, 73, "title", on ? C.ink : C.mid, "left", 186);
  rule(ctx, 10, 246, 80, C.divider);

  const val = (v: string) => (on ? v : "--");
  text(ctx, "RSRP", 10, 91, "title", C.mid);
  text(ctx, val(`${band.rsrp} dBm`), 10, 103, "title", C.ink, "left", 74);
  text(ctx, "RSRQ", 92, 91, "title", C.mid);
  text(ctx, val(`${band.rsrq} dB`), 92, 103, "title", C.ink, "left", 70);
  text(ctx, "SINR", 170, 91, "title", C.mid);
  text(ctx, val(`${band.sinr} dB`), 170, 103, "title", C.ink, "left", 74);
  rule(ctx, 10, 246, 109, C.divider);

  pairLine(ctx, "Carrier", nanoSim ? "Flipper One / Nano" : "Flipper One / eSIM", 122);
}

// ---------------------------------------------------------------------------
// LoRa
// ---------------------------------------------------------------------------

function sendLora(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  if (m.value2 > now) return labToast(state, "Waiting for reply", now, 800);
  const msgIdx = clamp(Math.round(flag(m, F_LORA_MSG)), 0, LORA_MESSAGES.length - 1);
  const lines = pushLine(m.lines, `You: ${LORA_MESSAGES[msgIdx]}`);
  return update(state, { lines, value2: now + 1250 }, {});
}

function drawLora(ctx: CanvasRenderingContext2D, _state: DemoState, m: LabAppState, now: number): void {
  breadcrumb(ctx, "< Bay > LoRa Radio");
  const proto = clamp(Math.round(flag(m, F_LORA_PROTO)), 0, LORA_PROTOS.length - 1);
  const chanIdx = flag(m, F_LORA_CHAN) === 1 ? 1 : 0;
  const chan = LORA_CHANNELS[chanIdx];
  const msgIdx = clamp(Math.round(flag(m, F_LORA_MSG)), 0, LORA_MESSAGES.length - 1);
  const pending = m.value2 > now;

  text(ctx, LORA_PROTOS[proto], 10, 42, "active", C.ink, "left", 130);
  text(ctx, chan.label, 246, 42, "title", C.ink, "right");
  text(ctx, `${chan.sf} / ${chan.pwr}`, 10, 54, "title", C.mid, "left", 144);
  text(ctx, pending ? "TX..." : "MESH OK", 246, 54, "title", pending ? C.ink : C.mid, "right");
  rule(ctx, 10, 246, 58, C.divider);

  const lines = m.lines.length > 0 ? m.lines.slice(-4) : ["MESH READY / waiting"];
  lines.forEach((line, i) => {
    const y = 72 + i * 12;
    const fromMe = line.startsWith("You:");
    const system = line.startsWith("MESH") || line.includes("ready");
    text(ctx, line, 10, y, "title", system ? C.mid : fromMe ? C.ink : C.dark, "left", 236);
  });

  rule(ctx, 10, 246, 112, C.divider);
  text(ctx, `> ${LORA_MESSAGES[msgIdx]}`, 10, 125, "title", C.ink, "left", 162);
  text(ctx, `MSG ${msgIdx + 1}/${LORA_MESSAGES.length}`, 246, 125, "title", C.mid, "right");
}

// ---------------------------------------------------------------------------
// GNSS
// ---------------------------------------------------------------------------

function satPosition(sat: SatInfo, index: number, now: number): { az: number; el: number } {
  const t = now / 1000;
  const az = (((sat.az + t * sat.drift * 4 + 360) % 360) + 360) % 360;
  const el = clamp(sat.el + Math.sin(t * 0.22 + index * 1.3) * 2.5, 6, 88);
  return { az, el };
}

function drawGnss(ctx: CanvasRenderingContext2D, m: LabAppState, now: number): void {
  breadcrumb(ctx, "< Bay > GNSS Receiver");
  const searching = m.running;
  const selected = clamp(Math.round(flag(m, F_GNSS_SAT)), 0, SATS.length - 1);
  const view = flag(m, F_GNSS_VIEW) === 1 ? 1 : 0;

  if (view === 1 && !searching) {
    // Satellite table, six visible rows around the cursor.
    const start = clamp(selected - 2, 0, SATS.length - 6);
    text(ctx, "SAT", 12, 39, "title", C.mid);
    text(ctx, "SYS", 46, 39, "title", C.mid);
    text(ctx, "AZ", 98, 39, "title", C.mid);
    text(ctx, "EL", 142, 39, "title", C.mid);
    text(ctx, "SNR", 246, 39, "title", C.mid, "right");
    for (let i = 0; i < 6; i += 1) {
      const sa = SATS[start + i];
      if (!sa) continue;
      const top = 42 + i * 14;
      const isSel = start + i === selected;
      if (isSel) selectedFrame(ctx, 4, top, 244, 13);
      const { az, el } = satPosition(sa, start + i, now);
      text(ctx, `${sa.used ? "*" : " "}${sa.id}`, 12, top + 11, "title", C.ink);
      text(ctx, sa.sys, 46, top + 11, "title", C.mid);
      text(ctx, `${Math.round(az)}`, 98, top + 11, "title", C.ink);
      text(ctx, `${Math.round(el)}`, 142, top + 11, "title", C.ink);
      text(ctx, `${sa.snr} dB`, 246, top + 11, "title", isSel ? C.ink : C.mid, "right");
    }
    return;
  }

  // Skyplot on the left.
  const cx = 62;
  const cy = 82;
  const radius = 33;
  const t = now / 1000;
  ctx.strokeStyle = g(C.mid);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = g(C.rule);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx, cy + radius);
  ctx.stroke();
  // North marker.
  ctx.fillStyle = g(C.ink);
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius - 6);
  ctx.lineTo(cx - 3, cy - radius - 2);
  ctx.lineTo(cx + 3, cy - radius - 2);
  ctx.closePath();
  ctx.fill();
  if (searching) {
    const angle = (t * 2.4) % (Math.PI * 2);
    ctx.strokeStyle = g(C.ink);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(angle) * radius, cy - Math.cos(angle) * radius);
    ctx.stroke();
  }
  SATS.forEach((sa, index) => {
    const { az, el } = satPosition(sa, index, now);
    const azRad = (az * Math.PI) / 180;
    const r = ((90 - el) / 90) * radius;
    const sx = Math.round(cx + Math.sin(azRad) * r);
    const sy = Math.round(cy - Math.cos(azRad) * r);
    if (searching) {
      fill(ctx, sx - 1, sy - 1, 3, 3, C.mid);
      return;
    }
    if (sa.used) fill(ctx, sx - 2, sy - 2, 4, 4, C.ink);
    else {
      fill(ctx, sx - 2, sy - 2, 4, 4, C.white);
      stroke(ctx, sx - 2, sy - 2, 4, 4, C.mid);
    }
    if (index === selected) {
      ctx.strokeStyle = g(C.ink);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Fix data on the right.
  if (searching) {
    text(ctx, "SEARCHING", 110, 46, "active", C.ink, "left", 134);
    const progress = clamp((now - m.startedAt) / 1600, 0, 1);
    gauge(ctx, 110, 58, 136, 8, progress);
    text(ctx, "Listening to 4 systems", 110, 82, "title", C.ink, "left", 136);
    text(ctx, "Cold start / simulated", 110, 95, "title", C.mid, "left", 136);
    text(ctx, "Need 4 sats for a fix", 110, 108, "title", C.mid, "left", 136);
  } else {
    text(ctx, "3D FIX", 110, 46, "active", C.ink, "left", 136);
    text(ctx, "52.5200 N", 110, 62, "title", C.ink);
    text(ctx, "13.4050 E", 110, 74, "title", C.ink);
    text(ctx, "Alt 34 m / HDOP 0.9", 110, 86, "title", C.mid, "left", 138);
    text(ctx, "Used 6 / 9 satellites", 110, 98, "title", C.mid, "left", 138);
    const sa = SATS[selected];
    text(ctx, `Sel ${sa.id} ${sa.sys} / ${sa.snr} dB`, 110, 110, "title", C.dim, "left", 138);
  }
  text(ctx, "GPS + GLO + GAL + BDS / M.2", 128, 126, "title", C.dim, "center", 240);
}

// ---------------------------------------------------------------------------
// SDR module
// ---------------------------------------------------------------------------

function sdrPreset(m: LabAppState): SdrPreset {
  return SDR_PRESETS[clamp(Math.round(flag(m, F_SDR_PRESET)), 0, SDR_PRESETS.length - 1)];
}

function sdrFreq(m: LabAppState): number {
  return clamp(sdrPreset(m).mhz + flag(m, F_SDR_OFFSET), 24, 1699.999);
}

function sdrSignal(u: number, preset: SdrPreset, offset: number, t: number, scanning: boolean): number {
  const x = (u - 0.5) * preset.span + offset;
  let amp = 0.07 + 0.035 * Math.abs(Math.sin(u * 37 + t * 4.2)) + 0.02 * Math.abs(Math.sin(u * 91 - t * 6.5));
  preset.peaks.forEach((peak, index) => {
    const width = 0.045 + index * 0.01;
    amp += (0.62 / (1 + index * 0.55)) * Math.exp(-Math.pow((x - peak) / width, 2));
  });
  if (scanning) {
    const sweep = Math.sin(t * 1.6) * preset.span * 0.36;
    amp += 0.5 * Math.exp(-Math.pow((x - sweep) / 0.07, 2));
  }
  return clamp(amp, 0, 1);
}

function drawSdr(ctx: CanvasRenderingContext2D, m: LabAppState, now: number): void {
  breadcrumb(ctx, "< Bay > SDR Module");
  const preset = sdrPreset(m);
  const presetIdx = clamp(Math.round(flag(m, F_SDR_PRESET)), 0, SDR_PRESETS.length - 1);
  const offset = flag(m, F_SDR_OFFSET);
  const freq = sdrFreq(m);
  const t = now / 1000;
  const scanning = m.running;

  text(ctx, `${freq.toFixed(3)} MHz`, 10, 44, "active", C.ink, "left", 180);
  text(ctx, "RX ONLY", 246, 44, "title", C.mid, "right");
  text(ctx, `${presetIdx + 1}/${SDR_PRESETS.length} ${preset.name}`, 10, 56, "title", C.mid, "left", 140);
  text(ctx, scanning ? `SWEEP / ${preset.span} MHz` : `${preset.span} MHz span`, 246, 56, "title", scanning ? C.ink : C.dim, "right");

  // Spectrum plot.
  const sx = 8;
  const sy = 61;
  const sw = 240;
  const sh = 32;
  fill(ctx, sx, sy, sw, sh, C.white);
  stroke(ctx, sx, sy, sw, sh, C.mid);
  for (let i = 1; i < 4; i += 1) rule(ctx, sx + 1, sx + sw - 1, sy + Math.round((sh * i) / 4), C.rule);
  const bars = 48;
  for (let i = 0; i < bars; i += 1) {
    const u = (i + 0.5) / bars;
    const amp = sdrSignal(u, preset, offset, t, scanning);
    const h = Math.max(1, Math.round(amp * (sh - 4)));
    const bx = sx + 2 + i * 5;
    if (amp > 0.22) fill(ctx, bx, sy + sh - 1 - h, 4, h, C.ink);
    else fill(ctx, bx, sy + sh - 1 - h, 4, h, C.mid);
  }
  // Center tuning marker (dashed).
  for (let y = sy + 1; y < sy + sh - 1; y += 3) fill(ctx, 127, y, 1, 2, C.ink);

  // Waterfall history.
  const wy = 97;
  fill(ctx, sx, wy, sw, 20, C.black);
  const cols = 30;
  const rows = 10;
  for (let r = 0; r < rows; r += 1) {
    const rowT = t - r * 0.11;
    for (let c = 0; c < cols; c += 1) {
      const u = (c + 0.5) / cols;
      const amp = sdrSignal(u, preset, offset, rowT, scanning);
      const level = Math.round(clamp(amp * 1.35, 0, 1) * 255);
      fill(ctx, sx + 1 + c * 8, wy + 1 + r * 2, 8, 2, level);
    }
  }
  text(ctx, "24-1700 MHz / ~10 MHz BW / RX only", 128, 127, "title", C.dim, "center", 246);
}

// ---------------------------------------------------------------------------
// Camera module (pixel-art viewfinder)
// ---------------------------------------------------------------------------

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function cameraPixel(wx: number, wy: number, t: number, ev: number, filter: number): number {
  const horizon = 11 + Math.sin(t * 0.15) * 0.5;
  let v: number;

  if (wy < horizon) {
    v = 172 + (wy / horizon) * 54;
    // Sun and glow.
    const sunD = Math.hypot(wx - 47, wy - 5.2);
    if (sunD < 2.0) v = 255;
    else if (sunD < 4.2) v += (4.2 - sunD) * 17;
    // Clouds.
    const cloudA = Math.pow((wx - (14 + Math.sin(t * 0.1) * 2)) / 4.2, 2) + Math.pow((wy - 5.2) / 1.15, 2) <= 1;
    const cloudB = Math.pow((wx - 22) / 2.8, 2) + Math.pow((wy - 6.4) / 0.9, 2) <= 1;
    const cloudC = Math.pow((wx - 52) / 3.4, 2) + Math.pow((wy - 4.6) / 1.0, 2) <= 1;
    if (cloudA || cloudB || cloudC) v = 240;
    // Mountains.
    const ridge = horizon - (3.8 + 1.8 * Math.sin(wx * 0.16 + 0.5) + 1.1 * Math.sin(wx * 0.34 + 1.7));
    if (wy > ridge) {
      v = 92 + 10 * Math.sin(wx * 0.7);
      if (wy < ridge + 1.0 && ridge < horizon - 4.2) v = 205;
    }
    // Drone crossing the sky.
    const dx = 6 + ((t * 2.4 + 20) % 54);
    const dy = 4.2 + Math.sin(t * 1.2) * 0.8;
    if (Math.abs(wy - dy) < 0.55 && Math.abs(wx - dx) < 2.2) v = 40;
    if (Math.abs(wy - dy) < 0.3 && Math.abs(Math.abs(wx - dx) - 2.8) < 0.5) v = 80;
  } else {
    const gnd = wy - horizon;
    v = 100 - gnd * 1.6;
    // Path toward the cabin.
    const onPath = Math.abs(wx - 32) < gnd * 0.9 + 1.0;
    if (onPath) {
      v = 158 - gnd * 2;
      if (Math.floor(gnd * 1.5) % 2 === 0) v -= 10;
    }
    // Conifer at the left.
    if (wy > horizon - 8 && wy <= horizon) {
      const treeH = horizon - wy;
      const tw = Math.min(3.2, 0.7 + treeH * 0.32);
      if (Math.abs(wx - 16) < tw) v = 58 + 12 * Math.sin(wy * 1.5);
      if (wy > horizon - 1.4 && Math.abs(wx - 16) < 0.6) v = 30;
    }
    // Cabin with a warm window and dark roof.
    if (wy >= horizon - 10 && wy <= horizon - 6) {
      const roofW = 1 + (wy - (horizon - 10)) * 1.6;
      if (Math.abs(wx - 30) <= roofW) v = 32;
    } else if (wx >= 25.5 && wx <= 34.5 && wy > horizon - 6 && wy <= horizon) {
      v = 52 + 8 * Math.sin((wx - 25.5) * 1.6);
      if (wx >= 28.6 && wx <= 32.2 && wy >= horizon - 4.6 && wy <= horizon - 2.4) v = 250;
      if (wx >= 26 && wx <= 27.6 && wy >= horizon - 4 && wy <= horizon) v = 24;
    }
  }

  // Sensor grain and exposure compensation.
  const grain = Math.sin(wx * 12.9 + wy * 78.2 + Math.floor(t * 18)) * 7;
  v = clamp(v + grain + ev * 24, 0, 255);

  const dist = Math.hypot(wx - 32, wy - 14.5) / 40;
  if (filter === 1) {
    // Ordered 4x4 Bayer dither to four grey levels.
    const bx = Math.floor(wx + 64) & 3;
    const by = Math.floor(wy + 64) & 3;
    const b = (BAYER4[by * 4 + bx] + 0.5) / 16;
    const level = Math.round(clamp((v / 255) * 3 + (0.5 - b) * 0.95, 0, 3));
    v = (level / 3) * 255;
  } else if (filter === 2) {
    // Long exposure: motion trails, lifted shadows and a dark vignette.
    const streak = Math.max(0, Math.sin(wy * 0.85 + wx * 0.28 - t * 1.7));
    v = clamp(v * 0.68 + 22 + streak * 78 - dist * dist * 70, 0, 255);
  } else {
    v = clamp(v - dist * dist * 18, 0, 255);
  }
  return Math.round(v);
}

function drawCamera(ctx: CanvasRenderingContext2D, state: DemoState, m: LabAppState, now: number): void {
  const filter = clamp(Math.round(flag(m, F_CAM_FILTER)), 0, 2);
  const zoom = flag(m, F_CAM_ZOOM) === 1 ? 2 : 1;
  const ev = clamp(Math.round(flag(m, F_CAM_EV)), -2, 2);
  const count = Math.max(0, Math.round(flag(m, F_CAM_COUNT)));
  const t = now / 1000;
  const pan = Math.sin(t * 0.2) * 4;

  // Render the procedural scene as 4x4 pixel-art tiles.
  for (let cy = 0; cy < 29; cy += 1) {
    for (let cx = 0; cx < 64; cx += 1) {
      const gx = (cx - 31.5) / zoom + 31.5 + pan;
      const gy = (cy - 14.5) / zoom + 14.5;
      const value = cameraPixel(gx, gy, t, ev, filter);
      fill(ctx, cx * 4, 14 + cy * 4, 4, 4, value);
    }
  }

  // Capture flash.
  const flashAge = now - m.startedAt;
  if (count > 0 && flashAge >= 0 && flashAge < 160) {
    ctx.fillStyle = `rgba(255,255,255,${(0.82 * (1 - flashAge / 160)).toFixed(2)})`;
    ctx.fillRect(0, 14, 256, 116);
  }

  // Viewfinder HUD bars.
  fill(ctx, 0, 14, 256, 15, C.black);
  text(ctx, "< BAY / CAMERA", 5, 26, "title", C.white, "left", 100);
  text(ctx, `${zoom}x  EV${ev >= 0 ? "+" : ""}${ev}`, 251, 26, "title", C.white, "right", 100);
  fill(ctx, 0, 115, 256, 15, C.black);
  text(ctx, ["CLEAN", "BAYER", "LONG EXP"][filter], 5, 127, "title", C.white, "left", 92);
  text(ctx, `PXL ${pad4(count)}`, 251, 127, "title", C.white, "right", 92);
  stroke(ctx, 0, 14, 256, 116, C.ink);
  void state;
}

function capturePhoto(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  const count = Math.max(0, Math.round(flag(m, F_CAM_COUNT))) + 1;
  const next = update(state, { startedAt: now }, { [F_CAM_COUNT]: count });
  return labToast(next, `Saved PXL_${pad4(count)}.PNG`, now, 950);
}

// ---------------------------------------------------------------------------
// Walkie-talkie
// ---------------------------------------------------------------------------

function toggleWalkieScan(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  if (m.running) return labToast(update(state, { running: false }), "Scan stopped", now, 800);
  const start = clamp(Math.round(flag(m, F_WALK_CH)), 0, VHF_CHANNELS.length - 1);
  return labToast(update(state, { running: true, startedAt: now }, { [F_WALK_START]: start }), "Scanning VHF...", now, 800);
}

function drawWalkie(ctx: CanvasRenderingContext2D, state: DemoState, m: LabAppState, now: number): void {
  breadcrumb(ctx, "< Bay > Walkie-Talkie");
  const chIdx = clamp(Math.round(flag(m, F_WALK_CH)), 0, VHF_CHANNELS.length - 1);
  const ch = VHF_CHANNELS[chIdx];
  const sql = clamp(Math.round(flag(m, F_WALK_SQ)), 1, 6);
  const scanning = m.running;
  const tx = state.ptt && !scanning;
  const busy = isWalkieBusy(chIdx);

  text(ctx, ch.label, 10, 43, "active", C.ink, "left", 90);
  text(ctx, `${ch.mhz} MHz`, 246, 43, "title", C.ink, "right");
  rule(ctx, 10, 246, 49, C.divider);

  // Mode badge.
  if (tx) {
    fill(ctx, 8, 53, 46, 15, C.ink);
    text(ctx, "TX", 31, 64, "title", C.white, "center");
  } else {
    fill(ctx, 8, 53, 46, 15, C.white);
    stroke(ctx, 8, 53, 46, 15, C.ink);
    text(ctx, scanning ? "SCAN" : "RX", 31, 64, "title", C.ink, "center");
  }
  const status = tx
    ? "TRANSMITTING / PTT held"
    : scanning
      ? "SCANNING VHF CHANNELS"
      : busy
        ? "CARRIER / signal open"
        : "SA828 / VHF FM";
  text(ctx, status, 62, 64, "title", tx || busy || scanning ? C.ink : C.mid, "left", 186);

  // Live audio waveform.
  fill(ctx, 6, 72, 244, 29, C.white);
  stroke(ctx, 6, 72, 244, 29, C.divider);
  const amp = tx
    ? 0.92
    : busy
      ? clamp(0.5 - (sql - 1) * 0.055, 0.1, 0.5)
      : clamp(0.08 - (sql - 1) * 0.014, 0.01, 0.08);
  waveform(
    ctx,
    10,
    76,
    236,
    22,
    now / (tx ? 170 : 260),
    tx ? 5 : 1.2,
    amp,
    tx ? "sine" : "noise",
  );

  // Squelch bar.
  text(ctx, "SQL", 10, 114, "title", C.mid);
  for (let i = 0; i < 6; i += 1) {
    const x = 44 + i * 13;
    fill(ctx, x, 106, 10, 8, C.white);
    stroke(ctx, x, 106, 10, 8, C.mid);
    if (i < sql) fill(ctx, x + 2, 108, 6, 4, C.ink);
  }
  text(ctx, `${sql}/6`, 246, 114, "title", C.ink, "right");

  const hint = tx ? "PTT down / mic live" : "Hold PTT (A) to talk";
  text(ctx, hint, 10, 127, "title", C.mid, "left", 140);
  text(ctx, `CH ${chIdx + 1}/${VHF_CHANNELS.length}`, 246, 127, "title", C.dim, "right");
}

// ---------------------------------------------------------------------------
// Benchmarks (NVMe and AI accelerator)
// ---------------------------------------------------------------------------

function drawBenchmarkRows(
  ctx: CanvasRenderingContext2D,
  labels: string[],
  values: string[],
  selected: number,
  doneMask: number,
): void {
  for (let i = 0; i < labels.length; i += 1) {
    const top = 50 + i * 16;
    const isSel = i === selected;
    if (isSel) selectedFrame(ctx, 4, top, 244, 14);
    const done = (doneMask & (1 << i)) !== 0;
    text(ctx, labels[i], 12, top + 11, "title", isSel ? C.ink : C.mid, "left", 128);
    text(ctx, done ? values[i] : "--", 242, top + 11, "title", isSel ? C.ink : done ? C.ink : C.dim, "right", 94);
  }
}

function toggleBenchmark(state: DemoState, now: number, prefix: "nvme" | "ai"): DemoState {
  const m = labState(state, APP);
  if (m.running) return labToast(update(state, { running: false }), "Benchmark stopped", now, 900);
  return labToast(
    update(state, { running: true, startedAt: now }),
    prefix === "nvme" ? "NVMe benchmark running" : "NPU benchmark running",
    now,
    900,
  );
}

function drawNvme(ctx: CanvasRenderingContext2D, m: LabAppState, now: number): void {
  breadcrumb(ctx, "< Bay > NVMe SSD");
  const selected = clamp(Math.round(flag(m, F_NVME_TEST)), 0, NVME_TESTS.length - 1);
  const doneMask = Math.round(flag(m, F_NVME_DONE));
  text(ctx, "NVMe 1 TB", 10, 42, "active", C.ink, "left", 130);
  text(ctx, "PCIe 2.1 x1", 246, 42, "title", C.mid, "right");
  rule(ctx, 10, 246, 47, C.divider);
  const values = NVME_TESTS.map((t) => `${t.base} ${t.unit}`);
  drawBenchmarkRows(ctx, NVME_TESTS.map((t) => t.label), values, selected, doneMask);
  if (m.running) {
    gauge(ctx, 8, 119, 240, 5, clamp((now - m.startedAt) / NVME_DURATION, 0, 1));
  } else {
    const complete = NVME_TESTS.every((_, i) => (doneMask & (1 << i)) !== 0);
    text(ctx, complete ? "All tests complete / 1 TB demo" : "VIEW test / RUN start / EDIT clear", 128, 126, "title", C.dim, "center", 236);
  }
}

function drawAi(ctx: CanvasRenderingContext2D, m: LabAppState, now: number): void {
  breadcrumb(ctx, "< Bay > AI Accelerator");
  const targetIdx = flag(m, F_AI_TARGET) === 1 ? 1 : 0;
  const target = AI_TARGETS[targetIdx];
  const selected = clamp(Math.round(flag(m, F_AI_MODEL)), 0, AI_MODELS.length - 1);
  const doneMask = Math.round(flag(m, F_AI_DONE));
  text(ctx, target.name, 10, 42, "active", C.ink, "left", 130);
  text(ctx, `${target.tops} INT8`, 246, 42, "title", C.mid, "right");
  rule(ctx, 10, 246, 47, C.divider);
  const values = AI_MODELS.map((model) => `${Math.round(model.base * target.factor)} ${model.unit}`);
  drawBenchmarkRows(ctx, AI_MODELS.map((model) => model.label), values, selected, doneMask);
  if (m.running) {
    gauge(ctx, 8, 119, 240, 5, clamp((now - m.startedAt) / AI_DURATION, 0, 1));
  } else {
    text(ctx, "RK3576 6 TOPS / optional M.2 card", 128, 126, "title", C.dim, "center", 236);
  }
}

// ---------------------------------------------------------------------------
// Power bank / MCU mode
// ---------------------------------------------------------------------------

function drawPowerBank(ctx: CanvasRenderingContext2D, m: LabAppState): void {
  breadcrumb(ctx, "< Bay > Power Bank");
  const pdOn = flag(m, F_PD_OUT) === 1;
  text(ctx, "MCU MODE", 10, 43, "active", C.ink, "left", 120);
  text(ctx, "RP2350B", 246, 43, "title", C.mid, "right");
  gauge(ctx, 10, 52, 158, 11, 0.87);
  text(ctx, "87%", 246, 63, "active", C.ink, "right");
  rule(ctx, 10, 246, 71, C.divider);
  pairLine(ctx, "Battery", "24 Wh / 7,000 mAh", 84);
  pairLine(ctx, "USB-C1 PD", pdOn ? "out 36 W" : "output off", 97, C.mid, pdOn ? C.ink : C.mid);
  pairLine(ctx, "GPIO live", "M40 / M41 / 3.3 V", 110);
  pairLine(ctx, "CPU / Linux", "off / MCU only", 123);
}

// ---------------------------------------------------------------------------
// Draw dispatcher
// ---------------------------------------------------------------------------

function draw(ctx: CanvasRenderingContext2D, state: DemoState, _app: LabAppId, now: number): void {
  const m = labState(state, APP);
  if (m.page === 0) {
    drawList(ctx, state, m);
    return;
  }
  const idx = clamp(m.page - 1, 0, MODULE_COUNT - 1);
  if (!isAttached(m, idx)) {
    drawDetached(ctx, idx);
    return;
  }
  switch (idx) {
    case 0:
      draw5g(ctx, m);
      break;
    case 1:
      drawLora(ctx, state, m, now);
      break;
    case 2:
      drawGnss(ctx, m, now);
      break;
    case 3:
      drawSdr(ctx, m, now);
      break;
    case 4:
      drawCamera(ctx, state, m, now);
      break;
    case 5:
      drawWalkie(ctx, state, m, now);
      break;
    case 6:
      drawNvme(ctx, m, now);
      break;
    case 7:
      drawAi(ctx, m, now);
      break;
    default:
      drawPowerBank(ctx, m);
  }
}

// ---------------------------------------------------------------------------
// Input handling
// ---------------------------------------------------------------------------

function handleView(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  if (m.page === 0) return toggleAttach(state, now, clamp(m.cursor, 0, MODULE_COUNT - 1));
  const idx = m.page - 1;
  if (!isAttached(m, idx)) {
    const attach = update(state, { running: false }, { [idx]: 1 });
    return labToast(attach, `${MODULE_LIST[idx].name} attached`, now, 1000);
  }
  switch (idx) {
    case 0:
      return labToast(update(state, {}, { [F_SIM]: flag(m, F_SIM) === 1 ? 0 : 1 }), flag(m, F_SIM) === 1 ? "SIM: eSIM" : "SIM: Nano-SIM", now, 900);
    case 1: {
      const next = (Math.round(flag(m, F_LORA_PROTO)) + 1) % LORA_PROTOS.length;
      const lines = pushLine(m.lines, `[sys] ${LORA_PROTOS[next]} ready`);
      return labToast(update(state, { lines }, { [F_LORA_PROTO]: next }), LORA_PROTOS[next], now, 900);
    }
    case 2:
      return labToast(update(state, {}, { [F_GNSS_VIEW]: flag(m, F_GNSS_VIEW) ? 0 : 1 }), flag(m, F_GNSS_VIEW) ? "GNSS: skyplot" : "GNSS: satellite table", now, 800);
    case 3:
      return labModal(state, "SDR Module", [
        "Optional module / 24-1700 MHz",
        "~10 MHz bandwidth / RX only",
        "External SMA / metal enclosure",
        "Spec still open / prototype",
        "Built-in MT7921: BirriaSDR",
        "2.15-2.61 + 4.5-6.2 GHz RX",
        "Wi-Fi and BT off in SDR mode",
      ]);
    case 4: {
      const next = (Math.round(flag(m, F_CAM_FILTER)) + 1) % 3;
      const names = ["CLEAN", "BAYER", "LONG EXP"];
      return labToast(update(state, {}, { [F_CAM_FILTER]: next }), `Filter: ${names[next]}`, now, 850);
    }
    case 5: {
      const next = (Math.round(flag(m, F_WALK_CH)) + 1) % VHF_CHANNELS.length;
      const patched = update(state, { running: false }, { [F_WALK_CH]: next });
      return labToast(patched, `Channel ${VHF_CHANNELS[next].label}`, now, 850);
    }
    case 6: {
      if (m.running) return labToast(state, "Stop benchmark first", now, 800);
      const next = (Math.round(flag(m, F_NVME_TEST)) + 1) % NVME_TESTS.length;
      return labToast(update(state, {}, { [F_NVME_TEST]: next }), NVME_TESTS[next].label, now, 800);
    }
    case 7: {
      if (m.running) return labToast(state, "Stop benchmark first", now, 800);
      const next = (Math.round(flag(m, F_AI_MODEL)) + 1) % AI_MODELS.length;
      return labToast(update(state, {}, { [F_AI_MODEL]: next }), AI_MODELS[next].label, now, 800);
    }
    default: {
      const pd = flag(m, F_PD_OUT) === 1 ? 0 : 1;
      return labToast(update(state, {}, { [F_PD_OUT]: pd }), pd ? "PD output on" : "PD output off", now, 900);
    }
  }
}

function handleEdit(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  if (m.page === 0) return modalBayInfo(state);
  const idx = m.page - 1;
  if (!isAttached(m, idx)) return state;
  switch (idx) {
    case 0:
      return labModal(state, "RM520N-GL", [
        "M.2 Key-B / USB 3.1 + SIM/eSIM",
        "4x SMA antennas / sub-6 GHz only",
        `ANT0 ${flag(m, F_DATA) ? "-88" : "--"} / ANT1 ${flag(m, F_DATA) ? "-91" : "--"} dBm`,
        `ANT2 ${flag(m, F_DATA) ? "-90" : "--"} / ANT3 ${flag(m, F_DATA) ? "-93" : "--"} dBm`,
        "Firmware RM520NGL / ModemManager",
        "SIM switch needs modem reset",
      ]);
    case 1: {
      const lines = ["LOG CLEARED"];
      return labToast(update(state, { lines, value2: 0 }, {}), "Chat cleared", now, 800);
    }
    case 2:
      return labToast(state, "GNSS info is always live", now, 800);
    case 3: {
      const next = (Math.round(flag(m, F_SDR_PRESET)) + 1) % SDR_PRESETS.length;
      return labToast(update(state, {}, { [F_SDR_PRESET]: next, [F_SDR_OFFSET]: 0 }), SDR_PRESETS[next].name, now, 800);
    }
    case 4: {
      const zoom = flag(m, F_CAM_ZOOM) === 1 ? 0 : 1;
      return labToast(update(state, {}, { [F_CAM_ZOOM]: zoom }), zoom === 1 ? "Zoom 2x" : "Zoom 1x", now, 800);
    }
    case 5: {
      const sql = (clamp(Math.round(flag(m, F_WALK_SQ)), 1, 6) % 6) + 1;
      return labToast(update(state, {}, { [F_WALK_SQ]: sql }), `Squelch ${sql}/6`, now, 800);
    }
    case 6:
      if (m.running) return state;
      return labToast(update(state, { running: false }, { [F_NVME_DONE]: 0 }), "NVMe results cleared", now, 850);
    case 7: {
      const target = flag(m, F_AI_TARGET) === 1 ? 0 : 1;
      const patched = update(state, m.running ? { running: false } : {}, { [F_AI_TARGET]: target });
      return labToast(patched, target === 1 ? "Target: M.2 AI card" : "Target: RK3576 NPU", now, 950);
    }
    default:
      return labModal(state, "Power specs", [
        "Battery: 2-cell Li-ion 24 Wh",
        "approx. 7,000 mAh (provisional)",
        "USB-C1: PD in 60 W / out 36 W",
        "USB-C2 + USB-A: 15 W each",
        "GPIO rail: up to 25 W",
        "M.2 bay: up to 13 W",
      ]);
  }
}

function handleRun(state: DemoState, now: number): DemoState {
  const m = labState(state, APP);
  if (m.page === 0) return openDetail(state, now);
  const idx = m.page - 1;
  if (!isAttached(m, idx)) {
    const attach = update(state, { running: false }, { [idx]: 1 });
    return labToast(attach, `${MODULE_LIST[idx].name} attached`, now, 1000);
  }
  switch (idx) {
    case 0: {
      const data = flag(m, F_DATA) === 1 ? 0 : 1;
      return labToast(update(state, {}, { [F_DATA]: data }), data ? "Mobile data on" : "Mobile data off", now, 900);
    }
    case 1:
      return sendLora(state, now);
    case 2: {
      if (m.running) return labToast(state, "Already searching", now, 700);
      return labToast(update(state, { running: true, startedAt: now }), "Searching satellites...", now, 900);
    }
    case 3: {
      const scanning = !m.running;
      return labToast(
        update(state, { running: scanning, startedAt: now }),
        scanning ? "Band sweep on" : "Band sweep off",
        now,
        850,
      );
    }
    case 4:
      return capturePhoto(state, now);
    case 5:
      return toggleWalkieScan(state, now);
    case 6:
      return toggleBenchmark(state, now, "nvme");
    case 7:
      return toggleBenchmark(state, now, "ai");
    default: {
      const pd = flag(m, F_PD_OUT) === 1 ? 0 : 1;
      return labToast(update(state, {}, { [F_PD_OUT]: pd }), pd ? "PD output on" : "PD output off", now, 900);
    }
  }
}

export const modulesModule: LabModule = {
  ids: ["modules"],
  soft,
  onOpen(state, app) {
    const m = labState(state, app);
    const patch: Partial<LabAppState> = {};
    let changed = false;
    if (m.flags.length < FLAG_COUNT) {
      patch.flags = ensureFlags(m.flags);
      changed = true;
    }
    if (m.lines.length === 0) {
      patch.lines = [`MESH READY / ${LORA_PROTOS[clamp(Math.round(flag(m, F_LORA_PROTO)), 0, 2)]}`];
      changed = true;
    }
    return changed ? patchLab(state, app, patch) : state;
  },
  onSoft(state, app, slot, now) {
    const m = labState(state, app);
    if (m.page > 0) {
      const idx = m.page - 1;
      if (!isAttached(m, idx) && (slot === 1 || slot === 4)) {
        const attach = update(state, { running: false }, { [idx]: 1 });
        return labToast(attach, `${MODULE_LIST[idx].name} attached`, now, 1000);
      }
    }
    if (slot === 1) return handleView(state, now);
    if (slot === 3) return handleEdit(state, now);
    if (slot === 4) return handleRun(state, now);
    return null;
  },
  onPrimary(state, app, now) {
    const m = labState(state, app);
    if (m.page === 0) return openDetail(state, now);
    const idx = m.page - 1;
    if (!isAttached(m, idx)) {
      const attach = update(state, { running: false }, { [idx]: 1 });
      return labToast(attach, `${MODULE_LIST[idx].name} attached`, now, 1000);
    }
    switch (idx) {
      case 0: {
        const band = (Math.round(flag(m, F_5G_BAND)) + 1) % BANDS.length;
        return labToast(update(state, {}, { [F_5G_BAND]: band }), `Band ${BANDS[band].label}`, now, 800);
      }
      case 1:
        return sendLora(state, now);
      case 2:
        return handleView(state, now);
      case 3:
        return handleRun(state, now);
      case 4:
        return capturePhoto(state, now);
      case 5:
        return toggleWalkieScan(state, now);
      case 6:
        return toggleBenchmark(state, now, "nvme");
      case 7:
        return toggleBenchmark(state, now, "ai");
      default: {
        const pd = flag(m, F_PD_OUT) === 1 ? 0 : 1;
        return labToast(update(state, {}, { [F_PD_OUT]: pd }), pd ? "PD output on" : "PD output off", now, 900);
      }
    }
  },
  onVertical(state, app, delta, now) {
    const m = labState(state, app);
    if (m.page === 0) {
      const cursor = (clamp(m.cursor, 0, MODULE_COUNT - 1) + delta + MODULE_COUNT) % MODULE_COUNT;
      return patchLab(state, app, { cursor });
    }
    const idx = m.page - 1;
    if (!isAttached(m, idx)) return state;
    switch (idx) {
      case 1: {
        const chan = flag(m, F_LORA_CHAN) === 1 ? 0 : 1;
        return labToast(update(state, {}, { [F_LORA_CHAN]: chan }), `LoRa ${LORA_CHANNELS[chan].label}`, now, 850);
      }
      case 2: {
        const sat = (Math.round(flag(m, F_GNSS_SAT)) + delta + SATS.length) % SATS.length;
        return update(state, {}, { [F_GNSS_SAT]: sat });
      }
      case 3: {
        const preset = (Math.round(flag(m, F_SDR_PRESET)) + delta + SDR_PRESETS.length) % SDR_PRESETS.length;
        return labToast(update(state, {}, { [F_SDR_PRESET]: preset, [F_SDR_OFFSET]: 0 }), SDR_PRESETS[preset].name, now, 800);
      }
      case 4: {
        const zoom = flag(m, F_CAM_ZOOM) === 1 ? 0 : 1;
        return labToast(update(state, {}, { [F_CAM_ZOOM]: zoom }), zoom === 1 ? "Zoom 2x" : "Zoom 1x", now, 800);
      }
      case 5: {
        const ch = (clamp(Math.round(flag(m, F_WALK_CH)), 0, VHF_CHANNELS.length - 1) + delta + VHF_CHANNELS.length) % VHF_CHANNELS.length;
        const patched = update(state, { running: false }, { [F_WALK_CH]: ch });
        return labToast(patched, `Channel ${VHF_CHANNELS[ch].label}`, now, 800);
      }
      case 6: {
        if (m.running) return state;
        const test = (Math.round(flag(m, F_NVME_TEST)) + delta + NVME_TESTS.length) % NVME_TESTS.length;
        return update(state, {}, { [F_NVME_TEST]: test });
      }
      case 7: {
        if (m.running) return state;
        const model = (Math.round(flag(m, F_AI_MODEL)) + delta + AI_MODELS.length) % AI_MODELS.length;
        return update(state, {}, { [F_AI_MODEL]: model });
      }
      default:
        return state;
    }
  },
  onAdjust(state, app, dir, now) {
    const m = labState(state, app);
    if (m.page === 0) return state;
    const idx = m.page - 1;
    if (!isAttached(m, idx)) return state;
    switch (idx) {
      case 0: {
        const band = (clamp(Math.round(flag(m, F_5G_BAND)), 0, BANDS.length - 1) + dir + BANDS.length) % BANDS.length;
        return labToast(update(state, {}, { [F_5G_BAND]: band }), `Band ${BANDS[band].label}`, now, 750);
      }
      case 1: {
        if (m.value2 > now) return state;
        const msg = (clamp(Math.round(flag(m, F_LORA_MSG)), 0, LORA_MESSAGES.length - 1) + dir + LORA_MESSAGES.length) % LORA_MESSAGES.length;
        return labToast(update(state, {}, { [F_LORA_MSG]: msg }), LORA_MESSAGES[msg], now, 850);
      }
      case 2: {
        const sat = (Math.round(flag(m, F_GNSS_SAT)) + dir + SATS.length) % SATS.length;
        return update(state, {}, { [F_GNSS_SAT]: sat });
      }
      case 3: {
        const preset = sdrPreset(m);
        const step = preset.span / 20;
        const offset = clamp(flag(m, F_SDR_OFFSET) + dir * step, 24 - preset.mhz, 1700 - preset.mhz);
        return update(state, {}, { [F_SDR_OFFSET]: Math.round(offset * 1000) / 1000 });
      }
      case 4: {
        const ev = clamp(Math.round(flag(m, F_CAM_EV)) + dir, -2, 2);
        return labToast(update(state, {}, { [F_CAM_EV]: ev }), `EV ${ev >= 0 ? "+" : ""}${ev}`, now, 750);
      }
      case 5: {
        const sql = clamp(Math.round(flag(m, F_WALK_SQ)) + dir, 1, 6);
        return labToast(update(state, {}, { [F_WALK_SQ]: sql }), `Squelch ${sql}/6`, now, 750);
      }
      case 6: {
        if (m.running) return state;
        const test = (clamp(Math.round(flag(m, F_NVME_TEST)), 0, NVME_TESTS.length - 1) + dir + NVME_TESTS.length) % NVME_TESTS.length;
        return update(state, {}, { [F_NVME_TEST]: test });
      }
      case 7: {
        if (m.running) return state;
        const model = (clamp(Math.round(flag(m, F_AI_MODEL)), 0, AI_MODELS.length - 1) + dir + AI_MODELS.length) % AI_MODELS.length;
        return update(state, {}, { [F_AI_MODEL]: model });
      }
      default:
        return state;
    }
  },
  onBack(state, app) {
    const m = labState(state, app);
    if (m.page === 0) return null;
    return patchLab(state, app, { page: 0, running: false });
  },
  onTick(state, app, now) {
    const m = labState(state, app);
    if (m.page === 2) {
      if (m.value2 > 0 && now >= m.value2) {
        const proto = clamp(Math.round(flag(m, F_LORA_PROTO)), 0, LORA_REPLIES.length - 1);
        const msgIdx = clamp(Math.round(flag(m, F_LORA_MSG)), 0, LORA_MESSAGES.length - 1);
        const replies = LORA_REPLIES[proto];
        const reply = replies[msgIdx % replies.length];
        return update(state, { lines: pushLine(m.lines, reply), value2: 0 }, {});
      }
      return null;
    }
    if (m.page === 3 && m.running) {
      if (now >= m.startedAt + 1600) {
        return labToast(patchLab(state, app, { running: false }), "3D fix / 9 satellites", now, 1100);
      }
      return null;
    }
    if (m.page === 6 && m.running) {
      const ticks = Math.floor((now - m.startedAt) / 650);
      if (ticks <= 0) return null;
      const start = clamp(Math.round(flag(m, F_WALK_START)), 0, VHF_CHANNELS.length - 1);
      const channel = (start + ticks) % VHF_CHANNELS.length;
      if (channel === clamp(Math.round(flag(m, F_WALK_CH)), 0, VHF_CHANNELS.length - 1)) return null;
      if (isWalkieBusy(channel)) {
        const stopped = update(state, { running: false }, { [F_WALK_CH]: channel });
        return labToast(stopped, `Carrier / ${VHF_CHANNELS[channel].label}`, now, 1100);
      }
      return update(state, {}, { [F_WALK_CH]: channel });
    }
    if (m.page === 7 && m.running) {
      if (now >= m.startedAt + NVME_DURATION) {
        const testIdx = clamp(Math.round(flag(m, F_NVME_TEST)), 0, NVME_TESTS.length - 1);
        const test = NVME_TESTS[testIdx];
        const done = Math.round(flag(m, F_NVME_DONE)) | (1 << testIdx);
        const patched = update(state, { running: false }, { [F_NVME_DONE]: done });
        return labToast(patched, `${test.label} / ${test.base} ${test.unit}`, now, 1400);
      }
      return null;
    }
    if (m.page === 8 && m.running) {
      if (now >= m.startedAt + AI_DURATION) {
        const modelIdx = clamp(Math.round(flag(m, F_AI_MODEL)), 0, AI_MODELS.length - 1);
        const model = AI_MODELS[modelIdx];
        const targetIdx = flag(m, F_AI_TARGET) === 1 ? 1 : 0;
        const result = Math.round(model.base * AI_TARGETS[targetIdx].factor);
        const done = Math.round(flag(m, F_AI_DONE)) | (1 << modelIdx);
        const patched = update(state, { running: false }, { [F_AI_DONE]: done });
        return labToast(patched, `${model.label} / ${result} ${model.unit}`, now, 1400);
      }
      return null;
    }
    return null;
  },
  draw,
};
