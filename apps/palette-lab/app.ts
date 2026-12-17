import { C, breadcrumb, defineApp, fill, gauge, rule, selectedFrame, stroke, text } from "../../src/flipper/custom";

interface Swatch {
  name: string;
  hex: string;
  tone: number;
}

interface Palette {
  name: string;
  swatches: Swatch[];
}

interface State {
  palette: number;
  swatch: number;
  bars: boolean;
  saved: number;
}

const PALETTES: Palette[] = [
  {
    name: "Ember",
    swatches: [
      { name: "Soot", hex: "#101010", tone: 0.08 },
      { name: "Umber", hex: "#3A2A1E", tone: 0.24 },
      { name: "Amber", hex: "#FF8200", tone: 0.62 },
      { name: "Gold", hex: "#FFC857", tone: 0.85 },
      { name: "Paper", hex: "#FFF4E0", tone: 0.96 },
    ],
  },
  {
    name: "Mint",
    swatches: [
      { name: "Ink", hex: "#07110F", tone: 0.07 },
      { name: "Pine", hex: "#164E43", tone: 0.28 },
      { name: "Teal", hex: "#2FE0BD", tone: 0.72 },
      { name: "Foam", hex: "#B9F5E4", tone: 0.9 },
      { name: "Chalk", hex: "#F4FFFB", tone: 0.98 },
    ],
  },
  {
    name: "Dusk",
    swatches: [
      { name: "Night", hex: "#0B0B1A", tone: 0.06 },
      { name: "Plum", hex: "#3D2457", tone: 0.26 },
      { name: "Violet", hex: "#8B5CF6", tone: 0.55 },
      { name: "Rose", hex: "#F472B6", tone: 0.72 },
      { name: "Peach", hex: "#FFD6C9", tone: 0.92 },
    ],
  },
  {
    name: "Slate",
    swatches: [
      { name: "Coal", hex: "#0F1115", tone: 0.07 },
      { name: "Steel", hex: "#3F4A5A", tone: 0.3 },
      { name: "Mist", hex: "#8D99AE", tone: 0.58 },
      { name: "Cloud", hex: "#D8DEE9", tone: 0.85 },
      { name: "Snow", hex: "#FAFBFC", tone: 0.98 },
    ],
  },
];

function grey(tone: number): number {
  return Math.round(20 + tone * 235);
}
export default defineApp<State>({
  name: "Palette Lab",
  description: "Browse five-tone design palettes, inspect swatches and save a favorite.",
  status: "design",
  runtime: "TypeScript · apps/palette-lab",
  icon: "lab-dither.png",
  softKeys: ["Close", "Bars", "Power", "Info", "Save"],
  initialState: { palette: 0, swatch: 2, bars: false, saved: -1 },

  onKey({ state, modal, toast }, key) {
    if (key === "left" || key === "right") {
      const palette = (state.palette + (key === "right" ? 1 : PALETTES.length - 1)) % PALETTES.length;
      toast(PALETTES[palette].name);
      return { palette, swatch: Math.min(state.swatch, PALETTES[palette].swatches.length - 1) };
    }
    if (key === "up" || key === "down") {
      const swatch =
        (state.swatch + (key === "down" ? 1 : PALETTES[state.palette].swatches.length - 1)) %
        PALETTES[state.palette].swatches.length;
      toast(PALETTES[state.palette].swatches[swatch].name);
      return { swatch };
    }
    if (key === "view") {
      toast(state.bars ? "Swatch view" : "Bar view");
      return { bars: !state.bars };
    }
    if (key === "ok" || key === "run") {
      toast(`${PALETTES[state.palette].name} saved`);
      return { saved: state.palette };
    }
    if (key === "edit") {
      const p = PALETTES[state.palette];
      modal("Palette Lab", [
        `${p.name} palette`,
        `Saved: ${state.saved >= 0 ? PALETTES[state.saved].name : "none"}`,
        "L/R: palette, UP/DN: swatch",
        "VIEW: switch swatch/bar view",
        "RUN: save palette as favorite",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const palette = PALETTES[state.palette];
    const active = palette.swatches[state.swatch];
    breadcrumb(gfx, `Palette Lab / ${palette.name}${state.saved === state.palette ? " *" : ""}`);
    if (!state.bars) {
      palette.swatches.forEach((swatch, index) => {
        const x = 6 + index * 49;
        const selected = index === state.swatch;
        if (selected) selectedFrame(gfx, x - 2, 32, 48, 40);
        fill(gfx, x, 34, 44, 36, grey(swatch.tone));
        if (!selected) stroke(gfx, x, 34, 44, 36, C.ink);
        text(gfx, swatch.hex.slice(1, 4), x + 22, 84, "title", selected ? C.ink : C.mid, "center");
      });
      rule(gfx, 8, 248, 92, C.rule);
      text(gfx, active.name, 8, 108, "active", C.ink);
      text(gfx, active.hex, 248, 108, "row", C.mid, "right");
      text(gfx, `Tone ${Math.round(active.tone * 100)}%`, 8, 123, "row", C.dim);
      gauge(gfx, 96, 114, 152, 8, active.tone);
    } else {
      palette.swatches.forEach((swatch, index) => {
        const y = 38 + index * 16;
        const selected = index === state.swatch;
        if (selected) selectedFrame(gfx, 4, y - 2, 248, 16);
        text(gfx, swatch.name, 9, y + 10, "row", C.ink, "left", 66);
        gauge(gfx, 76, y + 3, 108, 7, swatch.tone);
        text(gfx, swatch.hex, 246, y + 10, "title", C.ink, "right");
      });
      text(gfx, "L/R palette  UP/DN swatch  VIEW swatches", 8, 125, "row", C.dim, "left", 240);
    }
  },
});
