# Formato do registro de sessão

Versão do formato: **1** (`versaoDoFormato`).

Cada linha do journal é um objeto JSON:

| Campo | Tipo | Regra |
|---|---|---|
| `versaoDoFormato` | `1` | Só a versão atual passa no esquema |
| `sequencia` | inteiro ≥ 0 | Cresce por sessão, sem repetir |
| `instante` | texto | Instantâneo do registro |
| `tipo` | enum abaixo | Discriminante |
| `dados` | objeto | Forma depende do `tipo` |

## Tipos

| `tipo` | `dados` |
|---|---|
| `sessao_iniciada` | `ambiente`: `versaoDoCli`, `commitDoCli?`, `sistema`, `bun`, `shell`, `projeto.nome` (sem caminho absoluto), `git?` (`branch`, `commit`) |
| `mensagem_do_usuario` | `texto` |
| `resposta_do_assistente` | `texto` |
| `ferramenta_iniciada` | `nome`, `argumentos` (`alvo?`, `tokensDaChamada?`) |
| `ferramenta_concluida` | `nome`, `sucesso`, `resultado`, `duracaoMs?` |
| `arquivo_lido` | `caminho`, `tamanho`, `conteudo` |
| `arquivo_alterado` | `caminho`, `diff` |
| `comando_executado` | `comando`, `saida`, `codigoDeSaida`, `duracaoMs` |
| `aprovacao` | `pedido`, `decisao` (`pendente` enquanto o usuário não responde) |
| `provedor_trocado` | `de`, `para`, `motivo`, `voltaEmSegundos?` |
| `erro_ocorrido` | `mensagem` |
| `verificacao` | `resultado` |
| `compactacao` | `resumo` |
| `comando_slash` | `comando` |
| `resposta_reiniciada` | objeto vazio |
| `uso_de_tokens` | `provedorId`, `modelo`, `entrada`, `saida` |
| `relatorio_enviado` | `id` |

O esquema que valida esta tabela está em `cli/packages/core/src/infra/sessoes/esquemaDoRegistroDeSessao.ts`. O domínio não importa zod; a validação fica na borda.

## Eventos do agente

| Evento | Registro |
|---|---|
| `TextoRecebido` | Ignorado. É trecho de streaming; a resposta completa entra como `resposta_do_assistente`. |
| `ProvedorEmUso` | Ignorado. É indicador de tela; a troca fica em `provedor_trocado`. |
| `RespostaReiniciada` | `resposta_reiniciada` |
| `FerramentaIniciada` | `ferramenta_iniciada` |
| `FerramentaConcluida` | `ferramenta_concluida` |
| `ProvedorTrocado` | `provedor_trocado` |
| `AprovacaoSolicitada` | `aprovacao` com `decisao: pendente` |
| `ArquivoAlterado` | `arquivo_alterado` |
| `ErroOcorrido` | `erro_ocorrido` |

Os demais tipos não nascem de `EventoDoAgente`. Quem grava o journal (tópico 102) os monta no momento do fato.

Segredos permanecem no journal local. A redação acontece só na saída da máquina (tópico 103).
