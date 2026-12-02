# Scheduler global de syndication: política, algoritmo e exemplo

Rodei uma simulação do planner (greedy, pubDate, 14 posts) em `C:\Users\joaop\AppData\Local\Temp\claude\fe7e6e54f1b5a9b6\2e02a1a1-1e3e-44ea-b4e3-aa8e0039ad99\scratchpad\sim.mjs`. A tabela do item 3 vem dessa saída, e nenhum teto foi violado.

## 1. Política por canal (horários em America/Sao_Paulo)

Base: FACT = fonte afirma. STUDY = dataset de vendor. INFERENCE = raciocínio meu. Escolha = decisão sua.

| Canal | Máx/dia | Gap mín | Slots | Offset dentro do post | Base |
|---|---|---|---|---|---|
| X link | 2 (teto compartilhado com thread e Article) | 4h | Seg a Sex 10:00 e 14:00 | link ≥ live | Teto: escolha sua. Gap: INFERENCE do diversity decay (FACT, constantes não publicadas). Slots: STUDY Sprout (Ter a Qui 12 a 18h local, ~2B engajamentos, 2025-26) mais INFERENCE de fuso |
| X thread | idem | 4h | idem | ≥ link + 48h | 48h: FACT, o AgeFilter do repo xai-org descarta post com mais de 48h, então o link já saiu de candidato |
| X Article (manual) | idem | 4h | idem | ≥ thread + 48h (96h do link, como hoje) | Offset: escolha sua. O dossiê só tem anedota sobre Article ser melhor que thread |
| LinkedIn | 1 | 24h | Ter a Sex 16:00 | ≥ live | STUDY Buffer (4.8M posts, melhor Qua 16h, Seg e Ter fracas) contra Sprout e Hootsuite (manhã). Estudos conflitam. 1/dia: INFERENCE, não há dado de canibalização |
| Bluesky EN | 1 | 24h | Seg a Sex 19:00, Sáb 17:00, Dom 10:00 | ≥ live | STUDY Buffer (3M posts), contradito por SocialPilot. 1/dia: INFERENCE (o dossiê aceita até 2) |
| Dev.to | 1 | 24h | Seg a Sex 09:00 | ≥ live, sempre com `canonical_url` | Horário: STUDY de 2021, fraco, o autor pediu para não usar. Teto: INFERENCE (limite Forem é 1 por 300s, FACT) |
| TabNews | 1 | 24h (mínimo duro 12h) | Seg a Sex 09:00 | ≥ live | 12h: FACT, o grupo 3 do ranking pega só o último post por autor em 12h. Horário: INFERENCE sem dado |
| Instagram (manual) | 1 | 24h | Seg 19, Ter 19, Qua 12, Qui 09 | ≥ live + 24h | STUDY Buffer (9.6M posts, global, não é Brasil nem carrossel). Seg a Qui garante no máximo 4/semana |
| Discord (manual) | 1 por servidor | 24h | Ter e Qui 20:00 | ≥ live + 24h | INFERENCE total. Ter e Qui dá no máximo 2/semana por servidor. Cada servidor tem regras próprias |

O teto semanal sai dos dias permitidos, então não precisa de campo extra (YAGNI).

**Os "2 posts de X por dia".**
- **O que é fato:** não existe estudo que diga que 2/dia divide engajamento. O que existe é mecanismo: o decay de autor repetido é aplicado por feed de cada espectador (FACT), com constantes não publicadas. O AgeFilter de 48h também é FACT.
- **Sobre o comentário no código:** "só ranqueia nas primeiras 48h" vale como corte de candidatura. "Desconta o segundo post" é decay por feed, não janela de tempo entre dois posts.
- **Recomendo manter 2/dia**, contando o Article dentro do teto e com 4h entre peças. Defende-se, mas não está provado.
- **Custo:** o X vira o gargalo (item 3).
- **Ressalva sobre links:** o STUDY da Buffer (18.8M posts, out/2025) mostra link post de conta sem Premium com ~0% de engajamento mediano. A X nega o deboost, então a evidência é contestada.

## 2. Algoritmo

**Função pura:** `planCalendar({ posts, frozen, now, policy }) => Result<Calendar, PlanError>`. O executor (I/O) fica fora dela.

