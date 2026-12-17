/**
 * Paint kit for lab apps. Mirrors the handheld panel look (256×144, 64 greys,
 * three pixel fonts, chamfered selection frames) without importing draw.ts.
 */
export const PANEL_W = 256;
export const PANEL_H = 144;

export const C = {
  white: 255,
  black: 0,
  ink: 0,
  dim: 153,
  mid: 102,
  faint: 187,
  divider: 204,
  rule: 229,
  weak: 179,
  dark: 34,
} as const;

export type FontKind = "title" | "row" | "active";

const FONT_FAMILY: Record<FontKind, string> = {
  title: '"OpenMono"',
  row: '"OpenBusy"',
  active: '"OpenSporty"',
};

const FALLBACK_FONT = ', monospace';

export function g(value: number): string {
  return `rgb(${value},${value},${value})`;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

export function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function ascii(input: string): string {
  let out = "";
  for (const char of input) {
    switch (char) {
      case "·":
      case "•":
        out += " / ";
        break;
      case "×":
        out += "x";
        break;
      case "°":
        out += " ";
        break;
      case "—":
      case "–":
        out += "-";
        break;
      case "→":
        out += ">";
        break;
      case "←":
        out += "<";
        break;
      case "↓":
        out += "v";
        break;
      case "↑":
        out += "^";
        break;
      case "…":
        out += "...";
        break;
      case "‹":
        out += "<";
        break;
      case "›":
        out += ">";
        break;
      case "●":
        out += "*";
        break;
      case "’":
      case "‘":
        out += "'";
        break;
      case "“":
      case "”":
        out += '"';
        break;
      default: {
        const code = char.codePointAt(0) ?? 0;
        out += code >= 32 && code <= 126 ? char : "?";
      }
    }
  }
  return out;
}

export function setFont(ctx: CanvasRenderingContext2D, kind: FontKind): void {
  ctx.font = `16px ${FONT_FAMILY[kind]}${FALLBACK_FONT}`;
}

export function measure(ctx: CanvasRenderingContext2D, value: string, kind: FontKind): number {
  setFont(ctx, kind);
  return ctx.measureText(ascii(value)).width;
}

export function fit(ctx: CanvasRenderingContext2D, value: string, kind: FontKind, maxWidth: number): string {
  setFont(ctx, kind);
  const clean = ascii(value);
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 1 && ctx.measureText(`${cut}..`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}..`;
}

export function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  kind: FontKind,
  color: number = C.ink,
  align: CanvasTextAlign = "left",
  maxWidth?: number,
): void {
  setFont(ctx, kind);
  ctx.fillStyle = g(color);
  ctx.textAlign = align;
  ctx.fillText(maxWidth ? fit(ctx, value, kind, maxWidth) : ascii(value), Math.round(x), Math.round(y));
  ctx.textAlign = "left";
}

export function fill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: number): void {
  ctx.fillStyle = g(color);
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function stroke(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: number): void {
  ctx.strokeStyle = g(color);
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
}

export interface Corners {
  tl?: number;
  tr?: number;
  br?: number;
  bl?: number;
}

function chamferPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, corner: Corners): void {
  const tl = clamp(corner.tl ?? 0, 0, Math.min(w / 2, h / 2));
  const tr = clamp(corner.tr ?? 0, 0, Math.min(w / 2, h / 2));
  const br = clamp(corner.br ?? 0, 0, Math.min(w / 2, h / 2));
  const bl = clamp(corner.bl ?? 0, 0, Math.min(w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.lineTo(x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.lineTo(x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.lineTo(x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.closePath();
}

export function fillChamfer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: Corners,
  color: number,
): void {
  chamferPath(ctx, x, y, w, h, corner);
  ctx.fillStyle = g(color);
  ctx.fill();
}

export function frameChamfer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: Corners,
  lineWidth: number,
  back: number,
  line: number,
): void {
  fillChamfer(ctx, x, y, w, h, corner, line);
  const inner: Corners = {
    tl: Math.max(0, (corner.tl ?? 0) - lineWidth),
    tr: Math.max(0, (corner.tr ?? 0) - lineWidth),
    br: Math.max(0, (corner.br ?? 0) - lineWidth),
    bl: Math.max(0, (corner.bl ?? 0) - lineWidth),
  };
  fillChamfer(ctx, x + lineWidth, y + lineWidth, w - lineWidth * 2, h - lineWidth * 2, inner, back);
}

export function rule(ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number, color: number = C.divider): void {
  ctx.fillStyle = g(color);
  ctx.fillRect(Math.round(x1), Math.round(y), Math.round(x2 - x1), 1);
}

export function breadcrumb(ctx: CanvasRenderingContext2D, label: string): void {
  text(ctx, label, 4, 25, "title", C.dim, "left", 246);
}

/** Chamfered selection frame matching draw.ts row selection. */
export function selectedFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pressed = false,
): void {
  frameChamfer(ctx, x, y, w, h, { tl: 3, tr: 3, br: 3, bl: 3 }, 2, pressed ? C.black : C.white, pressed ? C.white : C.black);
}

export interface KitRow {
  label: string;
  status?: string;
}

export interface KitMenuOptions {
  breadcrumb?: string;
  top?: number;
  visible?: number;
  pressed?: boolean;
  x?: number;
  width?: number;
  rowHeight?: number;
}

/** Scrollable 5-row panel menu used by most lab apps. */
export function menu(
  ctx: CanvasRenderingContext2D,
  rows: KitRow[],
  selected: number,
  options: KitMenuOptions = {},
): void {
  if (options.breadcrumb) breadcrumb(ctx, options.breadcrumb);
  const top = options.top ?? (options.breadcrumb ? 28 : 25);
  const rowH = options.rowHeight ?? 20;
  const visible = options.visible ?? 5;
  const x = options.x ?? 4;
  const fullW = options.width ?? 244;
  const maxStart = Math.max(0, rows.length - visible);
  const start = clamp(selected - (visible - 1), 0, maxStart);
  const haveScroll = rows.length > visible;
  const width = haveScroll ? fullW - 3 : fullW;
  const index = clamp(selected, 0, Math.max(0, rows.length - 1));

  for (let i = 0; i < Math.min(visible, rows.length); i += 1) {
    const rowY = top + i * rowH;
    if (i < visible - 1 && start + i < rows.length - 1) {
      rule(ctx, 8, haveScroll ? 247 : 249, rowY + rowH, C.divider);
    }
  }

  for (let i = 0; i < Math.min(visible, rows.length); i += 1) {
    const row = rows[start + i];
    if (!row) continue;
    const gi = start + i;
    const isSelected = gi === index;
    const rowY = top + i * rowH;
    const pressed = isSelected && !!options.pressed;

    if (isSelected) {
      selectedFrame(ctx, x, rowY - 1, width, rowH + 2, pressed);
    }

    const labelColor = pressed ? C.white : C.ink;
    const labelFont: FontKind = isSelected && !pressed ? "active" : "row";
    const status = row.status ?? "";
    const valueFont: FontKind = isSelected && !pressed ? "active" : "row";
    const statusWidth = status ? measure(ctx, status, valueFont) : 0;
    const statusX = haveScroll ? 245 : 248;
    const maxLabel = status ? Math.max(40, statusX - statusWidth - 6 - x - 4) : 214;
    text(ctx, fit(ctx, row.label, labelFont, maxLabel), x + 6, rowY + 15, labelFont, labelColor);
    if (status) {
      text(
        ctx,
        fit(ctx, status, valueFont, 120),
        statusX,
        rowY + 15,
        valueFont,
        pressed ? C.white : isSelected ? C.ink : C.dim,
        "right",
      );
    }
  }

  if (haveScroll) {
    const trackTop = top;
    const trackHeight = 126 - trackTop;
    const thumbHeight = Math.max(5, Math.round((trackHeight * visible) / rows.length));
    const thumbY = trackTop + Math.round((trackHeight - thumbHeight) * (maxStart === 0 ? 0 : start / maxStart));
    ctx.fillStyle = g(C.faint);
    for (let y = trackTop; y < trackTop + trackHeight; y += 3) ctx.fillRect(253, y, 1, 1);
    ctx.fillStyle = g(C.black);
    ctx.fillRect(253, thumbY, 3, thumbHeight);
  }
}

export function gauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fraction: number,
): void {
  const f = clamp(fraction, 0, 1);
  fill(ctx, x, y, w, h, C.black);
  fill(ctx, x + 1, y + 1, w - 2, h - 2, C.white);
  const inner = w - 2;
  const filled = Math.round(inner * f);
  if (filled > 0) fill(ctx, x + 1, y + 1, filled, h - 2, C.black);
}

export function sparkline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  now: number,
  seed: number,
  speed = 1,
): void {
  for (let i = 0; i <= 2; i += 1) rule(ctx, x, x + w, y + Math.round((h * i) / 2), C.rule);
  const points = 44;
  const t = now / 1000;
  ctx.beginPath();
  for (let i = 0; i < points; i += 1) {
    const u = i / (points - 1);
    const wave =
      0.48 +
      0.26 * Math.sin(i * 0.42 + t * speed + seed) +
      0.12 * Math.sin(i * 1.07 - t * speed * 0.6 + seed * 2.1) +
      0.05 * Math.sin(i * 2.3 + seed);
    const px = x + Math.round(u * w);
    const py = y + h - Math.round(clamp(wave, 0.05, 0.95) * h);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function waveform(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  phase: number,
  cycles: number,
  amplitude: number,
  shape: "sine" | "square" | "saw" | "noise" = "sine",
): void {
  rule(ctx, x, x + w, y + Math.round(h / 2), C.rule);
  ctx.beginPath();
  const steps = Math.max(8, Math.round(w));
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const a = u * cycles + phase;
    let v: number;
    if (shape === "square") v = Math.sin(a * Math.PI * 2) >= 0 ? 1 : -1;
    else if (shape === "saw") v = ((a % 1) + 1) % 1 * 2 - 1;
    else if (shape === "noise") v = Math.sin(a * 12.9898) * Math.sin(a * 78.233 + 1.7) * 1.6;
    else v = Math.sin(a * Math.PI * 2);
    const px = x + Math.round(u * w);
    const py = y + Math.round(h / 2 - v * amplitude * (h / 2));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function fmtBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} kB`;
  return `${bytes} B`;
}

export function elapsed(now: number, since: number): string {
  const total = Math.max(0, Math.floor((now - since) / 1000));
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}
