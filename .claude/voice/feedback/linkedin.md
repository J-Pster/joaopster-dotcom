# Feedback: linkedin

Texto do post do LinkedIn, primeiro comentário e repost. Formato e processo em `README.md`.

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · post, 2º parágrafo, última frase

- tipo: estrutura
- antes: "...and that became CVE-2025-48757. Without RLS, anyone with the public key from the frontend reads the whole database."
- depois: frase removida
- por quê (João): "ela é redundante"; "você já falou que os dados foram vazados, está implícito"; "você tem que entender como escrever coisas implícitas"
- por quê (inferido): o que o leitor deduz do que já foi dito (pressuposto, subentendido) não precisa ser dito; explicar de novo soa como IA e trata o leitor como lento
- padrão: sem-frase-redundante
- status: aplicado; geral (vale pra todo texto)

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · post, 3º parágrafo, Firestore

- tipo: estrutura
- antes: "I've also worked on a project with a few hundred thousand users and relational data stored in Firestore. We couldn't do relations properly, there was no standard for security rules, and migrating it was misery."
- depois (João): "Um outro exemplo seria pessoas que usam o Firestore como banco principal da aplicação. Geralmente o banco principal precisa lidar com relações, e o Firestore é um banco de documentos, então não lida bem com relações. E isso pode causar tal coisa (experiência própria)."
- depois (aplicado): "Another example is people who use Firestore as their app's main database. A main database usually has to handle relations, and Firestore is a document database, so it doesn't handle them well, and migrating off it later is misery (personal experience)."
- por quê (João): a 1ª pessoa "até que tá legal", é só "um outro jeito de dizer a mesma coisa"
- por quê (inferido): o exemplo geral serve pro leitor se reconhecer; o "(experiência própria)" mantém a prova sem virar história
- padrão: experiencia-propria-entre-parenteses
- status: aplicado; levado pro fio do X, Discord e Instagram em 2026-12-01

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · post, estrutura dos parágrafos

- tipo: estrutura
- antes: o princípio ("AI writes the code, but it only multiplies what you already know") abria o parágrafo do Lovable; o setup de IA vinha antes do parágrafo "The post also covers..."
- depois: hook, Lovable, Firestore, princípio no penúltimo parágrafo, setup de IA no último; o parágrafo "The post also covers..." saiu
- por quê (João): os exemplos (Lovable, Firestore) vêm primeiro e o penúltimo diz "exatamente o princípio": a IA "apenas multiplica aquilo que você faz", "aumenta a sua produtividade, não te transforma em um bom desenvolvedor"
- padrão: exemplos-antes-do-principio
- status: aplicado; o judge marcou o princípio como genérico (`transplant`), resolvido com a enumeração do slide 7 (dev bom, dev ruim, 10x)

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · post, Firestore, enquadramento

- tipo: estrutura
- antes: "Another example is people who use Firestore as their app's main database."
- depois (João): "um outro exemplo de como pessoas que acham que um 15-year-old com Claude Code consegue fazer tudo é achar que o Firestore é um banco bom para ser o banco principal", e explicar o porquê, pra dar a entender que a pessoa não sabe a diferença entre banco relacional e não relacional
- depois (aplicado): "Another example of thinking a 15-year-old with Claude Code can do it all is picking Firestore as your app's main database because "it's faster to get started". [...] Whoever picks it for that usually doesn't know the difference between a relational and a non-relational database."
- por quê (João): ligar o exemplo à tese do post (a frase do LinkedIn sobre o garoto de 15 anos)
- por quê (inferido): cada exemplo amarra de volta à afirmação que o post contesta, em vez de ficar solto
- padrão: exemplo-amarrado-a-tese
- status: aplicado

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · post, setup de IA

- tipo: frase
- antes: "The AI setup of someone who programs for a living has more than a prompt box. Mine is Claude Code with a few dozen skills I wrote, thousands of lint and Stylelint rules, tens of thousands of unit tests, hooks before every push and at deploy, and a sanity check that simulates a real user after each deploy."
- depois: "In my setup, Claude Code writes the code with a few dozen skills I made, and checks force it to come out the way I want. Thousands of lint and Stylelint rules block what breaks the standard, tens of thousands of unit tests run in a hook before every push, and after each deploy a sanity check simulates a real user."
- por quê (João): "não gostei do jeito que ele tá"; pediu pra reescrever seguindo as regras aprendidas, sem dizer o que incomodava
- padrão: -
- status: aplicado; o porquê exato fica pra perguntar

## 2026-12-01 · ia-nao-transforma-ninguem-em-dev · post inteiro

- tipo: aprovado
- antes: a versão com hook, Lovable, Firestore amarrado à tese, princípio no penúltimo parágrafo e setup no último
- depois: igual
- por quê (João): "Eu achei sensacional, ficou ótimo"; quer como padrão que o último ou o penúltimo parágrafo tenha a conclusão do que ele quer dizer, ou um reforço do argumento
- padrão: conclusao-no-fim
- status: aprovado; virou regra: `references/voice.md` do `republish-blog-post`
