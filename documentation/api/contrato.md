# Contrato Inicial da API — Hivecode Web & CLI

Prefixo oficial: `/api/v1/` (recursos no plural).

## Envelope JSON

- **Sucesso:**
  ```json
  { "success": true, "data": {} }
  ```
- **Erro:**
  ```json
  { "success": false, "error": "Frase completa em português explicando o erro.", "code": "codigo_em_snake_case", "details": {} }
  ```
  - Chaves do envelope sempre em inglês (`success`, `data`, `error`, `code`, `details`).
  - `error` sempre em frase completa em português.
  - `code` (opcional) estável em `snake_case` para reação determinística do CLI e do front.

## Autenticação (dois firewalls isolados)

| Firewall | Padrão | Credencial | Regra |
| :--- | :--- | :--- | :--- |
| `api` (navegador) | `^/api` (exceto `/api/v1/dispositivo`) | `Authorization: Bearer <jwt-rs256>` (15 min) + cookie `HttpOnly` de renovação | Não aceita credencial `hvc_*` de dispositivo |
| `dispositivo` (CLI) | `^/api/v1/dispositivo` (exceto `/parear`) | `Authorization: Bearer hvc_<token>` (`ROLE_DISPOSITIVO`) | Não aceita JWT de navegador |

## Mapa de Rotas (`/api/v1/`)

| Rota | Método | Auth | DTO de Entrada | Resposta (`data`) |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/saude` | `GET` | Pública | — | `{ versao, ambiente, apiVersao }` |
| `/api/v1/conta/cadastro` | `POST` | Pública | `CadastrarContaDTO` | `{ usuario, token }` + cookie de renovação |
| `/api/v1/conta/entrar` | `POST` | Pública | `EntrarDTO` | `{ usuario, token }` + cookie de renovação |
| `/api/v1/conta/renovar` | `POST` | Pública (cookie) | — | `{ usuario, token }` + rotação do cookie |
| `/api/v1/conta/sair` | `POST` | Pública (cookie) | — | `{ encerrado: true }` + limpeza do cookie |
| `/api/v1/conta/eu` | `GET` | JWT | — | `{ uuid, nome, email, criadoEm }` |
| `/api/v1/conta/atividade` | `GET` | JWT | — | `[{ uuid, tipo, ip, dispositivo, ocorridoEm }]` |
| `/api/v1/provedores` | `GET` | Pública | — | `[{ slug, nome, plano, privacidade, qualidadeParaCodigo, modelos, ... }]` |
| `/api/v1/provedores/{slug}` | `GET` | Pública | — | `{ slug, nome, urlCadastro, urlChaves, modelos, ... }` |
| `/api/v1/cli/versao` | `GET` | Pública | — | `{ versao, data, notas, plataformas }` |
| `/api/v1/chaves` | `GET` | JWT | — | `[{ uuid, provedorSlug, rotulo, ultimosQuatro, estado, verificadaEm }]` |
| `/api/v1/chaves` | `POST` | JWT | `GuardarChaveDTO` | `{ uuid, provedorSlug, ultimosQuatro, estado }` (chave nunca retorna) |
| `/api/v1/chaves/{uuid}` | `DELETE` | JWT | — | `204 No Content` |
| `/api/v1/chaves/{uuid}/verificar` | `POST` | JWT | — | `{ uuid, estado, mensagem, verificadaEm }` |
| `/api/v1/pool` | `GET` | JWT | — | `{ totalProntos, itens: [{ provedorSlug, modelo, ordem, ligado, papeis }] }` |
| `/api/v1/pool` | `PUT` | JWT | `AtualizarPoolDTO` | `{ totalProntos, itens }` |
| `/api/v1/vinculacoes` | `POST` | JWT | — | `{ token, expiraEm }` (token `HIVE-XXXX-XXXX` exibido uma única vez) |
| `/api/v1/dispositivos` | `GET` | JWT | — | `[{ uuid, nome, sistema, versaoDoCli, prefixoVisivel, ultimoAcessoEm, desatualizado }]` |
| `/api/v1/dispositivos/{uuid}` | `PATCH` | JWT | `RenomearDispositivoDTO` | `{ uuid, nome }` |
| `/api/v1/dispositivos/{uuid}` | `DELETE` | JWT | — | `204 No Content` |
| `/api/v1/dispositivos` | `DELETE` | JWT | — | `{ revogados }` (sair de todos os dispositivos) |
| `/api/v1/dispositivo/parear` | `POST` | Pública | `ParearDispositivoDTO` | `{ credencial, email, dispositivo }` (credencial `hvc_*` exibida uma única vez) |
| `/api/v1/dispositivo/eu` | `GET` | Dispositivo | — | `{ dispositivo, conta: { email, nome } }` |
| `/api/v1/dispositivo/configuracao` | `GET` | Dispositivo | `If-None-Match` | `{ versao, provedores: [...] }` (`ETag`, `Cache-Control: no-store`) |
| `/api/v1/dispositivo/sair` | `POST` | Dispositivo | — | `{ revogado: true }` |

## Variáveis de Ambiente

Definidas em `.tooling/env/.env.example`:

- `HIVECODE_URL_PUBLICA`: URL base pública do servidor (ex.: `http://localhost:8010` em desenvolvimento ou `https://hivecode.seudominio.com` em produção).
- `HIVECODE_CHAVE_MESTRA`: chave de 32 bytes em Base64 usada pelo cofre libsodium (`openssl rand -base64 32`).
- `HIVECODE_ORIGENS_PERMITIDAS`: lista de origens permitidas separadas por vírgula para CORS.
