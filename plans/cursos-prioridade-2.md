# Cursos: segunda leva (pedido em 2026-11-26)

## Agora

- [ ] 7. Atalhos de teclado: ← e → mudam de aula, `m` marca como lida. A janela de atalhos (`?`) já existe (ShortcutsDialog, outra IA): só listar os atalhos novos nela.
- [ ] 8. Tempo estimado: tempo de leitura por aula e quanto falta no módulo e no curso.
- [ ] 9. Offline (PWA): o curso abre sem internet.
- [ ] 10. Versão para imprimir: CSS de impressão para aula e cartões de referência rápida.
- [ ] 16. Ajuste de fonte e modo foco.
- [ ] 17. Destaques no texto, salvos com o progresso (sync) se couber nos limites; senão só no aparelho.

## Depois (juntos)

- 11. "Perguntar à IA sobre esta aula": botão que copia um prompt com o contexto da aula.
- 15. Ouvir a aula (Web Speech API).

## Não agora

- 12. Grafo local.
- 13. Sequência e heatmap de estudo.
- 14. Anotações pessoais por aula.

## Regras de UX (valem para tudo acima)

Ver ai-memory `profile/ux/interaction-ux-rules.md`: nada empurra o que o leitor lê para fora da tela, rolar só o mínimo, item novo começa na linha de leitura (`client/viewport.ts`), foco segue botões que somem, dicas de tecla somem no toque, testar com teclas e toques reais em 375, 820 e 1280.

## Destaques e o sync (análise)

- Limite do sync: 512 KB por código (`MAX_SYNC_BYTES`), somando todos os cursos. Se passar, o endpoint responde `too_large` e o progresso inteiro para de sincronizar.
- Progresso de hoje: um curso inteiro lido e respondido fica perto de 50 KB.
- Um destaque guardado como citação (trecho exato + 32 caracteres antes e depois, padrão TextQuoteSelector da W3C) ocupa uns 300 a 400 bytes. 300 destaques dão uns 120 KB: cabe.
- Para não quebrar o sync do progresso: teto de destaques por nota e de tamanho do trecho, e um orçamento total que o cliente respeita antes de criar um destaque.
