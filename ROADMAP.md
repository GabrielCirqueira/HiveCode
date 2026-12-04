# Roadmap — Hivecode (CLI de agente de código) · Parte 1

> Substitua o `ROADMAP.md` da raiz do projeto Hivecode por este arquivo. Criação do projeto, fundação, motor e ferramentas: ao concluir os 20, siga para a Parte 2.
> O histórico concluído não fica aqui — ele vive em `documentation/progresso/`.
> Spec: [README.md](documentation/progresso/README.md) · depois de preencher: `make progresso`

**Numeração:** tópicos 21–40.

## Índice

| # | Tópico |
|---|---|
| 21 | Criar o projeto Hivecode do zero |
| 22 | Configurações de qualidade |
| 23 | Esqueleto das camadas e automação |
| 24 | Domínio e portas do núcleo |
| 25 | Configuração validada com zod e providers.json |
| 26 | Chaves via .env do próprio projeto |
| 27 | Cliente OpenAI-compatível |
| 28 | Streaming SSE e chamadas de ferramenta em partes |
| 29 | Pool de provedores: escolha e prioridade |
| 30 | Pool: cooldown, reset em UTC e chave inválida |
| 31 | Registro de uso local em SQLite |
| 32 | Sandbox de caminhos e ferramentas de leitura |
| 33 | Ferramentas de busca |
| 34 | Ferramenta editarArquivo |
| 35 | Ferramenta escreverArquivo e desfazer |
| 36 | Ferramenta executarComando |
| 37 | Permissões |
| 38 | Loop do agente |
| 39 | Eventos tipados do agente |
| 40 | Logs e diagnóstico sem segredos |

## Checklist

- [x] **21. Criar o projeto Hivecode do zero**
- [x] **22. Configurações de qualidade**
- [x] **23. Esqueleto das camadas e automação**
- [x] **24. Domínio e portas do núcleo**
- [ ] **25. Configuração validada com zod e providers.json**
- [ ] **26. Chaves via .env do próprio projeto**
- [ ] **27. Cliente OpenAI-compatível**
- [ ] **28. Streaming SSE e chamadas de ferramenta em partes**
- [ ] **29. Pool de provedores: escolha e prioridade**
- [ ] **30. Pool: cooldown, reset em UTC e chave inválida**
- [ ] **31. Registro de uso local em SQLite**
- [ ] **32. Sandbox de caminhos e ferramentas de leitura**
- [ ] **33. Ferramentas de busca**
- [ ] **34. Ferramenta editarArquivo**
- [ ] **35. Ferramenta escreverArquivo e desfazer**
- [ ] **36. Ferramenta executarComando**
- [ ] **37. Permissões**
- [ ] **38. Loop do agente**
- [ ] **39. Eventos tipados do agente**
- [ ] **40. Logs e diagnóstico sem segredos**

## Detalhamento

### Tópico 21 — Criar o projeto Hivecode do zero

**O que existe hoje:** O projeto está vazio em `cli/`, sem pastas nem arquivos de configuração.

**Por que importa:** Tudo o que vem depois (lint, camadas, testes, build) depende de uma base correta; errar aqui custa refatorar o projeto inteiro.

**O que precisa acontecer:** Dentro da pasta `cli/`, instalar com `bun init`, `package.json` com workspaces `packages/core`, `packages/tui` e `packages/executavel`, `tsconfig.json` estrito com TypeScript 6.0.3 fixado, `.gitignore`, `.editorconfig`, `LICENSE`, `README.md` inicial e `.env.example`, com `bun install` rodando limpo.

---

### Tópico 22 — Configurações de qualidade

**O que existe hoje:** Não há lint, checagem de arquitetura nem hook de commit.

**Por que importa:** O guia só vale se a máquina cobrar: limites de tamanho, camadas e código morto.

**O que precisa acontecer:** `biome.json` com os limites do guia (arquivo 200, função 40, complexidade 10, 4 parâmetros, 1 classe por arquivo), `.dependency-cruiser.cjs` com as 8 regras de camada, `knip.json` com `entry` por workspace, script `verificar` (tsc, biome, depcruise, knip e testes em sequência) e hook Husky; validado com violações propositais que precisam falhar.

