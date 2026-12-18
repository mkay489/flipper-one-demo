import type { DemoState, LabAppId, LabAppState } from "../types";
import type { LabModule } from "./contract";
import { labModal, labState, labToast, patchLab } from "./contract";
import {
  C,
  PANEL_W,
  breadcrumb,
  clamp,
  elapsed,
  fill,
  fit,
  frameChamfer,
  g,
  gauge,
  menu,
  rule,
  selectedFrame,
  text,
  waveform,
} from "./kit";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function settingRow(
  ctx: CanvasRenderingContext2D,
  rowY: number,
  label: string,
  value: string,
  selected: boolean,
  width = 248,
): void {
  if (selected) selectedFrame(ctx, 4, rowY, width, 14);
  const font = selected ? ("active" as const) : ("title" as const);
  text(ctx, label, 10, rowY + 11, font, selected ? C.ink : C.mid);
  text(ctx, value, 4 + width - 6, rowY + 11, font, C.ink, "right");
}

function ledCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, on: boolean): void {
  if (on) {
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.strokeStyle = g(C.faint);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = g(on ? C.black : C.white);
  ctx.fill();
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
  if (on) fill(ctx, Math.round(cx - 2.5), Math.round(cy - 2.5), 2, 2, C.white);
}

function drawLedDot(ctx: CanvasRenderingContext2D, cx: number, cy: number, level: number): void {
  const lit = clamp(level, 0, 255);
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  if (lit <= 0) {
    ctx.fillStyle = g(C.white);
    ctx.fill();
    ctx.strokeStyle = g(C.mid);
    ctx.lineWidth = 1;
    ctx.stroke();
    return;
  }
  ctx.fillStyle = g(255 - Math.round(lit));
  ctx.fill();
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Thermals
// ---------------------------------------------------------------------------

interface ThermalSensor {
  name: string;
  base: number;
  amp: number;
  speed: number;
  phase: number;
  path: string;
  threshold: number;
}

const THERMAL_SENSORS: ThermalSensor[] = [
  { name: "SoC", base: 45.8, amp: 2.4, speed: 0.9, phase: 0.2, path: "thermal_zone0 · package-thermal", threshold: 85 },
  { name: "Big cores", base: 47.6, amp: 3.2, speed: 1.1, phase: 1.1, path: "thermal_zone1 · bigcore-thermal", threshold: 85 },
  { name: "Little cores", base: 43.2, amp: 2.0, speed: 0.8, phase: 2.3, path: "thermal_zone2 · littlecore-thermal", threshold: 80 },
  { name: "GPU", base: 44.1, amp: 2.7, speed: 1.3, phase: 0.7, path: "thermal_zone3 · gpu-thermal", threshold: 85 },
  { name: "NPU", base: 41.9, amp: 1.9, speed: 0.7, phase: 3.0, path: "thermal_zone4 · npu-thermal", threshold: 85 },
  { name: "DDR", base: 39.4, amp: 1.3, speed: 0.5, phase: 1.8, path: "thermal_zone5 · ddr-thermal", threshold: 80 },
  { name: "Battery", base: 31.2, amp: 1.0, speed: 0.35, phase: 0.4, path: "hwmon · bq28z620", threshold: 45 },
  { name: "Wi-Fi", base: 40.6, amp: 1.6, speed: 0.6, phase: 2.8, path: "hwmon · mt7921_phy0", threshold: 75 },
  { name: "Modem", base: 38.1, amp: 1.4, speed: 0.5, phase: 4.2, path: "hwmon · rm520n (M.2)", threshold: 75 },
];

function thermalTemp(sensor: ThermalSensor, t: number): number {
  const seconds = t / 1000;
  return (
    sensor.base +
    sensor.amp * Math.sin(seconds * sensor.speed + sensor.phase) +
    sensor.amp * 0.22 * Math.sin(seconds * sensor.speed * 2.7 + sensor.phase * 2)
  );
}

function drawThermals(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const t = s.running ? s.startedAt : now;
  const index = clamp(s.cursor, 0, THERMAL_SENSORS.length - 1);
  if (s.page === 0) {
    breadcrumb(ctx, "< Apps > Thermals");
    const rows = THERMAL_SENSORS.map((sensor) => ({
      label: sensor.name,
      status: `${thermalTemp(sensor, t).toFixed(1)} C`,
    }));
    menu(ctx, rows, index, { top: 30, visible: 5, rowHeight: 18 });
    text(ctx, s.running ? "FROZEN" : "9 zones · 1 Hz", 8, 126, "title", C.mid);
    return;
  }

  const sensor = THERMAL_SENSORS[index];
  const temp = thermalTemp(sensor, t);
  const min = sensor.base - sensor.amp * 1.22;
  const max = sensor.base + sensor.amp * 1.22;
  const throttled = temp >= sensor.threshold;
  breadcrumb(ctx, "< Apps > Thermals > Zone");
  text(ctx, sensor.name, 8, 43, "active", C.ink, "left", 140);
  text(ctx, `${temp.toFixed(1)} C`, 248, 43, "active", C.ink, "right");

  gauge(ctx, 8, 52, 240, 10, (temp - 20) / 80);
  [20, 40, 60, 80, 100].forEach((value) => {
    const x = 8 + ((value - 20) / 80) * 240;
    const align: CanvasTextAlign = value === 20 ? "left" : value === 100 ? "right" : "center";
    rule(ctx, x, x, 62, C.ink);
    ctx.fillStyle = g(C.ink);
    ctx.fillRect(Math.round(x), 62, 1, 3);
    text(ctx, String(value), x, 75, "title", C.mid, align);
  });

  text(
    ctx,
    `Throttle at ${sensor.threshold} C · ${throttled ? "THROTTLING" : "normal"}`,
    8,
    90,
    "title",
    C.ink,
    "left",
    240,
  );
  rule(ctx, 8, 248, 96, C.divider);
  text(ctx, sensor.path, 8, 109, "title", C.mid, "left", 240);
  text(
    ctx,
    `Cycle min ${min.toFixed(1)} / max ${max.toFixed(1)} C`,
    8,
    123,
    "title",
    C.dim,
    "left",
    240,
  );
}

// ---------------------------------------------------------------------------
// Disk Benchmark
// ---------------------------------------------------------------------------

interface DiskSpec {
  name: string;
  model: string;
  link: string;
  fs: string;
  free: string;
  results: [string, string, string, string];
}

const DISKS: DiskSpec[] = [
  {
    name: "UFS",
    model: "SKhynix BWU2A0516B064G",
    link: "UFS G3 x2",
    fs: "btrfs · handheldos",
    free: "34.2G of 59.1G",
    results: ["782 MB/s", "614 MB/s", "78k IOPS", "54k IOPS"],
  },
  {
    name: "microSD",
    model: "SN32G 32 GB",
    link: "UHS-I SDR104",
    fs: "exfat · SDCARD",
    free: "12.4G of 31.9G",
    results: ["92.4 MB/s", "41.8 MB/s", "6.8k IOPS", "2.1k IOPS"],
  },
  {
    name: "RAM",
    model: "LPDDR5 4 GB",
    link: "tmpfs /dev/shm",
    fs: "tmpfs",
    free: "2.0G of 2.0G",
    results: ["3.1 GB/s", "2.45 GB/s", "420k IOPS", "380k IOPS"],
  },
];

const DISK_TESTS = ["Seq Read", "Seq Write", "4K Read", "4K Write"];
const DISK_SIZES = ["256M", "512M", "1G"];
const DISK_PHASE_MS = 800;

function startDiskBench(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (s.running) return labToast(state, "Benchmark in progress", now, 900);
  const disk = DISKS[clamp(s.cursor, 0, DISKS.length - 1)];
  return labToast(
    patchLab(state, app, { running: true, step: 0, startedAt: now, lines: [], page: 0 }),
    `Benchmarking ${disk.name}`,
    now,
    1000,
  );
}

function stopDiskBench(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (!s.running) return state;
  return labToast(patchLab(state, app, { running: false }), "Benchmark stopped", now, 900);
}

function tickDiskBench(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (!s.running) return state;
  const disk = DISKS[clamp(s.cursor, 0, DISKS.length - 1)];
  const phase = Math.min(4, Math.floor((now - s.startedAt) / DISK_PHASE_MS));
  if (phase <= s.step) return state;

  let step = s.step;
  let lines = s.lines;
  while (step < phase && step < 4) {
    lines = [...lines, `${DISK_TESTS[step]}: ${disk.results[step]}`];
    step += 1;
  }
  if (step >= 4) {
    lines = [...lines, `Done · ${disk.name} ${DISK_SIZES[clamp(s.mode, 0, DISK_SIZES.length - 1)]}`];
    return labToast(
      patchLab(state, app, { step, lines, running: false }),
      `Benchmark complete · ${disk.name}`,
      now,
      1500,
    );
  }
  return patchLab(state, app, { step, lines });
}

function drawDiskBench(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const disk = DISKS[clamp(s.cursor, 0, DISKS.length - 1)];
  const size = DISK_SIZES[clamp(s.mode, 0, DISK_SIZES.length - 1)];

  if (s.page === 1) {
    breadcrumb(ctx, "< Apps > Disk Benchmark > Results");
    const lines = s.lines.slice(-5);
    if (lines.length === 0) {
      text(ctx, "No results yet", 128, 62, "title", C.mid, "center");
      text(ctx, "RUN a benchmark to fill history", 128, 78, "title", C.dim, "center");
    } else {
      lines.forEach((line, i) => {
        const last = i === lines.length - 1;
        text(ctx, fit(ctx, line, last ? "active" : "title", 236), 8, 46 + i * 15, last ? "active" : "title", C.ink);
      });
    }
    if (s.running) {
      gauge(ctx, 8, 121, 240, 5, clamp((now - s.startedAt) / (DISK_PHASE_MS * 4), 0, 1));
    } else {
      text(ctx, `${disk.name} · ${size}`, 8, 126, "title", C.mid);
    }
    return;
  }

  const activePhase = s.running
    ? clamp(Math.floor((now - s.startedAt) / DISK_PHASE_MS), 0, 3)
    : -1;
  const overall = s.running ? clamp((now - s.startedAt) / (DISK_PHASE_MS * 4), 0, 1) : s.step >= 4 ? 1 : 0;

  breadcrumb(ctx, "< Apps > Disk Benchmark");
  text(ctx, `< ${disk.name} >`, 8, 42, "active", C.ink);
  text(ctx, `Size ${size}`, 248, 42, "title", C.mid, "right");
  text(ctx, `${disk.model} · ${disk.link}`, 8, 54, "title", C.mid, "left", 240);
  rule(ctx, 8, 248, 59, C.divider);

  for (let i = 0; i < 4; i += 1) {
    const y = 74 + i * 14;
    const done = i < s.step;
    const active = i === activePhase && s.running;
    let value = "-";
    if (done) value = disk.results[i];
    else if (active) {
      const fraction = clamp(((now - s.startedAt) - i * DISK_PHASE_MS) / DISK_PHASE_MS, 0, 1);
      value = `${Math.round(fraction * 100)}%`;
    }
    text(ctx, DISK_TESTS[i], 10, y, active ? "active" : "title", C.ink);
    text(
      ctx,
      value,
      246,
      y,
      active ? "active" : "title",
      done || active ? C.ink : C.dim,
      "right",
    );
  }

  if (s.running) {
    gauge(ctx, 8, 120, 240, 6, overall);
  } else if (s.step >= 4) {
    text(ctx, `Done · ${disk.name} ${size} · ${disk.fs}`, 128, 126, "title", C.mid, "center", 240);
  } else {
    text(ctx, `Ready · ${disk.free} free`, 128, 126, "title", C.mid, "center", 240);
  }
}

// ---------------------------------------------------------------------------
// Dither Test
// ---------------------------------------------------------------------------

const DITHER_PATTERNS = ["Smooth ramp", "Bayer 4x4", "Dither 2x2", "Checker 1px", "Diagonal"];
const DITHER_H = 114;
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const BAYER2 = [
  [0, 2],
  [3, 1],
];
const ditherCache = new Map<string, HTMLCanvasElement>();

function ditherPattern(mode: number, invert: boolean): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const key = `${mode}:${invert ? 1 : 0}`;
  const cached = ditherCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = PANEL_W;
  canvas.height = DITHER_H;
  const c = canvas.getContext("2d");
  if (!c) return null;
  const image = c.createImageData(PANEL_W, DITHER_H);
  const data = image.data;

  for (let y = 0; y < DITHER_H; y += 1) {
    for (let x = 0; x < PANEL_W; x += 1) {
      const ramp = (x / (PANEL_W - 1)) * 255;
      let value = ramp;
      if (mode === 1) {
        const threshold = ((BAYER4[y & 3][x & 3] + 0.5) / 16) * 255;
        value = ramp > threshold ? 255 : 0;
      } else if (mode === 2) {
        const threshold = ((BAYER2[y & 1][x & 1] + 0.5) / 4) * 255;
        value = ramp > threshold ? 255 : 0;
      } else if (mode === 3) {
        value = ((x + y) & 1) === 0 ? 255 : 0;
      } else if (mode === 4) {
        value = (x + y) % 8 < 4 ? 255 : 0;
      }
      if (invert) value = 255 - value;
      const p = (y * PANEL_W + x) * 4;
      data[p] = value;
      data[p + 1] = value;
      data[p + 2] = value;
      data[p + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  ditherCache.set(key, canvas);
  return canvas;
}

function drawDither(ctx: CanvasRenderingContext2D, s: LabAppState): void {
  const mode = clamp(s.mode, 0, DITHER_PATTERNS.length - 1);
  const invert = (s.flags[0] ?? 0) === 1;
  const pattern = ditherPattern(mode, invert);
  if (pattern) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pattern, 0, 14);
  } else {
    for (let x = 0; x < PANEL_W; x += 4) {
      const v = invert ? 255 - Math.round((x / PANEL_W) * 255) : Math.round((x / PANEL_W) * 255);
      fill(ctx, x, 14, 4, DITHER_H, v);
    }
  }
  fill(ctx, 0, 112, PANEL_W, 16, C.black);
  text(ctx, `${DITHER_PATTERNS[mode]}${invert ? " / INV" : ""}`, 8, 124, "title", 255, "left", 190);
  text(ctx, `${mode + 1}/${DITHER_PATTERNS.length}`, 248, 124, "title", 255, "right");
}

// ---------------------------------------------------------------------------
// Tone Lab
// ---------------------------------------------------------------------------

const TONE_SHAPES = ["Sine", "Square", "Saw", "Noise"];
const TONE_WAVES = ["sine", "square", "saw", "noise"] as const;

function cycleToneShape(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState {
  const s = labState(state, app);
  const mode = (s.mode + delta + TONE_SHAPES.length) % TONE_SHAPES.length;
  return patchLab(state, app, { mode });
}

function toggleTone(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (s.running) return patchLab(state, app, { running: false });
  return patchLab(state, app, { running: true, startedAt: now });
}

function drawTonelab(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const shape = clamp(s.mode, 0, TONE_SHAPES.length - 1);
  const freq = clamp(s.value, 100, 8000);
  const amp = clamp(s.value2, 0, 100) / 100;
  const t = Math.max(0, now - s.startedAt) / 1000;
  const phase = s.running ? t * clamp(freq / 400, 0.5, 6) : 0;
  const cycles = clamp(freq / 500, 1, 8);

  breadcrumb(ctx, "< Apps > Tone Lab");

  frameChamfer(ctx, 6, 30, 116, 40, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.black);
  waveform(ctx, 10, 33, 108, 34, phase, cycles, Math.max(0.04, amp * 0.9), TONE_WAVES[shape]);

  frameChamfer(ctx, 130, 30, 120, 40, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.black);
  const bars = 22;
  const peakIdx = clamp(Math.round((freq / 8000) * 14) + 2, 2, 17);
  for (let i = 0; i < bars; i += 1) {
    let level = 0;
    if (s.running && amp > 0) {
      const d = i - peakIdx;
      const fundamental = Math.exp(-(d * d) / 3.2);
      if (shape === 0) level = fundamental;
      else if (shape === 1) {
        level =
          fundamental +
          (d >= 5 ? 0.4 * Math.exp(-Math.pow(d - 7, 2) / 1.6) : 0) +
          (d >= 9 ? 0.24 * Math.exp(-Math.pow(d - 10, 2) / 1.4) : 0);
      } else if (shape === 2) level = fundamental * 0.7 + (d > 0 ? 0.6 * Math.exp(-d / 4) : 0);
      else {
        level = 0.36 + 0.42 * Math.abs(Math.sin(i * 1.31 + now / 110)) + 0.16 * Math.abs(Math.sin(i * 2.7 - now / 170));
      }
      level = clamp(level * amp * (0.9 + 0.1 * Math.sin(now / 120 + i * 2.1)), 0, 1);
    }
    const h = Math.round(level * 29);
    if (h > 0) fill(ctx, 136 + i * 5, 67 - h, 3, h, C.black);
  }
  fill(ctx, 204, 31, 44, 13, C.black);
  text(ctx, s.running ? "PLAY" : "STOP", 226, 41, "title", 255, "center", 38);

  settingRow(ctx, 78, "Waveform", `< ${TONE_SHAPES[shape]} >`, s.cursor === 0);
  settingRow(ctx, 92, "Frequency", `< ${freq} Hz >`, s.cursor === 1);
  settingRow(ctx, 106, "Amplitude", `< ${clamp(s.value2, 0, 100)}% >`, s.cursor === 2);
}

// ---------------------------------------------------------------------------
// NAU8822 Bring-up
// ---------------------------------------------------------------------------

const NAU_STEPS: Array<{ at: number; line: string }> = [
  { at: 450, line: "i2ctransfer -y 6 w1@0x1a 0x7e r2 -> -6" },
  { at: 900, line: "retry ID read -> 0x00a (NAU8822)" },
  { at: 1400, line: "bind 6-001a -> driver probe ok" },
  { at: 1900, line: "ALSA card 0: nau8822 ready" },
  { at: 2350, line: "NAU8822 is up" },
];
const NAU_OUTPUTS = ["Headphones", "Line out"];

function startNau(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (s.running) return labToast(state, "Bring-up in progress", now, 900);
  if ((s.flags[0] ?? 0) === 1) return labToast(state, "NAU8822 already up", now, 1100);
  return labToast(
    patchLab(state, app, {
      running: true,
      step: 0,
      startedAt: now,
      lines: ["Probe 6-001a on i2c-6"],
    }),
    "Probing 6-001a",
    now,
    900,
  );
}

function toggleNauOutput(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  const mode = s.mode === 0 ? 1 : 0;
  return labToast(patchLab(state, app, { mode }), `Output: ${NAU_OUTPUTS[mode]}`, now, 900);
}

function tickNau(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (!s.running) return state;
  const t = now - s.startedAt;
  let count = 0;
  while (count < NAU_STEPS.length && NAU_STEPS[count].at <= t) count += 1;
  if (count <= s.step) return state;

  const lines = [...s.lines];
  for (let i = s.step; i < count; i += 1) lines.push(NAU_STEPS[i].line);
  if (count >= NAU_STEPS.length) {
    const flags = [...s.flags];
    while (flags.length < 1) flags.push(0);
    flags[0] = 1;
    return labToast(
      patchLab(state, app, { step: count, lines, running: false, flags }),
      "NAU8822 is up",
      now,
      1500,
    );
  }
  return patchLab(state, app, { step: count, lines });
}

function drawNau(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const up = (s.flags[0] ?? 0) === 1;
  const output = NAU_OUTPUTS[clamp(s.mode, 0, NAU_OUTPUTS.length - 1)];

  if (s.page === 1) {
    breadcrumb(ctx, "< Apps > NAU8822 > Log");
    const lines = s.lines.slice(-6);
    if (lines.length === 0) {
      text(ctx, "No probe log yet", 128, 62, "title", C.mid, "center");
      text(ctx, "RUN starts a bring-up", 128, 78, "title", C.dim, "center");
      text(ctx, "i2c-6 · 0x1a · chip id 0x00a", 128, 100, "title", C.mid, "center");
    } else {
      lines.forEach((line, i) => {
        text(ctx, fit(ctx, line, "title", 240), 8, 41 + i * 13, "title", line.includes("-> -6") ? C.mid : C.ink);
      });
    }
    text(ctx, "bind 6-001a · up to 3 attempts", 8, 125, "title", C.dim, "left", 240);
    return;
  }

  breadcrumb(ctx, "< Apps > NAU8822 Bring-up");
  text(ctx, "NAU8822 codec", 8, 42, "title", C.mid);
  text(ctx, up ? "UP" : s.running ? "PROBING" : "MISSING", 248, 42, "active", C.ink, "right");
  rule(ctx, 8, 248, 48, C.divider);

  const lines =
    s.lines.length > 0
      ? s.lines.slice(-4)
      : [
          "Press RUN to probe the codec.",
          "First I2C access may be refused.",
          "Driver: nau8822 on i2c-6 (0x1a).",
          "3 bind attempts, then power cycle.",
        ];
  lines.forEach((line, i) => {
    text(
      ctx,
      fit(ctx, line, "title", 240),
      8,
      61 + i * 13,
      "title",
      s.lines.length === 0 ? C.mid : line.includes("-> -6") ? C.mid : C.ink,
    );
  });

  text(ctx, `OUT ${output} · 48 kHz · 16-bit`, 8, 113, "title", C.mid, "left", 240);
  if (s.running) {
    gauge(ctx, 8, 120, 240, 6, clamp((now - s.startedAt) / NAU_STEPS[NAU_STEPS.length - 1].at, 0, 1));
  } else {
    text(ctx, up ? "ALSA card 0 ready" : "Card missing · press RUN", 8, 126, "title", up ? C.ink : C.dim);
  }
}

// ---------------------------------------------------------------------------
// Breathing LED
// ---------------------------------------------------------------------------

const BREATH_CURVES = ["Linear", "Sine", "Exp", "Breath"];
const BREATH_PERIODS = [2, 3, 5, 7, 10];

function breathShape(mode: number, phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  if (mode === 0) return 1 - Math.abs(2 * p - 1);
  if (mode === 1) return (1 - Math.cos(2 * Math.PI * p)) / 2;
  if (mode === 2) {
    const raised = Math.exp(Math.sin(2 * Math.PI * p - Math.PI / 2));
    return (raised - 1 / Math.E) / (Math.E - 1 / Math.E);
  }
  const mu = 0.3;
  const sigIn = 0.1;
  const sigOut = 0.17;
  const sigma = p < mu ? sigIn : sigOut;
  const edge = (p < mu ? mu : 1 - mu) / sigma;
  const floor = Math.exp((-edge * edge) / 2);
  const x = (p - mu) / sigma;
  return clamp((Math.exp((-x * x) / 2) - floor) / (1 - floor), 0, 1);
}

function lightnessToDuty(lightness: number): number {
  const l = clamp(lightness, 0, 1);
  const star = 100 * l;
  return star <= 8 ? star / 903.3 : Math.pow((star + 16) / 116, 3);
}

function cycleBreathCurve(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState {
  const s = labState(state, app);
  return patchLab(state, app, { mode: (s.mode + delta + BREATH_CURVES.length) % BREATH_CURVES.length });
}

function cycleBreathPeriod(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  const current = clamp(s.value, 1, 15);
  let index = BREATH_PERIODS.findIndex((period) => Math.abs(period - current) < 0.01);
  if (index < 0) {
    index = BREATH_PERIODS.findIndex((period) => period > current);
    if (index < 0) index = 0;
  } else {
    index = (index + 1) % BREATH_PERIODS.length;
  }
  return patchLab(state, app, {
    value: BREATH_PERIODS[index],
    startedAt: s.running ? now : s.startedAt,
  });
}

function toggleBreath(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (s.running) return patchLab(state, app, { running: false });
  return patchLab(state, app, { running: true, startedAt: now });
}

function drawBreathled(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const curve = clamp(s.mode, 0, BREATH_CURVES.length - 1);
  const period = clamp(s.value, 1, 15);
  const peak = clamp(s.value2, 10, 100) / 100;
  const elapsedSeconds = Math.max(0, now - s.startedAt) / 1000;
  const phase = s.running ? (elapsedSeconds / period) % 1 : 0;
  const level = s.running ? breathShape(curve, phase) * peak : 0;
  const duty = lightnessToDuty(level);
  const pwm = Math.round(duty * 255);

  breadcrumb(ctx, "< Apps > Breathing LED");

  const cx = 42;
  const cy = 52;
  if (s.running && duty > 0.2) {
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const inner = 21;
      const outer = 23 + duty * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      ctx.strokeStyle = g(255 - Math.round(duty * 150));
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  ctx.fillStyle = g(C.black);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fillStyle = g(s.running ? Math.round(255 - duty * 255) : C.white);
  ctx.fill();
  ctx.strokeStyle = g(C.mid);
  ctx.lineWidth = 1;
  ctx.stroke();
  if (s.running && duty > 0.25) fill(ctx, cx - 5, cy - 6, 4, 3, C.white);
  text(ctx, "PWR LED", cx, 79, "title", C.mid, "center");

  frameChamfer(ctx, 88, 31, 160, 36, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.black);
  ctx.beginPath();
  for (let i = 0; i <= 80; i += 1) {
    const u = i / 80;
    const px = 92 + u * 152;
    const py = 64 - breathShape(curve, u) * peak * 29;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
  if (s.running) {
    const mx = 92 + phase * 152;
    ctx.fillStyle = g(C.mid);
    ctx.fillRect(Math.round(mx), 34, 1, 30);
    const my = 64 - breathShape(curve, phase) * peak * 29;
    fill(ctx, Math.round(mx) - 1, Math.round(my) - 1, 3, 3, C.black);
  }
  text(ctx, `DUTY ${Math.round(duty * 100)}% / PWM ${pwm}`, 88, 79, "title", C.ink, "left", 160);

  settingRow(ctx, 82, "Curve", `< ${BREATH_CURVES[curve]} >`, s.cursor === 0);
  settingRow(ctx, 96, "Period", `< ${period.toFixed(1)} s >`, s.cursor === 1);
  settingRow(ctx, 110, "Peak", `< ${clamp(s.value2, 10, 100)}% >`, s.cursor === 2);
}

// ---------------------------------------------------------------------------
// ETH LED
// ---------------------------------------------------------------------------

const ETH_PORTS = [
  { name: "ETH0", ip: "192.168.1.110", speed: "1 Gb/s full" },
  { name: "ETH1", ip: "192.168.10.2", speed: "1 Gb/s full" },
];
const ETH_MODES = ["Link", "Activity", "Off"];

function ethLinked(s: LabAppState, port: number): boolean {
  const fallback = port === 0 ? 1 : 0;
  return (s.flags[port] ?? fallback) === 1;
}

function ethActivityOn(now: number, port: number, running: boolean): boolean {
  if (!running) return false;
  const t = now / 1000;
  return Math.sin(t * 11.3 + port * 2.1) + Math.sin(t * 5.7 + port * 1.3) > 0.15;
}

function toggleEthLink(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  const port = clamp(s.cursor, 0, 1);
  const flags = [ethLinked(s, 0) ? 1 : 0, ethLinked(s, 1) ? 1 : 0];
  flags[port] = flags[port] === 1 ? 0 : 1;
  return labToast(
    patchLab(state, app, { flags }),
    `${ETH_PORTS[port].name} link ${flags[port] === 1 ? "up" : "down"}`,
    now,
    900,
  );
}

function drawEthled(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const mode = clamp(s.mode, 0, ETH_MODES.length - 1);
  const selected = clamp(s.cursor, 0, 1);
  breadcrumb(ctx, "< Apps > ETH LED");
  text(ctx, `Mode: ${ETH_MODES[mode]}`, 8, 42, "title", C.ink);
  text(ctx, s.running ? "Auto: on" : "Auto: off", 248, 42, "title", C.mid, "right");

  for (let port = 0; port < ETH_PORTS.length; port += 1) {
    const y = port === 0 ? 47 : 88;
    const info = ETH_PORTS[port];
    const isSelected = selected === port;
    if (isSelected) selectedFrame(ctx, 4, y, 248, 36);
    else frameChamfer(ctx, 4, y, 248, 36, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.black);

    const linked = ethLinked(s, port);
    text(ctx, info.name, 12, y + 14, "active", C.ink);
    text(ctx, linked ? `Up ${info.ip}` : "No cable", 12, y + 29, "title", linked ? C.ink : C.dim, "left", 132);

    let linkOn = false;
    let actOn = false;
    if (mode === 0) linkOn = linked;
    else if (mode === 1) {
      linkOn = linked;
      actOn = linked && ethActivityOn(now, port, s.running);
    }
    ledCircle(ctx, 188, y + 11, linkOn);
    ledCircle(ctx, 226, y + 11, actOn);
    text(ctx, "LNK", 188, y + 32, "title", C.mid, "center");
    text(ctx, "ACT", 226, y + 32, "title", C.mid, "center");
  }
}

// ---------------------------------------------------------------------------
// Network LEDs
// ---------------------------------------------------------------------------

const NET_LED_ROWS = [
  { name: "Power LED", pin: "PWM0 (amber)" },
  { name: "ETH 0", pin: "RGB ch0 (lime)" },
  { name: "ETH 1", pin: "RGB ch1 (cyan)" },
  { name: "Wi-Fi", pin: "RGB ch2 (lime)" },
  { name: "Link", pin: "RGB ch3 (amber)" },
];
const NET_PATTERNS = ["Walk", "Breath", "Blink", "Chase"];
const NET_KERNEL_LEVELS = [235, 170, 0, 130, 110];
const NET_WALK_COLORS = ["Red", "Green", "Blue", "White"];

function netPatternLevel(s: LabAppState, index: number, now: number): number {
  if (!s.running) return NET_KERNEL_LEVELS[index];
  const seconds = Math.max(0, now - s.startedAt) / 1000;
  switch (s.mode) {
    case 0: {
      const step = Math.floor(seconds / 0.45) % NET_LED_ROWS.length;
      return index === step ? 255 : 28;
    }
    case 1: {
      const phase = (seconds / 2.4) % 1;
      const level = (1 - Math.cos(2 * Math.PI * phase)) / 2;
      return Math.round(30 + level * 225);
    }
    case 2:
      return Math.floor(seconds / 0.4) % 2 === 0 ? 255 : 22;
    default: {
      const group = Math.floor(seconds / 0.3) % 2;
      return index % 2 === group ? 255 : 26;
    }
  }
}

function netWalkColor(s: LabAppState, now: number): string {
  if (!s.running || s.mode !== 0) return "";
  const seconds = Math.max(0, now - s.startedAt) / 1000;
  return NET_WALK_COLORS[Math.floor(seconds / (0.45 * NET_LED_ROWS.length)) % NET_WALK_COLORS.length];
}

function cycleNetPattern(state: DemoState, app: LabAppId, now: number, delta: -1 | 1): DemoState {
  const s = labState(state, app);
  const mode = (s.mode + delta + NET_PATTERNS.length) % NET_PATTERNS.length;
  return patchLab(state, app, { mode, startedAt: s.running ? now : s.startedAt });
}

function toggleNetRun(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (s.running) return patchLab(state, app, { running: false });
  return patchLab(state, app, { running: true, startedAt: now });
}

function drawNetleds(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const mode = clamp(s.mode, 0, NET_PATTERNS.length - 1);
  const cursor = clamp(s.cursor, 0, NET_LED_ROWS.length - 1);
  breadcrumb(ctx, "< Apps > Network LEDs");
  text(ctx, `< ${NET_PATTERNS[mode]} >`, 8, 41, "active", C.ink);
  const color = netWalkColor(s, now);
  text(ctx, s.running ? (color ? `RUN ${color}` : "RUN") : "RESTORED", 248, 41, "title", s.running ? C.ink : C.mid, "right");

  for (let i = 0; i < NET_LED_ROWS.length; i += 1) {
    const rowY = 48 + i * 14;
    if (i < NET_LED_ROWS.length - 1) rule(ctx, 8, 248, rowY + 13, C.rule);
    const selected = i === cursor;
    if (selected) selectedFrame(ctx, 4, rowY - 1, 244, 14);
    drawLedDot(ctx, 15, rowY + 6, netPatternLevel(s, i, now));
    const font = selected ? "active" : "row";
    text(ctx, NET_LED_ROWS[i].name, 27, rowY + 11, font, C.ink);
    text(ctx, fit(ctx, NET_LED_ROWS[i].pin, "title", 124), 246, rowY + 11, "title", selected ? C.ink : C.mid, "right");
  }
  text(ctx, "i2c 0x69 / RGB565 / 50 Hz", 8, 126, "title", C.dim);
}

// ---------------------------------------------------------------------------
// Ethernet Tester
// ---------------------------------------------------------------------------

interface CablePortSpec {
  name: string;
  results: number[];
  length: string;
  verdict: string;
  speed: string;
  pairs: string;
  remote: string;
  wiring: string;
}

const CABLE_PORTS: CablePortSpec[] = [
  {
    name: "ETH0",
    results: [1, 1, 1, 1, 1, 1, 1, 1],
    length: "3.2 m",
    verdict: "PASS",
    speed: "1000BASE-T full",
    pairs: "A-D pass",
    remote: "MDI-X auto",
    wiring: "T568B straight",
  },
  {
    name: "ETH1",
    results: [1, 1, 2, 1, 1, 2, 3, 3],
    length: "1.8 m",
    verdict: "FAULT",
    speed: "not negotiable",
    pairs: "B open, D short",
    remote: "open at 1.8 m",
    wiring: "T568B (fault)",
  },
];
const PIN_STATES = ["-", "PASS", "OPEN", "SHORT"];

function cableFlags(s: LabAppState): number[] {
  return s.flags.length >= 18 ? [...s.flags] : [...s.flags, ...new Array(18 - s.flags.length).fill(0)];
}

function cableDone(s: LabAppState, port: number): boolean {
  return (s.flags[16 + port] ?? 0) === 1;
}

function cablePin(s: LabAppState, port: number, pin: number): number {
  return clamp(s.flags[port * 8 + pin] ?? 0, 0, 3);
}

function startCableTest(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (s.running) return state;
  const port = clamp(s.mode, 0, CABLE_PORTS.length - 1);
  const flags = cableFlags(s);
  for (let i = 0; i < 8; i += 1) flags[port * 8 + i] = 0;
  flags[16 + port] = 0;
  return labToast(
    patchLab(state, app, { flags, running: true, step: 0, startedAt: now, lines: [] }),
    `Testing ${CABLE_PORTS[port].name}`,
    now,
    900,
  );
}

function stopCableTest(state: DemoState, app: LabAppId, now: number, quiet = false): DemoState {
  const s = labState(state, app);
  if (!s.running) return state;
  const port = clamp(s.mode, 0, CABLE_PORTS.length - 1);
  const flags = cableFlags(s);
  for (let i = 0; i < 8; i += 1) flags[port * 8 + i] = 0;
  flags[16 + port] = 0;
  const next = patchLab(state, app, { flags, running: false, step: 0 });
  return quiet ? next : labToast(next, "Test stopped", now, 900);
}

function tickCableTest(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (!s.running) return state;
  const port = clamp(s.mode, 0, CABLE_PORTS.length - 1);
  const spec = CABLE_PORTS[port];
  const flags = cableFlags(s);
  const t = now - s.startedAt;
  let step = s.step;

  if (step < 1 && t >= 800) {
    for (let i = 0; i < 4; i += 1) flags[port * 8 + i] = spec.results[i];
    step = 1;
  }
  if (step < 2 && t >= 1600) {
    for (let i = 4; i < 8; i += 1) flags[port * 8 + i] = spec.results[i];
    step = 2;
  }
  if (t >= 2500) {
    for (let i = 0; i < 8; i += 1) flags[port * 8 + i] = spec.results[i];
    flags[16 + port] = 1;
    return labToast(
      patchLab(state, app, { flags, running: false, step: 3, lines: [`${spec.name}: ${spec.verdict} / ${spec.length}`] }),
      `${spec.name}: ${spec.verdict} / ${spec.length}`,
      now,
      1500,
    );
  }
  if (step !== s.step) return patchLab(state, app, { flags, step });
  return state;
}

function cableReport(state: DemoState, app: LabAppId): DemoState {
  const s = labState(state, app);
  const port = clamp(s.mode, 0, CABLE_PORTS.length - 1);
  const spec = CABLE_PORTS[port];
  if (!cableDone(s, port)) {
    return labModal(state, `${spec.name} cable report`, [
      "No result yet.",
      "Press RUN to test the cable.",
      "RTL8211F RTCT / 8P8C",
    ]);
  }
  return labModal(state, `${spec.name} cable report`, [
    `Verdict: ${spec.verdict}`,
    `Link: ${spec.speed}`,
    `Length: ${spec.length}`,
    `Pairs: ${spec.pairs}`,
    `Remote: ${spec.remote}`,
    `Wiring: ${spec.wiring}`,
  ]);
}

function drawEthtester(ctx: CanvasRenderingContext2D, s: LabAppState, now: number): void {
  const port = clamp(s.mode, 0, CABLE_PORTS.length - 1);
  const spec = CABLE_PORTS[port];
  const done = cableDone(s, port);
  const selectedPin = clamp(s.cursor, 0, 7);

  breadcrumb(ctx, "< Apps > Ethernet Tester");
  text(ctx, spec.name, 8, 42, "active", C.ink);
  const status = s.running ? `Testing ${elapsed(now, s.startedAt)}` : done ? `${spec.verdict} / ${spec.length}` : "Not tested";
  text(ctx, status, 248, 42, "title", done || s.running ? C.ink : C.mid, "right", 170);
  rule(ctx, 8, 248, 48, C.divider);

  for (let pin = 0; pin < 8; pin += 1) {
    const col = pin % 4;
    const row = Math.floor(pin / 4);
    const x = 4 + col * 62;
    const y = 52 + row * 26;
    const w = 59;
    const h = 24;
    const code = cablePin(s, port, pin);
    const selected = pin === selectedPin;
    if (selected) selectedFrame(ctx, x, y, w, h);
    else frameChamfer(ctx, x, y, w, h, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.black);
    const label = `${pin + 1} ${PIN_STATES[code]}`;
    const font = selected ? "active" : "row";
    text(ctx, fit(ctx, label, font, w - 6), x + w / 2, y + 16, font, C.ink, "center");
  }

  if (s.running) {
    gauge(ctx, 8, 119, 240, 6, clamp((now - s.startedAt) / 2500, 0, 1));
    return;
  }
  if (done) {
    text(ctx, `Remote: ${spec.remote}`, 8, 113, "title", C.mid, "left", 190);
    text(ctx, spec.length, 248, 113, "title", C.ink, "right");
    const pairs = port === 0 ? "Pairs A-D PASS / 1000BASE-T" : "Pair B OPEN / Pair D SHORT";
    text(ctx, fit(ctx, pairs, "title", 240), 8, 125, "title", C.ink, "left", 240);
  } else {
    text(ctx, "RUN tests all 8 pins", 128, 113, "title", C.mid, "center");
    text(ctx, "RTL8211F RTCT / T568B", 128, 125, "title", C.dim, "center");
  }
}

function tickDither(state: DemoState, app: LabAppId, now: number): DemoState {
  const s = labState(state, app);
  if (!s.running) return state;
  if (now - s.startedAt < 2200) return state;
  return patchLab(state, app, {
    mode: (s.mode + 1) % DITHER_PATTERNS.length,
    startedAt: now,
  });
}

function thermalsBack(state: DemoState, app: LabAppId): DemoState | null {
  const s = labState(state, app);
  return s.page !== 0 ? patchLab(state, app, { page: 0 }) : null;
}

function shortThermalPath(sensor: ThermalSensor): string {
  const parts = sensor.path.split(" · ");
  return parts.length > 1 ? parts[parts.length - 1] : sensor.path;
}

export const systemModule: LabModule = {
  ids: [
    "thermals",
    "diskbench",
    "dither",
    "tonelab",
    "nau8822",
    "breathled",
    "ethled",
    "netleds",
    "ethtester",
  ],

  soft(state, app) {
    const s = labState(state, app);
    switch (app) {
      case "thermals":
        return ["Close", s.page === 0 ? "Detail" : "Zones", "Power", "Info", s.running ? "Resume" : "Freeze"];
      case "diskbench":
        return ["Close", s.page === 0 ? "Log" : "Bench", "Power", "Size", s.running ? "Stop" : "Run"];
      case "dither":
        return ["Close", "Next", "Power", "Invert", s.running ? "Stop" : "Auto"];
      case "tonelab":
        return ["Close", "Shape", "Power", "Prev", s.running ? "Stop" : "Play"];
      case "nau8822":
        return ["Close", s.page === 0 ? "Log" : "Info", "Power", s.mode === 0 ? "Line" : "Phones", s.running ? "Busy" : "Run"];
      case "breathled":
        return ["Close", "Curve", "Power", "Period", s.running ? "Stop" : "Start"];
      case "ethled":
        return ["Close", "Mode", "Power", "Link", s.running ? "Pause" : "Auto"];
      case "netleds":
        return ["Close", "Pattern", "Power", "Pins", s.running ? "Stop" : "Run"];
      case "ethtester":
        return ["Close", "Port", "Power", "Pairs", s.running ? "Stop" : "Run"];
      default:
        return ["Close", "", "Power", "", ""];
    }
  },

  onOpen(state, app, now) {
    const s = labState(state, app);
    switch (app) {
      case "diskbench":
        return patchLab(state, app, { page: 0 });
      case "dither":
        return s.flags.length === 0 ? patchLab(state, app, { flags: [0] }) : state;
      case "tonelab":
        if ((s.flags[0] ?? 0) !== 1) {
          return patchLab(state, app, {
            flags: [1],
            value: 1000,
            value2: 60,
            mode: 0,
            cursor: 0,
            running: false,
            step: 0,
            page: 0,
          });
        }
        return state;
      case "nau8822":
        return patchLab(state, app, { page: 0 });
      case "breathled":
        if ((s.flags[0] ?? 0) !== 1) {
          return patchLab(state, app, {
            flags: [1],
            value: 5,
            value2: 100,
            mode: 0,
            cursor: 0,
            running: true,
            startedAt: now,
            step: 0,
            page: 0,
          });
        }
        return state;
      case "ethled":
        if (s.flags.length < 2) {
          return patchLab(state, app, {
            flags: [1, 0],
            running: true,
            mode: 0,
            cursor: 0,
            step: 0,
            startedAt: now,
          });
        }
        return state;
      case "netleds":
        if ((s.flags[0] ?? 0) !== 1) {
          return patchLab(state, app, { flags: [1], mode: 0, cursor: 0, running: false, step: 0 });
        }
        return state;
      case "ethtester":
        if (s.flags.length < 18) {
          return patchLab(state, app, {
            flags: new Array(18).fill(0),
            mode: 0,
            cursor: 0,
            running: false,
            step: 0,
            startedAt: now,
            lines: [],
          });
        }
        return state;
      default:
        return state;
    }
  },

  onSoft(state, app, slot, now) {
    const s = labState(state, app);
    switch (app) {
      case "thermals": {
        if (slot === 1) return patchLab(state, app, { page: s.page === 0 ? 1 : 0 });
        if (slot === 3) {
          const sensor = THERMAL_SENSORS[clamp(s.cursor, 0, THERMAL_SENSORS.length - 1)];
          const temp = thermalTemp(sensor, s.running ? s.startedAt : now);
          return labModal(state, sensor.name, [
            `Sensor: ${shortThermalPath(sensor)}`,
            `Current: ${temp.toFixed(1)} C`,
            `Threshold: ${sensor.threshold} C`,
            "Source: kernel sysfs",
            "Simulated 1 Hz sample",
          ]);
        }
        if (slot === 4) {
          if (s.running) {
            return labToast(patchLab(state, app, { running: false }), "Live sampling", now, 900);
          }
          return labToast(patchLab(state, app, { running: true, startedAt: now }), "Temperatures frozen", now, 900);
        }
        return state;
      }
      case "diskbench": {
        if (slot === 1) return patchLab(state, app, { page: s.page === 0 ? 1 : 0 });
        if (slot === 3) {
          if (s.running) return labToast(state, "Benchmark in progress", now, 900);
          const mode = (s.mode + 1) % DISK_SIZES.length;
          return labToast(patchLab(state, app, { mode }), `Test size ${DISK_SIZES[mode]}`, now, 900);
        }
        if (slot === 4) return s.running ? stopDiskBench(state, app, now) : startDiskBench(state, app, now);
        return state;
      }
      case "dither": {
        if (slot === 1) {
          return patchLab(state, app, {
            mode: (s.mode + 1) % DITHER_PATTERNS.length,
            startedAt: s.running ? now : s.startedAt,
          });
        }
        if (slot === 3) {
          const invert = (s.flags[0] ?? 0) === 1 ? 0 : 1;
          return patchLab(state, app, { flags: [invert] });
        }
        if (slot === 4) {
          const running = !s.running;
          return labToast(
            patchLab(state, app, { running, startedAt: running ? now : s.startedAt }),
            running ? "Auto cycle on" : "Auto cycle off",
            now,
            900,
          );
        }
        return state;
      }
      case "tonelab": {
        if (slot === 1) return cycleToneShape(state, app, 1);
        if (slot === 3) return cycleToneShape(state, app, -1);
        if (slot === 4) return toggleTone(state, app, now);
        return state;
      }
      case "nau8822": {
        if (slot === 1) return patchLab(state, app, { page: s.page === 0 ? 1 : 0 });
        if (slot === 3) return toggleNauOutput(state, app, now);
        if (slot === 4) return startNau(state, app, now);
        return state;
      }
      case "breathled": {
        if (slot === 1) return cycleBreathCurve(state, app, 1);
        if (slot === 3) return cycleBreathPeriod(state, app, now);
        if (slot === 4) return toggleBreath(state, app, now);
        return state;
      }
      case "ethled": {
        if (slot === 1) return patchLab(state, app, { mode: (s.mode + 1) % ETH_MODES.length });
        if (slot === 3) return toggleEthLink(state, app, now);
        if (slot === 4) return patchLab(state, app, { running: !s.running });
        return state;
      }
      case "netleds": {
        if (slot === 1) return cycleNetPattern(state, app, now, 1);
        if (slot === 3) {
          return labModal(state, "LED pin map", [
            "Power LED: MCU PWM0",
            "ETH0/1: RGB ch0/ch1",
            "Wi-Fi: RGB ch2",
            "Link: RGB ch3",
            "RGB565 i2c 0x69 400kHz",
            "Close restores triggers",
          ]);
        }
        if (slot === 4) return toggleNetRun(state, app, now);
        return state;
      }
      case "ethtester": {
        if (slot === 1) {
          if (s.running) return labToast(state, "Test in progress", now, 900);
          const mode = s.mode === 0 ? 1 : 0;
          return labToast(patchLab(state, app, { mode, cursor: 0 }), `Port ${CABLE_PORTS[mode].name}`, now, 800);
        }
        if (slot === 3) {
          return labModal(state, "Pair map / 8P8C", [
            "Pair A: pins 1-2",
            "Pair B: pins 3-6",
            "Pair C: pins 4-5",
            "Pair D: pins 7-8",
            "Remote: MDI-X auto",
            "PHY: RTL8211F RTCT",
          ]);
        }
        if (slot === 4) return s.running ? stopCableTest(state, app, now) : startCableTest(state, app, now);
        return state;
      }
      default:
        return state;
    }
  },

  onPrimary(state, app, now) {
    const s = labState(state, app);
    switch (app) {
      case "thermals":
        return patchLab(state, app, { page: s.page === 0 ? 1 : 0 });
      case "diskbench":
        return s.running ? labToast(state, "Benchmark in progress", now, 900) : startDiskBench(state, app, now);
      case "dither":
        return patchLab(state, app, {
          mode: (s.mode + 1) % DITHER_PATTERNS.length,
          startedAt: s.running ? now : s.startedAt,
        });
      case "tonelab":
        return toggleTone(state, app, now);
      case "nau8822":
        return toggleNauOutput(state, app, now);
      case "breathled":
        return toggleBreath(state, app, now);
      case "ethled":
        return toggleEthLink(state, app, now);
      case "netleds":
        return toggleNetRun(state, app, now);
      case "ethtester":
        return s.running ? labToast(state, "Test in progress", now, 900) : cableReport(state, app);
      default:
        return state;
    }
  },

  onAdjust(state, app, dir, now) {
    const s = labState(state, app);
    switch (app) {
      case "thermals": {
        const cursor = (clamp(s.cursor, 0, THERMAL_SENSORS.length - 1) + dir + THERMAL_SENSORS.length) % THERMAL_SENSORS.length;
        return patchLab(state, app, { cursor });
      }
      case "diskbench": {
        if (s.running || s.page !== 0) return state;
        const cursor = (clamp(s.cursor, 0, DISKS.length - 1) + dir + DISKS.length) % DISKS.length;
        return labToast(
          patchLab(state, app, { cursor, step: 0, lines: [] }),
          DISKS[cursor].name,
          now,
          800,
        );
      }
      case "dither":
        return patchLab(state, app, {
          mode: (s.mode + dir + DITHER_PATTERNS.length) % DITHER_PATTERNS.length,
          startedAt: s.running ? now : s.startedAt,
        });
      case "tonelab": {
        if (s.cursor === 0) return cycleToneShape(state, app, dir);
        if (s.cursor === 1) {
          const value = clamp(s.value, 100, 8000);
          const step = dir > 0 ? (value < 1000 ? 100 : 500) : value <= 1000 ? 100 : 500;
          return patchLab(state, app, { value: clamp(value + dir * step, 100, 8000) });
        }
        if (s.cursor === 2) {
          return patchLab(state, app, { value2: clamp(s.value2 + dir * 5, 0, 100) });
        }
        return state;
      }
      case "breathled": {
        if (s.cursor === 0) return cycleBreathCurve(state, app, dir);
        if (s.cursor === 1) {
          const value = clamp(Math.round((clamp(s.value, 1, 15) + dir * 0.5) * 2) / 2, 1, 15);
          return patchLab(state, app, { value, startedAt: s.running ? now : s.startedAt });
        }
        if (s.cursor === 2) return patchLab(state, app, { value2: clamp(s.value2 + dir * 10, 10, 100) });
        return state;
      }
      case "ethled": {
        const cursor = (clamp(s.cursor, 0, 1) + dir + 2) % 2;
        return patchLab(state, app, { cursor });
      }
      case "netleds":
        return cycleNetPattern(state, app, now, dir);
      case "ethtester": {
        if (s.running) return state;
        const mode = (clamp(s.mode, 0, 1) + dir + 2) % 2;
        return labToast(patchLab(state, app, { mode, cursor: 0 }), `Port ${CABLE_PORTS[mode].name}`, now, 700);
      }
      case "nau8822":
      default:
        return state;
    }
  },

  onVertical(state, app, delta, now) {
    const s = labState(state, app);
    switch (app) {
      case "thermals":
        return patchLab(state, app, {
          cursor: (clamp(s.cursor, 0, THERMAL_SENSORS.length - 1) + delta + THERMAL_SENSORS.length) % THERMAL_SENSORS.length,
        });
      case "dither":
        return patchLab(state, app, {
          mode: (s.mode + delta + DITHER_PATTERNS.length) % DITHER_PATTERNS.length,
          startedAt: s.running ? now : s.startedAt,
        });
      case "tonelab":
        return patchLab(state, app, { cursor: (clamp(s.cursor, 0, 2) + delta + 3) % 3 });
      case "breathled":
        return patchLab(state, app, { cursor: (clamp(s.cursor, 0, 2) + delta + 3) % 3 });
      case "ethled":
        return patchLab(state, app, { cursor: (clamp(s.cursor, 0, 1) + delta + 2) % 2 });
      case "netleds":
        return patchLab(state, app, { cursor: (clamp(s.cursor, 0, NET_LED_ROWS.length - 1) + delta + NET_LED_ROWS.length) % NET_LED_ROWS.length });
      case "ethtester":
        return patchLab(state, app, { cursor: (clamp(s.cursor, 0, 7) + delta + 8) % 8 });
      case "diskbench":
      case "nau8822":
      default:
        return state;
    }
  },

  onBack(state, app, now) {
    const s = labState(state, app);
    switch (app) {
      case "thermals":
        return thermalsBack(state, app);
      case "diskbench":
        if (s.running) return stopDiskBench(state, app, now);
        return s.page !== 0 ? patchLab(state, app, { page: 0 }) : null;
      case "dither":
        return null;
      case "tonelab":
        if (s.running) return labToast(patchLab(state, app, { running: false }), "Tone stopped", now, 800);
        return null;
      case "nau8822":
        if (s.page !== 0) return patchLab(state, app, { page: 0 });
        if (s.running) return labToast(patchLab(state, app, { running: false, step: 0 }), "Bring-up stopped", now, 900);
        return null;
      case "breathled":
        return null;
      case "ethled":
        return null;
      case "netleds":
        if (s.running) return labToast(patchLab(state, app, { running: false }), "LEDs restored", now, 900);
        return null;
      case "ethtester":
        return s.running ? stopCableTest(state, app, now) : null;
      default:
        return null;
    }
  },

  onTick(state, app, now) {
    switch (app) {
      case "diskbench":
        return tickDiskBench(state, app, now);
      case "dither":
        return tickDither(state, app, now);
      case "nau8822":
        return tickNau(state, app, now);
      case "ethtester":
        return tickCableTest(state, app, now);
      default:
        return null;
    }
  },

  draw(ctx, state, app, now) {
    const s = labState(state, app);
    switch (app) {
      case "thermals":
        drawThermals(ctx, s, now);
        break;
      case "diskbench":
        drawDiskBench(ctx, s, now);
        break;
      case "dither":
        drawDither(ctx, s);
        break;
      case "tonelab":
        drawTonelab(ctx, s, now);
        break;
      case "nau8822":
        drawNau(ctx, s, now);
        break;
      case "breathled":
        drawBreathled(ctx, s, now);
        break;
      case "ethled":
        drawEthled(ctx, s, now);
        break;
      case "netleds":
        drawNetleds(ctx, s, now);
        break;
      case "ethtester":
        drawEthtester(ctx, s, now);
        break;
      default:
        break;
    }
  },
};

