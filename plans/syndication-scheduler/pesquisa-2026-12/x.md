# Pesquisa X (Twitter): cadência e formato para divulgar posts do blog

Data da pesquisa: 2026-12-02. Rótulos: VERIFICADO (doc oficial, código aberto, declaração de plataforma), ESTUDO DE VENDOR (com amostra), OPINIÃO/ANEDOTA, NÃO ACHEI (lacuna).
Ferramentas: Exa deu 401 (chave inválida), então usei WebSearch/WebFetch. Limite: não consegui ler o código do repo além do que o resumo da página mostra; os valores numéricos dos pesos não estão publicados.

## 1. Melhores dias e horários (dev/tech)

- ESTUDO DE VENDOR, Buffer, 8,7 milhões de posts (artigo de 2026-03-13; o cabeçalho da página diz "1 Million", conflito interno): melhor dia quarta, depois terça, depois quinta. Melhores slots: terça 9h, quarta 10h, quarta 9h (hora local do leitor). Janela mais confiável: 9h a 11h em dia útil. Pior: sábado, depois sexta; noite (18h a 23h) é a pior janela. https://buffer.com/resources/best-time-to-post-on-twitter/
- ESTUDO DE VENDOR, Sprout Social, cerca de 2 bilhões de engajamentos, nov/2025 a fev/2026 (atualizado em março/2026): terça a quinta, 12h a 18h local; segunda 14h a 15h e 17h. Sábado é o pior. Para "Software & Tech" a página só diz dias úteis melhores, fim de semana pior, sem faixa de horas que eu tenha conseguido ler. https://sproutsocial.com/best-times-to-post/twitter-tech/
- Os dois vendors divergem (manhã vs tarde). Nenhum é específico para dev. Não existe dado oficial da X sobre horário.
- Conversão para BRT (UTC-3, sem horário de verão no Brasil; EUA mudam em março e novembro):
  - 9h a 11h Eastern = 11h a 13h BRT (inverno EUA) ou 10h a 12h BRT (verão EUA).
  - 9h a 11h Pacific = 14h a 16h BRT (inverno) ou 13h a 15h BRT (verão).
  - Brasil 9h a 11h = 9h a 11h BRT.
- Recomendação (inferência minha, não medida): slot A 11:00 a 12:00 BRT (manhã do leste dos EUA e fim de manhã do Brasil) e slot B 14:00 a 15:00 BRT (manhã da costa oeste, começo da tarde do leste, tarde do Brasil). Terça, quarta e quinta primeiro; evitar sábado e noite.

## 2. Frequência e espaçamento

