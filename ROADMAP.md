# Roadmap — Hivecode · Parte 5

> Só comece depois de concluir a Parte 4.
> O histórico concluído não fica aqui — ele vive em `documentation/progresso/`.
> Spec: [README.md](documentation/progresso/README.md) · depois de preencher: `make progresso`
>
> **Origem:** mesmo pedido, segunda metade: sessões do CLI visíveis na web, novo comando para enviar o histórico completo de uma sessão com erro, relatórios para corrigir depois, ambientes e entrega. As melhorias de qualidade do CLI e da TUI já foram concluídas nas Melhorias 1–20 e **não** entram aqui.
>
> **Regras valem como sempre, em duas faixas.** Código do **CLI** (`cli/`): limites do `Estruturacao` (arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros), `bun run verificar` limpo e teste com fakes para todo comportamento novo do núcleo. Código da **web** (`src/` e `web/`): o guia *Como escrever código neste repositório* (Controller → Service → Repository, nomes em português, sem comentários, sem `useEffect`, só Chakra e paleta gerada, exceções com factory, migration só por `make doctrine-diff`). O guia proíbe testes automatizados na web: a prova é `make lint-all` mais o roteiro de fumaça manual de cada tópico.

**Numeração:** tópicos 101–120.

## Índice

| # | Tópico |
|---|---|
| 101 | Formato do registro de sessão |
| 102 | Journal local append-only da sessão |
| 103 | Redação de segredos antes de sair da máquina |
| 104 | Backend de sessões: modelo e ingestão em lote |
| 105 | Sincronização contínua das sessões com a web |
| 106 | Página Sessões: lista e busca |
| 107 | Detalhe da sessão: visualizador completo |
| 108 | Sessão ao vivo (tempo real) |
| 109 | Comando `/reportar` |
| 110 | Conteúdo do relatório e limites de tamanho |
| 111 | Backend de relatórios |
| 112 | Página Relatórios: ver o erro |
| 113 | Corrigir a partir do relatório: pacote pronto |
| 114 | Painel (início autenticado) |
| 115 | Uso e saúde dos provedores |
| 116 | Preferências do CLI sincronizadas |
| 117 | Ambientes: localhost e produção |
| 118 | Deploy de produção |
| 119 | Privacidade e controle dos dados do usuário |
| 120 | Roteiro final, documentação, versão e release |

## Checklist

- [x] **101. Formato do registro de sessão**
- [x] **102. Journal local append-only da sessão**
- [x] **103. Redação de segredos antes de sair da máquina**
- [x] **104. Backend de sessões: modelo e ingestão em lote**
- [x] **105. Sincronização contínua das sessões com a web**
- [x] **106. Página Sessões: lista e busca**
- [x] **107. Detalhe da sessão: visualizador completo**
- [x] **108. Sessão ao vivo (tempo real)**
- [x] **109. Comando `/reportar`**
- [x] **110. Conteúdo do relatório e limites de tamanho**
- [x] **111. Backend de relatórios**
- [x] **112. Página Relatórios: ver o erro**
- [x] **113. Corrigir a partir do relatório: pacote pronto**
- [ ] **114. Painel (início autenticado)**
- [ ] **115. Uso e saúde dos provedores**
- [ ] **116. Preferências do CLI sincronizadas**
- [ ] **117. Ambientes: localhost e produção**
- [ ] **118. Deploy de produção**
- [ ] **119. Privacidade e controle dos dados do usuário**
- [ ] **120. Roteiro final, documentação, versão e release**

## Ordem recomendada e dependências

1. **Contrato antes de tudo:** 101 → 102 → 103. O formato, o journal e a redação de segredos precisam existir antes de qualquer envio.
2. **Servidor:** 104 → 105. A ingestão idempotente vem antes da sincronização contínua.
3. **Telas de sessão:** 106 → 107 → 108. O 108 (tempo real) é o último e pode ficar para o fim.
4. **Reportar:** 109 → 110 → 111 → 112 → 113. O 109 só depende do 104; o 111 e o 112 reutilizam o visualizador do 107.
5. **Painéis e preferências:** 114, 115, 116, em qualquer ordem depois do 111.
6. **Entrega:** 117 → 118 → 119 → 120.
7. O tópico 103 é obrigatório antes de **qualquer** envio para a web, inclusive em localhost.

## Detalhamento

### Tópico 101 — Formato do registro de sessão

**O que existe hoje:** O CLI emite `EventoDoAgente` para a tela e grava a sessão em SQLite para retomar. Nenhum dos dois guarda **tudo** o que aconteceu (saída completa de comandos, arquivos lidos, trocas e erros) em um formato próprio para exportar.

**Por que importa:** O comando de reportar e a sincronização com a web dependem de um formato único, versionado e completo. Definir antes evita remendar depois.

**O que precisa acontecer:**

