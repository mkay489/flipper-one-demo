import type { DemoState, PowerMeterState, RouterHudState } from "./types";
import { labModal, labToast } from "./lab/contract";
import {
  C,
  clamp,
  fit,
  frameChamfer,
  g,
  gauge,
  menu,
  rule,
  sparkline,
  text,
} from "./lab/kit";

export type BuiltinScreen = "power-meter" | "router";

/**
 * Built-in Handheld OS screens that are neither catalog apps nor lab apps:
 * the whole-system Power Meter and the Router profile dashboard.
 */
export interface BuiltinModule {
  screens: BuiltinScreen[];
  soft: (state: DemoState, screen: BuiltinScreen, now: number) => string[];
  onOpen?: (state: DemoState, screen: BuiltinScreen, now: number) => DemoState;
  onSoft?: (state: DemoState, screen: BuiltinScreen, slot: number, now: number) => DemoState | null;
  onPrimary?: (state: DemoState, screen: BuiltinScreen, now: number) => DemoState | null;
  onAdjust?: (state: DemoState, screen: BuiltinScreen, dir: -1 | 1, now: number) => DemoState | null;
  onVertical?: (state: DemoState, screen: BuiltinScreen, delta: -1 | 1, now: number) => DemoState | null;
  onBack?: (state: DemoState, screen: BuiltinScreen, now: number) => DemoState | null;
  onTick?: (state: DemoState, screen: BuiltinScreen, now: number) => DemoState | null;
  draw: (ctx: CanvasRenderingContext2D, state: DemoState, screen: BuiltinScreen, now: number) => void;
}

// ---------------------------------------------------------------------------
// Power Meter
// ---------------------------------------------------------------------------

interface PowerScenario {
  name: string;
  watts: number;
  hours: number;
  note: string;
}

const SCENARIOS: PowerScenario[] = [
  { name: "Idle", watts: 0.96, hours: 24.0, note: "Linux idle · radios on · LCD lit" },
  { name: "Desktop", watts: 4.9, hours: 4.9, note: "KDE + Chromium · USB-C DP Alt" },
  { name: "Router", watts: 4.5, hours: 5.3, note: "ETH0 WAN · Wi-Fi 6 AP · NAT" },
  { name: "5G", watts: 6.2, hours: 3.9, note: "RM520N-GL active · band n78" },
  { name: "SDR", watts: 5.4, hours: 4.4, note: "MT7921 BirriaSDR · RX 5.8 GHz" },
];

const PD_INPUT_W = 30;
const BATTERY_PCT = 0.87;

interface PowerReading {
  scenario: PowerScenario;
  total: number;
  input: number;
  chargeW: number;
  batteryW: number;
}

function readPower(state: DemoState, now: number): PowerReading {
  const pm = state.builtin.powerMeter;
  const scenario = SCENARIOS[clamp(pm.scenario, 0, SCENARIOS.length - 1)];
  const wobble = 0.04 * Math.sin(now / 900) + 0.02 * Math.sin(now / 410 + 1.3);
  const total = Math.max(0.1, scenario.watts + wobble);
  const input = pm.charger ? PD_INPUT_W + 0.08 * Math.sin(now / 700) : 0;
  const charging = pm.charger && input > total;
  const chargeW = charging ? input - total : 0;
  const batteryW = charging ? 0 : pm.charger ? Math.max(0, total - input) : total;
  return { scenario, total, input, chargeW, batteryW };
}

function patchPower(state: DemoState, patch: Partial<PowerMeterState>): DemoState {
  return {
    ...state,
    builtin: {
      ...state.builtin,
      powerMeter: { ...state.builtin.powerMeter, ...patch },
    },
  };
}

/** Seed the rolling 60 s history the first time the meter opens. */
function seedPowerHistory(state: DemoState, now: number): DemoState {
  const pm = state.builtin.powerMeter;
  if (pm.history.length > 0) return state;
  const history: number[] = [];
  for (let i = 59; i >= 0; i -= 1) history.push(readPower(state, now - i * 1000).total);
  return patchPower(state, { history, peak: Math.max(...history), lastSampleAt: now });
}

