"use client";
import { useReducer, useEffect, useCallback, useMemo } from "react";
import { reducer, initialState, Action } from "@/lib/puyo/reducer";
import { BOARD_ROWS } from "@/lib/puyo/types";
import PuyoBoard from "./PuyoBoard";
import NextPuyo from "./NextPuyo";

const KEY_MAP: Record<string, Action["type"]> = {
  ArrowLeft:  "MOVE_LEFT",
  ArrowRight: "MOVE_RIGHT",
  ArrowDown:  "SOFT_DROP",
  ArrowUp:    "ROTATE_CW",
  KeyZ:       "ROTATE_CCW",
  KeyX:       "ROTATE_CW",
  Space:      "HARD_DROP",
  KeyP:       "PAUSE",
  Escape:     "PAUSE",
};

export default function PuyoGame() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  const clearedCells = useMemo(() => {
    const set = new Set<string>();
    for (const group of state.clearedGroups) {
      for (const { row, col } of group) {
        set.add(`${row},${col}`);
      }
    }
    for (const { row, col } of state.clearedOjama) {
      set.add(`${row},${col}`);
    }
    return set;
  }, [state.clearedGroups, state.clearedOjama]);

  // game loop
  useEffect(() => {
    if (state.status !== "playing" && state.status !== "clearing") return;
    if (state.status === "clearing") {
      const id = setTimeout(() => dispatch({ type: "RESOLVE" }), 400);
      return () => clearTimeout(id);
    }
    const interval = Math.max(100, 800 - (state.level - 1) * 60);
    const id = setInterval(() => dispatch({ type: "TICK" }), interval);
    return () => clearInterval(id);
  }, [state.status, state.level, state.chains]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = KEY_MAP[e.code];
      if (!action) return;
      e.preventDefault();
      dispatch({ type: action });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onTouch = useCallback((action: Action["type"]) => {
    dispatch({ type: action });
  }, []);

  const isActive = state.status === "playing" || state.status === "clearing" || state.status === "dropping";

  return (
    <div className="flex flex-col items-center gap-6 select-none">
      <h1 className="text-4xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-purple-400 to-cyan-400 drop-shadow-lg">
        PUYO PUYO
      </h1>

      <div className="flex gap-6 items-start">
        {/* Board */}
        <PuyoBoard
          board={state.board}
          current={state.current}
          clearedCells={clearedCells}
        />

        {/* Side panel */}
        <div className="flex flex-col gap-5 min-w-[120px]">
          {/* Score */}
          <Panel label="SCORE">
            <span className="text-2xl font-bold text-yellow-300 tabular-nums">
              {state.score.toLocaleString()}
            </span>
          </Panel>
          <Panel label="LEVEL">
            <span className="text-2xl font-bold text-cyan-300">{state.level}</span>
          </Panel>
          <Panel label="CHAINS">
            <span className="text-2xl font-bold text-pink-300">{state.totalChains}</span>
          </Panel>
          <Panel label="OJAMA">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-300 tabular-nums">
                {state.ojamaPending}
              </span>
              {state.ojamaPending > 0 && (
                <div className="w-5 h-5 rounded-full bg-gray-400 flex items-center justify-center shadow shadow-gray-700/60">
                  <svg viewBox="0 0 20 20" className="w-3 h-3">
                    <line x1="4" y1="4" x2="16" y2="16" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
                    <line x1="16" y1="4" x2="4" y2="16" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>
              )}
            </div>
          </Panel>
          <Panel label="NEXT">
            <div className="flex items-center justify-center min-h-[80px]">
              <NextPuyo pair={state.next} />
            </div>
          </Panel>
        </div>
      </div>

      {/* Chain flash overlay */}
      {state.status === "clearing" && state.chains > 1 && (
        <div className="text-5xl font-black text-yellow-300 animate-bounce drop-shadow-[0_0_20px_rgba(253,224,71,0.8)]">
          {state.chains - 1} CHAIN!
        </div>
      )}

      {/* Mobile controls */}
      <div className="flex gap-3 mt-2 md:hidden">
        {(["MOVE_LEFT", "ROTATE_CCW", "ROTATE_CW", "MOVE_RIGHT"] as const).map((a) => (
          <button
            key={a}
            onPointerDown={() => onTouch(a)}
            className="w-14 h-14 rounded-xl bg-white/10 backdrop-blur text-white font-bold text-xs active:bg-white/30 border border-white/20"
          >
            {a === "MOVE_LEFT" ? "◀" : a === "MOVE_RIGHT" ? "▶" : a === "ROTATE_CW" ? "↻" : "↺"}
          </button>
        ))}
        <button
          onPointerDown={() => onTouch("HARD_DROP")}
          className="w-14 h-14 rounded-xl bg-white/10 backdrop-blur text-white font-bold text-xs active:bg-white/30 border border-white/20"
        >
          ▼▼
        </button>
      </div>

      {/* Overlays */}
      {state.status === "gameover" && (
        <Overlay title="GAME OVER" score={state.score} onStart={() => dispatch({ type: "START" })} />
      )}
      {state.status === "idle" && (
        <Overlay title="PUYO PUYO" score={null} onStart={() => dispatch({ type: "START" })} />
      )}
      {state.status === "paused" && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-10">
          <div className="text-white text-4xl font-black tracking-widest">PAUSED</div>
        </div>
      )}

      {/* Key hints */}
      {isActive && (
        <p className="text-white/30 text-xs">
          ← → move &nbsp;·&nbsp; ↑/X rotate &nbsp;·&nbsp; ↓ soft drop &nbsp;·&nbsp; Space hard drop &nbsp;·&nbsp; P pause
        </p>
      )}
    </div>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 backdrop-blur p-3 flex flex-col gap-1">
      <span className="text-white/40 text-xs font-semibold tracking-widest">{label}</span>
      {children}
    </div>
  );
}

function Overlay({
  title, score, onStart,
}: {
  title: string;
  score: number | null;
  onStart: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-10">
      <div className="flex flex-col items-center gap-6">
        <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-cyan-400">
          {title}
        </h2>
        {score !== null && (
          <p className="text-white text-2xl">
            Score: <span className="text-yellow-300 font-bold">{score.toLocaleString()}</span>
          </p>
        )}
        <button
          onClick={onStart}
          className="px-10 py-4 rounded-2xl text-xl font-black bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-400 hover:to-purple-500 active:scale-95 transition-all shadow-lg shadow-purple-900/50"
        >
          {score !== null ? "RETRY" : "START"}
        </button>
        <p className="text-white/30 text-sm">or press any key</p>
      </div>
    </div>
  );
}
