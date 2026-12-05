# Hivecode — Documentação Técnica

Referência técnica do projeto **Hivecode** (CLI de agente de código). Explica o objetivo, a arquitetura, as decisões e como cada parte funciona. Vale só para o Hivecode, não para a retaguarda HiveCode (Symfony + React).

> **Status:** descreve o desenho alvo. Nomes e caminhos já seguem o guia `Estruturacao.md`; o que ainda não foi construído está no `ROADMAP.md`. Atualize este arquivo junto com qualquer mudança de arquitetura.

---

## Sumário

1. Objetivo e escopo
2. Visão geral
3. Stack
4. Arquitetura
5. Estrutura de pastas
6. Como o agente funciona
7. Pool de provedores
8. Ferramentas
9. Permissões e segurança
10. Contexto e compactação
11. Configuração
12. Eventos e interface
13. Erros
14. Uso, logs e dados locais
15. Testes
16. Qualidade automatizada
17. Build e distribuição
18. Integração futura com a retaguarda
19. Decisões de projeto
20. Glossário

---

## 1. Objetivo e escopo

**Objetivo:** permitir programar com ajuda de IA no estilo Claude Code e OpenCode, sem depender de uma assinatura, usando **várias cotas gratuitas combinadas** e trocando de provedor automaticamente.

**Dentro do escopo**
- Agente interativo no terminal e modo de um pedido só (`hivecode run`)
- Pool de provedores compatíveis com o formato OpenAI
- Ferramentas de arquivo e comando com permissões
- Interface rica: temas, markdown, diff, atalhos, abas
- Registro local de uso

**Fora do escopo (neste momento)**
- Painel web, contas de usuário e sincronização de chaves (previsto depois, seção 18)
- Hospedar ou fazer proxy de requisições de IA
- Treinar ou ajustar modelos

**Princípio central:** o agente é um laço simples sobre uma API sem estado. O valor está no *harness* em volta: ferramentas seguras, permissões, controle de cota e contexto.

---

## 2. Visão geral

```
usuário ──► TUI ──► Motor (core) ──► Pool ──► Provedor A / B / C
              ▲        │   │
              │        │   └──► Ferramentas ──► arquivos e comandos (com permissão)
              └─ eventos ◄─┘
```

O motor **não imprime nada**. Ele emite eventos; a interface os desenha. Por isso a mesma engine serve o terminal hoje e outra interface amanhã.

---

## 3. Stack

| Item | Escolha |
|---|---|
| Runtime | Bun |
| Linguagem | TypeScript 6.0.x (fixado: o dependency-cruiser ainda não suporta TS 7) |
| Validação | zod |
| TUI | OpenTUI com React |
| Lint e formatação | Biome 2.x |
| Arquitetura | dependency-cruiser |
| Código morto | knip |
| Testes | `bun test` |
| Armazenamento local | SQLite (uso e sessões) |
| HTTP | `fetch` próprio, formato OpenAI-compatível |

---

## 4. Arquitetura

Hexagonal (portas e adaptadores) em quatro camadas. A dependência aponta sempre para dentro:

```
infra  ──►  aplicacao  ──►  portas  ──►  dominio
```

| Camada | Contém | Pode importar |
|---|---|---|
| `dominio` | Tipos e regras puras | nada de fora |
| `portas` | Interfaces para tudo que é externo | `dominio`, `zod` |
| `aplicacao` | Casos de uso: loop, pool, contexto, permissões | `dominio`, `portas` |
| `infra` | Implementações reais: HTTP, disco, shell, SQLite | `dominio`, `portas` |

Regras sem exceção:
- `aplicacao` nunca importa `infra` (e o contrário também vale). Quem os liga é `executavel`.
- Nada de `fetch`, `fs`, `process` ou `Bun` dentro de `aplicacao`; só por portas recebidas no construtor.
- `tui` só consome a API pública de `@hivecode/core`.

Essas regras são checadas pelo dependency-cruiser (8 regras) e quebram o build se violadas.

### Portas

