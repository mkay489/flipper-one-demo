import { C, breadcrumb, defineApp, fill, pad2, stroke, text } from "../../src/flipper/custom";

interface State {
  use24h: boolean;
  showSeconds: boolean;
  frozen: boolean;
  frozenAt: number;
}

function digitsFor(at: number, use24h: boolean, showSeconds: boolean): { digits: number[]; labels: string[]; label: string } {
  const date = new Date(at);
  const rawHours = date.getHours();
  const hours = use24h ? rawHours : rawHours % 12 || 12;
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const digits = showSeconds
    ? [Math.floor(hours / 10), hours % 10, Math.floor(minutes / 10), minutes % 10, Math.floor(seconds / 10), seconds % 10]
    : [Math.floor(hours / 10), hours % 10, Math.floor(minutes / 10), minutes % 10];
  const labels = showSeconds ? ["H", "H", "M", "M", "S", "S"] : ["H", "H", "M", "M"];
  const suffix = use24h ? "" : rawHours >= 12 ? " PM" : " AM";
  const label = showSeconds
    ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}${suffix}`
    : `${pad2(hours)}:${pad2(minutes)}${suffix}`;
  return { digits, labels, label };
}

export default defineApp<State>({
  name: "Binary Clock",
  description: "BCD binary clock with 12/24 hour, seconds toggle and freeze.",
  status: "clock",
  runtime: "TypeScript · apps/binary-clock",
  icon: "lab-uptime.png",
  softKeys: ["Close", "Format", "Power", "Seconds", "Freeze"],
  initialState: { use24h: true, showSeconds: true, frozen: false, frozenAt: 0 },

  onKey({ state, toast }, key) {
    if (key === "ok" || key === "run") {
      const frozen = !state.frozen;
      toast(frozen ? "Clock frozen" : "Clock running");
      return { frozen, frozenAt: frozen ? Date.now() : 0 };
    }
    if (key === "view") {
      const use24h = !state.use24h;
      toast(use24h ? "24-hour mode" : "12-hour mode");
      return { use24h };
    }
    if (key === "edit") {
      const showSeconds = !state.showSeconds;
      toast(showSeconds ? "Seconds shown" : "Seconds hidden");
      return { showSeconds };
    }
    if (key === "left" || key === "right") {
      const showSeconds = !state.showSeconds;
      toast(showSeconds ? "Seconds shown" : "Seconds hidden");
      return { showSeconds };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const at = state.frozen ? state.frozenAt : Date.now();
    const { digits, labels, label } = digitsFor(at, state.use24h, state.showSeconds);
    const columns = digits.length;
    const pitch = 30;
    const startX = Math.round((256 - (columns * 18 + (columns - 1) * (pitch - 18))) / 2);
    const top = 62;
    breadcrumb(gfx, `Binary Clock / ${state.frozen ? "FROZEN" : "LIVE"}`);
    fill(gfx, 4, 28, 248, 24, C.black);
    text(gfx, label, 128, 45, "active", C.white, "center");
    digits.forEach((digit, col) => {
      const x = startX + col * pitch;
      for (let bit = 0; bit < 4; bit += 1) {
        const value = 8 >> bit;
        const on = (digit & value) !== 0;
        const y = top + bit * 12;
        if (on) fill(gfx, x, y, 18, 9, C.black);
        else {
          fill(gfx, x, y, 18, 9, C.white);
          stroke(gfx, x, y, 18, 9, C.ink);
        }
      }
      text(gfx, labels[col] ?? "?", x + 9, 120, "title", C.mid, "center");
    });
  },
});
