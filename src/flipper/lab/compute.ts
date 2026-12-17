import type { DemoState, LabAppId } from "../types";
import type { LabModule } from "./contract";
import { labModal, labState, labToast, patchLab } from "./contract";
import {
  breadcrumb,
  C,
  clamp,
  fill,
  fit,
  frameChamfer,
  gauge,
  measure,
  menu,
  pad2,
  rule,
  text,
} from "./kit";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function flagsFor(state: DemoState, app: LabAppId, defaults: number[]): number[] {
  const flags = labState(state, app).flags;
  if (flags.length >= defaults.length) return flags.slice(0, defaults.length);
  return [...flags, ...defaults.slice(flags.length)];
}

function pairLine(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  y: number,
  labelColor: number = C.mid,
  valueColor: number = C.ink,
): void {
  text(ctx, label, 8, y, "title", labelColor, "left", 116);
  text(ctx, value, 248, y, "title", valueColor, "right", 124);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  kind: "title" | "row" | "active",
  maxWidth: number,
): string[] {
  const out: string[] = [];
  for (const source of lines) {
    if (!source) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of source.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(ctx, candidate, kind) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      if (measure(ctx, word, kind) <= maxWidth) {
        line = word;
      } else {
        let cut = word;
        while (cut.length > 1 && measure(ctx, cut, kind) > maxWidth) cut = cut.slice(0, -1);
        out.push(cut);
        line = word.slice(cut.length);
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function compactList(
  ctx: CanvasRenderingContext2D,
  rows: Array<{ label: string; status?: string }>,
  selected: number,
  top: number,
  rowH: number,
  labelWidth: number,
  statusWidth: number,
  statusColor: number = C.dim,
): void {
  rows.forEach((row, index) => {
    const y = top + index * rowH;
    const isSelected = index === selected;
    if (isSelected) {
      frameChamfer(ctx, 4, y - 1, 248, rowH - 1, { tl: 3, tr: 3, br: 3, bl: 3 }, 2, C.white, C.black);
    }
    text(ctx, fit(ctx, row.label, isSelected ? "active" : "row", labelWidth), 10, y + 10, isSelected ? "active" : "row", C.ink);
    if (row.status) {
      text(
        ctx,
        fit(ctx, row.status, isSelected ? "active" : "row", statusWidth),
        247,
        y + 10,
        isSelected ? "active" : "row",
        isSelected ? C.ink : statusColor,
        "right",
      );
    }
  });
}

// ---------------------------------------------------------------------------
// Doom — original mini raycaster (no third-party game assets)
// ---------------------------------------------------------------------------

const DOOM_MAP = [
  "########",
  "#......#",
  "#.##...#",
  "#....#.#",
  "#..#...#",
  "#......#",
  "#.####.#",
  "########",
] as const;

const DF = {
  px: 0,
  py: 1,
  hp: 2,
  ammo: 3,
  kills: 4,
  ehp: 5,
  gunUntil: 6,
  ex: 7,
  ey: 8,
  respawnAt: 9,
  hitUntil: 10,
  dmgUntil: 11,
  lastAttack: 12,
  lastTick: 13,
  nextShot: 14,
} as const;

function doomDefaults(): number[] {
  return [1.5, 1.5, 100, 24, 0, 100, 0, 5.5, 1.5, 0, 0, 0, 0, 0, 0];
}

const DOOM_SPAWNS: Array<[number, number]> = [
  [5.5, 1.5],
  [6.4, 5.5],
  [1.5, 6.5],
  [3.5, 4.5],
  [6.4, 2.5],
];

function doomIsOpen(x: number, y: number): boolean {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= 8 || cy >= 8) return false;
  return DOOM_MAP[cy][cx] === ".";
}

function doomCanStand(x: number, y: number): boolean {
  const r = 0.2;
  return doomIsOpen(x - r, y - r) && doomIsOpen(x + r, y - r) && doomIsOpen(x - r, y + r) && doomIsOpen(x + r, y + r);
}

function doomClear(px: number, py: number, ex: number, ey: number): boolean {
  const dx = ex - px;
  const dy = ey - py;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.01) return true;
  for (let d = 0.25; d < dist - 0.2; d += 0.08) {
    if (!doomIsOpen(px + (dx / dist) * d, py + (dy / dist) * d)) return false;
  }
  return true;
}

function doomReset(state: DemoState, app: LabAppId, now: number, silent = false): DemoState {
  const next = patchLab(state, app, { value: 0, running: true, startedAt: now, flags: doomDefaults() });
  return silent ? next : labToast(next, "Scene reset", now, 900);
}

function doomLabels(state: DemoState): string[] {
  const a = labState(state, "doom");
  return ["Close", a.running ? "Pause" : "Resume", "Power", "Reset", "Fire"];
}

function doomDraw(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const app: LabAppId = "doom";
  const a = labState(state, app);
  const f = flagsFor(state, app, doomDefaults());
  const angle = a.value;
  const px = f[DF.px];
  const py = f[DF.py];
  const enemyAlive = f[DF.ehp] > 0;

  const top = 14;
  const bottom = 112;
  const horizon = 62;
  const fov = 0.72;

  // Ceiling and floor.
  fill(ctx, 0, top, 256, horizon - top, C.rule);
  fill(ctx, 0, horizon, 256, bottom - horizon, C.faint);
  for (let k = 1; k <= 4; k += 1) {
    fill(ctx, 0, horizon + k * k * 3, 256, 1, C.mid);
  }
  fill(ctx, 0, horizon, 256, 1, C.dim);

  const zbuf = new Array<number>(128).fill(99);
  const rayCount = 128;
  const focal = 56;

  for (let col = 0; col < rayCount; col += 1) {
    const cameraX = (col + 0.5) / rayCount - 0.5;
    const rayAngle = angle + Math.atan(cameraX * 2 * fov);
    const dx = Math.cos(rayAngle);
    const dy = Math.sin(rayAngle);
    let dist = 0;
    let hitX = 0;
    let hitY = 0;
    let hit = false;
    while (dist < 9 && !hit) {
      dist += 0.035;
      hitX = px + dx * dist;
      hitY = py + dy * dist;
      if (!doomIsOpen(hitX, hitY)) hit = true;
    }
    if (!hit) continue;
    const perp = Math.max(0.1, dist * Math.cos(rayAngle - angle));
    zbuf[col] = perp;
    const wallH = clamp(focal * 1.35 / perp, 8, 100);
    const yTop = clamp(horizon - wallH / 2, top, bottom);
    const yBottom = clamp(horizon + wallH / 2, top, bottom);
    let color: number;
    if (perp < 1.2) color = 0;
    else if (perp < 2.6) color = 34;
    else if (perp < 4.4) color = 102;
    else color = 153;
    const brick = (Math.floor(hitX * 3) + Math.floor(hitY * 3)) % 2;
    if (brick === 0 && perp < 4.4) color = Math.min(204, color + 34);
    fill(ctx, col * 2, yTop, 2, yBottom - yTop, color);
  }

  // Enemy sprite (original pixel silhouette).
  const ex = f[DF.ex];
  const ey = f[DF.ey];
  if (enemyAlive) {
    const rx = ex - px;
    const ry = ey - py;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const depth = rx * cosA + ry * sinA;
    const lateral = -rx * sinA + ry * cosA;
    if (depth > 0.3) {
      const screenX = 128 + (lateral / depth) * 128;
      const size = clamp(96 / depth, 10, 104);
      const w = size * 0.56;
      const col = clamp(Math.floor(screenX / 2), 0, rayCount - 1);
      if (screenX > -size && screenX < 256 + size && depth < zbuf[col] + 0.35) {
        const flash = now < f[DF.hitUntil];
        const body = flash ? C.white : C.black;
        const eye = flash ? C.black : C.white;
        const feet = clamp(horizon + 30 / depth, horizon + 4, bottom - 2);
        const y0 = clamp(feet - size, top, bottom);
        const cx = Math.round(screenX);
        fill(ctx, cx - w * 0.3, y0 + size * 0.24, w * 0.6, size * 0.5, body);
        fill(ctx, cx - w * 0.22, y0, w * 0.44, size * 0.26, body);
        fill(ctx, cx - w * 0.48, y0 + size * 0.32, w * 0.18, size * 0.16, body);
        fill(ctx, cx + w * 0.3, y0 + size * 0.32, w * 0.18, size * 0.16, body);
        const legW = w * 0.18;
        fill(ctx, cx - w * 0.24, y0 + size * 0.72, legW, size * 0.12, body);
        fill(ctx, cx + w * 0.06, y0 + size * 0.72, legW, size * 0.12, body);
        const eyeS = Math.max(2, Math.round(size * 0.075));
        if (w > 9) {
          fill(ctx, cx - w * 0.14, y0 + size * 0.09, eyeS, eyeS, eye);
          fill(ctx, cx + w * 0.14 - eyeS, y0 + size * 0.09, eyeS, eyeS, eye);
        }
      }
    }
  }

  // Crosshair.
  fill(ctx, 122, 62, 12, 1, C.black);
  fill(ctx, 127, 57, 2, 12, C.black);
  fill(ctx, 127, 61, 2, 2, C.white);

  // Gun and muzzle flash.
  const flash = now < f[DF.gunUntil];
  fill(ctx, 116, 99, 24, 12, C.black);
  fill(ctx, 121, 94, 14, 8, C.black);
  fill(ctx, 125, 89, 6, 8, C.black);
  if (flash) {
    fill(ctx, 126, 82, 4, 12, C.black);
    fill(ctx, 120, 86, 16, 3, C.black);
    fill(ctx, 123, 80, 10, 2, C.black);
    fill(ctx, 127, 86, 2, 4, C.white);
  }

  // Damage vignette.
  if (now < f[DF.dmgUntil]) {
    fill(ctx, 0, top, 256, 3, C.black);
    fill(ctx, 0, bottom - 3, 256, 3, C.black);
    fill(ctx, 0, top, 3, bottom - top, C.black);
    fill(ctx, 253, top, 3, bottom - top, C.black);
  }

  // Top-left scene tag.
  fill(ctx, 4, 15, 134, 12, C.black);
  text(ctx, "E1M1 - ORIGINAL DEMO", 8, 25, "title", C.white, "left", 126);

  // HUD.
  fill(ctx, 0, 112, 256, 18, C.black);
  text(ctx, `HP ${Math.round(f[DF.hp])}  AMMO ${Math.round(f[DF.ammo])}  KILLS ${Math.round(f[DF.kills])}`, 6, 126, "title", C.white, "left", 196);
  text(ctx, "DEMO", 250, 126, "title", C.mid, "right", 40);

  if (!a.running) {
    fill(ctx, 86, 52, 84, 20, C.white);
    frameChamfer(ctx, 86, 52, 84, 20, { tl: 4, tr: 4, br: 4, bl: 4 }, 2, C.black, C.black);
    text(ctx, "PAUSED", 128, 67, "active", C.white, "center");
  }
}

function doomOpen(state: DemoState, now: number): DemoState {
  const app: LabAppId = "doom";
  const flags = flagsFor(state, app, doomDefaults());
  if (flags[DF.lastTick] === 0) flags[DF.lastTick] = now;
  return patchLab(state, app, {
    page: 0,
    running: true,
    startedAt: now,
    flags,
  });
}

function doomAdjust(state: DemoState, dir: -1 | 1): DemoState {
  const app: LabAppId = "doom";
  const a = labState(state, app);
  const nextAngle = a.value + dir * 0.12;
  return patchLab(state, app, { value: nextAngle });
}

function doomMove(state: DemoState, delta: -1 | 1): DemoState {
  const app: LabAppId = "doom";
  const a = labState(state, app);
  if (!a.running) return state;
  const f = flagsFor(state, app, doomDefaults());
  const forward = delta < 0 ? 1 : -1;
  const step = 0.26 * forward;
  const angle = a.value;
  const nx = f[DF.px] + Math.cos(angle) * step;
  const ny = f[DF.py] + Math.sin(angle) * step;
  let nextX = f[DF.px];
  let nextY = f[DF.py];
  if (doomCanStand(nx, ny)) {
    nextX = nx;
    nextY = ny;
  } else if (doomCanStand(nx, f[DF.py])) {
    nextX = nx;
  } else if (doomCanStand(f[DF.px], ny)) {
    nextY = ny;
  }
  if (nextX === f[DF.px] && nextY === f[DF.py]) return state;
  const flags = [...f];
  flags[DF.px] = nextX;
  flags[DF.py] = nextY;
  return patchLab(state, app, { flags });
}

function doomFire(state: DemoState, now: number): DemoState {
  const app: LabAppId = "doom";
  const a = labState(state, app);
  if (!a.running) return labToast(state, "Paused - VIEW resumes", now, 800);
  const f = flagsFor(state, app, doomDefaults());
  if (now < f[DF.nextShot]) return state;
  if (f[DF.ammo] <= 0) return labToast(state, "Out of ammo - EDIT resets", now, 1000);
  const flags = [...f];
  flags[DF.ammo] = f[DF.ammo] - 1;
  flags[DF.gunUntil] = now + 95;
  flags[DF.nextShot] = now + 240;
  let message = "";
  if (f[DF.ehp] > 0) {
    const dx = f[DF.ex] - f[DF.px];
    const dy = f[DF.ey] - f[DF.py];
    const dist = Math.hypot(dx, dy);
    const targetAngle = Math.atan2(dy, dx);
    const diff = Math.atan2(Math.sin(targetAngle - a.value), Math.cos(targetAngle - a.value));
    if (Math.abs(diff) < 0.16 && dist < 6.5 && doomClear(f[DF.px], f[DF.py], f[DF.ex], f[DF.ey])) {
      const hp = Math.max(0, f[DF.ehp] - 34);
      flags[DF.ehp] = hp;
      flags[DF.hitUntil] = now + 130;
      if (hp === 0) {
        flags[DF.kills] = f[DF.kills] + 1;
        flags[DF.respawnAt] = now + 1800;
        message = "Target down";
      }
    }
  }
  const next = patchLab(state, app, { flags });
  return message ? labToast(next, message, now, 900) : next;
}

function doomSoft(state: DemoState, slot: number, now: number): DemoState | null {
  const app: LabAppId = "doom";
  const a = labState(state, app);
  if (slot === 1) {
    const running = !a.running;
    const next = patchLab(state, app, { running });
    return labToast(next, running ? "Resumed" : "Paused", now, 800);
  }
  if (slot === 3) return doomReset(state, app, now);
  return null;
}

function doomTick(state: DemoState, now: number): DemoState | null {
  const app: LabAppId = "doom";
  const a = labState(state, app);
  if (!a.running) return null;
  const f = flagsFor(state, app, doomDefaults());
  const flags = [...f];
  const px = f[DF.px];
  const py = f[DF.py];
  let hp = f[DF.hp];
  let ehp = f[DF.ehp];
  let ex = f[DF.ex];
  let ey = f[DF.ey];
  let respawnAt = f[DF.respawnAt];
  let lastAttack = f[DF.lastAttack];
  const dt = clamp(now - (f[DF.lastTick] || now - 100), 16, 240);
  flags[DF.lastTick] = now;
  let message = "";
  let changed = false;

  if (ehp <= 0 && respawnAt > 0 && now >= respawnAt) {
    let best = DOOM_SPAWNS[0];
    let bestDist = -1;
    for (const spot of DOOM_SPAWNS) {
      const d = Math.hypot(spot[0] - px, spot[1] - py);
      if (d > bestDist) {
        bestDist = d;
        best = spot;
      }
    }
    ex = best[0];
    ey = best[1];
    ehp = 100;
    respawnAt = 0;
    changed = true;
    message = "New target";
  }

  if (ehp > 0) {
    const dx = px - ex;
    const dy = py - ey;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.85) {
      const speed = 0.00048 * dt;
      const nx = ex + (dx / dist) * speed;
      const ny = ey + (dy / dist) * speed;
      if (doomCanStand(nx, ny)) {
        ex = nx;
        ey = ny;
        changed = true;
      } else if (doomCanStand(nx, ey)) {
        ex = nx;
        changed = true;
      } else if (doomCanStand(ex, ny)) {
        ey = ny;
        changed = true;
      }
    } else if (now - lastAttack > 1100) {
      lastAttack = now;
      hp = Math.max(0, hp - 7);
      flags[DF.dmgUntil] = now + 180;
      changed = true;
      if (hp <= 0) {
        hp = 100;
        flags[DF.ammo] = 24;
        message = "Hit - medkit applied";
      }
    }
  }

  flags[DF.px] = px;
  flags[DF.py] = py;
  flags[DF.hp] = hp;
  flags[DF.ehp] = ehp;
  flags[DF.ex] = ex;
  flags[DF.ey] = ey;
  flags[DF.respawnAt] = respawnAt;
  flags[DF.lastAttack] = lastAttack;
  if (!changed && flags.every((value, i) => value === f[i])) return null;
  const next = patchLab(state, app, { flags });
  return message ? labToast(next, message, now, 900) : next;
}

