# Progresso do Roadmap — Feature 2 (Hivecode (CLI de agente de código) · Parte 1)

> Detalhamento dos tópicos 21 ao 40.

---

### ✅ Tópico 21 — Criar o projeto Hivecode do zero
- **Status**: Concluído
- **Implementação**: Criado o monorepo Bun em `cli/` com os workspaces `@hivecode/core`, `@hivecode/tui` e `@hivecode/executavel`, `tsconfig.json` estrito com TypeScript `6.0.3` fixado, `.gitignore`, `.editorconfig`, `LICENSE`, `.env.example` e `bun install` limpo.
- **Arquivos**: `cli/package.json`, `cli/tsconfig.json`, `cli/.gitignore`, `cli/.editorconfig`, `cli/LICENSE`, `cli/.env.example`, `cli/bun.lock`, `cli/packages/core/package.json`, `cli/packages/core/src/index.ts`, `cli/packages/tui/package.json`, `cli/packages/tui/src/index.ts`, `cli/packages/executavel/package.json`, `cli/packages/executavel/src/principal.ts`

### ✅ Tópico 22 — Configurações de qualidade
- **Status**: Concluído
- **Implementação**: Configurados Biome 2.6.10 com todos os limites do guia (arquivo 200 linhas, função 40 linhas, complexidade 10, 4 parâmetros, 1 classe por arquivo, proibições e exceções), `.dependency-cruiser.cjs` com as 8 regras arquiteturais, `knip.json` com `entry` por workspace, script `verificar` (`tsc`, `biome`, `depcruise`, `knip` e `bun test`) e hook Husky em `cli/.husky/pre-commit`, todos validados com violações propositais.
- **Arquivos**: `cli/biome.json`, `cli/.dependency-cruiser.cjs`, `cli/knip.json`, `cli/.husky/pre-commit`, `cli/package.json`

### ✅ Tópico 23 — Esqueleto das camadas e automação
- **Status**: Concluído
- **Implementação**: Criado o esqueleto completo de camadas em `cli/packages/core/src` (`dominio/erros`, `portas`, `aplicacao/{agente,pool,contexto,permissoes}`, `infra/{provedores,ferramentas,configuracao,uso,sistema}` e `suporte-de-testes`) com `index.ts` público e `exports` bloqueando import profundo, `cli/Makefile` (`verificar`, `testar`, `formatar`, `build`, `progresso`), CI no GitHub Actions (`.github/workflows/cli-ci.yml`) rodando `bun run verificar`, integração com os guias e sistema de roadmap do repositório, e testes passando no `bun test`.
- **Arquivos**: `cli/Makefile`, `.github/workflows/cli-ci.yml`, `cli/package.json`, `cli/packages/core/package.json`, `cli/packages/core/src/index.ts`, `cli/packages/core/src/aplicacao/**/.gitkeep`, `cli/packages/core/src/infra/**/.gitkeep`

### ✅ Tópico 24 — Domínio e portas do núcleo
- **Status**: Concluído
- **Implementação**: Implementados os tipos imutáveis do domínio (`Mensagem`, `ChamadaDeFerramenta`, `ResultadoDaFerramenta`, `Conversa`, `Configuracao`, `RegistroDeUso`, `Sessao`, `EventoDoAgente`, `ContextoDeExecucao`, `Permissao`), a hierarquia de erros com fábricas estáticas (`ErroDoHivecode`, `ArquivoForaDoProjeto`, `LimiteDoProvedorAtingido`, `NenhumProvedorDisponivel`, `LimiteDePassosExcedido`, `ChaveDeProvedorInvalida`), as 10 portas em `portas/` (com `zod` em `Ferramenta`), os 9 fakes controláveis em `suporte-de-testes/` e 13 testes unitários passando.
- **Arquivos**: `cli/packages/core/src/dominio/*.ts`, `cli/packages/core/src/dominio/erros/*.ts`, `cli/packages/core/src/portas/*.ts`, `cli/packages/core/src/suporte-de-testes/*.ts`, `cli/packages/core/src/index.ts`, `cli/bun.lock`