| Porta | Papel |
|---|---|
| `ClienteDeProvedor` | Conversar com um modelo |
| `Ferramenta` | Capacidade que o modelo pode invocar |
| `FonteDeConfiguracao` | De onde vem a configuração |
| `RegistradorDeUso` | Gravar uso |
| `RepositorioDeSessao` | Guardar e retomar sessões |
| `Relogio` | Tempo (controlável em teste) |
| `SistemaDeArquivos` | Acesso a arquivos, restrito à raiz |
| `ExecutorDeComandos` | Rodar comandos do sistema |
| `BarramentoDeEventos` | Comunicar o motor com a interface |
| `SolicitadorDeAprovacao` | Pedir permissão ao usuário |

---

## 5. Estrutura de pastas

```
hivecode/
├── packages/
│   ├── core/src/
│   │   ├── index.ts                API pública do núcleo
│   │   ├── dominio/
│   │   │   └── erros/
│   │   ├── portas/
│   │   ├── aplicacao/
│   │   │   ├── agente/             LoopDoAgente, expandirArquivos
│   │   │   ├── pool/               PoolDeProvedores
│   │   │   ├── contexto/           CompactadorDeHistorico
│   │   │   └── permissoes/         AvaliadorDePermissao
│   │   ├── infra/
│   │   │   ├── provedores/         ClienteOpenAiCompativel
│   │   │   ├── ferramentas/        uma ferramenta por arquivo
│   │   │   ├── configuracao/       leitor de .env e providers.json
│   │   │   ├── uso/                RegistradorDeUsoSqlite
│   │   │   └── sistema/            arquivos, comandos, relógio
│   │   └── suporte-de-testes/      fakes das portas
│   ├── tui/src/                    telas e componentes
│   └── executavel/src/principal.ts raiz de composição
├── documentation/                  guias, referência, progresso
├── scripts/
├── biome.json
├── .dependency-cruiser.cjs
├── knip.json
├── tsconfig.json
├── Makefile
└── ROADMAP.md
```

Teste fica ao lado do arquivo (`Nome.test.ts`).

---

## 6. Como o agente funciona

A API de um modelo não tem memória: a cada requisição o Hivecode reenvia o prompt de sistema, o histórico e a lista de ferramentas.

```
1. monta o histórico (sistema + conversa, com @arquivo já expandido)
2. envia ao pool
3. resposta sem chamadas de ferramenta?  → fim
4. para cada chamada:
     valida os argumentos (zod) → checa permissão → executa
     anexa o resultado ao histórico
5. volta ao passo 2 (até o teto de passos)
```

Pontos importantes:

- **Um pedido do usuário vira várias requisições.** Por isso a compactação de contexto e o controle de cota importam tanto.
- **Todo laço tem teto** (`LIMITE_DE_PASSOS`); estourar gera erro explícito, nunca laço infinito.
- **Argumentos vindos do modelo nunca são confiáveis.** Entram validados por zod.
- **Falha esperada de ferramenta volta ao modelo como mensagem** (arquivo não existe, trecho não encontrado), e ele se corrige. Não derruba o programa.
- **`@arquivo` é substituição de texto** feita antes de enviar: o modelo recebe o conteúdo, não o caminho.

---

## 7. Pool de provedores

`PoolDeProvedores` implementa a mesma porta `ClienteDeProvedor` (padrão decorator). O loop não sabe que ele existe.

Fluxo de um pedido:

