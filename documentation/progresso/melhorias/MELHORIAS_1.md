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

### ✅ Melhoria 5 — Leitura de path aliases do `tsconfig.json` na checagem de imports

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: A detecção de dependências ausentes após edição tratava aliases do `tsconfig.json` (como `@tui/layout` e `@tui/temas`) como pacotes npm inexistentes, gerando avisos falsos positivos que ensinavam o modelo a ignorar avisos legítimos. Além disso, em monorepos, parava no primeiro `package.json` do pacote sem ler dependências declaradas na raiz.
- **Solução**: `detectarDependenciasAusentesNoArquivo` passou a coletar `compilerOptions.paths` de todos os `tsconfig.json` ancestrais (tolerando comentários JSONC e vírgulas finais) e dependências declaradas em todos os `package.json` ancestrais; `extrairPacotesExternos` ignora especificadores que correspondem aos aliases configurados e continua alertando pacotes realmente ausentes.
- **Arquivos**: `cli/packages/core/src/dominio/verificacao/extrairPacotesExternos.ts`, `cli/packages/core/src/infra/ferramentas/suporte/verificarDependenciasDoArquivo.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`

---

### ✅ Melhoria 6 — Esperar cooldown curto (≤ 5 s) no mesmo provedor sem trocar de modelo

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Quando um provedor devolvia HTTP 429 com espera curta (como o limite de 1 req/s da cota gratuita do Mistral), o `PoolDeProvedores` trocava imediatamente para outro modelo/provedor, causando várias trocas no meio da mesma tarefa e degradando a consistência das chamadas de ferramenta.
- **Solução**: Criado `aguardarCooldownCurto.ts` e integrado ao `PoolDeProvedores`: em HTTP 429 com `voltaEmSegundos ≤ 5`, o pool aguarda o tempo curto (respeitando `AbortSignal`, até 2 retentativas por requisição), restaura o estado do provedor para disponível e tenta novamente no mesmo modelo antes de recorrer a fallback.
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/aguardarCooldownCurto.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`

---

### ✅ Melhoria 7 — Formatar esperas longas de retorno como horário local (`volta às HH:MM`)

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Quando um provedor com cota diária (como o OpenRouter, com reset à meia-noite UTC) atingia o limite, a interface exibia o tempo bruto em segundos (ex.: `volta em 19943s`), difícil de interpretar rapidamente.
- **Solução**: Criada a função pura `formatarRetornoDeProvedor` em `formatarTrocaDeProvedor.ts` (usada nas mensagens de troca e na classificação de 429): exibe `volta em Xs` abaixo de 1 minuto, `volta em Xmin` entre 1 e 29 minutos, e `volta às HH:MM` no horário local a partir de 30 minutos.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/formatarTrocaDeProvedor.ts`, `cli/packages/core/src/dominio/eventos/formatarTrocaDeProvedor.test.ts`, `cli/packages/core/src/aplicacao/pool/classificarFalhaDeProvedor.ts`

---