// ---------------------------------------------------------------------------
// Python and JavaScript runtimes
// ---------------------------------------------------------------------------

interface RuntimeScript {
  name: string;
  source: string[];
  output: string[];
}

const PY_SCRIPTS: RuntimeScript[] = [
  {
    name: "blinky.py",
    source: [
      "import handheld",
      "led = handheld.gpio(40)",
      "for _ in range(3):",
      "    led.toggle()",
      "    handheld.sleep(0.2)",
      "print('done')",
    ],
    output: [
      "[00:00] import handheld",
      "[00:00] gpio 40 -> output",
      "[00:01] led.toggle() 3x",
      "[00:01] duty 50% at 2.5 Hz",
      "[00:02] script finished",
      "OK",
    ],
  },
  {
    name: "wifi_info.py",
    source: [
      "import handheld",
      "w = handheld.wifi.status()",
      "print(w.ssid)",
      "print(w.rssi, w.channel)",
      "print(w.ipv4)",
    ],
    output: [
      "[00:00] import handheld",
      "[00:00] querying wlan0",
      "[00:01] ssid: Lab-Net-5G",
      "[00:01] rssi: -42 dBm  ch 36",
      "[00:01] ipv4: 192.168.1.110",
      "OK",
    ],
  },
  {
    name: "gpio_test.py",
    source: [
      "import handheld",
      "bus = handheld.i2c(1)",
      "print(bus.scan())",
      "adc = handheld.adc(0)",
      "print(adc.read_volts())",
    ],
    output: [
      "[00:00] import handheld",
      "[00:00] i2c-1 scan: 0x1a 0x69",
      "[00:01] gpio 40 high, 41 low",
      "[00:01] adc0: 1.65 V",
      "[00:02] 2 devices found",
      "OK",
    ],
  },
  {
    name: "thermal_log.py",
    source: [
      "import handheld",
      "for z in handheld.thermal:",
      "    print(z.name, z.c)",
      "handheld.log('thermal.csv')",
    ],
    output: [
      "[00:00] import handheld",
      "[00:00] reading thermal zones",
      "[00:01] soc: 48.2 C  wifi: 44.0 C",
      "[00:01] battery: 31.5 C",
      "[00:02] modem: 39.8 C  nvme: 41.1 C",
      "saved thermal.csv",
      "OK",
    ],
  },
];

