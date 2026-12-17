import { C, defineApp, fill, gauge, text } from "../../src/flipper/custom";

interface State {
  count: number;
}

export default defineApp<State>({
  name: "My App",
  description: "Starter app from apps/_template. Copy the folder, rename it and edit app.ts.",
  status: "custom",
  runtime: "TypeScript · apps/my-app",
  softKeys: ["Close", "Info", "Power", "", "Count"],
  initialState: { count: 0 },

  onOpen({ toast }) {
    toast("My App started");
  },

  onKey({ state, toast, modal }, key) {
    if (key === "ok" || key === "run") {
      const count = state.count + 1;
      toast(`Count: ${count}`);
      return { count };
    }
    if (key === "view") {
      modal("My App", ["OK or RUN: add 1", "VIEW: this info", "BACK: close the app"]);
    }
    // Return a partial state to change it; return nothing to keep it.
    return undefined;
  },

  // Uncomment to handle BACK yourself and keep the app open:
  // onBack() { return {}; },

  draw(gfx, { state, now }) {
    // System bars: status y 0..13, soft keys y 130..144. Draw between them.
    fill(gfx, 4, 24, 248, 26, C.black);
    text(gfx, "MY APP", 10, 42, "active", C.white);
    text(gfx, String(state.count), 246, 42, "active", C.white, "right");
    gauge(gfx, 16, 68, 224, 10, (state.count % 10) / 10);
    text(gfx, "OK: add 1   VIEW: info", 16, 98, "row", C.ink);
    const dots = ".".repeat(1 + (Math.floor(now / 400) % 3));
    text(gfx, `Ready${dots}`, 16, 116, "row", C.dim);
  },
});
