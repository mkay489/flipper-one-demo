import type { WifiAudit, WifiCamera, WifiNetwork } from "./data";

/**
 * Virtual Wi-Fi lab. The handheld Wi-Fi Scanner, WLAN Security and Wi-Fi Cam
 * Detector read only these access points. Nothing here touches the host's real
 * Wi-Fi adapter, so an empty lab means the scanner finds nothing.
 */

export type LabSecurity = "OPEN" | "WPA2" | "WPA3";
export type LabBand = "2.4 GHz" | "5 GHz" | "6 GHz";

export interface LabAp extends WifiNetwork {
  id: string;
  security: LabSecurity;
  freq: LabBand;
  wps: boolean;
  camera: boolean;
}

export interface LabApInput {
  ssid: string;
  security: LabSecurity;
  channel: number;
  freq: LabBand;
  base: number;
  wps: boolean;
  camera: boolean;
}

export const LAB_BANDS: LabBand[] = ["2.4 GHz", "5 GHz", "6 GHz"];

export const LAB_CHANNELS: Record<LabBand, number[]> = {
  "2.4 GHz": [1, 6, 11],
  "5 GHz": [36, 40, 44, 48, 100],
  "6 GHz": [37],
};

const STORAGE_KEY = "flipper-one-demo.network-lab.v1";

const SEED_APS: LabAp[] = [
  {
    id: "ap-1",
    ssid: "Flipper One",
    security: "WPA3",
    channel: 36,
    freq: "5 GHz",
    base: 92,
    bssid: "A4:2B:8C:11:7E:20",
    wps: false,
    camera: false,
  },
  {
    id: "ap-2",
    ssid: "Handheld-Guest",
    security: "WPA2",
    channel: 6,
    freq: "2.4 GHz",
    base: 78,
    bssid: "A4:2B:8C:11:7E:21",
    wps: false,
    camera: false,
  },
  {
    id: "ap-3",
    ssid: "TowerNet 5G",
    security: "WPA3",
    channel: 100,
    freq: "5 GHz",
    base: 67,
    bssid: "F0:9F:C2:44:0A:91",
    wps: false,
    camera: false,
  },
  {
    id: "ap-4",
    ssid: "Home_2.4",
    security: "WPA2",
    channel: 1,
    freq: "2.4 GHz",
    base: 58,
    bssid: "E8:94:F6:32:1D:04",
    wps: true,
    camera: false,
  },
  {
    id: "ap-5",
    ssid: "Cafe_Free",
    security: "OPEN",
    channel: 11,
    freq: "2.4 GHz",
    base: 44,
    bssid: "3C:84:6A:9E:12:B7",
    wps: false,
    camera: false,
  },
  {
    id: "ap-6",
    ssid: "Neighbor-IoT",
    security: "WPA2",
    channel: 40,
    freq: "5 GHz",
    base: 33,
    bssid: "50:C7:BF:07:66:12",
    wps: true,
    camera: false,
  },
  {
    id: "ap-7",
    ssid: "Workshop-6E",
    security: "WPA3",
    channel: 37,
    freq: "6 GHz",
    base: 26,
    bssid: "D8:3A:DD:5A:90:3F",
    wps: false,
    camera: false,
  },
  {
    id: "ap-8",
    ssid: "FRONT-DOOR-CAM",
    security: "WPA2",
    channel: 6,
    freq: "2.4 GHz",
    base: 82,
    bssid: "84:F7:03:6A:2C:10",
    wps: false,
    camera: true,
  },
  {
    id: "ap-9",
    ssid: "BabyCam_2F",
    security: "WPA2",
    channel: 11,
    freq: "2.4 GHz",
    base: 71,
    bssid: "18:69:D8:4B:11:7A",
    wps: false,
    camera: true,
  },
];

function cloneSeed(): LabAp[] {
  return SEED_APS.map((ap) => ({ ...ap }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLabAp(value: unknown): value is LabAp {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.ssid === "string" &&
    (value.security === "OPEN" || value.security === "WPA2" || value.security === "WPA3") &&
    typeof value.channel === "number" &&
    (value.freq === "2.4 GHz" || value.freq === "5 GHz" || value.freq === "6 GHz") &&
    typeof value.base === "number" &&
    typeof value.bssid === "string" &&
    typeof value.wps === "boolean" &&
    typeof value.camera === "boolean"
  );
}

function loadAps(): LabAp[] {
  if (typeof localStorage === "undefined") return cloneSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isLabAp)) return parsed.map((ap) => ({ ...ap }));
  } catch {
    // Fall back to the demo lab when storage is blocked or corrupt.
  }
  return cloneSeed();
}

let aps: LabAp[] = loadAps();
let idCounter = 100;
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(aps));
  } catch {
    // The lab still works for this session when storage is unavailable.
  }
}

function commit(next: LabAp[]): void {
  aps = next;
  persist();
  for (const listener of listeners) listener();
}

