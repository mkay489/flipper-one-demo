import { C, breadcrumb, clamp, defineApp, fill, fillChamfer, stroke, text } from "../../src/flipper/custom";

interface State {
  band: number;
  d1: number;
  d2: number;
  mult: number;
  tol: number;
}

const DIGITS = ["Black", "Brown", "Red", "Orange", "Yellow", "Green", "Blue", "Violet", "Grey", "White"];
const DIGIT_TONES = [12, 58, 86, 148, 196, 168, 112, 94, 142, 232];
const MULTIPLIERS = [1, 10, 100, 1000, 10000, 100000, 1000000];
const MULT_LABELS = ["x1", "x10", "x100", "x1k", "x10k", "x100k", "x1M"];
const TOLERANCES = [1, 2, 5, 10];
const TOL_TONES = [58, 86, 168, 206];

function formatOhms(value: number): string {
  if (value >= 1000000) return `${(value / 1000000).toFixed(2)} Mohm`;
  if (value >= 1000) return `${(value / 1000).toFixed(2)} kohm`;
  return `${value} ohm`;
}

export default defineApp<State>({
  name: "Resistor Code",
  description: "Interactive 4-band resistor color code calculator with labels.",
  status: "ref",
  runtime: "TypeScript · apps/resistor-code",
  icon: "lab-dither.png",
  softKeys: ["Close", "Info", "Power", "Next", "+Val"],
  initialState: { band: 0, d1: 4, d2: 7, mult: 2, tol: 2 },

  onKey({ state, modal, toast }, key) {
    if (key === "up" || key === "down") {
      const band = (state.band + (key === "down" ? 1 : 3)) % 4;
      return { band };
    }
    if (key === "edit") {
      const band = (state.band + 1) % 4;
      toast(["Digit 1", "Digit 2", "Multiplier", "Tolerance"][band]);
      return { band };
    }
    if (key === "left" || key === "right" || key === "run" || key === "ok") {
      const dir = key === "left" ? -1 : 1;
      if (state.band === 0) return { d1: (state.d1 + dir + 10) % 10 };
      if (state.band === 1) return { d2: (state.d2 + dir + 10) % 10 };
      if (state.band === 2) return { mult: clamp(state.mult + dir, 0, MULTIPLIERS.length - 1) };
      return { tol: clamp(state.tol + dir, 0, TOLERANCES.length - 1) };
    }
    if (key === "view") {
      modal("Resistor Code", [
        "4-band resistor: D1 D2 x Multiplier",
        "Tolerance band shows the margin.",
        "UP / DOWN: pick a band",
        "LEFT / RIGHT: change band value",
        "EDIT: next band, RUN: add step",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const ohms = (state.d1 * 10 + state.d2) * MULTIPLIERS[state.mult];
    const bands = [
      { label: DIGITS[state.d1], tone: DIGIT_TONES[state.d1] },
      { label: DIGITS[state.d2], tone: DIGIT_TONES[state.d2] },
      { label: MULT_LABELS[state.mult], tone: DIGIT_TONES[Math.min(state.mult, 9)] },
      { label: `${TOLERANCES[state.tol]}%`, tone: TOL_TONES[state.tol] },
    ];
    breadcrumb(gfx, "Resistor Code");
    text(gfx, formatOhms(ohms), 8, 43, "active", C.ink);
    text(gfx, `+/- ${TOLERANCES[state.tol]}%`, 246, 43, "row", C.mid, "right");
    fillChamfer(gfx, 28, 51, 200, 32, { tl: 9, tr: 9, br: 9, bl: 9 }, C.ink);
    fillChamfer(gfx, 31, 54, 194, 26, { tl: 7, tr: 7, br: 7, bl: 7 }, C.rule);
    fill(gfx, 16, 64, 12, 6, C.dim);
    fill(gfx, 228, 64, 12, 6, C.dim);
    const xs = [62, 94, 130, 168];
    bands.forEach((band, index) => {
      fill(gfx, xs[index], 54, 14, 26, band.tone);
      stroke(gfx, xs[index], 54, 14, 26, C.ink);
      if (index === state.band) {
        fill(gfx, xs[index] - 4, 54, 2, 26, C.ink);
        fill(gfx, xs[index] + 16, 54, 2, 26, C.ink);
      }
    });
    text(gfx, "1st", 69, 98, "title", C.mid, "center");
    text(gfx, "2nd", 101, 98, "title", C.mid, "center");
    text(gfx, "mult", 137, 98, "title", C.mid, "center");
    text(gfx, "tol", 175, 98, "title", C.mid, "center");
    text(gfx, `${bands[state.band].label} selected`, 8, 112, "row", C.ink, "left", 240);
    text(gfx, `${state.d1} ${state.d2} ${MULT_LABELS[state.mult]} = ${formatOhms(ohms)}`, 8, 125, "row", C.dim, "left", 240);
  },
});
