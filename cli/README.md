# Hivecode

Agente de código para o terminal, feito para trabalhar com **vários provedores de IA ao mesmo tempo**. Quando a cota de um provedor acaba, o Hivecode passa sozinho para o próximo e você continua de onde parou.

> **Status: em construção.** Este README descreve o produto planejado. As seções marcadas com 🚧 ainda não existem; o andamento está em `ROADMAP.md` e em `documentation/progresso/`.

---

## O que é

Você descreve o que quer em linguagem natural, e o Hivecode lê o projeto, edita arquivos e roda comandos para fazer, sempre pedindo permissão para o que é arriscado. Funciona no estilo do OpenCode e do Claude Code, com um diferencial: **um pool de provedores com fallback automático**, pensado para quem usa cotas gratuitas e quer parar de esbarrar em "limite atingido".

## Principais recursos

| Recurso | Descrição |
|---|---|
| Pool de provedores | Vários provedores configurados; ao receber limite (429) ou chave inválida, troca para o próximo |
| Reset inteligente | Lê o horário de reset do provedor e só volta a usá-lo depois dele |
| Ferramentas de código | Ler, listar, buscar, editar, escrever arquivos e executar comandos |
| Edição segura | Troca de texto exato, com erro claro se o trecho não existe ou é ambíguo; `/desfazer` |
| `@arquivo` | Cite arquivos e pastas no pedido e o conteúdo vai como contexto |
| Permissões | Regras permitir, negar e perguntar por arquivo e comando |
| Compactação de contexto | Resume o histórico antigo para gastar menos cota |
| Sessões | Retome conversas anteriores |
| Interface no terminal | Temas, markdown, diff, painel, aprovação, abas e atalhos |
| Uso local | Registra por provedor o que foi usado, sem guardar suas conversas |

## Requisitos

- Sistema: Linux, macOS ou Windows
- Para usar o binário: nenhum runtime extra
- Para desenvolver: [Bun](https://bun.sh) 1.x
- Pelo menos **uma chave de API** de um provedor compatível com o formato OpenAI

## Instalação

Binários publicados em GitHub Releases (tags `hivecode-vX.Y.Z`):

```bash
curl -fsSL https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.sh | bash
```

O script detecta o sistema, instala em `~/.local/bin/hivecode` e valida com `hivecode --version`. Guia visual: `/hivecode` no site HiveCode.

Para rodar a partir do código-fonte:

```bash
git clone <url-do-repositorio> hivecode
cd hivecode/cli
bun install
bun run verificar
```

## Configuração

### 1. Chaves de API

Copie o exemplo e preencha só os provedores que você tem:

```bash
cp .env.example .env
```

```env
PROVEDOR_A_CHAVE=cole-aqui
PROVEDOR_B_CHAVE=cole-aqui
```

Os nomes das variáveis seguem o campo `variavelDaChave` de cada provedor em `providers.json`. O `.env` fica **fora do Git** (já está no `.gitignore`) e as chaves **nunca** aparecem em logs, eventos ou mensagens ao modelo.

Alternativa: `~/.config/hivecode/.env`, útil para usar o mesmo conjunto de chaves em vários projetos.

### 2. Provedores (`providers.json`)

Cada provedor é um objeto com:

| Campo | Para que serve |
|---|---|
| `id` | Nome interno |
| `urlBase` | Endereço da API compatível com OpenAI |
| `modelo` | Modelo a usar |
| `variavelDaChave` | Nome da variável no `.env` |
| `prioridade` | Menor número = tentado primeiro |
| `tipoDeCota` | `minuto`, `hora`, `dia`, `mes` ou `credito_unico` |
| `privacidade` | Se o provedor pode treinar com seus dados |
| `ligado` | Se entra no pool |

Provedores cuja política permite treinar com os seus dados vêm **desligados por padrão**. Ligue só se aceitar isso.

Os limites gratuitos mudam com frequência. Confira a cota atual de cada provedor no site dele antes de depender dela.

## Uso 🚧

```bash
hivecode                      # modo interativo
hivecode run "corrija o teste que está falhando"   # um pedido, sem interface
hivecode doctor               # confere chaves, conexão e configuração
hivecode --version
```

### Referenciando arquivos

```
Explique o que @src/pagamento/Cobranca.ts faz e liste os pontos frágeis
```

### Comandos de barra

| Comando | Faz |
|---|---|
| `/modelo` | Troca provedor ou modelo |
| `/provedores` | Mostra o estado do pool (ativo, em espera, esgotado e reset) |
| `/uso` | Uso da sessão por provedor |
| `/limpar` | Limpa o contexto |
| `/nova` | Inicia uma nova sessão limpa |
| `/desfazer` | Reverte as últimas alterações em arquivos |
| `/sessoes` | Lista e retoma sessões |
| `/ajuda` | Mostra comandos e atalhos |
| `/sair` | Encerra |

### Atalhos

Configuráveis via `atalhos.json` no projeto ou em `~/.config/hivecode/atalhos.json`. A lista definitiva aparece em `F1` e `/ajuda`.

| Atalho | Ação |
|---|---|
| `Ctrl+K` | Paleta de comandos |
| `F1` | Ajuda de atalhos |
| `Esc` | Interrompe a resposta / limpa a entrada |
| `Ctrl+T` | Alterna tema claro e escuro |
| `Ctrl+N` | Nova aba |
| `Ctrl+W` | Fechar aba |
| `Ctrl+]` / `Ctrl+[` | Próxima / anterior aba |
| `Ctrl+L` | Trocar modelo |
| `Ctrl+B` | Painel lateral (provedores, uso, arquivos) |
| `s` / `a` / `n` | Aprovar permissão (uma vez / sempre / negar) |
| `↑` / `↓` | Histórico de entradas |

## Segurança

- Leitura e escrita **restritas à pasta do projeto**; caminhos com `..`, links simbólicos e caminhos fora da raiz são negados.
- Ações de risco (escrever, executar comando) pedem aprovação, a menos que você crie uma regra.
- Comandos têm limite de tempo e de saída.
- Chaves nunca vão para logs, eventos nem para o modelo.
- A telemetria local guarda só metadados (provedor, resultado, tokens, horário), nunca o conteúdo das conversas.

## Desenvolvimento

```bash
bun install
bun run verificar     # tsc + biome + dependency-cruiser + knip + testes
bun test
make build            # binário do host
make build-all        # linux/mac/windows para release
make sincronizar-versao V=0.2.0
```

Regras principais (aplicadas por lint, não por boa vontade):

- arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros, 1 classe por arquivo
- sem `any`, sem `console`, sem comentários, sem `export default`
- dependências sempre para dentro: `infra → aplicacao → portas → dominio`

Antes de contribuir, leia `documentation/guias/PARA-IA.md` (curto) e `documentation/guias/Estruturacao.md` (completo). A visão técnica está em `documentation/referencia/DOCUMENTACAO_TECNICA.md`.

## Estrutura

```
hivecode/
├── packages/
│   ├── core/         motor do agente, sem interface
│   ├── tui/          interface de terminal (OpenTUI + React)
│   └── executavel/   monta tudo e inicia
├── documentation/    guias, referência e progresso
├── scripts/
├── ROADMAP.md
└── Makefile
```

## Roadmap

O plano está em 40 tópicos, divididos em duas partes: fundação, motor e ferramentas, depois recursos do agente, interface e distribuição. Veja `ROADMAP.md`.

## Licença

Veja `LICENSE`.