1. escolhe o provedor fixo da sessão/tarefa (`preferenciaDeProvedorId` ou `/modelo`) quando elegível; caso contrário ordena por **qualidade** (quando há ferramentas) e **prioridade**
2. valida `suportaFerramentas`, estima os tokens do pedido (+10% de margem) e verifica `limiteDeTokensPorRequisicao` e a janela deslizante de 60s (`limiteDeTokensPorMinuto`); sob pressão compacta automaticamente o histórico
3. emite `ProvedorEmUso` e envia
4. **429:** lê `retry-after` e `x-ratelimit-*` (normalizando epoch em segundos, milissegundos ou relativo com clamp de 1s–24h), marca em espera e troca
5. **400/422:** entra em `em_espera` (padrão 10 min) ou pula apenas a requisição quando indica contexto excedido (`tokens_excedidos`); **404:** marca `inoperante` ("modelo não encontrado")
6. **401/403:** marca `inoperante` (chave inválida); **rede/5xx/timeout:** falha temporária; **cancelamento (`RequisicaoCancelada`):** propaga imediatamente sem alterar o estado do provedor
7. antes de trocar de provedor após streaming parcial, emite `RespostaReiniciada` para descartar texto parcial e `ProvedorTrocado` com `modeloDe`, `modeloPara`, `motivo` e `voltaEmSegundos`
8. **todos indisponíveis:** `NenhumProvedorDisponivel` agregando todas as falhas por provedor e a hora do próximo reset; respeita teto de tentativas (`LIMITE_MAXIMO_DE_TENTATIVAS`)

Regras:
- Horários de reset ficam em **UTC** internamente; só a interface converte.

### Compatibilidade de provedores

Resultados verificados com chaves reais via `make fumaca-real` em 2026-12-05 (`ROTEIRO_FUMACA.md`):

| Provedor | Modelo verificado | API OpenAI | Streaming SSE | Ferramentas (2 rodadas) | Particularidades |
|---|---|---|---|---|---|
| `groq` | `qwen/qwen3.8-27b` | Sim | Sim | Sim | Cotas gratuitas com reset curto em 429 (UTC respeitado pelo pool); rápido (~2,3 s). |
| `mistral` | `codestral-latest` | Sim | Sim | Sim | Suporte completo a `function_calling` e streaming (~1,0 s); rate limit por segundo na cota gratuita. |
| `openrouter` | `openrouter/free` | Sim | Sim | Sim (depende do modelo roteado) | Roteia entre modelos gratuitos (latência variável, ~22 s); `x-ratelimit-reset` pode vir em epoch de milissegundos (normalizado). |
| `google-ai-studio` | `gemini-3.5-flash-lite` | Sim (`/v1beta/openai`) | Sim | Sim (com `extra_content`) | Exige ecoar `tool_calls[].extra_content.google.thought_signature` no mesmo provedor e omite `index` em `delta.tool_calls[]` no SSE (suportado). Metadados são removidos ao trocar de provedor; `suportaFerramentas: false` limita o provedor a chat. |
| `cerebras` | `qwen-3-235b-a22b-instruct-2507` | Sim | Sim | Sim (não retestado sem chave local) | Cotas renovadas por minuto (`tipoDeCota: "minuto"`). |
- Limites não são fixados no código: vêm da resposta do provedor e do `providers.json`.
- O estado de espera fica numa porta, não em variável global.
- Provedor que treina com dados fica **desligado por padrão**.
- Tipos de cota: `minuto`, `hora`, `dia`, `mes`, `credito_unico`. Crédito único não conta como cota renovável.

Quase todo provedor fala o formato OpenAI, então um `ClienteOpenAiCompativel` (URL, chave, modelo) cobre a maioria. Particularidades ganham adaptador próprio em `infra/provedores/`, sem `if (provedor === ...)` na aplicação.

---

## 8. Ferramentas

Cada ferramenta é um arquivo em `infra/ferramentas/`, implementa `Ferramenta<Argumentos>` e declara um esquema zod. O registro vive na aplicação e só conhece a interface.

| Ferramenta | Faz | Cuidados |
|---|---|---|
| `lerArquivo` | Lê com faixa de linhas | Limite de tamanho, só dentro da raiz |
| `listarArquivos` | Lista a árvore | Respeita `.gitignore` |
| `buscarTexto` | Regex e busca por nome | Limite de resultados |
| `editarArquivo` | Troca de texto exato | Veja abaixo |
| `escreverArquivo` | Cria ou substitui arquivo | Guarda o estado anterior para desfazer |
| `executarComando` | Roda comando | Timeout, limite de saída, diretório fixo |

### `editarArquivo`