1. Criar o tipo `RegistroDeSessao`: `versaoDoFormato`, `sequencia` (inteiro crescente por sessão), `instante`, `tipo`, `dados`.
2. Tipos mínimos: `sessao_iniciada`, `mensagem_do_usuario`, `resposta_do_assistente`, `ferramenta_iniciada` (nome e argumentos), `ferramenta_concluida` (resultado completo, duração), `arquivo_lido` (caminho, tamanho, conteúdo), `arquivo_alterado` (caminho e diff), `comando_executado` (comando, saída, código de saída, duração), `aprovacao` (pedido e decisão), `provedor_trocado` (de, para, motivo, quando volta), `erro_ocorrido`, `verificacao` (resultado do `tsc`), `compactacao`, `comando_slash`, `resposta_reiniciada`, `uso_de_tokens`, `relatorio_enviado`.
3. Registro de abertura `sessao_iniciada` com o ambiente: versão e commit do CLI, sistema, Bun, shell, pasta do projeto (nome, sem caminho absoluto), branch e commit do git quando houver.
4. Esquema zod único em `core/src/dominio/sessao/`, mais tabela documentada em `documentation/api/formato-de-sessao.md`. O servidor valida o mesmo formato (tópico 104).
5. Mapeamento `EventoDoAgente` para `RegistroDeSessao` em função pura, com tabela de casos. Princípio: **registrar tudo; ocultar segredos só na saída** (tópico 103).

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/dominio/sessao/RegistroDeSessao.ts`, `cli/packages/core/src/dominio/sessao/mapearEventoParaRegistro.ts`, `documentation/api/formato-de-sessao.md`.

**Critérios de aceite:**
- Todo `EventoDoAgente` existente tem tipo de registro correspondente ou é documentado como ignorado.
- O esquema valida e rejeita registros inválidos.
- Documento do formato e esquema coincidem.

**Verificação:** Testes de tabela do mapeamento e do esquema; `bun run verificar`.

**Depende de:** Parte 4 (94, 99). **Bloqueia:** 102 a 113.

---

### Tópico 102 — Journal local append-only da sessão

**O que existe hoje:** O SQLite guarda o necessário para retomar a conversa, mas resume saídas e não registra cada evento com ordem confiável. Em caso de falha do CLI, parte do contexto se perde (relacionado ao tópico 69).

**Por que importa:** Para reportar um erro é preciso ter o que aconteceu, inclusive quando o CLI quebrou no meio.

**O que precisa acontecer:**

1. Gravar cada registro em `~/.local/share/hivecode/sessoes/<id>.jsonl` (uma linha JSON por registro), com descarga a cada linha, para sobreviver a queda.
2. `OuvinteDeRegistro` assina o `BarramentoDeEventos` e grava por uma fila assíncrona, **sem bloquear o loop do agente**. Falha de gravação gera aviso único e não interrompe o trabalho.
3. Limite por registro de 256 KB com marcador explícito (`truncado: true`, `bytesOriginais`), e limite por sessão de 50 MB com aviso ao se aproximar. Truncamento preserva início e fim.
4. Porta `RepositorioDeJournal` com fake para testes. Leitura em fluxo (não carrega o arquivo inteiro na memória).
5. `hivecode sessoes` lista sessões gravadas (id, início, projeto, tamanho). Retomar conversa continua usando o SQLite como hoje.
6. Arquivo com modo 0600 e pasta fora do projeto, para não ser commitado por engano.

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/infra/sessoes/RepositorioDeJournalEmArquivo.ts`, `cli/packages/core/src/aplicacao/sessao/OuvinteDeRegistro.ts`, `cli/packages/executavel/src/comandos/executarSessoes.ts`.

**Critérios de aceite:**
- Matar o processo no meio deixa um journal legível até o último evento.
- Saída enorme é truncada com marcador, sem estourar memória.
- A TUI não perde fluidez com o journal ativo.

**Verificação:** Testes com fakes e com arquivo temporário; matar o processo durante uma tarefa e ler o journal; `bun run verificar`.

**Depende de:** 101. **Bloqueia:** 103, 105, 109.

---

### Tópico 103 — Redação de segredos antes de sair da máquina

**O que existe hoje:** Já existe `ocultarSegredosEmEstruturas` e a redação da saída de comandos (Melhoria 12). Ela cobre chaves do próprio Hivecode, mas não o que o usuário lê ou digita durante a sessão.

**Por que importa:** Uma sessão completa contém `.env` lidos, tokens colados e saídas de comandos. Enviar isso sem filtro seria vazar as chaves do próprio usuário.

**O que precisa acontecer:**

