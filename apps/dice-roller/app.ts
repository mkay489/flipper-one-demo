import { C, breadcrumb, clamp, defineApp, fillChamfer, frameChamfer, selectedFrame, text } from "../../src/flipper/custom";

interface State {
  count: number;
  sidesIndex: number;
  values: number[];
  total: number;
  rolling: boolean;
  endsAt: number;
  history: number[];
  rolls: number;
}

const SIDES = [4, 6, 8, 10, 12, 20];

function face(sides: number, seed: number, offset: number): number {
  let state = (Math.floor(seed / 17) + offset * 7919 + sides * 104729) >>> 0;
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  state ^= state >>> 15;
  return (state % sides) + 1;
}

function clampCount(count: number): number {
  return clamp(count, 1, 4);
}

export default defineApp<State>({
  name: "Dice Roller",
  description: "Roll 1-4 dice with d4 to d20 sides, history and animated faces.",
  status: "game",
  runtime: "TypeScript · apps/dice-roller",
  icon: "lab-doom.png",
  softKeys: ["Close", "Info", "Power", "+Die", "Roll"],
  initialState: {
    count: 2,
    sidesIndex: 1,
    values: [4, 2],
    total: 6,
    rolling: false,
    endsAt: 0,
    history: [6],
    rolls: 1,
  },

  onKey({ state, now, toast, modal }, key) {
    if (state.rolling) return undefined;
    if (key === "up" || key === "down") {
      const sidesIndex = (state.sidesIndex + (key === "down" ? 1 : SIDES.length - 1)) % SIDES.length;
      toast(`d${SIDES[sidesIndex]}`);
      return { sidesIndex };
    }
    if (key === "left" || key === "right") {
      const count = clampCount(state.count + (key === "right" ? 1 : -1));
      toast(`${count} dice`);
      return { count };
    }
    if (key === "edit") {
      const count = state.count >= 4 ? 1 : state.count + 1;
      toast(`${count} dice`);
      return { count };
    }
    if (key === "ok" || key === "run") {
      toast("Rolling...");
      return { rolling: true, endsAt: now + 650 };
    }
    if (key === "view") {
      modal("Dice Roller", [
        "OK / RUN: roll the dice",
        "UP / DOWN: choose d4..d20",
        "LEFT / RIGHT: 1..4 dice",
        "EDIT: cycle dice count 1..4",
        "All rolls are simulated.",
      ]);
    }
    return undefined;
  },

  onTick({ state, now, toast }) {
    if (!state.rolling || now < state.endsAt) return undefined;
    const sides = SIDES[state.sidesIndex];
    const seed = state.endsAt + state.rolls * 997 + state.count * 53;
    const values = Array.from({ length: state.count }, (_, index) => face(sides, seed, index));
    const total = values.reduce((sum, value) => sum + value, 0);
    const history = [...state.history, total].slice(-5);
    toast(`Rolled ${total} (${state.count}d${sides})`);
    return { values, total, rolling: false, history, rolls: state.rolls + 1 };
  },

  draw(gfx, { state, now }) {
    const sides = SIDES[state.sidesIndex];
    const shown = Array.from({ length: state.count }, (_, index) =>
      state.rolling ? face(sides, now, index) : (state.values[index] ?? 1),
    );
    breadcrumb(gfx, `Dice Roller / ${state.count}d${sides}`);
    const boxW = state.count >= 3 ? 54 : 64;
    const gap = state.count >= 3 ? 10 : 16;
    const startX = Math.round((256 - (state.count * boxW + (state.count - 1) * gap)) / 2);
    shown.forEach((value, index) => {
      const x = startX + index * (boxW + gap);
      const y = 33;
      frameChamfer(gfx, x, y, boxW, 46, { tl: 5, tr: 5, br: 5, bl: 5 }, 1, C.white, C.ink);
      fillChamfer(gfx, x + 2, y + 2, boxW - 4, 42, { tl: 4, tr: 4, br: 4, bl: 4 }, C.black);
      text(gfx, String(value), x + boxW / 2, y + 31, "active", C.white, "center");
    });
    selectedFrame(gfx, 4, 86, 248, 20);
    text(gfx, "TOTAL", 10, 100, "row", C.ink);
    text(gfx, String(state.rolling ? "..." : state.total), 246, 101, "active", C.ink, "right");
    text(gfx, state.history.length ? `History: ${state.history.join(" / ")}` : "No rolls yet", 8, 121, "row", C.dim, "left", 240);
  },
});
