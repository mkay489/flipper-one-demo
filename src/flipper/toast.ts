import type { DemoState } from "./types";

/**
 * Single toast/notification emitter for the handheld OS.
 *
 * Every toast — engine, boot tools, lab apps, built-in screens, TV and custom
 * apps — goes through here so Do Not Disturb hides it consistently and the
 * notification history records it. `now` is the monotonic clock used for the
 * toast timeout; the history stores a wall-clock timestamp for display.
 */
export function withToast(state: DemoState, text: string, now: number, ms = 1400): DemoState {
  const notifications = [...state.notifications, { text, at: Date.now() }].slice(-8);
  const next = { ...state, notifications };
  // Do Not Disturb keeps the notification history but hides the transient toast.
  if (state.settings.dnd) return { ...next, toast: null };
  return { ...next, toast: { text, until: now + ms } };
}
