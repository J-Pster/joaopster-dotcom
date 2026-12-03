# Blog drafts

Work-in-progress posts live here, one folder per slug:

```text
drafts/
  <slug>/
    pt.md
    en.md
    es.md
    assets/
    research.txt
    HANDOFF.md
```

## How it works

- **Tracked in git, safe to push.** Drafts are committed and pushed to the remote repository like any other file, so work in progress is backed up across machines and sessions.
- **Never published to the site.** Astro only reads `src/content/blog/` (configured in `src/content.config.ts`), so files in `drafts/` never enter the build, routes, RSS feed, sitemap, or search index.
- **Publishing a draft.** Once approved, the final Markdown files move to `src/content/blog/{pt,en,es}/<slug>.md` with the real `pubDate`, images move to `src/assets/blog/<slug>/` (referenced as `../../../assets/blog/<slug>/<file>`), and the draft folder can be removed.
