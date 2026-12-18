import { C, breadcrumb, clamp, defineApp, fill, gauge, rule, text } from "../../src/flipper/custom";

interface State {
  count: number;
  step: number;
  lastKey: string;
}

export default defineApp<State>({
  name: "Counter",
  description: "Example custom app from apps/example-counter. OK adds, left/right changes the step.",
  status: "custom",
  runtime: "TypeScript · apps/example-counter",
  softKeys: ["Close", "Reset", "Power", "Info", "+Step"],
  initialState: { count: 0, step: 1, lastKey: "none" },

  onOpen({ toast }) {
    toast("Counter ready");
  },

  onKey({ state, toast, modal }, key) {
    if (key === "ok" || key === "run") {
      const count = state.count + state.step;
      toast(`${state.count} + ${state.step} = ${count}`);
      return { count, lastKey: key.toUpperCase() };
    }
    if (key === "left" || key === "right") {
      const delta = key === "right" ? 1 : -1;
      const step = clamp(state.step + delta, 1, 9);
      toast(`Step ${step}`);
      return { step, lastKey: key.toUpperCase() };
    }
    if (key === "view") {
      return { count: 0, step: 1, lastKey: "RESET" };
    }
    if (key === "edit") {
      modal("Counter", [
        "OK / RUN: add the step",
        "LEFT / RIGHT: step 1..9",
        "VIEW: reset to zero",
        "BACK: close the app",
      ]);
      return { lastKey: "INFO" };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Counter");
    fill(gfx, 4, 28, 248, 26, C.black);
    text(gfx, String(state.count), 12, 47, "active", C.white);
    text(gfx, `STEP ${state.step}`, 246, 47, "active", C.white, "right");

    rule(gfx, 4, 252, 62, C.divider);
    text(gfx, "Step size", 8, 77, "row", C.mid);
    text(gfx, `x${state.step}`, 248, 77, "row", C.ink, "right");
    text(gfx, "Last key", 8, 93, "row", C.mid);
    text(gfx, state.lastKey, 248, 93, "row", C.ink, "right");
    gauge(gfx, 8, 101, 240, 8, (state.count % 10) / 10);
    text(gfx, "OK add  L/R step  VIEW reset", 128, 122, "row", C.dim, "center", 244);
  },
});
