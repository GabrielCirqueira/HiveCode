# Progresso do Roadmap — Feature 6 (Hivecode · Parte 5)

> Detalhamento dos tópicos 101 ao 120.

---

### ✅ Tópico 101 — Formato do registro de sessão
- **Status**: Concluído
- **Implementação**: Criado o tipo versionado `RegistroDeSessao` (`versaoDoFormato`, `sequencia`, `instante`, `tipo`, `dados`) com os 17 tipos do contrato, incluindo `sessao_iniciada` com ambiente (versão e commit do CLI, sistema, Bun, shell, nome do projeto sem caminho absoluto, branch e commit do git). `mapearEventoParaRegistro` cobre todo `EventoDoAgente`: `TextoRecebido` e `ProvedorEmUso` ficam documentados como ignorados; os demais viram registro. O esquema zod vive em `esquemaDoRegistroDeSessao` (a camada `dominio` não importa zod) e a tabela do formato está em `documentation/api/formato-de-sessao.md`.
- **Arquivos**: `cli/packages/core/src/dominio/sessao/RegistroDeSessao.ts`, `cli/packages/core/src/dominio/sessao/mapearEventoParaRegistro.ts`, `cli/packages/core/src/dominio/sessao/mapearEventoParaRegistro.test.ts`, `cli/packages/core/src/infra/sessoes/esquemaDoRegistroDeSessao.ts`, `cli/packages/core/src/infra/sessoes/esquemaDoRegistroDeSessao.test.ts`, `cli/packages/core/src/index.ts`, `documentation/api/formato-de-sessao.md`

### ⏳ Tópico 102 — Journal local append-only da sessão
- **Status**: Pendente

### ⏳ Tópico 103 — Redação de segredos antes de sair da máquina
- **Status**: Pendente

### ⏳ Tópico 104 — Backend de sessões: modelo e ingestão em lote
- **Status**: Pendente

### ⏳ Tópico 105 — Sincronização contínua das sessões com a web
- **Status**: Pendente

### ⏳ Tópico 106 — Página Sessões: lista e busca
- **Status**: Pendente

### ⏳ Tópico 107 — Detalhe da sessão: visualizador completo
- **Status**: Pendente

### ⏳ Tópico 108 — Sessão ao vivo (tempo real)
- **Status**: Pendente

### ⏳ Tópico 109 — Comando `/reportar`
- **Status**: Pendente

### ⏳ Tópico 110 — Conteúdo do relatório e limites de tamanho
- **Status**: Pendente

### ⏳ Tópico 111 — Backend de relatórios
- **Status**: Pendente

### ⏳ Tópico 112 — Página Relatórios: ver o erro
- **Status**: Pendente

### ⏳ Tópico 113 — Corrigir a partir do relatório: pacote pronto
- **Status**: Pendente

### ⏳ Tópico 114 — Painel (início autenticado)
- **Status**: Pendente

### ⏳ Tópico 115 — Uso e saúde dos provedores
- **Status**: Pendente

### ⏳ Tópico 116 — Preferências do CLI sincronizadas
- **Status**: Pendente

### ⏳ Tópico 117 — Ambientes: localhost e produção
- **Status**: Pendente

### ⏳ Tópico 118 — Deploy de produção
- **Status**: Pendente

### ⏳ Tópico 119 — Privacidade e controle dos dados do usuário
- **Status**: Pendente

### ⏳ Tópico 120 — Roteiro final, documentação, versão e release
- **Status**: Pendente
