import { C, breadcrumb, defineApp, gauge, menu, text } from "../../src/flipper/custom";

const DRINKS = [
  { name: "Espresso", mg: 63 },
  { name: "Coffee", mg: 95 },
  { name: "Latte", mg: 110 },
  { name: "Green tea", mg: 28 },
  { name: "Energy can", mg: 160 },
];

interface State {
  counts: number[];
  cursor: number;
}

export default defineApp<State>({
  name: "Caffeine Log",
  description: "Mock daily caffeine tracker with five drinks, 400 mg gauge and half-life summary.",
  status: "health",
  runtime: "TypeScript · apps/caffeine-log",
  icon: "lab-radio.png",
  softKeys: ["Close", "Info", "Power", "Clear", "Summary"],
  initialState: { counts: [2, 1, 0, 0, 0], cursor: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Caffeine Log", ["Mock tracker, not medical advice.", "UP or OK: add one cup", "DOWN: remove one cup", "L/R: choose drink  EDIT: clear", "RUN: summary"]);
      return;
    }
    if (key === "left" || key === "right") {
      return { cursor: (state.cursor + (key === "right" ? 1 : DRINKS.length - 1)) % DRINKS.length };
    }
    if (key === "up" || key === "ok") {
      const counts = state.counts.map((value, i) => (i === state.cursor ? Math.min(6, value + 1) : value));
      toast(`${DRINKS[state.cursor].name} x${counts[state.cursor]}`);
      return { counts };
    }
    if (key === "down") {
      const counts = state.counts.map((value, i) => (i === state.cursor ? Math.max(0, value - 1) : value));
      toast(`${DRINKS[state.cursor].name} x${counts[state.cursor]}`);
      return { counts };
    }
    if (key === "edit") {
      toast("Caffeine day cleared");
      return { counts: DRINKS.map(() => 0) };
    }
    if (key === "run") {
      const total = state.counts.reduce((sum, count, i) => sum + count * DRINKS[i].mg, 0);
      const cups = state.counts.reduce((sum, count) => sum + count, 0);
      modal("Caffeine Summary", [
        `Total: ${total} mg`,
        `Cups: ${cups}`,
        `Limit: 400 mg / ${Math.round((total / 400) * 100)}%`,
        "Half-life: about 5 h (mock)",
        "Tip: last cup 8 h before bed.",
      ]);
      return;
    }
    return;
  },

  draw(gfx, { state }) {
    const total = state.counts.reduce((sum, count, i) => sum + count * DRINKS[i].mg, 0);
    const cups = state.counts.reduce((sum, count) => sum + count, 0);
    breadcrumb(gfx, "Caffeine Log / mock tracker");
    text(gfx, `${total} mg`, 6, 45, "active", C.ink);
    gauge(gfx, 122, 36, 128, 8, Math.min(1, total / 400));
    text(gfx, `${cups} cups / ${Math.round((total / 400) * 100)}% of 400 mg`, 122, 45, "row", total > 400 ? C.ink : C.mid, "left", 126);
    const rows = DRINKS.map((drink, i) => ({
      label: drink.name,
      status: `x${state.counts[i]} / ${state.counts[i] * drink.mg} mg`,
    }));
    menu(gfx, rows, state.cursor, { top: 50, rowHeight: 15, visible: 5 });
  },
});