1. Função pura `redigirRegistro` aplicada a **todos** os registros antes de qualquer envio. O journal local continua completo; só o que sai da máquina é redigido.
2. Detectores: chaves conhecidas por prefixo (lista vinda do catálogo `padraoDaChave` mais padrões fixos), JWT, `Authorization: Bearer`, URLs com usuário e senha, chaves privadas PEM, valores de variáveis de ambiente cujo nome termina em `KEY`, `TOKEN`, `SECRET` ou `PASSWORD`.
3. Marcador `[REDIGIDO:tipo]` no lugar do valor, e contador `segredosOcultados` por registro e por relatório.
4. Lista de exclusão configurável em `hivecode.json` (`relatorio.excluir`), padrão `.env*`, `*.pem`, `*.key`, `id_rsa*`: o conteúdo desses arquivos é trocado por `[ARQUIVO EXCLUÍDO]`, mantendo só o caminho.
5. Rede de segurança no servidor: ao ingerir, varrer os mesmos padrões e substituir o que escapar, registrando o fato na auditoria.
6. Exibir no resumo do `/reportar` a contagem de segredos ocultados e de arquivos excluídos.

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/dominio/seguranca/redigirRegistro.ts`, `ocultarSegredosEmEstruturas.ts`, `src/Service/Sessao/VarrerSegredosDoRegistroService.php`.

**Critérios de aceite:**
- Uma sessão com um `.env` lido e uma chave colada sai sem nenhum desses valores.
- Arquivos da lista de exclusão nunca têm o conteúdo enviado.
- O resumo mostra quantos itens foram ocultados.

**Verificação:** Testes de tabela com chaves reais de cada provedor (valores fictícios no formato correto); inspecionar um envio de ponta a ponta; `bun run verificar`.

**Depende de:** 101, 102. **Bloqueia:** 105, 109.

---

### Tópico 104 — Backend de sessões: modelo e ingestão em lote

**O que existe hoje:** O servidor não tem nada sobre sessões.

**Por que importa:** Recebe o histórico vindo do CLI de forma confiável, sem duplicar nem perder eventos quando a rede cai.

**O que precisa acontecer:**

1. Entidade `SessaoRemota`: UUID, usuário, dispositivo, `idLocal`, `titulo`, `projeto`, `iniciadaEm`, `encerradaEm`, `estado` (ativa, encerrada, relatada), `provedoresUsados`, `totalDeEventos`, `tokens`, `origem` (sincronizada ou relatório).
2. Entidade `EventoDeSessao`: sessão, `sequencia`, `instante`, `tipo`, `dados` em `jsonb`. Índice único (`sessao`, `sequencia`) e índice por `tipo`.
3. Rota `POST /api/v1/dispositivo/sessoes/{idLocal}/eventos`: lote de até 500 registros ou 2 MB, aceitando `gzip`. **Idempotente**: reenviar sequências já gravadas é ignorado; resposta `{ aceitos, ultimaSequencia }`.
4. Rota `PUT /api/v1/dispositivo/sessoes/{idLocal}` para metadados (título, encerramento).
5. Validação do formato do tópico 101 e varredura de segredos do tópico 103. Quota de armazenamento por usuário (padrão 500 MB) com erro claro.
6. Toda consulta no `SessaoRepository`; inserção em lote com um único `flush`.

**Arquivos envolvidos (prováveis):** `src/Entity/SessaoRemota.php`, `src/Entity/EventoDeSessao.php`, `src/Controller/Sessao/IngestaoController.php`, `src/Service/Sessao/IngerirEventosService.php`, `src/Repository/`.

**Critérios de aceite:**
- Enviar o mesmo lote duas vezes não duplica eventos.
- Lote fora de ordem é recusado com mensagem clara.
- Quota excedida devolve erro tratável pelo CLI.

**Verificação:** `curl` com lotes repetidos e fora de ordem; `make doctrine-validate`; `make lint-all`.

**Depende de:** 92, 101. **Bloqueia:** 105, 106, 107, 109, 111.

---

### Tópico 105 — Sincronização contínua das sessões com a web

**O que existe hoje:** Nada do que o usuário faz no CLI chega à web.

**Por que importa:** É o pedido central: ver na web tudo o que foi feito no CLI.

**O que precisa acontecer:**

1. Opção `sincronizarSessoes` (padrão **ligada** quando o CLI está vinculado, perguntando no primeiro `login`). Desligável com `hivecode config`. Slash `/privado` desliga o envio **só da sessão atual**.
2. Fila persistente por sessão: arquivo de offset com a última sequência enviada. Envio em lote a cada 2 segundos ou 50 registros, com backoff exponencial e retomada depois de ficar offline.
3. Todo registro passa por `redigirRegistro` (tópico 103) antes de sair.
4. Indicador na barra de status: `web ✓` (em dia), `web …` (enviando), `web ✗` (offline). A falha de sincronização **nunca** interrompe o agente.
5. Ao fechar o CLI, tentar enviar o que falta e registrar o estado final da sessão.

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/aplicacao/sincronizacao/SincronizadorDeSessao.ts`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`, `cli/packages/executavel/src/comandos/`.

**Critérios de aceite:**
- Com rede, a sessão aparece na web em poucos segundos.
- Desligar a rede por um minuto e religar completa o envio sem duplicar.
- `/privado` impede qualquer envio da sessão.

**Verificação:** Testes com servidor falso (queda e retomada, 401, quota); roteiro manual; `bun run verificar`.

**Depende de:** 102, 103, 104. **Bloqueia:** 108.

---

### Tópico 106 — Página Sessões: lista e busca

**O que existe hoje:** Não existe visão das conversas do CLI na web.

**Por que importa:** Entrada para tudo o que foi feito: o usuário precisa achar rápido uma sessão antiga.

**O que precisa acontecer:**

1. Rota `/app/sessoes` com `GET /api/v1/sessoes` paginado por cursor.
2. Filtros por projeto, provedor, estado, período e texto do título. Ordenação padrão pela mais recente.
3. Linha por sessão: título (primeira mensagem), projeto, dispositivo, início, duração, provedores usados, contagens de mensagens, ferramentas e erros, tokens, selo **tem erro** e selo **ao vivo**.
4. Ação de excluir sessão com confirmação clara de que a exclusão é definitiva.
5. Estado vazio com instruções de vincular o CLI.

**Arquivos envolvidos (prováveis):** `web/features/sessoes/Sessoes.tsx`, `web/features/sessoes/hooks/`, `src/Controller/Sessao/SessoesController.php`, `src/Serializer/Sessao/`.

**Critérios de aceite:**
- Lista pagina sem recarregar tudo.
- Filtros combinam entre si.
- Selo de erro aparece quando há `erro_ocorrido`.

**Verificação:** Sessões de teste de tamanhos diferentes; revisão visual; `make lint-all`.

**Depende de:** 84, 104. **Bloqueia:** 107.

---

### Tópico 107 — Detalhe da sessão: visualizador completo

**O que existe hoje:** Não há tela que reproduza uma sessão inteira.

**Por que importa:** É onde o usuário vê, corrige e entende o que aconteceu: mensagens, comandos, arquivos, trocas de modelo e erros.

**O que precisa acontecer:**

1. Rota `/app/sessoes/:uuid` com cabeçalho-resumo (modelos usados, duração, tokens, ambiente do CLI).
2. Linha do tempo no formato de conversa: mensagens com markdown, blocos de ferramenta recolhidos (nome, argumentos, resultado), comando com código de saída colorido e saída completa, arquivo lido com caminho e trecho, edição com diff lado a lado, troca de provedor como marcador com o motivo, erros em destaque, verificações do `tsc`.
3. Filtros por tipo (chips) e atalho **só erros**; botão para pular ao próximo erro; link direto para cada evento (`#sequencia`); botão de copiar evento.
4. Carregamento por janelas: `GET /api/v1/sessoes/{uuid}/eventos?depois=<seq>&limite=200`, com virtualização da lista para sessões longas.
5. Reutilizar o renderizador de markdown já usado no `web/`, sem nova biblioteca.

