# Pesquisa: Dev.to e TabNews (2026-12-02)

Rótulos: VERIFIED (código oficial ou doc oficial), STUDY/DATA (medição de terceiros), OPINION (relato ou opinião). Horários em BRT (UTC-3).
Limitação: a busca Exa falhou (401); usei WebSearch/WebFetch e leitura direta do código no GitHub. Não achei nenhum dado sobre melhor horário no TabNews.

## Dev.to

### 1. Ranking do feed e permanência

- VERIFIED. `hotness_score` é recalculado em `Article#update_score` (https://github.com/forem/forem/blob/main/app/models/article.rb, linha ~1170, lido em 2026-12-02) via `BlackBox.article_hotness_score`. Versão legível (fallback Ruby) em https://github.com/forem/forem/blob/main/app/lib/black_box.rb:
  - Bônus de recência por faixa, usando `crossposted_at || published_at`: +28 (<1h), +81 (<8h), +280 (<12h), +795 (<26h), +830 (<48h), +930 (<96h). Cumulativos.
  - `score` (reações) pela metade após 4 dias e dividido por 4 após 7 dias.
  - `last_mile`: tempo de publicação (segundos desde 2010 / 1000) + min(score,650)*2 + min(comment_score,650)*2.
  - Bônus de curadoria: +200 se `featured`, +200 se favoritado por moderador.
  - Tag `watercooler`: reações x0,8.
  - Ressalva: em produção, o cálculo roda em `ForemNative` (lib compilada). Os números acima são o fallback Ruby; a versão nativa pode diferir. Não verifiquei.
- VERIFIED. "Latest" é só `order(published_at: :desc)` com `score > -20` (https://github.com/forem/forem/blob/main/app/services/articles/feeds/latest.rb). Posts com score muito negativo somem do Latest.
- VERIFIED. O feed "Relevant" da home usa `Articles::Feeds::VariantQuery`, com "levers" configuráveis por variante (https://github.com/forem/forem/blob/main/config/feed-variants/README.md) e janela `max_days_since_published`. Não li os JSONs de variante em produção, então os pesos exatos de tags seguidas e comentários no Relevant são não verificados.
- STUDY/anedota (código de 2019/2020, pode estar velho): tags seguidas somam pontos pelo peso da tag (dobrado), seguir autor soma +16, seguir org +16 (https://dev.to/piannaf/the-dev-to-feed-algorithm-5em5, 2020-01-23, editado 2023-06-19).
- VERIFIED (doc oficial): feed tem Relevant, Latest e Top; posts com tag oculta saem do Relevant (https://dev.to/help/customizing-your-feed).
- Quanto tempo fica visível: inferência do código. A parte forte de recência dura 26h, com platô até 96h; reações caem pela metade em 4 dias. Na prática, a janela de descoberta é 1 a 2 dias; depois vive de busca/tag/Top. Inferência, não medida.
- `crossposted_at` só é preenchido quando o post vem do RSS (`published_from_feed`, article.rb linha ~2112). Post criado por API usa `published_at`.

### 2. Melhor horário e frequência

- STUDY (fraco, 2020, UTC): reações médias por hora/dia pela API pública; pico "por volta do meio-dia UTC em dias úteis" = ~09h BRT (https://dev.to/m_nevin/when-s-the-best-time-to-post-on-dev-to-5824, 2020-04-04). Amostra não informada. Comentários em dois clusters: manhã cedo UTC no fim de semana e 17-18h UTC (14-15h BRT).
- OPINION (n=1, 2020): melhor slot domingo 22h Central e dias úteis 10h Central (https://dev.to/5t3ph/what-i-ve-learned-after-3-months-writing-on-dev-3b6j, 2020-04-20). 10h Central (UTC-6 no inverno) = 13h BRT; domingo 22h CT = ~01h BRT de segunda.
- STUDY (amostra pequena, sem ano visível): dev.to melhor em "madrugada JST" = horário comercial dos EUA, ~10h a 14h BRT; fim de semana -6pt, perto de ruído (https://dev.to/jun_uen0/when-should-you-publish-a-dev-post-i-counted-and-jp-vs-en-are-mirror-images-2pc7). O autor diz que são hipóteses.
- Convergência: terça a quinta, ~09h a 13h BRT. Evidência fraca, dados antigos.
- Frequência: não encontrei fonte oficial nem estudo mostrando que 2 posts no mesmo dia ou em dias seguidos prejudique. No `black_box.rb` cada post tem seu hotness e bônus de recência, sem penalidade por autor. Não verifiquei o `VariantQuery` para diversidade por autor. Inferência: o risco é dividir atenção (reações e comentários), não punição.

### 3. Tags, canonical, capa, série, táticas

- VERIFIED (código): `cached_tag_list` entra no hotness nativo; no Ruby legado só `watercooler` é penalizada. Tags seguidas pesam no Relevant (STUDY 2020 acima).
- OPINION (2020): usar tags estabelecidas; tags inventadas "não geram muita interação"; título curto e com palavras-chave vira a URL; capa 1000x420; série aparece no topo e no fim e "encoraja mais engajamento" (https://dev.to/5t3ph/what-i-ve-learned-after-3-months-writing-on-dev-3b6j).
- canonical_url e SEO: não li fonte oficial do Dev.to sobre isso. Só vale o padrão de rel=canonical (buscadores consolidam no canônico). Se o objetivo é tráfego para o blog, o canônico é o certo. Efeito mensurado: nenhum dado achado.
- Primeiros comentários e tempo de leitura: sem dado. OPINION: responder rápido aos primeiros comentários ajuda, sem fonte.

## TabNews

### 4. Ranking "Relevantes" (código)

Fonte: https://github.com/filipedeschamps/tabnews.com.br/blob/main/queries/rankingQueries.js e `models/content.js` (lidos em 2026-12-02). VERIFIED.

- Só raízes (`parent_id IS NULL`), publicadas, não-anúncio, dos últimos 7 dias, com `tabcoins > 0` (post com saldo <= 0 não entra em Relevantes).
- `score = 3 * tabcoins + (nº de autores distintos que comentaram, exceto o dono)`.
- Grupos em ordem de prioridade (dentro do grupo: mais novo primeiro; no grupo 6, score desc):
  1. publicado em 36h e score > 16 (até 10)
  2. publicado em 24h e score > 8 (até 20)
  3. regra das 12h: até 4 posts, um por autor (o mais recente de cada), publicados em 12h e que não estejam nos grupos 1 e 2, do mais novo para o mais antigo
  4. 36h e score > 11 (até 10)
  5. 3 dias e score > 8 (até 10)
  6. o resto, por score desc.
- Confirmação da regra das 12h, com nuance: não é "só o último post do autor aparece". É `DISTINCT ON (owner_id)` apenas dentro do grupo 3 (vitrine de novos, 4 vagas). Um post anterior do mesmo autor que já tenha score alto continua nos grupos 1, 2, 4 e 5. Com dois posts no mesmo dia, o mais novo ocupa a vaga de "novo"; o mais velho precisa ganhar tabcoins por mérito.
- `getContentScore` em `content.js` (decay exponencial com base de 6h, boost x3 nos primeiros 10 min) ordena árvores de comentários e a estratégia local, não o ranking global da home (`relevant_global` usa a SQL acima). Este ponto é leitura minha do código, não confirmei o uso exato de cada chamada.
- Tabcoins (https://tabnews.com.br/faq, VERIFIED, lido 2026-12-02): avaliar custa 2 TabCoins e dá 1 TabCash; criar conteúdo dá TabCoins conforme o desempenho recente; cada voto negativo custa 1; apagar conteúdo debita.
- Quanto tempo na home: depende de tabcoins. Com score > 16 fica no topo até 36h; > 8, de 24h a 3 dias; depois cai para o grupo 6 (até 7 dias). Post com <= 0 TabCoins nunca aparece em Relevantes. A aba Recentes (todos por data) não depende de voto.

### 5. Horário, frequência, normas

- Melhor horário: sem dado público achado. Inferência de código: a vaga "novo" dura 12h, então vale publicar quando a comunidade BR está ativa (dias úteis, 08h a 12h BRT). Palpite, não verificado.
- Frequência: o FAQ não tem limite numérico (VERIFIED). OPINION (usuário "cacatua", sem data): 4 a 7 dias entre posts sobre o mesmo projeto. Moderação (Rafael): nova publicação sobre o mesmo assunto é tratada como repetição; "leve em consideração há quanto tempo o conteúdo foi feito" (https://www.tabnews.com.br/wellingtonpragidi/como-utilizar-o-tabnews-como-devlog-para-projetos-open-source-sem-ferir-as-regras-da-plataforma, página sem data absoluta, "3 meses atrás" em 2026-12).
- VERIFIED (FAQ): conteúdo deve ser técnico; autopromoção de projeto próprio é permitida se agregar valor (detalhes técnicos, aprendizados); pitch leva "Pitch" no título; foco exclusivamente comercial é proibido; repostar o mesmo conteúdo não é permitido; apagar post negativado e republicar pode dar banimento permanente; post mal avaliado e não apagado pode bloquear novas publicações.
- OPINION/moderação: pergunta-chave "está sendo útil pra comunidade ou só pra mim?". Posts que só redirecionam para outro site são vistos como atalho para ganhar TabCoins (opinião de usuário, não regra oficial). O fundador comentou que removeria links de afiliado para não incentivar posts só de divulgação.
- Formato que evita voto negativo (inferência das normas acima): resumo em PT-BR com valor autônomo (ideia central, decisões, trechos, resultado), legível completo sem clicar; link do blog como fonte/aprofundamento, uma vez, no fim; sem tom de chamada. Tamanho ideal: sem dado. Resumos de 2 parágrafos com link tendem a ser lidos como divulgação (OPINION).

## 6. Regra recomendada (para o agendador)

| Canal | Teto/dia | Teto/semana | Intervalo mínimo | Evidência |
|---|---|---|---|---|
| Dev.to | 1 | 3 | 24h entre posts (idealmente 48h) | Fraca (sem estudo de penalidade; escolha para não dividir reações) |
| TabNews | 1 | 2 (3 só em semana excepcional) | 48h, preferir 72h | Média-fraca (regra de 12h verificada; repetição e autopromoção vêm de moderação e opinião) |

- Com 2 a 3 posts na semana, publique no Dev.to em dias diferentes (ex.: ter, qui, sáb, ou seg, qua, sex) e no TabNews só os 2 melhores, nunca dois no mesmo dia.
- Janela: Dev.to, 09h a 13h BRT em dias úteis (ter a qui preferidos). TabNews, 08h a 12h BRT em dias úteis (palpite).
- Defasagem entre canais: TabNews 1 a 3h depois do blog; Dev.to pode sair no mesmo dia. Os efeitos de recência dos dois sites são independentes.
- Nunca apagar e republicar um post negativado no TabNews.
- Dev.to: 4 tags populares e relevantes (ex.: `ai`, `webdev`, `programming`, `productivity`), capa 1000x420, série quando houver 2+ posts do tema, título curto com palavra-chave, canonical para o blog.
