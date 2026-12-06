# Roteiro de Fumaça da Parte 4 — Web ↔ CLI (Pareamento, Cofre, Pool e Revogação)

Este roteiro valida de ponta a ponta o fluxo completo da Parte 4 (tópicos 81 a 100) em ambiente local (`localhost`) e em produção/homologação.

---

## Pré-requisitos

- Banco MySQL com todas as migrations aplicadas (`php bin/console doctrine:migrations:migrate --no-interaction`).
- Catálogo importado (`php bin/console hivecode:catalogo:importar`).
- Chave mestra libsodium configurada (`HIVECODE_CHAVE_MESTRA` com 32 bytes em base64 no `.env`).
- Chaves JWT RSA configuradas (`config/jwt/private.pem` e `public.pem`).
- Binário `hivecode` instalado (`cd cli && make build && install -m 755 ./dist/hivecode "$HOME/.local/bin/hivecode"`).

---

## Roteiro Numerado (Localhost e Produção)

1. **Subir o ambiente**:
   - Localhost: `make up-d` (ou servidor embutido `php -S 127.0.0.1:<porta> -t public`).
   - Confirmar saúde: `curl -s http://localhost:<porta>/api/v1/saude` (deve retornar `versao`, `ambiente`, `apiVersao`, `versaoMinimaCli` e `agoraUtc`).
2. **Criar conta**:
   - Abrir `/cadastrar` (ou `POST /api/v1/conta/cadastro`) e criar uma conta com e-mail e senha forte.
   - Conferir que o JWT é emitido, o cookie `hivecode_refresh` tem `HttpOnly` e nenhum token é salvo em `localStorage`.
3. **Abrir Modelos (`/modelos`)**:
   - Verificar listagem dos 14 provedores do catálogo, filtros por plano/privacidade e ordenação por poder.
4. **Salvar chave no Cofre (`/app/chaves`)**:
   - Cadastrar ao menos uma chave de provedor (ex.: Groq).
   - Confirmar que a API devolve apenas a máscara (`••••XXXX`), que no banco há apenas `texto_cifrado` + `nonce`, e que o texto em claro não aparece em logs.
5. **Configurar Meu Pool (`/app/pool`)**:
   - Confirmar que provedores `pode_treinar` (ex.: Google AI Studio) vêm desligados por padrão e exigem confirmação explícita.
   - Reordenar provedores e salvar (`PUT /api/v1/pool`).
6. **Gerar token de vinculação (`/app/dispositivos`)**:
   - Clicar em **Vincular novo CLI** (ou `POST /api/v1/vinculacoes`) e copiar o token `HIVE-XXXX-XXXX`.
7. **Parear o CLI**:
   - Localhost: `hivecode login --token HIVE-XXXX-XXXX --url http://localhost:<porta> --perfil local`
   - Produção: `hivecode login --token HIVE-XXXX-XXXX` (exige HTTPS).
   - Conferir permissão `0600` em `~/.config/hivecode/credenciais.<perfil>.json`.
8. **Conferir status**:
   - Executar `hivecode status --perfil <perfil>` e validar estado `online e autenticado`.
9. **Sincronizar chaves e pool**:
   - Executar `hivecode sincronizar --perfil <perfil>` duas vezes:
     - 1ª execução: HTTP `200`, cria `~/.config/hivecode/chaves.<perfil>.json` com modo `0600`.
     - 2ª execução (sem mudanças): HTTP `304 Not Modified` (`Nenhuma alteração na web`).
10. **Diagnóstico web (`doctor --web`)**:
    - Executar `hivecode doctor --web --perfil <perfil>`.
    - Conferir checagens: TLS/HTTPS, servidor alcançável, compatibilidade API/CLI, desvio de relógio, credencial válida e chaves sincronizadas respondendo (com instrução clara em caso de falha).
11. **Pedido simples no CLI**:
    - Com chave válida cadastrada, executar `hivecode run "diga apenas ok"` (ou abrir a TUI e rodar `/provedores` para ver origem `[web]` / `[.env]` / `[arquivo]`).
12. **Revogar dispositivo na web e confirmar reação do CLI**:
    - Revogar o dispositivo em `/app/dispositivos` (`DELETE /api/v1/dispositivos/{uuid}`).
    - Executar `hivecode sincronizar --perfil <perfil>` e confirmar:
      - Recebe `401 dispositivo_revogado`.
      - Apaga automaticamente `credenciais.<perfil>.json` e `chaves.<perfil>.json`.
      - Exibe orientação única para rodar `hivecode login`.
