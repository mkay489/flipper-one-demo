import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";
import { PanelRenderer } from "../flipper/draw";
import { DEVICE_ZONES } from "../flipper/data";
import type { DeviceZone, ZoneAction } from "../flipper/data";
import { screenTitle } from "../flipper/engine";
import type { Assets } from "../flipper/assets";
import type { DemoState, Key } from "../flipper/types";
import "../stage.css";

export interface DeviceStageProps {
  state: DemoState;
  assets: Assets;
  onKey: (key: Key) => void;
  onPtt: (on: boolean) => void;
  onPowerDown: () => void;
  onPowerUp: () => void;
  onPowerCancel: () => void;
  powerHolding: boolean;
}

const SWIPE_THRESHOLD = 18;

function isPrimaryPointer(event: ReactPointerEvent<HTMLButtonElement>): boolean {
  return event.pointerType !== "mouse" || event.button === 0;
}

function capturePointer(event: ReactPointerEvent<HTMLButtonElement>): void {
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch {
    // Pointer capture can fail if the pointer is already gone. The
    // pointerup/pointercancel handlers still clean up in that case.
  }
}

function hotspotLabel(zone: DeviceZone): string {
  if (zone.action === "ptt") return "PTT · HOLD";
  if (zone.action === "touchpad") return "TOUCHPAD · SWIPE / TAP";
  if (zone.action === "power") return "POWER · HOLD 1 S";
  return zone.label;
}

function hotspotAria(zone: DeviceZone): string {
  if (zone.action === "ptt") return "Push to talk, hold";
  if (zone.action === "touchpad") return "Touchpad: swipe to navigate, tap to press OK";
  if (zone.action === "power") return "Power: press for the power menu, hold one second to switch off or on";
  if (zone.action === "appsw") return "App switcher";
  return zone.label;
}

function isZoneActive(zone: DeviceZone, state: DemoState, powerHolding: boolean): boolean {
  if (zone.action === "touchpad") return false;
  if (zone.action === "ptt") return state.ptt;
  if (zone.action === "power") return powerHolding || state.pressedKey === "power";
  return state.pressedKey === zone.action;
}

function liveMessage(state: DemoState, screen: string): string {
  if (state.powered === "off") return "Device off. Hold power for one second to open the boot menu.";
  if (state.powered === "boot") return "Booting Handheld OS.";
  if (state.powered === "bootmenu") return "Boot menu. Choose an OS profile and press OK or RUN to boot.";
  if (state.powered === "mcu") return "MCU power-bank mode. Press OK to return to the boot menu.";
  if (state.powered === "recovery") return "Recovery OS. Choose reinstall, snapshot restore, shell or reboot.";
  if (state.powered === "installer") return "Handheld OS installer. Dry run or write mode.";
  let message = `Screen: ${screen}.`;
  if (state.modal) message += ` Dialog: ${state.modal.title}.`;
  else if (state.switcher.open) message += " App switcher open.";
  else if (state.ptt) message += " Push to talk transmitting.";
  return message;
}

