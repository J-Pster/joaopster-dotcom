# Cursos: prioridade 1 (quiz, caderno de erros, busca, revisão espaçada, simulado)

Pedido em 2026-11-26. Fora do escopo: exportar/importar progresso (outra IA, commit ac657f9 de sync).
Não mexer em linkPreview.ts, BlogPost.astro, rehypePostLinks.ts (sessão "Preview de links do blog", worktree própria).

## Decisões

- Fonte de verdade das respostas: os checks que já existem em progress.ts (sincronizados pela outra IA). A correção é derivada: resposta + gabarito.
- Gabarito interpretado no build (remark), em src/lib/courses/quiz.ts: pergunta `**N.**` + lista de tarefas `a)`..; gabarito `> [!success]- Gabarito` com `**N. a) e d)**`. Grupos: perguntas pendentes pareiam com o próximo gabarito.
- HTML anotado: pergunta `data-quiz-question="g-n"`, `data-correct`, `data-domain` (de "Task X.Y"); opções `data-option`; resposta do gabarito `data-quiz-answer`.
- study.json por curso: aulas, questões (nota, número, trecho, índices das caixas, corretas) e termos do glossário com as aulas que linkam cada um.
- Caderno de erros: página por curso, derivada de checks + study.json.
- Revisão espaçada: ts-fsrs, estado só local (`jp-courses:review:v1:<slug>`), cartões = termos das aulas lidas + questões erradas. Limite de cartões novos por dia.
- Simulado: notas com tag `simulado` e quiz. Sem feedback até finalizar; cronômetro de 2 min por questão; nota por domínio; histórico local.
- Busca: Pagefind no build (worker Sonnet), Ctrl+K e `/`, escopo do curso atual.
- Textos novos em arquivos próprios (studyText.ts, searchText.ts), CSS em courses-study.css e courses-search.css, para não colidir com a IA de sync.

## Status

- [x] quiz.ts + render (annotate + memo)
- [x] client/quiz.ts (correção imediata, refazer, placar)
- [x] study.json + caderno de erros
- [x] revisão FSRS (fila: vencidas, depois novas, depois aprendizado adiantado)
- [x] simulado
- [x] busca (worker; testada no preview)
- [x] build final (exit 0, 1m51s) + teste do simulado, revisão, Ctrl+K e 375px no preview
