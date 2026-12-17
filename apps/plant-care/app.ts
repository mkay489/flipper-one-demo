import { C, breadcrumb, clamp, defineApp, gauge, selectedFrame, text } from "../../src/flipper/custom";

const PLANTS = [
  { name: "Monstera", light: "Bright indirect", every: 7, tip: "Let the top soil dry out." },
  { name: "Basil", light: "Full sun", every: 2, tip: "Pinch flowers to keep leaves sweet." },
  { name: "Snake Plant", light: "Low to bright", every: 14, tip: "Tolerates dry soil very well." },
  { name: "Fern", light: "Shade / humid", every: 3, tip: "Keep soil evenly moist." },
  { name: "Cactus", light: "Direct sun", every: 21, tip: "Water only when fully dry." },
];

const DEFAULT_MOISTURE = [62, 28, 45, 74, 19];

interface State {
  index: number;
  moisture: number[];
}

export default defineApp<State>({
  name: "Plant Care",
  description: "Mock plant moisture tracker for five houseplants with watering toggles and care tips.",
  status: "garden",
  runtime: "TypeScript · apps/plant-care",
  icon: "lab-thermals.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Due"],
  initialState: { index: 0, moisture: [...DEFAULT_MOISTURE] },

  onKey({ state, modal, toast }, key) {
    const plant = PLANTS[state.index];
    if (key === "view") {
      modal(plant.name, [
        `Light: ${plant.light}`,
        `Water: every ${plant.every} days`,
        `Moisture: ${state.moisture[state.index]}%`,
        `Tip: ${plant.tip}`,
        "Mock sensor values, not live data.",
      ]);
      return;
    }
    if (key === "up" || key === "down") {
      const index = (state.index + (key === "up" ? PLANTS.length - 1 : 1)) % PLANTS.length;
      toast(PLANTS[index].name);
      return { index };
    }
    if (key === "left" || key === "right") {
      const moisture = state.moisture.map((value, i) =>
        i === state.index ? Math.round(clamp(value + (key === "right" ? 10 : -10), 0, 100)) : value,
      );
      toast(`${plant.name} ${moisture[state.index]}%`);
      return { moisture };
    }
    if (key === "ok") {
      const moisture = state.moisture.map((value, i) => (i === state.index ? 100 : value));
      toast(`${plant.name} watered`);
      return { moisture };
    }
    if (key === "edit") {
      toast("Garden reset");
      return { index: 0, moisture: [...DEFAULT_MOISTURE] };
    }
    if (key === "run") {
      let found = -1;
      for (let step = 1; step <= PLANTS.length; step += 1) {
        const i = (state.index + step) % PLANTS.length;
        if (state.moisture[i] < 40) {
          found = i;
          break;
        }
      }
      if (found < 0) {
        toast("All plants watered");
        return;
      }
      toast(`Due: ${PLANTS[found].name}`);
      return { index: found };
    }
    return;
  },

  draw(gfx, { state }) {
    const plant = PLANTS[state.index];
    breadcrumb(gfx, "Plant Care / mock moisture");
    text(gfx, plant.name, 6, 42, "active", C.ink);
    text(gfx, `${state.moisture[state.index]}% ${state.moisture[state.index] < 40 ? "DUE" : "OK"}`, 250, 42, "row", state.moisture[state.index] < 40 ? C.ink : C.mid, "right");

    PLANTS.forEach((item, i) => {
      const rowY = 57 + i * 13;
      if (i === state.index) selectedFrame(gfx, 4, rowY - 10, 244, 13);
      text(gfx, item.name, 9, rowY, i === state.index ? "active" : "row", C.ink, "left", 84);
      gauge(gfx, 100, rowY - 7, 118, 6, state.moisture[i] / 100);
      text(gfx, `${state.moisture[i]}%`, 248, rowY, "row", i === state.index ? C.ink : C.mid, "right");
    });

    text(gfx, `${plant.light} / water every ${plant.every} d`, 6, 124, "row", C.mid, "left", 244);
  },
});
