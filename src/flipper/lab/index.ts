import type { AppId, DemoState, LabAppId } from "../types";
import type { LabModule } from "./contract";
import { computeModule } from "./compute";
import { modulesModule } from "./modules";
import { networkModule } from "./network";
import { systemModule } from "./system";

const MODULES: LabModule[] = [networkModule, systemModule, computeModule, modulesModule];
const BY_ID = new Map<LabAppId, LabModule>();
for (const module of MODULES) {
  for (const id of module.ids) BY_ID.set(id, module);
}

export function isLabApp(app: AppId): app is LabAppId {
  return BY_ID.has(app as LabAppId);
}

export function labModule(app: LabAppId): LabModule | undefined {
  return BY_ID.get(app);
}

export function labSoftLabels(state: DemoState, app: LabAppId, now: number): string[] {
  const module = BY_ID.get(app);
  return module ? module.soft(state, app, now) : ["Close", "", "Power", "", ""];
}

export function labOpen(state: DemoState, app: LabAppId, now: number): DemoState {
  const module = BY_ID.get(app);
  return module?.onOpen ? module.onOpen(state, app, now) : state;
}

export function labOnSoft(state: DemoState, app: LabAppId, slot: number, now: number): DemoState | null {
  return BY_ID.get(app)?.onSoft?.(state, app, slot, now) ?? null;
}

export function labOnPrimary(state: DemoState, app: LabAppId, now: number): DemoState | null {
  return BY_ID.get(app)?.onPrimary?.(state, app, now) ?? null;
}

export function labOnAdjust(state: DemoState, app: LabAppId, dir: -1 | 1, now: number): DemoState | null {
  return BY_ID.get(app)?.onAdjust?.(state, app, dir, now) ?? null;
}

export function labOnVertical(state: DemoState, app: LabAppId, delta: -1 | 1, now: number): DemoState | null {
  return BY_ID.get(app)?.onVertical?.(state, app, delta, now) ?? null;
}

export function labOnBack(state: DemoState, app: LabAppId, now: number): DemoState | null {
  return BY_ID.get(app)?.onBack?.(state, app, now) ?? null;
}

export function labOnTick(state: DemoState, app: LabAppId, now: number): DemoState | null {
  return BY_ID.get(app)?.onTick?.(state, app, now) ?? null;
}

export function drawLabApp(ctx: CanvasRenderingContext2D, state: DemoState, app: LabAppId, now: number): void {
  const module = BY_ID.get(app);
  if (module) {
    module.draw(ctx, state, app, now);
    return;
  }
  ctx.fillStyle = "rgb(0,0,0)";
  ctx.fillRect(4, 24, 248, 104);
  ctx.fillStyle = "rgb(255,255,255)";
  ctx.font = "16px monospace";
  ctx.fillText("App unavailable", 12, 46);
}

export function labAppIds(): LabAppId[] {
  return [...BY_ID.keys()];
}
