# Feedback do João, por superfície

Todo pedido de alteração do João num rascunho (carrossel, post do blog, LinkedIn, X, Instagram, posts curtos, TabNews) vira uma entrada aqui: como era, como ficou e por quê. As skills do plugin `blog-writing` leem estes arquivos antes de escrever a superfície correspondente, e os padrões que se repetem viram regra.

Decisão do João em 2026-12-01: aprender com os pedidos de alteração dele, de forma estruturada, e ir ponderando.

## Arquivos

| Arquivo | Superfície | Quem lê antes de escrever |
|---|---|---|
| `carousel.md` | Carrossel do LinkedIn (EN) e do Instagram (PT), texto e design | `republish-blog-post` (passo 2) |
| `blog-post.md` | Post do blog (artigo) | `write-blog-post` |
| `linkedin.md` | Texto do post do LinkedIn, primeiro comentário, repost | `republish-blog-post` (passo 3) |
| `instagram.md` | Legenda, alt text e bio do Instagram | `republish-blog-post` (passo 4) |
| `x.md` | Link post, fio e legenda do X Article | `republish-blog-post` (passos 6 e 6b) |
| `short-posts.md` | Bluesky e Discord (o Threads saiu em 2026-12-01) | `republish-blog-post` (passo 7) |
| `tabnews.md` | Resumo do TabNews (o Dev.to é cópia do post, sem feedback próprio) | `republish-blog-post` (passo 5) |

A revisão é uma peça por vez, sempre em inglês primeiro quando a peça tem duas línguas, e cada carrossel vem junto com o texto do post (pedido do João em 2026-12-04): carrosséis (1 EN + texto LinkedIn, 1 PT + legenda Instagram, 2 EN + texto LinkedIn, 2 PT + legenda Instagram), depois posts curtos (LinkedIn Texto 1 e 2, X/Bluesky Post 1 e 2), depois fios (X/Bluesky Fio 1 e 2, X Article + legenda) e por fim os textos longos e de comunidade (TabNews, Discord, Dev.to). A próxima só é gerada depois que ele aprova a atual, já lendo estes arquivos, então carrega todo ajuste anterior. Peça já aprovada não é reescrita sozinha: se um ajuste novo se aplica a ela, a IA diz qual e pergunta.

Feedback que vale pra todo texto (não só pra uma superfície) vai na superfície onde apareceu, com a tag `geral`, e a skill de qualquer superfície lê as entradas `geral` dos outros arquivos.

## Formato de uma entrada

Cada entrada é um bloco `##`, a mais nova embaixo. Campos sempre na mesma ordem:

```markdown
## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 3 (stat), label

- tipo: frase
- antes: "de 1.645 apps do Lovable vazavam dados com RLS mal configurada"
- depois: "170 apps do Lovable vazaram dados com RLS mal configurada"
- por quê (João): "como a quantidade é pouca... não precisa falar"
- por quê (inferido): o denominador grande diminui o número que importa
- padrão: numero-sem-denominador
- status: aplicado
```

- **cabeçalho:** data · chave do post · onde (slide e campo, seção, bloco).
- **tipo:** `frase` (redação), `título`, `estrutura` (o que entra, ordem, separação), `design` (visual, gerador), `fato` (precisão, fidelidade), `aprovado` (o João disse que está bom: exemplo positivo).
- **antes:** o texto exato do rascunho. **depois:** a versão que ficou. Quando o João deu a frase dele, ela vem primeiro e, se a versão aplicada diferir, as duas aparecem (`depois (João)` e `depois (aplicado)`) com o motivo da diferença.
- **por quê (João):** as palavras dele, citadas. Quando ele não disse, fica `não disse`, e a skill pergunta uma vez, numa pergunta curta, antes de fechar a rodada. A resposta entra aqui depois.
- **por quê (inferido):** a leitura da IA, só quando ajuda a generalizar. Nunca substitui o do João.
- **padrão:** uma tag curta reutilizável (veja a tabela abaixo). Entradas com a mesma tag são o que vira regra.
- **status:** `aplicado`, `pendente` (sem decisão), `aplicado com ajuste` (diz qual) ou `virou regra: <onde>`.

## Padrões (índice)

Atualize a contagem ao registrar uma entrada. Com **3 entradas** da mesma tag, proponha ao João uma regra: de texto no catálogo do `writing-rules` (lint ou judge, com o par dele como exemplo ruim e bom) ou de design no gerador e no `references/carousel.md`. Só vira regra com o sim dele.

