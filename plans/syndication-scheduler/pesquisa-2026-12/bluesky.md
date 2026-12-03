# Bluesky: pesquisa para distribuir um post do blog em vários dias

Data da pesquisa: 2026-12-02. Ferramentas: Exa falhou (401, chave inválida), então usei WebSearch e WebFetch (~16 chamadas).

Legenda: VERIFIED (doc oficial, código/protocolo, declaração do time Bluesky), VENDOR STUDY (ferramenta de social media, com amostra), OPINION (blog de marketing sem dados ou anedota).

Aviso geral: não achei estudo independente nem dado oficial sobre ranking do Discover, threads vs posts curtos, nem repetição de link. Onde não achei, está escrito "não verificado".

## 1. Como o alcance funciona

**Following vs Discover vs feeds customizados**
- Following mostra quem você segue, em ordem cronológica; Discover é o feed algorítmico padrão; o resto são feeds customizados de terceiros. Bluesky descreve o Discover como mistura de posts em alta, de contas seguidas e "perto do seu grafo social". VERIFIED (parcial): https://bsky.social/about/blog/7-27-2023-custom-feeds (2023-07-27). A fórmula de ranking do Discover não é pública. Não verificado.
- Feed customizado é um serviço (feed generator) que devolve uma lista de URIs de posts (`getFeedSkeleton`); a seleção é "totalmente a critério" do gerador, normalmente lendo o firehose e filtrando (lista de DIDs, palavra-chave, LLM). VERIFIED: https://atproto.com/guides/feeds (sem data na página). Consequência: entrar em um feed depende das regras de cada mantenedor; não existe submissão central.
- Feeds por palavra-chave, hashtag ou domínio são, em geral, filtros simples (bate ou não bate). OPINION (blog de empresa que vende crescimento em Bluesky, conflito de interesse): https://socialboostdigital.com/blog/bluesky-custom-feeds-algorithm-2026 (2026-08-12). Exemplo de feed dev por palavra-chave com allowlist: https://dev.to/jackharner/starting-a-freelance-developer-bluesky-feed-kac (anedota, ano não confirmado).
- Roadmap 2026: Bluesky montou time dedicado ao Discover e considera "topic tags". OPINION (imprensa sobre o roadmap): https://dataconomy.com/2026/01/28/bluesky-reveals-2026-roadmap-prioritizing-discover-feed/ (2026-01-28).

**Links são rebaixados?**
- Declaração da COO Rose Wang: "unlike other platforms, we don't de-promote your links". VERIFIED como declaração do time (não como regra documentada em código): https://techcrunch.com/2025/03/20/bluesky-makes-it-easier-for-publishers-to-track-referrals/ (2025-03-20; a fala é do período nov/2024).
- Dados de referência de tráfego: Boston Globe teve 3x mais tráfego do Bluesky que do Threads; Similarweb (nov/2024) registrou 38,6 mi de visitas de saída do Bluesky vs 24,5 mi do Threads. Mesma fonte TechCrunch. Mostra que link funciona na plataforma; não prova que o Discover trata link igual a texto.
- Link card vs link no texto: não verificado, nenhuma fonte com dado. Prática: o card (título, descrição, imagem) vem do `og:` da página; usar card e não repetir a URL no texto.

**Threads**
- Não achei doc oficial sobre como o Discover trata threads. Não verificado. Inferência (não fato): em conta pequena, thread é visto sobretudo por quem já segue ou abre o primeiro post.

**Hashtags e feeds dev**
- Hashtag funciona como palavra-chave em feeds de filtro, mas não achei lista atual de feeds "Dev"/"Tech" que aceitem tag. Não verificado. Ação prática: buscar "dev", "programming", "software" no diretório de feeds do app, ver a regra do mantenedor e testar com 1 post. No máximo 1 a 2 tags (OPINION).
- Alcance geral é modesto e previsível: mediana de 3 engajamentos em fev/2025, média ~21, menor dispersão entre X, Threads e Bluesky. VENDOR STUDY, Buffer, 1,7 mi de posts de 56 mil usuários (3 plataformas), 2025-03-10: https://buffer.com/resources/x-threads-bluesky-data/. Não separa por link, imagem ou thread.

## 2. Melhores dias e horários (dev/tech, em BRT)

Nenhuma fonte tem recorte dev/tech. Os dados são genéricos.

- Buffer, 3 mi+ posts, publicado 2026-08-05, horários no fuso local de cada audiência (não em BRT): melhores dias sábado (6,17%) e domingo (6,05%); melhor dia útil segunda (4,32%); pior quinta (3,44%). Pico por dia: seg 18h, ter/qua/qui 21h, sex 20h, sáb 17h, dom 9h. Pior: dias úteis 10h a 13h. VENDOR STUDY: https://buffer.com/resources/best-time-to-post-on-bluesky/
- SocialPilot, 5 mil contas e 1 mi+ posts, sem data nem fuso: dias úteis 9h a 11h e 18h a 20h; fim de semana 11h a 14h e 19h a 21h; pior 0h a 7h. VENDOR STUDY: https://www.socialpilot.co/insights/best-time-to-post-on-bluesky
- Os dois divergem (Buffer: noite e fim de semana; SocialPilot: manhã útil). Ponto em comum: noite (18h a 21h local) e evitar madrugada. Metricool e Fanpage Karma dizem que depende da audiência. OPINION.