### ✅ Melhoria 8 — Estimativa de teto observado e compactação preventiva por tamanho de contexto

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Provedores com teto efetivo menor por requisição (como Groq e Mistral gratuitos) falhavam repetidamente com "contexto excedido" no meio da conversa, pois o compactador ignorava `limiteDeTokensPorRequisicao` e o pool não memorizava tetos rejeitados por HTTP 413/400 na sessão.
- **Solução**: `obterMenorLimiteDeContexto` passou a considerar o menor valor entre `limiteDeContexto` e `limiteDeTokensPorRequisicao`; `PoolDeProvedores` agora aprende o teto observado na sessão (`registrarTetoObservadoDeTokens`) ao receber `tokens_excedidos`, evitando reenviar pedidos grandes ao mesmo provedor e roteando antes de falhar (ou compactando sob pressão); configurados tetos realistas em `providers.json` (`groq`: 12 000, `mistral`: 32 000).
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/filtrarElegiveisDoPool.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`, `cli/packages/executavel/src/composicao/criarInfraestruturaDaAplicacao.ts`, `cli/providers.json`

---

### ✅ Melhoria 9 — Evitar `openrouter/free` e roteadores dinâmicos como provedor inicial

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Modelos roteadores dinâmicos como `openrouter/free` e `openrouter/auto` sorteiam um modelo diferente a cada requisição, gerando inconsistências e alucinações; quando apareciam como provedor inicial ou com prioridade alta, assumiam a sessão no lugar de provedores determinísticos.
- **Solução**: `ordenarEntradasParaPedido` passou a rebaixar automaticamente modelos roteadores dinâmicos (`openrouter/free`, `openrouter/auto`, `*/free`, `*/auto`) para qualidade efetiva menor quando há provedores determinísticos disponíveis, mantendo-os apenas como fallback (ou escolha explícita via `/modelo`); criada `escolherProvedorInicial` usada também na montagem do cabeçalho da TUI (`executarModoTui.ts`) e ajustadas as prioridades/qualidades em `providers.json`.
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/ordenarEntradasParaPedido.ts`, `cli/packages/core/src/index.ts`, `cli/packages/executavel/src/comandos/executarModoTui.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`, `cli/providers.json`

---

### ✅ Melhoria 10 — Reduzir spam de `[SISTEMA]` em trocas de provedor e aprovações

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Cada evento `ProvedorTrocado` e `AprovacaoSolicitada` criava um bloco `[SISTEMA]` de 3 linhas na área de conversa, poluindo o histórico com múltiplos blocos seguidos.
- **Solução**: `AprovacaoSolicitada` não insere mais bloco `[SISTEMA]` no chat (vai para `avisoDeStatus` e para as notas do `GrupoRecolhido`, visíveis com `Ctrl+O`); `ProvedorTrocado` atualiza o aviso temporário, registra a troca nas notas do grupo recolhido e exibe no chat apenas uma linha discreta (`compacto: true`, cor suave, sem cabeçalho `[SISTEMA]`).
- **Arquivos**: `cli/packages/tui/src/estado/TiposDaInterface.ts`, `cli/packages/tui/src/estado/reduzirAtividade.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`, `cli/packages/tui/src/componentes/GrupoRecolhido.tsx`, `cli/packages/tui/src/estado/EstadoDaInterface.test.ts`

---

### ✅ Melhoria 11 — Aprovação ancorada acima do input, comandos compostos somente leitura e escopo

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: O diálogo de aprovação flutuava sobre o diff bloqueando o código em revisão, repetia o alvo duas vezes, podia se perder quando chegavam pedidos seguidos, pedia aprovação para comandos compostos puramente de leitura (`git status | head; git branch --show-current; command -v ...`) e não deixava claro o escopo da opção `[a] Permitir sempre`.
- **Solução**: `DialogoDeAprovacao` foi ancorado acima da entrada (`RodapeInterativo` em `AplicacaoTui.tsx`, com reserva de altura em `calcularLayoutDoTerminal.ts`), sem duplicar `alvo`/`detalhe`, exibindo o escopo exato em `[a]` (e ocultando `[a]` em comandos sensíveis); `criarPonteDeAprovacao` passou a enfileirar pedidos simultâneos/pendentes; criado `ehComandoSomenteLeitura` no domínio para liberar automaticamente comandos compostos (`;`, `|`, `&&`, `||`) quando todas as partes são somente leitura e sem redirecionamento/subshell/segredos.
- **Arquivos**: `cli/packages/core/src/dominio/seguranca/ehComandoSomenteLeitura.ts`, `cli/packages/core/src/dominio/seguranca/ehComandoSomenteLeitura.test.ts`, `cli/packages/core/src/aplicacao/permissoes/AvaliadorDePermissao.ts`, `cli/packages/executavel/src/composicao/criarPonteDeAprovacao.ts`, `cli/packages/tui/src/componentes/DialogoDeAprovacao.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`, `cli/packages/tui/src/layout/calcularLayoutDoTerminal.ts`, `cli/packages/tui/src/teclado/useControleDaTui.ts`

---

