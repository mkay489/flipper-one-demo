import { C, breadcrumb, clamp, defineApp, fill, gauge, text } from "../../src/flipper/custom";

const TEMPOS: Array<[number, string]> = [
  [60, "Largo"],
  [76, "Adagio"],
  [108, "Andante"],
  [120, "Moderato"],
  [168, "Allegro"],
  [999, "Presto"],
];

function tempoName(bpm: number): string {
  for (const [limit, name] of TEMPOS) if (bpm <= limit) return name;
  return "Presto";
}

interface State {
  bpm: number;
  beats: number;
  running: boolean;
  startAt: number;
}

export default defineApp<State>({
  name: "Metronome",
  description: "Visual metronome from 40 to 240 BPM with 2-6 beats per bar and pulsing beat lights.",
  status: "tempo",
  runtime: "TypeScript · apps/metronome",
  icon: "lab-tonelab.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Run"],
  initialState: { bpm: 120, beats: 4, running: false, startAt: 0 },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Metronome", ["Silent visual metronome.", "L/R: BPM +/- 5", "UP/DOWN: beats per bar", "OK/RUN: start or stop", "EDIT: reset 120 BPM / 4 beats"]);
      return;
    }
    if (key === "run" || key === "ok") {
      const running = !state.running;
      toast(running ? `Running ${state.bpm} BPM` : "Metronome stopped");
      return { running, startAt: running ? now : state.startAt };
    }
    if (key === "left" || key === "right") {
      const bpm = clamp(state.bpm + (key === "right" ? 5 : -5), 40, 240);
      toast(`${bpm} BPM / ${tempoName(bpm)}`);
      return { bpm, startAt: state.running ? now : state.startAt };
    }
    if (key === "up" || key === "down") {
      const beats = clamp(state.beats + (key === "up" ? 1 : -1), 2, 6);
      toast(`${beats} beats per bar`);
      return { beats, startAt: state.running ? now : state.startAt };
    }
    if (key === "edit") {
      toast("Metronome reset");
      return { bpm: 120, beats: 4, running: false, startAt: 0 };
    }
    return;
  },

  draw(gfx, { state, now }) {
    const interval = 60000 / state.bpm;
    const elapsed = state.running ? Math.max(0, now - state.startAt) : 0;
    const currentBeat = Math.floor(elapsed / interval) % state.beats;
    const phase = state.running ? (elapsed % interval) / interval : 1;
    const flash = state.running && phase < 0.24;

    breadcrumb(gfx, "Metronome / visual tempo");
    text(gfx, tempoName(state.bpm), 248, 44, "active", C.ink, "right");
    text(gfx, `${state.beats} beats per bar`, 6, 44, "row", C.mid);

    text(gfx, String(state.bpm), 8, 71, "active", C.ink);
    text(gfx, "BPM", 8, 84, "row", C.mid);

    for (let i = 0; i < state.beats; i += 1) {
      const x = 120 + i * 22;
      const active = state.running && i === currentBeat;
      if (active && flash) fill(gfx, x, 46, 15, 15, C.black);
      else if (active) {
        fill(gfx, x, 46, 15, 15, C.ink);
        fill(gfx, x + 2, 48, 11, 11, C.white);
      } else {
        fill(gfx, x, 46, 15, 15, C.ink);
        fill(gfx, x + 2, 48, 11, 11, 220);
      }
      if (i === 0) text(gfx, "1", x + 7, 57, "row", active && flash ? C.white : C.ink, "center");
    }
    text(gfx, state.running ? `TICK ${currentBeat + 1}/${state.beats}` : "STOPPED / OK or RUN to start", 120, 83, "row", state.running ? C.ink : C.mid, "left", 130);

    gauge(gfx, 8, 95, 240, 8, (state.bpm - 40) / 200);
    fill(gfx, 8 + Math.round(((120 - 40) / 200) * 240), 95, 1, 8, C.dim);
    text(gfx, "40", 10, 114, "title", C.dim);
    text(gfx, "120", 8 + Math.round(((120 - 40) / 200) * 240), 114, "title", C.dim, "center");
    text(gfx, "240", 244, 114, "title", C.dim, "right");
    text(gfx, "L/R BPM  UP/DN beats  OK/RUN run", 6, 127, "row", C.dim, "left", 244);
  },
});
