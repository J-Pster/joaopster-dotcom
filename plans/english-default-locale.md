# English as the default locale

Goal: English at the root (`/`, `/blog/`, `/courses/`, `/about/`, `/privacy/`, `/terms/`), Portuguese under `/pt/`
(`/pt/blog/`, `/pt/cursos/`, `/pt/sobre/`, ...), Spanish unchanged under `/es/`. Old URLs answer 301.

## Changes

1. `astro.config.mjs`: `defaultLocale: 'en'`; sitemap lastmod prefix; localized 404 files for `pt` and `es`.
2. Pages: `src/pages/en/*` move to `src/pages/`, the PT root pages (`index`, `404`, `sobre`, `privacidade`,
   `termos`, `rss.xml`, `blog/`, `cursos/`) move to `src/pages/pt/`. Relative imports fixed by depth.
3. One prefix helper in `src/i18n/ui.ts` (`langPrefix`, `defaultLang = 'en'`), used by Header, Footer,
   CTASection, home pages, BlogPost, getLatestPost, switchLocale, BaseHead (hreflang, x-default = EN, feed).
4. Path tables: `catalog.ts` (course roots, skill files), `aboutPath.ts`, `legalUrls.ts`, `NotFound.astro`,
   `offline.ts` and `public/sw.js` (course bases, cache version bump), `llms.txt.ts`, legal texts, `worker.ts`.
5. Redirects (`public/_redirects`, static rules before splats): `/en/*` to `/:splat`, `/cursos/*`, `/sobre/`,
   `/privacidade/`, `/termos/` to `/pt/...`, each PT post `/blog/<slug>/` to `/pt/blog/<slug>/`, old en slug
   rules retargeted. Worker fallback only if `wrangler dev` shows the asset layer skips them for Worker routes.
6. Internal links in posts (PT `/blog/`, `/cursos/` to `/pt/...`; EN `/en/...` to `/...`).
7. Syndication scripts and the blog-writing plugin (URL patterns per language).

Known effect: `/rss.xml` becomes the English feed; the Portuguese feed moves to `/pt/rss.xml`.

## Verify

`npm run build`, `astro check` if present, then `wrangler dev` against the build: every old URL answers 301
to the right page, the new URLs answer 200, hreflang and canonical point at the new paths.
