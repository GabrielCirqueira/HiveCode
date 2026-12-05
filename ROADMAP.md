# Roadmap — Hivecode (CLI de agente de código) · Parte 3

> Substitua o `ROADMAP.md` da raiz por este arquivo quando a Parte 2 estiver encerrada.
> O histórico concluído não fica aqui — ele vive em `documentation/progresso/`.
> Spec: [README.md](documentation/progresso/README.md) · depois de preencher: `make progresso`
>
> **Origem:** testes reais com provedores gratuitos (capturas de tela), análise do repositório no commit `6615ae1` e o relatório `analise_completa_hivecode.md`. Os caminhos de arquivo citados são os do commit analisado e podem ter mudado; confirme antes de editar. Itens marcados **[reproduzir primeiro]** vêm de um relatório que não foi verificado: escreva um teste que falha antes de corrigir.
>
> **Regras valem como sempre:** os limites do `Estruturacao` (arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros), `bun run verificar` limpo e teste com fakes para todo comportamento novo do núcleo.

**Numeração:** tópicos 61–80.

## Índice

| # | Tópico |
|---|---|
| 61 | Fallback em 400, 404 e 422 e descarte de texto parcial |
| 62 | Compatibilidade do Gemini: `thought_signature` e `suportaFerramentas` |
| 63 | `doctor --ferramentas` e catálogo de provedores atualizável |
| 64 | Pool com provedor fixo na sessão e estimativa de tokens |
| 65 | Provedor, modelo e motivo da troca nos eventos e na barra de status |
| 66 | Chamadas repetidas, falhas seguidas e erros de ferramenta úteis |
| 67 | Verificação automática depois de editar e dependências inexistentes |
| 68 | Linha de atividade única e grupos recolhidos de ferramentas |
| 69 | Ctrl+C seguro e salvamento contínuo da sessão |
| 70 | Seleção com mouse e cópia automática |
| 71 | Retomar e gerenciar conversas |
| 72 | Animações e indicadores de progresso |
| 73 | Tema futurista e layout quadrado |
| 74 | Markdown: cabeçalhos, inline em tabelas e streaming parcial |
| 75 | Diff por trechos com contexto |
| 76 | Ambiente filtrado nos comandos e proteção de segredos |
| 77 | Correções do relatório externo |
| 78 | Instalador com checksum, Windows e CI reprodutível |
| 79 | Roteiro de fumaça preenchido e testes de regressão |
| 80 | Documentação, versão e release |

## Checklist

- [x] **61. Fallback em 400, 404 e 422 e descarte de texto parcial**
- [x] **62. Compatibilidade do Gemini: `thought_signature` e `suportaFerramentas`**
- [x] **63. `doctor --ferramentas` e catálogo de provedores atualizável**
- [x] **64. Pool com provedor fixo na sessão e estimativa de tokens**
- [x] **65. Provedor, modelo e motivo da troca nos eventos e na barra de status**
- [x] **66. Chamadas repetidas, falhas seguidas e erros de ferramenta úteis**
- [x] **67. Verificação automática depois de editar e dependências inexistentes**
- [x] **68. Linha de atividade única e grupos recolhidos de ferramentas**
- [x] **69. Ctrl+C seguro e salvamento contínuo da sessão**
- [ ] **70. Seleção com mouse e cópia automática**
- [ ] **71. Retomar e gerenciar conversas**
- [ ] **72. Animações e indicadores de progresso**
- [ ] **73. Tema futurista e layout quadrado**
- [ ] **74. Markdown: cabeçalhos, inline em tabelas e streaming parcial**
- [ ] **75. Diff por trechos com contexto**
- [ ] **76. Ambiente filtrado nos comandos e proteção de segredos**
- [ ] **77. Correções do relatório externo**
- [ ] **78. Instalador com checksum, Windows e CI reprodutível**
- [ ] **79. Roteiro de fumaça preenchido e testes de regressão**
- [ ] **80. Documentação, versão e release**

## Ordem recomendada e dependências

1. **Confiabilidade primeiro:** 61 → 62 → 63 → 64 → 65 → 66 → 67. Sem isso, o agente aborta tarefas no meio e as melhorias de tela ficam menos úteis.
2. **Experiência:** 68 → 69 → 70 → 71 (o 69 e o 71 compartilham o salvamento contínuo; o 70 alimenta o "copiar" do 69) → 72 → 73 → 74 → 75.
3. **Segurança e acabamento:** 76 → 77 → 78 → 79 → 80.
4. Os tópicos 65 e 68 mexem no mesmo conjunto de eventos; faça o 65 antes.

## Detalhamento

### Tópico 61 — Fallback em 400, 404 e 422 e descarte de texto parcial

**O que existe hoje:** `ErroDeComunicacaoComProvedor.respostaHttp` só considera temporários os status 5xx e 408. Qualquer outro código (400, 404, 422) vira `tipo: 'propagar'` em `classificarFalhaDeProvedor`, e o `PoolDeProvedores` relança o erro, **encerrando a tarefa inteira**. Nos testes, o Google AI Studio devolveu 400 no meio de uma tarefa com ferramentas e a execução parou depois da primeira edição. Além disso, quando um provedor falha no meio do streaming, o texto parcial já exibido fica na conversa e o próximo provedor recomeça, gerando frases duplicadas.

**Por que importa:** o objetivo do projeto é continuar trabalhando quando um provedor falha. Um erro que só afeta um provedor (modelo aposentado, formato incompatível, contexto grande demais para ele) não pode derrubar o pedido enquanto houver outros provedores.

**O que precisa acontecer:**

1. **Classificar mais códigos em `classificarFalhaDeProvedor.ts`**, mantendo a função pequena (extrair uma função por grupo de status):
   - **404** (modelo inexistente ou removido): provedor vira `inoperante` com o motivo "modelo não encontrado: `<modelo>`", resultado de uso `erro`, e aviso ao usuário uma vez.
   - **400 e 422**: provedor entra em `em_espera` por um período curto e configurável (padrão 10 minutos), resultado `erro`. Se a mensagem do erro indicar contexto excedido ("context length", "too many tokens", "maximum context"), registrar o motivo `tokens_excedidos` e **não** colocar o provedor em espera, só pular nesta requisição.
   - **413**: tratar como `tokens_excedidos`.
   - **401/403** continuam sendo chave inválida; **429** continua sendo limite.
   - Erros de rede e timeout continuam temporários.
2. **Agregar as falhas do pedido.** O `PoolDeProvedores` guarda, durante um pedido, a lista `{provedorId, motivo, status}` das tentativas que falharam. Se todos falharem, `NenhumProvedorDisponivel` passa a levar essa lista, e a mensagem final mostra uma linha por provedor ("groq: limite, volta em 40s · google-ai-studio: HTTP 400 formato de ferramenta incompatível").
3. **Erros que realmente são do pedido** (corpo inválido gerado pelo próprio Hivecode, por exemplo JSON malformado em todos os provedores) devem aparecer como erro único, sem esperar o teto de tentativas: se **todos** os provedores tentados devolverem o mesmo status 400 com mensagem equivalente, tratar como erro do pedido e parar.
4. **Descartar texto parcial na troca de provedor.** Criar o evento `RespostaReiniciada` (domínio `EventoDoAgente`) emitido pelo pool antes de tentar o próximo provedor. O reducer da TUI remove o texto transmitido pela tentativa anterior. O `LoopDoAgente` já usa `aoReceberTrecho`; garantir que o texto acumulado na tentativa falha não entre no histórico.
5. **Teto de tentativas:** manter `LIMITE_MAXIMO_DE_TENTATIVAS`, contando também as falhas novas.
6. **Registro de uso:** cada falha grava `resultado` coerente (`erro`, `limite` ou `chave_invalida`) com o `statusHttp` quando houver.

**Arquivos envolvidos (prováveis):** `core/src/aplicacao/pool/classificarFalhaDeProvedor.ts`, `PoolDeProvedores.ts`, `core/src/dominio/erros/ErroDeComunicacaoComProvedor.ts`, `NenhumProvedorDisponivel.ts`, `dominio/eventos/EventoDoAgente.ts`, `tui/src/estado/EstadoDaInterface.ts`.

**Critérios de aceite:**
- Com o provedor 1 devolvendo 400 e o provedor 2 saudável, o pedido termina com a resposta do provedor 2.
- Com 404, o provedor 1 fica inoperante e `/provedores` mostra o motivo.
- Texto parcial de uma tentativa que falhou desaparece da tela.
- Se todos falharem, o erro lista cada provedor e o motivo.

**Testes:** casos de tabela em `PoolDeProvedores.test.ts` para 400, 404, 413, 422, contexto excedido, todos falhando com o mesmo 400, e streaming que falha na metade; teste do reducer com `RespostaReiniciada`.

**Depende de:** nenhum. **Bloqueia:** 62, 64, 65.

---

### Tópico 62 — Compatibilidade do Gemini: `thought_signature` e `suportaFerramentas`

**O que existe hoje:** nos testes, o Google AI Studio (modelo `gemini-3.5-flash-lite`) respondeu 400 com "Function call is missing a thought_signature in functionCall parts". Os modelos Gemini 3 exigem que a assinatura de raciocínio recebida junto da chamada de ferramenta seja devolvida nas rodadas seguintes. O adaptador OpenAI-compatível do Hivecode não guarda nem reenvia esse campo. O `hivecode doctor` aprova o provedor porque só testa um chat simples.

**Por que importa:** o Gemini tem a maior janela de contexto e uma cota gratuita útil, mas hoje só funciona se for o primeiro provedor de um pedido, e derruba qualquer tarefa com ferramentas que passe por ele.

**O que precisa acontecer:**

