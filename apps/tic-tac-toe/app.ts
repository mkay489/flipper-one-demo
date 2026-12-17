import { C, breadcrumb, defineApp, selectedFrame, stroke, text } from "../../src/flipper/custom";

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function winner(board: number[]): number {
  for (const [a, b, c] of LINES) {
    if (board[a] !== 0 && board[a] === board[b] && board[b] === board[c]) return board[a];
  }
  return 0;
}

function full(board: number[]): boolean {
  return board.every((value) => value !== 0);
}

function cpuMove(board: number[]): number {
  const open = board.map((value, i) => (value === 0 ? i : -1)).filter((i) => i >= 0);
  for (const mark of [2, 1]) {
    for (const i of open) {
      const copy = [...board];
      copy[i] = mark;
      if (winner(copy) === mark) return i;
    }
  }
  if (board[4] === 0) return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] === 0);
  return corners.length > 0 ? corners[0] : open[0] ?? -1;
}

const EMPTY = [0, 0, 0, 0, 0, 0, 0, 0, 0];

interface State {
  board: number[];
  cursor: number;
  status: number;
  wins: number;
  losses: number;
  draws: number;
}

export default defineApp<State>({
  name: "Tic-Tac-Toe",
  description: "Play X against a deterministic CPU opponent with score tracking and reset.",
  status: "game",
  runtime: "TypeScript · apps/tic-tac-toe",
  icon: "lab-doom.png",
  softKeys: ["Close", "Info", "Power", "Reset", "Play"],
  initialState: { board: [...EMPTY], cursor: 4, status: 0, wins: 0, losses: 0, draws: 0 },

  onKey({ state, modal, toast }, key) {
    if (key === "view") {
      modal("Tic-Tac-Toe", ["You are X, CPU is O.", "D-pad: move on the 3x3 grid", "OK/RUN: place X", "EDIT: reset board", "After a result: OK/RUN starts again"]);
      return;
    }
    if (key === "edit" || (state.status !== 0 && (key === "ok" || key === "run"))) {
      toast("New board");
      return { board: [...EMPTY], cursor: 4, status: 0 };
    }
    if (key === "up" || key === "down" || key === "left" || key === "right") {
      const row = Math.floor(state.cursor / 3);
      const col = state.cursor % 3;
      const nextRow = (row + (key === "up" ? 2 : key === "down" ? 1 : 0)) % 3;
      const nextCol = (col + (key === "left" ? 2 : key === "right" ? 1 : 0)) % 3;
      return { cursor: nextRow * 3 + nextCol };
    }
    if (key === "ok" || key === "run") {
      if (state.board[state.cursor] !== 0) {
        toast("Square taken");
        return;
      }
      const board = [...state.board];
      board[state.cursor] = 1;
      if (winner(board) === 1) {
        toast("You win!");
        return { board, status: 1, wins: state.wins + 1 };
      }
      if (full(board)) {
        toast("Draw");
        return { board, status: 3, draws: state.draws + 1 };
      }
      const move = cpuMove(board);
      if (move >= 0) board[move] = 2;
      if (winner(board) === 2) {
        toast("CPU wins");
        return { board, status: 2, losses: state.losses + 1 };
      }
      if (full(board)) {
        toast("Draw");
        return { board, status: 3, draws: state.draws + 1 };
      }
      return { board };
    }
    return;
  },

  draw(gfx, { state }) {
    breadcrumb(gfx, "Tic-Tac-Toe / vs CPU");
    for (let i = 0; i < 9; i += 1) {
      const x = 18 + (i % 3) * 27;
      const y = 40 + Math.floor(i / 3) * 27;
      stroke(gfx, x, y, 25, 25, C.ink);
      if (state.board[i] === 1) text(gfx, "X", x + 12, y + 19, "active", C.ink, "center");
      else if (state.board[i] === 2) text(gfx, "O", x + 12, y + 19, "active", C.mid, "center");
      if (i === state.cursor) selectedFrame(gfx, x - 2, y - 2, 29, 29);
    }

    const label = state.status === 0 ? "YOUR TURN" : state.status === 1 ? "YOU WIN!" : state.status === 2 ? "CPU WINS" : "DRAW";
    text(gfx, label, 112, 50, "active", C.ink, "left", 138);
    text(gfx, "SCORE", 112, 68, "title", C.mid);
    text(gfx, `YOU  ${state.wins}`, 112, 84, "row", C.ink);
    text(gfx, `CPU  ${state.losses}`, 112, 98, "row", C.ink);
    text(gfx, `DRAW ${state.draws}`, 112, 112, "row", C.ink);
    text(gfx, state.status === 0 ? "OK: place X  EDIT: reset" : "OK/RUN: play again", 112, 127, "title", C.dim, "left", 138);
  },
});
