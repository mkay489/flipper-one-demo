import { C, breadcrumb, defineApp, fill, selectedFrame, text } from "../../src/flipper/custom";

interface State {
  a: boolean;
  b: boolean;
  cursor: number;
  gate: number;
}

const GATES = [
  { name: "AND", fn: (a: boolean, b: boolean) => a && b },
  { name: "OR", fn: (a: boolean, b: boolean) => a || b },
  { name: "XOR", fn: (a: boolean, b: boolean) => a !== b },
  { name: "NAND", fn: (a: boolean, b: boolean) => !(a && b) },
  { name: "NOR", fn: (a: boolean, b: boolean) => !(a || b) },
];

function truth(gate: number): string[] {
  const fn = GATES[gate].fn;
  return [fn(false, false), fn(false, true), fn(true, false), fn(true, true)].map((value) => (value ? "1" : "0"));
}

export default defineApp<State>({
  name: "Logic Gates",
  description: "Toggle two inputs and inspect AND, OR, XOR, NAND and NOR outputs.",
  status: "logic",
  runtime: "TypeScript · apps/logic-gates",
  icon: "lab-js.png",
  softKeys: ["Close", "Gate", "Power", "Swap", "Toggle"],
  initialState: { a: false, b: true, cursor: 0, gate: 2 },

  onKey({ state, toast }, key) {
    if (key === "up" || key === "down" || key === "left" || key === "right") {
      const cursor = key === "up" || key === "left" ? 0 : 1;
      return { cursor };
    }
    if (key === "ok" || key === "run") {
      if (state.cursor === 0) {
        toast(`A = ${state.a ? 0 : 1}`);
        return { a: !state.a };
      }
      toast(`B = ${state.b ? 0 : 1}`);
      return { b: !state.b };
    }
    if (key === "view") {
      const gate = (state.gate + 1) % GATES.length;
      toast(GATES[gate].name);
      return { gate };
    }
    if (key === "edit") {
      toast("Inputs swapped");
      return { a: state.b, b: state.a };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const gate = GATES[state.gate];
    const result = gate.fn(state.a, state.b);
    const values = truth(state.gate);
    breadcrumb(gfx, "Logic Gates");
    fill(gfx, 4, 28, 248, 23, C.black);
    text(gfx, `A=${state.a ? 1 : 0}  B=${state.b ? 1 : 0}`, 10, 44, "row", C.mid);
    text(gfx, `${gate.name} = ${result ? 1 : 0}`, 246, 46, "active", C.white, "right");
    selectedFrame(gfx, 8, 58, 112, 24, state.cursor === 0);
    text(gfx, `INPUT A = ${state.a ? 1 : 0}`, 64, 75, "row", state.cursor === 0 ? C.white : C.ink, "center");
    selectedFrame(gfx, 132, 58, 116, 24, state.cursor === 1);
    text(gfx, `INPUT B = ${state.b ? 1 : 0}`, 190, 75, "row", state.cursor === 1 ? C.white : C.ink, "center");
    GATES.forEach((item, index) => {
      const x = 8 + index * 48;
      const active = index === state.gate;
      if (active) fill(gfx, x, 90, 44, 18, C.black);
      else {
        fill(gfx, x, 90, 44, 18, C.white);
        fill(gfx, x, 90, 44, 1, C.ink);
        fill(gfx, x, 107, 44, 1, C.ink);
      }
      text(gfx, item.name, x + 22, 103, "row", active ? C.white : C.ink, "center");
    });
    text(gfx, `TRUTH 00:${values[0]} 01:${values[1]} 10:${values[2]} 11:${values[3]}`, 8, 122, "row", C.mid, "left", 240);
  },
});