---

### Tópico 23 — Esqueleto das camadas e automação

**O que existe hoje:** Sem pastas de código, Makefile, CI nem documentação do projeto.

**Por que importa:** Com a estrutura e a automação prontas, cada tópico seguinte só adiciona arquivos nos lugares certos.

**O que precisa acontecer:** Pastas `dominio/`, `portas/`, `aplicacao/`, `infra/` e `suporte-de-testes/` em `core/src` com `index.ts` público e `exports` bloqueando import profundo; `Makefile` (`verificar`, `testar`, `build`, `progresso`); CI no GitHub Actions rodando `verificar`; guias `Estruturacao` e `PARA-IA` em `documentation/guias/`; sistema de roadmap copiado do HiveCode (`ROADMAP.md`, `documentation/progresso/`, `scripts/update_roadmap.py`); um teste mínimo passando.

---

### Tópico 24 — Domínio e portas do núcleo

**O que existe hoje:** Nenhum tipo nem interface definidos.

**Por que importa:** Todo o motor conversa por esses tipos e portas; elas também permitem testar com fakes e trocar a interface depois.

**O que precisa acontecer:** Tipos imutáveis (`Mensagem`, `ChamadaDeFerramenta`, `ResultadoDaFerramenta` com falha esperada, erros com fábricas estáticas) e as interfaces `ClienteDeProvedor`, `Ferramenta`, `FonteDeConfiguracao`, `RegistradorDeUso`, `RepositorioDeSessao`, `Relogio`, `SistemaDeArquivos`, `ExecutorDeComandos` e `BarramentoDeEventos`, mais fakes em `suporte-de-testes/`.

---

### Tópico 25 — Configuração validada com zod e providers.json

**O que existe hoje:** Sem formato de configuração.

**Por que importa:** Cada provedor tem cota, reset e política de privacidade diferentes; isso precisa ser dado, não código.

**O que precisa acontecer:** Esquema zod para provedores (URL, modelo, prioridade, tipo de cota, privacidade, ligado ou desligado) e arquivo `providers.json` de exemplo; provedor que treina com dados vem desligado.

---

### Tópico 26 — Chaves via .env do próprio projeto

**O que existe hoje:** Nenhuma leitura de chaves.

**Por que importa:** Chave de IA vazada em log ou no Git é o risco mais comum e mais caro deste tipo de ferramenta.

**O que precisa acontecer:** Leitor de ambiente em `infra/configuracao` lendo o `.env` do projeto (ou `~/.config/hivecode/.env`), fora do Git, com filtro que impede chave em log, evento ou mensagem ao modelo.

---

### Tópico 27 — Cliente OpenAI-compatível

**O que existe hoje:** Nenhuma chamada a provedor.

**Por que importa:** Quase todos os provedores gratuitos falam esse formato; um cliente cobre a maioria.

**O que precisa acontecer:** `ClienteOpenAiCompativel` com URL, chave e modelo por configuração, envio de ferramentas, leitura de `tool_calls`, timeout e erros tipados, testado com servidor falso.

---

### Tópico 28 — Streaming SSE e chamadas de ferramenta em partes

**O que existe hoje:** Sem streaming.

**Por que importa:** Resposta aos poucos é o que dá sensação de velocidade na tela.

**O que precisa acontecer:** Leitura de SSE emitindo trechos de texto e montando `tool_calls` que chegam fragmentados, com tratamento de queda no meio da resposta.

---

### Tópico 29 — Pool de provedores: escolha e prioridade

**O que existe hoje:** Um provedor por vez, sem fallback.

**Por que importa:** É o coração do projeto: continuar trabalhando quando um provedor esgota.

**O que precisa acontecer:** `PoolDeProvedores` implementando a mesma porta do cliente, escolhendo pela prioridade, respeitando provedores desligados e com teto de tentativas por pedido.

---

### Tópico 30 — Pool: cooldown, reset em UTC e chave inválida

**O que existe hoje:** Sem controle de limite.

**Por que importa:** Sem ler o reset, o CLI bate repetidamente num provedor esgotado e gasta tentativas.

