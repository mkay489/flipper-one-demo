import { C, breadcrumb, clamp, defineApp, selectedFrame, text } from "../../src/flipper/custom";

interface State {
  cursor: number;
  tripDays: number;
  packed: boolean[];
}

const ITEMS = [
  "Passport",
  "Charger",
  "USB-C cable",
  "Headphones",
  "Toothbrush",
  "T-shirts",
  "Socks",
  "Jacket",
  "Snacks",
  "Notebook",
];
const TRIPS = [1, 3, 7, 14];

function suggested(index: number, days: number): number {
  if (index === 5 || index === 6) return Math.max(1, Math.ceil(days / 2));
  if (index === 2 || index === 8) return days > 3 ? 2 : 1;
  return 1;
}

export default defineApp<State>({
  name: "Packing List",
  description: "Check off travel essentials with trip length and suggested quantities.",
  status: "travel",
  runtime: "TypeScript · apps/packing-list",
  icon: "folder.png",
  softKeys: ["Close", "Trip", "Power", "Reset", "Pack"],
  initialState: () => ({
    cursor: 0,
    tripDays: 3,
    packed: ITEMS.map((_, index) => index === 0 || index === 3),
  }),

  onKey({ state, toast }, key) {
    if (key === "up" || key === "down") {
      const cursor = (state.cursor + (key === "down" ? 1 : ITEMS.length - 1)) % ITEMS.length;
      return { cursor };
    }
    if (key === "ok" || key === "run") {
      const packed = state.packed.map((value, index) => (index === state.cursor ? !value : value));
      toast(`${ITEMS[state.cursor]}: ${packed[state.cursor] ? "packed" : "open"}`);
      return { packed };
    }
    if (key === "view" || key === "left" || key === "right") {
      const step = key === "left" ? -1 : 1;
      const current = Math.max(0, TRIPS.indexOf(state.tripDays));
      const tripDays = TRIPS[(current + step + TRIPS.length) % TRIPS.length];
      toast(`${tripDays}-day trip`);
      return { tripDays };
    }
    if (key === "edit") {
      toast("Pack list reset");
      return { packed: ITEMS.map(() => false), cursor: 0 };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const done = state.packed.filter(Boolean).length;
    const start = clamp(state.cursor - 2, 0, Math.max(0, ITEMS.length - 5));
    breadcrumb(gfx, `Packing List / ${done} of ${ITEMS.length} / ${state.tripDays}d`);
    for (let i = 0; i < 5; i += 1) {
      const gi = start + i;
      if (gi >= ITEMS.length) break;
      const y = 28 + i * 20;
      if (gi === state.cursor) selectedFrame(gfx, 4, y, 248, 19);
      const isPacked = state.packed[gi];
      text(gfx, isPacked ? "[x]" : "[ ]", 9, y + 13, "row", C.ink);
      text(gfx, ITEMS[gi], 36, y + 13, "row", C.ink, "left", 154);
      text(gfx, `x${suggested(gi, state.tripDays)}`, 246, y + 13, "row", isPacked ? C.mid : C.ink, "right");
    }
  },
});
