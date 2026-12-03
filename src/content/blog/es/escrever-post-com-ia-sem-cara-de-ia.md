---
slug: escribir-posts-con-ia-sin-sonar-a-ia
title: 'Dejé de pedirle posts a la IA y creé una skill que me entrevista'
description: 'Armé una skill de Claude Code que me entrevista antes de escribir y prueba cada post contra 75 reglas con lint y un judge de IA, con los estudios detrás de cada decisión, y está abierta en GitHub para que la uses o hagas fork.'
pubDate: '2026-12-02T20:57:30-03:00'
tags: ['ai', 'claude-code', 'workflow']
---

Si le pides a la IA que escriba un post sobre algo, escribe con cara de IA, y la gente lo nota y no quiere leerlo, ese era el problema que yo quería resolver cuando empecé a escribir más aquí en el blog, a fines de noviembre, porque antes casi ni escribía, tomaba tanto tiempo que me daba pereza (esa es la verdad).

Así que, en lugar de escribir posts con IA como un idiota, creé una skill de Claude Code que hace el post a mi manera, y se convirtió en el plugin `blog-writing`, abierto en [pster-plugins](https://github.com/J-Pster/pster-plugins), en mi GitHub, y esta forma de pensar sirve para cualquier texto que le pidas a una IA, no solo posts.

## ¿Por qué la IA escribe posts genéricos?

Porque nadie le dijo exactamente qué hacer y cómo hacerlo, entonces lo hace a su manera genérica, y si en código eso ya da problemas, en un post sale una mierda, porque quien lee blogs de devs usa LLMs todos los días y reconoce el patrón desde lejos.

En el estudio de [Russell, Karpinska e Iyyer (ACL 2025)](https://arxiv.org/abs/2501.15654), cinco personas que usan LLMs con frecuencia leyeron 300 artículos y, por voto de la mayoría, fallaron solo en 1 al decir cuál era de IA, incluso en los que habían pasado por un "humanizador", así que cambiar palabras no lo arregla, las pistas que más citaron fueron la estructura de fórmula y la falta de originalidad.

Y lo genérico viene de fábrica, en el experimento de [Doshi y Hauser (Science Advances, 2024)](https://www.science.org/doi/10.1126/sciadv.adn5290) quienes escribieron con ideas de GPT-4 hicieron historias evaluadas como más originales, pero las historias terminaron siendo más parecidas entre sí, cada texto mejora por separado y todo el mundo converge al mismo lugar, que es el lugar que este lector ya está cansado de ver.

Yo sabía que podía resolver esto de forma estructurada, así que corrimos más de 300 agentes en un workflow (un script de Claude Code que coordina varios agentes en paralelo) investigando reglas y consejos de escritura, el resultado terminó siendo un `research.md` con 211 enlaces y unas 14 mil palabras, y de esa investigación salió la pieza que más cambió mis posts, la entrevista.

![Flujo de la skill write-blog-post, desde pedir el post hasta publicarlo, con la entrevista antes del borrador, el lint, el judge y el humanizer en un loop de corrección y cada corrección mía guardada en corrections.md](../../../assets/blog/escrever-post-com-ia-sem-cara-de-ia/fluxo-da-skill-es.svg)

## La skill me entrevista antes de escribir

Cuando pido un post, la skill todavía no escribe nada, primero lee las fuentes (el repositorio, la documentación de la herramienta) para sacar los números y nombres de comandos correctos, y después analiza el post que quiero hacer, ve qué falta para que cada sección del outline tenga algo que solo yo sé y me hace preguntas sobre eso, tantas rondas como hagan falta, y las preguntas cambian de un post a otro, en un post sobre una herramienta que dejé me pregunta el motivo y cuándo fue, en un tutorial me pregunta qué se rompió en el camino, y si nada salió mal no me pregunta qué me molesta solo porque la pregunta existe.

Tiene sentido por lo que busca el lector, en un estudio con 4.600 personas ([Jakesch, Hancock y Naaman, PNAS 2023](https://arxiv.org/abs/2206.07271)) el 40% de las razones que dieron para llamar humano a un texto hablaban de contenido, como familia y experiencia de vida, y Google pide lo mismo desde [diciembre de 2022](https://developers.google.com/search/blog/2022/12/google-raters-guidelines-e-e-a-t), cuando sumó la E de Experience a E-E-A-T, así que el detalle que solo yo sé es justo lo que ningún otro texto tiene.

Pero esas personas acertaron cerca de un 50%, igual que adivinar, y el mismo estudio muestra que la IA puede explotar esas pistas para parecer más humana que un humano, entonces la entrevista solo funciona porque el detalle es real, la skill no puede inventar ninguno, y si no sé algo eso entra en el texto como duda.

En mis posts esto cambió el resultado más que cualquier regla de estilo, yo respondo por voz y mis frases entran en el post tal como las dije, la skill solo corrige errores de transcripción ("Claude" aparece como "Cloud" todo el tiempo), así que la mayor parte del trabajo de la IA es juntar y ordenar lo que yo dije.

## La IA salta reglas en prosa, así que cada regla tiene un test

Esto lo aprendí en mi empresa, cuando implementé la pirámide de confianza de IA (convertir reglas escritas en chequeos que corren solos, como lint y tests), porque una regla en prosa, de esas que viven en un `.md`, en una skill y demás, es una indicación para la IA, y puede saltarse esa indicación si quiere, así que hay cosas que tienes que forzar.

Hay gente midiendo esto, en [IFScale (Jaroslawicz et al., 2025)](https://arxiv.org/abs/2507.11538) con 500 instrucciones a la vez el mejor modelo siguió el 68% y dejó pasar el resto sin avisar a nadie, y aunque mi catálogo tiene 75 reglas y no 500, el problema es el mismo, yo no sé qué regla ignoró la IA hasta que leo el post entero buscándola.

En el plugin, cada regla vive en un catálogo con un ejemplo malo, un ejemplo bueno y la forma de probarla, seis de ellas son mías desde el principio, como nada de punto y coma y dos puntos solo antes de una lista, y cada regla cae en una de tres capas.

| Capa | Cómo corre | Qué atrapa |
|---|---|---|
| Lint | 103 regex, vía hook después de cada Write o Edit | punto y coma, raya, "no es X, es Y" |
| Judge | 16 preguntas de sí o no enviadas a `claude -p` | título que no dice la conclusión, texto que narra en vez de probar |
| Manual | `measure_voice.py` mide el texto | primera persona, frases unidas por "y" contra "porque" y "entonces" |

El lint de prosa ya existe en equipos de documentación, GitLab corre [Vale](https://docs.gitlab.com/development/documentation/testing/vale/) (un linter de prosa, que revisa texto como ESLint revisa código) en CI y recomienda crear una regla nueva como aviso hasta corregir el texto existente, y mi baseline hace algo parecido, guarda las violaciones que ya tenían los posts viejos y solo puede bajar, cuando convertí "nada de punto en medio del párrafo" en lint encontró 318 casos en los 6 posts en portugués que ya estaban publicados, quedaron congelados ahí y un post nuevo no pasa con ese error.

## El judge atrapa lo que el regex no puede, pero también falla

El regex no sabe si el título dice la conclusión o si una sección solo narra, entonces el judge (otro Claude leyendo el post con la lista de reglas en la mano) responde 16 preguntas de sí o no, cada una con el fragmento que justifica la respuesta, y yo desconfío de él porque el [paper de MT-Bench (Zheng et al., NeurIPS 2023)](https://arxiv.org/abs/2306.05685) mostró jueces de IA prefiriendo la respuesta más larga y la que aparece primero, y también mostró el remedio, con la respuesta correcta en la mano GPT-4 aceptó una respuesta incorrecta en 3 de 20 casos, contra 14 de 20 sin ella, por eso cada pregunta de mi judge va con un ejemplo bueno y uno malo de cada regla, solo que los modelos de ese paper son de 2023 y yo todavía no tengo un número de cuánto falla mi judge.

El lint y el judge corren en loop hasta pasar, y después el [humanizer](https://github.com/blader/humanizer) (una skill que busca los tics de texto de IA) pasa dos veces solo señalando problemas, sin reescribir, porque a la revisión con IA le encanta "pulir" el texto y quitar justo mi forma de escribir, y después de cada pasada la skill vuelve a medir la primera persona y el ritmo, y lo que desapareció vuelve.

```
node writing-rules/scripts/cli.ts src/content/blog/pt/<slug>.md
node writing-rules/scripts/judge.ts src/content/blog/pt/<slug>.md
```

## La voz sale de mis palabras, nunca de los posts publicados

Es el mismo círculo vicioso de cuando escribes una aplicación con IA sin ningún refuerzo, porque la IA usa tu prompt para hacer lo que pediste, pero trae contexto del repositorio, y tu prompt siempre va a ser más chico que el código que trae, así que si el código está mal replica lo malo pensando que ese es el estándar.

Eso está medido en código, en [Dinh et al. (NeurIPS 2023)](https://arxiv.org/abs/2306.03438) un solo bug en el código de contexto hizo caer el acierto de un modelo de 54,9% a 3,1%, peor que sin ningún contexto, y con los posts pasa igual, los posts publicados fueron escritos como borrador con IA y pueden tener errores, así que si la skill los usa como referencia de voz, la IA empieza a repetir sus propios tics pensando que esa es mi manera de escribir.

La voz sale, en este orden, de mis frases en la entrevista, de un `profile.md` con los hábitos que confirmé, de muestras de texto que escribí y de `corrections.md`, donde cada frase que reescribo pasa a ser un par de antes y después (tres correcciones del mismo tipo pasan a ser una regla en el catálogo).

Las muestras ayudan, pero poco, en un estudio con más de 400 autores reales ([Wang et al., 2025](https://arxiv.org/abs/2509.14543)) GPT-4o imitando blogueros pasó de 8% a 19% en la prueba de autoría con cinco ejemplos del autor, más del doble y siguió bajo, así que lo que sostiene la voz es la frase que yo dije en la entrevista, y como las muestras y las correcciones todavía están casi vacías, sigo mejorando el plugin, esto va a llevar tiempo.

## Cómo usar el plugin en tu blog

Lo separé en cuatro skills para que sea fácil usar cada una, porque si juntaba todo en una sola skill iba a quedar demasiado grande, llenar el contexto de la IA y confundirla (en [Lost in the Middle](https://arxiv.org/abs/2307.03172) el acierto cayó más de un 20% cuando la información estaba en el medio de un contexto largo), y si solo quieres escribir el post no necesitas cargar la parte de republicar.

- `write-blog-post` entrevista, investiga, escribe, revisa y publica el post en PT, EN y ES.
- `republish-blog-post` arma el carrusel y las versiones para LinkedIn, Instagram, TabNews, Dev.to, X y Bluesky.
- `write-like-human` usa el mismo proceso para cualquier texto que no sea un post (correo, README, bio).
- `writing-rules` es el catálogo, el lint y el judge.

A Reddit lo dejé afuera a propósito, casi ningún subreddit acepta lo que intento publicar, la mayoría te banea por cualquier cosa y lo llama AI slop (texto genérico hecho por IA) sin siquiera leer el post, el lugar es una basura, en cambio a Hacker News lo mando a mano, porque es solo un enlace.

```
/plugin marketplace add J-Pster/pster-plugins
/plugin install blog-writing@pster-plugins
```

Necesita Node 22.18 o más nuevo, Python 3 y el CLI de `claude` con sesión iniciada (el judge llama a `claude -p`), y según mis cuentas cada post cuesta alrededor de 1 dólar, pero como uso el plan Ultra de Claude Code ni veo ese costo.

El plugin trae mi estilo y mis plataformas, así que lo correcto es hacer fork y cambiar el catálogo de reglas y las redes por las tuyas, y si creas una buena regla, manda un PR!

Hasta hoy nadie me dijo que un post mío sea AI slop, y el feedback que recibí fue bueno, sin que nadie mencionara IA, se nota que uso un poco de IA (¿pero quién no usa hoy en día?), y lo que importa es que el texto tenga personalidad, solo que esa es mi experiencia, sin ninguna prueba detrás.

Si vas a copiar una sola cosa de aquí, copia la entrevista, porque sin el detalle que solo tú tienes ninguna regla salva el post.
