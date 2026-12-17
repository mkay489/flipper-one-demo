import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { loadAssets } from "./flipper/assets";
import type { Assets } from "./flipper/assets";
import { Demo } from "./components/Demo";
import { Loader } from "./components/Loader";
import type { LoaderProgress } from "./components/Loader";

const MIN_LOAD_MS = 2200;
const EXIT_MS = 560;

export default function App(): ReactElement {
  const [assets, setAssets] = useState<Assets | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [progress, setProgress] = useState<LoaderProgress>({
    done: 0,
    total: 1,
    label: "INITIALISING",
    logs: [],
  });

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const startedAt = performance.now();

    loadAssets((label, done, total) => {
      if (cancelled) return;
      setProgress((prev) => ({
        done,
        total,
        label: done >= total ? "READY / STARTING DEMO" : label,
        logs: [...prev.logs, label].slice(-6),
      }));
    })
      .then((loaded) => {
        if (cancelled) return;
        const wait = Math.max(0, MIN_LOAD_MS - (performance.now() - startedAt));
        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setAssets(loaded);
            setLeaving(true);
            timers.push(
              window.setTimeout(() => {
                if (!cancelled) setShowLoader(false);
              }, EXIT_MS),
            );
          }, wait),
        );
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Assets could not be loaded.");
      });

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return (
    <>
      {assets ? <Demo assets={assets} /> : null}
      {showLoader ? <Loader progress={progress} error={error} leaving={leaving} /> : null}
    </>
  );
}
