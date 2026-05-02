"use client";
import { FallingPair } from "@/lib/puyo/types";
import { satellitePos } from "@/lib/puyo/board";
import PuyoCell from "./PuyoCell";

const CELL = 36;

export default function NextPuyo({ pair }: { pair: FallingPair }) {
  const [, , orientation] = [pair.row, pair.col, pair.orientation];
  const positions: [number, number][] = [[1, 1]];
  const [r2, c2] = satellitePos(1, 1, orientation);
  positions.push([r2, c2]);

  const minR = Math.min(...positions.map(([r]) => r));
  const minC = Math.min(...positions.map(([, c]) => c));
  const maxR = Math.max(...positions.map(([r]) => r));
  const maxC = Math.max(...positions.map(([, c]) => c));

  return (
    <div
      className="relative"
      style={{
        width: (maxC - minC + 1) * CELL,
        height: (maxR - minR + 1) * CELL,
      }}
    >
      {positions.map(([r, c], i) => (
        <div
          key={i}
          className="absolute flex items-center justify-center"
          style={{
            left: (c - minC) * CELL,
            top: (r - minR) * CELL,
            width: CELL,
            height: CELL,
          }}
        >
          <PuyoCell
            color={i === 0 ? pair.color1 : pair.color2}
            size={CELL - 4}
          />
        </div>
      ))}
    </div>
  );
}
