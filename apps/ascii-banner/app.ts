import { C, breadcrumb, defineApp, fill, text } from "../../src/flipper/custom";

const GLYPHS: Record<string, number[]> = {
  F: [0b11110, 0b10000, 0b10000, 0b11100, 0b10000, 0b10000, 0b10000],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11110],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  N: [0b10001, 0b11001, 0b10101, 0b10101, 0b10011, 0b10001, 0b10001],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

const WORDS = ["FLIPPER", "OPEN UI", "PIXEL", "DEMO", "CODE", "HELLO"];
const STYLES = ["Solid", "Hollow", "Dots"];
const CELL = 4;
const STEP = 5;
const CHAR_STEP = 5 * STEP + 4;

interface State {
  word: number;
  style: number;
  inverted: boolean;
}

export default defineApp<State>({
  name: "ASCII Banner",
  description: "Pixel-banner generator: six words, three fill styles and an inverted display mode.",
  status: "type",
  runtime: "TypeScript · apps/ascii-banner",
  icon: "lab-hello.png",
  softKeys: ["Close", "Info", "Power", "Invert", "Next"],
  initialState: { word: 0, style: 0, inverted: false },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("ASCII Banner", ["5x7 pixel type on the panel.", "L/R: change fill style", "UP/DOWN: previous / next word", "EDIT: invert colours", "OK/RUN: next word"]);
      return;
    }
    if (key === "left" || key === "right") {
      const style = (state.style + (key === "right" ? 1 : STYLES.length - 1)) % STYLES.length;
      toast(`Style: ${STYLES[style]}`);
      return { style };
    }
    if (key === "edit") {
      const inverted = !state.inverted;
      toast(inverted ? "Inverted banner" : "Normal banner");
      return { inverted };
    }
    if (key === "up" || key === "down" || key === "ok" || key === "run") {
      const dir = key === "up" ? -1 : 1;
      const word = (state.word + dir + WORDS.length) % WORDS.length;
      return { word };
    }
    return;
  },

  draw(gfx, { state }) {
    const word = WORDS[state.word];
    const width = word.length * CHAR_STEP - 4;
    const x0 = Math.round((256 - width) / 2);
    const y0 = 64;
    const ink = state.inverted ? C.white : C.ink;

    breadcrumb(gfx, "ASCII Banner / pixel type");
    text(gfx, `${WORDS[state.word]} / ${state.word + 1} of ${WORDS.length}`, 6, 43, "row", C.mid);
    text(gfx, `${STYLES[state.style]} / ${state.inverted ? "INVERTED" : "NORMAL"}`, 250, 43, "row", C.mid, "right");

    fill(gfx, 12, 48, 232, 60, state.inverted ? C.black : C.white);
    fill(gfx, 12, 48, 232, 1, C.ink);
    fill(gfx, 12, 107, 232, 1, C.ink);
    fill(gfx, 12, 48, 1, 60, C.ink);
    fill(gfx, 243, 48, 1, 60, C.ink);
    fill(gfx, 12, 48, 3, 3, C.ink);
    fill(gfx, 241, 48, 3, 3, C.ink);
    fill(gfx, 12, 105, 3, 3, C.ink);
    fill(gfx, 241, 105, 3, 3, C.ink);

    for (let ci = 0; ci < word.length; ci += 1) {
      const glyph = GLYPHS[word[ci]];
      if (!glyph) continue;
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          if ((glyph[row] & (1 << (4 - col))) === 0) continue;
          const px = x0 + ci * CHAR_STEP + col * STEP;
          const py = y0 + row * STEP;
          if (state.style === 0) fill(gfx, px, py, CELL, CELL, ink);
          else if (state.style === 1) {
            fill(gfx, px, py, CELL, 1, ink);
            fill(gfx, px, py + 3, CELL, 1, ink);
            fill(gfx, px, py, 1, CELL, ink);
            fill(gfx, px + 3, py, 1, CELL, ink);
          } else {
            fill(gfx, px + 1, py + 1, 2, 2, ink);
          }
        }
      }
    }

    text(gfx, "L/R style  UP/DN word  EDIT invert  OK next", 6, 126, "row", C.dim, "left", 244);
  },
});