**Entradas, parseadas uma vez na fronteira (`parsePolicy`, `parsePosts`):**
- `posts`: chave, pubDate, peças aplicáveis.
- `frozen`: peças que já ocupam slot. Para X e LinkedIn vêm da fila do Buffer (`status: scheduled`, `dueAt`, casadas por texto como hoje). Para Dev.to, TabNews e Bluesky vêm dos marcadores de "feito".
- `now`: injetado, nunca `Date.now()` dentro do planner.
- `policy`: dados tipados. Slots, tetos e offsets são valores validados, sem toggle.

**Ordem:** pubDate crescente, desempate por chave. Não uso hora de commit, porque rebase e squash a alteram.

**Colocação greedy:**
- Para cada post, em ordem, e para cada peça em ordem de dependência (link, thread, Article).
- Escolho o primeiro slot ≥ max(now, live, dependência + offset) cujo dia respeita o teto, contando frozen mais o já colocado.
- No X exijo também gap ≥ 4h.
- Peça manual (Article, Instagram, Discord) entra no mesmo cálculo e ocupa teto.

**Estabilidade:** peça `frozen` nunca é movida. Seus horários reais ancoram as dependências, então a thread usa o slot real do link. Replanejar com a saída anterior como `frozen` devolve o mesmo calendário (idempotente).

**Falha alta (Err tipado, run aborta antes de criar qualquer coisa):**
- Policy inválida (teto < 1, slot vazio).
- Nenhum slot em 60 dias.
- `frozen` que já viola teto ou gap (alguém agendou à mão no Buffer). Reporto, não movo.
- Peça não criada cujo slot já passou.
- Erro ou 429 do Buffer ao ler a fila. Nunca assumo fila vazia.

**Fila do plano free (10 agendados por canal, FACT):**
- `splitByQueueCapacity(plan, pending)` é pura e separada: cria só `10 - pending` peças por canal, em ordem cronológica.
- O resto vira `deferred`, listado no aviso. Não é erro: o slot já está reservado e o cron horário cria quando a fila abre.
- No X só link e thread contam, porque o Article é manual.
- No primeiro run do exemplo, X cria 10 de 28 peças (L1 a L4, T1 a T4, L5, L6) e LinkedIn cria 10 de 14.
- Ler a fila custa 1 query por canal por run, bem abaixo dos 600 pedidos por dia (FACT).

**Peças manuais:** o issue `[syndication] <chave>` ganha a seção "Calendário manual" com data e hora de Article, Instagram e Discord. O issue só abre quando todas as peças estão colocadas, como o marcador "done" de hoje. A data fica fixa no issue, e só um post com pubDate anterior chegando depois a desalinharia.

## 3. Exemplo: 3, 2, 3, 5 e 1 posts (P1 a P14), segunda 7/dez/2026

Premissas: todos os posts vão ao ar às 08:00 do seu dia, e os horários seguem a tabela do item 1. L = link X, T = thread, A = Article manual. X às 10:00 e 14:00, nessa ordem. Instagram e Discord (um servidor) são manuais.

| Data | Dev.to e TabNews | Bluesky | LinkedIn | X (2 peças) | Instagram | Discord |
|---|---|---|---|---|---|---|
| Seg 7/12 | P1 | P1 | | L1 L2 | | |
| Ter 8 | P2 | P2 | P1 | L3 L4 | P1 | P1 |
| Qua 9 | P3 | P3 | P2 | T1 T2 | P2 | |
| Qui 10 | P4 | P4 | P3 | T3 T4 | P3 | P2 |
| Sex 11 | P5 | P5 | P4 | A1 A2 | | |
| Sáb 12 e Dom 13 | | P6 e P7 | | | | |
| Seg 14 | P6 | P8 | | A3 A4 | P4 | |
| Ter 15 | P7 | P9 | P5 | L5 L6 | P5 | P3 |
| Qua 16 | P8 | P10 | P6 | L7 L8 | P6 | |
| Qui 17 | P9 | P11 | P7 | T5 T6 | P7 | P4 |
| Sex 18 | P10 | P12 | P8 | T7 T8 | | |
| Sáb 19 e Dom 20 | | P13 e P14 | | | | |
| Seg 21 | P11 | | | A5 A6 | P8 | |
| Ter 22 | P12 | | P9 | A7 A8 | P9 | P5 |
| Qua 23 | P13 | | P10 | L9 L10 | P10 | |
| Qui 24 | P14 | | P11 | L11 L12 | P11 | P6 |
| Sex 25 | | | P12 | T9 T10 | | |
| Seg 28 | | | | A9 A10 | P12 | |
| Ter 29 | | | P13 | T11 T12 | P13 | P7 |
| Qua 30 | | | P14 | L13 L14 | P14 | |
| Qui 31 | | | | A11 A12 | | P8 |
| Sex 1/1 | | | | T13 T14 | | |
| Seg 4/1 | | | | A13 A14 | | |