**O que precisa acontecer:** Leitura de `retry-after` e `x-ratelimit-*`, cooldown até o reset em UTC, chave inválida marcada como inoperante, erro `NenhumProvedorDisponivel` com a hora do próximo reset e estado guardado numa porta.

---

### Tópico 31 — Registro de uso local em SQLite

**O que existe hoje:** Nenhum histórico de uso.

**Por que importa:** Para ver o que ainda sobra de cota e preparar o painel futuro.

**O que precisa acontecer:** `RegistradorDeUsoSqlite` gravando provedor, modelo, resultado, tokens e horário UTC, sem conteúdo de conversa, e sem nunca derrubar o loop se falhar.

---

### Tópico 32 — Sandbox de caminhos e ferramentas de leitura

**O que existe hoje:** O agente não acessa nem enxerga o projeto.

**Por que importa:** Sem ler, o modelo inventa; e uma ferramenta que escapa da pasta do projeto é risco real.

**O que precisa acontecer:** `SistemaDeArquivos` que bloqueia `..`, links simbólicos e caminhos fora da raiz (`ArquivoForaDoProjeto`), mais `lerArquivo` com faixa de linhas e limite de tamanho e `listarArquivos` respeitando `.gitignore`, com truncamento avisado ao modelo.

---

### Tópico 33 — Ferramentas de busca

**O que existe hoje:** Sem busca no projeto.

**Por que importa:** Projetos grandes exigem achar antes de ler.

**O que precisa acontecer:** `buscarTexto` (regex) e busca por nome (glob), com limite de resultados e saída ordenada e curta.

---

### Tópico 34 — Ferramenta editarArquivo

**O que existe hoje:** Sem edição.

**Por que importa:** É a ferramenta que decide se o agente é confiável: troca errada estraga o código.

**O que precisa acontecer:** Troca de texto exato, falha esperada para 0 ocorrências e para mais de 1, exigência de leitura prévia na sessão e mensagens que ensinam o modelo a se corrigir.

---

### Tópico 35 — Ferramenta escreverArquivo e desfazer

**O que existe hoje:** Sem criação de arquivos nem reversão.

**Por que importa:** O usuário precisa poder voltar atrás.

**O que precisa acontecer:** `escreverArquivo` e um registro por sessão do estado anterior de cada arquivo alterado, para `/desfazer`.

---

### Tópico 36 — Ferramenta executarComando

**O que existe hoje:** Sem execução de comandos.

**Por que importa:** Rodar testes e builds é metade do trabalho de um agente de código.

**O que precisa acontecer:** `executarComando` com timeout, limite de saída, diretório fixo e interrupção limpa pelo usuário.

---

### Tópico 37 — Permissões

**O que existe hoje:** Nenhuma proteção.

**Por que importa:** Escrever arquivo e rodar comando sem controle é perigoso.

**O que precisa acontecer:** `AvaliadorDePermissao` com regras permitir, negar e perguntar por padrão de caminho ou comando, modo automático opcional e aprovação pedida por uma porta que a TUI implementa.

---

### Tópico 38 — Loop do agente

**O que existe hoje:** Não há motor.

**Por que importa:** É o fluxo central: pedir resposta, executar ferramentas, devolver resultados.

**O que precisa acontecer:** `LoopDoAgente` com dependências no construtor, teto de passos, validação zod dos argumentos, falhas esperadas devolvidas ao modelo e testes com cliente falso.

---

### Tópico 39 — Eventos tipados do agente

**O que existe hoje:** Sem canal entre motor e interface.

**Por que importa:** O motor não pode imprimir; a interface precisa reagir.

**O que precisa acontecer:** `BarramentoDeEventos` com união discriminada (texto, ferramenta iniciada ou concluída, troca de provedor, pedido de aprovação, erro) e consumo exaustivo.

---

### Tópico 40 — Logs e diagnóstico sem segredos

**O que existe hoje:** Sem registro de execução para investigar falhas.

**Por que importa:** Quando um provedor falha ou o agente se perde, é o log que explica, e ele não pode conter chaves nem conversas.

**O que precisa acontecer:** Registrador de logs por nível em arquivo com rotação, correlação por sessão, filtro de segredos e comando para abrir o último log.
