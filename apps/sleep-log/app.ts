import { C, breadcrumb, clamp, defineApp, fill, rule, text } from "../../src/flipper/custom";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DEFAULT_NIGHTS = [7.5, 6.5, 8.0, 5.75, 7.25, 8.5, 6.75];

interface State {
  nights: number[];
  selected: number;
}

function quality(hours: number): string {
  if (hours < 6) return "Short sleep";
  if (hours > 9) return "Long sleep";
  return "Within range";
}

export default defineApp<State>({
  name: "Sleep Log",
  description: "Weekly sleep diary with editable nights, bar chart and 8-hour goal line.",
  status: "health",
  runtime: "TypeScript · apps/sleep-log",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Log 8h"],
  initialState: { nights: DEFAULT_NIGHTS, selected: 2 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Sleep Log", ["Local mock diary, not medical advice.", "UP/DOWN: choose night", "L/R: adjust by 0.25 h", "OK: next night", "RUN: log 8.0 h for the night", "EDIT: restore sample week"]);
      return;
    }
    if (key === "up" || key === "down") {
      const selected = (state.selected + (key === "up" ? 6 : 1)) % 7;
      return { selected };
    }
    if (key === "left" || key === "right") {
      const nights = state.nights.map((value, i) =>
        i === state.selected ? Math.round(clamp(value + (key === "right" ? 0.25 : -0.25), 3, 11) * 100) / 100 : value,
      );
      toast(`${DAYS[state.selected]} ${nights[state.selected].toFixed(2)} h`);
      return { nights };
    }
    if (key === "ok") return { selected: (state.selected + 1) % 7 };
    if (key === "run") {
      const nights = state.nights.map((value, i) => (i === state.selected ? 8 : value));
      toast(`Logged 8.00 h / ${DAYS[state.selected]}`);
      return { nights };
    }
    if (key === "edit") {
      toast("Sample week restored");
      return { nights: [...DEFAULT_NIGHTS], selected: 2 };
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Sleep Log / weekly diary");
    const avg = state.nights.reduce((sum, value) => sum + value, 0) / 7;
    const selectedHours = state.nights[state.selected];
    text(gfx, DAYS[state.selected], 6, 43, "active", C.ink);
    text(gfx, `${selectedHours.toFixed(2)} h`, 248, 43, "active", C.ink, "right");

    const baseY = 88;
    const maxH = 36;
    const goalY = Math.round(baseY - (8 / 10) * maxH);
    for (let x = 18; x <= 238; x += 6) fill(gfx, x, goalY, 3, 1, C.mid);
    text(gfx, "8h", 244, goalY + 3, "title", C.mid, "right");
    rule(gfx, 18, 238, baseY, C.ink);

    state.nights.forEach((hours, i) => {
      const x = 26 + i * 30;
      const h = Math.max(2, Math.round((clamp(hours, 0, 10) / 10) * maxH));
      fill(gfx, x, baseY - h, 20, h, i === state.selected ? C.black : 166);
      if (i === state.selected) fill(gfx, x, baseY - h - 2, 20, 2, C.black);
      text(gfx, DAYS[i].slice(0, 1), x + 10, 99, "row", i === state.selected ? C.ink : C.mid, "center");
    });

    rule(gfx, 4, 252, 102, C.divider);
    text(gfx, `Avg ${avg.toFixed(2)} h · ${quality(avg)}`, 6, 113, "row", C.ink, "left", 168);
    text(gfx, `${avg >= 8 ? "+" : ""}${(avg - 8).toFixed(2)} h vs 8h`, 250, 113, "row", C.mid, "right", 80);
    text(gfx, "L/R 0.25h  UP/DN day  OK next  RUN 8h", 6, 126, "row", C.dim, "left", 244);
  },
});
