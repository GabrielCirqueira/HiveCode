# Hivecode

> Espelho de `cli/README.md` (tópico 59). Guia técnico: [DOCUMENTACAO_TECNICA.md](DOCUMENTACAO_TECNICA.md).


Agente de código para o terminal, feito para trabalhar com **vários provedores de IA ao mesmo tempo**. Quando a cota de um provedor acaba, o Hivecode passa sozinho para o próximo e você continua de onde parou.

> Andamento: `ROADMAP.md` e `documentation/progresso/`. Guia visual de instalação: `/hivecode` no site HiveCode.

---

## O que é

Você descreve o que quer em linguagem natural, e o Hivecode lê o projeto, edita arquivos e roda comandos para fazer, sempre pedindo permissão para o que é arriscado. Funciona no estilo do OpenCode e do Claude Code, com um diferencial: **um pool de provedores com fallback automático**, pensado para quem usa cotas gratuitas e quer parar de esbarrar em "limite atingido".

## Principais recursos

| Recurso | Descrição |
|---|---|
| Pool de provedores | Vários provedores; ao receber limite (429) ou chave inválida, troca para o próximo |
| Reset inteligente | Lê o horário de reset do provedor e só volta a usá-lo depois dele |
| Ferramentas de código | Ler, listar, buscar, editar, escrever arquivos e executar comandos |
| Edição segura | Troca de texto exato; `/desfazer` reverte |
| `@arquivo` | Cite arquivos e pastas no pedido |
| Permissões | Regras permitir, negar e perguntar |
| Compactação de contexto | Resume o histórico antigo para gastar menos cota |
| Sessões | Retome conversas anteriores |
| Interface no terminal | Temas, markdown, diff, painel, aprovação, abas e atalhos |
| Uso local | Registra por provedor o que foi usado, sem guardar conversas |

## Requisitos

- Sistema: Linux, macOS ou Windows
- Para usar o binário: nenhum runtime extra
- Para desenvolver: [Bun](https://bun.sh) 1.x
- Pelo menos **uma chave de API** de um provedor compatível com o formato OpenAI

## Instalação

```bash
curl -fsSL https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.sh | bash
```

O script detecta o sistema, instala em `~/.local/bin/hivecode` e valida com `hivecode --version`.

Código-fonte:

```bash
git clone <url-do-repositorio> hivecode
cd hivecode/cli
bun install
bun run verificar
```

## Configuração

### 1. Chaves de API

```bash
cp .env.example .env
```

Preencha as variáveis de `variavelDaChave` em `providers.json` (ex.: `GROQ_API_KEY`). Alternativa global: `~/.config/hivecode/.env`.

### 2. Provedores (`providers.json`)

| Campo | Para que serve |
|---|---|
| `id` | Nome interno |
| `urlBase` | API compatível com OpenAI |
| `modelo` | Modelo a usar |
| `variavelDaChave` | Nome da variável no `.env` |
| `prioridade` | Menor número = tentado primeiro |
| `tipoDeCota` | `minuto`, `hora`, `dia`, `mes` ou `credito_unico` |
| `privacidade` | Se o provedor pode treinar com seus dados |
| `ligado` | Se entra no pool |

Provedores que podem treinar com dados vêm **desligados por padrão**.

## Uso

```bash
hivecode                      # modo interativo (TUI)
hivecode run "corrija o teste que está falhando"
hivecode doctor               # chaves, providers.json e conexão
hivecode doctor --offline     # só valida presença de chaves
hivecode logs                 # último log local
hivecode --version
```

### Exemplos

```
Explique o que @src/pagamento/Cobranca.ts faz e liste os pontos frágeis
```

```
hivecode run "adicione um teste para a função calcularTotal"
```

### Comandos de barra

| Comando | Faz |
|---|---|
| `/modelo` | Troca provedor ou modelo |
| `/provedores` | Estado do pool |
| `/uso` | Uso da sessão por provedor |
| `/limpar` | Limpa o contexto |
| `/nova` | Reinicia a sessão da aba atual |
| `/desfazer` | Reverte as últimas alterações |
| `/sessoes` | Lista e retoma sessões |
| `/tema` | Alterna ou define tema |
| `/ajuda` | Comandos e atalhos |
| `/sair` | Encerra |

### Atalhos

Configuráveis via `atalhos.json` (projeto ou `~/.config/hivecode/`). Lista completa em `F1`.

| Atalho | Ação |
|---|---|
| `Ctrl+K` | Paleta de comandos |
| `F1` | Ajuda de atalhos |
| `Esc` | Interrompe a resposta |
| `Ctrl+T` | Tema claro/escuro |
| `Ctrl+N` | Nova aba |
| `Ctrl+W` | Fechar aba |
| `Ctrl+]` / `Ctrl+[` | Próxima / anterior aba |
| `Ctrl+L` | Trocar modelo |
| `Ctrl+B` | Painel lateral |
| `s` / `a` / `n` | Aprovar permissão |

## Segurança

- Leitura e escrita restritas à pasta do projeto
- Ações de risco pedem aprovação (salvo regra)
- Chaves nunca vão para logs, eventos nem para o modelo
- Telemetria local só com metadados (provedor, resultado, tokens, horário)

## Desenvolvimento

```bash
bun install
bun run verificar
bun test
make fumaca
make build
make build-all
make sincronizar-versao V=0.2.0
make progresso
```

Regras (lint): arquivo ≤ 200, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros; sem `any`/`console`/`export default`; camadas `infra → aplicacao → portas → dominio`.

Antes de contribuir: `cli/PARA-IA-cli.md`, `cli/Estruturacao-cli.md`, `cli/CHECKLIST_FINAL.md`. Visão técnica: `documentation/cli_hivecode/DOCUMENTACAO_TECNICA.md`.

## Estrutura

```
cli/
├── packages/
│   ├── core/         motor do agente
│   ├── tui/          OpenTUI + React
│   └── executavel/   composição e CLI
├── scripts/          instalar.sh, sincronizar-versao.ts
├── PARA-IA-cli.md
├── CHECKLIST_FINAL.md
└── Makefile
```

## Roadmap

Tópicos 21–60 em `ROADMAP.md`; progresso em `documentation/progresso/`.

## Licença

Veja `LICENSE`.