const JS_SCRIPTS: RuntimeScript[] = [
  {
    name: "hello.js",
    source: [
      "// /// handheld",
      'const handheld = require("handheld");',
      "handheld.detail({",
      '  title: "Hello from JS",',
      '  rows: [["Runtime", "QuickJS"]]',
      "});",
    ],
    output: [
      "[00:00] loading quickjs runtime",
      "[00:00] hello.js started",
      "[00:01] Hello from Handheld OS!",
      "[00:01] runtime: QuickJS 1.0",
      "[00:02] script finished",
      "OK",
    ],
  },
  {
    name: "sysinfo.js",
    source: [
      "// /// handheld",
      'const os = require("os");',
      "console.log(os.cpus().length);",
      "console.log(os.totalmem());",
      "console.log(os.loadavg());",
    ],
    output: [
      "[00:00] reading /proc/cpuinfo",
      "[00:00] rk3576: 8 cores online",
      "[00:01] mem: 4.0 GB LPDDR5",
      "[00:01] free: 2.7 GB",
      "[00:01] load: 0.42 0.31 0.28",
      "OK",
    ],
  },
  {
    name: "net_check.js",
    source: [
      "// /// handheld",
      'const net = require("net");',
      "const r = await fetch(",
      '  "http://router.local/status");',
      "console.log(r.status, r.ms);",
    ],
    output: [
      "[00:00] fetch router.local/status",
      "[00:01] HTTP 200 in 12 ms",
      "[00:01] eth0: 1 Gb/s  wlan0: 866 Mb/s",
      "[00:01] gateway: 192.168.1.1",
      "[00:02] dns: 1.1.1.1 (cached)",
      "OK",
    ],
  },
  {
    name: "led_fade.js",
    source: [
      "// /// handheld",
      'const gpio = require("gpio");',
      "const led = gpio.pwm(40);",
      "for (let i = 0; i <= 100; i++) {",
      "  led.duty(i);",
      "}",
    ],
    output: [
      "[00:00] opening gpio pwm 40",
      "[00:00] fade power LED 0..100%",
      "[00:01] linear curve 2.8 s",
      "[00:02] hold 100% for 1 s",
      "[00:02] led idle",
      "OK",
    ],
  },
];

const RUNTIME_INTERVAL = 230;

function runtimeScripts(app: LabAppId): RuntimeScript[] {
  return app === "js" ? JS_SCRIPTS : PY_SCRIPTS;
}

function runtimeSoft(state: DemoState, app: LabAppId): string[] {
  const a = labState(state, app);
  const pageLabel = a.page === 0 ? "Source" : a.page === 1 ? "Output" : "List";
  return ["Close", pageLabel, "Power", "Clear", a.running ? "Stop" : "Run"];
}

function runtimeOpen(state: DemoState, app: LabAppId): DemoState {
  return patchLab(state, app, { page: 0, running: false });
}

function runtimeRunToggle(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  if (a.running) {
    const next = patchLab(state, app, { running: false });
    return labToast(next, "Script stopped", now, 800);
  }
  const scripts = runtimeScripts(app);
  const cursor = clamp(Math.round(a.cursor), 0, scripts.length - 1);
  const script = scripts[cursor];
  const next = patchLab(state, app, {
    running: true,
    startedAt: now,
    step: 0,
    lines: [],
    value: cursor,
    cursor,
    page: 2,
  });
  return labToast(next, `Running ${script.name}`, now, 800);
}

