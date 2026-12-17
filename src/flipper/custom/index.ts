import type { CustomState } from "../types";

/**
 * Public SDK for apps that live in the repository's `/apps` folder.
 * App files import from `../../src/flipper/custom` and default-export the
 * result of `defineApp(...)`.
 */
export * from "../lab/kit";

export type CustomKey = "up" | "down" | "left" | "right" | "ok" | "view" | "edit" | "run";

export interface CustomAppContext<S extends object = CustomState> {
  /** Current local state of the app. Treat it as read-only. */
  state: S;
  /** Current time in milliseconds. */
  now: number;
  /** Show a short message at the bottom of the panel. */
  toast: (text: string, ms?: number) => void;
  /** Open the system dialog. Any key closes it. */
  modal: (title: string, lines: string[]) => void;
}

export interface CustomDrawContext<S extends object = CustomState> {
  state: S;
  now: number;
  width: number;
  height: number;
  appId: string;
}

/**
 * A custom app. Handlers return a partial state object to change state, or
 * `undefined` to keep it unchanged. `onBack` must return an object to stay in
 * the app; returning `undefined` lets BACK leave the app.
 */
export interface CustomAppDefinition<S extends object = CustomState> {
  name?: string;
  description?: string;
  status?: string;
  runtime?: string;
  icon?: string;
  softKeys?: readonly string[];
  initialState?: S | (() => S);
  onOpen?: (ctx: CustomAppContext<S>) => Partial<S> | void;
  onKey?: (ctx: CustomAppContext<S>, key: CustomKey) => Partial<S> | void;
  onBack?: (ctx: CustomAppContext<S>) => Partial<S> | void;
  onTick?: (ctx: CustomAppContext<S>) => Partial<S> | void;
  draw: (gfx: CanvasRenderingContext2D, ctx: CustomDrawContext<S>) => void;
}

export function defineApp<S extends object = CustomState>(
  definition: CustomAppDefinition<S>,
): CustomAppDefinition<S> {
  return definition;
}
