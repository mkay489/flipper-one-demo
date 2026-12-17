import { C, breadcrumb, defineApp, fill, g, text } from "../../src/flipper/custom";

const CHORDS = [
  { name: "Em", notes: "E B E G B E", frets: [0, 2, 2, 0, 0, 0] },
  { name: "C", notes: "C E G C E", frets: [-1, 3, 2, 0, 1, 0] },
  { name: "G", notes: "G B D G B G", frets: [3, 2, 0, 0, 0, 3] },
  { name: "D", notes: "D A D F#", frets: [-1, -1, 0, 2, 3, 2] },
  { name: "Am", notes: "A E A C E", frets: [-1, 0, 2, 2, 1, 0] },
  { name: "F", notes: "F C F A C F", frets: [1, 3, 3, 2, 1, 1] },
  { name: "E", notes: "E B E G# B E", frets: [0, 2, 2, 1, 0, 0] },
  { name: "A", notes: "A E A C# E", frets: [-1, 0, 2, 2, 2, 0] },
];
const STRING_LABELS = ["E", "A", "D", "G", "B", "E"];

interface State {
  index: number;
  view: number;
}

export default defineApp<State>({
  name: "Chord Library",
  description: "Guitar chord reference with fretboard diagrams and sounding notes for eight chords.",
  status: "music",
  runtime: "TypeScript · apps/chord-library",
  icon: "lab-tonelab.png",
  softKeys: ["Close", "Info", "Power", "Reset", "View"],
  initialState: { index: 0, view: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Chord Library", ["Standard tuning: E A D G B E.", "L/R or UP/DOWN: choose chord", "OK/RUN: fretboard / notes view", "EDIT: reset to Em", "O = open string, X = muted"]);
      return;
    }
    if (key === "left" || key === "up" || key === "right" || key === "down") {
      const dir = key === "left" || key === "up" ? -1 : 1;
      const index = (state.index + dir + CHORDS.length) % CHORDS.length;
      toast(CHORDS[index].name);
      return { index };
    }
    if (key === "ok" || key === "run") {
      const view = state.view === 0 ? 1 : 0;
      toast(view === 0 ? "Fretboard diagram" : "Sounding notes");
      return { view };
    }
    if (key === "edit") {
      toast("Reset to Em");
      return { index: 0, view: 0 };
    }
    return;
  },

  draw(gfx, { state }) {
    const chord = CHORDS[state.index];
    breadcrumb(gfx, `Chord Library / ${chord.name}`);
    text(gfx, chord.name, 6, 44, "active", C.ink);
    text(gfx, `${state.view === 0 ? "FRETBOARD" : "NOTES"} / ${state.index + 1} of ${CHORDS.length}`, 250, 44, "row", C.mid, "right");

    if (state.view === 0) {
      const x0 = 42;
      const y0 = 60;
      const y1 = 116;
      const stepX = 33;
      gfx.strokeStyle = g(C.ink);
      gfx.lineWidth = 1;
      for (let fret = 0; fret <= 4; fret += 1) {
        const y = y0 + (fret * (y1 - y0)) / 4;
        gfx.beginPath();
        gfx.moveTo(x0 - 5, Math.round(y) + 0.5);
        gfx.lineTo(x0 + 5 * stepX + 5, Math.round(y) + 0.5);
        gfx.stroke();
      }
      for (let s = 0; s < 6; s += 1) {
        const x = x0 + s * stepX;
        gfx.beginPath();
        gfx.moveTo(Math.round(x) + 0.5, y0);
        gfx.lineTo(Math.round(x) + 0.5, y1);
        gfx.stroke();
        const fret = chord.frets[s];
        if (fret === 0) {
          gfx.beginPath();
          gfx.arc(x, 53, 3, 0, Math.PI * 2);
          gfx.stroke();
        } else if (fret < 0) {
          text(gfx, "X", x, 56, "row", C.ink, "center");
        } else {
          fill(gfx, Math.round(x) - 4, Math.round(y0 + (fret - 0.5) * ((y1 - y0) / 4)) - 4, 8, 8, C.black);
        }
        text(gfx, STRING_LABELS[s], x, 126, "title", C.mid, "center");
      }
      for (let fret = 1; fret <= 4; fret += 1) {
        const y = Math.round(y0 + (fret - 0.5) * ((y1 - y0) / 4)) + 3;
        text(gfx, String(fret), 26, y, "row", C.mid, "center");
      }
    } else {
      fill(gfx, 8, 55, 240, 38, C.black);
      text(gfx, chord.name, 128, 80, "active", C.white, "center");
      text(gfx, "SOUNDING NOTES", 128, 68, "title", 190, "center");
      text(gfx, chord.notes, 128, 110, "row", C.ink, "center", 240);
      text(gfx, "Low E to high E / standard tuning", 128, 123, "row", C.dim, "center", 240);
    }
  },
});
