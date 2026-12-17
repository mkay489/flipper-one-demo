import { C, breadcrumb, defineApp, fill, g, rule, text } from "../../src/flipper/custom";

const SPOTS = [
  { name: "North Pier", base: 1.5, amp: 0.95 },
  { name: "Harbor", base: 1.2, amp: 0.7 },
  { name: "Shelter Cove", base: 0.9, amp: 0.55 },
  { name: "Estuary", base: 1.8, amp: 1.15 },
];

function tideHeight(spot: number, hour: number): number {
  const s = SPOTS[spot];
  return s.base + s.amp * Math.cos((2 * Math.PI * (hour - 6)) / 12.4);
}

function clockLabel(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

interface State {
  spot: number;
  hour: number;
}

export default defineApp<State>({
  name: "Tide Table",
  description: "Simulated coastal tide curve with four spots, hourly stepping and predictions.",
  status: "coast",
  runtime: "TypeScript · apps/tide-table",
  icon: "lab-speedtest.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Next"],
  initialState: { spot: 0, hour: 6 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Tide Table", ["Mock harmonic tide model, no live data.", "UP/DOWN: choose spot", "L/R: step one hour", "OK/RUN: next hour", "EDIT: reset to 06:00"]);
      return;
    }
    if (key === "up" || key === "down") {
      const spot = (state.spot + (key === "up" ? -1 : 1) + SPOTS.length) % SPOTS.length;
      toast(SPOTS[spot].name);
      return { spot };
    }
    if (key === "left" || key === "right") return { hour: (state.hour + (key === "right" ? 1 : 23)) % 24 };
    if (key === "ok" || key === "run") return { hour: (state.hour + 1) % 24 };
    if (key === "edit") {
      toast("Reset to 06:00");
      return { spot: 0, hour: 6 };
    }
    return;
  },

  draw(gfx, { state }) {
    const s = SPOTS[state.spot];
    const height = tideHeight(state.spot, state.hour);
    const trend = tideHeight(state.spot, state.hour + 0.25) - height;
    breadcrumb(gfx, `Tide Table / ${s.name} / mock`);

    text(gfx, `${height.toFixed(2)} m`, 8, 49, "active", C.ink);
    text(gfx, `${clockLabel(state.hour)}  ${trend >= 0 ? "RISING" : "FALLING"}`, 248, 49, "row", C.mid, "right");

    const x0 = 22;
    const y0 = 56;
    const w = 226;
    const h = 46;
    const lo = Math.max(0, s.base - s.amp * 1.05);
    const hi = s.base + s.amp * 1.05;
    rule(gfx, x0, x0 + w, y0, C.rule);
    rule(gfx, x0, x0 + w, y0 + h, C.rule);
    for (const hour of [0, 6, 12, 18, 23]) {
      const x = Math.round(x0 + (hour / 23) * w);
      gfx.fillStyle = g(C.divider);
      gfx.fillRect(x, y0, 1, h);
      text(gfx, String(hour).padStart(2, "0"), x, y0 + h + 10, "row", C.mid, "center");
    }

    gfx.beginPath();
    for (let step = 0; step <= 92; step += 1) {
      const hour = (step / 92) * 23;
      const value = tideHeight(state.spot, hour);
      const px = x0 + (hour / 23) * w;
      const py = y0 + h - ((value - lo) / (hi - lo)) * h;
      if (step === 0) gfx.moveTo(px, py);
      else gfx.lineTo(px, py);
    }
    gfx.strokeStyle = g(C.ink);
    gfx.lineWidth = 2;
    gfx.stroke();

    const markX = x0 + (state.hour / 23) * w;
    const markY = y0 + h - ((height - lo) / (hi - lo)) * h;
    fill(gfx, Math.round(markX) - 3, Math.round(markY) - 3, 6, 6, C.ink);
    fill(gfx, Math.round(markX) - 1, Math.round(markY) - 1, 2, 2, C.white);

    text(gfx, "HIGH 06:00", 6, 126, "row", C.ink);
    text(gfx, `${(s.base + s.amp).toFixed(2)}m`, 80, 126, "row", C.ink);
    text(gfx, "LOW 12:12", 128, 126, "row", C.ink);
    text(gfx, `${(s.base - s.amp).toFixed(2)}m`, 198, 126, "row", C.ink);
  },
});
