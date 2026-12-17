import { C, breadcrumb, defineApp, fill, gauge, rule, text } from "../../src/flipper/custom";

const PHASES: Array<[number, string]> = [
  [1, "New Moon"],
  [6, "Waxing Crescent"],
  [8, "First Quarter"],
  [13, "Waxing Gibbous"],
  [16, "Full Moon"],
  [21, "Waning Gibbous"],
  [23, "Last Quarter"],
  [28, "Waning Crescent"],
];

function phaseName(day: number): string {
  for (const [limit, name] of PHASES) if (day <= limit) return name;
  return "New Moon";
}

function illumination(day: number): number {
  return Math.round(((1 - Math.cos((2 * Math.PI * day) / 30)) / 2) * 100);
}

interface State {
  day: number;
  playing: boolean;
  tickAt: number;
}

export default defineApp<State>({
  name: "Moon Phase",
  description: "Simulated 30-day lunar cycle with a drawn moon disc and play mode.",
  status: "lunar",
  runtime: "TypeScript · apps/moon-phase",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Auto"],
  initialState: { day: 0, playing: false, tickAt: 0 },

  onTick({ state, now }) {
    if (!state.playing) return;
    if (now - state.tickAt < 450) return;
    return { day: (state.day + 1) % 30, tickAt: now };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Moon Phase", ["Simulated lunar cycle of 30 days.", "L/R: step one day", "UP/DOWN: jump five days", "OK/RUN: auto-play", "EDIT: reset to new moon"]);
      return;
    }
    if (key === "run" || key === "ok") {
      const playing = !state.playing;
      toast(playing ? "Cycle playing" : "Cycle paused");
      return { playing, tickAt: now };
    }
    if (key === "edit") {
      toast("New moon");
      return { day: 0, playing: false, tickAt: now };
    }
    const delta = key === "left" ? -1 : key === "right" ? 1 : key === "up" ? 5 : key === "down" ? -5 : 0;
    if (delta !== 0) return { day: (state.day + delta + 30) % 30, playing: false };
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Moon Phase / simulated");
    const cx = 62;
    const cy = 73;
    const r = 30;
    const fraction = state.day / 30;
    const waxing = fraction <= 0.5;
    const edge = waxing ? r * (1 - 4 * fraction) : r * (3 - 4 * fraction);

    fill(gfx, 22, 34, 80, 78, C.black);
    for (let dx = -r; dx <= r; dx += 1) {
      const half = Math.sqrt(Math.max(0, r * r - dx * dx));
      const lit = waxing ? dx >= edge : dx <= edge;
      fill(gfx, cx + dx, cy - Math.floor(half), 1, Math.ceil(half * 2), lit ? 238 : 52);
    }
    for (const [ox, oy, size] of [[-11, -7, 4], [7, 6, 5], [-2, 13, 3], [13, -12, 2]] as const) {
      fill(gfx, cx + ox, cy + oy, size, size, 88);
    }

    text(gfx, `DAY ${state.day + 1}/30`, 112, 42, "title", C.mid);
    text(gfx, phaseName(state.day), 112, 66, "active", C.ink, "left", 138);
    text(gfx, `${illumination(state.day)}% lit`, 112, 84, "row", C.ink);
    text(gfx, `Next: ${state.day < 15 ? "Full" : "New"}`, 112, 100, "row", C.mid);
    gauge(gfx, 112, 111, 134, 8, state.day / 29);
    rule(gfx, 4, 252, 118, C.divider);
    text(gfx, "L/R day   UP/DN 5d   OK/RUN auto   EDIT reset", 6, 126, "row", C.dim, "left", 244);
  },
});
