import { C, breadcrumb, defineApp, fill, g, menu, text } from "../../src/flipper/custom";

interface State {
  index: number;
  page: number;
  sort: number;
}

interface Planet {
  name: string;
  type: string;
  au: number;
  diameter: number;
  moons: number;
  day: string;
  tone: number;
  fact: string;
}

const PLANETS: Planet[] = [
  { name: "Mercury", type: "Rocky", au: 0.39, diameter: 4879, moons: 0, day: "59 d", tone: 120, fact: "Smallest planet, fastest orbit." },
  { name: "Venus", type: "Rocky", au: 0.72, diameter: 12104, moons: 0, day: "243 d", tone: 190, fact: "Hottest surface in the Solar System." },
  { name: "Earth", type: "Rocky", au: 1.0, diameter: 12742, moons: 1, day: "24 h", tone: 96, fact: "The only known world with life." },
  { name: "Mars", type: "Rocky", au: 1.52, diameter: 6779, moons: 2, day: "24.6 h", tone: 140, fact: "Home to the tallest volcano." },
  { name: "Jupiter", type: "Gas giant", au: 5.2, diameter: 139820, moons: 95, day: "9.9 h", tone: 170, fact: "Great Red Spot is a huge storm." },
  { name: "Saturn", type: "Gas giant", au: 9.58, diameter: 116460, moons: 146, day: "10.7 h", tone: 205, fact: "Bright rings made of ice and rock." },
  { name: "Uranus", type: "Ice giant", au: 19.2, diameter: 50724, moons: 28, day: "17.2 h", tone: 165, fact: "Spins tipped almost on its side." },
  { name: "Neptune", type: "Ice giant", au: 30.05, diameter: 49244, moons: 16, day: "16.1 h", tone: 104, fact: "Fast winds race across blue clouds." },
];

function ordered(sort: number): Planet[] {
  if (sort === 0) return PLANETS;
  return [...PLANETS].sort((a, b) => b.diameter - a.diameter);
}

export default defineApp<State>({
  name: "Planet Guide",
  description: "Tour the eight planets with a procedural globe, facts and two sort modes.",
  status: "science",
  runtime: "TypeScript · apps/planet-guide",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Sort", "Power", "Reset", "View"],
  initialState: { index: 0, page: 0, sort: 0 },

  onKey({ state, toast }, key) {
    const list = ordered(state.sort);
    if (state.page === 1) {
      if (key === "ok" || key === "run" || key === "edit") {
        return key === "edit" ? { index: 0, sort: 0, page: 0 } : { page: 0 };
      }
      if (key === "view") {
        const sort = state.sort === 0 ? 1 : 0;
        toast(sort === 0 ? "Solar order" : "Largest first");
        return { sort, index: 0, page: 0 };
      }
      return undefined;
    }
    if (key === "up" || key === "down") {
      const index = (state.index + (key === "down" ? 1 : list.length - 1)) % list.length;
      return { index };
    }
    if (key === "left" || key === "right") {
      const sort = state.sort === 0 ? 1 : 0;
      toast(sort === 0 ? "Solar order" : "Largest first");
      return { sort, index: 0 };
    }
    if (key === "view") {
      const sort = state.sort === 0 ? 1 : 0;
      toast(sort === 0 ? "Solar order" : "Largest first");
      return { sort, index: 0 };
    }
    if (key === "edit") {
      toast("Planet list reset");
      return { index: 0, sort: 0, page: 0 };
    }
    if (key === "ok" || key === "run") return { page: 1 };
    return undefined;
  },

  onBack({ state }) {
    if (state.page === 1) return { page: 0 };
    return undefined;
  },

  draw(gfx, { state }) {
    const list = ordered(state.sort);
    const planet = list[Math.min(state.index, list.length - 1)];
    if (state.page === 0) {
      menu(
        gfx,
        list.map((item) => ({
          label: `${item.name} (${item.type})`,
          status: `${item.diameter.toLocaleString("en-US")} km`,
        })),
        state.index,
        { breadcrumb: `Planet Guide / ${state.sort === 0 ? "Solar order" : "Largest first"}` },
      );
      return;
    }
    breadcrumb(gfx, `Planet Guide / ${planet.name}`);
    const radius = Math.round(10 + 20 * Math.min(1, planet.diameter / 140000));
    const cx = 48;
    const cy = 74;
    gfx.beginPath();
    gfx.arc(cx, cy, radius, 0, Math.PI * 2);
    gfx.fillStyle = g(planet.tone);
    gfx.fill();
    gfx.strokeStyle = g(C.ink);
    gfx.lineWidth = 1;
    gfx.stroke();
    if (planet.name === "Saturn") {
      gfx.beginPath();
      gfx.ellipse(cx, cy, radius + 15, 6, -0.28, 0, Math.PI * 2);
      gfx.strokeStyle = g(80);
      gfx.stroke();
    } else {
      for (let i = 0; i < 3; i += 1) {
        const bandW = Math.round((radius * 2 - 10) * Math.sqrt(Math.max(0.05, 1 - ((i - 1) * 0.45) ** 2)));
        fill(gfx, cx - Math.round(bandW / 2), cy - 9 + i * 9, bandW, 3, i % 2 === 0 ? C.ink : C.mid);
      }
    }
    text(gfx, planet.name, 96, 43, "active", C.ink);
    text(gfx, planet.type, 96, 57, "title", C.mid);
    text(gfx, `Diameter ${planet.diameter.toLocaleString("en-US")} km`, 96, 73, "row", C.ink, "left", 154);
    text(gfx, `Distance ${planet.au} AU`, 96, 88, "row", C.ink, "left", 154);
    text(gfx, `Moons ${planet.moons} · Day ${planet.day}`, 96, 103, "row", C.ink, "left", 154);
    text(gfx, planet.fact, 8, 124, "row", C.dim, "left", 240);
  },
});
