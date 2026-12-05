# Roteiro de fumaça — provedores reais

Checklist para validar os provedores reais e as regressões conhecidas da Parte 3.

- **Automatizado (sempre no CI, sem rede):** `make fumaca` (executa `packages/core/src/aplicacao/agente/roteiroDeFumaca.test.ts` e `packages/core/src/aplicacao/agente/regressaoParte3.test.ts`).
- **Real sob demanda (nunca no CI, orçamento máximo de 10 requisições HTTP):** `make fumaca-real` (`scripts/executar-fumaca-real.ts`), executado somente quando há chaves configuradas.
- **Fixture de projeto:** `cli/testes/fixtures/projeto-exemplo/` (`package.json`, `src/soma.ts`, `src/saudacao.ts`, `src/verificar.ts` e `hivecode.json`).

## Preparação

1. Configure `~/.config/hivecode/.env` (ou `cli/.env`) com pelo menos duas chaves válidas e `~/.config/hivecode/providers.json`.
2. Valide a suíte local: `bun run verificar`.
3. Valide os provedores reais: `hivecode doctor --ferramentas` ou `make fumaca-real`.

## Cenários

| # | Cenário | Como forçar / validar | Esperado | Resultado |
|---|---|---|---|---|
| 1 | Edição real | `hivecode run "Em src/soma.ts, atualize formatarTotal"` no fixture `projeto-exemplo` | Arquivo alterado; diff por trechos na TUI se interativo | OK (automatizado em `roteiroDeFumaca.test.ts` + ferramenta multi-rodada validada em 4/4 provedores reais) |
| 2 | Limite 429 → troca | Esgotar o provedor de prioridade 1 (ou receber 429 real) e repetir o pedido | Evento `ProvedorTrocado` com motivo `limite` e hora local; resposta pelo próximo | OK (429 real observado no `groq` com reset UTC `17:55:49Z` + regressão em `roteiroDeFumaca.test.ts`) |
| 3 | Chave inválida | Definir `GROQ_API_KEY=invalida` e pedir algo simples | Provedor marcado `inoperante`; fallback imediato | OK (automatizado em `roteiroDeFumaca.test.ts` e `executarDoctor.test.ts`) |
| 4 | Queda de rede | Bloquear host / receber `ECONNRESET` no meio do pedido | Erro claro ou fallback; sem vazamento de chave | OK (`ECONNRESET` real observado no `openrouter` na rodada 1 sem vazamento + regressão em `roteiroDeFumaca.test.ts`) |
| 5 | Tarefa com ferramentas com troca de provedor no meio | Provedor 1 edita arquivo e devolve 400/429 na rodada seguinte | Edição preservada, `extra_content` limpo ao trocar, tarefa concluída pelo provedor 2 | OK (automatizado em `regressaoParte3.test.ts` — tópicos 61, 62 e 64) |
| 6 | `Esc` durante a resposta e continuação | Cancelar requisição em andamento e enviar nova mensagem | `RequisicaoCancelada` propaga sem alterar estado do provedor nem registrar falha | OK (automatizado em `regressaoParte3.test.ts` e `relatorioExternoRegressao.test.ts`) |
| 7 | `Ctrl+C` seguro e retomada com `hivecode -c` | Pressionar `Ctrl+C` (limpa/arma saída por 2s/sai) e retomar com `hivecode -c` | Terminal restaurado, sessão salva a cada mensagem e histórico restaurado | OK (automatizado em `decidirAcaoDoCtrlC.test.ts`, `encerrarComSeguranca.test.ts` e `executarComandoSessoes.test.ts`) |
| 8 | Edição com `hivecode.json` de verificação e correção | Editar arquivo em `cli/testes/fixtures/projeto-exemplo/` com `bun run verificar` | Verificação roda após edição; falha volta ao modelo até `rodadasDeCorrecao` | OK (fixture validado com `bun run verificar` + `VerificadorDeProjeto.test.ts`) |
| 9 | Cópia por seleção (VS Code, Windows Terminal, tmux) | Selecionar texto com mouse / `[copiar]` / `/copiar` | OSC 52 (com passthrough `tmux`) e fallback nativo (`wl-copy`/`xclip`/`pbcopy`/`clip.exe`) | OK (automatizado em `extrairTextoSelecionado.test.ts` e `AreaDeTransferencia.test.ts`) |
| 10 | Projeto com `node_modules` e autocomplete `@` | Digitar `@` em projeto com `node_modules`/`vendor` | Poda durante a travessia responde em < 150 ms (~11 ms nos testes) | OK (automatizado em `sugerirArquivosDoProjeto.test.ts`) |

## Registro por provedor (rodada real `make fumaca-real`)

Orçamento utilizado: **8/10 requisições HTTP** (rodada 2 após correção de compatibilidade SSE para `tool_calls` sem `index` no Gemini).

| Provedor | Modelo | Chat OK | Tool calls | Streaming | 429/reset | Observação |
|---|---|---|---|---|---|---|
| groq | `qwen/qwen3.8-27b` | sim | sim (2 rodadas) | sim | não (429 na rodada 1 com reset `2026-12-05T17:55:49.089Z`) | 2269 ms na rodada 2 após reset |
| mistral | `codestral-latest` | sim | sim (2 rodadas) | sim | não | 1045 ms (7271 ms na rodada 1); estável nas duas rodadas |
| openrouter | `openrouter/free` | sim | sim (2 rodadas) | sim | não | 21939 ms (`ECONNRESET` pontual na rodada 1; ok na rodada 2) |
| google-ai-studio | `gemini-3.5-flash-lite` | sim | sim (2 rodadas) | sim | não | 1599 ms · `thought_signature` preservado em streaming SSE após tornar `tool_calls[].index` opcional |
| cerebras | — | não testado | — | — | — | Chave não configurada nesta máquina |

Data: `2026-12-05`  Executor: `GabrielCirqueira / Antigravity (make fumaca-real)`  Commit: `a38ed56`
