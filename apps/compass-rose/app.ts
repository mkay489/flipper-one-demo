import { C, breadcrumb, defineApp, fill, g, gauge, text } from "../../src/flipper/custom";

const CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

function norm(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

interface State {
  heading: number;
  spinning: boolean;
  tickAt: number;
}

export default defineApp<State>({
  name: "Compass Rose",
  description: "Simulated compass with a rotating needle, waypoints and auto-spin mode.",
  status: "mock",
  runtime: "TypeScript · apps/compass-rose",
  icon: "lab-radiodet.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Spin"],
  initialState: { heading: 24, spinning: false, tickAt: 0 },

  onTick({ state, now }) {
    if (!state.spinning) return;
    const gone = now - state.tickAt;
    if (gone < 70) return;
    const steps = Math.floor(gone / 70);
    return { heading: norm(state.heading + steps * 4), tickAt: now - (gone % 70) };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Compass Rose", ["Mock magnetometer, no sensor access.", "L/R: turn by 5 degrees", "UP/DOWN: turn by 45 degrees", "OK/RUN: toggle auto-spin", "EDIT: reset to north"]);
      return;
    }
    if (key === "run" || key === "ok") {
      const spinning = !state.spinning;
      toast(spinning ? "Auto-spin on" : `Heading ${Math.round(state.heading)} deg`);
      return { spinning, tickAt: now };
    }
    if (key === "edit") {
      toast("Heading 000");
      return { heading: 0, spinning: false, tickAt: now };
    }
    const delta = key === "left" ? -5 : key === "right" ? 5 : key === "up" ? 45 : key === "down" ? -45 : 0;
    if (delta !== 0) return { heading: norm(state.heading + delta), spinning: false };
    return;
  },

  draw(gfx, { state, now }) {
    breadcrumb(gfx, "Compass Rose / simulated heading");
    const cx = 62;
    const cy = 77;
    const r = 37;
    const line = (x1: number, y1: number, x2: number, y2: number, width: number, color: number) => {
      gfx.strokeStyle = g(color);
      gfx.lineWidth = width;
      gfx.beginPath();
      gfx.moveTo(Math.round(x1), Math.round(y1));
      gfx.lineTo(Math.round(x2), Math.round(y2));
      gfx.stroke();
    };

    gfx.strokeStyle = g(C.ink);
    gfx.lineWidth = 2;
    gfx.beginPath();
    gfx.arc(cx, cy, r, 0, Math.PI * 2);
    gfx.stroke();
    for (let i = 0; i < 24; i += 1) {
      const angle = (i * 15 * Math.PI) / 180;
      const inner = i % 6 === 0 ? r - 8 : r - 4;
      line(cx + Math.sin(angle) * inner, cy - Math.cos(angle) * inner, cx + Math.sin(angle) * r, cy - Math.cos(angle) * r, 1, i % 6 === 0 ? C.ink : C.dim);
    }
    text(gfx, "N", cx, cy - r - 4, "row", C.ink, "center");
    text(gfx, "E", cx + r + 6, cy + 3, "row", C.mid, "center");
    text(gfx, "S", cx, cy + r + 10, "row", C.mid, "center");
    text(gfx, "W", cx - r - 6, cy + 3, "row", C.mid, "center");

    const pulse = state.spinning ? Math.sin(now / 110) * 1.5 : 0;
    const angle = (state.heading * Math.PI) / 180;
    const tipX = cx + Math.sin(angle) * (r - 9 + pulse);
    const tipY = cy - Math.cos(angle) * (r - 9 + pulse);
    const tailX = cx - Math.sin(angle) * 15;
    const tailY = cy + Math.cos(angle) * 15;
    line(tailX, tailY, tipX, tipY, 3, C.ink);
    fill(gfx, Math.round(tipX) - 3, Math.round(tipY) - 3, 6, 6, C.ink);
    fill(gfx, cx - 3, cy - 3, 6, 6, C.white);

    text(gfx, `${String(Math.round(state.heading)).padStart(3, "0")} deg`, 112, 50, "active", C.ink);
    text(gfx, `Facing ${CARDINALS[Math.round(state.heading / 45) % 8]}`, 112, 65, "row", C.ink);
    text(gfx, "Mock magnetometer", 112, 81, "row", C.mid);
    text(gfx, "No sensor access", 112, 93, "row", C.mid);
    gauge(gfx, 112, 100, 134, 7, state.heading / 360);
    text(gfx, "L/R 5   UP/DN 45   OK spin", 250, 126, "row", C.dim, "right", 150);
  },
});
