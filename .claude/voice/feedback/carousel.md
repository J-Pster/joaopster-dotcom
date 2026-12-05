# Feedback: carrossel

Formato e processo em `README.md`. Vale pro carrossel do LinkedIn (EN) e do Instagram (PT): o feedback é dado no PT e aplicado nos dois.

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · todos os slides, canto superior direito

- tipo: design
- antes: badge do tópico ("IA") no canto superior direito de cada slide
- depois: sem badge; removido do gerador (`scripts/carousel/slides.ts`, `header()`)
- por quê (João): "Horrível"; "eu não quero que nenhum carrossel futuro tenha aquela categoria no canto superior direito"
- padrão: design-sem-categoria
- status: virou regra: gerador

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 1 (cover), kicker

- tipo: design
- antes: kicker "Minha opinião" grande no topo da capa
- depois: sem mudança ainda
- por quê (João): reclamou do "minha opinião, que aparece grandão no primeiro item", sem dizer o que pôr no lugar
- padrão: -
- status: pendente

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 1 (cover), título

- tipo: título
- antes: "A IA escreve 100% do meu código e não faz ninguém virar dev"
- depois: "A IA não transforma ninguém em desenvolvedor"
- por quê (João): o título da capa é o título do post
- padrão: capa-titulo-do-post
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 1 (cover), subtítulo

- tipo: frase
- antes: "6 anos programando, startup com 500+ usuários e perto de 2 milhões de linhas escritas com IA, contadas com script. O que o prompt não te dá."
- depois: "Vi no LinkedIn que uma criança de 15 anos com Claude Code faz o que um dev levava anos pra aprender, e eu discordo."
- por quê (João): "muito texto de IA"; o subtítulo é o resumo do post que aparece no site (a `description`), encurtado se precisar
- por quê (inferido): currículo empilhado e fechamento de chamada ("O que o prompt não te dá") soam como copy de anúncio
- padrão: capa-subtitulo-description
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 2 (compare), rótulos e itens

- tipo: estrutura
- antes: rótulos "O que a IA dá" / "Você decide", 3 itens por coluna
- depois: rótulos "O que a IA te dá" / "O que ela não dá", 4 itens por coluna (o gerador passou a aceitar até 4)
- por quê (João): 3 itens era pouco; não disse por que os rótulos novos
- por quê (inferido): o par espelhado lê como uma frase só, o "Você decide" mudava o sujeito
- padrão: compare-rotulos-espelhados
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 2 (compare), título

- tipo: aprovado
- antes: "Escrever código ficou fácil, fazer software que dura continua difícil"
- depois: igual
- por quê (João): "muito legal"
- padrão: -
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 3 (stat), label

- tipo: frase
- antes: "de 1.645 apps do Lovable vazavam dados com RLS mal configurada"
- depois: "170 apps do Lovable vazaram dados com RLS mal configurada"
- por quê (João): "você tem que aprender uma questão mais sobre engajamento"; "não precisa falar, como a quantidade é pouca"
- por quê (inferido): o denominador grande enfraquece o número que importa
- padrão: numero-sem-denominador
- status: aplicado (conflita com o judge `technical-precision`, ver README)

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 3 (stat), body

- tipo: frase
- antes: "Vazou e-mail, telefone, dado de pagamento e chave de API, e isso virou a CVE-2025-48757."
- depois: "Os dados vazados foram e-mail, telefone, dado de pagamento e chave de API, o que virou a CVE-2025-48757."
- por quê (João): "você adiciona um pouco mais de contexto"; "se você falar, os dados vazados foram, a pessoa tem tempo de entender"; "você fala, vazou tal coisa, a pessoa assusta"
- padrão: dar-tempo-ao-leitor
- status: aplicado; levado pro LinkedIn, X e Threads em 2026-12-01

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 3 (stat), body, 2ª frase

- tipo: estrutura
- antes: "Eu mesmo já achei chave exposta fazendo análise de SaaS por aí."
- depois: frase removida
- por quê (João): a fonte já está embaixo do slide
- por quê (inferido): também mistura experiência dele num slide de fato
- padrão: sem-frase-redundante
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 4 (flow), RLS

- tipo: aprovado
- antes: "Sem RLS, a chave pública do front lê o banco inteiro", 4 passos do Supabase até o banco aberto, legenda do Moltbook
- depois: igual
- por quê (João): "OK"
- padrão: -
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 5 (compare), Firestore

- tipo: estrutura
- antes: título "O Firestore é NoSQL, e nosso dado relacional quebrou nele", colunas "O dado pedia" / "O Firestore deu" (o episódio do projeto dele)
- depois: título "O Firestore é NoSQL, e muito dev não sabe a diferença pro SQL", colunas "SQL (Postgres)" / "NoSQL, Firestore" explicando a diferença
- por quê (João): explicar que o Firestore é NoSQL, que muito dev não entende a diferença, e mostrar a diferença entre os dois
- por quê (inferido): o leitor do carrossel não conhece o projeto; o conceito ensina, o episódio só faz sentido no post
- padrão: carrossel-nao-e-post
- status: aplicado (conflita com o judge `transplant`/`voice-survival`, ver README)

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 6 (flow), setup de IA

