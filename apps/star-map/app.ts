import { C, breadcrumb, clamp, defineApp, fill, g, rule, text } from "../../src/flipper/custom";

interface Pattern {
  name: string;
  stars: Array<[number, number]>;
  links: Array<[number, number]>;
}

const PATTERNS: Pattern[] = [
  {
    name: "ORION",
    stars: [[0.12, 0.22], [0.3, 0.08], [0.5, 0.24], [0.7, 0.1], [0.86, 0.3], [0.4, 0.56], [0.56, 0.58], [0.7, 0.6], [0.58, 0.9]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [6, 8]],
  },
  {
    name: "URSA MAJOR",
    stars: [[0.08, 0.55], [0.22, 0.42], [0.38, 0.46], [0.5, 0.62], [0.68, 0.58], [0.8, 0.4], [0.9, 0.25]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
  },
  {
    name: "CASSIOPEIA",
    stars: [[0.1, 0.2], [0.28, 0.72], [0.46, 0.3], [0.64, 0.74], [0.86, 0.34]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    name: "CYGNUS",
    stars: [[0.5, 0.06], [0.5, 0.34], [0.5, 0.62], [0.5, 0.92], [0.14, 0.3], [0.86, 0.44]],
    links: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
  },
  {
    name: "LEO",
    stars: [[0.12, 0.5], [0.22, 0.32], [0.36, 0.36], [0.42, 0.62], [0.58, 0.48], [0.76, 0.42], [0.88, 0.62]],
    links: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
  },
  {
    name: "SCORPIUS",
    stars: [[0.12, 0.2], [0.26, 0.28], [0.4, 0.4], [0.54, 0.48], [0.66, 0.62], [0.72, 0.8], [0.84, 0.7], [0.88, 0.5]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
  },
];

interface State {
  index: number;
  labels: boolean;
  pan: number;
}

export default defineApp<State>({
  name: "Star Map",
  description: "Simulated night sky: browse six constellations, pan the field and toggle star labels.",
  status: "sky",
  runtime: "TypeScript · apps/star-map",
  icon: "lab-radiodet.png",
  softKeys: ["Close", "Info", "Power", "Labels", "Next"],
  initialState: { index: 0, labels: true, pan: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Star Map", ["Simulated sky, no real astronomy.", "L/R or OK/RUN: next constellation", "UP/DOWN: pan the field", "EDIT: toggle star labels"]);
      return;
    }
    const step = (dir: number) => {
      const index = (state.index + dir + PATTERNS.length) % PATTERNS.length;
      toast(PATTERNS[index].name);
      return { index, pan: 0 };
    };
    if (key === "left") return step(-1);
    if (key === "right" || key === "ok" || key === "run") return step(1);
    if (key === "up") return { pan: clamp(state.pan - 1, -3, 3) };
    if (key === "down") return { pan: clamp(state.pan + 1, -3, 3) };
    if (key === "edit") return { labels: !state.labels };
    return;
  },

  draw(gfx, { state, now }) {
    breadcrumb(gfx, "Star Map / simulated sky");
    fill(gfx, 6, 31, 244, 84, C.black);
    const pattern = PATTERNS[state.index];

    for (let i = 0; i < 46; i += 1) {
      const sx = 10 + ((i * 67 + 13) % 236);
      const sy = 35 + ((i * 37 + 7) % 76);
      const twinkle = i % 9 === 0 && Math.sin(now / 420 + i) > 0;
      fill(gfx, sx, sy, twinkle ? 2 : 1, twinkle ? 2 : 1, 110 + ((i * 29) % 130));
    }

    const points = pattern.stars.map(([sx, sy]): [number, number] => [
      24 + clamp(sx * 200 + state.pan * 12, 0, 204),
      38 + sy * 68,
    ]);

    gfx.strokeStyle = g(180);
    gfx.lineWidth = 1;
    gfx.beginPath();
    for (const [a, b] of pattern.links) {
      const pa = points[a];
      const pb = points[b];
      if (!pa || !pb) continue;
      gfx.moveTo(Math.round(pa[0]) + 1, Math.round(pa[1]) + 1);
      gfx.lineTo(Math.round(pb[0]) + 1, Math.round(pb[1]) + 1);
    }
    gfx.stroke();

    points.forEach(([x, y], i) => {
      const size = i === 0 ? 4 : 3;
      fill(gfx, Math.round(x), Math.round(y), size, size, C.white);
      if (state.labels) text(gfx, `S${i + 1}`, Math.round(x) + 5, Math.round(y) - 1, "row", 215);
    });

    text(gfx, pattern.name, 12, 43, "active", C.white);
    text(gfx, `${state.index + 1}/${PATTERNS.length}  PAN ${state.pan > 0 ? "+" : ""}${state.pan}`, 244, 43, "row", 215, "right");
    rule(gfx, 6, 250, 114, C.dark);
    text(gfx, "L/R or OK: next   UP/DN: pan   EDIT: labels", 8, 125, "row", C.dim, "left", 240);
  },
});