### ✅ Tópico 25 — Configuração validada com zod e providers.json
- **Status**: Concluído
- **Implementação**: Criados o erro `ConfiguracaoInvalida`, os esquemas Zod (`EsquemaDeProvedor`, `EsquemaDaConfiguracao`, `validarConfiguracao`) que apontam o campo com erro, rejeitam IDs duplicados, toleram campos futuros e mantêm desligados por padrão provedores que podem treinar com dados, o adaptador `FonteDeConfiguracaoEmArquivo` e o exemplo `cli/providers.json` (com `.env.example` alinhado) e testes unitários.
- **Arquivos**: `cli/providers.json`, `cli/.env.example`, `cli/packages/core/src/dominio/erros/ConfiguracaoInvalida.ts`, `cli/packages/core/src/infra/configuracao/EsquemaDaConfiguracao.ts`, `cli/packages/core/src/infra/configuracao/FonteDeConfiguracaoEmArquivo.ts`, `cli/packages/core/src/infra/configuracao/EsquemaDaConfiguracao.test.ts`

### ✅ Tópico 26 — Chaves via .env do próprio projeto
- **Status**: Concluído
- **Implementação**: Criados a porta `ResolvedorDeChaves`, o fake `ResolvedorDeChavesFalso`, o parser `analisarArquivoEnv` e o leitor `LeitorDeChavesDeAmbiente` (precedência `process.env` > `.env` do projeto > `~/.config/hivecode/.env`, sempre fora do Git), além do filtro de domínio `ocultarSegredos`, `ocultarSegredosEmEvento` e `ocultarSegredosEmMensagem` que impede vazamento de chaves em logs, eventos e mensagens ao modelo.
- **Arquivos**: `cli/packages/core/src/portas/ResolvedorDeChaves.ts`, `cli/packages/core/src/suporte-de-testes/ResolvedorDeChavesFalso.ts`, `cli/packages/core/src/dominio/ocultarSegredos.ts`, `cli/packages/core/src/dominio/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/dominio/ocultarSegredos.test.ts`, `cli/packages/core/src/infra/configuracao/analisarArquivoEnv.ts`, `cli/packages/core/src/infra/configuracao/LeitorDeChavesDeAmbiente.ts`, `cli/packages/core/src/infra/configuracao/LeitorDeChavesDeAmbiente.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 27 — Cliente OpenAI-compatível
- **Status**: Concluído
- **Implementação**: Criados o erro `ErroDeComunicacaoComProvedor` (timeout, rede, HTTP, resposta inválida e fluxo interrompido), o formatador de pedidos OpenAI (`formatarPedidoOpenAi`), os esquemas Zod de resposta (`esquemaRespostaOpenAi`), o parser de cabeçalhos de reset em UTC (`extrairResetDeCabecalhos`) e `ClienteOpenAiCompativel` com envio de ferramentas, leitura de `tool_calls`, timeout com `AbortController`, redação de chave e testes contra servidor HTTP falso local.
- **Arquivos**: `cli/packages/core/src/dominio/erros/ErroDeComunicacaoComProvedor.ts`, `cli/packages/core/src/infra/provedores/formatarPedidoOpenAi.ts`, `cli/packages/core/src/infra/provedores/esquemaRespostaOpenAi.ts`, `cli/packages/core/src/infra/provedores/extrairResetDeCabecalhos.ts`, `cli/packages/core/src/infra/provedores/ClienteOpenAiCompativel.ts`, `cli/packages/core/src/infra/provedores/extrairResetDeCabecalhos.test.ts`, `cli/packages/core/src/infra/provedores/ClienteOpenAiCompativel.test.ts`

### ✅ Tópico 28 — Streaming SSE e chamadas de ferramenta em partes
- **Status**: Concluído
- **Implementação**: Adicionado callback `aoReceberTrecho` em `PedidoDeConversa` e implementado `AcumuladorDeFluxoSse` consumindo `text/event-stream` incrementalmente, emitindo trechos de texto em tempo real, remontando `tool_calls` fragmentados e intercalados por índice com validação Zod e tratando quedas de conexão ou eventos truncados no meio da resposta como erro temporário tipado.
- **Arquivos**: `cli/packages/core/src/dominio/Conversa.ts`, `cli/packages/core/src/infra/provedores/AcumuladorDeFluxoSse.ts`, `cli/packages/core/src/infra/provedores/ClienteOpenAiCompativel.ts`, `cli/packages/core/src/infra/provedores/ClienteOpenAiCompativel.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 29 — Pool de provedores: escolha e prioridade
- **Status**: Concluído
- **Implementação**: Implementado `PoolDeProvedores` na camada `aplicacao/pool` como decorator da porta `ClienteDeProvedor`, ordenando entradas por prioridade crescente, ignorando provedores desligados, respeitando o teto de tentativas (`LIMITE_MAXIMO_DE_TENTATIVAS`), emitindo `ProvedorTrocado` em fallback e registrando uso sem derrubar o fluxo se o registrador falhar.
- **Arquivos**: `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/aplicacao/pool/registrarUsoDoPool.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.test.ts`