- tipo: título
- antes: título "O Claude Code escreve, e lint, teste e hook conferem"; legenda "Regra que só existe no .md é sugestão, regra no lint vira obrigação."
- depois (João): "Não confie em .mds para garantir que a sua IA segue os padrões", com o passo a passo da pirâmide de confiança explicado de um jeito simples
- depois (aplicado): "Não confie em .md pra garantir que a IA segue seu padrão"; passos: regra no .md, lint e Stylelint, teste unitário + hook de push, hook de deploy + sanity check; legenda com os 6 a 8 chats (encurtado pro limite do título)
- por quê (João): "é muito escrita de IA isso aqui"
- padrão: titulo-natural
- status: aplicado com ajuste (título encurtado)

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 7 (list), multiplicador

- tipo: título
- antes: "A IA multiplica o que você já é, pro bem e pro mal"
- depois: "A IA multiplica a qualidade do código que você mesmo escreveria"; itens pedidos: dev bom continua fazendo código bom, dev ruim continua fazendo código ruim, a única diferença é que todos entregam 10x mais. A IA acrescentou sem ele pedir: "Quem não é dev entrega código quebrado e inseguro" e "Eu vi dev contratado subir código bugado de IA em mais de uma empresa" (este pra dar 1ª pessoa ao lint `voice-first-person`); falta ele aprovar
- por quê (João): não disse
- por quê (inferido): "o que você já é" é abstrato; "qualidade do código" diz o que é multiplicado
- padrão: titulo-natural
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · geral, fato e opinião

- tipo: estrutura
- antes: slides de dado com a opinião ou a experiência do João na mesma frase (ex.: slide 3 com "eu mesmo já achei chave exposta")
- depois: slides 3, 8 e 9 só com fato; a experiência dele foi pros slides 6 e 7
- por quê (João): nunca misturar fato de pesquisa e opinião no mesmo texto do slide
- padrão: fato-separado-de-opiniao
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 9 (point), estudo da Anthropic

- tipo: título
- antes: "Quem deixou a IA fazer tudo tirou 17% a menos no estudo da Anthropic"
- depois (João): "Quem usa IA tem cerca de 17% a menos de compreensão de código do que quem não usa"
- depois (aplicado): "Quem deixa a IA escrever tem cerca de 17% menos compreensão do código"; trocado "quem usa IA" por "quem deixa a IA escrever" porque no estudo quem usou a IA pra pedir explicação aprendeu mais
- por quê (João): título no formato do dado
- padrão: titulo-e-o-dado
- status: aplicado com ajuste (precisão do estudo)

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 10 (summary), título

- tipo: título
- antes: "Começando hoje, eu estudaria coisa de sênior desde cedo"
- depois: "O que eu estudaria se estivesse começando hoje"
- por quê (João): título natural, do jeito que ele falaria
- padrão: titulo-natural
- status: aplicado (conflita com o `bluf-title`, ver README)

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · slide 11 (cta)

- tipo: estrutura
- antes: título "O post completo tem todas as fontes e a história inteira", com texto embaixo listando o que tem no post
- depois: título "Acesse meu blog e leia o post completo", sem texto, só o botão joaopster.com (o `body` do cta virou opcional no gerador)
- por quê (João): o texto de baixo era "um lixo", "esse monte de texto aleatório", "nem devia ter"
- padrão: cta-curto
- status: aplicado

## 2026-11-30 · ia-nao-transforma-ninguem-em-dev · geral, cara de IA

- tipo: frase
- antes: frases que funcionam no post ("O Firestore é NoSQL, e nosso dado relacional quebrou nele") levadas pro slide
- depois: no slide, explicar o conceito pro leitor em vez de contar o episódio
- por quê (João): os textos "parecem de IA", "parece que você nem rodou o Humanizer"; a técnica do post não serve pro carrossel
- processo: rodar o humanizer e as técnicas de escrita nos textos do carrossel antes de mostrar, não só o lint
- padrão: carrossel-nao-e-post
- status: aplicado

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · slide 7 (list), itens 3 e 4

- tipo: estrutura
- antes: "Quem não é dev entrega código quebrado e inseguro" e "Eu vi dev contratado subir código bugado de IA em mais de uma empresa" (acrescentados pela IA, sem pedido)
- depois: removidos; ficaram dev bom, dev ruim e "A única diferença é que todos entregam 10x mais"
- por quê (João): "a gente está fazendo uma enumeração"; "esses dois são argumentos, eles não combinam muito bem dentro de uma enumeração"; não achou o texto ruim, só fora de lugar
- padrão: enumeracao-sem-argumento
- status: aplicado (o lint `voice-first-person` passou mesmo sem o item em 1ª pessoa)

## 2026-12-04 · escrever-post-com-ia-sem-cara-de-ia · carrossel 1 e texto, propósito de conversão pro blog

- tipo: estrutura
- antes: carrossel 1 e texto do LinkedIn fechavam todos os loops (entrevista completa, 4 passos, hierarquia de voz inteira e checklist final), sem deixar motivo concreto pra clicar no blog
- depois: entrega valor real (problema, estudos, virada da entrevista e armadilha de contexto) e segura de propósito a implementação completa (75 regras testadas, hooks, judge calibrado e setup do plugin), abrindo curiosidade genuína pro post antes do CTA
- por quê (João): "os posts fora do blog tem um objetivo subto, convergir pessoas ao blog, este carrocel eu sinto que ele meio que esta vivendo sem proposuto mesmo que no fim diga do post. Ele tem que ser feito tendendo a mostrar parte do que o post diz e dar curiosidade pqra convergir a pessoa a ler o post"
- padrão: convergir-pro-blog
- status: aplicado; virou regra: `republish-blog-post/SKILL.md` e `references/carousel.md`; geral
