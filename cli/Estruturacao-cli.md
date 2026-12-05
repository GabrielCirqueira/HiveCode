# Estruturação do Hivecode — Padrão de Projeto (TypeScript + Bun)

Guia de padronização do Hivecode, o CLI de agente de código (`cli/` dentro do monorepo). Vale **só para o Hivecode**. A retaguarda (Symfony + React) segue o `Estruturação.md` dela. O objetivo é o mesmo: código previsível, pequeno, sem gambiarra e fácil de entender por quem chega depois.

> Regra de ouro: **cada arquivo faz uma coisa, cada função faz um passo, e uma regra de lint ou de dependência barra a violação antes do commit.** Quando o guia e o código discordam, o código está errado.

---

## Sumário

1. Stack
2. Arquitetura (hexagonal em 4 camadas)
3. Estrutura de pastas
4. Nomenclatura
5. Limites mensuráveis (anti-gambiarra)
6. Domínio
7. Portas (interfaces)
8. Aplicação (o motor do agente)
9. Ferramentas (tools)
10. Provedores e pool de fallback
11. Configuração e sincronização com a retaguarda
12. Uso e telemetria
13. Eventos
14. Erros e Result
15. Validação com zod
16. Permissões e segurança
17. Contexto e compactação do histórico
18. Interface de terminal (TUI)
19. Testes
20. Ferramentas de enforcement
21. Monorepo e contrato com a retaguarda
22. Checklist de PR
23. Referências

---

## 1. Stack

| Item | Escolha | Observação |
|---|---|---|
| Runtime | Bun | Também compila para binário único |
| Linguagem | TypeScript 6.0.x | **Fixar na 6.** O dependency-cruiser ainda não suporta TS 7 |
| Validação | zod | Config, argumentos de ferramenta, respostas da API |
| TUI | OpenTUI (`@opentui/react`) | Só no pacote `tui` |
| Lint e formato | Biome 2.x | Limites de tamanho e complexidade |
| Arquitetura | dependency-cruiser | Barra import proibido e ciclo |
| Código morto | knip | Arquivo, export e dependência sem uso |
| Testes | `bun test` | Com fakes das portas, sem rede |
| Cliente LLM | `fetch` próprio, formato OpenAI-compatível | Um adaptador cobre quase todos os provedores |

Regras de `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`.

---

## 2. Arquitetura (hexagonal em 4 camadas)

A direção das dependências é **sempre para dentro**:

```
infra  ──►  aplicacao  ──►  portas  ──►  dominio
```

| Camada | O que é | Pode importar |
|---|---|---|
| `dominio` | Tipos e regras puras (Mensagem, ChamadaDeFerramenta, Erro de domínio) | Nada de fora |
| `portas` | Interfaces: tudo que toca o mundo externo | `dominio` e `zod` |
| `aplicacao` | Casos de uso: o loop do agente, pool, expansão de `@arquivo`, compactação | `dominio`, `portas` |
| `infra` | Implementações reais: HTTP, disco, shell, SQLite, relógio | `dominio`, `portas` |

Duas regras que não têm exceção:

- `aplicacao` **nunca** importa `infra`, e `infra` **nunca** importa `aplicacao`. Quem junta as duas é a **raiz de composição** (`executavel`).
- Nenhuma classe da `aplicacao` chama `fetch`, `fs`, `process` ou `Bun` direto. Tudo passa por uma porta recebida no construtor.

Por quê: o motor roda igual com o provedor real ou com um fake de teste, e amanhã a mesma engine serve uma interface web sem reescrever nada.

---

## 3. Estrutura de pastas

```
cli/
├── package.json                  workspaces
├── tsconfig.json
├── biome.json
├── .dependency-cruiser.cjs
├── knip.json
├── .gitignore                    obrigatório (o Biome lê dele)
└── packages/
    ├── core/                     o motor, sem UI
    │   └── src/
    │       ├── index.ts          única API pública do pacote
    │       ├── dominio/
    │       ├── portas/
    │       ├── aplicacao/
    │       │   ├── agente/
    │       │   ├── pool/
    │       │   ├── contexto/
    │       │   └── permissoes/
    │       ├── infra/
    │       │   ├── provedores/
    │       │   ├── ferramentas/
    │       │   ├── configuracao/
    │       │   ├── uso/
    │       │   └── sistema/
    │       └── suporte-de-testes/
    ├── tui/                      OpenTUI + React, só apresentação
    │   └── src/
    └── executavel/               raiz de composição e ponto de entrada
        └── src/principal.ts
```

