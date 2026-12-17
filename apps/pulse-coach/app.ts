import { C, breadcrumb, clamp, defineApp, fill, g, rule, text } from "../../src/flipper/custom";

const ZONES = [
  { name: "Rest", target: 68 },
  { name: "Warm-up", target: 96 },
  { name: "Aerobic", target: 126 },
  { name: "Threshold", target: 152 },
  { name: "Peak", target: 174 },
];

function clock(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

interface State {
  zone: number;
  bpm: number;
  running: boolean;
  elapsed: number;
  lastAt: number;
}

export default defineApp<State>({
  name: "Pulse Coach",
  description: "Simulated heart-rate zones, workout timer and mock ECG strip with target BPM.",
  status: "mock",
  runtime: "TypeScript · apps/pulse-coach",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Go"],
  initialState: { zone: 2, bpm: 84, running: false, elapsed: 0, lastAt: 0 },

  onTick({ state, now }) {
    if (!state.running || now - state.lastAt < 1000) return;
    const target = ZONES[state.zone].target;
    const bpm = state.bpm < target ? Math.min(target, state.bpm + 2) : Math.max(target, state.bpm - 2);
    return { elapsed: state.elapsed + 1, bpm, lastAt: now };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Pulse Coach", ["Mock heart-rate training, no sensor access.", "L/R: choose target zone", "UP/DOWN: nudge BPM by 2", "OK/RUN: start or pause workout", "EDIT: reset session"]);
      return;
    }
    if (key === "run" || key === "ok") {
      const running = !state.running;
      toast(running ? `Workout: ${ZONES[state.zone].name}` : "Workout paused");
      return { running, lastAt: now };
    }
    if (key === "edit") {
      toast("Session reset");
      return { zone: 2, bpm: 84, running: false, elapsed: 0, lastAt: now };
    }
    if (key === "left" || key === "right") {
      const zone = (state.zone + (key === "right" ? 1 : ZONES.length - 1)) % ZONES.length;
      toast(`${ZONES[zone].name} / ${ZONES[zone].target} bpm`);
      return { zone };
    }
    if (key === "up" || key === "down") {
      const bpm = clamp(state.bpm + (key === "up" ? 2 : -2), 45, 190);
      return { bpm };
    }
    return;
  },

  draw(gfx, { state, now }) {
    breadcrumb(gfx, "Pulse Coach / simulated sensor");
    text(gfx, String(state.bpm), 8, 66, "active", C.ink);
    text(gfx, "BPM / mock", 8, 78, "row", C.mid);
    text(gfx, ZONES[state.zone].name, 104, 44, "active", C.ink);
    text(gfx, `Target ${ZONES[state.zone].target} bpm`, 104, 58, "row", C.mid);
    text(gfx, `Time ${clock(state.elapsed)}`, 104, 72, "row", C.ink);
    text(gfx, `~${Math.round(state.elapsed * 0.12)} kcal`, 248, 72, "row", C.ink, "right");

    for (let i = 0; i < ZONES.length; i += 1) {
      const x = 104 + i * 29;
      if (i === state.zone) fill(gfx, x, 78, 25, 8, C.black);
      else {
        fill(gfx, x, 78, 25, 1, C.ink);
        fill(gfx, x, 85, 25, 1, C.ink);
        fill(gfx, x, 78, 1, 8, C.ink);
        fill(gfx, x + 24, 78, 1, 8, C.ink);
      }
    }
    text(gfx, "Z1", 104, 96, "row", C.dim);
    text(gfx, "Z5", 248, 96, "row", C.dim, "right");

    rule(gfx, 4, 252, 99, C.divider);
    fill(gfx, 8, 103, 240, 17, C.white);
    const shift = state.running ? (now / 900) % 1 : 0;
    gfx.beginPath();
    for (let x = 0; x <= 240; x += 2) {
      const phase = (((x / 240) * 3 - shift) % 1 + 1) % 1;
      let v = 0;
      if (phase > 0.4 && phase < 0.45) v = -0.35;
      else if (phase > 0.45 && phase < 0.5) v = 1;
      else if (phase > 0.5 && phase < 0.56) v = -0.55;
      else v = Math.sin(phase * 40) * 0.06;
      const py = Math.round(111 + v * 7);
      if (x === 0) gfx.moveTo(8, py);
      else gfx.lineTo(8 + x, py);
    }
    gfx.strokeStyle = g(C.ink);
    gfx.lineWidth = 1;
    gfx.stroke();

    text(gfx, state.running ? "RUNNING / L/R zone  UP/DN bpm" : "PAUSED / OK or RUN to start", 8, 128, "row", C.dim, "left", 244);
  },
});
