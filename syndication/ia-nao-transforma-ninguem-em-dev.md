<!-- Built by npm run syndicate:build from republish/ia-nao-transforma-ninguem-em-dev/. Committing this file publishes the post. -->

## Dev.to

```
ai, career, programming, beginners
```

## TabNews

~~~~~
Esses dias eu vi um post no LinkedIn dizendo que hoje uma criança de 15 anos com Claude Code faz o que um desenvolvedor levava anos de experiência pra fazer. Eu discordo, porque essa frase confunde escrever código com fazer o trabalho de um desenvolvedor.

Pra você saber de onde eu falo, eu programo faz seis anos. Fiz a Trybe, um bootcamp de mais de 1.500 horas, e mesmo assim a maior parte do que eu sei eu aprendi sozinho. Hoje eu tenho uma startup que eu ainda não posso dizer o nome, com 10 meses de vida e mais de 500 usuários, e eu escrevi uns 87% do código dela, perto de 2 milhões de linhas, sem contar teste, migration nem arquivo gerado (eu contei com script, não é chute). E 100% desse código passa por IA, eu não escrevo mais uma linha de código na mão faz tempo. Então não, eu não sou contra IA.

## A porta de entrada da programação foi derrubada

Numa coisa o post do LinkedIn tá certo, hoje qualquer um escreve código. Você abre o Lovable, o Bolt ou o próprio Claude Code, descreve o que quer e sai uma tela funcionando.