function runtimeSoftKey(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  const a = labState(state, app);
  if (slot === 1) return patchLab(state, app, { page: (a.page + 1) % 3 });
  if (slot === 3) {
    const next = patchLab(state, app, { running: false, step: 0, lines: [], startedAt: now });
    return labToast(next, "Console cleared", now, 800);
  }
  return null;
}

function runtimeAdjust(state: DemoState, app: LabAppId, dir: -1 | 1): DemoState {
  const a = labState(state, app);
  return patchLab(state, app, { page: (a.page + dir + 3) % 3 });
}

function runtimeVertical(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.page !== 0 || a.running) return null;
  const scripts = runtimeScripts(app);
  const cursor = (clamp(Math.round(a.cursor), 0, scripts.length - 1) + delta + scripts.length) % scripts.length;
  return patchLab(state, app, { cursor });
}

function runtimeBack(state: DemoState, app: LabAppId): DemoState | null {
  const a = labState(state, app);
  if (a.running) {
    return patchLab(state, app, { running: false });
  }
  if (a.page !== 0) return patchLab(state, app, { page: 0 });
  return null;
}

function runtimeTick(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const a = labState(state, app);
  if (!a.running) return null;
  const scripts = runtimeScripts(app);
  const index = clamp(Math.round(a.value), 0, scripts.length - 1);
  const script = scripts[index];
  const output = script.output;
  const target = Math.min(output.length, Math.floor((now - a.startedAt) / RUNTIME_INTERVAL) + 1);
  let changed = false;
  let lines = a.lines;
  let step = a.step;
  if (target > step) {
    lines = [...lines, ...output.slice(step, target)].slice(-60);
    step = target;
    changed = true;
  }
  const finished = step >= output.length && now - a.startedAt >= output.length * RUNTIME_INTERVAL + 380;
  if (finished) {
    const next = patchLab(state, app, { running: false, lines, step });
    return labToast(next, `${script.name} exited 0`, now, 950);
  }
  return changed ? patchLab(state, app, { lines, step }) : null;
}

function runtimeDraw(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number): void {
  const a = labState(state, app);
  const scripts = runtimeScripts(app);
  const selectedIndex = clamp(a.running ? Math.round(a.value) : Math.round(a.cursor), 0, scripts.length - 1);
  const script = scripts[selectedIndex];
  const isJs = app === "js";

  if (a.page === 0) {
    breadcrumb(ctx, isJs ? "< Apps > JavaScript Runtime" : "< Apps > Python Runtime");
    menu(
      ctx,
      scripts.map((s) => ({ label: s.name, status: isJs ? "js" : "py" })),
      clamp(Math.round(a.cursor), 0, scripts.length - 1),
      { top: 29, visible: 4 },
    );
    text(ctx, isJs ? "QuickJS 1.0 · 4 scripts" : "Python 3.12 · uv · 4 scripts", 128, 126, "title", C.mid, "center", 240);
    return;
  }

  if (a.page === 1) {
    breadcrumb(ctx, `< ${isJs ? "JS" : "Python"} > ${script.name}`);
    const lines = script.source.slice(0, 6);
    lines.forEach((line, i) => {
      const y = 42 + i * 13;
      text(ctx, pad2(i + 1), 8, y, "title", C.mid);
      text(ctx, line, 28, y, "title", C.ink, "left", 222);
    });
    text(ctx, "SOURCE · VIEW for console", 128, 126, "title", C.mid, "center", 240);
    return;
  }

  breadcrumb(ctx, `< ${isJs ? "JS" : "Python"} > ${script.name}`);
  const stateText = a.running ? "RUN" : a.step > 0 ? "EXIT 0" : "IDLE";
  text(ctx, stateText, 250, 39, "title", a.running ? C.ink : C.mid, "right");
  const wrapped = wrapText(ctx, a.lines, "title", 242);
  if (wrapped.length === 0) {
    text(ctx, a.running ? "Starting script..." : "Press RUN to execute", 128, 68, "title", C.mid, "center");
    text(ctx, isJs ? "JavaScript runtime ready" : "Python runtime ready", 128, 84, "title", C.dim, "center");
  } else {
    const shown = wrapped.slice(-6);
    shown.forEach((line, i) => {
      const y = 52 + i * 12;
      text(ctx, line, 8, y, "title", i === shown.length - 1 ? C.ink : C.mid, "left", 242);
    });
  }
  const total = Math.max(1, script.output.length * RUNTIME_INTERVAL + 380);
  const fraction = a.running ? clamp((now - a.startedAt) / total, 0, 1) : a.step > 0 ? 1 : 0;
  gauge(ctx, 8, 120, 240, 5, fraction);
}

// ---------------------------------------------------------------------------
// USB Analyzer
// ---------------------------------------------------------------------------

interface UsbDevice {
  name: string;
  label: string;
  vid: string;
  pid: string;
  cls: string;
  speed: string;
  speedShort: string;
  eps: string;
  power: string;
  driver: string;
}

const USB_DEVICES: UsbDevice[] = [
  { name: "usb1", label: "Root Hub 1", vid: "1d6b", pid: "0002", cls: "Hub (9)", speed: "480 Mb/s", speedShort: "480M", eps: "EP0", power: "500 mA", driver: "xhci-hcd" },
  { name: "1-1", label: "USB-C2 Debug", vid: "2e8a", pid: "000f", cls: "Vendor", speed: "480 Mb/s", speedShort: "480M", eps: "EP0, EP1 IN", power: "100 mA", driver: "usbfs" },
  { name: "1-2", label: "USB Hub", vid: "2109", pid: "3431", cls: "Hub (9)", speed: "5000 Mb/s", speedShort: "5G", eps: "EP0, EP1 IN", power: "0 mA", driver: "hub" },
  { name: "1-2.1", label: "USB Storage", vid: "0781", pid: "5583", cls: "Mass Storage", speed: "5000 Mb/s", speedShort: "5G", eps: "EP0, EP1 IN, EP2 OUT", power: "896 mA", driver: "uas" },
  { name: "1-2.2", label: "USB Keyboard", vid: "046d", pid: "c31c", cls: "HID Keyboard", speed: "12 Mb/s", speedShort: "12M", eps: "EP0, EP1 IN", power: "100 mA", driver: "usbhid" },
  { name: "1-3", label: "GPIO Camera", vid: "0edc", pid: "0001", cls: "Video (UVC)", speed: "480 Mb/s", speedShort: "480M", eps: "EP0, EP1 IN, EP2 IN", power: "500 mA", driver: "uvcvideo" },
];

function usbPacketLine(seq: number): string {
  const dev = USB_DEVICES[(seq * 3 + 1) % USB_DEVICES.length];
  const time = `+${(seq * 0.14).toFixed(2)}s`;
  const kinds = [
    `SOF  frame ${(seq * 8) % 2048}`,
    `IN   ${dev.name} ep1 ${128 + ((seq * 64) % 384)}B`,
    `OUT  ${dev.name} ep2 ${64 + ((seq * 32) % 256)}B`,
    `SETUP ${dev.name} GET_DESCRIPTOR`,
    `URB  ${dev.name} status 0 ${120 + ((seq * 17) % 400)}us`,
  ];
  return `${time} ${kinds[seq % kinds.length]}`;
}

