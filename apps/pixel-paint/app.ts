import { C, breadcrumb, clamp, defineApp, fill, g, selectedFrame, text } from "../../src/flipper/custom";

const COLS = 16;
const ROWS = 8;
const CELL_W = 14;
const CELL_H = 8;
const GRID_X = 16;
const GRID_Y = 48;
const PALETTE = [C.white, C.faint, C.mid, C.black];
const BRUSH_NAMES = ["White", "Light", "Mid", "Black"];

function blank(): number[] {
  return new Array<number>(COLS * ROWS).fill(0);
}

interface State {
  pixels: number[];
  x: number;
  y: number;
  brush: number;
}

export default defineApp<State>({
  name: "Pixel Paint",
  description: "16x8 pixel canvas with four grey brushes, D-pad cursor and clear function.",
  status: "canvas",
  runtime: "TypeScript · apps/pixel-paint",
  icon: "lab-dither.png",
  softKeys: ["Close", "Clear", "Power", "Brush", "Paint"],
  initialState: { pixels: blank(), x: 0, y: 0, brush: 3 },

  onKey({ state, toast }, key) {
    if (key === "view") {
      toast("Canvas cleared");
      return { pixels: blank(), x: 0, y: 0 };
    }
    if (key === "edit") {
      const brush = (state.brush + 1) % PALETTE.length;
      toast(`Brush ${brush + 1}: ${BRUSH_NAMES[brush]}`);
      return { brush };
    }
    if (key === "run" || key === "ok") {
      const pixels = [...state.pixels];
      const index = state.y * COLS + state.x;
      if (pixels[index] === state.brush) {
        toast(`Pixel X${state.x} Y${state.y} already ${BRUSH_NAMES[state.brush]}`);
        return;
      }
      pixels[index] = state.brush;
      return { pixels };
    }
    if (key === "left" || key === "right") return { x: clamp(state.x + (key === "right" ? 1 : -1), 0, COLS - 1) };
    if (key === "up" || key === "down") return { y: clamp(state.y + (key === "down" ? 1 : -1), 0, ROWS - 1) };
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Pixel Paint / 16 x 8");
    text(gfx, "BRUSH", 6, 42, "row", C.mid);
    for (let i = 0; i < PALETTE.length; i += 1) {
      const x = 54 + i * 18;
      fill(gfx, x, 32, 14, 10, PALETTE[i]);
      fill(gfx, x, 32, 14, 1, C.ink);
      fill(gfx, x, 41, 14, 1, C.ink);
      fill(gfx, x, 32, 1, 10, C.ink);
      fill(gfx, x + 13, 32, 1, 10, C.ink);
      if (i === state.brush) selectedFrame(gfx, x - 2, 30, 18, 14);
    }
    text(gfx, `${state.brush + 1}/4`, 136, 42, "row", C.ink);
    text(gfx, `X${state.x} Y${state.y}`, 250, 42, "row", C.mid, "right");

    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const value = PALETTE[state.pixels[row * COLS + col]] ?? C.white;
        fill(gfx, GRID_X + col * CELL_W, GRID_Y + row * CELL_H, CELL_W, CELL_H, value);
      }
    }

    gfx.strokeStyle = g(150);
    gfx.lineWidth = 1;
    for (let col = 0; col <= COLS; col += 1) {
      const x = GRID_X + col * CELL_W;
      gfx.beginPath();
      gfx.moveTo(x + 0.5, GRID_Y);
      gfx.lineTo(x + 0.5, GRID_Y + ROWS * CELL_H);
      gfx.stroke();
    }
    for (let row = 0; row <= ROWS; row += 1) {
      const y = GRID_Y + row * CELL_H;
      gfx.beginPath();
      gfx.moveTo(GRID_X, y + 0.5);
      gfx.lineTo(GRID_X + COLS * CELL_W, y + 0.5);
      gfx.stroke();
    }

    selectedFrame(gfx, GRID_X + state.x * CELL_W, GRID_Y + state.y * CELL_H, CELL_W, CELL_H);
    text(gfx, "D-pad move  OK/RUN paint  EDIT brush  VIEW clear", 6, 125, "row", C.dim, "left", 244);
  },
});
