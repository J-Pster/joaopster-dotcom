# Agendador global do syndicate

Status: implementado em 2026-12-01 (`scripts/syndicate/schedule.ts`, testes em `schedule.test.ts`, `npm run syndicate:test`).

## Decisões do João (2026-12-01)

- O teto de 2 por dia é só para X Articles. Posts simples do X podem ser vários por artigo do blog, cada um num dia, para o post aparecer no For You mais de uma vez.
- Buffer pago (Essentials) para os 3 canais: o limite de 10 posts na fila e a cota de API do plano grátis não valem mais.

## Como ficou

- Calendário planejado: cada run planeja junto todos os posts dos últimos 30 dias, por canal, em slots fixos de São Paulo (tabela em `syndication/README.md`). Dia cheio, a peça desce para o próximo slot livre.
- X: slots seg a sex 10:00, 14:00 e 18:00. Dentro de um post: 1º post simples, fio 24h depois, cada outro post simples 24h depois do anterior. X Article (manual): seg a sex 11:00 e 16:00, no máximo 2 por dia, pelo menos 96h depois do 1º post.
- Buffer (X e LinkedIn) é agendado com antecedência na primeira run em que o post está no ar. Dev.to, TabNews e Bluesky saem na run que alcança o slot.
- O estado vem das próprias plataformas (Buffer com `status` e `dueAt`, Dev.to, TabNews, Bluesky): posts feitos fora do script também ocupam slot. O que já está no Buffer nunca se move.
- A issue abre quando o Buffer do post está agendado, com o calendário inteiro e o slot do X Article.
- A skill `republish-blog-post` gera 2 posts simples do X por padrão.
- Bug corrigido de passagem: o filtro `startDate` usado antes não existe na API do Buffer e devolvia lista vazia, então a checagem de duplicata nunca achava nada.

## Problema

Hoje cada post calcula o próprio calendário a partir do momento em que a Action roda (`scripts/syndicate/index.ts`, `jobsFor`): link post do X em +10 min, cada peça seguinte do X em +48h, LinkedIn no slot 0, Dev.to, TabNews e Bluesky na hora. O aviso do X Article usa +96h fixo (`notice.ts`). Nenhum post sabe dos outros: 3 posts commitados no mesmo dia geram 3 link posts juntos e 3 fios juntos 48h depois.

## Objetivo (João)

Vários posts por semana (ex.: 3 hoje, 2 amanhã, 3, 5, 1), com as peças atrasadas (fio +48h, article +96h) espalhadas pelos dias seguintes, sem nenhum dia inchado: volume por dia e por canal com teto, num padrão previsível. Exemplo dado: no máximo 2 peças do X por dia.

## Proposta

1. **Política por canal num arquivo só** (ex.: `syndication/policy.ts`): máximo por dia, intervalo mínimo entre peças do mesmo canal, janelas de horário (fuso de referência a definir).
2. **Cada post é uma sequência com atraso mínimo**, não horário fixo. X: link post, fio ≥ 48h depois, article ≥ 96h depois. Dia cheio, a peça desce pro próximo horário livre; a ordem dentro do post nunca inverte.
3. **Planejador único e puro**: lê todos os `syndication/*.md`, ordena por `pubDate` e encaixa as peças uma a uma no primeiro horário livre (greedy).
   - Estável: post novo só ocupa horário que sobrou e nunca move o que já está no Buffer. Um post com `pubDate` anterior a um já agendado faz o script falhar alto.
   - Função pura (posts + política → calendário), testável com o cenário 3/2/3/5/1.
4. **`npm run syndicate -- --dry-run` mostra o calendário** dos próximos dias por canal, incluindo o dia do X Article (manual); o aviso usa o horário do planejador.

## Em aberto

- Conflito: o comentário em `index.ts` diz que o X só ranqueia um post nas primeiras 48h e desconta um 2º post do mesmo autor nessa janela (por isso hoje cada peça tem 48h sozinha). "2 por dia" contraria isso. Fonte não verificada.
- O "2 por dia" vale pra todas as peças do X ou só pros X Articles?
- Melhores horários e frequência por plataforma (X, LinkedIn, Bluesky, TabNews, Dev.to, Instagram, Discord), com fonte.
- Âncora do calendário: `pubDate` ou o momento do commit do arquivo de syndication.

