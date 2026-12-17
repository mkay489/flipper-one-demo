import { C, breadcrumb, clamp, defineApp, fill, gauge, text } from "../../src/flipper/custom";

interface State {
  steps: number;
  goal: number;
  active: boolean;
  tickAt: number;
}

export default defineApp<State>({
  name: "Pedometer",
  description: "Simulated step counter with goal gauge, distance estimate and auto-walk mode.",
  status: "mock",
  runtime: "TypeScript · apps/pedometer",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Walk"],
  initialState: { steps: 3240, goal: 8000, active: false, tickAt: 0 },

  onTick({ state, now }) {
    if (!state.active) return;
    const gone = now - state.tickAt;
    if (gone < 800) return;
    const bursts = Math.floor(gone / 800);
    return { steps: state.steps + bursts * 14, tickAt: now - (gone % 800) };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Pedometer", ["Simulated motion data only.", "OK: add 250 steps", "UP/DOWN: add/sub 100 steps", "L/R: change goal by 500", "RUN: auto-walk on/off", "EDIT: reset steps"]);
      return;
    }
    if (key === "run") {
      const active = !state.active;
      toast(active ? "Auto-walk on" : "Auto-walk paused");
      return { active, tickAt: now };
    }
    if (key === "edit") {
      toast("Steps reset");
      return { steps: 0, active: false, tickAt: now };
    }
    if (key === "left" || key === "right") {
      const goal = clamp(state.goal + (key === "right" ? 500 : -500), 1000, 20000);
      toast(`Goal ${goal} steps`);
      return { goal };
    }
    if (key === "up" || key === "down") {
      const steps = Math.max(0, state.steps + (key === "up" ? 100 : -100));
      return { steps };
    }
    if (key === "ok") {
      const steps = state.steps + 250;
      toast(`+250 steps / ${steps}`);
      return { steps };
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Pedometer / simulated motion");
    const pct = clamp(state.steps / state.goal, 0, 1);
    text(gfx, `GOAL ${state.goal.toLocaleString("en-US")}`, 6, 43, "row", C.mid);
    text(gfx, "7 DAY", 248, 43, "row", C.dim, "right");
    text(gfx, state.steps.toLocaleString("en-US"), 8, 63, "active", C.ink);
    text(gfx, "STEPS", 8, 75, "title", C.mid);

    const week = [0.42, 0.7, 0.58, 0.86, 0.64, 0.78, clamp(pct, 0.15, 1)];
    week.forEach((value, i) => {
      const h = Math.max(3, Math.round(value * 24));
      fill(gfx, 178 + i * 10, 75 - h, 7, h, i === week.length - 1 ? C.black : 150);
    });

    gauge(gfx, 8, 82, 162, 9, pct);
    text(gfx, `${Math.round(pct * 100)}%`, 248, 90, "row", C.ink, "right");
    const km = (state.steps * 0.00076).toFixed(2);
    const kcal = Math.round(state.steps * 0.04);
    const remaining = Math.max(0, state.goal - state.steps);
    text(gfx, `Distance ${km} km`, 8, 104, "row", C.ink);
    text(gfx, `Energy ${kcal} kcal`, 248, 104, "row", C.ink, "right");
    text(gfx, remaining === 0 ? "Goal reached / mock sensor" : `${remaining} steps to goal`, 8, 116, "row", C.mid);
    text(gfx, "UP/DN +-100  OK +250  RUN auto-walk", 6, 127, "row", C.dim, "left", 244);
  },
});
