import { C, breadcrumb, defineApp, fill, text } from "../../src/flipper/custom";

interface State {
  options: string[];
  cursor: number;
  selected: number;
  spinning: boolean;
  endsAt: number;
  spins: number;
}

const DEFAULT_OPTIONS = ["Pizza", "Sushi", "Tacos", "Pasta", "Salad", "Burger"];

function spinIndex(seed: number, length: number): number {
  const mixed = Math.abs(Math.floor(Math.sin(seed * 0.0137 + 1.7) * 100000));
  return mixed % length;
}

export default defineApp<State>({
  name: "Random Picker",
  description: "Pick a lunch option with a spin animation, shuffle and reset.",
  status: "fun",
  runtime: "TypeScript · apps/random-picker",
  icon: "lab-doom.png",
  softKeys: ["Close", "Shuffle", "Power", "Reset", "Spin"],
  initialState: { options: [...DEFAULT_OPTIONS], cursor: 0, selected: 0, spinning: false, endsAt: 0, spins: 0 },

  onKey({ state, now, toast }, key) {
    if (state.spinning) return undefined;
    const length = state.options.length;
    if (key === "up" || key === "down" || key === "left" || key === "right") {
      const step = key === "down" || key === "right" ? 1 : -1;
      const cursor = (state.cursor + step + length) % length;
      return { cursor, selected: cursor };
    }
    if (key === "ok" || key === "run") {
      toast("Spinning...");
      return { spinning: true, endsAt: now + 1300, cursor: state.cursor };
    }
    if (key === "view") {
      const options = [...state.options.slice(1), state.options[0]];
      toast("Options shuffled");
      return { options, cursor: 0, selected: 0 };
    }
    if (key === "edit") {
      toast("Picker reset");
      return { options: [...DEFAULT_OPTIONS], cursor: 0, selected: 0, spinning: false, endsAt: 0 };
    }
    return undefined;
  },

  onTick({ state, now, toast }) {
    if (!state.spinning || now < state.endsAt) return undefined;
    const selected = spinIndex(state.endsAt + state.spins * 31, state.options.length);
    const choice = state.options[selected] ?? "Pick";
    toast(`Pick: ${choice}`);
    return { spinning: false, selected, cursor: selected, spins: state.spins + 1 };
  },

  draw(gfx, { state, now }) {
    const active = state.spinning
      ? Math.floor(now / 85) % state.options.length
      : state.cursor;
    breadcrumb(gfx, state.spinning ? "Random Picker / spinning" : "Random Picker");
    fill(gfx, 4, 28, 248, 20, C.black);
    text(gfx, state.spinning ? "SPINNING..." : `PICK: ${state.options[state.selected] ?? "-"}`, 128, 43, "active", C.white, "center");
    for (let i = 0; i < state.options.length; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 6 + col * 124;
      const y = 52 + row * 21;
      const chosen = i === active;
      if (chosen) fill(gfx, x, y, 118, 19, C.black);
      else {
        fill(gfx, x, y, 118, 19, C.white);
        fill(gfx, x, y, 118, 1, C.ink);
        fill(gfx, x, y + 18, 118, 1, C.ink);
        fill(gfx, x, y, 1, 19, C.ink);
        fill(gfx, x + 117, y, 1, 19, C.ink);
      }
      text(gfx, `${i + 1}. ${state.options[i]}`, x + 8, y + 13, "row", chosen ? C.white : C.ink, "left", 104);
    }
    text(gfx, "UP/DN select  RUN spin  VIEW shuffle", 8, 123, "row", C.dim, "left", 244);
  },
});