1. **Confirmar o formato na documentação oficial do Google** (compatibilidade com OpenAI, seção de "thought signatures"). A expectativa é que a assinatura chegue em `tool_calls[].extra_content.google.thought_signature` e precise voltar no mesmo lugar. Não implementar antes de confirmar o nome exato do campo e se vale para respostas em streaming.
2. **Domínio:** adicionar a `ChamadaDeFerramenta` um campo opcional e genérico `metadadosDoProvedor?: Readonly<Record<string, unknown>>` (não um campo específico do Google), para não acoplar o domínio a um provedor.
3. **Leitura:** em `ClienteOpenAiCompativel` e no `AcumuladorDeFluxoSse`, copiar `extra_content` de cada `tool_call` para `metadadosDoProvedor`, nos modos normal e streaming (a assinatura pode chegar em um fragmento separado; acumular por índice).
4. **Envio:** ao serializar mensagens do assistente com chamadas de ferramenta, reenviar `extra_content` **somente** para o provedor que o gerou. Ao trocar de provedor, remover `metadadosDoProvedor` das chamadas antigas (o histórico enviado a outro provedor não deve conter campos que ele não conhece). Para isso, guardar em cada mensagem de assistente o `provedorId` de origem.
5. **Persistência:** `RepositorioDeSessaoSqlite` precisa guardar `metadadosDoProvedor` e `provedorId` para que uma sessão retomada continue funcionando com o Gemini.
6. **Campo `suportaFerramentas`** em `ConfiguracaoDeProvedor` (zod, padrão `true`). O pool, ao receber um pedido com ferramentas, **pula** provedores com `suportaFerramentas: false`, registrando o motivo `sem_suporte_a_ferramentas`. Perguntas sem ferramenta continuam podendo usá-los.
7. **Solução imediata (antes do item 3 estar pronto):** no `providers.json` global, marcar o Gemini com `suportaFerramentas: false`. Remover a marcação só quando os testes do item 3 e 4 passarem.
8. Documentar na `DOCUMENTACAO_TECNICA` o que cada provedor exige (assinatura do Gemini, formato de ferramentas) em uma tabela de compatibilidade.

**Arquivos envolvidos (prováveis):** `core/src/dominio/conversa/ChamadaDeFerramenta.ts`, `Mensagem.ts`, `infra/provedores/openai/ClienteOpenAiCompativel.ts`, `AcumuladorDeFluxoSse.ts`, `infra/sessoes/RepositorioDeSessaoSqlite.ts`, `dominio/provedores/Configuracao.ts`, `aplicacao/pool/PoolDeProvedores.ts`, `cli/providers.json`.

**Critérios de aceite:**
- Uma tarefa com 5 chamadas de ferramenta completa usando o Gemini como único provedor.
- Uma tarefa que começa no Groq e continua no Gemini no meio não gera 400.
- Com `suportaFerramentas: false`, o Gemini nunca recebe pedidos com ferramentas.

**Testes:** servidor HTTP falso que devolve e exige `extra_content`; teste de ida e volta no streaming com assinatura em fragmento separado; teste de troca de provedor removendo os metadados; teste do pool pulando provedor sem suporte.

**Depende de:** 61.

---

### Tópico 63 — `doctor --ferramentas` e catálogo de provedores atualizável

**O que existe hoje:** `hivecode doctor` verifica chave, `providers.json` e uma conexão simples por provedor. Nos testes, os quatro provedores passaram no doctor, mas o Gemini quebrou na primeira conversa com ferramentas. Além disso, modelos do catálogo ficam desatualizados (um relatório indica 404 em `llama-3.3-70b-versatile` e `gemini-2.5-flash`), e o usuário corrige à mão.

**Por que importa:** o doctor precisa prever o que realmente vai acontecer, e o catálogo precisa acompanhar os provedores sem edição manual de JSON.

**O que precisa acontecer:**

1. **`hivecode doctor --ferramentas`** (arquivo `executarDoctor.ts` e um módulo novo `executarTesteDeFerramentas.ts`): para cada provedor ligado, executar uma conversa de duas rodadas com uma ferramenta de teste `eco` (argumento `texto`):
   - rodada 1: pedir "chame a ferramenta eco com o texto 'ok'";
   - verificar que veio uma chamada de ferramenta válida e que os argumentos passam pelo esquema;
   - rodada 2: devolver o resultado e verificar que o provedor responde com texto, **com o histórico da rodada 1 incluído** (é aí que o Gemini falhava);
   - medir a latência de cada rodada.
2. **Resultado gravado em arquivo separado**, `~/.config/hivecode/capacidades.json`, por provedor: `suportaFerramentas`, `suportaStreaming`, `latenciaMs`, `modeloTestado`, `testadoEm`, `erro`. O `providers.json` do usuário **não é alterado**. O pool lê as capacidades como sobreposição (tópico 62).
3. **`hivecode doctor --atualizar`:** consultar `GET {urlBase}/models` de cada provedor, confirmar se o `modelo` configurado existe e listar até 5 alternativas parecidas (para OpenRouter, preferir ids terminados em `:free`). Só mostra sugestões; aplicar exige `--aplicar`, e nesse caso grava no `providers.json` global criando um backup `providers.json.bak`.
4. **Saída em tabela** com `✓`/`✗` por verificação (chave, conexão, modelo existe, ferramentas, streaming), código de saída diferente de zero se algum provedor ligado falhar.
5. **Aviso de custo de cota:** antes de rodar, informar quantas requisições serão feitas (cerca de 3 por provedor) e permitir `--provedor groq` para testar um só.
6. **Sem vazamento:** a saída nunca imprime chaves nem corpo completo de erro; usar `ocultarSegredos`.

**Arquivos envolvidos (prováveis):** `executavel/src/comandos/executarDoctor.ts` (e testes), novo `executarTesteDeFerramentas.ts`, `core/src/infra/configuracao/arquivo/` para ler e gravar `capacidades.json`, `dominio/provedores/Configuracao.ts`.

**Critérios de aceite:**
- Com o Gemini sem suporte a ferramentas, o doctor marca `✗ ferramentas` e o pool deixa de usá-lo para tarefas com ferramentas.
- `--atualizar` aponta um modelo inexistente e sugere substituto sem alterar arquivos.
- O arquivo `providers.json` do usuário permanece intacto sem `--aplicar`.

**Testes:** servidor falso com três comportamentos (ok, sem ferramentas, 404 de modelo); teste do formato de `capacidades.json`; teste de que nenhuma saída contém a chave.

**Depende de:** 62.

---

### Tópico 64 — Pool com provedor fixo na sessão e estimativa de tokens

**O que existe hoje:** a cada requisição, o pool escolhe de novo o primeiro provedor disponível por prioridade. O histórico inteiro é reenviado a cada passo, e provedores gratuitos têm limites de tokens por minuto e por requisição baixos, então o Groq estoura cedo e o pool alterna entre provedores diferentes a cada passo (nos testes: `groq → mistral → openrouter → google-ai-studio` em uma única tarefa). Trocar de modelo no meio piora a qualidade e o formato das chamadas de ferramenta. O `openrouter/free` ainda sorteia um modelo diferente a cada chamada.

**Por que importa:** estabilidade e economia de cota. Trocar de provedor só quando necessário reduz erros e mantém o raciocínio do mesmo modelo durante uma tarefa.

**O que precisa acontecer:**

1. **Provedor fixo por sessão (sticky):** adicionar `preferenciaDeProvedorId?: string` ao `PedidoDeConversa`. A `SessaoAtiva` guarda o provedor que respondeu por último com sucesso e o envia como preferência. O pool tenta primeiro esse provedor e só segue a ordem normal se ele estiver indisponível. Quando o provedor preferido volta ao estado `disponivel`, **não** voltar sozinho ao de maior prioridade no meio da tarefa; voltar apenas no próximo pedido do usuário.
2. **`/modelo <provedor>`** define a preferência manualmente e a mantém até `/modelo auto`.
3. **Novos campos opcionais em `ConfiguracaoDeProvedor`:** `qualidade` (1 a 3, padrão 2), `limiteDeTokensPorRequisicao`, `limiteDeTokensPorMinuto`, `limiteDeContexto` (já existe). Para pedidos **com ferramentas**, ordenar por `qualidade` decrescente e depois por `prioridade`; para pedidos simples, só `prioridade`.
4. **Estimativa antes de enviar:** usar `estimarTokensDoHistorico` para estimar o pedido (mensagens + definições de ferramentas + margem de 10%). Pular o provedor se a estimativa passar do `limiteDeTokensPorRequisicao` ou do `limiteDeContexto`, registrando o motivo `tokens_excedidos` sem fazer a chamada.
5. **Janela deslizante por minuto:** contador por provedor com a porta `Relogio`, somando tokens estimados e reais (quando a resposta trouxer `usage`) dos últimos 60 segundos. Se a soma mais o pedido passar do limite por minuto, pular o provedor com o motivo `limite_por_minuto` e hora de retorno estimada.
6. **Compactação mais agressiva sob pressão:** se todos os provedores forem pulados por tamanho, acionar o `CompactadorDeHistorico` uma vez com o menor limite entre os provedores ligados e tentar de novo, avisando o usuário.
7. **OpenRouter:** documentar e preferir um id `:free` específico em vez do roteador `openrouter/free`; manter o roteador só como último recurso.
8. Atualizar `/provedores` para exibir qualidade, limites e uso da janela atual.

**Arquivos envolvidos (prováveis):** `core/src/dominio/conversa/Conversa.ts` (`PedidoDeConversa`), `aplicacao/pool/PoolDeProvedores.ts` e novos módulos pequenos (`ordenarEntradasParaPedido.ts`, `JanelaDeTokensPorMinuto.ts`), `aplicacao/agente/SessaoAtiva.ts`, `aplicacao/comandos/comandoModelo.ts`, `comandoProvedores.ts`, `dominio/provedores/Configuracao.ts`, `aplicacao/contexto/estimarTokensDoHistorico.ts`.

**Critérios de aceite:**
- Numa tarefa de 10 passos com provedores saudáveis, o provedor não muda.
- Um pedido grande demais para o Groq vai direto ao provedor com contexto suficiente, sem chamada falha.
- `/modelo mistral` fixa o provedor até `/modelo auto`.

**Testes:** pool com relógio falso e provedores falsos de limites diferentes; teste de ordenação com e sem ferramentas; teste da janela de 60 segundos; teste de que a preferência não volta sozinha no meio da tarefa.

