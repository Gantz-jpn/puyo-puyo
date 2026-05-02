import {
  Board, Cell, FallingPair, Orientation,
  BOARD_COLS, BOARD_ROWS, PUYO_COLORS, PuyoColor,
} from "./types";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function emptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(null));
}

export function randomColor(): PuyoColor {
  return PUYO_COLORS[Math.floor(Math.random() * PUYO_COLORS.length)];
}

export function randomPair(): FallingPair {
  return {
    color1: randomColor(),
    color2: randomColor(),
    col: 2,
    row: 1,
    orientation: 0,
  };
}

/** Returns [row2, col2] of the satellite given pivot position and orientation */
export function satellitePos(
  row: number, col: number, orientation: Orientation
): [number, number] {
  if (orientation === 0) return [row - 1, col];
  if (orientation === 1) return [row, col + 1];
  if (orientation === 2) return [row + 1, col];
  return [row, col - 1];
}

export function isValidPosition(
  board: Board, row: number, col: number,
  orientation: Orientation
): boolean {
  const inBounds = (r: number, c: number) =>
    r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS;
  const empty = (r: number, c: number) => board[r][c] === null;
  const [r2, c2] = satellitePos(row, col, orientation);
  return (
    inBounds(row, col) && empty(row, col) &&
    inBounds(r2, c2) && empty(r2, c2)
  );
}

export function placePair(board: Board, pair: FallingPair): Board {
  const next = board.map(r => [...r]);
  const [r2, c2] = satellitePos(pair.row, pair.col, pair.orientation);
  next[pair.row][pair.col] = pair.color1;
  next[r2][c2] = pair.color2;
  return next;
}

export function applyGravity(board: Board): Board {
  const next = board.map(r => [...r]);
  for (let c = 0; c < BOARD_COLS; c++) {
    const column: Cell[] = [];
    for (let r = BOARD_ROWS - 1; r >= 0; r--) {
      if (next[r][c] !== null) column.push(next[r][c]);
    }
    for (let r = BOARD_ROWS - 1; r >= 0; r--) {
      next[r][c] = column[BOARD_ROWS - 1 - r] ?? null;
    }
  }
  return next;
}

/** Returns groups of connected same-color cells with size >= 4 (ojama excluded) */
export function findClearGroups(board: Board): { row: number; col: number }[][] {
  const visited = Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(false));
  const groups: { row: number; col: number }[][] = [];
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      if (visited[r][c] || board[r][c] === null || board[r][c] === "ojama") continue;
      const color = board[r][c];
      const group: { row: number; col: number }[] = [];
      const queue = [[r, c]];
      visited[r][c] = true;
      while (queue.length) {
        const [cr, cc] = queue.shift()!;
        group.push({ row: cr, col: cc });
        for (const [dr, dc] of dirs) {
          const nr = cr + dr, nc = cc + dc;
          if (nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS &&
              !visited[nr][nc] && board[nr][nc] === color) {
            visited[nr][nc] = true;
            queue.push([nr, nc]);
          }
        }
      }
      if (group.length >= 4) groups.push(group);
    }
  }
  return groups;
}

/** Returns ojama cells adjacent to any cell in cleared groups */
export function findAdjacentOjama(
  board: Board,
  groups: { row: number; col: number }[][]
): { row: number; col: number }[] {
  const clearedSet = new Set(
    groups.flatMap(g => g.map(({ row, col }) => `${row},${col}`))
  );
  const found = new Set<string>();
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const group of groups) {
    for (const { row, col } of group) {
      for (const [dr, dc] of dirs) {
        const nr = row + dr, nc = col + dc;
        const key = `${nr},${nc}`;
        if (
          nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS &&
          board[nr][nc] === "ojama" &&
          !clearedSet.has(key) && !found.has(key)
        ) {
          found.add(key);
        }
      }
    }
  }
  return Array.from(found).map(k => {
    const [row, col] = k.split(",").map(Number);
    return { row, col };
  });
}

/** Drop `count` ojama cells into random columns from the top */
export function dropOjama(board: Board, count: number): Board {
  const next = board.map(r => [...r]);
  const cols = shuffle(Array.from({ length: BOARD_COLS }, (_, i) => i));
  const selected = cols.slice(0, Math.min(count, BOARD_COLS));
  for (const c of selected) {
    next[0][c] = "ojama";
  }
  return applyGravity(next);
}

export function clearGroups(
  board: Board,
  groups: { row: number; col: number }[][],
  ojama: { row: number; col: number }[] = []
): Board {
  const next = board.map(r => [...r]);
  for (const group of groups) {
    for (const { row, col } of group) {
      next[row][col] = null;
    }
  }
  for (const { row, col } of ojama) {
    next[row][col] = null;
  }
  return next;
}

export function calcScore(groups: { row: number; col: number }[][], chain: number): number {
  const totalPuyos = groups.reduce((s, g) => s + g.length, 0);
  const chainBonus = [0, 0, 8, 16, 32, 64, 96, 128, 160, 192, 224, 256][Math.min(chain, 11)];
  const colorBonus = Math.min(groups.length - 1, 4) * 3;
  const groupBonus = groups.reduce((s, g) => s + Math.max(0, g.length - 4) * 2, 0);
  return Math.max(1, chainBonus + colorBonus + groupBonus) * totalPuyos * 10;
}

export function isGameOver(board: Board): boolean {
  return board[1][2] !== null || board[1][3] !== null;
}
