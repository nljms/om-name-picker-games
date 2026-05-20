# Name Picker Games

A modern, interactive name picker for team standups, classrooms, and giveaways. Three picker modes in one app — pick a name with a 🎩 Magic Hat draw, a 🦆 Duck Race the audience can cheer for, or a ✊ Rock-Paper-Scissors 1v1 where the loser presents.

Built with **Vite + React + TypeScript** and styled with **Tailwind CSS + shadcn/ui**. **pnpm** is the supported package manager.

## Run it

```
pnpm install
pnpm dev
```

Then open the URL Vite prints (http://localhost:5173 by default).

```
pnpm build       # production bundle to dist/
pnpm preview     # serve dist/
pnpm typecheck   # tsc -b --noEmit
```

## Modes

- **🎩 Magic Hat** — tap the hat, wand swoops in, hat shakes, name pops up with sparkles and confetti. Final name draws a gold "Last one standing" easter egg.
- **🦆 Duck Race** — ducks race across the screen. Click any lane to cheer that duck and give it a real speed boost.
- **✊ Rock Paper Scissors** — two random people square off, ties auto-rethrow, audience can vote and cheer. Loser presents.

All modes share a names list, history, palette, suspense slider, confetti toggle, sound toggle, and a *Remove winner* option so no one gets picked twice.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Bug reports, new picker modes, and new themes are all welcome.

## Project notes for Claude / coding agents

See [CLAUDE.md](./CLAUDE.md) for architecture, file layout, and conventions.