- ESTUDO DE VENDOR, Buffer: 3 a 5 posts por dia, "espalhados ao longo do dia", porque recência pesa na X (guia de algoritmo, 2026-02-24: https://buffer.com/library/twitter-timeline-algorithm/ ; guia de frequência: https://buffer.com/resources/social-media-frequency-guide/). O estudo de frequência com 15,7 milhões de posts citado pela Buffer não deu número específico para X no que consegui ler. Para conta pequena isso é teto, não meta.
- VERIFICADO (README do repo xai-org/x-algorithm, Apache 2.0, commit "Open-source X Recommendation Algorithm" de 2026-05-15, via resumo da página): não existe scorer separado de diversidade de autor; o decaimento fica dentro de `RankingScorer` (`home-mixer/scorers/value_model.rs`): "each post after an author's first is multiplied by a decaying factor, down to a floor". Ou seja, SIM, vários posts seus no mesmo feed de um usuário perdem alcance por post a partir do segundo, com piso. Taxa e piso NÃO estão publicados. Há também `VMRanker` com determinantal point process, que reduz itens parecidos vizinhos. Filtros relevantes: `AgeFilter` descarta posts com mais de 48 horas; `DropDuplicatesFilter`; `PreviouslySeenPostsFilter`. https://github.com/xai-org/x-algorithm
- Consequência prática (inferência): espaçar posts em horas diferentes, com conteúdo diferente (não a mesma mensagem), e contar com no máximo 48 horas de vida por post.
- Quantos dias promover o mesmo link: NÃO ACHEI dado. Palpite: variar o ângulo a cada vez, janela de 3 a 4 dias por post do blog, depois descansar.
- Sinais negativos (VERIFICADO, mesmo repo): "not interested", mute, block e report entram com peso negativo; autor bloqueado ou mutado é filtrado antes do score. Repetir o mesmo link demais é risco de mute.

## 3. Post curto vs thread, tamanho de thread, posição do link

- Short vs thread: NÃO ACHEI estudo 2025/2026 comparando alcance. Buffer só recomenda "conteúdo nativo como threads, imagens, vídeo" no lugar de links, sem dados de thread. Experimento Hootsuite de jan/2024 (thread vs post longo) teve resultado ilegível na busca: https://blog.hootsuite.com/experiment-x-threads-vs-longform-posts . Tratar como OPINIÃO: thread bem escrita ganha permanência e respostas, mas sem dado.
- Tamanho de thread: NÃO ACHEI dado. Palpite: 4 a 7 posts, gancho forte no primeiro e valor completo dentro da thread.
- Sinais do algoritmo (VERIFICADO no repo): nota = soma ponderada de probabilidades previstas (`Final Score = Σ weight_i × P(action_i)`) incluindo reply, dwell, clique em link, abrir vídeo. Posts de quem o usuário não segue sofrem multiplicador menor que 1 (out-of-network discount) e autores novos com poucas impressões recebem boost (new-author boost); valores não publicados. Buffer afirma que replies e reply-to-reply dão o maior impulso (ESTUDO DE VENDOR, citando fonte terceira, opentweet.io, "reply vale 27x um like", NÃO verificado).
- Link, evidências em CONFLITO:
  - Declaração de plataforma: Nikita Bier (head of product), 2025-10-19: links "não são deboosted"; menor alcance viria de menos engajamento porque o navegador cobre o post; X testa experiência de link que mantém o post na tela (iOS). Recomendou legenda forte. https://www.niemanlab.org/2025/10/x-makes-overtures-to-journalists-with-new-feature-designed-to-improve-reach-for-links/ . Musk teria dito que não penalizam há mais de um ano (relato do Digg, data exata não confirmada por mim): https://digg.com/tech/oqroqy6r
  - ESTUDO DE VENDOR, Buffer, 18,8 milhões de posts de 71 mil contas (2025-10-14, dados até ago/2025): engajamento mediano de posts com link em contas gratuitas caiu a 0% desde março de 2025 (texto cerca de 0,40%, imagem 0,20%, vídeo 0,25%); contas Premium: link 0,28%, imagem 0,42%, vídeo 0,85%, texto 0,90%. Buffer sugere link em resposta (sem dados de que funcione). https://buffer.com/resources/links-on-x/
  - O estudo é observacional, sem prova causal. Mesmo sem penalidade explícita, o efeito medido para conta gratuita é grave.
- Recomendação: link nunca no post de abertura. Link no último post da thread ou em resposta própria, e os posts curtos sem link (só valor). Escolha de menor risco dada a evidência conflitante (palpite fundamentado).

## 4. X Articles

- Quem publica: VERIFICADO (relato de ppc.land, 2026-01-07, anúncio de Nikita Bier): aberto a todos os assinantes Premium (antes só Premium+, Business, Organizations). Conta gratuita NÃO publica. https://ppc.land/x-opens-articles-to-all-premium-users-ending-exclusive-pricing-tier/ . A página oficial help.x.com/using-x/articles deu 403; as versões de ajuda divergem entre si nos resultados de busca, então confirmar na conta.
- Alcance: NÃO ACHEI dado de alcance de Article. Aparece na aba Articles do perfil e na timeline dos seguidores como um post, e o leitor precisa clicar para ler (ppc.land). Críticas de discoverability para contas pequenas não confirmadas.
- Premium muda o alcance? ESTUDO DE VENDOR, Buffer (18,8 milhões de posts, out/2025): contas Premium recebem cerca de 10x mais alcance por post (cerca de 600 impressões vs menos de 100 no Basic); observacional, pode ser viés de contas mais ativas. https://buffer.com/resources/x-premium-review/ . A página de negócios da X diz que views de tiers mais altos valem mais: https://business.x.com/en/blog/creator-updates-and-article-contest . Alegações de multiplicador 4x/2x em análises do código são de terceiros, NÃO verificadas.
- Links dentro do Article e promoção: NÃO ACHEI documentação. Como o Article é nativo, é a melhor casa para o texto completo; link do blog no fim do Article. Promover com um post curto sem link externo é palpite.
- Melhor horário: sem dado; usar o slot A.
- Sem Premium não há Article. Assinar é decisão de produto do João, dado o 10x observacional.

## 5. Reaproveitamento de um post longo

Tudo abaixo é OPINIÃO/boa prática, exceto onde marcado:
- Um ângulo por item: cada post e cada thread com tese própria tirada do blog (um número, um erro, um antes/depois, uma opinião contra o consenso), não o resumo do post.
- Gancho: afirmação concreta com resultado ou custo na primeira linha, sem "thread" genérico. Legenda forte é recomendada pelo próprio Bier (VERIFICADO, declaração acima).
- Imagem ou trecho de código como print na thread. No estudo da Buffer, texto, imagem e vídeo superam link.
- Responder aos comentários nas primeiras horas (Buffer cita +8% de engajamento ao responder; ESTUDO DE VENDOR) e buscar reply-to-reply.
- Após 2 a 3 dias, citar (quote) a própria thread com uma conclusão nova em vez de repostar igual (evita `DropDuplicatesFilter`). Sem dado de ganho.
- Fixar a melhor thread (opinião).

## 6. Sequência recomendada por post do blog (BRT)

D0 = dia da publicação do blog. Palpite fundamentado nas evidências acima; ajustar com as métricas dele.

| Dia | Slot BRT | Formato | Link |
|---|---|---|---|
| D0 (ter a qui) | 11:00 | Post curto 1 (tese principal) | sem link |
| D1 | 14:00 | Thread 1 (5 a 7 posts, o "como") | só no último post |
| D2 | 11:00 | Post curto 2 (outro ângulo, número ou erro) | sem link |
| D3 | 11:00 | Thread 2 (4 a 6 posts, o "porquê" ou opinião) | último post ou resposta |
| D4 | 11:00 | Article (se Premium) com post de aviso sem link externo | link do blog no fim do Article |
| D6 a D7 | 14:00 | Opcional: quote da melhor thread | - |

Sem Premium: pular o Article e deixar descansar.

Capacidade com 2 a 3 posts de blog por semana: 5 itens por post vezes 3 posts dá 15 itens por semana, cerca de 2 a 3 por dia, dentro dos 3 a 5 por dia da Buffer, mas isso é teto para conta consolidada. Sustentável para conta pequena: 1 a 2 itens de divulgação por dia, nunca duas threads no mesmo dia, nunca dois itens do mesmo blog a menos de 4 horas (decaimento por autor VERIFICADO no repo, valores desconhecidos). Com 3 posts por semana, encurtar a janela para D0 a D3 (curto, thread, curto, thread) e reservar o Article para os 1 ou 2 melhores posts da semana. Intercalar com conteúdo que não seja do blog. Medir impressões por formato por 4 semanas; é a única forma de trocar palpite por dado.

## Fontes (consultadas em 2026-12-02)

- https://github.com/xai-org/x-algorithm (VERIFICADO)
- https://buffer.com/resources/best-time-to-post-on-twitter/ (vendor, 2026-03)
- https://sproutsocial.com/best-times-to-post/twitter-tech/ (vendor, 2026-03)
- https://buffer.com/resources/links-on-x/ (vendor, 2025-10-14)
- https://buffer.com/resources/x-premium-review/ (vendor, 2025-10)
- https://buffer.com/library/twitter-timeline-algorithm/ (vendor, 2026-02-24)
- https://www.niemanlab.org/2025/10/x-makes-overtures-to-journalists-with-new-feature-designed-to-improve-reach-for-links/ (2025-10, declaração de plataforma)
- https://digg.com/tech/oqroqy6r (relato, data não confirmada)
- https://ppc.land/x-opens-articles-to-all-premium-users-ending-exclusive-pricing-tier/ (2026-01-07)
- https://business.x.com/en/blog/creator-updates-and-article-contest
