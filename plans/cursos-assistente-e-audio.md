# Cursos: assistente de IA, ouvir a aula, CSP e páginas legais (pedido em 2026-11-26)

Pedido do João (saiu e volta amanhã): implementar tudo, testar local, mandar pra prod, conferir prod,
depois 5 rodadas de `/code-review` e continuar até zerar, commit, push e conferir prod de novo.
Todo texto novo passa pela skill `humanizer:humanizer`.

## Decisões (aprovadas)

- Assistente: só Anthropic, chave da pessoa (BYOK), salva só no localStorage. Haiku 5.5 padrão, Sonnet 5.5 opcional.
  Contexto = texto da aula + trechos adicionados ("Adicionar ao chat" no botão flutuante da seleção).
  Conversa salva só no aparelho, uma por aula. Prompt caching no texto da aula.
- Layout: botão "Assistente de IA". Ao abrir, a sidebar esquerda colapsa (classe course-nav-hidden,
  sem gravar a preferência) e a coluna direita vira o chat (~400px). Clicar na esquerda reabre ela e o
  chat fica estreito. Fechar o chat volta como estava. Abaixo de 1024px: chat em tela cheia.
- Ouvir a aula: vários provedores. Navegador (Web Speech, grátis), ElevenLabs e mais 1 ou 2 mais baratos
  que aceitem chamada direta do navegador com a chave da pessoa (CORS conferido). Mostrar custo estimado
  antes de gerar com provedor pago; guardar o áudio gerado no aparelho para não pagar duas vezes.
- Modal "É seguro?": código aberto (github.com/J-Pster/joaopster-dotcom, público), a chave fica só no
  navegador e vai direto para o provedor. Explicar com honestidade: qualquer script que roda numa página
  lê o localStorage (extensões do navegador, por exemplo), e isso vale para qualquer site, não só o nosso;
  nada no nosso site lê a chave além do código do assistente e do áudio. A CSP limita para onde a página
  pode mandar dados: só o próprio site e as APIs dos provedores. Recomendar chave dedicada com limite de
  gasto e mostrar como apagar.
- CSP em public/_headers (Cloudflare Pages), no site inteiro (localStorage é do domínio todo).
  Origens externas hoje: static.cloudflareinsights.com (script) + cloudflareinsights.com (connect),
  fonts.googleapis.com / fonts.gstatic.com, cdn.jsdelivr.net/npm/mermaid@11.4.1/ (script), wakatime só no build.
- Páginas legais: política de privacidade e termos de uso, pt/en/es, link no rodapé. Cobrem: progresso
  e código de sync (D1), destaques, localStorage, chaves de API (BYOK), provedores terceiros, Cloudflare
  analytics, cursos educativos (primeiros socorros não substitui atendimento), isenções.

## Divisão

- Worker "legal": páginas legais + links no rodapé.
- Worker "tts": pesquisa de provedores + módulo de áudio (arquivos próprios).
- Eu: assistente, modal de chaves, layout, integração, CSP, testes, reviews, deploy.

## Status

- [x] Assistente de IA
- [x] Modal de chaves e "É seguro?"
- [x] Ouvir a aula
- [x] CSP
- [x] Páginas legais
- [x] Humanizer nos textos
- [x] Teste UI/UX 375/820/1280
- [x] Deploy 1 + conferência em prod
- [ ] Rodadas de /code-review (mínimo 5, até zerar)
- [ ] Pedido do João: em telas largas usar todo o espaço horizontal (layout do curso hoje preso em ~1140px; breadcrumb quebra com nome longo). Mobile no melhor nível de UI/UX. Testar 1280, 1600, 1920, 2560, 820 e 375 antes do próximo deploy.
- [ ] Deploy final + conferência em prod
