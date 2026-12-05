# Hivecode

Agente de código para o terminal, feito para trabalhar com **vários provedores de IA ao mesmo tempo**. Quando a cota de um provedor acaba ou um provedor falha no meio da tarefa, o Hivecode troca sozinho para o próximo sem perder o trabalho em andamento.

> Guia técnico completo: [DOCUMENTACAO_TECNICA.md](../documentation/cli_hivecode/DOCUMENTACAO_TECNICA.md) · Temas: [temas/README.md](../documentation/cli_hivecode/temas/README.md) · Fumaça real: [ROTEIRO_FUMACA.md](../documentation/cli_hivecode/ROTEIRO_FUMACA.md) · Histórico de versões: [CHANGELOG.md](CHANGELOG.md).

---

## Principais recursos

| Recurso | Descrição |
|---|---|
| Pool resiliente de provedores | Fallback automático em 429, 400, 404, 413, 422, 401/403 e quedas de rede, com provedor fixo na sessão e descarte de texto parcial |
| Compatibilidade multi-provedor | Suporte a `thought_signature` do Gemini, `suportaFerramentas`, estimativa de tokens e janela deslizante de 60 s |
| Diagnóstico e atualização | `hivecode doctor --ferramentas`, `doctor --atualizar [--aplicar]` e `hivecode atualizar [--verificar]` com SHA256 |
| Verificação pós-edição | `hivecode.json` executa comandos de verificação após edições e solicita correção automática ao modelo |
| Sessões persistentes | Salvamento contínuo em SQLite (v2), retomada com `-c` / `-r`, seletor `Ctrl+R`, busca por prefixo e exportação Markdown |
| Interface futurista (TUI) | Layout quadrado, 4 famílias de temas (Neon Grid, Terminal Verde, Gelo, Honey) com WCAG ≥ 4,5:1, linha de atividade e grupos recolhidos |
| Markdown e Diff | H1–H6, inline em tabelas, blocos >40 linhas recolhidos, diff por trechos (3 linhas de contexto) e diff por palavras |
| Mouse e área de transferência | Seleção com mouse, cópia automática via OSC 52 (`tmux`/SSH) + fallbacks nativos, `[copiar]` em código e `/copiar [n]` |
| Segurança por padrão | Ambiente filtrado em comandos (`construirAmbienteSeguro`), bloqueio de `.env*`, redação forte e aprovação obrigatória em comandos sensíveis |

## Requisitos

