import type { ReactElement } from "react";
import { APPS } from "../flipper/data";
import "../loader.css";

export interface LoaderProgress {
  done: number;
  total: number;
  label: string;
  logs: string[];
}

export interface LoaderProps {
  progress: LoaderProgress;
  error: string | null;
  leaving?: boolean;
}

function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

export function Loader({ progress, error, leaving = false }: LoaderProps): ReactElement {
  const total = Math.max(1, Math.floor(progress.total));
  const done = Math.max(0, Math.min(total, Math.floor(progress.done)));
  const pct = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  const status = error ? "LOAD ERROR" : progress.label || "INITIALISING";
  const logLines =
    progress.logs.length > 0
      ? progress.logs.slice(-4)
      : progress.label
        ? [progress.label]
        : [];

  const rootClass = [
    "loader",
    leaving ? "loader--exit" : "",
    error ? "loader--error" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} role="status" aria-live="polite" aria-busy={!error && !leaving}>
      <div className="loader__grid" aria-hidden="true" />

      <header className="loader__top">
        <div className="loader__brand">
          <span className="loader__mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" focusable="false">
              <path d="M9 5h15v5h-9v4h8v5h-8v8H9z" fill="currentColor" />
            </svg>
          </span>
          <span>
            FLIPPER ONE<span className="loader__one">DEMO</span>
          </span>
        </div>
        <span className="loader__seq">BOOT SEQUENCE / 001</span>
      </header>

      <div className="loader__center">
        <p className="loader__kicker">FLIPPER ONE DEMO — SYSTEM CHECK</p>
        <h1 className="loader__title">
          FLIPPER ONE <em>DEMO</em>
        </h1>
        <p className="loader__sub">
          256×144 pixels. {APPS.length} apps. Six OS profiles. One browser tab.
        </p>

        <div className="loader__barwrap">
          <div
            className="loader__bar"
            role="progressbar"
            aria-label="Loading Flipper One Demo"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <div className="loader__fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="loader__meta">
            <span className="loader__status">{status}</span>
            <span className="loader__count">
              {pad2(done)} / {pad2(total)} — {pct}%
            </span>
          </div>
        </div>
      </div>

      <footer className="loader__bottom">
        <div className="loader__log">
          {error ? (
            <p className="loader__log-line loader__log-line--error">{error}</p>
          ) : (
            logLines.map((line, index) => (
              <p
                className={`loader__log-line${
                  index === logLines.length - 1 ? " loader__log-line--current" : ""
                }`}
                key={`${index}-${line}`}
              >
                {line}
              </p>
            ))
          )}
        </div>
        {error ? (
          <button
            type="button"
            className="loader__reload"
            onClick={() => window.location.reload()}
          >
            RELOAD
          </button>
        ) : (
          <span className="loader__hint">LOADING ASSETS / PLEASE STAND BY</span>
        )}
      </footer>
    </div>
  );
}
