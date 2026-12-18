import { C, breadcrumb, defineApp, gauge, menu, rule, selectedFrame, text } from "../../src/flipper/custom";

const WATER_BASE = [
  { label: "Temperature", value: "25.4 C", fraction: 0.51, status: "OK" },
  { label: "pH level", value: "7.2", fraction: 0.62, status: "OK" },
  { label: "Nitrate", value: "12 ppm", fraction: 0.3, status: "Watch" },
  { label: "Oxygen", value: "7.8 mg/L", fraction: 0.78, status: "OK" },
];

const EQUIPMENT = ["Filter pump", "Heater 25 C", "Grow light", "Auto top-up"];
const DEFAULT_EQUIPMENT = [true, true, true, false];

interface State {
  page: number;
  cursor: number;
  equipment: boolean[];
}

export default defineApp<State>({
  name: "Aquarium Monitor",
  description: "Simulated reef tank dashboard: water readings and on/off equipment controls.",
  status: "mock",
  runtime: "TypeScript · apps/aquarium-monitor",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Toggle"],
  initialState: { page: 0, cursor: 0, equipment: [...DEFAULT_EQUIPMENT] },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Aquarium Monitor", ["Simulated tank telemetry only.", "L/R: Water / Equipment page", "UP/DOWN: choose row", "OK/RUN: toggle equipment", "EDIT: reset tank"]);
      return;
    }
    if (key === "left" || key === "right") {
      const page = (state.page + (key === "right" ? 1 : -1) + 2) % 2;
      toast(page === 0 ? "Water readings" : "Equipment");
      return { page, cursor: 0 };
    }
    if (key === "up" || key === "down") return { cursor: (state.cursor + (key === "up" ? 3 : 1)) % 4 };
    if (key === "run" || key === "ok") {
      if (state.page === 0) {
        const metric = WATER_BASE[state.cursor];
        toast(`${metric.label}: ${metric.value}`);
        return;
      }
      const equipment = state.equipment.map((value, i) => (i === state.cursor ? !value : value));
      toast(`${EQUIPMENT[state.cursor]} ${equipment[state.cursor] ? "On" : "Off"}`);
      return { equipment };
    }
    if (key === "edit") {
      toast("Tank controls reset");
      return { page: 0, cursor: 0, equipment: [...DEFAULT_EQUIPMENT] };
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Aquarium Monitor / simulated tank");
    text(gfx, "Reef tank 90 L", 6, 43, "active", C.ink);
    text(gfx, state.page === 0 ? "Water 1/2" : "Equipment 2/2", 250, 43, "row", C.mid, "right");
    rule(gfx, 4, 252, 47, C.divider);

    if (state.page === 0) {
      const heaterOn = state.equipment[1];
      WATER_BASE.forEach((base, i) => {
        const rowY = 61 + i * 16;
        const live = i === 0 && !heaterOn ? { ...base, value: "23.6 C", fraction: 0.42, status: "LOW" } : base;
        if (i === state.cursor) selectedFrame(gfx, 4, rowY - 13, 244, 16);
        text(gfx, live.label, 9, rowY, i === state.cursor ? "active" : "row", C.ink, "left", 100);
        text(gfx, live.value, 168, rowY, "row", C.ink, "right");
        text(gfx, live.status, 248, rowY, "row", live.status === "OK" ? C.mid : C.ink, "right");
        gauge(gfx, 182, rowY - 7, 16, 6, live.fraction);
      });
      const metric = state.cursor === 0 && !heaterOn ? { ...WATER_BASE[0], value: "23.6 C", fraction: 0.42, status: "LOW" } : WATER_BASE[state.cursor];
      text(gfx, `${metric.label}: ${metric.value} / ${metric.status} / mock probe`, 6, 125, "row", C.mid, "left", 244);
    } else {
      const rows = EQUIPMENT.map((label, i) => ({ label, status: state.equipment[i] ? "On" : "Off" }));
      menu(gfx, rows, state.cursor, { top: 51, rowHeight: 18, visible: 4 });
    }
  },
});
