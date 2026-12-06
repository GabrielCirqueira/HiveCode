# Changelog — Hivecode CLI

Todas as mudanças relevantes do Hivecode CLI são registradas neste arquivo.

## [0.3.0] - 2026-12-06

### Adicionado
- Sessões no journal, sincronização, `/reportar`, pacote de correção e preferências vindas da web.
- Perfis `local` e `producao` separados. `--offline` não contata o servidor. O primeiro relatório pede confirmação.

## [0.2.3] - 2026-12-06

### Adicionado
- **Prévia da alteração no pedido de aprovação (M16):** `editarArquivo` e `escreverArquivo` exibem no painel de aprovação uma prévia redigida das linhas removidas/adicionadas (`Alteração (-X/+Y linhas)`, `- ...`, `+ ...` ou `Gravar arquivo (N linhas)`).

### Alterado
- **Sugestões de diretórios visíveis primeiro (M16):** quando `listarArquivos` ou `lerArquivo` falha em um caminho inexistente, as sugestões da pasta pai omitem `.git/`, listam pastas e arquivos visíveis antes de dotfiles e ampliam o limite de 5 para 12 entradas.
- **Idioma consistente no prompt de sistema (M16):** instrução explícita para o agente responder sempre no mesmo idioma do usuário (português do Brasil quando solicitado em português), inclusive em mensagens curtas entre ferramentas.
- **Polimento da barra de abas e entrada durante aprovação (M16):** marcador de aba ocupada trocado para `[01 ● ativa]` (evitando aparência de truncamento) e placeholder da entrada alterado para `"Aguardando decisão acima (s/a/n ou Esc)"` enquanto o diálogo de aprovação está aberto.

### Corrigido
- **Sobreposição de texto no painel de aprovação (M16):** `calcularLayoutDoTerminal` agora reserva altura para a `LinhaDeAtividade` e para a altura real do `DialogoDeAprovacao`, com `flexShrink={0}` nas barras/diálogo e `flexGrow={1} flexShrink={1}` na área de conversa.

## [0.2.2] - 2026-12-06

### Adicionado
- **Verificação automática TypeScript pós-edição (M4–M5):** detecção automática do `tsconfig.json` mais próximo para rodar `tsc --noEmit` ao final das edições, contagem real de erros de compilação, alerta explícito `⚠ verificação: N erros` quando as rodadas de correção se esgotam, leitura de `compilerOptions.paths` e busca de dependências em `package.json` ancestrais de monorepos para eliminar falsos positivos de import.
- **Saída resumida de comandos e respostas baseadas em evidência (M12):** eventos `FerramentaConcluida` de `executarComando` carregam `saidaResumida` redigida (código de saída + últimas linhas) exibida no grupo recolhido, e o prompt de sistema exige evidência real de arquivos/saídas e explicitação de premissas em pedidos ambíguos.
- **Continuação interativa ao atingir o limite de passos (M13):** `LoopDoAgente` oferece continuar por +10 passos via `aoAtingirLimiteDePassos` em vez de interromper tarefas grandes no meio de uma edição.