### Onde colocar cada arquivo

| Preciso criar... | Pasta | Exemplo |
|---|---|---|
| Tipo de dado puro | `core/src/dominio/` | `Mensagem.ts` |
| Erro esperado do domínio | `core/src/dominio/erros/` | `LimiteDoProvedorAtingido.ts` |
| Contrato de algo externo | `core/src/portas/` | `ClienteDeProvedor.ts` |
| Loop do agente | `core/src/aplicacao/agente/` | `LoopDoAgente.ts` |
| Pool com fallback | `core/src/aplicacao/pool/` | `PoolDeProvedores.ts` |
| Regra de compactação | `core/src/aplicacao/contexto/` | `CompactadorDeHistorico.ts` |
| Decisão de permissão | `core/src/aplicacao/permissoes/` | `AvaliadorDePermissao.ts` |
| Chamada HTTP a provedor | `core/src/infra/provedores/` | `ClienteOpenAiCompativel.ts` |
| Ferramenta concreta | `core/src/infra/ferramentas/` | `FerramentaEditarArquivo.ts` |
| Ler config do disco ou da API | `core/src/infra/configuracao/` | `FonteDeConfiguracaoEmArquivo.ts` |
| Gravar uso | `core/src/infra/uso/` | `RegistradorDeUsoSqlite.ts` |
| Tela, componente, atalho | `tui/src/` | `PainelDeConversa.tsx` |
| Montar tudo e iniciar | `executavel/src/principal.ts` | — |
| Falso para teste | `core/src/suporte-de-testes/` | `ClienteDeProvedorFalso.ts` |

Teste fica **ao lado** do arquivo: `FerramentaEditarArquivo.test.ts`.

---

## 4. Nomenclatura

Mesma filosofia do backend: **tudo em português, nomes descritivos, sem abreviar**.

| Item | Padrão | Exemplo |
|---|---|---|
| Arquivo de classe, tipo ou interface | PascalCase, igual ao nome exportado | `PoolDeProvedores.ts` |
| Arquivo de funções soltas | camelCase | `expandirArquivos.ts` |
| Pasta | minúsculas, hífen se composto | `suporte-de-testes/` |
| Classe | Substantivo | `LoopDoAgente` |
| Interface (porta) | Substantivo do papel, **sem prefixo `I`** | `ClienteDeProvedor` |
| Implementação | Papel + tecnologia | `ClienteOpenAiCompativel`, `RegistradorDeUsoSqlite` |
| Função | Verbo + objeto | `expandirArquivos`, `calcularEsperaAteReset` |
| Booleano | `eh`, `tem`, `pode` | `ehErroDeLimite`, `podeExecutar` |
| Constante | `MAIUSCULAS_COM_SUBLINHADO` | `LIMITE_MAXIMO_DE_TENTATIVAS` |
| Tipo união de estados | literais em português | `'ok' \| 'limite' \| 'chave_invalida'` |
| Evento | `NomeNoPassado` | `FerramentaExecutada` |
| Erro | Descreve o fato | `ArquivoForaDoProjeto` |

Proibido: `utils.ts`, `helpers.ts`, `common.ts`, `misc.ts`, `manager`, `handler` genérico, `data`, `info`, `tmp`, `x`. Se o nome não diz o que faz, o arquivo está no lugar errado.

Sem comentários no código. Se precisa de comentário, o nome ou a função está ruim: renomeie ou extraia.

---

## 5. Limites mensuráveis (anti-gambiarra)

Isto é o coração do guia. Tudo abaixo é **erro de lint**, não sugestão. Foi testado com o Biome 2.6.

