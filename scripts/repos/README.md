# `/repos` Card Banner Generator

Deterministic Satori + Sharp generator for the showcase banners displayed on `/repos`.
Uses the repository's bundled `@fontsource/inter` and `@fontsource/jetbrains-mono` fonts and local raw assets in `sources/`.

## Formats

| Group | Aspect Ratio | Dimensions | Output Pattern |
|---|---|---|---|
| **Pinned Top 3** (`pinned`) | `16:9` | `1600x900` | `src/assets/repos/<slug>-showcase.png` |
| **Secondary Grid** (`more`) | `22:10` | `1100x500` | `src/assets/repos/<slug>-card.png` |

## Commands

```bash
# Re-render all cards
npm run repos:cards

# Render only one group
npm run repos:cards -- --only=pinned
npm run repos:cards -- --only=more

# Render a single repository card
npm run repos:cards -- --slug=usb-dashboard
```

## Adding a New Repository Banner

1. Drop any raw logo or app screenshot into `scripts/repos/sources/`.
2. Add a new entry to `CARDS` in `scripts/repos/render-cards.mjs` using `pinnedFrame` (`16:9`) or `moreCanvas` (`22:10`).
3. Keep inner tiles sized with `flex: 1` and explicit `gap` (never fixed pixel widths plus padding, which collapse horizontal gutters in Satori) and avoid root-level padding on the outer canvas.
4. Run `npm run repos:cards -- --slug=<your-slug>`.
5. Import the generated PNG in `src/data/repos.ts` with `fit: 'cover'`.
