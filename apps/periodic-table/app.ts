import { C, breadcrumb, defineApp, fill, menu, rule, text } from "../../src/flipper/custom";

interface State {
  cursor: number;
  filter: number;
  page: number;
}

interface Element {
  num: number;
  sym: string;
  name: string;
  mass: string;
  group: string;
  fact: string;
}

const ELEMENTS: Element[] = [
  { num: 1, sym: "H", name: "Hydrogen", mass: "1.008", group: "gas", fact: "Lightest element in the universe." },
  { num: 2, sym: "He", name: "Helium", mass: "4.0026", group: "gas", fact: "Fills balloons and cools magnets." },
  { num: 3, sym: "Li", name: "Lithium", mass: "6.94", group: "metal", fact: "Powers rechargeable batteries." },
  { num: 4, sym: "Be", name: "Beryllium", mass: "9.0122", group: "metal", fact: "Light and stiff in aerospace alloys." },
  { num: 5, sym: "B", name: "Boron", mass: "10.81", group: "other", fact: "Used in heat-proof glass." },
  { num: 6, sym: "C", name: "Carbon", mass: "12.011", group: "other", fact: "Backbone of organic chemistry." },
  { num: 7, sym: "N", name: "Nitrogen", mass: "14.007", group: "gas", fact: "About 78 percent of air." },
  { num: 8, sym: "O", name: "Oxygen", mass: "15.999", group: "gas", fact: "Needed for breathing and fire." },
  { num: 9, sym: "F", name: "Fluorine", mass: "18.998", group: "gas", fact: "Very reactive pale gas." },
  { num: 10, sym: "Ne", name: "Neon", mass: "20.180", group: "gas", fact: "Glows orange-red in signs." },
  { num: 11, sym: "Na", name: "Sodium", mass: "22.990", group: "metal", fact: "Soft metal, half of table salt." },
  { num: 12, sym: "Mg", name: "Magnesium", mass: "24.305", group: "metal", fact: "Burns with a bright white light." },
  { num: 13, sym: "Al", name: "Aluminium", mass: "26.982", group: "metal", fact: "Light metal for frames and cans." },
  { num: 14, sym: "Si", name: "Silicon", mass: "28.085", group: "other", fact: "Heart of computer chips." },
  { num: 15, sym: "P", name: "Phosphorus", mass: "30.974", group: "other", fact: "Matches and fertilizer use it." },
  { num: 16, sym: "S", name: "Sulfur", mass: "32.06", group: "other", fact: "Yellow solid with a strong smell." },
  { num: 17, sym: "Cl", name: "Chlorine", mass: "35.45", group: "gas", fact: "Disinfects pools and water." },
  { num: 18, sym: "Ar", name: "Argon", mass: "39.948", group: "gas", fact: "Shields welding arcs from air." },
  { num: 19, sym: "K", name: "Potassium", mass: "39.098", group: "metal", fact: "React sharply with water." },
  { num: 20, sym: "Ca", name: "Calcium", mass: "40.078", group: "metal", fact: "Builds bones, shells and chalk." },
];
const FILTERS = ["All", "Gas", "Metal", "Other"];
const GROUPS = ["gas", "metal", "other"];

function filtered(state: State): Element[] {
  if (state.filter === 0) return ELEMENTS;
  const group = GROUPS[state.filter - 1];
  return ELEMENTS.filter((element) => element.group === group);
}

export default defineApp<State>({
  name: "Periodic Table",
  description: "Browse the first 20 elements with filters and detail cards.",
  status: "science",
  runtime: "TypeScript · apps/periodic-table",
  icon: "lab-thermals.png",
  softKeys: ["Close", "Filter", "Power", "Reset", "View"],
  initialState: { cursor: 0, filter: 0, page: 0 },

  onKey({ state, toast }, key) {
    const list = filtered(state);
    if (key === "up" || key === "down") {
      if (state.page === 1) return undefined;
      const cursor = (state.cursor + (key === "down" ? 1 : list.length - 1)) % Math.max(1, list.length);
      return { cursor };
    }
    if (key === "left" || key === "right") {
      const filter = (state.filter + (key === "right" ? 1 : FILTERS.length - 1)) % FILTERS.length;
      toast(FILTERS[filter]);
      return { filter, cursor: 0, page: 0 };
    }
    if (key === "view") {
      const filter = (state.filter + 1) % FILTERS.length;
      toast(FILTERS[filter]);
      return { filter, cursor: 0, page: 0 };
    }
    if (key === "edit") {
      toast("Filter reset");
      return { filter: 0, cursor: 0, page: 0 };
    }
    if (key === "ok" || key === "run") {
      if (state.page === 0) return { page: 1 };
      return { page: 0 };
    }
    return undefined;
  },

  onBack({ state }) {
    if (state.page === 1) return { page: 0 };
    return undefined;
  },

  draw(gfx, { state }) {
    const list = filtered(state);
    const element = list[Math.min(state.cursor, Math.max(0, list.length - 1))];
    if (!element) {
      breadcrumb(gfx, "Periodic Table");
      text(gfx, "No elements in this filter", 128, 72, "row", C.dim, "center");
      return;
    }
    if (state.page === 0) {
      menu(
        gfx,
        list.map((item) => ({ label: `${item.num} ${item.sym}  ${item.name}`, status: item.mass })),
        state.cursor,
        { breadcrumb: `Periodic Table / ${FILTERS[state.filter]} (${list.length})` },
      );
      return;
    }
    breadcrumb(gfx, `Periodic Table / ${element.name}`);
    fill(gfx, 4, 28, 248, 48, C.black);
    text(gfx, element.sym, 12, 68, "active", C.white);
    text(gfx, `#${element.num}`, 246, 42, "row", C.mid, "right");
    text(gfx, element.name, 246, 58, "row", C.white, "right");
    text(gfx, `Mass ${element.mass}`, 246, 72, "row", C.mid, "right");
    rule(gfx, 8, 248, 84, C.rule);
    text(gfx, `Group: ${element.group}`, 8, 99, "row", C.ink);
    text(gfx, element.fact, 8, 119, "row", C.ink, "left", 240);
  },
});