| Limite | Valor | Regra do Biome | Grupo |
|---|---|---|---|
| Linhas por arquivo | 200 | `noExcessiveLinesPerFile` | `style` |
| Linhas por função | 40 | `noExcessiveLinesPerFunction` | `complexity` |
| Complexidade cognitiva | 10 | `noExcessiveCognitiveComplexity` | `complexity` |
| Parâmetros por função | 4 | `useMaxParams` | `complexity` |
| Classes por arquivo | 1 | `noExcessiveClassesPerFile` | `style` |
| `any` | proibido | `noExplicitAny` | `suspicious` |
| `!` (non-null) | proibido | `noNonNullAssertion` | `style` |
| `@ts-ignore` | proibido | `noTsIgnore` | `suspicious` |
| `console.*` | proibido | `noConsole` | `suspicious` |
| `else` depois de `return` | proibido | `noUselessElse` | `style` |
| `export default` | proibido | `noDefaultExport` | `style` |
| `export *` | proibido | `noReExportAll` | `performance` |
| Barrel file | só `index.ts` de pacote | `noBarrelFile` | `performance` |
| `process.env` | só em `infra/configuracao` e `executavel` | `noProcessEnv` | `style` |

Como cumprir sem sofrer:

- **Função passou de 40 linhas ou 10 de complexidade:** extraia passos com nome. O corpo vira uma lista de chamadas legível.
- **Mais de 4 parâmetros:** crie um tipo objeto (`type OpcoesDe...`) e receba um só.
- **Arquivo passou de 200 linhas:** quase sempre são duas responsabilidades. Divida por papel, não por tamanho.
- **Precisa de `any`:** use `unknown` e valide com zod.
- **Precisa de `!`:** faça a guarda (`if (!x) return ...`) e deixe o TS estreitar o tipo.
- **Guard clauses** primeiro, ordenadas pelo custo de verificação (mesma regra do backend), `return` cedo, sem aninhar `if` em `if`.

Exceções permitidas (já no `biome.json`): `index.ts` de pacote pode ser barrel; `*.test.ts` ignora limite de linhas de função e de arquivo.

Nenhum outro afrouxamento. Aumentar um limite exige decisão registrada no PR.

---

## 6. Domínio

Só tipos e funções puras. Sem I/O, sem classe com estado escondido.

```ts
export type PapelDaMensagem = 'sistema' | 'usuario' | 'assistente' | 'ferramenta'

export type Mensagem = {
  readonly papel: PapelDaMensagem
  readonly conteudo: string
}
```

Regras:

- Tudo `readonly`. Dado de domínio não muda, gera-se um novo.
- União discriminada em vez de `boolean` + campos opcionais:

```ts
export type ResultadoDaFerramenta =
  | { readonly tipo: 'sucesso'; readonly saida: string }
  | { readonly tipo: 'falha_esperada'; readonly motivo: string }
```

- Valores mágicos viram constante nomeada.
- O domínio não importa nada (barrado pelo dependency-cruiser).

---

## 7. Portas (interfaces)

Uma porta por papel externo. Pequena, estável, nomeada pelo que o motor precisa, **não** pela tecnologia.

```ts
export interface ClienteDeProvedor {
  readonly id: string
  conversar(pedido: PedidoDeConversa): Promise<RespostaDeConversa>
}

export interface Ferramenta<Argumentos> {
  readonly nome: string
  readonly descricao: string
  readonly esquema: ZodType<Argumentos>
  executar(argumentos: Argumentos, contexto: ContextoDeExecucao): Promise<ResultadoDaFerramenta>
}
```

Portas previstas: `ClienteDeProvedor`, `Ferramenta`, `FonteDeConfiguracao`, `RegistradorDeUso`, `RepositorioDeSessao`, `Relogio`, `SistemaDeArquivos`, `ExecutorDeComandos`, `BarramentoDeEventos`.

Regras:

- Interface com mais de ~6 métodos está fazendo coisa demais: divida.
- `Relogio` e `SistemaDeArquivos` existem para o teste controlar tempo e disco. Não chame `Date.now()` nem `fs` fora da `infra`.
- Porta só importa `dominio` e `zod`.

---

## 8. Aplicação (o motor do agente)

### Loop do agente

Uma classe, dependências **no construtor**, sem singleton, sem estado global.