### ✅ Melhoria 12 — Respostas com evidência, saída recolhida de comandos e desambiguação

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: O agente resumia projetos apenas listando pastas sem ler `README.md`/`package.json`/`Makefile`, explicava falhas de comandos como `make push` sem exibir nem citar o código de saída e as últimas linhas reais, e assumia alvos silenciosamente em pedidos ambíguos (como "página home" em monorepo com `web/` e `cli/`).
- **Solução**: Adicionado `saidaResumida` (redigida contra segredos, com código de saída e últimas 4 linhas) ao evento `FerramentaConcluida` para `executarComando`, exibida no `GrupoRecolhido` ao expandir (`Ctrl+O`); atualizadas as regras do prompt de sistema em `montarPromptDeSistema.ts` exigindo leitura de manifestos/README antes de resumir, citação da saída real ao explicar comandos e pergunta/declaração de suposição em pedidos ambíguos.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/contexto/montarPromptDeSistema.ts`, `cli/packages/tui/src/estado/reduzirAtividade.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/componentes/GrupoRecolhido.tsx`, `cli/packages/tui/src/estado/EstadoDaInterface.test.ts`

---

### ✅ Melhoria 13 — Barra de atividade pausada em aprovação, tokens de ferramentas e continuação de passos

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: A barra de atividade continuava exibindo "Lendo..."/"Planejando..." e rodando o cronômetro enquanto aguardava aprovação do usuário; o contador de tokens desconsiderava argumentos enviados nas chamadas de ferramenta; e atingir o limite de 20 passos encerrava a tarefa no meio da edição sem perguntar se o usuário desejava continuar.
- **Solução**: `LinhaDeAtividade` agora recebe `aguardandoAprovacao`, exibe "Aguardando sua aprovação" (`s/a/n decide · Esc nega`) e pausa/desconta o tempo de espera no cronômetro; `FerramentaIniciada` passou a emitir `tokensDaChamada` somados a `tokensNoTurno` no estado da TUI; `LoopDoAgente` ganhou o callback `aoAtingirLimiteDePassos` (conectado ao solicitador da TUI via `criarExtensorDePassos`) para oferecer continuação de +10 passos (até o teto de 100) sem perder o trabalho em andamento.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarLoteDeChamadas.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.test.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`, `cli/packages/executavel/src/composicao/criarInfraestruturaDaAplicacao.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/tui/src/estado/TiposDaInterface.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.test.ts`, `cli/packages/tui/src/componentes/LinhaDeAtividade.tsx`, `cli/packages/tui/src/componentes/DialogoDeAprovacao.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`

---

### ✅ Melhoria 14 — Polimento visual da TUI (títulos, diff em 2 colunas, callouts inline e bloco de 1 linha)

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Títulos e abas cortavam no meio da palavra e repetiam o mesmo texto em aba única; o diff unificado saltava a numeração e cortava linhas longas sem aviso; citações/callouts renderizavam `**negrito**` e `[link](url)` crus; motivos de erro cortavam no meio da palavra (`Li…`); blocos de código de 1 linha exibiam o número `1` desnecessariamente; e elementos de moldura (cabeçalho/abas/status/entrada) entravam na seleção de mouse.
- **Solução**: Criado `truncarPorPalavra` em `truncarTextoVisual.ts` e aplicado em `CabecalhoTui`, `BarraDeAbas` (exibindo `[01 ativa]` quando há uma única aba) e `resumirMotivoDeFerramenta` (teto ampliado para 240 chars); `VisualizadorDeDiff` passou a renderizar diff unificado em duas colunas (`antigo novo │ ±`) com `…` explícito em linhas longas; `CitacaoMarkdown` agora aplica `analisarInlineMarkdown`; `BlocoDeCodigo` omite numeração em blocos de 1 linha; e `selectable={false}` foi aplicado na moldura da TUI. Binário local recompilado e reinstalado em `~/.local/bin/hivecode`.
- **Arquivos**: `cli/packages/tui/src/layout/truncarTextoVisual.ts`, `cli/packages/tui/src/componentes/CabecalhoTui.tsx`, `cli/packages/tui/src/componentes/BarraDeAbas.tsx`, `cli/packages/tui/src/componentes/VisualizadorDeDiff.tsx`, `cli/packages/tui/src/componentes/VisualizadorDeDiff.test.tsx`, `cli/packages/tui/src/componentes/ConteudoMarkdown.tsx`, `cli/packages/tui/src/componentes/ConteudoMarkdown.test.tsx`, `cli/packages/tui/src/componentes/BlocoDeCodigo.tsx`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/tui/src/componentes/EntradaFixa.tsx`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`

