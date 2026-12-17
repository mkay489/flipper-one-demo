import { C, breadcrumb, clamp, defineApp, fill, selectedFrame, text } from "../../src/flipper/custom";

interface Entry {
  label: string;
  amount: number;
  category: string;
}

interface State {
  cursor: number;
  entries: Entry[];
  poolIndex: number;
}

const START: Entry[] = [
  { label: "Coffee", amount: 4, category: "Food" },
  { label: "Train ticket", amount: 12, category: "Travel" },
  { label: "Lunch", amount: 14, category: "Food" },
  { label: "Phone plan", amount: 25, category: "Bills" },
  { label: "Notebook", amount: 9, category: "Other" },
];

const POOL: Entry[] = [
  { label: "Bakery", amount: 6, category: "Food" },
  { label: "Bus fare", amount: 3, category: "Travel" },
  { label: "Streaming", amount: 11, category: "Bills" },
  { label: "Museum", amount: 16, category: "Other" },
  { label: "Groceries", amount: 32, category: "Food" },
  { label: "Taxi", amount: 19, category: "Travel" },
];

const CATEGORIES = ["Food", "Travel", "Bills", "Other"];

function totalOf(entries: Entry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export default defineApp<State>({
  name: "Expense Log",
  description: "Track small expenses by category, adjust amounts and add entries.",
  status: "finance",
  runtime: "TypeScript · apps/expense-log",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Add", "Power", "Remove", "Cycle"],
  initialState: () => ({
    cursor: 0,
    entries: START.map((entry) => ({ ...entry })),
    poolIndex: 0,
  }),

  onKey({ state, toast }, key) {
    if (key === "up" || key === "down") {
      const cursor = clamp(state.cursor + (key === "down" ? 1 : -1), 0, state.entries.length - 1);
      return { cursor };
    }
    if (key === "left" || key === "right") {
      const delta = key === "right" ? 1 : -1;
      const entries = state.entries.map((entry, index) =>
        index === state.cursor ? { ...entry, amount: clamp(entry.amount + delta, 1, 999) } : entry,
      );
      const current = entries[state.cursor];
      if (current) toast(`${current.label}: $${current.amount}`);
      return { entries };
    }
    if (key === "view") {
      if (state.entries.length >= 12) {
        toast("Expense log is full (12)");
        return undefined;
      }
      const template = POOL[state.poolIndex % POOL.length];
      const next = [...state.entries, { ...template }];
      toast(`Added ${template.label}`);
      return { entries: next, cursor: next.length - 1, poolIndex: state.poolIndex + 1 };
    }
    if (key === "edit") {
      if (state.entries.length <= 1) {
        toast("Keep at least one entry");
        return undefined;
      }
      const removed = state.entries[state.cursor];
      const entries = state.entries.filter((_, index) => index !== state.cursor);
      toast(`Removed ${removed?.label ?? "entry"}`);
      return { entries, cursor: clamp(state.cursor, 0, entries.length - 1) };
    }
    if (key === "ok" || key === "run") {
      const entries = state.entries.map((entry, index) => {
        if (index !== state.cursor) return entry;
        const next = CATEGORIES[(CATEGORIES.indexOf(entry.category) + 1) % CATEGORIES.length];
        return { ...entry, category: next };
      });
      const current = entries[state.cursor];
      if (current) toast(`${current.label}: ${current.category}`);
      return { entries };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const total = totalOf(state.entries);
    const start = clamp(state.cursor - 1, 0, Math.max(0, state.entries.length - 4));
    breadcrumb(gfx, `Expenses / Total $${total}`);
    fill(gfx, 4, 28, 248, 16, C.black);
    text(gfx, `${state.entries.length} entries`, 9, 40, "row", C.mid);
    text(gfx, "L/R amount  RUN category", 246, 40, "row", C.mid, "right");
    const visible = state.entries.slice(start, start + 4);
    visible.forEach((entry, index) => {
      const gi = start + index;
      const y = 48 + index * 18;
      if (gi === state.cursor) selectedFrame(gfx, 4, y, 248, 17);
      text(gfx, entry.label, 9, y + 12, "row", C.ink, "left", 116);
      text(gfx, entry.category, 138, y + 12, "title", C.mid, "left", 60);
      text(gfx, `$${entry.amount}`, 246, y + 12, "row", C.ink, "right");
    });
  },
});