### Alterado
- **Estabilidade do pool de provedores (M6–M9):** espera curta no mesmo provedor para HTTP 429 com espera ≤ 5 s (até 2 tentativas canceláveis) evitando trocas desnecessárias; exibição amigável do tempo de retorno (`volta em Xs`, `volta em Xmin`, `volta às HH:MM` para ≥ 30 min); aprendizado de teto observado por provedor em `tokens_excedidos`; e prioridade reduzida para roteadores dinâmicos (`*/free`, `*/auto`) na escolha inicial e no pool.
- **Menos ruído visual no chat (M10):** `AprovacaoSolicitada` deixa de criar bloco `[SISTEMA]` de 3 linhas, e `ProvedorTrocado` é exibido em uma linha compacta discreta, aviso temporário na barra de status e nota nos detalhes (`Ctrl+O`).
- **Painel de aprovação ancorado e leitura segura em comandos compostos (M11):** `DialogoDeAprovacao` ancorado acima da entrada sem cobrir diffs, sem duplicação de alvo/detalhe, com escopo explícito em `[a]` (oculto em comandos sensíveis), fila ordenada na ponte de aprovação e liberação automática de comandos compostos exclusivamente de leitura (`|`, `;`, `&&`).
- **Barra de atividade e acabamento visual da TUI (M13–M14):** cronômetro pausado com texto `"Aguardando sua aprovação"` durante aprovações, contagem de tokens incluindo argumentos das chamadas de ferramenta, truncamento por limite de palavra no cabeçalho/abas/erros, aba única sem título duplicado (`[01 ativa]`), diff unificado em duas colunas (`antigo novo │ ±`) com `…`, Markdown inline dentro de citações, omissão do número de linha `1` em blocos de código de 1 linha e `selectable={false}` na moldura da TUI.

### Corrigido
- **Compatibilidade com Mistral em respostas sem ferramentas (M15):** `esquemaRespostaOpenAi` passa a aceitar `tool_calls: null` (além de ausente/array), corrigindo falhas de validação com `codestral-latest`.

## [0.2.1] - 2026-12-05

### Corrigido
- **Cópia no WSL:** `clip.exe` passa a receber o texto em UTF-16 LE com BOM. Acentos e traços deixam de sair quebrados (CP850) ao colar.

## [0.2.0] - 2026-12-05

### Adicionado
- **Pool inteligente e provedor fixo na sessão (Tópicos 64–65):** fixação de provedor por tarefa/sessão (`/modelo <id>` e `/modelo auto`), campos `qualidade`, `limiteDeTokensPorRequisicao` e `limiteDeTokensPorMinuto`, estimativa prévia de tokens (+10%), janela deslizante de 60 s, compactação automática sob pressão e novo evento `ProvedorEmUso` com motivo da troca e hora local na barra de status e painel lateral.
- **Compatibilidade multi-provedor e diagnóstico (Tópicos 62–63):** preservação de `metadadosDoProvedor` (`extra_content` / `thought_signature` do Gemini) por provedor em JSON e SSE, `suportaFerramentas`, `hivecode doctor --ferramentas` gravando `~/.config/hivecode/capacidades.json`, e `hivecode doctor --atualizar [--aplicar]` consultando `/models` com backup `.bak`.
- **Verificação automática pós-edição (Tópico 67):** suporte a `hivecode.json` (`verificacao`, `ambiente.permitir`, `limiteDePassos`), `VerificadorDeProjeto` com rodadas de correção automática e alerta de pacotes externos ausentes no `package.json`.
- **Linha de atividade e grupos recolhidos (Tópico 68):** linha de atividade única acima da entrada, agrupamento recolhível de passos (`Ctrl+O`, `Ctrl+Shift+O`, `/detalhes`) e configuração persistida em `~/.config/hivecode/config.json`.
- **Seleção com mouse e área de transferência (Tópico 70):** seleção na TUI com cópia automática via OSC 52 (com passthrough `tmux` e limite de 100 KB), fallbacks nativos (`wl-copy`, `xclip`, `xsel`, `pbcopy`, `clip.exe`), botão `[copiar]` em blocos de código, `Ctrl+Shift+C` e `/copiar [n]`.
- **Retomada e gerenciamento de sessões (Tópico 71):** migração versionada do SQLite (v2), flags `--continuar`/`-c`, `--retomar <id>`/`-r`, subcomandos `sessoes [--todas] [--json]`, `apagar` e `exportar`, comandos `/renomear`, `/apagar` e `/exportar`, hidratação fiel do histórico e seletor interativo `Ctrl+R`.
- **Animações e temas futuristas (Tópicos 72–73):** relógio compartilhado `useQuadroDeAnimacao` (respeitando `animacoes`, `HIVECODE_SEM_ANIMACAO=1` e `NO_COLOR`), layout quadrado estilo HUD e 4 famílias de paletas (Neon Grid padrão, Terminal Verde, Gelo e Honey, escura e clara) com contraste WCAG ≥ 4,5:1 validado por teste.
- **Instalador Windows, atualização e fumaça real (Tópicos 78–79):** `cli/scripts/instalar.ps1`, `hivecode atualizar [--verificar]`, `SHA256SUMS` na release, Bun fixado em `cli/.bun-version`, fixture `cli/testes/fixtures/projeto-exemplo/` e `make fumaca-real` (orçamento ≤ 10 requisições).

