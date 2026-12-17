import { C, breadcrumb, clamp, defineApp, fill, rule, text } from "../../src/flipper/custom";

interface State {
  bill: number;
  tip: number;
  people: number;
  roundUp: boolean;
  cursor: number;
}

function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

function shares(state: State): { tipAmount: number; total: number; perPerson: number } {
  const tipAmount = (state.bill * state.tip) / 100;
  const totalRaw = state.bill + tipAmount;
  const total = state.roundUp ? Math.ceil(totalRaw) : totalRaw;
  return { tipAmount, total, perPerson: total / state.people };
}

export default defineApp<State>({
  name: "Tip Calculator",
  description: "Split a bill with adjustable tip, party size and optional rounding.",
  status: "calc",
  runtime: "TypeScript · apps/tip-calculator",
  icon: "system_info.png",
  softKeys: ["Close", "Reset", "Power", "Info", "Round"],
  initialState: { bill: 84, tip: 15, people: 2, roundUp: false, cursor: 0 },

  onKey({ state, toast, modal }, key) {
    if (key === "up" || key === "down") {
      const cursor = (state.cursor + (key === "down" ? 1 : 2)) % 3;
      toast(["Bill", "Tip percent", "People"][cursor]);
      return { cursor };
    }
    if (key === "left" || key === "right") {
      const dir = key === "right" ? 1 : -1;
      if (state.cursor === 0) return { bill: clamp(state.bill + dir * 5, 0, 500) };
      if (state.cursor === 1) return { tip: clamp(state.tip + dir, 0, 35) };
      return { people: clamp(state.people + dir, 1, 12) };
    }
    if (key === "run" || key === "ok") {
      toast(state.roundUp ? "Rounding off" : "Rounding up to whole dollar");
      return { roundUp: !state.roundUp };
    }
    if (key === "view") {
      toast("Reset to defaults");
      return { bill: 84, tip: 15, people: 2, roundUp: false, cursor: 0 };
    }
    if (key === "edit") {
      const s = shares(state);
      modal("Tip Calculator", [
        `Bill: ${money(state.bill)}`,
        `Tip ${state.tip}%: ${money(s.tipAmount)}`,
        `Total: ${money(s.total)}`,
        `Per person (${state.people}): ${money(s.perPerson)}`,
        state.roundUp ? "Rounded up to whole dollar" : "Exact cents",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const s = shares(state);
    const rows = [
      { label: "Bill", value: money(state.bill) },
      { label: "Tip", value: `${state.tip}%  ${money(s.tipAmount)}` },
      { label: "People", value: String(state.people) },
    ];
    breadcrumb(gfx, "Tip Calculator");
    rows.forEach((row, index) => {
      const y = 41 + index * 16;
      if (state.cursor === index) fill(gfx, 4, y - 12, 248, 16, C.black);
      text(gfx, row.label, 10, y, "row", state.cursor === index ? C.white : C.mid);
      text(gfx, row.value, 246, y, "row", state.cursor === index ? C.white : C.ink, "right");
    });
    rule(gfx, 8, 248, 82, C.rule);
    text(gfx, "PER PERSON", 10, 96, "title", C.mid);
    text(gfx, money(s.perPerson), 246, 99, "active", C.ink, "right");
    text(gfx, `Total ${money(s.total)}${state.roundUp ? " (rounded)" : ""}`, 8, 118, "row", C.dim);
  },
});
