import { C, breadcrumb, defineApp, fill, pad2, rule, text } from "../../src/flipper/custom";

interface State {
  city: number;
  use24h: boolean;
  frozen: boolean;
  frozenAt: number;
}

interface City {
  name: string;
  country: string;
  offset: number;
}

const CITIES: City[] = [
  { name: "Berlin", country: "Germany", offset: 60 },
  { name: "London", country: "UK", offset: 0 },
  { name: "New York", country: "USA", offset: -300 },
  { name: "Tokyo", country: "Japan", offset: 540 },
  { name: "Sydney", country: "Australia", offset: 660 },
  { name: "Los Angeles", country: "USA", offset: -480 },
];

function clockParts(at: number, offset: number, use24h: boolean): { time: string; date: string } {
  const date = new Date(at + offset * 60000);
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = date.getUTCSeconds();
  if (use24h) {
    return {
      time: `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`,
      date: `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`,
    };
  }
  const suffix = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 || 12;
  return {
    time: `${pad2(h12)}:${pad2(minutes)}:${pad2(seconds)} ${suffix}`,
    date: `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`,
  };
}

function zoneLabel(offset: number): string {
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  return `UTC${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

export default defineApp<State>({
  name: "World Clock",
  description: "Six world cities with UTC offsets, 12/24 hour mode and freeze.",
  status: "clock",
  runtime: "TypeScript · apps/world-clock",
  icon: "lab-uptime.png",
  softKeys: ["Close", "All", "Power", "12/24", "Freeze"],
  initialState: { city: 0, use24h: true, frozen: false, frozenAt: 0 },

  onKey({ state, toast, modal }, key) {
    if (key === "up" || key === "down" || key === "left" || key === "right") {
      const step = key === "down" || key === "right" ? 1 : -1;
      const city = (state.city + step + CITIES.length) % CITIES.length;
      toast(CITIES[city].name);
      return { city };
    }
    if (key === "ok" || key === "run") {
      const frozen = !state.frozen;
      toast(frozen ? "Clock frozen" : "Clock running");
      return { frozen, frozenAt: frozen ? Date.now() : 0 };
    }
    if (key === "edit") {
      const use24h = !state.use24h;
      toast(use24h ? "24-hour clock" : "12-hour clock");
      return { use24h };
    }
    if (key === "view") {
      const at = state.frozen ? state.frozenAt : Date.now();
      modal(
        "World Clock",
        CITIES.map((city) => `${city.name}: ${clockParts(at, city.offset, state.use24h).time}`),
      );
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const at = state.frozen ? state.frozenAt : Date.now();
    const city = CITIES[state.city];
    const parts = clockParts(at, city.offset, state.use24h);
    breadcrumb(gfx, "World Clock");
    fill(gfx, 4, 28, 248, 44, C.black);
    text(gfx, `${city.name.toUpperCase()}, ${city.country.toUpperCase()}`, 10, 42, "row", C.mid, "left", 156);
    text(gfx, parts.date, 246, 42, "row", C.mid, "right");
    text(gfx, parts.time, 10, 63, "active", C.white);
    text(gfx, zoneLabel(city.offset), 246, 63, "row", C.white, "right");
    const start = (state.city + 1) % CITIES.length;
    rule(gfx, 8, 248, 76, C.rule);
    text(gfx, "NEXT CITIES", 8, 90, "title", C.mid);
    text(gfx, state.frozen ? "FROZEN" : "LIVE", 246, 90, "title", state.frozen ? C.ink : C.mid, "right");
    for (let i = 0; i < 2; i += 1) {
      const next = CITIES[(start + i) % CITIES.length];
      const y = 106 + i * 16;
      text(gfx, next.name, 10, y, "row", C.ink);
      text(gfx, clockParts(at, next.offset, state.use24h).time, 246, y, "row", C.ink, "right");
    }
  },
});