---

### ✅ Melhoria 15 — Aceitar `tool_calls: null` no esquema de resposta OpenAI (compatibilidade Mistral)

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: No teste `hivecode doctor --ferramentas`, o provedor `mistral-codestral` devolvia `"tool_calls": null` na segunda rodada quando não havia mais chamadas de ferramenta, falhando na validação Zod (`Invalid input: expected array, received null`).
- **Solução**: Campos `tool_calls` nos esquemas JSON e SSE de `esquemaRespostaOpenAi.ts` passaram a aceitar `.nullable().optional()`. Revalidado ao vivo com `hivecode doctor --ferramentas --provedor mistral-codestral` (conexão e ferramentas aprovadas).
- **Arquivos**: `cli/packages/core/src/infra/provedores/openai/esquemaRespostaOpenAi.ts`

---

### ✅ Melhoria 4 — Verificação `tsc` automática pós-edição e relato explícito de erros

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Sem `hivecode.json`, o agente não rodava `tsc --noEmit` após editar arquivos TypeScript e encerrava declarando "sucesso" mesmo deixando o projeto com erros de compilação. Além disso, quando as rodadas de correção se esgotavam, a resposta final mantinha o texto otimista do modelo sem avisar quantos erros restaram.
- **Solução**: `VerificadorDeProjeto` agora é montado por padrão (respeitando `quando: "nunca"` se configurado) e auto-detecta o `tsconfig.json` mais próximo de cada arquivo `.ts`/`.tsx` editado para rodar `tsc --noEmit`; conta erros reais do compilador (`verificação: N erros`), emite `RespostaReiniciada` ao acionar rodada de correção e, se restarem falhas após o limite de rodadas, anexa o aviso `⚠ verificação: N erros` à resposta final e emite `ErroOcorrido`.
- **Arquivos**: `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.ts`, `cli/packages/core/src/aplicacao/agente/executarLoteDeChamadas.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`, `cli/packages/tui/src/componentes/ConteudoMarkdown.test.tsx`

---

### ✅ Melhoria 5 — Leitura de path aliases do `tsconfig.json` na checagem de imports

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: A detecção de dependências ausentes após edição tratava aliases do `tsconfig.json` (como `@tui/layout` e `@tui/temas`) como pacotes npm inexistentes, gerando avisos falsos positivos que ensinavam o modelo a ignorar avisos legítimos. Além disso, em monorepos, parava no primeiro `package.json` do pacote sem ler dependências declaradas na raiz.
- **Solução**: `detectarDependenciasAusentesNoArquivo` passou a coletar `compilerOptions.paths` de todos os `tsconfig.json` ancestrais (tolerando comentários JSONC e vírgulas finais) e dependências declaradas em todos os `package.json` ancestrais; `extrairPacotesExternos` ignora especificadores que correspondem aos aliases configurados e continua alertando pacotes realmente ausentes.
- **Arquivos**: `cli/packages/core/src/dominio/verificacao/extrairPacotesExternos.ts`, `cli/packages/core/src/infra/ferramentas/suporte/verificarDependenciasDoArquivo.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`

---