Discord continua em 5/1 (P9), 7/1 (P10), 12/1 (P11), 14/1 (P12), 19/1 (P13) e 21/1 (P14).

**Prova dos tetos:** nenhuma célula passa de 1 peça por dia por canal, e o X nunca passa de 2. O script não achou violação, e o gap de 4h do X sai dos próprios slots.

**Tamanho da cauda:**
- Bluesky: 20/12 (14 dias).
- Dev.to e TabNews: 24/12.
- LinkedIn e Instagram: 30/12.
- X: último link e thread em 1/1, último Article em 4/1 (28 dias).
- Discord: 21/1 (45 dias).

**Dois problemas que o exemplo mostra:**
- O X é o gargalo: são 42 peças a 10 por semana. O greedy por post também atrasa links novos, e o L5 só sai 8 dias depois de ir ao ar.
- O exemplo não modela feriado: 25/12 e 1/1 aparecem como dias úteis.

## 4. Plano de código

Os caminhos vêm do dossiê. O LSP deu timeout, então as linhas vêm de leitura e grep.

| Arquivo | Mudança |
|---|---|
| `scripts/syndicate/plan.ts` (novo) | `planCalendar` e `splitByQueueCapacity`, puras |
| `scripts/syndicate/policy.ts` (novo) | Tabela do item 1 como dado tipado e `parsePolicy` |
| `scripts/syndicate/index.ts:39-55, 59-61` | Troca `slot(i)` e `X_GAP_MS` pelo calendário. Os 48h e 96h passam a vir da policy |
| `scripts/syndicate/index.ts:31-36, 74-126` | Pré-passe que coleta pendentes, planeja e só depois executa. Dev.to, TabNews e Bluesky publicam quando o slot vence |
| `scripts/syndicate/index.ts:69, 79` | A janela `WINDOW_MS` de 7 dias vira horizonte. O lookback do dedup precisa cobrir 5 semanas |
| `scripts/syndicate/buffer.ts:111-171` | Nova `occupiedSlots(channel)` (scheduled, `dueAt`, paginada) e contagem de fila antes de `createPost`. Trata 429 |
| `scripts/syndicate/buffer.ts:27-58` | Opcional: ler `timezone` e `postingSchedule` do canal |
| `scripts/syndicate/notice.ts:13-19, 43-67` | Data do Article e do calendário manual vem do plano, e a seção "Calendário manual" entra no issue |
| `.github/workflows/syndicate.yml` | Sem mudança. O `concurrency` atual já serializa o alocador |
| `syndication/README.md:4-7, 79-89` | Reescrever offsets e janela |

**Testes unitários em `plan.test.ts` (confirmar o runner do projeto):**
1. Cenário 3, 2, 3, 5 e 1 igual à tabela do item 3.
2. Propriedade: para qualquer entrada, nenhum dia passa do teto de nenhum canal.
3. Gap de 4h no X e offsets de 48h, incluindo fim de semana (thread na quinta, Article na segunda).
4. `frozen` não se move, e `plan(saída anterior como frozen)` é idêntico.
5. Determinismo: mesma entrada, mesma saída, com `now` injetado.
6. Err: `frozen` que viola teto, sem slot em 60 dias, policy inválida, peça com slot no passado.
7. `splitByQueueCapacity`: 10 por canal, ordem cronológica, `deferred` explícito.
8. Peças manuais aparecem na saída com data e contam no teto.
9. Convenção de fuso fixo UTC-3 (o dossiê indica que o Brasil não tem horário de verão hoje).

## 5. Decisões abertas

1. **Todo post leva thread e Article?** Com 42 peças o X leva 4 semanas. Sugiro thread e Article só para 1 ou 2 posts por semana, e os demais só com o link.
2. **Prioridade no X.** Greedy por post (compacto, links novos esperam) ou links primeiro (notícia fresca, threads e Articles atrasam).
3. **Cadência.** TabNews 1/dia (assumi) ou 2 a 3/semana como o dossiê sugere, e Bluesky 1/dia (assumi) ou 2.
4. **Link no X.** Com ~0% de mediana em conta sem Premium (contestado), o link vai no post ou na resposta? Isso muda o texto, não o scheduler.