function usbSoft(state: DemoState, app: LabAppId): string[] {
  const a = labState(state, app);
  if (app === "usbanalyzer") {
    return ["Close", a.page === 0 ? "Packets" : "Devices", "Power", "Clear", a.running ? "Stop" : "Capture"];
  }
  if (app === "usbaudio") {
    const f = flagsFor(state, app, [0]);
    return ["Close", a.page === 0 ? "Info" : "Status", "Power", f[0] === 1 ? "Unmute" : "Mute", a.running ? "Stop" : "Bridge"];
  }
  if (app === "usbkb") {
    const f = flagsFor(state, app, [0, 0]);
    const link = f[1];
    const pageLabel = a.page === 0 ? "Touchpad" : a.page === 1 ? "Status" : "Keys";
    return [
      "Close",
      pageLabel,
      "Power",
      a.mode === 0 ? "BT" : "USB",
      link === 1 ? "Pairing" : link === 2 ? "Disconnect" : "Pair",
    ];
  }
  return ["Close", a.page === 0 ? "Info" : "Status", "Power", "", a.running ? (a.step === 1 ? "Enum.." : "Stop") : "Bridge"];
}

function usbAnalyzerDraw(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const app: LabAppId = "usbanalyzer";
  const a = labState(state, app);
  text(ctx, "< Apps > USB Analyzer", 4, 25, "title", C.dim, "left", 188);
  text(ctx, a.running ? "* REC" : "USB3", 250, 25, "title", a.running ? C.ink : C.mid, "right", 48);
  if (a.page === 0) {
    const cursor = clamp(Math.round(a.cursor), 0, USB_DEVICES.length - 1);
    menu(
      ctx,
      USB_DEVICES.map((d) => ({ label: `${d.name} ${d.label}`, status: d.speedShort })),
      cursor,
      { top: 29, visible: 4 },
    );
    const dev = USB_DEVICES[cursor];
    text(ctx, `VID ${dev.vid}:${dev.pid} · ${dev.cls}`, 8, 126, "title", C.mid, "left", 240);
    return;
  }
  const capture = a.running ? `CAPTURING · ${a.lines.length} pkts` : `IDLE · ${a.lines.length} pkts`;
  text(ctx, capture, 8, 40, "title", a.running ? C.ink : C.mid, "left", 240);
  rule(ctx, 8, 248, 43, C.divider);
  const shown = a.lines.slice(-7);
  if (shown.length === 0) {
    text(ctx, "Press RUN to capture", 128, 74, "title", C.mid, "center");
    text(ctx, "USB 3.1 bus 1 · 5 Gb/s", 128, 90, "title", C.dim, "center");
  } else {
    shown.forEach((line, i) => {
      text(ctx, line, 6, 55 + i * 11.5, "title", i === shown.length - 1 ? C.ink : C.mid, "left", 244);
    });
  }
  if (a.running && now % 800 < 500) {
    fill(ctx, 236, 35, 5, 5, C.black);
  }
}

function usbAnalyzerOpen(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  return patchLab(state, app, {
    page: 0,
    startedAt: a.running ? now : a.startedAt,
    step: a.running ? 0 : a.step,
    lines: a.running ? [] : a.lines,
  });
}

function usbAnalyzerVertical(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.page !== 0) return null;
  const cursor = (clamp(Math.round(a.cursor), 0, USB_DEVICES.length - 1) + delta + USB_DEVICES.length) % USB_DEVICES.length;
  return patchLab(state, app, { cursor });
}

function usbAnalyzerAdjust(state: DemoState, app: LabAppId, dir: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.page !== 0) return null;
  const cursor = (clamp(Math.round(a.cursor), 0, USB_DEVICES.length - 1) + dir + USB_DEVICES.length) % USB_DEVICES.length;
  return patchLab(state, app, { cursor });
}

function usbAnalyzerToggleCapture(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  if (a.running) {
    return labToast(patchLab(state, app, { running: false }), `Capture stopped · ${a.lines.length} pkts`, now);
  }
  return labToast(
    patchLab(state, app, { running: true, startedAt: now, lines: [], step: 0 }),
    "Capturing USB bus 1",
    now,
    900,
  );
}

function usbAnalyzerSoft(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  const a = labState(state, app);
  if (slot === 1) return patchLab(state, app, { page: a.page === 0 ? 1 : 0 });
  if (slot === 3) {
    const next = patchLab(state, app, { lines: [], step: 0, startedAt: now });
    return labToast(next, "Packet log cleared", now, 800);
  }
  if (slot === 4) return usbAnalyzerToggleCapture(state, app, now);
  return null;
}

function usbAnalyzerPrimary(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  if (a.page === 0) {
    const dev = USB_DEVICES[clamp(Math.round(a.cursor), 0, USB_DEVICES.length - 1)];
    return labModal(state, dev.label, [
      `Port: ${dev.name}`,
      `VID:PID ${dev.vid}:${dev.pid}`,
      `Class ${dev.cls}`,
      `Speed ${dev.speed}`,
      `Endpoints ${dev.eps}`,
      `Power ${dev.power} · ${dev.driver}`,
    ]);
  }
  return usbAnalyzerToggleCapture(state, app, now);
}

function usbAnalyzerBack(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const a = labState(state, app);
  if (a.running) {
    return labToast(patchLab(state, app, { running: false }), "Capture stopped", now, 800);
  }
  if (a.page !== 0) return patchLab(state, app, { page: 0 });
  return null;
}

function usbAnalyzerTick(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const a = labState(state, app);
  if (!a.running) return null;
  const target = Math.floor((now - a.startedAt) / 140) + 1;
  if (target <= a.step) return null;
  const from = a.step + 1;
  const additions: string[] = [];
  const end = Math.min(target, from + 12);
  for (let seq = from; seq <= end; seq += 1) additions.push(usbPacketLine(seq));
  return patchLab(state, app, { lines: [...a.lines, ...additions].slice(-40), step: end });
}

// ---------------------------------------------------------------------------
// USB Audio Bridge
// ---------------------------------------------------------------------------

const AUDIO_RATES = ["48 kHz", "96 kHz", "192 kHz"];

function audioMenuDraw(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const app: LabAppId = "usbaudio";
  const a = labState(state, app);
  const f = flagsFor(state, app, [0]);
  const muted = f[0] === 1;
  breadcrumb(ctx, "< Apps > USB Audio Bridge");
  frameChamfer(ctx, 6, 31, 244, 36, { tl: 4, tr: 4, br: 4, bl: 4 }, 1, C.white, C.ink);
  text(ctx, "UAC2 GADGET", 13, 45, "title", C.mid);
  text(ctx, a.running ? "BRIDGED" : "IDLE", 13, 60, "active", C.ink);
  text(ctx, "USB-C2", 243, 45, "title", C.mid, "right");
  text(ctx, a.running ? "Host: Lab-PC" : "Host: -", 243, 60, "title", a.running ? C.ink : C.mid, "right", 120);
  if (a.running && now % 1200 < 700) fill(ctx, 102, 50, 4, 4, C.black);

  rule(ctx, 8, 248, 76, C.divider);
  text(ctx, "Sample rate", 10, 90, "title", C.mid);
  text(ctx, `‹ ${AUDIO_RATES[clamp(Math.round(a.value), 0, 2)]} ›`, 246, 90, "active", C.ink, "right");
  rule(ctx, 8, 248, 96, C.divider);
  text(ctx, "S16_LE · 2 ch · async", 10, 109, "title", C.ink, "left", 150);
  text(ctx, muted ? "MUTE" : a.running ? "STREAM" : "READY", 246, 109, "title", muted ? C.mid : C.ink, "right");

  const level = (phase: number) => {
    if (!a.running || muted) return 0;
    const mix = 0.42 + 0.28 * Math.sin(now / 170 + phase) + 0.18 * Math.sin(now / 57 + phase * 2.3);
    return clamp(mix, 0.03, 0.98);
  };
  const l = level(0.3);
  const r = level(1.8);
  text(ctx, "L", 8, 119, "title", C.mid);
  gauge(ctx, 20, 114, 176, 5, l);
  text(ctx, `${Math.round(l * 100)}%`, 246, 119, "title", C.mid, "right");
  text(ctx, "R", 8, 127, "title", C.mid);
  gauge(ctx, 20, 122, 176, 5, r);
  text(ctx, `${Math.round(r * 100)}%`, 246, 127, "title", C.mid, "right");
}

