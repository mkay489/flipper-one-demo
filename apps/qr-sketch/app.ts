import { C, breadcrumb, defineApp, fill, stroke, text } from "../../src/flipper/custom";

interface State {
  preset: number;
  seed: number;
  invert: boolean;
}

const PRESETS = [
  { label: "LAB-DEMO WIFI", lines: ["WIFI:S:Lab-Demo;", "T:WPA2; (mock)"] },
  { label: "DEMO LINK", lines: ["https://demo.local", "(mock payload)"] },
  { label: "PROFILE CARD", lines: ["BEGIN:VCARD", "FN:Panel Demo"] },
];
const SIZE = 21;
const CELL = 4;

function hashBit(seed: number, preset: number, row: number, col: number): boolean {
  let value = (Math.imul(seed + 13, 374761393) + Math.imul(preset + 1, 668265263)) >>> 0;
  value ^= Math.imul(row + 3, 2246822519);
  value ^= Math.imul(col + 7, 3266489917);
  value = Math.imul(value ^ (value >>> 15), 2246822519) >>> 0;
  return ((value >>> 13) & 1) === 1;
}

function finder(row: number, col: number, baseRow: number, baseCol: number): boolean | null {
  const dr = row - baseRow;
  const dc = col - baseCol;
  if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
  const ring = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
  return ring === 3 || ring <= 1;
}

function moduleOn(seed: number, preset: number, row: number, col: number): boolean {
  const corners = [
    finder(row, col, 0, 0),
    finder(row, col, 0, SIZE - 7),
    finder(row, col, SIZE - 7, 0),
  ];
  for (const corner of corners) if (corner !== null) return corner;
  if (row === 6 || col === 6) return (row + col) % 2 === 0;
  return hashBit(seed, preset, row, col);
}

export default defineApp<State>({
  name: "QR Sketch",
  description: "Procedural mock QR-style pattern with presets and inversion. Not scannable.",
  status: "mock",
  runtime: "TypeScript · apps/qr-sketch",
  icon: "lab-dither.png",
  softKeys: ["Close", "Invert", "Power", "Info", "Redraw"],
  initialState: { preset: 0, seed: 7, invert: false },

  onKey({ state, now, toast, modal }, key) {
    if (key === "left" || key === "right" || key === "up" || key === "down") {
      const step = key === "right" || key === "down" ? 1 : PRESETS.length - 1;
      const preset = (state.preset + step) % PRESETS.length;
      toast(PRESETS[preset].label);
      return { preset };
    }
    if (key === "ok" || key === "run") {
      const seed = (state.seed + (now % 251) + 19) % 4096;
      toast("Mock pattern redrawn");
      return { seed };
    }
    if (key === "view") {
      toast(state.invert ? "Normal modules" : "Inverted modules");
      return { invert: !state.invert };
    }
    if (key === "edit") {
      modal("QR Sketch", [
        "Decorative mock pattern only.",
        "Not real QR encoding - not scannable.",
        "L/R or UP/DN: preset label",
        "RUN / OK: redraw seed",
        "VIEW: invert colors",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const preset = PRESETS[state.preset];
    const originX = 8;
    const originY = 32;
    fill(gfx, originX, originY, SIZE * CELL, SIZE * CELL, state.invert ? C.black : C.white);
    const ink = state.invert ? C.white : C.black;
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        if (moduleOn(state.seed, state.preset, row, col)) {
          fill(gfx, originX + col * CELL, originY + row * CELL, CELL, CELL, ink);
        }
      }
    }
    stroke(gfx, originX - 1, originY - 1, SIZE * CELL + 2, SIZE * CELL + 2, C.ink);
    breadcrumb(gfx, `QR Sketch / mock / seed ${state.seed}`);
    text(gfx, "PAYLOAD", 100, 43, "title", C.mid);
    text(gfx, preset.label, 100, 57, "row", C.ink, "left", 148);
    preset.lines.forEach((line, index) => {
      text(gfx, line, 100, 73 + index * 13, "title", C.mid, "left", 148);
    });
    text(gfx, "MOCK ONLY", 100, 103, "row", C.ink, "left", 148);
    text(gfx, "Not scannable", 100, 117, "title", C.mid, "left", 148);
  },
});