### Alterado
- **Markdown e Diff (Tópicos 74–75):** cabeçalhos H1–H6, inline formatado dentro de tabelas com cálculo por largura visível, listas aninhadas e de tarefas, escapes, blocos de código >40 linhas recolhidos, streaming parcial resiliente e diff por trechos com 3 linhas de contexto, mesclagem, recolhimento de blocos inalterados e diferença por palavras (`Ctrl+G`).
- **`Ctrl+C` seguro e salvamento contínuo (Tópico 69):** máquina de estados (`copiar` → `interromper` → `limpar` → `armar saída 2s` → `sair`), saída imediata em `Ctrl+D`, salvamento assíncrono em fila a cada mensagem e restauração garantida do terminal em sinais.
- **Limite de passos configurável (Tópico 78):** `limiteDePassos` (padrão 20, máximo 100) em `config.json` e `hivecode.json`.

### Corrigido
- **Fallback em 400, 404, 413 e 422 e descarte de texto parcial (Tópico 61):** 404 marca o provedor como `inoperante`, 400/422 entram em espera (ou pulam a requisição em contexto excedido) e `RespostaReiniciada` limpa texto parcial antes da troca de provedor.
- **Chamadas repetidas e falhas seguidas (Tópico 66):** bloqueio de repetição de falhas idênticas, reuso de leituras sem edições, teto de 5 falhas seguidas e sugestões úteis nos erros de ferramenta.
- **Correções do relatório externo (Tópico 77):** `RequisicaoCancelada` não altera o estado do provedor nem registra falha no pool; corrigido loop infinito em avisos de `atalhos.json` (com validação Zod e limite de 64 KB); poda de `node_modules`/`vendor` no autocomplete `@` (<150 ms + debounce 80 ms); normalização de `x-ratelimit-reset` em milissegundos (OpenRouter).
- **Compatibilidade SSE do Gemini (Tópico 79):** aceitos `delta.tool_calls[]` sem `index` e campos de `usage` nulos no streaming SSE.
- **Qualidade de build e testes (Tópico 78):** removidos `entry` redundantes no `knip.json`, eliminados avisos de `act(...)` do React (`bunfig.toml`) e corrigido `trap EXIT` sob `set -u` em `instalar.sh`.

### Segurança
- **Ambiente filtrado e proteção de segredos (Tópico 76):** `construirAmbienteSeguro` remove chaves de provedor e variáveis sensíveis dos subprocessos; binário compilado com `--no-compile-autoload-dotenv`; redação ampliada (base64, hexadecimal, URL-encoded e novos prefixos); comandos sensíveis forçam aprovação interativa com aviso destacado e redação de `alvo`/`detalhe`.
- **Integridade na distribuição (Tópico 78):** `instalar.sh`, `instalar.ps1` e `hivecode atualizar` verificam `SHA256SUMS` e abortam em qualquer divergência.

## [0.1.0] - 2026-04-01

### Adicionado
- Versão inicial do Hivecode CLI (Parte 1 e Parte 2, tópicos 21–60): arquitetura hexagonal em TypeScript + Bun (`core`, `tui`, `executavel`), pool multi-provedor com fallback 429/401, ferramentas de leitura/busca/edição/comando, sistema de permissões, compactação de histórico, sessões SQLite, TUI em OpenTUI + React com abas, painel lateral, markdown, diff, atalhos e build multiplataforma.