**Arquivos envolvidos (prováveis):** `web/features/sessoes/DetalheDaSessao.tsx`, `web/features/sessoes/components/Evento*.tsx`, `src/Controller/Sessao/EventosController.php`.

**Critérios de aceite:**
- Sessão com milhares de eventos abre sem travar.
- Cada tipo de registro tem uma apresentação própria e legível.
- Link direto para um evento abre já posicionado nele.

**Verificação:** Sessão longa de teste (5.000 eventos); revisão visual; `make lint-all`.

**Depende de:** 83, 106. **Bloqueia:** 108, 112, 113.

---

### Tópico 108 — Sessão ao vivo (tempo real)

**O que existe hoje:** A web só mostra o que já foi sincronizado quando a pessoa recarrega a página.

**Por que importa:** Acompanhar o CLI em tempo real ajuda a ver o erro acontecendo e saber se o dispositivo está online.

**O que precisa acontecer:**

1. Rota `GET /api/v1/sessoes/{uuid}/fluxo` em `text/event-stream`. `Last-Event-ID` é a sequência; o servidor consulta eventos novos a cada segundo (sem broker novo) e envia batimento a cada 15 segundos.
2. Configuração de proxy sem buffer (`X-Accel-Buffering: no`) e limite de conexões simultâneas por usuário.
3. Hook `useFluxoDaSessao` encapsulando o `EventSource` (sem `useEffect` solto), com reconexão automática e retomada pela última sequência.
4. Indicador **ao vivo** no detalhe e na lista. Dispositivo marcado como online quando houve evento nos últimos 30 segundos.

**Arquivos envolvidos (prováveis):** `src/Controller/Sessao/FluxoController.php`, `web/features/sessoes/hooks/useFluxoDaSessao.ts`.

**Critérios de aceite:**
- Eventos novos aparecem na web em até 2 segundos.
- Cair e voltar a conexão não duplica nem perde eventos.
- Fechar a aba encerra a consulta no servidor.

**Verificação:** Rodar uma tarefa no CLI com a página aberta; derrubar a rede do navegador; `make lint-all`.

**Depende de:** 105, 107. **Bloqueia:** Nenhum.

---

### Tópico 109 — Comando `/reportar`

**O que existe hoje:** Quando algo dá errado no meio de uma sessão, o usuário não tem como mandar o histórico completo para a web com um comando.