**Depende de:** 61, 62.

---

### Tópico 65 — Provedor, modelo e motivo da troca nos eventos e na barra de status

**O que existe hoje:** a barra de status mostra sempre o mesmo modelo (`qwen/qwen3.8-27b`) mesmo com provedor `mistral`, `openrouter` ou `google-ai-studio`. O reducer só atualiza `modeloAtivo` a partir do resultado de comandos (`aplicarResultadoDeEnvio.ts`), enquanto o evento `ProvedorTrocado` só leva os ids dos provedores. A mensagem exibida é "Provedor alternado: groq → mistral", sem dizer por quê.

**Por que importa:** o usuário precisa saber qual modelo está respondendo e por que mudou, até para decidir se fixa um provedor.

**O que precisa acontecer:**

1. **Estender o evento `ProvedorTrocado`** em `EventoDoAgente.ts`: campos `de`, `para`, `modeloDe`, `modeloPara`, `motivo` (união: `limite`, `chave_invalida`, `erro_temporario`, `erro_do_provedor`, `modelo_inexistente`, `tokens_excedidos`, `sem_suporte_a_ferramentas`, `preferencia_do_usuario`) e `voltaEmSegundos?`.
2. **Novo evento `ProvedorEmUso`** `{ provedorId, modelo }`, emitido pelo pool quando uma requisição começa a ser enviada a um provedor. A TUI usa para atualizar a barra mesmo sem troca.
3. **Reducer da TUI** (`EstadoDaInterface.ts`): `ProvedorEmUso` e `ProvedorTrocado` atualizam `provedorAtivo` **e** `modeloAtivo`. Remover a dependência de `aplicarResultadoDeEnvio` para o modelo.
4. **Mensagem de troca útil**, formatada em um único lugar (`tratarEventoDoAgente`/`formatarEventoParaExibicao`): `groq → mistral · limite de tokens por minuto, volta em 12s`. Mensagens por motivo, em português, todas curtas.
5. **Barra de status:** `provedor · modelo · estado`, com truncamento por largura (`calcularLayoutDoTerminal`). Em modo compacto, mostrar só o provedor.
6. **Painel lateral (`Ctrl+B`):** cada provedor com estado, qualidade, hora de retorno quando em espera e o motivo.
7. **Log:** gravar a troca com motivo e status HTTP (sem segredos).

**Arquivos envolvidos (prováveis):** `core/src/dominio/eventos/EventoDoAgente.ts`, `tratarEventoDoAgente.ts`, `aplicacao/pool/PoolDeProvedores.ts`, `tui/src/estado/EstadoDaInterface.ts`, `aplicarResultadoDeEnvio.ts`, `componentes/BarraDeStatus.tsx`, `painel/formatarPainelLateral.ts`, `tui/src/index.ts`.

**Critérios de aceite:**
- Depois de qualquer troca, a barra mostra o provedor e o modelo corretos.
- Cada mensagem de troca informa o motivo e, quando existir, o tempo para voltar.

**Testes:** reducer com sequência de eventos; formatação de cada motivo; teste do componente `BarraDeStatus` em largura normal e compacta.

**Depende de:** 61, 64 (motivos). **Bloqueia:** 68.

---

### Tópico 66 — Chamadas repetidas, falhas seguidas e erros de ferramenta úteis

**O que existe hoje:** nos testes, o modelo chamou `listarArquivos` seis vezes seguidas e `lerArquivo` várias vezes com o mesmo resultado, e "listarArquivos falhou" quatro vezes em sequência, sempre com a mesma chamada. A tela só mostra "falhou", sem o motivo, e o modelo desistiu com "verifique se o diretório existe". O único limite é `LIMITE_DE_PASSOS = 20`.

**Por que importa:** cada repetição gasta cota gratuita e passos sem avançar. Um modelo fraco precisa de erros que o ajudem a se corrigir, e o usuário precisa ver o que está dando errado.

**O que precisa acontecer:**

1. **Registro de chamadas por pedido** (novo `RegistroDeChamadasRepetidas`, pequeno e testável): chave = nome da ferramenta + argumentos canonizados (ordem das chaves, espaços normalizados, caminho normalizado).
2. **Regra de repetição** em `executarChamadaDeFerramenta.ts`:
   - mesma chamada que **falhou** antes: não executar de novo; devolver `falha_esperada` com "Você já tentou isso e falhou com: `<motivo>`. Mude os argumentos ou use outra ferramenta.";
   - mesma chamada que **teve sucesso** e nada foi editado desde então: devolver o resultado anterior com o aviso "(mesmo resultado de antes, nada mudou)" sem reexecutar;
   - a partir de `LIMITE_DE_REPETICOES` (3) para a mesma chamada, encerrar o passo e pedir ao modelo que responda com o que já sabe.
3. **Falhas seguidas:** contador de falhas consecutivas de ferramenta; ao chegar a `LIMITE_DE_FALHAS_SEGUIDAS` (5), interromper o laço e mostrar ao usuário "O modelo não está conseguindo avançar (5 falhas seguidas). Detalhes: …", em vez de continuar até 20 passos.
4. **Erros que ajudam:**
   - arquivo ou pasta inexistente: sugerir até 5 caminhos parecidos, listando o diretório pai existente mais próximo ("`web/src` não existe; em `web/` há: `features/`, `layouts/`, `shared/`…");
   - `buscarArquivos` com padrão inválido: dizer qual parte do padrão é inválida e dar um exemplo correto;
   - `editarArquivo`: manter as mensagens atuais e acrescentar um trecho de contexto próximo quando houver 0 ocorrências (a linha mais parecida);
   - argumentos inválidos (zod): listar o campo e o tipo esperado.
5. **Motivo visível ao usuário:** o evento `FerramentaConcluida` ganha `motivo?: string` (curto, sem segredos, no máximo 160 caracteres) para falhas; a UI exibe `✗ listarArquivos: pasta "web/src" não existe`.
6. **Prompt de sistema:** orientar "se uma ferramenta falhou, não repita a mesma chamada; leia a mensagem de erro e ajuste" e "descubra a estrutura listando a raiz uma única vez".

**Arquivos envolvidos (prováveis):** `core/src/aplicacao/agente/executarChamadaDeFerramenta.ts`, `LoopDoAgente.ts`, novo `RegistroDeChamadasRepetidas.ts`, `infra/ferramentas/leitura/*`, `busca/*`, `escrita/FerramentaEditarArquivo.ts`, `dominio/eventos/EventoDoAgente.ts`, `aplicacao/contexto/montarPromptDeSistema.ts`.

**Critérios de aceite:**
- Um modelo que repete `listarArquivos` com os mesmos argumentos recebe a mensagem de repetição na segunda vez e não gasta nova execução.
- Cinco falhas seguidas encerram o laço com explicação.
- O usuário vê o motivo de cada falha na linha da ferramenta.

**Testes:** loop com cliente falso que repete chamadas; teste de cada mensagem de erro com sugestões; teste do limite de falhas seguidas; teste de canonização dos argumentos.

**Depende de:** 65 (evento).

---

### Tópico 67 — Verificação automática depois de editar e dependências inexistentes

**O que existe hoje:** nos testes, o modelo editou `Home.tsx` adicionando `import { AnimatePresence } from 'framer-motion'`, pacote que o HiveCode **não tem instalado** (é módulo opt-in), e deixou o import sem uso. Nenhum comando de verificação rodou e o modelo anunciou que ia "reescrever" o arquivo sem verificar o resultado. O prompt de sistema não exige conferência.

**Por que importa:** é a diferença entre um agente que gera código que quebra o build e um que entrega código verificado. Também evita que modelos fracos declarem sucesso sem prova.

**O que precisa acontecer:**

1. **Configuração por projeto:** arquivo `hivecode.json` na raiz do projeto trabalhado, validado por zod:
   ```json
   { "verificacao": { "comandos": ["make lint-all"], "quando": "apos_editar", "tempoLimiteMs": 180000, "rodadasDeCorrecao": 2 } }
   ```
   Sem o arquivo, a verificação é desligada (nenhum comando é presumido). Documentar exemplos para projetos Node, PHP e Bun.
2. **Quando verificar:** quando o modelo encerrar o turno (resposta sem chamadas) **e** houver edições desde a última verificação, o loop executa os comandos configurados via `ExecutorDeComandos`, usando uma regra de permissão que os libera (listados explicitamente no `hivecode.json` contam como permitidos pelo usuário ao aprovar a configuração na primeira vez).
3. **Se a verificação falhar:** devolver ao modelo uma mensagem de sistema com a saída truncada ("A verificação falhou. Corrija e responda de novo.") e continuar, no máximo `rodadasDeCorrecao` vezes. Depois disso, parar e mostrar ao usuário o resultado e quais arquivos foram alterados.
4. **UI:** a linha de atividade mostra "Verificando…" e o resultado vira um item de uma linha (`✓ verificação passou` ou `✗ verificação falhou · 3 erros`), expansível.
5. **Detector de dependência inexistente** (`detectarDependenciaAusente.ts`): depois de cada edição em arquivos `.ts/.tsx/.js/.jsx`, extrair módulos importados que não sejam relativos, alias (`@/`) ou builtin do Node, e comparar com `dependencies`/`devDependencies` do `package.json` mais próximo (e `composer.json` para `use` de PHP, em uma segunda etapa). Se faltar, **avisar o modelo na resposta da ferramenta de edição**: "O pacote `framer-motion` não está no package.json. Não o use ou peça ao usuário para instalá-lo."
6. **Detector de import sem uso:** não implementar do zero; confiar no comando de verificação do projeto.
7. **Prompt de sistema:** acrescentar regras curtas: (a) não adicionar dependências novas sem pedir; (b) conferir `package.json` antes de importar; (c) não declarar concluído sem verificação quando houver comando configurado; (d) em reescritas grandes, usar `escreverArquivo` em vez de várias edições pequenas.
8. **Resumo final por turno** (`ResumoDeEdicoes`): arquivos alterados, linhas adicionadas e removidas, e resultado da verificação.

