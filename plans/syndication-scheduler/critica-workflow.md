1. **Alta. A fila do X nunca esvazia.**
   - A política dá 10 peças de X por semana (2/dia, Seg a Sex). Com link, thread e Article são 3 peças por post.
   - Capacidade sustentável: 3,3 posts/semana completos, 5 com link e thread, 10 só com link.
   - Outros canais: LinkedIn 4 (3 se seguir o Buffer, ver item 8), Instagram 4, Dev.to e TabNews 5, Discord 2 por servidor.
   - O exemplo de 14 posts/semana gera +32 peças de X por semana. A cauda de "28 dias" só vale para essa rajada, não para um ritmo contínuo.
   - Fix: níveis por post (completo, link+thread, só link) e `maxLag` por canal. Peça acima do lag vira `dropped`, listada no aviso. Também: links primeiro, thread e Article como esforço extra.

2. **Alta. Cota da API do Buffer ignorada.**
   - O dossiê dá 1.000 requisições por 30 dias por canal. O cron horário faz 720 runs/mês, então 1 query por run já consome 72% da cota. A conta do design só olha o limite de 600/dia.
   - Hoje o run não toca o Buffer quando o issue "done" existe. Com backlog de semanas, todo run tocaria.
   - Fix: persistir o plano e chamar o Buffer só quando existe peça com slot dentro do horizonte e a fila tem espaço. Contar as chamadas no teste.

3. **Alta. O teto diário não conta peças já enviadas.**
   - `frozen` vem só de `status: scheduled`. Às 14:00, o link das 10:00 já virou `sent` e saiu da contagem. Resultado: 3 peças no dia.
   - Para Dev.to, TabNews e Bluesky o marcador só existe com sucesso total. Sucesso parcial (Dev.to ok, Bluesky falhou) não é representável.
   - Fix: ler também `sent` desde 00:00 BRT, e manter um ledger por peça.

4. **Alta. O primeiro run falha.** As peças criadas pelo código atual (+10min, +48h) violam teto e gap de 4h, e `frozen` violador é `Err`. Fix: `frozen` violador vira aviso e ocupa slot. `Err` só para policy inválida.

5. **Média. `Err` aborta tudo e acopla os canais.**
   - "Sem slot em 60 dias" ou 429 no Buffer trava Dev.to, TabNews e Bluesky também, hora após hora.
   - "Peça não criada com slot no passado" contradiz o greedy com `≥ now`: peça não criada simplesmente reslota.
   - Fix: resultado por canal, com falha isolada.

6. **Média. Janela de 7 dias e calendário manual.**
   - `syndicate()` pula post com mais de 7 dias, então os últimos da fila nunca são planejados. Isso não se resolve alargando o horizonte (item 1).
   - O issue só abre com tudo criado, então Article, Instagram e Discord seriam anunciados semanas depois. Se for na colocação, o slot ainda muda, porque peça não criada não é congelada.
   - Fix: emitir o calendário manual do plano e reemitir quando mudar.

7. **Média. `live` indefinido.** Hoje a âncora é `Date.now()`. Se `live` for o instante de detecção, o plano desliza a cada run e a idempotência afirmada cai. Fix: usar `pubDate` com hora. Se for só data, desempate por chave é arbitrário, então explicite a prioridade editorial.

8. **Média. Afirmações sem suporte ou contraditas pelo dossiê.**
   - ET 12 a 18h = 13 a 19h BRT só vale com horário de verão dos EUA. No inverno é 14 a 20h, como o próprio dossiê de Bluesky diz. O slot das 10:00 BRT (08:00 ET) fica fora da janela do Sprout, e segunda só tem 14 a 15h e 17h.
   - LinkedIn Ter 16:00 usa o Buffer, que diz Seg e Ter mais fracas. O carrossel é em inglês, mas o slot usa horário local do Brasil. Fix: Qua a Sex (3/semana).
   - "48h: FACT" é meio fato. O fato é só o AgeFilter. Exigir thread ≥ link+48h é INFERENCE, porque o decay é por feed.
   - Os limites do Forem são defaults do código, não FACT para o Dev.to.

9. **Média. Premium não perguntado.** O Article exige Premium. Sem Premium, um terço da carga do X é fantasma e o link rende ~0% (STUDY contestado). Article manual não postado ainda gasta teto. Fix: perguntar antes, e Article fora do teto se for manual.

10. **Média. Dedup por texto.** Post editado no Buffer vira duplicata e fura o teto sem ser contado. Fix: guardar o id do post do Buffer no ledger.

11. **Média. Alternativa mais simples (menos YAGNI).**
    - Agendador por demanda: a cada run, por canal, se está na janela do slot, se o dia (BRT) está abaixo do teto e se o gap passou, publica a peça elegível mais antiga. O estado é só "o que saiu hoje".
    - Isso elimina `frozen` por texto, `deferred`, o limite de 60 dias e a fila de 10 (nunca se cria à frente). O calendário manual vira uma projeção só de leitura.
    - Para X e LinkedIn, `addToQueue` com `postingSchedule` do Buffer já impõe o teto por construção.
    - Cortar também: leitura opcional de `timezone` e `postingSchedule`, e Discord dentro do alocador.

12. **Baixa. Fuso.** UTC-3 fixo está correto (sem horário de verão desde 2019). O dia do teto deve ser BRT, não UTC. Defina o timezone do canal no Buffer (o default é Europe/London e afeta `dailyPostingLimits`).

**Sólido:**
- Planner puro com `now` injetado.
- Ordem por `pubDate` e não por commit.
- Sem toggles.
- `splitByQueueCapacity` separada.
- O `concurrency` do workflow já serializa os runs.
- Os tetos por dia no exemplo batem com a política.