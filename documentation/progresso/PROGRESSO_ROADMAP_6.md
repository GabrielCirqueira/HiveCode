# Progresso do Roadmap — Feature 6 (Hivecode · Parte 5)

> Detalhamento dos tópicos 101 ao 120.

---

### ✅ Tópico 101 — Formato do registro de sessão
- **Status**: Concluído
- **Implementação**: Criado o tipo versionado `RegistroDeSessao` (`versaoDoFormato`, `sequencia`, `instante`, `tipo`, `dados`) com os 17 tipos do contrato, incluindo `sessao_iniciada` com ambiente (versão e commit do CLI, sistema, Bun, shell, nome do projeto sem caminho absoluto, branch e commit do git). `mapearEventoParaRegistro` cobre todo `EventoDoAgente`: `TextoRecebido` e `ProvedorEmUso` ficam documentados como ignorados; os demais viram registro. O esquema zod vive em `esquemaDoRegistroDeSessao` (a camada `dominio` não importa zod) e a tabela do formato está em `documentation/api/formato-de-sessao.md`.
- **Arquivos**: `cli/packages/core/src/dominio/sessao/RegistroDeSessao.ts`, `cli/packages/core/src/dominio/sessao/mapearEventoParaRegistro.ts`, `cli/packages/core/src/dominio/sessao/mapearEventoParaRegistro.test.ts`, `cli/packages/core/src/infra/sessoes/esquemaDoRegistroDeSessao.ts`, `cli/packages/core/src/infra/sessoes/esquemaDoRegistroDeSessao.test.ts`, `cli/packages/core/src/index.ts`, `documentation/api/formato-de-sessao.md`

### ✅ Tópico 102 — Journal local append-only da sessão
- **Status**: Concluído
- **Implementação**: Cada sessão grava `~/.local/share/hivecode/sessoes/<id>.jsonl` (modo 0600, pasta 0700, fora do projeto) com uma linha JSON e `fsync`. `OuvinteDeRegistro` assina o barramento, enfileira sem bloquear o loop e avisa uma vez se o disco falhar, se a sessão passar de 40 MB ou se atingir 50 MB. Registro acima de 256 KB ganha `truncado` e `bytesOriginais`, preservando início e fim do texto. A leitura é em fluxo. `hivecode sessoes` acrescenta o bloco Journal (id, início, projeto, tamanho). Retomar conversa continua no SQLite. A TUI e o `hivecode run` ligam o journal ao abrir a sessão.
- **Arquivos**: `cli/packages/core/src/portas/sessao/RepositorioDeJournal.ts`, `cli/packages/core/src/dominio/sessao/truncarRegistro.ts`, `cli/packages/core/src/aplicacao/sessao/OuvinteDeRegistro.ts`, `cli/packages/core/src/infra/sessoes/RepositorioDeJournalEmArquivo.ts`, `cli/packages/core/src/suporte-de-testes/sessao/RepositorioDeJournalFalso.ts`, `cli/packages/executavel/src/composicao/ligarJournalDaSessao.ts`, `cli/packages/executavel/src/abas/GestorDeAbas.ts`, `cli/packages/executavel/src/comandos/executarModoRun.ts`, `cli/packages/executavel/src/comandos/executarComandoSessoes.ts`

### ✅ Tópico 103 — Redação de segredos antes de sair da máquina
- **Status**: Concluído
- **Implementação**: `redigirRegistro` é pura e só vale para o que sai da máquina; o journal local continua completo. Detecta prefixos de chave (`gsk_`, `sk-or-v1-`, `sk-`, `AIza`, `nvapi-`, `csk-`, `mstrl_`, `kilo_pat_`, `AQ.`), JWT, `Authorization: Bearer`, URL com usuário e senha, PEM e valores cuja chave termina em `KEY`, `TOKEN`, `SECRET` ou `PASSWORD`, trocando por `[REDIGIDO:tipo]`. Arquivos de `relatorio.excluir` (padrão `.env*`, `*.pem`, `*.key`, `id_rsa*`) viram `[ARQUIVO EXCLUÍDO]`, com o caminho preservado. `formatarResumoDaRedacao` conta segredos e arquivos. O servidor repete a varredura em `VarrerSegredosDoRegistroService`. O texto do resumo entra no `/reportar` no tópico 109.
- **Arquivos**: `cli/packages/core/src/dominio/seguranca/redigirRegistro.ts`, `cli/packages/core/src/dominio/seguranca/redigirRegistro.test.ts`, `cli/packages/core/src/dominio/projeto/ConfiguracaoDeProjeto.ts`, `cli/packages/core/src/infra/configuracao/arquivo/configuracaoDeProjetoEmArquivo.ts`, `cli/packages/core/src/index.ts`, `src/Service/Sessao/VarrerSegredosDoRegistroService.php`

