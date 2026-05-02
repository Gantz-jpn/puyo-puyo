"use client";
import { PuyoColor } from "@/lib/puyo/types";

const COLOR_MAP: Record<PuyoColor, { bg: string; shadow: string; shine: string }> = {
  red:    { bg: "bg-red-500",    shadow: "shadow-red-700/60",    shine: "from-red-300" },
  green:  { bg: "bg-emerald-500",shadow: "shadow-emerald-700/60",shine: "from-emerald-300" },
  blue:   { bg: "bg-blue-500",   shadow: "shadow-blue-700/60",   shine: "from-blue-300" },
  yellow: { bg: "bg-yellow-400", shadow: "shadow-yellow-600/60", shine: "from-yellow-200" },
  purple: { bg: "bg-purple-500", shadow: "shadow-purple-700/60", shine: "from-purple-300" },
};

interface Props {
  color: PuyoColor | "ojama";
  size?: number;
  flash?: boolean;
  ghost?: boolean;
}

export default function PuyoCell({ color, size = 40, flash = false, ghost = false }: Props) {
  if (color === "ojama") {
    return (
      <div
        style={{ width: size, height: size }}
        className={`
          relative rounded-full flex items-center justify-center
          bg-gray-400 shadow-lg shadow-gray-700/60
          ${ghost ? "opacity-30" : "opacity-100"}
          ${flash ? "animate-ping" : ""}
          transition-all duration-100
        `}
      >
        <div className="absolute top-1 left-2 w-2/5 h-1/3 rounded-full bg-gradient-to-br from-gray-200 to-white/0 opacity-60" />
        {/* × eyes */}
        <div className="relative flex gap-[5px] mt-1">
          {[0, 1].map((i) => (
            <svg key={i} viewBox="0 0 10 10" style={{ width: size * 0.18, height: size * 0.18 }}>
              <line x1="1" y1="1" x2="9" y2="9" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="9" y1="1" x2="1" y2="9" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          ))}
        </div>
      </div>
    );
  }

  const c = COLOR_MAP[color];
  return (
    <div
      style={{ width: size, height: size }}
      className={`
        relative rounded-full flex items-center justify-center
        ${c.bg} shadow-lg ${c.shadow}
        ${ghost ? "opacity-30" : "opacity-100"}
        ${flash ? "animate-ping" : ""}
        transition-all duration-100
      `}
    >
      <div className={`
        absolute top-1 left-2 w-2/5 h-1/3 rounded-full
        bg-gradient-to-br ${c.shine} to-white/0 opacity-70
      `} />
      <div className="relative flex gap-[3px] mt-1">
        <div className="w-[5px] h-[5px] rounded-full bg-black/80" />
        <div className="w-[5px] h-[5px] rounded-full bg-black/80" />
      </div>
    </div>
  );
}
