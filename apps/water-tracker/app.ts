import { C, breadcrumb, clamp, defineApp, fill, gauge, text } from "../../src/flipper/custom";

interface State {
  glasses: number;
  goal: number;
  sizeMl: number;
}

export default defineApp<State>({
  name: "Water Tracker",
  description: "Log glasses of water, adjust your daily goal and glass size.",
  status: "health",
  runtime: "TypeScript · apps/water-tracker",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Undo", "Power", "Reset", "+Glass"],
  initialState: { glasses: 3, goal: 8, sizeMl: 250 },

  onKey({ state, toast }, key) {
    if (key === "ok" || key === "run") {
      const glasses = clamp(state.glasses + 1, 0, 20);
      toast(glasses >= state.goal ? "Goal reached!" : `Glass ${glasses}/${state.goal}`);
      return { glasses };
    }
    if (key === "view") {
      const glasses = clamp(state.glasses - 1, 0, 20);
      toast(glasses === 0 ? "Log cleared" : `Undone: ${glasses}/${state.goal}`);
      return { glasses };
    }
    if (key === "edit") {
      toast("Day reset");
      return { glasses: 0 };
    }
    if (key === "up" || key === "down") {
      const goal = clamp(state.goal + (key === "up" ? 1 : -1), 4, 14);
      toast(`Goal: ${goal} glasses`);
      return { goal };
    }
    if (key === "left" || key === "right") {
      const sizeMl = clamp(state.sizeMl + (key === "right" ? 50 : -50), 150, 500);
      toast(`${sizeMl} ml per glass`);
      return { sizeMl };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const liters = (state.glasses * state.sizeMl) / 1000;
    const goalLiters = (state.goal * state.sizeMl) / 1000;
    const progress = clamp(state.glasses / state.goal, 0, 1);
    breadcrumb(gfx, "Water Tracker");
    fill(gfx, 4, 28, 248, 34, C.black);
    text(gfx, `${liters.toFixed(2)} L`, 10, 51, "active", C.white);
    text(gfx, `of ${goalLiters.toFixed(2)} L`, 246, 51, "row", C.white, "right");
    text(gfx, `${state.glasses}/${state.goal} glasses`, 10, 41, "row", C.mid);
    text(gfx, `${Math.round(progress * 100)}%`, 246, 41, "row", C.mid, "right");
    const slots = Math.min(14, state.goal);
    for (let i = 0; i < slots; i += 1) {
      const x = 8 + i * 17;
      const full = i < state.glasses;
      fill(gfx, x, 74, 12, 26, full ? C.black : C.white);
      if (!full) {
        fill(gfx, x, 74, 12, 2, C.ink);
        fill(gfx, x, 74, 1, 26, C.ink);
        fill(gfx, x + 11, 74, 1, 26, C.ink);
        fill(gfx, x, 98, 12, 1, C.ink);
      } else {
        fill(gfx, x + 3, 78, 2, 14, C.white);
      }
    }
    gauge(gfx, 8, 104, 240, 8, progress);
    text(gfx, `UP/DN goal  L/R size ${state.sizeMl}ml`, 8, 124, "row", C.dim, "left", 240);
  },
});
