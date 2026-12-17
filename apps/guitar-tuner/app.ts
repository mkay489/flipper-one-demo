import { C, breadcrumb, clamp, defineApp, fill, rule, text } from "../../src/flipper/custom";

const STRINGS = [
  { name: "E2", hz: 82.41, offset: -32 },
  { name: "A2", hz: 110.0, offset: 26 },
  { name: "D3", hz: 146.83, offset: -18 },
  { name: "G3", hz: 196.0, offset: 12 },
  { name: "B3", hz: 246.94, offset: -24 },
  { name: "E4", hz: 329.63, offset: 29 },
];

interface State {
  string: number;
  cents: number;
  running: boolean;
  tickAt: number;
}

export default defineApp<State>({
  name: "Guitar Tuner",
  description: "Simulated guitar tuner with six strings, cents meter and auto-tune animation.",
  status: "mock",
  runtime: "TypeScript · apps/guitar-tuner",
  icon: "lab-tonelab.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Tune"],
  initialState: { string: 0, cents: -32, running: false, tickAt: 0 },

  onTick({ state, now, toast }) {
    if (!state.running) return;
    if (state.cents === 0) return { running: false };
    const gone = now - state.tickAt;
    if (gone < 90) return;
    const steps = Math.min(Math.abs(state.cents), Math.floor(gone / 90));
    const cents = state.cents + Math.sign(state.cents) * steps;
    const running = cents !== 0;
    if (!running) toast(`${STRINGS[state.string].name} in tune`);
    return { cents, running, tickAt: now - (gone % 90) };
  },

  onKey({ state, now, modal, toast }, key) {
    const current = STRINGS[state.string];
    if (key === "view") {
      modal("Guitar Tuner", ["Simulated pitch meter, no microphone.", "L/R or UP/DOWN: choose string", "OK: pluck and read cents", "RUN: auto-tune toward 0 cents", "EDIT: reset selected string"]);
      return;
    }
    if (key === "run") {
      if (state.cents === 0) {
        toast(`${current.name} already in tune`);
        return;
      }
      toast(`Tuning ${current.name}...`);
      return { running: !state.running, tickAt: now };
    }
    if (key === "ok") {
      toast(state.cents === 0 ? `${current.name} in tune` : `${current.name} ${state.cents > 0 ? "+" : ""}${state.cents} cents`);
      return;
    }
    if (key === "edit") {
      toast(`${current.name} reset`);
      return { cents: current.offset, running: false, tickAt: now };
    }
    if (key === "left" || key === "right" || key === "up" || key === "down") {
      const dir = key === "left" || key === "up" ? -1 : 1;
      const index = (state.string + dir + STRINGS.length) % STRINGS.length;
      toast(`${STRINGS[index].name} / ${STRINGS[index].hz.toFixed(2)} Hz`);
      return { string: index, cents: STRINGS[index].offset, running: false };
    }
    return;
  },

  draw(gfx, { state }) {
    const current = STRINGS[state.string];
    breadcrumb(gfx, "Guitar Tuner / simulated pitch");
    text(gfx, current.name, 8, 66, "active", C.ink);
    text(gfx, `${current.hz.toFixed(2)} Hz`, 8, 80, "row", C.ink);
    text(gfx, `STRING ${state.string + 1}/6`, 8, 94, "row", C.mid);

    const status = state.cents === 0 ? "IN TUNE" : state.cents > 0 ? `SHARP +${state.cents}c` : `FLAT ${state.cents}c`;
    text(gfx, status, 248, 47, "active", state.cents === 0 ? C.ink : C.mid, "right");

    const left = 116;
    const right = 248;
    const center = Math.round((left + right) / 2);
    fill(gfx, left, 63, right - left, 1, C.ink);
    for (let c = -50; c <= 50; c += 25) {
      const x = center + Math.round((clamp(c, -50, 50) / 50) * (right - center - 2));
      fill(gfx, x, c === 0 ? 58 : 60, 1, c === 0 ? 11 : 7, c === 0 ? C.ink : C.mid);
    }
    const needleX = center + Math.round((clamp(state.cents, -50, 50) / 50) * (right - center - 2));
    fill(gfx, needleX - 1, 54, 3, 20, C.black);
    fill(gfx, needleX - 3, 51, 7, 3, C.black);
    text(gfx, "-50", left, 81, "row", C.mid);
    text(gfx, "0", center, 81, "row", C.ink, "center");
    text(gfx, "+50", right, 81, "row", C.mid, "right");
    text(gfx, "cents", center, 96, "title", C.dim, "center");

    rule(gfx, 4, 252, 103, C.divider);
    STRINGS.forEach((item, i) => {
      const cx = 26 + i * 41;
      text(gfx, item.name, cx, 118, i === state.string ? "active" : "title", i === state.string ? C.ink : C.mid, "center");
      if (i === state.string) fill(gfx, cx - 11, 121, 22, 2, C.black);
    });
    text(gfx, "OK pluck  RUN auto-tune  EDIT reset", 6, 127, "row", C.dim, "left", 244);
  },
});
