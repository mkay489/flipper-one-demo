import type {
  CustomAppId,
  CustomState,
} from "../types";
import type {
  CustomAppContext,
  CustomAppDefinition,
  CustomDrawContext,
  CustomKey,
} from "./index";

export type SoftKeyLabels = [string, string, string, string, string];

export interface CustomAppMeta {
  id: CustomAppId;
  name: string;
  description: string;
  icon: string;
  status: string;
  runtime: string;
}

type CustomHandler = (ctx: CustomAppContext<CustomState>) => Partial<CustomState> | void;
type CustomKeyHandler = (
  ctx: CustomAppContext<CustomState>,
  key: CustomKey,
) => Partial<CustomState> | void;
type CustomDrawHandler = (
  gfx: CanvasRenderingContext2D,
  ctx: CustomDrawContext<CustomState>,
) => void;

export interface RegisteredCustomApp {
  id: CustomAppId;
  folder: string;
  meta: CustomAppMeta;
  iconUrl?: string;
  softKeys: SoftKeyLabels;
  createState: () => CustomState;
  onOpen?: CustomHandler;
  onKey?: CustomKeyHandler;
  onBack?: CustomHandler;
  onTick?: CustomHandler;
  draw: CustomDrawHandler;
}

const DEFAULT_SOFT_KEYS: SoftKeyLabels = ["Close", "", "Power", "", ""];
const DEFAULT_ICON = "system_info.png";

// Vite imports every app folder at build time. Folders that start with "_" or
// "." are excluded, so apps/_template is only a copyable starter.
const APP_MODULES = import.meta.glob(
  ["/apps/*/app.ts", "!/apps/_*/app.ts", "!/apps/.*/app.ts"],
  { eager: true },
) as Record<string, { default?: unknown }>;

const ICON_MODULES = import.meta.glob(
  ["/apps/*/icon.png", "!/apps/_*/icon.png", "!/apps/.*/icon.png"],
  { eager: true, query: "?url", import: "default" },
) as Record<string, string>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function humanize(folder: string): string {
  return folder
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeSoftKeys(input: unknown): SoftKeyLabels {
  const labels = Array.isArray(input) ? input : [];
  const result = DEFAULT_SOFT_KEYS.map((fallback, index) =>
    typeof labels[index] === "string" ? labels[index] : fallback,
  );
  result[2] = "Power";
  return result as SoftKeyLabels;
}

function cloneRecord(value: Record<string, unknown>): CustomState {
  try {
    return structuredClone(value) as CustomState;
  } catch {
    return { ...value };
  }
}

function makeStateFactory(
  raw: Record<string, unknown>,
  folder: string,
): () => CustomState {
  const initial = raw.initialState;
  if (typeof initial === "function") {
    const factory = initial as () => unknown;
    return () => {
      try {
        const value = factory();
        return isRecord(value) ? cloneRecord(value) : {};
      } catch (error) {
        console.error(`[apps/${folder}] initialState() failed:`, error);
        return {};
      }
    };
  }
  if (isRecord(initial)) return () => cloneRecord(initial);
  if (initial !== undefined) {
    console.warn(`[apps/${folder}] initialState must be an object or a function; using {}.`);
  }
  return () => ({});
}

function handler<K extends keyof CustomAppDefinition>(
  raw: Record<string, unknown>,
  key: K,
  folder: string,
): CustomAppDefinition[K] | undefined {
  const value = raw[key];
  if (value === undefined) return undefined;
  if (typeof value !== "function") {
    console.warn(`[apps/${folder}] ${String(key)} must be a function; ignoring it.`);
    return undefined;
  }
  return value as CustomAppDefinition[K];
}

function register(folder: string, module: { default?: unknown }): RegisteredCustomApp | null {
  const raw = module.default;
  if (!isRecord(raw)) {
    console.warn(`[apps/${folder}/app.ts] Use "export default defineApp({...})". App skipped.`);
    return null;
  }
  if (typeof raw.draw !== "function") {
    console.warn(`[apps/${folder}/app.ts] Missing draw(gfx, ctx) function. App skipped.`);
    return null;
  }

  const id: CustomAppId = `custom:${folder}`;
  const iconUrl = ICON_MODULES[`/apps/${folder}/icon.png`];
  const icon = iconUrl ? id : nonEmptyString(raw.icon) ?? DEFAULT_ICON;
  const meta: CustomAppMeta = {
    id,
    name: nonEmptyString(raw.name) ?? humanize(folder),
    description:
      nonEmptyString(raw.description) ?? `Custom app from /apps/${folder}.`,
    icon,
    status: nonEmptyString(raw.status) ?? "custom",
    runtime: nonEmptyString(raw.runtime) ?? `Custom · /apps/${folder}`,
  };

  const onOpen = handler(raw, "onOpen", folder) as CustomHandler | undefined;
  const onKey = handler(raw, "onKey", folder) as CustomKeyHandler | undefined;
  const onBack = handler(raw, "onBack", folder) as CustomHandler | undefined;
  const onTick = handler(raw, "onTick", folder) as CustomHandler | undefined;

  return {
    id,
    folder,
    meta,
    iconUrl,
    softKeys: normalizeSoftKeys(raw.softKeys),
    createState: makeStateFactory(raw, folder),
    onOpen,
    onKey,
    onBack,
    onTick,
    draw: raw.draw as unknown as CustomDrawHandler,
  };
}

const FOLDER_RE = /^\/apps\/([^/]+)\/app\.ts$/;

function discoverApps(): RegisteredCustomApp[] {
  const apps: RegisteredCustomApp[] = [];
  for (const [path, module] of Object.entries(APP_MODULES)) {
    const match = FOLDER_RE.exec(path);
    if (!match) continue;
    const folder = match[1];
    if (folder.startsWith("_") || folder.startsWith(".")) continue;
    const app = register(folder, module);
    if (app) apps.push(app);
  }
  return apps.sort((a, b) => a.folder.localeCompare(b.folder));
}

export const CUSTOM_APPS: RegisteredCustomApp[] = discoverApps();

export const CUSTOM_APP_META: CustomAppMeta[] = CUSTOM_APPS.map((app) => app.meta);

export const CUSTOM_ICON_URLS: Record<string, string> = Object.fromEntries(
  CUSTOM_APPS.filter((app) => app.iconUrl).map((app) => [app.id, app.iconUrl as string]),
);

const BY_ID = new Map<string, RegisteredCustomApp>(CUSTOM_APPS.map((app) => [app.id, app]));

export function isCustomApp(app: string): app is CustomAppId {
  return BY_ID.has(app);
}

export function customApp(app: string): RegisteredCustomApp | undefined {
  return BY_ID.get(app);
}

export function createCustomState(app: CustomAppId): CustomState {
  return BY_ID.get(app)?.createState() ?? {};
}

export function createCustomStates(): Record<string, CustomState> {
  const states: Record<string, CustomState> = {};
  for (const app of CUSTOM_APPS) states[app.id] = app.createState();
  return states;
}
