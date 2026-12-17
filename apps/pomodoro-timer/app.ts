import { C, breadcrumb, clamp, defineApp, fill, gauge, pad2, rule, text } from "../../src/flipper/custom";

interface State {
  mode: number;
  running: boolean;
  endsAt: number;
  remaining: number;
  rounds: number;
}

const MODES = [
  { label: "Focus", minutes: 25, hint: "Deep work block" },
  { label: "Short Break", minutes: 5, hint: "Stretch and breathe" },
  { label: "Long Break", minutes: 15, hint: "Step away for a while" },
];

function secondsLeft(state: State, now: number): number {
  if (!state.running) return state.remaining;
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
}

function clock(seconds: number): string {
  return `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
}

function fullSeconds(mode: number): number {
  return MODES[mode].minutes * 60;
}

export default defineApp<State>({
  name: "Pomodoro Timer",
  description: "Focus and break cycles with countdown, pause and round tracking.",
  status: "timer",
  runtime: "TypeScript · apps/pomodoro-timer",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Mode", "Power", "Info", "Run/Stop"],
  initialState: () => ({
    mode: 0,
    running: false,
    endsAt: 0,
    remaining: fullSeconds(0),
    rounds: 0,
  }),

  onKey({ state, now, toast, modal }, key) {
    if (key === "ok" || key === "run") {
      if (state.running) {
        const remaining = secondsLeft(state, now);
        toast(`Paused at ${clock(remaining)}`);
        return { running: false, remaining };
      }
      const remaining = state.remaining > 0 ? state.remaining : fullSeconds(state.mode);
      toast(`${MODES[state.mode].label} started`);
      return { running: true, endsAt: now + remaining * 1000, remaining };
    }
    if (key === "view" || key === "left" || key === "right") {
      const step = key === "left" ? -1 : 1;
      const mode = (state.mode + step + MODES.length) % MODES.length;
      return {
        mode,
        running: false,
        remaining: fullSeconds(mode),
        endsAt: 0,
      };
    }
    if (key === "edit") {
      modal("Pomodoro Timer", [
        "OK / RUN: start or pause",
        "LEFT / RIGHT or VIEW: switch mode",
        "A finished focus block adds a round",
        "Timer only runs inside this simulation",
      ]);
    }
    return undefined;
  },

  onTick({ state, now, toast }) {
    if (!state.running || now < state.endsAt) return undefined;
    if (state.mode === 0) {
      const rounds = state.rounds + 1;
      const next = rounds % 4 === 0 ? 2 : 1;
      toast(rounds % 4 === 0 ? "Long break earned" : "Focus complete: take a break");
      return {
        mode: next,
        running: false,
        remaining: fullSeconds(next),
        endsAt: 0,
        rounds,
      };
    }
    toast("Break over: back to focus");
    return { mode: 0, running: false, remaining: fullSeconds(0), endsAt: 0 };
  },

  draw(gfx, { state, now }) {
    const left = secondsLeft(state, now);
    const total = fullSeconds(state.mode);
    const progress = clamp(1 - left / total, 0, 1);
    breadcrumb(gfx, "Pomodoro Timer");
    fill(gfx, 4, 28, 248, 42, C.black);
    text(gfx, MODES[state.mode].label.toUpperCase(), 10, 42, "row", C.mid);
    text(gfx, state.running ? "RUNNING" : "PAUSED", 246, 42, "row", state.running ? C.white : C.dim, "right");
    text(gfx, clock(left), 10, 66, "active", C.white);
    const completed = state.rounds === 0 ? 0 : state.rounds % 4 === 0 ? 4 : state.rounds % 4;
    for (let i = 0; i < 4; i += 1) {
      fill(gfx, 132 + i * 14, 57, 10, 8, i < completed ? C.white : C.weak);
    }
    text(gfx, `${state.rounds} rounds`, 246, 66, "row", C.mid, "right");
    gauge(gfx, 8, 78, 240, 9, progress);
    rule(gfx, 8, 248, 96, C.rule);
    text(gfx, "OK start/pause  L/R mode  VIEW mode", 8, 110, "row", C.dim, "left", 240);
    text(gfx, `${MODES[state.mode].minutes} min · ${MODES[state.mode].hint}`, 8, 124, "row", C.mid, "left", 240);
  },
});
