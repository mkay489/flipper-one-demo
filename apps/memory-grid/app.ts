import { C, breadcrumb, defineApp, fill, selectedFrame, stroke, text } from "../../src/flipper/custom";

type Mode = "idle" | "show" | "input" | "lost";

interface State {
  seq: number[];
  cursor: number;
  input: number;
  mode: Mode;
  best: number;
  score: number;
  showIndex: number;
  lastAt: number;
  seed: number;
}

const PAD_POS: Array<[number, number]> = [[10, 44], [80, 44], [10, 86], [80, 86]];
const ROMAN = ["1", "2", "3", "4"];

export default defineApp<State>({
  name: "Memory Grid",
  description: "Simon-style 2x2 memory game: watch the pads, repeat the growing sequence.",
  status: "game",
  runtime: "TypeScript · apps/memory-grid",
  icon: "lab-doom.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Start"],
  initialState: { seq: [], cursor: 0, input: 0, mode: "idle", best: 0, score: 0, showIndex: 0, lastAt: 0, seed: 11 },

  onTick({ state, now }) {
    if (state.mode !== "show") return;
    if (now - state.lastAt < 520) return;
    const nextIndex = state.showIndex + 1;
    if (nextIndex >= state.seq.length) {
      return { mode: "input", input: 0, cursor: 0, showIndex: 0, lastAt: now };
    }
    return { showIndex: nextIndex, lastAt: now };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Memory Grid", ["Watch the pads flash, then repeat.", "D-pad: move the cursor", "OK: press the selected pad", "RUN: start a new round", "EDIT: reset game"]);
      return;
    }
    if (key === "edit") {
      toast("Game reset");
      return { seq: [], cursor: 0, input: 0, mode: "idle", score: 0, showIndex: 0, lastAt: 0 };
    }
    if (key === "up" || key === "down" || key === "left" || key === "right") {
      const row = Math.floor(state.cursor / 2);
      const col = state.cursor % 2;
      const nextRow = key === "up" || key === "down" ? 1 - row : row;
      const nextCol = key === "left" || key === "right" ? 1 - col : col;
      return { cursor: nextRow * 2 + nextCol };
    }
    if (key === "run" || (key === "ok" && state.mode !== "input")) {
      const seed = (state.seed * 7 + 3) % 97;
      toast("Watch the pattern");
      return { seq: [seed % 4], seed, cursor: 0, input: 0, mode: "show", score: 0, showIndex: 0, lastAt: now };
    }
    if (key === "ok" && state.mode === "input") {
      if (state.seq[state.input] !== state.cursor) {
        toast(`Wrong pad / score ${state.score}`);
        return { mode: "lost", input: 0, showIndex: 0 };
      }
      const nextInput = state.input + 1;
      if (nextInput >= state.seq.length) {
        const score = state.seq.length;
        const best = Math.max(state.best, score);
        const seed = (state.seed * 7 + 3) % 97;
        toast(`Round ${score + 1}`);
        return { seq: [...state.seq, seed % 4], seed, cursor: 0, input: 0, mode: "show", best, score, showIndex: 0, lastAt: now };
      }
      return { input: nextInput, cursor: 0 };
    }
    return;
  },

  draw(gfx, { state, now }) {
    breadcrumb(gfx, "Memory Grid / Simon says");
    const activePad =
      state.mode === "show" && state.showIndex < state.seq.length && now - state.lastAt < 360 ? state.seq[state.showIndex] : -1;

    for (let i = 0; i < 4; i += 1) {
      const [x, y] = PAD_POS[i];
      const active = activePad === i;
      fill(gfx, x, y, 64, 36, active ? C.black : 238);
      stroke(gfx, x, y, 64, 36, C.ink);
      text(gfx, ROMAN[i], x + 32, y + 24, "active", active ? C.white : C.ink, "center");
      if (state.cursor === i) selectedFrame(gfx, x - 2, y - 2, 68, 40);
    }

    text(gfx, `SCORE ${state.score}`, 158, 54, "active", C.ink, "left", 90);
    text(gfx, `BEST ${state.best}`, 158, 72, "row", C.mid);
    const label =
      state.mode === "show" ? "WATCH" : state.mode === "input" ? "YOUR TURN" : state.mode === "lost" ? "GAME OVER" : "READY";
    text(gfx, label, 158, 90, "row", C.ink);
    text(gfx, `LEN ${state.seq.length} / +1 per round`, 158, 104, "title", C.dim, "left", 90);
    text(gfx, state.mode === "idle" || state.mode === "lost" ? "OK/RUN start" : "OK press pad", 158, 117, "title", C.dim, "left", 90);
    text(gfx, "RUN new game", 158, 127, "title", C.dim, "left", 90);
  },
});