function audioDraw(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number): void {
  const a = labState(state, app);
  if (a.page === 0) {
    audioMenuDraw(ctx, state, now);
    return;
  }
  breadcrumb(ctx, "< Apps > USB Audio Bridge > Info");
  const f = flagsFor(state, app, [0]);
  const rows: Array<[string, string]> = [
    ["Codec", "Nuvoton NAU8822"],
    ["USB port", "USB-C2 device"],
    ["Gadget", "UAC2 · configfs"],
    ["Playback", "2 ch · S16_LE"],
    ["Capture", "2 ch · S16_LE"],
    ["Sample rate", a.running ? AUDIO_RATES[clamp(Math.round(a.value), 0, 2)] : "auto"],
    ["Routing", "PipeWire"],
    ["State", f[0] === 1 ? "muted" : a.running ? "streaming" : "idle"],
  ];
  rows.forEach(([label, value], i) => {
    pairLine(ctx, label, value, 40 + i * 12, C.mid, C.ink);
  });
}

function audioSoft(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  const a = labState(state, app);
  if (slot === 1) return patchLab(state, app, { page: a.page === 0 ? 1 : 0 });
  if (slot === 3) {
    const f = flagsFor(state, app, [0]);
    const muted = f[0] === 1 ? 0 : 1;
    const flags = [...f];
    flags[0] = muted;
    return labToast(patchLab(state, app, { flags }), muted === 1 ? "Audio muted" : "Audio unmuted", now, 800);
  }
  return null;
}

function audioPrimary(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  if (a.running) {
    return labToast(patchLab(state, app, { running: false }), "Bridge stopped", now, 900);
  }
  return labToast(patchLab(state, app, { running: true, startedAt: now }), "Bridge online · UAC2", now, 900);
}

function audioAdjust(state: DemoState, app: LabAppId, dir: -1 | 1, now: number): DemoState | null {
  const a = labState(state, app);
  if (a.page !== 0) return null;
  const rate = (clamp(Math.round(a.value), 0, 2) + dir + 3) % 3;
  return labToast(patchLab(state, app, { value: rate }), `Sample rate ${AUDIO_RATES[rate]}`, now);
}

function audioBack(state: DemoState, app: LabAppId): DemoState | null {
  const a = labState(state, app);
  if (a.page !== 0) return patchLab(state, app, { page: 0 });
  return null;
}

// ---------------------------------------------------------------------------
// USB BT Keyboard Touchpad
// ---------------------------------------------------------------------------

const KB_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"] as const;
const KB_FLAT = KB_ROWS.join("");

function kbFlags(state: DemoState, app: LabAppId): number[] {
  return flagsFor(state, app, [0, 0]);
}

function kbRowIndex(cursor: number): { row: number; col: number } {
  let col = clamp(Math.round(cursor), 0, KB_FLAT.length - 1);
  let row = 0;
  while (row < KB_ROWS.length - 1 && col >= KB_ROWS[row].length) {
    col -= KB_ROWS[row].length;
    row += 1;
  }
  return { row, col };
}

function kbFlatIndex(row: number, col: number): number {
  let index = 0;
  for (let r = 0; r < row; r += 1) index += KB_ROWS[r].length;
  return index + clamp(col, 0, KB_ROWS[row].length - 1);
}

function kbDrawHeader(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId): void {
  const a = labState(state, app);
  const link = kbFlags(state, app)[1];
  text(ctx, a.mode === 0 ? "USB HID" : "BT HID", 8, 25, "active", C.ink);
  const status = link === 1 ? "PAIRING" : link === 2 ? "CONNECTED" : "IDLE";
  text(ctx, status, 248, 25, "title", link === 2 ? C.ink : C.mid, "right");
  rule(ctx, 8, 248, 29, C.divider);
}

function kbDraw(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number): void {
  const a = labState(state, app);
  const f = kbFlags(state, app);
  kbDrawHeader(ctx, state, app);

  if (a.page === 0) {
    frameChamfer(ctx, 6, 33, 244, 27, { tl: 4, tr: 4, br: 4, bl: 4 }, 1, C.white, C.ink);
    const typed = a.text;
    if (typed) {
      text(ctx, typed, 13, 52, "title", C.ink, "left", 226);
    } else {
      text(ctx, "OK types · RUN pairs", 13, 52, "title", C.mid);
    }
    if (now % 1000 < 520) {
      const caretX = clamp(Math.round(13 + measure(ctx, typed, "title")) + 1, 13, 236);
      fill(ctx, caretX, 41, 1, 12, C.black);
    }
    const cursor = clamp(Math.round(a.cursor), 0, KB_FLAT.length - 1);
    let offset = 0;
    KB_ROWS.forEach((row, r) => {
      const rowY = 68 + r * 20;
      const keyW = 21;
      const gap = 2;
      const total = row.length * keyW + (row.length - 1) * gap;
      const startX = Math.round((256 - total) / 2);
      for (let c = 0; c < row.length; c += 1) {
        const index = offset + c;
        const x = startX + c * (keyW + gap);
        const selected = index === cursor;
        if (selected) {
          fill(ctx, x, rowY, keyW, 17, C.black);
          text(ctx, row[c], x + keyW / 2, rowY + 13, "title", C.white, "center");
        } else {
          frameChamfer(ctx, x, rowY, keyW, 17, { tl: 2, tr: 2, br: 2, bl: 2 }, 1, C.white, C.ink);
          text(ctx, row[c], x + keyW / 2, rowY + 13, "title", C.ink, "center");
        }
      }
      offset += row.length;
    });
    return;
  }

  if (a.page === 1) {
    frameChamfer(ctx, 27, 37, 202, 64, { tl: 4, tr: 4, br: 4, bl: 4 }, 1, C.white, C.ink);
    const px = Math.round(28 + (clamp(a.value, 0, 100) / 100) * 200);
    const py = Math.round(38 + (clamp(a.value2, 0, 100) / 100) * 62);
    rule(ctx, 29, 227, py, C.divider);
    fill(ctx, px, 39, 1, 60, C.divider);
    const clicking = now - f[0] < 260;
    fill(ctx, px - 3, py - 3, 6, 6, C.black);
    if (clicking) {
      frameChamfer(ctx, px - 7, py - 7, 14, 14, { tl: 3, tr: 3, br: 3, bl: 3 }, 1, C.white, C.ink);
      text(ctx, "CLICK", 35, 51, "title", C.ink);
    }
    text(ctx, "ARROWS MOVE · OK CLICK", 128, 119, "title", C.mid, "center", 240);
    text(ctx, `X ${Math.round(a.value)}%  Y ${Math.round(a.value2)}%`, 128, 127, "title", C.dim, "center", 240);
    return;
  }

  const link = f[1];
  const rows: Array<[string, string]> = [
    ["Transport", a.mode === 0 ? "USB HID gadget" : "Bluetooth HID"],
    ["Link", link === 2 ? "connected" : link === 1 ? "pairing..." : "idle"],
    ["Host", link === 2 ? (a.mode === 1 ? "Lab-PC-BT" : "Lab-PC-USB") : "-"],
    ["Report rate", a.mode === 0 ? "1000 Hz" : "125 Hz"],
    ["Device", a.mode === 0 ? "hid.usb0" : "hog / ble"],
    ["Battery", "87%"],
    ["Profile", "keyboard + mouse"],
    ["Media keys", "play · vol · mute"],
  ];
  rows.forEach(([label, value], i) => pairLine(ctx, label, value, 41 + i * 12, C.mid, C.ink));
}

