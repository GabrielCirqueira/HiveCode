# PARA-IA do Hivecode — leia isto primeiro

Primeiro arquivo que uma IA (ou pessoa nova) deve ler antes de mexer no `cli/`. Curto de propósito. O detalhe está em `Estruturacao do Hivecode.md`.

---

## 0. Antes de escrever uma linha

1. O Hivecode é **TypeScript + Bun**, monorepo em `cli/packages/{core,tui,executavel}`.
2. A pasta `cli/` é independente. **Não toque na pasta `cli/` do template** (executáveis utilitários).
3. Dependência vai **sempre para dentro**: `infra → aplicacao → portas → dominio`.
4. `aplicacao` **nunca** importa `infra`. Quem junta tudo é `executavel`.
5. Nada de `fetch`, `fs`, `process` ou `Bun` dentro de `aplicacao`. Use uma **porta** recebida no construtor.
6. Tudo em **português**, nome descritivo, **zero comentário**.
7. Limites duros (lint barra): arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros, 1 classe por arquivo.
8. Proibido: `any`, `!`, `@ts-ignore`, `console.*`, `export default`, `export *`, `utils.ts`, `helpers.ts`.
9. **Teste é obrigatório** no núcleo (diferente do backend).
10. Antes de terminar: `bun run verificar` limpo.

---

## 1. Mapa do sistema

| Pacote | Papel | Pode importar |
|---|---|---|
| `core` | Motor do agente, sem UI | só dentro de si |
| `tui` | Tela no terminal (OpenTUI + React) | só `@cli/core` (API pública) |
| `executavel` | Monta tudo e inicia | `core` e `tui` |

Camadas dentro de `core/src`:

| Pasta | O que tem |
|---|---|
| `dominio/` | Tipos e regras puras |
| `portas/` | Interfaces de tudo que é externo |
| `aplicacao/` | Loop do agente, pool, contexto, permissões |
| `infra/` | HTTP, disco, shell, SQLite, config, ferramentas |
| `suporte-de-testes/` | Fakes das portas |

---

## 2. Onde colocar cada arquivo

| Preciso criar... | Pasta |
|---|---|
| Tipo de dado | `core/src/dominio/` |
| Erro esperado | `core/src/dominio/erros/` |
| Contrato de algo externo | `core/src/portas/` |
| Loop, pool, compactação, permissão | `core/src/aplicacao/<assunto>/` |
| Chamada a provedor de IA | `core/src/infra/provedores/` |
| Ferramenta (ler, editar, buscar, comando) | `core/src/infra/ferramentas/` |
| Config (arquivo ou retaguarda) | `core/src/infra/configuracao/` |
| Gravação de uso | `core/src/infra/uso/` |
| Tela ou componente | `tui/src/` |
| Falso para teste | `core/src/suporte-de-testes/` |
| Montagem e ponto de entrada | `executavel/src/principal.ts` |

Teste: ao lado do arquivo (`Nome.test.ts`).

---

## 3. Como fazer

### Nomes
- Classe/tipo/interface: `PascalCase`, arquivo com o mesmo nome (`PoolDeProvedores.ts`).
- Função solta: `camelCase`, verbo + objeto (`expandirArquivos`).
- Interface **sem** prefixo `I`: `ClienteDeProvedor`. Implementação: `ClienteOpenAiCompativel`.
- Booleano: `eh…`, `tem…`, `pode…`. Constante: `MAIUSCULAS_COM_SUBLINHADO`.

### Nova ferramenta
1. Um arquivo em `infra/ferramentas/`, implementa `Ferramenta<Argumentos>`.
2. Esquema zod dos argumentos; tipo vem de `z.infer`.
4. Falha esperada devolve `{ tipo: 'falha_esperada', motivo }` com mensagem que ensina o modelo a se corrigir.
5. Limite o tamanho da saída.
6. Caminho sempre dentro da raiz do projeto.
7. Registre no `RegistroDeFerramentas` (em `executavel`, não na `aplicacao`).
8. Teste: sucesso, cada falha esperada, argumento inválido.

### Novo provedor de IA
1. Cabe no `ClienteOpenAiCompativel`? Só adicione a entrada na config (URL, modelo, cota, privacidade). **Não crie classe.**
2. Tem particularidade? Adaptador novo em `infra/provedores/` implementando `ClienteDeProvedor`. Sem `if (provedor === ...)` na `aplicacao`.
4. Declare tipo de cota e `privacidade`. Se treina com dados, desligado por padrão.

### Erros
- Esperado → valor (união) devolvido, nunca `throw`.
- Inesperado → `throw` de erro tipado com fábrica estática (`ArquivoForaDoProjeto.noCaminho(c)`).
- Nunca `catch` vazio. `try/catch` só nas bordas.

