import { useEffect, useRef } from "react";
import type { ReactElement } from "react";
import { drawTv, TV_H, TV_W } from "../flipper/tvDraw";
import { tvPlayLabel, tvScreenLabel } from "../flipper/tv";
import type { DemoState, TvAction } from "../flipper/types";
import "../external.css";

export function ExternalStage({
  state,
  onTv,
}: {
  state: DemoState;
  onTv: (action: TvAction) => void;
}): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const draw = () => {
      drawTv(ctx, stateRef.current, performance.now());
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  const remoteLive = state.route.name === "app" && state.route.app === "mediabox";
  const playLabel = tvPlayLabel(state.tv) === "Pause" ? "PAUSE" : "PLAY";
  const screen = tvScreenLabel(state);

  return (
    <section className="ext-stage tv-ext" aria-label="TV Media Box on HDMI">
      <span className="ext-cable" aria-hidden="true" />
      <header className="ext-stage__head">
        <span className="ext-stage__tag">
          <i className="ext-dot" aria-hidden="true" />
          HDMI 2.1 · CEC
        </span>
        <span className="ext-stage__meta">TV MEDIA BOX / 4K TV</span>
      </header>

      <div className="tv-unit">
        <div className="tv-bezel">
          <canvas
            ref={canvasRef}
            className="tv-canvas"
            width={TV_W}
            height={TV_H}
            role="img"
            aria-label={`TV Media Box screen: ${screen}`}
          />
          <div className="tv-glass" aria-hidden="true" />
        </div>
        <div className="tv-stand__neck" aria-hidden="true" />
        <div className="tv-stand__foot" aria-hidden="true" />
      </div>

      <div className="tv-status">
        <span className={`tv-status__link${remoteLive ? " is-live" : ""}`}>
          <i aria-hidden="true" />
          {remoteLive ? "DEVICE REMOTE LIVE" : "CLICK REMOTE LIVE"}
        </span>
        <span className="tv-status__now">{screen}</span>
      </div>

      <div className="tv-remote">
        <div className="tv-dpad" role="group" aria-label="TV direction pad">
          <button type="button" className="tv-dpad__up" aria-label="TV up" onClick={() => onTv("up")}>
            ▲
          </button>
          <button type="button" className="tv-dpad__left" aria-label="TV left" onClick={() => onTv("left")}>
            ◀
          </button>
          <button type="button" className="tv-dpad__ok" aria-label="TV OK" onClick={() => onTv("ok")}>
            OK
          </button>
          <button type="button" className="tv-dpad__right" aria-label="TV right" onClick={() => onTv("right")}>
            ▶
          </button>
          <button type="button" className="tv-dpad__down" aria-label="TV down" onClick={() => onTv("down")}>
            ▼
          </button>
        </div>
        <div className="tv-keys" role="group" aria-label="TV playback controls">
          <button type="button" onClick={() => onTv("back")}>
            BACK
          </button>
          <button type="button" className="is-primary" onClick={() => onTv("playpause")}>
            {playLabel}
          </button>
          <button type="button" className="tv-keys__wide" onClick={() => onTv("stop")}>
            STOP
          </button>
          <button type="button" aria-label="TV volume down" onClick={() => onTv("voldown")}>
            VOL −
          </button>
          <button type="button" aria-label="TV volume up" onClick={() => onTv("volup")}>
            VOL +
          </button>
        </div>
      </div>

      <p className="ext-stage__hint">
        {remoteLive
          ? "D-PAD CONTROLS TV · VIEW = PLAY/PAUSE · EDIT = STOP · ESC = CLOSE APP"
          : "OPEN TV MEDIA BOX APP TO USE THE DEVICE KEYS · CLICK REMOTE WORKS ANYTIME"}
      </p>
    </section>
  );
}