### ✅ Tópico 104 — Backend de sessões: modelo e ingestão em lote
- **Status**: Concluído
- **Implementação**: `SessaoRemota` e `EventoDeSessao` (JSON do MySQL no lugar do jsonb, índice único de sessão+sequência e índice por tipo). `POST /api/v1/dispositivo/sessoes/{idLocal}/eventos` aceita até 500 registros ou 2 MB, inclusive gzip, ignora sequências já gravadas e recusa buraco na ordem. A resposta é `{ aceitos, ultimaSequencia }`. `PUT` atualiza título, projeto e encerramento. O lote passa pelo formato do tópico 101 e por `VarrerSegredosDoRegistroService`, com auditoria quando algo é ocultado. A quota é 500 MB por usuário. A gravação usa um único flush.
- **Arquivos**: `src/Entity/SessaoRemota.php`, `src/Entity/EventoDeSessao.php`, `src/Repository/SessaoRemotaRepository.php`, `src/Repository/EventoDeSessaoRepository.php`, `src/Controller/Sessao/IngestaoController.php`, `src/Service/Sessao/IngerirEventosService.php`, `src/Service/Sessao/ValidarFormatoDoRegistroService.php`, `src/Service/Sessao/AtualizarMetadadosDaSessaoService.php`, `migrations/Version20261206193607.php`

### ✅ Tópico 105 — Sincronização contínua das sessões com a web
- **Status**: Concluído
- **Implementação**: `sincronizarSessoes` fica ligada por padrão quando há conta (o primeiro `hivecode login` pergunta; `hivecode config sincronizarSessoes on|off` desliga). O offset fica ao lado do journal. O envio sai a cada 2 segundos, em lotes de 50, com backoff até 60 segundos. Cada registro passa por `redigirRegistro` antes de sair. Falha de rede, 401 ou quota marcam `web ✗` e não param o agente. `/privado` impede o envio da sessão atual. Ao fechar, o CLI tenta esvaziar a fila e gravar o encerramento. A barra mostra `web ✓`, `web …` ou `web ✗`.
- **Arquivos**: `cli/packages/core/src/aplicacao/sincronizacao/SincronizadorDeSessao.ts`, `cli/packages/core/src/infra/sincronizacao/ClienteDeIngestaoHttp.ts`, `cli/packages/core/src/infra/sincronizacao/RepositorioDeOffsetEmArquivo.ts`, `cli/packages/executavel/src/composicao/ligarSincronizacaoDaSessao.ts`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/core/src/aplicacao/comandos/comandoPrivado.ts`

### ✅ Tópico 106 — Página Sessões: lista e busca
- **Status**: Concluído
- **Implementação**: `GET /api/v1/sessoes` pagina por cursor e combina projeto, provedor, estado, período e texto do título, da mais recente para a mais antiga. Cada linha traz título, projeto, dispositivo, início, duração, provedores, mensagens, ferramentas, erros, tokens e os selos **tem erro** e **ao vivo**. `DELETE` apaga a sessão e os eventos. A página `/app/sessoes` carrega a página seguinte sem recarregar a lista. Sem sessões, o vazio aponta para vincular o CLI.
- **Arquivos**: `src/Controller/Sessao/SessoesController.php`, `src/Service/Sessao/ListarSessoesService.php`, `src/Service/Sessao/ExcluirSessaoService.php`, `src/Serializer/Sessao/SessaoSerializer.php`, `migrations/Version20261206194008.php`, `web/features/sessoes/Sessoes.tsx`

### ✅ Tópico 107 — Detalhe da sessão: visualizador completo
- **Status**: Concluído
- **Implementação**: `/app/sessoes/:uuid` abre o cabeçalho (provedores, duração, tokens e o ambiente gravado em `sessao_iniciada`). A linha do tempo mostra mensagem em markdown (parágrafos, código cercado e código inline, sem biblioteca nova), ferramenta recolhida, comando com código de saída e saída completa, leitura de arquivo, diff lado a lado, troca de provedor, erro em destaque e verificação. Chips filtram por tipo, **só erros** restringe a `erro_ocorrido` e **próximo erro** salta para o seguinte. Cada evento tem `#sequencia` e botão de copiar. `GET /api/v1/sessoes/{uuid}` e `GET /api/v1/sessoes/{uuid}/eventos?depois=&limite=200` entregam a janela; a tela mostra 40 por vez e pede a próxima página.
- **Arquivos**: `src/Controller/Sessao/EventosController.php`, `src/Service/Sessao/ObterSessaoService.php`, `src/Service/Sessao/ListarEventosDaSessaoService.php`, `src/Serializer/Sessao/EventoDeSessaoSerializer.php`, `src/Repository/EventoDeSessaoRepository.php`, `web/features/sessoes/DetalheDaSessao.tsx`, `web/App.tsx`

