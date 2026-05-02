# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
```

## Architecture

Next.js 16 App Router project with TypeScript, Tailwind CSS v4, and React 19.

- `src/app/` — App Router pages and layouts. `layout.tsx` is the root shell; `page.tsx` is the home route.
- `src/app/globals.css` — Tailwind v4 entry (`@import "tailwindcss"`). Theme tokens defined via `@theme inline`.
- Path alias `@/*` maps to `src/*`.

### Tailwind v4 notes
- No `tailwind.config.js` — configuration is done inside CSS via `@theme`.
- PostCSS plugin is `@tailwindcss/postcss`, not `tailwindcss`.

## Game: Puyo Puyo

The main feature is a Puyo Puyo game implemented as client-side React components under `src/app/` and `src/components/`.

Key files:
- `src/components/PuyoGame.tsx` — root game component, holds all state
- `src/lib/puyo/` — pure game logic (board, gravity, chain detection, scoring)
- `src/lib/puyo/types.ts` — shared types (`Cell`, `Puyo`, `GameState`, etc.)
