import { C, breadcrumb, clamp, defineApp, fill, gauge, rule, selectedFrame, text } from "../../src/flipper/custom";

interface State {
  cursor: number;
  budget: number;
  spent: number[];
  adjustBudget: boolean;
}

const CATEGORIES = [
  { name: "Rent", share: 0.4 },
  { name: "Food", share: 0.25 },
  { name: "Transit", share: 0.15 },
  { name: "Fun", share: 0.2 },
];

function money(value: number): string {
  return `$${value.toFixed(0)}`;
}

export default defineApp<State>({
  name: "Budget Planner",
  description: "Plan a monthly budget across four categories and track spending.",
  status: "finance",
  runtime: "TypeScript · apps/budget-planner",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Mode", "Power", "Reset", "Spend"],
  initialState: { cursor: 0, budget: 2000, spent: [760, 320, 90, 140], adjustBudget: false },

  onKey({ state, toast }, key) {
    if (key === "up" || key === "down") {
      const cursor = (state.cursor + (key === "down" ? 1 : CATEGORIES.length - 1)) % CATEGORIES.length;
      return { cursor };
    }
    if (key === "left" || key === "right") {
      const step = key === "right" ? 1 : -1;
      if (state.adjustBudget) {
        const budget = clamp(state.budget + step * 50, 400, 4000);
        toast(`Budget ${money(budget)}`);
        return { budget };
      }
      const spent = state.spent.map((value, index) =>
        index === state.cursor ? clamp(value + step * 10, 0, 4000) : value,
      );
      toast(`${CATEGORIES[state.cursor].name}: ${money(spent[state.cursor])}`);
      return { spent };
    }
    if (key === "ok" || key === "run") {
      if (key === "run" || !state.adjustBudget) {
        const spent = state.spent.map((value, index) =>
          index === state.cursor ? clamp(value + 10, 0, 4000) : value,
        );
        toast(`${CATEGORIES[state.cursor].name}: +$10`);
        return { spent };
      }
      return undefined;
    }
    if (key === "view") {
      toast(state.adjustBudget ? "Adjusting spending" : "Adjusting total budget");
      return { adjustBudget: !state.adjustBudget };
    }
    if (key === "edit") {
      toast("Spending reset");
      return { spent: CATEGORIES.map(() => 0) };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const totalSpent = state.spent.reduce((sum, value) => sum + value, 0);
    const left = state.budget - totalSpent;
    breadcrumb(gfx, state.adjustBudget ? "Budget Planner / Plan" : "Budget Planner / Spend");
    fill(gfx, 4, 28, 248, 24, C.black);
    text(gfx, money(state.budget), 10, 45, "active", C.white);
    text(gfx, state.adjustBudget ? "BUDGET L/R" : "BUDGET", 246, 36, "row", C.mid, "right");
    text(gfx, `left ${money(left)}`, 246, 46, "row", left >= 0 ? C.white : C.mid, "right");
    CATEGORIES.forEach((category, index) => {
      const y = 55 + index * 14;
      const envelope = state.budget * category.share;
      const spent = state.spent[index];
      if (index === state.cursor) selectedFrame(gfx, 4, y, 248, 14);
      text(gfx, category.name, 9, y + 11, "row", C.ink, "left", 60);
      gauge(gfx, 72, y + 3, 82, 6, spent / Math.max(1, envelope));
      text(gfx, `${money(spent)}/${money(envelope)}`, 246, y + 11, "title", C.ink, "right");
    });
    rule(gfx, 8, 248, 112, C.rule);
    text(gfx, `Spent ${money(totalSpent)}  L/R ${state.adjustBudget ? "budget" : "spend"}`, 8, 125, "row", C.dim, "left", 240);
  },
});
