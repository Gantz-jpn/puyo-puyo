import {
  GameState, FallingPair, Orientation,
} from "./types";
import {
  emptyBoard, randomPair, satellitePos, isValidPosition,
  placePair, applyGravity, findClearGroups, findAdjacentOjama,
  clearGroups, calcScore, isGameOver, dropOjama,
} from "./board";
import { BOARD_COLS } from "./types";

export type Action =
  | { type: "START" }
  | { type: "PAUSE" }
  | { type: "MOVE_LEFT" }
  | { type: "MOVE_RIGHT" }
  | { type: "ROTATE_CW" }
  | { type: "ROTATE_CCW" }
  | { type: "SOFT_DROP" }
  | { type: "HARD_DROP" }
  | { type: "TICK" }        // gravity tick from game loop
  | { type: "RESOLVE" }     // chain resolution step

export function initialState(): GameState {
  return {
    board: emptyBoard(),
    current: null,
    next: randomPair(),
    score: 0,
    level: 1,
    chains: 0,
    totalChains: 0,
    status: "idle",
    clearedGroups: [],
    clearedOjama: [],
    ojamaPending: 0,
  };
}

function spawnNext(state: GameState): GameState {
  const board = state.board;
  if (isGameOver(board)) {
    return { ...state, status: "gameover", current: null };
  }
  return {
    ...state,
    current: { ...state.next, col: 2, row: 1, orientation: 0 },
    next: randomPair(),
    chains: 0,
    status: "playing",
  };
}

function tryMove(
  state: GameState,
  dr: number, dc: number, newOrientation?: Orientation
): GameState {
  if (!state.current || state.status !== "playing") return state;
  const p = state.current;
  const orientation = newOrientation ?? p.orientation;
  const newRow = p.row + dr;
  const newCol = p.col + dc;
  if (!isValidPosition(state.board, newRow, newCol, orientation)) return state;
  return { ...state, current: { ...p, row: newRow, col: newCol, orientation } };
}

function rotateCW(state: GameState): GameState {
  if (!state.current) return state;
  const p = state.current;
  const newOri = ((p.orientation + 1) % 4) as Orientation;
  // wall kick: try current col, then ±1
  for (const dc of [0, 1, -1]) {
    if (isValidPosition(state.board, p.row, p.col + dc, newOri)) {
      return { ...state, current: { ...p, col: p.col + dc, orientation: newOri } };
    }
  }
  return state;
}

function rotateCCW(state: GameState): GameState {
  if (!state.current) return state;
  const p = state.current;
  const newOri = ((p.orientation + 3) % 4) as Orientation;
  for (const dc of [0, -1, 1]) {
    if (isValidPosition(state.board, p.row, p.col + dc, newOri)) {
      return { ...state, current: { ...p, col: p.col + dc, orientation: newOri } };
    }
  }
  return state;
}

function lockPair(state: GameState): GameState {
  if (!state.current) return state;
  let board = placePair(state.board, state.current);
  board = applyGravity(board);

  // drop pending ojama (up to one row at a time)
  let ojamaPending = state.ojamaPending;
  if (ojamaPending > 0) {
    const toDrop = Math.min(ojamaPending, BOARD_COLS);
    board = dropOjama(board, toDrop);
    ojamaPending -= toDrop;
  }

  const groups = findClearGroups(board);
  if (groups.length > 0) {
    const ojama = findAdjacentOjama(board, groups);
    return {
      ...state,
      board,
      current: null,
      clearedGroups: groups,
      clearedOjama: ojama,
      chains: state.chains + 1,
      totalChains: state.totalChains + 1,
      ojamaPending,
      status: "clearing",
    };
  }
  return spawnNext({ ...state, board, current: null, ojamaPending });
}

function hardDrop(state: GameState): GameState {
  if (!state.current) return state;
  let s = state;
  while (true) {
    const next = tryMove(s, 1, 0);
    if (next === s) break;
    s = next;
  }
  return lockPair(s);
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "START":
      return spawnNext({ ...initialState(), status: "playing" });
    case "PAUSE":
      if (state.status === "playing") return { ...state, status: "paused" };
      if (state.status === "paused") return { ...state, status: "playing" };
      return state;
    case "MOVE_LEFT":
      return tryMove(state, 0, -1);
    case "MOVE_RIGHT":
      return tryMove(state, 0, 1);
    case "ROTATE_CW":
      return rotateCW(state);
    case "ROTATE_CCW":
      return rotateCCW(state);
    case "SOFT_DROP":
      return tryMove(state, 1, 0);
    case "HARD_DROP":
      return hardDrop(state);
    case "TICK": {
      if (state.status !== "playing" || !state.current) return state;
      const moved = tryMove(state, 1, 0);
      if (moved !== state) return moved;
      return lockPair(state);
    }
    case "RESOLVE": {
      if (state.status !== "clearing") return state;
      const gained = calcScore(state.clearedGroups, state.chains);
      const score = state.score + gained;
      // accumulate ojama: 70 pts = 1 cell (capped at 30 per chain)
      const ojamaPending = state.ojamaPending + Math.min(30, Math.floor(gained / 70));
      const cleared = clearGroups(state.board, state.clearedGroups, state.clearedOjama);
      const afterGravity = applyGravity(cleared);
      const newGroups = findClearGroups(afterGravity);
      if (newGroups.length > 0) {
        const newOjama = findAdjacentOjama(afterGravity, newGroups);
        return {
          ...state,
          board: afterGravity,
          score,
          ojamaPending,
          clearedGroups: newGroups,
          clearedOjama: newOjama,
          chains: state.chains + 1,
          totalChains: state.totalChains + 1,
        };
      }
      const level = Math.floor(score / 3000) + 1;
      return spawnNext({
        ...state,
        board: afterGravity,
        score,
        level,
        ojamaPending,
        clearedGroups: [],
        clearedOjama: [],
      });
    }
    default:
      return state;
  }
}