/** Record one real sample per second while the Power Meter screen is open. */
function tickPower(state: DemoState, now: number): DemoState | null {
  const pm = state.builtin.powerMeter;
  if (now - pm.lastSampleAt < 1000) return null;
  const reading = readPower(state, now);
  const history = [...pm.history, reading.total].slice(-60);
  return patchPower(state, {
    history,
    peak: Math.max(pm.peak, reading.total),
    lastSampleAt: now,
  });
}

function cycleScenario(state: DemoState, dir: -1 | 1, now: number): DemoState {
  const pm = state.builtin.powerMeter;
  const scenario = (pm.scenario + dir + SCENARIOS.length) % SCENARIOS.length;
  const next = SCENARIOS[scenario];
  return labToast(
    patchPower(state, { scenario, cursor: 0 }),
    `Load: ${next.name} · ${next.watts.toFixed(2)} W`,
    now,
    1000,
  );
}

function toggleCharger(state: DemoState, now: number): DemoState {
  const charger = !state.builtin.powerMeter.charger;
  return labToast(
    patchPower(state, { charger }),
    charger ? `USB-C1 PD connected · ${PD_INPUT_W} W` : "USB-C1 removed · on battery",
    now,
    1100,
  );
}

function cyclePowerPage(state: DemoState, dir: 1 | -1, now: number): DemoState {
  void now;
  const page = (state.builtin.powerMeter.page + dir + 4) % 4;
  return patchPower(state, { page, cursor: 0 });
}

function pageHeader(
  ctx: CanvasRenderingContext2D,
  label: string,
  page: number,
  total: number,
): void {
  text(ctx, label, 4, 24, "title", C.dim, "left", 200);
  text(ctx, `${page + 1}/${total}`, 250, 24, "title", C.mid, "right");
  rule(ctx, 4, 250, 27, C.divider);
}

function chipRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  label: string,
  value: string,
  valueColor: number = C.ink,
): void {
  text(ctx, fit(ctx, label, "row", 116), 8, y, "row", C.mid);
  text(ctx, fit(ctx, value, "title", 128), 248, y, "title", valueColor, "right");
}

function drawPowerOverview(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const pm = state.builtin.powerMeter;
  const r = readPower(state, now);
  pageHeader(ctx, "< Power > Power Meter", pm.page, 4);

  text(ctx, "SYSTEM DRAW", 8, 42, "title", C.mid);
  text(ctx, r.scenario.name.toUpperCase(), 248, 42, "row", C.ink, "right");

  text(ctx, `${r.total.toFixed(2)} W`, 8, 64, "active", C.ink);
  if (pm.charger) {
    text(ctx, `USB-C1 IN ${r.input.toFixed(1)} W`, 248, 56, "row", C.ink, "right");
    text(ctx, `Charge +${r.chargeW.toFixed(1)} W`, 248, 72, "row", C.ink, "right");
  } else {
    text(ctx, "ON BATTERY", 248, 56, "row", C.ink, "right");
    text(ctx, `Runtime ${r.scenario.hours.toFixed(1)} h`, 248, 72, "row", C.ink, "right");
  }

  text(ctx, "BATTERY 87%", 8, 84, "title", C.mid);
  text(ctx, "24 Wh", 144, 84, "title", C.dim, "right");
  gauge(ctx, 8, 88, 136, 8, BATTERY_PCT);

  rule(ctx, 8, 248, 103, C.rule);
  sparkline(ctx, 8, 106, 240, 14, now, 0.7);

  const footer = pm.charger
    ? `PD 15V 2.0A · 60W max · 38 C · health 98%`
    : `${r.scenario.note}`;
  text(ctx, fit(ctx, footer, "title", 240), 8, 126, "title", C.dim);
}

