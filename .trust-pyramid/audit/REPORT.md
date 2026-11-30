# Trust audit: joaopster-dotcom (2026-11-30)

Not verified by the orchestrator except where noted. Every "Measured" line below was run in this session.

## Measured

- Stack: Astro 6 + TypeScript (strict tsconfig) + MDX, npm, Cloudflare Worker. Single repo. (`detect-stack.json`)
- Prose sources: `CLAUDE.md` (58 lines), `DESIGN.md` (543), `.docs/code-correctness-culture.md` (56), `.docs/ai-software-design-handbook.md` (87), `.claude/rules/build-verification.md` (7), `.claude/voice/*` (writing voice, owned by the blog-writing plugin). `inventory-prose.mjs` found 8 candidate lines; the rest were found by reading.
- Enforcement (`enforcement.json`): no linter, no tests, no git hooks (`core.hooksPath` unset), no gate. CI: 2 workflows (`syndicate.yml`, `newsletter-digest.yml`), neither builds nor checks. One baseline: `.claude/prose-lint-baseline.json` (blog prose lint of the blog-writing plugin, not code).
- Verify command: `npm run build` exit 0 (`.trust-pyramid/verify-build.log`).
- `npx tsc --noEmit -p .` exit 1, **6 errors** in 5 files (`audit/tsc.log`): the build does not type-check, so the strict tsconfig is not enforced.
- Agent settings: `.claude/settings.json` is untracked (gitignored since 5fbd5a6), `bypassPermissions`, no agent hooks, no `permissions.deny`.

## Rules

| # | Rule | Source | Status | Best enforcement | Effort | Risk |
|---|---|---|---|---|---|---|
| C1 | Post frontmatter has `title`, `description`, `pubDate` | CLAUDE.md:28 | **enforced** (zod schema in `src/content.config.ts`, build fails) | L1, done | - | - |
| C1b | Posts live in `src/content/blog/*.md` | CLAUDE.md:28 | stale prose: real layout is `src/content/blog/<lang>/*.md` | fix the sentence | S | L |
| C2 | Optimized images in `src/assets/`, never `public/` | CLAUDE.md:42 | none (0 hits today besides icons) | L2 pattern rule on `public/**/*.{png,jpg,jpeg,webp,avif}` minus icons | S | L |
| C3 | CSS scoped or in `global.css`, no CSS-in-JS | CLAUDE.md:43 | none (0 `style={{` hits) | L2 pattern rule | S | L |
| C4 | TypeScript strict, no `any` | CLAUDE.md:44 | **partial**: tsconfig is strict but nothing runs `tsc`; 6 errors live on master | L2 `tsc --noEmit` (or `astro check`) in verify command, hook and CI; fix the 6 (under 20, no freeze) | S | M |
| C5 | Props typed in every component | CLAUDE.md:44 | partial: same gap as C4 (`astro check` covers `.astro`) | L2 with C4 | S | L |
| C6 | Run `npm run build` before declaring done | CLAUDE.md:45, rules/build-verification.md:6 | **partial**: only prose; no CI job, no hook; deploy builds locally | L2 CI job (build + typecheck) on push to master and PRs, pre-push hook | S | M |
| D1 | Never inline hex, use tokens | DESIGN.md (Iteration Guide 4) | none: ~100 hex literals in 19 files outside `global.css` | L2 pattern rule, ratchet baseline; exempt files that cannot read CSS vars (satori OG render) by owner decision | M | L |
| D2 | No em dash in code, comments, strings | global rule no-em-dash.md | none in repo, **0 hits** in `src/` and `scripts/` code today | L2 `text/no-em-dash` on `src/**`, `scripts/**` (zero baseline) | S | L |
| D3 | Black is the only CTA fill; blue never on a CTA; pills only on badges; CTA radius 8px | DESIGN.md Do/Don't | none | mostly prose-by-design (visual judgment); a narrow pattern on button classes is possible later | M | L |
| D4 | Category accents never as text color, CTA or background | DESIGN.md Category Accents | none | prose-by-design for now; L1 later if accents are only exposed through a component | M | L |
| D5 | Semantic text uses the darker AA variants | DESIGN.md Semantic Text | none | L3 contrast test over tokens (later) | M | L |
| P1 | Serena mandatory, Read/Edit forbidden on `.ts/.tsx/.js` | CLAUDE.md:11 | **dead prose**: Serena was removed 2026-11-27 (global CLAUDE.md, LSP replaces it) | delete, point to LSP | S | M |
| P2 | Use tools before intuition; Context7 before SDK; Exa for web; Filesystem MCP | CLAUDE.md:5,8,15,16 | prose-by-design (tool choice is judgment) | keep, trim | - | - |
| P3 | Correctness culture and design handbook | .docs/*.md | prose-by-design (design judgment), reviewed by the reviewer pass | keep as pointer | - | - |
| A1 | Agent never pushes, commits or deploys (`npm run deploy`, `wrangler deploy`, `courses:publish --remote`) without being asked | global CLAUDE.md section 2 | none in this repo (no guard outside BidChex, owner decision 2026-11-29) | L2 agent guard, **only if the owner reopens that decision** | S | M |
| A2 | Never commit secrets (`.env`, `.dev.vars`, `.claude/settings.json`) | .gitignore, commit 5fbd5a6 | partial: gitignored; `git add -f` still works | L2 pre-commit pattern on staged paths + CI secret scan | S | H |

## Verified false alarms

- "Secrets are committed": `git ls-files` shows only `.env.example`; `.claude/settings.json` is no longer tracked. Residual gap: A2.
- "Em dash all over the code": 0 hits in `src/` and `scripts/` code; the em dashes are in `DESIGN.md` (70), `CLAUDE.md` (13) and 3 blog posts (`anthropic-evil-corp.md` in 3 languages, governed by the blog prose lint).

## Orphans and dead pieces

- `CLAUDE.md:11` (Serena) and the "Serena" reference in the toolkit header: dead tool.
- `.claude/rules/build-verification.md` duplicates `CLAUDE.md:45`.
- `README.md` says the font is Atkinson Hyperlegible; `package.json` and DESIGN.md use Inter: stale README.
- `src/components/_archive/` holds 5 hex hits in archived components: decide delete or exclude.

## Waves

- **Wave B (first, S):** C4/C5 typecheck in the verify command (fix the 6 errors), C6 CI job, D2 em dash rule, C2/C3 pattern rules, A2 staged-secret check.
- **Wave D (S, owner decision):** P1 delete Serena line, C1b fix path, dedupe build rule, decide em dashes in DESIGN.md/CLAUDE.md.
- **Wave C (M, burn-down):** D1 hex tokens frozen in a baseline, shrink by slices.
- **Wave A (S, only on owner yes):** A1 agent guard.
- Prose-by-design kept: P2, P3, D3, D4 (for now).