```ts
export class LoopDoAgente {
  constructor(private readonly dependencias: DependenciasDoLoop) {}

  async executar(entrada: string): Promise<void> {
    const historico = await this.prepararHistorico(entrada)
    for (let passo = 0; passo < LIMITE_DE_PASSOS; passo++) {
      const resposta = await this.pedirResposta(historico)
      if (!resposta.chamadas.length) return this.finalizar(resposta)
      await this.executarChamadas(resposta.chamadas, historico)
    }
    throw LimiteDePassosExcedido.criar(LIMITE_DE_PASSOS)
  }
}
```

Regras:

- **Todo laço tem teto.** `LIMITE_DE_PASSOS`, tentativas de retry, tempo de comando. Nada de `while (true)` sem saída.
- O loop só orquestra: pedir resposta, executar chamadas, anexar resultado. Cada passo é um método pequeno ou uma função própria.
- Argumentos de ferramenta vêm do modelo e **nunca são confiáveis**: validar com zod antes de executar.
- Falha esperada de ferramenta (arquivo não existe, texto não encontrado) **volta como mensagem para o modelo**, que se corrige. Não derruba o programa.
- Expansão de `@arquivo` é uma função pura em `aplicacao/agente/expandirArquivos.ts` (texto entra, texto sai), com o leitor de arquivo vindo por porta.

---

## 9. Ferramentas (tools)

Ferramentas concretas ficam em `infra/ferramentas/`, **uma por arquivo**, implementando `Ferramenta<A>`. O registro (`RegistroDeFerramentas`) fica na `aplicacao` e só conhece a interface.

Conjunto mínimo: `lerArquivo`, `editarArquivo`, `escreverArquivo`, `listarArquivos`, `buscarTexto`, `executarComando`.

### Regras da `editarArquivo`

- Troca de texto exato: `caminho`, `textoAntigo`, `textoNovo`.
- **0 ocorrências** → falha esperada com mensagem clara ("texto não encontrado, releia o arquivo").
- **Mais de 1 ocorrência** → falha esperada ("encontrado N vezes, inclua mais contexto").
- Só edita arquivo que o agente leu antes na sessão.
- Caminho resolvido e checado: **fora da raiz do projeto é erro** (`ArquivoForaDoProjeto`).

### Regras gerais

- Todo resultado tem tamanho máximo (`TAMANHO_MAXIMO_DA_SAIDA`). Passou disso, trunca com aviso explícito ao modelo.
- `executarComando` tem timeout, limite de saída e passa pela camada de permissão.
- Descrição da ferramenta é parte do contrato com o modelo: curta, no imperativo, com exemplo de uso correto.

---

## 10. Provedores e pool de fallback

Quase todo provedor fala o formato OpenAI. Por isso:

- **Um** `ClienteOpenAiCompativel` (URL base + chave + modelo) cobre a maioria.
- Provedor com particularidade ganha seu **próprio** adaptador em `infra/provedores/`, sem `if (provedor === 'x')` espalhado.

### Pool

`PoolDeProvedores` na `aplicacao/pool/` **implementa a mesma porta** `ClienteDeProvedor` (decorator). O loop não sabe que existe pool.

Comportamento:

1. Escolhe o próximo provedor disponível pela ordem de prioridade.
2. Em limite (429): marca em cooldown **até o horário de reset** e tenta o próximo.
3. Em chave inválida: marca como inoperante e avisa.
4. Todos indisponíveis: erro claro (`NenhumProvedorDisponivel`) com a hora do próximo reset.
5. **Teto de tentativas** por pedido.

Regras:

- Ler `retry-after` e `x-ratelimit-*` da resposta em vez de fixar limite no código.
- Horário de reset **sempre em UTC** internamente; converter só na hora de exibir.
- Cada provedor declara no JSON de configuração: tipo de cota (`minuto`, `hora`, `dia`, `mes`, `credito_unico`), `privacidade` (treina com os dados ou não) e prioridade.
- Provedor que treina com dados fica **desligado por padrão** e exige aceite explícito.
- O estado de cooldown fica numa porta (`RepositorioDeEstadoDosProvedores`), não em variável global.

---

## 11. Configuração e sincronização com a retaguarda

```
FonteDeConfiguracao  (porta)
 ├── FonteDeConfiguracaoEmArquivo   (modo local)
 └── FonteDeConfiguracaoDaRetaguarda (modo conta, com cache e ETag)
```

