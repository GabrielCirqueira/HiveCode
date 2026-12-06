# Fluxos e Códigos da API Hivecode (Web ↔ CLI)

Este documento descreve os fluxos críticos entre o aplicativo web, a API Symfony e o Hivecode CLI, além da tabela oficial de códigos de erro (`code`) em `snake_case`.

A especificação completa de rotas encontra-se em `documentation/api/openapi.yaml` (gerada por `make openapi`).

---

## 1. Fluxo de Cadastro e Autenticação Web

```mermaid
sequenceDiagram
    actor Usuario as Usuário (Navegador)
    participant Web as App React
    participant API as Symfony API
    participant DB as MySQL

    Usuario->>Web: Preenche nome, e-mail e senha
    Web->>API: POST /api/v1/conta/cadastro
    API->>DB: Valida unicidade e salva senha (argon2id)
    API-->>Web: 201 { usuario, token (JWT 15m) } + Set-Cookie hivecode_refresh (HttpOnly)
    Note over Web: JWT mantido apenas em memória (Zustand)
    Web->>API: GET /api/v1/conta/eu (Authorization: Bearer JWT)
    API-->>Web: 200 { uuid, nome, email }
```

---

## 2. Fluxo de Vinculação (Pareamento Web → CLI)

```mermaid
sequenceDiagram
    actor Usuario as Usuário
    participant Web as App React
    participant API as Symfony API
    participant DB as MySQL
    participant CLI as Hivecode CLI

    Usuario->>Web: Clica em "Vincular novo CLI"
    Web->>API: POST /api/v1/vinculacoes (Bearer JWT)
    API->>DB: Salva apenas SHA-256(token), TTL 10 min (máx. 5 ativos)
    API-->>Web: 201 { token: "HIVE-XXXX-XXXX", expiraEm }
    Usuario->>CLI: hivecode login --token HIVE-XXXX-XXXX
    CLI->>API: POST /api/v1/dispositivo/parear + X-Hivecode-Cli: 0.2.3
    API->>DB: UPDATE condicional atômico (consumirAtomicamentePorHash)
    API->>DB: Cria Dispositivo com SHA-256(hvc_*) + registra auditoria
    API-->>CLI: 201 { credencial: "hvc_*", email, dispositivo }
    Note over CLI: Grava ~/.config/hivecode/credenciais.<perfil>.json (modo 0600)
```

---

## 3. Fluxo de Sincronização de Chaves e Pool

```mermaid
sequenceDiagram
    participant CLI as Hivecode CLI
    participant API as Symfony API
    participant Cofre as Cofre (libsodium)
    participant Audit as Auditoria

    CLI->>API: GET /api/v1/dispositivo/configuracao (Bearer hvc_*, If-None-Match: ETag)
    API->>Cofre: Decifra chaves ativas + combina PreferenciaDePool
    alt Sem alterações (ETag igual)
        API-->>CLI: 304 Not Modified (ETag, Cache-Control: no-store)
    else Atualizado
        API->>Audit: Registra evento chaves_entregues_dispositivo
        API-->>CLI: 200 { versao, provedores[] } (ETag, Cache-Control: no-store)
        Note over CLI: Grava ~/.config/hivecode/chaves.<perfil>.json (0600)<br/>Mescla com providers.json (.env prevalece)
    end
```

---

## 4. Fluxo de Revogação e Reconexão

```mermaid
sequenceDiagram
    actor Usuario as Usuário
    participant Web as App React
    participant API as Symfony API
    participant CLI as Hivecode CLI

    Usuario->>Web: Revoga dispositivo em /app/dispositivos
    Web->>API: DELETE /api/v1/dispositivos/{uuid} (Bearer JWT)
    API-->>Web: 204 No Content (marca revogadoEm + auditoria)
    CLI->>API: GET /api/v1/dispositivo/configuracao (Bearer hvc_*)
    API-->>CLI: 401 { success: false, code: "dispositivo_revogado" }
    Note over CLI: Apaga credenciais.<perfil>.json e chaves.<perfil>.json<br/>Avisa uma vez e orienta: hivecode login
```

---

## 5. Tabela Oficial de Códigos Estáveis (`code`)

Todos os erros estruturados usam o envelope `{ "success": false, "error": "...", "code": "..." }`.

| Código (`code`) | HTTP | Significado | Ação do CLI |
| --- | --- | --- | --- |
| `dispositivo_revogado` | 401 | Dispositivo foi revogado na web ou pelo próprio CLI. | Apaga `credenciais.<perfil>.json` e `chaves.<perfil>.json`, avisa uma vez e orienta `hivecode login`. |
| `dispositivo_expirado` | 401 | Dispositivo sem acesso há mais de 90 dias. | Apaga credencial e chaves sincronizadas e orienta `hivecode login`. |
| `token_expirado` | 401 | Token `HIVE-XXXX-XXXX` passou do prazo de 10 minutos. | Exibe erro e orienta gerar novo token no painel web. |
| `token_invalido` | 401 / 422 | Token malformado ou inexistente. | Exibe erro com formato esperado (`HIVE-XXXX-XXXX`). |
| `token_ja_utilizado` | 409 | Token já foi consumido por outro dispositivo. | Exibe erro e orienta gerar novo token no painel web. |
| `chave_invalida` | 422 | Chave de provedor fora do padrão ou recusada na verificação. | Orientação ao usuário no painel/doctor. |
| `provedor_sem_chave` | 422 | Tentativa de ligar provedor sem chave cadastrada no pool. | Impede ativação na web. |
| `privacidade_nao_confirmada` | 422 | Tentativa de ligar provedor `pode_treinar` sem confirmação explícita. | Solicita confirmação explícita na web. |
| `cli_desatualizado` | 426 | Cabeçalho `X-Hivecode-Cli` abaixo da versão mínima suportada pelo servidor. | Interrompe chamada e exibe mensagem clara instruindo `hivecode atualizar`. |
| `limite_de_tentativas` | 429 | Rate limiter atingido na rota consultada. | Informa aguardar alguns instantes antes de tentar novamente. |
| `origem_nao_permitida` | 403 | Origem CORS fora de `HIVECODE_ORIGENS_PERMITIDAS`. | Aplicável apenas a navegadores. |
| `sessao_expirada` | 401 | JWT web expirado ou inválido. | Web aciona `/api/v1/conta/renovar` automaticamente. |
| `credenciais_invalidas` | 401 | E-mail ou senha inválidos no login web (sem enumeração). | Web exibe mensagem genérica de erro. |

---

## 6. Versionamento e Compatibilidade

- **Saúde (`GET /api/v1/saude`)**: retorna `versao`, `ambiente`, `apiVersao`, `versaoMinimaCli` e `agoraUtc`.
- **Cabeçalho do CLI**: toda requisição enviada por `ClienteDoServidorHttp` inclui `X-Hivecode-Cli: <versao>` e `User-Agent: Hivecode-CLI/<versao>`.
- **Esquemas Zod do CLI**: centralizados em `cli/packages/core/src/infra/servidor/esquemas/esquemasDoServidor.ts`.
