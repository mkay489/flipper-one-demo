import { C, breadcrumb, defineApp, fillChamfer, frameChamfer, rule, text } from "../../src/flipper/custom";

interface State {
  heads: number;
  tails: number;
  streak: number;
  streakSide: string;
  last: string;
  history: string[];
  flipping: boolean;
  endsAt: number;
  flips: number;
}

function outcome(seed: number, flipNumber: number): "H" | "T" {
  const mixed = Math.abs(Math.floor(Math.sin(seed * 0.0113 + flipNumber * 2.17) * 100000));
  return mixed % 2 === 0 ? "H" : "T";
}

export default defineApp<State>({
  name: "Coin Flipper",
  description: "Flip a simulated coin, track heads, tails, streaks and history.",
  status: "game",
  runtime: "TypeScript · apps/coin-flipper",
  icon: "lab-doom.png",
  softKeys: ["Close", "Reset", "Power", "Info", "Flip"],
  initialState: {
    heads: 0,
    tails: 0,
    streak: 0,
    streakSide: "",
    last: "",
    history: [],
    flipping: false,
    endsAt: 0,
    flips: 0,
  },

  onKey({ state, now, toast, modal }, key) {
    if (state.flipping) return undefined;
    if (key === "ok" || key === "run") {
      toast("Flipping...");
      return { flipping: true, endsAt: now + 600 };
    }
    if (key === "view") {
      toast("Stats reset");
      return {
        heads: 0,
        tails: 0,
        streak: 0,
        streakSide: "",
        last: "",
        history: [],
        flipping: false,
        endsAt: 0,
        flips: 0,
      };
    }
    if (key === "edit") {
      modal("Coin Flipper", [
        "OK / RUN: flip the coin",
        "VIEW: clear the score",
        "Each flip is a simulated 50/50 toss",
        `Current streak: ${state.streak} ${state.streakSide || "-"}`,
      ]);
    }
    return undefined;
  },

  onTick({ state, now, toast }) {
    if (!state.flipping || now < state.endsAt) return undefined;
    const result = outcome(state.endsAt, state.flips + 1);
    const heads = state.heads + (result === "H" ? 1 : 0);
    const tails = state.tails + (result === "T" ? 1 : 0);
    const streak = state.streakSide === result ? state.streak + 1 : 1;
    const history = [...state.history, result].slice(-8);
    toast(`${result === "H" ? "Heads" : "Tails"}! Streak ${streak}`);
    return {
      heads,
      tails,
      streak,
      streakSide: result,
      last: result,
      history,
      flipping: false,
      flips: state.flips + 1,
    };
  },

  draw(gfx, { state, now }) {
    const animated = state.flipping ? (Math.floor(now / 70) % 2 === 0 ? "H" : "T") : state.last || "?";
    breadcrumb(gfx, "Coin Flipper");
    frameChamfer(gfx, 92, 30, 72, 48, { tl: 8, tr: 8, br: 8, bl: 8 }, 2, C.white, C.ink);
    fillChamfer(gfx, 95, 33, 66, 42, { tl: 6, tr: 6, br: 6, bl: 6 }, C.black);
    text(gfx, animated, 128, 61, "active", C.white, "center");
    text(gfx, state.flipping ? "FLIPPING" : state.last === "H" ? "HEADS" : state.last === "T" ? "TAILS" : "READY", 128, 91, "row", C.mid, "center");
    rule(gfx, 8, 248, 97, C.rule);
    text(gfx, `H ${state.heads}`, 16, 110, "row", C.ink);
    text(gfx, `T ${state.tails}`, 128, 110, "row", C.ink, "center");
    text(gfx, `Streak ${state.streak}`, 240, 110, "row", C.ink, "right");
    text(gfx, state.history.length ? `Last: ${state.history.join(" ")}` : "No flips yet", 8, 124, "row", C.dim, "center", 240);
  },
});
