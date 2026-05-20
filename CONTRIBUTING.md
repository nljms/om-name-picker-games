# Contributing

Thanks for your interest in improving Name Picker Games!

## Getting started

1. **Fork** the repo and clone your fork.
2. **Install pnpm** if you don't have it: https://pnpm.io/installation
3. **Install dependencies and start the dev server**:
   ```
   pnpm install
   pnpm dev
   ```
   Then open the URL Vite prints (http://localhost:5173 by default).

## Ways to contribute

- **Bug reports** — open an issue with steps to reproduce, the browser you're using, and a screenshot if visual.
- **New picker modes** — add a new file under `src/pickers/`, then wire it into the `<Tabs>` switcher in `src/App.tsx`. Follow the structure of `MagicHat.tsx` / `DuckRace.tsx` / `RockPaperScissors.tsx`.
- **New presets** — add an entry to `PRESETS` in `src/lib/presets.ts`. Keep names generic or fictional — don't commit real people's names into a default preset.
- **Themes** — add a palette to `PALETTES` in `src/lib/presets.ts`. Five tokens: `accent`, `hover`, `bright`, `soft`, `tint`.
- **Polish** — animations, accessibility, sound design, keyboard shortcuts. The bar is "would a real audience enjoy this?"

## Code style

- **Use shadcn/ui** for any new UI control. Primitives live in `src/components/ui/` — if you need one that isn't there, copy the canonical file from https://ui.shadcn.com/docs/components.
- **Tailwind utility classes** for styling, not plain CSS. Game-specific keyframes live in `tailwind.config.js`.
- **TypeScript** is in loose mode — write types where they help, don't over-engineer.
- **Path alias**: import from `@/*` (= `src/*`), not relative `../../`.
- Match the existing style in surrounding code. No new runtime dependencies unless absolutely necessary.
- Don't add real people's names to default presets, screenshots, or commit messages.
- Read `CLAUDE.md` for architecture notes — especially the **pending-removal pattern** and **RPS loser exclusion**, which are easy to break.

## Before you push

```
pnpm typecheck
pnpm build
```

Both must pass. The build output goes to `dist/`.

## Pull request checklist

- [ ] `pnpm typecheck` passes.
- [ ] `pnpm build` succeeds.
- [ ] I tested the change in at least one modern browser.
- [ ] Switching between Magic Hat / Duck Race / RPS still works and preserves the name list.
- [ ] "Remove winner" still removes the loser even when I click *Throw/Draw/Race again* quickly.
- [ ] No real personal names were added to default presets.
- [ ] No new runtime dependencies (or, if needed, a short justification in the PR description).

## Reporting security issues

Please don't open a public issue for security problems. Email the maintainers privately first.