| Padrão | O que o João quer | Superfícies | Entradas | Status |
|---|---|---|---|---|
| `carrossel-nao-e-post` | O carrossel não usa a técnica do post: explica o conceito pro leitor em vez de contar o episódio do João | carousel | 2 | anotado |
| `fato-separado-de-opiniao` | Fato de pesquisa e opinião ou experiência do João nunca no mesmo texto; se o slide tem fato, só fato | carousel | 1 | anotado (o João já deu como regra geral) |
| `titulo-natural` | Título do jeito que o João falaria, inclusive em forma de pergunta indireta ("O que eu estudaria se...") | carousel | 3 | virou regra: `natural-title` (judge) |
| `titulo-e-o-dado` | Quando o slide é um dado, o título já é o dado como afirmação | carousel | 1 | anotado |
| `numero-sem-denominador` | Pensar em engajamento: dar o número que importa sem o denominador que o enfraquece | carousel | 1 | anotado |
| `capa-titulo-do-post` | O título da capa é o título do post | carousel | 1 | anotado |
| `capa-subtitulo-description` | O subtítulo da capa é a description do post (encurtada se precisar) | carousel | 1 | anotado |
| `cta-curto` | Último slide só com o convite ("Acesse meu blog e leia o post completo") e o botão, sem texto | carousel | 1 | anotado |
| `compare-rotulos-espelhados` | Rótulos do compare como par espelhado ("O que a IA te dá" / "O que ela não dá") e mais itens | carousel | 1 | anotado |
| `design-sem-categoria` | Nenhum badge de categoria no slide | carousel | 1 | virou regra: gerador |
| `sem-frase-redundante` | Não repetir nem explicar o que o leitor já deduz do que foi dito: o implícito (pressuposto e subentendido) fica implícito | carousel, linkedin | 2 | anotado |
| `enumeracao-sem-argumento` | Numa lista que é enumeração, todo item tem a mesma forma; argumento ou caso pessoal não entra no meio | carousel | 1 | anotado |
| `dar-tempo-ao-leitor` | Apresentar o fato com um pouco de contexto antes do impacto ("Os dados vazados foram..." em vez de "Vazou...") pra pessoa entender antes de se assustar | carousel | 1 | anotado |
| `exemplos-antes-do-principio` | No texto do post, os exemplos (fatos, casos) vêm primeiro e o princípio aparece no penúltimo parágrafo, antes do fechamento | linkedin | 1 | anotado |
| `legenda-curta` | Legenda do Instagram com 2 parágrafos curtos: posição + conclusão, e o que tem nos slides com link na bio | instagram | 2 | virou regra: passo 4 do `republish-blog-post/SKILL.md` |
| `resolver-o-judge` | Achado do AI judge que bate com um pedido do João é entendido e resolvido reescrevendo, não só listado | instagram | 1 | virou regra: `republish-blog-post/references/voice.md` |
| `sem-aviso-de-ia-na-abertura` | Nunca abrir dizendo que o texto foi escrito com IA; se for argumento, vai mais pra baixo | blog-post | 1 | virou regra: `write-blog-post` e `republish-blog-post` 6b |
| `dizer-onde-viu` | Ao citar uma afirmação de outra pessoa, dizer onde o João viu ("Vi no LinkedIn que..."), sem exagerar o alcance ("frase que tá em todo lugar") | short-posts | 1 | anotado |
| `mesmo-fluxo-em-toda-superficie` | Toda superfície, até o Discord, passa pelo mesmo fluxo e parte da estrutura dos textos já aprovados | short-posts | 1 | virou regra: passo 9 do `republish-blog-post` |
| `conclusao-no-fim` | O último ou o penúltimo parágrafo de todo texto de post traz a conclusão do argumento do João, ou um reforço dele | linkedin | 1 | virou regra: `republish-blog-post/references/voice.md` (pedido explícito dele) |
| `exemplo-amarrado-a-tese` | Cada exemplo se liga de volta à afirmação que o post contesta, em vez de ficar solto | linkedin | 1 | anotado |
| `experiencia-propria-entre-parenteses` | Caso pessoal contado como exemplo geral, com "(experiência própria)" no fim, em vez de narrar em 1ª pessoa | linkedin | 1 | anotado |
| `convergir-pro-blog` | Toda peça fora do blog entrega valor real mas segura parte da implementação/mecanismo pra gerar curiosidade genuína e convergir o leitor pro post | geral | 1 | virou regra: `republish-blog-post/SKILL.md` e `references/carousel.md` |

## Conflitos com as regras atuais

Pedidos do João que batem de frente com uma regra do `writing-rules` ou com o AI judge. Enquanto o conflito não for resolvido, o pedido do João vence nesta superfície, e o conflito fica aqui pra decidir se a regra muda.

| Regra | O que ela pede | O que o João pediu | Onde |
|---|---|---|---|
| `bluf-title` (lint `title-topic` + judge) | Título é a conclusão, nunca um tópico | "O que eu estudaria se..." só passa porque o slide 10 é `summary` (isento); num slide comum, o lint barraria | carousel |
| judge `transplant` e `voice-survival` | Manter o episódio vivido do João (o projeto no Firestore) | Explicar SQL × NoSQL em vez do episódio | carousel, slide 5 |
| judge `technical-precision` | Dizer o denominador e como o número foi medido | "170 apps" sem o "de 1.645" | carousel, slide 3 |
| lint `voice-first-person` (mínimo de 15 por mil palavras) | Mais "eu" no texto | Fato sem opinião nos slides de dado, o que derruba a 1ª pessoa | carousel |
