# Progresso do Roadmap — Feature 3 (Hivecode (CLI de agente de código) · Parte 2)

> Detalhamento dos tópicos 41 ao 60.

---

### ✅ Tópico 41 — Expansão de @arquivo
- **Status**: Concluído
- **Implementação**: Implementada `expandirArquivos` em `aplicacao/agente` recebendo `SistemaDeArquivos` por injeção, suportando arquivos e pastas, deduplicação, limpeza de pontuação final, ignorando e-mails, bloqueando `.env` e caminhos fora da raiz, redigindo segredos, aplicando limites de arquivos por pasta e tamanho total com aviso, e integrada ao `LoopDoAgente`.
- **Arquivos**: `cli/packages/core/src/aplicacao/agente/expandirArquivos.ts`, `cli/packages/core/src/aplicacao/agente/expandirArquivos.test.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.ts`, `cli/packages/core/src/aplicacao/agente/LoopDoAgente.test.ts`

### ✅ Tópico 42 — Compactação de contexto
- **Status**: Concluído
- **Implementação**: Implementados `estimarTokensDoHistorico`, `resumirMensagensAntigas` (proteção da mensagem de sistema e últimas trocas sem órfãos de `ferramenta`, além de resumo determinístico) e `CompactadorDeHistorico` em três etapas (truncamento de saídas antigas → resumo via callback opcional ou determinístico → descarte) orientado pelo limite de contexto do modelo e integrado ao `LoopDoAgente`.
- **Arquivos**: `cli/packages/core/src/aplicacao/contexto/estimarTokensDoHistorico.ts`, `cli/packages/core/src/aplicacao/contexto/resumirMensagensAntigas.ts`, `cli/packages/core/src/aplicacao/contexto/CompactadorDeHistorico.ts`, `cli/packages/core/src/aplicacao/contexto/CompactadorDeHistorico.test.ts`, `cli/packages/core/src/index.ts`

### ⏳ Tópico 43 — Sessões persistentes
- **Status**: Pendente

### ⏳ Tópico 44 — Prompt de sistema e instruções do projeto
- **Status**: Pendente

### ⏳ Tópico 45 — Comandos de barra
- **Status**: Pendente

### ⏳ Tópico 46 — Executável e raiz de composição
- **Status**: Pendente

### ⏳ Tópico 47 — TUI: base e layout
- **Status**: Pendente

### ⏳ Tópico 48 — TUI: identidade visual e temas
- **Status**: Pendente

### ⏳ Tópico 49 — TUI: markdown e blocos de código
- **Status**: Pendente

### ⏳ Tópico 50 — TUI: diff das edições
- **Status**: Pendente

### ⏳ Tópico 51 — TUI: entrada avançada
- **Status**: Pendente

### ⏳ Tópico 52 — TUI: atalhos e paleta de comandos
- **Status**: Pendente

### ⏳ Tópico 53 — TUI: painel lateral
- **Status**: Pendente

### ⏳ Tópico 54 — TUI: aprovação interativa de permissões
- **Status**: Pendente

### ⏳ Tópico 55 — TUI: abas e várias sessões
- **Status**: Pendente

### ⏳ Tópico 56 — Build binário e instalação
- **Status**: Pendente

### ⏳ Tópico 57 — Teste ponta a ponta com provedores reais
- **Status**: Pendente

### ⏳ Tópico 58 — Guia de instalação em /web (repositório do HiveCode)
- **Status**: Pendente

### ⏳ Tópico 59 — Documentação e progresso
- **Status**: Pendente

### ⏳ Tópico 60 — Polimento final
- **Status**: Pendente