**Arquivos envolvidos (prováveis):** `core/src/aplicacao/agente/LoopDoAgente.ts` (extrair um `VerificadorDeProjeto` em módulo próprio), novo `aplicacao/verificacao/`, `infra/configuracao/arquivo/` (leitor do `hivecode.json`), `aplicacao/contexto/montarPromptDeSistema.ts`, `infra/ferramentas/escrita/FerramentaEditarArquivo.ts`, `tui/src/componentes/ResumoDeEdicoes.tsx`.

**Critérios de aceite:**
- Com `verificacao` configurada, um erro de lint provocado pelo modelo é devolvido a ele e corrigido em até 2 rodadas.
- Importar um pacote ausente do `package.json` gera o aviso na mesma resposta da edição.
- Sem `hivecode.json`, nenhum comando de verificação roda.

**Testes:** loop com cliente falso que introduz erro e depois corrige; executor de comandos falso que falha e passa; teste do detector com `package.json` em diretório temporário; teste do esquema do `hivecode.json`.

**Depende de:** 66.

---

### Tópico 68 — Linha de atividade única e grupos recolhidos de ferramentas

**O que existe hoje:** cada `FerramentaIniciada` e `FerramentaConcluida` vira uma linha permanente na conversa ("Ferramenta · Executando lerArquivo…", "lerArquivo concluída"), formatada em `tui/src/index.ts`. Em uma tarefa de 15 passos a tela se enche de linhas repetidas e a resposta real se perde.

**Por que importa:** é a principal reclamação de usabilidade. Ferramentas de referência mostram uma linha viva que se atualiza e um resumo discreto do que foi feito.

**O que precisa acontecer:**

1. **Estado novo no reducer** (`EstadoDaInterface.ts`, dividido em módulos para respeitar o limite de 200 linhas):
   - `atividade?: { rotulo, alvo?, iniciadaEmMs }`, **efêmera**, substituída a cada ferramenta e removida ao terminar o passo;
   - `grupos: GrupoDePasso[]`, cada um com `id`, contadores por categoria (`lidos`, `listados`, `buscas`, `editados`, `comandos`, `falhas`) e `itens` detalhados (ferramenta, alvo, duração, sucesso, motivo).
2. **Mapa de ferramentas para categorias e verbos** em um único arquivo (`categoriasDeFerramentas.ts`): `lerArquivo` → "Lendo", `listarArquivos` → "Listando", `buscarTexto`/`buscarArquivos` → "Buscando", `editarArquivo`/`escreverArquivo` → "Editando", `executarComando` → "Executando comando".
3. **Renderização** (`AreaDeConversa.tsx` e componentes novos `LinhaDeAtividade.tsx`, `GrupoRecolhido.tsx`):
   - a **linha de atividade** aparece fixa logo acima da entrada, com spinner (tópico 72) e o texto `Lendo web/features/home/Home.tsx · 4s`;
   - ao terminar um passo, o grupo vira **uma linha recolhida**: `▸ Leu 3 arquivos · listou 2 pastas · 1 busca` (omitir categorias zeradas);
   - `Ctrl+O` alterna entre recolhido e expandido para o grupo mais recente; `Ctrl+Shift+O` (ou `/detalhes`) expande todos.
4. **O que continua visível como bloco:** respostas do modelo, edições com diff e resumo, pedidos de aprovação, erros e a verificação (tópico 67). Falha de ferramenta vira um item de uma linha em destaque com o motivo (tópico 66), mesmo recolhido.
5. **Configuração** `modoDeFerramentas: "resumido" | "completo"` (padrão `resumido`) em `~/.config/hivecode/config.json`; no modo `completo`, comportamento atual com formatação mais limpa.
6. **Texto intermediário do modelo** (frases como "Vou ler o arquivo…" que ele escreve antes de chamar uma ferramenta): mostrar na linha de atividade, não como mensagem permanente; só o texto do passo final entra na conversa. Isso elimina as frases repetidas vistas nas capturas.
7. **Compatibilidade com abas:** estado por aba, como o restante.

**Arquivos envolvidos (prováveis):** `tui/src/estado/EstadoDaInterface.ts` (+ novos `reduzirAtividade.ts`), `tui/src/index.ts` (`formatarEventoParaExibicao`), `tui/src/componentes/AreaDeConversa.tsx`, novos `LinhaDeAtividade.tsx`, `GrupoRecolhido.tsx`, `tui/src/atalhos/MapaDeAtalhos.ts`, `core/src/aplicacao/comandos/` (novo `comandoDetalhes.ts`).

**Critérios de aceite:**
- Uma tarefa com 12 ferramentas deixa na conversa no máximo um item recolhido por passo, e nenhuma linha "Executando…".
- A linha de atividade some quando a resposta final aparece.
- `Ctrl+O` mostra a lista completa do passo.

**Testes:** reducer com sequências de eventos (início, fim, falha, vários passos); testes de renderização do grupo recolhido e expandido; teste de que o texto intermediário não entra na conversa.

**Depende de:** 65, 66. **Bloqueia:** 72.

---

### Tópico 69 — Ctrl+C seguro e salvamento contínuo da sessão

**O que existe hoje:** `MapaDeAtalhos` liga a ação `encerrar` a `ctrl+c`, então um único Ctrl+C fecha o programa na hora. Nos testes, o usuário tentou copiar texto e o Hivecode saiu; depois não conseguiu retomar a conversa. Não ficou claro se a sessão é salva antes de encerrar.

**Por que importa:** perder uma conversa por um atalho que todo mundo usa para copiar é a pior falha de experiência do terminal.

**O que precisa acontecer:**

1. **Nova ação `interromperOuSair`** vinculada a `ctrl+c`, substituindo `encerrar` nesse atalho (a ação `encerrar` continua existindo e vai para `ctrl+d`). Máquina de estados em módulo puro `decidirAcaoDoCtrlC.ts`, avaliada nesta ordem:
   1. há **texto selecionado** → copiar e limpar a seleção (tópico 70);
   2. há **resposta em andamento** → interromper (mesmo efeito do `Esc`);
   3. a **entrada** tem texto → limpar a entrada;
   4. entrada vazia e saída **não armada** → armar a saída por 2 segundos e mostrar "Pressione Ctrl+C de novo para sair" na barra de status;
   5. entrada vazia e saída **armada** → sair.
2. **`Ctrl+D`** com entrada vazia sai direto (convenção de terminal).
3. **Estado `saidaArmadaAte`** no reducer com o tempo vindo do `Relogio` injetado (testes sem espera real).
4. **Tratamento de sinais** em `executarModoTui.ts`: `SIGINT`, `SIGTERM` e `SIGHUP` chamam um único `encerrarComSeguranca()` que (a) interrompe o loop em andamento, (b) salva a sessão, (c) restaura o terminal (sair do modo de mouse, mostrar o cursor, sair da tela alternativa), (d) imprime "Para retomar: hivecode --retomar <id>" (tópico 71) e (e) sai com código 130 para SIGINT. Capturar também `uncaughtException` e `unhandledRejection` para restaurar o terminal antes de morrer.
5. **Salvamento contínuo:** `SessaoAtiva` salva no `RepositorioDeSessao` **a cada mensagem** (usuário, assistente e resultado de ferramenta), não apenas ao final. Gravação assíncrona em fila para não travar a tela, com tratamento de falha (loga e avisa uma vez).
6. **Esc durante resposta** passa a ser descrito na ajuda e mostrado na linha de atividade ("Esc interrompe").
7. **Atualizar `/ajuda` e `F1`** com a nova semântica.

**Arquivos envolvidos (prováveis):** `tui/src/atalhos/MapaDeAtalhos.ts`, `teclado/tratarTeclaDaTui.ts`, `useControleDaTui.ts`, novo `teclado/decidirAcaoDoCtrlC.ts`, `tui/src/estado/EstadoDaInterface.ts`, `executavel/src/comandos/executarModoTui.ts`, `core/src/aplicacao/agente/SessaoAtiva.ts`, `TelaDeAjuda.tsx`.

**Critérios de aceite:**
- Ctrl+C com seleção copia e não sai; com resposta em andamento interrompe e não sai; com entrada vazia exige dois toques.
- Fechar o terminal ou enviar SIGTERM salva a sessão e restaura o terminal.
- Uma conversa de 10 mensagens interrompida à força pode ser retomada com as 10.

**Testes:** testes da função pura `decidirAcaoDoCtrlC` com tabela de estados e relógio falso; teste de `SessaoAtiva` salvando por mensagem com repositório falso; teste do encerramento seguro chamando salvar e restaurar na ordem certa.

**Depende de:** 70 (copiar), 71 (mensagem de retomada), mas pode ser entregue em duas etapas.

---

### Tópico 70 — Seleção com mouse e cópia automática

**O que existe hoje:** não há tratamento de mouse, seleção nem área de transferência na TUI (a busca no código só encontra a entrada de texto). Como a TUI controla o terminal, a seleção nativa do terminal pode ficar prejudicada. O usuário quer o comportamento do Claude Code: selecionar com o mouse já copia.

**Por que importa:** copiar respostas, comandos e código é uso constante.

**O que precisa acontecer:**

1. **Spike de uma hora, antes de implementar:** ler a documentação e o código do OpenTUI para saber se ele já oferece eventos de mouse, seleção de texto e cópia por OSC 52. Se sim, usar; se não, implementar os itens abaixo. Registrar a conclusão em `documentation/cli_hivecode/`.
2. **Modelo de seleção** (`tui/src/selecao/`):
   - `EstadoDeSelecao { inicio, fim }` em coordenadas de linha e coluna da conversa;
   - cada linha renderizada registra seu texto "plano" (sem marcação de cor) em um `MapaDeLinhas`, para extrair o que o usuário vê;
   - `extrairTextoSelecionado(mapa, selecao)` puro e testável (linhas parciais no início e no fim, junção com quebras de linha, remoção de espaços finais).