- O motor recebe a configuração **já validada**; não sabe de onde veio.
- Config validada por zod ao carregar. Inválida: falha na partida com mensagem apontando o campo.
- `process.env` só é lido em `infra/configuracao/` e no `executavel`.
- Chaves de API nunca vão para log, evento, mensagem ao modelo nem arquivo de histórico.
- Modo conta: login por dispositivo, token revogável, `GET /api/v1/cli/config` com ETag, `POST /api/v1/cli/usage` em lote. O Hivecode **chama os provedores direto** da máquina do usuário; a retaguarda só guarda configuração e uso.
- Chaves guardadas no chaveiro do sistema quando disponível; em memória durante a execução.
- Sem rede, o Hivecode usa o último cache e segue funcionando.

---

## 12. Uso e telemetria

- Porta `RegistradorDeUso`; implementação local em SQLite e implementação que envia em lote à retaguarda.
- Evento de uso: provedor, modelo, resultado (`ok` | `limite` | `chave_invalida` | `erro`), tokens quando disponíveis, horário UTC, horário de reset quando houver.
- Gravação **nunca** bloqueia nem derruba o loop. Falhou ao registrar: segue e loga.
- Nada de conteúdo de conversa na telemetria, só metadados.

---

## 13. Eventos

O motor emite eventos tipados; a TUI (ou outra UI) escuta. O motor nunca imprime.

```ts
export type EventoDoAgente =
  | { readonly tipo: 'TextoRecebido'; readonly trecho: string }
  | { readonly tipo: 'FerramentaIniciada'; readonly nome: string }
  | { readonly tipo: 'FerramentaConcluida'; readonly nome: string; readonly sucesso: boolean }
  | { readonly tipo: 'ProvedorTrocado'; readonly de: string; readonly para: string }
```

- União discriminada por `tipo`, tratada com `switch` exaustivo.
- Tipo novo de evento obriga a tratar em todo consumidor (o compilador avisa).

---

## 14. Erros e Result

Dois tipos de problema, dois tratamentos:

| Tipo | Exemplo | Tratamento |
|---|---|---|
| **Esperado** | Texto não achado na edição, limite do provedor, comando negado | Retorna valor (união ou `Result`), vira mensagem ao modelo ou aviso ao usuário |
| **Inesperado** | Bug, disco cheio, config corrompida | `throw` de erro tipado, sobe até o `executavel`, que mostra e encerra com código ≠ 0 |

Regras:

- Erros são classes pequenas com **fábrica estática descritiva** (como nas exceptions do backend): `ArquivoForaDoProjeto.noCaminho(caminho)`.
- Proibido `catch` vazio ou que só faz `console.log`.
- Proibido `throw 'texto'`; sempre `Error` tipado.
- Mensagem de erro diz **o que houve e o que fazer**.
- `try/catch` fica nas bordas (infra e raiz), não espalhado na aplicação.

---

## 15. Validação com zod

Valide em **toda fronteira** onde o dado não é seu:

| Fronteira | Esquema |
|---|---|
| Arquivo e API de configuração | `EsquemaDaConfiguracao` |
| Argumentos que o modelo envia a uma ferramenta | `esquema` de cada `Ferramenta` |
| Resposta HTTP de provedor e da retaguarda | esquema da resposta |

- O tipo TS é **derivado** do esquema (`z.infer`), nunca escrito duas vezes.
- Dentro do motor, dado já validado não é revalidado.
- Falha de validação de ferramenta vira mensagem ao modelo com os campos errados.

---

## 16. Permissões e segurança

- Ação de risco (escrever arquivo, executar comando) passa por `AvaliadorDePermissao` na `aplicacao/permissoes/`.
- Regras `permitir`, `negar`, `perguntar` por padrão de caminho ou comando. Regra mais específica vence; sem regra, **pergunta**.
- Leitura e escrita **restritas à raiz do projeto**. Caminho com `..`, link simbólico para fora ou absoluto fora da raiz é negado.
- Comando com timeout, saída limitada e diretório de trabalho fixo.
- Aprovação do usuário chega pela porta `SolicitadorDeAprovacao`, implementada pela TUI. O motor não conhece terminal.
- Nunca ecoar chave, token ou conteúdo de `.env` em saída de ferramenta: filtrar.