export function DeviceStage({
  state,
  assets,
  onKey,
  onPtt,
  onPowerDown,
  onPowerUp,
  onPowerCancel,
  powerHolding,
}: DeviceStageProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PanelRenderer | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const pttHeldRef = useRef(false);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    x: 0,
    y: 0,
    moved: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!rendererRef.current) {
      rendererRef.current = new PanelRenderer(canvas);
    }
    let frame = 0;
    const draw = () => {
      rendererRef.current?.render(stateRef.current, performance.now(), assets);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [assets]);

  const handlePttDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!isPrimaryPointer(event) || pttHeldRef.current) return;
    event.preventDefault();
    capturePointer(event);
    pttHeldRef.current = true;
    onPtt(true);
  };

  const handlePttEnd = () => {
    if (!pttHeldRef.current) return;
    pttHeldRef.current = false;
    onPtt(false);
  };

  const handlePowerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!isPrimaryPointer(event)) return;
    event.preventDefault();
    capturePointer(event);
    onPowerDown();
  };

  const handlePowerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!isPrimaryPointer(event)) return;
    onPowerUp();
  };

  const handleTouchpadDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!isPrimaryPointer(event) || dragRef.current.active) return;
    event.preventDefault();
    capturePointer(event);
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
  };

  const handleTouchpadMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return;
    event.preventDefault();
    let key: Key;
    if (Math.abs(dx) >= Math.abs(dy)) key = dx > 0 ? "right" : "left";
    else key = dy > 0 ? "down" : "up";
    // Advance the origin so a continuous drag can trigger repeated steps.
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.moved = true;
    onKey(key);
  };

  const handleTouchpadUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    drag.active = false;
    drag.pointerId = -1;
    if (!drag.moved) onKey("ok");
  };

  const handleTouchpadCancel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    drag.active = false;
    drag.pointerId = -1;
  };

  const activateZone = (action: ZoneAction) => {
    if (action === "touchpad") return;
    onKey(action);
  };

  const screen = screenTitle(state);
  const displayLabel =
    state.powered === "off"
      ? "off"
      : state.powered === "boot"
        ? "boot sequence"
        : state.powered === "bootmenu"
          ? "boot menu"
          : screen;

  return (
    <div className={`stage${state.powered === "off" ? " stage--off" : ""}`}>
      <div className="stage__device">
        <canvas
          ref={canvasRef}
          className="stage__screen"
          width={256}
          height={144}
          role="img"
          aria-label={`Flipper One Demo display: ${displayLabel}`}
        />
        <img className="stage__photo" src="/assets/device.png" alt="" draggable={false} />
        <div className="stage__glass" aria-hidden="true" />

        {DEVICE_ZONES.map((zone, index) => {
          const active = isZoneActive(zone, state, powerHolding);
          const classes = ["hotspot", `hotspot--${zone.action}`];
          if (zone.shape === "round") classes.push("hotspot--round");
          if (zone.shape === "pad") classes.push("hotspot--pad");
          if (zone.shape === "cut") classes.push("hotspot--cut");
          if (zone.top < 0.2) classes.push("hotspot--label-below");
          if (active) classes.push("is-active");

          const isHold = zone.action === "ptt" || zone.action === "power";
          const isTouchpad = zone.action === "touchpad";

          return (
            <button
              key={`${zone.action}-${index}`}
              type="button"
              tabIndex={-1}
              className={classes.join(" ")}
              style={{
                left: `${zone.left * 100}%`,
                top: `${zone.top * 100}%`,
                width: `${zone.width * 100}%`,
                height: `${zone.height * 100}%`,
              }}
              aria-label={hotspotAria(zone)}
              aria-pressed={zone.action === "ptt" ? state.ptt : undefined}
              onMouseDown={(event) => {
                if (isHold || isTouchpad) event.preventDefault();
              }}
              onContextMenu={(event) => event.preventDefault()}
              onPointerDown={
                zone.action === "ptt"
                  ? handlePttDown
                  : zone.action === "power"
                    ? handlePowerDown
                    : isTouchpad
                      ? handleTouchpadDown
                      : undefined
              }
              onPointerMove={isTouchpad ? handleTouchpadMove : undefined}
              onPointerUp={
                zone.action === "ptt"
                  ? handlePttEnd
                  : zone.action === "power"
                    ? handlePowerUp
                    : isTouchpad
                      ? handleTouchpadUp
                      : undefined
              }
              onPointerCancel={
                zone.action === "ptt"
                  ? handlePttEnd
                  : zone.action === "power"
                    ? onPowerCancel
                    : isTouchpad
                      ? handleTouchpadCancel
                      : undefined
              }
              onLostPointerCapture={
                zone.action === "ptt"
                  ? handlePttEnd
                  : zone.action === "power"
                    ? onPowerCancel
                    : isTouchpad
                      ? handleTouchpadCancel
                      : undefined
              }
              onClick={
                isHold || isTouchpad ? undefined : () => activateZone(zone.action)
              }
            >
              <span className="hotspot__shape" aria-hidden="true" />
              <span className="hotspot__label">{hotspotLabel(zone)}</span>
            </button>
          );
        })}

        {state.powered === "off" && (
          <div className="stage__offhint" role="status">
            DEVICE OFF / HOLD <kbd>POWER</kbd> TO BOOT
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {liveMessage(state, screen)}
      </p>
    </div>
  );
}