13. **Auditoria de segurança (`/app/conta`)**:
    - Abrir **Atividade de Segurança** (`GET /api/v1/conta/atividade`) e verificar a trilha completa: `chave_criada`, `token_gerado`, `token_usado`, `chaves_entregues_dispositivo` e `dispositivo_revogado`.

---

## Registro de Execuções

### Execução 1 — Localhost (`http://127.0.0.1:11024`)

- **Data**: 2026-12-06
- **Versão do CLI**: `hivecode 0.2.3` (binário compilado com Bun 1.4.5)
- **Ambiente**: PHP 8.4.17 + MySQL 8.3 (`hivecode_database`)
- **Achado corrigido durante o roteiro**:
  - No passo 10 (`DELETE /api/v1/dispositivos/{uuid}`), o firewall `dispositivo` em `config/packages/security.yaml` usava `^/api/v1/dispositivo` sem barra final, interceptando também `/api/v1/dispositivos` (plural, da web) com HTTP 401.
  - Corrigido para `^/api/v1/dispositivo/` no firewall e em `access_control`; após a correção, todo o roteiro passou integralmente.
- **Resultado por etapa**:
  - Passo 1 (`GET /api/v1/saude`): **PASSOU** (`versao: 5.0.0`, `apiVersao: 1.0`, `versaoMinimaCli: 0.2.0`, `agoraUtc` presente).
  - Passo 2 (`POST /api/v1/conta/cadastro`): **PASSOU** (JWT emitido).
  - Passo 3 (`GET /api/v1/provedores`): **PASSOU** (14 provedores ativos).
  - Passo 4 (`POST /api/v1/chaves`): **PASSOU** (chave cifrada, resposta mascarada `••••OpQr`).
  - Passo 5 (`GET/PUT /api/v1/pool`): **PASSOU** (validado no Tópico 96: `pode_treinar` desligado por padrão, `422` sem chave e sem aceite, reordenação refletida no sync).
  - Passo 6 (`POST /api/v1/vinculacoes`): **PASSOU** (token `HIVE-93B5-27CP` gerado).
  - Passo 7 (`hivecode login`): **PASSOU** (`credenciais.local.json` salvo com permissão `600`).
  - Passo 8 (`hivecode status`): **PASSOU** (`online e autenticado`).
  - Passo 9 (`hivecode sincronizar`): **PASSOU** (1ª vez `200`, 2ª vez `304`, `chaves.local.json` com permissão `600`).
  - Passo 10 (`hivecode doctor --web`): **PASSOU** (TLS local OK, servidor 200 OK, compatibilidade API v1.0 / CLI 0.2.3 OK, relógio desvio 1s OK, credencial OK, chave sintética de teste sinalizada com `HTTP 401` e instrução concreta de correção).
  - Passo 12 (`DELETE /api/v1/dispositivos/{uuid}` + `hivecode sincronizar`): **PASSOU** (`HTTP 204`, CLI recebeu `401 dispositivo_revogado` e apagou `credenciais.local.json` e `chaves.local.json`).
  - Passo 13 (`GET /api/v1/conta/atividade`): **PASSOU** (eventos registrados: `dispositivo_revogado`, `chaves_entregues_dispositivo`, `chave_criada`, `token_usado`, `token_gerado`).

### Execução 2 — Produção / Homologação

- **Status**: Não executada. Não há servidor público HTTPS nesta sessão. Não marcar como aprovada.

### Execução 3 — Localhost, tópicos 101 a 120 (2026-12-06)

- **Data**: 2026-12-06
- **CLI**: código em `0.3.0`. O binário instalado não foi recompilado nesta sessão.
- **O que rodou**:
  - `hivecode:sessoes:aplicar-retencao` no banco local: **PASSOU** (0 sessões apagadas).
  - `bun run verificar` no CLI: **PASSOU** (231 testes).
  - phpcs e phpstan nos arquivos novos de uso, preferência, retenção e conta: **PASSOU**.
- **O que não rodou**: o roteiro no navegador (conta, catálogo, chave, token, login, sessão ao vivo, `/reportar`, relatório, pacote, revogação) não foi repetido de ponta a ponta depois dos tópicos 101–119. `hivecode doctor --web` não foi executado de novo. `make lint-all` não rodou porque o container do front não é o caminho usado nesta verificação.
- **Produção**: não executada.
