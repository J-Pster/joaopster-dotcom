<!-- OMC orchestration block intentionally omitted: it already loads from ~/.claude/CLAUDE.md every session. Memory is ai-memory MCP (see global file); the old Wiki/Memory Graph/Qdrant toolkit lines were retired. -->

# TOOLKIT: Ferramentas Disponíveis (use sempre)

Nunca resolva por intuição o que uma ferramenta responde com certeza. Use as ferramentas abaixo para contextualizar antes de agir.

- **Código TS/JS:** tool `LSP` por símbolo (regra global em `~/.claude/CLAUDE.md`, seção 4).
- **Filesystem MCP:** `mcp__filesystem__*` quando ferramentas nativas não alcançam.
- **Context7:** `resolve-library-id` e `query-docs` antes de implementar com qualquer SDK/framework (training data pode estar desatualizado).
- **Exa:** `web_search_exa` / `web_fetch_exa` para busca web geral, preferir sobre WebSearch/WebFetch nativos.

---

# Stack: Astro

- **Framework:** Astro + TypeScript + MDX
- **Dev:** `npm run dev` (porta 4321)
- **Verify:** `npm run verify` (astro check, checagens de `scripts/checks/`, build)
- **Preview:** `npm run preview`

## Estrutura

- `src/content/blog/<lang>/*.md`: posts (`en`, `pt`, `es`); frontmatter validado por `src/content.config.ts`
- `drafts/<slug>/`: rascunhos de posts versionados no git (seguros pra push), ignorados pelo build do Astro
- `src/layouts/BlogPost.astro`: layout dos posts
- `src/components/`: componentes reutilizáveis
- `src/pages/`: roteamento (arquivo = rota)
- `src/styles/global.css`: estilos globais e tokens de cor
- `src/assets/`: imagens (importar via `import`)
- `astro.config.mjs`: configuração do Astro
- `course-catalog/courses.ts`: catálogo dos cursos (só o publicador lê). Cursos ficam fora do build e do git: `npm run courses:sync` copia os vaults, `npm run courses:publish -- --remote <slug>|--all` publica no R2 (`joaopster-courses`); o site lê do R2 sob demanda (`src/lib/courses/store.ts`)
- Deploy: Cloudflare Worker `joaopster-site` (`wrangler.jsonc`), automático via `.github/workflows/deploy.yml` no push para `master` (ou manual com `npm run deploy`)

## Convenções

- As convenções são checagens: ver `## Rule table`

## Rule table

Gate: `node tools/trust-kit/ratchet.mjs --mode=check --config=trust-kit.pattern.config.json` (hooks em `.githooks/`, CI `Lint`); regras em `docs/trust-rules.md`. Violações legadas ficam congeladas em `trust-baseline.pattern.json`, que só diminui.

| Rule | Source | Level | Enforcement | Status | Reason if prose |
|---|---|---|---|---|---|
| Frontmatter do post com `title`, `description`, `pubDate`, `tags` | CLAUDE.md:23 | L1 | `src/content.config.ts` | enforced | - |
| TypeScript strict, sem erro de tipo (`.ts` e `.astro`) | CLAUDE.md:18 | L2 | `npm run typecheck`, `.github/workflows/verify.yml` | enforced | - |
| Build verde antes de declarar pronto | CLAUDE.md:18 | L2 | `npm run verify`, `.github/workflows/verify.yml` | enforced | - |
| Sem em dash | ~/.claude/rules/no-em-dash.md:1 | L2 | `text/no-em-dash` | enforced | - |
| Cor só por token, nunca hex inline | DESIGN.md:533 | L2 | `design/no-inline-hex-color` | enforced | - |
| CSS scoped ou `global.css`, sem CSS-in-JS | trust-rules.catalog.json:11 | L2 | `css/no-css-in-js` | enforced | - |
| Sem chave secreta literal em arquivo versionado | trust-rules.catalog.json:17 | L2 | `secret/no-literal-key` (só 5 formatos de chave) | partial | - |
| Imagens otimizadas em `src/assets/`, nunca `public/` | scripts/checks/public-images.mjs:1 | L2 | `scripts/checks/public-images.mjs` (em `npm run verify`) | enforced | - |
| Props tipadas em todo `.astro` que lê `Astro.props` | scripts/checks/astro-props.mjs:1 | L2 | `scripts/checks/astro-props.mjs` (em `npm run verify`) | enforced | - |
| CTA preto, link azul só inline, pill só em badge | DESIGN.md:490 | L4 | none | prose-by-design | Julgamento visual, sem assinatura textual confiável |

---

# Design System (obrigatório antes de qualquer UI)

@DESIGN.md

---

# Padrões de Qualidade de Código (obrigatório a cada sessão)

@.docs/code-correctness-culture.md
@.docs/ai-software-design-handbook.md
