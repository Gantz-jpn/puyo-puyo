"use client";
import dynamic from "next/dynamic";

const PuyoGame = dynamic(() => import("./PuyoGame"), { ssr: false });

export default function GameWrapper() {
  return <PuyoGame />;
}
