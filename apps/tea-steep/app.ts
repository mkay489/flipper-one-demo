import { C, breadcrumb, clamp, defineApp, fill, gauge, rule, text } from "../../src/flipper/custom";

const TEAS = [
  { name: "Green", temp: 75, seconds: 120 },
  { name: "Black", temp: 95, seconds: 180 },
  { name: "Oolong", temp: 90, seconds: 210 },
  { name: "Herbal", temp: 100, seconds: 300 },
  { name: "White", temp: 80, seconds: 240 },
];

function mmss(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(total / 60))}:${String(total % 60).padStart(2, "0")}`;
}

interface State {
  tea: number;
  extra: number;
  startedAt: number;
  running: boolean;
  done: boolean;
}

export default defineApp<State>({
  name: "Tea Steep",
  description: "Tea timer with five tea types, steep-time offsets and a countdown gauge.",
  status: "tea",
  runtime: "TypeScript · apps/tea-steep",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Steep"],
  initialState: { tea: 0, extra: 0, startedAt: 0, running: false, done: false },

  onTick({ state, now, toast }) {
    if (!state.running) return;
    const target = TEAS[state.tea].seconds + state.extra;
    if (now - state.startedAt >= target * 1000) {
      toast(`${TEAS[state.tea].name} tea ready`);
      return { running: false, done: true };
    }
    return;
  },

  onKey({ state, now, modal, toast }, key) {
    const tea = TEAS[state.tea];
    if (key === "view") {
      modal("Tea Steep", ["Mock steeping timer, no heater control.", "L/R: choose tea", "UP/DOWN: add/sub 15 s", "OK/RUN: start again", "EDIT: reset to green tea"]);
      return;
    }
    if (key === "run" || key === "ok") {
      toast(`${tea.name} / ${mmss(tea.seconds + state.extra)}`);
      return { startedAt: now, running: true, done: false };
    }
    if (key === "edit") {
      toast("Tea timer reset");
      return { tea: 0, extra: 0, startedAt: now, running: false, done: false };
    }
    if (key === "left" || key === "right") {
      const index = (state.tea + (key === "right" ? 1 : TEAS.length - 1)) % TEAS.length;
      toast(`${TEAS[index].name} / ${TEAS[index].temp} C`);
      return { tea: index, extra: 0, startedAt: 0, running: false, done: false };
    }
    if (key === "up" || key === "down") {
      const extra = clamp(state.extra + (key === "up" ? 15 : -15), -60, 90);
      toast(`Steep offset ${extra >= 0 ? "+" : ""}${extra} s`);
      return { extra };
    }
    return;
  },

  draw(gfx, { state, now }) {
    const tea = TEAS[state.tea];
    const target = tea.seconds + state.extra;
    const elapsed = state.done ? target : state.running ? Math.max(0, (now - state.startedAt) / 1000) : 0;
    const remaining = Math.max(0, target - elapsed);
    const strength = state.extra > 0 ? "Stronger" : state.extra < 0 ? "Lighter" : "Standard";

    breadcrumb(gfx, "Tea Steep / countdown");
    text(gfx, tea.name, 8, 45, "active", C.ink);
    text(gfx, `${tea.temp} C / ${tea.seconds}s${state.extra !== 0 ? ` ${state.extra > 0 ? "+" : ""}${state.extra}s` : ""}`, 248, 45, "row", C.mid, "right");
    rule(gfx, 4, 252, 49, C.divider);

    text(gfx, mmss(remaining), 8, 78, "active", C.ink);
    text(gfx, state.done ? "DONE" : state.running ? "STEEPING" : "READY", 248, 63, "active", C.ink, "right");
    text(gfx, strength, 248, 79, "row", C.mid, "right");
    gauge(gfx, 8, 87, 240, 9, clamp(elapsed / target, 0, 1));

    text(gfx, "TEA", 6, 113, "title", C.dim);
    TEAS.forEach((item, i) => {
      const x = 20 + i * 46;
      text(gfx, item.name, x + 19, 113, i === state.tea ? "row" : "title", i === state.tea ? C.ink : C.dim, "center", 42);
      if (i === state.tea) fill(gfx, x, 116, 38, 2, C.black);
    });
    text(gfx, "L/R tea  UP/DN +-15s  OK/RUN steep", 6, 127, "row", C.dim, "left", 244);
  },
});