Tradução para BRT (UTC-3), audiência mista BR + EUA:
- 19h a 21h BRT = 17h a 19h em Nova York e 14h a 16h na Califórnia, e noite no Brasil. Melhor sobreposição segundo o ponto em comum das duas fontes.
- 9h a 11h BRT = manhã no Brasil, 7h a 9h em Nova York. Segunda janela, para o público BR.
- Fim de semana: Buffer indica sábado 17h e domingo 9h locais, mas público dev tende a ser menor no fim de semana (OPINION, sem dado). Sábado 17h BRT é um slot de teste.
- Brasil: base grande (mais de 85% dos novos usuários de set/2024 eram do Brasil, https://techcrunch.com/2024/08/31/bluesky-tops-app-charts-and-sees-all-time-highs-after-brazil-bans-x), mas no tráfego do site os EUA são ~50% e o Brasil ~4% (jul/2025, via https://searchengineland.com/guide/bluesky-statistics). Não há dado de horário de pico dos brasileiros. Não verificado.

## 3. Frequência saudável

- Sem número oficial. Buffer: "no magic number", consistência vale mais que volume; melhor poucos posts bons em bons horários do que inundar o feed. VENDOR STUDY (estudo de 2026 acima).
- Guias sugerem 1 a 2 posts por dia, 80% útil e 20% promoção. OPINION: https://blog.hootsuite.com/bluesky-strategy/
- Repetir o mesmo link por 4 dias: nenhuma fonte mede. Não verificado. Guias de terceiros dizem que as regras da Bluesky tratam spam e repetição que atrapalha a conversa como violação (não li o texto oficial); 1 post por dia com ângulo diferente fica bem abaixo disso. A cultura valoriza conversa mais que broadcast (OPINION).
- Intervalo mínimo: sem dado. Com 1 por dia a pergunta some; se houver 2 no mesmo dia, 6 a 8 h de distância (OPINION).

## 4. Thread vs post curto

- Sem dado comparativo. Schedulala diz que threads "ganham mais engajamento" (sem dado) e que 5 a 12 posts é o mais eficaz, mas admite que um bom post único vence um thread fraco. OPINION: https://schedulala.com/blog/bluesky-threads (2026-01-09, atualizado 2026-01-23). Não diz onde pôr o link.
- Limite do Bluesky é 300 caracteres por post (conhecimento do protocolo, não rechecado nesta rodada).
- Recomendação por julgamento: thread curto (3 a 4 posts), gancho no primeiro, link no último. Sem evidência de que thread rende mais em conta pequena, tratar como teste A/B.

## 5. Reaproveitar um post longo

Tudo OPINION ou inferência, sem estudo.
- Um ângulo por dia: tese, um dado ou exemplo, trecho de código ou captura, pergunta ao público. Só um ou dois posts levam o link.
- Imagem com alt text descritivo (acessibilidade, prática valorizada na comunidade; sem dado de alcance). Usar captura de código ou um slide do carrossel.
- Link em resposta ao próprio post em vez do post principal: não verificado se muda alcance.
- Quote post do próprio post anterior com novo ângulo cria cadeia sem thread.
- Starter pack serve para crescimento de seguidores (ser incluído em packs de devs), não para promover o post. Não verificado.
- Responder conversas de devs maiores rende mais crescimento que broadcast (OPINION).

## 6. Sequência e limite sustentável

Hipótese a medir, não validada:
- Dia 0 (publicação): post curto com a tese e card do link, 19h30 BRT.
- Dia 1: post curto com dado ou exemplo e imagem com alt text, sem URL, 19h30 BRT (ou 9h30).
- Dia 2: thread de 3 posts com o mecanismo, link no último, 19h30 BRT.
- Dia 3: pergunta ou opinião curta + quote do post do dia 0, 20h BRT.
- Para testar thread vs curto: alternar e comparar likes, reposts e cliques (UTM) em 6 a 8 posts do blog antes de decidir.

Com 2 a 3 blogs por semana: 4 posts x 3 = 12 por semana (~1,7 por dia), no teto do que os guias sugerem. Sustentável se escalonar: um blog em 19h30 e outro em 9h30 BRT, nunca dois no mesmo slot. Se pesar, reduzir para 3 posts por blog (dias 0, 1, 3).

## Lacunas

- Sem fonte oficial sobre ranking do Discover, tratamento de threads, link card vs texto, hashtags em feeds dev, repetição de link.
- Estudos de horário usam fuso local da audiência (Buffer) ou não informam fuso (SocialPilot) e divergem.
- Para fechar: medir em conta própria (UTM + painel) em 6 a 8 posts.