### ✅ Melhoria 6 — Esperar cooldown curto (≤ 5 s) no mesmo provedor sem trocar de modelo

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Quando um provedor devolvia HTTP 429 com espera curta (como o limite de 1 req/s da cota gratuita do Mistral), o `PoolDeProvedores` trocava imediatamente para outro modelo/provedor, causando várias trocas no meio da mesma tarefa e degradando a consistência das chamadas de ferramenta.
- **Solução**: Criado `aguardarCooldownCurto.ts` e integrado ao `PoolDeProvedores`: em HTTP 429 com `voltaEmSegundos ≤ 5`, o pool aguarda o tempo curto (respeitando `AbortSignal`, até 2 retentativas por requisição), restaura o estado do provedor para disponível e tenta novamente no mesmo modelo antes de recorrer a fallback.
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/aguardarCooldownCurto.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`

---

### ✅ Melhoria 7 — Formatar esperas longas de retorno como horário local (`volta às HH:MM`)

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Quando um provedor com cota diária (como o OpenRouter, com reset à meia-noite UTC) atingia o limite, a interface exibia o tempo bruto em segundos (ex.: `volta em 19943s`), difícil de interpretar rapidamente.
- **Solução**: Criada a função pura `formatarRetornoDeProvedor` em `formatarTrocaDeProvedor.ts` (usada nas mensagens de troca e na classificação de 429): exibe `volta em Xs` abaixo de 1 minuto, `volta em Xmin` entre 1 e 29 minutos, e `volta às HH:MM` no horário local a partir de 30 minutos.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/formatarTrocaDeProvedor.ts`, `cli/packages/core/src/dominio/eventos/formatarTrocaDeProvedor.test.ts`, `cli/packages/core/src/aplicacao/pool/classificarFalhaDeProvedor.ts`

---

### ✅ Melhoria 8 — Estimativa de teto observado e compactação preventiva por tamanho de contexto

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Provedores com teto efetivo menor por requisição (como Groq e Mistral gratuitos) falhavam repetidamente com "contexto excedido" no meio da conversa, pois o compactador ignorava `limiteDeTokensPorRequisicao` e o pool não memorizava tetos rejeitados por HTTP 413/400 na sessão.
- **Solução**: `obterMenorLimiteDeContexto` passou a considerar o menor valor entre `limiteDeContexto` e `limiteDeTokensPorRequisicao`; `PoolDeProvedores` agora aprende o teto observado na sessão (`registrarTetoObservadoDeTokens`) ao receber `tokens_excedidos`, evitando reenviar pedidos grandes ao mesmo provedor e roteando antes de falhar (ou compactando sob pressão); configurados tetos realistas em `providers.json` (`groq`: 12 000, `mistral`: 32 000).
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/filtrarElegiveisDoPool.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`, `cli/packages/executavel/src/composicao/criarInfraestruturaDaAplicacao.ts`, `cli/providers.json`

---

### ✅ Melhoria 9 — Evitar `openrouter/free` e roteadores dinâmicos como provedor inicial

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Modelos roteadores dinâmicos como `openrouter/free` e `openrouter/auto` sorteiam um modelo diferente a cada requisição, gerando inconsistências e alucinações; quando apareciam como provedor inicial ou com prioridade alta, assumiam a sessão no lugar de provedores determinísticos.
- **Solução**: `ordenarEntradasParaPedido` passou a rebaixar automaticamente modelos roteadores dinâmicos (`openrouter/free`, `openrouter/auto`, `*/free`, `*/auto`) para qualidade efetiva menor quando há provedores determinísticos disponíveis, mantendo-os apenas como fallback (ou escolha explícita via `/modelo`); criada `escolherProvedorInicial` usada também na montagem do cabeçalho da TUI (`executarModoTui.ts`) e ajustadas as prioridades/qualidades em `providers.json`.
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/ordenarEntradasParaPedido.ts`, `cli/packages/core/src/index.ts`, `cli/packages/executavel/src/comandos/executarModoTui.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`, `cli/providers.json`

---

