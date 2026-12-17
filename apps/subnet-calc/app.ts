import { C, breadcrumb, clamp, defineApp, fill, text } from "../../src/flipper/custom";

interface State {
  prefix: number;
  host: number;
  page: number;
}

const BASE = 0xc0a80a00;

function ip(value: number): string {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join(".");
}

function bits(value: number): string {
  return [24, 16, 8, 0]
    .map((shift) => ((value >>> shift) & 255).toString(2).padStart(8, "0"))
    .join(".");
}

function subnet(prefix: number) {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (BASE & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const size = 2 ** (32 - prefix);
  const usable = Math.max(0, size - 2);
  return { mask, wildcard, network, broadcast, usable };
}

export default defineApp<State>({
  name: "Subnet Calculator",
  description: "CIDR demo for 192.168.10.0/16-30 with mask, range and binary view.",
  status: "net",
  runtime: "TypeScript · apps/subnet-calc",
  icon: "lab-wifi.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Page"],
  initialState: { prefix: 24, host: 10, page: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "left" || key === "right") {
      const prefix = clamp(state.prefix + (key === "right" ? 1 : -1), 16, 30);
      const usable = subnet(prefix).usable;
      const host = clamp(state.host, 1, Math.max(1, usable));
      toast(`/${prefix} · ${usable} hosts`);
      return { prefix, host };
    }
    if (key === "up" || key === "down") {
      const usable = subnet(state.prefix).usable;
      const host = clamp(state.host + (key === "down" ? 1 : -1), 1, Math.max(1, usable));
      return { host };
    }
    if (key === "ok" || key === "run") {
      toast(state.page === 0 ? "Binary view" : "Summary view");
      return { page: state.page === 0 ? 1 : 0 };
    }
    if (key === "edit") {
      toast("Reset to /24 and .10");
      return { prefix: 24, host: 10, page: 0 };
    }
    if (key === "view") {
      modal("Subnet Calculator", [
        "Base: 192.168.10.0 (mock network)",
        "L/R: prefix /16../30",
        "UP/DN: sample host offset",
        "OK/RUN: summary or binary page",
        "CIDR math demo only, no real network.",
      ]);
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const s = subnet(state.prefix);
    const hostOffset = clamp(state.host, 1, Math.max(1, s.usable));
    const hostIp = ip((s.network + hostOffset) >>> 0);
    breadcrumb(gfx, `Subnet Calc / ${ip(s.network)}/${state.prefix}`);
    fill(gfx, 4, 28, 248, 24, C.black);
    text(gfx, `192.168.10.0/${state.prefix}`, 10, 45, "row", C.white);
    text(gfx, state.page === 0 ? "SUMMARY" : "BINARY", 246, 45, "row", C.mid, "right");
    if (state.page === 0) {
      const rows = [
        { label: "Mask", value: ip(s.mask) },
        { label: "Range", value: `${ip(s.network)} - ${ip(s.broadcast)}` },
        { label: "Usable", value: `${s.usable} hosts` },
        { label: "Sample", value: hostIp },
      ];
      rows.forEach((row, index) => {
        const y = 72 + index * 17;
        text(gfx, row.label, 8, y, "row", C.mid);
        text(gfx, row.value, 248, y, "row", C.ink, "right", 180);
      });
    } else {
      text(gfx, `NET  ${bits(s.network).slice(0, 17)}`, 8, 69, "row", C.ink);
      text(gfx, `     ${bits(s.network).slice(18)}`, 8, 82, "row", C.ink);
      text(gfx, `MASK ${bits(s.mask).slice(0, 17)}`, 8, 97, "row", C.mid);
      text(gfx, `     ${bits(s.mask).slice(18)}`, 8, 110, "row", C.mid);
      text(gfx, `Wildcard ${ip(s.wildcard)} · Sample ${hostIp}`, 8, 125, "row", C.dim, "left", 240);
    }
  },
});
