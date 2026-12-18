import { C, breadcrumb, defineApp, fill, fillChamfer, gauge, rule, sparkline, text } from "../../src/flipper/custom";

const STATIONS = [
  { name: "Lab Bench", temp: 24.6, hum: 48, wind: 4, press: 1013, rain: 0.0, uv: 2, aqi: 32, sky: "Partly cloudy" },
  { name: "Harbor Pier", temp: 17.2, hum: 78, wind: 22, press: 1008, rain: 1.4, uv: 1, aqi: 24, sky: "Light rain" },
  { name: "Hilltop", temp: 12.8, hum: 64, wind: 31, press: 1002, rain: 0.2, uv: 3, aqi: 18, sky: "Windy" },
  { name: "Greenhouse", temp: 29.4, hum: 82, wind: 0, press: 1011, rain: 0.0, uv: 5, aqi: 41, sky: "Humid" },
];

const FORECAST = [
  { day: "MON", sky: "Sun", high: 24, low: 14, rain: 10 },
  { day: "TUE", sky: "Cloud", high: 21, low: 13, rain: 30 },
  { day: "WED", sky: "Rain", high: 18, low: 12, rain: 80 },
  { day: "THU", sky: "Clear", high: 23, low: 13, rain: 15 },
];

const PAGES = ["Now", "Forecast", "Trend"];

interface State {
  station: number;
  page: number;
}

export default defineApp<State>({
  name: "Weather Station",
  description: "Simulated weather console: current readings, four-day outlook and a 24-hour trend.",
  status: "mock",
  runtime: "TypeScript · apps/weather-station",
  icon: "lab-thermals.png",
  softKeys: ["Close", "Info", "Power", "Page", "Station"],
  initialState: { station: 0, page: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Weather Station", ["All readings are mock data.", "UP/DOWN: choose station", "L/R or EDIT: change page", "OK: next page", "RUN: next station"]);
      return;
    }
    if (key === "up" || key === "down") {
      const station = (state.station + (key === "up" ? -1 : 1) + STATIONS.length) % STATIONS.length;
      toast(STATIONS[station].name);
      return { station };
    }
    if (key === "left" || key === "right" || key === "edit" || key === "ok") {
      const dir = key === "left" ? -1 : 1;
      const page = (state.page + dir + PAGES.length) % PAGES.length;
      toast(PAGES[page]);
      return { page };
    }
    if (key === "run") {
      const station = (state.station + 1) % STATIONS.length;
      toast(STATIONS[station].name);
      return { station };
    }
    return;
  },

  draw(gfx, { state, now }) {
    const s = STATIONS[state.station];
    breadcrumb(gfx, "Weather Station / simulated sensors");
    text(gfx, s.name, 6, 41, "active", C.ink);
    text(gfx, `${PAGES[state.page]} ${state.page + 1}/${PAGES.length}`, 250, 41, "row", C.mid, "right");
    rule(gfx, 4, 252, 45, C.divider);

    if (state.page === 0) {
      text(gfx, `${s.temp.toFixed(1)} C`, 8, 66, "active", C.ink);
      text(gfx, s.sky, 8, 79, "row", C.mid);
      fillChamfer(gfx, 8, 86, 120, 20, { tl: 3, tr: 3, br: 3, bl: 3 }, C.black);
      text(gfx, `FEELS ${Math.round(s.temp + 1)} C`, 14, 99, "title", C.white, "left", 56);
      text(gfx, `RAIN ${s.rain.toFixed(1)}`, 122, 99, "title", C.white, "right", 56);
      const rows: Array<[string, string]> = [
        ["Humidity", `${s.hum}%`],
        ["Wind", `${s.wind} km/h`],
        ["Pressure", `${s.press} hPa`],
        ["UV index", String(s.uv)],
        ["Air quality", `AQI ${s.aqi}`],
      ];
      rows.forEach(([label, value], i) => {
        const y = 56 + i * 12;
        text(gfx, label, 132, y, "row", C.mid);
        text(gfx, value, 248, y, "row", C.ink, "right");
      });
      gauge(gfx, 132, 108, 116, 5, s.hum / 100);
      text(gfx, "L/R page  UP/DN station  RUN next", 6, 126, "row", C.dim, "left", 244);
    } else if (state.page === 1) {
      FORECAST.forEach((f, i) => {
        const y = 56 + i * 17;
        rule(gfx, 6, 250, y + 5, C.rule);
        text(gfx, f.day, 8, y, "row", C.ink);
        text(gfx, f.sky, 48, y, "row", C.mid);
        text(gfx, `${f.high} / ${f.low} C`, 160, y, "row", C.ink, "right");
        text(gfx, `${f.rain}% rain`, 248, y, "row", C.ink, "right");
      });
      text(gfx, "4-day outlook / mock model", 8, 126, "row", C.dim);
    } else {
      text(gfx, "24 h temperature trend (mock)", 8, 57, "row", C.ink);
      fill(gfx, 8, 63, 240, 32, C.white);
      sparkline(gfx, 10, 66, 236, 26, now, state.station * 1.7 + 0.4, 0.5);
      rule(gfx, 6, 250, 97, C.divider);
      text(gfx, `Now ${s.temp.toFixed(1)} C   High 26 C   Low 11 C`, 8, 110, "row", C.mid);
      text(gfx, "L/R page  UP/DN station", 8, 126, "row", C.dim);
    }
  },
});