export function subscribeLab(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLabAps(): LabAp[] {
  return aps;
}

function makeId(): string {
  idCounter += 1;
  return `ap-${Date.now().toString(36)}-${idCounter}`;
}

function makeBssid(): string {
  const octet = () => Math.floor(Math.random() * 256).toString(16).padStart(2, "0").toUpperCase();
  return `02:1A:${octet()}:${octet()}:${octet()}:${octet()}`;
}

export function addLabAp(input: LabApInput): LabAp {
  const ap: LabAp = {
    ...input,
    ssid: input.ssid.trim(),
    base: Math.max(12, Math.min(99, Math.round(input.base))),
    id: makeId(),
    bssid: makeBssid(),
  };
  commit([...aps, ap]);
  return ap;
}

export function updateLabAp(id: string, input: LabApInput): LabAp | null {
  let updated: LabAp | null = null;
  const next = aps.map((ap) => {
    if (ap.id !== id) return ap;
    updated = {
      ...ap,
      ...input,
      ssid: input.ssid.trim(),
      base: Math.max(12, Math.min(99, Math.round(input.base))),
    };
    return updated;
  });
  if (updated) commit(next);
  return updated;
}

export function removeLabAp(id: string): void {
  commit(aps.filter((ap) => ap.id !== id));
}

export function clearLab(): void {
  commit([]);
}

export function resetLab(): void {
  commit(cloneSeed());
}

/** The APs the handheld scanner can see. */
export function labWifiNetworks(): LabAp[] {
  return aps;
}

/** Signal percentage with a small deterministic drift per scan round. */
export function labSignal(ap: Pick<LabAp, "bssid" | "base">, scanRound: number): number {
  let hash = 0;
  for (let i = 0; i < ap.bssid.length; i += 1) {
    hash = (hash * 31 + ap.bssid.charCodeAt(i)) >>> 0;
  }
  const drift = ((scanRound * 17 + (hash % 97) * 9) % 9) - 4;
  return Math.max(12, Math.min(99, ap.base + drift));
}

export function signalDbm(signal: number): number {
  return Math.round(-30 - (100 - signal) * 0.65);
}

export function labWifiAudits(): WifiAudit[] {
  return aps.map((ap) => {
    let grade: string;
    let score: number;
    let issues: string[];
    let advice: string;
    let level: WifiAudit["level"];
    if (ap.security === "WPA3") {
      if (ap.wps) {
        grade = "B";
        score = 72;
        issues = ["WPS enabled", "WPA3 only"];
        advice = "Disable WPS.";
        level = "warn";
      } else {
        grade = "A";
        score = 94;
        issues = ["PMF required", "No WPS"];
        advice = "No action needed.";
        level = "ok";
      }
    } else if (ap.security === "WPA2") {
      if (ap.wps) {
        grade = "C";
        score = 58;
        issues = ["WPS enabled", "WPA2 only"];
        advice = "Disable WPS, move to WPA3.";
        level = "warn";
      } else {
        grade = "B";
        score = 78;
        issues = ["WPA2 only", "PMF optional"];
        advice = "Enable PMF and WPA3 transition.";
        level = "warn";
      }
    } else {
      grade = "F";
      score = 14;
      issues = ["No encryption"];
      advice = "Use a VPN; avoid sensitive traffic.";
      level = "risk";
    }
    return {
      ssid: ap.ssid,
      security: ap.security === "WPA3" ? "WPA3-SAE" : ap.security === "WPA2" ? "WPA2-PSK" : "OPEN",
      grade,
      score,
      channel: ap.channel,
      freq: ap.freq,
      bssid: ap.bssid,
      issues,
      advice,
      level,
    };
  });
}

const CAMERA_MODELS: Array<Pick<WifiCamera, "kind" | "vendor" | "model" | "reason" | "shortReason">> = [
  {
    kind: "Doorbell",
    vendor: "Espressif",
    model: "ESP32-CAM",
    reason: "Camera OUI + RTSP/ONVIF probe + constant uplink",
    shortReason: "OUI + RTSP probe",
  },
  {
    kind: "Baby monitor",
    vendor: "Tuya Smart",
    model: "TY-WCAM01",
    reason: "Tuya camera OUI + P2P keepalive traffic",
    shortReason: "Tuya OUI + P2P",
  },
  {
    kind: "IP camera",
    vendor: "Hikvision",
    model: "DS-2CD2",
    reason: "ONVIF multicast + RTSP server banner",
    shortReason: "ONVIF + RTSP",
  },
  {
    kind: "PTZ camera",
    vendor: "Reolink",
    model: "RLC-820A",
    reason: "Camera OUI + RTSP port 554 open",
    shortReason: "Camera OUI + port 554",
  },
  {
    kind: "Dashcam",
    vendor: "70mai",
    model: "A800S",
    reason: "Dashcam AP name pattern + camera OUI",
    shortReason: "AP pattern + OUI",
  },
];

export function labWifiCameras(): WifiCamera[] {
  return aps
    .filter((ap) => ap.camera)
    .map((ap, index) => {
      const model = CAMERA_MODELS[index % CAMERA_MODELS.length];
      const signal = labSignal(ap, 0);
      const dbm = signalDbm(signal);
      return {
        name: ap.ssid,
        kind: model.kind,
        vendor: model.vendor,
        model: model.model,
        bssid: ap.bssid,
        channel: ap.channel,
        freq: ap.freq,
        dbm,
        distance: `~${Math.max(2, Math.round((100 - signal) / 5))} m`,
        confidence: Math.max(60, Math.min(98, 70 + Math.round((signal - 20) * 0.35))),
        reason: model.reason,
        shortReason: model.shortReason,
      };
    });
}
