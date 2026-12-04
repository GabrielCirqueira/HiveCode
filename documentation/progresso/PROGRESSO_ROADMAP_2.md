# Progresso do Roadmap — Feature 2 (Hivecode (CLI de agente de código) · Parte 1)

> Detalhamento dos tópicos 21 ao 40.

---

### ✅ Tópico 21 — Criar o projeto Hivecode do zero
- **Status**: Concluído
- **Implementação**: Criado o monorepo Bun em `cli/` com os workspaces `@hivecode/core`, `@hivecode/tui` e `@hivecode/executavel`, `tsconfig.json` estrito com TypeScript `6.0.3` fixado, `.gitignore`, `.editorconfig`, `LICENSE`, `.env.example` e `bun install` limpo.
- **Arquivos**: `cli/package.json`, `cli/tsconfig.json`, `cli/.gitignore`, `cli/.editorconfig`, `cli/LICENSE`, `cli/.env.example`, `cli/bun.lock`, `cli/packages/core/package.json`, `cli/packages/core/src/index.ts`, `cli/packages/tui/package.json`, `cli/packages/tui/src/index.ts`, `cli/packages/executavel/package.json`, `cli/packages/executavel/src/principal.ts`

### ✅ Tópico 22 — Configurações de qualidade
- **Status**: Concluído
- **Implementação**: Configurados Biome 2.6.10 com todos os limites do guia (arquivo 200 linhas, função 40 linhas, complexidade 10, 4 parâmetros, 1 classe por arquivo, proibições e exceções), `.dependency-cruiser.cjs` com as 8 regras arquiteturais, `knip.json` com `entry` por workspace, script `verificar` (`tsc`, `biome`, `depcruise`, `knip` e `bun test`) e hook Husky em `cli/.husky/pre-commit`, todos validados com violações propositais.
- **Arquivos**: `cli/biome.json`, `cli/.dependency-cruiser.cjs`, `cli/knip.json`, `cli/.husky/pre-commit`, `cli/package.json`

### ⏳ Tópico 23 — Esqueleto das camadas e automação
- **Status**: Pendente

### ⏳ Tópico 24 — Domínio e portas do núcleo
- **Status**: Pendente

### ⏳ Tópico 25 — Configuração validada com zod e providers.json
- **Status**: Pendente

### ⏳ Tópico 26 — Chaves via .env do próprio projeto
- **Status**: Pendente

### ⏳ Tópico 27 — Cliente OpenAI-compatível
- **Status**: Pendente

### ⏳ Tópico 28 — Streaming SSE e chamadas de ferramenta em partes
- **Status**: Pendente

### ⏳ Tópico 29 — Pool de provedores: escolha e prioridade
- **Status**: Pendente

### ⏳ Tópico 30 — Pool: cooldown, reset em UTC e chave inválida
- **Status**: Pendente

### ⏳ Tópico 31 — Registro de uso local em SQLite
- **Status**: Pendente

### ⏳ Tópico 32 — Sandbox de caminhos e ferramentas de leitura
- **Status**: Pendente

### ⏳ Tópico 33 — Ferramentas de busca
- **Status**: Pendente

### ⏳ Tópico 34 — Ferramenta editarArquivo
- **Status**: Pendente

### ⏳ Tópico 35 — Ferramenta escreverArquivo e desfazer
- **Status**: Pendente

### ⏳ Tópico 36 — Ferramenta executarComando
- **Status**: Pendente

### ⏳ Tópico 37 — Permissões
- **Status**: Pendente

### ⏳ Tópico 38 — Loop do agente
- **Status**: Pendente

### ⏳ Tópico 39 — Eventos tipados do agente
- **Status**: Pendente

### ⏳ Tópico 40 — Logs e diagnóstico sem segredos
- **Status**: Pendente
