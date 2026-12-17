import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { ReactElement } from "react";
import { DeviceStage } from "./DeviceStage";
import { DesktopStage } from "./DesktopStage";
import { ExternalStage } from "./ExternalStage";
import { TouchDeck } from "./TouchDeck";
import { Guide, SiteFooter, Ticker } from "./Guide";
import { primeAudio, playClick } from "../flipper/audio";
import { APPS } from "../flipper/data";
import {
  createInitialState,
  demoReducer,
  keyKind,
  screenTitle,
  showDesktop,
  showTv,
} from "../flipper/engine";
import type { Assets } from "../flipper/assets";
import type { Key, TvAction } from "../flipper/types";

const POWER_HOLD_MS = 900;

const KEY_MAP: Record<string, Key> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Enter: "ok",
  Backspace: "back",
  Escape: "esc",
  KeyZ: "esc",
  KeyX: "view",
  KeyC: "power",
  KeyV: "edit",
  KeyB: "run",
};

const REPEATABLE = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Backspace",
]);

function pulse(strength: number): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(strength);
  } catch {
    // Haptics are optional and can be blocked by the browser.
  }
}

function BrandMark(): ReactElement {
  return (
    <span className="brand__mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false">
        <path d="M9 5h15v5h-9v4h8v5h-8v8H9z" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Demo({ assets }: { assets: Assets }): ReactElement {
  const [state, dispatch] = useReducer(demoReducer, undefined, () =>
    createInitialState(performance.now()),
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const stageRef = useRef<HTMLElement | null>(null);

  const [powerHolding, setPowerHolding] = useState(false);
  const powerTimerRef = useRef<number | null>(null);
  const powerDownRef = useRef(false);
  const powerLongRef = useRef(false);
  const pttRef = useRef(false);

  const feedback = useCallback((kind: "nav" | "ok" | "back" | "power", strength = 8) => {
    const current = stateRef.current;
    if (current.settings.sound) playClick(kind);
    if (current.settings.haptics) pulse(strength);
  }, []);

  const handleKey = useCallback(
    (key: Key) => {
      if (key === "ptt") return;
      primeAudio();
      if (stateRef.current.powered === "on" || stateRef.current.powered === "bootmenu") {
        feedback(keyKind(key));
      }
      dispatch({ type: "key", key, now: performance.now() });
    },
    [feedback],
  );

  const handleTv = useCallback(
    (action: TvAction) => {
      primeAudio();
      const kind = action === "ok" || action === "playpause" ? "ok" : action === "back" || action === "stop" ? "back" : "nav";
      feedback(kind, 6);
      dispatch({ type: "tv", action, now: performance.now() });
    },
    [feedback],
  );

  const beginPtt = useCallback(() => {
    if (pttRef.current) return;
    pttRef.current = true;
    primeAudio();
    const current = stateRef.current;
    if (current.powered === "on") {
      if (current.settings.sound) playClick("nav");
      if (current.settings.haptics) pulse(6);
    }
    dispatch({ type: "ptt", on: true });
  }, []);

  const endPtt = useCallback(() => {
    if (!pttRef.current) return;
    pttRef.current = false;
    dispatch({ type: "ptt", on: false });
  }, []);

  const beginPower = useCallback(() => {
    if (powerDownRef.current) return;
    primeAudio();
    powerDownRef.current = true;
    powerLongRef.current = false;
    setPowerHolding(true);
    powerTimerRef.current = window.setTimeout(() => {
      powerTimerRef.current = null;
      if (!powerDownRef.current) return;
      powerLongRef.current = true;
      const current = stateRef.current;
      if (current.settings.sound) playClick("power");
      if (current.settings.haptics) pulse(24);
      dispatch({ type: "powerLong", now: performance.now() });
    }, POWER_HOLD_MS);
  }, []);

  const endPower = useCallback(() => {
    if (!powerDownRef.current) return;
    powerDownRef.current = false;
    setPowerHolding(false);
    if (powerTimerRef.current !== null) {
      window.clearTimeout(powerTimerRef.current);
      powerTimerRef.current = null;
    }
    const wasLong = powerLongRef.current;
    powerLongRef.current = false;
    if (!wasLong) handleKey("power");
  }, [handleKey]);

  const cancelPower = useCallback(() => {
    if (powerTimerRef.current !== null) {
      window.clearTimeout(powerTimerRef.current);
      powerTimerRef.current = null;
    }
    powerDownRef.current = false;
    powerLongRef.current = false;
    setPowerHolding(false);
  }, []);

  const handlePtt = useCallback(
    (on: boolean) => {
      if (on) beginPtt();
      else endPtt();
    },
    [beginPtt, endPtt],
  );

  // App clocks: ping replies, Wi-Fi scans, speedtest phases and uptime.
  useEffect(() => {
    const id = window.setInterval(() => {
      dispatch({ type: "tick", now: performance.now() });
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(
    () => () => {
      if (powerTimerRef.current !== null) window.clearTimeout(powerTimerRef.current);
    },
    [],
  );

  // Global keyboard controls. Tab is captured for the app switcher unless a
  // real link has focus, so the page stays navigable for keyboard users.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;

      const target = event.target as HTMLElement | null;
      if (target && target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (target && target.closest(".deck")) return;

      // Tab opens the app switcher only while the page body or the device/
      // stage owns focus. Shift+Tab and normal link traversal stay native,
      // so keyboard users can still reach the header and footer.
      if (event.code === "Tab") {
        if (event.shiftKey) return;
        // Off, booting and boot-menu screens do not use the app switcher; keep
        // native Tab navigation working so header and footer links stay reachable.
        if (stateRef.current.powered !== "on") return;
        const active = document.activeElement;
        const onDevice =
          !!(target && target.closest(".stage-wrap")) ||
          active === stageRef.current ||
          active === document.body ||
          active === null;
        if (!onDevice) return;
        event.preventDefault();
        if (!event.repeat) handleKey("appsw");
        return;
      }

      const anchor = target?.closest("a");
      if (anchor && (event.code === "Enter" || event.code === "Space")) {
        return;
      }

      if (event.code === "KeyP") {
        if (event.repeat) return;
        event.preventDefault();
        beginPower();
        return;
      }
      if (event.code === "KeyA") {
        if (event.repeat) return;
        event.preventDefault();
        beginPtt();
        return;
      }

      const key = KEY_MAP[event.code];
      if (!key) return;

      // Prevent browser back on Backspace, page scroll on arrows and focus
      // jumps on Enter/Tab while the demo owns the input.
      event.preventDefault();
      if (event.repeat && !REPEATABLE.has(event.code)) return;
      handleKey(key);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "KeyP") {
        event.preventDefault();
        endPower();
      } else if (event.code === "KeyA") {
        event.preventDefault();
        endPtt();
      }
    };

    const onBlur = () => {
      cancelPower();
      endPtt();
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelPower();
        endPtt();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [handleKey, beginPower, endPower, cancelPower, beginPtt, endPtt]);

  const screen = screenTitle(state);
  const route = state.route;
  const activeApp =
    route.name === "app" ? APPS.find((app) => app.id === route.app)?.name ?? "App" : null;
  const screenLabel =
    state.powered === "off"
      ? "OFF"
      : state.powered === "boot"
        ? "BOOT"
        : state.powered === "bootmenu"
          ? "BOOT MENU"
          : state.powered === "mcu"
            ? "MCU MODE"
            : state.powered === "recovery"
              ? "RECOVERY"
              : state.powered === "installer"
                ? "INSTALLER"
                : activeApp ?? screen;
  const powerLabel =
    state.powered === "off"
      ? "STANDBY"
      : state.powered === "boot"
        ? "BOOTING"
        : state.powered === "bootmenu"
          ? "SELECT PROFILE"
          : state.powered === "mcu"
            ? "POWER BANK"
            : state.powered === "recovery"
              ? "RECOVERY"
              : state.powered === "installer"
                ? "INSTALLER"
                : "ONLINE";

  const mediaApp = state.route.name === "app" && state.route.app === "mediabox";
  const tv = showTv(state);
  const desktopActive = showDesktop(state);
  const desktopVisible = desktopActive && !mediaApp;
  const hasExternal = desktopVisible || tv;

  return (
    <div className="site" id="top">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Flipper One Demo, back to top">
          <BrandMark />
          <span>
            FLIPPER ONE<span className="brand__one">DEMO</span>
          </span>
        </a>
        <nav className="topbar__nav" aria-label="Page sections">
          <a href="#device">Device</a>
          <a href="#controls">Controls</a>
        </nav>
        <a className="topbar__ext" href="#legal">
          UNOFFICIAL STUDY
        </a>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            INTERACTIVE STUDY / HANDHELD OS 0.1
          </p>
          <div className="hero__title-row">
            <h1 className="hero__title" id="hero-title">
              FLIPPER ONE <em>DEMO</em>
            </h1>
            <div className="hero__tag">
              <span className="hero__live" aria-hidden="true" />
              SIMULATION LIVE
              <small>UNIT 001</small>
            </div>
          </div>
          <div className="hero__row">
            <p className="hero__lede">
              The whole device, in the browser.{" "}
              <strong>Real pixel UI, real keys</strong>, {APPS.length} apps, six OS
              profiles and a simulated TV and desktop — no install, no emulator.
            </p>
            <dl className="hero__specs">
              <div>
                <dt>Display</dt>
                <dd>256×144 / 64 grey</dd>
              </div>
              <div>
                <dt>Controls</dt>
                <dd>14 hotspots + keys</dd>
              </div>
              <div>
                <dt>Apps</dt>
                <dd>{APPS.length} working apps</dd>
              </div>
            </dl>
          </div>
        </section>

        <section
          ref={stageRef}
          className="stage-wrap"
          id="device"
          tabIndex={0}
          role="application"
          aria-label="Interactive Flipper One Demo"
        >
          <div className="stage-card">
            <div className="stage-card__bar">
              <div className="stage-card__id">
                <span className="live-dot" aria-hidden="true" />
                FLIPPER ONE DEMO / UNIT 001
              </div>
              <div className="stage-card__state">
                <span>SCREEN</span>
                <strong>{screenLabel}</strong>
                <span className="stage-card__sep" aria-hidden="true">
                  /
                </span>
                <span>POWER</span>
                <strong className={state.powered === "off" ? "is-off" : undefined}>
                  {powerLabel}
                </strong>
              </div>
            </div>

            <div className={`stage-layout${hasExternal ? " stage-layout--split" : ""}`}>
              <DeviceStage
                state={state}
                assets={assets}
                onKey={handleKey}
                onPtt={handlePtt}
                onPowerDown={beginPower}
                onPowerUp={endPower}
                onPowerCancel={cancelPower}
                powerHolding={powerHolding}
              />
              {desktopActive ? (
                <div className="stage-slot" style={{ display: desktopVisible ? undefined : "none" }}>
                  <DesktopStage
                    removedApps={state.removedApps}
                    visible={desktopVisible}
                    onToggleApp={(id) =>
                      dispatch({ type: "toggleApp", id, now: performance.now() })
                    }
                  />
                </div>
              ) : null}
              {tv ? <ExternalStage state={state} onTv={handleTv} /> : null}
            </div>

            <div className="stage-card__foot">
              <span>
                <i className="hint-dot" aria-hidden="true" />
                HOVER THE DEVICE FOR HOTSPOTS
              </span>
              <span className="stage-card__mid">HOLD POWER 1 S: OFF / BOOT MENU</span>
              <span>
                KEYBOARD WORKS TOO — <a href="#controls">SEE MAP</a>
              </span>
            </div>
          </div>

          <TouchDeck
            pressedKey={state.pressedKey}
            poweredOff={state.powered === "off"}
            ptt={state.ptt}
            powerHolding={powerHolding}
            onKey={handleKey}
            onPtt={handlePtt}
            onPowerDown={beginPower}
            onPowerUp={endPower}
            onPowerCancel={cancelPower}
          />
        </section>

        <Ticker />
        <Guide />
      </main>

      <SiteFooter />
    </div>
  );
}