- Sistema: Linux, macOS ou Windows
- Para usar o binário: nenhum runtime extra
- Para desenvolver: [Bun](https://bun.sh) (versão fixada em `cli/.bun-version`)
- Pelo menos **uma chave de API** de um provedor compatível com o formato OpenAI

## Instalação

**Linux / macOS / Git Bash (com verificação SHA256):**

```bash
curl -fsSL https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.sh | bash
```

**Windows (PowerShell, com verificação SHA256):**

```powershell
irm https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.ps1 | iex
```

Para fixar uma versão específica: `HIVECODE_VERSAO=0.2.0 curl -fsSL ... | bash`. Para atualizar depois: `hivecode atualizar` (ou `hivecode atualizar --verificar`).

## Configuração

### 1. Chaves de API

```bash
mkdir -p ~/.config/hivecode
cp .env.example ~/.config/hivecode/.env
chmod 600 ~/.config/hivecode/.env
```

Preencha as variáveis de `variavelDaChave` do `providers.json` (ex.: `GROQ_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`).

### 2. Provedores (`providers.json`)

Pode ficar no projeto ou em `~/.config/hivecode/providers.json`. Campos principais: `id`, `urlBase`, `modelo`, `variavelDaChave`, `prioridade`, `tipoDeCota`, `privacidade`, `ligado`, `suportaFerramentas`, `qualidade`, `limiteDeTokensPorRequisicao` e `limiteDeTokensPorMinuto`. Provedores que podem treinar com dados vêm **desligados por padrão**.

### 3. Preferências do usuário (`~/.config/hivecode/config.json`)

```json
{
  "tema": "neon",
  "modoDeFerramentas": "resumido",
  "animacoes": "completas",
  "mouse": true,
  "copiarAoSelecionar": true,
  "limiteDePassos": 20
}
```

Desative animações também via `HIVECODE_SEM_ANIMACAO=1` ou `NO_COLOR=1`.

### 4. Verificação por projeto (`hivecode.json`)

```json
{
  "verificacao": {
    "comandos": ["bun run verificar"],
    "rodadasDeCorrecao": 2,
    "timeoutSegundos": 60
  },
  "ambiente": {
    "permitir": ["VARIAVEL_PUBLICA"]
  },
  "limiteDePassos": 20
}
```

## Uso (CLI)

```bash
hivecode                                # abre a TUI no diretório atual
hivecode -c                             # retoma a última sessão deste diretório (--continuar)
hivecode -r <id>                        # retoma sessão por id ou prefixo único (--retomar)
hivecode sessoes [--todas] [--json]     # lista sessões salvas
hivecode sessoes apagar <id>            # remove uma sessão
hivecode sessoes exportar <id> [arq.md] # exporta conversa em Markdown
hivecode run "corrija o teste"          # executa pedido pontual sem TUI
hivecode doctor                         # valida chaves, providers.json e conexão
hivecode doctor --ferramentas           # testa 2 rodadas de ferramentas e salva capacidades.json
hivecode doctor --atualizar [--aplicar] # busca modelos atuais e aplica com backup .bak
hivecode doctor --offline               # valida apenas presença de chaves locais
hivecode atualizar [--verificar]        # verifica ou instala a última release estável (SHA256)
hivecode logs                           # lê o último log local
hivecode --version                      # exibe a versão instalada
```

### Comandos de barra (na TUI)

| Comando | Ação |
|---|---|
| `/modelo [id\|auto]` | Fixa um provedor na sessão ou volta para seleção automática |
| `/provedores` | Estado do pool, qualidade, limites e janela de tokens |
| `/uso` | Uso da sessão por provedor |
| `/detalhes` | Alterna visualização de ferramentas entre resumida e completa |
| `/copiar [n]` | Copia as últimas `n` respostas do assistente em Markdown |
| `/tema [neon\|verde\|gelo\|honey\|claro\|escuro]` | Troca a família ou variante do tema e salva em `config.json` |
| `/sessoes` | Lista e retoma sessões salvas |
| `/renomear <titulo>` | Renomeia a sessão atual |
| `/exportar [arquivo.md]` | Exporta a sessão atual em Markdown |
| `/apagar [id]` | Remove uma sessão salva |
| `/desfazer` | Reverte as últimas alterações de arquivo |
| `/limpar` / `/nova` | Limpa o contexto ou inicia nova conversa na aba |
| `/ajuda` / `/sair` | Lista comandos/atalhos ou encerra com segurança |

### Atalhos de teclado

Configuráveis via `atalhos.json` (projeto ou `~/.config/hivecode/`). Lista completa em `F1`.

| Atalho | Ação |
|---|---|
| `Ctrl+C` | Copiar seleção → interromper resposta → limpar entrada → 2× em 2 s sai com segurança |
| `Ctrl+Shift+C` | Copiar seleção para a área de transferência |
| `Ctrl+D` | Sair imediatamente com entrada vazia |
| `Esc` | Fechar sugestões, limpar entrada ou interromper resposta |
| `Ctrl+R` | Abrir seletor de sessões salvas (`Tab` alterna diretório atual/todos) |
| `Ctrl+O` / `Ctrl+Shift+O` | Expandir/recolher último grupo ou todos os grupos de ferramentas |
| `Ctrl+G` | Alternar visualização de diff (unificado / lado a lado) |
| `Ctrl+K` | Paleta de comandos |
| `Ctrl+B` | Painel lateral (provedores, uso e arquivos) |
| `Ctrl+T` | Alternar variante claro/escuro do tema atual |
| `Ctrl+N` / `Ctrl+W` | Nova aba / fechar aba |
| `Ctrl+]` / `Ctrl+[` | Próxima / anterior aba |
| `Ctrl+L` | Trocar modelo |
| `F1` | Ajuda de atalhos |
| `s` / `a` / `n` | Aprovar permissão (uma vez / sempre / negar) |

## Segurança

- Leitura e escrita restritas à raiz do projeto; `.env` e `.env.*` bloqueados.
- Comandos rodam com ambiente filtrado (sem chaves de provedor nem tokens/segredos) e comandos sensíveis exigem aprovação explícita com aviso.
- Chaves nunca aparecem em logs, eventos, diálogos nem no modelo (redação direta, base64, hex e URL-encoded).
- Binário compilado com `--no-compile-autoload-dotenv` e instalado com verificação `SHA256`.

## Desenvolvimento

```bash
bun install --frozen-lockfile
bun run verificar         # tsc + biome + depcruise + knip + bun test
make fumaca               # testes automatizados de fumaça e regressão
make fumaca-real          # validação real com chaves (máx. 10 reqs, nunca no CI)
make build                # binário do host em dist/hivecode
make build-all            # binários Linux, macOS e Windows
make sincronizar-versao V=0.2.0
make progresso
```

Antes de contribuir, leia `cli/PARA-IA-cli.md`, `cli/Estruturacao-cli.md` e `cli/CHECKLIST_FINAL.md`.

## Licença

Veja `LICENSE`.
