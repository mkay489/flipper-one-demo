import { C, breadcrumb, defineApp, fill, selectedFrame, text } from "../../src/flipper/custom";

const TRACKS = ["KICK", "SNARE", "HAT", "CLAP"];
const COLS = 16;

function initialGrid(): number[][] {
  const grid = TRACKS.map(() => new Array<number>(COLS).fill(0));
  for (const step of [0, 4, 8, 12]) grid[0][step] = 1;
  for (const step of [4, 12]) grid[1][step] = 1;
  for (const step of [0, 2, 4, 6, 8, 10, 12, 14]) grid[2][step] = 1;
  grid[3][12] = 1;
  return grid;
}

interface State {
  grid: number[][];
  row: number;
  col: number;
  step: number;
  playing: boolean;
  lastAt: number;
}

export default defineApp<State>({
  name: "Drum Sequencer",
  description: "Four-track, 16-step mock drum pattern with cursor editing and animated playhead.",
  status: "beats",
  runtime: "TypeScript · apps/drum-sequencer",
  icon: "lab-dither.png",
  softKeys: ["Close", "Info", "Power", "Clear", "Play"],
  initialState: { grid: initialGrid(), row: 0, col: 0, step: 0, playing: false, lastAt: 0 },

  onTick({ state, now }) {
    if (!state.playing) return;
    if (now - state.lastAt < 140) return;
    return { step: (state.step + 1) % COLS, lastAt: now };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Drum Sequencer", ["Mock pattern sequencer, silent.", "D-pad: move cursor", "OK: toggle step", "RUN: play or pause", "EDIT: clear all steps"]);
      return;
    }
    if (key === "up") return { row: (state.row + TRACKS.length - 1) % TRACKS.length };
    if (key === "down") return { row: (state.row + 1) % TRACKS.length };
    if (key === "left") return { col: (state.col + COLS - 1) % COLS };
    if (key === "right") return { col: (state.col + 1) % COLS };
    if (key === "ok") {
      const grid = state.grid.map((row) => [...row]);
      grid[state.row][state.col] = grid[state.row][state.col] ? 0 : 1;
      toast(`${TRACKS[state.row]} step ${state.col + 1} ${grid[state.row][state.col] ? "on" : "off"}`);
      return { grid };
    }
    if (key === "run") {
      const playing = !state.playing;
      toast(playing ? "Playing 140 BPM" : "Sequencer paused");
      return { playing, lastAt: now };
    }
    if (key === "edit") {
      toast("Pattern cleared");
      return { grid: TRACKS.map(() => new Array<number>(COLS).fill(0)), step: 0, playing: false };
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Drum Sequencer / 16 steps");
    text(gfx, "140 BPM / mock kit", 6, 43, "row", C.mid);
    text(gfx, `STEP ${String(state.step + 1).padStart(2, "0")}/16`, 250, 43, "row", state.playing ? C.ink : C.mid, "right");

    const x0 = 52;
    const y0 = 51;
    const cellW = 10;
    const stepX = 12;
    const rowH = 16;
    if (state.playing) {
      fill(gfx, x0 + state.step * stepX - 1, y0 - 2, cellW + 2, rowH * 4, 224);
      fill(gfx, x0 + state.step * stepX, y0 - 5, cellW, 2, C.black);
    }

    TRACKS.forEach((name, row) => {
      const y = y0 + row * rowH;
      text(gfx, name, 6, y + 9, row === state.row ? "row" : "title", row === state.row ? C.ink : C.mid);
      for (let col = 0; col < COLS; col += 1) {
        const x = x0 + col * stepX;
        if (state.grid[row][col]) fill(gfx, x, y, cellW, 11, C.black);
        else {
          fill(gfx, x, y, cellW, 11, 232);
          fill(gfx, x, y, cellW, 1, C.dim);
          fill(gfx, x, y + 10, cellW, 1, C.dim);
          fill(gfx, x, y, 1, 11, C.dim);
          fill(gfx, x + cellW - 1, y, 1, 11, C.dim);
        }
        if (row === state.row && col === state.col) selectedFrame(gfx, x - 2, y - 2, cellW + 4, 15);
      }
      if (row % 2 === 1) fill(gfx, x0, y + 12, COLS * stepX, 1, C.rule);
    });

    text(gfx, "L/R step  UP/DN track  OK toggle  RUN play", 6, 127, "row", C.dim, "left", 244);
  },
});