O nome disso pegou em fevereiro de 2025, quando o Andrej Karpathy [chamou de "vibe coding"](https://simonwillison.net/2025/Feb/6/andrej-karpathy/) esse jeito de programar em que você "esquece que o código existe". Só que muita gente esqueceu da outra metade do tweet, em que ele mesmo diz que isso é "not too bad for throwaway weekend projects", projeto descartável de fim de semana, e tem gente usando isso pra guardar dado de cliente.

Escrever código nunca foi a parte difícil. O difícil é fazer um software que dura, que dá pra manter, que escala, com uma infraestrutura escalável e de custo previsível no fim do mês. Isso a IA não te dá de graça, porque pra pedir a arquitetura certa você precisa saber qual é a arquitetura certa.

## Escrever código ficou fácil, arquitetura e infra continuam difíceis

Pergunta pra quem virou "dev" em sete dias o que é um design pattern, o que muda entre um monólito e microsserviços, ou como funciona uma arquitetura em camadas. Na maioria das vezes a pessoa não sabe, porque nunca estudou, e quando o sistema cresce ela não tem nem o vocabulário pra entender o que tá errado.

Com infraestrutura é pior ainda. Tem muita gente se apresentando como desenvolvedor que nunca abriu o console da AWS e usa Supabase e Firebase achando que tá fazendo infraestrutura. Eu não tenho nada contra o Supabase, por baixo ele é um Postgres com autenticação, storage e uma API REST gerada em cima. O que me incomoda é quem usa sem saber que a segurança depende de RLS (Row Level Security, as regras que dizem qual usuário pode ler qual linha do banco) e que, sem isso configurado, qualquer um com a chave pública do front lê o banco inteiro.

Em 2025 um pesquisador achou 170 apps feitos no Lovable vazando dados por RLS mal configurada. Os dados vazados foram e-mail, telefone, dado de pagamento e chave de API, e a falha virou a [CVE-2025-48757](https://nvd.nist.gov/vuln/detail/CVE-2025-48757). Em fevereiro de 2026 a Wiz achou o [banco inteiro do Moltbook aberto](https://www.wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys) pelo mesmo motivo, com cerca de 1,5 milhão de tokens expostos, e o fundador tinha dito publicamente que não escreveu uma linha de código.

### Firebase não é "o banco de dados"

O Firebase é uma plataforma, e os bancos dentro dele são o [Firestore e o Realtime Database](https://firebase.google.com/docs/database/rtdb-vs-firestore). O Firestore é um banco de documentos, NoSQL. Banco NoSQL não é ruim, a Amazon guarda muita coisa no DynamoDB. O erro é pegar um dado relacional, que precisa de join, de transação e de integridade, e enfiar num banco de documentos sem modelar nada.

Eu já trabalhei num projeto assim, com algumas centenas de milhares de usuários, o banco no Firestore e o back-end num monte de Cloud Functions. O custo era muito alto, a gente não conseguia fazer relação entre os dados direito, não tinha padrão de regra de segurança (praticamente qualquer coisa podia mudar qualquer documento) e um documento era de um jeito e o do lado era de outro. Migrar aquilo era um sofrimento.

### Lovable não é ferramenta de dev

Pra fazer um protótipo e validar uma ideia, o Lovable é ótimo. O que me revolta é gente que acha que o Lovable é a ferramenta de um dev e não tem ideia de como é o setup de IA de quem programa de verdade.

O meu é o Claude Code com algumas dezenas de skills que eu escrevi, um monte de hooks e milhares de regras de lint e de Stylelint. Na startup a gente tem dezenas de milhares de testes unitários, hook antes de cada push, hook na hora do deploy, uma esteira de CI/CD enorme e um sanity check que simula um usuário de verdade depois de cada deploy. No dia a dia eu tenho de seis a oito chats de IA abertos, cada um com dezenas de subagentes. O meu [WakaTime](https://wakatime.com/@JoaoPster) (o plugin que registra o tempo que eu passo programando no editor) é público.

## Quem tá vendendo o atalho

Pesquisa "crie seu SaaS sem saber programar" e você acha um monte de gente prometendo te transformar em dev em sete dias. Eu nunca comprei um desses, e nem vou, porque pra mim isso é golpe. O golpista engana a pessoa, pega o dinheiro dela e ainda deixa ela pra trás, e ela acha que aprendeu, com um app inseguro no ar e sem a base pra perceber o tamanho do problema. Eu fiz um curso de mais de 1.500 horas e sei o quanto ainda me faltava quando terminei.

## A IA multiplica o que você já é

A IA só multiplica o que você já faz. Ela aumenta a sua produtividade, mas não te transforma em um bom desenvolvedor. Dev bom com IA continua fazendo código bom, dev ruim continua fazendo código ruim, e os dois entregam dez vezes mais.

Eu já vi dev contratado entregando código bugado gerado por IA em mais de uma empresa. Na pesquisa de 2025 do Stack Overflow, a frustração número um de quem usa IA pra programar foi código ["quase certo, mas não exatamente"](https://survey.stackoverflow.co/2025/ai), que 66% dos devs citaram. Quem não sabe programar não consegue nem ver onde tá o "quase".

Eu mesmo já usei a IA como muleta. Eu sabia teste unitário mas não sabia fazer teste de integração, e fui soberbo o suficiente pra pedir pra IA fazer sem entender como funcionava. Cada conserto da IA quebrava de novo e eu não fazia ideia do porquê. Quando caiu a ficha eu pensei que tinha sido muito idiota, era só ter aprendido primeiro e pedido depois.

Em janeiro de 2026 a Anthropic publicou um [estudo com 52 engenheiros aprendendo uma biblioteca nova](https://www.anthropic.com/research/AI-assistance-coding-skills). Quem aprendeu com a IA fazendo por ele tirou em média 17% a menos num teste de compreensão, e a maior diferença foi em debugging. Quem usou a IA pra pedir explicação aprendeu mais.

## A IA vai acabar com o desenvolvedor?

Com o desenvolvedor do jeito que ele é hoje, eu acho que vai. O dev vai parar de escrever código e vai virar a pessoa que define a arquitetura, a infraestrutura e como as coisas têm que funcionar. Eu já trabalho assim, a IA escreve e eu decido.

Em março de 2025 o Dario Amodei [disse](https://www.cfr.org/event/ceo-speaker-series-dario-amodei-anthropic) que em três a seis meses a IA ia escrever 90% do código, e na mesma fala disse que o programador ainda ia precisar definir o design e a segurança do sistema, só que essa segunda parte quase ninguém repete. A vaga de júnior tá mesmo mais difícil, um [estudo de Stanford](https://digitaleconomy.stanford.edu/publications/canaries-in-the-coal-mine) mostra a contratação de gente de 22 a 25 anos nas profissões mais expostas à IA bem abaixo da tendência, mas os próprios autores dizem que não dá pra afirmar que a IA é a causa.

## O que eu estudaria se começasse hoje

Primeiro, aprender a aprender, e o Fabio Akita tem [um vídeo de 2020 sobre isso](https://www.youtube.com/watch?v=oUPaJxk6TZ0) que eu recomendo. Depois, a base, como a internet funciona, o que acontece entre o navegador e o servidor, e escrever muito código, porque é escrevendo que você entende o que a IA tá te entregando. E aí, bem mais cedo do que a gente aprendia antes, as coisas de sênior, arquitetura, infraestrutura, design patterns e modelagem de software, que no [outro vídeo do Akita](https://www.youtube.com/watch?v=SmYQcaP1Jgw) é representar o mundo real no código.
~~~~~

## X EN

```
In 2025 a researcher found 170 Lovable apps leaking data through misconfigured row-level security. The leaked data was emails, payment data and API keys (CVE-2025-48757). 100% of my code goes through AI. It makes me faster, but it won't make anyone a dev.
```

```
Hiring of 22 to 25 year olds in the jobs most exposed to AI fell well below trend in a Stanford study, but its authors can't say AI is the cause. I don't think the dev career is over, a junior just has to learn the senior stuff earlier.
```

## X Fio EN

```
A LinkedIn post said a 15-year-old with Claude Code does what used to take a developer years. I've programmed for 6 years and wrote close to 2M lines at my startup with AI (script count, no tests or generated files), and I disagree, because writing code was never the hard part.
```

```
Supabase security depends on RLS (Row Level Security, which user reads which row). Without it, the frontend's public key reads the whole database. Wiz found Moltbook, whose founder said he wrote no code, leaking ~1.5M tokens that way in 2026.
```

```
Another example of thinking a 15-year-old with Claude Code can do it all is picking Firestore as your main database because "it's faster to get started". Main databases need relations, and Firestore is a document database that doesn't handle them well (personal experience).
```

```
In Anthropic's January 2026 study, 52 engineers learned a new library. Those who let AI write the code scored 17% lower on a comprehension quiz than those who coded by hand, with the biggest gap in debugging.
```

```
AI only multiplies what you already do. A good dev with AI keeps writing good code, a bad one keeps writing bad code, and both just ship more of it.
```

```
In my setup, Claude Code writes the code with a few dozen skills I made, and thousands of lint rules, tens of thousands of unit tests and a sanity check after every deploy force it to come out the way I want.
```

## X Fio EN

```
Early on I knew unit testing but not integration testing, and I was arrogant enough to ask AI to write the integration tests without understanding how they worked. It broke, I asked AI to fix it, it broke again, and I had no idea why.
```

```
All I had to do was learn it first and ask later. Using AI as a crutch means asking for everything ready-made, with no patience or discipline to learn before doing, and moving on without understanding anything.
```

```
Juniors have to keep writing code, lots of it, because writing it is how you understand what the AI is handing you. Skip that and the next test it breaks will look as mysterious as mine did.
```

```
These days I do it in the other order. I use AI to explain what I don't know before I ask it to build, and I even use it to make the courses I study with. AI teaches well, if you ask it to teach you.
```

```
Asking before learning is what put me in that loop of broken tests, and AI can only build well for someone who understood the concept first. My rule now is to learn it, then ask.
```

## Bluesky EN

```
In 2025 a researcher found 170 Lovable apps leaking data through misconfigured row-level security. The leaked data was emails, payment data and API keys (CVE-2025-48757). 100% of my code goes through AI. It makes me faster, but it won't make anyone a dev.
```

```
Hiring of 22 to 25 year olds in the jobs most exposed to AI fell well below trend in a Stanford study, but its authors can't say AI is the cause. I don't think the dev career is over, a junior just has to learn the senior stuff earlier.
```

## Bluesky Fio EN

```
A LinkedIn post said a 15-year-old with Claude Code does what used to take a developer years. I've programmed for 6 years and wrote close to 2M lines at my startup with AI (script count, no tests or generated files), and I disagree, because writing code was never the hard part.
```

```
Supabase security depends on RLS (Row Level Security, which user reads which row). Without it, the frontend's public key reads the whole database. Wiz found Moltbook, whose founder said he wrote no code, leaking ~1.5M tokens that way in 2026.
```

```
Another example of thinking a 15-year-old with Claude Code can do it all is picking Firestore as your main database because "it's faster to get started". Main databases need relations, and Firestore is a document database that doesn't handle them well (personal experience).
```

```
In Anthropic's January 2026 study, 52 engineers learned a new library. Those who let AI write the code scored 17% lower on a comprehension quiz than those who coded by hand, with the biggest gap in debugging.
```

```
AI only multiplies what you already do. A good dev with AI keeps writing good code, a bad one keeps writing bad code, and both just ship more of it.
```

```
In my setup, Claude Code writes the code with a few dozen skills I made, and thousands of lint rules, tens of thousands of unit tests and a sanity check after every deploy force it to come out the way I want.
```

## Bluesky Fio EN

```
Early on I knew unit testing but not integration testing, and I was arrogant enough to ask AI to write the integration tests without understanding how they worked. It broke, I asked AI to fix it, it broke again, and I had no idea why.
```

```
All I had to do was learn it first and ask later. Using AI as a crutch means asking for everything ready-made, with no patience or discipline to learn before doing, and moving on without understanding anything.
```

```
Juniors have to keep writing code, lots of it, because writing it is how you understand what the AI is handing you. Skip that and the next test it breaks will look as mysterious as mine did.
```

```
These days I do it in the other order. I use AI to explain what I don't know before I ask it to build, and I even use it to make the courses I study with. AI teaches well, if you ask it to teach you.
```

```
Asking before learning is what put me in that loop of broken tests, and AI can only build well for someone who understood the concept first. My rule now is to learn it, then ask.
```

## LinkedIn carrossel

```
100% of my code goes through AI, and I still disagree with the LinkedIn post saying a 15-year-old with Claude Code does what used to take a developer years. I've been programming for six years, and at my startup (10 months, 500+ users) I wrote about 87% of the code, close to 2 million lines, not counting tests, migrations or generated files (I counted with a script).

In 2025 a researcher found 170 Lovable apps leaking user data through misconfigured RLS (Row Level Security, the rules that say which user can read which row). The leaked data was emails, phone numbers, payment data and API keys, and the flaw became CVE-2025-48757.

Another example of thinking a 15-year-old with Claude Code can do it all is picking Firestore as your app's main database because "it's faster to get started". A main database almost always has to handle relations between the data, and Firestore is a document database (NoSQL), so it doesn't handle relations well. Whoever picks it for that usually doesn't know the difference between a relational and a non-relational database. The cost gets very high, and migrating off it later is hard (personal experience).

AI only multiplies what you already do. It makes you more productive, but it doesn't turn you into a good developer. A good developer with AI keeps writing good code, a bad one keeps writing bad code, and both ship 10x more.

In my setup, Claude Code writes the code with a few dozen skills I made, and checks force it to come out the way I want. Thousands of lint and Stylelint rules block what breaks the standard, tens of thousands of unit tests run in a hook before every push, and after each deploy a sanity check simulates a real user.
```

```
Karpathy coined "vibe coding" in February 2025, and in the same tweet he said it's "not too bad for throwaway weekend projects". Some people are using it to store customer data.

In Portuguese
https://joaopster.com/pt/blog/ia-nao-transforma-ninguem-em-dev/?utm_source=linkedin

In Spanish
https://joaopster.com/es/blog/la-ia-no-convierte-a-nadie-en-desarrollador/?utm_source=linkedin
```

```
AI doesn't turn anyone into a developer
```

## LinkedIn texto

```
I've found exposed keys myself while looking into SaaS products out there, and a lot of people building them call themselves developers without ever having opened the AWS console, logged into Azure or learned what GCP stands for. They use Supabase and Firebase and think they're doing infrastructure.

I have nothing against Supabase. Under the hood it's Postgres, with auth, storage and a generated REST API on top, it's open source, the managed service runs on AWS and you can host it yourself. What bothers me is using it with no idea of any of that, because then you don't know there's a Postgres underneath or which part of the stack is yours to take care of.

At my startup all the architecture and all the infrastructure, since day zero, were my decisions, and AI wrote the code inside them.
```

```
Firebase is a platform, and the databases inside it are Firestore and the Realtime Database. When a developer says "database", almost everyone pictures Postgres or MySQL.

In Portuguese
https://joaopster.com/pt/blog/ia-nao-transforma-ninguem-em-dev/?utm_source=linkedin

In Spanish
https://joaopster.com/es/blog/la-ia-no-convierte-a-nadie-en-desarrollador/?utm_source=linkedin
```

## LinkedIn carrossel

```
I did a 1,500-hour bootcamp and still lacked a lot when I finished, so a course that promises to make you a developer in 7 days is a scam to me, and I've never bought one.

Search for "developer course" or "build your SaaS without knowing how to code" and you'll find plenty of people selling exactly that. They exploit something every human being has, the urge to get things fast, which today, with so much cheap dopamine, is stronger than ever. It's the old "easy money, fast", now dressed up as AI.

What bothers me most is that it hurts people. The seller takes their money and leaves them behind, thinking they learned something, with an insecure app online and without the foundation to see how big the problem is. Ask someone who became a "dev" in seven days what a design pattern is, or when a monolith makes more sense than microservices, and most of the time they don't know, because they never studied it. When the system grows and the problems show up, they don't even have the vocabulary to understand what's wrong.

The post is in three languages, and the Portuguese and Spanish versions are in the first comment.
```

```
Trybe, the bootcamp I did, is Brazilian, and even after it most of what I know I learned on my own, because I'm self-taught and when I want something I don't let go.

In Portuguese
https://joaopster.com/pt/blog/ia-nao-transforma-ninguem-em-dev/?utm_source=linkedin

In Spanish
https://joaopster.com/es/blog/la-ia-no-convierte-a-nadie-en-desarrollador/?utm_source=linkedin
```

```
Why I don't buy 7-day developer courses
```

## LinkedIn texto

```
I've seen hired developers ship buggy, random, senseless AI-generated code at more than one company, so this isn't only a beginner problem.

The door into programming got knocked down. You open Lovable, Bolt or Claude Code, describe what you want and a working screen comes out, great for a prototype or for validating an idea. Writing code was never the hard part, though. The hard part is software that lasts, that you can maintain, that can grow and scale, with infrastructure that doesn't go down and doesn't ruin you at the end of the month. To ask AI for the right design, you have to know what a right design looks like.

I think the developer's job will stop being writing code and become defining the architecture, the infrastructure and how things have to work, and I already work like that, AI writes and I decide.
```

```
My WakaTime is public, and the top of my site shows the total hours I've coded.

In Portuguese
https://joaopster.com/pt/blog/ia-nao-transforma-ninguem-em-dev/?utm_source=linkedin

In Spanish
https://joaopster.com/es/blog/la-ia-no-convierte-a-nadie-en-desarrollador/?utm_source=linkedin
```

## Instagram

```
100% do meu código passa por IA, e mesmo assim eu discordo de quem diz que uma criança de 15 anos com Claude Code faz o trabalho de um dev. A IA aumenta a sua produtividade, mas não te transforma em um bom desenvolvedor.

Nos slides tem os apps do Lovable que vazaram dados por RLS (as regras de qual usuário lê qual linha do banco) mal configurada e a diferença entre um banco SQL e o Firestore. O post completo tá no blog, link na bio. Salva pra consultar depois.

#programação #claudecode #segurançadainformação
```

```
Capa com a foto do João Pster e o título do post, "A IA não transforma ninguém em desenvolvedor"
```

```
Duas colunas, o que a IA te dá (tela a partir de um prompt, protótipo, código no Lovable) e o que ela não dá (monólito ou microsserviços, RLS, infra com custo previsível, design pattern)
```

```
Número 170 em destaque, de apps do Lovable que vazaram e-mail, telefone, dado de pagamento e chave de API com RLS mal configurada, a CVE-2025-48757
```

```
Fluxo em 4 passos de como um app no Supabase sem RLS deixa a chave pública do front ler o banco inteiro, como no vazamento do Moltbook
```

```
Duas colunas com a diferença entre um banco SQL, como o Postgres, e um NoSQL, como o Firestore
```

```
Fluxo do setup de IA do João, da regra escrita no .md até lint, testes com hook de push e sanity check no deploy
```

```
Lista de como a IA multiplica a qualidade do código, em que dev bom continua fazendo código bom, dev ruim continua fazendo código ruim, e todos entregam 10x mais
```

```
Número 66% em destaque, dos devs que reclamam de código de IA "quase certo, mas não exatamente", da pesquisa Stack Overflow 2025
```

```
Checklist do que o João estudaria se estivesse começando hoje, de aprender a aprender até modelagem de software
```

```
Foto do João e o convite pra ler o post completo no blog joaopster.com
```

## Instagram

```
Curso que promete te transformar em dev em 7 dias é golpe pra mim, e eu falo isso depois de fazer um bootcamp de mais de 1.500 horas e ainda sentir o quanto me faltava. A IA escreve o código, mas não te dá a base pra perceber o tamanho do problema.

Nos slides tem o que esses cursos prometem, o que sobra pra quem compra e como reconhecer um curso que vende atalho. O post completo tá no blog, link na bio. Salva pra consultar depois.

#cursodeprogramação #carreiraemti #inteligênciaartificial
```

```
Capa com a foto do João Pster e o título do post, "A IA não transforma ninguém em desenvolvedor"
```

```
Duas colunas, o que um curso de 7 dias promete (dev em 7 dias, SaaS sem saber programar, resultado rápido, atalho pra anos de estudo) e com o que você fica (app inseguro no ar, sem base pra ver o problema, sensação de que aprendeu, menos dinheiro)
```

```
Número 1.500+ em destaque, as horas do bootcamp Trybe que o João fez e mesmo assim ainda lhe faltava muito, então 7 dias é piada
```

```
Fluxo em 4 passos de como o atalho termina num app que você não sabe julgar, da pesquisa pelo curso até não ver o problema
```

```
Citação do João sobre a vontade de conquistar as coisas rápido, que com tanta dopamina barata tá mais forte do que nunca
```

```
Texto sobre o golpista que engana a pessoa, pega o dinheiro dela e a deixa pra trás achando que aprendeu
```

```
Checklist de como é um curso que vende atalho, do dev em 7 dias ao app que você não sabe julgar
```

```
Foto do João e o convite pra ler o post completo no blog joaopster.com
```
