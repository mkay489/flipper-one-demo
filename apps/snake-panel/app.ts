import { C, breadcrumb, defineApp, fill, text } from "../../src/flipper/custom";

const COLS = 22;
const ROWS = 12;
const CELL = 7;
const BX = 10;
const BY = 38;
const INITIAL_SNAKE = [5 * COLS + 5, 5 * COLS + 4, 5 * COLS + 3];

function placeFood(snake: number[], seed: number): { food: number; seed: number } {
  const total = COLS * ROWS;
  let s = (seed * 73 + 41) % 1000;
  for (let tries = 0; tries < total; tries += 1) {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    const cell = s % total;
    if (!snake.includes(cell)) return { food: cell, seed: s };
  }
  for (let i = 0; i < total; i += 1) if (!snake.includes(i)) return { food: i, seed: s };
  return { food: -1, seed: s };
}

interface State {
  snake: number[];
  dir: number;
  nextDir: number;
  food: number;
  running: boolean;
  dead: boolean;
  score: number;
  best: number;
  lastAt: number;
  seed: number;
}

const INITIAL_FOOD = placeFood(INITIAL_SNAKE, 7);

function fresh(best: number, now: number, running: boolean): State {
  return {
    snake: [...INITIAL_SNAKE],
    dir: 1,
    nextDir: 1,
    food: INITIAL_FOOD.food,
    running,
    dead: false,
    score: 0,
    best,
    lastAt: running ? now : 0,
    seed: INITIAL_FOOD.seed,
  };
}

export default defineApp<State>({
  name: "Pixel Snake",
  description: "Small grid arcade game: steer the snake, eat food, grow and avoid walls or yourself.",
  status: "game",
  runtime: "TypeScript · apps/snake-panel",
  icon: "lab-doom.png",
  softKeys: ["Close", "Info", "Power", "New", "Go"],
  initialState: fresh(0, 0, false),

  onTick({ state, now, toast }) {
    if (!state.running) return;
    const gone = now - state.lastAt;
    if (gone < 140) return;
    const dir = state.nextDir;
    const head = state.snake[0];
    const hx = head % COLS;
    const hy = Math.floor(head / COLS);
    const nx = hx + [0, 1, 0, -1][dir];
    const ny = hy + [-1, 0, 1, 0][dir];
    const lastAt = now - (gone % 140);
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      toast(`Wall hit / score ${state.score}`);
      return { running: false, dead: true, best: Math.max(state.best, state.score), lastAt: now };
    }
    const nextHead = ny * COLS + nx;
    const eating = nextHead === state.food;
    const body = eating ? state.snake : state.snake.slice(0, -1);
    if (body.includes(nextHead)) {
      toast(`Self hit / score ${state.score}`);
      return { running: false, dead: true, best: Math.max(state.best, state.score), lastAt: now };
    }
    const snake = [nextHead, ...body];
    if (!eating) return { snake, dir, lastAt };
    const nextFood = placeFood(snake, state.seed);
    const score = state.score + 1;
    return {
      snake,
      dir,
      food: nextFood.food,
      seed: nextFood.seed,
      score,
      best: Math.max(state.best, score),
      lastAt,
    };
  },

  onKey({ state, now, modal, toast }, key) {
    if (key === "view") {
      modal("Pixel Snake", ["Eat the flashing pellet, avoid walls.", "D-pad: turn the snake", "OK: pause or resume", "RUN: start again", "EDIT: reset game"]);
      return;
    }
    if (key === "left" || key === "right" || key === "up" || key === "down") {
      if (state.dead) return;
      const dir = key === "up" ? 0 : key === "right" ? 1 : key === "down" ? 2 : 3;
      if ((dir + 2) % 4 === state.dir) return;
      return { nextDir: dir };
    }
    if (key === "ok") {
      if (state.dead) {
        toast("New run");
        return fresh(state.best, now, true);
      }
      const running = !state.running;
      toast(running ? "Running" : "Paused");
      return running ? { running: true, dir: state.nextDir, lastAt: now } : { running: false };
    }
    if (key === "run") {
      toast("New run / good luck");
      return fresh(state.best, now, true);
    }
    if (key === "edit") {
      toast("Game reset");
      return fresh(state.best, now, false);
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Pixel Snake / grid arcade");
    fill(gfx, BX, BY, COLS * CELL, ROWS * CELL, C.black);

    if (state.food >= 0) {
      const fx = BX + (state.food % COLS) * CELL;
      const fy = BY + Math.floor(state.food / COLS) * CELL;
      fill(gfx, fx + 2, fy + 1, 3, 5, C.white);
      fill(gfx, fx + 1, fy + 2, 5, 3, C.white);
    }

    state.snake.forEach((cell, index) => {
      const sx = BX + (cell % COLS) * CELL;
      const sy = BY + Math.floor(cell / COLS) * CELL;
      fill(gfx, sx, sy, 6, 6, index === 0 ? C.white : index % 2 === 0 ? 195 : 225);
      if (index === 0) fill(gfx, sx + 2, sy + 2, 2, 2, C.black);
    });

    const status = state.dead ? "GAME OVER" : state.running ? "RUNNING" : state.lastAt > 0 ? "PAUSED" : "READY";
    text(gfx, `SCORE ${state.score}`, 172, 52, "active", C.ink, "left", 78);
    text(gfx, `BEST ${state.best}`, 172, 68, "row", C.mid);
    text(gfx, `LEN ${state.snake.length}`, 172, 82, "row", C.ink);
    text(gfx, status, 172, 98, "row", C.ink, "left", 78);
    text(gfx, "D-pad turn", 172, 113, "title", C.dim, "left", 78);
    text(gfx, "OK pause  RUN go", 172, 125, "title", C.dim, "left", 78);
  },
});
