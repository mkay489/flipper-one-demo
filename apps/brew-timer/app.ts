import { C, breadcrumb, clamp, defineApp, fill, gauge, rule, text } from "../../src/flipper/custom";

const METHODS = [
  { name: "V60", ratio: 16, stages: [{ label: "Bloom", at: 45 }, { label: "Pour", at: 105 }, { label: "Drawdown", at: 165 }] },
  { name: "French Press", ratio: 15, stages: [{ label: "Steep", at: 240 }, { label: "Plunge", at: 270 }] },
  { name: "AeroPress", ratio: 14, stages: [{ label: "Brew", at: 90 }, { label: "Press", at: 120 }] },
];

function mmss(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(total / 60))}:${String(total % 60).padStart(2, "0")}`;
}

interface State {
  method: number;
  cups: number;
  startedAt: number;
  running: boolean;
  done: boolean;
}

export default defineApp<State>({
  name: "Brew Timer",
  description: "Coffee brew guide with three methods, cup scaling, staged countdown and tick marks.",
  status: "coffee",
  runtime: "TypeScript · apps/brew-timer",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Start"],
  initialState: { method: 0, cups: 2, startedAt: 0, running: false, done: false },

  onTick({ state, now, toast }) {
    if (!state.running) return;
    const method = METHODS[state.method];
    const target = method.stages[method.stages.length - 1].at;
    if (now - state.startedAt >= target * 1000) {
      toast(`${method.name} complete`);
      return { running: false, done: true };
    }
    return;
  },

  onKey({ state, now, modal, toast }, key) {
    const method = METHODS[state.method];
    if (key === "view") {
      modal("Brew Timer", [
        "Mock pour-over guide, no heat control.",
        "L/R: choose method",
        "UP/DOWN: 1-4 cups",
        "OK/RUN: start timer again",
        "EDIT: reset to V60 / 2 cups",
      ]);
      return;
    }
    if (key === "run" || key === "ok") {
      toast(`${method.name} started / ${state.cups * 250} g`);
      return { startedAt: now, running: true, done: false };
    }
    if (key === "edit") {
      toast("Brew guide reset");
      return { method: 0, cups: 2, startedAt: now, running: false, done: false };
    }
    if (key === "left" || key === "right") {
      const index = (state.method + (key === "right" ? 1 : METHODS.length - 1)) % METHODS.length;
      toast(METHODS[index].name);
      return { method: index, startedAt: 0, running: false, done: false };
    }
    if (key === "up" || key === "down") {
      const cups = clamp(state.cups + (key === "up" ? 1 : -1), 1, 4);
      toast(`${cups} cups / ${cups * 250} g`);
      return { cups };
    }
    return;
  },

  draw(gfx, { state, now }) {
    const method = METHODS[state.method];
    const target = method.stages[method.stages.length - 1].at;
    const elapsed = state.done ? target : state.running ? Math.max(0, (now - state.startedAt) / 1000) : 0;
    const remaining = Math.max(0, target - elapsed);
    let stage = method.stages.length - 1;
    for (let i = 0; i < method.stages.length; i += 1) {
      if (elapsed < method.stages[i].at) {
        stage = i;
        break;
      }
    }

    breadcrumb(gfx, `Brew Timer / ${method.name}`);
    text(gfx, `${state.cups} cups  ${state.cups * 250} g`, 6, 42, "row", C.ink);
    text(gfx, `1:${method.ratio} ratio / 94 C`, 250, 42, "row", C.mid, "right");
    rule(gfx, 4, 252, 47, C.divider);

    text(gfx, mmss(remaining), 8, 75, "active", C.ink);
    text(gfx, state.done ? "DONE" : state.running ? "BREWING" : "READY", 248, 60, "active", C.ink, "right");
    text(gfx, `${method.stages[stage].label} ${stage + 1}/${method.stages.length}`, 248, 76, "row", C.mid, "right");

    gauge(gfx, 8, 85, 240, 9, clamp(elapsed / target, 0, 1));
    method.stages.forEach((item) => {
      const x = 8 + Math.round((item.at / target) * 238);
      fill(gfx, x, 85, 2, 9, C.black);
    });
    text(gfx, "Stage marks", 6, 103, "title", C.dim);
    method.stages.forEach((item, i) => {
      const colW = Math.floor(242 / method.stages.length);
      const x = 8 + i * colW + Math.floor(colW / 2);
      text(gfx, `${item.label} ${mmss(item.at)}`, x, 116, i === stage ? "row" : "title", i === stage ? C.ink : C.mid, "center", colW - 2);
    });
    text(gfx, "L/R method  UP/DN cups  OK/RUN start", 6, 127, "row", C.dim, "left", 244);
  },
});