function kbOpen(state: DemoState, app: LabAppId): DemoState {
  return patchLab(state, app, { page: 0, flags: kbFlags(state, app) });
}

function kbSoft(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  const a = labState(state, app);
  const f = kbFlags(state, app);
  if (slot === 1) return patchLab(state, app, { page: (a.page + 1) % 3 });
  if (slot === 3) {
    const mode = a.mode === 0 ? 1 : 0;
    const flags = [...f];
    flags[1] = 0;
    const next = patchLab(state, app, { mode, running: false, flags });
    return labToast(next, mode === 0 ? "Transport: USB HID" : "Transport: Bluetooth HID", now, 950);
  }
  if (slot === 4) {
    const flags = [...f];
    if (f[1] === 1) {
      return labToast(state, "Pairing in progress", now, 700);
    }
    if (f[1] === 2) {
      flags[1] = 0;
      return labToast(patchLab(state, app, { running: false, flags }), "Disconnected", now, 850);
    }
    flags[1] = 1;
    return labToast(
      patchLab(state, app, { running: true, startedAt: now, flags }),
      a.mode === 1 ? "BT pairing started" : "USB HID connecting",
      now,
      850,
    );
  }
  return null;
}

function kbPrimary(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  const f = kbFlags(state, app);
  if (a.page === 0) {
    if (f[1] !== 2) return labToast(state, "Pair first (RUN)", now, 850);
    if (a.text.length >= 20) return labToast(state, "Input buffer full", now, 800);
    const key = KB_FLAT[clamp(Math.round(a.cursor), 0, KB_FLAT.length - 1)];
    return patchLab(state, app, { text: a.text + key });
  }
  if (a.page === 1) {
    const flags = [...f];
    flags[0] = now;
    return patchLab(state, app, { flags });
  }
  return state;
}

function kbAdjust(state: DemoState, app: LabAppId, dir: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.page === 0) {
    const cursor = (clamp(Math.round(a.cursor), 0, KB_FLAT.length - 1) + dir + KB_FLAT.length) % KB_FLAT.length;
    return patchLab(state, app, { cursor });
  }
  if (a.page === 1) {
    return patchLab(state, app, { value: clamp(a.value + dir * 8, 0, 100) });
  }
  return null;
}

function kbVertical(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.page === 0) {
    const { row, col } = kbRowIndex(a.cursor);
    const nextRow = clamp(row + delta, 0, KB_ROWS.length - 1);
    const nextCol = clamp(col, 0, KB_ROWS[nextRow].length - 1);
    return patchLab(state, app, { cursor: kbFlatIndex(nextRow, nextCol) });
  }
  if (a.page === 1) {
    return patchLab(state, app, { value2: clamp(a.value2 + delta * 8, 0, 100) });
  }
  return null;
}

function kbBack(state: DemoState, app: LabAppId): DemoState | null {
  const a = labState(state, app);
  const f = kbFlags(state, app);
  if (f[1] === 1) {
    const flags = [...f];
    flags[1] = 0;
    return patchLab(state, app, { running: false, flags });
  }
  if (a.page !== 0) return patchLab(state, app, { page: 0 });
  return null;
}

function kbTick(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const a = labState(state, app);
  const f = kbFlags(state, app);
  if (f[1] !== 1 || now - a.startedAt < 900) return null;
  const flags = [...f];
  flags[1] = 2;
  return labToast(
    patchLab(state, app, { running: true, flags }),
    `Connected: ${a.mode === 1 ? "Lab-PC-BT" : "Lab-PC-USB"}`,
    now,
    950,
  );
}

// ---------------------------------------------------------------------------
// USB Device Bridge
// ---------------------------------------------------------------------------

interface BridgeDevice {
  name: string;
  vid: string;
  pid: string;
  speed: string;
  speedShort: string;
  cls: string;
  iface: string;
  driver: string;
  mode: string;
}

const BRIDGE_DEVICES: BridgeDevice[] = [
  { name: "USB Stick", vid: "0781", pid: "5583", speed: "5000 Mb/s", speedShort: "5G", cls: "Mass Storage", iface: "UAS · 32 GB", driver: "uas", mode: "proxy + log" },
  { name: "Debug Probe", vid: "2e8a", pid: "000c", speed: "480 Mb/s", speedShort: "480M", cls: "Vendor", iface: "CMSIS-DAP · SWD", driver: "usbfs", mode: "proxy" },
  { name: "GPIO Camera", vid: "0edc", pid: "0001", speed: "480 Mb/s", speedShort: "480M", cls: "Video (UVC)", iface: "256x144 grey", driver: "uvcvideo", mode: "proxy + log" },
  { name: "USB Ethernet", vid: "0bda", pid: "8153", speed: "5000 Mb/s", speedShort: "5G", cls: "Network (CDC)", iface: "RTL8153 · 1 Gb/s", driver: "r8152", mode: "proxy" },
];

function bridgeDraw(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number): void {
  const a = labState(state, app);
  const cursor = clamp(Math.round(a.cursor), 0, BRIDGE_DEVICES.length - 1);
  const dev = BRIDGE_DEVICES[cursor];
  const phase = a.running && a.step === 1 ? "ENUM" : a.running && a.step === 2 ? "BRIDGED" : "IDLE";
  const enumProgress = a.step === 1 ? clamp((now - a.startedAt) / 550, 0, 1) : 0;

  if (a.page === 1) {
    breadcrumb(ctx, "< Apps > USB Bridge > Info");
    const rows: Array<[string, string]> = [
      ["Device", dev.name],
      ["VID:PID", `${dev.vid}:${dev.pid}`],
      ["Class", dev.cls],
      ["Interface", dev.iface],
      ["Driver", dev.driver],
      ["Speed", dev.speed],
      ["Host port", "USB-C2 device"],
      ["Mode", dev.mode],
      ["State", phase.toLowerCase()],
    ];
    rows.forEach(([label, value], i) => pairLine(ctx, label, value, 40 + i * 11, C.mid, C.ink));
    return;
  }

  text(ctx, "< Apps > USB Device Bridge", 4, 25, "title", C.dim, "left", 186);
  text(ctx, phase, 250, 25, "title", phase === "BRIDGED" ? C.ink : C.mid, "right", 54);

  frameChamfer(ctx, 6, 29, 244, 31, { tl: 4, tr: 4, br: 4, bl: 4 }, 1, C.white, C.ink);
  text(ctx, dev.name, 13, 42, "active", C.ink, "left", 150);
  text(
    ctx,
    a.step === 1 ? `${Math.round(enumProgress * 100)}%` : a.step === 2 ? "link up" : "ready",
    243,
    42,
    "title",
    C.mid,
    "right",
    70,
  );
  text(ctx, `VID:PID ${dev.vid}:${dev.pid}`, 13, 55, "title", C.mid, "left", 128);
  if (a.step === 2 && a.running) {
    const sec = Math.max(0, (now - a.startedAt) / 1000);
    const rx = sec * 42.4;
    const tx = sec * 12.8;
    text(ctx, `RX ${rx.toFixed(0)}M TX ${tx.toFixed(0)}M`, 243, 55, "title", C.ink, "right", 108);
  } else {
    text(ctx, dev.speedShort, 243, 55, "title", C.mid, "right", 54);
  }

  text(ctx, `Targets · ${BRIDGE_DEVICES.length} · host USB-C2`, 8, 70, "title", C.mid, "left", 240);
  compactList(
    ctx,
    BRIDGE_DEVICES.map((d) => ({ label: d.name, status: d.speedShort })),
    cursor,
    74,
    14,
    160,
    50,
  );
}