## Pesquisa (workflow de 2026-12-01, 7 agentes Sonnet)

Íntegra em `syndication-scheduler/`: `pesquisa-por-plataforma.md`, `desenho-workflow.md` (calendário planejado com simulação 3/2/3/5/1) e `critica-workflow.md`. Quase todo dado de horário é estudo de vendor (Sprout, Buffer, Hootsuite), global e sem recorte Brasil ou dev: usar como ponto de partida e conferir com as métricas próprias.

**Fatos que mudam o desenho**
- X: o corte de 48h existe (o `AgeFilter` do repositório `xai-org/x-algorithm` descarta post com mais de 48h). O "desconto do 2º post" é um decay por feed de cada leitor, não uma janela de tempo entre posts, e as constantes não são públicas. Não há estudo de que 2 por dia divida engajamento: o teto de 2 se sustenta, com 4h entre peças.
- Link no X: estudo da Buffer (18,8M posts, out/2025) dá ~0% de engajamento mediano em link post de conta sem Premium. A X nega o deboost. Evidência contestada.
- Buffer grátis: no máximo **10 posts agendados por canal ao mesmo tempo** e **1.000 requisições por canal a cada 30 dias**. O cron de hora em hora consultando o Buffer em todo run gastaria 72% da cota.
- TabNews: o ranking mostra só o último post de cada autor dentro de 12h, então 2 posts em menos de 12h competem entre si.

**Horários iniciais (America/Sao_Paulo)**

| Canal | Teto | Slots | Base |
|---|---|---|---|
| X (link, fio, article) | 2/dia, 4h de gap | Ter a Qui 10:00 e 14:00 (Seg 14:00) | Sprout, convertido de fuso |
| LinkedIn | 1/dia, 3 a 4 por semana | Qua a Sex 16:00 | Buffer (4,8M posts); Seg e Ter mais fracas |
| Bluesky | 1/dia | Seg a Sex 19:00 | Buffer (3M posts), contradito pela SocialPilot |
| Dev.to | 1/dia | Ter a Qui 09:00 | dado fraco (2021) |
| TabNews | 1/dia, 2 a 3 por semana | Ter a Qui 09:00 | inferência, sem dado |
| Instagram (manual) | 1/dia, 3 a 5 por semana | Qua 12:00, Seg/Ter 19:00, Qui 09:00 | Buffer (9,6M posts) |
| Discord (manual) | 1 a 2 por semana por servidor | noite, 19:00 a 22:00 | inferência |

**Capacidade sustentável com esses tetos:** o X comporta 10 peças por semana, ou seja, 3,3 posts completos (link, fio e article), 5 com link e fio, ou 10 só com link. LinkedIn e Instagram, cerca de 4 por semana. Acima disso a fila cresce sem fim.

## Recomendação (após a crítica)

Trocar o calendário planejado com antecedência por um **alocador sob demanda**:
- A cada run, por canal: se está na janela de um slot, o dia (BRT) está abaixo do teto e o gap passou, publica a peça elegível mais antiga. O estado é só "o que saiu hoje". Nada é agendado com antecedência.
- Isso elimina a fila de 10 do Buffer, o casamento por texto do que já foi agendado e a reordenação de peças já agendadas. As consultas ao Buffer só acontecem em horário de slot.
- O calendário (inclusive o das peças manuais, X Article e Instagram) vira uma projeção só de leitura, mostrada no `--dry-run`.
- Problemas da crítica a resolver no desenho: contar também as peças já enviadas no dia (`sent`, não só `scheduled`); falha isolada por canal; âncora em `pubDate`; a janela de 7 dias vira horizonte; e um teto de atraso por canal (peça que passa dele cai e aparece no aviso).

## Decisões do João

- [ ] Arquitetura: alocador sob demanda (recomendado) ou calendário planejado com antecedência.
- [ ] Todo post leva fio e X Article? Com 2 por dia no X, isso limita o ritmo a cerca de 3 posts por semana.
- [ ] Prioridade no X: link dos posts novos primeiro, com fio e article esperando, ou cada post completo em ordem.
- [ ] Link no X: no texto do post ou numa resposta.
