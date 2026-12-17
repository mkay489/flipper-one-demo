import type { LabAppId, LabAppState } from "../types";
import { LAB_APP_IDS } from "./catalog";

export function createLabState(now: number): LabAppState {
  return {
    page: 0,
    cursor: 0,
    running: false,
    step: 0,
    startedAt: now,
    value: 50,
    value2: 0,
    mode: 0,
    text: "",
    lines: [],
    flags: [],
  };
}

export function createLabStates(now: number): Record<LabAppId, LabAppState> {
  const result = {} as Record<LabAppId, LabAppState>;
  for (const id of LAB_APP_IDS) result[id] = createLabState(now);
  return result;
}
