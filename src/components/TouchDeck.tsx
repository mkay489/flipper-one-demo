import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";
import type { Key } from "../flipper/types";
import "../deck.css";

export interface TouchDeckProps {
  pressedKey: Key | null;
  poweredOff: boolean;
  ptt: boolean;
  powerHolding: boolean;
  onKey: (key: Key) => void;
  onPtt: (on: boolean) => void;
  onPowerDown: () => void;
  onPowerUp: () => void;
  onPowerCancel: () => void;
}

const SOFT_KEYS: Array<{ key: Key; label: string; name: string }> = [
  { key: "esc", label: "ESC", name: "Escape" },
  { key: "view", label: "VIEW", name: "View" },
  { key: "power", label: "PWR", name: "Power menu" },
  { key: "edit", label: "EDIT", name: "Edit" },
  { key: "run", label: "RUN", name: "Run" },
];

export function TouchDeck({
  pressedKey,
  poweredOff,
  ptt,
  powerHolding,
  onKey,
  onPtt,
  onPowerDown,
  onPowerUp,
  onPowerCancel,
}: TouchDeckProps): ReactElement {
  const capture = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return false;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail if the pointer is already gone; the hold still works.
    }
    return true;
  };

  return (
    <section className="deck" aria-label="Touch controls">
      <div className="deck__head">
        <span className="deck__title">TOUCH CONTROLS</span>
        <span className={`deck__state${poweredOff ? " is-off" : ""}`}>
          {poweredOff ? "DEVICE OFF" : "FLIPPER ONE DEMO"}
        </span>
      </div>

      <div className="deck__soft" role="group" aria-label="Soft keys">
        {SOFT_KEYS.map((soft) => (
          <button
            key={soft.key}
            type="button"
            className={`deck__softbtn${pressedKey === soft.key ? " is-active" : ""}`}
            aria-label={`${soft.name} soft key`}
            onClick={() => onKey(soft.key)}
          >
            {soft.label}
          </button>
        ))}
      </div>

      <div className="deck__main">
        <div className="deck__pad" role="group" aria-label="Navigation pad">
          <button
            type="button"
            className={`deck__padbtn deck__padbtn--up${pressedKey === "up" ? " is-active" : ""}`}
            aria-label="Up"
            onClick={() => onKey("up")}
          >
            <span className="deck__arrow deck__arrow--up" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`deck__padbtn deck__padbtn--left${pressedKey === "left" ? " is-active" : ""}`}
            aria-label="Left"
            onClick={() => onKey("left")}
          >
            <span className="deck__arrow deck__arrow--left" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`deck__padbtn deck__padbtn--ok${pressedKey === "ok" ? " is-active" : ""}`}
            aria-label="OK"
            onClick={() => onKey("ok")}
          >
            OK
          </button>
          <button
            type="button"
            className={`deck__padbtn deck__padbtn--right${pressedKey === "right" ? " is-active" : ""}`}
            aria-label="Right"
            onClick={() => onKey("right")}
          >
            <span className="deck__arrow deck__arrow--right" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`deck__padbtn deck__padbtn--down${pressedKey === "down" ? " is-active" : ""}`}
            aria-label="Down"
            onClick={() => onKey("down")}
          >
            <span className="deck__arrow deck__arrow--down" aria-hidden="true" />
          </button>
        </div>

        <div className="deck__aux" role="group" aria-label="Device keys">
          <button
            type="button"
            className={`deck__auxbtn deck__auxbtn--hold${ptt ? " is-active" : ""}`}
            aria-label="Push to talk, hold"
            aria-pressed={ptt}
            onPointerDown={(event) => {
              if (capture(event)) onPtt(true);
            }}
            onPointerUp={() => onPtt(false)}
            onPointerCancel={() => onPtt(false)}
            onLostPointerCapture={() => onPtt(false)}
            onKeyDown={(event) => {
              if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                event.preventDefault();
                onPtt(true);
              }
            }}
            onKeyUp={(event) => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                onPtt(false);
              }
            }}
            onBlur={() => onPtt(false)}
            onMouseDown={(event) => event.preventDefault()}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="deck__keymain">PTT</span>
            <small className="deck__keysub">HOLD</small>
          </button>

          <button
            type="button"
            className={`deck__auxbtn${pressedKey === "appsw" ? " is-active" : ""}`}
            aria-label="App switcher"
            onClick={() => onKey("appsw")}
          >
            <span className="deck__keymain">APPS</span>
          </button>

          <button
            type="button"
            className={`deck__auxbtn deck__auxbtn--hold${
              powerHolding || pressedKey === "power" ? " is-active" : ""
            }`}
            aria-label="Power, hold one second to switch off or on"
            aria-pressed={powerHolding}
            onPointerDown={(event) => {
              if (capture(event)) onPowerDown();
            }}
            onPointerUp={() => onPowerUp()}
            onPointerCancel={() => onPowerCancel()}
            onLostPointerCapture={() => onPowerCancel()}
            onKeyDown={(event) => {
              if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                event.preventDefault();
                onPowerDown();
              }
            }}
            onKeyUp={(event) => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                onPowerUp();
              }
            }}
            onBlur={() => onPowerCancel()}
            onMouseDown={(event) => event.preventDefault()}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="deck__keymain">POWER</span>
            <small className="deck__keysub">HOLD</small>
          </button>

          <button
            type="button"
            className={`deck__auxbtn deck__auxbtn--back${pressedKey === "back" ? " is-active" : ""}`}
            aria-label="Back"
            onClick={() => onKey("back")}
          >
            <span className="deck__keymain">BACK</span>
          </button>
        </div>
      </div>

      <p className="deck__note">SWIPE TOUCHPAD / KEYS WORK TOO</p>
    </section>
  );
}