### ✅ Tópico 108 — Sessão ao vivo (tempo real)
- **Status**: Concluído
- **Implementação**: `GET /api/v1/sessoes/{uuid}/fluxo` responde `text/event-stream`. `Last-Event-ID` é a sequência; sem o cabeçalho, o servidor parte da última já gravada. A cada segundo consulta eventos novos e, a cada 15 segundos, manda um batimento. A resposta traz `X-Accel-Buffering: no`. Cada conta fica em no máximo 3 fluxos (`fluxo_lotado`, 429). O hook `useFluxoDaSessao` lê o fluxo com o token da conta, reconecta e retoma da última sequência, sem duplicar. Fechar a aba aborta a consulta. O detalhe mostra **ao vivo** enquanto o fluxo está aberto; a lista continua com o selo quando houve evento nos últimos 30 segundos.
- **Arquivos**: `src/Controller/Sessao/FluxoController.php`, `src/Service/Sessao/EmitirFluxoDaSessaoService.php`, `src/Service/Sessao/LimiteDeConexoesDoFluxo.php`, `src/Exception/Sessao/SessaoException.php`, `web/features/sessoes/hooks/useFluxoDaSessao.ts`, `web/features/sessoes/DetalheDaSessao.tsx`

### ✅ Tópico 109 — Comando `/reportar`
- **Status**: Concluído
- **Implementação**: `/reportar` (e `/reportar confirmar`) na TUI, listado em `/ajuda`, e `hivecode reportar [--sessao id|--ultima] [--nota texto] [--sem-conteudo]`. O comando lê o journal, redige, mostra quantidade, tamanho, segredos, arquivos excluídos, servidor e conta, e pede confirmação. O envio usa a ingestão do tópico 104 com `origem = relatorio`. A resposta imprime e copia o link `.../app/relatorios/<uuid>`. Sem conta, pede `hivecode login`. Sem rede, grava a fila local e reenvia no próximo início. A sessão aberta ganha `relatorio_enviado` e o agente segue. `--sem-conteudo` zera conteúdo de arquivo e saída de comando.
- **Arquivos**: `cli/packages/core/src/aplicacao/relatorio/EnviarRelatorioDeSessao.ts`, `cli/packages/core/src/aplicacao/comandos/comandoReportar.ts`, `cli/packages/executavel/src/comandos/executarReportar.ts`, `src/Service/Sessao/AtualizarMetadadosDaSessaoService.php`, `src/Entity/SessaoRemota.php`

### ✅ Tópico 110 — Conteúdo do relatório e limites de tamanho
- **Status**: Concluído
- **Implementação**: O envio do `/reportar` monta o pacote com `ambiente` (o de `sessao_iniciada`: versão, sistema, Bun, shell, nome do projeto e git), `configuracao` (perfil, provedores e hivecode sem chaves, tokens ou segredos), `estadoDoPool` (trocas de provedor do journal) e `indiceDeErros`. Conteúdo de arquivo, saída, diff e texto acima de 64 KB fica só com início, `[CORTE]` e fim. Se o JSON comprimido passa de 25 MB, o meio dos maiores campos é cortado e o resumo avisa. O pacote vai no registro `relatorio_enviado`.
- **Arquivos**: `cli/packages/core/src/dominio/relatorio/PacoteDoRelatorio.ts`, `cli/packages/core/src/aplicacao/relatorio/montarPacoteDoRelatorio.ts`, `cli/packages/core/src/aplicacao/relatorio/EnviarRelatorioDeSessao.ts`

### ✅ Tópico 111 — Backend de relatórios
- **Status**: Concluído
- **Implementação**: `RelatorioDeSessao` (estado novo, em análise, corrigido ou descartado; causa; evento em foco; resumo) e `AnotacaoDeRelatorio`. Ao ingerir uma sessão com origem relatório, `CriarRelatorioService` grava ou atualiza o relatório. O resumo traz contagens, o primeiro erro, a última ferramenta e a troca de provedor mais próxima. Rotas: `GET /api/v1/relatorios` (filtro por estado e causa), `GET /api/v1/relatorios/{uuid}`, `POST .../anotacoes`, `PATCH` de estado e causa, `DELETE`. Frases em `RelatorioException`.
- **Arquivos**: `src/Entity/RelatorioDeSessao.php`, `src/Entity/AnotacaoDeRelatorio.php`, `src/Controller/Relatorio/RelatoriosController.php`, `src/Service/Relatorio/CriarRelatorioService.php`, `src/Service/Relatorio/GerarResumoDoRelatorioService.php`, `migrations/Version20261206202606.php`

