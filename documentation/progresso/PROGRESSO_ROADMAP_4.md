# Progresso do Roadmap — Feature 4 (Hivecode (CLI de agente de código) · Parte 3)

> Detalhamento dos tópicos 61 ao 80.

---

### ✅ Tópico 61 — Fallback em 400, 404 e 422 e descarte de texto parcial
- **Status**: Concluído
- **Implementação**: Expandida a classificação em `classificarFalhaDeProvedor` por grupo de status HTTP (404 marca o provedor como `inoperante` com aviso único e motivo "modelo não encontrado"; 400/422 entram em `em_espera` configurável de 10 min ou pulam apenas a requisição como `tokens_excedidos` quando o erro indica limite de contexto; 413 trata como `tokens_excedidos`), adicionada agregação de falhas em `NenhumProvedorDisponivel`, interrupção imediata quando provedores devolvem o mesmo 400 equivalente (`analisarFalhasDoPedido`), persistência de `statusHttp` em `RegistroDeUso` / `RegistradorDeUsoSqlite`, e novo evento `RespostaReiniciada` emitido antes da troca de provedor para descartar texto parcial no streaming (TUI e modo `run`).
- **Arquivos**: `cli/packages/core/src/dominio/erros/ErroDeComunicacaoComProvedor.ts`, `cli/packages/core/src/dominio/erros/NenhumProvedorDisponivel.ts`, `cli/packages/core/src/dominio/provedores/RegistroDeUso.ts`, `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/eventos/tratarEventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/aplicacao/pool/calcularEsperaAteReset.ts`, `cli/packages/core/src/aplicacao/pool/classificarFalhaDeProvedor.ts`, `cli/packages/core/src/aplicacao/pool/analisarFalhasDoPedido.ts`, `cli/packages/core/src/aplicacao/pool/tratarErroDeTentativaNoPool.ts`, `cli/packages/core/src/aplicacao/pool/registrarUsoDoPool.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/infra/uso/RegistradorDeUsoSqlite.ts`, `cli/packages/tui/src/estado/TiposDaInterface.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.ts`, `cli/packages/executavel/src/comandos/executarModoRun.ts`