---

## 17. Contexto e compactação do histórico

O histórico inteiro vai de novo a cada requisição, então ele consome cota.

- `CompactadorDeHistorico` em `aplicacao/contexto/` decide **quando** e **como** resumir.
- Etapas, da mais barata à mais cara: truncar resultado de ferramenta antigo → resumir trechos antigos → descartar o que passou do limite.
- Mensagem de sistema e últimas N trocas **nunca** são compactadas.
- O limite vem da configuração do modelo, não de número fixo no código.
- Compactação com teste: entrada grande, saída dentro do limite, mensagens protegidas intactas.

---

## 18. Interface de terminal (TUI)

- Pacote `tui` **só apresenta**: renderiza eventos e envia entrada. Zero regra de negócio.
- Só importa a API pública de `@cli/core` (barrado por regra: importar `core/src/...` direto é erro, e o `exports` do pacote bloqueia import profundo).
- Componentes pequenos (mesmos limites de 200 linhas e 40 por função), um por arquivo, em PascalCase.
- Estado de UI em hooks próprios; nada de estado de domínio na tela.
- Sem `console.log`: saída só pelos componentes.
- Troca de UI (web futura) = novo pacote que consome o mesmo `core`.

---

## 19. Testes

**Diferente do backend, aqui teste é obrigatório** para o núcleo. O motor lida com dinheiro de cota e edita arquivo de verdade: erro silencioso custa caro.

| O que | Obrigatório |
|---|---|
| `editarArquivo` (0, 1 e várias ocorrências, fora da raiz) | Sim |
| `PoolDeProvedores` (429, reset, chave inválida, todos esgotados, teto) | Sim |
| `expandirArquivos` | Sim |
| `CompactadorDeHistorico` | Sim |
| `AvaliadorDePermissao` | Sim |
| `LoopDoAgente` (com cliente falso: termina, executa ferramenta, respeita teto) | Sim |
| Esquemas de config | Sim |
| Componentes da TUI | Opcional |

Regras:

- Teste usa **fakes das portas** de `suporte-de-testes/`, nunca rede nem disco real fora de diretório temporário.
- Relógio injetado: teste de reset não espera tempo de verdade.
- Um comportamento por teste; nome diz o comportamento: `troca_para_o_proximo_provedor_quando_recebe_limite`.
- Bug corrigido ganha teste que falha antes da correção.
- `*.test.ts` ao lado do arquivo testado.

---

## 20. Ferramentas de enforcement

O guia só vale se a máquina cobrar. Tudo roda no `make` ou script único e no hook de commit.

| Ferramenta | O que cobra | Comando |
|---|---|---|
| `tsc --noEmit` | Tipos estritos, import profundo bloqueado | `bunx tsc -p tsconfig.json` |
| Biome | Limites da seção 5, formatação, `any`, `console` | `bunx biome check .` |
| dependency-cruiser | Direção das camadas, sem ciclo, TUI só na API pública | `bunx depcruise packages` |
| knip | Arquivo, export e dependência sem uso | `bunx knip` |
| `bun test` | Testes do núcleo | `bun test` |

Gate único (equivalente ao `make lint-all` do backend): `bun run verificar` roda os cinco em sequência e falha no primeiro erro. O hook de pré-commit (Husky) roda `tsc` + `biome check`; o CI roda tudo.

### Regras do dependency-cruiser (testadas)

| Regra | Barra |
|---|---|
| `sem-dependencia-circular` | Qualquer ciclo |
| `dominio-nao-importa-nada-de-fora` | `dominio` importando outra camada |
| `portas-so-importam-dominio` | `portas` importando `aplicacao` ou `infra` |
| `aplicacao-nao-importa-infra` | Motor acoplado a implementação |
| `infra-nao-importa-aplicacao` | Implementação puxando caso de uso |
| `nucleo-nao-conhece-interface-nem-executavel` | `core` importando `tui` ou `executavel` |
| `tui-so-usa-api-publica-do-nucleo` | TUI entrando em `core/src/...` |
| `codigo-de-producao-nao-importa-teste` | Produção usando `suporte-de-testes` |