### Dependências
- Recebidas no **construtor**. Sem singleton, sem import de instância global.
- Tempo e disco por porta (`Relogio`, `SistemaDeArquivos`) para o teste controlar.

### Laços
- Todo laço e retry tem teto (`LIMITE_DE_PASSOS`, `LIMITE_MAXIMO_DE_TENTATIVAS`). Nada de `while (true)` sem saída.

### Validação
- Todo dado que vem de fora (config, resposta HTTP, argumento do modelo) passa por zod.

### Segredos e subprocessos
- Chave nunca em log, evento, diálogo, mensagem ao modelo ou arquivo (redigir também base64/hex/URL).
- `process.env` só em `infra/configuracao/` e `executavel`.
- Todo comando local roda com ambiente filtrado (`construirAmbienteSeguro`) e binário compilado com `--no-compile-autoload-dotenv`.

### Lições aprendidas (regras curtas)
- **Erros úteis:** todo erro esperado ou tipado diz o que falhou e o próximo passo concreto.
- **Nunca descartar trabalho ao trocar de provedor:** emita `RespostaReiniciada` só para limpar texto parcial; preserve edições e histórico, e remova `metadadosDoProvedor` de outros provedores.
- **Cancelamento não é falha:** `AbortSignal` vira `RequisicaoCancelada` e nunca altera o estado do provedor no pool.
- **Todo laço e travessia com teto:** passos do agente, tentativas do pool, falhas seguidas (5), chamadas repetidas (3) e busca de arquivos (poda + orçamento em ms).
- **Animações isoladas:** anime só componentes memoizados ligados a `useQuadroDeAnimacao`, respeitando `animacoes`, `HIVECODE_SEM_ANIMACAO=1` e `NO_COLOR`.
- **Tema como fonte única:** cores, bordas quadradas e ícones vêm sempre de `TemaDoHivecode` (contraste WCAG ≥ 4,5:1 testado).

---

## 4. Passo a passo para uma funcionalidade nova

1. Descreva em uma frase o que muda. Se tiver "e" demais, são duas tarefas.
2. Decida a camada: é regra pura (`dominio`), contrato (`portas`), orquestração (`aplicacao`) ou detalhe técnico (`infra`)?
4. Precisa de algo externo novo? Crie a **porta** primeiro, depois a implementação.
5. Escreva o teste do comportamento com fakes das portas.
6. Implemente com guard clauses e funções pequenas.
7. Se o motor ganhou algo que a tela precisa mostrar, crie um **evento** tipado; a TUI só escuta.
8. Exponha em `core/src/index.ts` **apenas** o que a TUI ou o executável precisam.
9. Rode `bun run verificar`.

---

## 5. Checklist rápido

- [ ] Camada e pasta certas
- [ ] `aplicacao` sem import de `infra`
- [ ] Nome em português, sem `utils`/`helpers`/`manager`
- [ ] Sem comentário, `any`, `!`, `console`, `export default`
- [ ] Arquivo ≤ 200, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros
- [ ] Dado externo validado com zod
- [ ] Laços com teto
- [ ] Caminhos restritos à raiz; segredos fora de log
- [ ] Teste com fakes
- [ ] `bun run verificar` limpo

---

## Onde buscar mais contexto

| Dúvida | Abra |
|---|---|
| Regra geral de qualquer assunto | `Estruturacao-cli.md` (sumário no topo) |
| Limites e como cumpri-los | `Estruturacao-cli.md` seção 5 |
| Checklist de PR / release | `CHECKLIST_FINAL.md` |
| Doc de produto e uso | `README.md` e `../documentation/cli_hivecode/` |
| Como funciona o loop | `core/src/aplicacao/agente/LoopDoAgente.ts` |
| Pool, cooldown e reset | `core/src/aplicacao/pool/PoolDeProvedores.ts` e seção 10 do guia |
| Como uma ferramenta é feita | `core/src/infra/ferramentas/FerramentaEditarArquivo.ts` (modelo de referência) |
| Config e sincronização | `core/src/infra/configuracao/` e seção 11 do guia |
| Regras de camada | `.dependency-cruiser.cjs` |
| Limites de lint | `biome.json` |

**Pule** (não precisa abrir para a maioria das tarefas): `tui/` ao mexer só no motor; `infra/` ao mexer só em regra de aplicação; `suporte-de-testes/` ao não escrever teste.

---

## Armadilhas conhecidas

- **TypeScript 7 não funciona com o dependency-cruiser.** Mantenha `typescript@6.0.3`.
- O Biome só roda com `.gitignore` na raiz (usa `vcs.useIgnoreFile`).
- Import profundo (`@cli/core/src/...`) falha de propósito: use só o que está em `core/src/index.ts`.
- Se o knip acusar arquivo "sem uso", confira os `entry` de cada workspace em `knip.json` antes de apagar.