Entrada: `caminho`, `textoAntigo`, `textoNovo`.
- 0 ocorrências → falha esperada: "texto não encontrado, releia o arquivo"
- mais de 1 → falha esperada: "encontrado N vezes, inclua mais contexto"
- só edita arquivo lido antes na sessão
- caminho fora da raiz → `ArquivoForaDoProjeto`

Mensagens claras fazem o modelo se corrigir sozinho.

### Limite de saída

Toda ferramenta tem tamanho máximo de resultado. Passou do limite, a saída é truncada com aviso ao modelo.

---

## 9. Permissões e segurança

`AvaliadorDePermissao` decide para cada ação de risco: **permitir**, **negar** ou **perguntar**.

- Regras por padrão de caminho ou de comando; a mais específica vence; sem regra, pergunta.
- Aprovação chega pela porta `SolicitadorDeAprovacao`, implementada pela TUI (permitir uma vez, sempre ou negar).
- Leitura e escrita restritas à raiz do projeto: `..`, link simbólico e caminho absoluto fora da raiz são negados.
- Comandos têm timeout, saída limitada e diretório de trabalho fixo.
- Chaves e conteúdo de `.env` são filtrados de qualquer saída.
- Chaves nunca aparecem em log, evento ou mensagem ao modelo.

---

## 10. Contexto e compactação

O histórico inteiro é reenviado a cada requisição, e isso consome cota rápido.

`CompactadorDeHistorico` age em etapas, da mais barata à mais cara:

1. truncar resultados antigos de ferramentas
2. resumir trechos antigos
3. descartar o que ultrapassa o limite

Prompt de sistema e últimas trocas **nunca** são compactados. O limite vem da configuração do modelo, não de um número fixo.

Instruções do projeto: se existir `HIVECODE.md` na raiz do projeto trabalhado, ele entra no contexto.

---

## 11. Configuração

```
FonteDeConfiguracao (porta)
 ├── FonteDeConfiguracaoEmArquivo    providers.json + .env  (agora)
 └── FonteDeConfiguracaoDaRetaguarda  conta online          (futuro)
```

- Tudo validado por zod ao carregar; erro aponta o campo.
- O motor recebe a configuração pronta e não sabe de onde veio.
- `process.env` só é lido em `infra/configuracao/` e em `executavel`.
- `.env` fica do lado do projeto ou em `~/.config/hivecode/.env`, sempre fora do Git.
- **`~/.config/hivecode/config.json`:** preferências do usuário (`tema`, `modoDeFerramentas`, `animacoes`, `mouse`, `copiarAoSelecionar`, `limiteDePassos`).
- **`~/.config/hivecode/capacidades.json`:** gerado por `hivecode doctor --ferramentas` (`suportaFerramentas`, `suportaStreaming`, `latenciaMs`, `modeloTestado`, `testadoEm`) e sobreposto automaticamente ao carregar os provedores.
- **`hivecode.json` na raiz do projeto:** configuração por projeto com verificação pós-edição, exceções de ambiente e limite de passos:

```json
{
  "verificacao": {
    "comandos": ["bun run verificar"],
    "rodadasDeCorrecao": 2,
    "timeoutSegundos": 60
  },
  "ambiente": {
    "permitir": ["MINHA_VAR_PUBLICA"]
  },
  "limiteDePassos": 20
}
```

---

## 12. Eventos e interface

O motor emite eventos tipados (união discriminada por `tipo`):

| Evento | Quando |
|---|---|
| `TextoRecebido` | Trecho de resposta em streaming |
| `RespostaReiniciada` | Descarte de texto parcial antes de trocar de provedor |
| `FerramentaIniciada` / `FerramentaConcluida` | Ciclo de uma ferramenta (com `alvo` e `motivo` redigidos) |
| `ProvedorEmUso` | Provedor e modelo ativos ao iniciar cada envio |
| `ProvedorTrocado` | Fallback do pool (`de`, `para`, `modeloDe`, `modeloPara`, `motivo`, `voltaEmSegundos`) |
| `AprovacaoSolicitada` | Ação aguardando o usuário |
| `ArquivoAlterado` | Arquivo criado/editado durante a tarefa |
| `ErroOcorrido` | Falha a exibir |

