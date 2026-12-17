import type { DemoState, LabAppId, LabAppState, Modal } from "../types";
import { withToast } from "../toast";

/**
 * Contract implemented by every lab-app module.
 *
 * A module owns one or more `LabAppId`s and receives the whole `DemoState`.
 * Every handler returns a new state or `null` when it does not handle the
 * input, so the engine can fall back to its default behaviour.
 */
export interface LabModule {
  ids: LabAppId[];
  /** Five soft-key labels, left to right (ESC, VIEW, POWER, EDIT, RUN). */
  soft: (state: DemoState, app: LabAppId, now: number) => string[];
  /** Called once when the app is opened. */
  onOpen?: (state: DemoState, app: LabAppId, now: number) => DemoState;
  onSoft?: (state: DemoState, app: LabAppId, slot: number, now: number) => DemoState | null;
  onPrimary?: (state: DemoState, app: LabAppId, now: number) => DemoState | null;
  onAdjust?: (state: DemoState, app: LabAppId, dir: -1 | 1, now: number) => DemoState | null;
  onVertical?: (state: DemoState, app: LabAppId, delta: -1 | 1, now: number) => DemoState | null;
  /** Return `state` to consume BACK inside the app, or `null` to leave the app. */
  onBack?: (state: DemoState, app: LabAppId, now: number) => DemoState | null;
  /** Called for every tick while the app route is open. Return `state` when unchanged. */
  onTick?: (state: DemoState, app: LabAppId, now: number) => DemoState | null;
  draw: (ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number) => void;
}

export function labState(state: DemoState, app: LabAppId): LabAppState {
  return state.apps.lab[app];
}

export function patchLab(state: DemoState, app: LabAppId, patch: Partial<LabAppState>): DemoState {
  return {
    ...state,
    apps: {
      ...state.apps,
      lab: {
        ...state.apps.lab,
        [app]: { ...state.apps.lab[app], ...patch },
      },
    },
  };
}

export function labToast(state: DemoState, text: string, now: number, ms = 1200): DemoState {
  return withToast(state, text, now, ms);
}

export function labModal(state: DemoState, title: string, lines: string[]): DemoState {
  const modal: Modal = { title, lines };
  return { ...state, modal };
}
