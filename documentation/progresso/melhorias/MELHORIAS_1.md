# Melhorias 1–20

> Detalhamento das melhorias **M1–M20**. Cada bloco tem no máximo 20 itens.

---

### ✅ Melhoria 1 — Cópia no WSL em UTF-16 para o clip.exe

- **Status**: Concluído
- **Data**: 5 de dezembro de 2026
- **Problema**: No WSL, o texto selecionado na TUI ia em UTF-8 para o `clip.exe`. O Windows lia esses bytes como CP850, e acentos e traços colavam quebrados (`ação` virava `├º├úo`, `─` virava `ÔöÇ`).
- **Solução**: `clip` e `clip.exe` (também com caminho completo) passam a receber UTF-16 LE com BOM. `wl-copy`, `xclip`, `xsel` e `pbcopy` continuam em UTF-8. Versão do CLI sincronizada para `0.2.1` e binário local reinstalado em `~/.local/bin/hivecode`.
- **Arquivos**: `cli/packages/tui/src/areaDeTransferencia/criarAreaDeTransferencia.ts`, `cli/packages/tui/src/areaDeTransferencia/AreaDeTransferencia.test.ts`, `cli/packages/core/src/index.ts`, `cli/CHANGELOG.md`

---

### ✅ Melhoria 2 — Lista ordenada preserva o número original

- **Status**: Concluído
- **Data**: 5 de dezembro de 2026
- **Problema**: O markdown da TUI lia `1. item`, mas na hora de desenhar recontava a lista pelo índice. Um item escrito como `3.` aparecia como `1.`.
- **Solução**: O analisador guarda `numero` em cada item de lista ordenada e o render usa esse valor.
- **Arquivos**: `cli/packages/tui/src/markdown/analisarMarkdown.ts`, `cli/packages/tui/src/markdown/tiposDeMarkdown.ts`, `cli/packages/tui/src/markdown/analisarMarkdown.test.ts`, `cli/packages/tui/src/componentes/ConteudoMarkdown.tsx`

---

### ✅ Melhoria 3 — Código inline sem espaços extras na TUI

- **Status**: Concluído
- **Data**: 5 de dezembro de 2026
- **Problema**: O trecho `` `código` `` era desenhado com um espaço antes e outro depois, dentro do realce. A seleção copiava esses espaços junto.
- **Solução**: O realce mostra só o texto do código.
- **Arquivos**: `cli/packages/tui/src/componentes/ConteudoMarkdown.tsx`

---

### ✅ Melhoria 4 — Verificação `tsc` automática pós-edição e relato explícito de erros

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Sem `hivecode.json`, o agente não rodava `tsc --noEmit` após editar arquivos TypeScript e encerrava declarando "sucesso" mesmo deixando o projeto com erros de compilação. Além disso, quando as rodadas de correção se esgotavam, a resposta final mantinha o texto otimista do modelo sem avisar quantos erros restaram.
- **Solução**: `VerificadorDeProjeto` agora é montado por padrão (respeitando `quando: "nunca"` se configurado) e auto-detecta o `tsconfig.json` mais próximo de cada arquivo `.ts`/`.tsx` editado para rodar `tsc --noEmit`; conta erros reais do compilador (`verificação: N erros`), emite `RespostaReiniciada` ao acionar rodada de correção e, se restarem falhas após o limite de rodadas, anexa o aviso `⚠ verificação: N erros` à resposta final e emite `ErroOcorrido`.
- **Arquivos**: `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.ts`, `cli/packages/core/src/aplicacao/agente/executarLoteDeChamadas.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`, `cli/packages/tui/src/componentes/ConteudoMarkdown.test.tsx`

---