### ✅ Tópico 30 — Pool: cooldown, reset em UTC e chave inválida
- **Status**: Concluído
- **Implementação**: Criados o tipo `EstadoDoProvedor`, a porta `RepositorioDeEstadoDosProvedores` (com `RepositorioDeEstadoEmMemoria` e fake para testes), os cálculos de espera e expiração em UTC (`calcularEsperaAteReset`) e a classificação de falhas (`classificarFalhaDeProvedor`): 429 entra em cooldown até o reset em UTC (ou `esgotado` para `credito_unico`), chave inválida marca `inoperante` com evento `ErroOcorrido`, falha temporária aplica cooldown curto e pool indisponível lança `NenhumProvedorDisponivel` informando o próximo reset mais cedo.
- **Arquivos**: `cli/packages/core/src/dominio/EstadoDoProvedor.ts`, `cli/packages/core/src/portas/RepositorioDeEstadoDosProvedores.ts`, `cli/packages/core/src/infra/provedores/RepositorioDeEstadoEmMemoria.ts`, `cli/packages/core/src/infra/provedores/RepositorioDeEstadoEmMemoria.test.ts`, `cli/packages/core/src/suporte-de-testes/RepositorioDeEstadoDosProvedoresFalso.ts`, `cli/packages/core/src/aplicacao/pool/calcularEsperaAteReset.ts`, `cli/packages/core/src/aplicacao/pool/classificarFalhaDeProvedor.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 31 — Registro de uso local em SQLite
- **Status**: Concluído
- **Implementação**: Implementado `RegistradorDeUsoSqlite` usando `bun:sqlite`, gravando apenas metadados (provedor, modelo, resultado, tokens, horário UTC e reset) sem conteúdo de conversa, com consultas `listarRecentes` e `resumirPorProvedor`, e tratamento seguro que nunca derruba o loop em caso de falha de disco/SQLite.
- **Arquivos**: `cli/packages/core/src/dominio/RegistroDeUso.ts`, `cli/packages/core/src/infra/uso/RegistradorDeUsoSqlite.ts`, `cli/packages/core/src/infra/uso/RegistradorDeUsoSqlite.test.ts`

### ✅ Tópico 32 — Sandbox de caminhos e ferramentas de leitura
- **Status**: Concluído
- **Implementação**: Implementados o sandbox `resolverCaminhoSeguro` e `SistemaDeArquivosLocal` (bloqueando `..`, links simbólicos e caminhos fora da raiz com `ArquivoForaDoProjeto`), o truncador de saída (`truncarSaidaDaFerramenta`), o filtro `filtroGitignore`, `FerramentaLerArquivo` (faixa de linhas 1-based, bloqueio de `.env`, redação de segredos e truncamento com aviso) e `FerramentaListarArquivos` (respeitando `.gitignore` e truncando com aviso ao modelo).
- **Arquivos**: `cli/packages/core/src/infra/sistema/resolverCaminhoSeguro.ts`, `cli/packages/core/src/infra/sistema/SistemaDeArquivosLocal.ts`, `cli/packages/core/src/infra/sistema/SistemaDeArquivosLocal.test.ts`, `cli/packages/core/src/infra/ferramentas/truncarSaidaDaFerramenta.ts`, `cli/packages/core/src/infra/ferramentas/filtroGitignore.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaLerArquivo.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaListarArquivos.ts`, `cli/packages/core/src/infra/ferramentas/FerramentasDeLeitura.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 33 — Ferramentas de busca
- **Status**: Concluído
- **Implementação**: Criados os helpers `padraoGlob` e `filtroDeArquivosDoProjeto`, a ferramenta `FerramentaBuscarTexto` (busca por regex ordenada, filtro glob opcional, respeito a `.gitignore`, exclusão de `.env`, redação de segredos e limite de resultados) e `FerramentaBuscarArquivos` (busca de arquivos por glob respeitando `.gitignore` e limite de resultados com truncamento avisado).
- **Arquivos**: `cli/packages/core/src/infra/ferramentas/padraoGlob.ts`, `cli/packages/core/src/infra/ferramentas/filtroDeArquivosDoProjeto.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaBuscarTexto.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaBuscarArquivos.ts`, `cli/packages/core/src/infra/ferramentas/FerramentasDeBusca.test.ts`