A TUI consome com `switch` exaustivo: evento novo obriga a tratá-lo.

### TUI (`packages/tui`)

Só apresenta, sem regra de negócio. Componentes pequenos, um por arquivo:

- layout quadrado estilo HUD com conversa (`▌`, `[VOCÊ]`/`[HIVE]`/`[SISTEMA]`/`[ERRO]`), linha de atividade única, grupos recolhidos (`Ctrl+O`), entrada fixa, barra de status e painel lateral recolhível (`Ctrl+B`)
- 4 famílias de temas (Neon Grid padrão, Terminal Verde, Gelo e Honey) nas variantes escura e clara, todas com contraste WCAG ≥ 4,5:1
- animações isoladas com relógio compartilhado (`useQuadroDeAnimacao`), respeitando `animacoes`, `HIVECODE_SEM_ANIMACAO=1`, `NO_COLOR` e fallback ASCII
- markdown completo (H1–H6, listas aninhadas/tarefas, escapes, inline em tabelas com largura visível, blocos >40 linhas recolhidos e streaming parcial resiliente)
- diff por trechos (contexto de 3 linhas, mesclagem, recolhimento de blocos inalterados, diff por palavras, unificado e lado a lado)
- seleção com mouse e cópia automática via OSC 52 (com passthrough `tmux`, limite de 100 KB) e fallbacks nativos (`wl-copy`, `xclip`, `xsel`, `pbcopy`, `clip.exe`), botão `[copiar]` em blocos de código e `/copiar [n]`
- entrada multilinha com histórico e autocomplete de `@arquivo` (poda de `node_modules`/`vendor` < 150 ms + debounce 80 ms) e `/comando`
- atalhos configuráveis (`atalhos.json`), paleta (`Ctrl+K`), seletor de sessões (`Ctrl+R`), `Ctrl+C` seguro por máquina de estados e encerramento com restauração do terminal
- diálogo de aprovação com atalhos de uma tecla (`s`/`a`/`n`) e abas com várias sessões independentes

---

## 13. Erros

| Tipo | Exemplo | Tratamento |
|---|---|---|
| Esperado | trecho não encontrado, limite do provedor, comando negado | vira valor (união) e mensagem ao modelo ou aviso ao usuário |
| Inesperado | bug, disco cheio, config corrompida | `throw` de erro tipado, sobe até o executável, que mostra e encerra com código ≠ 0 |

Erros têm fábrica estática descritiva (`ArquivoForaDoProjeto.noCaminho(caminho)`). Proibido `catch` vazio e `throw 'texto'`. A mensagem diz o que houve **e** o que fazer.

---

## 14. Uso, logs e dados locais

- **Uso:** `RegistradorDeUsoSqlite` grava provedor, modelo, resultado (`ok`, `limite`, `chave_invalida`, `erro`), `statusHttp`, tokens, horário UTC e reset. Nunca grava conteúdo de conversa. Falha ao gravar não derruba o loop.
- **Sessões (SQLite v2 com migrações):** `RepositorioDeSessaoSqlite` usa `PRAGMA user_version` (`migrarBancoDeSessoes`) para evoluir o esquema sem perda de dados. Salva a cada mensagem em fila assíncrona (`id`, `titulo`, `criada_em`, `atualizada_em`, `diretorio`, `provedor_fixo`, `modelo_fixo`, `total_de_tokens`, `previa`, `mensagens_json` preservando `provedorId` e `metadadosDoProvedor`). Suporta retomada por `-c`/`-r`, busca por prefixo único e exportação em Markdown.
- **Logs:** arquivo por nível, com rotação, correlação por sessão e filtro de segredos.
- **Desfazer:** estado anterior de cada arquivo alterado, por sessão.

Dados ficam na pasta de dados do usuário (não dentro do projeto trabalhado).

---

## 15. Testes

Testes são **obrigatórios no núcleo**, porque o motor consome cota e altera arquivos.

