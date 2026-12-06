# Progresso do Roadmap — Feature 5 (Hivecode · Parte 4)

> Detalhamento dos tópicos 81 ao 100.

---

### ✅ Tópico 81 — Esqueleto da web: contextos, rotas e contrato JSON
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados os contextos do backend em subpastas (`Conta`, `Dispositivo`, `Catalogo`, `Cofre`, `Sessao`, `Relatorio`) com `Controller/`, `Service/`, `DataObject/`, `Serializer/` e `Exception/`.
  - Criadas as features do frontend em `web/features/` (`inicio`, `modelos`, `chaves`, `cli`, `dispositivos`, `pool`, `sessoes`, `relatorios`, `painel`, `uso`, `conta`).
  - Documentado o contrato inicial em `documentation/api/contrato.md` com envelope `{ success, data }` / `{ success, error, code?, details? }`, e estendidos `DefaultController` e `KernelExceptionListener` (via `ExcecaoComCodigoInterface`) para emissão de `code`.
  - Configurados dois firewalls isolados em `config/packages/security.yaml` (`dispositivo` com `AutenticadorDeDispositivo` antes de `api` JWT), garantindo isolamento total entre credenciais do CLI e JWT do navegador.
  - Adicionadas `HIVECODE_URL_PUBLICA`, `HIVECODE_CHAVE_MESTRA` e `HIVECODE_ORIGENS_PERMITIDAS` em `.tooling/env/.env.example` e `.tooling/env/.env.prod.example`.
  - Criado `GET /api/v1/saude` em `SaudeController` respondendo `{ success: true, data: { versao, ambiente, apiVersao } }`.
- **Verificação**: `curl /api/v1/saude` (HTTP 200), `curl /api/v1/dispositivo/eu` sem token e com JWT (ambos HTTP 401 `dispositivo_nao_autenticado`), `php-cs-fixer`, `biome check web` e `npm run type-check` limpos.

### ⏳ Tópico 82 — Contas: cadastro, login e renovação
- **Status**: Pendente

### ⏳ Tópico 83 — Tema futurista preto e componentes base
- **Status**: Pendente

### ⏳ Tópico 84 — Casca do app, rotas e estados de tela
- **Status**: Pendente

### ⏳ Tópico 85 — Página inicial pública
- **Status**: Pendente

### ⏳ Tópico 86 — Catálogo de provedores: backend e dados
- **Status**: Pendente

### ⏳ Tópico 87 — Página Modelos (pública)
- **Status**: Pendente

### ⏳ Tópico 88 — Cofre de chaves: backend criptografado
- **Status**: Pendente

### ⏳ Tópico 89 — Página Chaves: voltar com a API key
- **Status**: Pendente

### ⏳ Tópico 90 — Página CLI: instalação e versão
- **Status**: Pendente

### ⏳ Tópico 91 — Token de vinculação
- **Status**: Pendente

### ⏳ Tópico 92 — Credencial do dispositivo e autenticação do CLI
- **Status**: Pendente

### ⏳ Tópico 93 — Página Dispositivos
- **Status**: Pendente

### ⏳ Tópico 94 — CLI: `login`, `logout`, `status` e perfis local e produção
- **Status**: Pendente

### ⏳ Tópico 95 — Sincronização de chaves e provedores: web para o CLI
- **Status**: Pendente

### ⏳ Tópico 96 — Meu pool: ordem e liga/desliga sincronizados
- **Status**: Pendente

### ⏳ Tópico 97 — Revogação, expiração e reconexão
- **Status**: Pendente

### ⏳ Tópico 98 — Segurança: limites, auditoria, cabeçalhos e CORS
- **Status**: Pendente

### ⏳ Tópico 99 — Contrato da API e documentação do pareamento
- **Status**: Pendente

### ⏳ Tópico 100 — Roteiro de fumaça da Parte 4 e `doctor --web`
- **Status**: Pendente
