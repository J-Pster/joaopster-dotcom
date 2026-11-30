# Owner decisions: joaopster-dotcom

| # | Decision | Recommendation | Default if no answer |
|---|---|---|---|
| O1 | Agent guard here (A1)? Your 2026-11-29 decision keeps the guard BidChex-only. | Keep it BidChex-only; the CI gate and hooks cover code. Reopen only if the agent deploys or pushes without asking here. | No guard |
| O2 | Hook mechanism | `.githooks/` + `core.hooksPath` set by an npm `prepare` script, no new dependency (husky would need an install) | `.githooks/` |
| O3 | Typecheck tool | `tsc --noEmit` now (zero install); `astro check` needs `@astrojs/check` + `typescript` as devDependencies (install) | `tsc --noEmit` |
| O4 | CI verify job on push to master and on PRs (build + typecheck + gate) | Yes | Yes |
| O5 | Hex literals: exempt `src/lib/og/renderOgImage.ts` (satori cannot read CSS vars), `src/lib/blog/topics.ts` (accent data), `LanguageFlag.astro` (flag colors)? | Exempt the three by path in config data, freeze the rest | Freeze all |
| O6 | `src/components/_archive/` | Delete it (git keeps history) | Leave, frozen |
| O7 | Serena line in CLAUDE.md:11 | Replace with a pointer to the LSP rule | Replace |
| O8 | 83 em dashes in DESIGN.md and CLAUDE.md | Rewrite them in the prose shrink phase; lint only code | Leave |