| Alvo | Cobre |
|---|---|
| `editarArquivo` | 0, 1 e várias ocorrências; fora da raiz |
| `PoolDeProvedores` | 429, reset, chave inválida, todos esgotados, teto |
| `expandirArquivos` | arquivo, pasta, inexistente, limite |
| `CompactadorDeHistorico` | dentro do limite, mensagens protegidas |
| `AvaliadorDePermissao` | precedência de regras |
| `LoopDoAgente` | termina, executa ferramenta, respeita teto |
| Esquemas de configuração | válido e inválido |

Regras: fakes das portas (`suporte-de-testes/`), sem rede e sem disco fora de diretório temporário, relógio injetado, um comportamento por teste, bug corrigido ganha teste.

Além disso, o roteiro automatizado `roteiroDeFumaca.test.ts` cobre edição + fallback (429, chave inválida, rede), e o checklist manual em `documentation/cli_hivecode/ROTEIRO_FUMACA.md` registra o comportamento de cada provedor com chaves reais (`make fumaca`).

---

## 16. Qualidade automatizada

| Ferramenta | Cobra |
|---|---|
| `tsc --noEmit` (strict, `noUncheckedIndexedAccess`) | Tipos |
| Biome | Limites de tamanho e complexidade, `any`, `console`, formatação |
| dependency-cruiser | Camadas, ciclos, import profundo |
| knip | Código e dependências sem uso |
| `bun test` | Testes |

`bun run verificar` roda tudo; o hook de pré-commit roda `tsc` e `biome`, e o CI roda tudo.

Limites (erros, não avisos): arquivo 200 linhas, função 40, complexidade cognitiva 10, 4 parâmetros, 1 classe por arquivo.

Pegadinhas conhecidas:
- TypeScript 7 não funciona com o dependency-cruiser → fixar 6.0.x.
- Biome com `vcs.useIgnoreFile` exige `.gitignore` na raiz.
- No Biome 2.6, `noExcessiveLinesPerFile` e `noExcessiveClassesPerFile` estão no grupo `style`, e `recommended: true` virou `preset: "recommended"`.
- No knip, declarar `entry` de cada workspace.

---

## 17. Build e distribuição

- `make build` gera o binário do host (`--no-compile-autoload-dotenv`); `make build-all` cobre Linux/macOS/Windows (`bun build --compile --target=…`).
- Tags `hivecode-vX.Y.Z` disparam `.github/workflows/cli-release.yml` (binários + `SHA256SUMS`, com versão do Bun fixada em `cli/.bun-version`).
- `cli/scripts/instalar.sh` (Linux/macOS/Git Bash) e `cli/scripts/instalar.ps1` (Windows PowerShell) verificam SHA256 antes de instalar e ignoram `draft`/`prerelease`.
- `hivecode atualizar [--verificar]` verifica releases estáveis, confere o SHA256 e substitui o binário atomicamente.
- `make sincronizar-versao V=X.Y.Z` alinha `package.json` e `VERSAO_DO_HIVECODE`.
- `hivecode --version` e `hivecode doctor [--ferramentas|--atualizar|--aplicar|--offline]` diagnosticam chaves, ferramentas e modelos.
- Pendências futuras fora do escopo da Parte 3 (login por dispositivo, sincronização de chaves com a retaguarda, painel de uso e correções web): `documentation/progresso/melhorias/PENDENCIAS_WEB_E_DOCS.md`.
- Checklist de release/PR: `cli/CHECKLIST_FINAL.md`.

---

## 18. Integração futura com a retaguarda

Previsto, **fora do roadmap atual**:

- o usuário cadastra as chaves no sistema web; a retaguarda as guarda criptografadas
- o Hivecode faz login por dispositivo (token revogável)
- `GET /api/v1/hivecode/config` entrega a configuração (com ETag)
- `POST /api/v1/hivecode/usage` recebe uso em lote
- o Hivecode **continua chamando os provedores direto da máquina do usuário**; a retaguarda não faz proxy
- sem rede, usa a última configuração em cache

Nada disso exige reescrever o motor: basta uma nova implementação de `FonteDeConfiguracao` e outra de `RegistradorDeUso`. O contrato entre os projetos será OpenAPI, não código compartilhado.

---

## 19. Decisões de projeto

