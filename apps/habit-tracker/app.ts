import { C, breadcrumb, defineApp, fill, rule, selectedFrame, text } from "../../src/flipper/custom";

interface State {
  cursor: number;
  day: number;
  done: boolean[][];
}

const HABITS = ["Drink water", "Walk 20 min", "Read 10 pages", "Stretch", "Sleep 8 hours"];
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function todayIndex(at: number): number {
  const day = new Date(at).getDay();
  return (day + 6) % 7;
}

function emptyWeek(): boolean[][] {
  return HABITS.map(() => DAYS.map(() => false));
}

export default defineApp<State>({
  name: "Habit Tracker",
  description: "A weekly habit grid: pick a day, select a habit and check it off.",
  status: "habits",
  runtime: "TypeScript · apps/habit-tracker",
  icon: "lab-sysmon.png",
  softKeys: ["Close", "Today", "Power", "Reset", "Toggle"],
  initialState: () => ({
    cursor: 0,
    day: 0,
    done: HABITS.map((_, habit) => DAYS.map((__, day) => (habit + day) % 4 === 0)),
  }),

  onKey({ state, toast }, key) {
    if (key === "up" || key === "down") {
      const cursor = (state.cursor + (key === "down" ? 1 : HABITS.length - 1)) % HABITS.length;
      return { cursor };
    }
    if (key === "left" || key === "right") {
      const day = (state.day + (key === "right" ? 1 : DAYS.length - 1)) % DAYS.length;
      toast(DAYS[day]);
      return { day };
    }
    if (key === "ok" || key === "run") {
      const done = state.done.map((row) => [...row]);
      done[state.cursor][state.day] = !done[state.cursor][state.day];
      const mark = done[state.cursor][state.day];
      toast(`${HABITS[state.cursor]}: ${mark ? "done" : "open"}`);
      return { done };
    }
    if (key === "view") {
      const day = todayIndex(Date.now());
      toast(`Jumped to ${DAYS[day]}`);
      return { day };
    }
    if (key === "edit") {
      toast("Week cleared");
      return { done: emptyWeek(), cursor: 0, day: 0 };
    }
    return undefined;
  },

  draw(gfx, { state }) {
    const completed = state.done.filter((row) => row[state.day]).length;
    breadcrumb(gfx, `Habits / ${DAYS[state.day]} / ${completed} of ${HABITS.length}`);
    DAYS.forEach((label, index) => {
      const x = 8 + index * 34;
      const active = index === state.day;
      if (active) fill(gfx, x, 28, 26, 14, C.black);
      text(gfx, label, x + 13, 39, "title", active ? C.white : C.mid, "center");
    });
    rule(gfx, 8, 248, 44, C.rule);
    HABITS.forEach((habit, index) => {
      const y = 48 + index * 15;
      if (index === state.cursor) selectedFrame(gfx, 4, y, 248, 16);
      const checked = state.done[index][state.day];
      text(gfx, checked ? "[x]" : "[ ]", 9, y + 12, "row", C.ink);
      text(gfx, habit, 36, y + 12, "row", C.ink, "left", 176);
      text(gfx, `${state.done[index].filter(Boolean).length}/7`, 246, y + 12, "title", C.mid, "right");
    });
  },
});
