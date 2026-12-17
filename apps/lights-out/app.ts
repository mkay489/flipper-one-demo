import { C, breadcrumb, defineApp, fill, selectedFrame, stroke, text } from "../../src/flipper/custom";

const SIZE = 5;

function toggle(grid: number[], index: number): number[] {
  const copy = [...grid];
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  for (const [dr, dc] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) copy[nr * SIZE + nc] ^= 1;
  }
  return copy;
}

function scrambled(): number[] {
  let grid = new Array<number>(SIZE * SIZE).fill(0);
  for (const index of [6, 17, 23]) grid = toggle(grid, index);
  return grid;
}

interface State {
  grid: number[];
  cursor: number;
  moves: number;
  solved: boolean;
  best: number;
}

export default defineApp<State>({
  name: "Lights Out",
  description: "5x5 lights puzzle: pressing a cell flips it and its four neighbours. Reach all dark.",
  status: "puzzle",
  runtime: "TypeScript · apps/lights-out",
  icon: "lab-dither.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Press"],
  initialState: { grid: scrambled(), cursor: 12, moves: 0, solved: false, best: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Lights Out", ["Press a cell to flip its cross.", "Goal: turn every light off.", "D-pad: move cursor", "OK/RUN: press cell", "EDIT: new puzzle"]);
      return;
    }
    if (key === "edit") {
      toast("Puzzle reset");
      return { grid: scrambled(), cursor: 12, moves: 0, solved: false };
    }
    if (key === "up" || key === "down" || key === "left" || key === "right") {
      const row = Math.floor(state.cursor / SIZE);
      const col = state.cursor % SIZE;
      const nextRow = (row + (key === "up" ? SIZE - 1 : key === "down" ? 1 : 0)) % SIZE;
      const nextCol = (col + (key === "left" ? SIZE - 1 : key === "right" ? 1 : 0)) % SIZE;
      return { cursor: nextRow * SIZE + nextCol };
    }
    if (key === "ok" || key === "run") {
      if (state.solved) {
        toast("New puzzle");
        return { grid: scrambled(), cursor: 12, moves: 0, solved: false };
      }
      const grid = toggle(state.grid, state.cursor);
      const moves = state.moves + 1;
      const solved = grid.every((value) => value === 0);
      if (solved) {
        const best = state.best === 0 ? moves : Math.min(state.best, moves);
        toast(`Solved in ${moves} moves!`);
        return { grid, moves, solved, best };
      }
      return { grid, moves };
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Lights Out / 5 x 5");
    const lit = state.grid.reduce((sum, value) => sum + value, 0);
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const index = row * SIZE + col;
        const x = 18 + col * 26;
        const y = 36 + row * 17;
        if (state.grid[index]) fill(gfx, x, y, 24, 15, C.black);
        else {
          fill(gfx, x, y, 24, 15, C.white);
          stroke(gfx, x, y, 24, 15, C.mid);
        }
        if (index === state.cursor) selectedFrame(gfx, x - 2, y - 2, 28, 19);
      }
    }

    text(gfx, state.solved ? "SOLVED!" : "LIGHTS OUT", 158, 50, "active", C.ink, "left", 92);
    text(gfx, `MOVES ${state.moves}`, 158, 68, "row", C.ink);
    text(gfx, `LIT ${lit}`, 158, 82, "row", C.ink);
    text(gfx, `BEST ${state.best === 0 ? "-" : state.best}`, 158, 96, "row", C.mid);
    text(gfx, "OK press cross", 158, 113, "title", C.dim, "left", 92);
    text(gfx, "EDIT reset", 158, 124, "title", C.dim, "left", 92);
  },
});
