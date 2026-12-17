import { C, breadcrumb, clamp, defineApp, fill, gauge, pad2, text } from "../../src/flipper/custom";

interface State {
  presetIndex: number;
  remaining: number;
  running: boolean;
  endsAt: number;
  finishedAt: number;
}

const PRESETS = [60, 180, 300, 600, 900];

function presetLabel(seconds: number): string {
  return seconds >= 60 ? `${seconds / 60} min` : `${seconds} sec`;
}

function left(state: State, now: number): number {
  if (!state.running) return state.remaining;
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
}

function display(seconds: number): string {
  return `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
}

export default defineApp<State>({
  name: "Countdown Timer",
  description: "Quick countdown presets with pause, reset and +/- 10 second trim.",
  status: "timer",
  runtime: "TypeScript · apps/countdown-timer",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Reset", "Power", "Info", "Run/Stop"],
  initialState: { presetIndex: 2, remaining: PRESETS[2], running: false, endsAt: 0, finishedAt: 0 },

  onKey({ state, now, toast, modal }, key) {
    if (key === "ok" || key === "run") {
      if (state.running) {
        const remaining = left(state, now);
        toast(`Paused at ${display(remaining)}`);
        return { running: false, remaining, endsAt: 0 };
      }
      const remaining = state.remaining > 0 ? state.remaining : PRESETS[state.presetIndex];
      toast(`Counting down ${display(remaining)}`);
      return { running: true, endsAt: now + remaining * 1000, remaining, finishedAt: 0 };
    }
    if (key === "up" || key === "down") {
      const presetIndex = (state.presetIndex + (key === "down" ? 1 : PRESETS.length - 1)) % PRESETS.length;
      toast(`Preset ${presetLabel(PRESETS[presetIndex])}`);
      return {
        presetIndex,
        remaining: PRESETS[presetIndex],
        running: false,
        endsAt: 0,
        finishedAt: 0,
      };
    }
    if ((key === "left" || key === "right") && !state.running) {
      const delta = key === "right" ? 10 : -10;
      const remaining = clamp(state.remaining + delta, 10, 3600);
      return { remaining };
    }
    if (key === "view") {
      toast("Timer reset");
      return {
        remaining: PRESETS[state.presetIndex],
        running: false,
        endsAt: 0,
        finishedAt: 0,
      };
    }
    if (key === "edit") {
      modal("Countdown Timer", [
        "UP / DOWN: choose a preset",
        "LEFT / RIGHT: trim 10 seconds while paused",
        "OK / RUN: start or pause",
        "VIEW: reset the countdown",
      ]);
    }
    return undefined;
  },

  onTick({ state, now, toast }) {
    if (!state.running || now < state.endsAt) return undefined;
    toast("Countdown finished");
    return { running: false, remaining: 0, endsAt: 0, finishedAt: now };
  },

  draw(gfx, { state, now }) {
    const seconds = left(state, now);
    const total = PRESETS[state.presetIndex];
    const done = seconds === 0 && state.finishedAt > 0;
    const blink = Math.floor(now / 450) % 2 === 0;
    breadcrumb(gfx, "Countdown Timer");
    fill(gfx, 4, 28, 248, 46, C.black);
    text(gfx, done ? (blink ? "TIME IS UP" : "") : display(seconds), 128, 65, "active", C.white, "center");
    text(gfx, `${presetLabel(total)} preset`, 10, 42, "row", C.mid);
    text(gfx, state.running ? "RUNNING" : done ? "DONE" : "PAUSED", 246, 42, "row", state.running ? C.white : C.dim, "right");
    gauge(gfx, 8, 82, 240, 10, 1 - seconds / total);
    text(gfx, "UP/DN preset  L/R trim  RUN start/pause", 8, 108, "row", C.dim, "left", 240);
    text(gfx, "VIEW resets · 10s trim works while paused", 8, 122, "row", C.mid, "left", 240);
  },
});