### ✅ Melhoria 10 — Reduzir spam de `[SISTEMA]` em trocas de provedor e aprovações

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Cada evento `ProvedorTrocado` e `AprovacaoSolicitada` criava um bloco `[SISTEMA]` de 3 linhas na área de conversa, poluindo o histórico com múltiplos blocos seguidos.
- **Solução**: `AprovacaoSolicitada` não insere mais bloco `[SISTEMA]` no chat (vai para `avisoDeStatus` e para as notas do `GrupoRecolhido`, visíveis com `Ctrl+O`); `ProvedorTrocado` atualiza o aviso temporário, registra a troca nas notas do grupo recolhido e exibe no chat apenas uma linha discreta (`compacto: true`, cor suave, sem cabeçalho `[SISTEMA]`).
- **Arquivos**: `cli/packages/tui/src/estado/TiposDaInterface.ts`, `cli/packages/tui/src/estado/reduzirAtividade.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`, `cli/packages/tui/src/componentes/GrupoRecolhido.tsx`, `cli/packages/tui/src/estado/EstadoDaInterface.test.ts`

---

### ✅ Melhoria 11 — Aprovação ancorada acima do input, comandos compostos somente leitura e escopo

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: O diálogo de aprovação flutuava sobre o diff bloqueando o código em revisão, repetia o alvo duas vezes, podia se perder quando chegavam pedidos seguidos, pedia aprovação para comandos compostos puramente de leitura (`git status | head; git branch --show-current; command -v ...`) e não deixava claro o escopo da opção `[a] Permitir sempre`.
- **Solução**: `DialogoDeAprovacao` foi ancorado acima da entrada (`RodapeInterativo` em `AplicacaoTui.tsx`, com reserva de altura em `calcularLayoutDoTerminal.ts`), sem duplicar `alvo`/`detalhe`, exibindo o escopo exato em `[a]` (e ocultando `[a]` em comandos sensíveis); `criarPonteDeAprovacao` passou a enfileirar pedidos simultâneos/pendentes; criado `ehComandoSomenteLeitura` no domínio para liberar automaticamente comandos compostos (`;`, `|`, `&&`, `||`) quando todas as partes são somente leitura e sem redirecionamento/subshell/segredos.
- **Arquivos**: `cli/packages/core/src/dominio/seguranca/ehComandoSomenteLeitura.ts`, `cli/packages/core/src/dominio/seguranca/ehComandoSomenteLeitura.test.ts`, `cli/packages/core/src/aplicacao/permissoes/AvaliadorDePermissao.ts`, `cli/packages/executavel/src/composicao/criarPonteDeAprovacao.ts`, `cli/packages/tui/src/componentes/DialogoDeAprovacao.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`, `cli/packages/tui/src/layout/calcularLayoutDoTerminal.ts`, `cli/packages/tui/src/teclado/useControleDaTui.ts`

---

### ✅ Melhoria 12 — Respostas com evidência, saída recolhida de comandos e desambiguação

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: O agente resumia projetos apenas listando pastas sem ler `README.md`/`package.json`/`Makefile`, explicava falhas de comandos como `make push` sem exibir nem citar o código de saída e as últimas linhas reais, e assumia alvos silenciosamente em pedidos ambíguos (como "página home" em monorepo com `web/` e `cli/`).
- **Solução**: Adicionado `saidaResumida` (redigida contra segredos, com código de saída e últimas 4 linhas) ao evento `FerramentaConcluida` para `executarComando`, exibida no `GrupoRecolhido` ao expandir (`Ctrl+O`); atualizadas as regras do prompt de sistema em `montarPromptDeSistema.ts` exigindo leitura de manifestos/README antes de resumir, citação da saída real ao explicar comandos e pergunta/declaração de suposição em pedidos ambíguos.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/contexto/montarPromptDeSistema.ts`, `cli/packages/tui/src/estado/reduzirAtividade.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/componentes/GrupoRecolhido.tsx`, `cli/packages/tui/src/estado/EstadoDaInterface.test.ts`

---

### ✅ Melhoria 13 — Barra de atividade pausada em aprovação, tokens de ferramentas e continuação de passos

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: A barra de atividade continuava exibindo "Lendo..."/"Planejando..." e rodando o cronômetro enquanto aguardava aprovação do usuário; o contador de tokens desconsiderava argumentos enviados nas chamadas de ferramenta; e atingir o limite de 20 passos encerrava a tarefa no meio da edição sem perguntar se o usuário desejava continuar.
- **Solução**: `LinhaDeAtividade` agora recebe `aguardandoAprovacao`, exibe "Aguardando sua aprovação" (`s/a/n decide · Esc nega`) e pausa/desconta o tempo de espera no cronômetro; `FerramentaIniciada` passou a emitir `tokensDaChamada` somados a `tokensNoTurno` no estado da TUI; `LoopDoAgente` ganhou o callback `aoAtingirLimiteDePassos` (conectado ao solicitador da TUI via `criarExtensorDePassos`) para oferecer continuação de +10 passos (até o teto de 100) sem perder o trabalho em andamento.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarLoteDeChamadas.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.test.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`, `cli/packages/executavel/src/composicao/criarInfraestruturaDaAplicacao.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/tui/src/estado/TiposDaInterface.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.test.ts`, `cli/packages/tui/src/componentes/LinhaDeAtividade.tsx`, `cli/packages/tui/src/componentes/DialogoDeAprovacao.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`

