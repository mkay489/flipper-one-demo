let context: AudioContext | null = null;

export function primeAudio(): void {
  if (typeof window === "undefined") return;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!context) context = new Ctor();
  if (context.state === "suspended") void context.resume().catch(() => {});
}

type ClickKind = "nav" | "ok" | "back" | "power";

const CLICK_FREQ: Record<ClickKind, number> = {
  nav: 880,
  ok: 1320,
  back: 620,
  power: 420,
};

/** A very short, quiet click, similar to a piezo key. */
export function playClick(kind: ClickKind): void {
  if (!context) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(CLICK_FREQ[kind], now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(160, CLICK_FREQ[kind] * 0.55), now + 0.022);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.028, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
  osc.connect(gain).connect(context.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}