function drawPowerRails(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const pm = state.builtin.powerMeter;
  const r = readPower(state, now);
  pageHeader(ctx, "< Power > Rails", pm.page, 4);

  const rails = [
    { label: "CPU cluster", watts: r.total * 0.34, max: Math.max(r.total, r.input, 1) },
    { label: "GPU / NPU", watts: r.total * 0.12, max: Math.max(r.total, r.input, 1) },
    { label: "DDR5", watts: r.total * 0.1, max: Math.max(r.total, r.input, 1) },
    { label: "3V3 / 5V / PMIC", watts: r.total * 0.26, max: Math.max(r.total, r.input, 1) },
    { label: "VBUS IN (USB-C1)", watts: r.input, max: 60 },
    {
      label: "Battery",
      watts: pm.charger ? r.chargeW : r.batteryW,
      max: pm.charger ? PD_INPUT_W : 8,
    },
  ];

  rails.forEach((rail, index) => {
    const rowTop = 31 + index * 15;
    const isCharger = index === 4;
    const isBattery = index === 5;
    if (index > 0 && index % 2 === 0) rule(ctx, 8, 248, rowTop - 2, C.rule);
    text(ctx, fit(ctx, rail.label, "row", 110), 8, rowTop + 11, "row", C.ink);
    gauge(ctx, 124, rowTop + 3, 58, 8, rail.watts / rail.max);
    const value =
      index === 4 && !pm.charger
        ? "0.00 W"
        : isBattery && pm.charger
          ? `+${rail.watts.toFixed(2)} W`
          : isCharger
            ? `${rail.watts.toFixed(1)} W`
            : `${rail.watts.toFixed(2)} W`;
    text(
      ctx,
      value,
      248,
      rowTop + 11,
      "title",
      isCharger && !pm.charger ? C.dim : C.ink,
      "right",
    );
  });

  const footer = pm.charger
    ? "BQ25792 buck-boost · charging at 87%"
    : `Battery bus ${(r.batteryW / 8.42).toFixed(2)} A · 8.42 V`;
  text(ctx, fit(ctx, footer, "title", 240), 8, 127, "title", C.dim);
}

function drawPowerChips(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const pm = state.builtin.powerMeter;
  const r = readPower(state, now);
  pageHeader(ctx, "< Power > Chips", pm.page, 4);

  chipRow(ctx, 43, "Charger BQ25792", pm.charger ? "PD 30W in" : "no input");
  rule(ctx, 8, 248, 48, C.rule);
  chipRow(ctx, 61, "Gauge BQ28Z620", "87% · 98%");
  rule(ctx, 8, 248, 66, C.rule);
  chipRow(ctx, 79, "Current INA219", `${(r.batteryW / 8.42).toFixed(2)} A`);
  rule(ctx, 8, 248, 84, C.rule);
  chipRow(ctx, 97, "Battery 2S Li-ion", "24 Wh · 7.0 Ah");
  rule(ctx, 8, 248, 102, C.rule);
  chipRow(ctx, 115, "USB-C1 PD", pm.charger ? "15V 2.0A · 30W" : "open");

  text(
    ctx,
    fit(ctx, `Cells 3.90/3.91 V · 38 C · USB-PD 3.1`, "title", 240),
    8,
    127,
    "title",
    C.dim,
  );
}

