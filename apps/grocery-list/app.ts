import { C, breadcrumb, clamp, defineApp, rule, selectedFrame, text } from "../../src/flipper/custom";

interface Item {
  name: string;
  done: boolean;
  qty: number;
}

interface State {
  cursor: number;
  items: Item[];
  poolIndex: number;
}

const START_ITEMS: Item[] = [
  { name: "Oat milk", done: false, qty: 2 },
  { name: "Tomatoes", done: false, qty: 6 },
  { name: "Pasta", done: true, qty: 1 },
  { name: "Coffee beans", done: false, qty: 1 },
  { name: "Bananas", done: false, qty: 4 },
  { name: "Olive oil", done: false, qty: 1 },
];

const EXTRA_POOL = ["Basil", "Bread", "Cheese", "Lemons", "Rice", "Yogurt", "Onions", "Eggs"];

export default defineApp<State>({
  name: "Grocery List",
  description: "Check off groceries, change quantities, add staples and clear bought items.",
  status: "list",
  runtime: "TypeScript · apps/grocery-list",
  icon: "folder.png",
  softKeys: ["Close", "Add", "Power", "Clear", "Toggle"],
  initialState: () => ({
    cursor: 0,
    items: START_ITEMS.map((item) => ({ ...item })),
    poolIndex: 0,
  }),

  onKey({ state, toast }, key) {
    if (key === "up" || key === "down") {
      const cursor = clamp(state.cursor + (key === "down" ? 1 : -1), 0, state.items.length - 1);
      return { cursor };
    }
    if (key === "ok" || key === "run") {
      const items = state.items.map((item, index) =>
        index === state.cursor ? { ...item, done: !item.done } : item,
      );
      const current = items[state.cursor];
      if (current) toast(`${current.name}: ${current.done ? "bought" : "needed"}`);
      return { items };
    }
    if (key === "left" || key === "right") {
      const delta = key === "right" ? 1 : -1;
      const items = state.items.map((item, index) =>
        index === state.cursor ? { ...item, qty: clamp(item.qty + delta, 1, 9) } : item,
      );
      const current = items[state.cursor];
      if (current) toast(`${current.name} x${current.qty}`);
      return { items };
    }
    if (key === "view") {
      if (state.items.length >= 12) {
        toast("List is full (12 items)");
        return undefined;
      }
      const name = EXTRA_POOL[state.poolIndex % EXTRA_POOL.length];
      const next = [...state.items, { name, done: false, qty: 1 }];
      toast(`Added ${name}`);
      return { items: next, cursor: next.length - 1, poolIndex: state.poolIndex + 1 };
    }
    if (key === "edit") {
      const items = state.items.filter((item) => !item.done);
      toast(items.length === state.items.length ? "Nothing bought yet" : "Bought items cleared");
      return { items: items.length ? items : [{ name: "Oat milk", done: false, qty: 2 }], cursor: 0 };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const total = state.items.length;
    const bought = state.items.filter((item) => item.done).length;
    const start = clamp(state.cursor - 1, 0, Math.max(0, total - 4));
    breadcrumb(gfx, `Grocery List / ${bought} of ${total}`);
    const visible = state.items.slice(start, start + 4);
    visible.forEach((item, index) => {
      const gi = start + index;
      const y = 29 + index * 20;
      if (gi === state.cursor) selectedFrame(gfx, 4, y, 244, 19);
      text(gfx, item.done ? "[x]" : "[ ]", 9, y + 13, "row", C.ink);
      text(gfx, item.name, 36, y + 13, "row", C.ink, "left", 150);
      text(gfx, `x${item.qty}`, 246, y + 13, "row", item.done ? C.mid : C.ink, "right");
    });
    rule(gfx, 8, 248, 113, C.rule);
    text(gfx, "OK toggle  L/R qty  VIEW add  EDIT clear", 8, 124, "row", C.dim, "left", 240);
  },
});