**Por que importa:** É o pedido novo: um comando que envia **tudo** da sessão para a interface web, onde o erro pode ser visto e corrigido depois.

**O que precisa acontecer:**

1. Slash `/reportar` na TUI e `hivecode reportar [--sessao <id> | --ultima] [--nota "texto"] [--sem-conteudo]`. Aparece em `/ajuda`.
2. Fluxo: ler o journal completo, aplicar a redação (103), **mostrar resumo** (quantidade de registros, tamanho, segredos ocultados, arquivos excluídos, servidor e conta de destino), pedir confirmação e uma nota curta opcional ("o que deu errado").
3. Envio pela ingestão em lote do tópico 104, com `origem = relatório`. Ao fim, imprimir e copiar o link `.../app/relatorios/<uuid>`.
4. Sem vínculo: instrui `hivecode login`. Sem rede: guarda em fila local de relatórios pendentes e envia no próximo início, avisando o usuário.
5. Pode ser usado com a sessão ainda aberta; registra `relatorio_enviado` no journal e **não interrompe** o agente.
6. `--sem-conteudo` envia só metadados e estrutura (sem conteúdo de arquivos e saídas) para quem quiser.

**Arquivos envolvidos (prováveis):** `cli/packages/executavel/src/comandos/executarReportar.ts`, `cli/packages/core/src/aplicacao/relatorio/EnviarRelatorioDeSessao.ts`, `cli/packages/tui/src/comandos/`.

**Critérios de aceite:**
- Um comando envia a sessão inteira e devolve o link.
- O resumo antes do envio mostra o que foi ocultado.
- Sem rede, o relatório fica pendente e é enviado depois.

**Verificação:** Testes com fakes (envio, offline, sem vínculo, 401, quota); roteiro manual; `bun run verificar`.

**Depende de:** 102, 103, 104. **Bloqueia:** 110, 111.

---

### Tópico 110 — Conteúdo do relatório e limites de tamanho

**O que existe hoje:** O formato de sessão existe, mas falta definir o que mais acompanha um relatório para o erro ser reproduzível.

**Por que importa:** Um erro só é corrigível com contexto: versão, ambiente, configuração efetiva e estado do pool no momento da falha.

**O que precisa acontecer:**