### ✅ Tópico 34 — Ferramenta editarArquivo
- **Status**: Concluído
- **Implementação**: Implementados `RastreadorDeArquivosLidos` e `FerramentaEditarArquivo` com troca literal segura (sem corromper `$`), validação de leitura prévia na sessão, falhas esperadas didáticas para 0 ocorrências e múltiplas ocorrências, bloqueio de `.env`, gancho `aoAntesDeAlterar` para desfazer e propagação de `ArquivoForaDoProjeto` para caminhos fora da raiz.
- **Arquivos**: `cli/packages/core/src/infra/ferramentas/RastreadorDeArquivosLidos.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaEditarArquivo.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaEditarArquivo.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 35 — Ferramenta escreverArquivo e desfazer
- **Status**: Concluído
- **Implementação**: Adicionado `remover` na porta `SistemaDeArquivos` (e em `SistemaDeArquivosLocal`/`SistemaDeArquivosFalso`), criados os tipos `AlteracaoDeArquivo`/`EstadoAnteriorDeArquivo`/`ResultadoDeDesfazer`, o registro por sessão `HistoricoDeAlteracoes` (`desfazerUltima` e `desfazerTodas` em ordem LIFO, restaurando modificados e removendo criados) e `FerramentaEscreverArquivo` com bloqueio de `.env` e snapshot pré-escrita.
- **Arquivos**: `cli/packages/core/src/dominio/AlteracaoDeArquivo.ts`, `cli/packages/core/src/portas/SistemaDeArquivos.ts`, `cli/packages/core/src/infra/sistema/SistemaDeArquivosLocal.ts`, `cli/packages/core/src/suporte-de-testes/SistemaDeArquivosFalso.ts`, `cli/packages/core/src/aplicacao/agente/HistoricoDeAlteracoes.ts`, `cli/packages/core/src/aplicacao/agente/HistoricoDeAlteracoes.test.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaEscreverArquivo.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaEscreverArquivo.test.ts`

### ✅ Tópico 36 — Ferramenta executarComando
- **Status**: Concluído
- **Implementação**: Implementados `ExecutorDeComandosLocal` (diretório de trabalho fixo, limite de saída em bytes, timeout e cancelamento via `AbortSignal` encerrando todo o grupo de processos com `SIGTERM`/`SIGKILL` sem processos órfãos) e `FerramentaExecutarComando` (validação Zod, redação de segredos em stdout/stderr, falhas esperadas para timeout/interrupção e aviso de truncamento).
- **Arquivos**: `cli/packages/core/src/infra/sistema/ExecutorDeComandosLocal.ts`, `cli/packages/core/src/infra/sistema/ExecutorDeComandosLocal.test.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaExecutarComando.ts`, `cli/packages/core/src/infra/ferramentas/FerramentaExecutarComando.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 37 — Permissões
- **Status**: Concluído
- **Implementação**: Expandidos os tipos de domínio em `Permissao.ts` e implementados `corresponderPadraoDePermissao` (precedência por especificidade de caminho/comando e desempate seguro) e `AvaliadorDePermissao` (regras `permitir`/`negar`/`perguntar`, modo automático opcional que nunca ignora `negar`, emissão de `AprovacaoSolicitada` e memorização de `permitir_sempre` na sessão via porta `SolicitadorDeAprovacao`).
- **Arquivos**: `cli/packages/core/src/dominio/Permissao.ts`, `cli/packages/core/src/aplicacao/permissoes/corresponderPadraoDePermissao.ts`, `cli/packages/core/src/aplicacao/permissoes/AvaliadorDePermissao.ts`, `cli/packages/core/src/aplicacao/permissoes/AvaliadorDePermissao.test.ts`