function bridgeOpen(state: DemoState, app: LabAppId): DemoState {
  const a = labState(state, app);
  return patchLab(state, app, { page: 0, step: a.running ? a.step : 0 });
}

function bridgeSoftKey(state: DemoState, app: LabAppId, slot: number): DemoState | null {
  const a = labState(state, app);
  if (slot === 1) return patchLab(state, app, { page: a.page === 0 ? 1 : 0 });
  return null;
}

function bridgePrimary(state: DemoState, app: LabAppId, now: number): DemoState {
  const a = labState(state, app);
  if (a.running) {
    if (a.step === 1) return labToast(state, "Still enumerating", now, 800);
    return labToast(patchLab(state, app, { running: false, step: 0 }), "Bridge stopped", now, 900);
  }
  return labToast(
    patchLab(state, app, { running: true, step: 1, startedAt: now, value: clamp(Math.round(a.cursor), 0, BRIDGE_DEVICES.length - 1) }),
    "Enumerating device...",
    now,
    700,
  );
}

function bridgeAdjust(state: DemoState, app: LabAppId, dir: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.running) return null;
  const cursor = (clamp(Math.round(a.cursor), 0, BRIDGE_DEVICES.length - 1) + dir + BRIDGE_DEVICES.length) % BRIDGE_DEVICES.length;
  return patchLab(state, app, { cursor });
}

function bridgeVertical(state: DemoState, app: LabAppId, delta: -1 | 1): DemoState | null {
  const a = labState(state, app);
  if (a.running || a.page !== 0) return null;
  const cursor = (clamp(Math.round(a.cursor), 0, BRIDGE_DEVICES.length - 1) + delta + BRIDGE_DEVICES.length) % BRIDGE_DEVICES.length;
  return patchLab(state, app, { cursor });
}

function bridgeBack(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const a = labState(state, app);
  if (a.running) {
    return labToast(patchLab(state, app, { running: false, step: 0 }), "Bridge stopped", now, 800);
  }
  if (a.page !== 0) return patchLab(state, app, { page: 0 });
  return null;
}

function bridgeTick(state: DemoState, app: LabAppId, now: number): DemoState | null {
  const a = labState(state, app);
  if (!a.running || a.step !== 1) return null;
  if (now - a.startedAt < 550) return null;
  const next = patchLab(state, app, { step: 2, startedAt: now });
  return labToast(next, "Bridge online · USB-C2", now, 950);
}

// ---------------------------------------------------------------------------
// Module exports
// ---------------------------------------------------------------------------

export const computeModule: LabModule = {
  ids: ["doom", "python", "js", "usbanalyzer", "usbaudio", "usbkb", "usbdevice"],

  soft: (state, app) => {
    switch (app) {
      case "doom":
        return doomLabels(state);
      case "python":
      case "js":
        return runtimeSoft(state, app);
      case "usbanalyzer":
      case "usbaudio":
      case "usbkb":
      case "usbdevice":
        return usbSoft(state, app);
      default:
        return ["Close", "View", "Power", "Edit", "Run"];
    }
  },

  onOpen: (state, app, now) => {
    switch (app) {
      case "doom":
        return doomOpen(state, now);
      case "python":
      case "js":
        return runtimeOpen(state, app);
      case "usbanalyzer":
        return usbAnalyzerOpen(state, app, now);
      case "usbaudio":
        return patchLab(state, app, { page: 0 });
      case "usbkb":
        return kbOpen(state, app);
      case "usbdevice":
        return bridgeOpen(state, app);
      default:
        return state;
    }
  },

  onSoft: (state, app, slot, now) => {
    switch (app) {
      case "doom":
        return doomSoft(state, slot, now);
      case "python":
      case "js":
        return runtimeSoftKey(state, app, slot, now);
      case "usbanalyzer":
        return usbAnalyzerSoft(state, app, slot, now);
      case "usbaudio":
        return audioSoft(state, app, slot, now);
      case "usbkb":
        return kbSoft(state, app, slot, now);
      case "usbdevice":
        return bridgeSoftKey(state, app, slot);
      default:
        return null;
    }
  },

  onPrimary: (state, app, now) => {
    switch (app) {
      case "doom":
        return doomFire(state, now);
      case "python":
      case "js":
        return runtimeRunToggle(state, app, now);
      case "usbanalyzer":
        return usbAnalyzerPrimary(state, app, now);
      case "usbaudio":
        return audioPrimary(state, app, now);
      case "usbkb":
        return kbPrimary(state, app, now);
      case "usbdevice":
        return bridgePrimary(state, app, now);
      default:
        return null;
    }
  },

  onAdjust: (state, app, dir, now) => {
    switch (app) {
      case "doom":
        return doomAdjust(state, dir);
      case "python":
      case "js":
        return runtimeAdjust(state, app, dir);
      case "usbanalyzer":
        return usbAnalyzerAdjust(state, app, dir);
      case "usbaudio":
        return audioAdjust(state, app, dir, now);
      case "usbkb":
        return kbAdjust(state, app, dir);
      case "usbdevice":
        return bridgeAdjust(state, app, dir);
      default:
        return null;
    }
  },

  onVertical: (state, app, delta) => {
    switch (app) {
      case "doom":
        return doomMove(state, delta);
      case "python":
      case "js":
        return runtimeVertical(state, app, delta);
      case "usbanalyzer":
        return usbAnalyzerVertical(state, app, delta);
      case "usbaudio":
        return null;
      case "usbkb":
        return kbVertical(state, app, delta);
      case "usbdevice":
        return bridgeVertical(state, app, delta);
      default:
        return null;
    }
  },

  onBack: (state, app, now) => {
    switch (app) {
      case "doom":
        return null;
      case "python":
      case "js":
        return runtimeBack(state, app);
      case "usbanalyzer":
        return usbAnalyzerBack(state, app, now);
      case "usbaudio":
        return audioBack(state, app);
      case "usbkb":
        return kbBack(state, app);
      case "usbdevice":
        return bridgeBack(state, app, now);
      default:
        return null;
    }
  },

  onTick: (state, app, now) => {
    switch (app) {
      case "doom":
        return doomTick(state, now);
      case "python":
      case "js":
        return runtimeTick(state, app, now);
      case "usbanalyzer":
        return usbAnalyzerTick(state, app, now);
      case "usbaudio":
        return null;
      case "usbkb":
        return kbTick(state, app, now);
      case "usbdevice":
        return bridgeTick(state, app, now);
      default:
        return null;
    }
  },

  draw: (ctx, state, app, now) => {
    switch (app) {
      case "doom":
        doomDraw(ctx, state, now);
        break;
      case "python":
      case "js":
        runtimeDraw(ctx, state, app, now);
        break;
      case "usbanalyzer":
        usbAnalyzerDraw(ctx, state, now);
        break;
      case "usbaudio":
        audioDraw(ctx, state, app, now);
        break;
      case "usbkb":
        kbDraw(ctx, state, app, now);
        break;
      case "usbdevice":
        bridgeDraw(ctx, state, app, now);
        break;
      default:
        break;
    }
  },
};