1. Bloco `ambiente`: versão e commit do CLI, sistema, Bun, shell, pasta do projeto (nome), git (branch e commit curto).
2. Bloco `configuracao`: `providers.json` efetivo **sem chaves**, perfil, `hivecode.json` (já redigido).
3. Bloco `estadoDoPool`: provedores em espera e quando voltam, tetos observados, provedor fixo da sessão.
4. Arquivos lidos incluídos com conteúdo (já redigido), com limite de 64 KB por arquivo; acima disso, início e fim com marcador de corte.
5. Índice de erros: lista das posições dos registros de erro para a web destacar.
6. Tamanho máximo de 25 MB comprimido. Se exceder, cortar o meio dos registros maiores preservando o começo e o fim, e avisar no resumo.

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/aplicacao/relatorio/montarPacoteDoRelatorio.ts`, `cli/packages/core/src/dominio/sessao/PacoteDoRelatorio.ts`.

**Critérios de aceite:**
- O pacote não contém nenhuma chave.
- Sessões grandes são cortadas de forma previsível e avisada.
- A web consegue montar a tela de erro só com o pacote.

**Verificação:** Testes com sessões grandes e com segredos plantados; `bun run verificar`.

**Depende de:** 101, 103, 109. **Bloqueia:** 111, 112.

---

### Tópico 111 — Backend de relatórios

**O que existe hoje:** O servidor recebe eventos, mas não distingue um relatório de uma sessão comum.

**Por que importa:** Relatório precisa de estado, causa e anotações para virar um fluxo de correção.

**O que precisa acontecer:**

1. Entidade `RelatorioDeSessao`: UUID, usuário, sessão, `titulo`, `nota`, `estado` (novo, em análise, corrigido, descartado), `causa` (modelo, provedor, ferramenta, prompt, bug do CLI, ambiente, outra), `eventoEmFoco`, `resumo` (contagens, primeiro erro, provedor no erro), `criadoEm`, `resolvidoEm`.
2. Entidade `AnotacaoDeRelatorio`: relatório, `sequenciaDoEvento` (opcional), `texto`, `criadoEm`.
3. Services atômicos: `CriarRelatorioService` (chamado ao fim do envio), `GerarResumoDoRelatorioService` (acha o primeiro erro, a última ferramenta e a troca de provedor mais próxima), `AnotarRelatorioService`, `MudarEstadoDoRelatorioService`.
4. Rotas: `GET /api/v1/relatorios` (filtros), `GET /api/v1/relatorios/{uuid}`, `POST /api/v1/relatorios/{uuid}/anotacoes`, `PATCH /api/v1/relatorios/{uuid}` (estado e causa), `DELETE /api/v1/relatorios/{uuid}`.
5. Exceções em `RelatorioException` com frases em português.

**Arquivos envolvidos (prováveis):** `src/Entity/RelatorioDeSessao.php`, `src/Entity/AnotacaoDeRelatorio.php`, `src/Service/Relatorio/`, `src/Controller/Relatorio/`, `src/Serializer/Relatorio/`.

**Critérios de aceite:**
- Cada envio de `/reportar` cria um relatório com resumo correto.
- Estado e causa ficam salvos e filtráveis.

**Verificação:** `curl` nas rotas após um envio real; `make doctrine-validate`; `make lint-all`.

**Depende de:** 104, 109, 110. **Bloqueia:** 112, 113.

---

### Tópico 112 — Página Relatórios: ver o erro

**O que existe hoje:** Não há onde abrir um relatório e entender o problema.

**Por que importa:** É a tela que responde "o que deu errado" sem precisar ler a sessão inteira.

**O que precisa acontecer:**

1. Rota `/app/relatorios` com lista, filtros por estado e causa, e contador de abertos.
2. Detalhe: nota do usuário, primeiro erro em destaque, provedor e modelo no momento do erro, ambiente, e a **linha do tempo ao redor do erro** (alguns eventos antes e depois), reutilizando o visualizador do tópico 107.
3. Clicar em um evento permite anotar; painel lateral lista as anotações.
4. Controles de estado e causa; link para a sessão completa; botão de copiar o link do relatório.

**Arquivos envolvidos (prováveis):** `web/features/relatorios/Relatorios.tsx`, `web/features/relatorios/DetalheDoRelatorio.tsx`, `web/features/relatorios/hooks/`.

**Critérios de aceite:**
- Abrir um relatório mostra o erro em até dois cliques.
- Anotações ficam presas ao evento escolhido.

**Verificação:** Relatórios de teste com erros diferentes; revisão visual; `make lint-all`.

**Depende de:** 107, 111. **Bloqueia:** 113.

---

### Tópico 113 — Corrigir a partir do relatório: pacote pronto

**O que existe hoje:** Depois de entender o erro, a pessoa precisa montar à mão o texto para pedir a correção a uma IA ou para abrir uma tarefa.

**Por que importa:** Transforma o relatório em ação: um texto pronto, completo e sem segredos.

**O que precisa acontecer:**

1. Rota `GET /api/v1/relatorios/{uuid}/pacote?formato=markdown|json`.
2. O Markdown tem: título, sintoma (nota do usuário), ambiente, erro exato, trecho dos eventos relevantes (tamanho escolhível), hipótese de causa (anotações), arquivos provavelmente envolvidos (lidos e alterados) e critérios de aceite.
3. Interface: seleção dos eventos a incluir, botões **Copiar prompt de correção**, **Baixar Markdown** e **Baixar JSON**.
4. Marcar o relatório como **corrigido** com um campo opcional "corrigido na versão".
5. Integração direta com o GitHub (criar issue) fica fora do escopo; deixar o ponto de extensão descrito.

**Arquivos envolvidos (prováveis):** `src/Service/Relatorio/MontarPacoteDeCorrecaoService.php`, `web/features/relatorios/components/PainelDePacote.tsx`.

**Critérios de aceite:**
- O prompt copiado traz contexto suficiente para outra IA reproduzir o erro.
- O pacote não contém segredo.
- Tamanho do trecho é ajustável.

**Verificação:** Gerar o pacote de um relatório real e colar em uma IA para conferir se o contexto basta; `make lint-all`.

**Depende de:** 107, 111, 112. **Bloqueia:** Nenhum.

---

### Tópico 114 — Painel (início autenticado)

**O que existe hoje:** Depois do login a pessoa cai numa rota vazia.

**Por que importa:** Mostra de relance o estado do sistema e leva ao próximo passo.

**O que precisa acontecer:**

1. Rota `/app` com `GET /api/v1/painel` agregando os dados.
2. Cartões: dispositivos (total e online), chaves (válidas sobre total e alertas), sessões recentes (5) e relatórios abertos.
3. Checklist de começo guiado: criar chave, instalar o CLI, vincular, rodar a primeira sessão. Cada item leva à tela certa e some quando concluído.
4. Resumo da semana por provedor (pedidos, trocas e erros 429) calculado no servidor, e provedores em espera agora.
5. Gráficos simples com componentes Chakra, sem nova biblioteca.

**Arquivos envolvidos (prováveis):** `src/Controller/Sessao/PainelController.php`, `src/Feature/Sessao/MontarPainelFeature.php`, `web/features/painel/Painel.tsx`.

**Critérios de aceite:**
- Usuário novo vê só o checklist; usuário ativo vê os resumos.
- Números vêm do banco, sem valores fixos.

**Verificação:** Contas em estados diferentes (nova, só com chave, completa); `make lint-all`.

**Depende de:** 93, 89, 106, 111. **Bloqueia:** Nenhum.

---

### Tópico 115 — Uso e saúde dos provedores

**O que existe hoje:** O usuário não enxerga qual provedor falha mais nem por quê.

**Por que importa:** Com os dados das sessões é possível recomendar uma ordem melhor para o pool.

**O que precisa acontecer:**

1. Rota `/app/uso` com período (24 h, 7 dias, 30 dias) e `GET /api/v1/uso`.
2. Por provedor: pedidos, falhas por tipo (429, 400, 404, tempo esgotado), trocas, tempo médio de resposta, tokens estimados e último erro.
3. Cálculo com consultas agregadas no Repository (não em memória do PHP); materializar por dia (`UsoDiario`) com comando agendado se ficar lento.
4. Recomendações automáticas em frase ("63% das falhas do Groq são limite; considere colocá-lo depois do Gemini") e botão que abre o **Meu pool** (tópico 96).

**Arquivos envolvidos (prováveis):** `src/Repository/UsoRepository.php`, `src/Controller/Sessao/UsoController.php`, `web/features/uso/Uso.tsx`.

**Critérios de aceite:**
- Os números batem com os eventos de uma sessão de teste.
- Recomendação só aparece com volume mínimo de dados.

**Verificação:** Comparar os totais da tela com a contagem direta no banco; `make lint-all`.

**Depende de:** 96, 104. **Bloqueia:** Nenhum.

---

### Tópico 116 — Preferências do CLI sincronizadas

**O que existe hoje:** As preferências do CLI (permissões, verificação, limite de passos, idioma) vivem em arquivos locais.

**Por que importa:** Pedido do usuário: ter acesso, na web, ao que ele configura no CLI.

**O que precisa acontecer:**

1. Conjunto limitado e documentado de preferências sincronizáveis: `verificacao.quando`, limite de passos, idioma, `sincronizarSessoes`, `relatorio.excluir`, política de aprovação de comandos de leitura.
2. Entidade `PreferenciaDoCli` por usuário; rotas `GET` e `PUT /api/v1/preferencias`; página `/app/preferencias` com formulário gerado a partir de um esquema único.
3. O CLI recebe as preferências no sync (tópico 95). **Precedência:** arquivo do projeto, depois preferência da web, depois padrão. O CLI mostra de onde veio cada valor (`hivecode config --origem`).
4. Nunca sincronizar caminhos locais nem segredos.

**Arquivos envolvidos (prováveis):** `src/Entity/PreferenciaDoCli.php`, `web/features/conta/Preferencias.tsx`, `cli/packages/core/src/aplicacao/configuracao/`.

**Critérios de aceite:**
- Mudar uma preferência na web altera o comportamento do CLI após o sync.
- A precedência está visível e documentada.

**Verificação:** Testes de precedência com fakes; roteiro manual; `bun run verificar`; `make lint-all`.

**Depende de:** 95. **Bloqueia:** Nenhum.

---

### Tópico 117 — Ambientes: localhost e produção

**O que existe hoje:** O pedido exige testar no localhost e em produção, mas hoje não há perfis nem separação clara de contas e credenciais.

**Por que importa:** Evitar o erro clássico de enviar dados de teste para produção ou de apontar o CLI para o servidor errado.

**O que precisa acontecer:**

1. Alvo `make web-dev` subindo Symfony, front e banco conforme `DOCKER.md`, e `make web-seed` criando usuário demo e importando o catálogo.
2. Arquivos de ambiente separados (`.env.local`, `.env.prod`) documentados, com `HIVECODE_URL_PUBLICA`, `HIVECODE_ORIGENS_PERMITIDAS` e `HIVECODE_CHAVE_MESTRA` distintos por ambiente.
3. CLI: perfis `local` e `producao` (tópico 94), credenciais e chaves **separadas por perfil**, `--perfil` em todos os comandos relevantes e o perfil sempre visível na barra de status.
4. Aviso explícito quando o perfil não for o de produção ao rodar `/reportar` e `sincronizar`.
5. Cookies, CORS e HTTPS por ambiente: localhost aceita `http`; produção exige `https` e o CLI recusa o contrário.
6. Seção no guia do usuário "testando no localhost" com o passo a passo completo.

**Arquivos envolvidos (prováveis):** `Makefile`, `docker-compose*.yml`, `.env.example`, `cli/packages/core/src/aplicacao/conta/perfis.ts`, `documentation/ops/AMBIENTES.md`.

**Critérios de aceite:**
- O fluxo completo roda no localhost com um comando para subir.
- Trocar de perfil nunca mistura credenciais.
- O perfil ativo está sempre visível.

**Verificação:** Executar o roteiro completo nos dois perfis; `make lint-all`; `bun run verificar`.

**Depende de:** 94, 95. **Bloqueia:** 118, 120.

---

### Tópico 118 — Deploy de produção

**O que existe hoje:** Existe `DEPLOY.md`, mas ele não conhece os novos segredos nem o fluxo contínuo de eventos.

**Por que importa:** Um deploy errado pode perder todas as chaves (se a chave mestra se perder) ou expor chaves em logs.

**O que precisa acontecer:**

1. Seguir o `DEPLOY.md` e acrescentar a seção do Hivecode web: build do front, `make migrate`, JWT, HTTPS com HSTS.
2. Gerar `HIVECODE_CHAVE_MESTRA` fora do repositório, guardar em local seguro com **cópia de segurança separada do banco**, e documentar a recuperação.
3. Proxy: desligar buffer para a rota de SSE, aumentar o limite de corpo para relatórios (25 MB) e manter timeouts adequados.
4. Cron: limpeza de vinculações (tópico 97), retenção de sessões (tópico 119) e backup do banco criptografado.
5. Saúde e observabilidade: `GET /api/v1/saude` com versão, logs rotativos **sem corpos sensíveis** e alerta para falhas de ingestão.
6. Checklist de entrada em produção e plano de volta atrás (rollback de migration e de versão).

**Arquivos envolvidos (prováveis):** `documentation/ops/DEPLOY.md`, `Makefile`, configuração do proxy, `documentation/ops/BACKUP.md`.

**Critérios de aceite:**
- Restaurar um backup recupera as chaves legíveis (com a chave mestra).
- SSE funciona atrás do proxy de produção.
- Nenhum log de produção contém corpo de requisição sensível.

**Verificação:** Ensaio de restauração em ambiente separado; leitura de log real; roteiro em produção.

**Depende de:** 98, 117. **Bloqueia:** 120.

---

### Tópico 119 — Privacidade e controle dos dados do usuário

**O que existe hoje:** O sistema passa a guardar chaves e históricos completos de trabalho. Não existe política nem controle sobre isso.

**Por que importa:** Sem controle claro, o usuário não tem como confiar em enviar suas sessões.

**O que precisa acontecer:**

1. Retenção configurável de sessões (padrão 30 dias; relatórios ficam até serem apagados), com comando agendado de limpeza.
2. Página Conta, aba **Meus dados**: exportar tudo em JSON, apagar sessões, apagar a conta (remove cofre, dispositivos, sessões e revoga credenciais).
3. Texto curto e fiel em `/privacidade`: o que é enviado, o que é ocultado, onde fica, por quanto tempo, e quem pode ver.
4. Consentimento explícito para sincronizar sessões, exibido no primeiro `hivecode login` e no primeiro `/reportar`, com os mesmos controles `/privado` e `--sem-conteudo`.
5. Modo totalmente local (`--offline`) que nunca contata o servidor.

**Arquivos envolvidos (prováveis):** `src/Service/Conta/ExportarDadosService.php`, `src/Command/AplicarRetencaoCommand.php`, `web/features/conta/MeusDados.tsx`, `web/features/inicio/Privacidade.tsx`.

**Critérios de aceite:**
- Apagar a conta remove tudo e o CLI vinculado perde o acesso.
- A exportação contém todas as sessões e relatórios, sem chaves.
- O texto de privacidade descreve exatamente o que o código faz.

**Verificação:** Apagar uma conta de teste e conferir o banco; ler o texto contra o código; `make lint-all`.

**Depende de:** 98, 104, 111. **Bloqueia:** 120.

---

### Tópico 120 — Roteiro final, documentação, versão e release

**O que existe hoje:** Cada tópico tem sua verificação, mas falta a prova do conjunto e a entrega.

**Por que importa:** Fecha a Parte 5 com o sistema inteiro validado em localhost e em produção.

**O que precisa acontecer:**

1. Roteiro de fumaça completo em `documentation/progresso/roteiro-web.md`: conta, catálogo, chave, token, login, sincronização de chaves, sessão ao vivo, `/reportar`, relatório, pacote de correção, revogação, retenção. Executar em localhost e em produção, registrando data e resultado.
2. `hivecode doctor --web` completo, com instrução de correção para cada falha.
3. `make lint-all` e `bun run verificar` limpos; `make progresso` atualizado.
4. Documentação: README da web, guia do usuário na rota `/cli`, seções novas na `DOCUMENTACAO_TECNICA` (contextos, contrato, segurança, ambientes) e `CHANGELOG`.
5. Versão: CLI 0.3.0 e web 1.0. Gerar `documentation/release/manifesto.json` com versão, checksums e URLs (consumido pela página do tópico 90).
6. **Rotacionar todas as chaves de teste** usadas durante o desenvolvimento (principalmente as que passaram por conversas ou prints) e confirmar que nenhuma aparece em arquivo versionado.

**Arquivos envolvidos (prováveis):** `documentation/progresso/roteiro-web.md`, `documentation/release/manifesto.json`, `CHANGELOG.md`, `README.md`.

**Critérios de aceite:**
- Roteiro completo passa nos dois ambientes.
- Release publicado com manifesto e checksums.
- Nenhuma chave de teste continua válida.

**Verificação:** O próprio roteiro mais uma busca por padrões de chave no repositório.

**Depende de:** 101 a 119. **Bloqueia:** Nenhum.

---