# Ambientes

O localhost e a produção não compartilham conta, credencial nem chave mestra.

## Subir o localhost

`make web-dev` sobe Symfony, o front e o banco como em `documentation/ops/DOCKER.md` e aplica as migrations. `make web-seed` cria `admin@projeto.com` e `user@projeto.com` (senha `senha123`) e importa o catálogo. As portas estão em `devops/ports.env`. O padrão do backend é `http://localhost:8010`.

No CLI:

```bash
hivecode login --perfil local --url http://localhost:8010
```

O perfil fica na barra de status (`web:local` ou `web:producao`). Credenciais e chaves ficam em arquivos separados por perfil. `hivecode sincronizar` e `/reportar` avisam quando o perfil não é o de produção.

## Variáveis

Não commite `.env.local` nem `.env.prod`. Gere a chave mestra fora do repositório:

```bash
openssl rand -base64 32
```

| Variável | Local | Produção |
| :--- | :--- | :--- |
| `HIVECODE_URL_PUBLICA` | `http://localhost:8010` | `https://` do domínio |
| `HIVECODE_ORIGENS_PERMITIDAS` | origens `http://localhost` | só origens `https` |
| `HIVECODE_CHAVE_MESTRA` | uma chave só deste banco | outra chave, com cópia fora do banco |

O CLI aceita `http` apenas em localhost, `127.0.0.1` e `[::1]`. O perfil `producao` recusa HTTP e recusa localhost. O perfil `local` recusa um host remoto.