### ✅ Tópico 112 — Página Relatórios: ver o erro
- **Status**: Concluído
- **Implementação**: `/app/relatorios` lista com filtro de estado e causa e mostra quantos estão abertos. O detalhe traz a nota, o primeiro erro, o provedor na hora do erro, o ambiente da sessão e os eventos em volta do erro no mesmo visualizador da sessão. Dá para anotar o evento escolhido, ver as anotações ao lado, mudar estado e causa, abrir a sessão completa e copiar o link do relatório.
- **Arquivos**: `web/features/relatorios/Relatorios.tsx`, `web/features/relatorios/DetalheDoRelatorio.tsx`, `web/features/relatorios/hooks/useRelatorios.ts`, `web/App.tsx`

### ✅ Tópico 113 — Corrigir a partir do relatório: pacote pronto
- **Status**: Concluído
- **Implementação**: `GET /api/v1/relatorios/{uuid}/pacote?formato=markdown|json` monta título, sintoma, erro, trecho dos eventos escolhidos, hipótese (anotações), arquivos e critério de aceite. A tela marca os eventos, copia o prompt e baixa Markdown ou JSON. Dá para marcar corrigido com a versão. `IntegracaoDeIssue` fica como ponto de extensão, sem abrir issue no GitHub.
- **Arquivos**: `src/Controller/Relatorio/PacoteDoRelatorioController.php`, `src/Service/Relatorio/MontarPacoteDeCorrecaoService.php`, `src/Service/Relatorio/IntegracaoDeIssue.php`, `web/features/relatorios/DetalheDoRelatorio.tsx`

### ✅ Tópico 114 — Painel (início autenticado)
- **Status**: Concluído
- **Implementação**: `GET /api/v1/painel` lê o banco: dispositivos (total e online pelos eventos dos últimos 30 segundos), chaves válidas sobre o total e alertas, cinco sessões recentes e relatórios abertos. O checklist (chave, CLI, vínculo, primeira sessão) some quando tudo está feito. A semana por provedor (pedidos, trocas, 429 e tokens) e quem está em espera saem de consultas no repositório. As barras são do Chakra.
- **Arquivos**: `src/Controller/Painel/PainelController.php`, `src/Service/Painel/MontarPainelService.php`, `web/features/painel/Painel.tsx`

### ✅ Tópico 115 — Uso e saúde dos provedores
- **Status**: Concluído
- **Implementação**: `/app/uso` aceita 24 h, 7 dias e 30 dias. `GET /api/v1/uso` agrega no banco pedidos, tokens, trocas e falhas 429, 400, 404 e tempo esgotado por provedor, com o último erro visto. A recomendação só sai com pelo menos 20 pedidos e quando o limite é a maioria das falhas. O botão abre Meu pool. Não há tabela diária materializada porque a consulta agregada cabe no pedido.
- **Arquivos**: `src/Controller/Uso/UsoController.php`, `src/Service/Uso/MontarUsoService.php`, `web/features/uso/Uso.tsx`

### ✅ Tópico 116 — Preferências do CLI sincronizadas
- **Status**: Concluído
- **Implementação**: `GET` e `PUT /api/v1/preferencias` guardam só verificação, limite de passos, idioma, sincronização de sessões, exclusões do relatório e a política de leitura. Caminho local e segredo são recusados. A mesma carga vai em `GET /api/v1/dispositivo/configuracao` e entra no ETag. O CLI grava `preferencias-web.json` na sincronização. Precedência: `hivecode.json` do projeto, depois a web, depois o padrão. `hivecode config --origem` mostra a origem de cada valor. `/app/preferencias` edita o mesmo conjunto.
- **Arquivos**: `src/Entity/PreferenciaDoCli.php`, `src/Repository/PreferenciaDoCliRepository.php`, `src/Service/Preferencia/PreferenciasDoCliService.php`, `src/Controller/Preferencia/PreferenciasController.php`, `src/Feature/Dispositivo/MontarConfiguracaoDoDispositivoFeature.php`, `migrations/Version20261206204439.php`, `web/features/preferencias/Preferencias.tsx`, `cli/packages/core/src/dominio/configuracao/PreferenciasDoCli.ts`, `cli/packages/executavel/src/composicao/preferenciasDaWeb.ts`, `cli/packages/executavel/src/comandos/origemDasPreferencias.ts`

