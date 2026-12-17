import { C, breadcrumb, clamp, defineApp, fill, gauge, text } from "../../src/flipper/custom";

interface State {
  length: number;
  charset: number;
  seed: number;
  output: string;
  visible: boolean;
}

const CHARSETS = [
  { name: "Upper + digits", chars: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" },
  { name: "Lower + digits", chars: "abcdefghijkmnopqrstuvwxyz23456789" },
  { name: "Mixed + symbols", chars: "AbCdEfGhJkMnPqRsTuVwXyZ23456789!@#%+-_" },
];

function generate(length: number, charset: number, seed: number): string {
  const chars = CHARSETS[charset].chars;
  let value = (seed * 2654435761) >>> 0;
  let out = "";
  for (let i = 0; i < length; i += 1) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    out += chars[(value >>> 8) % chars.length];
  }
  return out;
}

export default defineApp<State>({
  name: "Password Forge",
  description: "Simulated local passphrase generator for demos, never for real secrets.",
  status: "mock",
  runtime: "TypeScript · apps/password-forge",
  icon: "lab-python.png",
  softKeys: ["Close", "Mask", "Power", "Rules", "New"],
  initialState: () => {
    const seed = 41;
    return {
      length: 14,
      charset: 2,
      seed,
      output: generate(14, 2, seed),
      visible: true,
    };
  },

  onKey({ state, now, toast, modal }, key) {
    if (key === "ok" || key === "run") {
      const seed = (state.seed + (now % 997) + 17) % 100000;
      toast("New mock password generated");
      return { seed, output: generate(state.length, state.charset, seed), visible: true };
    }
    if (key === "left" || key === "right") {
      const length = clamp(state.length + (key === "right" ? 2 : -2), 8, 24);
      const seed = state.seed + 5;
      toast(`Length ${length}`);
      return { length, seed, output: generate(length, state.charset, seed) };
    }
    if (key === "up" || key === "down") {
      const charset = (state.charset + (key === "down" ? 1 : CHARSETS.length - 1)) % CHARSETS.length;
      toast(CHARSETS[charset].name);
      return { charset, output: generate(state.length, charset, state.seed) };
    }
    if (key === "view") {
      toast(state.visible ? "Password hidden" : "Password shown");
      return { visible: !state.visible };
    }
    if (key === "edit") {
      modal("Password Forge", [
        "SIMULATED generator for UI demos.",
        "Not cryptographically secure.",
        "Do not use this output for real accounts.",
        "RUN / OK: new mock value",
        "L/R: length 8..24, UP/DN: character set",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const masked = state.output.replace(/./g, "*");
    breadcrumb(gfx, "Password Forge / mock");
    fill(gfx, 4, 28, 248, 28, C.black);
    text(gfx, state.visible ? state.output : masked, 128, 47, "row", C.white, "center", 236);
    text(gfx, `Length ${state.length}`, 8, 71, "row", C.ink);
    text(gfx, CHARSETS[state.charset].name, 246, 71, "row", C.ink, "right");
    gauge(gfx, 8, 80, 240, 8, state.length / 24);
    text(gfx, "SIMULATED ONLY - NOT FOR REAL SECRETS", 8, 105, "title", C.ink, "left", 240);
    text(gfx, "L/R length  UP/DN charset  RUN new", 8, 122, "row", C.dim, "left", 244);
  },
});
