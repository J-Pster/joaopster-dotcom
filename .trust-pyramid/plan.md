# Trust pyramid plan: joaopster-dotcom

Source: `.trust-pyramid/audit/REPORT.md` and `owner-decisions.md`. One lane (single repo). Each step needs the owner's approval of order and scope before it starts.

## Step 1. Typecheck becomes part of "done" (C4, C5)
- Context: `npm run build` exits 0 while `tsc --noEmit` exits 1 with 6 errors in 5 files.
- Task: fix the 6 errors (under 20, no freeze); add `npm run typecheck` (`tsc --noEmit`, per O3) and a `verify` script = typecheck + build.
- Done when: `npm run verify` exits 0; adding `const x: number = "a"` in `src/` makes it exit non-zero.

## Step 2. Gate with ratchet (ratchet-gate, pattern adapter)
- Context: no linter, no hooks, no gate.
- Task: vendor the trust kit in `tools/trust-kit/`, enable pattern rules D2 (no em dash in `src/**`, `scripts/**`), C2 (no raster images in `public/` except icons), C3 (no `style={{`), A2 (staged `.env`, `.dev.vars`, `.claude/settings.json`), D1 (hex literal outside `global.css`, exemptions per O5); freeze once; wire `.githooks/` via `prepare` (O2).
- Done when: `prove-gate` table green, `git config core.hooksPath` = `.githooks`, `debt:` line recorded (expected: D1 only).

## Step 3. CI verify job (C6, O4)
- Task: `.github/workflows/verify.yml` on push to master and PRs, full history, runs `npm run verify` and the gate.
- Done when: one green run linked; a branch with a deliberate violation shows red.

## Step 4. Prose shrink and contradictions (Wave D)
- Task: CLAUDE.md: drop Serena (O7), fix post path (C1b), replace enforced rules with pointers, add `## Rule table`; delete `.claude/rules/build-verification.md` once CI enforces it; fix README font; em dashes in DESIGN.md/CLAUDE.md per O8.
- Done when: `rule-table-check.mjs` exits 0; before and after line counts in the ledger.

## Step 5. Burn-down and upkeep (Wave C)
- Task: D1 hex baseline shrinks by slices via `/ratchet-burndown` (owner runs it); `codify-correction` on every new correction.

## Out of scope unless the owner says so
- A1 agent guard (O1: BidChex-only by the 2026-11-29 decision).
- L3 tests (contrast test D5, course store contract): after step 5.

## Status (2026-11-30)
Steps 1 to 5 done (see ledger.md). Burn-down left 13 frozen hits, all intentional (verbatim quotes, bad-writing examples, meta theme-color). Open: required status checks `Lint` and `Verify` in GitHub settings; the first CI run after a push.
