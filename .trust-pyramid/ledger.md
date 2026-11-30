# Ledger: joaopster-dotcom

## 2026-11-30, phase 0 and 1
- detect-stack: `.trust-pyramid/detect-stack.json` (Astro/TS, npm, no linter, no tests, no hooks, CI github-actions).
- Verify command: `npm run build` exit 0. `tsc --noEmit` exit 1, 6 errors (`audit/tsc.log`).
- Audit: 17 rows (1 enforced, 4 partial, 6 none, 4 prose-by-design, 2 stale or dead), 8 owner decisions. `audit/REPORT.md`.
- Not verified: `astro check` (not installed); visual rules D3 to D5.
- Known-uncovered: whole repo (no gate yet).
- Owner gates: João.

## 2026-11-30, owner decisions
- Plan approved (steps 1 to 4 now). O5: exempt renderOgImage.ts, topics.ts, LanguageFlag.astro, freeze the rest. O1: no agent guard (BidChex-only). Package install approved: `npm install` (pdf-lib was missing from node_modules) and fflate ^0.8.3 (0.7.3 has no types in `exports`).

## Step 1, typecheck
- Fixed the 6 tsc errors (catalog.ts, readerTools.ts `hidden !== false`; tour.ts void arrow; zip.ts `Uint8Array<ArrayBuffer>`; fflate 0.8.3; pdf-lib installed).
- `npm run typecheck` exit 0; `npm run verify` exit 0. Negative proof: `const x: number = "a"` in src/lib makes typecheck exit 1.
- zipFolder after the fflate bump: same bytes twice (deterministic), unzips to 10 entries, ArrayBuffer-backed.

## Step 2, gate
- trust-kit 0.2.0 vendored (sha256 82776994e0bb), adapter pattern, hooks `.githooks` (`git config core.hooksPath` = `.githooks`), CI `.github/workflows/trust-lint.yml` job `Lint`.
- Rules: text/no-em-dash, design/no-inline-hex-color (3 exemptions), css/no-css-in-js, secret/no-literal-key. Template rule text/no-literal-account-id dropped before the first commit (no IaC here).
- debt after the CLAUDE.md rewrite: 238 violations across 2 rules (162 em dash, 76 hex). css/no-css-in-js and secret/no-literal-key: 0 hits.
- prove-gate: 21 passed, 0 failed, 2 not applicable (disable-comment, format).
- Per-rule proofs (new file, `ratchet --mode=check` exit 1): hex `#ff0000` in a style block, `style={{...}}`, an `sk-ant-` literal, an em dash in a .ts string. Near-miss: `href="#add"`, `href="#feed"` exit 0.
- `sh scripts/lint/run.sh pre-push` exit 0; `verify-vendor` exit 0.

## Step 3, CI verify
- `.github/workflows/verify.yml` job `Verify` (npm ci + npm run verify) on push to master and PRs. Not run yet: needs a push.

## Step 4, prose
- CLAUDE.md 58 -> 67 lines (Serena line removed, post path fixed, Rule table added, 13 em dashes removed). `rule-table-check.mjs` exit 0 (10 rules: 7 enforced, 1 partial, 2 prose-by-design).
- `.claude/rules/build-verification.md` points to `npm run verify`; README font fixed (Inter, JetBrains Mono).

## Not verified
- CI runs (Lint, Verify): nothing pushed. Required status checks for `Lint` and `Verify`: manual GitHub setting.
- A real commit through the pre-commit and commit-msg hooks (no commit was requested).
- `.astro` props typing (`astro check` not installed): partial.
- Images in `public/` (C2): no check, 0 cases today.

## Review (pyramid-reviewer, lens gate-bypass, 1 round)
- Fixed: em dash rule widened (.tsx .jsx .cjs .mts .cts .txt .svg .jsonc .webmanifest .yaml .toml .sql); hex rule widened to .tsx .jsx .js .mjs .mdx .html in src; css rule now `style\s*=\s*\{\s*\{`; protectedConfigGlobs cover the catalog, .githooks, scripts/lint and both workflows; verify.yml has workflow_dispatch; secret row marked partial (5 key shapes); hex limits written in the catalog.
- Proofs after the fixes: `style = { {...} }` exit 1, hex in .tsx exit 1, em dash in .jsonc exit 1; prove-gate 21 passed; pre-push exit 0; rule-table-check exit 0 (6 enforced, 2 partial, 2 prose-by-design); debt unchanged at 238.
- Not done: CODEOWNERS (single-owner repo, it adds nothing without required code-owner reviews). No second review round: the fixes are covered by the deterministic probes above.

## Step 5, burn-down and closing the partial rows (owner: "faz tudo")
- Hex: 76 -> 1. 15 new tokens in global.css, each equal to the hex it replaced; `src/components/_archive/` deleted (unused). Left frozen: `BaseHead.astro` `<meta name="theme-color">` (an attribute cannot read var()).
- Em dash: 162 -> 12. DESIGN.md, .docs/*.md rewritten. Left frozen on purpose: verbatim S-1 quote (3 blog posts, 1 research note) and the "wrong" examples in `.claude/pesquisas/padroes-ia-achados-brutos.md`.
- debt: 13 violations across 2 rules (from 251).
- `typescript` was not a dependency (the earlier `tsc` came from a global TS 7); added `typescript@^6` and `@astrojs/check`; `typecheck` is now `astro check` (304 files, 0 errors). Negative proofs: type error in .astro, src .ts and scripts .ts each exit 1.
- `astro check` found 9 errors in HeroSection.astro: motion v12 ignored `stagger({ start })` and `easing`; fixed to `startDelay` and `ease`.
- New checks in `npm run verify`: `scripts/checks/public-images.mjs` and `scripts/checks/astro-props.mjs`; each passes clean and fails on a deliberate violation. `scripts/checks/` added to protectedConfigGlobs.
- Browser check (astro dev, home): logo fill rgb(0,0,0) / stroke white, new tokens resolve, hero animations end at opacity 1, screenshot visually unchanged.
- `npm run verify` exit 0; prove-gate 21 passed; pre-push exit 0; verify-vendor exit 0; rule-table-check exit 0 (8 enforced, 1 partial, 1 prose-by-design).

## Review of the step 5 delta (pyramid-reviewer, 1 round)
- No blocker. Fixed: astro-props now reads only frontmatter code without comments (proofs: Props only in a comment exit 1, Astro.props only in a comment exit 0, plain missing Props exit 1); Rule table row says `.astro`.
- fflate 0.7.3 -> 0.8.3 changes the zip bytes (245131 vs 245128 on the same 121 files). Accepted: the next `courses:publish` gives each course one new version (the version already changes with the renderer); offline readers download it again once; old versions stay in R2 for rollback.
