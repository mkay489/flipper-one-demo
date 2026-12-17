import type {
  CustomAppId,
  CustomState,
  DemoState,
  Modal,
} from "../types";
import {
  C,
  PANEL_H,
  PANEL_W,
  g,
  text,
} from "../lab/kit";
import type { CustomAppContext, CustomDrawContext, CustomKey } from "./index";
import { customApp } from "./registry";
import type { RegisteredCustomApp } from "./registry";

export { isCustomApp } from "./registry";

const reportedErrors = new Map<string, string>();

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message || error.name;
  return String(error);
}

function report(app: RegisteredCustomApp, phase: string, error: unknown): void {
  const message = messageOf(error);
  const key = `${app.id}:${phase}`;
  if (reportedErrors.get(key) === message) return;
  reportedErrors.set(key, message);
  console.error(`[apps/${app.folder}] ${phase} failed: ${message}`, error);
}

interface Effects {
  toast?: { text: string; ms: number };
  modal?: Modal;
}

interface Outcome {
  kind: "void" | "patch" | "error";
  patch?: CustomState;
  effects: Effects;
  message?: string;
}

function currentState(state: DemoState, app: RegisteredCustomApp): CustomState {
  return state.apps.custom[app.id] ?? app.createState();
}

function makeContext(
  current: CustomState,
  now: number,
  effects: Effects,
): CustomAppContext<CustomState> {
  return {
    state: current,
    now,
    toast(textValue, ms) {
      effects.toast = {
        text: String(textValue),
        ms: typeof ms === "number" && Number.isFinite(ms) && ms > 0 ? ms : 1400,
      };
    },
    modal(title, lines) {
      effects.modal = {
        title: String(title),
        lines: (Array.isArray(lines) ? lines : [lines]).map((line) => String(line)),
      };
    },
  };
}

function invoke(
  app: RegisteredCustomApp,
  phase: string,
  current: CustomState,
  now: number,
  run: (ctx: CustomAppContext<CustomState>) => unknown,
): Outcome {
  const effects: Effects = {};
  const ctx = makeContext(current, now, effects);
  try {
    const result = run(ctx);
    if (result === undefined || result === null) return { kind: "void", effects };
    if (typeof result !== "object" || Array.isArray(result)) {
      throw new Error(`${phase} must return an object of state changes or nothing.`);
    }
    return { kind: "patch", patch: result as CustomState, effects };
  } catch (error) {
    report(app, phase, error);
    return { kind: "error", effects, message: messageOf(error) };
  }
}

function applyOutcome(
  state: DemoState,
  app: RegisteredCustomApp,
  current: CustomState,
  outcome: Outcome,
  now: number,
): DemoState | null {
  if (outcome.kind === "error") {
    return {
      ...state,
      toast: {
        text: `App error: ${outcome.message ?? "unknown error"}`,
        until: now + 2200,
      },
    };
  }

  const hasPatch = outcome.kind === "patch" && outcome.patch !== undefined;
  const hasEffects = !!(outcome.effects.toast || outcome.effects.modal);
  if (!hasPatch && !hasEffects) return null;

  let next = state;
  if (hasPatch) {
    next = {
      ...state,
      apps: {
        ...state.apps,
        custom: {
          ...state.apps.custom,
          [app.id]: { ...current, ...outcome.patch },
        },
      },
    };
  }
  if (outcome.effects.toast) {
    next = {
      ...next,
      toast: {
        text: outcome.effects.toast.text,
        until: now + outcome.effects.toast.ms,
      },
    };
  }
  if (outcome.effects.modal) {
    next = { ...next, modal: outcome.effects.modal };
  }
  return next;
}

export function customSoftLabels(app: CustomAppId): string[] {
  return [...(customApp(app)?.softKeys ?? ["Close", "", "Power", "", ""])];
}

export function customOnOpen(state: DemoState, app: CustomAppId, now: number): DemoState {
  const entry = customApp(app);
  if (!entry?.onOpen) return state;
  const current = currentState(state, entry);
  const outcome = invoke(entry, "onOpen", current, now, (ctx) => entry.onOpen?.(ctx));
  return applyOutcome(state, entry, current, outcome, now) ?? state;
}

export function customOnKey(
  state: DemoState,
  app: CustomAppId,
  key: CustomKey,
  now: number,
): DemoState | null {
  const entry = customApp(app);
  if (!entry?.onKey) return null;
  const current = currentState(state, entry);
  const outcome = invoke(entry, "onKey", current, now, (ctx) => entry.onKey?.(ctx, key));
  return applyOutcome(state, entry, current, outcome, now);
}

export function customOnBack(state: DemoState, app: CustomAppId, now: number): DemoState | null {
  const entry = customApp(app);
  if (!entry?.onBack) return null;
  const current = currentState(state, entry);
  const outcome = invoke(entry, "onBack", current, now, (ctx) => entry.onBack?.(ctx));
  // An error stays inside the app so the message is readable.
  if (outcome.kind === "error") {
    return applyOutcome(state, entry, current, outcome, now) ?? state;
  }
  // Returning nothing lets BACK leave the app.
  if (outcome.kind === "void") return null;
  return applyOutcome(state, entry, current, outcome, now);
}

export function customOnTick(state: DemoState, app: CustomAppId, now: number): DemoState | null {
  const entry = customApp(app);
  if (!entry?.onTick) return null;
  const current = currentState(state, entry);
  const outcome = invoke(entry, "onTick", current, now, (ctx) => entry.onTick?.(ctx));
  // Tick errors are logged once and never spam toasts ten times a second.
  if (outcome.kind === "error") return null;
  return applyOutcome(state, entry, current, outcome, now);
}

function wrapLine(value: string, width: number): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if (`${line} ${word}`.length <= width) line = `${line} ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawErrorPanel(
  gfx: CanvasRenderingContext2D,
  folder: string,
  message: string,
): void {
  const lines = wrapLine(message, 30);
  const shown = lines.length > 3 ? [...lines.slice(0, 2), `${lines[2]}..`] : lines;
  if (shown.length === 0) shown.push("unknown error");
  text(gfx, "APP ERROR", 128, 38, "active", C.ink, "center", 236);
  shown.forEach((line, index) => {
    text(gfx, line, 128, 58 + index * 14, "title", C.ink, "center", 236);
  });
  text(gfx, `apps/${folder}/app.ts`, 128, 114, "title", C.mid, "center", 236);
}

export function drawCustomApp(
  ctx: CanvasRenderingContext2D,
  state: DemoState,
  app: CustomAppId,
  now: number,
): void {
  const entry = customApp(app);
  if (!entry) return;
  const current = currentState(state, entry);
  try {
    // Keep app drawing inside the content area and isolate canvas state so a
    // custom app cannot break the status bar, soft keys or later frames.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 14, PANEL_W, 130 - 14);
    ctx.clip();
    const drawCtx: CustomDrawContext<CustomState> = {
      state: current,
      now,
      width: PANEL_W,
      height: PANEL_H,
      appId: app,
    };
    entry.draw(ctx, drawCtx);
  } catch (error) {
    report(entry, "draw", error);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = g(C.white);
    ctx.fillRect(0, 14, PANEL_W, 130 - 14);
    drawErrorPanel(ctx, entry.folder, messageOf(error));
    ctx.restore();
    return;
  }
  ctx.restore();
}
