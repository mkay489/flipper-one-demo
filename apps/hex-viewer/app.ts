import { C, breadcrumb, defineApp, fill, pad2, rule, text } from "../../src/flipper/custom";

interface State {
  cursor: number;
  source: number;
}

const SOURCES = ["PNG header", "ELF header", "Text sample"];

function byteAt(source: number, index: number): number {
  const base: Record<number, number[]> = {
    0: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    1: [0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01, 0x00],
    2: Array.from("Flipper One Demo - mock bytes", (char) => char.charCodeAt(0)),
  };
  const head = base[source] ?? base[0];
  if (index < head.length) return head[index];
  let value = (Math.imul(index + 1, 2654435761) + Math.imul(source + 7, 40503)) >>> 0;
  value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
  return (value >>> 16) & 0xff;
}

function hex(value: number): string {
  return value.toString(16).toUpperCase().padStart(2, "0");
}

function ascii(value: number): string {
  return value >= 32 && value <= 126 ? String.fromCharCode(value) : ".";
}

export default defineApp<State>({
  name: "Hex Viewer",
  description: "Browse a mock 64-byte memory window with byte details and ASCII view.",
  status: "tool",
  runtime: "TypeScript · apps/hex-viewer",
  icon: "lab-python.png",
  softKeys: ["Close", "ASCII", "Power", "Byte", "Source"],
  initialState: { cursor: 0, source: 0 },

  onKey({ state, toast, modal }, key) {
    if (key === "left" || key === "right") {
      const cursor = (state.cursor + (key === "right" ? 1 : 63)) % 64;
      return { cursor };
    }
    if (key === "up" || key === "down") {
      const cursor = (state.cursor + (key === "down" ? 8 : 56)) % 64;
      return { cursor };
    }
    if (key === "ok" || key === "run") {
      const source = (state.source + 1) % SOURCES.length;
      toast(`Source: ${SOURCES[source]}`);
      return { source, cursor: 0 };
    }
    if (key === "view") {
      const start = Math.floor(state.cursor / 32) * 32;
      const lines: string[] = [];
      for (let row = 0; row < 4; row += 1) {
        const bytes: string[] = [];
        let chars = "";
        for (let col = 0; col < 8; col += 1) {
          const value = byteAt(state.source, start + row * 8 + col);
          bytes.push(hex(value));
          chars += ascii(value);
        }
        lines.push(`${pad2(row * 8)}  ${bytes.join(" ")}  ${chars}`);
      }
      modal(`ASCII: ${SOURCES[state.source]}`, lines);
    }
    if (key === "edit") {
      const value = byteAt(state.source, state.cursor);
      modal(`Byte 0x${state.cursor.toString(16).toUpperCase().padStart(2, "0")}`, [
        `Hex: 0x${hex(value)}  Dec: ${value}`,
        `Bin: ${value.toString(2).padStart(8, "0")}`,
        `ASCII: '${ascii(value)}'`,
        `Source: ${SOURCES[state.source]}`,
        "Mock data for inspection only.",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const start = Math.floor(state.cursor / 32) * 32;
    const current = byteAt(state.source, state.cursor);
    breadcrumb(gfx, `Hex Viewer / ${SOURCES[state.source]}`);
    fill(gfx, 4, 28, 248, 19, C.black);
    text(gfx, `0x${state.cursor.toString(16).toUpperCase().padStart(2, "0")}`, 10, 42, "row", C.white);
    text(gfx, `BYTE ${hex(current)}`, 246, 42, "row", C.white, "right");
    for (let row = 0; row < 4; row += 1) {
      const base = start + row * 8;
      const y = 62 + row * 17;
      if (row > 0) rule(gfx, 8, 248, y - 11, C.rule);
      text(gfx, pad2(Math.floor(base / 16)), 8, y, "title", C.mid);
      for (let col = 0; col < 8; col += 1) {
        const index = base + col;
        const x = 36 + col * 27;
        const selected = index === state.cursor;
        if (selected) fill(gfx, x - 3, y - 11, 24, 15, C.black);
        text(gfx, hex(byteAt(state.source, index)), x, y, "row", selected ? C.white : C.ink);
      }
    }
    text(gfx, state.cursor < 32 ? "Window 0x00-0x1F · 64 mock bytes" : "Window 0x20-0x3F · 64 mock bytes", 8, 127, "title", C.dim, "left", 240);
  },
});
