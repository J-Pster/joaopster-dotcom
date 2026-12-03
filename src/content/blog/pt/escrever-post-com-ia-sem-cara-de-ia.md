---
title: 'Parei de pedir post pra IA e criei uma skill que me entrevista'
description: 'Montei uma skill do Claude Code que me entrevista antes de escrever e testa cada post contra 75 regras com lint e um judge de IA, com os estudos por trás de cada decisão, e ela tá aberta no GitHub pra você usar ou fazer fork.'
pubDate: '2026-12-02T20:57:30-03:00'
tags: ['ai', 'claude-code', 'workflow']
---

Se você pede pra IA escrever um post sobre alguma coisa, ela escreve com cara de IA, e as pessoas percebem e não querem ler, esse era o problema que eu queria resolver quando comecei a escrever mais aqui no blog, no fim de novembro, porque antes eu quase não escrevia, era tão demorado que eu tinha preguiça (essa é a verdade).

Então, em vez de escrever post usando IA igual um idiota, eu criei uma skill do Claude Code que faz o post do meu jeito, e ela virou o plugin `blog-writing`, que tá aberto no [pster-plugins](https://github.com/J-Pster/pster-plugins), no meu GitHub, e o jeito de pensar serve pra qualquer texto que você pede pra IA, não só post.

## Por que a IA escreve post genérico?

Porque ninguém disse pra ela exatamente o que fazer e como fazer, então ela faz do jeito genérico dela, e se em código isso já dá problema, em post dá merda, porque quem lê blog de dev usa LLM todo dia e reconhece o padrão de longe.

No estudo de [Russell, Karpinska e Iyyer (ACL 2025)](https://arxiv.org/abs/2501.15654), cinco pessoas que usam LLM com frequência leram 300 artigos e, no voto da maioria, erraram só 1 na hora de dizer qual era de IA, até nos que tinham passado por um "humanizador", então trocar palavra não resolve, as pistas que elas mais citaram foram a estrutura de fórmula e a falta de originalidade.

E o genérico vem de fábrica, no experimento de [Doshi e Hauser (Science Advances, 2024)](https://www.science.org/doi/10.1126/sciadv.adn5290) quem escreveu com ideias do GPT-4 fez histórias avaliadas como mais originais, só que as histórias ficaram mais parecidas umas com as outras, cada texto melhora sozinho e todo mundo converge pro mesmo lugar, que é o lugar que esse leitor já cansou de ver.

Eu sabia que dava pra resolver isso de forma estruturada, então a gente rodou mais de 300 agentes num workflow (um script do Claude Code que coordena vários agentes em paralelo) pesquisando regras e dicas de escrita, o resultado virou um `research.md` com 211 links e umas 14 mil palavras, e dessa pesquisa saiu a peça que mais mudou meus posts, a entrevista.

![Fluxo da skill write-blog-post, do pedido do post até a publicação, com a entrevista antes do rascunho, o lint, o judge e o humanizer num loop de correção e cada correção minha salva em corrections.md](../../../assets/blog/escrever-post-com-ia-sem-cara-de-ia/fluxo-da-skill.svg)

## A skill me entrevista antes de escrever

Quando eu peço um post, a skill não escreve nada ainda, primeiro ela lê as fontes (o repositório, a doc da ferramenta) pra pegar número e nome de comando certos, e depois ela analisa o post que eu quero fazer, vê o que falta pra cada seção do outline ter alguma coisa que só eu sei e me faz perguntas sobre isso, quantas rodadas precisar, e as perguntas mudam de post pra post, num post sobre uma ferramenta que eu larguei ela pergunta o motivo e quando foi, num tutorial ela pergunta o que quebrou no caminho, e se nada deu errado ela não me pergunta o que me incomoda só porque a pergunta existe.

Faz sentido pelo que o leitor procura, num estudo com 4.600 pessoas ([Jakesch, Hancock e Naaman, PNAS 2023](https://arxiv.org/abs/2206.07271)) 40% das razões que elas deram pra chamar um texto de humano falavam de conteúdo, tipo família e experiência de vida, e o Google pede a mesma coisa desde [dezembro de 2022](https://developers.google.com/search/blog/2022/12/google-raters-guidelines-e-e-a-t), quando colocou o E de Experience no E-E-A-T, então o detalhe que só eu sei é justamente o que nenhum outro texto tem.

Só que essas pessoas acertaram uns 50%, igual chute, e o mesmo estudo mostra que a IA consegue explorar essas pistas pra parecer mais humana que um humano, então a entrevista só funciona porque o detalhe é verdadeiro, a skill não pode inventar nenhum, e se eu não sei alguma coisa isso entra no texto como dúvida.

Nos meus posts isso mudou mais o resultado que qualquer regra de estilo, eu respondo por voz e as minhas frases entram no post do jeito que eu falei, a skill só corrige erro de transcrição (o "Claude" vira "Cloud" toda hora), então a maior parte do trabalho da IA é juntar e ordenar o que eu disse.

## Regra em prosa a IA pula, então cada regra tem um teste

Isso eu aprendi na minha empresa, quando implementei a pirâmide de confiança de IA (transformar regra escrita em checagem que roda sozinha, tipo lint e teste), porque regra em prosa, aquela que fica num `.md`, numa skill e tudo mais, é uma direção pra IA, e ela pode pular essa direção se quiser, então tem coisa que você tem que forçar.

Tem gente medindo isso, no [IFScale (Jaroslawicz et al., 2025)](https://arxiv.org/abs/2507.11538) com 500 instruções de uma vez o melhor modelo seguiu 68% delas e largou o resto sem avisar ninguém, e mesmo que o meu catálogo tenha 75 regras e não 500, o problema é o mesmo, eu não sei qual regra a IA largou até ler o post inteiro procurando.

No plugin, cada regra mora num catálogo com um exemplo ruim, um exemplo bom e o jeito que ela é testada, seis delas são minhas desde o começo, tipo nada de ponto e vírgula e dois-pontos só antes de lista, e cada regra cai numa de três camadas.

| Camada | Como roda | O que pega |
|---|---|---|
| Lint | 103 regex, via hook depois de todo Write ou Edit | ponto e vírgula, travessão, "não é X, é Y" |
| Judge | 16 perguntas de sim ou não pro `claude -p` | título que não diz a conclusão, texto que narra em vez de provar |
| Manual | `measure_voice.py` mede o texto | primeira pessoa, frases ligadas por "e" contra "porque" e "então" |

Lint de prosa já existe em time de documentação, a GitLab roda o [Vale](https://docs.gitlab.com/development/documentation/testing/vale/) (um linter de prosa, que checa texto como o ESLint checa código) no CI e manda criar regra nova como aviso até corrigir o que já existe, e a minha baseline faz parecido, ela guarda as violações que os posts antigos já tinham e só pode diminuir, quando eu transformei "nada de ponto no meio do parágrafo" em lint ela achou 318 casos nos 6 posts em português que já tavam no ar, eles ficaram congelados lá e post novo não passa com esse erro.

## O judge pega o que regex não pega, mas também erra

Regex não sabe se o título diz a conclusão ou se uma seção só narra, então o judge (outro Claude lendo o post com a lista de regras na mão) responde 16 perguntas de sim ou não, cada uma com o trecho que justifica a resposta, e eu desconfio dele porque o [paper do MT-Bench (Zheng et al., NeurIPS 2023)](https://arxiv.org/abs/2306.05685) mostrou juiz de IA preferindo a resposta mais longa e a que aparece primeiro, e mostrou o remédio também, com a resposta certa na mão o GPT-4 aceitou resposta errada em 3 de 20 casos, contra 14 de 20 sem ela, por isso cada pergunta do meu judge vai com um exemplo bom e um ruim de cada regra, só que os modelos desse paper são de 2023 e eu ainda não tenho número de quanto o meu judge erra.

O lint e o judge rodam em loop até passar, e depois o [humanizer](https://github.com/blader/humanizer) (uma skill que procura os tiques de texto de IA) passa duas vezes só apontando problema, sem reescrever, porque revisão com IA adora "polir" o texto e tirar justamente o meu jeito, e depois de cada passada a skill mede primeira pessoa e ritmo de novo, e o que sumiu volta.

```
node writing-rules/scripts/cli.ts src/content/blog/pt/<slug>.md
node writing-rules/scripts/judge.ts src/content/blog/pt/<slug>.md
```

## A voz vem das minhas palavras, nunca dos posts publicados

É o mesmo ciclo vicioso de quando você escreve uma aplicação com IA sem nenhum reforço, porque a IA usa o seu prompt pra fazer o que você pediu, mas ela puxa contexto do repositório, e o seu prompt sempre vai ser menor que o código que ela puxa, então se o código tá errado ela replica o errado achando que aquele é o padrão.

Isso tá medido em código, no [Dinh et al. (NeurIPS 2023)](https://arxiv.org/abs/2306.03438) um único bug no código de contexto derrubou o acerto de um modelo de 54,9% pra 3,1%, pior que sem contexto nenhum, e com post é igual, os posts publicados foram rascunhados com IA e podem ter erros, então se a skill usar eles como referência de voz, a IA começa a repetir os próprios tiques achando que aquilo é o meu jeito.

A voz vem, nessa ordem, das minhas frases na entrevista, de um `profile.md` com os hábitos que eu confirmei, de amostras de texto que eu escrevi e do `corrections.md`, onde cada frase que eu reescrevo vira um par de antes e depois (três correções do mesmo tipo viram regra no catálogo).

Amostra ajuda, mas pouco, num estudo com mais de 400 autores reais ([Wang et al., 2025](https://arxiv.org/abs/2509.14543)) o GPT-4o imitando blogueiros passou de 8% pra 19% no teste de autoria com cinco exemplos do autor, mais que dobrou e continuou baixo, então quem segura a voz é a frase que eu falei na entrevista, e como as amostras e as correções ainda tão quase vazias, eu ainda tô melhorando o plugin, isso vai levar tempo.

## Como usar o plugin no seu blog

Eu separei em quatro skills pra ficar fácil usar cada uma, porque se eu juntasse tudo numa skill só ela ia ficar grande demais, encher o contexto da IA e deixar ela confusa (no [Lost in the Middle](https://arxiv.org/abs/2307.03172) o acerto caiu mais de 20% quando a informação tava no meio de um contexto longo), e se você só quer escrever o post não precisa carregar a parte de republicar.

- `write-blog-post` entrevista, pesquisa, escreve, revisa e publica o post em PT, EN e ES.
- `republish-blog-post` faz o carrossel e as versões pra LinkedIn, Instagram, TabNews, Dev.to, X e Bluesky.
- `write-like-human` usa o mesmo processo pra qualquer texto que não é post (e-mail, README, bio).
- `writing-rules` é o catálogo, o lint e o judge.

O Reddit eu deixei de fora de propósito, quase nenhum subreddit aceita o que eu tento postar, a maioria te bane por qualquer coisa e chama de AI slop (texto genérico feito por IA) sem nem ler o post, o lugar é um lixo, já o Hacker News eu mando na mão, porque é só um link.

```
/plugin marketplace add J-Pster/pster-plugins
/plugin install blog-writing@pster-plugins
```

Precisa de Node 22.18 ou mais novo, Python 3 e o `claude` CLI logado (o judge chama o `claude -p`), e pelas minhas contas cada post sai por mais ou menos 1 dólar, mas como eu uso o plano Ultra do Claude Code eu nem vejo esse custo.

O plugin tá com o meu estilo e as minhas plataformas, então o certo é fazer fork e trocar o catálogo de regras e as redes pelos seus, e se você criar uma regra boa, manda um PR!

Até hoje ninguém me falou que um post meu é AI slop, e os feedbacks que eu recebi foram bons, sem ninguém citar IA, dá pra perceber que eu uso um pouco de IA (mas quem não usa hoje em dia?), e o que importa é o texto ter personalidade, só que isso é a minha experiência, sem teste nenhum por trás.

Se for copiar uma coisa só daqui, copia a entrevista, porque sem o detalhe que só você tem nenhuma regra salva o post.
