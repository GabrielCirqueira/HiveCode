# Roteiro de fumaça — provedores reais

Checklist manual para validar o que os fakes não cobrem. Rode a partir de `cli/` com chaves no `.env`.

Automatizado (sempre no CI): `packages/core/src/aplicacao/agente/roteiroDeFumaca.test.ts` (edição + 429 + chave inválida + queda de rede via pool).

## Preparação

1. `cp .env.example .env` e preencha pelo menos duas chaves (ex.: `GROQ_API_KEY` + `CEREBRAS_API_KEY`).
2. Confira `providers.json` (prioridades e `ligado`).
3. `bun run verificar` e `hivecode doctor` (ou `bun packages/executavel/src/principal.ts doctor`).

## Cenários

| # | Cenário | Como forçar | Esperado | Resultado |
|---|---|---|---|---|
| 1 | Edição real | `hivecode run "Em um arquivo de teste, troque um trecho único com editarArquivo"` num projeto sandbox | Arquivo alterado; diff na TUI se interativo | |
| 2 | Limite 429 → troca | Esgotar o provedor de prioridade 1 (ou mock de gateway) e repetir um pedido | Evento `ProvedorTrocado`; resposta pelo próximo | |
| 3 | Chave inválida | Definir `GROQ_API_KEY=invalida` e pedir algo simples | Provedor marcado inoperante; fallback | |
| 4 | Queda de rede | Desligar rede / bloquear host da API no meio do pedido | Erro claro ou fallback; sem vazamento de chave | |

## Registro por provedor

Anote o que cada provedor aceitou nesta rodada:

| Provedor | Modelo | Chat OK | Tool calls | 429/reset | Observação |
|---|---|---|---|---|---|
| groq | | | | | |
| cerebras | | | | | |
| openrouter | | | | | |
| google-ai-studio | | | | | |

Data: ________  Executor: ________  Commit: ________
