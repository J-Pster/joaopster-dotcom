<!-- Built by npm run syndicate:build from republish/escrever-post-com-ia-sem-cara-de-ia/. Committing this file publishes the post. -->

## Dev.to

```
ai, claudecode, writing, productivity
```

## TabNews

~~~~~
Se você pede pra IA escrever um post sobre alguma coisa, ela escreve com cara de IA, e as pessoas percebem e não querem ler, esse era o problema que eu queria resolver quando comecei a escrever mais no blog, no fim de novembro, porque antes eu quase não escrevia de preguiça de quanto demorava.

Então, em vez de escrever post usando IA igual um idiota, eu criei uma skill do Claude Code que faz o post do meu jeito, e ela virou o plugin `blog-writing`, aberto no [pster-plugins](https://github.com/J-Pster/pster-plugins), no meu GitHub, e o jeito de pensar serve pra qualquer texto que você pede pra IA.

## Por que a IA escreve post genérico

Porque ninguém disse pra ela exatamente o que fazer e como fazer, então ela faz do jeito genérico dela, e se em código isso já dá problema, em post dá merda, porque quem lê blog de dev usa LLM todo dia e reconhece o padrão de longe.

No estudo de [Russell, Karpinska e Iyyer (ACL 2025)](https://arxiv.org/abs/2501.15654), cinco pessoas que usam LLM com frequência leram 300 artigos e, no voto da maioria, erraram só 1 na hora de dizer qual era de IA, até nos que tinham passado por um "humanizador", então trocar palavra não resolve, as pistas que elas mais citaram foram a estrutura de fórmula e a falta de originalidade.

E o genérico vem de fábrica, no experimento de [Doshi e Hauser (Science Advances, 2024)](https://www.science.org/doi/10.1126/sciadv.adn5290) quem escreveu com ideias do GPT-4 fez histórias avaliadas como mais originais, só que as histórias ficaram mais parecidas umas com as outras, cada texto melhora sozinho e todo mundo converge pro mesmo lugar.

A gente rodou mais de 300 agentes num workflow (um script do Claude Code que coordena vários agentes em paralelo) pesquisando regras de escrita, o resultado virou um `research.md` com 211 links e umas 14 mil palavras, e dessa pesquisa saiu a peça que mais mudou meus posts, a entrevista.

## A skill me entrevista antes de escrever

Quando eu peço um post, a skill não escreve nada ainda, primeiro ela lê as fontes (o repositório, a doc da ferramenta) pra pegar número e nome de comando certos, depois vê o que falta pra cada seção ter alguma coisa que só eu sei e me faz perguntas sob medida, quantas rodadas precisar.

Num estudo com 4.600 pessoas ([Jakesch, Hancock e Naaman, PNAS 2023](https://arxiv.org/abs/2206.07271)), 40% das razões que elas deram pra chamar um texto de humano falavam de conteúdo, tipo família e experiência de vida, só que elas acertaram uns 50%, igual chute, e o estudo mostra que a IA consegue explorar essas pistas pra parecer mais humana que um humano, então a entrevista só funciona porque o detalhe é verdadeiro e a skill não pode inventar nenhum.

Nos meus posts isso mudou mais o resultado que qualquer regra de estilo, eu respondo por voz e as minhas frases entram do jeito que eu falei, a skill só corrige erro de transcrição ("Claude" vira "Cloud" toda hora) e ordena o que eu disse.

## Regra em prosa a IA pula, então cada regra tem um teste

Eu trouxe da minha empresa a pirâmide de confiança de IA (transformar regra escrita em checagem que roda sozinha, tipo lint e teste), porque no [IFScale (Jaroslawicz et al., 2025)](https://arxiv.org/abs/2507.11538) com 500 instruções de uma vez o melhor modelo seguiu 68% delas e largou os outros 32% sem avisar ninguém.

No plugin, o catálogo tem 75 regras divididas em três camadas:

| Camada | Como roda | O que pega |
|---|---|---|
| Lint | 103 regex, via hook depois de todo Write ou Edit | ponto e vírgula, travessão, "não é X, é Y" |
| Judge | 16 perguntas de sim ou não pro `claude -p` | título que não diz a conclusão, texto que narra em vez de provar |
| Manual | `measure_voice.py` mede o texto | primeira pessoa, frases ligadas por "e" contra "porque" e "então" |

Assim como a GitLab roda o [Vale](https://docs.gitlab.com/development/documentation/testing/vale/) (um linter de prosa) no CI, eu uso uma baseline que guarda violações antigas e só pode diminuir, quando eu transformei "nada de ponto no meio do parágrafo" em lint ela achou 318 casos nos 6 posts em português que já tavam no ar, eles ficaram congelados lá e post novo não passa com esse erro.

## O judge pega o que regex não pega, mas também erra

O judge (outro Claude lendo o post com a lista de regras na mão) responde 16 perguntas de sim ou não com o trecho que justifica, e no [paper do MT-Bench (Zheng et al., NeurIPS 2023)](https://arxiv.org/abs/2306.05685) o GPT-4 com a resposta certa na mão aceitou resposta errada em 3 de 20 casos, contra 14 de 20 sem ela, por isso cada pergunta do meu judge vai com um exemplo bom e um ruim de cada regra, só que eu ainda não medi o quanto o meu judge erra.

Depois do lint e do judge em loop, o [humanizer](https://github.com/blader/humanizer) (uma skill que procura tiques de texto de IA) passa duas vezes só apontando problema, sem reescrever, e a cada passada a skill mede primeira pessoa e ritmo de novo.

## A voz vem das minhas palavras, nunca dos posts publicados

No [Dinh et al. (NeurIPS 2023)](https://arxiv.org/abs/2306.03438), um único bug no código de contexto derrubou o acerto de um modelo de 54,9% pra 3,1%, pior que sem contexto nenhum, e com post é igual, os posts publicados foram rascunhados com IA e podem ter erros, então se a skill usar eles como referência ela repete os próprios tiques.

A voz vem das minhas frases na entrevista, de um `profile.md` com os hábitos que eu confirmei, de amostras que eu escrevi e do `corrections.md` (três correções do mesmo tipo viram regra), e amostra sozinha ajuda pouco, no [Wang et al. (2025)](https://arxiv.org/abs/2509.14543) com mais de 400 autores o GPT-4o imitando blogueiros passou de 8% pra 19% com cinco exemplos.

## Como usar o plugin no seu blog

Eu separei tudo em quatro skills no [pster-plugins](https://github.com/J-Pster/pster-plugins) pra não encher o contexto, porque no [Lost in the Middle](https://arxiv.org/abs/2307.03172) o acerto caiu mais de 20% quando a informação tava no meio de um contexto longo, e se você só quer escrever o post não precisa carregar a parte de republicar.

Até hoje ninguém me falou que um post meu é AI slop, só que isso é a minha experiência, sem teste nenhum por trás, e se você for copiar uma coisa só daqui, copia a entrevista, porque sem o detalhe que só você tem nenhuma regra salva o post.
~~~~~

## X EN

```
5 frequent LLM users read 300 articles and got only 1 wrong by majority vote when spotting AI text, even after a humanizer rewrite (ACL 2025). I built an open Claude Code skill that interviews me first and tests 75 rules, full setup below.
```

```
68% of 500 instructions given at once was the best model's score in IFScale (2025), and it dropped the rest silently. My Claude Code plugin tests 75 writing rules with 103 regexes and an AI judge (another Claude). Full setup and repo below.
```

## X Fio EN

```
I ran more than 300 agents in a Claude Code workflow researching writing rules for my blog, producing a research.md with 211 links and about 14,000 words. Out of all that research, the piece that changed my posts the most was an interview before drafting.
```

```
When I ask for a post, my skill writes nothing yet. It reads the repo and docs for exact numbers and command names, maps where each section lacks something only I know, and interviews me while I answer by voice so the AI mostly orders my own words.
```

```
In Jakesch, Hancock and Naaman (PNAS 2023, 4,600 people), 40% of the reasons readers called text human were real-life content, yet people guessed right about 50% of the time and AI can exploit those clues. So my skill cannot invent details.
```

```
Five examples from a blogger only moved GPT-4o from 8% to 19% on an authorship test (Wang et al., 2025). And a single bug in the code given as context dropped a model from 54.9% to 3.1% in Dinh et al. (2023), so I never use AI-drafted posts as voice references.
```

```
In my posts the interview changed the result more than any style rule, yet AI still skips rules in prose. The full post breaks down my 75 tested rules, regex hooks, AI judge and open GitHub plugin.
```

## X Fio EN

```
318 violations showed up across my 6 live Portuguese posts when I turned "no period in the middle of a paragraph" into a Claude Code lint rule. I froze them in a baseline that can only shrink, so new posts fail if they repeat old mistakes.
```

```
A rule in markdown is a suggestion, so my 75-rule catalog runs in three layers. A Write/Edit hook (a script Claude Code runs after file edits) checks 103 regexes, a judge (another Claude via claude -p) answers 16 yes or no questions, and measure_voice.py tracks rhythm.
```

```
Regex can't tell if a title states the conclusion, yet AI judges have biases too. In MT-Bench (NeurIPS 2023), GPT-4 accepted wrong answers in 3 of 20 cases with the right answer in hand, against 14 of 20 without it. So every rule in my judge carries good and bad examples.
```

```
After lint and judge pass, humanizer (a skill that flags AI writing tics) runs twice without rewriting, because AI review polishes away my voice. I also split the plugin into 4 skills so a huge prompt won't fill the context.
```

```
Tests enforce style, yet no rule saves a post without real details. The full post breaks down the pre-draft interview, every study behind this setup and the open GitHub repo to fork.
```

## Bluesky EN

```
5 frequent LLM users read 300 articles and got only 1 wrong by majority vote when spotting AI text, even after a humanizer rewrite (ACL 2025). I built an open Claude Code skill that interviews me first and tests 75 rules, full setup below.
```

```
68% of 500 instructions given at once was the best model's score in IFScale (2025), and it dropped the rest silently. My Claude Code plugin tests 75 writing rules with 103 regexes and an AI judge (another Claude). Full setup and repo below.
```

## Bluesky Fio EN

```
I ran more than 300 agents in a Claude Code workflow researching writing rules for my blog, producing a research.md with 211 links and about 14,000 words. Out of all that research, the piece that changed my posts the most was an interview before drafting.
```

```
When I ask for a post, my skill writes nothing yet. It reads the repo and docs for exact numbers and command names, maps where each section lacks something only I know, and interviews me while I answer by voice so the AI mostly orders my own words.
```

```
In Jakesch, Hancock and Naaman (PNAS 2023, 4,600 people), 40% of the reasons readers called text human were real-life content, yet people guessed right about 50% of the time and AI can exploit those clues. So my skill cannot invent details.
```

```
Five examples from a blogger only moved GPT-4o from 8% to 19% on an authorship test (Wang et al., 2025). And a single bug in the code given as context dropped a model from 54.9% to 3.1% in Dinh et al. (2023), so I never use AI-drafted posts as voice references.
```

```
In my posts the interview changed the result more than any style rule, yet AI still skips rules in prose. The full post breaks down my 75 tested rules, regex hooks, AI judge and open GitHub plugin.
```

## Bluesky Fio EN

```
318 violations showed up across my 6 live Portuguese posts when I turned "no period in the middle of a paragraph" into a Claude Code lint rule. I froze them in a baseline that can only shrink, so new posts fail if they repeat old mistakes.
```

```
A rule in markdown is a suggestion, so my 75-rule catalog runs in three layers. A Write/Edit hook (a script Claude Code runs after file edits) checks 103 regexes, a judge (another Claude via claude -p) answers 16 yes or no questions, and measure_voice.py tracks rhythm.
```

```
Regex can't tell if a title states the conclusion, yet AI judges have biases too. In MT-Bench (NeurIPS 2023), GPT-4 accepted wrong answers in 3 of 20 cases with the right answer in hand, against 14 of 20 without it. So every rule in my judge carries good and bad examples.
```

```
After lint and judge pass, humanizer (a skill that flags AI writing tics) runs twice without rewriting, because AI review polishes away my voice. I also split the plugin into 4 skills so a huge prompt won't fill the context.
```

```
Tests enforce style, yet no rule saves a post without real details. The full post breaks down the pre-draft interview, every study behind this setup and the open GitHub repo to fork.
```

## LinkedIn carrossel

```
I stopped asking AI to write my posts. If you ask AI to write a post, it comes out with an AI voice, and devs who use LLMs every day spot that pattern from far away. So I built a Claude Code skill that interviews me before it drafts a line.

Swapping words with a humanizer (a tool that rewrites AI text to hide it) does not solve this. In Russell, Karpinska and Iyyer (ACL 2025), five frequent LLM users read 300 articles and missed only 1 by majority vote, even after a humanizer, pointing to formulaic structure and lack of originality. In Doshi and Hauser (Science Advances, 2024), GPT-4 ideas made stories more original on their own, yet all the stories converged to look alike.

Instead of prompting for a draft, my skill reads the repository and docs first for exact numbers and command names, then asks me tailored questions wherever a section lacks something only I know. I answer by voice, and most of the AI work becomes ordering my own words. I also keep my published posts out of voice references, because AI drafted them and would repeat its own tics, the same context problem Dinh et al. (NeurIPS 2023) measured in code when one bug dropped a model's accuracy from 54.9% to 3.1%.

In my posts the interview changed the result more than any style rule, yet AI still skips rules written in prose. In the full post I break down the 75 tested rules, the regex hooks, how each question of my AI judge gets a good and a bad example (and why I still don't know how often it errs), and the open-source blog-writing plugin on GitHub so you can fork it.

The post is also in Portuguese and Spanish, with both links in the first comment.
```

```
Even real writing samples barely move the needle on their own. In Wang et al. (2025), across more than 400 real authors, giving GPT-4o five examples of a blogger only raised its authorship score from 8% to 19%. That is why my interview answers carry the voice.

Portuguese
https://joaopster.com/pt/blog/escrever-post-com-ia-sem-cara-de-ia/?utm_source=linkedin

Spanish
https://joaopster.com/es/blog/escribir-posts-con-ia-sin-sonar-a-ia/?utm_source=linkedin
```

```
Humanizers fail on AI posts, so my Claude Code skill interviews me first
```

## LinkedIn texto

```
Five writing samples barely teach an AI your voice. In Wang et al. (2025), across more than 400 real authors, giving GPT-4o five examples of a blogger only raised its authorship score from 8% to 19%.

My published posts were drafted with AI and may carry mistakes, so I keep them out of context. In Dinh et al. (NeurIPS 2023), one bug in context code dropped a model's accuracy from 54.9% to 3.1%, worse than no context at all. If my skill used my old posts as a voice reference, the AI would repeat its own tics thinking that is my way of writing.

That is why my Claude Code plugin never reads my published posts as voice examples. In the full post I show where it pulls my voice from instead, how the pre-draft interview works and where to fork the plugin on GitHub.
```

```
Before building the plugin, I ran over 300 agents in a Claude Code workflow researching writing rules, which produced a research.md with 211 links and about 14,000 words.

Portuguese
https://joaopster.com/pt/blog/escrever-post-com-ia-sem-cara-de-ia/?utm_source=linkedin

Spanish
https://joaopster.com/es/blog/escribir-posts-con-ia-sin-sonar-a-ia/?utm_source=linkedin
```

## LinkedIn carrossel

```
AI skips rules written in prose. I learned this at my company when I implemented the AI trust pyramid (turning written rules into automated checks like lint and tests), because a rule in a markdown file is only a direction and the model drops it without telling anyone.

In IFScale (Jaroslawicz et al., 2025), given 500 instructions at once, the best model followed 68% and dropped the rest silently. My catalog has 75 rules in three layers. A hook (a script Claude Code runs after every Write or Edit) runs 103 regexes for hard rules, a judge (another Claude via claude -p reading the post with the rules) answers 16 yes or no questions, and measure_voice.py tracks first person and rhythm.

Like GitLab adding new rules to Vale (a prose linter, like ESLint for text) as warnings, I freeze old violations in a baseline that can only shrink. Turning "no period in the middle of a paragraph" into lint caught 318 cases across my 6 live Portuguese posts, and new posts fail if they repeat it. Because MT-Bench (Zheng et al., NeurIPS 2023) showed GPT-4 as a judge accepting 3 of 20 wrong answers with the right answer in hand against 14 of 20 without it, every question in my judge carries a good and a bad example. After lint and judge pass, humanizer (a skill that looks for AI writing tics) runs twice only to point out problems, never to rewrite.

Tests enforce the style, yet no rule saves a post without real details. In the full post I share how the voice interview works before drafting, why I split blog-writing into four open Claude Code skills, and the GitHub repo so you can fork it.

The post is also in Portuguese and Spanish, with both links in the first comment.
```

```
In Lost in the Middle, model accuracy dropped more than 20% when the relevant information sat in the middle of a long context. That is why I split blog-writing into four separate skills instead of loading one giant prompt every time.

Portuguese
https://joaopster.com/pt/blog/escrever-post-com-ia-sem-cara-de-ia/?utm_source=linkedin

Spanish
https://joaopster.com/es/blog/escribir-posts-con-ia-sin-sonar-a-ia/?utm_source=linkedin
```

```
AI skips rules written in prose, so I test every one of my 75 rules
```

## LinkedIn texto

```
I split my blog plugin into four Claude Code skills instead of one. Putting drafting, rules and republishing into one skill would fill the context and confuse the model, and in Lost in the Middle accuracy dropped more than 20% when information sat in the middle of a long context.

So write-blog-post runs the interview and drafting, writing-rules holds the 75-rule catalog with lint and an AI judge (another Claude reading the post with the rules), republish-blog-post builds the social versions, and write-like-human handles emails and READMEs. I left Reddit out on purpose because most subreddits ban posts and call them AI slop without reading them.

By my numbers each post costs about 1 dollar, and the plugin is open on GitHub to fork. Install commands and studies are in the post.
```

```
When I turned "no period in the middle of a paragraph" into a lint rule, it caught 318 cases across my 6 live Portuguese posts. Those stay frozen in a baseline that can only shrink, so new posts fail if they repeat it.

Portuguese
https://joaopster.com/pt/blog/escrever-post-com-ia-sem-cara-de-ia/?utm_source=linkedin

Spanish
https://joaopster.com/es/blog/escribir-posts-con-ia-sin-sonar-a-ia/?utm_source=linkedin
```

## Instagram

```
Se você pede pra IA escrever um post, ela devolve um texto genérico que quem usa LLM todo dia reconhece de longe, mesmo depois de passar por um humanizer (ferramenta que reescreve texto de IA pra disfarçar), por isso eu parei de pedir rascunho direto e criei uma skill no Claude Code que me entrevista antes de escrever, e eu respondo por voz.

Nos slides eu mostro os estudos por trás disso e por que nunca uso posts publicados como referência de voz, mas a entrevista sozinha não impede a IA de pular regras em prosa, então a parte das 75 regras testadas com regex, judge de IA e o plugin aberto no GitHub tá completa no blog pelo link na bio, salva pra consultar depois.

#claudecode #ia #dev
```

```
Capa do carrossel com o título Parei de pedir post pra IA e criei uma skill que me entrevista e o resumo da skill do Claude Code que entrevista antes de escrever e testa contra 75 regras.
```

```
Dado do estudo de Russell, Karpinska e Iyyer (ACL 2025) sobre 5 leitores frequentes de LLM que, no voto da maioria, erraram só 1 de 300 artigos ao dizer qual era de IA, mesmo após passar por humanizer.
```

```
Comparação entre pedir post direto pra IA (estrutura de fórmula e textos que convergem) e entrevistar antes (ler repo e docs, perguntar o que falta e usar respostas reais por voz).
```

```
Dado de Jakesch, Hancock e Naaman (PNAS 2023) mostrando que 40% das razões pra chamar um texto de humano eram conteúdo de vida real, com acerto de uns 50% entre 4.600 pessoas.
```

```
Gráfico de barras do estudo de Dinh et al. (NeurIPS 2023) comparando 54,9% de acerto com contexto limpo contra 3,1% com 1 bug no código de contexto.
```

```
Explicação de por que posts publicados rascunhados com IA ficam fora da referência de voz, que vem da entrevista, do profile.md e de um log de correções.
```

```
Ponte pro post explicando que a IA ainda pula regras em prosa e que o plugin aberto no GitHub testa 75 regras com hooks de regex e um judge de IA.
```

```
Convite final Acesse meu blog e leia o post completo com o botão joaopster.com.
```

## Instagram

```
Regra de escrita largada num arquivo markdown a IA pula sem avisar, então eu trouxe a pirâmide de confiança de IA (transformar regra escrita em checagem tipo lint e teste) do código pro meu blog e dividi 75 regras em três camadas com 103 regex, baseline de erros antigos e um judge de IA (outro Claude lendo o post com as regras na mão) no Claude Code.

Nos slides eu mostro as três camadas de teste e por que rodo a skill humanizer (que caça tiques de IA) só pra apontar problemas sem reescrever, mas teste sozinho não dá voz pro texto, então a parte da entrevista por voz, as 4 skills separadas e o repositório no GitHub pra você fazer fork tão completos no blog pelo link na bio, salva pra consultar depois.

#claudecode #ia #programacao
```

```
Capa do carrossel com o título Regra em prosa a IA pula, então cada regra tem um teste e o resumo das 75 regras em 103 regex, judge de 16 perguntas e baseline.
```

```
Dado do estudo IFScale (2025) sobre o melhor modelo que seguiu 68% de 500 instruções e largou os outros 32% sem avisar.
```

```
Fluxo das 3 camadas de teste do plugin blog-writing com lint de 103 regex via hook, judge de 16 perguntas no claude -p e measure_voice.py.
```

```
Número 318 com os casos de ponto no meio do parágrafo congelados na baseline em 6 posts antigos em português, comparado ao Vale na GitLab.
```

```
Gráfico de barras do estudo MT-Bench (2023) comparando 14 de 20 respostas erradas aceitas pelo GPT-4 como juiz sem referência contra 3 de 20 com a resposta certa na mão.
```

```
Comparação entre deixar a IA reescrever o texto (perde primeira pessoa e ritmo) e rodar a skill humanizer só pra apontar tiques em 2 passadas.
```

```
Ponte pro post sobre a divisão do blog-writing em 4 skills abertas do Claude Code, a entrevista por voz e os comandos de instalação no GitHub.
```

```
Convite final Acesse meu blog e leia o post completo com o botão joaopster.com.
```
