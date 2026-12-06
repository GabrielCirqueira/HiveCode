# Autenticação e Segurança (JWT + Cookie HttpOnly)

O Hivecode utiliza autenticação **stateless** para a API de navegador baseada em **JWT RS256** de curta duração (15 minutos) em memória + **cookie `HttpOnly` de renovação com rotação a cada uso**.

## Subsistema Backend

- **Hasher de senhas:** `argon2id` via `UserPasswordHasherInterface`.
- **Token de acesso (JWT):** assinado com RSA-4096 (`RS256`) em `config/jwt/{private,public}.pem`, TTL padrão `900s` (15 min).
- **Cookie de renovação (`hivecode_refresh`):** `HttpOnly`, `SameSite=Lax`, `Secure` em produção (`APP_ENV=prod`), `Path=/api/v1/conta`, validade de 30 dias. Apenas o hash **SHA-256** do token é armazenado no banco (`refresh_token`).
- **Rotação:** cada chamada a `POST /api/v1/conta/renovar` invalida o registro anterior e grava um novo token + cookie.
- **Rate limit:** limiters nomeados em `config/packages/rate_limiter.yaml` por IP e por e-mail (`conta_cadastro_ip`, `conta_cadastro_email`, `conta_login_ip`, `conta_login_email`).
- **Proteção contra enumeração:** `AutenticarUsuarioService` executa verificação de tempo constante quando o e-mail não existe e devolve sempre a mesma mensagem (`E-mail ou senha inválidos.`).

### Endpoints de Conta (`/api/v1/conta`)

1. `POST /api/v1/conta/cadastro`: recebe `{ nome, email, senha }` (senha ≥ 10 caracteres), cria o usuário e devolve `{ usuario, token }` + cookie `hivecode_refresh`.
2. `POST /api/v1/conta/entrar`: recebe `{ email, senha }`, devolve `{ usuario, token }` + cookie `hivecode_refresh`.
3. `POST /api/v1/conta/renovar`: lê o cookie `hivecode_refresh`, rotaciona o token no banco e devolve novo `{ usuario, token }`.
4. `POST /api/v1/conta/sair`: revoga o token do cookie no banco e limpa o cookie.
5. `GET /api/v1/conta/eu`: devolve `{ uuid, nome, email, criadoEm }` do usuário autenticado via JWT.

## Subsistema Frontend

- `web/stores/useAuthStore.ts` mantém `usuario` e `token` **exclusivamente em memória** (nenhum token em `localStorage` ou `sessionStorage`).
- `web/config/api.ts` envia `withCredentials: true` e injeta o header `Authorization: Bearer <token>` a partir da memória.
- Ao recarregar a página, `useUsuarioAtual` e `RotaProtegida` restauram a sessão chamando `POST /api/v1/conta/renovar` via cookie `HttpOnly`.

## Pontos de Extensão Futuros (fora do escopo da Parte 4)

- **Login com Google (OAuth 2.0 / OIDC):** adicionar `src/Controller/Conta/OAuthController.php`, `src/Infra/OAuth/GoogleOAuthClient.php` e vínculo de identidade externa (`provedorOAuth`, `subExterno`) reaproveitando `EmitirSessaoService` para emitir a mesma sessão JWT + cookie.
- **Verificação de e-mail:** adicionar campo `emailVerificadoEm` em `Usuario`, tabela de tokens de verificação (hash SHA-256 + TTL curto) e envio via `symfony/mailer` em listener de evento `ContaCriadaEvent`.