3. **Interação:** ativar o rastreamento de mouse; arrastar seleciona e destaca (cor de fundo do tema); ao soltar o botão, copiar automaticamente (configurável: `copiarAoSelecionar`, padrão ligado); duplo clique seleciona palavra, triplo seleciona linha; clique fora limpa; rolagem com a roda do mouse na conversa.
4. **Porta `AreaDeTransferencia`** (em `tui/src/areaDeTransferencia/`, já que é entrada e saída do terminal): implementações escolhidas em ordem por detecção do ambiente:
   - **OSC 52** (`ESC ] 52 ; c ; <base64> BEL`): padrão quando o terminal suporta (VS Code, iTerm2, Kitty, WezTerm, Windows Terminal, Alacritty) e **obrigatório em SSH**; dentro de `tmux`, envolver com a passagem do tmux; limitar o tamanho (cerca de 100 KB) e avisar se passar;
   - **comandos nativos** como alternativa: `wl-copy`, `xclip -selection clipboard`, `xsel -b`, `pbcopy`, `clip.exe` (cobre WSL e Windows).
5. **Feedback:** aviso "Copiado ✓ (N caracteres)" por 1,5 s na barra de status; se falhar, "Não foi possível copiar: <motivo>".
6. **Atalhos e comandos:** `Ctrl+C` com seleção copia (tópico 69), `Ctrl+Shift+C` também; `/copiar [n]` copia as últimas `n` respostas do assistente **em markdown original** (não o texto renderizado); blocos de código ganham botão `[copiar]` clicável.
7. **Alternativa para a seleção nativa:** documentar `Shift+arrastar` (ou a tecla equivalente do terminal) para quem prefere o comportamento do terminal, e uma opção `mouse: false` para desligar tudo.
8. **Painel lateral e entrada** também selecionáveis; a seleção não deve capturar bordas ou o rótulo `[VOCÊ]`.

**Arquivos envolvidos (prováveis):** novos `tui/src/selecao/*`, `tui/src/areaDeTransferencia/*`, `componentes/AreaDeConversa.tsx`, `BlocoDeCodigo.tsx`, `tui/src/estado/EstadoDaInterface.ts`, `core/src/aplicacao/comandos/` (novo `comandoCopiar.ts`), `executavel/src/comandos/executarModoTui.ts`.

**Critérios de aceite:**
- Arrastar sobre uma resposta e soltar coloca o texto exato na área de transferência no terminal do VS Code e no Windows Terminal.
- Dentro de `tmux` e por SSH a cópia funciona com OSC 52.
- `/copiar` entrega o markdown da última resposta.

**Testes:** `extrairTextoSelecionado` com seleção em uma linha, várias linhas e linhas com acentos e emojis; codificação OSC 52 (conteúdo base64 e limite de tamanho); seleção da implementação por variáveis de ambiente simuladas; fallbacks com executor de comandos falso.

**Depende de:** nenhum (mas alimenta o 69).

---

### Tópico 71 — Retomar e gerenciar conversas

**O que existe hoje:** as sessões são guardadas em SQLite e há o comando `/sessoes` dentro da TUI, mas **não existe nenhum argumento de linha de comando** para retomar uma conversa (`--continuar`, `--retomar` ou `hivecode sessoes` não existem em `executarComandoCli.ts`). Depois que o programa fecha, o usuário não encontra como voltar. Também não há forma de buscar, renomear, apagar ou exportar.

**Por que importa:** um agente de código vive de conversas longas; sem histórico utilizável, cada fechamento recomeça do zero.

**O que precisa acontecer:**

1. **Linha de comando** (`executarComandoCli.ts`, com um módulo por comando para respeitar os limites):
   - `hivecode --continuar` (ou `-c`): abre a sessão mais recente **do diretório atual**;
   - `hivecode --retomar <id>` (ou `-r`): abre uma sessão específica (aceitar prefixo único do id);
   - `hivecode sessoes [--todas] [--json]`: lista id curto, título, diretório, data, quantidade de mensagens e tokens;
   - `hivecode sessoes apagar <id>` e `hivecode sessoes exportar <id> [arquivo.md]`.
2. **Ao abrir sem argumentos** em um diretório com sessão nos últimos 7 dias: perguntar "Continuar a última conversa? (S/n)" antes de abrir a TUI (desligável em `config.json`).
3. **Ao sair**, imprimir `Para retomar: hivecode --retomar a1b2c3` (e `hivecode -c`).
4. **Esquema do SQLite** (`RepositorioDeSessaoSqlite.ts`): colunas `diretorio` (caminho real normalizado), `titulo`, `criadaEm`, `atualizadaEm`, `provedorFixo`, `modeloFixo`, `totalDeTokens`, e `PRAGMA user_version` com migrações numeradas e testadas (nunca perder dados existentes).
5. **Dentro da TUI:**
   - `Ctrl+R` abre um seletor com **busca incremental** por título e conteúdo, filtro por diretório e prévia da última mensagem;
   - `/sessoes` usa o mesmo seletor; `/renomear <titulo>`, `/apagar` (com confirmação) e `/exportar [arquivo.md]` (markdown legível com as mensagens e as edições);
   - título automático (`gerarTituloDeSessao.ts` já existe) atualizado após a primeira resposta, editável.
6. **Retomada fiel:** reconstruir o histórico enviado ao modelo (aplicando a compactação) e **redesenhar a conversa** na tela com mensagens antigas, incluindo os blocos de edição já resumidos. Restaurar `provedorFixo` se ainda disponível e os `metadadosDoProvedor` (tópico 62).
7. **Aviso de diretório diferente:** ao retomar uma sessão criada em outra pasta, avisar e perguntar se continua assim mesmo.
8. **Salvamento por mensagem** compartilhado com o tópico 69.

**Arquivos envolvidos (prováveis):** `executavel/src/comandos/executarComandoCli.ts` (+ novos `executarComandoSessoes.ts`, `executarRetomada.ts`), `core/src/infra/sessoes/RepositorioDeSessaoSqlite.ts`, `core/src/portas/agente/RepositorioDeSessao.ts`, `core/src/dominio/conversa/Sessao.ts`, `tui/src/componentes/` (novo `SeletorDeSessoes.tsx`), `core/src/aplicacao/comandos/comandoSessoes.ts` e novos `comandoRenomear.ts`, `comandoApagar.ts`, `comandoExportar.ts`.

**Critérios de aceite:**
- Fechar com Ctrl+C e rodar `hivecode -c` reabre a mesma conversa com todas as mensagens.
- `hivecode sessoes` lista corretamente e `--json` é válido.
- Um banco criado pela versão anterior abre sem perda de dados após a migração.

**Testes:** repositório em SQLite temporário (migração da versão antiga, listagem por diretório, busca, exclusão, exportação); testes do analisador de argumentos; teste do seletor com lista falsa.

**Depende de:** 69 (salvamento), 62 (metadados).

---

### Tópico 72 — Animações e indicadores de progresso

**O que existe hoje:** a TUI mostra "Aguardando resposta…" e "Pensando…" como texto estático, com um símbolo `◌` fixo. Não há spinner, contador de tempo nem indicação de progresso, e a tela parece parada durante respostas longas.

**Por que importa:** feedback visual constante dá sensação de velocidade e deixa claro que o programa está trabalhando.

**O que precisa acontecer:**