### ✅ Tópico 38 — Loop do agente
- **Status**: Concluído
- **Implementação**: Implementados `RegistroDeFerramentas` (gerando JSON Schema automaticamente a partir de Zod v4 via `z.toJSONSchema`), `executarChamadaDeFerramenta` (validação Zod de argumentos, checagem de permissão, eventos `FerramentaIniciada`/`FerramentaConcluida`, retorno de falhas esperadas e `ArquivoForaDoProjeto` ao modelo) e `LoopDoAgente` (dependências no construtor, teto de passos `LIMITE_DE_PASSOS`, redação de segredos e testes completos com cliente falso).
- **Arquivos**: `cli/packages/core/src/aplicacao/agente/RegistroDeFerramentas.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 39 — Eventos tipados do agente
- **Status**: Concluído
- **Implementação**: Criados o consumidor exaustivo `tratarEventoDoAgente` (garantia de exaustividade em tempo de compilação sobre todas as variantes de `EventoDoAgente`), a implementação `BarramentoDeEventosEmMemoria` (redação automática de segredos via `ocultarSegredosEmEvento`, múltiplos ouvintes, cancelamento de inscrição e isolamento de falha por ouvinte) e `formatarEventoParaExibicao` em `@hivecode/tui` consumindo a API pública de `@hivecode/core`.
- **Arquivos**: `cli/packages/core/src/dominio/tratarEventoDoAgente.ts`, `cli/packages/core/src/infra/sistema/BarramentoDeEventosEmMemoria.ts`, `cli/packages/core/src/infra/sistema/BarramentoDeEventosEmMemoria.test.ts`, `cli/packages/tui/src/index.ts`

### ✅ Tópico 40 — Logs e diagnóstico sem segredos
- **Status**: Concluído
- **Implementação**: Criados o domínio de logs (`Log.ts` com níveis `depuracao`/`info`/`aviso`/`erro`, filtro de segredos e omissão de campos de conversa), a porta `RegistradorDeLogs` (e fake `RegistradorDeLogsFalso`), `RegistradorDeLogsEmArquivo` (JSONL com rotação por tamanho/limite de arquivos e correlação por sessão via `comSessao`), `localizarUltimoLog`/`lerUltimoLog` e o subcomando `hivecode logs` (`--caminho` e `--abrir`) em `@hivecode/executavel`.
- **Arquivos**: `cli/packages/core/src/dominio/Log.ts`, `cli/packages/core/src/portas/RegistradorDeLogs.ts`, `cli/packages/core/src/suporte-de-testes/RegistradorDeLogsFalso.ts`, `cli/packages/core/src/infra/sistema/RegistradorDeLogsEmArquivo.ts`, `cli/packages/core/src/infra/sistema/RegistradorDeLogsEmArquivo.test.ts`, `cli/packages/core/src/infra/sistema/localizarUltimoLog.ts`, `cli/packages/executavel/src/executarComandoCli.ts`, `cli/packages/executavel/src/executarComandoCli.test.ts`, `cli/packages/executavel/src/principal.ts`, `cli/packages/core/src/index.ts`
