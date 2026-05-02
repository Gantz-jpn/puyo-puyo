export const BOARD_COLS = 6;
export const BOARD_ROWS = 13; // row 0 is hidden spawn row
export const VISIBLE_ROWS = 12;

export type PuyoColor = "red" | "green" | "blue" | "yellow" | "purple";
export const PUYO_COLORS: PuyoColor[] = ["red", "green", "blue", "yellow", "purple"];

export type Cell = PuyoColor | "ojama" | null;
export type Board = Cell[][];

export type Orientation = 0 | 1 | 2 | 3; // 0=up, 1=right, 2=down, 3=left

export interface FallingPair {
  color1: PuyoColor; // pivot
  color2: PuyoColor; // satellite
  col: number;
  row: number;
  orientation: Orientation;
}

export interface GameState {
  board: Board;
  current: FallingPair | null;
  next: FallingPair;
  score: number;
  level: number;
  chains: number;
  totalChains: number;
  status: "idle" | "playing" | "paused" | "dropping" | "clearing" | "gameover";
  clearedGroups: { row: number; col: number }[][];
  clearedOjama: { row: number; col: number }[];
  ojamaPending: number;
}