1. **Relógio de animação único** (`useQuadroDeAnimacao.ts`): um só temporizador compartilhado que emite o número do quadro a ~12 quadros por segundo, ativo **apenas quando há algo animado na tela**. Os componentes animados são isolados e memoizados para que **só eles** se redesenhem, nunca a conversa inteira.
2. **Componentes** (`tui/src/animacao/`):
   - `Spinner` com conjuntos de quadros: pontos em braille (`⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏`), orbitando (`◐◓◑◒`) e linha (`|/-\` como alternativa ASCII);
   - `TextoComBrilho`: um destaque que percorre as letras de "Pensando…";
   - `VerboRotativo`: lista de verbos por estado (Pensando, Analisando, Lendo, Planejando, Escrevendo) que muda a cada poucos segundos, sem repetir em sequência;
   - `ContadorDeAtividade`: `12s · ↓ 1,4k tokens`, com tokens estimados durante o streaming e reais ao final;
   - `BarraDePasso`: `passo 3/20` com barra fina quando o limite de passos é conhecido;
   - `Entrada animada` de painéis e diálogos em 2–3 quadros (opcional).
3. **Uso:** o spinner e o verbo ficam na linha de atividade (tópico 68) e na barra de status enquanto o estado for "respondendo"; o contador aparece depois de 3 segundos.
4. **Desligar e reduzir:** configuração `animacoes: "completas" | "reduzidas" | "nenhuma"`; a variável `HIVECODE_SEM_ANIMACAO=1` e `NO_COLOR` forçam `nenhuma`; modo `reduzidas` usa 4 quadros por segundo; terminal sem Unicode (via `detectarTerminal.ts`) usa quadros ASCII.
5. **Orçamento de desempenho:** documentar e medir (manualmente, em um terminal comum) que animar a 12 quadros por segundo consome menos de 5% de CPU em repouso; se passar, reduzir os quadros por segundo automaticamente.
6. **Acessibilidade:** o texto de estado sempre existe (o spinner é só decoração); leitores de tela recebem a mensagem sem os quadros.

**Arquivos envolvidos (prováveis):** novo diretório `tui/src/animacao/`, `tui/src/temas/iconesDoTerminal.ts`, `temas/detectarTerminal.ts`, `componentes/BarraDeStatus.tsx`, `LinhaDeAtividade.tsx` (tópico 68), `tui/src/estado/EstadoDaInterface.ts`.

**Critérios de aceite:**
- Durante uma resposta, o spinner gira e o tempo corre sem piscar a tela.
- Com `HIVECODE_SEM_ANIMACAO=1`, nada anima e as informações continuam visíveis.
- Em terminal sem Unicode, os quadros ASCII aparecem.

**Testes:** funções puras de quadro (índice, brilho por posição, escolha de verbo sem repetição); teste de que o modo `nenhuma` renderiza estático; teste dos quadros ASCII; teste de que componentes não animados não mudam com o relógio.

**Depende de:** 68.

---

### Tópico 73 — Tema futurista e layout quadrado

**O que existe hoje:** o tema principal é o "honey" (laranja e âmbar), com caixas arredondadas e etiquetas de texto simples, definido em `paletaHoney.ts` e `TemaDoHivecode.ts`. O usuário não gostou da cor nem do estilo e quer algo mais futurista e quadrado.

**Por que importa:** a identidade visual é parte do produto. Tema e layout precisam estar centralizados para poder trocar sem tocar nos componentes.

**O que precisa acontecer:**

1. **Estender `TemaDoHivecode`** com: `formaDasBordas` (`reta` | `arredondada`), `estiloDeRotulo` (`colchetes` | `simples`), `caracteresDeBorda` (conjunto reto `┌ ─ ┐ │ └ ┘ ├ ┤`, conjunto ASCII `+ - |`), `destaqueLateral` (`▌`) e `separador` (`━`). Nenhum componente usa caractere de borda ou cor diretamente, apenas o tema.
2. **Três paletas novas** em arquivos próprios (fundo quase preto `#0A0E14`):
   - **Neon Grid** (padrão): ciano `#00E5FF` como destaque, magenta `#FF2BD6` para ações e aprovações, verde `#39FF9A` para sucesso, vermelho `#FF4D6D` para erro, cinza azulado para texto secundário;
   - **Terminal Verde:** verde `#39FF14` e variações escuras como única família;
   - **Gelo:** azul-gelo `#8EC9FF`, branco e cinzas, sóbrio.
   - O **Honey** permanece como tema opcional. Cada tema tem variante clara.
3. **Troca de tema:** `/tema neon|verde|gelo|honey|claro|escuro` e `Ctrl+T` alternando entre claro e escuro do tema atual; a escolha é gravada em `~/.config/hivecode/config.json` e restaurada na próxima execução.
4. **Layout quadrado**, componente por componente:
   - **Cabeçalho (`CabecalhoTui`)** como barra de painel: `┌─ HIVECODE ─ v0.1.0 ───────────── ◈ GROQ · qwen3.8-27b ─┐`;
   - **Mensagens:** faixa lateral `▌` na cor do papel e rótulos `[VOCÊ]`, `[HIVE]`, `[SISTEMA]`, `[ERRO]`, sem fundo preenchido em bloco; remover o chip laranja do topo (ver tópico 71 para o título da sessão);
   - **Entrada (`EntradaFixa`)** com moldura reta, rótulo `INPUT` na borda e dica de atalho embutida;
   - **Barra de status** estilo HUD: `● ONLINE │ POOL 3/4 │ TOKENS 12,4k │ DIFF:UNI │ Ctrl+K comandos`;
   - **Abas** segmentadas: `[01 principal] [02 testes]`, aba ativa invertida;
   - **Diálogo de aprovação** e **paleta de comandos** com moldura dupla ou reta e título;
   - **Painel lateral** com seções separadas por `━` e títulos em maiúsculas.
5. **Acessibilidade e compatibilidade:** garantir contraste mínimo de 4,5:1 entre texto e fundo em todas as paletas, com um **teste automatizado** que calcula a razão de contraste a partir dos valores hexadecimais; ícones com alternativa ASCII quando não houver Unicode.
6. **Registro visual:** salvar capturas de cada tema em `documentation/cli_hivecode/temas/` para revisão e para o guia em `/web`.

**Arquivos envolvidos (prováveis):** `tui/src/temas/TemaDoHivecode.ts`, `paletaHoney.ts`, novos `paletaNeonGrid.ts`, `paletaTerminalVerde.ts`, `paletaGelo.ts`, `obterTema.ts`, `iconesDoTerminal.ts`, todos os componentes de `tui/src/componentes/`, `core/src/aplicacao/comandos/comandoTema.ts`.

**Critérios de aceite:**
- O tema Neon Grid é o padrão e nenhum elemento laranja aparece fora do tema Honey.
- Todas as bordas são retas nos temas novos e vêm de `caracteresDeBorda`.
- O teste de contraste passa para todas as paletas.
- O tema escolhido persiste entre execuções.

**Testes:** teste de contraste por paleta; teste de que `obterTema` devolve o conjunto de bordas certo (Unicode e ASCII); testes de renderização do cabeçalho, rótulos e barra de status; teste de persistência da escolha.

**Depende de:** 72 (para os indicadores animados usarem o tema).

---

### Tópico 74 — Markdown: cabeçalhos, inline em tabelas e streaming parcial

**O que existe hoje:** nas capturas, `#### Visão Geral` aparece com os `####` visíveis e `**Backend**` aparece com asteriscos dentro de células de tabela. O analisador (`tui/src/markdown/analisarMarkdown.ts`, `analisarInlineMarkdown.ts`, `formatarTabelaMarkdown.ts`) cobre parte do markdown, mas não todo o que modelos costumam gerar.

**Por que importa:** as respostas do modelo são a parte mais lida da tela; formatação quebrada parece defeito.

**O que precisa acontecer:**

1. **Cabeçalhos de nível 1 a 6**, com hierarquia visual por cor, negrito e sublinhado no nível 1 e 2 (usando o tema do tópico 73).
2. **Inline dentro de tabelas:** reaproveitar `analisarInlineMarkdown` para o conteúdo de cada célula (negrito, itálico, `código`, links). O cálculo de largura das colunas deve usar o **texto visível** (sem os marcadores), e células muito longas devem quebrar linha dentro da coluna.
3. **Elementos adicionais:** citações (`>`), linhas horizontais, listas numeradas e com marcadores aninhadas (até 4 níveis), listas de tarefas (`- [ ]`, `- [x]`), links `[texto](url)` exibindo o texto sublinhado e a URL em cor apagada, e escape de caracteres (`\*`).
4. **Blocos de código:** manter o destaque; mostrar o idioma e a contagem de linhas no cabeçalho (já existe "texto · 24 linhas"); botão `[copiar]` (tópico 70); quebra opcional de linhas longas; blocos com mais de 40 linhas recolhidos com `… N linhas` e expansão por clique ou tecla.
5. **Streaming parcial:** o analisador deve lidar com markdown incompleto sem quebrar o layout (bloco de código ainda não fechado, tabela sem linha final, negrito aberto). Regra: renderizar o que já está completo e mostrar o trecho aberto como texto simples, sem flicker ao chegar o próximo pedaço.
6. **Robustez:** nenhum texto da resposta pode lançar exceção no analisador; em caso de erro inesperado, exibir o texto cru.

**Arquivos envolvidos (prováveis):** `tui/src/markdown/analisarMarkdown.ts`, `analisarInlineMarkdown.ts`, `formatarTabelaMarkdown.ts`, `destacarCodigo.ts`, `tui/src/componentes/ConteudoMarkdown.tsx`, `TabelaMarkdown.tsx`, `BlocoDeCodigo.tsx`.

**Critérios de aceite:**
- O texto das capturas (`#### Visão Geral` e a tabela com `**Backend**`) renderiza sem marcadores.
- Respostas interrompidas no meio de um bloco de código ou tabela não distorcem a tela.

**Testes:** fixtures com o markdown exato das capturas; tabela com negrito, código e células longas; listas aninhadas; links; entradas parciais (fence aberto, tabela incompleta); teste de que entradas aleatórias não lançam exceção.

**Depende de:** 73 (cores do tema), 70 (botão copiar), mas o núcleo do analisador pode ser feito antes.

---

### Tópico 75 — Diff por trechos com contexto

**O que existe hoje:** o visualizador de diff mostra o arquivo desde a primeira linha, mesmo quando a alteração é de uma linha só (captura: `Home.tsx` com `+1 -0`, mostrando as linhas 1 a 715 em sequência). O usuário não consegue ver rapidamente o que mudou e fica difícil perceber uma edição trivial ou errada.

**Por que importa:** a confiança no agente depende de ver exatamente o que ele alterou.

**O que precisa acontecer:**

1. **Cálculo de trechos (hunks)** em `diff/calcularLinhasDeDiff.ts` e `gerarDiffDeArquivo.ts`: agrupar alterações com **3 linhas de contexto** antes e depois; mesclar trechos que se tocam; guardar para cada trecho os números de linha antigo e novo.
2. **Recolher o igual:** blocos longos sem mudança viram `⋯ 412 linhas sem alteração`, com tecla (`Enter`) ou clique para expandir aquele bloco; opção de expandir tudo (`Ctrl+D` já alterna modo; usar `Ctrl+E` para expandir todos).
3. **Cabeçalho do arquivo:** `web/features/home/Home.tsx   +1 −0   (editado)` com contagem correta de adições e remoções, e indicação de arquivo novo (`criado`) ou removido.
4. **Arquivo criado:** mostrar as primeiras 40 linhas e `⋯ N linhas` com expansão.
5. **Modos:** unificado (padrão) e lado a lado (quando a largura for de pelo menos 120 colunas), com números de linha dos dois lados e destaque de sintaxe preservado.
6. **Destaque dentro da linha:** quando uma linha mudou parcialmente, destacar os trechos alterados (diferença por palavras) além da cor da linha.
7. **Resumo por turno** (`ResumoDeEdicoes.tsx`): lista de arquivos alterados com `+N −M` e um total no final; seleção de um arquivo abre o diff.
8. **Desempenho:** arquivos com milhares de linhas não podem travar a tela: calcular o diff em dois níveis (primeiro por linhas, depois por palavras só nos trechos), e **paginar** a renderização.
9. **Segurança:** o diff nunca mostra conteúdo de arquivos `.env` (já bloqueados para edição) nem segredos conhecidos (`ocultarSegredos`).

**Arquivos envolvidos (prováveis):** `tui/src/diff/gerarDiffDeArquivo.ts`, `calcularLinhasDeDiff.ts`, `criarEstiloDeSintaxeDoTema.ts`, `tui/src/componentes/VisualizadorDeDiff.tsx`, `ResumoDeEdicoes.tsx`.

**Critérios de aceite:**
- Uma alteração de uma linha em um arquivo de 700 linhas mostra um trecho de 7 linhas (3 antes, a mudada, 3 depois) e uma linha recolhida para o resto.
- O cabeçalho mostra `+1 −0` e as contagens batem com a diferença real.
- Expandir um bloco recolhido funciona por teclado e por clique.

**Testes:** fixture com arquivo de 700 linhas e uma alteração; duas alterações próximas (mescladas) e distantes (separadas); arquivo criado; remoção total; teste de contagem de adições e remoções; teste de desempenho simples (arquivo grande em tempo razoável).

**Depende de:** 73 (tema), 70 (copiar).

---

### Tópico 76 — Ambiente filtrado nos comandos e proteção de segredos

**O que existe hoje:** `ExecutorDeComandosLocal` chama `spawn` sem definir `env`, então o comando executado herda **todas as variáveis de ambiente** do Hivecode, inclusive as chaves de API. A ocultação (`ocultarSegredos`) cobre os valores conhecidos na saída, mas pode ser contornada, por exemplo com `echo $GROQ_API_KEY | base64`. O binário compilado do Bun também pode carregar um `.env` do diretório atual automaticamente.

**Por que importa:** o modelo (que pode estar errado ou ser induzido por conteúdo de arquivos) executa comandos na máquina do usuário; ele nunca deveria enxergar as chaves.

**O que precisa acontecer:**

1. **Ambiente seguro para comandos** (`construirAmbienteSeguro.ts`, puro): partir de `process.env` e **remover**: as variáveis listadas em `variavelDaChave` de cada provedor, qualquer variável cujo nome case com `*_API_KEY`, `*_TOKEN`, `*_SECRET`, `*PASSWORD*`, `*CREDENTIAL*`, e variáveis de nuvem comuns (`AWS_*`, `GOOGLE_APPLICATION_CREDENTIALS`, `GITHUB_TOKEN`). Mantém `PATH`, `HOME`, `LANG`, `TERM`, `SHELL` e as demais. Permitir uma lista de exceções em `hivecode.json` (`ambiente.permitir`), para projetos que precisam de uma variável específica.
2. **Passar `env` ao `spawn`** no `ExecutorDeComandosLocal` via a opção do comando, mantendo a porta `ExecutorDeComandos` sem conhecer provedores (o ambiente seguro é montado na composição e injetado).
3. **Não carregar `.env` automaticamente:** compilar o binário com a opção do Bun que desativa o carregamento automático de `.env` (confirmar o nome da opção na versão usada; algo como `--no-compile-autoload-dotenv`) e continuar lendo as chaves apenas pelo `LeitorDeChavesDeAmbiente`. Para execução via `bun run`, usar o equivalente.
4. **Ocultação mais forte:** `ocultarSegredos` passa a reconhecer, além do valor literal, as formas **base64**, **hexadecimal** e **codificada em URL** dos segredos conhecidos, e valores com padrão típico de chave (`gsk_`, `sk-or-v1-`, `AIza`, `mstrl_`, `nvapi-`) mesmo que não estejam registrados.
5. **Regras de permissão padrão** para comandos que leem segredos: `env`, `printenv`, `set`, `export` sem argumentos, `cat .env*`, `type .env*` e redirecionamentos para `.env*` caem em `perguntar` mesmo que exista regra geral permitindo comandos, com aviso destacado no diálogo ("pode expor chaves").
6. **Aprovação segura:** o diálogo de aprovação e o evento `AprovacaoSolicitada` passam o alvo e o detalhe por `ocultarSegredos` (cobre também o relatório externo, tópico 77).
7. **Logs:** nunca gravar o ambiente nem os argumentos completos de comandos que contenham padrões de chave.
8. **Documentar** em `DOCUMENTACAO_TECNICA` o modelo de ameaça (conteúdo malicioso em arquivos do projeto dando instruções ao modelo, chamada de comando, vazamento) e o que cada camada protege.

**Arquivos envolvidos (prováveis):** `core/src/infra/sistema/comandos/ExecutorDeComandosLocal.ts`, novo `construirAmbienteSeguro.ts`, `core/src/dominio/seguranca/ocultarSegredos.ts` (+ novas funções pequenas), `aplicacao/permissoes/AvaliadorDePermissao.ts`, `executavel/src/composicao/*`, `cli/Makefile` e `.github/workflows/cli-release.yml` (opção de compilação).

**Critérios de aceite:**
- `executarComando "env"` não lista nenhuma chave de provedor.
- `echo $GROQ_API_KEY` imprime vazio.
- Uma chave codificada em base64 aparece como `[oculto]` na saída.
- `cat .env` sempre pede aprovação, com o aviso.

**Testes:** executar um comando real em diretório temporário com chaves no ambiente do teste e verificar a saída; testes das formas codificadas em `ocultarSegredos`; teste da lista de exceções; teste das regras de permissão para comandos sensíveis.

**Depende de:** nenhum.

---

### Tópico 77 — Correções do relatório externo

**O que existe hoje:** o relatório `analise_completa_hivecode.md` (outra análise, não verificada por mim) lista cinco defeitos críticos no `cli/`. Este tópico só os resolve **depois de reproduzidos**. Para cada item, o primeiro passo é um teste que falha; se não falhar, registrar "não reproduzido" no PR e seguir.

**Por que importa:** se confirmados, cada um causa perda de uso (pool bloqueado, travamento, vazamento).

**O que precisa acontecer:**

1. **Cancelar com `Esc` "envenena" o pool [reproduzir primeiro]:**
   - reproduzir: iniciar um pedido, interromper com `AbortSignal`, verificar o estado do provedor no repositório (`em_espera` ou `inoperante` indevido) e o registro de uso;
   - corrigir: em `ClienteOpenAiCompativel`, mapear o cancelamento para um erro de domínio novo `RequisicaoCancelada`; em `classificarFalhaDeProvedor` e `PoolDeProvedores.tentarEntrada`, tratar esse erro (ou `pedido.sinalDeCancelamento?.aborted`) como `propagar` **sem alterar estado nem registrar uso de falha**; a TUI mostra "Interrompido" sem alerta.
2. **Loop infinito com `atalhos.json` [reproduzir primeiro]:**
   - reproduzir com arquivos de atalhos em casos extremos (atalho duplicado, atalho de uma ação para outra ação, combinação vazia, JSON inválido, arquivo enorme) em `carregarAtalhosPersonalizados.ts` e `mesclarMapaDeAtalhos.ts`;
   - corrigir: validar com zod, rejeitar combinações vazias ou inválidas, detectar conflitos e **limitar iterações**; erros viram avisos listados no `doctor` e na tela de ajuda, sem derrubar a TUI.
3. **Segredo não ocultado no alvo do diálogo de aprovação [reproduzir primeiro]:**
   - reproduzir com um comando que contenha uma chave conhecida;
   - corrigir: `AvaliadorDePermissao.solicitarAprovacaoDoUsuario` e o evento `AprovacaoSolicitada` aplicam `ocultarSegredos` ao `alvo` e ao `detalhe` (ver tópico 76).
4. **Travamento do autocomplete de `@` com `node_modules` [reproduzir primeiro]:**
   - reproduzir em um projeto com `node_modules` e `vendor` grandes, medindo o tempo de `sugerirArquivosDoProjeto`;
   - corrigir: nunca descer em `node_modules`, `vendor`, `.git`, `dist`, `build`, `var` e `coverage`; respeitar `.gitignore`; indexar em segundo plano uma vez por sessão com atualização incremental; limitar a 50 sugestões e a um orçamento de tempo (por exemplo 150 ms por consulta); `debounce` de 80 ms na entrada; a consulta não pode bloquear a renderização.
5. **Epoch em milissegundos no OpenRouter [reproduzir primeiro]:**
   - reproduzir com um cabeçalho `x-ratelimit-reset` em milissegundos em `calcularEsperaAteReset.ts`;
   - corrigir: normalizar a unidade pelo tamanho do valor (acima de ~1e12 é milissegundos, acima de ~1e9 é segundos desde a época, abaixo disso é tempo relativo em segundos); limitar a espera máxima a 24 horas e a mínima a 1 segundo; ignorar valores inválidos usando o padrão do tipo de cota.
6. **Itens fora do `cli/` (plataforma web, scripts, documentação):** não fazem parte deste roadmap. Registrar a lista do relatório em uma nota no repositório do HiveCode para tratamento separado (URL de refresh do JWT, erro 422 no `ModalAuth`, `date-fns` ausente, regex de username, referências `cli/` → `scripts/`, `Dockerfile.prod`, `scripts/update.sh`, contradições de documentação, UTF-8).

**Arquivos envolvidos (prováveis):** `core/src/aplicacao/pool/PoolDeProvedores.ts`, `classificarFalhaDeProvedor.ts`, `calcularEsperaAteReset.ts`, `core/src/infra/provedores/openai/ClienteOpenAiCompativel.ts`, `core/src/dominio/erros/` (novo `RequisicaoCancelada.ts`), `executavel/src/composicao/carregarAtalhosPersonalizados.ts`, `tui/src/atalhos/mesclarMapaDeAtalhos.ts`, `core/src/aplicacao/permissoes/AvaliadorDePermissao.ts`, `executavel/src/composicao/sugerirArquivosDoProjeto.ts`.

**Critérios de aceite:**
- Para cada item: ou um teste de regressão que falhava e agora passa, ou a anotação "não reproduzido" com o cenário testado.
- Cancelar nunca altera o estado do provedor.
- O autocomplete responde em menos de 150 ms em projeto com `node_modules`.

**Testes:** um teste de regressão por item, com os dados mínimos para reproduzir.

**Depende de:** 76 (item 3), 61 (pool).

---

### Tópico 78 — Instalador com checksum, Windows e CI reprodutível

**O que existe hoje:** `cli/scripts/instalar.sh` baixa o binário de GitHub Releases sem verificar integridade, pega a primeira tag `hivecode-v*` da lista de releases (que pode ser rascunho ou pré-lançamento) e instala o binário do Windows como `hivecode`, sem `.exe`. O CI (`cli-ci.yml`) usa `bun-version: latest`, então uma atualização do Bun pode quebrar o build sem aviso. Há avisos do knip sobre `entry` redundantes e ruído de `act(...)` do React nos testes da TUI. O limite de 20 passos do loop é fixo.

**Por que importa:** o instalador roda código baixado na máquina do usuário; sem checksum e com CI instável, a distribuição não é confiável.

**O que precisa acontecer:**

1. **Checksums na release:** o workflow `cli-release.yml` gera `SHA256SUMS` com os hashes de todos os binários e o publica junto.
2. **`instalar.sh`:**
   - baixar `SHA256SUMS` e **conferir** o hash do binário com `sha256sum` (ou `shasum -a 256` no macOS); abortar sem instalar em caso de divergência;
   - escolher a versão: padrão = última release **estável** (ignorar `draft` e `prerelease`); `HIVECODE_VERSAO=0.2.0` fixa uma versão;
   - tratar falhas de rede e limite de requisições da API do GitHub com mensagem clara;
   - detectar Windows em Git Bash e instalar como `hivecode.exe`.
3. **`instalar.ps1`** para PowerShell: mesma lógica (detecção de arquitetura, checksum com `Get-FileHash`, instalação em `%LOCALAPPDATA%\hivecode` e ajuste do `PATH` do usuário).
4. **Comando `hivecode atualizar`:** verifica a última release, compara versões, baixa, confere o checksum e substitui o binário atual com segurança (arquivo temporário e renomeação); `--verificar` só informa se há versão nova.
5. **CI reprodutível:** fixar a versão do Bun em um arquivo `cli/.bun-version` e usar `bun-version-file`; manter `--frozen-lockfile`; adicionar um passo que compila o binário (`make build`) e executa `./dist/hivecode --version` como teste de fumaça; cache de dependências.
6. **Limpezas:** remover os `entry` redundantes do `knip.json` (`core` e `tui`); eliminar os avisos de `act(...)` nos testes da TUI configurando o ambiente de testes do React (`IS_REACT_ACT_ENVIRONMENT`) e envolvendo as atualizações assíncronas; testes de `instalar.sh` com `shellcheck` no CI.
7. **Limite de passos configurável:** `limiteDePassos` em `config.json` e em `hivecode.json` (padrão 20, máximo 100), mostrado como `passo 3/20` (tópico 72) e com a opção de "continuar mais N passos" quando o limite for atingido, em vez de apenas falhar.

**Arquivos envolvidos (prováveis):** `cli/scripts/instalar.sh` e novo `instalar.ps1`, `.github/workflows/cli-ci.yml` e `cli-release.yml`, novo `cli/.bun-version`, `cli/knip.json`, `executavel/src/comandos/` (novo `executarAtualizar.ts`), `core/src/aplicacao/agente/LoopDoAgente.ts` (limite), testes de TUI.

**Critérios de aceite:**
- Alterar um byte do binário na release faz o instalador abortar.
- O CI falha se `--version` não responder e usa sempre a mesma versão do Bun.
- `bun test` não imprime avisos de `act`.

**Testes:** `shellcheck` do script; teste do instalador contra um servidor local simulando a release (hash correto e hash errado); teste do analisador de versões do `atualizar`; teste do limite configurável.

**Depende de:** nenhum (o limite configurável usa o 72 para exibir o contador).

---

### Tópico 79 — Roteiro de fumaça preenchido e testes de regressão

**O que existe hoje:** o `ROTEIRO_FUMACA.md` tem a tabela de resultados vazia. O teste automatizado `roteiroDeFumaca.test.ts` usa apenas fakes. Os testes manuais do usuário revelaram defeitos que nenhum teste automatizado cobria.

**Por que importa:** cada falha encontrada em uso real deve virar um teste, para não voltar.

**O que precisa acontecer:**

1. **Executar o roteiro com chaves reais** (as novas, depois de rotacionar) e **preencher a tabela** do `ROTEIRO_FUMACA.md`: data, commit, e por provedor: chat ok, chamadas de ferramenta, streaming, 429 e hora de retorno, observação, modelo testado.
2. **Novos cenários no roteiro:**
   - 5: tarefa com ferramentas que passa por troca de provedor no meio;
   - 6: `Esc` durante a resposta e continuação da conversa;
   - 7: `Ctrl+C` e retomada com `hivecode -c`;
   - 8: edição de vários arquivos com `hivecode.json` de verificação e correção automática;
   - 9: cópia por seleção em VS Code, Windows Terminal e tmux;
   - 10: projeto com `node_modules` e autocomplete de `@`.
3. **Testes automatizados de regressão** (fakes, sem rede), um por defeito conhecido:
   - provedor devolve 400/404 e o próximo responde (tópico 61);
   - ida e volta de `thought_signature` com um servidor falso (62);
   - chamada repetida e falhas seguidas (66);
   - edição seguida de falha de provedor ainda conclui a tarefa (61 + 64);
   - cancelamento não altera o estado do provedor (77);
   - `Ctrl+C` conforme a tabela de estados (69);
   - sessão salva por mensagem e retomada fiel (71);
   - `env` do comando sem chaves (76);
   - diff de uma linha em arquivo grande mostra um trecho (75).
4. **`make fumaca-real`:** roda o roteiro mínimo contra provedores reais **somente** quando as chaves existem, com orçamento máximo de 10 requisições, e imprime a tabela de resultados; nunca roda no CI.
5. **Fixture de projeto** pequena em `cli/testes/fixtures/projeto-exemplo` (com `package.json`, alguns componentes e um `hivecode.json`) para os cenários manuais e automatizados.
6. **Registro de compatibilidade** na documentação: tabela provedor × recurso atualizada com os resultados reais.

**Arquivos envolvidos (prováveis):** `documentation/cli_hivecode/ROTEIRO_FUMACA.md`, `core/src/aplicacao/agente/roteiroDeFumaca.test.ts`, novos testes por tópico, `cli/Makefile`, `cli/testes/fixtures/`.

**Critérios de aceite:**
- A tabela do roteiro está preenchida com data e commit.
- Cada defeito listado nos tópicos 61 a 77 tem pelo menos um teste automatizado que falharia sem a correção.
- `make fumaca-real` roda com chaves reais e termina em menos de 10 requisições.

**Testes:** os próprios testes de regressão listados.

**Depende de:** 61 a 77.

---

### Tópico 80 — Documentação, versão e release

**O que existe hoje:** `cli/README.md`, `documentation/cli_hivecode/README.md`, `DOCUMENTACAO_TECNICA.md`, `CHECKLIST_FINAL.md`, os guias `Estruturacao-cli.md` e `PARA-IA-cli.md` e a página `/hivecode` do `web/` descrevem o estado anterior: não incluem os novos eventos, o `hivecode.json`, a retomada de sessões, a seleção com mouse, os temas, as animações nem as regras de ambiente filtrado.

**Por que importa:** documentação desatualizada gera suporte e faz o próximo desenvolvedor (ou IA) violar regras que não conhece.

**O que precisa acontecer:**

1. **`DOCUMENTACAO_TECNICA.md`:** atualizar com os novos eventos (`ProvedorEmUso`, `RespostaReiniciada`, motivo da troca), a tabela de compatibilidade de provedores, o `capacidades.json`, o `hivecode.json` (esquema e exemplos), o provedor fixo na sessão e a estimativa de tokens, o modelo de ameaça (tópico 76), o esquema do SQLite e as migrações, e a área de transferência.
2. **`README.md` do CLI e `documentation/cli_hivecode/README.md`:** comandos novos (`--continuar`, `--retomar`, `sessoes`, `doctor --ferramentas`, `doctor --atualizar`, `atualizar`), atalhos (tabela completa), temas, configuração de animações, seleção e cópia, e a configuração de verificação por projeto. Manter os dois alinhados e remover duplicação (o README do repositório aponta para um só).
3. **Guias `Estruturacao-cli.md` e `PARA-IA-cli.md`:** acrescentar as lições aprendidas em regras curtas (erros que dizem o que fazer, nunca descartar o trabalho ao trocar de provedor, todo laço com teto, ambiente de comandos filtrado, animar só componentes isolados, tema como única fonte de bordas e cores).
4. **`CHECKLIST_FINAL.md`:** incluir os critérios novos (`make fumaca-real`, contraste das paletas, instalador com checksum, `hivecode --version`).
5. **Tela de ajuda (`/ajuda`, `F1`) e página `/hivecode` em `web/features/hivecode/conteudoDaPagina.ts`** (repositório do HiveCode): atualizar comandos, atalhos e o passo de retomada; capturas dos temas novos.
6. **`CHANGELOG.md`** em `cli/` com as mudanças por tópico, no formato "Adicionado / Alterado / Corrigido / Segurança".
7. **Versão e release:** `bun run sincronizar-versao 0.2.0`, rodar `bun run verificar` e `make build-all`, criar a tag `hivecode-v0.2.0` com os binários e o `SHA256SUMS` (tópico 78).
8. **Progresso:** marcar o checklist deste roadmap, rodar `make progresso`, e registrar no `documentation/progresso/` o lote 61–80.
9. **Pendências para o próximo lote** (fora do escopo desta parte): login por dispositivo, sincronização de chaves com a retaguarda, painel de uso e a correção dos itens da plataforma web listados no tópico 77.

**Arquivos envolvidos (prováveis):** `cli/README.md`, `documentation/cli_hivecode/*`, `cli/Estruturacao-cli.md`, `cli/PARA-IA-cli.md`, `cli/CHECKLIST_FINAL.md`, novo `cli/CHANGELOG.md`, `web/features/hivecode/conteudoDaPagina.ts`, `ROADMAP.md`.

**Critérios de aceite:**
- Todo comando, atalho e arquivo de configuração novo aparece na documentação com um exemplo.
- A página `/hivecode` e o `/ajuda` mostram os mesmos atalhos.
- A release `hivecode-v0.2.0` está publicada com binários e `SHA256SUMS`, e o instalador a instala com verificação.

**Testes:** `bun run verificar` limpo; `./dist/hivecode --version` responde `0.2.0`; conferência manual do `CHECKLIST_FINAL.md`.

**Depende de:** 61 a 79.