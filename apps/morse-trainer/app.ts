import { C, breadcrumb, clamp, defineApp, fill, gauge, text } from "../../src/flipper/custom";

const MORSE: Record<string, string> = {
  S: "...", O: "---", C: "-.-.", Q: "--.-", H: "....", E: ".", L: ".-..",
  R: ".-.", A: ".-", D: "-..", I: "..", P: ".--.", N: "-.", "7": "--...", "3": "...--",
};

function buildUnits(word: string): number[] {
  const units: number[] = [];
  for (const char of word) {
    const code = MORSE[char] ?? "";
    for (let i = 0; i < code.length; i += 1) {
      const length = code[i] === "." ? 1 : 3;
      for (let k = 0; k < length; k += 1) units.push(1);
      if (i < code.length - 1) units.push(0);
    }
    units.push(0, 0, 0);
  }
  while (units.length > 0 && units[units.length - 1] === 0) units.pop();
  return units;
}

function patternOf(word: string): string {
  return word.split("").map((char) => MORSE[char] ?? "?").join(" / ");
}

const WORDS = ["SOS", "CQ", "HELLO", "RADIO", "PANEL", "73"].map((text) => ({
  text,
  units: buildUnits(text),
  pattern: patternOf(text),
}));
const UNIT_MS = 180;

interface State {
  index: number;
  playing: boolean;
  startAt: number;
  revealed: boolean;
}

export default defineApp<State>({
  name: "Morse Trainer",
  description: "Morse listening drill with blinking lamp, six mock transmissions and reveal key.",
  status: "morse",
  runtime: "TypeScript · apps/morse-trainer",
  icon: "lab-radio.png",
  softKeys: ["Close", "Reveal", "Power", "Reset", "Send"],
  initialState: { index: 0, playing: false, startAt: 0, revealed: false },

  onTick({ state, now, toast }) {
    if (!state.playing) return;
    const total = WORDS[state.index].units.length * UNIT_MS;
    if (now - state.startAt >= total) {
      toast("Transmission complete");
      return { playing: false };
    }
    return;
  },

  onKey({ state, now, toast }, key) {
    const word = WORDS[state.index];
    if (key === "view") {
      const revealed = !state.revealed;
      toast(revealed ? `Word: ${word.text}` : "Pattern hidden");
      return { revealed };
    }
    if (key === "run" || key === "ok") {
      toast(`Sending ${word.text.length} Morse letters`);
      return { playing: true, startAt: now, revealed: false };
    }
    if (key === "left" || key === "up" || key === "right" || key === "down") {
      const dir = key === "left" || key === "up" ? -1 : 1;
      const index = (state.index + dir + WORDS.length) % WORDS.length;
      toast(`Word ${index + 1} of ${WORDS.length}`);
      return { index, playing: false, revealed: false };
    }
    if (key === "edit") {
      toast("Morse drill reset");
      return { index: 0, playing: false, startAt: 0, revealed: false };
    }
    return;
  },

  draw(gfx, { state, now }) {
    const word = WORDS[state.index];
    const total = word.units.length * UNIT_MS;
    const elapsed = state.playing ? clamp(now - state.startAt, 0, total) : 0;
    const unitIndex = state.playing ? Math.min(word.units.length - 1, Math.floor(elapsed / UNIT_MS)) : -1;
    const lampOn = state.playing && unitIndex >= 0 && word.units[unitIndex] === 1;
    const progress = state.playing ? elapsed / total : 0;

    breadcrumb(gfx, "Morse Trainer / simulated signal");
    text(gfx, state.revealed ? word.text : "_ ".repeat(word.text.length).trim(), 8, 57, "active", C.ink, "left", 190);
    text(gfx, `WORD ${state.index + 1}/${WORDS.length} / ${word.text.length} chars`, 8, 69, "row", C.mid);

    fill(gfx, 214, 38, 30, 30, C.ink);
    if (lampOn) fill(gfx, 218, 42, 22, 22, C.white);
    text(gfx, "LAMP", 229, 77, "title", C.dim, "center");

    text(gfx, state.playing ? `SENDING ${Math.round(progress * 100)}%` : "READY / OK or RUN to send", 8, 83, "row", state.playing ? C.ink : C.mid);
    const cellW = 236 / word.units.length;
    for (let i = 0; i < word.units.length; i += 1) {
      const x = 8 + i * cellW;
      const active = i === unitIndex;
      fill(gfx, Math.round(x), 90, Math.max(1, Math.ceil(cellW) - 1), 8, word.units[i] ? C.black : 218);
      if (active) fill(gfx, Math.round(x), 87, Math.max(2, Math.ceil(cellW) - 1), 2, C.ink);
    }
    gauge(gfx, 8, 102, 240, 6, progress);
    text(gfx, state.revealed ? word.pattern : "Pattern hidden / VIEW reveals", 8, 117, "row", state.revealed ? C.ink : C.dim, "left", 244);
    text(gfx, "L/R word  VIEW reveal  EDIT reset  OK/RUN send", 6, 127, "row", C.dim, "left", 244);
  },
});
