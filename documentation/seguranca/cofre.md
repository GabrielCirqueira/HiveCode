# Cofre de Chaves — Criptografia, Rotação e Riscos

## Como as chaves são protegidas

- Cada chave de provedor enviada pelo usuário é cifrada antes da persistência em `chave_provedor` usando **libsodium `secretbox`** (`XSalsa20-Poly1305`, criptografia autenticada).
- Cada gravação ou substituição gera um **nonce aleatório de 24 bytes** exclusivo (`random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES)`).
- A chave mestra vem exclusivamente da variável `HIVECODE_CHAVE_MESTRA` (32 bytes em Base64, gerada com `openssl rand -base64 32`).
- O registro guarda apenas `ultimosQuatro` (4 dígitos finais) e `idDaChaveMestra` (hash curto da chave mestra usada). **Depois de salva, a chave em claro nunca volta ao navegador.**
- A única rota que lê o segredo em claro é a sincronização autenticada por dispositivo (`GET /api/v1/dispositivo/configuracao`), com `Cache-Control: no-store` e registro de auditoria.

## Risco operacional da chave mestra

- **Sem `HIVECODE_CHAVE_MESTRA`, as chaves armazenadas no banco são irrecuperáveis.** Guarde uma cópia segura da chave mestra no gerenciador de segredos da infraestrutura, separada do backup do banco de dados.
- **Chaves coladas em chats, prints ou repositórios** devem ser imediatamente revogadas no site do provedor e substituídas no cofre.

## Rotação da chave mestra

1. Gere uma nova chave: `openssl rand -base64 32`.
2. Faça backup do banco antes da rotação.
3. Execute `php bin/console hivecode:cofre:rotacionar-chave-mestra` (os valores são solicitados com entrada oculta).
4. Atualize `HIVECODE_CHAVE_MESTRA` no ambiente e reinicie os containers PHP-FPM.