---

### ✅ Melhoria 14 — Polimento visual da TUI (títulos, diff em 2 colunas, callouts inline e bloco de 1 linha)

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: Títulos e abas cortavam no meio da palavra e repetiam o mesmo texto em aba única; o diff unificado saltava a numeração e cortava linhas longas sem aviso; citações/callouts renderizavam `**negrito**` e `[link](url)` crus; motivos de erro cortavam no meio da palavra (`Li…`); blocos de código de 1 linha exibiam o número `1` desnecessariamente; e elementos de moldura (cabeçalho/abas/status/entrada) entravam na seleção de mouse.
- **Solução**: Criado `truncarPorPalavra` em `truncarTextoVisual.ts` e aplicado em `CabecalhoTui`, `BarraDeAbas` (exibindo `[01 ativa]` quando há uma única aba) e `resumirMotivoDeFerramenta` (teto ampliado para 240 chars); `VisualizadorDeDiff` passou a renderizar diff unificado em duas colunas (`antigo novo │ ±`) com `…` explícito em linhas longas; `CitacaoMarkdown` agora aplica `analisarInlineMarkdown`; `BlocoDeCodigo` omite numeração em blocos de 1 linha; e `selectable={false}` foi aplicado na moldura da TUI. Binário local recompilado e reinstalado em `~/.local/bin/hivecode`.
- **Arquivos**: `cli/packages/tui/src/layout/truncarTextoVisual.ts`, `cli/packages/tui/src/componentes/CabecalhoTui.tsx`, `cli/packages/tui/src/componentes/BarraDeAbas.tsx`, `cli/packages/tui/src/componentes/VisualizadorDeDiff.tsx`, `cli/packages/tui/src/componentes/VisualizadorDeDiff.test.tsx`, `cli/packages/tui/src/componentes/ConteudoMarkdown.tsx`, `cli/packages/tui/src/componentes/ConteudoMarkdown.test.tsx`, `cli/packages/tui/src/componentes/BlocoDeCodigo.tsx`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/tui/src/componentes/EntradaFixa.tsx`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`

---

### ✅ Melhoria 15 — Aceitar `tool_calls: null` no esquema de resposta OpenAI (compatibilidade Mistral)

- **Status**: Concluído
- **Data**: 6 de dezembro de 2026
- **Problema**: No teste `hivecode doctor --ferramentas`, o provedor `mistral-codestral` devolvia `"tool_calls": null` na segunda rodada quando não havia mais chamadas de ferramenta, falhando na validação Zod (`Invalid input: expected array, received null`).
- **Solução**: Campos `tool_calls` nos esquemas JSON e SSE de `esquemaRespostaOpenAi.ts` passaram a aceitar `.nullable().optional()`. Revalidado ao vivo com `hivecode doctor --ferramentas --provedor mistral-codestral` (conexão e ferramentas aprovadas).
- **Arquivos**: `cli/packages/core/src/infra/provedores/openai/esquemaRespostaOpenAi.ts`

---