### ✅ Tópico 117 — Ambientes: localhost e produção
- **Status**: Concluído
- **Implementação**: `make web-dev` sobe a stack e migra. `make web-seed` cria os usuários demo e importa o catálogo. `.env.local` e `.env.prod` ficam de fora do git. O perfil `local` só aceita localhost; o perfil `producao` exige HTTPS fora do localhost. `hivecode sincronizar` e `/reportar` avisam quando o perfil não é o de produção. A barra de status já mostra `web:local` ou `web:producao`. O passo a passo está em `documentation/ops/AMBIENTES.md` e na rota `/cli`.
- **Arquivos**: `Makefile`, `.gitignore`, `documentation/ops/AMBIENTES.md`, `web/features/cli/Cli.tsx`, `cli/packages/core/src/dominio/conta/CredencialDeDispositivo.ts`, `cli/packages/executavel/src/comandos/executarSincronizar.ts`, `cli/packages/executavel/src/comandos/executarReportar.ts`

### ✅ Tópico 118 — Deploy de produção
- **Status**: Concluído
- **Implementação**: A seção 23 de `documentation/ops/DEPLOY.md` cobre build, `make migrate-prod`, JWT, HTTPS com HSTS, o fluxo sem buffer, o corpo de 26 MB e a volta atrás com `make rollback-prod` mais o commit anterior. `documentation/ops/BACKUP.md` gera a chave mestra fora do repositório, guarda a cópia longe do banco e descreve o dump cifrado. `scripts/backup.sh` cifra com `HIVECODE_BACKUP_SENHA` quando ela existe. `GET /api/v1/saude` e o filtro de log sensível já cobrem versão e corpos. O cron de vinculação continua no container; a retenção entra com o comando do tópico 119.
- **Arquivos**: `documentation/ops/DEPLOY.md`, `documentation/ops/BACKUP.md`, `devops/nginx/prod.conf`, `devops/php/nginx-internal.conf`, `scripts/backup.sh`

### ✅ Tópico 119 — Privacidade e controle dos dados do usuário
- **Status**: Concluído
- **Implementação**: `hivecode:sessoes:aplicar-retencao` apaga sessões com mais de 30 dias que não têm relatório. O cron das 03:45 chama o comando. `GET /api/v1/conta/exportacao` devolve sessões, eventos e relatórios, sem chaves. `DELETE /api/v1/conta/sessoes` apaga as sessões e os relatórios ligados. `DELETE /api/v1/conta` remove a conta, o cofre, os dispositivos e os tokens. A aba Meus dados fica em `/app/conta`. `/privacidade` descreve o mesmo comportamento. O primeiro `hivecode login` já pergunta se as sessões sobem. O primeiro relatório pede confirmação (`--consentir` ou `/reportar consentir confirmar`). `--offline` não sincroniza, não reenvia relatório e recusa login, sincronizar e reportar.
- **Arquivos**: `src/Command/AplicarRetencaoCommand.php`, `src/Service/Conta/AplicarRetencaoService.php`, `src/Service/Conta/ExportarDadosService.php`, `src/Service/Conta/ApagarDadosDaContaService.php`, `src/Controller/Conta/DadosDaContaController.php`, `web/features/conta/MeusDados.tsx`, `web/features/inicio/Privacidade.tsx`, `devops/crontab`

### ✅ Tópico 120 — Roteiro final, documentação, versão e release
- **Status**: Concluído no que dava para executar daqui
- **Implementação**: O CLI passou para `0.3.0`. A API web continua `1.0` e a aplicação `5.0.0`, que é o valor que `/api/v1/saude` já publica. O manifesto aponta a tag `hivecode-v0.3.0` e traz o SHA-256 dos instaladores, não de um binário que não foi gerado agora. O roteiro registra a retenção e o `bun run verificar` no localhost. A produção não foi executada e o roteiro de navegador dos tópicos 101–119 não foi repetido. A busca no repositório só achou chaves falsas de teste (`sk-` e `hvc_` dentro de `*.test.ts`). Nenhuma chave real de provedor está versionada.
- **Arquivos**: `cli/CHANGELOG.md`, `documentation/release/manifesto.json`, `documentation/progresso/roteiro-web.md`, `documentation/referencia/DOCUMENTACAO_TECNICA.md`, `README.md`
