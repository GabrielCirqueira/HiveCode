# Progresso do Roadmap — Feature 3 (Hivecode (CLI de agente de código) · Parte 2)

> Detalhamento dos tópicos 41 ao 60.

---

### ✅ Tópico 41 — Expansão de @arquivo
- **Status**: Concluído
- **Implementação**: Implementada `expandirArquivos` em `aplicacao/agente` recebendo `SistemaDeArquivos` por injeção, suportando arquivos e pastas, deduplicação, limpeza de pontuação final, ignorando e-mails, bloqueando `.env` e caminhos fora da raiz, redigindo segredos, aplicando limites de arquivos por pasta e tamanho total com aviso, e integrada ao `LoopDoAgente`.
- **Arquivos**: `cli/packages/core/src/aplicacao/agente/expandirArquivos.ts`, `cli/packages/core/src/aplicacao/agente/expandirArquivos.test.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.test.ts`

### ✅ Tópico 42 — Compactação de contexto
- **Status**: Concluído
- **Implementação**: Implementados `estimarTokensDoHistorico`, `resumirMensagensAntigas` (proteção da mensagem de sistema e últimas trocas sem órfãos de `ferramenta`, além de resumo determinístico) e `CompactadorDeHistorico` em três etapas (truncamento de saídas antigas → resumo via callback opcional ou determinístico → descarte) orientado pelo limite de contexto do modelo e integrado ao `LoopDoAgente`.
- **Arquivos**: `cli/packages/core/src/aplicacao/contexto/estimarTokensDoHistorico.ts`, `cli/packages/core/src/aplicacao/contexto/resumirMensagensAntigas.ts`, `cli/packages/core/src/aplicacao/contexto/CompactadorDeHistorico.ts`, `cli/packages/core/src/aplicacao/contexto/CompactadorDeHistorico.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 43 — Sessões persistentes
- **Status**: Concluído
- **Implementação**: Criados `gerarTituloDeSessao` (título automático a partir da primeira mensagem do usuário, sem blocos `<arquivo>` e truncado com `…`), `RepositorioDeSessaoSqlite` em `infra/sessoes` usando `bun:sqlite` com validação Zod na leitura, redação de segredos antes de gravar, upsert, listagem por data e remoção, além de `SessaoAtiva` na aplicação para criar, registrar histórico, retomar, listar e apagar sessões.
- **Arquivos**: `cli/packages/core/src/dominio/conversa/gerarTituloDeSessao.ts`, `cli/packages/core/src/infra/sessoes/RepositorioDeSessaoSqlite.ts`, `cli/packages/core/src/infra/sessoes/RepositorioDeSessaoSqlite.test.ts`, `cli/packages/core/src/aplicacao/agente/SessaoAtiva.ts`, `cli/packages/core/src/aplicacao/agente/SessaoAtiva.test.ts`

### ✅ Tópico 44 — Prompt de sistema e instruções do projeto
- **Status**: Concluído
- **Implementação**: Implementados `montarPromptDeSistema` (prompt de sistema enxuto com regras claras de leitura antes de edição, busca, segurança e respostas objetivas) e `carregarPromptDeSistema` lendo opcionalmente `HIVECODE.md` na raiz do projeto via porta `SistemaDeArquivos`, com redação de segredos e truncamento com aviso se exceder o limite.
- **Arquivos**: `cli/packages/core/src/aplicacao/contexto/montarPromptDeSistema.ts`, `cli/packages/core/src/aplicacao/contexto/montarPromptDeSistema.test.ts`, `cli/packages/core/src/index.ts`

### ✅ Tópico 45 — Comandos de barra
- **Status**: Concluído
- **Implementação**: Criados o contrato `ComandoDeBarra` e a união discriminada `AcaoDeComandoDeBarra` em `dominio/comandos/`, o registro `RegistroDeComandosDeBarra` e os 8 comandos individuais em `aplicacao/comandos/` (`/modelo`, `/provedores`, `/uso`, `/limpar`, `/desfazer`, `/sessoes`, `/ajuda`, `/sair`), com testes unitários cobrindo todos eles.
- **Arquivos**: `cli/packages/core/src/dominio/comandos/ComandoDeBarra.ts`, `cli/packages/core/src/aplicacao/comandos/comando*.ts`, `cli/packages/core/src/aplicacao/comandos/RegistroDeComandosDeBarra.ts`, `cli/packages/core/src/aplicacao/comandos/RegistroDeComandosDeBarra.test.ts`

### ✅ Tópico 46 — Executável e raiz de composição
- **Status**: Concluído
- **Implementação**: Implementado `RelogioDoSistema` em `core/infra/sistema/relogio/` e estruturada a raiz de composição única em `packages/executavel/src/composicao/` (`montarAplicacao`, `criarInfraestruturaDaAplicacao`, `criarFerramentasDaAplicacao`, `resolverCaminhoDeProvedores`), ligando todas as portas às implementações, junto aos comandos `hivecode` (interativo), `hivecode run "pedido"`, `hivecode doctor`, `hivecode logs` e `hivecode --version` em `principal.ts`.
- **Arquivos**: `cli/packages/core/src/infra/sistema/relogio/RelogioDoSistema.ts`, `cli/packages/core/src/index.ts`, `cli/packages/executavel/src/composicao/*.ts`, `cli/packages/executavel/src/comandos/*.ts`, `cli/packages/executavel/src/principal.ts`

### ✅ Tópico 47 — TUI: base e layout
- **Status**: Concluído
- **Implementação**: Estruturado o pacote `@hivecode/tui` com OpenTUI (`@opentui/core` + `@opentui/react`) e React 19, organizado em pastas coesas (`layout/`, `estado/`, `componentes/`, `temas/`) e consumindo apenas a API pública de `@hivecode/core`: cálculo responsivo de layout (`calcularLayoutDoTerminal`) com redimensionamento limpo e modo compacto, estado reativo da conversa (`EstadoDaInterface` + `useEstadoDaConversa`) com consumo exaustivo de `EventoDoAgente`, componentes `CabecalhoTui`, `AreaDeConversa`, `EntradaFixa`, `BarraDeStatus` e `AplicacaoTui`, ponto de entrada `iniciarTui` e integração com o executável em `executarModoTui` / `executarModoInterativo`.
- **Arquivos**: `cli/packages/tui/src/layout/calcularLayoutDoTerminal.ts`, `cli/packages/tui/src/estado/EstadoDaInterface.ts`, `cli/packages/tui/src/estado/useEstadoDaConversa.ts`, `cli/packages/tui/src/componentes/CabecalhoTui.tsx`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`, `cli/packages/tui/src/componentes/EntradaFixa.tsx`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`, `cli/packages/tui/src/iniciarTui.tsx`, `cli/packages/tui/src/index.ts`, `cli/packages/executavel/src/comandos/executarModoTui.ts`, `cli/packages/executavel/src/comandos/executarModoInterativo.ts`

### ✅ Tópico 48 — TUI: identidade visual e temas
- **Status**: Concluído
- **Implementação**: Criada a identidade visual própria do Hivecode em `packages/tui/src/temas/` com paletas `PALETA_HONEY_ESCURO` (honey + dark), `PALETA_HONEY_CLARO` (honey + claro) e `PALETA_SEM_COR` (fallback para `NO_COLOR`/`TERM=dumb`), detecção pura de capacidades do terminal (`detectarModoDeCor`, `detectarSuporteUnicode`, `detectarTemaSugerido`, `detectarCapacidadesDoTerminal`), conjunto de ícones Unicode com alternativa ASCII pura (`obterIconesDoTerminal`), bordas adaptativas (`rounded`/`single`) e troca de tema tanto pelo novo comando `/tema [claro|escuro]` no núcleo (`comandoTema`) quanto pelo atalho `Ctrl+T` na TUI.
- **Arquivos**: `cli/packages/tui/src/temas/TemaDoHivecode.ts`, `cli/packages/tui/src/temas/paletaHoney.ts`, `cli/packages/tui/src/temas/iconesDoTerminal.ts`, `cli/packages/tui/src/temas/detectarTerminal.ts`, `cli/packages/tui/src/temas/obterTema.ts`, `cli/packages/tui/src/temas/detectarTerminal.test.ts`, `cli/packages/core/src/aplicacao/comandos/comandoTema.ts`, `cli/packages/core/src/dominio/comandos/ComandoDeBarra.ts`, `cli/packages/core/src/aplicacao/comandos/RegistroDeComandosDeBarra.ts`

### ✅ Tópico 49 — TUI: markdown e blocos de código
- **Status**: Concluído
- **Implementação**: Criados os módulos puros de Markdown em `packages/tui/src/markdown/` (`analisarMarkdown`, `analisarInlineMarkdown`, `destacarCodigo` com destaque de palavras-chave, strings, números, tipos e comentários e suporte a blocos abertos durante streaming, e `formatarTabelaMarkdown` com bordas Unicode/ASCII) e os componentes OpenTUI `BlocoDeCodigo`, `TabelaMarkdown` e `ConteudoMarkdown`, integrados à `AreaDeConversa` (tanto nas respostas finalizadas quanto no streaming ao vivo) com rolagem suave (`stickyScroll` + acompanhamento do final + `PageUp`/`PageDown`).
- **Arquivos**: `cli/packages/tui/src/markdown/analisarMarkdown.ts`, `cli/packages/tui/src/markdown/analisarInlineMarkdown.ts`, `cli/packages/tui/src/markdown/destacarCodigo.ts`, `cli/packages/tui/src/markdown/formatarTabelaMarkdown.ts`, `cli/packages/tui/src/markdown/analisarMarkdown.test.ts`, `cli/packages/tui/src/componentes/BlocoDeCodigo.tsx`, `cli/packages/tui/src/componentes/TabelaMarkdown.tsx`, `cli/packages/tui/src/componentes/ConteudoMarkdown.tsx`, `cli/packages/tui/src/componentes/ConteudoMarkdown.test.tsx`, `cli/packages/tui/src/componentes/AreaDeConversa.tsx`

### ✅ Tópico 50 — TUI: diff das edições
- **Status**: Concluído
- **Implementação**: Adicionado o evento tipado `ArquivoAlterado` ao núcleo (`EventoDoAgente`, `tratarEventoDoAgente`, redação automática de segredos em `ocultarSegredosEmEvento`, e emissão pelas ferramentas `FerramentaEditarArquivo` e `FerramentaEscreverArquivo` via `criarFerramentasDaAplicacao`). Na TUI, implementados o gerador puro de diff unificado baseado em LCS (`calcularLinhasDeDiff`, `gerarDiffDeArquivo` com contagens `+N/-M`, inferência de linguagem e `resumirArquivosAlterados`), estilos de sintaxe por tema (`criarEstiloDeSintaxeDoTema`), o componente `VisualizadorDeDiff` usando `<diff>` nativo do OpenTUI com modos unificado e lado a lado (`Ctrl+D`, com fallback automático para unificado em terminais estreitos), números de linha e cores, além de `ResumoDeEdicoes` integrado à conversa.
- **Arquivos**: `cli/packages/core/src/dominio/eventos/EventoDoAgente.ts`, `cli/packages/core/src/dominio/eventos/tratarEventoDoAgente.ts`, `cli/packages/core/src/dominio/seguranca/ocultarSegredosEmEstruturas.ts`, `cli/packages/core/src/infra/ferramentas/escrita/FerramentaEditarArquivo.ts`, `cli/packages/core/src/infra/ferramentas/escrita/FerramentaEscreverArquivo.ts`, `cli/packages/executavel/src/composicao/criarFerramentasDaAplicacao.ts`, `cli/packages/tui/src/diff/calcularLinhasDeDiff.ts`, `cli/packages/tui/src/diff/gerarDiffDeArquivo.ts`, `cli/packages/tui/src/diff/criarEstiloDeSintaxeDoTema.ts`, `cli/packages/tui/src/diff/gerarDiffDeArquivo.test.ts`, `cli/packages/tui/src/componentes/VisualizadorDeDiff.tsx`, `cli/packages/tui/src/componentes/ResumoDeEdicoes.tsx`, `cli/packages/tui/src/componentes/VisualizadorDeDiff.test.tsx`

### ✅ Tópico 51 — TUI: entrada avançada
- **Status**: Concluído
- **Implementação**: Estado puro da entrada com multilinha (Shift+Enter/Ctrl+J/`\`+Enter), histórico por setas, autocomplete de `@arquivo` e `/comando`, colagem grande com marcador `[colado #N]` expandido no envio, Esc para fechar sugestões/limpar texto, e interrupção da resposta via AbortSignal quando o agente está ocupado. Componentes `EntradaFixa` e `ListaDeSugestoes` integrados ao layout; sugestão de arquivos ligada ao `SistemaDeArquivos` no executável.
- **Arquivos**: `cli/packages/tui/src/entrada/*`, `cli/packages/tui/src/componentes/EntradaFixa.tsx`, `cli/packages/tui/src/componentes/ListaDeSugestoes.tsx`, `cli/packages/tui/src/estado/useEstadoDaConversa.ts`, `cli/packages/tui/src/layout/calcularLayoutDoTerminal.ts`, `cli/packages/executavel/src/composicao/sugerirArquivosDoProjeto.ts`, `cli/packages/executavel/src/comandos/executarModoTui.ts`

### ✅ Tópico 52 — TUI: atalhos e paleta de comandos
- **Status**: Concluído
- **Implementação**: Mapa de atalhos configurável (`ATALHOS_PADRAO` + `atalhos.json` do projeto ou `~/.config/hivecode/atalhos.json`), ações (nova sessão, modelo, paleta Ctrl+K, ajuda F1, rolagem, Esc interrompe, tema, diff, encerrar), paleta com busca, tela de ajuda e comando `/nova`. Teclado unificado em `tratarTeclaDaTui` cobrindo entrada, sobreposições e atalhos globais.
- **Arquivos**: `cli/packages/tui/src/atalhos/*`, `cli/packages/tui/src/paleta/*`, `cli/packages/tui/src/teclado/*`, `cli/packages/tui/src/componentes/PaletaDeComandos.tsx`, `cli/packages/tui/src/componentes/TelaDeAjuda.tsx`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`, `cli/packages/executavel/src/composicao/carregarAtalhosPersonalizados.ts`, `cli/packages/core/src/aplicacao/comandos/comandoNova.ts`

### ✅ Tópico 53 — TUI: painel lateral
- **Status**: Concluído
- **Implementação**: Painel recolhível (`Ctrl+B`) com provedores (ativo/espera/esgotado/inoperante + horário de reset), uso da sessão e arquivos modificados. Layout reserva `larguraPainel`/`larguraConversa` (oculto em modo compacto ou terminal < 96 cols). Dados de pool/uso vêm do executável via `fonteDoPainel`.
- **Arquivos**: `cli/packages/tui/src/painel/formatarPainelLateral.ts`, `cli/packages/tui/src/componentes/PainelLateral.tsx`, `cli/packages/tui/src/teclado/usePainelLateral.ts`, `cli/packages/tui/src/layout/calcularLayoutDoTerminal.ts`, `cli/packages/tui/src/componentes/AplicacaoTui.tsx`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/tui/src/atalhos/MapaDeAtalhos.ts`

### ✅ Tópico 54 — TUI: aprovação interativa de permissões
- **Status**: Concluído
- **Implementação**: `criarPonteDeAprovacao` implementa `SolicitadorDeAprovacao` e conecta o loop ao diálogo da TUI. `DialogoDeAprovacao` mostra ação/alvo/detalhe com atalhos `[s]` uma vez, `[a]` sempre, `[n]`/Esc negar. A ponte é injetada em `montarAplicacao` no caminho TUI de `executarModoInterativo`.
- **Arquivos**: `cli/packages/executavel/src/composicao/criarPonteDeAprovacao.ts`, `cli/packages/executavel/src/comandos/executarModoInterativo.ts`, `cli/packages/executavel/src/comandos/executarModoTui.ts`, `cli/packages/tui/src/componentes/DialogoDeAprovacao.tsx`, `cli/packages/tui/src/teclado/useAprovacaoDaTui.ts`, `cli/packages/tui/src/teclado/tratarTeclaDaTui.ts`

### ✅ Tópico 55 — TUI: abas e várias sessões
- **Status**: Concluído
- **Implementação**: Barra de abas com estado por sessão (`EstadoDasAbas` + `useConversasPorAba`), atalhos `Ctrl+N`/`Ctrl+W`/`Ctrl+]`/`Ctrl+[`, `/nova` reinicia a aba atual, e `GestorDeAbas` no executável com histórico/sessão isolados por aba e eventos roteados via `executandoId`.
- **Arquivos**: `cli/packages/tui/src/abas/*`, `cli/packages/tui/src/componentes/BarraDeAbas.tsx`, `cli/packages/tui/src/atalhos/MapaDeAtalhos.ts`, `cli/packages/tui/src/layout/calcularLayoutDoTerminal.ts`, `cli/packages/executavel/src/abas/*`, `cli/packages/executavel/src/comandos/mapearAcaoDaAba.ts`, `cli/packages/executavel/src/comandos/executarModoTui.ts`

### ✅ Tópico 56 — Build binário e instalação
- **Status**: Concluído
- **Implementação**: `make build`/`build-all` com alvos Linux/macOS/Windows, `scripts/instalar.sh` para baixar a release `hivecode-v*`, `scripts/sincronizar-versao.ts` alinhando `package.json` e `VERSAO_DO_HIVECODE`, e workflow `.github/workflows/cli-release.yml` publicando binários e checksums na tag.
- **Arquivos**: `cli/Makefile`, `cli/scripts/instalar.sh`, `cli/scripts/sincronizar-versao.ts`, `.github/workflows/cli-release.yml`, `cli/README.md`

### ✅ Tópico 57 — Teste ponta a ponta com provedores reais
- **Status**: Concluído
- **Implementação**: Roteiro automatizado `roteiroDeFumaca.test.ts` cobrindo edição real via ferramenta, fallback por 429, chave inválida e queda de rede no `LoopDoAgente`+`PoolDeProvedores`; checklist manual em `ROTEIRO_FUMACA.md` e alvo `make fumaca`.
- **Arquivos**: `cli/packages/core/src/aplicacao/agente/roteiroDeFumaca.test.ts`, `documentation/cli_hivecode/ROTEIRO_FUMACA.md`, `cli/Makefile`

### ✅ Tópico 58 — Guia de instalação em /web (repositório do HiveCode)
- **Status**: Concluído
- **Implementação**: Página pública `/hivecode` com requisitos, comando `instalar.sh`, passos do `.env`, primeiro uso e atalhos da TUI no design system Chakra, sem alterar autenticação; link no header.
- **Arquivos**: `web/features/hivecode/Hivecode.tsx`, `web/features/hivecode/conteudoDaPagina.ts`, `web/App.tsx`, `web/layouts/Header.tsx`

### ✅ Tópico 59 — Documentação e progresso
- **Status**: Concluído
- **Implementação**: README do `cli/` e espelho em `documentation/cli_hivecode/` atualizados (instalação, exemplos, atalhos, build/release), `PARA-IA-cli.md` apontando para docs e checklist, `make progresso` sincronizando o índice 1–60.
- **Arquivos**: `cli/README.md`, `documentation/cli_hivecode/README.md`, `cli/PARA-IA-cli.md`, `cli/CHECKLIST_FINAL.md`, `documentation/progresso/PROGRESSO_ROADMAP.md`

### ✅ Tópico 60 — Polimento final
- **Status**: Concluído
- **Implementação**: `hivecode doctor` com orientação acionável (chave ausente/recusada/rede) e tempo de diagnóstico; `tempoDeMontagemMs` na montagem e no REPL; erros fatais no `principal.ts` com próximos passos; checklist de PR/limites; testes do doctor.
- **Arquivos**: `cli/packages/executavel/src/comandos/executarDoctor.ts`, `cli/packages/executavel/src/comandos/executarDoctor.test.ts`, `cli/packages/executavel/src/composicao/montarAplicacao.ts`, `cli/packages/executavel/src/principal.ts`, `cli/packages/executavel/src/comandos/executarModoInterativo.ts`, `cli/CHECKLIST_FINAL.md`
