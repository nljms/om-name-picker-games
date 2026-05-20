# Name Picker Games

A browser-based name picker built for team standups, classrooms, and giveaways. Three picker modes share a common name list, history, and tweaks panel.

## Stack

- **Vite** (TypeScript, React 18)
- **pnpm** for package management — lock file (`pnpm-lock.yaml`) is committed
- **Tailwind CSS** with the **shadcn/ui** convention (Radix primitives + `cva` + `cn` helper)
- **lucide-react** for icons
- No router, no state library — everything lives in component-local React state hoisted in `App.tsx`

## How to run

```
pnpm install
pnpm dev         # http://localhost:5173
pnpm build       # tsc -b && vite build → dist/
pnpm preview     # serve the built bundle
pnpm typecheck   # tsc -b --noEmit
```

## File layout

```
src/
  main.tsx                       Vite entry — mounts <App /> and imports global CSS
  App.tsx                        Mode switcher, palette/tweaks, hoisted name + photo store
  index.css                      Tailwind layers + shadcn CSS variables + brand tokens
  components/
    ui/                          shadcn primitives (button, dialog, switch, slider,
                                  input, textarea, select, tabs, badge, card, label)
    Avatar.tsx                   Initials/photo circle with click-to-upload
    Confetti.tsx                 Animated celebration particles
    NamePanel.tsx                Side panel: name list, paste modal, settings, history
    StageHeader.tsx              Top-of-stage tag + subtitle + reset button
    TweaksPanel.tsx              Floating settings panel (palette, preset, suspense, etc.)
  pickers/
    MagicHat.tsx                 🎩 Hat + wand + reveal card with "Last one standing" easter egg
    DuckRace.tsx                 🦆 RAF-driven race; click a lane to cheer + boost
    RockPaperScissors.tsx        ✊ 1v1 with audience voting and tie rematches
  hooks/
    useNames.ts                  Names store: add/addMany/remove/reset/recordPick/remaining
    usePhotos.ts                 localStorage-backed photo overrides + image cropper
    useSound.ts                  Web Audio tick/ding/fanfare
  lib/
    utils.ts                     cn() helper (clsx + tailwind-merge)
    presets.ts                   PRESETS, PALETTES, applyPalette()
    avatar.ts                    hashStr, avatarColor, initialsFor
```

## Conventions

- **Default preset names are generic placeholders** (`Alex Morgan`, `Riley Chen`, etc.). Don't commit real people's names into default presets.
- **Use shadcn primitives** for any new UI control. Reach for the Tailwind config / `cva` variants before writing raw CSS.
- **Animations** for game-specific motion live in `tailwind.config.js` `keyframes` / `animation` — that's where `hat-shake`, `wand-tap`, `duck-bob`, `hand-shake`, `confetti-fall`, etc. are defined.
- **Brand palette** is a runtime concern: `--brand`, `--brand-hover`, `--brand-bright`, `--brand-soft`, `--brand-tint` are set on `:root` by `applyPalette()` when the palette tweak changes. Tailwind reads them via `var(--brand)` in `bg-[var(--brand)]` etc., so palette switches just work.
- **Path alias**: `@/*` → `src/*` (configured in `vite.config.ts` + `tsconfig.app.json`).

## Architecture notes

- **Shared state.** `useNames` and `usePhotos` live in `App.tsx` so switching modes preserves the name list, drawn state, and uploaded avatars.
- **Pending-removal pattern.** Each picker tracks a `pendingRemovalRef` so that clicking "Throw/Draw/Race again" before the 1.4s grace period **flushes** the removal (instant) instead of cancelling it. Don't replace this with a plain `setTimeout` — losers will fail to clear from the list.
- **RPS loser exclusion.** The RPS picker uses `recentLosersRef` as a belt-and-suspenders filter on top of `store.remaining`, so a loser is locked out of the very next round even before React commits the picked-state update.
- **Duck race speed.** A `requestAnimationFrame` loop reads `boostsRef.current[name]` each frame; clicking a lane stamps a 200ms boost expiry and the duck gets a +60% multiplier until it passes.
- **TypeScript** runs in loose mode (`strict: false`). Lean on shadcn's typed primitives; add types when they pay for themselves.

## Adding a shadcn component

If you need a primitive that isn't here yet, copy the canonical file from https://ui.shadcn.com/docs/components into `src/components/ui/`. Don't reach for a separate component library.
