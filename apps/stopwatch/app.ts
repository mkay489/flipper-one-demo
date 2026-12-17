import { C, breadcrumb, defineApp, fill, pad2, rule, text } from "../../src/flipper/custom";

interface State {
  running: boolean;
  startedAt: number;
  accumulated: number;
  laps: number[];
}

function totalMs(state: State, now: number): number {
  return state.accumulated + (state.running ? Math.max(0, now - state.startedAt) : 0);
}

function stamp(ms: number): string {
  const total = Math.max(0, ms);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const hundredths = Math.floor((total % 1000) / 10);
  return `${pad2(minutes)}:${pad2(seconds)}.${pad2(hundredths)}`;
}

export default defineApp<State>({
  name: "Stopwatch",
  description: "Start, pause, lap and reset a precise stopwatch.",
  status: "timer",
  runtime: "TypeScript · apps/stopwatch",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Lap", "Power", "Reset", "Run/Stop"],
  initialState: { running: false, startedAt: 0, accumulated: 0, laps: [] },

  onKey({ state, now, toast }, key) {
    if (key === "ok" || key === "run") {
      if (state.running) {
        const accumulated = totalMs(state, now);
        toast(`Stopped at ${stamp(accumulated)}`);
        return { running: false, accumulated, startedAt: 0 };
      }
      toast("Stopwatch running");
      return { running: true, startedAt: now };
    }
    if (key === "view") {
      if (!state.running) {
        toast("Start the stopwatch to record laps");
        return undefined;
      }
      const elapsed = totalMs(state, now);
      const laps = [...state.laps, elapsed];
      toast(`Lap ${laps.length}: ${stamp(elapsed)}`);
      return { laps };
    }
    if (key === "edit") {
      toast("Stopwatch reset");
      return { running: false, startedAt: 0, accumulated: 0, laps: [] };
    }
    return undefined;
  },

  draw(gfx, { state, now }) {
    const elapsed = totalMs(state, now);
    const laps = state.laps.slice(-2).reverse();
    breadcrumb(gfx, "Stopwatch");
    fill(gfx, 4, 28, 248, 38, C.black);
    text(gfx, stamp(elapsed), 128, 58, "active", C.white, "center");
    text(gfx, state.running ? "RUNNING" : "PAUSED", 246, 42, "title", state.running ? C.white : C.dim, "right");
    rule(gfx, 8, 248, 72, C.rule);
    const lapDurations = state.laps.map((lap, index) => lap - (index === 0 ? 0 : state.laps[index - 1]));
    const best = lapDurations.length ? Math.min(...lapDurations) : 0;
    text(gfx, "LAPS", 8, 86, "title", C.mid);
    text(gfx, state.laps.length ? `BEST ${stamp(best)}` : "0 recorded", 246, 86, "title", C.dim, "right");
    if (laps.length === 0) {
      text(gfx, "No laps yet - press VIEW while running", 8, 104, "row", C.dim);
      text(gfx, "Each lap stores the total elapsed time", 8, 122, "row", C.mid);
    } else {
      laps.forEach((lap, index) => {
        const number = state.laps.length - index;
        text(gfx, `Lap ${number}`, 10, 104 + index * 17, "row", C.mid);
        text(gfx, stamp(lap), 246, 104 + index * 17, "row", C.ink, "right");
      });
    }
  },
});