### Pegadinhas já encontradas

- **TypeScript 7 quebra o dependency-cruiser.** Fixar `typescript@6.0.3`.
- **Biome com `vcs.useIgnoreFile` exige `.gitignore`** na raiz; sem ele, o Biome nem roda.
- No Biome 2.6, `noExcessiveLinesPerFile` e `noExcessiveClassesPerFile` estão no grupo `style` (não em `complexity`), e `recommended: true` foi trocado por `preset: "recommended"`.
- No knip, declare `entry` apenas onde necessário (`scripts/*.ts` e `packages/executavel/src/principal.ts`).
- **Lições da Parte 3:** erros sempre orientam o que fazer; nunca descartar trabalho ao trocar de provedor (`RespostaReiniciada` limpa apenas texto parcial); cancelamento (`RequisicaoCancelada`) nunca envenena o pool; todo laço/travessia tem teto; subprocessos usam ambiente filtrado (`construirAmbienteSeguro`); animações rodam apenas em componentes memoizados isolados; `TemaDoHivecode` é a única fonte de cores e bordas.

---

## 21. Monorepo e contrato com a retaguarda

- **Não confundir com a pasta `cli/` do template Catalyst-Skeleton**, que guarda executáveis utilitários do projeto. O Hivecode vive em `cli/`, não lê nem altera `cli/`, e os lints e configs dele (`tsconfig`, `biome.json`, `.dependency-cruiser.cjs`, `knip.json`) ficam dentro de `cli/`, sem mexer nos da raiz do template.
- `cli/` é independente: próprio `package.json`, `tsconfig`, lint e build. A retaguarda não importa nada dele e vice-versa.
- **Contrato = OpenAPI** gerado pelo Symfony (NelmioApiDocBundle), API versionada em `/api/v1`. O Hivecode gera o cliente e os tipos a partir dele, **não** compartilha código TS com a retaguarda.
- O Hivecode tolera campo novo desconhecido na resposta (esquema zod sem `strict`) e exige os campos que usa.
- Tags de versão do Hivecode: `hivecode-v1.2.0`. Mudança incompatível de API sobe `/api/v2` e o Hivecode antigo continua funcionando até ser descontinuada.
- Se um dia precisar virar repo separado: `git filter-repo --subdirectory-filter hivecode`.

---

## 22. Checklist de PR

**Estrutura**
- [ ] Arquivo na camada e pasta certas (tabela da seção 3)
- [ ] Nome em português, descritivo, sem `utils`/`helpers`/`manager`
- [ ] Um papel por arquivo; uma classe por arquivo
- [ ] `aplicacao` não importa `infra` (e vice-versa)

**Código**
- [ ] Sem comentários, sem `any`, sem `!`, sem `@ts-ignore`, sem `console`
- [ ] Função ≤ 40 linhas, complexidade ≤ 10, ≤ 4 parâmetros, arquivo ≤ 200 linhas
- [ ] Guard clauses com `return` cedo, sem `else` desnecessário
- [ ] Valores mágicos em constante nomeada
- [ ] Todo laço e retry com teto
- [ ] Dependência recebida pelo construtor, sem singleton

**Fronteiras**
- [ ] Dado externo validado com zod
- [ ] Falha esperada vira valor/mensagem; inesperada vira erro tipado
- [ ] Nenhum segredo em log, evento ou mensagem
- [ ] Caminho de arquivo restrito à raiz do projeto

**Verificação**
- [ ] Teste novo para comportamento novo (núcleo) usando fakes das portas
- [ ] `bun run verificar` passa limpo
- [ ] Nada de limite de lint afrouxado sem justificativa no PR

---

## 23. Referências

- Arquitetura hexagonal (portas e adaptadores), Alistair Cockburn
- OpenCode (MIT): cliente-servidor, registro único de ferramentas, permissões por padrão, compactação
- Estudos sobre a arquitetura do Claude Code: o loop é pequeno, o resto é harness (permissões, compactação, limites de resultado, circuit breakers)
- Documentação: Biome (regras `noExcessive*`, `useMaxParams`), dependency-cruiser (regras `forbidden`), knip, zod, Bun