| Decisão | Motivo |
|---|---|
| TypeScript + Bun | Mesma linguagem do motor e da TUI; binário único; base do OpenTUI |
| Cliente HTTP próprio em vez de SDK | Quase todos os provedores usam o formato OpenAI; menos dependência |
| Arquitetura hexagonal | Testar com fakes; trocar a interface e a origem da config sem reescrever |
| Limites por lint | Regra escrita em documento é esquecida; regra no build não |
| Testes obrigatórios no núcleo | O motor edita arquivos e gasta cota; erro silencioso custa caro |
| Sem comentários, nomes em português | Padrão herdado do guia da retaguarda: o nome explica |
| Falha esperada como valor | O modelo se corrige; o programa não cai |
| Provedor que treina com dados desligado por padrão | Privacidade como escolha consciente |
| Chamar provedores direto da máquina do usuário | Evita limite por IP do servidor e questões de termos de uso com proxy |

---

## 20. Glossário

| Termo | Significado |
|---|---|
| Agente | Laço que pede resposta ao modelo, executa ferramentas e repete |
| Ferramenta | Capacidade que o modelo invoca (ler, editar, rodar comando) |
| Harness | Tudo em volta do laço: permissões, ferramentas, contexto, cota |
| Pool | Conjunto de provedores com fallback |
| Cooldown | Período em que um provedor não é usado até o reset |
| Reset | Momento em que a cota do provedor volta |
| Porta | Interface de algo externo ao motor |
| Adaptador | Implementação concreta de uma porta |
| Compactação | Resumo do histórico para gastar menos cota |
| Raiz de composição | Único lugar que liga portas às implementações (`executavel`) |
| Falha esperada | Erro previsto que vira mensagem ao modelo, não exceção |

---

## 21. Modelo de ameaça e proteção de segredos

Um agente de código lê arquivos de terceiros (que podem conter *prompt injection*) e executa ferramentas na máquina do usuário. Para evitar vazamento de chaves de API e credenciais, o Hivecode aplica defesa em profundidade em cinco camadas:

1. **Carregamento controlado de `.env`:** o binário compilado usa `--no-compile-autoload-dotenv` para nunca carregar automaticamente `.env` de diretórios arbitrários; apenas `LeitorDeChavesDeAmbiente` lê chaves explícitas em `~/.config/hivecode/.env` ou no ambiente configurado.
2. **Ambiente filtrado em subprocessos (`construirAmbienteSeguro`):** `ExecutorDeComandosLocal` recebe um mapa `env` sanitizado sem variáveis `variavelDaChave` dos provedores nem padrões sensíveis (`*_API_KEY`, `*_TOKEN`, `*_SECRET`, `*PASSWORD*`, `*CREDENTIAL*`, `AWS_*`, `GOOGLE_APPLICATION_CREDENTIALS`, `GITHUB_TOKEN`, `GH_TOKEN`), aceitando exceções explícitas apenas via `hivecode.json` (`ambiente.permitir`).
3. **Bloqueio de leitura/escrita de `.env*`:** ferramentas de arquivo e busca bloqueiam `.env` e `.env.*` (permitindo `.env.example`, `.env.sample`, `.env.template`).
4. **Permissão reforçada para comandos sensíveis (`ehComandoSensivel`):** comandos como `env`, `printenv`, `set`, `export` sem atribuição, `cat .env*`, `type .env*` e redirecionamentos com `.env*` sempre exigem aprovação interativa com aviso destacado (`[AVISO: pode expor chaves]`), mesmo quando regras genéricas ou `--auto` estão ativos.
5. **Redação forte (`ocultarSegredos`):** todas as saídas de ferramentas, eventos (`AprovacaoSolicitada`, `FerramentaIniciada`, `FerramentaConcluida`), diálogos de aprovação (`alvo` e `detalhe`), logs, diffs e histórico salvo em SQLite redigem segredos literais, em base64, hexadecimal, codificados em URL e prefixos típicos (`gsk_`, `sk-`, `sk-or-v1-`, `AIza`, `mstrl_`, `nvapi-`).
