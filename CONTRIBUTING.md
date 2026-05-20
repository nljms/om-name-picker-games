# Contributing

Thanks for your interest in improving Name Picker Games! This is a small, no-build static project — anyone with a browser and a text editor can contribute.

## Getting started

1. **Fork** the repo and clone your fork.
2. **Open `Name Picker.html`** in a modern browser. For best results, serve the directory with a tiny HTTP server so the browser can fetch sibling `.jsx`/`.css` files cleanly:
   ```
   python3 -m http.server 8000
   # then visit http://localhost:8000/Name%20Picker.html
   ```
3. **Edit** any `.jsx`, `.css`, or `.html` file and refresh the browser. No build step, no install.

## Ways to contribute

- **Bug reports** — open an issue with steps to reproduce, the browser you're using, and a screenshot if visual.
- **New picker modes** — follow the structure of `magic-hat.jsx` / `duck-race.jsx` / `rps.jsx`, add the script tag to `Name Picker.html`, and wire it into the mode switcher in `app.jsx`.
- **New presets** — add an entry to `PRESETS` in `picker-shared.jsx`. Keep names generic or fictional — don't commit real people's names into a default preset.
- **Themes** — add a palette to `PALETTES` in `app.jsx`. Five tokens: `accent`, `hover`, `bright`, `soft`, `tint`.
- **Polish** — animations, accessibility, sound design, keyboard shortcuts. The bar is "would a real audience enjoy this?"

## Code style

- Match the existing style in surrounding code.
- No new dependencies unless absolutely necessary — keep the no-build, CDN-only setup.
- Don't add real people's names to default presets, screenshots, or commit messages.
- Keep the three pickers consistent: the side panel, history, tweaks panel, and avatar system are shared.
- Read `CLAUDE.md` for architecture notes (especially the **pending-removal pattern** — it's easy to break).

## Pull request checklist

- [ ] I tested the change in at least one modern browser (Chrome, Firefox, or Safari).
- [ ] Switching between Magic Hat / Duck Race / RPS still works and preserves the name list.
- [ ] "Remove winner" still removes the loser even when I click *Throw/Draw/Race again* quickly.
- [ ] No real personal names were added to default presets.
- [ ] No new build step or runtime dependency.

## Reporting security issues

Please don't open a public issue for security problems. Email the maintainers privately first.
