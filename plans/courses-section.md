# Courses section (/cursos)

Goal: publish the AI-made courses from `C:\Users\joaop\Documents\Aprendendo` (AWS SAA-C03, Radio,
Modelagem de Casas, Primeiros Socorros) with an Obsidian-like web reader, a zip download per course,
a "how I build these" page with a downloadable Claude skill, and a mailto to submit a course.

## Decisions
- Raw vaults live in `courses/<slug>/` (copied by `scripts/sync-courses.mjs`, excludes workspace json and
  sync-conflict copies). PT only; nav link points to /cursos in every language.
- Own render pipeline (`src/lib/courses/`): `createMarkdownProcessor` from @astrojs/markdown-remark +
  remark plugin for wikilinks (`[[Note#H|alias]]`, `\|` in tables), relative `.md` links (old format),
  `![[*.base]]` embed -> progress widget, block refs `^id`, Obsidian callouts (`> [!type]-`) -> details.
  Shiki skips mermaid; mermaid renders client-side (CDN, only on pages that have it). No math (prices use `$`).
- URLs: path-based slugs `/cursos/<slug>/<folder>/<file>/`; README.md = folder index; home note =
  `/cursos/<slug>/`; generated glossary index `/cursos/<slug>/glossario/`.
- Lesson = file inside a numbered module folder that is not the module note (same name as folder) or README.
- Reader: left module nav (modules + current module lessons), note, right TOC + backlinks, prev/next,
  "marcar como lida". Hover popover fetches the target page and shows its body (Quartz approach).
- Progress only in localStorage `jp-courses:v1:<slug>` = { read: noteId[], checks: {noteId: idx[]} }.
- Zip: static endpoint `/cursos/<slug>.zip` built with fflate (vault folder name as zip root).
- Skill: `courses/_skill/criar-curso/` (SKILL.md + writing guide), zipped at `/cursos/skill-criar-curso.zip`.

## Steps
1. Sync script + copy vaults.  2. Vault loader + renderer.  3. Note page + layout + nav.
4. Client: popover, progress, tasks, mermaid.  5. Landing, como-criar, skill, zips.  6. Header nav.  7. Build + local test.
