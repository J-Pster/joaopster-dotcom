<!-- GENERATED FILE: do not edit by hand. Regenerate with `node tools/trust-kit/rules-doc.mjs --write`. -->

# Trust rules

Every rule the gate enforces, what it flags and why it exists. Generated from the kit rule catalog, `trust-rules.catalog.json`, the comments in the lint configs and the baselines. Regenerate with `node tools/trust-kit/rules-doc.mjs --write`; `tools/trust-kit/rules-doc.mjs --check` fails when this file is stale, and the gate runs that check.

Kit version: 0.2.0

## Gate configs

| Adapter | Config | Baseline | Rules | Frozen |
|---|---|---|---|---|
| pattern | `trust-kit.pattern.config.json` | `trust-baseline.pattern.json` | 4 | 13 |

## trust-kit.pattern.config.json (pattern)

Baseline: `trust-baseline.pattern.json`. 4 rules, 13 frozen violations.

| Rule | What it flags | Why | Ticket | Level | Frozen |
|---|---|---|---|---|---|
| `css/no-css-in-js` | An inline style object (style={{ ... }}) in a component. | CLAUDE.md conventions: styles live in the scoped <style> block or in global.css, never CSS-in-JS. |  | L2 | 0 |
| `design/no-inline-hex-color` | A hex color literal in src/ outside the token file src/styles/global.css. | DESIGN.md asks for tokens everywhere, never inline hex, so a color changes in one place. Exempt: the satori OG renderer (no CSS variables), topics.ts (accent data), LanguageFlag.astro (flags). Not detected: rgb(), hsl(), named colors, a hex right after a letter, digit, & or /. |  | L2 | 1 |
| `secret/no-literal-key` | A literal API key (Anthropic, AWS, GitHub) or a private key block in a tracked file. | The repo is public; secrets live in .env, .dev.vars or astro:env secrets. A committed key must be rotated. Covers five key shapes (Anthropic, AWS access key id, GitHub classic and fine-grained tokens, PEM private keys); other providers are not detected. |  | L2 | 0 |
| `text/no-em-dash` | An em dash character in prose, code comments or strings. | The house style is a comma, colon, parentheses or a new sentence; the em dash is a tell of machine-written text. |  | L2 | 12 |