### ✅ Tópico 62 — Compatibilidade do Gemini: `thought_signature` e `suportaFerramentas`
- **Status**: Concluído
- **Implementação**: Adicionado campo genérico `metadadosDoProvedor` em `ChamadaDeFerramenta`, `provedorId` em `Mensagem` e `RespostaDeConversa`, captura e mesclagem de `extra_content` nos modos JSON e SSE (`esquemaRespostaOpenAi`, `AcumuladorDeFluxoSse`, `mesclarMetadadosDoProvedor`), reenvio condicional de `extra_content` somente para o mesmo provedor (`formatarPedidoOpenAi`), persistência em `RepositorioDeSessaoSqlite`, campo `suportaFerramentas` (padrão `true`) em `ConfiguracaoDeProvedor` e `EsquemaDaConfiguracao` com pulo automático (`sem_suporte_a_ferramentas`) no `PoolDeProvedores`, e tabela de compatibilidade de provedores em `DOCUMENTACAO_TECNICA.md`.
- **Arquivos**: `cli/packages/core/src/dominio/conversa/ChamadaDeFerramenta.ts`, `cli/packages/core/src/dominio/conversa/Mensagem.ts`, `cli/packages/core/src/dominio/conversa/Conversa.ts`, `cli/packages/core/src/dominio/provedores/Configuracao.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/infra/configuracao/arquivo/EsquemaDaConfiguracao.ts`, `cli/packages/core/src/infra/provedores/openai/esquemaRespostaOpenAi.ts`, `cli/packages/core/src/infra/provedores/openai/mesclarMetadadosDoProvedor.ts`, `cli/packages/core/src/infra/provedores/openai/AcumuladorDeFluxoSse.ts`, `cli/packages/core/src/infra/provedores/openai/formatarPedidoOpenAi.ts`, `cli/packages/core/src/infra/provedores/openai/ClienteOpenAiCompativel.ts`, `cli/packages/core/src/infra/sessoes/RepositorioDeSessaoSqlite.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `documentation/cli_hivecode/DOCUMENTACAO_TECNICA.md`

### ✅ Tópico 63 — `doctor --ferramentas` e catálogo de provedores atualizável
- **Status**: Concluído
- **Implementação**: Criados o modelo de capacidades (`CapacidadeDeProvedor`, `aplicarCapacidadesNaConfiguracao`) e persistência Zod em `~/.config/hivecode/capacidades.json` (`capacidadesEmArquivo`) sobreposta automaticamente na montagem da aplicação (`montarAplicacao`); adicionados `executarTesteDeFerramentas` (conversa em duas rodadas com ferramenta `eco`, validação Zod, streaming e latência), `atualizarCatalogoDeModelos` (`--atualizar` consultando `GET /models`, sugestão de até 5 alternativas com preferência `:free` no OpenRouter e `--aplicar` com backup `.bak`), tabela com `✓`/`✗`/`-` (`formatarTabelaDoDoctor`), aviso de cota, filtro `--provedor` e redação de segredos em todas as saídas.
- **Arquivos**: `cli/packages/core/src/dominio/provedores/CapacidadeDeProvedor.ts`, `cli/packages/core/src/infra/configuracao/arquivo/capacidadesEmArquivo.ts`, `cli/packages/core/src/index.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/executavel/src/comandos/executarTesteDeFerramentas.ts`, `cli/packages/executavel/src/comandos/atualizarCatalogoDeModelos.ts`, `cli/packages/executavel/src/comandos/formatarTabelaDoDoctor.ts`, `cli/packages/executavel/src/comandos/diagnosticarProvedorOnline.ts`, `cli/packages/executavel/src/comandos/executarDoctor.ts`, `cli/packages/executavel/src/comandos/executarDoctor.test.ts`, `cli/packages/executavel/src/comandos/executarComandoCli.ts`

### ✅ Tópico 64 — Pool com provedor fixo na sessão e estimativa de tokens
- **Status**: Concluído
- **Implementação**: Adicionada preferência de provedor por tarefa/sessão (`preferenciaDeProvedorId` em `PedidoDeConversa`, `provedorDaTarefa` no `LoopDoAgente`, `definirProvedorFixo`/`obterProvedorFixo` em `SessaoAtiva` e `/modelo auto`), novos campos opcionais de qualidade e limites (`qualidade`, `limiteDeTokensPorRequisicao`, `limiteDeTokensPorMinuto`) em `ConfiguracaoDeProvedor` e `EsquemaDaConfiguracao`, ordenação por qualidade + prioridade para pedidos com ferramentas (`ordenarEntradasParaPedido`), estimativa prévia de tokens com margem de 10% (`estimarTokensDoPedido`), janela deslizante de 60s por provedor (`JanelaDeTokensPorMinuto`), compactação automática sob pressão quando todos os provedores excedem tamanho (`compactarPedidoSobPressao`), e exibição de qualidade/limites/janela em `/provedores`.
- **Arquivos**: `cli/packages/core/src/dominio/provedores/Configuracao.ts`, `cli/packages/core/src/dominio/provedores/EstadoDoProvedor.ts`, `cli/packages/core/src/dominio/conversa/Conversa.ts`, `cli/packages/core/src/infra/configuracao/arquivo/EsquemaDaConfiguracao.ts`, `cli/packages/core/src/aplicacao/contexto/estimarTokensDoHistorico.ts`, `cli/packages/core/src/aplicacao/pool/JanelaDeTokensPorMinuto.ts`, `cli/packages/core/src/aplicacao/pool/ordenarEntradasParaPedido.ts`, `cli/packages/core/src/aplicacao/pool/filtrarElegiveisDoPool.ts`, `cli/packages/core/src/aplicacao/pool/analisarFalhasDoPedido.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/SessaoAtiva.ts`, `cli/packages/core/src/aplicacao/comandos/comandoModelo.ts`, `cli/packages/core/src/aplicacao/comandos/comandoProvedores.ts`, `cli/packages/executavel/src/composicao/controlesDaAplicacaoMontada.ts`

### ✅ Tópico 65 — Provedor, modelo e motivo da troca nos eventos e na barra de status
- **Status**: Concluído
- **Implementação**: Estendido o evento `ProvedorTrocado` com `modeloDe`, `modeloPara`, `motivo` (`MotivoDeTrocaDeProvedor`) e `voltaEmSegundos?`, adicionado o novo evento `ProvedorEmUso` emitido pelo `PoolDeProvedores` ao iniciar cada envio, centralizada a formatação de trocas em `formatarTrocaDeProvedor`, atualizado o reducer da TUI (`aplicarEventoNaInterface`) para sincronizar `provedorAtivo` e `modeloAtivo`, implementado truncamento responsivo na `BarraDeStatus`, enriquecido o `PainelLateral` com qualidade, horário local e motivo curto, e conectado o log estruturado de trocas no pool (`registradorDeLogs`).
- **Arquivos**: `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/eventos/formatarTrocaDeProvedor.ts`, `cli/packages/core/src/dominio/eventos/tratarEventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/aplicacao/pool/classificarFalhaDeProvedor.ts`, `cli/packages/core/src/aplicacao/pool/analisarFalhasDoPedido.ts`, `cli/packages/core/src/aplicacao/pool/tratarErroDeTentativaNoPool.ts`, `cli/packages/core/src/aplicacao/pool/PoolDeProvedores.ts`, `cli/packages/executavel/src/composicao/criarInfraestruturaDaAplicacao.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/tui/src/painel/formatarPainelLateral.ts`, `cli/packages/tui/src/index.ts`

### ✅ Tópico 66 — Chamadas repetidas, falhas seguidas e erros de ferramenta úteis
- **Status**: Concluído
- **Implementação**: Criado `RegistroDeChamadasRepetidas` com canonização de argumentos (ordem de chaves, espaços e caminhos) evitando reexecução de falhas repetidas, reutilizando leituras idênticas sem edições intermediárias e limitando repetições (3); adicionado teto de 5 falhas seguidas no `LoopDoAgente` com interrupção explicada; enriquecidos os erros das ferramentas com sugestões do diretório pai (`sugerirCaminhosNoDiretorioPai`), validação de glob em `FerramentaBuscarArquivos`, linha mais parecida em `FerramentaEditarArquivo` e detalhamento de erros Zod; adicionado `motivo` curto e redigido em `FerramentaConcluida` exibido na TUI e atualizadas as regras do prompt de sistema.
- **Arquivos**: `cli/packages/core/src/aplicacao/agente/RegistroDeChamadasRepetidas.ts`, `cli/packages/core/src/aplicacao/agente/RegistroDeChamadasRepetidas.test.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/contexto/montarPromptDeSistema.ts`, `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/infra/ferramentas/suporte/sugerirCaminhosParecidos.ts`, `cli/packages/core/src/infra/ferramentas/leitura/FerramentaLerArquivo.ts`, `cli/packages/core/src/infra/ferramentas/leitura/FerramentaListarArquivos.ts`, `cli/packages/core/src/infra/ferramentas/busca/FerramentaBuscarArquivos.ts`, `cli/packages/core/src/infra/ferramentas/escrita/FerramentaEditarArquivo.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/index.ts`

### ✅ Tópico 67 — Verificação automática depois de editar e dependências inexistentes
- **Status**: Concluído
- **Implementação**: Adicionada configuração por projeto em `hivecode.json` validada por Zod (`ConfiguracaoDeProjeto`, `configuracaoDeProjetoEmArquivo`), implementado `VerificadorDeProjeto` executando comandos configurados após edições no `LoopDoAgente` com até `rodadasDeCorrecao` rodadas de correção automática e emissão de eventos de status, criado o detector de pacotes externos ausentes no `package.json` (`extrairPacotesExternos` + `verificarDependenciasDoArquivo`) integrado a `FerramentaEditarArquivo` e `FerramentaEscreverArquivo`, enriquecidas as regras do prompt de sistema e adicionado status de verificação no `ResumoDeEdicoes`.
- **Arquivos**: `cli/packages/core/src/dominio/projeto/ConfiguracaoDeProjeto.ts`, `cli/packages/core/src/dominio/verificacao/extrairPacotesExternos.ts`, `cli/packages/core/src/infra/configuracao/arquivo/configuracaoDeProjetoEmArquivo.ts`, `cli/packages/core/src/infra/ferramentas/suporte/verificarDependenciasDoArquivo.ts`, `cli/packages/core/src/infra/ferramentas/escrita/FerramentaEditarArquivo.ts`, `cli/packages/core/src/infra/ferramentas/escrita/FerramentaEscreverArquivo.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.ts`, `cli/packages/core/src/aplicacao/verificacao/VerificadorDeProjeto.test.ts`, `cli/packages/core/src/aplicacao/agente/executarLoteDeChamadas.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/contexto/montarPromptDeSistema.ts`, `cli/packages/core/src/index.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/tui/src/componentes/ResumoDeEdicoes.tsx`

### ✅ Tópico 68 — Linha de atividade única e grupos recolhidos de ferramentas
- **Status**: Concluído
- **Implementação**: Adicionado campo opcional `alvo` (redigido contra segredos) em `FerramentaIniciada` e `FerramentaConcluida`, criada a configuração persistida de usuário em `~/.config/hivecode/config.json` (`ConfiguracaoDeUsuario` e `configuracaoDeUsuarioEmArquivo`, com `modoDeFerramentas: 'resumido' | 'completo'`), implementado o estado efêmero de `atividade` e agrupamento recolhível de passos (`categoriasDeFerramentas`, `reduzirAtividade`), criados os componentes `LinhaDeAtividade` (fixa acima da entrada) e `GrupoRecolhido` (mantendo falhas visíveis em destaque mesmo recolhido), registrados os atalhos `Ctrl+O` (último grupo) e `Ctrl+Shift+O` (todos os grupos) e o comando de barra `/detalhes`, além de conectar `modoDeFerramentasInicial` na inicialização da TUI.
- **Arquivos**: `cli/packages/core/src/dominio/configuracao/ConfiguracaoDeUsuario.ts`, `cli/packages/core/src/infra/configuracao/arquivo/configuracaoDeUsuarioEmArquivo.ts`, `cli/packages/core/src/infra/configuracao/arquivo/configuracaoDeUsuarioEmArquivo.test.ts`, `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/dominio/comandos/ComandoDeBarra.ts`, `cli/packages/core/src/aplicacao/comandos/comandoDetalhes.ts`, `cli/packages/core/src/aplicacao/comandos/RegistroDeComandosDeBarra.ts`, `cli/packages/core/src/aplicacao/agente/suporteDeChamadaDeFerramenta.ts`, `cli/packages/core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `cli/packages/tui/src/estado/categoriasDeFerramentas.ts`, `cli/packages/tui/src/estado/reduzirAtividade.ts`, `cli/packages/tui/src/estado/TiposDaInterface.ts`, `cli/packages/tui/src/estado/aplicarEventoNaInterface.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.ts`, `cli/packages/tui/src/componentes/LinhaDeAtividade.tsx`, `cli/packages/tui/src/componentes/GrupoRecolhido.tsx`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`, `cli/packages/tui/src/atalhos/MapaDeAtalhos.ts`, `cli/packages/tui/src/teclado/criarAcoesDeAtalho.ts`, `cli/packages/tui/src/teclado/useAtalhosDaTui.ts`, `cli/packages/tui/src/teclado/useControleDaTui.ts`, `cli/packages/tui/src/iniciarTui.tsx`, `cli/packages/executavel/src/comandos/executarModoTui.ts`

### ⏳ Tópico 69 — Ctrl+C seguro e salvamento contínuo da sessão
- **Status**: Pendente

### ⏳ Tópico 70 — Seleção com mouse e cópia automática
- **Status**: Pendente

### ⏳ Tópico 71 — Retomar e gerenciar conversas
- **Status**: Pendente

### ⏳ Tópico 72 — Animações e indicadores de progresso
- **Status**: Pendente

### ⏳ Tópico 73 — Tema futurista e layout quadrado
- **Status**: Pendente

### ⏳ Tópico 74 — Markdown: cabeçalhos, inline em tabelas e streaming parcial
- **Status**: Pendente

### ⏳ Tópico 75 — Diff por trechos com contexto
- **Status**: Pendente

### ⏳ Tópico 76 — Ambiente filtrado nos comandos e proteção de segredos
- **Status**: Pendente

### ⏳ Tópico 77 — Correções do relatório externo
- **Status**: Pendente

### ⏳ Tópico 78 — Instalador com checksum, Windows e CI reprodutível
- **Status**: Pendente

### ⏳ Tópico 79 — Roteiro de fumaça preenchido e testes de regressão
- **Status**: Pendente

### ⏳ Tópico 80 — Documentação, versão e release
- **Status**: Pendente