function drawPowerGraph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  samples: number[],
): void {
  for (let i = 0; i <= 2; i += 1) rule(ctx, x, x + w, y + Math.round((h * i) / 2), C.rule);
  if (samples.length === 0) return;
  const min = Math.min(...samples);
  const max = Math.max(...samples);
  const span = Math.max(0.08, max - min);
  const low = min - span * 0.15;
  const range = span * 1.3;
  ctx.beginPath();
  samples.forEach((value, index) => {
    const u = samples.length === 1 ? 1 : index / (samples.length - 1);
    const norm = clamp((value - low) / range, 0, 1);
    const px = x + Math.round(u * w);
    const py = y + h - Math.round(norm * h);
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = g(C.black);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawPowerHistory(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const pm = state.builtin.powerMeter;
  const r = readPower(state, now);
  pageHeader(ctx, "< Power > History", pm.page, 4);

  const samples = pm.history.length > 0 ? pm.history : [r.total];
  const avg = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const peak = Math.max(pm.peak, ...samples);

  text(ctx, "60 s DRAW", 8, 43, "title", C.mid);
  text(ctx, `${r.total.toFixed(2)} W`, 248, 44, "active", C.ink, "right");
  drawPowerGraph(ctx, 8, 51, 240, 32, samples);

  text(ctx, "Average 60 s", 8, 99, "row", C.mid);
  text(ctx, `${avg.toFixed(2)} W`, 248, 99, "title", C.ink, "right");
  rule(ctx, 8, 248, 104, C.rule);
  text(ctx, "Peak hold", 8, 115, "row", C.mid);
  text(ctx, `${peak.toFixed(2)} W`, 248, 115, "title", C.ink, "right");
  rule(ctx, 8, 248, 119, C.rule);
  text(ctx, fit(ctx, `${r.scenario.name} · ${samples.length} samples · rolling 60 s`, "title", 240), 8, 127, "title", C.dim);
}

function drawPowerMeter(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const page = state.builtin.powerMeter.page;
  if (page === 0) drawPowerOverview(ctx, state, now);
  else if (page === 1) drawPowerRails(ctx, state, now);
  else if (page === 2) drawPowerChips(ctx, state, now);
  else drawPowerHistory(ctx, state, now);
}

// ---------------------------------------------------------------------------
// Router dashboard
// ---------------------------------------------------------------------------

interface Lease {
  name: string;
  ip: string;
  mac: string;
  link: string;
  band: string;
  signal: number;
  leaseTime: string;
  rxMb: number;
  txMb: number;
  vlan: string;
}

const CLIENTS: Lease[] = [
  { name: "thinkpad", ip: "192.168.10.21", mac: "02:00:27:aa:10:21", link: "Wi-Fi 6 · 5 GHz", band: "5 GHz", signal: 86, leaseTime: "23h 41m", rxMb: 48.2, txMb: 8.1, vlan: "LAN" },
  { name: "phone", ip: "192.168.10.22", mac: "02:00:27:aa:10:22", link: "Wi-Fi 6 · 5 GHz", band: "5 GHz", signal: 91, leaseTime: "11h 08m", rxMb: 21.4, txMb: 4.9, vlan: "LAN" },
  { name: "camera", ip: "192.168.10.23", mac: "02:00:27:aa:10:23", link: "Wi-Fi 4 · 2.4 GHz", band: "2.4 GHz", signal: 64, leaseTime: "47h 12m", rxMb: 1.8, txMb: 6.2, vlan: "IoT" },
  { name: "nas", ip: "192.168.10.24", mac: "02:00:27:aa:10:24", link: "ETH1 · 1 Gb/s", band: "ETH1", signal: 100, leaseTime: "static", rxMb: 132.0, txMb: 44.0, vlan: "LAN" },
  { name: "tv", ip: "192.168.10.25", mac: "02:00:27:aa:10:25", link: "Wi-Fi 6 · 5 GHz", band: "5 GHz", signal: 78, leaseTime: "05h 33m", rxMb: 9.7, txMb: 0.6, vlan: "LAN" },
  { name: "iot", ip: "192.168.10.26", mac: "02:00:27:aa:10:26", link: "Wi-Fi 4 · 2.4 GHz", band: "2.4 GHz", signal: 52, leaseTime: "19h 57m", rxMb: 0.1, txMb: 0.2, vlan: "IoT" },
];

function patchRouter(state: DemoState, patch: Partial<RouterHudState>): DemoState {
  return {
    ...state,
    builtin: {
      ...state.builtin,
      router: { ...state.builtin.router, ...patch },
    },
  };
}

function routerRowCount(page: number): number {
  if (page === 0) return 6;
  if (page === 1) return CLIENTS.length;
  if (page === 2) return 4;
  if (page === 3) return 6;
  return CLIENTS.length;
}

function clientModal(state: DemoState, index: number, now: number): DemoState {
  const i = clamp(index, 0, CLIENTS.length - 1);
  const c = CLIENTS[i];
  const drift = 1 + 0.06 * Math.sin(now / 1100 + i);
  const lease = state.builtin.router.leases[i] ? "static" : c.leaseTime;
  return labModal(state, c.name, [
    `IP: ${c.ip}`,
    `MAC: ${c.mac}`,
    `Link: ${c.link}`,
    `Signal: ${c.signal}% · ${lease}`,
    `RX ${(c.rxMb * drift).toFixed(1)} MB · TX ${(c.txMb * drift).toFixed(1)} MB`,
    `VLAN: ${c.vlan}`,
  ]);
}

function openClientModal(state: DemoState, now: number): DemoState {
  return clientModal(state, state.builtin.router.cursor, now);
}

function toggleRouterFailover(state: DemoState, now: number): DemoState {
  const failover = !state.builtin.router.failover;
  return labToast(
    patchRouter(state, { failover }),
    failover ? "Failover: automatic" : "Failover: manual WAN1",
    now,
    1000,
  );
}

function toggleRouterVpn(state: DemoState, now: number): DemoState {
  const vpnOn = !state.system.vpnOn;
  return labToast(
    { ...state, system: { ...state.system, vpnOn } },
    vpnOn ? "VPN on · WireGuard 10.7.0.2" : "VPN off · direct route",
    now,
    1150,
  );
}

function toggleRouterFirewall(state: DemoState, now: number): DemoState {
  const firewallOn = !state.system.firewallOn;
  return labToast(
    { ...state, system: { ...state.system, firewallOn } },
    firewallOn ? "Firewall on · default drop" : "Firewall off · rules bypassed",
    now,
    1150,
  );
}

function toggleRouterMode(state: DemoState, now: number): DemoState {
  const mode = state.system.mode === "NAT" ? "BRIDGE" : "NAT";
  return labToast(
    {
      ...state,
      system: { ...state.system, mode, nat: mode === "NAT" },
    },
    `Routing mode: ${mode}`,
    now,
    1100,
  );
}

const QOS_LABELS = ["Low", "Normal", "High"];

function cycleRouterQos(state: DemoState, now: number): DemoState {
  const r = state.builtin.router;
  const index = clamp(r.cursor, 0, CLIENTS.length - 1);
  const client = CLIENTS[index];
  const qos = CLIENTS.map((_, i) => clamp(r.qos[i] ?? 1, 0, 2));
  const priority = (qos[index] + 1) % 3;
  qos[index] = priority;
  return labToast(
    patchRouter(state, { qos }),
    `QoS: ${client.name} ${QOS_LABELS[priority]}`,
    now,
    1100,
  );
}

function toggleRouterLease(state: DemoState, now: number): DemoState {
  const r = state.builtin.router;
  const index = clamp(r.cursor, 0, CLIENTS.length - 1);
  const client = CLIENTS[index];
  const leases = CLIENTS.map((_, i) => (r.leases[i] ? 1 : 0));
  const reserved = leases[index] ? 0 : 1;
  leases[index] = reserved;
  return labToast(
    patchRouter(state, { leases }),
    `${client.name}: ${reserved ? "static lease reserved" : "dynamic lease"}`,
    now,
    1100,
  );
}

function routerContextToggle(state: DemoState, now: number): DemoState | null {
  const r = state.builtin.router;
  if (r.page === 0) return toggleRouterFailover(state, now);
  if (r.page === 1) return openClientModal(state, now);
  if (r.page === 2) return toggleRouterVpn(state, now);
  if (r.page === 3) return toggleRouterFirewall(state, now);
  if (r.page === 4) return cycleRouterQos(state, now);
  return toggleRouterLease(state, now);
}

function routerPrimary(state: DemoState, now: number): DemoState {
  const r = state.builtin.router;
  if (r.page === 0) {
    if (r.cursor === 0) {
      return labToast(state, "WAN1 ETH0 · 1 Gb/s full duplex", now, 1000);
    }
    if (r.cursor === 1) {
      const dataOn = !state.system.dataOn;
      return labToast(
        { ...state, system: { ...state.system, dataOn } },
        dataOn ? "WAN2 5G · n78 up" : "WAN2 5G · radio off",
        now,
        1100,
      );
    }
    if (r.cursor === 2) {
      const wifiOn = !state.system.wifiOn;
      return labToast(
        { ...state, system: { ...state.system, wifiOn } },
        wifiOn ? "WAN3 Wi-Fi · Lab Net" : "WAN3 Wi-Fi · off",
        now,
        1100,
      );
    }
    if (r.cursor === 3) return toggleRouterFailover(state, now);
    if (r.cursor === 4) return toggleRouterMode(state, now);
    return labToast(state, "LAN · Lab Net AP · ETH1 · USB-C", now, 1100);
  }
  if (r.page === 1) return openClientModal(state, now);
  if (r.page === 2) return toggleRouterVpn(state, now);
  if (r.page === 4) return cycleRouterQos(state, now);
  if (r.page === 5) return toggleRouterLease(state, now);
  if (r.cursor === 0) return toggleRouterFirewall(state, now);
  return labToast(state, "Rule derived from firewall policy", now, 1000);
}

function cycleRouterPage(state: DemoState, dir: 1 | -1): DemoState {
  const page = (state.builtin.router.page + dir + 6) % 6;
  return patchRouter(state, { page, cursor: 0 });
}

function drawRouterOverview(ctx: CanvasRenderingContext2D, state: DemoState): void {
  const r = state.builtin.router;
  pageHeader(ctx, "Router / Overview", r.page, 6);
  const rows = [
    { label: "WAN1 ETH0", status: "1G up" },
    { label: "WAN2 5G", status: state.system.dataOn ? "n78 up" : "down" },
    { label: "WAN3 Wi-Fi", status: state.system.wifiOn ? "Lab Net" : "off" },
    { label: "Failover", status: r.failover ? "Auto" : "Off" },
    { label: "Mode", status: state.system.mode },
    { label: "LAN / iperf3", status: "AP+ETH1" },
  ];
  menu(ctx, rows, r.cursor, { top: 30, rowHeight: 19 });
}

function drawRouterClients(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const r = state.builtin.router;
  pageHeader(ctx, "Router / Clients", r.page, 6);
  const drift = (index: number) => 1 + 0.06 * Math.sin(now / 1100 + index);
  const rows = CLIENTS.map((c, index) => ({
    label: c.name,
    status: `${c.signal}% ${(c.rxMb * drift(index)).toFixed(1)}M`,
  }));
  menu(ctx, rows, r.cursor, { top: 30, rowHeight: 19 });
}

function drawRouterVpn(ctx: CanvasRenderingContext2D, state: DemoState): void {
  const r = state.builtin.router;
  const vpnOn = state.system.vpnOn;
  pageHeader(ctx, "Router / VPN", r.page, 6);

  frameChamfer(
    ctx,
    4,
    31,
    248,
    27,
    { tl: 4, tr: 4, br: 4, bl: 4 },
    1,
    vpnOn ? C.black : C.white,
    C.black,
  );
  text(ctx, "WIREGUARD / LEAK-PROOF", 10, 43, "title", vpnOn ? C.white : C.ink);
  text(ctx, vpnOn ? "ACTIVE" : "OFF", 246, 43, "active", vpnOn ? C.white : C.ink, "right");
  text(
    ctx,
    vpnOn ? "10.7.0.2/32 · handshake 12 s" : "No tunnel · direct route",
    10,
    54,
    "row",
    vpnOn ? C.white : C.dim,
  );

  rule(ctx, 8, 248, 61, C.rule);
  chipRow(ctx, 72, "Protocol", "WireGuard");
  rule(ctx, 8, 248, 77, C.rule);
  chipRow(ctx, 88, "Endpoint", "vpn.labnet.example");
  rule(ctx, 8, 248, 93, C.rule);
  chipRow(ctx, 104, "DNS / IPv6", vpnOn ? "10.7.0.1 · v6 blocked" : "ISP DNS · v6 leaked", vpnOn ? C.ink : C.dim);
  rule(ctx, 8, 248, 109, C.rule);
  chipRow(ctx, 120, "Kill switch", vpnOn ? "On · 0.0.0.0/0" : "Standby");
}

function drawRouterFirewall(ctx: CanvasRenderingContext2D, state: DemoState): void {
  const r = state.builtin.router;
  pageHeader(ctx, "Router / Firewall", r.page, 6);
  const on = state.system.firewallOn;
  const rows = [
    { label: "Firewall", status: on ? "On" : "Off" },
    { label: "LAN -> WAN", status: on ? "Allow" : "Pass" },
    { label: "WAN -> LAN", status: on ? "Drop" : "Allow" },
    { label: "DNS redirect", status: on ? "10.7.0.1" : "Off" },
    { label: "Adblock / DoH", status: on ? "Block" : "Off" },
    { label: "Tor node", status: on ? "Optional" : "Bypassed" },
  ];
  menu(ctx, rows, r.cursor, { top: 30, rowHeight: 19 });
}

function drawRouterQos(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const r = state.builtin.router;
  pageHeader(ctx, "Router / QoS", r.page, 6);
  const drift = (index: number) => 1 + 0.06 * Math.sin(now / 1100 + index);
  const rows = CLIENTS.map((c, index) => {
    const priority = clamp(r.qos[index] ?? 1, 0, 2);
    return {
      label: c.name,
      status: `${QOS_LABELS[priority]} ${(c.rxMb * drift(index)).toFixed(0)}M`,
    };
  });
  menu(ctx, rows, r.cursor, { top: 30, rowHeight: 16 });
  text(ctx, fit(ctx, "Limit 200M down / 20M up · RUN = priority", "title", 240), 8, 127, "title", C.mid);
}

function drawRouterLeases(ctx: CanvasRenderingContext2D, state: DemoState): void {
  const r = state.builtin.router;
  pageHeader(ctx, "Router / Leases", r.page, 6);
  const rows = CLIENTS.map((c, index) => ({
    label: `${c.name} ${c.ip}`,
    status: r.leases[index] ? "Static" : "Dynamic",
  }));
  menu(ctx, rows, r.cursor, { top: 30, rowHeight: 17 });
  text(ctx, fit(ctx, "Pool .100-.199 6/100 · GW .1 · DNS .1 · 24h", "title", 240), 8, 127, "title", C.mid);
}

function drawRouter(ctx: CanvasRenderingContext2D, state: DemoState, now: number): void {
  const page = state.builtin.router.page;
  if (page === 0) drawRouterOverview(ctx, state);
  else if (page === 1) drawRouterClients(ctx, state, now);
  else if (page === 2) drawRouterVpn(ctx, state);
  else if (page === 3) drawRouterFirewall(ctx, state);
  else if (page === 4) drawRouterQos(ctx, state, now);
  else drawRouterLeases(ctx, state);
}

// ---------------------------------------------------------------------------
// Module export
// ---------------------------------------------------------------------------

export const builtinModule: BuiltinModule = {
  screens: ["power-meter", "router"],

  soft: (state, screen) => {
    if (screen === "power-meter") return ["Back", "Page", "Power", "Load", "Plug"];
    const r = state.builtin.router;
    const context =
      r.page === 0
        ? "Fail"
        : r.page === 1
          ? "Info"
          : r.page === 2
            ? "VPN"
            : r.page === 3
              ? "FW"
              : r.page === 4
                ? "Prio"
                : "Lease";
    return ["Back", "Page", "Power", context, "Run"];
  },

  onOpen: (state, screen, now) => {
    if (screen === "power-meter") {
      return seedPowerHistory(patchPower(state, { page: 0, cursor: 0 }), now);
    }
    return patchRouter(state, { page: 0, cursor: 0 });
  },

  onSoft: (state, screen, slot, now) => {
    if (screen === "power-meter") {
      if (slot === 1) return cyclePowerPage(state, 1, now);
      if (slot === 3) return cycleScenario(state, 1, now);
      if (slot === 4) return toggleCharger(state, now);
      return null;
    }
    if (slot === 1) return cycleRouterPage(state, 1);
    if (slot === 3) return routerContextToggle(state, now);
    if (slot === 4) return routerPrimary(state, now);
    return null;
  },

  onPrimary: (state, screen, now) => {
    if (screen === "power-meter") return toggleCharger(state, now);
    return routerPrimary(state, now);
  },

  onAdjust: (state, screen, dir, now) => {
    if (screen === "power-meter") return cycleScenario(state, dir, now);
    return cycleRouterPage(state, dir);
  },

  onVertical: (state, screen, delta, now) => {
    if (screen === "power-meter") return cyclePowerPage(state, delta, now);
    const r = state.builtin.router;
    const count = Math.max(1, routerRowCount(r.page));
    const cursor = (clamp(r.cursor, 0, count - 1) + delta + count) % count;
    return patchRouter(state, { cursor });
  },

  onBack: (state, screen, now) => {
    void now;
    if (screen === "power-meter") {
      if (state.builtin.powerMeter.page !== 0) {
        return patchPower(state, { page: 0, cursor: 0 });
      }
      return null;
    }
    if (state.builtin.router.page !== 0) {
      return patchRouter(state, { page: 0, cursor: 0 });
    }
    return null;
  },

  onTick: (state, screen, now) => (screen === "power-meter" ? tickPower(state, now) : null),

  draw: (ctx, state, screen, now) => {
    if (screen === "power-meter") drawPowerMeter(ctx, state, now);
    else drawRouter(ctx, state, now);
  },
};

