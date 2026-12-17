import { TV_SECTIONS, TV_SETTINGS_ROWS } from "./data";
import type { TvItem, TvScene } from "./data";
import type { DemoState } from "./types";

export const TV_W = 640;
export const TV_H = 360;

const BODY = '"Inter Variable", "Inter", system-ui, "Segoe UI", sans-serif';
const MONO = '"OpenMono", ui-monospace, "Courier New", monospace';
const ORANGE = "#ff8200";
const TEXT = "#f4f2ee";

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function setFont(ctx: CanvasRenderingContext2D, size: number, weight = 600, mono = false): void {
  ctx.font = `${weight} ${size}px ${mono ? MONO : BODY}`;
}

function ellipsize(ctx: CanvasRenderingContext2D, value: string, maxWidth: number): string {
  if (ctx.measureText(value).width <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  options: {
    weight?: number;
    align?: CanvasTextAlign;
    mono?: boolean;
    alpha?: number;
    maxWidth?: number;
    spacing?: number;
  } = {},
): void {
  setFont(ctx, size, options.weight ?? 600, options.mono ?? false);
  const prevAlign = ctx.textAlign;
  const prevAlpha = ctx.globalAlpha;
  if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;
  ctx.fillStyle = color;
  ctx.textAlign = options.align ?? "left";
  if (options.spacing !== undefined && "letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${options.spacing}px`;
  }
  const label = options.maxWidth ? ellipsize(ctx, value, options.maxWidth) : value;
  ctx.fillText(label, x, y);
  if (options.spacing !== undefined && "letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  }
  ctx.textAlign = prevAlign;
  ctx.globalAlpha = prevAlpha;
}

function rrPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function fillRound(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string): void {
  rrPath(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeRound(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
  lineWidth = 1,
): void {
  rrPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function clockLabel(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}:${String(m % 60).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }
  return `${m}:${String(r).padStart(2, "0")}`;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function linear(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>,
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  return grad;
}

function radial(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  stops: Array<[number, string]>,
): CanvasGradient {
  const grad = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  return grad;
}

// ---------------------------------------------------------------------------
// Procedural fanart, drawn in a 160x90 coordinate space.
// ---------------------------------------------------------------------------

function drawBunnyScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 11);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 70, [
    [0, "#65bdf7"],
    [0.7, "#b8e6ff"],
    [1, "#e8f7ff"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  ctx.fillStyle = radial(ctx, 132, 16, 1, 132, 16, 24, [
    [0, "rgba(255,250,210,0.95)"],
    [0.35, "rgba(255,239,160,0.55)"],
    [1, "rgba(255,239,160,0)"],
  ]);
  ctx.fillRect(100, 0, 60, 44);
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(132, 16, 7, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const cx = ((t * 3.5 + i * 47 + seed * 9) % 205) - 22;
    const cy = 13 + ((i * 13) % 17);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let j = 0; j < 3; j += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + j * 7, cy + (j % 2) * -2, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#7fb35a";
  ctx.beginPath();
  ctx.moveTo(-10, 64);
  ctx.quadraticCurveTo(46, 36, 100, 56);
  ctx.quadraticCurveTo(132, 46, 176, 62);
  ctx.lineTo(176, 92);
  ctx.lineTo(-10, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d9646";
  ctx.beginPath();
  ctx.moveTo(-10, 74);
  ctx.quadraticCurveTo(40, 56, 96, 68);
  ctx.quadraticCurveTo(134, 60, 176, 74);
  ctx.lineTo(176, 92);
  ctx.lineTo(-10, 92);
  ctx.closePath();
  ctx.fill();
  // Tree.
  ctx.fillStyle = "#5b3d25";
  ctx.fillRect(22, 42, 6, 30);
  ctx.fillStyle = "#3e7a37";
  for (const [cx, cy, r] of [
    [25, 38, 13],
    [14, 44, 10],
    [36, 45, 10],
    [25, 30, 10],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + Math.sin(t * 0.6 + cy) * 0.8, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#2f632d";
  ctx.beginPath();
  ctx.arc(20, 42, 7, 0, Math.PI * 2);
  ctx.arc(31, 41, 6, 0, Math.PI * 2);
  ctx.fill();
  // Bunny.
  const hop = Math.abs(Math.sin(t * 1.6)) * 2;
  ctx.fillStyle = "#efe3cb";
  ctx.beginPath();
  ctx.ellipse(96, 64 - hop, 12, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(105, 52 - hop, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(101, 40 - hop, 2.6, 8.5, -0.16, 0, Math.PI * 2);
  ctx.ellipse(109, 40 - hop, 2.6, 8.5, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e6a5a5";
  ctx.beginPath();
  ctx.ellipse(101, 40 - hop, 1.1, 5, -0.16, 0, Math.PI * 2);
  ctx.ellipse(109, 40 - hop, 1.1, 5, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath();
  ctx.arc(108, 51 - hop, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e58d8d";
  ctx.beginPath();
  ctx.arc(110.5, 54 - hop, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f7f0e1";
  ctx.beginPath();
  ctx.ellipse(84, 68 - hop, 4.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Butterflies.
  for (const [bx, by, col] of [
    [126, 46, "#ff9d3b"],
    [58, 42, "#ffe08a"],
  ] as const) {
    const fx = bx + Math.sin(t * 1.9 + bx) * 7;
    const fy = by + Math.cos(t * 2.3 + by) * 3.5;
    const flap = 0.4 + Math.abs(Math.sin(t * 11 + bx)) * 0.9;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(fx - 2.2, fy, 2.4, 1.3 * flap + 0.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(fx + 2.2, fy, 2.4, 1.3 * flap + 0.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flowers.
  for (let i = 0; i < 26; i += 1) {
    const fx = rand() * 160;
    const fy = 76 + rand() * 12;
    const col = ["#ffe27a", "#ff9fb0", "#ffffff", "#ffb347"][i % 4];
    ctx.fillStyle = "#3f7a36";
    ctx.fillRect(fx, fy, 0.6, 3.4);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(fx + Math.sin(t * 1.2 + i) * 0.4, fy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSintelScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 23);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 60, [
    [0, "#141b33"],
    [0.55, "#4c4168"],
    [1, "#c48370"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  for (let i = 0; i < 56; i += 1) {
    const x = rand() * 160;
    const y = rand() * 48;
    ctx.globalAlpha = 0.4 + rand() * 0.6;
    ctx.fillStyle = "#f2eadf";
    ctx.fillRect(x, y, 0.7, 0.7);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = radial(ctx, 128, 18, 1, 128, 18, 20, [
    [0, "rgba(240,244,255,0.95)"],
    [0.35, "rgba(190,210,245,0.4)"],
    [1, "rgba(190,210,245,0)"],
  ]);
  ctx.fillRect(104, 0, 56, 42);
  ctx.fillStyle = "#eef1f8";
  ctx.beginPath();
  ctx.arc(128, 18, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Far range.
  ctx.fillStyle = "#4b5574";
  ctx.beginPath();
  ctx.moveTo(-10, 62);
  ctx.lineTo(18, 34);
  ctx.lineTo(36, 48);
  ctx.lineTo(58, 24);
  ctx.lineTo(82, 50);
  ctx.lineTo(106, 30);
  ctx.lineTo(134, 52);
  ctx.lineTo(172, 36);
  ctx.lineTo(172, 92);
  ctx.lineTo(-10, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(240,244,255,0.8)";
  for (const [mx, my, mw] of [
    [58, 24, 12],
    [106, 30, 11],
    [18, 34, 9],
    [172, 36, 12],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + mw * 0.45, my + mw * 0.55);
    ctx.lineTo(mx + mw * 0.1, my + mw * 0.45);
    ctx.lineTo(mx - mw * 0.25, my + mw * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#2c364f";
  ctx.beginPath();
  ctx.moveTo(-10, 74);
  ctx.lineTo(26, 54);
  ctx.lineTo(54, 66);
  ctx.lineTo(86, 46);
  ctx.lineTo(118, 68);
  ctx.lineTo(150, 52);
  ctx.lineTo(172, 66);
  ctx.lineTo(172, 92);
  ctx.lineTo(-10, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#151b2c";
  ctx.beginPath();
  ctx.moveTo(-10, 92);
  ctx.lineTo(-10, 78);
  ctx.quadraticCurveTo(36, 64, 74, 76);
  ctx.quadraticCurveTo(116, 66, 172, 80);
  ctx.lineTo(172, 92);
  ctx.closePath();
  ctx.fill();
  // Snow.
  for (let i = 0; i < 44; i += 1) {
    const sx = (rand() * 170 + t * (4 + (i % 5)) * 1.4) % 170 - 5;
    const sy = (rand() * 90 + t * (5 + (i % 4) * 1.6)) % 92;
    ctx.fillStyle = "rgba(235,240,250,0.72)";
    ctx.beginPath();
    ctx.arc(sx, sy, 0.55 + (i % 3) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Campfire glow.
  const flicker = 0.75 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06;
  ctx.fillStyle = radial(ctx, 50, 74, 1, 50, 74, 24 * flicker, [
    [0, "rgba(255,170,70,0.55)"],
    [0.4, "rgba(255,120,40,0.2)"],
    [1, "rgba(255,120,40,0)"],
  ]);
  ctx.fillRect(24, 48, 54, 42);
  ctx.fillStyle = "#ffd27a";
  ctx.beginPath();
  ctx.ellipse(50, 76, 2.2, 4 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warrior silhouette with spear and scarf.
  ctx.fillStyle = "#0d111c";
  ctx.beginPath();
  ctx.ellipse(112, 74, 3.2, 8.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(112.5, 63, 2.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(109, 72, 2, 11);
  ctx.fillRect(113, 72, 2, 11);
  ctx.strokeStyle = "#0d111c";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(108, 58);
  ctx.lineTo(104, 80);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(108, 58);
  ctx.lineTo(111, 51);
  ctx.lineTo(113, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e47a3c";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(111, 64);
  ctx.quadraticCurveTo(120 + Math.sin(t * 4) * 2, 64 + Math.sin(t * 5) * 2, 127, 66 + Math.sin(t * 4.5) * 3);
  ctx.stroke();
}

function drawTearsScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 37);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 62, [
    [0, "#1d2553"],
    [0.45, "#7a3a70"],
    [0.78, "#d95d6d"],
    [1, "#ff9e5e"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  ctx.fillStyle = radial(ctx, 118, 48, 2, 118, 48, 36, [
    [0, "rgba(255,220,150,0.85)"],
    [0.4, "rgba(255,140,90,0.4)"],
    [1, "rgba(255,120,90,0)"],
  ]);
  ctx.fillRect(78, 10, 82, 56);
  ctx.fillStyle = "#ffe3a8";
  ctx.beginPath();
  ctx.arc(118, 46, 8, 0, Math.PI * 2);
  ctx.fill();
  // Skyline.
  ctx.fillStyle = "#1b1833";
  const buildings = [
    [4, 34, 14],
    [20, 44, 10],
    [32, 26, 12],
    [48, 40, 9],
    [60, 30, 13],
    [76, 46, 11],
    [90, 36, 9],
    [102, 44, 12],
    [118, 32, 10],
    [132, 42, 14],
    [148, 30, 12],
  ] as const;
  for (const [bx, by, bw] of buildings) {
    ctx.fillRect(bx, by, bw, 64 - by);
    ctx.fillRect(bx + bw / 2 - 0.7, by - 5, 1.4, 5);
  }
  // Bridge.
  ctx.strokeStyle = "#211c3a";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.quadraticCurveTo(84, 38, 160, 60);
  ctx.stroke();
  ctx.lineWidth = 0.8;
  for (let i = 12; i < 150; i += 10) {
    const top = 56 - Math.sin((i / 160) * Math.PI) * 12;
    ctx.beginPath();
    ctx.moveTo(i, top);
    ctx.lineTo(i, 62);
    ctx.stroke();
  }
  // Lit windows.
  for (let i = 0; i < 70; i += 1) {
    const x = 4 + Math.floor(rand() * 152);
    const y = 36 + Math.floor(rand() * 24);
    ctx.fillStyle = rand() > 0.55 ? "rgba(255,196,120,0.85)" : "rgba(120,200,255,0.55)";
    ctx.fillRect(x, y, 1.3, 1.8);
  }
  // Water.
  ctx.fillStyle = linear(ctx, 0, 62, 0, 90, [
    [0, "#3a2750"],
    [1, "#0f1226"],
  ]);
  ctx.fillRect(0, 62, 160, 28);
  for (let i = 0; i < 24; i += 1) {
    const y = 64 + (i % 9) * 2.8;
    const x = ((i * 19 + t * (i % 3 === 0 ? -6 : 5)) % 180) - 12;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,160,100,0.42)" : "rgba(130,190,255,0.22)";
    ctx.fillRect(x, y, 14 + (i % 2) * 14, 0.9);
  }
  // Robot drones.
  for (const [dx, dy, col] of [
    [34, 24, "#ff5b5b"],
    [138, 20, "#ffcf5b"],
  ] as const) {
    const px = dx + Math.sin(t * 0.7 + dx) * 8;
    const py = dy + Math.sin(t * 1.8 + dx) * 2.5;
    ctx.fillStyle = "#141222";
    ctx.beginPath();
    ctx.ellipse(px, py, 4.4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px + 1.5, py, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(20,18,34,0.5)";
    ctx.fillRect(px - 6, py - 4, 2.5, 0.7);
    ctx.fillRect(px + 4, py - 4, 2.5, 0.7);
  }
  // Zeppelin.
  const zx = ((t * 2.2 + seed * 11) % 210) - 30;
  ctx.fillStyle = "rgba(28,24,52,0.9)";
  ctx.beginPath();
  ctx.ellipse(zx, 17, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(zx - 2, 21, 5, 1.6);
  ctx.fillStyle = "rgba(255,170,90,0.8)";
  ctx.fillRect(zx - 4, 17.5, 8, 0.7);
}

function drawCosmosScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 41);
  ctx.fillStyle = "#050812";
  ctx.fillRect(0, 0, 160, 90);
  const nebulas: Array<[number, number, number, string]> = [
    [38, 34, 46, "rgba(34,180,150,0.35)"],
    [118, 24, 42, "rgba(160,60,190,0.32)"],
    [84, 58, 52, "rgba(40,90,200,0.32)"],
    [140, 66, 30, "rgba(255,110,70,0.22)"],
  ];
  for (const [nx, ny, nr, color] of nebulas) {
    ctx.fillStyle = radial(ctx, nx, ny, 1, nx, ny, nr, [
      [0, color],
      [1, "rgba(0,0,0,0)"],
    ]);
    ctx.fillRect(0, 0, 160, 90);
  }
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * 160;
    const y = rand() * 90;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.6 + rand() * 1.4) + i));
    ctx.fillStyle = `rgba(255,244,230,${(0.35 + twinkle * 0.65).toFixed(2)})`;
    const s = rand() > 0.86 ? 1.3 : 0.65;
    ctx.fillRect(x, y, s, s);
  }
  // Comet.
  const cx = ((t * 16 + 20) % 200) - 20;
  const cy = 14 + cx * 0.18;
  ctx.strokeStyle = "rgba(180,230,255,0.5)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 26, cy - 5);
  ctx.stroke();
  ctx.fillStyle = "#eaf8ff";
  ctx.beginPath();
  ctx.arc(cx, cy, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Ringed planet.
  const px = 112 + Math.sin(t * 0.2) * 2;
  const py = 34;
  ctx.fillStyle = radial(ctx, px - 6, py - 7, 2, px, py, 18, [
    [0, "#8fe0d8"],
    [0.45, "#2b7fa8"],
    [1, "#0c2246"],
  ]);
  ctx.beginPath();
  ctx.arc(px, py, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,206,150,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(px, py, 26, 6.2, -0.3, 0.05, Math.PI - 0.05);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,235,205,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(px, py, 21, 4.8, -0.3, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(px, py, 26, 6.2, -0.3, Math.PI - 0.05, Math.PI * 2 - 0.05);
  ctx.stroke();
  // Small moon.
  const mx = 30 + Math.sin(t * 0.4) * 3;
  ctx.fillStyle = "#d8c9b4";
  ctx.beginPath();
  ctx.arc(mx, 22, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(80,60,45,0.3)";
  ctx.beginPath();
  ctx.arc(mx - 1, 21, 0.9, 0, Math.PI * 2);
  ctx.arc(mx + 1.2, 23, 0.7, 0, Math.PI * 2);
  ctx.fill();
  // Dark foreground with sheep.
  ctx.fillStyle = "#03050c";
  ctx.beginPath();
  ctx.moveTo(-10, 92);
  ctx.quadraticCurveTo(36, 72, 86, 86);
  ctx.quadraticCurveTo(128, 80, 172, 88);
  ctx.lineTo(172, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e9e1d3";
  ctx.beginPath();
  ctx.ellipse(36, 80, 7, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(42, 77, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0a0a10";
  ctx.fillRect(32, 83, 1.1, 3.4);
  ctx.fillRect(39, 83, 1.1, 3.4);
  ctx.beginPath();
  ctx.arc(43, 76.4, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpringScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 53);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 62, [
    [0, "#7bc9f6"],
    [0.65, "#cfeeff"],
    [1, "#fff2cf"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  ctx.fillStyle = radial(ctx, 120, 18, 2, 120, 18, 26, [
    [0, "rgba(255,250,220,0.95)"],
    [0.3, "rgba(255,225,150,0.55)"],
    [1, "rgba(255,225,150,0)"],
  ]);
  ctx.fillRect(88, 0, 72, 50);
  ctx.fillStyle = "#fff8d6";
  ctx.beginPath();
  ctx.arc(120, 18, 8, 0, Math.PI * 2);
  ctx.fill();
  // Mountains.
  ctx.fillStyle = "#7487a8";
  ctx.beginPath();
  ctx.moveTo(-10, 58);
  ctx.lineTo(22, 28);
  ctx.lineTo(42, 44);
  ctx.lineTo(64, 22);
  ctx.lineTo(90, 48);
  ctx.lineTo(116, 30);
  ctx.lineTo(146, 52);
  ctx.lineTo(172, 36);
  ctx.lineTo(172, 72);
  ctx.lineTo(-10, 72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (const [mx, my, s] of [
    [22, 28, 10],
    [64, 22, 12],
    [116, 30, 9],
    [172, 36, 11],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + s * 0.52, my + s * 0.6);
    ctx.lineTo(mx + s * 0.12, my + s * 0.46);
    ctx.lineTo(mx - s * 0.2, my + s * 0.74);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#5c8f55";
  ctx.beginPath();
  ctx.moveTo(-10, 70);
  ctx.quadraticCurveTo(44, 52, 96, 66);
  ctx.quadraticCurveTo(134, 58, 172, 68);
  ctx.lineTo(172, 92);
  ctx.lineTo(-10, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#477a45";
  ctx.beginPath();
  ctx.moveTo(-10, 82);
  ctx.quadraticCurveTo(52, 68, 100, 80);
  ctx.quadraticCurveTo(138, 74, 172, 82);
  ctx.lineTo(172, 92);
  ctx.lineTo(-10, 92);
  ctx.closePath();
  ctx.fill();
  // River with moving highlights.
  ctx.strokeStyle = "rgba(200,240,255,0.9)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(96, 68);
  ctx.quadraticCurveTo(112, 76, 104, 92);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  for (let i = 0; i < 7; i += 1) {
    const yy = 70 + i * 3.2;
    ctx.beginPath();
    ctx.moveTo(99 + Math.sin(t * 3 + i) * 2.2, yy);
    ctx.lineTo(105 + Math.sin(t * 3 + i + 0.6) * 2, yy + 0.8);
    ctx.stroke();
  }
  // Flowers.
  for (let i = 0; i < 60; i += 1) {
    const fx = rand() * 160;
    const fy = 66 + rand() * 24;
    const col = ["#ffd45c", "#ff8d7c", "#ffffff", "#f7a7e6"][i % 4];
    ctx.strokeStyle = "#356b3a";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 3);
    ctx.lineTo(fx + Math.sin(t * 1.7 + i) * 0.5, fy);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(fx + Math.sin(t * 1.7 + i) * 0.5, fy - 0.4, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spirit swirl.
  for (let i = 0; i < 26; i += 1) {
    const a = t * 1.3 + i * 0.55;
    const radius = 6 + i * 1.15;
    const px = 104 + Math.cos(a) * radius * 0.7;
    const py = 38 + Math.sin(a * 1.3) * radius * 0.45;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,220,140,0.75)" : "rgba(170,255,220,0.65)";
    ctx.beginPath();
    ctx.arc(px, py, 1.4 - i * 0.03, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shepherd girl and dog silhouettes on hill.
  ctx.fillStyle = "#1f2b24";
  ctx.beginPath();
  ctx.ellipse(44, 74, 2, 5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(44.4, 67, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(43, 63);
  ctx.lineTo(52 + Math.sin(t * 4) * 1.5, 60);
  ctx.lineTo(44.5, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3a2c1d";
  ctx.beginPath();
  ctx.ellipse(54, 77, 3.6, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(57.5, 75.4, 1.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawAgentScene(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = linear(ctx, 0, 0, 0, 62, [
    [0, "#f4b153"],
    [0.45, "#e2683a"],
    [0.8, "#8d2f3e"],
    [1, "#3c1f37"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  ctx.fillStyle = radial(ctx, 46, 30, 2, 46, 30, 36, [
    [0, "rgba(255,244,200,0.95)"],
    [0.35, "rgba(255,210,130,0.45)"],
    [1, "rgba(255,210,130,0)"],
  ]);
  ctx.fillRect(10, 0, 78, 70);
  ctx.fillStyle = "#fff2c8";
  ctx.beginPath();
  ctx.arc(46, 30, 11, 0, Math.PI * 2);
  ctx.fill();
  // Radar rings.
  const rx = 124;
  const ry = 24;
  ctx.strokeStyle = "rgba(30,18,30,0.55)";
  ctx.lineWidth = 0.7;
  for (const r of [7, 13, 19]) {
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const sweep = t * 1.8;
  ctx.strokeStyle = "rgba(255,230,170,0.85)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx + Math.cos(sweep) * 19, ry + Math.sin(sweep) * 19);
  ctx.stroke();
  // City silhouettes.
  ctx.fillStyle = "#2b1728";
  const blocks = [
    [0, 46, 18, 6],
    [22, 40, 14, 0],
    [40, 52, 20, 4],
    [64, 42, 12, 8],
    [80, 50, 18, 0],
    [102, 44, 12, 6],
    [120, 48, 16, 4],
    [140, 40, 14, 7],
  ] as const;
  for (const [bx, by, bw, tower] of blocks) {
    ctx.fillRect(bx, by, bw, 64 - by);
    if (tower > 0) {
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by, tower, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(bx + bw / 2 - 0.8, by - tower - 5, 1.6, 5);
    }
  }
  // Windows.
  ctx.fillStyle = "rgba(255,205,120,0.8)";
  for (let i = 0; i < 40; i += 1) {
    const x = 4 + ((i * 37) % 150);
    const y = 48 + ((i * 13) % 14);
    ctx.fillRect(x, y, 1.4, 1);
  }
  // Barbershop.
  ctx.fillStyle = "#3a1a2b";
  ctx.fillRect(70, 46, 28, 20);
  ctx.fillStyle = "#f0e0c8";
  ctx.fillRect(81, 62, 7, 10);
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "#e04a3c" : "#f4efe2";
    ctx.beginPath();
    ctx.arc(84.5, 65 + i * 1.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? "#f4efe2" : "#3b6ac7";
    ctx.beginPath();
    ctx.arc(84.5, 65 + i * 1.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground.
  ctx.fillStyle = "#1a0f1f";
  ctx.fillRect(0, 64, 160, 26);
  ctx.fillStyle = "rgba(255,170,90,0.25)";
  for (let i = 0; i < 12; i += 1) {
    ctx.fillRect((i * 29 + 4) % 160, 68 + (i % 4) * 4, 12, 1);
  }
  // Plane with trailing line.
  const fx = ((t * 22 + 40) % 220) - 30;
  const fy = 16 + Math.sin(t * 0.7) * 4;
  ctx.strokeStyle = "rgba(255,245,225,0.65)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(fx - 22, fy + 3);
  ctx.lineTo(fx, fy);
  ctx.stroke();
  ctx.fillStyle = "#1a1020";
  ctx.beginPath();
  ctx.moveTo(fx, fy - 1.4);
  ctx.lineTo(fx + 7, fy);
  ctx.lineTo(fx, fy + 1.4);
  ctx.closePath();
  ctx.fill();
  // Letterbox bars.
  ctx.fillStyle = "rgba(10,6,12,0.82)";
  ctx.fillRect(0, 0, 160, 5);
  ctx.fillRect(0, 85, 160, 5);
}

function drawAuroraScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 61);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 60, [
    [0, "#03101f"],
    [0.6, "#082942"],
    [1, "#0d3a4f"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  for (let i = 0; i < 70; i += 1) {
    const x = rand() * 160;
    const y = rand() * 52;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + rand()) + i));
    ctx.fillStyle = `rgba(225,240,255,${(0.3 + tw * 0.6).toFixed(2)})`;
    ctx.fillRect(x, y, 0.7, 0.7);
  }
  // Aurora ribbons.
  const ribbons: Array<[number, string, number]> = [
    [0, "rgba(64,255,190,0.38)", 0.9],
    [1, "rgba(120,110,255,0.28)", 1.25],
    [2, "rgba(255,150,220,0.16)", 1.6],
  ];
  ribbons.forEach(([idx, color, speed], index) => {
    const base = 24 + index * 9;
    ctx.beginPath();
    for (let x = -4; x <= 164; x += 4) {
      const y = base + Math.sin(x * 0.055 + t * speed + idx * 1.8) * 9 + Math.sin(x * 0.12 - t * 0.6 + idx) * 3;
      if (x === -4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = 164; x >= -4; x -= 4) {
      const y =
        base +
        17 +
        Math.sin(x * 0.05 + t * speed * 0.8 + idx * 2.2) * 11 +
        Math.cos(x * 0.09 + t * 0.5) * 4;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = radial(ctx, 80, base + 8, 2, 80, base + 8, 90, [
      [0, color],
      [0.65, color.replace(/0\.\d+\)$/, "0.12)")],
      [1, "rgba(0,0,0,0)"],
    ]);
    ctx.fill();
    ctx.strokeStyle = color.replace(/0\.\d+\)$/, "0.5)");
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = -4; x <= 164; x += 4) {
      const y = base + Math.sin(x * 0.055 + t * speed + idx * 1.8) * 9 + Math.sin(x * 0.12 - t * 0.6 + idx) * 3;
      if (x === -4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
  // Mountains.
  ctx.fillStyle = "#0a1524";
  ctx.beginPath();
  ctx.moveTo(-10, 74);
  ctx.lineTo(14, 52);
  ctx.lineTo(32, 63);
  ctx.lineTo(52, 44);
  ctx.lineTo(74, 62);
  ctx.lineTo(98, 50);
  ctx.lineTo(122, 64);
  ctx.lineTo(148, 48);
  ctx.lineTo(172, 64);
  ctx.lineTo(172, 80);
  ctx.lineTo(-10, 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(220,235,250,0.35)";
  for (const [mx, my, s] of [
    [14, 52, 8],
    [52, 44, 9],
    [98, 50, 7],
    [148, 48, 10],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + s * 0.5, my + s * 0.6);
    ctx.lineTo(mx + s * 0.1, my + s * 0.5);
    ctx.lineTo(mx - s * 0.2, my + s * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  // Lake.
  ctx.fillStyle = linear(ctx, 0, 76, 0, 92, [
    [0, "#082a3c"],
    [1, "#03101c"],
  ]);
  ctx.fillRect(0, 76, 160, 16);
  for (let i = 0; i < 18; i += 1) {
    const y = 78 + (i % 6) * 2.2;
    const x = ((i * 23 + Math.sin(t * 1.8 + i) * 10) % 170) - 5;
    ctx.fillStyle = i % 3 === 0 ? "rgba(80,255,200,0.35)" : "rgba(140,150,255,0.22)";
    ctx.fillRect(x, y, 18 + (i % 3) * 9, 0.8);
  }
  // Pine silhouettes.
  ctx.fillStyle = "#030b14";
  for (const [px, ph] of [
    [8, 16],
    [15, 12],
    [146, 15],
    [152, 19],
    [159, 12],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(px, 80 - ph);
    ctx.lineTo(px + 5, 80);
    ctx.lineTo(px - 5, 80);
    ctx.closePath();
    ctx.fill();
  }
}

function drawValleyScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 67);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 56, [
    [0, "#261c45"],
    [0.5, "#8a3f5a"],
    [0.8, "#e0784c"],
    [1, "#ffd28f"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  const sunY = 43 + Math.sin(t * 0.2) * 1.2;
  ctx.fillStyle = radial(ctx, 102, sunY, 1, 102, sunY, 34, [
    [0, "rgba(255,245,200,0.95)"],
    [0.28, "rgba(255,200,120,0.5)"],
    [1, "rgba(255,180,100,0)"],
  ]);
  ctx.fillRect(60, 6, 84, 58);
  ctx.fillStyle = "#fff0c4";
  ctx.beginPath();
  ctx.arc(102, sunY, 8.5, 0, Math.PI * 2);
  ctx.fill();
  // Lit clouds.
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 43 + t * 1.2) % 190) - 15;
    const cy = 12 + i * 6;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,190,140,0.55)" : "rgba(230,140,140,0.4)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 16, 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, cy - 2.4, 10, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mountains.
  ctx.fillStyle = "#4b3c6c";
  ctx.beginPath();
  ctx.moveTo(-10, 60);
  ctx.lineTo(18, 40);
  ctx.lineTo(40, 51);
  ctx.lineTo(66, 34);
  ctx.lineTo(92, 52);
  ctx.lineTo(120, 38);
  ctx.lineTo(148, 52);
  ctx.lineTo(172, 42);
  ctx.lineTo(172, 66);
  ctx.lineTo(-10, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2f2a52";
  ctx.beginPath();
  ctx.moveTo(-10, 66);
  ctx.lineTo(24, 50);
  ctx.lineTo(52, 60);
  ctx.lineTo(82, 46);
  ctx.lineTo(110, 60);
  ctx.lineTo(138, 48);
  ctx.lineTo(172, 58);
  ctx.lineTo(172, 72);
  ctx.lineTo(-10, 72);
  ctx.closePath();
  ctx.fill();
  // Mist.
  ctx.fillStyle = "rgba(255,210,170,0.16)";
  for (let i = 0; i < 4; i += 1) {
    const mx = ((i * 52 + t * 2) % 200) - 20;
    ctx.beginPath();
    ctx.ellipse(mx, 64 + i * 1.6, 46, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lake.
  ctx.fillStyle = linear(ctx, 0, 68, 0, 92, [
    [0, "#5a4a76"],
    [0.4, "#2d3158"],
    [1, "#151b36"],
  ]);
  ctx.fillRect(0, 68, 160, 22);
  for (let i = 0; i < 14; i += 1) {
    const y = 70 + i * 1.5;
    const w = 8 + i * 1.4;
    ctx.fillStyle = "rgba(255,208,140,0.55)";
    const shimmer = Math.sin(t * 2.4 + i * 0.8) * 3;
    ctx.fillRect(102 - w / 2 + shimmer, y, w, 0.8);
  }
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = "rgba(180,200,255,0.16)";
    const mx = rand() * 160;
    ctx.fillRect(mx, 72 + (i % 5) * 3, 12, 0.7);
  }
  // Foreground pines.
  ctx.fillStyle = "#110f20";
  for (const [px, ph, pw] of [
    [10, 26, 7],
    [22, 20, 6],
    [146, 24, 7],
    [158, 30, 8],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(px, 92 - ph);
    ctx.lineTo(px + pw, 92);
    ctx.lineTo(px - pw, 92);
    ctx.closePath();
    ctx.fill();
  }
  // Birds.
  ctx.strokeStyle = "rgba(30,22,42,0.75)";
  ctx.lineWidth = 0.8;
  for (const [bx, by, phase] of [
    [40, 28, 0],
    [50, 24, 1.4],
    [60, 29, 2.6],
  ] as const) {
    const flap = Math.sin(t * 4 + phase) * 1.4;
    ctx.beginPath();
    ctx.moveTo(bx - 3, by + flap);
    ctx.quadraticCurveTo(bx, by - 1.4, bx + 3, by + flap);
    ctx.stroke();
  }
}

function drawCityScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 73);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 64, [
    [0, "#050814"],
    [0.55, "#121b3a"],
    [1, "#2a2650"],
  ]);
  ctx.fillRect(0, 0, 160, 90);
  // Moon.
  ctx.fillStyle = radial(ctx, 128, 15, 1, 128, 15, 16, [
    [0, "rgba(240,230,210,0.9)"],
    [0.4, "rgba(200,190,220,0.25)"],
    [1, "rgba(200,190,220,0)"],
  ]);
  ctx.fillRect(112, 0, 48, 32);
  ctx.fillStyle = "#e6ddcc";
  ctx.beginPath();
  ctx.arc(128, 15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Buildings back layer.
  ctx.fillStyle = "#0d1330";
  for (let i = 0; i < 14; i += 1) {
    const bw = 10 + Math.floor(rand() * 8);
    const bh = 18 + Math.floor(rand() * 28);
    ctx.fillRect(i * 12 - 4, 64 - bh, bw, bh);
  }
  // Buildings front layer.
  const signs: Array<[number, number, string]> = [];
  for (let i = 0; i < 11; i += 1) {
    const bw = 12 + Math.floor(rand() * 10);
    const bh = 16 + Math.floor(rand() * 34);
    const bx = i * 15 - 4;
    const by = 66 - bh;
    ctx.fillStyle = "#070b1d";
    ctx.fillRect(bx, by, bw, bh + 2);
    const cols = Math.floor(bw / 4);
    const rows = Math.floor(bh / 4);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (rand() > 0.52) continue;
        const col = rand();
        ctx.fillStyle =
          col > 0.72 ? "rgba(255,150,60,0.9)" : col > 0.4 ? "rgba(255,205,130,0.8)" : "rgba(110,200,255,0.75)";
        ctx.fillRect(bx + 2 + c * 4, by + 3 + r * 4, 1.8, 1.8);
      }
    }
    if (rand() > 0.55) {
      signs.push([bx + bw / 2, by + 5, rand() > 0.5 ? "#ff5fa2" : "#ffb000"]);
    }
  }
  // Neon signs.
  for (const [sx, sy, col] of signs) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3 + sx);
    ctx.strokeStyle = col;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(sx - 4, sy - 5, 8, 10);
    ctx.fillStyle = col;
    ctx.fillRect(sx - 2.4, sy - 3.2, 4.8, 1.2);
    ctx.fillRect(sx - 2.4, sy - 0.6, 3.2, 1);
    ctx.fillRect(sx - 2.4, sy + 2, 4.8, 1.2);
    ctx.globalAlpha = 1;
  }
  // Street.
  ctx.fillStyle = linear(ctx, 0, 66, 0, 92, [
    [0, "#10142c"],
    [1, "#05070f"],
  ]);
  ctx.fillRect(0, 66, 160, 24);
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 29 + 10) % 160;
    const col = i % 3 === 0 ? "rgba(255,120,170,0.35)" : i % 3 === 1 ? "rgba(255,170,70,0.35)" : "rgba(90,190,255,0.3)";
    ctx.fillStyle = col;
    ctx.fillRect(x, 68 + (i % 6) * 2.6, 3 + (i % 3) * 1.4, 12 - (i % 4) * 2);
  }
  // Moving cars.
  for (const [cy, speed, col, dir] of [
    [72, 14, "#ffd28a", 1],
    [79, 20, "#ff5050", -1],
    [86, 11, "#e8f3ff", 1],
  ] as const) {
    const span = 200;
    const raw = (t * speed + (dir > 0 ? 0 : 90)) % span;
    const cx = dir > 0 ? raw - 20 : 180 - raw;
    ctx.fillStyle = col;
    ctx.fillRect(cx, cy, 9, 1.6);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillRect(dir > 0 ? cx + 9 : cx - 1, cy + 0.4, 3, 0.8);
  }
  // Rain.
  ctx.strokeStyle = "rgba(180,210,255,0.25)";
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 42; i += 1) {
    const rx = (rand() * 180 + t * 18) % 180 - 10;
    const ry = (rand() * 96 + t * 42) % 96 - 4;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 1.6, ry + 4.2);
    ctx.stroke();
  }
}

function drawOceanScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 79);
  ctx.fillStyle = linear(ctx, 0, 0, 0, 46, [
    [0, "#5fb8dc"],
    [0.55, "#a9dcec"],
    [1, "#f7e7bf"],
  ]);
  ctx.fillRect(0, 0, 160, 52);
  ctx.fillStyle = radial(ctx, 116, 26, 1, 116, 26, 30, [
    [0, "rgba(255,246,205,0.95)"],
    [0.3, "rgba(255,220,150,0.45)"],
    [1, "rgba(255,210,140,0)"],
  ]);
  ctx.fillRect(86, 0, 60, 56);
  ctx.fillStyle = "#fff3c9";
  ctx.beginPath();
  ctx.arc(116, 26, 7.5, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 64 + t * 2.2 + seed * 7) % 210) - 24;
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    for (let j = 0; j < 3; j += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + j * 9, 14 + i * 5 + (j % 2) * -2, 10, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sea.
  ctx.fillStyle = linear(ctx, 0, 48, 0, 92, [
    [0, "#1f88a4"],
    [0.5, "#12647f"],
    [1, "#082f45"],
  ]);
  ctx.fillRect(0, 48, 160, 44);
  // Sun reflection.
  for (let i = 0; i < 12; i += 1) {
    const y = 50 + i * 3.2;
    const w = 6 + i * 2.4;
    ctx.fillStyle = "rgba(255,235,180,0.5)";
    ctx.fillRect(116 - w / 2 + Math.sin(t * 2 + i) * 2.5, y, w, 1);
  }
  // Waves.
  for (let row = 0; row < 10; row += 1) {
    const y = 52 + row * 4;
    ctx.strokeStyle = row < 4 ? "rgba(190,235,250,0.32)" : "rgba(190,235,250,0.2)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = -6; x <= 166; x += 5) {
      const yy = y + Math.sin(x * 0.1 + t * (1.2 + row * 0.15) + row) * 1.1;
      if (x === -6) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 22; i += 1) {
    const fx = rand() * 160;
    const fy = 55 + rand() * 34;
    ctx.fillStyle = "rgba(220,245,255,0.35)";
    ctx.fillRect(fx + Math.sin(t * 1.6 + i) * 3, fy, 4 + (i % 3) * 2, 0.6);
  }
  // Headland cliff.
  ctx.fillStyle = "#1b2a33";
  ctx.beginPath();
  ctx.moveTo(118, 92);
  ctx.lineTo(122, 66);
  ctx.lineTo(132, 58);
  ctx.lineTo(140, 62);
  ctx.lineTo(148, 54);
  ctx.lineTo(160, 50);
  ctx.lineTo(172, 48);
  ctx.lineTo(172, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2b3d3f";
  ctx.beginPath();
  ctx.moveTo(132, 58);
  ctx.lineTo(140, 62);
  ctx.lineTo(148, 54);
  ctx.lineTo(156, 56);
  ctx.lineTo(150, 66);
  ctx.lineTo(138, 72);
  ctx.closePath();
  ctx.fill();
  // Lighthouse.
  ctx.fillStyle = "#f1ece0";
  ctx.beginPath();
  ctx.moveTo(146, 55);
  ctx.lineTo(148, 32);
  ctx.lineTo(153, 32);
  ctx.lineTo(155, 55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d64a3a";
  ctx.fillRect(147.2, 39, 6.2, 3.4);
  ctx.fillRect(147.8, 47, 5.2, 3.2);
  ctx.fillStyle = "#1b2a33";
  ctx.fillRect(146.6, 29.4, 8.2, 2.6);
  const beam = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.9));
  ctx.strokeStyle = `rgba(255,238,180,${(0.5 * beam).toFixed(2)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(146.5, 31);
  ctx.lineTo(96 - Math.sin(t * 0.3) * 6, 20);
  ctx.stroke();
  // Gulls.
  ctx.strokeStyle = "rgba(20,40,55,0.8)";
  ctx.lineWidth = 0.75;
  for (const [gx, gy, ph] of [
    [36, 26, 0],
    [48, 20, 1.7],
    [58, 30, 3.1],
  ] as const) {
    const flap = Math.sin(t * 5 + ph) * 1.5;
    ctx.beginPath();
    ctx.moveTo(gx - 3, gy + flap);
    ctx.quadraticCurveTo(gx, gy - 1.6, gx + 3, gy + flap);
    ctx.stroke();
  }
}

function drawOrbitScene(ctx: CanvasRenderingContext2D, t: number, seed: number): void {
  const rand = rng(seed + 83);
  ctx.fillStyle = "#02040c";
  ctx.fillRect(0, 0, 160, 90);
  for (let i = 0; i < 110; i += 1) {
    const x = rand() * 160;
    const y = rand() * 90;
    const s = rand() > 0.88 ? 1.3 : 0.65;
    const tw = 0.55 + 0.45 * Math.sin(t * (0.3 + rand() * 0.9) + i);
    ctx.fillStyle = `rgba(225,238,255,${(0.25 + 0.65 * Math.abs(tw)).toFixed(2)})`;
    ctx.fillRect(x, y, s, s);
  }
  // Sun flare.
  ctx.fillStyle = radial(ctx, 18, 16, 1, 18, 16, 34, [
    [0, "rgba(255,250,225,0.9)"],
    [0.25, "rgba(255,200,120,0.35)"],
    [1, "rgba(255,180,100,0)"],
  ]);
  ctx.fillRect(0, 0, 54, 52);
  ctx.fillStyle = "#fff7dd";
  ctx.beginPath();
  ctx.arc(18, 16, 3.6, 0, Math.PI * 2);
  ctx.fill();
  // Planet arc.
  ctx.fillStyle = radial(ctx, 96, 200, 80, 82, 166, 160, [
    [0, "#4fc3d9"],
    [0.4, "#1d6aa0"],
    [0.75, "#0d3766"],
    [1, "#04142e"],
  ]);
  ctx.beginPath();
  ctx.arc(80, 192, 142, Math.PI, Math.PI * 2);
  ctx.fill();
  // Atmosphere glow.
  ctx.strokeStyle = "rgba(120,210,255,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(80, 192, 143, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = "rgba(120,210,255,0.18)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(80, 192, 146, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  // Continents.
  ctx.save();
  ctx.beginPath();
  ctx.arc(80, 192, 141, Math.PI, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(80,170,110,0.75)";
  const land: Array<[number, number, number, number]> = [
    [26, 68, 16, 7],
    [46, 74, 10, 5],
    [96, 60, 22, 8],
    [112, 68, 12, 6],
    [132, 56, 10, 4],
  ];
  for (const [lx, ly, lw, lh] of land) {
    ctx.beginPath();
    ctx.ellipse(lx + Math.sin(t * 0.08) * 2, ly, lw, lh, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(58, 50, 16, 3, -0.1, 0, Math.PI * 2);
  ctx.ellipse(120, 44, 12, 2.4, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // Cloud swirls.
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const cy = 58 + i * 7;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.quadraticCurveTo(60 + Math.sin(t * 0.2 + i) * 6, cy + 4, 100, cy);
    ctx.quadraticCurveTo(130, cy - 3, 152, cy + 2);
    ctx.stroke();
  }
  ctx.restore();
  // Satellite.
  const sx = ((t * 9 + 26) % 220) - 30;
  const sy = 34 - Math.sin((sx / 220) * Math.PI) * 12;
  ctx.fillStyle = "#d7dde8";
  ctx.fillRect(sx - 3, sy - 3, 6, 6);
  ctx.fillStyle = "#3669c9";
  ctx.fillRect(sx - 12, sy - 2.4, 7, 4.8);
  ctx.fillRect(sx + 5, sy - 2.4, 7, 4.8);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 0.6;
  ctx.strokeRect(sx - 3, sy - 3, 6, 6);
}

function drawSynthScene(ctx: CanvasRenderingContext2D, t: number): void {
  const horizon = 56;
  ctx.fillStyle = linear(ctx, 0, 0, 0, horizon, [
    [0, "#14092c"],
    [0.35, "#4b1b5e"],
    [0.68, "#c33863"],
    [1, "#ff9a4a"],
  ]);
  ctx.fillRect(0, 0, 160, horizon + 1);
  // Stars.
  for (let i = 0; i < 34; i += 1) {
    const x = (i * 47) % 160;
    const y = (i * 17) % 28;
    ctx.fillStyle = `rgba(255,235,220,${(0.25 + 0.5 * Math.abs(Math.sin(t * 1.2 + i))).toFixed(2)})`;
    ctx.fillRect(x, y, 0.7, 0.7);
  }
  // Striped sun.
  const sunX = 80;
  const sunY = 42;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 21, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = linear(ctx, 0, sunY - 21, 0, sunY + 21, [
    [0, "#fff2a8"],
    [0.4, "#ffb347"],
    [0.75, "#ff5e6c"],
    [1, "#b52a8c"],
  ]);
  ctx.fillRect(sunX - 22, sunY - 22, 44, 44);
  ctx.fillStyle = "#2a0f45";
  for (let i = 0; i < 7; i += 1) {
    const gapH = 0.9 + i * 0.42;
    ctx.fillRect(sunX - 22, sunY + 2 + i * 3.1, 44, gapH);
  }
  ctx.restore();
  // Mountain silhouettes.
  ctx.fillStyle = "#1c0c35";
  ctx.beginPath();
  ctx.moveTo(-10, horizon + 1);
  ctx.lineTo(8, 42);
  ctx.lineTo(24, 50);
  ctx.lineTo(40, 38);
  ctx.lineTo(58, horizon + 1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(102, horizon + 1);
  ctx.lineTo(122, 40);
  ctx.lineTo(138, 48);
  ctx.lineTo(152, 36);
  ctx.lineTo(172, horizon + 1);
  ctx.closePath();
  ctx.fill();
  // Grid floor.
  ctx.fillStyle = linear(ctx, 0, horizon, 0, 90, [
    [0, "#1c0a3c"],
    [1, "#08040f"],
  ]);
  ctx.fillRect(0, horizon, 160, 34);
  // Perspective lines.
  ctx.strokeStyle = "rgba(255,80,190,0.55)";
  ctx.lineWidth = 0.8;
  for (let i = -10; i <= 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(80, horizon);
    ctx.lineTo(80 + i * 26, 92);
    ctx.stroke();
  }
  // Horizontal moving lines.
  const offset = (t * 0.55) % 1;
  for (let i = 0; i < 13; i += 1) {
    const p = (i + offset) / 13;
    const y = horizon + p * p * 36 + p * 2;
    ctx.strokeStyle = `rgba(90,220,255,${(0.16 + p * 0.5).toFixed(2)})`;
    ctx.lineWidth = 0.7 + p * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(160, y);
    ctx.stroke();
  }
  // Horizon glow.
  ctx.fillStyle = "rgba(255,140,80,0.35)";
  ctx.fillRect(0, horizon - 1, 160, 2);
}

function drawSceneBase(ctx: CanvasRenderingContext2D, scene: TvScene, t: number, seed: number): void {
  switch (scene) {
    case "bunny":
      drawBunnyScene(ctx, t, seed);
      break;
    case "sintel":
      drawSintelScene(ctx, t, seed);
      break;
    case "tears":
      drawTearsScene(ctx, t, seed);
      break;
    case "cosmos":
      drawCosmosScene(ctx, t, seed);
      break;
    case "spring":
      drawSpringScene(ctx, t, seed);
      break;
    case "agent":
      drawAgentScene(ctx, t);
      break;
    case "aurora":
      drawAuroraScene(ctx, t, seed);
      break;
    case "valley":
      drawValleyScene(ctx, t, seed);
      break;
    case "city":
      drawCityScene(ctx, t, seed);
      break;
    case "ocean":
      drawOceanScene(ctx, t, seed);
      break;
    case "orbit":
      drawOrbitScene(ctx, t, seed);
      break;
    case "synth":
    default:
      drawSynthScene(ctx, t);
  }
}

export function drawTvScene(
  ctx: CanvasRenderingContext2D,
  scene: TvScene,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  seed = 0,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(w / 160, h / 90);
  drawSceneBase(ctx, scene, t, seed);
  ctx.restore();
}

function seedFor(index: number): number {
  return 7 + index * 29;
}

// ---------------------------------------------------------------------------
// Kodi-style TV interface
// ---------------------------------------------------------------------------

function drawSectionIcon(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, color: string, active: boolean): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.4;
  if (id === "movies") {
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 4.5);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x + 2, y + 4.5);
    ctx.closePath();
    ctx.fill();
  } else if (id === "series") {
    ctx.strokeRect(x, y - 4.5, 10, 7);
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 4);
    ctx.lineTo(x + 7, y + 4);
    ctx.moveTo(x + 5, y + 2.5);
    ctx.lineTo(x + 5, y + 4);
    ctx.stroke();
  } else if (id === "music") {
    ctx.beginPath();
    ctx.arc(x + 2.6, y + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 4, y - 5, 1.3, 8.2);
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 5);
    ctx.quadraticCurveTo(x + 9, y - 4, x + 8.4, y - 0.6);
    ctx.lineWidth = 1.3;
    ctx.stroke();
  } else if (id === "photos") {
    ctx.strokeRect(x, y - 4.5, 10, 9);
    ctx.beginPath();
    ctx.arc(x + 3, y - 1.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 3.4);
    ctx.lineTo(x + 4.2, y);
    ctx.lineTo(x + 6.4, y + 2);
    ctx.lineTo(x + 8, y + 0.4);
    ctx.lineTo(x + 9.4, y + 3.4);
    ctx.stroke();
  } else if (id === "addons") {
    ctx.strokeRect(x + 0.6, y - 3.8, 4.2, 4);
    ctx.strokeRect(x + 5.2, y - 3.8, 4.2, 4);
    ctx.strokeRect(x + 0.6, y + 0.8, 4.2, 4);
    ctx.strokeRect(x + 5.2, y + 0.8, 4.2, 4);
    if (active) {
      ctx.fillStyle = color;
      ctx.fillRect(x + 7.4, y + 2.8, 2.2, 2.2);
    }
  } else {
    ctx.beginPath();
    ctx.arc(x + 5, y, 2.6, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + 5 + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4);
      ctx.lineTo(x + 5 + Math.cos(a) * 5.2, y + Math.sin(a) * 5.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawChips(ctx: CanvasRenderingContext2D): void {
  const chips = ["HDMI 1", "4K 120 Hz", "CEC"];
  let right = 616;
  for (const label of chips.reverse()) {
    setFont(ctx, 9.5, 600);
    const w = ctx.measureText(label).width + 14;
    const x = right - w;
    fillRound(ctx, x, 12, w, 20, 10, "rgba(10,11,13,0.62)");
    if (label === "CEC") {
      ctx.fillStyle = "#5be3a0";
      ctx.beginPath();
      ctx.arc(x + 8, 22, 2.2, 0, Math.PI * 2);
      ctx.fill();
      drawText(ctx, label, x + 13, 25.5, 9.5, "rgba(244,242,238,0.92)", { weight: 600, spacing: 0.4 });
    } else {
      drawText(ctx, label, x + 7, 25.5, 9.5, "rgba(244,242,238,0.86)", { weight: 600, spacing: 0.4 });
    }
    right = x - 6;
  }
}

function drawSidebar(ctx: CanvasRenderingContext2D, state: DemoState): void {
  const tv = state.tv;
  ctx.fillStyle = linear(ctx, 0, 0, 204, 0, [
    [0, "rgba(8,9,11,0.95)"],
    [0.72, "rgba(8,9,11,0.82)"],
    [1, "rgba(8,9,11,0)"],
  ]);
  ctx.fillRect(0, 0, 204, TV_H);
  // Brand.
  fillRound(ctx, 18, 16, 24, 24, 7, ORANGE);
  drawText(ctx, "OH", 30, 33, 11, "#111214", { weight: 800, align: "center", spacing: 0.4 });
  drawText(ctx, "OPEN LAB", 50, 28, 13, TEXT, { weight: 800, spacing: 1.2 });
  drawText(ctx, "TV MEDIA BOX", 50, 39, 7.5, "rgba(244,242,238,0.5)", { weight: 600, spacing: 1.4 });
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.fillRect(18, 52, 164, 1);
  // Navigation.
  const top = 64;
  const itemH = 34;
  const focusSidebar = tv.focus === "sidebar" && tv.mode === "browse";
  TV_SECTIONS.forEach((section, index) => {
    const y = top + index * itemH;
    const active = index === tv.section;
    if (active) {
      fillRound(ctx, 12, y, 172, 29, 7, focusSidebar ? "rgba(255,130,0,0.22)" : "rgba(255,130,0,0.12)");
      fillRound(ctx, 12, y + 5, 3, 19, 1.5, ORANGE);
      if (focusSidebar) strokeRound(ctx, 12.5, y + 0.5, 171, 28, 7, "rgba(255,130,0,0.65)", 1);
    }
    const color = active ? TEXT : "rgba(244,242,238,0.62)";
    drawSectionIcon(ctx, section.id, 28, y + 14.6, active ? ORANGE : "rgba(244,242,238,0.5)", active && focusSidebar);
    drawText(ctx, section.name, 50, y + 19, 12.5, color, { weight: active ? 700 : 500, spacing: 0.2 });
    if (active) {
      const count = section.id === "settings" ? TV_SETTINGS_ROWS.length : section.items.length;
      drawText(ctx, String(count), 170, y + 18.6, 10, "rgba(244,242,238,0.55)", {
        weight: 600,
        align: "right",
        mono: true,
      });
    }
  });
  // Footer.
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.fillRect(18, 286, 164, 1);
  drawText(ctx, clockLabel(), 18, 322, 30, TEXT, { weight: 300, spacing: 0.5 });
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.arc(23, 338, 2.6, 0, Math.PI * 2);
  ctx.fill();
  drawText(ctx, "HDMI 1 · 4K 120 Hz · CEC", 31, 341.5, 8.5, "rgba(244,242,238,0.62)", { weight: 600, spacing: 0.7 });
}

function gridMetrics(): { cols: number; cardW: number; thumbH: number; rowH: number } {
  return { cols: 3, cardW: 126, thumbH: 68, rowH: 104 };
}

function drawBrowse(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const tv = state.tv;
  const section = TV_SECTIONS[tv.section] ?? TV_SECTIONS[0];
  const t = now / 1000;
  const backdropItem = section.items[clamp(tv.index, 0, Math.max(0, section.items.length - 1))];
  const backdropScene: TvScene = backdropItem?.scene ?? "synth";
  drawTvScene(ctx, backdropScene, 0, 0, TV_W, TV_H, t * 0.5, backdropItem ? seedFor(tv.index + tv.section * 3) : 5);
  // Backdrop treatment.
  ctx.fillStyle = "rgba(4,5,7,0.5)";
  ctx.fillRect(0, 0, TV_W, TV_H);
  ctx.fillStyle = linear(ctx, 0, 0, 460, 0, [
    [0, "rgba(6,7,9,0.96)"],
    [0.55, "rgba(6,7,9,0.78)"],
    [1, "rgba(6,7,9,0.35)"],
  ]);
  ctx.fillRect(0, 0, TV_W, TV_H);
  ctx.fillStyle = linear(ctx, 0, 200, 0, TV_H, [
    [0, "rgba(5,6,8,0)"],
    [1, "rgba(5,6,8,0.92)"],
  ]);
  ctx.fillRect(0, 200, TV_W, TV_H - 200);

  drawSidebar(ctx, state);
  drawChips(ctx);

  const contentFocus = tv.focus === "content";
  const x0 = 216;
  const width = 400;
  drawText(ctx, section.name, x0, 68, 29, TEXT, { weight: 700, spacing: -0.2 });
  const subtitle =
    section.id === "settings"
      ? section.kicker
      : backdropItem
        ? `${backdropItem.subtitle} · ${backdropItem.meta}`
        : section.kicker;
  drawText(ctx, subtitle, x0, 86, 10.5, contentFocus ? "rgba(255,190,120,0.92)" : "rgba(244,242,238,0.6)", {
    weight: 500,
    spacing: 0.3,
    maxWidth: width,
  });

  if (section.id === "settings") {
    // Nine rows fit compactly between the subtitle and the hint bar.
    const rowH = 21;
    const gap = 3;
    const startY = 94;
    TV_SETTINGS_ROWS.forEach((row, index) => {
      const y = startY + index * (rowH + gap);
      const active = index === tv.index;
      fillRound(ctx, x0, y, width, rowH, 6, active && contentFocus ? "rgba(255,130,0,0.2)" : "rgba(14,15,18,0.72)");
      if (active) strokeRound(ctx, x0 + 0.5, y + 0.5, width - 1, rowH - 1, 6, contentFocus ? ORANGE : "rgba(255,130,0,0.45)", contentFocus ? 1.6 : 1);
      drawText(ctx, row.label, x0 + 11, y + 14.5, 11, active ? TEXT : "rgba(244,242,238,0.8)", {
        weight: active ? 700 : 500,
      });
      const value = row.options[tv.settingValues[index] ?? 0] ?? "";
      drawText(ctx, value, x0 + width - 14, y + 14.5, 10.2, active ? ORANGE : "rgba(244,242,238,0.62)", {
        weight: 600,
        align: "right",
        maxWidth: 190,
      });
      if (active && contentFocus) {
        setFont(ctx, 10.2, 600);
        const valueW = ctx.measureText(value).width;
        drawText(ctx, "‹", x0 + width - 14 - valueW - 13, y + 14.5, 12, ORANGE, {
          weight: 600,
          align: "center",
        });
        drawText(ctx, "›", x0 + width - 5, y + 14.5, 12, ORANGE, { weight: 600, align: "center" });
      }
    });
  } else {
    const { cols, cardW, thumbH, rowH } = gridMetrics();
    const gapX = (width - cols * cardW) / (cols - 1);
    const startY = 98;
    section.items.forEach((item, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const cx = x0 + col * (cardW + gapX);
      const cy = startY + row * rowH;
      const active = index === tv.index;
      const saved = item.kind === "video" && item.duration ? tv.progress[`${tv.section}:${index}`] ?? 0 : 0;
      const progress = item.duration ? clamp(saved / item.duration, 0, 1) : 0;
      drawCard(ctx, item, index, cx, cy, cardW, thumbH, active, contentFocus, section.id === "addons" ? tv.addons[index] !== false : null, t, progress);
    });
  }

  // Hint bar.
  ctx.fillStyle = "rgba(6,7,9,0.8)";
  ctx.fillRect(0, 326, TV_W, 34);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, 326, TV_W, 1);
  const hints = contentFocus
    ? section.id === "settings"
      ? "▲▼  SETTING     ◀▶  CHANGE     OK  NEXT VALUE     BACK  SIDEBAR"
      : "▲▼◀▶  NAVIGATE     OK  OPEN     BACK  SIDEBAR"
    : "▲▼  SECTION     ▶  CONTENT     OK  OPEN";
  drawText(ctx, hints, 20, 347, 9, "rgba(244,242,238,0.62)", { weight: 600, spacing: 0.9 });
  // Volume.
  drawText(ctx, "VOL", 544, 347, 8.5, "rgba(244,242,238,0.55)", { weight: 700, align: "right", spacing: 1 });
  fillRound(ctx, 552, 341, 42, 4, 2, "rgba(255,255,255,0.18)");
  fillRound(ctx, 552, 341, Math.max(4, (42 * tv.volume) / 100), 4, 2, ORANGE);
  drawText(ctx, String(tv.volume), 624, 347, 9, "rgba(244,242,238,0.7)", { weight: 600, align: "right", mono: true });
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  item: TvItem,
  index: number,
  x: number,
  y: number,
  w: number,
  thumbH: number,
  active: boolean,
  contentFocus: boolean,
  addonOn: boolean | null,
  t: number,
  progress = 0,
): void {
  // Thumbnail.
  ctx.save();
  rrPath(ctx, x, y, w, thumbH, 7);
  ctx.clip();
  drawTvScene(ctx, item.scene, x, y, w, thumbH, t * 0.6, seedFor(index + item.scene.length));
  ctx.fillStyle = linear(ctx, 0, y + thumbH - 30, 0, y + thumbH, [
    [0, "rgba(0,0,0,0)"],
    [1, "rgba(0,0,0,0.5)"],
  ]);
  ctx.fillRect(x, y + thumbH - 30, w, 30);
  ctx.restore();
  if (active) {
    strokeRound(ctx, x + 1, y + 1, w - 2, thumbH - 2, 6, ORANGE, contentFocus ? 2.2 : 1.6);
  } else {
    strokeRound(ctx, x + 0.5, y + 0.5, w - 1, thumbH - 1, 7, "rgba(255,255,255,0.14)", 1);
  }
  if (item.kind === "video" && item.duration) {
    fillRound(ctx, x + w - 42, y + thumbH - 18, 36, 14, 4, "rgba(6,7,9,0.72)");
    drawText(ctx, formatTime(item.duration), x + w - 24, y + thumbH - 8, 8.5, "rgba(244,242,238,0.9)", {
      weight: 600,
      align: "center",
      mono: true,
    });
  }
  if (item.kind === "photo") {
    fillRound(ctx, x + 6, y + 6, 22, 14, 4, "rgba(6,7,9,0.6)");
    drawText(ctx, "4K", x + 17, y + 16, 8, "rgba(244,242,238,0.9)", { weight: 700, align: "center", spacing: 0.5 });
  }
  if (addonOn !== null) {
    const label = addonOn ? "ON" : "OFF";
    const col = addonOn ? ORANGE : "rgba(160,157,150,0.85)";
    fillRound(ctx, x + w - 34, y + 6, 28, 14, 4, "rgba(6,7,9,0.72)");
    drawText(ctx, label, x + w - 20, y + 16, 8, col, { weight: 700, align: "center", spacing: 0.6 });
  }
  if (item.kind === "music") {
    fillRound(ctx, x + 6, y + 6, 18, 14, 4, "rgba(6,7,9,0.65)");
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 9);
    ctx.lineTo(x + 18, y + 13);
    ctx.lineTo(x + 12, y + 17);
    ctx.closePath();
    ctx.fill();
  }
  // Saved playback progress bar under the thumbnail.
  if (progress > 0) {
    fillRound(ctx, x + 1, y + thumbH + 5, w - 2, 3, 1.5, "rgba(255,255,255,0.16)");
    fillRound(ctx, x + 1, y + thumbH + 5, Math.max(4, (w - 2) * progress), 3, 1.5, ORANGE);
  }
  // Title and sub.
  drawText(ctx, item.title, x + 1, y + thumbH + (progress > 0 ? 21 : 17), 12, active ? ORANGE : TEXT, {
    weight: active ? 700 : 600,
    maxWidth: w - 2,
  });
  drawText(ctx, item.subtitle, x + 1, y + thumbH + (progress > 0 ? 33 : 31), 9.5, "rgba(244,242,238,0.55)", {
    weight: 500,
    maxWidth: w - 2,
  });
}

function drawVisualizer(ctx: CanvasRenderingContext2D, t: number): void {
  const bars = 40;
  const x0 = 70;
  const w = 500;
  const bottom = 296;
  const barW = w / bars;
  for (let i = 0; i < bars; i += 1) {
    const amp =
      0.22 +
      0.36 * Math.abs(Math.sin(t * 3.1 + i * 0.45)) +
      0.24 * Math.abs(Math.sin(t * 5.7 + i * 0.21 + 1.3));
    const h = amp * 78;
    const alpha = 0.28 + 0.45 * (i / bars);
    ctx.fillStyle = `rgba(255,130,0,${alpha.toFixed(2)})`;
    const bx = x0 + i * barW + 2;
    fillRound(ctx, bx, bottom - h, barW - 4, h, 3, ctx.fillStyle as string);
  }
}

const SUBTITLE_LINES: Array<{ en: string; de: string }> = [
  { en: "The signal is clean. Keep the receiver steady.", de: "Das Signal ist sauber. Halte den Empfänger ruhig." },
  { en: "We have until sunrise to find the source.", de: "Wir haben bis Sonnenaufgang Zeit, die Quelle zu finden." },
  { en: "Look at the horizon. Something is moving.", de: "Sieh dir den Horizont an. Da bewegt sich etwas." },
  { en: "All systems nominal. Power is holding.", de: "Alle Systeme nominal. Die Energie hält." },
  { en: "Stay on channel three. I am coming through.", de: "Bleib auf Kanal drei. Ich komme durch." },
  { en: "That was the last packet. We are clear.", de: "Das war das letzte Paket. Wir sind frei." },
];

function subtitleLanguage(tv: DemoState["tv"]): "en" | "de" | null {
  const value = tv.settingValues[7] ?? 0;
  if (value === 1) return "en";
  if (value === 2) return "de";
  return null;
}

function drawSubtitleBar(
  ctx: CanvasRenderingContext2D,
  tv: DemoState["tv"],
  sectionIndex: number,
  itemIndex: number,
): void {
  const lang = subtitleLanguage(tv);
  if (!lang) return;
  const bucket = Math.floor(Math.max(0, tv.position) / 10);
  const entry = SUBTITLE_LINES[mod(bucket + itemIndex + sectionIndex * 2, SUBTITLE_LINES.length)];
  const line = entry[lang];
  setFont(ctx, 12.5, 600);
  const textW = Math.min(524, ctx.measureText(line).width);
  const w = Math.min(568, textW + 48);
  const h = 25;
  const x = (TV_W - w) / 2;
  const y = 291;
  fillRound(ctx, x, y, w, h, 7, "rgba(6,7,9,0.8)");
  strokeRound(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 7, "rgba(255,255,255,0.16)", 1);
  fillRound(ctx, x + 8, y + 7, 23, 11, 3, ORANGE);
  drawText(ctx, lang === "de" ? "DE" : "EN", x + 19.5, y + 15.5, 6.5, "#111214", { weight: 800, align: "center", spacing: 0.4 });
  drawText(ctx, line, x + 38, y + 16.8, 12.5, TEXT, { weight: 600, maxWidth: w - 48 });
}

function pillWidth(ctx: CanvasRenderingContext2D, label: string): number {
  setFont(ctx, 8.5, 700);
  return Math.ceil(ctx.measureText(label).width) + 18;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  color: string = "rgba(244,242,238,0.88)",
): number {
  const w = pillWidth(ctx, label);
  fillRound(ctx, x, y, w, 17, 8.5, "rgba(10,11,13,0.7)");
  strokeRound(ctx, x + 0.5, y + 0.5, w - 1, 16, 8.5, "rgba(255,255,255,0.12)", 1);
  drawText(ctx, label, x + 9, y + 11.8, 8.5, color, { weight: 700, spacing: 0.5 });
  return w;
}

function sleepRemainingLabel(tv: DemoState["tv"], now: number): string | null {
  if (!(tv.sleepDeadline > 0)) return null;
  const remaining = Math.max(0, Math.ceil((tv.sleepDeadline - now) / 1000));
  return `SLEEP ${formatTime(remaining)}`;
}

function mod(value: number, length: number): number {
  if (length <= 0) return 0;
  return ((value % length) + length) % length;
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const tv = state.tv;
  const section = TV_SECTIONS[tv.section];
  const item = section?.items[tv.index] ?? section?.items[0];
  const t = now / 1000;
  if (!item) return;
  drawTvScene(ctx, item.scene, 0, 0, TV_W, TV_H, t, seedFor(tv.index + tv.section * 3));
  if (item.kind === "music") drawVisualizer(ctx, t);

  // Top gradient.
  ctx.fillStyle = linear(ctx, 0, 0, 0, 92, [
    [0, "rgba(4,5,7,0.88)"],
    [0.6, "rgba(4,5,7,0.42)"],
    [1, "rgba(4,5,7,0)"],
  ]);
  ctx.fillRect(0, 0, TV_W, 92);
  fillRound(ctx, 22, 20, 44, 20, 10, ORANGE);
  drawText(ctx, "NOW", 44, 33.5, 9, "#111214", { weight: 800, align: "center", spacing: 0.8 });
  drawText(ctx, item.title, 78, 34, 19, TEXT, { weight: 700, maxWidth: 360, spacing: -0.1 });
  drawText(ctx, `${item.subtitle} · ${item.meta}`, 78, 50, 10.5, "rgba(244,242,238,0.65)", {
    weight: 500,
    spacing: 0.3,
    maxWidth: 380,
  });
  drawChips(ctx);

  // Active audio track and sleep-timer badges.
  const audioLabel = TV_SETTINGS_ROWS[8]?.options[tv.settingValues[8] ?? 0] ?? "English 5.1";
  const audioText = audioLabel.toUpperCase();
  drawPill(ctx, audioText, 616 - pillWidth(ctx, audioText), 44);
  const sleepText = sleepRemainingLabel(tv, now);
  if (sleepText) drawPill(ctx, sleepText, 616 - pillWidth(ctx, sleepText), 65, ORANGE);

  if (!tv.playing) {
    ctx.fillStyle = "rgba(4,5,7,0.42)";
    ctx.fillRect(0, 92, TV_W, 202);
    ctx.fillStyle = "rgba(8,9,11,0.7)";
    ctx.beginPath();
    ctx.arc(320, 194, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = TEXT;
    ctx.beginPath();
    ctx.moveTo(311, 176);
    ctx.lineTo(337, 194);
    ctx.lineTo(311, 212);
    ctx.closePath();
    ctx.fill();
    drawText(ctx, "PAUSED", 320, 255, 11, "rgba(244,242,238,0.85)", { weight: 700, align: "center", spacing: 2 });
  }

  // Bottom gradient.
  ctx.fillStyle = linear(ctx, 0, 262, 0, TV_H, [
    [0, "rgba(4,5,7,0)"],
    [0.35, "rgba(4,5,7,0.72)"],
    [1, "rgba(4,5,7,0.96)"],
  ]);
  ctx.fillRect(0, 262, TV_W, 98);
  drawText(ctx, item.desc, 24, 287, 10.5, "rgba(244,242,238,0.62)", { weight: 500, maxWidth: 560 });

  if (item.kind === "video") drawSubtitleBar(ctx, tv, tv.section, tv.index);

  const duration = Math.max(1, tv.duration);
  const p = clamp(tv.position / duration, 0, 1);
  const barX = 24;
  const barW = 592;
  const barY = 322;
  fillRound(ctx, barX, barY, barW, 4, 2, "rgba(255,255,255,0.2)");
  fillRound(ctx, barX, barY, Math.max(4, barW * p), 4, 2, ORANGE);
  ctx.fillStyle = "#fff3e2";
  ctx.beginPath();
  ctx.arc(barX + barW * p, barY + 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, formatTime(tv.position), 24, 346, 11, TEXT, { weight: 600, mono: true });
  drawText(ctx, formatTime(duration), 616, 346, 11, "rgba(244,242,238,0.7)", { weight: 600, align: "right", mono: true });
  drawText(ctx, tv.playing ? "▶  PLAYING" : "❚❚  PAUSED", 320, 346, 9.5, ORANGE, {
    weight: 700,
    align: "center",
    spacing: 1.2,
  });
  drawText(ctx, `VOL ${tv.volume}% · HDMI PCM`, 616, 333, 8.5, "rgba(244,242,238,0.55)", {
    weight: 600,
    align: "right",
    spacing: 0.8,
  });
}

function drawSlideshow(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const tv = state.tv;
  const section = TV_SECTIONS[tv.section];
  const items = section?.items ?? [];
  const item = items[clamp(tv.index, 0, Math.max(0, items.length - 1))];
  if (!item) return;
  const t = now / 1000;
  const elapsed = tv.photoElapsed;
  const zoom = 1.05 + Math.sin((elapsed + tv.index) * 0.35) * 0.025;
  const panX = Math.sin((elapsed + tv.index) * 0.32) * 9;
  const panY = Math.cos((elapsed + tv.index) * 0.27) * 5;
  ctx.fillStyle = "#050608";
  ctx.fillRect(0, 0, TV_W, TV_H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TV_W, TV_H);
  ctx.clip();
  ctx.translate(TV_W / 2 + panX, TV_H / 2 + panY);
  ctx.scale(zoom, zoom);
  ctx.translate(-TV_W / 2, -TV_H / 2);
  drawTvScene(ctx, item.scene, 0, 0, TV_W, TV_H, t * 0.5, seedFor(tv.index + 3));
  ctx.restore();

  ctx.fillStyle = linear(ctx, 0, 0, 0, 86, [
    [0, "rgba(4,5,7,0.72)"],
    [1, "rgba(4,5,7,0)"],
  ]);
  ctx.fillRect(0, 0, TV_W, 86);
  drawChips(ctx);
  fillRound(ctx, 22, 20, 70, 20, 10, "rgba(10,11,13,0.66)");
  drawText(ctx, "SLIDESHOW", 57, 33.5, 8.5, "rgba(244,242,238,0.9)", { weight: 700, align: "center", spacing: 1 });
  const sleepText = sleepRemainingLabel(tv, now);
  if (sleepText) drawPill(ctx, sleepText, 102, 21.5, ORANGE);
  if (!tv.playing) {
    fillRound(ctx, 562, 20, 56, 20, 10, ORANGE);
    drawText(ctx, "PAUSED", 590, 33.5, 8.5, "#111214", { weight: 800, align: "center", spacing: 0.8 });
  }
  ctx.fillStyle = linear(ctx, 0, 244, 0, TV_H, [
    [0, "rgba(4,5,7,0)"],
    [0.45, "rgba(4,5,7,0.68)"],
    [1, "rgba(4,5,7,0.95)"],
  ]);
  ctx.fillRect(0, 244, TV_W, 116);
  drawText(ctx, item.title, 24, 302, 27, TEXT, { weight: 700, spacing: -0.2 });
  drawText(ctx, `${item.subtitle} · ${item.meta}`, 25, 321, 10.5, "rgba(244,242,238,0.68)", {
    weight: 500,
    spacing: 0.3,
  });
  drawText(ctx, item.desc, 616, 321, 10, "rgba(244,242,238,0.58)", { weight: 500, align: "right", maxWidth: 270 });
  // Dots with progress.
  const dotsW = items.length * 16;
  const dotsX = (TV_W - dotsW) / 2 + 8;
  items.forEach((_, index) => {
    const cx = dotsX + index * 16;
    if (index === tv.index) {
      fillRound(ctx, cx - 8, 340, 16, 4, 2, "rgba(255,255,255,0.22)");
      fillRound(ctx, cx - 8, 340, Math.max(3, 16 * clamp(tv.photoElapsed / 4, 0, 1)), 4, 2, ORANGE);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.arc(cx, 342, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  drawText(ctx, `${tv.index + 1} / ${items.length}`, 616, 346, 9.5, "rgba(244,242,238,0.65)", {
    weight: 600,
    align: "right",
    mono: true,
  });
}

export function drawTv(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  ctx.save();
  ctx.clearRect(0, 0, TV_W, TV_H);
  ctx.fillStyle = "#050608";
  ctx.fillRect(0, 0, TV_W, TV_H);
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingEnabled = true;
  const tv = state.tv;
  if (tv.mode === "player") drawPlayer(ctx, state, now);
  else if (tv.mode === "slideshow") drawSlideshow(ctx, state, now);
  else drawBrowse(ctx, state, now);
  ctx.restore();
}
