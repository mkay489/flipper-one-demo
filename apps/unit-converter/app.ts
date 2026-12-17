import { C, breadcrumb, clamp, defineApp, fill, rule, text } from "../../src/flipper/custom";

interface State {
  category: number;
  unit: number;
  value: number;
}

interface Unit {
  name: string;
  factor: number;
}

const CATEGORIES: Array<{ name: string; step: number; units: Unit[] }> = [
  {
    name: "Length",
    step: 1,
    units: [
      { name: "m", factor: 1 },
      { name: "km", factor: 1000 },
      { name: "mi", factor: 1609.344 },
      { name: "ft", factor: 0.3048 },
    ],
  },
  {
    name: "Mass",
    step: 1,
    units: [
      { name: "kg", factor: 1 },
      { name: "g", factor: 0.001 },
      { name: "lb", factor: 0.45359237 },
      { name: "oz", factor: 0.0283495 },
    ],
  },
  {
    name: "Temp",
    step: 1,
    units: [
      { name: "C", factor: 1 },
      { name: "F", factor: 1 },
      { name: "K", factor: 1 },
    ],
  },
  {
    name: "Data",
    step: 50,
    units: [
      { name: "MB", factor: 1 },
      { name: "GB", factor: 1000 },
      { name: "GiB", factor: 1024 },
    ],
  },
];

function toBase(cat: number, unit: number, value: number): number {
  if (cat === 2) {
    if (unit === 0) return value;
    if (unit === 1) return (value - 32) * (5 / 9);
    return value - 273.15;
  }
  return value * CATEGORIES[cat].units[unit].factor;
}

function fromBase(cat: number, unit: number, base: number): number {
  if (cat === 2) {
    if (unit === 0) return base;
    if (unit === 1) return base * (9 / 5) + 32;
    return base + 273.15;
  }
  return base / CATEGORIES[cat].units[unit].factor;
}

function fmt(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1000) return value.toFixed(0);
  if (abs >= 100) return value.toFixed(1);
  if (abs >= 1) return value.toFixed(2);
  return value.toFixed(3);
}
export default defineApp<State>({
  name: "Unit Converter",
  description: "Convert length, mass, temperature and data units on the panel.",
  status: "calc",
  runtime: "TypeScript · apps/unit-converter",
  icon: "lab-js.png",
  softKeys: ["Close", "Unit", "Power", "Info", "+Val"],
  initialState: { category: 0, unit: 0, value: 12 },

  onKey({ state, toast, modal }, key) {
    const cat = CATEGORIES[state.category];
    if (key === "up" || key === "down") {
      const delta = key === "down" ? 1 : -1;
      const category = (state.category + delta + CATEGORIES.length) % CATEGORIES.length;
      toast(CATEGORIES[category].name);
      return { category, unit: 0, value: 12 };
    }
    if (key === "left" || key === "right") {
      const delta = key === "right" ? cat.step : -cat.step;
      const value = clamp(Math.round((state.value + delta) * 100) / 100, state.category === 2 ? -100 : 0, 10000);
      return { value };
    }
    if (key === "view" || key === "ok") {
      const unit = (state.unit + 1) % cat.units.length;
      toast(`Input unit: ${cat.units[unit].name}`);
      return { unit };
    }
    if (key === "run") {
      const value = clamp(state.value + cat.step, state.category === 2 ? -100 : 0, 10000);
      return { value };
    }
    if (key === "edit") {
      modal("Unit Converter", [
        "UP / DOWN: category",
        "LEFT / RIGHT: change value",
        "VIEW / OK: source unit",
        "RUN: add one step",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const cat = CATEGORIES[state.category];
    const source = cat.units[state.unit];
    const base = toBase(state.category, state.unit, state.value);
    breadcrumb(gfx, `Converter / ${cat.name}`);
    fill(gfx, 4, 28, 248, 24, C.black);
    text(gfx, `${fmt(state.value)} ${source.name}`, 10, 45, "active", C.white);
    text(gfx, "SOURCE", 246, 45, "row", C.mid, "right");
    cat.units.forEach((unit, index) => {
      const y = 60 + index * 15;
      const active = index === state.unit;
      text(gfx, unit.name, 10, y, "row", active ? C.ink : C.mid);
      if (active) text(gfx, "in", 40, y, "title", C.dim);
      text(gfx, fmt(fromBase(state.category, index, base)), 246, y, "row", C.ink, "right");
      if (index < cat.units.length - 1) rule(gfx, 8, 248, y + 4, C.rule);
    });
    text(gfx, `${cat.units.length} units · L/R value · VIEW unit`, 8, 123, "row", C.dim, "left", 240);
  },
});
