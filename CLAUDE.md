# Name Picker Games

A browser-based name picker built for team standups, classrooms, and giveaways. Three picker modes share a common name list, history, and tweaks panel.

## How to run

Open `Name Picker.html` directly in a modern browser. There is no build step — React 18, ReactDOM, and Babel Standalone are loaded from a CDN and the `.jsx` files are transpiled in the browser.

```
# from the repo root, any of these work
open "Name Picker.html"            # macOS
xdg-open "Name Picker.html"        # Linux
python3 -m http.server 8000        # then visit http://localhost:8000/Name%20Picker.html
```

A static file server is recommended if your browser blocks `file://` requests for the sibling `.jsx`/`.css` files.

## File layout

- `Name Picker.html` — entry point. Loads tokens, styles, and all picker scripts in order.
- `tokens.css` — design tokens (colors, spacing, typography).
- `pickers.css` — component styles for every picker mode and the side panel.
- `picker-shared.jsx` — presets, avatar helpers, `useNames` store, `usePhotos`, `Confetti`, and the shared `NamePanel` (left side: name list, add, paste, remove-winner toggle, history).
- `tweaks-panel.jsx` — floating tweaks panel (palette, preset, suspense, confetti, sound, remove winner) plus `useTweaks` persistence.
- `magic-hat.jsx` — Magic Hat picker. Tap the hat, wand swoops in, hat shakes, name pops up with sparkles + confetti. Has a "Last one standing" easter egg with gold crown, sun-rays, and a fanfare when the final name is drawn (only when *Remove winner* is on).
- `duck-race.jsx` — Duck Race picker. Click a lane during the race to cheer that duck and give it a +60% speed boost for 200ms.
- `rps.jsx` — Rock-Paper-Scissors 1v1 picker. Two random people square off, ties auto-rethrow (and the manual button stays a rematch with the same pair). Audience can vote and cheer with emoji pops. Losers are explicitly excluded from the next round via `recentLosersRef`.
- `app.jsx` — root component. Owns palette/theme, the shared `useNames` store and `usePhotos`, the mode switcher, and the tweaks panel wiring.

## Architecture notes

- **No bundler.** Scripts are loaded as `<script type="text/babel">` in HTML order. New `.jsx` files must be added to `Name Picker.html` and any symbols they export are top-level globals.
- **Shared state.** The `useNames` store and `usePhotos` live in `app.jsx` so switching modes preserves the name list, drawn state, and uploaded avatars.
- **Pending-removal pattern.** Each picker tracks a `pendingRemovalRef` so that clicking "Throw/Draw/Race again" before the 1.4s grace period **flushes** the removal (instant) instead of cancelling it. Don't replace this with a plain `setTimeout` — losers will fail to clear from the list.
- **Avatars.** Default to Slack-style colored initials hashed per name. Click an avatar to upload a photo, or drag-drop an image onto it. Photos persist in `localStorage` under `name-picker-photos-v1`.
- **Tweaks defaults** live inside an `/*EDITMODE-BEGIN*/.../*EDITMODE-END*/` block in `app.jsx` — these markers are used by tooling and should be preserved.

## Conventions

- **Default preset names are generic placeholders** (`Alex Morgan`, `Riley Chen`, etc.). Do not commit real people's names into the default presets — users should add their own team via the side panel.
- Keep the three pickers visually consistent — they all share `pickers.css`, the side panel, history, and the tweaks panel. New picker modes should follow the same pattern.
- React 18 + classic `React.createElement` JSX. No hooks libraries, no router.
