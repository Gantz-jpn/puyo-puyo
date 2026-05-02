"use client";
import { Board, FallingPair, BOARD_COLS, VISIBLE_ROWS, BOARD_ROWS } from "@/lib/puyo/types";
import { satellitePos, isValidPosition } from "@/lib/puyo/board";
import PuyoCell from "./PuyoCell";

const CELL = 40;

interface Props {
  board: Board;
  current: FallingPair | null;
  clearedCells: Set<string>;
}

function ghostRow(board: Board, pair: FallingPair): number {
  let row = pair.row;
  while (isValidPosition(board, row + 1, pair.col, pair.orientation)) row++;
  return row;
}

export default function PuyoBoard({ board, current, clearedCells }: Props) {
  const overlay: Record<string, { color: string; ghost?: boolean }> = {};

  if (current) {
    const ghost = ghostRow(board, current);
    const [gr2, gc2] = satellitePos(ghost, current.col, current.orientation);
    overlay[`${ghost},${current.col}`] = { color: current.color1, ghost: true };
    overlay[`${gr2},${gc2}`] = { color: current.color2, ghost: true };

    const [r2, c2] = satellitePos(current.row, current.col, current.orientation);
    overlay[`${current.row},${current.col}`] = { color: current.color1 };
    overlay[`${r2},${c2}`] = { color: current.color2 };
  }

  return (
    <div
      className="relative border-2 border-white/20 rounded-lg overflow-hidden"
      style={{
        width: BOARD_COLS * CELL,
        height: VISIBLE_ROWS * CELL,
        background: "linear-gradient(180deg,#0f0c29,#302b63,#24243e)",
      }}
    >

      {/* placed puyos */}
      {board.slice(BOARD_ROWS - VISIBLE_ROWS).map((row, vr) =>
        row.map((cell, c) => {
          if (!cell) return null;
          const key = `${BOARD_ROWS - VISIBLE_ROWS + vr},${c}`;
          return (
            <div
              key={key}
              className="absolute flex items-center justify-center"
              style={{ left: c * CELL, top: vr * CELL, width: CELL, height: CELL }}
            >
              <PuyoCell color={cell as Parameters<typeof PuyoCell>[0]["color"]} flash={clearedCells.has(key)} />
            </div>
          );
        })
      )}

      {/* current / ghost puyos */}
      {Object.entries(overlay).map(([key, { color, ghost }]) => {
        const [r, c] = key.split(",").map(Number);
        const vr = r - (BOARD_ROWS - VISIBLE_ROWS);
        if (vr < 0) return null;
        return (
          <div
            key={`overlay-${key}`}
            className="absolute flex items-center justify-center pointer-events-none"
            style={{ left: c * CELL, top: vr * CELL, width: CELL, height: CELL }}
          >
            <PuyoCell color={color as Parameters<typeof PuyoCell>[0]["color"]} ghost={ghost} />
          </div>
        );
      })}
    </div>
  );
}
